// fauna.js — LA FAUNA DI UN LUOGO, INDIRIZZABILE NELLO SPAZIOTEMPO (dossier 17, passo 3). Un animale non si ottiene facendo
// girare l'evoluzione: è una funzione pura del suo indirizzo (luogo, quadranti dello zoom, specie, numero), condizionata da
// leggi misurate. Collega: animali.js (taglia massima, Burness 2001; densità, Damuth 1981), forma_animali.js (postura,
// ossa e andature, Biewener 2005), tessuti.js (binomiale esatta per la ripartizione), gillespie.js (Poisson).
//
// STRUTTURA
//   comunita(luogo, rami)                 → le specie del luogo per gruppo trofico: massa adulta, densità, forma, termica
//   popolazione(luogo, via, rami)         → quanti individui di ogni specie nella bolla indicata da `via` (quadranti 0–3)
//   individuo(luogo, via, specie, k, rami)→ l'individuo k di quella specie in quella bolla: età, massa, sesso, posizione,
//                                            forma, andature, bilancio termico, composizione dei tessuti
// REGOLE DEL PROGETTO
//   · conservazione sullo zoom: i conteggi nascono UNA volta alla radice (Poisson di media densità × area) e scendono per
//     quadranti con binomiali esatte successive: la somma delle quattro sottobolle è ESATTAMENTE la bolla (figlio = padre
//     + correzione a media nulla); sotto, gli individui sono oggetti numerati;
//   · determinismo: ogni scelta da serie(indirizzo, 'vita/fauna/…');
//   · il tempo: l'età dell'individuo avanza con t (stesso individuo, più vecchio) finché non supera la sua vita; allora al
//     suo posto c'è il successore (k ha una «generazione» g = ⌊(t + fase)/vita⌋ nel suo indirizzo);
//   · ciò che è storia è un ramo: l'evento «<luogo>/vita/animali» (0 = nessun animale, come nel mondo di partenza; 1 = sì)
//     ha PESO IGNOTO. La fisica dice solo se è possibile (abiogenesi aperta, terre emerse, ossigeno: dichiarati).
import { serie } from '../camera/eredita.js';
import { logEsatto, cosGiro } from '../camera/eventi.js';
import { tagliaPossibile, densita } from './animali.js';
import { forma, velocitaAndatura } from './forma_animali.js';
import { binomiale } from './tessuti.js';
import { poisson } from './gillespie.js';
import { stirpi, mappaSviluppo } from './genoma.js';

