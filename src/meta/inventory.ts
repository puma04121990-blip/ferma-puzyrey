export const BOOSTERS=['shovel','bomb','rainbow'] as const;
export type Booster=typeof BOOSTERS[number];
export type Inventory=Readonly<Record<Booster,number>>;
export const MAX_STOCK=99;
export const starterInventory=():Inventory=>({shovel:1,bomb:1,rainbow:1});
export const BOOSTER_CATALOG:Readonly<Record<Booster,{name:string;price:number;description:string}>>={
 shovel:{name:'Лопата',price:40,description:'Удаляет выбранный пузырь. Не расходует выстрел.'},
 bomb:{name:'Тыква-бомба',price:60,description:'Удаляет соседние пузыри вокруг точки попадания.'},
 rainbow:{name:'Радужное семечко',price:50,description:'Принимает цвет пузыря при попадании.'}
};
export function parseInventory(value:unknown):Inventory|null{
 if(value===undefined)return starterInventory();
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const x=value as Inventory;
 if(!BOOSTERS.every(k=>Number.isSafeInteger(x[k])&&x[k]>=0&&x[k]<=MAX_STOCK))return null;
 return {shovel:x.shovel,bomb:x.bomb,rainbow:x.rainbow};
}
