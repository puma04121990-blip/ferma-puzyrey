import test from 'node:test';
import assert from 'node:assert/strict';
import { createFarmSound, SOUND_KEY } from '../src/sound.mjs';

const param = () => ({ value:1,setValueAtTime(){},exponentialRampToValueAtTime(){} });
const makeContext = notes => class {
  constructor() { this.state='suspended'; this.currentTime=1; this.destination={}; }
  createGain(){ return {gain:param(),connect(){},disconnect(){}}; }
  async resume(){ this.state='running'; }
  createOscillator(){
    const note={frequency:param(),starts:[],stops:[],connect(){},disconnect(){},
      start(when){this.starts.push(when);},stop(when){this.stops.push(when);}};
    notes.push(note); return note;
  }
};

test('no sound before interaction, and muting saves preference and stops active cues', async () => {
  const values = new Map(), notes = [];
  const sound = createFarmSound({ Context:makeContext(notes),
    storage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)} });
  assert.equal(sound.play('won'),false);
  assert.equal(await sound.unlock(),true);
  assert.equal(sound.play('won'),true);
  assert.equal(notes.length,3);
  assert.ok(notes.every(note=>note.starts.length===1 && note.stops[0]>note.starts[0]));
  sound.setMuted(true);
  assert.equal(values.get(SOUND_KEY),'1');
  assert.ok(notes.every(note=>note.stops.length===2));
  assert.equal(sound.play('shot'),false);
});
test('blocked storage and no Web Audio do not break play',async()=>{
  const sound=createFarmSound({storage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});
  assert.equal(await sound.unlock(),false);
  assert.equal(sound.play('pop'),false);
  assert.doesNotThrow(()=>sound.setMuted(true));
});
