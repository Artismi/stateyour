// molecole.js — LA CELLULA A SCALA MOLECOLARE (prototipo 22g, terza parte). Che cosa riempie una fibra muscolare tra
// le strutture del modello (istologia.js), e quanto: specie, masse, concentrazioni → raggi, frazioni di volume, diffusione.
// Le masse e le concentrazioni sono di letteratura, segnate [R] (da rileggere); le forme chiuse sono fisica.
// Il disegno (strumenti/molecole3d.mjs) dispone le molecole con serie con nome: qui solo i numeri e i conti.

/** Raggio minimo di una proteina globulare (nm) dalla massa (Da): sfera con densità 1,37 g/cm³ (volume parziale
 *  specifico 0,73 cm³/g). R = (3·M·v̄ / (4π·N_A))^(1/3) = 0,066·M^(1/3) nm (Erickson 2009, Biol. Proced. Online 11, 32) [R]. */
export const V_SPECIFICO = 0.73; // cm³/g [R]
export function raggioProteina(M) {
  const v = (M * V_SPECIFICO) / 6.02214076e23; // cm³
  return Math.cbrt((3 * v) / (4 * Math.PI)) * 1e7; // nm
}
/** Frazione di volume occupata da proteine a concentrazione c (g/L). */
export const frazioneVolume = (c) => (c * V_SPECIFICO) / 1000;
/** Diffusione di Stokes–Einstein (m²/s) di una sfera di raggio r (m) in un mezzo di viscosità η (Pa·s) a T (K). */
export const diffusione = (r, eta, T) => (1.380649e-23 * T) / (6 * Math.PI * eta * r);

