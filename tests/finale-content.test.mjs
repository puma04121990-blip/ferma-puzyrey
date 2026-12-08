import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {oldfarmLevels} from '../src/content/oldfarm.mjs';
import {snowLevels} from '../src/content/snow.mjs';
import {levels} from '../src/content/first.mjs';
import {aimAt} from '../src/engine/aim.mjs';
import {create,predict,resolve,progress,swap} from '../src/engine/round.mjs';
import {byID,reach} from '../src/engine/grid.mjs';
const routes=JSON.parse(readFileSync(new URL('./routes.json',import.meta.url)));
const stagedFinale=[...oldfarmLevels,...snowLevels];
test('Finale levels 31–50 are staged separately and keep the original slice intact',()=>{
 assert.equal(levels.at(-1).num,20);
 assert.deepEqual(stagedFinale.map(l=>l.num),Array.from({length:20},(_,i)=>31+i));
});
for(const l of stagedFinale)test(l.id+' authored finale has an anchored setup and ordinary-shot routes at scaled input',()=>{
 const ids=new Set(l.tiles.map(t=>t.id)), grounded=reach([...ids].filter(k=>byID.get(k).r===0),k=>ids.has(k));
 assert.equal(ids.size,l.tiles.length);
 assert.equal(grounded.size,ids.size);
 assert(l.chicks.every(b=>b.anchors.length && b.anchors.every(k=>ids.has(k))));
 for(const scale of [.5,.8,1]){
  const s=create(l);
  for(const g of l.goals)assert.equal(progress(s,g),0);
  for(const [angle,exchange,cell] of routes[l.id]){
   if(exchange)swap(s);
   const p=predict(s,aimAt(Math.round((160+112*Math.tan(angle))*scale)/scale,Math.round(283*scale)/scale));
   assert.equal(p.cell,cell);assert(resolve(s,p));
  }
  assert.equal(s.outcome,'won');assert.deepEqual(s.practice,{rainbow:0,bomb:0,fire:0});
 }
});
