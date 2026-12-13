// campione.js — IL CONTESTO DI UN CAMPIONE MICROSCOPICO A UN INDIRIZZO. Dossier: research_notes/Vita/23_microbioma.md § 9.
//
// Il visore del campione (strumenti/suolo3d.mjs) non sa niente di prati: legge un contesto. Il contesto viene dalle leggi
// che stateyour ha già per quel punto, e solo da quelle:
//   - SUL PIANETA (contestoDelPianeta): il padre del suolo di suolo.js (la roccia di quel pianeta coi suoi minerali, il clima,
//     la granulometria dopo l'alterazione, la porosità dell'impacchettamento, la parte dei pori piena d'acqua θ sopra la
//     falda, lo spessore del suolo). Dove il suolo è più sottile del campione si guarda la roccia: cristalli intrecciati
//     della taglia della roccia, con le crepe di raffreddamento (φ₀ di Athy). L'acqua dei pori è liquida, ghiaccio o non c'è,
//     dalla temperatura del punto e dalla ricarica; l'aria è quella del pianeta, o il vuoto. La vita c'è solo se il ramo
//     dell'abiogenesi di quel pianeta è stato deciso e vale 1 (vita.js): finché è ignoto, il campione è senza cellule e lo dice.
//   - IL PRATO DI TERRA (contestoPrato): il luogo descritto a mano in microbioma.js (SUOLO_PRATO), con la vita.
// Il campione ha la taglia dei suoi granelli: il lato è tre volte il d84 dei granelli (fra 0,2 e 3 mm), così che si vedano.
import { padreSuolo, saturazione, SUOLO, registraVitaSuolo, trattoSuolo, nelTrattoSuolo, granelli3D, booleano3D, acquaDelPunto, campioneDeiPori } from './suolo.js';
import { sorgente } from './eventi.js';
import { ramiDel, gradinoVita, vitaDelMare, luceMedia } from '../vita/vita_mare.js';
import { luogo as luogoMare, campioneAcqua } from './mare.js';
import { granoGhiaccio } from './grani.js';
import { GRANITO, BASALTO } from './rocce.js';
import { GILDE } from '../vita/microbioma.js';
import { microbioma, microbiomaLuogo, SUOLO_PRATO } from '../vita/microbioma.js';
import { reteDelMare } from '../vita/rete.js';
import { profilo, RHO_TAPPETO, K_PAR_TAPPETO } from '../vita/profili.js';
import { biomassaTappeto } from '../vita/tappeti.js';
import { ossigenoSciolto } from '../vita/ecosistemi.js';
import { ossigenoDelPianeta, NOMINALI, TMOL_PER_BAR } from '../vita/atmosfera.js';

// aspetto dei minerali: colore (illustrativo, vicino a quello in sezione sottile a luce riflessa) e abito cristallino
// [R: Deer, Howie e Zussman 2013]. abito: 0 granulo irregolare, 1 lamina, 2 prisma, 3 cubo o romboedro, 4 ottaedro
export const ASPETTO = {
  quarzo: ['#d9d3c4', 0], plagioclasio: ['#e6e2d8', 2], 'feldspato potassico': ['#e8b9a3', 2], feldspato: ['#e8b9a3', 2], albite: ['#ece8de', 2], anortite: ['#dcd8ce', 2], ortoclasio: ['#e8b9a3', 2],
  pirosseno: ['#5e5a48', 2], orneblenda: ['#3e4a3c', 2], olivina: ['#9aa84a', 0], biotite: ['#3a2a1a', 1], mica: ['#b9c9c2', 1], muscovite: ['#c9d2cc', 1],
  calcite: ['#efe9dc', 3], 'fibra vegetale': ['#9c7a45', 1], dolomite: ['#e6dccb', 3], ematite: ['#7a2e22', 1], magnetite: ['#2a2a2e', 4], goethite: ['#8a4a1e', 0], 'ferro metallico': ['#9a9aa0', 0],
  periclasio: ['#e0e0d8', 3], salgemma: ['#f2efe8', 3], gesso: ['#f4f1ea', 1], "ghiaccio d'acqua": ['#dfeefa', 2], caolinite: ['#e8e0ce', 1], illite: ['#cdbf9e', 1], smectite: ['#b9a37e', 1],
};
const hex = (c) => '#' + c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const aspetto = (nome, colore255) => ({ colore: ASPETTO[nome]?.[0] ?? (colore255 ? hex(colore255) : '#b4aa96'), abito: ASPETTO[nome]?.[1] ?? 0 });
const limita = (x, a, b) => Math.max(a, Math.min(b, x));

/** Il prato di Terra di microbioma.js, con la vita. */
export function contestoPrato(indirizzo = 'cosmo 1/terra/prato temperato/campione 1') {
  const mb = microbioma(), L = mb.luogo, rc = (2 * 0.072) / Math.abs(L.potenzialeMatrico); // m
  const MIN = [['quarzo', 0.55], ['feldspato', 0.22], ['mica', 0.13], ['orneblenda', 0.05], ['goethite', 0.05]]; // [R: limo e sabbia dei suoli temperati; Allen e Hajek 1989]
  const tot = L.tessitura.sabbia + L.tessitura.limo;
  const classi = [{ nome: 'sabbia', quota: L.tessitura.sabbia / tot, dMin: 50e-6, dMax: 2000e-6, minerali: MIN }, { nome: 'limo', quota: L.tessitura.limo / tot, dMin: 2e-6, dMax: 50e-6, minerali: MIN }];
  return { indirizzo, nome: 'prato temperato di Terra', tipo: 'suolo', T: L.T, porosita: L.porosita, argilla: { quota: L.tessitura.argilla, nome: 'argilla (illite e smectite) e ossidi di ferro', colore: '#b9773e' },
    densita: L.densitaApparente, classi, minerali: MIN.map(([n]) => ({ nome: n, ...aspetto(n) })), acqua: { stato: 'liquida', rCap: rc, theta: L.acqua / L.porosita }, aria: { nome: "aria del suolo (N₂, O₂, CO₂)", pressione: 1e5 },
    vita: { mb, radice: true, aggregati: true }, lato: 200e-6,
    descrizione: `Un campione di suolo di prato (franco, ${Math.round(L.T - 273.15)} °C di media)` };
}

