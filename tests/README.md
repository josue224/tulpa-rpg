# Testes locais do TULPA RPG

Testes no navegador sem Node, Playwright nem build: Python 3.12 (só a biblioteca padrão) controlando o Microsoft Edge sem janela.

O site é servido localmente com um **Supabase falso em memória** (`fake_supabase.js`) no lugar da biblioteca real. O Edge é aberto sem resolver hosts externos, então a produção nunca é tocada.

## Como rodar

Da raiz do repositório:

```powershell
python tests/validar.py
```

| Script | O que cobre |
|---|---|
| `validar.py` | Rodar antes de todo commit. Sintaxe de todos os `js/*.js`, arquivos referenciados no `index.html`, telas em 1440×900 e 390×844 como Mestre e jogador, erros de console, estouro horizontal, barra lateral, ajuda `?`, Modo Intervalo, mudo e rajadas de tempo real. |
| `onda2.py` | Uma aba dona do áudio, música por arquivos (envio, playlist, sincronização, cache) e aviso de mão levantada. Leva alguns minutos. `--so abas\|musica\|mao\|visual` roda uma parte. |
| `onda3.py` | Defesa Base fixa, aprimoramentos de armas (catálogo, motor, janela, ataque real) e Grimório (páginas sem corte, texto completo, tela cheia). `--so motor\|ficha\|combate\|grimorio`, `--capturas`. |
| `onda4.py` | Mesa com o mapa limpo, retrato de quem fala (Mestre e jogador), botões Rolagens e Recursos (combate liga e desliga), NPC rápido sem status, Bestiário como token (foto e tamanho) e botão Fechar do Manual. `--so mestre\|jogador\|npc\|bestiario\|manual`, `--capturas`. |
| `onda5.py` | Menu do token só com dois cliques (mouse, toque e teclado), seleção e movimento em grupo (paredes, portas, borda, trava de turno), copiar/colar/duplicar (jogador nunca; criatura com ficha própria; foto reaproveitada) e visão por sala com a porta aberta, fechada e barricada. `--so menu\|grupo\|combate\|copiar\|visao\|jogador`, `--capturas`. |
| `onda6.py` | Arcade: todos os jogos (hoje 28) abrem e encerram, trilha (medida, não ouvida), sincronia do Rhythm, pausa da música da mesa, salas sem bots, Modo Espectador (Mestre e jogadora em duas páginas), inclinação simulada e botões de toque em pé e deitado. `--so jogos\|som\|ritmo\|mesa\|bots\|espectador\|giro\|controles`, `--capturas`. |
| `onda7.py` | Perseus: rosto e expressões (posição conferida contra a arte), quarto e migração, fotos nos quadros, álbum e venda, trocas e visitas entre três aparelhos (sem e com o SQL, falso), login em dias simulados, missões, conquistas e telas/contraste em várias estéticas. `--so rosto\|quarto\|fotos\|album\|troca\|visita\|banco\|diario\|conquistas\|telas`, `--capturas`. |
| `onda8.py` | Expansão do Arcade (um roteiro por jogo, ampliado a cada onda). Onda 1, Blackjack Ritual e Stop! do Véu: carga sob demanda, regras puras e banco de palavras, partidas solo pelos controles reais até o resultado (1440×900 e 390×844), mesa com anfitrião e convidada (segredos no canal, comandos repetidos, saída no meio, entrada tardia) e outras telas (deitado, 360 px, tablet, tela cheia). `--so carga\|bj_regras\|bj_solo\|bj_ritual\|bj_mesa\|stp_regras\|stp_solo\|stp_mesa\|telas`, `--capturas`. Usa os auxiliares do `onda6.py`. |
| `onda9.py` | Expansão do Arcade, Onda 2, Código do Véu e Esboço Oculto: carga sob demanda e salas, banco de palavras (inclusive se cabem na carta), regras e o Perseus simulado em 150 partidas, solo pelos controles reais (clique, toque e teclado) até o resultado, mesa com mapa cifrado, troca de papéis, saída e entrada atrasada; lousa (igualdade entre aparelhos, balde, desfazer, pedaços cifrados), Rascunho com quadros medidos, Clássico (taxa de mensagens, lote perdido, chutes secretos) e Telefone com três páginas até a votação; outras telas. `--so carga\|cd_regras\|cd_solo\|cd_mesa\|gt_regras\|gt_solo\|gt_classico\|gt_telefone\|telas`, `--capturas`. Cerca de 7 min. Usa os auxiliares do `onda6.py` e do `onda8.py`. |
| `onda10.py` | Expansão do Arcade, Onda 3, Chama & Abismo e Sorvete Quebrado: carga sob demanda e salas; física dos templos (poças, gemas, portas, portões, alavancas, elevadores, passo fixo com a tela rápida e lenta); **os 6 templos resolvidos pelo solucionador com a física real e repetidos no jogo pelos controles** (WASD e setas no PC, botões de toque no celular) até o resultado, com todas as gemas; teclado (Tab, Shift+Tab, foco) e dois dedos de verdade; dupla anfitrião e convidada (predição, comandos falsos recusados, rede com atraso, plataformas, saída e entrada atrasada); regras do Sorvete, 8 fases e 7.000 sementes do Infinito conferidas, e um robô que vence as fases pelas teclas (solo, dupla no teclado e na rede); outras telas. `--so carga\|ed_regras\|ed_fases\|ed_solo\|ed_mesa\|ib_regras\|ib_fases\|ib_solo\|ib_mesa\|telas`, `--capturas`. Cerca de 7 min. Os robôs ficam em `onda10_robos.js`; usa os auxiliares do `onda6.py` e do `onda8.py`. |
| `onda11.py` | Expansão do Arcade, Onda 4, Taverna do Perseus e Labirinto do Véu: carga sob demanda, salas e contagens (255 conquistas, 30 jogos); os 4 labirintos validados (simetria, alcance, sem beco) e vencidos por um robô nas 4 dificuldades; regras dos espectros, selos, túnel, curva e relatos do duelo; solo por teclado, deslizar e botões de toque; duelo anfitrião e convidada (relatos forjados, espectador, saída, silêncio, entrada atrasada); regras da Taverna e **os 5 dias vencidos nas 4 dificuldades por um robô que só usa os cliques do jogo, sem melhorias** (e a campanha em sequência, com loja); arrastar, tocar e a fila com mouse e toque reais; mutirão; os 8 jogos do ciclo abertos em 1440×900 e 390×844; outras telas. `--so carga\|pm_regras\|pm_solo\|pm_mesa\|dn_regras\|dn_dias\|dn_solo\|dn_mesa\|oito\|telas`, `--capturas`. Cerca de 4 min. Usa os auxiliares do `onda6.py` e do `onda8.py`. |
| `onda13.py` | Expansão do Arcade, Onda 5, os 8 jogos dos Elementos (`js/games/`): carga isolada, fumaça em 1440 e 390 px, regras de Termo, Dama, Frota e Card-Jitsu, arenas, Roleta, teste do macaco e mesa em duas páginas (frota, mão e cartuchos não vazam). `--so carga\|fumaca\|termo\|dama\|frota\|jitsu\|arenas\|roleta\|macaco\|mesa` |
| `onda14.py` | Rodada 2: trilha da Vila por cena (vila, salão, cassino, dojo; troca limpa e liberação ao sair) e Bancadas (documento de 1 jogador, de 2 e do grupo todo; Compartilhada, Personalizada e Pessoal; Mestre × jogador; 390 px). `--so musica\|bancadas`. |
| `onda16.py` | Casa de Apostas da Vila (`js/casino/*.js`): carga sob demanda (lobby ao entrar, cada jogo só ao escolher), economia (valores inválidos, prêmio pago uma vez, apostas simultâneas, abandono), os 7 jogos com a conta saldo = inicial + resultados, clique duplo, laços soltos ao trocar de jogo e telas em 1440, 768 e 390 px. `--so carga\|economia\|jogos\|telas`. |
| `onda17.py` | Vila: Área Casual × Casa de Apostas, mesas PvP (lance fixo, Pronto, custódia, pote, W.O.), tutoriais de todos os jogos e Guarda-Memória (Intervalo encerrado, Retomar sem cobrar de novo). `--so casual\|pvp\|tutoriais\|memoria\|memoria2`. |
| `onda18_polimento.py` | Abertura leve, Mesa viva (números, faixa da vez, Ações rápidas), busca Ctrl+K, diálogos próprios, efeitos, emotes da Vila, retomada com 3-2-1 ao fim do Intervalo e telas em 1366×768. `--so carga\|mesa\|jogador\|busca\|dialogos\|vila\|memoria\|notebook`; `--capturas`. |
| `onda12.py` | Arcade por jogo (30 jogos, cada um numa página nova, baixando só o próprio módulo), convite sem Arcade carregado, limpeza da partida e a Vila do Perseus (andar, obstáculos, presença simulada, lojas, Dojo, mapa/teleporte, pausa durante jogos). `--so carga\|convite\|vila\|telas`. `gerar_arcade_meta.py` regrava `js/60zo-arcade-meta.js` (`--conferir` só compara). |
| `profundo.py` | Aba em segundo plano (simulada), rede lenta, barra lateral lembrada e larguras intermediárias. |
| `teclado.py` | Ajuda `?` só pelo teclado e com o mouse. |
| `contraste.py` | Contraste (≥ 4,5:1) dos elementos de ajuda, Intervalo e navegação em todas as estéticas. Uma triagem rápida estima o fundo; o que ela aponta é fotografado e medido no fundo real sob cada letra, e só essa segunda medida faz o script falhar. `--autoteste` confere que a medição reprova texto ilegível. |

