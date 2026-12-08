/* ===================================================================
   TULPA · ARCADE · 🥷 CARD-JITSU DO DOJO
   Fogo vence Neve, Neve vence Água, Água vence Fogo; no mesmo elemento
   vence o número maior. Cartas poderosas mudam a rodada seguinte. Ganha
   quem juntar três elementos diferentes, ou um elemento em três cores.
   XP sobe a faixa (js/games/dojo-faixas.js). Contra os alunos e o
   Sensei, ou 1v1 por convite. As mãos ficam só no anfitrião.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3?.j8||!T3.dojo||T3.j8.logic.jitsu)return;
  const J=T3.j8,{clamp,TAU}=J,D=T3.dojo;
  const EL=[['Fogo','🔥','#ff7a4a'],['Água','💧','#4fb0ff'],['Neve','❄️','#d8f2ff']];
  const COR=[['Vermelha','#ef8a7c'],['Azul','#86b6ff'],['Verde','#8fd89a'],['Amarela','#f4d96e'],['Laranja','#ffb067'],['Roxa','#c9aeff']];
  const RIVAIS=['Aluno Faixa Branca','Aluna Faixa Verde','Mestre de Turma','Sensei Perseus'];
  const TEMPO=20000,MOSTRA=2800;
  const vence=(a,b)=>(a+2)%3===b;
  function poderTxt(p){
    if(!p)return'';
    if(p.k==='mais')return'+2 na sua próxima';
    if(p.k==='menos')return'−2 na próxima rival';
    if(p.k==='bloq')return'bloqueia '+EL[p.t][1];
    return EL[p.t][1]+' rival vira '+EL[(p.t+2)%3][1];
  }
  function carta(id,rnd=n=>J.rndInt(n)){
    const c={id,el:rnd(3),v:2+rnd(11),c:rnd(6),p:null};
    if(c.v>=8&&rnd(100)<45){const k=['mais','menos','bloq','troca'][rnd(4)];c.p=k==='bloq'||k==='troca'?{k,t:rnd(3)}:{k}}
    return c;
  }
  const limpo=()=>({mod:0,bloq:null,troca:null});
  /* três elementos diferentes, ou o mesmo elemento em três cores */
  function trio(won){
    const um=[0,1,2].map(e=>won.find(q=>q.el===e));
    if(um.every(Boolean))return{t:'elementos',cartas:um};
    for(let e=0;e<3;e++){const cores=new Map();for(const q of won)if(q.el===e&&!cores.has(q.c))cores.set(q.c,q);if(cores.size>=3)return{t:'cores',cartas:[...cores.values()].slice(0,3)}}
    return null;
  }
  function duelo(a,b,fa,fb){
    fa=fa||limpo();fb=fb||limpo();
    const lado=(c,f)=>({el:f.troca===c.el?(c.el+2)%3:c.el,v:c.v+f.mod});
    const x=lado(a,fa),y=lado(b,fb);
    const r=x.el!==y.el?(vence(x.el,y.el)?0:1):x.v>y.v?0:y.v>x.v?1:-1;
    return{r,e:[x,y]};
  }
  const jogaveis=(mao,f)=>{const ok=mao.filter(c=>c.el!==f.bloq);return ok.length?ok:mao};
  /* o rival decide só com o que está na mesa: pilhas de vitória, efeitos e a própria mão */
  function ia(mao,meu,dele,fm,fd,nivel,rnd=Math.random){
    const ok=jogaveis(mao,fm);
    if(!nivel)return ok[rnd()*ok.length|0];
    const p=[1,1,1];
    for(let e=0;e<3;e++){if(trio(dele.concat({el:e,c:-1-e})))p[e]+=1.6;if(fd.bloq===e)p[e]=0}
    const tot=p[0]+p[1]+p[2]||1;
    let best=ok[0],bv=-1e9;
    for(const c of ok){
      const el=fm.troca===c.el?(c.el+2)%3:c.el,v=c.v+fm.mod;
      let chance=0;for(let e=0;e<3;e++)chance+=p[e]/tot*(el===e?clamp((v-4)/7,0,1):vence(el,e)?1:0);
      let ganho=1;
      if(trio(meu.concat(c)))ganho=3.2;else if(!meu.some(q=>q.el===c.el)||!meu.some(q=>q.el===c.el&&q.c===c.c))ganho=1.35;
      const s=chance*ganho+(c.p?.14:0)+(rnd()-.5)*[0,.9,.4,.08][nivel];
      if(s>bv){bv=s;best=c}
    }
    return best;
  }
  function novo(){
    let id=0;const nova=()=>carta(++id);
    const S={phase:'pick',round:1,won:[[],[]],fx:[limpo(),limpo()],pick:[null,null],hand:[[],[]],show:null,winner:-1,trio:null,why:'',n:0,deadline:0,until:0};
    for(let s=0;s<2;s++)while(S.hand[s].length<5)S.hand[s].push(nova());
    S.nova=nova;return S;
  }
  function escolhe(S,s,cid){
    if(S.phase!=='pick'||S.pick[s])return false;
    const c=jogaveis(S.hand[s],S.fx[s]).find(q=>q.id===cid);if(!c)return false;
    S.pick[s]=c;S.n++;
    if(S.pick[0]&&S.pick[1])revela(S);
    return true;
  }
  function revela(S){
    const[a,b]=S.pick,{r,e}=duelo(a,b,S.fx[0],S.fx[1]);
    S.show={cards:[a,b],eff:e,r,poder:null};
    S.fx=[limpo(),limpo()];
    if(r>=0){
      const c=S.pick[r],o=1-r;S.won[r].push(c);
      if(c.p){
        if(c.p.k==='mais')S.fx[r].mod+=2;else if(c.p.k==='menos')S.fx[o].mod-=2;else if(c.p.k==='bloq')S.fx[o].bloq=c.p.t;else S.fx[o].troca=c.p.t;
        S.show.poder=c.p;
      }
      const t=trio(S.won[r]);if(t){S.winner=r;S.trio=t;S.why=t.t==='cores'?'um elemento em três cores':'três elementos'}
    }
    for(let s=0;s<2;s++){const i=S.hand[s].indexOf(S.pick[s]);if(i>=0)S.hand[s][i]=S.nova()}
    S.phase='show';S.until=0;S.n++;
  }
  function segue(S){
    if(S.phase!=='show')return;
    if(S.winner>=0)S.phase='over';else{S.phase='pick';S.pick=[null,null];S.round++;S.deadline=0}
    S.n++;
  }

  function jitsu(C){
    const host=!C.net||C.host,solo=!C.net,li=J.GI(C.diff),eu=J.eu(C);
    const players=solo?[eu,{u:'~ai',n:RIVAIS[li]||RIVAIS[1],c:-1}]:C.players.slice(0,2);
    const S=host?novo():null;
    let V=null,priv=null,seen=0,fim=false,think=0,quer=0,showAt=0,overAt=0,sel=0,xpInfo=null;
    const sparks=[];
    const panel=J.mount('j8jitsu','Sua mão de cartas');
    const view=()=>({phase:S.phase,round:S.round,won:S.won,fx:S.fx,ready:[!!S.pick[0],!!S.pick[1]],show:S.phase==='pick'?null:S.show,winner:S.winner,trio:S.trio,why:S.why,n:S.n,deadline:S.deadline,
      u:players.map(p=>p.u),nm:players.map(p=>p.n)});
    const secret=u=>{const s=players.findIndex(p=>p.u===u);return s<0?null:{hand:S.hand[s],pick:S.pick[s]?.id||0}};
    const me=()=>Math.max(0,V?V.u.indexOf(C.me):players.findIndex(p=>p.u===C.me));
    function apply(pub,sec){
      const antes=V;V=pub;if(sec)priv=sec;
      if(pub.phase==='show'&&(!antes||antes.phase!=='show'||antes.round!==pub.round)){
        showAt=performance.now();
        const r=pub.show.r;
        fx5(r<0?'click':r===me()?'activate':'fumble');
        if(r>=0){const col=EL[pub.show.eff[r].el][2];for(let i=0;i<(pub.show.poder?70:32);i++){const a=Math.random()*TAU,v=60+Math.random()*220;sparks.push({x:0,y:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:.6+Math.random()*.6,col:pub.show.poder&&i%2?'#ffd36b':col})}}
        if(pub.show.poder)C.fx?.shake?.(9);
      }
      render();
    }
    const link=J.turno(C,{pre:'cj8',game:'card_jitsu',view,secret,apply,cmd:(a,u)=>{
      const s=players.findIndex(p=>p.u===u);if(s<0||S.phase==='over'||J.NOW()<C.t0)return;
      if(a.a==='play')escolhe(S,s,a.id);else if(a.a==='quit'){S.phase='over';S.winner=1-s;S.why='desistência';S.trio=null;S.n++}}});

    function render(){
      if(!V||!panel)return;
      const s=me(),f=V.fx[s],enviado=V.ready[s]||priv?.pick;
      const avisos=[];if(V.phase==='pick'){if(f.bloq!=null)avisos.push(EL[f.bloq][1]+' bloqueado');if(f.mod)avisos.push((f.mod>0?'+':'−')+Math.abs(f.mod)+' na sua carta');if(f.troca!=null)avisos.push('seu '+EL[f.troca][1]+' conta como '+EL[(f.troca+2)%3][1])}
      const st=V.phase==='over'?'Duelo encerrado.':V.phase==='show'?(V.show.r<0?'Empate.':V.show.r===s?'A rodada é sua!':'Rodada do rival.'):enviado?'Carta na mesa. Esperando o rival…':'Escolha uma carta'+(avisos.length?' · '+avisos.join(' · '):'')+'.';
      const livres=priv?jogaveis(priv.hand,f):[];
      const mao=priv?priv.hand.map((c,i)=>{
        const off=V.phase!=='pick'||!!enviado||!livres.includes(c);
        return J.btn('c:'+c.id,'<span aria-hidden="true">'+EL[c.el][1]+'</span><b>'+c.v+'</b><small>'+COR[c.c][0]+'</small>'+(c.p?'<small>★ '+poderTxt(c.p)+'</small>':''),{off,on:priv.pick===c.id?true:undefined,style:'--cc:'+COR[c.c][1],al:(i+1)+': '+EL[c.el][0]+' '+c.v+', cor '+COR[c.c][0]+(c.p?', poder: '+poderTxt(c.p):'')});
      }).join(''):'<p>Recebendo as cartas…</p>';
      J.paint(panel,[st,mao,quer,V.phase].join('|'),'<p role="status"><b>'+esc(st)+'</b></p><div class="j8-hand" role="group" aria-label="Sua mão">'+mao+'</div><div class="j8-row">'+J.btn('quit',quer?'Confirmar desistência':'🏳 Desistir',{off:V.phase==='over',on:!!quer})+'</div>');
    }
    J.onAct(panel,act=>{
      if(act.startsWith('c:')){fx5('click');link.send({a:'play',id:+act.slice(2)});return}
      if(!quer){quer=setTimeout(()=>{quer=0;render()},4000);render()}else{clearTimeout(quer);quer=0;link.send({a:'quit'})}
    });

    function hostTick(){
      if(fim)return;const now=J.NOW();if(now<C.t0)return;
      if(!V)link.pub();
      if(S.phase==='pick'){
        if(C.net){
          if(!S.deadline){S.deadline=now+TEMPO;link.pub()}
          else if(now>S.deadline){for(let s=0;s<2;s++)if(!S.pick[s]){const ok=jogaveis(S.hand[s],S.fx[s]);escolhe(S,s,ok[J.rndInt(ok.length)].id)}link.pub()}
        }else if(!S.pick[1]){
          if(!think)think=now+500;
          else if(now>=think){think=0;escolhe(S,1,ia(S.hand[1],S.won[1],S.won[0],S.fx[1],S.fx[0],li).id);link.pub()}
        }
      }else if(S.phase==='show'){
        if(!S.until)S.until=now+MOSTRA;else if(now>S.until){segue(S);link.pub()}
      }else{if(!overAt){overAt=now;link.pub()}else if(now-overAt>1800)resultado()}
    }
    function resultado(){
      if(fim)return;fim=true;
      const rows=players.map((p,s)=>({u:p.u,n:p.n,c:p.c,s:S.won[s].length,st:S.won[s].length+' rodada(s)',w:S.winner===s})).sort((a,b)=>b.w-a.w);
      if(solo)C.say(S.winner===0?'O aluno superou o gato. Faça uma reverência.':'Respire. A neve também derrete.',false);
      C.finish({title:'🥷 '+(rows[0].w?rows[0].n+' vence':'Fim')+' · '+S.why,rows,j8:'card_jitsu',k:S.trio?S.trio.t:''});
    }

    function desenhaCarta(x,cx,cy,w,c,eff,vitoria){
      const h=w*1.4,a=cx-w/2,b=cy-h/2;
      if(vitoria){x.shadowColor='#ffd36b';x.shadowBlur=26}
      J.rr(x,a,b,w,h,12,COR[c.c][1],'#14101a',3);x.shadowBlur=0;
      J.rr(x,a+8,b+8,w-16,h-16,8,'rgba(255,255,255,.55)');
      const el=eff?eff.el:c.el,v=eff?eff.v:c.v;
      J.txt(x,EL[el][1],cx,cy-h*.14,w*.46);
      J.txt(x,v,cx,cy+h*.2,w*.34,'#14101a',undefined,800);
      J.txt(x,EL[el][0]+(v!==c.v?' ('+(v>c.v?'+':'−')+Math.abs(v-c.v)+')':''),cx,b+h-16,11,'#14101a');
      if(c.p)J.txt(x,'★',a+w-16,b+18,18,'#7a3a00');
    }
    function verso(x,cx,cy,w){const h=w*1.4;J.rr(x,cx-w/2,cy-h/2,w,h,12,'#5a2030','#ffd36b',3);J.txt(x,'🥷',cx,cy,w*.42)}
    function ninja(x,cx,cy,faixa,lado,t){
      x.save();x.translate(cx,cy+Math.sin(t*2+lado)*3);x.scale(lado,1);
      J.disc(x,0,-34,20,'#1c1824');x.fillStyle='#1c1824';
      x.beginPath();x.moveTo(-18,-42);x.lineTo(-14,-66);x.lineTo(-3,-50);x.moveTo(18,-42);x.lineTo(14,-66);x.lineTo(3,-50);x.fill();
      J.rr(x,-22,-16,44,46,16,'#2a2436');J.rr(x,-22,6,44,9,2,faixa,'#000',1);J.rr(x,-19,-42,38,11,4,'#e8c9a0');
      J.disc(x,-4,-37,2.6,'#14101a');J.disc(x,10,-37,2.6,'#14101a');x.restore();
    }
    function pilha(x,a,b,won,dir,destaque){
      for(let e=0;e<3;e++){
        const px=a+e*34*dir;J.txt(x,EL[e][1],px,b,18);
        won.filter(q=>q.el===e).slice(-5).forEach((q,i)=>J.rr(x,px-12,b+16+i*17,24,15,4,COR[q.c][1],destaque?.some(d=>d.id===q.id)?'#fff':'#14101a',destaque?.some(d=>d.id===q.id)?3:1.5));
      }
    }

    const inst={
      j8:'card_jitsu',gid:C.t0,st:()=>S,view:()=>V,priv:()=>priv,joga(id){link.send({a:'play',id})},
      key(code,down){
        if(!down||!V||!priv)return;
        const m=/^(?:Digit|Numpad)([1-5])$/.exec(code);
        if(m){const c=priv.hand[+m[1]-1];if(c&&V.phase==='pick')link.send({a:'play',id:c.id});return}
        if(code==='ArrowLeft'||code==='ArrowRight'){sel=(sel+(code==='ArrowLeft'?4:1))%5;panel?.querySelectorAll('.j8-hand button')[sel]?.focus({preventScroll:true})}
      },
      ptr(){},
      step(dt){
        J.aspect((w,h)=>w/h<.95?[420,470]:[700,400]);
        if(host)hostTick();
        link.tick();alive?.beat();
        for(const p of sparks){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt}
        for(let i=sparks.length-1;i>=0;i--)if(sparks[i].t<=0)sparks.splice(i,1);
        if(V){const resta=V.phase==='pick'&&V.deadline?Math.max(0,Math.ceil((V.deadline-J.NOW())/1000)):null;
          C.hud('🥷 Rodada <b>'+V.round+'</b> · você <b>'+V.won[me()].length+'</b> × <b>'+V.won[1-me()].length+'</b>'+(resta!=null?' · ⏱ <b>'+resta+'s</b>':'')+' · Faixa <b>'+D.BELTS[D.beltOf(D.load().xp)][1]+'</b>')}
      },
      draw(x){
        const W=MG.W,H=MG.H,t=performance.now()/1000;
        const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3a1c22');g.addColorStop(1,'#1c0e14');x.fillStyle=g;x.fillRect(0,0,W,H);
        x.fillStyle='#8a6a34';x.fillRect(0,H*.7,W,H*.3);x.strokeStyle='#4a3414';x.lineWidth=3;for(let i=0;i<W;i+=100)x.strokeRect(i,H*.7,100,H*.3);
        J.disc(x,W/2,H*.3,H*.2,'rgba(190,48,42,.5)');
        if(!V){J.txt(x,'Entrando no tatame…',W/2,H/2,20);return}
        const s=me(),o=1-s;
        J.txt(x,'Você',16,18,14,'#fff','left');J.txt(x,V.nm[o],W-16,18,14,'#fff','right');
        const dest=V.phase!=='pick'&&V.trio?V.trio.cartas:null;
        pilha(x,28,44,V.won[s],1,V.winner===s?dest:null);pilha(x,W-28,44,V.won[o],-1,V.winner===o?dest:null);
        const minha=D.BELTS[D.beltOf(D.load().xp)][2];
        ninja(x,48,H-50,minha,1,t);ninja(x,W-48,H-50,['#f4f1e8','#3aa76d','#80512f','#17141c'][li]||'#3aa76d',-1,t);
        const cw=Math.min(112,W*.23),cy=H*.58,cx=[W/2-cw*.78,W/2+cw*.78];
        if(V.phase==='pick'){
          const meu=priv&&priv.hand.find(c=>c.id===priv.pick);
          if(meu)desenhaCarta(x,cx[0],cy,cw,meu);else J.rr(x,cx[0]-cw/2,cy-cw*.7,cw,cw*1.4,12,'rgba(255,255,255,.07)','rgba(255,255,255,.35)',2);
          if(V.ready[o])verso(x,cx[1],cy,cw);else J.rr(x,cx[1]-cw/2,cy-cw*.7,cw,cw*1.4,12,'rgba(255,255,255,.07)','rgba(255,255,255,.35)',2);
          J.txt(x,'VS',W/2,cy,22,'#ffd36b',undefined,800);
        }else if(V.show){
          const k=Math.min(1,(performance.now()-showAt)/380),r=V.show.r;
          for(const lado of[0,1]){
            const q=lado?o:s,dx=(lado?1:-1)*(1-k)*80,gan=r===q&&k>=1;
            x.save();if(r>=0&&r!==q&&k>=1)x.globalAlpha=.55;
            desenhaCarta(x,cx[lado]+dx,cy-(gan?10:0),cw,V.show.cards[q],V.show.eff[q],gan);x.restore();
          }
          const txtR=r<0?'Empate':r===s?'Ponto seu!':'Ponto do rival';
          J.rr(x,W/2-110,H*.2-20,220,40,12,'rgba(12,6,10,.88)','#ffd36b',2);J.txt(x,txtR,W/2,H*.2,19);
          if(V.show.poder){J.rr(x,W/2-140,H*.2+26,280,30,10,'rgba(255,211,107,.95)');J.txt(x,'★ Poder: '+poderTxt(V.show.poder),W/2,H*.2+41,13,'#2a1400')}
          if(r>=0){const ox=cx[r===s?0:1];for(const p of sparks){x.globalAlpha=clamp(p.t,0,1);J.disc(x,ox+p.x*.7,cy+p.y*.7,3.5,p.col)}x.globalAlpha=1}
        }
        if(V.phase==='over'){J.rr(x,W/2-170,H-70,340,52,14,'rgba(12,6,10,.94)','#ffd36b',3);J.txt(x,(V.winner===s?'Vitória · ':'Derrota · ')+V.why,W/2,H-44,16)}
      },
      msg(p){link.msg(p)},
      left(u){if(!host||fim)return;const s=players.findIndex(p=>p.u===u);if(s<0)return;S.phase='over';S.winner=1-s;S.why='adversário saiu';link.pub();resultado()},
      reward(res){
        const m=res.rows.find(q=>q.u===C.me);if(!m)return null;
        if(!xpInfo){
          const xp=m.w?(solo?Math.round(100*[.8,1,1.4,2][li]):150):30;
          xpInfo={xp,...D.add(m.w,xp)};
          if(m.w){J.ganha(C,'jitsu',solo?'cj_reverencia':'cj_pvp');if(res.k==='cores')J.ganha(C,'jitsu','cj_cores')}
          if(xpInfo.depois>=8)J.ganha(C,'jitsu','cj_preta');
          toast('🥋 +'+xp+' XP de faixa');
        }
        return J.premio(C,res,24);
      },
      end(){clearTimeout(quer);link.stop();alive?.stop()}
    };
    const alive=C.net&&host?J.keepAlive(inst,()=>{hostTick();link.tick()}):null;
    return inst;
  }

  J.conquistas('jitsu',[
    ['cj_reverencia','🙇','Reverência','Vença um duelo de Card-Jitsu contra um aluno ou o Sensei.'],
    ['cj_cores','🎨','Arco-Íris Elemental','Vença com o mesmo elemento em três cores.'],
    ['cj_preta','🥷','Faixa Preta','Alcance a Faixa Preta no Dojo do Véu.',1],
    ['cj_pvp','⛩️','Honra do Tatame','Vença um duelo 1v1 de Card-Jitsu.']
  ]);
  J.jogo('card_jitsu',{name:'Card-Jitsu do Dojo',short:'Card-Jitsu',ico:'🥷',make:jitsu,modes:['ai','pvp'],max:2,unit:'rodadas',W:700,H:400,pad:'',
    pvpLabel:'⚔ Duelo 1v1',
    desc:'Fogo vence Neve, Neve vence Água, Água vence Fogo. Cartas poderosas, XP e faixas do Dojo. Contra o Sensei e os alunos ou 1v1 por convite.',
    rule:'Mesmo elemento: vence o número maior. Ganha quem juntar três elementos diferentes, ou um elemento em três cores.',
    keys:'Clique na carta ou teclas 1 a 5',touch:'Toque numa carta da sua mão'});
  J.logic.jitsu={novo,escolhe,segue,duelo,trio,ia,jogaveis,vence,carta};
})();