// ---------- LEGGI (costanti di leggi misurate: [V] letta, [R] da rileggere) e ciò che resta da far emergere
// Ciò che prima era scelto ora EMERGE dal luogo:
//   · quante specie → dall'energia: NPP del luogo × frazione consumata × assimilazione, divisa per l'energia di una
//     specie, cioè densità di Damuth × metabolismo di campo di Nagy (equivalenza energetica: D·FMR ≈ costante in M);
//   · massa minima di un endotermo → dove la massima produzione di calore (scope × Kleiber) pareggia la perdita con la
//     conduttanza misurata di pelle e pelo (Herreid e Kessel 1967) alla temperatura del luogo;
//   · scambio di calore → dal vento e dalla taglia: convezione forzata su un cilindro (Churchill e Bernstein 1977) +
//     irraggiamento linearizzato 4εσT³.
export const LEGGI = Object.freeze({
  kleiber: 3.39, // W·kg^−0,75, metabolismo basale dei mammiferi (Kleiber 1932: 70 kcal/d·kg^−0,75 [C])
  nagy: { c: 8.9, b: 0.734 }, // W, kg: metabolismo di campo degli euteri, FMR = 4,82·M_g^0,734 kJ/d (Nagy 1987 [R]) in W e kg [C]
  conduttanza: 5.58e-3, // W·g^−1·K^−1·M_g^0,5: C = 1,0·M_g^−0,5 ml O₂ g⁻¹ h⁻¹ °C⁻¹ (Herreid e Kessel 1967 [R]), 20,1 J/ml O₂ [C]
  scope: 6, // produzione massima di calore sostenibile / basale (metabolismo di vetta, 5–7 [R]; banda)
  meeh: 0.1, // m²·kg^−2/3, superficie S = k·M^(2/3) (Meeh 1879 [R])
  tCorpo: 310.15, // K
  emissivita: 0.95, // pelle e pelo nell'infrarosso [R]
  energiaCarbonio: 39e3, // J per g di C vegetale: ~2,2 g secchi per g C × 17,5 kJ/g secco [R]
  consumoErbivori: 0.18, // frazione della NPP consumata dagli erbivori terrestri (Cebrian 1999, mediana [R]; banda 0,1–0,3)
  assimilazione: 0.5, // erbivori [R]
  efficienzaTrofica: 0.1, // Pauly e Christensen 1995 (10,13%, banda 2–24%) [R]
  vita: { c: 11.6, b: 0.2 }, // anni ∝ M^0,2 (Lindstedt e Calder 1981 [R]) — DA FAR EMERGERE: tempo metabolico ∝ M/B
  rapportoSessi: 0.5, // teorema di Fisher (1930) a pari costo dei figli: non un parametro
});
// ANCORA SCELTI (da far emergere, con la legge che dovrà darli):
//   · adulto (frazione della vita per crescere): da West, Brown ed Enquist 2001, τ = 4·M^¼/a con a = B₀/E_m (E_m costo
//     di costruzione dei tessuti) — da leggere;
//   · m0 (massa alla nascita, 5%): dall'allometria della massa neonatale (Robbins e Robbins 1979 [R]) — da leggere;
//   · altezza d'anca: dallo sviluppo (12–14) o dall'allometria delle ossa (Alexander 1979) — da leggere;
//   · scheletro e muscolo: dalla meccanica della forma (sforzo d'osso con fattore di sicurezza, Biewener) — da derivare;
//   · massa delle specie: dalla diffusione cladogenetica del log-massa sull'albero (Clauset e Erwin 2008 [R]), con il
//     muro della massa minima e il tetto di Burness — da scrivere su albero_vita.js.
export const SCELTI = Object.freeze({ adulto: 0.15, m0: 0.05, altezzaAnca: 0.2, scheletro: { c: 0.061, b: 1.09 }, muscolo: 0.45 });
const PARAMETRI = { ...LEGGI, ...SCELTI };

/** Massa minima (kg) di un endotermo alla temperatura dell'aria Ta: scope·basale = conduttanza·ΔT, per grammo. */
export function massaMinimaEndotermo(Ta) {
  const dT = LEGGI.tCorpo - Ta; if (!(dT > 0)) return 0;
  const k = (LEGGI.scope * LEGGI.kleiber * Math.pow(1000, 0.25)) / 1000; // W/g a 1 g (basale per grammo ∝ M_g^−¼)
  return Math.pow((LEGGI.conduttanza * dT) / k, 4) / 1000; // da s·k·M_g^−¼ = C·M_g^−½·ΔT
}
/** Energia di una specie di massa M per km² (W/km²): densità di Damuth × metabolismo di campo (Nagy). */
export const energiaSpecie = (M) => densita(M).centrale * LEGGI.nagy.c * Math.pow(M, LEGGI.nagy.b);
/** Coefficiente di scambio (W/m²/K) di un corpo di diametro d (m) nel vento v (m/s) nell'aria a T (K). */
export function scambio(d, v = 0, T = 298.15) {
  const k = 0.0263 * Math.pow(T / 300, 0.8), nu = 1.57e-5 * Math.pow(T / 300, 1.75), Pr = 0.71; // aria [R, tavole]
  const Re = (Math.max(v, 0.1) * d) / nu; // (0,1 m/s: la convezione naturale a riposo ne fa le veci, ordine [R])
  const Nu = 0.3 + (0.62 * Math.sqrt(Re) * Math.cbrt(Pr)) / Math.pow(1 + Math.pow(0.4 / Pr, 2 / 3), 0.25) * Math.pow(1 + Math.pow(Re / 282000, 5 / 8), 4 / 5); // Churchill e Bernstein 1977
  return (Nu * k) / d + 4 * LEGGI.emissivita * 5.670374419e-8 * T ** 3;
}

const GRUPPI = [['erbivoro', 'endotermo'], ['carnivoro', 'endotermo']]; // quelli che animali.js copre e di cui l'energia è scritta (ectotermi: da fare)

const uniforme = (indirizzo, nome, rami = null) => serie(indirizzo, `vita/fauna/${nome}`, rami)(0);

