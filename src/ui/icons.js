// Our own little pictures, drawn in code: controller buttons, and one for everything in the wardrobe.
import { label, buttonOf, mouseOf } from '../core/input.js';

const PLUM = '#4A2355', GOLD = '#FFCB57', ROSE = '#FF5FA2', CREAM = '#FFF6EC', LILAC = '#B79CFF', SKY = '#7CCBFF', MINT = '#8FE3C8';
const WHERE = ['s', 'e', 'w', 'n']; // the four standard face buttons

/** the mouse, with the button to press filled in. Without a button: just the mouse */
export function mouseHTML(code) {
  const fill = (c) => (c === code ? ROSE : '#fff'), side = code === 'Mouse3' || code === 'Mouse4';
  return `<svg class="mouse" viewBox="0 0 32 40" aria-hidden="true" stroke="${PLUM}" stroke-width="2.4" stroke-linejoin="round"><path d="M16 3H14Q4 3 4 15V17H16Z" fill="${fill('Mouse0')}"/><path d="M16 3H18Q28 3 28 15V17H16Z" fill="${fill('Mouse2')}"/><path d="M4 17V25Q4 37 16 37T28 25V17Z" fill="#fff"/><rect x="13" y="7" width="6" height="9" rx="3" fill="${fill('Mouse1')}"/>${side ? `<rect x="1.500" y="${code === 'Mouse3' ? 24 : 18}" width="5" height="6" rx="2" fill="${ROSE}"/>` : ''}</svg>`;
}
/** the button as it looks on the thing in that child's hands: which one of the four, and what is printed on it */
export function keyHTML(pad, btn) {
  if (pad.viaMouse) { const m = mouseOf(pad, btn); if (m) return mouseHTML(m); }
  const text = label(pad, btn).replace('<', '&lt;'), k = pad.kind === 'pad' ? buttonOf(pad, btn) : -1, at = pad.family === 'plain' ? null : WHERE[k]; // an unknown pad: we know the number, not the place
  if (at) return `<span class="btn4 at-${at}"><i class="n"></i><i class="e"></i><i class="w"></i><i class="s"></i><b>${text}</b></span>`;
  return `<span class="cap${k > 3 && k < 8 ? ' top' : k > 11 ? ' dpad' : ''}">${text}</span>`;
}

