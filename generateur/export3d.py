import re, math, json, numpy as np, mapbox_earcut as ec, glob, os
from matplotlib.textpath import TextPath
from matplotlib.font_manager import FontProperties
FONT=FontProperties(fname='is.ttf') if os.path.exists('is.ttf') else FontProperties(family='Liberation Serif')
src=open('iso.py').read(); pre,post=src.split("rooms={}\n",1); post=post.split("# placement")[0]
exec(pre)
FC={'w':0,'t':1,'t2':2,'k':3,'p':0,'sh':1,'gl':5,'wa':6}
def tri(rings):
    v=[p for r in rings for p in r]
    if len(v)<3: return []
    return ec.triangulate_float64(np.array(v,float),np.array(np.cumsum([len(r) for r in rings]),dtype=np.uint32)).tolist()
def flat(d):
    subs=[];cur=[]
    for cmd,arg in re.findall(r'([MLCZ])([^MLCZ]*)',d):
        a=[(float(x),float(y)) for x,y in re.findall(r'(-?[0-9.]+),(-?[0-9.]+)',arg)]
        if cmd=='M':
            if cur: subs.append((cur,False))
            cur=[a[0]]; cur+=a[1:]
        elif cmd=='L': cur+=a
        elif cmd=='C':
            for j in range(0,len(a),3):
                p0=cur[-1];p1,p2,p3=a[j:j+3]
                for i in range(1,8):
                    t=i/7;u=1-t
                    cur.append(tuple(u**3*p0[q]+3*u*u*t*p1[q]+3*u*t*t*p2[q]+t**3*p3[q] for q in(0,1)))
        else:
            if cur: subs.append((cur,True)); cur=[]
    if cur: subs.append((cur,False))
    return subs