// Proteine solubili del sarcoplasma. Nel muscolo scheletrico la gran parte delle proteine solubili sono gli enzimi
// della glicolisi (Scopes; Kraft et al.) [R]. Massa dell'oligomero (Da), numero di subunità, quota sul totale in massa
// delle proteine solubili [R: ordini di grandezza, da rileggere — LIBERO entro il fattore 2].
export const SARCOPLASMA = Object.freeze([
  { nome: 'mioglobina', M: 17e3, sub: 1, quota: 0.1, pdb: '1MBN', tinta: [0.85, 0.12, 0.16] },
  { nome: 'creatina chinasi', M: 86e3, sub: 2, quota: 0.15, pdb: '1I0E', tinta: [0.1, 0.62, 0.66] },
  { nome: 'gliceraldeide-3-fosfato deidrogenasi', M: 144e3, sub: 4, quota: 0.15, pdb: '1U8F', tinta: [0.25, 0.72, 0.25] },
  { nome: 'aldolasi', M: 157e3, sub: 4, quota: 0.1, pdb: '1ALD', tinta: [0.95, 0.55, 0.12] },
  { nome: 'enolasi', M: 94e3, sub: 2, quota: 0.08, pdb: '2PSN', tinta: [0.18, 0.42, 0.92] },
  { nome: 'piruvato chinasi', M: 232e3, sub: 4, quota: 0.1, pdb: '1PKN', tinta: [0.62, 0.28, 0.85] },
  { nome: 'lattato deidrogenasi', M: 140e3, sub: 4, quota: 0.07, pdb: '1I10', tinta: [0.92, 0.32, 0.6] },
  { nome: 'glicogeno fosforilasi', M: 194e3, sub: 2, quota: 0.05, pdb: '1GPB', tinta: [0.95, 0.82, 0.25] },
  { nome: 'parvalbumina', M: 12e3, sub: 1, quota: 0.05, pdb: '4CPV', tinta: [0.4, 0.85, 0.75] },
  { nome: 'altre', M: 50e3, sub: 1, quota: 0.15, tinta: [0.55, 0.55, 0.5] },
]);
// Matrice mitocondriale: complessi del ciclo di Krebs e della β-ossidazione, più densi [R].
export const MATRICE = Object.freeze([
  { nome: 'citrato sintasi', M: 98e3, sub: 2, quota: 0.25, pdb: '3ENJ', tinta: [0.78, 0.15, 0.55] },
  { nome: 'malato deidrogenasi', M: 70e3, sub: 2, quota: 0.25, pdb: '1MLD', tinta: [0.55, 0.2, 0.75] },
  { nome: 'aconitasi', M: 83e3, sub: 1, quota: 0.2, pdb: '7ACN', tinta: [0.95, 0.35, 0.55] },
  { nome: 'piruvato deidrogenasi (frammenti)', M: 250e3, sub: 4, quota: 0.3, tinta: [0.4, 0.22, 0.6] },
]);
export const CONCENTRAZIONE = Object.freeze({
  sarcoplasma: 200, // g/L di proteine solubili (citoplasma tipico 200–300 g/L, Ellis 2001) [R]
  matrice: 500, // g/L (fino a ≈500 g/L, Srere 1980) [R]
  viscositaCitosol: 3e-3, // Pa·s, ≈3× l'acqua per i soluti piccoli (Luby-Phelps 2000) [R]
});
// Strutture a scala nm (tutte [R]).
export const NANO = Object.freeze({
  d10: 37e-9, // distanza dei piani 1,0 del reticolo dei filamenti a riposo (raggi X, Millman 1998) → passo a = 2·d10/√3
  spessoRaggio: 6.5e-9, spessoCorona: 14.3e-9, spessoTeste: 3, spessoTorsione: 40, // miosina: fusto, corone ogni 14,3 nm, 3 teste ruotate di 40°
  actinaPasso: 2.75e-9, actinaRotazione: -166.15, actinaRaggio: 2.5e-9, actinaSub: 42e3, // elica genetica dell'actina F
  tropomiosinaRaggio: 1e-9,
  microtubuloRaggio: 12.5e-9, protofilamenti: 13, tubulina: 4e-9, // monomero ≈4 nm lungo l'asse
  doppioStrato: 4.5e-9, // spessore idrofobico + teste ≈ 4–5 nm
  caveola: 70e-9, // diametro 50–100 nm; molto numerose nel sarcolemma del muscolo
  glicogeno: 25e-9, // particella β 20–30 nm (Prats et al. 2018); 1–2% del peso umido
  cristaPasso: 40e-9, cristaLume: 15e-9, atpSintasi: 10e-9, // creste lamellari; testa F1 ≈10 nm
  reticoloRaggio: 30e-9, // tubuli longitudinali del reticolo sarcoplasmatico 30–60 nm
});
/** Riempimento a griglia: ogni cella di lato L (nm) ospita al più una molecola per ciascuna di `strati` griglie
 *  sfalsate. Probabilità per cella perché la frazione di volume media sia φ. Se supera 1, il disegno non riesce a
 *  raggiungere φ e lo dice (realizzata < attesa). */
export function riempimento(specie, c, L, strati = 2) {
  const tot = specie.reduce((s, x) => s + x.quota / x.M, 0); // numero relativo di molecole per unità di massa
  const specieN = specie.map((x) => ({ ...x, n: x.quota / x.M / tot, r: raggioProteina(x.M / x.sub), R: raggioProteina(x.M) }));
  const Vm = specieN.reduce((s, x) => s + x.n * (4 / 3) * Math.PI * x.R ** 3, 0);
  const phi = frazioneVolume(c), p = (phi * L ** 3) / (strati * Vm);
  return { specie: specieN, phi, p: Math.min(1, p), realizzata: Math.min(1, p) * strati * Vm / L ** 3, Vm };
}

