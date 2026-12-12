// Colore della pelle (dossier 28_colore.md): reazione–diffusione di Turing e legge di necessità «a che distanza ti vede il predatore».
// SOGLIE FISSATE PRIMA DI GUARDARE I NUMERI DELLE PROVE (dove non è così lo dice il commento e il dossier):
//  A1 periodo misurato entro il 15% di λ* della teoria lineare; A2 sotto la soglia di Turing (d = 0,9 d_c) nessuna struttura (scarto < 10⁻⁴ u0);
//  A3 regola di scala di Murray: dominio senza modi instabili → uniforme; striscia stretta → bande (varianza dentro le colonne < 5%); quadrato largo →
//     due dimensioni; coda che si assottiglia → bande nella parte stretta (< 10%), due dimensioni nella larga.
//     CORREZIONE DI MISURA (dichiarata nel dossier): «due dimensioni» era scritto come 20–80% di varianza dentro le colonne, ma con molti periodi per
//     colonna le macchie danno ~95% (le medie di colonna si annullano). La misura giusta è: dentro le colonne E dentro le righe entrambe > 20%.
//     La coda della prima stesura scendeva a 0,30 λ* con il taglio a 0,31 λ*: la parte stretta quasi non esisteva. Ora ha un tratto lungo 7 λ* largo 0,2 λ*.
//  B  vista pura: stessa chiamata stesso valore; il pixel grosso è la media esatta dei quattro figli (10⁻⁹).
//  C  luce: quadratura esatta (E = π per radianza uniforme, 10⁻³); la distanza di rilevazione scende con la profondità e con l'acqua torbida.
//  D1 derivata della distanza rispetto al pigmento contro differenze centrali (errore relativo < 10⁻³).
//  D2 CONTROOMBREGGIATURA EMERSA (Thayer 1896, Kiltie 1988 come controlli): dorso più scuro del fianco, fianco più scuro del ventre; nel quarto dorsale
//     la riflettanza emersa entro il 25% di quella che annulla il contrasto; R* minore di 0,75 volte il miglior corpo uniforme. Le soglie 25% e 0,75
//     sono state scritte DOPO una prima corsa esplorativa ai valori centrali (Qh = 30): lo dichiara il dossier. Le corse con Qh = 10 e 100 (estremi
//     della banda) sono state fatte dopo, a soglie ferme.
//  D3 DISRUPTIVA (Cuthill et al. 2005 come controllo): a parità di pigmento le macchie che toccano il bordo, di periodo 1–4 volte la sfocatura alla distanza
//     di rilevazione, abbassano R* di almeno il 10% rispetto alle stesse macchie tenute dentro. D4: emersa dall'ottimizzatore su sfondo a trama, il
//     pigmento varia più vicino al bordo che dentro. Una corsa esplorativa le aveva già mostrate deboli: le soglie sono quelle della letteratura, non mosse.
import { lineare, integra, periodo, modiInstabili, anisotropia, pelle, acqua, irradianza, radianza, riflettanzaNulla, ambiente, cilindro, ellisse,
  distanzaRilevazione, ottimizzaPigmento, VISTA, ACQUA } from '../src/vita/colore.js';
import { serie } from '../src/camera/eredita.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const f3 = (x) => x.toPrecision(3), dc = lineare({ d: 10 }).dc;

