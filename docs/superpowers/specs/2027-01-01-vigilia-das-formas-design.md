# Vigília das Formas — desenho e plano

Aprovado pelo Mestre em 01/01/2027: jogo no Tulpa Arcade, mesclando Five Nights at Freddy's 1 (portas e energia)
e 2 (máscara, lanterna, dutos e caixa de música). Personagens, cenários, sons e música originais.

## Por quê
Um jogo de sobrevivência de qualidade dentro do site, no tema da campanha (formas-pensamento).

## Abordagens consideradas
1. **Canvas com arte pré-renderizada por um traçador de raios próprio em Python (escolhida).** Salas e bonecos em 3D
   com luz e sombra, como o gênero pede; roda em qualquer celular; sem biblioteca nova. Custo: renderizar antes.
2. Canvas desenhado em tempo real: mais leve, porém com cara de desenho.
3. Projeto em Godot: 3D de verdade, mas fora do site e sem integração com a Vila.

## Jogo
- Você é o vigia do Ateliê Boa Forma. Meia-noite às 6h, 60 s por hora.
- **Sala:** duas portas (esquerda e direita, cada uma com luz), corredor à frente (lanterna), duto no teto (luz).
- **Energia (100):** gasta o básico, mais cada porta fechada, luz, lanterna e monitor. Zerou: tudo apaga, a Vigília
  ainda pode chegar às 6h por sorte.
- **Monitor:** 10 câmeras com estática. A 8 tem a manivela da caixa de música.
- **Máscara:** engana só quem é enganável.

## As dez formas (cada uma com uma defesa)
| id | Nome | Chega por | Defesa |
|---|---|---|---|
| corda | Maestro Corda | caixa de música parada | dar corda na câmera 8 |
| bento | Urso Bento | porta esquerda | fechar a porta |
| lila | Coelha Lila | porta direita | fechar a porta |
| faisca | Raposa Faísca | cortina (câm. 7) e corre | lanterna em pulsos no corredor ou fechar a porta esquerda a tempo |
| estanho | Soldado Estanho | corredor, entra na sala | máscara |
| nina | Boneca Nina | duto | máscara |
| riso | Bobo Riso | duto | ver no duto e ofuscar com a luz do duto; se entra, apaga lanterna e luzes por um tempo |
| vitrine | Manequim | porta direita ou esquerda | só anda sem ser vigiado: olhar a câmera o congela; fechar a porta |
| eco | O Eco | aparece na sala depois de uma câmera | máscara ou subir o monitor logo |
| forma | A Forma | copia outra (noites 6 e personalizada) | a defesa de quem ela imita, reconhecível pelos olhos brancos |

## Progressão
6 noites destravadas em ordem, ligação do antigo vigia a cada noite (voz pt-BR com filtro de telefone e legenda),
Noite Personalizada (nível 0–20 por forma) depois da 5ª. Progresso em `localStorage tulpa_vig_<uid>`.
16 conquistas (4 secretas).

## Arquivos
- `tools/vigilia/render.py` e `tools/vigilia/audio.py`: geram `assets/vigilia/`.
- `js/games/vigilia-sim.js` (simulação pura, `T3.vigilia`), `js/games/vigilia-som.js`, `js/games/vigilia.js`
  (desenho, controles, registro).
- Registro: `js/28`, `js/60d`, `js/60zh`, `js/60zn`, `js/60zq`, `js/24b`.
- `tests/onda27_vigilia.py`: robô vence as noites pela simulação; telas em 1440 e 390.

## Fora do escopo
Multijogador, aposta em Óbolos.

## Etapas
1. Áudio. 2. Arte. 3. Simulação. 4. Desenho e controles. 5. Registro. 6. Testes. 7. Documentar e publicar.
