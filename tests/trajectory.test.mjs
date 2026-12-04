import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid,place,key} from '../src/core/grid.ts';
import {traceShot,center,pointAt,shooter,R} from '../src/core/trajectory.ts';
const p=(row,col)=>({row,col}),red={type:'red'};
test('empty board: straight shot lands on top row',()=>{
 const g=makeGrid(8,10); const t=traceShot(g,{x:160,y:0});
 assert.equal(t.cell.row,0); assert.ok(t.length>0);assert.equal(pointAt(t,0).y,420);
});
test('wall reflection stays within field',()=>{
 const g=makeGrid(8,10);const t=traceShot(g,{x:-500,y:300});
 assert.ok(t.points.length>2);assert.ok(t.cell);
 for(const p of t.points)assert.ok(p.x>=R-1e-5&&p.x<=320-R+1e-5);
 assert.equal(t.points[1].x,R);
});
test('continuous contact selects an empty adjacent cell',()=>{
 const g=place(makeGrid(8,10),p(0,3),red);const c=center(p(0,3));const t=traceShot(g,c);
 assert.ok(t.cell);assert.notEqual(key(t.cell),'0:3');assert.equal(t.cell.row,1);
 assert.ok(Math.abs(Math.hypot(t.points.at(-1).x-c.x,t.points.at(-1).y-c.y)-40)<1e-5);
});
test('path sampling clamps to endpoints',()=>{
 const g=makeGrid(8,10),t=traceShot(g,{x:160,y:0});
 assert.deepEqual(pointAt(t,-5),shooter(g));assert.deepEqual(pointAt(t,t.length+999),t.points.at(-1));
});
