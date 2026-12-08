import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {levels,lesson,checkLevels} from '../src/levels.mjs';
import {slots,neighbors,create,preview,resolve,swap,stars,validSpecial} from '../src/engine.mjs';
import {profile,record,unlocked} from '../src/profile.mjs';
const routes=JSON.parse(readFileSync(new URL('./routes.json',import.meta.url)));
test('Authored level manifests and symmetric six-way contacts',()=>{
 assert.equal(checkLevels(),true);assert.equal(neighbors(19).length,6);
 for(const id of slots)for(const n of neighbors(id))assert(neighbors(n).includes(id));
});
test('A direct shot and a reflection land in distinct free cells',()=>{
 const s=create(lesson);assert.equal(preview(s,0).cell,11);const b=preview(s,.7);assert(b.path.length>2);assert.equal(b.path[1].x,300);assert.notEqual(b.cell,11);assert(!s.board.has(b.cell));
});
test('An ordinary shot can form two, then three; no early removal',()=>{
 const s=create({...lesson,rows:['...a....']});assert.equal(resolve(s,preview(s,0)).direct.length,0);assert.equal(s.board.size,2);
 const a=[...Array(90)].map((_,i)=>(i-45)/40).find(i=>{const x={...s,board:new Map(s.board)};return resolve(x,preview(x,i))?.direct.length===3;});assert.notEqual(a,undefined);assert.equal(resolve(s,preview(s,a)).direct.length,3);
});
for(const l of [lesson,...levels])test(l.id+' clears without using boosts, with repeatable landings',()=>{
 const s=create(l);for(const [angle,exchange,cell] of routes[l.id]){if(exchange)swap(s);const v=preview(s,angle);assert.equal(v.cell,cell);assert(!s.board.has(cell));resolve(s,v);}
 assert.equal(s.outcome,'won');assert.deepEqual(s.boosts,{rainbow:0,bomb:0,fire:0,...l.boosts});assert(stars(s)>=1);
});
test('A cleared hanging branch drops separately, and original goals count once',()=>{
 const s=create(levels[1]);const out=resolve(s,preview(s,routes[s.level.id][0][0]));
 assert.equal(out.direct.length,3);assert.equal(out.dropped.length,7);
 const g=create({...lesson,goal:{type:'a',count:2},shots:1});resolve(g,preview(g,0));assert.equal(g.collected,2);assert.equal(g.outcome,'won');assert.equal(resolve(g,preview(g,0)),null);assert.equal(g.collected,2);
});
test('Swap is free and the queue rerolls a color just cleared from the board',()=>{
 const s=create({...levels[0],queue:['a','a']});resolve(s,preview(s,0));assert.deepEqual([s.current,s.next],['o','o']);const shots=s.shots;swap(s);assert.equal(s.shots,shots);
});
for(const mode of ['rainbow','bomb','fire'])test(mode+' preview is side-effect free, invalid target free, accepted shot costs one charge',()=>{
 const s=create({...levels[4],boosts:{[mode]:2}});
 const start=s.shots;assert.equal(resolve(s,{cell:null,targets:[]},mode),null);assert.equal(s.shots,start);
 const angle=Array.from({length:101},(_,i)=>(i-50)/45).find(a=>validSpecial(s,preview(s,a,mode),mode));assert.notEqual(angle,undefined);
 const prev=preview(s,angle,mode);assert.equal(s.shots,start);assert.equal(s.boosts[mode],2);assert(new Set(prev.targets).size===prev.targets.length);if(mode==='fire')assert(prev.targets.length<=3);
 const hit=resolve(s,prev,mode);assert.equal(s.shots,start-1);assert.equal(s.boosts[mode],1);if(mode!=='rainbow')assert.deepEqual(hit.direct.map(e=>e.id),prev.targets);
});
test('Miss at zero shots is a defeat',()=>{const s=create({...lesson,shots:1});resolve(s,preview(s,-1.19));assert.equal(s.outcome,'lost');assert.equal(s.reason,'Выстрелы закончились');assert.equal(stars(s),0);});
test('Profile sanitizes corruption, disallows skipped unlocks and improves best monotonically',()=>{
 const p=profile({version:1,tutorialDone:1,settings:{sound:false,music:'on'},bestByLevel:{'orchard-1':2,'orchard-3':3}},levels.map(l=>l.id));
 assert.deepEqual(p.settings,{sound:false,music:true});assert.equal(p.tutorialDone,false);assert.equal(unlocked(p,levels),1);assert(!p.bestByLevel['orchard-3']);
 record(p,levels[0].id,1);assert.equal(p.bestByLevel['orchard-1'],2);record(p,levels[0].id,3);assert.equal(p.bestByLevel['orchard-1'],3);
});
