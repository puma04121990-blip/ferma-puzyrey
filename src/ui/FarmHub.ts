import {BUILDINGS,BUILDING_NAMES,upgradeCost,GROW_WINS,PLANT_COST} from '../meta/farm.ts';
import type {Building} from '../meta/farm.ts';
import {BOOSTERS,BOOSTER_CATALOG,MAX_STOCK} from '../meta/inventory.ts';
import {upgrade,plant,harvest,selectCorn,totalStars,buyBooster} from '../meta/campaign.ts';
import type {Campaign} from '../meta/campaign.ts';
export type Screen='home'|'map'|'game'|'farm'|'crops'|'collection'|'shop';
export class FarmHub {
 private screen:Screen='home';
 constructor(private read:()=>Campaign,private update:(c:Campaign)=>void,private onScreen:(s:Screen)=>void){}
 show(screen:Screen){
  this.screen=screen;
  for(const panel of document.querySelectorAll<HTMLElement>('[data-screen]'))panel.hidden=panel.dataset.screen!==screen;
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-nav]'))button.setAttribute('aria-current',String(button.dataset.nav===screen));
  this.onScreen(screen);this.render();
 }
 current(){return this.screen;}
 setBusy(busy:boolean){for(const b of document.querySelectorAll<HTMLButtonElement>('[data-nav]'))b.disabled=busy;}
 private button(text:string,disabled:boolean,action:()=>void){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.disabled=disabled;b.onclick=action;return b;
 }
 private image(name:string,alt:string){const img=document.createElement('img');img.src='./assets/'+name+'.svg';img.alt=alt;return img;}
 private card(title:string){const el=document.createElement('article');el.className='farm-card';const h=document.createElement('h3');h.textContent=title;el.append(h);return el;}
 private text(value:string){const p=document.createElement('p');p.textContent=value;return p;}
 render(){
  const c=this.read(),f=c.farm;
  const shop=document.querySelector<HTMLElement>('#shop-cards')!;shop.replaceChildren();
  for(const id of BOOSTERS){
   const item=BOOSTER_CATALOG[id],card=this.card(item.name);card.append(this.image('booster_'+id,item.name),this.text(item.description),this.text('В наличии: '+c.inventory[id]+' / '+MAX_STOCK));
   const b=this.button('Купить · '+item.price+' монет',c.coins<item.price||c.inventory[id]>=MAX_STOCK,()=>this.update(buyBooster(this.read(),id)));
   b.dataset.buy=id;card.append(b);shop.append(card);
  }
  const farm=document.querySelector<HTMLElement>('#farm-cards')!;farm.replaceChildren();
  for(const id of BUILDINGS){
   const stage=f.buildings[id],cost=upgradeCost(id,stage),el=this.card(BUILDING_NAMES[id]+' · '+stage+'/3');
   el.append(this.image(id+'_'+stage,BUILDING_NAMES[id]),this.text(cost?'Требуется '+cost.coins+' монет и '+cost.stars+' звёзд':'Максимальная стадия'));
   el.append(this.button(cost?'Улучшить':'Готово',!cost||c.coins<cost.coins||totalStars(c)<cost.stars,()=>this.update(upgrade(this.read(),id as Building))));
   farm.append(el);
  }
  const crops=document.querySelector<HTMLElement>('#crop-card')!;crops.replaceChildren();
  const el=this.card('Кукуруза');el.append(this.image('skin_corn','Кукуруза'));
  if(f.cornOwned){el.append(this.text('Урожай собран! Скин доступен в коллекции.'),this.button('Открыть коллекцию',false,()=>this.show('collection')));}
  else if(f.crop){
   const n=f.crop.wins.length;const progress=document.createElement('progress');progress.max=GROW_WINS;progress.value=n;
   el.append(this.text(n===0?'Семена посажены':n<GROW_WINS?'Росток растёт':'Урожай созрел'),progress,this.text(n+' из '+GROW_WINS+' разных пройденных уровней'),this.button('Собрать урожай',n<GROW_WINS,()=>this.update(harvest(this.read()))));
  }else el.append(this.text('Посадить за '+PLANT_COST+' семян. Пройдите '+GROW_WINS+' разных уровней после посадки.'),this.button('Посадить',c.seeds<PLANT_COST,()=>this.update(plant(this.read()))));
  crops.append(el);
  const collection=document.querySelector<HTMLElement>('#skin-cards')!;collection.replaceChildren();
  for(const selected of [false,true]){
   const card=this.card(selected?'Кукуруза':'Жёлтый перец');card.append(this.image(selected?'skin_corn':'bubble_yellow',selected?'Кукуруза':'Перец'));
   const owned=!selected||f.cornOwned,active=f.cornSelected===selected;
   card.append(this.text(!owned?'Вырастите урожай':active?'Выбран':'Открыт'),this.button(active?'Используется':'Выбрать',!owned||active,()=>this.update(selectCorn(this.read(),selected))));collection.append(card);
  }
 }
}
