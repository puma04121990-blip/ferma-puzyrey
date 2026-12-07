// Computed from resolved shots, never elapsed time or button presses.
export function pressureAfter({ every, maxRows, shots, won = false }) {
  if (!Number.isInteger(every) || every < 1 || !Number.isInteger(maxRows) ||
      maxRows < 0 || !Number.isInteger(shots) || shots < 0) throw new RangeError('Invalid pressure rule');
  const settled = Math.max(0, shots - Number(won));
  const rows = Math.min(maxRows, Math.floor(settled/every));
  const prior = Math.min(maxRows, Math.floor(Math.max(0,settled-1)/every));
  return { rows, shifted: !won && rows > prior, inShots: won || rows >= maxRows ? null : every - settled%every };
}

// Move the render/collision center, not the row ID: adjacent hexes keep the same parity.
export function offsetCellCenter(center, pressureRows, rowStep) {
  return {x:center.x,y:center.y + pressureRows * rowStep};
}
