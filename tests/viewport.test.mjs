import test from 'node:test';
import assert from 'node:assert/strict';
import {viewportBox} from '../src/view/viewport.mjs';
test('uses actual visible browser content instead of the full physical screen',()=>{
 assert.deepEqual(viewportBox({visual:{width:393.25,height:712.8,scale:1},innerWidth:393,innerHeight:840}),{width:393,height:712});
 assert.deepEqual(viewportBox({visual:{width:393,height:640,scale:1},innerWidth:393,innerHeight:840}),{width:393,height:640});
});
test('embedded iframe, old browsers and pinch zoom keep sensible layout bounds',()=>{
 assert.deepEqual(viewportBox({clientWidth:320,clientHeight:438}),{width:320,height:438});
 assert.deepEqual(viewportBox({visual:{width:160,height:250,scale:2},innerWidth:320,innerHeight:500}),{width:320,height:500});
 assert.deepEqual(viewportBox({visual:{width:0,height:0,scale:1},innerWidth:390,innerHeight:773}),{width:390,height:773});
});
