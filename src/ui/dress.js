// Dress-up: big picture tabs along the top (shoulder buttons), the rows of that tab down the side (up/down), and every choice
// of the row at once as pictures (left/right). Up and down alone reach everything, so nobody needs the shoulder buttons.
// The doll in the mirror is the real preview; wrapped-up choices show as presents, never as anything to buy.
import { FABRIC, SKIN, HAIR, css } from '../brand.js';
import { lookOf, buttonName, keyName, keyOf } from '../core/input.js';
import { keyHTML, hairIcon, outfitIcon, extraIcon, wingIcon, choiceIcon, styleIcon } from './icons.js';
import { paint } from './dom.js';
import { DRESS_ROWS, DRESS_TABS, GO_ROW, dressOptions, chosen, tabOf, sizeOf } from './logic.js';

function picture(key, o, look) {
  const id = o.id;
  if (key === 'style') return styleIcon(o.look, css(FABRIC[o.look.fabric][0]), css(FABRIC[o.look.fabric][1]));
  if (key === 'hair') return hairIcon(id, css(HAIR[look.hairCol]), css(SKIN[look.skin]));
  if (key === 'outfit') return outfitIcon(id, css(FABRIC[look.fabric][0]), css(FABRIC[look.fabric][1]));
  if (key === 'extra') return extraIcon(id);
  if (key === 'wings') return wingIcon(id);
  if (key === 'streak') return choiceIcon(key, id, css(SKIN[look.skin]), css(HAIR[look.hairCol]));
  return choiceIcon(key, id, css(SKIN[look.skin]), css(FABRIC[look.fabric][0]));
}

export function drawDress(t, p, g) {
  const pad = p.pad, unlocked = (kind, id) => g.unlocked(kind, id), undo = !!p.past?.length;
  const sig = [JSON.stringify(p.look), p.dressRow, g.gifts, undo, lookOf(pad)].join();
  if (t.sig === sig) return; t.sig = sig;
  const tab = tabOf(p.dressRow), rows = DRESS_TABS[tab].rows;
  const tabs = `<u data-go="tab:${(tab + DRESS_TABS.length - 1) % DRESS_TABS.length}">${keyHTML(pad, 'prev')}</u>` + DRESS_TABS.map((q, k) => `<i class="${k === tab ? 'on' : ''}${q.id === 'go' ? ' play' : ''}" data-go="tab:${k}">${q.icon}</i>`).join('') + `<u data-go="tab:${(tab + 1) % DRESS_TABS.length}">${keyHTML(pad, 'next')}</u>`;
  let body;
  if (p.dressRow === GO_ROW) body = `<div class="go" data-go="btn:ok"><i>▶️</i><span>Go play!</span><b class="badge" style="--c:${p.brand.css}">${p.brand.glyph}</b></div>`;
  else {
    const row = DRESS_ROWS[p.dressRow], value = chosen(row, p.look), opts = dressOptions(row, unlocked), item = row.list?.find((q) => q.id === value), name = item ? item.name : row.name;
    const rail = rows.length > 1 ? `<div class="rail">${rows.map((r) => `<i class="${r === p.dressRow ? 'on' : ''}" data-go="row:${r}">${DRESS_ROWS[r].icon}</i>`).join('')}</div>` : '';
    const tile = (o, k) => {
      const on = o.id === value ? ' on' : '';
      if (o.locked) return `<div class="opt${row.list ? '' : ' dot'} locked">🎁</div>`;
      if (!row.list) return `<div class="opt dot${on}" data-go="opt:${k}" style="--k:${o.color}${row.key === 'fabric' ? `;--t:${css(FABRIC[o.id][1])}` : ''}"></div>`;
      return `<div class="opt${on}" data-go="opt:${k}">${picture(row.key, row.list[k], p.look)}</div>`;
    };
    body = `${rail}<div class="board"><div class="name"><u data-go="nav:left">◀</u><span>${name}</span><u data-go="nav:right">▶</u></div><div class="opts ${row.list ? 'pics' : 'dots'} ${sizeOf(opts.length)}">${opts.map(tile).join('')}</div></div>`;
  }
  const tip = (go, key, icon, off = '') => `<span class="${off}" data-go="btn:${go}">${keyHTML(pad, key)}<i>${icon}</i></span>`;
  const turn = pad.kind === 'pad' ? buttonName(pad, pad.conf?.swap ? 10 : 11) : keyName(keyOf(pad, 'cr'), pad.layout); // the look stick, or its key
  paint(t, `dress${p.dressRow === GO_ROW ? 'go' : DRESS_ROWS[p.dressRow].key}`, `<div class="tabs">${tabs}</div><div class="wear">${body}</div><div class="tips">${tip('dice', 'dice', '🎲')}${tip('undo', 'gear', '↩️', undo ? '' : 'dim')}<span><span class="cap">${turn}</span><i>🔄</i></span>${tip('no', 'no', '✔️')}</div>`);
}
