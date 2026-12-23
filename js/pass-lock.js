/* The VR All-Access Pass lock, the same file in every game. Asleep until midnight Mountain Time, December 31, 2026:
   until then the whole game is open and this file contacts nobody. After that the free part stays free and the rest needs the pass.
   Add ?passpreview=1 to the address to see the locked version early.
   Set up on the script tag: data-game (id), data-free (ids that stay free, comma separated), data-part (what is locked, one word:
   room, level...), data-demo (the free part in words), data-name (the game's name).
   Simple lock: it stops ordinary sharing, not a determined technical person. */
(() => {
  'use strict';
  const D = document.currentScript.dataset, FREE = (D.free || '').split(',').filter(Boolean);
  const START = Date.UTC(2027, 0, 1, 7), DAY = 864e5, KEY = 'vrpass-' + D.game;
  const API = 'https://vra-pass.pages.dev/api/game', UNLOCK = 'https://virtualrealityadventure.com/unlock/?game=' + D.game;
  let preview = new URLSearchParams(location.search).has('passpreview');
  try { if (preview) sessionStorage.setItem('passpreview', '1'); else preview = sessionStorage.getItem('passpreview') === '1'; } catch {}
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {} };
  const asleep = () => !preview && Date.now() < START;
  // Works offline for up to 7 days after the last good check.
  const good = () => { const s = read(); return !!s.key && Date.now() < s.until && Date.now() - s.seen < 7 * DAY; };
  const call = async body => { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: D.game, ...body }) }); if (!r.ok) throw new Error('pass ' + r.status); return r.json(); };
  const el = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
  const BTN = 'font:700 18px system-ui,sans-serif;min-height:48px;padding:10px 18px;border-radius:10px;border:2px solid #ffb547;cursor:pointer;margin:0;width:auto;', GOLD = 'background:#ffb547;color:#14100a;', CLEAR = 'background:transparent;color:#fff;';
  let box = null, bar = null;
  const go = () => { location.href = UNLOCK; };
  function panel(title, text, unlocked) {
    if (box) box.remove();
    try { document.exitPointerLock && document.exitPointerLock(); } catch {}
    box = el('dialog', 'font:18px/1.45 system-ui,sans-serif;max-width:min(26rem,calc(100vw - 32px));box-sizing:border-box;border:2px solid #ffb547;border-radius:16px;padding:24px;background:#101426;color:#fff;text-align:left;margin:auto;z-index:2147483647');
    box.setAttribute('aria-labelledby', 'vrpass-h');
    const h = el('h2', 'font:700 24px/1.25 system-ui,sans-serif;margin:0 0 12px;color:#fff', title), p = el('p', 'margin:0 0 18px;color:#fff', text), row = el('div', 'display:flex;flex-wrap:wrap;gap:12px');
    h.id = 'vrpass-h';
    if (!unlocked) { const a = el('button', BTN + GOLD, 'Unlock with the pass'); a.type = 'button'; a.onclick = go; row.append(a); }
    const c = el('button', BTN + CLEAR, unlocked ? 'Play' : 'Keep playing free'); c.type = 'button'; c.onclick = () => box.close(); row.append(c);
    // Keys and clicks in the box must not also steer the game behind it.
    for (const t of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart', 'click']) box.addEventListener(t, e => e.stopPropagation());
    box.append(h, p, row); document.body.append(box); box.showModal();
  }
  function showBar() {
    if (bar || asleep() || good()) return;
    bar = el('div', 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 12px;width:max-content;max-width:calc(100vw - 16px);box-sizing:border-box;padding:6px 8px 6px 16px;border-radius:14px;border:2px solid #ffb547;background:#101426;color:#fff;font:600 15px/1.3 system-ui,sans-serif;text-align:left');
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'VR pass');
    const small = 'font:700 15px system-ui,sans-serif;min-height:44px;padding:6px 14px;border-radius:9px;border:2px solid #ffb547;cursor:pointer;margin:0;width:auto;';
    const a = el('button', small + GOLD, 'Unlock all'), x = el('button', small + CLEAR + 'border-color:transparent;padding:6px 12px;', '✕');
    a.type = x.type = 'button'; a.onclick = go; x.setAttribute('aria-label', 'Hide this bar'); x.onclick = () => { bar.remove(); preview = false; try { sessionStorage.removeItem('passpreview'); } catch {} };   // closing the bar also ends a preview
    for (const t of ['pointerdown', 'mousedown', 'touchstart', 'click']) bar.addEventListener(t, e => e.stopPropagation());
    bar.append(el('span', 'color:#fff', (preview && Date.now() < START ? 'Preview of January 1. ' : '') + 'Free: ' + D.demo), a, x); document.body.append(bar);
  }
  window.VRPass = {
    /** May this player open this part? Always yes while the lock is asleep. */
    ok: id => asleep() || FREE.includes(String(id)) || good(),
    awake: () => !asleep() && !good(),
    /** say(text) = the game's own message line, session = the running headset session or null. In VR the message shows first, then the headset view closes. */
    ask(say, session) {
      const show = () => panel('This ' + D.part + ' is in the VR pass', 'Free to play: ' + D.demo + '. One pass opens all of ' + D.name + ' and our other VR games. Playing with a grown-up? You can ask them to unlock it.');
      if (!session) { if (!(box && box.open)) show(); return; }
      if (session.vrpassEnding) return; session.vrpassEnding = true;
      try { say && say('This ' + D.part + ' is in the VR pass. Opening the unlock page...'); } catch {}
      setTimeout(() => { session.addEventListener('end', show, { once: true }); session.end().catch(show); }, say ? 3500 : 300);
    },
  };
  const hash = /^#vrpass=([0-9a-f]{64})$/.exec(location.hash);
  if (hash) history.replaceState(null, '', location.pathname + location.search);
  const ready = f => document.body ? f() : addEventListener('DOMContentLoaded', f, { once: true });
  if (hash) call({ ticket: hash[1] }).then(j => { if (!j.active || !j.key) throw 0; save({ key: j.key, until: j.until, seen: Date.now() }); if (bar) bar.remove(); ready(() => panel('You\'re in!', 'All of ' + D.name + ' is unlocked on this device.', true)); })
    .catch(() => ready(() => panel('That didn\'t finish', 'We could not unlock the game just now. Please try once more.')));
  else if (!asleep()) {
    const s = read();
    if (s.key && (Date.now() - s.seen > DAY || Date.now() >= s.until)) call({ key: s.key }).then(j => { save(j.active ? { key: s.key, until: j.until, seen: Date.now() } : null); if (!j.active) ready(showBar); }).catch(() => {});
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', showBar, { once: true }); else ready(showBar);
  }
})();
