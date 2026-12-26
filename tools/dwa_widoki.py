"""Połącz dwa pomiary tej samej choinki z różnych miejsc w jedną mapę 3D.

python3 tools/dwa_widoki.py przod.json drugi.json wynik.json [odstep_diod_mm] [kierunek]

Oba pliki zapisuje panel (Zapisz JSON). Pierwszy pokazuje przód. Drugie miejsce może leżeć pod dowolnym kątem,
najlepiej 30–60° w bok. Potrzeba co najmniej 30 wspólnych diod. Pliki muszą pochodzić z panelu 2.4.1 lub nowszego. Wymaga numpy i scipy.
Kierunek mówi, skąd kształty mają wyglądać najlepiej: 0 pierwsze miejsce (domyślnie), 0.5 środek, 1 drugie miejsce.
"""
import json,sys,numpy as np
from multiprocessing import Pool
from scipy.optimize import least_squares
from scipy.sparse import lil_matrix
from scipy.spatial.transform import Rotation as Rt
if len(sys.argv)<4:sys.exit(__doc__)
front=json.load(open(sys.argv[1]));second=json.load(open(sys.argv[2]))
A=front['views'][0];B=next((v for v in second['views'] if v),None);N=front['n']
if not A or not B or second['n']!=N:sys.exit('Potrzebne są dwa pomiary tej samej liczby diod')
D=float(sys.argv[4])/1000 if len(sys.argv)>4 else 1/60
T=float(sys.argv[5]) if len(sys.argv)>5 else 0
if not 0<=T<=1:sys.exit('Kierunek musi mieć wartość od 0 do 1')
Wa=720*front.get('frontAspect',16/9);Wb=720*second.get('frontAspect',16/9)
ia=np.array([i for i in range(N) if A[i]]);ib=np.array([i for i in range(N) if B[i]])
common=len(set(ia)&set(ib))
if common<30:sys.exit(f'Za mało wspólnych diod: {common}. Ustaw kamerę bliżej pierwszego miejsca')
ua=np.array([[A[i][0]*Wa-Wa/2,A[i][1]*720-360] for i in ia]);ub=np.array([[B[i][0]*Wb-Wb/2,B[i][1]*720-360] for i in ib])
lo,hi=ua.min(0),ua.max(0);wide,tall=hi-lo
# Układ świata: pień = oś y (w dół), środek 0. Kamera: obrót (wektor) i przesunięcie. f wspólne.
def proj(c,f,X):
    q=Rt.from_rotvec(c[:3]).apply(X)+c[3:];return f*q[:,:2]/q[:,2:]
def unpack(p):return p[:6],p[6:12],p[12],p[13:15],p[15:].reshape(N,3)
def res(p,full=False):
    a,b,lf,cone,X=unpack(p);f=np.exp(lf)
    ra=(proj(a,f,X[ia])-ua)/1.5;rb=(proj(b,f,X[ib])-ub)/1.5
    h=lambda r:np.sign(r)*np.sqrt(2*(np.sqrt(1+r**2/9)-1))*3 # odporne na odstające
    d=np.linalg.norm(np.diff(X,axis=0),axis=1);rs=(d-D)/.0012
    r2=(X[2:]-2*X[1:-1]+X[:-2]).ravel()/.003
    rad=np.hypot(X[:,0],X[:,2]);rc=(rad-(cone[0]+cone[1]*X[:,1]))/.05
    return np.concatenate([h(ra).ravel(),h(rb).ravel(),rs,r2,rc,[(lf-np.log(950))/.12]])
def spars():
    M=2*len(ia)+2*len(ib);R=M+N-1+3*(N-2)+N+1;S=lil_matrix((R,15+3*N),dtype=int);P=lambda i:slice(15+3*i,18+3*i)
    for k,i in enumerate(ia):S[2*k:2*k+2,0:6]=1;S[2*k:2*k+2,12]=1;S[2*k:2*k+2,P(i)]=1
    o=2*len(ia)
    for k,i in enumerate(ib):S[o+2*k:o+2*k+2,6:13]=1;S[o+2*k:o+2*k+2,P(i)]=1
    o=M
    for i in range(N-1):S[o+i,P(i)]=1;S[o+i,P(i+1)]=1
    o+=N-1
    for i in range(N-2):
        for j in range(3):
            for q in range(3):S[o+3*i+j,15+3*(i+q)+j]=1
    o+=3*(N-2)
    for i in range(N):S[o+i,P(i)]=1;S[o+i,13:15]=1
    S[-1,12]=1;return S
