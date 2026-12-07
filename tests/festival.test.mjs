import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame } from '../src/engine.mjs';
import { CAMPAIGN, CHAPTERS, levelUnlocked, readProgress, recordWin, validateCampaign } from '../src/levels.mjs';
const routes = [
  [[.35,5,true],[.35,.15]], [[4.85,7.5,true],[.35,.15]],
  [[.35,6.5,true],[.35,.15]], [[.35,.15],[1.85,6.5]],
  [[.35,5,true],[.35,.15]], [[.35,.15],[.35,6.5,true]],
  [[0.35,5,true],[0.35,0.15,false],[0.35,6.5,false],[0.85,7.5,true]],
  [[5.35,2,true],[1.35,6.5,true],[.35,7.5]],
  [[.35,.15,true],[.35,.15],[.35,4],[.35,6.5],[.35,7.5,true],[.35,6.5,true]],
  [[.35,.15],[.35,4]], [[1.35,.15],[.85,5,true],[.35,4],[.35,2,true],[2.35,.15,true]],
  [[.35,.15],[1.85,6.5]],
];
function play(level,route) {
  const g=new BubbleGame(level);
  const counters=[];
  for(const [x,y,swap] of route){
    if(g.phase==='won') break;
    if(swap) assert.ok(g.swap());
    assert.ok(g.fire({x,y}));
    while(g.phase==='flying') g.step(.1);
    counters.push(g.goalTracker?.summary().map(o=>o.have));
  }
  assert.equal(g.phase,'won');
  assert.ok(g.shots>0);
  return counters;
}
test('all 60 levels and six chapters validate, and the final record has no level 61', () => {
  assert.equal(validateCampaign(),true);
  assert.equal(CHAPTERS.length,6);
  assert.equal(CAMPAIGN.length,60);
  const stars=Object.fromEntries(CAMPAIGN.slice(0,-1).map(l=>[l.id,1]));
  const before=readProgress({getItem:()=>JSON.stringify({tutorial:true,stars})});
  assert.equal(levelUnlocked(before,59),true);
  const after=recordWin(before,'festival-60',null,2);
  assert.equal(Object.keys(after.stars).length,60);
  assert.equal(recordWin(after,'festival-61',null,3).stars['festival-61'],undefined);
});
routes.forEach((route,index) => {
  const level=CAMPAIGN[48+index];
  test(level.id+' is winnable without boosters or purchases',()=>play(level,route));
});
test('the first double collection waits at one full counter',()=>{
  const level=CAMPAIGN[48], g=new BubbleGame(level);
  assert.ok(g.swap());
  assert.ok(g.fire({x:.35,y:5}));
  while(g.phase==='flying')g.step(.1);
  assert.equal(g.phase,'ready');
  assert.deepEqual(g.goalTracker.summary().map(t=>t.have),[0,4]);
});
test('levels 54 and 60 allow either crop to be collected first',()=>{
  for (const [i,reversed] of [
    [5,[[.35,6.5,true],[.35,7.5,true],[.35,.15]]],
    [11,[[.35,7.5],[1.35,7.5,true],[.35,.15,true],[1.35,7.5]]],
  ]) {
    const level=CAMPAIGN[48+i];
    const first=arr=>arr.find(p=>p?.some(Boolean));
    assert.equal(first(play(level,routes[i]))[1],0);
    assert.equal(first(play(level,reversed))[0],0);
  }
});
