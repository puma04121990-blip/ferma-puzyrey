import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BubbleGame, ORIGIN, COLS, makeBoard, validCell, cellKey, cellCenter, neighbors,
  groupFrom, resolvePlacement, traceShot, snapCell, pathPoint
} from '../src/engine.mjs';

const emptyRow = () => Array(COLS).fill(null);
const finishShot = (game) => {
  for (let i = 0; i < 60 && game.phase === 'flying'; ++i) game.step(0.1);
  assert.notEqual(game.phase, 'flying', 'Shot failed to settle');
};

test('offset grid bounds and symmetry on even/odd rows', () => {
  assert.equal(validCell(0, 7), true);
  assert.equal(validCell(1, 7), false);
  assert.equal(cellCenter(0, 0).x, 0.5);
  assert.equal(cellCenter(1, 0).x, 1);
  assert.equal(neighbors(0, 0).length, 2);
  for (let r = 0; r < 6; r++) for (let c = 0; c < COLS; c++) {
    if (!validCell(r, c)) continue;
    for (const k of neighbors(r, c)) {
      const [nr, nc] = k.split(':').map(Number);
      assert.ok(neighbors(nr, nc).includes(cellKey(r, c)));
      const p = cellCenter(r, c), q = cellCenter(nr, nc);
      assert.ok(Math.abs(Math.hypot(p.x-q.x, p.y-q.y)-1) < 1e-8);
    }
  }
});

test('matching groups of 2 stay, while groups of 3 and 4 pop', () => {
  const two = makeBoard([['apple']]);
  assert.equal(resolvePlacement(two, '0:1', 'apple').popped.length, 0);
  const three = makeBoard([['apple', 'apple']]);
  assert.equal(resolvePlacement(three, '1:0', 'apple').popped.length, 3);
  const four = makeBoard([['apple', 'apple', 'apple']]);
  assert.equal(resolvePlacement(four, '1:0', 'apple').popped.length, 4);
});

test('detached fruit fall, still-connected fruit remain, no double count', () => {
  const board = makeBoard([
    ['apple', 'apple', null, 'pear'],
    [null, 'grape', null, 'pear'],
    [null, 'grape']
  ]);
  const result = resolvePlacement(board, '1:0', 'apple');
  assert.equal(result.popped.length, 3);
  assert.equal(result.dropped.length, 2);
  assert.equal(result.board.size, 2);
  assert.ok(result.board.has('0:3'));
  assert.ok(result.board.has('1:3'));
  assert.equal(result.removed, 5);
});

test('ray contact with first fruit, ceiling, and symmetric wall reflections', () => {
  const board = makeBoard([[null, null, null, 'apple']]);
  const direct = traceShot(board, {x: 4, y: 0});
  assert.equal(direct.contact.kind, 'fruit');
  assert.equal(direct.contact.hitKey, '0:3');
  assert.equal(direct.segments.length, 1);
  const ceiling = traceShot(new Map(), {x: 4, y: 0});
  assert.equal(ceiling.contact.kind, 'ceiling');
  assert.ok(Math.abs(ceiling.contact.y - 0.5) < 1e-8);
  for (const target of [{x:-50,y:0},{x:50,y:0}]) {
    const p = traceShot(new Map(), target);
    assert.ok(p.segments.some(s => s.kind === 'wall'));
    assert.ok(p.segments.every(s => s.from.x >= .5-1e-7 && s.to.x <= 7.5+1e-7));
    const endpoint = pathPoint(p, p.totalLength);
    assert.ok(Math.hypot(endpoint.x - p.contact.x, endpoint.y - p.contact.y) < 1e-8);
  }
});

test('snapping chooses a valid empty neighboring cell and cannot overwrite', () => {
  const board = makeBoard([[null, null, null, 'apple']]);
  const p = traceShot(board, {x: 4, y: 0});
  const snap = snapCell(board, p.contact);
  assert.ok(snap);
  assert.equal(board.has(snap), false);
  assert.ok(neighbors(0, 3).includes(snap));
  const full = makeBoard([['apple','pear','orange','grape','apple','pear','orange','grape']]);
  assert.equal(snapCell(full, {x:4,y:.5,kind:'ceiling'}), null);
});

test('last shot can win; losing checked only after resolving projectile', () => {
  const win = new BubbleGame({ rows:[['apple','apple']], shots:1, current:'apple', next:'grape' });
  assert.ok(win.fire({x:1,y:0}));
  assert.equal(win.shots, 0);
  assert.equal(win.phase, 'flying');
  finishShot(win);
  assert.equal(win.phase, 'won');
  assert.equal(win.board.size, 0);
  const lose = new BubbleGame({rows:[['apple']],shots:1,current:'grape',next:'apple'});
  lose.fire({x:.5,y:0});
  finishShot(lose);
  assert.equal(lose.phase, 'lost');
});

test('duplicate launch & swap blocked while flying; swap has no shot cost', () => {
  const game = new BubbleGame({ rows:[['apple']], shots:6, current:'apple',next:'grape'});
  assert.equal(game.swap(),true);
  assert.equal(game.current,'grape');
  assert.equal(game.shots,6);
  assert.ok(game.aim({x:4,y:0}));
  assert.equal(game.fire(),true);
  assert.equal(game.fire({x:4,y:0}),false);
  assert.equal(game.swap(),false);
  assert.equal(game.shots,5);
});

test('predicted contact is exactly animated actual contact', () => {
  const game = new BubbleGame({ rows:[['apple','apple']],shots:4,current:'grape',next:'apple'});
  const expected = game.aim({x:7,y:0});
  game.fire();
  assert.deepEqual(game.flight.contact, expected.contact);
  finishShot(game);
  assert.ok(game.lastResolution);
});

test('pause freezes flight and resume restores phase', () => {
  const game = new BubbleGame({ rows:[['apple']],shots:4,current:'grape' });
  game.fire({x:4,y:0});
  game.step(.05);
  const distance = game.flight.travel;
  assert.equal(game.pause(),true);
  assert.equal(game.step(.1),false);
  assert.equal(game.flight.travel,distance);
  assert.equal(game.resume(),true);
  game.step(.1);
  assert.ok(game.flight.travel > distance);
});

test('seeded queue is reproducible and invalid layout rejected', () => {
  const a = new BubbleGame({seed:321}), b = new BubbleGame({seed:321});
  assert.deepEqual([a.current,a.next],[b.current,b.next]);
  assert.throws(() => makeBoard([['lemon']]), /Unknown fruit/);
  assert.throws(() => makeBoard([[], Array(8).fill(null)]), /Invalid row/);
});
