import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeAudio,DEFAULT_AUDIO,audioVolume} from '../src/services/audioSettings.ts';
import {MELODY,BASS,BEAT,SOUNDS,midiHz} from '../src/services/audioScore.ts';
test('audio settings preserve independent zero volume and valid values',()=>{
 assert.deepEqual(decodeAudio('{"music":0,"effects":0.7}'),{music:0,effects:.7});
 for(const v of [null,'bad','{}','{"music":2,"effects":0}','{"music":0,"effects":-1}'])assert.deepEqual(decodeAudio(v),DEFAULT_AUDIO);
 assert.equal(audioVolume(NaN),0);assert.equal(audioVolume(-1),0);assert.equal(audioVolume(2),1);
});
test('original music phrase and effects are bounded valid note schedules',()=>{
 assert.equal(MELODY.length,BASS.length*4);assert.ok(BEAT>0);
 assert.equal(midiHz(69),440);
 for(const note of [...MELODY,...BASS])assert.ok(note>=36&&note<=96);
 for(const sound of Object.values(SOUNDS)){assert.ok(sound.length<=4);for(const [note,delay,duration] of sound){assert.ok(midiHz(note)>0&&delay>=0&&duration>.012&&duration<=.5);}}
});
