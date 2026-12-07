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
import { tagliaPossibile, densita } from './animali.js';
import { forma, velocitaAndatura } from './forma_animali.js';
import { binomiale } from './tessuti.js';
import { poisson } from './gillespie.js';

// ---------- PARAMETRI: tutti qui, con la loro natura. [V] letto; [R] da leggere; [LIBERO] scelta dichiarata, da sostituire
export const PARAMETRI = Object.freeze({
  massaMinima: { endotermo: 0.002, ectotermo: 0.0002 }, // kg: il più piccolo endotermo ~2 g (toporagno etrusco; limite termico, Pearson 1948 [R]); ectotermi [LIBERO]
  speciePerArea: { c: 0.6, z: 0.25 }, // S = c·A^z per gruppo (A in km²): z ≈ 0,25 (Arrhenius 1921; Rosenzweig 1995 [R]); c [LIBERO]
  kleiber: 3.39, // W·kg^−0,75: metabolismo basale dei mammiferi (Kleiber 1932: 70 kcal/d·kg^−0,75 [C])
  meeh: 0.1, // m²·kg^−2/3: superficie del corpo S = k·M^(2/3) (Meeh 1879, mammiferi ~0,09–0,11 [R])
  convezione: 10, // W/(m²·K): scambio per convezione e irraggiamento a riposo [R, ordine dei manuali]; il sole non è contato
  tCorpo: 310.15, // K, endotermi (37 °C)
  vita: { c: 11.6, b: 0.2 }, // anni: durata massima della vita ∝ M^0,2 (Lindstedt e Calder 1981 [R: coefficiente da leggere])
  adulto: 0.15, // frazione della vita per arrivare alla taglia adulta [LIBERO; da West, Brown ed Enquist 2001]
  scheletro: { c: 0.061, b: 1.09 }, // massa dello scheletro (kg) = 0,061·M^1,09 (Prange, Anderson e Rahn 1979 [R])
  muscolo: 0.45, // frazione di muscolo (Calder 1984 [R])
  altezzaAnca: 0.2, // m·kg^−1/3: h = c·M^(1/3) a similitudine geometrica [LIBERO; il coefficiente va letto in Alexander 1979]
  rapportoSessi: 0.5, // Fisher 1930 [R]
});
const GRUPPI = [['erbivoro', 'endotermo'], ['carnivoro', 'endotermo'], ['carnivoro', 'ectotermo']]; // quelli che animali.js copre

const uniforme = (indirizzo, nome) => serie(indirizzo, `vita/fauna/${nome}`)(0);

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
  if (!ramoAnimali(luogo, rami).esito) return [];
  const out = [], g = luogo.g ?? 9.81, P = PARAMETRI;
  for (const [dieta, termia] of GRUPPI) {
    const tp = tagliaPossibile(luogo, { dieta, termia }); if (!(tp.massa > 0)) continue;
    const Mmin = P.massaMinima[termia], Mmax = Math.max(tp.massa, Mmin), S = Math.max(1, Math.round(P.speciePerArea.c * Math.pow(luogo.areaTerra, P.speciePerArea.z)));
    for (let j = 0; j < S; j++) {
      const id = `${luogo.indirizzo}/fauna/${dieta} ${termia}/specie ${j}`;
      const M = j === 0 ? Mmax : Math.pow(10, Math.log10(Mmin) + uniforme(id, 'massa') * (Math.log10(Mmax) - Math.log10(Mmin)));
      out.push(specie(id, dieta, termia, M, luogo, g));
    }
  }
  return out;
}

/** Tutto ciò che di una specie viene dalle leggi, data la massa adulta. */
export function specie(id, dieta, termia, M, luogo, g = 9.81) {
  const P = PARAMETRI, f = forma(M, { g }), h = P.altezzaAnca * Math.cbrt(M), d = densita(M);
  // densità: Damuth vale per i consumatori primari; per i carnivori si divide per l'efficienza trofica ~10% (Pauly e Christensen 1995 [R])
  const dens = dieta === 'erbivoro' ? d.centrale : d.centrale * 0.1;
  return { id, dieta, termia, massa: M, densita: dens, forma: f, altezzaAnca: h, andature: velocitaAndatura(h, g), termica: termica(M, luogo.T ?? 298.15, termia), vita: P.vita.c * Math.pow(M, P.vita.b), composizione: composizione(M) };
}

