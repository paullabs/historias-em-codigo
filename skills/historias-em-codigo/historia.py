#!/usr/bin/env python3
"""historia.py: um comando para tudo. Funciona no Mac, no Windows e no Linux.

  verificar                               confere Blender, FFmpeg e as bibliotecas do Python
  nova PASTA [--de simples|otis|emus]     cria uma historia a partir de um modelo pronto
  voz PASTA GRAVACAO.m4a                  trata a sua voz e acha o segundo de cada palavra (legenda e boca)
  som PASTA                               musica e efeitos por codigo, com a voz por cima
  prova PASTA CENA:quadro,quadro ...      alguns quadros, rapido, numa folha (antes de renderizar tudo)
  rascunho PASTA                          o filme inteiro com metade do tamanho
  final PASTA [--so CENA,CENA]            1080 x 1920. --so refaz apenas essas cenas
  medir PASTA                             confere se a camera nunca para

Opcoes: --saida ARQUIVO.mp4   --processos N   --limpo (sem legenda e sem som)
O render continua de onde parou: se cair, e so rodar de novo."""
import argparse,glob,importlib.util,os,re,shutil,subprocess as sp,sys,time
A=os.path.dirname(os.path.abspath(__file__)); M=os.path.join(A,'motor')
sys.stdout.reconfigure(encoding='utf-8',errors='replace')

def blender():
    c=[os.environ.get('BLENDER'),shutil.which('blender'),'/Applications/Blender.app/Contents/MacOS/Blender',os.path.expanduser('~/Applications/Blender.app/Contents/MacOS/Blender')]
    c+=sorted(glob.glob('C:/Program Files/Blender Foundation/*/blender.exe'),reverse=True)+['/snap/bin/blender']
    return next((x for x in c if x and os.path.exists(x)),None)

def verificar(_):
    ok=True
    def diz(b,nome,como=''):
        nonlocal ok; ok&=b; print(('ok     ' if b else 'FALTA  ')+nome+('' if b else '  ->  '+como))
    diz(sys.version_info>=(3,10),f'Python {sys.version.split()[0]}','instale o Python 3.10 ou mais novo (python.org)')
    b=blender(); v=''
    if b: v=(re.search(r'Blender (\d+\.\d+)',sp.run([b,'--version'],capture_output=True,text=True).stdout) or [0,'0'])[1]
    diz(bool(b) and float(v)>=5.0,f'Blender {v}','instale o Blender 5 ou mais novo, gratis (blender.org/download). Em outra pasta? Defina a variavel BLENDER')
    diz(bool(shutil.which('ffmpeg')),'FFmpeg','Mac: brew install ffmpeg | Windows: winget install ffmpeg | Linux: apt install ffmpeg')
    for m,p in (('skia','skia-python'),('numpy','numpy'),('scipy','scipy'),('cv2','opencv-python'),('soundfile','soundfile'),('PIL','pillow')): diz(importlib.util.find_spec(m) is not None,p,f'"{sys.executable}" -m pip install -r "{os.path.join(M,"requirements.txt")}"')
    if not importlib.util.find_spec('faster_whisper') and not shutil.which('mlx_whisper'): print('aviso  faster-whisper: so faz falta no comando voz')
    livre=shutil.disk_usage(A).free/1e9; print(f'disco  {livre:.0f} GB livres (um filme de 40 s usa perto de 5 GB enquanto renderiza)'); return 0 if ok else 1

def pasta(h):
    h=os.path.abspath(h)
    if not os.path.exists(os.path.join(h,'plano.py')): sys.exit(f'Nao achei {h}/plano.py. Crie com: historia.py nova {h}')
    return h
def cenas(h):
    r=sp.run([sys.executable,'-c','import sys;sys.path[:0]=sys.argv[1:3];import plano\nfor c,p in plano.CLIPES.items():print(c,*p["q"])',M,h],capture_output=True,text=True,encoding='utf-8')
    if r.returncode: sys.exit('Erro no plano.py:\n'+r.stderr[-1500:])
    return {l.split()[0]:tuple(map(int,l.split()[1:3])) for l in r.stdout.splitlines() if l.strip()}
def roda(c,**k): return sp.run(list(map(str,c)),cwd=M,**k)
def placas(h,c,qs,sai,esc,am):
    """cenario 3D da cena c. Refaz sozinho o quadro que sair com material preto."""
    log=os.path.join(sai,f'_{c}.txt'); os.makedirs(sai,exist_ok=True)
    for vez in range(5):
        with open(log,'w',encoding='utf-8') as f: r=roda([blender(),'-b','--factory-startup','-P','cena3.py','--',h,c,os.path.join(sai,c),esc,am,qs],stdout=f,stderr=sp.STDOUT,stdin=sp.DEVNULL)
        t=open(log,encoding='utf-8',errors='replace').read()
        if re.search(r'^\w*Error',t,re.M) or r.returncode: sys.exit(f'Erro no cenario da cena {c}:\n'+t[-1800:])
        r=roda([sys.executable,'ruins.py',sai,c,'--apaga'],capture_output=True,text=True).stdout
        if r.split()[:1]==['0']: return
        print(f'   {c}: refazendo quadro com defeito ({r.strip()[:60]})')
