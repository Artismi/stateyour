// tempo.js — IL TEMPO E I RAMI nel menu ≡ (menu.js, la voce «Il tempo»). Il tempo è una coordinata come lo spazio, e così le
// realtà alternative (i rami): la vista è f(indirizzo, zoom, istante, ramo). Qui si sceglie l'istante come un fotogramma
// (avanti, indietro, un salto) e il ramo; l'animazione è un interruttore. Il visore non calcola niente: legge e comanda il
// «quando» della camera (window.__camera.quando, tempo/quando.js) e i suoi rami (cosmoOra, nelCosmo: laboratorio.js).
import { ico } from './icone.js';
import { C } from './dati.js';
import { ramiCosmo, cosmoBase } from '../camera/cosmo.js';
import { ANNO } from '../camera/leggi.js';
import { OGGI, scrivi, leggi, daSecondi, inSecondi, piuFs, differenzaFs } from '../tempo/istante.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const voce = (az, icona, testo, { off = false, on = false, titolo = '' } = {}) => `<button data-v-azione="${az}"${off ? ' disabled' : ''} class="${on ? 'on' : ''}"${titolo ? ` title="${esc(titolo)}"` : ''}>${ico(icona)}<span>${testo}</span></button>`;
// le unità, dalla più piccola (in secondi): per dire una durata e per leggerla
const UNITA = [[1e-15, 'femtosecondi', ['fs']], [1e-12, 'picosecondi', ['ps']], [1e-9, 'nanosecondi', ['ns']], [1e-6, 'microsecondi', ['µs', 'us']], [1e-3, 'millisecondi', ['ms']],
  [1, 'secondi', ['s', 'sec', 'secondi', 'secondo']], [60, 'minuti', ['min', 'minuti', 'minuto']], [3600, 'ore', ['h', 'ora', 'ore']], [86400, 'giorni', ['g', 'giorno', 'giorni']],
  [ANNO, 'anni', ['a', 'anno', 'anni']], [1e6 * ANNO, 'milioni di anni', ['ma', 'milioni']], [1e9 * ANNO, 'miliardi di anni', ['ga', 'miliardi']]];
const cifre = (x) => x.toLocaleString('it-IT', { maximumSignificantDigits: 4 });
/** Una durata in secondi, a parole. */
const UNO = { femtosecondi: 'femtosecondo', picosecondi: 'picosecondo', nanosecondi: 'nanosecondo', microsecondi: 'microsecondo', millisecondi: 'millisecondo', secondi: 'secondo', minuti: 'minuto', ore: 'ora', giorni: 'giorno', anni: 'anno', 'milioni di anni': 'milione di anni', 'miliardi di anni': 'miliardo di anni' };
export function durata(s) { const a = Math.abs(s); if (a === 0) return '0'; let u = UNITA[0]; for (const x of UNITA) if (a >= x[0] * 0.9999) u = x; const n = cifre(a / u[0]); return `${n} ${n === '1' ? UNO[u[1]] : u[1]}`; }
/** L'istante a parole: «oggi» è l'istante 0 (il mondo di adesso, istante.js), gli altri contati da lì. */
export function diciIstante(I) {
  if (I.s === 0n && I.fs === 0) return 'oggi';
  const t = I.s === 0n || I.s === -1n ? Number(differenzaFs(OGGI, I)) * 1e-15 : inSecondi(I); // (vicino a oggi: dai femtosecondi esatti)
  return `oggi ${t < 0 ? '−' : '+'} ${durata(t)}`;
}
/** Legge un istante scritto: «s:fs» (esatto), «oggi», o un numero con l'unità contato da oggi (negativo: nel passato). */
export function leggiIstante(testo) {
  const x = String(testo || '').trim().replace(/−/g, '-').toLowerCase(); if (!x || x === 'oggi' || x === '0') return OGGI;
  if (/^-?\d+:\d+$/.test(x)) return leggi(x);
  const m = /^([+-]?\d[\d.]*(?:,\d+)?(?:e[+-]?\d+)?)\s*(.*)$/.exec(x.replace(/\s+di anni$/, '')); if (!m) return null;
  const n = Number(m[1].replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); if (!Number.isFinite(n)) return null;
  const nome = m[2].trim(), u = nome ? UNITA.find((y) => y[2].includes(nome) || y[1] === nome) : UNITA[5]; if (!u) return null;
  return u[0] < 1 ? piuFs(OGGI, Math.round(n * u[0] * 1e15)) : daSecondi(n * u[0]);
}
// un ramo a parole (gli eventi di cosmo.js: l'impatto spostato del pianeta parallelo, il mantello)
function diciRamo(cosmo) {
  const r = ramiCosmo(cosmo), ev = Object.entries(r); if (!ev.length) return `Il cosmo di partenza (cosmo ${cosmoBase(cosmo)}): nessun evento cambiato`;
  return ev.map(([k, v]) => { const i = /pianeta (\d+)\/impatto (\d+)\/dove$/.exec(k), p = /^mantello\/\d+\/\d+\/(\d+)$/.exec(k);
    return i ? `l'impatto ${i[2]} del pianeta ${+i[1] + 1} è caduto altrove (variante ${v})` : p ? `il mantello del pianeta ${+p[1] + 1} è partito da un altro stato (variante ${v})` : `${k}: variante ${v}`; }).join('; ');
}

