// M1 (dossier 15 §5): (a) regola di Schreinemakers: ogni campo stabile è sotto 180° attorno al punto triplo (in unità
// °C e kbar scalate con la pendenza media, invariante per la condizione: le pendenze sono monotone); verificata come:
// pendenza Ky=Sil > pendenza Ky=And (campo della cianite convesso), e la retta And=Sil ha pendenza negativa.
// (b) il vincolo di Ballachulish (645 ± 20 °C, 3,0 ± 0,4 kbar, Pattison 1992) cade sulla curva And=Sil entro l'errore.
import { alluminosilicato, PATTISON as d } from '../src/dinamica/metamorfismo.js';
const a = d.kySil > d.kyAnd && d.andSil < 0;
const Pb = d.P + d.andSil * (645 - d.T), b = Math.abs(Pb - 3.0) <= 0.4;
const c = alluminosilicato(400, 8) === 'cianite' && alluminosilicato(450, 2) === 'andalusite' && alluminosilicato(750, 5) === 'sillimanite';
console.log(`M1 Schreinemakers ${a} Ballachulish P=${Pb.toFixed(2)} ${b} campi ${c} ${a && b && c ? 'PASSA' : 'FALLISCE'}`);
if (!(a && b && c)) process.exit(1);
