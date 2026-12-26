#include <assert.h>
#include <stdio.h>
#include "../main/render.h"

static void same(RGB a, RGB b) {
    assert(a.r==b.r && a.g==b.g && a.b==b.b);
}
int main(void) {
    Scene s = {.n=300};
    const int ids[] = {2, RINGS, HELIX, RADAR, ECHO, CURTAIN, SHOW, DIAGONAL, DEPTH, BALL, CUBE, TORUS, SHAPES, HEART, BOLT, NOTE, STAR, TREE, FLAKE, FIRE, WHEEL, COMET, RAYS, STRIPES, ARCS, RIPPLES, WAVES, RAIN, GALLERY};
    for (unsigned j=0;j<sizeof(ids)/sizeof(*ids);j++) {
        Light l={1,180,ids[j]};
        int changed=0;
        for(int i=0;i<256;i++){
            int x=(37*i+22)%256, y=(83*i+7)%256, z=(123*i+3)%256;
            for(int k=0;k<2;k++){
                s.xyz[k][0]=x; s.xyz[k][1]=y; s.xyz[k][2]=z;
            }
            float t=i*.61f;
            RGB p=pixel(&s,l,0,t);
            same(p,pixel(&s,l,1,t));
            RGB future=pixel(&s,l,0,t+.39f);
            changed += p.r!=future.r || p.g!=future.g || p.b!=future.b;
            printf("%d %d %d %d %.8f %d %d %d\n",l.effect,x,y,z,t,p.r,p.g,p.b);
        }
        assert(changed>10);
    }
    s.xyz[0][0]=20;s.xyz[1][0]=222;
    s.xyz[0][1]=s.xyz[1][1]=112;
    s.xyz[0][2]=142;s.xyz[1][2]=42;
    same(pixel(&s,(Light){1,255,RINGS},0,.25f),pixel(&s,(Light){1,255,RINGS},1,.25f));
    for(int k=0;k<10;k++){
        float t=12*k+.3f;
        same(pixel(&s,(Light){1,255,SHOW},0,t),pixel(&s,(Light){1,255,RINGS+k+(k>=5)},0,t));
    }
    for(int k=0;k<3;k++){
        float t=8*k+.3f;
        same(pixel(&s,(Light){1,255,SHAPES},0,t),pixel(&s,(Light){1,255,BALL+k},0,t));
    }
    for(int k=0;k<GALLERY-HEART;k++){
        float t=10*k+.3f;
        same(pixel(&s,(Light){1,255,GALLERY},0,t),pixel(&s,(Light){1,255,HEART+k},0,t));
    }
    Motion ball=motion(BALL,0), box=motion(CUBE,0), ring=motion(TORUS,0);
    assert(contour(&ball,0,ball.y).r==0);
    assert(contour(&ball,ball.radius,ball.y).r==1);
    assert(contour(&ring,0,ring.y).b==0);
    assert(contour(&ring,.255f,ring.y).b==0);
    assert(contour(&ring,.346f,ring.y).r==1);
    for(int k=0;k<9;k++){
        Edge e=box.edges[k];
        assert(contour(&box,e.x+e.dx*.5f,box.y+e.y+e.dy*.5f).b>.5f);
    }
}
