/* The engine every celebration card runs on: reading the link, confetti, the
   self-playing screens, pulling things open, the keepsake picture.
   A person's details arrive inside their own link, after "#d=", so nothing here
   or in the pages is personal. Text is written with textContent, never as HTML. */

export const PAL = { purple: '#8E24FF', ink: '#1B0B3B', pink: '#FF5FA2', sun: '#FFC928', mint: '#22D6A4', sky: '#6C9BFF', white: '#FFFFFF' };
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = id => document.getElementById(id);
export const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const num = n => n.toLocaleString('en-GB');
export const word = n => WORDS[n] || String(n);
export const cap = s => s.replace(/^./, c => c.toUpperCase());

/* ---------- the link ---------- */
export const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
export const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : 0);
export const list = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
export const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
export const day = (t, o) => new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });

function readLink() {
  const m = location.hash.match(/[#&]d=([^&]+)/);
  if (!m) return null;
  try {
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
  } catch (e) { return null; }
}
/* Once read, the long code after '#d=' is swapped for the person's first name, so
   the address bar looks tidy. The card stays in this tab only, for a refresh.
   No link data: the made-up sample. Link data that cannot be read, or a tidy
   address opened elsewhere: null, and the page says so. Never one person's card
   shown to someone else. */
const tidy = raw => '#' + str(raw.first || raw.name, 24).split(' ')[0].toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-');
addEventListener('hashchange', () => { if (location.hash.startsWith('#d=')) location.reload(); });   // another card opened in this same tab
export function loadCard(clean, sample) {
  const safe = raw => (raw && typeof raw === 'object' && str(raw.name, 80) ? clean(raw) : null), key = 'card:' + location.pathname, raw = readLink();
  if (raw) {
    const card = safe(raw);
    if (card) try { sessionStorage.setItem(key, JSON.stringify(raw)); history.replaceState(null, '', tidy(raw)); } catch (e) { /* no storage: keep the long address, it still works */ }
    return card;
  }
  if (location.hash.length < 2) return safe(sample);
  try { const kept = JSON.parse(sessionStorage.getItem(key)); if (kept && tidy(kept) === decodeURIComponent(location.hash)) return safe(kept); } catch (e) { /* nothing kept */ }
  return null;
}
export const who = raw => ({ name: str(raw.name, 80), first: str(raw.first, 24) || str(raw.name, 80).split(' ')[0].slice(0, 24), team: str(raw.team, 60), sample: raw.sample === true });
export function brokenLink(title, opener) {
  title.textContent = 'This card opens from its button'; opener.remove();
  $('hint').textContent = 'Go back to the message you got and tap "Open your card".';
  document.querySelector('.scene').classList.add('on', 'active');
}

/* ---------- confetti ---------- */
const cv = $('confetti'), ctx = cv.getContext('2d');
let bits = [], raf = null;
function fit() {
  const r = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * r; cv.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0);
}
fit(); addEventListener('resize', fit);
export function burst(x, y, n, spread, power, angle) {
  if (reduced) return;
  const cols = Object.values(PAL);
  for (let i = 0; i < n; i++) {
    const a = angle + (Math.random() - 0.5) * spread, v = power * (0.4 + Math.random() * 0.8);
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 7 + Math.random() * 8, h: 9 + Math.random() * 12,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, tilt: Math.random() * 3, vt: 0.08 + Math.random() * 0.12,
      c: cols[i % cols.length], k: Math.random(), life: 0, ttl: 150 + Math.random() * 90 });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}
export function burstAt(el, n = 26) { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n, Math.PI * 2, 9, 0); }
function tick() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(p => p.life < p.ttl && p.y < innerHeight + 60);
  for (const p of bits) {
    p.life++; p.vy += 0.2; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.tilt += p.vt;
    ctx.save(); ctx.globalAlpha = Math.min(1, (p.ttl - p.life) / 30);
    ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = ctx.strokeStyle = p.c;
    if (p.k < 0.2) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 7); ctx.fill(); }
    else if (p.k < 0.34) {                       // paper streamer
      ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
      for (let s = 0; s <= 22; s += 2) ctx.lineTo(s * 1.6 - 18, Math.sin(s / 3 + p.tilt) * 6);
      ctx.stroke();
    } else { ctx.scale(1, Math.cos(p.tilt)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
    ctx.restore();
  }
  raf = bits.length ? requestAnimationFrame(tick) : null;
}
export function party(big) {
  const w = innerWidth, h = innerHeight;
  burst(0, h * 0.85, big ? 80 : 40, 0.9, 22, -Math.PI / 3);
  burst(w, h * 0.85, big ? 80 : 40, 0.9, 22, -Math.PI * 2 / 3);
  if (big) burst(w / 2, h * 0.4, 90, Math.PI * 2, 14, -Math.PI / 2);
}

