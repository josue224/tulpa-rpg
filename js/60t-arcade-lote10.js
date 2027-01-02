/* ===================================================================
   TULPA · ARCADE · LOTE 10 — 🍲 TAVERNA DO PERSEUS e 👻 LABIRINTO DO VÉU
   ------------------------------------------------------------------
   (O js/60t-guia-mestre.js é outro arquivo: os dois não se conhecem.)
   Carregado pela QUEUE do js/60d, no fim da fila. IIFE: nenhum nome
   global novo (só T3.lote10, com as simulações puras usadas pelos testes).

   Os dois jogos rodam em passo fixo (1/120 s): as regras não dependem da
   taxa de quadros.

   Rede:
   - Taverna do Perseus (cooperativo, até 4): o anfitrião simula tudo.
     Convidados mandam comandos numerados ('dnc', reenviados até serem
     confirmados) e recebem o retrato ('dns').
   - Labirinto do Véu (duelo de pontos, até 6): cada aparelho joga o
     próprio labirinto com a mesma semente e relata os pontos ('pms' e o
     final 'pmf'); o anfitrião confere os relatos, publica o placar
     ('pmt') e é o único que chama C.finish.
   Nenhum dos dois tem informação oculta.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcLote10)return;
  window.__arcLote10=true;

  const DT=1/120;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const num=v=>Number(v)||0;
  const isInt=v=>Number.isInteger(v);
  /* sorteio com o estado guardado no próprio jogo (mesma semente, mesma partida) */
  function rnd(S){let a=(S.rs=(S.rs+0x6D2B79F5)>>>0);let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}

  /* ===================================================================
     👻 LABIRINTO DO VÉU — simulação pura (sem tela e sem rede)
     -------------------------------------------------------------------
     Grade 19 × 21. Cada labirinto é escrito pela metade esquerda
     (colunas 0 a 9) e espelhado, então a simetria é garantida.
     '#' parede · '.' orbe · 'o' Selo de Poder · ' ' corredor vazio ·
     '-' portão da cripta · 'G' dentro da cripta.
     =================================================================== */
  const PM=(()=>{
    const COLS=19,ROWS=21,TUN=9,DX=[0,1,0,-1],DY=[-1,0,1,0],CORNER=.36;
    const START=[9,15],GATE=[9,7],HOME=9,RELIC=[9,11];
    const MID=['####.#    ','####.# ##-','    .  #GG','####.# ###','####.#    '];
    const MAZES=[
      {id:'claustro',n:'Claustro Partido',acc:'#8f7bff',a:'#120d26',b:'#2b2156',
        top:['#o.......#','#.##.###.#','#.##.###.#','#.........','#.##.#.###','#....#.###'],
        bot:['####.#.###','#.........','#.##.###.#','#..#..... ','##.#.#.###','#....#...#','#.######.#','#o........']},
      {id:'cripta',n:'Cripta das Duas Naves',acc:'#43d6a0',a:'#06181a',b:'#123b36',
        top:['#o....#...','#.###.#.##','#.###.#.##','#.........','#.##.#.#.#','#....#.#.#'],
        bot:['####.#.###','#......###','#.#.##.###','#.#...... ','#.#.#.##.#','#o..#....#','#.#.#.##.#','#.........']},
      {id:'biblioteca',n:'Biblioteca Submersa',acc:'#4fb8ff',a:'#07111f',b:'#14304f',
        top:['#o..#.....','#.#.#.###.','#.#.#.###.','#.........','#.##.#.###','#....#.###'],
        bot:['####.#.###','#.........','#.#.#.##.#','#.#.#.... ','#.#.#.#.##','#.....#...','#.###.###.','#o........']},
      {id:'trono',n:'Trono do Esquecimento',acc:'#ff8a5c',a:'#1d0b10',b:'#47202a',
        top:['#o...#....','#.##.#.##.','#.##.#.##.','#.........','#.#.##.#.#','#......#.#'],
        bot:['####.#.###','#.........','#.###.##.#','#...#.... ','###.#.#.##','#o..#.#...','#.#.#.#.##','#.........']}
    ];
    const GHOSTS=[
      {id:'brasa',n:'Brasa',col:'#ff5348',way:'Perseguidor: vai direto em você.',corner:[17,-1]},
      {id:'agouro',n:'Agouro',col:'#ff86dc',way:'Emboscador: mira à sua frente.',corner:[1,-1]},
      {id:'delirio',n:'Delírio',col:'#ffb13d',way:'Errático: muda de ideia a toda hora.',corner:[17,21]},
      {id:'vigia',n:'Vigia',col:'#5ee07a',way:'Patrulheiro: guarda o canto e ataca de perto.',corner:[1,21]}
    ];
    const RELICS=[{n:'Lanterna',p:100,ico:'chama',col:'#ffd36b'},{n:'Ampulheta',p:300,ico:'ampulheta',col:'#7fe3ff'},{n:'Chave',p:500,ico:'chave',col:'#c9ced8'},{n:'Caldeirão',p:700,ico:'caldeirao',col:'#7dffa8'},{n:'Coroa',p:1000,ico:'coroa',col:'#ff9be0'}];

    const cache=[];
    function rows(i){
      const m=MAZES[i];
      return['##########',...m.top,...MID,...m.bot,'##########'].map(h=>h+[...h.slice(0,9)].reverse().join(''));
    }
    function parse(i){
      if(cache[i])return cache[i];
      const g=rows(i),M={i,d:MAZES[i],g,dist:null};
      /* distâncias até a saída da cripta: é por onde os olhos voltam */
      const dist=new Int16Array(COLS*ROWS).fill(-1),q=[GATE];dist[GATE[1]*COLS+GATE[0]]=0;
      while(q.length){const[c,r]=q.shift();for(let d=0;d<4;d++){const n=next(M,c,r,d);if(n&&dist[n[1]*COLS+n[0]]<0){dist[n[1]*COLS+n[0]]=dist[r*COLS+c]+1;q.push(n)}}}
      M.dist=dist;cache[i]=M;return M;
    }
    function at(M,c,r){
      if(r<0||r>=ROWS)return'#';
      if(c<0||c>=COLS){if(r!==TUN)return'#';c=(c+COLS)%COLS}
      return M.g[r][c];
    }
    const open=(M,c,r)=>{const k=at(M,c,r);return k!=='#'&&k!=='G'&&k!=='-'};
    function next(M,c,r,d){const a=c+DX[d],b=r+DY[d];return open(M,a,b)?[(a+COLS)%COLS,b]:null}

    /* problemas de um labirinto (lista vazia = bom). Os testes rodam isto em todos. */
    function validate(i){
      const M=parse(i),g=M.g,bad=[];
      if(g.length!==ROWS||g.some(l=>l.length!==COLS))return['tamanho'];
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(g[r][c]!==g[r][COLS-1-c])bad.push('assimétrico em '+c+','+r);
      if(!open(M,...START)||!open(M,...GATE)||!open(M,...RELIC))bad.push('início, portão ou relíquia fechados');
      const seen=new Set([START.join()]),q=[START];
      while(q.length){const[c,r]=q.shift();for(let d=0;d<4;d++){const n=next(M,c,r,d);if(n&&!seen.has(n.join())){seen.add(n.join());q.push(n)}}}
      let seals=0;const quad=new Set();
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        if(!open(M,c,r))continue;
        if(!seen.has(c+','+r))bad.push('inalcançável '+c+','+r);
        let n=0;for(let d=0;d<4;d++)if(next(M,c,r,d))n++;
        if(n<2)bad.push('beco '+c+','+r);
        if(open(M,c+1,r)&&open(M,c,r+1)&&open(M,c+1,r+1)&&c<COLS-1)bad.push('área aberta '+c+','+r);
        if(g[r][c]==='o'){seals++;quad.add((c<9?0:1)+','+(r<10?0:1))}
      }
      if(seals!==4||quad.size!==4)bad.push('precisa de um Selo em cada canto');
      if(!next(M,0,TUN,3)||!next(M,COLS-1,TUN,1))bad.push('túnel fechado');
      return bad;
    }

    const GSPD=[5.2,6,6.7,7.2],FRT=[9,7,5.5,4],FRMIN=[3,2.2,1.4,.9],SCAT=[1.25,1,.8,.6],WAVES=[7,20,7,20,5,20,5,1e9];
    const pspeed=S=>7+Math.min(1.6,S.level*.22)+(S.fr>0?.5:0);
    const gspeed=S=>Math.min(8.7,GSPD[S.gd]+S.level*.22);
    const frightTime=S=>Math.max(FRMIN[S.gd],FRT[S.gd]-S.level*.55);

    function create(o){
      const S={gd:clamp(o.gd|0,0,3),level:0,start:(o.start|0)%MAZES.length,seed:o.seed>>>0,rs:o.seed>>>0,lives:o.lives||3,cap:o.cap||16,
        score:0,t:0,extra:false,won:false,ev:[],st:{ghosts:0,best:0,relics:0,clears:0,tunnel:0,clean:0,cleanBest:0,seals:0}};
      load(S);return S;
    }
    function load(S){
      S.maze=(S.start+S.level)%MAZES.length;
      const M=parse(S.maze);
      /* o sorteio de cada labirinto depende só da semente e do número dele: no duelo, igual para todos */
      S.rs=(S.seed^Math.imul(S.level+1,0x9E3779B1))>>>0;
      S.d=[];S.left=0;
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=M.g[r][c],v=k==='.'?1:k==='o'?2:0;S.d.push(v);if(v)S.left++}
      S.total=S.left;S.relN=0;S.rel=null;S.lost=false;
      reset(S);S.pt=2.2;
    }
    function reset(S){
      S.p={x:START[0],y:START[1],dir:3,want:3,mv:false,ox:0,oy:0};
      const wait=Math.max(.35,1-S.level*.1);
      S.g=GHOSTS.map((q,i)=>({i,x:[9,9,8,10][i],y:i?HOME:GATE[1],dir:i?0:3,st:i?'house':'out',rel:[0,2,5.5,9][i]*wait,fr:false,mood:0,mt:0,wp:0}));
      S.mode='scatter';S.wi=0;S.wt=0;S.fr=0;S.combo=0;S.ph='ready';S.pt=1.6;
    }
    const near=(a,b)=>{let dx=Math.abs(a.x-b.x);if(dx>COLS/2)dx=COLS-dx;return Math.hypot(dx,a.y-b.y)};

    /* anda "dist" ladrilhos; a cada centro de ladrilho, choose(e,c,r) decide a direção */
    function advance(M,e,dist,choose){
      let guard=0;e.mv=false;
      while(dist>1e-9&&guard++<8){
        const c=Math.round(e.x),r=Math.round(e.y);
        if(Math.abs(e.x-c)<1e-6&&Math.abs(e.y-r)<1e-6){
          e.x=c;e.y=r;choose(e,(c+COLS)%COLS,r);
          if(e.dir<0||!open(M,c+DX[e.dir],r+DY[e.dir]))break;
        }
        const d=e.dir;if(d<0)break;
        const pos=DX[d]?e.x:e.y,s=DX[d]||DY[d],goal=s>0?Math.floor(pos+1e-6)+1:Math.ceil(pos-1e-6)-1;
        const step=Math.min(dist,Math.abs(goal-pos));
        if(DX[d])e.x+=s*step;else e.y+=s*step;
        dist-=step;e.mv=true;
        if(Math.abs((DX[d]?e.x:e.y)-goal)<1e-6){if(DX[d])e.x=goal;else e.y=goal}
        if(e.x<-.5){e.x+=COLS;e.warp=true}else if(e.x>COLS-.5){e.x-=COLS;e.warp=true}
        else if(e.x===-1)e.x=COLS-1;else if(e.x===COLS)e.x=0;
      }
    }
    /* curva suave: aceita a direção pedida um pouco antes ou um pouco depois da esquina */
    function turn(M,p){
      const w=p.want;if(w<0||w===p.dir)return;
      if((w+2)%4===p.dir){p.dir=w;return}
      if(!!DX[w]===!!DX[p.dir])return;
      const c=Math.round(p.x),r=Math.round(p.y),off=DX[p.dir]?p.x-c:p.y-r;
      if(Math.abs(off)<=CORNER&&open(M,c+DX[w],r+DY[w])){
        if(DX[p.dir]){p.ox+=p.x-c;p.x=c}else{p.oy+=p.y-r;p.y=r}
        p.x=(p.x+COLS)%COLS;p.dir=w;
      }
    }
    function movePlayer(S,M){
      const p=S.p;turn(M,p);p.warp=false;
      advance(M,p,pspeed(S)*DT,(e,c,r)=>{if(e.want>=0&&open(M,c+DX[e.want],r+DY[e.want]))e.dir=e.want});
      p.ox*=.9;p.oy*=.9;
      if(p.warp&&S.g.some(g=>g.st==='out'&&!g.fr&&near(g,p)<6)){S.st.tunnel++;S.ev.push({k:'tunnel'})}
    }
    function target(S,g){
      const p=S.p,q=GHOSTS[g.i];
      if(S.mode==='scatter')return q.corner;
      if(g.i===0)return[p.x,p.y];
      if(g.i===1)return[p.x+DX[p.dir]*4,p.y+DY[p.dir]*4];
      if(g.i===2)return g.mood<.55?[p.x,p.y]:g.mood<.78?[1,19]:[17,1];
      if(near(g,p)<6)return[p.x,p.y];
      const way=[[1,19],[8,19],[4,13],[1,15]];
      if(Math.hypot(g.x-way[g.wp][0],g.y-way[g.wp][1])<2)g.wp=(g.wp+1)%way.length;
      return way[g.wp];
    }
    function chooser(S,M){
      return(g,c,r)=>{
        if(g.st==='eyes'){
          if(c===GATE[0]&&r===GATE[1]){g.st='enter';g.dir=-1;return}
          let best=-1,bd=1e9;for(let d=0;d<4;d++){const n=next(M,c,r,d);if(!n)continue;const v=M.dist[n[1]*COLS+n[0]];if(v>=0&&v<bd){bd=v;best=d}}
          g.dir=best;return;
        }
        const opts=[0,3,2,1].filter(d=>open(M,c+DX[d],r+DY[d])&&(g.dir<0||d!==(g.dir+2)%4));
        if(!opts.length){g.dir=(g.dir+2)%4;return}
        if(opts.length===1){g.dir=opts[0];return}
        if(g.fr){g.dir=opts[Math.floor(rnd(S)*opts.length)];return}
        const t=target(S,g);let best=opts[0],bd=1e9;
        for(const d of opts){const v=(c+DX[d]-t[0])**2+(r+DY[d]-t[1])**2;if(v<bd){bd=v;best=d}}
        g.dir=best;
      };
    }
    function moveGhost(S,M,g,choose){
      if(g.i===2&&(g.mt-=DT)<=0){g.mood=rnd(S);g.mt=1.2+rnd(S)*1.8}
      if(g.st==='house'){g.rel-=DT;g.y=HOME+Math.sin((S.t+g.i)*5)*.16;if(g.rel<=0){g.st='leave';g.y=HOME}return}
      if(g.st==='leave'){
        const k=(g.fr?2.4:3.6)*DT;
        if(Math.abs(g.x-GATE[0])>1e-6){g.x+=clamp(GATE[0]-g.x,-k,k);g.dir=g.x<GATE[0]?1:3}
        else if(g.y>GATE[1]){g.x=GATE[0];g.y=Math.max(GATE[1],g.y-k);g.dir=0}
        else{g.y=GATE[1];g.st='out';g.dir=rnd(S)<.5?1:3}
        return;
      }
      if(g.st==='enter'){g.x=GATE[0];g.y=Math.min(HOME,g.y+8*DT);g.dir=2;if(g.y>=HOME){g.st='house';g.rel=1.1}return}
      let v=gspeed(S);
      if(g.st==='eyes')v=13;
      else{
        if(Math.round(g.y)===TUN&&(g.x<3.5||g.x>COLS-4.5))v*=.6;
        if(g.fr)v*=.55;else if(g.i===0&&S.left<S.total*.22)v+=.5;
      }
      advance(M,g,v*DT,choose);
    }
    const addScore=(S,n)=>{S.score+=n;if(!S.extra&&S.score>=10000){S.extra=true;S.lives++;S.ev.push({k:'life'})}};
    const reverse=S=>S.g.forEach(g=>{if(g.st==='out'&&g.dir>=0)g.dir=(g.dir+2)%4});

    /* um passo fixo; want = direção pedida (0 cima, 1 direita, 2 baixo, 3 esquerda) ou -1 */
    function step(S,want){
      if(S.ph==='over')return S;
      S.t+=DT;
      if(want>=0&&want<4)S.p.want=want;
      if(S.ph==='ready'){if((S.pt-=DT)<=0)S.ph='play';return S}
      if(S.ph==='die'){if((S.pt-=DT)<=0){if(S.lives<=0){S.ph='over';S.ev.push({k:'over'})}else reset(S)}return S}
      if(S.ph==='clear'){if((S.pt-=DT)<=0){if(S.level+1>=S.cap){S.ph='over';S.won=true;S.ev.push({k:'over'})}else{S.level++;load(S)}}return S}
      const M=parse(S.maze),p=S.p;
      /* ondas de Dispersão e Perseguição (param enquanto o Selo vale) */
      if(S.fr>0){if((S.fr-=DT)<=0){S.fr=0;S.combo=0;S.g.forEach(g=>g.fr=false)}}
      else{S.wt+=DT;if(S.wt>=WAVES[S.wi]*(S.mode==='scatter'?SCAT[S.gd]:1)){S.wi=Math.min(WAVES.length-1,S.wi+1);S.wt=0;S.mode=S.wi%2?'chase':'scatter';reverse(S);S.ev.push({k:'wave',m:S.mode})}}
      movePlayer(S,M);
      const c=(Math.round(p.x)+COLS)%COLS,r=Math.round(p.y),i=r*COLS+c;
      if(S.d[i]&&Math.abs(p.y-r)<.45){
        const seal=S.d[i]===2;S.d[i]=0;S.left--;addScore(S,seal?50:10);S.ev.push({k:seal?'seal':'orb',x:c,y:r});
        if(seal){S.st.seals++;S.fr=frightTime(S);S.combo=0;reverse(S);S.g.forEach(g=>{if(g.st!=='eyes'&&g.st!=='enter')g.fr=true})}
        const eaten=S.total-S.left;
        if(S.relN<2&&eaten>=S.total*(S.relN?.7:.3)){S.relN++;S.rel={t:9.5,k:Math.min(RELICS.length-1,S.level)};S.ev.push({k:'relicOn'})}
      }
      if(S.rel){
        if(Math.abs(p.x-RELIC[0])<.55&&Math.abs(p.y-RELIC[1])<.5){const q=RELICS[S.rel.k];addScore(S,q.p);S.st.relics++;S.ev.push({k:'relic',n:q.p,x:RELIC[0],y:RELIC[1]});S.rel=null}
        else if((S.rel.t-=DT)<=0)S.rel=null;
      }
      const choose=chooser(S,M);
      for(const g of S.g){
        moveGhost(S,M,g,choose);
        if((g.st!=='out'&&g.st!=='leave')||near(g,p)>=.68)continue;
        if(g.fr){
          const pts=200<<Math.min(3,S.combo);S.combo++;S.st.ghosts++;S.st.best=Math.max(S.st.best,S.combo);addScore(S,pts);
          g.fr=false;g.st=g.st==='leave'?'enter':'eyes';S.ev.push({k:'ghost',n:pts,x:g.x,y:g.y,i:g.i});
        }else{
          S.lives--;S.lost=true;S.st.clean=0;S.ph='die';S.pt=1.5;S.ev.push({k:'die',x:p.x,y:p.y,i:g.i});return S;
        }
      }
      if(!S.left){
        S.st.clears++;if(!S.lost){S.st.clean++;S.st.cleanBest=Math.max(S.st.cleanBest,S.st.clean)}else S.st.clean=0;
        addScore(S,500+S.level*250);S.ph='clear';S.pt=2.2;S.rel=null;S.ev.push({k:'clear',m:S.maze});
      }
      return S;
    }

    /* retrato compacto (Modo Espectador) e a volta dele para algo que se desenha */
    const r2=v=>Math.round(v*100)/100,STS=['house','leave','out','eyes','enter'];
    function pack(S){
      return{m:S.maze,lv:S.level,sc:S.score,li:S.lives,d:S.d.join(''),ph:S.ph,pt:r2(S.pt),fr:r2(S.fr),t:r2(S.t),rel:S.rel?[r2(S.rel.t),S.rel.k]:0,
        p:[r2(S.p.x),r2(S.p.y),S.p.dir,S.p.mv?1:0],g:S.g.map(g=>[r2(g.x),r2(g.y),g.dir,STS.indexOf(g.st),g.fr?1:0])};
    }
    function unpack(v){
      if(!v||!MAZES[v.m]||typeof v.d!=='string'||v.d.length!==COLS*ROWS||!Array.isArray(v.p)||!Array.isArray(v.g)||v.g.length!==4)return null;
      return{maze:v.m,level:num(v.lv),score:num(v.sc),lives:num(v.li),d:[...v.d].map(Number),ph:String(v.ph),pt:num(v.pt),fr:num(v.fr),t:num(v.t),combo:0,
        rel:Array.isArray(v.rel)?{t:num(v.rel[0]),k:clamp(v.rel[1]|0,0,RELICS.length-1)}:null,
        p:{x:num(v.p[0]),y:num(v.p[1]),dir:v.p[2]&3,mv:!!v.p[3],ox:0,oy:0},
        g:v.g.map((q,i)=>({i,x:num(q[0]),y:num(q[1]),dir:q[2]|0,st:STS[q[3]]||'house',fr:!!q[4]}))};
    }

    /* o que o anfitrião aceita de um relato: pontos e labirinto só sobem, e num ritmo possível */
    const maxScore=t=>6000+800*Math.max(0,t);
    function accept(prev,rep,elapsed,dt){
      const s=rep.s,l=rep.l,lv=rep.lv;
      if(!isInt(s)||!isInt(l)||!isInt(lv)||s<0||l<0||l>4||lv<0)return false;
      if(s<prev.s||lv<prev.lv)return false;
      if(s>maxScore(elapsed)||s-prev.s>7000+800*Math.max(0,dt))return false;
      return lv<=Math.floor(elapsed/14)+1;
    }
    return{COLS,ROWS,TUN,DX,DY,START,GATE,RELIC,MAZES,GHOSTS,RELICS,rows,parse,at,open,next,validate,create,step,load,pack,unpack,accept,maxScore,near,frightTime,pspeed,gspeed};
  })();

  /* ===================================================================
     🍲 TAVERNA DO PERSEUS — simulação pura (sem tela e sem rede)
     -------------------------------------------------------------------
     Cena lógica 480 × 640: balcão no alto, seis mesas no meio e a porta
     embaixo. Tudo o que muda a partida passa por cmd(), open() e buy().
     =================================================================== */
  const DN=(()=>{
    const W=480,H=640;
    const TABLES=[[130,214],[350,214],[130,346],[350,346],[130,478],[350,478]];
    const qpos=i=>[56+i*92,592],spos=i=>[58+i*73,96],tpos=i=>TABLES[i];
    const TYPES=[
      {id:'fantasma',n:'Fantasma',pat:1.15,pay:1,eat:1},
      {id:'vampiro',n:'Vampiro',pat:.85,pay:1.4,eat:1},
      {id:'lobisomem',n:'Lobisomem',pat:1,pay:1.1,eat:.6},
      {id:'bruxa',n:'Bruxa',pat:1,pay:1.2,eat:1.1},
      {id:'mumia',n:'Múmia',pat:1.35,pay:.95,eat:1.45},
      {id:'diabrete',n:'Diabrete',pat:.8,pay:1.2,eat:.7}
    ];
    const DISHES=[{n:'Caldo de Essência',col:'#7dffa8'},{n:'Poção Carmesim',col:'#ff5d73'},{n:'Torta Lunar',col:'#ffd36b'},{n:'Chá do Véu',col:'#b9a6ff'},{n:'Pudim Astral',col:'#7fe3ff'}];
    const DAYS=[
      {n:'Inauguração',sub:'Quatro mesas e fregueses sem pressa.',cust:6,gap:9,tables:4},
      {n:'Noite de Neblina',sub:'Mais gente na porta.',cust:8,gap:8.4,tables:4},
      {n:'Lua Crescente',sub:'Uma mesa a mais, e todas pedem junto.',cust:10,gap:7.6,tables:5},
      {n:'Sábado das Bruxas',sub:'Salão completo.',cust:12,gap:7,tables:6},
      {n:'Véspera do Eclipse',sub:'A noite mais cheia do ano.',cust:14,gap:6.4,tables:6}
    ];
    const UPS={
      pat:{n:'Patins afiados',d:'O Perseus patina mais depressa.',cost:[90,170,260],ico:'raio'},
      ban:{n:'Bandeja dupla',d:'Leva dois pratos de uma vez.',cost:[150],ico:'mais'},
      mes:{n:'Mesas melhores',d:'Quem está sentado espera mais.',cost:[110,200],ico:'escudo'},
      mus:{n:'Vitrola do Véu',d:'A música acalma a casa toda.',cost:[100,190],ico:'nota'},
      coz:{n:'Fogão de brasa',d:'Os pratos saem mais cedo.',cost:[90,170],ico:'chama'}
    };
    const PAT=[.74,1,1.18,1.34],GAP=[1.16,1,.92,.86],PER=[20,25,28,30],QMAX=5,SLOTS=6,QLEN=7,SPEED=205,DAYCAP=30,STAR=[1,1.2,1.4];
    const cap=S=>1+(S.up.ban|0);
    const speed=S=>SPEED*(1+.2*(S.up.pat|0));
    const crew=S=>S.w.filter(w=>!w.gone).length;
    const mkTables=()=>TABLES.map(()=>({st:'free',c:null,t:0,coins:0}));

    function dayDef(S){
      if(S.mode==='camp')return DAYS[S.day];
      const n=S.day;
      return{n:'Noite sem fim '+(n+1),sub:'Cada noite mais cheia que a anterior.',cust:Math.min(20,7+n*2),gap:Math.max(5,8.8-n*.45),tables:Math.min(6,4+Math.floor((n+1)/2))};
    }
    function plan(S){
      const d=dayDef(S),k=1+.5*(Math.max(1,crew(S))-1);
      S.nt=S.w.length>1?6:d.tables;S.n=Math.round(d.cust*k);S.gap=d.gap*GAP[S.gd]/k;
      const per=PER[S.gd]+(S.mode==='inf'?Math.min(7,S.day*.7):0);
      S.goal=Math.round(S.n*per/5)*5;S.limit=Math.round(S.n*S.gap+62);
    }
    function create(o){
      const S={mode:o.mode==='inf'?'inf':'camp',day:clamp(o.day|0,0,DAYS.length-1),gd:clamp(o.gd|0,0,3),rs:o.seed>>>0,
        up:{pat:0,ban:0,mes:0,mus:0,coz:0},wallet:Math.max(0,o.wallet|0),total:0,passed:0,shopMax:o.shopMax||0,
        w:(o.waiters||['solo']).map((u,i)=>({u,x:200+i*60,y:150,q:[],tray:[],act:0,face:1,mv:false,gone:false,maxQ:0})),
        nid:1,qid:1,eid:0,ev:[],bestCombo:0,lostAll:0,servedAll:0,win:false,stars:0};
      if(S.mode==='inf')S.day=0;
      for(const k in UPS)S.up[k]=clamp((o.up&&o.up[k])|0,0,UPS[k].cost.length);
      night(S,!!o.shop);return S;
    }
    function night(S,shop){
      plan(S);
      S.ph=shop?'shop':'open';S.pt=0;S.t=0;S.shopT=S.shopMax;
      S.earned=0;S.spawned=0;S.spawnT=.6;S.queue=[];S.tables=mkTables();S.kitchen=[];S.counter=Array(SLOTS).fill(null);S.combo=0;S.lost=0;S.served=0;
      S.w.forEach((w,i)=>{w.q=[];w.tray=[];w.act=0;w.x=200+i*60;w.y=150;w.mv=false});
    }
    function emit(S,k,x,y,txt,w){S.ev.push({id:++S.eid,k,x:Math.round(x||0),y:Math.round(y||0),txt:txt||'',w:w??-1});if(S.ev.length>12)S.ev.splice(0,S.ev.length-12)}

    function buy(S,k){
      const u=UPS[k];if(!u||S.ph!=='shop')return false;
      const lv=S.up[k]|0,cost=u.cost[lv];if(cost===undefined||S.wallet<cost)return false;
      S.wallet-=cost;S.up[k]=lv+1;emit(S,'buy',W/2,H/2,u.n);return true;
    }
    function start(S){if(S.ph!=='shop')return false;S.ph='open';S.t=0;emit(S,'open',W/2,H/2);return true}

    const findDish=(S,id)=>S.counter.findIndex(d=>d&&d.id===id);
    /* comandos de um garçom. Nada aqui confia no que vem de fora */
    function cmd(S,wi,c){
      const w=S.w[wi];if(!w||w.gone||!c||S.ph!=='open')return false;
      if(c.op==='seat'){
        if(!isInt(c.c)||!isInt(c.t)||c.t<0||c.t>=S.nt||S.tables[c.t].st!=='free')return false;
        const i=S.queue.findIndex(q=>q.id===c.c);if(i<0)return false;
        const cu=S.queue.splice(i,1)[0];cu.h=Math.min(5,cu.h+.8);
        S.tables[c.t]={st:'seating',c:cu,t:.55,coins:0,from:i};emit(S,'seat',...tpos(c.t),'',wi);return true;
      }
      if(c.op==='go'){
        if((c.k!=='t'&&c.k!=='d')||!isInt(c.i))return false;
        if(c.k==='t'&&(c.i<0||c.i>=S.nt))return false;
        if(c.k==='d'&&(findDish(S,c.i)<0||w.q.some(q=>q.k==='d'&&q.i===c.i)))return false;
        const last=w.q[w.q.length-1];
        if(w.q.length>=QLEN){emit(S,'full',w.x,w.y,'A fila está cheia',wi);return false}
        if(last&&last.k===c.k&&last.i===c.i)return false;
        w.q.push({id:S.qid++,k:c.k,i:c.i});w.maxQ=Math.max(w.maxQ,w.q.length);return true;
      }
      if(c.op==='cancel'){const i=w.q.findIndex(q=>q.id===c.q);if(i<0)return false;w.q.splice(i,1);if(!i)w.act=0;return true}
      if(c.op==='clear'){w.q=[];w.act=0;return true}
      return false;
    }
    function leave(S,wi){
      const w=S.w[wi];if(!w||w.gone)return;w.gone=true;
      /* os pratos que ele levava voltam para a cozinha */
      w.tray.forEach(d=>S.kitchen.push({...d,t:.5}));w.tray=[];w.q=[];
    }
    function drop(S,cid){
      S.kitchen=S.kitchen.filter(d=>d.cid!==cid);
      S.counter=S.counter.map(d=>d&&d.cid===cid?null:d);
      S.w.forEach(w=>w.tray=w.tray.filter(d=>d.cid!==cid));
    }
    function angry(S,x,y){S.lost++;S.lostAll++;S.combo=0;emit(S,'angry',x,y,'Foi embora')}

    function serve(S,wi,w,it){
      if(it.k==='d'){
        const i=findDish(S,it.i);if(i<0)return;
        if(w.tray.length>=cap(S)){emit(S,'full',w.x,w.y,'Bandeja cheia',wi);return}
        w.tray.push(S.counter[i]);S.counter[i]=null;emit(S,'pick',...spos(i),'',wi);return;
      }
      const T=S.tables[it.i],[X,Y]=tpos(it.i),c=T.c;
      if(T.st==='order'){
        T.st='wait';c.h=Math.min(5,c.h+1);
        S.kitchen.push({id:S.nid++,cid:c.id,dish:c.dish,t:(4.6+rnd(S)*1.8)*(1-.2*(S.up.coz|0))});
        emit(S,'order',X,Y,'Pedido anotado',wi);
      }else if(T.st==='wait'){
        const i=w.tray.findIndex(d=>d.cid===c.id);
        if(i<0){emit(S,'no',X,Y,'Pegue o prato no balcão',wi);return}
        w.tray.splice(i,1);
        const fast=c.h>=3.1;S.combo=fast?S.combo+1:0;S.bestCombo=Math.max(S.bestCombo,S.combo);
        c.bonus=fast?Math.min(20,4*(S.combo-1)):0;c.h=Math.min(5,c.h+.5);
        T.st='eat';T.t=6*TYPES[c.type].eat;emit(S,'deliver',X,Y,S.combo>1?'Combo ×'+S.combo:fast?'Entrega rápida':'Servido',wi);
      }else if(T.st==='dirty'){
        S.earned+=T.coins;S.total+=T.coins;emit(S,'coin',X,Y,'+'+T.coins,wi);S.tables[it.i]={st:'free',c:null,t:0,coins:0};
      }else if(T.st==='eat')emit(S,'no',X,Y,'Ainda comendo',wi);
    }
    function moveWaiter(S,wi,w){
      w.mv=false;if(w.gone)return;
      const it=w.q[0];if(!it){w.act=0;return}
      let tx,ty;
      if(it.k==='d'){const i=findDish(S,it.i);if(i<0){w.q.shift();w.act=0;return}[tx,ty]=spos(i);ty+=56}
      else{[tx,ty]=tpos(it.i);ty+=52}
      const dx=tx-w.x,dy=ty-w.y,d=Math.hypot(dx,dy),k=speed(S)*DT;
      if(d>k){w.x+=dx/d*k;w.y+=dy/d*k;w.mv=true;if(Math.abs(dx)>2)w.face=dx<0?-1:1;w.act=0;return}
      w.x=tx;w.y=ty;
      /* freguês ainda se acomodando: o Perseus espera ao lado da mesa */
      if(it.k==='t'){const s=S.tables[it.i].st;if(s==='seating'||s==='read')return}
      if((w.act+=DT)>=.28){w.act=0;w.q.shift();serve(S,wi,w,it)}
    }
    function endDay(S){
      S.ph='end';S.pt=2.4;S.win=S.earned>=S.goal;
      S.stars=S.win?STAR.filter(k=>S.earned>=S.goal*k).length:0;
      S.wallet+=S.win?S.earned:Math.floor(S.earned/2);
      S.w.forEach(w=>{w.q=[];w.mv=false});emit(S,S.win?'win':'lose',W/2,H/2);
    }
    function step(S){
      if(S.ph==='over')return S;
      if(S.ph==='shop'){if(S.shopMax&&(S.shopT-=DT)<=0)start(S);return S}
      if(S.ph==='end'){
        if((S.pt-=DT)>0)return S;
        if(S.mode==='inf'&&S.win&&S.day+1<DAYCAP){S.passed++;S.day++;night(S,true)}
        else{if(S.mode==='inf'&&S.win)S.passed++;S.ph='over';emit(S,'over',0,0)}
        return S;
      }
      S.t+=DT;
      const pd=PAT[S.gd],mus=1-.11*(S.up.mus|0),mes=1-.13*(S.up.mes|0);
      if(S.spawned<S.n&&S.queue.length<QMAX&&(S.spawnT-=DT)<=0){
        const type=Math.floor(rnd(S)*TYPES.length);
        S.queue.push({id:S.nid++,type,dish:Math.floor(rnd(S)*DISHES.length),h:5,bonus:0});
        S.spawned++;S.spawnT=S.gap*(.85+rnd(S)*.3);emit(S,'door',...qpos(S.queue.length-1));
      }
      for(let i=S.queue.length-1;i>=0;i--){
        const c=S.queue[i];c.h-=DT*.115*pd*mus/TYPES[c.type].pat;
        if(c.h<=0){S.queue.splice(i,1);angry(S,...qpos(i))}
      }
      for(let i=0;i<S.nt;i++){
        const T=S.tables[i],c=T.c;
        if(T.st==='seating'){if((T.t-=DT)<=0){T.st='read';T.t=1.8}}
        else if(T.st==='read'){if((T.t-=DT)<=0){T.st='order';emit(S,'ready',...tpos(i))}}
        else if(T.st==='order'||T.st==='wait'){
          c.h-=DT*(T.st==='order'?.15:.105)*pd*mus*mes/TYPES[c.type].pat;
          if(c.h<=0){drop(S,c.id);angry(S,...tpos(i));S.tables[i]={st:'free',c:null,t:0,coins:0}}
        }else if(T.st==='eat'){
          if((T.t-=DT)<=0){T.coins=Math.round(20*TYPES[c.type].pay+12*clamp(c.h,0,5)/5)+(c.bonus|0);T.st='dirty';T.c=null;S.served++;S.servedAll++;emit(S,'paid',...tpos(i))}
        }
      }
      for(let i=0;i<S.kitchen.length;i++){
        const d=S.kitchen[i];if((d.t-=DT)>0)continue;
        const s=S.counter.indexOf(null);if(s<0)continue;
        S.counter[s]={id:d.id,cid:d.cid,dish:d.dish};S.kitchen.splice(i--,1);emit(S,'bell',...spos(s));
      }
      S.w.forEach((w,i)=>moveWaiter(S,i,w));
      if((S.spawned>=S.n&&!S.queue.length&&S.tables.every(T=>T.st==='free'))||S.t>=S.limit)endDay(S);
      return S;
    }
    /* onde está o cliente de um prato (índice da mesa ou -1) */
    const tableOf=(S,cid)=>S.tables.findIndex(T=>T.c&&T.c.id===cid);
    return{W,H,TABLES,TYPES,DISHES,DAYS,UPS,QMAX,SLOTS,QLEN,STAR,DAYCAP,qpos,spos,tpos,create,step,cmd,buy,start,leave,night,plan,cap,speed,tableOf,findDish,dayDef};
  })();

  /* ===================================================================
     peças comuns dos dois jogos
     =================================================================== */
  const NOW=()=>mgNow();
  const GI=gd=>GD12[gd]??1;
  const progress=(group,fn)=>progPut38(o=>{o[group]=o[group]||{};fn(o[group])});
  const pg=group=>prog38()[group]||{};
  const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
  const fmt=n=>Math.round(n).toLocaleString('pt-BR');

  /* relógio em passo fixo: o jogo anda no tempo real, não na taxa de quadros */
  function fixedClock(tick,maxGap=.25){
    let last=performance.now(),acc=0;
    return{
      run(cap=maxGap){
        const now=performance.now();acc+=Math.min(cap,Math.max(0,(now-last)/1000));last=now;
        let n=0;while(acc>=DT&&n<240){acc-=DT;n++;tick()}
        return n;
      },
      hold(){last=performance.now();acc=0},
      idle:()=>performance.now()-last
    };
  }
  /* o aparelho segue a partida mesmo com a aba em segundo plano (sem rAF) */
  function keepAlive(inst,clock,tick){
    const iv=setInterval(()=>{
      if(MG.g!==inst){clearInterval(iv);return}
      if(!MG.over&&!MG.holdAt&&clock.idle()>600)try{clock.run(1.2);tick()}catch(e){console.warn('[T12] jogo (2º plano)',e)}
    },250);
    return{stop(){clearInterval(iv)}};
  }
  function dress(cls){
    const game=document.querySelector('#mgMain .mg-game');if(!game)return null;
    game.classList.add('l10',cls);game.querySelector('.mg-rot')?.remove();
    return game;
  }
  const text=(G,x,s,X,Y,o)=>G.hud.text(x,s,X,Y,{al:'center',...o});

  /* ===================================================================
     👻 LABIRINTO DO VÉU — arte
     =================================================================== */
  const T=24,PMW=PM.COLS*T,PMH=PM.ROWS*T;
  function pmArt(){
    const G=window.GFX60;
    const maze=i=>G.bake('l10:pm:maze:'+i,PMW,PMH,(g,w,h,r)=>{
      const M=PM.parse(i),th=M.d,gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,th.a);gr.addColorStop(1,'#05030a');g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(let n=0;n<26;n++){g.globalAlpha=.05+r()*.06;G.icon(g,G.sigils[(r()*5)|0],r()*w,r()*h,16+r()*26,th.acc)}g.globalAlpha=1;
      const wall=(c,y)=>c>=0&&c<PM.COLS&&y>=0&&y<PM.ROWS&&M.g[y][c]==='#';
      for(let y=0;y<PM.ROWS;y++)for(let c=0;c<PM.COLS;c++){
        if(!wall(c,y))continue;
        const X=c*T,Y=y*T;g.fillStyle=th.b;g.fillRect(X,Y,T,T);
        g.fillStyle='rgba(255,255,255,.05)';g.fillRect(X+3+r()*10,Y+3+r()*12,5+r()*6,2);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(X+3+r()*10,Y+4+r()*14,4+r()*8,2);
      }
      /* contorno aceso onde a parede encontra o corredor */
      g.strokeStyle=th.acc;g.lineWidth=2.5;g.lineCap='round';g.beginPath();
      for(let y=0;y<PM.ROWS;y++)for(let c=0;c<PM.COLS;c++){
        if(!wall(c,y))continue;
        const X=c*T,Y=y*T,free=(a,b)=>a>=0&&a<PM.COLS&&b>=0&&b<PM.ROWS&&M.g[b][a]!=='#';
        if(free(c,y-1)){g.moveTo(X+1,Y+2);g.lineTo(X+T-1,Y+2)}
        if(free(c,y+1)){g.moveTo(X+1,Y+T-2);g.lineTo(X+T-1,Y+T-2)}
        if(free(c-1,y)){g.moveTo(X+2,Y+1);g.lineTo(X+2,Y+T-1)}
        if(free(c+1,y)){g.moveTo(X+T-2,Y+1);g.lineTo(X+T-2,Y+T-1)}
      }
      g.stroke();
      /* cripta dos espectros e bocas dos túneis */
      g.fillStyle='rgba(0,0,0,.5)';g.fillRect(8*T,9*T,3*T,T);g.fillStyle='#ff9be0';g.fillRect(9*T,8*T+T/2-2,T,4);
      [0,PMW].forEach(X=>{const q=g.createRadialGradient(X,9.5*T,2,X,9.5*T,38);q.addColorStop(0,G.rgba(th.acc,.55));q.addColorStop(1,G.rgba(th.acc,0));g.fillStyle=q;g.fillRect(X-38,9*T,76,T)});
    },{s:2});
    /* espectro: capuz flutuante; cada um tem a própria coroa e o próprio olhar */
    const body=(key,col,kind,frame)=>G.bake(`l10:pm:g:${key}:${frame}`,32,34,g=>{
      const cx=16;
      g.beginPath();g.moveTo(3,30);g.lineTo(3,16);
      if(kind==='brasa'){g.quadraticCurveTo(3,7,7,2);g.quadraticCurveTo(9,7,12,6);g.quadraticCurveTo(14,2,16,1);g.quadraticCurveTo(19,6,21,6);g.quadraticCurveTo(24,4,25,2);g.quadraticCurveTo(29,8,29,16)}
      else if(kind==='agouro'){g.quadraticCurveTo(4,8,14,5);g.lineTo(23,0);g.lineTo(21,6);g.quadraticCurveTo(29,9,29,16)}
      else if(kind==='delirio'){g.bezierCurveTo(1,2,20,-2,22,4);g.bezierCurveTo(30,4,30,10,29,16)}
      else{g.lineTo(3,9);g.quadraticCurveTo(16,-1,29,9);g.lineTo(29,16)}
      g.lineTo(29,30);
      for(let n=0;n<4;n++){const a=29-n*6.5;g.quadraticCurveTo(a-3.25,(n+frame)%2?25:34,a-6.5,30)}
      g.closePath();
      const q=g.createLinearGradient(0,0,0,32);q.addColorStop(0,G.shade(col,.35));q.addColorStop(1,G.shade(col,-.28));g.fillStyle=q;g.fill();g.strokeStyle='#12061c';g.lineWidth=1.6;g.stroke();
      g.fillStyle='rgba(18,6,28,.75)';g.beginPath();g.ellipse(cx,16,10.5,7.5,0,0,7);g.fill();
    },{s:2.5});
    return{maze,body};
  }
  const FRIGHT='#2f55e8';
  function drawGhost(G,x,art,g,S,now){
    const q=PM.GHOSTS[g.i],X=g.x*T+T/2,Y=g.y*T+T/2,still=G.reduced(),frame=still?0:Math.floor(now/160)%2;
    const gone=g.st==='eyes'||g.st==='enter',flash=g.fr&&S.fr<2&&Math.floor(S.fr*6)%2===0,d=g.dir<0?2:g.dir;
    if(!gone){
      const col=g.fr?(flash?'#f2efff':FRIGHT):q.col;
      G.glow(x,X,Y,24,col,.34);
      const k=g.fr?(flash?'pisca':'medo'):q.id;if(!T3.labirintoArte?.corpo(x,k,frame,X,Y))G.draw(x,art.body(k,col,q.id,frame),X,Y-1,{w:30,h:32});
    }
    if(g.fr&&!gone){
      x.fillStyle=flash?'#b01030':'#fff';x.fillRect(X-6,Y-4,3.5,3.5);x.fillRect(X+2.5,Y-4,3.5,3.5);
      x.strokeStyle=x.fillStyle;x.lineWidth=1.6;x.beginPath();x.moveTo(X-7,Y+4);for(let n=0;n<4;n++)x.lineTo(X-7+(n+.5)*3.5,Y+(n%2?5:2));x.lineTo(X+7,Y+4);x.stroke();
      return;
    }
    const lx=PM.DX[d]*1.8,ly=PM.DY[d]*1.8;
    if(q.id==='vigia'){x.fillStyle='#fff';x.beginPath();x.ellipse(X,Y-2,6,5.5,0,0,7);x.fill();x.fillStyle='#12061c';x.beginPath();x.arc(X+lx*1.3,Y-2+ly*1.3,2.8,0,7);x.fill()}
    else[-4.6,4.6].forEach((o,n)=>{
      const rr=q.id==='delirio'&&n?4.6:3.7;x.fillStyle='#fff';x.beginPath();x.ellipse(X+o,Y-2,rr,rr+.8,0,0,7);x.fill();
      x.fillStyle='#12061c';x.beginPath();x.arc(X+o+lx,Y-2+ly,q.id==='brasa'?2.2:1.9,0,7);x.fill();
      if(q.id==='brasa'){x.strokeStyle='#12061c';x.lineWidth=2;x.beginPath();x.moveTo(X+o-(n?-3.6:3.6),Y-8);x.lineTo(X+o+(n?-3.6:3.6),Y-5);x.stroke()}
    });
    if(gone)G.glow(x,X,Y,16,q.col,.5);
  }
  /* desenha um labirinto a partir do estado (o próprio ou o retrato de quem se assiste) */
  function drawMaze(x,S,art,me,fx){
    const G=window.GFX60,now=performance.now(),still=G.reduced(),M=PM.parse(S.maze),th=M.d;
    const AR=T3.labirintoArte;if(!AR?.fundo(x,S.maze,PMW,PMH))G.draw(x,art.maze(S.maze),PMW/2,PMH/2,{w:PMW,h:PMH});
    if(S.ph==='clear'&&!still&&Math.floor(S.pt*5)%2){x.fillStyle=G.rgba(th.acc,.16);x.fillRect(0,0,PMW,PMH)}
    x.fillStyle='#fff3cf';
    for(let r=0;r<PM.ROWS;r++)for(let c=0;c<PM.COLS;c++){
      const v=S.d[r*PM.COLS+c];if(!v)continue;const X=c*T+T/2,Y=r*T+T/2;
      if(v===1){x.fillStyle='#fff3cf';x.beginPath();x.arc(X,Y,2.7,0,7);x.fill()}
      else{const k=still?1:1+Math.sin(now/170)*.13;G.glow(x,X,Y,20*k,'#ffd36b',.7);if(AR?.selo(x,X,Y,k*.92))continue;x.fillStyle='#ffd36b';x.beginPath();x.arc(X,Y,8*k,0,7);x.fill();G.icon(x,'brilho',X,Y,11*k,'#3a2400')}
    }
    if(S.rel){const q=PM.RELICS[S.rel.k],X=PM.RELIC[0]*T+T/2,Y=PM.RELIC[1]*T+T/2,bob=still?0:Math.sin(now/200)*2;
      G.glow(x,X,Y,28,q.col,.8);if(!AR?.reliquia(x,S.rel.k,X,Y+bob)){x.fillStyle='#1a0f24';x.beginPath();x.arc(X,Y+bob,11.5,0,7);x.fill();x.strokeStyle=q.col;x.lineWidth=2;x.stroke();G.icon(x,q.ico,X,Y+bob,15,q.col)}}
    const p=S.p,PX=(p.x+(p.ox||0))*T+T/2,PY=(p.y+(p.oy||0))*T+T/2,dying=S.ph==='die';
    if(S.ph!=='clear'){
      const k=dying?clamp(S.pt/1.5,0,1):1;
      G.glow(x,PX,PY,30,mgCol(me.c),.55);
      x.save();x.translate(PX,PY);if(dying&&!still)x.rotate((1-k)*9);x.scale(k,k);
      const bob=p.mv&&!still?Math.sin(now/55)*1.4:0;
      mgCat(x,me.c,0,bob-1,31,'',{flip:p.dir===3});
      x.restore();
      /* seta mostrando para onde o gato vai */
      if(!dying){const a=PX+PM.DX[p.dir]*17,b=PY+PM.DY[p.dir]*17,an=Math.atan2(PM.DY[p.dir],PM.DX[p.dir]);x.save();x.translate(a,b);x.rotate(an);x.fillStyle='#fff';x.strokeStyle='rgba(8,4,14,.9)';x.lineWidth=2;x.beginPath();x.moveTo(4,0);x.lineTo(-3,-4.5);x.lineTo(-3,4.5);x.closePath();x.stroke();x.fill();x.restore()}
    }
    if(!dying&&S.ph!=='clear')for(const g of S.g)drawGhost(G,x,art,g,S,now);
    if(fx)for(let i=fx.length-1;i>=0;i--){const f=fx[i],k=(now-f.at)/1100;if(k>=1){fx.splice(i,1);continue}text(G,x,f.txt,f.x*T+T/2,f.y*T+T/2-(still?0:k*22),{size:17,min:11,col:f.col})}
    G.vignette(x,PMW,PMH,{a:.18});
  }

  /* ===================================================================
     👻 LABIRINTO DO VÉU — partida
     =================================================================== */
  const PM_DUR=[120,180,300],PM_LIVES=[5,3,3,2],PM_CAP=16,PM_SILENT=12000;
  const PM_KEYS={ArrowUp:0,KeyW:0,ArrowRight:1,KeyD:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3};
  const pmUnlocked=()=>{const d=pg('pm').done||{};let n=0;while(n<PM.MAZES.length-1&&d[PM.MAZES[n].id])n++;return n};

  function pacman(C){
    const G=window.GFX60,o=C.room.opt||{},multi=!!C.net,host=!!C.host,gid=C.t0,gd=GI(C.gd);
    const dur=PM_DUR[clamp(Math.floor(num(o.d)),0,2)],startMaze=multi?0:clamp(Math.floor(num(o.lv)),0,pmUnlocked());
    const S=PM.create({seed:C.seed,gd,start:startMaze,lives:multi?3:PM_LIVES[gd],cap:multi?60:PM_CAP});
    const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0};
    const L={held:[],want:-1,swipe:null,fx:[],msg:'',msgAt:0,done:false,over:false,left:dur,seq:0,rep:0,reported:0,acked:false,pubAt:0,reject:0,steps:0,out:null};
    const gh={},tab={};
    if(multi)C.players.forEach(p=>{tab[p.u]={u:p.u,n:p.n,c:p.c,s:0,l:3,lv:0,at:performance.now(),out:false,final:false,gone:false};gh[p.u]={s:0,dead:false}});
    const art=pmArt(),game=dress('l10-pm'),SOM=T3.labirintoArte?.cria(S.maze)||null;
    G.skin({acc:PM.MAZES[S.maze].acc});
    let inst=null,alive=null;
    const elapsed=()=>Math.max(0,(NOW()-C.t0)/1000);

    function press(d){L.held=L.held.filter(v=>v!==d);L.held.push(d);L.want=d}
    function release(d){L.held=L.held.filter(v=>v!==d);if(L.held.length)L.want=L.held[L.held.length-1]}
    const drop=()=>{L.held=[];L.swipe=null};
    const gone=()=>{if(MG.g!==inst){window.removeEventListener('blur',gone);document.removeEventListener('visibilitychange',gone);return}drop()};
    window.addEventListener('blur',gone);document.addEventListener('visibilitychange',gone);

    function say(m){L.msg=m;L.msgAt=performance.now()}
    function events(){
      for(const e of S.ev){
        SOM?.evento(e);
        const X=num(e.x)*T+T/2,Y=num(e.y)*T+T/2;
        if(e.k==='orb'){if(!(S.left%3))SOM||GFX60.som('jg_tecla','click')}
        else if(e.k==='seal'){SOM||GFX60.som('jg_poder','activate');G.emit('brilho',X,Y,{col:'#ffd36b',amount:1.2})}
        else if(e.k==='ghost'){SOM||GFX60.som('jg_estoura','mgCoin');G.impact(X,Y,{col:PM.GHOSTS[e.i].col,force:.7});L.fx.push({x:e.x,y:e.y,txt:String(e.n),col:'#9fe8ff',at:performance.now()})}
        else if(e.k==='relicOn')SOM||GFX60.som('jg_aviso','confirm');
        else if(e.k==='relic'){SOM||GFX60.som('jg_linha','mgCoin');G.emit('coleta',X,Y,{col:'#ffd36b'});L.fx.push({x:e.x,y:e.y,txt:'+'+e.n,col:'#ffd36b',at:performance.now()})}
        else if(e.k==='die'){SOM||GFX60.som('jg_morte','mgLose');G.impact(X,Y,{col:PM.GHOSTS[e.i].col,force:1.3});say(`${PM.GHOSTS[e.i].n} te alcançou`)}
        else if(e.k==='life'){SOM||GFX60.som('cura','mgWin');say('Vida extra aos 10.000 pontos')}
        else if(e.k==='clear'){SOM||GFX60.som('jg_fase','mgWin');G.emit('confete',PMW/2,PMH*.4,{amount:1});progress('pm',q=>{q.done=q.done||{};q.done[PM.MAZES[e.m].id]=1})}
      }
      S.ev.length=0;
    }

    /* ---------- fim ---------- */
    function result(){return{score:S.score,clears:S.st.clears,best:S.st.best,relics:S.st.relics,tunnel:S.st.tunnel,clean:S.st.cleanBest,multi,won:S.won}}
    function finishSolo(){
      if(L.over)return;L.over=true;L.out=result();
      C.finish({title:S.won?'Você atravessou todos os labirintos!':'Os espectros venceram',unit:'pts',l10:{g:'pacman',...L.out},
        rows:[{u:C.me,n:me.n,c:me.c,s:S.score,w:S.st.clears>0}],
        html:`<ul class="r38-l"><li>🌀 Labirintos vencidos: <b>${S.st.clears}</b></li><li>👻 Espectros banidos: <b>${S.st.ghosts}</b></li><li>🏺 Relíquias: <b>${S.st.relics}</b></li></ul>`});
    }
    function myEnd(why){
      if(L.done)return;L.done=true;L.why=why;drop();
      if(!multi){finishSolo();return}
      if(why==='vidas')toast('Sem vidas: assista os outros até o tempo acabar.');
      if(host){const t=tab[C.me];Object.assign(t,{s:S.score,l:Math.max(0,S.lives),lv:S.level,out:true,final:true});gh[C.me]={s:S.score,dead:true}}
      else report(true);
    }
    function finishDuel(){
      if(L.over||!host)return;L.over=true;publish(true,'over');
      const list=Object.values(tab).sort((a,b)=>b.s-a.s),top=list[0]?.s||0;
      const rows=list.map(t=>({u:t.u,n:t.n,c:t.c,s:t.s,w:top>0&&t.s===top}));
      const wins=rows.filter(r=>r.w);
      C.finish({title:!wins.length?'Ninguém pontuou':wins.length>1?'Empate no Véu':`${wins[0].n} venceu o duelo`,unit:'pts',rows,l10:{g:'pacman',multi:true,duel:true}});
    }

    /* ---------- rede ---------- */
    function report(final){
      if(!multi||host||L.over)return;
      const t=performance.now();if(!final&&t-L.rep<200)return;L.rep=t;
      C.send(final?'pmf':'pms',{gid,n:++L.seq,s:S.score,l:Math.max(0,S.lives),lv:S.level});
    }
    function publish(force,ph='play'){
      if(!multi||!host)return;
      const t=performance.now();if(!force&&t-L.pubAt<350)return;L.pubAt=t;
      C.send('pmt',{gid,t0:C.t0,seed:C.seed,ph,n:++L.seq,left:Math.round(L.left*10)/10,tab:Object.values(tab).map(q=>[q.u,q.s,q.l,q.lv,q.out?1:0,q.final?1:0])});
    }
    function take(p,final){
      const q=tab[p.from];
      if(!q||p.from===C.me||p.gid!==gid||q.final||!isInt(p.n)||(!final&&p.n<=(q.n_||0)))return;
      const t=performance.now(),rep={s:p.s,l:p.l,lv:p.lv};
      if(!PM.accept(q,rep,Math.min(elapsed(),dur)+3,(t-q.at)/1000)){
        L.reject++;
        /* relato final impossível: vale o último aceito */
        if(final){q.final=true;q.out=true;gh[q.u]={s:q.s,dead:true};publish(true)}
        return;
      }
      q.n_=p.n;q.at=t;q.gone=false;q.s=rep.s;q.l=rep.l;q.lv=rep.lv;q.out=final||rep.l<=0;if(final)q.final=true;
      gh[q.u]={s:q.s,dead:q.out};
      if(final)publish(true);
    }
    function table(p){
      if(p.gid!==gid||!Array.isArray(p.tab)||!isInt(p.n)||p.n<=L.tn)return;
      L.tn=p.n;L.left=clamp(num(p.left),0,dur);L.synced=performance.now();
      for(const r of p.tab){
        const q=tab[r?.[0]];if(!q)continue;
        if(r[0]===C.me){if(r[5])L.acked=true;continue}
        q.s=num(r[1]);q.l=num(r[2]);q.lv=num(r[3]);q.out=!!r[4];gh[q.u]={s:q.s,dead:q.out};
      }
    }
    L.tn=0;
    function duelTick(){
      /* o relógio é o do anfitrião; sem placar novo, o convidado segue pelo próprio relógio */
      if(host)L.left=dur-elapsed();
      else{if(L.synced===undefined)L.left=dur-elapsed();else L.left-=DT}
      if(!L.done&&L.left<=0&&NOW()>=C.t0)myEnd('tempo');
    }
    function net(){
      if(!multi||NOW()<C.t0||L.over)return;
      const t=performance.now();
      if(!host){
        const q=tab[C.me];q.s=S.score;q.l=Math.max(0,S.lives);q.lv=S.level;q.out=L.done;gh[C.me]={s:S.score,dead:L.done};
        if(!L.done)report(false);else if(!L.acked&&t-L.rep>900)report(true);
        return;
      }
      const m=tab[C.me];if(!m.final){m.s=S.score;m.l=Math.max(0,S.lives);m.lv=S.level;gh[C.me]={s:S.score,dead:false}}
      for(const q of Object.values(tab))if(q.u!==C.me&&!q.final&&!q.gone&&t-Math.max(q.at,L.t0p)>PM_SILENT){q.gone=true;q.out=true;gh[q.u]={s:q.s,dead:true}}
      publish(false);
      const waiting=Object.values(tab).filter(q=>!q.final&&!q.gone);
      if(!waiting.length||elapsed()>=dur+7)finishDuel();
    }

    function tick(){
      if(L.over||MG.over||NOW()<C.t0)return;
      if(L.t0p===undefined)L.t0p=performance.now();
      if(multi)duelTick();
      if(L.done)return;
      L.steps++;
      if(window.__pmFeed)window.__pmFeed(L.steps,inst);
      PM.step(S,L.want);events();
      if(S.ph==='over')myEnd(S.won?'fim':'vidas');
    }

    function hud(){
      const chips=[];
      if(multi){
        const list=Object.values(tab).map(q=>q.u===C.me?{...q,s:S.score}:q).sort((a,b)=>b.s-a.s),pos=list.findIndex(q=>q.u===C.me)+1,lead=list.find(q=>q.u!==C.me);
        chips.push({icon:'relogio',value:mmss(L.left),tone:L.left<20?'bad':L.left<45?'warn':null},{icon:'estrela',label:`${pos}º você`,value:fmt(S.score),tone:pos===1?'ok':null});
        if(lead)chips.push({icon:'coroa',label:lead.n.slice(0,10),value:fmt(lead.s)});
      }else chips.push({icon:'estrela',label:'pontos',value:fmt(S.score)});
      chips.push({icon:'coracao',label:'vidas',value:Math.max(0,S.lives),tone:S.lives<=1?'bad':null},{icon:'espiral',label:'labirinto',value:S.level+1});
      if(S.fr>0)chips.push({icon:'brilho',label:'selo',value:Math.ceil(S.fr)+' s',tone:'ok'});
      C.hud(G.chips(chips));
    }
    function draw(x){
      const spec=inst.spec&&PM.unpack(inst.spec),V=spec||S,now=performance.now(),th=PM.MAZES[V.maze];
      SOM?.observa(V,!!MG.over||(!spec&&L.done));
      /* assistindo, o js/60zi já troca a cor e o nome de "me" pelos de quem se acompanha */
      drawMaze(x,V,art,me,spec?null:L.fx);
      const Y=PMH*.55;
      if(V.ph==='ready')G.hud.banner(x,PMW,PMH,th.n,{sub:V.level?`Labirinto ${V.level+1}`:'Prepare-se',acc:th.acc,y:Y});
      else if(V.ph==='clear')G.hud.banner(x,PMW,PMH,'Labirinto vencido',{sub:'O Véu muda de forma',acc:'#ffd36b',y:Y});
      else if(!spec&&L.done&&!MG.over)G.hud.banner(x,PMW,PMH,L.why==='tempo'?'Tempo esgotado':'Sem vidas',{sub:'Aguardando o resultado',acc:th.acc,y:Y});
      else if(!spec&&L.msg&&now-L.msgAt<1800)G.hud.chip(x,PMW/2,13*T+T/2,{text:L.msg,al:'center',col:th.acc,size:15,min:10.5});
      else if(!spec&&V.level===0&&V.t<7&&NOW()>=C.t0)G.hud.chip(x,PMW/2,13*T+T/2,{text:touch12()?'Deslize ou use as setas':'Setas ou WASD',al:'center',col:'#ffd36b',size:15,min:10.5});
    }

    const clock=fixedClock(()=>tick());
    inst={
      l10:'pacman',gid:()=>gid,
      g60intro:{title:multi?'Duelo de Pontos':'Labirinto do Véu',sub:multi?`Mesmo labirinto para todos · ${dur/60} min`:PM.MAZES[S.maze].n,acc:PM.MAZES[S.maze].acc},
      st:()=>({...S,out:L.done,gh,tab,left:L.left}),sim:()=>S,local:()=>L,
      specFrame:()=>PM.pack(S),spec:null,
      /* testes: avança n passos fixos agora */
      run(n){for(let i=0;i<n&&!MG.over;i++)tick();clock.hold();net();hud()},
      step(){
        if(NOW()<C.t0){clock.hold();hud();return}
        clock.run();net();hud();
      },
      draw,
      key(code,down){
        const d=PM_KEYS[code];if(d===undefined)return;
        if(!down){release(d);return}
        if(!MG.over&&!L.done)press(d);
      },
      /* deslizar o dedo em qualquer lugar do labirinto escolhe a direção */
      ptr(type,px,py){
        if(type==='down'){document.activeElement?.blur?.();L.swipe={x:px,y:py};return}
        if(type==='up'){L.swipe=null;return}
        const s=L.swipe;if(!s||L.done)return;
        const dx=px-s.x,dy=py-s.y,min=16/Math.max(.3,G.cssScale());
        if(Math.max(Math.abs(dx),Math.abs(dy))<min)return;
        L.want=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);L.held=[];L.swipe={x:px,y:py};
      },
      msg(p){
        if(!multi)return;
        if(host){if(p.t==='pms')take(p,false);else if(p.t==='pmf')take(p,true)}
        else if(p.t==='pmt'&&p.from===C.room.host)table(p);
      },
      left(u){const q=tab[u];if(q&&host&&!q.final){q.final=true;q.out=true;gh[u]={s:q.s,dead:true};publish(true)}},
      reward(res){
        if(!res||res.l10?.g!=='pacman')return null;
        const row=(res.rows||[]).find(r=>r.u===C.me);if(!row)return null;
        const st=S.st,got=[];
        if(st.clears>0)got.push('pm_primeiro');
        if(PM.MAZES.every(m=>pg('pm').done?.[m.id]))got.push('pm_todos');
        if(st.best>=4)got.push('pm_banquete');
        if(st.relics>=3)got.push('pm_reliquia');
        if(S.score>=10000)got.push('pm_dez');
        if(multi&&row.w)got.push('pm_duelo');
        if(st.cleanBest>=2)got.push('pm_intacto');
        if(st.tunnel>=3)got.push('pm_tunel');
        progress('pm',q=>{q.best=Math.max(num(q.best),S.score);q.relics=Math.max(num(q.relics),st.relics);q.combo=Math.max(num(q.combo),st.best);q.tunnel=Math.max(num(q.tunnel),st.tunnel);q.clean=Math.max(num(q.clean),st.cleanBest);got.forEach(k=>q[k]=1)});
        got.forEach(k=>C.achieve?.(k));
        const ob=Math.min(110,Math.round(S.score/450*gdMul38(C.gd))+st.clears*5+(multi&&row.w?15:0));
        return{ob,xp:Math.round(ob*.6),why:[plural(st.clears,'labirinto','labirintos'),st.ghosts?plural(st.ghosts,'espectro','espectros'):'',multi&&row.w?'vitória no duelo':''].filter(Boolean).join(' · ')};
      },
      next(){return null},
      end(){SOM?.fim();alive?.stop();window.removeEventListener('blur',gone);document.removeEventListener('visibilitychange',gone)}
    };
    setTimeout(()=>{if(MG.g===inst)document.activeElement?.blur?.()},0);
    if(multi){alive=keepAlive(inst,clock,()=>net());if(host)publish(true)}
    return inst;
  }

  /* ===================================================================
     🍲 TAVERNA DO PERSEUS — arte
     =================================================================== */
  function dnArt(){
    const G=window.GFX60;
    const rr=(g,X,Y,w,h,r)=>{g.beginPath();g.roundRect(X,Y,w,h,r)};
    const fill=(g,c,e,lw=2)=>{g.fillStyle=c;g.fill();if(e){g.strokeStyle=e;g.lineWidth=lw;g.stroke()}};
    const bg=()=>G.bake('l10:dn:bg',DN.W,DN.H,(g,w,h,r)=>{
      /* assoalho */
      for(let y=130,n=0;y<h;y+=26,n++){g.fillStyle=n%2?'#5a3624':'#64402a';g.fillRect(0,y,w,26);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,y+25,w,1);
        for(let X=(n%3)*55;X<w;X+=165){g.fillRect(X,y,1.5,26)}for(let k=0;k<9;k++){g.fillStyle='rgba(255,220,170,.07)';g.fillRect(r()*w,y+r()*24,10+r()*30,1)}}
      /* cozinha: parede de tijolos, forno e balcão */
      g.fillStyle='#2a1c2e';g.fillRect(0,0,w,130);
      for(let y=0,n=0;y<62;y+=14,n++)for(let X=-(n%2)*20;X<w;X+=40){g.fillStyle=G.shade('#46303f',(r()-.5)*.18);g.fillRect(X+1,y+1,38,12)}
      rr(g,202,6,76,50,[38,38,4,4]);fill(g,'#16090c','#7a4a36',4);g.fillStyle='#ff7a1a';g.beginPath();g.moveTo(216,52);g.quadraticCurveTo(222,22,232,40);g.quadraticCurveTo(242,12,250,38);g.quadraticCurveTo(262,24,264,52);g.fill();g.fillStyle='#ffd36b';g.beginPath();g.moveTo(230,52);g.quadraticCurveTo(238,30,248,52);g.fill();
      [[40,28,'#7dffa8'],[80,26,'#ff5d73'],[118,30,'#b9a6ff'],[360,28,'#7fe3ff'],[400,26,'#ffd36b'],[440,30,'#ff9be0']].forEach(([X,Y,c])=>{g.fillStyle='#7a4a36';g.fillRect(X-16,Y+16,32,4);rr(g,X-8,Y-4,16,20,5);fill(g,c,'#160a18',1.5);g.fillStyle='#e8d8c0';g.fillRect(X-4,Y-10,8,6)});
      rr(g,6,62,w-12,56,9);fill(g,'#8a5a38','#3a2014',3);g.fillStyle='#b98555';g.fillRect(9,65,w-18,9);
      for(let i=0;i<DN.SLOTS;i++){const[X,Y]=DN.spos(i);g.beginPath();g.ellipse(X,Y+8,28,10,0,0,7);fill(g,'#6b452c','#4a2c1a',1.5)}
      g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,118,w,12);
      /* porta e tapete */
      g.fillStyle='#2b1810';g.fillRect(0,546,w,h-546);rr(g,6,552,w-12,h-558,12);fill(g,'#5b1f34','#d2a15a',2);
      g.strokeStyle='rgba(255,214,140,.35)';g.setLineDash([6,6]);rr(g,13,559,w-26,h-572,8);g.stroke();g.setLineDash([]);
      for(let i=0;i<10;i++){g.globalAlpha=.07;G.icon(g,G.sigils[i%5],20+r()*(w-40),150+r()*380,22+r()*20,'#ffd9a0')}g.globalAlpha=1;
    },{s:2});
    const table=lv=>G.bake('l10:dn:table:'+lv,112,84,g=>{
      /* banco */
      rr(g,34,2,44,26,12);fill(g,lv?['#7a2f52','#4b2f8a'][lv-1]:'#4a2c1c','#1c0f08');
      g.beginPath();g.ellipse(56,48,52,29,0,0,7);fill(g,'#3a2012');
      g.beginPath();g.ellipse(56,43,52,29,0,0,7);fill(g,'#a46c40','#2a1608',2.5);
      g.beginPath();g.ellipse(56,43,43,22,0,0,7);g.strokeStyle='rgba(60,30,12,.5)';g.lineWidth=1.5;g.stroke();
      if(lv){g.beginPath();g.ellipse(56,43,30,15,0,0,7);fill(g,lv>1?'#e9d9ff':'#ffe3c0',lv>1?'#6a45c9':'#a0522d',1.5)}
    },{s:2});
    const cust=i=>G.bake('l10:dn:c:'+i,56,62,g=>{
      const cx=28,eye=(X,Y,r,c='#160a18')=>{g.beginPath();g.arc(X,Y,r,0,7);fill(g,c)};
      const eyes=(Y,w=7,c)=>{[-w,w].forEach(d=>{eye(cx+d,Y,4.2,'#fff');eye(cx+d,Y+.6,2.1,c)})};
      if(i===0){g.beginPath();g.moveTo(8,58);g.lineTo(8,28);g.bezierCurveTo(8,-1,48,-1,48,28);g.lineTo(48,58);g.quadraticCurveTo(41,48,35,58);g.quadraticCurveTo(28,48,21,58);g.quadraticCurveTo(15,48,8,58);g.closePath();fill(g,'#dff3ff','#31597d');eyes(27);g.beginPath();g.ellipse(cx,40,4,5,0,0,7);fill(g,'#31597d')}
      else if(i===1){g.beginPath();g.moveTo(4,60);g.lineTo(8,24);g.lineTo(18,36);g.lineTo(38,36);g.lineTo(48,24);g.lineTo(52,60);g.closePath();fill(g,'#6e0f22','#1c040a');g.beginPath();g.ellipse(cx,24,15,17,0,0,7);fill(g,'#e8e2f2','#40204a');g.beginPath();g.moveTo(13,22);g.quadraticCurveTo(12,2,cx,4);g.quadraticCurveTo(44,2,43,22);g.quadraticCurveTo(34,10,cx,18);g.quadraticCurveTo(22,10,13,22);fill(g,'#1a0e22');eyes(25,6,'#c0102a');g.fillStyle='#fff';[[22,33],[32,33]].forEach(([X,Y])=>{g.beginPath();g.moveTo(X,Y);g.lineTo(X+2,Y+6);g.lineTo(X+4,Y);g.fill()});g.strokeStyle='#40204a';g.lineWidth=1.5;g.beginPath();g.moveTo(21,33);g.lineTo(36,33);g.stroke()}
      else if(i===2){g.beginPath();g.moveTo(10,60);g.quadraticCurveTo(8,34,28,34);g.quadraticCurveTo(48,34,46,60);fill(g,'#7c5232','#24140a');g.beginPath();g.moveTo(9,28);g.lineTo(10,2);g.lineTo(22,13);g.lineTo(34,13);g.lineTo(46,2);g.lineTo(47,28);g.quadraticCurveTo(44,46,cx,46);g.quadraticCurveTo(12,46,9,28);fill(g,'#9a6a42','#24140a');g.beginPath();g.ellipse(cx,35,10,8,0,0,7);fill(g,'#dcb88e');eyes(24,8,'#7a4a00');eye(cx,31,3.4);g.strokeStyle='#24140a';g.lineWidth=1.5;g.beginPath();g.moveTo(22,39);g.quadraticCurveTo(cx,44,34,39);g.stroke()}
      else if(i===3){g.beginPath();g.moveTo(9,60);g.lineTo(17,36);g.lineTo(39,36);g.lineTo(47,60);g.closePath();fill(g,'#4b2a72','#160a26');g.beginPath();g.ellipse(cx,30,13,13,0,0,7);fill(g,'#a8d98a','#24401a');eyes(29,5.5,'#3a1a60');g.beginPath();g.moveTo(3,22);g.quadraticCurveTo(cx,12,53,22);g.quadraticCurveTo(cx,26,3,22);fill(g,'#2c1646','#120820');g.beginPath();g.moveTo(14,19);g.lineTo(34,0);g.lineTo(33,10);g.lineTo(42,19);g.closePath();fill(g,'#2c1646','#120820');g.fillStyle='#ffd36b';g.fillRect(16,15,24,4);g.strokeStyle='#24401a';g.lineWidth=1.5;g.beginPath();g.arc(cx,36,4,.4,2.7);g.stroke()}
      else if(i===4){rr(g,11,6,34,54,16);fill(g,'#e6d6ac','#5c4a24');g.strokeStyle='#a8915a';g.lineWidth=2;for(let y=12;y<58;y+=7){g.beginPath();g.moveTo(12,y+(y%3));g.lineTo(44,y+4-(y%5));g.stroke()}rr(g,14,19,28,13,6);fill(g,'#241608');[-6,6].forEach(d=>{eye(cx+d,25.5,3,'#8affd0')})}
      else{g.beginPath();g.moveTo(12,60);g.quadraticCurveTo(10,38,28,38);g.quadraticCurveTo(46,38,44,60);fill(g,'#b82a3a','#2a060c');g.beginPath();g.moveTo(15,18);g.quadraticCurveTo(6,10,10,1);g.quadraticCurveTo(14,10,22,11);fill(g,'#ffd36b','#5c3a00');g.beginPath();g.moveTo(41,18);g.quadraticCurveTo(50,10,46,1);g.quadraticCurveTo(42,10,34,11);fill(g,'#ffd36b','#5c3a00');g.beginPath();g.ellipse(cx,27,17,17,0,0,7);fill(g,'#e8465a','#2a060c');eyes(25,7,'#2a060c');g.beginPath();g.moveTo(18,33);g.quadraticCurveTo(cx,46,38,33);g.closePath();fill(g,'#fff','#2a060c',1.5)}
    },{s:2.2});
    const dish=i=>G.bake('l10:dn:d:'+i,40,40,g=>{
      const col=DN.DISHES[i].col;
      g.beginPath();g.ellipse(20,31,18,6,0,0,7);fill(g,'#e9e2d4','#4a3a2c',1.5);
      if(i===0){g.beginPath();g.moveTo(5,19);g.quadraticCurveTo(7,34,20,33);g.quadraticCurveTo(33,34,35,19);g.closePath();fill(g,'#8a5a38','#2a1608');g.beginPath();g.ellipse(20,19,15,5,0,0,7);fill(g,col,'#1c5a34',1.5);g.strokeStyle=col;g.lineWidth=2;[14,22].forEach(X=>{g.beginPath();g.moveTo(X,13);g.quadraticCurveTo(X+5,9,X+1,3);g.stroke()})}
      else if(i===1){g.beginPath();g.moveTo(16,6);g.lineTo(16,14);g.bezierCurveTo(2,20,6,34,20,33);g.bezierCurveTo(34,34,38,20,24,14);g.lineTo(24,6);g.closePath();fill(g,col,'#4a0612');g.fillStyle='#b98555';g.fillRect(15,2,10,6);g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(14,22,2.5,5,.6,0,7);g.fill()}
      else if(i===2){g.beginPath();g.moveTo(4,28);g.lineTo(8,18);g.lineTo(32,18);g.lineTo(36,28);g.closePath();fill(g,'#c88a42','#4a2c08');g.beginPath();g.ellipse(20,18,13,6,0,0,7);fill(g,col,'#7a5200',1.5);g.beginPath();g.arc(20,10,6,.9,5.3);g.quadraticCurveTo(19,10,24,15);fill(g,'#fff6d0','#7a5200',1.5)}
      else if(i===3){g.beginPath();g.moveTo(8,14);g.lineTo(11,31);g.lineTo(27,31);g.lineTo(30,14);g.closePath();fill(g,col,'#2c1c66');g.strokeStyle='#2c1c66';g.lineWidth=3;g.beginPath();g.arc(31,21,5,-1.3,1.5);g.stroke();g.beginPath();g.ellipse(19,14,11,3.5,0,0,7);fill(g,'#4a2f8a');g.strokeStyle='#e8e0ff';g.lineWidth=1.8;g.beginPath();g.moveTo(15,9);g.quadraticCurveTo(21,6,17,1);g.stroke()}
      else{g.beginPath();g.moveTo(7,30);g.quadraticCurveTo(7,8,20,8);g.quadraticCurveTo(33,8,33,30);g.closePath();fill(g,col,'#0e4a66');G.icon(g,'estrela',20,20,12,'#fff');g.beginPath();g.arc(20,6,3.6,0,7);fill(g,'#ff5d73','#4a0612',1.2)}
    },{s:2.4});
    return{bg,table,cust,dish,amb:G.ambient('motes',{W:DN.W,H:DN.H,n:16,col:'#ffd9a0',seed:11})};
  }

  /* ===================================================================
     🍲 TAVERNA DO PERSEUS — partida
     =================================================================== */
  const DN_SHOP_MULTI=45;
  const DN_KEYS_T=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6'],DN_KEYS_D=['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY'];
  const dnUnlocked=()=>{const d=pg('dn').done||{};let n=0;while(n<DN.DAYS.length-1&&d[n])n++;return n};
  const starTx=n=>'★'.repeat(n)+'☆'.repeat(3-n);

  function diner(C){
    const G=window.GFX60,o=C.room.opt||{},multi=!!C.net,host=!!C.host,gid=C.t0,gd=GI(C.gd);
    const mode=o.m==='inf'?'inf':'camp',day=mode==='inf'?0:clamp(Math.floor(num(o.day)),0,multi?DN.DAYS.length-1:dnUnlocked());
    const crewIds=multi?C.players.map(p=>p.u).slice(0,4):[C.me];
    const save=pg('dn'),keep=!multi&&mode==='camp';
    /* campanha solo guarda caixa e melhorias neste aparelho; em equipe e no Infinito o caixa é da partida */
    const wallet=keep?num(save.wallet):mode==='camp'?day*110:0,up=keep?save.up:null;
    const canShop=wallet>=90||(!!up&&Object.values(up).some(v=>v>0));
    let S=DN.create({mode,day,gd,seed:C.seed,waiters:crewIds,wallet,up,shop:canShop,shopMax:multi?DN_SHOP_MULTI:0});
    const myW=Math.max(0,crewIds.indexOf(C.me));
    const L={sel:null,drag:null,seq:0,sentAt:0,V:null,sn:0,n:0,out:[],acks:{},seen:0,fx:[],msg:'',msgAt:0,pos:[],over:false,steps:0,reject:0,lost:{}};
    const art=dnArt(),game=dress('l10-dn'),AR=T3.tavernaArte?.cria()||null;
    const prato=i=>AR?.prato(i)||art.dish(i);
    G.skin({acc:'#ffb35c'});
    let inst=null,alive=null,bar=null,shop=null;
    if(game){
      game.querySelector('.mg-keys')?.remove();
      bar=document.createElement('div');bar.className='mg-ui l10-queue';bar.setAttribute('role','group');bar.setAttribute('aria-label','Fila de ações do Perseus');
      shop=document.createElement('div');shop.className='mg-ui l10-shop';shop.hidden=true;shop.setAttribute('role','group');shop.setAttribute('aria-label','Loja da taverna');
      game.append(shop,bar);
      bar.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||MG.g!==inst)return;
        if(b.dataset.act==='clear')command({op:'clear'});else command({op:'cancel',q:+b.dataset.q});
        GFX60.som('ui_toque','click');if(e.detail>0)document.activeElement?.blur?.()});
      shop.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||MG.g!==inst||!host&&multi)return;
        if(b.dataset.act==='open'){if(DN.start(S))after()}else if(DN.buy(S,b.dataset.k)){if(keep)progress('dn',q=>{q.wallet=S.wallet;q.up={...S.up}});fx5('buy20');after()}
        else GFX60.som('ui_erro','error')});
    }
    function after(){events();paint();pub(true)}

    /* ---------- comandos ---------- */
    function command(c){
      if(MG.over||NOW()<C.t0)return false;
      if(host||!multi){const r=DN.cmd(S,myW,c);after();return r}
      if(!L.V||S.ph!=='open')return false;
      L.out.push({n:++L.n,c});if(L.out.length>12)L.out.shift();send(true);return true;
    }
    function send(force){
      if(!multi||host||!L.out.length)return;
      const t=performance.now();if(!force&&t-L.sentAt<500)return;L.sentAt=t;
      for(const m of L.out)C.send('dnc',{gid,n:m.n,c:m.c});
    }
    function hostCmd(p){
      const wi=crewIds.indexOf(p.from);
      if(wi<0||p.from===C.me||p.gid!==gid||!isInt(p.n)||!p.c||typeof p.c!=='object')return;
      const last=L.acks[p.from]||0;
      if(p.n<=last)return;
      /* só em ordem: o que faltar volta no próximo reenvio */
      if(p.n!==last+1&&last>0&&p.n-last<12)return;
      L.acks[p.from]=p.n;
      if(S.w[wi].gone){S.w[wi].gone=false}
      DN.cmd(S,wi,{op:p.c.op,c:p.c.c,t:p.c.t,k:p.c.k,i:p.c.i,q:p.c.q});events();paint();pub(true);
    }
    function pub(force){
      if(!multi||!host)return;
      const t=performance.now();if(!force&&t-L.sentAt<100)return;L.sentAt=t;
      const{rs,...s}=S;
      C.send('dns',{gid,t0:C.t0,seed:C.seed,ph:S.ph,n:++L.sn,s,ak:L.acks});
    }
    function validSnap(p){
      const s=p.s;
      return p.gid===gid&&isInt(p.n)&&p.n>L.sn&&!!s&&Array.isArray(s.w)&&s.w.length===S.w.length&&Array.isArray(s.tables)&&s.tables.length===DN.TABLES.length&&Array.isArray(s.queue)&&s.queue.length<=DN.QMAX&&
        Array.isArray(s.counter)&&s.counter.length===DN.SLOTS&&Array.isArray(s.ev)&&Array.isArray(s.kitchen)&&!!DN.dayDef(s)&&s.w.every(w=>Number.isFinite(w.x)&&Number.isFinite(w.y)&&Array.isArray(w.q)&&Array.isArray(w.tray))&&
        s.queue.every(c=>DN.TYPES[c.type]&&DN.DISHES[c.dish])&&s.tables.every(q=>q&&(!q.c||DN.TYPES[q.c.type]&&DN.DISHES[q.c.dish]))&&s.counter.every(d=>!d||DN.DISHES[d.dish]);
    }
    function applySnap(p){
      const first=!L.V;L.sn=p.n;L.V=true;
      S={...S,...p.s,rs:S.rs};
      const ack=num(p.ak?.[C.me]);L.out=L.out.filter(m=>m.n>ack);
      if(first)L.seen=S.eid;
      events();paint();
    }

    /* ---------- efeitos ---------- */
    function events(){
      for(const e of S.ev){
        if(e.id<=L.seen)continue;L.seen=e.id;
        const mine=e.w<0||e.w===myW,pop=(txt,col)=>L.fx.push({x:e.x,y:e.y,txt,col,at:performance.now()});
        AR?.evento(e,mine);
        if(e.k==='door')AR||GFX60.som('sino_cena','click');
        else if(e.k==='seat'){if(mine)AR||GFX60.som('peca_madeira','confirm');G.emit('poeira',e.x,e.y+20,{col:'#e8d0a8',amount:.6})}
        else if(e.k==='order'){AR||GFX60.som('papel_folha','confirm');pop(e.txt,'#fff')}
        else if(e.k==='bell')AR||GFX60.som('mao','mgCoin');
        else if(e.k==='pick'){if(mine)AR||GFX60.som('louca','click')}
        else if(e.k==='deliver'){AR||GFX60.som('louca','activate');pop(e.txt,'#ffd36b');G.emit('brilho',e.x,e.y,{col:'#ffd36b',amount:.9})}
        else if(e.k==='coin'){AR||GFX60.som('moeda','coin20');pop(e.txt,'#ffd36b');G.emit('coleta',e.x,e.y,{col:'#ffd36b'})}
        else if(e.k==='angry'){AR||GFX60.som('jg_quebra','mgLose');pop(e.txt,'#ff8fb1');G.emit('fumaca',e.x,e.y,{col:'#c9c0d8',amount:1})}
        else if(e.k==='no'||e.k==='full'){if(mine){AR||GFX60.som('ui_erro','error');pop(e.txt,'#ffb3a8')}}
        else if(e.k==='win'){AR||fx5('mgWin');G.emit('confete',DN.W/2,DN.H*.35,{amount:1.2})}
        else if(e.k==='lose')AR||fx5('mgLose');
        else if(e.k==='buy'||e.k==='open')AR||GFX60.som('ui_confirma','confirm');
      }
    }

    /* ---------- fila e loja em HTML (fora do desenho) ---------- */
    const qName=q=>{if(q.k==='t')return'Mesa '+(q.i+1);const s=DN.findDish(S,q.i);return s<0?'Prato':'Balcão '+(s+1)};
    function paint(){
      if(!bar||!shop)return;
      const w=S.w[myW],isShop=S.ph==='shop';
      if(shop.hidden===isShop){shop.hidden=!isShop;bar.hidden=isShop;game.classList.toggle('l10-shopping',isShop);requestAnimationFrame(()=>{if(MG.g===inst)mgFit()})}
      if(isShop){
        const boss=!multi||host,left=S.shopMax?Math.max(0,Math.ceil(S.shopT)):0;
        const html=`<p class="l10-title">Loja antes de abrir · caixa <b>${fmt(S.wallet)}</b> ób.</p><div class="l10-ups">${Object.entries(DN.UPS).map(([k,u])=>{const lv=S.up[k]|0,cost=u.cost[lv],max=cost===undefined;
          return`<button type="button" class="l10-up" data-act="buy" data-k="${k}" ${!boss||max||S.wallet<cost?'disabled':''} title="${esc(u.d)}"><b>${esc(u.n)}</b><small>${esc(u.d)}</small><span>${max?'No máximo':`${cost} ób.`} · nível ${lv}/${u.cost.length}</span></button>`}).join('')}
          <button type="button" class="l10-up l10-go" data-act="open" ${boss?'':'disabled'}><b>▶ Abrir a taverna</b><small>${boss?'Começar a noite':'Só o anfitrião compra e abre'}</small><span>meta ${fmt(S.goal)} ób.${left?` · abre em <i data-left></i> s`:''}</span></button></div>`;
        if(shop.dataset.sig!==html){
          const a=document.activeElement,had=a&&shop.contains(a)?(a.dataset.k||a.dataset.act):null;
          shop.dataset.sig=html;shop.innerHTML=html;
          if(had){const b=shop.querySelector(`[data-k="${had}"]:not(:disabled),[data-act="${had}"]:not(:disabled)`)||shop.querySelector('[data-act="open"]:not(:disabled)');b?.focus({preventScroll:true})}
        }
        const t=shop.querySelector('[data-left]');if(t&&t.textContent!==String(left))t.textContent=left;
        return;
      }
      const html=Array.from({length:DN.QLEN},(_,i)=>{const q=w.q[i];
        return q?`<button type="button" class="l10-q" data-act="cancel" data-q="${q.id|0}" aria-label="Cancelar a ação ${i+1}: ${qName(q)}"><i>${i+1}</i><span>${qName(q)}</span><em aria-hidden="true">✕</em></button>`
          :`<span class="l10-q empty" aria-hidden="true"><i>${i+1}</i></span>`}).join('')+`<button type="button" class="l10-q l10-clear" data-act="clear" ${w.q.length?'':'disabled'} aria-label="Limpar a fila"><span>Limpar</span></button>`;
      if(bar.dataset.sig!==html){
        const a=document.activeElement,had=a&&bar.contains(a)?a.dataset.act:null;
        bar.dataset.sig=html;bar.innerHTML=html;
        if(had)bar.querySelector(`[data-act="${had}"]:not(:disabled)`)?.focus({preventScroll:true});
      }
    }

    /* ---------- toque e mouse ---------- */
    function hit(px,py){
      if(py>=546){let i=Math.round((px-56)/92);i=clamp(i,0,DN.QMAX-1);return S.queue[i]?{k:'q',i,c:S.queue[i].id}:null}
      if(py>=56&&py<=140){const i=clamp(Math.round((px-58)/73),0,DN.SLOTS-1);return S.counter[i]?{k:'d',i,d:S.counter[i].id}:null}
      for(let i=0;i<S.nt;i++){const[X,Y]=DN.tpos(i);if(Math.abs(px-X)<=84&&Math.abs(py-Y-4)<=62)return{k:'t',i}}
      return null;
    }
    const hint=m=>{L.msg=m;L.msgAt=performance.now()};
    function seat(cid,t){if(command({op:'seat',c:cid,t})){L.sel=null;return true}return false}
    function tap(h){
      if(!h)return;
      if(h.k==='q'){L.sel=L.sel===h.c?null:h.c;GFX60.som('ui_toque','click');if(L.sel!==null)hint('Agora toque numa mesa livre');return}
      if(h.k==='d'){command({op:'go',k:'d',i:h.d});GFX60.som('ui_toque','click');return}
      const T_=S.tables[h.i];
      if(T_.st==='free'){
        const c=L.sel??(S.queue.length===1?S.queue[0].id:null);
        if(c!==null){seat(c,h.i);return}
        hint(S.queue.length?'Escolha um cliente na porta':'Ninguém esperando na porta');return;
      }
      command({op:'go',k:'t',i:h.i});GFX60.som('ui_toque','click');
    }
    function ptr(type,px,py){
      if(S.ph!=='open'||MG.over||NOW()<C.t0){L.drag=null;return}
      if(type==='down'){
        document.activeElement?.blur?.();
        const h=hit(px,py);
        if(h&&h.k==='q'){L.drag={c:h.c,i:h.i,x:px,y:py,sx:px,sy:py,moved:false};return}
        tap(h);return;
      }
      const d=L.drag;if(!d)return;
      d.x=px;d.y=py;if(Math.hypot(px-d.sx,py-d.sy)>18)d.moved=true;
      if(type==='up'){
        L.drag=null;
        if(!d.moved){tap({k:'q',c:d.c,i:d.i});return}
        const h=hit(px,py);
        if(h&&h.k==='t'&&S.tables[h.i].st==='free'){seat(d.c,h.i)}else hint('Solte o cliente numa mesa livre');
      }
    }
    function key(code,down){
      if(!down||MG.over)return;
      if(S.ph==='shop')return;
      const t=DN_KEYS_T.indexOf(code),d=DN_KEYS_D.indexOf(code);
      if(t>=0){if(t<S.nt)tap({k:'t',i:t});return}
      if(d>=0){if(S.counter[d])tap({k:'d',i:d,d:S.counter[d].id});return}
      if(code==='KeyS'){const free=S.tables.findIndex((q,i)=>i<S.nt&&q.st==='free'),c=L.sel??S.queue[0]?.id;if(free>=0&&c!==undefined)seat(c,free);else hint(free<0?'Nenhuma mesa livre':'Ninguém na porta');return}
      if(code==='Backspace'){const q=S.w[myW].q;if(q.length)command({op:'cancel',q:q[q.length-1].id});return}
      if(code==='Delete')command({op:'clear'});
    }

    /* ---------- fim ---------- */
    function finish(){
      if(L.over||!host&&multi)return;L.over=true;pub(true);
      const inf=mode==='inf',win=inf?S.passed>0:S.win;
      const out={g:'diner',mode,win,day:S.day,stars:S.stars,earned:S.earned,goal:S.goal,total:S.total,lost:inf?S.lostAll:S.lost,served:S.servedAll,combo:S.bestCombo,passed:S.passed,multi,wallet:S.wallet,maxQ:S.w.map(w=>[w.u,w.maxQ])};
      const rows=C.players.filter(p=>crewIds.includes(p.u)).map(p=>({u:p.u,n:p.n,c:p.c,s:S.total,w:win}));
      C.finish({title:inf?`${plural(S.passed,'noite vencida','noites vencidas')} na taverna`:S.win?`${DN.DAYS[S.day].n}: meta batida!`:'A meta da noite escapou',unit:'ób.',rows,l10:out,
        html:`<ul class="r38-l"><li>🪙 ${inf?'Total':'Caixa da noite'}: <b>${fmt(inf?S.total:S.earned)}</b>${inf?'':` · meta ${fmt(S.goal)} · ${starTx(S.stars)}`}</li><li>🍲 Servidos: <b>${S.servedAll}</b> · perdidos: <b>${out.lost}</b></li><li>⚡ Maior combo: <b>×${S.bestCombo}</b></li></ul>`});
    }

    /* ---------- passo ---------- */
    function tick(){
      if(L.over||MG.over||NOW()<C.t0||multi&&!host)return;
      L.steps++;
      if(window.__dnFeed)window.__dnFeed(L.steps,inst);
      DN.step(S);events();
      if(S.ph==='over')finish();
    }
    function net(){
      if(!multi||NOW()<C.t0)return;
      if(host)pub(false);else send(false);
    }

    /* ---------- tela ---------- */
    function hearts(x,X,Y,h){
      for(let i=0;i<5;i++){const v=clamp(h-i,0,1),px=X-30+i*15;G.icon(x,'coracao',px,Y,14,'rgba(20,8,16,.8)');
        if(v>0){x.save();x.beginPath();x.rect(px-6,Y-7,12*v,14);x.clip();G.icon(x,'coracao',px,Y,11.5,h<1.6?'#ff9b3d':'#ff4f6e');x.restore()}}
    }
    function bubble(x,X,Y,draw,col='#fffaf0'){
      x.save();x.beginPath();x.roundRect(X-24,Y-24,48,44,13);x.moveTo(X-8,Y+19);x.lineTo(X-17,Y+30);x.lineTo(X+3,Y+19);x.fillStyle=col;x.fill();x.strokeStyle='#3a2014';x.lineWidth=2.4;x.stroke();x.restore();draw();
    }
    function badge(x,X,Y,list){
      if(!list.length)return;
      x.save();x.beginPath();x.arc(X,Y,13,0,7);x.fillStyle='#ffd36b';x.fill();x.strokeStyle='#2a1400';x.lineWidth=2.4;x.stroke();x.restore();
      text(G,x,list.slice(0,2).join('·')+(list.length>2?'…':''),X,Y+1,{size:15,min:9,col:'#2a1400',stroke:0});
    }
    function draw(x){
      const now=performance.now(),still=G.reduced(),t=still?0:now/1000,w=S.w[myW],tx=(s,X,Y,o)=>text(G,x,s,X,Y,o);
      AR?.ambiente(S.ph==='open'&&!MG.over);
      if(!AR?.fundo(x,DN.W,DN.H))G.draw(x,art.bg(),DN.W/2,DN.H/2,{w:DN.W,h:DN.H});
      G.glow(x,240,40,70,'#ff8a1e',still?.4:.38+Math.sin(t*7)*.06);
      if(S.kitchen.length)G.hud.chip(x,DN.W-8,20,{icon:'caldeirao',text:S.kitchen.length,al:'right',col:'#ffd36b',size:14,min:10});
      const mineQ=(k,i)=>w.q.map((q,n)=>q.k===k&&q.i===i?n+1:0).filter(Boolean);
      /* balcão */
      S.counter.forEach((d,i)=>{if(!d)return;const[X,Y]=DN.spos(i),ti=DN.tableOf(S,d.cid),bob=still?0:Math.sin(t*4+i)*1.5;
        G.glow(x,X,Y,34,DN.DISHES[d.dish].col,.4);G.draw(x,prato(d.dish),X,Y-6+bob,{w:46,h:46});
        if(ti>=0){x.fillStyle='#1c0f08';x.beginPath();x.roundRect(X-13,Y+15,26,18,6);x.fill();tx(String(ti+1),X,Y+24,{size:15,min:10,col:'#fff',stroke:0})}
        badge(x,X+24,Y-24,mineQ('d',d.id))});
      /* mesas */
      for(let i=0;i<DN.TABLES.length;i++){
        const[X,Y]=DN.tpos(i),q=S.tables[i],off=i>=S.nt;
        G.shadow(x,X,Y+42,110,{alpha:.4});
        if(!AR?.mesa(x,S.up.mes|0,X,Y,off?.32:1))G.draw(x,art.table(S.up.mes|0),X,Y,{w:112,h:84,alpha:off?.32:1});
        if(off){G.icon(x,'cadeado',X,Y,22,'rgba(255,230,200,.7)');continue}
        const c=q.c;
        if(c){
          let cx=X,cy=Y-28;
          if(q.st==='seating'){const k=clamp(q.t/.55,0,1),[a,b]=DN.qpos(Math.min(DN.QMAX-1,q.from|0));cx+=(a-X)*k;cy+=(b-cy)*k}
          const bob=still?0:q.st==='eat'?Math.sin(t*9+i)*2:Math.sin(t*2+i)*1.2;
          if(!AR?.fregues(x,c.type,cx,cy+bob,54,Math.floor(t*(q.st==='eat'?6:1.6))+i))G.draw(x,art.cust(c.type),cx,cy+bob,{w:54,h:60});
          if(q.st==='order'||q.st==='wait')hearts(x,X,Y+31,c.h);
          if(q.st==='read')bubble(x,X+50,Y-38,()=>tx('…',X+50,Y-44,{size:26,col:'#3a2014',stroke:0}));
          if(q.st==='order')bubble(x,X+50,Y-38,()=>{tx('!',X+50,Y-41,{size:30,min:16,col:'#b0102a',stroke:0})},'#ffe28a');
          if(q.st==='wait')bubble(x,X+50,Y-38,()=>G.draw(x,prato(c.dish),X+50,Y-42,{w:38,h:38}));
          if(q.st==='eat'){G.draw(x,prato(c.dish),X,Y+10,{w:36,h:36});x.fillStyle='rgba(20,8,16,.75)';x.fillRect(X-22,Y+30,44,6);x.fillStyle='#7dffa8';x.fillRect(X-21,Y+31,42*clamp(1-q.t/(6*DN.TYPES[c.type].eat),0,1),4)}
        }
        if(q.st==='dirty'){
          G.draw(x,prato(0),X-17,Y+2,{w:30,h:30,alpha:.45,rot:-.3});
          const bob=still?0:Math.abs(Math.sin(t*4+i))*3;
          for(let n=0;n<3;n++){x.beginPath();x.ellipse(X+14,Y+10-n*5,12,5,0,0,7);x.fillStyle='#ffd36b';x.fill();x.strokeStyle='#6a4a00';x.lineWidth=1.5;x.stroke()}
          bubble(x,X+44,Y-40-bob,()=>{G.icon(x,'moeda',X+44,Y-49-bob,17,'#8a5c00');tx(String(q.coins),X+44,Y-30-bob,{size:15,min:10,col:'#3a2400',stroke:0})},'#fff0b8');
        }
        if(q.st==='free'&&(L.sel!==null||L.drag?.moved)){x.save();x.strokeStyle='#ffd36b';x.lineWidth=3.5;x.setLineDash([8,6]);x.beginPath();x.ellipse(X,Y-2,64,40,0,0,7);x.stroke();x.restore()}
        x.fillStyle='rgba(20,8,16,.82)';x.beginPath();x.arc(X-50,Y+22,11,0,7);x.fill();tx(String(i+1),X-50,Y+23,{size:14,min:9,col:'#ffe8c0',stroke:0});
        badge(x,X-48,Y-34,mineQ('t',i));
      }
      /* fila na porta */
      S.queue.forEach((c,i)=>{const[X,Y]=DN.qpos(i),sel=L.sel===c.id,drag=L.drag&&L.drag.c===c.id&&L.drag.moved,bob=still?0:Math.sin(t*2.4+i)*1.5;
        if(sel){G.glow(x,X,Y-6,46,'#ffd36b',.8);x.strokeStyle='#ffd36b';x.lineWidth=3;x.beginPath();x.roundRect(X-34,Y-38,68,76,14);x.stroke()}
        if(!drag&&!AR?.fregues(x,c.type,X,Y-9+bob,50,Math.floor(t*1.6)+i))G.draw(x,art.cust(c.type),X,Y-9+bob,{w:50,h:56});
        hearts(x,X,Y+30,c.h)});
      if(!S.queue.length&&S.ph==='open')tx(S.spawned>=S.n?'Ninguém mais chega hoje':'A porta está quieta',DN.W/2,592,{size:15,min:10,col:'#f3d9b0'});
      /* garçons */
      S.w.forEach((q,i)=>{
        if(q.gone)return;
        let p=L.pos[i];if(!p)p=L.pos[i]={x:q.x,y:q.y};
        if(multi&&!host){const k=Math.hypot(q.x-p.x,q.y-p.y)>90?1:.35;p.x+=(q.x-p.x)*k;p.y+=(q.y-p.y)*k}else{p.x=q.x;p.y=q.y}
        const pl=C.players.find(a=>a.u===q.u)||{c:i,n:''},bob=q.mv&&!still?Math.sin(t*16)*1.6:0,X=p.x,Y=p.y;
        G.shadow(x,X,Y+24,44,{alpha:.42});
        if(multi&&i===myW)G.glow(x,X,Y,40,mgCol(pl.c),.6);
        /* patins */
        [-11,11].forEach(d=>{x.fillStyle='#d8d0e8';x.beginPath();x.roundRect(X+d-8,Y+18,16,5,2.5);x.fill();x.fillStyle='#241430';[-4,4].forEach(e=>{x.beginPath();x.arc(X+d+e,Y+25,3,0,7);x.fill()})});
        if(q.mv&&!still){x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=2;[6,16,22].forEach((d,n)=>{x.beginPath();x.moveTo(X-q.face*(24+n*4),Y-8+d);x.lineTo(X-q.face*(40+n*3),Y-8+d);x.stroke()})}
        mgCat(x,pl.c,X,Y-2+bob,52,'',{flip:q.face<0});
        /* o nome vai embaixo dos patins para não cobrir os corações da mesa */
        if(multi)tx(i===myW?'Você':pl.n.slice(0,10),X,Y+39,{size:13,min:9,col:'#fff'});
        if(q.tray.length){const TY=Y-36+bob,tw=q.tray.length*30+10,TX=X+q.face*20;x.fillStyle='#c9ced8';x.beginPath();x.roundRect(TX-tw/2,TY+9,tw,6,3);x.fill();
          q.tray.forEach((d,n)=>{const dx=TX+(n-(q.tray.length-1)/2)*30,ti=DN.tableOf(S,d.cid);G.draw(x,prato(d.dish),dx,TY-2,{w:32,h:32});if(ti>=0)tx(String(ti+1),dx,TY-20,{size:13,min:9,col:'#fff'})})}
      });
      if(L.drag?.moved){const c=S.queue.find(q=>q.id===L.drag.c);if(c&&!AR?.fregues(x,c.type,L.drag.x,L.drag.y-14,62,1,.92))G.draw(x,art.cust(c.type),L.drag.x,L.drag.y-14,{w:62,h:68,alpha:.92})}
      art.amb.draw(x,t);
      for(let i=L.fx.length-1;i>=0;i--){const f=L.fx[i],k=(now-f.at)/1200;if(k>=1){L.fx.splice(i,1);continue}tx(f.txt,clamp(f.x,80,DN.W-80),f.y-52-(still?0:k*26),{size:19,min:11.5,col:f.col})}
      G.vignette(x,DN.W,DN.H,{a:.2});G.hud.frame(x,DN.W,DN.H,{acc:'#ffb35c',a:.5});
      const d=DN.dayDef(S);
      if(S.ph==='shop')G.hud.banner(x,DN.W,DN.H,d.n,{sub:'Taverna fechada: escolha as melhorias',acc:'#ffb35c',y:DN.H*.44});
      else if(S.ph==='end'||S.ph==='over')G.hud.banner(x,DN.W,DN.H,S.win?'Meta batida!':'A meta escapou',{sub:`${fmt(S.earned)} de ${fmt(S.goal)} ób.${S.win?' · '+starTx(S.stars):''}`,acc:S.win?'#ffd36b':'#ff8fb1',y:DN.H*.44});
      else if(multi&&!host&&!L.V&&NOW()>=C.t0)G.hud.banner(x,DN.W,DN.H,'Entrando na taverna…',{acc:'#ffb35c'});
      else if(L.msg&&now-L.msgAt<2000)G.hud.chip(x,DN.W/2,140,{text:L.msg,al:'center',col:'#ffd36b',size:16,min:11});
      else if(mode==='camp'&&S.day===0&&S.t<14&&NOW()>=C.t0)G.hud.chip(x,DN.W/2,140,{text:S.t<7?'Arraste o cliente até uma mesa':'Toque na mesa para atender',al:'center',col:'#ffd36b',size:16,min:11});
    }
    function hud(){
      C.hud(G.chips([{icon:'bandeira',label:mode==='inf'?'noite':'dia',value:mode==='inf'?S.day+1:`${S.day+1}/${DN.DAYS.length}`},
        {icon:'moeda',label:'caixa/meta',value:`${fmt(S.earned)}/${fmt(S.goal)}`,tone:S.earned>=S.goal?'ok':null},
        {icon:'raio',label:'combo',value:'×'+S.combo,tone:S.combo>=3?'ok':null},
        {icon:'olho',label:'faltam',value:Math.max(0,S.n-S.served-S.lost)},
        {icon:'relogio',value:mmss(S.ph==='open'?S.limit-S.t:S.limit),tone:S.ph==='open'&&S.limit-S.t<25?'warn':null}]));
    }

    const clock=fixedClock(()=>tick());
    inst={
      l10:'diner',gid:()=>gid,
      g60intro:{title:DN.dayDef(S).n,sub:multi?'Mutirão: cada um com a própria fila':DN.dayDef(S).sub,acc:'#ffb35c'},
      st:()=>S,sim:()=>S,local:()=>L,me:()=>myW,command,
      run(n){for(let i=0;i<n&&!MG.over;i++)tick();clock.hold();net();paint();hud()},
      step(){
        if(NOW()<C.t0){clock.hold();paint();hud();return}
        clock.run();net();paint();hud();
      },
      draw,key,ptr,
      msg(p){
        if(!multi)return;
        if(host){if(p.t==='dnc')hostCmd(p)}
        else if(p.t==='dns'&&p.from===C.room.host&&validSnap(p))applySnap(p);
      },
      left(u){const i=crewIds.indexOf(u);if(i>=0&&host&&multi){DN.leave(S,i);const p=C.players.find(a=>a.u===u);hint(`${p?p.n:'Um garçom'} saiu da taverna`);pub(true)}},
      reward(res){
        const out=res&&res.l10;if(!out||out.g!=='diner'||out.mode!==mode)return null;
        const got=[];let first=false;
        const myQ=num((Array.isArray(out.maxQ)?out.maxQ.find(q=>q[0]===C.me):null)?.[1]);
        if(mode==='camp'){
          progress('dn',q=>{q.done=q.done||{};q.stars=q.stars||{};if(out.win){first=!q.done[out.day];q.done[out.day]=1;q.stars[out.day]=Math.max(num(q.stars[out.day]),out.stars)}if(keep){q.wallet=num(out.wallet);q.up={...S.up}}});
          if(out.win){
            if(out.day===0)got.push('dn_primeiro');
            if(DN.DAYS.every((_,i)=>pg('dn').done?.[i]))got.push('dn_semana');
            if(out.stars>=3)got.push('dn_estrelas');
            if(out.day>=2&&!out.lost)got.push('dn_impecavel');
          }
        }else{
          progress('dn',q=>q.inf=Math.max(num(q.inf),out.passed));
          if(out.passed>=3)got.push('dn_infinito');
        }
        if(out.combo>=5)got.push('dn_combo');
        if(out.win&&out.multi&&multi)got.push('dn_equipe');
        if(out.win&&myQ>=6)got.push('dn_fila');
        progress('dn',q=>{q.combo=Math.max(num(q.combo),num(out.combo));got.forEach(k=>q[k]=1)});got.forEach(k=>C.achieve?.(k));
        const gm=gdMul38(C.gd);
        const ob=mode==='inf'?Math.min(130,Math.round(out.passed*14*gm+out.served/2)):out.win?Math.min(100,Math.round((10+out.day*4)*gm)+out.stars*3+(first?25:0)):Math.min(12,num(out.served));
        return{ob,xp:Math.round(ob*.6),why:[mode==='inf'?plural(out.passed,'noite','noites'):out.win?`dia ${out.day+1} · ${starTx(out.stars)}`:'',first?'primeira vez':'',plural(num(out.served),'freguês servido','fregueses servidos')].filter(Boolean).join(' · ')};
      },
      next(){
        const out=MG.over?.l10;if(!out||mode==='inf')return null;
        if(out.win)return out.day<DN.DAYS.length-1?{opt:{day:String(out.day+1)},label:'Próximo dia'}:null;
        return{opt:{day:String(out.day)},label:'Tentar de novo'};
      },
      end(){AR?.fim();alive?.stop()}
    };
    setTimeout(()=>{if(MG.g===inst){paint();document.activeElement?.blur?.()}},0);
    paint();
    if(multi){if(host){alive=keepAlive(inst,clock,()=>pub(false));pub(true)}else alive=keepAlive(inst,clock,()=>send(false))}
    return inst;
  }

  /* ===================================================================
     conquistas
     =================================================================== */
  const NEW=[
    ['dn_primeiro','🍲','Casa Aberta','Bata a meta do primeiro dia na Taverna do Perseus.','dn'],
    ['dn_semana','🏮','Semana de Casa Cheia','Vença os 5 dias da Taverna do Perseus.','dn'],
    ['dn_estrelas','🌟','Três Estrelas do Véu','Termine um dia da Taverna com 3 estrelas.','dn'],
    ['dn_combo','⚡','Patins em Chamas','Faça um combo de 5 entregas rápidas na Taverna.','dn'],
    ['dn_infinito','🕯️','Madrugada Adentro','Vença 3 noites seguidas no modo Infinito da Taverna.','dn'],
    ['dn_equipe','🧑‍🍳','Mutirão na Cozinha','Vença uma noite da Taverna em equipe.','dn'],
    ['dn_fila','🧾','Memória de Garçom','Enfileire 6 ações de uma vez e vença a noite.','dn',1],
    ['dn_impecavel','🎩','Ninguém Sai Bravo','Vença o dia 3 ou posterior da Taverna sem perder nenhum freguês.','dn',1],
    ['pm_primeiro','👻','Primeira Travessia','Vença um labirinto no Labirinto do Véu.','pm'],
    ['pm_todos','🗺️','Quatro Chaves do Véu','Vença os 4 labirintos do Labirinto do Véu.','pm'],
    ['pm_banquete','🍽️','Banquete Espectral','Bana os 4 espectros com um só Selo de Poder.','pm'],
    ['pm_reliquia','🏺','Colecionador de Relíquias','Pegue 3 relíquias numa mesma partida do Labirinto.','pm'],
    ['pm_dez','💯','Dez Mil Luzes','Faça 10.000 pontos numa partida do Labirinto do Véu.','pm'],
    ['pm_duelo','⚔️','Dono do Labirinto','Vença um Duelo de Pontos no Labirinto do Véu.','pm'],
    ['pm_intacto','🪶','Nem Um Arrepio','Vença 2 labirintos seguidos sem perder vida.','pm',1],
    ['pm_tunel','🚇','Porta dos Fundos','Atravesse o túnel com um espectro no encalço 3 vezes numa partida.','pm',1],
  ];
  const PROG={
    dn_semana:()=>[Object.keys(pg('dn').done||{}).length,DN.DAYS.length],
    dn_combo:()=>[Math.min(5,num(pg('dn').combo)),5],
    dn_infinito:()=>[Math.min(3,num(pg('dn').inf)),3],
    pm_todos:()=>[Object.keys(pg('pm').done||{}).length,PM.MAZES.length],
    pm_banquete:()=>[Math.min(4,num(pg('pm').combo)),4],
    pm_reliquia:()=>[Math.min(3,num(pg('pm').relics)),3],
    pm_dez:()=>[Math.min(10000,num(pg('pm').best)),10000]
  };
  NEW.forEach(([id,ico,n,d,group,secret])=>{
    ACH[id]={ico,n,d,...(secret?{secret:true}:{})};REW20[id]=secret?50:30;
    PROG20[id]=PROG[id]||(()=>[num(pg(group)[id]),1]);
  });

  /* ===================================================================
     rede, botões de toque e registro
     =================================================================== */
  ['dns','dnc','pms','pmt'].forEach(t=>MG_FAST.add(t));
  MG_MUST.add('pmf');
  /* retrato de uma partida que este aparelho ainda não montou (perdeu o começo ou o Arcade
     estava carregando): monta agora, com a mesma semente e o mesmo instante do anfitrião */
  const WRAP={dns:'diner',pmt:'pacman'};
  {const _on=mgOnMsg;mgOnMsg=function(p){
    try{
      const g=p&&WRAP[p.t],r=MG.room;
      if(g&&r&&p.id===r.id&&r.g===g&&p.from===r.host&&r.host!==uid3()&&p.ph!=='over'&&Number.isFinite(p.t0)&&MG.open){
        const cur=MG.g;
        if(!cur||cur.l10!==g||p.t0>cur.gid()){r.st='play';mgStartLocal(r,p.seed,p.t0)}
      }
    }catch(e){console.warn('[lote 10] retrato',e)}
    return _on.apply(this,arguments)}}
  /* no fim, o resultado ocupa o palco inteiro */
  {const _so=mgShowOver;mgShowOver=function(res){
    const out=_so.apply(this,arguments);
    try{const g=document.querySelector('#mgMain .mg-game.l10');if(g){g.classList.add('l10-over');document.activeElement?.blur?.();const m=$('mgMain');if(m)m.scrollTop=0;requestAnimationFrame(()=>{if(g.isConnected)mgFit()})}}catch(e){console.warn('[lote 10] fim',e)}
    return out}}
  {const _p=padHtml;padHtml=function(p){
    const b=(k,l,al)=>`<button type="button" class="mg-pb" data-k="${k}" aria-label="${al}">${l}</button>`;
    if(p==='pm62')return`<div>${b('KeyA','◀','Esquerda')}${b('KeyD','▶','Direita')}</div><div>${b('KeyW','▲','Cima')}${b('KeyS','▼','Baixo')}</div>`;
    return _p.apply(this,arguments)}}

  const dnBadge=i=>{const s=pg('dn').stars?.[i];return s?starTx(s):''};
  defineArcadeGame('diner',{...GAMES12.diner,name:'Taverna do Perseus',short:'Taverna',ico:'🍲',status:'ready',make:diner,modes:['solo','mesa'],max:4,rec:true,unit:'ób.',W:DN.W,H:DN.H,pad:'',
    solo:'🎯 Solo',mesaLabel:'👥 Mesa até 4',
    desc:'O Perseus de patins atende fregueses sobrenaturais: acomode, anote, entregue e recolha as gorjetas. 5 dias, loja de melhorias, Infinito e mutirão.',
    rule:'Mutirão: até 4 garçons na mesma taverna, cada um com a própria fila e a própria bandeja. O caixa e a meta são da equipe; o anfitrião compra as melhorias.',
    keys:'Arraste o cliente até a mesa · clique em mesas e pratos para enfileirar · 1–6 mesas · Q W E R T Y balcão · S senta · Backspace desfaz',touch:'Arraste o cliente até a mesa · toque em mesas e pratos para enfileirar',
    setup:{
      def:()=>({m:'camp',day:String(dnUnlocked())}),
      fields:o=>[{k:'m',l:'Modo',opts:[{v:'camp',n:'Campanha',ico:'🏮',d:'5 dias, um por partida.'},{v:'inf',n:'Infinito',ico:'♾',d:'Noites cada vez mais cheias até a meta escapar.'}]},
        ...(o.m==='inf'?[]:[{k:'day',l:'Dia',opts:DN.DAYS.map((d,i)=>({v:String(i),n:`${i+1}. ${d.n}`,d:d.sub,ico:pg('dn').done?.[i]?'✅':'🍲',lock:i>dnUnlocked(),badge:dnBadge(i)}))}])],
      fix:o=>{if(o.m!=='inf')o.m='camp';o.day=String(clamp(Math.floor(num(o.day)),0,dnUnlocked()))},
      intro:o=>o._m==='solo'?'O caixa e as melhorias da campanha ficam guardados neste aparelho.':'Todos atendem juntos; a casa fica mais cheia a cada garçom.',
      sum:()=>'A dificuldade do jogo muda a paciência dos fregueses, o ritmo da porta e a meta do dia.'
    }});
  const pmBadge=()=>{const b=num(pg('pm').best);return b?'🏆 '+fmt(b):''};
  defineArcadeGame('pacman',{...GAMES12.pacman,name:'Labirinto do Véu',short:'Labirinto',ico:'👻',status:'ready',make:pacman,modes:['solo','mesa'],max:6,rec:true,unit:'pts',W:PMW,H:PMH,pad:'pm62',
    solo:'🎯 Arcade Clássico',
    desc:'Colha as orbes de essência, use os Selos de Poder para banir os 4 Espectros e pegue as relíquias. 4 labirintos, sozinho ou em Duelo de Pontos.',
    rule:'Duelo de Pontos: todos jogam o mesmo labirinto ao mesmo tempo, com 3 vidas. Quando o tempo acaba, vence quem tiver mais pontos. Quem perde as vidas assiste.',
    keys:'Setas ou WASD (dá para pedir a curva antes da esquina) · deslizar o mouse também vira',touch:'Deslize no labirinto ou use as setas',
    setup:{
      def:()=>({lv:String(pmUnlocked()),d:'1'}),
      fields:o=>o._m==='solo'?[{k:'lv',l:'Começar no labirinto',opts:PM.MAZES.map((m,i)=>({v:String(i),n:`${i+1}. ${m.n}`,ico:pg('pm').done?.[m.id]?'✅':'🌀',lock:i>pmUnlocked(),badge:i?'':pmBadge()}))}]
        :[{k:'d',l:'Duração do duelo',opts:[{v:'0',n:'2 minutos',ico:'⚡'},{v:'1',n:'3 minutos',ico:'⏱'},{v:'2',n:'5 minutos',ico:'⏳'}]}],
      fix:o=>{o.lv=String(clamp(Math.floor(num(o.lv)),0,pmUnlocked()));o.d=String(clamp(Math.floor(num(o.d??1)),0,2))},
      intro:o=>o._m==='solo'?'Quatro labirintos que se repetem cada vez mais rápidos, até o 16º.':'A mesma semente para todos.',
      sum:o=>o._m==='solo'?'Vidas: 5, 3, 3 ou 2 conforme a dificuldade, mais uma aos 10.000 pontos.':'A dificuldade do jogo muda a rapidez dos espectros e a duração do Selo.'
    }});

  T3.lote10={pm:PM,dn:DN,ach:NEW.map(a=>a[0])};
  console.info('[Tulpa] Arcade lote 10 carregado (Taverna do Perseus e Labirinto do Véu)');
})();
