import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame, CHICK, traceFire } from '../src/engine.mjs';
import { CAMPAIGN, CHAPTERS } from '../src/levels.mjs';
const routes = [
  [[3.25,0.05,true],[0.25,0.05,false],[6.25,0.05,true],[1.25,0.05,false],[2.25,0.05,false]],
  [[.35,.15],[.35,4],[.35,2,true],[2.35,.15,true]],
  [[.85,7.5,true],[.35,.15]],
  [[1.35,7.5,true],[.35,.15]],
  [[.35,5,true],[.35,.15]],
  [[4.85,7.5,true],[.35,2]],
];
function shoot(game, x, y, swap, fire = false) {
  if (swap) assert.ok(game.swap());
  assert.ok(game.fire({x,y}, false, false, fire));
  while (game.phase === 'flying') game.step(.1);
}
test('greenhouse now carries the whole ten-level chapter', () => {
  assert.equal(CHAPTERS.find(c=>c.id==='greenhouse').levels.length,10);
});
for (const [i, route] of routes.entries()) {
  const level = CAMPAIGN[22+i];
  test(level.id + ' can be completed without any special shot', () => {
    const game = new BubbleGame(level);
    route.forEach(turn => shoot(game,...turn));
    assert.equal(game.phase,'won');
    assert.ok(game.shots>0);
  });
}
test('fire preview and effect agree; one charge and one shot are spent, queue only replaces cleared colors', () => {
  const g = new BubbleGame({ rows:[
    [null,null,null,'glass:pear:2','orange'],
    [null,null,null,CHICK],
    [null,null,null,'apple','pear'],
    [null,null,null,'crate','grape']
  ], fires:1, bombs:1, shots:5, current:'apple', next:'grape' });
  assert.equal(g.fire({x:4,y:0},true,false,true),false);
  assert.equal(g.fires,1);
  const target={x:4,y:0};
  const predicted=traceFire(g.board,target);
  assert.deepEqual(g.aim(target,true).targets,predicted.targets);
  assert.equal(predicted.targets.length,3);
  assert.ok(!predicted.targets.includes('1:3'));
  const board = g.board, queue=[g.current,g.next];
  shoot(g,4,0,false,true);
  assert.equal(g.fires,0);
  assert.equal(g.shots,4);
  const available = g.availableFruits(true);
  const after = [g.current,g.next];
  assert.ok(after.every(fruit => available.includes(fruit)));
  queue.forEach((fruit,i) => { if (available.includes(fruit)) assert.equal(after[i],fruit); });
  assert.deepEqual(g.lastResolution.popped,predicted.targets.filter(k=>!String(board.get(k)).startsWith('glass:')));
  assert.ok(!g.lastResolution.popped.includes('1:3'));
  assert.equal(g.fire(target,false,false,true),false);
});
test('fire deals just one damage to the glass and does not spend ammo with no targets', () => {
  const g = new BubbleGame({ rows:[[null,null,null,'glass:pear:2','apple']], fires:1, shots:3 });
  assert.equal(g.fire({x:.25,y:0},false,false,true),false);
  assert.equal(g.shots,3);
  assert.equal(g.fires,1);
  shoot(g,3.8,0,false,true);
  assert.equal(g.board.get('0:3'),'glass:pear:1');
  assert.equal(g.lastResolution.damaged.length,1);
});
test('the greenhouse finale can use one fireball and still satisfy its harvest goal', () => {
  const g=new BubbleGame(CAMPAIGN[27]);
  shoot(g,.85,7.5,false,true);
  shoot(g,.35,2);
  assert.equal(g.phase,'won');
  assert.equal(g.harvested,9);
});
