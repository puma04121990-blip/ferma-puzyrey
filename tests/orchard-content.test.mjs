import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {orchardLevels} from '../src/content/orchard.mjs';
import {levels} from '../src/content/first.mjs';
import {aimAt} from '../src/engine/aim.mjs';
import {create,predict,resolve,progress,swap} from '../src/engine/round.mjs';
import {byID,reach} from '../src/engine/grid.mjs';
const routes=JSON.parse(readFileSync(new URL('./routes.json',import.meta.url)));
test('Fruit Orchard stays out of normal builds until its landscapes and transition are checked',()=>{
 assert.equal(levels.at(-1).num,20);
 assert.deepEqual(orchardLevels.map(l=>l.num),[21,22,23,24,25,26,27,28,29,30]);
});
for(const l of orchardLevels)test(l.id+' authored Orchard has an anchored setup and ordinary-shot routes at scaled input',()=>{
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
