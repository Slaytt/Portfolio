import re,json,math,random,os
src=open('export3d.py').read().split("rooms={}; exec(body)")[0]
exec(src)
FC.update({'R':8,'Pk':7,'tr':9,'to':10,'lo':0})
UX,UZ=4,3.5
class M(G3):
    dims=(8,8); org=(0,0,0)
    def slab(s,*a,**k): pass
    def wall(s,*a,**k): pass
    def rail(s,*a,**k): pass
    def st(s,cl):
        r=super().st(cl)
        return (r[0],r[1],9,1.15) if cl.split()[0] in('R','Pk','tr','to') else r
    def mbox(s,x,y,z,a,b,c,top='to'): 
        X,Y,Z=x+a,y+b,z+c
        for q,k in(([(x,y,z),(X,y,z),(X,Y,z),(x,Y,z)],'R'),([(x,y,z),(x,Y,z),(x,Y,Z),(x,y,Z)],'R'),([(X,y,z),(X,Y,z),(X,Y,Z),(X,y,Z)],'R'),([(x,y,z),(X,y,z),(X,y,Z),(x,y,Z)],'Pk'),([(x,Y,z),(X,Y,z),(X,Y,Z),(x,Y,Z)],'Pk'),([(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)],top)): s.face(q,k)
    def arch(s,pl,k,u,w,L,H,sgn):
        e=.03*sgn; p=[(u-L/2,w),(u+L/2,w)]+[(u+L/2*math.cos(t*math.pi/10),w+H-L/2+L/2*math.sin(t*math.pi/10)) for t in range(11)]
        s.face([s.pt(pl,k+e,*q) for q in p],'tr',0)
        for q in(((u,w),(u,w+H)),((u-L/2,w+H*.55),(u+L/2,w+H*.55))): s.face([s.pt(pl,k+2*e,*c) for c in q],'tr',0,False)  # croisillon, visible quand la fenêtre est allumée
    def shell(s,A,B,post=False,h=7,porte=None):
        T=.4
        s.mbox(0,0,0,A,B,.5,'w flo'); 
        # murs du fond : dehors comme les volumes, dedans papier
        for q,c in(([(0,0,0),(0,B,0),(0,B,h),(0,0,h)],'R'),([(0,0,0),(A,0,0),(A,0,h),(0,0,h)],'Pk'),([(T,T,.5),(T,B,.5),(T,B,h),(T,T,h)],'t'),([(T,T,.5),(A,T,.5),(A,T,h),(T,T,h)],'t2'),
            ([(0,0,h),(A,0,h),(A,T,h),(T,T,h),(T,B,h),(0,B,h)],'to'),([(0,B,0),(T,B,0),(T,B,h),(0,B,h)],'Pk'),([(A,0,0),(A,T,0),(A,T,h),(A,0,h)],'R')): s.face(q,c)
        for i in range(round(B/UX)): s.arch('x',0,(i+.5)*UX,1.2,1.9,3.6,-1)
        for i in range(round(A/UX)): s.arch('y',0,(i+.5)*UX,1.2,1.9,3.6,-1)
        if post: 
            for x,y in post: s.mbox(x,y,.5,.5,.5,h-.5)
    def shift(s,x,y,z=0):
        for i in range(0,len(s.V),8): s.V[i]+=x; s.V[i+1]+=y; s.V[i+2]+=z
        for i in range(0,len(s.L),14):
            for o in(0,5): s.L[i+o]+=x; s.L[i+o+1]+=y; s.L[i+o+2]+=z
        for a in s.A:
            if a[4] in(4,9): a[6]+=x; a[7]+=y  # genres qui tournent autour d'un centre
    def add(s,g,x=0,y=0,z=0):
        g.shift(x,y,z); b=len(s.V)//8; o=s.i
        V=g.V[:]; L=g.L[:]
        for i in range(5,len(V),8): V[i]+=o
        for i in range(10,len(L),14): L[i]+=o
        nl=len(s.L)//14; s.A+=[[a[0]+b,a[1]+b,a[2]+nl,a[3]+nl,*a[4:]] for a in g.A]
        s.V+=V; s.I+=[b+k for k in g.I]; s.L+=L; s.i+=g.i
