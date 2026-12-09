import test from 'node:test';
import assert from 'node:assert/strict';
import {change,fresh,levelReward,chapterReward,seedRescue,open,KEY} from '../src/model/profile.mjs';

const level=n=>'L'+String(n).padStart(2,'0');
const now=Date.UTC(2026,0,1);
const result=(p,n)=>change(p,'win:'+n,{type:'win',level:level(n),stars:2},now);
const buy=(p,key,n)=>change(p,'buy:'+key+':'+n,{type:'buy',key},now);
const slots={10:'corn',20:'orchard',30:'yard',40:'warm'};

test('campaign curve rewards match the actual first result and each chapter pays once',()=>{
 const chapterTotals=[[1150,23],[2375,46],[3675,69],[5050,92],[6500,115]];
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

test('farmer and mixed spender can buy the next optional upgrade without planting or waiting',()=>{
 const totals=[[480,16],[1055,34],[1455,51],[1580,66],[3030,89]];
 const mixed=[[10,16],[15,34],[145,51],[0,66],[1180,89]];
 for(const spends of [false,true]){
  let p=fresh();
  for(let n=1;n<=50;n++){
   p=result(p,n);
   if(n===3)p=change(p,'basic',{type:'upgrade'},now);
   if(!chapterReward(n))continue;
   if(slots[n])p=change(p,'slot:'+n,{type:'expand',slot:slots[n]},now);
   if(spends){
    p=buy(buy(p,'bomb',n),'rainbow',n);
    if(n===10||n===20)p=buy(p,n===10?'daisies':'lantern',n);
   }
   assert.deepEqual([p.coins,p.seeds],(spends?mixed:totals)[n/10-1],String(n));
  }
 }
});

test('a finished farm out of seeds can claim a recovery seed, but never double-claim',()=>{
 let p=fresh();
 assert.equal(seedRescue(p),false);
 for(let n=1;n<=50;n++)p=result(p,n);
 let t=now;
 for(let n=p.seeds;n>0;n--){
  const id='crop:'+n;p=change(p,id,{type:'plant',key:'tomato'},t);
  t+=600000;p=change(p,'crop-harvest:'+n,{type:'harvest',key:id},t);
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
