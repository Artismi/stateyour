import { createRequire } from 'module'; const require = createRequire(import.meta.url);
import { comunita, popolazione, individuo } from '/home/user/stateyour/src/vita/fauna.js';
import { stirpi } from '/home/user/stateyour/src/vita/genoma.js';
const { chromium } = require('playwright'); import fs from 'fs';
const africa = { indirizzo: 'cosmo 1/prova/africa', areaTerra: 3.0e7, T: 303.15, Tfreddo: 288.15, npp: 500, etaGruppo: 66, g: 9.81, radice: { lato: 100 } }, aperto = { 'cosmo 1/prova/africa/vita/animali': 1 };
const sp = comunita(africa, aperto);
const pool = stirpi({ indirizzo: 'cosmo 1/prova/africa/fauna/erbivoro endotermo', pianeta: 'cosmo 1/prova/africa', T: 66, Mmin: 0.00133, Mmax: 3632, S0: 3000 });
const pm = pool.vitali.map((j) => pool.specie[j].massa), lm = sp.filter((s) => s.dieta === 'erbivoro').map((s) => s.massa);
// 1. istogramma log10 massa (g)
const W = 560, H = 300, bins = 28, lo = 0, hi = 7, hist = (a) => { const h = new Array(bins).fill(0); for (const m of a) { const x = Math.log10(m * 1000); const b = Math.min(bins - 1, Math.max(0, Math.floor(((x - lo) / (hi - lo)) * bins))); h[b]++; } return h; };
const hp = hist(pm), hl = hist(lm), mx = Math.max(...hp.map((v) => v / pm.length), ...hl.map((v) => v / lm.length));
let s1 = `<svg width="${W}" height="${H}" font-family="sans-serif" font-size="12"><text x="10" y="18" font-weight="bold">Masse degli erbivori: pool del continente e luogo</text>`;
for (let b = 0; b < bins; b++) { const x = 40 + (b * (W - 60)) / bins, bw = (W - 60) / bins; const yp = (hp[b] / pm.length / mx) * (H - 70), yl = (hl[b] / lm.length / mx) * (H - 70);
  s1 += `<rect x="${x}" y="${H - 30 - yp}" width="${bw - 1}" height="${yp}" fill="#9db4c0"/><rect x="${x + bw * 0.25}" y="${H - 30 - yl}" width="${bw * 0.5}" height="${yl}" fill="#c0392b"/>`; }
for (let e = 0; e <= 7; e++) { const x = 40 + (e / 7) * (W - 60); s1 += `<text x="${x - 10}" y="${H - 12}">${['1 g', '10 g', '100 g', '1 kg', '10 kg', '100 kg', '1 t', '10 t'][e]}</text>`; }
s1 += `<rect x="330" y="30" width="12" height="12" fill="#9db4c0"/><text x="348" y="40">pool del continente (${pm.length} stirpi vitali)</text><rect x="330" y="48" width="12" height="12" fill="#c0392b"/><text x="348" y="58">nel luogo (${lm.length})</text></svg>`;
// 2. bolla: individui delle specie più grandi in due livelli di zoom
const grandi = sp.map((s, j) => [s.massa, j]).sort((a, b) => b[0] - a[0]).slice(0, 6).map((x) => x[1]);
const bolla = (via, titolo, lim = 4000, evid = null) => { const P = popolazione(africa, via, aperto); let out = `<svg width="300" height="330" font-family="sans-serif" font-size="12"><text x="5" y="16" font-weight="bold">${titolo}</text><rect x="5" y="25" width="290" height="290" fill="#e9dfc6" stroke="#555"/>`;
  let n = 0; for (const j of grandi) for (let k = 0; k < P.conteggi[j] && n < lim; k++, n++) { const I = individuo(africa, via, j, k, { rami: aperto, pop: P }); const x = 5 + ((I.posizione[0] - P.origine[0]) / P.lato) * 290, y = 25 + 290 - ((I.posizione[1] - P.origine[1]) / P.lato) * 290; const r = 1.5 + 2.2 * Math.log10(1 + I.massa); out += `<circle cx="${x}" cy="${y}" r="${r}" fill="hsl(${(j * 47) % 360},60%,40%)" fill-opacity="0.8"/>`; }
  if (evid !== null) { const ex = 5 + (evid & 1) * 145, ey = 25 + (1 - (evid >> 1)) * 145; out += `<rect x="${ex}" y="${ey}" width="145" height="145" fill="none" stroke="#000" stroke-width="2" stroke-dasharray="5,3"/>`; }
  return out + `<text x="5" y="328">${P.lato} km di lato · ${n} individui delle 6 specie più grandi</text></svg>`; };
const s2 = bolla([2, 1, 3, 0], 'Bolla, zoom 4 (riquadro: il quadrante ingrandito)', 4000, 1), s3 = bolla([2, 1, 3, 0, 1], 'Zoom 5: gli stessi individui, ingranditi');
// 3. sagome: 6 specie dalla più piccola alla più grande
const ord = sp.filter((s) => s.dieta === 'erbivoro').sort((a, b) => a.massa - b.massa), scelte = [0, 0.3, 0.6, 0.8, 0.95, 1].map((q) => ord[Math.min(ord.length - 1, Math.floor(q * (ord.length - 1)))]);
let s4 = `<svg width="860" height="330" font-family="sans-serif" font-size="12"><text x="10" y="18" font-weight="bold">Sagome alla scala vera (stessa scala per tutte): altezza d'anca e zampe dalle leggi di forma</text>`;
const hmax = Math.max(...scelte.map((s) => s.altezzaAnca)), k = 130 / hmax; let cx = 20;
scelte.forEach((s) => { const base = 280, h = s.altezzaAnca * k, L = h * 1.3, r = s.forma.robustezza, leg = Math.max(0.6, h * 0.07 * r); cx += L / 2 + 30;
  s4 += `<ellipse cx="${cx}" cy="${base - h - h * 0.25}" rx="${L / 2}" ry="${h * 0.3}" fill="#7f6a55"/>` + [-0.35, 0.35].map((f) => `<rect x="${cx + f * L - leg / 2}" y="${base - h - h * 0.1}" width="${leg}" height="${h * 1.1}" fill="#5c4b3c"/>`).join('') + `<circle cx="${cx + L / 2 + h * 0.08}" cy="${base - h - h * 0.4}" r="${h * 0.15}" fill="#7f6a55"/>`;
  s4 += `<text x="${cx - 20}" y="${base + 16}">${s.massa >= 1 ? s.massa.toFixed(s.massa < 10 ? 1 : 0) + ' kg' : (s.massa * 1000).toFixed(0) + ' g'}</text>`; cx += L / 2 + 30; });
s4 += `<text x="10" y="322">Sotto 300 kg le leggi (Biewener 2005) danno forme geometricamente simili: cambiano solo le dimensioni. Oltre, ossa più tozze e arti colonnari.</text>`;
s4 += '</svg>';
const html = `<html><body style="margin:10px;background:#fff">${s1}<div style="display:flex;gap:10px">${s2}${s3}</div>${s4}</body></html>`;
fs.writeFileSync('/tmp/claude-0/s/766320042840/scratchpad/img/fauna.html', html);
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 880, height: 1000 }, deviceScaleFactor: 2 }); await pg.setContent(html); await pg.screenshot({ path: '/home/user/stateyour/prove/fauna_africa.png', fullPage: true }); await b.close();
console.log('ok', pm.length, lm.length);
