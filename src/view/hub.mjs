import {atlasLayer,cropStage} from './presentation.mjs';
import {boosts,decor,crops,daily,dayKey} from '../model/profile.mjs';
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
export function bodies(key,p,btn,t=Date.now(),sub=''){
 const planted=p.plant,plantName=planted?crops[planted.type].title:'',ready=planted&&planted.readyAt<=t;
 if(key==='farm'){
  const equipped=p.equipped?'<p class="farm-flower">'+(p.equipped==='daisies'?'✿ Ромашки':'◆ Фонарь')+' во дворе</p>':'';
  return '<div class="info-card paper field-card">'+img(planted?.type||'tomato')+'<div><h2>Общий огород · ур. '+p.tier+'</h2><p>'+stateLabel(p,t)+(planted?' · '+plantName:'')+'</p></div>'+
   btn('plot',ready?'Открыть готовую грядку':'К грядке','green')+equipped+'</div>';
 }
 if(key==='harvest'){
  return !planted?'<section class="crop-stage wood">'+atlasLayer('harvest-crew','crop-crew')+'<div class="harvest-pedestal"><h2 class="crop-title">Пока ничего не посажено</h2><p>Загляни на грядку, чтобы вырастить урожай.</p>'+btn('farm','На ферму','green')+'</div></section>':
  cropStage({title:plantName,reward:planted.reward},ready,'<span data-clock="'+planted.readyAt+'">'+(ready?'':timeLeft(planted.readyAt,t))+'</span>',
   btn(ready?'harvest-one':'plot',ready?'Собрать':'Открыть грядку','green'));
 }
 if(key==='collection'){
  const mode=sub||'common', collected=Object.keys(crops).filter(k=>Object.hasOwn(p.collection,k)).length;
  return '<div class="empty paper"><strong>Открыто '+collected+'/2</strong><div class="catalog-mini">'+
  btn('collection:common','Обычные')+btn('collection:rare','Редкие')+btn('collection:season','Праздничные')+'</div></div>'+
  (mode!=='common'?'<div class="empty paper">'+(mode==='rare'?'<strong>🔒 Деревенский старт</strong><p>Карточка главы откроется после уровня 10 в расширенной кампании.</p>':'Пока нет доступных наборов.')+'</div>':
   Object.entries(crops).map(([k,c])=>'<div class="info-card paper">'+(p.collection[k]?img(k):'<span class="silhouette" aria-hidden="true">'+img(k)+'</span>')+
   '<div><h2>'+c.title+'</h2><p>'+(p.collection[k]?'Найдено':'Закрыто · собери первый урожай')+'</p></div>'+btn('card:'+k,'Подробнее')+'</div>').join(''));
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
export function detail(key,p,btn,t=Date.now()){
 if(key==='plot'){
  const a=p.plant;
  if(a)return img(a.type)+'<p>'+crops[a.type].title+' · '+stateLabel(p,t)+'</p>'+
   (a.readyAt<=t?btn('harvest-one','Собрать · +'+a.reward+' монет','green'):
     field('Осталось <span data-clock="'+a.readyAt+'">'+timeLeft(a.readyAt,t)+'</span>'))+btn('close','Закрыть');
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
