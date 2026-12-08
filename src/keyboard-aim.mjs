import {MAX_AIM_ANGLE, ORIGIN} from './engine.mjs';

export function steerKeyboard(angle, key, fine = false) {
  if (key === 'Home') return 0;
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return null;
  const step = fine ? Math.PI/180 : Math.PI/45;
  const next = angle + (key === 'ArrowLeft' ? -step : step);
  return Math.max(-MAX_AIM_ANGLE, Math.min(MAX_AIM_ANGLE, next));
}

export function targetForKeyboard(angle) {
  return {x:ORIGIN.x + Math.sin(angle)*10,y:ORIGIN.y-Math.cos(angle)*10};
}
