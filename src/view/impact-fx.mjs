import {byID} from '../engine/grid.mjs';

const NORMAL=230, REDUCED=55, CHIP=175, DROP=360;
const f=(o,kind,duration,extra={})=>({...o,kind,duration,elapsed:0,...extra});
const burstFrames=[
 {step:0,radius:14,opacity:1}, {step:1,radius:32,opacity:1},
 {step:2,radius:45,opacity:.94}, {step:3,radius:56,opacity:.82},
 {step:4,radius:59,opacity:.51}, {step:5,radius:62,opacity:.24}
];
export const stepFrame=(elapsed,from,to,frames=6)=>
 Math.floor(Math.max(0,Math.min(.9999,(elapsed-from)/Math.max(1,to-from)))*frames);

// Visual plans read already-resolved tiles. A fruit that merely falls or stays under
// cracked ice must not be hidden or burned as if the booster had removed it.
export function impactEffects(plan,log,reduced){
 if(!log)return [];
 const pop=reduced?REDUCED:NORMAL, chip=reduced?REDUCED:CHIP;
 const ordered=new Map(plan.direct.map((id,i)=>[id,i]));
 const out=[];let burst;
 if(plan.mode==='bomb'&&(log.matched.length||log.damaged.length)){
  const pos=byID.get(plan.hit)??plan.path.at(-1);
  if(pos)burst=f({pos},'bomb-burst',log.matched.length?pop:chip,{reduced});
 }
 for(const tile of log.matched){
  if(tile.kind==='fruit'&&ordered.has(tile.id)&&plan.mode==='fire'){
   out.push(f(tile,'fire-fruit',pop,{start:reduced?0:ordered.get(tile.id)*24,reduced}));
  }else if(tile.kind==='fruit'&&ordered.has(tile.id)&&plan.mode==='bomb'){
   out.push(f(tile,'bomb-fruit',pop,{reduced}));
  }else if(tile.kind!=='crate'||!['bomb','fire'].includes(plan.mode)){
   out.push(f(tile,'pop',pop));
  }
 }
 for(const tile of log.fallen)out.push(f(tile,'fall',reduced?REDUCED:DROP,{fall:true}));
 for(const tile of log.damaged){
  out.push(f(tile,'chip',chip,{chip:true}));
  if(plan.mode==='fire'&&ordered.has(tile.id)){
   out.push(f(tile,'fire-shell',tile.type==='crate'?pop:chip,{start:reduced?0:ordered.get(tile.id)*24,reduced}));
  }
 }
 if(burst)out.push(burst);
 return out;
}

function ellipse(g,x,y,w,h,fill){
 g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=fill;g.fill();
}
function ring(g,x,y,r,w,color){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.lineWidth=w;g.strokeStyle=color;g.stroke();
}
function star(g,x,y,inner,outer,turn,points,fill){
 g.beginPath();
 for(let i=0;i<points*2;i++){
  const a=turn+i*Math.PI/points,r=i%2?inner:outer;
  i?g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);
 }
 g.closePath();g.fillStyle=fill;g.fill();
}
function spark(g,x,y,s,outer,inner){
 star(g,x,y,s*.33,s,0,4,outer);ellipse(g,x,y,s*.23,s*.23,inner);
}
function puff(g,x,y,r){
 const path=(dx,dy,k)=>{
  g.beginPath();g.moveTo(x+dx-r*k*.78,y+dy+r*k*.28);
  g.bezierCurveTo(x+dx-r*k*1.22,y+dy+r*k*.25,x+dx-r*k*1.26,y+dy-r*k*.49,x+dx-r*k*.63,y+dy-r*k*.52);
  g.quadraticCurveTo(x+dx-r*k*.59,y+dy-r*k*1.10,x+dx-r*k*.04,y+dy-r*k*.78);
  g.quadraticCurveTo(x+dx+r*k*.44,y+dy-r*k*1.05,x+dx+r*k*.62,y+dy-r*k*.46);
  g.bezierCurveTo(x+dx+r*k*1.32,y+dy-r*k*.59,x+dx+r*k*1.32,y+dy+r*k*.38,x+dx+r*k*.64,y+dy+r*k*.41);
  g.quadraticCurveTo(x+dx+r*k*.28,y+dy+r*k*.75,x+dx-r*k*.15,y+dy+r*k*.48);
  g.quadraticCurveTo(x+dx-r*k*.48,y+dy+r*k*.73,x+dx-r*k*.78,y+dy+r*k*.28);g.closePath();
 };
 path(0,0,1.04);g.fillStyle='#a46b46';g.fill();
 path(-.25,-1.6,.88);g.fillStyle='#edc083';g.fill();
}
function slash(g,x,y,i,color){
 g.beginPath();g.moveTo(x-3,y+6);g.lineTo(x+3+i%2,y-5);
 g.lineWidth=1.8;g.lineCap='round';g.strokeStyle=color;g.stroke();
}
// A few chunky cel-style lobes, one palette/shape per visible frame.
function flame(g,x,y,s,bend,hot){
 g.save();g.translate(x,y);g.scale(s,s);
 g.beginPath();g.moveTo(-17,9);g.quadraticCurveTo(-22,-1,-11,-11);
 g.quadraticCurveTo(-13,-3,-5,-5);g.quadraticCurveTo(-3,-10,bend,-27);
 g.quadraticCurveTo(bend-2,-14,9,-12);g.quadraticCurveTo(12,-10,11,-4);
 g.quadraticCurveTo(15,-9,16,-14);g.quadraticCurveTo(26,3,14,10);
 g.quadraticCurveTo(0,18,-17,9);g.closePath();g.fillStyle=hot?'#ff8b23':'#ed5427';g.fill();
 g.beginPath();g.moveTo(-10,9);g.quadraticCurveTo(-13,4,-5,-2);
 g.quadraticCurveTo(-7,1,-1,2);g.quadraticCurveTo(0,-4,bend*.5,-12);
 g.quadraticCurveTo(4,-4,9,-3);g.quadraticCurveTo(15,9,7,12);
 g.quadraticCurveTo(-1,15,-10,9);g.closePath();g.fillStyle='#ffcb4b';g.fill();
 ellipse(g,-1,8,4,3,'#fff2a1');
 g.restore();
}
const fruitColors={tomato:'#d84a2a',pumpkin:'#e99f2c',corn:'#f1c53f',zucchini:'#749742',plum:'#a36ca6'};

