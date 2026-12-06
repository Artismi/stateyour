// polimeri.js — POLIMERI, COPIA E SOGLIA D'ERRORE, e il ramo dell'abiogenesi. Dossier: research_notes/Vita/3_polimeri_copia.md.
//
// 1. LUNGHEZZE ALL'EQUILIBRIO (regime B; Flory 1936, J. Am. Chem. Soc. 58, 1877). Monomeri A–B che si condensano con
//    perdita d'acqua, reattività uguale per ogni estremità, niente anelli: legame ⇌ con K = e^(−ΔG°′/RT) (M⁻¹, stato di
//    riferimento 1 M; l'acqua entra con la sua attività a_w). Con p la frazione d'estremità legate:
//      K·c₀·(1 − p)² = a_w·p   →   p = [(2 + ρ) − √((2 + ρ)² − 4)]/2,  ρ = a_w/(K·c₀),
//      c_n = c₀·(1 − p)²·p^(n−1)   (la distribuzione «più probabile»),  catene ≥ L: c₀·(1 − p)·p^(L−1).
//    ΔG°′ misurati in acqua (Ross e Deamer 2016, Life 6, 28: peptide +9,2, fosfodiestere +13,8, glicosidico +15,9 kJ/mol),
//    gli stessi di molecole_pozzi.js (CONDENSAZIONE_MISURATA). a_w e c₀ vengono dal luogo e dal ciclo (ciclo.js). ΔG°′ è
//    preso costante in T (manca ΔH misurato per classe: dichiarato). RISULTATO: col fosfodiestere (K ≈ 4·10⁻³ M⁻¹ a 25 °C)
//    l'equilibrio non dà 20-meri nemmeno in una pozza a a_w = 0,05; li dà solo quasi all'anidro (a_w ~ 10⁻⁴). La via
//    ATTIVATA (monomeri attivati, lontano dall'equilibrio: Ferris et al. 1996) è il passo 3b.
// 2. SOGLIA D'ERRORE (regime A; Eigen 1971, Naturwissenschaften 58, 465): una sequenza maestra con vantaggio σ resiste
//    alle mutazioni se σ·q^L > 1, q = 1 − e la fedeltà per nucleotide: L_max = ln σ / (−ln(1 − e)). Senza conoscere σ si
//    dà il vantaggio minimo che serve a una lunghezza L: σ_min = (1 − e)^(−L).
//    ERRORE MISURATO della copia senza enzimi (banda, non un numero): 0,073–0,11 per base su stampi casuali con
//    imidazolo e attivazione all'isocianuro (Duzdevich et al. 2024, Nucleic Acids Res.), fino a 0,26 in altri sistemi
//    (rassegna ivi) [Va]. La banda e = [0,073, 0,26] è quella usata.
// 3. IL RAMO DELL'ABIOGENESI. La probabilità che una rete diventi un replicatore ereditario è IGNOTA e non si fissa: è
//    l'evento «vita/abiogenesi» del luogo, letto dai rami dell'indirizzo (lingua.js: #{evento: esito}, chiave
//    «<indirizzo>/vita/abiogenesi», come in eventi.js), con esito 0 (come nel mondo di partenza: nessuna vita) o 1, e
//    PESO IGNOTO (null). La fisica decide solo se il ramo si può aprire: servono, nel volume del luogo, almeno un
//    esemplare atteso di catena lunga quanto il più corto replicatore noto (Lmin = 20 nt: un RNA di 20 nt che si
//    riproduce legando due 10-meri, Mizuuchi et al. 2023, PMC10355099) [Va], e una fedeltà per cui σ_min sia finito
//    (sempre vero per e < 1: si riporta σ_min, la cui grandezza dice quanto il ramo è «difficile»).
import { N_A } from './gillespie.js';

export const R = 8.314462618; // J/(mol·K), esatto (SI 2019)
export const CONDENSAZIONE = { peptide: 9.2, fosfodiestere: 13.8, glicosidico: 15.9 }; // kJ/mol, Ross e Deamer 2016
export const ERRORE_COPIA = [0.073, 0.26]; // per base, Duzdevich et al. 2024 e rassegna ivi
export const L_REPLICATORE = 20; // nt, Mizuuchi et al. 2023

/** Equilibrio di condensazione: { p, K, lunghezzaMedia (numerale), c(n), catene(≥L) } in mol/L. */
export function condensazione({ c0, aw = 1, T = 298.15, dG = CONDENSAZIONE.fosfodiestere }) {
  // forma stabile (le due radici hanno prodotto 1; b² − 4 = ρ(4 + ρ) senza cancellazione): p e q = 1 − p senza sottrazioni
  const K = Math.exp((-dG * 1000) / (R * T)), rho = aw / (K * c0), d = Math.sqrt(rho * (4 + rho)), p = 2 / (2 + rho + d), q = (2 * rho) / (d + rho);
  return { p, q, K, lunghezzaMedia: 1 / q, c: (n) => c0 * q * q * Math.pow(p, n - 1), almeno: (L) => c0 * q * Math.pow(p, L - 1) };
}

/** Soglia d'errore: L_max(σ) e σ_min(L) per un errore per base e. */
export const lunghezzaMassima = (sigma, e) => Math.log(sigma) / -Math.log(1 - e);
export const vantaggioMinimo = (L, e) => Math.pow(1 - e, -L);

/**
 * Il ramo dell'abiogenesi nel luogo.
 * luogo: { indirizzo, V (L), c0 (mol/L di monomeri attivabili), aw, T, dG? }, rami: { chiave: esito } dell'indirizzo.
 * → { evento, esito (0|1), peso: null, possibile, catene (esemplari attesi ≥ Lmin), sigmaMin: [banda], perche }
 */
export function abiogenesi(luogo, rami = null) {
  const evento = `${luogo.indirizzo}/vita/abiogenesi`, esito = (rami?.[evento] ?? 0) | 0;
  const eq = condensazione(luogo), catene = eq.almeno(L_REPLICATORE) * N_A * luogo.V;
  const sigmaMin = ERRORE_COPIA.map((e) => vantaggioMinimo(L_REPLICATORE, e)), possibile = catene >= 1;
  const perche = possibile ? `${catene.toExponential(1)} catene di ≥ ${L_REPLICATORE} unità attese nel luogo; vantaggio minimo ${sigmaMin[0].toFixed(1)}–${sigmaMin[1].toExponential(1)}`
    : `catene di ≥ ${L_REPLICATORE} unità attese: ${catene.toExponential(1)} (< 1): il ramo non si può aprire`;
  return { evento, esito: possibile ? esito : 0, peso: null, possibile, catene, sigmaMin, lunghezzaMedia: eq.lunghezzaMedia, perche };
}
