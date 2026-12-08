/* ===================================================================
   TULPA · ARCADE · 🚢 FROTA TÁTICA
   Batalha naval em que cada navio tem uma habilidade com recarga: Sonar
   (revela 3×3), Cruzador (tiro em cruz), Bombardeiro (linha de 4) e
   Submarino (dois disparos). Afundou o navio, a habilidade vai junto.
   Contra o Perseus ou 1v1 por convite. As frotas ficam só no anfitrião.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3?.j8||T3.j8.logic.frota)return;
  const J=T3.j8,{clamp}=J;
  const N=9,CELLS=N*N,LETRAS='ABCDEFGHI';
  const SHIPS={
    sonar:{n:'Barco Sonar',s:2,ab:'Sonar',ico:'📡',cd:3,d:'revela uma área 3×3',c:'#6fd6c8'},
    cruzador:{n:'Cruzador',s:3,ab:'Cruz',ico:'✚',cd:4,d:'tiro em cruz (5 casas)',c:'#ffb35c'},
    bombardeiro:{n:'Bombardeiro',s:4,ab:'Linha',ico:'☄️',cd:4,d:'4 casas em linha',c:'#ff7b8f'},
    submarino:{n:'Submarino',s:3,ab:'Duplo',ico:'🎯',cd:3,d:'dois disparos',c:'#a89bff'}
  };
  const ORDEM=['bombardeiro','cruzador','submarino','sonar'];
  const nome=i=>LETRAS[i%N]+(1+(i/N|0));
  function casas(i,s,h){const x=i%N,y=i/N|0;if(h?x+s>N:y+s>N)return null;return Array.from({length:s},(_,k)=>i+k*(h?1:N))}
  function monta(lista){
    if(!Array.isArray(lista)||lista.length!==ORDEM.length)return null;
    const usado=new Set(),vistos=new Set(),f=[];
    for(const q of lista){
      const d=q&&SHIPS[q.k];if(!d||vistos.has(q.k)||!Number.isInteger(q.i)||q.i<0||q.i>=CELLS)return null;
      const c=casas(q.i,d.s,!!q.h);if(!c||c.some(v=>usado.has(v)))return null;
      c.forEach(v=>usado.add(v));vistos.add(q.k);f.push({k:q.k,i:q.i,h:!!q.h,cells:c});
    }
    return f;
  }
  function sorteia(rnd=Math.random,base=[]){
    for(;;){
      const l=base.slice();let ok=true;
      for(const k of ORDEM){
        if(l.some(q=>q.k===k))continue;let posto=false;
        for(let t=0;t<200&&!posto;t++){const q={k,i:rnd()*CELLS|0,h:rnd()<.5},c=casas(q.i,SHIPS[k].s,q.h);if(c&&!l.some(o=>casas(o.i,SHIPS[o.k].s,o.h).some(v=>c.includes(v)))){l.push(q);posto=true}}
        if(!posto){ok=false;break}
      }
      if(ok)return l;
      base=[];
    }
  }
  const area3=i=>{const x=i%N,y=i/N|0,r=[];for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(x+a>=0&&x+a<N&&y+b>=0&&y+b<N)r.push((y+b)*N+x+a);return r};
  const cruz=i=>{const x=i%N,y=i/N|0,r=[i];[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{if(x+a>=0&&x+a<N&&y+b>=0&&y+b<N)r.push((y+b)*N+x+a)});return r};
  const linha=(i,h)=>{let x=i%N,y=i/N|0;if(h)x=Math.min(x,N-4);else y=Math.min(y,N-4);return casas(y*N+x,4,h)};
  /* casas atingidas por uma ação; null quando a ação não existe */
  function alvo(a){
    const ok=v=>Number.isInteger(v)&&v>=0&&v<CELLS;
    if(!ok(a.i))return null;
    if(a.a==='shot')return[a.i];
    if(a.a==='sonar')return area3(a.i);
    if(a.a==='cruzador')return cruz(a.i);
    if(a.a==='bombardeiro')return linha(a.i,!!a.h);
    if(a.a==='submarino')return ok(a.j)&&a.j!==a.i?[a.i,a.j]:null;
    return null;
  }

  function novo(){
    return{phase:'place',turn:0,n:0,winner:-1,why:'',fleet:[null,null],
      marks:[new Array(CELLS).fill(0),new Array(CELLS).fill(0)],  /* marks[s]: o que já caiu no mar do lado s */
      cd:[{},{}],sunk:[[],[]],sonar:[{},{}],last:null,log:[]};
  }
  const vivo=(S,s,k)=>!S.sunk[s].some(q=>q.k===k);
  function posiciona(S,s,lista){
    if(S.phase!=='place'||S.fleet[s])return false;
    const f=monta(lista);if(!f)return false;
    S.fleet[s]=f;if(S.fleet[0]&&S.fleet[1])S.phase='play';S.n++;return true;
  }
  function age(S,s,a){
    if(S.phase!=='play'||S.turn!==s)return false;
    const e=1-s,cells=alvo(a);if(!cells)return false;
    if(a.a!=='shot'&&(!SHIPS[a.a]||!vivo(S,s,a.a)||(S.cd[s][a.a]||0)>0))return false;
    const m=S.marks[e];
    if((a.a==='shot'&&m[a.i])||(a.a==='submarino'&&(m[a.i]||m[a.j]))||(a.a!=='sonar'&&cells.every(c=>m[c])))return false;
    for(const k in S.cd[s])if(S.cd[s][k]>0)S.cd[s][k]--;
    if(a.a!=='shot')S.cd[s][a.a]=SHIPS[a.a].cd;
    let hits=0,novos=[],txt;
    if(a.a==='sonar'){
      let achou=0;for(const c of cells){const tem=S.fleet[e].some(q=>q.cells.includes(c));S.sonar[s][c]=tem?1:0;if(tem&&!m[c])achou++}
      txt='📡 sonar em '+nome(a.i);S.last={by:s,t:'sonar',cells,hits:0,achou};
    }else{
      for(const c of cells){if(m[c])continue;const q=S.fleet[e].find(q=>q.cells.includes(c));m[c]=q?2:1;if(q)hits++}
      for(const q of S.fleet[e])if(vivo(S,e,q.k)&&q.cells.every(c=>m[c]>1)){q.cells.forEach(c=>m[c]=3);S.sunk[e].push({k:q.k,cells:q.cells});novos.push(q.k)}
      txt=(a.a==='shot'?'💥 '+nome(a.i):SHIPS[a.a].ico+' '+SHIPS[a.a].ab+' em '+nome(a.i))+' · '+(novos.length?'afundou '+novos.map(k=>SHIPS[k].n).join(' e ')+'!':hits?hits+' acerto(s)':'água');
      S.last={by:s,t:a.a,cells,hits,afundou:novos.length};
    }
    S.log.push([s,txt]);if(S.log.length>5)S.log.shift();
    S.n++;
    if(S.sunk[e].length===ORDEM.length){S.phase='over';S.winner=s;S.why='frota inimiga no fundo'}
    else S.turn=e;
    return true;
  }
  /* o Perseus só usa o que um jogador veria: marcas, navios afundados e o próprio sonar */
  function calor(S,s){
    const e=1-s,m=S.marks[e],son=S.sonar[s],h=new Array(CELLS).fill(0);
    const resta=ORDEM.filter(k=>vivo(S,e,k));
    for(const k of resta)for(let i=0;i<CELLS;i++)for(const hor of[true,false]){
      const c=casas(i,SHIPS[k].s,hor);if(!c||c.some(v=>m[v]===1||m[v]===3||son[v]===0))continue;
      const peso=1+c.filter(v=>m[v]===2).length*14+c.filter(v=>son[v]===1&&!m[v]).length*9;
      c.forEach(v=>{if(!m[v])h[v]+=peso});
    }
    const tot=h.reduce((a,b)=>a+b,0)||1,alv=resta.reduce((a,k)=>a+SHIPS[k].s,0);
    return h.map((v,i)=>m[i]?0:son[i]===1?1:Math.min(.97,v/tot*alv));
  }
  function ia(S,s,nivel,rnd=Math.random){
    const e=1-s,m=S.marks[e],livres=[];for(let i=0;i<CELLS;i++)if(!m[i])livres.push(i);
    const h=calor(S,s),ru=[.5,.12,.03,0][nivel],v=h.map(p=>p+rnd()*ru);
    const ord=livres.slice().sort((a,b)=>v[b]-v[a]);
    const feridas=m.some(q=>q===2);
    if(nivel===0){
      let i=livres[rnd()*livres.length|0];
      if(feridas&&rnd()<.55){const viz=livres.filter(c=>cruz(c).some(q=>m[q]===2));if(viz.length)i=viz[rnd()*viz.length|0]}
      const k=ORDEM.filter(k=>k!=='submarino'&&k!=='sonar'&&vivo(S,s,k)&&!(S.cd[s][k]>0));
      if(k.length&&rnd()<.2)return{a:k[0],i,h:rnd()<.5};
      return{a:'shot',i};
    }
    const soma=c=>c.reduce((a,q)=>a+(m[q]?0:v[q]),0);
    let best={a:'shot',i:ord[0]},bv=v[ord[0]]*1.15;
    const pode=k=>vivo(S,s,k)&&!(S.cd[s][k]>0);
    const tenta=(a,val)=>{if(val>bv){bv=val;best=a}};
    if(pode('cruzador'))for(let i=0;i<CELLS;i++)tenta({a:'cruzador',i},soma(cruz(i)));
    if(pode('bombardeiro'))for(let i=0;i<CELLS;i++)for(const hor of[true,false])tenta({a:'bombardeiro',i,h:hor},soma(linha(i,hor)));
    if(pode('submarino')&&ord.length>1)tenta({a:'submarino',i:ord[0],j:ord[1]},v[ord[0]]+v[ord[1]]);
    if(pode('sonar')&&!feridas)for(let i=0;i<CELLS;i++){const c=area3(i).filter(q=>!m[q]&&S.sonar[s][q]===undefined);if(c.length>6)tenta({a:'sonar',i},soma(c)*.62)}
    return best;
  }

  function frota(C){
    const host=!C.net||C.host,solo=!C.net,li=J.GI(C.diff),eu=J.eu(C);
    const players=solo?[eu,{u:'~ai',n:'Perseus · '+(DIFF12[C.diff]||DIFF12.medio).n,c:-1}]:C.players.slice(0,2);
    const S=host?novo():null;
    if(solo)posiciona(S,1,sorteia());
    let V=null,priv=null,draft=[],hor=true,mode='shot',aim=null,primeiro=null,hover=null,seen=0,fim=false,think=0,quer=0,flash=0,overAt=0,teclado=false,cur=40;
    const panel=J.mount('j8frota','Comandos da frota');
    const view=()=>({phase:S.phase,turn:S.turn,n:S.n,winner:S.winner,why:S.why,ready:[!!S.fleet[0],!!S.fleet[1]],marks:S.marks,cd:S.cd,sunk:S.sunk,last:S.last,log:S.log,
      u:players.map(p=>p.u),nm:players.map(p=>p.n),aberto:S.phase==='over'?S.fleet:null});
    const secret=u=>{const s=players.findIndex(p=>p.u===u);return s<0?null:{fleet:S.fleet[s],sonar:S.sonar[s]}};
    const me=()=>Math.max(0,V?V.u.indexOf(C.me):players.findIndex(p=>p.u===C.me));
    const minha=()=>V&&V.phase==='play'&&V.turn===me()&&J.NOW()>=C.t0&&!MG.over;

    function apply(pub,sec){
      V=pub;if(sec)priv=sec;
      const l=pub.last;
      if(pub.n>seen){
        if(seen&&l&&pub.phase!=='place'){
          flash=performance.now();aim=null;primeiro=null;
          fx5(l.t==='sonar'?'activate':l.afundou?'fumble':l.hits?'activate':'click');
          if(l.by===me()){if(l.t==='sonar'&&l.achou>=3)J.ganha(C,'frota','bt_sonar');mode='shot'}
          else if(l.hits)C.fx?.shake?.(6);
        }
        seen=pub.n;
      }
      render();
    }
    const link=J.turno(C,{pre:'bt8',game:'battletabs',view,secret,apply,cmd:(a,u)=>{
      const s=players.findIndex(p=>p.u===u);if(s<0||S.phase==='over')return;
      if(a.a==='fleet')posiciona(S,s,a.ships);
      else if(a.a==='quit'){S.phase='over';S.winner=1-s;S.why='desistência';S.n++}
      else if(J.NOW()>=C.t0)age(S,s,a)}});

    function render(){
      if(!V||!panel)return;
      const s=me(),pronto=V.ready[s];
      let st,html='';
      if(V.phase==='place'){
        const prox=ORDEM.find(k=>!draft.some(q=>q.k===k));
        st=pronto?'Frota no lugar. Esperando o adversário…':prox?'Toque no mar para pôr: '+SHIPS[prox].n+' ('+SHIPS[prox].s+' casas).':'Tudo posicionado. Confirme em Pronto.';
        if(!pronto)html='<div class="j8-row">'+J.btn('rot','🔄 Girar: '+(hor?'deitado':'em pé'))+J.btn('rand','🎲 Aleatório')+J.btn('clear','Limpar',{off:!draft.length})+J.btn('ready','⚓ Pronto',{primary:true,off:!!prox})+'</div><p><small>Toque num navio posto para tirá-lo.</small></p>';
      }else if(V.phase==='play'){
        const t=V.turn===s;
        st=!t?'Vez de '+V.nm[V.turn]+'…':mode==='submarino'?(primeiro==null?'Escolha o 1º alvo do Submarino.':'Escolha o 2º alvo.'):mode==='shot'?'Sua vez: escolha uma casa no radar.':SHIPS[mode].n+': '+SHIPS[mode].d+'.';
        const ab=ORDEM.slice().reverse().map(k=>{const d=SHIPS[k],cd=V.cd[s][k]||0,morto=V.sunk[s].some(q=>q.k===k);
          return J.btn('m:'+k,d.ico+' '+d.ab+(morto?' ✖':cd?' ⏳'+cd:''),{on:mode===k,off:morto||cd>0||!t,al:d.n+': '+d.d})}).join('');
        html='<div class="j8-row">'+J.btn('m:shot','💥 Tiro',{on:mode==='shot',off:!t})+ab+'</div><div class="j8-row">'+(mode==='bombardeiro'?J.btn('rot','🔄 Linha '+(hor?'deitada':'em pé')):'')+J.btn('fire','🔥 Disparar',{primary:true,off:!t||aim==null})+J.btn('quit',quer?'Confirmar desistência':'🏳 Desistir',{on:!!quer})+'</div><p><small>'+V.log.slice(-2).map(([q,x])=>esc(V.nm[q].split(' ·')[0])+': '+esc(x)).join(' · ')+'</small></p>';
      }else st='Batalha encerrada.';
      J.paint(panel,[st,html].join('|'),'<p role="status"><b>'+esc(st)+'</b></p>'+html);
    }
    function dispara(){
      if(!minha()||aim==null)return;
      const m=V.marks[1-me()];
      if(mode==='submarino'){
        if(m[aim])return;
        if(primeiro==null){primeiro=aim;aim=null;fx5('click');render();return}
        if(aim===primeiro)return;
        link.send({a:'submarino',i:primeiro,j:aim});
      }else{
        const cells=alvo({a:mode,i:aim,h:hor});if(!cells||(mode==='shot'&&m[aim])||(mode!=='sonar'&&cells.every(c=>m[c])))return;
        link.send({a:mode,i:aim,h:hor});
      }
      aim=null;primeiro=null;
    }
    function poe(i){
      const dentro=draft.findIndex(q=>casas(q.i,SHIPS[q.k].s,q.h).includes(i));
      if(dentro>=0){draft.splice(dentro,1);fx5('click');render();return}
      const k=ORDEM.find(k=>!draft.some(q=>q.k===k));if(!k)return;
      const s=SHIPS[k].s,x=i%N,y=i/N|0,i2=(hor?y:Math.min(y,N-s))*N+(hor?Math.min(x,N-s):x),c=casas(i2,s,hor);
      if(draft.some(q=>casas(q.i,SHIPS[q.k].s,q.h).some(v=>c.includes(v)))){toast('Esse navio bateria em outro.');return}
      draft.push({k,i:i2,h:hor});fx5('click');render();
    }
    function comando(act){
      if(act==='rot')hor=!hor;
      else if(act==='rand')draft=sorteia(Math.random,draft.length<ORDEM.length?draft:[]);
      else if(act==='clear')draft=[];
      else if(act==='ready'){if(draft.length===ORDEM.length)link.send({a:'fleet',ships:draft.map(q=>({...q}))})}
      else if(act.startsWith('m:')){mode=act.slice(2);primeiro=null}
      else if(act==='fire'){dispara();return}
      else if(act==='quit'){if(!quer)quer=setTimeout(()=>{quer=0;render()},4000);else{clearTimeout(quer);quer=0;link.send({a:'quit'})}}
      fx5('click');render();
    }
    J.onAct(panel,comando);

    /* ---------- desenho ---------- */
    const retrato=()=>MG.H>MG.W;
    function grades(){
      if(!V||V.phase==='place'){const c=retrato()?42:40;return{place:{x:(MG.W-c*N)/2,y:retrato()?120:44,c}}}
      return retrato()?{radar:{x:30,y:34,c:40},mar:{x:75,y:448,c:30}}:{radar:{x:28,y:50,c:38},mar:{x:420,y:50,c:34}};
    }
    function casaEm(g,px,py){const a=Math.floor((px-g.x)/g.c),b=Math.floor((py-g.y)/g.c);return a<0||b<0||a>=N||b>=N?null:b*N+a}
    function grade(x,g,titulo){
      J.rr(x,g.x-5,g.y-5,g.c*N+10,g.c*N+10,8,'#0d2233','#3f7aa0',2);
      for(let i=0;i<CELLS;i++){const a=g.x+(i%N)*g.c,b=g.y+(i/N|0)*g.c;J.rr(x,a+1,b+1,g.c-2,g.c-2,4,((i%N)+(i/N|0))%2?'#143650':'#17405c')}
      J.txt(x,titulo,g.x+g.c*N/2,g.y-18,15,'#cfe8ff');
      for(let i=0;i<N;i++){J.txt(x,LETRAS[i],g.x+i*g.c+g.c/2,g.y+g.c*N+13,11,'#7fa8c4');J.txt(x,i+1,g.x-13,g.y+i*g.c+g.c/2,11,'#7fa8c4')}
    }
    const pos=(g,i)=>[g.x+(i%N)*g.c,g.y+(i/N|0)*g.c];
    function navio(x,g,q,alpha){
      const d=SHIPS[q.k],h=q.cells.length<2||q.cells[1]-q.cells[0]===1,[a,b]=pos(g,q.cells[0]),L=q.cells.length*g.c;
      x.globalAlpha=alpha??1;J.rr(x,a+3,b+3,(h?L:g.c)-6,(h?g.c:L)-6,g.c/2.4,d.c,'#0b1620',2);J.txt(x,d.ico,a+g.c/2,b+g.c/2+1,g.c*.46,'#10202e');x.globalAlpha=1;
    }
    function marcas(x,g,m){
      for(let i=0;i<CELLS;i++){if(!m[i])continue;const[a,b]=pos(g,i),cx=a+g.c/2,cy=b+g.c/2;
        if(m[i]===1){J.disc(x,cx,cy,g.c*.13,'#bfe3ff')}
        else{if(m[i]===3)J.rr(x,a+2,b+2,g.c-4,g.c-4,5,'rgba(120,20,30,.85)');J.disc(x,cx,cy,g.c*.27,'#ff5d4a','#ffd36b',2);J.txt(x,'✕',cx,cy+1,g.c*.38,'#fff',undefined,800)}}
    }
    function contorno(x,g,cells,col,fill){for(const i of cells){const[a,b]=pos(g,i);J.rr(x,a+2,b+2,g.c-4,g.c-4,5,fill,col,2.5)}}

    function hostTick(){
      if(fim)return;const now=J.NOW();
      if(!V)link.pub();
      if(S.phase==='over'){if(!overAt){overAt=now;link.pub()}else if(now-overAt>2200)resultado();return}
      if(solo&&S.phase==='play'&&S.turn===1){
        if(!think)think=now+900;
        else if(now>=think){think=0;if(!age(S,1,ia(S,1,li)))for(let i=0;i<CELLS;i++)if(age(S,1,{a:'shot',i}))break;link.pub()}
      }
    }
    function resultado(){
      if(fim)return;fim=true;
      const rows=players.map((p,s)=>{const afund=S.sunk[1-s].length;return{u:p.u,n:p.n,c:p.c,s:afund,st:'afundou '+afund+'/'+ORDEM.length+(S.sunk[s].length?'':' · frota intacta'),w:S.winner===s,intacta:!S.sunk[s].length}}).sort((a,b)=>b.w-a.w);
      if(solo)C.say(S.winner===0?'Glub. Era minha banheira favorita.':'Almirante? Mais pra marinheiro de aquário.',false);
      C.finish({title:'🚢 '+(rows[0]?.w?rows[0].n+' vence':'Fim')+' · '+S.why,rows:rows.map(({u,n,c,s,st,w})=>({u,n,c,s,st,w})),j8:'battletabs',k:rows.filter(r=>r.w&&r.intacta).map(r=>r.u)});
    }

    const inst={
      j8:'battletabs',gid:C.t0,st:()=>S,view:()=>V,priv:()=>priv,comando,
      mira(i,m){if(m)mode=m;aim=i;dispara()},
      ptr(t,px,py,e){
        if(!V)return;
        const gs=grades(),touch=e&&e.pointerType==='touch';
        if(V.phase==='place'){const i=casaEm(gs.place,px,py);hover=i;if(t==='down'&&i!=null&&!V.ready[me()])poe(i);return}
        const i=casaEm(gs.radar,px,py);hover=touch?null:i;
        if(t!=='down'||i==null||!minha())return;
        teclado=false;cur=i;
        if(touch&&aim!==i){aim=i;fx5('click');render();return}
        aim=i;dispara();render();
      },
      key(code,down){
        if(!down||!V)return;
        const d={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]}[code];
        if(d){cur=clamp((cur/N|0)+d[1],0,N-1)*N+clamp(cur%N+d[0],0,N-1);teclado=true;if(V.phase==='play'){aim=cur;render()}return}
        if(code==='KeyR'){comando('rot');return}
        if(code==='Enter'||code==='Space'){if(V.phase==='place'){if(!V.ready[me()]){if(draft.length===ORDEM.length)comando('ready');else poe(cur)}}else if(minha()){aim=cur;dispara();render()}return}
        const n={Digit1:'shot',Digit2:'sonar',Digit3:'submarino',Digit4:'cruzador',Digit5:'bombardeiro'}[code];
        if(n&&minha()&&(n==='shot'||(!(V.cd[me()][n]>0)&&!V.sunk[me()].some(q=>q.k===n))))comando('m:'+n);
      },
      step(){
        J.aspect((w,h)=>w/h<.95?[420,760]:[780,430]);
        if(host)hostTick();
        link.tick();alive?.beat();
        if(V){const s=me();C.hud('🚢 '+(V.phase==='place'?'Posicione a frota':'Seus navios <b>'+(ORDEM.length-V.sunk[s].length)+'</b> · do rival <b>'+(ORDEM.length-V.sunk[1-s].length)+'</b>'))}
      },
      draw(x){
        const W=MG.W,H=MG.H;x.fillStyle='#071521';x.fillRect(0,0,W,H);
        if(!V){J.txt(x,'Preparando o mar…',W/2,H/2,20);return}
        const s=me(),gs=grades();
        if(V.phase==='place'){
          const g=gs.place;grade(x,g,'Sua frota');
          const f=V.ready[s]&&priv?.fleet?priv.fleet:draft.map(q=>({...q,cells:casas(q.i,SHIPS[q.k].s,q.h)}));
          f.forEach(q=>navio(x,g,q));
          const k=ORDEM.find(k=>!draft.some(q=>q.k===k)),i=teclado?cur:hover;
          if(!V.ready[s]&&k&&i!=null){const n=SHIPS[k].s,a=hor?Math.min(i%N,N-n):i%N,b=hor?i/N|0:Math.min(i/N|0,N-n);contorno(x,g,casas(b*N+a,n,hor),'#ffe9a8','rgba(255,233,168,.2)')}
          if(retrato())ORDEM.forEach((q,n)=>J.txt(x,SHIPS[q].ico+' '+SHIPS[q].n+' ('+SHIPS[q].s+') · '+SHIPS[q].d,W/2,560+n*30,15,draft.some(o=>o.k===q)?'#7fa8c4':'#fff'));
          return;
        }
        const r=gs.radar,m=gs.mar,e=1-s;
        grade(x,r,'Radar: mar de '+V.nm[e].split(' ·')[0]);grade(x,m,'Sua frota');
        if(V.aberto&&V.aberto[e])V.aberto[e].forEach(q=>navio(x,r,q,.55));
        V.sunk[e].forEach(q=>navio(x,r,q,.8));
        if(priv?.sonar)for(const k in priv.sonar){if(V.marks[e][k])continue;const[a,b]=pos(r,+k);J.rr(x,a+3,b+3,r.c-6,r.c-6,5,priv.sonar[k]?'rgba(111,214,200,.45)':'rgba(255,255,255,.07)',priv.sonar[k]?'#6fd6c8':null,2);if(priv.sonar[k])J.txt(x,'?',a+r.c/2,b+r.c/2+1,r.c*.45,'#fff')}
        (priv?.fleet||[]).forEach(q=>navio(x,m,q));
        marcas(x,r,V.marks[e]);marcas(x,m,V.marks[s]);
        const age_=(performance.now()-flash)/1000;
        if(V.last&&age_<1.2){const g=V.last.by===s?r:m;x.globalAlpha=1-age_/1.2;contorno(x,g,V.last.cells,'#fff',V.last.t==='sonar'?'rgba(111,214,200,.5)':'rgba(255,211,107,.45)');x.globalAlpha=1}
        if(minha()){
          const i=teclado?cur:hover!=null?hover:aim;
          if(primeiro!=null)contorno(x,r,[primeiro],'#a89bff','rgba(168,155,255,.45)');
          if(i!=null){const c=mode==='submarino'?[i]:alvo({a:mode,i,h:hor});contorno(x,r,c,'#ffe9a8','rgba(255,233,168,.18)')}
          if(aim!=null&&aim!==i){const c=mode==='submarino'?[aim]:alvo({a:mode,i:aim,h:hor});contorno(x,r,c,'#ffd36b','rgba(255,211,107,.25)')}
        }
        if(!retrato())J.txt(x,ORDEM.map(k=>SHIPS[k].ico+(V.sunk[e].some(q=>q.k===k)?'✖':'●')).join('  '),m.x+m.c*N/2,H-22,15,'#cfe8ff');
        if(V.phase==='over'){J.rr(x,W/2-180,H/2-32,360,64,14,'rgba(5,12,20,.92)','#ffd36b',3);J.txt(x,V.winner===s?'Vitória!':'Frota perdida',W/2,H/2,26,'#fff',undefined,800)}
      },
      msg(p){link.msg(p)},
      left(u){if(!host||fim)return;const s=players.findIndex(p=>p.u===u);if(s<0)return;S.phase='over';S.winner=1-s;S.why='adversário saiu';link.pub();resultado()},
      reward(res){
        const m=res.rows.find(q=>q.u===C.me);
        if(m?.w){J.ganha(C,'frota',solo?'bt_almirante':'bt_pvp');if(res.k?.includes(C.me))J.ganha(C,'frota','bt_intacta')}
        return J.premio(C,res,30);
      },
      end(){clearTimeout(quer);link.stop();alive?.stop()}
    };
    const alive=C.net&&host?J.keepAlive(inst,()=>{hostTick();link.tick()}):null;
    return inst;
  }

  J.conquistas('frota',[
    ['bt_almirante','⚓','Almirante do Véu','Afunde a frota do Perseus na Frota Tática.'],
    ['bt_sonar','📡','Eco Certeiro','Revele 3 ou mais casas com navio num só Sonar.'],
    ['bt_intacta','🛡️','Nem um Arranhão','Vença a Frota Tática sem perder nenhum navio.',1],
    ['bt_pvp','🌊','Dono da Maré','Vença uma batalha 1v1 de Frota Tática.']
  ]);
  J.jogo('battletabs',{name:'Frota Tática',short:'Frota',ico:'🚢',make:frota,modes:['ai','pvp'],max:2,unit:'navios',W:780,H:430,pad:'',
    pvpLabel:'⚔ PvP 1v1',
    desc:'Batalha naval com habilidades: sonar, tiro em cruz, bombardeio em linha e disparo duplo, cada uma com recarga. Contra o Perseus ou 1v1 por convite.',
    rule:'Uma ação por turno. Cada navio dá uma habilidade; se ele afunda, ela se perde. Vence quem afundar os 4 navios.',
    keys:'Clique no radar · setas e Enter · R gira · 1 a 5 escolhem a ação',touch:'Toque para mirar e toque de novo (ou Disparar) para atirar'});
  J.logic.frota={novo,posiciona,age,ia,sorteia,monta,casas,SHIPS,ORDEM,N};
})();