// GLI ALTRI LUOGHI di microbioma.js (LUOGHI): sedimento, intestino, mare, nella stessa forma del contesto di un suolo, perché
// suolo3d.mjs li costruisca con le stesse regole. Le cellule per unità (cm³, g, mL) diventano per «grammo» del campione:
// la densità del contesto è la massa per cm³ dell'unità (1 per cm³ e mL; 1,05 g/cm³ per il contenuto del colon [R]).
// «liberi»: la quota delle cellule sospese nell'acqua invece che attaccate alle superfici.
const SPECIE_LUOGO = { sedimento: 'sedimento', intestino: 'intestino', mare: 'mare', neve: 'mare' };
export function contestoLuogo(nome, indirizzo = `cosmo 1/terra/${nome}/campione 1`) {
  // il mare e la neve marina prendono il loro microbioma dalla rete (rete.js): i batteri vivono di ciò che plancton e animali lasciano
  const rete = nome === 'mare' || nome === 'neve' ? reteDelMare({ T: 288, pO2: 0.21, eucarioti: true, animali: true }) : null;
  const m = rete ? rete.microbioma : microbiomaLuogo(nome), L = m.flussi; const acqua = { stato: 'liquida', rCap: Infinity, theta: 1 };
  const mb = (densita) => ({ luogo: { frazioneRadici: 0 }, gilde: m.gilde.map((g) => ({ ...g, perGrammo: g.perUnita / densita })), dormienza: { attivi: m.gilde[0].attivi ?? null },
    eucarioti: { funghi: { X: 0, ifeMetriPerGrammo: 0 }, protisti: [], protistiPerGrammo: 0, nematodi: { perGrammo: 0 } }, virus: { perGrammo: m.virus / densita }, specieLuogo: SPECIE_LUOGO[nome], luogoNome: nome });
  const attivi = { sedimento: 0.15, intestino: 0.5, mare: 0.3, neve: 0.6 }[nome]; // quelli di LUOGHI
  if (nome === 'sedimento') { // fango costiero: limo e sabbia fine di quarzo, feldspato, calcite (gusci) e mica; argilla nel rivestimento [R: Flemming e Delafontaine 2000]
    const MIN = [['quarzo', 0.6], ['feldspato', 0.15], ['calcite', 0.15], ['mica', 0.1]], M = mb(1); M.dormienza.attivi = attivi;
    return { indirizzo, nome: 'sedimento costiero', tipo: 'sedimento', T: 285, porosita: 0.7, densita: 1, // porosità dei fanghi in superficie [R: 0,6–0,8]
      argilla: { quota: 0.3, nome: 'argilla (illite, smectite) e ossidi di ferro', colore: '#8f7a5a' },
      classi: [{ nome: 'sabbia fine', quota: 0.3, dMin: 63e-6, dMax: 250e-6, minerali: MIN }, { nome: 'limo', quota: 0.7, dMin: 10e-6, dMax: 63e-6, minerali: MIN }],
      minerali: MIN.map(([n]) => ({ nome: n, ...aspetto(n) })), acqua, aria: { nome: "acqua di mare nei pori (nessuna aria)", pressione: 1e5 }, vita: { mb: M, radice: false, aggregati: false, liberi: 0.05 }, // > 90% attaccate [R: Schmidt et al. 1998]
      puntiCaldi: { volume: 0.03, respirazione: 0.3 }, // detrito organico: 1–3% di C organico in massa [R: Burdige 2007] ≈ 3% del volume
      oggetti: [{ k: 1, forma: 0, perGrammo: 1e6, d: [10e-6, 60e-6], dove: 'superficie', nome: 'diatomee pennate (Navicula, Nitzschia)' }, // microfitobenthos [R: MacIntyre et al. 1996, 10⁵–10⁷ per cm³ nel primo mm]
        { k: 12, forma: 0, perGrammo: 3e5, d: [10e-6, 60e-6], dove: 'superficie', nome: 'frustuli vuoti' }], // [L: un terzo dei vivi; le valve si accumulano]
      virus: { perGrammo: m.virus, coda: 0.5 }, // [R: Danovaro et al. 2008, 10⁸–10¹⁰ per cm³]
      lato: 200e-6, descrizione: `Un campione di sedimento costiero (primi cm, saturo; l'ossigeno entra ${(m.penetrazione * 1e3).toFixed(1)} mm, ${Math.round(m.cellule).toExponential(1)} cellule per cm³)` };
  }
  if (nome === 'intestino') { // contenuto del colon: frammenti di pareti vegetali (fibra) nell'acqua, il 75% della massa [R: Rose et al. 2015]
    const MIN = [['fibra vegetale', 1]], M = mb(1.05); M.dormienza.attivi = attivi;
    return { indirizzo, nome: 'contenuto del colon', tipo: 'intestino', T: 310, porosita: 0.85, densita: 1.05, // solidi non batterici ≈ 15% del volume [R: Rose et al. 2015, sostanza secca 25%, metà batteri]
      argilla: { quota: 0.001, nome: 'muco', colore: '#d8e6c8' }, classi: [{ nome: 'fibra', quota: 1, dMin: 10e-6, dMax: 300e-6, minerali: MIN }],
      minerali: MIN.map(([n]) => ({ nome: n, ...aspetto(n) })), acqua, aria: { nome: 'gas del colon (CO₂, H₂, CH₄) in bolle, qui assenti', pressione: 1e5 }, vita: { mb: M, radice: false, aggregati: false, liberi: 0.6 }, // [L: metà o più nel liquido; R: Macfarlane e Macfarlane 2006, molti attaccati alle particelle]
      // la parete: epitelio a y = 10 µm con le bocche delle cripte (Ø ≈ 50 µm ogni 80 µm [R: Potten 1998]), sopra il muco interno
      // che i batteri non attraversano (50 µm [R: Johansson et al. 2008, nel topo; più spesso nell'uomo]), poi il muco esterno e il lume
      parete: { y: 10e-6, muco: 50e-6, cripta: 25e-6, passo: 80e-6 },
      oggetti: [{ k: 4, volume: 0.01, d: [5e-6, 25e-6], dove: 'acqua', nome: "granuli d'amido resistente" }, // 3–10 g al giorno al colon [R: Cummings et al. 1996]
        { k: 5, volume: 0.005, d: [1e-6, 8e-6], dove: 'acqua', nome: 'gocce di grasso' }, // < 7 g di grasso fecale al giorno [R]
        { k: 6, perGrammo: 1e5, d: [15e-6, 25e-6], dove: 'acqua', nome: 'cellule epiteliali sfaldate' }, // [L: se ne sfaldano ~10¹⁰ al giorno, quasi tutte lisate]
        { k: 13, perGrammo: 1e5, d: [3e-6, 6e-6], dove: 'acqua', nome: 'lieviti (Candida, Saccharomyces)' }, // [R: Hallen-Adams e Suhr 2017, 10³–10⁶ per g]
        { k: 10, volume: 0.02, d: [20e-6, 60e-6], dove: 'acqua', nome: 'bolle di gas (H₂, CO₂, CH₄)' }], // [L: 100–200 mL di gas nel colon]
      virus: { perGrammo: m.virus, coda: 0.9, muco: 4 }, // fagi con la coda [R: Shkoporov e Hill 2019]; 4× più fitti nel muco [R: Barr et al. 2013]
      lato: 200e-6, descrizione: `Un campione del contenuto del colon umano (37 °C, senza ossigeno, ${m.cellule.toExponential(1)} cellule per grammo, ${m.virus.toExponential(1)} virus)` };
  }
  if (nome === 'mare') { const M = mb(1); M.dormienza.attivi = attivi; // un mL d'acqua pesa un grammo
    return { indirizzo, nome: "acqua dell'oceano aperto", tipo: 'mare', T: 288, porosita: 1, densita: 1, argilla: { quota: 0, nome: '—', colore: '#ffffff' }, classi: [], minerali: [], acqua,
      aria: { nome: 'acqua di mare', pressione: 1e5 }, vita: { mb: M, radice: false, aggregati: false, liberi: 1 }, lato: 200e-6,
      oggetti: [{ k: 11, perGrammo: 1e4, d: [0.8e-6, 1.2e-6], dove: 'acqua', nome: 'Synechococcus' }, { k: 2, perGrammo: 3e3, d: [1e-6, 3e-6], dove: 'acqua', nome: 'picoeucarioti (Micromonas, Ostreococcus)' }, // [R: Partensky et al. 1999; Vaulot et al. 2008]
        { k: 1, forma: 1, perGrammo: 10, d: [10e-6, 50e-6], dove: 'acqua', nome: 'diatomee centriche (Thalassiosira)' }, // fuori dalle fioriture [R: 1–10³ per mL]
        { k: 3, perGrammo: rete.versoIlMare.pelletPerLitro / 1e3, d: [50e-6, 200e-6], dove: 'acqua', nome: 'pellet fecali di copepodi' }], // dalla rete: quanto i copepodi egestono e quanto restano prima di affondare
      virus: { perGrammo: m.virus, coda: 0.3 }, // [R: Suttle 2005]
      descrizione: `Un campione d'acqua dello strato rimescolato dell'oceano (${m.cellule.toExponential(1)} cellule per mL, ${m.virus.toExponential(1)} virus: in 200 µm ne cadono ${(m.cellule * 200 * 120 * 50 * 1e-12).toFixed(1)}). I batteri vivono del ${(rete.dalPlancton.quotaDOC * 100).toFixed(0)}% della produzione del plancton, lasciato sciolto da alghe, protisti e copepodi; in un metro cubo ci sono ${(rete.copepodi.biomassa * 1e3).toFixed(1)} mg di carbonio di copepodi ci starebbero ${rete.creatura.densita.toFixed(3)} creature del dossier 24 se trattenessero le prede come un pesce; con la bocca che hanno oggi nessuna (dossier 25)`, rete };
  }
  if (nome === 'neve') { // un fiocco di neve marina: il campione è preso dentro l'aggregato (come la finestra sul rizoplano), non a caso nel mare.
    // Gel di polisaccaridi (TEP), diatomee di una fioritura e i loro frustuli, porosità > 99% [R: Alldredge e Silver 1988; Passow 2002];
    // batteri 10⁸–10⁹ per mL di aggregato [R: Simon et al. 2002], i generi del mare; flagellati 10⁴–10⁵ [R: Caron et al. 1986]; virus 10¹⁰ [R: Proctor e Fuhrman 1991]
    const fattore = 1e9 / m.cellule, M = mb(1 / fattore); M.dormienza.attivi = 0.6; M.specieLuogo = 'mare'; // nel fiocco i batteri sono attivi [R: Simon et al. 2002]
    M.eucarioti.protisti = [{ nome: 'flagellato', d: 4, perGrammo: 5e4 }, { nome: 'ameba', d: 12, perGrammo: 0 }, { nome: 'ciliato', d: 30, perGrammo: 1e3 }]; M.eucarioti.protistiPerGrammo = 5.1e4;
    return { indirizzo: 'cosmo 1/terra/mare/neve marina 1/campione 1', nome: 'un fiocco di neve marina', tipo: 'mare', T: 288, porosita: 0.99, densita: 1, argilla: { quota: 0, nome: '—', colore: '#ffffff' }, classi: [], minerali: [], acqua,
      aria: { nome: 'acqua di mare', pressione: 1e5 }, vita: { mb: M, radice: false, aggregati: false, liberi: 0.3 }, lato: 200e-6,
      oggetti: [{ k: 9, perGrammo: 3e7, d: [15e-6, 70e-6], dove: 'acqua', nome: 'TEP: gel di polisaccaridi', solido: true }, // [L: la matrice del fiocco, lamine di 15–70 µm; R: Passow 2002, TEP 3–100 µm]
        { k: 1, forma: 0, perGrammo: 1.5e6, d: [20e-6, 80e-6], dove: 'acqua', nome: 'diatomee pennate (Pseudo-nitzschia)', solido: true },
        { k: 1, forma: 1, perGrammo: 1.5e6, d: [15e-6, 50e-6], dove: 'acqua', nome: 'diatomee centriche (Chaetoceros, Thalassiosira)', solido: true }, // [R: Alldredge e Gotschalk 1989, 10³–10⁴ cellule per fiocco di mm]
        { k: 12, forma: 1, perGrammo: 1e6, d: [15e-6, 50e-6], dove: 'acqua', nome: 'frustuli vuoti', solido: true },
        { k: 3, perGrammo: 3e4, d: [40e-6, 100e-6], dove: 'acqua', nome: 'pellet fecali di copepodi', solido: true }, // [L]
        { k: 11, perGrammo: 1e6, d: [0.8e-6, 1.2e-6], dove: 'superficie', nome: 'Synechococcus' }],
      virus: { perGrammo: 1e10, coda: 0.3 },
      descrizione: `Un campione dentro un fiocco di neve marina (porosità 99%, ${(1e9).toExponential(0)} batteri per mL, ${fattore.toFixed(0)} volte l'acqua intorno)` };
  }
  throw new Error(`luogo sconosciuto: ${nome}`);
}

