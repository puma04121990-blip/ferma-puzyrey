import test from 'node:test';
import assert from 'node:assert/strict';
import {change,fresh,levelReward,chapterReward,seedRescue,open,KEY} from '../src/model/profile.mjs';

const level=n=>'L'+String(n).padStart(2,'0');
const now=Date.UTC(2026,0,1);
const result=(p,n)=>change(p,'win:'+n,{type:'win',level:level(n),stars:2},now);
const buy=(p,key,n)=>change(p,'buy:'+key+':'+n,{type:'buy',key},now);
const slots={10:'corn',20:'orchard',30:'yard',40:'warm'};

test('campaign curve rewards match the actual first result and each chapter pays once',()=>{
 const chapterTotals=[[900,23],[1860,46],[2880,69],[3960,92],[5100,115]];
 let p=fresh();
 for(let n=1;n<=50;n++){
  const before=p, base=levelReward(n), chest=chapterReward(n);
  p=result(p,n);
  assert.deepEqual([p.coins-before.coins,p.seeds-before.seeds],[base.coins+(chest?.coins??0),base.seeds+(chest?.seeds??0)]);
  if(n%10===0){
   assert.deepEqual([p.coins,p.seeds],chapterTotals[n/10-1]);
   const again=change(p,'replay:'+n,{type:'win',level:level(n),stars:3},now);
   assert.deepEqual([again.coins,again.seeds],[p.coins,p.seeds]);
  }
 }
});

test('farm-first and decor-first make different choices without gating campaign progress',()=>{
 let p=fresh(), cosmetic=fresh();
 for(let n=1;n<=50;n++){
  p=result(p,n);cosmetic=result(cosmetic,n);
  if(n===3){assert.throws(()=>change(p,'too-soon',{type:'upgrade'},now),/Не хватает 10 монет/);cosmetic=buy(cosmetic,'daisies',n);}
  if(n===4){p=change(p,'basic',{type:'upgrade'},now);assert.equal(p.coins,70);assert.throws(()=>change(cosmetic,'too-soon',{type:'upgrade'},now),/Не хватает/);}
  if(n===6){cosmetic=change(cosmetic,'basic',{type:'upgrade'},now);assert.equal(cosmetic.coins,0);}
  if(slots[n]&&n<40)p=change(p,'slot:'+n,{type:'expand',slot:slots[n]},now);
  if(n===40){assert.equal(p.coins,1440);assert.throws(()=>change(p,'warm-early',{type:'expand',slot:'warm'},now),/Не хватает 10 монет/);}
  if(n===41){p=change(p,'slot:40',{type:'expand',slot:'warm'},now);assert.equal(p.coins,90);}
 }
 assert.deepEqual([p.coins,p.seeds],[1130,89]);
 p=buy(buy(p,'daisies',50),'lantern',50);assert.equal(p.coins,540);
 for(let n=1;n<=3;n++)p=buy(p,'bomb',n);
 assert.throws(()=>buy(p,'bomb',4),/Не хватает 20 монет/);
 assert.equal(cosmetic.best.L50,2);
});

test('a finished farm out of seeds can claim a recovery seed, but never double-claim',()=>{
 let p=fresh();
 assert.equal(seedRescue(p),false);
 for(let n=1;n<=50;n++)p=result(p,n);
 let t=now;
 for(let n=p.seeds;n>0;n--){
  const id='crop:'+n;p=change(p,id,{type:'plant',key:'tomato'},t);
  t=p.plant.readyAt;p=change(p,'crop-harvest:'+n,{type:'harvest',key:id},t);
 }
 const coins=p.coins;assert.equal(p.seeds,0);assert.equal(seedRescue(p),true);
 p=change(p,'daily:rescue',{type:'daily'},t);
 assert.deepEqual([p.coins,p.seeds,p.dayIndex],[coins+50,1,1]);
 assert.throws(()=>change(p,'daily:wrong-second',{type:'daily'},t),/уже получен/);
 p=change(p,'rescue-plant',{type:'plant',key:'tomato'},t);
 assert.equal(p.seeds,0);assert.equal(seedRescue(p),false); // day 2 already pays a seed
 p=change(p,'daily:scheduled-seed',{type:'daily'},t+86400000);
 assert.equal(p.seeds,1);
});

test('older paid balances and completed rewards survive the retune without backpay or debit',()=>{
 const old={...fresh(),best:{L01:2},coins:77,seeds:6,owned:['lantern']};
 const storage={getItem:k=>k===KEY?JSON.stringify(old):null};
 assert.deepEqual(open(storage).value,old);
 const replay=change(open(storage).value,'legacy-replay',{type:'win',level:'L01',stars:3},now);
 assert.deepEqual([replay.coins,replay.seeds,replay.owned],[77,6,['lantern']]);
});