// ---------------- A. REAZIONE–DIFFUSIONE
{ const L = lineare({ d: dc }); ok(Math.abs(L.sigma(L.k2m || lineare({ d: dc * (1 + 1e-9) }).k2m)) < 1e-6 && Math.abs(dc - 8.5676) < 1e-3, `soglia di Turing di Schnakenberg (a = 0,1, b = 0,9): d_c = ${dc.toFixed(4)}, alla soglia σ_max ≈ 0`); }
for (const f of [1.5, 2, 3]) { const d = f * dc, L = lineare({ d }), n = 96, h = (8 * L.lambda) / n, R = integra({ d }, { nx: n, ny: n, h, t: 60 / L.smax, indirizzo: 'vita prova A1' }), P = periodo(R.u, n, h), q = P.periodo / L.lambda;
  ok(q > 0.85 && q < 1.15, `d = ${f} d_c: periodo misurato ${f3(P.periodo)} ℓ contro λ* = ${f3(L.lambda)} ℓ dalla dispersione (rapporto ${q.toFixed(3)}; dt ${R.dt.toExponential(2)} contro il limite ${(h * h / (4 * d)).toExponential(2)})`); }
{ const d = 0.9 * dc, L = lineare({ d }), R = integra({ d }, { nx: 64, ny: 64, h: 1, t: 400, indirizzo: 'vita prova A2' }); let s = 0; for (const x of R.u) s += (x - L.u0) ** 2; s = Math.sqrt(s / R.u.length);
  ok(!L.turing && s < 1e-4 * L.u0, `sotto la soglia (d = 0,9 d_c): nessun modo instabile, scarto finale ${s.toExponential(2)} (iniziale ~${(0.01 / Math.sqrt(3)).toExponential(1)})`); }
{ // A3 regola di scala (Murray II §3: piccoli uniformi, coda a strisce, corpo a macchie). Prima la teoria lineare, poi l'integrazione.
  const d = 2 * dc, L = lineare({ d }), cut = Math.PI / Math.sqrt(L.k2hi), lam = L.lambda, h = lam / 12, corsa = (Lx, Wy, nome, M = null) => { const nx = Math.round(Lx / h), ny = Math.round(Wy / h); return { ...integra({ d }, { nx, ny, h: Lx / nx, t: 60 / L.smax, indirizzo: nome, bordo: 'riflesso', maschera: M ? M(nx, ny) : null }), nx, ny }; };
  { const Lx = 0.8 * cut, m = modiInstabili({ d }, Lx, Lx), R = corsa(Lx, Lx, 'vita prova A3a'), a = anisotropia(R.u, R.nx, R.ny); ok(m.length === 0 && Math.sqrt(a.varianza) < 1e-4 * L.u0, `corpo piccolo (lato ${f3(Lx / lam)} λ*): ${m.length} modi instabili, resta uniforme (scarto ${Math.sqrt(a.varianza).toExponential(2)})`); }
  { const Lx = 6 * lam, Wy = 0.8 * cut, m = modiInstabili({ d }, Lx, Wy), R = corsa(Lx, Wy, 'vita prova A3b'), a = anisotropia(R.u, R.nx, R.ny); ok(m.every(([, n]) => n === 0) && a.dentro < 0.05, `coda stretta (${f3(Wy / lam)} λ* × 6 λ*): modi solo lungo l'asse (${m.length}), bande: varianza dentro le colonne ${(100 * a.dentro).toFixed(2)}%`); }
  { const Lx = 6 * lam, R = corsa(Lx, Lx, 'vita prova A3c'), a = anisotropia(R.u, R.nx, R.ny); ok(a.dentro > 0.2 && a.dentroRighe > 0.2, `corpo largo (6 λ* × 6 λ*): disegno in due dimensioni, varianza dentro le colonne ${(100 * a.dentro).toFixed(1)}%, dentro le righe ${(100 * a.dentroRighe).toFixed(1)}%`); }
  { // coda: 5 λ* di larghezza per 4 λ*, si assottiglia fino a 0,2 λ* in 3 λ*, poi resta 0,2 λ* per 7 λ*
    const Lx = 14 * lam, Wy = 5 * lam, larg = (x) => (x < 4 * lam ? 5 : x < 7 * lam ? 5 - (4.8 * (x - 4 * lam)) / (3 * lam) : 0.2) * lam, M = (nx, ny) => { const o = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) o[j * nx + i] = Math.abs((j + 0.5) * (Wy / ny) - Wy / 2) <= larg(((i + 0.5) * Lx) / nx) / 2 ? 1 : 0; return o; };
    const R = corsa(Lx, Wy, 'vita prova A3d', M), Mm = M(R.nx, R.ny), parte = (i0, i1) => anisotropia(R.u, R.nx, R.ny, Uint8Array.from(Mm, (v, c) => v && c % R.nx >= i0 && c % R.nx < i1));
    const str = parte(Math.ceil((7.5 / 14) * R.nx), R.nx), lar = parte(0, Math.floor((4 / 14) * R.nx));
    ok(str.dentro < 0.1 && lar.dentro > 0.2 && lar.dentroRighe > 0.2, `coda: nel tratto più stretto di π/k_max (0,2 λ* < ${f3(cut / lam)} λ*) bande (${(100 * str.dentro).toFixed(1)}% dentro le colonne, scarto ${Math.sqrt(str.varianza).toExponential(1)}), nel corpo largo due dimensioni (${(100 * lar.dentro).toFixed(0)}% e ${(100 * lar.dentroRighe).toFixed(0)}%)`); }
}

