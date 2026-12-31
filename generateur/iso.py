import re, math, random
S=28; K=.8660254
rnd=random.Random(4)
def P(x,y,z=0): return ((x-y)*K*S, ((x+y)*.5-z)*S)
def f(v): return ('%.1f'%v).rstrip('0').rstrip('.') if '.' in '%.1f'%v else '%.1f'%v
class G:
    def __init__(s): s.o=[]
    def poly(s,pts,c='w',close=True):
        d='M'+'L'.join(f(a)+' '+f(b) for a,b in [P(*p) for p in pts])+('Z' if close else '')
        s.o.append(f'<path class="{c}" d="{d}"/>')
    def line(s,*pts,c='l'): s.poly(pts,c,False)
    def box(s,x,y,z,a,b,c,top='w',xf='t',yf='w'):
        X,Y,Z=x+a,y+b,z+c
        s.poly([(X,y,z),(X,Y,z),(X,Y,Z),(X,y,Z)],xf)
        s.poly([(x,Y,z),(X,Y,z),(X,Y,Z),(x,Y,Z)],yf)
        s.poly([(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)],top)
    # planes: 'x' = wall x=k (v along y, w up) ; 'y' = wall y=k ; 'z' = floor
    def pt(s,pl,k,u,w): return {'x':(k,u,w),'y':(u,k,w),'z':(u,w,k)}[pl]
    def rect(s,pl,k,u,w,a,b,c='w'): s.poly([s.pt(pl,k,*q) for q in((u,w),(u+a,w),(u+a,w+b),(u,w+b))],c)
    def path(s,pl,k,u,w,sc,d,c='l'):
        def r(m):
            a,b=P(*s.pt(pl,k,u+float(m[1])*sc,w+float(m[2])*sc)); return f(a)+' '+f(b)
        s.o.append(f'<path class="{c}" d="{re.sub(r"(-?[0-9.]+),(-?[0-9.]+)",r,d)}"/>')
    def text(s,pl,k,u,w,size,t,c='tx'):
        x,y=P(*s.pt(pl,k,u,w))
        m={'x':(-K,.5,0,1),'y':(K,.5,0,1),'z':(K,.5,-K,.5)}[pl]
        if pl=='x': m=(K,-.5,0,1)   # read left to right on the back-left wall
        s.o.append(f'<text class="{c}" transform="matrix({m[0]:.3f} {m[1]:.3f} {m[2]:.3f} {m[3]:.3f} {f(x)} {f(y)})" font-size="{f(size*S)}">{t}</text>')
    def circ(s,p,r,c='w'):
        x,y=P(*p); s.o.append(f'<circle class="{c}" cx="{f(x)}" cy="{f(y)}" r="{f(r*S)}"/>')
    def ell(s,p,r,c='w'):
        x,y=P(*p); s.o.append(f'<ellipse class="{c}" cx="{f(x)}" cy="{f(y)}" rx="{f(r*S*1.22)}" ry="{f(r*S*.71)}"/>')
    def slab(s,a,b,t=.42):
        s.poly([(a,0,0),(a,b,0),(a,b,-t),(a,0,-t)],'k'); s.poly([(0,b,0),(a,b,0),(a,b,-t),(0,b,-t)],'k')
        s.poly([(0,0),(a,0),(a,b),(0,b)],'w flo')
    def wall(s,pl,L,h,t=.3):
        if pl=='x':
            s.poly([(0,0,0),(0,L,0),(0,L,h),(0,0,h)],'t'); s.poly([(0,0,h),(0,L,h),(-t,L,h),(-t,0,h)],'w'); s.poly([(0,L,0),(0,L,h),(-t,L,h),(-t,L,0)],'k')
        else:
            s.poly([(0,0,0),(L,0,0),(L,0,h),(0,0,h)],'t2'); s.poly([(0,0,h),(L,0,h),(L,-t,h),(0,-t,h)],'w'); s.poly([(L,0,0),(L,0,h),(L,-t,h),(L,-t,0)],'k')
    def stair(s,p,d,L,D,w,n):
        x,y,z=p
        r=L/n; q=D/n
        T=(lambda u,v,h:(x+u,y+v,z+h)) if d=='x' else (lambda u,v,h:(x+v,y+u,z+h))
        side=[T(0,w,0)]
        for i in range(n): side+= [T(i*r,w,-(i+1)*q),T((i+1)*r,w,-(i+1)*q)]
        side+=[T(L,w,-D-.35),T(0,w,-.75)]
        if d=='x': s.poly(side,'k')
        for i in range(n):
            h=-i*q
            s.poly([T(i*r,0,h),T(i*r,w,h),T(i*r,w,h-q),T(i*r,0,h-q)],'k')
            s.poly([T(i*r,0,h-q),T(i*r,w,h-q),T((i+1)*r,w,h-q),T((i+1)*r,0,h-q)],'w')
        if d=='y': s.poly(side,'k')
    def rail(s,p,q,h=1,n=9):
        L=lambda t,z:(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t+z)
        for i in range(n+1): s.line(L(i/n,0),L(i/n,h))
        s.line(L(0,h),L(1,h),c='l2'); s.line(L(0,h*.5),L(1,h*.5))
    def person(s,x,y,z=0,k=0,flip=1,h=1):
        X,Y=P(x,y,z); u=S*1.0*h
        # origin = feet, y up
        def pa(d,c):
            d=re.sub(r"(-?[0-9.]+),(-?[0-9.]+)",lambda m:f(X+flip*float(m[1])*u)+' '+f(Y-float(m[2])*u),d); s.o.append(f'<path class="{c}" d="{d}"/>')
        s.ell((x,y,z),.3,'sh')
        leg,top=[('k','w'),('w','k'),('k','t'),('w','k')][k%4]
        if k%4==3:  # dress
            pa('M-.12,.02L-.1,.75L.0,.75L-.03,.02Z','w');pa('M.05,.02L.04,.75L.14,.75L.14,.02Z','w')
            pa('M-.2,1.55C-.1,1.65 .1,1.65 .2,1.55L.32,.6L-.3,.6Z',top)
        else:
            pa('M-.2,.0L-.18,1.0L.2,1.0L.24,.0L.06,.0L.02,.75L-.03,.0Z',leg)
            pa('M-.24,1.55C-.1,1.66 .1,1.66 .24,1.55L.23,.9L-.21,.9Z',top)
        arm=['M.2,1.52C.42,1.3 .4,1.15 .22,1.05','M.2,1.52C.45,1.4 .55,1.5 .6,1.72','M-.2,1.52C-.38,1.3 -.38,1.1 -.3,.88','M.2,1.5C.36,1.2 .36,1.1 .32,.85'][k%4]
        pa(arm,'l3')
        pa('M-.05,1.6L-.05,1.75L.07,1.75L.07,1.6Z','w')
        pa('M-.14,1.88C-.14,1.66 .18,1.66 .18,1.88C.18,2.1 -.14,2.1 -.14,1.88Z','w')
        hair=['M-.17,1.84C-.24,2.2 .2,2.22 .19,1.98C.05,2.02 -.06,1.98 -.08,1.8Z','M-.17,1.55C-.26,2.0 -.18,2.2 .04,2.14C.22,2.1 .2,2.0 .17,1.96C.02,2.02 -.06,1.9 -.06,1.55Z'][(k//2)%2 if k!=1 else 1]
        pa(hair,'k')
    def plant(s,x,y,z=0,r=1,n=9):
        s.box(x-.28*r,y-.28*r,z,.56*r,.56*r,.6*r)
        X,Y=P(x,y,z+.6*r)
        for i in range(n):
            a=math.radians(-90+(i-(n-1)/2)*(150/n)); L=S*r*(1.5+.35*math.cos(i*2.1))
            ex,ey=X+L*math.cos(a),Y+L*math.sin(a)*1.05; nx,ny=-math.sin(a)*L*.17,math.cos(a)*L*.17
            mx,my=(X*.45+ex*.55),(Y*.45+ey*.55)
            s.o.append(f'<path class="{"k" if i%3==1 else "w"}" d="M{f(X)} {f(Y)}Q{f(mx+nx)} {f(my+ny)} {f(ex)} {f(ey)}Q{f(mx-nx)} {f(my-ny)} {f(X)} {f(Y)}Z"/><path class="l" d="M{f(X)} {f(Y)}L{f(ex)} {f(ey)}"/>')
    def bench(s,x,y,a=2.4,b=.8):
        s.box(x+.15,y+.15,0,.2,b-.3,.4);s.box(x+a-.35,y+.15,0,.2,b-.3,.4);s.box(x,y,.4,a,b,.18,xf='k',yf='k')
    def frame(s,pl,k,u,w,a,b,kind):
        s.rect(pl,k,u,w,a,b,'w fr')
        i=.14; U,W,A,B=u+i,w+i,a-2*i,b-2*i
        s.rect(pl,k,U,W,A,B,'w')
        q=lambda d,c:s.o.append('') or s.path2(pl,k,U,W,A,B,d,c)
        if kind=='mont':
            q('M0,0L0,.45L.2,.72L.34,.5L.55,.9L.8,.42L1,.6L1,0Z','t2'); q('M.43,.68L.55,.9L.66,.69L.6,.62L.54,.7L.49,.6Z','w'); q('M0,0L0,.2L.3,.38L.62,.15L1,.3L1,0Z','k')
        elif kind=='sel':
            q('M0,0L1,0L1,.45L0,.45Z','w')
            for t in(.12,.26,.36): q(f'M0,{t}L1,{t}','l')
            for t in(-.3,.1,.5,.9,1.3): q(f'M{min(max(t,0),1)},0L{.5+(t-.5)*.25:.2f},.45','l')
            q('M0,.45L.3,.56L.5,.48L.75,.6L1,.45Z','k')
        elif kind=='mer':
            q('M0,0L1,0L1,.5L0,.5Z','k'); q('M.42,.5C.42,.8 .72,.8 .72,.5Z','t2')
            for t in(.12,.26,.38): q(f'M.1,{t}C.3,{t+.07} .4,{t-.07} .6,{t}C.7,{t+.05} .8,{t+.03} .92,{t}','lw')
        elif kind=='bandes':
            for j in range(5): q(f'M0,{.0+j*.16:.2f}L1,{.14+j*.16:.2f}L1,{.22+j*.16:.2f}L0,{.08+j*.16:.2f}Z','k' if j%2 else 't2')
        elif kind=='cactus':
            q('M0,0L1,0L1,.25L0,.3Z','t2'); q('M.44,.2L.44,.85L.56,.85L.56,.2Z','k'); q('M.44,.45L.28,.45L.28,.68','l2'); q('M.56,.52L.74,.52L.74,.76','l2')
    def path2(s,pl,k,U,W,A,B,d,c):
        def r(m):
            u=float(m[1]); 
            if pl=='x': u=1-u
            a,b=P(*s.pt(pl,k,U+u*A,W+float(m[2])*B)); return f(a)+' '+f(b)
        s.o.append(f'<path class="{c}" d="{re.sub(r"(-?[0-9.]+),(-?[0-9.]+)",r,d)}"/>')

rooms={}
# ---------- EXPO 11x10
g=G(); g.slab(11,10); g.wall('x',10,6); g.wall('y',11,6)
g.frame('y',0,.8,1.5,3.6,2.6,'mont'); g.frame('y',0,5,2.4,2.2,2.9,'cactus'); g.frame('y',0,5,.7,2.2,1.4,'sel'); g.frame('y',0,7.8,1.5,2.6,3.2,'mer')
g.frame('x',0,.8,1.4,4.4,2.9,'bandes'); g.frame('x',0,5.8,2.9,3.2,2.2,'sel'); g.frame('x',0,5.8,.8,1.4,1.7,'mer'); g.frame('x',0,7.6,.8,1.4,1.7,'mont')
g.person(2.6,1.5,k=0); g.person(8.4,1.6,k=3,flip=-1)
g.bench(3.6,4.2,3,.9)
g.person(1.8,6.2,k=2); g.person(1.6,7.1,k=1)
# camera on tripod
for q in((6.7,7),(7.5,6.8),(7.2,7.7)): g.line((q[0],q[1],0),(7.1,7.1,1.5),c='l2')
g.box(6.75,6.85,1.5,.7,.5,.5,xf='k'); g.person(7.9,8.1,k=0,flip=-1)
g.rail((11,0,0),(11,3.4,0),n=6); g.rail((0,10,0),(3.8,10,0),n=6); g.rail((7.2,10,0),(11,10,0),n=6);g.rail((11,6.6,0),(11,10,0),n=6)
rooms['expo']=g
# ---------- BIO 10x8 (no x wall)
g=G(); g.slab(10,8); g.wall('y',10,5.5)
g.rect('y',0,.7,1.1,5.6,3.6,'k')
rr=random.Random(2)
for i in range(30):
    u=.95+i*.175; 
    if rr.random()<.75: 
        h=.7+rr.random()*.8; g.anime(5,round(u-.95,3),(5.25,0,0)); g.rect('y',0,u,2.9-(.1*rr.random()),.05,h,'p'); g.fin()
for j in range(5): g.path('y',0,.9,1.25+j*.13,1,'M0,0C.8,.12 1.4,-.1 2.4,0C3.2,.1 4,-.08 5.2,0','lw')
D='M0,.55C.5,.62 .8,.7 1.1,.86C1.5,1.12 2.0,1.18 2.35,1.12L2.62,1.42L2.85,1.05C3.3,.95 3.7,.8 4.05,.72L4.5,1.0L4.42,.68L4.62,.4L4.05,.56C3.4,.42 2.6,.3 1.9,.34L1.75,.02L1.45,.38C1.2,.42 1.05,.48 .95,.5L0,.47Z'
g.path('y',0,6.7,2.4,.66,D,'k'); g.text('y',0,6.75,1.75,.42,'130 kHz'); g.circ((7.25,0,2.95),.045,'p')
# desk with laptop + tank
g.box(1,1,0,.15,1.2,.95);g.box(3.8,1,0,.15,1.2,.95);g.box(.9,.9,.95,3.2,1.4,.12,xf='k',yf='k')
g.poly([(1.7,1.2,1.08),(2.7,1.2,1.08),(2.7,1.1,1.75),(1.7,1.1,1.75)],'k'); g.poly([(1.7,1.2,1.08),(2.7,1.2,1.08),(2.7,1.8,1.08),(1.7,1.8,1.08)],'w')
g.person(2.4,2.9,k=1,flip=-1)
g.box(5.6,2.6,0,3.2,2.6,.5,xf='k',yf='k'); 
g.poly([(5.6,2.6,.5),(8.8,2.6,.5),(8.8,2.6,2.3),(5.6,2.6,2.3)],'w'); g.poly([(5.6,2.6,.5),(5.6,5.2,.5),(5.6,5.2,2.3),(5.6,2.6,2.3)],'w')
g.poly([(5.6,2.6,1.9),(8.8,2.6,1.9),(8.8,5.2,1.9),(5.6,5.2,1.9)],'wa')
g.anime(4,0,(7.2,3.9,1)); g.two=True; g.path('y',3.9,7.2,.9,.4,D,'k'); g.two=False; g.fin()
g.poly([(8.8,2.6,.5),(8.8,5.2,.5),(8.8,5.2,2.3),(8.8,2.6,2.3)],'gl'); g.poly([(5.6,5.2,.5),(8.8,5.2,.5),(8.8,5.2,2.3),(5.6,5.2,2.3)],'gl')
g.person(7.6,6.5,k=3); g.person(8.5,6.4,k=2,h=.65)
g.plant(9.3,.8,r=.9)
g.rail((10,0,0),(10,8,0),n=12); g.rail((0,8,0),(3.2,8,0),n=5); g.rail((6.8,8,0),(10,8,0),n=5)
rooms['bio']=g
# ---------- LANG 8x10 (no y wall)
g=G(); g.slab(8,10); g.wall('x',10,5.5)
for sh in range(4):
    z=.5+sh*1.2
    u=.5
    rr=random.Random(sh)
    while u<5.6:
        w=.13+rr.random()*.17; h=.65+rr.random()*.35
        g.rect('x',.05,u,z,w,h,rr.choice(['w','w','k','t2'])); u+=w
    g.box(0,.4,z-.1,.45,5.5,.1,xf='k')
for i,(c,u,w,s) in enumerate([('ñ',7.9,3.2,1.7),('é',9.6,1.7,1.5),('ã',7.7,1.2,1.3),('?',9.4,3.6,1.3)]): g.text('x',0,u,w,s,c)
def cube(x,y,z,a,t):
    g.box(x,y,z,a,a,a,xf='w',yf='k' if t in'eo' else 'w'); g.text('y',y+a,x+a*.2,z+a*.2,a*.95,t,'tp' if t in'eo' else 'tx')
cube(2.6,6.4,0,1.3,'M');cube(4.2,6.6,0,1.3,'o');cube(3.4,6.5,1.3,1.3,'t')
g.person(1.5,3,k=1); g.person(5.9,7.6,k=0,flip=-1)
# armchair reader / table
g.box(4,2.2,0,2,2,.12,xf='k',yf='k'); g.box(4.6,2.8,.12,.8,.8,.7);g.box(4.1,2.3,.8,1.8,1.8,.12,xf='k',yf='k')
g.poly([(4.5,2.7,.93),(5,2.6,.93),(5.1,3.3,.93),(4.6,3.4,.93)],'w');g.poly([(5,2.6,.93),(5.5,2.7,.93),(5.6,3.4,.93),(5.1,3.3,.93)],'t')
g.person(6.7,3.5,k=3,flip=-1)
g.plant(1.1,8.9,r=1)
g.rail((0,10,0),(8,10,0),n=12); g.rail((8,0,0),(8,3.3,0),n=5); g.rail((8,6.8,0),(8,10,0),n=5)
rooms['lang']=g
# ---------- HALL 12x12
g=G(); g.slab(12,12,.6)
for i in range(12):
    for j in range(12):
        if (i+j)%2==0 and 3<=i<=8 and 3<=j<=8: g.poly([(i,j),(i+1,j),(i+1,j+1),(i,j+1)],'t')
g.plant(1.2,1.2,r=1.5,n=11)
# model of the museum on a plinth
g.box(5,5,0,2.2,2.2,1.1,xf='t2'); 
g.box(5.3,5.3,1.1,.7,.7,.9,xf='k');g.box(6.2,5.3,1.1,.7,.7,.4,xf='k');g.box(5.3,6.2,1.1,.7,.7,.5,xf='k');g.box(6.25,6.25,1.1,.6,.6,.7,xf='k')
g.person(4.3,6.6,k=2); g.person(6.7,8.1,k=3); g.person(8.3,5.4,k=1,flip=-1); g.person(8.9,5.9,k=0,flip=-1,h=.65)
# desk
g.person(9.4,8.7,k=0,flip=-1)
g.box(7.9,9.3,0,3.2,1,1.15,yf='k'); g.text('y',10.3,8.35,.32,.8,'Accueil','tp')
g.bench(1.4,8.6,.9,2.6)
g.person(2.9,10.6,k=1)
g.rail((12,0,0),(12,12,0),n=18); g.rail((0,12,0),(4.4,12,0),n=6); g.rail((7.6,12,0),(12,12,0),n=6)
g.stair((4.4,12,0),'y',2.8,2.2,3.2,7)
rooms['hall']=g
# ---------- CALCUL 8x7 h5
g=G(); g.slab(8,7); g.wall('x',7,5); g.wall('y',8,5)
g.rect('y',0,.6,.9,6.8,3.5,'k')
for i in range(9): g.path('y',0,.9+i*.75,1.1,1,'M0,0L0,3.1','lw')
for j in range(6): g.path('y',0,.9,1.1+j*.62,1,'M0,0L6,0','lw')
rr=random.Random(5)
for i in range(8):
    for j in range(5): g.text('y',0,.98+i*.75+.14,1.22+j*.62,.42,('q' if i==4-j+2 else rr.choice('01')),'tp')
g.path('x',0,1,.9,1,'M2.5,0L0,0L2.5,3.2L5,0L2.5,0M2.5,3.2L2.5,0M1.25,1.6L3.75,1.6M1.25,1.6L2.5,0L3.75,1.6','l2')
for a,b in((2.5,3.2),(1.25,1.6),(3.75,1.6),(0,0),(2.5,0),(5,0)): g.circ((0,1+a,.9+b),.17,'k' if b else 'w')
g.box(.8,3.4,0,6.4,1,.7,yf='t2')
for i in range(8): g.poly([(.8+i*.8,3.4,.7),(1.6+i*.8,3.4,.7),(1.6+i*.8,4.4,.7),(.8+i*.8,4.4,.7)],'k' if i in(2,5,6) else 'w')
g.anime(8,0,(.8,0,0)); g.box(3.9,3.2,1.3,1,1.4,.9,xf='k'); g.poly([(4.2,3.9,1.3),(4.6,3.9,1.3),(4.4,3.9,.75)],'k'); g.fin()
g.person(2.2,5.6,k=1); g.person(6.4,5.7,k=0,flip=-1)
rooms['calc']=g
# ---------- ATELIER 7x8 h5
g=G(); g.slab(7,8); g.wall('x',8,5); g.wall('y',7,5)
for i in range(8):
    for j in range(6):
        v=math.sin(i*.8+1)+math.cos(j*1.1+i*.35)
        g.rect('y',0,.7+i*.62,.9+j*.6,.62,.6,'k' if v>.7 else 't2' if v>-.2 else 'w')
g.frame('x',0,.8,1,2.9,3.1,'mont')
for i in range(5): g.path('x',0,4.4,1.2+i*.7,1,'M0,0'+''.join(f'C{j*.5+.2:.2f},{.3-.05*i:.2f} {j*.5+.3:.2f},{-.3+.05*i:.2f} {j*.5+.5:.2f},0' for j in range(6)),'l2')
def easel(x,y,kind):
    g.line((x,y,0),(x+.5,y,2.9),c='l2');g.line((x+1.4,y,0),(x+.9,y,2.9),c='l2');g.line((x+.7,y-.9,0),(x+.7,y,2.6),c='l2')
    g.frame('y',y+.02,x-.2,.9,1.8,1.6,kind)
easel(1.6,3.2,'bandes'); g.person(2.6,4.6,k=3)
easel(4.6,4.4,'sel'); g.person(5.9,5.7,k=2,flip=-1)
g.box(1,6,0,1.8,1.1,.9,yf='t2'); 
for i in range(3): g.box(1.25+i*.5,6.3,.9,.22,.22,.45,xf='k')
rooms['atel']=g
# ---------- MACHINES 7x7
g=G(); g.slab(7,7); g.wall('x',7,4.6); g.wall('y',7,4.6)
for i in range(4): g.path('y',0,.4,3.2+i*.3,1,'M0,0'+''.join(f'L{j*.8+.0:.1f},.2L{j*.8+.4:.1f},.2L{j*.8+.4:.1f},0L{j*.8+.8:.1f},0' for j in range(8)) ,'l')
def crt(x,y,z,c='k'):
    g.box(x,y,z,1.3,1.2,1.1); g.rect('y',y+1.2,x+.15,z+.22,1,.72,c); g.path('y',y+1.2,x+.3,z+.7,1,'M0,0L.5,0M0,-.18L.35,-.18M0,-.36L.6,-.36','lw')
    g.box(x+.05,y+1.35,z,1.2,.5,.1)
g.box(.5,.6,0,5.6,2,.9,yf='t2'); crt(.8,.7,.9);crt(2.6,.7,.9);crt(4.4,.7,.9)
g.person(3.3,3.4,k=1)
def arcade(x,y):
    g.box(x,y,0,1.3,1.2,1.1,xf='k');g.box(x,y,1.1,1.3,.6,1.5,xf='k');g.rect('y',y+.6,x+.15,1.35,1,.85,'k')
    g.anime(6,round(x,1)); g.path('y',y+.6,x+.35,1.5,1,'M0,0L0,.15L.15,.15L.15,.3L.45,.3L.45,.15L.6,.15L.6,0Z','p'); g.fin(); g.circ((x+.4,y+.9,1.15),.09,'k');g.circ((x+.9,y+.9,1.15),.06,'w')
arcade(.6,4.4);arcade(2.3,4.4); g.person(3,6.2,k=0)
g.box(4.9,4.8,0,1.2,1.2,.5,yf='t2');g.ell((5.5,5.4,.52),.45,'k');g.ell((5.5,5.4,.53),.13,'w')
rooms['mach']=g
# ---------- RESERVES 7x7
g=G(); g.slab(7,7); g.wall('x',7,4.6); g.wall('y',7,4.6)
g.rect('y',0,2.4,0,2,3.2,'k')
def crate(x,y,z,a,h=None):
    h=h or a; g.box(x,y,z,a,a,h); g.path('y',y+a,x,z,1,f'M0,0L{a},{h}M{a},0L0,{h}','l'); g.path('x',x+a,y,z,1,f'M0,0L{a},{h}','l')
crate(.4,.4,0,1.5);crate(.5,.5,1.5,1.1);crate(5.2,.4,0,1.4);crate(.5,2.6,0,1.3)
g.poly([(0.05,4.4,0),(0.05,6.5,0),(.6,6.5,2.6),(.6,4.4,2.6)],'w');g.poly([(.35,4.2,0),(.35,6,0),(.85,6,2.1),(.85,4.2,2.1)],'k')
g.poly([(4.2,3.2,0),(5.6,3.2,0),(5.6,3.2,1.8),(4.9,3.2,2.5),(4.2,3.2,1.8)],'w');g.poly([(5.6,3.2,0),(5.6,4.2,0),(5.6,4.2,1.8),(5.6,3.2,1.8)],'t2')
g.path('y',3.2,4.4,.5,1,'M0,0L.4,.4L.7,.2L1,.9M0,.9L.5,1.2','l')
crate(3,4.9,0,1.2);crate(4.3,5,0,.9); g.person(2.2,5.7,k=2)
rooms['res']=g

# placement: screen position of local origin (units), rotation, stairs separate
place={'expo':(0,-16,0),'bio':(13,-3,0),'lang':(-11.7,-3.25,0),'hall':(.63,7.9,0),
 'calc':(-13.5,-14.5,120),'atel':(14.4,-13.6,-120),'mach':(-14.0,13.1,120),'res':(15.2,13.4,-120)}
href={'expo':'Exposition.dc.html','bio':'Hublot.dc.html','atel':'Oeuvre.dc.html'}
names={'expo':'Amérique du Sud','bio':'Bioacoustique','lang':'Langage','hall':'Accueil','calc':'Calcul','atel':'Atelier','mach':'Machines anciennes','res':'Réserves'}
def st(x,y,d,L,D,w,n,rot=0):
    q=G(); 
    if d=='x': q.stair((0,-w/2,0),'x',L,D,w,n)
    else: q.stair((-w/2,0,0),'y',L,D,w,n)
    return f'<g transform="translate({f(x*S)} {f(y*S)}) rotate({rot})">'+''.join(q.o)+'</g>'
stairs={
 'a':st(5.2,-8,'x',5,4.5,2.6,12),'b':st(-3.9,-8.25,'y',5,4.5,2.6,12),
 'c':st(10.4,3.5,'y',5,5,2.8,12),'d':st(-9.1,3.25,'x',5,5,2.8,12)}

br=G(); br.stair((0,-1.1,0),'x',7.3,5.5,2.2,17)
for t in(.3,.62):
    br.person(7.3*t,.1,-5.5*t,k=0 if t<.5 else 3)
stairs['br']=f'<g transform="translate({f(6.6*S)} {f(1.6*S)}) rotate(120)">'+''.join(br.o)+'</g>'
dl=G()
for u,w in((1.6,1.0),(3.6,.78)):
    x,y=P(u*2.1,0,w*2.1); dl.o.append(f'<path class="l" d="M{f(x)} {f(y)}V-260"/>')
dl.path('y',0,0,0,2.1,D,'k'); dl.path('y',0,0,0,2.1,'M.95,.62C1.8,.84 3,.72 4.1,.62','lw')
for i in range(9): dl.path('y',0,0,0,2.1,f'M{1.45+i*.17:.2f},{.74+.0*i:.2f}C{1.4+i*.17:.2f},.6 {1.45+i*.17:.2f},.5 {1.56+i*.17:.2f},.46','lw')
dl.circ((.98*2.1,0,.7*2.1),.07,'p')
stairs['dl']=f'<g transform="translate({f(-4.1*S)} {f(-3.7*S)})">'+''.join(dl.o)+'</g>'

def room(k,i):
    x,y,r=place[k]
    return f'<a class="rm" href="{href.get(k,"#salles")}" aria-label="Entrer : {names[k]}"><g class="up" style="animation-delay: {i*.13:.2f}s"><g transform="translate({f(x*S)} {f(y*S)}) rotate({r})">'+''.join(rooms[k].o)+'</g></g></a>'
order=['calc','atel','mach','res','hall','c','d','lang','bio','br','a','b','dl','expo']
body=''.join(room(k,i) if k in rooms else f'<g class="up" style="animation-delay: {i*.13:.2f}s">{stairs[k]}</g>' for i,k in enumerate(order))
lab={'expo':(-10.9,-9.6),'bio':(17.6,5.2),'lang':(-20.4,4.8),'hall':(5,18.3),'calc':(-21.6,-9.7),'atel':(18.4,-8.4),'mach':(-20.6,18.3),'res':(17.6,18.9)}
for k,(x,y) in lab.items():
    n=names[k]; w=len(n)*9.6+26; X,Y=x*S,y*S
    body+=f'<g class="lb"><rect x="{f(X)}" y="{f(Y)}" width="{f(w)}" height="36"/><text x="{f(X+w/2)}" y="{f(Y+25)}" text-anchor="middle" font-size="23">{n}</text></g>'
open('body.svg','w').write(body)
CSS='''.iso path,.iso circle,.iso ellipse{stroke:currentColor;stroke-width:1;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.iso .w{fill:#FBFAF6}.iso .t{fill:color-mix(in srgb,currentColor 9%,#FBFAF6)}.iso .t2{fill:color-mix(in srgb,currentColor 24%,#FBFAF6)}.iso .k{fill:currentColor}
.iso .l,.iso .l2,.iso .l3,.iso .lw{fill:none}.iso .l2{stroke-width:1.6}.iso .l3{stroke-width:2.4}.iso .lw{stroke:#FBFAF6;stroke-width:.8}
.iso .p{fill:#FBFAF6;stroke:none}.iso .gl{fill:#FBFAF6;fill-opacity:.25}.iso .sh{fill:currentColor;fill-opacity:.16;stroke:none}.iso .fr{stroke-width:1.8}
.iso text{fill:currentColor;font-family:'Instrument Serif',serif}.iso .tp{fill:#FBFAF6}
.iso .lb{pointer-events:none}.iso .lb rect{fill:#FBFAF6;stroke:#161616}.iso .lb text{fill:#161616}'''
open('css.txt','w').write(CSS)
VB='-660 -650 1320 1290'
open('t.html','w').write(f'<body style="margin:0;background:#F3F1EC;color:#B8361C"><style>{CSS}</style><svg class="iso" viewBox="{VB}" width="1360">{body}</svg>')
print(len(body))
