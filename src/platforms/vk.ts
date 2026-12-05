export const APP_ID=54692985;
export const CLOUD_KEY='bf_v2_campaign';
export const CLOUD_LIMIT=4000;
export type Bridge={send(method:string,params?:Record<string,unknown>):Promise<unknown>;isEmbedded():boolean};
export function deadline<T>(task:()=>Promise<T>,ms=3000):Promise<T>{
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('VK timeout')),ms);
  Promise.resolve().then(task).then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});
 });
}
const record=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'?v as Record<string,unknown>:{};
export function vkCandidate(search:string,embedded:boolean):boolean{
 const p=new URLSearchParams(search);return embedded&&p.get('vk_app_id')===String(APP_ID)&&p.has('vk_platform');
}
export type RewardAdResult='rewarded'|'unavailable'|'cancelled'|'error';
export class VkPlatform{
 private adBusy=false;
 private bridge:Bridge;
 readonly userId:number;
 constructor(bridge:Bridge,userId:number){this.bridge=bridge;this.userId=userId;}
 static async connect(bridge:Bridge,ms=3000):Promise<VkPlatform>{
  const init=record(await deadline(()=>bridge.send('VKWebAppInit'),ms));
  if(init.result!==true)throw Error('VK init refused');
  const launch=record(await deadline(()=>bridge.send('VKWebAppGetLaunchParams'),ms));
  const app=Number(launch.vk_app_id),user=Number(launch.vk_user_id);
  if(app!==APP_ID||!Number.isSafeInteger(user)||user<=0)throw Error('VK identity unavailable');
  return new VkPlatform(bridge,user);
 }
 async showRewarded(checkMs=3000,showMs=90000):Promise<RewardAdResult>{
  if(this.adBusy)return 'unavailable';
  this.adBusy=true;
  let showing=false;
  try{
   const check=record(await deadline(()=>this.bridge.send('VKWebAppCheckNativeAds',{ad_format:'reward'}),checkMs));
   if(check.result!==true)return 'unavailable';
   showing=true;
   // A timed-out native show may still be open. Do not start a second show until
   // the original SDK promise settles; late success cannot award a timed-out request.
   const pending=Promise.resolve().then(()=>this.bridge.send('VKWebAppShowNativeAds',{ad_format:'reward'}));
   void pending.then(()=>{this.adBusy=false;},()=>{this.adBusy=false;});
   const result=record(await deadline(()=>pending,showMs));
   return result.result===true?'rewarded':'cancelled';
  }catch{return 'error';}
  finally{if(!showing)this.adBusy=false;}
 }
 async read():Promise<string|null>{
  const data=record(await deadline(()=>this.bridge.send('VKWebAppStorageGet',{keys:[CLOUD_KEY]})));
  if(!Array.isArray(data.keys))throw Error('Malformed VK storage response');
  const found=data.keys.map(record).find(x=>x.key===CLOUD_KEY);
  if(!found)return null;
  if(typeof found.value!=='string')throw Error('Malformed VK storage value');
  return found.value||null;
 }
 async write(raw:string):Promise<void>{
  if(new TextEncoder().encode(raw).length>CLOUD_LIMIT)throw Error('VK save exceeds local safety limit');
  const result=record(await deadline(()=>this.bridge.send('VKWebAppStorageSet',{key:CLOUD_KEY,value:raw})));
  if(result.result!==true)throw Error('VK storage write refused');
 }
}
export function browserBridge():Bridge|undefined{return (window as Window&{vkBridge?:Bridge}).vkBridge;}
