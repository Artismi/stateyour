// visore.js — il visore del ricercatore, variante B (PROGETTO_VISORE.md; prototipo: prove/visore/visore.html?v=B).
// Schermo pieno, cornice sottile bordeaux, la linguetta dei tasti in basso. La camera (laboratorio.js) resta com'è e fa
// tutto: qui la si veste. All'avvio si costruisce il guscio e ci si sposta dentro la parte viva della pagina di prima:
// la scena (.tele, con le sue tele).
// La barra in alto, la riga di stato e il pannello laterale spariscono (visore.css); ogni loro funzione ha un posto qui
// (la tabella del § 11): i tasti, la catena, il righello, il mirino, le schede, il menu, il taccuino.
//
// I tasti funzionano davvero: M menu · , P . il tempo · B esci · A entra · I scheda · F inquadra · R a caso · T taccuino ·
// O gli strumenti · e il tasto di ogni strumento (L l'amplificatore di luce: strumenti.js).
// Si ascoltano prima della camera (in cattura): A, R e F del volo diventano i tasti del visore; il volo resta con le frecce,
// W S D, Spazio e C, Q ed E.
import { metteSprite, ico } from './icone.js';
import { C, ORDINE } from './dati.js';
import { superficieInCalcolo, cambiaGradino } from '../camera/mappa.js';
import { creaHud } from './hud.js';
import { creaMenu } from './menu.js';
import { schedaDi } from './schede.js';
import { creaStrumenti, STRUMENTI, accendi, strumento } from './strumenti.js';
import { finestraIn3D } from './finestra3d.js';

const $ = (id) => document.getElementById(id);
const prova = (f, d = null) => { try { return f(); } catch { return d; } };
const LIV3 = ['cosmo', 'galassia', 'stella', 'pianeta'];

