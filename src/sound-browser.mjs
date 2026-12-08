import { createFarmSound } from './sound.mjs';

let storage;
try { storage = globalThis.localStorage; } catch {}
export const farmSound = createFarmSound({
  storage, Context:globalThis.AudioContext ?? globalThis.webkitAudioContext
});

function updateControls() {
  for (const id of ['menu-sound','pause-sound']) {
    const button = document.getElementById(id);
    button.textContent = farmSound.muted ? 'Эффекты: выкл.' : 'Эффекты: вкл.';
    button.setAttribute('aria-pressed', String(!farmSound.muted));
  }
  for (const id of ['menu-music','pause-music']) {
    const button = document.getElementById(id);
    button.textContent = farmSound.musicOn ? 'Музыка: вкл.' : 'Музыка: выкл.';
    button.setAttribute('aria-pressed',String(farmSound.musicOn));
  }
}
for (const id of ['menu-sound','pause-sound']) {
  document.getElementById(id).addEventListener('click', () => {
    farmSound.setMuted(!farmSound.muted);
    if (!farmSound.muted) void farmSound.unlock();
    updateControls();
  });
}
function musicMayPlay() {
  const inGame = !document.getElementById('game-screen').hidden;
  return !document.hidden && document.hasFocus() &&
    (!inGame || document.getElementById('modal').dataset.phase !== 'paused');
}

export async function activateGameAudio() {
  if (document.hidden) return;
  if (await farmSound.unlock() && musicMayPlay()) farmSound.startMusic();
}

for (const id of ['menu-music','pause-music']) {
  document.getElementById(id).addEventListener('click',() => {
    farmSound.setMusic(!farmSound.musicOn);
    if (farmSound.musicOn) void activateGameAudio();
    updateControls();
  });
}

document.addEventListener('pointerdown', () => { void activateGameAudio(); }, {passive:true});
document.addEventListener('click', () => { if (farmSound.musicOn) void activateGameAudio(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') void activateGameAudio();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) farmSound.silence(); });
window.addEventListener('blur', () => farmSound.silence());
window.addEventListener('pagehide', () => farmSound.silence());
updateControls();