G3=M
code=post
code=re.sub(r'\bG\(\)','M()',code)
rooms={}; exec(code)
base=rooms; W={}
def salle(k,A,B,parts,**kw):
    g=M(); g.shell(A,B,**kw)
    for p,x,y,z in parts: g.add(p,.4+x,.4+y,.5+z)
    W[k]=g
def n(): return M()
# --- natives
b=base
e1=n(); exec("easel_g=e1")
def easel2(g,x,y,kind):
    g.line((x,y,0),(x+.5,y,2.9),c='l2');g.line((x+1.4,y,0),(x+.9,y,2.9),c='l2');g.line((x+.7,y-.9,0),(x+.7,y,2.6),c='l2'); g.frame('y',y+.02,x-.2,.9,1.8,1.6,kind)
x=n(); easel2(x,8.4,2.6,'mer'); x.bench(2,9.5,3,.9); x.person(6.6,10.4,k=1); x.plant(10.6,1.1,r=1)
x.rect('y',0,7.7,1.1,3.3,3.6,'k')
for q in range(3): x.path('y',0,8,1.8+q*.95,1,'M0,0'+''.join(f'C{j*.45+.15:.2f},{.5-.12*q:.2f} {j*.45+.3:.2f},{-.5+.12*q:.2f} {j*.45+.45:.2f},0' for j in range(6)),'lw')
salle('atel',12,16,[(b['atel'],0,0,0),(x,0,0,0)])
x=n(); x.rect('y',0,7.6,1,3.4,3.4,'k')
for i,t in enumerate(['READY.','10 PRINT','20 GOTO 10']): x.text('y',0,7.85,3.5-i*.9,.72,t,'tp')
x.box(7.6,.6,0,3.2,2,.9,yf='t2'); x.box(8.3,.9,.9,1.6,1.2,1.2,xf='t'); x.rect('y',2.1,8.45,1.1,1.3,.8,'k'); x.person(9.2,3.6,k=0,flip=-1)
for px,py in((7.4,7.6),(9.2,7.6)):
    x.box(px,py,0,1.3,1.2,1.1,xf='k');x.box(px,py,1.1,1.3,.6,1.5,xf='k');x.rect('y',py+.6,px+.15,1.35,1,.85,'k')
x.person(8.2,9.6,k=3)
salle('mach',12,12,[(b['mach'],0,0,0),(x,0,0,0)],post=[(11.5,11.5),(.4,11.5)])
salle('calc',8,8,[(b['calc'],0,.2,0)])
x=n(); x.text('x',0,11.2,3,1.6,'ç'); 
salle('lang',8,12,[(b['lang'],0,0,0),(x,0,0,0)])
salle('res',8,8,[(b['res'],0,0,0)])
# --- accueil, 8x8 sous la tour
g=n()
for i in range(7):
    for j in range(7):
        if (i+j)%2==0: g.poly([(i+.2,j+.2),(i+1.2,j+.2),(i+1.2,j+1.2),(i+.2,j+1.2)],'t')
