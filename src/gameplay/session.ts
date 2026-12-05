import {key,neighbors,place,removeCells,resolveMatch,valid} from '../core/grid.ts';
import type {Cell,Grid,MatchType} from '../core/grid.ts';
import {traceShot,traceBeam,beamCells} from '../core/trajectory.ts';
import type {Point,Trace} from '../core/trajectory.ts';
import {levelGrid} from '../levels/levels.ts';
import type {Level} from '../levels/levels.ts';
import {freshProgress,advanceProgress,objectiveMet} from './objectives.ts';
import type {Progress} from './objectives.ts';
export type Phase='ready'|'flying'|'won'|'lost';
import {starterInventory} from '../meta/inventory.ts';
import type {Booster,Inventory} from '../meta/inventory.ts';
export type {Booster} from '../meta/inventory.ts';
export type TargetBooster='shovel'|'tractor'|'harvest';
export type Special='bomb'|'rainbow'|'beam';
export type Flight=Readonly<{trace:Trace;type:MatchType;special:Special|null}>;
export type State=Readonly<{level:Level;grid:Grid;phase:Phase;shots:number;score:number;combo:number;stars:number;current:MatchType|null;next:MatchType|null;seed:number;flight:Flight|null;lastPopped:number;lastFallen:number;lastFallenKeys:readonly string[];boosters:Readonly<Record<Booster,number>>;armed:Special|null;progress:Progress}>;
function palette(grid:Grid):MatchType[]{const colors=[...new Set([...grid.cells.values()].filter(b=>!b.obstacle).map(b=>b.type))].sort();return colors.length||!grid.cells.size?colors:['red'];}
function pick(grid:Grid,seed:number):[MatchType|null,number]{
  const colors=palette(grid),n=(Math.imul(seed,1664525)+1013904223)>>>0;
  return [colors.length?colors[n%colors.length]:null,n];
}
export function start(level:Level,inventory:Inventory=starterInventory()):State{
  const grid=levelGrid(level),[current,a]=pick(grid,level.seed),[next,b]=pick(grid,a);
  // Pure test callers may use starter inventory; production passes saved stock.
  return {level,grid,phase:grid.cells.size?'ready':'won',shots:level.shots,score:0,combo:0,stars:grid.cells.size?0:1,current,next,seed:b,flight:null,lastPopped:0,lastFallen:0,lastFallenKeys:[],boosters:{...inventory},armed:null,progress:freshProgress()};
}
export function swap(s:State):State{
  return s.phase==='ready'&&s.current&&s.next&&!s.armed?{...s,current:s.next,next:s.current}:s;
}
export function arm(s:State,special:Special|null):State{
  if(s.phase!=='ready'||(special!==null&&s.boosters[special]<=0))return s;
  return {...s,armed:s.armed===special?null:special};
}
function complete(s:State,r:ReturnType<typeof resolveMatch>,advanceQueue:boolean):State{
  const combo=r.popped.length?Math.min(4,s.combo+1):0;
  const score=s.score+(r.popped.length*10+r.fallen.length*20)*Math.max(1,combo);
  // Count removed board cells, not freshly fired projectiles; thawed ice also counts.
  const progress=advanceProgress(s.progress,s.grid,r.grid);
  const won=objectiveMet(s.level.objective,r.grid,progress);
  const lost=!won&&(r.grid.cells.size===0||s.shots===0||[...r.grid.cells.keys()].some(k=>Number(k.split(':')[0])>=r.grid.height-1));
  const finalScore=score+(won?s.shots*10:0);
  const stars=won?(finalScore>=s.level.starThresholds[1]?3:finalScore>=s.level.starThresholds[0]?2:1):0;
  let seed=s.seed,current=advanceQueue?s.next:s.current,next=advanceQueue?null:s.next;
  const colors=palette(r.grid);
  if(!current||!colors.includes(current))[current,seed]=pick(r.grid,seed);
  if(!next||!colors.includes(next))[next,seed]=pick(r.grid,seed);
  return {...s,progress,grid:r.grid,phase:won?'won':lost?'lost':'ready',score:finalScore,combo,stars,current,next,seed,flight:null,armed:null,lastPopped:r.popped.length,lastFallen:r.fallen.length,lastFallenKeys:[...r.fallen]};
}
export function targetBooster(s:State,id:TargetBooster,p:Cell):State{
  if(s.phase!=='ready'||s.boosters[id]<=0||!valid(s.grid,p))return s;
  const b=s.grid.cells.get(key(p));if(!b)return s;
  if(id==='harvest'&&b.obstacle)return s;
  const targets=id==='shovel'?[key(p)]:id==='tractor'?[...s.grid.cells.keys()].filter(k=>Number(k.split(':')[0])===p.row):[...s.grid.cells].filter(([,v])=>!v.obstacle&&v.type===b.type).map(([k])=>k);
  if(!targets.length)return s;
  return complete({...s,boosters:{...s.boosters,[id]:s.boosters[id]-1}},removeCells(s.grid,targets),false);
}
export function shovel(s:State,p:Cell):State{return targetBooster(s,'shovel',p);}
export function shotTrace(s:State,target:Point):Trace{return s.armed==='beam'?traceBeam(s.grid,target):traceShot(s.grid,target);}
export function fire(s:State,target:Point):State{
  if(s.phase!=='ready'||s.shots<=0||!s.current||!Number.isFinite(target.x)||!Number.isFinite(target.y))return s;
  const trace=shotTrace(s,target);
  // A special shot with no valid snap is cancelled, never consumes a booster.
  if(s.armed==='beam'?!beamCells(s.grid,trace).length:s.armed&&!trace.cell)return s;
  const special=s.armed;
  return {...s,phase:'flying',shots:s.shots-1,flight:{trace,type:s.current,special},armed:null,boosters:special?{...s.boosters,[special]:s.boosters[special]-1}:s.boosters};
}
export function settle(s:State):State{
  if(s.phase!=='flying'||!s.flight)return s;
  const {trace,type,special}=s.flight,cell=trace.cell;
  if(special==='beam')return complete(s,removeCells(s.grid,beamCells(s.grid,trace)),false);
  if(!cell)return {...s,phase:'lost',flight:null,lastPopped:0,lastFallen:0,lastFallenKeys:[]};
  if(special==='bomb'){
    return complete(s,removeCells(s.grid,neighbors(s.grid,cell).map(key)),false);
  }
  const hit=trace.hit?s.grid.cells.get(key(trace.hit)):undefined;
  const matchType=special==='rainbow'&&hit&&!hit.obstacle?hit.type:type;
  const r=resolveMatch(place(s.grid,cell,{type:matchType}),cell);
  return complete(s,r,special===null);
}
