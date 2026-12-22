# mundo.py : cenarios 3D da guerra contra os emus
from kit import *; import paisagem as L, natureza as N, plano, joias as JO
def rg(s): return np.random.default_rng(s)
TERRA=('#C9683A','#A84E2E','#E08A50','#8E4030')
TOM={'#F0A070':('#C27A48','#E0A066','#F2C68C','#FCE2B4'),'#D89058':('#A8703A','#CE9A54','#E8BE7C','#F8DCA4'),'#E08A5E':('#96402E','#BE5C3C','#DC8656','#F0AC74')}
def chao(tex='areia',tinta='#F0A070',esc=.22,mul=1.45,tam=900,longe=('#F0A878',60,700,.75),rastro=None):
    from refina import chao4; m=chao4('t',TOM[tinta],esc*4.6,neb=longe,rastro=rastro); n=60; r=np.linspace(-1,1,n); r=np.sign(r)*np.abs(r)**2.2*tam; X,Y=np.meshgrid(r,r); Z=np.zeros_like(X); D=np.hypot(X,Y); Z=np.where(D>40,np.sin(X*.02)*np.cos(Y*.017)*np.clip((D-40)/200,0,1)*3,0)
    V=np.c_[X.ravel(),Y.ravel(),Z.ravel()]; I=np.arange(n*n).reshape(n,n); F=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4); return malha('chao',V,F,m,V[F.ravel()][:,:2],liso=True)
def capim(area,n,seed=2,fora=None,t=(.05,.20)):
    r=rg(seed); P=np.c_[r.uniform(area[0],area[1],n),r.uniform(area[2],area[3],n),np.zeros(n)]
    if fora is not None: P=P[~fora(P[:,0],P[:,1])]
    import verde as VD; d=np.hypot(P[:,0],P[:,1]); return VD.capim(P,r.uniform(t[0]*1.5,t[1]*1.7,len(P))*np.clip(d/18,1,2.2),seed,n=(10,18) if len(P)<400 else (6,11))
def seixos(area,n,seed=3,t=(.015,.07),fora=None):
    r=rg(seed); P=np.c_[r.uniform(area[0],area[1],n),r.uniform(area[2],area[3],n),np.zeros(n)-.005]
    if fora is not None: P=P[~fora(P[:,0],P[:,1])]
    return pedras('seixos',P,r.uniform(*t,len(P))*r.uniform(.4,1,len(P)),seed,1,pal=['#B8623C','#D98A58','#8A4432','#E6AA78','#9C5A4A','#C87848'])
def base(ceu='ceu4_dia',rot=20,solf=4.6,cor='#FFE0B4',amb='#7C94F4',forca=.62,d=None,terra='#F0A070',rastro=None):
    mundo(ceu,amb=amb,forca=forca,rot=rot,chao='#C9724E'); sol(d or plano.SOL,solf,cor); chao(tinta=terra,rastro=rastro)
def longe(seed=1,cor=('#B0608A','#8C5A9A')):
    for i,(d,h) in enumerate(((900,60),(600,30))): L.serra(cor[i%2],d,h,0,360,seed+i)
    m=L.estrato('rocha_l','estratos_fogo',(.02,.05),neb=('#F2A884',80,700,.60))
    for x,y,r,h,s in ((-150,330,60,46,3),(170,420,80,60,5),(-330,260,50,40,8),(60,560,70,52,11)): L.mesa((x,y,-2),r,h,m,seed=s)
def matas(L_): [N.arvore(p,s,i+3) for i,(p,s) in enumerate(L_)]
def A():
    base(); longe(); seixos((-7,7,-5,14),2600,fora=None); capim((-26,26,3,60),900,fora=lambda x,y:np.abs(x)<1.6); capim((-9,9,-1,10),110,5,fora=lambda x,y:np.abs(x)<2.6,t=(.05,.13)); matas([((-6.2,13,0),1.5),((8,19,0),1.8),((-13,30,0),1.9),((3.4,40,0),1.8),((18,34,0),2.0)])
    N.cerca((-20,10.5,0),(-2.6,10.5,0)); N.cerca((3.0,10.5,0),(22,10.5,0),seed=4)
    for i,x in enumerate((-1.75,-1.05,1.05,1.75)): sacos(x)
    N.caixote((-.98,-.62,0),(.62,.46,.40),.12); JO.binoculo((-1.02,-.66,.405),(0,0,-.35),1.15); JO.cartucho((-.80,-.72,.405),s=1.); JO.cartucho((-.74,-.66,.405),s=1.); JO.cartucho((-.82,-.60,.437),(math.pi/2,0,.9),1.); JO.cartuchos((-.55,-.95,0),8,2,1.,.30); JO.cantil((-1.36,-.50,0),(0,.05,.3),1.15); JO.frente('seco',[(-2.0,-1.0,.5),(1.7,-1.4,.42),(1.9,-1.1,.6),(-1.75,-.75,.35),(.45,-1.5,.16)])
