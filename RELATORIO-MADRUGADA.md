# Relatório da madrugada — 09/12/2026

Branch `madrugada-polimento`. **Nada foi publicado**: não houve push, PR nem merge, e o site no ar continua como estava. Sem SQL novo e sem mudança no formato das fichas.

## Resumo

- A abertura baixa **516 KB a menos** de JavaScript (3472 → 2956 KB).
- Na Mesa, números flutuam sobre os tokens, uma faixa diz de quem é a vez e o Mestre ganhou **Ações rápidas** (`R`).
- **Ctrl+K** abre uma busca de telas, fichas, regras, rituais, tokens e ações.
- As caixas de pergunta do navegador viraram diálogos no visual do site.
- Vila e Casa de Apostas: chuva de Óbolos para quem leva o pote, emotes pelas teclas e troca de música sem corte.

## Resultado dos testes

**21 de 21 arquivos de teste passaram** na rodada final: `validar`, `teclado`, `contraste`, `profundo`, `onda2` a `onda18`. O índice do Arcade (`gerar_arcade_meta.py --conferir`) está em dia. A rodada de partida, feita antes de qualquer mudança, também tinha passado inteira, então não há falha herdada.

O teste novo, `tests/onda18_polimento.py` (103 verificações), cobre abertura leve, Mesa viva, busca, diálogos, Vila, retomada com 3-2-1, telas em 1366×768 e ausência de erros no console.

## Commits

| Fase | Commit | O que mudou |
|---|---|---|
| 1 | `0caae44` | Abertura mais leve e limpeza de arquivos sem uso |
| 2 | `8454570` | Mesa viva |
| 3 | `c426afc` | Busca rápida, diálogos próprios, efeitos do Despertar e do Desfazer/Refazer |
| 4 | `b21b052` | Vila e Casa de Apostas |
| 5 | (este) | Testes finais, token `?v=2026120909`, documentação e este relatório |

## Desempenho e limpeza

- **Animações do Perseus** (`js/36`, 525 KB) só baixam na primeira reação animada.
- **Mapa escondido** deixou de se redesenhar em laço.
- **Removidos 5 arquivos** que nada carregava: `js/games/card-jitsu.js`, `tank-boom.js`, `comum.js`, `dojo-faixas.js` e `termo-palavras.js` (as versões em uso são `card_jitsu.js` e `tank_boom.js`).
- **Mantido de propósito:** `tulpa-mapa-tatico.sql` na raiz, que o `CLAUDE.md` manda não apagar sem sua aprovação.
- **Não alterado:** `js/45` (símbolos dos rituais, 180 KB) continua na abertura.
- **Uso parado** (Edge sem janela, antes e depois): praticamente igual, de 5 a 15 ms de processamento por segundo (0,5% a 1,5%). Não achei vazamento de memória nem de ouvintes ao alternar entre as telas várias vezes.

## Como testar o que é novo

**Mesa (como Mestre)**
1. Selecione um token e aperte `R` (ou o botão ✦ do mapa): tire e devolva Vital, Essência e Lucidez, aplique um estado e use **Desfazer**. O número aparece sobre o token.
2. Marque dois ou mais tokens, aperte `R` e **Pôr na iniciativa**.
3. Em combate, `Shift+N` passa o turno. Confira a faixa com o nome de quem é a vez.
4. Num segundo aparelho, entre como jogador: ele vê a faixa e os números, sem o painel, e sem números de quem tem os status ocultos.
5. Ative um ritual e veja a aura na cor do Elemento.

**Busca e diálogos**
1. `Ctrl+K` (ou **Busca rápida** no menu; no celular, em **Mais**). Digite sem acento; setas e Enter.
2. Como jogador, confira que não aparecem fichas alheias, ações do Mestre nem criaturas.
3. Exclua um documento da Bancada: a pergunta vem no visual do site, com o foco em Cancelar.

**Despertar e Desfazer**
1. Ative o Despertar numa ficha de teste: clarão na cor do Elemento Base.
2. `Ctrl+Z` e `Ctrl+Y` na ficha mostram um sinal curto.

**Vila e Casa de Apostas**
1. Na Vila, teclas `1` a `6` soltam emotes.
2. Passe da Praça ao Salão e ao Cassino ouvindo a troca de música.
3. Duas contas numa mesa PvP: quem vence vê a chuva de Óbolos; o histórico do salão diz há quanto tempo.
4. No Intervalo, deixe uma rodada de Mines aberta e encerre o Intervalo pelo Mestre. Ao reabrir a Vila, **Retomar**: contagem 3, 2, 1, sem cobrar de novo.

## Bugs corrigidos

- Combate começado pelo atalho novo encerrava sozinho (a IA fechava a luta sem inimigo em contato).
- Na retomada da Casa de Apostas, a tela de carregamento cobria o começo da contagem 3-2-1.
- Um teste de mesa PvP falhava de vez em quando por conferir a tela cedo demais (era o teste, não o site).

## O que já existia

Pediu-se e já estava no site, então não foi refeito: contagem automática das condições por turno, prévia de distância, alcance e cobertura ao mirar, ambientação e emotes da Vila e o Guarda-Memória.

## Pendências para você conferir

- **Aparelhos reais:** nada foi testado em celular, iPhone, Firefox nem com Supabase de verdade; tudo rodou no Edge sem janela com banco falso.
- **Sons:** não foram ouvidos (música cruzada, som do pote).
- **Publicação:** quando quiser, junte a branch na `main`. O token de versão já foi trocado.
