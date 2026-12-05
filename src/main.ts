import Phaser from 'phaser';
import {prepareCampaignStore} from './services/campaignStore.ts';
import {PlayScene} from './scenes/PlayScene.ts';
import './ui/styles.css';
import './ui/premium.css';
const status=document.querySelector<HTMLElement>('#status')!;
async function boot(){
try {
  await prepareCampaignStore();
  const game=new Phaser.Game({
    type:Phaser.AUTO,parent:'game',backgroundColor:'#244d55',
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:320,height:460},
    scene:[PlayScene],audio:{noAudio:true}
  });
  const visibility=()=>{if(document.hidden)game.loop.sleep();else game.loop.wake();};
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',e=>{
    if(!e.persisted){document.removeEventListener('visibilitychange',visibility);game.destroy(true);}
  });
} catch(error){status.textContent='Ошибка запуска технического прототипа.';console.error(error);}
}
void boot();
