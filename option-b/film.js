/* Land Desk · scroll film. One camera dives through the clouds over Italy down to a real plot near Piacenza.
   WebGL2 ground (nested imagery levels, flood/cadastre overlays, clouds, grade) + 2D overlay for vectors and labels.
   Vanilla JS, no dependencies. Data: window.GEO (geo.js). */
(() => {
  'use strict';
  const G = window.GEO;
  const DEG = Math.PI / 180;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeIO = t => (t = clamp(t), t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const Q = new URLSearchParams(location.search);
  const CAPTURE = Q.has('capture');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.has('still');

  /* ---------------- copy (EN / IT) ---------------- */
  const C = G.area.counts;
  const COPY = {
    en: {
      skip: 'Skip to the page', nFind: 'Search', nFilter: 'Filter', nCheck: 'Analyze', nRep: 'Report', nData: 'Data', demo: 'Book a demo', loading: 'Loading Italy', nSteps: 'Steps',
      hero: { h: ['Find the right land,', 'check every detail'],
        p: 'For your next logistics park or data center', cue: 'Scroll to fly in' },
      italy: { eb: 'Step 1', h: 'Find the best plot among over 88 million across Italy', lg: 'Flat, close to motorways and power lines',
        r: [['all', 'All of Italy'], ['flat', 'Flat land'], ['mw', 'Motorway exit within 10 km'], ['hv', 'High-voltage grid within 2 km']],
        n: 'Share of the country that is left. Worked out on cells of about 8 km; flat means a slope below 5%.' },
      find: { eb: 'Step 2', h: 'Apply over 100 filters to your areas of interest', ex: 'Example', ch: 'Piacenza, 5 km from the A1 exit',
        res: 'Plots', res1: 'in the area of interest', res2: `in ${C.sites.length} areas of 10 ha or more`,
        f: [['Zoning (PRG)', 'farmland or industrial'], ['Natura 2000', 'outside'], ['Flood risk', 'outside P2 and P3'], ['High voltage', 'within 2 km'], ['Open land', '10 ha or more']],
        more: ['Your own layer', 'Building index', 'Landslide risk'] },
      plot: { eb: 'Step 3', h: 'Analyze any plot in depth',
        t: 'Plot in Piacenza', st: 'Montale, Piacenza (PC), 3 parcels', ha: '12.9 ha',
        pro: ['In favour', [['prod', 'Industrial zone', '20 m away'], ['hv', '132 kV substation', '10 m away'], ['mw', 'A1 motorway exit', '2.8 km away']]],
        con: ['To solve', [['farm', 'Zoning', 'farmland'], ['line', '132 kV line', 'crosses one corner'], ['flood', 'P2 flood zone', '30 m away']]],
        smp: 'sample', more: 'Slope, heritage, fibre, landslides, value and more',
        n: 'Data: Comune di Piacenza, Regione Emilia-Romagna, ISPRA, OpenStreetMap.' },
      after: {
        repH: 'Share the analysis with your team and management', repP: 'Download the plot report as a PDF, with maps, critical points and sources.', repB: 'Download an example report', repF: 'PDF, 3 pages',
        repA: 'First page of the example report on a plot near Piacenza Sud', repA2: 'Second page of the example report, with every check and its source',
        logT: 'For a logistics park', logP: 'Distance from motorway exits and railways, plot shape, industrial zoning and residents within 30 km.',
        logC: 'Le Mose logistics park, Piacenza',
        dcT: 'For a data center', dcP: 'Primary substations, high-voltage lines, authorised Terna stations and grid connection requests by province.',
        dcC: 'Montale 132 kV substation, Piacenza',
        srcH: 'Official Italian data, all on one map',
        s1: 'Cadastre and parcels', s2: 'Flood and landslides', s3: 'Grid and planned stations', s4b: 'Comuni', s4: 'PRG zoning rules', s5: 'Base maps', s6: 'Landscape constraints', s7: 'Property values', s8b: 'Registro imprese', s8: 'Owner companies',
        cH: 'Your next site is already on the map', cP: 'Bring your brief and see it live in 30 minutes.',
        fTag: 'Find the right land, check every detail', fProd: 'Products', fPlans: 'Plans', fGare: 'Tenders', fLogin: 'Log in', fCont: 'Contacts', fPriv: 'Privacy', fTerms: 'Terms',
        fCo: '© 2026 TrustBuild S.r.l., Via Monte delle Gioie 13, 00199 Rome, Italy. VAT no. 18815491008',
        foot: 'Example plot: a real field near Piacenza, shown for illustration. Distances in a straight line. Orange areas on the map of Italy: own calculation on a grid of about 8 km, with a slope under 5%, within 10 km of a motorway exit and 2 km of a high-voltage line. Example filters: own calculation on the plots of the Comune di Piacenza within 5 km of the A1 exit; open land estimated from satellite imagery. Imagery © Esri, Maxar, Earthstar Geographics. Zoning: Comune di Piacenza, RUE P2.00. Flood zones: ISPRA IdroGEO. Natura 2000: Regione Emilia-Romagna. Cadastre: © Agenzia delle Entrate (CC BY 4.0). Roads, railways and grid: © OpenStreetMap contributors (ODbL). Elevation: Terrain Tiles (Mapzen), from SRTM, GMTED2010 and EU-DEM. Sky photo: Unsplash.',
      },
      map: { ring: 'Area of interest', sub: 'Substation', n2k: 'Natura 2000', fl: 'Flood zone', hv: '2 km from the grid', line: '132 kV line', p2: 'P2 flood zone', ha: '12.9 ha', exit: 'Piacenza Sud', next: 'next door', prod: 'Industrial', farm: 'Farmland' },
    },
    it: {
      skip: 'Vai alla pagina', nFind: 'Cerca', nFilter: 'Filtra', nCheck: 'Analizza', nRep: 'Report', nData: 'Dati', demo: 'Prenota una demo', loading: 'Carico l’Italia', nSteps: 'Passi',
      hero: { h: ['Trova il terreno giusto,', 'verifica ogni dettaglio'],
        p: 'Per il tuo prossimo polo logistico o data center', cue: 'Scorri per entrare' },
      italy: { eb: 'Passo 1', h: 'Trova il lotto migliore fra oltre 88 milioni di particelle in tutta Italia', lg: 'Pianura, vicino a caselli e alta tensione',
        r: [['all', 'Tutta Italia'], ['flat', 'Terreno pianeggiante'], ['mw', 'Casello entro 10 km'], ['hv', 'Alta tensione entro 2 km']],
        n: 'Quota del territorio che resta. Calcolo su celle di circa 8 km; pianeggiante vuol dire pendenza sotto il 5%.' },
      find: { eb: 'Passo 2', h: 'Applica più di 100 filtri alle tue aree di interesse', ex: 'Esempio', ch: 'Piacenza, 5 km dal casello A1',
        res: 'Particelle', res1: 'nell’area di interesse', res2: `in ${C.sites.length} aree da almeno 10 ha`,
        f: [['PRG', 'agricolo o produttivo'], ['Natura 2000', 'fuori'], ['Rischio alluvione', 'fuori da P2 e P3'], ['Alta tensione', 'entro 2 km'], ['Superficie libera', 'almeno 10 ha']],
        more: ['Un tuo livello', 'Indice di edificabilità', 'Rischio frane'] },
      plot: { eb: 'Passo 3', h: 'Analizza ogni terreno a fondo',
        t: 'Terreno a Piacenza', st: 'Montale, Piacenza (PC), 3 particelle', ha: '12,9 ha',
        pro: ['A favore', [['prod', 'Zona produttiva', 'a 20 m'], ['hv', 'Cabina 132 kV', 'a 10 m'], ['mw', 'Casello A1', 'a 2,8 km']]],
        con: ['Da risolvere', [['farm', 'Destinazione', 'agricola'], ['line', 'Linea 132 kV', 'attraversa un angolo'], ['flood', 'Area alluvionale P2', 'a 30 m']]],
        smp: 'esempio', more: 'Pendenza, beni culturali, fibra, frane e altro',
        n: 'Dati: Comune di Piacenza, Regione Emilia-Romagna, ISPRA, OpenStreetMap.' },
      after: {
        repH: 'Condividi l’analisi con il team e la direzione', repP: 'Scarica il report del terreno in PDF, con mappe, punti critici e fonti.', repB: 'Scarica un report di esempio', repF: 'PDF, 3 pagine',
        repA: 'Prima pagina del report di esempio su un terreno vicino a Piacenza Sud', repA2: 'Seconda pagina del report di esempio, con ogni verifica e la sua fonte',
        logT: 'Per un polo logistico', logP: 'Distanza da caselli e ferrovia, forma del lotto, destinazione produttiva e residenti entro 30 km.',
        logC: 'Polo logistico Le Mose, Piacenza',
        dcT: 'Per un data center', dcP: 'Cabine primarie, linee ad alta tensione, stazioni Terna autorizzate e richieste di connessione per provincia.',
        dcC: 'Cabina primaria Montale 132 kV, Piacenza',
        srcH: 'I dati ufficiali italiani, tutti su una mappa',
        s1: 'Catasto e particelle', s2: 'Alluvioni e frane', s3: 'Rete e nuove stazioni', s4b: 'Comuni', s4: 'Norme dei PRG', s5: 'Cartografia di base', s6: 'Vincoli paesaggistici', s7: 'Valori immobiliari', s8b: 'Registro imprese', s8: 'Società proprietarie',
        cH: 'Il tuo prossimo terreno è già sulla mappa', cP: 'Porta il tuo brief e guardalo dal vivo in 30 minuti.',
        fTag: 'Trova il terreno giusto, verifica ogni dettaglio', fProd: 'Prodotti', fPlans: 'Piani', fGare: 'Gare', fLogin: 'Accedi', fCont: 'Contatti', fPriv: 'Privacy', fTerms: 'Termini',
        fCo: '© 2026 TrustBuild S.r.l., Via Monte delle Gioie 13, 00199 Roma. P. IVA 18815491008',
        foot: 'Terreno d’esempio: un campo reale vicino a Piacenza, mostrato a scopo illustrativo. Distanze in linea d’aria. Aree arancioni sulla mappa d’Italia: elaborazione propria su una griglia di circa 8 km, con pendenza sotto il 5%, entro 10 km da un casello e 2 km dall’alta tensione. Filtri d’esempio: elaborazione propria sulle particelle del Comune di Piacenza entro 5 km dal casello A1; superficie libera stimata da immagini satellitari. Immagini © Esri, Maxar, Earthstar Geographics. Urbanistica: Comune di Piacenza, RUE P2.00. Aree alluvionali: ISPRA IdroGEO. Natura 2000: Regione Emilia-Romagna. Catasto: © Agenzia delle Entrate (CC BY 4.0). Strade, ferrovie e rete: © contributori OpenStreetMap (ODbL). Altimetria: Terrain Tiles (Mapzen), da SRTM, GMTED2010 ed EU-DEM. Foto del cielo: Unsplash.',
      },
      map: { ring: 'Area di interesse', sub: 'Cabina primaria', n2k: 'Natura 2000', fl: 'Area alluvionale', hv: '2 km dalla rete', line: 'Linea 132 kV', p2: 'Area alluvionale P2', ha: '12,9 ha', exit: 'Piacenza Sud', next: 'accanto', prod: 'Produttivo', farm: 'Agricolo' },
    },
  };
  let LANG = (Q.get('lang') || localStorage.getItem('ld-lang') || (navigator.language || 'en')).slice(0, 2) === 'it' ? 'it' : 'en';
  const T = () => COPY[LANG];
  const nf = () => new Intl.NumberFormat(LANG === 'it' ? 'it-IT' : 'en-US', { useGrouping: 'always' });

  /* ---------------- beats ---------------- */
  // a/b: the stretch of the flight each step covers; at: where in the flight its copy comes in
  const BEATS = [
    { id: 'hero', a: 0, b: .1, at: 0, len: 1500 },
    { id: 'italy', a: .1, b: .16, at: .1, len: 1500 },
    { id: 'find', a: .2, b: .635, at: .24, len: 2700 },
    { id: 'plot', a: .66, b: 1, at: .64, len: 2100 },
  ];
  const PLS = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2v10M2 7h10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  const ARR = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const lines = (arr, d0 = 80, gap = 90) => arr.map((t, i) => `<span class="ln"><span class="a" data-k="ln" data-d="${d0 + i * gap}">${t}</span></span>`).join('');
  const eb = (t) => `<p class="eyebrow a" data-d="0">${t}</p>`;

  // the colour of each filter and finding is the colour of its layer on the map
  const FCOL = ['#C500FF', '#22C55E', '#2673FF', '#FFD60A', '#EA580C'], PCOL = { prod: '#C500FF', hv: '#FFD60A', mw: '#EA580C', farm: '#FFFFCF', line: '#FFD60A', flood: '#2673FF' };
  function beatHTML(id) {
    const t = T();
    switch (id) {
      case 'hero': return `<h1 class="t" id="film-title">${lines(t.hero.h, 60, 110)}</h1>
        <p class="lede a" data-d="420">${t.hero.p}</p>
        <div class="ctas a hit" data-d="560"><a class="btn" href="demo.html">${t.demo}${ARR}</a></div>`;
      case 'italy': return `<h2 class="t a" data-d="60">${t.italy.h}</h2>
        <p class="leg a" data-d="360"><i aria-hidden="true"></i><span>${t.italy.lg}</span></p>`;
      case 'find': return `<h2 class="t a" data-d="60">${t.find.h}</h2>
        <div class="card a" data-d="260"><p class="card-h"><i class="ex">${t.find.ex}</i>${t.find.ch}</p>
        <div class="left"><p>${t.find.res}<span id="areas">${t.find.res2}</span></p><b id="count">${nf().format(C.steps[4])}</b></div>
        <ul class="fl hit">${t.find.f.map((r, i) => `<li data-f="${i}"><i style="--c:${FCOL[i]}"></i><span>${r[0]}</span><b>${r[1]}</b></li>`).join('')}${t.find.more.map(m => `<li class="off" aria-hidden="true"><i></i><span>${m}</span></li>`).join('')}</ul></div>`;
      case 'plot': { let k = 0; const grp = ([h, rows]) => `<h4>${h}</h4><ul class="fl">${rows.map(r => `<li data-find="${k++}"><i style="--c:${PCOL[r[0]]}"></i><span>${r[1]}</span><b>${r[2]}</b></li>`).join('')}</ul>`;
        return `<h2 class="t a" data-d="60">${t.plot.h}</h2>
        <div class="card a" data-d="260"><div class="plot-h"><i class="ex">${t.find.ex}</i><h3>${t.plot.t}<b class="ha">${t.plot.ha}</b></h3></div>${grp(t.plot.pro)}${grp(t.plot.con)}</div>`; }
    }
  }
  const beatsEl = document.getElementById('beats'), cueEl = document.getElementById('cue'), stepsEl = document.getElementById('steps');
  const BS = BEATS.map(b => ({ ...b, act: 0, vis: 0, el: null, items: [] }));
  function buildBeats() {
    beatsEl.innerHTML = '';
    for (const b of BS) {
      const el = document.createElement('div');
      el.className = 'beat' + (b.id === 'hero' ? ' hero' : '');
      el.dataset.b = b.id;
      el.innerHTML = beatHTML(b.id);
      beatsEl.appendChild(el);
      b.el = el;
      b.items = [...el.querySelectorAll('.a')].map(n => ({ n, d: +n.dataset.d || 0, k: n.dataset.k || 'fade' }));
      b.last = -1;
    }
    fRows = [...beatsEl.querySelectorAll('[data-f]')]; pRows = [...beatsEl.querySelectorAll('[data-find]')]; countEl = document.getElementById('count'); areasEl = document.getElementById('areas'); lastN = '';
    fRows.forEach((li, i) => { // point at a filter and the map shows its layer
      li.addEventListener('pointerenter', () => { hot = i; dirty = true; }); li.addEventListener('pointerleave', () => { if (hot === i) hot = -1; dirty = true; });
    });
  }
  let fRows = [], pRows = [], countEl = null, areasEl = null, lastN = '', hot = -1;
  /* ---------------- the two clocks ----------------
     tF: step 2, five filters switched on one after the other. tP: step 3, six findings on the plot. Both start as the camera
     lands, run once, hurry if the visitor moves on and stay done on the way back. */
  const TF = [.3, 2.5, 3.5, 4.7, 5.9], TF_END = 7.4, TP = [.1, 1.1, 1.9, 2.8, 3.5, 4.4], TP_END = 5.6; let tF = 0, tP = 0;
  const HOT = [0, 0, 0, 0, 0]; let hotM = 0;
  const drop = i => TF[i] + (i ? .35 : 1.0); // when the plots a filter rejects leave the map
  const act = i => ss(TF[i], TF[i] + .5, tF), over_ = i => ss(TF[i + 1] - .1, TF[i + 1] + .6, tF); // on, and handed over to the next one
  const flt = (i, rest) => lerp(act(i) * lerp(1, rest, over_(i)) * (1 - .75 * hotM), 1, HOT[i]);
  const tagOf = i => Math.max(act(i) * (1 - ss(TF[i + 1] - .35, TF[i + 1] - .05, tF)) * (1 - hotM), HOT[i]);
  function clocks(p, dt) {
    if (RM) { tF = cur >= 2 ? TF_END : 0; tP = cur >= 3 ? TP_END : 0; } else {
      if (p >= .5 && cur >= 2) tF = Math.min(TF_END, tF + dt * (cur === 2 ? 1 : 8)); else if (p < .42) tF = 0;
      if (p >= .8 && cur === 3) tP = Math.min(TP_END, tP + dt); else if (p < .64) tP = 0;
    }
    const h = cur === 2 && !run && tF >= TF_END ? hot : -1; hotM = 0;
    for (let i = 0; i < 5; i++) { HOT[i] = RM ? +(h === i) : clamp(HOT[i] + (h === i ? 1 : -1) * dt * 5); hotM = Math.max(hotM, ss(0, 1, HOT[i])); }
    fRows.forEach((li, i) => li.classList.toggle('on', tF > TF[i]));
    pRows.forEach((li, i) => li.classList.toggle('on', tP > TP[i]));
    let n = C.start; for (let i = 0; i < 5; i++) n = lerp(n, C.steps[i], easeIO((tF - drop(i) + .1) / .8));
    const txt = nf().format(Math.round(n));
    if (txt !== lastN && countEl) { lastN = txt; countEl.textContent = txt; }
    const f = T().find, a = tF >= drop(4) + .5 ? f.res2 : f.res1; if (areasEl && areasEl.textContent !== a) areasEl.textContent = a;
  }
  // The step decides which copy is on, not the camera, so nothing flashes by on the way. Entrance plays forward once (act 0→1);
  // leaving fades the whole block (vis 1→0), and the next one waits for the old one to be gone.
  function updateBeats(p, dt) {
    const leaving = BS.some((b, i) => i !== cur && b.vis > 0);
    for (const [i, b] of BS.entries()) {
      const on = i === cur;
      if (RM) { b.act = b.vis = on ? 1 : 0; }
      // the headline never moves: it holds its place and dissolves as the camera enters the cloud
      else if (b.id === 'hero') { b.vis = Math.min(b.vis + dt / .22, 1 - ss(.016, .04, p)); b.act = Math.min(1, b.act + dt * 1000 / b.len); }
      else if (on) {
        if (b.vis > 0 || (!leaving && p >= b.at)) {
          b.vis = Math.min(1, b.vis + dt / .22);
          b.act = Math.min(1, b.act + dt * 1000 / b.len);
        }
      } else if (b.vis > 0) {
        b.vis = Math.max(0, b.vis - dt / .3);
        if (b.vis === 0) b.act = 0;
      } else b.act = 0;
      const a = b.act, v = b.vis;
      if (a === b.last && v === b.lastV) continue;
      b.last = a; b.lastV = v;
      b.el.classList.toggle('live', v > 0.001);
      b.el.setAttribute('aria-hidden', v * a > 0.5 ? 'false' : 'true');
      b.el.style.opacity = v;
      b.el.style.translate = on || b.id === 'hero' ? '0 0' : `0 ${-(1 - easeOut(v)) * 22 * KU}px`;
      const tt = a * b.len;
      for (const it of b.items) {
        const e = easeOut((tt - it.d) / (it.k === 'ln' ? 900 : 650));
        if (it.k === 'ln') it.n.style.transform = `translate3d(0,${(1 - e) * 108}%,0)`;
        else if (it.k === 'pop') { it.n.style.opacity = e; it.n.style.transform = `translate3d(0,${(1 - e) * 8 * KU}px,0) scale(${.92 + .08 * e})`; }
        else { it.n.style.opacity = e; it.n.style.transform = `translate3d(0,${(1 - e) * 16 * KU}px,0)`; }
      }
    }
    const h = BS[0]; cueEl.style.opacity = RM ? h.vis : h.vis * easeOut((h.act * h.len - 760) / 650);
  }

  /* ---------------- i18n for static parts ---------------- */
  function applyLang(l) {
    LANG = l; try { localStorage.setItem('ld-lang', l); } catch (e) { /* private mode */ }
    document.documentElement.lang = l;
    const t = T();
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    document.querySelectorAll('[data-i18n]').forEach(n => { const k = n.dataset.i18n; const v = t[k] ?? t.after[k]; if (v != null) n.textContent = v; });
    document.querySelectorAll('[data-src-lang]').forEach(n => { n.src = n.dataset.srcLang.replace('{l}', l); });
    document.querySelectorAll('[data-alt]').forEach(n => { n.alt = t.after[n.dataset.alt]; });
    const rb = document.getElementById('repBtn'); if (rb) rb.href = `assets/land-desk-report-${l}.pdf`; if (rb) rb.download = l === 'it' ? 'Land Desk, report di esempio.pdf' : 'Land Desk, example report.pdf';
    stepsEl.setAttribute('aria-label', t.nSteps);
    cueEl.firstElementChild.textContent = t.hero.cue;
    buildBeats(); framePortrait();
    for (const b of BS) b.last = -1;
    updateBeats(pS, 0); hud(); dirty = true;
  }

  /* ---------------- geo helpers ---------------- */
  const S17 = 256 * 131072;
  const mxf = lon => (lon + 180) / 360 * S17;
  const myf = lat => (1 - Math.log(Math.tan(Math.PI / 4 + lat * DEG / 2)) / Math.PI) / 2 * S17;
  const OX = mxf(G.plot.c[0]), OY = myf(G.plot.c[1]);
  const W = ll => [mxf(ll[0]) - OX, OY - myf(ll[1])];
  const LL = (X, Y) => [(X + OX) / S17 * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (OY - Y) / S17))) / DEG];
  const M_PER_U = 156543.03392 * Math.cos(G.plot.c[1] * DEG) / 131072;
  const KM = 1000 / M_PER_U;
  const rectOf = (k, x0, y0, w, h) => { const s = 2 ** (17 - k); return [x0 * s - OX, OY - y0 * s, (x0 + w) * s - OX, OY - (y0 + h) * s]; };
  const flat = pts => { const a = new Float64Array(pts.length * 2); pts.forEach((p, i) => { const w = W(p); a[2 * i] = w[0]; a[2 * i + 1] = w[1]; }); return a; };
  const circle = (c, r, n = 72) => { const a = new Float64Array(n * 2 + 2); for (let i = 0; i <= n; i++) { a[2 * i] = c[0] + r * Math.cos(i / n * 2 * Math.PI); a[2 * i + 1] = c[1] + r * Math.sin(i / n * 2 * Math.PI); } return a; };

  const TOLL = W(G.toll.ll);
  const PLOT = flat(G.plot.poly);
  const PARCELS = Object.values(G.plot.parcels).map(flat);
  const SUBPOLY = flat(G.sub.poly);
  const SUBC = W(G.subs.find(s => s.n === 'Montale').c);
  const MW = G.mw.map(m => { const a = flat(m.p); const d = new Float32Array(m.p.length); for (let i = 0; i < m.p.length; i++) d[i] = Math.hypot(a[2 * i], a[2 * i + 1]) / KM; return { a, d, A1: /^A1/.test(m.r) }; });
  const MWN = G.mwNear.map(m => ({ a: flat(m.p), A1: /^A1/.test(m.r) }));
  const POWER = G.power.map(l => ({ a: flat(l.p), kv: l.kv }));
  const HV = G.subs.map(s => ({ c: W(s.c), kv: s.kv, n: s.n })).filter(s => Math.hypot(s.c[0] - TOLL[0], s.c[1] - TOLL[1]) < 9 * KM);
  const HVRINGS = HV.map(s => circle(s.c, 2 * KM, 64));
  const withD = a => { const d = new Float32Array(a.length / 2); for (let i = 0; i < d.length; i++) d[i] = Math.hypot(a[2 * i], a[2 * i + 1]) / KM; return { a, d }; };
  const HVL = G.hv.map(l => ({ ...withD(flat(l.p)), kv: l.kv }));
  const RAIL = G.rail.map(l => withD(flat(l.p)));
  const N2K = G.n2k.map(f => ({ id: f.id, r: f.r.map(flat) }));
  const TAG = { prod: W([9.7565, 45.0385]), farm: W([9.7440, 45.0140]), n2k: W([9.7405, 45.0655]), fl: W([9.7690, 45.0640]), hv: W([9.7560, 45.0050]) };
  const SITES = C.sites.map(s => ({ ha: s.ha, w: W(s.c) }));
  const LINE = flat([[9.751893, 45.015117], [9.751349, 45.015536], [9.750602, 45.016107]]); // the stretch of the 132 kV line over the plot
  const NEAR = { prod: W([9.74820, 45.02020]), p2: W([9.7600, 45.0205]) };
  const RING = circle(TOLL, 5 * KM, 120);
  const CITIES = G.cities.map(c => ({ n: c.n, w: W(c.c) }));
  const PLOT_TOP = (() => { let x = 0, y = 0, n = PLOT.length / 2 - 1; for (let i = 0; i < n; i++) { x += PLOT[2 * i]; y += PLOT[2 * i + 1]; } return [x / n, y / n]; })();
  const PLOT_HA = (() => { let e = 0; for (let i = 2; i < PLOT.length; i += 2) if (PLOT[i] > PLOT[e]) e = i; return [(PLOT_TOP[0] + PLOT[e]) / 2, (PLOT_TOP[1] + PLOT[e + 1]) / 2]; })();
  // Italy at a glance: hexagons of about 8 km (0 steep, 1 too far from an exit, 2 too far from the grid, 3 to 5 the areas left), and the 220 and 380 kV lines
  const ITA = (() => {
    const g = G.it, rows = [], edge = [], U = 256; let n = 0;
    for (const [r, c0, s] of g.rows) {
      const y = -r * g.rh * U, off = r & 1 ? .5 : 0, xs = [], cs = [], rs = [];
      for (let i = 0; i < s.length; i++) if (s[i] !== '.') { xs.push((c0 + i + off) * g.s * U); cs.push(+s[i]); rs.push((n * 7919 % 997) / 997); n++; }
      rows.push({ y, xs, cs, rs }); edge.push([xs[0], y], [xs[xs.length - 1], y]);
    }
    const lines = l => l.map(o => { const a = new Float64Array(o.length), d = new Float32Array(o.length / 2); let x = 0, y = 0; for (let i = 0; i < o.length; i += 2) { x += o[i]; y += o[i + 1]; a[i] = x * U / 2; a[i + 1] = -y * U / 2; d[i / 2] = Math.hypot(a[i], a[i + 1]) / KM; } return { a, d }; }), hv = lines(g.hv), mw = lines(g.mw);
    const top = rows[0].y, bot = rows[rows.length - 1].y;
    return { rows, edge, hv, mw, R: g.s * U / Math.sqrt(3), top, bot };
  })();
  const PHONE_PINS = ['Piacenza', 'Roma', 'Napoli'], DESK_SKIP = ['Parma', 'Verona', 'Genova'];
  let NAVY = 96;
  let plotLen = 0; for (let i = 2; i < PLOT.length; i += 2) plotLen += Math.hypot(PLOT[i] - PLOT[i - 2], PLOT[i + 1] - PLOT[i - 1]);

  /* ---------------- camera path ---------------- */
  // One straight flight. The place being flown to keeps the same spot on screen from the clouds to the plot, the camera
  // never turns, and the zoom keeps an even speed. Keys: place in the flight, zoom, tilt from straight down.
  const KEYS = [
    [0.0000, 5.050, 38.00], [0.0036, 5.050, 38.00], [0.0102, 5.050, 38.00], [0.0204, 5.051, 38.00], [0.0325, 5.064, 38.00], [0.0457, 5.108, 38.00],
    [0.0593, 5.188, 38.00], [0.0725, 5.299, 38.00], [0.0846, 5.422, 38.00], [0.0949, 5.542, 38.00], [0.1035, 5.652, 38.00], [0.1111, 5.747, 38.00],
    [0.1185, 5.823, 38.00], [0.1254, 5.881, 38.00], [0.1310, 5.919, 38.00], [0.1348, 5.940, 38.00], [0.1374, 5.949, 38.00], [0.1400, 5.950, 38.00],
    [0.1434, 5.952, 38.00], [0.1468, 5.964, 38.00], [0.1506, 5.996, 38.00], [0.1549, 6.054, 38.00], [0.1593, 6.143, 38.00], [0.1641, 6.266, 38.00],
    [0.1695, 6.424, 38.00], [0.1760, 6.616, 38.00], [0.1835, 6.838, 38.00], [0.1921, 7.087, 38.00], [0.2022, 7.356, 38.00], [0.2142, 7.635, 38.00],
    [0.2281, 7.915, 38.00], [0.2440, 8.196, 38.00], [0.2627, 8.477, 38.00], [0.2831, 8.758, 38.00], [0.3021, 9.038, 38.00], [0.3199, 9.319, 38.00],
    [0.3367, 9.600, 38.00], [0.3522, 9.881, 38.00], [0.3665, 10.162, 38.00], [0.3800, 10.442, 38.00], [0.3927, 10.723, 38.00], [0.4049, 11.004, 38.00],
    [0.4171, 11.285, 38.00], [0.4292, 11.565, 38.00], [0.4415, 11.839, 38.00], [0.4544, 12.100, 38.00], [0.4679, 12.341, 38.00], [0.4818, 12.556, 38.00],
    [0.4960, 12.743, 38.00], [0.5107, 12.899, 38.00], [0.5258, 13.024, 38.00], [0.5406, 13.118, 38.00], [0.5545, 13.183, 38.00], [0.5673, 13.223, 38.00],
    [0.5796, 13.243, 38.00], [0.5918, 13.250, 38.00], [0.6000, 13.250, 38.00], [0.6043, 13.254, 38.01], [0.6095, 13.280, 38.09], [0.6181, 13.344, 38.27],
    [0.6290, 13.454, 38.59], [0.6414, 13.611, 39.05], [0.6550, 13.809, 39.63], [0.6700, 14.036, 40.29], [0.6864, 14.271, 40.97], [0.7035, 14.507, 41.66],
    [0.7208, 14.743, 42.34], [0.7388, 14.978, 43.03], [0.7572, 15.208, 43.70], [0.7750, 15.420, 44.31], [0.7928, 15.603, 44.85], [0.8102, 15.752, 45.28],
    [0.8250, 15.864, 45.60], [0.8360, 15.939, 45.82], [0.8445, 15.981, 45.94], [0.8520, 15.997, 45.99], [0.8600, 16.000, 46.00], [1.0000, 16.020, 46.00],
  ];
  function mono(xs, ys) { // monotone cubic Hermite (Fritsch–Carlson)
    const n = xs.length, d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
      if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return x => {
      if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }
  const KX = KEYS.map(k => k[0]);
  const KF = [1, 2].map(j => mono(KX, KEYS.map(k => k[j])));
  const FOC = 3; // 1 / tan(fov/2), fov 36.87°

  const ZR = [5.05, 5.95, 13.25, 16.0]; // zoom at the hero and at the three steps
  const AIM = [.635, .56]; // where the subject sits on screen, right of the copy
  const aimX = (vw, vh) => vw / vh < .85 ? .5 : vw < 1100 ? .5 + (AIM[0] - .5) * 1.2 : AIM[0];
  const aimY = (p, vw, vh) => vw / vh < .85 ? (PF ? PF.fy(p) : .37) : AIM[1];
  function camera(p, vw, vh) {
    let [Z, pitch] = KF.map(f => f(p));
    const Zr = Z, fx = aimX(vw, vh), fy = aimY(p, vw, vh);
    const sc = clamp(0.5 * Math.log2(vw * vh / (1440 * 900)), -1.6, 0.6);
    let tg = [0, 0];
    const ph = vw / vh < .85 && PF, [z0, zi, z1, z2] = ZR, zb = z2 + sc, up = z => 2 ** (17 - z);
    if (IF && Zr < z1) {
      // The camera falls towards the middle of Italy and stops with the whole country in view. From there the place it flies
      // to moves in a straight line from its spot on the map of Italy to its spot at the next step, in time with the zoom.
      const u = clamp((Zr - zi) / (z1 - zi)), end = ph ? PF.zfit : z1 + sc, sub = ph ? TOLL : [0, 0];
      Z = Zr < zi ? IF.Z - (zi - Zr) : lerp(IF.Z, end, u);
      const g = unproject(mk([0, 0], (vh / 2) * up(Z) * FOC, pitch * DEG, vw, vh, fx, fy), lerp(IF.S[0], fx * vw, u), lerp(IF.S[1], fy * vh, u));
      tg = Zr < zi ? IF.T : [sub[0] - g[0], sub[1] - g[1]];
    } else if (ph) {
      Z = lerp(PF.zfit, zb, (Zr - z1) / (z2 - z1));
      const w = clamp((up(Z) - up(zb)) / (up(PF.zfit) - up(zb)));
      tg = [TOLL[0] * w, TOLL[1] * w];
    } else Z += sc;
    const s = 2 ** (17 - Z), D = (vh / 2) * s * FOC, th = pitch * DEG;
    const cam = mk(tg, D, th, vw, vh, fx, fy);
    cam.Z = Z; cam.Zr = Zr; cam.s = s; cam.pitch = pitch; cam.bearing = 0;
    return cam;
  }
  // Italy's frame: the zoom and the centre that show the whole country in the part of the window the copy leaves free
  let IF = null;
  function frameItaly() {
    IF = null; if (!BS[1].el) return;
    const ph = vw / vh < .85, fx = aimX(vw, vh), fy = aimY(0, vw, vh), th = KF[1](0) * DEG, el = BS[1].el, sub = ph ? TOLL : [0, 0];
    const x0 = ph ? 16 : (el.offsetLeft + el.offsetWidth) / KU + 24, x1 = vw - (ph ? 16 : 30), y0 = NAVY + (ph ? 0 : 6), y1 = ph ? el.offsetTop / KU - 16 : vh - 34;
    let Z = 6, tg = W([12.4, 42]);
    for (let i = 0; i < 12; i++) {
      const cam = mk(tg, (vh / 2) * 2 ** (17 - Z) * FOC, th, vw, vh, fx, fy); let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
      for (const e of ITA.edge) { const q = proj(cam, e[0], e[1]); if (!q) continue; a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }
      const k = Math.min(ph ? (x1 - x0) / (b - a) : Math.min((fx * vw - x0) / (fx * vw - a), (x1 - fx * vw) / (b - fx * vw)), (y1 - y0) / (d - c));
      const g = unproject(cam, (a + b) / 2, (c + d) / 2), h = unproject(cam, (x0 + x1) / 2, (y0 + y1) / 2);
      tg = [ph ? tg[0] + g[0] - h[0] : 0, tg[1] + g[1] - h[1]]; Z += clamp(Math.log2(k), -1, 1);
    }
    IF = { Z, T: tg, S: proj(mk(tg, (vh / 2) * 2 ** (17 - Z) * FOC, th, vw, vh, fx, fy), sub[0], sub[1]) };
  }
  let PF = null, scrimC = '', ringAt = -1;
  function framePortrait() {
    PF = null; frameSteps(); frameItaly(); dirty = true;
  }
  function frameSteps() {
    if (!(vw / vh < 0.85) || !BS[1].el) return;
    const xs = [0, .075], ys = [.39, .39], cs = [.5, .5]; let free = vh * .4, fy = .37;
    for (const b of BS) {
      if (b.id === 'hero') continue;
      const top = b.el.offsetTop / KU, f = clamp((NAVY + top) / 2 / vh, .19, .46);
      if (b.id === 'find') { free = top - NAVY; fy = f; }
      xs.push(b.a + .012, Math.min(b.b, 1) - .008); ys.push(f, f); cs.push(top / vh, top / vh);
    }
    const r = Math.max(90, Math.min(.42 * vw, free / 2 / .86 - 14));
    PF = { fy: () => fy, ct: mono(xs, cs), zfit: 17 - Math.log2(5 * KM / r) };
  }
  function mk(Tg, D, th, vw, vh, fx, fy) { // the view axis goes through the screen at fx, fy: Tg is drawn there
    const b = 0;
    const sb = Math.sin(b), cb = Math.cos(b), st = Math.sin(th), ct = Math.cos(th);
    const f = [sb, cb];
    const e = [Tg[0] - f[0] * D * st, Tg[1] - f[1] * D * st, D * ct];
    const r = [cb, -sb, 0];
    const k = [-f[0] * st, -f[1] * st, ct];
    const u = [k[1] * r[2] - k[2] * r[1], k[2] * r[0] - k[0] * r[2], k[0] * r[1] - k[1] * r[0]];
    const near = D * 0.05, far = D * 60, asp = vw / vh;
    const V = [r[0], u[0], k[0], 0, r[1], u[1], k[1], 0, r[2], u[2], k[2], 0,
      -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]), -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), -(k[0] * e[0] + k[1] * e[1] + k[2] * e[2]), 1];
    const P = [FOC / asp, 0, 0, 0, 0, FOC, 0, 0, 1 - 2 * fx, 2 * fy - 1, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    const VP = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let v = 0; for (let q = 0; q < 4; q++) v += P[q * 4 + j] * V[i * 4 + q]; VP[i * 4 + j] = v; }
    return { T: Tg, D, e, r, u, k, f, vw, vh, cx: fx * vw, cy: fy * vh, VP, near };
  }
  function unproject(c, sx, sy) {
    const xn = (sx - c.cx) / (FOC * c.vh / 2), yn = -(sy - c.cy) / (FOC * c.vh / 2);
    const d = [c.r[0] * xn + c.u[0] * yn - c.k[0], c.r[1] * xn + c.u[1] * yn - c.k[1], c.r[2] * xn + c.u[2] * yn - c.k[2]];
    const t = d[2] < -1e-6 ? -c.e[2] / d[2] : 1e9;
    return [c.e[0] + t * d[0], c.e[1] + t * d[1]];
  }
  function proj(c, X, Y, H = 0) {
    const dx = X - c.e[0], dy = Y - c.e[1], dz = H - c.e[2];
    const z = c.k[0] * dx + c.k[1] * dy + c.k[2] * dz;
    if (z > -c.near) return null;
    const x = c.r[0] * dx + c.r[1] * dy + c.r[2] * dz, y = c.u[0] * dx + c.u[1] * dy + c.u[2] * dz;
    const sc = FOC * c.vh / 2 / -z;
    return [c.cx + x * sc, c.cy - y * sc, -z];
  }

  /* ---------------- layer schedule (scroll-linked) ---------------- */
  function layers(p) {
    const at2 = ss(.45, .49, p) * (1 - ss(.615, .69, p)), at3 = ss(.72, .80, p), end3 = ss(TP[5] + .5, TP_END, tP);
    const open3 = ss(TP[0], TP[0] + 1.3, tP), fl3 = ss(TP[5], TP[5] + .6, tP);
    return {
      at2, at3,
      mw: ss(1.5, 1.7, tI) * (1 - .85 * ss(.64, .72, p)),
      mwR: ss(1.5, 3.1, tI) * 1350,
      cells: 1 - ss(.19, .29, p),
      hvIt: ss(2.9, 3.1, tI) * (1 - ss(.32, .36, p)),
      n2k: at2 * flt(1, .6),
      flood: p < .72 ? at2 * flt(2, .5) : at3 * fl3 * lerp(1, .55, end3),
      hv: at2 * flt(3, .5), hvOn: Math.max(ss(TF[3], TF[3] + .9, tF), HOT[3]),
      prg: p < .72 ? at2 * flt(0, .12) : at3 * lerp(1, .5, ss(TP[1] - .1, TP[1] + .7, tP)) * lerp(1, .8, end3),
      prgR: p < .72 ? Math.max(ss(TF[0], TF[0] + 1.3, tF), ss(0, 1, HOT[0])) * 11 : open3 * 4.6,
      clip: p < .72 ? 5 : 1e4,
      grid: ss(.63, .70, p),
      lines: ss(.435, .458, p) * (1 - .45 * ss(.50, .56, p)) * (1 - .7 * ss(.72, .80, p)),
      scan: ss(drop(0) - .1, drop(0) + 1.1, tF),
      stage: 1 + [1, 2, 3, 4].reduce((s, i) => s + ss(drop(i), drop(i) + .5, tF), 0),
      ring: ss(.45, .49, p) * (1 - ss(.65, .71, p)),
      match: (p < .5 ? 0 : 1) * (1 - .9 * ss(.645, .71, p)) * (1 - .7 * (hotM - ss(0, 1, HOT[4]))),
      ha: at2 * ss(drop(4) + .6, drop(4) + 1, tF) * (1 - hotM + ss(0, 1, HOT[4])),
      outline: ss(.645, .705, p),
      extrude: ss(.70, .785, p),
      power: ss(.71, .785, p),
      subCall: at3 * ss(TP[1], TP[1] + .5, tP),
      tollArc: at3 * ss(TP[2], TP[2] + .7, tP),
      line: at3 * ss(TP[4], TP[4] + .7, tP),
      cities: ss(.085, .12, p) * (1 - ss(.2, .27, p)),
      day: ss(.02, .09, p),
    };
  }

  /* ---------------- WebGL ---------------- */
  const cv = document.getElementById('gl');
  const fxc = document.getElementById('fx');
  const ctx = fxc.getContext('2d');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: CAPTURE, powerPreference: 'high-performance' });
  const stage = document.getElementById('stage');
  if (!gl) {
    const fb = document.createElement('div'); fb.className = 'fallback'; fb.style.backgroundImage = 'url(assets/d15.webp)';
    stage.insertBefore(fb, cv);
  }
  const VS = `#version 300 es
  layout(location=0) in vec2 aP;
  uniform vec4 uRect; uniform mat4 uVP;
  out vec2 vUV; out vec2 vW;
  void main(){ vec2 w = vec2(mix(uRect.x,uRect.z,aP.x), mix(uRect.y,uRect.w,aP.y)); vUV=aP; vW=w; gl_Position = uVP*vec4(w,0.,1.); }`;
  const FS_GROUND = `#version 300 es
  precision highp float;
  in vec2 vUV; in vec2 vW; out vec4 o;
  uniform sampler2D uDay; uniform float uBase, uFeather; uniform vec2 uSize; uniform vec3 uEye;
  uniform vec4 uFog; uniform float uFogD;
  void main(){
    vec2 t = vUV*uSize; vec2 dx = dFdx(t), dy = dFdy(t);
    float lod = log2(sqrt(max(length(dx)*length(dy), 1e-10)));
    float a = uBase > .5 ? 1. : 1. - smoothstep(.45, 1.35, lod);
    vec2 e = min(vUV, 1.-vUV)*uSize;
    if (uBase < .5) a *= smoothstep(0., uFeather, min(e.x,e.y));
    if (a < .004) discard;
    vec3 c = texture(uDay, vUV).rgb;
    float d = distance(vec3(vW,0.), uEye);
    float f = 1. - exp(-max(d-uFogD,0.)/(uFogD*2.4));
    c = mix(c, uFog.rgb, f*uFog.a);
    o = vec4(c, a);
  }`;
  const FS_OVER = `#version 300 es
  precision highp float;
  in vec2 vUV; in vec2 vW; out vec4 o;
  uniform sampler2D uF9, uF12, uA, uP, uQ; uniform vec4 uR9, uR12, uRA, uRP, uRQ; uniform vec2 uS9, uS12, uSA, uSP, uSQ, uPrgC;
  uniform float uClip, uDim, uStage, uHasQ, uFlood, uLines, uMatch, uPrg, uPrgR, uLineR, uScanR, uScanGlow, uPxU, uHasA, uHas12; uniform vec2 uToll;
  vec2 uvOf(vec4 r){ return vec2((vW.x-r.x)/(r.z-r.x), (vW.y-r.y)/(r.w-r.y)); }
  float inb(vec2 uv, vec2 sz, float f){ vec2 e = min(uv,1.-uv)*sz; return (uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) ? 0. : smoothstep(0.,f,min(e.x,e.y)); }
  float lodOf(vec2 uv, vec2 sz){ vec2 t = uv*sz; return log2(sqrt(max(length(dFdx(t))*length(dFdy(t)),1e-10))); }
  void over(inout vec3 c, inout float a, vec3 lc, float la){ c = lc*la + c*(1.-la); a = la + a*(1.-la); }
  void main(){
    vec2 u9 = uvOf(uR9), u12 = uvOf(uR12), ua = uvOf(uRA);
    float f = texture(uF9, u9).b*inb(u9,uS9,24.);
    float w12 = uHas12*inb(u12,uS12,90.)*(1.-smoothstep(1.6,3.,lodOf(u12,uS12)));
    f = mix(f, texture(uF12,u12).b, w12);
    float lodA = lodOf(ua,uSA);
    float wa = uHasA*inb(ua,uSA,160.);
    vec4 A = texture(uA, ua);
    float waF = wa*(1.-smoothstep(2.4,3.8,lodA));
    f = mix(f, A.b, waF);
    vec3 col = vec3(0.); float al = 0.;
    float dT = distance(vW, uToll), inA = 1. - smoothstep(uClip, uClip + uPxU, dT);
    over(col, al, vec3(.02,.09,.12), uDim*(1.-inA));
    float hz = smoothstep(.55,.8,f), p1 = smoothstep(.12,.3,f)*(1.-hz);
    float hs = (vW.x + vW.y)/(uPxU*10.);
    float hatch = smoothstep(.72,.9,abs(fract(hs)-.5)*2.);
    over(col, al, vec3(.15,.45,1.), uFlood*inA*(hz*(.34+.32*hatch) + p1*.10));
    // zoning plan: opens from the centre of the comune
    vec2 up = uvOf(uRP); vec4 Pz = texture(uP, up); Pz.a *= inb(up,uSP,4.);
    vec2 uq = uvOf(uRQ); vec4 Pq = texture(uQ, uq); Pz = mix(Pz, Pq, uHasQ*inb(uq,uSQ,40.));
    float dP = distance(vW, uPrgC), pin = 1. - smoothstep(uPrgR*.93, uPrgR, dP);
    float chroma = max(max(Pz.r,Pz.g),Pz.b) - min(min(Pz.r,Pz.g),Pz.b);
    float pa = Pz.a*uPrg*pin*inA;
    over(col, al, Pz.rgb, pa*mix(.62,.80,smoothstep(.2,.6,chroma)));
    over(col, al, vec3(1.), exp(-pow((dP-uPrgR)/(uPxU*9.), 2.))*uPrg*Pz.a*.8*inA);
    float inside = 1. - smoothstep(uScanR-260., uScanR, dT);
    float boost = mix(1.,4.,clamp(lodA/2.5,0.,1.));
    float la = clamp(A.r*boost,0.,1.)*wa*(1.-smoothstep(uLineR-260.,uLineR,dT))*uLines*(1.-smoothstep(3.2,4.6,lodA));
    float strong = clamp(A.g*5. + 1. - uStage, 0., 1.)*step(.02, A.g);
    over(col, al, vec3(.918,.345,.047), uMatch*wa*inside*strong*.74);
    over(col, al, mix(mix(vec3(1.), vec3(.05,.05,.06), pa), vec3(1.,.86,.72), strong*uMatch*inside), la*(.36 + .42*strong*uMatch));
    float front = exp(-pow((dT-uScanR)/(uPxU*7.), 2.))*uScanGlow*inb(ua,uSA,40.);
    over(col, al, vec3(1.,.52,.2), front*.8);
    o = vec4(col, al);
  }`;
  const VS_POST = `#version 300 es
  layout(location=0) in vec2 aP; void main(){ gl_Position = vec4(aP*2.-1., 0., 1.); }`;
  const FS_POST = `#version 300 es
  precision highp float; out vec4 o;
  uniform sampler2D uScene; uniform vec2 uRes; uniform float uTime, uGrain, uGam, uExpo, uCon, uSat, uVig;
  float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  void main(){
    vec2 uv = gl_FragCoord.xy/uRes;
    vec3 c = texture(uScene, uv).rgb;
    c = pow(max(c, 0.), vec3(uGam))*uExpo;
    c = mix(c, c*c*(3.-2.*c), uCon); // film curve: deep shadows, soft highlights
    float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, uSat);
    c += (l-.42)*vec3(.035,.008,-.030);
    vec2 v = (uv-.5)*vec2(1.06,1.); c *= 1. - uVig*smoothstep(.30,.82,length(v));
    c += (hash(gl_FragCoord.xy + fract(uTime*7.)*91.)-.5)*uGrain;
    o = vec4(clamp(c,0.,1.), 1.);
  }`;
  let progG, progO, progP, quad, U = {}, aniso = null;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function prog(vs, fs, names) {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; names.split(' ').forEach(n => u[n] = gl.getUniformLocation(p, n)); return { p, u };
  }
  if (gl) {
    progG = prog(VS, FS_GROUND, 'uRect uVP uDay uBase uFeather uSize uEye uFog uFogD');
    progO = prog(VS, FS_OVER, 'uClip uDim uStage uHasQ uQ uRQ uSQ uRect uVP uF9 uF12 uA uR9 uR12 uRA uS9 uS12 uSA uFlood uLines uMatch uScanR uScanGlow uPxU uHasA uHas12 uToll uP uRP uSP uPrg uPrgR uPrgC uLineR');
    progP = prog(VS_POST, FS_POST, 'uScene uRes uTime uGrain uGam uExpo uCon uSat uVig');
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  }

  /* textures */
  const LV = G.levels.filter(l => l.kind === 'day').map(l => ({ ...l, rect: rectOf(l.k, l.x0, l.y0, l.w, l.h), tex: null }));
  const FL = {}; G.flood.forEach(l => FL[l.k] = { ...l, rect: rectOf(l.k, l.x0, l.y0, l.w, l.h), tex: null });
  const AR = { ...G.area, rect: rectOf(G.area.z, G.area.x0, G.area.y0, G.area.w, G.area.h), tex: null };
  const ZQ = { ...G.prg2, rect: rectOf(G.prg2.z, G.prg2.x0, G.prg2.y0, G.prg2.w, G.prg2.h), tex: null };
  const ZN = { ...G.prg, rect: rectOf(G.prg.z, G.prg.x0, G.prg.y0, G.prg.w, G.prg.h), tex: null };
  const queue = [];
  const push = (obj, src) => queue.push({ obj, src });
  [5, 6, 7, 8].forEach(k => push(LV.find(l => l.k === k), `d${k}.webp`));
  push(FL[9], FL[9].src);
  [9, 10, 11, 12].forEach(k => push(LV.find(l => l.k === k), `d${k}.webp`));
  push(FL[12], FL[12].src);
  push(ZN, ZN.src);
  push(LV.find(l => l.k === 13), 'd13.webp');
  push(AR, AR.src);
  push(ZQ, ZQ.src);
  [14, 15, 16, 17].forEach(k => push(LV.find(l => l.k === k), `d${k}.webp`));
  let loaded = 0; const total = queue.length;
  let readyRes; const ready = new Promise(r => readyRes = r);
  async function loadOne(it) {
    const res = await fetch('assets/' + it.src);
    const blob = await res.blob();
    let img;
    try { img = await createImageBitmap(blob, { premultiplyAlpha: it.obj.pm ? 'premultiply' : 'none', colorSpaceConversion: 'none' }); }
    catch (e) { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(blob); }); }
    if (gl) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!it.obj.pm);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      it.obj.tex = t;
    }
    if (img.close) img.close();
  }
  const ldEl = document.getElementById('loader');
  function step() {
    loaded++; dirty = true;
    document.getElementById('ldBar').style.transform = `scaleX(${loaded / total})`;
    if (loaded === total) { ldEl.classList.add('done'); readyRes(); }
  }
  (async () => {
    let i = 0; const N = 4;
    await Promise.all(Array.from({ length: N }, async () => { while (i < queue.length) { const it = queue[i++]; try { await loadOne(it); } catch (e) { console.warn('asset', it.src, e); } step(); } }));
  })();
  let blank = null;
  if (gl) { blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); }

  /* framebuffer */
  let fbo = null, fboTex = null, fbW = 0, fbH = 0;
  function ensureFBO(w, h) {
    if (fbo && fbW === w && fbH === h) return;
    if (fbo) { gl.deleteFramebuffer(fbo); gl.deleteTexture(fboTex); }
    fboTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    fbW = w; fbH = h;
  }

  /* ---------------- render ---------------- */
  let vw = 0, vh = 0, dpr = 1, KU = 1, PORTRAIT = false;
  function resize() {
    KU = parseFloat(getComputedStyle(stage).fontSize) / 16 || 1; vw = stage.clientWidth / KU; vh = stage.clientHeight / KU; // the film is laid out for a laptop; KU makes it larger on a large display
    PORTRAIT = vw / vh < 0.85; NAVY = vw < 820 ? 82 : 96;
    dpr = Math.min(Math.min(window.devicePixelRatio || 1, vw < 820 ? 1.75 : 2) * KU, Math.max(2, Math.sqrt(9e6 / (vw * vh))));
    for (const c of [cv, fxc]) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); }
    framePortrait();
    dirty = true;
  }
  const bindTex = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t || blank); };

  function renderGL(cam, L, p, time) {
    const W2 = cv.width, H2 = cv.height;
    ensureFBO(W2, H2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, W2, H2);
    gl.clearColor(.16, .27, .33, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(progG.p);
    const u = progG.u;
    gl.uniformMatrix4fv(u.uVP, false, cam.VP);
    gl.uniform3f(u.uEye, cam.e[0], cam.e[1], cam.e[2]);
    const fogA = ss(12, 55, cam.pitch) * .5;
    gl.uniform4f(u.uFog, .62, .72, .78, fogA); gl.uniform1f(u.uFogD, cam.D);
    gl.uniform1i(u.uDay, 0);
    const kmin = Math.max(5, Math.floor(cam.Z) - 4), kmax = Math.min(17, Math.ceil(cam.Z + 1.6));
    let base = true;
    for (const l of LV) {
      if (l.k < kmin || l.k > kmax || !l.tex) continue;
      bindTex(0, l.tex);
      gl.uniform1f(u.uBase, base ? 1 : 0); base = false;
      gl.uniform1f(u.uFeather, 140);
      gl.uniform2f(u.uSize, l.w, l.h);
      gl.uniform4f(u.uRect, l.rect[0], l.rect[1], l.rect[2], l.rect[3]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // overlays (flood, cadastre, matches)
    if ((L.at2 > 0.002 || L.flood > 0.002 || L.prg * L.prgR > 0.002 || L.lines > 0.002 || L.match > 0.002) && FL[9].tex) {
      gl.useProgram(progO.p); const o = progO.u;
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniformMatrix4fv(o.uVP, false, cam.VP);
      bindTex(0, FL[9].tex); bindTex(1, FL[12].tex); bindTex(2, AR.tex); bindTex(3, ZN.tex); bindTex(4, ZQ.tex);
      gl.uniform1i(o.uQ, 4); gl.uniform4f(o.uRQ, ...ZQ.rect); gl.uniform2f(o.uSQ, ZQ.w, ZQ.h); gl.uniform1f(o.uHasQ, ZQ.tex ? 1 : 0);
      gl.uniform1f(o.uClip, L.clip * KM); gl.uniform1f(o.uDim, .26 * L.at2); gl.uniform1f(o.uStage, L.stage);
      gl.uniform1i(o.uF9, 0); gl.uniform1i(o.uF12, 1); gl.uniform1i(o.uA, 2); gl.uniform1i(o.uP, 3);
      gl.uniform4f(o.uRP, ...ZN.rect); gl.uniform2f(o.uSP, ZN.w, ZN.h); gl.uniform2f(o.uPrgC, p < .72 ? TOLL[0] : PLOT_TOP[0], p < .72 ? TOLL[1] : PLOT_TOP[1]);
      gl.uniform1f(o.uPrg, ZN.tex && L.prgR > .001 ? L.prg : 0); gl.uniform1f(o.uPrgR, L.prgR * KM); gl.uniform1f(o.uLineR, ss(.434, .47, p) * 5.25 * KM);
      gl.uniform1f(o.uHasA, AR.tex ? 1 : 0); gl.uniform1f(o.uHas12, FL[12].tex ? 1 : 0);
      const r9 = FL[9].rect, r12 = FL[12].rect, ra = AR.rect;
      gl.uniform4f(o.uR9, ...r9); gl.uniform4f(o.uR12, ...r12); gl.uniform4f(o.uRA, ...ra);
      gl.uniform2f(o.uS9, FL[9].w, FL[9].h); gl.uniform2f(o.uS12, FL[12].w, FL[12].h); gl.uniform2f(o.uSA, AR.w, AR.h);
      gl.uniform1f(o.uFlood, L.flood); gl.uniform1f(o.uLines, L.lines); gl.uniform1f(o.uMatch, L.match);
      gl.uniform1f(o.uScanR, L.scan * 5.25 * KM); gl.uniform1f(o.uScanGlow, Math.sin(Math.PI * clamp(L.scan)) * 1.0);
      gl.uniform1f(o.uPxU, cam.s); gl.uniform2f(o.uToll, TOLL[0], TOLL[1]);
      gl.uniform4f(o.uRect, r9[0], r9[1], r9[2], r9[3]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.BLEND);
    // post
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W2, H2);
    gl.useProgram(progP.p); const q = progP.u;
    bindTex(0, fboTex); gl.uniform1i(q.uScene, 0);
    gl.uniform2f(q.uRes, W2, H2); gl.uniform1f(q.uTime, time);
    gl.uniform1f(q.uGrain, RM ? .012 : .022); gl.uniform1f(q.uGam, .80 - .11 * ss(6.8, 8.8, cam.Zr) + .05 * ss(14, 15.5, cam.Zr));
    gl.uniform1f(q.uExpo, 1.02); gl.uniform1f(q.uCon, .34); gl.uniform1f(q.uSat, 1.10); gl.uniform1f(q.uVig, .24);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------------- the search over Italy ---------------- */
  // tI runs once, from the moment the country is in view: all cells, then flat land, then near an exit, then near the grid
  const TI = [.75, 1.6, 3.0], TI_END = 4.6; let tI = 0;
  function drawItaly(cam, L) {
    if (L.cells > .01 && tI > 0) {
      const e = cam.e, k = cam.k, u = cam.u, foc = FOC * cam.vh / 2, sweep = ITA.top + (ITA.bot - ITA.top) * ss(0, .9, tI) * 1.06;
      const bins = [[], [], [], []]; // white, and three strengths of orange
      for (const r of ITA.rows) {
        if (r.y < sweep) continue;
        const dy = r.y - e[1], z = k[1] * dy - k[2] * e[2]; if (z > -cam.near) continue;
        const sc = foc / -z, y = cam.cy - (u[1] * dy - u[2] * e[2]) * sc, R = ITA.R * sc * .9, sq = Math.min(1, Math.abs(u[1]) + .06); if (y < -R || y > vh + R) continue;
        for (let i = 0; i < r.xs.length; i++) {
          const x = cam.cx + (r.xs[i] - e[0]) * sc; if (x < -R || x > vw + R) continue;
          const c = r.cs[i], j = r.rs[i] * .55; let f = 1, b = 0;
          if (c < 3) f = 1 - ss(0, .45, tI - TI[c] - j); else if (tI > TI[2] + .35 + j) { b = c - 2; f = 1 + .35 * Math.sin(Math.PI * clamp((tI - TI[2] - .35 - j) / .4)); }
          if (f > .02) bins[b].push(x, y, R * f, sq);
        }
      }
      const cells = (b, c) => {
        const a = bins[b]; if (!a.length) return;
        ctx.globalAlpha = L.cells; ctx.fillStyle = c; ctx.beginPath();
        for (let i = 0; i < a.length; i += 4) {
          const x = a[i], y = a[i + 1], h = a[i + 2], v = h * a[i + 3], w = h * .866;
          ctx.moveTo(x, y - v); ctx.lineTo(x + w, y - v / 2); ctx.lineTo(x + w, y + v / 2); ctx.lineTo(x, y + v); ctx.lineTo(x - w, y + v / 2); ctx.lineTo(x - w, y - v / 2); ctx.closePath();
        }
        ctx.fill(); ctx.globalAlpha = 1;
      };
      cells(0, 'rgba(255,255,255,.5)'); italyLines(cam, L); cells(1, 'rgba(234,88,12,.78)'); cells(2, 'rgba(234,88,12,.9)'); cells(3, '#EA580C');
    } else italyLines(cam, L);
  }
  function italyLines(cam, L) {
    const near = ss(6.6, 9, cam.Z), thin = PORTRAIT ? .6 : 1, calm = lerp(1, .55, ss(3.6, 4.5, tI) * (1 - near)); // the lines step back once the result is there
    if (L.mw > .01 && near < .99) { // the regional motorways take over as the camera comes closer
      ctx.globalAlpha = L.mw * (1 - near) * calm; ctx.strokeStyle = '#fff'; ctx.lineWidth = lerp(1.5 * thin, 3.4, near);
      for (const l of ITA.mw) { pathWorld(cam, l.a, 0, L.mwR, l.d); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    if (L.hvIt > .01) {
      const R = 1350 * ss(2.9, 4.2, tI), w = lerp(1.1 * thin, 2.6, near);
      ctx.globalAlpha = L.hvIt * calm;
      for (const l of ITA.hv) { pathWorld(cam, l.a, 0, R, l.d); ctx.strokeStyle = 'rgba(10,10,10,.5)'; ctx.lineWidth = w + 1.1; ctx.stroke(); ctx.strokeStyle = '#FFD60A'; ctx.lineWidth = w; ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
  }
  /* ---------------- 2D overlay ---------------- */
  function pathWorld(cam, a, H = 0, upto = Infinity, d = null) {
    ctx.beginPath(); let pen = false;
    for (let i = 0; i < a.length / 2; i++) {
      if (d && d[i] > upto) {
        if (pen && i > 0 && d[i - 1] <= upto) { const t = (upto - d[i - 1]) / (d[i] - d[i - 1]); const q = proj(cam, lerp(a[2 * i - 2], a[2 * i], t), lerp(a[2 * i - 1], a[2 * i + 1], t), H); if (q) ctx.lineTo(q[0], q[1]); }
        pen = false; continue;
      }
      const q = proj(cam, a[2 * i], a[2 * i + 1], H);
      if (!q) { pen = false; continue; }
      if (pen) ctx.lineTo(q[0], q[1]); else { ctx.moveTo(q[0], q[1]); pen = true; }
    }
  }
  function partial(cam, a, frac, H = 0) { // polyline drawn up to frac of its length
    let total = 0; for (let i = 2; i < a.length; i += 2) total += Math.hypot(a[i] - a[i - 2], a[i + 1] - a[i - 1]);
    let left = total * frac; ctx.beginPath();
    let q = proj(cam, a[0], a[1], H); if (!q) return; ctx.moveTo(q[0], q[1]);
    for (let i = 2; i < a.length; i += 2) {
      const seg = Math.hypot(a[i] - a[i - 2], a[i + 1] - a[i - 1]);
      if (seg >= left) { const t = left / seg; q = proj(cam, lerp(a[i - 2], a[i], t), lerp(a[i - 1], a[i + 1], t), H); if (q) ctx.lineTo(q[0], q[1]); return; }
      left -= seg; q = proj(cam, a[i], a[i + 1], H); if (q) ctx.lineTo(q[0], q[1]);
    }
  }
  function label(x, y, text, o = {}) {
    ctx.save();
    const sz = o.size || 11;
    ctx.font = `600 ${sz + 2}px "Space Grotesk", system-ui, sans-serif`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = o.bg ? '0em' : '0.02em';
    const sw = o.sw ? 15 : 0, tw = ctx.measureText(text).width, ph = sz + 12, pw = tw + 18 + sw;
    const x0 = clamp(o.align === 'center' ? x - pw / 2 : o.align === 'right' ? x - pw : x, 8, vw - pw - 8), y0 = y - ph / 2;
    ctx.globalAlpha = o.alpha ?? 1; ctx.textBaseline = 'middle';
    if (o.bg) {
      ctx.fillStyle = o.bg; ctx.shadowColor = 'rgba(6,20,26,.38)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; rr(x0, y0, pw, ph, 7); ctx.fill(); ctx.shadowColor = 'transparent';
      if (o.sw) { ctx.fillStyle = o.sw; ctx.strokeStyle = 'rgba(10,10,10,.25)'; ctx.lineWidth = 1; rr(x0 + 9, y - 5, 10, 10, 3); ctx.fill(); ctx.stroke(); }
    } else { ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(8,24,30,.62)'; ctx.lineWidth = 3.6; ctx.strokeText(text, x0 + 9, y + .5); }
    ctx.fillStyle = o.color || (o.bg ? '#0A0A0A' : '#fff');
    ctx.fillText(text, x0 + 9 + sw, y + .5);
    ctx.restore();
    return pw;
  }
  function tag(x, y, text, e, al) {
    ctx.save(); ctx.globalAlpha = e * al;
    ctx.font = `600 ${PORTRAIT ? 12 : 14}px "Space Grotesk", system-ui, sans-serif`;
    const tw = ctx.measureText(text).width, ph = PORTRAIT ? 28 : 34, pw = tw + (PORTRAIT ? 32 : 38);
    x = clamp(x, pw / 2 + 8, vw - pw / 2 - 8);
    ctx.translate(x, y + (1 - e) * 10); ctx.scale(.9 + .1 * e, .9 + .1 * e);
    ctx.fillStyle = '#F6F3ED'; ctx.shadowColor = 'rgba(6,20,26,.42)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    rr(-pw / 2, -ph / 2, pw, ph, 8); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.arc(-pw / 2 + (PORTRAIT ? 13 : 16), 0, 3.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#0A0A0A'; ctx.textBaseline = 'middle'; ctx.fillText(text, -pw / 2 + (PORTRAIT ? 21 : 26), .5);
    ctx.restore();
  }
  function bolt(x, y, al) {
    ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.moveTo(1, -5); ctx.lineTo(-3, 1); ctx.lineTo(0, 1); ctx.lineTo(-1, 5); ctx.lineTo(3, -1); ctx.lineTo(0, -1); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function pin(cam, X, Y, H, text, o = {}) {
    const a = proj(cam, X, Y, H); if (!a) return;
    const up = o.up ?? 46, al = o.alpha ?? 1;
    if (a[0] < -50 || a[0] > vw + 50 || a[1] < -50 || a[1] > vh + 50) return;
    const dx = o.left ? -up * .55 : 0, tx = a[0] + dx, ty = Math.max(NAVY, a[1] - up * al);
    ctx.save(); ctx.globalAlpha = al;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = o.dot || '#fff'; ctx.beginPath(); ctx.arc(a[0], a[1], 3, 0, 7); ctx.fill();
    ctx.restore();
    const al2 = o.left ? 'right' : 'left', lx = o.left ? tx + 2 : tx - 2;
    label(lx, ty - 12, text, { bg: o.bg || '#F6F3ED', color: o.color || '#0A0A0A', alpha: al, size: 11, align: al2 });
    if (o.sub) label(lx, ty + 12, o.sub, { alpha: al * .95, size: 10, w: 400, align: al2 });
  }

  function draw2D(cam, L, p, time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const t = T().map;
    drawItaly(cam, L);
    // cities, seen from above the clouds
    if (L.cities > 0.01) {
      for (const c of CITIES) {
        if (PORTRAIT ? !PHONE_PINS.includes(c.n) : DESK_SKIP.includes(c.n)) continue; // too close together for every label
        const q = proj(cam, c.w[0], c.w[1]); if (!q || q[1] > (PORTRAIT ? vh * .5 : vh - 96)) continue;
        if (c.n === 'Piacenza') {
          const ph = (time * .6) % 1;
          ctx.globalAlpha = L.cities;
          ctx.strokeStyle = `rgba(234,88,12,${1 - ph})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(q[0], q[1], 6 + ph * 26, 0, 7); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, 7); ctx.fill();
          ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.arc(q[0], q[1], 4.6, 0, 7); ctx.fill();
          ctx.globalAlpha = 1;
          label(q[0] + 6, q[1], c.n, { alpha: L.cities, size: 11 });
        } else {
          ctx.globalAlpha = L.cities;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 3.4, 0, 7); ctx.fill();
          ctx.fillStyle = '#0A0A0A'; ctx.beginPath(); ctx.arc(q[0], q[1], 1.9, 0, 7); ctx.fill();
          ctx.globalAlpha = 1;
          label(q[0] + 1, q[1], c.n, { alpha: L.cities, size: 11 });
        }
      }
      ctx.globalAlpha = 1;
    }
    // step 2: layers live inside the area of interest
    if (L.n2k > .01 || L.hv > .01) {
      ctx.save(); pathWorld(cam, RING); ctx.closePath(); ctx.clip();
      if (L.n2k > .01) {
        ctx.globalAlpha = L.n2k;
        for (const f of N2K) {
          ctx.beginPath();
          for (const r of f.r) { let pen = false; for (let i = 0; i < r.length; i += 2) { const q = proj(cam, r[i], r[i + 1]); if (!q) { pen = false; continue; } if (pen) ctx.lineTo(q[0], q[1]); else { ctx.moveTo(q[0], q[1]); pen = true; } } ctx.closePath(); }
          ctx.fillStyle = 'rgba(34,197,94,.55)'; ctx.fill('evenodd'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
        }
      }
      if (L.hv > .01) {
        const R = 11 * L.hvOn;
        ctx.globalAlpha = L.hv;
        for (const l of HVL) { pathWorld(cam, l.a, 0, R, l.d); ctx.strokeStyle = 'rgba(10,10,10,.62)'; ctx.lineWidth = 3.9; ctx.stroke(); }
        for (const l of HVL) { pathWorld(cam, l.a, 0, R, l.d); ctx.strokeStyle = '#FFD60A'; ctx.lineWidth = 2.1; ctx.stroke(); }
        ctx.beginPath();
        for (const s of HV) { const c = circle(s.c, 2 * KM * easeOut(L.hvOn), 64); for (let i = 0; i < c.length; i += 2) { const q = proj(cam, c[i], c[i + 1]); if (!q) continue; if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.closePath(); }
        ctx.fillStyle = 'rgba(255,214,10,.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.globalAlpha = 1;
        for (const s of HV) { const q = proj(cam, s.c[0], s.c[1]); if (q) bolt(q[0], q[1], L.hv); }
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    // motorways: region-wide, revealed outward from the plot; near detail when close
    const nearT = ss(11.8, 12.8, cam.Z);
    if (L.mw > 0.01) {
      const ra = L.mw * (1 - nearT) * ss(6.6, 8.6, cam.Z);
      if (ra > 0.01) {
        ctx.globalAlpha = ra;
        for (const pass of [0, 1]) {
          for (const m of MW) {
            if (m.A1 !== !!pass) continue;
            pathWorld(cam, m.a, 0, L.mwR, m.d);
            ctx.strokeStyle = '#fff'; ctx.lineWidth = pass ? 6.6 : 4; ctx.stroke(); ctx.strokeStyle = '#EA580C'; ctx.lineWidth = pass ? 4.2 : 2.2; ctx.stroke();
          }
        }
      }
      const na = Math.max(L.mw, .55 * ss(.6, .7, p)) * nearT;
      if (na > 0.01) {
        ctx.globalAlpha = na;
        for (const m of MWN) {
          pathWorld(cam, m.a);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = m.A1 ? 6.8 : 4.4; ctx.stroke(); ctx.strokeStyle = '#EA580C'; ctx.lineWidth = m.A1 ? 4.2 : 2.4; ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    // step 3: the grid next to the plot
    if (L.power > .01) {
      ctx.globalAlpha = L.power;
      for (const l of POWER) { pathWorld(cam, l.a); ctx.strokeStyle = 'rgba(10,10,10,.6)'; ctx.lineWidth = 4.2; ctx.stroke(); ctx.strokeStyle = '#FFD60A'; ctx.lineWidth = l.kv >= 380 ? 2.8 : 2.3; ctx.stroke(); }
      const q = proj(cam, SUBC[0], SUBC[1]); if (q) bolt(q[0], q[1], L.power);
      ctx.globalAlpha = 1;
    }
    // the filter being applied names its layer
    if (L.at2 > .01) {
      const chip = (at, txt, col, al) => { const q = proj(cam, at[0], at[1]); if (al > .01 && q) label(q[0], q[1], txt, { align: 'center', bg: '#fff', sw: col, size: PORTRAIT ? 10 : 11, alpha: al * L.at2 }); };
      chip(TAG.prod, t.prod, '#C500FF', ss(.5, 1, tagOf(0))); chip(TAG.farm, t.farm, '#FFFFCF', ss(.5, 1, tagOf(0)));
      chip(TAG.n2k, t.n2k, '#22C55E', tagOf(1)); chip(TAG.fl, t.fl, '#2673FF', tagOf(2)); if (!PORTRAIT) chip(TAG.hv, t.hv, '#FFD60A', tagOf(3));
      if (!PORTRAIT) SITES.forEach((s, i) => { const q = proj(cam, s.w[0], s.w[1]); if (q) label(q[0], q[1], `${s.ha} ha`, { align: 'center', bg: '#fff', size: 11, alpha: L.ha }); });
    }
    // toll + 5 km ring
    if (L.mw > 0.01 && cam.Z > 9.4) {
      const q = proj(cam, TOLL[0], TOLL[1]);
      if (q) {
        const a = ss(9.4, 10.2, cam.Z);
        ctx.globalAlpha = a * ss(NAVY - 34, NAVY - 6, q[1]) * (PORTRAIT ? 1 - L.at2 * tagOf(0) : 1); // never behind the menu, nor on a phone under the first filter's name
        ctx.fillStyle = '#EA580C'; rr(q[0] - 13, q[1] - 10, 26, 20, 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 11px "Space Grotesk", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('A1', q[0], q[1] + .5); ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
        if (q[1] > NAVY && p < .8) label(q[0] + 8, q[1], t.exit, { alpha: a * (1 - L.at2) * (1 - ss(.7, .78, p)), size: 10.5 });
      }
    }
    if (L.ring > 0.01) {
      ctx.globalAlpha = L.ring;
      pathWorld(cam, RING); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.5; ctx.stroke(); ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 2.4; ctx.stroke();
      // The label rides one fixed point of the ring (its far side), so it moves only with the map.
      if (ringAt < 0) { const c = camera(.56, 1440, 900); let by = 1e9; for (let i = 0; i < RING.length; i += 2) { const q = proj(c, RING[i], RING[i + 1]); if (q && q[1] < by) { by = q[1]; ringAt = i; } } }
      const rq = proj(cam, RING[ringAt], RING[ringAt + 1]);
      ctx.globalAlpha = 1;
      if (CAPTURE && rq) window.__rl = [clamp(rq[0], 92, vw - 92), Math.max(rq[1] - 2, NAVY + 20), L.ring];
      if (rq) label(clamp(rq[0], 92, vw - 92), Math.max(rq[1] - 2, NAVY + 20), t.ring, { align: 'center', bg: '#EA580C', color: '#fff', alpha: L.ring * (PORTRAIT ? 1 - ss(.605, .625, p) : 1), size: 10 });
    }
    // the plot
    if (L.outline > 0.001) {
      const hgt = easeOut(L.extrude) * 34; // ~29 m glass volume
      // ground glow
      ctx.globalAlpha = L.outline;
      pathWorld(cam, PLOT); ctx.closePath(); ctx.fillStyle = `rgba(234,88,12,${.22 + .16 * (1 - L.extrude)})`; ctx.fill();
      if (hgt > .5) {
        const walls = [];
        for (let i = 0; i < PLOT.length / 2 - 1; i++) {
          const ax = PLOT[2 * i], ay = PLOT[2 * i + 1], bx = PLOT[2 * i + 2], by = PLOT[2 * i + 3];
          const d = Math.hypot((ax + bx) / 2 - cam.e[0], (ay + by) / 2 - cam.e[1]);
          walls.push([d, ax, ay, bx, by]);
        }
        walls.sort((a, b) => b[0] - a[0]);
        for (const [, ax, ay, bx, by] of walls) {
          const a0 = proj(cam, ax, ay, 0), b0 = proj(cam, bx, by, 0), b1 = proj(cam, bx, by, hgt), a1 = proj(cam, ax, ay, hgt);
          if (!a0 || !b0 || !a1 || !b1) continue;
          const g = ctx.createLinearGradient(0, Math.max(a0[1], b0[1]), 0, Math.min(a1[1], b1[1]));
          g.addColorStop(0, 'rgba(234,88,12,.55)'); g.addColorStop(1, 'rgba(255,140,70,.14)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b0[0], b0[1]); ctx.lineTo(b1[0], b1[1]); ctx.lineTo(a1[0], a1[1]); ctx.closePath(); ctx.fill();
        }
        pathWorld(cam, PLOT, hgt); ctx.closePath(); ctx.fillStyle = 'rgba(255,150,90,.20)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,170,120,.6)'; ctx.lineWidth = 1;
        for (let i = 0; i < PLOT.length / 2; i += Math.max(1, Math.floor(PLOT.length / 2 / 14))) {
          const a0 = proj(cam, PLOT[2 * i], PLOT[2 * i + 1], 0), a1 = proj(cam, PLOT[2 * i], PLOT[2 * i + 1], hgt);
          if (a0 && a1) { ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke(); }
        }
      }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.shadowColor = 'rgba(234,88,12,.55)'; ctx.shadowBlur = 12;
      partial(cam, PLOT, easeIO(L.outline), hgt); ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 4; ctx.stroke();
      ctx.restore();
      partial(cam, PLOT, easeIO(L.outline), hgt); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
      if (L.extrude > .55 && !PORTRAIT) pin(cam, PLOT_HA[0], PLOT_HA[1], hgt, t.ha, { up: PORTRAIT ? 20 : 54, bg: '#EA580C', color: '#fff', dot: '#fff', alpha: ss(.55, 1, L.extrude) });
    }
    // the findings, in the order of the list
    if (L.at3 > .01) {
      const zp = L.at3 * ss(TP[0] + .5, TP[0] + 1, tP), zf = L.flood > 0 ? L.at3 * ss(TP[5] + .2, TP[5] + .7, tP) : 0, hgt = easeOut(L.extrude) * 34;
      if (L.line > .01) {
        const gl_ = ss(0, .3, L.line);
        ctx.save(); ctx.globalAlpha = gl_; ctx.shadowColor = 'rgba(255,214,10,.9)'; ctx.shadowBlur = 16;
        partial(cam, LINE, easeIO(L.line), hgt); ctx.strokeStyle = '#0A0A0A'; ctx.lineWidth = 9; ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#FFD60A'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
      }
      if (L.subCall > .01) {
        ctx.globalAlpha = L.subCall;
        pathWorld(cam, SUBPOLY); ctx.closePath(); ctx.fillStyle = 'rgba(255,214,10,.28)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.globalAlpha = 1; const q = proj(cam, SUBC[0], SUBC[1]); if (q) bolt(q[0], q[1], L.subCall);
        pin(cam, SUBC[0], SUBC[1], 0, PORTRAIT || vw < 1180 ? '132 kV' : `${t.sub}, 132 kV`, { up: PORTRAIT ? 26 : vw < 1180 ? 46 : 74, left: 1, alpha: L.subCall, bg: '#fff' });
      }
      const near = (at, txt, col, al, y0 = NAVY) => { const q = proj(cam, at[0], at[1]); if (al > .01 && q && q[1] > y0) label(q[0], q[1], txt, { align: 'center', bg: '#fff', sw: col, size: PORTRAIT ? 10 : 11, alpha: al }); };
      near(NEAR.prod, t.prod, '#C500FF', zp, PORTRAIT ? NAVY + 38 : NAVY); near(NEAR.p2, PORTRAIT ? 'P2' : t.p2, '#2673FF', zf);
      if (!PORTRAIT && L.line > .5) { const q = proj(cam, LINE[0], LINE[1], hgt); if (q) label(q[0] + 14, q[1] + 26, t.line, { bg: '#fff', sw: '#FFD60A', size: 11, alpha: ss(.5, .9, L.line) }); }
    }
    // the A1 exit, once it has left the screen: a sign on the side of the map it lies on
    if (L.tollArc > 0.01) {
      const top = PORTRAIT ? NAVY + 14 : vh * .2, q = proj(cam, TOLL[0], TOLL[1]), hgt = easeOut(L.extrude) * 34;
      const dist = Math.hypot(TOLL[0] - PLOT_TOP[0], TOLL[1] - PLOT_TOP[1]); let at = null;
      for (let i = 0; i <= 80; i++) {
        const s = i / 80, o = proj(cam, lerp(PLOT_TOP[0], TOLL[0], s), lerp(PLOT_TOP[1], TOLL[1], s), lerp(hgt, 0, s) + 4 * s * (1 - s) * dist * .045);
        if (o && o[1] > top && o[0] > 0 && o[0] < vw) at = o; else if (at) break;
      }
      if (at) {
        const txt = `\u2191 A1 ${t.exit}, ${LANG === 'it' ? '2,8 km' : '2.8 km'}`;
        ctx.save(); ctx.font = '600 13px "Space Grotesk", system-ui, sans-serif'; const tw = ctx.measureText(txt).width + 18; ctx.restore();
        if (CAPTURE) window.__tl = [at[0], at[1], q && q[1]];
        label(clamp(at[0], tw / 2 + 12, vw - tw / 2 - 12), at[1], txt, { bg: '#EA580C', color: '#fff', alpha: ss(.35, .7, easeIO(L.tollArc)), size: 11, align: 'center' });
      }
    }
  }

  /* ---------------- opening sky ---------------- */
  const sky = document.getElementById('sky'), skyBg = sky.querySelector('.sky-bg'), skyCv = document.getElementById('skyCv'), scrim = document.querySelector('.scrim'), hudEl = document.querySelector('.hud');
  // The opening is a real camera in a 3D sky: a sea of clouds built as a volume, with one gap in it. Scrolling flies the
  // camera forward over the clouds, noses it down and takes it through the gap. The map underneath is drawn with the
  // same camera angle, so the land shows between the clouds in true perspective. Nothing cross-fades and nothing is
  // enlarged: every change on screen comes from the camera moving. Under the cloud deck no cloud is left in view.
  const DIVE = .09, SKY_END = .0915, ZEND = .05, GV = .6, MAXP = 58, NS = 128;
  // camera path, t = 0..1 over the dive, at an even speed (cloud units; the deck is 0..1 high). It starts level, bends down
  // once and ends on the straight line to the target, looking where it flies. After the clouds the same line and tilt go on.
  const TILT = KF[1](0) * DEG;
  function skyPath(up) {
    const tn = Math.tan(TILT), A = [-4.7, 1.5], C = [-tn * (ZEND + GV), ZEND], B = [-tn * (A[1] + GV), A[1]];
    const at = u => [0, 1].map(i => (1 - u) * (1 - u) * A[i] + 2 * u * (1 - u) * B[i] + u * u * C[i]);
    const N = 200, L = [0]; for (let i = 1; i <= N; i++) { const a = at((i - 1) / N), b = at(i / N); L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const uOf = t => { const l = t * L[N]; let i = 0; while (i < N - 1 && L[i + 1] < l) i++; return (i + (l - L[i]) / (L[i + 1] - L[i])) / N; };
    const yAt = z => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (at(m)[1] > z) lo = m; else hi = m; } return at(hi)[0]; };
    return { f: t => { const u = uOf(t), [y, z] = at(u), dy = (1 - u) * (B[0] - A[0]) + u * (C[0] - B[0]), dz = u * (C[1] - B[1]); return { y, z, th: Math.atan2(dy, -dz) + (up - 90) * DEG * (1 - ss(0, .75, t)) }; }, sh: [-tn * GV, yAt(.5), yAt(1)] };
  }
  const PATHS = [skyPath(92.3), skyPath(99.5)];
  function skyState(p) {
    const P = PATHS[PORTRAIT ? 1 : 0], t = clamp(p / DIVE);
    return { t, ...P.f(t), sh: P.sh };
  }
  // the map camera during the dive: same angle as the sky camera, looking at the land under the gap
  function diveCam(p, c0) {
    const st = skyState(p), th = Math.min(st.th, MAXP * DEG), sn = Math.sin(st.th), cs = Math.cos(st.th);
    const dy = -st.y, dz = -GV - st.z, zc = dy * sn - dz * cs, yc = dy * cs + dz * sn; // a point under the gap, in camera space
    const sy = clamp(c0.cy - yc / Math.max(zc, 1e-3) * FOC * vh / 2, -.1 * vh, 3 * vh);
    const fx = c0.cx / vw, fy = c0.cy / vh, g = unproject(mk([0, 0], c0.D, th, vw, vh, fx, fy), c0.cx, sy);
    const cam = mk([c0.T[0] - g[0], c0.T[1] - g[1]], c0.D, th, vw, vh, fx, fy);
    cam.Z = c0.Z; cam.Zr = c0.Zr; cam.s = c0.s; cam.pitch = th / DEG; cam.bearing = 0;
    return cam;
  }
  // tileable 3D noise, built once on the GPU: r = Perlin-Worley shape, g b a = Worley at rising frequency
  const FS_NOISE = `#version 300 es
  precision highp float; out vec4 o; uniform float uZ, uDi;
  vec3 hash33(vec3 p, float per){ p = mod(p, per);
    uvec3 q = uvec3(ivec3(p))*uvec3(1597334673U, 3812015801U, 2798796415U);
    q = (q.x ^ q.y ^ q.z)*uvec3(1597334673U, 3812015801U, 2798796415U);
    return vec3(q)*(1./4294967295.); }
  float worley(vec3 uv, float f){ vec3 p = uv*f, id = floor(p), fr = fract(p); float md = 1e4;
    for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 of = vec3(x,y,z); vec3 d = of + hash33(id+of, f) - fr; md = min(md, dot(d,d)); }
    return 1. - min(md, 1.); }
  float G(vec3 p, vec3 w, vec3 of, float f){ return dot(hash33(p+of, f)*2.-1., w-of); }
  float gnoise(vec3 x, float f){ vec3 p = floor(x), w = fract(x); vec3 u = w*w*w*(w*(w*6.-15.)+10.);
    return mix(mix(mix(G(p,w,vec3(0,0,0),f), G(p,w,vec3(1,0,0),f), u.x), mix(G(p,w,vec3(0,1,0),f), G(p,w,vec3(1,1,0),f), u.x), u.y),
               mix(mix(G(p,w,vec3(0,0,1),f), G(p,w,vec3(1,0,1),f), u.x), mix(G(p,w,vec3(0,1,1),f), G(p,w,vec3(1,1,1),f), u.x), u.y), u.z); }
  float pfbm(vec3 p, float f){ float a = 1., n = 0.; for(int i=0;i<6;i++){ n += a*gnoise(p*f, f); f *= 2.; a *= .55; } return n; }
  float wfbm(vec3 p, float f){ return worley(p,f)*.625 + worley(p,f*2.)*.25 + worley(p,f*4.)*.125; }
  void main(){
    vec3 uv = vec3(gl_FragCoord.xy/${NS}., uZ);
    float pf = abs(pfbm(uv, 4.));
    float g = wfbm(uv, 4.), b = wfbm(uv, 8.), a = worley(uv, 16.)*.7 + worley(uv, 32.)*.3;
    float wf = g*.625 + b*.25 + a*.125; // r is stored ready to use, at full range; an 8-bit texture gets dither so thin cloud shows no contour lines
    o = vec4(clamp(((g + pf*(1.-g) - wf + 1.)/(2. - wf) - .6)*2.8, 0., 1.) + (hash33(vec3(gl_FragCoord.xy, uZ*${NS}.), 4096.).x - .5)*uDi/255., g, b, a);
  }`;
  const FS_SKY = `#version 300 es
  precision highp float; precision highp sampler3D; out vec4 o;
  uniform sampler3D uN; uniform vec2 uRes, uAim; uniform vec3 uEye, uU, uF, uSh; uniform float uFoc, uTime, uVeil, uFr;
  const vec3 SUN = vec3(-.945, .12, .30);
  const float F = .19, DENS = 24., GAIN = 11., LD = 21.;
  float ign(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
  float hg(float mu, float g){ return (1. - g*g)/pow(1. + g*g - 2.*g*mu, 1.5); }
  vec3 skyCol(vec3 rd){
    float f = 1. - exp(-max(rd.z, 0.)*8.5);
    vec3 c = mix(vec3(.67, .78, .83), vec3(.22, .40, .52), f);
    float mu = max(dot(rd, SUN), 0.);
    return c + vec3(1., .86, .62)*(pow(mu, 5.)*.22);
  }
  // the cloud shape at p before the fine billows: above 0 is inside a cloud
  float shape(vec3 p, float lod){
    float h = p.z; if (h <= 0. || h >= 1.) return -1.;
    vec3 w = vec3(uTime*.005, uTime*.003, 0.);
    vec2 lo = textureLod(uN, vec3(vec2(.8*p.x - .6*p.y, .6*p.x + .8*p.y)*F*.23 + w.xy*.4, .31), 0.).rg;
    vec4 n = textureLod(uN, p*F + w, lod);
    float top = mix(.6, 1., smoothstep(.5, .85, lo.g));
    float prof = min(smoothstep(0., .1, h), 1. - smoothstep(.1, top, h));
    // the gap the camera flies through follows the camera path; around it the deck is broken
    float cy = uSh.x*2.*(h - .5)*(h - 1.) - uSh.y*4.*h*(h - 1.) + uSh.z*2.*h*(h - .5);
    vec2 gp = p.xy - vec2(0., cy);
    float r = length(gp*vec2(.7, 1.)) + (n.g - .72)*.5;
    float thr = mix(.08, -.08, smoothstep(.3, .7, lo.r)) + .2*(1. - smoothstep(.8, 3., length(gp)));
    return n.r - thr - .9*(1. - prof) - 1.3*(1. - smoothstep(.16, .56, r));
  }
  // finer billows carve the surface
  float detail(vec3 p, float sd, float lod, float t){
    vec3 w = vec3(uTime*.005, uTime*.003, 0.);
    vec3 a = textureLod(uN, p*F*3.1 + w*2., max(lod + .4, log2(t/11.))).gba, b = textureLod(uN, p*F*9.7 + w*5., max(lod + 1.2, log2(t/3.6))).gba;
    sd -= (1. - (a.r*.625 + a.g*.25 + a.b*.125))*.55 + (1. - (b.r*.625 + b.g*.25 + b.b*.125))*.3;
    if (sd > 0. && t < 9.) sd -= (1. - textureLod(uN, p*F*29. + w*9., max(lod + 1.2, log2(t/1.2))).a)*.13*(1. - smoothstep(5., 9., t)); // close up, a last fine layer keeps the edges crisp
    return sd;
  }
  void main(){
    vec2 px = gl_FragCoord.xy, nn = (px - uAim*uRes)/(uFoc*.5*uRes.y);
    vec3 rd = normalize(vec3(nn.x, 0., 0.) + uU*nn.y + uF), ro = uEye;
    float mu = dot(rd, SUN), T = 1., wL = 0., wF = 0.; vec3 acc = vec3(0.);
    float ta = 0., tb = -1.;
    if (abs(rd.z) > 1e-5) { float a = (1. - ro.z)/rd.z, b = -ro.z/rd.z; ta = max(min(a, b), 0.); tb = max(a, b); }
    else if (ro.z > 0. && ro.z < 1.) tb = 60.;
    tb = min(tb, 60.);
    vec3 hazeC = skyCol(normalize(vec3(rd.xy, 0.) + vec3(0., 1e-4, 0.)));
    if (tb > ta) {
      float t = ta + ign(px + uFr*vec2(17.13, 31.7))*max(.018, .02*ta);
      float ph = mix(hg(mu, .7), hg(mu, -.2), .4), sp = 0., dp = 0., tr = -1.;
      for (int i = 0; i < 128; i++) {
        if (t >= tb || T < .012) break;
        float dt = max(.018, .02*t), gn = GAIN*clamp(.05/dt, .35, 1.);
        vec3 p = ro + rd*t;
        float l0 = log2(dt*24.4), lod = clamp(l0, 0., 4.);
        float sd = shape(p, lod);
        if (sd > 0.) sd = detail(p, sd, l0, t);
        if (sd > 0. && sp < 0. && t > tr) { // just entered a cloud: go back to its surface, so every ray lights it at the same depths and no ripples show
          float t0 = t - dp, t1 = t;
          for (int j = 0; j < 4; j++) { float tm = .5*(t0 + t1); vec3 pm = ro + rd*tm; float sm = shape(pm, lod); if (sm > 0.) sm = detail(pm, sm, l0, tm); if (sm > 0.) t1 = tm; else t0 = tm; }
          t = .5*(t0 + t1) + dt*.5; tr = t + 2.*dt; p = ro + rd*t;
          sd = shape(p, lod); if (sd > 0.) sd = detail(p, sd, l0, t);
        }
        if (sd > 0.) {
          float d = min(sd*gn, 1.), od = 0., s = .06; vec3 q = p;
          for (int k = 0; k < 5; k++) { q += SUN*s; float fk = float(k), l = shape(q, lod + 1. + fk*.6); if (k < 2 && l > 0.) l = detail(q, l, l0 + 1., t) + .2; od += smoothstep(.0, .5, l - .08)*s; s *= 1.7; }
          od *= LD;
          vec3 e = vec3(1., .94, .84)*(exp(-od)*ph + .42*exp(-od*.28)) + vec3(.62, .78, 1.)*(.2*exp(-od*.05));
          float up = exp(-d*max(1. - p.z, 0.)*4.2);
          vec3 L = e*2.3 + mix(vec3(.28, .42, .60), vec3(.46, .62, .80), p.z)*(.5 + .5*up);
          float a = 1. - exp(-d*DENS*dt), fg = 1. - exp(-pow(t/22., 1.6));
          acc += T*a*(1. - fg)*L; wL += T*a*(1. - fg); wF += T*a*fg; T *= 1. - a;
        } else dt = clamp(-sd*.13, dt, dt*4.);
        sp = sd; dp = dt; t += dt;
      }
    }
    vec3 col = (1. - exp(-acc/max(wL, 1e-4)*.98))*.97*wL + hazeC*wF; float al;
    if (rd.z >= 0.) { col += T*skyCol(rd); al = 1.; }
    else { float hz = max(1. - smoothstep(.2, .5, -rd.z), uVeil); col += T*hz*hazeC; al = 1. - T*(1. - hz); }
    col += (ign(px*1.7 + 31.) - .5)*al/170.;
    o = vec4(col, al);
  }`;
  let sgl = null, sP = null, sTex = null, skyShown = false, sW = 0, sH = 0, sQ = 1, sEma = .016, sFr = 0, skyRes;
  const skyP = new Promise(r => skyRes = r);
  if (gl && !RM) {
    try {
      const g = sgl = skyCv.getContext('webgl2', { antialias: false, alpha: true, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: CAPTURE });
      const sh = (t, src) => { const x = g.createShader(t); g.shaderSource(x, src); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; };
      const prog = fs => { const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS_POST)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs)); g.bindAttribLocation(pr, 0, 'aP'); g.linkProgram(pr);
        if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr)); return pr; };
      const nP = prog(FS_NOISE), nZ = g.getUniformLocation(nP, 'uZ'), nD = g.getUniformLocation(nP, 'uDi'), pr = prog(FS_SKY);
      sP = { p: pr, u: {} }; 'uN uRes uAim uEye uU uF uSh uFoc uTime uVeil uFr'.split(' ').forEach(n => sP.u[n] = g.getUniformLocation(pr, n));
      const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b);
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
      g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      const fb = g.createFramebuffer(); let z = 0, tex, half = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'));
      const alloc = fmt => { tex = g.createTexture(); g.bindTexture(g.TEXTURE_3D, tex); g.texStorage3D(g.TEXTURE_3D, 8, fmt, NS, NS, NS);
        g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, tex, 0, 0);
        const ok = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE; g.bindFramebuffer(g.FRAMEBUFFER, null); return ok; };
      if (!half || !alloc(g.RGBA16F)) { if (tex) g.deleteTexture(tex); half = false; alloc(g.RGBA8); } // half floats keep thin cloud free of contour lines
      const build = () => { // a few slices per frame, so the page never stalls
        if (!sgl) return;
        g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, NS, NS); g.useProgram(nP); g.uniform1f(nD, half ? 0 : 1);
        for (let i = CAPTURE ? NS : 8; i > 0 && z < NS; i--, z++) { g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, tex, 0, z); g.uniform1f(nZ, (z + .5) / NS); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
        g.bindFramebuffer(g.FRAMEBUFFER, null);
        if (z < NS) { requestAnimationFrame(build); return; }
        g.deleteFramebuffer(fb); g.bindTexture(g.TEXTURE_3D, tex); g.generateMipmap(g.TEXTURE_3D);
        g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MAG_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_3D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_WRAP_T, g.REPEAT); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_WRAP_R, g.REPEAT);
        sTex = tex; skyRes();
      };
      sky.classList.add('sky3d');
      skyCv.addEventListener('webglcontextlost', e => { e.preventDefault(); sgl = null; sky.classList.remove('sky3d'); skyBg.style.visibility = ''; skyRes(); });
      build();
    } catch (e) { console.warn('sky', e); sgl = null; sky.classList.remove('sky3d'); skyRes(); }
  } else skyRes();
  let skyOn = true;
  function updateSky(p, dt) {
    const on = p < SKY_END;
    if (on !== skyOn) { skyOn = on; sky.style.display = on ? '' : 'none'; }
    scrim.style.opacity = ss(.082, .104, p);
    if (PF) { const c = (PF.ct(p) * 100).toFixed(1) + '%'; if (c !== scrimC) scrim.style.setProperty('--c', scrimC = c); } // phones: the shade starts where the copy starts
    { const o = ss(.082, .104, p); hudEl.style.opacity = o; hudEl.style.visibility = o > .02 ? 'visible' : 'hidden'; } ldEl.style.visibility = vw < 820 && p > .06 ? 'hidden' : '';
    if (!on) return;
    sky.style.setProperty('--top', ss(.02, .045, p).toFixed(3));
    if (sgl) {
      if (!sTex) return; // the noise is still being built: the plain sky stays up
      const g = sgl, u = sP.u, st = skyState(p), sn = Math.sin(st.th), cs = Math.cos(st.th);
      // about a third of a million pixels is plenty for clouds; drop further if this device cannot hold the frame rate
      if (!CAPTURE && dt > 0) { sEma += (dt - sEma) * .08; if (sEma > .025 && sQ > .45) { sQ *= .8; sEma = .016; sW = 0; } }
      const sc = clamp(Math.sqrt(820000 / (vw * vh)), .5, Math.min(window.devicePixelRatio || 1, 1.5)) * sQ, W = Math.round(vw * sc), H = Math.round(vh * sc);
      if (W !== sW || H !== sH) { skyCv.width = sW = W; skyCv.height = sH = H; }
      g.viewport(0, 0, W, H); g.useProgram(sP.p);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_3D, sTex); g.uniform1i(u.uN, 0);
      g.uniform2f(u.uRes, W, H); g.uniform2f(u.uAim, aimX(vw, vh), 1 - aimY(0, vw, vh)); g.uniform3f(u.uEye, 0, st.y, st.z); g.uniform3f(u.uU, 0, cs, sn); g.uniform3f(u.uF, 0, sn, -cs);
      g.uniform3f(u.uSh, st.sh[0], st.sh[1], st.sh[2]); g.uniform1f(u.uFoc, FOC); g.uniform1f(u.uTime, clock);
      g.uniform1f(u.uVeil, .1 * (1 - ss(.55, 1, st.t))); g.uniform1f(u.uFr, sFr = (sFr + 1) % 64);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      if (!skyShown) { skyShown = true; skyBg.style.visibility = 'hidden'; }
    } else {
      // no WebGL, or reduced motion: the still photo of the cloud sea, enlarged a little and faded with the scroll
      const SR = 2800 / 1866, k = Math.max(vw / SR, vh), ox = vw / 2 + (.452 - .5) * k * SR, oy = vh - (1 - .868) * k;
      const t = clamp(p / SKY_END), s = Math.exp(Math.log(18) * (.55 * t + .45 * t * t)) * 1.03, m = ss(0, 1, clamp((s - 1.03) / 3.2));
      skyBg.style.transformOrigin = `${(ox * KU).toFixed(1)}px ${(oy * KU).toFixed(1)}px`;
      skyBg.style.transform = `translate3d(${((vw * .5 - ox) * m * KU).toFixed(1)}px,${((vh * .5 - oy) * m * KU).toFixed(1)}px,0) scale(${s.toFixed(4)})`;
      sky.style.opacity = 1 - ss(.6, 1, t);
    }
  }

  /* ---------------- stepper ---------------- */
  const stepBtns = [...stepsEl.querySelectorAll('[data-go]')];
  let hudLast = -1;
  function hud() {
    if (cur === hudLast) return; hudLast = cur;
    stepBtns.forEach(b => { if (+b.dataset.go === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  }

  /* ---------------- steps ----------------
     One gesture is one step: hero, Italy, filters, plot, then the page. The camera flies by itself and the visitor
     cannot rest in between. The film is one screen tall; the page starts right under it. */
  const film = document.getElementById('film'), nav = document.getElementById('nav');
  let pS = 0, dirty = true, clock = 0, lastT = performance.now();
  let cur = 0, run = null, gliding = null, unlockAt = 0;
  const REST = [0, .14, .60, .86], LAST = 3;
  // seconds → place in the flight, for every pair of steps. The next gesture counts from "free", when the camera has all but landed.
  const FLY = {
    '01': { k: [[0, 0], [0.35, 0.008], [1.7, 0.09], [2.25, 0.113], [2.8, 0.131], [3.4, 0.14]], free: 0.128 },
    '12': { k: [[0, 0.14], [0.5, 0.152], [1.2, 0.176], [1.7, 0.206], [2.1, 0.244], [2.5, 0.296], [2.9, 0.342], [3.3, 0.38], [3.7, 0.413], [4.15, 0.45], [4.65, 0.496], [5.2, 0.55], [5.8, 0.6]], free: 0.55 },
    '23': { k: [[0, 0.6], [0.35, 0.612], [0.9, 0.655], [1.45, 0.715], [1.95, 0.775], [2.4, 0.825], [3, 0.86]], free: 0.835 },
    '02': { k: [[0, 0], [0.35, 0.008], [0.7, 0.0263], [1.1, 0.0525], [1.5, 0.0787], [1.58, 0.0835], [1.66, 0.0881], [1.74, 0.0928], [1.82, 0.0975], [1.9, 0.1026], [1.98, 0.1082], [2.06, 0.1152], [2.14, 0.1249], [2.22, 0.1479], [2.3, 0.156], [2.38, 0.161], [2.46, 0.1654], [2.54, 0.1697], [2.62, 0.1741], [2.7, 0.1787], [2.78, 0.1834], [2.86, 0.1883], [2.94, 0.1935], [3.02, 0.1988], [3.1, 0.2045], [3.18, 0.2107], [3.26, 0.2173], [3.34, 0.2245], [3.42, 0.2321], [3.5, 0.2403], [3.58, 0.2492], [3.66, 0.259], [3.74, 0.2692], [3.82, 0.2798], [3.9, 0.2899], [3.98, 0.2996], [4.06, 0.309], [4.14, 0.318], [4.22, 0.3268], [4.3, 0.3354], [4.38, 0.3436], [4.46, 0.3514], [4.54, 0.3589], [4.62, 0.3662], [4.7, 0.3732], [4.78, 0.3801], [4.86, 0.3867], [4.94, 0.3932], [5.02, 0.3994], [5.1, 0.4056], [5.18, 0.4119], [5.26, 0.4182], [5.34, 0.4244], [5.42, 0.4307], [5.5, 0.4371], [5.58, 0.4437], [5.66, 0.4506], [5.74, 0.4577], [5.82, 0.465], [5.9, 0.4725], [5.98, 0.4802], [6.06, 0.488], [6.14, 0.4958], [6.22, 0.5039], [6.3, 0.5122], [6.38, 0.5206], [6.46, 0.529], [6.54, 0.5374], [6.62, 0.5454], [6.7, 0.5531], [6.78, 0.5605], [6.86, 0.5676], [6.94, 0.5746], [7.02, 0.5813], [7.1, 0.5876], [7.23, 0.6]], free: 0.55 },
    '03': { k: [[0, 0], [0.35, 0.008], [0.7, 0.0263], [1.1, 0.0525], [1.5, 0.0787], [1.58, 0.0835], [1.66, 0.0881], [1.74, 0.0928], [1.82, 0.0977], [1.9, 0.1028], [1.98, 0.1086], [2.06, 0.116], [2.14, 0.1264], [2.22, 0.1497], [2.3, 0.1571], [2.38, 0.162], [2.46, 0.1665], [2.54, 0.171], [2.62, 0.1757], [2.7, 0.1806], [2.78, 0.1856], [2.86, 0.1909], [2.94, 0.1965], [3.02, 0.2024], [3.1, 0.2087], [3.18, 0.2156], [3.26, 0.2231], [3.34, 0.2311], [3.42, 0.2398], [3.5, 0.2492], [3.58, 0.2596], [3.66, 0.2705], [3.74, 0.2817], [3.82, 0.2923], [3.9, 0.3025], [3.98, 0.3123], [4.06, 0.3218], [4.14, 0.3311], [4.22, 0.34], [4.3, 0.3484], [4.38, 0.3565], [4.46, 0.3643], [4.54, 0.3718], [4.62, 0.3791], [4.7, 0.3862], [4.78, 0.3931], [4.86, 0.3997], [4.94, 0.4063], [5.02, 0.413], [5.1, 0.4196], [5.18, 0.4262], [5.26, 0.4329], [5.34, 0.4398], [5.42, 0.4471], [5.5, 0.4549], [5.58, 0.4633], [5.66, 0.4725], [5.74, 0.4828], [5.82, 0.4943], [5.9, 0.5083], [5.98, 0.5266], [6.06, 0.5544], [6.14, 0.6171], [6.22, 0.6319], [6.3, 0.6436], [6.38, 0.6541], [6.46, 0.6642], [6.54, 0.6745], [6.62, 0.6852], [6.7, 0.6962], [6.78, 0.7073], [6.86, 0.7182], [6.94, 0.7291], [7.02, 0.7397], [7.1, 0.7501], [7.18, 0.7601], [7.26, 0.7697], [7.34, 0.7791], [7.42, 0.7884], [7.5, 0.7976], [7.58, 0.8065], [7.66, 0.8146], [7.74, 0.822], [7.82, 0.8284], [7.9, 0.8337], [7.98, 0.8384], [8.06, 0.8425], [8.14, 0.8463], [8.22, 0.8499], [8.3, 0.8538], [8.43, 0.86]], free: 0.835 },
    '13': { k: [[0, 0.14], [0.08, 0.1418], [0.16, 0.1443], [0.24, 0.1464], [0.32, 0.1487], [0.4, 0.1513], [0.48, 0.154], [0.56, 0.1568], [0.64, 0.1596], [0.72, 0.1626], [0.8, 0.1658], [0.88, 0.1693], [0.96, 0.1731], [1.04, 0.1774], [1.12, 0.182], [1.2, 0.1869], [1.28, 0.1923], [1.36, 0.1981], [1.44, 0.2043], [1.52, 0.2111], [1.6, 0.2184], [1.68, 0.2264], [1.76, 0.235], [1.84, 0.2442], [1.92, 0.2546], [2, 0.2656], [2.08, 0.2772], [2.16, 0.2884], [2.24, 0.2991], [2.32, 0.3094], [2.4, 0.3193], [2.48, 0.329], [2.56, 0.3382], [2.64, 0.3471], [2.72, 0.3555], [2.8, 0.3636], [2.88, 0.3714], [2.96, 0.379], [3.04, 0.3863], [3.12, 0.3934], [3.2, 0.4002], [3.28, 0.4071], [3.36, 0.414], [3.44, 0.4209], [3.52, 0.4277], [3.6, 0.4347], [3.68, 0.4419], [3.76, 0.4496], [3.84, 0.4579], [3.92, 0.4669], [4, 0.4768], [4.08, 0.4879], [4.16, 0.5009], [4.24, 0.5173], [4.32, 0.5404], [4.4, 0.6086], [4.48, 0.6271], [4.56, 0.64], [4.64, 0.6511], [4.72, 0.6616], [4.8, 0.6722], [4.88, 0.6832], [4.96, 0.6945], [5.04, 0.706], [5.12, 0.7172], [5.2, 0.7283], [5.28, 0.7392], [5.36, 0.7498], [5.44, 0.76], [5.52, 0.7698], [5.6, 0.7794], [5.68, 0.7888], [5.76, 0.7981], [5.84, 0.8071], [5.92, 0.8153], [6, 0.8227], [6.08, 0.829], [6.16, 0.8343], [6.24, 0.839], [6.32, 0.8431], [6.4, 0.8469], [6.48, 0.8505], [6.67, 0.86]], free: 0.835 },
  };
  for (const f of Object.values(FLY)) { f.at = mono(f.k.map(x => x[0]), f.k.map(x => x[1])); f.end = f.k[f.k.length - 1][0]; }
  const timeOf = (f, p) => { let a = 0, b = f.end; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (f.at(m) < p) a = m; else b = m; } return (a + b) / 2; };
  function settle(n) { cur = n; run = null; pS = REST[n]; for (const [i, b] of BS.entries()) { b.act = b.vis = i === n ? 1 : 0; b.last = -1; } BS[0].act = 1; tI = n ? TI_END : 0; tF = n > 1 ? TF_END : 0; tP = n > 2 ? TP_END : 0; hud(); dirty = true; }
  function go(n) {
    if (n === cur && !run) return;
    if (RM) { settle(n); unlockAt = performance.now() + 900; return; }
    const from = pS, back = REST[n] < pS; cur = n; hud(); dirty = true;
    if (!back) {
      let m = 0; for (let i = 1; i < n; i++) if (from >= REST[i] - (i === 1 ? .025 : .08)) m = i; // the step it leaves from
      const f = FLY[`${m}${n}`], t0 = from <= REST[m] ? 0 : timeOf(f, from), off = from - f.at(t0);
      run = { t: 0, end: f.end - t0, lock: Math.max(.8, timeOf(f, f.free) - t0), f: t => f.at(t0 + t) + off * (1 - ss(0, .9, t)) };
    } else {
      // the way back is the same flight in reverse, a little faster
      let m = LAST; for (let i = LAST; i > n; i--) if (from <= REST[i] + 1e-4) m = i;
      const f = FLY[`${n}${m}`], v = 1.45, t0 = timeOf(f, from), end = Math.max(.9, t0 / v);
      run = { t: 0, end, lock: end - .15, f: t => f.at(Math.max(0, t0 * (1 - t / end))) };
    }
  }

  let lastCam = null;
  function frame(dt) {
    if (run) {
      const was = run.t; run.t += dt; pS = clamp(run.f(run.t));
      if (was < run.lock && run.t >= run.lock) unlockAt = performance.now();
      if (run.t >= run.end) { pS = REST[cur]; run = null; }
    }
    // the search starts when the country is in view, ends quickly if the visitor moves on, and stays done until the hero
    if (RM) tI = cur ? TI_END : 0; else if (pS > .108 && tI < TI_END) tI = Math.min(TI_END, tI + dt * (cur === 1 ? 1 : 4)); else if (cur === 0 && pS < .07) tI = 0;
    clocks(pS, dt);
    updateBeats(pS, dt);
    let cam = camera(pS, vw, vh);
    if (sgl && pS < DIVE) cam = diveCam(pS, cam); lastCam = cam; // through the clouds the map shares the sky camera
    const L = layers(pS);
    if (gl) renderGL(cam, L, pS, clock);
    draw2D(cam, L, pS, clock);
    updateSky(pS, dt);
  }
  function loop(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    clock += dt;
    if (film.getBoundingClientRect().bottom < -40 && !dirty) { requestAnimationFrame(loop); return; }
    if (dirty || !RM) { dirty = false; frame(dt); }
    requestAnimationFrame(loop);
  }

  /* ---------------- one gesture, one step ---------------- */
  const filmH = () => film.offsetHeight;
  const locked = () => (gliding && !gliding.soft) || (run && run.t < run.lock);
  const lockLeft = () => gliding ? (gliding.until - performance.now()) / 1000 : run ? run.lock - run.t : 0;
  function glide(to, ms = 1100, isSoft = false) {
    const from = scrollY, t0 = performance.now(), id = gliding = { soft: isSoft, until: t0 + ms };
    if (RM || Math.abs(to - from) < 1) { scrollTo({ top: to, behavior: 'instant' }); gliding = null; unlockAt = performance.now() + (RM ? 900 : 0); return; }
    const tick = () => {
      if (gliding !== id) return;
      const k = clamp((performance.now() - t0) / ms);
      scrollTo({ top: lerp(from, to, easeIO(k)), behavior: 'instant' });
      if (k < 1) requestAnimationFrame(tick); else { gliding = null; unlockAt = performance.now(); if (!isSoft) calm = unlockAt + 350; }
    };
    requestAnimationFrame(tick);
  }
  // returns false when there is nothing to do in that direction
  function next(dir) {
    if (locked()) return true;
    const y = scrollY, H = filmH();
    if (y > 1 && y < H - 1) { glide(dir > 0 ? H : 0); return true; }
    if (dir > 0) { if (cur < LAST) go(cur + 1); else glide(H); return true; }
    if (cur > 0) { go(cur - 1); return true; }
    return false;
  }
  function goStep(n) { // from the menu, the stepper and the logo
    if (scrollY >= filmH() - 1) settle(n); else go(n);
    if (scrollY > 0) { glide(0, scrollY > innerHeight * 2 ? 1300 : 1100); if (gliding) gliding.keep = true; }
  }

  // wheel and trackpad: a flick keeps sending events for a second or more, so tell a new gesture from the tail of the last one
  let calm = 0, wl = [], wDir = 0, wStart = -1e9, acc = 0, used = false, swallow = false;
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1); if (!dy) return;
    const now = Math.min(performance.now(), e.timeStamp || Infinity), dir = Math.sign(dy), m = Math.abs(dy), H = filmH(), y = scrollY;
    // speeds are sums over a time window, so a slow frame that bundles several events does not look like a new push
    const win = (a, b) => wl.reduce((x, w) => now - w[0] >= a && now - w[0] < b ? x + w[1] : x, 0), peak = wl.reduce((x, w) => now - w[0] < 900 ? Math.max(x, w[1]) : x, 0);
    const lastE = wl.length ? wl[wl.length - 1] : [-1e9, 0], gap = now - lastE[0], old = now - wStart > 450, s1 = win(0, 200) + m;
    const fresh = gap > 700 || (gap > 400 && m >= lastE[1]) || dir !== wDir || (old && ((gap > 150 && m >= lastE[1] && m >= peak * .8) || s1 > Math.max(win(200, 400), win(400, 900) * .4) * 1.5 + 40 || (!locked() && now > unlockAt + 350 && s1 > win(400, 900) * .32 && win(400, 900) > 0)));
    if (fresh) wStart = now;
    wl.push([now, m]); if (wl.length > 180) wl.shift(); wDir = dir;
    if (fresh) { used = false; acc = 0; swallow = false; }
    if (gliding && gliding.soft) gliding = null;
    const inFilm = y < H - 1 || gliding || (dir < 0 && y - m < H - 1);
    if (!inFilm) { if ((swallow || now < calm) && e.cancelable) e.preventDefault(); return; }
    if (y < 1 && cur === 0 && dir < 0 && !run) return; // top of the page: nothing above
    if (e.cancelable) e.preventDefault();
    if (used) return;
    if (locked() || now < calm) { if (Math.max(lockLeft(), (calm - now) / 1000) > .25) used = swallow = true; return; }
    acc += dy; if (Math.abs(acc) < 10) return;
    used = true; swallow = true;
    if (y >= H - 1) glide(0); else next(dir);
  }, { passive: false });

  // touch: one swipe, one step
  let t0 = null, tDone = false;
  addEventListener('touchstart', e => { t0 = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; tDone = false; if (gliding && gliding.soft) gliding = null; }, { passive: true });
  addEventListener('touchmove', e => {
    if (!t0 || e.touches.length > 1) return;
    const d = t0[1] - e.touches[0].clientY, dx = Math.abs(t0[0] - e.touches[0].clientX), H = filmH(), y = scrollY;
    const inFilm = y < H - 1 || gliding;
    if (!inFilm && !(d < 0 && y <= H + 1)) return;
    if (e.cancelable) e.preventDefault();
    if (tDone || Math.abs(d) < 28 || Math.abs(d) < dx) return;
    tDone = true;
    if (locked()) return;
    if (!inFilm) glide(0); else next(Math.sign(d));
  }, { passive: false });
  const touchEnd = () => { t0 = null; idle(); };
  addEventListener('touchend', touchEnd, { passive: true }); addEventListener('touchcancel', touchEnd, { passive: true });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target.closest ? e.target : document.body, space = e.key === ' ';
    if (el.closest('input,textarea,select,[contenteditable]') || (space && el.closest('a,button'))) return;
    if (e.key === 'Home') { e.preventDefault(); goStep(0); return; }
    const dir = space ? (e.shiftKey ? -1 : 1) : { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!dir) return;
    const H = filmH();
    if (scrollY >= H - 1 && !gliding) { if (dir < 0 && scrollY < H + 40) { e.preventDefault(); glide(0); } return; }
    e.preventDefault();
    if (e.repeat && (locked() || performance.now() < unlockAt + 500)) return;
    next(dir);
  });

  // any other way of scrolling (scroll bar, momentum, tabbing) never leaves the page halfway between the film and the first section
  let idleT = 0, lastY = scrollY, down = true;
  function idle() {
    clearTimeout(idleT);
    idleT = setTimeout(() => { const y = scrollY, H = filmH(); if (!gliding && !t0 && y > 1 && y < H - 1) glide(down ? H : 0, 500); }, 140);
  }
  const RU = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1; // the page's own scale
  const navState = () => { // clear over the film, paper as soon as the page moves; its edges go from the film's to the page column's with the scroll
    const top = film.getBoundingClientRect().top, v = clamp(-top / (innerHeight * .8));
    nav.classList.toggle('solid', top < -56 * RU()); nav.style.setProperty('--k', (1 - v * v * (3 - 2 * v)).toFixed(4));
  };
  function onScroll() {
    const y = scrollY; if (Math.abs(y - lastY) > .5) down = y > lastY; lastY = y;
    navState();
    if (y >= filmH() - 1 && (cur !== LAST || run) && !(gliding && gliding.keep)) settle(LAST); // coming back up from the page, the film waits on the plot
    if (!gliding) idle();
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------------- page chrome ---------------- */
  addEventListener('resize', () => { resize(); navState(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { framePortrait(); dirty = true; });
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); goStep(+g.dataset.go); return; }
    const a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.getAttribute('href').slice(1)); if (!to) return;
    e.preventDefault();
    const top = to.getBoundingClientRect().top + scrollY - (to.id === 'after' ? 0 : (to.id === 'demo' ? 90 : 40) * RU());
    glide(clamp(top, filmH(), document.documentElement.scrollHeight - innerHeight), 1000, true);
    to.setAttribute('tabindex', '-1'); to.focus({ preventScroll: true });
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach(n => io.observe(n));

  resize();
  applyLang(LANG);
  if (scrollY > filmH() / 2) settle(LAST);
  navState();
  if (!CAPTURE) requestAnimationFrame(t => { lastT = t; loop(t); });

  /* capture hooks: deterministic frames for video/screenshots */
  window.__ready = () => Promise.all([ready, skyP]);
  if (CAPTURE) window.__skyBench = (p, n) => { if (!sgl || !sTex) return -1; const px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < n; i++) { updateSky(p, 0); sgl.readPixels(0, 0, 1, 1, sgl.RGBA, sgl.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / n).toFixed(1); };
  window.__go = n => go(n);                                   // start the flight to a step
  window.__tick = dtMs => { clock += dtMs / 1000; frame(dtMs / 1000); return pS; }; // advance everything by dtMs
  window.__settle = n => { settle(n); frame(0); };            // jump to a step at rest
  window.__state = () => ({ cur, p: pS, y: Math.round(scrollY), flying: !!run, aim: lastCam && [proj(lastCam, 0, 0), proj(lastCam, TOLL[0], TOLL[1])], z: lastCam && lastCam.Z, it: lastCam && [Math.min, Math.max].map(f => ITA.edge.map(e => proj(lastCam, e[0], e[1])).reduce((a, q) => q ? [f(a[0], q[0]), f(a[1], q[1])] : a, f === Math.min ? [1e9, 1e9] : [-1e9, -1e9]).map(Math.round)), tI, tilt: lastCam && lastCam.pitch, bearing: lastCam && lastCam.bearing, gliding: !!gliding });
  window.__lang = l => applyLang(l);
})();