/** La riva: un solo campione dove la sabbia del fondo emerge dal mare. A sinistra la sabbia bagnata sotto l'aria, a destra
 * il fondo sommerso con l'acqua di mare sopra; nel letto la comunità del sedimento (microbiomaLuogo('sedimento')), nell'acqua
 * quella del mare (dalla rete, reteDelMare). Geometria [L]: il fondo (profondo 52 µm sotto il taglio al centro) sale verso
 * sinistra con pendenza 0,16 e increspature di 6 µm su 150 µm; il pelo del mare a 40 µm sotto il taglio. I pori della sabbia emersa restano pieni: la frangia capillare di una sabbia fine
 * è alta decimetri [R: Lu e Likos 2004], e qui siamo a decimi di mm sopra il pelo dell'acqua. */
export function contestoRiva(indirizzo = 'cosmo 1/terra/riva/campione 1') {
  const sed = contestoLuogo('sedimento', indirizzo), mare = contestoLuogo('mare', `${indirizzo}/acqua`);
  const m = microbiomaLuogo('sedimento');
  return { ...sed, indirizzo, nome: 'la riva: sabbia, aria e acqua di mare', tipo: 'riva', lato: 400e-6,
    vita: { ...sed.vita, liberi: 0.05 }, oggetti: [...sed.oggetti.map((o) => ({ ...o, zona: 'letto' })), ...mare.oggetti.map((o) => ({ ...o, zona: 'colonna' }))], virus: { ...sed.virus, mare: mare.virus },
    riva: { y0: 52e-6, pendenza: 0.16, onda: { A: 6e-6, L: 150e-6 }, mare: 40e-6, acqua: mare },
    descrizione: `La riva di un mare: un solo campione dove il fondo emerge. Nel letto saturo vive la comunità del sedimento costiero (${m.cellule.toExponential(1)} cellule per cm³, l'ossigeno entra ${(m.penetrazione * 1e3).toFixed(1)} mm: qui tutto il letto è ossico, gli anaerobi stanno nei frammenti organici); nell'acqua sopra, quella del mare aperto (${mare.vita.mb.gilde.reduce((a, g) => a + g.perGrammo, 0).toExponential(1)} cellule per mL)` };
}