// ── IL BATTERIO (procariote gram-negativo, del tipo di Escherichia coli) ──────────────────────────────────────────
// Citoplasma: le macromolecole arrivano a 300–400 g/L (Zimmerman e Trach 1991) [R]; a crescita veloce circa un terzo
// della massa secca è nei ribosomi (Bremer e Dennis 2008) [R]. Masse degli oligomeri [R]; volume specifico unico 0,73
// cm³/g anche per l'RNA del ribosoma (in realtà ≈0,55: il ribosoma è più compatto, scelta dichiarata).
export const CITOPLASMA_BATTERIO = Object.freeze([
  { nome: 'ribosoma 70S', M: 2.5e6, sub: 2, quota: 0.3, pdb: '4YBB' },
  { nome: 'fattore di allungamento EF-Tu', M: 43e3, sub: 1, quota: 0.06, pdb: '1EFC' },
  { nome: 'RNA polimerasi', M: 450e3, sub: 2, quota: 0.04, pdb: '4YG2' },
  { nome: 'GroEL (chaperonina)', M: 800e3, sub: 4, quota: 0.03, pdb: '1AON' },
  { nome: 'gliceraldeide-3-fosfato deidrogenasi', M: 144e3, sub: 4, quota: 0.04, pdb: '1DC4' },
  { nome: 'enolasi', M: 92e3, sub: 2, quota: 0.03, pdb: '1E9I' },
  { nome: 'altre', M: 50e3, sub: 1, quota: 0.5 },
]);
// Nucleoide: DNA più proteine che lo piegano (HU, Fis, H-NS) e polimerasi; i ribosomi ne restano fuori (Bakshi 2012) [R].
export const NUCLEOIDE_BATTERIO = Object.freeze([
  { nome: 'proteine del nucleoide (HU, Fis)', M: 20e3, sub: 2, quota: 0.4 },
  { nome: 'RNA polimerasi', M: 450e3, sub: 2, quota: 0.2, pdb: '4YG2' },
  { nome: 'altre', M: 50e3, sub: 1, quota: 0.4 },
]);
// Periplasma: proteine leganti dei trasportatori (≈40 kDa) e proteasi/chaperoni; gel denso, viscoso (Brass 1986) [R].
export const PERIPLASMA_BATTERIO = Object.freeze([
  { nome: 'proteine leganti (MalE, OppA)', M: 40e3, sub: 1, quota: 0.7, pdb: '1ANF' },
  { nome: 'DegP / Skp', M: 150e3, sub: 4, quota: 0.3 },
]);
export const BATTERIO = Object.freeze({
  citoplasma: 300, // g/L (Zimmerman e Trach 1991) [R]
  nucleoide: 150, // g/L di proteine nel nucleoide [LIBERO, metà del citoplasma]
  periplasma: 150, // g/L [R: ordine di grandezza]
  periplasmaSpessore: 21, // nm fra le due membrane (Matias et al. 2003, crio-EM) [R]
  peptidoglicano: 6, // nm di spessore, 1–3 strati (Gan, Chen e Jensen 2008) [R]
  dnaPersistenza: 50, // nm, lunghezza di persistenza della doppia elica (Hagerman 1988) [R]
  dnaRaggio: 1, // nm
  dnaMassaPerNm: 1925, // Da/nm: 650 Da per coppia di basi × 2,96 coppie per nm (0,338 nm/bp) [R]
  dnaNucleoide: 15, // g/L di DNA nel nucleoide (≈10–20 mg/mL) [R]
});

