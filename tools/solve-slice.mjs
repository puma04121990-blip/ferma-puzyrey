import {levels} from '../src/content/first.mjs';
import {create,predict,resolve,progress,swap} from '../src/engine/round.mjs';
const angles=Array.from({length:301},(_,i)=>(i-150)*.0087);
function solve(level,except){
 let active=[{s:create(level),moves:[]}];const seen=new Set();
 for(let depth=0;depth<level.shoots&&active.length;depth++){
  const pending=[];
  for(const {s,moves} of active)for(const exchange of s.queue[0]===s.queue[1]?[false]:[false,true]){
   const x={...s};if(exchange)swap(x);
   const intervals=[];
   for(const a of angles){const {cell}=predict(x,a);const last=intervals.at(-1);if(last?.cell===cell)last.hi=a;else intervals.push({cell,lo:a,hi:a});}
   const land=new Set();
   for(const {cell,lo,hi} of intervals.filter(o=>o.cell!==null&&o.hi-o.lo>.026).sort((a,b)=>Math.abs(a.lo+a.hi)-Math.abs(b.lo+b.hi))){
    if(land.has(cell)||(!depth&&cell===except))continue;land.add(cell);
    const a=+((lo+hi)/2).toFixed(5),p=predict(x,a);
    const y={...x,field:new Map([...x.field].map(([i,v])=>[i,{...v}])),practice:{...x.practice},earned:{...x.earned}};
    resolve(y,p);const steps=[...moves,[a,exchange,cell]];
    if(y.outcome==='won')return steps;if(y.outcome)continue;
    const k=JSON.stringify([[...y.field.entries()].sort((a,b)=>a[0]-b[0]),y.queue,y.earned,y.rng]);if(seen.has(k))continue;seen.add(k);
    pending.push({s:y,moves:steps});
   }
  }
  const score=s=>s.field.size-level.goals.reduce((n,g)=>n+Math.min(g.count,progress(s,g)),0)*6;
  active=pending.sort((a,b)=>score(a.s)-score(b.s)).slice(0,100);
 }
 return null;
}
const routes=Object.fromEntries(levels.map(l=>[l.id,solve(l)]));routes.L05_alt=solve(levels.at(-1),routes.L05[0][2]);
console.log(JSON.stringify(routes,null,2));
