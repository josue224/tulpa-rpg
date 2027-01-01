/* ===================================================================
   TULPA · Onda 6 — 🎼 TRILHA SONORA DO ARCADE (OST procedural, WebAudio)
   ------------------------------------------------------------------
   - Um tema próprio por jogo (andamento, tonalidade, instrumentos e
     melodia descritos em dados, em THEMES) e um tema da vitrine.
   - Agendamento por AudioContext.currentTime: cada passo toca em
     início + passo × duração. O temporizador só acorda o agendador; o
     ritmo nunca depende dele.
   - Tudo sai por A5.out (aba muda continua muda), nunca por um
     AudioContext próprio. Volume = volume da trilha deste aparelho ×
     volume de música (musicVol6, com o mudo) × volume geral de sons.
   - Enquanto o Arcade está aberto, a música DA MESA fica em silêncio só
     neste aparelho (musicHold6, js/20). Nada é gravado na mesa e a call
     não é tocada.
   - O Ritual Rhythm e a Fuga tocam a própria música com estes mesmos
     instrumentos (T3.ost.stage()), no relógio das notas.
   - Três fontes (O.track.fonte): 'vivo' (este agendador), 'laco' (trecho
     gravado de assets/som, por clima do jogo ou cena da Vila) e 'pre' (o
     tema do próprio jogo renderizado uma vez, com estéreo e sala). Começa
     sempre ao vivo e troca quando a outra fica pronta.
   Publica T3.ost. Carregado pela fila do Arcade (js/60d).
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcOst60zh)return;
  window.__arcOst60zh=true;

  const MODES={ion:[0,2,4,5,7,9,11],dor:[0,2,3,5,7,9,10],phr:[0,1,3,5,7,8,10],lyd:[0,2,4,6,7,9,11],mix:[0,2,4,5,7,9,10],aeo:[0,2,3,5,7,8,10],loc:[0,1,3,5,6,8,10],harm:[0,2,3,5,7,8,11],phrd:[0,1,4,5,7,8,10]};

  /* ---------- temas ----------
     bpm, raiz (MIDI) e modo; prog: graus da escala, um por compasso (4);
     bat: bateria em 16 passos (k bumbo, s caixa, h chimbal, o aberto,
       c palma, t tom, r aro, z chocalho); bat2 vale na parte B;
     baixo/acomp: [instrumento, padrão de 16] · no baixo 0=tônica 1=terça
       2=quinta 3=oitava 4=sétima; no acompanhamento x=acorde inteiro e
       0-3=notas do acorde; '.'=pausa, '-'=segura.
     sino: [instrumento] da melodia; a e b: 4 compassos de 8 colcheias,
       em graus da escala (0-9, a=10 …); cut: brilho da parte A. */
  const THEMES={
    hub:{n:'Salão das Fichas',bpm:92,raiz:60,modo:'lyd',prog:[0,1,5,4],swing:.12,cut:5200,
      bat:{k:'x.......x.x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['upright','0.....2.3.....2.'],acomp:['ep','x.....x...x.....'],sino:'bell',
      a:['4-2-4-6-','5-3-1---','2-4-5-4-','6---4---'],b:['9-7-9-b-','a-8-7---','6-5-6-7-','8---4---']},
    blackjack:{n:'Veludo e Óbolos',bpm:86,raiz:58,modo:'harm',prog:[0,3,4,3],swing:.28,cut:4000,
      bat:{k:'x.......x..x....',r:'....x.......x...',h:'x..xx..xx..xx..x'},baixo:['upright','0...2...3...4...'],acomp:['ep','..x.......x..x..'],sino:'brass',
      a:['2.4.5.4.','2---7-6-','5.4.2.0.','2---4---'],b:['7.9.8.7.','5---9-7-','a.9.7.5.','4-------']},
    stop:{n:'Pena Apressada',bpm:126,raiz:50,modo:'dor',prog:[0,3,4,6],cut:5600,
      bat:{k:'x.......x.......',r:'x...x...x...x...',h:'..x...x...x...x.',z:'x.x.x.x.x.x.x.x.'},baixo:['bass','0...0...2...3...'],acomp:['harp','0.2.1.3.0.2.1.3.'],sino:'flute',
      a:['0.2.4.2.','3.5.7.5.','4.6.8.6.','6-4-2-0-'],b:['7.9.b.9.','a.8.6.8.','9.7.5.7.','8---4-0-']},
    codenames:{n:'Arquivo Cifrado',bpm:90,raiz:49,modo:'harm',prog:[0,5,3,4],swing:.18,cut:3400,
      bat:{k:'x.........x.....',r:'....x.......x..x',z:'..x...x...x...x.'},baixo:['upright','0...0.2.....3...'],acomp:['pluck','0..1..2...1.....'],sino:'fm',
      a:['4...3.4.','5.4.3...','1...0.1.','2.......'],b:['7.6.4...','8...7.6.','9.8.7.5.','4---3---']},
    gartic:{n:'Giz de Cera',bpm:122,raiz:61,modo:'mix',prog:[0,3,4,3],swing:.2,cut:6200,
      bat:{k:'x.....x.x.....x.',c:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['bass','0.0...2.3...2...'],acomp:['piano','x..x..x.....x...'],sino:'marimba',
      a:['2.4.5.4.','7-5-4---','3.5.6.5.','4-2-0---'],b:['9.7.5.7.','a.8.6.8.','b-9-7-5-','7---2---']},
    elemental_duo:{n:'Templo Gêmeo',bpm:104,raiz:56,modo:'phrd',prog:[0,1,3,4],swing:.14,cut:4600,
      bat:{k:'x.....x...x.....',s:'....x.......x...',t:'..........x.x...',h:'x.x.x.x.x.x.x.x.'},baixo:['bass','0...0.2...3...2.'],acomp:['marimba','0.1.2.1.0.2.3.2.'],sino:'flute',
      a:['0.1.2.4.','3-2-0---','4.5.4.2.','1---0---'],b:['7.8.7.4.','9-8-7---','6.4.5.7.','4---2---']},
    ice_breaker:{n:'Cristal de Verão',bpm:116,raiz:63,modo:'lyd',prog:[0,1,4,3],swing:.22,cut:7200,
      bat:{k:'x.......x.x.....',c:'....x.......x...',z:'x.x.x.x.x.x.x.x.'},baixo:['upright','0.2.....3.2.....'],acomp:['harp','0.2.1.3.2.1.0.1.'],sino:'bell',
      a:['4.7.9.7.','b-9-7---','8.6.8.a.','7-------'],b:['b.9.7.4.','a.8.6.3.','9.7.9.b.','7---4---']},
    diner:{n:'Salão dos Patins',bpm:128,raiz:58,modo:'ion',prog:[0,3,1,4],swing:.34,cut:6400,
      bat:{k:'x.......x.x.....',c:'....x.......x...',z:'x.x.x.x.x.x.x.x.'},baixo:['upright','0...4...2...4...'],acomp:['piano','..0...2...1...2.'],sino:'marimba',
      a:['4.5.7.5.','9-7-5---','3.4.6.4.','7-6-4---'],b:['7.9.a.9.','b-a-9---','8.7.6.8.','7---4-2-']},
    pacman:{n:'Voltas do Véu',bpm:136,raiz:54,modo:'dor',prog:[0,3,4,0],cut:5800,
      bat:{k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.'},baixo:['sawbass','0.0.3.0.4.0.3.0.'],acomp:['fm','0.1.2.1.0.1.2.3.'],sino:'square',
      a:['0.4.2.4.','5.3.1.3.','4.6.7.6.','4-2-0---'],b:['7.b.9.7.','a.8.6.8.','9.7.b.9.','7---0---']},
    termo:{n:'Dicionário do Véu',bpm:96,raiz:60,modo:'ion',prog:[0,4,5,3],swing:.1,cut:5200,
      bat:{k:'x.......x.......',h:'..x...x...x...x.'},baixo:['upright','0...4...5...3...'],acomp:['piano','0.2.4.2.0.2.4.2.'],sino:'bell',
      a:['4.5.7.5.','9-7-5---','4.5.7.9.','7-5-4---'],b:['9.7.9.b.','a-9-7---','7.9.7.5.','4---0---']},
    slither:{n:'Rastro Estelar',bpm:122,raiz:57,modo:'dor',prog:[0,5,3,4],cut:6800,
      bat:{k:'x...x...x...x...',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['sawbass','0.0.0.3.0.0.4.3.'],acomp:['pad','0...2...3...1...'],sino:'lead',
      a:['0.2.4.2.','5-4-2---','0.2.4.7.','5-4-2-0-'],b:['7.9.b.9.','a-9-7---','b.9.7.9.','7---4---']},
    agar:{n:'Células do Véu',bpm:112,raiz:59,modo:'lyd',prog:[0,1,4,3],swing:.16,cut:6200,
      bat:{k:'x..x..x...x.....',c:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['sub','0...0...1...4...'],acomp:['pluck','0.2.4.2.1.3.5.3.'],sino:'marimba',
      a:['4.6.7.6.','9-7-6---','4.6.9.7.','6-4-2---'],b:['9.b.9.7.','a-9-7---','b.9.7.6.','4---2---']},
    buckshot:{n:'Cano Frio',bpm:84,raiz:52,modo:'phr',prog:[0,1,0,6],cut:3800,
      bat:{k:'x.......x...x...',s:'........x.......'},baixo:['sub','0...0...1...0...'],acomp:['strings','0...2...1...0...'],sino:'ep',
      a:['0-------','2-1-0---','0-------','4-3-1---'],b:['4.3.1.0.','2---1---','4.3.1.0.','2---0---']},
    dama:{n:'Tabuleiro Sombrio',bpm:72,raiz:57,modo:'harm',prog:[0,3,4,0],cut:4400,
      bat:{h:'x...x...x...x...'},baixo:['upright','0.......3.......'],acomp:['harp','0.2.4.2.0.2.4.2.'],sino:'flute',
      a:['4-5-7-5-','4-2-0---','4-5-7-9-','7-5-4---'],b:['9-7-5-4-','2-4-5---','7-5-4-2-','0-------']},
    tank_boom:{n:'Blindados em Marcha',bpm:132,raiz:55,modo:'mix',prog:[0,3,4,0],cut:6000,
      bat:{k:'x...x...x...x...',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['dist','0.0.0.0.3.3.4.4.'],acomp:['brass','0...3...4...0...'],sino:'square',
      a:['0.2.4.2.','5-4-2---','0.2.4.5.','7-5-4---'],b:['7.7.9.7.','5-4-5---','7.9.b.9.','7---4---']},
    battletabs:{n:'Maré Tática',bpm:100,raiz:55,modo:'aeo',prog:[0,5,3,4],swing:.12,cut:5000,
      bat:{k:'x.......x...x...',c:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['bass','0...5...3...4...'],acomp:['organ','0...2...1...2...'],sino:'brass',
      a:['0.2.4.2.','0-2-4---','5.4.2.4.','2-0-----'],b:['7.9.7.4.','5-7-9---','9.7.5.7.','4---0---']},
    card_jitsu:{n:'Tambores do Dojo',bpm:118,raiz:56,modo:'phrd',prog:[0,1,4,0],cut:5200,
      bat:{k:'x..x..x.x..x..x.',s:'....x.......x...',t:'..........x.x...'},baixo:['upright','0..0..1.0..0..4.'],acomp:['marimba','0.2.0.2.1.3.1.3.'],sino:'flute',
      a:['4.5.4.2.','0-------','4.5.7.5.','4-2-0---'],b:['7.9.7.5.','4-5-7---','9.b.9.7.','7---4---']},
    sinal:{n:'Fita da Cabine',bpm:66,raiz:45,modo:'phr',prog:[0,1,0,5],cut:2600,vol:.6,
      bat:{k:'x...............',z:'....x.......x...'},baixo:['bass','0...............'],acomp:['organ','0.......3.......'],sino:'flute',
      a:['0-------','3-------','1-------','--------'],b:['7-------','--5-----','1-------','--------']},
    arena:{n:'Círculo dos Despertos',bpm:132,raiz:52,modo:'aeo',prog:[0,5,3,4],cut:6200,vol:.8,
      bat:{k:'x...x...x...x...',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['bass','0.0.0.0.3.3.4.4.'],acomp:['pluck','0.2.4.2.0.2.4.2.'],sino:'brass',
      a:['0.4.7.4.','9-7-4---','0.4.7.9.','b-9-7---'],b:['9.b.9.7.','4-7-9---','7.9.b.c.','b-7-4---']},
    vinteum:{n:'Mesa de Carteado',bpm:90,raiz:50,modo:'dor',prog:[0,3,4,0],swing:.2,cut:4600,vol:.8,
      bat:{k:'x.......x.......',c:'....x.......x...',z:'x..xx..xx..xx..x'},baixo:['upright','0...2...4...5...'],acomp:['organ','0...2...3...2...'],sino:'brass',
      a:['4.3.2.0.','2-------','4.5.7.5.','4-2-0---'],b:['7.5.4.2.','5-4-2---','0.2.4.7.','4---0---']},
    ritmo:{n:'Antessala da Ressonância',bpm:110,raiz:58,modo:'lyd',prog:[0,1,4,0],cut:6000,vol:.7,
      bat:{k:'x.......x.......',h:'..x...x...x...x.'},baixo:['upright','0...4...1...4...'],acomp:['marimba','0.2.4.2.1.3.5.3.'],sino:'marimba',
      a:['4.5.7.9.','7-------','4.7.9.b.','9-7-4---'],b:['b.9.7.5.','4-5-7---','9.7.5.4.','2---0---']},
    frequencia:{n:'Estática da Madrugada',bpm:76,raiz:48,modo:'dor',prog:[0,5,1,4],cut:3600,vol:.65,
      bat:{k:'x.......x.......',z:'..x...x...x...x.'},baixo:['bass','0...0...4...3...'],acomp:['pluck','0.3.2.3.4.3.2.3.'],sino:'marimba',
      a:['4---2---','7-------','5---4---','--------'],b:['9---7---','b-------','7---5---','4-------']},
    vigilia:{n:'Turno da Madrugada',bpm:66,raiz:45,modo:'aeo',prog:[0,5,3,4],cut:2800,vol:.55,
      bat:{z:'x.......x.......'},baixo:['bass','0.......4.......'],acomp:['harp','0...2...3...2...'],sino:'marimba',
      a:['4---2---','7-------','5---4---','--------'],b:['9---7---','b-------','7---5---','4-------']},
    torneio:{n:'Chave do Véu',bpm:124,raiz:55,modo:'aeo',prog:[0,3,5,4],cut:5600,vol:.7,
      bat:{k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.'},baixo:['bass','0...0...3...4...'],acomp:['pluck','0.2.4.2.0.2.4.2.'],sino:'brass',
      a:['0.4.7.4.','9-7-4---','0.4.7.9.','7---4---'],b:['9.b.9.7.','4-7-9---','7.9.b.9.','7-4-0---']},
    vila:{n:'Praça do Perseus',bpm:104,raiz:60,modo:'ion',prog:[0,4,5,3],swing:.18,cut:6200,vol:.9,
      bat:{k:'x.......x.......',c:'....x.......x...',z:'x.x.x.x.x.x.x.x.'},baixo:['upright','0...4...5...3...'],acomp:['pluck','0.2.1.2.0.2.1.2.'],sino:'marimba',
      a:['4.5.7.5.','9-7-5---','4.5.7.9.','7-5-4---'],b:['9.7.9.b.','a-9-7---','7.9.7.5.','4-2-0---']},
    salao:{n:'Fliperama do Véu',bpm:128,raiz:57,modo:'mix',prog:[0,3,4,3],swing:.06,cut:7000,vol:.85,
      bat:{k:'x...x...x...x...',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['sawbass','0.0.0.3.0.0.4.3.'],acomp:['chip','0.1.2.1.0.1.2.1.'],sino:'square',
      a:['0.2.4.5.','7-5-4---','5.7.9.7.','5-4-2---'],b:['7.9.b.9.','a-9-7---','9.b.9.7.','5---0---']},
    cassino:{n:'Lounge do Véu',bpm:88,raiz:55,modo:'dor',prog:[0,3,1,4],swing:.3,cut:4200,vol:.9,
      bat:{k:'x.......x..x....',r:'....x.......x...',h:'x..xx..xx..xx..x'},baixo:['upright','0...2...3...4...'],acomp:['ep','x.....x...x.....'],sino:'brass',
      a:['4.2.0.2.','3---5-4-','6.4.2.4.','5---4---'],b:['9.7.5.7.','8---a-9-','b.9.7.5.','7-------']},
    dojo:{n:'Jardim do Dojo',bpm:84,raiz:58,modo:'phrd',prog:[0,0,3,4],swing:.04,cut:4800,vol:.9,
      bat:{t:'x.......x...x...',r:'....x.......x...'},baixo:['upright','0.......4.......'],acomp:['harp','0.2.1.2.0.2.1.2.'],sino:'flute',
      a:['4---2-0-','1---0---','4---5-4-','2---0---'],b:['7---5-4-','5---4---','7---9-7-','5---4---']},
    rhythm:{n:'Chamado do Ritual',bpm:108,raiz:57,modo:'dor',prog:[0,3,0,6],cut:6000,
      bat:{k:'x..x....x.x.....',s:'....x.......x..x',h:'x.xxx.xxx.xxx.xx'},baixo:['sawbass','0..0..3.0..0.2..'],acomp:['organ','..x...x...x...x.'],sino:'square',
      a:['0.0.2.3.','4-3-2-0.','0.0.2.4.','6-4-3---'],b:['7-6-4-6-','7.7.9.7.','6-4-3-2-','3---0---']},
    fuga:{n:'Corredor do Véu',bpm:140,raiz:52,modo:'aeo',prog:[0,5,2,6],cut:7000,
      bat:{k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.'},bat2:{k:'x...x...x...x...',c:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['sawbass','.0.0.0.0.0.0.3.0'],acomp:['pluck','0.1.2.1.0.1.2.3.'],sino:'lead',
      a:['0-4-3-4-','5-4-2---','2-4-6-4-','6-5-4-3-'],b:['7.7.6.4.','9-7-5---','6.6.4.2.','8-6-4---']},
    julgamento:{n:'A Balança das Almas',bpm:96,raiz:50,modo:'harm',prog:[0,3,4,0],cut:3600,
      bat:{k:'x.........x.....',s:'........x.......',t:'..............xx'},bat2:{k:'x.....x...x.....',s:'........x.....x.',h:'x...x...x...x...'},baixo:['bass','0-------2---4---'],acomp:['organ','x-------x-------'],sino:'strings',
      a:['4---3-2-','3---1---','2-1-0-6-','7-------'],b:['7---8-9-','a---8---','b-9-8-6-','7---4---']},
    poco:{n:'Água Funda',bpm:84,raiz:53,modo:'lyd',prog:[0,4,1,0],cut:2800,
      bat:{r:'....x.......x..x',z:'..x...x...x...x.'},baixo:['sub','0-------3-------'],acomp:['pad','x---------------'],sino:'bell',
      a:['7..4..6.','8...6...','5..3..4.','2.......'],b:['9..b..9.','a...8...','7..6..3.','4.......']},
    trono:{n:'A Corte do Mestre',bpm:76,raiz:55,modo:'aeo',prog:[0,5,3,4],cut:3200,
      bat:{t:'x.....xxx.......',k:'x...............',r:'........x...x...'},bat2:{t:'x..x..x.x..xxxxx',k:'x.......x.......',s:'............x...'},baixo:['bass','0---0---2---4---'],acomp:['strings','x-------x-------'],sino:'brass',
      a:['0---2-4-','5---4-2-','3---5-7-','4-------'],b:['7-6-5-4-','5---7---','8-7-5-3-','4---1-0-']},
    uno:{n:'Mesa de Feltro',bpm:118,raiz:53,modo:'mix',prog:[0,3,0,4],swing:.3,cut:6500,
      bat:{k:'x.....x.x.......',s:'....x.......x...',h:'x.xxx.xxx.xxx.xx'},baixo:['upright','0...1...2...1...'],acomp:['piano','..x..x....x..x..'],sino:'pluck',
      a:['4.4.6.7.','6-4-2---','3.3.5.7.','8-6-4---'],b:['9.8.7.6.','7-5-3-5-','4.2.4.6.','4---1---']},
    clicker:{n:'Biblioteca à Luz de Velas',bpm:72,raiz:51,modo:'ion',prog:[0,5,3,4],cut:2600,
      bat:{r:'............x...'},baixo:['sub','0-------2-------'],acomp:['piano','0.1.2.3.2.1.2.1.'],sino:'flute',
      a:['9---7---','8-7-5---','a---9-7-','8-------'],b:['b---9-b-','c---a---','9-7-5-7-','4-------']},
    rinha:{n:'Arena das Tulpas',bpm:132,raiz:52,modo:'phrd',prog:[0,1,0,6],cut:7500,
      bat:{k:'x.x...x.x.x...x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},bat2:{k:'x.x..xx.x.x..xx.',s:'....x.......x.xx',o:'..x...x...x...x.'},baixo:['sawbass','00.00.0.00.01.0.'],acomp:['brass','x.....x.........'],sino:'lead',
      a:['0-1-2-1-','0...4-2-','4-5-4-2-','1-0-----'],b:['7.7.8.7.','9-8-7-5-','4.5.7.8.','7---4---']},
    corrida:{n:'Pé no Véu',bpm:150,raiz:57,modo:'mix',prog:[0,6,3,0],cut:8000,
      bat:{k:'x...x...x...x...',c:'....x.......x...',h:'xxxxxxxxxxxxxxxx'},baixo:['bass','0.3.0.3.0.3.0.2.'],acomp:['pluck','x..x..x...x..x..'],sino:'lead',
      a:['4-4-7-4-','6-6-8-6-','5-3-5-7-','4---2-3-'],b:['9-b-9-7-','8-a-8-6-','7-9-a-9-','7-------']},
    doom:{n:'Colapso',bpm:160,raiz:49,modo:'phr',prog:[0,1,0,4],cut:4800,
      bat:{k:'xx..x.x.xx..x.x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},bat2:{k:'xxxxx.x.xxxxx.x.',s:'....x.......x..x',o:'x...x...x...x...'},baixo:['dist','000.0.1.000.0.4.'],acomp:['pad','x---------------'],sino:'square',
      a:['0...1.0.','4.3.1...','0.0.1.3.','1---0---'],b:['7.8.7.4.','8-7-5---','7.8.a.8.','7---1---']},
    vazio:{n:'Salto Cego',bpm:124,raiz:59,modo:'dor',prog:[0,3,6,4],cut:9000,
      bat:{k:'x.....x.x.......',s:'....x.......x...',h:'..x...x...x...x.'},baixo:['chip','0.0...2.3.3...2.'],acomp:['chip','0.2.1.2.0.2.1.3.'],sino:'chip',
      a:['0.4.7.4.','3.5.7---','6.4.2.4.','1-2-4---'],b:['9.7.9.b.','a.8.7---','8.6.4.6.','7---4---']},
    abismo:{n:'Corredores do Abismo',bpm:100,raiz:54,modo:'loc',prog:[0,4,1,0],cut:2200,
      bat:{k:'x.........x.....',r:'......x.......x.',z:'x...x...x...x...'},baixo:['sub','0-----0-1---0---'],acomp:['pad','x-------x-------'],sino:'fm',
      a:['0...4...','3.1.0...','....5.4.','1-------'],b:['7...8.7.','4...3...','7.5.4.1.','0-------']},
    sudoku:{n:'Grimório dos Números',bpm:68,raiz:62,modo:'ion',prog:[0,2,3,4],cut:3000,
      bat:{},baixo:['sub','0---------------'],acomp:['harp','0...1...2...3...'],sino:'ep',
      a:['2-------','4---3---','5---4-2-','1-------'],b:['7-------','6---4---','5---7---','4-------']},
    runner:{n:'Passada no Vazio',bpm:138,raiz:55,modo:'ion',prog:[0,4,5,3],cut:8000,
      bat:{k:'x.....x...x.....',s:'....x..x.x..x...',h:'x.x.x.x.x.x.x.x.'},baixo:['bass','0..0..2.0..0..3.'],acomp:['pluck','..x...x...x...x.'],sino:'square',
      a:['0.2.4.5.','4-2-1---','5.4.2.4.','3-4-5---'],b:['7.9.b.9.','8-6-4---','9.7.5.7.','8-7-4---']},
    blast:{n:'Relicário Astral',bpm:104,raiz:60,modo:'dor',prog:[0,3,1,4],swing:.22,cut:4200,
      bat:{k:'x......x.x......',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},baixo:['upright','0.....0.2.....1.'],acomp:['ep','x.......x..x....'],sino:'bell',
      a:['4...2.3.','4-6-4---','3...1.2.','3-4-1---'],b:['7...6.4.','6-7-9---','8...7.5.','4-------']},
    santuario:{n:'Sentinelas do Santuário',bpm:88,raiz:48,modo:'aeo',prog:[0,6,5,4],cut:3800,
      bat:{k:'x.......x.......',s:'....x.xx....x.xx',t:'..............x.'},baixo:['bass','0---0---0---2---'],acomp:['strings','x---------------'],sino:'flute',
      a:['7---9-b-','a---8---','9-7-5-7-','8---4---'],b:['b-c-b-9-','a---d---','c-a-9-7-','8-------']},
    volley:{n:'Tarde na Quadra',bpm:120,raiz:50,modo:'ion',prog:[0,3,4,0],swing:.16,cut:7000,
      bat:{k:'x..x....x..x....',r:'..x...x...x...x.',z:'x.xxx.xxx.xxx.xx'},baixo:['upright','0..2..3.0..2..1.'],acomp:['harp','..x..x..x.x..x..'],sino:'marimba',
      a:['7.9.b.9.','a-8-a---','8.6.8.a.','9-7-4---'],b:['b.b.c.b.','a.a.c.a.','8-9-a-8-','7---4---']},
    voo:{n:'Asas Além do Véu',bpm:112,raiz:64,modo:'lyd',prog:[0,1,4,5],cut:6800,
      bat:{k:'x.......x.......',r:'....x.......x...',z:'..x...x...x...x.'},baixo:['sub','0---2---0---3---'],acomp:['harp','0.1.2.3.0.1.2.3.'],sino:'flute',
      a:['4---7---','8-6-4-6-','7---9---','a-9-7---'],b:['9-7-9-b-','a---8-6-','7-8-9-a-','b-------']},
    salto:{n:'Subida Astral',bpm:128,raiz:57,modo:'lyd',prog:[0,5,3,1],cut:8500,
      bat:{k:'x...x...x...x...',c:'....x.......x...',o:'..x...x...x...x.'},baixo:['bass','..0...0...2...3.'],acomp:['pluck','012.012.012.0123'],sino:'bell',
      a:['2.4.7-4.','5.7.9-7.','3.5.7-9.','8-6-4---'],b:['9-b-e-b-','c-a-9---','a-8-7-a-','8---b---']},
    coleta:{n:'Caldeirão do Alquimista',bpm:116,raiz:55,modo:'harm',prog:[0,3,0,4],swing:.34,cut:5600,
      bat:{k:'x.......x...x...',r:'....x.......x...',z:'x.x.x.x.x.x.x.x.'},baixo:['upright','0...2...0...4...'],acomp:['harp','..x...x...x...x.'],sino:'marimba',
      a:['0.2.4.2.','3.5.7.5.','4.2.0.2.','6-7-4---'],b:['7.6.7.9.','a-8-7-5-','4.6.7.9.','8---7---']},
    eco:{n:'Câmara do Eco',bpm:60,raiz:57,modo:'aeo',prog:[0,5,3,0],cut:1800,vol:.7,
      bat:{},baixo:['sub','0---------------'],acomp:['pad','x---------------'],sino:'bell',
      a:['........','4.......','........','2.......'],b:['....7...','........','....5...','........']},
    velha:{n:'Giz e Vela',bpm:100,raiz:58,modo:'dor',prog:[0,3,6,4],swing:.36,cut:4600,
      bat:{k:'x.......x.......',r:'....x.......x...',z:'x..xx..xx..xx..x'},baixo:['upright','0...1...2...4...'],acomp:['piano','....x......x....'],sino:'ep',
      a:['4-3-2-0-','3---5---','6-5-4-2-','4---1---'],b:['7.8.9.7.','a-9-7---','8-6-4-6-','4-------']}
  };

  /* ---------- instrumentos ---------- */
  const hz=m=>440*Math.pow(2,(m-69)/12);
  const NOISE=new WeakMap();let noiseTurn=0;
  function noiseBuf(c){
    let b=NOISE.get(c);if(b)return b;
    const n=Math.floor(c.sampleRate*1.2);b=c.createBuffer(1,n,c.sampleRate);const d=b.getChannelData(0);
    let s=22222;for(let i=0;i<n;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1}
    NOISE.set(c,b);return b;
  }
  /* um oscilador com envelope curto: ataque, queda até "sus" e soltura */
  function osc(c,out,o){
    const{type='sine',f,t,dur,g,a=.005,rel=.06,sus=.55,det=0,to,toT,cut,cutTo,q=.7,vib}=o;
    const v=c.createOscillator(),amp=c.createGain();v.type=type;v.frequency.setValueAtTime(f,t);
    if(to)v.frequency.exponentialRampToValueAtTime(to,t+(toT||dur));
    if(det)v.detune.value=det;
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(g,t+a);
    amp.gain.exponentialRampToValueAtTime(Math.max(.0001,g*sus),t+Math.max(a+.01,dur));
    amp.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a+.01,dur)+rel);
    let head=v;
    if(cut){const fl=c.createBiquadFilter();fl.type='lowpass';fl.Q.value=q;fl.frequency.setValueAtTime(cut,t);if(cutTo)fl.frequency.exponentialRampToValueAtTime(cutTo,t+dur);v.connect(fl);head=fl}
    head.connect(amp);amp.connect(out);
    const end=t+Math.max(a+.01,dur)+rel+.02;
    if(vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.2;lg.gain.value=f*vib;l.connect(lg);lg.connect(v.frequency);l.start(t+Math.min(.12,dur*.4));l.stop(end)}
    v.start(t);v.stop(end);
  }
  function noise(c,out,t,dur,g,type,f,q=1,to){
    const s=c.createBufferSource(),fl=c.createBiquadFilter(),amp=c.createGain();s.buffer=noiseBuf(c);
    fl.type=type;fl.frequency.setValueAtTime(f,t);if(to)fl.frequency.exponentialRampToValueAtTime(to,t+dur);fl.Q.value=q;
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(g,t+.002);amp.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(fl);fl.connect(amp);amp.connect(out);
    /* cada batida lê um pedaço diferente do ruído: golpes simultâneos não se somam em fase */
    noiseTurn=(noiseTurn+1)%97;const off=noiseTurn*.0061;s.start(t,off);s.stop(t+dur+.02);
  }
  /* volume da bateria no conjunto (deixa folga para vários golpes juntos) */
  const KIT=.72;
  const DRUM={
    k:(c,o,t,v)=>{osc(c,o,{f:155,to:46,toT:.11,t,dur:.14,g:.5*v,a:.002,sus:.25,rel:.08});noise(c,o,t,.018,.12*v,'lowpass',900)},
    s:(c,o,t,v)=>{noise(c,o,t,.15,.2*v,'bandpass',2100,.8);osc(c,o,{type:'triangle',f:215,to:150,t,dur:.07,g:.16*v,a:.001,sus:.2,rel:.04})},
    c:(c,o,t,v)=>{[0,.012,.026].forEach(d=>noise(c,o,t+d,.03,.17*v,'bandpass',1500,1.4));noise(c,o,t+.03,.12,.11*v,'bandpass',1300,.9)},
    h:(c,o,t,v)=>noise(c,o,t,.034,.085*v,'highpass',8200),
    o:(c,o,t,v)=>noise(c,o,t,.17,.07*v,'highpass',7000),
    z:(c,o,t,v)=>noise(c,o,t,.05,.045*v,'bandpass',5600,2),
    r:(c,o,t,v)=>{osc(c,o,{type:'triangle',f:1750,t,dur:.025,g:.1*v,a:.001,sus:.2,rel:.02});noise(c,o,t,.02,.07*v,'bandpass',3200,3)},
    t:(c,o,t,v)=>{osc(c,o,{f:150,to:72,toT:.16,t,dur:.2,g:.32*v,a:.002,sus:.3,rel:.12});noise(c,o,t,.05,.05*v,'lowpass',700)},
    x:(c,o,t,v)=>noise(c,o,t,.7,.1*v,'highpass',4200,.7,2500)
  };
  /* instrumentos afinados: (ctx, saída, instante, nota MIDI, duração, volume) */
  const INS={
    sub:(c,o,t,m,d,v)=>osc(c,o,{f:hz(m),t,dur:d,g:.2*v,a:.012,sus:.8,rel:.08}),
    bass:(c,o,t,m,d,v)=>{osc(c,o,{type:'sawtooth',f:hz(m),t,dur:d,g:.11*v,cut:950,cutTo:240,q:4,sus:.6});osc(c,o,{f:hz(m),t,dur:d,g:.13*v,sus:.7})},
    sawbass:(c,o,t,m,d,v)=>{osc(c,o,{type:'sawtooth',f:hz(m),t,dur:d,g:.11*v,cut:1700,cutTo:320,q:7,sus:.5});osc(c,o,{type:'square',f:hz(m-12),t,dur:d,g:.06*v,cut:600})},
    dist:(c,o,t,m,d,v)=>{osc(c,o,{type:'sawtooth',f:hz(m),t,dur:d,g:.09*v,cut:1300,q:9,det:-14,sus:.8});osc(c,o,{type:'square',f:hz(m),t,dur:d,g:.07*v,cut:900,det:14,sus:.8})},
    upright:(c,o,t,m,d,v)=>{osc(c,o,{type:'triangle',f:hz(m),t,dur:Math.min(d,.34),g:.2*v,cut:900,cutTo:260,sus:.3,a:.006});noise(c,o,t,.015,.03*v,'lowpass',1400)},
    pad:(c,o,t,m,d,v)=>[-8,8].forEach(det=>osc(c,o,{type:'sawtooth',f:hz(m),t,dur:d,g:.021*v,a:Math.min(.4,d*.35),rel:.35,sus:.9,cut:1500,det})),
    strings:(c,o,t,m,d,v)=>[-11,9].forEach(det=>osc(c,o,{type:'sawtooth',f:hz(m),t,dur:d,g:.025*v,a:Math.min(.16,d*.3),rel:.2,sus:.85,cut:2600,det,vib:.004})),
    organ:(c,o,t,m,d,v)=>[[1,.05],[2,.022],[3,.012]].forEach(([h,g])=>osc(c,o,{f:hz(m)*h,t,dur:d,g:g*v,a:.015,sus:.9,rel:.07})),
    piano:(c,o,t,m,d,v)=>{const dd=Math.min(d+.12,.7);osc(c,o,{type:'triangle',f:hz(m),t,dur:dd,g:.085*v,a:.003,sus:.12,rel:.12});osc(c,o,{f:hz(m)*2,t,dur:dd*.6,g:.026*v,a:.003,sus:.08})},
    ep:(c,o,t,m,d,v)=>{const dd=Math.min(d+.15,1);osc(c,o,{f:hz(m),t,dur:dd,g:.085*v,a:.006,sus:.28,rel:.18,vib:.0016});osc(c,o,{f:hz(m)*4,t,dur:.09,g:.014*v,a:.002,sus:.2})},
    harp:(c,o,t,m,d,v)=>osc(c,o,{type:'triangle',f:hz(m),t,dur:.32,g:.075*v,a:.003,sus:.08,rel:.2,cut:3800,cutTo:700}),
    pluck:(c,o,t,m,d,v)=>osc(c,o,{type:'sawtooth',f:hz(m),t,dur:Math.min(d,.24),g:.055*v,a:.003,sus:.15,cut:4600,cutTo:500,q:3}),
    marimba:(c,o,t,m,d,v)=>{osc(c,o,{f:hz(m),t,dur:.22,g:.11*v,a:.002,sus:.08,rel:.12});osc(c,o,{f:hz(m)*3.93,t,dur:.05,g:.025*v,a:.001,sus:.1})},
    bell:(c,o,t,m,d,v)=>{osc(c,o,{f:hz(m),t,dur:d+.35,g:.07*v,a:.003,sus:.1,rel:.35});osc(c,o,{f:hz(m)*2.76,t,dur:d*.6+.12,g:.017*v,a:.002,sus:.06,rel:.2})},
    square:(c,o,t,m,d,v)=>osc(c,o,{type:'square',f:hz(m),t,dur:d,g:.036*v,cut:3600,sus:.65,vib:.004}),
    chip:(c,o,t,m,d,v)=>osc(c,o,{type:'square',f:hz(m),t,dur:Math.min(d,.18),g:.033*v,a:.002,sus:.5,rel:.03}),
    lead:(c,o,t,m,d,v)=>[-6,6].forEach(det=>osc(c,o,{type:'sawtooth',f:hz(m),t,dur:d,g:.026*v,a:.01,sus:.7,cut:5200,cutTo:2200,det,vib:.004})),
    brass:(c,o,t,m,d,v)=>[-5,5].forEach(det=>osc(c,o,{type:'sawtooth',f:hz(m),t,dur:d,g:.028*v,a:.05,sus:.75,rel:.1,cut:700,cutTo:2600,q:2,det})),
    flute:(c,o,t,m,d,v)=>{osc(c,o,{type:'triangle',f:hz(m),t,dur:d,g:.075*v,a:.045,sus:.8,rel:.12,vib:.006});noise(c,o,t,Math.min(d,.14),.014*v,'bandpass',hz(m)*2,6)},
    fm:(c,o,t,m,d,v)=>{
      const car=c.createOscillator(),mod=c.createOscillator(),mg=c.createGain(),amp=c.createGain(),f=hz(m),end=t+d+.3;
      car.frequency.setValueAtTime(f,t);mod.frequency.setValueAtTime(f*1.41,t);mg.gain.setValueAtTime(f*2.2,t);mg.gain.exponentialRampToValueAtTime(f*.15,t+d);
      mod.connect(mg);mg.connect(car.frequency);amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.06*v,t+.02);amp.gain.exponentialRampToValueAtTime(.0001,end);
      car.connect(amp);amp.connect(o);car.start(t);mod.start(t);car.stop(end);mod.stop(end);
    }
  };

  /* versões mais cheias, usadas só no pré-render (onde o custo não pesa na partida) */
  const DRUMH={...DRUM,
    k:(c,o,t,v)=>{DRUM.k(c,o,t,v);osc(c,o,{f:52,to:40,toT:.2,t,dur:.24,g:.12*v,a:.004,sus:.3,rel:.12});noise(c,o,t,.006,.09*v,'highpass',3000)},
    s:(c,o,t,v)=>{DRUM.s(c,o,t,v);noise(c,o,t+.01,.24,.05*v,'highpass',4200);osc(c,o,{f:330,to:240,t,dur:.05,g:.05*v,a:.001,sus:.2,rel:.03})},
    h:(c,o,t,v)=>{noise(c,o,t,.03,.07*v,'highpass',8800);noise(c,o,t,.05,.025*v,'bandpass',6100,6)}};
  const LARGO=(tipo,g,cut,as)=>(c,o,t,m,d,v)=>[-17,-7,6,15].forEach(det=>osc(c,o,{type:tipo,f:hz(m),t,dur:d,g:g*v,a:Math.min(as,d*.35),rel:.3,sus:.87,cut,det,vib:.003}));
  const INSH={...INS,pad:LARGO('sawtooth',.012,1700,.4),strings:LARGO('sawtooth',.0145,2900,.16),
    lead:(c,o,t,m,d,v)=>{INS.lead(c,o,t,m,d,v*.85);osc(c,o,{f:hz(m)*2,t,dur:d*.7,g:.012*v,a:.01,sus:.4,rel:.1})},
    piano:(c,o,t,m,d,v)=>{INS.piano(c,o,t,m,d,v);osc(c,o,{f:hz(m)*3.01,t,dur:.14,g:.012*v,a:.002,sus:.1});noise(c,o,t,.012,.014*v,'bandpass',2600,1.5)},
    marimba:(c,o,t,m,d,v)=>{INS.marimba(c,o,t,m,d,v);osc(c,o,{f:hz(m)*9.2,t,dur:.02,g:.012*v,a:.001,sus:.1})}};

  /* ---------- notas a partir dos graus ---------- */
  const degMidi=(th,d,oct=0)=>{const sc=MODES[th.modo],n=sc.length;return th.raiz+12*oct+sc[((d%n)+n)%n]+12*Math.floor(d/n)};
  const charDeg=ch=>{const i='0123456789abcdefg'.indexOf(ch);return i};
  const holdLen=(str,i)=>{let n=1;while(str[i+n]==='-')n++;return n};
  const CHORD=[0,2,4];
  const SECS=['A','A','B','A'];
  const stepDur=th=>60/th.bpm/4;

  /* um passo (semicolcheia) do tema: tudo calculado a partir do índice */
  function playStep(c,bus,th,idx,t){
    const d=stepDur(th),s=idx%16,bar=Math.floor(idx/16),sec=SECS[Math.floor(bar/4)%SECS.length],loop=Math.floor(bar/(4*SECS.length)),b4=bar%4,last=b4===3;
    const out=bus.in,oa=bus.ac||out,om=bus.me||out,D=bus.hq?DRUMH:DRUM,I=bus.hq?INSH:INS,deg=th.prog[b4%th.prog.length];
    if(th.swing&&s%2)t+=d*th.swing;
    if(s===0&&b4===0){
      const cut=sec==='B'?Math.min(18000,th.cut*2.2):th.cut;
      bus.lp.frequency.setTargetAtTime(cut,t,d*3);
      if(sec==='B'&&Object.keys(th.bat).length)D.x(c,out,t,.5);
    }
    /* bateria (a parte B usa bat2, se houver); virada no fim de cada 4 compassos */
    const bt=sec==='B'&&th.bat2?th.bat2:th.bat;
    for(const k in bt)if(bt[k][s]==='x')D[k](c,out,t,KIT);
    if(sec==='B'&&!th.bat2&&bt.h&&s%2&&bt.h[s]!=='x')D.h(c,out,t,.45);
    if(last&&s>=13&&(bt.s||bt.t)&&(bar%8===7))D[bt.s?'s':'t'](c,out,t,(.35+.15*(s-13))*KIT);
    /* subida antes da parte B */
    if(s===0&&last&&SECS[(Math.floor(bar/4)+1)%SECS.length]==='B'&&Object.keys(th.bat).length)noise(c,out,t,d*15.5,.035,'bandpass',500,1.4,7000);
    /* baixo */
    const [bi,bp]=th.baixo,bc=bp[s];
    if(bc&&bc!=='.'&&bc!=='-'){
      const n=+bc,nd=n===1?deg+2:n===2?deg+4:n===3?deg+7:n===4?deg+6:deg;
      I[bi](c,out,t,degMidi(th,nd,-2),d*holdLen(bp,s)*.95,1);
    }
    /* acompanhamento: acorde cheio ou arpejo */
    const [ci,cp]=th.acomp,cc=cp[s];
    if(cc&&cc!=='.'&&cc!=='-'){
      const len=d*holdLen(cp,s)*.96;
      if(cc==='x')CHORD.forEach(iv=>I[ci](c,oa,t,degMidi(th,deg+iv,0),len,.85));
      else{const n=+cc;I[ci](c,oa,t,degMidi(th,n===3?deg+7:deg+CHORD[n%3],0),len,.9)}
    }
    /* melodia em colcheias; a 4ª volta ganha uma oitava de brilho */
    if(s%2===0){
      const line=(sec==='B'?th.b:th.a)[b4],i=s/2,ch=line[i],dg=charDeg(ch);
      if(dg>=0){
        const len=d*2*holdLen(line,i)*.94;
        I[th.sino](c,om,t,degMidi(th,dg,0)+(th.raiz<55?12:0),len,1);
        if(loop%2===1&&sec==='A'&&Math.floor(bar/4)%SECS.length===3)I.bell(c,om,t,degMidi(th,dg+2,1),len,.35);
      }
    }
  }

  /* cadeia de um tema: entrada → filtro → eco curto → saída */
  function makeBus(c,dest,th,level){
    const inp=c.createGain(),lp=c.createBiquadFilter(),g=c.createGain(),send=c.createGain(),dl=c.createDelay(1.5),fb=c.createGain(),dlp=c.createBiquadFilter();
    inp.gain.value=1;lp.type='lowpass';lp.frequency.value=th&&th.cut||14000;lp.Q.value=.5;g.gain.value=level;
    send.gain.value=.16;dl.delayTime.value=Math.min(1.4,60/((th&&th.bpm)||110)*.75);fb.gain.value=.24;dlp.type='lowpass';dlp.frequency.value=2600;
    inp.connect(lp);lp.connect(g);lp.connect(send);send.connect(dl);dl.connect(dlp);dlp.connect(fb);fb.connect(dl);dlp.connect(g);g.connect(dest);
    return{in:inp,lp,g,kill(fade){const t=c.currentTime;try{g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,fade/4)}catch(e){}setTimeout(()=>{[inp,lp,g,send,dl,fb,dlp].forEach(n=>{try{n.disconnect()}catch(e){}})},fade*1000+250)}};
  }

  /* ---------- volume ---------- */
  const PKEY='tulpa_arc_som';
  const P={on:true,vol:80,vib:true};
  try{const s=JSON.parse(localStorage.getItem(PKEY)||'null');if(s&&typeof s==='object'){P.on=s.on!==false;if(isFinite(s.vol))P.vol=Math.max(0,Math.min(100,+s.vol));P.vib=s.vib!==false}}catch(e){}
  const save=()=>{try{localStorage.setItem(PKEY,JSON.stringify(P))}catch(e){}};
  const tabMuted=()=>!!(window.tulpaAbaMuda&&window.tulpaAbaMuda());
  function level(){
    if(!P.on)return 0;
    const mv=typeof musicVol6==='function'?musicVol6()/100:.6,gv=typeof vol5==='function'?vol5():1;
    return Math.max(0,Math.min(1.25,1.45*(P.vol/100)*mv*gv));
  }
  const audible=()=>level()>0&&!tabMuted();

  /* ---------- tocador ---------- */
  const O={master:null,track:null,stage:null,timer:0,lv:-1,log:null};
  /* limitador suave: igual até 0,7; acima disso arredonda e nunca passa de 0,95 */
  let CURVE=null;
  function limiter(c,dest){
    if(!CURVE){CURVE=new Float32Array(2049);for(let i=0;i<CURVE.length;i++){const x=(i/1024-1)*3,a=Math.abs(x),y=a<=.7?a:.7+.25*Math.tanh((a-.7)/.25);CURVE[i]=Math.sign(x)*y}}
    const pre=c.createGain(),w=c.createWaveShaper();pre.gain.value=1/3;w.curve=CURVE;pre.connect(w);w.connect(dest);return pre;
  }
  /* saída da trilha: compressor → volume → limitador */
  function chain(c,dest,vol){
    const comp=c.createDynamicsCompressor(),g=c.createGain();
    comp.threshold.value=-14;comp.knee.value=8;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.18;
    g.gain.value=vol;comp.connect(g);g.connect(limiter(c,dest));return{input:comp,gain:g};
  }
  function master(c){
    if(O.master&&O.master.context===c)return O.master;
    const ch=chain(c,A5.out,level());O.master=ch.gain;O.master.input=ch.input;O.lv=-1;return O.master;
  }
  function applyLevel(){
    if(!O.master)return;const v=level();if(v===O.lv)return;O.lv=v;
    try{O.master.gain.setTargetAtTime(v,O.master.context.currentTime,.05)}catch(e){}
  }
  function stopTrack(fade=.35){
    const T=O.track;if(!T)return;O.track=null;T.bus.kill(fade);
  }
  function pump(){
    const T=O.track,c=A5.ctx;if(!T||!c)return;
    if(T.fonte!=='vivo'){T.idx=Math.max(0,Math.floor((c.currentTime-T.start)/stepDur(T.th)));return}
    const d=stepDur(T.th),now=c.currentTime,ahead=now+(document.hidden?1.5:.22);
    /* ficou para trás (aba suspensa): pula para o passo atual, sem rajada */
    if(T.start+T.idx*d<now-.06)T.idx=Math.max(T.idx,Math.ceil((now-T.start)/d));
    let guard=0;
    while(T.start+T.idx*d<ahead&&guard++<64){
      const t=T.start+T.idx*d;
      if(t>=now-.02&&audible()){try{playStep(c,T.bus,T.th,T.idx,t)}catch(e){console.warn('[OST] passo',e)}if(O.log)O.log.push([T.id,T.idx,t])}
      T.idx++;
    }
  }
  function playTrack(id,{delay=.08,gain=1}={}){
    const th=THEMES[id];if(!th)return false;
    if(O.track&&O.track.id===id){setGain(gain);return true}
    if(!P.on||tabMuted()&&!A5.ctx)return false;
    const c=actx();if(!c||!A5.out)return false;
    /* de uma sala da Vila para outra, a música antiga sai devagar enquanto a nova entra */
    const salas=vilaOn()&&!!O.track;
    stopTrack(salas?1.1:undefined);
    const base=th.vol||1,bus=makeBus(c,master(c).input,th,0);
    bus.g.gain.setTargetAtTime(base*gain,c.currentTime+delay,salas?.35:.12);
    O.track={id,th,bus,idx:0,start:c.currentTime+delay,base,gain,fonte:'vivo',clima:''};
    promover(O.track);pump();return true;
  }
  /* ---------- trecho gravado e pré-render ---------- */
  /* os laços foram nivelados entre −18 e −21 LUFS; este ganho os deixa na altura dos temas ao vivo */
  const LG=1,PRE=new Map();
  const praca=()=>{let m='auto';try{m=localStorage.getItem('tulpa_vila_hora')||'auto'}catch(e){}const n=new Date().getHours();return m==='noite'||m==='auto'&&(n<6||n>=19)?'praca_noite':'praca_dia'};
  /* a sala de cada jogo (menu, preparo, dificuldade) toca uma trilha gravada, escolhida pelo clima dele */
  const MENU={rhythm:'salao',fuga:'velocidade',ritmo:'sanct',runner:'velocidade',vazio:'velocidade',corrida:'velocidade',tank_boom:'combat',torneio:'chefe',
    volley:'praca_dia',voo:'praca_noite',salto:'praca_noite',coleta:'praca_dia',poco:'sanct',eco:'sanct',blast:'sanct',slither:'noir',agar:'noir',pacman:'velocidade',elemental_duo:'dojo',ice_breaker:'praca_dia',
    doom:'terror',sinal:'terror',abismo:'horror',frequencia:'noir',vigilia:'horror',buckshot:'noir',julgamento:'chefe',rinha:'combat',arena:'combat',santuario:'chefe',battletabs:'chefe',card_jitsu:'dojo',
    uno:'taverna',blackjack:'cassino',vinteum:'cassino',stop:'taverna',diner:'taverna',trono:'tregua',gartic:'salao',codenames:'noir',sudoku:'calmo',termo:'calmo',dama:'calmo',velha:'calmo',clicker:'calmo'};
  /* na partida, os jogos que só tinham o tema sintetizado passam a tocar trilha gravada também */
  const JOGO={volley:'praca_dia',voo:'praca_noite',salto:'velocidade',coleta:'calmo',poco:'sanct',blast:'salao',slither:'noir',agar:'terror',elemental_duo:'dojo',ice_breaker:'velocidade',pacman:'velocidade'};
  /* nome do laço, 'tema' (pré-render), '' (fica ao vivo) ou undefined (mapa ainda não veio) */
  const climaDe=(id,menu)=>{if(menu&&MENU[id])return MENU[id];if(JOGO[id])return JOGO[id];const c=id==='vila'?praca():id==='hub'?'salao':{salao:1,cassino:1,dojo:1}[id]?id:T3.som.clima(id);return c===null?undefined:c==='propria'?'':c};
  function promover(T){
    if(O.log||!T3.som||T.pede||Date.now()-(T.falha||0)<60000||!audible())return;
    const cl=climaDe(T.id,T.menu);if(cl===''||cl!==undefined&&cl===T.clima)return;
    const pronto=cl&&(cl==='tema'?PRE.get(T.id)&&PRE.get(T.id).pronta:T3.som.trilhaPronta(cl));
    if(pronto)return entra(T,pronto,cl);
    T.pede=true;
    (cl===undefined?T3.som.mapa().then(m=>m?0:null):cl==='tema'?preRender(T.id):T3.som.trilha(cl)).then(l=>{
      T.pede=false;if(O.track!==T)return;
      if(l)entra(T,l,cl);else if(l===0)T3.som.clima(T.id)!==null||T.id==='vila'?promover(T):T.falha=1/0;else T.falha=Date.now();
    }).catch(e=>{T.pede=false;T.falha=Date.now();console.warn('[OST] laço',e)});
  }
  function entra(T,l,cl){
    if(O.log)return;
    const c=A5.ctx,q=c.createBufferSource(),g=c.createGain(),pre=cl==='tema',ag=c.currentTime+.03,cedo=T.start>ag,t0=cedo?T.start:ag,velho=T.bus;
    q.buffer=l.buf;q.loop=true;q.loopStart=l.ini;q.loopEnd=l.fim;q.connect(g);g.connect(master(c).input);
    /* o pré-render é a mesma música: entra no mesmo ponto; o trecho gravado começa do início, cruzando devagar */
    if(!pre&&!cedo)T.start=t0;
    q.start(t0,l.ini+(pre?(t0-T.start)%l.dur:0));
    T.base=pre?T.th.vol||1:LG;g.gain.value=0;g.gain.setTargetAtTime(T.base*T.gain,t0,pre?.05:cedo?.08:.4);
    T.bus={g,kill(f){const t=c.currentTime;try{g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,f/4);q.stop(t+f+.2)}catch(e){}setTimeout(()=>{try{g.disconnect()}catch(e){}},f*1000+300)}};
    T.fonte=pre?'pre':'laco';T.clima=cl;velho.kill(pre?.25:1.6);
  }
  /* o tema inteiro (16 compassos) num buffer estéreo: acompanhamento de um lado, melodia do outro, um pouco de sala.
     A cauda do fim é somada ao começo, então a volta não tem emenda */
  function preRender(id){
    if((navigator.deviceMemory||8)<=2)return Promise.resolve(null);
    let p=PRE.get(id);if(p)return p;
    const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext,th=THEMES[id];if(!OC||!th)return Promise.resolve(null);
    p=(async()=>{
      const SR=32000,N=256,d=stepDur(th),n=Math.round(N*d*SR),cd=Math.round(2.4*SR),c=new OC(2,n+cd,SR),b=makeBus(c,c.destination,th,1);
      const lado=v=>{const g=c.createGain();if(c.createStereoPanner){const s=c.createStereoPanner();s.pan.value=v;g.connect(s);s.connect(b.in)}else g.connect(b.in);return g};
      b.ac=lado(-.3);b.me=lado(.24);b.hq=true;
      const ir=c.createBuffer(2,SR*.9,SR),cv=c.createConvolver(),ida=c.createGain();
      for(let k=0;k<2;k++){const x=ir.getChannelData(k);let y=0;for(let i=0;i<x.length;i++){y+=.45*((Math.random()*2-1)-y);x[i]=y*Math.exp(-6.5*i/x.length)}}
      cv.buffer=ir;ida.gain.value=.3;b.ac.connect(ida);b.me.connect(ida);ida.connect(cv);cv.connect(b.g);
      for(let i=0;i<N;i++){if(i&&i%32===0)await new Promise(r=>setTimeout(r,0));playStep(c,b,th,i,i*d)}
      const r=await c.startRendering(),buf=A5.ctx.createBuffer(2,n,SR);
      for(let k=0;k<2;k++){const s=r.getChannelData(k),o=buf.getChannelData(k);o.set(s.subarray(0,n));for(let i=0;i<cd&&n+i<s.length;i++)o[i]+=s[n+i]}
      return p.pronta={buf,ini:0,fim:n/SR,dur:n/SR};
    })();
    PRE.set(id,p);p.catch(()=>PRE.delete(id));while(PRE.size>2)PRE.delete(PRE.keys().next().value);
    return p;
  }
  /* contagem 3-2-1 e motor da Corrida */
  let conta=-1,motor=null,derr=false;
  function extras(){
    const S=T3.som,jogo=arcOpen()&&MG.view==='game'&&!MG.over,C=jogo&&MG.C;if(!S)return;
    if(C&&C.t0){const f=Math.ceil((C.t0-Date.now())/1000);if(f!==conta){if(f<=3&&f>=0&&conta>f)S.play('jg_contagem',{n:f?0:1});conta=f>=0?f:-1}}else conta=-1;
    let me=null;if(jogo&&MG.room&&MG.room.g==='corrida'&&C&&Date.now()>=C.t0)try{me=MG.g.st().me}catch(e){}
    if(!me||me.done){if(motor){motor.stop(.4);motor=null}derr=false;return}
    const v=Math.min(1,Math.hypot(me.vx||0,me.vy||0)/420);
    if(!motor)motor=S.laco('motor_kart',{vol:.4,alt:.7});
    if(motor){motor.vol(.4+.6*v);motor.alt(.7+.9*v)}
    if(!!me.dr!==derr){derr=!!me.dr;if(derr)S.play('jg_derrapa')}
  }
  function setGain(g){
    const T=O.track;if(!T||T.gain===g)return;T.gain=g;
    try{T.bus.g.gain.setTargetAtTime(T.base*g,T.bus.g.context.currentTime,.12)}catch(e){}
  }

  /* ---------- música própria do Rhythm e da Fuga (no relógio das notas) ---------- */
  /* Rhythm: uma banda por Semana; gancho memorável no refrão */
  const RH={
    fe:{comp:'organ',lead:['square','lead'],bass:'bass',hook:'0...2...4.5.4...',kick:'x.......x.x.....'},
    nat:{comp:'harp',lead:['marimba','pluck'],bass:'upright',hook:'0.2.3...5.3.2...',kick:'x.....x.x.......'},
    ine:{comp:'pad',lead:['fm','lead'],bass:'sawbass',hook:'0.....1.4.....3.',kick:'x...x.....x.x...'},
    ilu:{comp:'ep',lead:['chip','lead'],bass:'sawbass',hook:'4.3.2.3.5...4.2.',kick:'x..x....x..x....'},
    ver:{comp:'strings',lead:['bell','lead'],bass:'bass',hook:'0.4.5...4.2.1...',kick:'x.....x...x.....'}
  };
  /* Fuga: um arranjo por fase (índice) */
  const FUGA=[
    {bass:'bass',arp:'pluck',lead:'square',kick:'x...x...x...x...',hat:'..x...x...x...x.',mel:'0...2...4...2...'},
    {bass:'sawbass',arp:'chip',lead:'chip',kick:'x...x...x...x.x.',hat:'x.x.x.x.x.x.x.x.',mel:'4.2.0...3.4.5...'},
    {bass:'upright',arp:'harp',lead:'marimba',kick:'x.....x.x...x...',hat:'x..xx..xx..xx..x',mel:'0.2.4.5.4...2...'},
    {bass:'sawbass',arp:'ep',lead:'lead',kick:'x...x..xx...x...',hat:'..x...xx..x...xx',mel:'5...4.3.2...0.1.'},
    {bass:'dist',arp:'pluck',lead:'lead',kick:'x.x.x...x.x.x...',hat:'xxxxxxxxxxxxxxxx',mel:'0.0.3.0.4.3.1...'},
    {bass:'bass',arp:'bell',lead:'square',kick:'x...x...x...x...',hat:'x.xxx.xxx.xxx.xx',mel:'4...5.4.7...5.2.'}
  ];
  function stage(){
    const c=actx();if(!c||!A5.out)return null;
    /* a banda de amostras (js/60zzz-banda.js) vem com os jogos de ritmo; sem ela, fica a síntese daqui */
    const nova=T3.banda&&T3.banda.palcoJogo;
    if(!O.stage||O.stage.c!==c||!O.stage.nova&&nova){if(nova){O.stage={c,nova:true,api:nova(c,master(c).input,{rec:(tag,k,t)=>{if(O.log)O.log.push([tag,k,t])},ouve:audible})};applyLevel();return O.stage.api}
      const bus=makeBus(c,master(c).input,{cut:12000,bpm:118},1);O.stage={c,bus,api:stageApi(c,bus)}}
    applyLevel();return O.stage.api;
  }
  function stageApi(c,bus){
    const out=bus.in,rec=(tag,k,t)=>{if(O.log)O.log.push([tag,k,t])};
    return{
      /* k = semicolcheia da faixa; t = instante no relógio do áudio; spb = segundos por batida */
      rhythm(T,tm,k,t,spb){
        rec('rhythm',k,t);if(!audible())return;
        const B=RH[T.wk.k]||RH.fe,s=k%16,bar=Math.floor(k/16),chorus=bar>=tm.b1,climax=bar>=tm.b2,d=spb/4;
        const root=T.root+T.prog[bar%T.prog.length],minor=T.scale.includes(3),tri=[0,minor?3:4,7];
        if(s===0){
          bus.lp.frequency.setTargetAtTime(climax?17000:chorus?10000:4600,t,d*4);
          if(bar===0||bar===tm.b1||bar===tm.b2)DRUM.x(c,out,t,.5);
          if(bar+1===tm.b1||bar+1===tm.b2)noise(c,out,t,spb*3.9,.05,'bandpass',400,1.2,8000);
        }
        /* bateria */
        if(B.kick[s]==='x'||chorus&&s%4===0)DRUM.k(c,out,t,climax?.8:.72);
        if(s===4||s===12){DRUM.s(c,out,t,.72);if(chorus)DRUM.c(c,out,t,.42)}
        if((climax||s%2===0)&&!(chorus&&s%4===2))DRUM.h(c,out,t,s%4===2?.75:.5);
        if(chorus&&s%4===2)DRUM.o(c,out,t,.55);
        if(s>12&&(bar+1)%8===0)DRUM[s<14?'t':'s'](c,out,t,.3+.08*(s-12));
        /* baixo */
        const bp=climax?'0.0.3.0.0.0.2.3.':chorus?'0..0..3.0..2..3.':'0.....0.2.....0.';
        if(bp[s]!=='.'){const n=bp[s]==='3'?12:bp[s]==='2'?7:0;INS[B.bass](c,out,t,root-24+n,d*(chorus?1.8:2.6),1)}
        /* acordes */
        if(B.comp==='harp'){if(s%2===0)INS.harp(c,out,t,root+tri[(s/2)%3]+(s%8>=6?12:0),d*2,.75)}
        else if(B.comp==='pad'||B.comp==='strings'){if(s===0)tri.forEach(iv=>INS[B.comp](c,out,t,root+iv,spb*3.85,chorus?1:.8))}
        else if(s===0||s===6||chorus&&s===10)tri.forEach(iv=>INS[B.comp](c,out,t,root+iv,d*(s===0?5:3),.75));
        if(chorus&&B.comp!=='strings'&&s===0)tri.forEach(iv=>INS.pad(c,out,t,root+iv+12,spb*3.8,.45));
        /* gancho do refrão (fica atrás das notas que você toca) */
        if(chorus){const dg=charDeg(B.hook[s]);if(dg>=0){const n=T.scale.length;INS[climax?'brass':'ep'](c,out,t,T.root+12+T.scale[dg%n]+12*Math.floor(dg/n),d*2.6,.5)}}
      },
      /* nota do gráfico: o "canto" de cada lado */
      note(T,n,t,dur,mine){
        if(!audible())return;const B=RH[T.wk.k]||RH.fe,m=T.root+12+T.scale[n.deg%T.scale.length]+(n.lane>1?12:0)+(n.k==='g'?12:0);
        INS[B.lead[n.owner===0?0:1]](c,out,t,m,dur,mine?1.35:1.05);
        if(n.k==='g')INS.bell(c,out,t,m+12,dur,.8);
      },
      fuga(si,stg,k,t,spb,mode){
        rec('fuga',k,t);if(!audible())return;
        const F=FUGA[si%FUGA.length],s=k%16,bar=Math.floor(k/16),d=spb/4,sec=Math.floor(bar/4)%2,fast=mode.fast,ship=mode.ship;
        const root=stg.root+[0,5,7,3][bar%4],minor=stg.sc.includes(3),tri=[0,minor?3:4,7];
        if(s===0)bus.lp.frequency.setTargetAtTime(ship||sec?15000:6500,t,d*4);
        if(s===0&&bar%4===0)DRUM.x(c,out,t,.45);
        if(F.kick[s]==='x')DRUM.k(c,out,t,.75);
        if(s===4||s===12)DRUM[sec?'c':'s'](c,out,t,.65);
        if(F.hat[s]==='x'||fast&&s%2===1)DRUM.h(c,out,t,.65);
        if(s%2===0)INS[F.bass](c,out,t,root-24+(s%8===6?12:0),d*1.7,.95);
        if(ship||fast||sec){if(s%2===1||ship)INS[F.arp](c,out,t,root+12+tri[s%3]+(s>=8?12:0),d,.5)}
        else if(s===0||s===8)tri.forEach(iv=>INS.pad(c,out,t,root+iv,spb*1.9,.75));
        const dg=charDeg(F.mel[s]);
        if(dg>=0){const n=stg.sc.length;INS[F.lead](c,out,t,stg.root+12+stg.sc[dg%n]+12*Math.floor(dg/n),d*2.4,.95)}
      }
    };
  }

  /* usado pelos testes: agenda "seconds" de um tema num contexto qualquer (offline) */
  function schedule(c,dest,id,seconds,from=0){
    const th=THEMES[id],bus=makeBus(c,dest,th,th.vol||1),d=stepDur(th);let n=0;
    for(let i=0;i*d<seconds;i++,n++)playStep(c,bus,th,from+i,.02+i*d);
    return n;
  }
  /* idem para a música do Rhythm / Fuga */
  function scheduleStage(c,dest,fn){const nova=T3.banda&&T3.banda.palcoJogo;if(nova)return fn(nova(c,dest));const bus=makeBus(c,dest,{cut:12000,bpm:118},1);return fn(stageApi(c,bus))}

  /* ---------- quem toca o quê ---------- */
  const OWN={rhythm:1,fuga:1,ritmo:1,vigilia:1};
  const arcOpen=()=>!!document.querySelector('#mgRoot.show');
  /* Vila do Perseus à vista (o js/60zq põe body.vila-on e data-scene); o Arcade por cima tem prioridade */
  const vilaRoot=()=>document.getElementById('vilaRoot');
  const vilaOn=()=>!arcOpen()&&document.body.classList.contains('vila-on')&&!!vilaRoot()&&!vilaRoot().classList.contains('off');
  const active=()=>arcOpen()||vilaOn();
  function wanted(){
    if(vilaOn()){const sc=vilaRoot().dataset.scene||'vila';return THEMES[sc]?{id:sc,gain:1,delay:.08}:null}
    if(!arcOpen())return null;
    const v=MG.view,g=MG.room&&GAMES12[MG.room.g]?MG.room.g:null;
    if(v==='game'){
      if(MG.over)return{id:'hub',gain:.55};
      if(!g||OWN[g])return null;
      let gain=1,delay=.08;
      const C=MG.C;if(C&&Date.now()<C.t0)delay=(C.t0-Date.now())/1000;
      if(g==='eco'){const st=MG.g&&MG.g.st&&MG.g.st();gain=st&&(st.ph==='show'||st.ph==='spin'||st.ph==='input')?.35:.8}
      return{id:g,gain,delay};
    }
    if((v==='lobby'||v==='setup'||v==='diff')&&g)return{id:g,gain:.9,menu:true};
    return{id:'hub',gain:1};
  }
  function sync(){
    const open=active();
    if(typeof musicHold6==='function')musicHold6(open);
    if(!open){if(motor){motor.stop();motor=null}stopTrack(.25);if(O.timer){clearInterval(O.timer);O.timer=0}O.lastSync=0;closePop();return}
    if(!O.timer)O.timer=setInterval(tick,40);
    /* política de autoplay: só um gesto destrava; tentar de novo é inofensivo */
    if(A5.ctx&&A5.ctx.state==='suspended')try{A5.ctx.resume().catch(()=>{})}catch(e){}
    applyLevel();
    if(T3.som)T3.som.pre(arcOpen()?'arcade':'vila');
    const w=wanted();
    if(!w||!P.on)stopTrack(w?.2:.15);else{playTrack(w.id,w);if(O.track){O.track.menu=!!w.menu;promover(O.track)}}
    paintBtn();
  }
  function tick(){
    const n=performance.now();
    if(!O.lastSync||n-O.lastSync>350){O.lastSync=n;sync()}
    applyLevel();pump();extras();
  }

  /* ---------- botão de som no topo do Arcade ---------- */
  const ICON={on:'<path d="M9 17.5V6l11-2.5V15"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="17.500" cy="15" r="2.500"/>',off:'<path d="M9 17.500V6l11-2.500V15"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="17.500" cy="15" r="2.500"/><path d="M3 3l18 18"/>'};
  const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[k]}</svg>`;
  function ensureBtn(){
    const top=document.querySelector('#mgRoot .mg-top');if(!top||document.getElementById('mgOst'))return;
    const b=document.createElement('button');b.type='button';b.id='mgOst';b.className='mg-tb';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');
    top.insertBefore(b,document.getElementById('mgClose'));
    b.onclick=()=>{document.getElementById('ostPop')?closePop(true):openPop()};
    paintBtn();
  }
  function paintBtn(){
    const b=document.getElementById('mgOst')||document.getElementById('vlOst');if(b){
      const off=!level(),k=off?'off':'on';
      if(b.dataset.k!==k){b.dataset.k=k;b.innerHTML=svg(k);const l=(b.id==='vlOst'?'Música da Vila':'Som do Arcade')+(off?' (silenciada)':'');b.setAttribute('aria-label',l);b.title=l}
    }
    paintPop();
  }
  function paintPop(){
    const p=document.getElementById('ostPop');if(!p)return;
    const sw=p.querySelector('#ostOn'),rg=p.querySelector('#ostVol'),note=p.querySelector('#ostNote'),un=p.querySelector('#ostUnmute'),vib=p.querySelector('#ostVib');
    const set=(e,k,v)=>{if(e[k]!==v)e[k]=v};
    if(sw.getAttribute('aria-checked')!==String(P.on)){sw.setAttribute('aria-checked',String(P.on));sw.textContent=P.on?'Ligada':'Desligada'}
    if(document.activeElement!==rg)set(rg,'value',String(P.vol));
    if(vib&&vib.getAttribute('aria-checked')!==String(P.vib)){vib.setAttribute('aria-checked',String(P.vib));vib.textContent=P.vib?'Ligada':'Desligada'}
    const muted=typeof musicVol6==='function'&&!musicVol6(),sfx=typeof vol5==='function'&&!vol5();
    const w=wanted(),g=MG.room&&MG.room.g;
    const txt=tabMuted()?'O áudio está ativo em outra aba.':muted?'A música deste aparelho está no mudo.':sfx?'Os sons do site estão desligados nas configurações.':!P.on?'A trilha está desligada.':w?`Tocando: ${THEMES[w.id].n}`:g&&OWN[g]?'Tocando a música da própria fase.':'Sem trilha agora.';
    set(note,'textContent',txt);set(un,'hidden',!muted);
  }
  function openPop(){
    const root=arcOpen()?document.getElementById('mgRoot'):vilaRoot();if(!root||document.getElementById('ostPop'))return;
    const p=document.createElement('div');p.id='ostPop';p.className='ost60';p.setAttribute('role','dialog');p.setAttribute('aria-label','Som do Arcade');
    p.innerHTML=`<div class="ost-row"><span id="ostOnL">Trilha do Arcade</span><button type="button" class="ost-sw" id="ostOn" role="switch" aria-labelledby="ostOnL" aria-checked="true">Ligada</button></div>
      <label class="ost-row ost-col" for="ostVol"><span>Volume da trilha</span><input type="range" id="ostVol" min="0" max="100" step="5" value="${P.vol}"></label>
      ${navigator.vibrate?'<div class="ost-row"><span id="ostVibL">Vibração nos botões</span><button type="button" class="ost-sw" id="ostVib" role="switch" aria-labelledby="ostVibL" aria-checked="true">Ligada</button></div>':''}
      <p class="ost-note" id="ostNote" role="status"></p>
      <button type="button" class="btn small" id="ostUnmute" hidden>Tirar a música do mudo</button>
      <p class="ost-sub">A música da mesa fica em silêncio enquanto o Arcade ou a Vila estão abertos, só neste aparelho. A call continua normal.</p>`;
    root.append(p);
    p.querySelector('#ostOn').onclick=()=>{set({on:!P.on})};
    p.querySelector('#ostVol').oninput=e=>set({vol:+e.target.value});
    const vib=p.querySelector('#ostVib');if(vib)vib.onclick=()=>set({vib:!P.vib});
    p.querySelector('#ostUnmute').onclick=()=>{if(typeof muteMusic6==='function')muteMusic6(false);sync()};
    document.getElementById('mgOst')?.setAttribute('aria-expanded','true');document.getElementById('vlOst')?.setAttribute('aria-expanded','true');
    paintPop();p.querySelector('#ostOn').focus({preventScroll:true});
  }
  function closePop(back){
    const p=document.getElementById('ostPop');if(!p)return false;p.remove();
    const b=document.getElementById('mgOst')||document.getElementById('vlOst');
    document.getElementById('vlOst')?.setAttribute('aria-expanded','false');
    if(b){b.setAttribute('aria-expanded','false');if(back)b.focus({preventScroll:true})}
    return true;
  }
  document.addEventListener('pointerdown',e=>{if(document.getElementById('ostPop')&&!e.target.closest?.('#ostPop,#mgOst,#vlOst'))closePop()},true);
  /* Esc com o painel aberto fecha só o painel */
  {const _back=mgBack;mgBack=function(){if(closePop(true))return;return _back.apply(this,arguments)}}
  function set(o){
    if(o.on!==undefined)P.on=!!o.on;
    if(o.vol!==undefined)P.vol=Math.max(0,Math.min(100,+o.vol||0));
    if(o.vib!==undefined)P.vib=!!o.vib;
    save();applyLevel();sync();
  }

  /* ---------- ligação com o Arcade ---------- */
  let rootObs=null;
  function watchRoot(root){
    if(rootObs)return;
    rootObs=new MutationObserver(()=>{ensureBtn();sync()});
    rootObs.observe(root,{attributes:true,attributeFilter:['class']});
    ensureBtn();sync();
  }
  const found=document.getElementById('mgRoot');
  if(found)watchRoot(found);
  else new MutationObserver((m,o)=>{const r=document.getElementById('mgRoot');if(r){o.disconnect();watchRoot(r)}}).observe(document.body,{childList:true});
  {const _t=mgTitle;mgTitle=function(){const out=_t.apply(this,arguments);queueMicrotask(()=>{try{if(arcOpen())sync()}catch(e){console.warn('[OST]',e)}});return out}}
  {const _o=mgShowOver;mgShowOver=function(){const out=_o.apply(this,arguments);try{sync()}catch(e){console.warn('[OST]',e)}return out}}
  window.addEventListener('tulpa:musicvol',()=>{applyLevel();paintBtn()});

  /* a Vila avisa quando abre, troca de cena ou fecha; o botão ♪ dela abre o mesmo painel */
  T3.ost={togglePop(){document.getElementById('ostPop')?closePop(true):openPop()},closePop,vilaOn,themes:THEMES,play:playTrack,stop:stopTrack,stage,schedule,scheduleStage,preRender,LG,chain,sync,set,level,wanted,
    prefs:()=>({...P}),
    state:()=>({open:arcOpen(),id:O.track&&O.track.id,fonte:O.track&&O.track.fonte,clima:O.track&&O.track.clima,idx:O.track?O.track.idx:0,start:O.track?O.track.start:0,gain:O.master?O.master.gain.value:null,level:level(),timer:!!O.timer}),
    /* registro dos instantes agendados, para medir a sincronia nos testes */
    /* o registro só existe no modo ao vivo */
    trace(on){O.log=on?[]:null;if(on&&O.track&&O.track.fonte!=='vivo')stopTrack(0)},traced:()=>O.log||[]};
})();
