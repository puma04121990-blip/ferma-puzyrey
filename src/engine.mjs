export const W=320,H=352,R=20,D=40,STEP=D*Math.sqrt(3)/2,ORIGIN={x:160,y:322},TYPES='agopw';
export const key=(r,c)=>r*8+c;
export const center=id=>({x:R+D*(id%8+0.5*(Math.floor(id/8)%2)),y:R+STEP*Math.floor(id/8)});
export const slots=Array.from({length:64},(_,i)=>i).filter(i=>!(Math.floor(i/8)%2&&i%8===7));
export const neighbors=i=>slots.filter(j=>Math.abs(center(i).x-center(j).x)**2+Math.abs(center(i).y-center(j).y)**2<1601&&i!==j);
const near=new Map(slots.map(i=>[i,neighbors(i)]));
const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
export function direction(x,y){return Math.max(-1.32,Math.min(1.32,Math.atan2(x-160,Math.max(1,322-y))));}
export function shot(board, angle, mode=''){
  let p={...ORIGIN}, dx=Math.sin(angle),dy=-Math.cos(angle), hit=null;
  const path=[p], touched=[],eps=1e-6;
  for(let n=0;n<16;n++){
    let t=(R-p.y)/dy, kind='top', wall=dx>eps?(W-R-p.x)/dx:dx< -eps?(R-p.x)/dx:Infinity;
    if(wall<t-eps){t=wall;kind='wall';}
    for(const id of board.keys()){
      if(touched.includes(id))continue;
      const b=center(id),x=p.x-b.x,y=p.y-b.y,f=x*dx+y*dy,delta=f*f-x*x-y*y+D*D;
      if(f>=0||delta<0)continue;
      const entry=Math.max(0,-f-Math.sqrt(delta));
      if(entry<t-eps||(kind==='fruit'&&Math.abs(entry-t)<=eps&&id<hit)){t=entry;kind='fruit';hit=id;}
    }
    p={x:p.x+t*dx,y:p.y+t*dy};path.push(p);
    if(kind==='wall'){dx=-dx;continue;}
    if(kind==='fruit'&&mode==='fire'){touched.push(hit);if(touched.length<3)continue;}
    if(mode==='fire')return {path, targets:touched, cell:null};
    if(mode==='bomb')return {path,targets:kind==='fruit'?[hit,...near.get(hit)].filter(i=>board.has(i)):[],cell:null};
    const candidates=(kind==='fruit'?near.get(hit):slots.slice(0,8)).filter(i=>!board.has(i)&&center(i).y<=ORIGIN.y-R-3)
    .sort((a,b)=>{const d=dist(center(a),p)-dist(center(b),p);return Math.abs(d)<eps?a-b:d;});
    return {path,cell:candidates[0]??null, targets:[]};
  }
  return {path,cell:null,targets:touched};
}
function connected(starts, accept){
  const found=new Set(starts), todo=[...starts];
  while(todo.length){for(const i of near.get(todo.pop()))if(!found.has(i)&&accept(i)){found.add(i);todo.push(i);}}
  return found;
}
export function matchColor(board,cell){
  const list=[...new Set(near.get(cell).filter(i=>board.has(i)).map(i=>board.get(i).type))].sort();
  return list.sort((a,b)=>connected([cell],i=>board.get(i)?.type===b).size-connected([cell],i=>board.get(i)?.type===a).size)[0];
}
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
function live(s){return [...new Set([...s.board.values()].map(v=>v.type))].sort();}
function draw(s){const c=live(s);return c[Math.floor(random(s)*c.length)]??null;}
export function create(level){
  const board=new Map();level.rows.forEach((row,r)=>Array.from(row).forEach((type,c)=>{if(type!=='.')board.set(key(r,c),{type,original:true});}));
  const s={level,board,seed:level.seed,shots:level.shots,score:0,collected:0,current:null,next:null,boosts:{rainbow:0,bomb:0,fire:0,...level.boosts},outcome:'',reason:''};
  [s.current,s.next]=level.queue??[];s.current??=draw(s);s.next??=draw(s);return s;
}
export function preview(s,angle,mode=''){
  const p=shot(s.board,angle,mode);
  if(mode==='rainbow'&&p.cell!==null)p.type=matchColor(s.board,p.cell);
  return p;
}
export function validSpecial(s,p,mode){return !mode||s.boosts[mode]>0&&(mode==='rainbow'?Boolean(p.type):p.targets.length>0);}
export function swap(s){[s.current,s.next]=[s.next,s.current];}
export function resolve(s,p,mode=''){
  if(s.outcome||!validSpecial(s,p,mode))return null;
  s.shots--;if(mode)s.boosts[mode]--; let direct=p.targets, dropped=[];
  if(!['fire','bomb'].includes(mode)){
    if(p.cell===null){s.outcome='lost';s.reason='Нет места для плода';return {direct:[],dropped:[]};}
    const type=p.type||s.current;s.board.set(p.cell,{type,original:false});
    const group=connected([p.cell],i=>s.board.get(i)?.type===type);
    direct=group.size>=3?[...group]:[];
  }
  const remove=(id,list)=>{const v=s.board.get(id);if(!v)return;list.push({...v,id});if(v.original&&v.type===s.level.goal.type)s.collected++;s.board.delete(id);};
  const removed=[];direct.forEach(id=>remove(id,removed));
  if(removed.length){
    const anchored=connected([...s.board.keys()].filter(i=>i<8),i=>s.board.has(i));
    for(const id of s.board.keys())if(!anchored.has(id))remove(id,dropped);
  }
  s.score+=removed.length*35+dropped.length*55;
  if(s.level.goal.type?s.collected>=s.level.goal.count:!s.board.size)s.outcome='won';
  else if(!s.shots){s.outcome='lost';s.reason='Выстрелы закончились';}
  else {const c=live(s);s.current=c.includes(s.next)?s.next:draw(s);s.next=draw(s);}
  return {direct:removed,dropped};
}
export function stars(s){return s.outcome!=='won'?0:s.shots>=s.level.stars[1]?3:s.shots>=s.level.stars[0]?2:1;}
