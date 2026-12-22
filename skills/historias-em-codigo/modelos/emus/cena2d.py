# cena2d.py : personagens e efeitos da guerra contra os emus
from bicho import *; from ator25 import Ator2 as Ator,parede,P3; import plano; from plano import xg; import legendas
from functools import lru_cache
def uma(f): return lru_cache(None)(f)
def exclama(Q,q,P,q0,cor='#E8322E',txt='!',esc=1.,dur=26):
    t=q-q0
    if not 0<=t<dur: return
    p,z,f=proj(q,P); k=(1-.9*math.exp(-t*.45)*math.cos(t*.75))*esc*f/z*.42*min(1,(dur-t)/5)
    def fn(c): c.save(); c.translate(float(p[0]),float(p[1])); c.scale(k,k); c.rotate(6*math.sin(t*.5)*math.exp(-t*.12)); letra(c,txt,0,0,1.0,cor); c.restore()
    Q.pinta(fn)
def letra(c,s,x,y,t,cor='#FFF',borda='#1A1420',esp=.16,fonte=None,ancora=.5,alfa=1.):
    ft=skia.Font(legendas_fonte(),t); w=ft.measureText(s); b=skia.TextBlob.MakeFromString(s,ft); h=t*.36
    if esp: c.drawTextBlob(b,x-w*ancora,y+h,S(t*esp,borda,alfa))
    c.drawTextBlob(b,x-w*ancora,y+h,F(cor,alfa)); return w
@lru_cache(None)
def legendas_fonte(): import fontes; return fontes.skia_letreiro()
def clarao(Q,q,P,t,r=.55,ang=0):
    if not 0<=t<3: return
    p,z,f=proj(q,P); R_=r*f/z*(1.2-.25*t); Q.brilho(float(p[0]),float(p[1]),R_*1.6,'#FFB040',.8); Q.estrela(float(p[0]),float(p[1]),R_,'#FFE9A0',1.0,ang,5,.05)
def tracos(Q,q,A,B,t,n=1,dur=5):
    """bala tracante de A ate B"""
    if not 0<=t<dur: return
    u=t/dur; a=np.array(A)+(np.array(B)-A)*u; b=np.array(A)+(np.array(B)-A)*min(1,u+.22); p,z,_=proj(q,a); r,z2,_=proj(q,b)
    if z>.3 and z2>.3: Q.pinta(lambda c:(c.drawLine(float(p[0]),float(p[1]),float(r[0]),float(r[1]),S(9/max(z,1)+4,'#FFB040',.55)),c.drawLine(float(p[0]),float(p[1]),float(r[0]),float(r[1]),S(4/max(z,1)+2,'#FFF6D0',1))))
# ------------------------------------------------------------------- A
@uma
def _A():
    N_=['sold','sold2','sold','sold2']; T=[Ator('major',[(0,(0,.35))],{0:dict(E=(-.47,.98),D=(.30,.42),v=.0,ag=.05,inc=2),20:dict(E=(-.55,.55),D=(.34,.40),inc=3),70:dict(E=(-.80,.02),D=(.40,.46),inc=-2,cab=-4),92:dict(E=(-.50,.90),D=(.42,.95),v=.10),104:dict(r=0),118:dict(cab=5,inc=-3,r=120),140:dict(r=172,E=(-.36,.36),D=(.36,.36),ag=.10)},[(0,dict(c='bravo',g=(0,0))),(24,'grita'),(60,'foco'),(100,dict(c='foco',g=(.5,-.2))),(128,'confuso'),(150,'bico')],0,192,U=.68,sem=1,olhar=[(0,None),(112,(.12,6,1.6))])]
    for i,x in enumerate((-1.75,-1.05,1.05,1.75)):
        T.append(Ator(N_[i],[(0,(x,.95+.1*(i%2)))],{34+i*3:dict(ag=.30,E=(-.10,.36)),46+i*3:dict(ag=.10),0:dict(r=-8*np.sign(x),E=(-.12,.42),D=(.26,.34),ag=.10),114+i*3:dict(cab=-4*np.sign(x),r=(178 if i%2 else -178)),136+i*3:dict(ag=.42),156+i*3:dict(ag=.25)},[(0,'foco'),(110+i*2,'duvida'),(134+i*3,'susto'),(160+i*2,'medo')],0,192,U=.59,sem=i+3,treme=.0 if i%2 else .25,frente=fuzil,olhar=[(0,None),(110+i*3,(.12,6,1.5))]))
    e=Emu([(0,(.12,6.0)),(130,(.12,6.0)),(192,(.12,5.9))],{0:dict(cab=(0,0)),132:dict(cab=(-.05,.18)),140:dict(cab=(.12,-.16),inc=-8),150:dict(cab=(.05,.0),inc=12,bico=.0),166:dict(inc=-10,bico=1.),172:dict(bico=0),180:dict(inc=6)},[(0,dict(pu=.022)),(150,dict(pu=.040,g=(-.3,.1),sobr_=(-.02,-8)))],0,192,U=.62,dir=-1,sem=2)
    return T,e
