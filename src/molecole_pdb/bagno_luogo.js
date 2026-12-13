// bagno_luogo.js — IL LUOGO DAL LIVELLO PADRE: dalla chimica del modello alle fasi che bagno.js mette in scena.
//
// Non ci sono casi per contesto: ogni fonte del modello si traduce in fasi con la stessa forma
//   { nome, stato: 'gas'|'liquido'|'solido', volume (frazione), specie (frazioni molari) | minerale, densita? (kg/m³), n? (1/m³) }
// e il punto ne prende quelle che il padre ha lì:
//   · l'atmosfera del pianeta (chimica.js atmosfera → pianeta.atmosfera.gas, clima.T, clima.pressione): una fase gas;
//   · il campione d'acqua (mare.js campioneAcqua: acqua, ioni e gas sciolti per m³, densità del modello): una fase liquida,
//     che sotto il suo punto di congelamento (campione.congelaA) è ghiaccio, cioè un solido con la sua cella;
//   · i minerali della roccia (chimica.js minerali: frazioni in massa): a questa scala si è dentro UN grano, scelto con
//     serie(indirizzo) in proporzione al volume di ciascun minerale (massa / densità); la porosità del padre lascia un poro,
//     pieno d'acqua per la saturazione data e d'aria per il resto (le interfacce minerale/acqua e acqua/aria);
//   · un gas dato per densità numerica (il mezzo interstellare, vuoto_mezzo.js): una fase gas con n al posto di P.
import { serie } from '../camera/eredita.js';
import { cellaDi, VICINI } from './minerali_celle.js';

const IONE = { 'SO4(2-)': 'SO42-', 'CO3(2-)': 'CO32-', 'H+': 'H3O+', 'HPO4(2-)': 'HPO42-' };
// i soluti che la vita del luogo tiene nell'acqua dei pori (vita/microbioma.js luogo.pori, mol/L, coi loro riferimenti) aggiunti al
// campione della geochimica: ciò che la geochimica ha già (solfato, nitrato…) resta il suo. Lo zucchero è glucosio, l'acetato è lo ione
// (pKa 4,76: nei pori a pH > 6 è quasi tutto ione), Fe2 è Fe²⁺ libero, HS è HS⁻ (pKa₁ di H₂S 7,0: il resto è H₂S, non separato qui).
const SOLUTI_VITA = { glucosio: ['C6H12O6', 0], acetato: ['CH3COO-', 1], NO3: ['NO3-', 1], NH4: ['NH4+', 1], NO2: ['NO2-', 1], SO4: ['SO42-', 1], Fe2: ['Fe2+', 1], HS: ['HS-', 1], H2: ['H2', 0], CH4: ['CH4', 0] };
export function conSolutiDellaVita(camp, pori) {
  if (!camp || !pori) return camp; const NA = 6.02214076e23, ioni = { ...(camp.ioni || {}) }, gas = { ...(camp.gas || {}) }, ce = (k) => Object.keys(ioni).some((x) => (IONE[x] || x) === k) || k in gas;
  for (const [k, c] of Object.entries(pori)) { const v = SOLUTI_VITA[k]; if (!v || !(c > 0) || ce(v[0])) continue; (v[1] ? ioni : gas)[v[0]] = { perM3: c * 1000 * NA }; }
  return { ...camp, ioni, gas };
}
export function faseAtmosfera(gas, { volume = 1 } = {}) {
  const specie = {}; for (const [k, x] of Object.entries(gas || {})) if (x > 0) specie[k] = x;
  return { nome: 'gas', stato: 'gas', volume, specie };
}
export function faseAcqua(camp, { volume = 1 } = {}) {
  const n = { H2O: camp.acquaPerM3 }; for (const [k, v] of Object.entries(camp.ioni || {})) if (v.perM3 > 0) n[IONE[k] || k] = (n[IONE[k] || k] || 0) + v.perM3;
  for (const [k, v] of Object.entries(camp.gas || {})) if (v.perM3 > 0) n[k] = (n[k] || 0) + v.perM3;
  const tot = Object.values(n).reduce((a, b) => a + b, 0), specie = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v / tot]));
  if (camp.congelaA && camp.T < camp.congelaA) return { nome: 'ghiaccio', stato: 'solido', volume, minerale: "ghiaccio d'acqua" };
  return { nome: camp.salinita > 0.5 ? 'acqua salata' : 'acqua dolce', stato: 'liquido', volume, specie, densita: camp.densita };
}
// il grano: un minerale della lista, a caso in proporzione al volume (la densità dalla tabella delle celle; 3 g/cm³ se manca)
export function granoDi(lista, indirizzo) {
  const vol = lista.map((m) => m.frazione / (cellaDi(m.nome)?.densita || 3)), tot = vol.reduce((a, b) => a + b, 0), u = serie(indirizzo, 'bagno/grano')(0) * tot;
  let a = 0; for (let i = 0; i < lista.length; i++) { a += vol[i]; if (u < a) return lista[i]; } return lista[lista.length - 1];
}

