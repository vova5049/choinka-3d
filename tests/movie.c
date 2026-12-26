#include <assert.h>
#include <stdio.h>
#include "../main/movie.h"
static bool unpack(const char *text,void *out,size_t n){
  for(size_t i=0;i<n;i++)if(sscanf(text+2*i,"%2hhx",((unsigned char*)out)+i)!=1)return false;
  return true;
}
int main(void){
  Movie m={0};
  assert(!movie_decode(&m,"ff",unpack));
  assert(movie_decode(&m,"ffff000000ff00",unpack));
  Light l={1,255,1};
  assert(m.n==2 && m.level==255);
  RGB a=movie_pixel(&m,0,l),b=movie_pixel(&m,1,l);
  assert(a.r==60 && !a.b && !a.g && b.g==60);
  assert(!movie_decode(&m,"00ff00xx",unpack) && m.n==2 && m.level==255);
  assert(!movie_pixel(&m,2,l).r);
  assert(!movie_pixel(&m,0,(Light){0}).r);
  char data[6*MAX_LED+9];memset(data,'f',sizeof data);data[sizeof data-1]=0;
  assert(!movie_decode(&m,data,unpack));
  data[6*MAX_LED+2]=0;
  assert(movie_decode(&m,data,unpack));
  RGB white=movie_pixel(&m,MAX_LED-1,l);
  assert(white.r+white.g+white.b<=60000/MAX_LED+1);
  puts("RGB: długość klatki, limit i wyłączenie OK");
}
