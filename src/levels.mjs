import {TYPES,slots,key,neighbors} from './engine.mjs';
export const lesson={id:'lesson',title:'Обучение',rows:['...aa...'],goal:{},shots:5,seed:6,queue:['a','a'],stars:[0,0]};
const definitions=[
 ['Первый урожай',['.aa..oo.'],{},6,['a','o'],{},[1,3]],
 ['Сними опору',['...gg...','..owo..','..wwpp..'],{},8,['g','w'],{},[2,5]],
 ['Яблочная грядка',['..agga..','..aoa..','.aaao...'],{type:'a',count:6},10,['g','a'],{rainbow:1},[2,6]],
 ['Поворот тропы',['aaa..ppp','a.....p','oo....ww','o.....w'],{},12,['w','o'],{bomb:1},[3,7]],
 ['Праздник урожая',['pp.aa.pp','pw.o.ap','ww.o..pp','...a..p'],{type:'p',count:7},15,['p','a'],{rainbow:1,bomb:1,fire:1},[4,9]],
];
export const levels=definitions.map(([title,rows,goal,shots,queue,boosts,stars],i)=>({id:'orchard-'+(i+1),number:i+1,title,rows,goal,shots,queue,boosts,stars,seed:7919+i*109}));
export function checkLevels(){
 const ids=new Set();
 for(const l of [...levels,lesson]){
  if(ids.has(l.id)||!Number.isInteger(l.shots)||l.shots<1||l.rows.length>6)throw Error(l.id);
  ids.add(l.id);const filled=new Set();
  l.rows.forEach((row,r)=>{if(row.length!==8-r%2)throw Error(l.id+' row '+r);
   Array.from(row).forEach((v,c)=>{if(v!=='.'){if(!TYPES.includes(v)||!slots.includes(key(r,c)))throw Error(l.id+' fruit');filled.add(key(r,c));}});});
  const found=new Set([...filled].filter(i=>i<8)), todo=[...found];
  while(todo.length){for(const i of neighbors(todo.pop()))if(filled.has(i)&&!found.has(i)){found.add(i);todo.push(i);}}
  if(found.size!==filled.size)throw Error(l.id+' detached');
  const colors=l.rows.join('');
  if(!l.queue.every(v=>colors.includes(v)))throw Error(l.id+' queue');
  if(l.goal.type&&colors.split(l.goal.type).length-1<l.goal.count)throw Error(l.id+' goal');
 }
 return true;
}