// ── IL NEURONE: LA SINAPSI ECCITATORIA (bottone presinaptico, fessura, spina con la densità postsinaptica) ────────
// Masse degli oligomeri e quote [R: ordini di grandezza da rileggere, LIBERO entro il fattore 2].
export const CITOSOL_PRE = Object.freeze([
  { nome: 'sinapsina', M: 148e3, sub: 2, quota: 0.1 }, { nome: 'tubulina (dimeri)', M: 100e3, sub: 2, quota: 0.15 },
  { nome: 'actina G', M: 42e3, sub: 1, quota: 0.1 }, { nome: 'calmodulina', M: 17e3, sub: 1, quota: 0.05 },
  { nome: 'NSF', M: 500e3, sub: 4, quota: 0.05 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.55 },
]);
export const CITOSOL_POST = Object.freeze([
  { nome: 'CaMKII', M: 650e3, sub: 4, quota: 0.1 }, { nome: 'actina G', M: 42e3, sub: 1, quota: 0.1 },
  { nome: 'tubulina (dimeri)', M: 100e3, sub: 2, quota: 0.1 }, { nome: 'calmodulina', M: 17e3, sub: 1, quota: 0.05 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.65 },
]);
// Densità postsinaptica: impalcatura fitta sotto la membrana, spessa 30–50 nm (Chen et al. 2005) [R]; CaMKII ne è una
// delle proteine più abbondanti (Cheng et al. 2006) [R].
export const PSD = Object.freeze([
  { nome: 'PSD-95', M: 190e3, sub: 2, quota: 0.25 }, { nome: 'CaMKII', M: 650e3, sub: 4, quota: 0.35 },
  { nome: 'SynGAP', M: 280e3, sub: 2, quota: 0.1 }, { nome: 'Shank / Homer', M: 400e3, sub: 2, quota: 0.15 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.15 },
]);
// Fessura: recettori del glutammato (tetrameri, la parte extracellulare alta ≈13 nm, Sobolevsky 2009) e coppie di adesione
// neurexina–neuroligina che attraversano la fessura [R]. forma: 'recettore' | 'asta'.
export const FESSURA = Object.freeze([
  { nome: 'recettore AMPA', M: 400e3, sub: 4, quota: 0.45, forma: 'recettore' },
  { nome: 'neurexina–neuroligina', M: 250e3, sub: 1, quota: 0.35, forma: 'asta' }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.2 },
]);
export const SINAPSI = Object.freeze({
  citosol: 200, psd: 400, fessura: 100, // g/L [R per il citosol; PSD e fessura LIBERO]
  fessuraLarga: 20, // nm (Zuber 2005, crio-EM) [R]
  psdSpessa: 40, // nm [R]
  vescicolaRaggio: 21, // nm, raggio esterno (diametro ≈42 nm, Takamori et al. 2006) [R]
  vescicoleFrazione: 0.25, // frazione del volume del bottone occupata dalle vescicole [R: 20–30%]
  zonaAttiva: 150, // nm, semilarghezza della zona attiva (diametro ≈300 nm) [R]
  aggancio: 12, // nm: una vescicola più vicina di così alla zona attiva si aggancia (SNARE) [LIBERO]
  actinaSpina: 17, // g/L di actina F nella spina (≈400 µM) [R]
  actinaMassaPerNm: 15.3e3, // Da/nm: 370 subunità per µm × 42 kDa [R]
  actinaPersistenza: 10000, // nm (Gittes 1993: 10–17 µm) [R]
  actinaRaggio: 3.5, // nm
  actinaLunghezza: [100, 400], // nm, filamenti corti e ramificati nella spina [R]
});