/* ---------- filling and dressing the page ---------- */
export function fill(f, sample) {
  document.querySelectorAll('[data-f]').forEach(el => { el.textContent = f[el.dataset.f] || ''; });
  if (!sample) document.querySelectorAll('[data-sample]').forEach(el => el.remove());
}
export const dropIf = (id, gone) => { if (gone) $(id).remove(); };   // a screen with nothing to say is left out
export function splitWords() {
  document.querySelectorAll('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/); el.textContent = '';
    words.forEach((t, n) => {
      const w = make('span', 'w'); w.style.setProperty('--n', n); w.append(make('span', '', t));
      el.append(w, n < words.length - 1 ? ' ' : '');
    });
  });
}
/* The CEO's letter: a feather pen writes it word by word, signs it, and the seal
   lands. Sized down until it fits the screen. play() starts it, finish() skips to the end. */
export function writeLetter(box, text) {
  const head = box.closest('.letterhead'), sign = head.querySelector('.signature'), quill = head.querySelector('.quill'), parts = [];
  const lines = text.split(/\n+/).filter(t => t.trim());
  lines.forEach((t, k) => {
    const p = make('p', 'hand'), all = t.trim().split(/\s+/);
    all.forEach((word, i) => {
      const w = make('span', 'w'), s = make('span', '', word); w.append(s); p.append(w, i < all.length - 1 ? ' ' : '');
      const ms = 24 + word.length * 13; parts.push({ el: s, ms, rest: i === all.length - 1 ? 260 : /[.!?:,]$/.test(word) ? 90 : 0 });
    });
    box.append(p);
  });
  parts.push({ el: sign, ms: 1250, rest: 0 });
  const scene = box.closest('.scene'), inner = box.closest('.in'), fit = () => {
    const cs = getComputedStyle(scene), room = scene.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 26; box.style.maxHeight = ''; box.classList.remove('long');
    for (let s = 34; s >= 18; s--) { box.style.setProperty('--ls', s + 'px'); if (inner.scrollHeight <= room) return; }
    box.classList.add('long'); box.style.maxHeight = Math.max(120, box.offsetHeight - (inner.scrollHeight - room)) + 'px';      // still too long for a tiny screen: it scrolls
  };
  fit(); document.fonts.ready.then(fit); addEventListener('resize', fit);
  const reveal = (el, k) => { el.style.clipPath = k >= 1 ? 'none' : `inset(-40% ${100 - k * 100}% -40% ${k ? '-20%' : '100%'})`; };
  let raf = 0, after = null, at = [0, 0];
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const finish = () => {
    if (!after) return; stop(); parts.forEach(p => reveal(p.el, 1)); head.classList.remove('writing'); head.classList.add('signed');
    if (!reduced) quill.animate([{ opacity: 1, transform: `translate(${at[0]}px,${at[1]}px)` }, { opacity: 1, transform: `translate(${at[0] + 26}px,${at[1] - 34}px) rotate(14deg)`, offset: 0.35 }, { opacity: 0, transform: `translate(${at[0] + 190}px,${at[1] - 300}px) rotate(64deg)` }], { duration: 900, easing: 'cubic-bezier(.5,0,.7,.4)' });
    const f = after; after = null; f();
  };
  const play = done => {
    stop(); head.classList.remove('signed', 'writing'); parts.forEach(p => reveal(p.el, 0)); box.scrollTop = 0; after = done || (() => {}); if (reduced) return finish();
    let n = 0, t = -850, last = performance.now();
    const step = now => {
      t += Math.min(60, now - last); last = now; if (t > -250) head.classList.add('writing');
      while (n < parts.length && t >= parts[n].ms + parts[n].rest) { reveal(parts[n].el, 1); t -= parts[n].ms + parts[n].rest; n++; }
      if (n >= parts.length) return finish();
      const p = parts[n], k = Math.max(0, Math.min(1, t / p.ms)), el = p.el, inBox = el !== sign; if (t > 0) reveal(el, Math.max(0.01, k));
      if (inBox && el.offsetTop + el.offsetHeight - box.offsetTop - box.scrollTop > box.clientHeight - 28) box.scrollTop += 3;
      const lift = t > p.ms ? 5 : 0, wave = Math.sin(now / 38) * el.offsetHeight * (inBox ? 0.1 : 0.16);
      at = [el.offsetLeft + el.offsetWidth * k, el.offsetTop - (inBox ? box.scrollTop : 0) + el.offsetHeight * (inBox ? 0.7 : 0.66) + wave - lift];
      quill.style.transform = `translate(${at[0]}px,${at[1]}px) rotate(${Math.sin(now / 130) * 4}deg)`; raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  return { play, finish, stop };
}
export function marquee(box, text) {
  for (let i = 0; i < 6; i++) box.append(make('p', '', (text + ' ').repeat(Math.max(4, Math.ceil(44 / (text.length + 1))) * 2)));
}
const SPOTS = [[5, 12, 54], [87, 10, 46], [-9, 37, 64], [95, 43, 60], [2, 79, 42], [91, 78, 54], [27, 87, 38], [56, 91, 44]];
const KINDS = ['half', 'ring', 'tri', 'dot', 'bar', 'half', 'ring', 'tri'];
export function decorate(plain = []) {
  document.querySelectorAll('.scene').forEach((s, n) => {
    if (plain.includes(s.id)) return;
    const bg = getComputedStyle(s).backgroundColor, deco = make('div', 'deco'); deco.setAttribute('aria-hidden', 'true');
    const cols = [PAL.pink, PAL.sun, PAL.mint, PAL.purple, PAL.sky].filter(c => {
      const v = parseInt(c.slice(1), 16); return `rgb(${v >> 16}, ${v >> 8 & 255}, ${v & 255})` !== bg;
    });
    SPOTS.forEach(([x, y, size], i) => {
      if (n === 0 && i === 4) return;                              // it would sit behind the hint
      const e = make('i', KINDS[(i + n) % 8]);
      for (const [k, v] of Object.entries({ x: x + '%', y: y + '%', s: size + 'px', c: cols[(i + n) % cols.length], t: 3 + (i * 7 + n) % 4 + 's' })) e.style.setProperty('--' + k, v);
      deco.append(e);
    });
    s.prepend(deco);
  });
}

/* ---------- pulling something open ----------
   p is how far it is pulled, as a share of size(). A click without a drag opens
   it too, so a keyboard or a hurried thumb still gets in. */
export function pullable(el, { ready, dir, size, rest, min, out, place, done, almost, tap }) {
  let from = 0, p = rest, moved = false;
  el.addEventListener('pointerdown', e => {
    moved = false; if (!ready()) return;
    p = rest; from = e.clientY - dir * p * size(); el.classList.add('drag');
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* the drag still works without capture */ }
  });
  el.addEventListener('pointermove', e => {
    if (!ready() || !el.classList.contains('drag')) return;
    p = Math.max(min, dir * (e.clientY - from) / size());
    if (Math.abs(p - rest) * size() > 6) moved = true;
    place(p);
    if (p >= out) { el.classList.remove('drag'); done(); }
  });
  const letGo = () => {
    if (!el.classList.contains('drag')) return;
    el.classList.remove('drag');
    if (ready() && moved) almost(p);
  };
  el.addEventListener('pointerup', letGo); el.addEventListener('pointercancel', letGo);
  el.addEventListener('click', () => { if (ready()) { if (!moved) done(); } else if (tap) tap(); });
}

/* ---------- the self-playing story ----------
   enter[id](): runs each time that screen appears. leave[id](): when it goes. nudge[id](): a tap on the
   background while the screen still waits for the person. */
export function story({ enter = {}, leave = {}, nudge = {} }) {
  const scenes = [...document.querySelectorAll('.scene')], ui = $('ui');
  const bars = scenes.slice(1).map(() => { const i = make('i'), b = make('b'); i.append(b); $('bars').append(i); return b; });
  let idx = -1, z = 1, run = 0, elapsed = 0, paused = false, held = false, last = 0;
  const st = { waiting: false, go, later, count };

  function later(ms, fn) { const r = run; setTimeout(() => { if (r === run) fn(); }, reduced ? 0 : ms); }
  function count(el, to, ms, done) {
    const r = run, t0 = performance.now();
    if (reduced) { el.textContent = num(to); if (done) done(); return; }
    (function step(t) {
      if (r !== run) return;
      const p = Math.min(1, Math.max(0, (t - t0) / ms)); el.textContent = num(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step); else if (done) done();
    })(t0);
  }
  function go(to, x, y) {
    to = Math.max(0, Math.min(scenes.length - 1, to));
    if (to === idx) return;
    const prev = scenes[idx], cur = scenes[to], had = document.activeElement;
    if (prev && leave[prev.id]) leave[prev.id]();
    idx = to; run++; elapsed = 0; st.waiting = false;
    scenes.forEach(s => { s.classList.remove('active'); s.inert = s !== cur; if (s !== prev && s !== cur) s.classList.remove('on'); });
    cur.style.zIndex = ++z; cur.classList.add('on'); void cur.offsetWidth; cur.classList.add('active');
    const cs = getComputedStyle(cur); ui.style.setProperty('--fg', cs.color); ui.style.setProperty('--bg', cs.backgroundColor);
    ui.classList.toggle('show', idx > 0); ui.inert = idx === 0;
    $('next').hidden = idx === scenes.length - 1; $('pause').hidden = idx === scenes.length - 1 || reduced;
    bars.forEach((b, i) => { b.style.transform = `scaleX(${i < idx - 1 ? 1 : 0})`; });
    if (!cur.dataset.auto && idx > 0) bars[idx - 1].style.transform = 'scaleX(1)';
    if (prev && !reduced) {
      const px = x == null ? innerWidth / 2 : x, py = y == null ? innerHeight / 2 : y, R = Math.hypot(innerWidth, innerHeight), r = run;
      cur.animate([{ clipPath: `circle(0px at ${px}px ${py}px)` }, { clipPath: `circle(${R}px at ${px}px ${py}px)` }], { duration: 620, easing: 'cubic-bezier(.6,0,.3,1)' })
        .finished.then(() => { if (r === run) prev.classList.remove('on'); }, () => {});
    } else if (prev) prev.classList.remove('on');
    if (enter[cur.id]) enter[cur.id]();
    if (idx === 1 && prev === scenes[0] && prev.contains(had)) $('next').focus({ preventScroll: true });
  }
  function loop(t) {
    const dt = Math.min(100, t - last); last = t;
    const dur = idx > 0 ? Number(scenes[idx].dataset.auto) : 0;
    if (dur && !st.waiting && !paused && !held && !reduced && !document.hidden) {
      elapsed += dt; bars[idx - 1].style.transform = `scaleX(${Math.min(1, elapsed / dur)})`;
      if (elapsed >= dur) go(idx + 1);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  function setPaused(v) {
    paused = v; $('pause').setAttribute('aria-label', v ? 'Play' : 'Pause');
    $('pauseIcon').setAttribute('d', v ? 'M4 1l14 9-14 9z' : 'M3 2h5v16H3zM12 2h5v16h-5z');
  }
  $('next').addEventListener('click', e => go(idx + 1, e.clientX || undefined, e.clientY || undefined));
  $('back').addEventListener('click', e => go(idx - 1, e.clientX || undefined, e.clientY || undefined));
  $('pause').addEventListener('click', () => setPaused(!paused));
  $('replay').addEventListener('click', () => { setPaused(false); go(0); });

  /* tap to move on, hold to pause; buttons and [data-grab] areas keep their own touches */
  let holdTimer = 0, wasHeld = false;
  $('stage').addEventListener('pointerdown', () => { wasHeld = false; holdTimer = setTimeout(() => { held = wasHeld = true; }, 250); });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { clearTimeout(holdTimer); held = false; }));
  $('stage').addEventListener('click', e => {
    if (idx < 1 || wasHeld || e.target.closest('button,[data-grab]')) return;
    if (e.clientX < innerWidth * 0.28) return go(idx - 1, e.clientX, e.clientY);
    if (st.waiting && nudge[scenes[idx].id]) return nudge[scenes[idx].id]();
    if (idx < scenes.length - 1) go(idx + 1, e.clientX, e.clientY);
  });
  addEventListener('keydown', e => {
    if (idx < 1) return;
    if (e.key === 'ArrowRight') go(idx + 1);
    if (e.key === 'ArrowLeft') go(idx - 1);
  });
  return st;
}
export const shake = el => { el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); };

