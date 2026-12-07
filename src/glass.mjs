// Covered fruit stays in the same hex cell until its support is cut.
const tokenPrefix = 'glass:';
export function readGlass(value, allowedTypes) {
  if (typeof value !== 'string' || !value.startsWith(tokenPrefix)) return null;
  const [prefix, fruit, hp, ...rest] = value.split(':');
  if (prefix !== 'glass' || rest.length || !allowedTypes.includes(fruit) || (hp !== '1' && hp !== '2')) return null;
  return { fruit, hp:Number(hp) };
}

export function hitGlass(board, keys, allowedTypes) {
  const damaged = [];
  for (const cell of new Set(keys)) {
    const glass = readGlass(board.get(cell), allowedTypes);
    if (!glass) continue;
    const {fruit, hp} = glass;
    board.set(cell, hp === 2 ? tokenPrefix + fruit + ':1' : fruit);
    damaged.push({cell, fruit, cracked:hp === 2});
  }
  return damaged;
}
