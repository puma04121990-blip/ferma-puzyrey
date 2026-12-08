import {around,byID,reach} from './grid.mjs';
import {trace} from './aim.mjs';
import {colors} from '../content/first.mjs';
const effects=['normal','rainbow','bomb','fire'];
function remaining(s){return colors.filter(t=>[...s.field.values()].some(p=>p.kind==='fruit'&&p.type===t))}
function next(s, types){
 s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;
 return types.length?types[Math.floor((s.rng/4294967296)*types.length)]:null;
}
export function create(level){
 const field=new Map(level.tiles.map(t=>[t.id,{...t}]));
 const s={level,field,shots:level.shoots,rng:level.seed,revision:0,turn:0,
  queue:[null,null],earned:{},outcome:'',reason:'',practice:{rainbow:0,bomb:0,fire:0,...level.practice}};
 const live=remaining(s);
 s.queue=[0,1].map(i=>live.includes(level.queue?.[i])?level.queue[i]:next(s,live));
 return s;
}
export function swap(s){if(!s.outcome){s.queue=[s.queue[1],s.queue[0]];s.revision++}}
const match=(s,cell,type)=>reach([cell],id=>id===cell||s.field.get(id)?.type===type&&!s.field.get(id)?.ice);
export function predict(s,angle,mode='normal'){
 if(!effects.includes(mode))throw new Error('Unknown effect');
 const p=trace(s.field,angle,mode);let type=s.queue[0], valid=true;
 if(mode==='rainbow'){
  const picked=p.cell===null?[]:colors.map(t=>[t,match(s,p.cell,t).size]).sort((a,b)=>b[1]-a[1]);
  valid=Boolean(picked[0]?.[1]>=3);type=valid?picked[0][0]:null;
 }else if(mode!=='normal')valid=Boolean(p.direct.length);
 return {...p,type,mode,valid,revision:s.revision};
}
export function progress(s,g){
 return g.key==='clear'?Number(![...s.field.values()].some(x=>x.kind==='fruit')):
  (s.earned[g.key+(g.type?':'+g.type:'')]??0);
}
export function resolve(s,plan){
 if(s.outcome||!plan.valid||plan.revision!==s.revision||s.shots<=0||
  (plan.mode!=='normal'&&!s.practice[plan.mode]))return null;
 s.shots--;s.turn++;s.revision++;
 if(plan.mode!=='normal')s.practice[plan.mode]--;
 if(['normal','rainbow'].includes(plan.mode)&&plan.cell===null){
  s.outcome='lost';s.reason='На поле больше нет места';return {matched:[],fallen:[],damaged:[],saved:[]};
 }
 const log={matched:[],fallen:[],damaged:[],saved:[]}, damaged=new Set(), remove=new Set();
 const inc=key=>s.earned[key]=(s.earned[key]??0)+1;
 const fruitGoal=(tile)=>{if(tile.kind==='fruit'&&!tile.ice&&tile.origin)inc('collect:'+tile.type)};
 if(['normal','rainbow'].includes(plan.mode)){
  s.field.set(plan.cell,{id:plan.cell,kind:'fruit',type:plan.type,ice:0});
  const group=match(s,plan.cell,plan.type);
  if(group.size>=3)for(const id of group){
   remove.add(id);
   for(const n of around(id)){const item=s.field.get(n);if(item?.kind==='crate'||item?.ice)damaged.add(n);}
  }
 }else{
  for(const id of plan.direct){const tile=s.field.get(id);if(tile?.kind==='crate'||tile?.ice)damaged.add(id);else if(tile)remove.add(id);}
 }
 for(const id of damaged){
  const tile=s.field.get(id);if(!tile)continue;
  if(tile.kind==='crate'){remove.add(id);inc('breakCrate');log.damaged.push({id,type:'crate',stage:0});}
  else {tile.ice--;log.damaged.push({id,type:'ice',stage:tile.ice});if(!tile.ice)inc('breakIce');}
 }
 for(const id of remove){const tile=s.field.get(id);if(!tile)continue;fruitGoal(tile);log.matched.push({...tile});s.field.delete(id);}
 const anchored=reach([...s.field.keys()].filter(id=>byID.get(id).r===0),id=>s.field.has(id));
 for(const [id,tile] of s.field)if(!anchored.has(id)){fruitGoal(tile);log.fallen.push({...tile});s.field.delete(id);}
 for(const chick of s.level.chicks??[])if(!s.earned['chick:'+chick.id]&&!chick.anchors.some(id=>s.field.has(id))){
  inc('chick:'+chick.id);inc('rescue');log.saved.push(chick.id);
 }
 if(s.level.goals.every(g=>progress(s,g)>=g.count))s.outcome='won';
 else if(!s.shots){s.outcome='lost';s.reason='Выстрелы закончились';}
 else{
  const live=remaining(s);
  s.queue=[live.includes(s.queue[1])?s.queue[1]:next(s,live),next(s,live)];
 }
 return log;
}
export function rating(s){
 if(s.outcome!=='won')return 0;
 return s.shots>=Math.ceil(s.level.shoots*.4)?3:s.shots>=Math.ceil(s.level.shoots*.2)?2:1;
}
