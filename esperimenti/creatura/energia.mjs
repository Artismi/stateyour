import fs from 'node:fs';import {mondo,VITA as V} from '../../src/vita/creatura.js';
const b=JSON.parse(fs.readFileSync(process.argv[2])),[nx,ny,nz]=b.n,h=b.h,R0=b.raggio??(+process.argv[3]||8)*h,W=mondo({nx,ny,nz,h,V,R0}),N=W.N,F=b.P.map(a=>Float64Array.from(a,x=>x/100)),ac=b.fase.map(a=>Float64Array.from(a,x=>x/30)),rho=W.f64();for(const f of F)for(let i=0;i<N;i++)rho[i]+=f[i];
for(const [nome,fr,q] of [['crociera',b.Hz,b.attivo],['scatto',b.Hzf,1]]){const s=W.nuoto(rho,F[2],F[3],ac,fr,q),H=s.H,om=2*Math.PI*fr,K=(v,i)=>(v[i-1]-2*v[i]+v[i+1])/h/h;let P=0,mx=0;const st=s.st;for(let i=1;i<nx-1;i++)P+=.5*om*Math.abs(0)+0.5*om*(-(st.Mr[i]*K(H[1],i)-st.Mi[i]*K(H[0],i)))*h;
for(let c=0;c<N;c++){if(F[2][c]<.1)continue;const i=W.X[c];if(i<1||i>nx-2)continue;mx=Math.max(mx,Math.hypot(K(H[0],i),K(H[1],i))*(W.Y[c]+.5)*h)}
const m=2*h**3*F[2].reduce((a,x)=>a+x,0),met=q*fr*V.sigma0*V.eps0*m,dr=.5*1000*s.Cd*Math.PI*R0*R0*s.U**3;
console.log(nome,{U:s.U*1e3,lavoroMuscolo_W:P,lavoroPagato_W:met,potenzaResistenza_W:dr,deformazioneMaxMuscolo:mx,pendenzaMax:Math.max(...Array.from({length:nx-1},(_,i)=>s.sz[i]<1e-3?0:Math.hypot(H[0][i+1]-H[0][i],H[1][i+1]-H[1][i])/h)),muscolo_mm3:m*1e9});
}