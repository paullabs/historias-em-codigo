# emus: marcha militar de fanfarra pequena, 120 BPM (15 quadros por batida)
from sons import *
PANCADAS=((156,5,.4),(406,4,.4),(617,8,.6),(1112,3,.3)); CAM=-10
TIROS=list(range(505,566,6))
def bando(X,q0,q1,g,pas=3.3,sem=0):
    r=np.random.default_rng(sem); q=q0
    while q<q1: X(passo(int(q*7)%50,r.uniform(110,170)),q,g+r.uniform(-4,1),r.uniform(-.6,.6),-20); q+=pas*r.uniform(.7,1.3)
def efeitos(X):
    X.amb(norm(vento(6.5,1)),0,192,-27); X.amb(norm(vento(4.6,2)),183,318,-25); X.amb(cigarra(4.6,3),183,318,-37); X.amb(norm(vento(5.,4)),486,640,-28); X.amb(cigarra(6.,5),309,486,-39); X.amb(norm(vento(4.3,6,(180,520))),947,1072,-21); X.amb(cigarra(4.6,8),1063,1199,-38)
    for q in (96,108,120): X(baque(.4,60,q),q,-14,-.3+(q-96)/40)
    X(grasnido(.4,115,1),148,-8,.2); X(pop(420,980),150,-12,.2); X(grasnido(.35,130,2),168,-11,-.3); bando(X,190,262,-17,2.6,1); X(capim(1.9,3),205,-15,.2); X(grasnido(.4,112,5),240,-13,-.4)
    for i in range(7): X(madeira(620+40*(i%3),.10,i),268+i*4.5,-16,.1)
    X(pop(500,1300),258,-13,.35); X(estalo(300,1000),326,-18)
    for q,p in ((369,-.45),(380,.45)): X(baque(.5,50,q),q,-7,p); X(tinido(1700,.5,q),q,-19,p)
    for i in range(12): X(madeira(240+25*(i%4),.3,i),404+i*2,-12+(i%3),-.6+.11*i)
    X(baque(.7,45,9),426,-6); X(brilho_(('G5','C6','E6')),466,-17,.2); X(aplauso(1.1,4,30),470,-24)
    for i,k in enumerate(TIROS): X(tiro(i),k,-7,-.05); X(tinido(3300+200*(i%4),.35,i),k+7,-25,.4); X(baque(.4,60,i),k+5,-18,.3*(-1)**i)
    bando(X,515,590,-15,2.2,4); X(grasnido(.35,125,9),553,-12,.4); X(grasnido(.3,140,10),566,-13,-.4)
    X(estalo(700,300,.08),606,-10); X(tinido(1500,.3,3),611,-9); X(clique(.12,700,6000,.012,3),611,-6); X(tinido(1150,.3,4),618,-10); X(vapor(1.0,5,.05,.35),613,-17); X(assobio_cai(.7,900,300),628,-22)
    X(brilho_(('E6','G6','B6','E7')),680,-14,.1); X(motor(2.0,18,1,[12,22,26,20,14]),686,-15,-.2); X(freada(.45,2),722,-22,-.1); X(baque(.5,48,4),737,-10); X(madeira(300,.3,2),742,-12)
    X(motor(6.4,30,2,[22,30,38,34,40,36,42,34]),764,-15,.05,-24); X(rolar(6.2,3,(60,260)),768,-19); bando(X,770,952,-14,2.4,7)
    for q in (803,862,893,924): X(roda(q),q,-14,.1); X(madeira(210,.25,q),q+2,-17)
    X(pop(500,1300),816,-14,.2); X(passa(.8,.4,300,1500,.7,3),838,-13)
    for i,k in enumerate(range(858,936,9)): X(tiro(i+20),k,-12,.25); X(np.concatenate([zunido(.3,1800,3800,i)]),k+3,-20,.6)
    for i,q in enumerate(range(958,1058,14)): X(passo(i,130),q,-19,(-1)**i*.2)
    X(grasnido(.45,104,11),1012,-14,-.4); X(grasnido(.4,110,12),1046,-15,.4)
    X(madeira(260,.3,6),1066,-14); X(baque(.5,55,7),1111,-9,-.25); X(viva(1.6,3),1113,-17); X(aplauso(1.9,2),1114,-20); X(grasnido(.35,128,13),1118,-9,-.25); X(baque(.6,46,8),1151,-9,.25); X(assobio_cai(.6,760,300),1154,-20,.2); X(grasnido(.35,135,14),1157,-10,-.25)
