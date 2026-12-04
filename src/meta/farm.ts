export const BUILDINGS=['garden','barn','mill'] as const;
export type Building=typeof BUILDINGS[number];
export type Farm=Readonly<Record<Building,number>>;
export type Crop=Readonly<{id:'corn';wins:readonly number[]}>;
export type FarmData=Readonly<{buildings:Farm;crop:Crop|null;cornOwned:boolean;cornSelected:boolean}>;
export const GROW_WINS=2;
export const PLANT_COST=10;
export const emptyFarm=():FarmData=>({buildings:{garden:1,barn:1,mill:1},crop:null,cornOwned:false,cornSelected:false});
export const BUILDING_NAMES:Record<Building,string>={garden:'Огород',barn:'Амбар',mill:'Мельница'};
export function upgradeCost(id:Building,stage:number){
 const base={garden:60,barn:80,mill:100}[id];
 return stage===1?{coins:base,stars:2}:stage===2?{coins:base*2,stars:5}:null;
}
export function parseFarm(value:unknown):FarmData|null{
 if(value===undefined)return emptyFarm(); // migrate previous v2 campaign saves
 if(!value||typeof value!=='object')return null;
 const x=value as FarmData;
 if(!x.buildings||!BUILDINGS.every(id=>Number.isInteger(x.buildings[id])&&x.buildings[id]>=1&&x.buildings[id]<=3)||typeof x.cornOwned!=='boolean'||typeof x.cornSelected!=='boolean'||(x.cornSelected&&!x.cornOwned))return null;
 if(x.crop!==null&&(!x.crop||x.crop.id!=='corn'||!Array.isArray(x.crop.wins)||x.crop.wins.length>GROW_WINS||new Set(x.crop.wins).size!==x.crop.wins.length||!x.crop.wins.every(n=>Number.isSafeInteger(n)&&n>0)||x.cornOwned))return null;
 return {buildings:{garden:x.buildings.garden,barn:x.buildings.barn,mill:x.buildings.mill},crop:x.crop?{id:'corn',wins:[...x.crop.wins]}:null,cornOwned:x.cornOwned,cornSelected:x.cornSelected};
}
