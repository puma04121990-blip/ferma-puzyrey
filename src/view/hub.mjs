import {collectionView,districtOf,districtRegion} from '../content/release.mjs';
import {collectionAwards,collectionAwardCount} from '../model/collection-awards.mjs';
import {atlasLayer} from './presentation.mjs';
import {boosts,decor,crops,allCrops,expansions,ownsExpansion,plantAt,daily,dayKey,seedRescue,growthStage,cropWait} from '../model/profile.mjs';
import {asset} from './asset.mjs';
import {readFruit} from './board.mjs';
import {gardenArt,gardenPreview,growthLabel,growthProgress} from './garden.mjs';
import {decorDescription,decorImage,decorWhere} from './decor.mjs';
const names={farm:'Ферма',map:'Уровни',harvest:'Урожай',collection:'Коллекция',shop:'Магазин'};
const img=(k)=>'<img src="'+readFruit(k)+'" alt="">';
const field=(text)=>'<p class="small">'+text+'</p>';
export function chapterPicture(ch,cls=''){
 const district=districtRegion[districtOf(ch.end)];
 return '<img class="'+cls+'" src="'+asset('map'+(district==='village'?'':'-'+district)+'-lite.webp')+'" alt="">';
}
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
   '>'+(at?gardenArt(at,t,'garden-card-art'):img(x.crop))+'<div><h2>'+x.title+'</h2><p>'+(!owned?x.coins+' монет и '+x.seeds+' семян':
    !at?'Пусто':(ready?'Готово':'Растёт')+' · '+allCrops[x.crop].title)+'</p></div>'+
   (owned?btn('plot:'+slot,ready?'Открыть готовую грядку':'К грядке','green'):btn('expand:'+slot,'Открыть участок','wood'))+'</div>';
 }).join('');
}
const harvestTime=(end,now)=>{
 const seconds=Math.ceil(Math.max(0,end-now)/1000);
 return seconds<3600?timeLeft(end,now):Math.floor(seconds/3600)+':'+timeLeft(now+(seconds%3600)*1000,now).padStart(5,'0');
};
function harvestOverview(p,now){
 const plots=['',...Object.keys(expansions).filter(k=>expansions[k].crop&&ownsExpansion(p,k))];
 return '<div class="harvest-list">'+plots.map(slot=>[slot,plantAt(p,slot)]).sort(([,a],[,b])=>(a?.readyAt??Infinity)-(b?.readyAt??Infinity)).map(([slot,plant])=>{
  const by=slot?':'+slot:'', fieldName=slot?expansions[slot].title:'Общий огород';
  const crop=plant?.type??(slot?expansions[slot].crop:null);
  const title=plant?allCrops[crop].title:fieldName;
  const phase=growthStage(plant,now),ripe=phase==='ripe';
  return '<article class="paper harvest-slot" data-slot="'+slot+'" data-harvest-state="'+phase+'">'+
   '<button class="harvest-card" data-do="plot'+by+'" aria-label="Открыть грядку: '+fieldName+(plant?', '+title:'')+'">'+
   '<span class="harvest-icon">'+(crop?img(crop):'<span aria-hidden="true">＋</span>')+'</span>'+
   '<span class="harvest-crop"><strong>'+title+'</strong>'+(plant?
    '<small>'+fieldName+'</small><small class="harvest-ripe-caption" data-harvest-ripe'+(!ripe?' hidden':'')+'>Готово · +'+plant.reward+' монет</small>':'<small>Пустая грядка</small>')+'</span>'+
   (plant?'<span class="harvest-reading" data-harvest-growing'+(ripe?' hidden':'')+'><small>До сбора</small><strong data-harvest-time>'+harvestTime(plant.readyAt,now)+'</strong></span>':
    '<span class="harvest-sow">Посадить <span aria-hidden="true">›</span></span>')+
   '</button>'+(plant?
    '<div class="harvest-progress" data-harvest-growing'+(ripe?' hidden':'')+'><span data-harvest-phase>'+growthLabel[phase]+'</span>'+
    '<progress aria-label="Рост: '+title+'" data-harvest-progress value="'+Math.round(growthProgress(plant,now)*100)+'" max="100"></progress></div>'+
    '<button class="green harvest-ready" data-harvest-ripe'+(!ripe?' hidden':'')+' data-do="harvest-one'+by+'" aria-label="Собрать: '+title+'">Собрать</button>':'')+'</article>';
 }).join('')+'</div>';
}
export function refreshHarvest(root,profile,now){
 for(const card of root.querySelectorAll('.harvest-slot')){
  const plant=plantAt(profile,card.dataset.slot);
  if(!plant)continue;
  const phase=growthStage(plant,now);
  if(card.dataset.harvestState!==phase){
   card.dataset.harvestState=phase;
   card.querySelector('[data-harvest-phase]').textContent=growthLabel[phase];
   for(const node of card.querySelectorAll('[data-harvest-growing]'))node.hidden=phase==='ripe';
   for(const node of card.querySelectorAll('[data-harvest-ripe]'))node.hidden=phase!=='ripe';
  }
  if(phase==='ripe')continue;
  const clock=card.querySelector('[data-harvest-time]'),remaining=harvestTime(plant.readyAt,now);
  if(clock.textContent!==remaining)clock.textContent=remaining;
  const progress=card.querySelector('[data-harvest-progress]'),percent=Math.round(growthProgress(plant,now)*100);
  if(progress.value!==percent)progress.value=percent;
 }
}
export function bodies(key,p,btn,t=Date.now(),sub='',released=[]){
 const planted=p.plant,plantName=planted?crops[planted.type].title:'',ready=planted&&planted.readyAt<=t;
 if(key==='farm'){
  const x=expansions.yard, yard=p.best[x.level]&&released.some(l=>l.id===x.level)?
   '<div class="info-card paper field-card">'+(p.yardDecor?decorImage(p.yardDecor):'<span class="yard-badge" aria-hidden="true">✦</span>')+'<div><h2>'+x.title+'</h2><p>'+
   (ownsExpansion(p,'yard')?(p.yardDecor?decor[p.yardDecor].title+' на площадке':'Вторая площадка декора пуста'):x.coins+' монет и '+x.seeds+' семян')+'</p></div>'+
   (ownsExpansion(p,'yard')?btn('decor-slot:yard','Управлять декором','green'):btn('expand:yard','Восстановить двор'))+'</div>':'';
  return '<div class="info-card paper field-card"'+(planted&&!ready?' data-farm-ripe="'+planted.readyAt+'"':'')+'>'+(planted?gardenArt(planted,t,'garden-card-art'):img('tomato'))+'<div><h2>Общий огород · ур. '+p.tier+'</h2><p>'+stateLabel(p,t)+(planted?' · '+plantName:'')+'</p></div>'+
   btn('plot',ready?'Открыть готовую грядку':'К грядке','green')+'</div>'+expansionCards(p,btn,t,released)+yard;
 }
 if(key==='harvest')return harvestOverview(p,t);
 if(key==='collection'){
  const mode=sub||'common', cv=collectionView(p,released), found='Найдено';
  const shelf=mode==='rare'?(cv.rare.length?cv.rare.map(k=>'<div class="info-card paper"><span aria-hidden="true">'+(k.earned?chapterPicture(k,'rare-thumb'):'🔒')+'</span><div><h2>'+k.label+'</h2><p>'+(k.earned?found:'Закрыто · пройди уровень '+k.end)+'</p></div>'+btn('chapter-card:'+k.id,'Подробнее')+'</div>').join(''):
    '<div class="empty paper">Карточки глав появятся, когда будут доступны их финалы.</div>'):
   mode==='season'?'<div class="empty paper">Пока нет доступных наборов.</div>':
   cv.common.map(k=>'<div class="info-card paper">'+(k.earned?img(k.id):'<span class="silhouette" aria-hidden="true">'+img(k.id)+'</span>')+
    '<div><h2>'+k.label+'</h2><p>'+(k.earned?found:'Закрыто · собери первый урожай')+'</p></div>'+btn('card:'+k.id,'Подробнее')+'</div>').join('');
  const tabs='<div class="catalog-mini" aria-label="Разделы коллекции">'+Object.entries({common:'Обычные',rare:'Редкие',season:'Праздничные'}).map(([id,label])=>
   '<button type="button" class="collection-tab" data-do="collection:'+id+'" aria-pressed="'+(mode===id)+'">'+label+'</button>').join('')+'</div>';
  const rewards=Object.entries(collectionAwards).filter(([,r])=>r.mode===mode).map(([id,r])=>{
   const n=Math.min(collectionAwardCount(p,r),r.n),claimed=Object.hasOwn(p.collectionAwards??{},id);
   return '<div class="catalog-award" data-award="'+id+'" tabindex="-1"><div><b>'+r.label+'</b><small>'+r.prize+'</small></div>'+
    (claimed?'<span class="award-received">Получено</span>':n===r.n?btn('collection-award:'+id,'Забрать','green'):
      '<span class="award-progress" aria-label="Собрано '+n+' из '+r.n+'">'+n+'/'+r.n+'</span>')+'</div>';
  }).join('');
  return '<div class="empty paper"><strong>Открыто '+cv.earned+'/'+cv.total+'</strong>'+tabs+'</div>'+
   (rewards?'<section class="paper catalog-rewards" aria-label="Одноразовые награды коллекции"><h2>Награды за наборы</h2>'+rewards+'</section>':'')+shelf;
 }
 if(key==='shop'){
  const mode=sub||'boost';
  return '<header class="market-banner">'+atlasLayer('shop-crew','market-cast')+'<div class="market-tabs" aria-label="Витрина">'+
   ['boost','decor'].map((m,i)=>'<button class="'+(m===mode?'purple':'wood')+'" aria-pressed="'+(m===mode)+'" data-do="shop:'+m+'">'+['Бустеры','Декор'][i]+'</button>').join('')+'</div></header>'+
   '<div class="market-list">'+Object.entries(mode==='boost'?boosts:decor).map(([k,x])=>{
    const owned=mode==='decor'&&p.owned.includes(k),placed=p.equipped===k, onYard=p.yardDecor===k;
    return '<article class="market-item paper'+(mode==='decor'?' market-decor':'')+'">'+(mode==='boost'?img(k):
     '<button type="button" class="decor-thumb" data-do="decor-preview:'+k+'" aria-label="Рассмотреть: '+x.title+'">'+decorImage(k)+'</button>')+
     '<div class="market-description"><h2>'+x.title+'</h2><p>'+(mode==='boost'?x.details:decorDescription(k))+'</p>'+
     (mode==='boost'?'<span class="market-stock">Запас: '+p.boosts[k]+'</span>':owned?'<span class="market-stock">'+decorWhere(p,k)+'</span>':'')+'</div>'+
     '<div class="market-price">'+(!owned?'<b><i class="coin" aria-hidden="true"></i>'+x.price+'</b>':'')+
     btn(owned?'equip:'+k:'buy:'+k,owned?(placed?'Снять':'Установить'):p.coins<x.price?'Не хватает '+(x.price-p.coins):'Купить',!owned&&p.coins<x.price?'wood':'green')+
     (owned&&ownsExpansion(p,'yard')?btn('equip-yard:'+k,onYard?'Снять со двора':'В старый двор','wood'):'')+'</div></article>';
   }).join('')+'</div>';
 }
 return '';
}
export function detail(key,p,btn,t=Date.now(),slot=''){
 if(key==='plot'){
  const a=plantAt(p,slot), suffix=slot?':'+slot:'';
  if(a)return gardenPreview(a,t)+'<p>'+allCrops[a.type].title+' · <span data-plot-stage>'+growthLabel[growthStage(a,t)]+'</span></p>'+
   (a.readyAt<=t?btn('harvest-one'+suffix,'Собрать · +'+a.reward+' монет','green'):
     field('Осталось <span data-clock="'+a.readyAt+'">'+timeLeft(a.readyAt,t)+'</span>'))+btn('close','Закрыть');
  if(slot){
   const c=allCrops[expansions[slot].crop];
   return '<p>Пустая грядка · 1 свободный слот</p>'+btn('plant:'+expansions[slot].crop+suffix,'Посадить: '+c.title+' · '+c.price+' сем. · '+cropWait(c.minutes),'green')+btn('close','Закрыть');
  }
  const possible=p.best.L03&&p.tier===1;
  return '<p>Пустая грядка · 1 свободный слот</p>'+
  Object.entries(crops).filter(([k])=>k==='tomato'||p.tier===2).map(([k,c])=>btn('plant:'+k,'Посадить: '+c.title+' · '+c.price+' сем. · '+cropWait(c.minutes),'green')).join('')+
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
    (available&&seedRescue(p)?field('Запас пуст: +1 семя дополнительно.'):'')+
    (available?btn('claim','Забрать','green'):'')+btn('close','Закрыть');
 }
 return '';
}
