// La comunità senza gilde (comunita.js): le previsioni C1–C5 sono scritte nell'intestazione del modulo, prima di calcolare.
import { comunita } from '../src/vita/comunita.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const ricco = comunita({ I: 400, T: 288, Ptot: 2e-3 }), povero = comunita({ I: 400, T: 288, Ptot: 2e-4 }), buio = comunita({ I: 0, T: 288, Ptot: 2e-3 });
const tot = (c) => c.B.reduce((a, b) => a + b, 0), vivi = (c) => c.vivi.filter((v) => v.B > 1e-6);
ok([ricco, povero, buio].every((c) => Math.abs(c.P / c.Ptot - 1) < 1e-9), `C1 il fosforo si conserva: ${[ricco, povero, buio].map((c) => (c.P / c.Ptot - 1).toExponential(1)).join(', ')}`);
ok(!buio.vivi.some((v) => v.phiL > 0 && !v.mangia) && tot(buio) < 1e-3 * tot(ricco), `C2 al buio non resta chi vive di luce, e la biomassa è ${(tot(buio) / tot(ricco)).toExponential(1)} di quella con la luce`);
for (const [nome, c] of [['ricco', ricco], ['povero', povero]]) {
  const v = vivi(c), m = v.map((x) => x.massa), decadi = Math.log10(Math.max(...m) / Math.min(...m));
  const luce = v.filter((x) => x.phiL > 0 && !x.mangia), mangiaLuce = v.filter((x) => x.mangia && luce.some((l) => Math.abs(Math.log(x.massa / l.massa) - Math.log(1000)) < 3.3)), mangiaQuelli = v.filter((x) => x.mangia && mangiaLuce.some((l) => Math.abs(Math.log(x.massa / l.massa) - Math.log(1000)) < 3.3));
  ok(decadi >= 4 && luce.length && mangiaLuce.length && mangiaQuelli.length, `C3 ${nome}: i vivi coprono ${decadi.toFixed(1)} decadi di massa; ${luce.length} vivono di luce, ${mangiaLuce.length} li mangiano, ${mangiaQuelli.length} mangiano quelli`);
  const piccolo = v.reduce((a, b) => (b.massa < a.massa ? b : a)), grande = v.reduce((a, b) => (b.massa > a.massa ? b : a));
  ok(!piccolo.mangia && grande.mangia, `C4 ${nome}: il più piccolo (${(piccolo.raggio * 1e6).toPrecision(2)} µm) non mangia altri, il più grande (${(grande.raggio * 1e3).toPrecision(2)} mm) mangia`);
}
const top = (c) => Math.max(...vivi(c).map((x) => x.massa));
ok(tot(ricco) > tot(povero) && top(ricco) > top(povero), `C5 più fosforo, più biomassa (${tot(ricco).toPrecision(2)} contro ${tot(povero).toPrecision(2)} mol C/m³) e un corpo più grande in cima (${top(ricco).toExponential(1)} contro ${top(povero).toExponential(1)} mol C)`);
for (const [nome, c] of [['ricco', ricco], ['povero', povero]]) console.log(`  (${nome}: livello trofico più alto ${Math.max(...vivi(c).map((x) => x.livello)).toFixed(2)}; per taglia ${[...new Set(vivi(c).map((x) => x.k))].map((k) => vivi(c).find((x) => x.k === k)).map((x) => (x.raggio * 1e6).toPrecision(2) + ' µm L' + x.livello.toFixed(1)).join(', ')})`);
process.exit(rossi ? 1 : 0);
