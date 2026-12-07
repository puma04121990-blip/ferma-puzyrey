// Initial cells, not freshly shot fruit, count towards collection goals.
export function makeGoalTracker(board, requirements, fruitAt) {
  const targets = new Map(), starting = new Map(), counts = new Map();
  for (const {fruit,count} of requirements) {
    if (targets.has(fruit) || typeof fruit !== 'string' || !Number.isInteger(count) || count < 1)
      throw new RangeError('Invalid collection goal');
    targets.set(fruit,count);
    counts.set(fruit,0);
  }
  for (const [cell,value] of board) {
    const fruit = fruitAt(value);
    if (targets.has(fruit)) starting.set(cell,fruit);
  }
  const supplied = new Map();
  for (const fruit of starting.values()) supplied.set(fruit,(supplied.get(fruit) ?? 0)+1);
  for (const [fruit,count] of targets) if ((supplied.get(fruit) ?? 0) < count) throw new RangeError('Impossible collection goal');
  return {
    remove(keys) {
      for (const cell of keys) {
        const fruit = starting.get(cell);
        if (!fruit) continue;
        starting.delete(cell);
        counts.set(fruit,counts.get(fruit)+1);
      }
    },
    summary() {
      return [...targets].map(([fruit,count])=>({fruit,count,have:counts.get(fruit)}));
    },
    get complete() {
      return targets.size > 0 && [...targets].every(([fruit,count])=>counts.get(fruit)>=count);
    }
  };
}
