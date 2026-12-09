import {attachViewport} from './view/viewport.mjs';
import {districtOf,districtRegion,mapView,terminalCaption,releasedChapters} from './content/release.mjs';
import {atlasLayer,rewardPair,goalSeal,chapterChest,victorySprinkles,upgradeIllustration,helpDiagram} from './view/presentation.mjs';
import {asset} from './view/asset.mjs';
import {aimAt,maxAngle} from './engine/aim.mjs';
import {launch,byID,width as gridWidth} from './engine/grid.mjs';
import {create,predict,resolve,swap,rating,progress} from './engine/round.mjs';
import {tutorial,levels,titles,goalCaption,goalInfo} from './content/first.mjs';
import {open,store,boosts,decor,allCrops,expansions,ownsExpansion,plantAt,dayKey,unlocked,complete,chapterEnds,chapterLabels,levelReward,chapterReward} from './model/profile.mjs';
import {tabs,boosterButton,bodies,detail,timeLeft,chapterPicture} from './view/hub.mjs';
import {farmPlot,refreshGarden} from './view/garden.mjs';
import {courtyard,decorDescription,decorImage,decorPicker,decorSlots,decorWhere,slotItem,farmDecorPanel} from './view/decor.mjs';
import {createBoard,readFruit,flying,img} from './view/board.mjs';
attachViewport(window,document.documentElement);
const main=document.querySelector('#farm'),view=document.querySelector('#view'),dialog=document.querySelector('#dialog'),background=document.querySelector('.backdrop');
const selector=s=>document.querySelector(s), prefix='babyl-atlas-2026-v1';
const skin={},lite=new Map(),unavailableSkins=new Set();
const skinNotice=document.createElement('aside');
skinNotice.className='skin-notice';skinNotice.hidden=true;
skinNotice.innerHTML='<span role="status">Не удалось загрузить оформление</span><button type="button" class="paper" data-do="skin-retry">Повторить</button>';
main.insertBefore(skinNotice,dialog);
function visibleSkin(){
 const {scene:k,mapRegion,battleRegion}=main.dataset;
 const tail=z=>z&&z!=='village'?'-'+z:'';
 return k==='map'?'world'+tail(mapRegion):k==='game'?'battle'+tail(battleRegion):k==='farm'?'farmyard':k==='menu'?'menu':'';
}
function syncSkinNotice(){skinNotice.hidden=!unavailableSkins.has(visibleSkin());}
function lowPriorityImage(name){
 const i=new Image();i.fetchPriority='low';i.src=asset(name+'.webp');return i;
}
function warmLite(k){
 const net=navigator.connection;
 if(lite.has(k)||net?.saveData||['slow-2g','2g'].includes(net?.effectiveType))return;
 const i=lowPriorityImage(k+'-lite');lite.set(k,i);i.decode().catch(()=>lite.delete(k));
}
function loadScene(k){
 if(skin[k])return;
 const i=lowPriorityImage(k==='farmyard'?'farm':k.replace(/^world/,'map'));
 skin[k]=i.decode().then(()=>{
  unavailableSkins.delete(k);background.classList.add(k);syncSkinNotice();
 },()=>{
  delete skin[k];unavailableSkins.add(k);syncSkinNotice();
 });
}
loadScene('menu');
const initial=open(localStorage);let profile=initial.value;
const unique=()=>globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2);
let pendingAction=false,retryAction=null,prepared=0,preArm='',armed='',runId='';
function reportError(reason){
 const prev=dialog.querySelector('[role=alert]');
 if(!dialog.hidden){if(prev)prev.textContent=reason;else dialog.querySelector('.sheet').insertAdjacentHTML('beforeend','<p role="alert"></p>');dialog.querySelector('[role=alert]').textContent=reason;}
 else if(state){statusText=reason;update();}
 else modal(title('Не удалось сохранить')+'<p role="alert"></p>'+btn('close','Закрыть'),'error'),dialog.querySelector('[role=alert]').textContent=reason;
}
async function commit(cmd,id=unique()){
 if(pendingAction)return false;pendingAction=true;
 try{
  const action=()=>store(localStorage,id,cmd,profile.rev);
  profile=navigator.locks?await navigator.locks.request('babyl-atlas-profile',action):action();
  retryAction=null;return true;
 }catch(e){if(cmd.type!=='use'&&cmd.type!=='round')retryAction={cmd,id};reportError(e.message);return false;}
 finally{pendingAction=false;}
}
let fromPop=false, scene='menu',state=null,phase='',oldPhase='',board=null,canvas=null,angle=0,aim=null,pointer=null,flight=null,flare=[],frame=0,last=0,observer,focusFrom,opened=null,showLesson=false,statusText='',audio;
const shapes={
 play:'M7 4v16l13-8z',left:'M12 5l-7 7 7 7m-6-7h14',home:'m3 11 9-7 9 7M6 10v10h12V10m-8 10v-6h4v6',
 pause:'M8 5v14m8-14v14',repeat:'M20 5v6h-6m6 0a8 8 0 1 0 0 6',swap:'M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z',
 book:'M12 6c-3-3-6-2-9-1v13c3-1 6-2 9 1 3-3 6-2 9-1V5c-3-1-6-2-9 1v13',
 gear:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12m0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4'
};
const icon=n=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[n]+'" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const btn=(a,t,c='wood')=>'<button class="'+c+'" data-do="'+a+'">'+t+'</button>';
const round=(a,n,t)=>'<button class="wood round" aria-label="'+t+'" data-do="'+a+'">'+icon(n)+'</button>';
const logo='<img class="logo" src="'+asset('logo.webp')+'" alt="Ферма Пузырей">';
const hero='<img class="hero" src="'+asset('cow-basket.webp')+'" alt="">';
const wallet=()=>'<div class="wallet"><button class="resource" data-do="wallet:coins" aria-label="Монеты: '+profile.coins+'"><i class="coin"></i>'+profile.coins+'</button><button class="resource" data-do="wallet:seeds" aria-label="Семена: '+profile.seeds+'"><i class="seed"></i>'+profile.seeds+'</button></div>';
const stars=n=>'<div class="stars" aria-label="'+n+' из 3 звёзд">'+[0,1,2].map(i=>'<svg aria-hidden="true" viewBox="0 0 48 48"><path d="M24 3q2 0 3 3l5 10 11 2q4 1 1 5l-8 8 1 11q0 4-4 2l-9-5-9 5q-4 2-4-2l1-11-8-8q-3-4 1-5l11-2 5-10q1-3 3-3z" fill="'+(i<n?'#ffc943':'#dbc6a0')+'" stroke="'+(i<n?'#ae651c':'#a98151')+'" stroke-width="2.3"/><path d="m23 9-4 11-10 2" fill="none" stroke="#fff1bc" stroke-width="2" stroke-linecap="round"/></svg>').join('')+'</div>';
const reduced=()=>profile.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
main.dataset.reduce=String(profile.reduce);
function note(freq,dur=.1,level=.07){
 if(!profile.sound||!audio||audio.state!=='running')return;
 const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+dur);o.onended=()=>{o.disconnect();g.disconnect()};
}
let tune;let noteNo=0;
const quiet=()=>document.hidden||Boolean(state&&phase==='paused');
function music(){clearInterval(tune);if(!profile.music||!audio||quiet())return;tune=setInterval(()=>{
 if(audio.state!=='running'||quiet())return;const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.frequency.value=[261.6,329.6,392,329.6,293.7,349.2,440,349.2][noteNo++%8];g.gain.setValueAtTime(.016,t);g.gain.exponentialRampToValueAtTime(.0001,t+.52);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.54);o.onended=()=>{o.disconnect();g.disconnect()};
 },720);}
