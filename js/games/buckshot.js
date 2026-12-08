/* ===================================================================
   TULPA · ARCADE · 🔫 ROLETA DO CARTUCHO
   Duelo de mesa com uma espingarda de festim e verdade, contra o Dealer
   Perseus (3 fases) ou 1v1 por convite (melhor de 3 fases).
   A ordem dos cartuchos fica só no anfitrião; o que a Lupa mostra vai
   cifrado apenas para quem a usou. Tudo é de brinquedo, num jogo de mesa.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3?.j8||T3.j8.logic.buckshot)return;
  const J=T3.j8,{clamp,rndInt}=J;
  const ITEM={
    lupa:{n:'Lupa',ico:'🔍',d:'Veja o cartucho que está na câmara.'},
    algema:{n:'Algema',ico:'⛓️',d:'O rival perde o próximo turno.'},
    serra:{n:'Serra',ico:'🪚',d:'O próximo tiro real causa o dobro de dano.'},
    bebida:{n:'Ejetor',ico:'🥤',d:'Descarta o cartucho atual, mostrando qual era.'},
    cura:{n:'Cura',ico:'💊',d:'Recupera 1 vida.'},
    inversor:{n:'Inversor',ico:'🔄',d:'Troca o cartucho atual: real vira festim e vice-versa.'}
  };
  const KINDS=Object.keys(ITEM);
  const HP=[3,4,5],GIVE=[2,3,4],MAXI=8;

  function carga(stage){
    const n=clamp(2+stage+rndInt(3+stage),2,8);
    const live=clamp(Math.floor(n/2)+(n>3?rndInt(3)-1:0),1,n-1);
    const s=Array.from({length:n},(_,i)=>i<live);
    for(let i=n-1;i>0;i--){const j=rndInt(i+1);[s[i],s[j]]=[s[j],s[i]]}
    return s;
  }
  function novo(players){
    return{stage:0,wins:[0,0],p:players.map(p=>({u:p.u,n:p.n,c:p.c,hp:0,max:0,items:[],skip:false})),turn:0,shells:[],loaded:{live:0,blank:0},spent:{live:0,blank:0},saw:false,seq:0,known:{},log:[],ev:{n:0},ph:'load',busy:0,winner:-1,solo:false};
  }
  const diz=(S,t)=>{S.log.push(t);if(S.log.length>3)S.log.shift()};
  const evento=(S,o)=>{S.ev={n:S.ev.n+1,...o}};
  function recarrega(S,now){
    S.shells=carga(S.stage);S.loaded={live:S.shells.filter(Boolean).length,blank:S.shells.filter(v=>!v).length};S.spent={live:0,blank:0};S.saw=false;S.known={};S.seq++;
    S.p.forEach(p=>{for(let i=0;i<GIVE[S.stage]&&p.items.length<MAXI;i++)p.items.push(KINDS[rndInt(KINDS.length)])});
    S.ph='load';S.busy=now+3200;evento(S,{k:'load'});
    diz(S,'Recarga: '+S.loaded.live+' real(is) e '+S.loaded.blank+' festim.');
  }
  function fase(S,now,quem){
    S.p.forEach(p=>{p.max=p.hp=HP[S.stage];p.items=[];p.skip=false});S.turn=quem;recarrega(S,now);
  }
  function passa(S){
    const o=1-S.turn;
    if(S.p[o].skip){S.p[o].skip=false;diz(S,S.p[o].n+' está algemado e perde o turno.');return}
    S.turn=o;
  }
  function tira(S){const v=S.shells.shift();S.spent[v?'live':'blank']++;S.seq++;S.known={};return v}
  /* devolve true quando o comando valeu */
  function jogar(S,i,a,now){
    if(S.ph!=='turn'||i!==S.turn||now<S.busy||!a)return false;
    const me=S.p[i],op=S.p[1-i];
    if(a.a==='shoot'){
      if(a.t!=='self'&&a.t!=='opp')return false;
      const self=a.t==='self',alvo=self?me:op,live=tira(S);let dmg=0;
      if(live){dmg=S.saw?2:1;S.saw=false;alvo.hp=Math.max(0,alvo.hp-dmg)}
      evento(S,{k:'shot',by:i,at:self?i:1-i,live,dmg});S.busy=now+1500;
      diz(S,me.n+' atira '+(self?'em si':'em '+op.n)+': '+(live?'REAL (−'+dmg+')':'festim')+(self&&!live?' e joga de novo.':'.'));
      if(!(self&&!live))passa(S);
      return true;
    }
    if(a.a!=='item'||!ITEM[a.k])return false;
    const at=me.items.indexOf(a.k);if(at<0)return false;
    if(a.k==='cura'){if(me.hp>=me.max)return false;me.hp++}
    else if(a.k==='algema'){if(op.skip)return false;op.skip=true}
    else if(a.k==='serra'){if(S.saw)return false;S.saw=true}
    else if(a.k==='lupa'){S.known[me.u]={seq:S.seq,live:S.shells[0]}}
    else if(a.k==='inversor'){S.shells[0]=!S.shells[0];for(const u in S.known)S.known[u].live=!S.known[u].live}
    let live;
    if(a.k==='bebida')live=tira(S);
    me.items.splice(at,1);
    evento(S,{k:'item',by:i,item:a.k,live});S.busy=now+(a.k==='bebida'?900:450);
    diz(S,me.n+' usa '+ITEM[a.k].n+(a.k==='bebida'?': saiu um '+(live?'REAL':'festim'):'')+'.');
    return true;
  }
  function avanca(S,now){
    if(now<S.busy)return false;
    if(S.ph==='load'){S.ph='turn';return true}
    if(S.ph!=='turn')return false;
    const morto=S.p.findIndex(p=>p.hp<=0);
    if(morto>=0){
      const w=1-morto;S.wins[w]++;
      const acabou=S.solo?(w===1||S.stage>=2):S.wins[w]>=2;
      if(acabou){S.ph='over';S.winner=w;return true}
      S.stage=Math.min(2,S.stage+1);diz(S,S.p[w].n+' leva a fase. Fase '+(S.stage+1)+'.');fase(S,now,S.solo?0:morto);return true;
    }
    if(!S.shells.length){recarrega(S,now);return true}
    return false;
  }
  /* o Dealer só usa o que qualquer jogador veria: a contagem anunciada, o que já saiu e a própria Lupa */
  function dealer(S,nivel,rnd){
    const i=S.turn,me=S.p[i],op=S.p[1-i],has=k=>me.items.includes(k);
    const k=S.known[me.u],rl=Math.max(0,S.loaded.live-S.spent.live),tot=S.shells.length;
    let p=k&&k.seq===S.seq?(k.live?1:0):clamp(rl/Math.max(1,tot),0,1);
    const use=n=>({a:'item',k:n}),shoot=t=>({a:'shoot',t});
    if(nivel===0&&rnd()<.4)return shoot(rnd()<.65?'opp':'self');
    if(has('cura')&&me.hp<me.max)return use('cura');
    if(has('lupa')&&p>0&&p<1)return use('lupa');
    if(p<.5&&p>0&&has('inversor')&&k&&nivel>=2)return use('inversor');
    if(p===0){if(has('inversor')&&nivel>=2)return use('inversor');return shoot('self')}
    if(p===.5&&has('bebida')&&nivel>=1&&tot>1)return use('bebida');
    if(p>=.5){
      if(has('algema')&&!op.skip&&tot>1&&nivel>=1)return use('algema');
      if(has('serra')&&!S.saw&&p>(nivel>=3?.5:.74))return use('serra');
      return shoot('opp');
    }
    return shoot('self');
  }

  function buckshot(C){
    const host=!C.net||C.host,solo=!C.net,li=J.GI(solo?C.diff:C.gd),eu=J.eu(C);
    const players=solo?[eu,{u:'~ai',n:'Dealer Perseus',c:-1}]:C.players.slice(0,2);
    if(players.length<2)players.push({u:'~ai',n:'Dealer Perseus',c:-1});
    let S=null,V=null,priv=null,seen=0,evAt=0,think=0,fim=false,brave=0,said=0;
    if(host){S=novo(players);S.solo=solo;fase(S,Math.max(J.NOW(),C.t0),solo?0:C.seed%2)}
    const view=()=>({stage:S.stage,wins:S.wins,p:S.p,turn:S.turn,loaded:S.loaded,spent:S.spent,left:S.shells.length,saw:S.saw,seq:S.seq,log:S.log,ev:S.ev,ph:S.ph,free:J.NOW()>=S.busy,solo:S.solo,winner:S.winner});
    const secret=u=>{const k=S.known[u];return k&&k.seq===S.seq?{seq:k.seq,live:k.live}:{seq:-1}};
    const panel=J.mount('j8buck','Ações da mesa');
    const meIdx=()=>V?V.p.findIndex(p=>p.u===C.me):0;

    function apply(pub,q){
      V=pub;if(q)priv=q;
      if(pub.ev.n>seen){
        const first=!seen;seen=pub.ev.n;evAt=performance.now();const e=pub.ev,mi=meIdx();
        if(!first||e.k==='load'){
          if(e.k==='shot'){
            if(e.live){fx5('mgLose');C.fx?.shake(e.dmg*7,.35);C.fx?.flash('#ff4040',.3)}else fx5('click');
            if(e.by===mi&&e.at===mi&&!e.live){if(++brave>=3)J.ganha(C,'buck','bk_coragem')}else if(e.by===mi)brave=0;
          }else if(e.k==='load')fx5('round');else fx5('confirm');
        }
      }
      if(pub.solo&&(pub.stage>0||pub.winner===0))J.ganha(C,'buck','bk_fase');
      render();
    }
    function render(){
      if(!V||!panel)return;
      const mi=meIdx(),me=V.p[mi],op=V.p[1-mi];if(!me)return;
      const mine=V.ph==='turn'&&V.turn===mi&&V.free&&!MG.over;
      const k=priv&&priv.seq===V.seq?priv:null;
      const count={};me.items.forEach(i=>count[i]=(count[i]||0)+1);
      const can=i=>mine&&!(i==='cura'&&me.hp>=me.max)&&!(i==='algema'&&op.skip)&&!(i==='serra'&&V.saw);
      const status=V.ph==='load'?'Carregando a espingarda…':V.ph==='over'?'Fim do duelo.':V.turn===mi?(V.free?'Sua vez.':'…'):'Vez de '+op.n+'.';
      J.paint(panel,JSON.stringify([status,mine,count,k,V.saw,me.hp,op.skip,V.log]),
        '<p role="status"><b>'+esc(status)+'</b>'+(k?' 🔍 Na câmara: <b>'+(k.live?'REAL':'festim')+'</b>':'')+(V.saw?' · 🪚 cano serrado':'')+'</p>'+
        '<div class="j8-row">'+J.btn('shoot:opp','💥 Atirar '+(V.solo?'no Dealer':'em '+esc(op.n.split(' ')[0])),{primary:true,off:!mine})+J.btn('shoot:self','🎯 Atirar em mim<small>festim mantém o turno</small>',{off:!mine})+'</div>'+
        '<div class="j8-row">'+(Object.keys(count).length?KINDS.filter(i=>count[i]).map(i=>J.btn('item:'+i,ITEM[i].ico+' '+ITEM[i].n+(count[i]>1?' ×'+count[i]:''),{off:!can(i),al:ITEM[i].n+': '+ITEM[i].d})).join(''):'<p>Sem itens nesta recarga.</p>')+'</div>'+
        '<p><small>'+esc(V.log[V.log.length-1]||'')+'</small></p>');
    }
    const link=J.turno(C,{pre:'bk8',game:'buckshot',view,secret,apply,cmd:(a,u)=>{
      const i=S.p.findIndex(p=>p.u===u);if(i<0||J.NOW()<C.t0)return;
      if(jogar(S,i,a,J.NOW())&&!C.net)link.pub()}});
    J.onAct(panel,a=>{const[k,v]=a.split(':');link.send(k==='shoot'?{a:'shoot',t:v}:{a:'item',k:v})});

    function resultado(){
      if(fim)return;fim=true;
      const w=S.winner;
      const rows=S.p.map((p,i)=>({u:p.u,n:p.n,c:p.c,s:S.wins[i],st:S.wins[i]+' fase(s)',w:i===w})).sort((a,b)=>b.w-a.w);
      if(solo)C.say(w===0?'A casa perde. Anote a data.':'A casa sempre confere os cartuchos.',false);
      C.finish({title:S.p[w].n+' vence a Roleta do Cartucho',rows,j8:'buckshot'});
    }
    function hostTick(){
      if(fim)return;const now=J.NOW();if(now<C.t0)return;
      let changed=avanca(S,now);
      if(S.ph==='over'){if(!said){said=now;link.pub()}else if(now-said>1500)resultado();return}
      if(solo&&S.ph==='turn'&&S.turn===1&&now>=S.busy){
        if(!think)think=now+900;
        else if(now>=think){think=0;if(jogar(S,1,dealer(S,li,Math.random),now))changed=true}
      }else think=0;
      const free=now>=S.busy;if(free!==S.lastFree){S.lastFree=free;changed=true}
      if(changed||!V)link.pub();
    }

    const inst={
      j8:'buckshot',gid:C.t0,st:()=>S,view:()=>V,act:a=>link.send(a),
      key(code,down){
        if(!down||!V)return;const mi=meIdx();
        if(V.turn!==mi)return;
        if(code==='KeyA')link.send({a:'shoot',t:'opp'});
        if(code==='KeyS')link.send({a:'shoot',t:'self'});
        const n=/^Digit([1-6])$/.exec(code);if(n){const have=KINDS.filter(i=>V.p[mi].items.includes(i))[+n[1]-1];if(have)link.send({a:'item',k:have})}
      },
      ptr(){},
      step(){
        J.aspect((w,h)=>w>h*1.1?[640,380]:[420,440]);
        if(host)hostTick();
        link.tick();alive?.beat();
        if(V)C.hud('🔫 Fase <b>'+(V.stage+1)+'</b>/3'+(V.solo?'':' · fases '+V.wins.join(' × '))+' · na arma: <b>'+V.left+'</b>');
      },
      draw(x){
        const W=MG.W,H=MG.H,now=performance.now(),age=(now-evAt)/1000;
        const g=x.createRadialGradient(W/2,H/2,40,W/2,H/2,W*.75);g.addColorStop(0,'#3a2418');g.addColorStop(1,'#0c0706');x.fillStyle=g;x.fillRect(0,0,W,H);
        J.rr(x,26,H*.28,W-52,H*.44,26,'#1e3328','#6b4a2a',6);
        if(!V)return;
        const mi=Math.max(0,meIdx());
        const lado=(i,top)=>{
          const p=V.p[i],y=top?52:H-52,turn=V.turn===i&&V.ph==='turn';
          mgCat(x,p.c,52,y,70,'',{ring:turn});
          J.txt(x,p.n+(p.skip?' ⛓️':''),96,y-18,15,turn?'#ffd36b':'#f4ead6','left',800);
          for(let k=0;k<p.max;k++)J.rr(x,96+k*26,y-4,20,24,5,k<p.hp?'#ff5d52':'#2a1a18','#120a08',2);
          if(top)J.txt(x,p.items.map(q=>ITEM[q].ico).join(' '),W-16,y+8,16,'#fff','right');
        };
        lado(1-mi,true);lado(mi,false);
        /* espingarda */
        const e=V.ev;let ang=0;
        if(e.k==='shot'&&age<1.4){const top=e.at!==mi;ang=(top?-1:1)*Math.PI/2*Math.min(1,age*4)}
        x.save();x.translate(W/2,H/2);x.rotate(ang);
        const len=V.saw?96:140;
        J.rr(x,-70,-9,46,22,6,'#6b3f22','#241006',3);J.rr(x,-30,-9,42,18,3,'#3a3a44','#14141a',3);
        J.rr(x,10,-8,len-40,7,2,'#55555f','#14141a',2);J.rr(x,10,1,len-52,7,2,'#44444e','#14141a',2);
        if(e.k==='shot'&&age>.25&&age<.6){if(e.live){x.fillStyle='#ffd36b';x.beginPath();for(let k=0;k<14;k++){const a=k/14*J.TAU,r=k%2?12:34;x.lineTo(len-26+Math.cos(a)*r,Math.sin(a)*r)}x.fill()}else J.txt(x,'clique',len-4,-18,14,'#cfe8ff')}
        x.restore();
        if(V.ph==='load'){
          const n=V.loaded.live+V.loaded.blank,w=30,ox=W/2-n*w/2;
          for(let k=0;k<n;k++){const live=k<V.loaded.live;J.rr(x,ox+k*w+4,H/2+28,22,40,4,live?'#d6382e':'#4f86c6','#14101a',2);J.rr(x,ox+k*w+4,H/2+56,22,12,2,'#d8b45a');J.txt(x,live?'●':'○',ox+k*w+15,H/2+42,13,'#fff')}
          J.txt(x,V.loaded.live+' REAL · '+V.loaded.blank+' FESTIM',W/2,H/2-40,20,'#fff','center',800);
        }else{
          J.txt(x,'Saíram: '+V.spent.live+' real · '+V.spent.blank+' festim',W/2,H*.28+18,13,'#cfe2d4');
          if(e.k==='shot'&&age<1.3)J.txt(x,e.live?'BANG! −'+e.dmg:'…festim',W/2,H/2+46,28,e.live?'#ff7a6b':'#9fd0ff','center',800);
          if(e.k==='item'&&age<1)J.txt(x,ITEM[e.item].ico+' '+ITEM[e.item].n,W/2,H/2+46,22,'#ffd36b','center',800);
        }
      },
      msg(p){link.msg(p)},
      left(u){if(!host||fim)return;const i=S.p.findIndex(p=>p.u===u);if(i>=0){S.ph='over';S.winner=1-i;link.pub();resultado()}},
      reward(res){
        const m=res.rows.find(q=>q.u===C.me);
        if(m?.w){J.ganha(C,'buck',solo?'bk_dealer':'bk_pvp')}
        return J.premio(C,res,28);
      },
      end(){link.stop();alive?.stop()}
    };
    const alive=C.net&&host?J.keepAlive(inst,()=>{hostTick();link.tick()}):null;
    return inst;
  }

  J.conquistas('buck',[
    ['bk_fase','🔫','Sangue Frio','Vença uma fase contra o Dealer Perseus.'],
    ['bk_dealer','🎩','A Casa Quebrou','Vença as 3 fases da Roleta do Cartucho contra o Dealer.'],
    ['bk_coragem','🫀','Nervos de Éter','Atire em si com festim 3 vezes seguidas.',1],
    ['bk_pvp','🤝','Olho no Olho','Vença um duelo 1v1 da Roleta do Cartucho.']
  ]);
  J.jogo('buckshot',{name:'Roleta do Cartucho',short:'Roleta',ico:'🔫',make:buckshot,modes:['ai','pvp'],max:2,rec:true,unit:'fases',W:640,H:380,pad:'',
    pvpLabel:'⚔ Duelo 1v1',
    desc:'Duelo tenso de mesa: cartuchos reais e de festim, seis itens táticos e o Dealer Perseus em 3 fases. Ou 1v1 por convite.',
    rule:'Melhor de 3 fases. A cada recarga a mesa mostra quantos são reais e quantos são festim. Atirar em si com festim mantém o turno.',
    keys:'Botões embaixo · A atira no rival · S atira em si · 1–6 itens',touch:'Use os botões embaixo da mesa'});
  J.logic.buckshot={novo,fase,jogar,avanca,dealer,carga,ITEM};
})();