/** Il campione in un punto di terra di un pianeta: S = { k, P, se, cl, seme }, lon e lat in gradi. → contesto, o null se è mare. */
export function contestoDelPianeta(S, lon, lat, { tessera = null, indirizzo = null, pianeta = null, rami = {} } = {}) {
  const p = padreSuolo(S, lon, lat, tessera ? { tessera } : {}); if (!p) return null;
  const P = S.P, T = p.Ts, pres = P.clima?.pressione ?? 0, gas = P.atmosfera?.gas ?? {}, su = p.suolo;
  const ind = indirizzo ?? `${S.k}/terra ${lon.toFixed(5)},${lat.toFixed(5)}/campione`;
  const aria = pres > 1 ? { nome: `aria del pianeta (${Object.entries(gas).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, x]) => `${k} ${(x * 100).toFixed(x > 0.01 ? 0 : 2)}%`).join(', ')}; ${(pres / 1e5).toFixed(2)} bar)`, pressione: pres } : { nome: 'vuoto', pressione: 0 };
  // l'acqua: liquida sopra il punto di fusione se piove o c'è la falda, ghiaccio sotto; senza ricarica né falda, niente
  const theta = su ? su.theta : 0, statoAcqua = !(pres > 611) && T > 273.15 ? 'nessuna' : p.ricarica > 0 || theta > 0.01 ? (T > 273.15 ? 'liquida' : 'ghiaccio') : 'nessuna';
  // il raggio capillare che lascia pieni θ dei pori (inversione di saturazione, suolo.js)
  let rCap = null; if (su && statoAcqua !== 'nessuna') { if (theta >= 0.999) rCap = Infinity; else { let a = 1e-9, b = 1e-1; for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b); if (saturazione(su.gsd, m) < theta) a = m; else b = m; } rCap = Math.sqrt(a * b); } }
  const argVita = { pianeta: pianeta ?? S.k, rami, statoAcqua, theta, aria: gas, pres }, vitaQui = vitaDelSuolo(S.P, p, argVita);
  if (su && su.h > 1e-3) {
    const grosse = su.gsd.classi.filter((c) => !c.argilla), fini = su.gsd.classi.filter((c) => c.argilla), mTot = grosse.reduce((a, c) => a + c.massa / c.rho, 0), fTot = fini.reduce((a, c) => a + c.massa / c.rho, 0);
    const classi = grosse.map((c) => ({ nome: c.nome, quota: c.massa / c.rho / mTot, d50: c.d50, sigma: c.sigma * Math.LN2, minerali: [[c.minerale, 1]] }));
    const d84 = Math.max(...grosse.map((c) => c.d50 * Math.exp(c.sigma * Math.LN2)));
    return { indirizzo: ind, nome: `suolo su ${p.tipo}`, tipo: 'suolo', T, porosita: su.phi, densita: (su.rhoSolido * (1 - su.phi)) / 1000,
      argilla: { quota: fTot / (fTot + mTot), perGrani: (su.phi ** (mTot / (fTot + mTot)) - su.phi) / (1 - su.phi ** (mTot / (fTot + mTot))), nome: fini.map((c) => c.nome).join(', ') || 'argilla', colore: fini[0] ? (ASPETTO[fini[0].nome]?.[0] ?? hex(fini[0].colore)) : '#b9773e' },
      classi, minerali: grosse.concat(fini).map((c) => ({ nome: c.minerale, ...aspetto(c.minerale, c.colore) })), acqua: { stato: statoAcqua, rCap, theta }, aria, vita: vitaQui, lato: limita(3 * d84, 200e-6, 3e-3),
      padre: p, argVita, granelli: granelliDelTratto(S, lon, lat, tessera), acquaDeiPori: (z) => campioneDeiPori(acquaDelPunto(p, z)), descrizione: `Un campione di suolo su ${p.tipo} (spessore ${su.h.toFixed(2)} m, ${Math.round(T - 273.15)} °C, ${Math.round(p.pioggia * 1000)} mm di pioggia l'anno)` };
  }
  // roccia nuda: cristalli della taglia della roccia, crepe di raffreddamento
  const R = p.roccia;
  return { indirizzo: ind, nome: `${p.tipo} nudo`, tipo: 'roccia', T, porosita: R.phi0, densita: R.rho / 1000, grano: R.grano, minerali: R.minerali.map((m) => ({ nome: m.nome, quota: m.v, ...aspetto(m.nome, m.colore) })),
    acqua: { stato: statoAcqua, rCap: null, theta: 1 }, aria, vita: vitaQui, lato: limita(R.grano * 1.5, 200e-6, 3e-3), padre: p, argVita,
    descrizione: `Un campione di ${p.tipo} nudo (cristalli di ${(R.grano * 1e3).toFixed(1)} mm, crepe di raffreddamento ${(R.phi0 * 100).toFixed(1)}% del volume, ${Math.round(T - 273.15)} °C)` };
}
export { SUOLO };
// I GRANELLI DEL CAMPIONE SONO QUELLI DEL SUOLO (suolo.js granelli3D): lo stesso modello booleano, le stesse celle con l'indirizzo
// nel tratto, qui in un cubo attorno al punto. (x0, y0): l'angolo della finestra in m dal punto; z ≤ 0 sotto la superficie.
// → ({ x0, y0, lato, profondita, dMin, dMax }) → [{ c (m, dall'angolo della finestra), d, assi, orienta, minerale }]
function granelliDelTratto(S, lon, lat, tessera) {
  const t = trattoSuolo(S, lon, lat, tessera ? { tessera } : {}); if (!t) return null; const [xc, yc] = nelTrattoSuolo(t, lon, lat);
  const f = ({ x0, y0, lato, profondita, dMin, dMax = Infinity, argilla = null }) => granelli3D(t, { centro: [xc + x0 + lato / 2, yc + y0 + lato / 2], lato, profondita, dVis: dMin, dMax, argilla })
    .map((g) => ({ ...g, c: [g.c[0] - xc - x0, g.c[1] - yc - y0, g.c[2]] }));
  f.centro = [xc, yc]; f.chiave = t.chiave; return f; // (il punto nel tratto, m, e l'indirizzo del tratto: per le colonie)
}

