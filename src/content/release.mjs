import {chapterEnds,chapterLabels,crops,allCrops,expansions,ownsExpansion,unlocked} from '../model/profile.mjs';
const pins=[[34,86],[23,79],[41,72],[69,69],[82,63],[61,58],[38,54],[33,48],[58,42],[74,37]];
const cornPins=[[38,86],[23,79],[10,72],[22,65],[46,61],[78,57],[68,50],[30,45],[55,36],[79,28]];
export const districtRegion=['village','corn','orchard','old','snow'];
const orchardPins=[[30,86],[31,80],[46,73],[77,65],[81,58],[67,53],[42,49],[28,44],[45,39],[70,33]];
const oldPins=[[32,88],[37,83],[57,76],[75,68],[64,62],[44,58],[25,53],[43,46],[67,41],[41,35]];
const snowPins=[[25,87],[18,82],[26,75],[50,69],[62,63],[58,57],[34,52],[21,47],[39,42],[61,37]];
const artPins=[pins,cornPins,orchardPins,oldPins,snowPins];
export const districtOf=num=>Math.floor((num-1)/10);
const chapterFor=district=>chapterEnds[(district+1)*10];
export function releasedChapters(levels){
 return Object.entries(chapterEnds).filter(([end])=>levels.some(l=>l.num===Number(end)))
  .map(([end,id])=>({end:Number(end),id,label:chapterLabels[id]}));
}
export function mapView(p,released,selected){
 const current=unlocked(p,released),given=Number(selected);
 const districts=[...new Set(released.map(k=>districtOf(k.num)))];
 const dist=districts.includes(given)&&selected!==undefined?given:districtOf(released[current]?.num??1);
 const items=released.flatMap((l,i)=>districtOf(l.num)!==dist?[]:[{
  level:l,index:i,pin:(artPins[dist]??pins)[(l.num-1)%10],locked:i>current,stars:p.best[l.id]??0
 }]);
 const caption=chapterLabels[chapterFor(dist)]+(items.length?' · '+items[0].level.num+'–'+items.at(-1).level.num:'');
 return {caption,district:dist,districts,items};
}
export function collectionView(p,released){
 const unlocked=(k)=>Object.hasOwn(p.collection,k);
 const common=Object.entries(crops).map(([id,c])=>({id,label:c.title,earned:unlocked(id)}));
 for(const [slot,e] of Object.entries(expansions))if(e.crop&&ownsExpansion(p,slot)&&released.some(l=>l.id===e.level)){
  common.push({id:e.crop,label:allCrops[e.crop].title,earned:unlocked(e.crop)});
 }
 const rare=releasedChapters(released).map(ch=>({...ch,earned:unlocked('chapter:'+ch.id)}));
 const all=[...common,...rare];return {common,rare,total:all.length,earned:all.filter(x=>x.earned).length};
}
export function terminalCaption(num,released){
 return num===50?'Все главы пройдены.':num===5?'Первые пять уровней пройдены.':
   num===released.at(-1)?.num?'Все доступные уровни пройдены.':'';
}
