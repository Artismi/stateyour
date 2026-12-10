// avvio.js — capostipiti, scheda dell'animale, comandi, ciclo
async function apri() {
  const j = JSON.parse(PACCO.dati);
  for (const c of j) { const n = 3 * c.p.n, d = c.p.q, q = new Float32Array(d.length); for (let i = 0; i < d.length; i++) { if (i >= n) d[i] += d[i - n]; q[i] = d[i] * 2e-5; } c.p.q = q;
    c.p.siti.forEach((s) => { s.strati = s.strati.map((x) => ({ t: x[0], A: x[1], mat: x[2], rho: x[3], ...M.ROTTURA[x[2]] })); }); indice(c.p); }
  const u = M.serie('cosmo 1/vasca/indole', 'vita/vasca/indole'); let k = 0; const gauss = () => Math.sqrt(-2 * Math.log(1 - u(k++))) * Math.cos(2 * Math.PI * u(k++));
  V.capi = j.map((c) => { const gen = Float64Array.from(c.gen); for (let i = 0; i < 5; i++) gen[G0 + i] = gauss(); gen[G0] = 0.5 + Math.abs(gen[G0]); // nessuna stirpe discende da chi evitava il cibo
    return { gen, p: c.p }; });
  for (const c of V.capi) c.p.riposo = Float32Array.from(c.p.riposo); await Promise.all(V.capi.map((c) => new Promise((ok) => chiedi({ pelle: { ...c.p, q: null, byId: null } }, (r) => { c.veste = vesti(r.pelle); c.veste.fissa = true; ok(); }))));
  V.apporto = (1.3 * V.capi.reduce((s, c) => s + c.p.spesa, 0)) / ASS; V.grano = (V.apporto * VITA) * 1.2; // circa un granello al secondo, la spesa dei capostipiti più il 30%
  popola(); V.scelto = V.animali[0]; for (let i = 0; i < 14; i++) piove(0, 0, RV - 3, rnd() * ALT); $('avviso').textContent = ''; V.pronto = true;
}
function mette(c) { const a = crea(c.gen, c.p, { veste: c.veste }); V.entrato += vivo(a); return a; }
function popola() { V.capi.forEach(mette); }

