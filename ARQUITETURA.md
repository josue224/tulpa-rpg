# ARQUITETURA — TULPA RPG (modular)

O antigo `index.html` (um arquivo de ~3,2 MB / 23.611 linhas) foi **fatiado sem alterar uma linha de código**: cada arquivo abaixo é um trecho contíguo e exato do original. A coluna "Linhas orig." diz de onde cada trecho veio (útil para localizar referências antigas como "linha 7745").

Roda direto no GitHub Pages (`usuario.github.io/tulpa-rpg/`): sem bundler, sem build, sem `type="module"`, caminhos relativos (`css/…`, `js/…`).

## Regras que NÃO podem ser quebradas

1. **A ordem das tags `<script>` e `<link>` no `index.html` é a ordem de execução original.** Não reordene, não pule arquivo, não adicione `defer`/`async`/`type="module"`.
2. **`js/09` até `js/61` são pedaços consecutivos do antigo script único `<script id="tulpa-etapa3">`**, que era um IIFE gigante `(()=>{ … })();`. O invólucro `(()=>{` / `})();` foi removido (era o que impedia dividir). Consequência: tudo que antes era privado desse closure (`const E`, `T3`, `CB`, `ACH`, `function performAttack…`) agora é **escopo global compartilhado** entre esses arquivos — exatamente como era entre as "Etapas" dentro do closure.
3. **Não declare no topo de um arquivo um nome que já exista em outro** (`const`/`let`/`class` repetido dá `SyntaxError: Identifier … has already been declared` e derruba o arquivo inteiro). Antes de criar um nome de topo novo: `grep -rn "const NOME\b\|function NOME\b" js/`.
4. **`js/61-init.js` tem que ser o ÚLTIMO.** Ele completa `T3` e dispara `initTheme / renderSheetTabs / initNav / initPerseus / render`. Código novo de Etapa entra num arquivo novo **antes** dele (ex.: `js/60b-etapa60-xxx.js`) e ganha uma `<script>` na posição certa.
5. Funções de um arquivo podem chamar funções de arquivos **posteriores** (eram içadas dentro do closure), mas **só depois que tudo carregou** (eventos, timers, cliques). Não execute isso no topo do arquivo, no momento do carregamento.
6. O padrão do projeto de "encadear" funções (`const _x=fn; fn=function(){…_x()…}`) continua válido: ele reatribui o binding global.

## Cache (importante no GitHub Pages)

O Pages manda os arquivos com cache de ~10 min. Como os arquivos agora dependem uns dos outros, um visitante poderia receber um `js/20` novo com um `js/22` antigo. Por isso todo `src`/`href` local leva `?v=TOKEN` (hoje `?v=2026112902`). **A cada deploy que mude qualquer arquivo, troque o token em todas as tags:**

```bash
sed -i 's/?v=[^"]*"/?v=NOVO_TOKEN"/g' index.html   # ex.: NOVO_TOKEN = 20261123a
```

(O `<meta name="tulpa-build">` do `<head>` continua como estava; atualize-o à parte, se quiser.)

## Ordem de carregamento (resumo)

```
<head>   css/01-base-layout.css  →  supabase-js (CDN)
<body>   markup (portal, app, modais)  →  scripts/CSS intercalados na MESMA posição dos blocos originais:
         js/01 → js/02 → css/02 → js/03 → css/03 → js/04 → js/05 → js/06 → css/04 → js/07 → css/05 → js/08 → css/06
         → css/07 → css/08 → css/09 → css/10 (App Shell) → css/11 (Fichas) → css/12 (Manual/Alterações) → css/13 (Arcade/mapa) → css/14 (Polimento) → css/15 (Ficha: regras) → css/16 (Corpo a corpo) → css/17 (Tiroteio) → css/18 (Itens caídos) → css/19 (Manual: regras) → css/20 … css/23 → css/24 (Reconciliação do Manual)
         → js/09 → js/09b → js/10 … js/28 → js/32 → js/33 → js/35 … js/49 → js/60b (App Shell) → js/60c (Fichas) → js/60d (carregador)
         → js/60g (Ficha: regras) → js/60h (Corpo a corpo) → js/60i (Tiroteio) → js/60j (Itens caídos) → js/60k (Manual: regras) → js/60l (Sincronização) → js/60m (Mapa em branco) → js/60n (Ações das especializações) → js/60o (Barricadas) → js/60p (Reconciliação do Manual) → js/60q (Exportar PDF) → js/60r (Bancada & Investigação) → js/60s (Quadro de Pesquisa + motor) → js/60t (Guia do Mestre) → js/60u (Manual Grimório) → js/61   (61 = inicialização, sempre por último)
         … → js/60y (Visão) → js/60z (Ajuda "?") → js/60za (Intervalo) → js/60zb (Áudio entre abas) → js/60zc (Música) → js/60zd (Mão levantada)
         → js/60ze (Palco de quem fala) → js/60zf (Rolagens, Recursos e menu do token) → js/60zg (Bestiário no mapa)
         → js/60zk (Quarto do Perseus) → js/60zl (Colecionáveis) → js/60zm (Visitas, recados, fotos e trocas) → js/60zn (Login, missões e conquistas) → js/60zr (Perseus por lugar) → js/61
         (css/43 Vila e tela de carregamento)
         (CSS novos no fim da cascata: … css/29 → css/30 (Ajuda "?") → css/31 (Intervalo) → css/32 (Áudio/Música) → css/33 (Mão levantada) → css/34 (Defesa e aprimoramentos) → css/35 (Palco e atalhos da Mesa) → css/36 (Seleção de tokens no mapa) → css/37 (Arcade: som, bots, espectador, inclinação) → css/38 (Perseus: quarto, álbum, visitas, diário) → css/39 (Arcade: Blackjack e Stop!) → css/40 (Arcade: Código do Véu e Esboço Oculto) → css/41 (Arcade: Chama & Abismo e Sorvete Quebrado))

Sob demanda (sem <script>; o js/60d baixa cada arquivo uma única vez):
  NÚCLEO (1ª abertura do Arcade): js/60f → 29 → 30 → 31 → 34 → 50 → 60zh → 60zi → 60zj → 60zo (meta)
  MÓDULO DO JOGO (ao abrir, criar sala ou aceitar convite): 51 … 60, 60q-arcade-lote7, 60r-arcade-lote8,
     60s-arcade-lote9, 60t-arcade-lote10, js/games/*.js (mapa jogo → arquivos em GAME, no js/60d)
  VILA (ao entrar): js/60zp-vila-motor → js/60zs-vila-guarda-roupa → js/60zq-vila-areas → js/60zz-guarda-memoria
```

Os `<link rel="stylesheet">` ficam no `<body>`, na posição de cada `<style>` original, para manter a cascata idêntica (inclusive em relação a estilos que o JS injeta no `<head>`).

## CSS (`css/`)

