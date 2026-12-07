import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame, CHICK, rainbowChoice, makeBoard, bombCells, resolvePlacement } from '../src/engine.mjs';
import { CAMPAIGN, CHAPTERS, validateCampaign } from '../src/levels.mjs';

const routes = [
  [[.35,5,true],[.35,.15]], [[.35,6.5],[.35,2]], [[.35,.15],[.35,4,true]],
  [[.35,2]], [[.35,2,true]], [[4.85,7.5,true],[.35,.15]],
];
function shoot(game, x, y, swap, rainbow) {
  if (swap) assert.ok(game.swap());
  assert.ok(game.fire({x,y}, false, rainbow));
  while (game.phase === 'flying') game.step(.1);
}
test('chapter two contains ten valid levels', () => {
  assert.equal(validateCampaign(), true);
  assert.equal(CHAPTERS[1].levels.length, 10);
  assert.equal(CAMPAIGN.filter(level => level.id.startsWith("berry-")).length, 10);
});
for (const [i, route] of routes.entries()) {
  const level = CAMPAIGN[12+i];
  test(level.id + ' is winnable without a booster', () => {
    const game = new BubbleGame(level);
    for (const turn of route) shoot(game, ...turn);
    assert.equal(game.phase, 'won');
    if (level.goal?.fruit === CHICK) assert.equal(game.harvested, level.goal.count);
    assert.ok(game.shots > 0);
  });
}
test('rainbow chooses the longer group, resolves ties predictably, and never chooses a chick or crate', () => {
  const board = makeBoard([['pear','apple','pear','pear']]);
  assert.equal(rainbowChoice(board, '1:0').fruit, 'apple');
  assert.equal(rainbowChoice(board, '1:1').fruit, 'pear');
  assert.equal(rainbowChoice(makeBoard([['crate',CHICK]]), '1:0'), null);
});
test('rainbow invalid aim costs nothing, valid shot replaces an obsolete color and spends only one charge and shot', () => {
  const game = new BubbleGame(CAMPAIGN[13]);
  const nothing = new BubbleGame({ rows: [[CHICK]], rainbows:1, shots:2 });
  assert.equal(nothing.fire({ x:7, y:0 }, false, true), false);
  assert.equal(nothing.rainbows, 1);
  assert.equal(nothing.shots, 2);
  const queue = [game.current, game.next];
  shoot(game, .35, 6.5, false, true);
  assert.equal(game.rainbows, 0);
  const remaining = game.availableFruits(true);
  assert.equal(remaining.length,1);
  assert.deepEqual([game.current,game.next],[remaining[0],remaining[0]]);
  assert.ok(queue.some(fruit => fruit !== remaining[0]));
  assert.equal(game.shots, CAMPAIGN[13].shots - 1);
  assert.equal(game.fire({ x:.35, y:2 }, false, true), false);
  shoot(game, .35, 2, true);
  assert.equal(game.phase, 'won');
});
test('a chick can drop on loss of support but never pops or becomes ammunition', () => {
  const board = makeBoard([['apple','apple'], [null, CHICK]]);
  assert.ok(!bombCells(board, '0:1').includes('1:1'));
  const r = resolvePlacement(board, '1:0', 'apple');
  assert.ok(!r.popped.includes('1:1'));
  assert.ok(r.dropped.includes('1:1'));
  const game = new BubbleGame({ rows: [[CHICK,'apple']], goal:{fruit:CHICK,count:1} });
  for (let i=0;i<8;i++) assert.equal(game.chooseFruit(), 'apple');
});
