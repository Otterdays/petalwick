// A running child over the causeways, and a child dropped from the sky. Real game, real player code.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js');
const { Pad } = await import('../src/core/input.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js');
const world = new World(), PATHS = world.T.paths;

const make = () => {
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 };
  const sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] }, input = { rumble() { } };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound, input }); g.dress = () => { }; g.clock = t;
  g.tick = (dt) => { t.v += dt; g.update(dt); g.events.length = 0; };
  return g;
};
const finite = (...a) => a.every((v) => Number.isFinite(v));

// The stick points at the next point on the path: the stick is camera-relative, so invert the rotation (see player.js).
function stickToward(g, p, tx, tz) {
  const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, yc = g.views.controlYaw(p), s = Math.sin(yc), c = Math.cos(yc);
  const a = ux * s + uz * c, b = -ux * c + uz * s; p.pad.x = b; p.pad.y = -a;
}

test('a running child walks each causeway out and back without getting stuck, in the sea or inside a prop', () => {
  for (const [k, P] of PATHS.entries()) for (const way of [P, P.slice().reverse()]) {
    const g = make(), pad = new Pad('w' + k, 'pad'), p = g.join(pad); p.ui = null;
    Object.assign(p, { x: way[0][0], z: way[0][1], y: Math.max(0, world.height(way[0][0], way[0][1])), vx: 0, vy: 0, vz: 0, grounded: true });
    const last = way.length - 1; let idx = 0, t = 0, minY = 1e9;
    for (; t < 90 && idx < last - 1; t += 1 / 20) {
      while (idx < last && Math.hypot(way[idx][0] - p.x, way[idx][1] - p.z) < 4) idx++;
      const T = way[Math.min(idx + 3, last)]; stickToward(g, p, T[0], T[1]);
      g.tick(1 / 20);
      assert.ok(finite(p.x, p.y, p.z), `NaN on causeway ${k}`);
      if (p.grounded) minY = Math.min(minY, p.y - world.height(p.x, p.z));
    }
    assert.ok(idx >= last - 1, `child stuck on causeway ${k} at ${idx}/${last} after ${t.toFixed(0)} s`);
    assert.ok(world.height(p.x, p.z) > 0.5, `child ended in the sea on causeway ${k}`);
    assert.ok(minY > -0.7, `child sank into the ground on causeway ${k}: ${minY}`);
  }
});

test('a child dropped from 1000 m always comes down, safely and without NaN, anywhere', () => {
  const spots = [[0, 0], [300, 0], [-420, 300], [470, -40], [0, -200], [-150, 150]];
  for (const [x, z] of spots) {
    const g = make(), pad = new Pad('d', 'pad'), p = g.join(pad); p.ui = null; pad.x = pad.y = 0;
    Object.assign(p, { x, z, y: 1000, vx: 0, vy: 0, vz: 0, grounded: false, mode: 'foot', comet: null, host: null });
    let landed = false, t = 0;
    for (; t < 120 && !landed; t += 1 / 30) {
      g.tick(1 / 30);
      assert.ok(finite(p.x, p.y, p.z, p.vy), `NaN falling from (${x},${z})`);
      assert.ok(p.y <= 1040.001, `above the ceiling at (${x},${z})`);
      if (p.grounded && p.mode === 'foot') landed = true;
    }
    assert.ok(landed, `child never landed from (${x},${z}) after ${t.toFixed(0)} s, y=${p.y.toFixed(1)}`);
    assert.ok(p.y >= -0.7 && p.y < 1000, /* there are isles up there to land on */ `bad landing height ${p.y} from (${x},${z})`);
    assert.ok(Math.hypot(p.x, p.z) <= 488.001, 'landed past the edge');
  }
});