function syncAudio(){
 if(audio){const action=quiet()?'suspend':'resume';audio[action]().catch(()=>{});}
 music();
}
function unlockAudio(){if(!audio&&window.AudioContext)audio=new AudioContext();syncAudio();}
main.addEventListener('pointerdown',unlockAudio,{once:true});main.addEventListener('keydown',unlockAudio,{once:true});
function show(html,key){
 cancelAnimationFrame(frame);frame=0;observer?.disconnect();state=null;board=null;canvas=null;pointer=null;flight=null;last=0;flare=[];hide();
 if(scene!==key&&!fromPop){
  try{history.pushState({babyl:key},'');}catch{}
 }
 scene=key;main.dataset.scene=key;view.innerHTML='<section class="scene '+key+'">'+html+'</section>';syncSkinNotice();syncAudio();
}
const names={farm:'Моя ферма',harvest:'Урожай',collection:'Коллекция',shop:'Магазин'};
let currentMapDistrict;
function menu(){
 show(wallet()+logo+hero+'<div class="menu-actions">'+btn('map',icon('play')+' Играть','green play')+
 (profile.lesson?btn(complete(profile,levels)&&!profile.resume?'map':'continue',complete(profile,levels)&&!profile.resume?'К карте':icon('repeat')+' Продолжить'):'')+
 btn('daily','Ежедневный бонус',profile.day===null||profile.day<dayKey(Date.now())?'purple daily-available':'purple')+btn('help',icon('book')+' Как играть','blue')+
 '</div><div class="menu-gear">'+round('settings','gear','Настройки')+'</div>','menu');
 if(initial.warning&&main.dataset.storageNotice!=='shown'){main.dataset.storageNotice='shown';
  const n=document.createElement('p');n.className='storage-note';n.setAttribute('role','status');n.textContent=initial.warning;view.append(n);}
}
function map(district){
 const info=mapView(profile,levels,district),area=districtRegion[info.district]||'village';
 const tail=area==='village'?'':'-'+area;
 main.dataset.mapRegion=area;
 loadScene('world'+tail);warmLite('battle'+tail);warmLite('farm');
 currentMapDistrict=info.district;
 const pager=info.districts.length>1?'<div class="map-pages" aria-label="Районы">'+info.districts.map(n=>
  '<button class="wood" aria-pressed="'+(n===info.district)+'" data-do="district:'+n+'" aria-label="Район '+(n+1)+'">'+(n+1)+'</button>').join('')+'</div>':'';
 show('<header class="header">'+round('menu','left','Назад')+'<h1 class="wood">Карта мира</h1><span></span></header>'+
 '<p class="paper map-zone">'+(levels.at(-1)?.num===50&&complete(profile,levels)?'Все главы пройдены':info.caption)+'</p>'+pager+'<div class="map-stops">'+
 info.items.map(({level:l,index:i,pin,locked,stars})=>'<button class="green map-node '+(locked?'locked':'')+(stars?' won':'')+'" style="left:'+pin[0]+'%;top:'+pin[1]+'%" data-do="level:'+i+'" aria-label="Уровень '+l.num+': '+l.title+(locked?' · закрыто':'')+'">'+l.num+(locked?'<span class="map-lock" aria-hidden="true">'+icon('lock')+'</span>':stars?'<span>'+('★'.repeat(stars))+'</span>':'')+'</button>').join('')+'</div>'+tabs('map'),'map');
}
let hubSub='',practiceLesson=false,plotSlot='',lanternOff=false;
const lightKey='babyl-decor-lantern-off';
try{lanternOff=localStorage.getItem(lightKey)==='1';}catch{}
let plotPreview;
function warmPlotPreview(){
 if(plotPreview)return;
 plotPreview=lowPriorityImage('farm-plot-preview');
 plotPreview.decode().catch(()=>{plotPreview=null;});
}
function hub(k,sub=''){
 if(k==='farm')loadScene('farmyard');
 if(k==='farm'||k==='harvest')warmPlotPreview();
 hubSub=sub;
 const expanded=k==='farm'&&Object.values(expansions).some(x=>profile.best[x.level]&&levels.some(l=>l.id===x.level));
 const decorations=k==='farm'?courtyard(profile,lanternOff):'';
 main.dataset.farmExpanded=String(expanded);
 show('<header class="header">'+round('menu','left','Назад')+'<h1 class="wood">'+names[k]+'</h1>'+(k==='farm'?'<button class="wood farm-decor-entry" data-do="decor-dashboard">'+decorImage('daisies')+'<span>Декор</span></button>':'<span></span>')+'</header>'+wallet()+
  (k==='farm'?farmPlot(profile.plant,Date.now())+decorations:'')+'<section class="hub-body">'+bodies(k,profile,btn,Date.now(),sub,levels)+
  '</section>'+tabs(k),k);
}

