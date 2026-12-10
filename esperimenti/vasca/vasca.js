// vasca.js — la vita nella vasca: incontri, morsi, energia, uova. Corpi, nuoto, metabolismo e morso vengono dai moduli veri (M).
const $ = (i) => document.getElementById(i), CM = 100, RV = 34, ALT = 14; // raggio vasca e altezza dell'acqua, cm
const VITA = 60; // un secondo di nuoto vale 60 s di metabolismo (dichiarato nella pagina)
const ASS = 0.8, FAME = 0.4, TETTO = 36, cT = M.carbonio(1), DC = M.dissipazione(6, 4) / 478, G0 = M.NGEN_MOTO_SV + 1;
const semeV = Date.now(), rnd = (() => { const u = M.serie('cosmo 1/vasca/' + semeV, 'vita/vasca/mondo'); let k = 0; return () => u(k++); })();
const V = { animali: [], cibo: [], uova: [], eventi: [], t: 0, n: 0, vel: 1, pausa: false, flusso: 1, scelto: null, raggi: false, segui: false, entrato: 0, respirato: 0, genMax: 0, daGettare: 0,
  cont: { nati: 0, fame: 0, uccisi: 0, morsi: 0, recisi: 0 } };

// ---- calcolo in sottofondo
const blob = URL.createObjectURL(new Blob([PACCO.motore + '\n' + PACCO.lavoratore], { type: 'text/javascript' }));
const coda = [], attesa = new Map(); let idL = 0;
const squadra = Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)) }, () => {
  const w = new Worker(blob); w.libero = true;
  w.onmessage = (e) => { w.libero = true; const f = attesa.get(e.data.id); attesa.delete(e.data.id); f?.(e.data); smista(); };
  w.onerror = (e) => console.error('lavoratore', e.message); return w; });
function smista() { for (const w of squadra) if (w.libero && coda.length) { w.libero = false; w.postMessage(coda.shift()); } }
function chiedi(m, f) { m.id = ++idL; attesa.set(m.id, f); coda.push(m); smista(); }

// ---- testi
const NOMI = { molle: 'pelle', grasso: 'grasso', muscolo: 'muscolo', osso: 'osso', cartilagine: 'cartilagine', chitina: 'chitina', cheratina: 'cheratina', carbonato: 'guscio' };
const num = (x, d = 1) => x.toLocaleString('it-IT', { maximumFractionDigits: d });
const massa = (kg) => (kg >= 1e-3 ? num(kg * 1e3, 1) + ' g' : kg >= 1e-7 ? num(kg * 1e6, kg < 1e-5 ? 1 : 0) + ' mg' : num(kg * 1e9, kg < 1e-8 ? 1 : 0) + ' µg');
function dico(t) { V.eventi.unshift(t); V.eventi.length = Math.min(5, V.eventi.length); }

