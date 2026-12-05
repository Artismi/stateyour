// salto_finestre.mjs — LA PROVA DEL SALTO VISIVO AL CAMBIO DI FINESTRA (compito 2; criterio fissato prima nel dossier
// 2_finestre_senza_salti.md §0.1): per ogni fotogramma (6 passi = 60 fs) della configurazione MOSTRATA si misurano
// m1 = spostamento medio, m2 = spostamento massimo (Å), m3 = U per molecola, m4 = |ΔU| (kcal/mol); un raccordo passa se
// ogni suo fotogramma sta nell'inviluppo [min, max] di 10 volte tanti fotogrammi di dinamica libera (NVE) dello stesso
// sistema. Controllo di sensibilità: il salto di oggi (fine della finestra k → S_{k+1}) deve fallire.
// Sistema: la scatola d'equilibrio di acqua_mw.js (1000 molecole, 298,15 K, periodica); S_k e S_{k+1} con velocità da
// serie diverse, mescolate 500 passi. T_x provati: 1, 2, 4, 8, 16 ps (§0.3); si ferma al primo che passa.
// Lanciare: node strumenti/nodo.cjs strumenti/salto_finestre.mjs [Tx in ps, separati da virgole]
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, forze, scatolaMW, DT } from '../src/dinamica/mw_reversibile.js';
import { serie } from '../src/camera/eredita.js';
import { copiaStato, raccorda, kappaMassima, omegaDt } from '../src/dinamica/raccordo.js';
const T = 298.15, PF = 6, DOPO = 10, { pos, L } = scatolaMW(TEMPLATE_MW), N = pos.length / 3;
const TX = (process.argv[2] || '1,2,4,8,16').split(',').map(Number);
// argv[4]: «avido» (l'accoppiamento di prima), «fronte=F» (F in ps), «sincronia=c»: le strade del dossier §2.3
const ARG = process.argv[4] || '', OPZ = { ottimo: !ARG.includes('avido'), fronte: /fronte=([\d.]+)/.test(ARG) ? Math.round((Number(ARG.match(/fronte=([\d.]+)/)[1]) * 1000) / DT) : 0, sincronia: /sincronia=([\d.]+)/.test(ARG) ? Number(ARG.match(/sincronia=([\d.]+)/)[1]) : 0 };
const stato = (nome) => { const s = serie('salto finestre mW', nome); let q = 0; const S = creaStato(pos, L, T, () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++)))); for (let k = 0; k < 500; k++) avanti(S); return S; };
const A0 = stato('finestra k'), B0 = stato('finestra k+1');
const foto = (S) => { forze(S); return { x: Float64Array.from(S.X, (v) => v * S.u), U: S.E }; };
const misure = (fs) => { const m = []; for (let f = 1; f < fs.length; f++) { const a = fs[f - 1], b = fs[f]; let s = 0, mx = 0;
  for (let i = 0; i < N; i++) { let d2 = 0; for (let e = 0; e < 3; e++) { let d = b.x[3 * i + e] - a.x[3 * i + e]; d -= L * Math.round(d / L); d2 += d * d; } const d = Math.sqrt(d2); s += d; if (d > mx) mx = d; }
  m.push([s / N, mx, b.U, Math.abs(b.U - a.U)]); } return m; };
// la dinamica libera di riferimento (la più lunga che servirà), da A0
const Fmax = 10 * (Math.ceil((Math.max(...TX) * 1000) / DT / PF) + 1 + DOPO), lib = [foto(copiaStato(A0))]; { const S = copiaStato(A0); for (let f = 0; f < Fmax; f++) { for (let k = 0; k < PF; k++) avanti(S); lib.push(foto(S)); } }
const mLib = misure(lib), NOMI = ['m1 spostamento medio', 'm2 spostamento massimo', 'm3 U', 'm4 |ΔU|'];
const inviluppo = (F) => [0, 1, 2, 3].map((c) => { let lo = Infinity, hi = -Infinity; for (let f = 0; f < F; f++) { lo = Math.min(lo, mLib[f][c]); hi = Math.max(hi, mLib[f][c]); } return [lo, hi]; });
const giudica = (nome, m, env) => { let ok = true; const r = [0, 1, 2, 3].map((c) => { let lo = Infinity, hi = -Infinity, fuori = 0; for (const v of m) { lo = Math.min(lo, v[c]); hi = Math.max(hi, v[c]); if (v[c] < env[c][0] || v[c] > env[c][1]) fuori++; } if (fuori) ok = false;
  return `${NOMI[c]}: [${lo.toFixed(4)}, ${hi.toFixed(4)}] contro [${env[c][0].toFixed(4)}, ${env[c][1].toFixed(4)}]${fuori ? ` FUORI in ${fuori}` : ''}`; });
  console.log(`${ok ? 'PASSA ' : 'FALLISCE'} ${nome} (${m.length} fotogrammi)\n   ` + r.join('\n   ')); return ok; };
const dopo = (S, fs) => { const C = copiaStato(S); for (let f = 0; f < DOPO; f++) { for (let k = 0; k < PF; k++) avanti(C); fs.push(foto(C)); } };
// il controllo di sensibilità: il salto di oggi
{ const Fr = 1 + 1 + DOPO, fs = [foto(copiaStato(A0))]; { const C = copiaStato(A0); for (let k = 0; k < PF; k++) avanti(C); fs.push(foto(C)); } fs.push(foto(copiaStato(B0))); dopo(B0, fs);
  giudica('il salto di oggi (fine della finestra k → S_{k+1})', misure(fs), inviluppo(10 * Fr)); }
const dMin = inviluppo(mLib.length)[0][0]; // (§0.4: il più piccolo spostamento medio d'un fotogramma libero)
for (const tx of TX) {
  const passi = Math.round((tx * 1000) / DT), Fr = Math.ceil(passi / PF) + 1 + DOPO, env = inviluppo(10 * Fr), d = env[0][0], kap = process.argv[3] && process.argv[3] !== '-' ? Number(process.argv[3]) : kappaMassima(T, d); // (argv[3]: κ_max per lo studio del §2.2, non la regola)
  const fs = [], quando = new Set(); for (let m = Math.floor(passi / PF); m >= 1; m--) quando.add(passi - PF * m);
  if (quando.has(0)) fs.push(foto(copiaStato(A0)));
  const { p } = raccorda(A0, B0, passi, kap, (j, S) => { if (quando.has(j)) fs.push(foto(copiaStato(S))); }, OPZ);
  // (dal cambio in poi il posto i mostra la molecola p[i] di S_{k+1}: è la stessa immagine dell'indice i, le molecole sono
  // indistinguibili; così m1 e m2 misurano lo spostamento di ogni molecola disegnata)
  const nb = fs.length; fs.push(foto(copiaStato(B0))); dopo(B0, fs);
  for (let f = nb; f < fs.length; f++) { const x = fs[f].x, y = new Float64Array(x.length); for (let i = 0; i < N; i++) for (let e = 0; e < 3; e++) y[3 * i + e] = x[3 * p[i] + e]; fs[f].x = y; }
  console.log(`\nT_x = ${tx} ps: d = ${d.toFixed(4)} Å, κ_max = ${kap.toFixed(2)} kcal/mol/Å², ω·Δt = ${omegaDt(kap, 18.015).toFixed(3)}`);
  if (giudica(`raccordo guidato T_x = ${tx} ps`, misure(fs), env)) { console.log(`\nT_x scelto = ${tx} ps (il primo che passa)`); break; }
}
console.log(`(dMin su tutta la libera: ${dMin.toFixed(4)} Å)`);
