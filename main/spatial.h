#pragma once
#include <math.h>
#include "motifs.h"

enum { RINGS = 5, HELIX, RADAR, ECHO, CURTAIN, SHOW, DIAGONAL, DEPTH, BALL, CUBE, TORUS, SHAPES, HEART, BOLT, NOTE, STAR, TREE, FLAKE, FIRE, WHEEL, COMET, RAYS,
       STRIPES, ARCS, RIPPLES, WAVES, RAIN, GALLERY, TREE_EFFECT_COUNT };
typedef struct { float r, g, b; } Tint;

// Trójkątny impuls o wygładzonych brzegach. Okres fazy wynosi jeden obrót.
static float band(float phase, float width) {
  float d = fabsf(phase - floorf(phase + .5f));
  float u = fmaxf(0, 1 - d / width);
  return u * u * (3 - 2 * u);
}

// Rzut prostokątny od przodu. Współrzędne X i Y są wyśrodkowane na bryle.
typedef struct { float x, y, dx, dy, inv; int inner; } Edge;
typedef struct {
  int id;
  float sy, cy, x, y, radius, tilt;
  Edge edges[9];
  float level; // jasność klatki 0..1
} Motion;

// Przy dodatnich kątach poniżej 90 stopni najdalszy wierzchołek to (+,-,-).
static inline void cube_edges(Motion *m, float yaw, float pitch) {
  float sy = sinf(yaw), cy = cosf(yaw), sx = sinf(pitch), cx = cosf(pitch);
  float x[8], y[8];
  for (int i=0; i<8; i++) {
    float u=(i&1)?.205f:-.205f, v=(i&2)?.205f:-.205f, w=(i&4)?.205f:-.205f;
    x[i]=cy*u+sy*(sx*v+cx*w);
    y[i]=cx*v-sx*w;
  }
  int n=0;
  for (int i=0;i<8;i++) for (int bit=1;bit<=4;bit*=2) {
    int j=i|bit;
    if (i==j || i==1 || j==1) continue;
    float dx=x[j]-x[i], dy=y[j]-y[i];
    m->edges[n++]=(Edge){x[i],y[i],dx,dy,1.f/(dx*dx+dy*dy),i==6 || j==6};
  }
}

// Dwa uderzenia i przerwa, jak w sercu. Wynik 0..1.
static inline float heartbeat(float t) {
  float p = fmodf(t,1.4f), k = 0;
  for (int i=0;i<2;i++) {
    float d = p - .1f - .34f*i;
    float u = d < 0 ? 1+d/.1f : 1-d/(i ? .55f : .3f);
    k = fmaxf(k,u*(i ? .8f : 1));
  }
  return k*k*(3-2*k);
}
// Jasność całej klatki 0..1: bicie serca, błyski, migotanie. Działa w limicie mocy.
static inline float pulse(int id, float t) {
  if (id == HEART) return .34f + .66f*heartbeat(t);
  if (id == BOLT) {
    float p = fmodf(t,1.9f), k = 1-p/.16f;
    if (p >= .24f) k = 1-(p-.24f)/.8f;
    return .25f + .75f*fmaxf(0,k);
  }
  if (id == STAR) return .7f + .3f*sinf(3*t);
  if (id == FIRE) return .75f + .25f*sinf(9*t)*sinf(5.3f*t);
  return 1;
}
static inline Motion motion(int id, float t) {
  if (id == SHOW) {
    int k = (int)(t / 12) % 10;
    id = RINGS + k + (k >= 5);
  }
  if (id == SHAPES) id = BALL + (int)(t / 8) % 3;
  if (id == GALLERY) id = HEART + (int)(t / 10) % (GALLERY-HEART);
  Motion m = {.id=id, .y=.585f, .level=1};
  if (id >= HEART) {
    // Ruch jak w galerii: puls, kołysanie albo obrót. Rozmiar i pion dobrano na choince.
    static const float moves[][5] = { // kołysanie, jego tempo, obrót, rozmiar, pion
      {0,0,0,1.22f,1}, {.22f,1.6f,0,1.45f,2}, {.25f,1.6f,0,1.2f,4}, {.2f,1.6f,0,1.25f,14},
      {0,0,0,.9f,14}, {0,0,.48f,1.1f,2}, {.12f,5,0,1.2f,4}, {0,0,-1,1.45f,0}, {0,0,2,1.5f,0},
      {0,0,.52f,1.45f,0}, {0,0,.8f,1.45f,0}, {0,0,0,1.2f,6}, {0,0,0,1.3f,0}, {0,0,0,1.2f,0}, {0,0,0,1.2f,0}};
    const float *v = moves[id-HEART];
    float a = v[0]*sinf(v[1]*t) + v[2]*t;
    m.sy = sinf(a); m.cy = cosf(a);
    m.radius = 1.f / (.97f + .11f*sinf(4*t));
    m.tilt = 1.f / v[3];
    m.y = v[4];
    m.level = pulse(id,t);
    if (id == HEART) m.radius = 1.f / (.92f + .12f*heartbeat(t));
  } else if (id >= DIAGONAL) {
    float a = t * .7853981634f;
    m.sy = sinf(a); m.cy = cosf(a);
    if (id == BALL) {
      m.x = .096f*m.sy;
      m.y += .083f*sinf(2*a);
      m.radius = .258f+.026f*m.cy;
    } else if (id == CUBE) {
      cube_edges(&m,.59f+.24f*m.sy,.44f+.17f*m.cy);
    } else if (id == TORUS) {
      m.y += .048f*m.cy;
      m.tilt = .79f+.13f*sinf(2*a);
      m.sy=sinf(.48f*sinf(a)); m.cy=cosf(.48f*sinf(a));
    }
  }
  return m;
}

