import {byID} from '../engine/grid.mjs';

export const nestSize=54;
// The supports hold the woven nest, not the bird. Positions use the authored
// board, so clearing a supporting fruit removes its vine without moving the nest.
export function chickNest(bird,tiles=[]){
 const points=bird?.anchors.map(id=>byID.get(id)).filter(Boolean)??[];
 if(!points.length)return null;
 const clamp=x=>Math.max(28,Math.min(292,x));
 const cx=clamp(points.reduce((n,a)=>n+a.x,0)/points.length);
 const y0=Math.max(...points.map(a=>a.y))+42;
 const occupied=tiles.map(t=>byID.get(t.id)).filter(Boolean);
 let x=cx,y=y0;
 search: for(const dy of [0,12,24,36,48,60,72,84]){
  for(const dx of [0,-14,14,-28,28,-42,42]){
   const xx=clamp(cx+dx),yy=y0+dy;
   if(occupied.every(a=>Math.hypot((xx-a.x)/46,(yy-a.y)/43)>=1)){
    x=xx;y=yy;break search;
   }
  }
 }
 const links=points.map((a,i)=>{
  const side=Math.sign(a.x-x)||(i%2?1:-1);
  const end={x:x+side*16,y:y+9};
  const start={x:a.x,y:a.y+15};
  return {id:a.id,start,end,curve:{x:(start.x+end.x)/2,y:Math.max(start.y,end.y)+9}};
 });
 return {x,y,links};
}
