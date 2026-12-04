import Phaser from 'phaser';
import {center,fieldWidth,pointAt,R,shooter,traceShot} from '../core/trajectory.ts';
import type {Point} from '../core/trajectory.ts';
import type {MatchType} from '../core/grid.ts';
import {LEVELS} from '../levels/levels.ts';
import {start,swap,fire,settle,arm,shovel} from '../gameplay/session.ts';
import type {State} from '../gameplay/session.ts';
const COLORS:Record<MatchType,number>={red:0xd64736,green:0x62a944,yellow:0xe9ba2a,purple:0x9062bb,orange:0xee8b2c};
const NAMES:Record<MatchType,string>={red:'Красный',green:'Зелёный',yellow:'Жёлтый',purple:'Фиолетовый',orange:'Оранжевый'};
export class PlayScene extends Phaser.Scene{
  private levelIndex=0;
  private state:State=start(LEVELS[0]);
  private graphics!:Phaser.GameObjects.Graphics;
  private target:Point={x:160,y:150};
  private pointerId:number|null=null;
  private travel=0;
  private paused=false;
  private shovelMode=false;
  constructor(){super('play');}
  create(){
    this.graphics=this.add.graphics();
    const swapBtn=document.querySelector<HTMLButtonElement>('#swap')!;
    const retry=document.querySelector<HTMLButtonElement>('#retry')!;
    const next=document.querySelector<HTMLButtonElement>('#next')!;
    const pause=document.querySelector<HTMLButtonElement>('#pause')!;
    const tools={shovel:document.querySelector<HTMLButtonElement>('#shovel')!,bomb:document.querySelector<HTMLButtonElement>('#bomb')!,rainbow:document.querySelector<HTMLButtonElement>('#rainbow')!};
    const toggleShovel=()=>{this.shovelMode=!this.shovelMode;this.state=arm(this.state,null);this.pointerId=null;this.refresh();};
    const toggleBomb=()=>{this.shovelMode=false;this.state=arm(this.state,'bomb');this.pointerId=null;this.refresh();};
    const toggleRainbow=()=>{this.shovelMode=false;this.state=arm(this.state,'rainbow');this.pointerId=null;this.refresh();};
    tools.shovel.addEventListener('click',toggleShovel);tools.bomb.addEventListener('click',toggleBomb);tools.rainbow.addEventListener('click',toggleRainbow);
    const onSwap=()=>{if(!this.paused){this.state=swap(this.state);this.refresh();}};
    const onRetry=()=>this.resetLevel();
    const onNext=()=>{if(this.state.phase==='won'&&this.levelIndex<LEVELS.length-1){this.levelIndex++;this.resetLevel();}};
    const onPause=()=>{if(this.state.phase==='won'||this.state.phase==='lost')return;this.paused=!this.paused;this.pointerId=null;this.refresh();};
    const onDown=(p:Phaser.Input.Pointer)=>{
      if(this.state.phase!=='ready'||this.paused||this.pointerId!==null||p.y>=shooter(this.state.grid).y-12)return;
      this.pointerId=p.id;this.target={x:p.x,y:p.y};this.drawBoard();
    };
    const onMove=(p:Phaser.Input.Pointer)=>{
      if(this.state.phase!=='ready'||this.paused)return;
      if(this.pointerId===p.id||(!p.isDown&&p.id===0)){this.target={x:p.x,y:p.y};this.drawBoard();}
    };
    const onUp=(p:Phaser.Input.Pointer)=>{
      if(this.pointerId!==p.id)return;this.pointerId=null;
      if(this.paused||p.y>=shooter(this.state.grid).y-12||p.x<0||p.x>fieldWidth(this.state.grid)||p.y<0)return;
      this.target={x:p.x,y:p.y};
      if(this.shovelMode){
        for(const k of this.state.grid.cells.keys()){
          const [row,col]=k.split(':').map(Number),pos=center({row,col});
          if(Math.hypot(pos.x-p.x,pos.y-p.y)<=R){this.state=shovel(this.state,{row,col});this.shovelMode=false;break;}
        }
      }else{this.state=fire(this.state,this.target);this.travel=0;}
      this.refresh();
    };
    const cancel=()=>{this.pointerId=null;};
    const onKey=(e:KeyboardEvent)=>{
      if(e.repeat||this.paused||this.state.phase!=='ready')return;
      if(e.target instanceof HTMLElement&&['BUTTON','A','INPUT'].includes(e.target.tagName))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.target={x:Math.max(-320,Math.min(640,this.target.x+(e.key==='ArrowLeft'?-15:15))),y:150};this.drawBoard();}
      if(e.key===' '&&!this.shovelMode){e.preventDefault();this.state=fire(this.state,this.target);this.travel=0;this.refresh();}
    };
    swapBtn.addEventListener('click',onSwap);retry.addEventListener('click',onRetry);next.addEventListener('click',onNext);pause.addEventListener('click',onPause);
    this.input.on('pointerdown',onDown);this.input.on('pointermove',onMove);this.input.on('pointerup',onUp);this.input.on('pointerupoutside',cancel);
    window.addEventListener('blur',cancel);window.addEventListener('keydown',onKey);
    this.game.canvas.addEventListener('touchcancel',cancel);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      tools.shovel.removeEventListener('click',toggleShovel);tools.bomb.removeEventListener('click',toggleBomb);tools.rainbow.removeEventListener('click',toggleRainbow);
      swapBtn.removeEventListener('click',onSwap);retry.removeEventListener('click',onRetry);next.removeEventListener('click',onNext);pause.removeEventListener('click',onPause);
      this.input.off('pointerdown',onDown);this.input.off('pointermove',onMove);this.input.off('pointerup',onUp);this.input.off('pointerupoutside',cancel);
      window.removeEventListener('blur',cancel);window.removeEventListener('keydown',onKey);this.game.canvas.removeEventListener('touchcancel',cancel);
    });
    this.refresh();
  }
  private resetLevel(){this.state=start(LEVELS[this.levelIndex]);this.travel=0;this.pointerId=null;this.paused=false;this.shovelMode=false;this.target={x:160,y:150};this.refresh();}
  update(_time:number,delta:number){
    if(this.paused||this.state.phase!=='flying'||!this.state.flight)return;
    this.travel+=Math.min(delta,50)*0.75;
    if(this.travel>=this.state.flight.trace.length){this.state=settle(this.state);this.refresh();}
    else this.drawBoard();
  }
  private bubble(x:number,y:number,type:MatchType,r=R-1){
    const g=this.graphics;g.fillStyle(COLORS[type],1).fillCircle(x,y,r);
    g.lineStyle(2,0xffffff,.8).strokeCircle(x,y,r);g.fillStyle(0xffffff,.45).fillCircle(x-r*.3,y-r*.35,r*.23);
  }
  private drawBoard(){
    const g=this.graphics,s=this.state;g.clear();
    g.fillStyle(0x244d55,1).fillRect(0,0,320,460);
    g.lineStyle(2,0xffd782,.6).lineBetween(0,center({row:9,col:0}).y+R,320,center({row:9,col:0}).y+R);
    for(const [k,b] of s.grid.cells){const [row,col]=k.split(':').map(Number);const p=center({row,col});this.bubble(p.x,p.y,b.type);}
    if(s.phase==='ready'&&!this.paused&&!this.shovelMode){
      const trace=traceShot(s.grid,this.target);
      g.fillStyle(0xfff0a8,.9);
      for(let d=12;d<trace.length;d+=14){const p=pointAt(trace,d);g.fillCircle(p.x,p.y,2.7);}
      if(trace.cell){const p=center(trace.cell);g.lineStyle(2,0xffef99,.8).strokeCircle(p.x,p.y,R-2);}
    }
    const p=shooter(s.grid);
    g.fillStyle(0x96623a,1).fillRoundedRect(p.x-28,p.y-25,56,62,12);
    if(s.current&&s.phase!=='flying'){this.bubble(p.x,p.y,s.current);if(s.armed)g.lineStyle(4,s.armed==='bomb'?0xffa329:0xd9a5ff,1).strokeCircle(p.x,p.y,R+3);}
    if(s.next)this.bubble(p.x+62,p.y+5,s.next,15);
    if(s.flight){const pos=pointAt(s.flight.trace,this.travel);this.bubble(pos.x,pos.y,s.flight.type);if(s.flight.special)g.lineStyle(4,s.flight.special==='bomb'?0xffa329:0xd9a5ff,1).strokeCircle(pos.x,pos.y,R+3);}
    if(this.paused)g.fillStyle(0x000000,.4).fillRect(0,0,320,460);
  }
  private refresh(){
    const s=this.state;this.drawBoard();
    document.querySelector<HTMLElement>('#level')!.textContent='Уровень '+s.level.id+' — '+s.level.name;
    document.querySelector<HTMLElement>('#stats')!.textContent='Выстрелы: '+s.shots+' · Очки: '+s.score+' · Осталось: '+s.grid.cells.size;
    const message=this.paused?'Пауза':s.phase==='won'?'Уровень пройден! '+'★'.repeat(s.stars)+'☆'.repeat(3-s.stars):s.phase==='lost'?'Попробуйте ещё раз.':s.phase==='flying'?'Выстрел…':s.lastPopped?'Совпало: '+s.lastPopped+' · Упало: '+s.lastFallen+' · Комбо ×'+s.combo:'Цель: очистить поле. Прицельтесь и отпустите.';
    document.querySelector<HTMLElement>('#status')!.textContent=!this.paused&&s.phase==='ready'?(this.shovelMode?'Лопата: выберите пузырь. Повторный тап по кнопке отменяет.':s.armed==='bomb'?'Тыква: прицельтесь для взрыва соседних пузырей.':s.armed==='rainbow'?'Радуга: примет цвет пузыря при попадании.':message):message;
    for(const id of ['shovel','bomb','rainbow'] as const){
      const b=document.querySelector<HTMLButtonElement>('#'+id)!;
      b.disabled=s.phase!=='ready'||this.paused||s.boosters[id]<=0;
      b.setAttribute('aria-pressed',String(id==='shovel'?this.shovelMode:s.armed===id));
      b.textContent=({shovel:'Лопата',bomb:'Тыква-бомба',rainbow:'Радуга'}[id])+' · '+s.boosters[id];
    }
    const swapBtn=document.querySelector<HTMLButtonElement>('#swap')!;swapBtn.disabled=s.phase!=='ready'||this.paused||!s.next||!!s.armed||this.shovelMode;swapBtn.textContent='Обмен: '+(s.next?NAMES[s.next]:'—');
    document.querySelector<HTMLButtonElement>('#retry')!.disabled=s.phase==='flying';
    document.querySelector<HTMLButtonElement>('#next')!.disabled=s.phase!=='won'||this.levelIndex===LEVELS.length-1;
    const pause=document.querySelector<HTMLButtonElement>('#pause')!;pause.disabled=s.phase==='won'||s.phase==='lost';pause.textContent=this.paused?'Продолжить':'Пауза';
  }
}