export function paginaTempo() {
  const c = C(), q = c?.quando; if (!q) return '<p class="nota">Il tempo non è ancora pronto.</p>';
  const I = q.istante, dopo = q.anteprima(1), passo = dopo ? Number(differenzaFs(I, dopo)) * 1e-15 : 0, cosmo = c.cosmoOra, nuovo = document.querySelector('#pannello [data-ramo-p]:not([data-ramo-p="|0"])');
  const rami = [...new Set([cosmo != null ? cosmoBase(cosmo) : null, ...q.rami, cosmo].filter((x) => x != null).map(String))];
  return `<p class="nota" style="margin:0 0 14px;color:var(--avorio-50)">Il tempo è una coordinata come lo spazio. Ogni istante si raggiunge saltandoci, come un singolo fotogramma di un film: la scena si calcola per quell'istante, senza passare per quelli in mezzo. Far scorrere il tempo (l'animazione) costa molto di più: lo si accende a richiesta.</p>
    <h4>L'istante</h4><div class="riga-d"><span>guardi</span><b data-v-ist="parole">${esc(diciIstante(I))}</b></div><div class="riga-d"><span>scritto esatto (secondi : femtosecondi)</span><b data-v-ist="esatto">${esc(scrivi(I))}</b></div>
    ${q.fonte ? `<div class="voci">${voce('t-passo:-1', 'g-indietro', 'Un fotogramma indietro', { titolo: `− ${durata(passo)}` })}${voce('t-passo:1', 'g-avanti', 'Un fotogramma avanti', { titolo: `+ ${durata(passo)}` })}${voce('t-oggi', 'annulla', 'Torna a oggi', { off: I.s === 0n && I.fs === 0 })}</div>
      <p class="nota" style="margin:4px 0 10px;color:var(--avorio-50)">Un fotogramma è ${esc(durata(passo))}: quanto il tempo scorrerebbe in un secondo alla velocità scelta (<kbd>,</kbd> e <kbd>.</kbd> la cambiano).</p>
      <div class="campo"><input id="v-istante" spellcheck="false" placeholder="−3 ore · 1e9 anni · 300 fs · s:fs" title="un istante contato da oggi (negativo: nel passato), o scritto esatto s:fs"><button class="v-bottone" data-v-azione="t-salta">salta</button></div>
      <label class="inter">L'animazione: il tempo che scorre (costa molto)<input type="checkbox" data-v-tempo-anim ${q.animazione ? 'checked' : ''}></label>`
    : '<p class="nota" style="color:var(--avorio-50)">Qui, sulla mappa piatta, lo stato c\'è solo oggi: i fotogrammi si sfogliano nello spazio (3D) e nel bagno molecolare. L\'istante resta quello di prima, e la vista dopo riparte da lì.</p>'}
    <h4 style="margin-top:18px">La realtà (il ramo)</h4><p class="nota" style="margin:0 0 8px;color:var(--avorio-50)">Un ramo è lo stesso universo in cui un evento è andato diversamente: tutto il resto è identico, cambia solo ciò che ne discende. Si passa da un ramo all'altro nello stesso luogo e allo stesso istante.</p>
    <div class="voci">${rami.map((r) => voce(`t-ramo:${encodeURIComponent(r)}`, 'ramo', esc(diciRamo(r)), { on: r === String(cosmo) })).join('')}${voce('ramo', 'seme', 'Un ramo nuovo: un pianeta parallelo', { off: !nuovo, titolo: 'lo stesso pianeta in un cosmo dove un solo evento è andato diversamente' })}</div>`;
}
/** Mentre la pagina è aperta (e l'animazione scorre): si riscrive solo l'istante, non la pagina (che perderebbe i clic). */
export function aggiornaTempo(pagina) {
  const q = C()?.quando, a = pagina.querySelector('[data-v-ist="parole"]'), b = pagina.querySelector('[data-v-ist="esatto"]'); if (!q || !a || !b) return;
  const I = q.istante; a.textContent = diciIstante(I); b.textContent = scrivi(I);
}
/** Un comando della pagina (data-v-azione «t-…»): true se era suo. */
export function azioneTempo(az, arg, hud) {
  const c = C(), q = c?.quando; if (!q || !az.startsWith('t-')) return false;
  if (az === 't-passo') q.passo(+arg);
  else if (az === 't-oggi') q.salta(OGGI);
  else if (az === 't-salta') { const I = leggiIstante(document.getElementById('v-istante')?.value); if (I) { q.salta(I); hud?.avvisa?.(`Si salta a ${diciIstante(I)}`); } else hud?.avvisa?.('Questo istante non si legge', { rosso: true }); }
  else if (az === 't-ramo') c.nelCosmo(decodeURIComponent(arg));
  return true;
}
/** L'interruttore dell'animazione: true se era suo. */
export function cambiaTempo(e) { if (!('vTempoAnim' in e.target.dataset)) return false; const q = C()?.quando; if (q) q.animazione = e.target.checked; return true; }
