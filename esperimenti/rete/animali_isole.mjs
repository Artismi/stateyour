// Gli animali di terra delle isole della sandbox, con un corpo: ogni specie di fauna.js (massa, densità, dieta, termia, arti) riceve
// l'anatomia di anatomia.js da un genoma dato dal suo indirizzo, scalata alla sua massa; le ossa ingrossate della robustezza di
// forma_animali.js (gli animali grandi hanno ossa più grosse per reggere lo stesso sforzo). Esce esperimenti/rete/animali.html.
// LIMITE: il genoma di anatomia.js non è ancora quello di genoma.js (8 geni della massa): il piano del corpo è del generatore, la
// taglia e la robustezza sono di fauna.js.
import fs from 'node:fs';
import { genomaCasuale, anatomia, primitive } from '../../src/vita/anatomia.js';
import { forma, velocitaAndatura } from '../../src/vita/forma_animali.js';
const qui = new URL('.', import.meta.url), D = [];
for (const s of [3, 4, 7]) { const I = JSON.parse(fs.readFileSync(new URL(`dati/seme_${s}.json`, qui))), ind = `${I.pianeta}/isola ${I.nome.split(' ')[1]}`;
  for (const f of I.fauna) { const an = anatomia(genomaCasuale(`${ind}/fauna/${f.id}`)), k = Math.cbrt(f.massa / an.massa), fo = forma(f.massa, { g: I.g });
    const P = primitive(an).map((p) => { const r = p[8] === 0 ? fo.robustezza : 1; return [...p.slice(0, 3).map((v) => +(v * k * 1e3).toPrecision(4)), +(p[3] * k * r * 1e3).toPrecision(4), ...p.slice(4, 7).map((v) => +(v * k * 1e3).toPrecision(4)), +(p[7] * k * r * 1e3).toPrecision(4), p[8]]; });
    const h = 0.2 * Math.cbrt(f.massa), v = velocitaAndatura(h, I.g);
    D.push({ seme: s, isola: I.nome.replace('cosmo 1/galassia 0/', ''), T: (I.Tterra - 273.15).toFixed(0), npp: Math.round(I.nppTerra), area: Math.round(I.areaKm2), dieta: f.gruppo, termia: f.termia, massa: f.massa, densita: f.densita, vita: f.vita,
      arti: fo.arti, robustezza: fo.robustezza, trotto: v.passoTrotto, L: +(an.L * k * 1e3).toFixed(0), N: an.N, osso: an.perTessuto.osso / an.massa, mus: an.perTessuto.muscolo / an.massa, tinta: ((an.N * 37 + Math.round(Math.log(f.massa) * 50)) % 360 + 360) % 360, P }); } }
let h = fs.readFileSync(new URL('../../strumenti/vista_anatomia.html', qui), 'utf8');
h = h.replace(/<title>[^<]*<\/title>/, '<title>Gli animali delle isole — stateyour</title>')
  .replace(/<h1>[^<]*<\/h1>/, '<h1>Gli animali di terra delle isole della sandbox</h1>')
  .replace(/<p class="i">[^<]*<\/p>/, `<p class="i">Le specie che energia e area di ogni isola reggono (fauna.js): quante, quanto grandi, erbivori e carnivori, a sangue caldo o freddo. Ognuna ha un corpo costruito da anatomia.js con un genoma dato dal suo indirizzo, alla sua massa vera; le ossa sono ingrossate quanto serve a reggere il peso (forma_animali.js). Il piano del corpo è ancora del generatore, non dell'evoluzione delle specie: è un limite dichiarato. Trascina per ruotare.</p><div class="bar" id="isole"></div>`)
  .replace('const D=__DATI__;', 'const D=' + JSON.stringify(D) + ';')
  .replace(/D\.forEach\(\(A,k\)=>\{[^}]*\}\);/, `let isola=D[0].seme;const iso=document.getElementById('isole');[...new Set(D.map(a=>a.seme))].forEach(s=>{const b=document.createElement('button');const A=D.find(a=>a.seme===s);b.textContent='seme '+s+' · '+A.isola+' ('+D.filter(a=>a.seme===s).length+' specie)';b.onclick=()=>{isola=s;[...iso.children].forEach(x=>x.classList.toggle('on',x===b));bottoni();scegli(D.findIndex(a=>a.seme===s))};iso.appendChild(b)});iso.children[0].classList.add('on');
function bottoni(){an.innerHTML='';D.forEach((A,k)=>{if(A.seme!==isola)return;const b=document.createElement('button');b.dataset.k=k;const m=A.massa;const fm=(x)=>+x.toPrecision(2)+'';b.textContent=(A.dieta==='carnivoro'?'carnivoro ':'')+(m<1?fm(m*1e3)+' g':m<1e3?fm(m)+' kg':fm(m/1e3)+' t');b.title=A.dieta+' '+A.termia;an.appendChild(b)})}bottoni();`)
  .replace(/function scegli\(k\)\{.*?getElementById\('info'\)[^\n]*\n/s, `function scegli(k){[...an.children].forEach(b=>b.classList.toggle('on',+b.dataset.k===k));costruisci(D[k]);const A=D[k],m=A.massa,mm=m<1?(m*1e3).toPrecision(3)+' g':m<1e3?m.toPrecision(3)+' kg':(m/1e3).toPrecision(3)+' t';
 document.getElementById('info').textContent=A.isola+' (seme '+A.seme+', '+A.area+' km², '+A.T+' °C, produzione '+A.npp+' g C/m² l’anno) — '+A.dieta+' '+A.termia+', '+mm+', '+(A.densita<1?A.densita.toPrecision(2):Math.round(A.densita))+' individui per km² (circa '+Math.round(A.densita*A.area).toLocaleString('it-IT')+' sull’isola), vive '+A.vita.toPrecision(2)+' anni; arti '+A.arti+', ossa '+A.robustezza.toFixed(2)+'× più spesse dei piccoli; passa dal passo al trotto a '+A.trotto.toFixed(1)+' m/s; corpo lungo '+(A.L>=1000?(A.L/1000).toFixed(2)+' m':A.L+' mm')+', '+A.N+' segmenti'}
`)
  .replace('scegli(1);', 'scegli(0);');
fs.writeFileSync(new URL('animali.html', qui), h); console.log('animali.html', (h.length / 1024).toFixed(0), 'kB,', D.length, 'specie');
