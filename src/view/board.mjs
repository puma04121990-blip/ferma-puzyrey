import {asset} from './asset.mjs';
import {byID, width, height, launch} from '../engine/grid.mjs';
export const readFruit=k=>asset(k+(['rainbow','bomb','fire','chick','crate'].includes(k)?'.svg':'.webp'));
export const img={};
for(const name of ['tomato','pumpkin','corn','zucchini','plum','cannon-base','rainbow','bomb','fire','chick','crate']){const i=new Image();i.src=readFruit(name);img[name]=i;}
export function createBoard(canvas){
 const g=canvas.getContext('2d',{alpha:true});let layout;
 const px=(name,x,y,w,h=w)=>{
  const i=img[name];if(!i?.complete||!i.naturalWidth)return false;
  const scale=Math.min(w/i.naturalWidth,h/i.naturalHeight),a=i.naturalWidth*scale,b=i.naturalHeight*scale;
  g.drawImage(i,x-a/2,y-b/2,a,b);return true;
 };
 function dot(x,y,rx,ry,c){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=c;g.fill();}
 function stroke(x,y,r,c,width){g.beginPath();g.arc(x,y,r,0,7);g.strokeStyle=c;g.lineWidth=width;g.stroke();}
 function cannon(type,angle,step){
  const recoil=step?Math.max(0,6-step/17):0;
  px('cannon-base',launch.x,launch.y+17,99,59);
  g.save();g.translate(launch.x,launch.y+recoil);g.rotate(angle*.78);
  const metal=g.createLinearGradient(-18,-31,22,10);
  metal.addColorStop(0,'#eef5df');metal.addColorStop(.24,'#8facc4');metal.addColorStop(.49,'#13283c');metal.addColorStop(.68,'#dee4df');metal.addColorStop(1,'#6e746f');
  g.beginPath();g.moveTo(-26,-6);g.lineTo(-16,-39);g.quadraticCurveTo(0,-50,17,-39);g.lineTo(26,-6);g.closePath();g.fillStyle=metal;g.fill();g.strokeStyle='#37362b';g.lineWidth=1.5;g.stroke();
  g.beginPath();g.ellipse(0,-31,15.2,5.6,0,Math.PI,0);g.strokeStyle='#ffcb6b';g.lineWidth=2;g.stroke();
  dot(0,-1,29,25,metal);dot(0,-2,23,20,'#3b1b18');dot(0,-3,20,17,'#1f1417');
  if(type){g.save();g.beginPath();g.ellipse(0,-3,24,20,0,0,7);g.clip();px(type,0,-6,39);g.restore();}
  g.beginPath();g.ellipse(0,-1,26,22,0,-.08,Math.PI+.08);g.strokeStyle=metal;g.lineWidth=6;g.stroke();
  g.restore();
 }
 function fit(){
  const b=canvas.getBoundingClientRect(),D=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.max(1,Math.round(D*b.width));canvas.height=Math.max(1,Math.round(D*b.height));
  const k=Math.min(b.width/width,b.height/height),x=(b.width-k*width)/2,y=(b.height-k*height)/2;
  layout={D,k,x,y};
 }
 function coords(e){const b=canvas.getBoundingClientRect(),{k,x,y}=layout;return [(e.clientX-b.left-x)/k,(e.clientY-b.top-y)/k]}
 function draw(state,angle,plan,flight,flare,armed){
  if(!layout)return;
  const {D,k,x,y}=layout;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);g.setTransform(k*D,0,0,k*D,x*D,y*D);
  for(const [id,t] of state.field){
   const b=byID.get(id);
   if(t.kind==='crate'){px('crate',b.x,b.y,42);}
   else if(!px(t.type,b.x,b.y,42))dot(b.x,b.y,18,18,{tomato:'#d33825',pumpkin:'#f58c1d'}[t.type]||'#7c8520');
   if(t.ice){dot(b.x,b.y,20,19,t.ice>1?'#8bccf24f':'#8bccf223');stroke(b.x,b.y,18,t.ice>1?'#bdedff':'#76bde9',3);if(t.ice===1){g.beginPath();g.moveTo(b.x-12,b.y-13);g.lineTo(b.x+3,b.y-3);g.lineTo(b.x-4,b.y+7);g.lineTo(b.x+10,b.y+14);g.strokeStyle='#edfaff';g.lineWidth=2;g.stroke();}}
  }
  for(const bird of state.level.chicks??[]){
   if(state.earned['chick:'+bird.id])continue;
   const supports=bird.anchors.map(id=>byID.get(id));if(!supports.length)continue;
   const x=supports.reduce((n,a)=>n+a.x,0)/supports.length,y=Math.max(...supports.map(a=>a.y))+26;
   for(const a of supports)if(state.field.has(a.id)){g.beginPath();g.moveTo(a.x,a.y+14);g.lineTo(x,y);g.strokeStyle='#e7ac4c';g.lineWidth=2;g.stroke();}
   px('chick',x,y+9,39);
  }
  if(plan){
   for(let j=1;j<plan.path.length;j++){
    const a=plan.path[j-1],b=plan.path[j],n=Math.hypot(b.x-a.x,b.y-a.y);
    for(let d=9;d<n;d+=12){const x=a.x+(b.x-a.x)*d/n,y=a.y+(b.y-a.y)*d/n;dot(x,y,3.8,3.8,'#d5952a');dot(x,y,2.7,2.7,'#fffedc');}
   }
   if(plan.cell!==null){const b=byID.get(plan.cell);stroke(b.x,b.y,18,'#fff9b8',2.4);stroke(b.x,b.y,20,'#eeb449',1.25);if(plan.mode==='rainbow'&&plan.type){g.globalAlpha=.6;px(plan.type,b.x,b.y,31);g.globalAlpha=1;}}
   for(const id of plan.direct){const b=byID.get(id);stroke(b.x,b.y,18,plan.mode==='fire'?'#ff8c35':'#ffce50',4);}
  }
  cannon(flight?null:armed||state.queue[0],angle,flight?.elapsed);
  if(flight){const p=point(flight.parts,flight.total*Math.min(1,flight.elapsed/flight.duration));px(flight.plan.mode==='normal'?flight.plan.type:flight.plan.mode,p.x,p.y,39);}
  for(const f of flare){
   const b=f.pos??byID.get(f.id);g.globalAlpha=Math.max(0,1-f.elapsed/f.duration);
   if(f.fall)px(f.type,b.x,b.y+80*(f.elapsed/f.duration)**2,38);
   else{const r=12+f.elapsed/f.duration*17;stroke(b.x,b.y,r,'#fff8ab',2);for(let n=0;n<6;n++)dot(b.x+Math.cos(n)*r,b.y+Math.sin(n)*r,2.3,2.3,'#ffec8a');}
   g.globalAlpha=1;
  }
 }
 return {fit,coords,draw};
}
function point(seg,d){
 for(const [a,b,n] of seg){if(n>0&&d<=n)return {x:a.x+(b.x-a.x)*d/n,y:a.y+(b.y-a.y)*d/n};d-=n;}
 return seg.at(-1)?.[1]??launch;
}
export function flying(plan,reduced){
 const parts=plan.path.slice(1).map((b,i)=>{const a=plan.path[i];return [a,b,Math.hypot(b.x-a.x,b.y-a.y)]});
 const total=parts.reduce((s,p)=>s+p[2],0);
 return {plan,parts,total,elapsed:0,duration:reduced?30:Math.max(240,Math.min(680,total*1.35))};
}