/** L'evento del ramo e se la fisica lo permette. luogo.possibile può dire perché no (abiogenesi chiusa, nessuna terra…). */
export function ramoAnimali(luogo, rami = null) {
  const evento = `${luogo.indirizzo}/vita/animali`, possibile = luogo.possibile !== false && luogo.areaTerra > 0;
  return { evento, possibile, esito: possibile ? (rami?.[evento] ?? 0) | 0 : 0, peso: null };
}

/**
 * Le specie del luogo. luogo: { indirizzo, areaTerra (km²), T (K, aria), g (m/s²), ambiente: 'terra' }.
 * → [{ id, gruppo, termia, massa (kg adulta), densita (individui/km²), forma, andature, termica, vita (anni), composizione }]
 * La specie 0 di ogni gruppo è la più grande possibile (Burness, linea centrale); le altre hanno log10(M) uniforme fra la
 * minima e la massima [LIBERO: le distribuzioni vere sono asimmetriche, Brown e Nicoletto 1991 [R]].
 */
export function comunita(luogo, rami = null) {
  if (!ramoAnimali(luogo, rami).esito || !(luogo.npp > 0)) return [];
  const out = [], g = luogo.g ?? 9.81, L = LEGGI;
  // energia per km² che arriva agli erbivori e ai carnivori (W/km²): NPP (gC m⁻² anno⁻¹) → W/km²
  const npp = (luogo.npp * L.energiaCarbonio * 1e6) / 3.15576e7, aErb = npp * L.consumoErbivori * L.assimilazione, aCarn = aErb * L.efficienzaTrofica;
  for (const [dieta, termia] of GRUPPI) {
    const tp = tagliaPossibile(luogo, { dieta, termia }); if (!(tp.massa > 0)) continue;
    // il pavimento termico si calcola nel momento più freddo del luogo (luogo.Tfreddo: notte, inverno — ingresso dal clima).
    // LIMITE: al caldo questa legge non dà pavimento (la massa minima tende a 0); serve un'altra legge (organi, cellule) — aperto
    const Mmin = massaMinimaEndotermo(luogo.Tfreddo ?? luogo.T ?? 298.15), Mmax = Math.max(tp.massa, Mmin);
    // quante specie: l'energia disponibile divisa per quella di una specie alla massa geometrica media (D·FMR ~ costante)
    const Mmed = Math.sqrt(Mmin * Mmax), Esp = energiaSpecie(Mmed) * (dieta === 'carnivoro' ? 0.1 : 1);
    const S = Math.max(1, Math.floor((dieta === 'erbivoro' ? aErb : aCarn) / Esp));
    // IL POOL CONTINENTALE E LA COMUNITÀ DEL LUOGO.
    // · Le specie del continente (luogo.continente, area luogo.areaTerra) sono stirpi sull'albero del gruppo con il modello
    //   misurato di Clauset ed Erwin (genoma.js); la selezione fisica (muro termico, tetto di Burness) le filtra.
    // · AREALE: vincolo triangolare di Brown e Maurer (1989, Science 243, 1145 [R]): la massa non fissa l'areale medio (pendenza
    //   ~0,1, R² 0,02: PMC3772909 [Va]) ma il MINIMO, che qui EMERGE: l'area che regge una popolazione minima vitale,
    //   A_min = MVP/D(M) (Damuth). MVP: mediana ~4169 individui (Traill et al. 2007 [R]). Fra A_min e il continente l'areale
    //   è uniforme in log [SCELTO, compatibile con lo spazio triangolare; da leggere].
    // · PRESENZA nel luogo: con probabilità f = areale/continente, estratta per indirizzo (la stessa specie è presente o no
    //   in un luogo in modo coerente fra le scale del luogo: dipende dall'areale e dal luogo, non dallo zoom).
    // · DIMENSIONE DEL POOL: tale che le specie attese nel luogo siano S, quelle che l'energia regge: N = S/⟨f⟩ (⟨f⟩ alla
    //   massa mediana del gruppo, stimata dal pool stesso in due passate). Si guardano 3·N stirpi candidate (calcolo).
    const MVP = 4169, cont = luogo.continente ?? luogo.indirizzo, base = `${cont}/fauna/${dieta} ${termia}`, Ac = luogo.areaTerra;
    const fMin = (M) => Math.min(1, MVP / ((dieta === 'erbivoro' ? densita(M).centrale : densita(M).centrale * LEGGI.efficienzaTrofica) * Ac));
    const fMedia = (M) => { const a = fMin(M); return a >= 1 ? 1 : (1 - a) / -Math.log(a); }; // media di f uniforme in log su [a, 1]
    let N = Math.ceil(S / fMedia(Math.sqrt(Mmin * Mmax))), st = stirpi({ indirizzo: base, pianeta: luogo.pianeta ?? cont, T: luogo.etaGruppo ?? 66, Mmin, Mmax, S0: 3 * N });
    const masse = st.vitali.map((j) => st.specie[j].massa).sort((x, y) => x - y);
    if (masse.length) { N = Math.ceil(S / fMedia(masse[masse.length >> 1])); st = stirpi({ indirizzo: base, pianeta: luogo.pianeta ?? cont, T: luogo.etaGruppo ?? 66, Mmin, Mmax, S0: 3 * N }); }
    for (const j of st.vitali.slice(0, N)) {
      const sj = st.specie[j], id = `${base}/specie ${j}`, a = fMin(sj.massa), f = Math.exp(Math.log(a) * (1 - uniforme(id, 'areale', rami)));
      if (uniforme(`${luogo.indirizzo}/${id}`, 'presenza', rami) >= f) continue;
      const sp = specie(id, dieta, termia, sj.massa, luogo, g); sp.genoma = sj.genoma; sp.profondita = sj.H; sp.areale = f * Ac; out.push(sp);
    }
  }
  return out;
}

