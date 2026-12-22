# cena2d.py : personagens e efeitos do Otis
from ajuda import *; from ator25 import Ator2,turma,P3; import plano, objetos as OB; from plano import zp,abreM,zloja,CORTE,CAI
def liso(c,p,fill,w=.016): c.drawPath(p,fill); c.drawPath(p,S(w))
def parede(Q,q,P,U,fn,box,dirx=(1,0,0),**k):
    m=Mat(q,P,U)
    if not m.ok: return
    b,_,_=proj(q,m.P+np.array(dirx,float)*U); m.M[:,0]=b-m.p0; m.I=np.linalg.inv(m.M+np.eye(2)*1e-9); m.dir=np.array(dirx,float); return sprite(Q,q,P,U,fn,box,sombra=0,mat=m,**dict(dict(ks=.12,kr=.08,frente=.12),**k))
GEN=['pal','verm','ruiva','leitor','velho2','marrom','roxa','op','magn','velho1','xale','leitor2','marrom2','juiz2']
def ferramenta(s,q,comp,recuo=.14):
    """cabo que passa pelas duas maos: base e ponta na tela, e se a ponta esta atras do corpo"""
    d=s.quadro(q); a,b=[g['b'] for g in d['bracos']]; u=P3.uni(b-a); B_,T_=a-u*recuo,a+u*comp; C,R,_=cam(q); f=lambda p:float((p*s.U-C)@R[:,2]); return np.array(s.L(B_),float),np.array(s.L(T_),float),f(a*.4+T_*.6)>f(d['Hc'])+.05
def machado(c,s,q,atras=False):
    a,b,at=ferramenta(s,q,1.36)
    if at!=atras: return
    v=b-a; n=max(float(np.hypot(*v)),.35); g=math.degrees(math.atan2(v[1],v[0])); c.save(); c.translate(float(a[0]),float(a[1])); c.rotate(g)
    for w,cr in ((.125,TR),(.075,'#D89048')): c.drawLine(0,0,n,0,S(w,cr))
    c.drawLine(.02,-.016,n-.05,-.016,S(.016,'#F4C084',.8)); sg=1 if v[0]>=0 else -1; k=.72+.28*min(1,n/1.4)
    l=cur([(n-.17*k,.02*sg),(n-.20*k,.20*sg),(n-.36*k,.44*sg)]); l.quadTo(n-.02,.60*sg,n+.27*k,.42*sg); l.quadTo(n+.10*k,.22*sg,n+.06*k,.02*sg); l.close()
    liso(c,l,F('#C8D2E2',1,gl((n,0),(n,.5*sg),['#7E8AA2','#C8D2E2','#FFFFFF'],[0,.6,1])),.042); c.drawPath(cur([(n-.31*k,.42*sg),(n-.02,.515*sg),(n+.22*k,.40*sg)]),S(.030,'#FFFFFF')); liso(c,ret(n-.21*k,-.15,n+.10*k,.14,.03),F('#FF5A2A',1,gl((n,-.15),(n,.14),['#FF8A54','#E8401C'],None)),.036); c.restore()
    for h in (s.J['E'],s.J['D']):
        if not atras: c.drawPath(el(float(h[0]),float(h[1]),.078,.078),F('#FFFFFF')); c.drawPath(el(float(h[0]),float(h[1]),.078,.078),S(.026))
def fiapos(Q,q,P,k,n=9,seed=0):
    p,z,f=proj(q,P); e=f/z; r=random.Random(seed); Q.pinta(lambda c:[(lambda a,l:(c.drawPath(cur([(float(p[0]),float(p[1]+e*r.uniform(-.05,.05))),(float(p[0]+e*l*.6*math.cos(a)),float(p[1]+e*l*.5*math.sin(a))),(float(p[0]+e*l*math.cos(a+.3)),float(p[1]+e*l*math.sin(a+.3)))]),S(e*.020)),c.drawPath(cur([(float(p[0]),float(p[1])),(float(p[0]+e*l*.6*math.cos(a)),float(p[1]+e*l*.5*math.sin(a))),(float(p[0]+e*l*math.cos(a+.3)),float(p[1]+e*l*math.sin(a+.3)))]),S(e*.011,'#F0CC90'))))(r.uniform(-.6,.6)+(math.pi if i%2 else 0)+.12*math.sin(q*1.3+i),k*r.uniform(.12,.26)) for i in range(n)])
def etiqueta(Q,q,q0,q1,txt,P,dx,dy,t=84,cor='#FFE04A'):
    """nome com seta apontando para um ponto do mundo"""
    if not q0<=q<q1: return
    p=proj(q,P)[0]; k=salta(q-q0,1.,.3,.5); a=min(1,(q1-q)/6); x,y=float(p[0]+dx),float(p[1]+dy); n=math.hypot(dx,dy); ux,uy=-dx/n,-dy/n; x0,y0=x+ux*70,y+uy*62; x1,y1=x0+(float(p[0])-ux*26-x0)*k,y0+(float(p[1])-uy*26-y0)*k; h=[(x1,y1),(x1-ux*38-uy*24,y1-uy*38+ux*24),(x1-ux*38+uy*24,y1-uy*38-ux*24)]
    Q.pinta(lambda c:(c.drawLine(x0,y0,x1-ux*20,y1-uy*20,S(26)),c.drawPath(pol(h),S(20)),c.drawLine(x0,y0,x1-ux*20,y1-uy*20,S(13,cor)),c.drawPath(pol(h),F(cor)),c.save(),c.translate(x,y),c.scale(k,k),letra(c,txt,0,0,t,cor),c.restore()),alfa=a)
