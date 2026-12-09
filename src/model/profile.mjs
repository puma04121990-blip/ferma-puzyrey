import {collectionAwards,collectionAwardCount} from './collection-awards.mjs';
export const KEY='babyl-atlas-2026-v2';
export const boosts={rainbow:{title:'Радуга',price:180,details:'Берёт цвет крупнейшей достижимой соседней группы.'},bomb:{title:'Бомба',price:140,details:'Клетка удара и её соседи.'},fire:{title:'Огонь',price:220,details:'До трёх клеток на линии выстрела.'}};
export const decor={daisies:{title:'Ромашки',price:230},lantern:{title:'Фонарь',price:360}};
export const crops={tomato:{title:'Томат',price:1,minutes:8,reward:35},pumpkin:{title:'Тыква',price:2,minutes:20,reward:80}};
export const expansions={
 corn:{title:'Кукурузный участок',level:'L10',coins:470,seeds:4,crop:'corn'},
 orchard:{title:'Фруктовый сад',level:'L20',coins:750,seeds:5,crop:'plum'},
 yard:{title:'Старый двор',level:'L30',coins:1050,seeds:6},
 warm:{title:'Тёплая грядка',level:'L40',coins:1450,seeds:8,crop:'zucchini'}
};
// Keep the existing zucchini key in saved beds, collections and campaign routes; it is now displayed as watermelon.
export const allCrops={...crops,corn:{title:'Кукуруза',price:2,minutes:35,reward:100},
 plum:{title:'Слива',price:3,minutes:60,reward:165},zucchini:{title:'Арбуз',price:3,minutes:95,reward:210}};
