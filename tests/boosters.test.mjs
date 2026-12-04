import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start,arm,shovel,fire,settle,swap} from '../src/gameplay/session.ts';
import {center} from '../src/core/trajectory.ts';
const level={id:90,name:'test',shots:5,seed:1,layout:['RR'],starThresholds:[30,40]};
test('shovel removes one cell and does not spend shot; invalid selection is free',()=>{
 const s=start(level);assert.equal(shovel(s,{row:3,col:3}),s);
 const r=shovel(s,{row:0,col:0});assert.equal(r.grid.cells.size,1);assert.equal(r.shots,5);assert.equal(r.boosters.shovel,0);assert.equal(shovel(r,{row:0,col:1}),r);
});
test('arming and cancelling costs nothing',()=>{
 const s=start(level),a=arm(s,'bomb');assert.equal(a.boosters.bomb,1);assert.equal(arm(a,'bomb').armed,null);assert.equal(swap(a),a);
});
test('bomb removes radius one around landing cell and spends one shot and charge',()=>{
 const s=arm(start(level),'bomb');const f=fire(s,center({row:0,col:0}));assert.equal(f.boosters.bomb,0);assert.equal(f.shots,4);assert.equal(f.phase,'flying');assert.equal(shovel(f,{row:0,col:0}),f);
 const r=settle(f);assert.ok(r.grid.cells.size<2);assert.equal(settle(r),r);
});
test('rainbow matches hit color, not loaded color',()=>{
 const l={...level,layout:['RR....GG']};const s={...start(l),current:'green'};
 const f=fire(arm(s,'rainbow'),center({row:0,col:0}));assert.equal(f.boosters.rainbow,0);assert.equal(f.shots,4);
 const r=settle(f);assert.equal(r.lastPopped,3);assert.equal(r.grid.cells.size,2);
});