def cartola_voa(Q,q,q0,q1,P,U,z0,alt=1.0):
    if q0<=q<q1: t=(q-q0)/(q1-q0); w=np.array(P(q),float)+[0,0,z0+alt*4*t*(1-t)]; M_=Mat(q,w,U); M_.ok and sprite(Q,q,w,U,lambda c:(c.rotate(14*math.sin(t*9)),bonecos.cartola(c,bonecos.D(vira=0,hp=2))),(-1.1,1.1,-1.4,1.),sombra=0,mat=M_)
def plateia(q0,q1,caras,festa=None,sem=2,frente=True,vao=0):
    alvo=lambda q:(0,0,zp(q)+1.2); fr=[(x+math.copysign(vao,x+.01),-3.3-.6*(i%3),0) for i,x in enumerate(np.linspace(-4.6,4.6,13))] if frente else []; tr=[(x,5.4+1.1*(i%3),0) for i,x in enumerate(np.linspace(-5.6,5.6,12))]+[(s*7.95,y,4.72) for s in (-1,1) for y in (4,7,10.5,14)]+[(s*(4.6+.7*(i%2)),y,0) for s in (-1,1) for i,y in enumerate((-1.6,-.2,1.3,2.8))]
    return turma(GEN,fr,q0,q1,caras,sem,.62,festa=festa,alvo=alvo)+turma(GEN[::-1],tr,q0,q1,caras,sem+3,.62,festa=festa,alvo=alvo)
# ---------------------------------------------------------------- A
import mundo_z as MZ; plano_z=MZ.zB
OT=lambda x=0,y=-.15:(lambda q:(x,y,zp(q)))
AJ=(1.20,-.48,8.69); PARA=dict(E=(.02,.34,-.62),D=(.06,.40,-.20)); ALTO_=dict(E=(-.06,.30,.52),D=(.0,.02,.80)); GOLPE=dict(E=(.02,.56,-.06),D=(.0,.94,-.04))
@uma
def _A():
    o=Ator2('otis',OT(),{0:dict(E=(-.52,.34),D=(.47,.9),v=.03,r=8),8:dict(D=(.62,-.60),inc=-3,cab=-5),14:dict(D=(.74,-.56),cab=4),20:dict(D=(.60,-.62),cab=-3),28:dict(D=(.40,-.95),E=(-.5,.4),r=22,cab=-6),66:dict(r=0),80:dict(E=(-.47,.9),D=(.47,.9),cab=0,r=-34),92:dict(E=(-.86,-.18),D=(.86,-.18),inc=-4,ag=.05),108:dict(E=(-.80,-.40),D=(.80,-.40),cab=6),120:dict(cab=-6)},[(0,'sorri'),(8,'feliz'),(26,dict(c='esperto',g=(.4,-.8))),(82,'orgulho'),(94,'feliz')],0,134,U=.62,sem=1,olhar=[(0,None),(27,(1.1,-.5,10.2)),(80,(-5,-7,4.5))])
    a=Ator2('ajud',[(0,AJ)],{0:dict(PARA,r=-48,cab=4),30:dict(E=(.02,.40,-.50),D=(.06,.42,-.06)),38:dict(ALTO_,fr=-9,cab=5,ag=-.05),50:dict(fr=-13),57:dict(GOLPE,fr=16,ramp=3,ag=.10),64:dict(ALTO_,fr=-10,ag=0),76:dict(cab=8),90:dict(cab=-4)},[(0,'neutro'),(30,dict(c='medo',g=(-.8,.3))),(48,dict(c='duvida',g=(-.8,.6))),(64,'medo')],0,134,U=.62,sem=5,frente=machado,tras=lambda c,s,q:machado(c,s,q,True),treme=.35,olhar=[(0,lambda q:(0,-.1,7.0)),(36,(0,0,9.6)),(66,lambda q:(0,-.1,7.2))]); return o,a,plateia(0,134,[(0,['uau','sorri','duvida']),(96,['susto','medo','uau'])])
def A(Q,q):
    o,a,T=_A(); pinta(Q,q,T+[o,a]); suor_mundo(Q,q,a,30,96)
    if q>=96: exclama(Q,q,(0,-.3,zp(q)+2.35),99,esc=1.6,dur=36)
def suor_mundo(Q,q,a,q0,q1,sg=1):
    if q0<=q<q1:
        i=int(np.clip(q-a.q0,0,a.n-1)); t=((q-q0)/20.)%1; p,z,f=proj(q,a.W[i]+[sg*(.30+.12*t),-.05,1.72+.10*math.sin(t*3)-.30*t*t]); k=f/z*.62; Q.pinta(lambda c:(c.save(),c.translate(float(p[0]),float(p[1])),c.scale(k,k),gota(c,0,0,1.25,min(1,(1-t)*2.5)),c.restore()))
