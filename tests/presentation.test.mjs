import test from 'node:test';
import assert from 'node:assert/strict';
import { BubbleGame, ORIGIN, traceShot, pathPoint } from '../src/engine.mjs';
import { loadedFruitCenter, fruitInFlight, LOADED_SIZE, MUZZLE_OFFSET } from '../src/presentation.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);
const samePoint = (a, b) => { near(a.x, b.x); near(a.y, b.y); };

test('launch starts at the same painted fruit position throughout the aim range', () => {
  for (const x of [-500, -3, 0, 4, 8, 11, 500]) {
    const game = new BubbleGame();
    const aim = game.aim({ x, y: 0 });
    const muzzle = loadedFruitCenter(aim.angle);
    near(Math.hypot(muzzle.x - ORIGIN.x, muzzle.y - ORIGIN.y), MUZZLE_OFFSET);
    assert.ok(game.fire());
    const painted = fruitInFlight(game.flight);
    samePoint(painted, muzzle);
    near(painted.size, LOADED_SIZE);
    samePoint(game.flight.position, ORIGIN);
    samePoint(game.flight.contact, aim.contact);
  }
});

test('drawn fruit travels forward along the opening segment and rejoins before a bounce', () => {
  for (const x of [-500, 500]) {
    const path = traceShot(new Map(), { x, y: 0 });
    const first = path.segments[0];
    assert.equal(first.kind, 'wall');
    let previous = 0;
    for (const travel of [0, .1, .3, .7, 1, 1.35, first.length, first.length + .1]) {
      const shown = fruitInFlight({ ...path, travel });
      if (travel <= first.length) {
        const distance = Math.hypot(shown.x - ORIGIN.x, shown.y - ORIGIN.y);
        assert.ok(distance > previous);
        previous = distance;
        samePoint(shown, pathPoint(path, distance));
      }
      if (travel >= 1.35) {
        samePoint(shown, pathPoint(path, travel));
        near(shown.size, .92);
      }
    }
  }
});

test('nearby fruit is hit at the original point even before the usual visual handoff', () => {
  const game = new BubbleGame({
    rows: [[], [], [], [], [], [], [], [], [null, null, null, 'apple']],
    current: 'pear', shots: 4,
  });
  const aim = game.aim({ x: 4, y: 0 });
  assert.equal(aim.contact.kind, 'fruit');
  assert.ok(aim.totalLength < 1.35);
  assert.ok(game.fire());
  samePoint(fruitInFlight(game.flight), pathPoint(aim, Math.min(aim.totalLength, MUZZLE_OFFSET)));
  const contact = fruitInFlight({ ...game.flight, travel: aim.totalLength });
  samePoint(contact, aim.contact);
});
