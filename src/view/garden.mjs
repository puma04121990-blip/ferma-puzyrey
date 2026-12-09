import {allCrops,growthStage} from '../model/profile.mjs';
import {readFruit} from './board.mjs';

export const growthLabel={empty:'Посадить',sprout:'Ростки',leaves:'Растёт',ripening:'Созревает',ripe:'Готово к сбору'};
const positions=[[40,49,.86],[82,41,.92],[122,53,1.05]];
function foliage(plant){
 const fruit=readFruit(plant.type), big=plant.type==='pumpkin', size=big?29:22;
 return '<svg class="plot-art" viewBox="0 0 164 82" aria-hidden="true">'+positions.map(([x,y,k],i)=>
  '<g transform="translate('+x+' '+y+') scale('+k+')">'+
  '<ellipse cx="0" cy="8" rx="22" ry="5" fill="#301809" opacity=".27"/>'+
  '<g class="plot-leaves"><path d="M1 7Q-2-2 0-28M0-10l-12-9m12 4 12-10" fill="none" stroke="#387222" stroke-width="3" stroke-linecap="round"/>'+
  '<path d="M0-14c-11 0-23-6-21-19 13 0 21 6 21 19Zm0-3c3-14 12-20 23-19-2 12-10 19-23 19Zm1-3c-7-10-6-18 1-25 8 7 9 18-1 25Z" fill="'+(i===1?'#639d33':'#5b9630')+'" stroke="#2d661f" stroke-width="1.5" stroke-linejoin="round"/>'+
  '<path d="m-17-30 14 12m22-15L4-20M2-41v17" fill="none" stroke="#a2c955" stroke-width="1.5" stroke-linecap="round"/></g>'+
  '<g class="plot-fruit"><image href="'+fruit+'" x="'+(big?-21:-16)+'" y="'+(big?-14:-20)+'" width="'+size+'" height="'+size+'"/>'+
  (big?'':'<image href="'+fruit+'" x="2" y="-25" width="18" height="18"/>')+'</g></g>').join('')+'</svg>';
}
export function gardenArt(plant,now,cls=''){
 const level=growthStage(plant,now);
 return plant?'<span class="garden-art '+cls+'" data-growth-art data-growth="'+level+'">'+foliage(plant)+'</span>':'';
}
const timeCaption=(plant,now)=>{
 const s=Math.ceil(Math.max(0,plant.readyAt-now)/1000);
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
};
export function farmPlot(plant,now){
 const phase=growthStage(plant,now),crop=plant&&allCrops[plant.type].title;
 return '<div class="farm-pin" data-growth="'+phase+'"><button class="farm-plot-surface" data-do="plot" aria-label="'+
  (crop?crop+' · '+growthLabel[phase]:'Пустая грядка · посадить')+'">'+gardenArt(plant,now)+
  '<span class="plot-chip"><strong data-plot-stage>'+growthLabel[phase]+'</strong>'+
  (plant?'<small data-plot-time>'+ (phase==='ripe'?crop:timeCaption(plant,now))+'</small>':'')+'</span></button></div>';
}
export function refreshGarden(root,pick,now){
 for(const el of root.querySelectorAll('[data-growth-art], .farm-pin')){
  const p=pick(el.closest('[data-slot]')?.dataset.slot||'');
  if(!p)continue;
  const phase=growthStage(p,now);
  if(el.dataset.growth!==phase){
   el.dataset.growth=phase;
   const note=el.querySelector('[data-plot-stage]')??(el.closest('.plot-preview')?el.closest('.sheet')?.querySelector('[data-plot-stage]'):null);
   if(note){
    note.textContent=growthLabel[phase];
    el.querySelector('button')?.setAttribute('aria-label',allCrops[p.type].title+' · '+growthLabel[phase]);
   }
  }
  const clock=el.querySelector('[data-plot-time]');
  if(clock){const value=phase==='ripe'?allCrops[p.type].title:timeCaption(p,now);if(clock.textContent!==value)clock.textContent=value;}
 }
}
