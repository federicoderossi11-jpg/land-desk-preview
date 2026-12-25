/* Land Desk: menu, language, motion and maps for the page under the film and for every other page. */
(() => {
  'use strict';
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const D = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAP = /[?&]capture/.test(location.search), HOME = !!$('#film');
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const out = t => 1 - Math.pow(1 - clamp(t), 4);
  const it = () => D.lang === 'it';
  const num = (v, d = 0) => v.toLocaleString(it() ? 'it-IT' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });

  /* ---------------- language ---------------- */
  const onLang = [], ATTR = ['alt', 'aria-label', 'placeholder', 'content', 'title', 'src', 'href', 'download', 'value'];
  const texts = $$('[data-it]').map(n => ({ n, en: n.innerHTML, it: n.dataset.it }));
  const attrs = [];
  for (const a of ATTR) for (const n of $$(`[data-it-${a}]`)) attrs.push({ n, a, en: n.getAttribute(a), it: n.getAttribute('data-it-' + a) });
  function swap() {
    const l = it() ? 'it' : 'en';
    for (const t of texts) t.n.innerHTML = t[l];
    for (const t of attrs) if (t.n.getAttribute(t.a) !== t[l]) t.n.setAttribute(t.a, t[l]);
    const ti = $('title'); if (ti && ti.dataset.itTitle) document.title = it() ? ti.dataset.itTitle : ti.dataset.enTitle;
    $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    for (const f of onLang) f();
    D.classList.remove('i18n-wait');
  }
  function setLang(l) { try { localStorage.setItem('ld-lang', l); } catch (e) { /* private mode */ } D.lang = l; }
  if (!HOME) document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });

  /* ---------------- headings, one word after the other ---------------- */
  const splits = $$('[data-split]').map(n => ({ n, src: $('[data-it]', n) || n }));
  function split() {
    for (const s of splits) {
      const t = s.src.textContent.trim(); if (s.t === t) continue; s.t = t;
      if (!RM) {
        s.src.textContent = '';
        t.split(/[ \n]+/).forEach((w, i, all) => {
          const o = document.createElement('span'), c = document.createElement('span');
          o.className = 'w'; o.style.setProperty('--n', i); c.textContent = w; o.append(c); s.src.append(o); if (i < all.length - 1) s.src.append(' ');
        });
      }
      s.n.classList.add('rdy');
    }
  }
  onLang.push(split);

  /* a paragraph that inks in as it is scrolled */
  const inks = $$('[data-ink]');
  function ink() {
    for (const n of inks) {
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
      for (const x of nodes) {
        if (!x.data.trim() || x.parentElement.classList.contains('k')) continue;
        const f = document.createDocumentFragment(), o = x.parentElement.closest('em');
        x.data.split(/(\s+)/).forEach(s => { if (!s.trim()) { f.append(s); return; } const k = document.createElement('span'); k.className = o ? 'k o' : 'k'; k.textContent = s; f.append(k); });
        x.replaceWith(f);
      }
      n.__k = $$('.k', n); n.__p = -1;
    }
  }
  onLang.push(ink);

  /* ---------------- clock, scroll progress ---------------- */
  let T = 0, last = 0; const ticks = new Set(), live = new Set();
  const seen = (n, fn, o = {}) => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(e.target); if (!o.keep) io.unobserve(e.target); } else if (o.out) o.out(e.target); }), { rootMargin: o.m || '0px 0px -12% 0px', threshold: o.th || 0 }); (Array.isArray(n) ? n : [n]).forEach(x => x && io.observe(x)); return io; };
  // play(ms, fn): runs fn(0..1) over ms on the shared clock
  const play = (ms, fn, done) => { if (RM) { fn(1); done && done(); return () => {}; } const t0 = T, f = () => { const k = clamp((T - t0) / ms); fn(k); if (k >= 1) { ticks.delete(f); done && done(); } }; ticks.add(f); f(); return () => ticks.delete(f); };
  const progs = [];
  // prog(el, fn, range): fn(p) with p following the scroll, a little behind it so that a wheel notch does not look like a jump
  function prog(n, fn, range) { const o = { n, fn, range, p: -1, q: 0, on: false }; progs.push(o); new IntersectionObserver(es => { o.on = es[es.length - 1].isIntersecting; if (o.on) measure(o); }, { rootMargin: '20% 0px' }).observe(n); return o; }
  function measure(o) { const r = o.n.getBoundingClientRect(), vh = innerHeight; o.q = clamp(o.range(r, vh)); }
  function step(dt) {
    T += dt;
    for (const o of progs) if (o.on) {
      measure(o);
      const p = RM || o.p < 0 ? o.q : Math.abs(o.q - o.p) < .0006 ? o.q : o.p + (o.q - o.p) * (1 - Math.exp(-dt / 95));
      if (p !== o.p) { o.p = p; o.fn(p); }
    }
    for (const f of [...ticks]) f();
  }
  const enter = (a, b) => (r, vh) => (vh * a - r.top) / (vh * (a - b));  // 0 when the top is at a of the window, 1 at b
  const through = (r, vh) => -r.top / Math.max(1, r.height - vh);        // a pinned scene

  /* ---------------- maps ---------------- */
  const L = window.LAND, dec = (a, close) => { let x = 0, y = 0, o = ''; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o += (i ? 'L' : 'M') + x / 2 + ' ' + y / 2; } return close ? o + 'Z' : o; };
  const pth = (c, l, close) => (Array.isArray(l[0]) ? l : [l]).map(a => `<path class="${c}" d="${dec(a, close)}"/>`).join('');
  const one = (c, l) => `<path class="${c}" d="${l.map(a => dec(a)).join('')}"/>`;
  const svg = (w, h, s, c = '') => `<svg class="ly ${c}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
  const mid = a => { let x = 0, y = 0, sx = 0, sy = 0, n = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; sx += x; sy += y; n++; } return [sx / n / 2, sy / n / 2]; };
  const LY = L && {
    sat: () => '<img class="ly sat on" src="assets/f-sat.webp" alt="" loading="lazy">',
    prg: () => '<img class="ly prg" src="assets/f-prg.webp" alt="" loading="lazy">',
    flood: () => '<img class="ly flood" src="assets/f-flood.webp" alt="" loading="lazy">',
    par: () => svg(L.W, L.H, `<path class="par" d="${L.par.map(p => dec(p[1], 1)).join('')}"/>`, 'par-l'),
    hv: () => svg(L.W, L.H, one('hv0', L.hv) + one('hv1', L.hv) + pth('subp', L.sub, 1), 'hv'),
    road: () => svg(L.W, L.H, one('rd0', L.road) + one('rd1', L.road) + one('rd0', L.rail) + one('mw1', L.rail), 'road'),
    plot: () => svg(L.W, L.H, pth('plot', L.plot, 1), 'plot-l'),
    hit: () => `<svg class="ly on hit" viewBox="0 0 ${L.W} ${L.H}" aria-hidden="true">${L.par.map(p => `<path class="hp" data-ha="${p[0]}" d="${dec(p[1], 1)}"/>`).join('')}</svg>`,
  };
  const SHOT = { acc: ['f-acc', 4 / 3], dc: ['h-dc', 2200 / 1300], log: ['h-log', 2200 / 1300] };
  function buildMap(n) {
    const src = n.dataset.src, pins = $$('.pin', n), i = document.createElement('div'); i.className = 'pm-i';
    if (src) {
      const s = SHOT[src], m = L[src]; n.style.setProperty('--ar', s[1]); if (n.dataset.f) { const f = n.dataset.f.split(','); n.style.setProperty('--fx', f[0]); n.style.setProperty('--fy', f[1]); }
      i.innerHTML = `<img class="ly sat on" src="assets/${s[0]}.webp" alt="" loading="lazy">` + (m.mw && m.mw.length ? svg(m.W, m.H, one('rd0', m.mw) + one('mw1', m.mw), 'road') : '') + (m.hv && m.hv.length ? svg(m.W, m.H, one('hv0', m.hv) + one('hv1', m.hv) + (m.sub ? pth('subp', m.sub, 1) : ''), 'hv') : '') + (m.plot ? svg(m.W, m.H, pth('plot', m.plot, 1), 'plot-l') : '');
    } else i.innerHTML = n.dataset.pm.split(',').map(k => LY[k]()).join('');
    n.prepend(i); i.append(...pins, ...$$('[data-in]', n));
    pins.forEach(p => { const [x, y] = p.dataset.at.split(',').map(Number); p.style.left = x * 100 + '%'; p.style.top = y * 100 + '%'; });
    const cls = { sat: 'sat', prg: 'prg', flood: 'flood', par: 'par-l', hv: 'hv', road: 'road', plot: 'plot-l' };
    n.show = (k, on) => { const e = $(`.pm-i>.${cls[k]}`, n); if (e) e.classList.toggle('on', on); pins.filter(p => p.dataset.ly === k).forEach(p => p.classList.toggle('off', !on)); };
    n.set = list => Object.keys(cls).forEach(k => k !== 'sat' && n.show(k, list.includes(k)));
    pins.forEach(p => p.classList.add('off'));
    const start = () => { (n.dataset.on || 'plot').split(',').forEach((k, j) => { const t = T; const f = () => { if (T - t >= j * 260) { ticks.delete(f); n.show(k, true); } }; if (RM) n.show(k, true); else ticks.add(f); }); $$('.pin:not([data-ly])', n).forEach(p => p.classList.remove('off')); };
    if (n.dataset.wait === undefined) seen(n, start, { m: '0px 0px -25% 0px' }); n.start = start;
  }
  if (L) $$('.pm[data-pm],.pm[data-src]').forEach(buildMap);
  // switches that turn a layer on and off
  $$('[data-for]').forEach(b => { const m = $('#' + b.dataset.for); b.addEventListener('click', () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(on)); m.show(b.dataset.ly, on); b.dispatchEvent(new CustomEvent('ly', { bubbles: true, detail: on })); }); });

  const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true'); document.body.append(tip);
  const tipAt = (e, html) => { if (!html) { tip.classList.remove('on'); return; } tip.innerHTML = html; tip.classList.add('on'); const w = tip.offsetWidth; tip.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - w - 10)}px,${Math.max(8, e.clientY - 46)}px)`; };
  $$('.pm').forEach(n => { const h = $('.hit', n); if (!h) return; h.addEventListener('pointermove', e => { const a = e.target.dataset && e.target.dataset.ha; tipAt(e, a && (it() ? `Particella, <b>${num(+a, 2)} ha</b>` : `Parcel, <b>${num(+a, 2)} ha</b>`)); }); h.addEventListener('pointerleave', () => tipAt()); });

  /* pick a parcel, then the ones next to it */
  $$('[data-pick]').forEach(n => {
    const ps = $$('.hit .hp', n), box = $('[data-pick-box]', n), pts = L.par.map(p => { let x = 0, y = 0; const o = []; for (let i = 0; i < p[1].length; i += 2) { x += p[1][i]; y += p[1][i + 1]; o.push([x / 2, y / 2]); } return o; });
    const bb = pts.map(p => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]);
    const ds = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
    const side = (a, b) => pts[a].some(p => pts[b].some((q, i) => ds(p, q, pts[b][(i + 1) % pts[b].length]) < 3));
    const near = (a, b) => bb[a][0] < bb[b][2] + 3 && bb[b][0] < bb[a][2] + 3 && bb[a][1] < bb[b][3] + 3 && bb[b][1] < bb[a][3] + 3 && (side(a, b) || side(b, a));
    const sel = new Set(), EX = [...L.mine].sort((a, b) => L.par[b][0] - L.par[a][0]); let mineOnly = false;
    const put = () => {
      ps.forEach((p, i) => p.classList.toggle('sel', sel.has(i)));
      const k = sel.size, ex = k === EX.length && EX.every(i => sel.has(i)), ha = ex ? 12.9 : [...sel].reduce((s, i) => s + L.par[i][0], 0);
      $('[data-pick-ha]', box).textContent = num(ha, 1) + ' ha';
      $('[data-pick-n]', box).textContent = !k ? (it() ? 'Clicca una particella sulla mappa' : 'Click a parcel on the map') : it() ? (k === 1 ? '1 particella' : `${k} particelle, un lotto`) : (k === 1 ? '1 parcel' : `${k} parcels, one lot`);
    };
    const hit = i => { if (sel.has(i)) sel.delete(i); else { if (sel.size && ![...sel].some(s => near(s, i))) sel.clear(); sel.add(i); } put(); };
    ps.forEach((p, i) => p.addEventListener('click', () => { if (!mineOnly) { mineOnly = true; } hit(i); }));
    $('[data-pick-x]', box).addEventListener('click', () => { mineOnly = true; sel.clear(); put(); });
    onLang.push(put); put();
    seen(n, () => { const t = T, f = () => { if (mineOnly) { ticks.delete(f); return; } const k = RM ? 3 : Math.floor((T - t - 700) / 750); for (let j = 0; j < Math.min(k, EX.length); j++) if (!sel.has(EX[j])) { sel.add(EX[j]); put(); } if (k >= EX.length) ticks.delete(f); }; ticks.add(f); }, { m: '0px 0px -35% 0px' });
  });

  /* Italy in 5,586 hexagons, each one knowing how far it is from an exit and from the high-voltage grid */
  const C = window.CELLS, AB = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let cells = null;
  function readCells() {
    if (cells) return cells; cells = [];
    for (const [r, a, s, w] of C.rows) for (let i = 0; i < s.length / 3; i++) { const t = s.slice(i * 3, i * 3 + 3); if (t[0] === '.') continue; cells.push({ x: (a + i + (r & 1 ? .5 : 0)) * C.s, y: r * C.rh, r, f: +t[0], e: AB.indexOf(t[1]), h: AB.indexOf(t[2]) / 2, w, a: 0, to: 0, t0: 0, q: (cells.length * 7919 % 997) / 997 }); }
    return cells;
  }
  function fitCv(cv) { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth), h = Math.round(cv.clientHeight); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } return { w, h, d, r }; }
  const EXT = [-1130, 3190, -1090, 4050]; // x0,x1,y0,y1 of the country, north up
  function place(cv, pad) {
    const { w, h, d } = fitCv(cv), al = (cv.dataset.align || '.5,.5').split(',').map(Number), z = +(cv.dataset.zoom || 1);
    const W = EXT[1] - EXT[0], H = EXT[3] - EXT[2], k = Math.min((w - pad * 2) / W, (h - pad * 2) / H) * z;
    return { w, h, d, k, ox: pad + (w - pad * 2 - W * k) * al[0] - EXT[0] * k, oy: pad + (h - pad * 2 - H * k) * al[1] - EXT[2] * k };
  }
  const HX = [0, 1, 2, 3, 4, 5].map(i => [Math.sin(i * Math.PI / 3), Math.cos(i * Math.PI / 3)]);
  const hex = (g, x, y, r) => { g.moveTo(x + HX[0][0] * r, y + HX[0][1] * r); for (let i = 1; i < 6; i++) g.lineTo(x + HX[i][0] * r, y + HX[i][1] * r); g.closePath(); };
  $$('canvas[data-italy]').forEach(cv => {
    const all = readCells().map(c => ({ ...c })), g = cv.getContext('2d'), box = cv.closest('[data-italy-box]') || document;
    const fe = $('[data-k=exit]', box), fh = $('[data-k=hv]', box), ff = $('[data-k=flat]', box), res = $('[data-k=pct]', box);
    const st = { e: 99, h: 99, f: 0 }; let P, vis = false, busy = false, hov = null, pct = 100, shown = 100;
    const tot = all.reduce((a, c) => a + c.w, 0);
    const label = () => {
      if (fe) { fe.style.setProperty('--v', (fe.value - fe.min) / (fe.max - fe.min) * 100 + '%'); const t = it() ? `${fe.value} km` : `${fe.value} km`; $('b', fe.parentElement).textContent = t; fe.setAttribute('aria-valuetext', t); }
      if (fh) { fh.style.setProperty('--v', (fh.value - fh.min) / (fh.max - fh.min) * 100 + '%'); const t = num(+fh.value, fh.value % 1 ? 1 : 0) + ' km'; $('b', fh.parentElement).textContent = t; fh.setAttribute('aria-valuetext', t); }
    };
    function aim(wave) {
      let s = 0;
      for (const c of all) { const on = (!st.f || c.f) && c.e <= st.e && c.h <= st.h ? 1 : 0; if (on) s += c.w; if (on !== c.to) { c.to = on; c.t0 = T + (wave ? (c.y - EXT[2]) / (EXT[3] - EXT[2]) * wave + c.q * 160 : c.q * 130); } }
      pct = s / tot * 100; busy = true;
    }
    function draw() {
      if (!P) return; const { w, h, d, k, ox, oy } = P, R = C.s / Math.sqrt(3) * k; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      const B = Array.from({ length: 9 }, () => []); for (const c of all) B[Math.round(c.a * 8)].push(c);
      for (let b = 0; b < 9; b++) { if (!B[b].length) continue; const a = b / 8, r = lerp(R * .36, R * .95, a); g.beginPath(); for (const c of B[b]) hex(g, c.x * k + ox, c.y * k + oy, r); g.fillStyle = `rgba(${Math.round(lerp(28, 234, a))},${Math.round(lerp(82, 88, a))},${Math.round(lerp(104, 12, a))},${lerp(.2, 1, a)})`; g.fill(); }
      if (hov) { g.beginPath(); hex(g, hov.x * k + ox, hov.y * k + oy, R * 1.7); g.fillStyle = '#0A0A0A'; g.fill(); g.beginPath(); hex(g, hov.x * k + ox, hov.y * k + oy, R * 1.1); g.fillStyle = hov.to ? '#EA580C' : '#E6EEF2'; g.fill(); }
      const N = +cv.dataset.names || 0; if (N && C.city) { g.font = `600 ${w < 480 ? 12 : 14}px "Space Grotesk",system-ui,sans-serif`; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [n, x, y] of C.city.slice(0, N)) { const X = x * k + ox, Y = y * k + oy; g.beginPath(); g.arc(X, Y, 4, 0, 7); g.fillStyle = '#0A0A0A'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.strokeText(n, X + 10, Y); g.fillStyle = '#0A0A0A'; g.fillText(n, X + 10, Y); } }
    }
    let lt = 0;
    const run = () => {
      const dt = Math.min(60, T - lt); lt = T; if (!vis && !CAP) return;
      if (busy) { busy = false; for (const c of all) if (c.a !== c.to) { if (T >= c.t0 || RM) { const v = RM ? 1 : dt / 300; c.a = c.to > c.a ? Math.min(c.to, c.a + v) : Math.max(c.to, c.a - v); } if (c.a !== c.to) busy = true; } draw(); }
      if (res && shown !== pct) { shown = RM || Math.abs(shown - pct) < .3 ? pct : shown + (pct - shown) * (1 - Math.exp(-dt / 170)); const s = Math.round(shown) + '%'; if (res.textContent !== s) res.textContent = s; }
    };
    ticks.add(run);
    const size = () => { P = place(cv, +(cv.dataset.pad || 26)); draw(); };
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver(e => { vis = e[0].isIntersecting; busy = true; }).observe(cv);
    const read = w => { st.f = ff ? ff.getAttribute('aria-checked') === 'true' : 1; st.e = fe ? +fe.value : 10; st.h = fh ? +fh.value : 2; label(); aim(w); };
    let ready = false;
    for (const c of all) { c.a = 0; c.to = 0; } aim(0); for (const c of all) c.t0 = T + 1e9;
    seen(cv, () => { for (const c of all) c.t0 = T + (c.y - EXT[2]) / (EXT[3] - EXT[2]) * 700 + c.q * 200; busy = true; const t = T, f = () => { if (T - t > 1500 || RM) { ticks.delete(f); ready = true; read(900); } }; ticks.add(f); }, { m: '0px 0px -30% 0px' });
    if (res) res.textContent = '100%';
    [fe, fh].forEach(x => x && x.addEventListener('input', () => { ready = true; read(0); }));
    ff && ff.addEventListener('click', () => { ff.setAttribute('aria-checked', String(ff.getAttribute('aria-checked') !== 'true')); read(0); });
    onLang.push(label); label();
    cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || !P) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left - P.ox) / P.k, y = (e.clientY - b.top - P.oy) / P.k; let m = null, md = 34 * 34; for (const c of all) { const q = (c.x - x) ** 2 + (c.y - y) ** 2; if (q < md) { md = q; m = c; } } if (m !== hov) { hov = m; draw(); }
      const km = v => v >= 40 ? '40+' : num(v), kh = v => v >= 20 ? '20+' : num(v, v % 1 ? 1 : 0); tipAt(e, m && (it() ? `Casello entro <b>${km(m.e)} km</b><br>Alta tensione entro <b>${kh(m.h)} km</b><br>${m.f ? 'Pianeggiante' : 'In pendenza'}` : `Motorway exit within <b>${km(m.e)} km</b><br>High voltage within <b>${kh(m.h)} km</b><br>${m.f ? 'Flat' : 'Sloping'}`)); });
    cv.addEventListener('pointerleave', () => { hov = null; draw(); tipAt(); });
  });

  /* the properties of one company, on a quiet map of the country */
  $$('canvas[data-props]').forEach(cv => {
    const g = cv.getContext('2d'), pt = cv.dataset.props.split(';').map(s => s.split(',').map(Number)); let P, k = 0, base;
    const under = () => { base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; const b = base.getContext('2d'); b.setTransform(P.d, 0, 0, P.d, 0, 0); b.beginPath(); for (const c of readCells()) hex(b, c.x * P.k + P.ox, c.y * P.k + P.oy, C.s / Math.sqrt(3) * P.k * .8); b.fillStyle = 'rgba(28,82,104,.17)'; b.fill(); };
    const draw = () => {
      if (!P) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base, 0, 0); g.setTransform(P.d, 0, 0, P.d, 0, 0);
      const X = p => [p[0] * P.k + P.ox, p[1] * P.k + P.oy], a = X(pt[0]);
      pt.forEach((p, i) => { const q = out(clamp((k - i * .07) / .3)); if (!q || !i) return; const b = X(p); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 + (b[1] - a[1]) * .16, (a[1] + b[1]) / 2 - (b[0] - a[0]) * .16, lerp(a[0], b[0], q), lerp(a[1], b[1], q)); g.strokeStyle = 'rgba(234,88,12,.5)'; g.lineWidth = 1.6; g.stroke(); });
      pt.forEach((p, i) => { const q = i ? clamp((k - i * .07 - .2) / .14) : 1; if (!q) return; const b = X(p), r = (i ? 6.5 : 9) * (1 + .5 * Math.sin(q * Math.PI)) * Math.min(1, q * 2); g.beginPath(); g.arc(b[0], b[1], r + 2.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(b[0], b[1], r, 0, 7); g.fillStyle = '#EA580C'; g.fill(); });
    };
    new ResizeObserver(() => { P = place(cv, +(cv.dataset.pad || 24)); under(); draw(); }).observe(cv);
    seen(cv, () => play(2600, x => { k = x; draw(); }), { m: '0px 0px -25% 0px' });
  });

  /* ---------------- the whole country, one national dataset at a time ---------------- */
  const NA = window.NATION;
  if (NA) {
    const abs = a => { const o = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) o.push([x += a[i], y += a[i + 1]]); return o; };
    const shape = (l, close) => { const p = new Path2D(); for (const a of l) { abs(a).forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); } return p; };
    const memo = {}, get = k => memo[k] || (memo[k] = k === 'land' || k === 'n2k' ? shape(NA[k], true) : k === 'hv' ? shape(NA.hv) : k === 'sev' ? (() => { const o = []; let x = 0, y = 0; for (let i = 0; i < NA.sev.length; i += 3) o.push([x += NA.sev[i], y += NA.sev[i + 1], NA.sev[i + 2]]); return o; })() : abs(NA[k]));
    const OR = '#EA580C', RAD = { exit: 2.5, rail: 1.95, sub: 1.6 };
    const world = (g, P) => g.setTransform(P.d * P.k, 0, 0, P.d * P.k, P.d * P.ox, P.d * P.oy);
    const land = (g, P, a = 1) => { world(g, P); g.globalAlpha = a; g.fillStyle = '#E6EEF2'; g.strokeStyle = '#fff'; g.lineWidth = 1.3 / P.k; g.lineJoin = 'round'; g.fill(get('land')); g.stroke(get('land')); g.globalAlpha = 1; };
    const layer = (key, P, W, H) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; if (!key) return c;
      const g = c.getContext('2d'), u = 1 / P.k, z = clamp(P.k / .15, .6, 1.5), q = get(key === 'line' ? 'land' : key); world(g, P); g.fillStyle = g.strokeStyle = OR; g.lineJoin = g.lineCap = 'round';
      if (key === 'land') { g.fill(q); g.strokeStyle = '#fff'; g.lineWidth = 1.3 * u; g.stroke(q); }
      else if (key === 'line') { g.lineWidth = 1.7 * u; g.stroke(q); }
      else if (key === 'hv') { g.lineWidth = 1.2 * z * u; g.stroke(q); }
      else if (key === 'n2k') { g.fill(q); g.lineWidth = .5 * u; g.stroke(q); }
      else if (key === 'sev') { g.globalAlpha = .62; for (const [x, y, n] of q) { g.beginPath(); g.arc(x, y, (1.2 + 1.9 * Math.sqrt(n)) * z * u, 0, 7); g.fill(); } }
      else { g.beginPath(); const e = RAD[key] * z * u; for (const [x, y] of q) { g.moveTo(x + e, y); g.arc(x, y, e, 0, 7); } g.fill(); }
      return c;
    };
    // the new layer comes down over the old one, with a soft edge
    const wiper = () => {
      const m = document.createElement('canvas'), t = m.getContext('2d');
      return (g, a, b, k, y0, y1) => {
        g.setTransform(1, 0, 0, 1, 0, 0); if (k >= 1) { g.drawImage(b, 0, 0); return; }
        if (m.width !== b.width || m.height !== b.height) { m.width = b.width; m.height = b.height; }
        const f = (y1 - y0) * .16, y = lerp(y0 - f, y1 + f, k);
        [[b, 1], [a, 0]].forEach(([l, nw]) => { if (!l) return; t.globalCompositeOperation = 'copy'; t.drawImage(l, 0, 0); t.globalCompositeOperation = 'destination-in'; const h = t.createLinearGradient(0, y - f, 0, y + f); h.addColorStop(0, nw ? '#000' : 'transparent'); h.addColorStop(1, nw ? 'transparent' : '#000'); t.fillStyle = h; t.fillRect(0, 0, m.width, m.height); g.drawImage(m, 0, 0); });
      };
    };
    const io = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;

    // a map with one dataset: <canvas data-nation="exit">
    $$('canvas[data-nation]').forEach(cv => {
      const g = cv.getContext('2d'), w = wiper(); let P, top, k = 0;
      const draw = () => { if (!P) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); land(g, P); if (k > 0) w(g, null, top, k, 0, cv.height); };
      new ResizeObserver(() => { P = place(cv, +(cv.dataset.pad || 6)); top = layer(cv.dataset.nation, P, cv.width, cv.height); draw(); }).observe(cv);
      seen(cv, () => play(1500, x => { k = io(x); draw(); }), { m: '0px 0px -28% 0px' });
    });

    // the data page: the country stays, each topic brings its own dataset
    const tp = $('[data-topics]'); if (tp) {
      const cv = $('canvas', tp), g = cv.getContext('2d'), w = wiper(), bl = $$('.tp', tp); let P, a = '', b = '', k = 1, stop = () => {}, C = {};
      const lay = q => C[q] || (C[q] = layer(q, P, cv.width, cv.height));
      const draw = () => { if (!P) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); land(g, P); w(g, lay(a), lay(b), k, 0, cv.height); };
      new ResizeObserver(() => { P = place(cv, 6); C = {}; draw(); }).observe(cv);
      seen(bl, n => { const q = n.dataset.t; if (q === b) return; stop(); a = b; b = q; k = 0; stop = play(1000, x => { k = io(x); draw(); }); }, { m: innerWidth < 981 ? '-76% 0px -23% 0px' : '-54% 0px -45% 0px', keep: true });
    }

    // the pinned scene: the sources, scattered, come together as the country
    const sc = $('#scene'); if (sc) {
      const cv = $('canvas', sc), g = cv.getContext('2d');
      const SRC = [['Terna', .07, .1], ['Agenzia delle Entrate', .42, .045], ['Comune di Milano', .74, .15], ['ISPRA IdroGEO', .27, .235], ['Regione Lombardia', .6, .325], ['SITAP', .05, .4], ['e-distribuzione', .34, .47], ['Comune di Bari', .77, .52], ['ISTAT', .12, .63], ['Geoportale Nazionale', .45, .685], ['OMI', .85, .75], ['Comune di Torino', .1, .85], ['Comune di Palermo', .55, .9]];
      const grid = get('grid'); let P, B, D, W, H, p = 0, vis = false, dirty = true;
      const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
      function size() {
        const { w, h, d } = fitCv(cv), ph = w < 981; W = cv.width; H = cv.height;
        const hd = $('.nat-c', sc), hb = hd.offsetTop + hd.offsetHeight, foot = 26;
        B = ph ? [14, hb + 14, w - 14, h - foot] : [w * .4, 70 + h * .035, w * .975, h * .965];
        const cw = EXT[1] - EXT[0], ch = EXT[3] - EXT[2], k = Math.min((B[2] - B[0]) / cw, (B[3] - B[1]) / ch);
        P = { d, k, ox: B[0] + (B[2] - B[0] - cw * k) * (ph ? .5 : .72) - EXT[0] * k, oy: B[1] + (B[3] - B[1] - ch * k) * .5 - EXT[2] * k };
        // where each website starts from: loose rows with a lot of play, and a clear space around the names
        const S = ph ? [16, hb + 20, w - 16, h - foot + 10] : [w * .47, h * .14, w * .985, h * .95], sw = S[2] - S[0], sh = S[3] - S[1];
        g.font = `500 ${ph ? 12.5 : 14}px "Space Grotesk",system-ui,sans-serif`;
        const nm = SRC.filter((s, i) => !ph || i % 2 === 0 || i === 1).map(([t, x, y]) => ({ t, x: Math.min(S[0] + x * sw, S[2] - g.measureText(t).width - 14), y: S[1] + y * sh, w: g.measureText(t).width }));
        const clear = (x, y) => nm.every(n => x < n.x - 12 || x > n.x + n.w + 24 || Math.abs(y - n.y) > 16), sp = [];
        const cell = Math.sqrt(sw * sh / (grid.length * 1.16)), co = Math.ceil(sw / cell), ro = Math.ceil(sh / cell); let i = 0;
        for (let r = 0; r < ro; r++) for (let c = 0; c < co; c++) { i++; const x = S[0] + (c + .5 + (rnd(i) - .5) * 1.5) * cell, y = S[1] + (r + .5 + (rnd(i + 5000) - .5) * 1.5) * cell; if (x < S[2] && y < S[3] && clear(x, y)) sp.push([x, y]); }
        const to = grid.map(q => [q[0] * P.k + P.ox, q[1] * P.k + P.oy]);
        // websites travel to a point of the country without crossing it all: both lists run in the same order
        const key = q => Math.round(q[1] / 60) * 1e4 + q[0]; for (let n = 0; sp.length < to.length - nm.length; n++) { const x = S[0] + rnd(n + 9e3) * sw, y = S[1] + rnd(n + 3e4) * sh; if (n > 9e3 || clear(x, y)) sp.push([x, y]); }
        const from = [...nm.map(n => [n.x, n.y, n]), ...sp.slice(0, to.length - nm.length)].sort((a, b) => key(a) - key(b)); to.sort((a, b) => key(a) - key(b));
        D = from.map((f, j) => ({ a: f, b: to[j], n: f[2], q: rnd(j + 77), v: rnd(j + 990) * 6.28 })); dirty = true;
      }
      function draw() {
        dirty = false; if (!P) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
        const la = ss(.4, .78, p), nm = 1 - ss(.08, .22, p), s = B[0] < 20 ? 1.75 : 2.3; if (la > 0) land(g, P, la);
        g.setTransform(P.d, 0, 0, P.d, 0, 0); g.beginPath();
        for (const o of D) { const k = io(clamp((p - .12 - o.q * .14) / .5)), dr = (1 - k) * 5, bow = Math.sin(k * Math.PI) * (o.q - .5) * 90; o.x = lerp(o.a[0], o.b[0], k) + Math.cos(T / 1900 + o.v) * dr + bow; o.y = lerp(o.a[1], o.b[1], k) + Math.sin(T / 2300 + o.v) * dr - bow * .4; const r = o.n ? lerp(4, s, k) : s; g.moveTo(o.x + r, o.y); g.arc(o.x, o.y, r, 0, 7); }
        g.fillStyle = OR; g.fill();
        if (nm > 0) { g.globalAlpha = nm; g.fillStyle = '#0A0A0A'; g.textBaseline = 'middle'; g.font = `500 ${B[0] < 20 ? 12.5 : 14}px "Space Grotesk",system-ui,sans-serif`; for (const o of D) if (o.n) g.fillText(o.n.t, o.x + 11, o.y + 1); g.globalAlpha = 1; }
      }
      new ResizeObserver(() => { size(); draw(); }).observe(cv); document.fonts && document.fonts.ready.then(() => { size(); draw(); });
      new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; }, { rootMargin: '10% 0px' }).observe(sc);
      ticks.add(() => { if (vis && !RM && (dirty || p < .78)) draw(); });
      prog(sc, RM ? v => { const q = v < .5 ? 0 : 1; if (q !== p) { p = q; draw(); } } : v => { p = v; dirty = true; }, through);
    }
  }

  /* ---------------- things that build when they come into view ---------------- */
  // the ownership lines are drawn in pixels, so that they stay whole at any size
  $$('svg.wr').forEach(s => { const ps = $$('path', s).map(p => ({ p, d: p.getAttribute('d') })); new ResizeObserver(() => { const w = s.clientWidth, h = s.clientHeight; if (!w) return; s.setAttribute('viewBox', `0 0 ${w} ${h}`); for (const o of ps) { let i = 0; o.p.setAttribute('d', o.d.replace(/[\d.]+/g, v => ((i++ % 2 ? h : w) * v / 100).toFixed(1))); } }).observe(s); });
  // [data-play=ms]: its [data-at] parts come in at that point of the run (as --a), its paths draw (as --d)
  $$('[data-play]').forEach(n => {
    const parts = $$('[data-at]:not(.pin)', n).map(x => ({ x, at: +x.dataset.at, k: x.tagName === 'path' ? '--d' : '--a', len: +(x.dataset.len || .16) }));
    parts.forEach(o => { if (o.k === '--d') o.x.setAttribute('pathLength', '1'); o.x.style.setProperty(o.k, 0); });
    seen(n, () => { play(+n.dataset.play, p => { for (const o of parts) o.x.style.setProperty(o.k, out((p - o.at) / o.len).toFixed(4)); }); $$('[data-cls]', n).forEach(x => { const [c, t] = x.dataset.cls.split('@'), t0 = T, f = () => { if (T - t0 >= +t || RM) { ticks.delete(f); x.classList.add(c); } }; ticks.add(f); }); }, { m: '0px 0px -30% 0px' });
  });
  $$('[data-p]').forEach(n => { const [a, b] = (n.dataset.p || '.9,.25').split(',').map(Number); prog(n, p => n.style.setProperty('--p', p.toFixed(4)), n.dataset.p === 'out' ? (r, vh) => -r.top / r.height : enter(a, b)); });
  inks.forEach(n => prog(n, p => { const k = n.__k, m = k.length; for (let i = 0; i < m; i++) k[i].style.setProperty('--a', clamp((p * (m + 7) - i) / 7).toFixed(3)); }, (r, vh) => (vh * .86 - r.top) / (r.height + vh * .34)));
  onLang.push(() => progs.forEach(o => { o.p = -1; if (o.on) measure(o); }));
  $$('[data-n]').forEach(n => { const to = +n.dataset.n, from = +(n.dataset.from || 0); const dc = +(n.dataset.dec || 0), un = 10 ** dc; let v = from; const put = () => { n.textContent = num(v, dc); }; onLang.push(put); put(); seen(n, () => play(1700, k => { v = Math.round(lerp(from, to, out(k)) * un) / un; put(); }), { m: '0px 0px -22% 0px' }); });

  /* ---------------- controls ---------------- */
  $$('.tabs').forEach(t => {
    const b = $$('button', t), m = document.createElement('i'); m.className = 'tb-m'; m.setAttribute('aria-hidden', 'true'); t.prepend(m);
    const mark = () => { const s = $('[aria-selected=true]', t); m.style.width = s.offsetWidth + 'px'; m.style.transform = `translateX(${s.offsetLeft}px)`; };
    const pick = (x, foc) => { if (x.getAttribute('aria-selected') === 'true' && !foc) return; b.forEach(o => { const on = o === x; o.setAttribute('aria-selected', String(on)); o.tabIndex = on ? 0 : -1; const id = o.dataset.k; $$(`[data-tab="${id}"]`).forEach(p => { if (p.classList.contains('pm')) { const had = p.classList.contains('on'); $$('.pm.was', p.parentElement).forEach(q => on && q.classList.remove('was')); if (had && !on) { p.classList.add('was'); } if (on && p.start && !p.__s) { p.__s = 1; p.start(); } } p.classList.toggle('on', on); if (!p.classList.contains('pm')) p.hidden = !on; }); }); mark(); if (foc) x.focus(); };
    b.forEach((x, i) => { x.addEventListener('click', () => pick(x)); x.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(b[(i + d + b.length) % b.length], true); } }); });
    onLang.push(() => requestAnimationFrame(mark)); addEventListener('resize', mark); document.fonts && document.fonts.ready.then(mark);
  });
  $$('.ac button').forEach(b => b.addEventListener('click', () => { const d = b.closest('.ac>div'), on = !d.classList.contains('open'); $$('.open', d.parentElement).forEach(o => { if (o !== d) { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); } }); d.classList.toggle('open', on); b.setAttribute('aria-expanded', String(on)); }));
  $$('.cp').forEach(n => { const i = $('input', n), put = () => n.style.setProperty('--x', i.value + '%'); let used = false; i.addEventListener('input', () => { used = true; put(); }); put(); seen(n, () => play(2100, k => { if (used) return; i.value = 100 - 100 * (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2) * .56; put(); }), { m: '0px 0px -35% 0px' }); });
  // the pages of the example report, side by side: the arrows move whichever list is on show
  const sb = $$('[data-strip-go]'); if (sb.length) {
    const list = () => $$('[data-strip]').find(n => n.offsetWidth), put = () => { const l = list(); if (!l) return; sb[0].disabled = l.scrollLeft < 8; sb[1].disabled = l.scrollLeft > l.scrollWidth - l.clientWidth - 8; };
    sb.forEach(b => b.addEventListener('click', () => { const l = list(), w = $('li', l).offsetWidth + parseFloat(getComputedStyle(l).columnGap); l.scrollBy({ left: +b.dataset.stripGo * w * Math.max(1, Math.floor(l.clientWidth / w) - 1), behavior: RM ? 'auto' : 'smooth' }); }));
    $$('[data-strip]').forEach(l => { l.tabIndex = 0; l.addEventListener('scroll', put, { passive: true }); new ResizeObserver(put).observe(l); });
  }
  const gs = $('#gl-q'); if (gs) { const rows = $$('.gl div'), none = $('#gl-n'), go = () => { const q = gs.value.trim().toLowerCase(); let k = 0; rows.forEach(r => { r.hidden = !!q && !r.textContent.toLowerCase().includes(q); if (!r.hidden) k++; }); none.hidden = k > 0; }; gs.addEventListener('input', go); onLang.push(go); }
  // the demo form writes the email, it does not send anything by itself
  const fm = $('#fm'); if (fm) fm.addEventListener('submit', e => {
    e.preventDefault(); let bad = null;
    $$('[required]', fm).forEach(x => { const ok = x.checkValidity(), er = $('.er', x.closest('label')); x.setAttribute('aria-invalid', String(!ok)); er.textContent = ok ? '' : x.type === 'email' && x.value ? (it() ? 'Controlla l’indirizzo email' : 'Check the email address') : (it() ? 'Compila questo campo' : 'Fill in this field'); if (!ok && !bad) bad = x; });
    if (bad) { bad.focus(); return; }
    const d = new FormData(fm), T2 = it() ? ['Demo Land Desk', 'Nome', 'Azienda', 'Email', 'Telefono', 'Progetto', 'Area', 'Note'] : ['Land Desk demo', 'Name', 'Company', 'Email', 'Phone', 'Project', 'Area', 'Notes'];
    const rows = ['name', 'company', 'email', 'phone', 'type', 'area', 'notes'].map((k, i) => d.get(k) ? `${T2[i + 1]}: ${d.get(k)}` : '').filter(Boolean).join('\n');
    const href = `mailto:info@trustbuild.it?subject=${encodeURIComponent(T2[0])}&body=${encodeURIComponent(rows)}`; $('#fm-ok').hidden = false; if (!CAP) location.href = href; else window.__mail = href;
  });

  /* ---------------- guides ---------------- */
  // a drawn scene: [data-s="2-3"] is on the page from step 2 to step 3
  const scene = n => {
    const ps = $$('[data-s]', n).map(e => { const [a, b] = e.dataset.s.split('-').map(Number); if (e.hasAttribute('opacity')) e.style.setProperty('--o', e.getAttribute('opacity')); return { e, a, b: b || 99 }; });
    let cur = -1; seen(n, () => n.classList.add('live'), { keep: true, m: '0px', out: () => n.classList.remove('live') });
    return s => { if (s === cur) return; cur = s; n.dataset.step = s; ps.forEach(p => p.e.classList.toggle('on', s >= p.a && s <= p.b)); };
  };
  // at the top of a guide the steps play once by themselves; a click on a step stops there
  $$('.gs').forEach(n => {
    const set = scene($('.gs-v', n)), li = $$('.gs-l li', n), N = li.length; let stop = () => {};
    const to = (i, k) => { set(i + 1); li.forEach((l, j) => { const on = j === i; l.classList.toggle('on', on); l.style.setProperty('--k', j < i ? 1 : on ? k : 0); const b = $('button', l); if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); };
    const run = i => { to(i, 0); stop = play(i < N - 1 ? +n.dataset.ms || 3100 : 1200, k => li[i].style.setProperty('--k', k), () => { if (i < N - 1) run(i + 1); }); };
    li.forEach((l, i) => $('button', l).addEventListener('click', () => { stop(); to(i, 1); }));
    set(0); seen($('.gs-v', n), () => RM ? to(N - 1, 1) : run(0), { m: '0px 0px -34% 0px' });
  });
  // on a card the scene plays when it comes into view and again under the pointer
  $$('.gc').forEach(n => {
    const v = $('.gv', n), set = scene(v), N = +v.dataset.st; let stop = () => {}, busy = false;
    const run = () => { if (RM) { set(N); return; } if (busy) return; busy = true; stop = play(N * 1500, k => set(Math.min(N, 1 + Math.floor(k * N))), () => { busy = false; }); };
    set(0); seen(v, run, { m: '0px 0px -30% 0px' });
    n.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { run(); } });
  });
  // contents: the marker follows the section being read
  $$('.toc').forEach(n => {
    const a = $$('a', n), ol = $('ol', n), se = a.map(x => $(x.getAttribute('href'))); let cur = 0;
    const put = () => { const l = a[cur]; a.forEach((x, i) => i === cur ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); ol.style.setProperty('--y', l.offsetTop + 'px'); ol.style.setProperty('--h', l.offsetHeight + 'px'); };
    const f = () => { let i = 0; se.forEach((s, j) => { if (s.getBoundingClientRect().top < Math.min(innerHeight * .42, 250)) i = j; }); if (i !== cur) { cur = i; put(); } };
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', put); onLang.push(() => requestAnimationFrame(put)); f(); put();
  });
  // odds of at least one flood in the years the building stands: 1 - (1 - 1/T)^years
  $$('.odds').forEach(n => {
    const r = $('input', n), o = $('output', n), tk = $$('.tk', n); let used = false, y = +r.value;
    const put = v => { y = v; r.style.setProperty('--v', (v - r.min) / (r.max - r.min) * 100 + '%'); o.textContent = Math.round(v); tk.forEach(t => { const p = 1 - Math.pow(1 - 1 / +t.dataset.t, v); t.firstElementChild.style.setProperty('--h', p.toFixed(4)); $('b', t).textContent = Math.round(p * 100) + '%'; }); };
    r.addEventListener('input', () => { used = true; put(+r.value); });
    const end = +r.value; put(+r.min); r.value = end; seen(n, () => play(2200, k => { if (!used) { const v = lerp(+r.min, end, out(k)); put(k < 1 ? v : end); r.value = Math.round(v); } }), { m: '0px 0px -30% 0px' });
    seen(n, () => n.classList.add('live'), { keep: true, m: '0px', out: () => n.classList.remove('live') });
  });
  // certificate: 30 days to issue it, one year of validity
  $$('.cdc').forEach(n => {
    const i = $('input', n), b = $$('li b', n), iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), f = d => d.toLocaleDateString(it() ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const put = () => { const [y, m, d] = i.value.split('-').map(Number); if (!y || y < 1900 || !m || !d) return; b[0].textContent = f(new Date(y, m - 1, d)); const e = new Date(y, m - 1, d + 30); b[1].textContent = f(e); b[2].textContent = f(new Date(e.getFullYear() + 1, e.getMonth(), e.getDate())); };
    const run = () => play(1900, k => $('ol', n).style.setProperty('--p', out(k).toFixed(4)));
    i.value = iso(new Date()); i.addEventListener('input', () => { put(); run(); }); onLang.push(put); seen($('ol', n), run, { m: '0px 0px -24% 0px' });
  });
  // pre-emption: three questions, one answer
  $$('.chk').forEach(n => {
    const v = k => $(`input[name="${k}"]:checked`, n).value === 'y', put = () => { const r = v('q1') ? 'plan' : v('q2') ? 'tenant' : v('q3') ? 'next' : 'none'; $$('.chk-r>div', n).forEach(d => { const on = d.dataset.r === r; d.classList.toggle('on', on); d.setAttribute('aria-hidden', String(!on)); }); };
    n.addEventListener('change', put); put();
  });

  /* ---------------- menu ---------------- */
  const nav = $('#nav'), dds = $$('.dd'); let tm = 0;
  const shut = x => dds.forEach(d => { if (d !== x) { d.classList.remove('open'); $('button', d).setAttribute('aria-expanded', 'false'); } });
  const pics = p => $$('img[data-src]', p).forEach(i => { const u = i.dataset.src.replace('@', it() ? 'it' : 'en'); if (i.getAttribute('src') !== u) i.src = u; });
  onLang.push(() => dds.forEach(d => d.dataset.o && pics(d)));
  const openD = d => { clearTimeout(tm); shut(d); d.classList.add('open'); $('button', d).setAttribute('aria-expanded', 'true'); const p = $('.dd-p', d), r = p.getBoundingClientRect(), o = innerWidth - 12 - (d.getBoundingClientRect().left - 14 + p.offsetWidth); p.style.left = (o < 0 ? -14 + o : -14) + 'px'; pics(p); d.dataset.o = 1; void r; };
  dds.forEach(d => {
    const b = $('button', d), im = $$('.dd-v img', d);
    d.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(tm); const go = () => openD(d); if (dds.some(x => x.classList.contains('open'))) go(); else tm = setTimeout(go, 90); } });
    d.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(tm); tm = setTimeout(() => shut(), 180); } });
    let was = 0; b.addEventListener('pointerdown', () => { was = d.classList.contains('open') ? performance.now() : 0; });
    b.addEventListener('click', e => { if (d.classList.contains('open') && (e.detail === 0 || (was && !matchMedia('(hover:hover)').matches))) shut(); else openD(d); });
    d.addEventListener('keydown', e => { if (e.key === 'Escape') { shut(); b.focus(); } if (e.key === 'ArrowDown' && d.classList.contains('open')) { e.preventDefault(); e.stopPropagation(); const a = $$('a', d); a[(a.indexOf(document.activeElement) + 1) % a.length].focus(); } });
    d.addEventListener('focusout', e => { if (e.relatedTarget && !d.contains(e.relatedTarget)) shut(); });
    $$('a', $('.dd-p', d)).forEach((a, i) => { const on = () => im.forEach((x, j) => x.classList.toggle('on', i === j)); a.addEventListener('pointerenter', on); a.addEventListener('focus', on); });
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.dd')) shut(); });
  const bg = $('#burger'), sh = $('#sheet'), menu = on => { D.classList.toggle('menu-open', on); bg.setAttribute('aria-expanded', String(on)); sh.toggleAttribute('inert', !on); if (on) $('button', sh).focus(); else bg.focus({ preventScroll: true }); };
  if (bg) {
    sh.setAttribute('inert', ''); bg.addEventListener('click', () => menu(true)); $('#sheet-x').addEventListener('click', () => menu(false));
    // the film listens to the whole window: what happens on the open menu stays there
    ['wheel', 'touchstart', 'touchmove', 'touchend'].forEach(t => sh.addEventListener(t, e => e.stopPropagation(), { passive: true }));
    sh.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') menu(false); });
    sh.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a) D.classList.remove('menu-open'); });
    addEventListener('resize', () => { if (innerWidth > 1120 && D.classList.contains('menu-open')) menu(false); });
  }
  if (!HOME && nav) { const hero = $('.ph-full'), f = () => { const past = hero ? $('h1', hero).getBoundingClientRect().top < 96 : scrollY > 24; nav.classList.toggle('solid', past); }; addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f(); }

  /* ---------------- the highlights ---------------- */
  // the list lies on the glass of the tablet: a plane carried onto the four corners of the picture
  $$('.tb').forEach(b => {
    const m = b.parentElement, put = () => {
      const w = m.clientWidth, h = m.clientHeight, ph = matchMedia('(max-width:900px)').matches, c = (ph ? b.dataset.p : b.dataset.l).split(' ').map((v, i) => v / 100 * (i % 2 ? h : w)), W = b.offsetWidth, Q = b.offsetHeight; if (!w || !W) return;
      const [x0, y0, x1, y1, x2, y2, x3, y3] = c, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, k = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / k, q = (dx1 * sy - sx * dy1) / k;
      b.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + q * x3) / Q, (y3 - y0 + q * y3) / Q, 0, q / Q, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(9)).join(',')})`; b.classList.add('set');
    }; new ResizeObserver(put).observe(m);
  });
  const hl = $('.hls .hl');
  if (hl) {
    const v = $('.hl-v', hl), cards = $$('.hc', v), dots = $$('.hl-d button', hl), pp = $('.hl-p', hl), pv = $('.hl-b1', hl), nx = $('.hl-b2', hl), small = matchMedia('(max-width:900px)'), HOLD = 2600;
    const C = cards.map(n => ({ n, ms: +n.dataset.ms, film: $('video', n), at: $$('[data-at]', n).map(x => ({ x, t: +x.dataset.at })), sw: $$('[data-cls]', n).map(x => ({ x, t: +x.dataset.cls.split('@')[1] })) }));
    let cur = -1, near = 0, vis = false, auto = !RM, t = 0, moving = null, fin = false, stopMove = null;
    const left = i => Math.min(cards[i].offsetLeft - cards[0].offsetLeft, v.scrollWidth - v.clientWidth);
    const load = i => { const c = C[i]; if (!c || !c.film || RM) return; const s = small.matches ? 'p' : 'l'; if (c.s === s) return; c.s = s; c.film.poster = `assets/hl/${c.film.dataset.film}-${s}0.webp`; c.film.src = `assets/hl/${c.film.dataset.film}-${s}.mp4`; c.film.preload = 'auto'; c.film.onerror = () => { c.film.onerror = null; c.bad = true; }; };
    const ui = () => { dots.forEach((d, i) => { d.classList.toggle('on', i === near); d.setAttribute('aria-current', String(i === near)); }); pv.disabled = near === 0; nx.disabled = near === C.length - 1; pp.classList.toggle('off', !auto); pp.classList.toggle('fin', fin); pp.setAttribute('aria-label', it() ? (fin ? 'Rivedi' : auto ? 'Pausa' : 'Riproduci') : (fin ? 'Replay' : auto ? 'Pause' : 'Play')); };
    const reset = c => { c.n.classList.remove('run', 'end'); c.at.forEach(o => o.x.classList.remove('in')); c.sw.forEach(o => o.x.classList.remove('ch')); if (c.film && c.film.readyState) { c.film.pause(); c.film.currentTime = 0; } };
    const start = i => { if (i === cur) return; if (cur >= 0) { C[cur].n.classList.remove('on'); reset(C[cur]); } cur = near = i; t = 0; fin = false; dots.forEach(d => d.style.setProperty('--q', 0)); C[i].n.classList.add('on'); load(i); ui(); };
    // a long, soft slide of our own: the browser's is too quick for cards this wide
    const slide = i => { i = clamp(i, 0, C.length - 1); if (stopMove) stopMove(); near = i; ui(); const a = v.scrollLeft, b = left(i); if (RM || Math.abs(a - b) < 2) { v.scrollLeft = b; if (!RM) start(i); else cur = i; return; } moving = i; v.style.scrollSnapType = 'none'; load(i); const end = play(1050, k => { v.scrollLeft = lerp(a, b, k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2); }, () => { stopMove = null; moving = null; v.style.scrollSnapType = ''; start(i); }); stopMove = () => { end(); stopMove = null; moving = null; v.style.scrollSnapType = ''; }; };
    let rest = 0; const nearest = () => { let k = 0, m = 1e9; C.forEach((_, i) => { const d = Math.abs(left(i) - v.scrollLeft); if (d < m - 1) { m = d; k = i; } }); return k; };
    v.addEventListener('scroll', () => { if (moving !== null) return; near = nearest(); ui(); clearTimeout(rest); rest = setTimeout(() => { if (RM) cur = near; else start(near); }, 140); }, { passive: true });
    const mine = () => { if (auto && !RM) { auto = false; ui(); } };
    v.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { if (stopMove) stopMove(); mine(); } }, { passive: true });
    v.addEventListener('touchmove', () => { if (stopMove) stopMove(); mine(); }, { passive: true });
    v.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); mine(); slide(near + d); } });
    v.addEventListener('click', e => { const n = e.target.closest('.hc'); const i = cards.indexOf(n); if (i >= 0 && i !== near && e.detail) { e.preventDefault(); mine(); slide(i); } });
    cards.forEach((n, i) => $('.hc-a', n).addEventListener('focus', e => { if (i !== near && e.target.matches(':focus-visible')) { mine(); slide(i); } }));
    dots.forEach((d, i) => d.addEventListener('click', () => { mine(); slide(i); }));
    pv.addEventListener('click', () => { mine(); slide(near - 1); }); nx.addEventListener('click', () => { mine(); slide(near + 1); });
    pp.addEventListener('click', () => { if (fin) { fin = false; auto = true; if (cur === 0) cur = -1; slide(0); } else auto = !auto; ui(); });
    onLang.push(ui); addEventListener('resize', () => { if (moving === null && cur >= 0) { v.scrollLeft = left(near); C.forEach((c, i) => { if (c.s) load(i); }); } });
    if (RM) { cur = 0; ui(); } else {
      hl.classList.add('live'); near = 0; ui();
      C.forEach(c => { if (c.film) { const s = small.matches ? 'p' : 'l'; c.film.poster = `assets/hl/${c.film.dataset.film}-${s}0.webp`; } });
      seen(hl, () => load(0), { m: '100% 0px' });
      new IntersectionObserver(es => { vis = es[es.length - 1].intersectionRatio >= .5; if (vis && cur < 0) start(0); const c = C[cur]; if (!vis && c && c.film) c.film.pause(); }, { threshold: [0, .5, .8] }).observe(v);
      let was = T; ticks.add(() => {
        const dt = T - was; was = T; const c = C[cur]; if (!c || !vis || moving !== null) return;
        // while a film runs it is the clock: what is written on it never runs ahead
        if (CAP && c.film && t < c.ms) { t += dt; c.film.currentTime = Math.min(t, c.ms - 1) / 1000; } else if (c.film && !c.bad && !c.n.classList.contains('end')) { if (c.film.paused && !c.film.ended) { const p = c.film.play(); if (p) p.catch(() => { c.bad = true; }); } t = Math.max(t, c.film.ended ? c.ms : Math.min(c.film.currentTime * 1000, c.ms - 1)); } else if (c.bad && t < c.ms) t = c.ms; else t += (auto || t < c.ms) ? dt : 0;
        c.n.classList.add('run'); for (const o of c.at) if (t >= o.t) o.x.classList.add('in'); for (const o of c.sw) if (t >= o.t + 600) o.x.classList.add('ch');
        if (t >= c.ms) { c.n.classList.add('end'); load(cur + 1); }
        dots[cur].style.setProperty('--q', clamp(t / (c.ms + HOLD)).toFixed(4));
        if (t >= c.ms + HOLD) { if (cur < C.length - 1) { if (auto) slide(cur + 1); } else if (!fin) { fin = true; auto = false; ui(); } }
      });
    }
  }

  /* ---------------- start ---------------- */
  new MutationObserver(swap).observe(D, { attributes: true, attributeFilter: ['lang'] });
  swap();
  const go = () => { const top = $$('.ph,.ph-full,.ph-split,.dm').flatMap(h => $$('.rv,.mask,[data-split]', h).filter(n => n.getBoundingClientRect().top + scrollY < innerHeight)); top.forEach(n => n.classList.add('in')); seen($$('.rv,.mask,[data-split]').filter(n => !top.includes(n)), n => n.classList.add('in')); };
  (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]) : Promise.resolve()).then(go);
  if (CAP) window.__site = dt => step(dt); else { last = performance.now(); const loop = n => { const dt = Math.min(64, n - last); last = n; if (dt > 0) step(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
