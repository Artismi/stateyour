// bagno_pieno.worker.js — un filo del mezzo pieno (bagno_pieno.js). Due mestieri, scelti da chi lo apre:
//   · GENERA: riceve una lista di celle (le più vicine prima; ogni lista nuova sostituisce la vecchia) e risponde cella per
//     cella con gli atomi finiti. Le celle sono deterministiche: due fili che fanno la stessa cella danno gli stessi bit.
//   · MUOVE: il moto termico delle celle vicine al punto guardato. Ogni corpo (molecola, ione) vibra attorno alla sua casa,
//     la posizione della cella: Langevin con una molla che tiene ⟨d²⟩ = σ² per asse (nei liquidi σ = 0,3 Å: la gabbia delle
//     vicine; nei gas 3 Å; nelle reti amorfe 0,12 Å) e la stessa cosa per l'orientamento (librazione di 0,35 rad nei
//     liquidi, rotazione libera nei gas); velocità di Maxwell–Boltzmann alla T del luogo (bagno_moto.js), attrito 1/(100 fs)
//     nei liquidi e 1/(500 fs) nei gas. Gli atomi dei solidi oscillano come oscillatori di Einstein (θ_E = 0,8·500 K,
//     bagno_moto.js). Lo spostamento disegnato è w·(stato − casa), con w = 1 entro 0,6 del raggio del moto e 0 al raggio,
//     liscio in mezzo: chi entra o esce dal moto non salta. Fuori dal raggio le celle restano ferme (il modo economico).
//     ORA il moto è in dinamica/moto_bagno.js (funzione pura del tempo τ, PROGETTO_DINAMICA.md): qui solo l'aggancio.
import { preparaMezzo, cella, tavolozzaOttica, descrivi, datiFourier } from './bagno_pieno.js';
import { serie } from '../camera/eredita.js';
import { ruota } from './bagno_moto.js';
import { creaMotoBagno } from '../dinamica/moto_bagno.js'; // (AGGANCIO della dinamica: il moto come funzione del tempo τ)
const moto = creaMotoBagno();

const KB = 1.380649e-23, UMA = 1.66053907e-27, HBAR = 1.054571817e-34;
let M = null, coda = [], gen = 0, inCorso = false, vicine = [], centro = [0, 0, 0], raggio = 30, passo = 0;
const stati = new Map();
self.onmessage = async ({ data }) => {
  if (data.tipo === 'luogo') { M = await preparaMezzo(data.luogo, data.opz || {}); stati.clear(); moto.luogo(M, data.parte); const tav = data.coloreSopra ? tavolozzaOttica(M, data.coloreSopra) : null; self.postMessage({ tipo: 'pronto', descr: descrivi(M), tavolozza: tav, fourier: datiFourier(M, tav) }); avanti(); return; }
  if (data.tipo === 'celle') { coda = data.lista.slice(); gen = data.gen; avanti(); return; }
  if (data.tipo === 'moto') { vicine = data.lista; centro = data.centro; raggio = data.raggio; moto.vicine(vicine, centro, raggio); return; }
  if (data.tipo === 'passo') { const r = moto.passo(data); self.postMessage({ tipo: 'moto', celle: r.celle, passo: r.passo }, r.trasferiti); return; } // (un passo per fotogramma disegnato: chi disegna non resta indietro)
};
function avanti() { if (inCorso || !M || !coda.length) return; inCorso = true; setTimeout(() => { inCorso = false; lavora(); avanti(); }, 0); }
function lavora() {
  const [i, j, k] = coda.shift(), t0 = performance.now(), c = cella(M, i, j, k);
  const pos = c.pos.slice(), r = c.visto.slice(), f = c.fase.slice(), co = c.corpo.slice(); // (il raggio disegnato: bagno_pieno.js raggioVisto)
  self.postMessage({ tipo: 'cella', gen, ch: c.ch, i, j, k, n: c.n, pos, el: c.el, raggio: r, fase: f, corpo: co, nomi: c.corpi.map((b) => b.nome), ms: performance.now() - t0 }, [pos.buffer, r.buffer, f.buffer, co.buffer]);
}
// il moto: in dinamica/moto_bagno.js (AGGANCIO della dinamica, ramo claude/dinamica-reversibile: funzione del tempo τ)