# ---------------------------------------------------------------- B
@uma
def _B():
    m=Ator2('trab1',[(126,(-4.6,-.55,3.20)),(136,(-4.6,-.55,3.20)),(198,(-1.78,-.45,3.20)),(268,(-1.78,-.45,3.20)),(280,(-2.35,-.45,3.20)),(320,(-2.35,-.45,3.20))],{126:dict(),198:dict(r=24,E=(-.45,.6),D=(.55,.35),inc=4),212:dict(pD=(.55,-.10),inc=-7,E=(-.72,.05),D=(.72,.0)),222:dict(pD=(.62,.02),inc=6),232:dict(pD=(.17,0),inc=-6,E=(-.40,-.30),D=(.40,-.30),ag=.15),246:dict(cab=6,v=.08,s=-.04),266:dict(pula=.22,E=(-.75,-.75),D=(.75,-.75),ag=-.05,ramp=3),273:dict(pula=0,ag=.4,inc=-10,E=(-.42,-.42),D=(.42,-.42),s=0),290:dict(ag=.15,cab=5,v=.14),302:dict(E=(-.35,.2),D=(.30,-.36),inc=4,cab=-6)},[(126,'calmo'),(196,'neutro'),(210,dict(c='duvida',g=(.5,.8))),(228,'medo'),(246,dict(c='susto',g=(.6,-.8))),(266,'grita'),(286,dict(c='susto',g=(.6,.9))),(302,'cansado')],126,320,U=.62,sem=2,olhar=[(126,None),(200,lambda q:(0,-.3,4.4)),(238,(0,0,6.2)),(280,(0,0,.6))])
    p=Ator2('trab2',[(126,(1.98,-.50,3.20)),(268,(1.98,-.50,3.20)),(280,(2.4,-.5,3.20)),(320,(2.4,-.5,3.20))],{126:dict(E=(-.70,.05),D=(.47,.9),r=-32),160:dict(E=(-.62,-.35),cab=-6),176:dict(E=(-.78,.05),cab=4),204:dict(E=(-.80,-.05),inc=-4),232:dict(E=(-.40,.5),D=(.47,.9),inc=0,s=-.04),250:dict(E=(-.62,-.62)),266:dict(E=(-.36,-.42),D=(.36,-.42),ag=.35,ramp=3),290:dict(inc=8,ag=.2,v=-.14),304:dict(E=(-.36,-.30),D=(.36,-.30),cab=7)},[(126,'sorri'),(200,dict(c='esperto',g=(-.8,0))),(240,dict(c='duvida',g=(-.6,-.8))),(256,'susto'),(266,'grita'),(288,dict(c='medo',g=(-.6,.9))),(304,'triste')],126,320,U=.62,sem=6,olhar=[(126,lambda q:(-1.8,-.4,4.6)),(238,(0,0,6.2)),(280,(0,0,.6))])
    b=[Ator2('velho2',[(126,(-1.6,-1.7,0)),(262,(-1.6,-1.7,0)),(292,(-2.7,-1.0,0)),(320,(-2.7,-1.0,0))],{126:dict(E=(-.36,.42),D=(.36,.42)),268:dict(E=(-.7,-.6),D=(.7,-.6)),292:dict(ag=.4,E=(-.4,-.4),D=(.4,-.4))},[(126,'neutro'),(262,'grita')],126,320,U=.62,sem=8,olhar=[(126,lambda q:(0,0,min(5,plano_z(q)+1)))]),Ator2('verm',[(126,(1.5,-1.6,0)),(256,(1.5,-1.6,0)),(292,(2.05,.35,0)),(320,(2.05,.35,0))],{126:dict(),268:dict(E=(-.7,-.6),D=(.7,-.6),ag=.3),290:dict(ag=.5)},[(126,'calmo'),(262,'susto'),(288,'medo')],126,320,U=.62,sem=9,olhar=[(126,lambda q:(0,0,min(5,plano_z(q)+1)))])]; return m,p,b
def B(Q,q):
    import mundo_z as MZ; m,p,b=_B(); pinta(Q,q,[m,p]+b); titulo(Q,q,139,206,'1854',xy=(540,420),t=230); z=MZ.zB(q)
    if q<266 and q>=232: k=min(1.6,(q-232)/16.); fiapos(Q,q,(0,-.05,6.22),k,4+int(k*6),3)
    for q0,t in ((236,'CREC'),(250,'CREC!')): titulo(Q,q,q0,q0+12,t,P=(.55,-.1,6.35),t=100,cor='#FFFFFF')
    if q>=266:
        fiapos(Q,q,(0,-.05,6.25),1.6,10,3); t=q-266; w,zz,f=proj(q,(0,0,6.25)); (Q.estrela(float(w[0]),float(w[1]),300*(1-t/8),'#FFF6D0',1,t*8,7) if t<8 else None)
    if 268<=q<286: Q.pinta(lambda c:[c.drawLine(float(proj(q,(x,-.7,z+h))[0][0]),float(proj(q,(x,-.7,z+h))[0][1]),float(proj(q,(x,-.7,z+h+1.3))[0][0]),float(proj(q,(x,-.7,z+h+1.3))[0][1]),S(7,'#FFFFFF',.55)) for x,h in ((-1.1,1.),(-.5,1.6),(.2,1.2),(.7,1.7),(1.15,.9))])
    for i,x in enumerate((-1.4,-.5,.5,1.4)): poeira(Q,q,(x,-.8,.1),1.7,287,11,vida=40,alfa=.85,cor=('#8A6A58','#C8A488','#F0DCC4'),vz=.8,vx=x*.8,seed=i,prof=False)
    titulo(Q,q,287,308,'BUM!',P=(0,-1.,1.6),t=190,cor='#FFD23E'); r=random.Random(3)
    for i in range(12):   # lascas
        t=q-287
        if 0<=t<34: a=r.uniform(.4,2.7); v=r.uniform(.09,.19); w=(math.cos(a)*v*t,-.9,.3+math.sin(a)*v*t-.0045*t*t); M_=Mat(q,w,.5); (M_.ok and w[2]>0) and sprite(Q,q,w,.5,lambda c,i=i,t=t:(c.rotate(t*(17+i)+i*40),liso(c,ret(-.28,-.06,.28,.06,.01),F(('#C8804A','#E0A868','#9A5A34')[i%3]),.04)),(-.5,.5,-.5,.5),sombra=0,mat=M_,prof=False)
    suor_mundo(Q,q,m,232,266,1)