// ── IL FIBROBLASTO E LA MATRICE DEL CONNETTIVO ───────────────────────────────────────────────────────────────────
export const CITOSOL_FIBROBLASTO = Object.freeze([
  { nome: 'actina G', M: 42e3, sub: 1, quota: 0.15 }, { nome: 'tubulina (dimeri)', M: 100e3, sub: 2, quota: 0.1 },
  { nome: 'gliceraldeide-3-fosfato deidrogenasi', M: 144e3, sub: 4, quota: 0.05 }, { nome: 'vimentina (tetrameri)', M: 220e3, sub: 2, quota: 0.1 },
  { nome: 'altre', M: 50e3, sub: 1, quota: 0.6 },
]);
// Lume del reticolo endoplasmatico: chaperoni del collagene (HSP47, PDI, prolil idrossilasi) [R].
export const LUME_RE = Object.freeze([
  { nome: 'HSP47', M: 47e3, sub: 1, quota: 0.3 }, { nome: 'PDI', M: 57e3, sub: 1, quota: 0.3 },
  { nome: 'prolil 4-idrossilasi', M: 240e3, sub: 4, quota: 0.2 }, { nome: 'BiP', M: 78e3, sub: 1, quota: 0.2 },
]);
// Liquido interstiziale della matrice: proteine del plasma filtrate e proteoglicani piccoli [R: ordini di grandezza].
export const MATRICE_EXTRA = Object.freeze([
  { nome: 'albumina', M: 66e3, sub: 1, quota: 0.5 }, { nome: 'fibronectina (dimeri)', M: 450e3, sub: 2, quota: 0.2 },
  { nome: 'decorina', M: 90e3, sub: 1, quota: 0.2 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.1 },
]);
export const CONNETTIVO = Object.freeze({
  citosol: 200, lume: 100, matrice: 30, // g/L [R: citosol; lume e matrice LIBERO entro il fattore 2]
  collageneLunghezza: 300, // nm, la molecola di tropocollagene (Hodge e Petruska 1963) [R]
  collagenePeriodo: 67, // nm, periodo D delle fibrille (sfalsamento di un quarto) [R]
  fibrillaRaggio: [25, 50], // nm (diametri 50–100 nm nel derma) [R]
  fibrilleFrazione: 0.3, // frazione di volume delle fibrille nel connettivo lasso [R: 0,2–0,4]
  ialuronicoPersistenza: 6, // nm (4–8 nm, Cowman 2015) [R]
  ialuronicoMassaPerNm: 400, // Da/nm: disaccaride ≈400 Da per ≈1 nm [R]
  ialuronico: 1, // g/L nella matrice [R: ordine di grandezza]
  ialuronicoCatena: 2500, // nm per catena: ≈1 MDa (il derma ne ha da 0,1 a parecchi MDa) [R]
  reLume: 40, // nm, lume delle cisterne del reticolo ruvido [R: 30–60 nm]
  ribosomiSuRE: 1 / 900, // ribosomi per nm² sulla faccia citosolica [R: ≈1 ogni 30×30 nm]
});
/** Bande del collagene dall'assemblaggio sfalsato (Hodge–Petruska): molecole di lunghezza L sfalsate di D lasciano in
 *  ogni periodo una zona di sovrapposizione (L mod D)/D e una di vuoto 1 − (L mod D)/D. Forma chiusa: nessuna banda
 *  disegnata a mano. */
export const bandeCollagene = (L = CONNETTIVO.collageneLunghezza, D = CONNETTIVO.collagenePeriodo) => {
  const sovrapposizione = (L % D) / D; return { sovrapposizione, vuoto: 1 - sovrapposizione, molecolePerSezioneVuoto: Math.floor(L / D), molecolePerSezioneSovr: Math.floor(L / D) + 1 }; };

// ── L'OSTEOCITA NEL SUO CANALICOLO E LA MATRICE OSSEA ─────────────────────────────────────────────────────────────
export const OSSO = Object.freeze({
  dendriteRaggio: 60, // nm (processi di Ø 100–200 nm) [R]
  canalicoloRaggio: 130, // nm (Ø ≈ 260 nm; spazio pericellulare ≈ 70–80 nm, You et al. 2004) [R]
  fasciRaggio: 45, // nm, fascio d'actina nell'asse del processo [R: ordine di grandezza]
  fascioPasso: 12, // nm fra filamenti legati da fimbrina/fascina [R]
  fascioFrazione: 0.55, // frazione d'area del fascio occupata dai dischi d'ingombro [LIBERO]
  ancoraggiPasso: 30, // nm medi fra fibre d'ancoraggio (perlecano) [LIBERO: le stime vanno da 7 a 40 nm]
  fibrilleFrazione: 0.45, // frazione di volume delle fibrille nell'osso lamellare [R: 0,4–0,5]
  fibrillaRaggio: [35, 55], // nm [R: Ø 80–100 nm nell'osso]
  piastrina: [32, 25, 3], // nm: lunghezza (lungo la fibrilla, asse c), larghezza, spessore dell'idrossiapatite (Weiner e Traub 1992) [R]
  mineraleFuori: 0.18, // frazione dell'area di sezione coperta da lamelle di minerale fra le fibrille [R: ≈70% del minerale è extrafibrillare, Schwarcz 2014; il valore qui è un tetto, LIBERO]
  piastrinePerVuoto: 10, // piastrine attorno alla fibrilla in ogni zona di vuoto [LIBERO]
  pericellulare: 30, // g/L di proteine nel fluido pericellulare [R: ordine di grandezza]
  citosol: 200, // g/L
});
export const FLUIDO_PERICELLULARE = Object.freeze([
  { nome: 'albumina', M: 66e3, sub: 1, quota: 0.6 }, { nome: 'osteopontina', M: 44e3, sub: 1, quota: 0.2 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.2 },
]);
export const CITOSOL_OSTEOCITA = Object.freeze([
  { nome: 'actina G', M: 42e3, sub: 1, quota: 0.2 }, { nome: 'tubulina (dimeri)', M: 100e3, sub: 2, quota: 0.1 },
  { nome: 'fimbrina', M: 68e3, sub: 1, quota: 0.1 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.6 },
]);

