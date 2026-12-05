import {emptyFarm,parseFarm,upgradeCost,CROPS,CROP_CATALOG,BUILDINGS} from './farm.ts';
import type {FarmData,Building,CropId} from './farm.ts';
import type {MatchType} from '../core/grid.ts';
import {BOOSTERS,BOOSTER_CATALOG,MAX_STOCK,starterInventory,parseInventory} from './inventory.ts';
import type {Inventory,Booster} from './inventory.ts';
import {emptyRewards,parseRewards} from './rewards.ts';
import type {Rewards} from './rewards.ts';
export type Result=Readonly<{stars:number;score:number}>;
export type Campaign=Readonly<{schemaVersion:1;revision:number;nextAttempt:number;lastClaimed:number;best:Readonly<Record<string,Result>>;coins:number;seeds:number;farm:FarmData;inventory:Inventory;rewards:Rewards}>;
const integer=(n:unknown,min=0)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min;
export function fresh():Campaign{return {schemaVersion:1,revision:0,nextAttempt:1,lastClaimed:0,best:{},coins:0,seeds:0,farm:emptyFarm(),inventory:starterInventory(),rewards:emptyRewards()};}
export function decode(raw:string|null):Campaign|null{
 if(raw===null)return fresh();
 try{
  const x=JSON.parse(raw);
  if(!x||x.schemaVersion!==1||!integer(x.revision)||!integer(x.nextAttempt,1)||!integer(x.lastClaimed)||x.lastClaimed>=x.nextAttempt||!integer(x.coins)||!integer(x.seeds)||!x.best||typeof x.best!=='object'||Array.isArray(x.best))return null;
  const best:Record<string,Result>={};
  for(const [id,v] of Object.entries(x.best)){
   if(!/^[1-9][0-9]*$/.test(id)||Number(id)>50||!v||typeof v!=='object')return null;
   const r=v as Result;if(!integer(r.stars,1)||r.stars>3||!integer(r.score))return null;
   best[id]={stars:r.stars,score:r.score};
  }
  const farm=parseFarm(x.farm),inventory=parseInventory(x.inventory);const rewards=parseRewards(x.rewards);if(!farm||!inventory||!rewards||rewards.lastAdWinAttempt>x.lastClaimed||rewards.lastFirstWinAttempt>x.lastClaimed||farm.crop?.wins.some(id=>!best[String(id)]))return null;
  return {schemaVersion:1,revision:x.revision,nextAttempt:x.nextAttempt,lastClaimed:x.lastClaimed,best,coins:x.coins,seeds:x.seeds,farm,inventory,rewards};
 }catch{return null;}
}
export function totalStars(c:Campaign):number{return Object.values(c.best).reduce((n,r)=>n+r.stars,0);}
export function unlocked(c:Campaign,id:number):boolean{return Number.isSafeInteger(id)&&id>=1&&id<=50&&(id===1||!!c.best[String(id-1)]);}
export function begin(c:Campaign):{campaign:Campaign;attempt:number}{
 return {campaign:{...c,revision:c.revision+1,nextAttempt:c.nextAttempt+1},attempt:c.nextAttempt};
}
export function claim(c:Campaign,attempt:number,id:number,stars:number,score:number):Campaign{
 if(!integer(attempt,1)||attempt!==c.nextAttempt-1||attempt<=c.lastClaimed||!unlocked(c,id)||!integer(stars,1)||stars>3||!integer(score))return c;
 const old=c.best[String(id)];
 const crop=c.farm.crop;
 // A distinct completed level counts once per sowing, even on a replay.
 const farm=crop&&crop.wins.length<CROP_CATALOG[crop.id].wins&&!crop.wins.includes(id)?{...c.farm,crop:{...crop,wins:[...crop.wins,id]}}:c.farm;
 return {...c,revision:c.revision+1,lastClaimed:attempt,farm,rewards:old?c.rewards:{...c.rewards,lastFirstWinAttempt:attempt},best:{...c.best,[id]:{stars:Math.max(stars,old?.stars??0),score:Math.max(score,old?.score??0)}},coins:c.coins+(old?20:100),seeds:c.seeds+(old?0:10)};
}

export function upgrade(c:Campaign,id:Building):Campaign{
 if(!BUILDINGS.includes(id))return c;
 const stage=c.farm.buildings[id],cost=upgradeCost(id,stage);
 if(!cost||c.coins<cost.coins||totalStars(c)<cost.stars)return c;
 return {...c,revision:c.revision+1,coins:c.coins-cost.coins,farm:{...c.farm,buildings:{...c.farm.buildings,[id]:stage+1}}};
}
export function plant(c:Campaign,id:CropId='corn'):Campaign{
 if(!CROPS.includes(id)||c.farm.crop||c.farm.owned.includes(id))return c;
 const spec=CROP_CATALOG[id];
 if(c.seeds<spec.cost||totalStars(c)<spec.stars)return c;
 return {...c,revision:c.revision+1,seeds:c.seeds-spec.cost,farm:{...c.farm,crop:{id,wins:[]}}};
}
export function harvest(c:Campaign):Campaign{
 const crop=c.farm.crop;
 if(!crop||crop.wins.length<CROP_CATALOG[crop.id].wins||c.farm.owned.includes(crop.id))return c;
 return {...c,revision:c.revision+1,farm:{...c.farm,crop:null,owned:[...c.farm.owned,crop.id]}};
}
export function selectSkin(c:Campaign,type:MatchType,id:CropId|null):Campaign{
 if(id!==null&&(!CROPS.includes(id)||!c.farm.owned.includes(id)||CROP_CATALOG[id].type!==type))return c;
 if((c.farm.selected[type]??null)===id)return c;
 const selected={...c.farm.selected};if(id===null)delete selected[type];else selected[type]=id;
 return {...c,revision:c.revision+1,farm:{...c.farm,selected}};
}
export function selectCorn(c:Campaign,selected:boolean):Campaign{return selectSkin(c,'yellow',selected?'corn':null);}

export function buyBooster(c:Campaign,id:Booster):Campaign{
 if(!BOOSTERS.includes(id))return c;
 const price=BOOSTER_CATALOG[id].price;
 if(c.coins<price||c.inventory[id]>=MAX_STOCK||totalStars(c)<BOOSTER_CATALOG[id].stars)return c;
 return {...c,revision:c.revision+1,coins:c.coins-price,inventory:{...c.inventory,[id]:c.inventory[id]+1}};
}
// One accepted game action can spend at most one charge. The caller must pass the
// current campaign and the exact inventory of the resulting pure game state.
export function consumeBooster(c:Campaign,attempt:number,after:Inventory):Campaign{
 if(attempt!==c.nextAttempt-1||attempt<=c.lastClaimed||!parseInventory(after)||!BOOSTERS.every(id=>Number.isSafeInteger(after[id])))return c;
 let spent=0;
 for(const id of BOOSTERS){const delta=c.inventory[id]-after[id];if(delta<0||delta>1)return c;spent+=delta;}
 if(spent!==1)return c;
 return {...c,revision:c.revision+1,inventory:{...after}};
}
