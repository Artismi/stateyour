// gpu_banco.mjs — apre Chromium (quello di Playwright) con WebGPU su SwiftShader (Vulkan in software: nessuna GPU nel
// contenitore) e serve il repository su localhost, così una pagina può importare i moduli di src/. Esporta
// conGPU(f, arg): esegue f(arg) nella pagina, dove `window.gpu` è un GPUDevice già pronto; restituisce il suo valore.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const RADICE = new URL('..', import.meta.url).pathname;
const TIPI = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', wasm: 'application/wasm', json: 'application/json' };

export async function conGPU(f, arg, { adattatore = 'swiftshader' } = {}) {
  const srv = http.createServer(async (q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><title>gpu</title>'); }
    if (p.includes('..')) { r.writeHead(403); return r.end(); }
    try { const b = await readFile(RADICE + p.slice(1)); r.writeHead(200, { 'content-type': TIPI[p.split('.').pop()] || 'application/octet-stream' }); r.end(b); }
    catch { r.writeHead(404); r.end(); }
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', `--use-webgpu-adapter=${adattatore}`] });
  try {
    const p = await b.newPage();
    p.on('console', (m) => { if (process.env.GPU_LOG) console.error('[pagina]', m.text()); });
    await p.goto(`http://127.0.0.1:${srv.address().port}/`);
    await p.evaluate(async () => {
      const a = await navigator.gpu.requestAdapter(); if (!a) throw new Error('nessun adattatore WebGPU');
      window.gpu = await a.requestDevice(); window.gpuInfo = a.info;
    });
    return await p.evaluate(`(${f.toString()})(${JSON.stringify(arg)})`);
  } finally { await b.close(); srv.close(); }
}
