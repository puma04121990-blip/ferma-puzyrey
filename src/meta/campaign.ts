export type Result=Readonly<{stars:number;score:number}>;
export type Campaign=Readonly<{schemaVersion:1;revision:number;nextAttempt:number;lastClaimed:number;best:Readonly<Record<string,Result>>;coins:number;seeds:number}>;
const integer=(n:unknown,min=0)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min;
export function fresh():Campaign{return {schemaVersion:1,revision:0,nextAttempt:1,lastClaimed:0,best:{},coins:0,seeds:0};}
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
  return {schemaVersion:1,revision:x.revision,nextAttempt:x.nextAttempt,lastClaimed:x.lastClaimed,best,coins:x.coins,seeds:x.seeds};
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
 return {...c,revision:c.revision+1,lastClaimed:attempt,best:{...c.best,[id]:{stars:Math.max(stars,old?.stars??0),score:Math.max(score,old?.score??0)}},coins:c.coins+(old?20:100),seeds:c.seeds+(old?0:10)};
}