def musica(Mu):
    m=Mu(15,6); t=m.toca
    def marcha(b0,nb,CH,g=0.,tu=True):
        for i in range(nb):
            c=CH[(i//4)%len(CH)]; r=mid(c.split()[0])
            if tu: t('sopro',fagote,b0+i,r-12+(7 if i%2 else 0) if r>47 else r+(7 if i%2 else 0),.5,1.,g=-10+g,rev=-18); t('baixo',baixo,b0+i,r-12+(7 if i%2 else 0) if r>47 else r+(7 if i%2 else 0),.6,.9,g=-13+g,rev=-26)
            m.ac('dedo',pizz,b0+i+.5,c.split()[1:],.3,.8,g=-17+g,pan=.2); t('perc',bumbo,b0+i,None,None,.9 if i%2==0 else .55,g=-14+g,rev=-24)
            for k,v in ((0,.8),(.5,.5),(.75,.42),(1.,0)) if i%4!=3 else ((0,.8),(.25,.5),(.5,.6),(.75,.7)): v and t('perc',caixa_,b0+i+k,None,None,v,g=-18+g,pan=.12,rev=-18,sem=int(i*4+k*4)%5)
    C_,F_,G_,Am='C3 E4 G4 C5','F2 F4 A4 C5','G2 F4 G4 B4','A2 E4 A4 C5'
    marcha(0,9,[C_,G_,C_]); L='G4:.5! G4:.25 G4:.25 C5:1! E5:.5 C5:.5 G5:1! F5:.5 D5:.5 B4:.5 D5:.5 G4:1 G4:.5 B4:.5 C5:1!'; m.mel('sopro',assobio,0,L,oit=1,g=-20,pan=.15,rev=-10,de=-1); m.mel('sopro',metal_,0,L,g=-18,pan=-.25,rev=-12)
    for i,(x,d) in enumerate((('E4',.5),('D#4',.5),('D4',.5),('C#4',1.2))): t('sopro',metal_,m.b(158)+i*.5,x,d,.9,g=-14,pan=.2,rev=-10)
    b=m.bi(189)
    for i in range(16): t('cordas',arco,b+i*.5,['A2','A2','C3','A2','D3','A2','D#3','E3'][i%8],.3,.7+.02*i,g=-12,pan=-.2,corte=1500,at=.012,so=.05); (i%4==0) and t('perc',timpano,b+i*.5,'A1',1.2,.8,g=-12)
    m.mel('sopro',fagote,b,'A3:1 C4:.5 D#4:.5 E4:1.5 D#4:.5 D4:.5 C4:.5 B3:1 G#3:1 B3:.5 E3:.5',g=-12); 
    b=m.bi(312); marcha(b,11,[C_,F_,G_]); m.mel('sopro',metal_,b,'C5:.75! C5:.25 E5:.5 G5:1! E5:.5 C5:1 A4:.5 C5:.5 F5:1! E5:.5 D5:.5 C5:1 B4:.5! B4:.25 B4:.25 D5:.5 G5:1.5!',g=-14,pan=.2,rev=-11); m.prato(404,1.8,.04,-18)
    b=m.bi(446); m.ac('sopro',metal_,b,'C4 E4 G4 C5',.4,1.,g=-15); m.mel('cel',celesta,b+.5,'G5:.5 E5:.5 G5:.5 C6:1',g=-15,pan=.2); 
    b=m.bi(488)
    for i in range(17): t('cordas',arco,b+i*.5,['A2','C3','A2','D#3','A2','E3','D#3','C3'][i%8],.27,.8+.02*i,g=-11,pan=-.2,corte=2200,at=.01,so=.05); t('perc',caixa_,b+i*.5,None,None,.5+.02*i,g=-17,sem=i%5); (i%4==0) and t('perc',timpano,b+i*.5,'A1',1.,1.,g=-11)
    m.mel('sopro',metal_,b,'A3+E4:1! -:.5 A3+D#4:.5! -:1 C4+E4:.5 D4+F4:.5 D#4+F#4:1! -:.5 E4+G#4:1.5!',g=-14,rev=-11); m.mudo.append((612,640)); m.mel('sopro',fagote,m.b(626),'E3:.4 D#3:.4 D3:.8',g=-11)
    b=m.bi(648); m.mel('dedo',pizz,b,'C4:.5 E4:.5 G4:.5 E4:.5 C#4:.5 E4:.5 A4:.5 E4:.5 D4:.5 F4:.5 A4:.5 F4:.5 G4:.5 B4:.5 D5:.5 F5:.5',g=-9,pan=.15); 
    for i in range(8): t('perc',ganza,b+i+.5,None,None,1.,g=-21,sem=i%4); t('baixo',baixo,b+i,['C3','C3','A2','A2','D3','D3','G2','G2'][i],.6,.9,g=-11)
    m.rufo(708,762,-17); 
    b=m.bi(768); W=[C_,F_,G_,Am]; k=0   # galope
    for i in range(12):
        c=[C_,C_,F_,G_,C_,C_,Am,Am,F_,F_,G_,G_][i]; r=mid(c.split()[0]); t('baixo',baixo,b+i,r if r<48 else r-12,.5,1.1,g=-9); m.ac('dedo',banjo,b+i+.5,c.split()[1:],.3,.9,g=-14,pan=-.25)
        for j in range(4): t('perc',vassoura,b+i+j*.25,None,None,(1.,.4,.7,.6)[j],g=-14,pan=.2,sem=j); 
        t('perc',caixa_,b+i+.5,None,None,.9,g=-16,sem=i%5); t('perc',bumbo,b+i,None,None,.9,g=-12)
    m.mel('sopro',assobio,b,'G5:.25! G5:.25 G5:.5 C6:.5! B5:.25 A5:.25 G5:.5 E5:.5 A5:.25 A5:.25 A5:.5 B5:.5! A5:.25 B5:.25 C6:.5! G5:.25 E5:.25 G5:.5 E5:.5 A5:.5 C6:.5 A5:.5 E5:.5 F5:.25 A5:.25 C6:.5 A5:.5 F5:.5 G5:.25 A5:.25 B5:.25 C6:.25 D6:1!',g=-18,pan=.15,rev=-12); m.mel('dedo',banjo,b,'C5:.25 E5:.25 G5:.25 E5:.25 '*4+'A4:.25 C5:.25 E5:.25 C5:.25 '*4+'F4:.25 A4:.25 C5:.25 A4:.25 '*2+'G4:.25 B4:.25 D5:.25 F5:.25 '*2,g=-15,pan=-.35)
    b=m.b(951); m.mel('sopro',metal_,b,'G4:.75 G4:.25 C5:2! G4:.75 C5:.25 E5:2 C5:.5 E5:.5 G5:1',g=-15,rev=-6); m.ac('cordas',arco,b,'C3 G3 E4',4,.8,g=-15,rev=-7,corte=1500,at=.5,so=.7); m.ac('cordas',arco,b+4,'A2 E3 C4',4,.8,g=-15,rev=-7,corte=1500,at=.4,so=.8)
    b=m.b(1067); m.rufo(1067,1110,-17); m.mel('dedo',pizz,b,'G3:.5 G3:.5 A3:.5 B3:.5 C4:.5',g=-10)
    b=m.b(1111); m.ac('sopro',metal_,b,'C4 E4 G4 C5 E5',.5,1.2,g=-14); m.prato(1111,1.6,.01,-15); marcha(b,5,[C_,G_],1); m.mel('sopro',metal_,b+.5,'G4:.25 G4:.25 C5:.5! E5:.5 G5:.67! -:.01',g=-13,pan=.2); m.mel('sopro',assobio,b+3,'G5:.5 A5:.25 B5:.25 C6:.5 G5:.5',oit=0,g=-18)
    b=m.b(1171); m.ac('sopro',metal_,b,'C3 G3 C4 E4 G4 C5',.3,1.,g=-13); m.ac('sopro',metal_,b+.75,'C3 G3 C4 E4 G4 C5',1.1,1.2,g=-12,rev=-9); t('perc',timpano,b+.75,'C3',1.5,1.2,g=-7); t('perc',bumbo,b+.75,None,None,1.2,g=-7); m.prato(1182,.6,.01,-15)
    return m