/** Tutto ciò che di una specie viene dalle leggi, data la massa adulta. */
export function specie(id, dieta, termia, M, luogo, g = 9.81) {
  const P = PARAMETRI, f = forma(M, { g }), h = SCELTI.altezzaAnca * Math.cbrt(M), d = densita(M);
  // densità: Damuth vale per i consumatori primari; per i carnivori si divide per l'efficienza trofica ~10% (Pauly e Christensen 1995 [R])
  const dens = dieta === 'erbivoro' ? d.centrale : d.centrale * LEGGI.efficienzaTrofica;
  return { id, dieta, termia, massa: M, densita: dens, forma: f, altezzaAnca: h, andature: velocitaAndatura(h, g), termica: termica(M, luogo.T ?? 298.15, termia, luogo.vento ?? 0), vita: P.vita.c * Math.pow(M, P.vita.b), composizione: composizione(M) };
}

/**
 * Bilancio termico a riposo all'ombra: produzione B = k·M^¾ contro dissipazione possibile h·S·(T_corpo − T_aria), S = k_M·M^⅔.
 * → { produzione (W), dissipazione (W), eccesso = B/dissipazione: > 1 vuol dire che serve altra superficie (orecchie, pelle
 *   nuda, acqua) o meno isolamento; < 1 che serve isolamento (pelo, grasso) }. Gli ectotermi seguono l'ambiente: null.
 */
export function termica(M, Taria, termia = 'endotermo', vento = 0) {
  if (termia !== 'endotermo') return null;
  const S = LEGGI.meeh * Math.pow(M, 2 / 3), d = Math.cbrt(M / 1000), h = scambio(d, vento, Taria); // d: diametro di un corpo d'acqua di massa M [C]
  const B = LEGGI.kleiber * Math.pow(M, 0.75), dT = LEGGI.tCorpo - Taria, D = dT > 0 ? h * S * dT : 0, eccesso = D > 0 ? B / D : Infinity;
  return { produzione: B, superficie: S, scambio: h, dissipazione: D, eccesso, serve: eccesso > 1 ? 'più superficie che disperde (orecchie, pelle nuda) o acqua' : 'isolamento (pelo, grasso)' };
}

/** Composizione per lo sviluppo (tessuti.js): frazioni di massa di osso, muscolo e resto. */
export function composizione(M) {
  const P = PARAMETRI, osso = Math.min(0.5, (P.scheletro.c * Math.pow(M, P.scheletro.b)) / M);
  return { osso, muscolo: P.muscolo, resto: Math.max(0, 1 - osso - P.muscolo) };
}

/**
 * Quanti individui di ogni specie nella bolla. luogo.radice = { lato (km) } la regione intera; via = [q0, q1, …] i quadranti
 * dalla radice (0–3: SO, SE, NO, NE). → { lato, origine: [x, y] (km), conteggi: [n per specie], specie }
 * Alla radice: Poisson(densità × area). Ogni discesa: binomiali successive con p = 1/4, 1/3, 1/2 (aree uguali: l'habitat è
 * preso omogeneo, dichiarato), dalla serie del nodo. La somma dei quattro figli è il padre, esattamente.
 */
