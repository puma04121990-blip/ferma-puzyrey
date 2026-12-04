export type MatchType = 'red' | 'orange' | 'green' | 'yellow' | 'purple';
export type Cell = Readonly<{ row: number; col: number }>;
export type Bubble = Readonly<{ type: MatchType; ice?: true; obstacle?: 'crate'|'animal'|'weed'; weedHp?: 1|2 }>;
export type Grid = Readonly<{ width: number; height: number; cells: ReadonlyMap<string, Bubble> }>;
export const key = ({row, col}: Cell): string => `${row}:${col}`;
export function valid(g: Grid, p: Cell): boolean {
  return Number.isInteger(p.row) && Number.isInteger(p.col) && p.row >= 0 && p.row < g.height && p.col >= 0 && p.col < g.width - (p.row % 2);
}
export function neighbors(g: Grid, p: Cell): Cell[] {
  const offset = p.row % 2 ? 0 : -1;
  return [{row:p.row,col:p.col-1},{row:p.row,col:p.col+1}, ...[-1,1].flatMap(d=>[{row:p.row+d,col:p.col+offset},{row:p.row+d,col:p.col+offset+1}])].filter(q=>valid(g,q));
}
export function makeGrid(width: number, height: number, entries: readonly (readonly [Cell,Bubble])[] = []): Grid {
  if (!Number.isInteger(width) || width < 2 || !Number.isInteger(height) || height < 1) throw Error('Invalid grid size');
  const cells = new Map<string,Bubble>();
  const g = {width,height,cells};
  for (const [p,b] of entries) {
    if (!valid(g,p) || cells.has(key(p))) throw Error('Invalid or duplicate cell');
    cells.set(key(p),b);
  }
  return g;
}
export function place(g: Grid, p: Cell, b: Bubble): Grid {
  if (!valid(g,p) || g.cells.has(key(p))) throw Error('Cell is not free');
  const cells = new Map(g.cells); cells.set(key(p),b); return {...g,cells};
}
export function connected(g: Grid, starts: readonly Cell[], accept: (b: Bubble)=>boolean): Set<string> {
  const seen = new Set<string>(); const queue = [...starts];
  for (let i=0;i<queue.length;i++) {
    const p=queue[i]; const k=key(p); const b=g.cells.get(k);
    if (seen.has(k) || !b || !accept(b)) continue;
    seen.add(k); queue.push(...neighbors(g,p));
  }
  return seen;
}
export function resolveMatch(g: Grid, p: Cell): {grid: Grid; popped: string[]; fallen: string[]} {
  const b=g.cells.get(key(p)); if (!b) throw Error('Missing placed bubble');
  const group=connected(g,[p],q=>q.type===b.type&&!q.ice&&!q.obstacle);
  if (group.size<3) return {grid:g,popped:[],fallen:[]};
  return removeCells(g,group);
}
// All removals use the same ceiling-connectivity pass.
export function removeCells(g: Grid, selected: Iterable<string>): {grid: Grid; popped: string[]; fallen: string[]} {
  const group=new Set([...selected].filter(k=>g.cells.has(k)));
  if(!group.size)return {grid:g,popped:[],fallen:[]};
  const cells=new Map(g.cells);
  // React to the original removal only: no recursive obstacle explosion.
  const damagedWeeds=new Set<string>();
  for(const k of [...group]){const [row,col]=k.split(':').map(Number);for(const n of neighbors(g,{row,col})){
    const nk=key(n),b=cells.get(nk);if(!b||group.has(nk))continue;
    if(b.obstacle==='weed'){
      if(damagedWeeds.has(nk))continue;damagedWeeds.add(nk);
      if((b.weedHp??2)>1)cells.set(nk,{...b,weedHp:1});else group.add(nk);
    }else if(b.obstacle)group.add(nk);else if(b.ice)cells.set(nk,{type:b.type});
  }}
  // The connectivity pass below also frees obstacles detached from the ceiling.
  for(const k of group) cells.delete(k);
  const remaining={...g,cells};
  const anchored=connected(remaining,Array.from({length:g.width},(_,col)=>({row:0,col})),()=>true);
  const fallen=[...cells.keys()].filter(k=>!anchored.has(k)); for(const k of fallen) cells.delete(k);
  return {grid:remaining,popped:[...group],fallen};
}