/* ---------- the keepsake picture ---------- */
export async function posterKit(c) {
  const g = c.getContext('2d'), F = '"Plus Jakarta Sans",system-ui,sans-serif';
  try { await document.fonts.load(`800 60px ${F}`); } catch (e) { /* falls back to the system font */ }
  const text = (t, x, y, size, color, { align = 'center', max = 920, weight = 800 } = {}) => {
    g.textAlign = align; g.fillStyle = color; let s = size;
    do { g.font = `${weight} ${s}px ${F}`; s -= 2; } while (g.measureText(t).width > max && s > 18);
    g.fillText(t, x, y);
  };
  const box = (x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const start = (bg, clear) => {                                 // background + the same confetti every time, kept to the top
    g.clearRect(0, 0, 1080, 1350); box(0, 0, 1080, 1350, 60, bg);
    g.save(); g.beginPath(); g.roundRect(0, 0, 1080, 1350, 60); g.clip();
    const cols = [PAL.pink, PAL.mint, PAL.sky, PAL.sun, PAL.white];
    for (let i = 0; i < 46; i++) {
      const x = (i * 397) % 1080, y = (i * i * 53 + i * 97) % 570; if (Math.abs(x - 540) < clear) continue;
      g.save(); g.translate(x, y); g.rotate(i); g.fillStyle = cols[i % 5];
      if (i % 3) g.fillRect(-13, -9, 26, 18); else { g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); } g.restore();
    }
    g.restore();
  };
  return { g, text, box, start };
}
export function saveButton(btn, canvas, filename) {
  btn.addEventListener('click', () => canvas.toBlob(b => {
    const a = make('a'); a.href = URL.createObjectURL(b); a.download = filename.replace(/[^\p{L}\p{N}.]+/gu, '-');
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); party(false);
  }, 'image/png'));
}
