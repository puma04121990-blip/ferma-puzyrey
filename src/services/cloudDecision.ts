import {decode,fresh} from '../meta/campaign.ts';
import type {Campaign} from '../meta/campaign.ts';
export type Cached=Readonly<{raw:string;base:string|null}>;
export type Decision=Readonly<{campaign:Campaign;raw:string;base:string|null;blocked:boolean}>;
export function parseCache(text:string|null):Cached|null{
 if(text===null)return null;
 const x=JSON.parse(text);
 if(!x||typeof x.raw!=='string'||!decode(x.raw)||!(x.base===null||typeof x.base==='string'&&decode(x.base)))throw Error('Malformed local VK cache');
 return {raw:x.raw,base:x.base};
}
// A cached base records the exact last acknowledged cloud snapshot, not merely a revision.
export function chooseCloud(cache:Cached|null,remote:string|null):Decision{
 // An absent remote after a previously acknowledged save is ambiguous:
 // storage reset, unavailable entry or deletion. Never erase the valid cache.
 if(cache&&remote===null&&cache.base!==null)return {campaign:decode(cache.raw)!,raw:cache.raw,base:cache.base,blocked:true};
 const remoteCampaign=remote===null?fresh():decode(remote);
 if(!remoteCampaign){
  const c=cache?decode(cache.raw)!:fresh();return {campaign:c,raw:cache?.raw??JSON.stringify(c),base:cache?.base??null,blocked:true};
 }
 if(!cache||cache.raw===cache.base||cache.raw===remote){
  const raw=remote??JSON.stringify(remoteCampaign);
  return {campaign:remoteCampaign,raw,base:remote,blocked:false};
 }
 if(remote===cache.base)return {campaign:decode(cache.raw)!,raw:cache.raw,base:remote,blocked:false};
 return {campaign:decode(cache.raw)!,raw:cache.raw,base:cache.base,blocked:true};
}