// ---- animali
const chiave = (g, i) => g + ':' + i;
const indice = (p) => { p.byId = new Map(p.est.map((g) => [g.id, g])); return p; };
const pancia = (a) => a.pasti.reduce((s, m) => s + m.c, 0), vivo = (a) => a.p0.C + a.E - a.perso * cT + pancia(a); // carbonio che il corpo contiene adesso
function crea(gen, p, o = {}) {
  const g = gen.slice(G0), a = { id: ++V.n, pasti: [], gen, p, p0: p, x: 0, y: 0, yaw: rnd() * 6.28, fr: rnd() * p.mossa.length * 0.999, E: 0.3 * p.costo, perso: 0, ferite: new Map(), tagli: {}, via: new Set(), cd: p.lumi.map(() => 0),
    hue: Math.atan2(g[4], g[3]) / 6.2832, ind: [g[0], g[1], g[2]], genN: 0, dati: 0, subiti: 0, figli: 0, X: new Float32Array(3 * p.n), vagare: 0, lampo: 0, ver: 0, ...o };
  if (o.x === undefined) { const r = Math.sqrt(rnd()) * (RV - 8), t = rnd() * 6.28; a.x = r * Math.cos(t); a.y = r * Math.sin(t); }
  if (a.veste) a.veste.usi++; V.animali.push(a); V.genMax = Math.max(V.genMax, a.genN); posa(a); a.S = segmenti(a); return a;
}
/** Punti del corpo nel mondo (cm): quadro calcolato dalla fisica, interpolato, rimesso in posizione e rotazione. */
function posa(a) {
  const p = a.p, n = 3 * p.n, N = p.mossa.length, f = Math.floor(a.fr) % N, w = a.fr - Math.floor(a.fr), f1 = (f + 1) % N, c = Math.cos(a.yaw), s = Math.sin(a.yaw);
  if (a.X.length !== n) a.X = new Float32Array(n);
  for (let i = 0; i < n; i += 3) { const A = f * n + i, B = f1 * n + i, x = (p.q[A] + (p.q[B] - p.q[A]) * w) * CM, y = (p.q[A + 1] + (p.q[B + 1] - p.q[A + 1]) * w) * CM;
    a.X[i] = a.x + c * x - s * y; a.X[i + 1] = a.y + s * x + c * y; a.X[i + 2] = (p.q[A + 2] + (p.q[B + 2] - p.q[A + 2]) * w) * CM; }
}
function muovi(a, dt) {
  const p = a.p, N = p.mossa.length; let r = dt / p.dtq, giri = 0;
  while (r > 1e-9 && giri++ < 500) { const f = Math.floor(a.fr), d = Math.min(r, f + 1 - a.fr), m = p.mossa[f % N], c = Math.cos(a.yaw), s = Math.sin(a.yaw);
    a.x += (c * m[0] - s * m[1]) * d * CM; a.y += (s * m[0] + c * m[1]) * d * CM; a.yaw += m[2] * d; a.fr = d < r ? f + 1 : a.fr + d; if (a.fr >= N) a.fr -= N; r -= d; }
  // INDOLE (solo della vasca, tre geni ereditati e mutati): quanto gira verso il cibo, verso chi è più grosso, verso chi è più piccolo
  if (!(V.t - a.visto < 0.2)) guardati(a); // l'indole agisce solo su ciò che gli occhi vedono
  let gx = 0, gy = 0; const B = boccaDi(a), w0 = B && bocca(a, B), ox = w0 ? w0.c[0] : a.x, oy = w0 ? w0.c[1] : a.y, tira = (x, y, k) => { const dx = x - ox, dy = y - oy, d = Math.hypot(dx, dy); if (d > 0.1) { gx += (k * dx) / d / (1 + d); gy += (k * dy) / d / (1 + d); } };
  // ATTENZIONE: un solo granello per volta, il più vicino fra quelli fuori dal cerchio di virata (dentro non ci si arriva mai)
  if (a.E < 1.15 * p.costo && posto(a) > 0) { const gira = Math.min(1.2, (2 * p.v) / Math.max(0.01, p.R)), rg = (p.v * CM) / gira, dir = a.yaw + p.verso; let m = null, md = Infinity; for (const c of a.vedeCibo) { if (!(c.c > 0) || c.tipo === 2) continue; const dx = c.x - ox, dy = c.y - oy, d = Math.hypot(dx, dy), l = Math.abs(-Math.sin(dir) * dx + Math.cos(dir) * dy), f = Math.cos(dir) * dx + Math.sin(dir) * dy; if (Math.hypot(f, l - rg) < rg * 0.95) continue; const k = d * (f < 0 ? 2 : 1); if (k < md) { md = k; m = c; } } if (m) tira(m.x, m.y, 3 * a.ind[0]); }
  for (const b of a.vedeAltri) if (!b.morto) tira(b.x, b.y, b.p.massa > p.massa ? a.ind[1] : a.ind[2]);
  a.vagare = (a.vagare + (rnd() - 0.5) * Math.sqrt(dt) * 1.2) * Math.exp(-dt * 0.3);
  const tes = a.yaw + p.verso, verso = (x, y) => { const d = Math.atan2(y, x) - tes; return Math.cos(d) < 0 ? Math.sign(Math.sin(d)) || 1 : Math.sin(d); };
  let vol = Math.hypot(gx, gy) > 0.004 ? verso(gx, gy) : a.vagare;
  const d = Math.hypot(a.x, a.y), lim = RV - Math.min(10, p.R * CM * 0.7); if (d > lim) { a.x *= lim / d; a.y *= lim / d; vol = verso(-a.x, -a.y); }
  a.yaw += Math.max(-1, Math.min(1, vol)) * Math.min(1.2, (2 * p.v) / Math.max(0.01, p.R)) * dt; // chi nuota piano gira piano
}
// ---- LA VISTA: solo ciò che sta nel campo di un occhio, abbastanza vicino da distinguersi e non coperto dal proprio corpo
const LARGO = (c) => 2 * [0.2, 0.42, 0.22][c.tipo] * Math.cbrt(Math.max(0.05, c.c / (c.tipo ? c.c0 : V.grano))); // cm, come è disegnato
function occhiMondo(a) { const o = []; for (const e of a.p.occhi ?? []) { if (a.via.has(chiave(e.gid, e.seg))) continue; const g = a.p.byId.get(e.gid); if (!g || e.seg >= g.lato.length) continue; const R = rif(a.X, g, e.seg), f = (v, k) => [0, 1, 2].map((i) => k * (R.d[i] * v[0] + R.u[i] * v[1] + R.w[i] * v[2])), n = f(e.n, 1), q = f(e.o, CM); o.push({ ...e, p: q.map((v, i) => v + R.m[i]), n, cc: Math.cos(e.campo) }); } return o; }
function guarda(a, o, d) { if (d[0] * o.n[0] + d[1] * o.n[1] + d[2] * o.n[2] < o.cc) return false; return !M.coperto(o.p, o.n, o.r * CM, d, a.corpo); }
function guardati(a) {
  a.visto = V.t; a.vedeCibo = []; a.vedeAltri = []; if (!a.p.occhi?.length) return; a.corpo = (a.S ?? segmenti(a)).map((s) => [s.ax, s.ay, s.az, s.bx, s.by, s.bz, 0.95 * s.r]); const O = occhiMondo(a);
  const vede = (x, y, z, s) => { const t = Math.max(0, Math.min(TAGLIE_V.length - 1.001, Math.log2(s / CM / TAGLIE_V[0]))), i = Math.floor(t), w = t - i; for (const o of O) { const dx = x - o.p[0], dy = y - o.p[1], dz = z - o.p[2], r = Math.hypot(dx, dy, dz) || 1e-6; if (r < CM * (o.R[i] * (1 - w) + o.R[i + 1] * w) && guarda(a, o, [dx / r, dy / r, dz / r])) return true; } return false; };
  for (const c of V.cibo) if (vede(c.x, c.y, c.z, LARGO(c))) a.vedeCibo.push(c); for (const b of V.animali) if (b !== a && vede(b.x, b.y, 1.5, 2 * b.p.Ri * CM)) a.vedeAltri.push(b);
}
function segmenti(a) {
  const o = [], X = a.X; for (const s of a.p.siti) { if (a.via.has(chiave(s.gid, s.i))) continue; const g = a.p.byId.get(s.gid), i = 3 * g.asse[s.i], j = 3 * g.asse[s.i + 1];
    o.push({ s, x: (X[i] + X[j]) / 2, y: (X[i + 1] + X[j + 1]) / 2, z: (X[i + 2] + X[j + 2]) / 2, ax: X[i], ay: X[i + 1], az: X[i + 2], bx: X[j], by: X[j + 1], bz: X[j + 2], r: s.r * CM }); } return o;
}
function dSeg(x, y, z, q) { const dx = q.bx - q.ax, dy = q.by - q.ay, dz = q.bz - q.az, l = dx * dx + dy * dy + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - q.ax) * dx + (y - q.ay) * dy + (z - q.az) * dz) / l)) : 0; return Math.hypot(x - q.ax - t * dx, y - q.ay - t * dy, z - q.az - t * dz); }
function getta(c, x, y, z, tipo) { if (c > 0) V.cibo.push({ x, y, z, c, c0: c, tipo }); }
function muore(a, perche) { const C = Math.max(0, vivo(a)); a.pasti = []; const n = Math.min(10, Math.max(2, a.S.length)); for (let i = 0; i < n; i++) { const q = a.S[Math.floor((i * a.S.length) / n)] ?? { x: a.x, y: a.y, z: 1 }; getta(C / n, q.x, q.y, q.z, 1); }
  a.morto = perche; if (V.scelto === a) V.segui = false; }

