const M = await import('../src/vita/anatomia.js');
const out = [];
for (let k = 0; k < 12; k++) {
  const g = M.genomaCasuale(`cosmo 1/prova anatomia/${k}`), an = M.anatomia(g);
  const P = M.primitive(an).map((p) => [...p.slice(0, 8).map((v) => +(v * 1e3).toFixed(3)), p[8]]);
  const coppie = new Set(an.tubi.filter((t) => t.livello).map((t) => t.nome.split('/')[0].replace(/ (sinistro|destro)$/, ''))).size;
  out.push({ N: an.N, L: +(an.L * 1e3).toFixed(0), m: an.massa, rho: an.densita, osso: an.perTessuto.osso / an.massa, mus: an.perTessuto.muscolo / an.massa, coppie, tinta: ((g[0] * 997) % 360 + 360) % 360, P });
}
const fs = await import('node:fs'); fs.writeFileSync('anat.json', JSON.stringify(out)); console.log(fs.statSync('anat.json').size, out.map((o) => o.coppie).join(','));
