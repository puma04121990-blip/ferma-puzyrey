import type {Campaign} from './campaign.ts';
import {BUILDINGS,CROPS} from './farm.ts';
export const ACHIEVEMENTS=[
 {id:'first_win',name:'Первый шаг',description:'Пройти первый уровень',target:1,metric:'levels',coins:50,seeds:5},
 {id:'ten_levels',name:'Знаток огорода',description:'Пройти 10 разных уровней',target:10,metric:'levels',coins:100,seeds:10},
 {id:'half_campaign',name:'Опытный фермер',description:'Пройти 25 разных уровней',target:25,metric:'levels',coins:200,seeds:15},
 {id:'all_levels',name:'Хозяин долины',description:'Пройти все 50 уровней',target:50,metric:'levels',coins:400,seeds:25},
 {id:'thirty_stars',name:'Звёздный урожай',description:'Собрать 30 звёзд',target:30,metric:'stars',coins:100,seeds:10},
 {id:'hundred_stars',name:'Звёздный мастер',description:'Собрать 100 звёзд',target:100,metric:'stars',coins:250,seeds:20},
 {id:'first_crop',name:'Первый посев',description:'Собрать первый выращенный урожай',target:1,metric:'crops',coins:60,seeds:5},
 {id:'all_crops',name:'Коллекционер',description:'Вырастить все пять культур',target:CROPS.length,metric:'crops',coins:200,seeds:15},
 {id:'farm_complete',name:'Образцовая ферма',description:'Улучшить три постройки до третьей стадии',target:BUILDINGS.length,metric:'buildings',coins:250,seeds:20}
] as const;
export type AchievementId=typeof ACHIEVEMENTS[number]['id'];
export type Rewards=Readonly<{lastDaily:string|null;claimed:readonly AchievementId[];lastAdDaily:string|null;lastAdWinAttempt:number;lastFirstWinAttempt:number}>;
export const DAILY_REWARD={coins:30,seeds:3} as const;
export const emptyRewards=():Rewards=>({lastDaily:null,claimed:[],lastAdDaily:null,lastAdWinAttempt:0,lastFirstWinAttempt:0});
// Calendar day in the device's local timezone, not a rolling 24-hour timer.
export function localDay(date:Date=new Date()):string{
 if(!Number.isFinite(date.getTime()))return '';
 return String(date.getFullYear()).padStart(4,'0')+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
}
function validDay(day:unknown):day is string{
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
 const d=new Date(day+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===day;
}
export function parseRewards(value:unknown):Rewards|null{
 if(value===undefined)return emptyRewards();
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const x=value as Rewards;
 if(x.lastDaily!==null&&!validDay(x.lastDaily))return null;
 if(!Array.isArray(x.claimed)||new Set(x.claimed).size!==x.claimed.length||!x.claimed.every(id=>ACHIEVEMENTS.some(a=>a.id===id)))return null;
 const lastAdDaily=x.lastAdDaily===undefined?null:x.lastAdDaily,lastAdWinAttempt=x.lastAdWinAttempt===undefined?0:x.lastAdWinAttempt;
 if(lastAdDaily!==null&&(!validDay(lastAdDaily)||x.lastDaily===null||lastAdDaily>x.lastDaily))return null;
 const lastFirstWinAttempt=x.lastFirstWinAttempt===undefined?0:x.lastFirstWinAttempt;
 if(!Number.isSafeInteger(lastAdWinAttempt)||lastAdWinAttempt<0||!Number.isSafeInteger(lastFirstWinAttempt)||lastFirstWinAttempt<0)return null;
 return {lastDaily:x.lastDaily,claimed:[...x.claimed],lastAdDaily,lastAdWinAttempt,lastFirstWinAttempt};
}
export function dailyAvailable(c:Campaign,day:string):boolean{
 return validDay(day)&&(c.rewards.lastDaily===null||day>c.rewards.lastDaily);
}
function credit(c:Campaign,coins:number,seeds:number,rewards:Rewards):Campaign{
 if(!Number.isSafeInteger(c.coins+coins)||!Number.isSafeInteger(c.seeds+seeds))return c;
 return {...c,revision:c.revision+1,coins:c.coins+coins,seeds:c.seeds+seeds,rewards};
}
export function claimDaily(c:Campaign,day:string):Campaign{
 if(!dailyAvailable(c,day))return c;
 return credit(c,DAILY_REWARD.coins,DAILY_REWARD.seeds,{...c.rewards,lastDaily:day});
}
export function achievementProgress(c:Campaign,id:AchievementId):number{
 const a=ACHIEVEMENTS.find(x=>x.id===id);if(!a)return 0;
 // Only actual campaign IDs count, and repeated wins cannot inflate progress.
 const best=Object.entries(c.best).filter(([id])=>Number(id)>=1&&Number(id)<=50);
 switch(a.metric){
  case 'levels':return best.length;
  case 'stars':return best.reduce((sum,[,r])=>sum+r.stars,0);
  case 'crops':return c.farm.owned.length;
  case 'buildings':return BUILDINGS.filter(k=>c.farm.buildings[k]===3).length;
 }
}
export function claimAchievement(c:Campaign,id:AchievementId):Campaign{
 const a=ACHIEVEMENTS.find(x=>x.id===id);
 if(!a||c.rewards.claimed.includes(id)||achievementProgress(c,id)<a.target)return c;
 return credit(c,a.coins,a.seeds,{...c.rewards,claimed:[...c.rewards.claimed,id]});
}

export const AD_DAILY_COINS=30,AD_WIN_COINS=50;
export function adDailyAvailable(c:Campaign,day:string):boolean{
 return validDay(day)&&c.rewards.lastDaily===day&&(c.rewards.lastAdDaily===null||c.rewards.lastAdDaily<day);
}
export function adWinAvailable(c:Campaign,attempt:number):boolean{
 return Number.isSafeInteger(attempt)&&attempt>0&&attempt===c.lastClaimed&&attempt===c.rewards.lastFirstWinAttempt&&attempt===c.nextAttempt-1&&attempt>c.rewards.lastAdWinAttempt;
}
// The caller must pass the positive result of the current native show, never the availability check.
export function claimAdDaily(c:Campaign,day:string,confirmed:boolean):Campaign{
 if(confirmed!==true||!adDailyAvailable(c,day))return c;
 return credit(c,AD_DAILY_COINS,0,{...c.rewards,lastAdDaily:day});
}
export function claimAdWin(c:Campaign,attempt:number,confirmed:boolean):Campaign{
 if(confirmed!==true||!adWinAvailable(c,attempt))return c;
 return credit(c,AD_WIN_COINS,0,{...c.rewards,lastAdWinAttempt:attempt});
}