# ---------------------------------------------------------------- C
def planta(c,q):
    w,h=.72,.52; c.drawPath(ret(-w+.03,-h+.04,w+.04,h+.05),SOMB(.45,.03)); liso(c,ret(-w,-h,w,h,.015),F('#2E62B0',1,gl((-w,-h),(w,h),['#4A84D0','#2E62B0','#1E4688'],None)),.024); [c.drawLine(-w+i*.12,-h,-w+i*.12,h,S(.003,'#BFD8FF',.35)) for i in range(1,12)]; [c.drawLine(-w,-h+i*.12,w,-h+i*.12,S(.003,'#BFD8FF',.35)) for i in range(1,9)]
    n=min(1,max(0,(q-318)/40.)); L_=[[(-.34,.44),(-.34,-.44)],[(.34,.44),(.34,-.44)],[(-.28,.26),(.28,.26)],[(-.28,.26),(-.28,-.06)],[(.28,.26),(.28,-.06)],[(-.28,-.06),(.28,-.06)],[(0,-.12),(0,-.46)],[(-.29,-.11),(-.14,-.17),(0,-.13),(.14,-.17),(.29,-.11)]]
    for i,P in enumerate(L_):
        k=min(1,max(0,n*len(L_)-i)); 
        if k>0: me=skia.PathMeasure(cur(P) if len(P)>2 else pol(P,False),False); d=skia.Path(); me.getSegment(0,me.getLength()*k,d,True); c.drawPath(d,S(.020,'#FFFFFF'))
    if n>=1:
        for s in (-1,1): [c.drawPath(pol([(s*.34,y),(s*.30,y+.02),(s*.30,y+.045),(s*.34,y+.06)],False),S(.011,'#FFFFFF')) for y in np.arange(-.40,.40,.08)]
        k=salta(q-358,1.,.3,.5); [c.drawPath(el(s*.31,-.12,.075*k,.075*k),S(.018,'#FFD23E')) for s in (-1,1)]
@uma
def _C():
    o=Ator2('otis',[(311,(-1.42,1.0))],{311:dict(E=(-.47,.7),D=(.62,-.10),r=-12),328:dict(D=(.86,-.22),inc=4,cab=-4),344:dict(D=(.76,.04),inc=0,E=(-.55,.30)),358:dict(D=(.88,-.30),inc=6,s=-.03),374:dict(D=(.66,-.05),E=(-.66,-.05),inc=-3,v=.14),386:dict(E=(-.45,.85),D=(.45,.85),ag=.18,inc=5,cab=9,s=.05),410:dict(ag=0,inc=-2,cab=0,s=0,E=(-.50,.32),D=(.40,-.35),v=.02),420:dict(D=(.42,-.55))},[(311,'sorri'),(326,'feliz'),(344,dict(c='esperto',g=(.7,0))),(358,'uau'),(374,dict(c='sorri',g=(.8,0))),(386,'triste'),(408,'foco'),(418,'orgulho')],311,430,U=.64,sem=1,olhar=[(311,None),(322,(-.2,1.4,1.5)),(334,None),(358,(-.2,1.4,1.5)),(376,(1.4,1.,1.7)),(392,(-1.0,-2,.3)),(410,(-.6,-2.7,1.2))])
    H=[]
    for i,(n,x,y,q0) in enumerate((('riso1',.95,.80,340),('riso2',1.66,1.25,346),('riso3',2.32,.75,352))):
        K_={311:dict(E=(-.40,.55),D=(.40,.55),r=-28),q0+28:dict(E=(-.36,.40),D=(.36,-.32) if i==0 else (.40,.45),inc=-3)}
        for j in range(8): K_[380+i*2+j*6]=dict(inc=(-9,5)[j%2],ag=(.05,.28)[j%2],E=(-.34,.52),D=(.34,.52) if i!=1 else (.80,-.05),cab=(-7,6)[j%2],ramp=4)
        H.append(Ator2(n,[(311,(x+2.1,y)),(q0-6,(x+2.1,y)),(q0+32,(x,y)),(430,(x,y))],K_,[(311,'neutro'),(q0+20,dict(c='duvida',g=(-.8,0))),(380+i*2,'feliz')],311,430,U=.64,sem=i+4,olhar=[(311,(-.25,1.45,1.4)),(384+i*3,(-1.4,1.,1.6))]))
    return o,H
def C(Q,q):
    o,H=_C(); pinta(Q,q,H+[o]); r=random.Random(5)
    for i in range(9):
        q0=384+i*5
        if 0<=q-q0<16: a=H[i%3]; w=a.W[int(min(q-a.q0,a.n-1))]+[r.uniform(-.35,.35),-.1,1.95+.022*(q-q0)]; titulo(Q,q,q0,q0+16,('HA','HA!','HA')[i%3],P=w,t=64,cor='#FFFFFF')
        else: r.uniform(0,1)
    if 358<=q<366: t=q-358; p=proj(q,(-.25,1.4,1.56))[0]; Q.estrela(float(p[0]),float(p[1]),260*(1-t/8),'#FFE070',1,t*8,7)
