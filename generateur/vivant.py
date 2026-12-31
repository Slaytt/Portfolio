# Le musée du site : l'arrangement de v15, plus les visiteurs qui marchent et le jardin.
# Lancer `python3 vivant.py` dans ce dossier : écrit ../public/musee50.json et affiche
# les valeurs à reporter dans components/musee/plan.ts (pièces, CENTRE, TAILLE).
src15=open('v15.py').read()
src15=src15.replace("t.plant(6.6,3,7,r=1);","")   # elle dépassait dans la salle du dessus : on la pose dedans
exec(src15[:src15.rindex("exec(CC[1][CC[1].index")])

# --- visiteurs : va = aller-retour, en unités du musée
W['expo'].person(4.5,4.2,.5,k=0,va=(11,0,0)); W['expo'].person(10.5,7.6,.5,k=3,va=(-7.5,0,0))
W['atel'].person(2.6,11.3,.5,k=2,va=(15,0,0))
W['hall'].person(13.2,2.5,.5,k=0,va=(0,12,0)); W['hall'].person(5.6,8,.5,k=3,va=(0,10.5,0))
W['mach'].person(6.6,3.6,.5,k=2,va=(0,7,0))
W['lang'].person(3.4,5.6,.5,k=2,va=(3.6,0,0))
W['bio'].person(2,11,.5,k=0,va=(7,0,0))
W['mach'].plant(10.6,7,.5); W['m1'].person(4,9.6,7,k=2,va=(0,6.6,0)); W['m5'].person(13.6,6.6,7,k=0,va=(4.6,0,0))

# --- le jardin : le sol sous le musée, une mare, des arbres
J=(-6,-4,0); LA,LB=28,30   # coin et taille du terrain
def tache(g,x,y,rx,ry,c,z=.02,n=28,f=lambda a:1):
    g.poly([(x+rx*f(a)*math.cos(a),y+ry*f(a)*math.sin(a),z) for a in(i*2*math.pi/n for i in range(n))],c)
def cypres(g,x,y,h=5):
    g.anime(1,round((x*1.3+y)%6.28,2))
    g.bill((x,y,0),[(-.08,0),(.08,0),(.08,.6),(-.08,.6)],'k')
    c=[(.62*math.sin(math.pi*t**.75),.45+(h-.45)*t) for t in(i/12 for i in range(13))]
    g.bill((x,y,0),c+[(-a,b) for a,b in c[-2:0:-1]],'k')
    for d in(-.22,.05,.28): g.bill((x,y,0),[(d,1+abs(d)*2),(d*.8,h*.5),(d*.3,h*.74)],'lw',False)
    g.fin()
def arbre(g,x,y,r=1.3,h=3.4):
    g.anime(1,round((x+y*1.9)%6.28,2))
    g.bill((x,y,0),[(-.1,0),(.1,0),(.07,h-r*.6),(-.07,h-r*.6)],'k')
    g.bill((x,y,0),[(r*(.92+.13*abs(math.sin(4.5*a)))*math.cos(a),h+r*(.92+.13*abs(math.sin(4.5*a)))*.92*math.sin(a)) for a in(i*2*math.pi/72 for i in range(72))],'w')
    for u,w in((-.4,.25),(.3,.45),(.05,-.2),(.5,-.15),(-.55,-.3)): g.bill((x,y,0),[(u*r-.16,h+w*r),(u*r,h+w*r+.12),(u*r+.16,h+w*r)],'l',False)
    g.fin()
def buisson(g,x,y,r=.7):
    g.anime(1,round((x*2+y)%6.28,2)); g.bill((x,y,0),[(-r,0)]+[(r*(.9+.16*abs(math.sin(2.5*a)))*math.cos(math.pi-a),r*1.1*(.9+.16*abs(math.sin(2.5*a)))*math.sin(a)) for a in(i*math.pi/30 for i in range(1,30))]+[(r,0)],'w'); g.fin()
FC['lan']=11   # lanterne : blanche le jour, allumée la nuit
def lampadaire(g,x,y,h=3.1,z=0):
    g.bill((x,y,z),[(-.07,0),(.07,0),(.07,h),(-.07,h)],'k'); g.bill((x,y,z),[(-.24,0),(.24,0),(.12,.2),(-.12,.2)],'k')
    g.bill((x,y,z),[(.36*math.cos(a),h+.3+.36*math.sin(a)) for a in(i*math.pi/12 for i in range(24))],'lan')
g=n(); g.mbox(0,0,-1.1,LA,LB,1.1,'t2')
# allées : autour du hall, puis vers les bords
for a in([(22,3),(23.6,3),(23.6,25.6),(5,25.6),(5,24),(22,24)],[(12.6,25.6),(15.2,25.6),(15.2,30),(12.6,30)],[(23.6,17.2),(28,17.2),(28,19.4),(23.6,19.4)]): g.poly([(x,y,.01) for x,y in a],'w')
# la mare, son bord, ses ronds dans l'eau, un voilier
rive=lambda a:1+.08*math.sin(2*a+.6)+.05*math.cos(3*a)
tache(g,25.8,9.4,1.95,6.1,'w',.02,f=rive); tache(g,25.8,9.4,1.65,5.7,'k',.03,f=rive)
for i,(x,y,r) in enumerate([(25.6,5.2,.6),(26.2,12.8,.9)]):
    g.anime(9,i*.37,(x,y,0)); g.poly([(x+r*math.cos(t*math.pi/10),y+r*1.3*math.sin(t*math.pi/10),.05) for t in range(20)],'lw'); g.fin()
