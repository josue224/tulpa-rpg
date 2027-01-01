/* ===================================================================
   TULPA · CASA DE APOSTAS — Mesas PvP (lance fixo, pote e custódia)
   (núcleo do Arcade, carregado pelo js/60d; usado pela Casa em js/casino/lobby.js)

   - Área Casual (Arcade/Salão): nunca mexe em Óbolos.
   - Casa de Apostas: toda mesa PvP é uma sala do Arcade com room.casa=1.
     Lance fixo igual para todos, Pronto de cada pessoa, pote = pagantes × lance.
   - Custódia: ninguém paga ao criar nem ao dar Pronto. O lance sai do saldo
     quando a partida começa (js/41, mgStartLocal) e a sala que fecha antes não
     cobra nada. Quem vence leva o pote; empate sem vencedor devolve; vários
     vencedores dividem por igual (as sobras vão em ordem de id).
   - Desistência: quem sai com a partida em andamento perde o lance. Se sobra
     uma pessoa, ela vence por W.O. e leva o pote. Se o anfitrião some, quem
     ficou divide o pote.
   - Interrupção pelo Mestre (Guarda-Memória, js/60zz): a mesa é cancelada e
     todo lance volta inteiro, uma única vez (T3.casaPvp.interrupt).
   - Contra o Perseus ou bots: não existe aposta aqui (room.bots=false e a
     tela avisa e leva à Área Casual).
   Só publica T3.casaPvp.
   =================================================================== */
