// sandbox_app.mjs — la pagina della sandbox (impacchettata con esbuild in sandbox.html). Dossier 25_rete.md.
// La fisica dei semi è già calcolata (sandbox_dati.mjs); qui gira, dal vivo, la vita del mare: rete.js e il sedimento.
import { reteDelMare, nppMare, MARE_NPP } from '../../src/vita/rete.js';
import { microbiomaLuogo } from '../../src/vita/microbioma.js';
import S1 from './dati/seme_1.json';
import S2 from './dati/seme_2.json';
import S3 from './dati/seme_3.json';
import S4 from './dati/seme_4.json';
import S5 from './dati/seme_7.json'; // il pianeta del seme 5 non ha isole piccole
import S6 from './dati/seme_6.json';
import M2 from './creatura_2_modello.json';
import P2 from './creatura_2_pianeta.json';

const SEMI = [S1, S2, S3, S4, S5, S6], GRADINI = ['nessuna vita', 'abiogenesi', 'fotosintesi ossigenica', 'eucarioti', 'piante', 'animali'];
const $ = (i) => document.getElementById(i), fmt = (x, d = 2) => (x == null || !isFinite(x) ? '—' : Math.abs(x) >= 1e4 || (Math.abs(x) < 1e-2 && x) ? x.toExponential(d - 1) : (+x.toPrecision(d + 1)).toLocaleString('it-IT'));
// la creatura fra due calcoli completi (dossier 25): la spesa segue Arrhenius fra 284 e 298 K, U e presa in linea
const Ea = Math.log(M2.spesa / P2.spesa) / (1 / P2.condizioni.T - 1 / 298.15), lin = (a, b, T) => a + ((b - a) * (T - P2.condizioni.T)) / (298.15 - P2.condizioni.T);
const creaturaA = (T, resa) => ({ da: { spesa: P2.spesa * Math.exp(Ea * (1 / P2.condizioni.T - 1 / T)), resa, U: lin(P2.U, M2.U, T), presa: lin(P2.presa, M2.presa, T) } });
// dalla terra al mare: l'azoto che la vita della terra mineralizza esce in parte coi fiumi e si sparge lungo la costa
const FIUME = { CN: 25, perso: 0.15, scala: 20 }; // C/N della lettiera [R]; quota che arriva ai fiumi [L dentro Galloway et al. 2004, 10–25%]; km dell'effetto isola [R: Gove et al. 2016, fino a ~30 km]
const ANNO = 3.156e7;

