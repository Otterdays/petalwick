// Dress-up: a rail of big pictures down the side (up/down), and every choice for that row as pictures (left/right).
// The doll in the mirror is the real preview; wrapped-up choices show as presents, never as anything to buy.
import { FABRIC, SKIN, HAIR, css } from '../brand.js';
import { lookOf } from '../core/input.js';
import { keyHTML, hairIcon, outfitIcon, extraIcon, wingIcon, choiceIcon } from './icons.js';
import { DRESS_ROWS, GO_ROW, dressOptions, PAGE, RAIL, railStart } from './logic.js';

function picture(key, id, look) {
  if (key === 'hair') return hairIcon(id, css(HAIR[look.hairCol]), css(SKIN[look.skin]));
  if (key === 'outfit') return outfitIcon(id, css(FABRIC[look.fabric][0]), css(FABRIC[look.fabric][1]));
  if (key === 'extra') return extraIcon(id);
  if (key === 'wings') return wingIcon(id);
  return choiceIcon(key, id, css(SKIN[look.skin]), css(FABRIC[look.fabric][0]));
}

export function drawDress(t, p, g) {
  const pad = p.pad, unlocked = (kind, id) => g.unlocked(kind, id);
  const sig = [JSON.stringify(p.look), p.dressRow, g.gifts, lookOf(pad)].join();
  if (t.sig === sig) return; t.sig = sig;
  const icons = [...DRESS_ROWS.map((r) => r.icon), '▶️'], from = railStart(p.dressRow, icons.length);
  const rail = `<u class="${from ? '' : 'end'}" data-go="nav:up">▲</u>` + icons.slice(from, from + RAIL).map((icon, k) => `<i class="${from + k === p.dressRow ? 'on' : ''}" data-go="row:${from + k}">${icon}</i>`).join('') + `<u class="${from + RAIL < icons.length ? '' : 'end'}" data-go="nav:down">▼</u>`;
  let board;
  if (p.dressRow === GO_ROW) board = `<div class="go" data-go="btn:ok"><i>▶️</i><span>Go play!</span><b class="badge" style="--c:${p.brand.css}">${p.brand.glyph}</b></div>`;
  else {
    const row = DRESS_ROWS[p.dressRow], value = p.look[row.key] ?? row.list?.[0].id, opts = dressOptions(row, unlocked), name = row.list ? (row.list.find((q) => q.id === value) || row.list[0]).name : row.name;
    const size = row.list ? PAGE.list : PAGE.colors, pages = Math.ceil(opts.length / size), page = Math.max(0, Math.floor(opts.findIndex((o) => o.id === value) / size));
    const pips = pages > 1 ? `<div class="pages">${Array.from({ length: pages }, (_, k) => `<b class="${k === page ? 'on' : ''}"></b>`).join('')}</div>` : '';
    const tile = (o) => {
      const on = o.id === value ? ' on' : '';
      if (o.locked) return `<div class="opt locked">🎁</div>`;
      if (!row.list) return `<div class="opt dot${on}" data-go="opt:${opts.indexOf(o)}" style="--k:${o.color}${row.key === 'fabric' ? `;--t:${css(FABRIC[o.id][1])}` : ''}"></div>`;
      return `<div class="opt${on}" data-go="opt:${opts.indexOf(o)}">${picture(row.key, o.id, p.look)}</div>`;
    };
    board = `<div class="name"><u data-go="nav:left">◀</u><span>${name}</span><u data-go="nav:right">▶</u></div><div class="opts ${row.list ? 'pics' : 'dots'}">${opts.slice(page * size, (page + 1) * size).map(tile).join('')}</div>${pips}`;
  }
  t.panel.innerHTML = `<div class="rail">${rail}</div><div class="board">${board}</div><div class="tips"><span data-go="btn:dice">${keyHTML(pad, 'dice')}<i>🎲</i></span><span data-go="btn:no">${keyHTML(pad, 'no')}<i>✔️</i></span></div>`;
}
