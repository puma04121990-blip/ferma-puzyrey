import {decode,fresh} from '../meta/campaign.ts';
import type {Campaign} from '../meta/campaign.ts';
const KEY='bubblefarm_v2_campaign';
export class CampaignStore{
 private writable=true;
 load():Campaign{
  try{const raw=localStorage.getItem(KEY);const result=decode(raw);if(result)return result;
   // Do not silently overwrite malformed or newer data.
   this.writable=false;return fresh();
  }catch{this.writable=false;return fresh();}
 }
 save(c:Campaign):boolean{
  if(!this.writable)return false;
  try{localStorage.setItem(KEY,JSON.stringify(c));return true;}catch{return false;}
 }
}
