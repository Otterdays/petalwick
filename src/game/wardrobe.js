// The Dressing Rose beside the spawn: dress up at the mirrors, take a surprise outfit from the wardrobe, or put on fresh
// clothes from the basket. Skin, hair, eyes, height, glasses and hearing aids are who a child is, so the basket leaves them alone.
import { C, mix } from '../brand.js';
import { defaultLook, randomLook } from '../actors/doll.js';
import { surprise } from '../ui/logic.js';
import { ROSE, STAGE, MAT, RACK, BASKET, roseAt } from '../world/wardrobe.js';

const CLOTHES = ['outfit', 'fabric', 'extra', 'wings', 'shoes', 'print', 'neck', 'paint', 'streak', 'cheeks'];
/** the same child in the simple clothes they first arrived in: always dressed, never nothing */
export const freshLook = (look, slot) => { const first = defaultLook(slot), out = { ...look }; for (const k of CLOTHES) out[k] = first[k]; return out; };

export class Wardrobe {
  constructor(game) { this.g = game; this.y = game.world.height(ROSE.x, ROSE.z) + STAGE; this.at = { mat: roseAt(MAT), rack: roseAt(RACK), basket: roseAt(BASKET) }; this.seen = [false, false, false, false, false]; }
  offer(p, put) {
    const { mat, rack, basket } = this.at, y = this.y;
    put(mat[0], y, mat[1], 1.25, { icon: '👗', text: 'Dress up', go: () => this.open(p) });
    put(rack[0], y, rack[1], 0.95, { icon: '🎲', text: 'Surprise outfit', go: () => this.wear(p, surprise(p.look, () => randomLook(Math.random), (kind, id) => this.g.unlocked(kind, id)), 'gift') });
    put(basket[0], y, basket[1], 0.95, { icon: '🧺', text: 'Fresh clothes', go: () => this.wear(p, freshLook(p.look, p.slot), 'whoosh') });
  }
  open(p) { // the menu's own wardrobe; the child faces out, towards everybody
    p.x = this.at.mat[0]; p.z = this.at.mat[1]; p.ui = 'dress'; p.dressRow = 4; p.dance = -1; p.emote = null; p.vx = p.vz = 0; p.yaw = p.moveYaw = ROSE.ry; this.g.fx('open', p); p.pad.swallow();
  }
  /** change clothes with a twirl. The old look goes on the undo list of the dress-up screen */
  wear(p, look, sound) {
    const g = this.g; (p.past ||= []).push(p.look); if (p.past.length > 30) p.past.shift(); p.look = look; g.dress('doll' + p.slot, p); g.dirtySave = true;
    g.fx(sound, p); g.rumble(p, 0.2, 0.5, 140); p.hairV[2] += 4; p.emote = 'cheer'; p.emoteT = 1.3; p.dance = -1;
    for (let k = 0; k < 26; k++) { const a = k * 0.7, r = 0.75; g.gfx.spawn(p.x + Math.cos(a) * r, p.y + k * 0.075, p.z + Math.sin(a) * r, -Math.sin(a) * 1.6, 0.7, Math.cos(a) * 1.6, { size: 0.24, col: mix(k & 1 ? p.brand.color : C.gold, C.white, 0.35), life: 1.1, shape: k % 3 ? 4 : 3, spin: 3, add: 0.7, delay: k * 0.018 }); }
  }
  update(dt) {
    const g = this.g; for (const p of g.players) { const here = Math.hypot(p.x - ROSE.x, p.z - ROSE.z) < 2.9; if (here && !this.seen[p.slot]) g.fx('pop', p); this.seen[p.slot] = here; }
    if (g.players.some((p) => Math.hypot(p.x - ROSE.x, p.z - ROSE.z) < 30) && Math.random() < dt * 2.2) { const a = Math.random() * 6.28; g.petal(ROSE.x + Math.cos(a) * 2.6, this.y + 2 + Math.random() * 1.4, ROSE.z + Math.sin(a) * 2.6, C.rose, 0.35); }
  }
}
