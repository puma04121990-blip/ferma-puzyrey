import type {Grid,Bubble} from '../core/grid.ts';
import {center} from '../core/trajectory.ts';
export type VisualEvent=Readonly<{key:string;x:number;y:number;kind:'pop'|'fall'|'thaw'|'damage';bubble:Bubble}>;
export const MAX_VISUAL_EVENTS=24;
// Read-only projection of an accepted board transition. Never modifies simulation.
export function visualEvents(before:Grid,after:Grid,fallen:readonly string[]):VisualEvent[]{
 if(before===after)return [];
 const events:VisualEvent[]=[],falls=new Set(fallen);
 for(const [key,bubble] of before.cells){
  const next=after.cells.get(key);
  const kind=!next?(falls.has(key)?'fall':'pop'):bubble.ice&&!next.ice?'thaw':bubble.obstacle==='weed'&&bubble.weedHp===2&&next.weedHp===1?'damage':null;
  if(kind){const [row,col]=key.split(':').map(Number);events.push({key,...center({row,col}),kind,bubble});}
 }
 // Preserve the distinctive obstacle transitions before ordinary bursts.
 return events.sort((a,b)=>Number(b.kind==='thaw'||b.kind==='damage')-Number(a.kind==='thaw'||a.kind==='damage')).slice(0,MAX_VISUAL_EVENTS);
}