# ---------------------------------------------------------------- D
def martelo(c,s,q):
    if q>474: return
    a=np.array(s.J['D'],float); b=np.array(s.J['cD'],float); g=math.degrees(math.atan2(a[1]-b[1],a[0]-b[0])); lado=1 if a[0]>0 else -1; c.save(); c.translate(float(a[0]),float(a[1])); c.rotate(g+62*lado+(0 if lado>0 else 180)); [c.drawLine(0,.10,0,-.50,S(w,cr)) for w,cr in ((.120,TR),(.070,'#D89048'))]; liso(c,ret(-.20,-.66,.22,-.42,.04),F('#A8B4C8',1,gl((0,-.66),(0,-.42),['#EEF3FA','#8C99B0'],None)),.040); c.restore(); c.drawPath(el(float(a[0]),float(a[1]),.078,.078),F('#FFFFFF')); c.drawPath(el(float(a[0]),float(a[1]),.078,.078),S(.026))
@uma
def _D():
    K_={421:dict(E=(-.47,.7),D=(.30,.40,-.1),r=-74)}
    for i,k in enumerate((432,444,456,468)): K_[k-6]=dict(D=(.34,.25,.62),fr=-8,ag=-.03); K_[k]=dict(D=(.16,.84,-.10),fr=12,ag=.12,ramp=3)
    K_[476]=dict(D=(.47,.9),fr=0,ag=0,r=20); K_[482]=dict(E=(-.62,-.45),D=(.62,-.45)); K_[492]=dict(E=(-.47,.9),D=(.47,.9)); K_[501]=dict(D=(.82,.10)); K_[512]=dict(D=(.58,-.62),E=(-.50,.34),cab=-5,r=8); K_[522]=dict(D=(.74,-.56),cab=5); K_[531]=dict(D=(.58,-.64),cab=-5); K_[540]=dict(D=(.74,-.56),cab=4)
    def loc(q): k=suav((q-476)/26.); return (-.80+.80*k,-.42+.27*k,zp(q)+(.0 if q>=505 else 0))
    o=Ator2('otis',loc,K_,[(421,'foco'),(476,'orgulho'),(484,'feliz'),(494,'sorri'),(512,'feliz')],421,552,U=.62,sem=1,frente=martelo,olhar=[(421,(-1.5,-.3,1.55)),(474,None),(482,(3,-7,4)),(512,(1.,-5,1.8))])
    a=Ator2('ajud',[(421,(2.95,-1.45,.45)),(430,(2.95,-1.45,.45)),(464,(2.25,-.75,.45)),(552,(2.25,-.75,.45))],{421:dict(E=(.30,.52,-.42),D=(.30,.52,-.42),fr=-7,r=-40),464:dict(ag=.35,E=(.30,.50,-.80),D=(.30,.50,-.80),fr=14),474:dict(ag=0,E=(-.47,.9),D=(.42,-.40),fr=0,r=-30),508:dict(E=(-.40,.5),D=(.40,.5)),530:dict(D=(.38,-.36))},[(421,'cansado'),(474,'sorri'),(508,'duvida'),(526,dict(c='susto',g=(-.5,-.9)))],421,552,U=.62,sem=5,frente=lambda c,s,q:caixa2(c,s) if q<466 else None,olhar=[(421,(0,-1,1.5)),(504,lambda q:(0,-.1,zp(q)+1.6))]); return o,a,plateia(421,552,[(421,['neutro','calmo','duvida']),(484,['sorri','uau']),(526,['uau','susto'])],vao=1.0)
def caixa2(c,s):
    a=(np.array(s.J['E'])+np.array(s.J['D']))/2; x,y=float(a[0]),float(a[1]); liso(c,ret(x-.44,y-.30,x+.44,y+.32,.02),F('#C88A4C',1,gl((x-.4,y-.3),(x+.4,y+.3),['#E0A868','#C08044','#8A5428'],None)),.034); [c.drawLine(x-.42,y+k,x+.42,y+k,S(.014,'#6A3E20')) for k in (-.10,.11)]; c.drawLine(x-.40,y+.28,x+.40,y-.26,S(.10)); c.drawLine(x-.40,y+.28,x+.40,y-.26,S(.066,'#D89A5A'))
def D(Q,q):
    o,a,T=_D(); pinta(Q,q,T+[a,o])
    for k in (432,444,456,468):
        t=q-k
        if 0<=t<7: p=proj(q,(-1.42,-.40,1.50))[0]; Q.estrela(float(p[0]),float(p[1]),130*(1-t/7),'#FFE070',1,t*9,6); titulo(Q,q,k,k+7,'TOC',xy=(float(p[0])+10,float(p[1])-120),t=70,cor='#FFFFFF')
    if 462<=q: poeira(Q,q,(1.95,-1.2,.5),.6,466,8,vida=20,alfa=.6)
    if q>=516: p=proj(q,(1.9,-.3,zp(q)+1.2)); titulo(Q,q,520,548,'↑',xy=(float(p[0][0]),float(p[0][1])-14*((q-520)%14)),t=130,cor='#FFE04A') if False else None
