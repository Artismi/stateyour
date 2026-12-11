// lavoratore.js — in sottofondo: genoma (ed eventuali tagli) → corpo, nuoto, bocche, strati
const gaussiano = (u, k) => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k + 1));
self.onmessage = (e) => {
  const m = e.data; let p = null, gen = m.gen;
  if (m.pelle) { self.postMessage({ id: m.id, pelle: pellicola(m.pelle) }); return; }
  try {
    if (m.seme) { // corpo a caso: il primo della serie che sta in vasca (stesse soglie dei capostipiti)
      for (let k = 0; k < 400 && !p; k++) {
        const u = M.serie(`${m.seme}/${k}`, 'vita/sviluppo/fondatore'); gen = Float64Array.from({ length: M.NGEN_MOTO_SV + 6 + M.NGEN_VISTA + M.NGEN_TUBO }, (_, i) => gaussiano(u, i)); M.toppaPiatta().forEach((x, i) => { gen[M.NGEN_MOTO_SV + 18 + i] = x; }); // la vista di un corpo a caso parte dalla macchia piatta
        for (let j = 0; j < 12; j++) gen[j * 9 + 3] = 0; // destra e sinistra uguali alla nascita della stirpe: distinguerle è una mutazione
        const sv = cresci(M, gen), es = sv.gemme.filter((x) => x.verso > 0 && !x.interna), L = Math.abs(sv.gemme[0].st.at(-1).c[0]);
        if (es.length < 3 || es.reduce((s, x) => s + x.segmenti, 0) > 30 || L < 0.01 || L > 0.12 || sv.massa > 0.1 || sv.massa < 5e-4) continue;
        p = prepara(M, gen); if (p && !p.tubo?.regge) p = null; // chi non può nutrirsi non arriva in vasca
      }
    } else {
      if (m.muta) { const u = M.serie(m.muta, 'vita/vasca/mutazione'); gen = Float64Array.from(gen, (x, i) => x + 0.1 * gaussiano(u, i)); }
      p = prepara(M, gen, m.tagli ?? null);
    }
  } catch (x) { self.postMessage({ id: m.id, p: null, errore: String(x) }); return; }
  self.postMessage({ id: m.id, p, gen, pelle: p && !m.tagli ? pellicola(p) : null });
};