g.box(4.2,1.5,0,1.9,1.9,1.1,xf='t2')
for q in((4.4,1.7,.7,1),(5.25,1.7,.6,.5),(4.4,2.55,.6,.6),(5.2,2.5,.6,.8)): g.box(q[0],q[1],1.1,q[2],q[2],q[3],xf='k')
g.person(3.4,2.4,k=2); g.person(6.9,3.4,k=3,flip=-1); g.person(2.2,4.3,k=0)
g.box(.9,5,0,3.6,.9,1.2,yf='k'); g.text('y',5.9,1.3,.34,.95,'Accueil','tp'); g.plant(1.1,1.1,r=1.3,n=11); g.plant(6.6,1,r=.9)
salle('hall',8,8,[(g,0,0,0)],post=[(7.5,7.5),(7.5,.4),(.4,7.5)])
# --- exposition, longue galerie 8x20
g=n()
g.frame('x',0,.7,1.5,4.2,3.2,'mont');g.frame('x',0,5.7,3.1,3,1.9,'sel');g.frame('x',0,5.7,1,3,1.6,'mer');g.frame('x',0,9.4,1.2,2.4,3.6,'cactus');g.frame('x',0,12.6,1.5,3.8,3,'bandes');g.frame('x',0,17,2.9,2,2,'mer');g.frame('x',0,17,.9,2,1.5,'mont')
g.frame('y',0,1.2,1.4,4.6,3.2,'sel')
for q in((2.2,2.6,0),(1.8,7.2,3),(2.2,13.6,2),(2,14.6,1),(4.4,17.8,0)): g.person(q[0],q[1],k=q[2])
g.box(3.8,4.4,.4,.9,3,.18,xf='k',yf='k');g.box(3.95,4.6,0,.6,.2,.4);g.box(3.95,7,0,.6,.2,.4)
g.box(3.8,11,.4,.9,3,.18,xf='k',yf='k');g.box(3.95,11.2,0,.6,.2,.4);g.box(3.95,13.6,0,.6,.2,.4)
for q in((5.2,9.2),(6,9),(5.7,9.9)): g.line((q[0],q[1],0),(5.6,9.3,1.5),c='l2')
g.box(5.25,9.05,1.5,.7,.5,.5,xf='k'); g.person(6.4,10.3,k=0,flip=-1); g.plant(6.5,1,r=.9)
salle('expo',8,20,[(g,0,0,0)])
g=n()
for u,w,a,h in((.8,1.5,3.6,2.6),(5.6,1.2,2.4,3.4),(9.4,1.5,3,2.4)): g.rect('x',0,u,w,a,h,'lo')
g.text('x',0,18.6,1.8,2.6,'Bientôt')
for q in(0,1.1): g.line((3+q,8,0),(1+q,8,4.4),c='l3')
for i in range(1,8): g.line((3-.25*i,8,.55*i),(4.1-.25*i,8,.55*i),c='l2')
g.box(4,3,0,1.7,1.7,1.7);g.box(4.2,3.2,1.7,1.1,1.1,1.1);g.box(3.4,13,0,1.9,1.9,1.5);g.box(5,15.4,0,1.3,1.3,1.3); g.person(5.4,9.4,k=1)
salle('vide',8,20,[(g,0,0,0)])
# --- bioacoustique, 8x16
g=n(); g.rect('x',0,.7,1.1,7.6,4.2,'k'); rr=random.Random(2)
for i in range(41):
    if rr.random()<.78:
        h=.7+rr.random()*1.1; g.rect('x',0,.95+i*.177,3.1-.1*rr.random(),.06,h,'p')
for j in range(6): g.path('x',0,.9,1.3+j*.15,1,'M0,0C.9,.12 1.6,-.1 2.7,0C3.6,.1 5,-.08 7.1,0','lw')
g.path2('x',0,9.2,2.6,4.95*1.15,1.5*1.15,re.sub(r'(-?[0-9.]+),(-?[0-9.]+)',lambda m:f'{float(m[1])/4.95:.4f},{float(m[2])/1.5:.4f}',D),'k'); g.text('x',0,14.6,1.6,.8,'130 kHz')
g.box(.9,1,0,.95,.15,.95);g.box(.9,4,0,.95,.15,.95);g.box(.8,.9,.95,1.4,3.4,.12,xf='k',yf='k')
g.box(1,1.7,1.07,.12,1.1,.75,xf='k');g.person(2.9,2.6,k=1)
x0,y0,x1,y1=3,6.6,6,11.4
g.box(x0,y0,0,x1-x0,y1-y0,.6,xf='k',yf='k')
g.poly([(x0,y0,.6),(x1,y0,.6),(x1,y0,2.9),(x0,y0,2.9)],'w');g.poly([(x0,y0,.6),(x0,y1,.6),(x0,y1,2.9),(x0,y0,2.9)],'w'); g.poly([(x0,y0,2.4),(x1,y0,2.4),(x1,y1,2.4),(x0,y1,2.4)],'wa')
g.two=True; g.path2('x',4.5,7,.95,4,1.25,re.sub(r'(-?[0-9.]+),(-?[0-9.]+)',lambda m:f'{float(m[1])/4.95:.4f},{float(m[2])/1.5:.4f}',D),'k'); g.two=False
g.poly([(x1,y0,.6),(x1,y1,.6),(x1,y1,2.9),(x1,y0,2.9)],'gl');g.poly([(x0,y1,.6),(x1,y1,.6),(x1,y1,2.9),(x0,y1,2.9)],'gl')
g.person(6.8,12.4,k=3);g.person(6.8,11.5,k=2,h=.65);g.person(2,13,k=0);g.plant(1,15,r=1);g.plant(6.6,1,r=.9)
salle('bio',8,16,[(g,0,0,0)])
# ---------- volumes fermés : x,y,z,w,d,h du plan 59 (x et y échangés dans le repère du moteur)
SA={0:(0,0,0,5,4,2),1:(3,3,2,2,2,3),2:(-3,2,2,5,3,2),3:(4,1,2,2,2,2),4:(2,-1,2,2,2,5),5:(-1,4,4,4,3,2),6:(1,-3,7,3,3,2),7:(5,4,2,2,2,4),8:(-2,-1,2,3,3,3),9:(4,5,6,4,2,3),10:(2,-2,9,5,2,2),11:(-3,-2,5,3,2,3)}
OUV={'expo':(10,0),'bio':(9,1),'calc':(4,3),'lang':(11,1),'atel':(5,0),'mach':(6,0),'hall':(7,0),'res':(3,0)}
occ={}
for i,(x,y,z,w,d,h) in SA.items():
    for a in range(w):
        for c in range(d):
            for e in range(h): occ[x+a,y+c,z+e]=i