// LA VITA DI UN SUOLO SENZA PIANTE. I rami dell'indirizzo (vita.js): «vita/abiogenesi» del pianeta apre la vita; «vita/eucarioti»
// i predatori (protisti, nematodi). Le piante non ci sono (nessun ramo le apre ancora): niente radici né lignina. La vita
// del suolo è allora una crosta fototrofa alla superficie (cianobatteri se l'aria ha ossigeno, batteri porpora se no
// [R: Belnap e Lange 2003]), e chi vive della sua produzione: la NPP del tappeto (profili.js, come vita.js) alla luce media
// del punto, I = L★/(16π·a²)·(1 − albedo), per la parte dell'anno senza gelo e BAGNATA. Con l'acqua liquida soltanto.
// LA PARTE BAGNATA: la crosta fotosintetizza solo da bagnata [R: Lange 2003, le croste sono attive dopo la pioggia]. Le piogge
// sono eventi di 10 mm [R: la pioggia giornaliera tipica, Rodriguez-Iturbe e Porporato 2004], N = pioggia/10 mm; ognuno
// bagna la crosta finché la sua acqua (al più lo strato del tappeto, spessore × porosità) evapora alla Priestley–Taylor,
// E = 1,26·Δ/(Δ+γ)·Rn/λ [R: Priestley e Taylor 1972], con Rn = I/2 [L: metà della luce assorbita va in netto radiativo].
// f = min(1, N·t_bagnato/anno); il suolo saturo (θ ≥ 0,99) è sempre bagnato.
// L'ARIA: col ramo «vita/fotosintesi_ossigenica» del pianeta l'ossigeno è lo stato stazionario di atmosfera.js (Claire et al.
// 2006, flussi nominali), O* / 1,8·10⁸ Tmol per bar, al posto dell'O₂ del gas del catalogo.
export function frazioneBagnata({ pioggia, theta, T, I, pres, acqua }) {
  if (theta >= 0.99) return 1;
  const t = T - 273.15, es = 0.6108 * Math.exp((17.27 * t) / (t + 237.3)), D = (4098 * es) / (t + 237.3) ** 2, gam = 0.000665 * pres / 1000; // kPa/K [R: FAO 56]
  const E = (1.26 * D / (D + gam)) * (0.5 * I) / 2.45e6 / 1000; // m/s
  const N = Math.max(0, pioggia) / 0.01, td = Math.min(0.01, acqua) / Math.max(E, 1e-12);
  return Math.min(1, (N * td) / ANNO_S);
}
// LE PIANTE: il ramo «vita/piante» del pianeta, con l'ossigeno (> 0,01 bar) e gli eucarioti [R: le piante di terra vengono
// dopo l'ossigenazione e respirano, Lenton et al. 2016]. La loro NPP è il modello di Miami [R: Lieth 1975]: in materia secca
// min(3000/(1 + e^(1,315 − 0,119·T)), 3000·(1 − e^(−0,000664·P))) g m⁻² l'anno (T in °C, P in mm), carbonio 0,475 della
// materia secca [R]; e non più di quanto la luce regge, ε·PAR con PAR = 0,45·I [R: Monteith 1977] ed ε = 0,5 g C per MJ di
// PAR [R: efficienza della NPP, Running et al. 2004]. Sotto le piante la crosta non c'è (all'ombra e sotto la lettiera).
export function nppPiante({ T, pioggia, I }) {
  const t = T - 273.15, Pmm = Math.max(0, pioggia) * 1000;
  const dT = 3000 / (1 + Math.exp(1.315 - 0.119 * t)), dP = 3000 * (1 - Math.exp(-0.000664 * Pmm)), luce = 0.5 * 0.45 * I * ANNO_S / 1e6; // g C
  const clima = 0.475 * Math.min(dT, dP), g = Math.min(clima, luce);
  return { gC: g, limite: g === luce ? 'luce' : dT < dP ? 'temperatura' : 'pioggia' };
}
// LA FORMA DELLA VEGETAZIONE dal clima, secondo Holdridge (1967) [R]: la biotemperatura Tb (qui la media annua, sotto zero
// conta zero: senza il ciclo delle stagioni, [L]) e il rapporto fra evapotraspirazione potenziale PET = 58,93·Tb mm e
// pioggia. Tb < 3 °C: tundra; PET/P < 1: foresta (sotto 6 °C di conifere); 1–2: prateria; 2–4: arbusteto; ≥ 4: deserto.
// Ogni forma porta la sua lettiera e le sue radici:
const FORME_VEG = {
  tundra: { nome: 'tundra (muschi, carici, arbusti nani)', frazioneRadici: 0.6, lignocellulosa: 0.5, CNlettiera: 50, pH: 5 }, // [R: radici ≈ 60% della NPP, Gill e Jackson 2000; C:N 40–60]
  conifere: { nome: 'foresta di conifere', frazioneRadici: 0.4, lignocellulosa: 0.75, CNlettiera: 80, pH: 4.5 }, // [R: aghi C:N ≈ 80, McGroddy et al. 2004; acidi]
  foresta: { nome: 'foresta di latifoglie', frazioneRadici: 0.3, lignocellulosa: 0.65, CNlettiera: 55, pH: 5.5 }, // [R: C:N 50–60, McGroddy et al. 2004; radici fini 30% della NPP, Gill e Jackson 2000]
  prateria: { nome: 'prateria', frazioneRadici: 0.5, lignocellulosa: 0.5, CNlettiera: 25, pH: 6.5 }, // quella del prato (microbioma.js)
  arbusteto: { nome: 'arbusteto', frazioneRadici: 0.6, lignocellulosa: 0.6, CNlettiera: 40, pH: 7.5 }, // [R: radici profonde; C:N 30–50]
  deserto: { nome: 'deserto (arbusti radi)', frazioneRadici: 0.6, lignocellulosa: 0.6, CNlettiera: 40, pH: 8 }, // [R: suoli alcalini, carbonati]
};
export function formaVegetazione({ T, pioggia }) {
  const Tb = Math.max(0, Math.min(30, T - 273.15)), P = Math.max(1, pioggia * 1000), rapporto = (58.93 * Tb) / P;
  const forma = Tb < 3 ? 'tundra' : rapporto < 1 ? (Tb < 6 ? 'conifere' : 'foresta') : rapporto < 2 ? 'prateria' : rapporto < 4 ? 'arbusteto' : 'deserto';
  return { forma: forma === 'conifere' ? 'foresta' : forma, chiave: forma, rapporto, Tb, ...FORME_VEG[forma] };
}
const ANNO_S = 3.156e7, centro = ([a, b]) => Math.sqrt(a * b);
export function vitaDelSuolo(P, padre, { pianeta, rami = {}, statoAcqua, theta, aria, pres }) {
  if (((rami[`${pianeta}/vita/abiogenesi`] ?? 0) | 0) !== 1 || statoAcqua !== 'liquida') return null;
  const ossi = ((rami[`${pianeta}/vita/fotosintesi_ossigenica`] ?? 0) | 0) === 1;
  const T = padre.Ts, pO2 = ossi ? ossigenoDelPianeta(pianeta, NOMINALI, rami).Ostar / TMOL_PER_BAR : (aria.O2 ?? 0) * pres / 1e5, tipo = pO2 > 1e-6 ? 'ossigenico' : 'anossigenico', Tstella = P.Tstella;
  const I = (P.Lw / (16 * Math.PI * P.aM ** 2)) * (1 - (P.clima?.albedo ?? 0.3));
  const X = biomassaTappeto({ tipo, T, Tstella, I }), O0 = pO2 > 0 ? ossigenoSciolto(pO2, T) : 0, Sb = 0.05; // mol/m³: il solfuro sotto il tappeto, come la prova di vita.js [L]
  const pr = profilo({ tipo, X, rho: centro(RHO_TAPPETO), T, Tstella, I, O0, Sb, Kpar: centro(K_PAR_TAPPETO) });
  // (nel suolo il tappeto sta nei pori, fra i granelli: la densità di carbonio dello strato è quella del tappeto per la
  // porosità; prima lo si contava come un tappeto senza granelli, e dove i pori sono stretti — l'argilla nei vuoti dei
  // grossi, φ 0,09 — le cellule occupavano più volume dei pori)
  const spessore = X / (centro(RHO_TAPPETO) * Math.max(1e-3, padre.suolo.phi)), umido = frazioneBagnata({ pioggia: padre.pioggia ?? 0, theta, T, I, pres, acqua: spessore * padre.suolo.phi });
  const NPP = Math.max(0, pr.flussoSu + pr.flussoSolfuro) * (1 - (padre.gelo ?? 0)) * umido; // C-mol m⁻² s⁻¹
  const euc = ((rami[`${pianeta}/vita/eucarioti`] ?? 0) | 0) === 1 && pO2 > 0.01; // gli eucarioti respirano ossigeno [R: Mills et al. 2014, ≥ 0,1–1% PAL]
  if (euc && pO2 > 0.01 && ((rami[`${pianeta}/vita/piante`] ?? 0) | 0) === 1) {
    const np = nppPiante({ T, pioggia: padre.pioggia ?? 0, I }), fv = formaVegetazione({ T, pioggia: padre.pioggia ?? 0 });
    const Lp = { T, pH: fv.pH, ingressoC: np.gC, frazioneRadici: fv.frazioneRadici, lignocellulosa: fv.lignocellulosa, CNlettiera: fv.CNlettiera, densitaApparente: padre.suolo.rhoSolido / 1000 * (1 - padre.suolo.phi), porosita: padre.suolo.phi, acqua: padre.suolo.phi * theta,
      aria: { O2: pO2, CO2: padre.pCO2, CH4: 1.9e-6, N2: (aria.N2 ?? 0.78) * pres / 1e5 } }; // radici, lignina e C:N della lettiera: quelli della forma
    return { vegetazione: fv, mb: microbioma(Lp), radice: true, aggregati: true, crosta: false, piante: true, NPP: np.gC / 12.011 / ANNO_S, limite: np.limite, I, tipo: 'piante', eucarioti: true, pO2 };
  }
  const L = { T, pH: 7, ingressoC: NPP * 12.011 * ANNO_S, frazioneRadici: 0, lignocellulosa: 0, CNlettiera: 8, // C:N della biomassa microbica [R: Cleveland e Liptzin 2007]
    densitaApparente: padre.suolo.rhoSolido / 1000 * (1 - padre.suolo.phi), porosita: padre.suolo.phi, acqua: padre.suolo.phi * theta,
    aria: { O2: pO2, CO2: padre.pCO2, CH4: 1.9e-6, N2: (aria.N2 ?? 0.78) * pres / 1e5 }, predazione: euc ? SUOLO_PRATO.predazione : { protisti: 0, nematodi: 0 },
    metanoAssorbito: pO2 > 1e-6 ? SUOLO_PRATO.metanoAssorbito : 0, // senza ossigeno niente metanotrofi aerobi
    crosta: { tipo, Tstella, I, spessore } }; // lo spessore del tappeto: biomassa / densità di carbonio [R: croste 1–10 mm, tappeti fino a cm]
  return { mb: microbioma(L), radice: false, aggregati: euc, crosta: true, NPP, I, tipo, eucarioti: euc, umido, pO2 };
}

