import Phaser from 'phaser';
import {center,fieldWidth,pointAt,R,shooter,traceShot} from '../core/trajectory.ts';
import type {Point} from '../core/trajectory.ts';
import type {MatchType} from '../core/grid.ts';
import {LEVELS,ZONES} from '../levels/levels.ts';
import {start,swap,fire,settle,arm,targetBooster,shotTrace} from '../gameplay/session.ts';
import type {State,TargetBooster,Special} from '../gameplay/session.ts';
import {begin,claim,totalStars,unlocked,consumeBooster} from '../meta/campaign.ts';
import {visualEvents} from '../gameplay/visualEvents.ts';
import {objectiveText} from '../gameplay/objectives.ts';
import {BOOSTERS,BOOSTER_CATALOG} from '../meta/inventory.ts';
import type {Booster} from '../meta/inventory.ts';
import {CROPS,skinTexture} from '../meta/farm.ts';
import {asset,assetUrl,FIELD_IDS,fieldAssetId} from '../assets/catalog.ts';
import {lessonFor} from '../ui/tutorial.ts';
import {FarmHub} from '../ui/FarmHub.ts';
import type {Screen} from '../ui/FarmHub.ts';
import type {Campaign} from '../meta/campaign.ts';
import {AD_DAILY_COINS,AD_WIN_COINS,localDay,adDailyAvailable,adWinAvailable,claimAdDaily,claimAdWin} from '../meta/rewards.ts';
import {GameAudio} from '../services/GameAudio.ts';
import {campaignStore} from '../services/campaignStore.ts';
const TYPES:MatchType[]=['red','green','yellow','purple','orange'];
const NAMES:Record<MatchType,string>={red:'Красный',green:'Зелёный',yellow:'Жёлтый',purple:'Фиолетовый',orange:'Оранжевый'};
export class PlayScene extends Phaser.Scene{
  private levelIndex=0;
  private state:State=start(LEVELS[0]);
  private graphics!:Phaser.GameObjects.Graphics;
  private target:Point={x:160,y:150};
  private pointerId:number|null=null;
  private travel=0;
  private paused=false;
  private targetMode:TargetBooster|null=null;
  private adRunning=false;
  private adMessage='';
  private disposed=false;
  private audio=new GameAudio();
  private store=campaignStore();
  private campaign=this.store.load();
  private attempt=0;
  private storageOK=true;
  private sprites:Phaser.GameObjects.Image[]=[];
  private used=0;
  private fieldBackground!:Phaser.GameObjects.Image;
  private cannon!:Phaser.GameObjects.Image;
  private mapButtons:HTMLButtonElement[]=[];
  private hub!:FarmHub;
  private effects=new Set<Phaser.GameObjects.Image|Phaser.GameObjects.Arc|Phaser.GameObjects.Text>();
  private reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  private earned={coins:0,seeds:0};
  private layoutFrame=0;
  private layoutObserver?:ResizeObserver;
  private syncField=()=>{
    cancelAnimationFrame(this.layoutFrame);
    this.layoutFrame=requestAnimationFrame(()=>{
      if(this.hub.current()!=='game')return;
      const host=document.querySelector<HTMLElement>('#game')!;
      if(!host.clientWidth||!host.clientHeight)return;
      this.pointerId=null;
      this.scale.setParentSize(host.clientWidth,host.clientHeight);
      this.scale.updateBounds();
      this.drawBoard();
    });
  };
  constructor(){super('play');}
  preload(){
    const ids=[...TYPES.map(type=>'bubble_'+type),...CROPS.map(id=>'skin_'+id),...FIELD_IDS,'ice_overlay','cannon_base','cannon_barrel','booster_bomb','booster_rainbow','booster_beam','obstacle_crate','obstacle_animal','obstacle_weed','obstacle_weed_damaged'];
    for(const id of ids){const a=asset(id);if(a.type==='svg')this.load.svg(id,assetUrl(id),{width:a.width,height:a.height});else this.load.image(id,assetUrl(id));}
  }
  create(){
    for(const img of document.querySelectorAll<HTMLImageElement>('img[data-asset]')){if(img.dataset.asset)img.src=assetUrl(img.dataset.asset);}
    for(const id of BOOSTERS){const img=document.querySelector<HTMLImageElement>('#'+id+' img');if(img)img.src=assetUrl('booster_'+id);}
    this.fieldBackground=this.add.image(160,230,FIELD_IDS[0]).setDisplaySize(320,460).setDepth(-10);
    // Slight darkening behind the grid increases readability against scenery.
    this.add.rectangle(160,176,320,352,0x183e54,.12).setDepth(-9);
    this.add.image(160,430,'cannon_base').setDisplaySize(78,78);
    this.cannon=this.add.image(160,420,'cannon_barrel').setDisplaySize(60,60).setOrigin(.5,.69);
    this.levelIndex=Math.max(0,LEVELS.findIndex(l=>unlocked(this.campaign,l.id)&&!this.campaign.best[String(l.id)]));
    if(LEVELS.every(l=>this.campaign.best[String(l.id)]))this.levelIndex=LEVELS.length-1;
    this.state=start(LEVELS[this.levelIndex],this.campaign.inventory);this.newAttempt();
    const map=document.querySelector<HTMLElement>('#campaign')!;
    map.replaceChildren();
    let zonePath:HTMLElement;
    this.mapButtons=LEVELS.map((l,i)=>{
      const zone=l.zone??1;
      if(i===0||zone!==(LEVELS[i-1].zone??1)){
        const area=document.createElement('section');area.className='zone-card';area.dataset.zone=String(zone);
        const heading=document.createElement('h3');heading.className='zone-heading';heading.textContent=ZONES.find(z=>z.id===zone)?.name??'';
        const scenery=document.createElement('img');scenery.className='zone-scenery';scenery.src=assetUrl(fieldAssetId(zone));scenery.alt='';
        const progress=document.createElement('p');progress.className='zone-progress';
        zonePath=document.createElement('div');zonePath.className='zone-path';
        area.append(scenery,heading,progress,zonePath);map.append(area);
      }
      const b=document.createElement('button');b.type='button';b.className='level-node';
      b.dataset.level=String(l.id);
      b.addEventListener('click',()=>{if(!unlocked(this.campaign,l.id)||this.state.phase==='flying')return;this.hub.show('game');if(i!==this.levelIndex||this.state.phase==='won'||this.state.phase==='lost'){this.levelIndex=i;this.resetLevel();}});
      zonePath.append(b);return b;
    });

    this.graphics=this.add.graphics().setDepth(2);
    this.hub=new FarmHub(()=>this.campaign,(c:Campaign)=>{if(c!==this.campaign){this.audio.play('reward');this.campaign=c;this.state={...this.state,boosters:{...c.inventory}};this.storageOK=this.store.save(c);this.refresh();}},(screen:Screen)=>{
      this.pointerId=null;
      if(screen!=='game'){this.clearEffects();this.targetMode=null;this.state=arm(this.state,null);}
      if(screen==='game')this.syncField();
    });
    const legalBacks=[...document.querySelectorAll<HTMLButtonElement>('[data-legal-back]')];
    const onLegalBack=()=>this.hub.backFromLegal();for(const b of legalBacks)b.addEventListener('click',onLegalBack);
    const adDaily=document.querySelector<HTMLButtonElement>('#ad-daily')!,adWin=document.querySelector<HTMLButtonElement>('#ad-win')!;
    const onDailyAd=()=>void this.rewardAd('daily'),onWinAd=()=>void this.rewardAd('win');
    adDaily.addEventListener('click',onDailyAd);adWin.addEventListener('click',onWinAd);
    const sliders=(['music','effects'] as const).map(channel=>{
      const input=document.querySelector<HTMLInputElement>('#audio-'+channel)!;
      const output=document.querySelector<HTMLOutputElement>('#audio-'+channel+'-value')!;
      input.value=String(Math.round(this.audio.current()[channel]*100));output.value=input.value+'%';
      const handler=()=>{this.audio.set(channel,Number(input.value)/100);output.value=input.value+'%';if(channel==='effects')this.audio.play('pop');};
      input.addEventListener('change',handler);input.addEventListener('input',handler);
      return {input,handler};
    });
    this.layoutObserver=new ResizeObserver(this.syncField);
    this.layoutObserver.observe(document.querySelector<HTMLElement>('#game')!);
    window.addEventListener('resize',this.syncField);
    window.addEventListener('orientationchange',this.syncField);
    const navButtons=[...document.querySelectorAll<HTMLButtonElement>('[data-nav]')];
    const onNav=(e:Event)=>{if(this.adRunning||this.state.phase==='flying')return;const b=e.currentTarget as HTMLButtonElement;this.hub.show(b.dataset.nav as Screen);};
    for(const b of navButtons)b.addEventListener('click',onNav);
    const swapBtn=document.querySelector<HTMLButtonElement>('#swap')!;
    const retry=document.querySelector<HTMLButtonElement>('#retry')!;
    const next=document.querySelector<HTMLButtonElement>('#next')!;
    const pause=document.querySelector<HTMLButtonElement>('#pause')!;
    const tools=BOOSTERS.map(id=>({id,button:document.querySelector<HTMLButtonElement>('#'+id)!}));
    const toggle=(id:Booster)=>{
      if(this.state.phase!=='ready'||this.paused||this.state.boosters[id]<=0)return;
      if(id==='shovel'||id==='tractor'||id==='harvest'){
        this.targetMode=this.targetMode===id?null:id;this.state=arm(this.state,null);
      }else{this.targetMode=null;this.state=arm(this.state,id as Special);}
      this.pointerId=null;this.refresh();
    };
    const toolHandlers=tools.map(({id,button})=>{const handler=()=>toggle(id);button.addEventListener('click',handler);return {button,handler};});
    const onSwap=()=>{if(!this.paused){const next=swap(this.state);if(next!==this.state)this.audio.play('swap');this.state=next;this.refresh();}};
    const onRetry=()=>this.resetLevel();
    const onNext=()=>{if(this.state.phase==='won'&&this.levelIndex<LEVELS.length-1){this.levelIndex++;this.resetLevel();}};
    const onPause=()=>{if(this.state.phase==='won'||this.state.phase==='lost')return;this.paused=!this.paused;this.pointerId=null;this.refresh();};
    const onDown=(p:Phaser.Input.Pointer)=>{
      if(this.adRunning||this.hub.current()!=='game'||this.state.phase!=='ready'||this.paused||this.pointerId!==null||p.y>=shooter(this.state.grid).y-12)return;
      this.pointerId=p.id;this.target={x:p.x,y:p.y};this.drawBoard();
    };
    const onMove=(p:Phaser.Input.Pointer)=>{
      if(this.hub.current()!=='game'||this.state.phase!=='ready'||this.paused)return;
      if(this.pointerId===p.id||(!p.isDown&&p.id===0)){this.target={x:p.x,y:p.y};this.drawBoard();}
    };
    const onUp=(p:Phaser.Input.Pointer)=>{
      if(this.pointerId!==p.id)return;this.pointerId=null;
      if(this.paused||p.y>=shooter(this.state.grid).y-12||p.x<0||p.x>fieldWidth(this.state.grid)||p.y<0)return;
      this.target={x:p.x,y:p.y};
      if(this.targetMode){
        for(const k of this.state.grid.cells.keys()){
          const [row,col]=k.split(':').map(Number),pos=center({row,col});
          if(Math.hypot(pos.x-p.x,pos.y-p.y)<=R){const next=targetBooster(this.state,this.targetMode,{row,col});if(next!==this.state){this.acceptAction(next);this.targetMode=null;}break;}
        }
      }else{this.acceptAction(fire(this.state,this.target));this.travel=0;}
      this.refresh();
    };
    const cancel=()=>{this.pointerId=null;};
    const updateBounds=()=>this.scale.updateBounds();
    window.addEventListener('scroll',updateBounds,{passive:true,capture:true});
    const onKey=(e:KeyboardEvent)=>{
      if(this.hub.current()!=='game'||e.repeat||this.paused||this.state.phase!=='ready')return;
      if(e.target instanceof HTMLElement&&['BUTTON','A','INPUT'].includes(e.target.tagName))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.target={x:Math.max(-320,Math.min(640,this.target.x+(e.key==='ArrowLeft'?-15:15))),y:150};this.drawBoard();}
      if(e.key===' '&&!this.targetMode){e.preventDefault();this.acceptAction(fire(this.state,this.target));this.travel=0;this.refresh();}
    };
    swapBtn.addEventListener('click',onSwap);retry.addEventListener('click',onRetry);next.addEventListener('click',onNext);pause.addEventListener('click',onPause);
    this.input.on('pointerdown',onDown);this.input.on('pointermove',onMove);this.input.on('pointerup',onUp);this.input.on('pointerupoutside',cancel);
    window.addEventListener('blur',cancel);window.addEventListener('keydown',onKey);
    this.game.canvas.addEventListener('touchcancel',cancel);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      this.disposed=true;this.audio.dispose();for(const b of legalBacks)b.removeEventListener('click',onLegalBack);adDaily.removeEventListener('click',onDailyAd);adWin.removeEventListener('click',onWinAd);for(const {input,handler} of sliders){input.removeEventListener('input',handler);input.removeEventListener('change',handler);}
      this.clearEffects();this.layoutObserver?.disconnect();cancelAnimationFrame(this.layoutFrame);
      window.removeEventListener('resize',this.syncField);window.removeEventListener('orientationchange',this.syncField);
      for(const b of navButtons)b.removeEventListener('click',onNav);
      for(const {button,handler} of toolHandlers)button.removeEventListener('click',handler);
      swapBtn.removeEventListener('click',onSwap);retry.removeEventListener('click',onRetry);next.removeEventListener('click',onNext);pause.removeEventListener('click',onPause);
      this.input.off('pointerdown',onDown);this.input.off('pointermove',onMove);this.input.off('pointerup',onUp);this.input.off('pointerupoutside',cancel);
      window.removeEventListener('scroll',updateBounds,true);
      window.removeEventListener('blur',cancel);window.removeEventListener('keydown',onKey);this.game.canvas.removeEventListener('touchcancel',cancel);
    });
    this.store.onChange(()=>{if(this.disposed)return;document.querySelector<HTMLElement>('#save-state')!.textContent=this.store.message(this.storageOK);this.renderAds();});
    this.refresh();this.hub.show('home');
  }
  private renderAds(){
    const available=!!this.store.rewardPlatform()&&this.storageOK&&!this.adRunning;
    const daily=document.querySelector<HTMLButtonElement>('#ad-daily')!,win=document.querySelector<HTMLButtonElement>('#ad-win')!;
    daily.hidden=!this.store.rewardPlatform();daily.disabled=!available||!adDailyAvailable(this.campaign,localDay());
    daily.textContent='Смотреть рекламу · +'+AD_DAILY_COINS+' монет';
    win.hidden=!this.store.rewardPlatform()||this.state.phase!=='won'||this.earned.coins!==100||!adWinAvailable(this.campaign,this.attempt);
    win.disabled=!available||win.hidden;win.textContent='Смотреть рекламу · +'+AD_WIN_COINS+' монет';
    for(const p of document.querySelectorAll<HTMLElement>('.ad-message'))p.textContent=this.adMessage;
  }
  private async rewardAd(kind:'daily'|'win'){
    const vk=this.store.rewardPlatform(),day=localDay(),attempt=this.attempt;
    if(this.disposed||this.adRunning||!this.storageOK||!vk||document.hidden)return;
    if(kind==='daily'?(this.hub.current()!=='rewards'||!adDailyAvailable(this.campaign,day)):(this.hub.current()!=='game'||this.state.phase!=='won'||this.earned.coins!==100||!adWinAvailable(this.campaign,attempt)))return;
    this.adRunning=true;this.adMessage='';this.pointerId=null;
    const app=document.querySelector<HTMLElement>('#app')!,overlay=document.querySelector<HTMLElement>('#ad-overlay')!;
    app.inert=true;overlay.hidden=false;this.audio.setAdActive(true);this.renderAds();
    try{
     const result=await vk.showRewarded();
     if(this.disposed)return;
     if(result==='rewarded'){
      const next=kind==='daily'?claimAdDaily(this.campaign,day,true):claimAdWin(this.campaign,attempt,true);
      if(next!==this.campaign){
       this.campaign=next;this.storageOK=this.store.save(next);
       this.adMessage=this.storageOK?'Бонус получен.':'Бонус получен, но сохранение недоступно.';
      }else this.adMessage='Бонус уже получен или больше недоступен.';
     }else this.adMessage=result==='unavailable'?'Реклама сейчас недоступна.':result==='cancelled'?'Просмотр не завершён. Бонус не начислен.':'Не удалось завершить показ. Бонус не начислен.';
    }finally{
     app.inert=false;overlay.hidden=true;this.adRunning=false;this.audio.setAdActive(false);
     if(!this.disposed){this.refresh();if(this.adMessage==='Бонус получен.')this.audio.play('reward');}
    }
  }
  private acceptAction(next:State){
    if(next===this.state)return;
    const spent=Object.keys(next.boosters).some(k=>next.boosters[k as keyof typeof next.boosters]!==this.state.boosters[k as keyof typeof next.boosters]);
    if(spent){
      const c=consumeBooster(this.campaign,this.attempt,next.boosters);
      if(c===this.campaign)return;
      // Debit immediately on accepted launch/action, never during aiming or settlement.
      this.campaign=c;this.storageOK=this.store.save(c);
    }
    const previous=this.state;this.state=next;
    if(next.phase==='flying'&&previous.phase!=='flying')this.audio.play('shot');
    if(next.grid!==previous.grid)this.animateTransition(previous,next);
  }
  private clearEffects(){
    for(const obj of this.effects){this.tweens.killTweensOf(obj);obj.destroy();}
    this.effects.clear();
  }
  private animateTransition(before:State,after:State){
    const events=visualEvents(before.grid,after.grid,after.lastFallenKeys);
    if(after.phase==='won'&&before.phase!=='won')this.audio.play('win');
    else if(after.phase==='lost'&&before.phase!=='lost')this.audio.play('lost');
    else if(events.some(e=>e.kind==='thaw'))this.audio.play('ice');
    else if(events.some(e=>e.kind==='fall'))this.audio.play('fall');
    else if(events.some(e=>e.kind==='damage'))this.audio.play('damage');
    else if(events.some(e=>e.kind==='pop'))this.audio.play('pop');
    else this.audio.play('hit');
    if(!events.length)return;
    const host=document.querySelector<HTMLElement>('#game')!;
    host.dataset.lastEffects=events.map(e=>e.kind).join(',');
    if(this.reducedMotion.matches)return;
    const limit=72;
    const add=(obj:Phaser.GameObjects.Image|Phaser.GameObjects.Arc|Phaser.GameObjects.Text,config:{x?:number;y?:number;angle?:number;alpha?:number;scaleX?:number;scaleY?:number;duration:number;ease:string})=>{
      if(this.effects.size>=limit){obj.destroy();return;}
      this.effects.add(obj);
      this.tweens.add({...config,targets:obj,onComplete:()=>{this.effects.delete(obj);obj.destroy();}});
    };
    const colors:Record<MatchType,number>={red:0xff6e53,green:0x9de653,yellow:0xffdf58,orange:0xffa245,purple:0xd9a5ff};
    for(const e of events){
      const texture=e.bubble.obstacle?'obstacle_'+e.bubble.obstacle+(e.bubble.obstacle==='weed'&&e.bubble.weedHp===1?'_damaged':''):skinTexture(this.campaign.farm,e.bubble.type);
      if(e.kind==='fall'||e.kind==='pop'){
        const ghost=this.add.image(e.x,e.y,texture).setDisplaySize(38,38).setDepth(4);
        add(ghost,e.kind==='fall'?{y:Math.min(485,e.y+120),angle:35,alpha:0,duration:420,ease:'Quad.easeIn'}:{scaleX:ghost.scaleX*1.3,scaleY:ghost.scaleY*1.3,alpha:0,duration:180,ease:'Quad.easeOut'});
      }
      const color=e.kind==='thaw'?0xb9f2ff:e.kind==='damage'?0xe2d58a:colors[e.bubble.type];
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3+e.y*.01;
        const spark=this.add.circle(e.x,e.y,e.kind==='thaw'?3.2:2.8,color,.95).setDepth(5);
        add(spark,{x:e.x+Math.cos(a)*28,y:e.y+Math.sin(a)*28,alpha:0,scaleX:.35,scaleY:.35,duration:260,ease:'Quad.easeOut'});
      }
    }
    if(after.combo>1){
      const label=this.add.text(160,370,'Комбо ×'+after.combo,{fontFamily:'system-ui,sans-serif',fontSize:'18px',fontStyle:'bold',color:'#fff4b7',stroke:'#55311b',strokeThickness:4}).setOrigin(.5).setDepth(6);
      add(label,{y:345,alpha:0,duration:500,ease:'Quad.easeOut'});
    }
  }
  private newAttempt(){const a=begin(this.campaign);this.campaign=a.campaign;this.attempt=a.attempt;this.storageOK=this.store.save(this.campaign);}
  private resetLevel(){this.clearEffects();this.earned={coins:0,seeds:0};delete document.querySelector<HTMLElement>('#game')!.dataset.lastEffects;this.state=start(LEVELS[this.levelIndex],this.campaign.inventory);this.newAttempt();this.travel=0;this.pointerId=null;this.paused=false;this.targetMode=null;this.target={x:160,y:150};this.refresh();}
  update(_time:number,delta:number){
    if(this.paused||this.state.phase!=='flying'||!this.state.flight)return;
    this.travel+=Math.min(delta,50)*0.75;
    if(this.travel>=this.state.flight.trace.length){const before=this.state;this.state=settle(before);this.animateTransition(before,this.state);this.refresh();}
    else this.drawBoard();
  }
  private sprite(x:number,y:number,texture:string,r:number,depth=1){
    let s=this.sprites[this.used];if(!s){s=this.add.image(x,y,texture).setDepth(1);this.sprites.push(s);}
    this.used++;
    if(s.texture.key!==texture)s.setTexture(texture);
    if(s.x!==x||s.y!==y)s.setPosition(x,y);
    if(s.displayWidth!==r*2||s.displayHeight!==r*2)s.setDisplaySize(r*2,r*2);
    if(s.depth!==depth)s.setDepth(depth);
    if(!s.visible)s.setVisible(true);
  }
  private bubble(x:number,y:number,type:MatchType,r=R-1){this.sprite(x,y,skinTexture(this.campaign.farm,type),r);}
  private projectile(x:number,y:number,type:MatchType,special:string|null){
    if(special)this.sprite(x,y,'booster_'+special,R-1);else this.bubble(x,y,type);
  }
  private drawBoard(){
    const g=this.graphics,s=this.state;g.clear();this.used=0;
    g.lineStyle(2,0xffd782,.6).lineBetween(0,center({row:9,col:0}).y+R,320,center({row:9,col:0}).y+R);
    for(const [k,b] of s.grid.cells){const [row,col]=k.split(':').map(Number);const p=center({row,col});if(b.obstacle)this.sprite(p.x,p.y,'obstacle_'+b.obstacle+(b.obstacle==='weed'&&b.weedHp===1?'_damaged':''),R-1);else this.bubble(p.x,p.y,b.type);if(b.ice)this.sprite(p.x,p.y,'ice_overlay',R-1,1.5);}
    if(s.phase==='ready'&&!this.paused&&!this.targetMode){
      const trace=shotTrace(s,this.target);
      g.fillStyle(0xfff0a8,.9);
      for(let d=12;d<trace.length;d+=14){const p=pointAt(trace,d);g.fillCircle(p.x,p.y,2.7);}
      if(trace.cell&&s.armed!=='beam'){const p=center(trace.cell);g.lineStyle(2,0xffef99,.8).strokeCircle(p.x,p.y,R-2);}
    }
    const p=shooter(s.grid);
    if(s.phase==='ready'&&!this.paused){const dx=this.target.x-p.x,dy=Math.min(-1,this.target.y-p.y);this.cannon.setRotation(Math.max(-1.35,Math.min(1.35,Math.atan2(dx,-dy))));}
    if(s.current&&s.phase!=='flying'){this.projectile(p.x,p.y,s.current,s.armed);if(s.armed)g.lineStyle(4,s.armed==='bomb'?0xffa329:0xd9a5ff,1).strokeCircle(p.x,p.y,R+3);}
    if(s.next)this.bubble(p.x+62,p.y+5,s.next,15);
    if(s.flight){const pos=pointAt(s.flight.trace,this.travel);this.projectile(pos.x,pos.y,s.flight.type,s.flight.special);if(s.flight.special)g.lineStyle(4,s.flight.special==='bomb'?0xffa329:0xd9a5ff,1).strokeCircle(pos.x,pos.y,R+3);}
    for(let i=this.used;i<this.sprites.length;i++)if(this.sprites[i].visible)this.sprites[i].setVisible(false);
    if(this.paused)g.fillStyle(0x000000,.4).fillRect(0,0,320,460);
  }
  private refresh(){
    const s=this.state;const field=fieldAssetId(s.level.zone);if(this.fieldBackground.texture.key!==field)this.fieldBackground.setTexture(field).setDisplaySize(320,460);document.querySelector<HTMLElement>('#game')!.dataset.field=field;if(s.phase==='won'){const next=claim(this.campaign,this.attempt,s.level.id,s.stars,s.score);if(next!==this.campaign){this.earned={coins:next.coins-this.campaign.coins,seeds:next.seeds-this.campaign.seeds};this.campaign=next;this.storageOK=this.store.save(next);}}this.drawBoard();
    document.querySelector<HTMLElement>('#coin-value')!.textContent=String(this.campaign.coins);
    document.querySelector<HTMLElement>('#star-value')!.textContent=String(totalStars(this.campaign));
    document.querySelector<HTMLElement>('#seed-value')!.textContent=String(this.campaign.seeds);
    document.querySelector<HTMLElement>('#save-state')!.textContent=this.store.message(this.storageOK);
    this.mapButtons.forEach((b,i)=>{const l=LEVELS[i],best=this.campaign.best[String(l.id)];b.disabled=!unlocked(this.campaign,l.id)||s.phase==='flying';b.setAttribute('aria-current',i===this.levelIndex?'true':'false');b.textContent='';const number=document.createElement('strong');number.textContent=String(l.id);const label=document.createElement('span');label.textContent=best?'★'.repeat(best.stars)+'☆'.repeat(3-best.stars):unlocked(this.campaign,l.id)?'Играть':'Закрыт';b.append(number,label);b.dataset.state=best?'won':unlocked(this.campaign,l.id)?'open':'locked';b.setAttribute('aria-label','Уровень '+l.id+' — '+l.name+', '+label.textContent);});
    for(const area of document.querySelectorAll<HTMLElement>('.zone-card')){
      const list=LEVELS.filter(l=>(l.zone??1)===Number(area.dataset.zone));
      const won=list.filter(l=>this.campaign.best[String(l.id)]).length;
      area.querySelector<HTMLElement>('.zone-progress')!.textContent=won+' / '+list.length+' пройдено';
    }
    document.querySelector<HTMLElement>('#level')!.textContent='Уровень '+s.level.id+' — '+s.level.name;
    document.querySelector<HTMLElement>('#zone')!.textContent=ZONES.find(z=>z.id===(s.level.zone??1))?.name??'';
    document.querySelector<HTMLElement>('#stats')!.textContent='Выстрелы: '+s.shots+' · Очки: '+s.score+' · Осталось: '+s.grid.cells.size;
    document.querySelector<HTMLElement>('#objective')!.textContent=objectiveText(s.level.objective,s.grid,s.progress);
    const message=this.paused?'Пауза':s.phase==='won'?'Уровень пройден! '+'★'.repeat(s.stars)+'☆'.repeat(3-s.stars):s.phase==='lost'?'Попробуйте ещё раз.':s.phase==='flying'?'Выстрел…':s.lastPopped?'Совпало: '+s.lastPopped+' · Упало: '+s.lastFallen+' · Комбо ×'+s.combo:(lessonFor(s.level.id,!this.campaign.best[String(s.level.id)],s.shots===s.level.shots)??'Прицельтесь и отпустите. '+objectiveText(s.level.objective,s.grid,s.progress));
    document.querySelector<HTMLElement>('#status')!.textContent=!this.paused&&s.phase==='ready'?(this.targetMode?({shovel:'Выберите пузырь',tractor:'Выберите пузырь в нужном ряду',harvest:'Выберите овощ нужного цвета'}[this.targetMode])+'. Повторный тап по кнопке отменяет.':s.armed==='bomb'?'Тыква: прицельтесь для взрыва соседних пузырей.':s.armed==='rainbow'?'Радуга: примет цвет пузыря при попадании.':s.armed==='beam'?'Солнечный луч: прицельтесь сквозь пузыри.':message):message;
    const result=document.querySelector<HTMLElement>('#level-result')!;
    result.hidden=s.phase!=='won'&&s.phase!=='lost';
    if(!result.hidden){
      result.dataset.outcome=s.phase;
      result.querySelector<HTMLElement>('.result-title')!.textContent=s.phase==='won'?'Урожай собран!':'Ещё одна попытка';
      result.querySelector<HTMLElement>('.result-stars')!.textContent=s.phase==='won'?'★'.repeat(s.stars)+'☆'.repeat(3-s.stars):'';
      result.querySelector<HTMLElement>('.result-score')!.textContent='Очки: '+s.score;
      result.querySelector<HTMLElement>('.result-reward')!.textContent=s.phase==='won'?'Получено: '+this.earned.coins+' монет · '+this.earned.seeds+' семян':'Попробуйте другую последовательность выстрелов. Прогресс фермы сохранён.';
    }
    for(const id of BOOSTERS){
      const b=document.querySelector<HTMLButtonElement>('#'+id)!;
      b.disabled=s.phase!=='ready'||this.paused||s.boosters[id]<=0;
      b.setAttribute('aria-pressed',String(this.targetMode===id||s.armed===id));
      b.querySelector('span')!.textContent=({shovel:'Лопата',bomb:'Тыква',rainbow:'Радуга',tractor:'Трактор',beam:'Луч',harvest:'Сбор'}[id])+' · '+s.boosters[id];
    }
    const swapBtn=document.querySelector<HTMLButtonElement>('#swap')!;swapBtn.disabled=s.phase!=='ready'||this.paused||!s.next||!!s.armed||!!this.targetMode;swapBtn.textContent='Обмен: '+(s.next?NAMES[s.next]:'—');
    document.querySelector<HTMLButtonElement>('#retry')!.disabled=s.phase==='flying';
    document.querySelector<HTMLButtonElement>('#next')!.disabled=s.phase!=='won'||this.levelIndex===LEVELS.length-1;
    const pause=document.querySelector<HTMLButtonElement>('#pause')!;pause.disabled=s.phase==='won'||s.phase==='lost';pause.textContent=this.paused?'Продолжить':'Пауза';
    this.hub.setBusy(s.phase==='flying'||this.adRunning);this.hub.render();this.renderAds();
  }
}