// ---------------- B. LA VISTA
{ const par = { d: 2 * dc, ell: 4e-5, L: 0.02, W: 0.01 }, P = pelle('vita prova B 1', par, 2e-4), Q = pelle('vita prova B 1', par, 2e-4), Z = pelle('vita prova B 2', par, 2e-4);
  const v = P.campiona(0.0071, 0.0043), w = Q.campiona(0.0071, 0.0043); let dif = 0; for (let i = 0; i < 50; i++) dif += Math.abs(P.campiona(i * 3.7e-4, 0.005) - Z.campiona(i * 3.7e-4, 0.005));
  ok(v === w && dif > 0.5, `vista pura: stesso indirizzo stesso valore (${v.toFixed(6)}); un altro indirizzo dà un altro disegno (scarto sommato ${dif.toFixed(2)}); regime «${P.regime}»`);
  let peggio = 0; for (const z of [1e-4, 4e-4, 1.6e-3]) { const G = pelle('vita prova B 1', par, 2 * z), F = pelle('vita prova B 1', par, z); for (let i = 0; i < 20; i++) { const x = 0.002 + i * 7.9e-4, y = 0.0025 + (i % 5) * 1.1e-3, m4 = (F.campiona(x - z / 2, y - z / 2) + F.campiona(x + z / 2, y - z / 2) + F.campiona(x - z / 2, y + z / 2) + F.campiona(x + z / 2, y + z / 2)) / 4; peggio = Math.max(peggio, Math.abs(G.campiona(x, y) - m4)); } }
  const tutto = pelle('vita prova B 1', par, 1).campiona(0.01, 0.005); ok(peggio < 1e-9 && Math.abs(tutto - P.media) < 1e-9, `a zoom basso la media, non un campione: pixel grosso − media dei 4 figli ≤ ${peggio.toExponential(1)}; un pixel che copre tutto = media ${P.media.toFixed(4)}`);
  const pic = pelle('vita prova B 3', { ...par, L: 1e-4, W: 1e-4 }, 1e-5), cod = pelle('vita prova B 4', { ...par, L: 0.012, W: 1e-4 }, 1e-5); // prima stesura: W = 0,22 mm, più largo del taglio (0,12 mm): errore del test, corretto
  ok(pic.regime === 'uniforme' && cod.regime.startsWith('bande'), `regola di scala nella vista: corpo di 0,1 mm (λ* = ${f3(P.lin.lambda * par.ell * 1e3)} mm) «${pic.regime}», coda 12 × 0,1 mm «${cod.regime}»`); }

// ---------------- C. LUCE E ACQUA
{ const E = irradianza(0.7, 1, 1); ok(Math.abs(E / Math.PI - 1) < 1e-3, `quadratura: radianza uniforme → E = π (${(E / Math.PI).toFixed(5)} π)`);
  const w4 = acqua(420, 0), w6 = acqua(600, 0); ok(Math.abs(w4.a - 0.00454) < 1e-9 && w6.a > 40 * w4.a, `Pope e Fry 1997: a(420) = ${w4.a} m⁻¹, a(600) = ${w6.a} m⁻¹; c(500, acqua pura) = ${acqua(500, 0).c.toFixed(4)} m⁻¹`);
  const amb5 = ambiente({ z: 5 }), B = cilindro({ amb: amb5 }), m = new Float64Array(B.ncelle).fill(0.5), R = (a) => distanzaRilevazione(B, m, a, { grad: false }).R, r5 = R(amb5), r60 = R(ambiente({ z: 60 })), r150 = R(ambiente({ z: 150 })), rpura = R(ambiente({ z: 5, cp: 0 })), rcosta = R(ambiente({ z: 5, cp: 1 }));
  ok(r5 > r60 && r60 > r150 && rpura > r5 && r5 > rcosta, `distanza di rilevazione di un cilindro grigio di 2 cm: 5 m ${f3(r5)} m, 60 m ${f3(r60)} m, 150 m ${f3(r150)} m (soglia ${f3(amb5.T0)} → ${f3(ambiente({ z: 150 }).T0)}); acqua pura ${f3(rpura)} m, costa torbida ${f3(rcosta)} m`);
  console.log(`      occhio del predatore (occhio.vede): Δρ = ${(amb5.drho * 180 / Math.PI).toFixed(3)}°, fotoni per elemento a 5 m: ${amb5.N.toExponential(2)}`); }

