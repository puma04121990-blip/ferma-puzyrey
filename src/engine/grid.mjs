export const diameter = 40, radius = 20, width = 320, height = 432, rowStep = Math.sqrt(3) * radius;
export const launch = Object.freeze({ x: width / 2, y: 395 });
const grid = Array.from({length:10}, (_, r)=>Array.from({length:8-r%2},(_,c)=>({
  r,c,id:r*8+c,x:radius+diameter*(c+(r%2)/2),y:radius+rowStep*r
}))).flat();
export const byID = new Map(grid.map(o=>[o.id,Object.freeze(o)]));
export const cells = Object.freeze(grid);
const graph = new Map(grid.map(p=>[p.id,Object.freeze(grid.filter(q=>q!==p&&Math.abs(Math.hypot(p.x-q.x,p.y-q.y)-diameter)<1e-8).map(q=>q.id))]));
export function around(id){return graph.get(id)??[]}
export function reach(seeds, accepts){
 const initial=Array.from(seeds).filter(accepts), seen=new Set(initial), queue=[...seen];
 for(let i=0;i<queue.length;i++)for(const n of around(queue[i]))if(!seen.has(n)&&accepts(n)){seen.add(n);queue.push(n)}
 return seen;
}