# escaliers : x,y,z départ, sens, marches, palier
ESC={'e0':(-3,3,4,0,-1,2,2),'e1':(3,1,2,-1,0,3,0),'e2':(1,6,4,1,0,3,0),'e4':(-2,2,4,0,-1,1,0),'e5':(3,2,2,-1,0,2,0)}
eo=set()
for x,y,z,dx,dy,m,p in ESC.values():
    for k in range(m+p):
        for e in range(0,m+1): eo.add((x+dx*k,y+dy*k,z+e))
free=lambda *c: c not in occ and c not in eo
def masse(x,y,z,w,d,h,i=0,toit=False):
    g=M(); A,B,H=d*UX,w*UX,h*UZ; g.mbox(0,0,0,A,B,H)
    lv=[0] if h==1 else range(0,h-1,2)
    for z0 in lv:
        ht=1.5 if h==1 else 3.9; dz=1 if h==1 else 1.1
        for t in range(d):
            for yy,k,sg in((x+w,B,1),(x-1,0,-1)):
                if free(yy,y+t,z+z0) and (h==1 or free(yy,y+t,z+z0+1)): g.arch('y',k,(t+.5)*UX,z0*UZ+dz,1.9 if h>1 else 1.4,ht,sg)
        for t in range(w):
            for yy,k,sg in((y+d,A,1),(y-1,0,-1)):
                if free(x+t,yy,z+z0) and (h==1 or free(x+t,yy,z+z0+1)): g.arch('x',k,(t+.5)*UX,z0*UZ+dz,1.9 if h>1 else 1.4,ht,sg)
    if toit:
        a,b=(A,B); T=H+3
        if A<=B: q=[([(0,0,H),(0,B,H),(A/2,B,T),(A/2,0,T)],'to'),([(A,0,H),(A,B,H),(A/2,B,T),(A/2,0,T)],'to'),([(0,0,H),(A,0,H),(A/2,0,T)],'Pk'),([(0,B,H),(A,B,H),(A/2,B,T)],'Pk')]
        else: q=[([(0,0,H),(A,0,H),(A,B/2,T),(0,B/2,T)],'to'),([(0,B,H),(A,B,H),(A,B/2,T),(0,B/2,T)],'to'),([(0,0,H),(0,B,H),(0,B/2,T)],'R'),([(A,0,H),(A,B,H),(A,B/2,T)],'R')]
        for p,c in q: g.face(p,c)
    return g
PL=[]  # pièces dans l'ordre de montage
def pos(x,y,z): return [y*UX,x*UX,z*UZ]
def ferme(k,x,y,z,w,d,h): W[k]=masse(x,y,z,w,d,h); PL.append({'m':k,'p':pos(x,y,z)})
def ouverte(k,ident):
    i,b0=OUV[k]; x,y,z,w,d,h=SA[i]; W['f_'+k]=masse(x,y,z+b0,w,d,2,toit=k in('expo','bio','lang')); PL.append({'id':ident,'m':k,'f':'f_'+k,'p':pos(x,y,z+b0)})
