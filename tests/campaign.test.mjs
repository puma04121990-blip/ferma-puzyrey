import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame } from '../src/engine.mjs';
import { TUTORIAL, FIRST_LEVEL, CHAPTER, PROGRESS_KEY, levelUnlocked, ratingFor, readProgress, recordWin } from '../src/levels.mjs';

function shoot(game, x, swap = false, y = 0) {
  if (swap) assert.ok(game.swap());
  assert.ok(game.fire({ x, y }));
  for (let i = 0; i < 80 && game.phase === 'flying'; i++) game.step(.1);
  assert.notEqual(game.phase, 'flying');
}

test('tutorial teaches two attached apples and one shot, with a possible retry', () => {
  const miss = new BubbleGame(TUTORIAL);
  assert.equal(miss.board.size, 2);
  assert.deepEqual([...miss.board.values()], ['apple', 'apple']);
  assert.equal(miss.current, 'apple');
  shoot(miss, 0);
  assert.equal(miss.phase, 'lost');
  const retry = new BubbleGame(TUTORIAL);
  shoot(retry, 4);
  assert.equal(retry.phase, 'won');
  assert.equal(retry.shots, 0);
  assert.equal(retry.score, 3);
});

test('the first level has a repeatable winning route including a free swap', () => {
  const game = new BubbleGame(FIRST_LEVEL);
  for (const [x, swap] of [[.5, false], [3.5, true], [1.5, false], [5.5, false]]) shoot(game, x, swap);
  assert.equal(game.phase, 'won');
  assert.equal(game.board.size, 0);
  assert.equal(game.shots, FIRST_LEVEL.shots - 4);
});

test('a failed attempt runs out of shots; a new attempt resets the authored board', () => {
  const miss = new BubbleGame(FIRST_LEVEL);
  for (let i = 0; i < FIRST_LEVEL.shots; i++) shoot(miss, .5);
  assert.equal(miss.phase, 'lost');
  assert.equal(miss.shots, 0);
  assert.ok(miss.board.size > 0);
  const retry = new BubbleGame(FIRST_LEVEL);
  assert.equal(retry.phase, 'ready');
  assert.equal(retry.shots, 12);
  assert.equal(retry.score, 0);
});

test('campaign saves only reachable completion and handles unavailable storage', () => {
  const saved = new Map([[PROGRESS_KEY, 'malformed']]);
  const storage = { getItem: (k) => saved.get(k), setItem: (k, v) => saved.set(k, v) };
  assert.deepEqual(readProgress(storage), { tutorial: false, orchard: false, stars: {} });
  let state = recordWin(readProgress(storage), FIRST_LEVEL.id, storage);
  assert.deepEqual(state, { tutorial: false, orchard: false, stars: {} });
  state = recordWin(state, TUTORIAL.id, storage);
  assert.deepEqual(readProgress(storage), { tutorial: true, orchard: false, stars: {} });
  assert.deepEqual(recordWin(state, FIRST_LEVEL.id, storage), { tutorial: true, orchard: true, stars: { [FIRST_LEVEL.id]: 1 } });
  assert.deepEqual(readProgress(storage), { tutorial: true, orchard: true, stars: { [FIRST_LEVEL.id]: 1 } });
  assert.deepEqual(recordWin(state, FIRST_LEVEL.id, { setItem() { throw Error('blocked'); } }),
    { tutorial: true, orchard: true, stars: { [FIRST_LEVEL.id]: 1 } });
});

test('legacy completion migrates, levels cannot be skipped, and retry never loses stars', () => {
  const storage = { getItem: () => JSON.stringify({ tutorial: true, orchard: true }) };
  let progress = readProgress(storage);
  assert.equal(progress.stars['orchard-1'], 1);
  assert.ok(levelUnlocked(progress, 1));
  assert.ok(!levelUnlocked(progress, 2));
  assert.deepEqual(recordWin(progress, 'orchard-3', undefined, 3), progress);
  progress = recordWin(progress, 'orchard-2', undefined, 2);
  assert.ok(levelUnlocked(progress, 2));
  assert.equal(recordWin(progress, 'orchard-2', undefined, 1).stars['orchard-2'], 2);
  assert.equal(recordWin(progress, 'orchard-2', undefined, 3).stars['orchard-2'], 3);
  assert.deepEqual([0, 3, 6].map((left) => ratingFor(12, left)), [1, 2, 3]);
});

const routes = [
  [[.25,3,true],[.25,3],[6.25,5,true]],
  [[.25,0,true],[.25,3],[2.25,7.5]],
  [[.25,0],[.25,0],[.25,5,true],[.25,6.5,true],[2.25,0]],
  [[1.75,0.05,false],[3.75,0.05,false],[0.25,0.05,true],[0.25,0.05,false],[0.25,0.05,false],[0.25,0.05,false],[2.25,0.05,true]],
  [[.25,0],[.25,5,true],[.25,0],[.25,5],[1.25,6.5,true],[2.25,0]],
  [[5.25,7.5,true],[.25,0],[.25,5,true],[.25,0,true],[.25,5],[7.75,7.5,true]],
  [[2.25,0.05,true],[0.25,5,false],[6.25,0.05,false],[6.25,6.5,true],[5.25,0.05,false],[0.25,0.05,false]],
];
routes.forEach((route, i) => {
  const level = CHAPTER[i + 1];
  test(`${level.id} has a tested winning route within the shot budget`, () => {
    const game = new BubbleGame(level);
    let drops = 0;
    for (const [x, y, swap] of route) {
      if (game.phase === 'won') break;
      shoot(game, x, swap, y);
      drops += game.lastResolution.dropped.length;
    }
    assert.equal(game.phase, 'won');
    if (level.goal) {
      assert.ok(game.harvested >= level.goal.count);
      assert.ok(game.board.size > 0, 'harvest ends before full clear');
    } else assert.equal(game.board.size, 0);
    assert.ok(game.shots > 0);
    if (level.id === 'orchard-3') assert.ok(drops >= 5);
  });
});