# ---------------------------------------------------------------- K
@uma
def _K():
    o=Ator2('otis',OT(),{543:dict(D=(.60,-.62),E=(-.50,.34)),552:dict(D=(.74,-.56),cab=4),564:dict(D=(.47,.9),E=(-.47,.9),cab=0),574:dict(E=(-.50,.32),D=(.50,.32),inc=-3),606:dict(E=(-.50,.32),D=(.40,-.10),v=.04,inc=4),611:dict(D=(.66,-.86),inc=-7,s=-.05,cab=-7,ramp=3),622:dict(D=(.72,-.92),inc=-9),634:dict(E=(-.50,.34),D=(.50,.34),inc=0,s=0,cab=0),656:dict(cab=-3),668:dict(E=(-.80,-.55),D=(.80,-.55),ag=-.10,ramp=2),672:dict(ag=.55,E=(-.80,-.05),D=(.80,-.05),ramp=2),679:dict(ag=.05),686:dict(E=(.34,.34),D=(.42,-.12),inc=3,v=.06),702:dict(E=(-.50,.32),D=(.50,.32),inc=-4,v=0),722:dict(D=(.6,-.6))},[(543,'feliz'),(564,'orgulho'),(586,dict(c='esperto',g=(.5,-.7))),(604,'foco'),(610,dict(c='ordem',b='grito')),(632,'orgulho'),(656,'esperto'),(668,'susto'),(676,'uau'),(686,dict(c='esperto',g=(.4,.4))),(702,'feliz')],543,738,U=.62,sem=1,fala=(610,632),olhar=[(543,(3,-5,5.4)),(564,(-3,-4,7.5)),(584,(1.1,-.5,10.2)),(634,(0,-.3,10.)),(664,None),(684,(0,-1.4,5.0)),(700,(-3,-4.5,5.6))])
    a=Ator2('ajud',[(543,AJ)],{543:dict(PARA,r=-48),590:dict(cab=9),597:dict(cab=-9),604:dict(cab=9),611:dict(cab=0,fr=-6),618:dict(E=(.02,.40,-.50),D=(.06,.42,-.06)),627:dict(ALTO_,fr=-12,ag=-.06,cab=5,r=-66),634:dict(E=(-.06,.22,.56),D=(.0,-.10,.80),fr=-18,ag=.08),639:dict(GOLPE,fr=24,ag=.24,ramp=3),652:dict(E=(.02,.50,-.30),D=(.02,.88,-.42),fr=16,ag=.15),666:dict(E=(-.36,.30),D=(.36,.30),ag=.3,fr=16)},[(543,'neutro'),(586,dict(c='medo',g=(-.7,.6))),(611,'susto'),(622,'medo'),(629,dict(o='fecho',b='grade',s=(.03,22))),(645,'susto'),(654,dict(c='medo',g=(-.8,.8)))],543,738,U=.62,sem=5,frente=lambda c,s,q:machado(c,s,q) if q<666 else None,tras=lambda c,s,q:machado(c,s,q,True) if q<666 else None,treme=.35,olhar=[(543,lambda q:(0,-.1,zp(q)+1.6)),(626,(0,0,9.6)),(656,lambda q:(0,-.1,zp(q)+1.4))]); return o,a,plateia(543,738,[(543,['uau','sorri']),(600,['susto','medo']),(680,['uau','feliz'])],frente=True)
def K(Q,q):
    o,a,T=_K(); o.semchapeu=lambda q:669<=q<690; pinta(Q,q,T+[o,a]); cartola_voa(Q,q,669,690,lambda k:(0,-.15,zp(k)),.62,1.68,.55); suor_mundo(Q,q,a,584,640)
    z=zp(q)+3.2
    if q>=CORTE: fiapos(Q,q,(0,-.04,9.60),1.3,9,2)
    t=q-CORTE
    if 0<=t<9: p=proj(q,(0,-.1,9.60))[0]; Q.brilho(float(p[0]),float(p[1]),420,'#FFF0C0',.7*(1-t/9)); Q.estrela(float(p[0]),float(p[1]),430*(1-t/9),'#FFF6D0',1,t*7,8)
    titulo(Q,q,CORTE,CORTE+13,'ZAPT!',P=(-.45,-.3,10.25),t=140,cor='#FFFFFF')
    if 668<=q<674: Q.pinta(lambda c:[c.drawLine(x,y,x,y-260,S(9,'#FFFFFF',.6)) for x,y in ((130,700),(270,1250),(420,620),(700,720),(860,1300),(980,800))])
    if 672<=q: [poeira(Q,q,(s*1.35,-.2,7.9),.35,672,7,vida=18,alfa=.8,cor=('#E8B060','#FFE0A0','#FFFFFF'),seed=s+3,prof=False) for s in (-1,1)]
    if 684<=q<702:   # o palmo
        k=salta(q-684,1.,.3,.5); a0=proj(q,(1.10,-.95,5.40))[0]; a1=proj(q,(1.10,-.95,5.06))[0]; x=float(a0[0])-6; y0,y1=float(a0[1]),float(a1[1]); m=(y0+y1)/2; h=(y1-y0)/2*k; al=min(1,(702-q)/5); Q.pinta(lambda c:[(c.drawLine(x,m-h,x,m+h,S(w,cr)),c.drawLine(x-26,m-h,x+26,m-h,S(w,cr)),c.drawLine(x-26,m+h,x+26,m+h,S(w,cr))) for w,cr in ((22,TR),(11,'#FFFFFF'))],alfa=al); titulo(Q,q,686,702,'1 PALMO',xy=(540,m+150),t=130,cor='#FFFFFF')
    t=q-713
    if 0<=t<12: p=proj(q,(1.36,-.15,7.98))[0]; Q.brilho(float(p[0]),float(p[1]),420,'#FFE0A0',.7*(1-t/12)); Q.estrela(float(p[0]),float(p[1]),330*(1-t/12),'#FFF0B0',1,t*6,8)
    titulo(Q,q,713,738,'CLAC!',P=(1.0,-.4,8.62),t=150,cor='#FFFFFF')
