# pinta_tex.py : pinta a planta do elevador se desenhando (quadros de 318 a 372). Rodar com o python que tem skia, de dentro de motor/
import sys; sys.path[:0]=['.','../h4_otis']
from ajuda import *; import cena2d
for i in range(55):
    s=skia.Surface(864,624); c=s.getCanvas(); c.translate(432,312); c.scale(600,600); cena2d.planta(c,318+i); s.makeImageSnapshot().save('tex/planta_%02d.png'%i,skia.kPNG)
