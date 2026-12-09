import test from 'node:test';
import assert from 'node:assert/strict';
import {impactEffects,paintImpact,stepFrame} from '../src/view/impact-fx.mjs';
import {byID} from '../src/engine/grid.mjs';

const fruit=(id,type='tomato')=>({id,kind:'fruit',type});
const plan=(mode,direct=[9,2,1])=>({mode,direct,hit:2,path:[{x:80,y:25}]});
const cleared={matched:[fruit(9),fruit(2,'corn')],fallen:[fruit(21)],damaged:[{id:1,type:'ice',stage:1}],saved:[]};
function strokes(){
 const out=[],ctx=new Proxy({},{
  set(o,k,v){out.push([k,v]);return Reflect.set(o,k,v)},
  get(_o,k){return (...args)=>out.push([k,...args]);}
 });
 return {out,ctx,px:(...args)=>out.push(['sprite',...args])};
}

test('impact tracks only directly removed fruits and preserves falls, shield chips and shot order',()=>{
 const fx=impactEffects(plan('fire',[2,1,9]),cleared,false);
 const flames=fx.filter(x=>x.kind==='fire-fruit');
 assert.deepEqual(flames.map(x=>[x.id,x.start,x.duration]),[[9,48,230],[2,0,230]]);
 assert.deepEqual(fx.filter(x=>x.kind==='fire-shell').map(x=>[x.id,x.start,x.duration]),[[1,24,175]]);
 assert.deepEqual(fx.filter(x=>x.kind==='fall').map(x=>x.id),[21]);
 assert.deepEqual(fx.filter(x=>x.kind==='chip').map(x=>x.id),[1]);
 assert.equal(fx.some(x=>x.id===21&&x.kind.startsWith('fire')),false);
 assert.equal(impactEffects(plan('fire'),null,false).length,0);
});

test('bomb uses actual impact center and old window; Rainbow has no new visuals',()=>{
 const fx=impactEffects(plan('bomb'),cleared,false);
 assert.equal(fx.at(-1).kind,'bomb-burst');
 assert.equal(fx.at(-1).pos,byID.get(2));
 assert.deepEqual(fx.filter(x=>x.kind==='bomb-fruit').map(x=>x.id),[9,2]);
 assert.deepEqual([...new Set(fx.map(x=>x.duration))].sort(),[175,230,360]);
 const rainbow=impactEffects(plan('rainbow'),cleared,false);
 assert.deepEqual(rainbow.map(x=>x.kind),['pop','pop','fall','chip']);
});

test('fire exposes undamaged fruit, the middle flame and ash in successive cels',()=>{
 const fx=impactEffects(plan('fire',[2,1,9]),cleared,false).find(x=>x.kind==='fire-fruit'&&x.id===9), p=byID.get(9);
 const before=strokes(),during=strokes(),after=strokes();
 assert.equal(paintImpact(before.ctx,before.px,{...fx,elapsed:20},p),true);
 assert.equal(paintImpact(during.ctx,during.px,{...fx,elapsed:110},p),true);
 assert.equal(paintImpact(after.ctx,after.px,{...fx,elapsed:222},p),true);
 assert.deepEqual(before.out.filter(v=>v[0]==='sprite'),[['sprite','tomato',p.x,p.y,42]]);
 assert.ok(during.out.some(v=>v[0]==='quadraticCurveTo'));
 assert.ok(after.out.some(v=>v[0]==='fillStyle'&&v[1]==='#897773'));
 assert.ok(!after.out.some(v=>v[0]==='sprite'));
 assert.deepEqual([15,60,107,134,182,224].map(n=>stepFrame(n,0,230)),[0,1,2,3,4,5]);
});

test('bomb early and late cels draw flash and smoke; reduced-motion has no advancing effects',()=>{
 const burst=impactEffects(plan('bomb'),cleared,false).at(-1), early=strokes(),late=strokes();
 paintImpact(early.ctx,early.px,{...burst,elapsed:20},burst.pos);
 paintImpact(late.ctx,late.px,{...burst,elapsed:211},burst.pos);
 assert.ok(early.out.some(v=>v[0]==='fillStyle'&&v[1]==='#fff3b1'));
 assert.ok(late.out.some(v=>v[0]==='fillStyle'&&v[1]==='#a46b46'));
 const low=impactEffects(plan('fire'),cleared,true);
 assert.ok(low.every(v=>v.duration===55));
 const fire=low[0],x=strokes(),y=strokes(),p=byID.get(fire.id);
 paintImpact(x.ctx,x.px,{...fire,elapsed:17},p);
 paintImpact(y.ctx,y.px,{...fire,elapsed:49},p);
 assert.deepEqual(x.out,y.out);
 assert.ok(!x.out.some(v=>v[0]==='sprite'));
});

test('single crate and shield impacts retain the preexisting settlement windows',()=>{
 const crate={id:2,kind:'crate',type:'crate'};
 const onlyCrate={matched:[crate],fallen:[],damaged:[{id:2,type:'crate',stage:0}],saved:[]};
 const onlyIce={matched:[],fallen:[],damaged:[{id:2,type:'ice',stage:1}],saved:[]};
 for(const mode of ['fire','bomb']){
  const max=log=>Math.max(...impactEffects(plan(mode),log,false).map(f=>f.duration));
  assert.equal(max(onlyCrate),230,mode);
  assert.equal(max(onlyIce),175,mode);
 }
});
