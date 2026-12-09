import {asset} from './asset.mjs';
import {decor,ownsExpansion} from '../model/profile.mjs';

export const decorSlots={front:'Главная площадка',yard:'Старый двор'};
const descriptions={
 daisies:'Деревянная кадка с ромашками. Цветы качаются на ветру.',
 lantern:'Садовый фонарь с тёплым светом.'
};
export const decorDescription=k=>descriptions[k]??'';
export const decorImage=(k,cls='',off=false)=>Object.hasOwn(decor,k)?'<img class="decor-art '+cls+'" src="'+asset('decor-'+k+(k==='lantern'&&off?'-off':'')+'.svg')+'" alt="" draggable="false">':'';
export const decorWhere=(p,k)=>p.equipped===k?'На главной площадке':p.yardDecor===k?'В старом дворе':'В запасе';
export const slotItem=(p,slot)=>slot==='yard'?p.yardDecor:p.equipped;
export function courtyard(p,lightOff=false){
 return (p.owned.length||p.equipped||ownsExpansion(p,'yard')?['front']:[]).concat(ownsExpansion(p,'yard')?['yard']:[]).map(slot=>{
  const key=slotItem(p,slot);
  return '<button class="farm-decoration '+(slot==='yard'?'back':'front')+'" type="button" data-do="decor-slot:'+slot+'" data-decor="'+(key??'empty')+'" data-dim="'+(key==='lantern'&&lightOff)+'" aria-label="'+
   decorSlots[slot]+': '+(key?decor[key].title+' · управлять декором':'выбрать декор')+'">'+
   (key?decorImage(key,'',lightOff)+'<span class="decor-place-mark" aria-hidden="true">✦</span>':'<span class="decor-slot-empty" aria-hidden="true">＋</span>')+'</button>';
 }).join('');
}
export function decorPicker(p,slot,btn,lightOff=false){
 const key=slotItem(p,slot), other=slotItem(p,slot==='yard'?'front':'yard');
 const choices=Object.entries(decor).filter(([id])=>p.owned.includes(id)&&id!==key).map(([id,item])=>
  '<div class="decor-option">'+decorImage(id)+'<div><b>'+item.title+'</b><small>'+decorWhere(p,id)+'</small></div>'+
  btn('decor-place:'+slot+':'+id,id===other?'Перенести':'Поставить','green')+'</div>').join('');
 return '<div class="decor-focus">'+(key?decorImage(key,'',lightOff)+'<div><b>'+decor[key].title+'</b><p>'+(key==='lantern'&&lightOff?'Сейчас погашен.':decorDescription(key))+'</p></div>':
  '<div><b>Место свободно</b><p>Здесь появится выбранное украшение.</p></div>')+'</div>'+
  (choices?'<section class="decor-choices" aria-label="Доступный декор">'+choices+'</section>':'')+
  '<div class="decor-actions">'+(key==='lantern'?btn('decor-light:'+slot,lightOff?'Зажечь':'Погасить','green'):'')+(key?btn('decor-place:'+slot+':remove','Снять','wood'):'')+
  btn('shop:decor','В магазин',key||choices?'wood':'green')+'</div>'+btn('close','Закрыть','wood');
}

export function farmDecorPanel(p,btn,lightOff=false){
 return '<div class="decor-choices" aria-label="Площадки декора">'+Object.entries(decorSlots).map(([slot,title])=>{
  const key=slotItem(p,slot), locked=slot==='yard'&&!ownsExpansion(p,'yard');
  return '<div class="decor-option">'+(key?decorImage(key,'',lightOff):'<span class="yard-badge" aria-hidden="true">✦</span>')+
   '<div><b>'+title+'</b><small>'+(locked?'Вторая площадка после открытия двора':key?decor[key].title:'Свободно')+'</small></div>'+
   (locked?'':btn('decor-slot:'+slot,key?'Управлять':'Поставить','green'))+'</div>';
 }).join('')+'</div><div class="decor-actions">'+btn('shop:decor','В магазин','green')+btn('close','Закрыть','wood')+'</div>';
}