def sacos(x,y=.62,n=2):
    m=mtex('sacoN','lona',(2.2,2.2),rug=.95,tinta='#F2E2BC',cor_mul=1.6); r=rg(int(x*100)+999)
    for j in range(n):
        for i in range(2-j%2): o=caixa('saco',(.40,.26,.17),(x-.20*(1-j%2)+i*.40,y+r.uniform(-.02,.02),.085+j*.155),m,(r.uniform(-.05,.05),r.uniform(-.06,.06),r.uniform(-.10,.10)),bis=.075); caixa('costura',(.03,.20,.012),(x-.20*(1-j%2)+i*.40+.15,y,.170+j*.155),mat('cost','#B89A64',rug=.9),bis=.004)
def sacos_v2(x,y=.62,n=2):
    m=mtex('saco','saco',(1,1),rug=.95,tinta='#D9BE8C',cor_mul=1.5); r=rg(int(x*100)+999)
    for j in range(n):
        for i in range(2-j%2*0):
            o=pedras('saco',np.array([[x-.17+i*.34+(j%2)*.09,y+r.uniform(-.02,.02),j*.17]]),np.array([.20]),int(x*10)+50+i+j*3,2,pal=['#C9A870','#B8965E','#D6B884'],ach=(.44,.5),irr=(.10,.05)); 
def B():
    base(rot=60,terra='#D89058'); longe(4); bur=lambda x,y:(np.abs(x-.6)<1.5+.25*np.sin(y*2))&(y<3.4)|(np.hypot(x-.7,y-2.4)<1.25)
    N.trigo((-15,15,.2,26),42000,2,buraco=bur); N.trigo((-9,9,-5,.2),13000,5,buraco=lambda x,y:np.abs(x-.4)<2.2+.3*np.sin(y*3)); N.casa((-7.5,25,0),1.15,.25); N.cata((6.5,27,0),9.5,150,330,.06); matas([((13,30,0),2.1),((-15,31,0),2.0),((1.5,42,0),2.2)]); N.cerca((-16,21,0),(16,21,0)); seixos((-3,4,-5,4),900)
    JO.frente('trigo',[(2.3,-.9,.9),(2.6,-.5,1.0),(2.2,-.4,.9),(-.4,-1.2,.35)]); [JO.flor((x,y,0),1.1,'#E8524A',i) for i,(x,y) in enumerate(((.05,-.3),(.22,-.1),(1.5,.4),(1.7,.1),(-.3,.3)))]
def C():
    base(rot=130); longe(7); seixos((-7,7,-6,12),2200); capim((-26,26,6,60),800); matas([((-5.6,11,0),1.6),((6.8,14,0),1.7),((14,26,0),2)]); barraca((-3.0,5.2,0)); barraca((3.4,6.0,0),-.2); N.cerca((-20,16,0),(20,16,0))
    for i,(x,q) in enumerate(((-1.05,360),(1.05,371))): v=N.metralha((x,.10,0),math.pi,s=1.25); N.cai(v,q,3.6)
    r=rg(4); k=0
    for fila,(y,n) in enumerate(((2.1,6),(2.75,7),(3.4,8))):
        for i in range(n):
            for a in range(4-fila%2):
                if abs((i-(n-1)/2)*.86)<.6 and fila==0: continue
                v=N.caixote(((i-(n-1)/2)*.86+r.uniform(-.03,.03),y+r.uniform(-.04,.04),a*.44),rot=r.uniform(-.06,.06)); N.cai(v,398+a*5+int(abs(i-n/2)*1.5)+fila*3,3.2+a*.5,a*.44,8); k+=1
    N.caixote((-2.15,-1.3,0),(.70,.46,.40),-.2); JO.lampiao((-2.12,-1.32,.405),s=1.15); N.caixote((1.75,-1.6,0),(.62,.46,.38),.25); JO.chapeu((1.75,-1.62,.385),(0,0,.4),1.1); JO.cartuchos((1.2,-1.4,0),10,5,1.15,.4); JO.cantil((-1.62,-1.1,0),(0,0,.2),1.1)
