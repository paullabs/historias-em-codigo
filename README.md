# Histórias em código

Material grátis do vídeo do canal [LABS](https://www.youtube.com/@canal-labs) sobre animação com o Claude, sem gerador de vídeo e sem comprar crédito.

![A história do Otis](docs/img/otis.jpg)
![A guerra dos emus](docs/img/emus.jpg)

| O que você quer | Link |
|---|---|
| **Copiar os 15 prompts do vídeo** | [página com botão de copiar](https://paullabs.github.io/historias-em-codigo/) ou [PROMPTS.md](PROMPTS.md) |
| **A skill**, com o visual do Otis e dos emus pronto | [como instalar](#instalar-a-skill) |
| **O gráfico de movimento** | [abrir o editor](https://paullabs.github.io/historias-em-codigo/editor-de-curvas/) · [guia para o Claude](docs/movimento.md) |
| **Baixar tudo**, sem GitHub | [última versão](https://github.com/paullabs/historias-em-codigo/releases/latest) |

## Dois caminhos

- **Em C++, com os prompts.** É o passo a passo do vídeo: leve, e você copia o estilo que quiser. O Claude escreve o desenho do zero.
- **Com a skill.** Personagem 2D em mundo 3D, como no Otis e nos emus. O cenário é feito no **Blender**, também por código e também de graça. Vem com 37 personagens, 20 expressões, cenários, câmera, legenda, música e duas histórias inteiras para estudar.

![Personagens](docs/img/elenco.jpg)

## Instalar a skill

Precisa do Claude com um plano pago e de um computador com placa de vídeo razoável. Mac com chip da Apple serve.

**Jeito fácil.** Na aba Code do aplicativo do Claude, abra a pasta do seu canal e cole:

```text
Instala a skill deste repositório: https://github.com/paullabs/historias-em-codigo. Confere se o meu computador tem o Blender 5, o FFmpeg e o Python. O que faltar, me explica e instala com a minha permissão. No fim, roda o teste da história simples e me mostra a imagem.
```

**Por comando**, no Claude Code:

```bash
claude plugin marketplace add paullabs/historias-em-codigo
```

```bash
claude plugin install historias-em-codigo@historias-em-codigo --scope user
```

Depois de instalar, feche e abra o Claude.

## Usar

Peça em português:

```text
Usa a skill historias-em-codigo. Acha 5 histórias reais e absurdas do Brasil, com a fonte de cada uma, para um short de 40 segundos. Eu escolho uma.
```

Ele escreve o roteiro, espera você gravar a voz, monta as cenas, mostra provas em imagem e só então renderiza. Mudou de ideia sobre uma cena? Ele refaz só ela.

Quem prefere o terminal:

```bash
python3 skills/historias-em-codigo/historia.py
```

## Quanto demora

Num MacBook com chip da Apple, uma prova de seis quadros levou meio minuto, e um rascunho de 9 segundos levou 3 minutos. Um vídeo final de 40 segundos pode levar uma hora ou mais, conforme o computador. Feche os outros programas pesados. O render continua de onde parou.

Testado no Mac. O comando foi escrito para funcionar também no Windows e no Linux, mas ainda não foi testado neles. Deu erro? Copie a mensagem e mande para o Claude, ou abra uma [issue](https://github.com/paullabs/historias-em-codigo/issues).

## Crédito e respeito

O estilo é inspirado em canais de história com boneco 2D em mundo 3D, como o [Ricks Clips](https://www.youtube.com/@RicksClips3000). Aqui não há vídeo, quadro, áudio nem personagem deles. Faça o mesmo: aprenda com o estilo e conte histórias suas.

Uso livre para os seus vídeos, inclusive com monetização. Não pode ser vendido. Veja a [LICENSE](LICENSE).
