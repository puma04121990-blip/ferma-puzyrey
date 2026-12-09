import {asset} from './asset.mjs';
export const atlasLayer=(name,cls='atlas-art')=>'<img class="'+cls+'" src="'+asset(name+'.webp')+'" alt="" aria-hidden="true">';
const reward=(type,n,t)=>'<div class="reward-medal"><i class="'+type+'" aria-hidden="true"></i><strong>+'+n+'</strong><span>'+t+'</span></div>';
export const rewardPair=(coins,seeds,label='Награда')=>'<div class="reward-tray" role="group" aria-label="'+label+': +'+coins+' монет, +'+seeds+' семян"><b>'+label+'</b><div class="reward-medals">'+reward('coin',coins,'Монеты')+reward('seed',seeds,'Семена')+'</div></div>';
export const goalSeal=(label,status='done')=>'<div class="goal-seal '+status+'"><span aria-hidden="true">'+(status==='done'?'✓':'!')+'</span><label>'+label+'</label></div>';
export const upgradeIllustration=()=>'<div class="bed-transition" aria-label="Переход от первой грядки к улучшенной"><figure>'+atlasLayer('bed-tomato')+'<figcaption>Ур. 1 · томат</figcaption></figure><span aria-hidden="true">➜</span><figure>'+atlasLayer('bed-upgraded')+'<figcaption>Ур. 2 · тыква</figcaption></figure></div>';
export function cropStage(c,stage,preview,timer,cta){
 const ready=c?.ready;
 return '<section class="crop-stage harvest-feature paper" aria-label="'+(c?c.title:'Пустая грядка')+'"'+(ready?' data-ripe="true"':'')+'>'+
  '<header><span class="harvest-kicker">'+(c?c.fieldName:'Моя ферма')+'</span><h2>'+ (c?(ready?'Урожай готов':'Урожай растёт'):'Пока ничего не посажено')+'</h2></header>'+
  '<div class="harvest-scene-wrap">'+preview+(c?'<p class="harvest-phase"><b data-plot-stage>'+stage+'</b></p>':'')+'</div>'+
  '<div class="harvest-details">'+(c?'<h3>'+c.title+'</h3>'+
   (ready?'<p class="harvest-reward"><i class="coin" aria-hidden="true"></i> +'+c.reward+' монет за сбор</p>':
    '<p class="harvest-countdown">До сбора <b>'+timer+'</b></p><progress aria-label="Поспевание урожая" data-harvest-progress value="'+c.percent+'" max="100"></progress>'):
   '<p>Посади семена на ферме. Здесь будет виден рост урожая и время до сбора.</p>')+
  cta+'</div></section>';
}
export function helpDiagram(page, images){
 const img=(n,i)=>'<img src="'+asset(n+(n==='rainbow'||n==='bomb'||n==='fire'||n==='crate'||n==='chick'?'.svg':'.webp'))+'" alt="" style="--pos:'+i+'" loading="eager">';
 const symbol=['aim','three','drop','ice','chick','boost'][page];
 const extra=page===0?'<svg class="help-trace" viewBox="0 0 310 117" preserveAspectRatio="none"><path d="M75 110 194 74 164 28" fill="none" stroke="#fff9ba" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 9"/><circle cx="164" cy="27" r="13" fill="none" stroke="#ffe165" stroke-width="2"/></svg><img class="help-launch" src="'+asset('cannon-base.webp')+'" alt="">':
  page===2||page===4?'<span class="help-fall">↓</span>':page===3?'<span class="help-frost">✧</span>':'';
 return '<div class="help-diagram help-'+symbol+'" aria-hidden="true" style="--land:url('+asset('battle-lite.webp')+')">'+
  '<div class="help-piece-row">'+images.map(img).join('')+'</div>'+extra+'</div>';
}

export function chapterChest(){
 return '<svg class="chapter-chest" viewBox="0 0 124 90" aria-hidden="true">'+
 '<ellipse cx="62" cy="82" rx="50" ry="5" fill="#61341e" opacity=".22"/>'+
 '<path d="M17 43L27 17h71l10 26" fill="#ad5924" stroke="#67320f" stroke-width="4" stroke-linejoin="round"/>'+
 '<path d="M27 17h71l6 10H22z" fill="#ffd176"/>'+
 '<path d="M18 45h90l-6 34H24z" fill="#995021" stroke="#67320f" stroke-width="4" stroke-linejoin="round"/>'+
 '<path d="M22 51h82m-80 20h78M31 49l3 28m59-28-3 28" fill="none" stroke="#e9a43c" stroke-width="6"/>'+
 '<rect x="53" y="46" width="18" height="19" rx="4" fill="#ffe279" stroke="#833f19" stroke-width="3"/>'+
 '<circle cx="62" cy="54" r="2.4" fill="#713412"/><path d="M52 39l7-10 7 11 8-7 10 8M38 40l5-8 7 7" fill="#ffe780" stroke="#bc731f" stroke-width="3"/>'+
 '<path d="M14 18v12m-6-6h12m87-12v14m-7-7h14M63 1v12m-6-6h12" stroke="#ffc443" stroke-width="4" stroke-linecap="round"/></svg>';
}
export const victorySprinkles=()=>'<span class="win-sprinkles" aria-hidden="true">'+
 Array.from({length:9},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</span>';
