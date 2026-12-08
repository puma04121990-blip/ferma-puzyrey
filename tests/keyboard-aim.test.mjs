import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAX_AIM_ANGLE, traceShot} from '../src/engine.mjs';
import {steerKeyboard,targetForKeyboard} from '../src/keyboard-aim.mjs';

test('keyboard directions use the same legal angle, clamp and trace as touch', () => {
  let a = 0;
  for(let i=0;i<60;i++) a = steerKeyboard(a,'ArrowRight');
  assert.equal(a,MAX_AIM_ANGLE);
  const target=targetForKeyboard(a);
  assert.ok(Math.abs(traceShot(new Map(),target).angle-a)<1e-10);
  assert.equal(steerKeyboard(a,'Home'),0);
  assert.equal(steerKeyboard(a,'a'),null);
  const fine = steerKeyboard(0,'ArrowLeft',true);
  assert.ok(fine<0 && Math.abs(fine)<Math.abs(steerKeyboard(0,'ArrowLeft')));
});
