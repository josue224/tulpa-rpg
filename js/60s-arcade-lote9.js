/* ===================================================================
   TULPA · ARCADE · LOTE 9 — 🔥 CHAMA & ABISMO e 🍧 SORVETE QUEBRADO
   ------------------------------------------------------------------
   (O js/60s-quadro-investigacao.js é outro arquivo: os dois não se
   conhecem.)
   Carregado pela QUEUE do js/60d, depois do motor gráfico, das camadas
   do Arcade e dos lotes 7 e 8. IIFE: nenhum nome global novo (só
   T3.lote9, com as simulações puras usadas pelos testes).

   Os dois jogos rodam em passo fixo (1/120 s): a física e as regras não
   dependem da taxa de quadros.

   Rede (2 pessoas): o anfitrião é a autoridade e o único que chama
   C.finish. Cada aparelho move o próprio boneco na hora (predição) e
   manda a posição; o anfitrião confere (velocidade possível, paredes,
   portões e blocos) e, se não aceitar, devolve o boneco ao lugar (tp).
   - Chama & Abismo:   'ed2s' (retrato) e 'ed2i' (posição e comandos).
   - Sorvete Quebrado: 'ib2s' (retrato) e 'ib2i' (posição e sopros).
   Nenhum dos dois tem informação oculta.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcLote9)return;
  window.__arcLote9=true;

  const DT=1/120;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;

  /* ===================================================================
     🔥 CHAMA & ABISMO — simulação pura (sem tela, sem rede, sem sorteio)
     -------------------------------------------------------------------
     Mapa 24 × 18 ladrilhos de 32. '#' pedra · '/' '\' rampas ·
     'F' poça de fogo · 'W' poça de água · 'T' lodo do Vazio ·
     '1' '2' início da Chama e do Abismo · 'r' 'b' gemas · 'X' 'Y' base
     das portas (a porta ocupa o ladrilho marcado e o de cima).
     =================================================================== */
  const ED=(()=>{
    const T=32,COLS=24,ROWS=18,W=T*COLS,H=T*ROWS,PW=20,PH=28;
    const RUN=160,ACC=1500,AIR=1200,GRAV=1000,JUMP=400,FALL=520,COYOTE=.1,BUF=.12,STEP=12,GATE_T=.35,PLATH=14,DOOR_T=.4;
    /* quem sobrevive em cada poça: 0 Chama, 1 Abismo, -1 ninguém */
    const POOL={F:0,W:1,T:-1};
    const POOLN={F:'fogo',W:'água',T:'lodo do Vazio'};
    const SOLID={'#':1,F:1,W:1,T:1};

    const LEVELS=[];
    /* 1 */
    LEVELS.push({id:'aurora',n:'Templo da Aurora',th:'fe',par:60,
      sub:'Andar, pular e atravessar o próprio elemento.',
      map:[
        '########################',
        '#......................#',
        '#......................#',
        '#..X..Y................#',
        '##########WW##FF####...#',
        '#......................#',
        '#.......r......b.....###',
        '#....................###',
        '#...####FF####WW########',
        '#......................#',
        '###...b......r.........#',
        '###......r......b......#',
        '#########FF####WW###...#',
        '#......................#',
        '#....................###',
        '#.1.2....r.....b.....###',
        '########FF####WW########',
        '########################'
      ]});
    /* 2 */
    LEVELS.push({id:'lodo',n:'Templo do Lodo',th:'natureza',par:60,
      sub:'Rampas, o lodo do Vazio e o primeiro portão: um segura, o outro passa.',
      map:[
        '########################',
        '########################',
        '########################',
        '########################',
        '########################',
        '#......................#',
        '#......rb..............#',
        '#............r....b.X.Y#',
        '#...###TT###FF###WW#####',
        '#......................#',
        '###.br.................#',
        '###.............rb.....#',
        '####TT#############....#',
        '#......................#',
        '#...........rb....../###',
        '#.1.2....../##\\..../####',
        '#######TT#######WW######',
        '########################'
      ],
      btns:[{x:14,y:11,ch:'a'},{x:8,y:11,ch:'a'}],
      gates:[{x:11,y:9,h:3,ch:'a'}]});
    /* 3 */
    LEVELS.push({id:'alavancas',n:'Templo das Alavancas',th:'ilusao',par:60,
      sub:'Alavancas, poças largas demais para pular e uma ponte que emerge do fogo.',
      map:[
        '########################',
        '########################',
        '########################',
        '########################',
        '########################',
        '#......................#',
        '#.............rb.......#',
        '#..X.Y.br..............#',
        '##############TT####...#',
        '#......................#',
        '#..........b.........###',
        '#........r..r........###',
        '#...####FFFFFF##########',
        '#.r....................#',
        '###....................#',
        '###...12....b.b........#',
        '##########WWWWWW########',
        '########################'
      ],
      levers:[{x:19,y:15,ch:'a',d:1},{x:17,y:11,ch:'b',d:1},{x:18,y:7,ch:'c',d:-1}],
      gates:[{x:4,y:13,h:3,ch:'a'},{x:11,y:5,h:3,ch:'c'}],
      plats:[{x:8,y:12.45,w:6,to:[8,11.75],v:40,ch:'b',k:'ponte'}]});
    /* 4 */
    LEVELS.push({id:'elevadores',n:'Templo dos Elevadores',th:'verdade',par:100,
      sub:'Plataformas que vão, vêm e sobem enquanto alguém segura o botão.',
      map:[
        '########################',
        '########################',
        '########################',
        '########################',
        '########################',
        '#......................#',
        '#........b..r..........#',
        '#...................X.Y#',
        '#..#####WW##FF##########',
        '#......................#',
        '#..........b...........#',
        '#.........r....b.......#',
        '##########FF########..##',
        '#......................#',
        '#..........rb..........#',
        '#..1.2.................#',
        '########TTTTTTTT########',
        '########################'
      ],
      btns:[{x:17,y:15,ch:'a'},{x:17,y:11,ch:'a'},{x:14,y:7,ch:'c'},{x:18,y:7,ch:'c'}],
      gates:[{x:16,y:5,h:3,ch:'c'}],
      plats:[{x:8,y:15.75,w:2,to:[14,15.75],v:56,auto:true,wait:1.2},{x:20,y:16,w:2,to:[20,12],v:64,ch:'a'},{x:1,y:12,w:2,to:[1,8],v:56,auto:true,wait:1.6}]});
    /* 5 */
    LEVELS.push({id:'gemeas',n:'Templo das Portas Gêmeas',th:'inexistencia',par:70,
      sub:'Portas gêmeas: só abrem com os dois botões apertados ao mesmo tempo.',
      map:[
        '########################',
        '########################',
        '########################',
        '########################',
        '########################',
        '#......................#',
        '#...........br.........#',
        '#...................X.Y#',
        '#...########TT##########',
        '#......................#',
        '###....................#',
        '###..........b..r......#',
        '##########..###FFFF#####',
        '#......................#',
        '#...........##.........#',
        '#r....r...12##...b....b#',
        '####FFFF########WWWW####',
        '########################'
      ],
      btns:[{x:2,y:15,ch:'a'},{x:21,y:15,ch:'b'},{x:20,y:11,ch:'c'},{x:7,y:11,ch:'d'},{x:7,y:7,ch:'e'},{x:11,y:7,ch:'e'},{x:15,y:7,ch:'f'},{x:19,y:7,ch:'f'}],
      gates:[{x:10,y:12,w:2,h:1,all:['a','b'],latch:true},{x:5,y:9,h:3,all:['c','d'],latch:true},{x:9,y:5,h:3,ch:'e'},{x:17,y:5,h:3,ch:'f'}]});
    /* 6 */
    LEVELS.push({id:'veu',n:'Templo do Véu',th:'cripta',par:120,
      sub:'Tudo o que os templos ensinaram, até o topo.',
      map:[
        '########################',
        '#......................#',
        '#.........rb...........#',
        '#.X.Y..../##\\..........#',
        '###############TT###..##',
        '#......................#',
        '#......r....b..........#',
        '#......................#',
        '#...###FF##WW#####T#####',
        '#......................#',
        '###..............r.....#',
        '###........b..b........#',
        '##########WWWWWW####...#',
        '#......................#',
        '#......rb...r..........#',
        '#.1.2./##\\.............#',
        '############TT##########',
        '########################'
      ],
      btns:[{x:6,y:11,ch:'c'},{x:8,y:11,ch:'d'},{x:13,y:7,ch:'e'},{x:17,y:7,ch:'e'},{x:19,y:7,ch:'f'},{x:18,y:3,ch:'f'}],
      levers:[{x:16,y:15,ch:'a',d:1},{x:7,y:11,ch:'b',d:-1}],
      gates:[{x:5,y:9,h:3,all:['c','d'],latch:true},{x:15,y:5,h:3,ch:'e'}],
      plats:[{x:20,y:16,w:3,to:[20,12],v:60,auto:true,wait:1.5,ch:'a'},{x:10,y:12.45,w:6,to:[10,11.75],v:40,ch:'b',k:'ponte'},{x:20,y:8,w:2,to:[20,4],v:64,ch:'f'}]});

    const parsed=[];
    function parse(li){
      if(parsed[li])return parsed[li];
      const d=LEVELS[li],g=d.map.map(r=>r.split(''));
      const L={i:li,d,g,spawn:[null,null],door:[null,null],gems:[],
        btns:(d.btns||[]).map(b=>({...b})),levers:(d.levers||[]).map(b=>({...b})),
        gates:(d.gates||[]).map(b=>({...b})),
        plats:(d.plats||[]).map(p=>({...p,w:p.w||2,v:p.v||64}))};
      for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
        const ch=g[r]?.[c]??'#';
        if(ch==='1'||ch==='2'){L.spawn[ch==='1'?0:1]={c,r};g[r][c]='.'}
        else if(ch==='r'||ch==='b'){L.gems.push({c,r,o:ch==='r'?0:1});g[r][c]='.'}
        else if(ch==='X'||ch==='Y'){L.door[ch==='X'?0:1]={c,r};g[r][c]='.'}
      }
      parsed[li]=L;return L;
    }
    const tile=(L,c,r)=>c<0||r<0||c>=COLS||r>=ROWS?'#':L.g[r][c];

    function mkP(s){return{x:s.c*T+(T-PW)/2,y:(s.r+1)*T-PH,vx:0,vy:0,g:true,coy:0,buf:0,jh:false,face:1,door:false,pf:-1}}
    function create(li){
      const L=parse(li);
      return{li,L,t:0,p:[mkP(L.spawn[0]),mkP(L.spawn[1])],
        lev:L.levers.map(()=>false),gate:L.gates.map(()=>0),latch:L.gates.map(()=>false),
        plat:L.plats.map(p=>({x:p.x*T,y:p.y*T,dir:0,w:0})),gem:L.gems.map(()=>false),
        ch:{},press:L.btns.map(()=>false),dead:null,door:0,win:false,ev:[]};
    }
    function clone(S){
      return{li:S.li,L:S.L,t:S.t,p:[{...S.p[0]},{...S.p[1]}],lev:S.lev.slice(),gate:S.gate.slice(),latch:S.latch.slice(),
        plat:S.plat.map(p=>({...p})),gem:S.gem.slice(),ch:{...S.ch},press:S.press.slice(),dead:S.dead,door:S.door,win:S.win,ev:[]};
    }

    const gateRect=(S,i,open=S.gate[i])=>{const g=S.L.gates[i],h=(g.h||1)*T*(1-open);return h<2?null:{x:g.x*T,y:g.y*T,w:(g.w||1)*T,h,gate:i}};
    const platRect=(S,i)=>({x:S.plat[i].x,y:S.plat[i].y,w:S.L.plats[i].w*T,h:PLATH,plat:i});
    const hit=(a,b)=>a.x<b.x+b.w-.001&&a.x+a.w>b.x+.001&&a.y<b.y+b.h-.001&&a.y+a.h>b.y+.001;
    /* tudo o que é sólido e encosta na caixa; opt: {plats:false, skip:índice de plataforma} */
    function solids(S,x,y,w,h,opt){
      const out=[],box={x,y,w,h},L=S.L;
      const c0=Math.floor((x+.001)/T),c1=Math.floor((x+w-.001)/T),r0=Math.floor((y+.001)/T),r1=Math.floor((y+h-.001)/T);
      for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)if(SOLID[tile(L,c,r)])out.push({x:c*T,y:r*T,w:T,h:T});
      for(let i=0;i<S.gate.length;i++){const q=gateRect(S,i);if(q&&hit(box,q))out.push(q)}
      if(!opt||opt.plats!==false)for(let i=0;i<S.plat.length;i++){if(opt&&opt.skip===i)continue;const q=platRect(S,i);if(hit(box,q))out.push(q)}
      return out;
    }
    const free=(S,x,y,opt)=>!solids(S,x,y,PW,PH,opt).length;

    /* altura do chão de uma rampa no ponto cx (null se o ladrilho não é rampa) */
    function slopeY(L,cx,r){
      const c=Math.floor(cx/T),k=tile(L,c,r);
      if(k==='/')return(r+1)*T-(cx-c*T);
      if(k==='\\')return r*T+(cx-c*T);
      return null;
    }

    function channels(S){
      const L=S.L,ch={};
      for(let i=0;i<L.levers.length;i++)if(S.lev[i])ch[L.levers[i].ch]=1;
      for(let i=0;i<L.btns.length;i++){
        const b=L.btns[i],zx=b.x*T+3,zy=(b.y+1)*T;let on=false;
        for(const p of S.p){const foot=p.y+PH;if(p.x<zx+T-6&&p.x+PW>zx&&foot>=zy-7&&foot<=zy+2){on=true;break}}
        S.press[i]=on;if(on)ch[b.ch]=1;
      }
      S.ch=ch;
    }
    /* spec: {ch:'a'} ou {all:['a','b']} */
    const active=(S,spec)=>spec.all?spec.all.every(k=>S.ch[k]):spec.ch?!!S.ch[spec.ch]:false;

    function moveGates(S,h){
      const L=S.L;
      for(let i=0;i<L.gates.length;i++){
        const g=L.gates[i];let want=active(S,g);
        if(want&&g.latch&&!S.latch[i]){S.latch[i]=true;S.ev.push({k:'latch',i})}
        if(S.latch[i])want=true;
        const o=S.gate[i];
        if(want&&o<1){if(o===0)S.ev.push({k:'gate',i,on:1});S.gate[i]=Math.min(1,o+h/GATE_T)}
        else if(!want&&o>0){
          const n=Math.max(0,o-h/GATE_T),q=gateRect(S,i,n);
          /* nunca fecha em cima de alguém */
          if(!q||!S.p.some(p=>hit({x:p.x,y:p.y,w:PW,h:PH},q))){if(o===1)S.ev.push({k:'gate',i,on:0});S.gate[i]=n}
        }
      }
    }
    function movePlats(S,h,remote){
      const L=S.L;
      for(let i=0;i<L.plats.length;i++){
        const d=L.plats[i],q=S.plat[i];
        const a={x:d.x*T,y:d.y*T},b={x:d.to[0]*T,y:d.to[1]*T};
        let goal;
        const on=d.ch||d.all?active(S,d):true;
        if(d.auto&&on){if(q.w>0){q.w-=h;continue}goal=q.dir?a:b}
        else if(d.auto){goal=a;q.dir=0;q.w=0}
        else goal=on?b:a;
        const dx=goal.x-q.x,dy=goal.y-q.y,dist=Math.hypot(dx,dy);
        if(dist<1e-6){if(d.auto&&on){q.dir^=1;q.w=d.wait??1}continue}
        const k=Math.min(1,d.v*h/dist),mx=dx*k,my=dy*k;
        const nr={x:q.x+mx,y:q.y+my,w:d.w*T,h:PLATH};
        const riders=[];let blocked=false;
        for(let n=0;n<2;n++){
          const p=S.p[n],foot=p.y+PH,over=p.x<q.x+nr.w-.001&&p.x+PW>q.x+.001;
          /* o boneco do outro aparelho chega com atraso: quem está rente ao topo é passageiro, não obstáculo */
          if(n===remote){if(over&&Math.abs(foot-q.y)<=22)continue}
          else if(p.pf===i&&p.g){riders.push(p);continue}
          if(hit({x:p.x,y:p.y,w:PW,h:PH},nr)){blocked=true;break}
        }
        if(!blocked&&my<0)for(const p of riders){
          if(free(S,p.x+mx,p.y+my,{skip:i})||!free(S,p.x,p.y,{skip:i}))continue;
          /* quina do vão: ajeita o passageiro até 12 px para dentro antes de desistir */
          const dir=p.x+PW/2<q.x+nr.w/2?1:-1;let ok=false;
          for(let d=1;d<=12&&!ok;d++)if(free(S,p.x+dir*d,p.y+my,{skip:i})){p.x+=dir*d;ok=true}
          if(!ok){blocked=true;break}
        }
        if(blocked)continue;
        q.x+=mx;q.y+=my;
        for(const p of riders){
          if(mx&&free(S,p.x+mx,p.y,{skip:i}))p.x+=mx;
          p.y=q.y-PH;
        }
      }
    }

    function movePlayer(S,i,inp,h){
      const p=S.p[i];
      const dir=(inp.r?1:0)-(inp.l?1:0),tv=dir*RUN,a=(p.g?ACC:AIR)*h;
      p.vx=p.vx<tv?Math.min(tv,p.vx+a):Math.max(tv,p.vx-a);
      if(dir)p.face=dir;
      if(inp.j&&!p.jh)p.buf=BUF;
      p.jh=!!inp.j;
      if(p.g)p.coy=COYOTE;else p.coy-=h;
      if(p.buf>0&&p.coy>0){p.vy=-JUMP;p.g=false;p.coy=0;p.buf=0;p.pf=-1;S.ev.push({k:'jump',i})}
      if(p.buf>0)p.buf-=h;
      const was=p.g;
      /* horizontal, com degrau baixo (inclusive o encontro de rampa com piso) */
      if(p.vx){
        p.x+=p.vx*h;
        const o=solids(S,p.x,p.y,PW,PH);
        if(o.length){
          const top=Math.min(...o.map(q=>q.y));
          if(was&&p.vy>=0&&p.y+PH-top<=STEP&&free(S,p.x,top-PH))p.y=top-PH;
          else{p.x=p.vx>0?Math.min(...o.map(q=>q.x))-PW:Math.max(...o.map(q=>q.x+q.w));p.vx=0}
        }
      }
      /* vertical */
      p.vy=Math.min(FALL,p.vy+GRAV*h);
      p.y+=p.vy*h;p.g=false;p.pf=-1;
      const o=solids(S,p.x,p.y,PW,PH);
      if(o.length){
        if(p.vy>0){
          const top=Math.min(...o.map(q=>q.y));p.y=top-PH;p.vy=0;p.g=true;
          const pl=o.find(q=>q.plat!==undefined&&Math.abs(q.y-top)<.01);if(pl)p.pf=pl.plat;
        }else{p.y=Math.max(...o.map(q=>q.y+q.h));p.vy=0}
      }
      /* rampas: o apoio é o ponto do meio dos pés */
      const cx=p.x+PW/2,r0=Math.floor((p.y+PH-STEP-1)/T),r1=Math.floor((p.y+PH+STEP)/T);
      for(let r=r0;r<=r1;r++){
        const sy=slopeY(S.L,cx,r);if(sy===null)continue;
        const foot=p.y+PH;
        if(foot>sy-.01&&foot-sy<T*.9){p.y=sy-PH;if(p.vy>=0){p.vy=0;p.g=true;p.pf=-1}break}
        if(was&&p.vy>=0&&sy-foot<=STEP&&sy>foot){p.y=sy-PH;p.vy=0;p.g=true;p.pf=-1;break}
      }
      /* desce degraus baixos sem "pular" no ar */
      if(was&&!p.g&&p.vy>=0){
        const u=solids(S,p.x,p.y+PH,PW,STEP);
        if(u.length){const top=Math.min(...u.map(q=>q.y));
          if(top>=p.y+PH-.5&&free(S,p.x,top-PH)){p.y=top-PH;p.vy=0;p.g=true;const pl=u.find(q=>q.plat!==undefined&&Math.abs(q.y-top)<.01);if(pl)p.pf=pl.plat}}
      }
    }
    /* o boneco está apoiado num ladrilho? devolve o caractere da poça perigosa, ou null */
    function hazard(S,i){
      const p=S.p[i];if(p.pf>=0)return null;
      const foot=p.y+PH,r=Math.floor((foot+1)/T);
      if(Math.abs(foot-r*T)>1.6)return null;
      const cx=p.x+PW/2;
      for(const sx of[cx-3,cx,cx+3]){const k=tile(S.L,Math.floor(sx/T),r);if(k in POOL&&POOL[k]!==i)return k}
      return null;
    }
    function touches(S,i){
      const L=S.L,p=S.p[i];
      for(let g=0;g<L.gems.length;g++){
        const m=L.gems[g];if(S.gem[g]||m.o!==i)continue;
        const gx=m.c*T+T/2,gy=m.r*T+T/2+2,nx=clamp(gx,p.x,p.x+PW),ny=clamp(gy,p.y,p.y+PH);
        if((nx-gx)**2+(ny-gy)**2<11*11){S.gem[g]=true;S.ev.push({k:'gem',i,g})}
      }
      for(let n=0;n<L.levers.length;n++){
        const v=L.levers[n];
        /* puxada passando na direção da seta; fica puxada (sem armadilha de voltar por cima) */
        if(!S.lev[n]&&Math.sign(p.vx)===(v.d||1)&&Math.abs(p.vx)>20&&p.x<v.x*T+26&&p.x+PW>v.x*T+6&&p.y<(v.y+1)*T&&p.y+PH>v.y*T+8){S.lev[n]=true;S.ev.push({k:'lever',i,n})}
      }
      const d=L.door[i],cx=p.x+PW/2,foot=p.y+PH;
      p.door=!!p.g&&cx>=d.c*T+3&&cx<=d.c*T+T-3&&foot>d.r*T&&foot<=(d.r+1)*T+1.5;
    }
    /* um passo fixo. inp = [{l,r,j},{l,r,j}]; remote = índice do boneco movido por outro aparelho (ou -1) */
    function step(S,inp,remote=-1){
      if(S.win||S.dead)return S;
      S.t+=DT;
      channels(S);
      moveGates(S,DT);
      movePlats(S,DT,remote);
      for(let i=0;i<2;i++)if(i!==remote)movePlayer(S,i,inp[i]||{},DT);
      for(let i=0;i<2;i++){
        if(i===remote){const p=S.p[i];p.g=standing(S,i);p.pf=onPlat(S,i)}
        touches(S,i);
        const k=hazard(S,i);
        /* no boneco remoto vale só a posição: o outro aparelho não decide se está apoiado */
        if(k&&(S.p[i].g||i===remote)){S.dead={who:i,k,x:S.p[i].x,y:S.p[i].y};S.ev.push({k:'die',i,t:k});return S}
      }
      if(S.p[0].door&&S.p[1].door){S.door+=DT;if(S.door>=DOOR_T){S.win=true;S.ev.push({k:'win'})}}else S.door=0;
      return S;
    }
    /* aparelho do convidado: só as plataformas e o próprio boneco, sem julgar quedas, gemas ou portas */
    function predict(S,i,inp){S.t+=DT;movePlats(S,DT,1-i);movePlayer(S,i,inp||{},DT)}
    function onPlat(S,i){
      const p=S.p[i],foot=p.y+PH;
      for(let n=0;n<S.plat.length;n++){const q=platRect(S,n);if(p.x<q.x+q.w&&p.x+PW>q.x&&Math.abs(foot-q.y)<=6&&Math.abs(p.vy)<90)return n}
      return-1;
    }
    /* apoiado, calculado pelo anfitrião (não confia no que o convidado diz) */
    function standing(S,i){
      const p=S.p[i],foot=p.y+PH,cx=p.x+PW/2;
      if(Math.abs(p.vy)>90)return false;
      if(onPlat(S,i)>=0)return true;
      if(solids(S,p.x,foot,PW,2,{plats:false}).length)return true;
      for(let r=Math.floor((foot-2)/T);r<=Math.floor((foot+2)/T);r++){const sy=slopeY(S.L,cx,r);if(sy!==null&&Math.abs(sy-foot)<=2.5)return true}
      return false;
    }
    /* movimento do convidado: o anfitrião aceita? budget = {x,up,down} em px, recarregado pelo tempo */
    function remoteOk(S,i,nx,ny,budget){
      const p=S.p[i];
      if(![nx,ny].every(Number.isFinite))return false;
      if(nx<T-6||nx>W-T-PW+6||ny<0||ny>H-PH)return false;
      const dx=Math.abs(nx-p.x),dy=ny-p.y;
      if(dx>budget.x||(dy<0&&-dy>budget.up)||(dy>0&&dy>budget.down))return false;
      /* nada de atravessar parede ou portão fechado (confere o caminho em pedaços, com folga nas bordas) */
      const n=Math.max(1,Math.ceil(Math.max(dx,Math.abs(dy))/8));
      for(let k=1;k<=n;k++){const x=p.x+(nx-p.x)*k/n,y=p.y+(ny-p.y)*k/n;if(solids(S,x+5,y+8,PW-10,PH-16,{plats:false}).length)return false}
      return true;
    }

    return{T,COLS,ROWS,W,H,PW,PH,DT,RUN,JUMP,GRAV,FALL,PLATH,POOL,POOLN,LEVELS,parse,tile,create,clone,step,predict,solids,slopeY,channels,active,gateRect,platRect,standing,remoteOk,hazard};
  })();

  /* ===================================================================
     🍧 SORVETE QUEBRADO — simulação pura
     -------------------------------------------------------------------
     Grade 13 × 11. '.' livre · '#' rocha · 'i' gelo · '1' '2' início ·
     inimigos 'p' Vagante, 'c' Caçador, 'b' Quebrador, 'g' Fantasma ·
     frutas 'A' 'B' 'C' (ondas 1, 2 e 3) e 'X' 'Y' 'Z' (as mesmas ondas,
     já congeladas). Direções: 0 cima, 1 direita, 2 baixo, 3 esquerda.
     O sorteio usa só o gerador da própria partida (mesma semente e mesmos
     comandos = mesma partida).
     =================================================================== */
  const IB=(()=>{
    const GW=13,GH=11,N=GW*GH,DX=[0,1,0,-1],DY=[-1,0,1,0];
    const SPEED=.19,TURN=.085,BUFT=.28,BLOWBUF=.32,CASCADE=.045,BLOWCD=.17,RESP=1.5,INV=2.4,BRKT=.8;
    const ESPD={p:.34,c:.37,b:.43,g:.48};
    const ENAME={p:'Vagante',c:'Caçador',b:'Quebrador',g:'Fantasma'};
    const LIVES=[5,4,3,2],ESLOW=[1.2,1,.9,.8],TIMEK=[1.3,1,.9,.82];
    const FRUIT=['morango','uva','kiwi','laranja','cereja','limão'];
    const inside=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH;
    const idx=(x,y)=>y*GW+x;

    const LEVELS=[
      {n:'Primeira Geada',sub:'Sopre para erguer gelo; sopre de novo para quebrar.',limit:100,map:[
        'A.....#.....A',
        '.iii.....iii.',
        '.i.........i.',
        '.i.A##.##A.i.',
        '......p......',
        '##.B.....B.##',
        '.............',
        '.i.A##.##A.i.',
        '.i.........i.',
        '.iiB.....Bii.',
        '1.....#.....2']},
      {n:'Cofre de Gelo',sub:'Há frutas congeladas: quebre o gelo para colher.',limit:110,map:[
        'p...........p',
        '.##.iiiii.##.',
        '.#X.i.A.i.X#.',
        '.....A.A.....',
        '.ii.##.##.ii.',
        '.iX.......Xi.',
        '.ii.##.##.ii.',
        '.....B.B.....',
        '.#Y.i.B.i.Y#.',
        '.##.iiiii.##.',
        '1...........2']},
      {n:'O Primeiro Caçador',sub:'Ele segue você. O gelo corta o caminho dele.',limit:120,map:[
        'A..i..c..i..A',
        '.#.i.###.i.#.',
        '.#...A.A...#.',
        '.ii#.....#ii.',
        '....#.B.#....',
        'B.i...#...i.B',
        '....#.B.#....',
        '.ii#.....#ii.',
        '.#...Y.Y...#.',
        '.#.i.###.i.#.',
        '1..i..p..i..2']},
      {n:'Quebra-Gelo',sub:'O Quebrador derruba um bloco de cada vez. Ganhe tempo.',limit:120,map:[
        'b...........p',
        '.i#i#.#.#i#i.',
        '.A.........A.',
        '.i#.iiAii.#i.',
        '...Xi...iX...',
        '.#..i.#.i..#.',
        '...Yi...iY...',
        '.i#.iiBii.#i.',
        '.B.........B.',
        '.i#i#.#.#i#i.',
        '1...........2']},
      {n:'Assombração Fria',sub:'O Fantasma atravessa o gelo. Não confie em paredes.',limit:120,map:[
        'p.....g.....p',
        '.##i#...#i##.',
        '.#A.......A#.',
        '.i..#iAi#..i.',
        '.#.B.....B.#.',
        '...#.i#i.#...',
        '.#.B.....B.#.',
        '.i..#iAi#..i.',
        '.#Y.......Y#.',
        '.##i#...#i##.',
        '1...........2']},
      {n:'Matilha',sub:'Dois Caçadores e um Quebrador. Três ondas de frutas.',limit:150,map:[
        'c.....b.....c',
        '.#.##.i.##.#.',
        '.A...i.i...A.',
        '.#i#.....#i#.',
        '..X..#A#..X..',
        'i###.....###i',
        '..B..#B#..B..',
        '.#i#.....#i#.',
        '.C...Z.Z...C.',
        '.#.##...##.#.',
        '1.....i.....2']},
      {n:'Labirinto Boreal',sub:'Corredores estreitos: um bloco no lugar certo salva.',limit:150,map:[
        'g....#.#....b',
        '.#.#.....#.#.',
        '.#A#.#i#.#A#.',
        '.....iXi.....',
        '##.#.#i#.#.##',
        'B..i..c..i..B',
        '##.#.#.#.#.##',
        '.....iZi.....',
        '.#C#.#i#.#C#.',
        '.#.#.....#.#.',
        '1....#.#....2']},
      {n:'Coração do Inverno',sub:'Os quatro juntos. Plante gelo, quebre gelo e respire.',limit:180,map:[
        'c....pip....g',
        '.##.i...i.##.',
        '.#X..###..X#.',
        '...ii.A.ii...',
        '.#...#.#...#.',
        '.#.A.....A.#.',
        '.#...#.#...#.',
        '...ii.B.ii...',
        '.#Y..###..Y#.',
        '.##.i.Z.i.##.',
        '1..C..b..C..2']}
    ];

    function parse(d){
      const g=[],spawn=[null,null],enemies=[],waves=[[],[],[]];
      for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){
        const k=d.map[y]?.[x]??'#';let c=k==='#'?'#':k==='i'?'i':'.';
        if(k==='1'||k==='2')spawn[+k-1]={x,y};
        else if('pcbg'.includes(k))enemies.push({k,x,y});
        else if('ABC'.includes(k))waves['ABC'.indexOf(k)].push({x,y,ice:false});
        else if('XYZ'.includes(k)){waves['XYZ'.indexOf(k)].push({x,y,ice:true});c='.'}
        g[idx(x,y)]=c;
      }
      return{g,spawn,enemies,waves:waves.filter(w=>w.length)};
    }
    /* o que impede uma fase de ser justa; lista vazia = fase válida */
    function validate(d){
      const bad=[];
      if(!Array.isArray(d.map)||d.map.length!==GH||d.map.some(r=>r.length!==GW))return['tamanho'];
      const L=parse(d);
      if(!L.spawn[0]||!L.spawn[1])return['sem início'];
      const open=(x,y)=>inside(x,y)&&L.g[idx(x,y)]!=='#';
      /* gelo se quebra: alcançável é tudo o que não é rocha */
      const seen=new Set([idx(L.spawn[0].x,L.spawn[0].y)]),q=[L.spawn[0]];
      while(q.length){const c=q.shift();for(let d2=0;d2<4;d2++){const x=c.x+DX[d2],y=c.y+DY[d2];if(open(x,y)&&!seen.has(idx(x,y))){seen.add(idx(x,y));q.push({x,y})}}}
      const frozen=new Set(L.waves.flat().filter(f=>f.ice).map(f=>idx(f.x,f.y)));
      /* gelo que existe na largada: o do mapa e o das frutas congeladas da 1ª onda */
      const first=new Set((L.waves[0]||[]).filter(f=>f.ice).map(f=>idx(f.x,f.y)));
      const empty=(x,y)=>open(x,y)&&L.g[idx(x,y)]!=='i'&&!first.has(idx(x,y));
      L.waves.forEach((w,n)=>w.forEach(f=>{if(!seen.has(idx(f.x,f.y)))bad.push(`fruta inalcançável ${f.x},${f.y} onda ${n+1}`)}));
      if(!seen.has(idx(L.spawn[1].x,L.spawn[1].y)))bad.push('segundo início isolado');
      L.spawn.forEach((s,i)=>{
        if(!empty(s.x,s.y))bad.push('início bloqueado '+i);
        if(![0,1,2,3].some(d2=>empty(s.x+DX[d2],s.y+DY[d2])&&!frozen.has(idx(s.x+DX[d2],s.y+DY[d2]))))bad.push('jogador nasce preso '+i);
        L.enemies.forEach(e=>{if(Math.abs(e.x-s.x)+Math.abs(e.y-s.y)<5)bad.push(`inimigo colado no início ${i}: ${e.k} ${e.x},${e.y}`)});
      });
      L.enemies.forEach(e=>{
        if(!empty(e.x,e.y))bad.push('inimigo dentro de bloco');
        if(!seen.has(idx(e.x,e.y)))bad.push(`inimigo isolado ${e.x},${e.y}`);
        if(e.k!=='g'&&![0,1,2,3].some(d2=>empty(e.x+DX[d2],e.y+DY[d2])))bad.push(`inimigo nasce preso ${e.k} ${e.x},${e.y}`);
      });
      if(!L.waves.length||L.waves.flat().length<6)bad.push('poucas frutas');
      return bad;
    }

    /* Infinito: fase n (1, 2, 3…) de uma semente. Sempre devolve uma fase válida. */
    function generate(seed,n){
      for(let tryN=0;tryN<60;tryN++){
        const d=tryGen(mb32((seed^Math.imul(n,0x9E3779B1)^Math.imul(tryN+1,0x85EBCA77))>>>0),n,tryN);
        if(!validate(d).length)return d;
      }
      const base=LEVELS[(n-1)%LEVELS.length];
      return{...base,n:'Inverno sem fim '+n,fallback:true};
    }
    function tryGen(R,n,tryN){
      const g=Array.from({length:GH},()=>Array(GW).fill('.'));
      const int=m=>Math.floor(R()*m);
      /* rochas e gelo espelhados na horizontal */
      const walls=10+int(8),ice=14+Math.min(22,n*2)+int(8),half=Math.ceil(GW/2);
      const put=(ch,count)=>{for(let k=0,t=0;k<count&&t<400;t++){const x=int(half),y=int(GH);if(g[y][x]!=='.')continue;g[y][x]=ch;g[y][GW-1-x]=ch;k+=x===GW-1-x?1:2}};
      put('#',walls);put('i',ice);
      const sp=[[0,GH-1],[GW-1,GH-1]];
      sp.forEach(([x,y],i)=>{g[y][x]=String(i+1);const dx=x?-1:1;g[y][x+dx]='.';g[y-1][x]='.'});
      /* tudo o que não é rocha precisa ser um espaço só */
      for(let guard=0;guard<80;guard++){
        const seen=new Set([idx(0,GH-1)]),q=[[0,GH-1]];
        while(q.length){const[x,y]=q.shift();for(let d=0;d<4;d++){const a=x+DX[d],b=y+DY[d];if(inside(a,b)&&g[b][a]!=='#'&&!seen.has(idx(a,b))){seen.add(idx(a,b));q.push([a,b])}}}
        const lost=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(g[y][x]!=='#'&&!seen.has(idx(x,y)))lost.push([x,y]);
        if(!lost.length)break;
        const edge=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(g[y][x]==='#'&&[0,1,2,3].some(d=>seen.has(idx(x+DX[d],y+DY[d]))&&inside(x+DX[d],y+DY[d])))edge.push([x,y]);
        if(!edge.length)break;
        const[x,y]=edge[int(edge.length)];g[y][x]='.';
      }
      const cells=()=>{const o=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(g[y][x]==='.')o.push([x,y]);return o};
      const far=([x,y],m)=>sp.every(([a,b])=>Math.abs(a-x)+Math.abs(b-y)>=m);
      const pool=['p'];if(n>=2)pool.push('c');if(n>=3)pool.push('b');if(n>=4)pool.push('g');
      const count=Math.min(5,1+Math.floor((n+1)/2));
      for(let k=0;k<count;k++){
        const kind=k===0?'p':k===1&&n>=2?pool[pool.length-1]:pool[int(pool.length)];
        const free=cells().filter(c=>far(c,7)&&[0,1,2,3].some(d=>{const a=c[0]+DX[d],b=c[1]+DY[d];return inside(a,b)&&g[b][a]==='.'}));
        if(!free.length)break;
        const[x,y]=free[int(free.length)];g[y][x]=kind;
      }
      const waves=n>=4?3:2,per=Math.min(9,5+Math.floor(n/3));
      for(let w=0;w<waves;w++)for(let k=0;k<per;k++){
        const frozen=n>=2&&R()<Math.min(.4,.08*n);
        const opts=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const c=g[y][x];if((c==='.'||(frozen&&c==='i'))&&far([x,y],3))opts.push([x,y])}
        if(!opts.length)break;
        const[x,y]=opts[int(opts.length)];g[y][x]=(frozen?'XYZ':'ABC')[w];
      }
      return{n:'Inverno sem fim '+n,sub:'Fase gerada pela semente.',limit:Math.min(170,95+waves*18),map:g.map(r=>r.join('')),tryN};
    }

    function mkP(s){return{x:s.x,y:s.y,tx:s.x,ty:s.y,pr:0,mv:false,dir:0,turn:0,stack:[],held:[0,0,0,0],buf:-1,bufT:0,bq:0,bh:false,cd:0,alive:true,resp:0,inv:INV,sx:s.x,sy:s.y,got:0,tp:0,br:0,mk:0,cg:0}}
    /* o: {gd:0..3, players:1|2, seed, lives} */
    function create(d,o={}){
      const L=parse(d),gd=o.gd??1,np=o.players===2?2:1;
      const S={d,L,g:L.g.slice(),gd,t:0,limit:Math.round(d.limit*TIMEK[gd]),
        lives:o.lives??LIVES[gd]+(np>1?1:0),p:[],e:[],fr:[],wave:0,waves:L.waves.length,ops:[],over:'',why:'',rng:mb32((o.seed>>>0)||1),ev:[],died:0,eid:0};
      for(let i=0;i<np;i++){S.p.push(mkP(L.spawn[i]))}
      L.enemies.forEach(e=>S.e.push({id:++S.eid,k:e.k,x:e.x,y:e.y,tx:e.x,ty:e.y,pr:0,mv:false,dir:e.x<GW/2?1:3,hx:e.x,hy:e.y,brk:0,wait:.9,caged:false}));
      spawnWave(S);
      return S;
    }
    function spawnWave(S){
      const w=S.L.waves[S.wave];if(!w)return;
      S.fr=w.map((f,i)=>({x:f.x,y:f.y,k:(S.wave*2+i%2)%FRUIT.length,got:false}));
      w.forEach(f=>{if(f.ice&&!occupied(S,f.x,f.y))S.g[idx(f.x,f.y)]='i'});
      S.ev.push({k:'wave',n:S.wave});
    }
    const cell=(S,x,y)=>inside(x,y)?S.g[idx(x,y)]:'#';
    const walk=(S,x,y)=>cell(S,x,y)==='.';
    const enemyAt=(S,x,y,skip)=>S.e.some(e=>e!==skip&&((e.x===x&&e.y===y)||(e.mv&&e.tx===x&&e.ty===y)));
    const playerAt=(S,x,y)=>S.p.some(p=>p.alive&&((p.x===x&&p.y===y)||(p.mv&&p.tx===x&&p.ty===y)));
    const occupied=(S,x,y)=>enemyAt(S,x,y)||playerAt(S,x,y);
    const pos=o=>o.mv?[o.x+(o.tx-o.x)*o.pr,o.y+(o.ty-o.y)*o.pr]:[o.x,o.y];

    /* sopro: com gelo à frente quebra a fileira; com espaço livre, ergue uma fileira */
    function blow(S,i){
      const p=S.p[i],x=p.x+DX[p.dir],y=p.y+DY[p.dir],c=cell(S,x,y);
      if(c==='#'){S.ev.push({k:'bump',i});return false}
      const mode=c==='i'?'break':'make';
      if(mode==='make'&&occupied(S,x,y)){S.ev.push({k:'bump',i});return false}
      const op={mode,x,y,dir:p.dir,t:0,by:i,n:0};
      S.ev.push({k:'blow',i,mode});
      if(!stepOp(S,op,0))S.ops.push(op);
      return true;
    }
    /* devolve true quando a cascata acabou */
    function stepOp(S,op,h){
      op.t-=h;
      while(op.t<=1e-9){
        const c=cell(S,op.x,op.y);
        const go=op.mode==='break'?c==='i':c==='.'&&!occupied(S,op.x,op.y);
        if(!go){
          const who=S.p[op.by];if(who){const k=op.mode==='break'?'br':'mk';who[k]=Math.max(who[k],op.n)}
          S.ev.push({k:op.mode+'End',i:op.by,n:op.n});cages(S,op);return true}
        S.g[idx(op.x,op.y)]=op.mode==='break'?'.':'i';
        S.ev.push({k:op.mode==='break'?'crack':'ice',x:op.x,y:op.y,i:op.by});
        op.n++;op.x+=DX[op.dir];op.y+=DY[op.dir];op.t+=CASCADE;
      }
      return false;
    }
    /* Vagante ou Caçador sem nenhuma saída depois de um sopro */
    function cages(S,op){
      if(op.mode!=='make')return;
      for(const e of S.e){
        if(e.k!=='p'&&e.k!=='c')continue;
        const shut=!e.mv&&[0,1,2,3].every(d=>!walk(S,e.x+DX[d],e.y+DY[d]));
        if(shut&&!e.caged){e.caged=true;if(S.p[op.by])S.p[op.by].cg++;S.ev.push({k:'cage',i:op.by,id:e.id})}else if(!shut)e.caged=false;
      }
    }

    function startMove(p,d){p.dir=d;p.tx=p.x+DX[d];p.ty=p.y+DY[d];p.mv=true}
    function readInput(p,inp){
      const now=[inp.u?1:0,inp.r?1:0,inp.d?1:0,inp.l?1:0];
      for(let d=0;d<4;d++){
        if(now[d]&&!p.held[d]){p.stack=p.stack.filter(q=>q!==d);p.stack.push(d);p.buf=d;p.bufT=BUFT}
        else if(!now[d]&&p.held[d])p.stack=p.stack.filter(q=>q!==d);
        p.held[d]=now[d];
      }
      if(inp.b&&!p.bh)p.bq=BLOWBUF;
      p.bh=!!inp.b;
    }
    /* movimento de um jogador (também usado pela predição do convidado).
       act=false: só anda (o sopro quem resolve é o anfitrião) */
    function movePlayer(S,i,inp,h,act=true){
      const p=S.p[i];
      readInput(p,inp);
      if(p.cd>0)p.cd-=h;
      let arrived=false,rest=0;
      if(p.mv){
        p.pr+=h/SPEED;
        if(p.pr>=1){rest=p.pr-1;p.x=p.tx;p.y=p.ty;p.mv=false;p.pr=0;arrived=true}
      }
      if(!p.mv){
        if(p.bq>0&&p.cd<=0){
          /* a direção apertada junto com o sopro vale: primeiro vira, depois sopra */
          if(p.stack.length&&!arrived){const d=p.stack[p.stack.length-1];p.dir=d}
          p.bq=0;p.cd=BLOWCD;if(act)blow(S,i);else S.ev.push({k:'wantblow',i,dir:p.dir});
        }else if(p.cd<=0){
          const want=[];
          if(arrived&&p.bufT>0&&p.buf>=0)want.push(p.buf);
          for(let k=p.stack.length-1;k>=0;k--)want.push(p.stack[k]);
          if(want.length){
            const go=want.find(d=>walk(S,p.x+DX[d],p.y+DY[d]));
            if(arrived){
              if(go!==undefined){startMove(p,go);p.pr=Math.min(.9,rest);if(go===p.buf)p.bufT=0}
              else p.dir=want[0];
            }else{
              const d=want[0];
              if(p.dir!==d){p.dir=d;p.turn=TURN}
              else if(p.turn>0)p.turn-=h;
              else if(walk(S,p.x+DX[d],p.y+DY[d]))startMove(p,d);
              else if(go!==undefined)startMove(p,go);
            }
          }else p.turn=0;
        }
      }
      if(p.bq>0)p.bq-=h;
      if(p.bufT>0)p.bufT-=h;
    }

    /* busca em largura/custo do inimigo até o jogador mais próximo; devolve a direção do 1º passo */
    function path(S,e,iceCost){
      const targets=new Set(S.p.filter(p=>p.alive&&p.inv<=0).map(p=>idx(p.pr>.5?p.tx:p.x,p.pr>.5?p.ty:p.y)));
      if(!targets.size)return-1;
      const best=new Array(N).fill(1e9),first=new Array(N).fill(-1),open=[idx(e.x,e.y)];best[open[0]]=0;
      while(open.length){
        let m=0;for(let k=1;k<open.length;k++)if(best[open[k]]<best[open[m]])m=k;
        const c=open.splice(m,1)[0];if(targets.has(c))return first[c];
        const x=c%GW,y=(c/GW)|0;
        for(let d=0;d<4;d++){
          const a=x+DX[d],b=y+DY[d],k=cell(S,a,b);
          if(k==='#'||(k==='i'&&!iceCost))continue;
          const n=idx(a,b),v=best[c]+(k==='i'?iceCost:1);
          if(v<best[n]){if(best[n]===1e9)open.push(n);best[n]=v;first[n]=c===idx(e.x,e.y)?d:first[c]}
        }
      }
      return-1;
    }
    function wanderDir(S,e,pass){
      const ok=[0,1,2,3].filter(d=>pass(e.x+DX[d],e.y+DY[d]));
      if(!ok.length)return-1;
      const back=(e.dir+2)%4,side=ok.filter(d=>d!==back&&d!==e.dir);
      if(ok.includes(e.dir)&&(!side.length||S.rng()>.2))return e.dir;
      if(side.length)return side[Math.floor(S.rng()*side.length)];
      return ok.includes(e.dir)?e.dir:back;
    }
    function thinkEnemy(S,e){
      const free=(x,y)=>walk(S,x,y)&&!enemyAt(S,x,y,e);
      const ghostFree=(x,y)=>cell(S,x,y)!=='#'&&!enemyAt(S,x,y,e);
      let d=-1;
      if(e.k==='p')d=wanderDir(S,e,free);
      else if(e.k==='c'){
        if(S.rng()>.16)d=path(S,e,0);
        if(d<0||!free(e.x+DX[d],e.y+DY[d]))d=wanderDir(S,e,free);
      }else if(e.k==='b'){
        if(S.rng()>.1)d=path(S,e,3.5);
        if(d<0)d=wanderDir(S,e,free);
        if(d>=0&&cell(S,e.x+DX[d],e.y+DY[d])==='i'){e.dir=d;e.brk=1e-6;return}
        if(d>=0&&!free(e.x+DX[d],e.y+DY[d]))d=wanderDir(S,e,free);
      }else{
        const targets=S.p.filter(p=>p.alive&&p.inv<=0),back=(e.dir+2)%4;
        const ok=[0,1,2,3].filter(k=>ghostFree(e.x+DX[k],e.y+DY[k]));
        if(ok.length){
          if(targets.length&&S.rng()<.62){
            const dist=k=>Math.min(...targets.map(p=>Math.abs(p.x-e.x-DX[k])+Math.abs(p.y-e.y-DY[k])))+(k===back?1.5:0);
            d=ok.reduce((a,k)=>dist(k)<dist(a)?k:a,ok[0]);
          }else{const f=ok.filter(k=>k!==back);d=(f.length?f:ok)[Math.floor(S.rng()*(f.length||ok.length))]}
        }
      }
      if(d<0){e.wait=.25;return}
      e.dir=d;e.tx=e.x+DX[d];e.ty=e.y+DY[d];e.mv=true;e.pr=0;
    }
    function moveEnemy(S,e,h){
      if(e.wait>0){e.wait-=h;return}
      if(e.brk>0){
        const x=e.x+DX[e.dir],y=e.y+DY[e.dir];
        if(cell(S,x,y)!=='i'){e.brk=0;return}
        e.brk+=h;
        if(e.brk>=BRKT*ESLOW[S.gd]){S.g[idx(x,y)]='.';e.brk=0;e.wait=.15;S.ev.push({k:'crack',x,y,i:-1})}
        return;
      }
      if(e.mv){
        const slow=e.k==='g'&&(cell(S,e.tx,e.ty)==='i'||cell(S,e.x,e.y)==='i')?1.35:1;
        e.pr+=h/(ESPD[e.k]*ESLOW[S.gd]*slow);
        if(e.pr>=1){e.x=e.tx;e.y=e.ty;e.mv=false;e.pr=0}
      }
      if(!e.mv&&e.wait<=0&&!e.brk)thinkEnemy(S,e);
    }
    function die(S,i){
      const p=S.p[i];p.alive=false;p.mv=false;p.pr=0;p.resp=RESP;S.lives--;S.died++;S.ev.push({k:'die',i});
      if(S.lives<=0){S.lives=0;S.over='lose';S.why='vidas'}
    }
    function respawn(S,i){
      const p=S.p[i];
      Object.assign(p,{x:p.sx,y:p.sy,tx:p.sx,ty:p.sy,pr:0,mv:false,alive:true,inv:INV,stack:[],held:[0,0,0,0],bq:0,cd:0,dir:0});
      p.tp++;
      S.g[idx(p.sx,p.sy)]='.';
      const near=(x,y)=>Math.abs(x-p.sx)+Math.abs(y-p.sy)<5;
      for(const e of S.e)if(near(e.x,e.y)||near(e.tx,e.ty)){Object.assign(e,{x:e.hx,y:e.hy,tx:e.hx,ty:e.hy,mv:false,pr:0,brk:0,wait:1});S.g[idx(e.hx,e.hy)]='.'}
      S.ev.push({k:'respawn',i});
    }
    function collect(S,i){
      const p=S.p[i],x=p.mv&&p.pr>.5?p.tx:p.x,y=p.mv&&p.pr>.5?p.ty:p.y;
      const f=S.fr.find(q=>!q.got&&q.x===x&&q.y===y);
      if(!f||cell(S,x,y)!=='.')return;
      f.got=true;p.got++;S.ev.push({k:'fruit',i,x,y,f:f.k});
      if(S.fr.every(q=>q.got)){
        S.wave++;
        if(S.wave>=S.waves){S.over='win';S.ev.push({k:'win'})}else spawnWave(S);
      }
    }
    function hits(S,i){
      const p=S.p[i];if(!p.alive||p.inv>0)return;
      const[px,py]=pos(p);
      for(const e of S.e){const[x,y]=pos(e);if(Math.abs(x-px)+Math.abs(y-py)<.62){die(S,i);return}}
    }
    /* um passo fixo. inp = [{u,r,d,l,b}, …]; remote = índice do jogador movido por outro aparelho (ou -1) */
    function step(S,inp,remote=-1){
      if(S.over)return S;
      S.t+=DT;
      for(let i=0;i<S.p.length;i++){
        const p=S.p[i];
        if(!p.alive){p.resp-=DT;if(p.resp<=0&&S.lives>0)respawn(S,i);continue}
        if(p.inv>0)p.inv-=DT;
        if(i!==remote)movePlayer(S,i,inp[i]||{},DT);
        collect(S,i);
        if(S.over)return S;
      }
      for(let k=S.ops.length-1;k>=0;k--)if(stepOp(S,S.ops[k],DT))S.ops.splice(k,1);
      for(const e of S.e)moveEnemy(S,e,DT);
      for(let i=0;i<S.p.length;i++){hits(S,i);if(S.over)return S}
      if(S.t>=S.limit){S.over='lose';S.why='tempo';S.ev.push({k:'timeout'})}
      return S;
    }
    return{GW,GH,N,DX,DY,SPEED,LIVES,LEVELS,ENAME,ESPD,FRUIT,idx,inside,cell,walk,parse,validate,generate,create,step,movePlayer,blow,pos,occupied,enemyAt,playerAt,die};
  })();

  /* ===================================================================
     peças comuns dos dois jogos
     =================================================================== */
  const NOW=()=>mgNow();
  const num=v=>Number(v)||0;
  const GI=gd=>GD12[gd]??1;
  const progress=(group,fn)=>progPut38(o=>{o[group]=o[group]||{};fn(o[group])});
  const pg=group=>prog38()[group]||{};
  const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
  const WRAP_TYPES={ed2s:'elemental_duo',ib2s:'ice_breaker'};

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
      idle:()=>(performance.now()-last)
    };
  }
  /* o anfitrião segue a partida mesmo com a aba em segundo plano (sem rAF) */
  function keepAlive(inst,clock,tick){
    const iv=setInterval(()=>{
      if(MG.g!==inst){clearInterval(iv);return}
      if(!MG.over&&!MG.holdAt&&clock.idle()>600)try{clock.run(1.2);tick()}catch(e){console.warn('[T12] jogo (2º plano)',e)}
    },250);
    return{stop(){clearInterval(iv)}};
  }
  /* teclas seguradas; um toque mais curto que um passo ainda vale por um passo; some tudo
     quando a janela perde o foco */
  function holder(inst){
    const set=new Set(),tap=new Set();
    const off=()=>{set.clear();tap.clear()};
    const gone=()=>{if(MG.g!==inst.self){window.removeEventListener('blur',gone);document.removeEventListener('visibilitychange',gone);return}off()};
    window.addEventListener('blur',gone);document.addEventListener('visibilitychange',gone);
    return{set,off,
      down(c){if(!set.has(c))tap.add(c);set.add(c)},up(c){set.delete(c)},
      any:(...k)=>k.some(c=>set.has(c)||tap.has(c))?1:0,
      /* chamado depois de cada passo que leu os comandos */
      used(){tap.clear()},
      stop(){window.removeEventListener('blur',gone);document.removeEventListener('visibilitychange',gone);off()}};
  }
  /* classe do lote no palco; no celular o aviso de "girar a quadra" sai (os mapas cabem em pé) */
  function dress(cls){
    const game=document.querySelector('#mgMain .mg-game');if(!game)return null;
    game.classList.add('l9',cls);game.querySelector('.mg-rot')?.remove();
    return game;
  }
  const shadowText=(G,x,s,X,Y,o)=>G.hud.text(x,s,X,Y,{al:'center',...o});

  /* ===================================================================
     🔥 CHAMA & ABISMO — arte
     =================================================================== */
  const CHN=['Chama','Abismo'],CHC=['#ff9a2e','#9d7bff'],CHICO=['chama','gota'];
  const EDTH=[
    {a:'#2a1a2e',b:'#4a2a30',stone:'#6e4c3a',lit:'#a9785200',edge:'#e0b070',acc:'#ffd36b'},
    {a:'#0f2420',b:'#1d3a2c',stone:'#3f5a45',edge:'#9fd39a',acc:'#7dffa8'},
    {a:'#251433',b:'#43224f',stone:'#5a3f6b',edge:'#e3a9ee',acc:'#ff9be0'},
    {a:'#102433',b:'#1d4052',stone:'#3c5a6e',edge:'#a8dcee',acc:'#7fe3ff'},
    {a:'#171436',b:'#2b2560',stone:'#474079',edge:'#c3b8ff',acc:'#b9a6ff'},
    {a:'#0b0a12',b:'#231a2c',stone:'#4a4152',edge:'#d8c49a',acc:'#ffd36b'}];
  /* cada ligação tem cor E desenho próprios (não depende só da cor) */
  const CHAN={a:['#ffd36b',0],b:['#7dffa8',3],c:['#7fe3ff',4],d:['#ff9be0',5],e:['#ff9b3d',6],f:['#e8e0ff',8]};
  function glyph(x,key,cx,cy,r){
    const[col,n]=CHAN[key]||CHAN.a;x.beginPath();
    if(!n)x.arc(cx,cy,r*.9,0,Math.PI*2);
    else if(n>=8)for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.48:r*1.15;i?x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q):x.moveTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}
    else for(let i=0;i<n;i++){const a=-Math.PI/2+i*Math.PI*2/n+(n===4?Math.PI/4:0),q=r*(n===3?1.15:1.05);i?x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q):x.moveTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}
    x.closePath();x.fillStyle=col;x.fill();x.strokeStyle='rgba(8,4,14,.85)';x.lineWidth=1.5;x.stroke();
  }
  function edArt(li){
    const G=window.GFX60,L=ED.parse(li),th=EDTH[li],T=ED.T,W=ED.W,H=ED.H;
    const bg=()=>G.bake('l9:ed:bg:'+li,W,H,(g,w,h,r)=>{
      const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,th.a);gr.addColorStop(1,th.b);g.fillStyle=gr;g.fillRect(0,0,w,h);
      /* colunas e nichos ao fundo, bem discretos */
      for(let i=0;i<7;i++){const X=40+i*112+r()*20;g.fillStyle='rgba(255,255,255,.035)';g.fillRect(X,0,26,h);g.fillStyle='rgba(0,0,0,.16)';g.fillRect(X+26,0,8,h)}
      for(let i=0;i<34;i++){const X=r()*w,Y=r()*h;g.globalAlpha=.09+r()*.09;G.icon(g,G.sigils[(r()*5)|0],X,Y,14+r()*18,th.edge)}g.globalAlpha=1;
      for(let ry=0;ry<ED.ROWS;ry++)for(let c=0;c<ED.COLS;c++){
        const k=L.g[ry][c],X=c*T,Y=ry*T;
        if(k==='#'||k==='F'||k==='W'||k==='T'){
          g.fillStyle=G.shade(th.stone,-.12+((c*7+ry*13)%5)*.035);g.fillRect(X,Y,T,T);
          g.strokeStyle='rgba(0,0,0,.32)';g.lineWidth=1;g.strokeRect(X+.5,Y+.5,T-1,T-1);
          for(let n=0;n<5;n++){g.fillStyle=r()<.5?'rgba(0,0,0,.16)':'rgba(255,255,255,.08)';g.fillRect(X+r()*T,Y+r()*T,2+r()*4,1+r()*2)}
          const open=(a,b)=>{const q=ED.tile(L,a,b);return q==='.'||q==='/'||q==='\\'};
          if(open(c,ry-1)){g.fillStyle=th.edge;g.fillRect(X,Y,T,4);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(X,Y+4,T,2)}
          if(open(c,ry+1)){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(X,Y+T-4,T,4)}
          if(open(c-1,ry)){g.fillStyle='rgba(255,255,255,.14)';g.fillRect(X,Y,2,T)}
          if(open(c+1,ry)){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(X+T-2,Y,2,T)}
        }else if(k==='/'||k==='\\'){
          const up=k==='/';g.beginPath();g.moveTo(X,Y+T);g.lineTo(X+T,Y+T);g.lineTo(up?X+T:X,Y);g.closePath();g.fillStyle=th.stone;g.fill();
          g.beginPath();g.moveTo(X,up?Y+T:Y);g.lineTo(X+T,up?Y:Y+T);g.strokeStyle=th.edge;g.lineWidth=4;g.stroke();
        }
      }
    },{s:1.6});
    /* personagens: 4 quadros de chama/gota por boneco */
    const hero=i=>G.sheet('l9:ed:hero'+i,4,36,44,(g,f)=>{
      const cx=18,w=f%2?1.5:-1.5;
      if(i===0){
        const flame=(s,col,dy)=>{g.beginPath();g.moveTo(cx+w*s,2+dy+(f%3));g.bezierCurveTo(cx+4,10+dy,cx+16*s,14+dy,cx+14*s,28);g.bezierCurveTo(cx+14*s,42,cx-14*s,42,cx-14*s,28);g.bezierCurveTo(cx-16*s,18+dy,cx-8*s,18+dy,cx-9*s,8+dy+((f+1)%3));g.bezierCurveTo(cx-3,14+dy,cx-2,10+dy,cx+w*s,2+dy+(f%3));g.fillStyle=col;g.fill()};
        flame(1,'#c93a12',0);flame(.84,'#ff8a1e',3);flame(.56,'#ffd04a',10);
        g.strokeStyle='#4a1204';g.lineWidth=1.4;g.beginPath();g.moveTo(cx+w,2+(f%3));g.bezierCurveTo(cx+4,10,cx+16,14,cx+14,28);g.bezierCurveTo(cx+14,42,cx-14,42,cx-14,28);g.bezierCurveTo(cx-16,18,cx-8,18,cx-9,8+((f+1)%3));g.bezierCurveTo(cx-3,14,cx-2,10,cx+w,2+(f%3));g.stroke();
      }else{
        const body=()=>{g.beginPath();g.moveTo(cx-w,3+((f+1)%3));g.bezierCurveTo(cx+5,11,cx+15,19,cx+14,29);g.bezierCurveTo(cx+13,42,cx-13,42,cx-14,29);g.bezierCurveTo(cx-15,19,cx-5,11,cx-w,3+((f+1)%3));g.closePath()};
        body();const q=g.createRadialGradient(cx-4,22,2,cx,28,18);q.addColorStop(0,'#c9b4ff');q.addColorStop(.5,'#6a45c9');q.addColorStop(1,'#1d0f45');g.fillStyle=q;g.fill();
        g.strokeStyle='#e3d6ff';g.lineWidth=1.4;g.stroke();
        g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1.2;g.beginPath();g.arc(cx,31,7,f*1.57,f*1.57+3.6);g.stroke();
      }
      [-5,6].forEach(dx=>{g.fillStyle='#fff';g.beginPath();g.ellipse(cx+dx,25,3.6,4.4,0,0,7);g.fill();g.fillStyle='#120818';g.beginPath();g.arc(cx+dx+1,26,2,0,7);g.fill()});
      g.strokeStyle='#120818';g.lineWidth=1.3;g.beginPath();g.arc(cx+1,31,3,.3,2.8);g.stroke();
    },{s:2.5});
    return{L,th,bg:bg(),hero:[hero(0),hero(1)],
      gem:[G.prop.gem('#ff9a2e',20,4),G.prop.gem('#9d7bff',20,6)],amb:G.ambient(li===0||li===5?'brasas':li===1?'folhas':'motes',{W,H,n:18,col:th.acc,seed:li+3})};
  }
  const POOLC={F:['#c4320c','#ff8a1e','#ffd36b','chama'],W:['#0d4f9c','#2fa0ff','#bfeaff','gota'],T:['#17300c','#4fae2a','#c8ff8a','caveira']};

  /* ===================================================================
     🔥 CHAMA & ABISMO — partida
     =================================================================== */
  const ED_LIMIT=[600,480,360,270],ED_LIVES=[0,0,8,4],ED_SILENT=15000;
  const edUnlocked=()=>{const d=pg('ed').done||{};let n=0;while(n<5&&d[n])n++;return n};
  const KEYS_L=['KeyA','ArrowLeft','PadL'],KEYS_R=['KeyD','ArrowRight','PadR'],KEYS_J=['KeyW','ArrowUp','Space','PadJ'];

  function elemental(C){
    const G=window.GFX60,o=C.room.opt||{},li=clamp(Math.floor(num(o.lv)),0,ED.LEVELS.length-1),multi=!!C.net,host=!!C.host,gid=C.t0;
    const lv=ED.LEVELS[li],gd=GI(C.gd),LIMIT=ED_LIMIT[gd],LIVES=ED_LIVES[gd];
    const hostChar=String(o.h)==='1'?1:0,myChar=multi?(host?hostChar:1-hostChar):0;
    const partner=multi?C.players.find(p=>p.u!==C.me):null;
    const S={sim:ED.create(li),ph:'play',time:0,deaths:0,run:0,wait:0,tp:0,alone:false,quiet:false,maos:true};
    const L={V:null,seq:0,sent:0,sentAt:0,n:0,lastN:0,lastIn:0,acc:0,budget:{x:60,up:60,down:90},reject:0,rs:-1,
      ctl:!multi&&o.c==='duo'?'duo':'alt',active:multi?myChar:0,confirm:0,msg:'',msgAt:0,other:null,out:null,steps:0,
      zoom:(()=>{try{return localStorage.getItem('tulpa_ed_zoom')==='1'}catch(e){return false}})(),cam:{x:0,y:0,on:false}};
    const art=edArt(li),game=dress('l9-ed'),AR=T3.chamaArte?.cria(li)||null;
    let quadro=0,ult=performance.now()/1000;
    G.skin({acc:art.th.acc});
    let inst=null,alive=null,bar=null;
    const keys=holder({get self(){return inst}});
    /* os dois aparelhos jogando. No convidado, 'alone' só quer dizer que o anfitrião está com os dois */
    const together=()=>multi&&(!S.alone||!host);
    const say=(m)=>{L.msg=m;L.msgAt=performance.now()};
    const partnerName=()=>partner?partner.n:'seu par';

    /* ---------- comandos ---------- */
    function inputs(){
      const out=[{l:0,r:0,j:0},{l:0,r:0,j:0}];
      if(L.ctl==='duo'&&!together()){
        out[0]={l:keys.any('KeyA'),r:keys.any('KeyD'),j:keys.any('KeyW')};
        out[1]={l:keys.any('ArrowLeft'),r:keys.any('ArrowRight'),j:keys.any('ArrowUp')};
        const a=out[L.active];a.l|=keys.any('PadL');a.r|=keys.any('PadR');a.j|=keys.any('PadJ','Space');
      }else out[L.active]={l:keys.any(...KEYS_L),r:keys.any(...KEYS_R),j:keys.any(...KEYS_J)};
      return out;
    }
    function swap(){
      if(together()||S.ph==='over'||MG.over)return false;
      L.active=1-L.active;
      /* trocar com o pulo apertado não faz o outro pular sozinho */
      const j=inputs()[L.active].j;S.sim.p[L.active].jh=!!j;
      const p=S.sim.p[L.active];G.emit('brilho',...at(p.x+10,p.y+12),{col:CHC[L.active],amount:.6});GFX60.som('jg_poder','click');paintBar();return true;
    }
    function setCtl(v){if(multi)return;L.ctl=v==='duo'?'duo':'alt';keys.off();say(L.ctl==='duo'?'WASD move a Chama · setas movem o Abismo':'Um de cada vez · Tab troca');paintBar();GFX60.som('ui_confirma','confirm')}
    function askRestart(){
      if(S.ph!=='play'||NOW()<C.t0)return;
      const t=performance.now();
      if(t-L.confirm>2000){L.confirm=t;say('Aperte reiniciar de novo para voltar ao começo do templo');GFX60.som('ui_perigo','click');return}
      L.confirm=0;
      if(host||!multi)restart(true);else{L.rs=S.run;sendIn(true)}
    }

    /* ---------- câmera: o mapa inteiro ou de perto, seguindo o boneco ---------- */
    function setZoom(v){L.zoom=!!v;L.cam.on=false;try{localStorage.setItem('tulpa_ed_zoom',L.zoom?'1':'0')}catch(e){}say(L.zoom?'Vista aproximada':'Mapa inteiro');GFX60.som('ui_toque','click');paintBar();frame()}
    function frame(){
      const st=document.getElementById('mgStage');let W=ED.W,H=ED.H;
      if(L.zoom&&st){const r=st.getBoundingClientRect();if(r.width>10&&r.height>10)[W,H]=r.width/r.height<1.1?[448,ED.H]:[576,384]}
      if(MG.W!==W||MG.H!==H){MG.W=W;MG.H=H;L.cam.on=false;mgFit()}
      const p=S.sim.p[together()?myChar:L.active],tx=clamp(p.x+ED.PW/2-W/2,0,ED.W-W),ty=clamp(p.y+ED.PH/2-H/2,0,ED.H-H),k=L.cam.on?.12:1;
      L.cam.x+=(tx-L.cam.x)*k;L.cam.y+=(ty-L.cam.y)*k;L.cam.on=true;
      AR?.observa(S.sim,S.ph,p);
    }
    /* as partículas são desenhadas pelo motor em coordenadas da tela */
    const at=(x,y)=>[x-L.cam.x,y-L.cam.y];

    /* ---------- regras (anfitrião ou solo) ---------- */
    function restart(manual){
      S.run++;S.tp++;S.sim=ED.create(li);S.ph='play';S.wait=0;L.budget={x:60,up:60,down:90};if(manual)say('Templo reiniciado');
      keys.off();L.acc=performance.now();pub(true);
    }
    function finish(win,why){
      if(S.ph==='over')return;S.ph='over';
      const gems=S.sim.gem.filter(Boolean).length,total=S.sim.gem.length,time=S.time;
      const score=win?Math.max(100,Math.round(1000+li*150+gems*100+Math.max(0,lv.par*2-time)*5-S.deaths*40)):gems*100;
      L.out={win,gems,total,time:Math.round(time*10)/10,deaths:S.deaths,li,multi:together(),duo:S.maos&&!multi};
      const rows=(together()?C.players:C.players.filter(p=>p.u===C.me)).map(p=>({u:p.u,n:p.n,c:p.c,s:score,w:win}));
      pub(true);
      C.finish({title:win?`${lv.n} concluído!`:why==='tempo'?'O tempo do templo acabou':'Acabaram as tentativas',rows,unit:'pts',l9:L.out,
        html:`<ul class="r38-l"><li>💎 Gemas: <b>${gems}/${total}</b></li><li>⏱ Tempo: <b>${mmss(time)}</b> · ideal ${mmss(lv.par)}</li><li>💀 Quedas: <b>${S.deaths}</b></li></ul>${win&&li===ED.LEVELS.length-1?'<p class="r38-hi">Os seis templos ficaram para trás.</p>':''}`});
      if(win){fx5('mgWin');G.emit('confete',MG.W/2,MG.H*.4,{amount:1.2})}
    }
    function events(sim){
      for(const e of sim.ev){
        const p=e.i!==undefined?sim.p[e.i]:null;
        if(e.k==='jump'){if(!together()||e.i===myChar){AR||GFX60.som('jg_pulo','mgJump');if(p)G.emit('poeira',...at(p.x+10,p.y+28),{col:art.th.edge,amount:.5})}}
        else if(e.k==='gem'){const m=sim.L.gems[e.g];AR||GFX60.som('jg_pega','mgCoin');G.emit('coleta',...at(m.c*32+16,m.r*32+16),{col:CHC[m.o]})}
        else if(e.k==='lever'||e.k==='latch')AR||GFX60.som('interruptor','confirm');
        else if(e.k==='gate')AR||GFX60.som('jg_porta','click');
        else if(e.k==='die'){AR||GFX60.som('jg_morte','mgLose');if(p){G.impact(...at(p.x+10,p.y+14),{col:CHC[e.i],force:1.2});G.emit('fumaca',...at(p.x+10,p.y+14),{col:'#c9c0d8',amount:1.4})}}
      }
      sim.ev.length=0;
    }
    function hostTick(){
      if(S.ph==='over'||MG.over||NOW()<C.t0)return;
      L.steps++;
      if(window.__edFeed)window.__edFeed(L.steps,inst);
      if(S.ph==='play'){
        S.time+=DT;
        /* "Duas mãos" vale para a conquista só se ficou ligado a partida inteira */
        if(L.ctl!=='duo')S.maos=false;
        ED.step(S.sim,inputs(),together()?1-myChar:-1);keys.used();
        events(S.sim);
        if(S.sim.dead){
          S.deaths++;S.ph='dead';S.wait=1.5;
          if(!multi)progress('ed',q=>q.deaths=num(q.deaths)+1);
          pub(true);
        }else if(S.sim.win){S.ph='win';S.wait=1.1;AR||GFX60.som('jg_fase','activate');pub(true)}
        else if(S.time>=LIMIT)finish(false,'tempo');
      }else if(S.ph==='dead'){
        S.time+=DT;S.wait-=DT;
        if(S.wait<=0){if(LIVES&&S.deaths>=LIVES)finish(false,'vidas');else restart(false)}
      }else if(S.ph==='win'){S.wait-=DT;if(S.wait<=0)finish(true)}
    }

    /* ---------- rede ---------- */
    function snap(){
      const q=S.sim;
      return{gid,n:++L.sent,t0:C.t0,seed:C.seed,ph:S.ph,run:S.run,tp:S.tp,li,hc:hostChar,tm:Math.round(S.time*10),de:S.deaths,al:S.alone?1:0,
        p:q.p.map(p=>[Math.round(p.x*10)/10,Math.round(p.y*10)/10,Math.round(p.vx),Math.round(p.vy),p.face,p.g?1:0,p.door?1:0]),
        gm:q.gem.map(v=>v?1:0).join(''),lev:q.lev.map(v=>v?1:0).join(''),gt:q.gate.map(v=>Math.round(v*100)),
        pl:q.plat.map(p=>[Math.round(p.x*10)/10,Math.round(p.y*10)/10,p.dir,Math.round(p.w*100)]),ch:Object.keys(q.ch).join(''),pr:q.press.map(v=>v?1:0).join(''),
        dead:q.dead?{who:q.dead.who,k:q.dead.k}:null};
    }
    function pub(now){
      if(!multi||!host)return;
      const t=performance.now();if(!now&&t-L.sentAt<50)return;
      L.sentAt=t;C.send('ed2s',{s:snap(),t0:C.t0,seed:C.seed,ph:S.ph});
    }
    function applySnap(v){
      const q=S.sim,me=myChar,first=!L.V;
      L.V=v;
      /* o anfitrião assumiu os dois (ficamos sem responder): a tela só acompanha até a volta */
      if(!!v.al!==S.alone){S.alone=!!v.al;if(S.alone)say('Sem resposta do seu aparelho: o anfitrião assumiu os dois por enquanto')}
      if(first||v.run!==S.run){
        S.sim=ED.create(li);S.run=v.run;S.tp=-1;L.other=null;L.rs=-1;keys.off();
      }
      const sim=S.sim,mine=sim.p[me],h=v.p[me];
      if(v.tp!==S.tp){S.tp=v.tp;Object.assign(mine,{x:h[0],y:h[1],vx:0,vy:0,g:!!h[5],pf:-1})}
      const oth=v.p[1-me],o2=sim.p[1-me];
      L.other={x:oth[0],y:oth[1]};
      if(first||Math.hypot(o2.x-oth[0],o2.y-oth[1])>90){o2.x=oth[0];o2.y=oth[1]}
      Object.assign(o2,{vx:oth[2],vy:oth[3],face:oth[4],g:!!oth[5],door:!!oth[6]});
      mine.door=!!h[6];
      L.self=S.alone?{x:h[0],y:h[1]}:null;if(S.alone)Object.assign(mine,{vx:h[2],vy:h[3],face:h[4],g:!!h[5]});
      sim.gem.forEach((was,i)=>{const on=v.gm[i]==='1';if(on&&!was&&!first){const m=sim.L.gems[i];sim.ev.push({k:'gem',i:m.o,g:i})}sim.gem[i]=on});
      sim.lev.forEach((was,i)=>{const on=v.lev[i]==='1';if(on&&!was&&!first)sim.ev.push({k:'lever'});sim.lev[i]=on});
      v.gt.forEach((g,i)=>{if(i<sim.gate.length)sim.gate[i]=clamp(num(g)/100,0,1)});
      v.pl.forEach((p,i)=>{
        const loc=sim.plat[i];if(!loc)return;
        const ex=p[0]-loc.x,ey=p[1]-loc.y,k=first||Math.hypot(ex,ey)>40?1:.3,riding=mine.pf===i&&mine.g;
        loc.x+=ex*k;loc.y+=ey*k;loc.dir=p[2];loc.w=p[3]/100;
        if(riding){mine.x+=ex*k;mine.y=loc.y-ED.PH}
      });
      sim.ch={};for(const c of String(v.ch))sim.ch[c]=1;
      sim.press=sim.press.map((_,i)=>v.pr[i]==='1');
      if(v.dead&&!sim.dead){sim.dead={...v.dead};sim.ev.push({k:'die',i:v.dead.who,t:v.dead.k})}
      sim.win=v.ph==='win'||sim.win;
      S.ph=v.ph;S.time=v.tm/10;S.deaths=v.de;
      events(sim);
    }
    function validSnap(v){
      return !!v&&v.gid===gid&&v.li===li&&Array.isArray(v.p)&&v.p.length===2&&v.p.every(p=>Array.isArray(p)&&p.slice(0,4).every(Number.isFinite))&&
        typeof v.gm==='string'&&typeof v.lev==='string'&&Array.isArray(v.gt)&&Array.isArray(v.pl)&&v.pl.every(p=>Array.isArray(p)&&p.every(Number.isFinite))&&Number.isFinite(v.tm);
    }
    function sendIn(force){
      if(!multi||host||!L.V)return;
      const p=S.sim.p[myChar],t=performance.now(),key=`${Math.round(p.x*2)},${Math.round(p.y*2)},${L.rs}`;
      if(!force&&(t-L.sentAt<50||(key===L.lastKey&&t-L.sentAt<250)))return;
      L.sentAt=t;L.lastKey=key;
      C.send('ed2i',{gid,run:S.run,tp:S.tp,n:++L.n,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10,vx:Math.round(p.vx),vy:Math.round(p.vy),f:p.face,rs:L.rs});
    }
    function guestTick(){
      if(NOW()<C.t0||!L.V||MG.over)return;
      L.steps++;
      if(window.__edFeed)window.__edFeed(L.steps,inst);
      const sim=S.sim;
      /* o outro boneco segue o anfitrião suavemente */
      if(L.other){const p=sim.p[1-myChar],k=.16;p.x+=(L.other.x-p.x)*k;p.y+=(L.other.y-p.y)*k}
      if(L.self){const p=sim.p[myChar],k=.16;p.x+=(L.self.x-p.x)*k;p.y+=(L.self.y-p.y)*k;return}
      if(S.ph==='play'&&!sim.dead){ED.predict(sim,myChar,inputs()[myChar]);keys.used();events(sim);S.time+=DT}
    }
    /* posição que a convidada calculou: confere antes de aceitar */
    function hostInput(p){
      if(!partner||p.from!==partner.u||p.gid!==gid||!Number.isFinite(p.n)||p.n<=L.lastN||(S.alone&&!S.quiet)||S.ph==='over')return;
      L.lastN=p.n;L.lastIn=performance.now();
      if(S.alone){partnerBack();return}
      if(p.rs===S.run&&S.ph==='play'&&NOW()>=C.t0){restart(true);return}
      if(p.run!==S.run||p.tp!==S.tp||S.ph!=='play'||NOW()<C.t0)return;
      const t=performance.now(),dt=L.acc?Math.min(1,(t-L.acc)/1000):.05,b=L.budget,gi=1-myChar;L.acc=t;
      b.x=Math.min(150,b.x+dt*(ED.RUN*1.3+90));b.up=Math.min(130,b.up+dt*(ED.JUMP*1.2+80));b.down=Math.min(260,b.down+dt*(ED.FALL*1.2+80));
      const q=S.sim.p[gi];
      if(!ED.remoteOk(S.sim,gi,p.x,p.y,b)){L.reject++;S.tp++;pub(true);return}
      b.x-=Math.abs(p.x-q.x);if(p.y<q.y)b.up-=q.y-p.y;else b.down-=p.y-q.y;
      q.x=p.x;q.y=p.y;q.vx=clamp(num(p.vx),-ED.RUN,ED.RUN);q.vy=clamp(num(p.vy),-ED.JUMP,ED.FALL);q.face=p.f<0?-1:1;
    }
    /* quiet = só parou de responder (aba escondida, rede caída): pode voltar */
    function partnerLeft(quiet){
      if(!multi||!host||S.ph==='over')return;
      if(S.alone){if(!quiet)S.quiet=false;return}
      S.alone=true;S.quiet=!!quiet;L.active=myChar;keys.off();
      const que=quiet?'parou de responder':'saiu';
      say(`${partnerName()} ${que}: agora você controla os dois (Tab ou o botão trocam)`);toast(`${partnerName()} ${que}. Você controla a Chama e o Abismo.`);
      paintBar();padSwap();pub(true);
    }
    function partnerBack(){
      S.alone=false;S.quiet=false;S.tp++;L.active=myChar;L.acc=0;L.budget={x:60,up:60,down:90};keys.off();
      say(`${partnerName()} voltou`);paintBar();padSwap();pub(true);
    }

    /* a cada quadro: o anfitrião publica (e nota se a dupla sumiu), o convidado manda a posição */
    function net(){
      if(!multi||NOW()<C.t0)return;
      if(!host){sendIn(false);return}
      if(!S.alone&&S.ph!=='over'){if(!L.lastIn)L.lastIn=performance.now();else if(performance.now()-L.lastIn>ED_SILENT)partnerLeft(true)}
      pub(false);
    }

    /* ---------- barra de botões (teclado e mouse; no toque o controle já tem tudo) ---------- */
    function padSwap(){const b=document.querySelector('#mgPad [data-k="PadSwap"]');if(b)b.hidden=together()}
    function paintBar(){
      if(!bar)return;
      const solo=!together();
      const html=(solo?`<button type="button" class="l9-btn primary" data-act="swap" title="Atalho: Tab">⇄ Trocar<small>agora: ${CHN[L.active]}</small></button>`:`<p class="l9-me">Você é <b>${CHN[myChar]}</b></p>`)+
        (!multi?`<button type="button" class="l9-btn" data-act="ctl" aria-pressed="${L.ctl==='duo'}">${L.ctl==='duo'?'Duas mãos':'Um de cada vez'}<small>${L.ctl==='duo'?'WASD + setas':'Tab troca'}</small></button>`:'')+
        `<button type="button" class="l9-btn" data-act="zoom" aria-pressed="${L.zoom}" title="Atalho: Z">⌕ ${L.zoom?'Mapa inteiro':'Aproximar'}<small>câmera</small></button><button type="button" class="l9-btn" data-act="restart" title="Atalho: R">↺ Reiniciar<small>dois cliques</small></button>`;
      if(bar.dataset.h===html)return;
      const had=document.activeElement&&bar.contains(document.activeElement)?document.activeElement.dataset.act:null;
      bar.dataset.h=html;bar.innerHTML=html;
      if(had)bar.querySelector(`[data-act="${had}"]`)?.focus({preventScroll:true});
    }
    if(game&&!touch12()){
      bar=document.createElement('div');bar.className='mg-ui l9-bar';bar.setAttribute('role','group');bar.setAttribute('aria-label','Ações do templo');game.append(bar);
      bar.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||MG.g!==inst)return;
        const a=b.dataset.act;if(a==='swap')swap();else if(a==='ctl')setCtl(L.ctl==='duo'?'alt':'duo');else if(a==='zoom')setZoom(!L.zoom);else askRestart();
        /* clique de mouse devolve o teclado ao jogo; pelo teclado o foco fica no botão */
        if(e.detail>0)document.activeElement?.blur?.()});
    }
    /* Tab troca de boneco só durante a partida e só com o foco no jogo: Shift+Tab e Tab sobre
       botões continuam navegando normalmente */
    function onTab(e){
      if(MG.g!==inst){window.removeEventListener('keydown',onTab,true);return}
      if(e.code!=='Tab'||e.shiftKey||e.ctrlKey||e.altKey||e.metaKey||!MG.open||MG.view!=='game'||MG.over||together())return;
      const a=document.activeElement;
      if(a&&a!==document.body&&a!==document.documentElement&&a.id!=='mgCv'&&a.id!=='mgRoot')return;
      e.preventDefault();if(!e.repeat)swap();
    }

    /* ---------- tela ---------- */
    function drawPool(x,k,c0,c1,r,t){
      const c=POOLC[k],X=c0*32,Y=r*32,w=(c1-c0+1)*32;
      x.save();x.beginPath();x.rect(X,Y-7,w,32);x.clip();
      x.fillStyle=c[0];x.fillRect(X,Y,w,15);
      x.beginPath();x.moveTo(X,Y+15);
      for(let i=0;i<=w;i+=4){const wv=k==='F'?Math.abs(Math.sin(i*.19+t*6))*-3:k==='W'?Math.sin(i*.16+t*3)*2:Math.sin(i*.09+t*1.4)*1.6;x.lineTo(X+i,Y+3+wv)}
      x.lineTo(X+w,Y+15);x.closePath();x.fillStyle=c[1];x.fill();
      x.fillStyle=c[2];
      if(k==='F')for(let i=8;i<w;i+=16){const h=4+3*Math.abs(Math.sin(i+t*7));x.beginPath();x.moveTo(X+i-4,Y+3);x.quadraticCurveTo(X+i-1,Y+1-h/2,X+i,Y-h);x.quadraticCurveTo(X+i+2,Y-h/3,X+i+4,Y+3);x.fill()}
      else if(k==='W')for(let i=6;i<w;i+=22){x.fillRect(X+((i+t*14)%w),Y+4,9,1.6)}
      else for(let i=9;i<w;i+=18){const q=(t*.7+i*.13)%1;x.beginPath();x.arc(X+i,Y+8-q*9,1.4+q*2,0,7);x.fill()}
      x.restore();
      /* selo do elemento na pedra, para quem não distingue as cores */
      for(let i=0;i<c1-c0+1;i++){x.fillStyle='rgba(8,4,14,.75)';x.beginPath();x.arc(X+16+i*32,Y+23,7.5,0,7);x.fill();window.GFX60.icon(x,c[3],X+16+i*32,Y+23,11,c[2])}
    }
    function drawWorld(x,t){
      const sim=S.sim,Lv=sim.L,still=G.reduced();
      quadro=Math.min(.05,Math.max(0,t-ult));ult=t;
      if(!AR?.fundo(x))G.draw(x,art.bg,ED.W/2,ED.H/2,{w:ED.W,h:ED.H});
      art.amb.draw(x,t);
      /* portas */
      Lv.door.forEach((d,i)=>{const X=d.c*32,Y=(d.r-1)*32,on=sim.p[i].door;
        if(AR?.porta(x,X,Y,i,on,still?0:t))return;
        if(on)G.glow(x,X+16,Y+36,52,CHC[i],.75);
        x.fillStyle='#120a1a';x.beginPath();x.roundRect(X+1,Y+4,30,60,[15,15,2,2]);x.fill();
        x.fillStyle=on?CHC[i]:G.shade(CHC[i],-.55);x.beginPath();x.roundRect(X+5,Y+9,22,55,[11,11,1,1]);x.fill();
        x.strokeStyle=CHC[i];x.lineWidth=2.5;x.beginPath();x.roundRect(X+1,Y+4,30,60,[15,15,2,2]);x.stroke();
        G.icon(x,CHICO[i],X+16,Y+30,18,on?'#fff':CHC[i]);
      });
      /* alavancas: a seta mostra para que lado passar */
      Lv.levers.forEach((v,i)=>{const X=v.x*32+16,Y=(v.y+1)*32,on=sim.lev[i],d=v.d||1,col=CHAN[v.ch][0];
        if(!AR?.alavanca(x,X,Y,d,on,col,i)){x.strokeStyle='#d8d0e0';x.lineWidth=3.5;x.lineCap='round';x.beginPath();x.moveTo(X,Y-5);x.lineTo(X+(on?d:-d)*10,Y-20);x.stroke();
        x.fillStyle=col;x.beginPath();x.arc(X+(on?d:-d)*10,Y-21,4.5,0,7);x.fill();x.fillStyle='#241830';x.beginPath();x.roundRect(X-11,Y-7,22,7,3);x.fill()}
        glyph(x,v.ch,X,Y-3.5,3.4);
        if(!on){x.fillStyle=col;x.beginPath();x.moveTo(X+d*15,Y-31);x.lineTo(X+d*4,Y-37);x.lineTo(X+d*4,Y-25);x.closePath();x.fill();x.strokeStyle='rgba(8,4,14,.8)';x.lineWidth=1;x.stroke()}
      });
      /* botões */
      Lv.btns.forEach((b,i)=>{const X=b.x*32,Y=(b.y+1)*32,on=sim.press[i],h=on?3:8,col=CHAN[b.ch][0];
        if(!AR?.botao(x,X,Y,h,col)){x.fillStyle='#241830';x.fillRect(X+2,Y-2,28,3);x.fillStyle=col;x.beginPath();x.roundRect(X+5,Y-h,22,h,[4,4,0,0]);x.fill();x.strokeStyle='rgba(8,4,14,.8)';x.lineWidth=1;x.stroke()}
        glyph(x,b.ch,X+16,Y-h-8,5);if(on)G.glow(x,X+16,Y-4,24,col,.5,{sy:.45});
      });
      /* poças (por trás das plataformas, para a ponte emergir de dentro) */
      for(let r=0;r<ED.ROWS;r++)for(let c=0;c<ED.COLS;c++){const k=Lv.g[r][c];if(!POOLC[k])continue;let c1=c;while(Lv.g[r][c1+1]===k)c1++;if(AR){AR.poca(x,k,c,c1,r,still?0:t);const q=POOLC[k];for(let i=c;i<=c1;i++){x.fillStyle='rgba(8,4,14,.75)';x.beginPath();x.arc(i*32+16,r*32+23,7.5,0,7);x.fill();G.icon(x,q[3],i*32+16,r*32+23,11,q[2])}}else drawPool(x,k,c,c1,r,still?0:t);c=c1}
      /* plataformas */
      sim.plat.forEach((p,i)=>{const d=Lv.plats[i],w=d.w*32,keys=d.all||(d.ch?[d.ch]:[]),col=keys.length?CHAN[keys[0]][0]:art.th.edge;
        if(!AR?.laje(x,p,w,col)){x.fillStyle='#1a1224';x.beginPath();x.roundRect(p.x,p.y,w,ED.PLATH,5);x.fill();x.fillStyle=G.shade(art.th.stone,.18);x.beginPath();x.roundRect(p.x+2,p.y+2,w-4,ED.PLATH-5,3);x.fill();
        x.fillStyle=col;x.fillRect(p.x+3,p.y,w-6,3)}
        keys.forEach((k,n)=>glyph(x,k,p.x+w/2+(n-(keys.length-1)/2)*16,p.y+8,4));
        if(!keys.length){x.fillStyle=col;for(let n=12;n<w-6;n+=14){x.beginPath();x.arc(p.x+n,p.y+8,2,0,7);x.fill()}}
      });
      /* portões */
      Lv.gates.forEach((g,i)=>{const q=ED.gateRect(sim,i),keys=g.all||[g.ch],X=g.x*32,Y=g.y*32,w=(g.w||1)*32,full=(g.h||1)*32;
        x.save();x.globalAlpha=.35;x.strokeStyle=CHAN[keys[0]][0];x.setLineDash([5,5]);x.lineWidth=1.5;x.strokeRect(X+2,Y+2,w-4,full-4);x.restore();
        if(q){const col=CHAN[keys[0]][0];if(!AR?.portao(x,q,col)){x.fillStyle='#1a1224';x.fillRect(q.x+1,q.y,q.w-2,q.h);
          for(let n=4;n<q.w-3;n+=9){x.fillStyle=G.shade(col,-.35);x.fillRect(q.x+n,q.y,5,q.h)}
          x.fillStyle=col;x.fillRect(q.x+1,q.y+q.h-4,q.w-2,4)}if(q.h>22)keys.forEach((k,n)=>glyph(x,k,q.x+q.w/2+(w>40?(n-(keys.length-1)/2)*17:0),q.y+Math.min(q.h/2,14)+(w>40?0:n*17),w>40?6:6.5))}
        else keys.forEach((k,n)=>glyph(x,k,X+w/2+(n-(keys.length-1)/2)*14,Y+8,4.5));
      });
      /* gemas */
      Lv.gems.forEach((m,i)=>{if(sim.gem[i])return;const bob=still?0:Math.sin(t*3+i)*2,X=m.c*32+16,Y=m.r*32+17+bob;
        if(!AR?.gema(x,m.o,X,Y,still?0:t,i)){G.glow(x,X,Y,19,CHC[m.o],.55);G.draw(x,art.gem[m.o],X,Y,{w:20,h:20})}G.icon(x,CHICO[m.o],X,Y+1,9,'#fff')});
      /* bonecos */
      sim.p.forEach((p,i)=>{
        const dead=sim.dead&&sim.dead.who===i;if(dead)return;
        const X=p.x+ED.PW/2,Y=p.y+ED.PH,moving=Math.abs(p.vx)>20,air=!p.g;
        G.shadow(x,X,Y+1,26,{alpha:.4});
        if(AR)AR.heroi(x,i,p,still?0:t,quadro);
        else{G.glow(x,X,Y-15,30,CHC[i],.36);
        const fr=art.hero[i][still?0:Math.floor(t*(moving?11:6))%4];
        G.draw(x,fr,X,Y+2,{w:34,h:41.5,ay:1,flip:p.face<0,sx:air?.92:1,sy:air?1.08:moving&&!still?1-Math.abs(Math.sin(t*16))*.05:1})}
        const mine=together()?i===myChar:i===L.active;
        if(mine){const b=still?0:Math.sin(t*6)*2.5;x.fillStyle='#fff';x.strokeStyle='rgba(8,4,14,.9)';x.lineWidth=2.5;x.beginPath();x.moveTo(X,Y-43+b);x.lineTo(X-8,Y-54+b);x.lineTo(X+8,Y-54+b);x.closePath();x.stroke();x.fill()}
        if(together()){const nm=C.players.find(q=>(q.u===C.me)===(i===myChar));if(nm)shadowText(G,x,nm.u===C.me?'Você':nm.n.slice(0,12),X,Y-(mine?63:48),{size:13,min:9,col:CHC[i]})}
      });
      AR?.particulas(x,quadro);
    }
    function draw(x){
      const now=performance.now(),t=now/1000,sim=S.sim,W=MG.W,H=MG.H;
      x.save();x.translate(-Math.round(L.cam.x),-Math.round(L.cam.y));drawWorld(x,t);x.restore();
      G.vignette(x,W,H,{a:.28});G.hud.frame(x,W,H,{acc:art.th.acc,a:.5});
      if(S.ph==='dead'||(sim.dead&&S.ph!=='over')){const d=sim.dead;
        if(d)G.hud.banner(x,W,H,`${d.who?'O Abismo':'A Chama'} caiu ${d.k==='F'?'no fogo':d.k==='W'?'na água':'no lodo'}`,{sub:LIVES?`Tentativas restantes: ${Math.max(0,LIVES-S.deaths)}`:'O templo recomeça',acc:CHC[d.who],y:H*.46})}
      else if(S.ph==='win')G.hud.banner(x,W,H,'As duas portas se abrem',{sub:'Templo concluído',acc:'#ffd36b',y:H*.46});
      else if(multi&&!host&&!L.V&&NOW()>=C.t0)G.hud.banner(x,W,H,'Sincronizando o templo…',{acc:art.th.acc});
      else if(L.msg&&now-L.msgAt<2600){
        /* aviso comprido quebra em linhas em vez de sair da tela */
        const size=G.fs(15,10);x.font=`800 ${size}px "IBM Plex Sans",system-ui,sans-serif`;
        const lines=[''];L.msg.split(' ').forEach(w=>{const n=lines.length-1,tx=lines[n]?lines[n]+' '+w:w;if(x.measureText(tx).width>W*.86&&lines[n])lines.push(w);else lines[n]=tx});
        lines.forEach((l,i)=>G.hud.chip(x,W/2,24+i*size*1.9,{text:l,al:'center',col:art.th.acc,size:15,min:10}))}
      else if(S.ph==='play'&&NOW()>=C.t0&&S.time<8&&li===0&&!S.run&&!L.zoom){
        /* a dica fica no alto à direita, onde o primeiro templo está vazio */
        const X=W*.66,Y=Math.max(54,G.fs(15,10.5)*2.2);
        G.hud.chip(x,X,Y,{icon:'chama',text:'Chama passa no fogo',al:'center',col:CHC[0],size:15,min:10.5});
        G.hud.chip(x,X,Y+G.fs(15,10.5)*2.1,{icon:'gota',text:'Abismo passa na água',al:'center',col:CHC[1],size:15,min:10.5})}
    }
    function hud(){
      const sim=S.sim,gems=sim.gem.filter(Boolean).length,left=LIMIT-S.time;
      C.hud(G.chips([{icon:'bandeira',label:'templo',value:`${li+1}/${ED.LEVELS.length}`},{icon:'brilho',label:'gemas',value:`${gems}/${sim.gem.length}`,tone:gems===sim.gem.length?'ok':null},
        {icon:'relogio',value:mmss(left),tone:left<45?'bad':left<90?'warn':null},{icon:'caveira',label:'quedas',value:LIVES?`${S.deaths}/${LIVES}`:S.deaths,tone:LIVES&&S.deaths>=LIVES-1?'warn':null},
        {icon:CHICO[together()?myChar:L.active],label:together()?'você':L.ctl==='duo'?'marcado':'ativo',value:CHN[together()?myChar:L.active]}]));
    }

    const clock=fixedClock(()=>{if(host||!multi)hostTick();else guestTick()});
    inst={
      l9:'elemental_duo',gid:()=>gid,
      g60intro:{title:lv.n,sub:'Chama no fogo · Abismo na água · lodo derruba os dois',acc:art.th.acc},
      st:()=>({...S,gems:S.sim.gem.filter(Boolean).length}),sim:()=>S.sim,local:()=>L,keys:()=>keys.set,
      me:()=>together()?myChar:L.active,swap,setCtl,restart:askRestart,
      /* testes: avança n passos fixos agora */
      run(n){for(let i=0;i<n&&!MG.over;i++){if(host||!multi)hostTick();else guestTick()}clock.hold();net();frame();hud()},
      setZoom,
      step(){
        if(NOW()<C.t0){clock.hold();frame();hud();return}
        clock.run();net();frame();hud();
      },
      draw,
      key(code,down){
        if(!down){keys.up(code);return}
        if(MG.over)return;
        if(code==='PadSwap'){swap();return}
        if(code==='PadZoom'||code==='KeyZ'){setZoom(!L.zoom);return}
        if(code==='KeyR'){askRestart();return}
        keys.down(code);
      },
      ptr(type,px,py){
        if(type!=='down'||together())return;
        const i=S.sim.p.findIndex((p,n)=>n!==L.active&&Math.hypot(px+L.cam.x-p.x-10,py+L.cam.y-p.y-10)<34);
        if(i>=0)swap();
      },
      msg(p){
        if(!multi)return;
        if(host){if(p.t==='ed2i')hostInput(p)}
        else if(p.t==='ed2s'&&p.from===C.room.host&&validSnap(p.s)&&p.s.n>L.seq){L.seq=p.s.n;applySnap(p.s)}
      },
      left(u){if(partner&&u===partner.u)partnerLeft(false)},
      reward(res){
        const out=res&&res.l9;if(!out||out.li!==li)return null;
        let first=false;const got=[];
        if(out.win){
          progress('ed',q=>{q.done=q.done||{};q.best=q.best||{};first=!q.done[li];q.done[li]=1;const b=q.best[li];if(!b||out.time<b.t||out.gems>b.g)q.best[li]={t:b?Math.min(b.t,out.time):out.time,g:b?Math.max(b.g,out.gems):out.gems,n:out.total}});
          if(li===0)got.push('ed_primeiro');
          if(out.gems===out.total){got.push('ed_gemas');if(!out.deaths)got.push('ed_intocado');if(out.time<=lv.par)got.push('ed_ligeiro')}
          if(ED.LEVELS.every((_,i)=>pg('ed').done?.[i]))got.push('ed_todos');
          if(out.multi&&multi)got.push('ed_dupla');
          if(out.duo)got.push('ed_maos');
          if(out.deaths>=3)got.push('ed_teimoso');
        }else progress('ed',q=>q.tries=num(q.tries)+1);
        if(got.length)progress('ed',q=>got.forEach(k=>q[k]=1));got.forEach(k=>C.achieve?.(k));
        const ob=out.win?Math.min(100,Math.round((9+li*3+out.gems)*gdMul38(C.gd))+(first?25:0)):Math.min(12,out.gems);
        return{ob,xp:Math.round(ob*.6),why:[out.win?`templo ${li+1}`:'',first?'primeira vez':'',out.gems?plural(out.gems,'gema','gemas'):'',out.win&&!out.deaths?'sem quedas':''].filter(Boolean).join(' · ')||'tentativa'};
      },
      next(){
        const out=MG.over?.l9;if(!out)return null;
        if(out.win)return li<ED.LEVELS.length-1?{opt:{lv:String(li+1)},label:'Próximo templo'}:null;
        return{opt:{lv:String(li)},label:'Tentar de novo'};
      },
      end(){AR?.fim();alive?.stop();keys.stop();window.removeEventListener('keydown',onTab,true)}
    };
    window.addEventListener('keydown',onTab,true);
    paintBar();
    setTimeout(()=>{if(MG.g===inst){padSwap();document.activeElement?.blur?.()}},0);
    if(host&&multi){alive=keepAlive(inst,clock,()=>pub(false));pub(true)}
    return inst;
  }
  /* ===================================================================
     🍧 SORVETE QUEBRADO — arte
     =================================================================== */
  const ICECELL=48,IBW=IB.GW*ICECELL+48,IBH=IB.GH*ICECELL+48,IBO=24;
  const IBPC=[['#ff8fc0','#ffd1e6'],['#4fe0c8','#c9fff4']],IBEC={p:'#a86bff',c:'#ff4f5e',b:'#ff9a2e',g:'#e8f4ff'};
  function ibArt(){
    const G=window.GFX60,S=ICECELL,rr=(g,X,Y,w,h,r)=>{g.beginPath();g.roundRect(X,Y,w,h,r)};
    const bg=()=>G.bake('l9:ib:bg',IBW,IBH,(g,w,h,r)=>{
      g.fillStyle='#123a5c';g.fillRect(0,0,w,h);
      for(let y=0;y<IB.GH;y++)for(let x=0;x<IB.GW;x++){g.fillStyle=(x+y)%2?'#d9f0fb':'#c8e7f7';g.fillRect(IBO+x*S,IBO+y*S,S,S);
        for(let n=0;n<4;n++){g.fillStyle='rgba(255,255,255,.65)';g.fillRect(IBO+x*S+r()*S,IBO+y*S+r()*S,1.5+r()*2,1.5)}}
      /* borda de rochas nevadas */
      const rock=(X,Y)=>{rr(g,X+1,Y+1,22,22,7);g.fillStyle='#31597d';g.fill();g.fillStyle='#eaf7ff';rr(g,X+3,Y+2,18,8,5);g.fill()};
      for(let X=0;X<w;X+=24){rock(X,0);rock(X,h-24)}for(let Y=24;Y<h-24;Y+=24){rock(0,Y);rock(w-24,Y)}
    },{s:1.5});
    const wall=()=>G.bake('l9:ib:wall',S,S,(g,w,h,r)=>{
      rr(g,1,2,w-2,h-3,12);g.fillStyle='#3d5f7e';g.fill();g.save();g.clip();
      g.fillStyle='#5a82a3';g.beginPath();g.moveTo(0,h*.7);g.lineTo(w*.4,h*.25);g.lineTo(w*.75,h*.6);g.lineTo(w,h*.35);g.lineTo(w,0);g.lineTo(0,0);g.fill();
      for(let n=0;n<14;n++){g.fillStyle=r()<.5?'rgba(0,0,0,.18)':'rgba(255,255,255,.14)';g.fillRect(r()*w,r()*h,2+r()*3,2)}
      g.fillStyle='#f4fbff';g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w,13);g.quadraticCurveTo(w*.75,19,w*.55,12);g.quadraticCurveTo(w*.3,5,0,15);g.fill();g.restore();
      rr(g,1,2,w-2,h-3,12);g.strokeStyle='#173048';g.lineWidth=2;g.stroke();
    },{s:2});
    const ice=()=>G.bake('l9:ib:ice',S,S,(g,w,h)=>{
      rr(g,2,2,w-4,h-4,9);const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'rgba(196,242,255,.93)');q.addColorStop(.5,'rgba(92,200,240,.82)');q.addColorStop(1,'rgba(36,128,200,.88)');g.fillStyle=q;g.fill();
      g.strokeStyle='#0d5c94';g.lineWidth=2.5;g.stroke();rr(g,6,6,w-12,h-12,6);g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1.5;g.stroke();
      g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.moveTo(9,20);g.lineTo(9,9);g.lineTo(22,9);g.closePath();g.fill();
      g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=2;g.beginPath();g.moveTo(w-15,13);g.lineTo(w-25,25);g.moveTo(w-12,22);g.lineTo(w-17,28);g.stroke();
    },{s:2});
    const leaf=(g,X,Y,a)=>{g.save();g.translate(X,Y);g.rotate(a);g.beginPath();g.ellipse(5,0,6,3,0,0,7);g.fillStyle='#2f9e45';g.fill();g.restore()};
    const ball=(g,X,Y,r,col,edge)=>{g.beginPath();g.arc(X,Y,r,0,7);g.fillStyle=col;g.fill();g.strokeStyle=edge;g.lineWidth=2;g.stroke();g.beginPath();g.ellipse(X-r*.35,Y-r*.35,r*.26,r*.18,-.7,0,7);g.fillStyle='rgba(255,255,255,.75)';g.fill()};
    const fruit=k=>G.bake('l9:ib:fruit'+k,S,S,g=>{
      if(k===0){g.beginPath();g.moveTo(24,40);g.bezierCurveTo(8,30,8,14,24,16);g.bezierCurveTo(40,14,40,30,24,40);g.fillStyle='#e8324b';g.fill();g.strokeStyle='#6d0a1a';g.lineWidth=2;g.stroke();g.fillStyle='#ffe07a';[[18,23],[28,22],[23,29],[17,30],[30,29],[25,35]].forEach(([a,b])=>g.fillRect(a,b,2.5,3));leaf(g,24,15,-2.7);leaf(g,24,15,-.45)}
      else if(k===1){[[17,19],[31,19],[24,21],[20,28],[29,28],[24,36]].forEach(([a,b])=>ball(g,a,b,7,'#8a4bd6','#3a1470'));leaf(g,24,11,-.7)}
      else if(k===2){ball(g,24,25,15,'#8a5a2a','#3e260e');g.beginPath();g.arc(24,25,11.5,0,7);g.fillStyle='#8ee04a';g.fill();g.beginPath();g.arc(24,25,4,0,7);g.fillStyle='#f4ffe0';g.fill();g.fillStyle='#14260a';for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.arc(24+Math.cos(a)*7,25+Math.sin(a)*7,1.4,0,7);g.fill()}}
      else if(k===3){ball(g,24,27,14,'#ff9a1e','#8a4300');g.fillStyle='#8a4300';g.fillRect(23,11,2.5,5);leaf(g,25,12,-.4)}
      else if(k===4){g.strokeStyle='#2f7e35';g.lineWidth=2.5;g.beginPath();g.moveTo(17,29);g.quadraticCurveTo(20,14,29,9);g.moveTo(32,31);g.quadraticCurveTo(32,16,29,9);g.stroke();ball(g,16,31,9,'#d81850','#5e0620');ball(g,32,33,9,'#d81850','#5e0620')}
      else{g.beginPath();g.ellipse(24,26,16,12,-.35,0,7);g.fillStyle='#ffe23a';g.fill();g.strokeStyle='#8a7000';g.lineWidth=2;g.stroke();g.fillStyle='#8a7000';g.beginPath();g.arc(39,20,2.5,0,7);g.arc(9,32,2.5,0,7);g.fill();g.fillStyle='rgba(255,255,255,.65)';g.beginPath();g.ellipse(19,21,5,3,-.4,0,7);g.fill()}
    },{s:2});
    const hero=i=>G.bake('l9:ib:hero'+i,S,S,g=>{
      g.beginPath();g.moveTo(13,27);g.lineTo(35,27);g.lineTo(24,46);g.closePath();g.fillStyle='#e0a04a';g.fill();g.strokeStyle='#6d4212';g.lineWidth=2;g.stroke();
      g.strokeStyle='rgba(109,66,18,.6)';g.lineWidth=1.2;g.beginPath();g.moveTo(17,28);g.lineTo(28,40);g.moveTo(31,28);g.lineTo(20,40);g.stroke();
      ball(g,24,20,15,IBPC[i][0],i?'#0a6a5c':'#8a1650');
      g.fillStyle=IBPC[i][1];g.beginPath();g.moveTo(11,26);for(let n=0;n<=4;n++)g.quadraticCurveTo(14+n*6.5-3,33,14+n*6.5,26);g.lineTo(37,24);g.lineTo(11,24);g.fill();
      if(i){g.fillStyle='#ffe07a';g.beginPath();g.moveTo(17,9);g.lineTo(20,1);g.lineTo(24,7);g.lineTo(28,1);g.lineTo(31,9);g.closePath();g.fill();g.strokeStyle='#6d4212';g.lineWidth=1.2;g.stroke()}
      else ball(g,24,6,5,'#e0233b','#5e0620');
    },{s:2});
    const foe=k=>G.bake('l9:ib:foe'+k,S,S,g=>{
      const col=IBEC[k];g.lineWidth=2.2;g.strokeStyle='#1a0b26';
      if(k==='p'){g.beginPath();g.moveTo(6,40);g.bezierCurveTo(4,10,44,10,42,40);g.quadraticCurveTo(36,46,30,40);g.quadraticCurveTo(24,46,18,40);g.quadraticCurveTo(12,46,6,40);g.fillStyle=col;g.fill();g.stroke()}
      else if(k==='c'){g.beginPath();g.moveTo(8,6);g.lineTo(17,15);g.lineTo(31,15);g.lineTo(40,6);g.lineTo(39,22);g.arc(24,27,16,-.35,Math.PI+.35);g.closePath();g.fillStyle=col;g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.moveTo(17,35);g.lineTo(20,40);g.lineTo(23,35);g.moveTo(25,35);g.lineTo(28,40);g.lineTo(31,35);g.fill()}
      else if(k==='b'){rr(g,7,11,34,31,7);g.fillStyle=col;g.fill();g.stroke();g.fillStyle='#8a4300';rr(g,2,24,9,13,3);g.fill();g.stroke();rr(g,37,24,9,13,3);g.fill();g.stroke();g.beginPath();g.moveTo(15,11);g.lineTo(20,3);g.lineTo(28,3);g.lineTo(33,11);g.fillStyle='#ffd36b';g.fill();g.stroke();g.beginPath();g.moveTo(18,36);g.lineTo(30,36);g.stroke()}
      else{g.beginPath();g.moveTo(8,44);g.lineTo(8,22);g.arc(24,22,16,Math.PI,0);g.lineTo(40,44);g.lineTo(34,38);g.lineTo(29,44);g.lineTo(24,38);g.lineTo(19,44);g.lineTo(14,38);g.closePath();g.fillStyle='rgba(232,244,255,.94)';g.fill();g.strokeStyle='#3a5a8a';g.stroke()}
      [[18,24],[30,24]].forEach(([a,b],n)=>{g.fillStyle=k==='g'?'#1a2a4a':'#fff';g.beginPath();g.ellipse(a,b,4.4,5,0,0,7);g.fill();if(k!=='g'){g.fillStyle='#14081c';g.beginPath();g.arc(a,b+1,2.2,0,7);g.fill()}
        if(k==='c'||k==='b'){g.strokeStyle='#14081c';g.lineWidth=2.5;g.beginPath();g.moveTo(a-5,b-(n?4:8));g.lineTo(a+5,b-(n?8:4));g.stroke()}});
    },{s:2});
    return{bg:bg(),wall:wall(),ice:ice(),fruit:IB.FRUIT.map((_,k)=>fruit(k)),hero:[hero(0),hero(1)],foe:{p:foe('p'),c:foe('c'),b:foe('b'),g:foe('g')},snow:G.ambient('neve',{W:IBW,H:IBH,n:26,col:'#ffffff',seed:5})};
  }

  /* ===================================================================
     🍧 SORVETE QUEBRADO — partida
     =================================================================== */
  const IB_MAXINF=50,IB_SILENT=15000;
  const ibUnlocked=()=>{const d=pg('ib').done||{};let n=0;while(n<IB.LEVELS.length-1&&d[n])n++;return n};
  const daySeed=()=>{const d=new Date();return(d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate())>>>0};

  function sorvete(C){
    const G=window.GFX60,o=C.room.opt||{},mode=o.m==='inf'?'inf':'camp',li=clamp(Math.floor(num(o.lv)),0,IB.LEVELS.length-1),multi=!!C.net,host=!!C.host,gid=C.t0;
    const nP=multi?2:String(o.pl)==='2'?2:1,gd=GI(C.gd),myP=multi&&!host?1:0,local2=!multi&&nP===2;
    const partner=multi?C.players.find(p=>p.u!==C.me):null;
    const baseSeed=mode==='inf'&&o.sd==='dia'?daySeed():(C.seed>>>0);
    const levelAt=n=>mode==='inf'?IB.generate(baseSeed,n):IB.LEVELS[li];
    const S={n:mode==='inf'?1:li+1,sim:null,ph:'play',wait:0,run:0,score:0,cleared:0,fruits:0,died:0,alone:false,quiet:false};
    S.sim=IB.create(levelAt(S.n),{gd,players:nP,seed:(baseSeed^(S.n*2654435761))>>>0});
    const L={V:null,seq:0,sentAt:0,n:0,lastN:0,lastIn:0,acc:0,cells:3,bn:0,bseen:0,bat:null,reject:0,msg:'',msgAt:0,out:null,steps:0,born:new Map(),crack:0,ice:0};
    const art=ibArt(),AR=T3.sorveteArte?.cria()||null;dress('l9-ib');
    G.skin({acc:'#7fe3ff'});
    let inst=null,alive=null;
    const keys=holder({get self(){return inst}});
    const say=m=>{L.msg=m;L.msgAt=performance.now()};
    const nameOf=i=>{if(multi){const hostP=C.players.find(p=>p.u===(host?C.me:C.room.host)),guestP=C.players.find(p=>p.u!==(host?C.me:C.room.host));const q=i?guestP:hostP;return q?(q.u===C.me?'Você':q.n.slice(0,12)):'Jogador'}return local2?'Jogador '+(i+1):'Você'};

    /* ---------- comandos ---------- */
    function inputs(){
      const wasd={u:keys.any('KeyW'),r:keys.any('KeyD'),d:keys.any('KeyS'),l:keys.any('KeyA'),b:keys.any('Space')};
      const arrows={u:keys.any('ArrowUp'),r:keys.any('ArrowRight'),d:keys.any('ArrowDown'),l:keys.any('ArrowLeft'),b:keys.any('Enter','NumpadEnter')};
      if(local2)return[wasd,arrows];
      const one={u:wasd.u|arrows.u,r:wasd.r|arrows.r,d:wasd.d|arrows.d,l:wasd.l|arrows.l,b:wasd.b|arrows.b|keys.any('KeyJ','KeyK')};
      return myP?[{},one]:[one,{}];
    }

    /* ---------- efeitos, a partir dos acontecimentos ---------- */
    const mid=(x,y)=>[IBO+x*ICECELL+24,IBO+y*ICECELL+24];
    function events(sim){
      for(const e of sim.ev){
        AR?.evento(e,sim,local2||e.i===myP);
        if(e.k==='ice'){L.born.set(IB.idx(e.x,e.y),performance.now());if(performance.now()-L.ice>40){AR||GFX60.som('gelo','click');L.ice=performance.now()}G.emit('brilho',...mid(e.x,e.y),{col:'#bff0ff',amount:.35,size:.8})}
        else if(e.k==='crack'){L.born.delete(IB.idx(e.x,e.y));if(performance.now()-L.crack>40){AR||GFX60.som('gelo','bb4');L.crack=performance.now()}G.emit('estilhacos',...mid(e.x,e.y),{col:'#9fe4ff',amount:.8})}
        else if(e.k==='fruit'){S.fruits++;S.score+=10;AR||GFX60.som('jg_pega','mgCoin');G.emit('coleta',...mid(e.x,e.y),{col:'#ffd36b'})}
        else if(e.k==='wave'&&e.n>0){AR||GFX60.som('jg_fase','activate');say(`Onda ${e.n+1} de ${sim.waves}`)}
        else if(e.k==='die'){S.died++;AR||GFX60.som('jg_morte','mgLose');const p=sim.p[e.i];G.impact(...mid(...IB.pos(p)),{col:IBPC[e.i][0],force:1.2})}
        else if(e.k==='respawn'){AR||GFX60.som('cura','confirm');G.emit('brilho',...mid(sim.p[e.i].sx,sim.p[e.i].sy),{col:'#ffffff',amount:1})}
        else if(e.k==='breakEnd'){if(e.i>=0&&e.n>=3){G.hitstop(40);say(`Estilhaço de ${e.n}!`)}}
        else if(e.k==='cage'){say('Inimigo cercado!');AR||GFX60.som('jg_linha','confirm')}
        else if(e.k==='bump'){if(local2||e.i===myP)AR||GFX60.som('jg_aviso','error')}
      }
      sim.ev.length=0;
    }

    /* ---------- regras (anfitrião ou solo) ---------- */
    function nextLevel(){
      const lives=Math.min(IB.LIVES[gd]+(nP>1?1:0)+1,S.sim.lives+(S.n%3===0?1:0));
      S.n++;S.run++;S.sim=IB.create(levelAt(S.n),{gd,players:nP,seed:(baseSeed^(S.n*2654435761))>>>0,lives});
      if(S.alone)goneNow();
      S.ph='play';keys.off();L.born.clear();L.cells=3;say(S.sim.d.n);pub(true);
    }
    function finish(win){
      if(S.ph==='over')return;S.ph='over';
      const sim=S.sim,time=Math.round(sim.t*10)/10;
      L.out={win,mode,li,cleared:S.cleared,fruits:S.fruits,died:S.died,time,left:Math.max(0,Math.round(sim.limit-sim.t)),limit:sim.limit,score:S.score,coop:nP>1&&!S.alone,why:sim.why};
      const names=multi?C.players.filter(p=>!S.alone||p.u===C.me):[C.players.find(p=>p.u===C.me)||C.players[0]];
      const rows=names.map(p=>({u:p.u,n:local2?p.n+' + 1':p.n,c:p.c,s:S.score,w:win}));
      pub(true);
      C.finish({title:mode==='inf'?`Fim da corrida: ${plural(S.cleared,'fase vencida','fases vencidas')}`:win?`Fase ${li+1} concluída!`:sim.why==='tempo'?'O tempo acabou':'O gelo venceu desta vez',rows,unit:'pts',l9:L.out,
        html:`<ul class="r38-l"><li>🍓 Frutas colhidas: <b>${S.fruits}</b></li><li>💥 Derretidas: <b>${S.died}</b></li>${mode==='inf'?`<li>♾ Semente: <b>${baseSeed}</b></li>`:`<li>⏱ Tempo: <b>${mmss(time)}</b> de ${mmss(sim.limit)}</li>`}</ul>${win&&li===IB.LEVELS.length-1?'<p class="r38-hi">O inverno inteiro foi atravessado.</p>':''}`});
    }
    function hostTick(){
      if(S.ph==='over'||MG.over||NOW()<C.t0)return;
      L.steps++;
      if(window.__ibFeed)window.__ibFeed(L.steps,inst);
      const sim=S.sim;
      if(S.ph==='play'){
        const inp=inputs(),remote=multi&&!S.alone?1:-1;
        if(remote===1){const p=sim.p[1];if(p.alive&&p.mv){p.pr+=DT/IB.SPEED;if(p.pr>=1){p.x=p.tx;p.y=p.ty;p.mv=false;p.pr=0}}if(p.cd>0)p.cd-=DT}
        IB.step(sim,inp,remote);keys.used();
        events(sim);
        if(sim.over==='win'){
          S.cleared++;const bonus=100+Math.max(0,Math.round(sim.limit-sim.t))*2;S.score+=bonus;fx5('mgWin');G.emit('confete',IBW/2,IBH*.4,{amount:1.1});
          if(mode==='inf'&&S.n<IB_MAXINF){S.ph='next';S.wait=2.2;say(`Fase ${S.n} vencida · +${bonus}`)}else{S.ph='win';S.wait=1.4}
          pub(true);
        }else if(sim.over==='lose'){S.ph='lose';S.wait=1.5;AR||GFX60.som('jg_morte','mgLose');pub(true)}
      }else{
        S.wait-=DT;
        if(S.wait<=0){if(S.ph==='next')nextLevel();else finish(S.ph==='win')}
      }
    }

    /* ---------- rede ---------- */
    function snap(){
      const q=S.sim,r=v=>Math.round(v*100)/100;
      return{gid,n:++L.n,run:S.run,lv:S.n,ph:S.ph,md:mode,sd:baseSeed,g:q.g.join(''),nm:q.d.n,
        p:q.p.map(p=>[p.x,p.y,p.tx,p.ty,r(p.pr),p.mv?1:0,p.dir,p.alive?1:0,r(Math.max(0,p.inv)),p.tp,p.gone?1:0,p.br,p.mk,p.cg]),
        e:q.e.map(e=>[e.id,e.k,e.x,e.y,e.tx,e.ty,r(e.pr),e.mv?1:0,e.dir,e.brk>0?1:0]),
        f:q.fr.map(f=>[f.x,f.y,f.k,f.got?1:0]),wv:q.wave,ws:q.waves,li:q.lives,tm:r(q.t),lim:q.limit,sc:S.score,cl:S.cleared,fz:S.fruits,dd:S.died,bn:L.bseen,al:S.alone?1:0,why:q.why};
    }
    function pub(now){
      if(!multi||!host)return;
      const t=performance.now();if(!now&&t-L.sentAt<66)return;
      L.sentAt=t;C.send('ib2s',{s:snap(),t0:C.t0,seed:C.seed,ph:S.ph});
    }
    const cellOk=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&IB.inside(x,y);
    function validSnap(v){
      return !!v&&v.gid===gid&&typeof v.g==='string'&&v.g.length===IB.N&&/^[.#i]+$/.test(v.g)&&Array.isArray(v.p)&&v.p.length===2&&v.p.every(p=>Array.isArray(p)&&cellOk(p[0],p[1])&&cellOk(p[2],p[3]))&&
        Array.isArray(v.e)&&v.e.length<=12&&v.e.every(e=>Array.isArray(e)&&'pcbg'.includes(e[1])&&cellOk(e[2],e[3])&&cellOk(e[4],e[5]))&&Array.isArray(v.f)&&v.f.length<=40&&v.f.every(f=>Array.isArray(f)&&cellOk(f[0],f[1]))&&Number.isFinite(v.tm)&&Number.isFinite(v.li);
    }
    function applySnap(v){
      const first=!L.V,old=S.sim;L.V=v;
      const fresh=first||v.run!==S.run,sim=old;
      S.run=v.run;S.n=num(v.lv);S.ph=v.ph;S.score=num(v.sc);S.cleared=num(v.cl);S.alone=!!v.al;
      /* o que mudou na grade vira som e estilhaço */
      if(!fresh)for(let i=0;i<IB.N;i++){const a=sim.g[i],b=v.g[i];if(a===b)continue;const x=i%IB.GW,y=(i/IB.GW)|0;if(b==='i')sim.ev.push({k:'ice',x,y});else if(a==='i')sim.ev.push({k:'crack',x,y})}
      sim.g=v.g.split('');
      if(!fresh){const got=v.f.filter(f=>f[3]).length,was=sim.fr.filter(f=>f.got).length;if(v.wv===sim.wave&&got>was){if(AR)AR.toca('fruta1');else GFX60.som('jg_pega','mgCoin');v.f.forEach((f,i)=>{if(f[3]&&sim.fr[i]&&!sim.fr[i].got)G.emit('coleta',...mid(f[0],f[1]),{col:'#ffd36b'})})}else if(v.wv>sim.wave){AR||GFX60.som('jg_fase','activate');say(`Onda ${v.wv+1} de ${v.ws}`)}
        if(v.li<sim.lives){if(AR)AR.toca('derrete');else GFX60.som('jg_morte','mgLose');G.hitstop(90)}}
      sim.fr=v.f.map(f=>({x:f[0],y:f[1],k:clamp(num(f[2]),0,IB.FRUIT.length-1),got:!!f[3]}));
      sim.wave=num(v.wv);sim.waves=num(v.ws);sim.lives=num(v.li);sim.t=v.tm;sim.limit=num(v.lim);sim.why=String(v.why||'');sim.d={n:String(v.nm||'').slice(0,40)};
      S.fruits=num(v.fz);S.died=num(v.dd);
      sim.e=v.e.map(e=>({id:e[0],k:e[1],x:e[2],y:e[3],tx:e[4],ty:e[5],pr:clamp(num(e[6]),0,1),mv:!!e[7],dir:e[8]&3,brk:e[9]?1:0}));
      v.p.forEach((h,i)=>{
        const p=sim.p[i],host0={x:h[0],y:h[1],tx:h[2],ty:h[3],pr:clamp(num(h[4]),0,1),mv:!!h[5],dir:h[6]&3};
        const alive=!!h[7];
        p.br=num(h[11]);p.mk=num(h[12]);p.cg=num(h[13]);
        if(i!==myP){Object.assign(p,host0,{alive,inv:num(h[8]),gone:!!h[10]});return}
        if(fresh||h[9]!==p.tp||alive!==p.alive){Object.assign(p,host0,{tp:h[9],stack:[],held:[0,0,0,0],bq:0,turn:0});if(fresh){L.born.clear();keys.off()}}
        p.alive=alive;p.inv=num(h[8]);
      });
      events(sim);
    }
    function sendIn(force){
      if(!multi||host||!L.V)return;
      const p=S.sim.p[1],t=performance.now(),key=`${p.x},${p.y},${p.tx},${p.ty},${p.dir},${p.mv?1:0},${L.bn}`;
      const pending=L.bn>num(L.V.bn);
      if(!force&&(t-L.sentAt<60||(key===L.lastKey&&t-L.sentAt<(pending?150:250))))return;
      L.sentAt=t;L.lastKey=key;
      C.send('ib2i',{gid,n:++L.n,run:S.run,tp:p.tp,x:p.x,y:p.y,tx:p.tx,ty:p.ty,pr:Math.round(p.pr*100)/100,mv:p.mv?1:0,dir:p.dir,bn:L.bn,bat:L.bat});
    }
    function guestTick(){
      if(NOW()<C.t0||!L.V||MG.over)return;
      L.steps++;
      if(window.__ibFeed)window.__ibFeed(L.steps,inst);
      const sim=S.sim;
      if(S.ph!=='play')return;
      sim.t+=DT;
      /* entre um retrato e outro, quem anda continua andando */
      for(const e of sim.e)if(e.mv&&e.pr<1)e.pr=Math.min(1,e.pr+DT/(IB.ESPD[e.k]*1.1));
      const q=sim.p[0];if(q.mv&&q.pr<1)q.pr=Math.min(1,q.pr+DT/IB.SPEED);
      const p=sim.p[1];
      if(p.alive){
        IB.movePlayer(sim,1,inputs()[1],DT,false);keys.used();
        const want=sim.ev.find(e=>e.k==='wantblow');
        if(want&&L.bn<=num(L.V.bn)+1){L.bn=Math.max(L.bn,num(L.V.bn))+1;L.bat={x:p.x,y:p.y,d:want.dir};sendIn(true)}
        sim.ev=sim.ev.filter(e=>e.k!=='wantblow');events(sim);
      }
    }
    /* o anfitrião confere o passo da convidada: casas vizinhas, livres e no ritmo possível */
    function hostInput(m){
      if(!partner||m.from!==partner.u||m.gid!==gid||!Number.isFinite(m.n)||m.n<=L.lastN||(S.alone&&!S.quiet)||S.ph==='over')return;
      L.lastN=m.n;L.lastIn=performance.now();
      if(S.alone){partnerBack();return}
      const sim=S.sim,p=sim.p[1];
      if(Number.isInteger(m.bn)&&m.run!==S.run)L.bseen=Math.max(L.bseen,m.bn);
      if(m.run!==S.run||m.tp!==p.tp||S.ph!=='play'||!p.alive||NOW()<C.t0)return;
      if(![m.x,m.y,m.tx,m.ty].every(Number.isInteger)||Math.abs(m.tx-m.x)+Math.abs(m.ty-m.y)>1)return;
      const t=performance.now(),dt=L.acc?Math.min(1,(t-L.acc)/1000):.1;L.acc=t;
      /* crédito de casas: enche um pouco mais rápido que o passo e aceita um passo "fiado", para a
         oscilação normal da rede não devolver o boneco; a média continua limitada */
      L.cells=Math.min(4,L.cells+dt/IB.SPEED*1.4);
      const dist=reach(sim,p,m.x,m.y,m.tx,m.ty);
      if(dist<0||(dist>0&&dist>L.cells+1)){L.reject++;p.tp++;pub(true);return}
      L.cells-=dist;
      Object.assign(p,{x:m.x,y:m.y,tx:m.tx,ty:m.ty,mv:!!m.mv&&(m.tx!==m.x||m.ty!==m.y),pr:clamp(num(m.pr),0,.99),dir:m.dir&3});
      if(Number.isInteger(m.bn)&&m.bn>L.bseen){
        const b=m.bat;
        if(!b||b.x!==p.x||b.y!==p.y){if(m.bn>L.bseen)L.bseen=m.bn;return}
        if(p.cd>.02)return;
        L.bseen=m.bn;p.dir=b.d&3;p.cd=.12;IB.blow(sim,1);events(sim);pub(true);
      }
    }
    /* quantas casas novas o convidado andou desde o último passo aceito (-1: caminho impossível) */
    function reach(sim,p,x,y,tx,ty){
      const ok=(a,b)=>IB.walk(sim,a,b)||(a===p.x&&b===p.y)||(a===p.tx&&b===p.ty&&p.mv);
      if(!ok(x,y)||!ok(tx,ty))return-1;
      const head=p.mv?[p.tx,p.ty]:[p.x,p.y],goal=x===tx&&y===ty?[x,y]:[tx,ty];
      if(goal[0]===p.x&&goal[1]===p.y)return 0;
      const q=[[head[0],head[1],0]],seen=new Set([IB.idx(head[0],head[1])]);
      while(q.length){const[a,b,n]=q.shift();if(a===goal[0]&&b===goal[1])return n;if(n>=4)continue;
        for(let d=0;d<4;d++){const c=a+IB.DX[d],e=b+IB.DY[d];if(IB.inside(c,e)&&ok(c,e)&&!seen.has(IB.idx(c,e))){seen.add(IB.idx(c,e));q.push([c,e,n+1])}}}
      return-1;
    }
    function goneNow(){const p=S.sim.p[1];if(p){p.alive=false;p.resp=1e9;p.mv=false;p.gone=true}}
    /* quiet = só parou de responder (aba escondida, rede caída): pode voltar */
    function partnerLeft(quiet){
      if(!multi||!host||S.ph==='over')return;
      if(S.alone){if(!quiet)S.quiet=false;return}
      S.alone=true;S.quiet=!!quiet;goneNow();const n=partner?partner.n:'Seu par',que=quiet?' parou de responder':' saiu';
      say(n+que+': a partida segue só com você');toast(n+que+'. Você segue sozinho na arena.');pub(true);
    }
    /* volta pelo canto dela, com a proteção de quem renasce */
    function partnerBack(){
      const p=S.sim.p[1];S.alone=false;S.quiet=false;L.acc=0;L.cells=3;if(p){p.gone=false;p.resp=.4}
      say((partner?partner.n:'Seu par')+' voltou');pub(true);
    }

    /* a cada quadro: o anfitrião publica (e nota se a dupla sumiu), o convidado manda a posição */
    function net(){
      if(!multi||NOW()<C.t0)return;
      if(!host){sendIn(false);return}
      if(!S.alone&&S.ph!=='over'){if(!L.lastIn)L.lastIn=performance.now();else if(performance.now()-L.lastIn>IB_SILENT)partnerLeft(true)}
      pub(false);
    }

    /* ---------- tela ---------- */
    function draw(x){
      const now=performance.now(),still=G.reduced(),t=still?0:now/1000,sim=S.sim,S2=ICECELL;
      AR?.fase(S.ph);
      if(!AR?.cena(x,sim,{t,IB,still,cores:IBPC,born:L.born,jogando:S.ph==='play',meu:i=>local2||i===myP,
        nome:nP>1?(i,X,Y)=>shadowText(G,x,nameOf(i),X,Y,{size:14,min:9,col:IBPC[i][1]}):null})){
      G.draw(x,art.bg,IBW/2,IBH/2,{w:IBW,h:IBH});
      /* sombra de onde o sopro vai começar */
      sim.p.forEach((p,i)=>{if(!p.alive||p.mv||!(local2||i===myP))return;const a=p.x+IB.DX[p.dir],b=p.y+IB.DY[p.dir];if(!IB.inside(a,b))return;
        const c=sim.g[IB.idx(a,b)];if(c==='#')return;x.save();x.strokeStyle=c==='i'?'#ff7a1a':'#0d6fb8';x.lineWidth=3;x.setLineDash([7,5]);x.strokeRect(IBO+a*S2+5,IBO+b*S2+5,S2-10,S2-10);x.restore()});
      /* frutas (por baixo do gelo quando congeladas) */
      sim.fr.forEach((f,i)=>{if(f.got)return;const[X,Y]=mid(f.x,f.y),frozen=sim.g[IB.idx(f.x,f.y)]==='i',bob=still||frozen?0:Math.sin(t*3.4+i)*2.4;
        if(!frozen){G.shadow(x,X,Y+17,26,{alpha:.28});G.glow(x,X,Y+bob,28,'#ffd36b',.4)}
        G.draw(x,art.fruit[f.k],X,Y+bob,{w:40,h:40})});
      for(let y=0;y<IB.GH;y++)for(let c=0;c<IB.GW;c++){
        const k=sim.g[IB.idx(c,y)];if(k==='.')continue;const[X,Y]=mid(c,y);
        if(k==='#'){G.draw(x,art.wall,X,Y,{w:S2,h:S2});continue}
        const born=L.born.get(IB.idx(c,y)),grow=born&&!still?Math.min(1,(now-born)/130):1,s=.45+.55*grow;
        const frozen=sim.fr.some(f=>!f.got&&f.x===c&&f.y===y);
        G.draw(x,art.ice,X,Y,{w:S2*s,h:S2*s,alpha:frozen?.62:1});
      }
      /* inimigos */
      for(const e of sim.e){const[ex,ey]=IB.pos(e),[X,Y]=[IBO+ex*S2+24,IBO+ey*S2+24],bob=still?0:Math.sin(t*7+e.id*1.7)*2;
        const shake=e.brk>0&&!still?Math.sin(t*50)*2.5:0;
        G.shadow(x,X,Y+19,32,{alpha:.3});
        if(e.k==='g')G.glow(x,X,Y,34,'#cfe8ff',.7);
        G.draw(x,art.foe[e.k],X+shake,Y-2+bob,{w:46,h:46,flip:e.dir===3,alpha:e.k==='g'?.86:1});
        if(e.brk>0){const bx=IBO+(e.x+IB.DX[e.dir])*S2+24,by=IBO+(e.y+IB.DY[e.dir])*S2+24;x.strokeStyle='#8a4300';x.lineWidth=3;x.beginPath();x.moveTo(bx-14,by-12);x.lineTo(bx-2,by-2);x.lineTo(bx-9,by+5);x.lineTo(bx+3,by+15);x.moveTo(bx-2,by-2);x.lineTo(bx+13,by-7);x.stroke()}
      }
      /* jogadores */
      sim.p.forEach((p,i)=>{
        if(p.gone)return;
        /* derretido: fica só a poça até renascer */
        if(!p.alive){if(S.ph==='play'){const[X,Y]=mid(p.x,p.y);x.fillStyle=G.rgba(IBPC[i][0],.6);x.beginPath();x.ellipse(X,Y+16,20,7,0,0,7);x.fill()}return}
        const[px,py]=IB.pos(p),X=IBO+px*S2+24,Y=IBO+py*S2+24,bob=p.mv&&!still?-Math.abs(Math.sin(t*15))*4:0;
        G.shadow(x,X,Y+21,30,{alpha:.34});
        const blink=p.inv>0&&!still&&Math.floor(now/110)%2;
        if(p.inv>0){x.strokeStyle='#fff';x.lineWidth=2.5;x.beginPath();x.arc(X,Y,27,0,7);x.stroke()}
        G.draw(x,art.hero[i],X,Y-3+bob,{w:46,h:46,alpha:blink?.5:1});
        /* olhos olhando para onde vai o sopro */
        const ox=IB.DX[p.dir]*4,oy=IB.DY[p.dir]*3;
        if(p.dir!==0){[-6,6].forEach(dx=>{x.fillStyle='#fff';x.beginPath();x.ellipse(X+dx+ox*.6,Y-8+bob+oy,4.2,5,0,0,7);x.fill();x.fillStyle='#180a20';x.beginPath();x.arc(X+dx+ox,Y-7+bob+oy*1.3,2.3,0,7);x.fill()})}
        const ax=X+IB.DX[p.dir]*29,ay=Y+IB.DY[p.dir]*29+(p.dir===0?-3:0),a=Math.atan2(IB.DY[p.dir],IB.DX[p.dir]);
        x.save();x.translate(ax,ay);x.rotate(a);x.beginPath();x.moveTo(8,0);x.lineTo(-4,-8);x.lineTo(-4,8);x.closePath();x.fillStyle=IBPC[i][0];x.strokeStyle='#180a20';x.lineWidth=2.4;x.stroke();x.fill();x.restore();
        /* o nome aparece no começo e ao renascer, para não tapar a arena */
        if(nP>1&&(sim.t<8||p.inv>0))shadowText(G,x,nameOf(i),X,Y-34,{size:14,min:9,col:IBPC[i][1]});
      });
      }
      art.snow.draw(x,t);
      G.vignette(x,IBW,IBH,{a:.16});G.hud.frame(x,IBW,IBH,{acc:'#7fe3ff',a:.55});
      if(S.ph==='win')G.hud.banner(x,IBW,IBH,'Fase concluída',{sub:'Todas as frutas colhidas',acc:'#ffd36b',y:IBH*.46});
      else if(S.ph==='next')G.hud.banner(x,IBW,IBH,`Fase ${S.n} vencida`,{sub:'A próxima geada está chegando',acc:'#7fe3ff',y:IBH*.46});
      else if(S.ph==='lose')G.hud.banner(x,IBW,IBH,sim.why==='tempo'?'O tempo acabou':'Sem vidas',{acc:'#ff8fb1',y:IBH*.46});
      else if(multi&&!host&&!L.V&&NOW()>=C.t0)G.hud.banner(x,IBW,IBH,'Sincronizando a arena…',{acc:'#7fe3ff'});
      else if(L.msg&&now-L.msgAt<1900)G.hud.chip(x,IBW/2,IBO+22,{text:L.msg,al:'center',col:'#ffd36b',size:17,min:11});
      else if(NOW()>=C.t0&&!S.run&&sim.t<6&&mode==='camp'&&li===0){G.hud.chip(x,IBW/2,IBH*.64,{text:touch12()?'Botão grande: sopra e quebra o gelo':local2?'Espaço e Enter sopram e quebram gelo':'Espaço sopra e quebra o gelo',al:'center',col:'#7fe3ff',size:17,min:10.5})}
    }
    function hud(){
      const sim=S.sim,left=sim.limit-sim.t,rest=sim.fr.filter(f=>!f.got).length;
      C.hud(G.chips([{icon:'bandeira',label:mode==='inf'?'infinito':'fase',value:mode==='inf'?S.n:`${li+1}/${IB.LEVELS.length}`},{icon:'alvo',label:`onda ${Math.min(sim.wave+1,sim.waves)}/${sim.waves}`,value:`${rest} ${rest===1?'fruta':'frutas'}`},
        {icon:'coracao',label:'vidas',value:sim.lives,tone:sim.lives<=1?'bad':null},{icon:'relogio',value:mmss(left),tone:left<15?'bad':left<30?'warn':null},{icon:'estrela',label:'pontos',value:S.score}]));
    }

    const clock=fixedClock(()=>{if(host||!multi)hostTick();else guestTick()});
    inst={
      l9:'ice_breaker',gid:()=>gid,
      g60intro:{title:mode==='inf'?'Inverno sem fim':S.sim.d.n,sub:mode==='inf'?'Semente '+baseSeed:S.sim.d.sub,acc:'#7fe3ff'},
      st:()=>S,sim:()=>S.sim,local:()=>L,keys:()=>keys.set,me:()=>myP,seed:()=>baseSeed,
      run(n){for(let i=0;i<n&&!MG.over;i++){if(host||!multi)hostTick();else guestTick()}clock.hold();net();hud()},
      step(){
        if(NOW()<C.t0){clock.hold();hud();return}
        clock.run();net();hud();
      },
      draw,
      key(code,down){if(!down){keys.up(code);return}if(!MG.over)keys.down(code)},
      ptr(type){if(type==='down')document.activeElement?.blur?.()},
      msg(p){
        if(!multi)return;
        if(host){if(p.t==='ib2i')hostInput(p)}
        else if(p.t==='ib2s'&&p.from===C.room.host&&validSnap(p.s)&&p.s.n>L.seq){L.seq=p.s.n;applySnap(p.s)}
      },
      left(u){if(partner&&u===partner.u)partnerLeft(false)},
      reward(res){
        const out=res&&res.l9;if(!out||out.mode!==mode)return null;
        const got=[];let first=false;
        if(mode==='camp'){
          if(out.win){
            progress('ib',q=>{q.done=q.done||{};q.best=q.best||{};first=!q.done[li];q.done[li]=1;if(!q.best[li]||out.time<q.best[li])q.best[li]=out.time});
            if(li===0)got.push('ib_primeiro');
            if(IB.LEVELS.every((_,i)=>pg('ib').done?.[i]))got.push('ib_campanha');
            if(li>=5&&!out.died)got.push('ib_intacto');
            if(out.coop)got.push('ib_dupla');
          }
        }else{
          progress('ib',q=>{q.inf=Math.max(num(q.inf),out.cleared);q.infsc=Math.max(num(q.infsc),out.score)});
          if(out.cleared>=4)got.push('ib_infinito');
          if(out.cleared>=1&&out.coop)got.push('ib_dupla');
        }
        /* marcas dos sopros de quem está neste aparelho (em dupla no teclado, as duas) */
        const mine=S.sim.p.filter((_,i)=>local2||i===myP);
        if(mine.some(p=>p.br>=5))got.push('ib_estilhaco');
        if(mine.some(p=>p.mk>=7))got.push('ib_muralha');
        if(mine.some(p=>p.cg>0))got.push('ib_cela');
        if(got.length)progress('ib',q=>got.forEach(k=>q[k]=1));got.forEach(k=>C.achieve?.(k));
        const ob=mode==='inf'?Math.min(120,Math.round(out.cleared*8*gdMul38(C.gd)+out.fruits/6)):out.win?Math.min(90,Math.round((8+li*2)*gdMul38(C.gd))+(first?25:0)):Math.min(10,Math.round(out.fruits/3));
        return{ob,xp:Math.round(ob*.6),why:[mode==='inf'?plural(out.cleared,'fase','fases'):out.win?`fase ${li+1}`:'',first?'primeira vez':'',plural(out.fruits,'fruta','frutas')].filter(Boolean).join(' · ')};
      },
      next(){
        const out=MG.over?.l9;if(!out||mode==='inf')return null;
        if(out.win)return li<IB.LEVELS.length-1?{opt:{lv:String(li+1)},label:'Próxima fase'}:null;
        return{opt:{lv:String(li)},label:'Tentar de novo'};
      },
      end(){AR?.fim();alive?.stop();keys.stop()}
    };
    setTimeout(()=>{if(MG.g===inst)document.activeElement?.blur?.()},0);
    if(host&&multi){alive=keepAlive(inst,clock,()=>pub(false));pub(true)}
    return inst;
  }

  /* ===================================================================
     conquistas
     =================================================================== */
  const NEW=[
    ['ed_primeiro','🕯️','Aurora Partilhada','Complete o Templo da Aurora no Chama & Abismo.','ed'],
    ['ed_gemas','💠','Nada Ficou Para Trás','Complete um templo com todas as gemas.','ed'],
    ['ed_todos','🛕','Os Seis Santuários','Complete os 6 templos do Chama & Abismo.','ed'],
    ['ed_intocado','🪽','Passo Sem Falha','Complete um templo com todas as gemas e nenhuma queda.','ed'],
    ['ed_dupla','🫱','Duas Metades','Complete um templo com outra pessoa na mesa.','ed'],
    ['ed_ligeiro','🌠','Antes da Vela Apagar','Complete um templo com todas as gemas dentro do tempo ideal.','ed',1],
    ['ed_maos','🎹','Mão Dupla','Complete um templo sozinho no modo Duas mãos (WASD e setas).','ed',1],
    ['ed_teimoso','🧗','Teimosia Sagrada','Complete um templo depois de cair 3 vezes ou mais.','ed',1],
    ['ib_primeiro','🍨','Primeira Bola','Vença a primeira fase do Sorvete Quebrado.','ib'],
    ['ib_campanha','🏔️','Inverno Atravessado','Vença as 8 fases da campanha do Sorvete Quebrado.','ib'],
    ['ib_cela','🧊','Cela de Gelo','Cerque um Vagante ou um Caçador sem deixar saída.','ib'],
    ['ib_estilhaco','🔨','Efeito Cascata','Quebre 5 blocos ou mais com um só sopro.','ib'],
    ['ib_infinito','♾️','Geada Sem Fim','Vença 4 fases seguidas no modo Infinito.','ib'],
    ['ib_dupla','🥄','Duas Colheres','Vença uma fase do Sorvete Quebrado em dupla.','ib'],
    ['ib_intacto','🍦','Nem Uma Gota','Vença a fase 6 ou posterior sem derreter.','ib',1],
    ['ib_muralha','🧱','Grande Muralha','Erga 7 blocos ou mais com um só sopro.','ib',1],
  ];
  NEW.forEach(([id,ico,n,d,group,secret])=>{
    ACH[id]={ico,n,d,...(secret?{secret:true}:{})};REW20[id]=secret?50:30;
    PROG20[id]=id==='ed_todos'?()=>[Object.keys(pg('ed').done||{}).length,ED.LEVELS.length]:id==='ib_campanha'?()=>[Object.keys(pg('ib').done||{}).length,IB.LEVELS.length]:id==='ib_infinito'?()=>[Math.min(4,num(pg('ib').inf)),4]:()=>[num(pg(group)[id]),1];
  });

  /* ===================================================================
     rede, botões de toque e registro
     =================================================================== */
  ['ed2s','ed2i','ib2s','ib2i'].forEach(t=>MG_FAST.add(t));
  /* retrato de uma partida que este aparelho ainda não montou (perdeu o começo ou o Arcade
     estava carregando): monta agora, com a mesma semente e o mesmo instante do anfitrião */
  {const _on=mgOnMsg;mgOnMsg=function(p){
    try{
      const g=p&&WRAP_TYPES[p.t],r=MG.room;
      if(g&&r&&p.id===r.id&&r.g===g&&p.from===r.host&&r.host!==uid3()&&p.s&&p.ph!=='over'&&Number.isFinite(p.t0)&&MG.open){
        const cur=MG.g;
        if(!cur||cur.l9!==g||p.t0>cur.gid()){r.st='play';mgStartLocal(r,p.seed,p.t0)}
      }
    }catch(e){console.warn('[lote 9] retrato',e)}
    return _on.apply(this,arguments)}}
  /* no fim, o resultado ocupa o palco inteiro */
  {const _so=mgShowOver;mgShowOver=function(res){
    const out=_so.apply(this,arguments);
    try{const g=document.querySelector('#mgMain .mg-game.l9');if(g){g.classList.add('l9-over');document.activeElement?.blur?.();const m=$('mgMain');if(m)m.scrollTop=0;requestAnimationFrame(()=>{if(g.isConnected)mgFit()})}}catch(e){console.warn('[lote 9] fim',e)}
    return out}}
  {const _p=padHtml;padHtml=function(p){
    const b=(k,l,cls='',al)=>`<button type="button" class="mg-pb ${cls}" data-k="${k}" aria-label="${al||l}">${l}</button>`;
    if(p==='ed61')return`<div>${b('PadL','◀','','Andar à esquerda')}${b('PadR','▶','','Andar à direita')}</div><div>${b('PadZoom','⌕','','Aproximar ou ver o mapa inteiro')}${b('KeyR','↺','','Reiniciar templo')}${b('PadSwap','⇄','','Trocar de personagem')}${b('PadJ','⤒','wide','Pular')}</div>`;
    if(p==='ib61')return`<div>${b('KeyW','▲','','Cima')}${b('KeyA','◀','','Esquerda')}${b('KeyS','▼','','Baixo')}${b('KeyD','▶','','Direita')}</div><div>${b('Space','❄','wide','Soprar gelo')}</div>`;
    return _p.apply(this,arguments)}}

  const edBadge=i=>{const b=pg('ed').best?.[i];return b?`💎 ${num(b.g)}/${num(b.n)} · ${mmss(num(b.t))}`:''};
  defineArcadeGame('elemental_duo',{...GAMES12.elemental_duo,name:'Chama & Abismo',short:'Chama & Abismo',ico:'🔥',status:'ready',make:elemental,modes:['solo','pvp'],max:2,rec:true,unit:'pts',W:ED.W,H:ED.H,pad:'ed61',
    solo:'🎯 Solo',pvpLabel:'🤝 Co-op 2',
    desc:'Plataforma de quebra-cabeça em 6 templos: a Chama atravessa o fogo, o Abismo atravessa a água. Alavancas, botões, portões e plataformas, sozinho ou em dupla.',
    rule:'Chama morre na água, Abismo morre no fogo e o lodo do Vazio derruba os dois. As duas portas precisam ser alcançadas juntas. Uma queda recomeça o templo.',
    keys:'A/D ou setas andam · W, ↑ ou Espaço pulam · Tab troca · Z aproxima · R duas vezes reinicia',touch:'◀ ▶ andam · ⤒ pula · ⇄ troca · ⌕ aproxima',
    setup:{
      def:()=>({lv:String(edUnlocked()),c:'alt',h:'0'}),
      fields:o=>[{k:'lv',l:'Templo',opts:ED.LEVELS.map((l,i)=>({v:String(i),n:`${i+1}. ${l.n}`,d:l.sub,ico:pg('ed').done?.[i]?'✅':'🛕',lock:i>edUnlocked(),badge:edBadge(i)}))},
        ...(o._m==='solo'?[{k:'c',l:'Teclado e controle',opts:[{v:'alt',n:'Um de cada vez',ico:'⇄',d:'Tab (ou o botão) troca quem você controla.'},{v:'duo',n:'Duas mãos',ico:'🎹',d:'WASD move a Chama e as setas movem o Abismo, ao mesmo tempo.'}]}]
          :[{k:'h',l:'O anfitrião joga com',opts:[{v:'0',n:'Chama',ico:'🔥',d:'Quem entrar fica com o Abismo.'},{v:'1',n:'Abismo',ico:'🌀',d:'Quem entrar fica com a Chama.'}]}])],
      fix:o=>{o.lv=String(clamp(Math.floor(num(o.lv)),0,edUnlocked()));if(o.c!=='duo')o.c='alt';o.h=String(o.h)==='1'?'1':'0'},
      intro:o=>o._m==='solo'?'Sozinho, você conduz os dois.':'Cada pessoa controla um elemento.',
      sum:()=>'A dificuldade do jogo muda o tempo por templo (10, 8, 6 ou 4,5 min). No difícil há 8 tentativas e no pesadelo, 4. A física é a mesma em todas.'
    }});
  defineArcadeGame('ice_breaker',{...GAMES12.ice_breaker,name:'Sorvete Quebrado',short:'Sorvete',ico:'🍧',status:'ready',make:sorvete,modes:['solo','pvp'],max:2,rec:true,unit:'pts',W:IBW,H:IBH,pad:'ib61',
    solo:'🎯 Solo ou 2 no teclado',pvpLabel:'🤝 Co-op 2',
    desc:'Arena em grade: sopre uma fileira de gelo, quebre-a em cascata e colha as ondas de frutas fugindo dos inimigos. Campanha, Infinito e dupla.',
    rule:'Soprar diante de um espaço livre ergue gelo até o próximo obstáculo; diante de um bloco, quebra a fileira. Colha todas as ondas antes do tempo acabar. As vidas são da dupla.',
    keys:'WASD ou setas andam · Espaço sopra · Em dupla: WASD + Espaço e setas + Enter',touch:'Direcional anda · botão grande sopra',
    setup:{
      def:()=>({m:'camp',lv:String(ibUnlocked()),pl:'1',sd:'nova'}),
      fields:o=>[{k:'m',l:'Modo',opts:[{v:'camp',n:'Campanha',ico:'🏔',d:'8 fases, uma de cada vez.'},{v:'inf',n:'Infinito',ico:'♾',d:'Fases geradas por semente, cada vez mais difíceis.'}]},
        ...(o.m==='inf'?[{k:'sd',l:'Semente',opts:[{v:'nova',n:'Nova a cada partida',ico:'🎲'},{v:'dia',n:'Semente do dia',ico:'📅',d:'As mesmas fases para todo mundo hoje.'}]}]
          :[{k:'lv',l:'Fase',opts:IB.LEVELS.map((l,i)=>({v:String(i),n:`${i+1}. ${l.n}`,d:l.sub,ico:pg('ib').done?.[i]?'✅':'🍧',lock:i>ibUnlocked(),badge:pg('ib').best?.[i]?'⏱ '+mmss(pg('ib').best[i]):''}))}]),
        ...(o._m==='solo'?[{k:'pl',l:'Jogadores neste aparelho',opts:[{v:'1',n:'Um',ico:'🎯',d:'WASD ou setas.'},{v:'2',n:'Dois no mesmo teclado',ico:'👥',d:'WASD + Espaço e setas + Enter. Precisa de teclado.'}]}]:[])],
      fix:o=>{if(o.m!=='inf')o.m='camp';o.lv=String(clamp(Math.floor(num(o.lv)),0,ibUnlocked()));o.pl=String(o.pl)==='2'?'2':'1';if(o.sd!=='dia')o.sd='nova'},
      intro:o=>o._m==='solo'?'Sozinho ou em dupla no mesmo teclado.':'Dupla online na mesma arena.',
      sum:()=>'A dificuldade do jogo muda a rapidez dos inimigos, o tempo e as vidas (5, 4, 3 ou 2; em dupla, uma a mais).'
    }});

  T3.lote9={ed:ED,ib:IB,ach:NEW.map(a=>a[0])};
  console.info('[Tulpa] Arcade lote 9 carregado (Chama & Abismo e Sorvete Quebrado)');
})();
