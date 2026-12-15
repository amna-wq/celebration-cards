/* The three birthday games, full screen: cute and calm. No timers, nothing to
   lose. runShow() starts one and returns a function that stops it. */
import { PAL, burst, party } from '../wrap.js?v=4';

export const SHOWS = [
  { id: 'tower', icon: '🍰', name: 'Cake Tower', line: 'Stack the softest, silliest cake in town.' },
  { id: 'lantern', icon: '🏮', name: 'Sky Lanterns', line: 'Light them up one by one, then watch the sky.' },
  { id: 'bubble', icon: '🐣', name: 'Bubble Buddies', line: 'Little guests are stuck in bubbles. Let them out!' }
];
const COLS = [PAL.pink, PAL.sun, PAL.mint, PAL.sky, '#B777FF', PAL.white], FONT = '"Plus Jakarta Sans",system-ui,sans-serif', TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffled = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

/* hud: title, say, meter, main (play again), next (another game), hint (a tapping finger).
   done(result) gets a line for the picture; next() is called for another game. */
export function runShow(id, canvas, hud, first, { done, next }) {
  const g = canvas.getContext('2d'), off = new AbortController(), on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: off.signal });
  let w = 0, h = 0, raf = 0, last = 0, top = 0, now = 0, pops = [], frame = () => {}, begin = () => {}, tap = () => {}, playing = false;
  const fit = () => { const r = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * r; canvas.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); };
  fit(); on(window, 'resize', fit);
  const loop = t => { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; now += dt; g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; frame(dt); raf = requestAnimationFrame(loop); };
  const meter = k => { hud.meter.style.transform = `scaleX(${clamp(k, 0, 1)})`; };
  const show = (title, say, full) => {
    hud.title.textContent = title; hud.say.textContent = say; hud.main.hidden = hud.next.hidden = true; hud.hint.hidden = true;
    hud.meter.parentNode.hidden = full == null; if (full != null) { meter(full); top = hud.meter.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top; }
  };
  const start = () => { pops = []; playing = true; begin(); };
  const finish = (title, say, result) => { playing = false; show(title, say); hud.main.textContent = 'Play again'; hud.main.hidden = hud.next.hidden = false; party(true); done(result); };
  on(hud.main, 'click', start); on(hud.next, 'click', next);
  on(canvas, 'pointerdown', e => { hud.hint.hidden = true; if (!playing) return; const b = canvas.getBoundingClientRect(); tap(e.clientX - b.left, e.clientY - b.top, e); });
  const ball = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const emoji = (e, x, y, size, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.font = `${size}px system-ui`; g.fillStyle = '#fff'; g.fillText(e, 0, 0); g.restore(); };
  const word = (x, y, t, c, size = 32) => pops.push({ x: clamp(x, 80, w - 80), y, t, c, size, a: 1 });
  const words = dt => { pops = pops.filter(p => p.a > 0); for (const p of pops) { p.y -= 46 * dt; p.a -= dt * 0.95; g.globalAlpha = clamp(p.a * 1.6, 0, 1); g.fillStyle = p.c; g.font = `800 ${p.size}px ${FONT}`; g.fillText(p.t, p.x, p.y); g.globalAlpha = 1; } };
  const face = (s, mood, blink) => {                              // drawn around 0,0; s = size
    g.strokeStyle = PAL.ink; g.lineWidth = Math.max(2.4, s * 0.13); g.lineCap = 'round';
    for (const e of [-1, 1]) { g.beginPath(); if (blink) { g.moveTo(e * s - s * 0.2, 0); g.lineTo(e * s + s * 0.2, 0); } else if (mood === 'happy') g.arc(e * s, s * 0.1, s * 0.24, Math.PI, TAU); else { g.moveTo(e * s, -s * 0.14); g.lineTo(e * s, s * 0.14); } g.stroke(); ball(e * s * 1.62, s * 0.42, s * 0.2, 'rgba(255,95,162,.75)'); }
    g.strokeStyle = PAL.ink; g.beginPath(); if (mood === 'oh') g.arc(0, s * 0.42, s * 0.16, 0, TAU); else g.arc(0, s * 0.2, s * 0.36, 0.35, Math.PI - 0.35); g.stroke();
  };
  const stars = Array.from({ length: 70 }, (_, i) => [(i * 0.618) % 1, ((i * i * 0.137) % 1) * 0.8, 0.8 + (i % 4) * 0.5, i]);
  const night = (a, b) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (const [x, y, r, i] of stars) { g.globalAlpha = 0.35 + 0.35 * Math.sin(now * 1.3 + i); ball(x * w, y * h, r, '#fff'); } g.globalAlpha = 1;
  };
  const hills = (y, c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, y + Math.sin(x / w * k + k) * 16); g.lineTo(w, h); g.fill(); };

  /* ---------- Cake Tower: tap to drop a layer, every layer has a face ---------- */
  function tower() {
    const N = 6, SAY = ['Soft landing!', 'Cosy!', 'So fluffy!', 'Nice one!', 'Delicious!'];
    let layers = [], cur = null, good = 0, wait = 0, cherry = 0;
    const LH = () => clamp((h - 172 - top - 112) / N, 26, 50), W0 = () => clamp(w * 0.48, 150, 250), base = () => h - 172;
    const fresh = () => { cur = { c: [PAL.pink, '#FFF4E2', PAL.mint, '#B777FF', PAL.sun, PAL.sky][layers.length % 6], w: W0() * (1 - layers.length * 0.075), x: w / 2, y: base() - layers.length * LH() - LH() - 62, fall: 0, sq: 0, tumble: 0 }; };
    const layer = (o, lh, mood) => {
      g.save(); g.translate(o.x, o.y + lh / 2); g.rotate(o.tumble * 0.9); g.scale(1 + o.sq * 0.14, 1 - o.sq * 0.26);
      g.fillStyle = o.c; g.beginPath(); g.roundRect(-o.w / 2, -lh / 2, o.w, lh, Math.min(14, lh * 0.36)); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); const n = Math.max(5, Math.round(o.w / 26)), s = o.w / n; g.moveTo(-o.w / 2, -lh * 0.22); g.arcTo(-o.w / 2, -lh / 2, 0, -lh / 2, 12); g.arcTo(o.w / 2, -lh / 2, o.w / 2, 0, 12); g.lineTo(o.w / 2, -lh * 0.22);
      for (let i = n; i > 0; i--) { const x = -o.w / 2 + (i - 0.5) * s; g.quadraticCurveTo(x + s * 0.45, -lh * (i % 2 ? -0.02 : 0.14), x - s / 2, -lh * 0.22); } g.fill();
      g.translate(0, lh * 0.17); face(clamp(lh * 0.22, 6, 11), mood, Math.sin(now * 0.9 + o.w) > 0.985); g.restore();
    };
    begin = () => { layers = []; good = 0; cherry = 0; wait = 0; show('Cake Tower', 'Tap anywhere to drop a layer', 0); hud.hint.hidden = false; fresh(); };
    tap = () => { if (cur && !cur.fall && !cur.tumble) cur.fall = 0.001; };
    frame = dt => {
      night(PAL.ink, '#4A1E9E'); const lh = LH(), b = base();
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w / 2 - W0() * 0.72, b, W0() * 1.44, 12, 6); g.fill(); g.fillRect(w / 2 - 9, b + 8, 18, 22); g.beginPath(); g.ellipse(w / 2, b + 32, 54, 8, 0, 0, TAU); g.fill();
      layers.forEach((o, i) => { o.sq = Math.max(0, o.sq - dt * 3.4); layer({ ...o, x: o.x + Math.sin(now * 1.4) * i * 0.9 }, lh, i === layers.length - 1 || cherry ? 'happy' : 'calm'); });
      if (cur) {
        const ty = b - (layers.length + 1) * lh, under = layers.at(-1) || { x: w / 2, w: W0() * 1.5 };
        if (cur.tumble) { cur.tumble += dt * 1.6; cur.y += 420 * dt * cur.tumble; cur.x += cur.dir * 90 * dt; if (cur.y > h + 60) fresh(); }
        else if (cur.fall) {
          cur.fall += dt; cur.y += (260 + 1500 * cur.fall) * dt;
          if (cur.y >= ty) {
            const d = cur.x - under.x; cur.y = ty;
            if (Math.abs(d) > (under.w + cur.w) * 0.36) { cur.dir = Math.sign(d); cur.tumble = 0.05; word(cur.x, ty - 24, 'Oops, hehe!', PAL.white, 28); }
            else {                                                // it slides most of the way back: a cosy tower, never a cliff
              const snug = Math.abs(d) < Math.max(9, cur.w * 0.07); cur.x = snug ? under.x : under.x + d * (layers.length ? 0.45 : 0.2); if (snug) good++; cur.sq = 1; layers.forEach(o => { o.sq = Math.max(o.sq, 0.35); });
              word(cur.x, ty - 26, snug ? 'Perfect!' : pick(SAY), snug ? PAL.sun : PAL.white, snug ? 36 : 28); const r = canvas.getBoundingClientRect(); burst(r.left + cur.x, r.top + ty + lh / 2, snug ? 22 : 8, TAU, 7, 0);
              layers.push(cur); cur = null; wait = 0.5; meter(layers.length / N); hud.title.textContent = layers.length < N ? `${layers.length} of ${N}` : 'Ta-da!'; hud.say.textContent = layers.length < N ? 'Again!' : '';
              if (layers.length === N) cherry = 0.001;
            }
          }
        } else cur.x = w / 2 + Math.sin(now * 1.55) * Math.min(w * 0.31, 190);
        if (cur) layer(cur, lh, cur.fall ? 'oh' : 'calm');
      } else if (!cherry && (wait -= dt) <= 0) fresh();
      if (cherry) {                                                // a candle floats down and lights up
        cherry += dt; const t = layers.at(-1), k = Math.min(1, cherry / 0.9), y = b - N * lh - 6 - (1 - k) * (1 - k) * 220, x = t.x + Math.sin(now * 1.4) * (N - 1) * 0.9;
        g.fillStyle = PAL.pink; g.beginPath(); g.roundRect(x - 5, y - 30, 10, 34, 4); g.fill();
        if (k === 1) { g.globalAlpha = 0.25 + 0.07 * Math.sin(now * 9); ball(x, y - 42, 44, PAL.sun); g.globalAlpha = 1; g.save(); g.translate(x, y - 32); g.scale(1, 1 + Math.sin(now * 14) * 0.1); g.fillStyle = PAL.sun; g.fill(new Path2D('M0 2C-11 -6 -7 -16 0 -27C7 -16 11 -6 0 2Z')); g.restore(); }
        if (cherry > 1.7 && playing) finish('Too cute to eat', good >= 4 ? `${good} perfect drops. Steady hands!` : good ? `${good} perfect ${good > 1 ? 'drops' : 'drop'} and a lot of charm.` : 'A little wobbly. Very lovable.', 'Built a six-layer smiling cake');
      }
      words(dt);
    };
  }

  /* ---------- Sky Lanterns: light ten, then they write the name ---------- */
  function lantern() {
    const N = 10, SAY = ['Glowing!', 'So warm!', 'Up you go!', 'Lovely!', 'Hello, you!']; let ls = [], letters = [], lit = 0, end = 0;
    const R = () => clamp(w * 0.085, 30, 44), drop = y => ({ x: rnd(w * 0.12, w * 0.88), y, v: rnd(26, 42), p: rnd(0, TAU), on: 0, c: pick([PAL.pink, PAL.sun, PAL.mint, '#FF9A3D', '#B777FF']) });
    function writeName() {
      const o = document.createElement('canvas'), c = o.getContext('2d'); o.width = w; o.height = h; let s = Math.min(h * 0.26, 200); const t = first.toUpperCase();
      do { c.font = `800 ${s}px ${FONT}`; s -= 3; } while (c.measureText(t).width > w * 0.84 && s > 20);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h * 0.46);
      const d = c.getImageData(0, 0, w, h).data, step = Math.max(4, Math.round(s / 15)), pts = [], from = ls.filter(l => l.on);
      for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (d[(y * Math.floor(w) + x) * 4 + 3] > 128) pts.push([x, y]);
      letters = pts.map(([x, y]) => { const l = pick(from); return { x, y, fx: l.x, fy: l.y, d: rnd(0, 0.7), c: pick(['#FFE08A', PAL.sun, '#FFF4E2', '#FFB45C']), f: rnd(0, 6) }; });
    }
    begin = () => { lit = 0; end = 0; letters = []; ls = Array.from({ length: 6 }, (_, i) => drop(h * (0.42 + i * 0.1))); show('Sky Lanterns', 'Tap a lantern to light it', 0); };
    tap = (x, y, e) => {
      if (end) return; const l = ls.filter(o => !o.on && Math.hypot(o.x - x, o.y - y) < R() * 1.5).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!l) return;
      l.on = 0.001; lit++; meter(lit / N); word(l.x, l.y - R() * 1.6, pick(SAY), PAL.sun, 26); burst(e.clientX, e.clientY, 6, TAU, 5, 0);
      hud.title.textContent = lit < N ? `${lit} of ${N}` : 'Now look up'; hud.say.textContent = lit < N ? (lit < 4 ? 'Pretty!' : lit < 8 ? 'The sky is waking up' : 'Just a little more') : '';
      if (lit < N) ls.push(drop(h + 50)); else end = 0.001;
    };
    frame = dt => {
      night('#120734', '#5A2BB8'); hills(h - 118, '#2A1263', 5); hills(h - 92, '#1B0B3B', 8);
      const fade = end ? clamp(1 - (end - 1) / 0.8, 0, 1) : 1;
      if (fade > 0) for (const l of ls) {
        const r = R() * (l.on ? 1 - Math.min(0.42, l.on * 0.16) : 1); if (l.on) l.on += dt;
        l.y -= (l.on ? 62 : l.v) * dt; l.x += Math.sin(now * 0.9 + l.p) * 12 * dt; const ceil = top + 34 + (l.p / TAU) * h * 0.16;
        if (l.on && l.y < ceil) l.y = ceil + Math.sin(now + l.p) * 2; if (!l.on && l.y < top + 30) { l.y = h + 50; l.x = rnd(w * 0.12, w * 0.88); }
        g.globalAlpha = fade;
        if (l.on) { const s = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, r * 2.9); s.addColorStop(0, 'rgba(255,205,90,.6)'); s.addColorStop(1, 'rgba(255,205,90,0)'); g.fillStyle = s; g.fillRect(l.x - r * 3, l.y - r * 3, r * 6, r * 6); }
        g.save(); g.translate(l.x, l.y); g.rotate(Math.sin(now * 1.1 + l.p) * 0.09); g.globalAlpha = fade * (l.on ? 1 : 0.62); g.fillStyle = l.on ? l.c : '#8E7CC3'; g.beginPath(); g.ellipse(0, 0, r, r * 1.12, 0, 0, TAU); g.fill();
        g.fillStyle = l.on ? PAL.white : '#B9AEDB'; g.beginPath(); g.roundRect(-r * 0.5, -r * 1.26, r, r * 0.24, 4); g.roundRect(-r * 0.5, r * 1.02, r, r * 0.24, 4); g.fill(); g.strokeStyle = l.on ? PAL.white : '#B9AEDB'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, r * 1.26); g.lineTo(0, r * 1.62); g.stroke();
        face(r * 0.3, l.on ? 'happy' : 'calm', !l.on); g.restore(); g.globalAlpha = 1;
      }
      if (end) {
        const was = end; end += dt; if (was < 1.1 && end >= 1.1) { writeName(); hud.title.textContent = ''; hud.meter.parentNode.hidden = true; }
        for (const l of letters) { const t = clamp((end - 1.1 - l.d) / 1.3, 0, 1), k = t * t * (3 - 2 * t); g.globalAlpha = 0.2 + 0.8 * k; ball(l.fx + (l.x - l.fx) * k + Math.sin(t * Math.PI) * 18 * Math.sin(l.f), l.fy + (l.y - l.fy) * k, 2.7 + Math.sin(now * 3 + l.f) * 0.8, l.c); } g.globalAlpha = 1;
        if (end > 6.2 && playing) finish('The sky knows your name', 'Ten lanterns, one very bright person.', 'Lit up the sky with ten lanterns');
      }
      words(dt);
    };
  }

  /* ---------- Bubble Buddies: pop a bubble, a little guest joins the party ---------- */
  function bubble() {
    const N = 10, ZOO = ['🐱', '🐼', '🐰', '🦊', '🐥', '🐨', '🐸', '🐶', '🐷', '🐹', '🦁', '🐻'], SAY = ['Yay!', 'Hi!', 'Boop!', 'Wheee!', 'Cake?', 'Party!', 'Hehe!', 'Thank you!']; let bs = [], free = [], zoo = [], rings = [], seats = [], end = 0;
    const R = () => clamp(w * 0.1, 36, 52), size = () => clamp(w * 0.098, 34, 52), ground = () => h - 188, blow = y => ({ e: zoo.pop(), x: rnd(w * 0.14, w * 0.86), y, v: rnd(24, 40), p: rnd(0, TAU) });
    begin = () => { zoo = shuffled(ZOO).slice(0, N); seats = shuffled([...Array(N).keys()]); free = []; rings = []; end = 0; bs = Array.from({ length: 5 }, (_, i) => blow(h * (0.36 + i * 0.1))); show('Bubble Buddies', 'Pop a bubble to let a friend out', 0); };
    tap = (x, y) => {
      const o = bs.filter(q => Math.hypot(q.x - x, q.y - y) < R() * 1.25).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!o) return;
      bs.splice(bs.indexOf(o), 1); rings.push({ x: o.x, y: o.y, t: 0 }); const s = seats[free.length], back = s >= 5; free.push({ e: o.e, x: o.x, y: o.y, v: -150, tx: w * (back ? 0.2 + (s - 5) * 0.15 : 0.12 + s * 0.19), ty: ground() - (back ? size() * 0.72 : 0), back, sq: 0, p: s });
      word(o.x, o.y - R(), pick(SAY), PAL.white, 28); const n = free.length; meter(n / N); hud.title.textContent = n < N ? `${n} of ${N}` : "Everyone's here!"; hud.say.textContent = n < N ? (n < 4 ? 'So small. So happy.' : n < 8 ? "It's getting cosy" : 'Nearly everyone!') : '';
      if (zoo.length) bs.push(blow(h + 50)); if (n === N) end = 0.001;
    };
    frame = dt => {
      night('#2A1270', '#7C4DE0'); const gy = ground(), sz = size(); hills(gy + sz * 0.1, '#1FB98F', 4); hills(gy + sz * 0.55, PAL.mint, 7);
      for (const f of [...free].sort((a, b) => b.back - a.back)) {
        f.v += 720 * dt; f.y += f.v * dt; f.x += (f.tx - f.x) * Math.min(1, dt * 3.2); f.sq = Math.max(0, f.sq - dt * 4);
        if (f.y >= f.ty) { f.y = f.ty; if (f.v > 120) { f.v *= -0.36; f.sq = 1; } else f.v = end && Math.sin(now * 5 + f.p) > 0.97 ? -230 : 0; }
        g.save(); g.translate(f.x, f.y + sz * 0.5); g.rotate(Math.sin(now * 2 + f.p) * 0.07); g.scale(1 + f.sq * 0.16, 1 - f.sq * 0.2); emoji(f.e, 0, -sz * 0.5, sz);
        g.fillStyle = COLS[f.p % 4]; g.beginPath(); g.moveTo(0, -sz * 1.55); g.lineTo(sz * 0.23, -sz * 0.98); g.quadraticCurveTo(0, -sz * 0.88, -sz * 0.23, -sz * 0.98); g.fill(); ball(0, -sz * 1.56, sz * 0.085, '#fff'); g.restore();
      }
      const r = R();
      for (const o of bs) {
        o.y -= o.v * dt; o.x += Math.sin(now * 0.8 + o.p) * 16 * dt; if (o.y < top + r) { o.y = top + r; o.v = -Math.abs(o.v); } if (o.v < 0 && o.y > gy - sz * 2.6) o.v = Math.abs(o.v);
        if (o.v > 0 && o.y > h - 60) o.y -= 60 * dt; const sx = 1 + Math.sin(now * 2 + o.p) * 0.04;
        emoji(o.e, o.x, o.y, r * 1.05, Math.sin(now * 1.2 + o.p) * 0.16); g.save(); g.translate(o.x, o.y); g.scale(sx, 2 - sx); g.fillStyle = 'rgba(255,255,255,.16)'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
        g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r * 0.74, Math.PI * 1.08, Math.PI * 1.38); g.stroke(); g.restore();
      }
      rings = rings.filter(q => (q.t += dt * 2.6) < 1); for (const q of rings) { g.globalAlpha = 1 - q.t; g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = r * (1 + q.t * 0.5); g.beginPath(); g.moveTo(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d); g.lineTo(q.x + Math.cos(a) * (d + 10), q.y + Math.sin(a) * (d + 10)); g.stroke(); } g.globalAlpha = 1; }
      if (end) { end += dt; if (end > 2 && playing) finish('Best guests ever', 'They all came just for you.', 'Ten little friends came to the party'); }
      words(dt);
    };
  }

  ({ tower, lantern, bubble })[id](); start(); raf = requestAnimationFrame(loop);
  return () => { off.abort(); cancelAnimationFrame(raf); hud.hint.hidden = true; };
}
