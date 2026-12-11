// sandbox3d_app.mjs — la sandbox in 3D (sandbox3d.html): l'isola e il suo mare da girare, strati da accendere, un clic per la vita
// di un punto. Il modello è sandbox_modello.mjs (lo stesso della mappa 2D). three.js r128 (globale THREE) da cdnjs.
import { SEMI, GRADINI, st, calcola, riassuntoHTML, dettaglioHTML, ANNO, $ } from './sandbox_modello.mjs';
const T3 = window.THREE;
const STRATI = [
  ['terra', 'Terra e rocce', '#b49a78', true], ['piante', 'Piante', '#4f9a4a', true], ['microbi', 'Microbi del suolo', '#d9a441', false],
  ['mare', 'Mare', '#3d8fd1', true], ['plancton', 'Plancton', '#3fc29a', true], ['copepodi', 'Copepodi', '#e8e2c8', false],
  ['creature', 'Creature', '#ff6f61', true], ['animali', 'Animali di terra', '#f2c14e', true], ['fondo', 'Fondale e sedimento', '#8a6d9e', false],
];
const acceso = Object.fromEntries(STRATI.map(([k, , , a]) => [k, a]));
const VEG = { foresta: [0.18, 0.43, 0.2], conifere: [0.12, 0.32, 0.2], prateria: [0.55, 0.63, 0.27], arbusteto: [0.59, 0.55, 0.31], tundra: [0.59, 0.59, 0.47], deserto: [0.8, 0.7, 0.51] };
const caldo = (t) => [Math.min(1, 1.6 * t), Math.min(1, Math.max(0, 1.6 * t - 0.45)), Math.max(0, 0.6 - t) + 0.3 * t];
const lg = (x, a, b) => Math.max(0, Math.min(1, Math.log(Math.max(x, a) / a) / Math.log(b / a)));