// ---------------- D. LA NECESSITÀ
{ // D1 derivate
  const amb = ambiente({ z: 5 }), B = cilindro({ amb }), m = Float64Array.from({ length: B.ncelle }, (_, i) => 0.3 + 0.4 * i / B.ncelle), r = distanzaRilevazione(B, m, amb), e = 1e-3; let peggio = 0;
  for (const k of [1, 6, 11, 17]) { const a = m.slice(), b = m.slice(); a[k] += e; b[k] -= e; const fd = (distanzaRilevazione(B, a, amb, { grad: false }).R - distanzaRilevazione(B, b, amb, { grad: false }).R) / (2 * e); peggio = Math.max(peggio, Math.abs(fd - r.g[k]) / (Math.abs(fd) + 1e-3)); }
  const at = ambiente({ z: 5, cp: 1, trama: 0.3 }), E = ellisse({ h: 2e-3 }), s = serie('vita prova D1', 'vita/colore/pigmento'), me = Float64Array.from({ length: E.ncelle }, (_, k) => 0.5 + 0.3 * (2 * s(k) - 1)), re = distanzaRilevazione(E, me, at);
  for (const k of [5, 200, 480, 900]) { const a = me.slice(), b = me.slice(); a[k] += e; b[k] -= e; const fd = (distanzaRilevazione(E, a, at, { grad: false }).R - distanzaRilevazione(E, b, at, { grad: false }).R) / (2 * e); peggio = Math.max(peggio, Math.abs(fd - re.g[k]) / (Math.abs(fd) + 1e-4)); }
  ok(peggio < 1e-3, `dR*/dm esatta contro differenze centrali (cilindro; ellisse su sfondo a trama con contorno): scarto relativo massimo ${peggio.toExponential(2)}`); }