const barra = (v) => `<i><b style="width:${Math.round(100 * Math.max(0, Math.min(1, v)))}%"></b></i>`, voglia = (x, si, no) => (x > 0.4 ? si : x < -0.4 ? no : null);
function pannello() {
  const c = V.cont; $('conti').innerHTML = `<b>${V.animali.length}</b> animali, <b>${V.uova.length}</b> uova, generazione <b>${V.genMax}</b><br>${c.nati} nati, ${c.fame} morti di fame, ${c.uccisi} uccisi, ${c.morsi} morsi`;
  $('eventi').innerHTML = V.eventi.map((e) => `<div>${e}</div>`).join('');
  const a = V.scelto; if (!a) { $('scheda').innerHTML = '<p class="t">Tocca un animale per conoscerlo.</p>'; return; }
  const p = a.p, t = p.tubo, B = boccaDi(a), d = B?.denti ?? 0, duri = [...new Set(p.est.filter((g) => g.duro).map((g) => NOMI[g.duro.mat] + (g.duro.fuori ? ' fuori' : ' dentro')))], app = p.est.length - 1;
  const ind = [voglia(a.ind[0], 'va verso il cibo', 'evita il cibo'), voglia(a.ind[1], 'si avvicina ai più grossi', 'fugge dai più grossi'), voglia(a.ind[2], 'insegue i più piccoli', 'evita i più piccoli')].filter(Boolean);
  $('scheda').innerHTML = `<h2><span style="background:rgb(${hsl(a.hue, 0.36, 0.5).map((v) => Math.round(v * 255))})"></span>Animale #${a.id}</h2><p class="t">${a.morto ? `<b>${{ fame: 'Morto di fame', ucciso: 'Ucciso', ingoiato: 'Ingoiato intero' }[a.morto]}</b>` : a.madre ? `Figlio di #${a.madre}, generazione ${a.genN}` : 'Capostipite'}</p>
 <dl><dt>Energia</dt><dd>${barra((a.E / a.p0.costo + FAME) / (1 + FAME))}</dd><dt>Integrità</dt><dd>${barra(1 - a.perso / a.p0.massa)}</dd><dt>Massa</dt><dd>${massa(a.p0.massa - a.perso)}</dd><dt>Corpo</dt><dd>${num(p.L * 100)} cm, ${app} ${app === 1 ? 'appendice' : 'appendici'}</dd><dt>Nuoto</dt><dd>${num(p.v * 1e3)} mm/s, ${num(p.f)} battiti al secondo</dd><dt>Occhi</dt><dd>${dicoOcchi(p)}</dd><dt>Bocca</dt><dd>${B ? `larga ${num(B.r * 2e3)} mm, ${t.avanti > 0.5 ? 'davanti' : t.avanti < -0.5 ? 'dietro' : 'di lato'}${d ? `, ${d} ${d > 1 ? 'denti' : 'dente'}` : ''}` : 'persa'}</dd><dt>Intestino</dt><dd>${t ? `${num(t.L * 100)} cm, ${t.e >= 0.5 ? 'due aperture' : 'sacco cieco'}` : 'nessuno'}</dd><dt>Pancia</dt><dd>${t ? barra(pancia(a) / t.posto) : '–'}</dd><dt>Parti dure</dt><dd>${duri.join(', ') || 'nessuna'}</dd><dt>Indole</dt><dd>${ind.join(', ') || 'vaga a caso'}</dd><dt>Morsi</dt><dd>${a.dati} dati, ${a.subiti} subiti</dd><dt>Figli</dt><dd>${a.figli}</dd></dl>`;
  if (!a.morto) { panorama(a); $('scheda').append(Object.assign(document.createElement('p'), { className: 't', textContent: p.occhi.length ? 'Il mondo visto dai suoi occhi, a giro d’orizzonte. Al centro dove nuota; nero dove non guarda.' : 'Non vede niente: è cieco.' }), quadro); }
}

const gradi = (x) => { const g = (x * 180) / Math.PI; return g < 1 ? num(g * 60, 0) + '′' : num(g, g < 10 ? 1 : 0) + '°'; };
function dicoOcchi(p) { if (!p.occhi.length) return 'nessuno'; const o = p.occhi.reduce((a, b) => (b.R[2] > a.R[2] ? b : a)); return `${p.occhi.length}: ${o.nome}${o.M > 1 ? ` (${o.M} unità)` : ''}, distingue ${gradi(o.drho)}, un granello a ${num(o.R[2] * 100, 0)} cm`; }
const quadro = Object.assign(document.createElement('canvas'), { width: 180, height: 60 }); quadro.style.cssText = 'width:100%;border-radius:6px;display:block'; quadro.setAttribute('aria-label', 'Panorama visto dall’animale');
/** Ogni direzione la guarda l'occhio più nitido che ci arriva; gli oggetti più piccoli di ciò che l'occhio distingue si sciolgono nello sfondo. */
function panorama(a) {
  const x = quadro.getContext('2d'), W = 60, H = 20, O = occhiMondo(a), av = a.yaw + a.p.verso, ris = new Float32Array(W * H); x.fillStyle = '#000'; x.fillRect(0, 0, 180, 60);
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { const t = av - ((i + 0.5) / W - 0.5) * 2 * Math.PI, e = (0.5 - (j + 0.5) / H) * 2.1, d = [Math.cos(e) * Math.cos(t), Math.cos(e) * Math.sin(t), Math.sin(e)]; let r = 0; for (const o of O) if ((!r || o.drho < r) && guarda(a, o, d)) r = o.drho; ris[j * W + i] = r; if (r) { const l = Math.round(26 + 30 * (0.5 + e / 2.1)); x.fillStyle = `rgb(${l * 0.6},${l * 1.5},${l * 1.6})`; x.fillRect(i * 3, j * 3, 3, 3); } }
  const cose = [...V.cibo.map((c) => [c.x, c.y, c.z, LARGO(c), c.tipo ? [205, 70, 60] : [190, 225, 110]]), ...V.animali.filter((b) => b !== a).map((b) => [b.x, b.y, 1.5, 2 * b.p.Ri * CM, hsl(b.hue, 0.5, 0.6).map((v) => v * 255)])];
  const test = a.S.length ? a.S[0] : a; for (const [cx, cy, cz, s, col] of cose) { const dx = cx - a.x, dy = cy - a.y, dz = cz - (test.z ?? 1.5), r = Math.hypot(dx, dy, dz); let t = av - Math.atan2(dy, dx); t = Math.atan2(Math.sin(t), Math.cos(t)); const e = Math.asin(dz / r), i = Math.floor((t / (2 * Math.PI) + 0.5) * W), j = Math.floor((0.5 - e / 2.1) * H), q = j >= 0 && j < H ? ris[j * W + Math.min(W - 1, i)] : 0; if (!q) continue;
    const g = s / Math.max(1, r), l = Math.hypot(g, q), k = Math.min(1, (g / l) ** 2) * Math.exp(-0.003 * r); if (k < 0.02) continue; const R = Math.max(0.8, (l / 2 / (2 * Math.PI)) * 180), X = (t / (2 * Math.PI) + 0.5) * 180, Y = (0.5 - e / 2.1) * 60, z = x.createRadialGradient(X, Y, 0, X, Y, R * 1.3), c = col.map(Math.round).join(); z.addColorStop(0, `rgba(${c},${k})`); z.addColorStop(Math.min(0.95, g / l) * 0.7, `rgba(${c},${k})`); z.addColorStop(1, `rgba(${c},0)`); x.fillStyle = z; x.beginPath(); x.arc(X, Y, R * 1.3, 0, 7); x.fill(); }
}

const premi = (id, f) => $(id).addEventListener('click', f);
premi('pausa', () => { V.pausa = !V.pausa; $('pausa').textContent = V.pausa ? 'Riprendi' : 'Pausa'; });
premi('raggi', () => { V.raggi = !V.raggi; $('raggi').setAttribute('aria-pressed', V.raggi); });
premi('segui', () => { if (!V.segui && (!V.scelto || V.scelto.morto)) return; V.segui = !V.segui; if (V.segui) CAM.d = Math.max(14, V.scelto.p.R * CM * 4); else { CAM.d = 66; CAM.x = CAM.y = 0; } });
document.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { V.vel = +b.dataset.v; document.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
$('cibo').addEventListener('input', (e) => { V.flusso = +e.target.value; $('ciboV').textContent = num(V.flusso, 1) + '×'; });
premi('versa', () => { const s = V.segui && V.scelto ? V.scelto : { x: 0, y: 0 }; for (let i = 0; i < 14; i++) piove(s.x, s.y, 7, ALT * (0.5 + 0.5 * rnd())); });
let inArrivo = 0; const scriviNuovo = () => { $('nuovo').textContent = inArrivo ? `In arrivo: ${inArrivo}` : 'Corpo a caso'; };
premi('nuovo', () => { inArrivo++; scriviNuovo(); chiedi({ seme: `cosmo 1/vasca/nuovo/${semeV}/${rnd()}` }, (r) => { inArrivo--; scriviNuovo(); if (!r.p) return; V.scelto = mette({ gen: r.gen, p: indice(r.p), veste: vesti(r.pelle) }); dico(`arriva #${V.scelto.id}, un corpo a caso`); }); });
premi('capi', () => V.capi && popola());
premi('scheda', () => $('scheda').classList.toggle('aperta')); // nel riquadro stretto la scheda è una striscia: toccarla la apre

// trascinare ruota, rotella o pizzico avvicina, toccare sceglie
const dita = new Map(); let mosso = 0, pizzico = 0; const zoom = (k) => { CAM.d = Math.max(6, Math.min(110, CAM.d * k)); };
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]); mosso = 0; });
cv.addEventListener('pointermove', (e) => { const d = dita.get(e.pointerId); if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; mosso += Math.abs(dx) + Math.abs(dy); dita.set(e.pointerId, [e.clientX, e.clientY]);
  if (dita.size === 1) { CAM.a -= dx * 0.006; CAM.e = Math.max(0.08, Math.min(1.5, CAM.e + dy * 0.005)); } else { const q = [...dita.values()], l = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (pizzico) zoom(pizzico / l); pizzico = l; } });
