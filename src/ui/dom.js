// The helpers every screen uses. A node is only ever touched when its value changes.
export const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
export const set = (e, k, v) => {
  if (e['_' + k] === v) return false; e['_' + k] = v;
  if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k === 'cls') e.className = v; else if (k === 'hidden') e.hidden = v; else e.style.setProperty(k, v);
  return true;
};
/** Make `now` look like the HTML without throwing away what is already there: the same nodes stay, so a highlight glides from
 *  one tile to the next, a switch slides over and nothing blinks. New nodes appear, spare ones go. */
export const morph = (now, html) => { const t = document.createElement('template'); t.innerHTML = html; blend(now, t.content); };
function blend(a, b) {
  const have = [...a.childNodes], want = [...b.childNodes];
  want.forEach((w, k) => {
    const h = have[k]; if (!h) { a.append(w); return; }
    if (h.nodeType !== w.nodeType || h.nodeName !== w.nodeName || (h.nodeType === 1 && h.namespaceURI !== 'http://www.w3.org/1999/xhtml' && h.outerHTML !== w.outerHTML)) { h.replaceWith(w); return; } // drawn pictures change whole
    if (h.nodeType !== 1) { if (h.nodeValue !== w.nodeValue) h.nodeValue = w.nodeValue; return; }
    for (const q of [...h.attributes]) if (!w.hasAttribute(q.name)) h.removeAttribute(q.name);
    for (const q of w.attributes) if (h.getAttribute(q.name) !== q.value) h.setAttribute(q.name, q.value);
    blend(h, w);
  });
  for (const h of have.slice(want.length)) h.remove();
}
/** draw a panel. A new page slides in; on the same page only what changed is touched */
export const paint = (t, page, html) => {
  const p = t.panel; if (p._page === page) { morph(p, html); return; }
  const first = p._page === undefined; p._page = page; p.innerHTML = html; if (!first) { p.classList.remove('turn-a', 'turn-b'); p.classList.add((p._turn = !p._turn) ? 'turn-a' : 'turn-b'); }
};
