export const BOOSTERS=['shovel','bomb','rainbow','tractor','beam','harvest'] as const;
export type Booster=typeof BOOSTERS[number];
export type Inventory=Readonly<Record<Booster,number>>;
export const MAX_STOCK=99;
export const starterInventory=():Inventory=>({shovel:1,bomb:1,rainbow:1,tractor:0,beam:0,harvest:0});
export const BOOSTER_CATALOG:Readonly<Record<Booster,{name:string;price:number;description:string;stars:number}>>={
 shovel:{name:'Лопата',price:40,description:'Удаляет выбранный пузырь. Не расходует выстрел.',stars:0},
 bomb:{name:'Тыква-бомба',price:60,description:'Удаляет соседние пузыри вокруг точки попадания.',stars:0},
 rainbow:{name:'Радужное семечко',price:50,description:'Принимает цвет пузыря при попадании.',stars:0},
 tractor:{name:'Трактор',price:75,description:'Удаляет выбранный горизонтальный ряд без выстрела.',stars:6},
 beam:{name:'Солнечный луч',price:90,description:'Проходит сквозь пузыри по траектории до потолка, с рикошетами. Расходует выстрел.',stars:12},
 harvest:{name:'Сбор урожая',price:110,description:'Удаляет все овощи выбранной цветовой группы без выстрела.',stars:18}
};
export function parseInventory(value:unknown):Inventory|null{
 if(value===undefined)return starterInventory();
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const x=value as Inventory;
 const legacy=x.tractor===undefined&&x.beam===undefined&&x.harvest===undefined;
 const normalized=legacy?{...x,tractor:0,beam:0,harvest:0}:x;
 if(!BOOSTERS.every(k=>Number.isSafeInteger(normalized[k])&&normalized[k]>=0&&normalized[k]<=MAX_STOCK))return null;
 return Object.fromEntries(BOOSTERS.map(k=>[k,normalized[k]])) as Inventory;
}
