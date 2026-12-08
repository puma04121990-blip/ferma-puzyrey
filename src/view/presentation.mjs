import {asset} from './asset.mjs';
export const atlasLayer=(name,cls='atlas-art')=>'<img class="'+cls+'" src="'+asset(name+'.webp')+'" alt="" aria-hidden="true">';
const reward=(type,n,t)=>'<div class="reward-medal"><i class="'+type+'" aria-hidden="true"></i><strong>+'+n+'</strong><span>'+t+'</span></div>';
export const rewardPair=(coins,seeds,label='Награда')=>'<div class="reward-tray" role="group" aria-label="'+label+': +'+coins+' монет, +'+seeds+' семян"><b>'+label+'</b><div class="reward-medals">'+reward('coin',coins,'Монеты')+reward('seed',seeds,'Семена')+'</div></div>';
export const goalSeal=(label,status='done')=>'<div class="goal-seal '+status+'"><span aria-hidden="true">'+(status==='done'?'✓':'!')+'</span><label>'+label+'</label></div>';
export const upgradeIllustration=()=>'<div class="bed-transition" aria-label="Переход от первой грядки к улучшенной"><figure>'+atlasLayer('bed-tomato')+'<figcaption>Ур. 1 · томат</figcaption></figure><span aria-hidden="true">➜</span><figure>'+atlasLayer('bed-upgraded')+'<figcaption>Ур. 2 · тыква</figcaption></figure></div>';
export const cropStage=(p,ready,timer,cta)=>'<section class="crop-stage wood" aria-label="Урожай">'+
 atlasLayer('harvest-crew','crop-crew')+'<div class="harvest-pedestal">'+
 '<h2 class="'+(ready?'crop-ribbon':'crop-title')+'">'+(ready?'Урожай готов':'Урожай растёт')+'</h2>'+
 '<dl><div><dt>Культура</dt><dd>'+p.title+'</dd></div><div><dt>'+(ready?'Награда':'Созреет через')+'</dt><dd>'+(ready?'+'+p.reward+' монет':timer)+'</dd></div></dl>'+
 cta+'</div></section>';
export function helpDiagram(page, images){
 const img=(n,i)=>'<img src="'+asset(n+(n==='rainbow'||n==='bomb'||n==='fire'||n==='crate'||n==='chick'?'.svg':'.webp'))+'" alt="" style="--pos:'+i+'" loading="eager">';
 const symbol=['aim','three','drop','ice','chick','boost'][page];
 const extra=page===0?'<svg class="help-trace" viewBox="0 0 310 117" preserveAspectRatio="none"><path d="M75 110 194 74 164 28" fill="none" stroke="#fff9ba" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 9"/><circle cx="164" cy="27" r="13" fill="none" stroke="#ffe165" stroke-width="2"/></svg><img class="help-launch" src="'+asset('cannon-base.webp')+'" alt="">':
  page===2||page===4?'<span class="help-fall">↓</span>':page===3?'<span class="help-frost">✧</span>':'';
 return '<div class="help-diagram help-'+symbol+'" aria-hidden="true" style="--land:url('+asset('battle-lite.webp')+')">'+
  '<div class="help-piece-row">'+images.map(img).join('')+'</div>'+extra+'</div>';
}
