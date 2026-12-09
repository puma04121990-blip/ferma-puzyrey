import test from 'node:test';
import assert from 'node:assert/strict';
import {change,fresh,open,KEY} from '../src/model/profile.mjs';
import {collectionAwards,collectionAwardCount} from '../src/model/collection-awards.mjs';
const reward=(p,key,id='collect:'+key)=>change(p,id,{type:'collection-award',key});
const wins=n=>{let p=fresh();for(let i=1;i<=n;i++)p=change(p,'win:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:1});return p};
test('two authored chapter cards award one Bomb; claim cannot duplicate across reload',()=>{
 const first=wins(10);
 assert.throws(()=>reward(first,'chapters-2'),/Сначала/);
 const second=wins(20),got=reward(second,'chapters-2');
 assert.equal(got.boosts.bomb,1);assert.equal(got.coins,second.coins);assert.equal(got.seeds,second.seeds);
 const restored=open({getItem:key=>key===KEY?JSON.stringify(got):null}).value;
 assert.deepEqual(restored.collectionAwards,{'chapters-2':true});
 assert.equal(reward(restored,'chapters-2'),restored);
 assert.throws(()=>reward(restored,'chapters-2','second-attempt'),/уже получена/);
 assert.throws(()=>reward(restored,'chapters-5'),/Сначала/);
});
test('common set counts distinct farm crops only and gives seeds, not coins',()=>{
 const p=wins(20);p.collection.tomato=10;p.collection['unrecognized-crop']=20;
 assert.equal(collectionAwardCount(p,collectionAwards['crops-2']),1);
 assert.throws(()=>reward(p,'crops-2'),/Сначала/);
 p.collection.pumpkin=30;const got=reward(p,'crops-2');
 assert.equal(got.seeds,p.seeds+2);assert.equal(got.coins,p.coins);
 assert.throws(()=>reward(got,'crops-5'),/Сначала/);
});
test('completed sets give only the promised charge and unknown claims are rejected',()=>{
 const p=wins(50);
 for(const key of collectionAwards['crops-5'].keys)p.collection[key]=1;
 assert.throws(()=>reward(p,'not-a-milestone'),/Нет такой/);
 const all=reward(reward(p,'crops-5'),'chapters-5');
 assert.equal(all.boosts.fire,1);assert.equal(all.boosts.rainbow,1);assert.equal(all.boosts.bomb,0);
 assert.equal(all.coins,p.coins);assert.equal(all.seeds,p.seeds);
});
