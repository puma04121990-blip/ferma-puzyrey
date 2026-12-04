import {emptyFarm,parseFarm,upgradeCost,PLANT_COST,GROW_WINS,BUILDINGS} from './farm.ts';
import type {FarmData,Building} from './farm.ts';
export type Result=Readonly<{stars:number;score:number}>;
export type Campaign=Readonly<{schemaVersion:1;revision:number;nextAttempt:number;lastClaimed:number;best:Readonly<Record<string,Result>>;coins:number;seeds:number;farm:FarmData}>;
const integer=(n:unknown,min=0)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min;
export function fresh():Campaign{return {schemaVersion:1,revision:0,nextAttempt:1,lastClaimed:0,best:{},coins:0,seeds:0,farm:emptyFarm()};}
export function decode(raw:string|null):Campaign|null{
 if(raw===null)return fresh();
 try{
  const x=JSON.parse(raw);
  if(!x||x.schemaVersion!==1||!integer(x.revision)||!integer(x.nextAttempt,1)||!integer(x.lastClaimed)||x.lastClaimed>=x.nextAttempt||!integer(x.coins)||!integer(x.seeds)||!x.best||typeof x.best!=='object'||Array.isArray(x.best))return null;
  const best:Record<string,Result>={};
  for(const [id,v] of Object.entries(x.best)){
   if(!/^[1-9][0-9]*$/.test(id)||!v||typeof v!=='object')return null;
   const r=v as Result;if(!integer(r.stars,1)||r.stars>3||!integer(r.score))return null;
   best[id]={stars:r.stars,score:r.score};
  }
  const farm=parseFarm(x.farm);if(!farm)return null;
  return {schemaVersion:1,revision:x.revision,nextAttempt:x.nextAttempt,lastClaimed:x.lastClaimed,best,coins:x.coins,seeds:x.seeds,farm};
 }catch{return null;}
}
export function totalStars(c:Campaign):number{return Object.values(c.best).reduce((n,r)=>n+r.stars,0);}
export function unlocked(c:Campaign,id:number):boolean{return Number.isSafeInteger(id)&&id>=1&&(id===1||!!c.best[String(id-1)]);}
export function begin(c:Campaign):{campaign:Campaign;attempt:number}{
 return {campaign:{...c,revision:c.revision+1,nextAttempt:c.nextAttempt+1},attempt:c.nextAttempt};
}
export function claim(c:Campaign,attempt:number,id:number,stars:number,score:number):Campaign{
 if(!integer(attempt,1)||attempt!==c.nextAttempt-1||attempt<=c.lastClaimed||!unlocked(c,id)||!integer(stars,1)||stars>3||!integer(score))return c;
 const old=c.best[String(id)];
 const crop=c.farm.crop;
 // A distinct completed level counts once per sowing, even on a replay.
 const farm=crop&&crop.wins.length<GROW_WINS&&!crop.wins.includes(id)?{...c.farm,crop:{...crop,wins:[...crop.wins,id]}}:c.farm;
 return {...c,revision:c.revision+1,lastClaimed:attempt,farm,best:{...c.best,[id]:{stars:Math.max(stars,old?.stars??0),score:Math.max(score,old?.score??0)}},coins:c.coins+(old?20:100),seeds:c.seeds+(old?0:10)};
}

export function upgrade(c:Campaign,id:Building):Campaign{
 if(!BUILDINGS.includes(id))return c;
 const stage=c.farm.buildings[id],cost=upgradeCost(id,stage);
 if(!cost||c.coins<cost.coins||totalStars(c)<cost.stars)return c;
 return {...c,revision:c.revision+1,coins:c.coins-cost.coins,farm:{...c.farm,buildings:{...c.farm.buildings,[id]:stage+1}}};
}
export function plant(c:Campaign):Campaign{
 if(c.farm.crop||c.farm.cornOwned||c.seeds<PLANT_COST)return c;
 return {...c,revision:c.revision+1,seeds:c.seeds-PLANT_COST,farm:{...c.farm,crop:{id:'corn',wins:[]}}};
}
export function harvest(c:Campaign):Campaign{
 if(!c.farm.crop||c.farm.crop.wins.length<GROW_WINS||c.farm.cornOwned)return c;
 return {...c,revision:c.revision+1,farm:{...c.farm,crop:null,cornOwned:true}};
}
export function selectCorn(c:Campaign,selected:boolean):Campaign{
 if((selected&&!c.farm.cornOwned)||selected===c.farm.cornSelected)return c;
 return {...c,revision:c.revision+1,farm:{...c.farm,cornSelected:selected}};
}
