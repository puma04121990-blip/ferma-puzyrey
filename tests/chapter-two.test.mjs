import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame, CRATE, makeBoard, resolvePlacement } from '../src/engine.mjs';
import { CHAPTER, CHAPTERS, CAMPAIGN, levelUnlocked, readProgress, recordWin, validateCampaign } from '../src/levels.mjs';

function play(config, route) {
  const game = new BubbleGame(config);
  const moves = [];
  for (const [x, y, swap] of route) {
    if (swap) assert.ok(game.swap());
    assert.ok(game.fire({ x, y }));
    const bank = game.flight.segments.some(segment => segment.kind === 'wall');
    while (game.phase === 'flying') game.step(.1);
    moves.push({ ...game.lastResolution, bank, harvested: game.harvested });
  }
  assert.equal(game.phase, 'won');
  assert.ok(game.shots > 0);
  return { game, moves };
}

test('campaign validator rejects impossible goals, disconnected cells and duplicate IDs', () => {
  assert.equal(validateCampaign(), true);
  assert.throws(() => validateCampaign([CHAPTERS[0], CHAPTERS[0]]), /Invalid chapter/);
  const original = CHAPTERS[1];
  assert.throws(() => validateCampaign([{ ...original, levels: original.levels.map(l =>
    ({ ...l, goal: { fruit: 'apple', count: 99 } })) }]), /objective/);
  assert.throws(() => validateCampaign([{ ...original, levels: original.levels.map(l =>
    ({ ...l, goal: null, rows: [[], ['apple']] })) }]), /Unsupported/);
});

test('old stars persist at the chapter boundary and chapter two cannot be skipped', () => {
  const old = Object.fromEntries(CHAPTER.slice(0, -1).map(l => [l.id, 2]));
  const storage = { getItem: () => JSON.stringify({ tutorial: true, stars: old }) };
  let progress = readProgress(storage);
  assert.deepEqual(progress.stars, old);
  assert.ok(!levelUnlocked(progress, 8));
  assert.deepEqual(recordWin(progress, 'berry-9', null, 3), progress);
  progress = recordWin(progress, 'orchard-8', null, 1);
  assert.ok(levelUnlocked(progress, 8));
  assert.ok(!levelUnlocked(progress, 9));
  assert.equal(recordWin(progress, 'berry-9', null, 3).stars['berry-9'], 3);
});

test('level 9 drops the crop by its support and recovers after a misplaced shot', () => {
  const level = CAMPAIGN[8];
  assert.ok(play(level, [[.25, 4]]).moves[0].dropped.length >= 7);
  const { moves } = play(level, [[7.75, 7.5], [.25, 4, true]]);
  assert.equal(moves[0].harvested, 0);
  assert.equal(moves[1].harvested, 7);
});

test('level 10 has a forgiving ricochet after a swap clears the low fruit', () => {
  for (const y of [1.5, 2, 2.5, 3]) {
    const { moves } = play(CAMPAIGN[9], [[.25, .05, true], [.25, y]]);
    assert.equal(moves[0].harvested, 0);
    assert.ok(moves[1].bank);
    assert.equal(moves[1].harvested, 2);
  }
});

test('level 11 explains crates with a one-shot match and no booster', () => {
  const { game, moves } = play(CAMPAIGN[10], [[3.25, .05]]);
  assert.ok(moves[0].popped.includes('0:3'));
  assert.equal(game.bombs, 0);
  assert.equal(game.score, 8);
});

test('crate supports fruit, does not match, and breaks only as a neighbour of a match or from a bomb', () => {
  const board = makeBoard([['apple', 'apple', CRATE], [null, null, 'pear']]);
  assert.equal(resolvePlacement(board, '0:3', 'orange').board.get('0:2'), CRATE);
  const result = resolvePlacement(board, '1:0', 'apple');
  assert.ok(result.popped.includes('0:2'));
  assert.deepEqual(result.dropped, ['1:2']);
  const game = new BubbleGame({ rows: [[CRATE, 'pear']], bombs: 1 });
  assert.equal(game.current, 'pear');
  assert.ok(game.fire({ x: .6, y: 0 }, true));
  while (game.phase === 'flying') game.step(.1);
  assert.ok(game.lastResolution.popped.includes('0:0'));
});

test('level 12 can start on either side of the crate and still harvest six grapes', () => {
  const { moves } = play(CAMPAIGN[11], [[.4, 7.2, true], [.4, 1.8]]);
  const other = play(CAMPAIGN[11], [[.4, .4], [2, .4, true]]).moves;
  assert.equal(moves.at(-1).harvested, 6);
  assert.equal(other.at(-1).harvested, 6);
  assert.notEqual(moves[0].cell, other[0].cell);
});
