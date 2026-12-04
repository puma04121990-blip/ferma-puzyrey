import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid,place,resolveMatch,removeCells} from '../src/core/grid.ts';
import {start,fire,settle,shovel} from '../src/gameplay/session.ts';
import {freshProgress,advanceProgress,objectiveMet} from '../src/gameplay/objectives.ts';
import {center} from '../src/core/trajectory.ts';
import {LEVELS,levelGrid} from '../src/levels/levels.ts';
const p=(row,col)=>({row,col});
test('10 levels have contiguous IDs and valid objective configurations',()=>{assert.equal(LEVELS.length,10);for(const [i,l] of LEVELS.entries()){assert.equal(l.id,i+1);assert.ok(levelGrid(l).cells.size);}});
test('frozen bubble is excluded from normal match; adjacent removal thaws it',()=>{
 const g=makeGrid(8,10,[[p(0,0),{type:'red'}],[p(0,1),{type:'red'}],[p(0,2),{type:'red',ice:true}]]);
 assert.equal(resolveMatch(g,p(0,1)).popped.length,0);
 const placed=place(g,p(1,0),{type:'red'}),r=resolveMatch(placed,p(1,0));
 assert.equal(r.popped.length,3);assert.equal(r.grid.cells.get('0:2').ice,undefined);
 const progress=advanceProgress(freshProgress(),g,r.grid);assert.equal(progress.ice,1);assert.equal(progress.collected.red,2);
});
test('collect objective wins before board is empty, without counting fired bubble',()=>{
 const level={id:99,name:'test',shots:1,seed:1,layout:['RR....GG'],objective:{kind:'collect',type:'red',count:2},starThresholds:[20,30]};
 const s={...start(level),current:'red'},r=settle(fire(s,center(p(0,0))));
 assert.equal(r.phase,'won');assert.equal(r.grid.cells.size,2);assert.equal(r.progress.collected.red,2);assert.equal(settle(r),r);
});
test('ice objective can win on shovel; charge consumed once',()=>{
 const level={id:99,name:'test',shots:2,seed:1,layout:['Rg....YY'],objective:{kind:'ice',count:1},starThresholds:[20,30]};
 const r=shovel(start(level),p(0,0));assert.equal(r.phase,'won');assert.equal(r.progress.ice,1);assert.equal(r.boosters.shovel,0);assert.equal(r.shots,2);
});
test('detached ice is counted once; empty removal does not increment',()=>{
 const g=makeGrid(8,10,[[p(0,0),{type:'red'}],[p(1,0),{type:'green',ice:true}]]),r=removeCells(g,['0:0']);
 const a=advanceProgress(freshProgress(),g,r.grid),b=advanceProgress(a,r.grid,r.grid);
 assert.equal(a.ice,1);assert.deepEqual(a,b);assert.ok(objectiveMet({kind:'ice',count:1},r.grid,b));
});
