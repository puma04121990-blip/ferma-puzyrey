import {W,H,R,ORIGIN,center,direction,create,preview,validSpecial,swap,resolve,stars} from './engine.mjs';
import {levels,lesson,checkLevels} from './levels.mjs';
import {STORE,profile,unlocked,record} from './profile.mjs';
const $=s=>document.querySelector(s),farm=$('#farm'),view=$('#view'),overlay=$('#overlay'),sceneBg=$('.scenery');
checkLevels();
let stored;try{stored=JSON.parse(localStorage.getItem(STORE));}catch{}
const p=profile(stored,levels.map(x=>x.id));
let sound,melody=0,tuneTimer,noticeTimer;
function message(t){$('#notice').textContent=t;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='',4700);}
function save(){try{localStorage.setItem(STORE,JSON.stringify(p));}catch{message('Прогресс в этой вкладке сохранён, но браузер не разрешил запись.');}}
function note(freq,delay=.0,length=.11,volume=.07,shape='sine'){if(!sound||sound.state!=='running')return;const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime+delay;o.type=shape;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+length);o.connect(g);g.connect(sound.destination);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+length+.02);}
function audio(){if(!sound&&(window.AudioContext||window.webkitAudioContext))sound=new (window.AudioContext||window.webkitAudioContext)();sound?.resume().catch(()=>{});music();}
function music(){clearInterval(tuneTimer);if(!sound||!p.settings.music||document.hidden)return;tuneTimer=setInterval(()=>{if(document.hidden)return;const f=[261.63,329.63,392,329.63,293.66,349.23,440,349.23,220,329.63,392,329.63,196,293.66,349.23,293.66][melody++%16];note(f,0,.49,.018);},640);}
document.addEventListener('pointerdown',audio,{once:true});document.addEventListener('keydown',audio,{once:true});
let iconId=0;
const icon=(name)=>{const a={back:'M12 5 5 12l7 7m-6-7h14',home:'m3 11 9-7 9 7M6 10v10h12V10m-8 10v-6h4v6',gear:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2 M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12m0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4',play:'M7 4v16l13-8z',shop:'M3 9h18l-3 10H6L3 9m4 0 4-6m6 6-4-6m-4 9 1 5m5-5-1 5',pause:'M8 5v14m8-14v14',swap:'M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4',lock:'M6 11h12v10H6zM9 11V8a3 3 0 0 1 6 0v3',map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',repeat:'M20 5v6h-6m6 0a8 8 0 1 0 0 6'};return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+a[name]+'" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';};
function star(on){const id='s'+(++iconId);return '<svg class="star'+(on?'':' off')+'" aria-hidden="true" viewBox="0 0 46 46"><defs><linearGradient id="'+id+'" x2=".28" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fff5a1"/><stop offset=".52" stop-color="#ffce30"/><stop offset="1" stop-color="#ed9415"/></linearGradient></defs><path d="M23 3q2 0 3 3l4 9 10 2q5 1 2 5l-8 8 1 10q0 5-4 3l-8-4-9 4q-5 2-4-3l1-10-8-8q-3-4 2-5l11-2 4-9q1-3 3-3Z" fill="url(#'+id+')" stroke="#a95716" stroke-width="2.4"/><path d="m23 8-5 10-10 2" fill="none" stroke="#fff4b7" stroke-width="2.1" stroke-linecap="round"/></svg>';}
const starbar=n=>'<span class="starbar" aria-label="'+n+' из 3 звёзд">'+[0,1,2].map(i=>star(i<n)).join('')+'</span>';
const fruitNames={a:'Яблоко',g:'Виноград',o:'Апельсин',p:'Груша',w:'Арбуз'}, fruitPlural={a:'яблоки',g:'виноград',o:'апельсины',p:'груши',w:'арбузы'};
const file=name=>'assets/'+name+'.webp', fruit=(t,label='')=>t?'<img src="'+file(t)+'" alt="'+label+'">':'',logo='<img class="logo" src="assets/logo.webp" alt="Ферма Пузырей">';
const button=(act,caption,theme='wood')=>'<button class="'+theme+'" data-act="'+act+'">'+caption+'</button>';
const round=(act,i,title)=>'<button class="wood round" data-act="'+act+'" aria-label="'+title+'">'+icon(i)+'</button>';
const boostInfo={rainbow:['Радуга','Заменяет цвет заряда','Подстраивается под самую большую соседнюю группу. Наведи на край группы: цвет появится в кольце посадки.'],bomb:['Бомба','Убирает плоды рядом','Убирает плод в точке удара и соседей. Плоды без опоры падают.'],fire:['Огненный шар','Пробивает до трёх плодов','Снимает до трёх плодов на видимой траектории, даже после отскока.']};
const boostFile=k=>'assets/'+k+'.svg';
const boostIcon=k=>'<img alt="" src="'+boostFile(k)+'">';
const preload={};
function prepareScene(k){if(preload[k])return;const i=new Image();i.src=file(k);preload[k]=i.decode().then(()=>sceneBg.classList.add(k),()=>delete preload[k]);}
prepareScene('orchard');(window.requestIdleCallback||window.setTimeout)(()=>prepareScene('map'));
for(const c of 'agopw'){const i=new Image();i.src=file(c);preload[c]=i;i.decode().then(()=>{if(state)draw();}).catch(()=>{});}
for(const k of Object.keys(boostInfo)){const i=new Image();i.src=boostFile(k);preload[k]=i;}
let screen='',state=null,phase='',armed='',pointer=null,angle=0,aim=false,sim=null,flight=null,effects=[],pauseFrom='',mark=0,raf=0,cv,ctx,measure,ro,returnFocus,goalTimer,firstHint=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function dispose(){if(ro)ro.disconnect();cancelAnimationFrame(raf);raf=0;clearTimeout(goalTimer);state=null;flight=null;effects=[];pointer=null;mark=0;}
function modal(body){returnFocus=document.activeElement;overlay.innerHTML='<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title">'+body+'</section>';overlay.hidden=false;view.inert=true;overlay.querySelector('button')?.focus({preventScroll:true});}
function dismiss(restore=true){overlay.hidden=true;overlay.innerHTML='';view.inert=false;if(restore&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});}
function show(scene,html){if(state)dispose();dismiss(false);screen=scene;farm.dataset.scene=scene;view.innerHTML='<div class="scene '+scene+'">'+html+'</div>';}
function focusMain(){view.querySelector('button:not(:disabled)')?.focus({preventScroll:true});}
function menu(){show('menu',logo+'<img class="hero" src="assets/hero.webp" alt="">'+button('map',icon('play')+' Играть','green play')+'<div class="menu-actions">'+button('catalog',icon('shop')+' Магазин')+round('settings','gear','Настройки')+'</div>');}
const nodes=[[44,85],[28,65],[67,54],[34,43],[66,20]];
function map(){prepareScene('map');const n=unlocked(p,levels);show('map','<header class="top map-head">'+round('menu','back','В меню')+'<h1 class="wood board-title">Карта уровней</h1><span></span></header>'+levels.map((l,i)=>{const best=p.bestByLevel[l.id]??0,k=i===n?' current':'';return '<button class="node paper'+k+'" data-act="level:'+i+'" style="left:'+nodes[i][0]+'%;top:'+nodes[i][1]+'%" '+(i>n?'disabled':'')+' aria-label="Уровень '+l.number+': '+l.title+(i>n?' (закрыт)':best?' ('+best+' из 3 звёзд)':'')+'">'+l.number+(i>n?'<i>'+icon('lock')+'</i>':best?'<i>'+[0,1,2].map(j=>star(j<best)).join('')+'</i>':'')+'</button>';}).join('')+button('lesson','Обучение','wood practice'));}
function catalog(){show('catalog','<header class="top">'+round('menu','back','В меню')+logo+'<span></span></header><h1 class="wood board-title">Бустеры</h1><section class="wood scroll catalog-list" aria-label="Справочник">'+Object.entries(boostInfo).map(([k,a])=>'<article class="card paper">'+boostIcon(k)+'<div><h3>'+a[0]+'</h3><p>'+a[1]+'</p><button class="green" aria-expanded="false" aria-controls="details-'+k+'" data-act="detail:'+k+'">Подробнее</button><p id="details-'+k+'" hidden>'+a[2]+'</p></div></article>').join('')+'</section>');focusMain();}
function settings(){modal('<h2 id="modal-title" class="wood">Настройки</h2>'+['music','sound'].map((k,i)=>'<button class="paper" data-act="audio:'+k+'" aria-pressed="'+p.settings[k]+'">'+(i?'Звуки':'Музыка')+': '+(p.settings[k]?'вкл.':'выкл.')+'</button>').join('')+button('close','Готово','green'));}
const goalHtml=s=>s.level.goal.type?fruit(s.level.goal.type,fruitPlural[s.level.goal.type])+' <span>'+s.collected+'/'+s.level.goal.count+'</span>':'<span>Очистить поле</span>';
function start(level){
 show('game','<header class="game-header"><div class="game-top">'+round('exit','home','На карту')+'<span class="tag" aria-label="Попытки не ограничены">♥ ∞</span>'+logo+'<span id="score" class="tag" aria-label="Очки">0</span>'+round('pause','pause','Пауза')+'</div><div class="hud"><span class="tag">'+(level.number?'Уровень '+level.number:'Урок')+'</span><button class="paper goal fresh" data-act="goal" aria-expanded="false" aria-controls="explain-goal"></button><span id="rating" class="starbar"></span></div></header><section class="field"><canvas tabindex="0" aria-label="Игровое поле. Стрелки наводят, пробел стреляет."></canvas><div class="tutorial-tip paper" '+(level===lesson?'':'hidden')+'><strong>Шаг 1</strong> Собери 3 одинаковых фрукта</div><div id="explain-goal" class="hint" hidden></div><div class="fieldside"><div class="moves paper">Выстрелы<strong id="moves"></strong></div><button class="next paper" data-act="swap" aria-label="Сменить фрукт"></button></div></section><div class="wood boostbar">'+Object.entries(boostInfo).map(([k,a])=>'<button data-boost="'+k+'" data-act="boost:'+k+'" class="boost" aria-label="'+a[0]+'" aria-pressed="false">'+boostIcon(k)+'<b>0</b></button>').join('')+'</div>');
 state=create(level);phase='ready';armed='';angle=0;firstHint=level===lesson;aim=firstHint;sim=aim?preview(state,angle):null;
 cv=$('canvas');ctx=cv.getContext('2d');bind();ro=new ResizeObserver(()=>{if(!state)return;fit();if(pointer!==null)cancelAim();draw();});ro.observe(cv);fit();update();draw();
}
function update(){
 const s=state;if(!s)return;
 $('#moves').textContent=s.shots;$('#score').textContent=s.score;
 $('.goal').innerHTML=goalHtml(s);$('.goal').setAttribute('aria-label',s.level.goal.type?'Цель: собрать '+fruitPlural[s.level.goal.type]+', '+s.collected+' из '+s.level.goal.count:'Цель: очистить поле');
 $('#rating').outerHTML=starbar((s.outcome==='won'||s.score>0)?(s.shots>=s.level.stars[1]?3:s.shots>=s.level.stars[0]?2:1):0).replace('<span','<span id="rating"');
 const next=$('.next');next.innerHTML=icon('swap')+fruit(s.next,fruitNames[s.next]);next.disabled=phase!=='ready';next.setAttribute('aria-label','Сменить фрукт. Следующий: '+(fruitNames[s.next]||'—'));
 for(const b of view.querySelectorAll('.boost')){const k=b.dataset.boost;b.disabled=!s.boosts[k]||phase!=='ready';b.querySelector('b').textContent=s.boosts[k];b.classList.toggle('selected',k===armed);b.setAttribute('aria-pressed',String(k===armed));b.setAttribute('aria-label',boostInfo[k][0]+', зарядов: '+s.boosts[k]);}
}
function fit(){
 const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);cv.width=Math.max(1,Math.round(r.width*d));cv.height=Math.max(1,Math.round(r.height*d));const pad=state?.level===lesson?Math.ceil($('.tutorial-tip').getBoundingClientRect().height+13):0;const k=Math.min(r.width/W,Math.max(1,r.height-pad)/H);measure={k,d,x:(r.width-k*W)/2,y:pad+(r.height-pad-k*H)/2};
}
function pos(e){const r=cv.getBoundingClientRect(),m=measure;return [(e.clientX-r.left-m.x)/m.k,(e.clientY-r.top-m.y)/m.k];}
function sprites(type,x,y,size=42){
 const i=preload[type];if(i?.complete&&i.naturalWidth){const h=i.naturalHeight/i.naturalWidth, w=Math.min(size,size/h),ht=w*h;ctx.drawImage(i,x-w/2,y-ht/2,w,ht);}
 else{ctx.beginPath();ctx.arc(x,y,size*.4,0,Math.PI*2);ctx.fillStyle={a:'#e12810',w:'#63a61d',g:'#9446b7',p:'#ffcc32',o:'#ff8a05'}[type]||'#fff7cf';ctx.fill();}
}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function ring(x,y,r,c,width){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke();}
function cannon(loaded,recoil){
 ctx.save();ctx.translate(ORIGIN.x,ORIGIN.y+7);ctx.rotate(angle*.80);ctx.translate(0,recoil);
 ellipse(0,20,30,7,'#3f2a1466');
 const wd=ctx.createLinearGradient(-24,0,25,-20);wd.addColorStop(0,'#75340e');wd.addColorStop(.26,'#e7a54a');wd.addColorStop(.51,'#ab5418');wd.addColorStop(.81,'#7f3610');wd.addColorStop(1,'#48200c');
 ctx.beginPath();ctx.moveTo(-26,-13);ctx.quadraticCurveTo(-25,13,-16,23);ctx.quadraticCurveTo(0,31,17,23);ctx.quadraticCurveTo(26,12,26,-13);ctx.closePath();ctx.fillStyle=wd;ctx.fill();ctx.strokeStyle='#5e2c13';ctx.lineWidth=2;ctx.stroke();
 for(const x of [-15,-5,7,17]){ctx.beginPath();ctx.moveTo(x,-12);ctx.quadraticCurveTo(x+2,12,x*.7,24);ctx.strokeStyle='#5723069c';ctx.stroke();}
 const steel=ctx.createLinearGradient(0,-32,0,7);steel.addColorStop(0,'#fff6df');steel.addColorStop(.28,'#a8b4cf');steel.addColorStop(.56,'#424e66');steel.addColorStop(.82,'#e8e4df');steel.addColorStop(1,'#777586');
 ellipse(0,-12,28,21,steel);ellipse(0,-13,22,15,'#2d1f24');ellipse(0,-15,19,12,'#48291f');
 if(loaded){ctx.save();ctx.beginPath();ctx.ellipse(0,-16,24,16,0,0,Math.PI*2);ctx.clip();if(armed)sprites(armed,0,-16,34);else sprites(state.current,0,-18,36);ctx.restore();}
 ctx.beginPath();ctx.ellipse(0,-12,25,18,0,.02,Math.PI-.02);ctx.lineWidth=5;ctx.strokeStyle=steel;ctx.stroke();ctx.restore();
}
function draw(){
 if(!state||!measure||!ctx)return;const {k,d,x,y}=measure;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(k*d,0,0,k*d,x*d,y*d);
 for(const [id,v] of state.board){const b=center(id);sprites(v.type,b.x,b.y);if(state.level===lesson&&firstHint)ring(b.x,b.y,R-1,'#ffee83d9',2);}
 if(aim&&sim&&(phase==='ready'||phase==='aiming')){
  let carry=0;ctx.fillStyle='#ff5a37';ctx.strokeStyle='#fff7da';ctx.lineWidth=1.6;
  for(let i=1;i<sim.path.length;i++){const a=sim.path[i-1],b=sim.path[i],d=Math.hypot(b.x-a.x,b.y-a.y);if(!d)continue;for(let j=carry||6;j<d;j+=10){ctx.beginPath();ctx.arc(a.x+(b.x-a.x)*j/d,a.y+(b.y-a.y)*j/d,2.7,0,Math.PI*2);ctx.fill();ctx.stroke();}carry=(carry+10-d%10)%10;}
  if(sim.cell!==null){const b=center(sim.cell);ring(b.x,b.y,R-2,'#fffbb0',2.2);if(armed==='rainbow'&&sim.type){ctx.globalAlpha=.6;sprites(sim.type,b.x,b.y,35);ctx.globalAlpha=1;}}
  for(const id of sim.targets){const b=center(id);ring(b.x,b.y,R-3,'#ffe68a',3);}
 }
 cannon(!flight,flight?Math.max(0,6-flight.t/20):0);
 if(flight){const a=pointAt(flight.segs,flight.total*Math.min(1,flight.t/flight.duration));sprites(armed||state.current,a.x,a.y,36);}
 for(const e of effects){const q=e.t/e.duration,b=center(e.id);ctx.globalAlpha=Math.max(0,1-q);if(e.drop){sprites(e.type,b.x+(e.id%2?1:-1)*10*q,b.y+110*q*q,37);}else{ring(b.x,b.y,14+q*16,'#ffe877',2);for(let n=0;n<6;n++)ellipse(b.x+Math.cos(n)*q*29,b.y+Math.sin(n)*q*24,2.2,2.2,'#fff398');}ctx.globalAlpha=1;}
 if(firstHint&&phase==='ready'){
  ctx.save();ctx.translate(ORIGIN.x+23,ORIGIN.y-8);ctx.rotate(-.43);
  ctx.beginPath();ctx.moveTo(6,23);ctx.lineTo(1,13);ctx.quadraticCurveTo(-3,10,1,8);ctx.lineTo(7,12);ctx.lineTo(7,-4);ctx.quadraticCurveTo(8,-10,12,-5);ctx.lineTo(12,5);ctx.quadraticCurveTo(28,1,27,13);ctx.lineTo(23,23);ctx.closePath();
  ctx.fillStyle='#ffd9ad';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#a35728';ctx.stroke();ctx.fillStyle='#4299d8';ctx.fillRect(6,21,17,7);ctx.restore();
 }
}
function pointAt(parts,len){for(const [a,b,d] of parts){if(len<=d&&d)return {x:a.x+(b.x-a.x)*len/d,y:a.y+(b.y-a.y)*len/d};len-=d;}return parts.at(-1)?.[1]??ORIGIN;}
function tick(t){raf=0;if(!state||phase==='paused'||(!flight&&!effects.length))return;
 const dt=mark?Math.min(32,t-mark):16;mark=t;
 if(flight){flight.t+=dt;if(flight.t>=flight.duration){
  const moves=resolve(state,flight.result,armed);flight=null;armed='';if(moves){const n=reduce?45:305;effects=[...moves.direct.map(v=>({...v,t:0,duration:n})),...moves.dropped.map(v=>({...v,t:0,drop:true,duration:reduce?45:380}))];if(effects.length&&p.settings.sound){note(550);note(740,.055);}}
  phase='resolving';update();
 }}
 effects=effects.filter(e=>(e.t+=dt)<e.duration);draw();
 if(!flight&&!effects.length){mark=0;if(phase==='resolving'){if(state.outcome)result();else{phase='ready';update();draw();}}}
 else raf=requestAnimationFrame(tick);
}
function cancelAim(){if(!state)return;const id=pointer;pointer=null;if(id!==null&&cv.hasPointerCapture(id))cv.releasePointerCapture(id);if(phase==='aiming')phase='ready';aim=false;sim=null;draw();}
function aimAt(t){angle=t;aim=true;sim=preview(state,angle,armed);draw();}
function fire(){
 if(!state||!['ready','aiming'].includes(phase))return;const result=preview(state,angle,armed);
 if(!validSpecial(state,result,armed)){phase='ready';message('Наведи бустер на плоды. Заряд и ход не потрачены.');return;}
 const segs=result.path.slice(1).map((b,i)=>{const a=result.path[i];return [a,b,Math.hypot(a.x-b.x,a.y-b.y)];});const total=segs.reduce((a,b)=>a+b[2],0);
 flight={result,segs,total,duration:reduce?36:Math.min(720,Math.max(160,total*1.25)),t:0};
 firstHint=false;aim=false;phase='flying';if(p.settings.sound)note(230,0,.12,.07,'triangle');update();draw();mark=0;raf=requestAnimationFrame(tick);
}
function bind(){
 cv.addEventListener('pointerdown',e=>{if(phase!=='ready'||e.button!==0||pointer!==null)return;const [x,y]=pos(e);if(y>345)return;e.preventDefault();pointer=e.pointerId;cv.setPointerCapture(pointer);phase='aiming';aimAt(y>300?angle:direction(x,y));});
 cv.addEventListener('pointermove',e=>{if(e.pointerId===pointer){const [x,y]=pos(e);aimAt(direction(x,y));}});
 cv.addEventListener('pointerup',e=>{if(e.pointerId!==pointer)return;const [x,y]=pos(e);if(y<306)aimAt(direction(x,y));pointer=null;if(cv.hasPointerCapture(e.pointerId))cv.releasePointerCapture(e.pointerId);fire();});
 for(const type of ['pointercancel','lostpointercapture'])cv.addEventListener(type,e=>{if(pointer===e.pointerId)cancelAim();});
 cv.addEventListener('keydown',e=>{if(phase!=='ready'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))return;e.preventDefault();if(e.repeat&&[' ','Enter'].includes(e.key))return;if(e.key===' '||e.key==='Enter')fire();else aimAt(['ArrowUp','ArrowDown'].includes(e.key)?0:Math.min(1.32,Math.max(-1.32,angle+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.025:.075))));});
}
window.addEventListener('orientationchange',cancelAim);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInterval(tuneTimer);sound?.suspend().catch(()=>{});if(state&&['ready','aiming','flying','resolving'].includes(phase))pause();}else if(sound){sound.resume().catch(()=>{});music();}});
function pause(exit=false){
 if(!state||!['ready','aiming','flying','resolving','paused'].includes(phase))return;if(phase!=='paused'){cancelAim();pauseFrom=phase;phase='paused';cancelAnimationFrame(raf);raf=0;mark=0;}
 modal('<h2 id="modal-title" class="wood">'+(exit?'Выйти на карту?':'Пауза')+'</h2>'+(exit?'<p>Текущая попытка не сохранится.</p>':'')+button('resume','Продолжить','green')+(exit?button('map',icon('map')+' К карте'):button('restart',icon('repeat')+' Начать заново')+button('exit',icon('map')+' К карте'))+(state.level===lesson?button('skip','Пропустить урок'):''));
}
function resume(){dismiss();phase=pauseFrom||'ready';update();draw();if(flight||effects.length){mark=0;raf=requestAnimationFrame(tick);}}
function result(){
 phase=state.outcome;const won=phase==='won',l=state.level,last=l.number===levels.length;
 if(won){if(l===lesson)p.tutorialDone=true;else record(p,l.id,stars(state));save();if(p.settings.sound){note(523);note(659,.10);note(784,.20,.25);}}
 const go=(won?l===lesson?'В первый уровень':last?'Закончить главу':'Следующий уровень':'Повторить');
 const cause=won?(l===lesson?'Теперь собери первый урожай.':last?'Все пять уровней открыты и пройдены.':'Цель выполнена'):state.reason;
 modal('<img src="assets/chick.webp" class="crest" alt=""><h2 class="wood" id="modal-title">'+(won?(l===lesson?'Отличный выстрел!':last?'Глава пройдена!':'Уровень пройден!'):'Попробуй ещё!')+'</h2>'+(won&&l!==lesson?starbar(stars(state)):'')+'<p>'+cause+'</p><p class="resultgoal">'+(state.level.goal.type?goalHtml(state):won?'Поле очищено':'Осталось плодов: '+state.board.size)+'</p>'+(won?'<div class="fruitline" aria-hidden="true">'+[...'agpow'].map(c=>fruit(c)).join('')+'</div>':'')+button(won?last?'map':'advance':'restart',icon(won?'play':'repeat')+' '+go,'green')+(!last||!won?button('map',icon('map')+' К карте'):''));
}
document.addEventListener('keydown',e=>{
 if(!overlay.hidden&&e.key==='Tab'){const b=[...overlay.querySelectorAll('button:not(:disabled)')];if(e.shiftKey&&document.activeElement===b[0]){e.preventDefault();b.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===b.at(-1)){e.preventDefault();b[0].focus();}}
 if(e.key==='Escape'){if(phase==='paused'&&state)resume();else if(!overlay.hidden&&!state)dismiss();else if(overlay.hidden&&state)pause();else if(overlay.hidden&&screen!=='menu')menu();}
});
farm.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;const [act,arg]=b.dataset.act.split(':');
 if(act==='menu')menu();if(act==='map')map();if(act==='catalog')catalog();if(act==='lesson')start(lesson);
 if(act==='level'){const n=Number(arg);if(n<=unlocked(p,levels)&&levels[n])start(n===0&&!p.tutorialDone?lesson:levels[n]);}
 if(act==='settings')settings();if(act==='close')dismiss();
 if(act==='audio'){p.settings[arg]=!p.settings[arg];b.setAttribute('aria-pressed',String(p.settings[arg]));b.textContent=(arg==='music'?'Музыка':'Звуки')+': '+(p.settings[arg]?'вкл.':'выкл.');save();music();if(arg==='sound'&&p.settings.sound)note(550);}
 if(act==='detail'){const d=$('#details-'+arg);d.hidden=!d.hidden;b.setAttribute('aria-expanded',String(!d.hidden));b.textContent=d.hidden?'Подробнее':'Свернуть';}
 if(act==='goal'&&state){const d=$('#explain-goal');d.hidden=!d.hidden;b.setAttribute('aria-expanded',String(!d.hidden));d.textContent=state.level.goal.type?'Собери нужные плоды. Упавшие тоже считаются.':'Убери все плоды: собирай группы из трёх или сбивай их опоры.';}
 if(act==='pause')pause();if(act==='exit')pause(true);if(act==='resume')resume();
 if(act==='restart'&&state)start(state.level);
 if(act==='advance'&&state)start(levels[state.level.number||0]);
 if(act==='skip'){p.tutorialDone=true;save();start(levels[0]);}
 if(act==='boost'&&state&&phase==='ready'){armed=armed===arg?'':arg;update();if(armed)message(boostInfo[armed][1]);if(aim)aimAt(angle);else draw();}
 if(act==='swap'&&state&&phase==='ready'){swap(state);update();draw();if(p.settings.sound)note(450);}
});
menu();