// Miękka krawędź o szerokości 3 jednostek sceny.
static inline float edge(float d) { return fminf(1,fmaxf(0,(d+1.5f)/3)); }
static inline Tint over(Tint a, Tint b, float k) {
  return (Tint){a.r+(b.r-a.r)*k, a.g+(b.g-a.g)*k, a.b+(b.b-a.b)*k};
}
// Motywy galerii. Kolory są w sRGB, tak jak w panelu.
static inline Tint motif(const Motion *m, float x, float y, float t) {
  static const Tint ink[5] = {{1,.192f,.345f},{1,.71f,.133f},{.165f,.914f,.796f},{.4f,.678f,1},{.918f,.404f,1}};
  float px = (127*x-64)*m->tilt*m->radius, py = ((127*y-64-m->y)*m->tilt-4)*m->radius;
  Tint c = {0,0,0};
  if (m->id == RIPPLES) {
    float r = sqrtf(px*px+py*py), w = fmodf(18*t,57);
    for (int i=0;i<3;i++,w+=19) c = over(c,ink[2+i],edge(4.5f-fabsf(r-4-(w>=57?w-57:w))));
    return c;
  }
  if (m->id == WAVES) {
    // Sinus tylko dla pasów w zasięgu diody. C6 nie ma FPU.
    for (int i=-3;i<=3;i++) if (fabsf(py-25*i)<23) c = over(c,ink[(i+4)%5],edge(6.5f-fabsf(py-25*i-15*sinf(.065f*px+3*t+i))));
    return c;
  }
  if (m->id == RAIN) {
    for (int i=0;i<7;i++) {
      float dx = px-17*i+51;
      if (fabsf(dx)>=8) continue;
      float top = fmodf(65*t+53*i,176)-88;
      float dy = py<top ? top-py : py>top+28 ? py-top-28 : 0;
      c = over(c,ink[(2+i)%5],edge(6.5f-sqrtf(dx*dx+dy*dy)));
    }
    return c;
  }
  float u = (m->cy*px+m->sy*py)*.25f+15.5f, v = (m->cy*py-m->sy*px)*.25f+15.5f;
  if (!(u >= 0 && v >= 0 && u < 31 && v < 31)) return c;
  int i = (int)u, j = (int)v;
  const uint8_t *p = motif_maps[m->id-HEART]+96*j+3*i;
  float fx = u-i, fy = v-j, q[3];
  for (int k=0;k<3;k++)
    q[k] = ((p[k]*(1-fx)+p[k+3]*fx)*(1-fy)+(p[k+96]*(1-fx)+p[k+99]*fx)*fy)/255.f;
  // Złoto z galerii: śnieżynka jest błękitna, ogień żółty na dole i czerwony na czubku.
  if (m->id == FLAKE) return (Tint){.6f*q[2],q[1],q[0]};
  if (m->id == FIRE) {
    float k = fmaxf(q[0],q[1]), heat = .45f+.013f*(py+9*sinf(7*t+.08f*px))+.2f*q[2];
    return (Tint){k,k*fminf(.85f,fmaxf(.08f,heat)),0};
  }
  return (Tint){q[0],q[1],q[2]};
}

