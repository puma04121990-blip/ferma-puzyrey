import Phaser from 'phaser';
import {DemoScene} from './scenes/DemoScene.ts';
import './ui/styles.css';
const status=document.querySelector<HTMLElement>('#status')!;
try {
  const game=new Phaser.Game({
    type:Phaser.AUTO,parent:'game',backgroundColor:'#c1e4ac',
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:356,height:445},
    scene:[DemoScene],audio:{noAudio:true}
  });
  const visibility=()=>{if(document.hidden)game.loop.sleep();else game.loop.wake();};
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',e=>{
    if(!e.persisted){document.removeEventListener('visibilitychange',visibility);game.destroy(true);}
  });
} catch(error){status.textContent='Ошибка запуска технического прототипа.';console.error(error);}
