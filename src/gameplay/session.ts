import {place,resolveMatch} from '../core/grid.ts';
import type {Grid,MatchType} from '../core/grid.ts';
import {traceShot} from '../core/trajectory.ts';
import type {Point,Trace} from '../core/trajectory.ts';
import {levelGrid} from '../levels/levels.ts';
import type {Level} from '../levels/levels.ts';
export type Phase='ready'|'flying'|'won'|'lost';
export type Flight=Readonly<{trace:Trace;type:MatchType}>;
export type State=Readonly<{level:Level;grid:Grid;phase:Phase;shots:number;score:number;combo:number;stars:number;current:MatchType|null;next:MatchType|null;seed:number;flight:Flight|null;lastPopped:number;lastFallen:number}>;
function palette(grid:Grid):MatchType[]{return [...new Set([...grid.cells.values()].map(b=>b.type))].sort();}
function pick(grid:Grid,seed:number):[MatchType|null,number]{
  const colors=palette(grid),n=(Math.imul(seed,1664525)+1013904223)>>>0;
  return [colors.length?colors[n%colors.length]:null,n];
}
export function start(level:Level):State{
  const grid=levelGrid(level),[current,a]=pick(grid,level.seed),[next,b]=pick(grid,a);
  return {level,grid,phase:grid.cells.size?'ready':'won',shots:level.shots,score:0,combo:0,stars:grid.cells.size?0:1,current,next,seed:b,flight:null,lastPopped:0,lastFallen:0};
}
export function swap(s:State):State{
  return s.phase==='ready'&&s.current&&s.next?{...s,current:s.next,next:s.current}:s;
}
export function fire(s:State,target:Point):State{
  if(s.phase!=='ready'||s.shots<=0||!s.current||!Number.isFinite(target.x)||!Number.isFinite(target.y))return s;
  return {...s,phase:'flying',shots:s.shots-1,flight:{trace:traceShot(s.grid,target),type:s.current}};
}
export function settle(s:State):State{
  if(s.phase!=='flying'||!s.flight)return s;
  const cell=s.flight.trace.cell;
  if(!cell)return {...s,phase:'lost',flight:null,lastPopped:0,lastFallen:0};
  const r=resolveMatch(place(s.grid,cell,{type:s.flight.type}),cell);
  const combo=r.popped.length?Math.min(4,s.combo+1):0;
  const score=s.score+(r.popped.length*10+r.fallen.length*20)*Math.max(1,combo);
  const won=r.grid.cells.size===0;
  const lost=!won&&(s.shots===0||[...r.grid.cells.keys()].some(k=>Number(k.split(':')[0])>=r.grid.height-1));
  const finalScore=score+(won?s.shots*10:0);
  const stars=won?(finalScore>=s.level.starThresholds[1]?3:finalScore>=s.level.starThresholds[0]?2:1):0;
  let seed=s.seed,current=s.next,next:MatchType|null=null;
  const colors=palette(r.grid);
  if(!current||!colors.includes(current))[current,seed]=pick(r.grid,seed);
  [next,seed]=pick(r.grid,seed);
  return {...s,grid:r.grid,phase:won?'won':lost?'lost':'ready',score:finalScore,combo,stars,current,next,seed,flight:null,lastPopped:r.popped.length,lastFallen:r.fallen.length};
}