// Poza pasem konturu wszystkie kanały są zerowe.
static inline Tint contour(const Motion *m, float x, float y) {
  x-=m->x; y-=m->y;
  float d, width=.055f;
  int inner=0;
  if (m->id==BALL) {
    d=fabsf(sqrtf(x*x+y*y)-m->radius);
  } else if (m->id==CUBE) {
    float best=1;
    for (int i=0;i<9;i++) {
      const Edge *e=&m->edges[i];
      float u=x-e->x,v=y-e->y;
      float f=fminf(1,fmaxf(0,(u*e->dx+v*e->dy)*e->inv));
      u-=f*e->dx; v-=f*e->dy;
      float d2=u*u+v*v;
      if(d2<best) { best=d2; inner=e->inner; }
    }
    d=sqrtf(best); width=.043f;
  } else {
    float u=m->cy*x+m->sy*y,v=(m->cy*y-m->sy*x)/m->tilt;
    float r=sqrtf(u*u+v*v);
    inner=r<.255f;
    d=fabsf(r-(inner?.164f:.346f));
    width=.05f;
  }
  float k=fminf(1,fmaxf(0,(width-d)/(width*.72f)));
  k=k*k*(3-2*k);
  if (m->id==BALL) {
    float glint=fmaxf(0,(x*m->sy-y*m->cy)/m->radius);
    return (Tint){k,k*(.36f+.57f*glint),k*(.025f+.51f*glint)};
  }
  if(m->id==CUBE) return inner?(Tint){.06f*k,.35f*k,.92f*k}:(Tint){.38f*k,k,.92f*k};
  return inner?(Tint){.46f*k,.16f*k,k}:(Tint){k,.22f*k,.61f*k};
}

static inline Tint spatial(const Motion *m, float x, float y, float z, float t) {
  int effect = m->id;
  if (effect >= HEART) return motif(m,x,y,t);
  float u = x - .5f, v = z - .5f, a, b;
  switch (effect) {
  case RINGS:
    a = band(2*y + .5f*t, .23f);
    b = band(2*y + .5f*t + .5f, .18f);
    return (Tint){.02f + a, .03f + .46f*a + .84f*b, .09f + b};
  case HELIX: {
    float phase = atan2f(u,v)/6.2831853f + 1.65f*y - .25f*t;
    a = band(phase,.22f);
    b = band(phase + .5f,.22f);
    return (Tint){.06f + a, .01f + .84f*b, .12f + .43f*a + b};
  }
  case RADAR: {
    float phase = atan2f(u,v)/6.2831853f - t/3;
    a = band(phase,.072f);
    b = band(phase + .105f,.18f);
    return (Tint){.68f*a, .04f + .94f*a + .48f*b, .025f + .43f*a + .14f*b};
  }
  case ECHO: {
    float h = y - .56f;
    float phase = 2.4f*sqrtf(u*u + h*h + v*v) - .5f*t;
    a = band(phase,.23f);
    b = band(phase + .23f,.27f);
    return (Tint){.045f + .68f*a + .45f*b, .015f + .82f*a, .13f + a + .78f*b};
  }
  case CURTAIN: {
    float d = x - (.5f + .53f*sinf(1.5707963f*t));
    a = fmaxf(0,1-fabsf(d)*7);
    b = fminf(1,fmaxf(0,.5f+6*d));
    return (Tint){a + .55f*(1-b), .055f + .92f*a, .025f + .78f*b + .38f*a};
  }
  case DIAGONAL: {
    float phase = 1.55f*(u*m->cy+v*m->sy) + 1.25f*y - .5f*t;
    a=band(phase,.23f); b=band(phase+.5f,.19f);
    return (Tint){.06f+a+.27f*b, .025f+.68f*a, .09f+b};
  }
  case DEPTH:
    a=band(z-.25f*t,.16f); b=band(z-.25f*t+.22f,.24f);
    return (Tint){.015f+.8f*a, .04f+a+.28f*b, .12f+.85f*a+.93f*b};
  case BALL:
  case CUBE:
  case TORUS:
    return contour(m,u,y);
  default: {
    // Śnieg: punkty w tej samej pionowej kolumnie mają wspólną fazę.
    float phase = floorf(x*9)*.38197f + floorf(z*9)*.61803f;
    a = band(y + phase - .45f*t,.105f);
    return (Tint){.013f + a, .022f + a, .10f + .9f*a};
  }
  }
}
