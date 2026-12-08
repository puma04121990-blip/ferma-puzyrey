import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cornfieldLevels} from '../src/content/corn.mjs';
import {levels} from '../src/content/first.mjs';
import {aimAt} from '../src/engine/aim.mjs';
import {create,predict,resolve,progress,swap} from '../src/engine/round.mjs';
import {byID,reach} from '../src/engine/grid.mjs';
const routes=JSON.parse(readFileSync(new URL('./routes.json',import.meta.url)));
test('The Cornfield layouts are held back until their district scenes and player journey are ready',()=>{
 assert.equal(levels.at(-1).num,10);
 assert.deepEqual(cornfieldLevels.map(l=>l.num),[11,12,13,14,15,16,17,18,19,20]);
});
for(const l of cornfieldLevels)test(l.id+' authored Cornfield has an anchored setup and ordinary-shot routes at scaled input',()=>{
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
