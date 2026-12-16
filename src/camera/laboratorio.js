// laboratorio.js — la camera dell'universo: lo zoom continuo dal cosmo alla scala quantistica.
//
// Una scala sola, misurata in metri per pixel: lo spazio in tre dimensioni (src/tre) dal cosmo al suolo di un pianeta, la
// roccia o l'acqua di quel punto con i suoi livelli uno dentro l'altro (mappa.js), gli atomi in tre dimensioni (il bagno
// molecolare pieno, molecole_pdb/vista_pieno.js)
// e sotto la scala quantistica (src/tre/quanti.js): le particelle e i campi dentro l'atomo. Lì lo zoom finisce.
// (Il generatore di pattern, che prima si apriva in fondo allo zoom, è un progetto a parte: pattern/LEGGIMI.md.)

import { metriPerUnita, cosmoBase, ramiCosmo, cosmoRamo, sorgenteEvento } from './cosmo.js';
import { universo } from './biblioteca.js';
import { fmtLunghezza } from './unita.js';
import { fmtGrande } from './nebbia.js';
import { convezione, celle } from './fluidi.js';
import { immagineSuperficie } from './geologia.js';
import { sistema as sistemaDi, galassia as galassiaDi } from './cosmo.js';
import { Z5_ROCCIA, Z4_ROCCIA, disegnaMappa, mappaDopo, colpisciMappa, camSuRegione, volaVerso, percorso, rocciaDi, superficieDi, preparaSuperficie, quandoSuperficiePronta, quandoFinestraPronta, preparaVolo, cercaFinestra, scenaAtomi, finestraDelPunto, campoDelPunto, popolazioneDelPunto, finestreDelPunto, disegnaFinestre } from './mappa.js';
import { PASSO, creaRotella, creaContatore, creaCatena } from './navigazione.js';
import { cambiaGradino } from './mappa.js';
import { creaVistaMicro } from '../tre/vista_micro.js';
import { faseOrganica } from '../molecole_pdb/organica_suolo.js';
import { campioneCitoplasma } from '../molecole_pdb/citoplasma.js';
import { luogoDelModello } from '../molecole_pdb/bagno_luogo.js';
import { campioneAcqua } from './mare.js';
import { GRADINI, gradinoVita } from '../vita/vita_mare.js';
import { creaVistaPieno } from '../molecole_pdb/vista_pieno.js';
import { creaNucleo } from '../tre/nucleo.js';
import { pesoDiscreto } from './eredita.js';
import { creaUniverso } from '../tre/universo.js';
import { scriviBolla, leggiBolla, viaDi as viaDellaBolla, passoSensato, scalaDi, bolla as bollaNuova } from '../tre/bolla.js';
import { luogoDaAria } from './materia.js';
import { risalita } from './risalita.js';
import { puntoACaso, analizza as analizzaIndirizzo, viaDi as viaDellIndirizzo } from './lingua.js'; // (LINGUA.md: «portami in un punto a caso»)
import { creaQuando, fonteDelNucleo, fonteDelBagno } from '../tempo/quando.js'; // (il «quando» di chi guarda: istante e ramo, uno per tutte le viste)

const $ = (id) => document.getElementById(id);
const tela = $('tela'), ctx = tela.getContext('2d'), pannello = $('pannello');
// IL PUNTO D'AVVIO: un numero della biblioteca (biblioteca.js) è un indirizzo del cosmo. IL CRITERIO, scritto prima di
// cercare (21/11/2026, con la massa aggiunta dall'utente il 22/11/2026): il primo numero, in ordine (cosmo 1; galassia,
// stella, pianeta crescenti; regione 0), che dia un pianeta roccioso di 0,5–2 masse terrestri con acqua liquida, aria tra
// 0,5 e 3 bar, terre emerse (dopo l'erosione, pesate con l'area) tra il 20% e il 50%, temperatura media tra 0 e 25 °C,
// attorno a una stella tra 0,7 e 1,2 M☉. È il 309721: galassia 0, stella 1613, pianeta 2 (in base 0): 0,90 M⊕, 2,34 bar,
// 25% di terre, 2,8 °C, attorno a una stella di 0,98 M☉ (cercato col motore dell'app, il V8 di Electron, dopo le costanti
// CODATA a precisione piena). Prima erano il 5689 (0,12 M⊕, senza il criterio della massa), il 217 e il 15853643: il modello
// cambia e il primo pianeta che rispetta il criterio con lui. Non è un difetto nascosto: gli altri pianeti restano tutti
// raggiungibili. Da lì si apre lo spazio.
const AVVIO = universo(309721).cella.indirizzo;
// IL QUANDO (tempo/quando.js): l'istante di chi guarda passa da una vista all'altra (lo spazio 3D, il bagno molecolare) e
// resta fermo dove non c'è un orologio (la mappa piatta); il ramo è nel cosmo della via (cosmo.js ramiCosmo)
const quando = creaQuando(); let fonteMondo = null, fonteAtomi = null;

// ---------- il disegno: la mappa piatta (quando lo spazio in tre dimensioni non c'è, o in fondo, nella materia di un punto);
// sopra ci sono le tele del mondo, degli atomi e dei quanti, ognuna col suo ciclo
function disegna() {
  const dpr = devicePixelRatio || 1;
  tela.width = Math.round(tela.clientWidth * dpr); tela.height = Math.round(tela.clientHeight * dpr);
  if (!mondoVivo()) disegnaMappa(ctx, tela.width, tela.height, camMappa, { sopra: sopraMappa, dpr });
}