# ---------------------------------------------------------------- M
@uma
def _M(): return Ator2('otis',lambda q:(0,-.35,5.17+.012*math.sin(q*.3)),{728:dict(E=(-.50,.3),D=(.50,.3),s=-.07,cab=-5),748:dict(D=(.42,-.95),cab=6),768:dict(D=(.36,-.80),cab=-6),790:dict(E=(-.66,-.66),D=(.66,-.66),ag=.1),806:dict(D=(.80,-.62),E=(-.5,.3),v=.10)},[(728,dict(c='sorri',g=(0,-.8))),(748,dict(c='foco',g=(.1,-.9))),(766,dict(c='esperto',g=(0,-.9))),(788,dict(c='uau',g=(0,-.6))),(806,dict(c='feliz'))],728,876,U=.62,sem=1,olhar=[(728,(0,-.3,9.)),(786,(.4,-.2,8.4)),(806,(1.3,0,8.2)),(850,(1.8,-2,7.8))])
def M(Q,q):
    m=_M(); m.desenha(Q,q); z=5.17+.012*math.sin(q*.3)+3.2
    if q>=766: fiapos(Q,q,(0,-.04,9.60),1.3,9,2)
    if 766<=q<774: t=q-766; p=proj(q,(0,-.1,9.60))[0]; Q.estrela(float(p[0]),float(p[1]),300*(1-t/8),'#FFF6D0',1,t*8,8)
    if 728<=q<766: etiqueta(Q,q,736,766,'PESO',(0,-.2,8.9),-300,-150,100,'#FFFFFF')
    etiqueta(Q,q,789,824,'MOLA',(.55,-.15,8.17),-40,-330,110,'#FFFFFF')
    for s in (-1,1):
        p=proj(q,(s*1.36,-.12,8.10))[0]
        for q0,r in ((792,230),(814,320)):
            t=q-q0
            if 0<=t<10: Q.brilho(float(p[0]),float(p[1]),r*1.3,'#FFD080',.6*(1-t/10)); Q.estrela(float(p[0]),float(p[1]),r*(1-t/10),'#FFF0B0',1,t*7+s*10,7)
        if 792<=q: poeira(Q,q,(s*1.34,-.15,8.05),.30,814,8,vida=18,alfa=.8,cor=('#E8B060','#FFE0A0','#FFFFFF'),seed=s+2,prof=False)
    etiqueta(Q,q,828,874,'GANCHO',(1.16,-.15,8.10),-120,-270,100,'#FFFFFF'); etiqueta(Q,q,846,874,'TRILHO',(1.52,-.18,7.62),-300,190,100,'#FFFFFF')
# ---------------------------------------------------------------- N1
@uma
def _N():
    P=[]; 
    for i,(n,x,y) in enumerate((('riso3',-.52,.30),('ruiva',.05,.10),('riso2',.58,.32))): P.append(Ator2(n,(lambda x,y:(lambda q:(x,y,zloja(q))))(x,y),{867:dict(E=(-.36,-.05),D=(.36,-.05),ag=.12),888+i*3:dict(ag=.35,E=(-.42,-.30),D=(.42,-.30)),912+i*4:dict(ag=0,E=(-.47,.7),D=(.47,.7),s=-.04),934+i*5:dict(E=(-.62,-.60) if i==0 else (-.45,.5),D=(.62,-.62) if i else (.45,.5),s=0),944+i*5:dict(cab=6),956+i*4:dict(cab=-6,pula=.0),966+i*3:dict(cab=6)},[(867,'medo'),(888+i*3,('susto','grita','medo')[i]),(914+i*4,'uau'),(932+i*4,'feliz')],867,996,U=.58,sem=i+2))
    G=[]
    for k in range(5):
        for s in (-1,1):
            q0=int(np.interp(k*3.3,[zloja(q) for q in range(884,983)],list(range(884,983)))) if k*3.3<=zloja(982) else 978; n=GEN[(k*3+(s>0)*5)%len(GEN)]; G.append(Ator2(n,[(867,(s*2.35,-.05,k*3.3+.09))],{867:dict(v=-s*.05),q0-14:dict(v=-s*.14,s=-.04),q0-4:dict(E=(-.62,-.60),D=(.62,-.60),ag=.1,s=0),q0+6:dict(E=(-.72,-.52),D=(.52,-.66),pula=.15),q0+14:dict(pula=0,E=(-.55,-.66),D=(.72,-.50))},[(867,'neutro'),(q0-14,'uau'),(q0,'feliz')],867,996,U=.60,sem=k*2+(s>0)))
    return P,G
def N1(Q,q):
    P,G=_N(); pinta(Q,q,G+P); titulo(Q,q,872,928,'1857',xy=(540,400),t=230)
# ---------------------------------------------------------------- J1
@uma
def _J():
    T=turma(GEN,[(x,-31-1.2*(i%3)+(i%2)*.6,0) for i,x in enumerate(np.linspace(-4.2,4.2,8))],987,1072,[(987,['uau','susto'])],4,1.15,centro=(0,30),alvo=lambda q:(0,34,10+(q-987)*.8),apaga=.2); return T
def J1(Q,q):
    r=random.Random(2)
    for i in range(12): x=r.choice((-1,1))*r.uniform(8,34); y=r.uniform(-10,40); poeira(Q,q,(x,y-6,1.),7.5,992+int(r.uniform(0,26)),7,vida=30,alfa=.65,cor=('#B8A0B0','#E4D4DC','#FFFFFF'),vz=.6,seed=i)
    pinta(Q,q,_J()); t=q-1041
    for i in range(5):   # passaros
        a=q*.05+i; w=(-30+i*5+(q-987)*.42,20+i*3,34+3*math.sin(i*2.)+i); p,z,f=proj(q,w); k=f/z*1.3; g=.5+.5*math.sin(q*.7+i*1.7); z>1 and Q.pinta(lambda c:c.drawPath(cur([(float(p[0])-k,float(p[1])-k*.5*g),(float(p[0])-k*.4,float(p[1])-k*.25),(float(p[0]),float(p[1])),(float(p[0])+k*.4,float(p[1])-k*.25),(float(p[0])+k,float(p[1])-k*.5*g)]),S(max(3,k*.16),'#2E2840')))
    if 0<=t<16: p=proj(q,(0,34,72))[0]; Q.estrela(float(p[0]),float(p[1]),230*math.sin((t+.5)/16*math.pi),'#FFFFFF',1,t*4,4)