// ---- BOCCA, INTESTINO, USCITA: si mangia solo con la bocca; il pasto resta nel tubo, cede carbonio, e ciò che avanza esce
const boccaDi = (a) => a.p.lumi.find((m) => m.bocca), uscitaDi = (a) => a.p.lumi.find((m) => m.uscita);
/** Quanto può ancora ingoiare: il sacco cieco deve prima svuotarsi. */
const posto = (a) => { const t = a.p.tubo; return !t || !boccaDi(a) || (t.e < 0.5 && a.pasti.some((m) => m.eta > t.tau * 0.25)) ? 0 : Math.max(0, t.posto - pancia(a)); };
const ingoia = (a, c) => { if (!(c > 0)) return; const u = a.pasti.at(-1); if (u && u.eta < a.p.tubo.tau / 6) u.c += c; else a.pasti.push({ c, eta: 0 }); }; // bocconi vicini fanno un pasto solo
function digerisce(a, T) { const t = a.p.tubo; if (!t) return; for (const m of a.pasti) { const d = m.c * (1 - Math.exp(-t.k * T)); m.c -= d; a.E += d; m.eta += T; }
  if (a.pasti.length && a.pasti[0].eta > t.tau) { const m = a.pasti.shift(), f = t.e >= 0.5 ? uscitaDi(a) : boccaDi(a), w = f && bocca(a, f), q = w ? w.c : [a.x, a.y, 1]; getta(m.c, ...q, 2); } }