g.anime(2,.3,(0,3.4,0))   # le voilier reste à l'écart de la cascade
for q,c in(([(-.6,.28),(.6,.28),(.4,0),(-.4,0)],'w'),([(.02,.34),(.02,1.7),(.62,.44)],'w'),([(-.06,.4),(-.06,1.45),(-.5,.46)],'t2')): g.bill((25.5,10.4,.05),q,c)
g.fin()
for x,y,h in((2,18.4,4.6),(1.6,22,5.4),(2.2,26,4.8),(26.6,1.6,5),(24.4,1.2,4.2)): cypres(g,x,y,h)
for x,y,r,h in((25.9,22.6,1.35,3.3),(3.6,28.2,1.1,2.6),(26,27.6,1.1,2.7)): arbre(g,x,y,r,h)
for x,y,r in((6.6,27.4,.7),(8,27.9,.5),(10.4,27.2,.6),(17,27.4,.7),(18.4,28,.5),(21.4,27.2,.65),(24.9,16.2,.5),(26.8,16.1,.6),(24.9,20.6,.5),(1.2,14.8,.6)): buisson(g,x,y,r)
rj=random.Random(9)
for _ in range(46):   # brins d'herbe, hors des allées et de la mare
    x,y=rj.uniform(.6,27.4),rj.uniform(.6,29.4)
    if (y>26 and not 12<x<15.8) or (x<4.6 and y>13) or (x>24 and y>20):
        for d in(-.12,0,.12): g.line((x,y,.02),(x+d,y-d,.34),c='l')
for x,y in((4.4,20.6),(11.9,26.2),(20.4,26.1),(24.3,19.9),(24.2,2.6),(23.9,9.2)): lampadaire(g,x,y)
g.bench(18.2,26.4,2.4,.8)
g.person(8,24.8,k=2,va=(12.5,0,0)); g.person(22.8,6,k=0,va=(0,14,0)); g.person(14,28.6,k=3,va=(0,-3.4,0)); g.person(24.4,14.9,k=1); g.person(18.9,25.9,k=0,flip=-1)
W['jardin']=g
lampadaire(W['m1'],7.2,14.4,2.3,7)   # sur la terrasse, à côté du bassin de la cascade
lampadaire(W['m5'],18.6,4.5,2.3,7)   # sur la petite terrasse du haut

# --- la cascade : d'un bassin sur la terrasse de m1 (même repère que m1, terrasse à z=7) jusqu'à la mare
g=n(); y0,y1,CX,BAS=11.15,12.85,8.55,-6.93
g.box(4.9,10.8,7,3.1,2.4,.34); g.poly([(5.15,11.05,7.36),(8,11.05,7.36),(8,12.95,7.36),(5.15,12.95,7.36)],'k')
profil=[(7.5,7.4),(8.02,7.4),(8.3,7.24),(8.47,6.9),(CX,6.2),(CX,BAS)]   # la nappe d'eau, vue de côté : (x, z)
for (a,b),(c,d) in zip(profil,profil[1:]): g.poly([(a,y0,b),(a,y1,b),(c,y1,d),(c,y0,d)],'p')
for y in(y0,y1): g.line(*[(a,y,b) for a,b in profil],c='l')
rc=random.Random(3)
for i in range(22):   # les filets d'eau : v = (hauteur de chute, chutes par seconde)
    y=y0+.14+(i%8)*.203; L=rc.uniform(.5,1.6)
    g.anime(10,round(rc.random(),3),(13.4,round(rc.uniform(.42,.5),3),0)); g.line((CX+.03,y,6.9),(CX+.03,y,6.9-L),c='l2' if i%3==0 else 'l'); g.fin()
for i in range(3): # ronds dans la mare
    g.anime(9,round(i/3,3),(CX,12,0)); g.poly([(CX+1*math.cos(t*math.pi/12),12+1.75*math.sin(t*math.pi/12),BAS+.02) for t in range(24)],'lw'); g.fin()
for i in range(6): # l'écume
    r=(.34,.46,.4,.48,.38,.32)[i]; g.anime(11,i*1.7)
    g.bill((CX+.1+.12*(i%2),y0-.05+i*.36,BAS+.02),[(r*(.9+.16*abs(math.sin(2.5*a)))*math.cos(a),r*(.9+.16*abs(math.sin(2.5*a)))*math.sin(a)) for a in(j*math.pi/20 for j in range(21))],'w'); g.fin()
W['cascade']=g

# --- écriture : on garde deux décimales
R=lambda a:[int(round(v)) if abs(v-round(v))<1e-6 else round(float(v),2) for v in a]
R3=lambda a:[int(round(v)) if abs(v-round(v))<1e-6 else round(float(v),4) for v in a]
json.dump({k:{'v':R(g.V),'i':g.I,'l':R(g.L),'a':[R3(a) for a in g.A]} for k,g in W.items()},open('../public/musee50.json','w'),separators=(',',':'))
for nom,L in(('sans jardin',PL),('avec jardin',[{'m':'jardin','p':list(J)}]+PL)):
    pts=[(g.V[i]+p['p'][0],g.V[i+1]+p['p'][1],g.V[i+2]+p['p'][2]) for p in L for g in[W[p['m']]] for i in range(0,len(g.V),8)]
    C=[(min(q[i] for q in pts)+max(q[i] for q in pts))/2 for i in range(3)]
    sx=[(q[0]-q[1])*K for q in pts]; sy=[(q[0]+q[1])/2-q[2] for q in pts]
    print(nom,'largeur %.2f hauteur %.2f centre écran %.2f %.2f'%(max(sx)-min(sx),max(sy)-min(sy),(max(sx)+min(sx))/2,(max(sy)+min(sy))/2),'z',C)
print(os.path.getsize('../public/musee50.json'),'octets')