// ── L'EPITELIO DELLA BOCCA: DUE CHERATINOCITI UNITI DA DESMOSOMI ─────────────────────────────────────────────────
export const PLACCA = Object.freeze([ // placca densa del desmosoma [R]
  { nome: 'desmoplachina', M: 660e3, sub: 2, quota: 0.45 }, { nome: 'placoglobina', M: 82e3, sub: 1, quota: 0.3 }, { nome: 'placofilina', M: 80e3, sub: 1, quota: 0.25 },
]);
export const CITOSOL_CHERATINOCITA = Object.freeze([
  { nome: 'actina G', M: 42e3, sub: 1, quota: 0.15 }, { nome: 'tubulina (dimeri)', M: 100e3, sub: 2, quota: 0.1 },
  { nome: 'gliceraldeide-3-fosfato deidrogenasi', M: 144e3, sub: 4, quota: 0.05 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.7 },
]);
export const EPITELIO = Object.freeze({
  citosol: 200, placca: 400, // g/L [R per il citosol; placca LIBERO, è la parte più densa al microscopio elettronico]
  fessuraDesmosoma: 30, // nm fra le membrane nel desmosoma (Al-Amoudi et al. 2007, crio-ET) [R]
  fessuraFuori: 50, // nm fuori dai desmosomi [R: ordine di grandezza, con interdigitazioni]
  desmosomaRaggio: 220, // nm (dischi di Ø 0,2–0,5 µm) [R]
  placcaSpessa: 20, // nm, placca densa esterna [R: 15–20 nm]
  caderinaSporgenza: 17, // nm da ciascuna membrana: 5 domini EC da ≈4,5 nm, piegati (Al-Amoudi 2007) [R]
  caderinePasso: 9, // nm medi fra caderine nella stessa membrana [LIBERO]
  cheratinaRaggio: 5, // nm (filamento intermedio Ø 10 nm) [R]
  cheratinaPersistenza: 500, // nm (0,3–1 µm per i filamenti intermedi) [R]
  cheratinaMassaPerNm: 18e3, // Da/nm [R: ≈ vimentina]
  cheratina: 15, // g/L [LIBERO: nei cheratinociti basali la cheratina arriva al 30% delle proteine; ridotta per leggibilità]
  cheratinaLunghezza: 1000, // nm per filamento [LIBERO]
});

