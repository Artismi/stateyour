const { chromium } = require('playwright'); const fs = require('fs');
const casi = JSON.parse(fs.readFileSync(__dirname + '/casi.json', 'utf8'));
const html = `<!doctype html><html><body style="margin:0;background:#0f1115;font-family:system-ui;color:#ddd">
<div style="padding:24px 30px"><h2 style="margin:0 0 6px">L'osso dove serve (prototipo 15, passo 3)</h2>
<div style="color:#9aa;font-size:15px;max-width:1100px">Nessuna forma scritta: ogni pezzo di tessuto si mineralizza dove sente lo sforzo e si riassorbe dove non lo sente (regola locale degli osteociti, Huiskes 2000). Sopra: mensola incastrata a sinistra con un peso all'estremità destra. Sotto: trazione lungo l'asse. Reclutamento di superficie delle cellule che depongono e riassorbono (ℓ = h). Griglia 120 × 30.</div></div>
<canvas id="c" width="1200" height="720"></canvas>
<script>
const casi=${JSON.stringify(casi)}, cv=document.getElementById('c'), g=cv.getContext('2d');
function disegna(C, oy, titolo){ const W=1100,H=W*C.ny/C.nx, ox=50, img=g.createImageData(W,Math.ceil(H));
  const r=(i,j)=>{i=Math.max(0,Math.min(C.nx-1,i));j=Math.max(0,Math.min(C.ny-1,j));return C.rho[j*C.nx+i];};
  const f=(x,y)=>{const i=Math.floor(x-0.5),j=Math.floor(y-0.5),a=x-0.5-i,b=y-0.5-j;return (1-a)*(1-b)*r(i,j)+a*(1-b)*r(i+1,j)+(1-a)*b*r(i,j+1)+a*b*r(i+1,j+1);};
  for(let py=0;py<img.height;py++)for(let px=0;px<W;px++){const x=px/W*C.nx,y=(img.height-1-py)/H*C.ny,v=f(x,y),e=0.02,gx=(f(x+e,y)-f(x-e,y))/(2*e),gy=(f(x,y+e)-f(x,y-e))/(2*e);
    const s=Math.min(1,Math.max(0,(v-0.3)/0.25)),al=s*s*(3-2*s),lum=Math.max(0.35,Math.min(1.15,0.85+0.5*(-gx*0.6+gy*0.8)/(1+Math.hypot(gx,gy))));
    const k=(py*W+px)*4;img.data[k]=Math.min(255,238*lum);img.data[k+1]=Math.min(255,228*lum);img.data[k+2]=Math.min(255,200*lum);img.data[k+3]=255*al;}
  g.fillStyle='#161a21';g.fillRect(ox-10,oy-10,W+20,H+20);const t=document.createElement('canvas');t.width=W;t.height=img.height;t.getContext('2d').putImageData(img,0,0);g.drawImage(t,ox,oy);
  g.fillStyle='#556';g.fillRect(ox-18,oy-10,8,H+20);g.fillStyle='#ccc';g.font='15px system-ui';g.fillText(titolo,ox,oy+H+30);}
disegna(casi.flessione,20,'flessione: traliccio — correnti ai bordi presso l\\'incastro, diagonali verso il carico');
disegna(casi.trazione,380,'trazione: fusto con epifisi: il materiale segue la linea del carico');
</script></body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900},deviceScaleFactor:2});await p.setContent(html);await p.waitForTimeout(500);
await p.screenshot({path:'/home/user/stateyour/research_notes/Vita/immagini/5_osso_dal_carico.png',fullPage:true});await b.close();})();
