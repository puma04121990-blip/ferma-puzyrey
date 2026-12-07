// Sweep an already computed path. The preview and the effect can share this list.
export function fireHits(segments, cells, { radius = 1, limit = 3 } = {}) {
  const seen = new Set(), result = [];
  for (const {from,to} of segments) {
    const length = Math.hypot(to.x-from.x,to.y-from.y);
    if (!length) continue;
    const dx = (to.x-from.x)/length, dy = (to.y-from.y)/length;
    const contacts = [];
    for (const {key,x,y,protected: skip} of cells) {
      if (skip || seen.has(key)) continue;
      const vx = x-from.x, vy = y-from.y;
      const dot = dx*vx+dy*vy;
      const gap = vx*dy-vy*dx;
      const d = radius*radius-gap*gap;
      if (d < -1e-9) continue;
      const span = Math.sqrt(Math.max(0,d));
      const entry = Math.max(0,dot-span);
      if (dot+span < -1e-9 || entry > length+1e-9) continue;
      contacts.push({key,entry});
    }
    contacts.sort((a,b) => a.entry-b.entry || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    for (const {key} of contacts) {
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(key);
      if (result.length >= limit) return result;
    }
  }
  return result;
}
