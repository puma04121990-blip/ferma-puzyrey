import {decode,fresh} from '../meta/campaign.ts';
import type {Campaign} from '../meta/campaign.ts';
import {VkPlatform,browserBridge,vkCandidate} from '../platforms/vk.ts';
import {chooseCloud,parseCache} from './cloudDecision.ts';
import type {Cached} from './cloudDecision.ts';
const KEY='bubblefarm_v2_campaign';
export class CampaignStore{
 private writable=true;
 private expectedLocal:string|null=null;
 private localConflict=false;
 private cloud?:VkPlatform;
 private cloudKey='';
 private cache?:Cached;
 private initial?:Campaign;
 private blocked=false;
 private timer:ReturnType<typeof setTimeout>|undefined;
 private busy=false;
 private changed?:()=>void;
 private mode:'standalone'|'vk'|'guest'='standalone';
 private label='';
 async prepare(){
  const bridge=browserBridge(),p=new URLSearchParams(location.search);
  let embedded=window.self!==window.top;try{embedded=embedded||!!bridge?.isEmbedded();}catch{}
  const requested=embedded&&p.get('vk_app_id')==='54692985'&&p.has('vk_platform');
  if(!requested)return;
  this.mode='guest';this.label='VK недоступен: временный прогресс, без записи в другие профили';
  if(!bridge||!vkCandidate(location.search,embedded))return;
  try{this.cloud=await VkPlatform.connect(bridge);}catch{return;}
  this.mode='vk';this.cloudKey=KEY+'_vk_'+this.cloud.userId;
  let cache:Cached|null=null;
  try{this.expectedLocal=localStorage.getItem(this.cloudKey);cache=parseCache(this.expectedLocal);}catch{this.writable=false;this.blocked=true;}
  try{
   const remote=await this.cloud.read(),decision=chooseCloud(cache,remote);
   this.initial=decision.campaign;this.cache={raw:decision.raw,base:decision.base};
   this.blocked=this.blocked||decision.blocked;
   this.label=this.blocked?'Конфликт сохранений VK: облачная запись остановлена':'VK подключён';
  }catch{
   this.initial=cache?decode(cache.raw)!:fresh();this.cache=cache??{raw:JSON.stringify(this.initial),base:null};
   this.blocked=true;this.label='VK Storage недоступен: локальная копия, облачная запись остановлена';
  }
 }
 load():Campaign{
  if(this.mode==='guest')return fresh();
  if(this.mode==='vk')return this.initial??fresh();
  try{const raw=localStorage.getItem(KEY);this.expectedLocal=raw;const result=decode(raw);if(result)return result;this.writable=false;return fresh();}catch{this.writable=false;return fresh();}
 }
 private localMatches():boolean{
  try{return localStorage.getItem(this.mode==='vk'?this.cloudKey:KEY)===this.expectedLocal;}catch{return false;}
 }
 private stopLocal():false{
  this.writable=false;this.blocked=true;this.localConflict=true;
  this.label='Локальное сохранение изменилось или недоступно: перезагрузите игру';
  return false;
 }
 private writeLocal(key:string,raw:string):boolean{
  if(!this.writable||!this.localMatches())return this.stopLocal();
  try{localStorage.setItem(key,raw);this.expectedLocal=raw;return true;}catch{return this.stopLocal();}
 }
 private persistCache():boolean{
  if(!this.writable||!this.cache)return false;
  return this.writeLocal(this.cloudKey,JSON.stringify(this.cache));
 }
 save(c:Campaign):boolean{
  if(!this.writable||this.mode==='guest')return false;
  if(this.mode==='vk'){
   if(!this.cache)return false;
   this.cache={...this.cache,raw:JSON.stringify(c)};
   const ok=this.persistCache();
   if(ok&&!this.blocked){this.label='VK: сохранение ожидает синхронизации';this.enqueue();}
   return ok;
  }
  return this.writeLocal(KEY,JSON.stringify(c));
 }
 rewardPlatform():VkPlatform|undefined{return this.mode==='vk'&&this.writable&&!this.blocked&&this.localMatches()?this.cloud:undefined;}
 message(ok:boolean):string{if(this.localConflict)return 'Сохранение изменилось или недоступно. Перезагрузите игру; текущие изменения не записываются.';return this.mode==='standalone'?(ok?'Прогресс сохранён на устройстве':'Сохранение недоступно: прогресс только до закрытия страницы'):this.label+(!ok?' · локальная запись недоступна':'');}
 onChange(cb:()=>void){this.changed=cb;}
 private enqueue(){
  if(this.timer!==undefined||this.busy||this.blocked)return;
  this.timer=setTimeout(()=>{this.timer=undefined;void this.flush();},800);
 }
 private async flush(){
  if(this.busy||this.blocked||!this.cloud||!this.cache||this.cache.raw===this.cache.base)return;
  if(!this.localMatches()){this.stopLocal();this.changed?.();return;}
  this.busy=true;const snapshot=this.cache;
  try{
   // Preflight comparison: never intentionally overwrite a divergent remote snapshot.
   // VK Storage does not provide an atomic compare-and-swap; concurrent writes remain a limitation.
   const remote=await this.cloud.read();
   if(!this.localMatches()||!this.writable){this.stopLocal();return;}
   if(remote!==snapshot.base&&remote!==snapshot.raw){this.blocked=true;this.label='Конфликт сохранений VK: облачная запись остановлена';return;}
   if(remote!==snapshot.raw)await this.cloud.write(snapshot.raw);
   this.cache={...this.cache,base:snapshot.raw};
   if(!this.persistCache())return;
   this.label=this.cache.raw===this.cache.base?'Прогресс сохранён в VK':'VK: сохранение ожидает синхронизации';
  }catch{this.blocked=true;this.label='Ошибка синхронизации VK: локальная копия сохранена';}
  finally{this.busy=false;this.changed?.();if(!this.blocked&&this.cache.raw!==this.cache.base)this.enqueue();}
 }
}
let activeStore:CampaignStore|undefined;
export async function prepareCampaignStore(){activeStore=new CampaignStore();await activeStore.prepare();}
export function campaignStore():CampaignStore{return activeStore??new CampaignStore();}
