import {allCrops,growthStage} from '../model/profile.mjs';
import {asset} from './asset.mjs';

export const growthLabel={empty:'Посадить',sprout:'Ростки',leaves:'Растёт',ripening:'Созревает',ripe:'Готово к сбору'};
const sprite=(type,stage)=>asset('grow-'+type+'-'+stage+'.webp');
export function gardenArt(plant,now,cls=''){
 if(!plant)return '';
 const phase=growthStage(plant,now);
 return '<span class="garden-art '+cls+'" data-growth-art data-growth="'+phase+'" aria-hidden="true">'+
   [1,2,3].map(n=>'<span class="plant-root plant-root-'+n+'"><img src="'+sprite(plant.type,phase)+'" alt=""></span>').join('')+'</span>';
}
export function gardenPreview(plant,now){
 return '<div class="plot-preview"><img class="plot-preview-bed" src="'+asset('farm-plot-preview.webp')+'" alt="">'+gardenArt(plant,now)+'</div>';
}
export function growthProgress(plant,now=Date.now()){
 if(!plant)return 0;
 const start=plant.plantedAt??plant.readyAt-allCrops[plant.type].minutes*60000;
 return Math.min(1,Math.max(0,(now-start)/Math.max(1,plant.readyAt-start)));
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
   if(el.hasAttribute('data-growth-art')){
    const next=sprite(p.type,phase);
    for(const frame of el.querySelectorAll('img'))frame.src=next;
   }
   const note=el.querySelector('[data-plot-stage]')??(el.closest('.plot-preview')?el.closest('.sheet,.harvest-slot')?.querySelector('[data-plot-stage]'):el.closest('.harvest-overview')?.querySelector('[data-plot-stage]'));
   if(note){
    note.textContent=growthLabel[phase];
    el.querySelector('button')?.setAttribute('aria-label',allCrops[p.type].title+' · '+growthLabel[phase]);
   }
  }
  const progress=el.closest('.harvest-slot')?.querySelector('[data-harvest-progress]');
  if(progress)progress.value=Math.round(growthProgress(p,now)*100);
  const clock=el.querySelector('[data-plot-time]');
  if(clock){const value=phase==='ripe'?allCrops[p.type].title:timeCaption(p,now);if(clock.textContent!==value)clock.textContent=value;}
 }
}