// → luogo per bagno.js
// mezzo: ciò che la finestra di sopra mostra in quel punto ('aria', 'acqua', 'roccia', 'gas'); i dati del modello come sono
export function luogoDelModello({ indirizzo, lato, mezzo, pianeta = null, campione = null, minerali = null, porosita = 0, saturazione = 1, superficie = null, gas = null, coloreSopra = null, organico = null }) {
  const T0 = pianeta?.clima?.T ?? campione?.T ?? gas?.T, P0 = pianeta?.clima?.pressione ?? 1e5, aria = pianeta?.atmosfera?.gas;
  let fasi = [], T = T0, P = P0, dove = mezzo;
  if (mezzo === 'aria') fasi = [faseAtmosfera(aria)];
  else if (mezzo === 'gas') { fasi = [{ nome: gas.nome || 'gas', stato: 'gas', volume: 1, specie: gas.specie, n: gas.n }]; T = gas.T; }
  else if (mezzo === 'acqua') { T = campione.T; P = campione.pressione ?? P0; fasi = [faseAcqua(campione, { volume: superficie ? 1 - superficie : 1 })]; if (superficie) fasi.push(faseAtmosfera(aria, { volume: superficie })); }
  else if (mezzo === 'roccia') {
    const g = granoDi(minerali, indirizzo), vicino = !cellaDi(g.nome) && VICINI[g.nome] ? VICINI[g.nome] : null; dove = `roccia: un grano di ${g.nome}${vicino ? ` (il reticolo è quello del parente più vicino che ha una cella: ${vicino})` : ''}`;
    fasi = [{ nome: g.nome, stato: 'solido', volume: 1 - porosita, minerale: vicino ?? g.nome, xFe: g.xFe || 0, formula: g.formula, densita: g.densita }];
    if (porosita > 0) { if (saturazione > 0) fasi.push(campione ? faseAcqua(campione, { volume: porosita * saturazione }) : { nome: 'acqua dei pori', stato: 'liquido', volume: porosita * saturazione, specie: { H2O: 1 } });
      if (saturazione < 1) fasi.push(faseAtmosfera(aria, { volume: porosita * (1 - saturazione) })); }
    if (organico && porosita > 0) { fasi.push(organico); dove += `; sulle pareti dei pori la sostanza organica legata ai minerali (${Object.keys(organico.specie).length} molecole: zuccheri, peptidi, lignina, lipidi, carbone)`; } // (la sostanza organica sulle pareti dei pori: organica_suolo.js faseOrganica; il volume lo misura il bagno)
  } else throw new Error(`bagno_luogo: mezzo «${mezzo}» sconosciuto`);
  return { indirizzo, lato, T, P, fasi, dove, coloreSopra };
}