def nova(a):
    m=os.path.join(A,'modelos',a.de); d=os.path.abspath(a.pasta)
    if os.path.exists(d): sys.exit(f'{d} ja existe. Escolha outro nome.')
    shutil.copytree(m,d,ignore=shutil.ignore_patterns('__pycache__','_*')); print(f'criada: {d}\nedite nesta ordem: roteiro.tsv, plano.py (camera), mundo.py (lugares), cena2d.py (personagens), som/cena.py')
def prova(a):
    import cv2,numpy as np
    h=pasta(a.pasta); C=cenas(h); sai=os.path.join(h,'_prova'); shutil.rmtree(sai,ignore_errors=True); I=[]
    for p in a.itens or [f'{c}:{(x+y)//2}' for c,(x,y) in C.items()]:
        c,q=p.split(':'); t=time.time(); placas(h,c,q,sai,40,6); r=roda([sys.executable,'compoe.py',h,c,q,'.5',sai,os.path.join(sai,'k'),a.processos],capture_output=True,text=True)
        if r.returncode: sys.exit(r.stdout[-1500:]+r.stderr[-1500:])
        print(f'   cena {c}: {time.time()-t:.0f} s'); I+=[(c,x) for x in q.split(',')]
    F=[]
    for c,q in I: im=cv2.imread(os.path.join(sai,'k',c,f'q{int(q):04d}.jpg')); im=cv2.resize(im,(360,640),interpolation=cv2.INTER_AREA); cv2.putText(im,f'{c} {q}',(8,26),0,.7,(0,0,0),4); cv2.putText(im,f'{c} {q}',(8,26),0,.7,(255,255,255),1); F.append(im)
    n=min(6,len(F)); F+=[np.zeros_like(F[0])]*(-len(F)%n); o=os.path.join(h,'prova.jpg'); cv2.imwrite(o,np.vstack([np.hstack(F[i:i+n]) for i in range(0,len(F),n)])); print('folha:',o)
def filme(a,esc,am,fator,nome):
    h=pasta(a.pasta); C=cenas(h); sai=os.path.join(h,'_'+nome); k=os.path.join(sai,'k'); so=a.so.split(',') if a.so else []
    for c in so:
        if c not in C: sys.exit(f'Cena {c} nao existe. Tem: {", ".join(C)}')
        shutil.rmtree(os.path.join(sai,c),ignore_errors=True)
    for c,(x,y) in C.items():
        t=time.time(); placas(h,c,f'{x}-{y}',sai,esc,am); r=roda([sys.executable,'compoe.py',h,c,'tudo',fator,sai,k,a.processos],capture_output=True,text=True)
        if r.returncode: sys.exit(f'Erro nos personagens da cena {c}:\n'+r.stdout[-1500:]+r.stderr[-1500:])
        print(f'   cena {c} ({y-x+1} quadros): {time.time()-t:.0f} s',flush=True)
    o=os.path.abspath(a.saida) if a.saida else os.path.join(h,os.path.basename(h)+('-rascunho' if nome=='rascunho' else '')+'.mp4'); c=[sys.executable,'monta.py',h,k,o,'--esc',fator]
    if a.limpo: c+=['--limpo','--sem-som']
    elif not os.path.exists(os.path.join(h,'som','mix.wav')): c+=['--sem-som']; print('   sem som/mix.wav: o filme sai mudo. Rode antes: historia.py som')
    if roda(c).returncode: sys.exit('Erro na montagem.')
    print('pronto:',o)
def main():
    p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('acao',choices='verificar nova voz som prova rascunho final medir'.split()); p.add_argument('pasta',nargs='?'); p.add_argument('itens',nargs='*'); p.add_argument('--de',default='simples',choices=('simples','otis','emus')); p.add_argument('--so'); p.add_argument('--saida'); p.add_argument('--limpo',action='store_true'); p.add_argument('--processos',type=int,default=max(2,min(8,(os.cpu_count() or 4)-2))); a=p.parse_args()
    if a.acao=='verificar': return verificar(a)
    if not a.pasta: p.error('falta a pasta da historia')
    if a.acao=='nova': return nova(a)
    if a.acao in ('prova','rascunho','final') and not blender(): sys.exit('Nao achei o Blender. Rode: historia.py verificar')
    if a.acao=='voz':
        if not a.itens: p.error('falta o arquivo da gravacao')
        return roda([sys.executable,'voz.py',pasta(a.pasta),os.path.abspath(a.itens[0])]).returncode
    if a.acao=='som': return roda([sys.executable,'som/som.py',pasta(a.pasta)]).returncode
    if a.acao=='medir': return roda([sys.executable,'continua.py',pasta(a.pasta)]).returncode
    if a.acao=='prova': return prova(a)
    return filme(a,50,8,.5,'rascunho') if a.acao=='rascunho' else filme(a,75,16,1,'final')
if __name__=='__main__': sys.exit(main())
