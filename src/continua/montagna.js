// montagna.js — LA RESA DELLA MONTAGNA: lo shader di src/dinamica/resa.js (WGSL, importato e non modificato: cielo Rayleigh
// e Mie, ombre, materiali dai campi, pareti di roccia, acqua, nuvole, tessiture fotografiche) su una tela WebGPU.
// `rendi()` di resa.js è fatta per le foto: a ogni chiamata compila lo shader, crea i buffer e rilegge l'immagine sulla CPU.
// Qui lo stesso shader gira con la pipeline e i buffer fatti una volta; l'immagine resta sulla scheda (un passaggio di
// disegno la copia sulla tela): nessuna lettura dalla GPU nel fotogramma. I parametri si impacchettano come in rendi()
// (la stessa riga, stesso ordine della struct Par).
// LE PIPELINE SI COMPILANO A PARTE (…Async): lo shader è grande e sulla scheda emulata la compilazione dura minuti; fatta
// in linea blocca il processo della GPU, che il cane da guardia di Chromium uccide (con tutti i contesti WebGL).
// RISOLUZIONE PROGRESSIVA: in moto un pixel ogni `RIDUCI` per lato (il calcolo costa 1/RIDUCI²), ferma la risoluzione piena.
import { WGSL } from '../dinamica/resa.js';

// il terreno (montagna.worker.js): 128² celle da 100 m, ×8 per livello, quattro livelli; β, passo e K: vedi là
export const NC = 128, DX0 = 100, R_DETT = 8, BETA = 4.5, LIVELLI = 4, PASSO_ANNI = 1e4, K_FIUMI = 1e-5;
export const RIDUCI = 4; // (in moto: 1/16 del calcolo; A MANO, dichiarato in prove/camera_continua/DOSSIER.md)
// LA RIDUZIONE SI MISURA: il costo per pixel si prende dal fotogramma precedente e si sceglie la riduzione più fine (tra
// 1, 2, 4, 8, 16) la cui stima sta nei 16 ms del fotogramma (la regola della prova). Prima della prima misura: la massima.
// (Sulla scheda emulata, swiftshader, un pixel costa ~1,7 ms: nemmeno 1/256 dei pixel ci sta, e si resta a RIDUCI_MAX.)
export const TEMPO_MAX_GPU = 16, RIDUCI_MAX = 16; // (ms; RIDUCI_MAX: 1/256 dei pixel, A MANO: il passo più grosso che lascia ancora vedere la forma, 80×50 su 1280×800)
export function riduzione(costoPx, W, H, rMin = 1) {
  if (!(costoPx > 0)) return RIDUCI_MAX;
  let r = rMin; while (r < RIDUCI_MAX && (costoPx * W * H) / (r * r) > TEMPO_MAX_GPU) r *= 2; return r;
}
const VIS = /* wgsl */ `
@group(0) @binding(0) var<storage, read> img: array<u32>;
@group(0) @binding(1) var<uniform> D: vec4<f32>; // (W, H dell'immagine calcolata; W, H della tela)
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0)); return vec4<f32>(p[i], 0.0, 1.0); }
@fragment fn fs(@builtin(position) q: vec4<f32>) -> @location(0) vec4<f32> {
  let x = min(u32(q.x * D.x / D.z), u32(D.x) - 1u); let y = min(u32(q.y * D.y / D.w), u32(D.y) - 1u); let v = img[y * u32(D.x) + x];
  return vec4<f32>(f32(v & 255u), f32((v >> 8u) & 255u), f32((v >> 16u) & 255u), 255.0) / 255.0; }`;

