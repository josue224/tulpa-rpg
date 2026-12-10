# Relatório do expediente · Fase 2 de evolução do Tulpa RPG

Data: 10/12/2026 · Ramo: `expediente-evolucao` (nada foi enviado ao GitHub nem ao Supabase) · Versão: `?v=2026121001`

## Resumo

As 7 fases foram concluídas. Nada pede SQL novo e nenhum dado salvo é apagado.

| Fase | O que entrou |
|---|---|
| 1. Direção de cena | Clima sobre o mapa, cartões cinematográficos, mesa de som, música que abaixa sozinha, fila de mãos com "Dar a palavra", sussurro com destaque e som próprios |
| 2. Mapa tático | Névoa por retângulo e "Revelar tudo", luz no token, moldes de área, pings, integridade de barricadas, coleta rápida de itens |
| 3. Ferramentas do Mestre | Escudo (`Shift+S`), improviso, encontros salvos com termômetro, diário da sessão, três perfis de IA |
| 4. Ficha | Cartão de conjuração com Desfazer, favoritos, carregador, inventário com busca, favoritos de rituais, dossiê em PDF |
| 5. Bancada | Busca no mural, minimapa recolhível, zoom suave, cores dos fios, leitura imersiva com lupa e post-it |
| 6. Vila e Perseus | Estante de troféus, visuais salvos, missões novas com destaque, falas do Perseus |
| 7. Resiliência | Fila de salvamento da ficha com reenvio, pergunta em caso de conflito, regravação do estado da mesa, verificação de telas |

## Commits

- `e4b4c8d` Direção de cena
- `980065c` Mapa tático
- `a7d5b47` Escudo, IA, encontros e diário
- `a7d5207` Ficha viva
- `b59b2d0` Bancada e leitura imersiva
- `f111ccf` Correção: diário da sessão sobrescrevia o diário de login e missões
- `4a6e12d` Vila e Perseus
- `c18aa48` Fila de salvamento
- `95a374b` Telas críticas
- Commit final: versão, documentação e este relatório

## Como testar cada novidade

**Direção de cena (Mestre):** botão 🎬 nas ferramentas do mapa. Escolha um clima, mande um cartão e toque um som; no aparelho do jogador, o mesmo botão permite desligar o clima só para ele. Levante a mão como jogador e use "Dar a palavra" no cartão do Mestre. Mande um sussurro pelo chat.

**Mapa:** com a ferramenta de névoa ativa aparecem "Retângulo", "Revelar tudo" e "Luz nos aliados". 📐 abre os moldes (linha, círculo, cone). `Alt+clique` faz um ping para todos. 🧱 lista as barricadas. Luz de um token: menu do token. Item no chão: toque duplo no ícone ou tecla `G`.

**Escudo (Mestre):** `Shift+S` ou 🛡 no mapa. Aba Encontros para salvar um grupo e levá-lo ao mapa; aba Diário, "Gerar resumo da sessão".

**IA:** no conselho do turno de uma criatura, troque o perfil no seletor.

**Ficha:** conjure um ritual e use "Desfazer" no cartão; "Escolher ações favoritas" no topo; aba Inventário (busca, filtro, carregador); estrelas na lista de rituais; "Dossiê (PDF)" no cabeçalho.

**Bancada:** abra um documento e use "📖 Leitura imersiva". No mural, busca no topo, botão do minimapa e rótulo de cor ao editar um fio.

**Vila:** Boutique › Guarda-Roupa › "Salvar o visual atual"; Minha Casa › Decorar, no fim fica a estante; missões no Mural.

**Fila de salvamento:** edite a ficha com a rede desligada, religue e veja o aviso de envio. Para o conflito, mude a mesma ficha pelo Mestre enquanto o jogador está sem rede.

## Resultado dos testes

Bateria completa na versão final, no Edge sem janela com Supabase falso: **todos passaram** (`validar`, `teclado`, `contraste`, `profundo`, `onda2` a `onda19_expediente`) e `gerar_arcade_meta.py --conferir` em dia.

- `onda19_expediente.py` (novo): 170 verificações, 0 falhas. Cobre as sete fases, telas em 1366×768, 768×1024 e 390×844 e ausência de erros no console.
- `onda9.py` tinha 8 falhas **antes** de qualquer mudança desta rodada e passou na bateria final; trate-o como instável.

Os testes não alcançam o Supabase real, vários aparelhos, o som, celular físico, iOS nem Firefox.

## Validar à mão (Supabase e aparelhos reais)

1. Dois aparelhos: clima, cartões, sons, pings e moldes chegando ao jogador.
2. Fila de salvamento com rede real caindo (modo avião no celular) e o caso de conflito; conferir com o jogador logado que a RLS aceita o reenvio.
3. Encontros e diário do Mestre: conferir no console do jogador que `campaign_store` não devolve `encontros` nem `diario`.
4. Mestre sem rede mexendo na mesa: ao voltar, posições que jogadores moveram nesse intervalo podem ser sobrescritas pela cópia do Mestre; o aviso na tela pede para conferir.
5. Ouvir os sons novos e a música abaixando (os testes não ouvem).
6. Celular real: leitura imersiva (lupa), mesa de som, guarda-roupa e dossiê no iPhone.

## Decisões que tomei (confirme)

- A música abaixa sozinha por padrão e o clima troca a trilha ambiente por padrão.
- Ping com `Alt+clique` (`Shift+clique` só para o jogador, porque no Mestre o Shift seleciona).
- A luz do token abre a névoa, mas não muda o cone de visão. Moldes ignoram paredes.
- Barricada tem integridade editável (`barricadaVida`, padrão 20); o Mestre aplica o dano à mão.
- A relação do Ciclo no cartão de conjuração é só informativa. O carregador é visual e nunca bloqueia o tiro.
- O filtro de custo dos rituais é "Posso pagar" e não há filtro por Estágio (os rituais não têm estágio). A busca do Manual já ignorava acentos.
- O dossiê é uma folha nova; o `60q` continua sendo o PDF do Manual.
- Visuais salvos: até 8, guardam só pelagem, chapéu e acessório.
- A fila vale para o salvamento da ficha e o estado da mesa; ajustes rápidos de recurso na mesa continuam sem fila.

## Não alterado

Nenhuma regra de combate, a trava de turno nem a RLS. Não há SQL novo.
