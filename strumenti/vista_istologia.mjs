// vista_istologia.mjs — VISTA ISTOLOGICA del muscolo (prototipi 22a–22b): sezione trasversale, una fibra da vicino, un tratto
// longitudinale con i sarcomeri. Funzione pura dei conti di src/vita/istologia.js (regola 4).
// I COLORI SONO CONVENZIONALI (ematossilina ed eosina, come in un vetrino), NON FOTOREALISTICI: la resa fisica è il prototipo 22g.
// Uso: node strumenti/vista_istologia.mjs [uscita.png]   (serve Playwright col Chromium preinstallato)
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
const uscita = process.argv[2] ?? 'research_notes/Vita/immagini/6_istologia_muscolo.png', ind = 'cosmo 1/prova istologia';
const P = I.progettoMuscolo({ domanda: (0.35 / 22.414 / 60) * 1060, pO2c: (27 / 760) * 1.01325, T: 310.15 });
const L = 3e-4, S = I.sezioneMuscolo({ indirizzo: ind, progetto: P, a: 2e-3, b: 2e-3, finestra: [-L, -L, L, L] }), fetta = 8e-6;
const nuclei = []; for (const f of S.fibre) for (const n of I.internoFibra({ indirizzo: ind, fibra: f, progetto: P, capillari: [], z0: 0, z1: fetta }).nuclei) nuclei.push([n.p[0], n.p[1], n.tangente]);
const f0 = S.fibre.reduce((b, f) => (Math.hypot(...f.sito) < Math.hypot(...b.sito) ? f : b)), cap0 = S.capillari.filter((c) => Math.hypot(c.p[0] - f0.sito[0], c.p[1] - f0.sito[1]) < 80e-6);
const Z = 30e-6, In = I.internoFibra({ indirizzo: ind, fibra: f0, progetto: P, capillari: cap0, z0: 0, z1: Z }), z0 = In.Z[2] + In.sarcomero / 4; // il piano trasversale passa per la banda I, dove stanno i mitocondri
const vicini = S.fibre.filter((f) => Math.hypot(f.sito[0] - f0.sito[0], f.sito[1] - f0.sito[1]) < 90e-6);
const dati = { P, fibre: S.fibre.map((f) => ({ p: f.poligono.map(([x, y]) => [x, y]), per: f.perimisio, cella: f.cella.map(([x, y]) => [x, y]), id: f.id })), cap: S.capillari.map((c) => c.p), nuclei, L,
  f0: { p: f0.poligono.map(([x, y]) => [x, y]), sito: f0.sito }, vicini: vicini.map((f) => f.poligono.map(([x, y]) => [x, y])), cap0: cap0.map((c) => c.p),
  mf: In.miofibrille, rmf: In.raggioMiofibrilla, mito: In.mitocondri.map((m) => [m.p[0], m.p[1], m.p[2], m.semiassi[0], m.semiassi[2], m.tipo === 'subsarcolemmale' ? 1 : 0]), nuc: In.nuclei.map((n) => [n.p[0], n.p[1], n.p[2]]),
  Zl: In.Z, sarc: In.sarcomero, bande: In.bande, z0, Zmax: Z, att: In.attese, real: In.realizzate };
