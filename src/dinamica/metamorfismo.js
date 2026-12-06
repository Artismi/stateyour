// METAMORFISMO: quale polimorfo di Al₂SiO₅ (cianite, andalusite, sillimanite) è stabile a (T, P). È il termometro e
// barometro più usato delle rocce pelitiche. Dati (Pattison 1992, J. Geol. 100, letto): punto triplo 550 °C, 4,5 kbar;
// pendenze cianite=andalusite 11,5 bar/°C, cianite=sillimanite 20,7 bar/°C, andalusite=sillimanite −16,0 bar/°C. Le
// tre curve sono rette per il punto triplo (approssimazione dichiarata: lontano dal punto triplo le curve piegano).
// Soglia bassa del metamorfismo regionale (inizio degli scisti verdi): 300–450 °C, 2–10 kbar (letto solo su Wikipedia,
// «Greenschist»; prehnite-pumpellyite 250–350 °C: dossier 15 §5). Nessun manuale letto: resta un dato debole.
export const PATTISON = { T: 550, P: 4.5, kyAnd: 0.0115, kySil: 0.0207, andSil: -0.016 }; // °C, kbar, kbar/°C

// T in °C, P in kbar → 'cianite' | 'andalusite' | 'sillimanite'
export function alluminosilicato(T, P, d = PATTISON) {
  const dT = T - d.T, dP = P - d.P;
  if (dT <= 0) return dP > d.kyAnd * dT ? 'cianite' : 'andalusite'; // a bassa T: sopra la curva Ky=And la cianite
  if (dP > d.kySil * dT) return 'cianite';
  return dP > d.andSil * dT ? 'sillimanite' : 'andalusite';
}