def fuzil(c,s,q):
    a,b=s.J['E'],s.J['D']; ang=math.degrees(math.atan2(a[1]-b[1],a[0]-b[0])); c.save(); c.translate(*map(float,b)); c.rotate(ang if s.W[0][0]>=0 else ang); 
    for w,cr in ((.105,TR),(.065,'#8A4E2E')): c.drawLine(-.38,.05,.30,0,S(w,cr))
    for w,cr in ((.065,TR),(.032,'#4A4E5E')): c.drawLine(.25,-.01,.98,-.03,S(w,cr))
    c.restore()
def A(Q,q):
    T,e=_A(); e.desenha(Q,q); pinta(Q,q,T); exclama(Q,q,(.30,6,2.75),150,txt='?',cor='#FFD23E',esc=1.1,dur=40)
    if q<60: poeira(Q,q,(0,2.4,0),1.2,-20,5,vida=70,alfa=.25)
# ------------------------------------------------------------------- B
@uma
def _B():
    L_=bando(15,(-13,-2,5.2,16),(5.2,-.2),183,318,3)+bando(7,(-19,-9,4.2,9),(6.6,-.1),183,318,9)
    fz=Ator('fazend',[(183,(1.25,2.7)),(318,(1.25,2.7))],{183:dict(E=(-.35,-.62),D=(.35,-.60)),232:dict(E=(-.44,-.50),D=(.44,-.55),r=-22),262:dict(E=(-.30,-.42),D=(.30,-.40),ag=.25),280:dict(r=-14,E=(-.62,.30),D=(.60,-.42),ag=.1,inc=-6),292:dict(D=(.70,-.70)),300:dict(D=(.58,-.40)),308:dict(D=(.70,-.72))},[(183,'medo'),(256,'susto'),(282,'grita'),(306,'triste')],183,318,U=.64,sem=2,treme=.3,olhar=[(183,(-3,7,1)),(256,(-.2,2.4,1.1))])
    e=Emu([(183,(-6.5,3.4)),(250,(-.3,2.5),'freio'),(318,(-.25,2.5))],{183:dict(),256:dict(cab=(.05,1.05),inc=34),262:dict(cab=(.1,1.15),bico=1,inc=40),266:dict(bico=0),272:dict(cab=(-.05,-.05),inc=-14),276:dict(bico=.7),280:dict(bico=0),284:dict(bico=.7),288:dict(bico=0),292:dict(bico=.7),296:dict(bico=0),300:dict(cab=(.12,.0),inc=4),308:dict(bico=1)},[(183,dict(pu=.024)),(258,dict(olho_='feliz')),(272,dict(pu=.036,g=(.6,-.1),sobr_=(-.03,-10)))],183,318,U=.64,sem=4)
    return L_,fz,e
def espiga(Q,q,e):
    i=q-e.q0
    if q<272: return
    P=e.W[i]+[0,0,0]; m=Mat(q,P,e.U); lag=.05*math.sin(q/30*3.1+e.sem); x,y=.78+e.cab[i][0]+lag+.44,-1.30-1.10+e.cab[i][1]
    def fn(c):
        for k in range(4): a=k*.35-.5+.1*math.sin(q*.9+k); traco(c,[(x-.05,y),(x+.22*math.cos(a),y+.10+.22*math.sin(a))],[.035,.02],'#E8B040'); c.drawPath(el(x+.26*math.cos(a),y+.10+.26*math.sin(a),.06,.035),F('#FFD873')); c.drawPath(el(x+.26*math.cos(a),y+.10+.26*math.sin(a),.06,.035),S(.014))
    sprite(Q,q,P,e.U,fn,(-1.6,1.9,-3.9,.4),sombra=0)