// ── IL GLOBULO ROSSO ─────────────────────────────────────────────────────────────────────────────────────────────
// Emoglobina ≈330 g/L (MCHC 32–36 g/dL) [R]; sotto la membrana la rete di spettrina: tetrameri lunghi ≈200 nm a riposo
// (contorno), distanza fra i nodi ≈75 nm (Liu, Derick e Palek 1987), nodi = complessi giunzionali con un corto filamento
// d'actina (≈37 nm, 13 subunità) [R]; ancorata alla membrana dal complesso banda 3–anchirina [R].
export const ERITROCITA = Object.freeze([
  { nome: 'emoglobina', M: 64.5e3, sub: 4, quota: 0.97 }, { nome: 'anidrasi carbonica', M: 29e3, sub: 1, quota: 0.02 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.01 },
]);
export const GLOBULO_ROSSO = Object.freeze({
  emoglobina: 330, // g/L [R]
  nodiDistanza: 75, // nm fra complessi giunzionali vicini [R]
  spettrinaContorno: 200, // nm, lunghezza di contorno del tetramero (a riposo è raggomitolato: distanza fra i capi ≈75 nm) [R]
  spettrinaPersistenza: 15, // nm [R: 10–20 nm]
  actinaCorta: 37, // nm, filamento d'actina del nodo [R]
  banda3Passo: 25, // nm medi fra dimeri/tetrameri di banda 3 nella membrana [R: ≈1,2·10⁶ copie su 140 µm²]
  plasma: 70, // g/L di proteine nel plasma (fuori) [R]
});
export const PLASMA = Object.freeze([
  { nome: 'albumina', M: 66e3, sub: 1, quota: 0.6 }, { nome: 'immunoglobulina G', M: 150e3, sub: 4, quota: 0.2 },
  { nome: 'fibrinogeno', M: 340e3, sub: 2, quota: 0.05 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.15 },
]);

// ── LA CELLULA VEGETALE: PARETE E CLOROPLASTO ────────────────────────────────────────────────────────────────────
// Stroma: Rubisco ≈ metà delle proteine solubili della foglia, fino a ≈250 g/L nello stroma (Ellis 1979) [R].
export const STROMA = Object.freeze([
  { nome: 'Rubisco', M: 550e3, sub: 4, quota: 0.55 }, { nome: 'fosforibulochinasi', M: 88e3, sub: 2, quota: 0.1 },
  { nome: 'gliceraldeide-3-fosfato deidrogenasi', M: 144e3, sub: 4, quota: 0.1 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.25 },
]);
// Proteine dei tilacoidi e dove stanno: segregazione laterale (Andersson e Anderson 1980) [R]: PSII e LHCII nei grana
// impilati, PSI e ATP sintasi nelle lamelle dello stroma e ai margini (non entrano fra due membrane appressate:
// sporgono nello stroma). quota in numero di complessi [R: ordini di grandezza]. dove: 'grana' | 'stroma' | 'ovunque'.
// piede: raggio dell'impronta nel piano (nm, dall'area nelle strutture [R]); stromale: quanto sporge verso lo stroma (nm) [R:
// PSII ≈1, LHCII ≈0,5, b6f ≈1,5, PSI ≈4 (PsaC/D/E), ATP sintasi ≈12 (testa CF1)]. Nessuna regola di posto: dove stanno lo
// decide lo spazio fra due tilacoidi appressati (VEGETALE) confrontato con «stromale».
export const TILACOIDE = Object.freeze([
  { nome: 'fotosistema II (dimero)', M: 700e3, sub: 2, quota: 0.2, piede: 8, stromale: 1 }, { nome: 'LHCII (trimero)', M: 100e3, sub: 3, quota: 0.55, piede: 3.6, stromale: 0.5 },
  { nome: 'citocromo b6f', M: 220e3, sub: 2, quota: 0.1, piede: 5, stromale: 1.5 }, { nome: 'fotosistema I', M: 600e3, sub: 4, quota: 0.1, piede: 8, stromale: 4 },
  { nome: 'ATP sintasi del cloroplasto', M: 550e3, sub: 2, quota: 0.05, piede: 3.6, stromale: 12 },
  { nome: 'altre di membrana', M: 40e3, sub: 1, quota: 0.6, piede: 2.4, stromale: 1 }, // PsbS, trasportatori, proteasi… [LIBERO: centinaia di specie piccole, R]
]);
export const VEGETALE = Object.freeze({
  stroma: 250, citosol: 150, // g/L [R; citosol vegetale LIBERO]
  granaPasso: 16, // nm, ripetizione della pila (Kirchhoff 2011) [R]
  membrana: 4, tilacoideLume: 4.5, granaRaggio: 220, granaDischi: 10, // nm [R: lume 4–10 nm (4,5 al buio, Kirchhoff 2011), grana Ø 300–600 nm, 10–20 dischi]
  occupazioneMembrana: 0.58, // impronte a disco sul piano [LIBERO: l'area vera è ≈0,7 (Kirchhoff 2002) R, ma i dischi la sovrastimano e oltre ≈0,7 i dischi 2D congelano; a 0,62 il rilassamento non scioglie le sovrapposizioni contro gli orli ondulati]
  lamelleFrazione: 0.25, // membrana non impilata (lamelle dello stroma) sul totale [R: ≈20–25%, Albertsson 2001]
  microfibrillaRaggio: 1.6, // nm (Ø ≈3 nm, 18–24 catene di glucano) [R]
  microfibrillePasso: 20, // nm fra microfibrille in una lamella [R: 20–40 nm nella parete primaria]
  strati: 12, stratoPasso: 14, stratoRotazione: 30, // strati della parete e rotazione fra uno e il successivo (gradi) [LIBERO: pareti elicoidali, R]
  microtubuloRaggio: 12.5, microtubuliPasso: 60, // microtubuli corticali [R: 25 nm; distanza 50–100 nm]
});
// Citosol di una cellula del mesofillo [R: ordini di grandezza; niente filamenti intermedi nelle piante].
export const CITOSOL_VEGETALE = Object.freeze([
  { nome: 'actina G', M: 42e3, sub: 1, quota: 0.15 }, { nome: 'tubulina (dimeri)', M: 110e3, sub: 2, quota: 0.1 },
  { nome: 'gliceraldeide-3-fosfato deidrogenasi', M: 144e3, sub: 4, quota: 0.1 }, { nome: 'saccarosio sintasi', M: 360e3, sub: 4, quota: 0.1 },
  { nome: 'altre', M: 50e3, sub: 1, quota: 0.55 },
]);