`tulpa_cdp.py` é a base comum (servidor local e controle do Edge).

`validar.py --capturas` salva todas as capturas de tela; `--so NOME` roda um roteiro.

Capturas e áudios gerados vão para `tests/_saida/`, que fica fora do git.

## Variáveis de ambiente (opcionais)

| Variável | Uso | Padrão |
|---|---|---|
| `TULPA_REPO` | pasta do site a testar | a pasta acima de `tests/` |
| `TULPA_SAIDA` | onde gravar capturas e áudios | `tests/_saida/` |
| `TULPA_EDGE` | caminho do `msedge.exe` | instalação padrão do Windows |

## O que estes testes não cobrem

Supabase real e suas políticas (RLS), vários aparelhos, call e eco de verdade, captura de tela real, som ouvido, celular físico (sensor de inclinação de verdade), iOS, Firefox e partidas do Arcade jogadas até o fim por pessoas. Esses continuam sendo testes manuais (Seção 4 do `CLAUDE.md`).

## Ao mudar o site

- Tela ou fluxo novo: acrescente a verificação no script correspondente.
- Se o site passar a usar uma operação do Supabase que o falso não imita, acrescente-a em `fake_supabase.js`.
- Os dados do falso são inventados. Nunca copie para cá dados, chaves ou e-mails reais.

`onda23_turn.py`: call e transmissão com WebRTC de verdade entre duas páginas e um mini servidor TURN local (perto de 1 minuto).

`onda25_carga.py`: consultas da entrada, corridas entre campanhas, primeira conexão, ficha não desenhada à toa, Mesa parada e pacotes sob demanda (perto de 1 minuto; `--so painel|troca|conexao|ficha|parada|demanda|recorte`).

`tokens.py`: não é teste. Põe um token `?v=` por arquivo; `--conferir` só verifica, `--unico X` volta ao token único.

`python tests/onda27_vigilia.py` — Vigília das Formas: um robô vence as seis noites pela simulação e o jogo é exercitado em 1440 e 390 px (`--capturas`).
`python tests/onda28_paredes.py` — paredes automáticas num mapa sintético: prévia, porta, aplicar, desfazer, sala automática e IA indisponível (1440 e 390 px).
