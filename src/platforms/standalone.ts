export type AdResult = 'unavailable' | 'cancelled' | 'rewarded';
export interface PlatformAdapter {
  init():Promise<void>;
  load():Promise<string|null>;
  save(value:string):Promise<boolean>;
  showRewarded():Promise<AdResult>;
}
export class StandaloneAdapter implements PlatformAdapter {
  private readonly key='bubblefarm_v2_preview';
  async init():Promise<void>{}
  async load():Promise<string|null>{try{return localStorage.getItem(this.key);}catch{return null;}}
  async save(value:string):Promise<boolean>{try{localStorage.setItem(this.key,value);return true;}catch{return false;}}
  async showRewarded():Promise<AdResult>{return 'unavailable';}
}
