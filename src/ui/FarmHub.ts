import {cropStage,CROP_STAGE_LABELS} from './cropPresentation.ts';
import {assetUrl} from '../assets/catalog.ts';
import {BUILDINGS,BUILDING_NAMES,upgradeCost,CROPS,CROP_CATALOG,BASE_SKINS} from '../meta/farm.ts';
import type {MatchType} from '../core/grid.ts';
import type {Building} from '../meta/farm.ts';
import {BOOSTERS,BOOSTER_CATALOG,MAX_STOCK} from '../meta/inventory.ts';
import {upgrade,plant,harvest,selectSkin,totalStars,buyBooster} from '../meta/campaign.ts';
import {ACHIEVEMENTS,DAILY_REWARD,localDay,dailyAvailable,claimDaily,claimAchievement,achievementProgress} from '../meta/rewards.ts';
import type {Campaign} from '../meta/campaign.ts';
export type Screen='home'|'map'|'game'|'farm'|'crops'|'collection'|'shop'|'rewards'|'help'|'settings'|'terms'|'privacy';
export class FarmHub {
 private screen:Screen='home';
 private rendered?:Campaign;
 private renderedDay='';
 private legalReturn:Screen='home';
 backFromLegal(){this.show(this.legalReturn);}
 constructor(private read:()=>Campaign,private update:(c:Campaign)=>void,private onScreen:(s:Screen)=>void){}
 show(screen:Screen){
  if((screen==='terms'||screen==='privacy')&&this.screen!=='terms'&&this.screen!=='privacy')this.legalReturn=this.screen;
  this.screen=screen;
  document.querySelector<HTMLElement>('#app')!.dataset.activeScreen=screen;
  window.scrollTo({top:0,left:0,behavior:'instant'});
  for(const panel of document.querySelectorAll<HTMLElement>('[data-screen]'))panel.hidden=panel.dataset.screen!==screen;
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-nav]'))button.setAttribute('aria-current',String(button.dataset.nav===screen));
  this.onScreen(screen);this.render();
  if(screen==='map'){const map=document.querySelector<HTMLElement>('#campaign')!;const current=map.querySelector<HTMLElement>('[aria-current=true]');if(current){const r=current.getBoundingClientRect(),m=map.getBoundingClientRect();map.scrollTop+=r.top-m.top-map.clientHeight*.35;}}
 }
 current(){return this.screen;}
 setBusy(busy:boolean){for(const b of document.querySelectorAll<HTMLButtonElement>('[data-nav]'))b.disabled=busy;}
 private button(text:string,disabled:boolean,action:()=>void){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.disabled=disabled;b.onclick=action;return b;
 }
 private image(name:string,alt:string){const img=document.createElement('img');img.src=assetUrl(name);img.alt=alt;return img;}
 private card(title:string){const el=document.createElement('article');el.className='farm-card';const h=document.createElement('h3');h.textContent=title;el.append(h);return el;}
 private text(value:string){const p=document.createElement('p');p.textContent=value;return p;}
 render(){
  const c=this.read(),day=localDay();
  // Immutable campaign snapshots: never recreate hidden cards on aiming or a shot.
  if(this.rendered===c&&this.renderedDay===day)return;
  this.rendered=c;this.renderedDay=day;
  const f=c.farm;
  const daily=document.querySelector<HTMLElement>('#daily-reward')!;daily.replaceChildren();
  const available=dailyAvailable(c,day),gift=this.card('Ежедневный подарок');
  gift.append(this.text('+'+DAILY_REWARD.coins+' монет · +'+DAILY_REWARD.seeds+' семян'),this.text(available?'Доступен сегодня. Пропуски не штрафуются.':'Следующий подарок — в новый календарный день.'));
  const giftButton=this.button(available?'Забрать подарок':'Получено',!available,()=>this.update(claimDaily(this.read(),localDay())));
  giftButton.id='claim-daily';gift.append(giftButton);daily.append(gift);
  const achievements=document.querySelector<HTMLElement>('#achievement-cards')!;achievements.replaceChildren();
  for(const a of ACHIEVEMENTS){
   const el=this.card(a.name),n=Math.min(a.target,achievementProgress(c,a.id)),claimed=c.rewards.claimed.includes(a.id);
   const p=document.createElement('progress');p.max=a.target;p.value=n;p.setAttribute('aria-label',a.description);
   const b=this.button(claimed?'Получено':n>=a.target?'Забрать награду':'В процессе',claimed||n<a.target,()=>this.update(claimAchievement(this.read(),a.id)));
   b.dataset.achievement=a.id;
   el.append(this.text(a.description),p,this.text(n+' / '+a.target),this.text('+'+a.coins+' монет · +'+a.seeds+' семян'),b);
   achievements.append(el);
  }
  document.querySelector<HTMLElement>('#reward-summary')!.textContent='Достижения: '+c.rewards.claimed.length+' / '+ACHIEVEMENTS.length+(available?' · подарок доступен':'');

  const shop=document.querySelector<HTMLElement>('#shop-cards')!;shop.replaceChildren();
  for(const id of BOOSTERS){
   const item=BOOSTER_CATALOG[id],card=this.card(item.name);card.append(this.image('booster_'+id,item.name),this.text(item.description),this.text('В наличии: '+c.inventory[id]+' / '+MAX_STOCK));
   const b=this.button(totalStars(c)<item.stars?'Откроется за '+item.stars+' звёзд':'Купить · '+item.price+' монет',c.coins<item.price||c.inventory[id]>=MAX_STOCK||totalStars(c)<item.stars,()=>this.update(buyBooster(this.read(),id)));
   b.dataset.buy=id;card.append(b);shop.append(card);
  }
  const farm=document.querySelector<HTMLElement>('#farm-cards')!;farm.replaceChildren();
  for(const id of BUILDINGS){
   const stage=f.buildings[id],cost=upgradeCost(id,stage),el=this.card(BUILDING_NAMES[id]+' · '+stage+'/3');
   el.classList.add('building-card');el.dataset.building=id;el.dataset.stage=String(stage);
   const art=this.image(id+'_'+stage,BUILDING_NAMES[id]+', стадия '+stage);art.className='building-art';
   const stages=document.createElement('div');stages.className='building-stages';stages.setAttribute('aria-label','Стадия '+stage+' из 3');
   for(let i=1;i<=3;i++){const marker=document.createElement('span');marker.textContent=String(i);marker.dataset.done=String(i<=stage);stages.append(marker);}
   el.append(art,stages,this.text(cost?'Требуется '+cost.coins+' монет и '+cost.stars+' звёзд':'Максимальная стадия'));
   el.append(this.button(cost?'Улучшить':'Готово',!cost||c.coins<cost.coins||totalStars(c)<cost.stars,()=>this.update(upgrade(this.read(),id as Building))));
   farm.append(el);
  }
  const crops=document.querySelector<HTMLElement>('#crop-card')!;crops.replaceChildren();
  for(const id of CROPS){
   const spec=CROP_CATALOG[id],el=this.card(spec.name);el.dataset.crop=id;
   const picture=this.image('skin_'+id,spec.name);el.append(picture);
   if(f.crop?.id===id){
    const stage=cropStage(f.crop.wins.length,spec.wins);el.dataset.growth=stage;
    const visual=document.createElement('div');visual.className='crop-growth';
    const garden=this.image('garden_'+({planted:1,growing:2,ripe:3}[stage]),'Стадия грядки');garden.className='growth-garden';
    picture.className='growth-produce';visual.append(garden,picture);el.append(visual);
   }
   if(f.owned.includes(id)){el.append(this.text('Урожай собран! Скин доступен в коллекции.'),this.button('Открыть коллекцию',false,()=>this.show('collection')));}
   else if(f.crop?.id===id){
    const n=f.crop.wins.length,progress=document.createElement('progress');progress.max=spec.wins;progress.value=n;
    el.append(this.text(CROP_STAGE_LABELS[cropStage(n,spec.wins)]),progress,this.text(n+' из '+spec.wins+' разных пройденных уровней'),this.button('Собрать урожай',n<spec.wins,()=>this.update(harvest(this.read()))));
   }else{
    el.append(this.text(spec.cost+' семян · '+spec.wins+' побед · '+spec.stars+' звёзд'),this.button(f.crop?'Грядка занята':totalStars(c)<spec.stars?'Закрыто':'Посадить',!!f.crop||c.seeds<spec.cost||totalStars(c)<spec.stars,()=>this.update(plant(this.read(),id))));
   }
   crops.append(el);
  }
  const collection=document.querySelector<HTMLElement>('#skin-cards')!;collection.replaceChildren();
  for(const id of CROPS){
   const spec=CROP_CATALOG[id],type:MatchType=spec.type;
   for(const alternate of [false,true]){
    const card=this.card(alternate?spec.name:BASE_SKINS[type]);card.append(this.image(alternate?'skin_'+id:'bubble_'+type,alternate?spec.name:BASE_SKINS[type]));
    const owned=!alternate||f.owned.includes(id),active=(f.selected[type]??null)===(alternate?id:null);
    card.append(this.text(!owned?'Вырастите урожай':active?'Выбран':'Открыт'),this.button(active?'Используется':'Выбрать',!owned||active,()=>this.update(selectSkin(this.read(),type,alternate?id:null))));
    card.dataset.skin=alternate?id:type;collection.append(card);
   }
  }
 }
}
