import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,change} from '../src/model/profile.mjs';
import {levels} from '../src/content/first.mjs';
import {collectionView,mapView,terminalCaption} from '../src/content/release.mjs';
const sample=n=>Array.from({length:n},(_,i)=>({id:'L'+String(i+1).padStart(2,'0'),num:i+1}));
test('released nodes only, first five unchanged, next district starts with the actual next level',()=>{
 let p=fresh(),map=mapView(p,levels);
 assert.equal(map.items.length,10);assert.deepEqual(map.items[0].pin,[34,86]);
 assert.equal(map.caption,'Деревенский старт · 1–10');assert.equal(map.items.filter(x=>!x.locked).length,1);
 for(const l of sample(10))p=change(p,'w'+l.id,{type:'win',level:l.id,stars:2});
 p=JSON.parse(JSON.stringify(p));
 assert.equal(mapView(p,sample(10)).items.at(-1).level.num,10);
 map=mapView(p,sample(11));assert.equal(map.caption,'Кукурузные поля · 11–11');
 assert.deepEqual(map.items.map(x=>[x.level.num,x.locked]),[[11,false]]);
 assert.equal(terminalCaption(10,sample(10)),'Все доступные уровни пройдены.');
});
test('L10 rare card counts only when that chapter really ships and survives replay',()=>{
 let p=fresh();for(const l of sample(10))p=change(p,'w'+l.id,{type:'win',level:l.id,stars:2});
 p.collection.tomato=1000;p.collection.pumpkin=1001;
 let v=collectionView(p,levels.slice(0,5));assert.deepEqual([v.earned,v.total,v.rare.length],[2,2,0]);
 v=collectionView(p,sample(11));assert.deepEqual([v.earned,v.total,v.rare[0].earned],[3,3,true]);
 p=change(p,'replay',{type:'win',level:'L10',stars:3});
 assert.deepEqual([p.coins,p.seeds,p.best.L10],[1150,23,3]);
});