export async function creaMontagna(tela) {
  const ad = await navigator.gpu?.requestAdapter(); if (!ad) return null;
  // LA SCHEDA EMULATA (adattatore di ripiego, swiftshader): lì presentare su una tela 'webgpu' fa perdere la scheda al primo
  // fotogramma («A valid external Instance reference no longer exists», misurato; il solo calcolo invece va). Lì, e solo lì,
  // l'immagine passa per una copia asincrona (mapAsync: il filo principale non aspetta) su una tela 2D. Su una scheda vera
  // resta sulla scheda.
  const copia = !!(ad.info?.isFallbackAdapter ?? ad.isFallbackAdapter);
  const dev = await ad.requestDevice(), fmt = navigator.gpu.getPreferredCanvasFormat(), ctx = copia ? tela.getContext('2d') : tela.getContext('webgpu');
  if (!copia) ctx.configure({ device: dev, format: fmt, alphaMode: 'opaque' });
  const appoggio = copia ? document.createElement('canvas') : null; let lb = null, lbByte = 0;
  let perduta = null; dev.lost.then((i) => { perduta = i.message || i.reason || 'persa'; console.warn('montagna: scheda perduta', perduta); });
  const modulo = dev.createShaderModule({ code: WGSL }), calcolo = await dev.createComputePipelineAsync({ layout: 'auto', compute: { module: modulo, entryPoint: 'main' } });
  const mv = dev.createShaderModule({ code: VIS }), vede = await dev.createRenderPipelineAsync({ layout: 'auto', vertex: { module: mv, entryPoint: 'vs' }, fragment: { module: mv, entryPoint: 'fs', targets: [{ format: fmt }] }, primitive: { topology: 'triangle-list' } });
  const buf = (byte, uso) => dev.createBuffer({ size: Math.max(16, byte), usage: uso | GPUBufferUsage.COPY_DST });
  const S = GPUBufferUsage.STORAGE, ub = buf(4 * 64, GPUBufferUsage.UNIFORM), db = buf(16, GPUBufferUsage.UNIFORM), vuoto = () => buf(16, S);
  const fissi = { ob: vuoto(), gb: vuoto(), pb: vuoto(), sb: vuoto(), sub: vuoto(), rb: vuoto() };
  let occupata = false, costoPx = 0, fatti = 0, ib = null, ibByte = 0, zb = null, terreno = null, bg = null, bgV = null;
  function legami() {
    bg = dev.createBindGroup({ layout: calcolo.getBindGroupLayout(0), entries: [ub, zb, ib, fissi.ob, fissi.gb, fissi.pb, fissi.sb, fissi.sub, fissi.rb].map((b, i) => ({ binding: i, resource: { buffer: b } })) });
    bgV = dev.createBindGroup({ layout: vede.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ib } }, { binding: 1, resource: { buffer: db } }] });
  }
  return {
    tela,
    get terreno() { return terreno; },
    // il terreno: { Z (Float32Array n²), n, lato } nel suo riquadro [0, lato]² (x est, y nord, z su: gli assi di resa.js)
    metti(T) { if (terreno === T) return; terreno = T; zb?.destroy(); zb = buf(T.Z.byteLength, S); dev.queue.writeBuffer(zb, 0, T.Z); if (ib) legami(); },
    // un fotogramma: occhio e guarda nel riquadro del terreno; W×H i pixel calcolati (la tela li stira)
    get occupata() { return occupata; },
    get perduta() { return perduta; },
    get costoPx() { return costoPx; }, get fatti() { return fatti; }, // (i fotogrammi finiti) // (ms per pixel calcolato, l'ultimo fotogramma)
    disegna({ occhio, guarda, sole, fov, W, H, esposizione, nuvole = 0, zNuvole = 4000, foto = 1, sc = 1.25, roccia = [0.145, 0.129, 0.103] }) {
      if (!terreno || occupata || perduta) return false; // (un fotogramma alla volta: finché la scheda non ha finito il precedente non se ne accoda un altro)
      W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H)); const byte = W * H * 4;
      if (byte > ibByte) { ib?.destroy(); ib = buf(byte, S | GPUBufferUsage.COPY_SRC); ibByte = byte; legami(); }
      if (copia && byte > lbByte) { lb?.destroy(); lb = dev.createBuffer({ size: byte, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }); lbByte = byte; }
      const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const av = norm(guarda.map((g, i) => g - occhio[i])), de = norm(croce(av, [0, 0, 1])), su = croce(de, av), so = norm(sole), n = terreno.n, lato = terreno.lato;
      // (la riga di rendi(), con: niente onde, niente ghiaccio né pila né suoli, il microrilievo spento, niente vegetazione)
      const par = new Float32Array([...occhio, lato, ...av, n, ...de, fov, ...su, esposizione, ...so, sc, ...roccia, 0, W, H, 1, 0, 0, 1e9, 0.066, 0, 0, 1, 0.85, 0, 0, 3.5, 4.5, 0, 0, 1, 0, 0, nuvole, zNuvole, 1, foto]);
      dev.queue.writeBuffer(ub, 0, par); dev.queue.writeBuffer(db, 0, new Float32Array([W, H, tela.width, tela.height]));
      const enc = dev.createCommandEncoder(), c = enc.beginComputePass(); c.setPipeline(calcolo); c.setBindGroup(0, bg); c.dispatchWorkgroups(Math.ceil(W / 8), Math.ceil(H / 8)); c.end();
      if (copia) enc.copyBufferToBuffer(ib, 0, lb, 0, byte);
      else { const r = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }] }); r.setPipeline(vede); r.setBindGroup(0, bgV); r.draw(3); r.end(); }
      const t0 = performance.now(), px = W * H; dev.queue.submit([enc.finish()]); occupata = true;
      const fatto = () => { costoPx = (performance.now() - t0) / px; occupata = false; fatti++; };
      if (!copia) dev.queue.onSubmittedWorkDone().then(fatto);
      else lb.mapAsync(GPUMapMode.READ, 0, byte).then(() => {
        const a = new Uint8ClampedArray(lb.getMappedRange(0, byte).slice(0)); lb.unmap(); fatto(); for (let i = 3; i < byte; i += 4) a[i] = 255; const im = new ImageData(a, W, H);
        appoggio.width = W; appoggio.height = H; appoggio.getContext('2d').putImageData(im, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(appoggio, 0, 0, tela.width, tela.height);
      }, () => { occupata = false; });
      return true;
    },
    libera() { dev.destroy(); },
  };
}