// ---- il morso (predazione.morso) e le sue conseguenze sul corpo
function recidi(a, s) {
  a.tagli[s.gid] = Math.min(a.tagli[s.gid] ?? 99, s.i);
  const giu = (g, i) => { const e = a.p.byId.get(g); if (!e) return; for (let k = i; k < e.lato.length; k++) a.via.add(chiave(g, k)); for (const [f, p, q] of a.p.att) if (p === g && q >= i && !a.via.has(chiave(f, 0))) giu(f, 0); }; giu(s.gid, s.i);
  const v = ++a.ver; chiedi({ gen: a.gen, tagli: { ...a.tagli } }, (r) => { if (a.morto || a.ver !== v || !r.p) return; a.p = indice(r.p); a.fr = 0; a.cd = r.p.lumi.map(() => 1); }); // il corpo mutilato nuota con la fisica vera
}
function mordi(a, b, m, q, w) {
  const k = chiave(q.s.gid, q.s.i), f = b.ferite.get(k), r = M.morso(m, q.s, f ? f.z : 0); if (!(r.mangiato > 0)) return false;
  const cm = Math.min(r.mangiato * cT, Math.max(0, vivo(b))); V.cont.morsi++; a.dati++; b.subiti++; b.lampo = 1; { const e = Math.min(cm, posto(a)); ingoia(a, e); getta(cm - e, q.x, q.y, q.z, 1); } b.perso += cm / cT;
  if (r.morte) { V.cont.uccisi++; dico(`#${a.id} taglia il tronco di #${b.id}`); muore(b, 'ucciso'); return true; }
  if (r.caduto > 0 || (q.s.ultimo && r.fondo >= q.s.r * 0.999)) {
    const cc = Math.min(r.caduto * cT, Math.max(0, vivo(b))); b.perso += cc / cT; getta(cc, q.x, q.y, q.z, 1); V.cont.recisi++; recidi(b, q.s); dico(`#${a.id} stacca un'estremità a #${b.id}: ne mangia ${massa(r.mangiato)}${r.caduto > 0 ? `, ${massa(r.caduto)} cadono` : ''}`);
  } else { b.ferite.set(k, { z: r.fondo, rho: Math.max(f?.rho ?? 0, Math.sqrt(r.ferita / Math.PI)), d: f ? f.d : [w[0] - q.x, w[1] - q.y, w[2] - q.z], quadro: f ? f.quadro : rif(b.X, b.p.byId.get(q.s.gid), q.s.i) });
    if (r.mangiato > 1e-3 * b.p0.massa) dico(`#${a.id} morde #${b.id}: ${massa(r.mangiato)}, soprattutto ${NOMI[Object.entries(r.tessuti).sort((x, y) => y[1] - x[1])[0][0]]}`); }
  return true;
}
/** Dove sta adesso una bocca nel mondo: centro dell'apertura e fondo della cavità (cm). */
function bocca(a, m) { if (m.seg < 0 || a.via.has(chiave(m.padre, m.seg))) return null; const g = a.p.byId.get(m.padre); if (!g || m.seg >= g.lato.length) return null;
  const R = rif(a.X, g, m.seg), f = (o) => R.m.map((v, k) => v + CM * (R.d[k] * o[0] + R.u[k] * o[1] + R.w[k] * o[2])); return { c: f(m.o), f: f(m.of) }; }

