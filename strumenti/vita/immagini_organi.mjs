// immagini_organi.mjs — immagini dei prototipi 14–16: vasi dal fabbisogno d'ossigeno, articolazione dal movimento, modulo aperto in cellule.
// Uso: node strumenti/vita/immagini_organi.mjs  → prove/organi_vasi_giunti_moduli.png
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
import { corpoReticolo, sfera, stazionario, deficit, reteAdattiva, esponenteMurray } from '../../src/vita/trasporto.js';
import { articolazione, sviluppa } from '../../src/vita/giunti.js';
import { apriModulo } from '../../src/vita/moduli.js';
import { raggioMassimo, ossigenoSciolto, consumoMinimo, RHO_C_TESSUTO } from '../../src/vita/ecosistemi.js';
const T = 298.15, pO2 = 0.21, Cs = ossigenoSciolto(pO2, T), M = consumoMinimo(T, Math.sqrt(RHO_C_TESSUTO[0] * RHO_C_TESSUTO[1])), Rmax = raggioMassimo({ pO2, T });
// 1. VASI: corpo sferico di raggio 1,5·R_max (oltre il raggio di diffusione), reticolo h = R_max/4
const h = Rmax / 4, celle = sfera(1.5 * Rmax, h), G = corpoReticolo(celle, h, { Cest: Cs, Vmax: M }), C0 = stazionario(G).C, rete = reteAdattiva(G, deficit(G, C0), Cs, { h, b: 1e4 }), mur = esponenteMurray(rete);
const S = 300, n = Math.max(...celle.map((c) => Math.abs(c[0]))), px = (c) => [S / 2 + (c[0] / (n + 1)) * (S / 2 - 10), S / 2 - (c[1] / (n + 1)) * (S / 2 - 10)];
let v = `<svg width="${S + 60}" height="${S + 40}" font-family="sans-serif" font-size="12"><rect width="${S}" height="${S}" fill="#13171d"/>`;
celle.forEach((c, i) => { if (c[2] !== 0) return; const [x, y] = px(c), f = Math.max(0, Math.min(1, C0[i] / Cs)); v += `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" fill="hsl(${200 * f},70%,${25 + 25 * f}%)"/>`; });
const cond = rete.lati.filter((l) => l.C > 10 * rete.Cmin), rmax = Math.max(...cond.map((l) => l.C ** 0.25));
for (const l of cond) { const a = px(celle[l.i]), b = px(celle[l.j]); v += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#e74c3c" stroke-opacity="0.8" stroke-width="${0.6 + 4 * (l.C ** 0.25 / rmax)}"/>`; }
v += `<text x="4" y="${S + 15}">Vasi dal fabbisogno d'ossigeno (15): ${cond.length} condotti</text><text x="4" y="${S + 32}">colore: O₂ senza vasi (blu pieno, rosso scuro vuoto); Murray ${mur.mediana?.toFixed(2)}</text></svg>`;
// 2. ARTICOLAZIONE: con movimento e da ferma
const giunto = (mov, passi) => { const A = articolazione({ movimento: mov }); sviluppa(A, passi); const cw = 10, ch = 8; let s = `<svg width="${A.nx * cw}" height="${A.ny * ch + 22}" font-family="sans-serif" font-size="12">`;
  for (let j = 0; j < A.ny; j++) for (let i = 0; i < A.nx; i++) { const m = A.m[(A.ny - 1 - j) * A.nx + i]; s += `<rect x="${i * cw}" y="${j * ch}" width="${cw}" height="${ch}" fill="${m > 0.5 ? `rgb(${220},${210},${180})` : `rgb(${120},${160},${200})`}" fill-opacity="${0.35 + 0.65 * Math.abs(m - 0.5) * 2}"/>`; }
  return s + `<text x="2" y="${A.ny * ch + 16}">${mov ? 'con movimento' : 'da fermo'}, dopo ${passi} passi del fronte d\'osso (beige osso, azzurro cartilagine)</text></svg>`; };
// 3. MODULO aperto in cellule
const stato = Float64Array.from({ length: 10 }, (_, i) => Math.sin(i * 1.7) * 0.9), ap = apriModulo({ indirizzo: 'cosmo 1/immagini/modulo', n: 400, a: 1e-6, centro: [0, 0, 0], stato });
const Rm = Math.max(...ap.cellule.map((c) => Math.hypot(...c.p))), Sm = 300; let mo = `<svg width="${Sm + 80}" height="${Sm + 40}" font-family="sans-serif" font-size="12"><rect width="${Sm}" height="${Sm}" fill="#13171d"/>`;
[...ap.cellule].sort((a, b) => a.p[2] - b.p[2]).forEach((c) => { const x = Sm / 2 + (c.p[0] / Rm) * (Sm / 2 - 14), y = Sm / 2 - (c.p[1] / Rm) * (Sm / 2 - 14), z = (c.p[2] / Rm + 1) / 2, g = c.stato[0];
  mo += `<circle cx="${x}" cy="${y}" r="${5 + 3 * z}" fill="hsl(${g > 0 ? 10 : 210},70%,${35 + 30 * Math.abs(g)}%)" stroke="#000" stroke-opacity="0.4"/>`; });
mo += `<text x="4" y="${Sm + 15}">Un modulo aperto (14): 400 cellule</text><text x="4" y="${Sm + 32}">colore: espressione del gene 1 (media = quella del modulo)</text></svg>`;
const html = `<html><body style="margin:10px;font-family:sans-serif"><h3 style="margin:4px">Organi e tessuti dell'altra chat, dal codice (prototipi 14–16)</h3><div style="display:flex;gap:16px;align-items:flex-start">${v}${mo}</div><div style="margin-top:14px">${giunto(true, 2)}</div><div style="margin-top:8px">${giunto(false, 2)}</div><p style="font-size:12px;max-width:640px">Articolazione (16a): due ossa (beige) e cartilagine (azzurro); il fronte d'ossificazione avanza dove domina il taglio e si ferma dove domina la compressione (indice di Carter e Beaupré). ESITO ATTUALE, ROSSO E DICHIARATO: a 60 passi il giunto si ossifica del tutto in entrambi i casi; manca la costante k della regola (Carter e Wong 1988), da leggere, non da tarare.</p></body></html>`;
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 2 }); await pg.setContent(html); await pg.screenshot({ path: 'prove/organi_vasi_giunti_moduli.png', fullPage: true }); await b.close();
console.log('ok', cond.length, mur);
