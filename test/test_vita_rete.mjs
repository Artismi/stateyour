// Prova della rete del mare (dossier 25_rete.md): il mondo microscopico e la creatura si scambiano cibo, ossigeno e scarti.
// Bande fissate PRIMA di misurare, dalla letteratura citata; non si allargano.
import { reteDelMare, condizioniCreatura, viscositaMare } from '../src/vita/rete.js';
let ok = 0, ko = 0;
const prova = (n, c, d) => { if (c) ok++; else ko++; console.log((c ? 'PASSA ' : 'NON PASSA ') + n + ' — ' + d); };
const tutto = { eucarioti: true, animali: true };
const R = reteDelMare({ T: 288, pO2: 0.21, ...tutto });

// 1. Il carbonio sciolto che arriva ai batteri, come quota della produzione primaria: 0,3–0,6 [R: Ducklow 2000; del Giorgio e Cole 1998]
prova('1 carbonio ai batteri', R.dalPlancton.quotaDOC >= 0.3 && R.dalPlancton.quotaDOC <= 0.6, `quota ${R.dalPlancton.quotaDOC.toFixed(3)} della NPP`);
// 2. Biomassa dei copepodi nello strato rimescolato: 1–50 mg C/m³ [R: Hernández-León e Ikeda 2005; O'Brien 2005]
const bc = R.copepodi.biomassa * 1e3;
prova('2 copepodi', bc >= 1 && bc <= 50, `${bc.toFixed(2)} mg C/m³`);
// 3. La creatura vive nel mare (prede sopra R*) e la sua densità sta fra 10⁻³ e 1 per m³ [R: larve di pesce, Houde 2008]
prova('3 creatura vive', R.creatura.vive && R.creatura.densita >= 1e-3 && R.creatura.densita <= 1, `prede ${(R.creatura.prede * 1e3).toPrecision(3)} mg C/m³, R* ${(R.creatura.Rstar * 1e3).toPrecision(3)}, ${R.creatura.densita.toPrecision(3)} per m³`);
// 4. Pellet fecali sospesi nello strato: 0,1–1000 per litro [R: Turner 2002]
prova('4 pellet', R.versoIlMare.pelletPerLitro >= 0.1 && R.versoIlMare.pelletPerLitro <= 1000, `${R.versoIlMare.pelletPerLitro.toPrecision(3)} per L`);
// 5. Batteri nello stomaco di una creatura: 10³–10⁸ [R: larve di pesce zebra 10⁴–10⁵, Rawls et al. 2004; pesci adulti 10⁷–10¹¹/g, Nayak 2010]
const sb = R.creatura.stomaco;
prova('5 flora dello stomaco', sb.cellule >= 1e3 && sb.cellule <= 1e8, `${sb.cellule.toPrecision(3)} batteri, ${(sb.anossico * 100).toFixed(0)}% anossico`);
// 6. Gli animali cambiano il mare: con loro più nitrificanti (ammonio escreto) e il microbioma diverso da quello senza
const S = reteDelMare({ T: 288, pO2: 0.21, eucarioti: true, animali: false });
const nit = (r) => r.microbioma.gilde.find((g) => g.chiave === 'nitrosanti')?.perUnita ?? 0;
prova('6 gli animali nutrono i nitrificanti', nit(R) > nit(S) && R.versoIlMare.ammonio > S.versoIlMare.ammonio, `nitrosanti ${nit(R).toPrecision(3)} contro ${nit(S).toPrecision(3)} per mL`);
// 7. Al sedimento della piattaforma (50 m, NPP 300 g C m⁻² a⁻¹ [R: Wollast 1998]) arrivano 50–200 g C m⁻² a⁻¹ [R: Middelburg 2019], la banda del luogo
const C = reteDelMare({ T: 288, pO2: 0.21, ...tutto, NPP: 300, fondo: 50 });
prova('7 al sedimento', C.versoIlMare.alFondo >= 50 && C.versoIlMare.alFondo <= 200, `${C.versoIlMare.alFondo.toFixed(1)} g C m⁻² a⁻¹`);
// 8. Dal pianeta alla creatura: con l'aria di oggi l'ossigeno è 0,8–1,3 volte quello del modello (0,25 mol/m³); viscosità a 15 °C 1,1–1,3 mPa·s [R: Sharqawy et al. 2010]
const cc = condizioniCreatura({ T: 288, pO2: 0.206 });
prova('8 condizioni dal pianeta', cc.O2 >= 0.8 && cc.O2 <= 1.3 && viscositaMare(288) >= 1.1e-3 && viscositaMare(288) <= 1.3e-3, `O2 ×${cc.O2.toFixed(2)}, μ ${(viscositaMare(288) * 1e3).toFixed(3)} mPa·s`);
// 9. Senza ossigeno né eucarioti, niente animali: la creatura non c'è
const A = reteDelMare({ T: 288, pO2: 1e-6, eucarioti: false, animali: true });
prova('9 senza ossigeno nessuna creatura', !A.creatura.vive && A.creatura.densita === 0, `vive ${A.creatura.vive}`);
// 10. Determinismo
prova('10 determinismo', JSON.stringify(reteDelMare({ T: 288, pO2: 0.21, ...tutto })) === JSON.stringify(R), 'identico');
// 11. Con la spesa e la resa del modello della creatura (calcolata nel mare del pianeta, esperimenti/rete), l'R* della rete è l'R del modello entro l'1%
const da = JSON.parse((await import('node:fs')).readFileSync(new URL('../esperimenti/rete/creatura_2_pianeta.json', import.meta.url)));
const Mm = reteDelMare({ T: da.condizioni.T, pO2: 0.206, ...tutto, creatura: { da } });
prova('11 la rete e la creatura dicono lo stesso R*', Math.abs(Mm.creatura.Rstar / 12.011 / da.R - 1) < 0.01, `rete ${(Mm.creatura.Rstar / 12.011).toPrecision(3)}, modello ${da.R.toPrecision(3)} mol C/m³; prede ${(Mm.creatura.prede / 12.011).toPrecision(3)}: vive ${Mm.creatura.vive}`);
// 12. La produzione del mare di un pianeta del catalogo (dalla risalita, dal termoclino e dalla luce di mare.js): mediana fra 30 e
// 300 g C m⁻² a⁻¹ [R: Behrenfeld e Falkowski 1997, media della Terra ~140] e più alta dove l'acqua sale che dove scende
{ const { mareDelSeme } = await import('../esperimenti/rete/sandbox_pianeta.mjs'); const M = mareDelSeme(1), v = M.npp.filter((x) => x >= 0).sort((a, b) => a - b), med = v[v.length >> 1];
  const su = M.npp.filter((x, c) => x >= 0 && M.w[c] > 0), giu = M.npp.filter((x, c) => x >= 0 && M.w[c] < 0), avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  prova('12 produzione del mare', med >= 30 && med <= 300 && avg(su) > avg(giu), `mediana ${med.toFixed(0)}; dove sale ${avg(su).toFixed(0)}, dove scende ${avg(giu).toFixed(0)} g C m⁻² a⁻¹; limitata dalla luce nel ${(100 * M.luce).toFixed(0)}% del mare`); }
console.log(`\n${ok} passano, ${ko} no`);
if (ko) process.exitCode = 1;
