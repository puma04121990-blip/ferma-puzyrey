import type {Grid,MatchType} from '../core/grid.ts';
import type {Objective} from '../levels/levels.ts';
export type Progress=Readonly<{collected:Readonly<Record<MatchType,number>>;ice:number}>;
export const freshProgress=():Progress=>({collected:{red:0,green:0,yellow:0,orange:0,purple:0},ice:0});
export function advanceProgress(progress:Progress,before:Grid,after:Grid):Progress{
 const collected={...progress.collected};let ice=progress.ice;
 for(const [k,b] of before.cells){const remaining=after.cells.get(k);if(!remaining)collected[b.type]++;if(b.ice&&!remaining?.ice)ice++;}
 return {collected,ice};
}
export function objectiveMet(objective:Objective|undefined,grid:Grid,p:Progress):boolean{
 if(!objective||objective.kind==='clear')return grid.cells.size===0;
 return objective.kind==='ice'?p.ice>=objective.count:p.collected[objective.type]>=objective.count;
}
const names:Record<MatchType,string>={red:'красных',green:'зелёных',yellow:'жёлтых',orange:'оранжевых',purple:'фиолетовых'};
export function objectiveText(objective:Objective|undefined,grid:Grid,p:Progress):string{
 if(!objective||objective.kind==='clear')return 'Очистить поле · осталось '+grid.cells.size;
 const n=objective.kind==='ice'?p.ice:p.collected[objective.type];
 return (objective.kind==='ice'?'Разбить лёд':'Собрать '+names[objective.type])+' · '+Math.min(n,objective.count)+'/'+objective.count;
}
