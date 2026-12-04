import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid, neighbors, place, resolveMatch, key, valid} from '../src/core/grid.ts';
const p=(row,col)=>({row,col});
const red={type:'red'}, green={type:'green'};
test('offset rows: bounded reciprocal neighbors',()=>{
  const g=makeGrid(8,10);
  assert.equal(neighbors(g,p(2,3)).length,6);
  assert.equal(neighbors(g,p(3,3)).length,6);
  assert.equal(valid(g,p(1,7)),false);
  for(let row=0;row<10;row++)for(let col=0;col<8;col++)if(valid(g,p(row,col)))for(const q of neighbors(g,p(row,col)))assert.ok(neighbors(g,q).some(x=>key(x)===key(p(row,col))));
});
test('placement rejects duplicate and invalid cells; original unchanged',()=>{
  const g=makeGrid(8,10,[[p(0,0),red]]);
  assert.throws(()=>place(g,p(0,0),green)); assert.throws(()=>place(g,p(1,7),green));
  assert.equal(place(g,p(0,1),green).cells.size,2); assert.equal(g.cells.size,1);
});
test('two bubbles do not pop',()=>{
  const g=makeGrid(8,10,[[p(0,0),red],[p(0,1),red]]);
  assert.equal(resolveMatch(g,p(0,1)).popped.length,0);
});
test('three pop and detached group falls; anchored bubble remains',()=>{
  const g=makeGrid(8,10,[[p(0,0),red],[p(0,1),red],[p(1,0),red],[p(2,0),green],[p(0,7),green]]);
  const r=resolveMatch(g,p(1,0)); assert.equal(r.popped.length,3); assert.deepEqual(r.fallen,['2:0']); assert.deepEqual([...r.grid.cells.keys()],['0:7']); assert.equal(g.cells.size,5);
});