export function popolazione(luogo, via = [], rami = null) {
  const sp = comunita(luogo, rami), lato0 = luogo.radice?.lato ?? Math.sqrt(luogo.areaTerra), radice = `${luogo.indirizzo}/fauna/radice`;
  let n = sp.map((s, j) => poisson(s.densita * lato0 * lato0, radice, String(j))), inizio = sp.map(() => 0), lato = lato0, o = [0, 0], nodo = radice;
  for (const q of via) {
    const figli = sp.map((_, j) => ripartisci(nodo, j, n[j], rami));
    inizio = inizio.map((a, j) => a + figli[j].slice(0, q).reduce((x, y) => x + y, 0)); n = figli.map((f) => f[q]);
    lato /= 2; o = [o[0] + (q & 1) * lato, o[1] + (q >> 1) * lato]; nodo = `${nodo}/${q}`;
  }
  return { nodo, lato, origine: o, conteggi: n, inizio, specie: sp, radice, lato0 };
}
/** I quattro conteggi dei figli di un nodo per la specie j (binomiali esatte successive, aree uguali). */
function ripartisci(nodo, j, n, rami = null) {
  const u = serie(nodo, `vita/fauna/ripartizione/${j}`, rami), k = { v: 0 }, out = [0, 0, 0, 0]; let resto = n;
  for (let c = 0; c < 3; c++) { out[c] = binomiale(resto, 1 / (4 - c), u, k); resto -= out[c]; } out[3] = resto; return out;
}

// ---------- L'INDIVIDUO: lo stesso in tutte le sue versioni (zoom, tempo, universi alternativi)
// NELLO SPAZIO: l'identità è il numero K dell'individuo fra quelli della sua specie ALLA RADICE della regione (i figli di un
// nodo ricevono intervalli contigui di numeri, nell'ordine dei quadranti). La sua posizione si ottiene scendendo i quadranti
// che contengono K finché nel nodo resta lui solo: è la stessa a qualunque livello di zoom lo si guardi.
// NEL TEMPO: il «posto» K ha una fase nella vita della specie; a t c'è la generazione ⌊(t + fase·vita)/vita⌋. Il genoma della
// generazione n è un processo di Ornstein–Uhlenbeck sulle generazioni attorno al genoma della specie (variazione stazionaria
// della popolazione: ogni figlio è il padre più una correzione a media nulla, richiamata verso la media della specie), letto
// in O(log n) per bisezioni del PONTE di Ornstein–Uhlenbeck, esatto: ogni generazione si raggiunge saltandoci.
// NEGLI UNIVERSI ALTERNATIVI: ogni estrazione passa per i rami dell'indirizzo (eventi.js): un ramo cambia solo l'evento
// suo (il sesso di quell'individuo, un tratto del suo genoma in quella generazione…), tutto il resto resta identico.
export const VARIAZIONE = Object.freeze({
  scarto: 0.3, // scarto stazionario del genoma individuale (unità del genoma della specie) [SCELTO: da ereditabilità e varianza additiva, da leggere]
  richiamo: 0.01, // θ per generazione: richiamo verso la media della specie (deriva e selezione, ~1/N_e) [SCELTO]
});

/** Il posto dell'individuo K della specie j: nodo foglia, posizione (km), percorso dei quadranti. */
export function dove(luogo, j, K, rami = null, pop = null) {
  const p = pop ?? popolazione(luogo, [], rami), s = p.specie[j]; let n = p.conteggi[j], inizio = 0, lato = p.lato0, o = [0, 0], nodo = p.radice; const via = [];
  if (!(K >= 0 && K < n)) return null;
  for (let livello = 0; livello < 48 && n > 1; livello++) {
    const f = ripartisci(nodo, j, n, rami); let q = 0, a = inizio; while (K >= a + f[q]) { a += f[q]; q++; }
    inizio = a; n = f[q]; lato /= 2; o = [o[0] + (q & 1) * lato, o[1] + (q >> 1) * lato]; nodo = `${nodo}/${q}`; via.push(q);
  }
  const id = `${p.radice}/${s.id.split('/').slice(-2).join('/')}/individuo ${K}`;
  return { id, nodo, via, posizione: [o[0] + uniforme(id, 'x', rami) * lato, o[1] + uniforme(id, 'y', rami) * lato] };
}