function passo(dt) {
  V.t += dt; const T = dt * VITA, A = V.animali;
  V.daGettare += V.apporto * V.flusso * T; while (V.daGettare >= V.grano) { V.daGettare -= V.grano; piove(0, 0, RV - 2, ALT); }
  for (const c of V.cibo) { if (c.z > 0.2) c.z = Math.max(0.2, c.z - 4 * dt); const d = c.c * (1 - Math.exp(-T / 86400)); c.c -= d; V.respirato += d; } // decade in un giorno, come nell'evoluzione
  for (const a of A) {
    muovi(a, dt); posa(a); a.S = segmenti(a); a.lampo *= Math.exp(-dt * 3); for (let i = 0; i < a.cd.length; i++) a.cd[i] -= dt;
    const sp = a.p.spesa * T; a.E -= sp; V.respirato += sp; digerisce(a, T);
    if (a.perso > 0 && a.E > 0) guarisce(a, dt);
    const sazio = 1.15 * a.p0.costo, B = boccaDi(a), w = B && a.E < sazio && posto(a) > 0 ? bocca(a, B) : null;
    if (w) for (const c of V.cibo) { if (!(c.c > 0) || Math.abs(c.z - w.c[2]) > a.p.R * CM || Math.hypot(c.x - w.c[0], c.y - w.c[1]) > B.r * CM + LARGO(c) / 2 + 0.2) continue; const m = Math.min(c.c, posto(a)); if (!(m > 0)) break; c.c -= m; ingoia(a, m); } // sul fondo l'animale si abbassa: conta la distanza in pianta
  }
  for (const a of A) for (const b of A) { if (a === b || a.morto || b.morto || Math.hypot(a.x - b.x, a.y - b.y) > (a.p.R + b.p.R) * CM * 1.4 + 1) continue; incontro(a, b); if (!b.morto && a.id < b.id) scosta(a, b, dt); }
  for (const a of A) { if (a.morto) continue;
    if (a.E < -FAME * a.p0.C || vivo(a) < 0.3 * a.p0.C) { const fame = a.E < -FAME * a.p0.C; V.cont[fame ? 'fame' : 'uccisi']++; dico(`#${a.id} muore ${fame ? 'di fame' : 'per le ferite'}`); muore(a, fame ? 'fame' : 'ucciso'); continue; }
    if (a.E >= a.p0.costo && a.perso === 0 && A.length + V.uova.length < TETTO) depone(a); }
  if (A.some((a) => a.morto)) A.forEach((a) => a.morto && spoglia(a)); if (A.some((a) => a.morto)) V.animali = A.filter((a) => !a.morto);
  if (V.cibo.some((c) => c.c < V.grano * 0.05)) V.cibo = V.cibo.filter((c) => { if (c.c < V.grano * 0.05) { V.respirato += c.c; return false; } return true; });
  V.uova = V.uova.filter((u) => !u.via);
}
function piove(x, y, raggio, z) { const r = Math.sqrt(rnd()) * raggio, t = rnd() * 6.28; getta(V.grano, x + r * Math.cos(t), y + r * Math.sin(t), z, 0); V.entrato += V.grano; }
function guarisce(a, dt) { // ricresce con la riserva, prima di fare figli; le ferite si chiudono in proporzione
  const paga = Math.min(a.E * 0.5 * Math.min(1, dt), a.perso * cT * (1 + DC)), q = paga / (1 + DC) / cT, k = Math.max(0, 1 - q / a.perso); a.E -= paga; a.perso -= q; V.respirato += (paga * DC) / (1 + DC);
  for (const f of a.ferite.values()) { f.z *= k; f.rho *= Math.sqrt(k); }
  if (a.perso < a.p0.massa * 0.002) { a.E -= a.perso * cT; a.perso = 0; a.ferite.clear(); if (a.via.size) { a.via.clear(); a.tagli = {}; a.ver++; a.p = a.p0; a.fr = 0; a.cd = a.p.lumi.map(() => 1); a.X = new Float32Array(3 * a.p.n); posa(a); a.S = segmenti(a); } }
}
function incontro(a, b) {
  for (let i = 0; i < a.p.lumi.length && !b.morto; i++) { const m = a.p.lumi[i]; if (!m.bocca || a.cd[i] > 0 || !(posto(a) > 0)) continue; const w = bocca(a, m); if (!w) continue;
    let q = null, bd = Infinity; for (const s of b.S) { const d = dSeg(...w.c, s) - s.r; if (d < bd && !b.via.has(chiave(s.s.gid, s.s.i))) { bd = d; q = s; } }
    if (!q || bd > m.gola * CM) continue; a.cd[i] = 1.5; // un morso per incontro
    if (b.p.ingombro < m.gola && b.p.volume <= m.volume) { const c = Math.max(0, vivo(b)); if (posto(a) < c) return; ingoia(a, c); b.pasti = []; b.morto = 'ingoiato'; V.cont.uccisi++; a.dati++; dico(`#${a.id} ingoia intero #${b.id}`); if (V.scelto === b) V.segui = false; }
    else mordi(a, b, m, q, w.c); }
}
function scosta(a, b, dt) { let px = 0, py = 0; for (const s of a.S) for (const t of b.S) { const dx = s.x - t.x, dy = s.y - t.y, d = Math.hypot(dx, dy, s.z - t.z), e = s.r + t.r - d; if (e > 0 && d > 0) { px += (dx / d) * e; py += (dy / d) * e; } }
  const l = Math.hypot(px, py); if (!(l > 0)) return; const k = (Math.min(0.5, 4 * dt) * Math.min(1, l)) / l, w = b.p.massa / (a.p.massa + b.p.massa); a.x += px * k * w; a.y += py * k * w; b.x -= px * k * (1 - w); b.y -= py * k * (1 - w); }
