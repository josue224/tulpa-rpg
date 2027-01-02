# Reforma geral · guia de trabalho

Objetivo (pedido do Mestre em 01/01/2027): levar o Arcade inteiro, a Vila e o Perseus à qualidade da
**Vigília das Formas** em gráficos, animações e efeitos sonoros, **um item por vez**, com liberdade criativa.
O Mestre dá `/clear` depois de cada publicação: **este guia e a [LISTA](LISTA.md) são a memória do projeto.**

## Quando o Mestre disser "próximo" (ou "continuar a reforma")

1. Abra `LISTA.md` e pegue o **primeiro item sem ✅** (ou o que ele pedir). **Um item só.**
2. Estude o jogo inteiro antes de desenhar: jogue no navegador, capture as telas atuais em 1440×900 e 390×844 e leia o arquivo.
3. Decida a direção de arte do item (paleta, materiais, luz, clima, o que se move, o que soa). Não precisa pedir aprovação: ele deu liberdade criativa. Pergunte só o que mudaria o que o jogador perde (save, conquista, regra).
4. Faça, teste, olhe as capturas, corrija.
5. Publique: `python tests/tokens.py`, `python tests/validar.py` + os testes do item, commit e push, confira que o site mostra a versão nova.
6. Marque na `LISTA.md` (✅, data, versão e uma linha do que mudou, no mesmo commit ou num seguinte) e acrescente ao "Caderno" abaixo o que o próximo item deve aproveitar.
7. Relate em português, curto: o que mudou, como testar, o que não foi testado, qual é o próximo.

**Modo contínuo (pedido em 01/01/2027):** ao terminar o passo 7 de um item, comece o seguinte sem esperar "próximo" e sem pedir aprovação, até a lista acabar. Gaste o mínimo de tokens (leia trechos, capturas reduzidas, sem subagentes, sem serviços pagos) sem baixar a régua.

## Régua de qualidade (vale para cada item)

- **Imagem:** cenários e personagens com volume, luz, sombra e textura (pré-renderizados ou pintados com cuidado), nada de retângulo chapado, emoji como personagem ou sprite sem acabamento. Identidade própria por jogo.
- **Animação:** nada importante "teleporta": entrada, espera (respirar, piscar), ação, acerto, erro, dano, vitória e derrota têm movimento com antecipação e assentamento. Partículas, tremor e clarão na medida. Respeite `prefers-reduced-motion`.
- **Som:** efeito próprio para cada ação e desfecho, variação de tom para o que repete, ambiente em laço quando o jogo pede, e música só se superar a trilha atual (`js/60zh`). Estéreo quando há lado.
- **Resposta:** todo toque responde na hora (imagem + som).
- **Telas:** abertura, HUD, pausa, fim. Celular com dois polegares, alvos ≥ 48 px, sem nada escondido atrás de botão (foi o defeito da Vigília: confira as capturas em 390 px).
- **Conteúdo próprio:** nunca copie personagem, arte, fonte, música ou som de jogo de terceiros, mesmo quando o jogo se inspira num clássico.

## O que não muda sem o Mestre pedir

Regras, pontuação, dificuldade, semente, rede (mensagens, autoridade do host), informação oculta, ids de jogo, de conquista, de item e de pelagem, saves em `localStorage` e economia de Óbolos. Bug encontrado no caminho: corrija e conte. Melhoria de jogabilidade que valha a pena: faça se não quebrar nada disso, e diga.

## Ferramentas prontas

| Onde | Para quê |
|---|---|
| `tools/estudio/traco.py` | traçador de raios em numpy (esfera, caixa, cilindro, cone, sombras suaves, oclusão, texturas, névoa). Exemplo de uso: `tools/vigilia/arte.py` |
| `tools/estudio/som.py` | síntese, reverberação, música em laço, voz pt-BR do Windows, exportação `.webm` + `.m4a` |
| `tools/estudio/folha.py` | junta capturas numa folha para conferir muitas telas de uma vez |
| `tools/estudio/versao.py` | `python tools/estudio/versao.py <jogo>` grava a versão do pacote em `const ARTE='…'` |
| `js/games/estudio.js` | `T3.estudio.pacote(jogo,ARTE)`: `img`, `sombra`, `json`, `radio()` (aba muda, volumes, laços) e `ruidos()` |
| `js/60f-arcade-gfx.js` | `GFX60`: palco retrato/paisagem, HUD, botões, partículas, tremor, textos |

Para um jogo novo no padrão: `tools/<jogo>/arte.py` e `audio.py` → `assets/<jogo>/` (+ `som/`); no `js/games/<jogo>.js`, `const ARTE='0';` e o pacote; no `GAME` do `js/60d`, `'js/games/estudio.js'` antes do jogo. Jogo que mora num arquivo compartilhado (`js/50`–`60t`): acrescente o `estudio.js` aos pacotes dele; se a reforma for grande, vale movê-lo para `js/games/<jogo>.js`.

Também há, quando ajudar: as skills `game-studio`, `code-drawing`, `frontend-design`, `ace-step`, e o conector creative-claw (imagem, voz e música geradas; precisa o Mestre autorizar em `/mcp` e gasta créditos dele, então avise antes).

## Limites técnicos

