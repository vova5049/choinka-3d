#pragma once
#include "spatial.h"
#include <stdbool.h>
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#define MAX_LED 720
// Najjaśniejszy kanał jednej diody. Łączną moc wyznacza budżet klatki.
static inline float peak_pwm(unsigned n){ return fminf(120,60000.f/n); }
// MAP7: 50 indeksów LE16, 32 glify po 5 bajtów i ustawienia.
enum { GAP_INDEX=260, STYLE_INDEX=261, MODE_INDEX=262, SPEED_INDEX=263, WIDTH_INDEX=264 };
typedef struct {
  uint16_t n, width;
  uint8_t xyz[MAX_LED][3];
  uint8_t columns[265];
} Scene;

static inline bool scene_loaded(Scene *s, size_t size) {
  if(s->n>MAX_LED) return false;
  if(size==offsetof(Scene,columns)+256 && s->width<=416){
    if(s->width>255) memcpy(s->columns+GAP_INDEX,s->columns+250,4);
    s->columns[WIDTH_INDEX]=5;
    return true;
  }
  return size==sizeof *s && s->width<=608;
}

// Pokrycie kolumny docelowej przez maksymalnie dwie kolumny źródłowe.
static inline float glyph_coverage(unsigned bits,int x,int width) {
  int a=5*x, src=a/width, first=(src+1)*width-a;
  if(first>5) first=5;
  int units=(bits & (16u>>src)) ? first : 0;
  if(first<5 && (bits & (8u>>src))) units+=5-first;
  return units*.2f;
}
typedef struct {
  int on, level, effect;
} Light;
typedef struct {
  uint8_t r, g, b;
} RGB;

static inline Tint letter_tint(int style, unsigned letter, unsigned row, unsigned col, float t) {
  if (style == 0) return (Tint){1,.6f,.1f};
  if (style == 1) return (Tint){1,1,1};
  if (style == 4) return (letter & 1) ? (Tint){.04f,1,.21f} : (Tint){1,.035f,.055f};
  float h = style == 2 ? letter*.381966f : .092f*col + .071f*row - .27f*t;
  h = (h-floorf(h))*6;
  return (Tint){fminf(1,fmaxf(0,fabsf(h-3)-1)),
                fminf(1,fmaxf(0,2-fabsf(h-2))),
                fminf(1,fmaxf(0,2-fabsf(h-4)))};
}

// MAP5: indeks LED w 10 bitach. Dwa przesunięcia po 3 bity w jednostkach 1/8 pola.
static inline float cell_offset(unsigned code) {
  int value = code & 7;
  return (value > 3 ? value-8 : value) * .125f;
}

static RGB text_pixel(const Scene *s, Light light, unsigned i, float t) {
  unsigned meta=s->width-256, cols=5+2*(meta/64), count=meta%64;
  // Starsze formaty przypisały pierwsze kody oknom o 5, 7 i 9 kolumnach.
  if(meta/64==3)cols=10;
  if(meta/64==4)cols=6;
  if(meta/64==5)cols=8;
  if (cols>10 || !count || count>32) return (RGB){0};
  unsigned k=0, word=0;
  for (; k<5*cols; ++k) {
    word=s->columns[2*k] | (s->columns[2*k+1]<<8);
    if ((word & 1023u)==i) break;
  }
  if(k==5*cols) return (RGB){0};
  int gap=s->columns[GAP_INDEX];
  int width=s->columns[WIDTH_INDEX];
  if(width<5 || width>10)width=5;
  int stride=width+(gap && gap<=7 ? gap-1 : 1);
  int period=stride*(count-1)+width+cols-1;
  int mode=s->columns[MODE_INDEX], col=k%cols, row=k/cols;
  unsigned speed=s->columns[SPEED_INDEX];
  if(speed<6 || speed>45) speed=18;
  float phase=t*100.f/speed;
  if (!mode) phase=floorf(phase);
  int margin=(int)cols>width ? ((int)cols-width)/2 : 0;
  float x=phase+col-margin, y=row;
  if(mode==2) {
    x+=cell_offset(word>>10);
    y+=cell_offset(word>>13);
  }
  int x0=(int)floorf(x), y0=(int)floorf(y);
  float fx=x-x0, fy=y-y0;
  Tint sum={0};
  for (int j=0;j<2;j++) {
    int r=y0+j;
    float wy=j?fy:1-fy;
    if (r<0 || r>4 || wy<=0) continue;
    for (int h=0;h<2;h++) {
      int pos=(x0+h+period)%period, letter=pos/stride;
      float w=wy*(h?fx:1-fx);
      if (w<=0 || letter>=(int)count || pos%stride>=width) continue;
      w*=glyph_coverage(s->columns[10*cols+5*letter+r],pos%stride,width);
      if(w<=0)continue;
      Tint c=letter_tint(s->columns[STYLE_INDEX],letter,row,col,t);
      // Najpierw ogranicz moc pełnej barwy. Potem podziel światło między punkty.
      float scale=w/(1+c.r+c.g+c.b);
      sum.r+=c.r*scale; sum.g+=c.g*scale; sum.b+=c.b*scale;
    }
  }
  float power=light.level/255.f*peak_pwm(s->n);
  return (RGB){power*sum.r+.5f,power*sum.g+.5f,power*sum.b+.5f};
}

static RGB frame_pixel(const Scene *s, Light l, int i, float t, const Motion *m) {
  if (!l.on || i >= s->n)
    return (RGB){0};
  const uint8_t *p = s->xyz[i];
  float x = p[0] / 255.f, y = p[1] / 255.f, z = p[2] / 255.f;
  float a = 1, b = .48f, c = .12f;
  if (l.effect == 0) {
    float w = .5f + .5f * cosf(12 * y + 5 * x + 4 * z - 3 * t);
    a = .03f;
    b = .08f + .9f * w * w;
    c = .25f + .75f * w;
  } else if (l.effect == 1) {
    float h = 6.283185f * (x + .6f * y + .4f * z - .15f * t);
    a = .5f + .5f * cosf(h);
    b = .5f + .5f * cosf(h - 2.0944f);
    c = .5f + .5f * cosf(h + 2.0944f);
  } else if (l.effect == 2 || l.effect >= RINGS) {
    Tint tint = spatial(m, x, y, z, t);
    a = tint.r;
    b = tint.g;
    c = tint.b;
  } else if (l.effect == 3) {
    if (s->width>255) return text_pixel(s,l,i,t);
    // Stary zapis MAP sprzed wprowadzenia siatki 5 × 5.
    int col = ((int)(t * 6) + (int)(x * 15)) % (s->width + 16);
    bool lit = col < s->width && (s->columns[col] & (1u << (p[1] >> 5)));
    a=lit; b=lit*.6f; c=lit*.1f;
  }
  // Kolory efektów są w sRGB, a PWM jest liniowy. Bez tej krzywej tło zlewa się z wzorem.
  a*=a; b*=b; c*=c;
  // Ogranicz sumę PWM. Nie zastępuje bezpiecznika.
  float k = (l.level / 255.f) * peak_pwm(s->n) / (a + b + c + 1.f);
  return (RGB){k * a, k * b, k * c};
}

static inline RGB pixel(const Scene *s, Light l, int i, float t) {
  Motion m = motion(l.effect,t);
  return frame_pixel(s,l,i,t,&m);
}
