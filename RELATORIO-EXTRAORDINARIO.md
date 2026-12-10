# Relatório · Evolução Extraordinária (Fase 3)

Branch `turno-extraordinario`. Versão do site: `?v=2026121003`, publicada no GitHub Pages em 10/12/2026 a pedido do Mestre. Nada foi alterado no Supabase. **Não há SQL novo.**

## Resumo das 6 fases

| Fase | O que entrou |
|---|---|
| 1 | Mais impacto nos jogos que já existiam, modos novos, medalhas e Desafio do Dia |
| 2 | 4 jogos novos |
| 3 | Mecânicas de mesa: relógios, gravador K7, vínculos e cicatrizes, preparo de itens, efeitos dramáticos |
| 4 | Mapa 3.0: zonas secretas, auras, rastro do turno, puxar câmera, cenas prontas |
| 5 | Vila 3.0: dia e noite, mascotes, eventos no Intervalo, selos e títulos |
| 6 | Qualidade visual (Alto/Equilibrado/Leve), botão Novidades, teste `onda9`, testes e documentação |

## Jogos novos

Todos ficam na Vila, em **Salão Arcade**. Têm tutorial (botão `?`), conquistas e retomada pelo Guarda-Memória.

| Jogo | Setor do Salão | Modos | PC | Celular |
|---|---|---|---|---|
| 📼 Sinal de Interferência | Raciocínio e calma | Solo, 6 casos | `1`–`4` aparelhos, `Q` desliga, `A`/`D` troca de cômodo, Espaço porta, Enter dossiê | botões da cabine |
| 🌀 Arena Elemental | Ação e arena | Solo, sobrevivência | WASD ou setas, `1`–`3` escolhem a carta | arrastar o dedo, tocar na carta |
| 🂱 21 da Interferência | Mesa e grupo (e mesa do Cassino) | Contra o Perseus, PvP 2, Casa de Apostas | `H` compra, `S` para, `1`–`5` Interferência, Enter usa | botões e cartas |
| 🎼 Ritmo da Ressonância | Corrida e pulo | Solo, 3 músicas | `D` `F` `J` `K` | tocar nas pistas |

## Melhorias nos jogos que já existiam

- Combos com som que sobe, tremor, confete e comemoração.
- Roleta do Cartucho: Sobrevivência Infinita. Tank: Ondas de Sobrevivência e prévia do ricochete.
- Card-Jitsu: cartas de poder, cerimônia de faixa e Desafio do Mestre Perseus.
- Serpente Astral e Essência.io: peles dos Elementos, rastro e bônus de abates em sequência.
- Dama: destaque das capturas em cadeia. Frota Tática: Varredura de Radar e Salva Pesada.
- Termo: Termo do Tulpa e Desafio do Dia.
- **Balcão do Salão:** medalhas e três metas diárias que valem Óbolos.

## Mecânicas novas de mesa

- **Relógios de progresso** (4, 6, 8 ou 12): o Mestre cria pelo botão 🎞 da barra do mapa. Clique avança, botão direito volta. Os ocultos só o Mestre vê.
- **Gravador K7** (🎞): fita com legenda, tocada para a mesa toda.
- **Ficha:** vínculos, cicatrizes de Colapso e objetivos, com Ctrl+Z.
- **Preparar item** (inventário): marca temática e registro. Não muda nenhuma regra.
- **20 e 1 naturais:** destaque e sorteio de um efeito dramático.

## Mapa 3.0

Botão 🎞 na barra do mapa (só o Mestre):

- **Cenas prontas:** clima, trilha, cartão e tom de cor num clique.
- **Zonas secretas:** quando um token entra, o Mestre recebe um alerta com cartão, som ou revelação de névoa em um clique.
- **Auras** nos tokens, **puxar a câmera** de todos e puxar para o token selecionado.
- Em combate, o **rastro do turno** mostra o caminho e a distância, e zera na troca de turno.

Colisão, paredes, regras e trava de turno não mudaram.

## Vila 3.0

