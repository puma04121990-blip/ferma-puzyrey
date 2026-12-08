import {collectionView} from '../content/release.mjs';
import {atlasLayer,cropStage} from './presentation.mjs';
import {boosts,decor,crops,allCrops,expansions,ownsExpansion,plantAt,daily,dayKey} from '../model/profile.mjs';
import {readFruit} from './board.mjs';
const names={farm:'Ферма',map:'Уровни',harvest:'Урожай',collection:'Коллекция',shop:'Магазин'};
const img=(k)=>'<img src="'+readFruit(k)+'" alt="">';
const field=(text)=>'<p class="small">'+text+'</p>';
export const tabs=active=>'<nav class="tabs wood" aria-label="Разделы">'+Object.entries(names).map(([k,t])=>'<button data-do="'+k+'" '+(active===k?'aria-current="page"':'')+'>'+t+'</button>').join('')+'</nav>';
export const timeLeft=(end,t=Date.now())=>{const s=Math.ceil(Math.max(0,end-t)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
export const stateLabel=(p,t)=>!p.plant?'Пусто':p.plant.readyAt<=t?'Готово':'Растёт';
export const gift=(list)=>list[0]==='coins'?list[1]+' монет':list[0]==='seeds'?list[1]+' сем.':list[1]+' Радуга';
export function boosterButton(k,n,selected,title){
 return '<button class="power'+(selected?' selected':'')+'" data-do="arm:'+k+'" aria-pressed="'+selected+'" aria-label="'+title+', зарядов: '+n+'">'+img(k)+'<span>'+n+'</span></button>';
}
function expansionCards(p,btn,t,released,onlyOwn=false){
 return Object.entries(expansions).filter(([slot,x])=>x.crop&&p.best[x.level]&&released.some(l=>l.id===x.level)&&(!onlyOwn||ownsExpansion(p,slot))).map(([slot,x])=>{
  const owned=ownsExpansion(p,slot),at=plantAt(p,slot),ready=at&&at.readyAt<=t;
  return '<div class="info-card paper field-card" data-slot="'+slot+'"'+(at&&!ready?' data-farm-ripe="'+at.readyAt+'"':'')+
   '>'+img(x.crop)+'<div><h2>'+x.title+'</h2><p>'+(!owned?x.coins+' монет и '+x.seeds+' семян':
    !at?'Пусто':(ready?'Готово':'Растёт')+' · '+allCrops[x.crop].title)+'</p></div>'+
   (owned?btn('plot:'+slot,ready?'Открыть готовую грядку':'К грядке','green'):btn('expand:'+slot,'Открыть участок','wood'))+'</div>';
 }).join('');
}
export function bodies(key,p,btn,t=Date.now(),sub='',released=[]){
 const planted=p.plant,plantName=planted?crops[planted.type].title:'',ready=planted&&planted.readyAt<=t;
 if(key==='farm'){
  const equipped=p.equipped?'<p class="farm-flower">'+(p.equipped==='daisies'?'✿ Ромашки':'◆ Фонарь')+' во дворе</p>':'';
  return '<div class="info-card paper field-card"'+(planted&&!ready?' data-farm-ripe="'+planted.readyAt+'"':'')+'>'+img(planted?.type||'tomato')+'<div><h2>Общий огород · ур. '+p.tier+'</h2><p>'+stateLabel(p,t)+(planted?' · '+plantName:'')+'</p></div>'+
   btn('plot',ready?'Открыть готовую грядку':'К грядке','green')+equipped+'</div>'+expansionCards(p,btn,t,released);
 }
 if(key==='harvest'){
  return (!planted?'<section class="crop-stage wood">'+atlasLayer('harvest-crew','crop-crew')+'<div class="harvest-pedestal"><h2 class="crop-title">Пока ничего не посажено</h2><p>Загляни на грядку, чтобы вырастить урожай.</p>'+btn('farm','На ферму','green')+'</div></section>':
  cropStage({title:plantName,reward:planted.reward},ready,'<span data-clock="'+planted.readyAt+'">'+(ready?'':timeLeft(planted.readyAt,t))+'</span>',
   btn(ready?'harvest-one':'plot',ready?'Собрать':'Открыть грядку','green')))+expansionCards(p,btn,t,released,true);
 }
 if(key==='collection'){
  const mode=sub||'common', cv=collectionView(p,released), found='Найдено';
  const shelf=mode==='rare'?(cv.rare.length?cv.rare.map(k=>'<div class="info-card paper"><span aria-hidden="true">'+(k.earned?'★':'🔒')+'</span><div><h2>'+k.label+'</h2><p>'+(k.earned?found:'Закрыто · пройди уровень '+k.end)+'</p></div></div>').join(''):
    '<div class="empty paper">Карточки глав появятся, когда будут доступны их финалы.</div>'):
   mode==='season'?'<div class="empty paper">Пока нет доступных наборов.</div>':
   cv.common.map(k=>'<div class="info-card paper">'+(k.earned?img(k.id):'<span class="silhouette" aria-hidden="true">'+img(k.id)+'</span>')+
    '<div><h2>'+k.label+'</h2><p>'+(k.earned?found:'Закрыто · собери первый урожай')+'</p></div>'+btn('card:'+k.id,'Подробнее')+'</div>').join('');
  return '<div class="empty paper"><strong>Открыто '+cv.earned+'/'+cv.total+'</strong><div class="catalog-mini">'+
  btn('collection:common','Обычные')+btn('collection:rare','Редкие')+btn('collection:season','Праздничные')+'</div></div>'+shelf;
 }
 if(key==='shop'){
  const mode=sub||'boost';
  return '<header class="market-banner">'+atlasLayer('shop-crew','market-cast')+'<div class="market-tabs" aria-label="Витрина">'+
   ['boost','decor'].map((m,i)=>'<button class="'+(m===mode?'purple':'wood')+'" aria-pressed="'+(m===mode)+'" data-do="shop:'+m+'">'+['Бустеры','Декор'][i]+'</button>').join('')+'</div></header>'+
   '<div class="market-list">'+Object.entries(mode==='boost'?boosts:decor).map(([k,x])=>{
    const owned=mode==='decor'&&p.owned.includes(k),placed=p.equipped===k;
    return '<article class="market-item paper">'+(mode==='boost'?img(k):'<span aria-hidden="true" class="farm-flower">◆</span>')+
     '<div class="market-description"><h2>'+x.title+'</h2><p>'+(mode==='boost'?x.details:'Украшение для двора. Не влияет на бой.')+'</p>'+
     (mode==='boost'?'<span class="market-stock">Запас: '+p.boosts[k]+'</span>':'')+'</div>'+
     '<div class="market-price">'+(!owned?'<b><i class="coin" aria-hidden="true"></i>'+x.price+'</b>':'')+
     btn(owned?'equip:'+k:'buy:'+k,owned?(placed?'Снять':'Установить'):p.coins<x.price?'Не хватает '+(x.price-p.coins):'Купить',!owned&&p.coins<x.price?'wood':'green')+'</div></article>';
   }).join('')+'</div>';
 }
 return '';
}
export function detail(key,p,btn,t=Date.now(),slot=''){
 if(key==='plot'){
  const a=plantAt(p,slot), suffix=slot?':'+slot:'';
  if(a)return img(a.type)+'<p>'+allCrops[a.type].title+' · '+(a.readyAt<=t?'Готово':'Растёт')+'</p>'+
   (a.readyAt<=t?btn('harvest-one'+suffix,'Собрать · +'+a.reward+' монет','green'):
     field('Осталось <span data-clock="'+a.readyAt+'">'+timeLeft(a.readyAt,t)+'</span>'))+btn('close','Закрыть');
  if(slot){
   const c=allCrops[expansions[slot].crop];
   return '<p>Пустая грядка · 1 свободный слот</p>'+btn('plant:'+expansions[slot].crop+suffix,'Посадить: '+c.title+' · '+c.price+' сем.','green')+btn('close','Закрыть');
  }
  const possible=p.best.L03&&p.tier===1;
  return '<p>Пустая грядка · 1 свободный слот</p>'+
  Object.entries(crops).filter(([k])=>k==='tomato'||p.tier===2).map(([k,c])=>btn('plant:'+k,'Посадить: '+c.title+' · '+c.price+' сем.','green')).join('')+
  (p.tier<2?btn('upgrade',possible?'Улучшить до уровня 2':'Улучшение · после уровня 3'):'')+btn('close','Закрыть');
 }
 if(key==='daily'){
  const now=dayKey(t),available=p.day===null||p.day<now;
  const cycleEnded=!available&&p.dayIndex===0;
  const cells=daily.map((g,i)=>{
   const claimed=i<p.dayIndex||cycleEnded,today=available&&i===p.dayIndex;
   return '<span class="'+(today?'today':claimed?'claimed':'future')+'"><b>День '+(i+1)+'</b><br>'+gift(g)+'<br>'+(claimed?'✓ Получено':today?'Сегодня':'Позже')+'</span>';
  }).join('');
  return '<div class="dates">'+cells+'</div><p>'+(available?'Сегодня: '+gift(daily[p.dayIndex]):'Сегодня уже получено. Новый день в 00:00 UTC+10.')+'</p>'+
    (available?btn('claim','Забрать','green'):'')+btn('close','Закрыть');
 }
 return '';
}
