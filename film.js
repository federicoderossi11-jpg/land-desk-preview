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
      skip: 'Skip the film', nFind: 'Find', nCheck: 'Check', nWho: 'Who it’s for', nData: 'Data', demo: 'Book a demo', loading: 'Loading Italy',
      prog: ['Italy', 'Po Valley', 'Piacenza Sud', 'The plot'],
      hero: { h: ['Find the right plot', 'Then check <em>every detail</em>'],
        p: 'From 34.7 million parcels in Italy to the one you need.', cue: 'Scroll to fly in' },
      glance: { eb: 'Land Desk at a glance', h: ['One map', 'Two jobs'],
        j: [['Find', 'Look for the plot that fits your brief'], ['Check', 'Analyze every limit on it before you commit']] },
      layers: { eb: 'Find', h: ['All the layers,', 'plus your own'],
        l: ['Motorways', 'Railways', 'HV grid', 'Natura 2000', 'Flood zones', 'PRG zoning', 'Cadastre'], more: '20 more',
        own: 'Your own layer', rule: '10 ha or more, no flood risk, near the grid' },
      area: { eb: 'Find', h: [`${C.pass} parcels`, 'fit the brief'],
        s: [['~15,600', 'parcels within 5 km of the exit', 15600, '~'], [String(C.pass), 'pass every filter', C.pass, ''], [String(C.sites10), 'areas of 10 ha or more', C.sites10, '']],
        n: 'Real data from the cadastre, ISPRA and OpenStreetMap.' },
      check: { t: 'Plot near Piacenza Sud', st: 'Montale, Piacenza (PC)', pill: '12.9 ha',
        rows: [['Zoning', 'Farmland, art. 85. Industrial zone next door', 'Comune di Piacenza, RUE P2.00', 2],
          ['Flood risk', 'Low, outside P2 and P3', 'ISPRA IdroGEO'],
          ['Grid', 'Montale 132 kV substation, next door', 'OpenStreetMap'], ['A1 exit', 'Piacenza Sud, 2.8 km', 'OpenStreetMap'],
          ['Area', '12.9 ha in 3 parcels', 'Agenzia delle Entrate'],
          ['Owners', '2, one of them a company', 'Sample', 1]],
        n: 'Real field, real data. The owners row is a sample.' },
      more: { eb: 'Check', h: ['And there’s more', 'on every plot'],
        tags: ['Slope', 'Heritage', 'Fibre', 'Landslides', 'Land value', 'Soil', 'Planned roads', 'Seismic risk', 'Contamination', 'Solar yield', 'Auctions', 'Old aerial photos', 'Airports', 'Building fees', 'Parcel history', 'Street access'] },
      after: {
        glK: 'Land Desk at a glance',
        glH: 'The map where logistics and data center developers find their next site in Italy <span>and check every limit on it before they commit</span>',
        g1H: 'Look for the plot that fits your brief', g1P: 'Say what you build. Land Desk screens every parcel in the area and keeps the ones that fit.', g1L: 'How Find works',
        g2H: 'Analyze it before you commit', g2P: 'Open a plot and read zoning, flood risk, grid, motorway access and owners on one page, each with its source.', g2L: 'How Check works',
        fH: 'Start with what you build <span>and let the map do the search</span>',
        f1H: 'Your brief becomes the search', f1P: 'Size, distance from the exit, power, risk. Land Desk reads every parcel in the area and keeps the ones that fit.',
        f1C: 'Example search around the A1 exit Piacenza Sud. Real data from the cadastre, ISPRA and OpenStreetMap.',
        f2H: 'All the layers, plus your own', f2P: 'Switch on what matters, then build the layer that follows your brief.',
        cHd: 'Pick a plot <span>and read everything about it on one page</span>',
        c1H: 'One page for every plot', c1P: '12.9 ha with a substation next door and the A1 exit 2.8 km away. Every row says where it comes from.',
        pK: 'What’s inside', pH: 'Four tools on one map <span>from the first search to the report you share</span>', p1T: 'Search by brief',
        pN: 'Example around the A1 exit Piacenza Sud. Real data from the cadastre, ISPRA and OpenStreetMap.',
        rH: 'Your report, ready to share', rP: 'Every row with its source and date.', rD: '21 Dec 2026', rT: 'Due diligence report',
        yK: 'Why Land Desk', yH: 'Every source on one map, <span>every parcel screened against your brief</span>',
        yA: 'The usual way', yB: 'With Land Desk',
        y: [['One plot at a time, from a broker’s list', 'Every parcel in the area, screened at once'],
          ['Cadastre, ISPRA, Terna and the Comune, each on its own portal', 'All the layers on one map, plus your own'],
          ['Zoning rules read PDF by PDF', 'Zoning, flood risk, grid and owners on one page'],
          ['Findings spread across emails and spreadsheets', 'A report with source and date on every row']],
        whoK: 'Who it’s for', whoH: 'Built for the developers <span>who choose where Italy builds next</span>', wL: 'What you screen for',
        logT: 'Logistics developers', logP: 'Close to the exit and out of the water.',
        logR: ['Motorway exits and planned roads', 'Flood and landslide zones', 'PRG zoning, rule by rule', 'The owners behind every parcel'],
        logC: 'Le Mose logistics park, Piacenza',
        dcT: 'Data center developers', dcP: 'Power comes first.',
        dcR: ['Substations and lines from 132 kV', 'Authorised Terna stations', 'Data center grid requests by province', 'Fibre, seismic risk and airports'],
        dcC: 'Montale 132 kV substation, Piacenza',
        srcK: 'Data', srcH: 'Official Italian data, <span>all on one map</span>',
        s1: 'Cadastre and parcels', s2: 'Flood and landslides', s3: 'Grid and planned stations', s4b: 'Comuni', s4: 'PRG zoning rules', s5: 'Base maps', s6: 'Landscape constraints', s7: 'Property values', s8b: 'Registro imprese', s8: 'Owner companies',
        cH: 'Your next site is already on the map', cP: 'Bring your brief and see it live in 30 minutes.',
        fTag: 'Find the right plot in Italy, then check every detail.', fProd: 'Products', fPlans: 'Plans', fGare: 'Tenders', fLogin: 'Log in', fCont: 'Contacts', fPriv: 'Privacy', fTerms: 'Terms',
        fCo: '© 2026 TrustBuild S.r.l., Via Monte delle Gioie 13, 00199 Rome, Italy. VAT no. 18815491008',
        foot: 'Example plot: a real field near Piacenza, shown for illustration. Distances in a straight line. The owners row is sample data. Imagery © Esri, Maxar, Earthstar Geographics. Zoning: Comune di Piacenza, RUE P2.00. Flood zones: ISPRA IdroGEO. Natura 2000: Regione Emilia-Romagna. Cadastre: © Agenzia delle Entrate (CC BY 4.0). Roads, railways and grid: © OpenStreetMap contributors (ODbL). Sky photo: Unsplash.',
      },
      map: { ring: '5 km from the A1 exit', sub: 'Substation', ha: '12.9 ha', exit: 'Piacenza Sud', next: 'next door', prod: 'Productive, art. 77', farm: 'Farmland, art. 85', old: 'Old town' },
    },
    it: {
      skip: 'Salta il film', nFind: 'Trova', nCheck: 'Verifica', nWho: 'Per chi è', nData: 'Dati', demo: 'Prenota una demo', loading: 'Carico l’Italia',
      prog: ['Italia', 'Pianura Padana', 'Piacenza Sud', 'Il terreno'],
      hero: { h: ['Trova il terreno giusto', 'Poi verifica <em>ogni dettaglio</em>'],
        p: 'Da 34,7 milioni di particelle in Italia a quella che ti serve.', cue: 'Scorri per entrare' },
      glance: { eb: 'Land Desk in breve', h: ['Una mappa', 'Due mosse'],
        j: [['Trova', 'Cerca il terreno adatto al tuo brief'], ['Verifica', 'Analizza ogni vincolo prima di impegnarti']] },
      layers: { eb: 'Trova', h: ['Tutti i layer,', 'più il tuo'],
        l: ['Autostrade', 'Ferrovie', 'Rete AT', 'Natura 2000', 'Alluvioni', 'PRG', 'Catasto'], more: 'altri 20',
        own: 'Il tuo layer', rule: 'Almeno 10 ha, niente alluvioni, vicino alla rete' },
      area: { eb: 'Trova', h: [`${C.pass} particelle`, 'rispettano il brief'],
        s: [['~15.600', 'particelle entro 5 km dal casello', 15600, '~'], [String(C.pass), 'superano tutti i filtri', C.pass, ''], [String(C.sites10), 'aree da 10 ha o più', C.sites10, '']],
        n: 'Dati reali da catasto, ISPRA e OpenStreetMap.' },
      check: { t: 'Terreno vicino a Piacenza Sud', st: 'Montale, Piacenza (PC)', pill: '12,9 ha',
        rows: [['Urbanistica', 'Agricolo, art. 85. Zona produttiva accanto', 'Comune di Piacenza, RUE P2.00', 2],
          ['Alluvione', 'Rischio basso, fuori da P2 e P3', 'ISPRA IdroGEO'],
          ['Rete', 'Cabina primaria Montale 132 kV, accanto', 'OpenStreetMap'], ['Casello A1', 'Piacenza Sud, 2,8 km', 'OpenStreetMap'],
          ['Superficie', '12,9 ha in 3 particelle', 'Agenzia delle Entrate'],
          ['Proprietari', '2, di cui una società', 'Esempio', 1]],
        n: 'Terreno reale, dati reali. La riga proprietari è un esempio.' },
      more: { eb: 'Verifica', h: ['E c’è molto altro', 'su ogni terreno'],
        tags: ['Pendenza', 'Beni culturali', 'Fibra', 'Frane', 'Valore del terreno', 'Suolo', 'Strade previste', 'Rischio sismico', 'Siti contaminati', 'Resa solare', 'Aste', 'Foto aeree storiche', 'Aeroporti', 'Oneri', 'Storia catastale', 'Accesso stradale'] },
      after: {
        glK: 'Land Desk in breve',
        glH: 'La mappa dove chi sviluppa logistica e data center trova il prossimo sito in Italia <span>e ne verifica ogni vincolo prima di impegnarsi</span>',
        g1H: 'Cerca il terreno adatto al tuo brief', g1P: 'Di’ cosa costruisci. Land Desk legge ogni particella della zona e tiene quelle giuste.', g1L: 'Come funziona Trova',
        g2H: 'Analizzalo prima di impegnarti', g2P: 'Apri un terreno e leggi urbanistica, rischio alluvione, rete, casello e proprietari in una pagina, ognuno con la sua fonte.', g2L: 'Come funziona Verifica',
        fH: 'Parti da quello che costruisci <span>e lascia la ricerca alla mappa</span>',
        f1H: 'Il tuo brief diventa la ricerca', f1P: 'Superficie, distanza dal casello, rete, rischio. Land Desk legge ogni particella della zona e tiene quelle giuste.',
        f1C: 'Ricerca d’esempio intorno al casello A1 Piacenza Sud. Dati reali da catasto, ISPRA e OpenStreetMap.',
        f2H: 'Tutti i layer, più il tuo', f2P: 'Accendi quello che conta, poi crea il layer che segue il tuo brief.',
        cHd: 'Scegli un terreno <span>e leggi tutto in una pagina</span>',
        c1H: 'Una pagina per ogni terreno', c1P: '12,9 ha con la cabina primaria accanto e il casello A1 a 2,8 km. Ogni riga dice da dove arriva.',
        pK: 'Cosa c’è dentro', pH: 'Quattro strumenti su una mappa <span>dalla prima ricerca al report da condividere</span>', p1T: 'Ricerca da brief',
        pN: 'Esempio intorno al casello A1 Piacenza Sud. Dati reali da catasto, ISPRA e OpenStreetMap.',
        rH: 'Il tuo report, pronto da condividere', rP: 'Ogni riga con fonte e data.', rD: '21 dic 2026', rT: 'Report di due diligence',
        yK: 'Perché Land Desk', yH: 'Tutte le fonti su una mappa, <span>ogni particella confrontata con il tuo brief</span>',
        yA: 'Il metodo solito', yB: 'Con Land Desk',
        y: [['Un terreno alla volta, dalla lista di un mediatore', 'Tutte le particelle della zona, filtrate in una volta'],
          ['Catasto, ISPRA, Terna e Comune, ognuno sul suo portale', 'Tutti i layer su una mappa, più il tuo'],
          ['Norme urbanistiche lette PDF per PDF', 'Urbanistica, alluvioni, rete e proprietari in una pagina'],
          ['Risultati sparsi tra email e fogli Excel', 'Un report con fonte e data su ogni riga']],
        whoK: 'Per chi è', whoH: 'Pensato per chi sceglie <span>dove l’Italia costruirà domani</span>', wL: 'Cosa guardi',
        logT: 'Chi sviluppa logistica', logP: 'Vicino al casello e lontano dall’acqua.',
        logR: ['Caselli e strade previste', 'Aree a rischio alluvione e frana', 'PRG, norma per norma', 'I proprietari di ogni particella'],
        logC: 'Polo logistico Le Mose, Piacenza',
        dcT: 'Chi sviluppa data center', dcP: 'Prima viene la rete.',
        dcR: ['Cabine e linee da 132 kV', 'Stazioni Terna autorizzate', 'Richieste di connessione dei data center per provincia', 'Fibra, rischio sismico e aeroporti'],
        dcC: 'Cabina primaria Montale 132 kV, Piacenza',
        srcK: 'Dati', srcH: 'I dati ufficiali italiani, <span>tutti su una mappa</span>',
        s1: 'Catasto e particelle', s2: 'Alluvioni e frane', s3: 'Rete e nuove stazioni', s4b: 'Comuni', s4: 'Norme dei PRG', s5: 'Cartografia di base', s6: 'Vincoli paesaggistici', s7: 'Valori immobiliari', s8b: 'Registro imprese', s8: 'Società proprietarie',
        cH: 'Il tuo prossimo sito è già sulla mappa', cP: 'Porta il tuo brief e guardalo dal vivo in 30 minuti.',
        fTag: 'Trova il terreno giusto in Italia, poi verifica ogni dettaglio.', fProd: 'Prodotti', fPlans: 'Piani', fGare: 'Gare', fLogin: 'Accedi', fCont: 'Contatti', fPriv: 'Privacy', fTerms: 'Termini',
        fCo: '© 2026 TrustBuild S.r.l., Via Monte delle Gioie 13, 00199 Roma. P. IVA 18815491008',
        foot: 'Terreno d’esempio: un campo reale vicino a Piacenza, mostrato a scopo illustrativo. Distanze in linea d’aria. La riga proprietari è un dato d’esempio. Immagini © Esri, Maxar, Earthstar Geographics. Urbanistica: Comune di Piacenza, RUE P2.00. Aree alluvionali: ISPRA IdroGEO. Natura 2000: Regione Emilia-Romagna. Catasto: © Agenzia delle Entrate (CC BY 4.0). Strade, ferrovie e rete: © contributori OpenStreetMap (ODbL). Foto del cielo: Unsplash.',
      },
      map: { ring: '5 km dal casello A1', sub: 'Cabina primaria', ha: '12,9 ha', exit: 'Piacenza Sud', next: 'accanto', prod: 'Produttivo, art. 77', farm: 'Agricolo, art. 85', old: 'Centro storico' },
    },
  };
  let LANG = (Q.get('lang') || localStorage.getItem('ld-lang') || (navigator.language || 'en')).slice(0, 2) === 'it' ? 'it' : 'en';
  const T = () => COPY[LANG];
  const nf = () => new Intl.NumberFormat(LANG === 'it' ? 'it-IT' : 'en-US');

  /* ---------------- beats ---------------- */
  // Six screens: the hero, the two jobs at a glance, two on Find, two on Check
  const BEATS = [
    { id: 'hero', a: -1, b: RM ? .087 : .052, anchor: 0, len: 1500 },
    { id: 'glance', a: .088, b: .128, anchor: .11, len: 1500 },
    { id: 'layers', a: .285, b: .5, anchor: .492, len: 1200 },
    { id: 'area', a: .525, b: .635, anchor: .6, len: 2200 },
    { id: 'check', a: .75, b: .865, anchor: .85, len: 1800 },
    { id: 'more', a: .88, b: 9, anchor: .93, len: 2600 },
  ];
  const LAYER_ON = [.298, .32, .342, .364, .386, .408, .437, .465];
  const PLS = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2v10M2 7h10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  const LYR = ['mw', 'rail', 'hv', 'n2k', 'flood', 'prg', 'cad'];
  const ARR = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const lines = (arr, d0 = 80, step = 90) => arr.map((t, i) => `<span class="ln"><span class="a" data-k="ln" data-d="${d0 + i * step}">${t}</span></span>`).join('');
  const eb = (t, n) => `<p class="eyebrow a" data-d="0">${n ? `<b>${n}</b>` : ''}${t}</p>`;

  function beatHTML(id) {
    const t = T();
    switch (id) {
      case 'hero': return `<h1 class="t" id="film-title">${lines(t.hero.h, 60, 110)}</h1>
        <p class="lede a" data-d="420">${t.hero.p}</p>
        <div class="ctas a hit" data-d="560"><a class="btn" href="#demo">${t.demo}${ARR}</a></div>`;
      case 'glance': return `${eb(t.glance.eb)}<h2 class="t">${lines(t.glance.h)}</h2>
        <div class="card a" data-d="260"><ol class="jobs">${t.glance.j.map((j, i) => `<li class="a" data-d="${400 + i * 240}"><b>${i + 1}</b><div><strong>${j[0]}</strong><p>${j[1]}</p></div></li>`).join('')}</ol></div>`;
      case 'layers': return `${eb(t.nFind, 1)}<h2 class="t">${lines(t.layers.h)}</h2>
        <div class="card a" data-d="260"><ul class="layers">${t.layers.l.map((l, i) => `<li data-sw="${i}"><i class="swc ${LYR[i]}"></i><span>${l}</span><b class="sw"></b></li>`).join('')}<li class="plus"><i class="swc">${PLS}</i><span>${t.layers.more}</span></li></ul>
        <div class="own" data-sw="7"><i>${PLS}</i><div><strong>${t.layers.own}</strong><p>${t.layers.rule}</p></div><b class="sw"></b></div></div>`;
      case 'area': return `${eb(t.nFind, 1)}<h2 class="t">${lines(t.area.h)}</h2>
        <div class="card a" data-d="320"><ul class="stats">${t.area.s.map((s, i) => `<li class="${i === 1 ? 'hi' : ''}"><b data-count="${s[2]}" data-pre="${s[3]}" data-d="${450 + i * 260}">${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ul>
        <p class="note">${t.area.n}</p></div>`;
      case 'check': return `${eb(t.nCheck, 2)}<div class="card a" data-d="120" style="margin-top:0"><div class="plot-h"><div><h3>${t.check.t}</h3><p>${t.check.st}</p></div><b class="ha">${t.check.pill}</b></div>
        <ul class="rows">${t.check.rows.map((r, i) => `<li class="a${r[3] === 2 ? ' flag' : ''}" data-d="${320 + i * 150}"><span class="k">${r[0]}</span><span class="v">${r[1]}<span class="s${r[3] === 1 ? ' smp' : ''}">${r[2]}</span></span></li>`).join('')}</ul>
        <p class="note">${t.check.n}</p></div>`;
      case 'more': return `${eb(t.nCheck, 2)}<h2 class="t">${lines(t.more.h)}</h2><ul class="sr">${t.more.tags.map(x => `<li>${x}</li>`).join('')}</ul>`;
    }
  }
  const beatsEl = document.getElementById('beats'), cueEl = document.getElementById('cue');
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
      b.typed = el.querySelector('[data-type]');
      b.counts = [...el.querySelectorAll('[data-count]')];
      b.sw = [...el.querySelectorAll('[data-sw]')];
      b.last = -1;
    }
  }
  // Entrance plays forward once (act 0→1). Leaving never rewinds it: the whole beat
  // fades and lifts out (vis 1→0), then resets. The next beat waits for the old one.
  function updateBeats(p, dt) {
    const leaving = BS.some(b => !(p >= b.a && p < b.b) && b.vis > 0);
    for (const b of BS) {
      const on = p >= b.a && p < b.b;
      if (RM) { b.act = b.vis = on ? 1 : 0; }
      // the headline never moves: it holds its place and dissolves with the scroll as the camera enters the cloud
      else if (b.id === 'hero') { b.vis = Math.min(b.vis + dt / .22, 1 - ss(.016, .04, p)); b.act = Math.min(1, b.act + dt * 1000 / b.len); }
      else if (on) {
        if (b.vis > 0 || !leaving) {
          b.vis = Math.min(1, b.vis + dt / .22);
          b.act = Math.min(1, b.act + dt * 1000 / b.len);
        }
      } else if (b.vis > 0) {
        b.vis = Math.max(0, b.vis - dt / .42);
        if (b.vis === 0) b.act = 0;
      } else b.act = 0;
      const a = b.act, v = b.vis;
      if (a === b.last && v === b.lastV && !b.sw.length) continue;
      b.last = a; b.lastV = v;
      b.el.classList.toggle('live', v > 0.001);
      b.el.setAttribute('aria-hidden', v * a > 0.5 ? 'false' : 'true');
      b.el.style.opacity = v;
      b.el.style.translate = on || b.id === 'hero' ? '0 0' : `0 ${-(1 - easeOut(v)) * 22}px`;
      const tt = a * b.len;
      for (const it of b.items) {
        const e = easeOut((tt - it.d) / (it.k === 'ln' ? 900 : 650));
        if (it.k === 'ln') it.n.style.transform = `translate3d(0,${(1 - e) * 108}%,0)`;
        else if (it.k === 'pop') { it.n.style.opacity = e; it.n.style.transform = `translate3d(0,${(1 - e) * 8}px,0) scale(${.92 + .08 * e})`; }
        else { it.n.style.opacity = e; it.n.style.transform = `translate3d(0,${(1 - e) * 16}px,0)`; }
      }
      if (b.typed) {
        const s = b.typed.dataset.type; const n = Math.round(clamp((tt - 650) / (1550 / s.length) / s.length) * s.length);
        if (b.typed.textContent.length !== n) b.typed.textContent = s.slice(0, n);
      }
      b.sw.forEach((s, i) => s.classList.toggle('on', (RM ? b.anchor : p) > LAYER_ON[i]));
      for (const c of b.counts) {
        const v = +c.dataset.count, d = +c.dataset.d; const e = easeOut((tt - d) / 1100);
        const txt = c.dataset.pre + nf().format(Math.round(v * e / (v > 1000 ? 100 : 1)) * (v > 1000 ? 100 : 1));
        if (c.textContent !== txt) c.textContent = txt;
      }
    }
    // the scroll cue sits at the foot of the hero and leaves with it
    const h = BS[0]; cueEl.style.opacity = RM ? h.vis : h.vis * easeOut((h.act * h.len - 760) / 650);
  }

  /* ---------------- i18n for static parts ---------------- */
  function applyLang(l) {
    LANG = l; try { localStorage.setItem('ld-lang', l); } catch (e) { /* private mode */ }
    document.documentElement.lang = l;
    const t = T();
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    document.querySelectorAll('[data-i18n]').forEach(n => { const k = n.dataset.i18n; const v = t[k] ?? t.after[k]; if (v != null) n.textContent = v; });
    document.querySelectorAll('[data-i18n-html]').forEach(n => { n.innerHTML = t.after[n.dataset.i18nHtml]; });
    document.querySelectorAll('img[data-img]').forEach(n => { const u = `assets/${n.dataset.img}-${l}.webp`; if (n.getAttribute('src') !== u) n.src = u; });
    cueEl.firstElementChild.textContent = t.hero.cue;
    document.getElementById('hLbl').innerHTML = t.prog.map(s => `<span>${s}</span>`).join('');
    renderPage();
    buildBeats(); framePortrait();
    for (const b of BS) b.last = -1;
    updateBeats(pS, 0);
    dirty = true;
  }

  /* ---------------- the page after the film: lists that follow the language ---------------- */
  function renderPage() {
    const t = T(), a = t.after, $ = id => document.getElementById(id), li = x => `<li>${x}</li>`;
    $('shT').textContent = t.check.t;
    $('shR').innerHTML = t.check.rows.slice(0, 4).map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td></tr>`).join('');
    $('cmp').innerHTML = `<p class="c-a c-h">${a.yA}</p><p class="c-b c-h">${a.yB}</p>` + a.y.map(r => `<p class="c-a">${r[0]}</p><p class="c-b">${r[1]}</p>`).join('');
    $('logR').innerHTML = a.logR.map(li).join(''); $('dcR').innerHTML = a.dcR.map(li).join('');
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
  const PRG = { c: W([9.745, 45.047]), at: { prod: W([9.7555, 45.0375]), farm: W([9.79, 45.079]), old: W([9.692, 45.052]) } };
  const RING = circle(TOLL, 5 * KM, 120);
  const CITIES = G.cities.map(c => ({ n: c.n, w: W(c.c) }));
  const PHONE_PINS = ['Piacenza', 'Genova', 'Firenze', 'Roma'];
  const PLOT_TOP = (() => { let x = 0, y = 0, n = PLOT.length / 2 - 1; for (let i = 0; i < n; i++) { x += PLOT[2 * i]; y += PLOT[2 * i + 1]; } return [x / n, y / n]; })();
  const PLOT_HA = (() => { let e = 0; for (let i = 2; i < PLOT.length; i += 2) if (PLOT[i] > PLOT[e]) e = i; return [(PLOT_TOP[0] + PLOT[e]) / 2, (PLOT_TOP[1] + PLOT[e + 1]) / 2]; })();
  let NAVY = 96;
  let plotLen = 0; for (let i = 2; i < PLOT.length; i += 2) plotLen += Math.hypot(PLOT[i] - PLOT[i - 2], PLOT[i + 1] - PLOT[i - 1]);

  /* ---------------- camera path ---------------- */
  // p, Z, fx, fy, pitch, bearing  (desktop 1440x900 reference)
  const KEYS = [
    [0.000, 5.75, .43, .27, 0, 0],
    [0.060, 5.98, .45, .29, 0, 0],
    [0.090, 6.16, .53, .32, 0, 0],
    [0.130, 6.50, .68, .37, 0, 0],
    [0.255, 8.05, .66, .46, 0, 0],
    [0.285, 8.60, .66, .48, 2, -1],
    [0.340, 9.75, .66, .51, 8, -3],
    [0.400, 11.45, .68, .56, 14, -5],
    [0.430, 12.02, .70, .59, 16, -6],
    [0.460, 12.30, .69, .59, 18, -7],
    [0.500, 12.62, .66, .57, 23, -8],
    [0.525, 12.80, .65, .56, 27, -9],
    [0.635, 13.45, .63, .57, 36, -12],
    [0.725, 15.00, .62, .61, 48, -15],
    [0.750, 15.35, .62, .62, 51, -15],
    [0.865, 16.00, .63, .65, 56, -25],
    [0.900, 16.04, .69, .60, 56, -28],
    [0.945, 16.10, .69, .58, 57, -31],
    [1.000, 16.30, .62, .66, 60, -36],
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
  const KF = [1, 2, 3, 4, 5].map(j => mono(KX, KEYS.map(k => k[j])));
  const FOC = 3; // 1 / tan(fov/2), fov 36.87°

  function camera(p, vw, vh) {
    let [Z, fx, fy, pitch, bearing] = KF.map(f => f(p));
    const Zr = Z;
    Z += clamp(0.5 * Math.log2(vw * vh / (1440 * 900)), -1.6, 0.6);
    let tg = [0, 0];
    if (vw / vh < 0.85) {
      // Phones: the subject sits in the middle of the map left free between the header and the copy.
      // While the 5 km search area is on screen the camera aims at its centre and holds a zoom that shows all of it.
      fx = 0.5; pitch *= 0.9;
      fy = PF ? PF.fy(p) : 0.2 + (fy - 0.36) * 0.12 + 0.2 * (1 - ss(.075, .165, p));
      if (PF) {
        const x = Z - PF.zfit, k = ss(.40, .48, p) * (1 - ss(.635, .70, p));
        Z -= .5 * (x + Math.sqrt(x * x + .03)) * (1 - ss(.63, .705, p));
        tg = [TOLL[0] * k, TOLL[1] * k];
      }
    }
    else if (vw < 1100) { fx = 0.5 + (fx - 0.5) * 1.25; }
    const s = 2 ** (17 - Z), D = (vh / 2) * s * FOC, th = pitch * DEG, b = bearing * DEG;
    const c = mk([0, 0], D, th, b, vw, vh);
    const g = unproject(c, fx * vw, fy * vh);
    const cam = mk([tg[0] - g[0], tg[1] - g[1]], D, th, b, vw, vh);
    cam.Z = Z; cam.Zr = Zr; cam.s = s; cam.pitch = pitch; cam.bearing = bearing;
    return cam;
  }
  let PF = null, scrimC = '', ringAt = -1;
  function framePortrait() {
    PF = null;
    if (!(vw / vh < 0.85) || !BS[1].el) return;
    const xs = [0, .075], ys = [.39, .39], cs = [.5, .5]; let free = vh * .4;
    for (const b of BS) {
      if (b.id === 'hero') continue;
      const top = b.el.offsetTop, f = clamp((NAVY + top) / 2 / vh, .19, .46);
      if (b.id === 'area') free = top - NAVY;
      xs.push(b.a + .012, Math.min(b.b, 1) - .008); ys.push(f, f); cs.push(top / vh, top / vh);
    }
    const r = Math.max(90, Math.min(.42 * vw, free / 2 / .86 - 14));
    PF = { fy: mono(xs, ys), ct: mono(xs, cs), zfit: 17 - Math.log2(5 * KM / r) };
  }
  function mk(Tg, D, th, b, vw, vh) {
    const sb = Math.sin(b), cb = Math.cos(b), st = Math.sin(th), ct = Math.cos(th);
    const f = [sb, cb];
    const e = [Tg[0] - f[0] * D * st, Tg[1] - f[1] * D * st, D * ct];
    const r = [cb, -sb, 0];
    const k = [-f[0] * st, -f[1] * st, ct];
    const u = [k[1] * r[2] - k[2] * r[1], k[2] * r[0] - k[0] * r[2], k[0] * r[1] - k[1] * r[0]];
    const near = D * 0.05, far = D * 60, asp = vw / vh;
    const V = [r[0], u[0], k[0], 0, r[1], u[1], k[1], 0, r[2], u[2], k[2], 0,
      -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]), -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), -(k[0] * e[0] + k[1] * e[1] + k[2] * e[2]), 1];
    const P = [FOC / asp, 0, 0, 0, 0, FOC, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    const VP = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let v = 0; for (let q = 0; q < 4; q++) v += P[q * 4 + j] * V[i * 4 + q]; VP[i * 4 + j] = v; }
    return { T: Tg, D, e, r, u, k, f, vw, vh, VP, near };
  }
  function unproject(c, sx, sy) {
    const xn = (sx - c.vw / 2) / (FOC * c.vh / 2), yn = -(sy - c.vh / 2) / (FOC * c.vh / 2);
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
    return [c.vw / 2 + x * sc, c.vh / 2 - y * sc, -z];
  }

  /* ---------------- layer schedule (scroll-linked) ---------------- */
  function layers(p) {
    return {
      mw: ss(.295, .315, p) * (1 - .85 * ss(.64, .72, p)),
      mwR: ss(.297, .42, p) * 700,
      rail: ss(.318, .345, p) * (1 - .55 * ss(.40, .42, p)) * (1 - ss(.49, .54, p)),
      hvl: ss(.34, .372, p) * (1 - .4 * ss(.40, .42, p)) * (1 - ss(.66, .72, p)),
      n2k: ss(.362, .39, p) * (1 - .55 * ss(.405, .43, p)) * (1 - ss(.50, .54, p)),
      flood: ss(.384, .405, p) * (1 - .8 * ss(.41, .44, p)) * (1 + .8 * ss(.50, .54, p)) * (1 - .55 * ss(.72, .80, p)),
      prg: (1 - .68 * ss(.458, .488, p)) * (1 - ss(.505, .54, p)),
      prgR: ss(.406, .448, p),
      grid: ss(.345, .37, p),
      hvRings: ss(.468, .50, p) * (1 - ss(.60, .66, p)),
      lines: ss(.435, .458, p) * (1 - .45 * ss(.50, .56, p)) * (1 - .7 * ss(.72, .80, p)),
      scan: ss(.46, .497, p),
      ring: ss(.466, .50, p) * (1 - ss(.65, .71, p)),
      match: ss(.464, .49, p) * (1 - .82 * ss(.645, .71, p)),
      outline: ss(.645, .705, p),
      extrude: ss(.70, .785, p),
      power: ss(.71, .785, p),
      subCall: ss(.785, .82, p) * (1 - ss(.868, .885, p)),
      tollArc: ss(.81, .86, p) * (1 - ss(.868, .885, p)),
      cities: ss(.075, .11, p) * (1 - ss(.2, .27, p)),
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
  uniform sampler2D uF9, uF12, uA, uP; uniform vec4 uR9, uR12, uRA, uRP; uniform vec2 uS9, uS12, uSA, uSP, uPrgC;
  uniform float uFlood, uLines, uMatch, uPrg, uPrgR, uLineR, uScanR, uScanGlow, uPxU, uHasA, uHas12; uniform vec2 uToll;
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
    float hz = smoothstep(.55,.8,f), p1 = smoothstep(.12,.3,f)*(1.-hz);
    float hs = (vW.x + vW.y)/(uPxU*10.);
    float hatch = smoothstep(.72,.9,abs(fract(hs)-.5)*2.);
    over(col, al, vec3(.15,.45,1.), uFlood*(hz*(.34+.32*hatch) + p1*.10));
    // zoning plan: opens from the centre of the comune
    vec2 up = uvOf(uRP); vec4 Pz = texture(uP, up);
    float dP = distance(vW, uPrgC), pin = 1. - smoothstep(uPrgR*.93, uPrgR, dP);
    float chroma = max(max(Pz.r,Pz.g),Pz.b) - min(min(Pz.r,Pz.g),Pz.b);
    float pa = Pz.a*inb(up,uSP,4.)*uPrg*pin;
    over(col, al, Pz.rgb, pa*mix(.62,.80,smoothstep(.2,.6,chroma)));
    over(col, al, vec3(1.), exp(-pow((dP-uPrgR)/(uPxU*9.), 2.))*uPrg*Pz.a*.8);
    float dT = distance(vW, uToll);
    float inside = 1. - smoothstep(uScanR-260., uScanR, dT);
    float boost = mix(1.,4.,clamp(lodA/2.5,0.,1.));
    float la = clamp(A.r*boost,0.,1.)*wa*(1.-smoothstep(uLineR-260.,uLineR,dT))*uLines*(1.-smoothstep(3.2,4.6,lodA));
    float m = A.g;
    float strong = smoothstep(.6,.9,m), weak = smoothstep(.2,.45,m)*(1.-strong);
    over(col, al, vec3(.918,.345,.047), uMatch*wa*inside*(weak*.42 + strong*.74));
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
    progO = prog(VS, FS_OVER, 'uRect uVP uF9 uF12 uA uR9 uR12 uRA uS9 uS12 uSA uFlood uLines uMatch uScanR uScanGlow uPxU uHasA uHas12 uToll uP uRP uSP uPrg uPrgR uPrgC uLineR');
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
  let vw = 0, vh = 0, dpr = 1, PORTRAIT = false;
  function resize() {
    vw = stage.clientWidth; vh = stage.clientHeight; PORTRAIT = vw / vh < 0.85; NAVY = vw < 820 ? 82 : 96;
    dpr = Math.min(window.devicePixelRatio || 1, vw < 820 ? 1.75 : 2);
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
    if ((L.flood > 0.002 || L.prg * L.prgR > 0.002 || L.lines > 0.002 || L.match > 0.002) && FL[9].tex) {
      gl.useProgram(progO.p); const o = progO.u;
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniformMatrix4fv(o.uVP, false, cam.VP);
      bindTex(0, FL[9].tex); bindTex(1, FL[12].tex); bindTex(2, AR.tex); bindTex(3, ZN.tex);
      gl.uniform1i(o.uF9, 0); gl.uniform1i(o.uF12, 1); gl.uniform1i(o.uA, 2); gl.uniform1i(o.uP, 3);
      gl.uniform4f(o.uRP, ...ZN.rect); gl.uniform2f(o.uSP, ZN.w, ZN.h); gl.uniform2f(o.uPrgC, PRG.c[0], PRG.c[1]);
      gl.uniform1f(o.uPrg, ZN.tex && L.prgR > .001 ? L.prg : 0); gl.uniform1f(o.uPrgR, L.prgR * 14.5 * KM); gl.uniform1f(o.uLineR, ss(.434, .47, p) * 5.25 * KM);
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
  const SLOTS = [[-.135, -.375], [.01, -.405], [.165, -.36], [-.175, -.275], [-.045, -.30], [.095, -.27], [.23, -.265], [-.15, -.175], [.195, -.165], [-.185, -.07], [.225, -.06], [-.175, .045], [.215, .05], [-.13, .165], [.02, .235], [.18, .16]];
  const SLOTS_M = [[-.28, -.115], [.22, -.12], [-.31, -.05], [.32, -.045], [-.3, .055], [.31, .06], [-.2, .115], [.17, .12], [-.27, .175], [.1, .18]];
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
    // cities, seen from above the clouds
    if (L.cities > 0.01) {
      for (const c of CITIES) {
        if (PORTRAIT && !PHONE_PINS.includes(c.n)) continue; // a phone is too narrow for every label
        const q = proj(cam, c.w[0], c.w[1]); if (!q || q[1] > (PORTRAIT ? vh * .4 : vh - 96)) continue;
        if (c.n === 'Piacenza') {
          const ph = (time * .6) % 1;
          ctx.globalAlpha = L.cities;
          ctx.strokeStyle = `rgba(234,88,12,${1 - ph})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(q[0], q[1], 6 + ph * 26, 0, 7); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, 7); ctx.fill();
          ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.arc(q[0], q[1], 4.6, 0, 7); ctx.fill();
          ctx.globalAlpha = 1;
          label(q[0] + 14, q[1], c.n, { alpha: L.cities, size: 11, bg: '#EA580C', color: '#fff' });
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
    // Natura 2000
    if (L.n2k > .01) {
      ctx.globalAlpha = L.n2k;
      for (const f of N2K) {
        ctx.beginPath();
        for (const r of f.r) { let pen = false; for (let i = 0; i < r.length; i += 2) { const q = proj(cam, r[i], r[i + 1]); if (!q) { pen = false; continue; } if (pen) ctx.lineTo(q[0], q[1]); else { ctx.moveTo(q[0], q[1]); pen = true; } } ctx.closePath(); }
        ctx.fillStyle = 'rgba(34,197,94,.42)'; ctx.fill('evenodd'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = '#15803D'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // railways
    if (L.rail > .01) {
      const R = lerp(2, 60, L.rail > .99 ? 1 : ss(.318, .35, p));
      for (const r of RAIL) {
        ctx.globalAlpha = L.rail; ctx.lineCap = 'butt';
        pathWorld(cam, r.a, 0, R, r.d); ctx.strokeStyle = '#0A0A0A'; ctx.lineWidth = 4.2; ctx.stroke();
        ctx.setLineDash([9, 9]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'round';
      }
      ctx.globalAlpha = 1;
    }
    // regional HV lines
    if (L.hvl > .01) {
      const R = 60 * ss(.338, .378, p);
      ctx.globalAlpha = L.hvl;
      for (const l of HVL) { pathWorld(cam, l.a, 0, R, l.d); ctx.strokeStyle = 'rgba(10,10,10,.62)'; ctx.lineWidth = l.kv >= 380 ? 5 : 3.9; ctx.stroke(); }
      for (const l of HVL) { pathWorld(cam, l.a, 0, R, l.d); ctx.strokeStyle = '#FFD60A'; ctx.lineWidth = l.kv >= 380 ? 3 : 2.1; ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    // motorways: region-wide, revealed outward from the plot; near detail when close
    const nearT = ss(11.8, 12.8, cam.Z);
    if (L.mw > 0.01) {
      const ra = L.mw * (1 - nearT);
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
    // HV grid: lines + substations + 2 km rings
    if (L.grid > 0.01 && cam.Z > 9.3) {
      const ga = L.grid * ss(9.3, 10.2, cam.Z);
      ctx.globalAlpha = ga * L.power;
for (const l of POWER) { if (L.power < .01) break; pathWorld(cam, l.a); ctx.strokeStyle = 'rgba(10,10,10,.6)'; ctx.lineWidth = 4.2; ctx.stroke(); ctx.strokeStyle = '#FFD60A'; ctx.lineWidth = l.kv >= 380 ? 2.8 : 2.3; ctx.stroke(); }
      if (L.hvRings > 0.01) {
        ctx.globalAlpha = L.hvRings * .8; ctx.setLineDash([3, 5]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
        for (const r of HVRINGS) { pathWorld(cam, r); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
      const used = [];
      for (const s of HV) {
        const q = proj(cam, s.c[0], s.c[1]); if (!q) continue;
        const m = s.n === 'Montale';
        ctx.globalAlpha = ga * (m ? 1 : (1 - .75 * ss(.64, .72, p)));
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q[0], q[1], 8, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.moveTo(q[0] + 1, q[1] - 5); ctx.lineTo(q[0] - 3, q[1] + 1); ctx.lineTo(q[0], q[1] + 1); ctx.lineTo(q[0] - 1, q[1] + 5); ctx.lineTo(q[0] + 3, q[1] - 1); ctx.lineTo(q[0], q[1] - 1); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        if (cam.Z > 11.4 && L.subCall < .01 && L.hvRings > .05 && q[1] > NAVY && !used.some(u => Math.abs(u[0] - q[0]) < 70 && Math.abs(u[1] - q[1]) < 20)) { used.push(q); label(q[0] + 4, q[1], `${s.kv} kV`, { alpha: ga * L.hvRings, size: 10 }); }
      }
    }
    // zoning labels
    const zl = L.prgR * (1 - ss(.455, .47, p));
    if (zl > .4) for (const [k, col] of [['prod', '#C500FF'], ['farm', '#FFFFCF'], ['old', '#CD8966']]) {
      const q = proj(cam, PRG.at[k][0], PRG.at[k][1]);
      if (q && q[1] > NAVY && q[1] < vh - 40) label(q[0], q[1], t[k], { align: 'center', bg: '#F6F3ED', sw: col, size: PORTRAIT ? 9 : 10.5, alpha: ss(.4, .95, zl) });
    }
    // toll + 5 km ring
    if (L.mw > 0.01 && cam.Z > 9.4) {
      const q = proj(cam, TOLL[0], TOLL[1]);
      if (q) {
        const a = ss(9.4, 10.2, cam.Z);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#EA580C'; rr(q[0] - 13, q[1] - 10, 26, 20, 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 11px "Space Grotesk", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('A1', q[0], q[1] + .5); ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
        if (L.tollArc < .3 && q[1] > NAVY && p < .8) label(q[0] + 8, q[1], t.exit, { alpha: a * (1 - L.tollArc / .3) * (1 - ss(.40, .415, p) * (1 - ss(.46, .475, p))), size: 10.5 });
      }
    }
    if (L.ring > 0.01) {
      ctx.globalAlpha = L.ring; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -time * 14;
      pathWorld(cam, RING); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.5; ctx.stroke(); ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.setLineDash([]);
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
      // parcels inside (top face)
      if (L.extrude > .3) {
        ctx.globalAlpha = ss(.3, .9, L.extrude) * .8; ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1;
        for (const pc of PARCELS) { pathWorld(cam, pc, hgt); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.shadowColor = 'rgba(234,88,12,.55)'; ctx.shadowBlur = 12;
      partial(cam, PLOT, easeIO(L.outline), hgt); ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 4; ctx.stroke();
      ctx.restore();
      partial(cam, PLOT, easeIO(L.outline), hgt); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
      if (L.extrude > .55) pin(cam, PLOT_HA[0], PLOT_HA[1], hgt, t.ha, { up: PORTRAIT ? 34 : 54, bg: '#EA580C', color: '#fff', dot: '#fff', alpha: ss(.55, 1, L.extrude) * (1 - ss(.866, .88, p) * (1 - ss(.948, .96, p))) });
    }
    // substation callout
    if (L.subCall > 0.01) {
      ctx.globalAlpha = L.subCall;
      pathWorld(cam, SUBPOLY); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.globalAlpha = 1;
      if (PORTRAIT) pin(cam, SUBC[0], SUBC[1], 0, '132 kV', { up: 26, left: 1, alpha: L.subCall });
      else pin(cam, SUBC[0], SUBC[1], 0, `${t.sub}, 132 kV`, { up: 120, alpha: L.subCall });
    }
    // line to the A1 exit: low arc from the plot to the toll, labels kept on screen
    if (L.tollArc > 0.01) {
      const hgt = easeOut(L.extrude) * 34, dist = Math.hypot(TOLL[0] - PLOT_TOP[0], TOLL[1] - PLOT_TOP[1]);
      const N = 80, pts = [];
      for (let i = 0; i <= N; i++) { const s = i / N; pts.push([lerp(PLOT_TOP[0], TOLL[0], s), lerp(PLOT_TOP[1], TOLL[1], s), lerp(hgt, 0, s) + 4 * s * (1 - s) * dist * .045]); }
      const k = easeIO(L.tollArc);
      ctx.beginPath(); let pen = false, lastOn = null;
      for (let i = 0; i <= N * k; i++) {
        const q = proj(cam, ...pts[i]); if (!q) { pen = false; continue; }
        if (pen) ctx.lineTo(q[0], q[1]); else { ctx.moveTo(q[0], q[1]); pen = true; }
        if (q[1] > (PORTRAIT ? NAVY + 34 : vh * .2) && q[0] > 0 && q[0] < vw) lastOn = q;
      }
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6;
      ctx.setLineDash([2, 7]); ctx.lineDashOffset = -time * 22; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      if (lastOn && k > .35) {
        const txt = `A1 ${t.exit}, ${LANG === 'it' ? '2,8 km' : '2.8 km'}`;
        ctx.save(); ctx.font = '600 13px "Space Grotesk", system-ui, sans-serif'; const tw = ctx.measureText(txt).width + 18; ctx.restore();
        const right = lastOn[0] + 14 + tw < vw - 16;
        label(right ? lastOn[0] + 14 : lastOn[0] - 14, lastOn[1], txt, { bg: '#EA580C', color: '#fff', alpha: ss(.35, .7, k), size: 11, align: right ? 'left' : 'right' });
      }
    }
  }

  function drawTags(cam) {
    const b = BS.find(x => x.id === 'more'); if (!b || b.vis < .01) return;
    const c = proj(cam, PLOT_TOP[0], PLOT_TOP[1], 34); if (!c) return;
    const S = PORTRAIT ? SLOTS_M : SLOTS, tags = T().more.tags, tt = b.act * b.len;
    const pos = S.map((o, i) => { const e = easeOut((tt - 280 - i * 90) / 520); return { x: c[0] + o[0] * vw, y: c[1] + o[1] * vh + Math.sin(clock * .9 + i * 1.7) * (RM ? 0 : 2.5), e }; });
    ctx.lineWidth = 1.4;
    for (const q of pos) {
      if (q.e <= 0) continue;
      ctx.globalAlpha = q.e * b.vis * .7; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(lerp(c[0], q.x, q.e), lerp(c[1], q.y, q.e)); ctx.stroke();
    }
    ctx.globalAlpha = b.vis; ctx.fillStyle = '#EA580C'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c[0], c[1], 6, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
    pos.forEach((q, i) => { if (q.e > 0) tag(q.x, q.y, tags[i], q.e, b.vis); });
  }

  /* ---------------- opening sky ---------------- */
  const sky = document.getElementById('sky'), skyBg = sky.querySelector('.sky-bg'), skyCv = document.getElementById('skyCv'), scrim = document.querySelector('.scrim'), hudEl = document.querySelector('.hud'), crEl = document.querySelector('.credits');
  // The opening is a real camera in a 3D sky: a sea of clouds built as a volume, with one gap in it. Scrolling flies the
  // camera forward over the clouds, noses it down and takes it through the gap. The map underneath is drawn with the
  // same camera angle, so the land shows between the clouds in true perspective. Nothing cross-fades and nothing is
  // enlarged: every change on screen comes from the camera moving. Under the cloud deck no cloud is left in view.
  const DIVE = .09, SKY_END = .0915, ZEND = .05, GV = .6, MAXP = 58, NS = 128;
  // camera path, t = 0..1 over the dive: where the camera is (cloud units; the deck is 0..1 high, the gap is at y = 0)
  // and its pitch from straight down (deg; above 90 looks over the horizon). It flies level, noses down over the gap, then drops through it
  function skyPath(up) {
    const T = [0, .2, .4, .55, .7, .82, .92, 1, 1.1];
    const thF = mono(T, [up, up - 1.6, 74, 46, 24, 11, 3.5, 0, 0]), yF = mono(T, [-4.2, -3.1, -1.8, -.95, -.42, -.16, -.04, 0, 0]), zF = mono(T, [1.5, 1.5, 1.5, 1.5, 1.45, 1.2, .7, ZEND, ZEND - .6]);
    const at = z => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (zF(m) > z) lo = m; else hi = m; } return yF(hi); };
    return { thF, yF, zF, sh: [at(0), at(.5), at(1)] };
  }
  const PATHS = [skyPath(94.6), skyPath(96.8)];
  function skyState(p) {
    const P = PATHS[PORTRAIT ? 1 : 0], t = clamp(p / DIVE);
    return { t, th: P.thF(t) * DEG, y: P.yF(t), z: P.zF(t), sh: P.sh };
  }
  // the map camera during the dive: same angle as the sky camera, looking at the land under the gap
  function diveCam(p, c0) {
    const st = skyState(p), th = Math.min(st.th, MAXP * DEG), sn = Math.sin(st.th), cs = Math.cos(st.th);
    const G = unproject(c0, vw / 2, vh / 2);
    const dy = -st.y, dz = -GV - st.z, zc = dy * sn - dz * cs, yc = dy * cs + dz * sn; // a point under the gap, in camera space
    const sy = clamp(vh / 2 - yc / Math.max(zc, 1e-3) * FOC * vh / 2, -.1 * vh, 3 * vh);
    const g = unproject(mk([0, 0], c0.D, th, 0, vw, vh), vw / 2, sy);
    const cam = mk([G[0] - g[0], G[1] - g[1]], c0.D, th, 0, vw, vh);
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
  uniform sampler3D uN; uniform vec2 uRes; uniform vec3 uEye, uU, uF, uSh; uniform float uFoc, uTime, uVeil, uFr;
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
    vec2 px = gl_FragCoord.xy, nn = (px - .5*uRes)/(uFoc*.5*uRes.y);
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
    else { float hz = max(1. - smoothstep(.26, .58, -rd.z), uVeil); col += T*hz*hazeC; al = 1. - T*(1. - hz); }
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
      sP = { p: pr, u: {} }; 'uN uRes uEye uU uF uSh uFoc uTime uVeil uFr'.split(' ').forEach(n => sP.u[n] = g.getUniformLocation(pr, n));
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
    if (PF) { const c = (PF.ct(p) * 100).toFixed(1) + '%'; if (c !== scrimC) scrim.style.setProperty('--c', scrimC = c); }
    hudEl.style.opacity = crEl.style.opacity = ss(.082, .104, p); ldEl.style.visibility = vw < 820 && p > .06 ? 'hidden' : '';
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
      g.uniform2f(u.uRes, W, H); g.uniform3f(u.uEye, 0, st.y, st.z); g.uniform3f(u.uU, 0, cs, sn); g.uniform3f(u.uF, 0, sn, -cs);
      g.uniform3f(u.uSh, st.sh[0], st.sh[1], st.sh[2]); g.uniform1f(u.uFoc, FOC); g.uniform1f(u.uTime, clock);
      g.uniform1f(u.uVeil, .1 * (1 - ss(.55, 1, st.t))); g.uniform1f(u.uFr, sFr = (sFr + 1) % 64);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      if (!skyShown) { skyShown = true; skyBg.style.visibility = 'hidden'; }
    } else {
      // no WebGL, or reduced motion: the still photo of the cloud sea, enlarged a little and faded with the scroll
      const SR = 2800 / 1866, k = Math.max(vw / SR, vh), ox = vw / 2 + (.452 - .5) * k * SR, oy = vh - (1 - .868) * k;
      const t = clamp(p / SKY_END), s = Math.exp(Math.log(18) * (.55 * t + .45 * t * t)) * 1.03, m = ss(0, 1, clamp((s - 1.03) / 3.2));
      skyBg.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
      skyBg.style.transform = `translate3d(${((vw * .5 - ox) * m).toFixed(1)}px,${((vh * .5 - oy) * m).toFixed(1)}px,0) scale(${s.toFixed(4)})`;
      sky.style.opacity = 1 - ss(.6, 1, t);
    }
  }

  const hBar = document.getElementById('hBar');
  let hudLast = '';
  function hud(p) {
    const s = p.toFixed(3);
    if (s === hudLast) return; hudLast = s;
    hBar.style.transform = `scaleX(${p2s(p).toFixed(4)})`;
    const idx = p < .27 ? 0 : p < .41 ? 1 : p < .64 ? 2 : 3;
    [...document.getElementById('hLbl').children].forEach((n, i) => n.classList.toggle('on', i === idx));
  }

  /* ---------------- loop ---------------- */
  const film = document.getElementById('film'), nav = document.getElementById('nav'), afterEl = document.getElementById('after');
  let pT = 0, pS = 0, vS = 0, dirty = true, clock = 0, lastT = performance.now();
  // Under three screens of scroll. Each knot is [scroll in screen heights x 100, film position]: the dive through
  // the clouds, the two jobs at a glance, a fast drop to the search area, Find, a fast drop to the plot, Check.
  // The page then slides up over the last frame.
  const KV = [0, 24, 42, 46, 80, 100, 150, 182, 196, 236, 240, 280], KP = [0, .052, .088, .094, .128, .285, .5, .635, .75, .865, .88, .945];
  const SM = mono(KV.map(v => v / 280), KP);
  const s2p = s => SM(clamp(s));
  const p2s = p => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (s2p(m) < p) lo = m; else hi = m; } return hi; };
  const LEN = () => Math.max(1, film.offsetHeight - 2 * window.innerHeight);
  const scrollP = () => s2p(clamp(-film.getBoundingClientRect().top / LEN()));
  function camP(p) { if (!RM) return p; let a = BS[0].anchor; for (const b of BS) if (p >= b.a) a = b.anchor; return a; }
  function frame(dt) {
    if (RM) pS = pT; else {
      const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
      for (let i = 0; i < n; i++) { const acc = (-70 * (pS - pT) - 22 * vS) / .5; vS += acc * h; pS += vS * h; }
      if (Math.abs(pS - pT) < 1e-5 && Math.abs(vS) < 1e-5) { pS = pT; vS = 0; }
    }
    updateBeats(pS, dt);
    const cp = camP(pS);
    let cam = camera(cp, vw, vh);
    if (sgl && cp < DIVE) cam = diveCam(cp, cam); // through the clouds the map shares the sky camera
    const L = layers(cp);
    if (gl) renderGL(cam, L, cp, clock);
    draw2D(cam, L, cp, clock);
    drawTags(cam);
    updateSky(cp, dt);
    hud(cp);
  }
  function loop(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    clock += dt;
    pT = scrollP();
    if (afterEl.getBoundingClientRect().top <= 0 && !dirty) { requestAnimationFrame(loop); return; } // the page covers the film
    const active = dirty || Math.abs(pS - pT) > 1e-5 || Math.abs(vS) > 1e-5 || BS.some(b => (b.act > 0 && b.act < 1) || (b.vis > 0 && b.vis < 1)) || !RM;
    if (active) { frame(dt); dirty = false; }
    requestAnimationFrame(loop);
  }

  /* ---------------- page chrome ---------------- */
  const navState = () => nav.classList.toggle('solid', afterEl.getBoundingClientRect().top < 76); // clear over the film, paper after it
  addEventListener('scroll', navState, { passive: true }); navState();
  addEventListener('resize', () => { resize(); navState(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { framePortrait(); dirty = true; });
  document.querySelectorAll('[data-jump]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); scrollTo({ top: film.offsetTop + LEN() * p2s(+a.dataset.jump), behavior: RM ? 'auto' : 'smooth' });
  }));
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach(n => io.observe(n));

  resize();
  applyLang(LANG);
  if (!CAPTURE) requestAnimationFrame(t => { lastT = t; loop(t); });

  /* capture hooks: deterministic frames for video/screenshots */
  window.__ready = () => Promise.all([ready, skyP]);
  if (CAPTURE) window.__skyBench = (p, n) => { if (!sgl || !sTex) return -1; const px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < n; i++) { updateSky(p, 0); sgl.readPixels(0, 0, 1, 1, sgl.RGBA, sgl.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / n).toFixed(1); };
  window.__seek = p => { pT = pS = clamp(p); vS = 0; for (const b of BS) { b.act = b.vis = (pS >= b.a && pS < b.b) ? 1 : 0; b.last = -1; } frame(0); };
  window.__p2s = p2s; window.__s2p = s2p; window.__len = LEN;
  window.__frame = (p, dtMs) => { pT = pS = clamp(p); vS = 0; clock += dtMs / 1000; frame(dtMs / 1000); };
  window.__lang = l => applyLang(l);
})();