def B(Q,q):
    L_,fz,e=_B(); pinta(Q,q,L_); poeira(Q,q,lambda k:(-8+(k-183)*.17,7,.5),2.2,183,cont=(183,318),vida=30,alfa=.35,cor=('#D99A32','#F2C260','#FFE9A8')); pinta(Q,q,[fz,e]); espiga(Q,q,e); exclama(Q,q,(1.75,2.6,2.0),258)
    r=random.Random(5); pt=[]
    for k in range(60):   # palha voando
        t=(q*1.0+k*13)%70/70; x=r.uniform(-4,4)+t*2.4; y=r.uniform(1.5,9); z=.6+1.6*t+.2*math.sin(t*9+k); p,zz,f=proj(q,(x,y,z)); pt.append((p,f/zz*.05,k+q*.2,math.sin(math.pi*t)))
    Q.pinta(lambda c:[c.drawLine(float(p[0]-w*math.cos(a)),float(p[1]-w*math.sin(a)),float(p[0]+w*math.cos(a)),float(p[1]+w*math.sin(a)),S(w*.35,'#FFDC80',al*.9)) for p,w,a,al in pt])
# ------------------------------------------------------------------- C
@uma
def _C():
    m=Ator('major',[(309,(0,.5))],{309:dict(E=(-.47,.98),D=(.47,.98),ag=.30),326:dict(E=(-.47,.98),D=(.34,-.42),ag=-.05,inc=-4),350:dict(D=(.46,.95),cab=-4,r=-30),374:dict(r=30,cab=4),392:dict(r=0,cab=0,ag=.10),412:dict(E=(-.70,-.10),D=(.70,-.10),ag=-.04),440:dict(E=(-.42,.60),D=(.42,.60)),452:dict(E=(-.40,.42),D=(.40,.42),inc=-5,cab=-3),470:dict(D=(.62,-.62),E=(-.40,.42),inc=4,cab=5)},[(309,'orgulho'),(328,dict(c='sorri')),(350,dict(c='esperto',g=(-.6,.3))),(372,dict(c='esperto',g=(.6,.3))),(396,'uau'),(446,'orgulho'),(468,dict(c='feliz'))],309,494,U=.70,sem=1,olhar=[(309,None),(352,(-1.05,.1,.6)),(371,(1.05,.1,.6)),(394,(0,1.5,3.5)),(414,(0,2.4,1.2)),(440,None)])
    s=[Ator(n,[(309,(x,1.15))],{309:dict(E=(-.47,.98),D=(.34,-.42),ag=0),344:dict(D=(.46,.98)),360+i*11:dict(ag=.34,r=-30*np.sign(x),E=(-.5,.7),D=(.5,.7)),376+i*11:dict(ag=0),398:dict(ag=.32,E=(-.35,-.55),D=(.35,-.55),r=0),436:dict(E=(-.47,.98),D=(.47,.98),ag=0),456:dict(D=(.62,-.70),pula=0),462:dict(pula=.16),468:dict(pula=0,ag=.15),474:dict(pula=.14),480:dict(pula=0)},[(309,'foco'),(360+i*11,'susto'),(380,'uau'),(398,'medo'),(440,'sorri'),(458,'feliz')],309,494,U=.62,sem=i+4,olhar=[(309,None),(360,(np.sign(x)*1.05,.1,.6)),(398,(0,2.2,2.4)),(440,None)]) for i,(n,x) in enumerate((('sold',-1.95),('sold2',1.95)))]
    return [m]+s
def C(Q,q):
    pinta(Q,q,_C()); [poeira(Q,q,(x,.0,.02),.7,q0+9,9,vida=24,alfa=.7) for x,q0 in ((-1.05,360),(1.05,371))]; [poeira(Q,q,(x,2.0,.02),.9,406+i*3,8,vida=26,alfa=.55,seed=i) for i,x in enumerate((-2.0,-1,0,1,2.0))]
    if 402<=q<446:   # contador de balas
        t=q-402; k=1-.7*math.exp(-t*.35)*math.cos(t*.55); n=int(10000*min(1,(t+1)/16)); a=min(1,(446-q)/6); p,z,f=proj(q,(0,2.0,2.55)); Q.pinta(lambda c:(c.save(),c.translate(float(p[0]),float(p[1])),c.scale(k,k),letra(c,f'{n:,}'.replace(',','.'),0,0,190,'#FFD23E'),c.restore()),alfa=a)
    if q>452: p,z,f=proj(q,(.24,.42,1.60)); Q.estrela(float(p[0]),float(p[1]),max(0,90*math.sin(min(1,(q-452)/16)*math.pi)),'#FFFFFF',1,20)