- Até **6 MB de assets por jogo** (o site no GitHub Pages tem teto de 1 GB e o histórico do git guarda toda versão de binário: só faça commit da arte quando estiver boa).
- Render pesado: rode em segundo plano, com `OMP_NUM_THREADS=1` (vários processos).
- Aparelho fraco: pré-desenhe em canvas fora de tela; nada de `ctx.filter` nem `shadowBlur` por quadro.
- Som: nunca crie outro `AudioContext`; saia por `A5.out` (o rádio do estúdio já faz).
- Voz falada: Piper, voz masculina `pt_BR-faber-medium` (dados CC0), em `tools/estudio/vozes/` (fora do git; `python -m venv vozes/venv`, `pip install piper-tts` e baixe `.onnx` e `.onnx.json` de `huggingface.co/rhasspy/piper-voices`). Use `fala(..., voz='pt_BR-faber-medium.onnx')`. O Mestre não gostou da voz do Windows engrossada.
- Sem Node nem Blender nesta máquina; testes no Edge sem janela (`tests/`).

## Caderno (o que cada item ensinou)

- **Perseus (item 1):** `tools/perseus/arte.py` pinta por cima do traço original guardado em `tools/perseus/base/` (volume por equação de Poisson, pelo, orelhas); como silhueta e rosto não mudam, pelagens e expressões continuam encaixando, e o `color` das pelagens **herda o volume de graça**. `tools/perseus/folha.py saida.png` mostra expressões, pelagens, chapéus, acessórios nas 4 direções e os passos: olhe antes e depois. O contorno precisa continuar com soma RGB < 180 e a pintura acima disso (`ink20`). `petImg20` agora tem 384 px (desenho em 128 lógicos). Voz: `tools/perseus/audio.py` + `T3.perseusVoz` (`js/60zzz-perseus-voz.js`, `humor(mood)`/`passo()`). Precisa de `scipy` (instalado). **Para o item 2:** as peças de roupa ainda são chapadas sobre um corpo volumoso, e as pelagens muito escuras (esqueleto, ninja) perdem o volume.
- **Vestimentas (item 2):** `js/33b-perseus-material.js` resolve volume sem redesenhar: `ramp20` (cor pela luminância da arte), `cloth20` (roupa com as sombras do corpo), `lay20` (cada peça numa camada, com borda iluminada e sombra de contato) e `brilho20` (o que se mexe, no quarto e na Vila). Vale para cenários e móveis: pinte em camada e passe por `lay20`. Conferir nomes antes de criar: `fx20` já era do Arcade.
- **Fundação / Vigília das Formas:** âncoras de personagem num `meta.json` gerado pelo renderizador casam boneco e cenário sem ajuste à mão. Conferir sempre as capturas em 390 px. Ninguém ouviu o áudio ainda: peça ao Mestre o retorno sobre volume e timbre antes de repetir a receita em muitos jogos.
- **Praça da Vila (item 3):** `tools/vila/arte.py` usa projeção oblíqua (o ponto (x, altura, z) cai na tela em (x, z − altura)), então colisões, portas e posições continuam as mesmas: reaproveite a classe `Obliqua` nos interiores (itens 4 a 6). `js/60zzp-vila-cena.js` (`T3.vilaCena`) guarda imagens, clima, bichos e som; placas e letreiros são desenhados no canvas, nunca na imagem; luz de janela é camada `_n` separada (emissão perto de 0,75, acima disso vira branco). Rode `python tools/estudio/versao.py vila js/60zzp-vila-cena.js`. Para ver chuva e movimento nas capturas, force `prefers-reduced-motion: no-preference` (o Edge sem janela reduz).
- **Interiores (item 4):** `tools/vila/interior.py` (acrescenta ao `meta.json`) e `js/60zzp-vila-interiores.js` (`T3.vilaInt`): `fundo`, `tapete`, gabinetes e telas em pixel art (`IDS` igual nos dois arquivos; jogo novo entra nos dois). Use o mesmo módulo no Cassino e no Dojo. Em `traco`, `T()` devolve lista (use `*T(...)`) e cilindro deitado é `D()`. `audio.py` já tem `salao`, `blip`, `ficha`, `passo_tapete`.
- **Lojas (item 6):** `tools/vila/lojas.py` (cenários `loja_*` e ícones `ic_*`, no pacote da praça) e `js/60zzp-vila-lojas.js` (`T3.vilaLoja`: `palco/monta/acao/icone`). Cena com boneco e efeitos num canvas dentro do painel; o estado da ação fica no módulo porque o painel é redesenhado. Serve de molde para o quarto e para telas de resultado.
**Quarto (item 7):** `js/60zzp-quarto-arte.js` mostra como trocar desenho em código por imagem sem tocar em preço nem save: a imagem entra por `m.draw`/`fundo()` e o desenho antigo fica de reserva.
- **Portal (item 60):** `tools/site/arte.py` pinta camadas soltas + `cena.json` (posição das janelas) e `js/60zzz-portal-vivo.js` anima num canvas só, parado fora da capa. Sobre pintura o texto é claro fixo e `--h-*` vira a versão luminosa só dentro da cena. Imagem citada no CSS leva `?v=` do próprio conteúdo. `fichas()` e `pista()` já estão escritas no gerador para o item 62.
