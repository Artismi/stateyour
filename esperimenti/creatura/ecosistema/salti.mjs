// node salti.mjs stella:pianeta ...: quante nicchie diverse abitano davvero le specie, quando la nicchia stessa evolve lungo l'albero
// (tratti.js, salti) e quando no (ritmo 0). Le specie si scelgono a caso tra tutte (indirizzi uniformi), 300 per pianeta.
import * as CO from '../../../src/camera/cosmo.js'; import { biosferaIntera } from '../../../src/vita/biosfera.js'; import { serie } from '../../../src/camera/eredita.js';
const quante = +(process.env.QUANTE ?? 300);
for (const sp of process.argv.slice(2)) {
  const [s, p] = sp.split(':').map(Number), S = CO.sistema(1, 0, s), P = S.pianeti.find((x) => x.id === p), L = `cosmo 1/galassia 0/stella ${s}/pianeta ${p}`;
  const rami = { [`${L}/vita/abiogenesi`]: 1, [`${L}/vita/fotosintesi_ossigenica`]: 1 };
  console.log(`\n${L}`);
  for (const ritmo of [0, 0.01]) {
    const t0 = Date.now(), b = biosferaIntera(P, S.stella, L, { rami, chiave: { cosmo: 1, galassia: 0, stella: s, pianeta: p }, ritmo });
    if (!b.quante) { console.log('  nessuna specie:', b.perche.at(-1)); break; }
    const t1 = Date.now();
    // le specie a caso: metà uniformi tra tutte (dominano le nicchie piccole e piene), metà uniformi tra le nicchie (poi a caso dentro)
    const u = serie(L, 'esperimento salti'), ids = Array.from({ length: quante }, (_, k) => { if (k % 2 === 0) return Math.floor(u(2 * k) * b.quante); const n = b.nicchie[Math.floor(u(2 * k) * b.nicchie.length)]; return n.da + Math.floor(u(2 * k + 1) * n.specie); });
    const forme = [], conta = new Map(), cambiate = { si: 0, no: 0 }, lati = [], esempi = [];
    for (const j of ids) { const x = b.specie(j); conta.set(x.oggi, (conta.get(x.oggi) ?? 0) + 1); (x.zona === b.nicchie.findIndex((n) => j >= n.da && j <= n.a) ? cambiate.no++ : cambiate.si++); forme.push(x); lati.push(Math.log10(x.corpo.raggio)); if (esempi.length < 12 && x.oggi !== x.nicchia) esempi.push(x); }
    const m = lati.reduce((a, c) => a + c) / lati.length, sdl = Math.sqrt(lati.reduce((a, c) => a + (c - m) ** 2, 0) / lati.length);
    console.log(`  ritmo ${ritmo}/Ma: ${b.quante.toExponential(2)} specie, ${b.nicchie.length} nicchie (ognuna regge almeno una specie); su ${quante} specie a caso ne abitano ${conta.size} diverse, ${cambiate.si} vivono fuori dalla nicchia d'origine; taglia: scarto ${sdl.toFixed(2)} decadi (${((t1 - t0) / 1e3).toFixed(0)} s comunità, ${((Date.now() - t1) / 1e3).toFixed(0)} s specie)`);
    console.log('    le più abitate:', [...conta.entries()].sort((a, c) => c[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} (${v})`).join('; '));
    // gli infiniti ottimi: dentro la stessa nicchia di oggi, quanto variano le proporzioni (ln lungo/largo) e i tessuti
    const perZ = new Map(); for (const x of forme) { if (!perZ.has(x.oggi)) perZ.set(x.oggi, []); perZ.get(x.oggi).push(x); }
    const sd = (v) => { const m = v.reduce((a, c) => a + c, 0) / v.length; return Math.sqrt(v.reduce((a, c) => a + (c - m) ** 2, 0) / v.length); };
    const dentro = [...perZ.values()].filter((v) => v.length >= 5), pr = dentro.map((v) => sd(v.map((x) => x.caratteri['ln lungo/largo']))), mu = dentro.map((v) => sd(v.map((x) => x.caratteri.contrae))), mo = dentro.map((v) => v.filter((x) => x.corpo.modo === 'nuota').length / v.length).filter((f) => f > 0 && f < 1).length;
    if (dentro.length) console.log(`    dentro una nicchia (${dentro.length} con ≥5 specie): scarto di ln lungo/largo ${(pr.reduce((a, c) => a + c) / pr.length).toFixed(2)}, del muscolo (logit) ${(mu.reduce((a, c) => a + c) / mu.length).toFixed(2)}; nicchie dove alcune nuotano e altre stanno ferme: ${mo}`);
    // il posto: specie attese per nicchia (posto/Σ) contro quelle trovate tra le scelte uniformi
    { const uni = forme.filter((_, k) => k % 2 === 0), tot = b.quante, att = b.nicchie.map((n) => n.specie / tot), tro = b.nicchie.map((n) => uni.filter((x) => x.oggi === n.nome).length / uni.length), ord = att.map((a, k) => [a, tro[k], b.nicchie[k].nome]).sort((p, q) => q[0] - p[0]).slice(0, 5);
      console.log('    posto contro trovate (prime 5 per posto):', ord.map(([a, t, n]) => `${n} ${a.toFixed(3)}/${t.toFixed(3)}`).join('; ')); }
    for (const x of esempi) { const c = x.corpo; console.log(`    specie ${x.j}: nata in ${x.nicchia}, oggi ${x.oggi}, livello ${x.livello.toFixed(1)}, ${x.salti} salti sul suo ultimo ramo — ${c.modo}, ${c.lungo}×${c.largo}×${c.alto} mm, luce ${c.luce} bocca ${c.bocca}`); }
  }
}
