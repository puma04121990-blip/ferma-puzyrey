import Phaser from 'phaser';
import {resolveMatch} from '../core/grid.ts';
import type {MatchType} from '../core/grid.ts';
import {demoGrid} from '../levels/demo.ts';

const colors: Record<MatchType,number>={red:0xd64736,green:0x62a944,yellow:0xe9ba2a,purple:0x9062bb,orange:0xee8b2c};

export class DemoScene extends Phaser.Scene {
  private board=demoGrid();
  private graphics!: Phaser.GameObjects.Graphics;
  constructor(){super('demo');}
  create(){
    this.graphics=this.add.graphics();
    this.drawBoard();
    const resolve=document.querySelector<HTMLButtonElement>('#resolve')!;
    const reset=document.querySelector<HTMLButtonElement>('#reset')!;
    const status=document.querySelector<HTMLElement>('#status')!;
    const onResolve=()=>{
      if(!this.board.cells.has('1:0'))return;
      const r=resolveMatch(this.board,{row:1,col:0});
      this.board=r.grid; this.drawBoard(); resolve.disabled=true;
      status.textContent='Совпало: '+r.popped.length+'; упало: '+r.fallen.length;
    };
    const onReset=()=>{this.board=demoGrid();this.drawBoard();resolve.disabled=false;status.textContent='Поле восстановлено.';};
    resolve.addEventListener('click',onResolve);reset.addEventListener('click',onReset);
    resolve.disabled=false;reset.disabled=false;status.textContent='Движок готов. Это проверочный экран, не игровой уровень.';
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      resolve.removeEventListener('click',onResolve);reset.removeEventListener('click',onReset);
      resolve.disabled=true;reset.disabled=true;
    });
  }
  private drawBoard(){
    const g=this.graphics;g.clear();
    for(const [k,b] of this.board.cells){
      const [row,col]=k.split(':').map(Number);
      const x=24+col*44+(row%2)*22,y=24+row*38.1;
      g.fillStyle(colors[b.type],1).fillCircle(x,y,20);
      g.lineStyle(2,0xffffff,.8).strokeCircle(x,y,20);
      g.fillStyle(0xffffff,.45).fillCircle(x-6,y-7,5);
    }
  }
}
