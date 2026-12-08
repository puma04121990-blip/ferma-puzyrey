import test from 'node:test';
import assert from 'node:assert/strict';

function target() {
  const handlers = new Map();
  return {
    addEventListener: (type, handler) => handlers.set(type, handler),
    emit: (type, event) => handlers.get(type)?.(event),
  };
}

async function setup(t, id) {
  const elements = new Map();
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, { ...target(), classList: { toggle() {} }, setAttribute() {}, dataset: {} });
    return elements.get(id);
  };
  let landingMarker = false;
  const ctx = { setTransform() {}, clearRect() { landingMarker = false; }, save() {}, translate() {}, rotate() {},
    restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, ellipse() {}, closePath() {}, clip() {}, arc() {},
    stroke() { if (this.strokeStyle === '#b1ffed') landingMarker = true; },
  };
  const capture = new Set();
  Object.assign(element('field'), {
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 490 }),
    setPointerCapture: (id) => capture.add(id),
    hasPointerCapture: (id) => capture.has(id),
    releasePointerCapture: (id) => capture.delete(id),
  });
  const doc = { ...target(), hidden: false, getElementById: element, querySelector: element };
  let frame;
  let time = 0;
  const globals = {
    document: doc,
    window: { ...target(), matchMedia: () => ({ matches: true }) },
    requestAnimationFrame: (callback) => { frame = callback; return 1; },
    cancelAnimationFrame: () => { frame = undefined; },
    Image: class {},
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  // Import the real UI for each independent event sequence.
  const {startRound} = await import(`../src/main.mjs?${id}`);
  startRound();
  const render = () => frame(time += 16);
  const pointer = (type, pointerId) => element('field').emit(type, {
    pointerId, pointerType: 'touch', clientX: 180, clientY: 120, preventDefault() {},
  });
  const visibility = (hidden) => {
    doc.hidden = hidden;
    doc.emit('visibilitychange');
    render();
  };
  return {
    capture, pointer, visibility, render,
    windowEvent: (type) => { globals.window.emit(type); render(); },
    click: (id) => { element(id).emit('click'); render(); },
    shots: () => element('shots').textContent,
    hintHidden: () => element('field-hint').hidden,
    landingMarker: () => landingMarker,
    canSwap: () => !element('swap').disabled,
  };
}

for (const cancel of [true, false]) {
  test(`hiding during aim resets touch with ${cancel ? 'late pointercancel' : 'no pointercancel'}`, async (t) => {
    const ui = await setup(t, Number(cancel));
    ui.pointer('pointerdown', 1);
    ui.render();
    assert.equal(ui.hintHidden(), true);
    ui.visibility(true);
    if (cancel) ui.pointer('pointercancel', 1);
    ui.visibility(false);
    ui.click('resume');
    assert.equal(ui.shots(), '19');
    assert.equal(ui.hintHidden(), false, 'resume should return to ready, not to the old aim');
    assert.equal(ui.capture.size, 0, 'old touch must not retain capture');

    ui.pointer('pointerdown', 2);
    ui.pointer('pointerup', 2);
    ui.render();
    assert.equal(ui.shots(), '18');
    ui.pointer('pointerup', 1);
    ui.render();
    assert.equal(ui.shots(), '18');
  });
}

test('hiding during flight pauses and resumes the same shot', async (t) => {
  const ui = await setup(t, 'flight');
  ui.pointer('pointerdown', 1);
  ui.pointer('pointerup', 1);
  ui.render();
  assert.equal(ui.shots(), '18');
  assert.equal(ui.canSwap(), false);
  ui.visibility(true);
  for (let i = 0; i < 100; i++) ui.render();
  ui.visibility(false);
  ui.click('resume');
  assert.equal(ui.canSwap(), false, 'shot should still be in flight after resuming');
  for (let i = 0; i < 100; i++) ui.render();
  assert.equal(ui.canSwap(), true);
  assert.equal(ui.shots(), '18');
});

test('resizing during aim cancels the gesture without costing a shot', async (t) => {
  const ui = await setup(t, 'resize-aim');
  ui.pointer('pointerdown', 1);
  ui.render();
  assert.equal(ui.capture.size, 1);
  ui.windowEvent('resize');
  assert.equal(ui.capture.size, 0);
  ui.pointer('pointerup', 1);
  ui.render();
  assert.equal(ui.shots(), '19');
  ui.pointer('pointerdown', 2);
  ui.pointer('pointerup', 2);
  ui.render();
  assert.equal(ui.shots(), '18');
});

test('pagehide protects a held shot even without visibilitychange', async (t) => {
  const ui = await setup(t, 'pagehide');
  ui.pointer('pointerdown', 1);
  ui.render();
  ui.windowEvent('pagehide');
  ui.pointer('pointerup', 1);
  ui.render();
  assert.equal(ui.shots(), '19');
  assert.equal(ui.canSwap(), false);
  ui.click('resume');
  assert.equal(ui.canSwap(), true);
  ui.pointer('pointerdown', 2);
  ui.pointer('pointerup', 2);
  ui.render();
  assert.equal(ui.shots(), '18');
});

test('ordinary aiming draws a landing marker and cancelling does not spend a shot', async (t) => {
  const ui = await setup(t, 'ordinary-landing');
  assert.equal(ui.landingMarker(), false);
  ui.pointer('pointerdown', 1);
  ui.render();
  assert.equal(ui.landingMarker(), true);
  ui.pointer('pointercancel', 1);
  ui.render();
  assert.equal(ui.landingMarker(), false);
  assert.equal(ui.shots(), '19');
});
