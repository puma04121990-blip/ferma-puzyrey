import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame } from '../src/engine.mjs';
import { TUTORIAL, FIRST_LEVEL, PROGRESS_KEY, readProgress, recordWin } from '../src/levels.mjs';

function shoot(game, x, swap = false) {
  if (swap) assert.ok(game.swap());
  assert.ok(game.fire({ x, y: 0 }));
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
  assert.deepEqual(readProgress(storage), { tutorial: false, orchard: false });
  let state = recordWin(readProgress(storage), FIRST_LEVEL.id, storage);
  assert.deepEqual(state, { tutorial: false, orchard: false });
  state = recordWin(state, TUTORIAL.id, storage);
  assert.deepEqual(readProgress(storage), { tutorial: true, orchard: false });
  assert.deepEqual(recordWin(state, FIRST_LEVEL.id, storage), { tutorial: true, orchard: true });
  assert.deepEqual(readProgress(storage), { tutorial: true, orchard: true });
  assert.deepEqual(recordWin(state, FIRST_LEVEL.id, { setItem() { throw Error('blocked'); } }),
    { tutorial: true, orchard: true });
});
