import { createFarmSound } from './sound.mjs';

let storage;
try { storage = globalThis.localStorage; } catch {}
export const farmSound = createFarmSound({
  storage, Context:globalThis.AudioContext ?? globalThis.webkitAudioContext
});

function updateControls() {
  for (const id of ['menu-sound','pause-sound']) {
    const button = document.getElementById(id);
    button.textContent = farmSound.muted ? 'Звук выключен' : 'Звук включён';
    button.setAttribute('aria-pressed', String(!farmSound.muted));
  }
}
for (const id of ['menu-sound','pause-sound']) {
  document.getElementById(id).addEventListener('click', () => {
    farmSound.setMuted(!farmSound.muted);
    if (!farmSound.muted) void farmSound.unlock();
    updateControls();
  });
}
document.addEventListener('pointerdown', () => { if (!document.hidden) void farmSound.unlock(); }, {passive:true});
document.addEventListener('keydown', event => {
  if (!document.hidden && (event.key === 'Enter' || event.key === ' ')) void farmSound.unlock();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) farmSound.silence(); });
updateControls();
