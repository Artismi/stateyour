// vita_mare.js — LA VITA IN UN PUNTO DEL MARE DI UN PIANETA, per le finestre della navigazione (finestra.js): quante cellule,
// virus, alghe, protisti, copepodi, prede e creature per m³ in quel punto, e di che taglia. Le popolazioni vengono tutte
// dalla rete (rete.js) e dal mare del pianeta (mare.js luogo: temperatura, risalita, ghiaccio, fondo). La produzione viene da
// nppMare, e la luce dalla stella e dalla latitudine. Formule chiuse e nessun numero casuale: dove stanno le cellule lo
// decide la finestra, con le sue celle.
//
// I RAMI: la vita di un pianeta è un evento dell'indirizzo («…/vita/abiogenesi», «fotosintesi_ossigenica», «eucarioti»,
// «piante», «animali»: vita.js). Chi guarda sceglie fino a che gradino aprirli (GRADINI), e qui si legge solo il gradino.
import { reteDelMare, nppMare, RETE } from './rete.js';
import { ossigenoDelPianeta, NOMINALI, TMOL_PER_BAR } from './atmosfera.js';

export const GRADINI = ['nessuna vita', 'abiogenesi', 'fotosintesi ossigenica', 'eucarioti', 'piante', 'animali'];
const RAMI = ['abiogenesi', 'fotosintesi_ossigenica', 'eucarioti', 'piante', 'animali'];
export const ramiDel = (pi, g) => Object.fromEntries(RAMI.slice(0, g).map((r) => [`${pi}/vita/${r}`, 1]));
// il gradino scelto, uno per tutta la pagina (la camera lo cambia dal pannello); i worker lo ricevono nel messaggio [L: aperti tutti]
let gradinoScelto = 5;
export const gradinoVita = () => gradinoScelto;
export function scegliGradino(g) { gradinoScelto = Math.max(0, Math.min(5, g | 0)); }

const RAD = Math.PI / 180, kB = 8.617e-5;
/** La luce assorbita media dell'anno alla latitudine (W/m²): L★/(16π a²), con la distribuzione di North 1975 [R] e 1 − albedo. */
export const luceMedia = (P, lat) => (P?.Lw && P?.aM ? (P.Lw / (16 * Math.PI * P.aM ** 2)) * (1 - 0.482 * (1.5 * Math.sin(lat * RAD) ** 2 - 0.5)) * (1 - (P.clima?.albedo ?? 0.3)) : 200);
// il carbonio di una cellula di diametro d (m): 0,216·V^0,939 pg con V in µm³ [R: Menden-Deuer e Lessard 2000] → g C
const carbonio = (d) => 0.216 * Math.pow((Math.PI / 6) * (d * 1e6) ** 3, 0.939) * 1e-12;
// la crescita specifica d⁻¹ di un corpo di M g C (la stessa legge di rete.js)
const crescita = (M, T) => RETE.g0 * Math.pow(M / 1e-6, RETE.b) * Math.exp((RETE.E / kB) * (1 / RETE.T0 - 1 / T));
// le alghe crescono alla legge di Eppley (1972) [R]: μmax = 0,59·1,0633^(T − 0 °C) d⁻¹; nel mare a metà del massimo [L dentro Laws 2013]
const eppley = (T) => 0.5 * 0.59 * Math.pow(1.0633, Math.max(-2, T - 273.15));

/**
 * In un punto: luogo di mare.js (T, w, ghiaccio, fondoM), termoclino (m), I (W/m²), pianeta (indirizzo), gradino, pO2aria (bar: l'aria
 * del catalogo, per i gradini senza fotosintesi ossigenica).
 * → null (niente vita) o { gradino, NPP, limite, pO2, rete, classi: [{ nome, forma, colore, dMin, dMax, pendenza, perM3, perche }] }.
 * pendenza: il numero per intervallo di taglia va come d^pendenza fra dMin e dMax.
 */