export const ownsExpansion=(p,slot)=>Object.hasOwn(p.extraPlots??{},slot);
export const plantAt=(p,slot)=>slot?p.extraPlots?.[slot]??null:p.plant;
const legacyMinutes={tomato:10,pumpkin:30,corn:45,plum:75,zucchini:120};
export const cropWait=m=>m<60?m+' мин':Math.floor(m/60)+' ч'+(m%60?' '+m%60+' мин':'');
export function growthProgress(plant,now=Date.now()){
 if(!plant)return 0;
 const start=plant.plantedAt??plant.readyAt-(legacyMinutes[plant.type]??allCrops[plant.type].minutes)*60000;
 return Math.min(1,Math.max(0,(now-start)/Math.max(1,plant.readyAt-start)));
}
export function growthStage(plant,now=Date.now()){
 if(!plant)return 'empty';
 if(now>=plant.readyAt)return 'ripe';
 const grown=growthProgress(plant,now);
 return grown<.30?'sprout':grown<.70?'leaves':'ripening';
}
export const daily=[['coins',50],['seeds',1],['coins',75],['rainbow',1],['coins',100],['seeds',2],['coins',150]];
// Recovery piggybacks on the same once-a-day claim, rather than opening a repeatable faucet.
export const seedRescue=p=>p.seeds===0&&Boolean(p.best.L01)&&daily[p.dayIndex][0]!=='seeds';
export const dayKey=t=>Math.floor((t+36000000)/86400000);
export const fresh=()=>({version:2,rev:0,coins:0,seeds:0,best:{},chapters:{},lesson:null,sound:true,music:true,reduce:false,boosts:{rainbow:0,bomb:0,fire:0},owned:[],equipped:null,tier:1,plant:null,collection:{},day:null,dayIndex:0,events:[],resume:null});
export const unlocked=(p,levels)=>{const u=levels.findIndex(l=>!p.best[l.id]);return u<0?levels.length-1:u};
export const complete=(p,levels)=>levels.every(l=>p.best[l.id]);
const invariant=(x,msg)=>{if(!x)throw new Error(msg);};
const levelPattern=/^L(0[1-9]|[1-4][0-9]|50)$/;
export const chapterEnds={10:'village',20:'corn',30:'orchard',40:'old-farm',50:'snow'};
const districtOf=num=>Math.floor((num-1)/10);
export const levelReward=num=>({coins:80+5*districtOf(num),seeds:2});
export const chapterReward=num=>chapterEnds[num]?{coins:100+10*districtOf(num),seeds:3}:null;
export const chapterLabels={village:'Деревенский старт',corn:'Кукурузные поля',orchard:'Фруктовый сад','old-farm':'Заброшенная ферма',snow:'Морозная долина'};
const natural=x=>Number.isSafeInteger(x)&&x>=0;
export function validate(p){
 invariant(p&&p.version===2&&natural(p.rev)&&natural(p.coins)&&natural(p.seeds),'Повреждено сохранение.');
 invariant(p.best&&Object.entries(p.best).every(([k,n])=>levelPattern.test(k)&&[1,2,3].includes(n)),'Повреждён прогресс.');
 invariant(Object.keys(boosts).every(k=>natural(p.boosts?.[k]))&&[1,2].includes(p.tier),'Повреждён инвентарь.');
 invariant(natural(p.dayIndex)&&p.dayIndex<daily.length&&(p.day===null||Number.isSafeInteger(p.day)),'Повреждён календарь.');
 invariant(Array.isArray(p.events)&&Array.isArray(p.owned)&&p.owned.every(k=>k in decor)&&(!p.equipped||p.owned.includes(p.equipped))&&p.collection,'Повреждены предметы.');
 const hasPlant=(plant,allowed)=>plant==null||(Boolean(plant)&&allowed.includes(plant.type)&&
  typeof plant.id==='string'&&natural(plant.readyAt)&&natural(plant.reward)&&(plant.plantedAt===undefined||(natural(plant.plantedAt)&&plant.plantedAt<plant.readyAt)));
 invariant(hasPlant(p.plant,Object.keys(crops)),'Повреждена посадка.');
 invariant(p.extraPlots===undefined||(p.extraPlots&&typeof p.extraPlots==='object'&&!Array.isArray(p.extraPlots)&&
  Object.entries(p.extraPlots).every(([slot,plant])=>Object.hasOwn(expansions,slot)&&
   hasPlant(plant,[expansions[slot].crop].filter(Boolean)))),'Повреждены дополнительные участки.');
 invariant(p.collectionAwards===undefined||(p.collectionAwards&&typeof p.collectionAwards==='object'&&!Array.isArray(p.collectionAwards)&&
  Object.entries(p.collectionAwards).every(([key,v])=>Object.hasOwn(collectionAwards,key)&&v===true)),'Повреждены награды коллекции.');
 invariant(!p.yardDecor||(ownsExpansion(p,'yard')&&p.owned.includes(p.yardDecor)&&p.yardDecor!==p.equipped),'Повреждён декор двора.');
 return p;
}
export function change(prev,id,cmd,now=Date.now()){
 invariant(typeof id==='string'&&id.length>0&&id.length<120,'Неверная операция.');
 if(prev.events.includes(id))return prev;
 const p=structuredClone(prev);
 const charge=(key,n)=>{invariant(p[key]>=n,`Не хватает ${n-p[key]} ${key==='coins'?'монет':'семян'}.`);p[key]-=n;};
 switch(cmd.type){
 case 'lesson': invariant(['done','skip'].includes(cmd.value),'Неверный урок.');p.lesson=cmd.value;break;
 case 'setting': invariant(['music','sound','reduce'].includes(cmd.key),'Нет такой настройки.');p[cmd.key]=Boolean(cmd.value);break;
 case 'win': {
  invariant(levelPattern.test(cmd.level)&&[1,2,3].includes(cmd.stars),'Неверный результат.');
  const num=Number(cmd.level.slice(1));invariant(num===1||p.best['L'+String(num-1).padStart(2,'0')],'Сначала пройди предыдущий уровень.');
  if(!p.best[cmd.level]){
   const first=levelReward(num);p.coins+=first.coins;p.seeds+=first.seeds;
   const ch=chapterEnds[num];p.chapters??={};if(ch&&!p.chapters[ch]){
    const chest=chapterReward(num);p.chapters[ch]=true;p.coins+=chest.coins;p.seeds+=chest.seeds;p.collection['chapter:'+ch]=now;
   }
  }
  p.best[cmd.level]=Math.max(p.best[cmd.level]??0,cmd.stars);p.resume=null;break;
 }
 case 'collection-award': {
  const reward=Object.hasOwn(collectionAwards,cmd.key)&&collectionAwards[cmd.key];
  invariant(reward,'Нет такой награды коллекции.');
  invariant(!Object.hasOwn(p.collectionAwards??{},cmd.key),'Награда уже получена.');
  invariant(collectionAwardCount(p,reward)>=reward.n,'Сначала собери нужные карточки.');
  if(reward.seeds)p.seeds+=reward.seeds;
  if(reward.boost)p.boosts[reward.boost]++;
  p.collectionAwards??={};p.collectionAwards[cmd.key]=true;break;
 }
 case 'buy': {
  const b=Object.hasOwn(boosts,cmd.key)&&boosts[cmd.key], d=Object.hasOwn(decor,cmd.key)&&decor[cmd.key];
  invariant(b||d,'Нет такого товара.');invariant(!d||!p.owned.includes(cmd.key),'Этот декор уже куплен.');
  charge('coins',(b||d).price);if(b)p.boosts[cmd.key]++;else p.owned.push(cmd.key);break;
 }
 case 'equip': {
  invariant(cmd.key===null||p.owned.includes(cmd.key),'Сначала купи декор.');
  if(cmd.slot==='yard'){
   invariant(ownsExpansion(p,'yard'),'Старый двор пока закрыт.');
   if(cmd.key&&p.equipped===cmd.key)p.equipped=null;
   p.yardDecor=cmd.key;
  }else{
   if(cmd.key&&p.yardDecor===cmd.key)p.yardDecor=null;
   p.equipped=cmd.key;
  }
  break;
 }
 case 'use': invariant(Object.hasOwn(boosts,cmd.key)&&p.boosts[cmd.key]>0,'Нет зарядов.');p.boosts[cmd.key]--;p.resume=cmd.snapshot;break;
 case 'round': p.resume=cmd.snapshot??null;break;
 case 'upgrade':
  invariant(p.best.L03,'Сначала пройди уровень 3.');invariant(p.tier===1&&!p.plant,'Собери урожай перед улучшением.');
  charge('coins',250);charge('seeds',3);p.tier=2;break;
 case 'expand': {
  const x=Object.hasOwn(expansions,cmd.slot)&&expansions[cmd.slot];
  invariant(x&&p.best[x.level],'Участок пока закрыт.');invariant(!ownsExpansion(p,cmd.slot),'Участок уже открыт.');
  charge('coins',x.coins);charge('seeds',x.seeds);p.extraPlots??={};p.extraPlots[cmd.slot]=null;break;
 }
 case 'plant': {
  const c=Object.hasOwn(allCrops,cmd.key)&&allCrops[cmd.key];
  const slot=cmd.slot??null;
  invariant(c&&(slot?ownsExpansion(p,slot)&&expansions[slot].crop===cmd.key:
   Object.hasOwn(crops,cmd.key)&&(p.tier===2||cmd.key==='tomato')),'Культура закрыта.');
  invariant(!plantAt(p,slot),'Грядка уже занята.');charge('seeds',c.price);
  const planted={id,type:cmd.key,plantedAt:now,readyAt:now+c.minutes*60000,reward:c.reward};
  if(slot)p.extraPlots[slot]=planted;else p.plant=planted;
  break;
 }
 case 'harvest': {
  const slot=cmd.slot??null,planted=plantAt(p,slot);
  invariant(planted?.id===cmd.key&&planted.readyAt<=now,'Урожай ещё не готов или уже собран.');
  p.coins+=planted.reward;p.collection[planted.type]??=now;
  if(slot)p.extraPlots[slot]=null;else p.plant=null;
  break;
 }
 case 'daily': {
  const today=dayKey(now);
  invariant(p.day===null||today>p.day,'Бонус уже получен.');const [key,n]=daily[p.dayIndex];const rescue=seedRescue(p);
  if(Object.hasOwn(boosts,key))p.boosts[key]+=n;else p[key]+=n;
  if(rescue)p.seeds++;
  p.day=today;p.dayIndex=(p.dayIndex+1)%daily.length;break;
 }
 default: throw new Error('Неизвестная операция.');
 }
 p.rev++;p.events=[...p.events.slice(-127),id];return validate(p);
}
const read=(storage,k)=>{const v=storage.getItem(k);return v===null?null:JSON.parse(v);};
const recovery=(storage,key)=>{
 try{
  const raw=storage.getItem(key);
  return raw===null?{status:'missing'}:{status:'valid',value:validate(JSON.parse(raw))};
 }catch{return {status:'invalid'};}
};
export function open(storage){
 const primary=recovery(storage,KEY);
 if(primary.status==='valid')return {value:primary.value,warning:''};
 const backup=recovery(storage,KEY+'.backup');
 if(backup.status==='valid')return {value:backup.value,warning:
  primary.status==='missing'?'Основная запись отсутствует. Открыта резервная копия.':'Основная запись повреждена. Открыта резервная копия.'};
 if(primary.status!=='missing'||backup.status!=='missing')
  return {value:fresh(),warning:'Сохранение недоступно. Запись отключена, чтобы не потерять данные.',readOnly:true};
 const p=fresh();
 try{
  const v=read(storage,'babyl-atlas-2026-v1');
  if(['done','skip'].includes(v?.lesson))p.lesson=v.lesson;
  if([1,2,3].includes(v?.best)){p.best.L01=v.best;p.coins=100;p.seeds=2;}
  if(v){p.sound=v.sound!==false;p.music=v.music!==false;p.reduce=v.reduce===true;}
 }catch{}
 return {value:p,warning:''};
}
export function store(storage,id,cmd,expected,now=Date.now()){
 const {value,readOnly}=open(storage);invariant(!readOnly,'Не удалось сохранить.');
 if(value.events.includes(id))return value;
 invariant(value.rev===expected,'Сохранение изменилось в другом окне. Обнови страницу.');
 const p=change(value,id,cmd,now);
 try{storage.setItem(KEY+'.backup',JSON.stringify(value));storage.setItem(KEY,JSON.stringify(p));}
 catch{throw new Error('Не удалось сохранить. Данные не списаны.');}
 return p;
}