// =================================================================== IL COSMO
// La catena dello zoom, nei due versi: il cosmo ↔ la galassia ↔ la stella ↔ il pianeta ↔ il suolo ↔ la materia ↔ gli
// atomi ↔ la scala quantistica.
let camMappa = null, sopraMappa = null, volo = null;
let animazione = 0;
function anima() { if (!(camMappa?.livello >= 3)) { animazione = 0; return; } if (!volo) disegna(); animazione = requestAnimationFrame(anima); }
function apriCosmo(a = AVVIO) {
  const dpr = devicePixelRatio || 1; camMappa = camSuRegione(a, tela.clientWidth * dpr, tela.clientHeight * dpr);
  sopraMappa = null; aggiornaVista();
}
// UN PUNTO A CASO (lingua.js, LINGUA.md): la discesa dell'albero con la misura dichiarata, dal seme che si scrive in basso;
// si apre lo spazio sopra quel punto, alla quota da cui il suolo è largo quanto la sua scala. Niente lune (la vista dal suolo
// sta sui pianeti) e il tempo è adesso (sopra le particelle lo stato c'è solo oggi: regola 11): lo si dice nella barra.
let notaPunto = null;
function vaiAPuntoACaso() {
  const seme = String(Date.now()), r = puntoACaso(seme, { lune: false, tempo: 'adesso' }); if (!r.indirizzo) { $('dove').textContent = r.note.join('; '); return; }
  const d = analizzaIndirizzo(r.indirizzo), via = viaDellIndirizzo(r.indirizzo); delete via.luna; // (la via della mappa: lingua.viaDi, i rami nel numero del cosmo)
  notaPunto = { via, testo: `un punto a caso (seme ${seme}, senza lune, adesso): «${r.testo}» ${via.galassia != null ? ` (nell'indirizzo galassie, stelle e pianeti si contano da 0, nei nomi qui sotto e nei pannelli da 1: «galassia ${via.galassia}» è la galassia ${via.galassia + 1})` : ''} · ${r.bit.toFixed(1)} bit (${r.peso.parti.filter((x) => x.bit > 0).map((x) => `${x.livello} ${x.bit.toFixed(1)}`).join(', ')})` };
  camMappa = { livello: 4, via, cx: (d.punto[0] + 180) / 360, cy: (90 - d.punto[1]) / 360, z: 5.5e6, quota3d: d.scala / (2 * tanMondo()) };
  const nota = notaPunto.testo; smontaMondo(); sopraMappa = null; aggiornaVista(); $('dove').textContent = nota;
}
document.getElementById('puntoACaso')?.addEventListener('click', vaiAPuntoACaso);
const risalite = new Map(); // (che cosa fanno le particelle su un pianeta: una nota, tenuta per gli ultimi pianeti visti)
// ---------- LO ZOOM CONTINUO: UNA SCALA SOLA, dall'universo alla scala quantistica, misurata in metri per pixel (misura) e
// detta sempre dalla barra di scala. Dal cosmo al suolo è lo spazio in tre dimensioni (src/tre); sotto, la roccia o l'acqua di
// quel punto con i suoi livelli uno dentro l'altro, ognuno alla sua grandezza vera (mappa.js: cristallo, lamina, reticolo);
// poi gli atomi in tre dimensioni e sotto la scala quantistica (src/tre/quanti.js), dove lo zoom finisce. Le tracce delle
// particelle di un punto non stanno in fondo: stanno alla loro scala (30 cm per un muone nel ghiaccio), sovrapposte a ciò
// che c'è lì (disegnaSopra). Si passa da una vista all'altra solo con la rotella, e a ogni passaggio la grandezza a schermo
// resta quella: la nuova parte alla stessa grandezza, centrata sullo stesso punto, e la vista di prima resta sopra come
// un'istantanea che segue lo zoom della nuova e sfuma su un intervallo di scala (un fattore 4): è la dissolvenza. LA
// DISSOLVENZA È UNA FUNZIONE DELLA SCALA, NON DEL TEMPO: l'opacità dipende solo dal rapporto tra la grandezza di adesso e
// quella a cui l'istantanea è stata presa (prima contava da quando la vista nuova era pronta, fino a 8 s dopo, e sfumava da
// sola col tempo se ci si fermava: la stessa scala dava quadri diversi a seconda di quanto si era aspettato). Se ci si
// ferma a metà, il quadro resta quello di metà.
let passaggio = null, telaPassaggio = null, puntoRotella = null, oraRotella = 0;
const RAGGIO_DISSOLVENZA = Math.log(4);
// la grandezza di ciò che c'è davvero a schermo: mentre la vista nuova si prepara (il mondo che si posa sopra il punto) a
// schermo c'è ancora l'istantanea di prima, ferma alla sua grandezza
let mppASchermo = null;
function scalaASchermo() { const P = passaggio; if (P && P.t0 == null && P.mppImg > 0) return P.mppImg; return misura(); }
// LA GRANDEZZA VERA di ciò che si guarda: metri per pixel (della pagina), al centro dello schermo, in ogni vista; null dove la
// vista non ha ancora una scala in metri
let ultimaQuanti = 0; // (l'ultima grandezza valida della scala quantistica)
function misura() {
  const dpr = devicePixelRatio || 1, H = tela.clientHeight || 1;
  try {
    {
      if (vistaQuanti) { const g = grandezzaQuanti(); if (g > 0) { ultimaQuanti = g; return g / H; } if (ultimaQuanti > 0) return ultimaQuanti / H; } // (al fondo la camera tocca l'atomo, distanza 0: resta l'ultima grandezza, non quella degli atomi di sopra)
      if (vistaAtomi) { const c = vistaAtomi.camera; return (2 * c.dist * Math.tan((c.fov || 0.6) / 2) * 1e-9) / H; } // (la camera degli atomi conta in nanometri)
      if (vistaMicro && telaMicroBox?.style.visibility === 'visible') return vistaMicro.mpp();
      if (mondoVivo() && universo3d) { const g = universo3d.bolla().grandezza; return g > 0 ? g / H : null; }
      if (camMappa?.livello === 5) { if (camMappa.suAcqua) return ((camMappa.latoAcqua ?? 1) / camMappa.z) * dpr; const r = rocciaDi(camMappa); return r ? (r.larghezzaM / camMappa.z) * dpr : null; } // (l'acqua: il lato del campione, senza ridisegnarlo)
      if (camMappa) return (metriPerUnita(camMappa.livello, camMappa.via) / camMappa.z) * dpr;
      return null;
    }
  } catch { /* una vista a metà montaggio */ }
  return null;
}
// l'istantanea di ciò che si vede adesso (le tele una sopra l'altra, e il passaggio in corso)
function istantanea() {
  const dpr = devicePixelRatio || 1, W = tela.clientWidth, H = tela.clientHeight; if (!W || !H) return null;
  const cv = document.createElement('canvas'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); const c = cv.getContext('2d');
  try {
    c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
    c.drawImage(tela, 0, 0, cv.width, cv.height);
    for (const t of [mondoVivo() ? telaMondo : null, telaAtomi]) if (t) { c.globalAlpha = Math.max(0, Math.min(1, +(t.style.opacity || 1))); c.drawImage(t, 0, 0, cv.width, cv.height); c.globalAlpha = 1; }
    if (passaggio && telaPassaggio) c.drawImage(telaPassaggio, 0, 0, cv.width, cv.height);
    // (e la tela di sopra: le finestre dell'acqua e del suolo che nello spazio si fondono col 3D, le tracce; senza, l'istantanea
    // dello spazio non sarebbe ciò che si vedeva, e la dissolvenza verso il livello 5 lo mostrerebbe)
    c.drawImage(telaSopra, 0, 0, cv.width, cv.height);
  } catch { return null; }
  return cv;
}
function avviaPassaggio(img, { pronto = null } = {}) {
  if (!img) return;
  if (!telaPassaggio) { telaPassaggio = document.createElement('canvas'); telaPassaggio.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; tela.parentNode.insertBefore(telaPassaggio, tela.nextSibling); }
  const corre = !!passaggio; passaggio = { img, m0: null, t0: null, inizio: performance.now(), pronto, centro: puntoRotella ? puntoRotella.slice() : null, mppImg: mppASchermo };
  if (!corre) requestAnimationFrame(disegnaPassaggio);
}
function disegnaPassaggio() {
  const P = passaggio; if (!P || !telaPassaggio) return;
  const dpr = devicePixelRatio || 1, cv = telaPassaggio, W = Math.round(tela.clientWidth * dpr), H = Math.round(tela.clientHeight * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  // (finché la vista nuova non è pronta, cioè posata alla sua grandezza, l'istantanea resta piena e ferma; oltre gli 8 s si
  // smette di aspettare. Poi il riferimento è la grandezza dell'istantanea, non quella del momento in cui è pronta)
  const adesso = performance.now(), pronta = !P.pronto || P.pronto() || adesso - P.inizio > 8000;
  if (pronta && P.t0 == null) { P.t0 = adesso; P.m0 = misura(); }
  const m = pronta ? misura() : null, rif = P.mppImg > 0 ? P.mppImg : P.m0, k = rif > 0 && m > 0 ? rif / m : 1;
  const a = pronta ? Math.max(0, 1 - Math.abs(Math.log(k)) / RAGGIO_DISSOLVENZA) : 1;
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  if (a <= 0) { passaggio = null; return; }
  const [fx, fy] = P.centro ? [P.centro[0] * dpr, P.centro[1] * dpr] : [W / 2, H / 2];
  c.globalAlpha = a; c.setTransform(k, 0, 0, k, fx - k * fx, fy - k * fy); c.drawImage(P.img, 0, 0, W, H); c.globalAlpha = 1;
  requestAnimationFrame(disegnaPassaggio);
}
function fermaPassaggio() { passaggio = null; if (telaPassaggio) { const c = telaPassaggio.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, telaPassaggio.width, telaPassaggio.height); } }
// ---------- GLI ATOMI IN TRE DIMENSIONI (il bagno molecolare pieno), ai livelli più profondi della mappa: le molecole
// dell'acqua sotto i dieci nanometri, il grano del minerale in fondo alla roccia (mappa.js, scenaAtomi, dice se c'è una scena
// e quale, e a quale zoom: zSoglia). La vista vuole una tela tutta sua: se ne monta una nuova sopra la mappa (sotto i
// comandi). Il passaggio è una funzione della scala, con UNA SOGLIA SOLA nei due versi: gli atomi ci sono quando i metri per
// pixel sono sotto quelli della soglia (mppAtomi0), e non ci sono sopra. Ci si passa con la rotella (la catena, più sotto).
// (Prima si usciva alla grandezza a cui si era entrati — un passo oltre la soglia, diverso a ogni strada —, e dopo esserne
// usciti gli atomi tornavano solo riavvicinandosi del 5% in più: una porta che si apriva in un punto e si chiudeva in un altro.)
// Senza scheda grafica (o se il contesto non nasce) resta l'immagine piatta di mappa.js.
let telaAtomi = null, vistaAtomi = null, chiaveAtomi = null, bottoneAtomi = null, senzaAtomi3D = false;
function smontaAtomi() {
  smontaQuanti(); quando.sgancia(fonteAtomi); fonteAtomi = null; // (l'istante del bagno torna al mondo)
  if (vistaAtomi) { try { vistaAtomi.libera(); } catch { /* già perso */ } }
  bagnoDaMicro = false; telaAtomi?.remove(); bottoneAtomi?.remove(); telaAtomi = null; vistaAtomi = null; bottoneAtomi = null; chiaveAtomi = null; coloreAtomoVisto = null; mppAtomi0 = 0;
}
// i metri per pixel (della pagina) della mappa del livello 5 a uno zoom: quelli di misura()
function mppMappa(c) { const dpr = devicePixelRatio || 1; if (c.suAcqua) return ((c.latoAcqua ?? 1) / c.z) * dpr; const r = rocciaDi(c); return r ? (r.larghezzaM / c.z) * dpr : null; }
// dagli atomi all'immagine piatta, alla stessa grandezza a schermo (z dalla grandezza vera): gli atomi restano montati
// (trasparenti: alla soglia la dissolvenza li ha già spenti) finché il gesto non finisce, per poterci tornare
function esciDagliAtomi() {
  const mpp = misura(), r = rocciaDi(camMappa), dpr = devicePixelRatio || 1;
  if (r && mpp > 0) camMappa.z = ((camMappa.suAcqua ? camMappa.latoAcqua ?? 1 : r.larghezzaM) * dpr) / mpp;
  if (telaAtomi) telaAtomi.style.opacity = '0'; disegna(); dove();
}
// GLI ATOMI SI FONDONO CON L'IMMAGINE PIATTA secondo la scala, non col tempo: alla soglia mppAtomi0 sono trasparenti, e
// diventano pieni a un terzo di quella grandezza; nel mezzo l'immagine piatta sotto segue la stessa scala. Avanti e indietro
// passano per gli stessi stati. (A MANO, dichiarato: la dissolvenza su un fattore 3 di scala)
let mppAtomi0 = 0;
function fondiAtomi() {
  if (!telaAtomi || !(mppAtomi0 > 0)) return; const mpp = misura(); if (!(mpp > 0)) return;
  const a = Math.max(0, Math.min(1, Math.log(mppAtomi0 / mpp) / Math.log(3))); telaAtomi.style.opacity = String(a);
  if (a < 1 && bagnoDaMicro && vistaMicro) { vistaMicro.camera.d = vistaMicro.dDaMpp(mpp); return; }
  if (a < 1 && camMappa) { const r = rocciaDi(camMappa), dpr = devicePixelRatio || 1; if (r) { camMappa.z = ((camMappa.suAcqua ? camMappa.latoAcqua ?? 1 : r.larghezzaM) * dpr) / mpp; disegna(); } }
}
function montaAtomi() {
  const mm = Math.min(tela.width, tela.height);
  let sc = null; try { sc = camMappa && !senzaAtomi3D ? scenaAtomi(camMappa, telaAtomi ? 0 : mm) : null; } catch (err) { console.warn(err); sc = null; }
  if (!sc) { if (telaAtomi) smontaAtomi(); return; }
  if (sc.chiave === chiaveAtomi) return; // stesso punto, stessa scala: la scena c'è già
  montaBagno(sc.luogo(), sc.chiave, misura(), {}, sc.zSoglia > 0 ? mppMappa({ ...camMappa, z: sc.zSoglia }) : 0);
}
// IL BAGNO MOLECOLARE PIENO (molecole_pdb/vista_pieno.js) sulla sua tela: il luogo del padre (mappa.js scenaAtomi), la camera
// alla grandezza a cui si era (mppPrima, metri per pixel della pagina); mppSoglia: la soglia del passaggio (se non c'è, quella
// d'ingresso). Anche window.__camera.montaBagno (le prove).
function montaBagno(luogo, chiave, mppPrima, opz = {}, mppSoglia = 0) {
  smontaAtomi();
  try {
    telaAtomi = document.createElement('canvas'); telaAtomi.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; tela.parentNode.insertBefore(telaAtomi, tela.nextSibling);
    vistaAtomi = creaVistaPieno(telaAtomi, { conserva: true, tempoMondo: () => quando.istante, ...opz }); // (il bagno parte dall'istante di chi guarda)
    vistaAtomi.carica(luogo); vistaAtomi.avvia(); chiaveAtomi = chiave; scenaAtomiOra = null; fonteAtomi = fonteDelBagno(vistaAtomi.orologio); quando.aggancia(fonteAtomi);
    $('dove').textContent = luogo.dove ? `il mezzo molecolare: ${luogo.dove}` : 'il mezzo molecolare';
    // la camera parte alla grandezza a cui si era (niente salto): lo schermo alto quanto era alto un attimo prima, e guarda
    // come l'immagine piatta: dall'alto, il piano x–y con la x a destra e la y in su (la ruota solo chi trascina). Il mezzo è
    // pieno: niente copie periodiche, le celle si generano dove si guarda
    { const c = vistaAtomi.camera; c.yaw = 0; c.pitch = 0; if (mppPrima > 0) c.dist = (mppPrima * tela.clientHeight) / (2 * Math.tan((c.fov || 0.6) / 2)) * 1e9; vistaAtomi.cambia(); }
    mppAtomi0 = mppSoglia > 0 ? mppSoglia : mppPrima > 0 ? mppPrima : 0; telaAtomi.style.opacity = mppAtomi0 > 0 ? '0' : '1'; fondiAtomi();
    precaricaQuanti(); // (i moduli della scala quantistica: così il passaggio, quando viene, è immediato)
  } catch (err) { console.warn('il bagno molecolare non si è potuto montare: resta l\'immagine piatta', err); smontaAtomi(); senzaAtomi3D = true; }
}
// ---------- LA SCENA 3D A SCALA BATTERICA (micro3d.js, vista_micro.js): fra l'immagine piatta della materia e gli atomi.
// Avvicinandosi a un punto (livello 5) la scena di quel punto si prepara in un filo (micro3d.worker.js: il suolo, o l'acqua di
// mare con la vita della rete); quando il campione (200–300 µm) è largo quanto lo schermo si entra in lei, alla stessa
// grandezza; si esce alla stessa soglia. Più giù, a 200 nm di schermo, l'acqua (o il grano) diventa il bagno molecolare.
let microDalMondo = false; // (la scena 3D si è aperta dal mondo 3D: risalendo si torna lì)
let telaMicroBox = null, vistaMicro = null, chiaveMicro = null, infoMicro = null, filoMicro = null, baseMicro = null, bagnoDaMicro = false;
const sceneMicro = new Map(), chiesteMicro = new Set();
const MICRO_ATOMI = 2e-7; // m: l'altezza dello schermo sotto cui si scende nel bagno molecolare [L]
// (il punto si arrotonda a celle di 1e-5 del giro, ~400 m su un pianeta come la Terra: la scena è un campione del luogo, e
// avvicinandosi verso il cursore il punto scivola; senza arrotondare ogni passo chiederebbe una scena nuova) [L]
const Q_MICRO = 1e5;
function puntoMicro(c) { const S = superficieDi(c.via); if (!S || !c.roccia) return null; const u = (Math.floor((((c.roccia.cx % 1) + 1) % 1) * Q_MICRO) + 0.5) / Q_MICRO, v = (Math.floor(Math.max(0, Math.min(0.9999, c.roccia.cy * 2)) * Q_MICRO) + 0.5) / Q_MICRO;
  return { S, lon: u * 360 - 180, lat: 90 - v * 180, acqua: c.suAcqua ? 1 : 0, chiave: `${S.k}|${u.toFixed(6)}|${v.toFixed(6)}|g${gradinoVita()}` }; }
function chiediMicro(c) {
  const p = puntoMicro(c); if (!p || sceneMicro.has(p.chiave) || chiesteMicro.has(p.chiave)) return;
  try {
    if (!filoMicro) { filoMicro = new Worker(new URL('../vita/micro3d.worker.js', import.meta.url), { type: 'module' });
      filoMicro.onmessage = (e) => { const d = e.data; chiesteMicro.delete(d.id); if (d.errore) { console.warn('micro3d:', d.errore); sceneMicro.set(d.id, null); return; } sceneMicro.set(d.id, d); if (sceneMicro.size > 6) sceneMicro.delete(sceneMicro.keys().next().value); }; }
    if (baseMicro !== p.S.k) { filoMicro.postMessage({ tipo: 'base', k: p.S.k, v: JSON.parse(p.S.k), mare: p.S.mare, se: p.S.se, cl: p.S.cl, seme: p.S.seme }); baseMicro = p.S.k; }
    chiesteMicro.add(p.chiave); filoMicro.postMessage({ tipo: 'scena', id: p.chiave, lon: p.lon, lat: p.lat, acqua: p.acqua, gradino: gradinoVita() });
  } catch (err) { console.warn('la scena 3D non si prepara:', err); }
}
const microPronta = (c) => { const p = puntoMicro(c); return p ? sceneMicro.get(p.chiave) || null : null; };
function smontaMicro() { if (vistaMicro) vistaMicro.libera(); telaMicroBox?.remove(); telaMicroBox = null; vistaMicro = null; chiaveMicro = null; infoMicro = null; bagnoDaMicro = false; }
// monta (in modo sincrono serve la vista già creata: la si crea appena i dati arrivano, nascosta) e mette la camera a mpp
async function preparaMicro(m) {
  if (chiaveMicro === m.id && vistaMicro) return; smontaMicro(); chiaveMicro = m.id; infoMicro = m;
  telaMicroBox = document.createElement('div'); telaMicroBox.style.cssText = 'position:absolute;inset:0;visibility:hidden'; tela.parentNode.insertBefore(telaMicroBox, tela.nextSibling);
  try { const v = await creaVistaMicro(telaMicroBox, m.dati, { mU: 1e-6 / m.U }); if (chiaveMicro !== m.id) { v.libera(); return; } vistaMicro = v; v.sospendi(true); }
  catch (err) { console.warn('la scena 3D non si monta:', err); smontaMicro(); }
}
function mostraMicro(mpp) { if (!vistaMicro) return false; vistaMicro.camera.d = vistaMicro.dDaMpp(mpp); vistaMicro.camera.ta = [vistaMicro.box[0] / 2, vistaMicro.box[1] / 2, -vistaMicro.box[2] * 0.15]; vistaMicro.camera.elU = 0; telaMicroBox.style.visibility = 'visible'; vistaMicro.sospendi(false); return true; }
function nascondiMicro() { if (telaMicroBox) telaMicroBox.style.visibility = 'hidden'; vistaMicro?.sospendi(true); }
// il granello della scena micro che il bersaglio della camera tocca (micro3d.js grani: centro e raggio nelle unità della scatola,
// l'indice del minerale): dentro un granello si scende nel suo cristallo, con la sua taglia; fuori, nel poro. → null se non ci sono granelli
function granoSottoMira() {
  const G = infoMicro?.grani, t = vistaMicro?.camera.ta, U = infoMicro?.U; if (!G?.length || !t || !(U > 0)) return null; let g = null, dmin = Infinity;
  for (const q of G) { const d = Math.hypot(t[0] - q[0], t[1] - q[1], t[2] - q[2]) - q[3]; if (d < dmin) { dmin = d; g = q; } }
  return { dentro: dmin < 0, nome: infoMicro.minerali?.[g[4]] ?? null, dM: (2 * g[3] / U) * 1e-6, distM: (dmin / U) * 1e-6 };
}
// la cellula della scena micro che contiene il bersaglio (micro3d.js celle: capsule dai capi a, b e raggio r) → null o { gilda }
function cellaSottoMira() {
  const C = infoMicro?.celle, t = vistaMicro?.camera.ta; if (!C?.length || !t) return null;
  for (const c of C) { const ab = [c[3] - c[0], c[4] - c[1], c[5] - c[2]], at = [t[0] - c[0], t[1] - c[1], t[2] - c[2]], l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
    const u = l2 > 0 ? Math.max(0, Math.min(1, (at[0] * ab[0] + at[1] * ab[1] + at[2] * ab[2]) / l2)) : 0, d = Math.hypot(at[0] - u * ab[0], at[1] - u * ab[1], at[2] - u * ab[2]); if (d < c[6]) return { gilda: c[7] }; }
  return null;
}
function luogoMicro() { // il luogo del bagno sotto la scena: l'acqua del mare di quel punto, il granello sotto la mira coi suoi pori pieni, o l'acqua del poro
  const c = camMappa, p = c && puntoMicro(c); if (!p) return null; const ind = `${p.S.k}/micro/${p.lon.toFixed(5)},${p.lat.toFixed(5)}`;
  let sopra = null; try { sopra = vistaMicro?.mediaColore() ?? null; } catch { sopra = null; } // (il colore della scena da cui si scende: l'ottica degli atomi parte da lì, ΔE 0 da lontano)
  if (infoMicro?.acqua && p.S.mare?.esiste) return luogoDelModello({ indirizzo: ind, lato: 0, mezzo: 'acqua', pianeta: p.S.P, campione: campioneAcqua(p.S.mare, { lon: p.lon, lat: p.lat, latoM: 1e-8, acqua: true }), coloreSopra: sopra });
  // dentro una cellula: il suo citoplasma (citoplasma.js: i metaboliti misurati in E. coli; le proteine ancora no)
  if (cellaSottoMira()) { const T = infoMicro?.bagno?.campione?.T ?? p.S.P?.clima?.T ?? 298, l = luogoDelModello({ indirizzo: `${ind}/cellula`, lato: 0, mezzo: 'acqua', pianeta: p.S.P, campione: campioneCitoplasma({ T }), coloreSopra: sopra }); l.dove = `il citoplasma di un batterio: ${campioneCitoplasma({ T }).legge}`; return l; }
  const B = infoMicro?.bagno, g = granoSottoMira(), phi = Math.max(0.05, Math.min(0.45, infoMicro?.porosita ?? 0.3));
  // nel poro, lontano dai granelli più di 1 µm [L], e il poro è per lo più pieno: l'acqua dei pori (campione.js acquaDeiPori)
  if (g && !g.dentro && g.distM > 1e-6 && B?.campione && B.saturazione >= 0.5) { const l = luogoDelModello({ indirizzo: `${ind}/poro`, lato: 0, mezzo: 'acqua', pianeta: p.S.P, campione: B.campione, coloreSopra: sopra }); l.dove = `l'acqua del poro, a ${(g.distM * 1e6).toFixed(1)} µm dal granello di ${g.nome}`; return l; }
  const mins = g?.nome ? [{ nome: g.nome, frazione: 1 }] : B ? B.minerali : (infoMicro?.minerali?.length ? infoMicro.minerali : ['quarzo']).map((nome) => ({ nome, frazione: 1 }));
  const l = luogoDelModello({ indirizzo: g ? `${ind}/granello` : ind, lato: 0, mezzo: 'roccia', pianeta: p.S.P, minerali: mins, porosita: phi, saturazione: B ? B.saturazione : 1, campione: B?.campione ?? null, coloreSopra: sopra, organico: B ? faseOrganica() : null }); // (nel suolo: la sostanza organica sulle pareti dei pori)
  if (g?.nome) l.granoM = g.dM; // (un granello del suolo è di solito un cristallo solo: la taglia dei grani del bagno è la sua)
  return l;
}
// ---------- SOTTO GLI ATOMI: LA SCALA QUANTISTICA (src/tre/quanti.js, creaQuanti(N, { atomo, luogo, scala }): un altro
// modulo). Si monta sopra gli atomi, alla grandezza a cui si è arrivati (scala: l'altezza dello schermo, in metri), con
// l'atomo che si aveva sotto gli occhi e il luogo di quella materia. Se il modulo non c'è ancora lo si dice, e si resta qui.
let telaQuanti = null, vistaQuanti = null, nucleoQuanti = null, ultimoAtomo = null, quantiAssenti = false, scenaAtomiOra = null, telaDensita = null, cicloDensita = 0;
function smontaQuanti() {
  try { vistaQuanti?.libera?.(); nucleoQuanti?.libera?.(); } catch { /* già perso */ }
  cancelAnimationFrame(cicloDensita); cicloDensita = 0; telaDensita?.remove(); telaDensita = null;
  telaQuanti?.remove(); telaQuanti = null; vistaQuanti = null; nucleoQuanti = null; ultimaQuanti = 0;
  if (telaAtomi) telaAtomi.style.transform = '';
}
// LA SCALA QUANTISTICA CONTINUA LO ZOOM: non è un'altra vista che prende il posto degli atomi, ma lo stesso atomo più da
// vicino. (1) Si fonde con gli atomi secondo la grandezza a schermo, non col tempo: il peso w = pesoDiscreto (eredita.js)
// di quante volte l'atomo è più grande sullo schermo di quando si è entrati (alta / g), con la rampa larga FUSIONE_QUANTI:
// w = 0 alla grandezza d'ingresso, 1 a un trentesimo di quella. Le due viste stanno alla stessa scala: gli atomi, fermi
// alla loro camera più vicina, seguono lo zoom ingranditi di alta / g attorno al centro (da lì si è scesi), e la tela dei
// quanti (opaca) sta sopra con opacità w: a schermo w·quanti + (1 − w)·atomi, la luce totale conservata. (Prima la
// dissolvenza andava su un fattore 3, dentro un solo scatto di mezza decade, con gli atomi fermi sotto: un salto.)
// (A MANO, dichiarato: la larghezza della rampa, una decade e mezza: sotto la decade una mezza decade di zoom cambia tutto.)
// (2) Sotto gli eventi dello strumento c'è sempre il CAMPO, la densità di carica attorno al nucleo dell'atomo guardato, a
// ogni decade (quanti.js): la densità elettronica di Slater, la cui superficie a 0,001 e/a₀³ è la sfera che si vedeva da fuori;
// dentro, i gusci e poi, sotto il raggio dell'1s, la densità di contatto, uniforme; sotto ƛ = 386 fm la carica che il vuoto
// polarizzato mette attorno al nucleo (Uehling 1935, in magenta: negativa); il nucleo con la sua densità di carica misurata
// (raggi di Angeli e Marinova 2013, forma di Fermi o dell'oscillatore); sotto, le istantanee dei nucleoni, mai più vicini di
// 0,9 fm. Ogni decade di densità è una fascia appena più chiara (le isolinee in log ρ): a ogni ingrandimento c'è una
// superficie da vedere, come chiede la continuità (rapporto «Generatore multiscala», §5).
// (3) IL COLORE DEL CAMPO È QUELLO DELL'ATOMO: la densità elettronica è l'atomo stesso, la sfera vista da vicino. Il suo colore
// è quello della sfera vista da fuori, l'ultima volta che la camera degli atomi le stava fuori (guardaAtomo; se manca, lo
// schermo entrando), `media0`: il guadagno di ogni canale si
// sceglie perché la media a schermo della densità, alla grandezza d'ingresso, sia proprio quella. Così nella fusione la media
// del colore e la luminanza si conservano (w·densità + (1 − w)·atomi con le due medie uguali). Le misure dello strumento,
// i punti, restano nel verde del suo fosforo: quello è lo strumento, non l'atomo. (Prima il campo era nel verde del
// fosforo, scuro: dalla sfera colorata al verde un salto di ΔE ≈ 25 in un passo di mezza decade.)
const FUSIONE_QUANTI = 10 ** 1.5;
// L'ATOMO VISTO DA FUORI: a ogni scatto della rotella sugli atomi, finché la camera sta fuori dalla sfera dell'atomo più
// vicino al punto guardato, la media a schermo della tela degli atomi. L'ultima è la sfera vista da vicino: il colore che la
// densità deve avere (densitaQuanti, 3). (Dentro la sfera la vista degli atomi non la disegna più: si vede ciò che c'è dietro.)
let coloreAtomoVisto = null;
function guardaAtomo() {
  const sc = vistaAtomi?.scena?.(); if (!vistaAtomi || !sc || !telaAtomi || telaQuanti) return;
  const u = { m: 1, nm: 1e-9, A: 1e-10 }[sc.unita || 'nm'] || 1e-9, c = vistaAtomi.camera, b = c.bersaglio.map((x) => (x * 1e-9) / u), P = sc.atomi.pos; let i0 = -1, d0 = Infinity;
  for (let i = 0; i < P.length / 3; i++) { const d = (P[3 * i] - b[0]) ** 2 + (P[3 * i + 1] - b[1]) ** 2 + (P[3 * i + 2] - b[2]) ** 2; if (d < d0) { d0 = d; i0 = i; } }
  if (i0 < 0 || !((c.dist * 1e-9) / u > sc.atomi.raggio[i0] + Math.sqrt(d0))) return;
  try { coloreAtomoVisto = mediaTela(telaAtomi); } catch { /* resta quello di prima */ }
}
// la media del colore a schermo (sRGB, 0–255) di una tela: la si riduce a 16×16 col filtro del navigatore
const mediaTela = (cv) => { if (!cv) return null; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.drawImage(cv, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data, m = [0, 0, 0]; for (let i = 0; i < 256; i++) for (let k = 0; k < 3; k++) m[k] += d[4 * i + k] / 256; return m; };
function densitaQuanti(Qc, atomo, alta, media0 = null) {
  // (la densità sta sotto la tela dei quanti, a fusione normale sugli atomi: w·densità + (1 − w)·atomi; i punti dello strumento
  // vi si sommano sopra, la tela dei quanti a fusione «screen», nera dove non c'è misura. Prima la densità stava sopra in
  // «screen» con la stessa opacità: a metà fusione il prodotto atomi × densità toglieva luce, la media scendeva)
  telaDensita = document.createElement('canvas'); telaDensita.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; telaQuanti.parentNode.insertBefore(telaDensita, telaQuanti); telaQuanti.style.mixBlendMode = 'screen';
  const Z = atomo.Z, d = Qc.densitaAtomo(Z, atomo.carica || 0), a0 = Qc.AU.a0, nuc = Qc.nucleo(Z), iso = 0.001 / a0 ** 3;
  // (la densità di carica del nucleo, e/m³: il profilo dei protoni normalizzato a Z)
  let norma = 0; if (nuc.protoni) { const top = 12, n = 600; for (let i = 0; i < n; i++) { const r = ((i + 0.5) / n) * top; norma += nuc.protoni.densita(r) * 4 * Math.PI * r * r * (top / n); } }
  const rhoN = (r) => (nuc.protoni && norma > 0 ? (Z * nuc.protoni.densita(r * 1e15)) / norma * 1e45 : 0), top = Math.log10(0.16e45), bassa = Math.log10(iso);
  const luce = (rho) => { if (!(rho > 0)) return 0; const L = Math.log10(rho), x = (L - bassa) / (top - bassa); if (x < -0.15) return 0; return Math.max(0, Math.min(1, 0.12 + 0.5 * x)) * (0.82 + 0.18 * Math.cos(2 * Math.PI * L)); };
  const elettroni = (r) => { const rho = d.rho(r / a0) / a0 ** 3; return luce(rho) + Math.exp(-((rho / iso - 1) ** 2) / 0.02) * 0.35; }; // (la densità e la sua superficie)
  // IL GUADAGNO DI OGNI CANALE (vedi sopra, 3): la media a schermo, alla grandezza d'ingresso, di min(1, 0,8·G·elettroni(r))
  // deve dare media0; la si cerca per bisezione su un campione dei pixel (r dal centro). Senza media0: il verde del fosforo.
  let G = [0.25, 1.0, 0.18];
  if (media0 && telaDensita.clientWidth > 0) {
    const W = telaDensita.clientWidth, H = telaDensita.clientHeight, mpp = alta / H, passo = Math.max(1, Math.sqrt((W * H) / 4096)), campione = [], [cx, cy] = centroAtomo(W, H);
    for (let y = passo / 2; y < H; y += passo) for (let x = passo / 2; x < W; x += passo) campione.push(elettroni(Math.max(Math.hypot(x - cx, y - cy), 0.25) * mpp));
    // (oltre il guadagno che satura anche il punto più debole dello schermo non si guadagna più niente all'ingresso: è il tetto)
    const media = (g) => campione.reduce((a, e) => a + Math.min(1, 0.8 * g * e), 0) / campione.length, debole = campione.reduce((a, e) => (e > 0 && e < a ? e : a), Infinity), tetto = 1 / (0.8 * debole);
    if (Number.isFinite(tetto)) G = media0.map((m) => { const voluto = m / 255; if (!(voluto > 0)) return 0; if (media(tetto) <= voluto) return tetto; let lo = 0, hi = tetto; for (let it = 0; it < 40; it++) { const mm = 0.5 * (lo + hi); if (media(mm) < voluto) lo = mm; else hi = mm; } return 0.5 * (lo + hi); });
  }
  let ultima = 0, centroPrima = '';
  const disegna1 = () => {
    cicloDensita = requestAnimationFrame(disegna1); if (!telaDensita) return; const g = grandezzaQuanti(); if (!(g > 0)) return;
    const a = pesoDiscreto(alta / g / Math.sqrt(FUSIONE_QUANTI), Math.log2(FUSIONE_QUANTI)); telaQuanti.style.opacity = String(a); telaDensita.style.opacity = String(a);
    // (gli atomi, sotto, seguono lo zoom ingranditi attorno al punto dello schermo dove sta l'atomo: lì è l'àncora della rotella)
    const cw = telaDensita.clientWidth, ch = telaDensita.clientHeight, [ax, ay] = centroAtomo(cw, ch);
    if (telaAtomi) { const k = a < 1 ? Math.max(1, alta / g) : 1; telaAtomi.style.transformOrigin = `${ax}px ${ay}px`; telaAtomi.style.transform = k > 1 ? `scale(${k})` : ''; }
    // la tela della densità in pixel del dispositivo (assegnare la misura svuota la tela: solo se cambia)
    const dd = devicePixelRatio || 1, W = Math.round(cw * dd), H = Math.round(ch * dd); if (!W || !H) return; if (telaDensita.width !== W || telaDensita.height !== H) { telaDensita.width = W; telaDensita.height = H; ultima = 0; }
    const cc = `${(ax * dd).toFixed(1)}|${(ay * dd).toFixed(1)}`; if (Math.abs(g / ultima - 1) < 1e-3 && cc === centroPrima) return; ultima = g; centroPrima = cc;
    const x = telaDensita.getContext('2d'), mpp = g / H, X = ax * dd, Y = ay * dd, R = Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y)), grad = x.createRadialGradient(X, Y, 0, X, Y, R), n = 96;
    for (let k = 0; k <= n; k++) { const rp = k === 0 ? 0 : 0.25 * Math.pow(R / 0.25, (k - 1) / (n - 1)), r = Math.max(rp, 0.25) * mpp, e = elettroni(r), v = r < 4 * Qc.LAMBDA_E ? luce(Qc.caricaUehling(Z, r)) : 0, nN = luce(rhoN(r));
      const c = [G[0] * e + 0.9 * v + 0.95 * nN, G[1] * e + 0.3 * v + 0.85 * nN, G[2] * e + 0.9 * v + 0.5 * nN].map((q) => Math.round(255 * Math.min(1, q * 0.8)));
      grad.addColorStop(Math.min(1, rp / R), `rgb(${c[0]},${c[1]},${c[2]})`); }
    x.fillStyle = grad; x.fillRect(0, 0, W, H);
  };
  telaQuanti.style.opacity = '0'; disegna1();
}
// LA SOGLIA DELLA SCALA QUANTISTICA, una sola nei due versi: lo schermo alto quanto è alto nel bagno con la camera a 0,1 nm
// dal punto guardato (DIST_QUANTI, nm: lì la camera è dentro la nube di ogni atomo, il cui raggio a 0,001 u.a. è di 1–2 Å).
// Sotto, la scala quantistica; sopra, gli atomi. (Prima si entrava a 0,1 nm e si usciva alla grandezza a cui si era entrati:
// uno scatto più in là, diverso a ogni strada.)
const DIST_QUANTI = 0.1;
const altezzaQuanti = () => 2 * DIST_QUANTI * 1e-9 * Math.tan(((vistaAtomi?.camera?.fov) || 0.6) / 2);
// i moduli si caricano quando si montano gli atomi: il passaggio, quando viene, non aspetta
let moduliQuanti = null;
function precaricaQuanti() { if (moduliQuanti || quantiAssenti) return; Promise.all([import('../tre/quanti.js'), import('./quanti.js')]).then(([mod, Qc]) => { moduliQuanti = { mod, Qc }; }).catch(() => { quantiAssenti = true; }); }
// dove sta l'atomo sullo schermo della scala quantistica (pixel della pagina): il centro del corpo visto dalla camera
let rapportoQuanti = 1; // (la profondità dell'atomo sulla distanza del punto guardato nel bagno, all'ingresso: per la scala)
function centroAtomo(W, H) {
  const c = nucleoQuanti?.camera; if (!c || !c.assi) return [W / 2, H / 2]; const a = c.assi, p = c.pos, ty = Math.tan(c.fov / 2), tx = (ty * W) / Math.max(1, H);
  const x = -(p[0] * a[0] + p[1] * a[3] + p[2] * a[6]), y = -(p[0] * a[1] + p[1] * a[4] + p[2] * a[7]), z = p[0] * a[2] + p[1] * a[5] + p[2] * a[8]; // (occhio → atomo negli assi della camera; z: la profondità)
  return z > 0 ? [W / 2 + (x / z / tx) * (W / 2), H / 2 - (y / z / ty) * (H / 2)] : [W / 2, H / 2];
}
// SCENDERE NELLA SCALA QUANTISTICA (la catena della rotella, quando lo schermo passa sotto altezzaQuanti): l'atomo è quello
// più vicino all'àncora del gesto (il punto verso cui si scende: l'atomo sotto il cursore), o al punto guardato; la camera
// lo vede dove lo si vedeva negli atomi — allo stesso pixel e alla stessa grandezza —, così non salta niente.
function montaQuanti(ancora = null) {
  if (telaQuanti) return true; if (quantiAssenti) { $('dove').textContent = 'Sotto gli atomi: la scala quantistica (src/tre/quanti.js) non si è potuta montare. Qui finisce, per ora, la scala.'; return false; }
  if (!moduliQuanti) { precaricaQuanti(); return false; }
  const { mod, Qc } = moduliQuanti, alta = (misura() || 0) * tela.clientHeight, r = camMappa ? rocciaDi(camMappa) : null, sc = vistaAtomi?.scena?.(); if (!sc || !(alta > 0) || typeof mod.creaQuanti !== 'function') return false;
  let media0 = coloreAtomoVisto; if (!media0) { try { media0 = mediaTela(istantanea()); } catch { media0 = null; } } // (il colore della sfera vista da fuori, o lo schermo entrando: quello della densità, vedi densitaQuanti)
  try {
    const u = { m: 1, nm: 1e-9, A: 1e-10 }[sc.unita || 'nm'] || 1e-9, cb = vistaAtomi.camera, b = (ancora || cb.bersaglio).map((x) => (x * 1e-9) / u), P = sc.atomi.pos; let i0 = 0, d0 = Infinity;
    for (let i = 0; i < P.length / 3; i++) { const d = (P[3 * i] - b[0]) ** 2 + (P[3 * i + 1] - b[1]) ** 2 + (P[3 * i + 2] - b[2]) ** 2; if (d < d0) { d0 = d; i0 = i; } }
    const atomo = Qc.atomoDaScena(sc, i0, { indirizzo: `${r?.luogo?.indirizzo || r?.base?.luogo?.indirizzo || chiaveAtomi}/atomo ${i0}` });
    // dove si vedeva l'atomo nel bagno: le sue coordinate nella camera degli atomi (nm), in unità della tangente del campo
    const cy = Math.cos(cb.yaw), sy = Math.sin(cb.yaw), cp = Math.cos(cb.pitch), sp = Math.sin(cb.pitch), dx = [cy, 0, -sy], su = [sy * sp, cp, cy * sp], ind = [sy * cp, -sp, cy * cp];
    const occhio = [0, 1, 2].map((e) => cb.bersaglio[e] + cb.dist * ind[e]), q = [0, 1, 2].map((e) => (P[3 * i0 + e] * u) / 1e-9 - occhio[e]), zA = -(q[0] * ind[0] + q[1] * ind[1] + q[2] * ind[2]);
    const tB = Math.tan((cb.fov || 0.6) / 2), nx = zA > 0 ? (q[0] * dx[0] + q[1] * dx[1] + q[2] * dx[2]) / zA / tB : 0, ny = zA > 0 ? (q[0] * su[0] + q[1] * su[1] + q[2] * su[2]) / zA / tB : 0; // (in altezze dello schermo / 2)
    telaQuanti = document.createElement('canvas'); telaQuanti.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;outline:none'; (telaAtomi || tela).parentNode.insertBefore(telaQuanti, (telaAtomi || tela).nextSibling);
    nucleoQuanti = creaNucleo(telaQuanti, { conserva: true });
    vistaQuanti = mod.creaQuanti(nucleoQuanti, { atomo, luogo: null, scala: atomo.scala });
    // la camera alla profondità a cui l'atomo stava negli atomi (la stessa grandezza a schermo), spostata di lato perché lo si
    // veda allo stesso pixel; rapportoQuanti tiene la scala dello schermo uguale a quella del bagno (il punto guardato)
    const tQ = Math.tan((nucleoQuanti.camera.fov || 0.75) / 2), D = zA > 0 ? (zA * 1e-9 * tB) / tQ : alta / (2 * tQ); rapportoQuanti = zA > 0 ? zA / cb.dist : 1;
    nucleoQuanti.attacca(vistaQuanti.corpo, { distanza: D }); { const c = nucleoQuanti.camera, a = c.assi; for (let e = 0; e < 3; e++) c.pos[e] -= D * tQ * (nx * a[3 * e] + ny * a[3 * e + 1]); }
    nucleoQuanti.avvia();
    try { densitaQuanti(Qc, atomo, altezzaQuanti(), media0); } catch (err) { console.warn('la densità sotto la scala quantistica:', err); }
    return true;
  } catch (err) { console.warn('la scala quantistica non si è potuta montare', err); smontaQuanti(); quantiAssenti = true; return false; }
}
// l'altezza dello schermo nella scala quantistica (metri), nella stessa misura del bagno: dalla profondità dell'atomo davanti
// alla camera (rapportoQuanti la riporta al punto guardato del bagno). IL FONDO: la camera arriva al bordo del nucleo
// (quanti.js distanzaMinima) e lì lo zoom finisce, la scala più piccola.
const grandezzaQuanti = () => { const c = nucleoQuanti?.camera; if (!c || !c.assi) return null; const p = c.pos, a = c.assi, z = p[0] * a[2] + p[1] * a[5] + p[2] * a[8]; return z > 0 ? (2 * Math.tan(c.fov / 2) * z) / rapportoQuanti : null; };
// ---------- IL MONDO IN TRE DIMENSIONI (src/tre): dal cosmo fino al suolo, lo spazio in cui ci si
// muove prende il posto della mappa piatta (che resta: senza WebGL2, e a richiesta col bottone «mappa piatta»). Una tela
// nuova sopra #tela; il motore ha il suo ciclo. La camera della mappa (camMappa) segue: dice a che livello e dove si è,
// così il pannello, il percorso e il ritorno alla mappa piatta restano giusti. In fondo, a pochi metri dal suolo,
// avvicinandosi ancora si passa al livello 5 (la roccia o l'acqua di quel punto: rocciaDi, montaAtomi).
let telaMondo = null, mondo3d = null, universo3d = null, barraMondo = null, segniMondo = null, bricioleOra = '', senzaMondo3D = false, cursoreMondo = null, orologioMondo = 0, bottoneMondo = null, mondoPosato = false, primoMondo = true;
const VERSIONE_SALVATAGGI = 2, CHIAVE_BOLLA = `stateyour.bolla3d.v${VERSIONE_SALVATAGGI}`;
const ANNO_S = 31557600, VELOCITA_MONDO = [1, 60, 600, 3600, 21600, 86400, 604800, 2592000, ANNO_S, 100 * ANNO_S, 1e4 * ANNO_S, 1e6 * ANNO_S, 1e8 * ANNO_S];
const diceTempo = (v) => (v === 1 ? 'tempo vero' : v < 60 ? `${v.toLocaleString('it-IT', { maximumSignificantDigits: 2 })} secondi al secondo` : v < 3600 ? `${v / 60} minuti al secondo` : v < 86400 ? `${v / 3600} ore al secondo` : v < ANNO_S ? `${Math.round(v / 86400)} giorni al secondo` : v === ANNO_S ? 'un anno al secondo' : v < 1e6 * ANNO_S ? `${(v / ANNO_S).toLocaleString('it-IT')} anni al secondo` : `${(v / ANNO_S / 1e6).toLocaleString('it-IT')} milioni di anni al secondo`);
function smontaMondo() {
  clearInterval(orologioMondo); orologioMondo = 0; quando.sgancia(fonteMondo); fonteMondo = null;
  if (mondo3d) { try { universo3d?.libera(); mondo3d.libera(); } catch { /* già perso */ } }
  telaMondo?.remove(); barraMondo?.remove(); segniMondo?.remove(); telaMondo = null; mondo3d = null; universo3d = null; barraMondo = null; segniMondo = null; mondoSospeso = false;
  const br = $('briciole'); if (br) { br.hidden = true; br.innerHTML = ''; } bricioleOra = '';
}
// IL MONDO SOSPESO: scendendo nella materia con la rotella il mondo non si smonta, si ferma e si nasconde (la camera resta
// dov'era): risalendo nello stesso gesto si ritrova esattamente lo stato di prima, e risalendo dopo riprende sopra il punto
// senza rifarsi da capo. Sospeso, per il resto dell'app è come se non ci fosse (mondoVivo).
let mondoSospeso = false;
const mondoVivo = () => !!mondo3d && !mondoSospeso;
function sospendiMondo() {
  if (!mondo3d || mondoSospeso) return; mondoSospeso = true;
  try { mondo3d.sospendi(true); mondo3d.ferma(); universo3d?.fermaVolo?.(); } catch { /* a metà */ }
  clearInterval(orologioMondo); orologioMondo = 0; cancelAnimationFrame(giroSegni); giroSegni = 0;
  if (telaMondo) telaMondo.hidden = true; if (barraMondo) barraMondo.style.display = 'none'; if (segniMondo) segniMondo.hidden = true;
  const br = $('briciole'); if (br) br.hidden = true; bricioleOra = '';
}
function riprendiMondo() {
  if (!mondo3d || !mondoSospeso) return; mondoSospeso = false;
  if (telaMondo) telaMondo.hidden = false; if (barraMondo) barraMondo.style.display = 'flex'; if (segniMondo) segniMondo.hidden = false;
  mondo3d.sospendi(false); mondo3d.ridimensiona?.(); mondo3d.avvia();
  orologioMondo = setInterval(rigaMondo, 400); if (!giroSegni) giroSegni = requestAnimationFrame(segni3d); rigaMondo();
}
// la camera della mappa segue quella dello spazio: il livello e la via di ciò a cui si è attaccati
function seguiMondo() {
  if (!universo3d || !camMappa) return; const v = universo3d.viaOra(), L = v.pianeta != null ? 3 : v.stella != null ? 2 : v.galassia != null ? 1 : 0, m = Math.min(tela.width, tela.height);
  if (JSON.stringify(v) === JSON.stringify(camMappa.via) && (camMappa.livello === L || (L === 3 && camMappa.livello === 4))) return;
  camMappa = { livello: L, via: v, cx: L === 0 ? 0.5 : 0, cy: L === 0 ? 0.5 : 0, z: L === 3 ? m / 3 : m / 2.4 }; mostraPannello();
}
// dal suolo alla roccia (o all'acqua) di quel punto: il livello 5 della mappa, nello stesso punto e alla stessa grandezza. Il
// suolo si guarda dall'alto (lo zoom vicino al suolo raddrizza lo sguardo verso il basso): a quota q lo schermo è alto
// 2·q·tan(fov/2) metri, e la roccia (larga larghezzaM) si mette allo zoom che le dà la stessa larghezza in pixel.
const tanMondo = () => mondo3d?.stato?.tanY || Math.tan(0.375);
// mettersi sopra un punto a una quota: `vai` del nucleo conta la quota dal punto del corpo (corpo.punto), `dove` dal suolo
// (quotaSuolo); se i due non combaciano (il rilievo che arriva dopo, in secondo piano) si corregge dello scarto misurato qui
let quotaVoluta = null; // (l'ultima quota chiesta: se il suolo si alza sotto la camera dopo che ci si è posati, la si rimette lì)
let oraVaiSopra = 0;
function vaiSopra(o, { correzione = false } = {}) {
  quotaVoluta = o.quota; if (!correzione) oraVaiSopra = performance.now(); const M = mondo3d, c = M.camera.corpo, d = M.dove(); let h = o.quota;
  try { if (c.punto && isFinite(d.quota)) { const p = c.punto(d.lon, d.lat, d.quota), scarto = d.distanza - Math.hypot(p[0], p[1], p[2]); if (isFinite(scarto)) h += scarto; } } catch { /* senza carta: la quota com'è */ }
  M.vai({ ...o, quota: h });
}
const camRoccia = (d, v) => ({ livello: 5, via: v, roccia: { cx: (d.lon + Math.PI) / (2 * Math.PI), cy: ((Math.PI / 2 - d.lat) / Math.PI) * 0.5 }, cx: 0.5, cy: 0.5, z: 0, passoRoccia: 0, eventoAcqua: false });
// la quota da cui il suolo è largo quanto la roccia di quel punto quando la si vede intera (all'80% del lato corto)
function quotaDellaRoccia(cam) { const r = rocciaDi(cam), H = tela.clientHeight, m = Math.min(tela.clientWidth, H); return r ? (r.larghezzaM * H) / (0.8 * m) / (2 * tanMondo()) : 6; }
function scendiNellaMateria(q = null, punto = null) {
  const d = punto || mondo3d.dove(), v = universo3d.viaOra(), dpr = devicePixelRatio || 1, H = tela.clientHeight * dpr, m = Math.min(tela.clientWidth * dpr, H); if (v.pianeta == null) return;
  const img = istantanea(), cam = camRoccia(d, v), r = rocciaDi(cam);
  cam.z = r && q ? Math.max(0.5 * m, Math.min(8.5 * m, (r.larghezzaM * H) / (2 * q * tanMondo()))) : 0.8 * m;
  camMappa = cam; sopraMappa = null; disegna(); dove(); mostraPannello(); if (!animazione) animazione = requestAnimationFrame(anima); // (il mondo lo sospende la catena della rotella: VISTE.mondo.lascia)
  avviaPassaggio(img);
}
function rigaMondo() {
  if (!mondoVivo() || !universo3d) return; seguiMondo();
  if (mondoPosato && mondo3d.camera.corpo?.punto) { const g = mondo3d.dove(); if (g.quota < 0) vaiSopra({ lon: g.lon, lat: g.lat, quota: quotaVoluta || 1, direzione: g.direzione, alza: g.alza }); } // (sotto il suolo: di nuovo sopra)
  const solido = !!mondo3d.camera.corpo?.quota, d = solido ? mondo3d.dove() : null, pi = universo3d.sistema()?.vero(), gradi = (lon, lat) => `${Math.abs((lat * 180) / Math.PI).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs((lon * 180) / Math.PI).toFixed(2)}° ${lon >= 0 ? 'E' : 'O'}`;
  const lungo = (x) => (x >= 9.46e14 ? `${(x / 9.461e15).toLocaleString('it-IT', { maximumFractionDigits: x > 9.46e17 ? 0 : 2 })} anni luce` : x >= 1.5e10 ? `${(x / 1.496e11).toFixed(2)} UA` : fmtLunghezza(x));
  // LA BOLLA (INTRECCIO.md, regola 11): lo stato di questa vista è lei; la si tiene scritta, per ripartire da lì
  const bolla = universo3d.bolla(); try { if (universo3d.pronto()) localStorage.setItem(CHIAVE_BOLLA, scriviBolla(bolla)); } catch { /* senza memoria: pazienza */ }
  briciole3d();
  let testo = `${scalaDi(bolla.grandezza).nome}: un volume largo ${lungo(bolla.grandezza)}` + ' · ' + (d ? `sopra ${gradi(d.lon, d.lat)}, a ${lungo(d.quota)} dal suolo` : `a ${lungo(mondo3d.stato.vicinoM || 0)} dalla cosa più vicina`);
  const q = d && cursoreMondo ? mondo3d.sotto(cursoreMondo[0], cursoreMondo[1]) : null, i = q && pi ? pi.info(q.lon, q.lat) : null;
  if (i) testo += ` · sotto il cursore (${gradi(q.lon, q.lat)}, a ${lungo(q.distanza)}): ${i.acqua ? `acqua profonda ${fmtLunghezza(i.profondita)}` : `terra a quota ${Math.round(i.quota)} m`}`;
  if (d && d.quota < 3) testo += ' · avvicinati ancora: si entra nella materia di questo punto';
  // L'OCCHIO (nucleo.js, OCCHIO): a quanta luce è adattato, e se vede i colori; sotto la sua soglia ciò che c'è resta scuro
  const ad = mondo3d.stato.adattamento; if (ad && Number.isFinite(ad.LA)) testo += ` · l'occhio è adattato a ${ad.LA >= 0.1 ? ad.LA.toPrecision(2).replace('.', ',') : ad.LA.toExponential(0).replace('e', '·10^')} cd/m²${ad.LA <= 1.0001e-6 ? ' (la sua soglia: qui quasi non vede)' : ad.coni <= 0 ? ' (visione notturna: coi bastoncelli, senza colori)' : ad.coni < 1 ? ' (crepuscolo: i colori sbiadiscono)' : ''}`;
  const qui = universo3d.viaOra(); if (notaPunto && universo3d.pronto() && (qui.stella !== notaPunto.via.stella || qui.galassia !== notaPunto.via.galassia)) notaPunto = null; if (notaPunto) testo = `${notaPunto.testo} · ${testo}`; // (finché lo spazio non è pronto la nota resta)
  $('dove').textContent = testo + '. Trascina: gira il mondo sotto la mano; tasto destro: orbita; rotella: verso ciò che sta sotto il cursore (l\'anello); doppio clic: vola lì; W A S D R F: vola.';
  if (barraMondo) barraMondo.querySelector('span').textContent = mondo3d.tempo.pausa ? 'in pausa' : diceTempo(mondo3d.tempo.velocita);
}
// GLI AIUTI PER NON PERDERSI (rapporto «Navigazione e resa per stateyour», adozione 3), sempre a schermo e sobri:
//  · il percorso dell'indirizzo, in basso a sinistra nella riga «dove»: ogni voce porta lì in volo (universo.js, vaiA), e
//    «↑ risali» al livello sopra;
//  · il prossimo bersaglio: un anello attorno alla cosa verso cui porterebbe la rotella (quella sotto il cursore; durante un
//    gesto o un volo, quella del gesto: allora l'anello è rosso) e il suo nome;
//  · le etichette delle cose che si vedono, che compaiono quando la cosa è larga qualche pixel e svaniscono quando riempie
//    lo schermo (l'opacità segue il raggio angolare, come le etichette di Gaia Sky): al più sei, le più grandi;
//  · la barra di scala in potenze di dieci (barraDiScala, in fondo).
const LIVELLI_3D = ['cosmo', 'galassia', 'stella', 'pianeta'];
function briciole3d() {
  const br = $('briciole'); if (!br || !universo3d) return; const v = universo3d.viaOra(), L = v.pianeta != null ? 3 : v.stella != null ? 2 : v.galassia != null ? 1 : 0, chiave = JSON.stringify(v);
  if (chiave === bricioleOra) return; bricioleOra = chiave; br.hidden = false;
  const nomi = percorso({ livello: L, via: v }).slice(0, L + 1), voci = nomi.map((n, i) => (i === L ? `<b>${n}</b>` : `<button data-livello="${LIVELLI_3D[i]}" title="vola fin qui">${n}</button>`));
  br.innerHTML = (L > 0 ? `<button class="su" data-livello="${LIVELLI_3D[L - 1]}" title="risali di un livello: ${nomi[L - 1]}">↑ risali</button>` : '') + voci.join('<i>›</i>');
  for (const b of br.querySelectorAll('button')) b.onclick = () => volaAlLivello(b.dataset.livello);
}
function volaAlLivello(liv) {
  if (!universo3d) return; const v = universo3d.viaOra(), Sis = universo3d.sistema();
  const meta = liv === 'cosmo' ? { cosmo: true } : liv === 'galassia' ? { galassia: v.galassia } : liv === 'stella' ? { sistema: true } : { corpo: Sis?.pianeta(v.pianeta) };
  if (meta.corpo === undefined || meta.corpo) universo3d.vaiA(meta, { fine: () => rigaMondo() });
}
// il nome di una cosa dello spazio (un bersaglio del nucleo)
function nomeCosa(b) {
  if (!b) return ''; if (b.corpo) { const Sis = universo3d?.sistema(), s = Sis?.scheda(b.corpo); if (s?.c?.cosa === 'pianeta') return `pianeta ${s.c.id + 1}`; if (s?.c?.cosa === 'luna') return `una luna del pianeta ${s.c.pianeta + 1}`; if (b.corpo.nome === 'stella' && Sis) return `stella ${Sis.via.stella + 1}`; return b.corpo.nome; }
  return b.stella != null ? `stella ${b.stella + 1}` : b.galassia != null ? `galassia ${b.galassia + 1}` : '';
}
// dal vettore occhio → cosa (assi del mondo) al punto della tela (pixel della pagina), con i pixel per metro a quella distanza
function aSchermo(p) {
  const S = mondo3d.stato, a = S.assi; if (!a) return null; const x = p[0] * a[0] + p[1] * a[3] + p[2] * a[6], y = p[0] * a[1] + p[1] * a[4] + p[2] * a[7], z = p[0] * a[2] + p[1] * a[5] + p[2] * a[8]; if (z >= 0) return null;
  const W = telaMondo.clientWidth, H = telaMondo.clientHeight; return { x: W / 2 + (x / -z / S.tanX) * (W / 2), y: H / 2 - (y / -z / S.tanY) * (H / 2), k: H / 2 / (Math.hypot(p[0], p[1], p[2]) * S.tanY) };
}
let giroSegni = 0, miraOra = null, miraQuando = 0;
function segni3d() {
  giroSegni = 0; if (!mondoVivo() || !segniMondo || !telaMondo) return; giroSegni = requestAnimationFrame(segni3d);
  const W = telaMondo.clientWidth, H = telaMondo.clientHeight, M = mondo3d, S = M.stato, rampa = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  const [anello, nomeA, ...etichette] = segniMondo.children;
  // il prossimo bersaglio (scelto al più dieci volte al secondo quando non ci si muove: costa un raggio contro il suolo)
  const ora = performance.now(), muove = M.volo || M.gesto; if (muove || ora - miraQuando > 100) { miraQuando = ora; const c = cursoreMondo || [W / 2, H / 2]; miraOra = mondoPosato ? M.mira(c[0], c[1]) : null; }
  const m = miraOra, sm = m ? aSchermo(m.p) : null, rpx = sm ? m.raggio * sm.k : 0;
  if (sm && rpx < 0.3 * H && sm.x > -50 && sm.x < W + 50 && sm.y > -50 && sm.y < H + 50) { const r = Math.max(9, rpx * 1.15 + 5);
    anello.hidden = false; anello.className = m.fermo || m.volo ? 'anello fermo' : 'anello'; Object.assign(anello.style, { left: `${sm.x}px`, top: `${sm.y}px`, width: `${2 * r}px`, height: `${2 * r}px` });
    nomeA.hidden = false; nomeA.textContent = (m.volo ? 'in volo verso ' : '') + (nomeCosa(m.b) || m.nome || ''); Object.assign(nomeA.style, { left: `${sm.x}px`, top: `${sm.y + r + 3}px`, opacity: 1 }); }
  else { anello.hidden = true; nomeA.hidden = true; }
  // le etichette: le cose più grandi a schermo, con l'opacità dal raggio angolare (da 2 a 8 pixel compaiono; da un quinto
  // a un terzo dell'altezza dello schermo svaniscono: lì la cosa è il paesaggio, non ha bisogno di nome)
  const viste = [], nomeMeta = m ? nomeCosa(m.b) : null;
  for (const b of S.bersagli) { const d = Math.hypot(b.p[0], b.p[1], b.p[2]); if (d <= b.raggio) continue; const r = (b.raggio / d / S.tanY) * (H / 2); if (r < 2 || r > 0.35 * H) continue; viste.push([r, b]); }
  viste.sort((a, b) => b[0] - a[0]); let n = 0;
  for (const [r, b] of viste) { if (n >= etichette.length) break; const s = aSchermo(b.p); if (!s || s.x < 0 || s.x > W || s.y < 0 || s.y > H) continue; const nome = nomeCosa(b); if (!nome || nome === nomeMeta) continue;
    const e = etichette[n++]; e.hidden = false; e.textContent = nome; Object.assign(e.style, { left: `${s.x}px`, top: `${s.y + r + 3}px`, opacity: (0.8 * rampa(r, 2, 8) * (1 - rampa(r, 0.2 * H, 0.35 * H))).toFixed(2) }); }
  for (; n < etichette.length; n++) etichette[n].hidden = true;
}
function montaMondo() {
  const serve = camMappa && !senzaMondo3D && camMappa.livello <= 4 && camMappa.via;
  // (il bottone per tornare nello spazio, quando si è scelta la mappa piatta)
  if (senzaMondo3D === 'scelta' && !bottoneMondo) { bottoneMondo = document.createElement('button'); bottoneMondo.textContent = '◉ nello spazio (3D)'; bottoneMondo.style.cssText = 'position:absolute;left:12px;top:12px;z-index:3;font:inherit;padding:4px 9px;border:1px solid #666;border-radius:4px;background:rgba(20,20,24,0.85);color:#eee;cursor:pointer'; bottoneMondo.onclick = () => { senzaMondo3D = false; bottoneMondo.remove(); bottoneMondo = null; montaMondo(); }; tela.parentNode.appendChild(bottoneMondo); }
  if (!serve) { if (telaMondo && !mondoSospeso) smontaMondo(); return; } // (sospeso, sotto la materia: resta, per risalire)
  if (mondoSospeso) smontaMondo();
  if (telaMondo) return;
  try {
    telaMondo = document.createElement('canvas'); telaMondo.tabIndex = 0; telaMondo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;outline:none;touch-action:none'; tela.parentNode.insertBefore(telaMondo, tela.nextSibling);
    mondo3d = creaNucleo(telaMondo, { alPassaggio: () => seguiMondo(), conserva: true, quotaMinima: 1e-4 }); mondoPosato = false; // (conserva: per l'istantanea della dissolvenza; quotaMinima: fino ai centimetri della roccia)
    const L = camMappa.livello, via = { ...camMappa.via }, R = L >= 3 ? sistemaDi(via.cosmo, via.galassia, via.stella).pianeti[via.pianeta]?.raggioM : 0;
    // se l'ultima bolla tenuta è proprio in questo luogo (stesso cosmo, galassia, stella, pianeta fin dove la mappa arriva), si
    // riparte da lei: stesso punto, stessa grandezza, stesso istante (così anche tornando su dalla materia o dalla mappa piatta)
    // (all'avvio no: si parte da lontano, col pianeta intero)
    let tenuta = null; try { tenuta = L === 4 || primoMondo ? null : leggiBolla(localStorage.getItem(CHIAVE_BOLLA)); } catch { tenuta = null; } primoMondo = false;
    if (tenuta) { const vb = viaDellaBolla(tenuta), chiavi = ['cosmo', 'galassia', 'stella', 'pianeta'].slice(0, Math.min(L, 3) + 1); if (!tenuta.posizione || vb.luna != null || chiavi.some((k) => vb[k] !== via[k]) || (L < 3 && vb[['galassia', 'stella', 'pianeta'][L]] != null)) tenuta = null; }
    universo3d = creaUniverso(mondo3d, { via, livello: ['cosmo', 'galassia', 'sistema', 'pianeta', 'pianeta'][L], bolla: tenuta, superficie: (v) => superficieDi(v) });
    fonteMondo = fonteDelNucleo(mondo3d.tempo); quando.aggancia(fonteMondo); quando.ricorda(via.cosmo); // (lo spazio riparte dall'istante di chi guarda)
    { const vaiA = universo3d.vaiA, U = universo3d; if (vaiA) U.vaiA = (meta, o) => { preparaVolo(meta, U); return vaiA(meta, o); }; } // (la superficie della meta si prepara durante il volo: mappa.js preparaVolo)
    // sulla superficie (livello 4): sopra lo stesso punto della mappa, alla quota da cui si vede la stessa larghezza
    // (risalendo dalla roccia: camMappa.quota3d, la quota da cui il suolo è largo quanto la roccia era a schermo, guardando giù)
    const dallaRoccia = camMappa.quota3d > 0 ? camMappa.quota3d : 0; delete camMappa.quota3d;
    if (L === 4 && R) { const lon = camMappa.cx * 2 * Math.PI - Math.PI, lat = Math.PI / 2 - camMappa.cy * 2 * Math.PI, quota = dallaRoccia ? Math.max(0.004, dallaRoccia) : Math.max(30, Math.min(2 * R, ((tela.height * 2 * Math.PI * R) / camMappa.z) / (2 * Math.tan(0.375)))); let giri = 0, posata = false;
      const posa = setInterval(() => { if (!mondo3d || ++giri > 60) { mondoPosato = true; return clearInterval(posa); } if (universo3d.pronto() && mondo3d.camera.corpo?.punto) {
        // (ci si posa, e si controlla al giro dopo che la camera sia rimasta lì: appena montato il mondo può riattaccarla altrove)
        const h = mondo3d.dove().quota; if (posata && h > 0 && Math.abs(Math.log(h / quota)) < 0.3) { clearInterval(posa); mondoPosato = true; return; }
        vaiSopra({ lon, lat, quota, direzione: 0, alza: dallaRoccia ? -1.54 : quota > 0.05 * R ? -1.5 : -0.5 }); posata = true; } }, 100); }
    else { const guarda = setInterval(() => { if (!mondo3d || universo3d.pronto()) { clearInterval(guarda); mondoPosato = true; } }, 100); }
    mondo3d.avvia();
    segniMondo = document.createElement('div'); segniMondo.className = 'segni3d'; segniMondo.innerHTML = '<div class="anello" hidden></div><span class="meta" hidden></span>' + '<span hidden></span>'.repeat(6); tela.parentNode.insertBefore(segniMondo, telaMondo.nextSibling);
    if (!giroSegni) giroSegni = requestAnimationFrame(segni3d);
    // il doppio clic su una cosa (una galassia, una stella, un pianeta): il volo fin lì (universo.js, vaiA)
    telaMondo.addEventListener('dblclick', (e) => { if (!mondoPosato) return; const r = telaMondo.getBoundingClientRect(), b = mondo3d.cosaSotto(e.clientX - r.left, e.clientY - r.top); if (b) universo3d.vaiA(b, { fine: () => rigaMondo() }); });
    telaMondo.addEventListener('pointermove', (e) => { const r = telaMondo.getBoundingClientRect(); cursoreMondo = [e.clientX - r.left, e.clientY - r.top]; });
    // il tempo del mondo: più lento, pausa, più veloce, e quanto vale; e il ritorno alla mappa piatta
    barraMondo = document.createElement('div'); barraMondo.style.cssText = 'position:absolute;left:12px;top:12px;z-index:3;font:inherit;display:flex;gap:4px;align-items:center;padding:3px 7px;border:1px solid #555;border-radius:4px;background:rgba(20,20,24,0.8);color:#eee';
    barraMondo.innerHTML = '<button data-t="-1" title="il tempo più lento (,)">◀◀</button><button data-t="0" title="pausa (p)">❚❚</button><button data-t="1" title="il tempo più veloce (.)">▶▶</button><span style="min-width:11em"></span><button data-t="passo" title="il passo del tempo che ha senso a questa grandezza (ore per un pianeta, milioni di anni per una galassia)">≈</button><button data-t="piatta" title="la mappa piatta di prima (con le regioni in cui entrare)">▦ mappa piatta</button>';
    const tempoMondo = (su) => { const T = mondo3d.tempo; if (su === 0) T.pausa = !T.pausa; else { const k = VELOCITA_MONDO.findIndex((v) => v >= T.velocita); T.velocita = VELOCITA_MONDO[Math.max(0, Math.min(VELOCITA_MONDO.length - 1, (k < 0 ? VELOCITA_MONDO.length - 1 : k) + su))]; } rigaMondo(); };
    for (const b of barraMondo.querySelectorAll('button')) { b.style.cssText = 'font:inherit;padding:1px 7px;border:1px solid #666;border-radius:3px;background:#222;color:#eee;cursor:pointer'; b.onclick = () => { if (b.dataset.t === 'passo') { mondo3d.tempo.velocita = passoSensato(universo3d.bolla().grandezza); mondo3d.tempo.pausa = false; rigaMondo(); } else if (b.dataset.t === 'piatta') { seguiMondo(); senzaMondo3D = 'scelta'; smontaMondo(); montaMondo(); disegna(); dove(); } else tempoMondo(+b.dataset.t); }; }
    telaMondo.addEventListener('keydown', (e) => { if (e.key === ',') tempoMondo(-1); else if (e.key === '.') tempoMondo(1); else if (e.key === 'p') tempoMondo(0); });
    tela.parentNode.insertBefore(barraMondo, telaMondo.nextSibling);
    orologioMondo = setInterval(rigaMondo, 400); rigaMondo();
  } catch (err) { console.warn('il mondo in tre dimensioni non si è potuto montare: resta la mappa piatta', err); smontaMondo(); senzaMondo3D = true; }
}
// il volo sulla mappa piatta verso una cosa cliccata
function passoVolo() {
  if (!volo) return;
  const W = tela.width, H = tela.height, r = volaVerso(camMappa, volo, W, H);
  // arrivati (o sopra una regione, che è solo un posto del pianeta): se l'oggetto è ora un livello, ci si ferma
  if (r?.entra || ++volo.passi > 160 || (volo.livello !== camMappa.livello)) { volo = null; sopraMappa = null; aggiornaVista(); return; }
  disegna(); dove(); requestAnimationFrame(passoVolo);
}
// ---------- la mano sulla mappa piatta: trascinare, passare sopra, cliccare per volare lì
let presa = null;
tela.addEventListener('pointerdown', (e) => { tela.setPointerCapture(e.pointerId); volo = null; presa = { sx: e.clientX, sy: e.clientY, cx: camMappa.cx, cy: camMappa.cy }; });
tela.addEventListener('pointermove', (e) => {
  const dpr = devicePixelRatio || 1, r = tela.getBoundingClientRect();
  if (presa) { camMappa.cx = presa.cx - ((e.clientX - presa.sx) * dpr) / camMappa.z; camMappa.cy = presa.cy - ((e.clientY - presa.sy) * dpr) / camMappa.z; disegna(); return; }
  let h = colpisciMappa(camMappa, (e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr, tela.width, tela.height);
  if (h?.tipo === 'materia') h = null; // (in fondo alla roccia: lì un clic entrava nel pattern; ora la mappa non ha niente da offrire, si scende con la rotella)
  if ((h?.testo || null) !== (sopraMappa?.testo || null)) { sopraMappa = h; tela.style.cursor = h ? 'pointer' : 'grab'; disegna(); }
});
tela.addEventListener('pointerup', (e) => {
  if (!presa) return; const fermo = Math.hypot(e.clientX - presa.sx, e.clientY - presa.sy) < 5; presa = null;
  if (fermo && sopraMappa && !['buco', 'punto', 'materia', 'regione'].includes(sopraMappa.tipo)) { volo = { pos: sopraMappa.pos, scala: sopraMappa.scala, livello: camMappa.livello, passi: 0 }; requestAnimationFrame(passoVolo); }
});
// ---------- LA ROTELLA, UNA SOLA PER TUTTE LE VISTE (navigazione.js). Il gesto (scatti col cursore sullo stesso pixel) parte
// nella vista che si vede e attraversa le altre con una catena: ogni vista è funzione pura del suo stato d'inizio e di s, e
// passa alla vicina a una soglia sola di scala, la stessa nei due versi. Tornando indietro nello stesso gesto si ritrova la
// vista di prima nel suo stato esatto (per questo il mondo 3D, sotto la materia, è sospeso e non smontato; gli atomi e i
// quanti lasciati restano montati finché il gesto non finisce). Niente porte, niente isteresi, niente bersagli dell'app:
//   lo spazio (3D) ↔ la materia del punto (livello 5): alla quota da cui la roccia del punto riempie l'80% del lato corto
//     (quotaDellaRoccia; mappa.js Z5_ROCCIA), sotto la camera;
//   la materia ↔ gli atomi: dove il campione dei nanometri riempie lo schermo (mappa.js scenaAtomi, zSoglia);
//   gli atomi ↔ la scala quantistica: lo schermo alto come a 0,1 nm dal punto guardato (altezzaQuanti).
const tanAtomi = () => Math.tan(((vistaAtomi?.camera?.fov) || 0.6) / 2);
let attiva = null; // (la vista in cui sta la catena; null: quella che si vede)
const VISTE = {
  mondo: {
    inizio(x, y) { if (!mondoVivo() || !mondoPosato) return null; if (mondo3d.volo) universo3d.fermaVolo(); const r = telaMondo.getBoundingClientRect(); return mondo3d.zoomInizio(x - r.left, y - r.top); },
    applica(g, s) { attiva = 'mondo'; return mondo3d.zoomApplica(g, s); },
    // avvicinandosi al suolo sotto il cursore (l'àncora del gesto, nucleo.js zoomInizio): la materia di quel punto quando la
    // distanza dall'àncora (|P0 − A|·eˢ) o la quota della camera sul suolo scende sotto la quota della roccia di quel punto; la
    // mappa parte alla grandezza che si vede (la quota, se c'è). (Sotto i tre metri, come prima: lì si cerca la roccia del
    // punto, che si calcola la prima volta)
    // L'ÀNCORA SI RIPRENDE quando il suolo, fatto più fine avvicinandosi, sta più lontano dell'àncora presa sul suolo di prima:
    // se il raggio dello stesso pixel tocca adesso il suolo oltre l'àncora di più di quanto la camera le si avvicina in uno
    // scatto ((1 − e^−PASSO) della distanza), gli scatti non avvicinerebbero più ciò che si vede e la camera resterebbe sospesa
    // sopra il suolo: si apre un tratto nuovo della catena con l'àncora nuova, più in là. (Solo più in là: un'àncora più vicina
    // non ferma mai il gesto, e il suolo auto-affine, che si fa più fine in proporzione alla distanza, la sposterebbe a ogni
    // scatto.) È un passaggio come gli altri: tornando indietro nello stesso gesto si ritrova il tratto di prima, esatto.
    passa(g, s, verso) {
      if (verso > 0 || g.tipo !== 'suolo' || !g.rif?.punto) return null; const v = universo3d.viaOra(); if (v.pianeta == null) return null;
      const dA = Math.hypot(g.P0[0] - g.A[0], g.P0[1] - g.A[1], g.P0[2] - g.A[2]) * Math.exp(s);
      mondo3d.zoomApplica(g, s); const g2 = mondo3d.zoomInizio(g.x, g.y), P = mondo3d.camera.pos;
      if (g2 && g2.tipo === 'suolo' && g2.rif === g.rif) { const dB = Math.hypot(g2.P0[0] - g2.A[0], g2.P0[1] - g2.A[1], g2.P0[2] - g2.A[2]); if (dB - dA > (1 - Math.exp(-PASSO)) * dA) return VISTE.mondo; }
      const dq = mondo3d.dove().quota, d = dq > 2e-4 ? Math.min(dA, dq) : dA; // (ferma a quotaMinima sopra la quota, la camera guarda ancora il punto mirato a dA) if (!(d < 30) || !P) return null;
      const q = g.A, ll = g.rif.lonLat ? g.rif.lonLat(q) : [Math.atan2(-q[2], q[0]), Math.asin(q[1] / Math.hypot(q[0], q[1], q[2]))], punto = { lon: ll[0], lat: ll[1] };
      // TUTTO IN 3D: sotto i trenta metri si prepara la scena a scala batterica del punto sotto il cursore (micro3d.worker.js, in
      // secondo piano); quando il suolo inquadrato è largo quanto il campione, si entra nella scena, alla stessa grandezza
      const cr = camRoccia(punto, v); chiediMicro(cr); const mm = microPronta(cr);
      if (mm && !(vistaMicro && chiaveMicro === mm.id)) preparaMicro(mm);
      const alto = 2 * d * tanMondo(), largo = alto * (tela.clientWidth / Math.max(1, tela.clientHeight));
      if (mm && vistaMicro && chiaveMicro === mm.id && largo <= mm.lato) { camMappa = cr; if (mostraMicro(alto / Math.max(1, tela.clientHeight))) { microDalMondo = true; return VISTE.micro; } }
      // (solo se la scena di quel punto non si può fare, si scende come prima nella materia della finestra piatta)
      if (sceneMicro.get(puntoMicro(cr)?.chiave) !== null || d > quotaDellaRoccia(cr)) return null;
      scendiNellaMateria(dq > 0 ? dq : dA, punto); return VISTE.mappa;
    },
    lascia(altra) { if (altra !== VISTE.mondo) sospendiMondo(); }, // (verso un'àncora nuova si resta nel mondo)
    riprendi(da) { if (da === VISTE.mondo) { attiva = 'mondo'; return; } fermaPassaggio(); if (camMappa?.livello === 5) camMappa = { livello: 4, via: { ...camMappa.via }, cx: camMappa.roccia.cx, cy: camMappa.roccia.cy, z: 5.5e6 }; smontaAtomi(); riprendiMondo(); attiva = 'mondo'; },
  },
  mappa: {
    inizio(x, y) { if (!camMappa) return null; const r = tela.getBoundingClientRect(), dpr = devicePixelRatio || 1; return { c0: structuredClone({ ...camMappa, nebbiaGrani: undefined }), fx: (x - r.left) * dpr, fy: (y - r.top) * dpr }; },
    applica(g, s) { attiva = 'mappa'; const L = camMappa?.livello; camMappa = mappaDopo(g.c0, g.fx, g.fy, s, tela.width, tela.height); volo = null; sopraMappa = null; disegna(); dove(); if (camMappa.livello !== L) mostraPannello(); if (!animazione) animazione = requestAnimationFrame(anima);
      // (vicino al punto la scena 3D si prepara: chiesta al filo, poi montata nascosta)
      if (camMappa.livello === 5) { const mpp = mppMappa(camMappa); if (mpp > 0 && mpp * tela.clientWidth < 0.3) { chiediMicro(camMappa); const m = microPronta(camMappa); if (m) preparaMicro(m); } } },
    passa(g, s, verso) {
      const c = mappaDopo(g.c0, g.fx, g.fy, s, tela.width, tela.height), m = Math.min(tela.width, tela.height);
      // giù: il campione 3D di quel punto è largo quanto lo schermo → la scena a scala batterica, alla stessa grandezza
      if (verso < 0 && c.livello === 5) { const mm = microPronta(c), mpp = mppMappa(c); if (mm && vistaMicro && chiaveMicro === mm.id && mpp > 0 && mpp * tela.clientWidth <= mm.lato) { camMappa = c; if (mostraMicro(mpp)) return VISTE.micro; } }
      // giù: il campione dei nanometri riempie lo schermo → gli atomi, alla soglia
      if (verso < 0 && c.livello === 5 && !senzaAtomi3D) { let sc = null; try { sc = scenaAtomi(c, m); } catch { sc = null; } if (!sc) return null;
        camMappa = c; montaBagno(sc.luogo(), sc.chiave, mppMappa(c), {}, mppMappa({ ...c, z: sc.zSoglia })); return vistaAtomi ? VISTE.bagno : null; }
      // su: dalla materia allo spazio sopra lo stesso punto, alla quota da cui il suolo è largo quanto la roccia in cima era a
      // schermo, guardando giù (la roccia in cima: quella del livello 5 appena sotto la soglia, mappa.js Z5_ROCCIA)
      if (verso > 0 && g.c0.livello === 5 && c.livello <= 4 && !senzaMondo3D) {
        const z5 = (c.z * Z5_ROCCIA * m) / Z4_ROCCIA, top = rocciaDi({ livello: 5, via: c.via, roccia: { cx: c.cx, cy: c.cy }, cx: 0.5, cy: 0.5, z: z5, passoRoccia: 0, eventoAcqua: false }); if (!top) return null;
        const q = (top.larghezzaM * tela.height) / z5 / (2 * tanMondo()), lon = c.cx * 2 * Math.PI - Math.PI, lat = Math.PI / 2 - c.cy * 2 * Math.PI, img = istantanea();
        camMappa = { livello: 4, via: { ...c.via }, cx: c.cx, cy: c.cy, z: 5.5e6, quota3d: q }; sopraMappa = null; smontaAtomi();
        // (il mondo sospeso scendendo, se è dello stesso pianeta: riprende sopra il punto; se no se ne monta uno nuovo, che si posa)
        const stesso = mondoSospeso && ['cosmo', 'galassia', 'stella', 'pianeta'].every((k) => universo3d.viaOra()[k] === c.via[k]);
        if (stesso) { delete camMappa.quota3d; riprendiMondo(); vaiSopra({ lon, lat, quota: q, direzione: 0, alza: -1.54 }); avviaPassaggio(img); }
        else { montaMondo(); avviaPassaggio(img, { pronto: () => mondoPosato }); }
        disegna(); dove(); mostraPannello(); return VISTE.mondo;
      }
      return null;
    },
    // (tornando giù dal mondo nello stesso gesto: il mondo è sospeso, la dissolvenza verso di lui si toglie)
    riprendi() { if (mondoSospeso) fermaPassaggio(); attiva = 'mappa'; },
  },
  micro: {
    inizio(x, y) { return vistaMicro && telaMicroBox?.style.visibility === 'visible' ? vistaMicro.zoomInizio(x, y) : null; },
    applica(g, s) { attiva = 'micro'; vistaMicro.zoomApplica(g, s); $('dove').textContent = `${infoMicro?.nome ?? 'il campione'} a scala batterica: ${(infoMicro?.res ?? []).slice(0, 3).join(' · ')}. Trascina per girare, rotella per avvicinarti; allontanati per tornare alla superficie, avvicinati fino alle molecole.`; barraDiScala?.(vistaMicro.mpp()); },
    passa(g, s, verso) {
      vistaMicro.zoomApplica(g, s); const mpp = vistaMicro.mpp();
      // su: il campione più stretto dello schermo → l'immagine piatta del punto, alla stessa grandezza
      if (verso > 0 && microDalMondo) { if (!(vistaMicro.larghezza() > infoMicro.lato)) return null; nascondiMicro(); return VISTE.mondo; } // (il mondo riprende dov'era: alla quota da cui si era entrati)
      if (verso > 0) { if (!(vistaMicro.larghezza() > infoMicro.lato)) return null; const r = rocciaDi(camMappa), dpr = devicePixelRatio || 1; if (r) camMappa.z = ((camMappa.suAcqua ? camMappa.latoAcqua ?? 1 : r.larghezzaM) * dpr) / mpp; nascondiMicro(); disegna(); dove(); return VISTE.mappa; }
      // giù: lo schermo più basso di MICRO_ATOMI → il bagno molecolare di quel punto
      if (mpp * tela.clientHeight > MICRO_ATOMI || senzaAtomi3D) return null; const L = luogoMicro(); if (!L) return null;
      montaBagno(L, `micro|${chiaveMicro}`, mpp, {}, mpp); if (!vistaAtomi) return null; bagnoDaMicro = true; return VISTE.bagno;
    },
    lascia(altra, indietro) { if (altra === VISTE.bagno) return; nascondiMicro(); },
    riprendi() { attiva = 'micro'; if (telaMicroBox) telaMicroBox.style.visibility = 'visible'; vistaMicro?.sospendi(false); },
  },
  bagno: {
    inizio(x, y) { return vistaAtomi ? vistaAtomi.zoomInizio(x, y) : null; },
    applica(g, s) { attiva = 'bagno'; const r = vistaAtomi.zoomApplica(g, s); fondiAtomi(); requestAnimationFrame(guardaAtomo); return r; },
    passa(g, s, verso) {
      vistaAtomi.zoomApplica(g, s);
      // su: oltre la soglia l'immagine piatta, alla stessa grandezza
      if (verso > 0) { const mpp = misura(); if (!(mppAtomi0 > 0 && mpp > mppAtomi0)) return null; if (bagnoDaMicro && vistaMicro) { if (telaAtomi) telaAtomi.style.opacity = '0'; vistaMicro.camera.d = vistaMicro.dDaMpp(mpp); return VISTE.micro; } esciDagliAtomi(); return VISTE.mappa; }
      // giù: lo schermo più basso della soglia della scala quantistica → i quanti, sull'atomo verso cui si scende
      if (2 * vistaAtomi.camera.dist * 1e-9 * tanAtomi() > altezzaQuanti()) return null;
      return montaQuanti(g.A) ? VISTE.quanti : null;
    },
    // (lasciati per un'altra vista restano montati, fermi e trasparenti alla mano, finché il gesto non finisce: pulisci)
    lascia(altra, indietro) { if (indietro) { smontaAtomi(); return; } vistaAtomi?.sospendi(true); if (telaAtomi) telaAtomi.style.pointerEvents = 'none'; },
    riprendi() { vistaAtomi?.sospendi(false); if (telaAtomi) telaAtomi.style.pointerEvents = ''; attiva = 'bagno'; fondiAtomi(); },
  },
  quanti: {
    inizio(x, y) { if (!nucleoQuanti) return null; const r = telaQuanti.getBoundingClientRect(); return nucleoQuanti.zoomInizio(x - r.left, y - r.top); },
    // (il fondo: la camera al bordo del nucleo, quanti.js distanzaMinima; oltre gli scatti non si contano)
    applica(g, s) {
      attiva = 'quanti'; const dmin = vistaQuanti?.distanzaMinima || 0, lungo = () => { const p = nucleoQuanti.camera.pos; return Math.hypot(p[0], p[1], p[2]); };
      nucleoQuanti.zoomApplica(g, s); if (!(s < 0 && dmin > 0 && lungo() < dmin)) return undefined;
      let lo = s, hi = 0; for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); nucleoQuanti.zoomApplica(g, m); if (lungo() < dmin) lo = m; else hi = m; }
      nucleoQuanti.zoomApplica(g, hi); $('dove').textContent = 'La scala quantistica: le particelle e i campi dentro l\'atomo. È la scala più piccola: qui lo zoom finisce.'; return hi;
    },
    passa(g, s, verso) {
      if (verso < 0) return null; nucleoQuanti.zoomApplica(g, s); const gq = grandezzaQuanti(); if (!(gq > altezzaQuanti())) return null;
      // (il bagno, fermo dove si era entrati, riprende alla grandezza di adesso)
      if (vistaAtomi) { vistaAtomi.camera.dist = gq / (2 * tanAtomi()) * 1e9; vistaAtomi.cambia(); } return vistaAtomi ? VISTE.bagno : null;
    },
    lascia(altra, indietro) { if (indietro) { smontaQuanti(); return; } nucleoQuanti?.sospendi(true); if (telaQuanti) telaQuanti.style.pointerEvents = 'none'; },
    riprendi() { nucleoQuanti?.sospendi(false); if (telaQuanti) telaQuanti.style.pointerEvents = ''; attiva = 'quanti'; },
  },
};
function vistaOra() { if (attiva) return VISTE[attiva]; if (telaQuanti) return VISTE.quanti; if (vistaAtomi) return VISTE.bagno; if (vistaMicro && telaMicroBox?.style.visibility === 'visible') return VISTE.micro; if (mondoVivo()) return VISTE.mondo; return camMappa ? VISTE.mappa : null; }
// alla fine di un gesto (o al primo scatto del gesto dopo): le viste lasciate e non più raggiungibili si smontano
function pulisci() {
  const v = vistaOra(); attiva = null; if (!v) return;
  if (v !== VISTE.quanti && telaQuanti) smontaQuanti();
  if (v !== VISTE.bagno && v !== VISTE.quanti && vistaAtomi) smontaAtomi();
  if (v !== VISTE.micro && v !== VISTE.bagno && v !== VISTE.quanti) nascondiMicro(); // (la scena resta montata, nascosta: ci si torna avvicinandosi)
  if (v === VISTE.bagno || v === VISTE.quanti) vistaMicro?.sospendi(true);
  if (v !== VISTE.mondo && mondoSospeso && camMappa?.livello !== 5 && !microDalMondo) smontaMondo(); // (sospeso serve solo per risalire dalla materia)
  if (v === VISTE.quanti) vistaAtomi?.sospendi(true);
  if (v === VISTE.bagno && telaAtomi) { vistaAtomi.sospendi(false); telaAtomi.style.pointerEvents = ''; }
}
const scattiRotella = creaContatore();
const rotella = creaRotella({ inizio: (x, y) => { pulisci(); return creaCatena(vistaOra(), x, y); }, passo: (s, c) => c.vai(s) });
const chiudiGesto = () => { if (rotella.gesto) { rotella.chiudi(); pulisci(); } };
// la rotella su qualunque tela delle viste (non sui comandi che ci stanno sopra): la prende qui, prima delle viste
tela.parentNode.addEventListener('wheel', (e) => {
  if (e.target !== tela.parentNode && e.target?.tagName !== 'CANVAS') return; e.preventDefault(); e.stopPropagation();
  const r = tela.parentNode.getBoundingClientRect(); puntoRotella = [e.clientX - r.left, e.clientY - r.top]; oraRotella = performance.now();
  const n = scattiRotella(e); if (n) rotella.scatto(n, e.clientX, e.clientY);
}, { capture: true, passive: false });
// ogni altro comando chiude il gesto: trascinare, i tasti del volo
tela.parentNode.addEventListener('pointerdown', chiudiGesto, { capture: true });
addEventListener('keydown', (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; if (['w', 'a', 's', 'd', 'r', 'f', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) chiudiGesto(); }, { capture: true });
// W A S D (e le frecce) anche sulla mappa piatta: spostano il punto guardato, 1,2 altezze dello schermo al secondo (come il
// volo del 3D a quella quota, nucleo.js vola); maiuscolo quattro volte tanto
const tastiMappa = new Set(); let giroTastiMappa = 0, ultimoTastiMappa = 0;
function muoviMappa(ms) {
  giroTastiMappa = 0; if (!tastiMappa.size || vistaOra() !== VISTE.mappa || !camMappa) { ultimoTastiMappa = 0; return; }
  const dt = ultimoTastiMappa ? Math.min(0.1, (ms - ultimoTastiMappa) / 1000) : 0; ultimoTastiMappa = ms; const k = (a, b) => (tastiMappa.has(a) || tastiMappa.has(b) ? 1 : 0);
  const v = (1.2 * (tastiMappa.has('shift') ? 4 : 1) * dt * tela.height) / camMappa.z; camMappa.cx += (k('d', 'arrowright') - k('a', 'arrowleft')) * v; camMappa.cy += (k('s', 'arrowdown') - k('w', 'arrowup')) * v;
  if (dt > 0) { disegna(); dove(); } giroTastiMappa = requestAnimationFrame(muoviMappa);
}
addEventListener('keydown', (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || vistaOra() !== VISTE.mappa) return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { tastiMappa.add(k); if (k !== 'shift') e.preventDefault(); if (!giroTastiMappa) giroTastiMappa = requestAnimationFrame(muoviMappa); } });
addEventListener('keyup', (e) => tastiMappa.delete(e.key.toLowerCase())); addEventListener('blur', () => tastiMappa.clear());