function modal(mark,kind,variant=kind){
 if(dialog.hidden)focusFrom=document.activeElement;
 opened=kind;dialog.innerHTML='<section class="sheet sheet-'+variant+(kind==='chapter'?' chapter-dialog':'')+'" role="dialog" aria-modal="true" aria-labelledby="modal-heading">'+mark+'</section>';
 dialog.hidden=false;view.inert=true;dialog.querySelector('button')?.focus({preventScroll:true});
}
function hide(restore=false){view.inert=false;dialog.hidden=true;dialog.innerHTML='';opened=null;helpFromLoss=false;if(restore&&focusFrom?.isConnected)focusFrom.focus({preventScroll:true});}
const title=t=>'<h2 id="modal-heading" class="wood">'+t+'</h2>';
const goalPiece=g=>({breakCrate:'crate',breakIce:'zucchini',rescue:'chick'})[g.key]??g.type??'pumpkin';
const textGoal=(g,s)=>goalCaption(g)+(g.key==='clear'?'':s?' '+Math.min(g.count,progress(s,g))+'/'+g.count:' ×'+g.count);
function preview(index=prepared){
 if(scene==='menu')map();
 preArm='';prepared=index;
 const l=levels[index];
 if(!l)return;
 if(index>unlocked(profile,levels)){
  modal(title('Уровень '+l.num+' закрыт')+'<p>Пройди уровень '+index+'.</p>'+btn('close','К карте','green'),'locked');return;
 }
 const pieces=l.tiles.map(t=>({...byID.get(t.id),type:t.kind==='crate'?'crate':t.type,ice:t.ice,size:38}));
 const birds=(l.chicks??[]).map(b=>{const anchors=b.anchors.map(id=>byID.get(id));
  return {x:anchors.reduce((sum,p)=>sum+p.x,0)/anchors.length,y:Math.max(...anchors.map(p=>p.y))+35,type:'chick',size:36,anchors};
 });
 const renderPiece=({type,x,y,size,ice})=>'<image class="mini-piece'+(type==='chick'?' mini-chick':'')+'" href="'+readFruit(type)+'" x="'+(x-size/2)+'" y="'+(y-size/2)+'" width="'+size+'" height="'+size+'"/>'+
  (ice?'<circle class="mini-frost" cx="'+x+'" cy="'+y+'" r="18"/>':'');
 const visibleDepth=Math.max(152,...[...pieces,...birds].map(p=>p.y+p.size/2+6));
 const ties=birds.flatMap(b=>b.anchors.map(a=>'<path class="mini-tie" d="M'+a.x+' '+(a.y+13)+'L'+b.x+' '+(b.y-9)+'"/>')).join('');
 const pict='<svg class="mini-board" viewBox="0 0 '+gridWidth+' '+visibleDepth+'" aria-hidden="true">'+ties+pieces.map(renderPiece).join('')+birds.map(renderPiece).join('')+'</svg>';
 const targets='<div class="preview-goals"><h3>Цели уровня</h3>'+l.goals.map(g=>{
  const n=goalPiece(g);
  return '<div class="preview-target">'+(g.key==='breakIce'?'<span class="ice-marker" aria-hidden="true">❄</span>':picture(n))+'<span>'+goalCaption(g)+(g.key==='clear'?'':' <b>0/'+g.count+'</b>')+'</span></div>';
 }).join('')+'<p><b>'+l.shoots+'</b> выстрелов</p></div>';
 const choices='<div class="preview-loadout"><h3>Бустеры</h3><div class="pickrow">'+Object.entries(boosts).map(([k,b])=>'<button class="paper" data-do="pick:'+k+'" aria-pressed="'+(k===preArm)+'">'+picture(k)+b.title+' <b>×'+(profile.boosts[k]+(l.practice?.[k]??0))+'</b></button>').join('')+'</div></div>';
 const first=levelReward(l.num);
 const prize=profile.best[l.id]?'<p class="preview-record">Рекорд: '+profile.best[l.id]+' из 3 звёзд</p>':rewardPair(first.coins,first.seeds,'Первая победа');
 modal(title('Уровень '+l.num+' · '+l.title)+'<div class="preview-top">'+pict+targets+'</div>'+choices+prize+
  '<p class="small boost-help" role="status">Заряд тратится только после выстрела.</p><div class="preview-actions">'+btn('close','К карте','blue')+
  btn('go','Играть','green')+'</div>','preview');
}
function tutorialChoice(){
 modal(title('Собери три одинаковых')+'<p>Наведи томат на пару. Отпусти палец, когда увидишь кольцо посадки.</p>'+btn('learn','Попробовать','green')+btn('skip','Пропустить'),'tutorial-choice');
}
let helpPage=0,helpFromLoss=false;
const lessons=[
 ['Наведи',['tomato','pumpkin'],'Зажми палец на поле, наведи и отпусти. Пунктир совпадает с настоящим полётом. Излом появляется только у стены.'],
 ['Собери 3',['tomato','tomato','tomato'],'Три соседних одинаковых плода исчезнут. Смена текущего и следующего плода бесплатна.'],
 ['Сбей опору',['corn','plum'],'Плоды без связи с потолком падают. Исходные упавшие плоды засчитываются, если совпадают с целью.'],
 ['Ящик и лёд',['crate','zucchini'],'Совпадение рядом ломает ящик. Лёд сначала трескается, затем освобождает плод. Соседние попадания не списываются как два удара за один ход.'],
 ['Спаси цыплёнка',['chick','tomato'],'Не стреляй в цыплёнка. Убери все закреплённые опоры: он спустится в безопасное место.'],
 ['Бустеры',['rainbow','bomb','fire'],'Радуга подстраивается под группу. Бомба убирает соседей. Огонь пробивает до трёх плодов. Выбор бесплатный, заряд тратит только допустимый выстрел.']
];
function help(i=0){
 helpPage=Math.max(0,Math.min(lessons.length-1,i));const [h,images,t]=lessons[helpPage];
 modal(title('Как играть')+'<p class="small">'+(helpPage+1)+' из '+lessons.length+'</p>'+
 '<h3>'+h+'</h3>'+helpDiagram(helpPage,images)+'<p>'+t+'</p>'+
 '<div class="help-nav">'+(helpPage?btn('help-prev','Назад','blue'):'')+
 (helpPage<lessons.length-1?btn('help-next','Дальше','green'):'')+'</div>'+
 '<div class="help-actions">'+(helpFromLoss?'':btn('practice','Повторить урок','green'))+btn('close',helpFromLoss?'К результату':'Закрыть')+'</div>','help');
}
function toggleButtons(){return [['music','Музыка'],['sound','Звуки'],['reduce','Меньше движения']].map(([key,title])=>'<button class="paper" data-do="toggle:'+key+'" aria-pressed="'+profile[key]+'">'+title+': '+(profile[key]?'да':'нет')+'</button>').join('');}
function dailyModal(){modal(atlasLayer('daily-crew','daily-cast')+title('Ежедневный бонус')+detail('daily',profile,btn),'daily');}
function settings(){
 const raw=document.querySelector('meta[name=farm-build]')?.content;
 const build=/^[0-9a-f]{12}$/.test(raw??'')?raw:'локальная';
 modal(title('Настройки')+toggleButtons()+btn('close','Готово','green')+'<p class="small build-label">Сборка: '+build+'</p>','settings');
}
function plotModal(slot=''){
 if(slot&&(!ownsExpansion(profile,slot)||!expansions[slot]?.crop))return;
 plotSlot=slot;
 modal(title(slot?expansions[slot].title:'Грядка')+detail('plot',profile,btn,Date.now(),slot),'plot');
}
function picture(type){return type?'<img src="'+readFruit(type)+'" alt="'+(titles[type]??'')+'">':'';}
function start(level,keep=false,restore=null,practice=false){
 practiceLesson=level===tutorial&&practice;
 const area=districtRegion[districtOf(level.num||1)]||'village';
 main.dataset.battleRegion=area;
 loadScene('battle'+(area==='village'?'':'-'+area));
 show('<header class="game-head">'+round('exit','home','На карту')+logo+'<button class="paper goal" data-do="goal"><b>'+
  (level===tutorial?'Обучение':'Уровень '+level.num)+'</b><span id="goal">Цель</span></button>'+round('pause','pause','Пауза')+'</header>'+
 '<div class="field"><canvas tabindex="0" aria-label="Игровое поле: наведи, затем отпусти. Клавиатура: стрелки и пробел."></canvas>'+
 '<div class="paper cue" '+(level===tutorial?'':'hidden')+'>Собери 3 одинаковых томата</div></div><div class="battle-hint status" aria-live="polite"></div>'+
 '<footer class="game-foot"><div class="wood moves">Выстрелы<strong id="moves"></strong></div>'+
 '<button class="paper swap" data-do="swap">'+icon('swap')+' Сменить</button><div class="powerbar"></div></footer>','game');
 state=create(level);phase='ready';angle=0;aim=level===tutorial?predict(state,0):null;showLesson=level===tutorial;runId=restore?.runId||unique();armed=keep?preArm:'';
 statusText=level===tutorial?'Наведи на пару':goalInfo[level.goals[0].key];
 if(restore){state={...state,...restore.round,level,field:new Map(restore.round.field)};if(restore.plan){if(restore.paid)state.practice[restore.plan.mode]++;resolve(state,restore.plan);}if(state.outcome){phase=state.outcome;queueMicrotask(result);}}canvas=selector('canvas');board=createBoard(canvas);board.fit();
 inputs();observer=new ResizeObserver(()=>{if(!board)return;board.fit();if(pointer!==null)release();paint();});observer.observe(canvas);
 for(const i of Object.values(img)){if(!i.complete)i.addEventListener('load',paint,{once:true});}
 update();paint();
}
function update(){
 if(!state)return;
 selector('#moves').textContent=state.level===tutorial?'∞':state.shots-(flight?1:0);
 selector('.cue').hidden=!showLesson;
 const goal=selector('#goal'), list=state.level.goals, label=state.outcome==='won'?'Цель выполнена':list.map(g=>textGoal(g,state)).join(' · ');
 goal.parentElement.setAttribute('aria-label',(state.level.num?'Уровень '+state.level.num+'. ':'Обучение. ')+label);
 if(list.length>2&&!state.outcome){
  goal.innerHTML='<span class="quick-goals" aria-hidden="true">'+list.map(g=>'<span>'+(g.key==='breakIce'?'<span class="ice-marker">❄</span>':picture(goalPiece(g)))+
   '<b>'+Math.min(g.count,progress(state,g))+'/'+g.count+'</b></span>').join('')+'</span>';
 }else goal.textContent=label;
 selector('.status').textContent=statusText;
 const powers=selector('.powerbar');
 powers.innerHTML=Object.entries(boosts).map(([k,b])=>boosterButton(k,count(k),armed===k,b.title)).join('');
 for(const p of powers.children)if(phase!=='ready')p.disabled=true;
 const b=selector('.swap');b.disabled=phase!=='ready';b.innerHTML=icon('swap')+' Сменить '+picture(state.queue[1]);b.setAttribute('aria-label','Сменить фрукт; следующий: '+(titles[state.queue[1]]??'—'));
}
const count=k=>(state?.practice[k]??0)+profile.boosts[k];
function paint(){if(board&&state)board.draw(state,angle,['ready','aiming'].includes(phase)?aim:null,flight,flare,armed);}
function lockAim(a){angle=a;aim=predict(state,a,armed||'normal');paint();}
function release(){const id=pointer;pointer=null;if(canvas&&id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);if(phase==='aiming')phase='ready';aim=null;paint();}
function inputs(){
 canvas.addEventListener('pointerdown',e=>{if(phase!=='ready'||e.button!==0||pointer!==null)return;const xy=board.coords(e);if(xy[1]>launch.y+5)return;e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);phase='aiming';lockAim(aimAt(...xy));});
 canvas.addEventListener('pointermove',e=>{if(e.pointerId===pointer)lockAim(aimAt(...board.coords(e)));});
 canvas.addEventListener('pointerup',e=>{if(e.pointerId!==pointer)return;lockAim(aimAt(...board.coords(e)));const id=pointer;pointer=null;if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);fire();});
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(e.pointerId===pointer)release();});
 canvas.addEventListener('keydown',e=>{if(phase!=='ready'||!['ArrowLeft','ArrowRight','ArrowUp',' ','Enter'].includes(e.key))return;e.preventDefault();if(e.key===' '||e.key==='Enter'){if(!e.repeat)fire();}else lockAim(e.key==='ArrowUp'?0:Math.min(maxAngle,Math.max(-maxAngle,angle+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.025:.075))));});
}
window.addEventListener('orientationchange',()=>{if(pointer!==null)release();});
function snapshot(plan=null,paid=false){
 const {level,field,...fields}=state;
 return {runId,level:level.id,round:{...fields,field:[...field]},plan,paid};
}
async function fire(){
 if(!state||!['ready','aiming'].includes(phase)||pendingAction)return;
 if(!state.queue[0]&&!armed){state.outcome='lost';state.reason='Не осталось плодов для цели';result();return;}
 const plan=predict(state,angle,armed||'normal');
 if(!plan.valid||(armed&&!count(armed))){phase='ready';statusText='Наведи бустер на подходящий плод. Ход не потрачен.';update();return;}
 if(armed&&!state.practice[armed]){
  const named=armed, local=state;phase='pending';update();
  if(!await commit({type:'use',key:named,snapshot:snapshot(plan,true)},'use:'+runId+':'+plan.revision)){
   phase='ready';update();return;
  }
  if(local!==state)return;
  state.practice[named]++;
 }
 flight=flying(plan,reduced());phase='flying';aim=null;showLesson=false;statusText='В полёте';update();paint();note(230);last=0;if(document.hidden)pause();else frame=requestAnimationFrame(tick);
}
function tick(t){
 frame=0;if(!state||phase==='paused')return;
 const d=last?Math.min(34,t-last):16;last=t;
 if(flight){
  const prevElapsed=flight.elapsed;
  flight.elapsed+=d;
  for(const bounce of flight.bounces)if(prevElapsed<bounce.at&&bounce.at<=flight.elapsed)note(365,.11,.045);
  if(flight.elapsed>=flight.duration){
   const log=resolve(state,flight.plan);flight=null;phase='resolving';armed='';
   if(log){const n=reduced()?55:360;
    flare=[...log.matched.map(q=>({...q,duration:reduced()?55:230,elapsed:0})),...log.fallen.map(q=>({...q,fall:true,duration:n,elapsed:0})),...log.damaged.map(q=>({...q,chip:true,duration:reduced()?55:175,elapsed:0}))];
    for(const id of log.saved){
     const bird=state.level.chicks.find(b=>b.id===id), anchor=byID.get(bird.anchors[0]);
     flare.push({pos:{x:anchor.x,y:anchor.y+28},type:'chick',rescue:true,duration:n,elapsed:0});
    }
    if(log.saved.length)note(865,.23);else if(log.damaged.length)note(285,.15);else if(log.matched.length)note(700,.18);
   }
   statusText=state.outcome==='won'?'Цель выполнена':'Следующий ход';update();
  }
 }
 flare=flare.filter(f=>(f.elapsed+=d)<f.duration);paint();
 if(flight||flare.length)frame=requestAnimationFrame(tick);
 else if(phase==='resolving'){
  if(state.level===tutorial&&!state.outcome&&state.turn){start(tutorial,false,null,practiceLesson);return;}
  if(state.outcome)result();else{phase='ready';update();paint();if(state.level!==tutorial)commit({type:'round',snapshot:snapshot()},'round:'+runId+':'+state.revision);}
 }
}
function showDefeat(){
 const rest=state.level.goals.map(g=>g.key==='clear'?'Осталось плодов: '+[...state.field.values()].filter(t=>t.kind==='fruit').length:textGoal(g,state)).join(' · ');
 modal(atlasLayer('support','result-cast')+title('Попробуй ещё!')+'<p class="loss-reason">'+state.reason+'</p>'+goalSeal(rest,'pending')+
  '<div class="result-actions">'+btn('restart',icon('repeat')+' Повторить','green')+btn('map','К карте','blue')+'</div>'+
  btn('loss-help','Как играть','wood'),'result','loss');
}
async function result(){
 phase=state.outcome;
 const lesson=state.level===tutorial,won=phase==='won',bonus=!profile.best[state.level.id],oldBest=profile.best[state.level.id]??0;
 if(!won){
  if(!lesson)await commit({type:'round'},'lost:'+runId);
  showDefeat();return;
 }
 if(lesson&&practiceLesson){
  modal(title('Отличный выстрел!')+'<p>Три томата собраны.</p>'+btn('practice-end','К справке','green'),'result','lesson-result');
  note(784,.24);return;
 }
 const c=lesson?{type:'lesson',value:'done'}:{type:'win',level:state.level.id,stars:rating(state)};
 const id='win:'+runId;
 const wasFirst=!oldBest,chapter=chapterEnds[state.level.num], ok=await commit(c,id);const last=state.level.num===levels.length;
 const first=lesson?null:levelReward(state.level.num);
 if(ok&&wasFirst&&chapter){
  const chest=chapterReward(state.level.num);
  const next=chapterLabels[chapterEnds[state.level.num+10]];
  modal(victorySprinkles()+stars(rating(state))+title('Глава пройдена!')+
   '<div class="chapter-emblem">'+atlasLayer('cheer','chapter-cast')+chapterChest()+
   '<p><b>'+chapterLabels[chapter]+'</b> · сундук открыт</p></div>'+
   '<div class="chapter-rewards">'+rewardPair(first.coins,first.seeds,'Первая победа')+rewardPair(chest.coins,chest.seeds,'Сундук главы')+'</div>'+
   '<p class="small">Карточка главы добавлена в коллекцию</p>'+
   (last?'<p>Все главы пройдены.</p>':next?'<p class="next-region">Открыт район: <b>'+next+'</b></p>':'')+
   '<div class="result-actions">'+btn('map',last?'К карте':'В следующий район','green')+btn('farm','На ферму')+'</div>','chapter','win');
  return;
 }
 const nextLabel=lesson?'В первый уровень':last?'К карте':'Дальше';
 const winContent = lesson?title('Отличный выстрел!')+'<p>Три томата собраны.</p>':
   (ok?victorySprinkles():'')+stars(rating(state))+title('Уровень пройден!')+atlasLayer('cheer','result-cast')+
   (!ok?'<p>Награда ещё не записана.</p>':bonus?rewardPair(first.coins,first.seeds,'Первая победа'):'<p class="reward-replay">Повтор не даёт новых монет и семян</p>')+
   goalSeal(state.level.goals.map(g=>textGoal(g,state)).join(' · '))+
   (ok&&rating(state)>oldBest&&oldBest?'<p>Новый рекорд!</p>':'')+
   (last?'<p>'+terminalCaption(state.level.num,levels)+'</p>':'');
 const actions=!ok?'<p role="alert">Не удалось сохранить.</p>'+btn('retry-save','Повторить запись','green')+'<p>Останься на экране, чтобы не потерять результат.</p>':
  '<div class="result-actions">'+(!lesson?btn('restart',icon('repeat')+' Повторить','blue'):'')+
  btn(lesson?'first':last?'map':'advance',nextLabel,'green')+'</div>'+(!lesson&&!last?btn('map','К карте','wood map-return'):'');
 modal(winContent+actions,'result',lesson?'lesson-result':'win');
 note(784,.24);
}
function pause(){
 if(!state||['won','lost','paused','pending'].includes(phase))return;
 if(phase==='aiming')release();oldPhase=phase;phase='paused';cancelAnimationFrame(frame);frame=0;last=0;syncAudio();
 modal(title('Пауза')+btn('resume','Продолжить','green')+btn('restart-check','Начать заново','blue')+btn('exit','К карте')+toggleButtons(),'paused');
}
function resume(){hide(true);phase=oldPhase||'ready';syncAudio();update();paint();if(flight||flare.length){last=0;frame=requestAnimationFrame(tick);}}
function confirm(end){
 if(phase!=='paused'){pause();}
 modal(title(end?'Выйти на карту?':'Начать заново?')+'<p>Текущая попытка закончится.'+(state.level===tutorial?'':' Использованные заряды не возвращаются.')+'</p>'+btn('resume','Остаться','green')+
 btn(end?'discard':'restart',end?'Выйти':'Начать заново'),'confirm');
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state)pause();syncAudio();});
const canDismiss=()=>Boolean(opened&&!['result','chapter','paused','confirm','harvest'].includes(opened));
function dismiss(){
 if(pendingAction)return;
 if(helpFromLoss&&opened==='help'&&state?.outcome==='lost'){
  helpFromLoss=false;showDefeat();
 }else hide(true);
}
dialog.addEventListener('click',e=>{if(e.target===dialog&&canDismiss())dismiss();});
document.addEventListener('keydown',e=>{
 if(e.key==='Tab'&&!dialog.hidden){const a=[...dialog.querySelectorAll('button:not(:disabled)')];if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0]?.focus();}}
 if(e.key!=='Escape'||pendingAction)return;if(opened==='paused'||opened==='confirm')resume();else if(canDismiss())dismiss();else if(opened==='harvest')hide(true);else if(!opened&&scene==='game')pause();else if(!opened&&scene!=='menu')menu();
});
window.addEventListener('popstate',e=>{
 if(canDismiss()&&e.state?.babyl&&e.state.babyl!==scene){
  try{history.pushState({babyl:scene},'');}catch{}
  dismiss();return;
 }
 const keepResult=(phase==='won'||phase==='lost')&&(pendingAction||(phase==='won'&&opened==='result'&&retryAction));
 if(scene==='game'&&state&&(keepResult||!['won','lost'].includes(phase))){
  try{history.pushState({babyl:'game'},'');}catch{}
  if(keepResult)return;
  if(opened==='confirm')resume();else if(opened==='paused')confirm(true);else{if(!dialog.hidden)hide(true);pause();}return;
 }
 if(!['menu','map','farm','harvest','collection','shop'].includes(e.state?.babyl))return;
 fromPop=true;
 if(e.state.babyl==='menu')menu();else if(e.state.babyl==='map')map(currentMapDistrict);else hub(e.state.babyl);
 fromPop=false;
});
main.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-do]');if(!b||b.disabled||pendingAction)return;const [a,arg,slot]=b.dataset.do.split(':');
 if(a==='skin-retry'){const k=visibleSkin();if(k)loadScene(k);return;}
 if(a==='menu'){loadScene('menu');menu();}if(a==='map')map();if(a==='district')map(Number(arg));if(a in names)hub(a,arg);if(a==='close')dismiss();
 if(a==='level')preview(Number(arg));
 if(a==='continue'){
  const recent=profile.resume, l=recent&&levels.find(x=>x.id===recent.level);
  if(l)start(l,false,recent);else preview(unlocked(profile,levels));
 }
 if(a==='pick'){
  const available=profile.boosts[arg]+(levels[prepared].practice?.[arg]??0);
  const choices=b.closest('.pickrow'),info=b.closest('.sheet').querySelector('.boost-help');
  if(!available){info.textContent=boosts[arg].details+' Заряд можно взять в магазине.';return;}
  preArm=preArm===arg?'':arg;
  for(const entry of choices.querySelectorAll('button'))entry.setAttribute('aria-pressed',String(entry.dataset.do==='pick:'+preArm));
  info.textContent=preArm?'Выбрано: '+boosts[arg].title+'. '+boosts[arg].details:'Бустер не выбран. Заряд тратится только после выстрела.';
 }
 if(a==='go'){if(!profile.lesson&&prepared===0)tutorialChoice();else start(levels[prepared],true);}
 if(a==='learn'||a==='practice')start(tutorial,false,null,a==='practice');
 if(a==='practice-end'){menu();help(helpPage);}
 if(a==='skip'&&await commit({type:'lesson',value:'skip'}))start(levels[0]);
 if(a==='first')start(levels[0],true);
 if(a==='advance'&&state){const target=state.level.num;map();preview(target);}
 if(a==='loss-help'){helpFromLoss=true;help(0);}
 if(a==='help')help();if(a==='help-next')help(helpPage+1);if(a==='help-prev')help(helpPage-1);if(a==='settings')settings();
 if(a==='goal'&&state){
  if(state.level.goals.length>2&&phase==='ready'){
   modal(title('Цели уровня')+state.level.goals.map(g=>'<p><b>'+textGoal(g,state)+'</b><br>'+goalInfo[g.key]+'</p>').join('')+btn('close','Закрыть','green'),'goals');
  }else{const notes=state.level.goals.map(g=>goalInfo[g.key]);statusText=notes.join(' ');update();}
 }
 if(a==='toggle'&&await commit({type:'setting',key:arg,value:!profile[arg]})){b.setAttribute('aria-pressed',String(profile[arg]));b.textContent=b.textContent.replace(/: .+$/,': '+(profile[arg]?'да':'нет'));if(arg==='music')music();if(arg==='reduce')main.dataset.reduce=String(profile.reduce);}
 if(a==='pause')pause();if(a==='resume')resume();if(a==='exit')confirm(true);if(a==='restart-check')confirm(false);
 if(a==='discard'&&(state?.level===tutorial||await commit({type:'round'},'discard:'+runId)))map();
 if(a==='restart'&&state){if(state.level!==tutorial&&!(await commit({type:'round'},'discard:'+runId)))return;start(state.level,false,null,practiceLesson);}
 if(a==='retry-save'&&retryAction){if(opened==='result')await result();else{const {cmd,id}=retryAction;if(await commit(cmd,id))hub(scene,hubSub);}}
 if(a==='arm'&&state&&phase==='ready'){
  if(!count(arg)){statusText=boosts[arg].details+' Нет зарядов.';update();return;}
  armed=armed===arg?'':arg;statusText=armed?boosts[armed].details:'Бустер отменён.';if(aim)aim=predict(state,angle,armed||'normal');update();paint();
 }
 if(a==='swap'&&phase==='ready'&&state){swap(state);if(aim)aim=predict(state,angle,armed||'normal');update();paint();note(480);}
 if(a==='plot')plotModal(arg);
 if(a==='expand'){
  const x=expansions[arg];if(!x||!profile.best[x.level]||ownsExpansion(profile,arg))return;
  const enough=profile.coins>=x.coins&&profile.seeds>=x.seeds;
  modal(title(x.title)+'<p>'+(x.crop?'Откроется отдельная грядка: '+allCrops[x.crop].title+'. ':'Откроется вторая площадка для декора. ')+'Цена: '+x.coins+' монет и '+x.seeds+' семян.</p>'+
   (enough?btn('expand-confirm:'+arg,'Открыть','green'):'<p>Не хватает: '+Math.max(0,x.coins-profile.coins)+' монет и '+Math.max(0,x.seeds-profile.seeds)+' семян.</p>')+
   btn('close','Отмена'),'upgrade');
 }
 if(a==='expand-confirm'&&await commit({type:'expand',slot:arg}))hub('farm');
 if(a==='daily')dailyModal();
 if(a==='wallet')modal(title(arg==='coins'?'Как получить монеты':'Как получить семена')+
  '<p>'+(arg==='coins'?'Монеты дают за первый проход, сундуки глав, урожай и ежедневный бонус.':'Семена дают за первую победу, сундуки глав и ежедневный бонус. Если к получению бонуса семена закончились, после уровня 1 бонус даст минимум одно семя. Уровни доступны и без семян.')+
  '</p>'+(arg==='seeds'&&profile.seeds===0?btn('daily','К ежедневному бонусу','green')+btn('map','К уровням','blue'):btn('map','К уровням','green'))+btn('close','Закрыть'),'wallet');
 if(a==='claim'&&await commit({type:'daily'},'bonus:'+Math.floor((Date.now()+36000000)/86400000))){menu();dailyModal();}
 if(a==='decor-dashboard'&&scene==='farm'){
  modal(title('Декор фермы')+farmDecorPanel(profile,btn,lanternOff),'decor-slot');
 }
 if(a==='decor-preview'&&Object.hasOwn(decor,arg)){
  const item=decor[arg], has=profile.owned.includes(arg);
  modal(title(item.title)+'<div class="decor-focus decor-display">'+decorImage(arg)+'<div><p>'+decorDescription(arg)+'</p><small>'+
   (has?decorWhere(profile,arg):'Цена: '+item.price+' монет')+'</small></div></div><p class="small">Только для красоты. На уровни и награды не влияет.</p>'+
   (has?btn('farm','Посмотреть на ферме','green'):btn('buy:'+arg,'Купить','green'))+btn('close','Закрыть'),'decor-preview');
 }
 if(a==='decor-slot'&&Object.hasOwn(decorSlots,arg)&&(arg!=='yard'||ownsExpansion(profile,'yard'))){
  modal(title(decorSlots[arg])+decorPicker(profile,arg,btn,lanternOff),'decor-slot');
 }
 if(a==='decor-light'&&scene==='farm'&&Object.hasOwn(decorSlots,arg)&&slotItem(profile,arg)==='lantern'){
  lanternOff=!lanternOff;
  try{localStorage.setItem(lightKey,lanternOff?'1':'0');}catch{}
  const marker=view.querySelector('button.farm-decoration[data-do="decor-slot:'+arg+'"]');
  if(marker){
   marker.dataset.dim=String(lanternOff);
   marker.querySelector('.decor-art').src=asset('decor-lantern'+(lanternOff?'-off':'')+'.svg');
  }
  modal(title(decorSlots[arg])+decorPicker(profile,arg,btn,lanternOff),'decor-slot');
  dialog.querySelector('[data-do="decor-light:'+arg+'"]')?.focus({preventScroll:true});
 }
 if(a==='decor-place'&&scene==='farm'&&Object.hasOwn(decorSlots,arg)&&(slot==='remove'||Object.hasOwn(decor,slot))){
  if(await commit({type:'equip',slot:arg,key:slot==='remove'?null:slot})){
   hub('farm');
   const marker=view.querySelector('[data-do="decor-slot:'+arg+'"]');
   marker?.focus({preventScroll:true});
  }
 }
 if(a==='buy'){
  const item=boosts[arg]||decor[arg];if(!item)return;
  const enough=profile.coins>=item.price;
  modal(title('Купить: '+item.title+'?')+'<div class="purchase-block">'+(boosts[arg]?picture(arg):decorImage(arg))+'<dl><div><dt>Цена</dt><dd>'+item.price+' монет</dd></div><div><dt>Сейчас</dt><dd>'+profile.coins+'</dd></div><div><dt>'+(enough?'Останется':'Не хватает')+'</dt><dd>'+(enough?profile.coins-item.price:item.price-profile.coins)+'</dd></div></dl></div>'+
    (enough?btn('buy-confirm:'+arg,'Купить','green'):btn('map','К уровням','green'))+btn('close','Отмена'),'buy');
 }
 if(a==='buy-confirm'&&await commit({type:'buy',key:arg}))hub('shop',hubSub);
 if(a==='equip-yard'&&await commit({type:'equip',slot:'yard',key:profile.yardDecor===arg?null:arg}))hub('shop','decor');
 if(a==='equip'&&await commit({type:'equip',key:profile.equipped===arg?null:arg}))hub('shop','decor');
 if(a==='upgrade'){
  const ok=profile.best.L03&&profile.coins>=250&&profile.seeds>=3;
  modal(title('Грядка · уровень 2')+upgradeIllustration()+'<p>Откроется тыква. Цена: 250 монет и 3 семени.</p>'+
    (!profile.best.L03?'<p>Сначала пройди уровень 3.</p>':ok?'<p>Останется: '+(profile.coins-250)+' монет, '+(profile.seeds-3)+' сем.</p>':'<p>Не хватает: '+Math.max(0,250-profile.coins)+' монет и '+Math.max(0,3-profile.seeds)+' сем.</p>')+
    (ok?btn('upgrade-confirm','Улучшить','green'):btn('map','К уровням','green'))+btn('close','Отмена'),'upgrade');
 }
 if(a==='upgrade-confirm'&&await commit({type:'upgrade'}))hub('farm');
 if(a==='plant'){
  const c=allCrops[arg];
  modal(title('Посадить: '+c.title+'?')+'<p>Семян: '+c.price+'. Созреет за '+c.minutes+' мин. Сбор: +'+c.reward+' монет.</p>'+
   (profile.seeds>=c.price?btn('plant-confirm:'+arg+(slot?':'+slot:''),'Посадить','green'):'<p>Не хватает '+(c.price-profile.seeds)+' семян.</p>'+btn('map','К уровням','green'))+btn('close','Отмена'),'plant');
 }
 if(a==='plant-confirm'&&await commit({type:'plant',key:arg,slot}))hub(slot?'harvest':'farm',slot||'');
 if(a==='harvest-one'&&plantAt(profile,arg)){
  const at=plantAt(profile,arg);
  if(await commit({type:'harvest',key:at.id,slot:arg},'harvest:'+at.id)){
   hub(scene==='farm'?'farm':'harvest');modal(title('Урожай собран')+'<div class="harvest-loot">'+picture(at.type)+'<b>'+allCrops[at.type].title+'</b></div>'+'<div class="crop-banked"><i class="coin" aria-hidden="true"></i><strong>+'+at.reward+'</strong> монет</div>'+btn('collection','В коллекцию','green')+btn('close','Готово'),'harvest','harvest-reward');
  }
 }
 if(a==='collection-award'&&scene==='collection'&&await commit({type:'collection-award',key:arg},'collection-award:'+arg)){
  hub('collection',hubSub);
  view.querySelector('[data-award="'+arg+'"]')?.focus({preventScroll:true});
 }
 if(a==='chapter-card'){
  const card=releasedChapters(levels).find(k=>k.id===arg);if(!card)return;
  const earned=profile.collection['chapter:'+arg];
  modal(title(card.label)+(earned!=null?chapterPicture(card,'chapter-card-art')+
   '<p>Редкая карточка · первое прохождение уровня '+card.end+'</p><p>Получена '+new Date(earned).toLocaleDateString('ru-RU')+'</p>':
   '<p>Закрыто · пройди уровень '+card.end+'.</p>')+btn('close','Закрыть','green'),'card');
 }
 if(a==='card'){
  const t=profile.collection[arg];
  modal(title(allCrops[arg].title)+(t?picture(arg)+'<p>Открыто первым сбором · '+new Date(t).toLocaleDateString('ru-RU')+'</p>':'<p>Собери первый урожай.</p>'+btn('farm','На ферму','green'))+btn('close','Закрыть'),'card');
 }
});
setInterval(()=>{
 if(document.hidden)return;
 const t=Date.now();
 if(scene==='farm'||scene==='harvest')refreshGarden(view,slot=>plantAt(profile,slot),t);
 if(opened==='plot')refreshGarden(dialog,()=>plantAt(profile,plotSlot),t);
 for(const el of view.querySelectorAll('[data-farm-ripe]')){
  if(+el.dataset.farmRipe>t)continue;
  el.removeAttribute('data-farm-ripe');
  const action=el.querySelector('[data-do^=plot]');
  el.querySelector('p').textContent='Готово · '+allCrops[plantAt(profile,el.dataset.slot).type].title;
  action.textContent='Открыть готовую грядку';
 }
 for(const el of document.querySelectorAll('[data-clock]')){
  if(+el.dataset.clock>t)el.textContent=timeLeft(+el.dataset.clock);
  else if(opened==='plot'){plotModal(plotSlot);break;}
  else if(scene==='harvest'&&dialog.hidden){hub('harvest',hubSub);break;}
 }
},1000);
try{history.replaceState({babyl:'menu'},'');}catch{}
menu();(window.requestIdleCallback||window.setTimeout)(()=>warmLite('map'));