# ------------------------------------------------------------------- D
TIROS=[q for q in range(505,566,6)]
@uma
def _D():
    r=random.Random(8); L_=[]
    for j in range(17):
        x,y=r.uniform(-3.4,3.4),r.uniform(6.6,13); a=math.atan2(y-5,x)+r.uniform(-.3,.3); v=r.uniform(5.5,8.5); q1=502+r.randint(0,8); P=lambda q,x=x,y=y,a=a,v=v,q1=q1:(x+math.cos(a)*v*max(0,(q-q1)/30-.22*(1-math.exp(-max(0,q-q1)/6.6)))*(1.0),y+math.sin(a)*v*.55*max(0,(q-q1)/30-.22*(1-math.exp(-max(0,q-q1)/6.6))),0)
        L_.append(Emu(P,{486:dict(cab=(.1,.9),inc=26,bico=0),492+j%5:dict(bico=1),496+j%5:dict(bico=0),q1-2:dict(cab=(-.12,-.16),inc=-12,ag=.4),q1+5:dict(cab=(.12,.05),inc=6,ag=0)},[(486,dict(olho_='meio')),(q1-2,dict(pu=.018,sobr_=(-.05,-10)))],486,650,U=.62*r.uniform(.92,1.06),dir=1 if j%2 else -1,sem=j+70))
    for j in range(5):   # estes dao a volta e passam pelo lado dos soldados
        T_=[(486,-3.2,12.),(524,-2.6,10.6),(546,-.4,7.2),(564,1.7,4.7),(582,4.3,3.0),(606,8.2,1.2),(650,15.,-1.)]; d_=j*4-6; l_=(.55 if j%2 else -.45)
        P=lambda q,T_=T_,d_=d_,l_=l_:(float(np.interp(q-d_,[k[0] for k in T_],[k[1] for k in T_]))+l_*.5,float(np.interp(q-d_,[k[0] for k in T_],[k[2] for k in T_]))+l_,0)
        P=(lambda g:lambda q:tuple(np.mean([g(q+i) for i in range(-7,8)],0)))(P); L_.append(Emu(P,{486:dict(cab=(.1,.1))},[(486,dict(pu=.024)),(560,dict(olho_='feliz'))],486,650,U=.66*(1-.03*j),dir=1,sem=j+90))
    m=Ator('major',[(486,(-.92,-.05)),(570,(-.92,-.05)),(592,(-.62,.02))],{486:dict(E=(-.47,.98),D=(.22,.92,.10),r=176),500:dict(D=(.18,.98,.18),fr=8),568:dict(D=(.50,-.40),E=(-.44,-.45),ag=.1,fr=-6,r=150),592:dict(E=(-.42,.60),D=(.46,.50),fr=12,r=118),612:dict(E=(-.36,-.42),D=(.36,-.42),inc=-3,ag=.12),632:dict(E=(-.46,.3),D=(.46,.3),inc=5)},[(486,'esperto'),(500,'ordem'),(540,'grita'),(566,'susto'),(594,'duvida'),(612,'bico'),(632,'furia')],486,650,U=.69,sem=1,olhar=[(486,(0,9,.6)),(588,(0,.7,1.2)),(612,(-.9,3,1.4))])
    KS={486:dict(E=(.12,.38),D=(.30,.40),r=180,ag=.22,fr=10)}
    for q in TIROS: KS[q]=dict(fr=3,ag=.26,ramp=2); KS[q+3]=dict(fr=11,ag=.22,ramp=3)
    KS.update({572:dict(fr=-4,ag=.05),594:dict(E=(-.15,.42),D=(.22,.40),fr=10),606:dict(fr=20,E=(-.1,.46),ramp=3),612:dict(fr=2,ramp=3),618:dict(fr=22,ramp=3),624:dict(fr=0,ramp=3),632:dict(E=(-.72,-.05),D=(.72,-.05),fr=-6)})
    s=Ator('sold',[(486,(.0,-.12))],KS,[(486,'foco'),(505,'furia'),(568,'susto'),(596,'foco'),(612,'medo'),(630,'triste')],486,650,U=.62,sem=5,olhar=[(486,(0,9,.5)),(580,(0,.8,1.1)),(628,(.4,3,1.6))]); s2=Ator('sold2',[(486,(1.0,-.25))],{486:dict(E=(-.3,.3),D=(.4,.3),r=184),516:dict(ag=.25),560:dict(E=(-.35,-.5),D=(.35,-.5)),606:dict(E=(-.5,.8),D=(.36,.15),r=230)},[(486,'foco'),(505,'uau'),(556,'susto'),(604,'duvida')],486,650,U=.62,sem=9,olhar=[(486,(0,9,.5)),(596,(0,.8,1.1))])
    return L_,[m,s,s2]
