#pragma once
#include "render.h"
// Budżet średniego PWM. Nie mierzy impulsów ani rzeczywistego prądu.
enum { TOTAL_MA=1000, BOARD_MA=420, CHANNEL_MA=20, AUTO_IDLE=65535,
       AUTO_BOARD_MA=200 };
// Długość całej taśmy, także diod poza mapą. Każda pobiera około 1 mA w spoczynku.
static unsigned strip_leds=MAX_LED;
// Mapa nie może mieć więcej diod, niż zakłada limit.
static inline unsigned strip_leds_for(unsigned saved,unsigned map) { return saved>map ? saved : map; }
static inline bool strip_grows(unsigned n) { return n>strip_leds; }
static inline unsigned budget_ma(unsigned idle_ma) {
  if(idle_ma==AUTO_IDLE)return TOTAL_MA-AUTO_BOARD_MA-strip_leds;
  return idle_ma && idle_ma<TOTAL_MA-BOARD_MA ? TOTAL_MA-BOARD_MA-idle_ma : 0;
}
static inline unsigned frame_sum(const RGB *p,unsigned n) {
  unsigned sum=0;
  for(unsigned i=0;i<n;i++) sum+=p[i].r+p[i].g+p[i].b;
  return sum;
}
// Resztę po dzieleniu przenoś osobno dla każdego kanału na kolejne diody.
// Przy małym budżecie nie zniknie przez zaokrąglenie cała klatka.
static inline uint8_t scale_channel(unsigned value,unsigned cap,unsigned sum,unsigned *carry){
  unsigned v=value*cap+*carry;
  *carry=v%sum;
  return v/sum;
}
// Jasność kanału wzoru skanu. Cała grupa mieści się w budżecie, więc limit nie gasi diod.
static inline uint8_t scan_level(unsigned size,unsigned idle_ma){
  unsigned v=budget_ma(idle_ma)*255/CHANNEL_MA/(3*size);
  return v>50?50:v;
}
// Kąt wokół pnia do 120° od widza. Działa także przy wąskim czubku.
static inline bool facing(const uint8_t *p){
  int x=2*p[0]-255, z=2*p[2]-255;
  return z>=0 || 4*z*z<=x*x+z*z;
}
// Tył choinki gaśnie. Boki świecą. Limit rozdziela budżet na widoczne diody.
static inline void front_only(RGB *p,const Scene *s){
  for(unsigned i=0;i<s->n;i++)if(!facing(s->xyz[i]))p[i]=(RGB){0};
}
// Wzmocnienie diody zmierzone kamerą. 64 oznacza brak zmiany. Łączną moc i tak ogranicza limit_frame.
enum { GAIN_ONE=64 };
static inline RGB boost(RGB c,uint8_t gain){
  unsigned top=c.r>c.g?c.r:c.g, k=gain;
  if(c.b>top)top=c.b;
  if(top*k>255*GAIN_ONE)k=255*GAIN_ONE/top; // odcień zostaje
  return (RGB){c.r*k/GAIN_ONE,c.g*k/GAIN_ONE,c.b*k/GAIN_ONE};
}
static inline unsigned limit_frame(RGB *p, unsigned n, unsigned idle_ma, unsigned level) {
  unsigned sum=frame_sum(p,n),available=budget_ma(idle_ma);
  unsigned cap=available*level/CHANNEL_MA; // suwak działa też przy pełnym budżecie
  if(sum>cap){
    unsigned r=0,g=0,b=0;
    for(unsigned i=0;i<n;i++){
      p[i].r=scale_channel(p[i].r,cap,sum,&r);
      p[i].g=scale_channel(p[i].g,cap,sum,&g);
      p[i].b=scale_channel(p[i].b,cap,sum,&b);
    }
  }
  return available;
}
