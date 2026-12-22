import math   # altura da carga no armazem (usada no cenario e nos personagens)
def zB(q):
    if q<266: return 3.2+.012*math.sin(q*.5)*(q-126)/140
    return max(.16,3.2-.0085*(q-266)**2*.9)