export function vitaDelMare({ T = 288, w = 0, ghiaccio = 0, fondoM = 4000, termoclino = 50, I = 200, pianeta = 'pianeta', gradino = gradinoScelto, pO2aria = 0 }) {
  if (!(gradino >= 1) || !(T > 271)) return null;
  const pO2 = gradino >= 2 ? ossigenoDelPianeta(pianeta, NOMINALI, ramiDel(pianeta, gradino)).Ostar / TMOL_PER_BAR : pO2aria;
  const np = nppMare({ w, termoclino, T, I, ghiaccio: Math.min(1, ghiaccio || 0) }), NPP = np.NPP, strato = Math.max(10, Math.min(termoclino, 200));
  const euc = gradino >= 3 && pO2 > 0.01, ani = euc && gradino >= 5;
  const rete = reteDelMare({ T, pO2, eucarioti: euc, animali: ani, NPP: Math.max(NPP, 1e-6), strato, fondo: fondoM });
  const mb = rete.microbioma, classi = [];
  const metti = (nome, forma, colore, dMin, dMax, pendenza, perM3, perche) => { if (perM3 > 0) classi.push({ nome, forma, colore, dMin, dMax, pendenza, perM3, perche }); };
  metti('virus', 'virus', [225, 232, 255], 4e-8, 1e-7, -1, mb.virus * 1e6, `microbioma.js, il mare: ${mb.virusPerCellula.toFixed(0)} per cellula`);
  metti('batteri', 'cellula', [80, 230, 140], 3e-7, 1e-6, -1, mb.cellule * 1e6, `vivono del carbonio sciolto che il plancton lascia (${(rete.dalPlancton.quotaDOC * 100).toFixed(0)}% della produzione)`);
  // LE ALGHE: biomassa = produzione / crescita (Eppley); taglie di Sheldon (1972) [R]: uguale biomassa per decade, cioè numero ∝ d⁻⁴,
  // da 0,6 µm fino a 2 µm se ci sono solo procarioti, fino a 200 µm con gli eucarioti
  const Bphy = (NPP / strato / 365) / eppley(T); // g C/m³
  const dA = 0.6e-6, dB = euc ? 200e-6 : 2e-6, dec = Math.log10(dB / dA), perDecade = Bphy / dec;
  const alga = (nome, forma, colore, a, b, perche) => { const n = (perDecade * Math.log10(b / a)) / carbonio(Math.sqrt(a * b)); metti(nome, forma, colore, a, b, -4, n, perche); };
  const fot = gradino >= 2 ? 'cianobatteri (Synechococcus, Prochlorococcus)' : 'batteri porpora (fotosintesi senza ossigeno)';
  alga(fot, 'cocco', gradino >= 2 ? [60, 190, 170] : [190, 70, 140], dA, 2e-6, `NPP ${NPP.toFixed(0)} g C m⁻² l'anno (limitata da ${np.limite}), crescita ${eppley(T).toFixed(2)} al giorno`);
  if (euc) { alga('flagellati (Micromonas, coccolitofori)', 'cellula', [110, 200, 90], 2e-6, 20e-6, 'Sheldon: uguale biomassa per decade');
    alga('diatomee (Thalassiosira, Chaetoceros)', 'diatomea', [190, 150, 60], 20e-6, 200e-6, 'Sheldon: uguale biomassa per decade');
    // I PROTISTI che mangiano le alghe (ciliati): produzione = mangiato × efficienza di crescita, biomassa = produzione / crescita
    const dc = 40e-6, Pmz = (rete.dalPlancton.mangiataProtisti * NPP * RETE.crescitaMicro) / strato / 365, Bmz = Pmz / crescita(carbonio(dc), T);
    metti('ciliati e dinoflagellati eterotrofi', 'cellula', [240, 170, 210], 20e-6, 80e-6, -2, Bmz / carbonio(dc), `mangiano il ${(rete.dalPlancton.mangiataProtisti * 100).toFixed(0)}% della produzione`); }
  if (ani) { metti('copepodi', 'copepode', [230, 200, 150], 0.5e-3, 2e-3, -2, rete.copepodi.biomassa / RETE.Mcop, `rete.js: ${(rete.copepodi.biomassa * 1e3).toFixed(1)} mg C/m³, crescono ${rete.copepodi.crescita.toFixed(2)} al giorno`);
    metti('pellet fecali dei copepodi', 'pellet', [95, 75, 55], 50e-6, 200e-6, -1, rete.versoIlMare.pelletPerLitro * 1e3, 'affondano 100 m al giorno');
    const cr = rete.creatura, rP = Math.cbrt((3 * cr.massaPreda) / (12.011 * 0.05 * 1e6 * 4 * Math.PI)) * 2; // diametro della preda: massa / (carbonio per volume [R: 5% del peso fresco])
    metti('prede della creatura (larve e piccoli crostacei)', 'copepode', [240, 160, 110], rP * 0.7, rP * 1.4, -1, cr.prede / cr.massaPreda, `R* ${(cr.Rstar * 1e3).toFixed(2)} mg C/m³: ${cr.vive ? 'la creatura le tiene lì' : 'troppo poche per la creatura'}`);
    if (cr.vive) metti('la creatura (dossier 24)', 'creatura', [210, 90, 60], 5e-3, 7e-3, -1, cr.densita, `${cr.densita.toPrecision(2)} per m³: quante ne regge la crescita delle prede`); }
  return { gradino, NPP, limite: np.limite, pO2, eucarioti: euc, animali: ani, rete, classi };
}
