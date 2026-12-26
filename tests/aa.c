#include <stdlib.h>
#include <stdio.h>
#include <assert.h>
#include "../main/render.h"

int main(void){
  Scene s={.n=300,.width=258};
  for(unsigned i=0;i<25;i++)s.columns[2*i]=i;
  s.columns[50]=8; // pojedyncza dioda w drugiej kolumnie
  s.columns[MODE_INDEX]=1;
  Light l={1,255,3};
  for(int j=0;j<=4;j++){
    float t=.045f*j;
    RGB left=pixel(&s,l,0,t),right=pixel(&s,l,1,t);
    printf("step %d %d %d\n",j,left.r,right.r);
    assert(abs(left.r+right.r-44)<=1);
    assert(fabsf(left.r-(120.f/2.7f)*j/4)<=.501f);
  }
  for(int k=0;k<25;k++){
    unsigned word=k|(((k%7-3)&7)<<10)|((((3*k)%7-3)&7)<<13);
    s.columns[2*k]=word&255; s.columns[2*k+1]=word>>8;
  }
  const int data[]={31,16,30,16,31,14,17,17,17,14};
  for(int k=0;k<10;k++)s.columns[50+k]=data[k];
  for(int mode=0;mode<3;mode++)for(int style=0;style<5;style++)for(int gap=0;gap<=6;gap++){
    s.columns[WIDTH_INDEX]=5+gap%6;
    s.columns[SPEED_INDEX]=6+style*9;
    s.columns[MODE_INDEX]=mode;s.columns[STYLE_INDEX]=style;s.columns[GAP_INDEX]=gap+1;
    for(int k=0;k<25;k++)for(int ms=17;ms<4000;ms+=311){
      RGB p=pixel(&s,l,k,ms*.001f);
      printf("%d %d %d %d %d %u %u %u\n",mode,style,gap,k,ms,p.r,p.g,p.b);
    }
  }
}
