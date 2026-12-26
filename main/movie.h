#pragma once
#include "render.h"
#include <string.h>

// Bufor w RAM. Dekodowanie najpierw do bufora pomocniczego chroni poprzednią klatkę.
typedef struct {
  uint8_t rgb[MAX_LED][3];
  unsigned n, level;
} Movie;

static inline bool movie_decode(Movie *dst, const char *data,
                                bool (*decode)(const char *,void *,size_t)) {
  size_t len = strlen(data);
  if (len < 8 || len > 2+6*MAX_LED || (len-2)%6) return false;
  static uint8_t tmp[1+3*MAX_LED];
  if (!decode(data,tmp,len/2)) return false;
  dst->n = (len-2)/6;
  dst->level = tmp[0];
  memcpy(dst->rgb,tmp+1,3*dst->n);
  return true;
}

static inline RGB movie_pixel(const Movie *m, int i, Light light) {
  if (!light.on || (unsigned)i>=m->n) return (RGB){0};
  const uint8_t *p=m->rgb[i];
  // Korekcja jasności dla obrazu sRGB, ten sam budżet PWM co w efektach.
  float r=p[0]*p[0]/65025.f, g=p[1]*p[1]/65025.f, b=p[2]*p[2]/65025.f;
  float k=(m->level/255.f)*peak_pwm(m->n)/(1+r+g+b);
  return (RGB){r*k+.5f,g*k+.5f,b*k+.5f};
}
