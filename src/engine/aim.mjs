import {around,byID,cells,launch,radius,width} from './grid.mjs';
export const maxAngle=75*Math.PI/180;
const EPS=1e-6;
export const aimAt=(x,y)=>Math.max(-maxAngle,Math.min(maxAngle,Math.atan2(x-launch.x,Math.max(1,launch.y-y))));
const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
export function trace(field,angle,mode='normal'){
 if(!Number.isFinite(angle)) throw new TypeError('Invalid angle');
 angle=Math.max(-maxAngle,Math.min(maxAngle,angle));
 let p={...launch}, dx=Math.sin(angle), dy=-Math.cos(angle);
 const path=[p], touched=[], skipped=new Set();
 for(let bounces=0;bounces<=12;){
  const roof=(radius-p.y)/dy;
  const wall=dx>EPS?(width-radius-p.x)/dx:dx< -EPS?(radius-p.x)/dx:Infinity;
  let kind=roof<=wall+EPS?'roof':'wall', t=kind==='roof'?roof:wall, impact=null;
  for(const id of field.keys()){
   if(skipped.has(id))continue;
   const o=byID.get(id),ax=p.x-o.x,ay=p.y-o.y,step=ax*dx+ay*dy;
   const discriminant=step**2-(ax**2+ay**2-4*radius**2);
   if(step>=0||discriminant< -EPS)continue;
   const first=Math.max(0,-step-Math.sqrt(Math.max(0,discriminant)));
   if(first<t-EPS||(Math.abs(first-t)<=EPS&&(kind!=='tile'||id<impact))){kind='tile';t=first;impact=id;}
  }
  p={x:p.x+t*dx,y:p.y+t*dy};path.push(p);
  if(kind==='wall'){dx*=-1;bounces++;continue;}
  if(mode==='fire'){
   if(impact!==null){skipped.add(impact);touched.push(impact);if(touched.length<3)continue;}
   return {path,hit:impact,cell:null,direct:touched};
  }
  if(mode==='bomb')return {path,hit:impact,cell:null,direct:impact===null?[]:[impact,...around(impact)].filter(id=>field.has(id))};
  const items=impact===null?cells.filter(c=>c.r===0).map(c=>c.id):around(impact);
  const free=items.filter(id=>!field.has(id)).sort((a,b)=>{
   const d=distance(byID.get(a),p)-distance(byID.get(b),p);return Math.abs(d)<EPS?a-b:d;
  });
  return {path,hit:impact,cell:free[0]??null,direct:[]};
 }
 return {path,hit:null,cell:null,direct:touched};
}
