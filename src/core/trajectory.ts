import {key,neighbors,valid} from './grid.ts';
import type {Cell,Grid} from './grid.ts';
export type Point=Readonly<{x:number;y:number}>;
export type Trace=Readonly<{points:Point[];cell:Cell|null;hit:Cell|null;length:number}>;
export const R=20, STEP_Y=Math.sqrt(3)*R, EPS=1e-6;
export const fieldWidth=(g:Grid)=>g.width*R*2;
export const center=(p:Cell):Point=>({x:R+2*R*p.col+(p.row%2)*R,y:R+p.row*STEP_Y});
export const shooter=(g:Grid):Point=>({x:fieldWidth(g)/2,y:420});
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export function aim(origin:Point,target:Point):Point {
  const dx=target.x-origin.x,dy=target.y-origin.y;
  const angle=Math.max(-Math.PI/2+0.22,Math.min(Math.PI/2-0.22,Math.atan2(dx,-Math.min(-1,dy))));
  return {x:Math.sin(angle),y:-Math.cos(angle)};
}
function choose(g:Grid,candidates:Cell[],impact:Point):Cell|null {
  return candidates.filter(p=>valid(g,p)&&!g.cells.has(key(p))).sort((a,b)=>distance(center(a),impact)-distance(center(b),impact)||a.row-b.row||a.col-b.col)[0]??null;
}
// Continuous ray-circle contact. Same exact path is used by preview and animation.
export function traceShot(g:Grid,target:Point):Trace {
  let pos=shooter(g),dir=aim(pos,target),length=0;
  const points:Point[]=[pos]; const left=R,right=fieldWidth(g)-R;
  const occupied=[...g.cells.keys()].map(k=>{const [row,col]=k.split(':').map(Number);return {row,col};});
  const result=(cell:Cell|null,hit:Cell|null=null):Trace=>({points,cell,hit,length});
  for(let i=0;i<32;i++){
    const wall=dir.x>EPS?(right-pos.x)/dir.x:dir.x<-EPS?(left-pos.x)/dir.x:Infinity;
    const roof=(R-pos.y)/dir.y;
    let best=Math.min(wall,roof),hit:Cell|null=null;
    for(const p of occupied){
      const c=center(p),dx=c.x-pos.x,dy=c.y-pos.y;
      const proj=dx*dir.x+dy*dir.y;
      const det=proj*proj-(dx*dx+dy*dy-4*R*R);
      if(det < -EPS)continue;
      const t=proj-Math.sqrt(Math.max(0,det));
      if(t>=-EPS&&t<=best+EPS){best=Math.max(0,t);hit=p;}
    }
    if(!Number.isFinite(best)||best<0)return result(null);
    const end={x:pos.x+dir.x*best,y:pos.y+dir.y*best};
    points.push(end);length+=best;
    if(hit){
      const cell=choose(g,neighbors(g,hit),end);
      // Do not teleport to a distant empty cell when the contact is blocked.
      return result(cell&&distance(center(cell),end)<=R*2+EPS?cell:null,hit);
    }
    if(roof<=wall+EPS){
      const candidates=Array.from({length:g.width},(_,col)=>({row:0,col}));
      const cell=choose(g,candidates,end);
      return result(cell&&distance(center(cell),end)<=R+EPS?cell:null);
    }
    pos=end;dir={x:-dir.x,y:dir.y};
  }
  return result(null);
}
export function pointAt(trace:Trace,offset:number):Point {
  let remaining=Math.max(0,offset);
  for(let i=1;i<trace.points.length;i++){
    const a=trace.points[i-1],b=trace.points[i],d=distance(a,b);
    if(d>EPS&&remaining<=d){const t=remaining/d;return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}
    remaining-=d;
  }
  return trace.points[trace.points.length-1];
}

// A beam ignores bubble collision but uses the same wall/ceiling geometry.
export function traceBeam(g:Grid,target:Point):Trace{
 return traceShot({...g,cells:new Map()},target);
}
export function beamCells(g:Grid,trace:Trace):string[]{
 const hits:string[]=[];
 for(const k of g.cells.keys()){
  const [row,col]=k.split(':').map(Number),p=center({row,col});
  for(let i=1;i<trace.points.length;i++){
   const a=trace.points[i-1],b=trace.points[i],dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
   if(d<EPS)continue;
   const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/d));
   if(distance(p,{x:a.x+t*dx,y:a.y+t*dy})<=R+EPS){hits.push(k);break;}
  }
 }
 return hits;
}