def start(phi,dist):
    pts=np.array([p['xyz'] for p in front['points']])
    s=dist/950;X=np.zeros((N,3));X[:,0]=(pts[:,0]-.5)*wide*s;X[:,1]=(pts[:,1]-.5)*tall*s;X[:,2]=-(pts[:,2]-.5)*wide*s
    c=lambda ph,m:np.r_[Rt.from_euler('y',ph).as_rotvec(),m[0]*s,m[1]*s,dist]
    ca=(lo+hi)/2;cb=ub.mean(0)
    return np.r_[c(0,ca),c(phi,cb),np.log(950),.25,.3,X.ravel()]
def run(q):
    r=least_squares(res,start(*q),jac_sparsity=S,x_scale='jac',method='trf',max_nfev=60,tr_solver='lsmr');return r.cost,r.x
S=spars() # na poziomie modułu, bo procesy robocze mogą wczytywać plik od nowa
if __name__=='__main__':
    with Pool(4) as pool:R=sorted(pool.map(run,[(np.radians(d),3.5) for d in (45,-45,20,-20)]),key=lambda r:r[0])
    a,b,lf,cone,X=unpack(R[0][1]);f=np.exp(lf)
    print('Dopasowanie z różnych punktów startu:',*[round(r[0]) for r in R])
    # Niewidoczna taśma musi iść za choinką. Jeśli idzie przez przód, rozwiązanie jest błędne.
    err=np.r_[np.linalg.norm(proj(a,f,X[ia])-ua,axis=1),np.linalg.norm(proj(b,f,X[ib])-ub,axis=1)]
    pos=lambda c:-Rt.from_rotvec(c[:3]).inv().apply(c[3:])
    az=lambda C:np.arctan2(C[0],-C[2])
    phi=az(pos(a));turn=(np.degrees(az(pos(b))-phi)+180)%360-180
    print('Wspólne diody:',common,' Kąt między miejscami:',round(turn),'°  Błąd: mediana',round(float(np.median(err)),2),'px, największy',round(float(err.max()),1),'px')
    if np.median(err)>3:sys.exit('Pomiary nie pasują do siebie. Taśma lub choinka mogła się przesunąć')
    seen=sorted(set(ia)|set(ib)) if T else list(ia)
    if T:
        # Kamera pośrednia: ten sam pień, kąt, odległość i wysokość między dwoma miejscami.
        phi+=np.radians(turn)*T
        C=np.array([(1-T)*np.hypot(*pos(a)[[0,2]])+T*np.hypot(*pos(b)[[0,2]]),(1-T)*pos(a)[1]+T*pos(b)[1]])
        eye=np.array([C[0]*np.sin(phi),C[1],-C[0]*np.cos(phi)])
        axis=np.array([0,(X[:,1].min()+X[:,1].max())/2,0])
        w=(axis-eye)/np.linalg.norm(axis-eye);u=np.cross([0,1,0],w);u/=np.linalg.norm(u);v=np.cross(w,u)
        Y=(X-eye)@np.c_[u,v,w];q=f*Y[:,:2]/Y[:,2:]
        rel=np.degrees(np.arctan2(X[:,0]*np.cos(phi)+X[:,2]*np.sin(phi),X[:,0]*np.sin(phi)-X[:,2]*np.cos(phi)))
        seen=[i for i in seen if abs(rel[i])<80]
        lo,hi=q[seen].min(0),q[seen].max(0)
        A=[[float(np.clip(.5+q[i,0]/Wa,0,1)),float(np.clip(.5+q[i,1]/720,0,1))] if i in set(seen) else None for i in range(N)]
    else:q=proj(a,f,X)
    # Obraz zostaje taki, jak widać go z wybranego miejsca. Głębia ma tę samą skalę co szerokość.
    P=(q-lo)/(hi-lo)
    xr=X[:,0]*np.cos(phi)+X[:,2]*np.sin(phi);z=X[:,0]*np.sin(phi)-X[:,2]*np.cos(phi)
    scale=np.polyfit(xr[seen],P[seen,0],1)[0]
    exact=np.clip(np.c_[P,.5+z*scale],0,1)
    both=set(ia)|set(ib)
    hidden=sum(1 for i in range(N) if exact[i,2]>.75 and i not in both)
    if hidden>N/10:sys.exit(f'{hidden} diod wypada z przodu, choć żadna kamera ich nie widzi. Zapisz pierwszy plik ponownie w panelu')
    front['views']=[A,None,None,None];front['exact']=exact.round(5).tolist();front['points']=[{'grade':1,'xyz':p} for p in front['exact']]
    json.dump(front,open(sys.argv[3],'w'));print('Zapisano',sys.argv[3])
