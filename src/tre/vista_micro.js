// vista_micro.js — LA SCENA 3D A SCALA BATTERICA nella navigazione (laboratorio.js): lo stesso visore a raggi di
// strumenti/vista_suolo.modello.html (lo shader si legge da lì, con i pezzi comuni di visore_comune.mjs), con i dati di
// micro3d.js per un punto del pianeta. La camera gira attorno a un bersaglio (az, el, d: z in su, z = 0 il taglio in cima)
// e segue le regole di navigazione.js: lo zoom verso il cursore è funzione pura dello stato d'inizio e di s.
import { assembla } from '../../strumenti/visore_comune.mjs';

let fonteShader = null;
async function shader() {
  if (fonteShader) return fonteShader;
  const t = assembla(await (await fetch(new URL('../../strumenti/vista_suolo.modello.html', import.meta.url))).text());
  const a = t.indexOf('<script id="fs" type="x-shader/x-fragment">'), b = t.indexOf('</script>', a); if (a < 0 || b < 0) throw new Error('shader del suolo non trovato');
  return (fonteShader = t.slice(a + '<script id="fs" type="x-shader/x-fragment">'.length, b));
}

/** contenitore: l'elemento dove mettere la tela; D: i dati di micro3d.js; mU: metri per unità. → la vista */
export async function creaVistaMicro(contenitore, D, { mU }) {
  const fs = await shader(), cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:grab'; contenitore.appendChild(cv);
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true }); if (!gl) { cv.remove(); throw new Error('niente WebGL2'); }
  if (!gl.getExtension('EXT_color_buffer_float')) { /* (le tessiture float si leggono senza: basta la lettura) */ }
  const sh = (tipo, s) => { const o = gl.createShader(tipo); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main(){ gl_Position=vec4(a,0,1); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  gl.uniform4fv(U('uS'), new Float32Array(D.S.flat())); gl.uniform3fv(U('uC'), new Float32Array(D.C.flat())); gl.uniform3fv(U('uK'), new Float32Array(D.K.flat())); gl.uniform1fv(U('uHab'), new Float32Array(D.hab)); gl.uniform1f(U('uGhiaccio'), D.statoAcqua);
  gl.uniform1ui(U('uSeed'), D.seme >>> 0); gl.uniform4fv(U('uBox'), D.box); gl.uniform4iv(U('uNG'), new Int32Array(D.ng)); gl.uniform4fv(U('uRad'), D.rad); gl.uniform4fv(U('uAcq'), D.acq); gl.uniform4fv(U('uPar'), D.par);
  const tessitura = (u, larg, dati, unita) => { const alt = Math.max(1, Math.ceil(dati.length / 4 / larg)), a = new Float32Array(larg * alt * 4); a.set(dati); const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unita); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, larg, alt, 0, gl.RGBA, gl.FLOAT, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.uniform1i(U(u), unita); };
  tessitura('uCel', 256, D.griglia.testa, 0); tessitura('uMol', 1024, D.griglia.voci, 1); tessitura('uAq', 1024, D.acqua, 2); gl.uniform4fv(U('uNW'), D.nw);

  // LA CAMERA: ta al centro del campione, alla quota dove le cellule sono più fitte (dati.fuoco; se manca, poco sotto il taglio)
  // L'INCLINAZIONE SEGUE LA DISTANZA: in pianta quando si entra (la scena larga quanto la finestra da cui si arriva), poi, avvicinandosi,
  // la camera si abbassa fino a 0,65 rad (37°) quando inquadra un sesto della scatola: così il campione si vede in rilievo, coi
  // granelli e le cellule uno davanti all'altro, e non come una lastra. È funzione della sola d (lo zoom resta una funzione pura dello
  // stato); il trascinamento aggiunge uno scarto elU che resta [L: le due inclinazioni e la rampa logaritmica]
  const box = D.box, V = { ta: [box[0] / 2, box[1] / 2, D.fuoco ? Math.max(-box[2] * 0.6, Math.min(-box[2] * 0.05, D.fuoco[2])) : -box[2] * 0.15], d: 1500, az: -Math.PI / 2, el: 1.45, elU: 0, zoom: 1.6 };
  const EL_ALTO = 1.45, EL_BASSO = 0.65, dAlta = box[0] * 0.75, dBassa = box[0] / 8;
  const elDi = (d) => { const t = lim(Math.log(d / dBassa) / Math.log(dAlta / dBassa), 0, 1), w = t * t * (3 - 2 * t); return EL_BASSO + (EL_ALTO - EL_BASSO) * w; };
  const inclina = () => { V.el = lim(elDi(V.d) + V.elU, 0.15, 1.55); };
  const occhio = () => [V.ta[0] + V.d * Math.cos(V.el) * Math.cos(V.az), V.ta[1] + V.d * Math.cos(V.el) * Math.sin(V.az), V.ta[2] + V.d * Math.sin(V.el)];
  let T0 = performance.now(), scala = 1, giro = 0, sospesa = false, viva = true;
  function disegna() {
    if (!viva) return; inclina(); const W = Math.max(1, Math.round(cv.clientWidth * devicePixelRatio * scala)), H = Math.max(1, Math.round(cv.clientHeight * devicePixelRatio * scala)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H);
    gl.uniform2f(U('uRes'), W, H); gl.uniform3fv(U('uEye'), occhio()); gl.uniform3fv(U('uTa'), V.ta); gl.uniform1f(U('uZoom'), V.zoom); gl.uniform1f(U('uT'), (performance.now() - T0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // (il moto: un fotogramma dopo l'altro, con la risoluzione che si adatta al costo)
  function anima() { giro = 0; if (!viva || sospesa) return; const a = performance.now(); disegna(); gl.finish(); const dt = performance.now() - a; scala = dt > 60 ? Math.max(0.3, scala * 0.85) : dt < 25 ? Math.min(1, scala * 1.05) : scala; giro = requestAnimationFrame(anima); }
  giro = requestAnimationFrame(anima);
  // trascinare: gira attorno al bersaglio
  let tr = null; cv.addEventListener('pointerdown', (e) => { tr = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointerup', () => { tr = null; cv.style.cursor = 'grab'; });
  cv.addEventListener('pointermove', (e) => { if (!tr) return; V.az -= (e.clientX - tr[0]) * 0.006; V.elU = lim(V.elU + (e.clientY - tr[1]) * 0.006, -1.4, 1.4); inclina(); tr = [e.clientX, e.clientY]; });

  // il raggio del pixel (x, y della pagina) → il punto dove tocca il piano orizzontale del bersaglio (l'àncora dello zoom)
  function ancora(x, y) {
    const r = cv.getBoundingClientRect(), e = occhio(), ww = norm(V.ta.map((t, i) => t - e[i])), uu = norm(croce(ww, [0, 1, 0])), vv = croce(uu, ww);
    const ux = (2 * (x - r.left) - r.width) / r.height, uy = -(2 * (y - r.top) - r.height) / r.height, rd = norm([0, 1, 2].map((i) => ux * uu[i] + uy * vv[i] + V.zoom * ww[i]));
    if (Math.abs(rd[2]) < 1e-3) return [...V.ta]; const t = (V.ta[2] - e[2]) / rd[2]; if (!(t > 0)) return [...V.ta];
    return [lim(e[0] + rd[0] * t, 0, box[0]), lim(e[1] + rd[1] * t, 0, box[1]), V.ta[2]];
  }
  return {
    tela: cv, camera: V, mU, box,
    // metri per pixel della pagina (in altezza, al bersaglio) e lo stesso a una d data
    mpp: (d = V.d) => ((2 * d) / V.zoom) * mU / Math.max(1, cv.clientHeight),
    dDaMpp: (mpp) => (mpp * Math.max(1, cv.clientHeight) * V.zoom) / 2 / mU,
    larghezza: () => ((2 * V.d) / V.zoom) * mU * (cv.clientWidth / Math.max(1, cv.clientHeight)),
    zoomInizio(x, y) { return { ta0: [...V.ta], d0: V.d, A: ancora(x, y) }; },
    zoomApplica(g, s) { const k = Math.exp(s); V.ta = g.A.map((a, i) => a + (g.ta0[i] - a) * k); V.d = g.d0 * k; inclina(); },
    // il colore medio (sRGB 0–255) della parte centrale dello schermo (un terzo per lato): il «colore di sopra» per chi scende nel bagno
    mediaColore(f = 1 / 3) { const w = Math.max(1, Math.round(cv.width * f)), h = Math.max(1, Math.round(cv.height * f)), px = new Uint8Array(w * h * 4);
      gl.readPixels(Math.round((cv.width - w) / 2), Math.round((cv.height - h) / 2), w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, srgb = (x) => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055), m = [0, 0, 0];
      for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) m[k] += lin(px[i + k]); return m.map((x) => Math.round(srgb(x / (w * h)))); },
    sospendi(si) { sospesa = !!si; if (!si && !giro) giro = requestAnimationFrame(anima); },
    libera() { viva = false; if (giro) cancelAnimationFrame(giro); gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); },
  };
}
const norm = (a) => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
