import test from 'node:test';
import assert from 'node:assert/strict';
import {reach,around,byID,cells} from '../src/engine/grid.mjs';
import {trace,aimAt,maxAngle} from '../src/engine/aim.mjs';
import {create,predict,resolve,progress,swap,rating} from '../src/engine/round.mjs';
import {tutorial,first} from '../src/content/first.mjs';
const fruit=(id,type,ice=0,origin='f'+id)=>({id,type,ice,kind:'fruit',origin});
const crate=id=>({id,kind:'crate'});
const level=(tiles,chicks=[],goals=[{key:'clear',count:1}],practice={})=>({...tutorial,tiles,chicks,goals,practice,shoots:7});
const find=(s,accept,mode='normal')=>{
 for(let i=0;i<220;i++){const a=i===0?0:((i%2?1:-1)*Math.ceil(i*.5)*.011);const p=predict(s,a,mode);if(accept(p))return p;}
 throw Error('Fixture has no matching aim');
}
test('Hex neighbors are symmetric; row counts are 8 and 7',()=>{
 assert.equal(cells.length,75);assert.equal(around(20).length,6);
 for(const p of cells)for(const id of around(p.id))assert(around(id).includes(p.id));
 assert.equal(byID.get(15),undefined);assert.equal(aimAt(900,600),maxAngle);
});
test('Tutorial geometry aligns center, ring and landing; no purchases',()=>{
 const s=create(tutorial);const p=predict(s,0);assert.equal(p.cell,11);assert(Math.abs(p.path.at(-1).y-(20+Math.sqrt(3)*20))<1e-8);
 assert.equal(resolve(s,p).matched.length,3);assert.equal(s.outcome,'won');assert.equal(resolve(s,p),null);
});
test('Right wall reflects with equal slopes and an empty reachable roof',()=>{
 const p=trace(new Map(),.78);const [z,w,a]=p.path;assert.equal(w.x,300);
 assert(Math.abs((w.y-z.y)/(w.x-z.x)+(a.y-w.y)/(a.x-w.x))<1e-8);
 assert(Math.abs(a.y-20)<1e-8);assert(p.cell!==null);
});
test('L01 has two planned ordinary matches and a fair queue',()=>{
 const s=create(first);
 const a=find(s,p=>[1,2,3].includes(p.hit)&&p.cell!==null);assert.equal(resolve(s,a).matched.length,4);
 assert.deepEqual(s.queue,['pumpkin','pumpkin']);
 const b=find(s,p=>[5,6,7].includes(p.hit)&&p.cell!==null);assert.equal(resolve(s,b).matched.length,4);
 assert.equal(s.outcome,'won');assert.equal(s.shots,4);assert.equal(rating(s),3);
});
test('Swap costs nothing and invalidates a stale plan',()=>{
 const s=create(first),p=predict(s,0);swap(s);assert.deepEqual(s.queue,['pumpkin','tomato']);assert.equal(resolve(s,p),null);assert.equal(s.shots,6);
});
test('A group of two is retained; a winning last shot wins',()=>{
 const a=create(level([fruit(3,'tomato')]));const aim=find(a,p=>p.hit===3&&p.cell!==null);
 assert.equal(resolve(a,aim).matched.length,0);assert.equal(a.field.size,2);
 const b=create({...tutorial,shoots:1});resolve(b,predict(b,0));assert.equal(b.shots,0);assert.equal(b.outcome,'won');assert.equal(rating(b),1);
});
test('Drops count once and a two-anchor chick is rescued only after both are gone',()=>{
 const s=create(level([fruit(1,'tomato'),fruit(2,'tomato'),fruit(4,'pumpkin'),fruit(5,'pumpkin'),fruit(8,'corn')],
  [{id:'A',anchors:[1,5]}],[{key:'rescue',count:1}],{}));
 s.queue=['tomato','pumpkin'];
 const a=find(s,p=>p.cell!==null&&around(p.cell).includes(1)&&around(p.cell).includes(2));
 const log=resolve(s,a);assert.equal(log.matched.length,3);assert(log.fallen.some(t=>t.id===8));assert.equal(log.saved.length,0);
 assert.equal(progress(s,{key:'collect',type:'corn'}),1);
 const b=find(s,p=>p.cell!==null&&around(p.cell).includes(4)&&around(p.cell).includes(5));
 assert.deepEqual(resolve(s,b).saved,['A']);assert.equal(s.outcome,'won');
});
test('Bomb removes a crate and only one ice stage per shot',()=>{
 const s=create(level([crate(3),fruit(4,'tomato',2),fruit(7,'pumpkin')],[],[{key:'breakIce',count:1}],{bomb:2}));
 const a=find(s,p=>p.direct.includes(3)&&p.direct.includes(4),'bomb');
 resolve(s,a);assert.equal(progress(s,{key:'breakCrate'}),1);assert.equal(s.field.get(4).ice,1);assert.equal(progress(s,{key:'breakIce'}),0);
 const b=find(s,p=>p.direct.includes(4),'bomb');resolve(s,b);
 assert.equal(s.field.get(4).ice,0);assert.equal(progress(s,{key:'breakIce'}),1);assert.equal(s.practice.bomb,0);
});
test('No-cost invalid booster and predictable rainbow selection',()=>{
 const s=create({...tutorial,practice:{rainbow:1,bomb:1}});
 const p=find(s,p=>!p.valid,'bomb');assert.equal(resolve(s,p),null);assert.equal(s.practice.bomb,1);assert.equal(s.shots,tutorial.shoots);
 const r=predict(s,0,'rainbow');assert.equal(r.type,'tomato');assert(r.valid);resolve(s,r);assert.equal(s.practice.rainbow,0);assert.equal(s.outcome,'won');
});
test('Fire tracks no more than three unique targets',()=>{
 const s=create(level([fruit(2,'tomato'),fruit(3,'tomato'),fruit(4,'pumpkin'),fruit(11,'pumpkin'),fruit(19,'corn'),fruit(27,'corn')],[],[{key:'clear',count:1}],{fire:1}));
 const p=predict(s,0,'fire');assert.equal(p.direct.length,3);assert.equal(new Set(p.direct).size,3);
 resolve(s,p);assert.equal(s.practice.fire,0);assert.equal(s.shots,6);
});