for (const [Qh, passi] of [[30, 150], [10, 120], [100, 120]]) { // D2
  const amb = ambiente({ z: 5, Qh }), B = cilindro({ amb }), rw = VISTA.rhoBianco, rb = VISTA.rhoNero, rho = (x) => rw - (rw - rb) * x;
  let unif = Infinity, mu = 0; for (let i = 0; i <= 10; i++) { const R = distanzaRilevazione(B, new Float64Array(B.ncelle).fill(i / 10), amb, { grad: false }).R; if (R < unif) { unif = R; mu = i / 10; } }
  const o = ottimizzaPigmento(B, amb, { m0: new Float64Array(B.ncelle).fill(0.5), passi }), r = Array.from(o.m, rho), th = Array.from(B.theta), n = r.length;
  const media = (a, b) => { let s = 0, c = 0; th.forEach((t, k) => { if (t >= a && t < b) { s += r[k]; c++; } }); return s / c; }, dorso = media(0, Math.PI / 4), fianco = media(Math.PI / 2 - 0.3, Math.PI / 2 + 0.3), ventre = media((3 * Math.PI) / 4, Math.PI);
  let dev = 0, c = 0; th.forEach((t, k) => { if (t < Math.PI / 4) { dev += Math.abs(r[k] / riflettanzaNulla(t, Qh) - 1); c++; } }); dev /= c;
  const fattib = th.filter((t) => riflettanzaNulla(t, Qh) <= rw).length;
  ok(dorso < fianco && fianco < ventre && dev < 0.25 && o.R < 0.75 * unif, `Qh = ${Qh}: controombreggiatura EMERSA: ρ dorso ${dorso.toFixed(3)} < fianco ${fianco.toFixed(3)} < ventre ${ventre.toFixed(3)}; quarto dorsale entro ${(100 * dev).toFixed(1)}% dalla ρ che annulla il contrasto (Thayer); R* ${f3(o.R)} m contro ${f3(unif)} m del miglior uniforme (m = ${mu})`);
  console.log(`      riflettanza che annulla il contrasto: dorso ${riflettanzaNulla(0, Qh).toFixed(3)}, fianco ${riflettanzaNulla(Math.PI / 2, Qh).toFixed(3)}, ventre ${riflettanzaNulla(Math.PI, Qh).toFixed(3)}; fattibile (≤ ρ bianco ${rw}) in ${fattib}/${n} fasce: il ventre lambertiano non basta`);
  if (Qh === 30) console.log(`      emersa (θ°: ρ / ρ nulla): ${th.map((t, k) => `${(t * 180 / Math.PI).toFixed(0)}: ${r[k].toFixed(2)}/${Math.min(9.99, riflettanzaNulla(t, Qh)).toFixed(2)}`).join('  ')}`); }
{ // D3 Cuthill come controllo, D4 emersione
  const amb = ambiente({ z: 5, cp: 1, trama: 0.3 }), B = ellisse({ h: 1e-3 }), R = (m) => distanzaRilevazione(B, m, amb, { grad: false }).R; let tutti = true; const righe = [];
  for (const p of [0.004, 0.008, 0.016]) { const P = pelle('vita prova D3', { d: 2 * dc, ell: p / lineare({ d: 2 * dc }).lambda, L: 0.12, W: 0.07 }, B.h / 4), v = B.pos.map(([x, y]) => P.campiona(x + 0.06, y + 0.035)), mE = Float64Array.from(v, (s) => (s > 0.5 ? 1 : 0)), q = mE.reduce((a, b) => a + b) / mE.length;
    const vi = v.map((s, k) => (B.bordo[k] > p / 2 ? s : -1)).sort((a, b) => b - a), t = vi[Math.round(q * v.length)], mI = Float64Array.from(v, (s, k) => (B.bordo[k] > p / 2 && s > t ? 1 : 0)), rE = R(mE), rI = R(mI), sg = (rI * Math.tan(amb.drho)) / 2.355;
    if (p >= sg && p <= 4 * sg) tutti = tutti && rE < 0.9 * rI; righe.push(`p ${p * 1e3} mm (${(p / sg).toFixed(1)} σ): bordo ${f3(rE)} m, dentro ${f3(rI)} m`); }
  ok(tutti, `disruptiva (Cuthill 2005) come controllo: macchie sul bordo contro le stesse dentro, a pari pigmento — ${righe.join('; ')}`);
  const Bg = ellisse({ h: 2e-3 }), s = serie('vita prova D4', 'vita/colore/pigmento'), o = ottimizzaPigmento(Bg, amb, { m0: Float64Array.from({ length: Bg.ncelle }, (_, k) => 0.5 + 0.2 * (2 * s(k) - 1)), passi: 150 });
  const mu = o.m.reduce((a, b) => a + b) / o.m.length; let vb = 0, nb = 0, vd = 0, nd = 0; o.m.forEach((x, k) => { if (Bg.bordo[k] < 0.004) { vb += (x - mu) ** 2; nb++; } else { vd += (x - mu) ** 2; nd++; } });
  const un = distanzaRilevazione(Bg, new Float64Array(Bg.ncelle).fill((VISTA.rhoBianco - Bg.rhoSfondo) / (VISTA.rhoBianco - VISTA.rhoNero)), amb, { grad: false }).R;
  ok(vb / nb > vd / nd, `disruptiva EMERSA? varianza del pigmento entro 4 mm dal bordo ${(vb / nb).toFixed(4)} contro dentro ${(vd / nd).toFixed(4)}; R* ${f3(o.storia[0])} → ${f3(o.R)} m (uniforme abbinato allo sfondo ${f3(un)} m)`); }
console.log(rossi ? `${rossi} ROSSI` : 'ok colore');
process.exit(rossi ? 1 : 0);
