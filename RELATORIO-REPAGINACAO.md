# Fase 4 · Repaginação de layout, UX e novas mecânicas

Ramo `fase4-repaginacao`. Versão do cache: `2026121005`. Sem SQL novo: tudo usa as estruturas que já existiam. Nada foi publicado na `main`.

## 1. Antes e depois, por fase

| Fase | Antes | Depois |
|---|---|---|
| 1 · Layout | Botões do mapa soltos em fileiras; recursos do grupo escondidos | Ferramentas agrupadas num dock por categoria, **Barra do Grupo** (Vital, Lucidez, Essência) e densidade confortável/compacta |
| 2 · Fluxo | Trocar de tarefa pedia várias abas | Quatro **espaços de trabalho**, **mini-ficha** por cima do mapa, modo **Zen** e lista de atalhos (`Shift+?`) |
| 3 · Mestre | Pedir rolagem e controlar o ritmo era conversa | **Mesa ao vivo**: rolagem em grupo, barra de chefe, cronômetro e enquete |
| 4 · Mecânicas | Pistas em notas soltas; trocar item era editar ficha na mão | **Prontuário de Campo**, **Ajudar Aliado**, **trocas** de item ou Óbolos com custódia, **facções e pessoas conhecidas** |
| 5 · Jogos | 42 jogos, 319 conquistas | Prêmio alto com mais brilho na Casa e estatísticas da sessão; **Código da Frequência** e **Torneio Relâmpago** (44 jogos, 328 conquistas, 67 secretas) |
| 6 · Celular e acesso | Barra inferior com Manual; letra e contraste fixos | Barra **Mesa · Fichas · Bancada · Vila · Mais**, **letra grande**, **alto contraste** com padrões além da cor, **tour** de 5 passos |
| 7 · Estabilidade | Ajuda "?" falhando de vez em quando | Correção preventiva, bateria completa e este relatório |

## 2. Como testar cada novidade

- **Dock e Barra do Grupo:** abra a Mesa; toque numa categoria no topo do mapa; abra o Grupo à esquerda e use o menu de um personagem.
- **Espaços de trabalho, mini-ficha, Zen:** botões na barra da Mesa; `F` liga o Zen; `Shift+?` mostra os atalhos.
- **Mesa ao vivo (Mestre):** 🎲 no dock do mapa. Peça uma rolagem ao grupo e responda no aparelho do jogador.
- **Prontuário:** 🗂 no mapa. O Mestre cria evidências, facções e pessoas e escolhe o que os jogadores veem; o jogador marca suspeitas.
- **Ajudar Aliado e Trocas:** menu do personagem na Barra do Grupo (🌟 e 🤝).
- **Código da Frequência:** Vila › Salão › máquina 📻 (ou o mapa). Há Desafio do Dia.
- **Torneio Relâmpago:** Vila › Salão ou Cassino › 🏟️. No Casual o Perseus completa as vagas; na Casa são quatro pessoas.
- **Brilho da Casa:** Crash, Mines, Plinko e Roleta; com "Qualidade visual: leve" ou "reduzir movimento" os efeitos somem.
- **Acessibilidade:** ⚙ Aparência › Acessibilidade neste aparelho.
- **Tour:** "?" ao lado de "Visão de Mesa", ou "Mais" › Tour guiado no celular.

## 3. A falha intermitente do `validar.py`

**O que se via:** às vezes o "?" da Bancada não abria a tempo em 1440 px.

**O que foi apurado:** não consegui reproduzir (várias execuções completas e 40 repetições só do passo com o processador 10 vezes mais lento, todas verdes). **Por isso a causa não está provada.** Lendo o código achei duas brechas compatíveis:

1. no app (`js/60z-ajuda.js`), se a tela era redesenhada e depois rolava ou mudava de tamanho, a ajuda **fechava** em vez de procurar o botão novo;
2. no teste, a posição do botão era medida numa chamada e o clique vinha em outra: um redesenho entre as duas fazia o clique errar.

**Correção:** a ajuda agora reencontra o botão antes de fechar, e o teste só clica quando o botão está parado há três leituras. Se a falha voltar, essas duas explicações ficam descartadas.

## 4. Peso e vazamentos

