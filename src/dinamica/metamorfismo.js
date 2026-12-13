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

// FACIES METAMORFICHE — DATO DEBOLE (nessun manuale letto: note universitarie). Limiti (Università di Houston, GEOS 1330,
// letto): zeolite < 250 °C e < 4 kbar; scisti verdi 250–450 °C, 2–9 kbar; anfibolite 450–700 °C, 2–9 kbar; granulite > 700 °C,
// 4–10 kbar; eclogite > 10 kbar. Passaggio anfibolite → granulite ~650–700 °C (lucidi del cap. 25 di Winter, letti).
// Wikipedia: scisti verdi 300–450 °C. Gli scisti blu (alta P, bassa T) non hanno numeri letti: non si assegnano.
export const FACIES_DEBOLI = { debole: true, zeolite: 250, verdi: 450, anfibolite: 700, eclogiteP: 10 };
export function facies(T, P, f = FACIES_DEBOLI) {
  if (P > f.eclogiteP) return T < f.zeolite ? 'indefinita' : 'eclogite';
  if (T < f.zeolite) return 'zeolite';
  if (T < f.verdi) return 'scisti verdi';
  if (T < f.anfibolite) return 'anfibolite';
  return 'granulite';
}