| Ordem | Arquivo | Linhas orig. | Tamanho | Conteúdo |
|---|---|---|---|---|
| 1 | `01-base-layout.css` | 14–34 + 38–41 | 13 KB | Variáveis (:root), reset, topbar, painéis, botões, modais, toast, grids, responsivo; portal (#portal) e estado app-locked. |
| 2 | `02-cena-ferramentas.css` | 266 | 0.7 KB | Estilo de .scene-tools / .scene-eye. |
| 3 | `03-cena-visibilidade.css` | 311–312 | 0.7 KB | Atualização de visibilidade da cena e combate. |
| 4 | `04-tema-pergaminho.css` | 1108–1119 | 3.7 KB | Paleta clara de pergaminho que sobrepõe a base escura. |
| 5 | `05-mesa-legivel.css` | 1125–1184 | 4.9 KB | Fundo claro / texto escuro na Visão de Mesa, histórico de rolagens. |
| 6 | `06-ficha-etapa3.css` | 1380–1673 | 28 KB | Recursos +/-, abas da ficha, inventário, estados, combate. |
| 7 | `07-visual-etapas-5-24.css` | 1676–2796 | 100 KB | Acabamento visual, paletas, Visão de Mesa, chat, mini-games, combate no mapa, Arcade, Perseus (Etapa 20/22/23/24), conquistas. |
| 8 | `08-esteticas.css` | 2797–2916 | 16 KB | Camada estrutural da Galeria de Estéticas: [data-aesthetic], botões gloss/gel, textura da tela, galeria. |
| 9 | `09-visual-etapas-26-39.css` | 2917–3424 | 43 KB | Arcade pelo menu, Despertar, transmissão de tela, Alterações do Sistema, Óbolos, Manual Vivo, símbolos, ciclo elemental, Sub-Elementos, bestiário, Arcade 2.0. |
| 10 | `10-app-shell.css` | novo | 27 KB | **Onda 1 · App Shell + Mesa VTT (v2)**: tokens estruturais (escala 4/8 px), rail/barra inferior e a Mesa como estação de trabalho de janela inteira (barra única de 44 px, roster 216 px, mapa protagonista, dock 3×2 retrátil, ferramentas e visão do Mestre flutuando sobre o mapa). Só estrutura: cores e fontes vêm das variáveis das estéticas. |
| 72 | `72-ficha.css` | novo | 40 KB | **Ficha** (substitui o `11-fichas.css`): folha, coluna de áreas, faixa fixa, Visão geral em 3 colunas e uma composição por área; só estrutura e tons, cor vem da estética |
| 12 | `12-docs.css` | novo | 3 KB | **Onda 3 · Manual Vivo e Alterações do Sistema**: no desktop viram área de trabalho ao lado do rail (índice lateral fixo, coluna de leitura de 76ch, busca em destaque, lista alinhada). No celular mantém a tela cheia de antes. Busca com ícone e contagem de resultados, campos de 44px, placeholder com contraste ≥ 5:1 nos 4 temas testados, cabeçalho do Manual em duas linhas no celular, Alterações em 2 colunas alinhadas no desktop. Sem JS novo. |
| 13 | `13-arcade-mapa.css` | novo | 3 KB | **Onda 4 · Tulpa Arcade e mapa**: vitrine do Arcade com faixa de filtros limpa, cards de mesma altura com botões alinhados, ordem mobile (filtros → salas → jogos); no celular a barra de ferramentas do mapa vira uma faixa única rolável. Não mexe nos jogos em tela cheia. **v2:** vitrine e Quarto do Perseus herdam fundo e texto da estética (antes o fundo era fixo escuro e quebrava nos temas claros), chips de dificuldade e botão voltar com cores do tema, abas do Perseus em linha própria, no celular os jogos vêm antes de Salas e Placar, estilos da barra de filtros do `js/60e`. |
| 14 | `14-polish.css` | novo | 2 KB | **Onda 5 · Polimento**: com estética/paleta ativa (`body.t3-pal`), o texto das abas da ficha e do topbar passa a seguir `--text` (antes usava cores fixas do tema clássico e ficava ilegível em estéticas claras); foco de teclado visível nos controles novos. |
| 15 | `15-ficha-regras.css` | novo | 11 KB | **Onda 9**: benefícios dos atributos, interruptor da Blindagem de Lucidez, seletor Perícias/Especializações, contexto social e lista de vertentes (só layout; alvos de 44 px; 390 px). |
| 16 | `16-combate-cac.css` | novo | 2 KB | **Onda 10**: marcador de Reação (área de toque de 44 px), botões de bloqueio e painel de corpo a corpo (só layout). |
| 17 | `17-tiroteio.css` | novo | 2 KB | **Onda 11**: seletor do Tiroteio Tático, botões de resposta ao tiro e painel da ficha (só layout). |
| 18 | `18-itens-caidos.css` | novo | 3 KB | **Onda 12**: ícones dos itens no chão, ficha do item e botão “Pegar Item” sobre o mapa (só layout; fundo escuro próprio, como a barra de combate). |
| 19 | `19-manual-regras.css` | novo | 2 KB | **Onda 13**: cartões das vertentes no Manual, editor de efeitos do Mestre, opção de situação na ficha e na Mesa (só layout). |
| 20 | `20-sync-status.css` | novo | 1 KB | **Onda 1**: indicador de sincronização (`.sync60`), ponto cheio/anel/riscado conforme o estado. |
| 21 | `21-mapa-guia.css` | novo | 1 KB | **Onda 2**: guia sobre o mapa em branco (`.map-guide20`) e altura mínima do `#mapStage`. |
| 22 | `22-polish-pro.css` | novo | 12 KB | **Onda 3 · Polimento profissional**: tokens `--mo-*` (em `body`), entradas só com transform/opacity, hover/foco, alvos de 44 px no celular, hierarquia de rótulos e barras, e as atmosferas por família (`--fam` em `body::after`, `#aeTex` atrás do conteúdo, grão de painel em `--ae-fill` sem vidro). |
| 23 | `23-vertentes-acoes.css` | novo | 2 KB | **Onda 4**: cartões `.vta-*` do painel Ações das especializações e `.bar-opts`/`.bar-row` do menu de barricadas. Só estrutura (cores e raios vêm da estética). |
| 24 | `24-manual-reconciliar.css` | novo | 3 KB | **Onda 5**: avisos de texto desatualizado do Mestre (`.rec-note`, `.rec-top`, `.rec-hist`), diferença por palavra (`.rec-d` riscado, `.rec-i` sublinhado: nunca só cor) e o aviso de Desfazer (`.rec-snack`). Só estrutura, alvo de 44 px, sem rolagem lateral em 390 px. |
| 25 | `25-bancada.css` | novo | 9 KB | **Bancada (Onda 1)**: aba `#bn60r` (`.bn-*`), lista e detalhe em duas colunas no PC e uma no celular, selos de status (borda sólida/tracejada/pontilhada/dupla: nunca só cor), editor rico, vidro só com `data-ae-glass="1"`. |
| 26 | `26-quadro.css` | novo | 14 KB | **Quadro (Onda 2)**: seletor Documentos/Quadro (`.bn-views`, `.bn-qwrap`) e o motor do mural (`.qd-*`): palco com grade de pontos, nós, âncoras, conexões SVG, barras flutuantes (faixas roláveis no celular, alvos 44 px), minimapa, menus, vidro só nas barras. Cores só de variáveis, exceto post-its e fios (dados). |
| 27 | `27-guia-mestre.css` | novo | 9 KB | **Guia do Mestre (Onda 3)**: `.gm-*` (seções recolhíveis, cards do Pinboard, relógios SVG, checklist, fluxograma, diálogo de revelação). Só variáveis; exceções: cores dos relógios e o vermelho da conexão de falha (dados). Sem vidro. |
| 28 | `28-grimorio.css` | novo | 14 KB | **Manual Grimório (Onda 4)**: `.gr-*` (barra de modos, livro, página, folha 3D, capa, índice, fitas, controles). Papel/tinta/ouro vêm do JS (`--gr-*` em `#grWrap`); o CSS só usa `--panel --text --accent --line --ae-rad --ae-brad --f-ui --f-display`. Sem vidro, exceto as fitas com `body.t3-pal[data-ae-glass="1"]`. |
| 29 | `29-cropper-npc.css` | novo | 5 KB | Recortador de imagem e NPC sem ficha. |
| 30 | `30-ajuda.css` | novo | 8 KB | **Bloco 1 · Onda 1**: botão “?” e caixa de explicação (`#ajPop`, folha inferior no celular), títulos da Mesa e das abas do painel, chat do painel, seletor Geral/Pessoal da Bancada. |
| 31 | `31-intervalo.css` | novo | 8 KB | **Bloco 1 · Onda 1**: tela do Intervalo dentro da Mesa (`#mesaPause`), trava visual, aviso fixo `#ivDock` (menu no PC, faixa no celular) e mudo no Arcade. |
| 32 | `32-audio-musica.css` | novo | 6 KB | **Bloco 1 · Onda 2**: aviso `#abaAudio` (aba muda) e aba Música (`.mx-*`). Só estrutura, alvos de 44 px. |
| 33 | `33-mao-alerta.css` | novo | 5 KB | **Bloco 1 · Onda 2**: cartão grande `#maoAlerta` (pulso, selo minimizado, movimento reduzido) e rolagem da lista de mãos na barra da Mesa. |
| 34 | `34-defesa-aprimoramentos.css` | novo | 2 KB | **Ciclo 28/11 · Onda 3**: os dois números de defesa (`.def-duo`, `.def-chip`), janela Aprimorar (`.wm35-*`) e quebra de linha dos botões da defesa contra tiros. |
| 35 | `35-palco-mesa.css` | novo | 13 KB | **Ciclo 28/11 · Onda 4**: retrato de quem fala (`.palco`), seletor e painel de Rolagens (`.mesa-pop`), botões e quadro de Recursos (`.mesa-hud`, `.mesa-res`, `body.mesa-res-off`), ações no menu do token e Bestiário no mapa. |
| 36 | `36-mapa-grupo.css` | novo | 4 KB | **Ciclo 28/11 · Onda 5**: barra da seleção de tokens (`.sel-bar`, `.map-stage.sel-on`) e foco do mapa pelo teclado. Só estrutura. |
| 37 | `37-arcade-onda6.css` | novo | 7 KB | **Ciclo 28/11 · Onda 6**: botão e painel de som (`#mgOst`, `.ost60`), interruptor de bots (`.bots60`), barra do espectador (`.spec60`), inclinação (`.giro60`) e o contraste do texto de apoio da sala. Os botões de toque ficam no `css/13`. |
| 39 | `39-arcade-lote7.css` | novo | 9 KB | **Expansão do Arcade, Onda 1**: painel HTML (`.mg-ui.l7-panel`) do Blackjack e do Stop!, folha, votação, placar, duas colunas em tela larga e celular deitado. Só variáveis do tema. |
| 40 | `40-arcade-lote8.css` | novo | 11 KB | **Expansão do Arcade, Onda 2**: painel HTML (`.mg-ui.l8-panel`) do Código do Véu e do Esboço Oculto, ferramentas da lousa, chat, álbum e galeria, escolha de papéis na sala, duas colunas em tela larga e celular deitado. |
| 41 | `41-arcade-lote9.css` | novo | 3 KB | **Expansão do Arcade, Onda 3**: barra de botões do Chama & Abismo (`.mg-ui.l9-bar`, só sem controle de toque) e a tela de resultado dos dois jogos (`.l9-over`). Só variáveis do tema. |
| 42 | `42-arcade-lote10.css` | novo | 5 KB | **Expansão do Arcade, Onda 4**: fila de ações e loja da Taverna (`.mg-ui.l10-queue`, `.mg-ui.l10-shop`), placar em linha própria na tela cheia, salão e fila lado a lado no celular deitado. Só variáveis do tema. |

> `08-esteticas.css` é a camada estrutural da Galeria de Estéticas (`[data-aesthetic]`, botões gloss/gel, textura). As paletas/temas em si são montados pelo JS (`js/38-esteticas.js`).

## JavaScript (`js/`)

Arquivos `01`–`08` são os scripts que já eram separados no original (cada um com seu próprio isolamento de erro). Arquivos `09`–`61` são as fatias do antigo closure.

**Sem `<script>` no `index.html`** (o `60d` injeta sob demanda): o núcleo do Arcade, um módulo por jogo e a Vila (`60zp`, `60zs`, `60zq`). Veja a seção "Carga por jogo e Vila do Perseus".

| Ordem | Arquivo | Linhas orig. | Tamanho | Conteúdo |
|---|---|---|---|---|
| 1 | `01-dados-base.js` | 142–196 | 57 KB | Dados base do sistema: BASE_SKILLS, vocações, trilhas, ficha em branco (blank) e dados originais. |
| 2 | `02-portal-campanhas.js` | 200–263 | 23 KB | Portal · campanhas e perfis: Camada de campanhas, perfis, mesa compartilhada local, barreira de fichas e catálogo de rituais. |
| 3 | `03-cena-visibilidade.js` | 269–307 | 8.3 KB | Cena · visibilidade e som das rolagens: IIFE: som nas rolagens, visibilidade da cena (só Mestre), bônus de equipe. |
| 4 | `04-sons-efeitos.js` | 317–363 | 17 KB | Sons sintetizados e efeitos temporários: IIFE: sons sintetizados, persistência de efeitos temporários, habilidade de vocação consumida na rolagem. |
| 5 | `05-supabase-auth.js` | 368–525 | 10 KB | Supabase · autenticação: IIFE: cliente Supabase (URL + chave publicável), login, recuperação de senha, window.tulpaSupabase. |
| 6 | `06-supabase-campanhas-fichas.js` | 530–1104 | 35 KB | Supabase · campanhas, personagens e fichas (Etapa 2): IIFE: campanhas, personagens, fichas e sincronização em tempo real. |
| 7 | `07-combate-entrypoints.js` | 1122 | 0.3 KB | Combate · pontos de entrada: Listener de clique para #beginCombat e #rollNpcReflexes. |
| 8 | `08-mesa-rolagens.js` | 1187–1377 | 14 KB | Mesa · rolagem de perícias compartilhada: IIFE: rolagem de perícias na mesa, pop-up e histórico. |
| 9 | `09-catalogos-manual.js` | 3428–3864 | 90 KB | Catálogos do Manual V1.2: Armas, proteções, equipamentos, vocações, trilhas, rituais e sub-elementos (dados puros). |
| 9b | `09b-catalogo-vertentes.js` | novo | 20 KB | **Onda 8**: `PERICIA_DEFS` (18) e `VERT_DEFS` (48 vertentes: id estável, perícia, atributos, descrição, efeitos estruturados, `requiresTraining`). Listas vivas, reconstruídas pelo `js/40` com `rules.pericia`/`rules.vert`. |
| 10 | `10-motor-regras.js` | 3865–4163 | 20 KB | Motor de regras: Lógica pura sem DOM: carga, modificadores, rolagem, dano, defesa, morrendo, lucidez, descanso. |
| 11 | `11-ficha-nucleo.js` | 4164–4472 | 26 KB | Núcleo da ficha: Etapa 3: T3, cálculo unificado, persistência, recursos, navegação; aparência/tema/preferências. |
| 12 | `12-ficha-abas.js` | 4473–4757 | 43 KB | Abas da ficha: Visão geral, inventário, estados, lucidez/êxtase/trauma, combate & defesa, descanso. |
| 13 | `13-combate-habilidades.js` | 4758–5603 | 87 KB | Habilidades, rituais e combate (fichas): Modal de rolagem, efeitos entre personagens (fx), habilidades, rituais, processamento de linhas, defesa, turno, ataque, painel de combate na mesa. |
| 14 | `14-perseus-conhecimento.js` | 5604–5835 | 34 KB | Perseus · base de conhecimento: Base K de conhecimento do assistente Perseus. |
| 15 | `15-assets-perseus-img.js` | 5836–5837 | 49 KB | **Asset base64 — não editar.** Asset · PERSEUS_IMG (base64): Imagem do Perseus em base64 (49 KB). Não precisa ser editado. |
| 16 | `16-perseus-motor.js` | 5838–6101 | 22 KB | Perseus · motor e interface: Personalidade, navegação, busca, mensagens, revisão da ficha, tours, interface. |
| 17 | `17-regras-etapa4.js` | 6102–6270 | 17 KB | Etapa 4 · regras do Manual V1.2: Sonolento, reações, invocações, perícias, Modo Criação Livre, Arsenal Mental, botão do Mestre. |
| 18 | `18-perseus-ia.js` | 6271–6478 | 27 KB | Perseus · IA: Provedores de IA (Pollinations, Gemini, Groq) + base local; conhecimento das novidades. |
| 19 | `19-som-foto-narrador.js` | 6479–6773 | 24 KB | Etapa 5 · som, foto e narrador: Motor de som, foto de perfil, efeitos de rolagem, Perseus narrador. |
| 20 | `20-visao-mesa.js` | 6774–7753 | 88 KB | Etapa 6 · Visão de Mesa: Armazenamento da mesa, canal ao vivo/presença, lugares, rolagens, notas, documentos, música, comandos do Mestre. |
| 21 | `21-mapa-tatico-base.js` | 7754–8140 | 34 KB | Etapa 7 · mapa tático (base): Montagem do mapa, câmera, ponteiro, menu do token, desenho, mapas guardados. |
| 22 | `22-call-voz-chat.js` | 8141–8715 | 43 KB | Etapas 8–9 · call de voz e chat: Chamada de voz estilo Discord (entrar/sair, segundo plano, recuperação de voz) e chat da mesa. |
| 23 | `23-mapa-motor-tatico.js` | 8716–9603 | 63 KB | Etapa 10 · motor tático: Geometria, colisão, campo de visão, névoa, editor do Mestre, portas, luz, movimento, rede. |
| 24 | `24-notas-guia.js` | 9604–10000 | 2 KB | Etapa 11 · versão do site, ponto de novidade e a casquinha de `T3.openGuide`. |
| 24b | `24b-guia-texto.js` | novo | 110 KB | Texto e janela do guia (`GUIDE11`). Sob demanda (pacote `guia`). |
| 25 | `25-minigames-intervalo.js` | 10001–10430 | 34 KB | Mini-games de intervalo (motor): Janela, salas, partida, placar, tela cheia e ligação com o intervalo. |
| 26 | `26-minigames-jogos-mao.js` | 10431–11143 | 59 KB | Mini-games (os 6 jogos) e Levantar a Mão: Volley, Voo Além do Véu, Salto Astral, Coleta de Essência, Eco da Memória, Velha; Levantar a Mão. |
| 27 | `27-combate-no-mapa.js` | 11144–11826 | 60 KB | Etapa 15 · combate no mapa tático: Iniciativa, movimento por turno, alcance/linha de visão, ataque no mapa, mira, arremesso, efeitos, barra da ordem. |
| 28 | `28-arcade-base.js` | 11827–12349 | 44 KB | Etapa 17 · Arcade (base e 3 jogos): Hub do Arcade, conquistas, Ritual Rhythm, Defesa do Santuário. |
| 29 | `29-arcade-jogos-a.js` | 12350–12715 | 32 KB | Arcade · Fuga, Julgamento, Poço, Trono: Fuga Além do Véu, Julgamento da Essência, Poço das Almas, O Trono do Mestre. |
| 30 | `30-arcade-jogos-b.js` | 12716–13088 | 36 KB | Arcade · UNO, Clicker, Rinha, Corrida: UNO Teosófico, Teosofia Clicker, Rinha de Tulpas, Corrida do Véu. |
| 31 | `31-arcade-jogos-c.js` | 13089–13540 | 34 KB | Arcade · DOOM, Salto, Labirinto: DOOM: Colapso Mental, Salto para o Vazio, O Labirinto do Abismo. |
| 32 | `32-mapa-hud-selecao.js` | 13541–13825 | 20 KB | Mapa · HUD, seleção e Espectador: HUD nos tokens, seleção múltipla, mover o grupo, copiar/colar/duplicar e desfazer (ciclo 28/11, Onda 5), vários mapas, Modo Espectador. |
| 33 | `33-perseus-visita-loja.js` | 13826–14452 | 60 KB | Etapa 20 · Visitar o Perseus: Quarto do Perseus, loja de visual, conquistas, ranking da mesa. |
| 33b | `33b-perseus-material.js` | — | 10 KB | Volume das vestimentas do Perseus: rampa de cor, tecido, borda e sombra, brilhos animados |
| 34 | `34-arcade-3-jogos.js` | 14453–14772 | 29 KB | Etapa 21 · três jogos do Arcade: Sudoku Teosófico, Corredor do Vazio, Block Blast Astral. |
| 35 | `35-mestre-visoes-ia-inimigos.js` | 14773–15400 | 51 KB | Etapas 22–23 · visões do Mestre, IA de inimigos, furtividade: Visões do Mestre, cones/rotas, IA dos inimigos, portas furtivas e som, mapa limpo, rolagens privadas. |
| 36 | `36-assets-perseus-gif.js` | 15401–15405 | 513 KB | **Asset base64 — não editar.** Asset · PGIF24 (base64): GIFs/WebP do Perseus em base64 (524 KB). **Sem `<script>` no `index.html`:** o `js/37` baixa na primeira reação (com movimento reduzido nunca baixa). |
| 37 | `37-perseus-animator.js` | 15406–15492 | 6.1 KB | Etapa 24 · PerseusAnimator: Animações do Perseus (sem gravata). |
| 38 | `38-esteticas.js` | 15493–15691 | 26 KB | Etapa 25 · Galeria de Estéticas: Estéticas (data-aesthetic), galeria e aplicação dos temas. |
| 39 | `39-menu-despertar-transmissao.js` | 15692–16046 | 25 KB | Etapas 26–28 · menu do Arcade, Despertar, Transmitir Tela: Arcade pelo menu, configurações limpas, Despertar (Trilha), Transmitir Tela (getDisplayMedia + WebRTC). |
| 40 | `40-alteracoes-sistema.js` | 16047–16636 | 52 KB | Etapa 29 · Alterações do Sistema: Central do Mestre: edição inline, avisos por Perseus "!". |
| 41 | `41-obolos.js` | 16637–16954 | 28 KB | Etapa 30 · Óbolos: Quarto, visitas, cápsulas, missões, apostas (fora das regras). |
| 42 | `42-manual-texto-base.js` | 16955–17146 | 31 KB | Etapa 31 · Manual Vivo (texto base): Texto base do Manual Oficial. |
| 43 | `43-manual-vivo.js` | 17147–17532 | 37 KB | Etapa 31 · Manual Vivo (motor): Manual Vivo: fonte única da verdade, sincronizado com fichas, combate e alterações. |
| 44 | `44-manual-tabelas.js` | 17533–17750 | 20 KB | Etapa 31b · tabelas editáveis: Tabelas editáveis do Manual Vivo. |
| 45 | `45-assets-simbolos-rituais.js` | 17751–17752 | 176 KB | **Asset base64 — não editar.** Asset · RSYM32 (SVG dos rituais): Símbolos SVG dos rituais (180 KB). Não precisa ser editado. |
| 46 | `46-simbolos-rituais.js` | 17753–17894 | 9.0 KB | Etapa 32 · símbolos dos rituais: Renderização dos símbolos dos rituais. |
| 47 | `47-assets-rituais-sub.js` | 17895–17896 | 35 KB | **Asset base64 — não editar.** Asset · RART34 (SVG): Arte SVG dos rituais/sub-elementos (35 KB). Não precisa ser editado. |
| 48 | `48-ciclo-elemental.js` | 17897–18036 | 13 KB | Etapa 33 · Ciclo Elemental: Diagrama do Ciclo Elemental (Fé → Natureza → Inexistência → Ilusão → Verdade). |
| 49 | `49-expansao-subelementos.js` | 18037–18478 | 40 KB | Etapas 34–37 · Sub-Elementos e Expansão (Ondas 2–3): Sub-Elementos, itens vivos e aprimoramentos, bestiário/IA/fases/sinergias, catálogos editáveis. |
| 50 | `50-arcade2-onda1.js` | 18479–19266 | 72 KB | Etapas 38–39 · Arcade 2.0 Onda 1: Preparação/avaliação, Fuga, Ritual Rhythm 2.0. |
| 51 | `51-arcade2-onda2.js` | 19267–19751 | 48 KB | Etapas 40–41 · Arcade 2.0 Onda 2: Arcade 2.0 Onda 2. |
| 52 | `52-arcade2-onda3.js` | 19752–20235 | 51 KB | Etapas 42–43 · Arcade 2.0 Onda 3: Arcade 2.0 Onda 3. |
| 53 | `53-arcade2-onda4.js` | 20236–20674 | 51 KB | Etapas 44–45 · Arcade 2.0 Onda 4: Arcade 2.0 Onda 4. |
| 54 | `54-arcade2-onda5.js` | 20675–21044 | 40 KB | Etapas 46–47 · Arcade 2.0 Onda 5: Arcade 2.0 Onda 5. |
| 55 | `55-arcade2-onda6.js` | 21045–21697 | 73 KB | Etapas 48–49 · Arcade 2.0 Onda 6: Arcade 2.0 Onda 6. |
| 56 | `56-arcade2-onda7.js` | 21698–22284 | 70 KB | Etapas 50–51 · Arcade 2.0 Onda 7: Arcade 2.0 Onda 7. |
| 57 | `57-arcade2-onda8.js` | 22285–22659 | 47 KB | Etapas 52–53 · Arcade 2.0 Onda 8: Arcade 2.0 Onda 8. |
| 58 | `58-arcade2-onda9.js` | 22660–22989 | 41 KB | Etapas 54–55 · Arcade 2.0 Onda 9: Arcade 2.0 Onda 9. |
| 59 | `59-arcade2-onda10.js` | 22990–23320 | 39 KB | Etapas 56–57 · Arcade 2.0 Onda 10: Arcade 2.0 Onda 10. |
| 60 | `60-arcade2-onda11.js` | 23321–23604 | 31 KB | Etapas 58–59 · Arcade 2.0 Onda 11: Arcade 2.0 Onda 11 (inclui Jogo da Velha 2.0). |
| 60b | `60b-app-shell.js` | novo | 9 KB | **Onda 1 · App Shell**: monta o rail (desktop) / barra inferior (celular), destaca a tela atual e cria os botões Jogadores/Painel da Mesa. Só aciona o que já existe (`#openTable`, `T3.manualOpen`, `T3.arcGo`, `T3.petOpen`, `T3.sysOpen`, `T3.openSettings`, `T3.back`). Usa IIFE: não cria nomes globais. Roda ANTES do `61`. **v2:** `adoptMore()` move (não recria) `.mb-right`, `#mbArc26` e `#mbScr28` da barra da Mesa para o popover `#mbMore60` (botão `#mbMoreBtn60`); IDs e handlers dos outros arquivos seguem valendo. |
| 60c | `60c-fichas.js` | novo | 21 KB | **Ficha**: faixa `#sheetHead60` (recursos com menos e mais por `setResource`, Defesa Base e Defesa, estados), as 13 áreas em 3 grupos com o dado atual, seletor `#shArea60` no celular e a Visão geral `#fo60`. Pinta depois de `render`/`renderStats`, sem temporizador. Publica `T3.ficha` (`go`, `paint`, `prancha`, `registros`) |
| 60zzz | `60zzz-ficha.js` | novo | 7 KB | Acabamento das áreas da ficha (linhas de perícia, Mais no inventário, Rituais × Textos). O `js/49` procura `<div class="inline" style="margin-top:4px">` no `itemLine`: não mude esse trecho |
| 60zzz | `60zzz-perseus-voz.js` | novo | 3 KB | `T3.perseusVoz`: miado por humor (`humor(mood)`) e passinhos na Vila (`passo()`), de `assets/perseus/som` (gerado por `tools/perseus/audio.py`). A arte do Perseus (`assets/perseus-*.webp` e o `PERSEUS_IMG` do `js/15`) é gerada por `tools/perseus/arte.py`: não edite à mão |
| 60d | `60d-arcade-loader.js` | novo | 11 KB | Carregador sob demanda (núcleo, módulo por jogo, Vila), tela de carregamento e limpeza da partida. Também os pacotes fora do Arcade (`PACOTE`, `T3.sob(nome)`): `simbolos` (45), `guia` (24b), `manual` (60p, 60q, 60u), `bancada` (60s, 60t, 60zt-bancadas) e `recorte` (60v). `window.tulpaToken(caminho)` dá o `?v=` de um arquivo. |
| 60f | `60f-arcade-gfx.js` | novo | 40 KB | **Motor gráfico do Arcade** (`window.GFX60`): sprites e tilesets procedurais, paralaxe, luz/glow, partículas, hit-stop visual e HUD. Sem `<script>`: entra pela `QUEUE` do `60d`. Ver a seção própria abaixo. |
| 60g | `60g-ficha-regras.js` | novo | 17 KB | **Onda 9 · Ficha**: envolve `renderAttributes`/`renderStats`/`renderMind`/`renderSkills`; expõe `T3.socialTake(perícia)` (bônus social da próxima rolagem) e `T3.renderEspecializacoes()`. Rola por `rollSkill(perícia,atributo,{vert|generalista,label})`. |
| 60h | `60h-combate-cac.js` | novo | 23 KB | **Onda 10 · Corpo a corpo**: marcador de Reação, Guarda, manobras (linhas `man`/`manres`), agarrão, empurrão no aparelho do Mestre, painel na Mesa e na ficha; envolve `processRow`, `applyFxLocal`, `renderCombatTab`, `castRitual`, `onCombatEnd`. Gancho de desarme: `T3.disarmHooks` e evento `tulpa:disarm`. |
| 60i | `60i-tiroteio.js` | novo | 27 KB | **Onda 11 · Tiroteio Tático**: seletor de contexto, Mergulho, 2º Disparo, supressão e Tiro Livre (linhas `sup`/`supres`/`supx`/`dive`), barulho do disparo; envolve `performAttack`, `queuePrompt`, `defendPrompt`, `processRow`, `renderCombatTab`, `onCombatEnd`, `T3.cacPanel`/`cacBind`. |
| 60j | `60j-itens-caidos.js` | novo | 22 KB | **Onda 12 · Itens caídos**: livro `M6.state.drops`/`dropsDone` (só o Mestre grava), pedidos `dropreq`/`pickreq`/`pickres`, ajuste das fichas, camada SVG no mapa e botão contextual; envolve `paintOver10`, `mapMenu7`, `renderInventory`, `processRow`, `renderCombatUI`, `pendingMine14`. |
| 60k | `60k-manual-regras.js` | novo | 9 KB | **Onda 13**: componentes vivos do Manual (`LIVE31.attrs/verts/bloqueio/manobras/tiro/cobertura/condicoes`) e `T3.vertGrant` (+d20 concedido a aliados). |
| 60l | `60l-sync-status.js` | novo | 7 KB | **Onda 1**: reconexão com espera dos canais da mesa/campanha, conferência leve (`updated_at` de `state`/`rules`/`manual`) ao voltar foco/rede, reserva de 25 s só com o tempo real caído, ressincronização e indicador "Sincronizado/Reconectando/Offline". IIFE; usa `T3.mesaResub/mesaResync`, `tulpaResubCampaign`, `tulpaResyncCharacters`; `T3.syncStatus()` para depurar. |
| 60m | `60m-mapa-base.js` | novo | 9 KB | **Onda 2** (IIFE): `T3.mapBlank20` (grade com coordenadas, escala e luz ambiente quando não há imagem de mapa), guia do Mestre/jogador (`T3.mapGuide20`), `T3.fogHalo20` (halo mínimo na névoa) e rede de segurança que remonta/redimensiona o canvas. Chamado pelo `mapPaint7` do `js/21`. |
| 60n | `60n-vertentes-acoes.js` | novo | 18 KB | **Onda 4** (IIFE): painel **Ações das especializações** na aba Especializações (`#vtTools`, desenhado depois de `renderSkills`): Fôlego (cronômetro de apneia e Exaustão), Varredura de Cena, Segurança (+d20 por situação e rolagem silenciosa), Condução (checagem de treino por veículo), Perícia Forense (autópsia, checklist em `d.autopsia`), Cirurgia (atalho da Síntese) e Psiquiatria (`psiq`: `luc` e remoção de condição mental, nunca Vital). `T3.vta60n` para depurar. Nenhum número fixo: tudo vem de `E.*`. |
| 60o | `60o-barricadas.js` | novo | 14 KB | **Onda 4** (IIFE): barricadas no mapa. Livro `M6.state.barricades` + `barDone` (só o Mestre grava); jogador pede por `barreq` (op `set` ou `break`) e o Mestre responde `barres` em `campaign_rolls`; DT por `E.barricadeDT`; envolve `doorUse10` (porta barricada pede Força + Atletismo), `enemyDoor23` (inimigo não abre), `paintOver10` (selo "DT n"), `mapMenu7` (botão Barricar ou forçar) e `processRow`. `T3.barricadas`, `T3.barricar(ch)`. |
| 60p | `60p-manual-reconciliar.js` | novo | 12 KB | **Onda 5** (IIFE): reconciliação do Manual Vivo. Detecta trechos que o Mestre reescreveu antes de o texto base mudar (`BASE_REV31` e `BASE_CHG31`, em `js/42`) e mostra, só para o Mestre, o aviso com Ver diferença, Atualizar para regra nova e Manter meu texto, mais o botão global (dois toques, com resumo). Histórico em `manual.hist`, dispensas em `manual.ack`. Publica `T3.manualRec`. |
| 60q | `60q-manual-pdf.js` | novo | 11 KB | **Onda 5** (IIFE): exportador de PDF. Monta capa, sumário e capítulos com os mesmos dados vivos do Manual (`secHtml31` com `M31.pv=true`, sem controles do Mestre) e imprime num iframe com `@page` (cabeçalho e rodapé com página). Publica `T3.manualPdf` (`run`, `html`). |
| 60r | `60r-bancada-investigacao.js` | novo | 40 KB | **Bancada (Onda 1)** (IIFE): aba "Bancada & Investigação" (destino `bancada` no `ITEMS` do `60b`, Alt+5). Dossiês com código automático, 7 categorias, selo, tags, texto rico sanitizado, imagem (URL ou upload ≤ ~60 KB), favoritos e anotações de margem privados, busca, exportar JSON e imprimir. Publica `T3.bancada` e dispara `tulpa:bancada-pin`. Veja a seção abaixo. |
| 60s | `60s-quadro-investigacao.js` | novo | 70 KB | **Quadro (Onda 2)** (IIFE, publica só `T3.quadroEngine` e `T3.quadro`): (1) **motor reutilizável** de mural estilo Miro (`T3.quadroEngine.create`); (2) **Quadro de Pesquisa** da campanha: tipos de nó, estilos de conexão, 5 modelos, adaptador `campaign_store` (chave `quadro`) com pedidos de jogador. Veja a seção abaixo. |
| 60t | `60t-guia-mestre.js` | novo | 45 KB | **Guia da Campanha (Onda 3)** (IIFE, sem globais; só Mestre): Pinboard, relógios, checklist, fluxograma (usa `T3.quadroEngine`) e Revelação Seletiva. Registro privado `guia`. Veja a seção abaixo. |
| 60u | `60u-manual-grimorio.js` | novo | 40 KB | **Manual Grimório (Onda 4)** (IIFE; só publica `T3.manualGrim`): apresentação paginada e 3D do Manual Vivo (clona os blocos de `#m31content`, pagina medindo alturas reais, índice com número de página, fitas, lacre, posição lembrada). Encadeia `paint31` e `go31`. Seção "Manual Grimório" abaixo. |
| 60z | `60z-ajuda.js` | novo | 20 KB | **Bloco 1 · Onda 1** (IIFE): ajuda contextual “?”. `TOPICS` (textos) e `SPOTS` (onde entram); `refresh()` idempotente reaplica após re-renderizações. `T3.ajuda`. Ver seção abaixo. |
| 60za | `60za-intervalo.js` | novo | 12 KB | **Bloco 1 · Onda 1** (IIFE): substitui `renderPause6`, trava só a área tática (`inert`), aviso fixo e mudo rápido; aperta `canMove7`/`keyOk10` para jogadores no Intervalo; envolve `layoutMesa6`. Ver seção abaixo. |
| 60zb | `60zb-audio-aba.js` | novo | 14 KB | **Bloco 1 · Onda 2** (IIFE): um só dono do áudio por usuário entre abas (`navigator.locks`, `BroadcastChannel`, reserva em `localStorage`); silencia WebAudio (`A5.out`) e elementos de mídia; call acompanha o dono. `T3.abaAudio`, `window.tulpaAbaMuda()`, evento `tulpa:abaudio`. Ver seção abaixo. |
| 60zc | `60zc-musica-arquivos.js` | novo | 40 KB | **Bloco 1 · Onda 2** (IIFE): música por arquivos (envio em pedaços para `campaign_blobs`, cache IndexedDB, dois tocadores com transição, avanço da lista, aba 🎵 Música). Preenche `MU6.eng`, substitui `renderMusic6`. `T3.musica`. Ver seção abaixo. |
| 60zd | `60zd-mao-alerta.js` | novo | 7 KB | **Bloco 1 · Onda 2** (IIFE): aviso grande de mão levantada, só para o Mestre; envolve `handPaint13`, substitui `handNew13`. |
| 60ze | `60ze-palco-mesa.js` | novo | 17 KB | **Ciclo 28/11 · Onda 4** (IIFE): quem está falando (`T3.palco`), seletor do Mestre; envolve `layoutMesa6` e `keyOk10`. |
| 60zf | `60zf-mesa-hud.js` | novo | 14 KB | **Onda 4** (IIFE): Rolagens e Recursos sobre o mapa (`T3.mesaHud`, `T3.resShown`), ações da ficha no menu do token; envolve `layoutMesa6`, `renderCombatUI`, `mapMenu7`. |
| 60zg | `60zg-bestiario-token.js` | novo | 11 KB | **Onda 4** (IIFE): criatura do Bestiário como token em um toque (`T3.bestia`), retrato e tamanho; envolve `mapTokensModal7`. |
| 60zk | `60zk-perseus-quarto.js` | novo | 40 KB | **Ciclo 28/11 · Onda 7** (IIFE): pelagens, chapéus, acessórios, cenários e enfeites novos, quadros com foto (`T3.quarto`); substitui `deco30`, `roomCanvas30`, `decoTab30`; envolve `drawBg20`, `petDraw20`. |
| 60zl | `60zl-colecionaveis.js` | novo | 17 KB | **Onda 7** (IIFE): conjuntos, raridades, pacotes, venda (`T3.col`); preenche `openCap30` e `gachaTab30`. |
| 60zm | `60zm-perseus-social.js` | novo | 40 KB | **Onda 7** (IIFE): perfil público (`T3.petPublic`), visitas, recados, curtidas, fotos e trocas (`T3.soc`); preenche `friends30`, `petOfUid30`, `visitTab30`; envolve `processRow`, `onStoreChange6`, `petOpen20`. |
| 60zn | `60zn-login-missoes.js` | novo | 17 KB | **Onda 7** (IIFE): login de 7 dias, 4 missões por dia, aviso de recompensa e 61 conquistas (`T3.diario`); preenche `missions30`, `progress30`, `missTab30`; envolve `mgStartLocal`, `mgShowOver`, `petRender20`, `mgHub`. |
| 60zh | `60zh-arcade-ost.js` | novo | 37 KB | **Onda 6** (IIFE, fila do `60d`): trilha do Arcade, instrumentos WebAudio, música do Rhythm e da Fuga, botão de som e pausa local da música da mesa (`T3.ost`). |
| 60zi | `60zi-arcade-sala.js` | novo | 19 KB | **Onda 6** (IIFE, fila do `60d`): “Preencher vagas com Bots” e Modo Espectador (`T3.arcSpec`). |
| 60zj | `60zj-arcade-controles.js` | novo | 7 KB | **Onda 6** (IIFE, fila do `60d`): inclinação do celular (`T3.giro`) e vibração dos botões. |
| 60q | `60q-arcade-lote7.js` | novo | 81 KB | **Expansão do Arcade, Onda 1** (IIFE, fim da fila do `60d`; **outro arquivo** que o `60q-manual-pdf.js`): `blackjack` e `stop`, com o banco de palavras do Stop! e 13 conquistas. Publica `T3.lote7`. Veja a seção abaixo. |
| 60r | `60r-arcade-lote8.js` | novo | 135 KB | **Expansão do Arcade, Onda 2** (IIFE, fim da fila do `60d`; **outro arquivo** que o `60r-bancada-investigacao.js`): `codenames` e `gartic`, com o banco de palavras e a rede de associações, a lousa e 16 conquistas. Publica `T3.lote8`. Veja a seção abaixo. |
| 60s | `60s-arcade-lote9.js` | novo | 112 KB | **Expansão do Arcade, Onda 3** (IIFE, fim da fila do `60d`; **outro arquivo** que o `60s-quadro-investigacao.js`): `elemental_duo` e `ice_breaker`, com as simulações puras de passo fixo, 6 templos, 8 fases, o Infinito por semente e 16 conquistas. Publica `T3.lote9`. Veja a seção abaixo. |
| 60t | `60t-arcade-lote10.js` | novo | 88 KB | **Expansão do Arcade, Onda 4** (IIFE, fim da fila do `60d`; **outro arquivo** que o `60t-guia-mestre.js`): `diner` e `pacman`, com as simulações puras de passo fixo, 4 labirintos, 5 dias, Infinito e 16 conquistas. Publica `T3.lote10`. Veja a seção abaixo. |
| 61 | `61-init.js` | 23605–23608 | 0.5 KB | Inicialização final: Exporta tulpaPubSummary, completa T3 com Object.assign e dispara initTheme/renderSheetTabs/initNav/initPerseus/render. |

## Motor de regras: atributos e vertentes (Onda 8, `js/10`)

Tudo é `E.*`, puro (sem DOM). `d` = dados da ficha. Funções marcadas com * alteram `d` (use dentro de `mutateChar` ou chame `save()`).

| Grupo | Chamada |
|---|---|
| Cobertura | `E.COVER={parcial:4,pesada:6}` · `E.coverBonus(tipo)` |
| Atributos | `E.attr(d,nome)` · `E.isCreature(d)` (`beastId`: sem benefícios) |
| FOR / DES | `E.carryLimit(d)` · `E.damageBonus(d,arma,{attr})` → `{bonus,attr}` (já aplicado em `performAttack` e no arremesso) |
| Defesa | `E.defenseInfo(d)` → `{DB,equip,mods,dex,dexAllowed,dexWhy,DF,hasDefense,armored}` · `E.defenseDex(d)` · `E.heavyProtection(d)` · `E.resolveAttack({...,armored})` |
| Máximos | `E.maxStats(d)` (= `dmax(d)`; CON no VT, PRE na ES) · `E.syncMax(d,antes)`* |
| Bloqueio | `E.blockReduction(d,{vert,guarda})` → `{total,con,vert,guarda}` · `E.blockedDamage(dano,reducao)` · `E.GUARDA_BONUS` |
| CON / INT / PER | `E.combustionLimit(d)` · `E.combustao(faltam,CON)` · `E.intExtraSkills(d)` · `E.limitsFor(d)` · `E.medicineBonus(d)` · `E.stealthDT(d)` · `E.restLucBonus(d)` (já no `E.restRoll`) |
| PRE | `E.shieldReady(d)` · `E.lucidityShield(d,n,{consume})`* · `E.applyLucidityDamage(d,n,{ignoreShield})`* · `E.resetSceneFlags(d)`* (no fim da cena). Estado em `d.lucShieldUsed`. Ligado desde a Onda 9 (`setResource`, `adjustResource`, fx `luc`, recursos da Mesa). |
| CAR / APA | `E.socialBonus(d,perícia,{primeira,dialogo,ancorar})` → `{bonus,attr,motivo}` |
| Catálogo | `E.periciaDefs()` · `E.vertDefs()` · `E.vert(id)` · `E.pericia(chave)` · `E.vertsOf(chave)` · `list29/cur29('pericia'|'vert')` |
| Treino | `E.skillTier(d,perícia)` · `E.legacyTier` · `E.trainedVerts(d,chave)` · `E.pendingVerts(d)` · `E.tierUsage(d)` |
| Alterar treino* | `E.trainVert(d,id)` · `E.chooseVert(d,id,perícia)` · `E.setVertGrade(d,id,0|5|10|15)` · `E.checkVertGrade` · `E.removeVert(d,id)` → `{ok,msg}` |
| Teste | `E.vertCalc(d,id,{vocList,attr})` → `{status,permitido,grau,voc,bonus,attr,dice,efeitoAtivo,efeitos}` · `E.generalist(n)` · `E.generalistCalc(d,chave,{skill,vocList,attr})` (outra área, sem escolher vertente) · `skillCalc3(ch,perícia,attr,{vert:id}|{generalista:perícia})` (com estados, talentos e Êxtase; `blocked`) |
| Efeitos táticos | `E.vertEffects(d,tipo,{quando,alvo,vert})` · `E.vertSum(...)` (só vertentes treinadas) |
| Ficha | `E.migrateSheet(d)`* (idempotente; `d.regrasV=8`) |

Ficha: `d.vertentes={id:{g,de?,livre?}}`, `d.vertLegado={períciaAntiga:id}`. `characterData._publico` marca cópia sem acesso à ficha (vale `df`/`vtMax`/`esMax` publicados).

### Vertentes utilitárias (Onda 4)

| Grupo | Chamada |
|---|---|
| Multiplicadores | `E.vertMult(d,alvo,'min'\|'max')` · `E.exhaustionFactor(d)` (usado por `E.computeMods`: reduz a penalidade física de Exausto e Sobrecarregado) · `E.apneia(d)` → `{base,mult,rodadas,seg}` · `E.searchTime(d,min)` |
| Contexto | `E.contextDice(d,id,quando)` · `E.contextList(d,id)` · `E.silentVert(d,id)` (`E.SILENT_ACOES`) · `E.vertBlocks(d,acao)` |
| Barricada | `E.barricadeDT(d,'porta'\|'cobertura')` · `E.barAt(lista,mapa,tipo,ref)` · `E.barPrune` · `E.BAR_MAX` · entrada `{id,map,kind,wall\|x,y,dt,by,byName,at}` |
| Medicina | `E.autopsy(total,dt,passo)` · `E.AUTOPSY_FINDS` · `E.psychSupport(d)` → `{luc,noVital,dt}` · `E.SURTO_STATUS` |
| Números novos (`REGRA_DEFS`) | `rodadaSeg` · `apneiaBase` · `apneiaPorCon` · `barricadaDT` · `autopsiaDT` · `autopsiaPasso` · `psiquiatriaDT` |
| Perseus (`js/14`, `js/18`, `js/40`) | `rules14(texto)` (`{{r:id}}` `{{x:id}}` `{{carga}}` `{{comb}}` `{{attr:Nome}}`) · `allK14()` (base + `buildDyn14`) · `manualHits14` · `rulesBrief()` · `T3.rulesLog29(n)` · `T3.rulesTable29()` · `T3.rulesRev29()` |

Transporte da barricada: `campaign_rolls`, `detail.cmb` `'barreq'` (jogador) e `'barres'` (Mestre). Sem SQL novo.

### Corpo a corpo (Onda 10)

| Grupo | Chamada |
|---|---|
| Reação | `E.turnCtx(combat,charId)` · `E.reactionInfo(d,t)` · `E.useReaction(d,t,{block})`* · `E.closeGuard`* · `E.setReaction`* · `E.pruneReaction`*. Estado em `d.reacao={r,i,n,b,g}` (vai no `public_data`) |
| Bloqueio | `E.canBlock` · `E.blockStyles` · `E.blockPlan` · `E.resolveBlock({block,ATA,damage,reduction,nat20})`. Contra-Ataque: `d.retalExtra` + `d.retalCounter` |
| Ataque | `E.meleePlan(d,arma,{surprise,counter})` · `E.meleeExtraDice` · `E.weaponAllowed` · `E.isMeleeWeapon` |
| Manobras | `E.MANOBRAS` · `E.maneuverCheck` · `E.maneuverPlan` · `E.resolveManeuver` · `E.pushDT` · `E.pushMeters` · `E.pushPath` (geometria pura) · `E.canHoldAfterTrip` |
| Agarrão / desarme | `E.applyGrapple`* `E.releaseGrapple`* `E.addHold`* `E.dropHold`* (estados `agarrado{by}` e `segurando{alvos}`) · `E.disarmTarget` · `E.disarm`* |
| Arremesso | `E.throwProfile(d,arma,alcance)` → `{range,short,exact}` · `E.throwDT(m,short)` |

Transporte: `campaign_rolls`, `detail.cmb` `'man'` (quem age) e `'manres'` (quem controla o alvo; inclui `drop` e `released`). Bloqueio usa as linhas `def` (`detail.block`) e `res` (`block`, `counter`).

### Tiroteio Tático (Onda 11)

| Grupo | Chamada |
|---|---|
| Arma | `E.isGun` · `E.gunClass(w)` (`w.spec` manda) · `E.isBallistic` · `E.gunSpec(d,w)` → `calc` para `skillCalc3` |
| Efeitos | `E.shotEffects(d,w,ctx)` · `E.shotNoise` · `E.canAim` · `E.lockedMove` |
| Contexto | `E.coverFromRays` · `E.autoAware` · `E.markSprint`* · `E.isSprinting` · `E.shotDF(alvo,ctx)` |
| Resolução | `E.canDive` · `E.shotOptions` · `E.shotBlockable` · `E.resolveShot({ATA,RF,DF,nat20,crit})` (RF nulo = tiro direto) |
| Supressão | `E.canSuppress` · `E.resolveSuppression` · `E.suppressionOf` · `E.applySuppressed`* · `E.clearSuppressed`* · `E.suppressionExpired` · `E.exposes` |
| Sangue e munição | `E.applyBleed`* · `E.bleedTick`* · `E.registerRecovery`* · `E.recoverAmmo`* |

Contexto do tiro (`detail.shot` na linha `atk`): `{aware,pointBlank,short,cover,sprint,aimed,rangePenalty,second,free,dist,targetId,push}`. A linha `res` leva `shot:{outcome,shot2,fellNew,itemId,w}` e `push`. `performAttack(ch,w,ids,{shot})` sem `shot` abre o seletor para armas de disparo com 1 alvo.

### Itens caídos (Onda 12)

| Grupo | Chamada |
|---|---|
| Registro | `E.dropRecord` (nome, categoria, vertente, dano, munição, `icon`, `item` inteiro sem imagens) · `E.dropClean` · `E.dropItem` · `E.dropIcon` · `E.dropVert` |
| Mapa | `E.dropCell({tok,cols,rows,tokens,drops,clear})` → `{x,y,fallback}` · `E.dropReach(tok,item,folga)` · `E.cellTaken` |
| Posse | `E.dropLineage` · `E.dropTake(drops,id,quem)` (só quem chega primeiro) · `E.pickPlace` · `E.dropReconcile(d,drops,charId)`* (idempotente; marca em `d.dropsIn`) · `E.dropPrune` |
| UI | `T3.itemDrop(ch,itemId)` · `T3.itemDropMenu(ch)` · `T3.itemPick(dropId,charId)` |

Entrada: `{id,line,st:'floor'|'taken',map,x,y,from,by?,as?,item,...}`. `line` liga as passagens do mesmo item; `as` troca o id se dois itens tiverem o mesmo. `M6.state.dropsDone` guarda linhas e pedidos já tratados (recarregar não repete). A ficha é ajustada por quem controla o personagem; o Mestre cobre quem está fora da mesa.

### Dados editáveis e Manual (Onda 13)

| Grupo | Chamada |
|---|---|
| Dados (`js/09b`) | `ATTR_DEFS` · `REGRA_DEFS` (`{id,g,l,d,min,max,step,t,who}`) · `REGRA_NUM` (valores em vigor) · `QUANDO_LABEL` · `QUANDO_AUTO` |
| Leitura | `E.regra(id)` · `E.regraDef` · `E.regraClean(def,valor)` (undefined = inválido) · getters `E.DB`, `E.COVER`, `E.GUARDA_BONUS`, `E.GUARDA_CAP`, `E.POINT_BLANK`, `E.SHOTGUN_RANGE`, `E.DIVE_M`, `E.SPRINT_DF`, `E.PRONE_DF`, `E.PUSH_HAZARD` · `E.attrBenefits(nome)` |
| Fora do combate | `E.situations(d,id)` · `E.grant(d,id)` · `E.useGrant`* (`d.grantUsed`, zera em `E.resetSceneFlags`) · `E.healBonus` · `E.healDice` · `E.supportBonus` · `E.quandoLabel` · `E.shieldValue` |
| Central (`js/40`) | chaves `rules.attr={nome:{desc}}`, `rules.num={id:valor}`, `rules.pericia`, `rules.vert` · `rebuildVert29`/`rebuildNum29` (conferem tudo) · `eff29` · `effText29` · seções `attr`, `pericia`, `vert`, `num` · log com `ids`/`requer` para `hits29` |
| Texto (`js/43`) | `{{r:id}}`, `{{carga}}`, `{{comb}}` nos blocos e tabelas do Manual |
| Rolagem | `doRoll(..,{extraDice})` · `rollSkill(..,{extraDice})` · `T3.rollSkillAs(ch,perícia,atributo,{vert,generalista,extraDice,social})` |

## Reconciliação do Manual e exportação em PDF (Onda 5)

**Versão do texto base (`js/42`).** `BASE_REV31` (hoje 2) sobe quando o texto base muda de um jeito que pode contradizer o que o Mestre reescreveu. `BASE_CHG31` mapeia `id do bloco (ou "live:turn"/"live:doors", ou id de tabela) → revisão em que mudou`. Só os ids listados disparam aviso. Ao mudar o texto base de um bloco que o Mestre pode ter editado: suba `BASE_REV31`, ponha o id em `BASE_CHG31` com a revisão nova e descreva a mudança no CLAUDE.md. Bloco novo (sem edição anterior) não entra.

**Dados no registro `manual` (sem SQL):**

| Campo | Conteúdo |
|---|---|
| `ed[id].br`, `tbl.tb[id].br` | revisão-base em que o Mestre editou (gravada por `js/43` e `js/44`; sem marca vale 1) |
| `ack[id]` | revisão em que ele escolheu "Manter meu texto" |
| `hist[id]` | até 5 itens `{at,bt,k:'ed'\|'del'\|'tb',t\|head+rows,br,ack}`; `bt` agrupa o lote de "Atualizar todas" |

**Regras do aviso (`js/60p`, só Mestre fora da pré-visualização de Player):** pendente = há `BASE_CHG31[id]`, a edição é anterior (`br<chg`), não houve `ack>=chg` e o texto do Mestre difere do base. Atualizar guarda o texto antigo em `hist` e apaga a edição (o bloco volta ao base); Desfazer devolve (e guarda o texto atual, se houver). Atualizar grava com `saveMan31` (os jogadores recebem o aviso de sempre); Manter grava sem avisar ninguém. Falha ao gravar restaura o estado em memória. O Perseus lê o texto vigente como antes, sem fluxo novo.

| Grupo | Chamada |
|---|---|
| Reconciliar | `T3.manualRec.pending()` · `.atualizar(itens,rótulo)` · `.manter(itens)` · `.desfazer({id}\|{bt})` · `.diff(a,b)` (palavra a palavra, LCS) · `.diffHtml` · `.baseIndex()` |
| Tokens novos (`js/43`) | `{{nPericias}}` (perícias da tabela) e `{{nPericiasV}}` (perícias com vertentes) |
| PDF | `T3.manualPdf.run()` (botão "Exportar Manual (PDF)", visível a todos) · `.html()` (documento completo, para testes) · `.parts()` |

**PDF:** o documento sai dos mesmos dados vivos (nunca números fixos: edições do Mestre, `{{r:id}}` resolvido, vocações, rituais, itens, estados e todas as vertentes, inclusive as criadas pelo Mestre). Os símbolos SVG dos rituais, botões, avisos e campos são removidos. O CSS de impressão fica dentro do `js/60q` (documento autônomo, preto sobre branco, não depende da estética). Margens com cabeçalho e rodapé usam `@page` com caixas de margem (Chrome 131+; onde não há suporte, o conteúdo sai igual sem elas). O sumário tem links mas não tem número de página, porque o Chrome ainda não suporta `target-counter`. No iOS abre numa aba nova e imprime de lá. O PDF/arquivo estático antigo do Manual não existe no repo; o botão antigo "Baixar PDF Atualizado" (`print31`, `body.m31-print`) continua no código só como reserva.

## Bancada & Investigação (Bancada, Onda 1)

**Dois escopos.** *Bancada da Campanha*: registro `bancada` (kind `bancada`, `audience` nula) no `campaign_store` (fallback `campaign_items`/localStorage pelo `stPut6`/`stGet6`, como o resto da mesa). Valor: `{v:1, seq, docs:[doc], done:[idsDePedido]}`. Só o Mestre grava (RLS). *Caderno Pessoal*: localStorage `tulpa_banc_p_<campanha>_<uid>` (`{v:1,seq,docs}`), só neste aparelho; o Mestre o usa como rascunho e "Entregar aos Jogadores" copia o documento para a Bancada (`from:'caderno'`) e avisa a mesa (`cast6 {t:'bancada', new}`).

**Documento:** `{id, n, code ('DOC-01' na Bancada, 'PES-01' no Caderno), title, cat (recorte|laudo|audio|manuscrito|foto|artefato|perfil), status ('' |verificado|suspeito|contraditorio|sigiloso), tags[≤8], html (sanitizado, ≤ 20 000), img (null | {u:url} | {d:dataUrl, só Caderno} | {b:1} = blob), by, byName, at, upd, lastReq, delivered, from}`. Imagem enviada pelo Mestre à Bancada vai para `campaign_blobs` na chave `bancada:<id>` (nunca no `campaign_store`); jogador na Bancada só usa URL.

**Jogador grava por pedido** (sem SQL novo): linha em `campaign_rolls` com `detail:{cmb:'bancadareq', req, op:'add'|'edit'|'del', doc, id}`. O aparelho do Mestre aplica pelo encadeamento de `processRow` e por uma varredura (ao abrir e a cada ~48 s), confere que `roller_id` é o autor (edit/del), é idempotente por `done` e grava. O jogador vê o item como "Aguardando o Mestre" (pendências em `tulpa_banc_r_*`) até o registro refletir o pedido.

**Privado por jogador (localStorage):** anotações de margem `tulpa_banc_n_*`, favoritos `tulpa_banc_f_*`, ids já vistos `tulpa_banc_s_*` (aviso discreto de pista nova + ponto no ícone do rail).

**Tempo real:** o `onStoreChange6` é encadeado (chave `bancada`), mais `M6.hooks.cast` e `tulpa:sync`. O aparelho que grava nunca troca a memória por uma leitura mais velha que a própria gravação (`SH.ver`/`SH.saving`).

**Segurança:** todo texto do usuário é escapado; o texto rico passa por lista branca (`b i u h3 h4 p br ul ol li blockquote`, sem atributos) na gravação e na leitura; `<img>` só com `http(s)` ou `data:image` válidos.

**API para a Onda 2:** evento `window` `tulpa:bancada-pin` (cancelável; `detail.doc` = `{ref:{scope,id}, id, scope, code, title, cat, catLabel, status, tags, text, html, img, at, upd}`). Se ninguém chamar `preventDefault()`, o botão avisa "O Quadro chega na próxima atualização". `T3.bancada`: `open(scope?)`, `close()`, `isOpen()`, `list('shared'|'personal')`, `get({scope,id})`, `imageOf(ref)` (Promise da URL/data), `payload(ref)`, `sanitize(html)`, `reload()`, `categories`, `statuses`.

## Quadro de Pesquisa e motor de quadros (Bancada, Onda 2)

**Onde fica.** O mural da campanha é a **Bancada Compartilhada** (visão `Bancadas`, `js/60zt`); não há aba própria do Quadro. O `js/60s` guarda o motor, os dados (chave `quadro`) e a sincronização; quem monta e solta o mural é o `js/60zt`. `Fixar no mural` (`tulpa:bancada-pin`, cancelável) e `T3.quadro.open()` selecionam a Compartilhada (`T3.bancadasX.select('shared')`) e criam o card do documento (sem repetir o mesmo documento).

**Motor** (`T3.quadroEngine`, dentro do `js/60s`): DOM com `translate3d+scale` para nós (`.qd-n`, frames numa camada abaixo das conexões), SVG para conexões (Bézier ou ortogonal com cantos), uma sobreposição única para âncoras N/S/L/O e alça de redimensionar, minimapa em canvas, tudo num escalonador `requestAnimationFrame` (nada de re-render total: arrastar mexe só no `transform` dos nós e redesenha só as conexões ligadas). Medido (Chromium headless, 150 nós + 140 conexões): pan, zoom e arrastar a ~60 FPS (16,7 ms/quadro). Gestos por Pointer Events (mouse, toque, caneta): arrastar o fundo = pan; Shift/Ctrl+arrastar ou botão "caixa" = seleção por caixa; roda = zoom no cursor; pinça = zoom+pan; duplo toque no fundo cria o tipo `dblAdd`; duplo toque no nó edita (ou abre, se o tipo tem `onOpen`). Teclado: Tab percorre nós e conexões, setas movem (Shift = 50 px; sem seleção rolam o quadro), Enter edita/abre, Delete exclui, Ctrl+Z/Y/D/A, `+ − 0`, `C` liga o nó selecionado a outro (Tab + Enter), Esc desfaz seleção (só então a Bancada fecha). Snap 20 px alternável, zoom 25% a 200%.

**Documento do quadro:** `{v:1, nodes:{id:nó}, conns:{id:conexão}, del:{id:ts}}`. Nó: `{id,t,x,y,w,h,z,text,color?,ref?,snap?,d?,upd}` (`ref:{scope,id}` + `snap:{title,code,cat,status}` no card de documento; **nunca imagem**). Conexão: `{id,from:{n,s},to:{n,s},t,color,label,route,upd}`. Mescla por id: vence o maior `upd`; `del` guarda a data da exclusão (lápide, 30 dias, ≤ 900) e só revive um item com `upd` maior. Histórico por transação (≤ 100, a ponta desfeita vira mudança nova com `upd` novo, então sincroniza).

**`T3.quadroEngine.create(host|null, opts)`** devolve a instância. `opts`: `id`, `title`, `nodeTypes`, `connTypes`, `defaultConn`, `templates`, `adapter`, `readOnly` (bool ou função), `masterOnly` + `isMaster()`, `grid`, `snap`, `minZoom/maxZoom`, `maxNodes`, `debounce` (600 ms), `viewKey` (localStorage da câmera), `dblAdd`, `labels`, `confirm`, `toast`, `autoload`. **Tipo de nó:** `{label, short, icon (traços SVG 24x24), group, w,h,minW,minH, resizable, container (frame: leva o que está dentro), colors:[{id,label,bg,fg}], color, titleLine (1ª linha = título), autoH, multiline, maxText, placeholder, noEdit, presets:[{label,sub,icon,props}], pick(api, âncora), render(n, el, api), onOpen(n, api), defaults, sizeInSig}`. **Tipo de conexão:** `{label, icon, color (CSS), width, dash, route:'bezier'|'ortho', arrow:'none'|'end'|'both', pins}`. **Modelo:** `{id,label,desc,icon,build()=>{nodes:[{k,t,x,y,text,color,w,h,d}], conns:[{a,as,b,bs,t,label,route,color}]}}` (aplicado centrado na tela; pede confirmação se o quadro não está vazio). **Adaptador:** `{load(inst)=>Promise<doc|null>, save(doc, delta, inst)=>Promise<{pending?,note?}|any>, subscribe(cb(remoteDoc,{persist,silent}), inst)=>unsub}`; `delta = {nodes:[nó], conns:[conexão], removed:[{id,upd}]}`. **Instância:** `el, stage, attach(host), detach(), destroy(), load(), whenReady(), isReady(), getDoc(), setDoc(doc), mergeRemote(doc,{persist,silent}), applyOps(ops) (ops {k:'n'|'c'|'x'}), requestSave(), flush(), nodes(), conns(), node(id), find(fn), addNode(t, props, {at|'center', edit, jitter}), addConn(de,ladoDe,para,ladoPara,tipo,props), update(id,patch), updateConn(id,patch), remove(ids), select(ids), selection(), edit(id), undo(), redo(), fit(ms), centerOn(id), zoom(k?), view(), setView({x,y,k}), panBy(dx,dy), viewportCenter(), applyTemplate(id,{force}), menu(âncora, itens, título), refresh(pred), setReadOnly(b), setStatusNote(tipo,texto), on(evento, fn), stats(), types, connTypes`. Eventos: `ready`, `change` ({n,c,r}), `remote`, `select`, `status`. Estática: `T3.quadroEngine.merge(a,b)` (mescla genérica de dois documentos), `newDoc()`, `icons`, `connColors`, `defaultLabels`. Para criar outro quadro (Onda 3): `T3.quadroEngine.create(host, {nodeTypes, connTypes, templates, adapter, masterOnly:true, isMaster:()=>isGM6(), ...})` sem copiar código; use outra chave no `campaign_store` e outro `viewKey`.

**Quadro de Pesquisa (campanha).** Tipos: Post-it (5 cores: Evidência, Suspeita, Hipótese, Confirmado, Mistério), Suspeito, Entidade, Local (distintos pela borda lateral, não só cor), Documento (puxa título, código, selo e miniatura da Bancada por `T3.bancada.get/imageOf`; "Abrir dossiê" chama `T3.bancada.show`), Zona (frame), Texto livre e Carimbo (`[ÁLIBI FALSO]`, `[CONEXÃO OCULTA]`, `[PRIORIDADE]` ou personalizado). Conexões: Fio Vermelho de Investigação (Bézier, pinos), Seta de Fluxograma (ortogonal, seta), Linha Tracejada de Hipótese; cor, rótulo editável no meio e troca curva/ângulo. Modelos: Teia de Evidências, Fluxograma de Hipóteses, Linha do Tempo, Hierarquia/Organograma, Mapa Mental.

**Sincronização.** Registro `quadro` (kind `quadro`) no `campaign_store`: `{v:1, nodes, conns, del, done:[idsDePedido]}` (sem SQL novo; cai em `campaign_items`/localStorage como a Bancada). **Só o Mestre grava** (RLS): ele lê, mescla e grava com debounce de ~600 ms (`stGet6` → `mergeRemote` → `stPut6` + `cast6 {t:'quadro'}`). O jogador edita local e envia as mudanças em lotes de ≤ 25 operações (`campaign_rolls`, `detail:{cmb:'quadroreq', req, ops:[{k:'n',v:nó}|{k:'c',v:conexão}|{k:'x',id,upd}]}`); o aparelho do Mestre aplica por `processRow` encadeado e por varredura (ao abrir o quadro e a cada ~48 s), valida e normaliza cada operação (limite de 600 nós), é idempotente por `done` (≤ 800) e grava. Enquanto isso o jogador vê tudo local e o selo "N alterações aguardando o Mestre"; a fila pendente fica em `tulpa_quad_r_<campanha>_<uid>` (reaplicada no F5, descartada quando o registro a confirma ou após 3 dias). Assinatura: `onStoreChange6` encadeado (chave `quadro`), `M6.hooks.cast`, `tulpa:sync`. A câmera (pan/zoom) é por usuário em `tulpa_quad_v_*`.

## Guia da Campanha (Bancada, Onda 3)

**Onde fica.** Terceira visão da Bancada (`js/60r`: botão `data-view="guia"` e contêiner `#bnGuia`, criados por `syncGuia()` **só quando `isGM6()`**; para jogador são removidos/nunca criados, `setView('guia')` é ignorado e `T3.bancada.guiaHost()` devolve `null`). O `js/60t` escuta `tulpa:bancada-view` (`view:'guia'`, `host:#bnGuia`), só monta se for Mestre e desmonta ao sair. Cuidado: os botões do Guia usam `data-g`, nunca `data-act`/`data-view`/`data-open`, porque o `onClick` da Bancada é delegado na raiz.

**Dados e privacidade.** Documento `{v:1, rev, cards[], clocks[], check[], notes, flow:{nodes,conns,del}}`. Card: `{id,cat,title,text (público),secret,prio[crit|gat|seg|npc],pinned,col,paths[3],revealed}`; relógio `{id,name,color,n(4|6|8),v,when}`; item `{id,text,done,revealed}`; nó do fluxo guarda `text` (`título\ntexto público`) e `d:{s:p|j|c, x:notas secretas, r:ts revelado}`. Gravação: `stPut6('guia','guia',doc,[uid do Mestre])`, que cai no `campaign_store` (RLS: só Mestre grava; jogador lê apenas se estiver no `audience`, e não está). Backend `items` ou sem uid: **nada vai ao banco**, só o espelho `localStorage tulpa_guia_<campanha>_<uid>` (sempre gravado, também como fallback se a nuvem falhar). Nunca passe `audience` nulo (nulo = público). Debounce de 500 ms, `flush` ao sair da visão e no `beforeunload`; outro aparelho do Mestre entra pelo `onStoreChange6` encadeado (maior `rev` vence).

**Revelação Seletiva.** `revealOf(kind,id)` separa `pub` ({title,text}) de `hid` (só para destacar na prévia). Os destinos recebem **apenas `pub`**: `T3.bancada.deliver({title,text,cat})` (novo no `js/60r`, só Mestre; cria documento com `from:'guia'` pelo `saveShared` e avisa a mesa) ou `T3.quadro.ensure()` + `addNode('note')`. Depois marca `revealed` na origem. Ao criar um novo tipo revelável, monte `pub` só com campos públicos.

**Fluxograma.** `T3.quadroEngine.create(null,{id:'guia-fluxo', masterOnly:true, isMaster:gm, nodeTypes:NT, connTypes:CT, templates:TPL, adapter})`, `viewKey tulpa_guia_v_*`; o adaptador lê/grava `G.flow` e chama `touch()`. Tipos de nó `ato|cena|enc|virada|segredo|gancho|npc` (render próprio, botão "Detalhes" abre o diálogo com status, notas secretas e Revelar); conexões `principal|alt|falha|oculta`; modelos `atos|teia|arvore|cronograma`.

## Defesa Base e aprimoramentos de armas (ciclo 28/11, Onda 3)

**Defesa Base.** `E.DB` é uma propriedade não gravável (10). `E.regra('db')` devolve `E.DB`; não existe `regraDef('db')`. `E.defenseInfo(d)` segue devolvendo `DB` e `DF`; `E.defenseFormula(info,extra)` escreve a conta (`extra` = parcelas do confronto). UI: `defHtml12(di,{conta})` (dois números e a conta) e `defChips12(di)` (HUD e cartões), globais no topo do `js/12`; o "?" entra em todo `.def-duo` pelo `js/60z`. Estilos em `css/34-defesa-aprimoramentos.css`.

**Catálogo** (`WMOD35`, `js/49`): `{id,name,skill,dt,mat,req,aceita,group?,ok(w),txt,con,ap?(w),mec?}`. `req` nasce de perícia, DT e material; o Mestre pode reescrever `name/txt/con/req` (`manual.tbl.wmods`; linha antiga sem `con` usa o padrão). Chaves de `mec`: `atk`, `atkShort`, `atkPB`, `atkNotPB`, `atkFar`, `atkSup`, `atkSecond`, `pbDice`, `supDice`, `followDice`, `dmg`, `dmgMelee`, `ignoreRange`, `noise` (multiplica), `pierce`, `dmgUnarmored`/`dmgArmored`/`armorMin`, `carga`, `passive` (modificadores com a arma nas mãos), `pbStatus`, `light`, `bayonet` (dado), `blockDice`, `disarmDef`.

| Motor (`js/10`) | Onde entra |
|---|---|
| `E.wmodDefs/wmodsOf/wmodSum/wmodMul` | leitura de `w.mods` |
| `E.wmodAttack(w,ctx)` → `{bonus,dice,flat,effects,notes}` | `E.shotEffects` (disparo; agora devolve `bonus` e `effects`) e `E.meleePlan` (demais; agora devolve `bonus`) |
| `E.wmodPierce(w,alvo)` · `E.wmodTargetDamage(w,alvo,dano)` | `E.shotDF(alvo,ctx,w)` e `resolveFor` (`js/13`) |
| `E.weaponPassives(d)` | `E.computeMods` |
| `E.bayonetWeapon(item)` · `E.attackItems(lista)` | janelas de ataque (`js/13`, `js/27`); id `<item>~bay`, `baseId` aponta o item |
| `E.wmodConflict(ids,antes)` | janela Aprimorar (grupos) |

Outros pontos: `E.itemCarga` (Carga), `E.shotNoise` (barulho), `E.blockPlan` (`blockDice`), `E.resolveManeuver({defBonus})` (`js/60h`), `hasLight10` (`js/23`). A linha `atk` do combate leva `weapon.mods` e `weapon.spec`.

## Mesa limpa, palco de quem fala e Bestiário no mapa (ciclo 28/11, Onda 4)

A caixa do topo (`#mesaM`, `renderM6`, `speaker6`) saiu do `js/20`. A grade `#mesaCenter` tem só a ordem de combate, o mapa, o HUD e o dock. Tudo que é novo vive **dentro de `#mapStage`** (acompanha a tela cheia e o `inert` do Intervalo).

**Falante (`state.speaker`).** `{mode:'none'|'narrator'|'char'|'npc'|'beast', id, charId, name, role, c, g, el, img, v, at}`. Só referência: nunca base64. `{mode:'narrator'}` sem `at` é o padrão antigo e vale como "ninguém". Só o Mestre grava (`setState6`).

| Tipo | De onde vem o retrato | Quem pode ler |
|---|---|---|
| ficha (`char`) | cópia publicada em `campaign_blobs` `spk:char:<id>` quando o Mestre a escolhe (`img`, `v` = hash) | todos (`audience` nula) |
| NPC rápido (`npc`) | o próprio `npcimg:<id>`; sem foto, ícone gerado com `c`/`g` | todos |
| criatura (`beast`) com foto | `beastimg:<id>` (**só o Mestre**) copiada para `spk:beast:<id>` ao falar | todos, só a escolhida |
| criatura sem foto | ícone desenhado em cada aparelho (`T3.bestia.icon`) | — |

O jogador usa o arquivo publicado (funciona mesmo que a ficha esteja oculta e não chegue a ele) e vê só retrato e nome. A reserva `campaign_items` e o modo local funcionam pelo mesmo `blobPut6`/`blobGet6`. Sem SQL.

**`T3.palco`.** `select(tipo,id,{quiet})`, `open()`, `close()`, `changed(tipo,id)` (a fonte mudou: publica de novo; o nome e a foto de ficha são acompanhados sozinhos), `dropped(tipo,id)` (excluído: sai do palco), `current()`, `view()`, `paint()`. Local: `tulpa_palco_mini`, `tulpa_palco_rec_<camp>`.

**Recursos.** `T3.resShown()` decide as barras do Grupo, os cartões da gaveta (`body.mesa-res-off`) e as barras do token (`js/32`); o quadro `#mesaRes` saiu na reconstrução do layout. Preferência por aparelho `tulpa_res_<uid>` (padrão: Mestre ligado, jogador recolhido). Combate ativo liga para todos; a escolha feita durante o combate vale só até ele acabar. O Grupo lista só os personagens dos lugares (nunca criaturas do Mestre) e respeita `hideStats`.

**NPC rápido (`js/60w`).** Sem Vital, Defesa, Reflexo nem iniciativa. `vt/vm/df/rf` antigos continuam nos tokens e na biblioteca (editar mistura sobre o registro). O personagem virtual (`T3.npcLiteChar`) permanece para `canMove7` e combates já salvos; `pickAllowed14`, `evalAtk14`, área de arremesso, IA (`isTarget22`) e o HUD do token ignoram `ch.npcLite`. API: `T3.npc.list()`, `photo(id)`, `avatar({n,c,g})`; evento `tulpa:npclib`.

**Bestiário no mapa (`js/60zg`).** `T3.bestia.invoke(id,{hidden})`: `T3.npcData(b)` → `tulpaInsertChar(..., {open:false})` (agora devolve o id e não abre a ficha) → token no quadrado livre mais perto da câmera. Nome com número quando repete; tamanho `b.size` ou pelo tipo (Chefe e Entidade 2, demais 1); "entrar oculto" em `tulpa_tok36_hid`. A criatura da central ganhou `size` e `im` (versão da foto) na chave `rules`. Botões `[data-tok36]` no Manual (Rolagem e Grimório) e na janela Tokens.

## Cliques, grupo, duplicar e visão por sala no mapa (ciclo 28/11, Onda 5)

**Cliques (`js/21`).** `tapTok7` é o único caminho de ponteiro para o menu (mesmo token, 450 ms; arrasto, pinça e pan zeram). `dragHas7(id)` diz se o token está no arrasto local (sozinho ou em grupo; usado por `pos10`, `js/23` e `js/35`). `dragCancel7` desfaz o arrasto quando a pinça começa. `guardGhost7(el)` ignora o "clique" que o navegador solta depois do toque duplo. O canvas é focável.

**Seleção (`js/32`, `SEL19`).** `T3.selDown` decide: Shift/Ctrl/▣ somam ou tiram; arrastar um selecionado move o grupo (`MAP7.drag={kind:'group',ids,G,ext:{move,up,cancel}}`). `pathFree19(token,ax,ay,bx,by,segs)` é a colisão em linha reta (cruzar segmento ou entrar mais nele bloqueia; quem já encostava pode sair); `groupAdvance19` desliza por eixo com o grupo rígido; `groupSave19` filtra por `canMove7`, grava um `setState6` e manda `cast6({t:'toks',list:[[id,x,y,a]]})`. Com combate ativo e um só token movível, o arrasto vira o `kind:'tok'` comum (metros e colisão). API: `T3.sel.get/set/multi/duplicate(ids)/undo/nudge(dx,dy)/busy/undoSize`, `T3.selMulti()`.

**Duplicar.** `dupe19` descarta tokens de jogador; NPC rápido por `T3.npc.clone(token)` (`forget(nid)` desfaz; `photoKey(nid)` = `npc.ph||nid`); ficha por `T3.bestia.cloneSheet(charId)` (Bestiário: `T3.npcData`; outra ficha: cópia dos dados, vocações e trilhas), em fila, com um único `setState6` ao fim. `spots19` procura o lugar (formação deslocada; senão o anel mais próximo).

**Visão (`js/23`, `tokView10`).** `vision.mode:'room'` devolve os polígonos dos cômodos do token mais o `visPoly10` do cone (mesmo cache por posição, ângulo e `blkSig` do modo cone). `eye10` usa o centro quando a frente do token está além de uma parede ou porta fechada.

## Manual Grimório (Bancada, Onda 4)

**Arquivos.** `js/60u-manual-grimorio.js` (IIFE), `css/28-grimorio.css`, e o som `pageTurn` em `S5` do `js/19` (o motor de som é o `js/19`: o `js/04` só delega para `tulpaFx5`). Carrega depois do `60t` e antes do `61`.

**Princípio.** É só uma apresentação: nenhuma regra ou texto novo. A fonte é o `#m31content` que o `paint31` (`js/43`, já encadeado pelo `js/60p`) mantém pintado, inclusive escondido no Modo Grimório (`#man31.m31-grim .m31-paper{display:none}`). O `60u` encadeia `paint31` e `go31` (mesmo padrão do `60p`) e injeta, uma vez, a barra `#grBar` e `#grWrap` dentro de `#m31main`. Os cliques nos clones (`.m31-ref` e os pop-ups de ritual/estado/trauma) usam a delegação que o `js/43` já tem em `#m31main`.

**Pipeline (`build`).** (1) clona cada `.m31-chap` e limpa (`clean`: tira controles do Mestre, `rec-*`, `textarea`, ids, `.m31-hid`; os ids de dentro de SVG são renomeados por `ownIds` para os gradientes continuarem valendo; abre `details`); (2) vira uma lista de *unidades* (cada filho de `.m31-sec`; cabeçalhos grudam no bloco seguinte, `minPiece`), cada uma num `div.gr-u` (`display:flow-root`) dentro do `#grMeasure`; (3) `spread` decide a largura: com duas colunas (página útil de 480 px ou mais), unidade de coluna ou de página inteira (abertura de capítulo, tabela com 4+ colunas, ciclo, bloco solitário, o que não couber); tabela que não cabe nem inteira vira `gr-stack` (uma ficha por linha, `data-th`); (4) uma leitura de layout mede todas e `describe` mede os itens das que podem ser cortadas (maiores que `PART` da página; larguras das colunas de tabela em `cg`); (5) `flow` monta páginas como pilhas de **faixas** (`{full:true,w}` ou `{full:false,w:[esq,dir]}`), equilibrando a faixa curta; `split` corta tabela por linhas (repete `thead`, fixa as larguras), contêiner pelos filhos, e entra no próximo item para aproveitar a sobra (cartão cortado ganha `gr-cut`/`gr-cont`); título, `header` e `dt` não ficam sozinhos no pé; só o indivisível maior que a página vira `gr-tall`. Capítulo novo abre página só se a atual passou da metade. (6) O índice usa o mesmo fluxo e os números reais saem de `índice + capa + posição`; (7) as páginas são criadas sob demanda (`buildEl`/`mount`, faixas em `.gr-cols > .gr-col`) e **movidas** entre `#grSL`/`#grSR`/folha; virar nunca re-renderiza.

**Tela cheia.** `setFull(on)` põe `body.gr-full-on` e `#man31.gr-full` (cobre a janela, esconde o cabeçalho e a barra de modos; z-index 128) e, quando o navegador permite, `documentElement.requestFullscreen()` (janelas e avisos continuam por cima). Sem a API (iPhone) fica só o modo CSS. Saídas: botão `#grFull`, tecla `F`, `Esc` (capturado antes do Manual, mas depois de pop-up, ajuda e janela abertos), Esc nativo (`fullscreenchange`), Modo Rolagem e fechar o Manual.

**Diagramação (`css/28`).** Os seletores `#grWrap .gr-in …` vencem os de leitura corrida (`#man31 …`, `css/12`) e valem também na medição. Texto-base `.86rem`.

**API (`T3.manualGrim`).** `setFull(bool)`, `inspect(i)`, `state().cols/full`, `setMode('grimorio'|'rolagem',{persist,focus})`, `go(t,{user,instant})` (`t` = par de páginas em página dupla, página em página única), `goPage(i,o)`, `goSection(id,user)`, `step(±1,user)`, `repaginate()`, `defMode()`, `state()` (`mode,dbl,t,max,pages,index,pw,ph,anim,chaps,secPg`). Páginas: 0 capa, 1… índice, depois o conteúdo; número exibido = índice + 1.

**Armazenamento (só no aparelho).** `tulpa_manual_modo` (`grimorio|rolagem`), `tulpa_manual_pos_<camp>_<uid>` (`{sid,off,i}`: id de seção + deslocamento, resolvido de novo a cada paginação), `tulpa_manual_lacre_<camp>_<uid>`. Tudo com `try/catch`.

**Cores.** `applyPaper()` lê `--panel/--text/--accent` (via elemento sonda e `canvas`, aceita `rgb()`, `color(srgb …)` e `color-mix`), compõe sobre `--m31-base` e grava `--gr-paper/-paper2/-ink/-ink2/-gold/-rule/-leather/-foil/-wax` em `#grWrap`. Tinta ≥ 7:1 (senão `#1b160e`/`#f3ecdc`), tinta secundária e ouro ≥ 5:1, foil da capa ≥ 7:1. Roda ao abrir e quando o `body` muda de classe/estética/estilo.

**Som.** `T3.fx('pageTurn')` (`js/19`, `S5.pageTurn`): um `AudioBuffer` de ruído com dois envelopes (deslize + farfalhar/estalo), `bandpass` varrendo para cima e `highpass`; duração, tom e ganho sorteados a cada virada; respeita `prefs.sound` (off/low) e o debounce de 90 ms do `fx5`; só roda em gesto do usuário.

**Testes feitos (Chromium headless, campanha falsa).** 1440×900, 390×844, 1024×768 e 768×1024 em Pergaminho claro, Cyberpunk, Dark Academia e Frutiger Aero: página dupla ≥ 1024 e única abaixo; nenhuma página cortada (todas as páginas percorridas); contraste de todo texto amostrado ≥ 4,5:1; sem rolagem horizontal nem erro de console; `rotateY` observado durante a virada por botão, setas, bordas, deslize simulado e fita; som chamado (AudioContext falso); índice com números reais e navegação; posição e lacre após recarregar; busca levando à página com destaque; edição do Mestre aparecendo no Grimório após `paint31`; Modo Rolagem com lápis e PDF intactos; jogador sem controles; `prefers-reduced-motion` sem folha.

## App Shell (Onda 1)

- `css/10-app-shell.css` + `js/60b-app-shell.js` formam a camada de navegação e de layout estrutural. As estéticas (`[data-aesthetic]`) só "vestem" essa estrutura via variáveis (`--panel`, `--line`, `--text`, `--accent`, `--ae-brad`, `--f-ui`); nenhuma cor é fixa no `css/10`.
- Classes que o `60b` coloca no `<body>`: `has-shell` (rail visível: Mesa/Fichas), `mesa-view` (tela da Mesa), `mesa-seats-off` (cartões dos jogadores recolhidos), `mesa-dock-on` (painel de combate/rolagens/chat aberto), `sheet-view` (qualquer aba da ficha). Preferências guardadas em `localStorage` (`t60b.rail`, `t60b.seats`, `t60b.dock`).
- Breakpoint único de celular: `max-width:860px` (o mesmo do `css/07`). Abaixo dele o rail vira barra inferior de 60 px + gaveta "Mais".
- **Manual e Alterações como aba:** enquanto `#man31` ou `#sys29` estiver aberto, o `60b` põe `body.doc-open` e o `css/12-docs.css` esconde `#portal`, `.topbar` e `.shell` (a tela de baixo some e volta igual ao fechar). O rail marca o item ativo e, ao clicar em outro destino, fecha a aba aberta (`#m31x` / `#sys29x`). O Arcade continua em tela cheia própria.
- Para adicionar um destino novo na navegação, inclua um item no array `ITEMS` do `js/60b-app-shell.js` e um ícone em `IC`.
- **Largura da barra:** `setRail(on)` é o único ponto que abre/recolhe (classe `open` no `#appRail60`, `rail-open` no `body`, rótulos, fundo da gaveta e um `resize`). ≥ 1100 px: `body.has-shell.rail-open{--rail-w:var(--rail-w-open)}`, então ficha, Mesa, Manual, Bancada, Alterações e barra de combate acompanham; a preferência `t60b.rail` só vale aqui. 861–1099 px: gaveta com `#appRailBg60`, fecha ao navegar, tocar fora ou Esc. Celular: nunca abre.
- `sync()` só escreve quando o valor muda (`setHidden`/`setCur`). Regravar `hidden` acordava o próprio observador a cada quadro.

## Ajuda contextual e Modo Intervalo (Bloco 1 · Onda 1)

| Grupo | Chamada |
|---|---|
| Ajuda | `T3.ajuda.open(chave)` · `.close()` · `.refresh()` · `.topics` (`{t:título|fn, h:()=>html}`). Botão: `button.aj-btn[data-aj=chave]`; 28 px visíveis, 44 px de toque. Mouse/foco mostra, clique fixa, toque abre e fecha, Esc fecha sem fechar a aba por baixo |
| Volume e mudo (ponto único, `js/20`) | `musicVol6()` (0–100 efetivo) · `musicMuted6()` · `muteMusic6(on?)` · `setVol6(v)` (desmuta) · `applyVol6()` · `musicDuck6(on)` · evento `window` `tulpa:musicvol` · `T3.musicOut={vol,muted,mute,set}` · preferências locais `prefs.musicVol`/`prefs.musicMuted` |
| Mudo na tela | qualquer elemento com `data-iv-mute` vira botão de mudo (o `60za` pinta ícone, texto e `aria-pressed`) |
| Intervalo | classes no `body`: `iv-on`, `iv-lock` (jogador), `iv-gm`, `iv-min` (Mestre usando a Mesa); `#mesaPause` dentro de `#mesaCenter`; `#ivDock` no rail (PC) ou no `body` (celular, altura `--iv-h`) |

**Tempo real (`js/06`).** `coalesce(job)`: o primeiro aviso roda na hora; os que chegam durante a leitura viram uma releitura em seguida (sem leituras paralelas; com a aba oculta, sem pausa entre elas). Usado em campanhas, membros, contagem, fichas e Reflexo. `campaign_rolls`, `campaign_runtime` e o `state` da mesa não passam por ele.

## Áudio entre abas e música por arquivos (Bloco 1 · Onda 2)

**Dono do áudio (`js/60zb`).** Estados: `off` (sem login: nada muda) · `wait` (perguntando) · `owner` · `other` (muda, com aviso) · `grace` (herdou a vez, ativa em 1,2 s). Trava `tulpa-audio:<uid>`: a nova aba pede `ifAvailable`, senão entra na fila; “assumir” pede `steal`. F5 e atualização forçada: no `pagehide` a dona anota `sessionStorage tulpa_aud_reclaim` e retoma ao voltar. Aba visível confere por `ping`/`pong` se a dona responde (3,5 s) ao abrir ou ganhar foco. Sem locks: `localStorage tulpa_aud_owner_<uid>` `{tab,term}`. Testes: `window.__semLocks`, `__semBC`.

**Estado da música.** `playlist[]`: `{id,title,moment,vol?,f:{k,n,s,m,d}}` (arquivo) ou `{...,url}` (link) ou `{...,vid}` (antigo, não toca). `music`: `{tid,title,moment,vol,playing,pos,ts,loop:'one'|'all'|'off',f|url}`, `{amb}` ou `{synth:true}`. `muLoop` guarda a repetição escolhida. Arquivo no banco: `campaign_blobs` chaves `aud:<f.k>:<0..n-1>` (base64 puro de pedaços de 768 KB).

| Grupo | Chamada |
|---|---|
| Comandos (Mestre, `js/20`) | `T3.music.{play,pause,resume,seek,step,loop,stop,ambient,box,add,find,vol}` · `wantMusic6()` · `syncMusic6()` · `curPos6()` · `trackSrc6(t)` |
| Motor (`js/60zc`) | `MU6.eng={sync,vol,unlock,state,pos,stop}` · `T3.musica.{refresh,pick,remove,patch,upload,limits,cache,debug}` |
| Cache | IndexedDB `tulpa-audio`, loja `f`, chave `<campanha>/<fid>`; teto de 250 MB; faixas excluídas saem sozinhas. Teste: `window.__semIDB` |
| Envio interrompido | `localStorage tulpa_aud_pend_<campanha>`: pedaços sem faixa na playlist há mais de 30 min são apagados pelo Mestre. A exclusão anota a pendência com `at:0` (elegível na hora) antes de gravar a mesa |
| Segurança de apagar | `savedFiles()` lê o `state` **salvo**; `removeTrack` e `cleanPending` só apagam pedaços que ele não usa (e `cleanPending` só esquece a pendência de um arquivo em uso quando o salvo confirma). `flushState6` resolve mesmo quando a gravação falha |
| Soltar arquivos | ouvintes de `dragover`/`drop` no `document` cobrem a aba `#mesaMusic` fora de `[data-drop]`; `pick()` aceita só para o Mestre |

## Motor gráfico do Arcade (GFX60)

`js/60f-arcade-gfx.js` é uma camada **somente visual**: nunca mexe em regras, física, pontuação, dificuldade, apostas, rede, `defineArcadeGame` ou `C.finish`. É o primeiro item da `QUEUE` do `60d`, então só existe depois que o Arcade abre. Único global: `window.GFX60`. Os estilos do HUD em HTML ficam no fim do `css/13`.

### Assinaturas

| Grupo | Chamada |
|---|---|
| Estado | `reduced()` · `low()` (aparelho lento) · `stats()` · `force.reduced` / `force.low` (testes) |
| Cor | `rgba(cor,a)` · `mix(a,b,k)` · `shade(cor,k)` · `pal.{fe,natureza,inexistencia,ilusao,verdade,ink,bg,acc,perigo}` · `rng(seed)` |
| Cache | `bake(chave,w,h,pintar(ctx,w,h,rnd),{s})` → canvas com `.lw/.lh` · `clear(prefixo)` (teto de 16 MP, LRU) |
| Sprites | `draw(x,img,cx,cy,{w,h,rot,flip,alpha,sx,sy,ax,ay,add})` · `sheet(chave,n,w,h,pintar(ctx,i,n,rnd,w,h))` → quadros · `anim(quadros,t,fps,loop)` · `pix(chave,linhas,paleta,{p})` · `tint(img,cor,a)` |
| Placas | `slab(x,ladrilho,X,Y,w,h,{acc,r,ox,oy,dim})`: peça de qualquer tamanho com chanfro e aresta |
| Peças | `prop.orb(cor,r)` · `prop.block(cor,tam,estilo)` (`chanfro`, `pedra`, `vidro`) · `prop.gem(cor,tam,lados)` · `prop.crystal(cor,w,h)` · `prop.coin(r,cor)` |
| Tilesets | `tile(tipo,{size,a,b,seed})` · `fillTile(x,ladrilho,X,Y,W,H,{ox,oy,alpha})`. Tipos: `pedra tijolo madeira grama terra areia metal cristal agua feltro pergaminho runa` |
| Cenário | `scene(nome,W,H,{seed})` → `.draw(x,camX,camY,t,{from,to})`. Nomes: `fe natureza inexistencia ilusao verdade espaco cripta` |
| Paralaxe própria | `parallax(id,W,H,[{paint,speed,vy,drift,alpha,y,w,h,s}])`; pintores `paint.sky(cores)` e `paint.{stars,ridge,spires,trees,pillars,nebula,clouds,fog}({...})` |
| Paralaxe vertical | `vparallax(id,W,H,[{paint,speed,drift,alpha,w,h,s}])` → `.draw(x,camY,t,{from,to})` (fecha de cima a baixo) · `wrap(x,w,h,fn,{vert})` repete um elemento nas bordas · `poly(x,pontos,cor)` |
| Contagem regressiva | o objeto do `make` leva `g60intro:{title,sub,acc}` e a contagem do `mgOverlay` vira a versão do motor |
| Ambiente | `ambient(tipo,{W,H,n,col,seed})` → `.draw(x,t,camX)`. Tipos: `poeira brasas folhas neve chuva motes vagalumes` |
| Luz | `glow(x,cx,cy,r,cor,a,{add,sy})` · `lights(W,H,{dark,color})` → `.begin(dark).add(x,y,r,cor,i).apply(x,{glow})` · `rays(x,cx,cy,{n,len,width,col,a,t,from,spread})` |
| Acabamento | `shadow(x,cx,chaoY,largura,{alt,alpha,h})` · `vignette(x,W,H,{a,col})` · `scanlines(x,W,H,a)` |
| Partículas | `emit(tipo,x,y,{col,amount,ang,spread,size})`, tipos `impacto explosao brilho coleta poeira rastro fumaca estilhacos folhas confete`. `C.fx.burst({kind})` ganhou `faisca brilho estilhaco fumaca onda brasa folha confete` |
| Hit-stop | `hitstop(ms,{zoom})` (16 a 140 ms, só a imagem) · `frozen()` · `impact(x,y,{col,force})` = hit-stop + tremor + faíscas |
| HUD no canvas | `hud.text(x,txt,X,Y,{size,col,al,bl,w,stroke,min,max})` · `hud.panel(x,X,Y,w,h,{r,acc,a})` · `hud.bar(x,X,Y,w,h,v,{col,bg,ghost,segs,label,val})` · `hud.chip(x,X,Y,{icon,text,col,size,al})` · `hud.pips(x,X,Y,n,max,{icon,size,col})` · `hud.frame(x,W,H,{acc,a})` · `hud.banner(x,W,H,titulo,{sub,k,acc,y})` |
| Ícones | `icon(x,nome,cx,cy,tam,cor)` · `svg(nome)`. Nomes: `coracao estrela moeda raio escudo caveira relogio olho chama alvo coroa gota trofeu bandeira nota chave cadeado folha nuvem sol espiral seta lua brilho mais ima ampulheta caldeirao ondas`. `sigils` = ícone de cada Elemento na ordem do `EL12` |
| Botões de toque | `dressPad()` roda dentro do `padBind`: troca emoji por SVG, dá nome acessível e redistribui os mesmos botões em dois grupos de polegar (`.pad-l`/`.pad-r`, mapa `HAND`; blocos `cross lanes big row grid sel`), estilos no `css/13`. Botão novo em um pad: acrescente o `data-k` aos mapas `PADS` e `HAND` do `60f`. O motor também reajusta o canvas quando o palco muda de tamanho |
| HUD em HTML | `skin({acc})` (chame no `make`) · `C.hud(GFX60.chips([{icon,label,value,tone}]))`, `tone`: `ok`, `warn`, `bad` |
| Texto legível | `fs(tamanho,minPx=11)` e `cssScale()` (num celular de 390 px, 1 unidade ≈ 0,45 px) |
| Assets (opcional) | `assets.add({nome:'arquivo.webp'})` · `assets.load()` · `art(nome,reservaProcedural)`. O manifesto começa vazio: nada é requisitado |

### Exemplo dentro de um `make(C)`

```js
function meuJogo(C){
  const W=800,H=450,GY=390,G=GFX60;
  const fundo=G.scene('inexistencia',W,H,{seed:1}),motes=G.ambient('motes',{W,H});
  const luz=G.lights(W,H,{dark:.4}),chao=G.tile('pedra'),gema=G.prop.gem('#ffd36b',32);
  const S={cam:0,x:200,y:300,pts:0};
  G.skin({acc:'#b9a6ff'});
  return{
    step(dt){
      /* regras de sempre; efeitos só em EVENTOS:
         G.impact(S.x,S.y,{col:'#ffd36b'});  G.emit('coleta',S.x,S.y); */
      C.hud(G.chips([{icon:'moeda',label:'Pontos',value:S.pts}]));
    },
    draw(x){
      const t=performance.now()/1000;
      fundo.draw(x,S.cam,0,t); motes.draw(x,t,S.cam);
      G.fillTile(x,chao,0,GY,W,H-GY,{ox:-S.cam});
      G.shadow(x,S.x,GY,44,{alt:GY-S.y});
      G.draw(x,gema,S.x,S.y); G.glow(x,S.x,S.y,40,'#ffd36b',.4);
      luz.begin().add(S.x,S.y,180,'#ffd36b').apply(x);
      G.vignette(x,W,H); G.hud.frame(x,W,H,{acc:'#b9a6ff'});
    },
    ptr(){},key(){}
  };
}
```

### Ordem de desenho recomendada

fundo (`scene`/`parallax`, camadas distantes) → ambiente de trás → chão e tiles → sombras de contato → objetos e personagens (`mgCat` continua sendo o Perseus, com pelagem e chapéu) → glow aditivo → `lights.apply` → camadas da frente (`{from:n}`) → `vignette`/`scanlines` → HUD no canvas e moldura. As partículas, números e clarão do `FX20`, a contagem regressiva e o balão do Perseus são desenhados **depois** do `draw`, pelo próprio laço.

### Movimento reduzido

Automático com `prefers-reduced-motion`: sem hit-stop, sem tremor, clarão fraco, paralaxe parada (camadas com `speed<1`), sem `drift`, ambiente congelado, animação em laço no 1º quadro, menos partículas e sem ondas de choque. Pulsos, balanços e piscadas que o próprio jogo desenhar devem checar `GFX60.reduced()`. Nunca use essa checagem para mudar regra ou tempo.

### Orçamento de performance (60 fps no celular)

- `draw` até ~6 ms. Crie cenário, luzes e peças no `make`; o que for caro vai para `bake` e é desenhado com `drawImage`.
- Sem `shadowBlur` nem `ctx.filter` em massa: use `glow` e `tint`. Sem gradiente novo por objeto a cada quadro.
- Chaves e cores de cache **fixas**. Cor que muda a cada quadro (dia/noite) = duas camadas prontas com `alpha` cruzado.
- Até ~8 camadas de tela cheia, 1 `lights.apply` e ~40 `glow` por quadro. O `FX20` para em 420 partículas. Com `low()` o motor já reduz partículas, ambiente e luzes.
- Hit-stop só congela a imagem: `step`, timers, rede e RNG continuam. Chame em eventos, nunca em todo quadro.

### Onde cada jogo desenha

Os jogos desenham em **canvas**. Nenhum usa DOM para a cena; o DOM fica no HUD (`C.hud`), nos botões de toque, nos painéis `.mg-ui` (lote 7), na preparação e no resultado. As versões antigas em `js/26` e `js/28` a `js/34` estão sobrescritas: edite a versão abaixo (linhas de 27/11/2026). Os das Ondas 2 a 6 já usam o motor, com a arte no mesmo arquivo: `rnArt40` (`js/51`), `saArt56` (`js/59`), `bbArt47` (`js/54`), `rhArt38` e `fuArt38` (`js/50`; o Infinito da Fuga, em `js/29`, usa `fuArt38(6)`), `svArt41` (`js/51`), `ktArt42` e `unoArt43` (`js/52`), `sdArt44` e `trArt45` (`js/53`) e `skArt46` (`js/54`). Onda 6: `poArt52` e `ckArt53` (`js/57`; em `poco52` o motor é `GX` porque `G` é a gravidade, e em `clicker53` é `EN` porque `GX` é a coluna dos geradores), `vbArt54` e `voArt55` (`js/58`; motor `GX`). Onda 5: `dmArt48` e `juArt49` (`js/55`), `riArt50` e `abArt51` (`js/56`; em `rinha50` o motor é `GX`, porque `G` é a gravidade). `GFX60.clean(texto)` tira emojis de textos desenhados no canvas. As linhas da tabela abaixo são de antes dessas mudanças: procure pelo nome da função.

| Onda | Jogo (`id`) | Arquivo · função de desenho (linha) | W×H |
|---|---|---|---|
| 2 | Corredor do Vazio (`runner`) | `js/51` · `runner40().draw` (358) | 800×320 |
| 2 | Salto Astral (`salto`) | `js/59` · `salto56().draw` (231) | 480×640 |
| 2 | Block Blast Astral (`blast`) | `js/54` · `blast47().draw` (488); `drawBlock` (451), `drawMark`, `drawPiece` | 480×720 |
| 3 | Rhythm (`rhythm`) | `js/50` · `rhythm38().draw` (442); `drawNote` (381) | 800×450 |
| 3 | Fuga (`fuga`) | `js/50` · `fuga38().draw` (740) | 800×450 |
| 3 | Salto Vazio (`vazio`) | `js/51` · `vazio41().draw` (649) | 800×450 |
| 3 | Corrida (`corrida`) | `js/52` · `corrida42().draw` (318); pista pré-pintada em `ktArt42().track` | 800×450 |
| 4 | UNO (`uno`) | `js/52` · `uno43().draw` (672); `cardDraw` (630) | 800×450 |
| 4 | Defesa (`santuario`) | `js/53` · `sanctuary44().draw` (315) | 800×450 |
| 4 | Trono (`trono`) | `js/53` · `trono45().draw` (780) | 480×640 |
| 4 | Sudoku (`sudoku`) | `js/54` · `sudoku46().draw` (188) | 480×720 |
| 5 | DOOM (`doom`) | `js/55` · `doom48().draw` (219), raycaster por colunas | 640×400 |
| 5 | Julgamento (`julgamento`) | `js/55` · `julgamento49().draw` (535); PvP `juPvp49().draw` (622); arena `juArena49` → `A.draw` (450) | 600×450 |
| 5 | Rinha (`rinha`) | `js/56` · `rinha50().draw` (206) | 800×450 |
| 5 | Abismo (`abismo`) | `js/56` · `abismo51().draw` (544) | 800×450 |
| 6 | Poço (`poco`) | `js/57` · `poco52().draw` (161) | 480×640 |
| 6 | Clicker (`clicker`) | `js/57` · `clicker53().draw` (322) | 800×450 |
| 6 | Volley (`volley`) | `js/58` · `volley54().draw` (178) | 800×450 |
| 6 | Voo (`voo`) | `js/58` · `voo55().draw` (311) | 480×640 |
| 7 | Coleta (`coleta`) | `js/59` · `coleta57().draw` (444) | 480×640 |
| 7 | Eco (`eco`) | `js/60` · `eco58().draw` (111) | 480×560 |
| 7 | Velha (`velha`) | `js/60` · `velha59().draw` (248) | 480×600 |

## Arcade: som, salas, espectador e controles (ciclo 28/11, Onda 6)

Os três arquivos entram no fim da `QUEUE` do `60d` e só envolvem as funções do Arcade (`mgStartLocal`, `mgShowOver`, `mgOnMsg`, `mgLobby`, `mgCreate`, `mgTitle`, `mgStop`, `mgBack`).

**Trilha (`js/60zh`, `T3.ost`).** `THEMES[id]`: `{n,bpm,raiz,modo,prog[4],swing?,cut,vol?,bat,bat2?,baixo:[ins,16],acomp:[ins,16],sino,a[4],b[4]}`; forma A A B A (16 compassos). Cadeia: tema → filtro e eco → compressor → volume → limitador (não passa de 0,95) → `A5.out`. O agendador acorda a cada 40 ms e agenda 0,22 s à frente (1,5 s com a aba oculta); o instante de cada passo é `início + passo × duração`. `wanted()` decide o tema pela tela (`eco` baixa durante a sequência; Rhythm e Fuga ficam sem tema na partida). `stage()` devolve `{rhythm(T,tm,k,t,spb), note(T,n,t,dur,mine), fuga(si,stg,k,t,spb,{ship,fast})}` com `k` em semicolcheias. Testes: `schedule(ctx,dest,id,seg,de)`, `scheduleStage`, `chain(ctx,dest,vol)`, `trace(true)`/`traced()`. Preferências: `localStorage tulpa_arc_som` `{on,vol,vib}`.

**Música da mesa.** `musicHold6(on)` (`js/20`) → `MU6.hold`, lido pelo `60zc` (mudo dos tocadores), `60x` (ambientes), caixinha de espera e `scHold28` (`js/39`, “Só áudio”).

**Salas (`js/60zi`).** `room.bots` vai junto na sala e no `start`. Preferência: `localStorage tulpa_arc_bots`.

**Espectador (`T3.arcSpec`).** Mensagens no canal da sala: `spw {to}` (a cada 1,4 s por quem assiste) e `spf {d}` (retrato do acompanhado, ~8/s, só enquanto pedido; vale 4 s). Adaptadores em `SOLO` (`done, gone, frame, ghost, draw, lerp`) e `SHARED` (`done, alive, info, mark`). `draw` troca os campos do estado com `swap()` e os devolve no `finally`. Sem retrato por 1,2 s (versão antiga do outro lado), usa a posição que o jogo já transmitia. `MG.spec` avisa o jogo para esconder o aviso central.

**Inclinação (`js/60zj`, `T3.giro`).** `value()` usa `gamma` em pé e `beta` deitado (sinal pelo `screen.orientation.angle`), zona morta de 2,5°, curso de 20° ÷ sensibilidade; `null` sem sinal há 1 s. Ouvinte só durante a partida compatível (`mgStop`/`mgShowOver` removem). Preferência: `localStorage tulpa_giro` `{on,sens}`.

## Perseus: quarto, álbum, social e diário (ciclo 28/11, Onda 7)

**Rosto (`js/33`).** `EYE20`, `MOUTH20` e `HEAD20` estão no “espaço do rosto”; `SPRUV20(u,v)` leva para o sprite e `geo20(chapéu)` para o canvas de 128 px (`ptC20`; `ptP20` no quarto). Quem desenhar sobre o gato **tem de passar por eles** (o defeito da boca na testa era `ptP20` sem `SPRUV20`). `drawCat20(ctx,im,tam,{mood,eq,t,tail,ear})` desenha o gato (origem nos pés) com a expressão (`FACES20`) e recorta cauda e orelhas para balançar; `idleAnim20(t,mood)` zera tudo com movimento reduzido. `petReact20(mood,ms)` é a reação passageira.

**Extensões da Loja.** `SKX20[id]={fur(K),wear(ctx,K),gear,dark,glow,alpha,hideEye}`, `HTX20[id]`, `ACX20[id]` (`K={P,sz,ox,oy,hat,tint,atop,rnd,b}`); o item entra em `SHOP20` (`excl` = só por recompensa). Enfeites em `MV30`: `{n,cat,p,box:[x,y,w,h],draw(ctx,t),excl?,need?}`; categorias `tapete`, `parede` e `janela` são uma por vez; parede e janela valem no cenário `quarto`.

**Estado.** Tudo em `PET.x30` (ficha + `localStorage tulpa_pet_<uid>`). Mudança de saldo ou item: sempre por `petTx20(fn)` (fila entre abas com `navigator.locks`, relê o `localStorage`, grava; `fn` devolve `false` para não gravar). `x30()` **recria** `mv`, `cards` e `cos` a cada chamada: não guarde referência a esses três. Campos da Onda 7: `esc` (reservas de troca), `tr` (trocas aplicadas), `got` (gentilezas já pagas), `af` (afinidade), `o_visit|o_care|o_treat|o_note` (último dia por amigo), `n_*` e `recv`, `starred`, `packs`, `packsOpen`, `sold`, `setDone`, `ph` (versão de cada quadro), `face`, `plays`, `spec`, `gyro`, `login`, `miss`, `missN`, `dayPerfect`, `flawDone`.

**Perfil público.** `T3.petPublic(PET)` vai em `characters.public_data.pt` (por `pubSummary`, `js/11`): visual, móveis ligados, figurinhas, versões das fotos. É o que um jogador consegue ler do outro (a ficha alheia não é legível). Nunca ponha imagem ali.

**Registro social (`T3.soc`).** Linhas `{id,k,a,t,v,at}`; `k` = `visit|care|treat|star|note|trade`; `id` = `k:alvo:autor:dia` (`_` na curtida) ou `trade:alvo:autor:rnd`. Modos: `db` (tabela `perseus_social`, `tulpa-perseus-social.sql`; troca só por `perseus_trade_propose/act`), `relay` (jogador insere `campaign_rolls` com `cmb:'psocreq'`, o Mestre valida em `applyOp` e grava `campaign_store` chave `psocial`, público; ids de linha já aplicadas em `done`) e `local`. Detecção: só “tabela inexistente” cai em `relay`.

**Troca.** Propor e aceitar tiram a figurinha do álbum para `x.esc[id]`. `settle()` aplica cada troca resolvida uma vez (`x.tr[id]`): `ok` consome a reserva e entrega a outra; `no`/`cancel` devolve. Falha no envio só devolve a reserva se a releitura confirmar que o registro não mudou. Cancelar uma proposta que nunca chegou cria o registro cancelado.

**Fotos.** `localStorage tulpa_pfoto_<uid>_<1-4>` `{v,d}` (WebP do `T3.cropImage`); compartilhada em `campaign_blobs` `pfoto:<dono>:<n>` com o texto `v:<versão>;data:…`. Modo `db` e Mestre gravam direto; em `relay` o jogador transmite (`cast6 {t:'pfoto'}`) e o Mestre grava e confirma (`pfotoack`).

**Diário.** Dia = data local do aparelho (`day30()`); login só resgata se o dia for maior que o último. Missões: `MS30` (pool), 4 por dia em `x.miss`, progresso por `progress30(tipo,{g,n,score,win})`, tipos `play|score|win|distinct|multi|visit|like|feed|caps|sell|spec|flaw`.

## Arcade: lote 7, Blackjack Ritual e Stop! do Véu (`js/60q-arcade-lote7.js`)

**Estrutura comum.** O canvas é a cena; os controles são HTML num painel `.mg-ui.l7-panel` criado por `mount()` dentro de `.mg-game` (classe `l7`; `l7-bj`, `l7-stp`, `l7-lista`, `l7-over`). `aspect()` muda `MG.W/MG.H` conforme o palco (retrato no celular) e chama `mgFit()`. `paintPanel()` só reescreve quando a assinatura muda e devolve o foco. `keepAlive()` mantém o anfitrião contando com a aba escondida. A instância expõe `l7`, `gid()`, `st()` (estado no anfitrião, retrato no convidado), `view()` e `local()`.

**Rede.** `bj21s`/`stps` = retrato público (a cada mudança e a cada 1,1 s, numerado em `n`, com `seed`, `t0`/`gid`; o convidado descarta número menor ou igual ao último); `bj21a`/`stpa` = comandos, repetidos até o retrato confirmar e validados no anfitrião (rodada e versão da cadeira no Blackjack; rodada e fase no Stop!). Os quatro tipos estão em `MG_FAST`. O invólucro de `mgOnMsg` monta a partida quando chega um retrato de um jogo que este aparelho não tem (perdeu o `start` ou aceitou o convite com o Arcade carregando).

**Segredos (`T3.lote7.box`).** `pair()`, `seal(pub,obj)`, `open(priv,caixa)`: RSA-OAEP embrulhando uma chave AES-GCM. Blackjack: o convidado manda a chave pública (`a:'key'`) e a espiada volta cifrada em `seats[i].peek`. Stop!: o anfitrião publica a chave em `key` e as folhas chegam cifradas; as respostas só entram no retrato na votação e no placar. Baralho (`crypto.getRandomValues`) e carta fechada nunca saem do anfitrião.

**Blackjack.** Fases `bet → deal → ins → play → dealer → pay → over`. Carta `0..64` = naipe×13 + valor. Regras puras: `T3.lote7.bj` (`val`, `nat`, `pay`, `shoe`).

**Stop!.** Fases `spin → type → collect → vote (só mesa) → score → over`. `T3.lote7.stp`: `BANK[categoria][letra]`, `check`, `inBank`, `plausible`, `score`, `botAnswers`, `lettersFor`. Categoria nova: entrada em `CATS` e um banco com todas as letras de `LETTERS` (o `tests/onda8.py` confere).

**Ganchos de teste:** `window.__bjShoe` (próximas cartas, na ordem de distribuição), `__stpLetter`, `__stpNoBotStop`, `__l7Fast` (animações e sorteio curtos).

## Arcade: lote 8, Código do Véu e Esboço Oculto (`js/60r-arcade-lote8.js`)

**Estrutura.** Igual à do lote 7, com `mount()` criando `.mg-ui.l8-panel` (classes `l8`, `l8-cdn`, `l8-gt`, `l8-over`; no Esboço, `data-view` no `.mg-game` diz a tela). A instância expõe `l8` (id do jogo), `gid()`, `st()`, `view()`, `local()` e, no Esboço, `mode`, `board()` e `kit`. Envolve `mgOnMsg` (monta a partida pelo retrato), `mgShowOver`, `mgStartHost` (mínimo do Telefone; papéis sem bots) e `mgLobby` (`.l8-seats`, `.l8-tel`). A escolha de papéis fica em `room.opt.seats = {uid:'cs'|'ca'|'ss'|'sa'}`.

**Rede** (todos em `MG_FAST`). Código do Véu: `cdns` (retrato) e `cdna` (comando: `key`, `clue`, `pick`, `pass`, com a versão `tv`). Esboço: `gts` (retrato), `gtq` (comando: `key`, `pick`, `guess`, `need`, `vote`, `miss`), `gtk` (lote de traços de quem desenha: `{turn,n,d}`, a cada 60 ms ou mais, até 120 pontos), `gtl` (reenvio de lotes pelo anfitrião) e `gtd` (pedaços: `{x,i,z,d,h?,to?}`, 4.800 caracteres, um a cada 90 ms). Quem detecta lacuna pede (`need`); quem desenha reenvia o que o anfitrião não confirmou em `dn`.

**Segredos.** `seats[i].box` leva o mapa cifrado só a espiões; `sec` leva as três palavras só a quem desenha; chutes sobem cifrados para a chave do anfitrião; `courier`/`mailbox` cifram cada transferência com uma chave AES embrulhada por `T3.lote7.box` (o álbum, já público, vai em claro).

**Código do Véu.** `THEMES[id] = [dicas, sinônimos, palavras]` (temas de assunto e de qualidade: cor, material, tamanho…), `REL` (vizinhos). Fases `clue → guess → end → over`. Puro em `T3.lote8.cdn`: `check`, `senses`, `rank`, `agent`, `clue`, `assign`, `deal` (tabuleiro em 7 famílias de 3 e 4 soltas; cores sorteadas à parte). Palavra nova: até 10 letras e em algum tema.

**Esboço.** `makeBoard()` = buffer 640×480 com cápsulas suavizadas, balde por varredura de linhas (tolerância 64, borda de 1 px) e desfazer com cópias a cada 25 operações. Operações: `['s',id,cor,tam,[x,y,…]]`, `['f',cor,x,y]`, `['u']`, `['c']`; limites `MAXOPS` 700 e `MAXPTS` 12.000. `packOps`/`unpackOps` (diferenças, validadas). `drawKit` cuida de toque, ferramentas e atalhos. Três fábricas: `gtRascunho` (`draw → score`), `gtClassico` (`pick → draw → reveal`) e `gtTelefone` (`step` 0…N−1 → `album` → `vote`; corrente `c` no passo `k` é de `ordem[(c+k)%N]`). Puro em `T3.lote8.gt`.

**Ganchos de teste:** `window.__l8Fast`, `__cdnDeal={words,map}`, `__gtWord`, `__gtChoices`.

## Arcade: lote 9, Chama & Abismo e Sorvete Quebrado (`js/60s-arcade-lote9.js`)

**Estrutura.** IIFE no fim da `QUEUE`. Cada jogo tem uma **simulação pura** (sem DOM, rede nem `Math.random`) e uma fábrica que cuida de arte, comandos e rede. Passo fixo de 1/120 s por `fixedClock()` (independe da taxa de quadros; teto de 0,25 s por quadro; `keepAlive()` mantém o anfitrião com a aba escondida). `holder()` guarda as teclas (um toque mais curto que um passo vale um passo; perder o foco solta tudo). A instância expõe `l9` (id do jogo), `gid()`, `st()`, `sim()`, `local()`, `keys()`, `me()` e `run(n)` (avança n passos; usado pelos testes). Envolve `mgOnMsg` (monta a partida pelo retrato para quem perdeu o `start`), `mgShowOver` (classe `l9-over`) e `padHtml`.

**Chama & Abismo (`T3.lote9.ed`).** `LEVELS` (mapa 24×18 em texto mais `btns`, `levers`, `gates` e `plats`), `parse`, `create`, `clone`, `step(S,[{l,r,j},{l,r,j}],remoto)`, `predict`, `standing`, `remoteOk`. Ligações por letra (`ch`, ou `all:['a','b']` para portas gêmeas; `latch`), cada uma com cor e desenho próprios (`CHAN`). Plataforma `auto` vai e volta (só com a ligação ativa, se houver). Rampas sobem 45° e precisam de pedra no lado alto. Pulo de 80 px (2,5 ladrilhos; dentro dos corredores de 3, o teto limita a 68), poças puláveis de até 2 ladrilhos. Painel `.mg-ui.l9-bar` só sem controle de toque; o ouvinte de `Tab` só age com o foco no corpo ou no canvas. Câmera (`MG.W/H` 448×576 em pé ou 576×384 deitado); partículas usam coordenadas da tela (`at()`).

**Sorvete Quebrado (`T3.lote9.ib`).** `LEVELS` (11 linhas de 13), `parse`, `validate`, `generate(semente,n)`, `create(fase,{gd,players,seed,lives})`, `step(S,[{u,r,d,l,b}],remoto)`, `movePlayer(...,agir)`, `blow`. Direções 0 cima, 1 direita, 2 baixo, 3 esquerda. Sopro em cascata (45 ms por casa) em `S.ops`; o sorteio dos inimigos usa só `S.rng`. `validate` exige fruta alcançável (o gelo se quebra), ninguém preso na largada e inimigos a 5 casas ou mais; `generate` tenta até passar.

**Rede** (todos em `MG_FAST`, sem informação oculta). `ed2s`/`ib2s` = retrato do anfitrião (a cada 50/66 ms, numerado, com `t0` e `seed`). `ed2i`/`ib2i` = posição e comandos do convidado (no máximo 20/17 por segundo, batimento a cada 250 ms). O anfitrião ignora remetente, partida ou número errados; confere a posição contra um crédito de movimento e as paredes, portões e blocos; recusando, aumenta `tp` e o convidado volta. Reinício no Chama & Abismo: `rs` = número da tentativa. Sopro: `bn` crescente com `bat` (casa e direção), repetido até o retrato confirmar. 15 s sem notícias = a dupla sumiu (`quiet`): o anfitrião assume até a próxima mensagem dela; `leave` é definitivo.

**Testes.** `tests/onda10.py` e `tests/onda10_robos.js` (solucionador A* sobre a física real, planos dos 6 templos e robô do Sorvete). Ganchos: `window.__edFeed(passo, instância)` e `window.__ibFeed`, chamados antes de cada passo.

## Arcade: 8 jogos dos Elementos (`js/games/*.js`)

Um arquivo por jogo, IIFE sem globais (cada um define o próprio guarda `window.__arc...` e registra conquistas em `ACH`/`REW20`/`PROG20`). Entram na `QUEUE` e no `GAME` do `js/60d`, nunca no `index.html`; `js/60zo-arcade-meta.js` é gerado por `tests/gerar_arcade_meta.py`.
- `termo.js`: `T3.termoVeu={rate,words,norm,N}`; fila sem repetição em `localStorage tulpa_termo_<uid>`.
- `slither.js` / `agar.js`: simulação no anfitrião, bots, grade espacial, `snap` (retrato) e `in` (comandos); botões `sl63`/`ag63`.
- `buckshot.js`: estado público `P` e `G.shells` só no anfitrião; Lupa cifrada (`tstate k:'pk'`).
- `dama.js`: regras puras (`T3.damaVeu={moves,init,apply,search}`); jogadas validadas pelo anfitrião (`tmove k:'mv'`).
- `tank_boom.js`: passo variável no anfitrião; entrada do convidado `in {k:'d'}`; 5 poderes.
- `battletabs.js`: frotas só no anfitrião; o convidado recebe a própria frota e as marcas públicas.
- `card_jitsu.js`: mãos privadas; XP do Dojo na chave `tulpa_dojo_<uid>`; faixas em `BELT`.
O anfitrião reenvia o estado a cada 2 s (`bcast`) para quem entra depois. Testes: `tests/onda13.py`.

## Arcade: lote 10, Taverna do Perseus e Labirinto do Véu (`js/60t-arcade-lote10.js`)

IIFE; publica só `T3.lote10={pm,dn,ach}`. Os dois jogos têm simulação pura em passo fixo de 1/120 s, sem tela e sem rede.

**Labirinto do Véu (`T3.lote10.pm`).** Grade 19×21; cada labirinto é escrito pela metade esquerda (10 colunas, com o centro) e espelhado. Túnel na linha 9. `MAZES` (4), `parse`, `validate(i)` (simetria, alcance, sem beco, um Selo por canto, túnel), `create`, `step(S,direção)`, `pack`/`unpack` (retrato do Modo Espectador) e `accept` (limites dos relatos do duelo). Espectros: Brasa (direto), Agouro (4 ladrilhos à frente), Delírio (alterna entre caçar e vagar) e Vigia (patrulha e ataca a menos de 6). Ondas de Dispersão e Perseguição pausam durante o Selo; o sorteio de cada labirinto depende só da semente e do número dele.
Rede do duelo: cada aparelho simula o próprio labirinto; `pms` (relato, ~200 ms), `pmf` (final, reenviado até aparecer confirmado no placar) e `pmt` (placar do anfitrião, com `t0` e semente). O anfitrião recusa pontos que descem ou sobem depressa demais, marca como fora quem some por 12 s, encerra até 7 s depois do tempo e é o único que chama `C.finish`. Espectador: adaptador `pacman` no `js/60zi`.

**Taverna do Perseus (`T3.lote10.dn`).** Cena 480×640 (balcão, 6 mesas, porta). `create`, `step`, `cmd(S,garçom,{op:'seat'|'go'|'cancel'|'clear'})`, `buy`, `start`, `leave`; `qpos`/`spos`/`tpos` dão os pontos de clique. Estados da mesa: `free`, `seating`, `read`, `order`, `wait`, `eat`, `dirty`. Metas por dificuldade em `PER` (óbolos por freguês), estrelas em `STAR`. Campanha solo guarda caixa e melhorias em `prog38().dn`; no Mutirão e no Infinito o caixa é da partida.
Rede do Mutirão: anfitrião autoritativo; convidados mandam `dnc` numerado (reenviado até o `ak` confirmar, aceito só em ordem) e recebem `dns` (retrato ~10 por segundo). `dns` e `pmt` também montam a partida de quem perdeu o `start`.

**HTML fora do palco:** `.mg-ui.l10-queue` (fila) e `.mg-ui.l10-shop` (loja). **Testes.** `tests/onda11.py`. Ganchos: `window.__pmFeed(passo, instância)` e `window.__dnFeed`, chamados antes de cada passo.

## Carga por jogo e Vila do Perseus (03/12/2026)

**`js/60d`.** `QUEUE` (tudo do Arcade), `CORE` (recorte comum), `GAME` (jogo → módulos extras; jogo fora do mapa vem pronto no núcleo) e `VILA`. Uma fila única mantém a ordem; arquivo baixado não baixa de novo. `T3.arcLoader.ensureCore()`, `ensureGame(id)`, `ready(id)`; `T3.ensureArcadeLoaded()` continua baixando tudo. Depois do núcleo, `mgCreate`, `mgDiffPick`, `mgJoinRoom` e `mgStartLocal` esperam o módulo (com ele presente, seguem síncronos). `T3.carga` é a tela de carregamento. `dispose()` roda antes de toda partida e ao sair: `end()` do jogo, cancela o laço, zera o canvas e solta `MG.cv/x/C`.

**`js/60zo-arcade-meta.js` é gerado** (`python tests/gerar_arcade_meta.py`; `--conferir` só compara): nome, descrição, modos e conquistas dos jogos fora do núcleo.

**Vila.** `js/60zp` (`T3.vilaKit`): sprites de `assets/perseus-{frente,costas,lado}.webp` (direita = lado espelhado; reserva desenhada em canvas), pelagem recolorida a partir do sprite antigo, chapéu/acessório extraídos por diferença do `petImg20`, A* em grade de 32 px e presença. `js/60zq` (`T3.vila`): cenas `vila`, `salao`, `cassino`, `dojo` (fundo e objetos pintados uma vez em canvases próprios), HUD, janelas, lojas, mapa/teleporte e Card-Jitsu. O laço para por completo enquanto o `#mgRoot` está aberto (observador na classe) e o canal é desligado; `close()` aborta os ouvintes e zera os canvases. CSS em `css/43-vila.css` (z-index: Vila 140, Arcade 150, convite 160, carga 175).

**Cena da praça (`js/60zzp-vila-cena.js`, `T3.vilaCena`, primeiro na lista `VILA` depois do estúdio).** Imagens de `assets/vila` (geradas por `tools/vila/arte.py`; sons por `tools/vila/audio.py`), `meta.json` com o retângulo de cada objeto em pixels do mundo, céu (`localStorage tulpa_vila_ceu`; no automático sai do id da campanha e do horário), pombos, patos, sapo, peixes, folhas, ambiente e passos. Só visual e local: nada entra na presença. Sem as imagens, o `60zq` desenha a praça antiga.

**Interiores (`js/60zzp-vila-interiores.js`, `T3.vilaInt`, depois da cena).** Arte de `tools/vila/interior.py` no mesmo pacote: piso, parede, gabinetes, móveis e a folha `telas.webp` (dois quadros por jogo, na ordem de `IDS`). Sem ela o `60zq` desenha o interior simples.

**Canal `tulpa-vila-<campanha>`** (broadcast, evento `v`): `{t:'hi'|'p'|'bye',u,n,s,x,y,d,mv,eq,say,sid}`; envio no máximo a cada 150 ms (2,5 s parado), some após 9 s sem notícia, valores limitados na chegada, sem nada gravado no banco.

**Testes.** `tests/onda12.py` (cada um dos 38 jogos isolado em página nova, convite sem Arcade carregado, Vila em 1440 e 390 px, estéticas e outras telas).

## Checklist de validação (usado nas Ondas 1–5)

- Rodar a Mesa, a ficha, o Manual, as Alterações e o Arcade em desktop (1440×900) e celular (390×844), com várias estéticas (`prefs.theme='ae:<id>'`), e confirmar: sem rolagem horizontal, sem erro no console, contraste ≥ 4,5:1 no texto da navegação e do cabeçalho, foco de teclado visível.
- Na última auditoria passaram as 36 estéticas da galeria (desktop e celular).
- Ao criar um estilo novo, use só variáveis do tema (`--panel --line --text --accent --ae-brad --f-ui --f-display`). Nunca fixe cor.

## Guia rápido: qual arquivo abrir

| Quero mexer em… | Arquivo(s) |
|---|---|
| Login, cliente Supabase, chaves | `js/05-supabase-auth.js` |
| Campanhas, personagens, sincronização das fichas | `js/06-supabase-campanhas-fichas.js`, `js/02-portal-campanhas.js` |
| Dados do sistema (armas, itens, vocações, trilhas, rituais) | `js/01-dados-base.js`, `js/09-catalogos-manual.js` |
| Regras puras (rolagem, dano, defesa, descanso) | `js/10-motor-regras.js`, `js/17-regras-etapa4.js` |
| Números, atributos, perícias e vertentes (dados) | `js/09b-catalogo-vertentes.js` (edição do Mestre em `js/40`) |
| Ficha: abas, inventário, estados, lucidez | `js/11-ficha-nucleo.js`, `js/12-ficha-abas.js` |
| Habilidades, rituais, efeitos e combate da ficha | `js/13-combate-habilidades.js` |
| Perseus (conhecimento, motor, IA, animações, quarto) | `js/14`, `js/16`, `js/18`, `js/37`, `js/33` |
| Quarto, álbum, visitas/trocas, login/missões/conquistas do Perseus | `js/60zk`, `js/60zl`, `js/60zm`, `js/60zn`, `css/38` |
| Visão de Mesa, presença, música, documentos | `js/20-visao-mesa.js`, `js/19-som-foto-narrador.js` |
| Quem está falando, Rolagens e Recursos no mapa | `js/60ze`, `js/60zf`, `css/35` |
| NPC rápido e criaturas como token | `js/60w`, `js/60zg` |
| Mapa tático (base, motor, HUD/seleção, combate no mapa) | `js/21`, `js/23`, `js/32`, `js/27`, `js/35`, `css/36` |
| Chamada de voz e chat | `js/22-call-voz-chat.js` |
| Credenciais TURN da call | `supabase/functions/turn-credentials/index.ts` (chaves nos Secrets) e `iceEnsure8`/`iceConf8` no `js/22`; teste `tests/onda23_turn.py` |
| Manual Vivo e tabelas editáveis | `js/42`, `js/43`, `js/44` (+ símbolos `js/46`, ciclo `js/48`, sub-elementos `js/49`) |
| Alterações do Sistema (central do Mestre) | `js/40-alteracoes-sistema.js` |
| Óbolos | `js/41-obolos.js` |
| Estéticas / temas | `js/38-esteticas.js` + `css/08-esteticas.css` |
| Arcade (hub, jogos, Arcade 2.0) | `js/28` (tag no `index.html`); `js/29`–`js/31`, `js/34`, `js/50`–`js/60f` (via `60d`) |
| Mini-games de intervalo, Levantar a Mão | `js/25`, `js/26` (aviso do Mestre: `js/60zd`) |
| Música da mesa, áudio entre abas | `js/20`, `js/60zc`, `js/60zb`, `js/60x` (ambientes) |
| Trilha, bots, espectador, inclinação e botões do Arcade | `js/60zh`, `js/60zi`, `js/60zj`, `js/60f` (`dressPad`), `css/37`, `css/13` |
| Blackjack Ritual e Stop! do Véu | `js/60q-arcade-lote7.js`, `css/39` |
| Código do Véu e Esboço Oculto | `js/60r-arcade-lote8.js`, `css/40` |
| Chama & Abismo e Sorvete Quebrado | `js/60s-arcade-lote9.js`, `css/41` (testes: `tests/onda10.py`, `tests/onda10_robos.js`) |
| Taverna do Perseus e Labirinto do Véu | `js/60t-arcade-lote10.js`, `css/42` (testes: `tests/onda11.py`) |
| Termo do Véu, Serpente Astral, Essência.io, Roleta do Cartucho, Dama do Véu, Tank! Tank! Boom! Boom!, Frota Tática e Card-Jitsu do Dojo | `js/games/<id>.js` (um por jogo; testes: `tests/onda13.py`) |

**Nunca precisa sincronizar (assets gigantes em base64):** `js/15`, `js/36`, `js/45`, `js/47` (~770 KB somados) — a menos que seja para trocar a imagem/arte.

## O que muda na prática em relação ao arquivo único

- Nomes que eram privados do closure agora existem em `window` (`function`/`var`) ou no escopo global léxico (`const`/`let`/`class`). Por análise de escopo (parser + eslint-scope) foi conferido que **nenhum** desses nomes colide com os scripts anteriores nem com as propriedades padrão do `window` (checado contra o `window` do jsdom).
- Um erro de sintaxe/execução em um arquivo de `js/09`–`js/61` agora derruba **só aquele arquivo** (antes derrubava o closure inteiro); os seguintes continuam rodando e podem acusar `ReferenceError`. Se o console mostrar `X is not defined`, procure o arquivo que declara `X` e veja se ele falhou antes.
- Verificações aplicadas na geração: (1) a junção dos arquivos reproduz byte a byte cada bloco do original (23.454 linhas, nenhuma perdida ou repetida); (2) cada arquivo parseia sozinho e o conjunto parseia na ordem de carga; (3) o app carrega no jsdom, com e sem sessão simulada e com latência aleatória (0–500 ms) entre arquivos, com o mesmo DOM, as mesmas 288 chaves de `T3` e sem erros.
- **Não coberto pelos testes automáticos:** fluxos pós-login reais (Supabase de verdade, mesa, mapa, call de voz, Arcade), que dependem de rede e do navegador.

## Teste manual sugerido após publicar

Abra o site com o console aberto (F12) e confira que **não aparece** nenhum `ReferenceError` / `is not defined` / `Identifier … already declared`. Depois: entrar, abrir uma campanha, abrir uma ficha (trocar de aba), rolar um dado, abrir a Visão de Mesa e o mapa, abrir o Manual, abrir o Arcade e a Galeria de Estéticas.

**Rodada 2 (08/12/2026, `?v=2026120801`).** (1) *Música da Vila:* o `T3.ost` (`js/60zh`) ganhou os temas `vila`, `salao`, `cassino`, `dojo`, escolhidos por `#vilaRoot[data-scene]` (`wanted()`); mesmo motor, mesmo `A5.out`, aba muda e `musicHold6`; a troca de cena usa o fade de `stopTrack` e um barramento novo (sem sobreposição); fechar a Vila encerra trilha e temporizador. Botão `#vlOst` abre o popup de volume/mudo. A Vila baixa só o núcleo do Arcade (nenhum jogo). Detalhes vivos no `js/60zq`: fumaça da Padaria, vapor do Spa e pedido na Fonte (`ambient()`, `wish()`). (2) *Bancadas* (`js/60zt-bancadas.js`, `css/46`, `T3.bancadasX`): visão "Bancadas" da aba Bancada com Mestre (`gm`), Compartilhada (`shared`), Pessoal (`p-<uid>`) e Personalizadas; nós `img`/`mdoc`/`tok` no motor do Quadro; documento só entra quando **todos** os participantes (exceto o Mestre) têm acesso (`docMissing`), conferido na interface, na inserção, no `vet()` do aparelho do Mestre e na renderização; tokens só aparecem se liberados (`bchtok:*`, retratos em `bchimg:*`). Jogador pede por `bchreq` em `campaign_rolls`. Sem SQL novo (usa `campaign_store`/`campaign_blobs` com `audience`). (3) *Persistência:* Exportar/Importar saiu da barra superior e foi para ⚙ Aparência › Backup (`tulpaExportSheet`/`tulpaImportSheet`, importar pede confirmação); a pílula duplicada de nuvem foi removida; `#saveStatus` (aria-live) e o indicador do `js/60l` ficam.

**Arcade só pela Vila (04/12/2026).** Não há mais item Arcade no `60b` nem `T3.arcGo`; os antigos botões chamam `T3.vilaOpen()`. Em 09/12/2026 a vitrine de jogos foi removida (e o `js/60e` junto): o objeto `balcao` do Salão (`openHall`, `js/60zq`) mostra salas abertas e placar, a máquina (`gamePanel`) oferece os modos e a dificuldade, e `mgHub()` (`js/25`) fecha o Arcade e volta à Vila. `supabase/ENVIAR-AO-SUPABASE.sql` reúne as quatro migrações.

**Perseus vestido na Vila (04/12/2026, `?v=2026120402`).** `kit20(b,{art,ox,oy,aw,ah,sz,P,view,eyes,paws,…})` (`js/33`) é o contexto de toda pintura de `SKX20` (`fur`, `wear`, `glow`, `alpha`), `HTX20` e `ACX20`; as peças originais também moram nessas tabelas e `ink20(img,light)` extrai o traço de qualquer arte. No `js/60zk`, `skin()` guarda `base` (detalhes de frente) e `top` (chapéu da própria pelagem). `js/60zs` (`T3.vilaWear.compose(pose,eq,img,altura)` → `{c,w,h,cx,foot}`) mapeia o espaço do rosto para frente, costas e lado e tem as tabelas `SKIN`, `HAT`, `ACC` e `TOP` por direção; o `js/60zp` só guarda o cache e desenha. A presença envia `eq:{sk,ht,ac}`. `js/60zr` (sempre carregado, depois do `60zn`) filtra as abas da janela do Perseus por lugar (`PLACES`) e faz o voltar cair na Vila. No `js/60zq`: `needs()`/`lowNeeds()` (HUD e mapa), `wardrobe()` (Boutique e Casa) e `SERVES` (textos do mapa).


## Vila: mesas PvP, tutoriais e Guarda-Memória
- `js/60zx-casa-pvp.js` (núcleo do Arcade): `T3.casaPvp` (games, tables, create, join, settled, interrupt, leaving, snapshot).
- `js/60zy-tutoriais.js` (núcleo): `T3.tuto` (open, close, seen, mark).
- `js/60zz-guarda-memoria.js` (com a Vila): `T3.gm` (save, get, clear, offer, discard, restore).
- `css/47-casa-pvp.css`. Teste: `tests/onda17.py`.

- `js/60zza-nuvem-pessoal.js` (antes do 61): nuvem pessoal. Guarda na nuvem o que era só do aparelho: Perseus do Mestre (`pet`), progresso do Arcade (`arc2`, `tulpa_arc2_<uid>`) e Dojo (`dojo`). Mestre: `campaign_store` chave `pessoal:<uid>`, kind `pessoal`, `audience=[uid]`; jogador: `d.pessoal` na ficha (o Perseus do jogador segue em `d.perseus`). Três vias com a última versão sincronizada (`tulpa_np_last_*`); só aparelho mudou sobe, só nuvem mudou desce, os dois mudaram mescla; Perseus vale o maior `rev`. `T3.nuvemPessoal.sync()`. Sem SQL.

- `js/60zzb-mesa-feedback.js` + `css/48-mesa-feedback.css` (antes do 61): Mesa viva. Observador de Vital, Essência e Lucidez dos tokens (400 ms, só com o mapa visível, mesma privacidade das barras) que solta números sobre eles, pulso de Colapso, `T3.mesaViva.aura(cid,elemento)` (rituais e talentos, replicado por `cbfx`), faixa da vez e o painel **Ações rápidas** do Mestre (`R` ou botão ✦ do mapa; `Shift+N` passa o turno). Reusa `applyFxLocal`, `cbStart22`/`cbAdd22` e `tulpaAdvanceTurn`; a iniciativa pedida pelo painel apaga `aiCb`, para a IA não encerrar a luta. Teste: `tests/onda18_polimento.py`.
- `js/60zzc-dialogos.js` + `css/49`: `T3.dlg.confirm/prompt/alert` (promessas), no lugar dos diálogos nativos. Camada própria, por cima de `openModal` e da tela cheia; código novo que pergunte algo usa estes, nunca `confirm()`.
- `js/60zzd-paleta.js` + `css/50`: busca rápida (`Ctrl+K`/`⌘K` e "Busca rápida" no menu, `over:1` no `ITEMS` do `60b` para não fechar o Manual). `T3.paleta`. A lista respeita o papel (jogador: só a própria ficha, tokens visíveis, nada do Mestre).
- `js/60zze-efeitos.js` + `css/51`: efeitos curtos sem cliques: `T3.fxTela.despertar(elemento)`, `.historico(±1)`, `.obolos(valor)`.

## Expediente (Fase 2 de evolução)
Todos carregam antes do `js/61-init.js`, em IIFE, e só publicam sob `T3`. Teste: `tests/onda19_expediente.py`.
- `js/60zzf-direcao-cena.js` + `css/52`: `T3.direcao`. `M6.state.clima` (só o Mestre grava); cartões (`cast6 {t:'cartao'}`) e mesa de som (`{t:'sfx'}`) são efêmeros; a música abaixa por `MU6.soft`.
- `js/60zzg-mapa-tatico2.js` + `css/53`: `T3.mapa2`. Névoa por retângulo, luz presa ao token (`t.lr`, metros), moldes, pings e coleta rápida. Moldes e pings não são gravados.
- `js/60zzh-escudo-mestre.js` + `css/54`: `T3.escudo` e `T3.sessao`. Chaves `encontros` e `diario` em `campaign_store` com `audience=[Mestre]` e espelho em `localStorage tulpa_<chave>_<campanha>_<uid>`.
- `js/60zzi-ficha-viva.js` + `css/55`: `T3.conj`, `T3.favoritos`, `T3.dossie`. `data.macros`, `data.favRituals`, `it.mag={cap,cur}` (visual).
- `js/60zzj-leitura-imersiva.js` + `css/56`: `T3.leitura.open({id,title,code,html,img})`; post-it em `localStorage tulpa_postit_<campanha>_<uid>_<escopo:id>`.
- `js/60zzk-vila-vitrine.js` + `css/57`: `T3.vitrine` (estante, missões da Casa/quarto/álbum, falas). Visuais salvos em `x30().looks` (`js/60zq`).
- `js/60zzl-fila-nuvem.js` + `css/58`: `T3.fila`. Fila em `localStorage tulpa_fila_<uid>`, cópia recusada em `tulpa_fila_bkp_<uid>_<ficha>`; ganchos no `js/06`. O estado da mesa que falha é regravado pelo `retryState6` (`js/20`).

## Extraordinário (Fase 3 de evolução)
Camadas em IIFE. Teste: `tests/onda20_extraordinario.py`. Sem SQL.
- `js/games/sinal.js`, `arena.js`, `vinteum.js`, `ritmo.js` (sob demanda, na `QUEUE` e no `GAME` do `60d`): Sinal de Interferência, Arena Elemental, 21 da Interferência e Ritmo da Ressonância. Todos têm `getState`/`restoreState`; o 21 tem mesa PvP. O Ritmo toca a própria música (`OWN` no `60zh`) e publica `T3.ritmoChart`.
- `js/60zzm-medalhas.js` + `css/59`: `T3.medalhas`. Medalhas, Desafio do Dia e visuais de efeito (nuvem pessoal, id `med`).
- `js/60zzn-mecanicas.js` + `css/60` (antes do 61): `T3.relogios` (visíveis em `state.relogios`; ocultos em `campaign_store` `relogios`, `audience=[Mestre]`), `T3.fita` (chave `fitas`; toca por `cast6 {t:'fita'}`), `T3.lacos` (`data.vinculos/cicatrizes/objetivos`, desfeitos pelo histórico do `60zv`), `T3.preparo` (`it.prep`, `data.prepLog`), `T3.drama` (envolve `window.tulpaRollFx`).
- `js/60zzo-mapa-tatico3.js` + `css/61` (antes do 61): `T3.mapa3`. Botão 🎞 na `#mapTools`. Zonas (`gatilhos`) e cenas (`cenas`) só do Mestre; auras em `token.au`; tom de cor em `state.tint`; câmera por `cast6 {t:'cam'}`; rastro do turno é local.
- `js/60zzp-vila3.js` + `css/62` (com a Vila): `T3.vila3`, ligado ao `60zq` por `frame`, `sprites`, `after`, `presence` e `close`. Dados em `PET.v3` (`pets`, `pet`, `st`, `ev`); hora em `localStorage tulpa_vila_hora`. A presença leva só os ids `pt` e `tt`.
- `js/60zzq-qualidade.js` + `css/63` (antes do 61): `T3.qualidade`; `body[data-q]`, `window.tulpaQ` e `window.tulpaQF` (fator de partículas).

## Repaginação (Fase 4 de evolução)

Todos são camadas IIFE antes do `js/61-init.js`; nada pede SQL.

- `js/60zzr` + `css/64-65`: tokens de desenho, dock das ferramentas do mapa por categoria (`CATS`: botão novo no `#mapTools` entra numa categoria), Barra do Grupo (`#partyBar`, ações por `T3.party.add`) e densidade.
- `js/60zzt` + `css/66`: quatro espaços de trabalho (`T3.trabalho.add`) e modo Zen; `js/60zzu`: mini-ficha sobre o mapa (`T3.gaveta.add`).
- `js/60zzv` + `css/67`: mesa ao vivo do Mestre (rolagem em grupo, barra de chefe, cronômetro, enquete).
- `js/60zzw` + `css/68`: Prontuário (`state.caso`, `state.registro`, `state.elems`; registro completo do Mestre em `campaign_store` `registro` com `audience=[Mestre]`) e Ajudar Aliado.
- `js/60zzx`: trocas entre jogadores (linhas `trade`; custódia do item em `d.trocas`, de Óbolos em `PET.esc2`; recibos impedem aplicar duas vezes).
- `js/games/frequencia.js` e `js/games/torneio.js`: Código da Frequência e Torneio Relâmpago (o anfitrião decide; na Casa o torneio exige 4 pessoas).
- `js/60zzy` + `css/69`: letra grande e alto contraste (`html[data-fonte]`, `html[data-contraste]`; `T3.acesso`), tour (`T3.tour`) e barra inferior do celular (até 768 px o Manual fica em "Mais").
- Teste: `tests/onda21_repaginacao.py`.

## Reconstrução do layout (12/2026)

Relatório em `RELATORIO-RECONSTRUCAO-LAYOUT.md`. Estrutura no CSS de base (`css/10`, `css/31`, `css/35`, `css/65`, `css/66`); o antigo `css/44-mesa-limpa.css` foi removido.

- **Camadas:** `--z-canvas 1 · --z-stage-hud 20 · --z-drawer 40 · --z-popover 60 · --z-modal 80 · --z-toast 100` (`:root`, `css/10`).
- **Mesa:** `#mesaCenter` é uma grade `[palco | inspetor]`; linhas: ordem de combate, mapa, Grupo, HUD de combate.
- **Grupo (`js/60zzs`):** `#partyBar` com `.pb-head` (recolher, `[data-slot=tools]`) e `.pb-row` (`[data-slot=speaker]`, `#pbList`). API `T3.party.{paint,center,close,add,slot,has}`.
- **Contraste:** `aeTokens25` (`js/38`) calcula as cores de texto de cada estética.
- Teste: `tests/onda22_redesign.py`.

## Vigília das Formas

| Arquivo | Papel |
|---|---|
| `js/games/estudio.js` | `T3.estudio`: pacote de arte e som de um jogo (imagens, sombra, JSON, rádio), compartilhado |
| `js/games/vigilia-sim.js` | simulação pura (`T3.vigilia`): `cria(noite,semente,custom)`, `passo(s,dt)`, comandos (`porta`, `luz`, `mascara`, `monitor`, `camera`, `darCorda`), `naCamera`, `naSala`, `robo` |
| `js/games/vigilia.js` | `defineArcadeGame('vigilia')`: sala, câmeras, ligações, som, Noite Personalizada e conquistas |
| `assets/vigilia/` | imagens `.webp`, `meta.json` (cantos das aberturas, âncoras e olhos) e `som/` (`.webm` e `.m4a`) |
| `tools/estudio/`, `tools/vigilia/` | ferramentas comuns (`traco.py`, `som.py`, `folha.py`, `versao.py`) e geradores do jogo; rodam à mão, o site não depende de Python. Ver `docs/reforma/` |

## Reforma geral, itens 60 a 62 (01/2027)

- `js/60zzz-portal-vivo.js` + `css/76`: capa animada (arte de `tools/site/arte.py` em `assets/site/`), selo por campanha e passagem.
- `js/60zzz-dados3d.js` + `css/77`: envolve `tulpaRollFx` e desenha sólidos 3D que param no valor já sorteado.
- `js/60zzz-papel.js` + `css/78`: borda de dano na ficha e abertura do dossiê na Bancada.
- `js/60zzz-paredes-auto.js` + `css/79`: detecção de paredes e portas pela imagem, sala automática e revisão pela IA (`supabase/functions/perseus-paredes`); envolve `editRow10`, `tacTool10`, `editDown10`, `paintEditor10` e `editHint10`.