// ---------- il pannello del luogo (nel visore: le spiegazioni del taccuino, e i bottoni che i suoi tasti premono)
function mostraPannello() { const h = []; pannelloCosmo(h); pannello.innerHTML = h.join(''); }
// la superficie di un pianeta con acqua: una pozza scaldata dal basso (fluidi.js). La profondità si
// sceglie dall'indirizzo, attorno a quella in cui l'acqua comincia a muoversi
const superfici = new Map();
function superficie(v) {
  const k = JSON.stringify(v); if (superfici.has(k)) return superfici.get(k);
  const P = sistemaDi(v.cosmo, v.galassia, v.stella).pianeti[v.pianeta], q = P.interno.q, g = P.clima.g; // il calore che esce dall'interno: quello di interno(), lo stesso scritto nel pannello
  let lo = 1e-4, hi = 1; for (let i = 0; i < 50; i++) { const m = Math.sqrt(lo * hi); if (convezione({ g, q, d: m }).epsilon < 0) lo = m; else hi = m; }
  // (la profondità e il seme delle celle: due eventi con nome della pozza, non più due passi di un generatore 16807)
  const ev = sorgenteEvento('pozza', v.cosmo, v.galassia, v.stella, v.pianeta), sd = ev.seme('celle');
  const d = hi * (1.03 + 0.35 * ev('profondità')), c = convezione({ g, q, d }), out = { P, q, d, c, url: null }; superfici.set(k, out);
  // (le celle sono 600 passi di Swift-Hohenberg su 128²: quasi due secondi. Le fa volume.worker.js; quando arrivano il
  // pannello si rifà con l'immagine. Senza filo, qui)
  const disegnaPozza = (r) => { const cv = document.createElement('canvas'); cv.width = cv.height = r.N; const x = cv.getContext('2d'), im = x.createImageData(r.N, r.N); let mx = 1e-9; for (const w of r.u) mx = Math.max(mx, Math.abs(w)); for (let i = 0; i < r.N * r.N; i++) { const t = 0.5 + 0.5 * (r.u[i] / mx); im.data[4 * i] = 40 + 150 * t; im.data[4 * i + 1] = 80 + 140 * t; im.data[4 * i + 2] = 120 + 120 * t; im.data[4 * i + 3] = 255; } x.putImageData(im, 0, 0); out.url = cv.toDataURL(); };
  if (c.epsilon > 0) { let w = null; try { w = new Worker(new URL('../tre/volume.worker.js', import.meta.url), { type: 'module' }); } catch { w = null; }
    if (!w) disegnaPozza(celle(c, { seme: sd }));
    else { w.onmessage = (e) => { w.terminate(); if (e.data.errore) { console.error('la pozza non si è potuta fare:', e.data.errore); return; } disegnaPozza(e.data); if (superfici.get(k) === out) mostraPannello(); }; w.postMessage({ tipo: 'pozza', c, seme: sd }); } }
  return out;
}
function pannelloCosmo(h) {
  h.push(`<div class="briciole"><b>dove si trova</b></div>`);
  h.push(`<p class="nota">${percorso(camMappa).join(' › ')}</p>`);
  h.push(`<div class="riga-bottoni"><button class="primo" data-finestra-bella title="prova molte inquadrature qui attorno, a questa scala, e va dove il mondo disegna di più">🎲 una finestra bella a questa scala</button></div><p class="nota" id="finestraStato">La finestra è un punto di osservazione qualsiasi, a qualsiasi scala: le galassie, le orbite, i continenti, i fiumi, i cristalli, le particelle. Il disegno c'è già: lo si cerca.</p>`);
  h.push(`<p class="aiuto">L'universo intero, da esplorare. Nessun bordo: lo spazio si richiude su sé stesso. Ogni cosa ha una causa più in là: le galassie nascono dove le fluttuazioni dell'inizio hanno lasciato più materia; le stelle nei bracci; i pianeti attorno alle stelle; le regioni nell'anello o nel campo dei pianeti. <b>Avvicinati con la rotella</b> fino alle particelle, <b>allontanati</b> fino alla rete delle galassie.</p>`);
  {
    if (camMappa.livello >= 3) {
      const P = sistemaDi(camMappa.via.cosmo, camMappa.via.galassia, camMappa.via.stella).pianeti[camMappa.via.pianeta], cl = P.clima;
      // LA TEMPERATURA: una sola. Finché la mappa non c'è è quella del bilancio di energia per fasce di latitudine (clima(), leggi.js);
      // quando la mappa è pronta è quella dello stesso bilancio risolto lì sopra, con le terre, i mari, i venti e le nuvole veri
      const mappaPronta = P.interno && P.tipo !== 'gassoso' ? superficieDi(camMappa.via) : null, Tmedia = mappaPronta ? mappaPronta.cl.Tglobale : cl.T;
      const origineT = P.tipo === 'gassoso' ? 'dove la pressione è di un bar' : mappaPronta ? 'in media sulla superficie: dal bilancio di energia sulla mappa del pianeta, con le sue terre, i suoi mari e i suoi venti' : 'in media sulla superficie: dal bilancio di energia per fasce di latitudine (luce assorbita, ghiaccio e nuvole che la rimandano, serra dei gas dell\'aria)';
      h.push(`<h2>il pianeta</h2><p class="nota">${Math.round(Tmedia - 273.15)} °C ${origineT} (${Math.round(cl.Teq - 273.15)} °C senza atmosfera), ${isFinite(cl.pressione) ? (cl.pressione < 1 ? 'nessuna atmosfera' : `${(cl.pressione / 1e5).toPrecision(2)} bar`) : 'un gigante di gas'}, gravità ${cl.g.toFixed(1)} m/s², acqua ${cl.acqua}. Trattiene: ${cl.tenuti.join(', ') || 'niente'}. Tutto discende dalla luce della sua stella, dalla distanza, dalla massa e da che cosa è fatto.</p>`);
      // UN PIANETA PARALLELO: lo stesso pianeta, della stessa stella, in un cosmo dove UN SOLO evento della sua storia è
      // andato diversamente: l'impatto che più ha segnato il suo mantello è caduto in un altro punto. Tutti gli altri
      // impatti, la luna, il giorno, la massa restano identici; cambia ciò che ne discende (i continenti, quel cratere).
      { const v = camMappa.via, st = P.tipo !== 'gassoso' ? P.impatti : null, prima = st ? st.grandi.filter((g) => g.t <= st.quiete.t) : [];
        const peso = (g) => g.energiaJ * Math.exp(-(st.quiete.t - g.t) / st.mescolaAnni), g = prima.length ? prima.reduce((a, b) => (peso(b) > peso(a) ? b : a)) : null;
        const ev = g ? `cosmo ${cosmoBase(v.cosmo)}/galassia ${v.galassia}/stella ${v.stella}/pianeta ${v.pianeta}/impatto ${g.id}/dove` : `mantello/${v.galassia}/${v.stella}/${v.pianeta}`;
        const r = ramiCosmo(v.cosmo)[ev] || 0, n = Object.keys(ramiCosmo(v.cosmo)).length;
        const che = g ? `un corpo di ${Math.round(g.diametroM / 1000)} km, caduto ${g.t >= 1e9 ? `${(g.t / 1e9).toFixed(1).replace('.', ',')} miliardi` : `${Math.round(g.t / 1e6)} milioni`} di anni dopo la nascita del sistema, è caduto in un altro punto` : 'il suo mantello è partito da un altro stato';
        if (P.tipo !== 'gassoso') h.push(`<p class="nota"><button data-ramo-p="${ev}|${r + 1}">✦ un pianeta parallelo</button>${n ? ` <button data-ramo-p="|0">↩ il cosmo di partenza</button>` : ''}<br>${r ? `Sei in un cosmo parallelo (${n} ${n === 1 ? 'evento andato' : 'eventi andati'} diversamente): ${che}. Stessa stella, stessa massa, stessa luna, stessi altri impatti; cambia ciò che ne discende.` : `Lo stesso pianeta in un cosmo dove un solo evento è andato diversamente: ${che}. Tutto il resto del cosmo resta identico; cambia ciò che ne discende (${P.interno?.tettonica === 'a placche' ? 'i continenti, quel cratere' : 'quel cratere'}).`}</p>`); }
      // L'ARIA e la prima tappa verso la vita
      if (P.atmosfera) {
        const gas = Object.entries(P.atmosfera.gas).sort((x, y) => y[1] - x[1]).filter(([, f]) => f > 0.001).slice(0, 5).map(([g, f]) => `${g} ${(f * 100).toFixed(f < 0.1 ? 1 : 0)}%`).join(', ');
        const pre = P.prebiotica, idro = cl.acqua === 'liquida' && P.interno?.vulcani > 0;
        h.push(`<h2>l'aria e i mattoni della vita</h2><p class="nota">${gas ? `L'aria: ${gas}` : "Nessun'aria"}${P.atmosfera.riducente ? ' (ricca di idrogeno: riducente)' : gas ? " (senza idrogeno libero: ossidata)" : ''}. Viene dai gas che la gravità trattiene, all'equilibrio chimico a quella temperatura.${pre ? ` Le reazioni che fanno i mattoni (scariche elettriche e ultravioletto nell'aria, come nel famoso esperimento): ${pre.HCN > 0.1 ? 'rendono molto' : pre.HCN > 1e-3 ? 'rendono poco' : 'non rendono quasi niente'}${P.atmosfera.riducente ? '' : ", perché l'aria è ossidata"}.` : ''} ${idro ? "Sul fondo del mare l'interno caldo alimenta sorgenti idrotermali: un altro posto dove i mattoni si formano e si concentrano." : cl.acqua === 'liquida' ? "C'è acqua liquida, ma l'interno è freddo: niente sorgenti calde." : "Senza acqua liquida i mattoni non hanno dove incontrarsi."}${pre?.autocatalisi ? ' Ci sono le condizioni perché gli zuccheri si moltiplichino da soli (formaldeide, acqua liquida, un minerale basico).' : ''} Nessuna vita: solo le condizioni.</p>`);
      }
      try {
        const v = camMappa.via, Gx = galassiaDi(v.cosmo, v.galassia), St = Gx.stelle[v.stella], chiave = `${v.cosmo}|${v.galassia}|${v.stella}|${v.pianeta}`;
        let ris = risalite.get(chiave); if (!ris) { ris = risalita(luogoDaAria({ P }), { P, stella: St, galassia: Gx, posizione: St.pos }); risalite.set(chiave, ris); if (risalite.size > 8) risalite.delete(risalite.keys().next().value); }
        h.push(`<h2>che cosa fanno qui le particelle</h2><p class="nota">${ris.breve.join('<br>')}</p>`);
      } catch { /* il pannello resta com'era */ }
      // PERCHÉ È FATTO COSÌ: la catena delle cause, dall'inizio al suo nucleo
      {
        const v = camMappa.via, Gx = galassiaDi(v.cosmo, v.galassia), St = Gx.stelle[v.stella], Gg = Gx.G, ANNI = 3.156e7;
        const dopo = (13.8e9 - St.eta - Gg.formazione / ANNI) / 1e9, rc = Math.hypot(...St.pos);
        h.push(`<h2>perché è fatto così</h2><ol class="nota catena">
          <li><b>L'inizio.</b> Le fluttuazioni dell'universo appena nato (quelle che si vedono ancora nella radiazione cosmica di fondo) qui erano ${Gg.peso.toFixed(1)} volte più dense della media.</li>
          <li><b>La galassia.</b> Su quel picco la materia è collassata presto: la galassia ${v.galassia + 1} ha cominciato a fare stelle ${(Gg.formazione / ANNI / 1e9).toFixed(1)} miliardi di anni dopo l'inizio.</li>
          <li><b>Le generazioni di stelle.</b> Le stelle grandi vivono pochi milioni di anni ed esplodono, lasciando nel gas ferro, silicio, ossigeno. Questa stella è nata ${Math.max(0, dopo).toFixed(1)} miliardi di anni dopo le prime, a ${rc.toFixed(2)} raggi dal centro: il suo gas aveva ${St.Z.toFixed(2)} volte i metalli del Sole.</li>
          <li><b>Il disco.</b> Dal gas della stella giovane, il disco: ${P.tipo === 'roccioso' ? `vicino alla stella, dove fa caldo, restano solo roccia e metalli; ferro al ${Math.round((P.composizione.ferro ?? 0) * 100)}%` : P.tipo === 'ghiacciato' ? 'oltre la linea della neve, roccia e ghiaccio' : 'oltre la linea della neve un nucleo abbastanza grande da catturare il gas'}.</li>
          <li><b>Il pianeta.</b> ${P.interno && P.tipo !== 'gassoso' ? `Fuso da giovane, il ferro è sceso nel nucleo (${Math.round(P.interno.nucleo * 100)}% del raggio); la radioattività ereditata dalle stesse supernove lo scalda ancora (${P.interno.q.toFixed(3)} W/m²), ${P.interno.dinamo ? 'e il nucleo liquido fa il campo magnetico' : 'ma non abbastanza: il nucleo si è congelato e il campo è sparito'}.` : 'Il gas avvolge il nucleo.'}</li>
        </ol>`);
      }
      const it = P.interno;
      if (it) h.push(`<h2>l'interno</h2><p class="nota">${P.tipo === 'gassoso' ? `idrogeno metallico in profondità: la dinamo fa un campo di ${Math.round(P.B0 * 1e9).toLocaleString('it-IT')} nT.` : `un nucleo di ferro largo ${Math.round(it.nucleo * 100)}% del raggio, ${it.dinamo ? `ancora liquido: la dinamo fa un campo di ${Math.round(P.B0 * 1e9).toLocaleString('it-IT')} nT` : 'congelato: nessuna dinamo, nessun campo magnetico'}; il calore che esce dall'interno ${it.q.toFixed(3)} W/m²; la crosta ${it.tettonica === 'a placche' ? 'si è rotta in placche (il mantello spinge e l\'acqua la indebolisce)' : it.tettonica === 'ferma' ? 'è un guscio unico e fermo' : 'è un guscio unico, bucato dai vulcani'}.`}</p>`);
      // la superficie si calcola in secondo piano (mappa.js): finché non è pronta il pannello lo dice, poi si aggiorna da sé
      const Sx = it && P.tipo !== 'gassoso' ? superficieDi(camMappa.via) : null;
      if (it && P.tipo !== 'gassoso' && !Sx) h.push(`<h2>il clima e la superficie</h2><p class="nota">La superficie si sta formando: la deriva dei continenti per tutta l'età del pianeta, il clima, l'aria che circola, la pioggia e l'erosione. Qualche secondo.</p>`);
      if (Sx) {
        const clm = Sx.cl, sf = Sx.se, px = immagineSuperficie(sf, cl.T, clm);
        h.push(`<h2>il clima</h2><p class="nota">${P.bloccato ? `Le maree della stella lo hanno frenato: le mostra sempre la stessa faccia (il giorno dura quanto l'anno, ${(P.anno / 86400).toFixed(0)} giorni terrestri).` : `Gira in ${(P.giorno / 3600).toFixed(0)} ore, con l'asse inclinato di ${Math.round(P.obliquita)}° (le stagioni); l'anno dura ${(P.anno / 86400).toFixed(0)} giorni terrestri; la rotazione lo schiaccia ai poli del ${(P.schiacciamento * 100).toFixed(1)}%.`} Simulato per molti anni (luce che arriva, calore irradiato e trattenuto dall'atmosfera, calore portato dall'aria e dal mare, ghiaccio che riflette la luce): ghiaccio sul ${Math.round(clm.ghiaccio * 100)}%${clm.ghiaccio > 0.97 ? ': il ghiaccio, riflettendo la luce, ha raffreddato il pianeta fino a coprirlo tutto' : P.bloccato && clm.ghiaccio > 0.2 ? ': mare aperto sotto la stella, ghiaccio sul lato in ombra' : ''}.</p>`);
        const cv = document.createElement('canvas'); cv.width = sf.W; cv.height = sf.H; cv.getContext('2d').putImageData(new ImageData(px, sf.W, sf.H), 0, 0);
        h.push(`<h2>la superficie</h2><img src="${cv.toDataURL()}" style="width:100%;border-radius:3px;image-rendering:auto" alt="la mappa del pianeta"><p class="nota">${sf.placche > 1 ? `il mantello si è organizzato da solo in circa ${sf.placche} celle: dove sale (pennacchi) la crosta si apre, dove scende (una rete di fosse) si accartoccia in montagne e raccoglie la crosta leggera dei continenti` : 'una crosta sola, senza placche'}; i colori sono quelli dei materiali (basalto scuro, roccia chiara dei continenti, il rosso del ferro ossidato, sedimenti pallidi lungo i fiumi; nessun verde: non c'è vita); ${isFinite(sf.mare) ? 'il mare riempie i punti più bassi con l\'acqua che il pianeta ha' : 'niente mari'}; poi ${sf.passiErosione} passi di erosione: la pioggia (dove il clima la permette) scorre, scava le valli in proporzione alla portata e alla pendenza, riempie le conche dove l'acqua che arriva supera quella che evapora (${sf.celleLago ? 'qui ci sono laghi' : 'qui nessun lago'}); in rosso i vulcani (${sf.vulcani.length}). Nessuno l'ha disegnata: viene dalla massa, dalla composizione e dall'età.</p>`);
      }
      // IL MARE (mare.js): che cosa c'è sciolto, e perché
      if (Sx?.mare) {
        const M = Sx.mare;
        if (!M.esiste) h.push(`<h2>il mare</h2><p class="nota">${M.motivo || 'Qui non c\'è acqua liquida in superficie.'}</p>`);
        else {
          const ioni = Object.entries(M.ioni || {}).map(([f, x]) => [f, typeof x === 'number' ? x : x?.moliPerKg ?? 0]).filter(([, x]) => x > 1e-4).sort((p, q) => q[1] - p[1]).slice(0, 6);
          h.push(`<h2>il mare</h2><p class="nota">${M.storia || ''}</p><p class="nota">Salinità ${M.salinitaMedia.toFixed(1)} g per kg d'acqua, pH ${M.pH.toFixed(1)}. Sciolti (moli per kg): ${ioni.map(([f, x]) => `${f} ${x.toPrecision(2)}`).join(', ')}.${M.laghi?.length ? ` Laghi: ${M.laghi.length}${M.laghi.some((l) => l.pH > 9) ? ', alcuni di soda' : ''}.` : ''}${M.sorgentiCalde?.length ? ` Sorgenti calde sul fondo: ${M.sorgentiCalde.length}.` : ''} Avvicinati al mare fino in fondo: sotto il terreno più fine c'è un campione di quell'acqua, e dentro, di dieci in dieci, i granelli, i colloidi, gli ioni e le molecole di quel punto.</p>`);
        }
      }
      // LA VITA (vita_mare.js, rete.js): i rami dell'indirizzo aperti fino a un gradino; scendendo nel mare con la rotella, ogni finestra mostra chi vive lì
      if (Sx?.mare?.esiste) { const g = gradinoVita(); h.push(`<h2>la vita</h2><p class="nota">Se la vita nasce qui è un ramo dell'indirizzo (vita.js): sceglilo. Avvicinati al mare fino ai millimetri e ai micron: ogni finestra mostra quanto ne regge quel punto (temperatura, risalita, luce della stella), dai virus ai copepodi e alla creatura.</p><div class="riga-bottoni">${GRADINI.map((n, i) => `<button data-gradino="${i}"${i === g ? ' class="primo"' : ''}>${n}</button>`).join('')}</div>`); }
      const climaSim = Sx ? Sx.cl : null;
      if (cl.acqua === 'liquida' && climaSim && climaSim.ghiaccio < 0.97) {
        const sf = superficie(camMappa.via);
        h.push(`<h2>la superficie: una pozza</h2><p class="nota">Il calore dell'interno (${sf.q.toFixed(3)} W/m²) attraversa una pozza profonda ${(sf.d * 100).toFixed(1)} cm: Rayleigh ${Math.round(sf.c.Ra)}, Marangoni ${Math.round(sf.c.Ma)} → ${sf.c.regime}.</p>${sf.url ? `<img src="${sf.url}" style="width:100%;image-rendering:auto;border-radius:3px" alt="la convezione nella pozza">` : ''}<p class="nota">Nessuno disegna le celle: l'acqua calda sale e quella fredda scende, e si organizzano da sole. Negli strati sottili vince la tensione della superficie e vengono esagoni (le celle di Bénard); più in profondità la gravità, e vengono rulli e labirinti.</p>`);
      }
    }
  }
}
pannello.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if ('gradino' in d) { cambiaGradino(+d.gradino); mostraPannello(); disegna(); dove(); return; }
  if ('finestraBella' in d) { const r = cercaFinestra(camMappa, tela.width, tela.height); if (r) { camMappa.cx = r.cx; camMappa.cy = r.cy; camMappa.z = r.z; disegna(); dove(); const s = $('finestraStato'); if (s) s.textContent = `Trovata tra 28 inquadrature (${r.bellezza.totale.toFixed(2)}): ${r.bellezza.simmetria > 0.35 ? 'ha una simmetria' : r.bellezza.ripetizione > 0.35 ? 'ripete un motivo' : 'il disegno più ricco qui attorno'}. Ancora 🎲 per cercare da qui.`; } return; }
  if (d.ramoP) { const k = d.ramoP.lastIndexOf('|'), ev = d.ramoP.slice(0, k), r = +d.ramoP.slice(k + 1); nelCosmo(ev ? cosmoRamo(camMappa.via.cosmo, ev, r) : cosmoBase(camMappa.via.cosmo)); }
});
// IN UN ALTRO RAMO (un cosmo parallelo, scritto col numero e i suoi rami: cosmo.js cosmoRamo), allo stesso luogo e istante
function nelCosmo(nuovo) {
  quando.ricorda(camMappa.via.cosmo); quando.ricorda(nuovo);
    // NELLO SPAZIO (3D) il mondo montato è quello del cosmo di prima, e montaMondo non lo rifà: lo si smonta e lo si rimonta nel
    // cosmo nuovo, con la camera dov'era (la stessa bolla — luogo, istante, posizione, sguardo — con i rami nuovi)
    if (mondoVivo() && universo3d) { let b = null; try { const b0 = universo3d.bolla(); b = bollaNuova({ percorso: b0.indirizzo.percorso, rami: ramiCosmo(nuovo), t: b0.t, istante: b0.istante, posizione: b0.posizione, assi: b0.assi, grandezza: b0.grandezza, moto: b0.moto }); } catch { b = null; }
      camMappa.via = { ...camMappa.via, cosmo: nuovo }; if (camMappa.livello === 4) camMappa.livello = 3; // (la superficie si rimonta dalla bolla, non posandosi sul punto della mappa)
      smontaMondo(); montaMondo(); if (b && universo3d) universo3d.vaiAllaBolla(b); mostraPannello(); return; }
    camMappa.via = { ...camMappa.via, cosmo: nuovo }; aggiornaVista();
}
// la riga in basso: dove sei e che cosa puoi fare (nello spazio in tre dimensioni la scrive rigaMondo)
function dove() {
  $('dove').textContent = `${percorso(camMappa).join(' › ')}. Rotella per avvicinarti o allontanarti, trascina per muoverti, clic su una cosa per andarci. ${camMappa.livello === 0 ? 'Lo spazio si richiude su sé stesso: andando sempre dritto si torna qui.' : camMappa.livello === 3 ? 'Avvicinati al pianeta per scendere sulla sua superficie.' : camMappa.livello === 5 ? `${rocciaDi(camMappa)?.nome || ''}: ${(rocciaDi(camMappa)?.frase || '')}. ${telaAtomi ? `Atomo per atomo, in tre dimensioni: trascina per ruotare, rotella per avvicinarti (verso il cursore); allontanati oltre la scena per risalire; avvicinati fino in fondo per la scala quantistica, dove lo zoom finisce.` : 'Avvicinati: gli atomi di questa materia. Rotella indietro per risalire.'}` : camMappa.livello === 4 ? 'La superficie: avvicinandoti il terreno si calcola sempre più fine, dai continenti alle valli (fino a celle di una decina di metri). Passa sopra un punto per quota e temperatura.' : ''}`;
}
function aggiornaVista() {
  montaAtomi(); montaMondo(); disegna(); dove(); mostraPannello();
  if (!animazione) animazione = requestAnimationFrame(anima);
}
addEventListener('resize', disegna);
addEventListener('resize', () => vistaAtomi?.ridimensiona());
addEventListener('resize', () => { if (mondoVivo()) mondo3d.ridimensiona(); });
// si apre lo spazio sopra il punto d'avvio (AVVIO)
apriCosmo();
{ const v = viaDellIndirizzo(AVVIO); preparaSuperficie({ cosmo: v.cosmo, galassia: v.galassia, stella: v.stella, pianeta: v.pianeta }); } // (la sua superficie, già in un filo: mappa.js)
// quando una superficie calcolata in secondo piano è pronta: si ridisegna, e il pannello la mostra
quandoSuperficiePronta(() => { disegna(); mostraPannello(); });
// (le finestre del livello 5 si calcolano in secondo piano, mappa.js: quando una arriva la sua frase è nuova)
quandoFinestraPronta(() => { if (camMappa?.livello === 5) dove(); });
// ---------- CIÒ CHE C'È A OGNI SCALA, SOVRAPPOSTO: una tela sopra tutte le viste, che non prende la mano. A ogni grandezza ci si
// mette ciò che il modello ha a quella grandezza nel punto che si guarda, alla sua grandezza vera, centrato:
//   · LA FINESTRA DELLE PARTICELLE di quel punto (regola 10: è un luogo e una scala): le tracce, larghe quanto la cella
//     (le tracce di un muone nel ghiaccio ~30 cm sopra il suolo; le α attorno al granello tra il cristallo e la lamina);
//     scendendo la si attraversa: compare piccola, riempie lo schermo, si allarga oltre.
//   · nello spazio a pochi metri dal suolo, LA ROCCIA (o l'acqua) di quel punto, alla sua grandezza: quando riempie lo
//     schermo si è già dentro (scendiNellaMateria), allo stesso posto e alla stessa grandezza.
// Il punto è quello sotto la camera (nello spazio, guardando giù) o la roccia in cui si è; si ricalcola al più ogni 300 ms.
const telaSopra = document.createElement('canvas'); telaSopra.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2'; tela.parentNode.appendChild(telaSopra);
let sopraCalcolo = { t: 0, mpp: 0, P: null }, vociSopraOra = [], nebbiaOra = null; const tracceSopra = { cv: null, pop: null, mpp: 1, t: 0, mezza: 0, neb: null };
function camDelPunto() { // → { cam, verticale, chiave } o null
  if (vistaAtomi || telaQuanti) return null;
  if (mondoVivo() && universo3d && mondo3d.camera.corpo?.punto) { const d = mondo3d.dove(), v = universo3d.viaOra(); if (v.pianeta == null || !(d.quota < 600) || !(d.quota > 0)) return null; return { cam: camRoccia(d, v), verticale: Math.max(0, Math.min(1, (-(d.alza ?? 0) - 1.2) / 0.3)), chiave: `${JSON.stringify(v)}|${d.lon.toFixed(7)}|${d.lat.toFixed(7)}`, spazio: true }; }
  if (camMappa?.livello === 5) return { cam: camMappa, verticale: 1, chiave: `5|${JSON.stringify(camMappa.via)}|${camMappa.roccia?.cx}|${camMappa.roccia?.cy}|${camMappa.mineraleRoccia}`, spazio: false };
  return null;
}
function disegnaSopra() {
  requestAnimationFrame(disegnaSopra);
  const dpr = devicePixelRatio || 1, W = tela.clientWidth, H = tela.clientHeight, cv = telaSopra; if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  // (appena posati, il rilievo che arriva in secondo piano può alzare o abbassare il suolo sotto la camera: per tre secondi
  // dopo l'ultima quota chiesta la si rimette lì, così la grandezza a schermo non salta)
  if (mondoVivo() && mondoPosato && !rotella.gesto && quotaVoluta > 0 && quotaVoluta < 3000 && performance.now() - oraVaiSopra < 3000 && mondo3d.camera.corpo?.punto) { try { const d = mondo3d.dove(); if (isFinite(d.quota) && Math.abs(Math.log(Math.max(d.quota, 1e-4) / quotaVoluta)) > 0.15) vaiSopra({ lon: d.lon, lat: d.lat, quota: quotaVoluta, direzione: d.direzione, alza: d.alza }, { correzione: true }); } catch { /* il mondo a metà */ } }
  const mpp = scalaASchermo(); mppASchermo = mpp; barraDiScala(mpp); if (!(mpp > 0) || (passaggio && passaggio.t0 == null)) { if (!(mpp > 0)) vociSopraOra = []; return; }
  // (ciò che c'è e dove lo si chiede si ricalcola al più ogni 300 ms, o quando la scala è cambiata di più di un terzo; ogni
  // fotogramma si ridisegna soltanto, alla grandezza di adesso)
  const ora = performance.now(), cambiata = !(sopraCalcolo.mpp > 0) || Math.abs(Math.log(mpp / sopraCalcolo.mpp)) > 0.3;
  let voci = vociSopraOra; const m = Math.min(W, H);
  if (ora - sopraCalcolo.t > 300 || cambiata) {
    sopraCalcolo.t = ora; sopraCalcolo.mpp = mpp; let P = null; try { P = camDelPunto(); } catch { P = null; } sopraCalcolo.P = P;
    voci = []; const dentro = (L) => L / mpp > 2 && L / mpp < 60 * Math.max(W, H);
    if (P) try {
      // (nello spazio, guardando giù: le finestre dell'acqua o del suolo di quel punto, una dentro l'altra, che si fondono col 3D
      // secondo la loro grandezza a schermo, come poi nel livello 5: entrando e uscendo non cambia niente)
      if (P.spazio) { const r = rocciaDi(P.cam), F = r && !r.alPosto ? finestreDelPunto(P.cam) : null; if (F?.length && dentro(F[F.length - 1].L)) voci.push({ L: r.larghezzaM, finestre: F, peso: P.verticale, nome: r.nome }); }
      const f0 = finestraDelPunto(P.cam); if (f0 && dentro(f0.latoM) && f0.latoM / mpp > m / 40) { const f = finestraDelPunto(P.cam, { tracce: true }); voci.push({ L: f.latoM, cv: f.cv, liscio: true, peso: P.spazio ? Math.max(0.35, P.verticale) : 1, nome: `le particelle: ${f.che} (una finestra larga ${fmtLunghezza(f.latoM)})`, tracce: true }); }
    } catch (err) { console.warn(err); }
  }
  vociSopraOra = voci;
  const [qx, qy] = [W / 2, H / 2];
  // LO SCHERMO PIENO (grani.js): attorno al punto, la materia continua. Nello spazio, guardando giù da vicino, i grani
  // della roccia di quel punto (quando sono grandi almeno un pixel: prima, il suolo in 3D ne è la media); ovunque, le
  // tracce di tutti gli eventi che quella materia ricorda (o che accadono adesso), quante lo schermo ne può mostrare.
  // Il punto sta al centro dello schermo; la sua finestra e il suo campione ci stanno sopra, senza cornice.
  const Pp = sopraCalcolo.P, kpx = dpr / mpp; let neb = { grani: null, tracce: null };
  if (Pp) try {
    if (Pp.spazio && Pp.verticale > 0) { const g = campoDelPunto(Pp.cam); if (g) { const gpx = g.campo.granoM * kpx; if (gpx >= 0.7 * dpr) neb.grani = g.campo.dipingi(c, { W: cv.width, H: cv.height, ox: qx * dpr - (g.L0 / 2) * kpx, oy: qy * dpr - (g.L0 / 2) * kpx, k: kpx, alfa: Pp.verticale * Math.min(1, Math.log(gpx / (0.7 * dpr)) / Math.log(3)) }); } }
    else if (camMappa?.livello === 5 && camMappa.nebbiaGrani) neb.grani = camMappa.nebbiaGrani;
    // (dentro il campione delle tracce fossili le tracce ci sono già: lì non si aggiungono)
    const pop = popolazioneDelPunto(Pp.cam), rq = !Pp.spazio && camMappa?.livello === 5 ? rocciaDi(camMappa) : null, mezza = rq?.passo === 1 ? rq.larghezzaM / 2 : 0;
    // (le tracce si ricalcolano su una tela a parte al più ogni 250 ms, o quando la scala cambia di più del 4%; in mezzo la
    // si posa ingrandita attorno al centro)
    if (pop) {
      const T = tracceSopra, vecchia = !T.cv || T.pop !== pop || T.cv.width !== cv.width || T.cv.height !== cv.height || Math.abs(Math.log(mpp / T.mpp)) > 0.04 || (ora - T.t > 250 && Math.abs(Math.log(mpp / T.mpp)) > 0.002) || T.mezza !== mezza;
      if (vecchia) { if (!T.cv || T.cv.width !== cv.width || T.cv.height !== cv.height) { T.cv = document.createElement('canvas'); T.cv.width = cv.width; T.cv.height = cv.height; } const x = T.cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
        T.neb = pop.dipingi(x, { W: cv.width, H: cv.height, ox: qx * dpr, oy: qy * dpr, k: kpx, dpr, escludi: mezza ? { x0: -mezza, y0: -mezza, x1: mezza, y1: mezza } : null }); Object.assign(T, { pop, mpp, t: ora, mezza }); }
      const f = T.mpp / mpp; c.globalAlpha = Pp.spazio ? Pp.verticale : 1; c.drawImage(T.cv, qx * dpr * (1 - f), qy * dpr * (1 - f), cv.width * f, cv.height * f); c.globalAlpha = 1; neb.tracce = T.neb;
    }
  } catch (err) { console.warn(err); }
  nebbiaOra = neb;
  for (const v of voci) {
    if (v.finestre) { if (v.peso > 0) disegnaFinestre(c, { W: cv.width, H: cv.height, px: qx * dpr, py: qy * dpr, pxm: dpr / mpp, m: Math.min(cv.width, cv.height), finestre: v.finestre, fondo: false, peso: v.peso }); continue; }
    const sz = v.L / mpp, entra = Math.max(0, Math.min(1, Math.log(sz / (0.02 * m)) / Math.log(5))), esce = v.tracce ? Math.max(0, Math.min(1, Math.log((40 * Math.max(W, H)) / sz) / Math.log(5))) : 1, a = v.peso * Math.min(entra, esce);
    const x = qx - sz / 2, y = qy - sz / 2;
    if (a > 0 && v.cv) { c.globalAlpha = a; c.imageSmoothingEnabled = !!v.liscio; const N = v.cv.width, k = (sz * dpr) / N, x0 = Math.max(0, Math.floor((-x * dpr) / k)), y0 = Math.max(0, Math.floor((-y * dpr) / k)), x1 = Math.min(N, Math.ceil(((W - x) * dpr) / k)), y1 = Math.min(N, Math.ceil(((H - y) * dpr) / k)); if (x1 > x0 && y1 > y0) c.drawImage(v.cv, x0, y0, x1 - x0, y1 - y0, x * dpr + x0 * k, y * dpr + y0 * k, (x1 - x0) * k, (y1 - y0) * k); c.globalAlpha = 1; c.imageSmoothingEnabled = true; }
    // (né cornici né scritte sullo schermo: ciò che è, lo dice la barra)
  }
}
// LA BARRA DI SCALA VERA, sempre visibile, in una riga: un tratto di lunghezza tonda (1, 2, 5 × 10ⁿ metri) e che cosa si guarda
const barraScala = document.getElementById('barraScala');
let barraPrima = '', barraOra = 0, barraMpp = 1;
function cosaSiGuarda() {
  try {
    if (telaQuanti) return 'la scala quantistica';
    if (vistaAtomi) return chiaveAtomi && camMappa ? scenaAtomi(camMappa)?.che || 'gli atomi' : 'gli atomi';
    if (mondoVivo() && universo3d) return scalaDi(universo3d.bolla().grandezza).nome;
    if (camMappa?.livello === 5) return rocciaDi(camMappa)?.nome || 'la roccia';
    return percorso(camMappa).slice(-1)[0] || '';
  } catch { return ''; }
}
// 10ⁿ metri a parole: coi prefissi fin dove sono d'uso (dal nanometro ai mille chilometri), poi la potenza (la misura degli
// astronomi la dice, accanto, la larghezza dello schermo)
const APICI = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function potenzaDiDieci(n) {
  if (n < -9) return `10⁻${String(-n).split('').map((c) => APICI[+c]).join('')} m`;
  if (n < 7) { const [u, e] = n < -6 ? ['nm', -9] : n < -3 ? ['µm', -6] : n < 0 ? ['mm', -3] : n < 3 ? ['m', 0] : ['km', 3]; return `${(10 ** (n - e)).toLocaleString('it-IT')} ${u}`; }
  return `10${String(n).split('').map((c) => APICI[+c]).join('')} m`;
}
function barraDiScala(mpp) {
  if (!barraScala) return;
  barraScala.style.bottom = telaQuanti ? '36px' : ''; // (sopra la riga dello strumento della scala quantistica)
  if (!(mpp > 0)) { if (barraPrima !== '') { barraScala.innerHTML = ''; barraPrima = ''; } return; }
  const ora = performance.now(); if (ora - barraOra < 200 && Math.abs(Math.log(mpp / barraMpp)) < 0.02) return; barraOra = ora; barraMpp = mpp; // (il testo al più cinque volte al secondo)
  // (in potenze di dieci, come Powers of Ten: il tratto è largo da 16 a 160 pixel)
  const n = Math.floor(Math.log10(160 * mpp)), passo = Math.pow(10, n), px = passo / mpp;
  let sopra = vociSopraOra.find((v) => v.tracce && v.L / mpp > 0.05 * Math.min(tela.clientWidth, tela.clientHeight)), testo = `${potenzaDiDieci(n)} · lo schermo è largo ${fmtLunghezza(mpp * tela.clientWidth)} · ${cosaSiGuarda()}${sopra ? ` · con ${sopra.nome.replace(/^le particelle: /, 'le particelle di questo punto: ')}` : ''}`;
  // la nebbia: quanti grani e quante tracce ci sono davvero nello schermo, e quante se ne vedono
  const nb = nebbiaOra, gr = nb?.grani, tr = nb?.tracce, conta = (x) => (x >= 1e5 ? fmtGrande(x) : Math.round(x).toLocaleString('it-IT'));
  const nebbia = `${gr && gr.vere >= 1 ? ` · ${conta(gr.vere)} grani${gr.disegnati ? '' : ' (più piccoli di un pixel: se ne vede la media)'}` : ''}${tr && tr.vere >= 0.01 ? ` · tracce: ${tr.vere >= 1 ? conta(tr.vere) : tr.vere.toPrecision(1)} vere qui, ${tr.disegnate} disegnate` : ''}`;
  testo += nebbia;
  const k = `${px.toFixed(1)}|${testo}`; if (k === barraPrima) return; barraPrima = k;
  barraScala.innerHTML = `<i style="width:${px.toFixed(1)}px"></i><span></span>`; barraScala.querySelector('span').textContent = testo;
}
requestAnimationFrame(disegnaSopra);
// ---------- LA CAMERA CONTINUA (src/continua/camera_continua.js): una tela e una camera sola dal pianeta intero ai quanti, sopra
// le altre viste (sospese finché è aperta; Esc la chiude). Si apre sul punto che lo spazio 3D guarda (o su { lon, lat } in
// radianti), alla stessa distanza; il pianeta è quello della superficie già calcolata (mappa.js superficieDi).
let continua = null;
async function apriContinua({ lon = null, lat = null, d = null, az, el, t = null } = {}) {
  const v = universo3d?.viaOra?.() ?? camMappa?.via; const S = v && superficieDi(v); if (!S || !mondoVivo()) return null;
  const dv = mondo3d.dove(), { creaCameraContinua } = await import('../continua/camera_continua.js');
  chiudiContinua();
  // il nucleo dello spazio resta acceso e visibile sotto (è la vista del pianeta e del suolo fine), ma non ascolta: lo guida la camera
  mondo3d.sospendi(true); universo3d?.fermaVolo?.(); mondo3d.tempo.pausa = true; mondo3d.avvia();
  const c = document.createElement('div'); c.style.cssText = 'position:fixed;inset:0;z-index:50'; document.body.appendChild(c);
  continua = creaCameraContinua(c, { S, P: S.P, mondo: mondo3d, lon: lon ?? dv.lon, lat: lat ?? dv.lat, d: d ?? Math.max(10, dv.quota ?? 2e7), az, el, t: t ?? mondo3d.tempo.t, ramo: v.cosmo });
  continua.tela = c; const esc = (e) => { if (e.key === 'Escape') chiudiContinua(); }; addEventListener('keydown', esc); continua.esc = esc; return continua;
}
function chiudiContinua() { if (!continua) return; continua.libera(); continua.tela.remove(); removeEventListener('keydown', continua.esc); continua = null; if (mondoVivo()) { mondo3d.sospendi(false); mondo3d.tempo.pausa = false; } }
window.__camera = {
  mpp: () => scalaASchermo(), roccia: (c) => rocciaDi(c), get passaggio() { return !!passaggio && passaggio.t0 == null; }, cosa: () => cosaSiGuarda(), get sopra() { return vociSopraOra.map((v) => ({ L: v.L, nome: v.nome, tracce: !!v.tracce })); }, get vistaAtomi() { return vistaAtomi; }, // (passaggio: in attesa della vista nuova; a vista pronta la dissolvenza è un quadro fermo per ogni scala)
  get camMappa() { return camMappa; }, get mondo3d() { return mondoVivo() ? mondo3d : null; }, get universo3d() { return mondoVivo() ? universo3d : null; }, get bolla() { return mondoVivo() && universo3d ? scriviBolla(universo3d.bolla()) : null; }, vaiAllaBolla(testo) { const b = leggiBolla(testo); if (b && universo3d) universo3d.vaiAllaBolla(b); return !!b; }, vaiA: (meta) => !!universo3d?.vaiA(meta), volaAlLivello,
  aggiorna: () => aggiornaVista(),
  quando, get cosmoOra() { return camMappa?.via?.cosmo ?? null; }, nelCosmo: (c) => { if (camMappa?.via) nelCosmo(String(c)); }, // (il tempo e i rami: visore/tempo.js)
  apriContinua: (opz = {}) => apriContinua(opz), get continua() { return continua; },
  montaBagno: (luogo, { distNm = 10, ...opz } = {}) => { smontaMondo(); montaBagno(luogo, `prova|${luogo.indirizzo}`, 0, opz); if (vistaAtomi) { vistaAtomi.camera.dist = distNm; vistaAtomi.cambia(); } return !!vistaAtomi; }, // (dopo aver cambiato camMappa da fuori: il visore torna così nello spazio)
};