def D(Q,q):
    L_,T=_D(); pinta(Q,q,L_)
    for j,k in enumerate(TIROS): r=random.Random(j); B_=(r.uniform(-4,4),r.uniform(9,16),r.uniform(.1,1.4)); tracos(Q,q,(0,1.9,1.12),B_,q-k-1); poeira(Q,q,(B_[0],B_[1],0),1.1,k+5,6,vida=26,alfa=.65,seed=j)
    [poeira(Q,q,(x,8.5+i%3,0),1.6,506+i*3,7,vida=40,alfa=.5,seed=i+30) for i,x in enumerate((-3,-1,1,3,0,2,-2))]
    [poeira(Q,q,(x,y,0),.8,k,5,vida=24,alfa=.5,seed=k) for k,x,y in ((548,-.4,7.2),(555,.7,5.9),(562,1.5,4.9),(569,2.6,4.1),(577,3.9,3.3))]
    pinta(Q,q,T)
    for j,k in enumerate(TIROS): clarao(Q,q,(0,1.93,1.14),q-k,.42,j*31); poeira(Q,q,(0,1.95,1.1),.30,k,3,vida=14,alfa=.5,cor=('#9A94A8','#CFC8D4','#FFFFFF'),seed=j,vz=.5)
    if q>=608:   # fumaca e faisca da arma travada
        poeira(Q,q,lambda k:(0,.75,1.25),.36,608,cont=(608,622),vida=26,alfa=.6,cor=('#4A4456','#7E7690','#B8B0C4'),vz=2.2,seed=7,prof=False); p,z,f=proj(q,(0,.7,1.26)); Q.estrela(float(p[0]),float(p[1]),130*math.exp(-(q-609)*.35) if q>=609 else 0,'#FFE070',1,q*20,6); exclama(Q,q,(.0,.7,1.95),611,'#FFD23E','CLEC!',.55,30)
# ------------------------------------------------------------------- F
@uma
def _F():
    m=Ator('major',[(641,(0,.5))],{641:dict(E=(.12,.10),D=(.40,.90),v=.0,cab=-6),662:dict(E=(.16,.02),cab=6),676:dict(ag=.32,cab=0),682:dict(E=(-.42,.55),D=(.52,-1.02),ag=-.10,inc=-3,fr=-5),700:dict(D=(.46,-.90)),712:dict(D=(.86,.40,.12),E=(-.44,.45),r=-70,ag=.05),736:dict(ag=.26,E=(-.55,-.1),D=(.55,-.1)),750:dict(E=(-.55,-.62),D=(.60,-.66),ag=-.05,cab=-6,r=-34),762:dict(E=(-.50,-.50),cab=6)},[(641,dict(c='duvida',g=(.3,-.6))),(662,dict(c='foco',g=(-.4,-.7))),(680,'uau'),(712,dict(c='esperto')),(738,'susto'),(748,'feliz')],641,776,U=.70,sem=1,olhar=[(641,None),(700,(-6,2.6,1.2)),(724,(-.9,2.6,2.2)),(752,(-3,-5,2))])
    s=[Ator(n,[(641,(x-.6*np.sign(x)*-1,1.6)),(700,(x,1.35))],{641:dict(),700:dict(r=-60),730:dict(E=(-.35,-.6),D=(.35,-.6),ag=.3),748:dict(E=(-.47,.9),D=(.47,.9),ag=0,cab=5)},[(641,'triste'),(690,'duvida'),(728,'susto'),(750,'duvida')],641,776,U=.62,sem=i+4,olhar=[(641,None),(696,(-6,2.6,1.2)),(722,(-.9,2.6,2.0))]) for i,(n,x) in enumerate((('sold',-1.55),('sold2',1.45)))]
    return m,s
def lampada(c,x,y,k,on,q):
    c.save(); c.translate(x,y); c.scale(k,k); c.rotate(5*math.sin(q*.35)*math.exp(-(q-682)*.05)); b=cur([(-.17,.30),(-.34,.02),(-.26,-.28),(0,-.42),(.26,-.28),(.34,.02),(.17,.30)],True,.55); c.drawPath(b,F('#FFE36A',1,gl((-.3,-.4),(.3,.3),['#FFFBD0','#FFD23E','#F0A020'],None))); c.drawPath(b,S(.045)); c.drawPath(cur([(-.10,.26),(-.12,-.02),(-.04,.06),(.04,-.06),(.12,.0),(.10,.26)]),S(.028,'#C2601A')); 
    for i in range(3): g=ret(-.15+i*.015,.30+i*.085,.15-i*.015,.375+i*.085,.03); c.drawPath(g,F('#A8A4B8')); c.drawPath(g,S(.03))
    c.drawPath(el(-.13,-.18,.05,.09),F('#FFFFFF',.85)); c.restore()
