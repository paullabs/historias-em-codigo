# Peças prontas

Antes de criar, procure aqui. Os três modelos (`modelos/simples`, `modelos/otis`, `modelos/emus`) mostram cada peça em uso: procure o nome com `grep`.

## Personagens (`cena2d.py`)

![elenco](elenco.jpg)

```python
from ajuda import *
from ator25 import Ator2 as Ator, turma

a = Ator('otis',                      # nome no elenco
         [(0, (0, 0)), (60, (2, 0))], # caminho em metros: (quadro, (x, y[, z])). Anda sozinho, com passo certo
         {0: dict(E=(-.42, .9), D=(.42, .9)), 40: dict(D=(.7, -.6), inc=-4)},   # gestos
         [(0, 'neutro'), (40, 'grita')],                                        # expressões
         0, 120, U=.62, olhar=[(0, None), (35, (3, 5, 2))])
pinta(Q, q, [a])                      # desenha, do mais longe para o mais perto
```

| Gesto | O que faz |
|---|---|
| `E`, `D` | mão esquerda e direita: (para fora, altura). Altura negativa sobe. `(.42, .9)` é o braço solto; `(.7, -.6)` é a mão no alto. Três números = (fora, frente, cima) |
| `r` | para onde o corpo vira, em graus: 0 = câmera, 90 = direita, 180 = de costas |
| `inc`, `fr`, `to` | tomba de lado, inclina para a frente, torce o peito |
| `cab`, `v`, `s` | cabeça: inclina, vira, sobe |
| `ag`, `pula` | agacha (0 a 1) e pula (altura em cabeças) |
| `ramp` | em quantos quadros o gesto chega (padrão 5) |

Outras opções do `Ator`: `treme` (medo), `frente` e `tras` (função que desenha um objeto na mão), `liE` e `liD` (prende a mão num ponto do mundo), `base` (anda dentro de algo que se move, como um caminhão), `apaga` (recua a cor de figurante), `fala=(q0, q1)` com expressão `fala` ou `grita` (a boca segue a voz).

**Expressões:** neutro, calmo, feliz, sorri, orgulho, esperto, bravo, furia, grita, susto, medo, triste, cansado, duvida, foco, uau, bico, confuso, fala, ordem. Para combinar peças: `dict(c='bravo', b='dentes')` dá sobrancelha de bravo com boca feliz.

![expressões](expressoes.jpg)

**Personagem novo:** some ao elenco, no começo do `cena2d.py`, sem mexer no motor:

```python
import elenco
from bonecos import EL, D, terno
EL['inventora'] = D(EL['ruiva'], roupa=lambda *a: terno(*a, cor=('#FFD868', '#F2B32E', '#C98A18', '#80520C')))
# cores: brilho, cor principal, sombra, contorno interno
```

Roupas: `terno`, `casaca`, `casaca_v`, `simples`, `macacao`, `avental`, `listra`, `vestido`, `farda`, `unif`. Chapéus: `coco`, `cartola`, `aba`, `slouch`, `panama`, `palheta`, `plana`, `quepe`, `touca`, `coque`.

**Multidão:** `turma(nomes, posicoes, q0, q1, expressoes, festa=(q0, q1), centro=(0, 0))`. Cada pessoa tem ritmo próprio, e quem taparia a lente sai sozinho.

**Bichos:** `Emu` e `bando`, em `bicho.py`. Para outro bicho, use o emu como molde.

## Efeitos 2D

| Função | O que faz |
|---|---|
| `titulo(Q, q, q0, q1, 'BUM!', P=(x, y, z))` | palavra grande que salta. Com `xy=(540, 420)`, fica presa na tela |
| `exclama(Q, q, P, q0, txt='!')` | susto ou dúvida em cima de alguém |
| `poeira(Q, q, P, tamanho, q0)` | poeira do chão, passo, queda |
| `confete`, `moedas`, `lagrimas`, `suor` | comemoração, dinheiro, choro, nervoso |
| `Q.estrela(x, y, raio, cor)` | impacto |
| `parede(Q, q, P, U, desenho, caixa)` | desenho colado numa parede, que acompanha a perspectiva |

## Lugares e objetos 3D (`mundo.py`)

| De onde | O que tem |
|---|---|
| `kit` | `mundo` (céu), `sol`, `luz`, `caixa`, `cil`, `torno`, `tubo`, `varre`, `malha`, `mat` (cor), `mtex` (textura) |
| `paisagem` | `mesa` (montanha de topo reto), `serra`, `estrato`, `pluma` (fumaça), `passaros` |
| `natureza` | `arvore`, `trigo`, `cerca`, `casa`, `cata` (cata-vento), `caixote`, `metralha`, `caminhao` + `move_cam`, `cai` (objeto que cai e quica) |
| `verde` | `capim`, `copa`, `galho`, com vento |
| `interior` | `galeria`, `quadros`, `moldura`, `porta`, `banco`, `cama`, `bau`, `corda` |
| `industria` | `palacio` (salão de ferro e vidro), `elevador`, `palco`, `barril`, `predio` |
| `paris` | telhados, ruas e a torre |
| `joias` | objetos detalhados para perto da lente: `binoculo`, `lampiao`, `cantil`, `chapeu`, `medalha`, `relogio`, `chave`, `cadeado`, `engrenagem`, `helice`, `lupa`, `moedas`, `camera_antiga`, `rolo_corda`, `flor`, `frente` (mato perto da lente) |
| `pecas3` | `letreiro` (letra em 3D), `tela` (desenho animado num quadro), `corda` |

Céus em `motor/tex`: `ceu4_dia`, `ceu4_por` (pôr do sol), `ceu4_noite`, `ceu4_ny`, `ceu4_paris`. As texturas são os arquivos `.webp` da mesma pasta, usadas pelo nome sem extensão.

**Objeto que se mexe:** `chaves(objeto, 'location', [(quadro, (x, y, z)), ...])`. Veja o caminhão, em `modelos/emus/mundo.py`.

## Câmera e troca de cena (`plano.py`)

`E(quadro, posicao, alvo, lente, curva, giro)`. Curvas: `pico` (padrão), `suave`, `freio`, `arr`, `geo`, `ease`, `chicote`. `segue` faz a câmera acompanhar algo que anda.

`EMENDAS = [('A', 'B', quadro, (direção x, direção y), 'objeto')]`. De lado: `tronco`, `tronco2`, `trigo`, `caixotes`, `sacos`, `barris`, `coluna`, `cortina`, `trelica`, `poste`. De cima para baixo: `viga`, `tijolo`.

## Som (`som/cena.py`)

Efeitos em `motor/som/sons.py` e instrumentos em `motor/sint.py`: `baque`, `passo`, `madeira`, `tinido`, `pop`, `estalo`, `vento`, `motor`, `aplauso`, `viva`, `vapor`, `assobio_cai`, e `pizz`, `baixo`, `banjo`, `assobio`, `fagote`, `metal_`, `celesta`, `arco`, `bumbo`, `caixa_`, `timpano`.