// LA VITA NELLE FINESTRE DEL SUOLO (suolo.js finestraSuolo): il microbioma di questo punto del pianeta coi rami aperti fino al
// gradino scelto nella pagina (vita_mare.js). Colori illustrativi delle gilde, gli stessi di strumenti/suolo3d.mjs.
const COLORI_GILDE = [[61, 255, 139], [255, 210, 61], [255, 154, 42], [42, 215, 255], [255, 61, 154], [166, 77, 255], [255, 90, 61], [90, 125, 255], [255, 61, 240]];
function vitaDellaFinestra(S, lon, lat, tessera) {
  const g = gradinoVita(); if (g < 1) return null;
  const C = contestoDelPianeta(S, lon, lat, { tessera, pianeta: S.k, rami: ramiDel(S.k, g) }), V = C?.vita, mb = V?.mb; if (!mb) return null;
  const tot = mb.gilde.reduce((a, x) => a + x.perGrammo, 0) * (mb.rizosfera?.rapporto ?? 1); if (!(tot > 0)) return null;
  const gilde = mb.gilde.map((x, i) => ({ nome: GILDE[i].nome, quota: x.perGrammo / (tot / (mb.rizosfera?.rapporto ?? 1)), colore: COLORI_GILDE[i] })).filter((x) => x.quota > 0);
  const prima = [...gilde].sort((a, b) => b.quota - a.quota).slice(0, 3).map((x) => `${x.nome} ${(x.quota * 100).toFixed(0)}%`).join(', ');
  return { perM3: tot * C.densita * 1e6, gilde, attivi: mb.dormienza?.attivi ?? 0.2,
    frase: `${(tot * C.densita).toExponential(1)} batteri per cm³ (microbioma.js${V.vegetazione ? `, sotto ${V.vegetazione.nome}` : V.crosta ? ', una crosta fototrofa' : ''}), soprattutto ${prima}; in microcolonie sui granelli, si vedono sotto i 2 µm per punto` };
}
vitaDellaFinestra.chiave = () => `vita ${gradinoVita()}`;
registraVitaSuolo(vitaDellaFinestra);

// IL MARE DI UN PUNTO DEL PIANETA (per la scena 3D a scala batterica, micro3d.js): l'acqua di mare.js lì (temperatura, risalita,
// ghiaccio, fondo) e la vita della rete (vita_mare.js) coi rami aperti fino al gradino: i batteri liberi, i virus, le alghe e i
// pellet come oggetti nel loro numero per mL. Lato 200 µm come contestoLuogo('mare').
const OGGETTO_VIVO = { cocco: { k: 11 }, cellula: { k: 2 }, diatomea: { k: 1, forma: 1 }, pellet: { k: 3 } };
export function contestoMareDelPianeta(stato, lon, lat, { P = null, pianeta = 'pianeta', gradino = gradinoVita(), fondoM = null } = {}) {
  const q = luogoMare(stato, lon, lat, { profondita: 0, acqua: true, fondoM }); if (q.asciutto) return null;
  const vv = vitaDelMare({ T: q.T, w: q.w ?? 0, ghiaccio: q.ghiaccio ?? 0, fondoM: q.fondoM, termoclino: stato.termoclino ?? 50, I: luceMedia(P, lat), pianeta, gradino, pO2aria: ((stato.aria?.O2 ?? 0) * (stato.pressioneAria ?? 1e5)) / 1e5 });
  const acqua = { stato: q.ghiaccio > 0.9 ? 'ghiaccio' : 'liquida', rCap: Infinity, theta: 1 }, m = vv?.rete.microbioma ?? null;
  const M = m ? { luogo: { frazioneRadici: 0 }, gilde: m.gilde.map((g) => ({ ...g, perGrammo: g.perUnita })), dormienza: { attivi: 0.3 }, eucarioti: { funghi: { X: 0, ifeMetriPerGrammo: 0 }, protisti: [], protistiPerGrammo: 0, nematodi: { perGrammo: 0 } }, virus: { perGrammo: m.virus }, specieLuogo: 'mare', luogoNome: 'mare' } : null;
  // (i batteri no: sono le cellule del microbioma, disegnate una per una)
  const oggetti = (vv?.classi ?? []).filter((c) => OGGETTO_VIVO[c.forma] && c.dMax <= 3e-4 && c.nome !== 'batteri').map((c) => ({ ...OGGETTO_VIVO[c.forma], perGrammo: c.perM3 / 1e6, d: [c.dMin, c.dMax], dove: 'acqua', nome: c.nome }));
  // e ciò che non è vivo: i granelli, i colloidi, gli aggregati, i cristalli e le bolle che mare.js mette sospesi in quell'acqua
  let camp = null; try { camp = campioneAcqua(stato, { lon, lat, profondita: 0, latoM: 2e-4, acqua: true, fondoM: q.fondoM ?? fondoM }); } catch { camp = null; }
  if (camp && !camp.asciutto) oggetti.push(...particelleSospese(camp));
  return { indirizzo: `${pianeta}/mare ${lon.toFixed(4)},${lat.toFixed(4)}/campione`, nome: 'acqua di mare', tipo: 'mare', T: q.T, porosita: 1, densita: 1, argilla: { quota: 0, nome: '—', colore: '#ffffff' }, classi: [], minerali: [], acqua,
    aria: { nome: 'acqua di mare', pressione: 1e5 }, vita: { mb: M, radice: false, aggregati: false, liberi: 1 }, lato: 600e-6, scatola: [2000, 2000, 2000], riferimento: P?.raggioM ? riferimentoDelPianeta(pianeta, lon, lat, P.raggioM, 'mare') : null, oggetti, // (un cubo di 600 µm: un batterio ogni ~70 µm, e guardando di sbieco attraverso l'acqua se ne vedono centinaia, come al microscopio [L]) virus: m ? { perGrammo: m.virus, coda: 0.3 } : null,
    descrizione: vv ? `L'acqua di mare in questo punto (${(q.T - 273.15).toFixed(0)} °C, produzione ${vv.NPP.toFixed(0)} g C m⁻² l'anno; ${m.cellule.toExponential(1)} batteri e ${m.virus.toExponential(1)} virus per mL)` : `L'acqua di mare in questo punto (${(q.T - 273.15).toFixed(0)} °C): nessuna vita, i rami sono chiusi` };
}

