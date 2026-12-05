// granelli.c — involucro minimo di Box2D v3.1.1 (Catto, MIT) per il WebAssembly del progetto. Un solo mondo alla
// volta; i corpi si indicano con il loro numero d'ordine di creazione. Tutte le grandezze in unità SI (m, kg, s, rad).
// Le strutture passate per valore di Box2D restano qui dentro: verso JS solo numeri e puntatori a float.
#include "box2d/box2d.h"
#include <stdlib.h>

#define ESPORTA(n) __attribute__((export_name(#n)))

static b2WorldId mondo_id;
static int vivo = 0;
static b2BodyId *corpi = 0;
static int ncorpi = 0, capienza = 0;

ESPORTA(prendi) void *prendi(int n) { return malloc((size_t)n); }
ESPORTA(lascia) void lascia(void *p) { free(p); }

// Crea il mondo (distrugge il precedente). hz, smorz, spinta: rigidezza, smorzamento e velocità massima di
// separazione del contatto morbido (b2WorldDef.contactHertz, contactDampingRatio, maxContactPushSpeed).
ESPORTA(mondo) void mondo(float gx, float gy, float hz, float smorz, float spinta, int sonno) {
  if (vivo) b2DestroyWorld(mondo_id);
  b2WorldDef d = b2DefaultWorldDef();
  d.gravity = (b2Vec2){ gx, gy };
  if (hz > 0) d.contactHertz = hz;
  if (smorz > 0) d.contactDampingRatio = smorz;
  if (spinta > 0) d.maxContactPushSpeed = spinta;
  d.enableSleep = sonno != 0;
  d.workerCount = 1;
  mondo_id = b2CreateWorld(&d);
  vivo = 1; ncorpi = 0;
}

static int aggiungi(b2BodyId b) {
  if (ncorpi == capienza) {
    int nuova = capienza ? 2 * capienza : 256;
    b2BodyId *c = malloc(sizeof(b2BodyId) * (size_t)nuova);
    for (int i = 0; i < ncorpi; i++) c[i] = corpi[i];
    free(corpi); corpi = c; capienza = nuova;
  }
  corpi[ncorpi] = b;
  return ncorpi++;
}

static b2ShapeDef forma(float densita, float mu, float rest, float rotolio) {
  b2ShapeDef s = b2DefaultShapeDef();
  s.density = densita;
  s.material.friction = mu;
  s.material.restitution = rest;
  s.material.rollingResistance = rotolio;
  return s;
}

// Segmento fisso (pavimento, pareti, piano inclinato).
ESPORTA(segmento) int segmento(float x1, float y1, float x2, float y2, float mu) {
  b2BodyDef bd = b2DefaultBodyDef();
  b2BodyId b = b2CreateBody(mondo_id, &bd);
  b2ShapeDef s = forma(0, mu, 0, 0);
  b2Segment g = { { x1, y1 }, { x2, y2 } };
  b2CreateSegmentShape(b, &s, &g);
  return aggiungi(b);
}

// Poligono convesso dinamico: n ≤ 8 vertici (x0,y0,x1,y1,…) nel riferimento del corpo, raggio di arrotondamento r.
// Restituisce il numero del corpo, o −1 se l'inviluppo convesso non è valido.
ESPORTA(poligono) int poligono(float x, float y, float ang, int n, const float *v, float r, float densita, float mu,
                               float rest, float rotolio) {
  b2Vec2 p[B2_MAX_POLYGON_VERTICES];
  if (n < 3 || n > B2_MAX_POLYGON_VERTICES) return -1;
  for (int i = 0; i < n; i++) p[i] = (b2Vec2){ v[2 * i], v[2 * i + 1] };
  b2Hull h = b2ComputeHull(p, n);
  if (h.count == 0) return -1;
  b2Polygon poli = b2MakePolygon(&h, r);
  b2BodyDef bd = b2DefaultBodyDef();
  bd.type = b2_dynamicBody;
  bd.position = (b2Vec2){ x, y };
  bd.rotation = b2MakeRot(ang);
  b2BodyId b = b2CreateBody(mondo_id, &bd);
  b2ShapeDef s = forma(densita, mu, rest, rotolio);
  b2CreatePolygonShape(b, &s, &poli);
  return aggiungi(b);
}

ESPORTA(passo) void passo(float dt, int sotto) { b2World_Step(mondo_id, dt, sotto); }
ESPORTA(conta) int conta(void) { return ncorpi; }
ESPORTA(svegli) int svegli(void) { return b2World_GetAwakeBodyCount(mondo_id); }

// Scrive per ogni corpo: x, y, cos θ, sin θ, vx, vy, ω (7 float).
ESPORTA(leggi) void leggi(float *o) {
  for (int i = 0; i < ncorpi; i++, o += 7) {
    b2Transform t = b2Body_GetTransform(corpi[i]);
    b2Vec2 v = b2Body_GetLinearVelocity(corpi[i]);
    o[0] = t.p.x; o[1] = t.p.y; o[2] = t.q.c; o[3] = t.q.s;
    o[4] = v.x; o[5] = v.y; o[6] = b2Body_GetAngularVelocity(corpi[i]);
  }
}
ESPORTA(massa) float massa(int i) { return b2Body_GetMass(corpi[i]); }
