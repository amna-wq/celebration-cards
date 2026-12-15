/* The three birthday passes. Each one unlocks something to play, full screen.
   runShow() starts one and returns a function that stops it. */
import { PAL, burst, party, word, cap } from '../wrap.js?v=3';

export const SHOWS = [
  { id: 'cake', icon: '🍰', name: 'Cake Rush', line: 'Eat as much cake as you can in 10 seconds.' },
  { id: 'fire', icon: '🎆', name: 'Fireworks Captain', line: 'The whole sky is yours. Light it up.' },
  { id: 'confetti', icon: '🎉', name: 'Confetti Cannon', line: 'Fill the entire room. Nobody is cleaning up.' }
];
const COLS = [PAL.pink, PAL.sun, PAL.mint, PAL.sky, '#B777FF', PAL.white];
const rnd = (a, b) => a + Math.random() * (b - a);

/* hud: title, say, meter, main (button), copy (button), hint (where to press first). done(result) gets a line for the picture. */
export function runShow(id, canvas, hud, first, done) {
  const g = canvas.getContext('2d'), off = new AbortController(), on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: off.signal });
  let w = 0, h = 0, raf = 0, last = 0, frame = () => {}, shareLine = '';
  const fit = () => { const r = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * r; canvas.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = PAL.ink; g.fillRect(0, 0, w, h); };
  fit(); on(window, 'resize', fit);
  const loop = t => { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; frame(dt); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  const show = (title, say, main, meter) => { hud.title.textContent = title; hud.say.textContent = say; hud.main.textContent = main || ''; hud.main.hidden = !main; hud.copy.hidden = true; hud.meter.parentNode.hidden = meter == null; if (meter != null) hud.meter.style.transform = `scaleX(${meter})`; };
  hud.hint.hidden = true; on(canvas, 'pointerdown', () => { hud.hint.hidden = true; });
  const finish = (title, say, result, share) => { show(title, say, 'Again'); shareLine = share; hud.copy.hidden = false; party(true); done(result); };
  on(hud.copy, 'click', async () => {
    try { await navigator.clipboard.writeText(shareLine); hud.say.textContent = 'Copied! Now paste it in the team chat.'; }
    catch (e) { hud.say.textContent = 'Your browser blocked the copy. Save the picture at the end instead.'; }
  });

  /* ---------- eat the cake, dodge the broccoli ---------- */
  function cakeRush() {
    let things = [], pops = [], score = 0, left = 0, next = 0, playing = false;
    let top = 0; const shade = () => { top = hud.meter.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top; };   // cakes come out from under the words
    const R = () => Math.max(30, Math.min(46, w * 0.085));
    const ready = () => { things = []; pops = []; playing = false; show('Cake Rush', 'Tap the cake, dodge the broccoli. 10 seconds!', 'Start', 1); shade();
      for (let i = 0; i < 6; i++) things.push({ e: ['🍰', '🎂', '🧁'][i % 3], v: 1, x: w * (i + 0.5) / 6, y: rnd(h * 0.34, h * 0.68), s: h * 0.2, a: 0, r: rnd(-1, 1) }); };
    on(hud.main, 'click', () => { if (playing) return; score = 0; left = 10; next = 0; things = []; playing = true; show('0', 'Go go go!', '', 1); shade(); });
    on(canvas, 'pointerdown', e => {
      if (!playing) return;
      const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      const hit = things.filter(o => !o.gone && Math.hypot(o.x - x, o.y - y) < R() * 1.35).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
      if (!hit) return;
      hit.gone = true; score = Math.max(0, score + hit.v); hud.title.textContent = String(score);
      pops.push({ x: hit.x, y: hit.y, t: hit.v > 0 ? '+' + hit.v : 'Yuck!', c: hit.v > 0 ? PAL.sun : PAL.mint, a: 1 });
      if (hit.v > 0) burst(e.clientX, e.clientY, hit.v * 5, Math.PI * 2, 7, 0);
    });
    frame = dt => {
      g.fillStyle = PAL.ink; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
      if (playing) {
        left -= dt; next -= dt; hud.meter.style.transform = `scaleX(${Math.max(0, left / 10)})`;
        if (next <= 0) {
          const k = Math.random(), [e, v] = k < 0.16 ? ['🥦', -2] : k < 0.27 ? ['🎁', 3] : [['🍰', '🎂', '🧁'][Math.floor(Math.random() * 3)], 1];
          things.push({ e, v, x: rnd(R() * 1.2, w - R() * 1.2), y: -R(), s: h * rnd(0.3, 0.46) * (1 + (10 - left) * 0.06) * (v === 3 ? 1.35 : 1), a: rnd(-0.4, 0.4), r: rnd(-1.5, 1.5) });
          next = 0.34 - (10 - left) * 0.017;
        }
        if (left <= 0) {
          playing = false; things = [];
          const n = `${score} ${score === 1 ? 'cake' : 'cakes'}`;
          finish(`${n}!`, score >= 22 ? 'Certified cake legend.' : score >= 12 ? 'Very strong party guest.' : 'Saving room for dinner, clearly.', `${n} in 10 seconds`, `🍰 I just ate ${n} in 10 seconds on my birthday card. Beat that!`);
        }
      } else if (hud.main.textContent === 'Start' && Math.random() < dt * 2.2) things.push({ e: ['🍰', '🎂', '🧁'][Math.floor(Math.random() * 3)], v: 1, x: rnd(0, w), y: -R(), s: h * 0.2, a: 0, r: rnd(-1, 1) });
      things = things.filter(o => !o.gone && o.y < h + 60);
      for (const o of things) { o.y += o.s * dt; o.a += o.r * dt; g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.font = `${R() * 1.7}px system-ui`; g.fillStyle = '#fff'; g.fillText(o.e, 0, 0); g.restore(); }
      if (top > 0) { const f = g.createLinearGradient(0, 0, 0, top + 34); f.addColorStop(0, PAL.ink); f.addColorStop(0.82, PAL.ink); f.addColorStop(1, 'rgba(27,11,59,0)'); g.fillStyle = f; g.fillRect(0, 0, w, top + 34); }
      pops = pops.filter(p => p.a > 0);
      for (const p of pops) { p.y -= 70 * dt; p.a -= dt * 1.5; g.globalAlpha = Math.max(0, p.a); g.fillStyle = p.c; g.font = '800 34px "Plus Jakarta Sans",system-ui,sans-serif'; g.fillText(p.t, p.x, p.y); g.globalAlpha = 1; }
    };
    ready();
  }

  /* ---------- fireworks, and a finale that writes the name ---------- */
  function fireworks() {
    let rockets = [], sparks = [], letters = [], count = 0, finale = 0, queue = [];
    const launch = (x, y) => rockets.push({ x: w / 2 + (x - w / 2) * 0.3, y: h, tx: x, ty: y, p: 0, c: COLS[Math.floor(Math.random() * COLS.length)] });
    const bang = (x, y, c) => {
      const kind = Math.floor(Math.random() * 3), n = 64, R = Math.min(w, h) * rnd(0.3, 0.46);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2; let vx = Math.cos(a), vy = Math.sin(a);
        if (kind === 1) { vx = Math.pow(Math.sin(a), 3); vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; }   // heart
        if (kind === 2) { const k = i % 2 ? 1 : 0.5; vx *= k; vy *= k; }                                                                                    // double ring
        sparks.push({ x, y, vx: vx * R * 1.5, vy: vy * R * 1.5, a: 1, c: i % 5 ? c : PAL.white });
      }
    };
    const ready = () => { count = 0; finale = 0; letters = []; queue = []; show('Fireworks Captain', 'Tap anywhere in the sky', '', 0); hud.hint.hidden = false; };
    function writeName() {
      const o = document.createElement('canvas'), c = o.getContext('2d'); o.width = w; o.height = h; let s = Math.min(h * 0.26, 200); const t = first.toUpperCase();
      do { c.font = `800 ${s}px "Plus Jakarta Sans",system-ui,sans-serif`; s -= 3; } while (c.measureText(t).width > w * 0.84 && s > 20);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h * 0.5);
      const d = c.getImageData(0, 0, w, h).data, step = Math.max(4, Math.round(s / 15)), pts = [];
      for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (d[(y * Math.floor(w) + x) * 4 + 3] > 128) pts.push([x, y]);
      letters = pts.map(([x, y]) => ({ x, y, d: Math.random() * 0.35, c: COLS[Math.floor(x / w * COLS.length)], f: rnd(0, 6) }));
    }
    on(canvas, 'pointerdown', e => {
      if (finale) return;
      const b = canvas.getBoundingClientRect(); launch(e.clientX - b.left, e.clientY - b.top); count++;
      const left = 6 - count; hud.meter.style.transform = `scaleX(${Math.min(1, count / 6)})`;
      hud.say.textContent = left > 0 ? `${cap(word(left))} more for the grand finale` : 'Here it comes…';
      if (left <= 0) { finale = 0.0001; for (let i = 0; i < 11; i++) queue.push([0.4 + i * 0.16, rnd(w * 0.1, w * 0.9), rnd(h * 0.16, h * 0.55)]); }
    });
    on(hud.main, 'click', ready);
    frame = dt => {
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(27,11,59,.24)'; g.fillRect(0, 0, w, h);
      if (finale) {
        const was = finale; finale += dt;
        queue = queue.filter(q => { if (finale < q[0]) return true; launch(q[1], q[2]); return false; });
        if (was < 2.5 && finale >= 2.5) { writeName(); hud.title.textContent = ''; hud.say.textContent = ''; hud.meter.parentNode.hidden = true; }
        if (was < 6 && finale >= 6) finish('Written in the sky', 'Not everyone gets that.', 'Lit up the whole sky', '🎆 My birthday card just wrote my name in fireworks. Top that!');
      }
      rockets = rockets.filter(r => {
        r.p += dt / 0.5; const k = 1 - Math.pow(1 - Math.min(1, r.p), 2), x = r.x + (r.tx - r.x) * k, y = r.y + (r.ty - r.y) * k;
        g.fillStyle = PAL.white; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill();
        if (r.p >= 1) { bang(r.tx, r.ty, r.c); return false; } return true;
      });
      g.globalCompositeOperation = 'lighter';
      sparks = sparks.filter(s => { s.a -= dt * 0.72; s.vx *= 1 - 2.1 * dt; s.vy = s.vy * (1 - 2.1 * dt) + 90 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.a <= 0) return false; g.globalAlpha = s.a; g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, 2.6, 0, 7); g.fill(); return true; });
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      for (const l of letters) {                                   // sparks fly out from the middle and land as the name
        const t = Math.min(1, Math.max(0, (finale - 2.5 - l.d) / 0.75)), k = 1 - Math.pow(1 - t, 3), x = w / 2 + (l.x - w / 2) * k, y = h / 2 + (l.y - h / 2) * k;
        g.fillStyle = l.c; g.beginPath(); g.arc(x, y, t < 1 ? 2 : 2.7 + Math.sin(finale * 6 + l.f) * 0.9, 0, 7); g.fill();
      }
    };
    ready();
  }

  /* ---------- sweep to fill the room ---------- */
  function cannon() {
    let x = 0, y = 0, down = false, full = 0, wait = 0, over = false;
    const ready = () => { full = 0; over = false; down = false; g.fillStyle = PAL.ink; g.fillRect(0, 0, w, h); show('Confetti Cannon', 'Press and sweep around the room', '', 0); hud.hint.hidden = false; };
    const at = e => { const b = canvas.getBoundingClientRect(); x = e.clientX - b.left; y = e.clientY - b.top; };
    on(canvas, 'pointerdown', e => { at(e); down = true; }); on(canvas, 'pointermove', at);
    ['pointerup', 'pointercancel'].forEach(n => on(window, n, () => { down = false; }));
    on(hud.main, 'click', ready);
    frame = dt => {
      if (!down || over) return;
      wait -= dt; full = Math.min(1, full + dt / 4.2); hud.meter.style.transform = `scaleX(${full})`;
      hud.say.textContent = full < 0.35 ? 'Keep going!' : full < 0.75 ? 'More! MORE!' : 'Nearly at the ceiling!';
      if (wait <= 0) { wait = 0.035; const b = canvas.getBoundingClientRect(); burst(b.left + x, b.top + y, 5, 1.5, 15, -Math.PI / 2); }
      for (let i = 0; i < 9; i++) {                                // the pile grows from the floor up
        const px = rnd(0, w), top = h * (1 - full * 0.62) + Math.sin(px / w * 9) * 16; g.save(); g.translate(px, rnd(top, Math.min(h, top + h * 0.16))); g.rotate(rnd(0, 6)); g.fillStyle = COLS[Math.floor(Math.random() * COLS.length)];
        if (Math.random() < 0.25) { g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); } else g.fillRect(-11, -7, 22, 14); g.restore();
      }
      if (full >= 1) { over = true; party(true); setTimeout(() => party(true), 350); finish('Room: full', "We'll find confetti here until March.", 'Filled the whole room with confetti', '🎉 I just filled an entire room with confetti on my birthday card. Not sorry.'); }
    };
    ready();
  }

  ({ cake: cakeRush, fire: fireworks, confetti: cannon })[id]();
  return () => { off.abort(); cancelAnimationFrame(raf); };
}