function depone(a) {
  a.E -= a.p0.costo; V.respirato += a.p0.C * DC; a.figli++;
  const u = { x: a.x, y: a.y, c: a.p0.C, hue: a.hue, r: Math.max(0.25, Math.min(1.4, CM * Math.cbrt(a.p0.volume * 0.24) * 0.6)), t: V.t }; V.uova.push(u);
  chiedi({ gen: a.gen, muta: `cosmo 1/vasca/${semeV}/${a.id}/${a.figli}` }, (r) => { u.via = true;
    if (!r.p) { getta(u.c, u.x, u.y, 0.5, 1); dico(`un uovo di #${a.id} non si sviluppa`); return; }
    V.cont.nati++; const f = crea(r.gen, indice(r.p), { veste: vesti(r.pelle), x: u.x, y: u.y, E: u.c - r.p.C, genN: a.genN + 1, madre: a.id }); dico(`nasce #${f.id}, figlio di #${a.id}`); });
}
/** Conto del carbonio: tutto ciò che c'è più ciò che è stato respirato. Deve restare uguale a V.entrato. */
const totale = () => V.animali.reduce((s, a) => s + vivo(a), 0) + V.cibo.reduce((s, c) => s + c.c, 0) + V.uova.reduce((s, u) => s + (u.via ? 0 : u.c), 0) + V.respirato;
