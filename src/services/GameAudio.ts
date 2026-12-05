import {audioVolume,readAudio,saveAudio} from './audioSettings.ts';
import type {AudioSettings} from './audioSettings.ts';
import {MELODY,BASS,BEAT,SOUNDS,midiHz} from './audioScore.ts';
import type {Sound} from './audioScore.ts';
export class GameAudio{
 private settings=readAudio();
 private ctx?:AudioContext;
 private music?:GainNode;
 private effects?:GainNode;
 private timer:number|undefined;
 private next=0;
 private step=0;
 private voices=new Set<OscillatorNode>();
 private disposed=false;
 private visible=!document.hidden;
 private allowed=false;
 private adActive=false;
 setAdActive(active:boolean){this.adActive=active;if(active)this.hide();else this.visibility();}
 constructor(){
  document.addEventListener('pointerdown',this.unlock,{capture:true,passive:true});
  document.addEventListener('keydown',this.unlock,true);
  document.addEventListener('visibilitychange',this.visibility);
  window.addEventListener('pagehide',this.hide);
  window.addEventListener('pageshow',this.visibility);
 }
 current():AudioSettings{return {...this.settings};}
 set(channel:keyof AudioSettings,value:number){
  this.settings={...this.settings,[channel]:audioVolume(value)};saveAudio(this.settings);
  this.apply();if(this.settings.music===0)this.stopSchedule();else this.schedule();
 }
 private unlock=()=>{
  if(this.disposed||document.hidden||this.adActive)return;
  this.allowed=true;
  if(!this.ctx){
   try{
    const C=window.AudioContext??(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
    if(!C)return;
    const c=new C();this.ctx=c;
    this.music=c.createGain();this.effects=c.createGain();
    this.music.connect(c.destination);this.effects.connect(c.destination);this.apply();
   }catch{return;}
  }
  this.resume();
 };
 private resume(){
  const c=this.ctx;if(!c||!this.visible||!this.allowed||this.disposed)return;
  void c.resume().then(()=>{if(!this.visible||this.disposed){if(!this.disposed)void c.suspend().catch(()=>{});return;}this.schedule();}).catch(()=>{});
 }
 private apply(){
  if(!this.ctx||!this.music||!this.effects)return;
  this.music.gain.value=this.visible?this.settings.music*.18:0;
  this.effects.gain.value=this.visible?this.settings.effects*.30:0;
 }
 private note(note:number,at:number,duration:number,bus:GainNode,shape:OscillatorType,volume:number){
  const c=this.ctx;if(!c||this.voices.size>=48||c.state!=='running')return;
  const osc=c.createOscillator(),gain=c.createGain();osc.type=shape;osc.frequency.value=midiHz(note);
  gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(gain);gain.connect(bus);this.voices.add(osc);
  osc.onended=()=>{this.voices.delete(osc);osc.disconnect();gain.disconnect();};
  osc.start(at);osc.stop(at+duration+.01);
 }
 play(sound:Sound){
  const c=this.ctx;if(!c||!this.effects||!this.visible||!this.settings.effects||c.state!=='running')return;
  for(const [note,delay,duration] of SOUNDS[sound])this.note(note,c.currentTime+.005+delay,duration,this.effects,sound==='shot'||sound==='damage'?'triangle':'sine',.42);
 }
 private tick=()=>{
  const c=this.ctx,bus=this.music;
  if(!c||!bus||!this.visible||!this.settings.music||c.state!=='running'){this.stopSchedule();return;}
  if(this.next<c.currentTime)this.next=c.currentTime+.025;
  while(this.next<c.currentTime+.16){
   const i=this.step%MELODY.length;
   this.note(MELODY[i],this.next,BEAT*.78,bus,'triangle',.24);
   if(i%4===0)this.note(BASS[Math.floor(i/4)],this.next,BEAT*1.7,bus,'sine',.20);
   this.step++;this.next+=BEAT;
  }
 };
 private schedule(){
  if(this.timer!==undefined||!this.ctx||this.ctx.state!=='running'||!this.visible||!this.settings.music||this.disposed)return;
  this.next=this.ctx.currentTime+.03;this.tick();this.timer=window.setInterval(this.tick,80);
 }
 private stopSchedule(){if(this.timer!==undefined){clearInterval(this.timer);this.timer=undefined;}}
 private silence(){this.stopSchedule();for(const voice of this.voices){try{voice.stop();}catch{}}}
 private hide=()=>{this.visible=false;this.apply();this.silence();if(this.ctx)void this.ctx.suspend().catch(()=>{});};
 private visibility=()=>{if(document.hidden||this.adActive)this.hide();else{this.visible=true;this.apply();this.resume();}};
 dispose(){
  this.disposed=true;this.silence();
  document.removeEventListener('pointerdown',this.unlock,true);document.removeEventListener('keydown',this.unlock,true);
  document.removeEventListener('visibilitychange',this.visibility);window.removeEventListener('pagehide',this.hide);window.removeEventListener('pageshow',this.visibility);
  if(this.ctx)void this.ctx.close().catch(()=>{});
 }
}