const st = { seme: 0, g: 5, resa: P2.resa, strato: 'aspetto', sel: null };
function calcola() {
  const D = SEMI[st.seme], G = D.G, N = G * G, g = st.g, pO2 = D.pO2[g], terra = new Map(D.terre.map(([c, v]) => [c, v[Math.min(3, g - 1)] ?? null]));
  // distanza dalla costa (km), a passi di griglia
  const dist = new Float64Array(N).fill(Infinity), q = []; for (let c = 0; c < N; c++) if (D.tipo[c] !== 0) { dist[c] = 0; q.push(c); }
  for (let h = 0; h < q.length; h++) { const c = q[h], x = c % G, y = (c / G) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= G || Y >= G) continue; const b = Y * G + X; if (dist[b] > dist[c] + D.passoKm) { dist[b] = dist[c] + D.passoKm; q.push(b); } } }
  // azoto dei fiumi (mol N/s) e suo peso lungo la costa
  let Nfiume = 0; if (g >= 1) for (const v of terra.values()) if (v) Nfiume += ((v.NPP / 12.011 / ANNO) * (D.passoKm * 1e3) ** 2 * FIUME.perso) / FIUME.CN;
  let peso = 0; for (let c = 0; c < N; c++) if (D.tipo[c] === 0) peso += Math.exp(-dist[c] / FIUME.scala) * (D.passoKm * 1e3) ** 2;
  const cache = new Map(), out = new Array(N).fill(null);
  for (let c = 0; c < N; c++) {
    if (D.tipo[c] !== 0) { out[c] = { terra: terra.get(c) ?? null, lago: D.tipo[c] === 2 }; continue; }
    const m = { T: D.mare.T[c], w: D.mare.w[c], fondo: D.mare.fondo[c], ghiaccio: D.mare.ghiaccio[c], I: D.mare.I[c], dist: dist[c] };
    if (g < 2) { out[c] = { mare: m, vita: g === 1 ? 'batteri senza fotosintesi ossigenica: il mare non ha ancora plancton che produca' : null }; continue; }
    const apportoN = peso ? (Nfiume * Math.exp(-dist[c] / FIUME.scala)) / peso : 0, P = nppMare({ ...m, termoclino: D.termoclino, apportoN });
    const strato = Math.max(5, Math.min(50, m.fondo)), key = [Math.round(Math.log(P.NPP + 1e-9) * 20), Math.round(m.T * 2), Math.round(Math.log(m.fondo) * 4), g, Math.round(st.resa * 200)].join();
    let r = cache.get(key); if (!r) { r = reteDelMare({ T: m.T, pO2, eucarioti: g >= 3, animali: g >= 5, NPP: P.NPP, strato, fondo: m.fondo, creatura: creaturaA(m.T, st.resa) });
      r.sedimento = m.fondo < 200 && r.versoIlMare.alFondo > 0 ? microbiomaLuogo('sedimento', { deposizione: r.versoIlMare.alFondo, T: m.T }) : null; cache.set(key, r); }
    out[c] = { mare: m, npp: P, rete: r, strato, apportoN }; }
  return { D, out, Nfiume, pO2 };
}
// colori
const VEG = { 'foresta': [46, 110, 52], 'foresta di latifoglie': [46, 110, 52], 'conifere': [30, 80, 50], 'prateria': [140, 160, 70], 'arbusteto': [150, 140, 80], 'tundra': [150, 150, 120], 'deserto': [205, 180, 130] };
const scala = (x, a, b) => Math.max(0, Math.min(1, Math.log(Math.max(x, a) / a) / Math.log(b / a)));
const rampa = (t) => [Math.round(255 * Math.min(1, 1.6 * t)), Math.round(255 * Math.min(1, Math.max(0, 1.6 * t - 0.45))), Math.round(255 * Math.max(0, 0.6 - t) + 80 * t)];
function colore(R, c) {
  const o = R.out[c], D = R.D, s = st.strato;
  if (o.lago) return [90, 140, 190];
  if (o.terra !== undefined) { const v = o.terra, a = D.alt[c];
    if (s === 'aspetto') { const base = v?.veg ? VEG[v.chiaveVeg] ?? VEG[v.veg] ?? [120, 140, 80] : v?.batteri > 0 ? [150, 130, 100] : [165, 150, 135]; const k = 0.75 + 0.25 * Math.min(1, a / 1500); return base.map((x) => Math.round(x * k)); }
    if (s === 'npp') return v ? rampa(scala(v.NPP, 1, 2000)) : [40, 40, 40];
    if (s === 'batteri') return v ? rampa(scala(v.batteri, 1e5, 1e10)) : [40, 40, 40];
    if (s === 'temperatura') return v ? rampa((v.T - 273.15 + 10) / 45) : [40, 40, 40];
    if (s === 'pioggia') return v ? rampa(scala(v.pioggia + 1, 10, 4000)) : [40, 40, 40];
    return [70, 70, 70]; }
  const m = o.mare;
  if (s === 'aspetto') { const t = Math.min(1, Math.log10(m.fondo + 1) / 3.5); return [Math.round(60 - 40 * t), Math.round(150 - 90 * t), Math.round(200 - 70 * t)]; }
  if (!o.rete) return s === 'temperatura' ? rampa((m.T - 273.15 + 10) / 45) : [25, 30, 45];
  if (s === 'npp') return rampa(scala(o.npp.NPP, 5, 1500));
  if (s === 'batteri') return rampa(scala(o.rete.microbioma.cellule, 1e5, 1e7));
  if (s === 'creature') return o.rete.creatura.vive ? rampa(scala(o.rete.creatura.densita, 1e-4, 1)) : [40, 30, 45];
  if (s === 'fondo') return rampa(scala(o.rete.versoIlMare.alFondo, 0.5, 300));
  if (s === 'temperatura') return rampa((m.T - 273.15 + 10) / 45);
  return [30, 40, 60];
}
let R = null;
function disegna() {
  const cv = $('mappa'), D = R.D, G = D.G, px = cv.width / G, x2 = cv.getContext('2d'), im = x2.createImageData(cv.width, cv.height);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const c = Math.floor(y / px) * G + Math.floor(x / px), k = colore(R, c), i = (y * cv.width + x) * 4; im.data[i] = k[0]; im.data[i + 1] = k[1]; im.data[i + 2] = k[2]; im.data[i + 3] = 255; }
  x2.putImageData(im, 0, 0);
  if (st.sel != null) { const x = st.sel % G, y = (st.sel / G) | 0; x2.strokeStyle = '#fff'; x2.lineWidth = 2; x2.strokeRect(x * px, y * px, px, px); }
  x2.fillStyle = 'rgba(0,0,0,.55)'; x2.fillRect(8, cv.height - 26, 116, 18); x2.fillStyle = '#fff'; x2.fillRect(14, cv.height - 15, 100 / D.passoKm * px / 1, 3); x2.font = '11px system-ui'; x2.fillText('100 km', 14, cv.height - 18);
}
const riga = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
function riassunto() {
  const D = R.D, g = st.g; let nppT = 0, nppM = 0, nM = 0, cre = 0, cop = 0, fondo = 0, vive = 0, nT = 0; const A = (D.passoKm * 1e3) ** 2;
  for (const o of R.out) { if (o.terra) { nppT += o.terra.NPP * A; nT++; } if (o.rete) { nppM += o.npp.NPP * A; nM++; cre += o.rete.creatura.densita * o.strato * A; cop += o.rete.copepodi.biomassa * o.strato * A; fondo += o.rete.versoIlMare.alFondo * A; if (o.rete.creatura.vive) vive++; } }
  const gas = Object.entries(D.gas ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, x]) => `${k} ${(x * 100).toFixed(1)}%`).join(', ');
  $('riassunto').innerHTML = `<h2>${D.nome}</h2><table>` + riga('isola', `${fmt(D.areaKm2)} km² di terra, finestra di ${fmt(D.lato)} km (celle di ${D.passoKm.toFixed(1)} km)`) +
    riga('aria', `${gas}; ${(D.pressione / 1e5).toFixed(2)} bar; O₂ a questo gradino ${fmt(R.pO2, 2)} bar`) + riga('gradino', GRADINI[g]) +
    riga('terra', g >= 1 ? `produzione ${fmt(nppT / 1e6)} t C/anno; T media ${(D.Tterra - 273.15).toFixed(1)} °C` : 'sterile') +
    riga('fiumi → mare', g >= 1 ? `${fmt(R.Nfiume * ANNO / 1e3)} kmol N/anno` : '—') +
    riga('mare', g >= 2 ? `produzione ${fmt(nppM / 1e6)} t C/anno su ${nM} celle; ${fmt(cop / 1e3)} kg C di copepodi` : g === 1 ? 'solo batteri' : 'sterile') +
    riga('creature', g >= 5 ? `${fmt(cre)} nello strato rimescolato; vivono in ${vive} celle su ${nM}` : 'non ancora (servono gli animali)') +
    riga('al fondo', g >= 2 ? `${fmt(fondo / 1e6)} t C/anno` : '—') + '</table>' +
    (g >= 5 && D.fauna.length ? `<h3>Animali di terra (fauna.js): ${D.fauna.length} specie</h3><table>${D.fauna.slice(0, 12).map((f) => riga(`${f.gruppo} ${f.termia}`, `${fmt(f.massa)} kg, ${fmt(f.densita)} per km²`)).join('')}</table>` : g >= 5 ? '<h3>Animali di terra</h3><p>Nessuno: l’energia o l’area dell’isola non ne reggono (fauna.js).</p>' : '');
}
function dettaglio() {
  const c = st.sel; if (c == null) { $('punto').innerHTML = '<p class="nota">Clicca un punto della mappa.</p>'; return; }
  const o = R.out[c], D = R.D, x = c % D.G, y = (c / D.G) | 0; let h = `<h3>Punto ${x}, ${y}</h3><table>`;
  if (o.lago) h += riga('lago', 'acqua dolce');
  else if (o.terra !== undefined) { const v = o.terra; h += riga('quota', `${D.alt[c]} m`);
    if (!v) h += riga('vita', 'nessuna (il gradino non la apre, o manca l’acqua liquida)');
    else { h += riga('suolo', v.suolo) + riga('temperatura', `${(v.T - 273.15).toFixed(1)} °C`) + riga('pioggia', `${v.pioggia} mm/anno`) + riga('vita', v.veg ? `piante: ${v.veg}` : v.tipo ? `crosta ${v.tipo}` : '—') + riga('produzione', `${fmt(v.NPP)} g C m⁻² anno⁻¹`) +
      riga('batteri', `${fmt(v.batteri)} per g`) + Object.entries(v.gilde).filter(([, n]) => n > 0).map(([k, n]) => riga('&nbsp;· ' + k, fmt(n))).join('') +
      (v.protisti ? riga('protisti', `${fmt(v.protisti)} per g`) : '') + (v.ife ? riga('ife di funghi', `${fmt(v.ife)} m per g`) : '') + (v.nematodi ? riga('nematodi', `${fmt(v.nematodi)} per g`) : ''); } }
  else { const m = o.mare; h += riga('fondale', `${fmt(m.fondo)} m`) + riga('temperatura', `${(m.T - 273.15).toFixed(1)} °C`) + riga('acqua che sale', `${fmt(m.w * ANNO)} m/anno`) + riga('dalla costa', `${fmt(m.dist)} km`);
    if (!o.rete) h += riga('vita', o.vita ?? 'nessuna');
    else { const r = o.rete, k = r.creatura;
      h += riga('produzione', `${fmt(o.npp.NPP)} g C m⁻² anno⁻¹ (limita ${o.npp.limite}; dai fiumi ${fmt(o.apportoN * ANNO * 1e3)} mmol N m⁻² anno⁻¹)`) +
        riga('ai batteri', `${(r.dalPlancton.quotaDOC * 100).toFixed(0)}% della produzione`) + riga('batteri', `${fmt(r.microbioma.cellule)} per mL; virus ${fmt(r.microbioma.virus)}`) +
        r.microbioma.gilde.filter((b) => b.perUnita > 0).map((b) => riga('&nbsp;· ' + b.chiave, fmt(b.perUnita))).join('') +
        (st.g >= 5 ? riga('copepodi', `${fmt(r.copepodi.biomassa * 1e3)} mg C/m³`) + riga('prede della creatura', `${fmt(k.prede * 1e3)} mg C/m³ (le servono ${fmt(k.Rstar * 1e3)})`) +
          riga('creatura', k.vive ? `<b>vive</b>: ${fmt(k.densita)} per m³` : '<b>muore di fame</b>') + (k.vive ? riga('stomaco', `${fmt(k.stomaco.cellule)} batteri, ${(k.stomaco.anossico * 100).toFixed(0)}% senza ossigeno`) : '') + riga('pellet', `${fmt(r.versoIlMare.pelletPerLitro)} per L`) : '') +
        riga('al fondo', `${fmt(r.versoIlMare.alFondo)} g C m⁻² anno⁻¹`) + (r.sedimento ? riga('sedimento', `${fmt(r.sedimento.cellule)} cellule per cm³; O₂ entra ${fmt(r.sedimento.penetrazione * 1e3)} mm`) : ''); } }
  $('punto').innerHTML = h + '</table>';
}
function aggiorna() { R = calcola(); disegna(); riassunto(); dettaglio(); $('gradino').textContent = GRADINI[st.g]; $('resaV').textContent = `${(st.resa * 100).toFixed(0)}%`; }
window.addEventListener('DOMContentLoaded', () => {
  $('seme').innerHTML = SEMI.map((d, i) => `<option value="${i}">seme ${d.seme} — ${d.nome.replace('cosmo 1/galassia 0/', '')}</option>`).join('');
  $('seme').onchange = (e) => { st.seme = +e.target.value; st.sel = null; aggiorna(); };
  $('g').oninput = (e) => { st.g = +e.target.value; aggiorna(); };
  $('resa').oninput = (e) => { st.resa = +e.target.value / 100; aggiorna(); };
  for (const b of document.querySelectorAll('[data-strato]')) b.onclick = () => { st.strato = b.dataset.strato; document.querySelectorAll('[data-strato]').forEach((x) => x.classList.toggle('su', x === b)); disegna(); };
  $('mappa').onclick = (e) => { const r = $('mappa').getBoundingClientRect(), G = R.D.G; st.sel = Math.floor(((e.clientY - r.top) / r.height) * G) * G + Math.floor(((e.clientX - r.left) / r.width) * G); disegna(); dettaglio(); };
  $('resa').value = Math.round(st.resa * 100); aggiorna();
});