import {readFileSync} from 'node:fs';
import {levels} from '../src/content/first.mjs';
const routes=JSON.parse(readFileSync(new URL('./routes.json',import.meta.url)));
for(const l of levels)test(l.id+' wins with ordinary shots; preview equals landing',()=>{
 const s=create(l);for(const [a,exchange,cell] of routes[l.id]){if(exchange)swap(s);const p=predict(s,a);assert.equal(p.cell,cell);assert(!s.field.has(cell));assert(resolve(s,p));}
 assert.equal(s.outcome,'won');assert.deepEqual(s.practice,{rainbow:0,bomb:0,fire:0,...l.practice});
});
test('L05 has another starting landing and wins without boost',()=>{
 assert.notEqual(routes.L05_alt[0][2],routes.L05[0][2]);const s=create(levels[4]);
 for(const [a,exchange,cell] of routes.L05_alt){if(exchange)swap(s);let p=predict(s,a);assert.equal(p.cell,cell);resolve(s,p);}
 assert.equal(s.outcome,'won');assert.equal(progress(s,{key:'rescue'}),1);
});

test('L04 authored right-wall route requires both supports and retains the Fire charge',()=>{
 const s=create(levels[3]);
 for(const [i,[a,exchange,cell]] of routes.L04_wall.entries()){
  assert.equal(exchange,false);
  const p=predict(s,a);assert.equal(p.cell,cell);
  if(i===1){
   assert.equal(p.path.length,3);
   assert.equal(p.path[1].x,300);
   assert(p.path[2].x<p.path[1].x);
  }
  const action=resolve(s,p);
  assert(action.fallen.some(t=>t.id===(i===0?17:21)));
  assert.equal(progress(s,{key:'rescue'}),i);
 }
 assert.equal(s.outcome,'won');assert.equal(s.shots,10);assert.equal(rating(s),3);assert.equal(s.practice.fire,1);
});
test('L05 wider alternate still wins with ordinary shots after input rounding',()=>{
 for(const size of [320,390,640]){
  const s=create(levels[4]),k=size/640;
  for(const [angle,exchange,cell] of routes.L05_wide){
   if(exchange)swap(s);
   const target={x:Math.round((160+112*Math.tan(angle))*k)/k,y:Math.round((395-112)*k)/k};
   const p=predict(s,Math.atan2(target.x-160,395-target.y));
   assert.equal(p.cell,cell);assert(resolve(s,p));
  }
  assert.equal(s.outcome,'won');
 }
});

test('Village continuation starts entirely anchored, has valid rescue targets, and fits the authored hex grid',()=>{
 for(const level of levels.slice(5)){
  const s=create(level), ids=[...s.field.keys()];
  assert.equal(ids.length,level.tiles.length);
  assert(ids.every(id=>byID.has(id)));
  const anchored=reach(ids.filter(id=>byID.get(id).r===0),id=>s.field.has(id));
  assert.equal(anchored.size,ids.length);
  assert(level.chicks.every(b=>b.anchors.length && b.anchors.every(id=>s.field.has(id))));
  for(const g of level.goals)assert.equal(progress(s,g),0);
 }
});
test('Village ricochet and mirrored Ice approach are both tested through source rules',()=>{
 const s=create(levels[5]);assert(predict(s,routes.L06[0][0]).path.length>2);
 assert.notEqual(routes.L08[0][2],routes.L08_other[0][2]);
 const ice=create(levels[7]);
 for(const [a,exchange,cell] of routes.L08_other){if(exchange)swap(ice);const p=predict(ice,a);assert.equal(p.cell,cell);assert(resolve(ice,p));}
 assert.equal(ice.outcome,'won');assert.equal(progress(ice,{key:'breakIce'}),2);
});
