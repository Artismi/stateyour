// node cre.mjs <cibo> <stirpe> <fermo|nuota> [opzioni json]: fa crescere un corpo e lo salva in creature/
import {creatura} from 'file:///C:/Users/Acer/Documents/stateyour-metodo/src/vita/creatura.js';import fs from 'node:fs';
const [cibo,s,modo,opz]=process.argv.slice(2),t0=Date.now(),o=JSON.parse(opz||'{}'),fermo=modo==='fermo',nome=cibo+'_'+modo;
if(o.riprendi)o.stato=JSON.parse(fs.readFileSync(o.riprendi));
const b=creatura('cosmo 1/creatura/'+s,{fini:[5,8],giri:[160,240],...o,fermo,vita:{...(cibo==='preda'?{}:{cibo,Vp:0}),...o.vita},vedi:(l,t,r,f,c)=>{if(t%10===0)console.log(nome,s,'liv',l,t,'R',r.R.toPrecision(4),'resa',r.resa.toPrecision(2),'U',(r.U*1e3).toPrecision(3),'s',((Date.now()-t0)/1e3).toFixed(0))}});
const r=x=>+x.toPrecision(3),q=['T','Z','M','S','B'].map(k=>b.P[k].reduce((a,x)=>a+x,0)),tt=q.reduce((a,x)=>a+x),a2=(A,k)=>Array.from(A,x=>Math.round(x*k));
fs.mkdirSync('creature',{recursive:true});fs.writeFileSync(`creature/${nome}_${s}.stato`,JSON.stringify(b.stato));
fs.writeFileSync(`creature/${nome}_${s}.json`,JSON.stringify({nome,cibo,modo,s,T:o.T??298.15,O2:o.O2??1,n:b.n,h:b.h,intero:!!b.intero,R:r(b.R),primo:r(b.primo.R),U:r(b.U*1e3),fuga:r((b.fuga?.U??0)*1e3),resa:r(b.resa),quote:q.map(x=>+(x/tt).toFixed(3)),residuo:b.residuo,storia:b.storia.map(r),d:a2(b.d,100),P:['T','Z','M','S','B'].map(k=>a2(b.P[k],100)),fase:b.P.ac.map(x=>a2(x,30)),s_:(Date.now()-t0)/1e3|0}));
console.log(nome,s,'FINE R',r(b.R),'U',r(b.U*1e3),'quote',q.map(x=>(x/tt).toFixed(2)).join(' '),'s',(Date.now()-t0)/1e3|0);