# ---------------------------------------------------------------- Z1
def celular(c,s,q):
    if q<1101: a=s.J['D']; c.save(); c.translate(float(a[0]),float(a[1])); c.rotate(-10); g=ret(-.10,-.22,.10,.14,.03); c.drawPath(g,F('#20222E')); c.drawPath(g,S(.030)); c.drawPath(ret(-.075,-.185,.075,.105,.015),F('#7AD0FF',1,gl((0,-.2),(0,.1),['#C8F0FF','#5AA8F0'],None))); c.drawPath(el(0,.0,.075,.075),F(TR)); c.restore()
TQ=lambda q:(.13,-.10,1.34)
@uma
def _Z():
    m=Ator2('moderna',[(1063,(-.56,.05,0))],{1063:dict(E=(-.42,.55),D=(.18,.44,-.24),cab=6,r=-6),1080:dict(cab=-4,E=(-.47,.7)),1097:dict(E=(-.62,-.45),D=(.62,-.35),ag=.32,inc=-9,v=.14,s=-.02,cab=0,ramp=3),1110:dict(r=38,ag=.05,inc=-3,E=(-.42,.55),D=(.40,.45)),1124:dict(cab=6),1134:dict(D=(.36,-.30),E=(-.42,.6),inc=2,cab=-4),1147:dict(D=(.55,-.45),inc=-5),1153:dict(wD=1,inc=6,ramp=3),1161:dict(wD=0,D=(.70,-.55),inc=-3),1172:dict(E=(-.50,.34),D=(.52,-.62),r=22,cab=5),1186:dict(cab=-5)},[(1063,dict(c='calmo',g=(.4,.8))),(1097,'susto'),(1112,dict(c='duvida',g=(.8,0))),(1126,dict(c='uau',g=(.8,0))),(1138,dict(c='sorri',g=(.8,0))),(1150,'feliz')],1063,1199,U=.62,sem=4,olhar=[(1063,(-.62,-.5,1.0)),(1097,(.78,0,1.6)),(1178,(1.5,-7,4.6))],frente=celular,liD=TQ)
    o=Ator2('otis',[(1090,(.78,.10,0))],{1090:dict(E=(-.47,.9),D=(.47,.9),pula=.45,ag=-.1),1099:dict(pula=0,ag=.4,ramp=4),1104:dict(ag=0,E=(-.50,.34),D=(.30,-.78),v=-.10,cab=-6),1114:dict(D=(.52,-.98),inc=-9,cab=7),1124:dict(D=(.30,-.76),inc=2,cab=0,r=-38),1132:dict(D=(.50,.40)),1141:dict(E=(-.34,.10),cab=4),1147:dict(E=(-.55,-.45),inc=5),1153:dict(wE=1,inc=-6,ramp=3),1161:dict(wE=0,E=(-.70,-.55),inc=3),1172:dict(E=(-.50,.34),D=(.50,.34),r=20,cab=-5,inc=-2),1186:dict(cab=5)},[(1090,'uau'),(1102,'sorri'),(1114,'feliz'),(1126,dict(c='sorri',g=(-.8,0))),(1140,'orgulho'),(1152,'feliz'),(1174,dict(c='sorri')),(1182,dict(c='sorri',o=('ponto','fecho'))),(1192,'feliz')],1090,1199,U=.64,sem=1,olhar=[(1090,None),(1101,(-1.3,-4,1.4)),(1124,(-.56,0,1.55)),(1176,(1.5,-7,4.6))],liE=TQ); return m,o
def Z1(Q,q):
    m,o=_Z(); m.desenha(Q,q)
    if q>=1093: o.desenha(Q,q); poeira(Q,q,(.78,-.05,.9),1.2,1094,15,vida=24,alfa=.85,cor=('#C8C0E8','#F0ECFF','#FFFFFF')); t=q-1094; p=proj(q,(.78,0,1.))[0]; (Q.estrela(float(p[0]),float(p[1]),440*(1-t/9),'#FFF6D0',1,t*7,8) if 0<=t<9 else None)
    exclama(Q,q,(-.56,0,2.05),1097,esc=1.); n=12+int((q-1063)*.36); parede(Q,q,(0,-.93,2.62),1.,lambda c:(liso(c,ret(-.30,-.13,.30,.13,.04),F('#1E1C2A'),.022),letra(c,'▲' if False else str(n),.06,0,.20,'#FFC840',esp=0),c.drawPath(pol([(-.20,.05),(-.10,.05),(-.15,-.06)]),F('#FFC840'))),(-.4,.4,-.2,.2),vol=False)
    t=q-1155
    if 0<=t<12: p=proj(q,(.13,-.12,1.36))[0]; Q.brilho(float(p[0]),float(p[1]),320,'#FFF0C0',.6*(1-t/12)); Q.estrela(float(p[0]),float(p[1]),300*(1-t/12),'#FFE070',1,t*6,8)
    titulo(Q,q,1155,1170,'TOCA AQUI!',xy=(540,270),t=110,cor='#FFFFFF')
    if 1182<=q<1192: p=proj(q,(.98,-.05,1.66))[0]; Q.estrela(float(p[0]),float(p[1]),90*math.sin((q-1181.5)/10*math.pi),'#FFFFFF',1,q*5,4)
