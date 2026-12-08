import {aimAt,maxAngle} from './engine/aim.mjs';
import {launch} from './engine/grid.mjs';
import {create,predict,resolve,swap,rating} from './engine/round.mjs';
import {tutorial,first,titles} from './content/first.mjs';
import {createBoard,readFruit,flying,img} from './view/board.mjs';
const main=document.querySelector('#farm'),view=document.querySelector('#view'),dialog=document.querySelector('#dialog'),background=document.querySelector('.backdrop');
const selector=s=>document.querySelector(s), prefix='babyl-atlas-2026-v1';
const skin={};function loadScene(k){if(skin[k])return;const i=new Image();i.src='assets/'+k+'.webp';skin[k]=i.decode().then(()=>background.classList.add(k),()=>delete skin[k]);}
loadScene('menu');
const saved=()=>{try{return JSON.parse(localStorage.getItem(prefix))??{}}catch{return {}}};
const checked=saved();
const profile={lesson:['done','skip'].includes(checked.lesson)?checked.lesson:null,best:[1,2,3].includes(checked.best)?checked.best:0,
 music:typeof checked.music==='boolean'?checked.music:true,sound:typeof checked.sound==='boolean'?checked.sound:true,reduce:checked.reduce===true};
const persist=()=>{try{localStorage.setItem(prefix,JSON.stringify(profile));return true;}catch{return false;}};
let scene='menu',state=null,phase='',oldPhase='',board=null,canvas=null,angle=0,aim=null,pointer=null,flight=null,flare=[],frame=0,last=0,observer,focusFrom,opened=null,showLesson=false,statusText='',audio;
const shapes={
 play:'M7 4v16l13-8z',left:'M12 5l-7 7 7 7m-6-7h14',home:'m3 11 9-7 9 7M6 10v10h12V10m-8 10v-6h4v6',
 pause:'M8 5v14m8-14v14',repeat:'M20 5v6h-6m6 0a8 8 0 1 0 0 6',swap:'M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4',
 book:'M12 6c-3-3-6-2-9-1v13c3-1 6-2 9 1 3-3 6-2 9-1V5c-3-1-6-2-9 1v13',
 gear:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12m0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4'
};
const icon=n=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[n]+'" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const btn=(a,t,c='wood')=>'<button class="'+c+'" data-do="'+a+'">'+t+'</button>';
const round=(a,n,t)=>'<button class="wood round" aria-label="'+t+'" data-do="'+a+'">'+icon(n)+'</button>';
const logo='<img class="logo" src="assets/logo.webp" alt="Ферма Пузырей">';
const hero='<img class="hero" src="assets/cow-basket.webp" alt="">';
const wallet=()=>'<div class="wallet"><span class="resource" aria-label="Монеты: '+(profile.best?100:0)+'"><i class="coin"></i>'+(profile.best?100:0)+'</span><span class="resource" aria-label="Семена: '+(profile.best?2:0)+'"><i class="seed"></i>'+(profile.best?2:0)+'</span></div>';
const stars=n=>'<div class="stars" aria-label="'+n+' из 3 звёзд">'+[0,1,2].map(i=>'<svg aria-hidden="true" viewBox="0 0 48 48"><path d="M24 3q2 0 3 3l5 10 11 2q4 1 1 5l-8 8 1 11q0 4-4 2l-9-5-9 5q-4 2-4-2l1-11-8-8q-3-4 1-5l11-2 5-10q1-3 3-3z" fill="'+(i<n?'#ffc943':'#dbc6a0')+'" stroke="'+(i<n?'#ae651c':'#a98151')+'" stroke-width="2.3"/><path d="m23 9-4 11-10 2" fill="none" stroke="#fff1bc" stroke-width="2" stroke-linecap="round"/></svg>').join('')+'</div>';
const reduced=()=>profile.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
function note(freq,dur=.1,level=.07){
 if(!profile.sound||!audio||audio.state!=='running')return;
 const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+dur);o.onended=()=>{o.disconnect();g.disconnect()};
}
function unlockAudio(){if(!audio&&window.AudioContext)audio=new AudioContext();audio?.resume().catch(()=>{});}
main.addEventListener('pointerdown',unlockAudio,{once:true});main.addEventListener('keydown',unlockAudio,{once:true});
function show(html,key){
 cancelAnimationFrame(frame);frame=0;observer?.disconnect();state=null;board=null;canvas=null;pointer=null;flight=null;last=0;flare=[];hide();
 scene=key;main.dataset.scene=key;view.innerHTML='<section class="scene '+key+'">'+html+'</section>';
}
function menu(){
 show(wallet()+logo+hero+'<div class="menu-actions">'+btn('map',icon('play')+' Играть','green play')+
 (profile.lesson?btn('preview',icon('repeat')+' Продолжить'):'')+btn('help',icon('book')+' Как играть','blue')+
 btn('settings',icon('gear')+' Настройки')+'</div>','menu');
}
function map(){
 show('<header class="header">'+round('menu','left','Назад')+'<h1 class="wood">Карта мира</h1><span></span></header>'+
 '<button class="green map-node" data-do="preview" aria-label="Уровень 1: Первый урожай">1</button>'+
 '<div class="paper map-caption"><strong>Деревенский старт</strong>'+ (profile.best?'Рекорд: '+profile.best+' из 3 звёзд':'Начни здесь: фермер ждёт у амбара.')+'</div>','map');
}
function modal(mark,kind){
 if(dialog.hidden)focusFrom=document.activeElement;
 opened=kind;dialog.innerHTML='<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="modal-heading">'+mark+'</section>';
 dialog.hidden=false;view.inert=true;dialog.querySelector('button')?.focus({preventScroll:true});
}
function hide(restore=false){view.inert=false;dialog.hidden=true;dialog.innerHTML='';opened=null;if(restore&&focusFrom?.isConnected)focusFrom.focus({preventScroll:true});}
const title=t=>'<h2 id="modal-heading" class="wood">'+t+'</h2>';
function preview(){
 if(scene==='menu')map();
 modal(title('Уровень 1 · Первый урожай')+'<p>Очисти поле от томатов и тыкв за 6 выстрелов.</p><p class="small">'+
  (profile.best?'Рекорд: '+profile.best+' из 3 звёзд':'За первую победу: 100 монет и 2 семени.')+'</p>'+
  btn('go','Играть','green')+btn('close','К карте'),'preview');
}
function tutorialChoice(){
 modal(title('Собери три одинаковых')+'<p>Наведи томат на пару. Отпусти палец, когда увидишь кольцо посадки.</p>'+btn('learn','Попробовать','green')+btn('skip','Пропустить'),'tutorial-choice');
}
function help(){
 modal(title('Как играть')+'<p>Соедини три одинаковых плода. После совпадения части без опоры падают. Обмен не тратит выстрел.</p><p class="small">Клавиатура: стрелки, пробел и Esc.</p>'+btn('practice','Повторить урок','green')+btn('close','Закрыть'),'help');
}
function settings(){
 modal(title('Настройки')+'<button class="paper" data-do="toggle-sound" aria-pressed="'+profile.sound+'">Звуки: '+(profile.sound?'вкл.':'выкл.')+'</button>'+
 '<button class="paper" data-do="toggle-motion" aria-pressed="'+profile.reduce+'">Меньше движения: '+(profile.reduce?'да':'нет')+'</button>'+btn('close','Готово','green'),'settings');
}
function picture(type){return type?'<img src="'+readFruit(type)+'" alt="'+titles[type]+'">':'';}
function start(level){
 loadScene('battle');
 show('<header class="game-head">'+round('exit','home','На карту')+logo+'<div class="paper goal"><b>'+
  (level===tutorial?'Обучение':'Уровень 1')+'</b><span id="goal">Очистить поле</span></div>'+round('pause','pause','Пауза')+'</header>'+
 '<div class="field"><canvas tabindex="0" aria-label="Игровое поле: наведи, затем отпусти. Клавиатура: стрелки и пробел."></canvas>'+
 '<div class="paper cue" '+(level===tutorial?'':'hidden')+'>Собери 3 одинаковых томата</div></div>'+
 '<footer class="game-foot"><div class="wood moves">Выстрелы<strong id="moves"></strong></div>'+
 '<button class="paper swap" data-do="swap">'+icon('swap')+' Сменить</button><div class="paper status" aria-live="polite"></div></footer>','game');
 state=create(level);phase='ready';angle=0;aim=level===tutorial?predict(state,0):null;showLesson=level===tutorial;
 statusText=level===tutorial?'Наведи на пару':'Собери группы';canvas=selector('canvas');board=createBoard(canvas);board.fit();
 inputs();observer=new ResizeObserver(()=>{if(!board)return;board.fit();if(pointer!==null)release();paint();});observer.observe(canvas);
 for(const i of Object.values(img)){if(!i.complete)i.addEventListener('load',paint,{once:true});}
 update();paint();
}
function update(){
 if(!state)return;
 selector('#moves').textContent=state.level===tutorial?'∞':state.shots-(flight?1:0);
 selector('.cue').hidden=!showLesson;
 selector('#goal').textContent=state.outcome==='won'?'Цель выполнена':'Очистить поле';
 selector('.status').textContent=statusText;
 const b=selector('.swap');b.disabled=phase!=='ready';b.innerHTML=icon('swap')+' Сменить '+picture(state.queue[1]);b.setAttribute('aria-label','Сменить фрукт; следующий: '+(titles[state.queue[1]]??'—'));
}
function paint(){if(board&&state)board.draw(state,angle,['ready','aiming'].includes(phase)?aim:null,flight,flare);}
function lockAim(a){angle=a;aim=predict(state,a);paint();}
function release(){const id=pointer;pointer=null;if(canvas&&id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);if(phase==='aiming')phase='ready';aim=null;paint();}
function inputs(){
 canvas.addEventListener('pointerdown',e=>{if(phase!=='ready'||e.button!==0||pointer!==null)return;const xy=board.coords(e);if(xy[1]>launch.y+5)return;e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);phase='aiming';lockAim(aimAt(...xy));});
 canvas.addEventListener('pointermove',e=>{if(e.pointerId===pointer)lockAim(aimAt(...board.coords(e)));});
 canvas.addEventListener('pointerup',e=>{if(e.pointerId!==pointer)return;lockAim(aimAt(...board.coords(e)));const id=pointer;pointer=null;if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);fire();});
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(e.pointerId===pointer)release();});
 canvas.addEventListener('keydown',e=>{if(phase!=='ready'||!['ArrowLeft','ArrowRight','ArrowUp',' ','Enter'].includes(e.key))return;e.preventDefault();if(e.key===' '||e.key==='Enter'){if(!e.repeat)fire();}else lockAim(e.key==='ArrowUp'?0:Math.min(maxAngle,Math.max(-maxAngle,angle+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.025:.075))));});
}
window.addEventListener('orientationchange',()=>{if(pointer!==null)release();});
function fire(){
 if(!state||!['ready','aiming'].includes(phase))return;
 const plan=predict(state,angle);flight=flying(plan,reduced());phase='flying';aim=null;showLesson=false;statusText='В полёте';update();paint();note(230);last=0;frame=requestAnimationFrame(tick);
}
function tick(t){
 frame=0;if(!state||phase==='paused')return;
 const d=last?Math.min(34,t-last):16;last=t;
 if(flight){
  flight.elapsed+=d;
  if(flight.elapsed>=flight.duration){
   const log=resolve(state,flight.plan);flight=null;phase='resolving';
   if(log){const n=reduced()?55:360;
    flare=[...log.matched.map(q=>({...q,duration:reduced()?55:230,elapsed:0})),...log.fallen.map(q=>({...q,fall:true,duration:n,elapsed:0}))];
    if(flare.length)note(700,.18);
   }
   statusText=state.outcome==='won'?'Цель выполнена':'Следующий ход';update();
  }
 }
 flare=flare.filter(f=>(f.elapsed+=d)<f.duration);paint();
 if(flight||flare.length)frame=requestAnimationFrame(tick);
 else if(phase==='resolving'){
  if(state.level===tutorial&&!state.outcome&&state.turn){const oldLesson=state.level;start(oldLesson);return;}
  if(state.outcome)result();else{phase='ready';update();paint();}
 }
}
function result(){
 phase=state.outcome;
 const lesson=state.level===tutorial,won=phase==='won',bonus=!profile.best;
 if(!won){modal(title('Попробуй ещё!')+'<p>'+state.reason+'</p>'+btn('restart','Повторить','green')+btn('map','К карте'),'result');return;}
 if(lesson)profile.lesson='done';else profile.best=Math.max(profile.best,rating(state));
 const ok=persist();
 modal((lesson?'':'<img class="crest" src="assets/cheer.webp" alt="">')+title(lesson?'Отличный выстрел!':'Уровень пройден!')+(lesson?'<p>Три томата собраны.</p>':stars(rating(state))+'<p>'+(bonus?'+100 монет · +2 семени':'Повтор не даёт новых монет и семян')+'</p>')+
  (!ok?'<p role="alert">Не удалось сохранить.</p>'+btn('retry-save','Повторить запись','blue'):'')+
  btn(lesson?'first':'map',lesson?'В первый уровень':'К карте','green')+
  (!lesson?btn('restart',icon('repeat')+' Повторить'):''),
  'result');
 note(784,.24);
}
function pause(){
 if(!state||['won','lost','paused'].includes(phase))return;
 if(phase==='aiming')release();oldPhase=phase;phase='paused';cancelAnimationFrame(frame);frame=0;last=0;
 modal(title('Пауза')+btn('resume','Продолжить','green')+btn('restart-check','Начать заново','blue')+btn('exit','К карте'),'paused');
}
function resume(){hide(true);phase=oldPhase||'ready';update();paint();if(flight||flare.length){last=0;frame=requestAnimationFrame(tick);}}
function confirm(end){
 if(phase!=='paused'){pause();}
 modal(title(end?'Выйти на карту?':'Начать заново?')+'<p>Текущая попытка закончится.</p>'+btn('resume','Остаться','green')+
 btn(end?'map':'restart',end?'Выйти':'Начать заново'),'confirm');
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){audio?.suspend().catch(()=>{});if(state)pause();}});
document.addEventListener('keydown',e=>{
 if(e.key==='Tab'&&!dialog.hidden){const a=[...dialog.querySelectorAll('button:not(:disabled)')];if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0]?.focus();}}
 if(e.key!=='Escape')return;if(opened==='paused'||opened==='confirm')resume();else if(opened&&opened!=='result')hide(true);else if(!opened&&scene==='game')pause();else if(!opened&&scene==='map')menu();
});
main.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');if(!b||b.disabled)return;const a=b.dataset.do;
 if(a==='menu')menu();if(a==='map')map();if(a==='preview')preview();if(a==='close')hide(true);
 if(a==='go'){if(!profile.lesson)tutorialChoice();else start(first);}
 if(a==='learn'||a==='practice')start(tutorial);
 if(a==='skip'){profile.lesson='skip';persist();start(first);}
 if(a==='first')start(first);if(a==='help')help();if(a==='settings')settings();
 if(a==='toggle-sound'||a==='toggle-motion'){
  const name=a==='toggle-sound'?'sound':'reduce';profile[name]=!profile[name];b.setAttribute('aria-pressed',String(profile[name]));
  b.textContent=name==='sound'?'Звуки: '+(profile.sound?'вкл.':'выкл.'):'Меньше движения: '+(profile.reduce?'да':'нет');
  if(!persist())b.closest('.sheet').insertAdjacentHTML('beforeend','<p role="alert">Не удалось сохранить.</p>');
 }
 if(a==='pause')pause();if(a==='resume')resume();if(a==='exit')confirm(true);if(a==='restart-check')confirm(false);if(a==='restart'&&state)start(state.level);
 if(a==='retry-save'&&persist()){b.insertAdjacentHTML('beforebegin','<p role="status">Прогресс сохранён.</p>');b.previousElementSibling.previousElementSibling?.remove();b.remove();}
 if(a==='swap'&&phase==='ready'&&state){swap(state);if(aim)aim=predict(state,angle);update();paint();note(480);}
});
menu();(window.requestIdleCallback||window.setTimeout)(()=>loadScene('battle'));
