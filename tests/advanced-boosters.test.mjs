import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start,targetBooster,arm,fire,settle,shotTrace} from '../src/gameplay/session.ts';
import {center,beamCells} from '../src/core/trajectory.ts';
import {starterInventory,parseInventory} from '../src/meta/inventory.ts';
import {fresh,begin,claim,buyBooster,consumeBooster,decode} from '../src/meta/campaign.ts';
const stock={...starterInventory(),tractor:1,beam:1,harvest:1};
const l={id:99,name:'test',shots:5,seed:1,layout:['RRGGYYOO','RR.GGYY'],starThresholds:[100,200]};
test('tractor selects a row, clears it and detached cells without spending a shot',()=>{
 const s=start(l,stock);const r=targetBooster(s,'tractor',{row:1,col:0});
 assert.equal(r.shots,5);assert.equal(r.boosters.tractor,0);assert.equal(r.grid.cells.size,8);assert.ok([...r.grid.cells.keys()].every(k=>k.startsWith('0:')));
 assert.equal(targetBooster(r,'tractor',{row:0,col:0}),r);
});
test('harvest removes chosen group but not other colors or invalid targets',()=>{
 const s=start({...l,layout:['RRGGYYCC','RR.GGYY']},stock);
 assert.equal(targetBooster(s,'harvest',{row:0,col:6}),s);
 const r=targetBooster(s,'harvest',{row:0,col:0});
 assert.equal(r.boosters.harvest,0);assert.equal(r.shots,5);assert.ok([...r.grid.cells.values()].every(b=>b.obstacle||b.type!=='red'));assert.ok([...r.grid.cells.values()].some(b=>b.type==='yellow'));
});
test('beam preview pierces multiple rows, same path used by shot and resolution',()=>{
 const s=arm(start({...l,layout:['RR.GG.YY','RR.GG.Y','...GG...']},stock),'beam');
 const target={x:160,y:0},trace=shotTrace(s,target),hits=beamCells(s.grid,trace);
 assert.ok(hits.length>=2);
 const f=fire(s,target);assert.equal(f.shots,4);assert.equal(f.boosters.beam,0);assert.deepEqual(f.flight.trace,trace);
 const r=settle(f);for(const k of hits)assert.ok(!r.grid.cells.has(k));assert.equal(settle(r),r);
});
test('beam with no targets cancels without spending; invalid target selection free',()=>{
 const s=arm(start({...l,layout:['RR......']},stock),'beam');
 assert.equal(fire(s,{x:160,y:0}),s);
 assert.equal(targetBooster(s,'tractor',{row:5,col:0}),s);
});
test('legacy stock migrates preserving zero and purchased counts, new tools start locked',()=>{
 const old={shovel:0,bomb:3,rainbow:2};const n=parseInventory(old);
 assert.deepEqual(n,{...old,tractor:0,beam:0,harvest:0});
 assert.equal(parseInventory({...old,tractor:1}),null);
 const c=decode(JSON.stringify({...fresh(),inventory:old}));assert.deepEqual(c.inventory,n);
});
test('new purchases enforce star thresholds and debit one charge across restart',()=>{
 let c={...fresh(),coins:300};assert.equal(buyBooster(c,'tractor'),c);
 for(let id=1;id<=2;id++){const a=begin(c);c=claim(a.campaign,a.attempt,id,3,200);}
 assert.equal(buyBooster(c,'beam'),c);
 const p=buyBooster(c,'tractor');assert.equal(p.coins,c.coins-75);assert.equal(p.inventory.tractor,1);
 const a=begin(p),s=start(l,a.campaign.inventory),r=targetBooster(s,'tractor',{row:1,col:0});
 const n=consumeBooster(a.campaign,a.attempt,r.boosters);assert.equal(n.inventory.tractor,0);
 assert.equal(start(l,decode(JSON.stringify(n)).inventory).boosters.tractor,0);
 assert.equal(consumeBooster(n,a.attempt,r.boosters),n);
});
