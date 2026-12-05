import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid} from '../src/core/grid.ts';
import {visualEvents,MAX_VISUAL_EVENTS} from '../src/gameplay/visualEvents.ts';
import {cropStage} from '../src/ui/cropPresentation.ts';
import {start,fire,settle} from '../src/gameplay/session.ts';
import {LEVELS} from '../src/levels/levels.ts';
const p=(row,col)=>({row,col});
test('visual events distinguish removed, fallen, thawed and damaged cells, ignore new cells',()=>{
 const before=makeGrid(8,10,[[p(0,0),{type:'red'}],[p(0,1),{type:'green'}],[p(0,2),{type:'yellow',ice:true}],[p(0,3),{type:'red',obstacle:'weed',weedHp:2}]]);
 const after=makeGrid(8,10,[[p(0,2),{type:'yellow'}],[p(0,3),{type:'red',obstacle:'weed',weedHp:1}],[p(1,2),{type:'red'}]]);
 const events=visualEvents(before,after,['0:1']);
 assert.deepEqual(Object.fromEntries(events.map(e=>[e.key,e.kind])),{'0:0':'pop','0:1':'fall','0:2':'thaw','0:3':'damage'});
 assert.equal(before.cells.size,4);assert.equal(before.cells.get('0:2').ice,true);
 assert.deepEqual(visualEvents(before,before,[]),[]);
});
test('visual events have a fixed upper bound even on a full-board clear',()=>{
 const entries=Array.from({length:8},(_,row)=>Array.from({length:8-row%2},(_,col)=>[p(row,col),{type:'red'}])).flat();
 assert.equal(visualEvents(makeGrid(8,10,entries),makeGrid(8,10),[]).length,MAX_VISUAL_EVENTS);
});
test('settling a real shot exposes detached keys without affecting the score',()=>{
 const s=start(LEVELS[0]),r=settle(fire(s,{x:88,y:0}));
 assert.equal(r.lastFallenKeys.length,r.lastFallen);
 assert.equal(r.lastFallenKeys.every(k=>!r.grid.cells.has(k)),true);
});
test('crop presentation derives from wins, never from time',()=>{
 assert.equal(cropStage(0,3),'planted');assert.equal(cropStage(1,3),'growing');assert.equal(cropStage(3,3),'ripe');
});