def barraca(p,rot=.15):
    v=vazio('b',p); v.rotation_euler=(0,0,rot); m=mtex('lona','lona',(.5,.5),rug=.95,tinta='#E8D8A8',cor_mul=1.25); e=mat('dentro','#4A2E34',rug=.95); w,l,h=1.5,1.9,2.2
    malha('lona',[(-w,-l,0),(0,-l,h),(0,l,h),(-w,l,0),(w,-l,0),(w,l,0)],[(0,1,2,3),(1,4,5,2)],m,[(0,0),(0,2.6),(3.8,2.6),(3.8,0),(0,2.6),(0,0),(3.8,0),(3.8,2.6)],pai=v); malha('f',[(-w,l,0),(w,l,0),(0,l,h)],[(0,1,2)],e,pai=v)
    for s in (-1,1): malha('aba',[(0,-l,h),(s*w,-l,0),(s*.55,-l-.25,0)],[(0,1,2)],m,[(1,2),(0,0),(1,0)],pai=v); tubo('corda',[(s*w,-l,0.02),(s*(w+.5),-l-.6,0)],.012,mat('corda','#C9AE7A'),6,v)
    tubo('pau',[(0,-l,0),(0,-l,h+.25)],.035,mat('pau','#7A4A30'),8,v)
def Dc():
    base(rot=200); longe(9); seixos((-8,8,-4,20),3400); capim((-30,30,5,70),1100,fora=lambda x,y:(np.abs(x)<4)&(y<14)); matas([((-9,20,0),1.8),((9.5,25,0),2.0),((-3,46,0),2.1),((20,42,0),2.2),((-24,38,0),2.1),((4,-9,0),1.7),((-5,-12,0),1.9),((-1,-22,0),2.0)]); [sacos(x,1.08) for x in (-1.0,-.4,.4,1.0)]; N.metralha((0,.55,.36),0,s=1.25,tripe=True); N.caixote((.95,.45,0),rot=.3); N.caixote((1.15,.2,0),rot=-.2); mesa_=caixa('apoio',(.75,.62,.36),(0,.55,.18),mtex('cx2','tabuado9',(1.1,1.1),alt='tabuado9_alt',tinta='#C8B27A',cor_mul=2.0)); N.cerca((-24,30,0),(24,30,0)); capim((-9,9,-16,-3),60,8)
    JO.cartuchos((.35,1.15,0),26,7,1.05,.62); JO.cartuchos((-.5,1.3,0),16,8,1.05,.5); JO.chapeu((1.0,1.45,.02),(0,.08,.5),1.05); JO.binoculo((-1.02,.98,.36),(0,0,.4),1.1)
D=Dc
def K():
    base(rot=130); longe(7); seixos((-7,7,-6,12),2200); capim((-26,26,7,60),800); matas([((-6.6,13,0),1.7),((7.4,16,0),1.8),((14,28,0),2)]); N.cerca((-20,18,0),(20,18,0)); barraca((-3.9,8,0)); v,k,rs=N.caminhao('#E8402E',arma=False)
    def pos(q):
        t=min(max((q-684)/38,0),1); e=1-(1-t)**3; x=-11+11.4*e; d=max(0,q-722); s=math.exp(-d*.16); b=.05*s*math.sin(d*.9) if q>722 else .02*math.sin(q*1.7)*(1-t); b2=-.12*math.exp(-(q-737)*.20)*math.cos((q-737)*.75) if q>=737 else 0
        return x,2.6,0,b+b2,(.05*s*math.sin(d*.6) if q>722 else -.02*(1-t))-(b2*.35)
    N.move_cam(v,k,rs,pos,641,776); g=N.metralha((-1.0,0,1.03),-math.pi/2,k,1.05); N.cai(g,727,4.2,1.03,10)
    JO.cantil((1.35,-.7,0),(0,0,-.3),1.15); JO.cartuchos((.6,-.7,0),12,3,1.1,.5); N.caixote((-2.7,-1.4,0),(.7,.5,.42),.2); JO.lampiao((-2.68,-1.42,.42),s=1.15); JO.frente('seco',[(-3.4,-2.2,.55),(1.9,-.8,.4),(-1.9,-2.6,.35),(2.3,-.3,.5)])