/**
 * Bilancio termico a riposo all'ombra: produzione B = k·M^¾ contro dissipazione possibile h·S·(T_corpo − T_aria), S = k_M·M^⅔.
 * → { produzione (W), dissipazione (W), eccesso = B/dissipazione: > 1 vuol dire che serve altra superficie (orecchie, pelle
 *   nuda, acqua) o meno isolamento; < 1 che serve isolamento (pelo, grasso) }. Gli ectotermi seguono l'ambiente: null.
 */
export function termica(M, Taria, termia = 'endotermo') {
  if (termia !== 'endotermo') return null;
  const P = PARAMETRI, B = P.kleiber * Math.pow(M, 0.75), S = P.meeh * Math.pow(M, 2 / 3), dT = P.tCorpo - Taria, D = dT > 0 ? P.convezione * S * dT : 0;
  const eccesso = D > 0 ? B / D : Infinity;
  return { produzione: B, superficie: S, dissipazione: D, eccesso, serve: eccesso > 1 ? 'più superficie che disperde (orecchie, pelle nuda) o acqua' : 'isolamento (pelo, grasso)' };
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
  const sp = comunita(luogo, rami), lato0 = luogo.radice?.lato ?? Math.sqrt(luogo.areaTerra);
  let n = sp.map((s, j) => poisson(s.densita * lato0 * lato0, `${luogo.indirizzo}/fauna/radice`, String(j))), lato = lato0, o = [0, 0], nodo = `${luogo.indirizzo}/fauna/radice`;
  for (const q of via) {
    const figli = sp.map((_, j) => { const u = serie(nodo, `vita/fauna/ripartizione/${j}`), k = { v: 0 }, out = [0, 0, 0, 0]; let resto = n[j];
      for (let c = 0; c < 3; c++) { out[c] = binomiale(resto, 1 / (4 - c), u, k); resto -= out[c]; } out[3] = resto; return out; });
    n = figli.map((f) => f[q]); lato /= 2; o = [o[0] + (q & 1) * lato, o[1] + (q >> 1) * lato]; nodo = `${nodo}/${q}`;
  }
  return { nodo, lato, origine: o, conteggi: n, specie: sp };
}

/**
 * L'individuo k della specie j nella bolla `via`, all'istante t (anni da adesso; può essere negativo).
 * L'età: ogni posto k ha una fase uniforme nella vita della specie; l'individuo che lo occupa a t ha età (t + fase·vita) mod
 * vita (popolazione stazionaria a età uniforme fino alla vita massima: semplificazione dichiarata, la mortalità vera
 * decresce con l'età adulta), e generazione ⌊(t + fase·vita)/vita⌋ che entra nel suo indirizzo: stesso posto, nuovo individuo.
 * La crescita nella forma di West, Brown ed Enquist 2001 (Nature 413, 628 [R]): m/M = [1 − (1 − (m0/M)^¼)·e^(−età/τ)]^4,
 * con τ = t_a/4 e t_a = adulto·vita [LIBERO: τ va dalla loro a = B0/E_m, da leggere].
 */
export function individuo(luogo, via, j, k, { t = 0, rami = null, pop = null } = {}) {
  const p = pop ?? popolazione(luogo, via, rami), s = p.specie[j];
  if (!s || !(k >= 0 && k < p.conteggi[j])) return null;
  const posto = `${p.nodo}/specie ${j}/posto ${k}`, fase = uniforme(posto, 'fase'), vivi = t + fase * s.vita, gen = Math.floor(vivi / s.vita), eta = vivi - gen * s.vita;
  const id = `${posto}/generazione ${gen}`, M = s.massa, m0 = 0.05 * M, tau = (PARAMETRI.adulto * s.vita) / 4; // m0: nascita al 5% [LIBERO]
  const massa = M * Math.pow(1 - (1 - Math.pow(m0 / M, 0.25)) * Math.exp(-eta / tau), 4);
  const posizione = [p.origine[0] + uniforme(id, 'x') * p.lato, p.origine[1] + uniforme(id, 'y') * p.lato]; // km nella regione
  const sesso = uniforme(id, 'sesso') < PARAMETRI.rapportoSessi ? 'femmina' : 'maschio';
  const g = luogo.g ?? 9.81, f = forma(massa, { g }), h = PARAMETRI.altezzaAnca * Math.cbrt(massa);
  return { id, specie: s.id, generazione: gen, eta, massa, sesso, posizione, forma: f, altezzaAnca: h, andature: velocitaAndatura(h, g), termica: termica(massa, luogo.T ?? 298.15, s.termia), composizione: composizione(massa), seme: id };
}