const painted=new Set(['bomb-burst','bomb-fruit','fire-fruit','fire-shell']);
export function paintImpact(g,px,e,b){
 if(!painted.has(e.kind)||!b)return false;
 const {x,y}=b;
 g.save();
 if(e.reduced){
  const bomb=e.kind.startsWith('bomb');
  ring(g,x,y,e.kind==='bomb-burst'?29:19,2.4,bomb?'#ffe283':'#ffb045');
  spark(g,x,y,e.kind==='bomb-burst'?8:4,bomb?'#ffe48a':'#ff9b37','#fff0a8');
  g.restore();return true;
 }
 const s=stepFrame(e.elapsed,e.start??0,e.duration), n=e.elapsed/e.duration;
 if(e.kind==='bomb-burst'){
  const frame=burstFrames[s], r=frame.radius;g.globalAlpha=frame.opacity;
  if(s<3){
   star(g,x,y,r*.54,r,-.12+s*.12,9,'#eb902f');
   star(g,x,y,r*.48,r*.86,-.12+s*.12,9,'#ffde68');
   star(g,x,y,r*.27,r*.59,.1,8,'#fff3b1');
  }
  if(s>=2){
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3+.21, dist=r*(.48+(i%2)*.08);
    const cx=x+Math.cos(a)*dist,cy=y+Math.sin(a)*dist;
    const k=10+i%3+(s>2?2:0);
    puff(g,cx,cy,k);
   }
  }
  if(s>0)ring(g,x,y,r,Math.max(1,3.8-s*.55),s<4?'#ffe39a':'#ffcc7b');
  for(let i=0;i<7;i++){
   const a=i*2.39, d=r*(.78+(i%3)*.10);
   spark(g,x+Math.cos(a)*d,y+Math.sin(a)*d,3.5+(i%2),i%2?'#f3a347':'#ffe181','#fff4ba');
  }
 }else if(e.kind==='bomb-fruit'){
  const color=fruitColors[e.type]??'#d58a45';
  if(s<=1){
   px(e.type,x,y,36-s*8);ring(g,x,y,17+s*2,2,'#ffd768');
  }else{
   g.globalAlpha=1-n*.8;
   for(let i=0;i<5;i++){
    const a=i*2.4, r=8+s*5;
    const dx=Math.cos(a)*r,dy=Math.sin(a)*r+s*s*.37;
    g.save();g.translate(x+dx,y+dy);g.rotate(a+s*.3);
    g.fillStyle=color;g.fillRect(-2.2,-2.5,4.4,5);
    g.fillStyle='#fee68d';g.fillRect(-2.2,-2.5,4.4,1.3);g.restore();
   }
  }
 }else if(e.kind==='fire-fruit'){
  if(e.elapsed<e.start)px(e.type,x,y,42);
  else if(s<4){
   const sizes=[42,38,28,15], shifts=[0,.5,1.9,5], bends=[-4,2,6,-3];
   px(e.type,x,y+shifts[s],sizes[s]);
   if(s>0)ellipse(g,x,y+shifts[s]+3,15-s*2,10-s,'#8e3f22aa');
   const fireScale=[.77,1.04,.91,.60][s];
   flame(g,x,y+7,fireScale,bends[s],s===1||s===2);
   slash(g,x-12-s,y-14-s,0,'#ffbf48');slash(g,x+12+s,y-14-s,1,'#ffe184');
  }else{
   g.globalAlpha=s===4?.84:.40;
   ellipse(g,x,y+9,9,2.6,'#714441');
   for(let i=0;i<6;i++){
    const a=i*2.4,p=4+(i%3)*4+s*2;
    const cy=y+7+Math.sin(a)*p-(s-3)*9;
    ellipse(g,x+Math.cos(a)*p,cy,2.2+(i%2),2,'#897773');
    if(i%2===0)ellipse(g,x+Math.cos(a)*p-1,cy+1,1.4,1.4,'#ef963c');
   }
  }
 }else if(e.elapsed>=e.start){
  g.globalAlpha=(1-n)*.82;
  flame(g,x,y+12,.58,s%2?3:-3,s<3);
  slash(g,x+13,y-12,1,'#ffe085');
 }
 g.restore();return true;
}
