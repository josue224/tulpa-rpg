/* ===================================================================
   TULPA · ARCADE · ⚪ DAMA DO VÉU
   Damas 8×8 com as regras brasileiras: captura obrigatória (vale a que
   come mais), capturas em cadeia, pedra come para trás e Dama de voo
   longo. Contra o Perseus ou 1v1 por convite. O anfitrião confere cada
   lance.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3?.j8||T3.j8.logic.dama)return;
  const J=T3.j8;
  const DIRS=[[-1,-1],[-1,1],[1,-1],[1,1]],EMPATE=40;
  const inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
  /* 1 pedra clara · 2 dama clara · -1 pedra escura · -2 dama escura. Claras sobem. */
  function inicial(){const b=new Array(64).fill(0);for(let r=0;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2){if(r<3)b[r*8+c]=-1;else if(r>4)b[r*8+c]=1}return b}
  function capturas(b,from){
    const p=b[from],side=Math.sign(p),king=Math.abs(p)===2,out=[];
    b[from]=0;
    (function vai(at,path,caps){
      const r=at>>3,c=at&7;let mais=false;
      for(const[dr,dc]of DIRS){
        let k=1;
        if(king)while(inb(r+dr*k,c+dc*k)&&!b[(r+dr*k)*8+c+dc*k])k++;
        const er=r+dr*k,ec=c+dc*k;if(!inb(er,ec))continue;
        const e=er*8+ec;if(Math.sign(b[e])!==-side||caps.includes(e))continue;
        for(let j=1;;j++){
          const lr=er+dr*j,lc=ec+dc*j;if(!inb(lr,lc)||b[lr*8+lc])break;
          mais=true;vai(lr*8+lc,path.concat(lr*8+lc),caps.concat(e));
          if(!king)break;
        }
      }
      if(!mais&&caps.length)out.push({from,path,caps});
    })(from,[],[]);
    b[from]=p;
    return out;
  }
  function simples(b,from){
    const p=b[from],king=Math.abs(p)===2,r=from>>3,c=from&7,out=[];
    for(const[dr,dc]of DIRS){
      if(!king&&dr!==-Math.sign(p))continue;
      for(let k=1;inb(r+dr*k,c+dc*k)&&!b[(r+dr*k)*8+c+dc*k];k++){out.push({from,path:[(r+dr*k)*8+c+dc*k],caps:[]});if(!king)break}
    }
    return out;
  }
  function lances(b,side){
    let caps=[],max=0;
    for(let i=0;i<64;i++)if(Math.sign(b[i])===side)for(const m of capturas(b,i)){if(m.caps.length>max){max=m.caps.length;caps=[m]}else if(m.caps.length===max)caps.push(m)}
    if(max)return caps;
    const out=[];for(let i=0;i<64;i++)if(Math.sign(b[i])===side)out.push(...simples(b,i));
    return out;
  }
  /* aplica e devolve como desfazer */
  function faz(b,m){
    const p=b[m.from],to=m.path[m.path.length-1],tirou=m.caps.map(i=>[i,b[i]]);
    b[m.from]=0;m.caps.forEach(i=>b[i]=0);
    let q=p;if(Math.abs(p)===1&&(to>>3)===(p>0?0:7))q=p*2;
    b[to]=q;
    return()=>{b[to]=0;b[m.from]=p;tirou.forEach(([i,v])=>b[i]=v)};
  }
  function avalia(b,side){
    let s=0;
    for(let i=0;i<64;i++){const p=b[i];if(!p)continue;const r=i>>3,c=i&7,w=Math.sign(p);
      let v=Math.abs(p)===2?320:100+(w>0?7-r:r)*4+((w>0?r===7:r===0)?9:0);
      if(c>1&&c<6&&r>1&&r<6)v+=6;s+=v*w}
    return s*side;
  }
  function busca(b,side,nivel,rnd=Math.random){
    const ls=lances(b,side);if(ls.length<2)return ls[0]||null;
    if(nivel===0&&rnd()<.35)return ls[rnd()*ls.length|0];
    const prof=[2,4,8,12][nivel],lim=Date.now()+[80,250,550,950][nivel];
    let nos=0,estourou=false;
    function nega(sd,d,a,z,ply){
      if(!(++nos&1023)&&Date.now()>lim)estourou=true;
      if(estourou)return 0;
      const l=lances(b,sd);if(!l.length)return-100000+ply;
      /* com captura pendente a conta continua: não avalia no meio da troca */
      if(d<=0&&(!l[0].caps.length||d<-6))return avalia(b,sd);
      let best=-1e9;
      for(const m of l){const u=faz(b,m),v=-nega(-sd,d-1,-z,-a,ply+1);u();if(v>best)best=v;if(v>a)a=v;if(a>=z)break}
      return best;
    }
    let escolha=ls[0],ordem=ls.map(m=>({m,v:0}));
    for(let d=1;d<=prof&&!estourou;d++){
      let a=-1e9,bm=null;
      for(const o of ordem){const u=faz(b,o.m),v=-nega(-side,d-1,-1e9,-a+1,1)+(rnd()-.5)*(nivel<2?14:2);u();if(estourou)break;o.v=v;if(v>a){a=v;bm=o.m}}
      if(bm&&(!estourou||d===1))escolha=bm;
      ordem.sort((x,y)=>y.v-x.v);
    }
    return escolha;
  }

  function dama(C){
    const host=!C.net||C.host,solo=!C.net,li=J.GI(C.diff),eu=J.eu(C);
    const players=solo?[eu,{u:'~ai',n:'Perseus · '+(DIFF12[C.diff]||DIFF12.medio).n,c:-1}]:C.players.slice(0,2);
    let S=null,V=null,sel=null,path=[],cur=40,fim=false,think=0,seen=-1,moveAt=0,quer=0;
    if(host)S={b:inicial(),turn:1,quiet:0,n:0,winner:0,over:false,why:'',last:null};
    const view=()=>({b:S.b,turn:S.turn,quiet:S.quiet,n:S.n,over:S.over,winner:S.winner,why:S.why,last:S.last,u:players.map(p=>p.u),nm:players.map(p=>p.n)});
    const meSide=()=>V&&V.u[1]===C.me?-1:1;
    const flip=()=>meSide()<0;
    const panel=J.mount('j8dama','Controles da partida');

    function move(m,side){
      if(S.over||S.turn!==side)return false;
      const l=lances(S.b,side),ok=l.find(q=>q.from===m.from&&q.path.join()===(m.path||[]).join()&&(!m.caps||q.caps.join()===m.caps.join()));
      if(!ok)return false;
      const eraDama=Math.abs(S.b[ok.from])===2;
      faz(S.b,ok);S.n++;S.last=ok;
      S.quiet=eraDama&&!ok.caps.length?S.quiet+1:0;S.turn=-side;
      if(!lances(S.b,S.turn).length){S.over=true;S.winner=side;S.why=S.b.some(p=>Math.sign(p)===-side)?'sem lances':'todas as peças capturadas'}
      else if(S.quiet>=EMPATE){S.over=true;S.winner=0;S.why='20 lances de damas sem captura'}
      return true;
    }
    function desiste(side){if(!S.over){S.over=true;S.winner=-side;S.why='desistência';S.n++}}
    function apply(pub){
      V=pub;
      if(pub.n!==seen){
        if(seen>=0&&pub.last){moveAt=performance.now();fx5(pub.last.caps.length?'activate':'click');
          if(pub.last.caps.length>=3&&-pub.turn===meSide())J.ganha(C,'dama','dm_cadeia')}
        seen=pub.n;sel=null;path=[];
      }
      render();
    }
    function render(){
      if(!V||!panel)return;
      const me=meSide(),minha=!V.over&&V.turn===me;
      const obrig=minha&&lances(V.b,me)[0]?.caps.length;
      const st=V.over?'Partida encerrada.':minha?(obrig?'Sua vez: captura obrigatória ('+obrig+').':'Sua vez ('+(me>0?'claras':'escuras')+').'):'Vez de '+V.nm[V.turn>0?0:1]+'…';
      const conta=s=>V.b.filter(p=>Math.sign(p)===s).length;
      J.paint(panel,[st,quer,conta(1),conta(-1)].join('|'),'<p role="status"><b>'+esc(st)+'</b></p><p><small>Claras '+conta(1)+' · Escuras '+conta(-1)+'</small></p><div class="j8-row">'+J.btn('quit',quer?'Confirmar desistência':'🏳 Desistir',{off:V.over,on:!!quer})+'</div>');
    }
    const link=J.turno(C,{pre:'dm8',game:'dama',view,apply,cmd:(a,u)=>{
      const i=players.findIndex(p=>p.u===u);if(i<0||J.NOW()<C.t0)return;const side=i?-1:1;
      if(a.a==='move'&&Array.isArray(a.path))move(a,side);else if(a.a==='quit')desiste(side)}});
    J.onAct(panel,()=>{if(!quer){quer=setTimeout(()=>{quer=0;render()},4000);render()}else{clearTimeout(quer);quer=0;link.send({a:'quit'})}});

    function toque(i){
      if(!V||V.over||V.turn!==meSide()||J.NOW()<C.t0||MG.over)return;
      const ls=lances(V.b,meSide());
      if(sel!=null){
        const cands=ls.filter(m=>m.from===sel&&path.every((q,k)=>m.path[k]===q)&&m.path[path.length]===i);
        if(cands.length){
          path.push(i);
          const done=cands.find(m=>m.path.length===path.length);
          if(done){link.send({a:'move',from:done.from,path:done.path,caps:done.caps});sel=null;path=[]}else fx5('click');
          return;
        }
      }
      if(ls.some(m=>m.from===i)){sel=i;path=[];fx5('click')}else{sel=null;path=[]}
    }
    function resultado(){
      if(fim)return;fim=true;
      const rows=players.map((p,i)=>{const s=i?-1:1,n=S.b.filter(q=>Math.sign(q)===s).length;return{u:p.u,n:p.n,c:p.c,s:n,st:n+' peça(s)',w:S.winner===s}}).sort((a,b)=>b.w-a.w);
      const w=rows.find(r=>r.w);
      if(solo&&S.winner)C.say(S.winner>0?'Hm. Boa leitura do tabuleiro.':'Captura obrigatória. Inclusive a do seu orgulho.',false);
      C.finish({title:(w?w.n+' vence':'Empate')+' · '+S.why,rows,j8:'dama'});
    }
    let overAt=0;
    function hostTick(){
      if(fim)return;const now=J.NOW();if(now<C.t0)return;
      if(S.over){if(!overAt){overAt=now;link.pub()}else if(now-overAt>1400)resultado();return}
      if(solo&&S.turn<0){
        if(!think)think=now+650;
        else if(now>=think){think=0;const m=busca(S.b.slice(),-1,li);if(m){move(m,-1);link.pub()}}
      }
      if(!V)link.pub();
    }

    const S0=64,OX=8;
    const inst={
      j8:'dama',gid:C.t0,st:()=>S,view:()=>V,toque,
      ptr(t,px,py){if(t!=='down')return;let c=Math.floor((px-OX)/S0),r=Math.floor((py-OX)/S0);if(!inb(r,c))return;if(flip()){r=7-r;c=7-c}cur=r*8+c;toque(cur)},
      key(code,down){
        if(!down)return;
        const d={ArrowUp:[-1,0],KeyW:[-1,0],ArrowDown:[1,0],KeyS:[1,0],ArrowLeft:[0,-1],KeyA:[0,-1],ArrowRight:[0,1],KeyD:[0,1]}[code];
        if(d){let r=cur>>3,c=cur&7;const k=flip()?-1:1;r=J.clamp(r+d[0]*k,0,7);c=J.clamp(c+d[1]*k,0,7);cur=r*8+c;this.teclado=true;return}
        if(code==='Enter'||code==='Space')toque(cur);
      },
      step(){
        J.aspect(()=>[528,528]);
        if(host)hostTick();
        link.tick();alive?.beat();
        if(V)C.hud('⚪ Dama do Véu · lance <b>'+(V.n+1)+'</b> · você joga de <b>'+(meSide()>0?'claras':'escuras')+'</b>');
      },
      draw(x){
        x.fillStyle='#1a1018';x.fillRect(0,0,528,528);
        if(!V)return;
        const f=flip(),xy=i=>{let r=i>>3,c=i&7;if(f){r=7-r;c=7-c}return[OX+c*S0,OX+r*S0]};
        const me=meSide(),minha=!V.over&&V.turn===me,ls=minha?lances(V.b,me):[];
        for(let i=0;i<64;i++){const[a,b]=xy(i);x.fillStyle=((i>>3)+(i&7))%2?'#4a2f52':'#e6d8c2';x.fillRect(a,b,S0,S0)}
        if(V.last)[V.last.from,...V.last.path].forEach(i=>{const[a,b]=xy(i);x.fillStyle='rgba(255,211,107,.28)';x.fillRect(a,b,S0,S0)});
        if(minha&&sel==null)new Set(ls.map(m=>m.from)).forEach(i=>{const[a,b]=xy(i);x.strokeStyle='#7dffa8';x.lineWidth=3;x.strokeRect(a+2,b+2,S0-4,S0-4)});
        if(sel!=null){const[a,b]=xy(sel);x.fillStyle='rgba(125,255,168,.35)';x.fillRect(a,b,S0,S0);
          path.forEach(i=>{const[c,d]=xy(i);x.fillStyle='rgba(125,255,168,.25)';x.fillRect(c,d,S0,S0)});
          new Set(ls.filter(m=>m.from===sel&&path.every((q,k)=>m.path[k]===q)).map(m=>m.path[path.length]).filter(v=>v!=null)).forEach(i=>{const[c,d]=xy(i);J.disc(x,c+32,d+32,11,'#7dffa8','#0c3a1c',3)})}
        const slide=V.last?Math.min(1,(performance.now()-moveAt)/260):1;
        for(let i=0;i<64;i++){
          const p=V.b[i];if(!p)continue;
          let[a,b]=xy(i);
          if(slide<1&&i===V.last.path[V.last.path.length-1]){const[c,d]=xy(V.last.from),k=1-Math.pow(1-slide,3);a=c+(a-c)*k;b=d+(b-d)*k}
          const claro=p>0,cx=a+32,cy=b+32;
          J.disc(x,cx,cy+4,25,'rgba(0,0,0,.4)');
          J.disc(x,cx,cy,25,claro?'#f6efe0':'#2a1c30',claro?'#8a7050':'#c9a6ff',3);
          J.disc(x,cx,cy,17,null,claro?'#c9b08a':'#6a4a86',2);
          if(Math.abs(p)===2)J.txt(x,'♛',cx,cy+2,30,claro?'#a2710c':'#ffd36b');
        }
        if(this.teclado){const[a,b]=xy(cur);x.strokeStyle='#4fd0ff';x.lineWidth=4;x.strokeRect(a+3,b+3,S0-6,S0-6)}
        if(V.over){J.rr(x,90,232,348,62,14,'rgba(14,8,18,.92)','#ffd36b',3);J.txt(x,V.winner?V.nm[V.winner>0?0:1]+' vence':'Empate',264,264,22,'#fff','center',800)}
      },
      msg(p){link.msg(p)},
      left(u){if(!host||fim)return;const i=players.findIndex(p=>p.u===u);if(i>=0){desiste(i?-1:1);link.pub();resultado()}},
      reward(res){
        const m=res.rows.find(q=>q.u===C.me);
        if(m?.w){J.ganha(C,'dama',solo?'dm_perseus':'dm_pvp');if(solo&&li>=2)J.ganha(C,'dama','dm_mestre')}
        return J.premio(C,res,28);
      },
      end(){clearTimeout(quer);link.stop();alive?.stop()}
    };
    const alive=C.net&&host?J.keepAlive(inst,()=>{hostTick();link.tick()}):null;
    return inst;
  }

  J.conquistas('dama',[
    ['dm_perseus','⚪','Xeque no Gato','Vença o Perseus na Dama do Véu.'],
    ['dm_cadeia','⛓️','Banquete de Pedras','Capture 3 ou mais peças num só lance de Dama.'],
    ['dm_mestre','👑','Dama Suprema','Vença o Perseus na Dama no Difícil ou no Pesadelo.',1],
    ['dm_pvp','🤝','Mesa de Honra','Vença uma partida 1v1 de Dama do Véu.']
  ]);
  J.jogo('dama',{name:'Dama do Véu',short:'Dama',ico:'⚪',make:dama,modes:['ai','pvp'],max:2,unit:'peças',W:528,H:528,pad:'',
    pvpLabel:'⚔ PvP 1v1',
    desc:'Damas clássicas 8×8: captura obrigatória, capturas em cadeia e a Dama de voo longo. Contra o Perseus ou 1v1 por convite.',
    rule:'Regras brasileiras: captura é obrigatória e vale a que come mais peças; pedra também captura para trás. 20 lances de damas sem captura empatam.',
    keys:'Clique na peça e depois na casa · ou setas e Enter',touch:'Toque na peça e depois na casa'});
  J.logic.dama={inicial,lances,faz,busca,capturas};
})();