class G3(G):
    two=False
    def __init__(s): s.o=[]; s.V=[]; s.I=[]; s.L=[]; s.i=0; s.A=[]
    # Tout ce qui est dessiné entre anime() et fin() bouge. Les genres sont décrits dans
    # components/musee/moteur.ts (fonction `vie`) ; `ph` et `v` dépendent du genre.
    def anime(s,genre,ph=0,v=(0,0,0)): s.A.append([len(s.V)//8,0,len(s.L)//14,0,genre,ph,*v])
    def fin(s): s.A[-1][1]=len(s.V)//8; s.A[-1][3]=len(s.L)//14
    def nx(s): s.i+=1; return s.i
    def fill(s,P3,rings2,c,n,o,B=None):
        base=len(s.V)//8; t=tri(rings2)
        for j,p in enumerate(P3): s.V+= [*p,*(B[j] if B else(0,0)),o,c,n]
        s.I+=[base+k for k in t]
    def seg(s,pts,close,c,wd,n,o,B=None):
        m=len(pts)
        for j in range(m if close else m-1):
            k=(j+1)%m
            s.L+=[*pts[j],*(B[j] if B else(0,0)),*pts[k],*(B[k] if B else(0,0)),o,c,wd,n]
    def st(s,cl):
        t=cl.split(); f=next((FC[x] for x in t if x in FC),None); 
        if 'flo' in t: f=4
        stroke=not('p' in t or 'sh' in t); col=0 if 'lw' in t else 3
        wd=1.8 if 'fr' in t else 1.6 if 'l2' in t else 2.4 if 'l3' in t else .8 if 'lw' in t else 1
        return f,stroke,col,wd
    def face(s,pts,c,n=0,close=True):
        f_,k,col,wd=s.st(c); o=s.nx()
        if close and f_ is not None and len(pts)>2:
            a=np.array(pts,float); nn=np.zeros(3)
            for i in range(len(a)): nn+=np.cross(a[i],a[(i+1)%len(a)])
            ax=[q for q in range(3) if q!=int(np.argmax(abs(nn)))]
            s.fill(pts,[[(p[ax[0]],p[ax[1]]) for p in pts]],f_,n,o)
        if k: s.seg(pts,close,col,wd,n,o)
    def poly(s,pts,c='w',close=True): s.face([(*p,0)[:3] for p in pts],c,0,close)
    def box(s,x,y,z,a,b,c,top='w',xf='t',yf='w'):
        X,Y,Z=x+a,y+b,z+c
        s.face([(x,y,z),(X,y,z),(X,Y,z),(x,Y,z)],'w'); s.face([(x,y,z),(x,Y,z),(x,Y,Z),(x,y,Z)],xf); s.face([(x,y,z),(X,y,z),(X,y,Z),(x,y,Z)],yf)
        s.face([(X,y,z),(X,Y,z),(X,Y,Z),(X,y,Z)],xf); s.face([(x,Y,z),(X,Y,z),(X,Y,Z),(x,Y,Z)],yf); s.face([(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)],top)
    def N(s,pl): return 0 if s.two else {'x':1,'y':2,'z':3}[pl]
    def rect(s,pl,k,u,w,a,b,c='w'): s.face([s.pt(pl,k,*q) for q in((u,w),(u+a,w),(u+a,w+b),(u,w+b))],c,s.N(pl))
    def pth(s,pl,k,d,c,fn):
        f_,kk,col,wd=s.st(c); o=s.nx()
        for p2,cl in flat(d):
            q=[fn(*p) for p in p2]; P3=[s.pt(pl,k,*p) for p in q]
            if f_ is not None: s.fill(P3,[q],f_,s.N(pl),o)
            if kk: s.seg(P3,cl,col,wd,s.N(pl),o)
    def path(s,pl,k,u,w,sc,d,c='l'): s.pth(pl,k,d,c,lambda a,b:(u+a*sc,w+b*sc))
    def path2(s,pl,k,U,W,A,B,d,c): s.pth(pl,k,d,c,lambda a,b:(U+((1-a) if pl=='x' else a)*A,W+b*B))
    def text(s,pl,k,u,w,size,t,c='tx'):
        o=s.nx(); sg=-1 if pl=='x' else 1
        P=[[(float(a),float(b)) for a,b in q[:-1]] for q in TextPath((0,0),t,size=size*1.0,prop=FONT).to_polygons() if len(q)>3]
        def thin(r):
            q=[r[0]]
            for p in r[1:]:
                if math.dist(p,q[-1])>.035*size: q.append(p)
            return q
        P=[q for q in map(thin,P) if len(q)>2]
        area=lambda r:sum(r[i][0]*r[(i+1)%len(r)][1]-r[(i+1)%len(r)][0]*r[i][1] for i in range(len(r)))/2
        P.sort(key=lambda r:-abs(area(r))); big=np.sign(area(P[0])) ; outs=[]
        for r in P:
            if np.sign(area(r))==big: outs.append([r])
            else:
                x0=min(p[0] for p in r); h=[q for q in outs if min(p[0] for p in q[0])<=x0<=max(p[0] for p in q[0])]
                (h or outs)[0].append(r)
        for rs in outs:
            q=[[(u+sg*a,w+b) for a,b in r] for r in rs]
            s.fill([s.pt(pl,k,*p) for r in q for p in r],q,0 if 'tp' in c else 3,s.N(pl),o)
    def circ(s,p,r,c='w'):
        pl='x' if p[0]==0 else 'y' if p[1]==0 else 'z'; s.disc(pl,p,r,c)
    def ell(s,p,r,c='w'): s.disc('z',p,r,c)
    def disc(s,pl,p,r,c):
        i={'x':0,'y':1,'z':2}[pl]; q=[p[j] for j in range(3) if j!=i]
        s.face([s.pt(pl,p[i],q[0]+r*math.cos(a*math.pi/9),q[1]+r*math.sin(a*math.pi/9)) for a in range(18)],c,s.N(pl))
    def slab(s,a,b,t=.42):
        for q in([(0,0,-t),(a,0,-t),(a,b,-t),(0,b,-t)],[(0,0,0),(a,0,0),(a,0,-t),(0,0,-t)],[(0,0,0),(0,b,0),(0,b,-t),(0,0,-t)],[(a,0,0),(a,b,0),(a,b,-t),(a,0,-t)],[(0,b,0),(a,b,0),(a,b,-t),(0,b,-t)]): s.face(q,'t2' if q[0]==(0,0,-t) and q[2]==(a,b,-t) else 'k')
        s.face([(0,0,0),(a,0,0),(a,b,0),(0,b,0)],'w flo')
    def wall(s,pl,L,h,t=.3):
        p=lambda v,w,q:(q,v,w) if pl=='x' else (v,q,w)
        s.face([p(0,0,0),p(L,0,0),p(L,h,0),p(0,h,0)],'t' if pl=='x' else 't2',s.N(pl))
        s.face([p(0,h,0),p(L,h,0),p(L,h,-t),p(0,h,-t)],'w')
        for e in(0,L): s.face([p(e,0,0),p(e,h,0),p(e,h,-t),p(e,0,-t)],'k')
    def stair(s,p,d,L,D,w,n):
        x,y,z=p;r=L/n;q=D/n
        T=(lambda u,v,h:(x+u,y+v,z+h)) if d=='x' else (lambda u,v,h:(x+v,y+u,z+h))
        pr=[(0,0)]
        for i in range(n): pr+=[(i*r,-(i+1)*q),((i+1)*r,-(i+1)*q)]
        pr+=[(L,-D-.35),(0,-.75)]
        for v in(0,w): s.face([T(a,v,b) for a,b in pr],'k')
        s.face([T(0,0,-.75),T(0,w,-.75),T(L,w,-D-.35),T(L,0,-D-.35)],'k')
        for i in range(n):
            h=-i*q
            s.face([T(i*r,0,h),T(i*r,w,h),T(i*r,w,h-q),T(i*r,0,h-q)],'k'); s.face([T(i*r,0,h-q),T(i*r,w,h-q),T((i+1)*r,w,h-q),T((i+1)*r,0,h-q)],'w')
    def bill(s,p,pts,cl,close=True):
        f_,k,col,wd=s.st(cl); o=s.nx(); A=[p]*len(pts)
        if f_ is not None: s.fill(A,[pts],f_,0,o,pts)
        if k: s.seg(A,close,col,wd,0,o,pts)
    # va : vecteur d'un aller-retour à pied ; pas : (marches, marche de départ, vecteur d'une marche)
    def person(s,x,y,z=0,k=0,flip=1,h=1,va=None,pas=None):
        # reuse the 2D drawing code: capture its screen paths and turn them into offsets
        t=G(); t.person(x,y,z,k,flip,h); X,Y=P(x,y,z)
        ph=round((x*1.7+y*2.3)%6.28,2)
        if va: s.anime(2,ph,va)
        elif pas: s.anime(3,pas[0]+pas[1]/100,pas[2])
        else: s.anime(1,ph)
        s.ell((x,y,z),.28,'sh')
        for m in re.finditer(r'<path class="([^"]+)" d="([^"]+)"',''.join(t.o)):
            d=re.sub(r'(-?[0-9.]+) (-?[0-9.]+)',r'\1,\2',m[2])
            for q,cl in flat(d): s.bill((x,y,z),[((a-X)/S,-(b-Y)/S) for a,b in q],m[1],cl)
        s.fin()
    def plant(s,x,y,z=0,r=1,n=9):
        s.box(x-.28*r,y-.28*r,z,.56*r,.56*r,.6*r); s.anime(1,round((x+y)%6.28,2))
        for i in range(n):
            a=math.radians(-90+(i-(n-1)/2)*(150/n)); L=r*(1.5+.35*math.cos(i*2.1)); e=(L*math.cos(a),-L*math.sin(a)*1.05)
            nx,ny=-math.sin(a)*L*.17,-math.cos(a)*L*.17; q=[]
            for sg in(1,-1):
                c=(e[0]*.55+sg*nx,e[1]*.55+sg*ny); T=[j/7 for j in range(8)]
                b=[(2*(1-t)*t*c[0]+t*t*e[0],2*(1-t)*t*c[1]+t*t*e[1]) for t in T]; q+= b if sg==1 else b[::-1][1:-1]
            s.bill((x,y,z+.6*r),q,'k' if i%3==1 else 'w'); s.bill((x,y,z+.6*r),[(0,0),e],'l',False)
        s.fin()
G2=G; exec("G=G3"); 
post=post.replace("(5.6,5.2,1.9)],'t2')","(5.6,5.2,1.9)],'wa')").replace("g.path('y',4,6,.75,.52,D,'k')","g.two=True;g.path('y',4,6,.75,.52,D,'k');g.two=False")
_P=G3
def _person_G(): return G2()
# person() inside G3 must use the flat class
G3.person.__globals__['G']=G2
ns=globals(); body=re.sub(r'\bG\(\)','G3()',post)
rooms={}; exec(body)
# empty room, waiting for the next temporary show
g=G3(); g.slab(11,10); g.wall('x',10,6); g.wall('y',11,6)
for u,w,a,b in((.8,1.5,3.6,2.6),(5,1.2,2.2,3),(7.8,1.5,2.6,3.2)): g.path('y',0,u,w,1,f'M0,0L{a},0L{a},{b}L0,{b}L0,0','l')
g.text('x',0,8.7,2.3,2,'Bientôt')
for q in(0,1.1): g.line((4.2+q,3,0),(4.2+q,1.6,4),c='l3'); 
for i in range(1,8): g.line((4.2,3-.175*i,.5*i),(5.3,3-.175*i,.5*i),c='l2')
g.box(7,5,0,1.7,1.7,1.7);g.path('y',6.7,7,0,1,'M0,0L1.7,1.7M1.7,0L0,1.7');g.box(7.3,5.2,1.7,1.1,1.1,1.1); g.person(3,5.5,k=1); 
g.rail((11,0,0),(11,3.4,0),n=6); g.rail((0,10,0),(3.8,10,0),n=6); g.rail((7.2,10,0),(11,10,0),n=6);g.rail((11,6.6,0),(11,10,0),n=6)
rooms['vide']=g
for k,(d,L,Dz,w,n) in {'a':('x',5,4.5,2.6,12),'b':('y',5,4.5,2.6,12),'c':('y',5,5,2.8,12),'d':('x',5,5,2.8,12)}.items():
    g=G3(); g.stair((0,-w/2,0) if d=='x' else (-w/2,0,0),d,L,Dz,w,n); rooms[k]=g
g=G3(); g.stair((0,-1.1,0),'x',7.3,5.5,2.2,17)
for i,k in((5,0),(10,3)): g.person((i+.5)*7.3/17,.1,-(i+1)*5.5/17,k=k)
rooms['br']=g
g=G3(); g.two=True
for u,w in((1.6,1.0),(3.6,.78)): g.line((u*2.1,0,w*2.1),(u*2.1,0,7.6))
g.path('y',0,0,0,2.1,D,'k'); g.path('y',0,0,0,2.1,'M.95,.62C1.8,.84 3,.72 4.1,.62','lw')
for i in range(9): g.path('y',0,0,0,2.1,f'M{1.45+i*.17:.2f},.74C{1.4+i*.17:.2f},.6 {1.45+i*.17:.2f},.5 {1.56+i*.17:.2f},.46','lw')
g.circ((.98*2.1,0,.7*2.1),.07,'p'); rooms['dl']=g
R=lambda a:[round(float(v),2)+0 if abs(v-round(v))>1e-6 else int(round(v)) for v in a]
out={k:{'v':R(g.V),'i':g.I,'l':R(g.L)} for k,g in rooms.items()}
json.dump(out,open('musee.json','w'),separators=(',',':'))
print(os.path.getsize('musee.json'),{k:(len(g.I)//3,len(g.L)//14) for k,g in rooms.items()})
