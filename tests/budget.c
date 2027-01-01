#include "../main/budget.h"
#include <assert.h>
#include <stdio.h>
int main(void){
 RGB p[MAX_LED];
 assert(budget_ma(AUTO_IDLE)==80);
 strip_leds=600;
 for(unsigned idle=0;idle<=1000;idle++){
   for(unsigned i=0;i<MAX_LED;i++)p[i]=(RGB){255, i%256, (11*i)%256};
   unsigned available=limit_frame(p,MAX_LED,idle,255), sum=0;
   for(unsigned i=0;i<MAX_LED;i++)sum+=p[i].r+p[i].g+p[i].b;
   assert(sum*20<=available*255);
   if(!idle||idle>=580)assert(!sum);
   else assert(420+idle+available==1000);
 }
 p[0]=(RGB){10,20,30};limit_frame(p,1,300,255);
 assert(p[0].r==10&&p[0].g==20&&p[0].b==30);
 for(int n=1;n<=MAX_LED;n++){
   memset(p,255,sizeof p);
   assert(limit_frame(p,n,AUTO_IDLE,255)==200);
   unsigned actual=frame_sum(p,n);
   assert(actual*20<=200*255);
   assert(actual==(n<4?765u*n:2550u));
   for(int i=0;i<n;i++)assert(p[i].r==p[i].g && p[i].g==p[i].b);
 }
 // Wzmocnienie: 64 nic nie zmienia, duże nie psuje odcienia i nie przekracza zakresu.
 for(int g=16;g<256;g++){
   RGB a=boost((RGB){50,25,10},g),b=boost((RGB){200,100,50},g);
   if(g==64)assert(a.r==50&&a.g==25&&a.b==10&&b.r==200);
   assert(b.r>=b.g*2-1&&b.r<=b.g*2+2&&b.r>=a.r);
   assert(g<=64||a.r>=50);
 }
 // Każda dioda wzoru skanu musi przetrwać limit bez zmiany jasności.
 for(unsigned size=1;size<=32;size++){
   uint8_t v=scan_level(size,AUTO_IDLE);
   assert(v>=10);
   memset(p,0,sizeof p);
   for(unsigned i=0;i<size;i++)p[i]=(RGB){v,v,v};
   limit_frame(p,MAX_LED,AUTO_IDLE,255);
   for(unsigned i=0;i<size;i++)assert(p[i].r==v&&p[i].g==v&&p[i].b==v);
 }
 assert(!scan_level(32,0));
 // Tryb z przodu: tył czarny, cały budżet na przedzie.
 static Scene sc={.n=600};
 for(int i=0;i<600;i++){sc.xyz[i][0]=i<400?150:220;sc.xyz[i][2]=80;p[i]=(RGB){9,9,9};}
 front_only(p,&sc);limit_frame(p,600,AUTO_IDLE,255);
 for(int i=0;i<400;i++)assert(!(p[i].r|p[i].g|p[i].b));
 assert(frame_sum(p,600)==2550 && p[599].r>=1);
 // Suwak jasności działa także wtedy, gdy budżet ogranicza klatkę.
 memset(p,255,sizeof p);limit_frame(p,600,AUTO_IDLE,128);assert(frame_sum(p,600)<=1280 && frame_sum(p,600)>=1277);
 puts("Budżet PWM 1 A OK");
  // Mapa dłuższa niż zapisana taśma obniża limit Auto, krótsza go nie podnosi.
  assert(strip_leds_for(300,600)==600 && strip_leds_for(600,300)==600);
  strip_leds=300;
  assert(strip_grows(600) && !strip_grows(300) && budget_ma(AUTO_IDLE)==500);
  strip_leds=strip_leds_for(strip_leds,600);
  assert(budget_ma(AUTO_IDLE)==200);
  // Ponowne Auto z mniejszą liczbą też nie schodzi poniżej mapy. Bez własnej mapy liczy się podana długość.
  strip_leds=strip_leds_for(300,600);assert(budget_ma(AUTO_IDLE)==200);
  assert(strip_leds_for(100,0)==100);
}