// LE PARTICELLE NON VIVE di un campione d'acqua (mare.js, campioneAcqua: le classi con il loro numero per m³) come oggetti della
// scena 3D: granelli e cristalli (k 14), colloidi e aggregati (k 15), bolle (k 10). Anche i colloidi di 30 nm, che sono decine
// di milioni per mL: sono il pulviscolo che si vede nell'acqua al microscopio in campo scuro (al più 4000 per classe: micro3d.js)
const NOMI_SOSPESI = { argilla: 'argilla', limo: 'limo', sabbia: 'sabbia', polvere: 'polvere portata dal vento', aggregato: 'aggregati di polvere', colloide: 'colloidi', fiocco: "fiocchi d'argilla", bolla: 'bolle', ghiaccio: 'dischetti di ghiaccio (frazil)' };
export function particelleSospese(camp) {
  const out = [];
  for (const c of camp.classi ?? []) {
    const d = c.diametroM ?? c.d, n = c.perM3 ?? 0; if (!(d >= 2e-8) || !(n > 0) || d > 3e-4 || c.tipo === 'ione' || c.tipo === 'coppia') continue;
    const k = c.tipo === 'bolla' ? 10 : c.tipo === 'colloide' || c.materiale === 'aggregato' || c.tipo === 'fiocco' ? 15 : 14;
    out.push({ k, perGrammo: n / 1e6, d: [d * 0.7, d * 1.4], dove: 'acqua', nome: NOMI_SOSPESI[c.materiale] ?? c.materiale, solido: k !== 10 }); // σ della taglia [L: ±40%]
  }
  return out;
}

// IL PUNTO COME LO VEDE LA FINESTRA (mappa.js, rocciaDi): acqua (mare o lago), neve, piana di sale, sedimento bagnato, roccia
// dei continenti o basalto. Letto sulla superficie del pianeta alla grana della mappa (S.se): la scena 3D non resta mai senza
// un luogo.
export function tipoDelPunto(S, lon, lat) {
  const t = S.se, u = (((lon + 180) / 360) % 1 + 1) % 1, v = Math.max(0, Math.min(0.9999, (90 - lat) / 180));
  const i = Math.min(t.W - 1, Math.floor(u * t.W)), j = Math.min(t.H - 1, Math.floor(v * t.H)), c = j * t.W + i;
  const cl = S.cl, ck = Math.min(cl.H - 1, Math.floor(v * cl.H)) * cl.W + Math.min(cl.W - 1, Math.floor(u * cl.W)), T = cl.media[ck];
  const profondo = t.alt[c] < t.mare ? t.mare - t.alt[c] : t.lago && t.lago[c] > 0 ? t.lago[c] : 0;
  if (profondo > 0 && S.mare?.esiste) return { tipo: 'acqua', profondo, T };
  let sale = false; if (S.mare?.esiste) { try { sale = luogoMare(S.mare, lon, lat).tipo === 'piana di sale'; } catch { sale = false; } }
  const neve = cl.neve > 0 && cl.freddo[ck] > 0.6, mat = S.se.materiali || {}, continente = !!(t.cont && t.cont[c]);
  const bagnato = t.alt[c] < t.mare || (t.lago && t.lago[c] > 0) || (t.depositato && t.depositato[c] > 3);
  const minerali = sale ? [{ nome: 'salgemma', frazione: 0.85 }, { nome: 'gesso', frazione: 0.15 }] : (continente ? mat.continente?.length ? mat.continente : GRANITO : mat.basalto?.length ? mat.basalto : BASALTO);
  return { tipo: neve ? 'neve' : sale ? 'sale' : bagnato ? 'sedimento' : 'roccia', continente, T, minerali };
}

// UN CAMPIONE DI GRANELLI qualunque (neve, sale, roccia e detriti), nella forma che micro3d.js legge: classi di granelli coi loro
// minerali, la porosità, l'acqua dei pori, l'aria del pianeta, e gli oggetti sparsi (polvere: k 14).
// I GRANELLI DI UN MATERIALE SENZA TRATTO DI SUOLO (ghiaccio, neve, sale, sedimento, roccia): lo stesso booleano indirizzato
// (suolo.js booleano3D) nel riferimento metrico del pianeta, x = R·cos(lat₀)·lon, y = R·lat, con lat₀ la fascia di 0,01° del
// punto (dentro una fascia il riferimento è uno solo: le finestre vicine vedono gli stessi granelli)
// (il riferimento da solo: per le cellule del mare, che non hanno granelli)
function riferimentoDelPianeta(pianeta, lon, lat, R, nome) { const RADG = Math.PI / 180, latQ = Math.round(lat * 100) / 100; return { centro: [R * Math.cos(latQ * RADG) * lon * RADG, R * lat * RADG], chiave: `${pianeta}/${nome}/fascia ${latQ.toFixed(2)}` }; }
function granelliDelPianeta({ pianeta, lon, lat, R, nome, classi, phi }) {
  const RADG = Math.PI / 180, latQ = Math.round(lat * 100) / 100, x = R * Math.cos(latQ * RADG) * lon * RADG, y = R * lat * RADG, chiave = `${pianeta}/grani ${nome}/fascia ${latQ.toFixed(2)}`, caso = sorgente(chiave);
  const cls = classi.map((c) => ({ nome: c.nome, parte: c.quota, d50: c.d50, sl: c.sigma, minerali: c.minerali }));
  const f = ({ x0, y0, lato, profondita, dMin, dMax = Infinity }) => booleano3D(caso, { classi: cls, phi, centro: [x + x0 + lato / 2, y + y0 + lato / 2], lato, profondita, dVis: dMin, dMax })
    .map((g) => ({ ...g, c: [g.c[0] - x - x0, g.c[1] - y - y0, g.c[2]] }));
  f.centro = [x, y]; f.chiave = chiave; return f;
}
function contestoGrani({ indirizzo, nome, T, P, classi, minerali, porosita, rho, acqua, oggetti = [], lato, descrizione, vita = null, luogo = null }) { // (un cubo: i granelli interi, uno sull'altro)
  const pres = P?.clima?.pressione ?? 0, gas = P?.atmosfera?.gas ?? {};
  const aria = pres > 1 ? { nome: `aria del pianeta (${Object.entries(gas).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, x]) => `${k} ${(x * 100).toFixed(x > 0.01 ? 0 : 2)}%`).join(', ')}; ${(pres / 1e5).toFixed(2)} bar)`, pressione: pres } : { nome: 'vuoto', pressione: 0 };
  return { indirizzo, nome, tipo: 'suolo', T, porosita, densita: (rho * (1 - porosita)) / 1000, argilla: { quota: 0, nome: '—', colore: '#cfc6b4' }, classi,
    minerali: minerali.map((m) => ({ nome: m.nome, ...aspetto(m.nome, m.colore) })), acqua, aria, vita: vita ?? { mb: null }, lato, oggetti, descrizione,
    scatola: vita?.mb ? null : [2000, 2000, 2000], granelli: luogo && P?.raggioM ? granelliDelPianeta({ ...luogo, R: P.raggioM, nome, classi, phi: porosita }) : undefined };
}

