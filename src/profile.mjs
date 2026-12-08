export const STORE='babyl-farms-remake-1';
export function profile(raw,ids){
  const fresh={version:1,tutorialDone:false,bestByLevel:{},settings:{music:true,sound:true}};
  if(!raw||raw.version!==1)return fresh;
  fresh.tutorialDone=raw.tutorialDone===true;
  for(const name of ['sound','music'])if(typeof raw.settings?.[name]==='boolean')fresh.settings[name]=raw.settings[name];
  for(const id of ids){const n=raw.bestByLevel?.[id];if(!Number.isInteger(n)||n<1||n>3)break;fresh.bestByLevel[id]=n;}
  return fresh;
}
export function unlocked(p,levels){let i=0;while(i<levels.length&&p.bestByLevel[levels[i].id])i++;return i;}
export function record(p,id,n){if(Number.isInteger(n)&&n>=1&&n<=3)p.bestByLevel[id]=Math.max(n,p.bestByLevel[id]??0);}