def K(Q,q):
    m,s=_F()
    if 684<=q<740: poeira(Q,q,lambda k:(-11+11.4*(1-(1-min(max((k-684)/38,0),1))**3)-2.0,2.6,.1),1.4,684,cont=(684,724),vida=34,alfa=.7)
    poeira(Q,q,(-.6,2.6,.3),1.5,737,12,vida=30,alfa=.6,seed=4)
    pinta(Q,q,s+[m])
    if 680<=q<716:
        t=q-680; k=(1-math.exp(-t*.34)*math.cos(t*.62))*min(1,(716-q)/6); p,z,f=proj(q,(.0,.5,2.42)); r=f/z*.42*k; Q.brilho(float(p[0]),float(p[1]),r*2.6,'#FFD860',.55*min(1,k)); Q.pinta(lambda c:([c.drawLine(float(p[0]+math.cos(a)*r*.75),float(p[1]+math.sin(a)*r*.75),float(p[0]+math.cos(a)*r*(1.0+.12*math.sin(q*.6))),float(p[1]+math.sin(a)*r*(1.0+.12*math.sin(q*.6))),S(max(r*.06,.1),'#FFE98A')) for a in [i*math.pi/5-math.pi/2 for i in range(10) if abs(i-5)>1.2]],lampada(c,float(p[0]),float(p[1]),max(r,.1),1,q)))
# ------------------------------------------------------------------- G
@uma
def _G():
    b=lambda q,a=1.:a*(.03+.055*min(1,max(0,(q-845)/20)))*(math.sin(q/30*17)+.6*math.sin(q/30*29+1))
    e=Emu(lambda q:(xg(q)+(-3.6+8.2*suav((q-780)/62) if q<846 else 4.6+(-5.6)*suav((q-850)/40)),-1.55-.25*suav((q-846)/20),0),{768:dict(cab=(.05,.0)),812:dict(cab=(-.10,-.05),inc=-4),824:dict(cab=(-.42,-.02),inc=-10,bico=1),832:dict(bico=0,cab=(-.40,.0)),846:dict(cab=(.05,0),inc=4),884:dict(cab=(-.05,-.1),inc=-10),900:dict(bico=1,inc=-14),904:dict(bico=0),908:dict(bico=1),912:dict(bico=0),916:dict(bico=1),920:dict(bico=0),930:dict(inc=0)},[(768,dict(pu=.024)),(812,dict(pu=.036,g=(-.7,.1),sobr_=(-.03,-8))),(846,dict(pu=.028)),(884,dict(olho_='feliz'))],768,956,U=.62,sem=1,passo=2.9)
    ou=[Emu(lambda q,i=i:(xg(q)+dx+1.2*math.sin(q/30*.9+i)+(q-768)/30*vx,dy,0),{768:dict(cab=(.05,.0))},[(768,dict(pu=.02+.006*(i%3)))],768,956,U=.60,sem=i+20,passo=2.9) for i,(dx,dy,vx) in enumerate(((-7,2.6,1.6),(-10,3.4,2.0),(-4,3.8,.9),(-13,2.4,2.4),(2.5,3.1,.5)))]
    KM={768:dict(E=(-.44,.5),D=(.20,.86,.18),r=66,ag=.15,fr=6),800:dict(D=(.20,.95,.02)),850:dict(E=(-.50,-.60),D=(.50,-.64),inc=-8,r=50)}; KS={768:dict(E=(.20,.40),D=(.42,.38),r=78,fr=8,ag=.2)}
    for i,q in enumerate(range(858,945,9)): KM[q]=dict(inc=(-13,11,-7,14)[i%4],ag=.35-.3*(i%2),cab=(9,-9)[i%2],E=(-.62,-.62+.3*(i%3)),D=(.62,-.7+.35*((i+1)%3)),ramp=4); KS[q]=dict(inc=(12,-8,15,-12)[i%4],ag=.1+.3*(i%2),cab=(-8,8)[i%2],ramp=4)
    pz=lambda q:1.03+b(q); m=Ator('major',lambda q:(xg(q)-1.75,-.15,pz(q)+.02),KM,[(768,'ordem'),(812,dict(c='confuso',g=(.6,.2))),(850,'medo'),(880,'grita'),(925,'cansado')],768,956,U=.60,sem=1,pes='fixo',sombra=0,olhar=[(768,lambda q:(xg(q)+7,-.6,1.2)),(816,lambda q:(e.W[min(q-e.q0,e.n-1)][0],-1.6,1.4)),(848,None),(912,lambda q:(e.W[min(q-e.q0,e.n-1)][0],-1.6,1.4))]); s=Ator('sold',lambda q:(xg(q)-1.32,.05,pz(q)),KS,[(768,'foco'),(816,'susto'),(858,'furia'),(890,'medo'),(925,'cansado')],768,956,U=.55,sem=4,pes='fixo',sombra=0,olhar=[(768,lambda q:(xg(q)+7,0,1.6)),(812,lambda q:(e.W[min(q-e.q0,e.n-1)][0],-1.6,1.4)),(856,None)]); d=Ator('sold2',lambda q:(xg(q)+.30,.0,.72+b(q)),{768:dict(E=(.15,.30),D=(.45,.30),ag=.3,r=84),806:dict(cab=-6)},[(768,'foco'),(814,'susto'),(850,'medo')],768,956,U=.50,sem=7,pes='sentado',sombra=0,Lp=.74,olhar=[(768,None),(812,lambda q:(e.W[min(q-e.q0,e.n-1)][0],-1.6,1.4))])
    return e,ou,[m,s,d]