const it = (x, d) => x.toFixed(d).replace('.', ',');
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#11151c;color:#dde3ea;font:15px Inter,system-ui,sans-serif}h1{font-size:24px;margin:18px 24px 4px}p{margin:2px 24px 10px;color:#9aa6b2;max-width:1500px}
.r{display:flex;gap:16px;padding:0 24px 20px}figure{margin:0}figcaption{color:#9aa6b2;font-size:13px;margin-top:6px;max-width:520px}canvas{background:#f4ece9;border-radius:6px}</style>
<h1>Il muscolo fatto di cellule (prototipi 22a–22b)</h1>
<p>Muscolo con la domanda di O₂ di picco del vasto laterale umano (0,35 L kg⁻¹ min⁻¹). Krogh dà ${(P.densitaCapillari * 1e-6).toFixed(0)} capillari/mm²; il vincolo dei capillari porta le fibre a ${(P.dFibra * 1e6).toFixed(0)} µm (${it(P.capillariPerFibra, 1)} capillari per fibra); la simmorfosi dà ${it(P.VvMito * 100, 1)}% di mitocondri. Niente è disegnato a mano: posizioni e numeri vengono dai conti. Colori convenzionali da vetrino (ematossilina ed eosina), non fotorealistici.</p>
<div class="r"><figure><canvas id="a" width="1040" height="1040" style="width:520px"></canvas><figcaption>Sezione trasversale, 600 µm. Fibre (rosa) separate dall'endomisio, fascicoli bordati dal perimisio (linee chiare spesse), capillari ai vertici fra le fibre (anelli), nuclei alla periferia delle fibre (viola) in una fetta di 8 µm.</figcaption></figure>
<figure><canvas id="b" width="1040" height="1040" style="width:520px"></canvas><figcaption>Una fibra da vicino (piano nella banda I): ${In.miofibrille.length} miofibrille da 1 µm, mitocondri fra le miofibrille (marrone scuro) e sotto il sarcolemma, più fitti dalla parte dei capillari; un mionucleo se cade nel piano.</figcaption></figure>
<figure><canvas id="c" width="600" height="1040" style="width:300px"></canvas><figcaption>La stessa fibra in lungo, 30 µm: sarcomeri di ${it(In.sarcomero * 1e6, 1)} µm con banda A (scura), banda I (chiara), zona H, linee Z; mitocondri a coppie ai lati delle linee Z; nucleo periferico.</figcaption></figure></div>
<script>const D=${JSON.stringify(dati)};
function poly(g,pts,f){g.beginPath();pts.forEach(([x,y],i)=>{const[X,Y]=f(x,y);i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath()}
function bar(g,x,y,px,lab){g.fillStyle='#222';g.fillRect(x,y,px,6);g.font='22px Inter,sans-serif';g.fillText(lab,x,y-8)}
{const c=document.getElementById('a'),g=c.getContext('2d'),s=c.width/(2*D.L),f=(x,y)=>[(x+D.L)*s,(y+D.L)*s];
 g.fillStyle='#f1e3e6';g.fillRect(0,0,c.width,c.height);
 for(const F of D.fibre){poly(g,F.p,f);const h=(F.id*2654435761>>>0)%1000/1000;g.fillStyle='hsl('+(345+h*6)+',52%,'+(70+h*6)+'%)';g.fill();g.strokeStyle='rgba(150,60,90,.35)';g.lineWidth=1;g.stroke()}
 g.strokeStyle='#fbf6f4';g.lineWidth=5;g.lineCap='round';for(const F of D.fibre)for(const q of F.per){const a=F.cella[q],b=F.cella[(q+1)%F.cella.length],A=f(...a),B=f(...b);g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke()}
 for(const p of D.cap){const[X,Y]=f(...p);g.beginPath();g.arc(X,Y,2.5e-6*s+1.5,0,7);g.fillStyle='#fbf3f1';g.fill();g.strokeStyle='#7b4a8c';g.lineWidth=1.4;g.stroke()}
 for(const[x,y,t]of D.nuclei){const[X,Y]=f(x,y);g.save();g.translate(X,Y);g.rotate(Math.atan2(t[1],t[0]));g.beginPath();g.ellipse(0,0,4.5e-6*s,1.6e-6*s,0,0,7);g.fillStyle='#4b2a78';g.fill();g.restore()}
 bar(g,30,c.height-30,100e-6*s,'100 µm')}
{const c=document.getElementById('b'),g=c.getContext('2d'),W=70e-6,s=c.width/W,[cx,cy]=D.f0.sito,f=(x,y)=>[(x-cx+W/2)*s,(y-cy+W/2)*s];
 g.fillStyle='#f1e3e6';g.fillRect(0,0,c.width,c.height);
 for(const v of D.vicini){poly(g,v,f);g.fillStyle='#e7b9c6';g.fill()}
 poly(g,D.f0.p,f);g.fillStyle='#f3d3dc';g.fill();g.strokeStyle='#8a3f63';g.lineWidth=2;g.stroke();
 g.fillStyle='#d98aa3';for(const[x,y]of D.mf){const[X,Y]=f(x,y);g.beginPath();g.arc(X,Y,D.rmf*s*0.92,0,7);g.fill()}
 for(const m of D.mito){const dz=Math.abs(m[2]-D.z0);if(dz>m[4])continue;const r=m[3]*Math.sqrt(1-(dz/m[4])**2),[X,Y]=f(m[0],m[1]);g.beginPath();g.arc(X,Y,r*s,0,7);g.fillStyle=m[5]?'#6d3b2a':'#7a4330';g.fill()}
 for(const n of D.nuc){if(Math.abs(n[2]-D.z0)>5e-6)continue;const[X,Y]=f(n[0],n[1]);g.beginPath();g.arc(X,Y,1.5e-6*s,0,7);g.fillStyle='#4b2a78';g.fill()}
 for(const p of D.cap0){const[X,Y]=f(...p);g.beginPath();g.arc(X,Y,2.5e-6*s,0,7);g.fillStyle='#fbf3f1';g.fill();g.strokeStyle='#7b4a8c';g.lineWidth=3;g.stroke()}
 bar(g,30,c.height-30,10e-6*s,'10 µm')}
{const c=document.getElementById('c'),g=c.getContext('2d'),xs=D.f0.p.map(p=>p[0]),x0=Math.min(...xs),x1=Math.max(...xs),[,cy]=D.f0.sito,s=c.height/D.Zmax,ox=(c.width-(x1-x0)*s)/2,f=(x,z)=>[ox+(x-x0)*s,z*s];
 g.fillStyle='#f1e3e6';g.fillRect(0,0,c.width,c.height);g.fillStyle='#f0c9d4';g.fillRect(ox,0,(x1-x0)*s,c.height);
 const B=D.bande;for(const z of D.Zl){const m=z+D.sarc/2;g.fillStyle='#c46f8e';g.fillRect(ox,(m-B.A/2)*s,(x1-x0)*s,B.A*s);g.fillStyle='#d892a9';g.fillRect(ox,(m-B.H/2)*s,(x1-x0)*s,B.H*s);g.fillStyle='#5a2440';g.fillRect(ox,z*s-1.5,(x1-x0)*s,3)}
 for(const m of D.mito){if(Math.abs(m[1]-cy)>m[3])continue;const[X,Y]=f(m[0],m[2]);g.beginPath();g.ellipse(X,Y,m[3]*s,m[4]*s,0,0,7);g.fillStyle='#6d3b2a';g.fill()}
 for(const n of D.nuc){const[X,Y]=f(n[0],n[2]);g.beginPath();g.ellipse(X,Y,1.5e-6*s,5e-6*s,0,0,7);g.fillStyle='#4b2a78';g.fill()}
 bar(g,20,c.height-30,5e-6*s,'5 µm')}
</script>`;
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1430, height: 760 }, deviceScaleFactor: 2 });
await pg.setContent(html); await pg.screenshot({ path: uscita, fullPage: true }); await b.close();
console.log(uscita, `fibre ${S.fibre.length}, capillari ${S.capillari.length}, miofibrille ${In.miofibrille.length}, mitocondri ${In.mitocondri.length}`);