def esc(k,entre):
    x,y,z,dx,dy,m,p=ESC[k]; g=M(); N=3
    # repère moteur : (y,x)
    for j in range(m*N):
        t=j/N; h=(j+1)/N*UZ; L=1/N
        a0=(dy*t if dy>=0 else 1-(t+L)) if dy else .12; b0=(dx*t if dx>0 else 1-(t+L)) if dx else .12
        if dy<0: a0=1-(t+L)
        g.mbox(a0*UX,b0*UX,0,(L if dy else .76)*UX,(L if dx else .76)*UX,h)
    if p:
        z1=m*UZ
        if dy: g.mbox((1-m-p)*UX if dy<0 else m*UX,.12*UX,z1-.5,p*UX,.76*UX,.5)
    if m*N>4: 
        j=m*N//2; t=(j+.5)/N; g.person((dy*t+(dy<0) if dy else .5)*UX,(dx*t+(dx<0) if dx else .5)*UX,(j+1)/N*UZ,k=len(PL)%4,pas=(m*N-1,j,((dy>0)-(dy<0) and ((dy>0)-(dy<0))/N*UX,(dx>0)-(dx<0) and ((dx>0)-(dx<0))/N*UX,UZ/N)))
    W[k]=g; PL.append({'m':k,'p':pos(x,y,z),'entre':entre})
ferme('m0',*SA[0]); ferme('m8',*SA[8]); ferme('m2',*SA[2]); ferme('m1',*SA[1])
g=W['m2'];  # terrasse
g.person(6,3.4,7,k=3); g.person(6.8,4.4,7,k=0,flip=-1); g.plant(2.2,14,7,r=1.1)
t=W['m8']; t.plant(10.9,2.2,10.5,r=1.1); t.plant(10.9,9.6,10.5,r=1.1); t.person(7.6,6.6,10.5,k=2); t.person(7.2,7.6,10.5,k=1); t.box(8.9,4.6,10.9,.9,3,.18,xf='k',yf='k');t.box(9.05,4.8,10.5,.6,.2,.4);t.box(9.05,7.2,10.5,.6,.2,.4)
ouverte('res','reserves')
x,y,z,w,d,h=SA[4]; ferme('m4',x,y,z,w,d,3); ouverte('hall','accueil')
x,y,z,w,d,h=SA[7]; ferme('m7',x,y,z+2,w,d,2)
ouverte('atel','atelier'); ouverte('calc','calcul')
x,y,z,w,d,h=SA[11]; ferme('m11',x,y,z,w,d,1); ouverte('lang','langage')
x,y,z,w,d,h=SA[9]; ferme('m9',x,y,z,w,d,1); ouverte('bio','bioacoustique'); ouverte('mach','machines'); ouverte('expo','expo')
esc('e5',[]);esc('e1',[]);esc('e4',[]);esc('e0',['langage']);esc('e2',['atelier','bioacoustique'])
R=lambda a:[round(float(v),2)+0 if abs(v-round(v))>1e-6 else int(round(v)) for v in a]
json.dump({k:{'v':R(g.V),'i':g.I,'l':R(g.L)} for k,g in W.items()},open('v13.json','w'),separators=(',',':'))
# cadre à l'écran (unités P/S) et rayon pour la rotation
pts=[]; 
for p in PL:
    g=W[p['m']]; pts+=[(g.V[i]+p['p'][0],g.V[i+1]+p['p'][1],g.V[i+2]+p['p'][2]) for i in range(0,len(g.V),8)]
lo=[min(q[i] for q in pts) for i in range(3)];hi=[max(q[i] for q in pts) for i in range(3)];C=[(a+b)/2 for a,b in zip(lo,hi)]
sx=[(q[0]-q[1])*K for q in pts];sy=[(q[0]+q[1])/2-q[2] for q in pts]
json.dump({'PL':PL,'C':C,'ecran':[min(sx),max(sx),min(sy),max(sy)]},open('v13p.json','w'))
print(os.path.getsize('v13.json'),C,[round(v,1) for v in(min(sx),max(sx),min(sy),max(sy))])