def G(Q,q):
    e,ou,T=_G(); pinta(Q,q,ou); pinta(Q,q,T); poeira(Q,q,lambda k:(xg(k)-1.6,0,.05),1.3,748,cont=(748,956),vida=24,alfa=.6,seed=2)
    for j,k in enumerate(range(858,936,9)):
        r=random.Random(j); a=(xg(k)+.12,-.0,1.75); B_=(a[0]+r.uniform(4,9),r.uniform(-1,7),r.uniform(2.2,6.5)); tracos(Q,q,a,B_,q-k); clarao(Q,q,(xg(q)+.10,0,1.72),q-k,.34,j*37)
    e.desenha(Q,q); poeira(Q,q,lambda k:(e.W[min(k-e.q0,e.n-1)][0]-.2,-1.6,0),.8,768,cont=(768,956),vida=18,alfa=.55,seed=5)
    if 800<q<850: exclama(Q,q,(xg(q)+.55,-.2,2.45),816,'#E8322E','!',.8,30)
    if q>846:   # riscos de velocidade
        r=random.Random(q//2); Q.pinta(lambda c:[c.drawLine(x,y,x+w,y,S(3.5,'#FFF3DA',.38)) for x,y,w in [(r.uniform(-100,1080),r.uniform(260,1700),r.uniform(120,420)) for _ in range(9)]])
# ------------------------------------------------------------------- I
@uma
def _I():
    anda=lambda x,y,v:[(947,(x,y)),(1072,(x*.92,y+v*4.17),'lin')]
    T=[Ator('major',anda(0,2.2,.95),{947:dict(E=(-.47,.98),D=(.47,.98),cab=7,inc=6,ag=.05),986:dict(cab=12,inc=9),1024:dict(cab=5)},[(947,'triste')],947,1072,U=.68,sem=1)]
    for i,(x,y) in enumerate(((-.95,3.2),(.95,3.6),(-.6,4.9),(.7,5.4))): T.append(Ator(('sold','sold2')[i%2],anda(x,y,.95),{947:dict(E=(-.47,.98),D=(.47,.98),cab=(-6,8,5,-7)[i],inc=6,ag=.05)},[(947,'triste')],947,1072,U=.60,sem=i+3))
    e=[Emu([(947,(-1.15,.4)),(1072,(-.78,.5))],{947:dict(cab=(0,.3)),990:dict(cab=(.10,-.18),inc=-8),1006:dict(inc=10),1018:dict(bico=1,inc=-12),1023:dict(bico=0),1027:dict(bico=1),1032:dict(bico=0),1050:dict(inc=8,cab=(.05,.0))},[(947,dict(olho_='meio')),(988,dict(pu=.034,sobr_=(-.03,-9)))],947,1072,U=.52,sem=3),Emu([(947,(-1.95,2.3)),(1072,(-1.85,2.3))],{947:dict(cab=(0,0)),1000:dict(cab=(.12,.10),inc=12),1030:dict(cab=(.0,-.12),inc=-9)},[(947,dict(pu=.026)),(1012,dict(olho_='feliz'))],947,1072,U=.56,dir=1,sem=8)]
    return T,e
def bandeira(Q,q,a):
    """bandeira branca no ombro do major"""
    i=q-a.q0; P=a.W[i]; m=Mat(q,P,a.U)
    def fn(c):
        x,y=.62,-1.55
        for w,cr in ((.085,TR),(.045,'#8A5434')): c.drawLine(x-.18,y+.55,x+.30,y-1.35,S(w,cr))
        o=[(x+.30+u*.95,y-1.30+.10*u+.08*math.sin(u*5-q*.30)*u) for u in np.linspace(0,1,9)]; p_=pol(o+[(a_[0]-.10,a_[1]+.62) for a_ in o[::-1]]); c.drawPath(p_,F('#FBF6F0',1,gl((x,y),(x+1.2,y),['#FFFFFF','#E6DCE4','#FBF6F0','#CFC2D2'],[0,.35,.65,1]))); c.drawPath(p_,S(E*.9))
    sprite(Q,q,P,a.U,fn,(-1.7,2.2,-4,.3),sombra=.4)
def I(Q,q):
    T,e=_I(); pinta(Q,q,T[1:]); poeira(Q,q,lambda k:(0,4+(k-947)*.03,.0),1.0,920,cont=(920,1072),vida=36,alfa=.35,cor=('#D9825A','#F2AC7A','#FFD9A0')); T[0].desenha(Q,q); bandeira(Q,q,T[0]); pinta(Q,q,e)
# ------------------------------------------------------------------- J
@uma
def _J():
    pul={1112:dict(ag=.5,ramp=3),1117:dict(ag=-.1,pula=.5,cab=(-.05,-.2),bico=1,ramp=3),1124:dict(pula=0,ag=.35,bico=0,ramp=4),1129:dict(ag=0),1152:dict(ag=.5,ramp=3),1157:dict(ag=-.1,pula=.6,bico=1,ramp=3),1165:dict(pula=0,ag=.35,ramp=4),1170:dict(ag=0,bico=0),1178:dict(cab=(.05,.05),inc=8),1186:dict(inc=-8,bico=1),1192:dict(bico=0)}
    e=Emu([(1063,(-.75,.3)),(1199,(-.70,.3))],{1063:dict(cab=(0,0)),**pul},[(1063,dict(pu=.030,sobr_=(-.02,-6))),(1112,dict(olho_='feliz')),(1140,dict(pu=.036,g=(.5,0))),(1152,dict(olho_='feliz')),(1184,dict(pu=.034,sobr_=(-.03,-10)))],1063,1199,U=.70,sem=2,chapeu='slouch')
    m=Ator('major',[(1063,(1.05,.55))],{1063:dict(E=(-.30,.44),D=(.30,.44),r=-16),1112:dict(ag=.15,cab=6),1130:dict(cab=-4),1152:dict(E=(-.36,-.42),D=(.36,-.40),ag=.22),1172:dict(E=(-.47,.9),D=(.47,.9),cab=9,inc=5)},[(1063,'bravo'),(1112,'furia'),(1134,'cansado'),(1152,'susto'),(1172,'triste')],1063,1199,U=.68,sem=1,olhar=[(1063,None),(1108,(-.6,.3,1.8)),(1150,(.8,1.9,2.4)),(1176,None)],extra=dict(semchapeu=True))
    fd=bando(7,(-6,6,5,10),(.0,.0),1063,1199,4); return e,m,fd
def J(Q,q):
    e,m,fd=_J()
    def txt(s,x,z,t,q0,cor,a=1.):
        k=q-q0
        if k<0: return
        k=1+1.4*math.exp(-k*.42)*math.cos(k*.5) if k<22 else 1.; w=t
        def fn(c): c.save(); c.scale(max(k,.05),max(k,.05)); letra(c,s,0,0,w,cor,'#16241F',.0 if t<.3 else .06); c.restore()
        parede(Q,q,(x,1.895,z),1.0,fn,(-1.6,1.6,-.8,.8),vol=False,frente=1.7)
    txt('PLACAR FINAL',0,3.16,.235,1066,'#FFF3D0'); txt('EMUS',-.78,2.82,.25,1084,'#FFD23E'); txt('AUSTRÁLIA',.78,2.82,.225,1084,'#F4F0EA'); txt('1',-.78,2.33,.72,1111,'#FFD23E'); txt('0',.78,2.33,.72,1151,'#F4F0EA')
    pinta(Q,q,[m,e])
    for q0,x in ((1112,-.78),(1117,-.4)):   # papel picado
        t=q-q0
        if t>=0:
            r=random.Random(q0); L_=[]
            for j in range(70): a=r.uniform(-2.6,-.5); v=r.uniform(3.5,8.5); s=1-math.exp(-t*.06); X=x+math.cos(a)*v*s*.55+.12*math.sin(t*.2+j); Z=2.3-math.sin(a)*v*s*.42-.0021*t*t*1.4; p,z,f=proj(q,(X,1.4-r.random()*1.6,Z)); L_.append((p,f/z*.045,t*.3+j,r.choice(('#FFD23E','#E8322E','#3E8AE0','#FFFFFF','#4CB86A')),max(0,1-t/85)))
            Q.pinta(lambda c:[(c.save(),c.translate(float(p[0]),float(p[1])),c.rotate(a*50),c.scale(1,abs(math.cos(a))+.15),c.drawRect(skia.Rect.MakeLTRB(-w,-w*.6,w,w*.6),F(cr,al)),c.restore()) for p,w,a,cr,al in L_])