function costruisci() {
  metteSprite();
  // i caratteri inclusi si caricano tutti subito: con font-display: block un peso usato per la prima volta (il numero grande
  // della temperatura, Inter Display Light) restava invisibile per qualche secondo all'apertura della scheda
  prova(() => document.fonts.forEach((f) => { if (f.status === 'unloaded') f.load().catch(() => {}); }));
  const tele = document.querySelector('.tele');
  if (!tele || document.getElementById('visore')) return;
  const radice = document.createElement('div'); radice.id = 'visore'; radice.className = 'v-scocca';
  radice.innerHTML = `
    <button class="v-finestrella" title="schermo pieno"><i></i><i></i><i></i></button>
    <div class="v-schermo">
      <section class="v-scheda" hidden aria-label="la scheda">
        <div class="testa"><div class="stemma"></div><div><h2></h2><p></p></div><button class="chiudi" title="chiudi (B, Esc)">${ico('g-chiudi')}<kbd>B</kbd></button></div>
        <nav class="v-linguette"></nav>
        <div class="corpo"><div class="gen"></div></div>
        <div class="piede"></div>
      </section>
      <div class="v-pop" hidden><h4>Il tempo</h4><div class="riga v-pop-3d"></div></div>
      <div class="v-vetro"></div>
    </div>
    <div class="v-linguetta v-scocca">
      <div class="raccordo s"></div><div class="raccordo d"></div>
      <div class="fila">
        <span class="nome">STATEYOUR</span>
        <button class="v-tasto quadro" data-v-tasto="menu" title="il menu (M)">${ico('menu')}<kbd>M</kbd></button>
        <div class="divisore"></div>
        <div class="v-bilanciere"><button data-v-tasto="lento" title="il tempo più lento (,)">${ico('g-indietro')}<kbd>,</kbd></button><button data-v-tasto="pausa" title="pausa (P)">${ico('g-pausa')}<kbd>P</kbd></button><button data-v-tasto="veloce" title="il tempo più veloce (.)">${ico('g-avanti')}<kbd>.</kbd></button></div>
        <div class="divisore"></div>
        <button class="v-tasto tondo" data-v-tasto="esci" title="esci, risali di un livello (B)">${ico('esci')}<kbd>B</kbd></button>
        <button class="v-tasto tondo primario" data-v-tasto="entra" title="entra (A)">${ico('entra')}<kbd>A</kbd></button>
        <div class="divisore"></div>
        <button class="v-tasto quadro" data-v-tasto="scheda" title="la scheda (I)">${ico('mirino')}<kbd>I</kbd></button>
        <button class="v-tasto quadro" data-v-tasto="inquadra" title="una finestra bella a questa scala (F): nello spazio un punto notevole, col criterio detto nell'avviso">${ico('inquadra')}<kbd>F</kbd></button>
        <button class="v-tasto quadro" data-v-tasto="caso" title="un punto a caso (R)">${ico('dado')}<kbd>R</kbd></button>
      </div>
    </div>`;
  document.body.appendChild(radice);
  // ---------- LA FINESTRA DELL'APP (Electron, senza bordi): la cornice diventa la barra della finestra. Il preload
  // (electron/preload.cjs) dà solo tre comandi; la scocca si trascina, i controlli no (visore.css, .v-app). Nel sito non c'è.
  const fa = window.finestraApp;
  if (fa && typeof fa.chiudi === 'function') {
    document.body.classList.add('v-app'); if (fa.mac) document.body.classList.add('v-mac');
    const c = document.createElement('div'); c.className = 'v-comandi';
    c.innerHTML = `<button data-v-finestra="riduci" title="riduci">${ico('g-riduci')}</button><button data-v-finestra="ingrandisci" title="ingrandisci, o la misura di prima">${ico('g-ingrandisci')}</button><button data-v-finestra="chiudi" class="rosso" title="chiudi la finestra">${ico('g-chiudi')}</button>`;
    c.addEventListener('click', (e) => { const b = e.target.closest('[data-v-finestra]'); if (b) fa[b.dataset.vFinestra]?.(); });
    c.addEventListener('dblclick', (e) => e.stopPropagation());
    radice.prepend(c);
  }
  const schermo = radice.querySelector('.v-schermo'), elScheda = radice.querySelector('.v-scheda'), pop = radice.querySelector('.v-pop');
  schermo.prepend(tele);
  const corpo = elScheda.querySelector('.corpo'), gen = corpo.querySelector('.gen');

  // ---------- IL RAPPORTO DELLA CAMERA: ogni volta che la scena cambia misura (la scheda che si apre o si chiude, la
  // finestra ridimensionata, lo schermo pieno) le tele si rifanno alla misura nuova. La camera ascolta `resize` della
  // finestra (laboratorio.js: disegna, atomi, mondo 3D): glielo si manda anche quando cambia solo la scena. (Era un difetto:
  // il buffer 3D restava a 1840 × 1338 su una tela di 1280 × 790, e il pianeta usciva schiacciato.)
  let misura = '';
  const ricalcola = () => { const k = `${tele.clientWidth}×${tele.clientHeight}`; if (k === misura) return; misura = k; window.dispatchEvent(new Event('resize')); };
  new ResizeObserver(() => ricalcola()).observe(tele); // (subito, prima del prossimo disegno: niente fotogramma schiacciato)
  // (e le tele montate dopo — il mondo 3D, gli atomi, i quanti — se nascono con un buffer che non è della loro misura)
  setInterval(() => { for (const cv of tele.querySelectorAll('canvas')) { if (!cv.clientWidth || !cv.clientHeight || cv.hidden) continue; const r = cv.width / cv.height, s = cv.clientWidth / cv.clientHeight; if (cv.width > 1 && Math.abs(r / s - 1) > 0.02) { misura = ''; ricalcola(); break; } } }, 1000);

  const azioni = {};
  const hud = creaHud(schermo, { azioni });
  const menu = creaMenu(schermo, { azioni, hud });
  const strumenti = creaStrumenti(schermo, { hud, ico });

  // ---------- LA GHIERA: la rotella resa tasto (A e B, il righello). Si manda la rotella alla tela che sta sotto il mirino,
  // così fa esattamente ciò che fa la rotella vera a ogni livello (lo spazio, il suolo, la roccia, gli atomi, i quanti)
  function ghiera(verso, n = 4) {
    const r = tele.getBoundingClientRect(), m = hud.mirino, x = r.left + (m && m.tipo !== 'anello' ? m.x : r.width / 2), y = r.top + (m && m.tipo !== 'anello' ? m.y : r.height / 2);
    let i = 0; const passo = () => {
      let el = document.elementFromPoint(x, y); if (!el || !tele.contains(el)) el = [...tele.querySelectorAll('canvas')].filter((cv) => !cv.hidden && getComputedStyle(cv).pointerEvents !== 'none').at(-1);
      el?.dispatchEvent(new WheelEvent('wheel', { deltaY: verso * 100, deltaMode: 0, clientX: x, clientY: y, bubbles: true, cancelable: true, view: window }));
      if (++i < n) setTimeout(passo, 45);
    }; passo();
  }
  azioni.ghiera = ghiera;
  // A · ENTRA: verso il bersaglio del mirino (il volo «vai a» della camera), altrimenti un passo della ghiera
  azioni.entra = () => {
    const c = C(), q = hud.q, m = hud.mirino; if (!c) return;
    if (q.tre && m?.tipo === 'anello' && c.universo3d?.vaiA) { const b = prova(() => c.mondo3d.mira(m.x, m.y)?.b); if (b && c.universo3d.vaiA(b, {})) return; }
    ghiera(-1, 4);
  };
  // B · ESCI: prima chiude ciò che è aperto; poi risale di un livello (in volo, nello spazio; altrimenti con la ghiera)
  const chiudiSopra = () => { if (menu.taccuinoAperto) { menu.chiudiTaccuino(); return true; } if (menu.aperto) { menu.chiudi(); return true; } if (!pop.hidden) { pop.hidden = true; return true; } if (!elScheda.hidden) { scheda(false); return true; } return false; };
  azioni.esci = () => {
    if (chiudiSopra()) return; const c = C(), q = hud.q; if (!c) return;
    if (q.tre && c.universo3d) {
      if (q.id === 'terreno') { const corpo = prova(() => c.universo3d.sistema()?.pianeta(q.via.pianeta)); if (corpo && c.universo3d.vaiA({ corpo }, {})) return; }
      const i = LIV3.indexOf(q.id); if (i > 0 && c.volaAlLivello) { c.volaAlLivello(LIV3[i - 1]); return; }
    }
    ghiera(1, 4);
  };
  // un livello della catena o del righello: sopra si vola (o si torna nello spazio e poi si vola), sotto si scende con la ghiera
  azioni.vaiAlLivello = (liv) => {
    const c = C(), q = hud.q; if (!c) return; if (liv === q.id) { scheda(true); return; }
    if (LIV3.includes(liv)) {
      if (q.tre && c.volaAlLivello) { c.volaAlLivello(liv); return; }
      const cm = c.camMappa; if (!cm?.via) { hud.avvisa('Da qui non si torna nello spazio'); return; }
      const L = LIV3.indexOf(liv), m = Math.min(tele.clientWidth, tele.clientHeight) * (devicePixelRatio || 1);
      Object.assign(cm, { livello: L, cx: L === 0 ? 0.5 : 0, cy: L === 0 ? 0.5 : 0, z: L === 3 ? m / 3 : m / 2.4 }); delete cm.roccia; delete cm.quota3d;
      c.aggiorna(); let n = 0; const aspetta = setInterval(() => { const x = C(); if (++n > 100) return clearInterval(aspetta); if (x?.universo3d?.pronto?.()) { clearInterval(aspetta); setTimeout(() => x.volaAlLivello?.(liv), 400); } }, 100);
      hud.avvisa(`Si torna nello spazio: ${liv === 'cosmo' ? 'il cosmo' : `la ${liv === 'pianeta' ? 'pianeta' : liv}`.replace('la pianeta', 'il pianeta')}`); return;
    }
    const qi = ORDINE.indexOf(q.id), li = ORDINE.indexOf(liv); ghiera(li > qi ? -1 : 1, 6);
  };
  // il tempo: nello spazio i bottoni del mondo (laboratorio.js, barra del mondo); sotto la superficie è adesso
  azioni.tempo = (s) => {
    const b = tele.querySelector(`[data-t="${s}"]`); if (b) { b.click(); hud.aggiornaOra(); return; }
    if (!C()) return;
    hud.avvisa("Qui il tempo è adesso: sotto la superficie lo stato c'è solo oggi");
  };
  // F · INQUADRA: «una finestra bella a questa scala». Nello spazio un punto notevole della scala, scelto con un criterio
  // scritto (finestra3d.js) e detto nell'avviso; sulla mappa piatta la ricerca della camera (molte inquadrature, la più ricca)
  azioni.inquadra = () => {
    const c = C(), q = hud.q;
    if (q.tre) { const r = prova(() => finestraIn3D(c, q)); if (r) { hud.avvisa(r.frase, { durata: 8000 }); return; } }
    const b = $('pannello')?.querySelector('[data-finestra-bella]');
    if (b) b.click(); else hud.avvisa('Qui non c\'è niente da inquadrare');
  };
  // R · A CASO: un punto a caso dell'universo (lingua.js); l'avviso dice dove
  azioni.caso = () => {
    const b = $('puntoACaso'); if (!b) return; b.click();
    setTimeout(() => { const t = $('dove')?.textContent || '', n = (k) => { const x = t.match(new RegExp(`${k} (\\d+)`)); return x ? +x[1] + 1 : null; }, g = n('galassia'), st = n('stella'), pi = n('pianeta');
      hud.avvisa(pi ? `Un punto a caso: il pianeta ${pi} della stella ${st}, nella galassia ${g}` : t.split(' · ')[0]); }, 60); // (nell'indirizzo si conta da 0, nei nomi da 1)
  };
  azioni.schermoPieno = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => hud.avvisa('Lo schermo pieno qui non si può: F11')); };
  azioni.menu = () => { if (menu.taccuinoAperto) menu.chiudiTaccuino(); menu.toggle(); };
  azioni.taccuino = () => { if (menu.taccuinoAperto) menu.chiudiTaccuino(); else { menu.chiudi(); menu.taccuino(); } };
  azioni.popTempo = () => {
    pop.hidden = !pop.hidden; if (pop.hidden) return;
    const tre = !!tele.querySelector('[data-t="passo"]');
    pop.querySelector('.v-pop-3d').innerHTML = tre ? `<button class="v-bottone" data-v-tempo="-1">${ico('g-indietro')}più lento</button><button class="v-bottone" data-v-tempo="0">${ico('g-pausa')}pausa</button><button class="v-bottone" data-v-tempo="1">${ico('g-avanti')}più veloce</button><button class="v-bottone" data-v-tempo="passo" title="ore per un pianeta, milioni di anni per una galassia">≈ il passo che ha senso qui</button>` : '<p class="v-riga">Qui il tempo è adesso: sopra le particelle lo stato c\'è solo oggi.</p>';
  };
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-v-tempo]'); if (b) azioni.tempo(b.dataset.vTempo); });

  // ---------- LA SCHEDA: una per volta, a destra; la scena si stringe e la camera ricentra il bersaglio nella parte libera
  const st = { linguetta: {}, chiave: '' };
  function scheda(apri = elScheda.hidden) {
    elScheda.hidden = !apri; schermo.classList.toggle('con-scheda', apri); st.chiave = ''; if (apri) { pop.hidden = true; disegnaScheda(); }
    for (const b of radice.querySelectorAll('[data-v-tasto="scheda"]')) b.classList.toggle('on', apri);
    window.dispatchEvent(new CustomEvent('sy-scheda', { detail: apri })); // (le etichette del bagno molecolare: vista_pieno.js)
  }
  azioni.scheda = (forza) => scheda(forza === true ? true : elScheda.hidden);
  function testa(liv, nome, identita) {
    elScheda.querySelector('.stemma').innerHTML = ico(liv); const h2 = elScheda.querySelector('h2'), p = elScheda.querySelector('.testa p');
    if (h2.textContent !== nome) h2.textContent = nome; if (p.textContent !== identita) p.textContent = identita;
  }
  function linguette(lista, on) {
    const nav = elScheda.querySelector('.v-linguette'); nav.style.setProperty('--n', lista.length);
    nav.innerHTML = lista.map((l) => `<button data-v-linguetta="${l.id}" class="${l.id === on ? 'on' : ''}" title="${l.nome}">${ico(l.ico)}${l.nome}</button>`).join('');
  }
  function disegnaScheda() {
    if (elScheda.hidden) return; const q = hud.q;
    const s = schedaDi(q), pozza = !!$('pannello')?.querySelector('img[alt="la convezione nella pozza"]');
    if (!s) { const k = `vuota|${q.id}`; if (k === st.chiave) return; st.chiave = k; testa(q.id, (q.id || '').replace(/^./, (x) => x.toUpperCase()), ''); linguette([], null); gen.innerHTML = '<p class="v-riga">Niente da mostrare qui.</p>'; return; }
    const on = s.linguette.some((l) => l.id === st.linguetta[s.liv]) ? st.linguetta[s.liv] : s.linguette[0].id, k = `${s.chiave}|${on}|${pozza}`; if (k === st.chiave) return; st.chiave = k;
    testa(s.liv, s.nome, s.identita); linguette(s.linguette, on);
    const l = s.linguette.find((x) => x.id === on), su = corpo.scrollTop, stessa = st.ultima === `${s.liv}|${on}`; st.ultima = `${s.liv}|${on}`;
    gen.innerHTML = prova(() => l.html(), '<p class="v-riga">Questa scheda non si è potuta fare.</p>'); corpo.scrollTop = stessa ? su : 0;
    elScheda.querySelector('.piede').innerHTML = prova(() => s.piede(), '');
  }
  elScheda.addEventListener('click', (e) => {
    if (e.target.closest('.chiudi')) { scheda(false); return; }
    const t = e.target.closest('[data-v-linguetta]'); if (t) { const q = hud.q, s = schedaDi(q); st.linguetta[s?.liv || q.id] = t.dataset.vLinguetta; st.chiave = ''; disegnaScheda(); return; }
    const tc = e.target.closest('[data-v-taccuino]'); if (tc) { menu.taccuino(tc.dataset.vTaccuino); return; }
    const gv = e.target.closest('[data-v-gradino]'); if (gv) { prova(() => cambiaGradino(+gv.dataset.vGradino)); st.chiave = ''; disegnaScheda(); hud.avvisa(`La vita: rami aperti fino a «${gv.textContent}»`); return; }
    const r = e.target.closest('[data-v-ramo]'); if (r) { $('pannello')?.querySelector(r.dataset.vRamo === '1' ? '[data-ramo-p]:not([data-ramo-p="|0"])' : '[data-ramo-p="|0"]')?.click(); hud.avvisa(r.dataset.vRamo === '1' ? 'Un pianeta parallelo: un solo evento è andato diversamente' : 'Di nuovo il cosmo di partenza'); return; }
    const vp = e.target.closest('[data-v-vola-pianeta]'), vg = e.target.closest('[data-v-vola-galassia]'), c = C(), v = hud.q.via;
    if (vp && c?.universo3d?.vaiA && v) { c.universo3d.vaiA({ galassia: v.galassia, stella: v.stella, pianeta: +vp.dataset.vVolaPianeta }, {}); return; }
    if (vg && c?.universo3d?.vaiA) { c.universo3d.vaiA({ galassia: +vg.dataset.vVolaGalassia }, {}); return; }
  });
  setInterval(() => prova(disegnaScheda), 600);

  // ---------- I TASTI della linguetta, e la tastiera
  const FA = { menu: azioni.menu, lento: () => azioni.tempo(-1), pausa: () => azioni.tempo(0), veloce: () => azioni.tempo(1), esci: azioni.esci, entra: azioni.entra, scheda: () => azioni.scheda(), inquadra: azioni.inquadra, caso: azioni.caso };
  radice.querySelector('.v-linguetta').addEventListener('click', (e) => { const b = e.target.closest('[data-v-tasto]'); if (b) FA[b.dataset.vTasto]?.(); });
  radice.querySelector('.v-finestrella').addEventListener('click', azioni.schermoPieno);
  const TASTI = { m: 'menu', ',': 'lento', p: 'pausa', '.': 'veloce', b: 'esci', a: 'entra', i: 'scheda', f: 'inquadra', r: 'caso', t: 'taccuino', o: 'strumenti' };
  for (const s of STRUMENTI) if (s.pronto && s.tasto) TASTI[s.tasto.toLowerCase()] = `strumento:${s.id}`;
  // (uno strumento col suo tasto: si accende o si spegne, e l'avviso dice che cosa fa)
  azioni.strumento = (id) => { const s = strumento(id); if (!s) return; const si = accendi(id); hud.avvisa(si ? `${s.nome}: acceso. ${s.vedi}` : `${s.nome}: spento. Di nuovo con i tuoi occhi`, { durata: 7000 }); strumenti.aggiorna(); };
  azioni.strumenti = () => { if (menu.taccuinoAperto) menu.chiudiTaccuino(); menu.apri('strumenti'); };
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target?.matches?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') { if (chiudiSopra()) { e.preventDefault(); e.stopImmediatePropagation(); } return; } // (altrimenti Esc resta alla camera)
    const k = TASTI[e.key.length === 1 ? e.key.toLowerCase() : '']; if (!k) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const b = radice.querySelector(`[data-v-tasto="${k}"]`); if (b) { b.classList.add('premuto'); setTimeout(() => b.classList.remove('premuto'), 140); }
    if (k === 'taccuino') azioni.taccuino(); else if (k === 'strumenti') azioni.strumenti(); else if (k.startsWith('strumento:')) azioni.strumento(k.slice(10)); else FA[k]?.();
  }, { capture: true });

  // ---------- GLI AVVISI: uno alla volta, da ciò che la camera scrive (gli errori, la ricerca di una finestra bella, la
  // superficie che arriva in secondo piano)
  const visti = { errore: '', cerca: '', finestra: '', superficie: null };
  setInterval(() => {
    const e = $('errore')?.textContent || ''; if (e && e !== visti.errore) hud.avvisa(e, { rosso: true }); visti.errore = e;
    for (const [k, id] of [['cerca', 'cercaStato'], ['finestra', 'finestraStato']]) { const t = $(id)?.textContent || ''; if (t && t !== visti[k] && (k !== 'finestra' || /Trovata/.test(t))) hud.avvisa(t.split(' · ')[0]); visti[k] = t; }
    const v = hud.q.via; if (v?.pianeta != null) { const k = JSON.stringify(v), calc = prova(() => superficieInCalcolo(v), false); if (visti.superficie?.k === k && visti.superficie.calc && !calc) hud.avvisa('Superficie pronta: clima ed erosione'); visti.superficie = { k, calc }; }
  }, 300);

  // la prima volta: un avviso che dice dove sta la guida (il taccuino, T); niente finestre davanti alla scena
  try { if (!localStorage.getItem('stateyour.visore.guida')) { localStorage.setItem('stateyour.visore.guida', '1'); setTimeout(() => hud.avvisa('La prima volta: T apre la guida, M il menu, I la scheda', { durata: 9000 }), 1500); } } catch { /* senza memoria */ }
  window.__visore = { azioni, hud, menu, scheda: (x) => scheda(x) };
  window.__strumenti = { accendi: (id, si) => { const r = accendi(id, si); strumenti.aggiorna(); return r; }, elenco: STRUMENTI };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', costruisci); else costruisci();