const alza = (e) => { if (dita.has(e.pointerId) && mosso < 6 && e.type === 'pointerup' && MT) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = null, bd = 26; for (const a of V.animali) for (const s of a.S) { const q = proietta([s.x, s.y, s.z]); if (q) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = a; } } } if (b) V.scelto = b; pannello(); } dita.delete(e.pointerId); pizzico = 0; };
cv.addEventListener('pointerup', alza); cv.addEventListener('pointercancel', alza); cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });

let ult = 0, pan = 0;
function ciclo(t) { const dt = Math.max(0, Math.min(0.05, (t - ult) / 1e3)); ult = t;
  if (V.pronto) { if (!V.pausa) { let r = dt * V.vel; while (r > 1e-6) { const q = Math.min(0.05, r); passo(q); r -= q; } } disegna(); if (t - pan > 250) { pan = t; pannello(); $('avviso').textContent = V.animali.length || V.uova.length ? '' : 'La vasca è vuota. Rimetti i capostipiti per ricominciare.'; } }
  requestAnimationFrame(ciclo); }
window.VASCA = { V, CAM, passo, totale, disegna, pannello, coda, attesa };
apri().catch((e) => { $('avviso').textContent = 'Errore: ' + e.message; console.error(e); }); requestAnimationFrame(ciclo);