let R = null, scena, cam, rend, ctl, gruppo, terreno, acqua, M = 160, V = 1;
function init() {
  const cv = $('vista'); rend = new T3.WebGLRenderer({ canvas: cv, antialias: true, alpha: false }); rend.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rend.setClearColor(0x0b1620);
  scena = new T3.Scene(); scena.fog = new T3.FogExp2(0x0b1620, 0.0009);
  cam = new T3.PerspectiveCamera(40, 1, 1, 20000); ctl = new T3.OrbitControls(cam, cv); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.49;
  scena.add(new T3.AmbientLight(0xffffff, 0.45)); const sole = new T3.DirectionalLight(0xfff4e0, 0.95); sole.position.set(-0.6, 1, 0.4); scena.add(sole);
  const s = new T3.BufferGeometry(), p = []; for (let i = 0; i < 1500; i++) { const u = Math.random() * 2 * Math.PI, v = Math.acos(2 * Math.random() - 1), r = 9000; p.push(r * Math.sin(v) * Math.cos(u), Math.abs(r * Math.cos(v)), r * Math.sin(v) * Math.sin(u)); }
  s.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); scena.add(new T3.Points(s, new T3.PointsMaterial({ color: 0x9fb4c8, size: 6, sizeAttenuation: true }))); // il cielo: punti fissi, solo decorazione
  const ridim = () => { const w = cv.clientWidth, h = cv.clientHeight; rend.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; new ResizeObserver(ridim).observe(cv); ridim();
  cv.addEventListener('pointerdown', (e) => { cv._d = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', (e) => { if (!cv._d || Math.hypot(e.clientX - cv._d[0], e.clientY - cv._d[1]) > 4) return; scegli(e); });
  (function giro() { ctl.update(); rend.render(scena, cam); requestAnimationFrame(giro); })();
}
// quota interpolata (m) nel punto (x, y) della griglia
function quota(D, x, y) { const G = D.G, X = Math.max(0, Math.min(G - 1.001, x - 0.5)), Y = Math.max(0, Math.min(G - 1.001, y - 0.5)), i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, A = (I, J) => D.alt[Math.min(G - 1, J) * G + Math.min(G - 1, I)];
  return (1 - a) * (1 - b) * A(i, j) + a * (1 - b) * A(i + 1, j) + (1 - a) * b * A(i, j + 1) + a * b * A(i + 1, j + 1); }
function coloreTerra(o, alt) {
  const v = o.terra; if (o.lago) return [0.35, 0.55, 0.75];
  if (acceso.microbi && v) return caldo(lg(v.batteri, 1e5, 1e10));
  const base = acceso.piante && v?.veg ? VEG[v.chiaveVeg] ?? VEG[v.veg] ?? [0.45, 0.55, 0.3] : v?.batteri > 0 ? [0.6, 0.52, 0.42] : [0.64, 0.6, 0.55];
  const k = 0.8 + 0.25 * Math.min(1, alt / 1500); return base.map((x) => Math.min(1, x * k)); }
function coloreFondo(o) {
  if (acceso.fondo && o.rete) return o.rete.sedimento ? caldo(lg(o.rete.sedimento.cellule, 1e7, 1e10)) : caldo(lg(o.rete.versoIlMare.alFondo, 0.5, 300)).map((x) => x * 0.7);
  const t = Math.min(1, Math.log10((o.mare?.fondo ?? 1) + 1) / 3.5); return [0.55 - 0.3 * t, 0.5 - 0.25 * t, 0.42 - 0.12 * t]; }
function costruisci() {
  if (gruppo) { scena.remove(gruppo); gruppo.traverse((x) => { x.geometry?.dispose(); x.material?.dispose?.(); }); }
  gruppo = new T3.Group(); scena.add(gruppo);
  const D = R.D, G = D.G, L = D.lato, h = L / G; let su = 1, giu = 1; for (const a of D.alt) { if (a > su) su = a; if (-a > giu) giu = -a; }
  // esagerazione verticale, solo disegno: la terra più alta a 6% del lato, il fondale più profondo a 5%, con la radice per vedere i bassi fondali
  const zk = (a) => (a >= 0 ? (a / su) * 0.06 * L : -Math.pow(-a / giu, 0.5) * 0.05 * L); V = (0.05 * L) / (giu / 1000); X = (x) => x * (L / M) - L / 2, Z = (y) => y * (L / M) - L / 2;
  // il terreno: terra e fondale in un solo foglio
  const g = new T3.PlaneGeometry(L, L, M, M); g.rotateX(-Math.PI / 2); const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let k = 0; k < pos.count; k++) { const gx = ((pos.getX(k) + L / 2) / L) * G, gy = ((pos.getZ(k) + L / 2) / L) * G, a = quota(D, gx, gy), c = Math.max(0, Math.min(G - 1, Math.floor(gy))) * G + Math.max(0, Math.min(G - 1, Math.floor(gx))), o = R.out[c];
    pos.setY(k, zk(a)); const cc = a >= 0 ? (acceso.terra ? coloreTerra(o.terra !== undefined || o.lago ? o : { terra: null }, a) : [0.2, 0.22, 0.25]) : coloreFondo(o.mare ? o : { mare: { fondo: -a } }); col.set(cc, 3 * k); }
  g.setAttribute('color', new T3.BufferAttribute(col, 3)); g.computeVertexNormals();
  terreno = new T3.Mesh(g, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })); gruppo.add(terreno);
  // il mare: superficie trasparente, tinta dal plancton
  if (acceso.mare) { const w = new T3.PlaneGeometry(L, L, G, G); w.rotateX(-Math.PI / 2); const p2 = w.attributes.position, c2 = new Float32Array(p2.count * 3);
    for (let k = 0; k < p2.count; k++) { const gx = Math.max(0, Math.min(G - 1, Math.floor(((p2.getX(k) + L / 2) / L) * G))), gy = Math.max(0, Math.min(G - 1, Math.floor(((p2.getZ(k) + L / 2) / L) * G))), o = R.out[gy * G + gx];
      const t = acceso.plancton && o.npp ? lg(o.npp.NPP, 5, 600) : 0; c2.set([0.12 + 0.1 * t, 0.42 + 0.35 * t, 0.72 - 0.25 * t], 3 * k); p2.setY(k, 0); }
    w.setAttribute('color', new T3.BufferAttribute(c2, 3)); acqua = new T3.Mesh(w, new T3.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.45, roughness: 0.25, metalness: 0.1, depthWrite: false })); gruppo.add(acqua); } else acqua = null;
  // copepodi e creature: punti nell'acqua; il numero di punti per cella cresce col logaritmo di quanti ce ne sono davvero
  const nuvola = (chiave, quanti, colore, dim) => { const P = []; let n = 0;
    for (let c = 0; c < G * G; c++) { const o = R.out[c]; if (!o.rete) continue; const q = quanti(o); for (let i = 0; i < q; i++) { const u = hash(c * 31 + i * 7 + chiave.length), v = hash(c * 17 + i * 13 + 5), w = hash(c * 7 + i * 3 + 11);
      P.push(X((c % G + u) * (M / G)), zk(-Math.min(o.mare.fondo, 50) * w) * 0.95 - 0.2, Z((((c / G) | 0) + v) * (M / G))); n++; } }
    if (!n) return; const gg = new T3.BufferGeometry(); gg.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); gruppo.add(new T3.Points(gg, new T3.PointsMaterial({ color: colore, size: dim, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }))); };
  if (acceso.copepodi && st.g >= 5) nuvola('copepodi', (o) => Math.round(2 * lg(o.rete.copepodi.biomassa, 1e-5, 1e-2) * 6), 0xe8e2c8, h * 0.08);
  if (acceso.creature && st.g >= 5) nuvola('creature', (o) => (o.rete.creatura.vive ? 1 + Math.round(4 * lg(o.rete.creatura.densita, 1e-4, 1)) : 0), 0xff6f61, h * 0.22);
  // gli animali di terra: un segno per specie in un punto di terra scelto con l'indirizzo, alto quanto la radice cubica della massa
  if (acceso.animali && st.g >= 5 && D.fauna.length) { const terre = D.terre.map(([c]) => c);
    D.fauna.forEach((f, i) => { const c = terre[Math.floor(hash(i * 97 + 3) * terre.length)], x = (c % G) + hash(i * 5 + 1), y = ((c / G) | 0) + hash(i * 11 + 2), s = Math.max(0.12, Math.cbrt(f.massa)) * h * 0.12;
      const m = new T3.Mesh(new T3.SphereGeometry(s, 12, 8), new T3.MeshStandardMaterial({ color: f.gruppo === 'carnivoro' ? 0xe0533d : 0xf2c14e, emissive: f.gruppo === 'carnivoro' ? 0x501008 : 0x3a2a00, roughness: 0.6 }));
      m.position.set(X(x * (M / G)), zk(Math.max(0, quota(D, x, y))) + s, Z(y * (M / G))); m.userData = { specie: f }; gruppo.add(m); }); }
  if (!cam.userData.messa) { cam.position.set(L * 0.35, L * 0.62, L * 0.95); ctl.target.set(0, 0, 0); cam.userData.messa = true; }
}
const hash = (n) => { let x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }; // posizioni dei segni nella cella: solo disegno
function scegli(e) {
  const r = $('vista').getBoundingClientRect(), m = new T3.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), ray = new T3.Raycaster(); ray.setFromCamera(m, cam);
  const animali = gruppo.children.filter((x) => x.userData.specie), hA = ray.intersectObjects(animali)[0];
  if (hA) { const f = hA.object.userData.specie, D = R.D; $('punto').innerHTML = `<h3>${f.gruppo} ${f.termia}</h3><table><tr><td>massa</td><td>${fmtM(f.massa)}</td></tr><tr><td>quanti</td><td>${f.densita.toPrecision(2)} per km², circa ${Math.round(f.densita * D.areaKm2).toLocaleString('it-IT')} sull’isola</td></tr><tr><td>vive</td><td>${f.vita?.toPrecision(2) ?? '—'} anni</td></tr></table><p class="nota">I corpi sono nella pagina degli animali (animali.html).</p>`; return; }
  const piani = [terreno, acqua].filter(Boolean), hit = ray.intersectObjects(piani)[0]; if (!hit) return;
  const D = R.D, G = D.G, gx = Math.floor(((hit.point.x + D.lato / 2) / D.lato) * G), gy = Math.floor(((hit.point.z + D.lato / 2) / D.lato) * G); if (gx < 0 || gy < 0 || gx >= G || gy >= G) return;
  st.sel = gy * G + gx; $('punto').innerHTML = dettaglioHTML(R, st.sel);
}
const fmtM = (m) => (m < 1 ? `${+(m * 1e3).toPrecision(2)} g` : m < 1e3 ? `${+m.toPrecision(2)} kg` : `${+(m / 1e3).toPrecision(2)} t`);
function pannello() {
  const D = R.D, A = (D.passoKm * 1e3) ** 2; let nppT = 0, nppM = 0, cre = 0, vive = 0, nM = 0, bat = 0;
  for (const o of R.out) { if (o.terra) nppT += o.terra.NPP * A; if (o.rete) { nM++; nppM += o.npp.NPP * A; cre += o.rete.creatura.densita * o.strato * A; if (o.rete.creatura.vive) vive++; bat += o.rete.microbioma.cellule; } }
  const f = (x) => (x >= 1e4 ? x.toExponential(1).replace('e+', '·10^') : (+x.toPrecision(2)).toLocaleString('it-IT'));
  const righe = [['Isola', `${f(D.areaKm2)} km²`], ['Aria', `${(D.pressione / 1e5).toFixed(2)} bar, O₂ ${R.pO2.toPrecision(2)}`], ['Terra produce', st.g ? `${f(nppT / 1e6)} t C/anno` : '—'], ['Mare produce', st.g >= 2 ? `${f(nppM / 1e6)} t C/anno` : '—'],
    ['Batteri nel mare', nM && st.g >= 2 ? `${f(bat / nM)} per mL` : '—'], ['Creature', st.g >= 5 ? (vive ? `${f(cre)} (in ${vive} celle)` : 'nessuna: fame') : '—'], ['Animali di terra', st.g >= 5 ? `${D.fauna.length} specie` : '—']];
  $('numeri').innerHTML = righe.map(([k, v]) => `<div class="r"><span>${k}</span><b>${v}</b></div>`).join('');
  $('gradino').textContent = GRADINI[st.g]; $('resaV').textContent = `${Math.round(st.resa * 100)}%`; $('titolo').textContent = `Seme ${D.seme} · ${D.nome.replace('cosmo 1/galassia 0/', '').replace(' di ', ' · ')}`;
}
function aggiorna() { R = calcola(); costruisci(); pannello(); $('punto').innerHTML = dettaglioHTML(R, st.sel); }
window.addEventListener('DOMContentLoaded', () => {
  init();
  $('seme').innerHTML = SEMI.map((d, i) => `<option value="${i}">seme ${d.seme}</option>`).join('');
  $('strati').innerHTML = STRATI.map(([k, n, c]) => `<label class="s"><input type="checkbox" data-k="${k}" ${acceso[k] ? 'checked' : ''}><i style="background:${c}"></i>${n}</label>`).join('');
  for (const x of document.querySelectorAll('[data-k]')) x.onchange = () => { acceso[x.dataset.k] = x.checked; costruisci(); };
  $('seme').onchange = (e) => { st.seme = +e.target.value; st.sel = null; cam.userData.messa = false; aggiorna(); };
  $('g').oninput = (e) => { st.g = +e.target.value; aggiorna(); };
  $('resa').oninput = (e) => { st.resa = +e.target.value / 100; aggiorna(); };
  $('resa').value = Math.round(st.resa * 100); aggiorna();
});
