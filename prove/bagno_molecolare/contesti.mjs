// contesti.mjs — i quattro luoghi della prova, presi dall'universo (nessun numero scelto a mano: il primo mare col vento
// del catalogo, test/mare_col_vento.mjs, la sua aria e la sua roccia; e il primo pianeta della prima stella in vita della
// galassia 0 con un'atmosfera di metano)
import * as CO from '../../src/camera/cosmo.js';
import * as MA from '../../src/camera/mare.js';
import { minerali } from '../../src/camera/chimica.js';
import { mareColVento } from '../../test/mare_col_vento.mjs';
import { luogoDelModello, granoDi } from '../../src/molecole_pdb/bagno_luogo.js';
import { cellaDi } from '../../src/molecole_pdb/minerali_celle.js';

export function contesti() {
  const m = mareColVento(), p = m.P, k = JSON.stringify(m.via), { lon, lat } = m.aperto;
  const camp = (L) => MA.campioneAcqua(m.st, { lon, lat, latoM: L });
  const lista = minerali({ composizione: p.composizione, T: p.clima.T, ossidato: p.atmosfera.ferro?.grado, acqua: p.clima.acqua });
  // la roccia: il primo punto (in passi di 1 µm verso est) il cui grano ha la cella con le posizioni in tabella
  let ir = null; for (let i = 0; i < 50 && !ir; i++) { const ind = `${k}/roccia/${lon.toFixed(4)}/${lat.toFixed(4)}/${i}`; if (cellaDi(granoDi(lista, ind).nome)?.atomi) ir = ind; }
  const altro = (() => { for (let sid = 0; sid < 60; sid++) { const s0 = CO.galassia(1, 0).stelle[sid]; if (!s0 || s0.stato !== 'in vita') continue; for (const q of CO.sistema(1, 0, sid).pianeti) if ((q.atmosfera?.gas?.CH4 || 0) > 0.5) return { via: { cosmo: 1, galassia: 0, stella: sid, pianeta: q.id }, P: q }; } })();
  const coloreRoccia = (nome) => lista.find((x) => x.nome === nome)?.colore;
  const L = [
    luogoDelModello({ indirizzo: `${k}/mare/${lon.toFixed(4)}/${lat.toFixed(4)}`, lato: 60, mezzo: 'acqua', pianeta: p, campione: camp(6e-9), coloreSopra: MA.coloreMare(m.st, lon, lat) }),
    luogoDelModello({ indirizzo: `${k}/aria/${lon.toFixed(4)}/${lat.toFixed(4)}`, lato: 200, mezzo: 'aria', pianeta: p, coloreSopra: [150, 180, 220] }),
    luogoDelModello({ indirizzo: ir, lato: 50, mezzo: 'roccia', pianeta: p, minerali: lista, porosita: 0.3, saturazione: 0.6, campione: camp(5e-9) }),
    luogoDelModello({ indirizzo: `${JSON.stringify(altro.via)}/aria/0/0`, lato: 100, mezzo: 'aria', pianeta: altro.P, coloreSopra: [190, 170, 120] }),
  ];
  L[2].coloreSopra = coloreRoccia(L[2].fasi[0].minerale);
  L.forEach((l, i) => { l.nome = ['mare', 'aria', 'roccia', 'altro pianeta'][i]; });
  L[3].dove = `aria di ${JSON.stringify(altro.via)}`;
  return L;
}
