// fonti.js — DA DOVE VENGONO LE MOLECOLE DELL'ATLANTE: una riga scritta dall'utente diventa una struttura 3D.
//
// FONTI (tutte con la memoria del deposito, camera/deposito.js: ciò che è già stato aperto si riapre anche senza rete):
//   · grafo (SMILES, anche quelli dell'universo) → costruttore.js (openchemlib, BSD-3): geometria di distanza + MMFF94s.
//     Il 3D si tiene per grafo canonico (idcode di openchemlib), nodo «molecola-3d».
//   · PubChem (NCBI, pubchem.ncbi.nlm.nih.gov, PUG REST; dati pubblici): per nome (inglese) o CID. Il conformero 3D di
//     PubChem se c'è (SDF record_type=3d), altrimenti l'SDF 2D e il costruttore. Nodo «pubchem».
//   · Protein Data Bank (RCSB, files.rcsb.org; wwPDB, CC0): le strutture per codice (nodo «pdb-rcsb») e i ligandi del
//     Chemical Component Dictionary con le coordinate ideali (ligands/download/<ID>_ideal.sdf; nodo «pdb-ccd»).
//   · Crystallography Open Database (www.crystallography.net/cod/<n>.cif; CC0): i cristalli, un pezzo di reticolo (cristallo.js).
//   · AlphaFold DB (EMBL-EBI e Google DeepMind, alphafold.ebi.ac.uk, CC-BY 4.0): la struttura prevista per un codice UniProt.
//   · ESMFold (Meta AI; il modello è MIT, github.com/facebookresearch/esm; il servizio pubblico api.esmatlas.com/foldSequence,
//     risultati dell'ESM Atlas CC-BY 4.0): la previsione per una sequenza nuova. Nodo «esmfold».
//   · un motore locale facoltativo (Boltz, MIT; ColabFold/OpenFold, Apache 2.0) all'indirizzo scritto nelle impostazioni:
//     gli si manda { sequence } e risponde un PDB o un mmCIF (vedi prove/molecole_tutte/LEGGIMI.md). Nodo «motore-locale».
//   · sequenze scritte a mano → sequenza.js (geometria dei residui, NON ripiegamento).
// Le strutture di AlphaFold, ESMFold e del motore locale sono PREVISTE DA UN MODELLO ADDESTRATO: non misure, non fisica.
import { leggiStruttura } from './pdb.js';
import { ricorda } from '../camera/deposito.js';
import { comeStruttura, chiaveDi, daMolfile, costruisci, dallUniverso } from './costruttore.js';
import { reticolo } from './cristallo.js';
import { proteina, dna } from './sequenza.js';

export const PREVISTA = 'prevista da un modello addestrato (non è una misura né un calcolo fisico)';
export const CHIAVE_MOTORE = 'stateyour.motoreLocale';
export const motoreLocale = () => { try { return localStorage.getItem(CHIAVE_MOTORE) || ''; } catch { return ''; } };