const svg = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const shape = (d, fill, more = '') => `<path d="${d}" fill="${fill}" stroke="${PLUM}" stroke-width="1.6" ${more}/>`;
const dot = (x, y, r, fill, line = true) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${line ? ` stroke="${PLUM}" stroke-width="1.6"` : ''}/>`;

const face = (skin) => dot(24, 24, 11.5, skin) + dot(20, 25, 1.7, PLUM, false) + dot(28, 25, 1.7, PLUM, false) + `<path d="M20.5 30q3.500 2.800 7 0" fill="none" stroke="${PLUM}" stroke-width="1.600"/>`;
const fringe = (h) => shape('M12.5 24C11 12 18 9.500 24 9.500S37 12 35.500 24C33 19 29 18 27 15.500C24 20 17 20 12.500 24Z', h);
const HAIRS = {
  waves: (h, s) => shape('M11 22C10 3 38 3 37 22C42 27 36 31 41 37C38 45 31 43 31 37H17C17 43 10 45 7 37C12 31 6 27 11 22Z', h) + face(s) + fringe(h),
  pony: (h, s) => shape('M29 11C44 1 49 22 41 37C36 34 41 24 32 17Z', h) + face(s) + fringe(h) + dot(32, 12, 3.200, ROSE),
  puffs: (h, s) => dot(11, 12, 8.500, h) + dot(37, 12, 8.500, h) + face(s) + fringe(h),
  curls: (h, s) => [[11, 30], [9, 22], [12, 14], [19, 9], [29, 9], [36, 14], [39, 22], [37, 30]].map(([x, y]) => dot(x, y, 6, h)).join('') + face(s) + fringe(h),
  braids: (h, s) => [[12, 27], [10.500, 33.500], [9.500, 40], [36, 27], [37.500, 33.500], [38.500, 40]].map(([x, y]) => dot(x, y, 4, h)).join('') + face(s) + fringe(h) + dot(9.500, 45, 2.200, ROSE) + dot(38.500, 45, 2.200, ROSE),
  bob: (h, s) => shape('M9.500 24C9 3 39 3 38.500 24L39 34Q34 37 31 33H17Q14 37 9 34Z', h) + face(s) + shape('M13 21C13 11 18 10 24 10S35 11 35 21C28 17 20 17 13 21Z', h),
};
/** never throw over a missing picture: an empty dashed ring stands in */
const unknown = () => `<circle cx="24" cy="24" r="13" fill="none" stroke="${PLUM}" stroke-width="2.400" stroke-dasharray="4 6" opacity=".55"/>`;
Object.assign(HAIRS, {
  straight: (h, s) => shape('M10 22C9 2 39 2 38 22L39 44H30V30H18V44H9Z', h) + face(s) + fringe(h),
  afro: (h, s) => [[10, 24], [11, 15], [17, 9], [24, 7], [31, 9], [37, 15], [38, 24]].map(([x, y]) => dot(x, y, 8, h)).join('') + face(s),
  locs: (h, s) => [9, 13.500, 34.500, 39].map((x) => `<path d="M${x} 18V${x < 11 || x > 37 ? 37 : 42}" stroke="${PLUM}" stroke-width="5.600" fill="none"/><path d="M${x} 18V${x < 11 || x > 37 ? 37 : 42}" stroke="${h}" stroke-width="3.400" fill="none"/>`).join('') + shape('M10 24C9 4 39 4 38 24C32 15 16 15 10 24Z', h) + face(s) + fringe(h),
  bantu: (h, s) => face(s) + fringe(h) + [[12, 15], [24, 9], [36, 15]].map(([x, y]) => dot(x, y, 5, h) + dot(x, y - 4, 2.600, h)).join(''),
  cornrows: (h, s) => face(s) + fringe(h) + [15, 19.500, 24, 28.500, 33].map((x) => `<path d="M${x} 20Q${24 + (x - 24) * 0.800} 12 24 11" fill="none" stroke="${CREAM}" stroke-width="1"/>`).join('') + [[11, 30], [37, 30]].map(([x, y]) => dot(x, y, 3.500, h) + dot(x, y + 6, 3, GOLD)).join(''),
  crop: (h, s) => face(s) + shape('M12.500 22C10 8 22 8 26 9Q33 5 34 10Q38 14 35.500 22C32 14 17 14 12.500 22Z', h),
  hijab: (h, s) => shape('M24 5C9 5 9 22 11 30Q9 38 5 43Q24 48 43 43Q39 38 37 30C39 22 39 5 24 5Z', ROSE) + dot(24, 24, 11.500, s) + dot(20, 24, 1.700, PLUM, false) + dot(28, 24, 1.700, PLUM, false) + `<path d="M20.500 29q3.500 2.800 7 0" fill="none" stroke="${PLUM}" stroke-width="1.600"/>`,
});
const curl = (x, y, r, h) => dot(x, y, r, h) + `<path d="M${x - r * 0.5} ${y}a${r * 0.5} ${r * 0.5} 0 1 1 ${r * 0.6} ${r * 0.5}" fill="none" stroke="${PLUM}" stroke-width="1.200"/>`;
Object.assign(HAIRS, {
  spacebuns: (h, s) => curl(13, 9.500, 7, h) + curl(35, 9.500, 7, h) + face(s) + fringe(h),
  halfup: (h, s) => shape('M11 24C10 6 38 6 37 24C42 28 36 32 41 38C38 45 31 43 31 37H17C17 43 10 45 7 38C12 32 6 28 11 24Z', h) + curl(24, 7, 6, h) + face(s) + fringe(h),
  boxbraids: (h, s) => [8, 12, 16, 32, 36, 40].map((x, k) => `<path d="M${x} 18V41" stroke="${PLUM}" stroke-width="4.800" fill="none"/><path d="M${x} 18V41" stroke="${h}" stroke-width="2.800" stroke-dasharray="3 1.600" fill="none"/>` + dot(x, 43, 2.200, k & 1 ? ROSE : GOLD)).join('') + shape('M9 24C8 4 40 4 39 24C32 14 16 14 9 24Z', h) + face(s) + fringe(h),
  mermaid: (h, s) => face(s) + fringe(h) + [[35, 27, 5.500], [37, 33, 5], [36, 38.500, 4.300], [34, 43, 3.500]].map(([x, y, r]) => dot(x, y, r, h)).join('') + dot(38, 31, 2.400, ROSE) + dot(35, 40, 2.200, GOLD),
  crownbraid: (h, s) => face(s) + fringe(h) + [[11, 20], [13, 14], [18, 10], [24, 8.500], [30, 10], [35, 14], [37, 20]].map(([x, y], k) => dot(x, y, 4, h) + (k & 1 ? dot(x, y - 1, 1.800, k === 3 ? GOLD : ROSE) : '')).join(''),
});
/** eyes and a smile must show on every skin: light ones on the deepest tones */
const isDeep = (skin) => { const c = /^rgb/.test(skin) ? skin.match(/\d+/g).map(Number) : null; return !!c && c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 100; };
const FEATURES = [`r="1.7" fill="${PLUM}"`, `fill="none" stroke="${PLUM}" stroke-width="1.600"/>`, `r="2" fill="${PLUM}"`, `fill="none" stroke="${PLUM}" stroke-width="1.800"/>`, `stroke="${PLUM}" stroke-width="1.500"/>`];
const seen = (html, skin) => (isDeep(skin) ? FEATURES.reduce((h, f) => h.replaceAll(f, f.replace(PLUM, CREAM)), html).replaceAll(`fill="none" stroke="${PLUM}" stroke-width="2.400"`, `fill="none" stroke="${GOLD}" stroke-width="2.400"`) : html);
export const hairIcon = (id, hair, skin) => svg(HAIRS[id] ? seen(HAIRS[id](hair, skin), skin) : unknown());

const legs = (fill) => shape('M18 30h4.500v15h-4.500zM25.500 30H30v15h-4.500z', fill);
const bodice = (main) => dot(15.500, 12, 3.600, main) + dot(32.500, 12, 3.600, main) + shape('M17 8Q24 12 31 8L30 22H18Z', main);
const FITS = {
  twirl: (m, t) => legs(CREAM) + bodice(m) + shape('M18 21H30L43 38Q24 45 5 38Z', m) + `<path d="M7.500 37.500Q24 43.500 40.500 37.500" fill="none" stroke="${t}" stroke-width="3"/>`,
  skater: (m, t) => legs(PLUM) + shape('M17 7Q24 12 31 7L40 13L36 19L32 17V27H16V17L12 19L8 13Z', m) + shape('M16 26H32L37 37H11Z', t) + `<path d="M19 28l-3 8M24 28v8M29 28l3 8" fill="none" stroke="${PLUM}" stroke-width="1.200"/>`,
  tutu: (m, t) => legs(CREAM) + bodice(m) + [[10, 29], [17, 32], [24, 33], [31, 32], [38, 29]].map(([x, y]) => dot(x, y, 6.500, t)).join('') + shape('M15 21H33L39 30Q24 35 9 30Z', m),
  explore: (m, t) => shape('M16 7Q24 11 32 7L39 13L35 19L32 17V25H16V17L13 19L9 13Z', t) + shape('M16 23H32L34 45H26.500L24 32L21.500 45H14Z', m) + shape('M18 16h12v9H18z', m),
  gown: (m, t) => bodice(m) + shape('M18 21H30Q34 34 43 44Q24 48 5 44Q14 34 18 21Z', m) + [[18, 34], [29, 30], [32, 39], [15, 41]].map(([x, y]) => dot(x, y, 1.700, t, false)).join(''),
  tide: (m, t) => bodice(m) + shape('M18 21H30Q34 32 42 42Q38 48 33 44Q28.500 40 24 44Q19.500 48 15 44Q10 40 6 42Q14 32 18 21Z', m) + `<path d="M12 37q6-5 12 0t12 0" fill="none" stroke="${t}" stroke-width="2.600"/>`,
};
const topT = 'M16 7Q24 11 32 7L40 13L36 19L32 17V26H16V17L12 19L8 13Z', trews = 'M16 24H32L34 45H26.500L24 32L21.500 45H14Z';
const coatShape = 'M16 7Q24 12 32 7L42 30L36 32L33 22L38 42H10L15 22L12 32L6 30Z';
const buttons = (fill) => [15, 22, 29].map((y) => dot(24, y, 1.900, fill)).join('');
Object.assign(FITS, {
  dungarees: (m, t) => shape(topT, t) + shape(trews, m) + shape('M18 17h12v9H18z', m) + `<path d="M19 17l-2-9M29 17l2-9" stroke="${m}" stroke-width="3" fill="none"/>` + dot(19.500, 19, 1.700, GOLD) + dot(28.500, 19, 1.700, GOLD),
  football: (m, t) => legs(m) + shape(topT, m) + `<path d="M16.500 18h15" stroke="${t}" stroke-width="4" fill="none"/>` + shape('M16 26H32L34 36H26L24 31L22 36H14Z', t) + star(24, 13, 4, CREAM),
  space: (m) => shape(topT, CREAM) + shape(trews, CREAM) + shape('M18 13h12v8H18z', LILAC) + dot(21, 17, 1.500, ROSE, false) + dot(24, 17, 1.500, GOLD, false) + dot(27, 17, 1.500, MINT, false) + `<path d="M18 8q6 4 12 0M16 27h16M15 40h7M26 40h7" fill="none" stroke="${m}" stroke-width="2.600"/>`,
  rain: (m, t) => legs(PLUM) + shape(coatShape, m) + buttons(t) + shape('M17 45h6v-6h-6zM25 45h6v-6h-6z', t),
  knight: (m) => legs(LILAC) + shape(topT, LILAC) + shape('M17 12H31L34 39H14Z', m) + star(24, 21, 6, GOLD) + `<path d="M16 28h16" stroke="${PLUM}" stroke-width="2.600" fill="none"/>`,
  festive: (m, t) => bodice(m) + shape('M18 21H30L39 44Q24 48 9 44Z', m) + shape('M31 8L36 10L22 24L14 27L15 21Z', t) + `<path d="M11 41q13 4 26 0" fill="none" stroke="${GOLD}" stroke-width="3"/>`,
  kimono: (m, t) => shape('M16 7Q24 11 32 7L44 14V28H33V45H15V28H4V14Z', m) + `<path d="M19 8.500L27 21M29 8.500L22 17" fill="none" stroke="${t}" stroke-width="2.800"/>` + shape('M15 21h18v7H15z', GOLD),
  coat: (m) => legs(PLUM) + shape(coatShape, m) + buttons(GOLD) + [12, 18, 24, 30, 36].map((x) => dot(x, 42, 3.200, CREAM)).join('') + [19, 24, 29].map((x) => dot(x, 9, 3, CREAM)).join(''),
});
const JEAN = '#6F93C9';
Object.assign(FITS, {
  hoodie: (m, t) => legs(PLUM) + shape('M14 9Q24 -1 34 9L31 14H17Z', m) + shape('M16 9Q24 15 32 9L43 27L37 31L33 22V37H15V22L11 31L5 27Z', m) + shape('M18 27h12l2 7H16z', t) + `<path d="M21 13v7M27 13v7" stroke="${CREAM}" stroke-width="2" fill="none"/>`,
  varsity: (m, t) => legs(JEAN) + shape('M16 8L5 27L11 31L16 22Z', CREAM) + shape('M32 8L43 27L37 31L32 22Z', CREAM) + shape('M16 7Q24 12 32 7L33 36H15Z', m) + `<path d="M24 11v24M15.500 34h17" stroke="${t}" stroke-width="2.400" fill="none"/>` + star(29, 18, 4.500, GOLD),
  denim: (m, t) => legs(CREAM) + shape('M16 26H32L39 40Q24 45 9 40Z', m) + shape('M16 7Q24 11 32 7L42 25L36 28L32 20V27H16V20L12 28L6 25Z', JEAN) + shape('M21 9h6v18h-6z', t) + dot(18.500, 17, 1.500, GOLD, false) + dot(29.500, 17, 1.500, GOLD, false),
  track: (m, t) => shape(topT, m) + shape(trews, m) + `<path d="M24 10v15M10 13l4 5M38 13l-4 5M17 27l-1.500 17M31 27l1.500 17" stroke="${t}" stroke-width="2.600" fill="none"/>`,
  street: (m, t) => shape('M15 27H33L36 45H27L24 34L21 45H12Z', '#7A6A8E') + shape('M15 7Q24 12 33 7L44 17L38 24L34 20V34H14V20L10 24L4 17Z', m) + star(24, 21, 7, t),
  disco: (m, t) => bodice(m) + shape('M18 21H30L38 45H26L24 32L22 45H10Z', m) + shape('M12.500 38L22.500 40L22 45H10ZM35.500 38L25.500 40L26 45H38Z', t) + `<path d="M17.500 22h13" stroke="${GOLD}" stroke-width="3" fill="none"/>` + [[21, 14], [27, 17], [20, 29], [28, 32]].map(([x, y]) => dot(x, y, 1.300, CREAM, false)).join(''),
});
export const outfitIcon = (id, main, trim) => svg(FITS[id] ? FITS[id](main, trim) : unknown());

const star = (x, y, r, fill) => shape(`M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z`, fill);
const EXTRA = {
  none: () => `<circle cx="24" cy="24" r="13" fill="none" stroke="${PLUM}" stroke-width="2.400" stroke-dasharray="4 6" opacity=".55"/>`,
  bow: () => shape('M24 23C16 10 5 12 7 24S18 34 24 25Z', ROSE) + shape('M24 23C32 10 43 12 41 24S30 34 24 25Z', ROSE) + shape('M23 26L16 40L21 38L24 42L27 38L32 40L25 26Z', ROSE) + dot(24, 24, 4.500, GOLD),
  flower: () => `<path d="M6 32Q24 12 42 32" fill="none" stroke="#3FB894" stroke-width="3.500"/>` + [[9, 29, ROSE], [16, 22, GOLD], [24, 20, LILAC], [32, 22, SKY], [39, 29, ROSE]].map(([x, y, c]) => [0, 1, 2, 3, 4].map((k) => dot(+(x + Math.cos(k * 1.257) * 3.4).toFixed(1), +(y + Math.sin(k * 1.257) * 3.4).toFixed(1), 2.8, c, false)).join('') + dot(x, y, 2.200, CREAM)).join(''),
  ears: () => shape('M6 38L11 9L24 30Z', LILAC) + shape('M42 38L37 9L24 30Z', LILAC) + shape('M11 30L12.500 17L19 29Z', '#FFA8CB') + shape('M37 30L35.500 17L29 29Z', '#FFA8CB') + `<path d="M5 40Q24 30 43 40" fill="none" stroke="${PLUM}" stroke-width="3"/>`,
  tiara: () => shape('M6 36L9 17L17 27L24 11L31 27L39 17L42 36Q24 30 6 36Z', GOLD) + dot(24, 27, 3.200, ROSE) + dot(14, 30, 2.200, SKY) + dot(34, 30, 2.200, SKY),
  horn: () => shape('M24 4L33 40Q24 45 15 40Z', CREAM) + `<path d="M19 33l11-5M20.500 26l8-4M22 19l5-2.500" fill="none" stroke="${LILAC}" stroke-width="2.800"/>` + star(39, 12, 6, GOLD),
};
Object.assign(EXTRA, {
  crown: () => shape('M10 38V14L18 24L24 9L30 24L38 14V38Z', GOLD) + shape('M10 32h28v7H10z', GOLD) + dot(24, 35.500, 2.600, ROSE) + dot(10, 13, 2.800, SKY) + dot(24, 8, 2.800, ROSE) + dot(38, 13, 2.800, SKY),
  beanie: () => shape('M9 34C9 8 39 8 39 34Z', LILAC) + shape('M7 33h34v9H7z', ROSE) + dot(24, 11, 6, CREAM),
  sunhat: () => shape('M3 33Q24 22 45 33Q24 47 3 33Z', '#F2D58A') + shape('M13 32C13 10 35 10 35 32Q24 37 13 32Z', '#F2D58A') + `<path d="M13.500 29q10.500 5 21 0" fill="none" stroke="${ROSE}" stroke-width="3.500"/>`,
  phones: () => `<path d="M10 30C9 4 39 4 38 30" fill="none" stroke="${PLUM}" stroke-width="4"/>` + shape('M6 25h9v17H6z', ROSE) + shape('M33 25h9v17h-9z', ROSE),
  clips: () => star(16, 14, 9, GOLD) + star(27, 25, 9, ROSE) + star(36, 37, 8, SKY),
  backpack: () => shape('M18 10q6-8 12 0', 'none') + shape('M12 16Q24 4 36 16L38 43H10Z', SKY) + shape('M15 29h18v11H15z', LILAC) + star(24, 34.500, 5, GOLD),
});
Object.assign(EXTRA, {
  cap: () => shape('M10 30C10 8 38 8 38 30Z', SKY) + shape('M8 30Q26 24 46 34Q42 40 30 36Q18 33 8 34Z', ROSE) + star(24, 20, 6, GOLD),
  bucket: () => shape('M14 25L17 10Q24 7 31 10L34 25Z', MINT) + shape('M14 23Q24 27 34 23L43 37Q24 44 5 37Z', MINT) + `<path d="M13.500 24q10.500 4 21 0" stroke="${ROSE}" stroke-width="2.800" fill="none"/>` + dot(30, 17, 3, CREAM),
  catphones: () => shape('M11 17L10 4L21 10Z', LILAC) + shape('M37 17L38 4L27 10Z', LILAC) + `<path d="M10 31C9 5 39 5 38 31" fill="none" stroke="${PLUM}" stroke-width="4.500"/>` + shape('M6 26h9v16H6z', LILAC) + shape('M33 26h9v16h-9z', LILAC),
  bunny: () => shape('M20 34C10 26 9 5 15 4S24 20 23 34Z', CREAM) + shape('M28 34C38 26 41 13 35 6S25 20 25 34Z', CREAM) + shape('M19 28C14 22 13 11 15.500 10S20 20 20 28Z', '#FFA8CB') + shape('M29 28C34 23 36 14 34 12S28 20 28 28Z', '#FFA8CB') + `<path d="M6 41Q24 27 42 41" fill="none" stroke="${ROSE}" stroke-width="4"/>`,
  daisy: () => Array.from({ length: 9 }, (_, k) => dot(+(24 + Math.cos(k * 0.698) * 12).toFixed(1), +(24 + Math.sin(k * 0.698) * 12).toFixed(1), 6, CREAM)).join('') + dot(24, 24, 7.500, GOLD),
});
export const extraIcon = (id) => svg(EXTRA[id] ? EXTRA[id]() : unknown());

const pair = (body) => body + `<g transform="matrix(-1 0 0 1 48 0)">${body}</g>`;
const WING = {
  fairy: () => svg(pair(shape('M22 24C14 4 2 4 4 12S14 26 22 24Z', '#CDEBFF') + shape('M22 26C12 28 5 36 9 42S20 36 22 26Z', '#E4D6FF'))),
  butterfly: () => svg(pair(shape('M23 24C20 6 2 3 3 16S14 28 23 24Z', LILAC) + shape('M23 26C12 25 6 33 10 40S23 39 23 26Z', ROSE) + dot(10, 14, 3, GOLD, false) + dot(13, 35, 2.400, CREAM, false)) + `<path d="M24 17v22" stroke="${PLUM}" stroke-width="3"/>`),
  feather: () => svg(pair(shape('M23 26C19 8 8 6 3 8Q6 13 5 15Q9 18 7 22Q12 24 10 29Q17 30 16 35Q22 35 23 26Z', CREAM) + `<path d="M22 24C16 17 11 14 6 13M22 28C17 24 14 22 9 22" fill="none" stroke="${MINT}" stroke-width="1.800"/>`)),
};
WING.dragonfly = () => svg(pair(shape('M23 22C16 12 4 8 3 13S14 23 23 24Z', '#CDEBFF') + shape('M23 26C14 24 5 27 5 31S18 33 23 28Z', MINT)) + `<path d="M24 15v26" stroke="${PLUM}" stroke-width="3"/>` + dot(24, 14, 3, LILAC));
WING.petal = () => svg(pair(shape('M23 25C18 6 6 5 8 14Q11 22 23 25Z', '#FFA8CB') + shape('M23 26C10 17 2 21 5 27S16 30 23 26Z', ROSE) + shape('M23 28C14 28 8 36 13 40S22 35 23 28Z', CREAM)));
export const wingIcon = (id) => (WING[id] ? WING[id]() : svg(unknown()));

// ---------------------------------------------------------------- the newer rows: (skin, main colour) => body
const head = (skin) => dot(24, 24, 17, skin);
const mouth = `<path d="M19 33q5 4 10 0" fill="none" stroke="${PLUM}" stroke-width="1.800"/>`;
const eyesAt = (draw) => draw(16.500) + draw(31.500);
const EYE_SHAPE = {
  round: (x) => dot(x, 23, 5, CREAM) + dot(x, 24, 3, PLUM, false),
  almond: (x) => shape(`M${x - 6} 25Q${x} 14 ${x + 6} 21Q${x} 31 ${x - 6} 25Z`, CREAM) + dot(x, 23, 2.800, PLUM, false),
  sparkle: (x) => dot(x, 23, 6.200, CREAM) + dot(x, 24, 4.400, PLUM, false) + dot(x - 1.800, 21.500, 1.800, CREAM, false) + dot(x + 2, 26, 1, CREAM, false),
  gentle: (x) => shape(`M${x - 6} 23Q${x} 16 ${x + 6} 23Q${x} 31 ${x - 6} 23Z`, CREAM) + dot(x, 24, 2.600, PLUM, false),
};
const plainEyes = dot(18, 22, 2, PLUM, false) + dot(30, 22, 2, PLUM, false);
const CHEEK = {
  rosy: () => dot(13.500, 29, 4, ROSE, false) + dot(34.500, 29, 4, ROSE, false),
  freckles: () => [[11, 27], [15, 29], [12, 31], [37, 27], [33, 29], [36, 31]].map(([x, y]) => dot(x, y, 1.200, PLUM, false)).join(''),
  hearts: () => [13, 35].map((x) => shape(`M${x} 33L${x - 4.500} 28Q${x - 4} 23.500 ${x} 27Q${x + 4} 23.500 ${x + 4.500} 28Z`, ROSE)).join(''),
  stars: () => star(13, 29, 5.500, GOLD) + star(35, 29, 5.500, GOLD),
  rainbow: () => [13, 35].map((x) => [ROSE, GOLD, SKY].map((c, k) => `<path d="M${x - 6 + k * 1.800} 31A${6 - k * 1.800} ${6 - k * 1.800} 0 0 1 ${x + 6 - k * 1.800} 31" fill="none" stroke="${c}" stroke-width="1.800"/>`).join('')).join(''),
  natural: () => '',
};
const lens = { round: (x) => `<circle cx="${x}" cy="23" r="6.500"/>`, square: (x) => `<rect x="${x - 6.500}" y="17.500" width="13" height="11" rx="2.500"/>`,
  heart: (x) => `<path d="M${x} 31L${x - 7} 23Q${x - 7} 16 ${x} 20Q${x + 7} 16 ${x + 7} 23Z"/>`, star: (x) => `<path d="M${x} 14l2.600 6h6l-4.800 4.200 1.800 6.800-5.600-3.800-5.600 3.800 1.800-6.800-4.800-4.200h6z"/>` };
Object.assign(lens, { cateye: (x) => { const o = x < 24 ? -1 : 1; return `<path d="M${x - o * 6.500} 20Q${x} 17 ${x + o * 9} 14Q${x + o * 8} 28 ${x} 28.500T${x - o * 6.500} 20Z"/>`; }, shades: (x) => `<rect x="${x - 7}" y="17" width="14" height="11" rx="4" fill="${PLUM}"/><path d="M${x - 3} 21l3-1.500" stroke="#fff"/>`,
  flower: (x) => [0, 1, 2, 3, 4].map((k) => `<circle cx="${(x + Math.sin(k * 1.257) * 4.4).toFixed(1)}" cy="${(23 - Math.cos(k * 1.257) * 4.4).toFixed(1)}" r="3.400" fill="${MINT}"/>`).join('') + `<circle cx="${x}" cy="23" r="3.200" fill="${CREAM}"/>` });
const bit = (x, y, c, r = 1.6) => dot(x, y, r, c, false), petals = (x, y, c, r = 3) => [0, 1, 2, 3, 4].map((k) => bit(+(x + Math.cos(k * 1.257) * r).toFixed(1), +(y + Math.sin(k * 1.257) * r).toFixed(1), c, r * 0.7)).join('') + bit(x, y, CREAM, r * 0.5);
const PAINT = {
  none: () => '',
  butterfly: () => [-1, 1].map((s) => `<g transform="translate(24 24) scale(${s} 1)"><ellipse cx="9" cy="-4.500" rx="7.500" ry="5.500" transform="rotate(-25 9 -4.500)" fill="${LILAC}"/><ellipse cx="9" cy="4.500" rx="5.500" ry="4" transform="rotate(25 9 4.500)" fill="${ROSE}"/></g>`).join(''),
  cat: () => shape('M21.500 25h5L24 28.500Z', ROSE) + [-1, 1].map((s) => `<path d="M${24 + s * 7} 27l${s * 8}-2.500M${24 + s * 7} 29.500h${s * 8.500}M${24 + s * 7} 32l${s * 8} 2.500" stroke="${PLUM}" stroke-width="1.500"/>`).join(''),
  tiger: () => [-1, 1].map((s) => bit(24 + s * 10, 28, '#FF9A3D', 5.500) + `<path d="M${24 + s * 16} 24l${-s * 5} 1.500M${24 + s * 16} 29l${-s * 6} 0M${24 + s * 14} 34l${-s * 5}-1" stroke="${PLUM}" stroke-width="2"/>`).join('') + `<path d="M24 8v6M19 9.500l1.500 4.500M29 9.500l-1.500 4.500" stroke="${PLUM}" stroke-width="2.200"/>`,
  flowers: () => petals(36, 17, ROSE, 3.500) + petals(38, 26, SKY, 2.800) + petals(33, 32, GOLD, 3) + petals(12, 31, LILAC, 3.300),
  glitter: () => [[10, 24, ROSE], [12, 29, GOLD], [16, 31, SKY], [9, 19, MINT], [20, 30, LILAC], [38, 24, ROSE], [36, 29, GOLD], [32, 31, SKY], [39, 19, MINT], [28, 30, LILAC]].map(([x, y, c]) => bit(x, y, c, 1.900)).join('') + star(12, 26, 3.500, GOLD) + star(36, 26, 3.500, GOLD),
  mask: () => shape('M24 18Q14 12 7.500 17Q8 28 16 28Q21 28 24 24Q27 28 32 28Q40 28 40.500 17Q34 12 24 18Z', '#8E6BFF') + dot(17, 22, 3, CREAM) + dot(31, 22, 3, CREAM),
};
const STREAK = { none: [], pink: [ROSE], blue: ['#4FA8FF'], purple: ['#9A6BFF'], mint: ['#4FE0B8'], gold: [GOLD], rainbow: [ROSE, GOLD, MINT, SKY, LILAC] };
const cord = (c, w = 2.4) => `<path d="M8 8Q10 32 24 33T40 8" fill="none" stroke="${PLUM}" stroke-width="${w + 2}"/><path d="M8 8Q10 32 24 33T40 8" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const onLoop = (n, draw) => Array.from({ length: n }, (_, k) => { const t = k / (n - 1), a = Math.PI * (1 - t); return draw(+(24 + Math.cos(a) * 16).toFixed(1), +(10 + Math.sin(a) * 23).toFixed(1), k); }).join('');
const HEART = (x, y, r, c) => shape(`M${x} ${y + r}L${x - r} ${y}Q${x - r} ${y - r} ${x} ${y - r * 0.4}Q${x + r} ${y - r} ${x + r} ${y}Z`, c);
const NECK = {
  none: () => '',
  beads: () => onLoop(9, (x, y, k) => dot(x, y, 4, [ROSE, '#FFB199', '#FFE08A', MINT, SKY, LILAC][k % 6])),
  locket: () => cord(GOLD, 1.4) + HEART(24, 36, 8, ROSE),
  scarf: () => shape('M28 22L37 24L36 45H27Z', SKY) + shape('M7 12Q24 25 41 12Q45 20 38 26Q24 34 10 26Q3 20 7 12Z', SKY) + `<path d="M27.500 38h8M14 19l-2 8M34 19l2 7" stroke="${CREAM}" stroke-width="2.600" fill="none"/>`,
  bandana: () => shape('M6 13Q24 23 42 13L24 43Z', ROSE) + [[18, 23], [30, 23], [24, 32], [24, 21]].map(([x, y]) => bit(x, y, CREAM, 2)).join(''),
  garland: () => onLoop(6, (x, y, k) => petals(x, y, [ROSE, GOLD, LILAC, SKY, ROSE, GOLD][k], 4.600)),
  bowtie: () => shape('M23 24L6 13V35Z', ROSE) + shape('M25 24L42 13V35Z', ROSE) + dot(24, 24, 5, GOLD),
  medal: () => shape('M12 4h8l6 20h-7z', ROSE) + shape('M36 4h-8l-6 20h7z', SKY) + dot(24, 33, 11, GOLD) + star(24, 33, 7.500, CREAM),
};
const AID_COL = { sky: SKY, rose: ROSE, star: GOLD };
const SHOE = {
  match: (m) => shape('M8 30Q10 20 20 20L24 28L38 30Q44 36 40 40H8Z', m) + star(34, 14, 7, GOLD),
  sneakers: (m) => shape('M7 28Q9 16 20 16L25 27L39 29Q45 35 41 39H7Z', m) + shape('M7 36h35v7H7z', CREAM) + `<path d="M19 22l7-2M21 26l7-2" stroke="${CREAM}" stroke-width="2.400" fill="none"/>`,
  boots: (m) => shape('M10 7H25V28L39 31Q45 36 41 42H10Z', m) + shape('M10 7h15v6H10z', GOLD),
  sandals: (m, s) => shape('M7 33Q12 25 22 27L40 32Q44 36 40 39H9Z', s) + shape('M7 37h35v5H7z', '#8A5A44') + `<path d="M16 37Q18 24 24 37M29 37Q32 27 36 37" fill="none" stroke="${m}" stroke-width="3.500"/>`,
  bunny: () => shape('M14 24Q8 6 15 6T21 24ZM25 24Q29 6 35 8T31 25Z', '#FFD3E4') + shape('M7 30Q12 19 27 21T42 33Q40 42 24 42T7 30Z', '#FFD3E4') + dot(30, 30, 2, PLUM, false) + dot(38, 34, 2.200, ROSE, false),
};
Object.assign(SHOE, {
  hightops: (m) => shape('M9 7H24V22L39 29Q45 35 41 39H9Z', m) + shape('M8 36h34v7H8z', CREAM) + star(16.500, 19, 5, CREAM) + `<path d="M22 24l6-2M26 27l6-2" stroke="${CREAM}" stroke-width="2.200" fill="none"/>`,
  platforms: (m) => shape('M8 22Q10 13 20 13L25 21L39 24Q44 28 41 31H8Z', m) + [ROSE, '#FFE08A', MINT, SKY].map((c, k) => `<rect x="8" y="${31 + k * 3.4}" width="34" height="3.400" fill="${c}"/>`).join('') + `<rect x="8" y="31" width="34" height="13.600" rx="2" fill="none" stroke="${PLUM}" stroke-width="1.600"/>`,
  glitter: (m) => shape('M8 30Q10 20 20 20L24 28L38 30Q44 36 40 40H8Z', m) + [[14, 27], [18, 33], [26, 35], [34, 35], [12, 35]].map(([x, y]) => bit(x, y, CREAM, 1.500)).join('') + star(36, 14, 6, GOLD) + star(26, 9, 4, ROSE) + star(43, 23, 3.500, GOLD),
});
const card = (m) => shape('M8 8h32v32H8z', m);
const PRINT = {
  plain: () => '',
  dots: () => [[16, 16], [31, 17], [23, 26], [15, 33], [33, 32]].map(([x, y]) => dot(x, y, 3.200, CREAM, false)).join(''),
  stars: () => star(17, 17, 6, GOLD) + star(31, 30, 7, GOLD) + star(33, 15, 4, CREAM),
  flowers: () => [[17, 18], [31, 31]].map(([x, y]) => [0, 1, 2, 3, 4].map((k) => dot(+(x + Math.cos(k * 1.257) * 4.4).toFixed(1), +(y + Math.sin(k * 1.257) * 4.4).toFixed(1), 3.200, CREAM, false)).join('') + dot(x, y, 2.600, GOLD, false)).join(''),
  rainbow: () => [ROSE, '#FFB199', '#FFE08A', MINT, SKY, LILAC].map((c, k) => dot(14 + (k % 3) * 10, 18 + Math.floor(k / 3) * 12, 3.600, c)).join(''),
};
Object.assign(PRINT, {
  hearts: () => HEART(17, 18, 5.500, ROSE) + HEART(31, 21, 5, CREAM) + HEART(23, 32, 5.500, CREAM),
  clouds: () => [[17, 18], [30, 31]].map(([x, y]) => bit(x, y - 1.500, CREAM, 4.500) + bit(x - 5, y + 1, CREAM, 3.400) + bit(x + 5, y + 1, CREAM, 3.400)).join(''),
  butterflies: () => [[17, 18, GOLD], [31, 31, CREAM]].map(([x, y, c]) => bit(x - 3.500, y - 2, c, 3.600) + bit(x + 3.500, y - 2, c, 3.600) + bit(x - 2.800, y + 3, c, 2.700) + bit(x + 2.800, y + 3, c, 2.700) + `<path d="M${x} ${y - 4}v9" stroke="${PLUM}" stroke-width="1.600"/>`).join(''),
});
const kid = (x, top, m) => dot(x, top + 6, 6, CREAM) + shape(`M${x - 6} ${top + 13}H${x + 6}L${x + 8} 44H${x - 8}Z`, m);
const HEIGHT = { 1: 12, 0.93: 19, 1.06: 5 };
const BUDDY = {
  none: (s) => dot(24, 24, 13, s) + plainEyes + mouth,
  fairy: () => shape('M18 22C8 8 2 16 8 23ZM30 22C40 8 46 16 40 23Z', '#CDEBFF') + dot(24, 26, 10, '#FFE08A') + dot(21, 23, 2.500, CREAM, false),
  butterflies: () => [[14, 17, ROSE], [33, 32, LILAC]].map(([x, y, c]) => shape(`M${x} ${y}C${x - 3} ${y - 12} ${x - 14} ${y - 9} ${x - 10} ${y}C${x - 13} ${y + 8} ${x - 4} ${y + 10} ${x} ${y}C${x + 3} ${y - 12} ${x + 14} ${y - 9} ${x + 10} ${y}C${x + 13} ${y + 8} ${x + 4} ${y + 10} ${x} ${y}Z`, c)).join(''),
  cloud: () => shape('M11 27C3 26 6 14 15 16C16 6 33 6 33 16C43 13 46 27 37 27Z', CREAM) + [[14, 36], [24, 41], [35, 35]].map(([x, y]) => shape(`M${x} ${y + 4}L${x - 4} ${y}Q${x - 3} ${y - 4} ${x} ${y - 1}Q${x + 3} ${y - 4} ${x + 4} ${y}Z`, ROSE)).join(''),
  kite: () => shape('M28 4L42 18L28 33L14 18Z', SKY) + `<path d="M28 4v29M14 18h28M28 33q-12 2-9 8t-13 4" fill="none" stroke="${PLUM}" stroke-width="1.600"/>` + dot(19, 40, 2.600, ROSE) + dot(9, 45, 2.600, GOLD),
  star: () => star(24, 24, 21, GOLD) + dot(20, 23, 1.800, PLUM, false) + dot(28, 23, 1.800, PLUM, false) + `<path d="M21 28q3 2.500 6 0" fill="none" stroke="${PLUM}" stroke-width="1.600"/>`,
};
const CHOICE = {
  eyes: (id, skin) => EYE_SHAPE[id] && head(skin) + eyesAt(EYE_SHAPE[id]) + mouth,
  cheeks: (id, skin) => CHEEK[id] && head(skin) + plainEyes + mouth + CHEEK[id](),
  specs: (id, skin) => (id === 'none' ? head(skin) + plainEyes + mouth : lens[id] && head(skin) + plainEyes + mouth + `<g fill="none" stroke="${PLUM}" stroke-width="2.400">${lens[id](15)}${lens[id](33)}<path d="M21.500 22q2.500-3 5 0"/></g>`),
  aid: (id, skin) => {
    const ear = shape('M16 14C30 6 40 18 34 28Q30 32 30 38Q24 46 18 38', skin) + `<path d="M22 20q8-4 7 6t-7 7" fill="none" stroke="${PLUM}" stroke-width="1.600"/>`;
    if (id === 'none') return ear;
    return AID_COL[id] && ear + shape('M34 10q9 4 7 17t-8 9q-3-4 0-9t1-17Z', AID_COL[id]) + `<path d="M34 11Q24 8 23 26" fill="none" stroke="${AID_COL[id]}" stroke-width="2.600"/>` + dot(23, 27, 3.600, AID_COL[id]) + (id === 'star' ? star(37.500, 24, 5, ROSE) : '');
  },
  paint: (id, skin) => PAINT[id] && head(skin) + (id === 'mask' ? PAINT[id]() : PAINT[id]() + plainEyes) + mouth,
  streak: (id, skin, hair) => STREAK[id] && shape('M8 6Q24 0 40 6V38Q36 46 32 38Q28 47 24 38Q20 47 16 38Q12 46 8 38Z', hair) + STREAK[id].map((c, k, l) => `<path d="M${l.length > 1 ? 12 + k * 6 : 16} 8V38" stroke="${c}" stroke-width="4"/>` + (l.length > 1 ? '' : `<path d="M32 8V38" stroke="${c}" stroke-width="4"/>`)).join(''),
  neck: (id) => (id === 'none' ? unknown() : NECK[id]?.()),
  shoes: (id, skin, main) => SHOE[id]?.(main, skin),
  print: (id, skin, main) => PRINT[id] && card(main) + PRINT[id](),
  height: (id, skin, main) => HEIGHT[id] && kid(24, HEIGHT[id], main) + `<path d="M7 5v39M4 5h6M4 24h6M4 44h6" fill="none" stroke="${PLUM}" stroke-width="2"/>`,
  buddy: (id, skin) => BUDDY[id]?.(skin),
};
/** pictures for every row added after the first eight */
export const choiceIcon = (key, id, skin, main) => svg((['cheeks', 'specs', 'paint', 'eyes'].includes(key) && CHOICE[key]?.(id, skin, main) && seen(CHOICE[key](id, skin, main), skin)) || CHOICE[key]?.(id, skin, main) || (key === 'print' && id === 'plain' ? card(main) : unknown()));
/** a whole ready-made outfit: the clothes, with its hat and its necklace tucked in the corners */
export const styleIcon = (o, main, trim) => {
  const inner = (s) => s.replace(/^<svg[^>]*>|<\/svg>$/g, ''), corner = (s, x, y) => `<g transform="translate(${x} ${y}) scale(.42)">${inner(s)}</g>`;
  return svg(`<g transform="translate(4 8) scale(.84)">${inner(outfitIcon(o.outfit, main, trim))}</g>` + (o.extra === 'none' ? '' : corner(extraIcon(o.extra), 0, 0)) + (o.neck === 'none' ? '' : corner(choiceIcon('neck', o.neck), 28, 0)));
};
export const swatch = (color) => `<span class="swatch" style="--k:${color}"></span>`;
