import {goalCaption,titles} from '../src/content/first.mjs';
import {allCrops,growthStage} from '../src/model/profile.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,change,store,open,dayKey,KEY} from '../src/model/profile.mjs';
function memory(){const d=new Map();return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v),removeItem:k=>d.delete(k)};}
function wins(n=5){let p=fresh();for(let i=1;i<=n;i++)p=change(p,'win:'+i,{type:'win',level:'L0'+i,stars:2});return p;}
test('five first wins, better replay, repeat duplicate, and designed economy',()=>{
 let p=wins();assert.deepEqual([p.coins,p.seeds],[400,10]);
 p=change(p,'buy:bomb',{type:'buy',key:'bomb'});
 assert.equal(change(p,'buy:bomb',{type:'buy',key:'bomb'}),p);
 p=change(p,'upgrade:1',{type:'upgrade'});assert.deepEqual([p.coins,p.seeds,p.tier,p.boosts.bomb],[10,7,2,1]);
 p=change(p,'replay:1',{type:'win',level:'L01',stars:3});assert.equal(p.coins,10);assert.equal(p.best.L01,3);
});
test('locked levels, upgrade and shortfall do not mutate balances',()=>{
 const p=fresh();assert.throws(()=>change(p,'x',{type:'win',level:'L02',stars:1}),/Сначала/);
 assert.throws(()=>change(p,'x',{type:'upgrade'}),/уровень 3/);
 assert.throws(()=>change(p,'x',{type:'buy',key:'constructor'}),/Нет такого/);
 assert.throws(()=>change(p,'x',{type:'buy',key:'bomb'}),/140 монет/);assert.equal(p.coins,0);
});
test('plant absolute time, one harvest and unique collection',()=>{
 let p=change(wins(1),'sow',{type:'plant',key:'tomato'},1000);
 assert.equal(p.seeds,1);const ready=p.plant.readyAt;assert.equal(ready,481000);
 assert.throws(()=>change(p,'harvest:sow',{type:'harvest',key:'sow'},ready-1),/не готов/);
 p=change(p,'harvest:sow',{type:'harvest',key:'sow'},ready);assert.equal(p.coins,115);assert.equal(p.plant,null);assert.equal(p.collection.tomato,ready);
 assert.equal(change(p,'harvest:sow',{type:'harvest',key:'sow'},ready),p);
});
test('daily UTC+10 boundary, no reset on missed days, no claim after backward clock',()=>{
 const before=Date.UTC(2026,0,1,13,59,59);
 assert.equal(dayKey(before)+1,dayKey(before+1000));
 let p=change(fresh(),'d1',{type:'daily'},before);
 assert.equal(p.coins,50);assert.throws(()=>change(p,'dup',{type:'daily'},before));
 p=change(p,'d4',{type:'daily'},before+5*86400000);assert.equal(p.seeds,1);assert.equal(p.dayIndex,2);
 assert.throws(()=>change(p,'back',{type:'daily'},before+86400000));
});
test('purchased item spends once and saves an accepted plan',()=>{
 let p=change(wins(2),'b',{type:'buy',key:'bomb'});const snap={level:'L02',turn:1};
 p=change(p,'use:stage:1',{type:'use',key:'bomb',snapshot:snap});assert.equal(p.boosts.bomb,0);assert.deepEqual(p.resume,snap);
 assert.equal(change(p,'use:stage:1',{type:'use',key:'bomb',snapshot:snap}),p);
});
test('stored revisions, recovery and write rejection',()=>{
 const m=memory();const p=store(m,'1',{type:'win',level:'L01',stars:2},0);
 assert.throws(()=>store(m,'2',{type:'buy',key:'bomb'},0),/другом окне/);
 const n=store(m,'3',{type:'lesson',value:'done'},p.rev);
 assert.equal(n.rev,2);m.setItem(KEY,'{');const back=open(m);assert.equal(back.value.rev,1);assert.match(back.warning,/резервная/);
 const denied={getItem:()=>null,setItem:()=>{throw Error('denied');}};
 assert.throws(()=>store(denied,'1',{type:'win',level:'L01',stars:2},0),/Данные не списаны/);
});
test('a simulated 50-level progression: five chapter claims, no bonus replay',()=>{
 let p=fresh();for(let i=1;i<=50;i++)p=change(p,'campaign:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
 assert.equal(p.coins,5100);assert.equal(p.seeds,115);assert.equal(Object.keys(p.chapters).length,5);
 assert.equal(Object.keys(p.collection).length,5);
 p=change(p,'replay:50',{type:'win',level:'L50',stars:3});
 assert.equal(p.coins,5100);assert.equal(p.best.L50,3);
 assert.throws(()=>change(p,'invalid:51',{type:'win',level:'L51',stars:3}));
});

test('a missing primary restores the last backup and preserves it on the next write',()=>{
 const m=memory();const p=store(m,'1',{type:'win',level:'L01',stars:2},0);
 store(m,'2',{type:'win',level:'L02',stars:3},p.rev);
 const backup=m.getItem(KEY+'.backup');m.removeItem(KEY);
 const restored=open(m);
 assert.deepEqual(restored.value.best,{L01:2});
 assert.deepEqual([restored.value.coins,restored.value.seeds],[80,2]);
 assert.match(restored.warning,/отсутствует.*резервная/);assert.notEqual(restored.readOnly,true);
 store(m,'recover:skip',{type:'lesson',value:'skip'},restored.value.rev);
 const reopened=open(m);
 assert.equal(reopened.warning,'');assert.equal(reopened.value.lesson,'skip');
 assert.equal(reopened.value.coins,80);assert.deepEqual(reopened.value.best,{L01:2});
 assert.equal(m.getItem(KEY+'.backup'),backup);
});
test('only two absent records allow a new profile; unusable records are not overwritten',()=>{
 const clean=memory();assert.deepEqual(open(clean),{value:fresh(),warning:''});
 for(const key of [KEY,KEY+'.backup']){
  const broken=memory();broken.setItem(key,'null');
  assert.equal(open(broken).readOnly,true);
  assert.throws(()=>store(broken,'new',{type:'lesson',value:'skip'},0),/Не удалось сохранить/);
  assert.equal(broken.getItem(key),'null');assert.equal(broken.getItem(key===KEY?KEY+'.backup':KEY),null);
 }
});

test('Expansion prices and crop permissions are transactional; old profiles still open',()=>{
 let p=fresh();
 assert.throws(()=>change(p,'blocked',{type:'expand',slot:'corn'}),/закрыт/);
 for(let i=1;i<=10;i++)p=change(p,'chapter:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
 p=change(p,'second-plot',{type:'expand',slot:'corn'});
 assert.deepEqual([p.coins,p.seeds,p.extraPlots.corn],[430,19,null]);
 assert.equal(change(p,'second-plot',{type:'expand',slot:'corn'}),p);
 assert.throws(()=>change(p,'second-plot-new',{type:'expand',slot:'corn'}),/уже открыт/);
 const at=1000;
 assert.throws(()=>change(p,'bad-culture',{type:'plant',key:'tomato',slot:'corn'},at),/закрыта/);
 p=change(p,'base-bed',{type:'plant',key:'tomato'},at);
 p=change(p,'corn-bed',{type:'plant',key:'corn',slot:'corn'},at);
 assert.deepEqual([p.seeds,p.plant.type,p.extraPlots.corn.readyAt],[16,'tomato',2101000]);
 assert.throws(()=>change(p,'wrong-plot',{type:'harvest',key:'corn-bed'},2101000));
 assert.throws(()=>change(p,'early-corn',{type:'harvest',key:'corn-bed',slot:'corn'},2100999));
 p=change(p,'corn-harvest',{type:'harvest',key:'corn-bed',slot:'corn'},2101000);
 assert.equal(p.coins,530);assert.equal(p.collection.corn,2101000);assert.equal(p.plant.type,'tomato');
 assert.equal(change(p,'corn-harvest',{type:'harvest',key:'corn-bed',slot:'corn'},2101000),p);
 const m=memory();m.setItem(KEY,JSON.stringify(p));assert.deepEqual(open(m).value,p);
});

test('Full-campaign optional purchases use exactly the design budget and two decor placements never duplicate an item',()=>{
 let p=fresh();for(let i=1;i<=50;i++)p=change(p,'all:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
 p=change(p,'basic',{type:'upgrade'});
 for(const slot of ['corn','orchard','yard','warm'])p=change(p,'extra:'+slot,{type:'expand',slot});
 assert.deepEqual([p.coins,p.seeds],[1130,89]);
 assert.throws(()=>change(p,'bad-yard',{type:'plant',slot:'yard',key:'tomato'}));
 for(const key of ['lantern','daisies'])p=change(p,'decor:'+key,{type:'buy',key});
 p=change(p,'front',{type:'equip',key:'daisies'});p=change(p,'side',{type:'equip',slot:'yard',key:'lantern'});
 assert.deepEqual([p.equipped,p.yardDecor],['daisies','lantern']);
 p=change(p,'shift',{type:'equip',slot:'yard',key:'daisies'});
 assert.deepEqual([p.equipped,p.yardDecor],[null,'daisies']);
});


test('real-time visual growth changes four ways and accepts a legacy planted date',()=>{
 const planted=change(wins(1),'stages',{type:'plant',key:'tomato'},1000).plant;
 assert.equal(planted.plantedAt,1000);
 const old={...planted,readyAt:601000};delete old.plantedAt;
 for(const [delta,wanted] of [[0,'sprout'],[143999,'sprout'],[144000,'leaves'],[335999,'leaves'],[336000,'ripening'],[479999,'ripening'],[480000,'ripe']]){
  assert.equal(growthStage(planted,1000+delta),wanted);
 }
 for(const [delta,wanted] of [[0,'sprout'],[179999,'sprout'],[180000,'leaves'],[419999,'leaves'],[420000,'ripening'],[599999,'ripening'],[600000,'ripe']]){
  assert.equal(growthStage(old,1000+delta),wanted);
 }
 assert.equal(growthStage(null,600000),'empty');
});

test('watermelon uses the old saved crop key, timer and reward across reload',()=>{
 let p=fresh();for(let i=1;i<=40;i++)p=change(p,'old:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:2});
 p=change(p,'warm-bed',{type:'expand',slot:'warm'});
 p=change(p,'seed-old',{type:'plant',slot:'warm',key:'zucchini'},1000);
 assert.equal(p.extraPlots.warm.reward,210);
 assert.equal(p.extraPlots.warm.readyAt,5701000);
 p.extraPlots.warm.readyAt=7201000;
 p.extraPlots.warm.reward=280; // A crop planted before the balance update keeps its promised payout.
 const m=memory();m.setItem(KEY,JSON.stringify(p));p=open(m).value;
 assert.equal(titles.zucchini,'Арбуз');
 assert.equal(allCrops.zucchini.title,'Арбуз');
 assert.equal(goalCaption({key:'collect',type:'zucchini'}),'Собрать арбузы');
 assert.deepEqual([p.extraPlots.warm.type,p.extraPlots.warm.readyAt,p.extraPlots.warm.reward],['zucchini',7201000,280]);
 const after=change(p,'old-harvest',{type:'harvest',slot:'warm',key:'seed-old'},7201000);
 assert.equal(after.coins,p.coins+280);
 assert.equal(after.collection.zucchini,7201000);
});

test('tomato wait is tied to the crop, not campaign progress',()=>{
 let p=fresh(),first;
 for(let i=1;i<=50;i++){
  p=change(p,'wait-level:'+i,{type:'win',level:'L'+String(i).padStart(2,'0'),stars:1});
  if(i===1)first=p;
 }
 for(const source of [first,p]){
  const planted=change(source,'wait-crop',{type:'plant',key:'tomato'},1000).plant;
  assert.equal(planted.readyAt,481000);
 }
});
