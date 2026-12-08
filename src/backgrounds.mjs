const pending = new Map();

// The stylesheet is also the single source of paths for the optimized VK ZIP.
export function revealBackdrop(kind) {
  if (!['orchard','map','berry','greenhouse','pond','mill','festival'].includes(kind)) return Promise.resolve(false);
  if (pending.has(kind)) return pending.get(kind);
  const root = document.documentElement;
  const source = getComputedStyle(root).getPropertyValue('--'+kind+'-art-source').trim();
  const match = /^url\(["']?([^)"']+)["']?\)$/.exec(source);
  if (!match) return Promise.resolve(false);
  const image = new Image();
  const decoded = typeof image.decode === 'function'
    ? () => image.decode()
    : () => new Promise((resolve,reject) => {
        if (image.complete) return image.naturalWidth ? resolve() : reject();
        image.onload = resolve;
        image.onerror = reject;
      });
  image.src = new URL(match[1], import.meta.url).href;
  const completion = decoded().then(() => {
    root.setAttribute('data-'+kind+'-art','ready');
    return true;
  }).catch(() => {
    pending.delete(kind);
    // Keep the readable gradient, and let the next visit retry the map.
    return false;
  });
  pending.set(kind,completion);
  return completion;
}