- Hora do dia automática ou escolhida, com postes, janelas acesas e vaga-lumes.
- Botão 🐾 no cabeçalho: **mascotes** (comprados com Óbolos; dois podem ser liberados por feitos), **álbum de selos** com títulos e hora do dia.
- Durante o Intervalo: chuva de Óbolos dourados, Baú Misterioso e promoção relâmpago nos mascotes.

## Qualidade visual e Novidades

- ⚙ Aparência › **Qualidade visual**: Alto (padrão), Equilibrado (sem desfoque, menos partículas) e Leve (quase sem partículas, sem sombras, texturas ou clima animado). Vale só no aparelho.
- **Novidades** no menu abre as notas desta versão.

## Escolhas e limites

- Medalhas e Desafio do Dia ficaram em `js/60zzm` (o `js/60zo` é gerado).
- Já existiam e não foram refeitos: poderes do Tank, placar pequeno da Serpente e da Essência.io, itens da Roleta e as portas de três estados com trava em um clique.
- Nos jogos da Casa de Apostas, prêmio de pelo menos o dobro da aposta faz chover Óbolos na tela (`?v=2026121003`). Regras e pagamentos não mudaram.
- O preparo de itens é só narrativo. A promoção relâmpago vale só para os mascotes.
- As ferramentas do mapa foram para a barra: botões flutuantes cobriam casas.

## Commits

- `d53b867` Arcade: impacto nas partidas, modos novos, medalhas e Desafio do Dia
- `9c80fef` Arcade: 4 jogos novos
- `983c336` Mesa: relógios, K7, vínculos, preparo e efeitos dramáticos
- `ecf5865` Mapa 3.0
- `53a181c` Vila 3.0
- Fase 6: o commit que traz este relatório.

## Testes

Tudo no Edge sem janela com Supabase falso. Antes das mudanças, a única falha era o `onda9`.

| Teste | Resultado |
|---|---|
| `onda9`, três rodadas seguidas | 1011 verificações, 0 falhas em cada |
| `validar` | 476, 0 falhas em duas rodadas seguidas (ver abaixo) |
| `teclado` · `contraste` · `profundo` | 0 falhas · sem erros · 41, 0 falhas |
| `onda2` | OK |
| `onda3` · `onda4` · `onda5` · `onda6` | 258 · 300 · 277 · 1421, 0 falhas |
| `onda7` · `onda8` · `onda10` · `onda11` | 1070 · 620 · 580 · 575, 0 falhas |
| `onda12` · `onda13` · `onda14` · `onda15` | 483 · 200 · 43 · 32, 0 falhas |
| `onda16` · `onda17` · `onda18` · `onda19` | 219 · 67 · 103 · 170, 0 falhas |
| `onda20_extraordinario` | 204, 0 falhas (telas 1366×768, 768×1024 e 390×844) |
| `gerar_arcade_meta.py --conferir` | em dia |

**Uma falha intermitente:** na bateria completa, o `validar` falhou uma vez (475 verificações, 2 falhas: a ajuda “?” da Bancada não abriu a tempo em 1440 px). Nas duas rodadas seguintes, sem nenhuma mudança, passou. A causa não foi identificada.

**Estabilização do `onda9`:** ele já falhava antes deste trabalho. A causa era o sorteio do Perseus no Código do Véu: às vezes ele acha a Entidade ou para antes de fechar as palavras, e o roteiro espera uma partida específica. No trecho solo, o teste agora fixa o sorteio numa faixa em que o Perseus não erra, e espera também o fim da partida. O jogo não mudou.

Os sons não foram ouvidos e nada foi testado em aparelho real, no Supabase real, no iOS ou no Firefox.

## O que testar com dois aparelhos reais (Mestre e jogador)

1. Relógio visível e oculto: o jogador só vê o visível.
2. Fita K7: som, legenda e destaque no aparelho do jogador.
3. Zona secreta, cena pronta, aura e puxar a câmera; em combate, o rastro do turno.
4. Vila: ver o mascote e o título do outro; abrir o Intervalo e pegar a chuva e o baú.
5. 21 da Interferência: mesa PvP, com um dos dois saindo no meio.
6. Celular: os 4 jogos novos em pé (ouvir o Ritmo e conferir o atraso), Vila e seletor de qualidade.
7. Ficha: criar vínculo e cicatriz, desfazer e conferir depois do F5.
