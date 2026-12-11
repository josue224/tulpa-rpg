# Reconstrução do layout (dezembro de 2026)

Branch `reconstrucao-layout`, versão `?v=2026121006`. Nada foi publicado nem enviado ao GitHub. Sem SQL novo.

## Antes e depois

| Zona | Antes | Depois |
|---|---|---|
| Navegação | rail de 64 px | rail de 56 px, só áreas do app, com um item "Assistente" para o chat do Perseus; no celular, barra inferior |
| Cabeçalho | duas linhas, vários botões largos de call | uma linha: nome da campanha, quatro modos de trabalho, call em pílula, ações em ícones |
| Palco | botões soltos nos cantos, quadro de recursos e "Quem fala" flutuando | dock de ferramentas em cinco grupos no topo, alternador de visão do Mestre embaixo à esquerda, um só Grupo na base, avisos de cena numa pilha |
| Personagens | coluna lateral, cartões e "Quem fala" repetindo a lista | um só Grupo, com anel em quem fala; os cartões completos viraram gaveta (menu "..." › Controles) |
| Inspetor | abas em duas fileiras e botões repetidos fora do painel | seis abas em uma linha, rolagem própria, mídia recolhível; no celular sobe como folha |
| Mini-ficha | do lado do inspetor | desliza na borda esquerda do palco, sem cobrir o Grupo nem o inspetor |

## Removido de verdade (não apenas escondido)

- `css/44-mesa-limpa.css`, arquivo inteiro.
- O quadro de Recursos sobre o mapa (`#mesaRes`).
- Os botões avulsos de NPC, Visão, Rolagens e Recursos sobre o mapa (agora no dock e no Grupo).
- As abas móveis antigas do painel e a segunda lista de personagens.
- O segundo botão de iniciar combate: resta um, na aba Combate.

## Cores e contraste

- Cada estética calcula os próprios tokens de texto (primário, secundário, apagado, destaque, dourado, perigo, sucesso e título) com contraste mínimo garantido (`aeTokens25`, `js/38`).
- Menu de comida, loja e quarto do Perseus: legíveis nos temas claros. Item sem Óbolos muda de borda em vez de ficar apagado.
- Casa de Apostas: ganhou paleta própria, porque títulos e notas sumiam nas estéticas claras.
- Balcão do Salão, ficha e Vila: títulos que as estéticas pintavam por conta própria passaram a usar `--head-text`.

## Commits

1. `6d389fa` Fase 1: cores de texto seguem a estética escolhida
2. `0c08c6b` Fase 2: Visão de Mesa nova
3. `daa15c6` Fase 3: menus do Perseus e telas ao redor
4. Fase 4: auditoria em todas as estéticas, correções e este relatório (o commit que traz este arquivo)

## Testes

Todos em Edge sem janela com Supabase falso.

| Suíte | Resultado |
|---|---|
| validar | 0 falhas (na 2ª execução) |
| gerar_arcade_meta --conferir | em dia |
| teclado | 0 falhas |
| contraste | 0 abaixo de 4,5:1 |
| profundo | 41/0 (depois da correção abaixo) |
| onda2 | OK |
| onda3 · onda4 · onda5 | 258/0 · 301/0 (na 2ª) · 277/0 |
| onda6 · onda7 · onda8 | 1443/0 · 1072/0 · 620/0 (na 2ª) |
| onda9 · onda10 · onda11 | 1011/0 · 580/0 · 575/0 |
| onda12 · onda13 · onda14 | 495/0 · 200/0 · 43/0 |
| onda15 · onda16 · onda17 | 32/0 · 220/0 · 67/0 |
| onda18 · onda19 · onda20 | 103/0 · 170/0 · 211/0 |
| onda21 | 273/0 |
| onda22_redesign | 3651 verificações, 1 falha, explicada abaixo |

**O que falhou na bateria completa e o que foi feito:**

- `profundo`: em 1100×700, durante o Intervalo, o botão "Recolher" saía do menu por causa do item novo. Era defeito; o menu ficou mais compacto nesse caso (`css/31`).
- `validar`, `onda4` e `onda8`: a página não carregou ou um tempo esgotou. Passaram ao rodar de novo, sem mudar código.
- `onda22`: contraste 1,00 num texto da ficha em Fairycore. A captura mostrou o texto legível; era a medição por fotos. O teste agora centraliza o texto e mede de novo antes de reprovar, sem baixar o limite. O caso passou 4 vezes seguidas; a bateria inteira do `onda22` não foi repetida depois desse ajuste.

O `onda22_redesign.py` percorre Mesa, ficha, Bancada, Manual, Vila, cozinha, loja, Arcade e Casa de Apostas nas 38 estéticas, em 1440, 1366 e 390 px, e confere botões cobertos, rolagem horizontal, lista e botão de combate únicos, cartões cortados, contraste e erros de console. Roda só como Mestre.

Na Fase 2, `validar.py`, `onda4.py` e `onda21_repaginacao.py` tiveram seletores ou verificações ajustados ao layout novo.

## Decisões que tomei (confirme)

- O celular continua mudando em 860 px (regra do projeto), não nos 768 px do pedido.
- Fora da Vila o gato do Perseus fica guardado; antes era arrastável em qualquer tela.
- Os cartões completos de personagem continuam existindo, como gaveta.
- "Quem fala" passou para dentro do Grupo.
- O quadro de recursos sobre o mapa saiu: os valores ficam no Grupo.
- Os botões de zoom ficaram em "Mapa & Tokens".
- A revisão foi só minha: não usei subagente, como você pediu.

## Feito pela metade ou não feito

- A escala do mapa não foi juntada à pílula de visão: continua desenhada no canto superior direito do mapa.
- A ficha não foi reorganizada em duas colunas equilibradas.
- Os cartões do Portal de Campanhas não foram refeitos.
- As barras de ferramentas de Bancada, Grimório e Arcade não foram padronizadas.
- As fitas de capítulo do Grimório cortam o texto vertical.
- Ainda há cor fixa nos jogos da Casa, no HUD do Arcade e na impressão.

## Para testar à mão

1. Mestre e jogador em aparelhos separados, com o banco real: modos de trabalho, call, mão levantada, Grupo e combate.
2. Celular real (Android e iPhone): barra inferior, inspetor como folha, mini-ficha e Grupo com o polegar.
3. Algumas estéticas claras na cozinha, na loja e na Casa de Apostas.
4. Firefox.
