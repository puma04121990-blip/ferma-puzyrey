export type AudioSettings=Readonly<{music:number;effects:number}>;
export const AUDIO_KEY='bubblefarm_v2_audio';
export const DEFAULT_AUDIO:AudioSettings={music:0.22,effects:0.55};
export function decodeAudio(raw:string|null):AudioSettings{
 try{
  const x=JSON.parse(raw??'null');
  if(x&&typeof x.music==='number'&&Number.isFinite(x.music)&&x.music>=0&&x.music<=1&&typeof x.effects==='number'&&Number.isFinite(x.effects)&&x.effects>=0&&x.effects<=1)return {music:x.music,effects:x.effects};
 }catch{}
 return {...DEFAULT_AUDIO};
}
export function audioVolume(value:number):number{return Number.isFinite(value)?Math.min(1,Math.max(0,value)):0;}
export function readAudio():AudioSettings{try{return decodeAudio(localStorage.getItem(AUDIO_KEY));}catch{return {...DEFAULT_AUDIO};}}
export function saveAudio(settings:AudioSettings):void{try{localStorage.setItem(AUDIO_KEY,JSON.stringify(settings));}catch{}}