const gauss = (u, i) => Math.sqrt(-2 * logEsatto(1 - u(2 * i))) * cosGiro(u(2 * i + 1)); // (solo operazioni esatte: stessi bit ovunque)
/** Genoma (scarto dalla specie) della generazione n del posto `id`: ponte di Ornstein–Uhlenbeck per bisezioni, esatto. */
export function scartoGenoma(id, n, G, rami = null, { scarto = VARIAZIONE.scarto, richiamo = VARIAZIONE.richiamo } = {}) {
  const A = -(2 ** 30), B = 2 ** 30, s2 = scarto * scarto, th = richiamo;
  const estremo = (x) => { const u = serie(`${id}/genoma`, `vita/fauna/estremo ${x}`, rami); return Float64Array.from({ length: G }, (_, i) => scarto * gauss(u, i)); };
  let a = A, b = B, Xa = estremo(A), Xb = estremo(B);
  while (b - a > 1) {
    const m = Math.floor((a + b) / 2), E = (d) => Math.exp(-th * d), D = 1 - E(2 * (b - a));
    const ca = (E(m - a) * (1 - E(2 * (b - m)))) / D, cb = (E(b - m) * (1 - E(2 * (m - a)))) / D, v = (s2 * (1 - E(2 * (m - a))) * (1 - E(2 * (b - m)))) / D;
    const u = serie(`${id}/genoma`, `vita/fauna/ponte ${a} ${b}`, rami), Xm = Float64Array.from({ length: G }, (_, i) => ca * Xa[i] + cb * Xb[i] + Math.sqrt(Math.max(0, v)) * gauss(u, i));
    if (n < m) { b = m; Xb = Xm; } else if (n > m) { a = m; Xa = Xm; } else return Xm;
  }
  return n === a ? Xa : Xb;
}

/**
 * L'individuo K (numero alla radice) della specie j, all'istante t (anni da adesso), nell'universo dei rami.
 * Accetta anche (via, k): il k-esimo nella bolla `via`, che è l'individuo K = inizio + k: lo stesso a ogni zoom.
 */
export function individuo(luogo, via, j, k, { t = 0, rami = null, pop = null } = {}) {
  const p = pop ?? popolazione(luogo, via, rami), s = p.specie[j];
  if (!s || !(k >= 0 && k < p.conteggi[j])) return null;
  const K = p.inizio[j] + k, w = dove(luogo, j, K, rami), posto = w.id;
  const fase = uniforme(posto, 'fase', rami), vivi = t + fase * s.vita, gen = Math.floor(vivi / s.vita), eta = vivi - gen * s.vita, id = `${posto}/generazione ${gen}`;
  // genoma dell'individuo = genoma della specie + scarto OU della sua generazione; la massa adulta ne è la lettura poligenica
  const G = s.genoma ? s.genoma.length : 8, dg = scartoGenoma(posto, gen, G, rami), wm = mappaSviluppo(luogo.pianeta ?? luogo.indirizzo, G);
  let lw = 0; for (let i = 0; i < G; i++) lw += wm[i] * dg[i];
  const genoma = s.genoma ? s.genoma.map((x, i) => x + dg[i]) : dg, M = s.massa * Math.pow(10, lw);
  const m0 = SCELTI.m0 * M, tau = (PARAMETRI.adulto * s.vita) / 4, massa = M * Math.pow(1 - (1 - Math.pow(m0 / M, 0.25)) * Math.exp(-eta / tau), 4);
  const sesso = uniforme(id, 'sesso', rami) < PARAMETRI.rapportoSessi ? 'femmina' : 'maschio';
  const g = luogo.g ?? 9.81, f = forma(massa, { g }), h = PARAMETRI.altezzaAnca * Math.cbrt(massa);
  return { id, posto, K, specie: s.id, generazione: gen, eta, genoma, massaAdulta: M, massa, sesso, posizione: w.posizione, via: w.via, forma: f, altezzaAnca: h, andature: velocitaAndatura(h, g), termica: termica(massa, luogo.T ?? 298.15, s.termia, luogo.vento ?? 0), composizione: composizione(massa), seme: id };
}
