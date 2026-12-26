#include <assert.h>
#include "../main/render.h"
int main(void){
    Scene s={.n=MAX_LED,.width=255};
    for(int effect=0;effect<TREE_EFFECT_COUNT;effect++){
        Light l={1,255,effect};
        for(int i=0;i<MAX_LED;i++){
            s.xyz[i][1]=i;
            RGB p=pixel(&s,l,i,i*.13f);
            assert(p.r+p.g+p.b<=60000/MAX_LED);
        }
    }
    s.columns[0]=1;
    RGB p=pixel(&s,(Light){1,255,3},0,0);
    assert(p.r>0);
    Scene v2={.n=25,.width=258};
    for(int k=0;k<25;k++)v2.columns[2*k]=k;
    const unsigned char rows[]={31,16,30,16,31, 14,17,17,17,14};
    for(int k=0;k<10;k++)v2.columns[50+k]=rows[k];
    Light text={1,255,3};
    for(int i=0;i<25;i++){
        assert(!!pixel(&v2,text,i,0).r==!!(rows[i/5]&(16>>(i%5))));
        assert(!!pixel(&v2,text,i,0.91f).r==(i%5>0 && (rows[5+i/5]&(16>>(i%5-1)))));
        assert(!!pixel(&v2,text,i,1.11f).r==!!(rows[5+i/5]&(16>>(i%5))));
    }
    for(int gap=0;gap<=6;gap++){
      v2.columns[GAP_INDEX]=gap+1;
      v2.columns[STYLE_INDEX]=4;
      RGB first=pixel(&v2,text,0,0);
      assert(first.r>first.g);
      for(int k=0;k<gap;k++)assert(!pixel(&v2,text,0,(5+k)*.18f+.01f).g);
      RGB next=pixel(&v2,text,1,(5+gap)*.18f+.01f);
      assert(next.g>next.r);
    }
    v2.columns[GAP_INDEX]=v2.columns[STYLE_INDEX]=0;
    v2.columns[SPEED_INDEX]=10;
    assert(pixel(&v2,text,1,.61f).r);
    assert(!pixel(&v2,text,0,.61f).r);
    v2.columns[SPEED_INDEX]=0;
    v2.width=257;
    assert(!pixel(&v2,text,0,0.91f).r);
    assert(pixel(&v2,text,0,1.64f).r);
    for(int cols=5;cols<=9;cols+=2){
        Scene sc={.n=5*cols,.width=258+(cols-5)*32};
        for(int k=0;k<5*cols;k++)sc.columns[2*k]=k;
        for(int j=0;j<10;j++)sc.columns[10*cols+j]=rows[j];
        int period=12+cols-2;
        for(int step=0;step<period;step++){
            float t=step*.18f+.03f;
            for(int k=0;k<5*cols;k++){
                RGB q=pixel(&sc,text,k,t);
                if(k%cols)assert(q.r==pixel(&sc,text,k-1,t+.18f).r);
                assert(q.r==pixel(&sc,text,k,t+.18f*period).r);
            }
        }
        int start=(cols-5)/2;
        assert(pixel(&sc,text,start,.03f).r);
        assert(pixel(&sc,text,start+1,1.11f).r);
        if(cols==9){
            assert(pixel(&sc,text,0,.57f).r);
            assert(pixel(&sc,text,6,.57f).r);
            assert(!pixel(&sc,text,4,.57f).r);
        }
    }
    Scene old={.n=300,.width=416};
    old.columns[250]=3; old.columns[253]=10;
    assert(scene_loaded(&old,offsetof(Scene,columns)+256));
    assert(old.columns[GAP_INDEX]==3 && old.columns[SPEED_INDEX]==10 && old.columns[WIDTH_INDEX]==5);
    for(int cols=6;cols<=8;cols+=2){
        Scene even={.n=5*cols,.width=256+(cols==6?256:320)+1};
        even.columns[WIDTH_INDEX]=cols;
        even.columns[10*cols]=31;
        for(int i=0;i<5*cols;i++)even.columns[2*i]=i;
        assert(scene_loaded(&even,sizeof even));
        for(int i=0;i<cols;i++)assert(pixel(&even,text,i,0).r);
        assert(!pixel(&even,text,cols,0).r);
    }
    Scene full={.n=50,.width=480};
    full.columns[WIDTH_INDEX]=10;
    assert(scene_loaded(&full,sizeof full));
    for(int k=0;k<50;k++)full.columns[k*2]=k;
    full.columns[259]=1;
    assert(pixel(&full,text,49,31*11*.18f+.001f).r);
    assert(pixel(&full,text,48,31*11*.18f+.001f).r);
    assert(!pixel(&full,text,47,31*11*.18f+.001f).r);
    for(int w=5;w<=10;w++){
      float area=0;
      for(int x=0;x<w;x++)area+=glyph_coverage(21,x,w);
      assert(fabsf(area-3*w/5.f)<.001f);
    }
    assert(!pixel(&s,(Light){0,255,1},0,0).r);
    assert(!pixel(&s,(Light){1,255,1},s.n,0).r);
}
