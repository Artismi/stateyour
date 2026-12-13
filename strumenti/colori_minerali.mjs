// colori_minerali.mjs — dossier 19 §2: colore delle rocce del catalogo dai modi mineralogici (minerali.js). Modi e grane [a memoria, DEBOLI].
import { coloreRoccia } from '../src/dinamica/minerali.js';
import { LITOLOGIE } from '../src/dinamica/litologie.js';
const MODI = {
  calcareMassiccio: [{ calcite: .975, illite: .02, carbonio: .005 }, 5],
  calcareSottile: [{ calcite: .90, illite: .08, quarzo: .01, carbonio: .01 }, 5],
  dolomia: [{ dolomite: .97, calcite: .03 }, 100],
  arenariaEolica: [{ quarzo: .95, microclino: .03, caolinite: .01 }, 200, { goethite: .005, ematite: .003 }],
  arenariaRossa: [{ quarzo: .70, microclino: .10, illite: .15, calcite: .02 }, 200, { ematite: .03 }],
  siltiteRossa: [{ quarzo: .40, illite: .45, muscovite: .06, calcite: .05 }, 30, { ematite: .04 }],
  argillite: [{ illite: .5, quarzo: .25, clorite: .1, caolinite: .1, carbonio: .02, pirite: .01 }, 10],
  marna: [{ calcite: .5, illite: .35, quarzo: .1, carbonio: .005 }, 5],
  argilla: [{ illite: .35, montmorillonite: .2, caolinite: .1, calcite: .15, quarzo: .18, carbonio: .005 }, 10],
  flysch: [{ quarzo: .35, illite: .3, calcite: .2, albite: .1, clorite: .05, carbonio: .005 }, 50],
  granito: [{ quarzo: .30, microclino: .35, albite: .25, biotite: .06, muscovite: .03, magnetite: .01 }, 2000],
  gneiss: [{ quarzo: .30, microclino: .20, albite: .25, biotite: .15, orneblenda: .08, magnetite: .02 }, 1000],
  scisto: [{ muscovite: .35, quarzo: .30, biotite: .15, clorite: .1, almandino: .07, albite: .03 }, 500],
  basalto: [{ labradorite: .5, augite: .33, olivina: .07, magnetite: .05, ilmenite: .02 }, 200],
};
for (const [n, [m, g, v]] of Object.entries(MODI)) { const c = coloreRoccia(m, g, v); console.log(n.padEnd(17), c.map((v) => v.toFixed(3)).join(' '), ' prima', LITOLOGIE[n].colore.join(' ')); }
