import test from 'node:test';
import assert from 'node:assert/strict';
import {levels} from '../src/content/first.mjs';
import {byID} from '../src/engine/grid.mjs';
import {chickNest,nestSize} from '../src/view/chick-nest.mjs';

test('authored nests stay clear of initial fruits, and vines terminate in the basket rather than the bird',()=>{
 let count=0;
 for(const level of levels)for(const chick of level.chicks??[]){
  count++;const n=chickNest(chick,level.tiles);
  assert.ok(n.x-nestSize/2>0&&n.x+nestSize/2<320);
  assert.deepEqual(n.links.map(l=>l.id),chick.anchors);
  for(const l of n.links){
   assert.equal(Math.abs(l.end.x-n.x),16);assert.equal(l.end.y,n.y+9);
  }
  for(const t of level.tiles){
   const b=byID.get(t.id);
   assert.ok(Math.hypot((n.x-b.x)/46,(n.y-b.y)/43)>=1,level.id+' '+t.id);
  }
 }
 assert.ok(count>0);
});
