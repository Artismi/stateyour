// test_vita_animali.mjs — dossier 17, passo 1: massa massima possibile (Burness 2001) e densità (Damuth 1981).
// Tolleranze fissate prima del codice. node strumenti/nodo.cjs test/test_vita_animali.mjs
import { tagliaPossibile, densita } from '../src/vita/animali.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. le equazioni riproducono i coefficienti pubblicati: a A = 1 km² la massa è l'intercetta, a A = 10⁶ è c·10^(6b) (esatto entro 10⁻¹²)
{
  const e = tagliaPossibile({ areaTerra: 1 }).massa, f = tagliaPossibile({ areaTerra: 1e6 }).massa;
  prova('Burness: coefficienti degli erbivori endotermi', Math.abs(e - 0.47) < 1e-12 && Math.abs(f / (0.47 * 1e6 ** 0.52) - 1) < 1e-12, `${e}, ${f.toFixed(1)} kg`);
}
// 2. ordine fra i gruppi a pari area (riassunto di Burness): erbivoro endotermo > carnivoro ectotermo > carnivoro endotermo
{
  const L = { areaTerra: 1e6 }, h = tagliaPossibile(L).massa, ce = tagliaPossibile(L, { dieta: 'carnivoro', termia: 'ectotermo' }).massa, cn = tagliaPossibile(L, { dieta: 'carnivoro' }).massa;
  prova('ordine dei gruppi a pari area', h > ce && ce > cn, `${h.toFixed(0)} > ${ce.toFixed(0)} > ${cn.toFixed(0)} kg`);
}
// 3. prova d'insieme: Terra oggi, Africa (area ≈ 3,04·10⁷ km² [R]): la massa del più grande erbivoro terrestre sta fra 10³ e 10⁴ kg
{
  const m = tagliaPossibile({ areaTerra: 3.037e7, ambiente: 'terra' }).massa;
  prova('Africa: erbivoro più grande fra 10³ e 10⁴ kg', m >= 1e3 && m <= 1e4, `${m.toFixed(0)} kg (linea centrale; la banda di dispersione non è ancora letta)`);
}
// 4. ambienti e gruppi non coperti: null con il perché, mai un numero inventato
{
  const a = tagliaPossibile({ areaTerra: 1e6, ambiente: 'mare' }), b = tagliaPossibile({ areaTerra: 1e6 }, { termia: 'ectotermo' });
  prova('non coperto → null', a.massa === null && b.massa === null && a.perche && b.perche);
}
// 5. Damuth: la linea centrale è log D = −0,75·log W(g) + 4,23 (esatto entro 10⁻¹²); la centrale cade nella banda delle comunità
//    per 0,01–5000 kg; la banda si allarga verso le masse grandi (pendenze diverse)
{
  const d = densita(1), att = Math.pow(10, -0.75 * 3 + 4.23);
  let dentro = true; for (const M of [0.01, 0.1, 1, 10, 100, 1000, 5000]) { const x = densita(M); if (!(x.centrale >= x.banda[0] && x.centrale <= x.banda[1])) dentro = false; }
  const e = densita(4000);
  prova('Damuth: linea centrale e banda delle comunità', Math.abs(d.centrale / att - 1) < 1e-12 && dentro, `1 kg: ${d.centrale.toFixed(1)} /km²; 4 t: ${e.centrale.toFixed(3)} /km² (banda ${e.banda[0].toExponential(1)}–${e.banda[1].toExponential(1)})`);
}
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
