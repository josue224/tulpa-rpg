/* ===================================================================
   TULPA · ARCADE · ⚓ FROTA TÁTICA (id: battletabs)
   Sob demanda (js/60d). IIFE, sem globais. Batalha naval em grade 8×8
   em que cada navio canaliza um Elemento ou Sub-elemento com recarga.
   Solo contra o Almirante Perseus (IA tática) ou PvP por convite. O
   anfitrião é a autoridade: guarda as duas frotas, valida cada ação e
   chama C.finish. O convidado só recebe a própria frota e as marcas
   públicas (a frota do anfitrião nunca viaja).
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcFrota)return;window.__arcFrota=true;
  const W=480,H=640,N=8,TAU=Math.PI*2;
  const EX=64,EY=46,ECS=44,OX=20,OY=428,OCS=24;
  const SH=[
    {k:'nat',n:'Corveta de Natureza',sz:2,cd:3,c:'#3fae5a',g:'🌿',ab:'Tiro Rápido',d:'1 tiro que não gasta o turno'},
    {k:'ver',n:'Barco da Verdade',sz:3,cd:3,c:'#e8b83c',g:'👁',ab:'Sonar 3×3',d:'Conta navios numa área 3×3'},
    {k:'sol',n:'Cruzador do Sol',sz:3,cd:4,c:'#ffc060',g:'☀',ab:'Raio em Cruz',d:'Atinge 5 casas em cruz'},
    {k:'ine',n:'Bombardeiro de Inexistência',sz:4,cd:5,c:'#8a6ad0',g:'◐',ab:'Linha do Vazio',d:'Atinge a linha ou coluna inteira'},
    {k:'pof',n:'Submarino de Pofenia',sz:3,cd:3,c:'#b58cf0',g:'▣',ab:'Ataque Furtivo',d:'2 tiros de uma vez em casas livres'}];
  /* ordens do Almirante: não dependem de um navio e têm recarga própria */
  const CM=[{k:'rad',n:'Varredura de Radar',t:'RADAR',cd:5,ini:0,c:'#4ee0a8',g:'📡',d:'Marca uma casa com navio sem gastar o turno'},
    {k:'sal',n:'Salva Pesada',t:'SALVA',cd:6,ini:3,c:'#ff7a4a',g:'💣',d:'Atinge um quadrado 2×2'}];
  const NEW=[['bt_cruz','☀️','Cruz Radiante','Atinja 3 casas de navio com um só Raio em Cruz.'],['bt_linha','🌑','Linha do Vazio','Atinja 3 casas de navio com uma Linha do Vazio.'],
    ['bt_mestre','⚓','Almirante do Véu','Vença o Almirante Perseus no Difícil da Frota Tática.'],['bt_perfeito','🛡️','Frota Intacta','Vença sem perder nenhum navio.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().bt||{};
  Object.assign(PROG20,{bt_cruz:()=>[pg().cruz?1:0,1],bt_linha:()=>[pg().linha?1:0,1],bt_mestre:()=>[pg().mestre?1:0,1],bt_perfeito:()=>[pg().perf?1:0,1]});
  const tally=f=>progPut38(q=>{q.bt=q.bt||{};f(q.bt)});
  S5.btPing=t=>{o5('sine',1320,t,.5,{to:1240,gain:.05,wet:.8});o5('sine',1320,t+.32,.4,{to:1240,gain:.018,wet:.9})};
  const rc=i=>[i>>3,i&7],ix=(r,c)=>r*8+c,inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
  function place(){const occ=new Set(),ships=[];
    for(const s of SH){for(let t=0;t<500;t++){const hz=Math.random()<.5,r=Math.floor(Math.random()*(hz?8:8-s.sz+1)),c=Math.floor(Math.random()*(hz?8-s.sz+1:8));
      const cells=[];for(let i=0;i<s.sz;i++)cells.push(hz?ix(r,c+i):ix(r+i,c));
      /* sem encostar em outro navio (nem na diagonal) */
      const bad=cells.some(q=>{const[a,b]=rc(q);for(let da=-1;da<=1;da++)for(let db=-1;db<=1;db++)if(inb(a+da,b+db)&&occ.has(ix(a+da,b+db)))return true;return false});
      if(!bad){cells.forEach(q=>occ.add(q));ships.push({k:s.k,cells});break}}}
    return ships}
  function area(ab,t,dir){const[r,c]=rc(t);
    if(ab==='sal'){const a=Math.min(r,6),b=Math.min(c,6);return[ix(a,b),ix(a,b+1),ix(a+1,b),ix(a+1,b+1)]}
    if(ab==='sol')return[[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(a=>inb(a[0],a[1])).map(a=>ix(a[0],a[1]));
    if(ab==='ver'){const o=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(inb(r+a,c+b))o.push(ix(r+a,c+b));return o}
    if(ab==='ine'){const o=[];for(let i=0;i<8;i++)o.push(dir?ix(i,c):ix(r,i));return o}
    return[t]}

  function frota(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#4aa3c8'});
    const o=C.room.opt||{},net=C.net,host=!net||C.host,me=C.me,pvp=net;
    const ids=pvp?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me)),foe=1-mySide;
    const diffN={facil:1,medio:2,dificil:3,pesadelo:4}[C.diff]||2;
    const info=u=>u==='~ai'?{n:'Almirante Perseus · '+(DIFF12[C.diff]||DIFF12.medio).n,c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const S={fl:[[],[]],m:[Array(64).fill(0),Array(64).fill(0)],sc:[{},{}],rad:[[],[]],cd:[[0,0,0,0,0,CM[0].ini,CM[1].ini],[0,0,0,0,0,CM[0].ini,CM[1].ini]],boom:[],sweep:0,turn:0,over:false,rw:null,last:null,
      ab:'basic',dir:0,pick:[],hover:-1,hint:'',hintT:0,aiAt:0,lost:0,again:false,shots:0,btn:[]};
    if(host){S.fl=[place(),place()];S.turn=0}
    const sunk=(side,ship)=>ship.cells.every(q=>S.m[side][q]>=2);
    const alive=(side,k)=>{const s=S.fl[side].find(q=>q.k===k);return!!s&&!sunk(side,s)};
    const shipsLeft=side=>S.nl?S.nl[side]:S.fl[side].filter(s=>!sunk(side,s)).length;
    function bcast(){if(!(net&&host))return;const g=S.fl[1];
      C.send('tstate',{k:'st',m:[S.m[0].join(''),S.m[1].join('')],sc:S.sc,rad:S.rad,cd:S.cd,turn:S.turn,over:S.over,again:S.again,last:S.last,nl:[shipsLeft(0),shipsLeft(1)],fl:g.map(s=>({k:s.k,c:s.cells}))})}
    function finish(win,why){if(S.over||!host)return;S.over=true;
      const youWon=win===mySide;
      if(youWon&&!pvp&&(C.diff==='dificil'||C.diff==='pesadelo')){tally(q=>{q.mestre=1});C.achieve?.('bt_mestre')}
      if(youWon&&S.lost===0){tally(q=>{q.perf=1});C.achieve?.('bt_perfeito')}
      S.rw={ob:Math.round((youWon?(pvp?25:16+diffN*4):4)*gdMul38(C.gd)),why:'Frota Tática'};
      const rows=ids.map((u,i)=>({u,n:info(u).n,c:info(u).c,s:shipsLeft(i),w:i===win}));
      bcast();C.finish({title:youWon?'⚓ Vitória no mar do Véu!':`⚓ ${info(ids[win]).n} venceu`,rows,unit:'navios',html:`<p>${esc(why)}</p>`})}
    function fire(def,t){const f=S.fl[def].find(s=>s.cells.includes(t));
      if(S.m[def][t]>=1)return 0;
      if(!f){S.m[def][t]=1;return 0}
      S.m[def][t]=2;if(sunk(def,f)){f.cells.forEach(q=>{S.m[def][q]=3});if(def===mySide)S.lost++}return 1}
    /* executa uma ação já validada */
    function exec(side,a){const def=1-side;let hits=0;const sh=SH.findIndex(s=>s.k===a.ab),cm=CM.findIndex(s=>s.k===a.ab);
      if(a.ab==='rad'){
        const pool=[];S.fl[def].forEach(s=>s.cells.forEach(q=>{if(S.m[def][q]===0&&!S.rad[def].includes(q))pool.push(q)}));
        if(pool.length){const q=pool[Math.floor(Math.random()*pool.length)];S.rad[def].push(q);if(side===mySide){S.hint='Radar: contato em '+'ABCDEFGH'[q&7]+((q>>3)+1)+'.';S.hintT=performance.now()+3500}}
        if(side===mySide){S.sweep=performance.now();fx5('btPing')}
        S.cd[side][SH.length+cm]=CM[cm].cd;S.aiAt=performance.now()+900;bcast();return}
      if(a.ab==='ver'){const cells=area('ver',a.cells[0]);let n=0;cells.forEach(q=>{if(S.fl[def].some(s=>s.cells.includes(q)&&S.m[def][q]<2))n++});S.sc[def][a.cells[0]]=n;if(side===mySide){S.hint=n?`Sonar: ${n} casa(s) de navio na área.`:'Sonar: águas vazias.';S.hintT=performance.now()+3500}}
      else{const cells=a.ab==='basic'||a.ab==='nat'||a.ab==='pof'?a.cells:area(a.ab,a.cells[0],a.dir);cells.forEach(q=>{hits+=fire(def,q)})}
      S.last={side,ab:a.ab,cells:a.cells.slice(),dir:a.dir|0,hits};
      if(cm>=0)S.cd[side][SH.length+cm]=CM[cm].cd+1;
      boom(side,a,hits);
      if(side===mySide){fx5(hits?'mgCoin':'click');if(a.ab==='sol'&&hits>=3){tally(q=>{q.cruz=1});C.achieve?.('bt_cruz')}if(a.ab==='ine'&&hits>=3){tally(q=>{q.linha=1});C.achieve?.('bt_linha')}}
      else fx5(hits?'fumble':'click');
      if(sh>=0&&a.ab!=='basic')S.cd[side][sh]=SH[sh].cd+1;
      if(!S.fl[def].some(s=>!sunk(def,s))){finish(side,'Todos os navios inimigos foram a pique.');return}
      if(a.ab==='nat'&&hits>=0&&!S.again){S.again=true;S.aiAt=performance.now()+700;bcast();return}
      S.again=false;S.cd[side]=S.cd[side].map(v=>Math.max(0,v-1));S.turn=def;S.aiAt=performance.now()+(pvp?0:900);bcast()}
    function valid(side,a){if(S.over||S.turn!==side||!a||typeof a.ab!=='string')return false;
      const cells=Array.isArray(a.cells)?a.cells.map(Number):[];if(cells.some(q=>!Number.isInteger(q)||q<0||q>63))return false;a.cells=cells;a.dir=a.dir?1:0;
      const unk=q=>S.m[1-side][q]===0;
      if(a.ab==='basic')return cells.length===1&&unk(cells[0]);
      const ci=CM.findIndex(s=>s.k===a.ab);
      if(ci>=0)return cells.length===1&&!S.again&&S.cd[side][SH.length+ci]<=0&&S.fl[side].some(f=>!sunk(side,f));
      const si=SH.findIndex(s=>s.k===a.ab);if(si<0||!alive(side,a.ab)||S.cd[side][si]>0)return false;
      if(S.again&&a.ab!=='basic')return false;
      if(a.ab==='pof')return cells.length===2&&cells[0]!==cells[1]&&cells.every(unk);
      if(a.ab==='nat')return cells.length===1&&unk(cells[0]);
      return cells.length===1}
    /* impacto na tela: explosão nos acertos, respingo na água */
    function boom(side,a,hits){
      const cells=a.ab==='basic'||a.ab==='nat'||a.ab==='pof'?a.cells:area(a.ab,a.cells[0],a.dir);if(a.ab==='ver'||a.ab==='rad')return;
      const mineShot=side===mySide;
      cells.forEach((q,k)=>{const[r,c]=rc(q),X=mineShot?EX+c*ECS+ECS/2:OX+c*OCS+OCS/2,Y=mineShot?EY+r*ECS+ECS/2:OY+r*OCS+OCS/2,hit=S.m[1-side][q]>=2;
        setTimeout(()=>{S.boom.push({X,Y,hit,t:performance.now(),r:mineShot?ECS:OCS});if(S.boom.length>20)S.boom.shift();
          GX.emit&&GX.emit(hit?'explosao':'brilho',X,Y,{col:hit?'#ff9a4a':'#bfe6ff',amount:hit?.7:.4})},k*70)});
      if(hits){const[r,c]=rc(cells.find(q=>S.m[1-side][q]>=2)??cells[0]);GX.impact&&GX.impact(mineShot?EX+c*ECS+ECS/2:OX+c*OCS+OCS/2,mineShot?EY+r*ECS+ECS/2:OY+r*OCS+OCS/2,{col:'#ff9a4a',force:Math.min(2,.6+hits*.35)});
        if(mineShot)GX.combo&&GX.combo(W/2,EY+30,{key:'bt',window:60000})}
      else if(mineShot)GX.comboBreak&&GX.comboBreak('bt');
    }
    /* ---------- IA do Almirante ---------- */
    function aiWeights(side){const def=1-side,M=S.m[def],w=Array(64).fill(0);
      for(let q=0;q<64;q++){if(M[q]!==0)continue;const[r,c]=rc(q);w[q]=1;if(diffN>=2&&(r+c)%2===0)w[q]+=1}
      S.rad[def].forEach(q=>{if(M[q]===0)w[q]+=30});
      for(let q=0;q<64;q++)if(M[q]===2){const[r,c]=rc(q);
        [[0,1],[0,-1],[1,0],[-1,0]].forEach(([a,b])=>{const rr=r+a,cc=c+b;if(!inb(rr,cc)||M[ix(rr,cc)]!==0)return;w[ix(rr,cc)]+=diffN>=2?9:5;
          if(diffN>=3&&inb(r-a,c-b)&&M[ix(r-a,c-b)]===2)w[ix(rr,cc)]+=10})}
      if(diffN>=3)Object.keys(S.sc[def]).forEach(k=>{const n=S.sc[def][k];area('ver',+k).forEach(q=>{if(M[q]===0)w[q]=n?w[q]+3*n:0})});
      return w}
    function aiAct(){const side=1,def=0,w=aiWeights(side);const M=S.m[def];
      const best=(arr)=>{let m=-1,pool=[];arr.forEach(([q,v])=>{if(v>m){m=v;pool=[q]}else if(v===m)pool.push(q)});return pool[Math.floor(Math.random()*pool.length)]};
      const unk=[];for(let q=0;q<64;q++)if(M[q]===0)unk.push(q);if(!unk.length)return;
      const ready=SH.filter((s,i)=>alive(side,s.k)&&S.cd[side][i]===0&&!S.again).map(s=>s.k);
      const hasHit=M.some(v=>v===2);
      const centerScore=ab=>{let bq=-1,bv=-1;for(let q=0;q<64;q++){const v=area(ab,q,0).reduce((s,x)=>s+(M[x]===0?w[x]:0),0);if(v>bv){bv=v;bq=q}}return[bq,bv]};
      let a=null;
      if(diffN>=2&&!S.again&&S.cd[side][5]<=0&&!hasHit){exec(side,{ab:'rad',cells:[0],dir:0});return}
      if(diffN>=2&&!S.again&&S.cd[side][6]<=0){const[q,v]=centerScore('sal');if(v>=(diffN>=3?10:6)&&Math.random()<.8){a={ab:'sal',cells:[q]};if(valid(side,a)){exec(side,a);return}a=null}}
      if(diffN>=2&&ready.length&&Math.random()<(diffN===2?.4:.85)){
        if(diffN>=3&&!hasHit&&ready.includes('ver')){const[q]=centerScore('ver');a={ab:'ver',cells:[q]}}
        else if(ready.includes('sol')){const[q,v]=centerScore('sol');if(v>=(diffN>=3?10:6))a={ab:'sol',cells:[q]}}
        if(!a&&ready.includes('ine')){let bq=-1,bv=-1,bd=0;for(let q=0;q<64;q++)for(let d=0;d<2;d++){const v=area('ine',q,d).reduce((s,x)=>s+(M[x]===0?w[x]:0),0);if(v>bv){bv=v;bq=q;bd=d}}if(bv>=(diffN>=3?14:10))a={ab:'ine',cells:[bq],dir:bd}}
        if(!a&&ready.includes('pof')&&unk.length>3){const q1=best(unk.map(q=>[q,w[q]]));const q2=best(unk.filter(q=>q!==q1).map(q=>[q,w[q]]));a={ab:'pof',cells:[q1,q2]}}
        if(!a&&ready.includes('nat')&&!S.again){a={ab:'nat',cells:[best(unk.map(q=>[q,w[q]]))]}}}
      if(!a){const q=diffN===1?unk[Math.floor(Math.random()*unk.length)]:best(unk.map(q=>[q,w[q]]));a={ab:'basic',cells:[q]}}
      if(valid(side,a))exec(side,a);else{const q=unk[0];exec(side,{ab:'basic',cells:[q],dir:0})}}
    /* ---------- entrada do jogador ---------- */
    function act(a){if(S.turn!==mySide||S.over)return;
      if(host){if(valid(mySide,a)){exec(mySide,a);S.pick=[]}}
      else if(valid(mySide,a)){C.send('tmove',{k:'act',ab:a.ab,cells:a.cells,dir:a.dir});S.pick=[];S.wait=true}}
    function hintMsg(t){S.hint=t;S.hintT=performance.now()+2000}
    function enemyCell(x,y){const c=Math.floor((x-EX)/ECS),r=Math.floor((y-EY)/ECS);return inb(r,c)&&x>=EX&&y>=EY?ix(r,c):-1}
    function click(x,y){if(S.over)return;
      for(const b of S.btn){if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){if(b.t==='dir'){S.dir^=1;return}if(b.t==='cm'){if(b.off){hintMsg(b.why);fx5('error')}else if(b.ab==='rad')radar();else{S.ab=S.ab==='sal'?'basic':'sal';S.pick=[];fx5('click')}return}if(b.t==='ab'){if(b.off){hintMsg(b.why);fx5('error');return}S.ab=b.ab;S.pick=[];fx5('click')}return}}
      const q=enemyCell(x,y);if(q<0)return;
      if(S.turn!==mySide){hintMsg('Aguarde a vez.');return}
      const M=S.m[foe];
      if(S.ab==='pof'){if(M[q]!==0){fx5('error');return}if(S.pick.includes(q)){S.pick=S.pick.filter(v=>v!==q);return}S.pick.push(q);if(S.pick.length===2)act({ab:'pof',cells:S.pick.slice(),dir:0});return}
      if((S.ab==='basic'||S.ab==='nat')&&M[q]!==0){hintMsg('Casa já revelada.');fx5('error');return}
      act({ab:S.ab,cells:[q],dir:S.dir});if(S.ab!=='basic'&&S.ab!=='nat'&&S.ab!=='pof')S.ab='basic'}
    function radar(){if(S.over||S.turn!==mySide)return hintMsg('Aguarde a vez.');if(S.again)return hintMsg('Depois do Tiro Rápido só vale tiro comum.');
      if(S.cd[mySide][5]>0)return hintMsg('Radar em recarga: '+S.cd[mySide][5]+' turno(s).');act({ab:'rad',cells:[0],dir:0})}
    function btnRects(){const b=[];SH.forEach((s,i)=>{const mine=S.fl[mySide].some(f=>f.k===s.k);const al=alive(mySide,s.k)&&mine,cd=S.cd[mySide][i];
      let off=false,why='';if(!al){off=true;why='Navio afundado: habilidade perdida.'}else if(cd>0){off=true;why=`Recarga: ${cd} turno(s).`}else if(S.again){off=true;why='Depois do Tiro Rápido só vale tiro comum.'}
      b.push({t:'ab',ab:s.k,x:236,y:OY+i*34+36,w:236,h:31,off,why,s,cd,al})});
      b.push({t:'ab',ab:'basic',x:236,y:OY,w:112,h:31,off:false,why:'',s:null});
      CM.forEach((m,i)=>{const cd=S.cd[mySide][5+i],off=cd>0||S.again;b.push({t:'cm',ab:m.k,x:422,y:EY+i*96,w:54,h:88,off,why:cd>0?`Recarga: ${cd} turno(s).`:'Depois do Tiro Rápido só vale tiro comum.',m,cd})});
      b.push({t:'dir',x:356,y:OY,w:116,h:31});return b}
    return{
      g60intro:{title:'Frota Tática',sub:'Cada navio canaliza um Elemento',acc:'#4aa3c8'},
      state:()=>S,reward:()=>S.rw,
      next(){return net?null:{opt:o,label:'Nova batalha'}},
      key(code,down){if(!down)return;if(code==='Escape')S.pick=[];const n={Digit1:'basic',Digit2:'nat',Digit3:'ver',Digit4:'sol',Digit5:'ine',Digit6:'pof'}[code];if(n){const b=S.btn.find(q=>q.ab===n);if(b&&!b.off){S.ab=n;S.pick=[]}}
        if(code==='Digit7')radar();if(code==='Digit8'){if(S.cd[mySide][6]<=0&&!S.again){S.ab='sal';S.pick=[]}else hintMsg('Salva em recarga.')}if(code==='KeyR')S.dir^=1},
      ptr(t,x,y){if(t==='down')click(x,y);else if(t==='move')S.hover=enemyCell(x,y)},
      step(){
        S.btn=btnRects();
        if(host&&net&&performance.now()>(S.bt||0)){S.bt=performance.now()+2000;bcast()}
        if(host&&!pvp&&S.turn===1&&!S.over&&performance.now()>S.aiAt)aiAct();
        const mine=S.turn===mySide;
        C.hud(GX.chips([{icon:'olho',label:'Vez de',value:S.over?'—':mine?'Você':info(ids[S.turn]).n.split(' · ')[0],tone:mine&&!S.over?'ok':null},{icon:'escudo',label:'Seus navios',value:shipsLeft(mySide)},{icon:'caveira',label:'Do rival',value:shipsLeft(foe)}]))},
      msg(p){
        if(host&&p.t==='tmove'&&p.k==='act'&&pvp){const side=ids.indexOf(p.from);if(side!==1)return;const a={ab:String(p.ab),cells:p.cells,dir:p.dir};if(valid(1,a))exec(1,a);else bcast()}
        if(!host&&p.t==='tstate'&&p.k==='st'&&p.from===C.room.host){
          const m0=String(p.m&&p.m[0]||'').split('').map(Number),m1=String(p.m&&p.m[1]||'').split('').map(Number);if(m0.length!==64||m1.length!==64)return;
          const had=S.m[0].concat(S.m[1]).filter(Boolean).length;S.m=[m0,m1];S.sc=[p.sc&&p.sc[0]||{},p.sc&&p.sc[1]||{}];S.cd=[(p.cd&&p.cd[0]||[]).map(Number),(p.cd&&p.cd[1]||[]).map(Number)];
          S.fl[1]=(Array.isArray(p.fl)?p.fl:[]).map(s=>({k:String(s.k),cells:(s.c||[]).map(Number)}));
          S.rad=[0,1].map(i=>(p.rad&&Array.isArray(p.rad[i])?p.rad[i]:[]).map(Number).filter(q=>q>=0&&q<64).slice(0,32));
          const old=S.turn;S.turn=p.turn===1?1:0;S.again=!!p.again;S.last=p.last||null;S.nl=Array.isArray(p.nl)?p.nl.map(Number):null;S.wait=false;S.over=!!p.over;
          const now=m0.concat(m1).filter(Boolean).length;if(now>had)fx5('click');
          const L=S.last;if(L&&now>had&&Array.isArray(L.cells))boom(L.side===1?1:0,{ab:String(L.ab),cells:L.cells.map(Number),dir:L.dir|0},L.hits|0);void old
          if(S.turn===mySide&&!S.over&&!S.again)S.ab='basic'}},
      left(u){if(!host||S.over||!pvp)return;const i=ids.indexOf(u);if(i>=0)finish(1-i,'O adversário saiu da mesa.')},
      draw(x){
        const now=performance.now();
        const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b1d2e');bg.addColorStop(1,'#071018');x.fillStyle=bg;x.fillRect(0,0,W,H);
        const mine=S.turn===mySide&&!S.over;
        GX.hud.text(x,S.over?'Batalha encerrada':mine?(S.again?'Tiro Rápido: atire de novo!':'Sua vez: escolha a habilidade e a casa'):'Vez do rival…',W/2,22,{size:15,al:'center',col:mine?'#ffd36b':'#9fb8c8',max:W-30});
        /* tabuleiro inimigo */
        const M=S.m[foe],SCf=S.sc[foe];
        x.fillStyle='#0f3a55';x.fillRect(EX,EY,ECS*N,ECS*N);
        for(let r=0;r<N;r++)for(let c=0;c<N;c++){const X=EX+c*ECS,Y=EY+r*ECS,q=ix(r,c);x.fillStyle=(r+c)%2?'#12476a':'#0f3f5f';x.fillRect(X,Y,ECS,ECS);x.strokeStyle='rgba(120,190,230,.25)';x.strokeRect(X+.5,Y+.5,ECS-1,ECS-1);
          const v=M[q];
          if(v===1){x.fillStyle='rgba(200,230,255,.55)';x.beginPath();x.arc(X+ECS/2,Y+ECS/2,5,0,TAU);x.fill()}
          else if(v>=2){x.fillStyle=v===3?'#5a1a1a':'#8a2a1a';x.fillRect(X+4,Y+4,ECS-8,ECS-8);x.strokeStyle=v===3?'#ff6a4a':'#ffb347';x.lineWidth=3;x.beginPath();x.moveTo(X+10,Y+10);x.lineTo(X+ECS-10,Y+ECS-10);x.moveTo(X+ECS-10,Y+10);x.lineTo(X+10,Y+ECS-10);x.stroke()}}
        Object.keys(SCf).forEach(k=>{const[r,c]=rc(+k);x.strokeStyle='#e8b83c';x.lineWidth=2;x.setLineDash([5,4]);x.strokeRect(EX+(c-1)*ECS+2,EY+(r-1)*ECS+2,ECS*3-4,ECS*3-4);x.setLineDash([]);
          const X=EX+c*ECS+ECS/2,Y=EY+r*ECS+ECS/2;GX.hud.text(x,String(SCf[k]),X,Y,{size:20,al:'center',col:'#ffd36b',w:900,stroke:true})});
        x.lineWidth=1;
        /* contatos do radar e a varredura */
        S.rad[foe].forEach(q=>{if(M[q]!==0)return;const[r,c]=rc(q),X=EX+c*ECS+ECS/2,Y=EY+r*ECS+ECS/2,p=GX.reduced&&GX.reduced()?0:(now/600)%1;x.strokeStyle='#4ee0a8';x.lineWidth=2;x.beginPath();x.arc(X,Y,7,0,TAU);x.stroke();x.globalAlpha=1-p;x.beginPath();x.arc(X,Y,7+p*14,0,TAU);x.stroke();x.globalAlpha=1});
        if(S.sweep&&now-S.sweep<1100&&!(GX.reduced&&GX.reduced())){const a=(now-S.sweep)/1100*TAU,cx=EX+ECS*N/2,cy=EY+ECS*N/2;x.save();x.beginPath();x.rect(EX,EY,ECS*N,ECS*N);x.clip();
          for(let i=0;i<10;i++){x.strokeStyle='rgba(78,224,168,'+(.7-i*.065)+')';x.lineWidth=4;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a-i*.07)*260,cy+Math.sin(a-i*.07)*260);x.stroke()}x.restore()}
        x.lineWidth=1;
        /* pré-visualização */
        if(mine&&S.hover>=0&&M[S.hover]!==undefined){const ab=S.ab;let cells=[];
          if(ab==='pof')cells=S.pick.concat(S.pick.length<2?[S.hover]:[]);else cells=area(ab,S.hover,S.dir);
          const col=(SH.find(s=>s.k===ab)||CM.find(s=>s.k===ab)||{c:'#ffffff'}).c;
          cells.forEach(q=>{const[r,c]=rc(q);x.fillStyle=GX.rgba?GX.rgba(col,.35):'rgba(255,255,255,.3)';x.fillRect(EX+c*ECS+1,EY+r*ECS+1,ECS-2,ECS-2)})}
        S.pick.forEach(q=>{const[r,c]=rc(q);x.strokeStyle='#b58cf0';x.lineWidth=3;x.strokeRect(EX+c*ECS+3,EY+r*ECS+3,ECS-6,ECS-6)});x.lineWidth=1;
        for(let i=0;i<N;i++){GX.hud.text(x,'ABCDEFGH'[i],EX+i*ECS+ECS/2,EY-8,{size:11,al:'center',col:'#9fb8c8'});GX.hud.text(x,String(i+1),EX-12,EY+i*ECS+ECS/2,{size:11,al:'center',col:'#9fb8c8'})}
        GX.hud.text(x,'Águas do rival',EX+ECS*N/2,EY+ECS*N+14,{size:12,al:'center',col:'#9fb8c8'});
        /* meu tabuleiro */
        const MM=S.m[mySide];x.fillStyle='#0f3a55';x.fillRect(OX,OY,OCS*N,OCS*N);
        for(let r=0;r<N;r++)for(let c=0;c<N;c++){x.fillStyle=(r+c)%2?'#12476a':'#0f3f5f';x.fillRect(OX+c*OCS,OY+r*OCS,OCS,OCS)}
        S.fl[mySide].forEach(s=>{const sp=SH.find(z=>z.k===s.k);s.cells.forEach(q=>{const[r,c]=rc(q);x.fillStyle=MM[q]>=2?'#3a2a2a':sp.c;x.fillRect(OX+c*OCS+2,OY+r*OCS+2,OCS-4,OCS-4);x.fillStyle='rgba(0,0,0,.35)';x.font='12px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';if(MM[q]<2){x.fillStyle='#10102a';x.fillText(sp.g,OX+c*OCS+OCS/2,OY+r*OCS+OCS/2+1)}})});
        for(let q=0;q<64;q++){const v=MM[q];if(!v)continue;const[r,c]=rc(q),X=OX+c*OCS,Y=OY+r*OCS;if(v===1){x.fillStyle='rgba(200,230,255,.6)';x.beginPath();x.arc(X+OCS/2,Y+OCS/2,3,0,TAU);x.fill()}else{x.strokeStyle='#ff7a4a';x.lineWidth=2.5;x.beginPath();x.moveTo(X+5,Y+5);x.lineTo(X+OCS-5,Y+OCS-5);x.moveTo(X+OCS-5,Y+5);x.lineTo(X+5,Y+OCS-5);x.stroke()}}
        x.lineWidth=1;x.strokeStyle='rgba(120,190,230,.3)';x.strokeRect(OX+.5,OY+.5,OCS*N-1,OCS*N-1);
        GX.hud.text(x,'Sua frota',OX+OCS*N/2,OY+OCS*N+14,{size:12,al:'center',col:'#9fb8c8'});
        /* botões */
        S.boom=S.boom.filter(b=>now-b.t<500);
        S.boom.forEach(b=>{const k=(now-b.t)/500;x.strokeStyle=b.hit?'rgba(255,154,74,'+(1-k)+')':'rgba(190,230,255,'+(1-k)+')';x.lineWidth=3;x.beginPath();x.arc(b.X,b.Y,b.r*(.15+k*.6),0,TAU);x.stroke()});
        x.lineWidth=1;
        S.btn.forEach(b=>{if(b.t==='cm'){const sel=S.ab===b.ab;x.globalAlpha=b.off?.5:1;x.fillStyle=sel?GX.shade(b.m.c,-.55):'#14202e';rr21(x,b.x,b.y,b.w,b.h,9);x.fill();x.strokeStyle=sel?'#fff':b.m.c;x.lineWidth=sel?3:2;x.stroke();
            x.font='24px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(b.m.g,b.x+b.w/2,b.y+28);
            GX.hud.text(x,b.m.t,b.x+b.w/2,b.y+56,{size:10,al:'center',col:'#fff',w:800,max:b.w-4});GX.hud.text(x,b.cd>0?'em '+b.cd:b.ab==='rad'?'7':'8',b.x+b.w/2,b.y+73,{size:10,al:'center',col:b.cd>0?'#ff9a8a':'#b8c8d8'});x.globalAlpha=1;return}
          if(b.t==='dir'){const on=S.ab==='ine';x.fillStyle=on?'#2a3a58':'#1a2433';rr21(x,b.x,b.y,b.w,b.h,8);x.fill();x.strokeStyle=on?'#8a6ad0':'#3a4a60';x.lineWidth=2;x.stroke();GX.hud.text(x,S.dir?'↕ Coluna (R)':'↔ Linha (R)',b.x+b.w/2,b.y+b.h/2,{size:12,al:'center',col:on?'#e8e2f4':'#8090a0',max:b.w-8});return}
          const sel=S.ab===b.ab,basic=!b.s;const col=basic?'#8fb8d8':b.s.c;
          x.globalAlpha=b.off?.45:1;x.fillStyle=sel?GX.shade(col,-.55):'#14202e';rr21(x,b.x,b.y,b.w,b.h,8);x.fill();x.strokeStyle=sel?col:'#3a4a60';x.lineWidth=sel?3:2;x.stroke();
          GX.hud.text(x,basic?'1 · Tiro comum':`${b.s.g} ${b.s.ab}`,b.x+8,b.y+11,{size:12,col:'#f2ecff',w:700,max:b.w-52});
          if(!basic)GX.hud.text(x,!b.al?'afundado':b.cd>0?`recarga ${b.cd}`:b.s.d,b.x+8,b.y+24,{size:9.5,col:b.cd>0||!b.al?'#ff9a8a':'#b8c8d8',max:b.w-16});x.globalAlpha=1;
          if(!basic){GX.hud.text(x,String(SH.indexOf(b.s)+2),b.x+b.w-12,b.y+11,{size:11,al:'right',col:'#8090a0'})}});
        if(performance.now()<S.hintT)GX.hud.text(x,S.hint,W/2,H-8,{size:12,al:'center',col:'#ffd36b',max:W-24,stroke:true});
        else GX.hud.text(x,S.last?lastTxt():'Afunde os 5 navios inimigos antes que afundem os seus.',W/2,H-8,{size:11,al:'center',col:'#9fb8c8',max:W-24});
        GX.vignette&&GX.vignette(x,W,H,{a:.35});
        function lastTxt(){const L=S.last,who=L.side===mySide?'Você':'O rival',s=SH.find(z=>z.k===L.ab)||(L.ab==='sal'?{ab:'Salva Pesada'}:null);return `${who} usou ${s?s.ab:'Tiro comum'}${L.ab==='ver'?'':L.hits?` — ${L.hits} acerto(s)!`:' — água.'}`}
      }};
  }
  defineArcadeGame('battletabs',{name:'Frota Tática',short:'Frota',ico:'⚓',status:'ready',make:frota,modes:['ai','pvp'],max:2,rec:false,unit:'vitória',W,H,pad:'',
    desc:'Batalha naval 8×8 em que cada navio canaliza um Elemento: sonar da Verdade, raio em cruz do Sol, linha do Vazio, ataque furtivo duplo de Pofenia e tiro rápido da Natureza.',
    rule:'O Almirante também tem a Varredura de Radar (marca um navio, sem gastar o turno) e a Salva Pesada (2×2), ambas com recarga. Cada jogador esconde 5 navios. Na sua vez, use um tiro comum ou a habilidade de um navio vivo (todas têm recarga). Navio afundado perde a habilidade. Vence quem afundar a frota inimiga primeiro.',
    keys:'Clique na habilidade (ou 1–6; 7 radar, 8 salva) e na casa inimiga · R alterna linha/coluna · Esc cancela',touch:'Toque na habilidade e na casa inimiga',
    setup:{def:()=>({}),intro:o=>o._m==='pvp'?'Frotas sorteadas pelo anfitrião; cada lado vê só a própria.':'O Almirante Perseus comanda a outra frota. Escolha a dificuldade.',fields:()=>[],sum:()=>'A dificuldade muda a pontaria e o uso de habilidades do Almirante.'}});
  console.info('[Tulpa] Frota Tática carregada');
})();
