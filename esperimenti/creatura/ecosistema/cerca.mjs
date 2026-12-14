// node cerca.mjs [da] [a]: i pianeti con acqua liquida delle stelle da…a (galassia 0, cosmo 1) e il fosforo del loro mare
import * as CO from '../../../src/camera/cosmo.js'; import { fosforoDelPianeta, mareDelPianeta, K_TERRA } from '../../../src/vita/biosfera.js';
const [da = 0, a = 60] = process.argv.slice(2).map(Number);
for (let s = da; s < a; s++) { const S = CO.sistema(1, 0, s); for (const P of S.pianeti) if (P.clima?.acqua === 'liquida' && P.composizione) {
  const fo = fosforoDelPianeta(P, { cosmo: 1, galassia: 0, stella: s, pianeta: P.id }), K = fo.mol * 106 * fo.rho;
  console.log(`stella ${s} pianeta ${P.id}: ${(P.clima.T - 273.15).toFixed(0)} °C, stella ${(P.Tstella ?? 0).toFixed(0)} K, pH ${fo.pH?.toFixed?.(1)}, fosforo ${fo.mol.toPrecision(2)} mol/kg (${fo.limite}), alghe al più ${(K / K_TERRA).toPrecision(2)} della Terra`); } }
