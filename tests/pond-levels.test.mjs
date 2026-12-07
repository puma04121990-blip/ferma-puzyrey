import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame } from '../src/engine.mjs';
import { POND_LEVELS } from '../src/pond-levels.mjs';
function play(level,route) {
  const g=new BubbleGame(level);
  for(const [x,y,swap] of route){
    if(swap) assert.ok(g.swap());
    assert.ok(g.fire({x,y}));
    while(g.phase==='flying') g.step(.1);
  }
  assert.equal(g.phase,'won');
  assert.ok(g.shots>0);
  return g;
}
test('pond rooms have routes without a booster', () => {
  const routes = [
    [[.35,2]], [[.35,.15],[.35,4],[.35,6.5,true]], [[.85,4],[1.85,6.5]],
    [[.35,2],[.85,7.5]], [[.35,.15],[.35,5]],
    [[.35,6.5,true],[.85,7.5,true],[.35,.15,true],[.35,.15]],
    [[.85,7.5,true],[.35,2]], [[1.35,.15],[4.85,5,true],[.35,4]],
    [[.35,.15],[.35,5]],
    [[.35,.15,true],[.35,.15],[5.85,6.5,true],[4.85,7.5,true],[.35,4,true],[6.85,7.5]],
  ];
  assert.equal(POND_LEVELS.length, routes.length);
  routes.forEach((route,index)=>play(POND_LEVELS[index],route));
});
test('pond 31 can remove the two supports in reverse order', () => {
  assert.equal(play(POND_LEVELS[2],[[4.85,7.5,true],[.85,4]]).harvested,2);
});
