# Os 15 prompts do vídeo

Na ordem em que aparecem. O botão de copiar fica no canto de cada caixa. Também estão numa [página com botões grandes](https://paullabs.github.io/historias-em-codigo/), boa para o celular.

> Aqui o Claude escreve o desenho do zero, em C++, na aba Code, dentro da pasta do seu canal. Para sair direto com o visual do Otis e dos emus, use a [skill](README.md), que também é em C++.

## Passo 1: Preparar o computador

**1. Preparar o computador**

```text
Verifica se o meu computador tem um compilador de C++ e o FFmpeg. Se não tiver, instala para mim e faz um teste.
```

## Passo 2: Copiar o estilo

**2. Medir o estilo**

```text
Extraia os quadros desse vídeo com o FFmpeg. Analisa as cores, os traços, a luz, a câmera e o tempo de cada corte. Me entrega tudo em números e salva em um arquivo chamado estilo.
```

Antes, coloque três vídeos do canal que você escolheu dentro da pasta. No lugar de "desse vídeo", você pode dizer o nome do arquivo.

## Passo 3: Acertar o traço

**3. Um quadro só**

```text
Seguindo o arquivo estilo, desenha um quadro em C++, com personagens e cenários originais. Coloca lado a lado com o quadro da referência e me fala o que está diferente.
```

Quer deixar a luz igual à do desenho? Acrescente: usa toon shading.

**4. Guardar o visual**

```text
Aprovado. Salva esse visual e cria uma biblioteca com cada personagem e cada objeto num arquivo separado.
```

## Passo 4: Dar expressão

**5. Expressões**

```text
Crie a ficha do personagem, de frente e de três quartos. Faz 6 expressões: neutro, feliz, bravo, assustado, triste, desconfiado. Deixa o olho, a sobrancelha e a boca em peças separadas.
```

Para cada movimento de rosto, peça assim: muda a expressão com efeito bounce.

## Passo 5: Escrever a história

**6. Achar a história**

```text
Acha 10 histórias reais absurdas do Brasil. Manda a fonte, uma de cada vez. A que eu escolher, a gente vai escrever em até 90 palavras: com um absurdo na primeira frase, lugar e ano, problema crescendo, virada e final surpresa.
```

**7. Virar cena**

```text
Divide esse roteiro em cenas de 2 a 3 segundos. Para cada uma, me fala o que aparece, a expressão do personagem e o movimento da câmera.
```

## Passo 6: Gravar a voz

**8. Tempo da voz**

```text
Transcreve esse áudio e marca o segundo de cada palavra.
```

Grave com a sua voz, um pouco mais rápido que o normal, e coloque o arquivo na pasta. Prefere clonar a voz? Use o Voicebox.

## Passo 7: Animar o rascunho

**9. Rascunho**

```text
Montar as cenas em C++, no tempo do áudio, usando a biblioteca. Me entrega um rascunho com a metade do tamanho.
```

**10. Movimento**

```text
Claude, aprenda a movimentação de câmera contínua com esse gráfico aqui: https://paullabs.github.io/historias-em-codigo/movimento.md
```

O link leva ao gráfico em texto, com os números que o Claude entende.

**11. Crítica**

```text
Olha os quadros, dá zoom e corrige o que está mais feio. Depois chama outro agente para criticar como um diretor de animação bem chato. Faça no máximo duas rodadas.
```

**12. Vários agentes**

```text
Faça uma tarefa multiagentes para avaliar a qualidade desse rascunho desse vídeo.
```

## Passo 8: Renderizar

**13. Renderizar rápido**

```text
Compila no modo otimizado, usa todos os núcleos do processador e renderiza cada cena num arquivo separado.
```

**14. Vídeo final**

```text
Renderiza na vertical em 1080 por 1920, com 24 FPS. Cria os efeitos sonoros e a música por código, com a música bem mais baixa do que a minha voz. Evite utilizar efeitos sonoros genéricos, tem que parecer mais natural.
```

Troque por outra medida se o vídeo for deitado.

## Passo 9: Criar a sua skill

**15. Criar a skill**

```text
/skill-creator Transforma tudo o que a gente fez numa skill: o estilo, a biblioteca, as expressões, as regras, os movimentos, a estrutura da história, as correções que eu pedi.
```

No Claude Code, digite a barra para achar o comando.
