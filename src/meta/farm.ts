import type {MatchType} from '../core/grid.ts';
export const BUILDINGS=['garden','barn','mill'] as const;
export type Building=typeof BUILDINGS[number];
export type Farm=Readonly<Record<Building,number>>;
export const CROPS=['corn','strawberry','pumpkin','cucumber','plum'] as const;
export type CropId=typeof CROPS[number];
export const CROP_CATALOG:Readonly<Record<CropId,{name:string;type:MatchType;cost:number;wins:number;stars:number}>>={
 corn:{name:'Кукуруза',type:'yellow',cost:10,wins:2,stars:0},
 strawberry:{name:'Клубника',type:'red',cost:15,wins:3,stars:6},
 pumpkin:{name:'Тыква',type:'orange',cost:20,wins:3,stars:12},
 cucumber:{name:'Огурец',type:'green',cost:25,wins:4,stars:18},
 plum:{name:'Слива',type:'purple',cost:30,wins:5,stars:24}
};
export const BASE_SKINS:Readonly<Record<MatchType,string>>={yellow:'Жёлтый перец',red:'Помидор',orange:'Морковь',green:'Капуста',purple:'Баклажан'};
export type Crop=Readonly<{id:CropId;wins:readonly number[]}>;
export type FarmData=Readonly<{buildings:Farm;crop:Crop|null;owned:readonly CropId[];selected:Readonly<Partial<Record<MatchType,CropId>>>}>;
export const emptyFarm=():FarmData=>({buildings:{garden:1,barn:1,mill:1},crop:null,owned:[],selected:{}});
export const BUILDING_NAMES:Record<Building,string>={garden:'Огород',barn:'Амбар',mill:'Мельница'};
export function upgradeCost(id:Building,stage:number){
 const base={garden:60,barn:80,mill:100}[id];
 return stage===1?{coins:base,stars:2}:stage===2?{coins:base*2,stars:5}:null;
}
export function parseFarm(value:unknown):FarmData|null{
 if(value===undefined)return emptyFarm();
 if(!value||typeof value!=='object')return null;
 const x=value as FarmData&{cornOwned?:boolean;cornSelected?:boolean};
 if(!x.buildings||!BUILDINGS.every(id=>Number.isInteger(x.buildings[id])&&x.buildings[id]>=1&&x.buildings[id]<=3))return null;
 let owned:readonly CropId[],selected:Readonly<Partial<Record<MatchType,CropId>>>;
 if(x.owned===undefined&&x.selected===undefined){
  if(typeof x.cornOwned!=='boolean'||typeof x.cornSelected!=='boolean'||(x.cornSelected&&!x.cornOwned))return null;
  owned=x.cornOwned?['corn']:[];selected=x.cornSelected?{yellow:'corn'}:{};
 }else{
  if(!Array.isArray(x.owned)||!x.owned.every(id=>CROPS.includes(id))||new Set(x.owned).size!==x.owned.length||!x.selected||typeof x.selected!=='object'||Array.isArray(x.selected))return null;
  for(const [type,id] of Object.entries(x.selected)){if(!CROPS.includes(id)||!x.owned.includes(id)||CROP_CATALOG[id].type!==type)return null;}
  owned=[...x.owned];selected={...x.selected};
 }
 if(x.crop!==null&&(!x.crop||!CROPS.includes(x.crop.id)||!Array.isArray(x.crop.wins)||x.crop.wins.length>CROP_CATALOG[x.crop.id].wins||new Set(x.crop.wins).size!==x.crop.wins.length||!x.crop.wins.every(n=>Number.isSafeInteger(n)&&n>0&&n<=50)||owned.includes(x.crop.id)))return null;
 return {buildings:{garden:x.buildings.garden,barn:x.buildings.barn,mill:x.buildings.mill},crop:x.crop?{id:x.crop.id,wins:[...x.crop.wins]}:null,owned,selected};
}
export function skinTexture(f:FarmData,type:MatchType):string{
 const id=f.selected[type];return id?'skin_'+id:'bubble_'+type;
}