(function(){
  'use strict';
  if(window.__casaPvp60zx)return;
  window.__casaPvp60zx=true;
  const MAXBET=100000;
  const HIST=[];            /* histórico recente do salão (só nesta sessão) */
  const SEEN=new Set();     /* ids de resultado já contados */
  const P={busy:false};
  const clip=(t,n)=>String(t==null?'':t).replace(/[\u0000-\u001f<>]/g,'').slice(0,n);
  const me=()=>uid3();
  const bal=()=>{try{petLoad20();return Math.max(0,Math.floor(Number(PET.coins)||0))}catch(e){return 0}};
  const gname=g=>(GAMES12[g]&&(GAMES12[g].short||GAMES12[g].name))||String(g);
  const isCasa=r=>!!r&&r.mode==='multi'&&!!r.casa;
  const pushHist=(id,text)=>{
    if(id&&SEEN.has(id))return;if(id)SEEN.add(id);
    HIST.unshift({t:clip(text,140),at:Date.now()});HIST.length=Math.min(HIST.length,8);
  };

  /* ---------------- o que a Casa lista ---------------- */
  P.games=()=>BETG30.filter(g=>GAMES12[g]&&GAMES12[g].status!=='soon'&&(GAMES12[g].modes||[]).some(m=>m==='mesa'||m==='pvp')).map(g=>{
    const d=GAMES12[g],mesa=(d.modes||[]).includes('mesa');
    return{id:g,ico:d.ico||'🎲',name:d.short||d.name,desc:clip(d.desc,110),max:mesa?Math.max(2,Math.min(MG_MAX,d.max||MG_MAX)):2,pvpOnly:!mesa};
  });
  P.tables=()=>{
    const now=Date.now(),u=me();
    return Object.values(MG.rooms||{}).filter(x=>x&&x.r&&isCasa(x.r)&&now-x.seen<9000&&x.r.st==='lobby'&&GAMES12[x.r.g]&&
      x.r.players.length<(x.r.max||MG_MAX)&&!x.r.players.some(p=>p.u===u)).map(({r})=>({id:r.id,g:r.g,hn:clip(r.hn,24),bet:Math.max(1,Math.floor(Number(r.bet)||0)),n:r.players.length,max:r.max||MG_MAX}));
  };
  P.online=()=>{
    const u=me();
    return Object.values(M6.present||{}).filter(p=>p&&p.uid&&p.uid!==u).slice(0,12).map(p=>{const ch=p.charId&&charById(p.charId);return clip((ch&&nm(ch))||p.name||'Jogador',24)});
  };
  P.recent=()=>HIST.slice();
  P.inRoom=()=>isCasa(MG.room);

  /* ---------------- canal e saída ---------------- */
  P.ensure=async()=>{
    try{
      if(!T3.arcOk()){toast('Com a call ativa, o Arcade abre só no ⏸ Intervalo.');return false}
      if(await T3.arcLoader.ensureCore()===false)return false;
      mgJoinCh();return true;
    }catch(e){console.warn('[casa-pvp] canal',e);return false}
  };
  /* ao sair da aba de mesas sem sala nem Arcade aberto, desliga o canal da sala */
  P.idle=()=>{try{if(!MG.open&&!MG.room)mgLeaveCh()}catch(e){}};

  /* ---------------- criar e entrar ---------------- */
  P.create=async o=>{
    if(P.busy)return;P.busy=true;
    try{
      const g=o&&o.g,list=P.games(),def=list.find(q=>q.id===g);
      const bet=o&&o.bet;
      if(!def)throw new Error('jogo');
      if(!Number.isSafeInteger(bet)||bet<1||bet>MAXBET){toast('Lance inválido.');return}
      if(bet>bal()){toast('🪙 Saldo insuficiente para esse lance.');return}
      const max=Math.max(2,Math.min(def.max,Math.floor(Number(o.max)||2)));
      if(!(await P.ensure()))return;
      if(await T3.arcLoader.ensureGame(g)===false)return;
      await T3.mgOpen();if(!MG.open)return;
      try{T3.casaApostas&&T3.casaApostas.closePanel(true)}catch(e){}
      mgCreate(g,def.pvpOnly?'pvp':true);
      const r=MG.room;if(!r||r.g!==g)return;
      r.casa=1;r.bet=bet;r.max=g==='torneio'?4:max;r.bots=false;r.rdy={};
      mgPublish();mgLobby();
    }finally{P.busy=false}
  };
  P.join=async id=>{
    if(P.busy)return;P.busy=true;
    try{
      const x=(MG.rooms||{})[id];if(!x||!isCasa(x.r)){toast('Essa mesa não existe mais.');return}
      const bet=Math.floor(Number(x.r.bet)||0);
      if(bal()<bet){toast('🪙 Você precisa de '+bet+' Óbolos para sentar nessa mesa.');return}
      if(await T3.arcLoader.ensureGame(x.r.g)===false)return;
      await T3.mgOpen();if(!MG.open)return;
      try{T3.casaApostas&&T3.casaApostas.closePanel(true)}catch(e){}
      mgJoinRoom(id);
    }finally{P.busy=false}
  };

  /* ---------------- sala de espera ---------------- */
  const allReady=r=>!!r&&r.players.length>=2&&r.players.every(p=>r.rdy&&r.rdy[p.u]===true);
  const readyN=r=>r.players.filter(p=>r.rdy&&r.rdy[p.u]===true).length;
  function validLance(raw){
    const s=String(raw).trim();
    if(!/^\d{1,6}$/.test(s))return{err:'Digite um lance inteiro de Óbolos.'};
    const n=Number(s);if(!Number.isSafeInteger(n)||n<1)return{err:'O lance mínimo é 1 Óbolo.'};
    if(n>MAXBET)return{err:'O lance máximo é 🪙 '+MAXBET.toLocaleString('pt-BR')+'.'};
    return{n};
  }
  function setReady(ok){
    const r=MG.room;if(!isCasa(r)||r.st!=='lobby')return;
    const u=me(),bet=Math.floor(Number(r.bet)||0);
    if(ok&&bal()<bet){toast('🪙 Saldo insuficiente: você tem '+bal()+' e o lance é '+bet+'.');fx5('error');return}
    if(r.host===u){r.rdy=r.rdy||{};r.rdy[u]=!!ok;mgPublish();mgLobby()}
    else{r.rdy=Object.assign({},r.rdy,{[u]:!!ok});mgSend('crdy',{id:r.id,ok:!!ok});mgLobby()}
    fx5(ok?'confirm':'click');
  }
  function setBet(n){
    const r=MG.room;if(!isCasa(r)||r.host!==me()||r.st!=='lobby')return;
    if(n===r.bet)return;
    r.bet=n;r.rdy={};r.bchg=Date.now();mgPublish();mgLobby();
    toast('Lance alterado para 🪙 '+n+'. Todos precisam confirmar de novo.');fx5('coin20');
  }
  function casaLobby(){
    const r=MG.room,m=$('mgMain');if(!m||!isCasa(r))return;
    const u=me(),host=r.host===u,bet=Math.max(1,Math.floor(Number(r.bet)||1)),n=r.players.length,rd=readyN(r),mine=!!(r.rdy&&r.rdy[u]);
    const last=MG.casaLast;const changed=last&&last.id===r.id&&last.bet!==bet&&!host;
    MG.casaLast={id:r.id,bet};
    const poor=bal()<bet;
    const box=document.createElement('section');box.className='cp-wait';box.setAttribute('aria-label','Mesa de aposta PvP');
    box.innerHTML=
      '<h3>🎰 Mesa de aposta PvP · quem vencer leva tudo</h3>'+
      (changed?'<p class="cp-warn" role="alert">⚠ O anfitrião mudou o lance para <b>🪙 '+bet+'</b>. Seu "Pronto" foi desfeito: confirme de novo se concordar.</p>':'')+
      '<div class="cp-nums"><div><small>Seu saldo</small><b>🪙 '+bal().toLocaleString('pt-BR')+'</b></div><div><small>Lance fixo</small><b>🪙 '+bet.toLocaleString('pt-BR')+'</b></div><div><small>Pote confirmado</small><b>🪙 '+(rd*bet).toLocaleString('pt-BR')+'</b></div><div><small>Pote cheio ('+n+' jogadores)</small><b>🪙 '+(n*bet).toLocaleString('pt-BR')+'</b></div></div>'+
      '<p class="cp-sub">Confirmados: <b>'+rd+'/'+n+'</b>. Os Óbolos só saem do saldo quando a partida começa. Se a sala fechar antes, nada é cobrado. Quem sair no meio da partida perde o lance.</p>'+
      (host?'<div class="cp-edit"><label for="cpBet">Lance fixo (Óbolos)</label><div class="cp-chips">'+[10,25,50,100].map(v=>'<button type="button" class="btn small'+(v===bet?' primary':'')+'" data-v="'+v+'">'+v+'</button>').join('')+'</div><div class="cp-in"><input id="cpBet" type="text" inputmode="numeric" autocomplete="off" value="'+bet+'" aria-describedby="cpMsg"><button type="button" class="btn small" id="cpSet">Alterar lance</button></div><div id="cpMsg" class="cp-msg" role="status" aria-live="polite"></div></div>':'')+
      '<button type="button" class="btn primary cp-ready'+(mine?' on':'')+'" id="cpReady"'+(!mine&&poor?' disabled':'')+' aria-pressed="'+mine+'">'+(mine?'✅ Pronto (clique para cancelar)':poor?'Saldo insuficiente para o lance':'Confirmar Lance / Pronto')+'</button>';
    (m.querySelector('.mg-lbtn')||m.firstElementChild).before(box);
    /* quem está pronto aparece na lista */
    m.querySelectorAll('.mg-players li:not(.empty)').forEach((li,i)=>{const p=r.players[i];if(!p||li.querySelector('.cp-tick'))return;const ok=r.rdy&&r.rdy[p.u]===true;
      const t=document.createElement('span');t.className='cp-tick'+(ok?' ok':'');t.textContent=ok?'✅ pronto':'⏳ aguardando';li.append(t)});
    box.querySelector('#cpReady').onclick=()=>setReady(!mine);
    box.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>setBet(Number(b.dataset.v)));
    const set=box.querySelector('#cpSet');
    if(set)set.onclick=()=>{const v=validLance(box.querySelector('#cpBet').value),msg=box.querySelector('#cpMsg');if(!v.n){msg.textContent=v.err;fx5('error');return}setBet(v.n)};
    /* só o anfitrião começa, e só com todos prontos */
    const st=$('mgStart');
    if(st){
      const ok=host&&allReady(r),nb=st.cloneNode(true);st.replaceWith(nb);
      nb.disabled=!ok;nb.title=ok?'':'Todos precisam confirmar o lance (mínimo 2 jogadores)';
      nb.textContent=ok?'▶ Começar (pote 🪙 '+(n*bet).toLocaleString('pt-BR')+')':'▶ Aguardando todos ('+rd+'/'+n+')';
      nb.onclick=()=>{const q=MG.room;if(isCasa(q)&&q.host===me()&&allReady(q))mgStartHost()};
    }
    const rule=m.querySelector('.mg-rule');if(rule&&!rule.dataset.cp){rule.dataset.cp=1;rule.insertAdjacentHTML('afterend','<p class="sub cp-nobots">Mesa só entre pessoas: nenhum Perseus entra para completar vaga.</p>')}
  }
  {const _lb=mgLobby;mgLobby=function(){
    const out=_lb.apply(this,arguments);
    try{casaLobby()}catch(e){console.warn('[casa-pvp] sala',e)}
    return out;
  }}

  /* ---------------- durante a partida: pote à vista ---------------- */
  {const _sl=mgStartLocal;mgStartLocal=function(room){
    const out=_sl.apply(this,arguments);
    try{
      if(isCasa(room)){
        const g=document.querySelector('#mgMain .mg-game');
        if(g&&!g.querySelector('.cp-pot')){
          const bar=document.createElement('div');bar.className='cp-pot';bar.setAttribute('role','status');
          g.prepend(bar);
          const paint=()=>{
            if(!bar.isConnected||!MG.room||MG.room.id!==room.id)return;
            const pagantes=Math.max(2,room.players.length);
            const t='🏆 POTE: '+(pagantes*room.bet).toLocaleString('pt-BR')+' ÓBOLOS · '+room.players.map(p=>clip(p.n,14)).join(' × ');
            if(bar.textContent!==t)bar.textContent=t;
          };
          paint();setTimeout(paint,900);
        }
      }
    }catch(e){console.warn('[casa-pvp] pote',e)}
    return out;
  }}

  /* ---------------- fim de partida: premiação, revanche e voltar ---------------- */
  P.settled=info=>{
    const r=info.room;if(!isCasa(r))return;
    const names=(info.res.rows||[]).map(q=>clip(q.n,18)),wins=(info.wins||[]).map(n=>clip(n,18));
    const rest=names.filter(n=>!wins.includes(n));
    const text=wins.length?(wins.join(' e ')+' venceu'+(rest.length?' '+rest.join(', '):'')+' em '+gname(info.g)+' e levou '+info.pot+' Óbolos'):('Empate em '+gname(info.g)+': os lances foram devolvidos');
    pushHist(r.id+':'+(PS30.cur||''),text);
    if(r.host===me())try{mgSend('chist',{id:r.id,k:PS30.cur||'',g:info.g,w:wins,l:rest,pot:info.pot})}catch(e){}
    /* cartão do resultado: vencedor, pote e lucro líquido, sempre à vista */
    const card=document.querySelector('#mgOver .mg-ocard');
    if(card&&info.ok&&!card.querySelector('.cp-res')){
      const el=document.createElement('div');el.className='cp-res '+(info.net>0?'win':info.net<0?'lose':'draw');el.setAttribute('role','status');
      el.innerHTML='<b>'+(info.net>0?'🏆 Você levou o pote':info.net<0?'Você perdeu o lance':'Lance devolvido')+'</b><span>Pote total 🪙 '+info.pot.toLocaleString('pt-BR')+' · '+(info.net>=0?'+':'−')+Math.abs(info.net).toLocaleString('pt-BR')+' Óbolos líquidos</span>';
      card.querySelector('h3')?.after(el);
      if(info.net>0){fx5('coin20');try{T3.fxTela?.obolos(info.pot)}catch(e){}pvpWin()}
    }
  };
  {const _so=mgShowOver;mgShowOver=function(res){
    const out=_so.apply(this,arguments);
    try{
      const r=MG.room;if(!isCasa(r))return out;
      const lb=document.querySelector('#mgOver .mg-lbtn');if(!lb)return out;
      const host=r.host===me();
      lb.replaceChildren();
      const mk=(t,cls,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn '+cls;b.textContent=t;b.onclick=fn;lb.append(b);return b};
      if(host){mk('↻ Revanche (mesmo lance 🪙 '+r.bet+')','primary',()=>{
        if(!MG.room||MG.room.id!==r.id)return;
        PS30.paid[r.id]={};r.rdy={};r.st='lobby';MG.over=null;mgPublish();try{mgSend('rvgo',{id:r.id})}catch(e){}try{MG.g?.end?.()}catch(e){}MG.g=null;MG.C=null;mgLobby()})}
      else{const b=mk('↻ Pedir revanche (mesmo lance)','primary',()=>{b.disabled=true;b.textContent='Pedido enviado…';mgSend('rvq',{id:r.id,n:clip(mgName(),24)})})}
      mk('🎰 Voltar ao Salão','',()=>{mgLeaveRoom();mgClose();try{T3.casaApostas&&T3.casaApostas.open({tab:'pvp'})}catch(e){}});
    }catch(e){console.warn('[casa-pvp] fim',e)}
    return out;
  }}

  /* conta as mesas vencidas (selo "Dono da Mesa" da Vila) */
  function pvpWin(){try{const x=x30();x.n_pvpwin=(Number(x.n_pvpwin)||0)+1;save30()}catch(e){}}
  /* ---------------- desistência, W.O. e interrupção ---------------- */
  /* devolve o lance desta pessoa, uma única vez (nunca soma duas vezes, nunca depois de liquidar) */
  function refund(){
    const key=PS30.cur,b=key&&PS30.betDone[key];
    if(!b||!b.ok||b.settled)return 0;
    b.settled=true;petLoad20();PET.coins=Math.floor(Number(PET.coins)||0)+b.bet;
    try{delete x30().bets[key]}catch(e){}
    try{save30();petHeader20&&petHeader20()}catch(e){}
    return b.bet;
  }
  /* quem ficou divide o pote de quem desistiu (uma pessoa só = vitória por W.O.) */
  function settleDeparture(room,remainingUids,why){
    const key=PS30.cur,b=key&&PS30.betDone[key];
    if(!b||b.settled||!b.ok)return;
    b.settled=true;
    const paid=PS30.paid[room.id]||{},payers=Object.keys(paid).filter(k=>paid[k]),pot=b.bet*Math.max(payers.length,1);
    const ws=remainingUids.filter(k=>paid[k]).sort();
    if(!ws.includes(me())){toast('🎰 Você saiu da mesa e perdeu o lance de 🪙 '+b.bet+'.');return}
    const base=Math.floor(pot/ws.length),extra=pot-base*ws.length,prize=base+(ws.indexOf(me())<extra?1:0);
    petLoad20();PET.coins=Math.floor(Number(PET.coins)||0)+prize;PET.st=PET.st||{};PET.st.earned=(PET.st.earned||0)+prize-b.bet;
    try{delete x30().bets[key];save30();petHeader20&&petHeader20()}catch(e){}
    fx5('coin20');toast('🏆 '+why+' Você levou 🪙 '+prize+' do pote de 🪙 '+pot+'.');
    try{T3.fxTela?.obolos(prize)}catch(e){}
    if(prize>b.bet)pvpWin();
    pushHist(room.id+':'+key,clip(mgName(),18)+' venceu em '+gname(room.g)+' e levou '+prize+' Óbolos ('+(ws.length===1?'W.O.':'pote dividido')+')');
  }
  const playing=r=>isCasa(r)&&r.st==='play'&&!MG.over&&MG.view==='game';
  /* o Mestre encerrou o Intervalo (ou a Vila foi fechada à força): a mesa cai e o lance volta inteiro */
  P.interrupt=()=>{
    const r=MG.room;if(!isCasa(r))return null;
    const was=playing(r),bet=Math.floor(Number(r.bet)||0),g=r.g;
    let back=0;
    if(was){back=refund();if(r.host===me())try{mgSend('casaint',{id:r.id})}catch(e){}}
    return{g,bet,was,refunded:back};
  };
  /* saída por vontade própria no meio da partida vale como desistência */
  P.leaving=()=>{
    const r=MG.room;if(!playing(r))return false;
    const b=PS30.betDone[PS30.cur];if(b&&b.ok&&!b.settled){b.settled=true;try{delete x30().bets[PS30.cur];save30()}catch(e){}toast('🎰 Você abandonou a mesa e perdeu o lance de 🪙 '+b.bet+'.')}
    return true;
  };
  P.snapshot=()=>{
    const r=MG.room;
    if((MG.open||MG.frozen)&&MG.view==='game'&&r&&r.g)return{g:r.g,mode:isCasa(r)?'pvp':r.mode,casa:isCasa(r),bet:isCasa(r)?r.bet:0,max:r.max||0,diff:r.diff||'',gd:r.gd||''};
    if(MG.open&&r&&r.g)return{g:r.g,mode:isCasa(r)?'pvp':r.mode,casa:isCasa(r),bet:isCasa(r)?r.bet:0,max:r.max||0,lobby:true};
    return null;
  };

  {const _om=mgOnMsg;mgOnMsg=function(p){
    try{
      const r=MG.room,u=me();
      if(p&&p.t==='chist'){
        if(p.from&&p.from!==u&&typeof p.id==='string'&&GAMES12[p.g]&&Array.isArray(p.w)&&Array.isArray(p.l)){
          const w=p.w.slice(0,6).map(x=>clip(x,18)),l=p.l.slice(0,6).map(x=>clip(x,18)),pot=Math.max(0,Math.min(1e9,Math.floor(Number(p.pot)||0)));
          pushHist(p.id+':'+clip(p.k,40),w.length?(w.join(' e ')+' venceu'+(l.length?' '+l.join(', '):'')+' em '+gname(p.g)+' e levou '+pot+' Óbolos'):('Empate em '+gname(p.g)+': os lances foram devolvidos'));
        }
        return;
      }
      if(p&&r&&p.id===r.id&&isCasa(r)){
        /* guarda o Pronto de quem está na sala (só o anfitrião aceita) */
        if(p.t==='crdy'&&r.host===u){
          if(r.st==='lobby'&&r.players.some(q=>q.u===p.from)&&typeof p.ok==='boolean'){r.rdy=r.rdy||{};r.rdy[p.from]=p.ok;mgPublish();if(MG.view==='lobby')mgLobby();fx5('confirm')}
          return;
        }
        if(p.t==='rvq'&&r.host===u){toast('↻ '+clip(p.n,24)+' pediu revanche com o mesmo lance.');fx5('confirm');return}
        if(p.t==='rvgo'&&r.host!==u&&p.from===r.host){PS30.paid[r.id]={};MG.over=null;try{MG.g?.end?.()}catch(e){}MG.g=null;MG.C=null;r.st='lobby';mgLobby();return}
        if(p.t==='casaint'&&r.host!==u&&p.from===r.host){MG.casaInt=r.id;if(playing(r)){const b=refund();if(b)toast('⏸ A mesa foi interrompida pelo Mestre: seu lance de 🪙 '+b+' voltou.')}return}
        /* alguém saiu no meio: vitória por W.O. ou pote dividido */
        if(p.t==='leave'&&r.host===u&&playing(r)){
          const was=r.players.find(q=>q.u===p.from);
          const out=_om.apply(this,arguments);
          try{
            if(was&&r.players.length===1&&!MG.over&&MG.C&&MG.C.finish){
              const w=r.players[0];
              MG.C.finish({title:'Vitória por W.O.: '+clip(was.n,18)+' saiu da mesa',rows:[{u:w.u,n:w.n,c:w.c,s:0,w:true},{u:was.u,n:was.n,c:was.c,s:0,w:false}],unit:''});
            }
          }catch(e){console.warn('[casa-pvp] W.O.',e)}
          return out;
        }
        if(p.t==='close'&&r.host!==u&&p.from===r.host&&playing(r)){
          if(MG.casaInt===r.id){const b=refund();if(b)toast('⏸ A mesa foi interrompida pelo Mestre: seu lance de 🪙 '+b+' voltou.');MG.casaInt=null}
          else settleDeparture(r,r.players.filter(q=>q.u!==r.host).map(q=>q.u),'O anfitrião saiu da mesa.');
        }
      }
    }catch(e){console.warn('[casa-pvp] msg',e)}
    return _om.apply(this,arguments);
  }}

  T3.casaPvp=P;
})();