// ── IL FEGATO: EPATOCITA, SPAZIO DI DISSE, SINUSOIDE ────────────────────────────────────────────────────────────
export const CITOSOL_EPATOCITA = Object.freeze([ // [R: ordini di grandezza]
  { nome: 'actina G', M: 42e3, sub: 1, quota: 0.1 }, { nome: 'tubulina (dimeri)', M: 110e3, sub: 2, quota: 0.06 },
  { nome: 'gliceraldeide-3-fosfato deidrogenasi', M: 144e3, sub: 4, quota: 0.1 }, { nome: 'glicogeno fosforilasi', M: 194e3, sub: 2, quota: 0.06 },
  { nome: 'arginasi', M: 105e3, sub: 3, quota: 0.06 }, { nome: 'altre', M: 50e3, sub: 1, quota: 0.62 },
]);
export const FEGATO = Object.freeze({
  citosol: 200, plasma: 70, // g/L [R; citosol LIBERO entro 150–300]
  fenestraRaggio: 50, porosita: 0.07, // fenestre dell'endotelio sinusoidale: Ø ≈100 nm, ≈6–8% dell'area (Wisse 1970; Braet e Wisse 2002) [R]
  endotelioSpessore: 60, // nm, la lamina a setaccio [R: 50–150]
  disse: 220, // nm fra endotelio e membrana dell'epatocita [R: 0,2–0,5 µm]
  microvilloRaggio: 45, microvilliPhi: 0.3, microvilloLunghezza: [150, 215], // [R: Ø ≈0,1 µm; densità e lunghezza LIBERO]
  glucosiBeta: 55000, // glucosi in una particella β (Meléndez-Hevia 1993) [R]; il raggio esce dalla crescita (glicogeno.js)
  betaPerAlfa: 12, // particelle β in una rosetta α [LIBERO: α 0,1–0,3 µm, R; con 24 l'aggregato balistico veniva Ø ≈330 nm]
  tubuloRE: 22, // raggio dei tubuli del reticolo liscio (nm) [R: Ø 30–60]
  P450Passo: 14, // nm medi fra citocromi P450 (e reduttasi) sul tubulo [LIBERO]
});