def G():
    base(rot=60); longe(12); r=rg(5); x0,x1=-14,62; seixos((x0,x1,-7,9),6500,t=(.02,.09)); capim((x0-20,x1+30,5,70),2400,fora=None); capim((x0,x1,-3.4,-1.9),130,4,t=(.05,.16)); capim((x0,x1,2.6,5),260,6,t=(.06,.2))
    for i in range(15): N.arvore((x0-6+i*6.1+r.uniform(-1.5,1.5),r.uniform(9,32),0),r.uniform(1.4,2.2),i)
    N.cerca((x0-10,7.4,0),(x1+20,7.4,0)); mt=mat('trilha','#B4603A',rug=.98); 
    for s in (-.78,.78): caixa('trilha',(x1-x0,.30,.012),((x0+x1)/2,s,.002),mt,bis=0)
    v,k,rs=N.caminhao('#E8402E',arma=True)
    def pos(q): t=q/30.; f=min(1,max(0,(q-845)/20)); a=.022+.05*f; return plano.xg(q),0,.0,a*(math.sin(t*17)+.6*math.sin(t*29+1)),a*.42*math.sin(t*21+.5)
    N.move_cam(v,k,rs,pos,768,956)
    JO.frente('seco',[(x0+i*1.45+r.uniform(-.5,.5),-4.6+r.uniform(-.7,.5),r.uniform(.28,.62)) for i in range(50)],9)
def I():
    base('ceu4_por',rot=0,solf=4.0,cor='#FFC08A',amb='#8A6AD0',forca=.75,d=plano.CLIPES['I']['sol'],terra='#E08A5E'); longe(15,('#A24E7E','#7A4A90')); seixos((-7,7,-4,30),3000); capim((-30,30,2,80),1300,fora=lambda x,y:np.abs(x)<2.2); matas([((-5.0,9,0),1.7),((7.5,17,0),2.0),((-12,28,0),2.1),((14,40,0),2.2)]); N.cerca((-3.0,3,0),(-3.4,40,0)); N.cerca((3.2,3,0),(3.6,40,0),seed=8); mt=mat('trilha','#A85238',rug=.98)
    for s in (-.6,.6): caixa('trilha',(.28,90,.012),(s,40,.002),mt,bis=0)
    JO.chapeu((.92,-1.95,.0),(0,.06,.6),1.15); JO.cartuchos((.62,-1.75,0),7,4,1.1,.25); JO.frente('seco',[(1.35,-1.6,.42),(1.5,-1.2,.55),(-1.6,-1.7,.45),(-1.9,-1.2,.6),(.2,-2.1,.14)])
def J():
    base(rot=60,terra='#D89058'); longe(4); N.trigo((-15,15,3.6,24),36000,2); seixos((-7,7,-6,4),2300); capim((-9,9,-3,3.4),60,6,fora=lambda x,y:np.abs(x)<3.2); matas([((-9,22,0),2.0),((10,25,0),2.1)]); N.casa((-9,30,0),1.1,.2)
    m=mtex('mad_p','tabuado9',(.5,.5),alt='tabuado9_alt',fb=.6,rug=.9,tinta='#E8C48C',cor_mul=1.7); m2=mtex('pau_p','dormente',(1,1),alt='dormente_alt',rug=.9,tinta='#C89A72'); e=mat('quadro','#27433A',rug=.9)
    for s in (-1,1): caixa('poste',(.18,.18,3.75),(s*1.72,2.12,1.85),m2)
    caixa('placa',(3.4,.12,1.75),(0,2.0,2.62),m,eixo=0,bis=.02); caixa('lousa',(3.05,.05,1.42),(0,1.93,2.62),e); 
    for a,b in (((3.62,.17,.14),(0,1.95,3.50)),((3.62,.17,.14),(0,1.95,1.74)),((.14,.17,1.9),(-1.74,1.95,2.62)),((.14,.17,1.9),(1.74,1.95,2.62)),((.05,.03,1.36),(0,1.90,2.62))): caixa('mold',a,b,m2,bis=.02)
    N.caixote((-1.95,-1.5,0),(.66,.48,.42),.15); JO.medalha((-1.98,-1.58,.45),(-.12,0,.2),1.25); JO.cartuchos((-1.3,-1.6,0),8,6,1.15,.35); JO.frente('trigo',[(2.2,-1.9,.8),(2.5,-1.5,.95),(-2.7,-1.0,.9),(2.05,-1.4,.6)])