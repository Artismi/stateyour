// test_vita_forma_animali.mjs — dossier 17, passo 2: forma data massa e gravità. Tolleranze fissate prima.
import { ema, sforzoRelativo, forma, velocitaAndatura, M_SAT } from '../src/vita/forma_animali.js';
let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. EMA contro Biewener 2005 fig. 3: a 1 kg 0,27; a 100 kg 0,27·100^0,25 = 0,854 (entro 3%, la media delle bande 0,24–0,26)
prova('EMA (Biewener 2005)', Math.abs(ema(1) - 0.27) < 1e-12 && Math.abs(ema(100) / 0.854 - 1) <= 0.03, `${ema(1)}, ${ema(100).toFixed(3)}`);
// 2. sforzo costante fra 0,04 e 300 kg entro ×1,4 (Biewener: «fairly constant»; 0,28 − 0,25 = 0,03 su quattro decadi dà al più ×1,32)
{ const v = [0.04, 1, 30, 300].map((M) => sforzoRelativo(M)), r = Math.max(...v) / Math.min(...v); prova('sforzo ~costante 0,04–300 kg', r <= 1.4, `rapporto max/min ${r.toFixed(3)}`); }
// 3. oltre la saturazione: un animale di 5000 kg (elefante) ha ossa più tozze e niente fase aerea; uno di 100 kg sì
{ const e = forma(5000), c = forma(100); prova('elefante in potenza: ossa tozze, nessuna fase aerea, arti colonnari', !e.faseAerea && e.robustezza > 1 && e.arti === 'colonnari' && c.faseAerea, `robustezza ${e.robustezza.toFixed(3)}, sforzo ×${e.sforzo.toFixed(2)}`); }
// 4. gravità: con g doppia lo sforzo raddoppia esattamente; la massa alla quale si perde la fase aerea scende
{ const r = sforzoRelativo(50, { g: 19.62 }) / sforzoRelativo(50); prova('gravità: sforzo ∝ g', Math.abs(r - 2) < 1e-12 && !forma(100, { g: 19.62 }).faseAerea, r.toString()); }
// 5. Froude: passo–trotto per h = 1 m sulla Terra a √(0,5·9,81) = 2,215 m/s
prova('Froude', Math.abs(velocitaAndatura(1).passoTrotto - Math.sqrt(4.905)) < 1e-12, velocitaAndatura(1).passoTrotto.toFixed(3));
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
