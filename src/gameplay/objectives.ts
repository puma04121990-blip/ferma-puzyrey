import type {Grid,MatchType} from '../core/grid.ts';
import type {Objective} from '../levels/levels.ts';
export type Progress=Readonly<{collected:Readonly<Record<MatchType,number>>;ice:number;crate:number;animal:number;weed:number}>;
export const freshProgress=():Progress=>({collected:{red:0,green:0,yellow:0,orange:0,purple:0},ice:0,crate:0,animal:0,weed:0});
export function advanceProgress(progress:Progress,before:Grid,after:Grid):Progress{
 const collected={...progress.collected};let ice=progress.ice,crate=progress.crate,animal=progress.animal,weed=progress.weed;
 for(const [k,b] of before.cells){const remaining=after.cells.get(k);if(!remaining){if(b.obstacle==='crate')crate++;else if(b.obstacle==='animal')animal++;else if(b.obstacle==='weed')weed++;else collected[b.type]++;}if(b.ice&&!remaining?.ice)ice++;}
 return {collected,ice,crate,animal,weed};
}
export function objectiveMet(objective:Objective|undefined,grid:Grid,p:Progress):boolean{
 if(!objective||objective.kind==='clear')return grid.cells.size===0;
 return objective.kind==='collect'?p.collected[objective.type]>=objective.count:p[objective.kind]>=objective.count;
}
const names:Record<MatchType,string>={red:'красных',green:'зелёных',yellow:'жёлтых',orange:'оранжевых',purple:'фиолетовых'};
export function objectiveText(objective:Objective|undefined,grid:Grid,p:Progress):string{
 if(!objective||objective.kind==='clear')return 'Очистить поле · осталось '+grid.cells.size;
 const n=objective.kind==='collect'?p.collected[objective.type]:p[objective.kind];
 return (objective.kind==='collect'?'Собрать '+names[objective.type]:{ice:'Разбить лёд',crate:'Разбить ящики',animal:'Спасти цыплят',weed:'Убрать сорняки'}[objective.kind])+' · '+Math.min(n,objective.count)+'/'+objective.count;
}
