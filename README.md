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

Os dois são em **C++**, no seu computador, de graça e sem Blender.

- **Com os prompts.** É o passo a passo do vídeo: você copia o estilo que quiser e o Claude escreve o desenho do zero.
- **Com a skill.** O visual do Otis e dos emus já pronto: personagem 2D em mundo 3D. Vem com o motor, 37 personagens, 20 expressões, cenários, câmera, legenda, música e duas histórias inteiras para estudar.

![Personagens](docs/img/elenco.jpg)

## Instalar a skill

Precisa do Claude com um plano pago, de um compilador de C++ e do FFmpeg. O compilador e o FFmpeg são grátis. Não precisa de placa de vídeo.

**Jeito fácil.** Na aba Code do aplicativo do Claude, abra a pasta do seu canal e cole:

```text
Instala a skill deste repositório: https://github.com/paullabs/historias-em-codigo. Confere se o meu computador tem um compilador de C++ e o FFmpeg. O que faltar, me explica e instala com a minha permissão. No fim, roda o teste da história simples e me mostra a imagem.
```

**Por comando**, no Claude Code:

```bash
claude plugin marketplace add paullabs/historias-em-codigo
```

```bash
claude plugin install historias-em-codigo@historias-em-codigo --scope user
```

Depois de instalar, feche e abra o Claude.

**Baixou antes de 24/12/2026?** Aquela versão usava Python e Blender. Baixe de novo: esta é toda em C++, faz as mesmas imagens e não precisa de nenhum dos dois.

## Usar

Peça em português:

```text
Usa a skill historias-em-codigo. Acha 5 histórias reais e absurdas do Brasil, com a fonte de cada uma, para um short de 40 segundos. Eu escolho uma.
```

Ele escreve o roteiro, espera você gravar a voz, monta as cenas, mostra provas em imagem e só então renderiza. Mudou de ideia sobre uma cena? Ele refaz só ela.

Quem prefere o terminal:

```bash
skills/historias-em-codigo/historia.sh
```

## Quanto demora

Num MacBook Pro com chip M5 Pro, uma prova de seis quadros leva uns 10 segundos, e o rascunho de um vídeo de 40 segundos leva perto de 8 minutos. O final em 1080 × 1920 leva de 2 a 4 segundos por quadro, ou seja, de 40 minutos a 1 hora e 20 num vídeo de 40 segundos. Num computador mais simples, demora mais. Feche os outros programas pesados. O render continua de onde parou.

Testado no Mac e no Windows 11 (g++ 16.2 do WinLibs). O comando foi escrito para funcionar também no Linux, mas ainda não foi testado nele. Deu erro? Copie a mensagem e mande para o Claude, ou abra uma [issue](https://github.com/paullabs/historias-em-codigo/issues).

## Crédito e respeito

O estilo é inspirado em canais de história com boneco 2D em mundo 3D, como o [Ricks Clips](https://www.youtube.com/@RicksClips3000). Aqui não há vídeo, quadro, áudio nem personagem deles. Faça o mesmo: aprenda com o estilo e conte histórias suas.

Uso livre para os seus vídeos, inclusive com monetização. Não pode ser vendido. Veja a [LICENSE](LICENSE).