// che cosa ha scritto l'utente: { tipo, valore }
export function interpreta(testo) {
  const t = String(testo || '').trim(); if (!t) return { tipo: 'vuoto' };
  const m = /^([a-z]+):\s*(.+)$/is.exec(t);
  if (m && /^(pdb|ccd|cod|af|uniprot|cid|nome|smiles|seq|proteina|elica|estesa|dna|esm|esmfold|locale|universo)$/i.test(m[1])) {
    const k = m[1].toLowerCase(), v = m[2].trim();
    return { tipo: { af: 'alphafold', uniprot: 'alphafold', seq: 'proteina', elica: 'proteina', estesa: 'proteina', esmfold: 'esm' }[k] || k, valore: v, forma: k === 'estesa' ? 'estesa' : k === 'elica' ? 'elica' : undefined };
  }
  if (/^[0-9][A-Za-z0-9]{3}$/.test(t)) return { tipo: 'pdb', valore: t.toUpperCase() };
  if (/^[1-9]\d{6}$/.test(t)) return { tipo: 'cod', valore: t };
  if (/^([OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9]([A-Z][A-Z0-9]{2}[0-9]){1,2})$/.test(t)) return { tipo: 'alphafold', valore: t };
  if (/^\d+$/.test(t)) return { tipo: 'cid', valore: t };
  if (/[=#()[\]@+\-\d/\\.%]/.test(t) || /^(?:Cl|Br|[BCNOSPFI]|[cnops])+$/.test(t)) return { tipo: 'smiles', valore: t };
  return { tipo: 'nome', valore: t };
}

// il costruttore in un filo a parte (nella pagina) o qui (in node)
function nelFilo(tipo, testo) {
  if (typeof Worker === 'undefined' || typeof window === 'undefined') return (async () => { if (tipo === 'molfile') return daMolfile(testo); try { return await costruisci(testo); } catch (e) { if (tipo !== 'universo') throw e; return dallUniverso(testo); } })();
  return new Promise((ok, no) => { const w = new Worker(new URL('./costruttore.worker.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => { w.terminate(); if (e.data.errore) no(new Error(e.data.errore)); else ok(e.data); }; w.onerror = (e) => { w.terminate(); no(new Error(e.message || 'il filo del costruttore è caduto')); };
    w.postMessage({ tipo, testo }); });
}
// il 3D di un grafo, dalla memoria per grafo canonico
export async function grafo3D(testo, tipo = 'smiles') {
  let k; try { k = chiaveDi(testo); } catch (e) { if (tipo !== 'universo') throw new Error(`grafo non letto: ${e.message}`); k = `universo:${testo}`; }
  return ricorda('molecola-3d', k, () => nelFilo(tipo, testo));
}
const scarica = async (url, init) => { const r = await fetch(url, init); if (!r.ok) throw new Error(`${new URL(url).host} risponde ${r.status}`); return r.text(); };
const PUG = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound';

// → { s (struttura), fonte (testo), prevista (bool), tipo }
export async function carica(testo, { forma = 'elica' } = {}) {
  const q = interpreta(testo), v = q.valore;
  switch (q.tipo) {
    case 'vuoto': throw new Error('scrivi un nome, uno SMILES, un codice o una sequenza');
    case 'smiles': case 'universo': {
      const m = await grafo3D(v, q.tipo);
      return { tipo: q.tipo, s: comeStruttura(m, { titolo: q.tipo === 'universo' ? `${v} (dalla rete dell'universo)` : v }), fonte: `${m.metodo}; SMILES canonico ${m.smiles}` };
    }
    case 'nome': case 'cid': {
      const via = q.tipo === 'cid' ? `cid/${encodeURIComponent(v)}` : `name/${encodeURIComponent(v)}`;
      const r = await ricorda('pubchem', via, async () => { try { return { d3: true, sdf: await scarica(`${PUG}/${via}/SDF?record_type=3d`) }; } catch { return { d3: false, sdf: await scarica(`${PUG}/${via}/SDF`) }; } });
      const cid = /^(\d+)/.exec(r.sdf)?.[1] || '';
      const m = r.d3 ? await daMolfile(r.sdf) : await grafo3D(r.sdf.split('$$$$')[0], 'molfile').catch(() => null) || await daMolfile(r.sdf, { forza3D: true });
      return { tipo: 'pubchem', s: comeStruttura(m, { titolo: `${v}${cid ? ` (CID ${cid})` : ''}` }), fonte: `PubChem (NCBI, dati pubblici), CID ${cid}: ${r.d3 ? 'il conformero 3D di PubChem' : `l'SDF 2D, il 3D da ${m.metodo}`}` };
    }
    case 'pdb': {
      const codice = v.toUpperCase(); if (!/^[0-9][A-Z0-9]{3}$/.test(codice)) throw new Error('un codice PDB ha 4 caratteri e comincia con una cifra');
      const t = await ricorda('pdb-rcsb', codice, () => scarica(`https://files.rcsb.org/download/${codice}.cif`));
      return { tipo: 'pdb', s: leggiStruttura(t), fonte: `RCSB PDB ${codice} (wwPDB, CC0), doi:10.2210/pdb${codice}/pdb` };
    }
    case 'ccd': {
      const id = v.toUpperCase(); const t = await ricorda('pdb-ccd', id, () => scarica(`https://files.rcsb.org/ligands/download/${id}_ideal.sdf`));
      const m = await daMolfile(t); return { tipo: 'ccd', s: comeStruttura(m, { titolo: `${id} (Chemical Component Dictionary)` }), fonte: `PDB Chemical Component Dictionary ${id} (wwPDB, CC0): coordinate ideali` };
    }
    case 'cod': {
      const t = await ricorda('cod', v, () => scarica(`https://www.crystallography.net/cod/${encodeURIComponent(v)}.cif`));
      const s = reticolo(t, { celle: 2, codice: `COD ${v}` }), c = s.cella;
      return { tipo: 'cod', s, fonte: `Crystallography Open Database ${v} (CC0): cella ${c.a}×${c.b}×${c.c} Å, ${c.alfa}°/${c.beta}°/${c.gamma}°, ${c.operazioni} operazioni di simmetria, ${c.nellaCella} atomi per cella; ${c.celle}×${c.celle}×${c.celle} celle` };
    }
    case 'alphafold': {
      const acc = v.toUpperCase(); const t = await ricorda('alphafold', acc, async () => {
        const info = JSON.parse(await scarica(`https://alphafold.ebi.ac.uk/api/prediction/${encodeURIComponent(acc)}`))[0]; if (!info?.cifUrl) throw new Error('AlphaFold DB non ha questo codice');
        return scarica(info.cifUrl); });
      return { tipo: 'alphafold', prevista: true, s: leggiStruttura(t), fonte: `AlphaFold DB ${acc} (EMBL-EBI, CC-BY 4.0): ${PREVISTA}` };
    }
    case 'esm': {
      const seq = v.toUpperCase().replace(/[^A-Z]/g, ''); if (seq.length > 400) throw new Error('il servizio pubblico di ESMFold accetta fino a 400 residui');
      const t = await ricorda('esmfold', seq, () => scarica('https://api.esmatlas.com/foldSequence/v1/pdb/', { method: 'POST', body: seq }).catch((e) => { throw new Error(`ESMFold non è disponibile ora (${e.message}); il collegamento è pronto`); }));
      return { tipo: 'esm', prevista: true, s: leggiStruttura(t), fonte: `ESMFold (Meta AI, modello MIT; servizio pubblico api.esmatlas.com): ${PREVISTA}` };
    }
    case 'locale': {
      const url = motoreLocale(); if (!url) throw new Error('nessun motore locale: scrivi il suo indirizzo nelle impostazioni dell\'Atlante (per esempio http://localhost:8765/prevedi)');
      const seq = v.toUpperCase().replace(/[^A-Z]/g, '');
      const t = await ricorda('motore-locale', `${url}|${seq}`, () => scarica(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sequence: seq }) }));
      return { tipo: 'locale', prevista: true, s: leggiStruttura(t), fonte: `motore locale (${url}): ${PREVISTA}` };
    }
    case 'proteina': return { tipo: 'proteina', s: proteina(v, { forma: q.forma || forma }), fonte: `costruita dalla sequenza: geometria dei residui, NON il ripiegamento vero (quello lo calcolano modelli come AlphaFold o ESMFold: «esm:» + sequenza)` };
    case 'dna': return { tipo: 'dna', s: dna(v), fonte: 'costruita dalla sequenza: B-DNA di Arnott, basi di Olson et al. 2001, scheletro medio di 1BNA' };
    default: throw new Error(`non so che cosa sia «${testo}»`);
  }
}
