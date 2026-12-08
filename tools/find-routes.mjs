import {levels,lesson} from '../src/levels.mjs';
import {create,preview,resolve,swap} from '../src/engine.mjs';
const angles=Array.from({length:301},(_,i)=>(i-150)*.0087);
function solve(level){
 let active=[{s:create(level),moves:[]}];
 const seen=new Set();
 for(let depth=0;depth<level.shots&&active.length;depth++){
  const pending=[];
  for(const {s,moves} of active)for(const exchange of s.current===s.next?[false]:[false,true]){
   const x={...s};if(exchange)swap(x);
   const intervals=[];
   for(const a of angles){const {cell}=preview(x,a);const last=intervals.at(-1);if(last?.cell===cell)last.hi=a;else intervals.push({cell,lo:a,hi:a});}
   const land=new Set();
   for(const {cell,lo,hi} of intervals.filter(o=>o.cell!==null&&o.hi-o.lo>.025).sort((a,b)=>Math.abs(a.lo+a.hi)-Math.abs(b.lo+b.hi))){
    if(land.has(cell))continue;land.add(cell);
    const a=+(Math.abs(lo+hi)<1e-8?0:(lo+hi)/2).toFixed(5),shot=preview(x,a);

    const y={...x,board:new Map(x.board),boosts:{...x.boosts}};
    resolve(y,shot);const steps=[...moves,[+a.toFixed(5),exchange,shot.cell]];
    if(y.outcome==='won')return steps;if(y.outcome)continue;
    const k=JSON.stringify([[...y.board.entries()].sort((a,b)=>a[0]-b[0]),y.current,y.next,y.collected,y.seed]);if(seen.has(k))continue;seen.add(k);
    pending.push({s:y,moves:steps});
   }
  }
  active=pending.sort((a,b)=>(a.s.board.size-a.s.collected*3)-(b.s.board.size-b.s.collected*3)).slice(0,125);
 }
 return null;
}
console.log(JSON.stringify(Object.fromEntries([lesson,...levels].map(l=>[l.id,solve(l)])),null,2));
