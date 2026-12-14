// Ecosistema (passo 8): la regola di Tilman su specie finte, le risorse senza animali. Dossier 24.
import { ecosistema, MARE } from '../src/vita/ecosistema.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const vuoto = ecosistema([], { giorni: 400 });
const Patteso = MARE.K * (1 - MARE.cade / MARE.prof / MARE.mu); // senza copepodi le alghe si fermano dove crescita = caduta
const soli = ecosistema([], { giorni: 400, Z: 0, mare: { Z0: 0 } });
ok(Math.abs(soli.P / Patteso - 1) < 1e-3, `senza nessuno le alghe arrivano a K(1 − caduta/μ): ${soli.P.toPrecision(4)} contro ${Patteso.toPrecision(4)}`);
ok(soli.D > MARE.D0, `il cibo sciolto sta sopra quello del mare aperto, perché le alghe ne cedono (${soli.D.toPrecision(3)})`);
ok(vuoto.Z > 0 && Number.isFinite(vuoto.Z), `i copepodi vivono sulle alghe (${vuoto.Z.toPrecision(3)})`);
const s = (nome, R) => ({ nome, cibo: 'acqua', modo: 'nuota', R, tot: 1e-8, Cb: 1e-3, impronta: 0 });
const due = ecosistema([s('forte', 0.01), s('debole', 0.015)], { giorni: 3000, Z: 0, mare: { Z0: 0 } });
ok(due.specie[0].vive && !due.specie[1].vive, 'due specie sullo stesso cibo: resta quella con R* più basso');
ok(Math.abs(due.P / 0.01 - 1) < 0.01, `il cibo scende al suo R*: ${due.P.toPrecision(4)}`);
const muore = ecosistema([s('troppo', 0.5)], { giorni: 2000, Z: 0, mare: { Z0: 0 } });
ok(!muore.specie[0].vive, 'chi ha R* sopra il cibo possibile si estingue');
const f = (nome, impronta) => ({ nome, cibo: 'luce', modo: 'fermo', R: 0.1, tot: 1e-8, Cb: 1e-3, impronta });
const spazio = ecosistema([f('a', 1e-4)], { giorni: 3000 });
ok(Math.abs(spazio.specie[0].N * 1e-4 - 1) < 0.02, `chi sta fermo riempie il fondo e si ferma: occupa ${(spazio.specie[0].N * 1e-4).toFixed(3)} m²`);
process.exit(rossi ? 1 : 0);
