// bagno.worker.js — il moto termico del bagno molecolare in un filo (bagno_moto.js agita): riceve la scena di bagno.js,
// dà le velocità di Maxwell–Boltzmann alla temperatura del luogo e risponde a ogni { passi, dt } con le posizioni nuove.
import { avviaMoto, agita, coordinate } from './bagno_moto.js';
let S = null;
self.onmessage = ({ data }) => {
  if (data.scena) { S = data.scena; avviaMoto(S, { indirizzo: S.indirizzo, T: data.T }); self.postMessage({ pronto: true }); return; }
  if (!S) return;
  let X = null; for (let i = 0; i < (data.passi || 1); i++) X = agita(S, data.dt || 2);
  const P = Float32Array.from(X || coordinate(S)); self.postMessage({ posizioni: P, passo: S.moto.passo }, [P.buffer]);
};
