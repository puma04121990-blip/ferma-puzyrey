import { ORIGIN, pathPoint } from './engine.mjs';

export const MUZZLE_OFFSET = .83;
const HANDOFF_LENGTH = 1.35;
const FLIGHT_SIZE = .92;
export const LOADED_SIZE = .75;

export function loadedFruitCenter(angle) {
  return {
    x: ORIGIN.x + Math.sin(angle) * MUZZLE_OFFSET,
    y: ORIGIN.y - Math.cos(angle) * MUZZLE_OFFSET,
  };
}

// The engine still starts at ORIGIN. Ease only the drawn fruit onto the same
// path from the muzzle, without jumping back or changing collision timing.
export function fruitInFlight(flight) {
  const firstLength = flight.segments[0].length;
  const handoff = Math.min(HANDOFF_LENGTH, firstLength);
  const muzzle = Math.min(MUZZLE_OFFSET, handoff);
  const elapsed = Math.min(flight.travel / handoff, 1);
  const remaining = 1 - elapsed;
  const point = pathPoint(flight, flight.travel + muzzle * remaining);
  return { ...point, size: LOADED_SIZE + (FLIGHT_SIZE - LOADED_SIZE) * elapsed };
}