/** Il contesto della scena 3D in un punto qualunque di un pianeta con una superficie: mai null. S = { k, P, se, cl, mare, seme }. */
export function contestoDelPunto(S, lon, lat, { pianeta = S.k, gradino = gradinoVita() } = {}) {
  const q = tipoDelPunto(S, lon, lat), P = S.P, ind = `${pianeta}/punto ${lon.toFixed(5)},${lat.toFixed(5)}/campione`, T = q.T;
  if (q.tipo === 'acqua') {
    const C = contestoMareDelPianeta(S.mare, lon, lat, { P, pianeta, gradino, fondoM: q.profondo });
    if (C && C.acqua.stato !== 'ghiaccio') return C;
    // IL GHIACCIO DI MARE: cristalli colonnari di qualche mm [R: Weeks e Ackley 1986] e la salamoia nei canali tra loro, il 5–20%
    // del volume [R: Cox e Weeks 1983]: qui il 10% [L]; la salamoia riempie i pori (liquida sotto lo zero per il sale)
    const Tg = Math.min(T, 271);
    return contestoGrani({ luogo: { pianeta, lon, lat }, indirizzo: ind, nome: 'ghiaccio di mare', T: Tg, P, porosita: 0.1, rho: 917, lato: 3e-3,
      classi: [{ nome: 'cristalli di ghiaccio', quota: 1, d50: 2e-3, sigma: 0.4, minerali: [["ghiaccio d'acqua", 1]] }], minerali: [{ nome: "ghiaccio d'acqua" }],
      acqua: { stato: 'liquida', rCap: Infinity, theta: 1 }, oggetti: C?.oggetti?.filter((o) => o.k === 14 || o.k === 15) ?? [],
      descrizione: `Il ghiaccio del mare (${(Tg - 273.15).toFixed(0)} °C): cristalli di ghiaccio e, fra loro, la salamoia che il gelo ha cacciato dal reticolo` });
  }
  if (q.tipo === 'neve') {
    // LA NEVE: grani di ghiaccio cresciuti un anno (grani.js, granoGhiaccio, dal cristallo di un mm), densità 300 kg/m³ (φ ≈ 0,67)
    // [R: neve assestata 200–400 kg/m³, Paterson 1994]; la polvere minerale 10 ppm in massa [L: fra la neve pulita, < 1 ppm, e quella
    // vicina alle terre asciutte, > 100], granelli di 1–5 µm dei minerali del luogo
    const D = Math.max(1e-4, Math.min(5e-3, granoGhiaccio(Math.max(1, T), 1, 1e-3).D)), phi = 1 - 300 / 917, mp = q.minerali.find((m) => !/ghiaccio/.test(m.nome)) ?? null; // (su un mondo di ghiaccio la polvere non c'è: la crosta è ghiaccio)
    const mGrano = 2650 * (Math.PI / 6) * (2.5e-6) ** 3, perGrammo = (10e-6 * 1e-3) / mGrano;
    return contestoGrani({ luogo: { pianeta, lon, lat }, indirizzo: ind, nome: 'neve', T: Math.min(T, 273), P, porosita: phi, rho: 917, lato: limita(3 * D, 2e-4, 3e-3),
      classi: [{ nome: 'grani di ghiaccio', quota: 1, d50: D, sigma: 0.35, minerali: [["ghiaccio d'acqua", 1]] }], minerali: [{ nome: "ghiaccio d'acqua" }],
      acqua: { stato: 'nessuna', rCap: null, theta: 0 }, oggetti: mp ? [{ k: 14, perGrammo, d: [1e-6, 5e-6], dove: 'superficie', nome: `polvere minerale (${mp.nome})`, solido: true }] : [],
      descrizione: `La neve (${Math.round(T - 273.15)} °C): grani di ghiaccio di ${(D * 1e3).toFixed(1)} mm saldati fra loro, aria nei pori, un po' di polvere` });
  }
  const C = contestoDelPianeta(S, lon, lat, { pianeta, rami: ramiDel(pianeta, gradino) });
  // (una vita che non regge, NaN o zero cellule, come su un pianeta a 200 °C, non si disegna: resta il suolo coi suoi granelli)
  if (C && C.tipo === 'suolo') { const mb = C.vita?.mb, n = mb?.gilde?.reduce((a, g) => a + (g.perGrammo ?? 0), 0);
    // (sopra 122 °C niente vita [R: il limite misurato, Takai et al. 2008]; le piante con radici a densità zero, NPP nulla senza pioggia, non ci sono)
    if (mb && (!(n > 0 && Number.isFinite(n)) || C.T > 395 || (C.vita.radice && !(mb.radici?.densitaLunghezza > 0)))) C.vita = { mb: null }; if (!C.vita?.mb) C.scatola = [2000, 2000, 2000]; return C; }
  // LA ROCCIA E I SUOI DETRITI: i cristalli della roccia (la grana di quella roccia, o 3 mm sui continenti e 0,3 mm nel basalto [L,
  // come le finestre]) e i frammenti che l'erosione ne stacca (40 µm, il 15% [L]); fra loro l'aria, o l'acqua se il punto è bagnato
  // (il sale e il sedimento sono quelli della finestra: cristalli cresciuti dalla salamoia; sabbia portata dall'acqua, 0,2 mm, e un
  // po' di limo [L, come rocce.js sedimento]; φ della sabbia 0,4 [R: sabbie naturali 0,35–0,45])
  const proprio = q.tipo === 'roccia' && C, mins = proprio ? C.minerali.map((m) => ({ nome: m.nome, frazione: m.quota ?? 1 })) : q.minerali.map((m) => ({ nome: m.nome, frazione: m.frazione, colore: m.colore }));
  const lista = mins.map((m) => [m.nome, m.frazione]), Tc = Math.round(T - 273.15);
  const tipi = {
    sale: { nome: 'crosta di sale', phi: 0.1, classi: [{ nome: 'cristalli di sale', quota: 1, d50: 5e-4, sigma: 0.4, minerali: lista }], frase: `Una crosta di sale (${Tc} °C): cristalli cresciuti dalla salamoia che evapora` },
    sedimento: { nome: 'sedimento', phi: 0.4, classi: [{ nome: 'sabbia', quota: 0.9, d50: 2e-4, sigma: 0.5, minerali: lista }, { nome: 'limo', quota: 0.1, d50: 3e-5, sigma: 0.3, minerali: lista }], frase: `Un sedimento (${Tc} °C): granelli portati e posati dall'acqua` },
    roccia: { nome: proprio ? C.nome : q.continente ? 'roccia dei continenti' : 'basalto', phi: 0.35,
      classi: [{ nome: 'cristalli', quota: 0.9, d50: proprio ? C.grano : q.continente ? 3e-3 : 3e-4, sigma: 0.4, minerali: lista }, { nome: 'detriti', quota: 0.1, d50: 1e-4, sigma: 0.5, minerali: lista }],
      frase: `${proprio ? C.descrizione : `Un campione di ${q.continente ? 'roccia dei continenti' : 'basalto'} (${Tc} °C)`}: i cristalli della roccia e i detriti che l'erosione ne stacca (il 10%, di 0,1 mm [L])` },
  }[q.tipo];
  const g = tipi.classi[0].d50, bagnato = q.tipo === 'sedimento' && T > 273.15;
  return contestoGrani({ luogo: { pianeta, lon, lat }, indirizzo: ind, nome: tipi.nome, T, P, porosita: tipi.phi, rho: 2650, lato: limita(g * 1.5, 2e-4, 3e-3), classi: tipi.classi, minerali: mins,
    acqua: bagnato ? { stato: 'liquida', rCap: Infinity, theta: 1 } : C?.acqua?.stato === 'ghiaccio' ? { stato: 'ghiaccio', rCap: null, theta: 1 } : { stato: 'nessuna', rCap: null, theta: 0 },
    vita: proprio ? C.vita : null, descrizione: tipi.frase });
}
