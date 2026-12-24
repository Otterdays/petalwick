// The two helpers every screen uses. A node is only ever touched when its value changes.
export const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
export const set = (e, k, v) => {
  if (e['_' + k] === v) return false; e['_' + k] = v;
  if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k === 'cls') e.className = v; else if (k === 'hidden') e.hidden = v; else e.style.setProperty(k, v);
  return true;
};