A abertura do site passou de 164 para 178 arquivos e de 1,32 para 1,38 MB comprimidos (+4%). Ou seja, ficou **um pouco mais pesada**: são as camadas de interface novas, que precisam estar na Mesa. Os dois jogos novos e os módulos da Casa continuam baixados só quando usados. Os temporizadores novos são um por página; os testes não acusaram erro de console.

## 5. Commits

| Commit | Conteúdo |
|---|---|
| `c8d038e` | Pendências da fase anterior que já estavam na pasta |
| `ada4421` | Fase 4.1: camada de desenho, dock, Barra do Grupo, densidade |
| `56b2226` | Fase 4.2: espaços de trabalho, mini-ficha, Zen, atalhos |
| `6bf8635` | Fase 4.3: mesa ao vivo do Mestre |
| `f5e59f9` | Fase 4.4: Prontuário, Ajudar Aliado, trocas, facções |
| `e74d3cf` | Fase 4.5: brilho da Casa, Código da Frequência, Torneio |
| `3e1dcad` | Fase 4.6: barra do celular, letra, contraste, tour |
| (o commit deste relatório) | Fase 4.7: estabilidade, versão e relatório |

## 6. Resultado dos testes

Bateria completa na versão final (cópia da pasta):

| Teste | Resultado |
|---|---|
| `validar.py` (3 vezes seguidas) | OK, OK, OK |
| `teclado.py` | 0 falhas |
| `contraste.py` | 0 abaixo de 4,5:1 |
| `profundo.py` | 41 verificações, 0 falhas |
| `onda2` | OK |
| `onda3` · `onda4` · `onda5` | 258 · 300 · 277, 0 falhas |
| `onda6` · `onda7` · `onda8` · `onda9` | 1443 · 1072 · 620 · 1011, 0 falhas |
| `onda10` · `onda11` · `onda12` · `onda13` | 580 · 575 · 495 · 200, 0 falhas |
| `onda14` · `onda15` | 43 · 32, 0 falhas |
| `onda16` (Casa de Apostas) | 220 verificações, **1 falha na bateria**; 5 repetições seguidas depois, todas verdes |
| `onda17` · `onda18` · `onda19` · `onda20` | 67 · 103 · 170 · 211, 0 falhas |
| `onda21_repaginacao` | 273 verificações, 0 falhas |
| `gerar_arcade_meta.py --conferir` | em dia |

**Sobre a falha do `onda16`:** ao sair do Crash havia 5 animações agendadas contra 1 antes de entrar (os temporizadores estavam iguais). Não se repetiu em 5 execuções e não sei dizer a causa; fica anotada como intermitente.

Os testes rodam no Edge sem janela com um Supabase falso. **Não cobrem** banco real, vários aparelhos, celular físico, iOS, Firefox, som ouvido nem call.

## 7. Teste manual com dois aparelhos (Mestre e jogador)

- [ ] Os dois recarregam e confirmam a versão nova (o aviso de atualização aparece em até 1 min).
- [ ] Mestre pede rolagem em grupo; o jogador responde; o resultado chega.
- [ ] Barra de chefe, cronômetro e enquete aparecem no jogador e somem quando encerrados.
- [ ] Prontuário: o jogador vê só o que foi liberado; a suspeita dele chega ao Mestre; F5 mantém.
- [ ] Troca de item e de Óbolos: aceitar, recusar, cancelar e F5 no meio. Nada duplica nem some.
- [ ] Ajudar Aliado: o bônus chega a quem foi ajudado.
- [ ] Torneio Relâmpago na Casa com quatro pessoas: o pote vai ao campeão; alguém sai no meio.
- [ ] Código da Frequência: o Desafio do Dia é o mesmo nos dois aparelhos.
- [ ] Celular real: barra inferior, letra grande, alto contraste, tour, mini-ficha sem rolagem lateral.
- [ ] Mesa em 900 px de largura com duas mãos levantadas: o "⋯ Mais" continua visível.
- [ ] Ouvir os sons de prêmio alto e o tema do Código da Frequência.

## 8. Decisões a confirmar com o Mestre

- No celular estreito (até 768 px) o Manual saiu da barra inferior e ficou em "Mais".
- O tour é opcional e não abre sozinho.
- Torneio na Casa só com quatro pessoas: o Perseus nunca disputa Óbolos.
- Entre 861 e 1000 px o selo "ao vivo" da barra da Mesa some, para os botões caberem.
