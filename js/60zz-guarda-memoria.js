/* ===================================================================
   TULPA · GUARDA-MEMÓRIA DA VILA DO PERSEUS
   (sob demanda, junto da Vila; js/60d)

   Congela onde a pessoa estava (lugar, posição, janela aberta, Casa de Apostas
   com a rodada em andamento, mini-game, mesa PvP) e devolve tudo quando ela
   volta à Vila, com a escolha "Retomar de onde parou" ou "Entrar normalmente".

   Quando salva:
   - o Mestre encerra o Intervalo (a Vila e o Arcade fecham e a pessoa volta à
     mesa);
   - a pessoa sai da Vila por conta própria;
   - a call começa (a Vila fecha à força);
   - a página é escondida ou fechada (cópia silenciosa, sem congelar nada).

   O que NUNCA é guardado: resultado secreto (ponto de colapso do Crash, minas,
   baralho). Ao retomar, o que está oculto é sorteado de novo, condicionado ao
   que a pessoa já viu (js/casino/*.js, restoreState).

   Dinheiro (Óbolos):
   - Rodada solo da Casa (Crash, Mines, Hi-Lo) congelada: o lance continua
     debitado e fica no livro de rodadas (js/60zq). Retomar não debita de novo
     (e só funciona uma vez por rodada); "Entrar normalmente" abandona a rodada
     e o lance se perde (nunca volta), para não dar jeito de desfazer uma
     derrota certa.
   - Mesa PvP interrompida pelo Mestre ou pela call: a mesa cai para todos e
     cada pessoa recebe o próprio lance de volta, uma única vez (T3.casaPvp
     .interrupt). Saída por vontade própria no meio da partida é desistência.
   - Mini-games do Arcade não têm Óbolos em jogo; a partida local recomeça do
     início com contagem de 3 s (recordes, missões e conquistas já estavam
     gravados). Jogo novo que queira estado exato define getState/restoreState.
   Só publica T3.gm.
   =================================================================== */
(function(){
  'use strict';
  if(window.__gm60zz)return;
  window.__gm60zz=true;
  const TTL=3*864e5;
  const G={hold:false};
  const KEY=()=>'tulpa_gm_'+((typeof camp3==='function'&&camp3()&&camp3().id)||'x')+'_'+(uid3()||'anon');
  const CASINO={crash:'Crash',mines:'Mines',plinko:'Plinko',dice:'Dice',keno:'Keno',roulette:'Roleta',hilo:'Hi-Lo'};
  const clip=(t,n)=>String(t==null?'':t).replace(/[\u0000-\u001f<>]/g,'').slice(0,n);
  const esc2=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const gname=g=>(typeof GAMES12!=='undefined'&&GAMES12[g]&&GAMES12[g].name)||clip(g,24);
  const api0=()=>T3.casaApostas&&T3.casaApostas.api();

  G.get=()=>{
    try{
      const o=JSON.parse(localStorage.getItem(KEY())||'null');
      if(!o||o.v!==1||!(Date.now()-o.at<TTL)){if(o)G.clear();return null}
      return o;
    }catch(e){return null}
  };
  G.clear=()=>{try{localStorage.removeItem(KEY())}catch(e){}};
  const put=o=>{try{localStorage.setItem(KEY(),JSON.stringify(o));return true}catch(e){return false}};

  /* só vale perguntar quando há algo além de "estava na praça" */
  const meaningful=s=>!!s&&((s.vila&&(s.vila.scene!=='vila'||s.vila.act||s.vila.casa))||s.mg||(s.tickets&&s.tickets.length)||s.pvp);

  G.save=reason=>{
    if(G.hold)return null;
    reason=clip(reason||'manual',12);
    const silent=reason==='hide';
    let vila=null,mg=null;
    try{vila=T3.vila&&T3.vila.gmCapture?T3.vila.gmCapture():null}catch(e){console.warn('[gm] vila',e)}
    try{mg=(typeof MG!=='undefined'&&(MG.open||MG.frozen)&&T3.casaPvp)?T3.casaPvp.snapshot():null}catch(e){console.warn('[gm] mg',e)}
    /* jogo solo que sabe se descrever volta de onde parou */
    try{if(mg&&!mg.casa&&!mg.lobby&&mg.mode!=='multi'&&MG.view==='game'&&!MG.over&&MG.g&&typeof MG.g.getState==='function'){
      const st=MG.g.getState();if(st){mg.st=st;mg.opt={...(MG.room&&MG.room.opt||{})}}}}catch(e){console.warn('[gm] estado',e)}
    const prev=G.get();
    /* a Vila já fechou e salvou há instantes (call começando): não pisa no que ficou melhor */
    let reused=false;
    if(!vila&&prev&&Date.now()-prev.at<10000&&prev.vila){vila=prev.vila;reused=true}
    if(!vila&&!mg)return null;
    let tickets=[];
    try{const a=api0();if(a&&!reused&&vila&&vila.casa)tickets=a.frozenTickets()}catch(e){}
    if(reused&&prev.tickets&&prev.tickets.length)tickets=prev.tickets;
    let pvp=null;
    if(!silent&&mg&&mg.casa&&T3.casaPvp){
      try{
        if(reason==='manual'||reason==='saida')T3.casaPvp.leaving();
        else pvp=T3.casaPvp.interrupt();
      }catch(e){console.warn('[gm] pvp',e)}
    }
    const snap={v:1,at:Date.now(),reason,vila,mg,tickets,pvp};
    if(!meaningful(snap)){if(!silent)G.clear();return null}
    put(snap);
    /* rodada solo congelada: não vira "abandonada" quando o jogo se desmonta */
    if(!silent&&tickets.length){const a=api0();if(a){a.freeze();setTimeout(()=>{try{a.release()}catch(e){}},60)}}
    return snap;
  };

  /* ---------- o que a pessoa vê ---------- */
  function labelOf(s){
    if(s.mg){return 'Mini-game · '+clip(gname(s.mg.g),40)+(s.mg.casa?' (Mesa PvP)':'')}
    const v=s.vila;if(!v)return 'Vila do Perseus';
    const c=v.casa;
    if(c&&c.v==='games'&&c.id)return 'Casa de Apostas · '+(CASINO[c.id]||'jogo da Casa');
    if(c&&c.v==='pvp')return 'Casa de Apostas · Mesas PvP';
    if(v.act==='casa-apostas')return 'Casa de Apostas';
    if(v.actLabel)return clip(v.actLabel,60)+' ('+clip(v.sceneName||'Vila',30)+')';
    return clip(v.sceneName||'Vila do Perseus',40);
  }
  const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?'agora há pouco':m<60?'há '+m+' min':m<1440?'há '+Math.round(m/60)+' h':'há '+Math.round(m/1440)+' dia(s)'};

  /* a própria partida ainda está congelada na memória (js/25): não há o que reconstruir */
  const alive=s=>!!(s&&s.mg&&typeof MG!=='undefined'&&MG.frozen&&MG.room&&MG.room.g===s.mg.g&&!MG.over);

  G.offer=()=>{
    const s=G.get();if(!s||G.offering)return;
    if(!meaningful(s)){/* só a posição: volta em silêncio para onde estava */
      G.clear();if(s.vila&&s.vila.scene==='vila')try{T3.vila.gmRestore(Object.assign({},s.vila,{act:null,casa:null}))}catch(e){}
      return;
    }
    const U=T3.vila&&T3.vila.ui;if(!U)return;
    G.offering=true;
    const loss=(s.tickets||[]).reduce((n,t)=>n+(Number(t.amount)||0),0);
    const note=[];
    if(s.pvp&&s.pvp.was)note.push('A mesa PvP foi interrompida'+(s.pvp.refunded?' e seu lance de 🪙 '+s.pvp.refunded+' voltou ao saldo':'')+'. Retomar leva você de volta à Casa para abrir outra mesa.');
    else if(s.mg&&s.mg.casa)note.push('Você estava numa sala de espera de mesa PvP: nenhum Óbolo foi cobrado.');
    if(loss)note.push('Havia uma rodada em andamento com lance de 🪙 '+loss+'. Se entrar normalmente, a rodada é abandonada e o lance se perde.');
    if(s.mg&&!s.mg.casa&&!s.mg.lobby)note.push(alive(s)?'Este mini-game volta exatamente de onde você parou, depois de uma contagem de 3 segundos.':s.mg.st?'Este mini-game volta de onde parou, depois de uma contagem de 3 segundos.':'Este mini-game recomeça do início com uma contagem de 3 segundos. Seus recordes e conquistas já estão guardados.');
    const html='<p>Você parou em: <b>'+esc2(labelOf(s))+'</b></p><p class="sub">Guardado '+ago(s.at)+'.</p>'+note.map(n=>'<p class="vl-note">'+esc2(n)+'</p>').join('')+
      '<p class="vl-acts"><button type="button" class="btn primary" data-go data-first>▶ Retomar de onde parou</button>'+
      '<button type="button" class="btn'+(loss?' danger':'')+'" data-new>'+(loss?'Entrar normalmente e abandonar a rodada (−🪙 '+loss+')':'Entrar normalmente')+'</button></p>';
    U.panel('💾 Guarda-Memória',html,b=>{
      let armed=false,busy=false;
      b.querySelector('[data-go]').onclick=async()=>{if(busy)return;busy=true;await G.restore(s)};
      const nb=b.querySelector('[data-new]');
      nb.onclick=()=>{
        if(busy)return;
        /* abandonar uma rodada com Óbolos pede um segundo toque */
        if(loss&&!armed){armed=true;nb.textContent='Toque de novo para confirmar: perder 🪙 '+loss;return}
        busy=true;G.discard(s);U.closePanel(true);
      };
    });
    setTimeout(()=>{G.offering=false},0);
  };

  G.discard=s=>{
    G.clear();
    try{if(alive(s))mgLeaveRoom()}catch(e){}
    try{const a=api0();(s.tickets||[]).forEach(t=>a&&a.discard(t))}catch(e){console.warn('[gm] descartar',e)}
    try{T3.vila.ui.toast('Você entrou pela Vila normalmente.')}catch(e){}
  };

  G.restore=async s=>{
    G.clear();/* tira antes de usar: um checkpoint nunca vale duas vezes */
    try{
      const V=T3.vila;if(!V||!s)return false;
      V.ui.closePanel(true);
      const vila=s.vila||{scene:'vila',x:0,y:0};
      /* mini-game: leva ao lugar e abre o jogo com contagem de 3 s */
      if(s.mg&&s.mg.g){
        await V.gmRestore(Object.assign({},vila,{act:null,casa:null}));
        if(alive(s)){T3.mgOpen();return true}
        if(s.mg.casa){await V.casa({tab:'pvp',game:s.mg.g});return true}
        /* sala de rede casual ou sala de espera: não dá para refazer a sala dos outros, volta ao lugar */
        if(s.mg.lobby||s.mg.mode==='multi')return true;
        MG.gmDelay=3000;setTimeout(()=>{if(MG.gmDelay)MG.gmDelay=0},60000);
        pend=s.mg.st?{g:s.mg.g,st:s.mg.st,opt:s.mg.opt||{},at:Date.now()}:null;
        await V.play(s.mg.g,s.mg.mode==='ai'?'ai':'solo');
        return true;
      }
      return await V.gmRestore(vila,{tickets:s.tickets||[],countdown:true});
    }catch(e){console.warn('[gm] retomar',e);try{T3.vila.ui.toast('Não deu para retomar tudo. Você entrou normalmente.')}catch(x){}return false}
  };

  /* o estado salvo é aplicado quando a partida (depois da tela de opções) nasce */
  let pend=null;
  if(typeof mgStartLocal==='function'){const _start=mgStartLocal;mgStartLocal=function(room){
    const p=pend&&room&&room.g===pend.g&&room.mode!=='multi'&&Date.now()-pend.at<300000?pend:null;
    if(p){pend=null;room.opt={...(room.opt||{}),...p.opt}}
    const out=_start.apply(this,arguments);
    if(p&&MG.g&&typeof MG.g.restoreState==='function'){try{MG.g.restoreState(p.st)}catch(e){console.warn('[gm] restaurar',e)}}
    return out;
  }}

  /* ---------- gatilhos ---------- */
  /* o Mestre encerra o Intervalo: guarda, fecha o Arcade e a Vila e devolve a pessoa à mesa */
  let wasPause=!!(typeof M6!=='undefined'&&M6.state&&M6.state.pause&&M6.state.pause.on);
  onState6(()=>{
    const on=!!(M6.state.pause&&M6.state.pause.on),ended=wasPause&&!on;wasPause=on;
    if(!ended||isGM6())return;
    const inV=!!(T3.vila&&T3.vila.gmCapture&&T3.vila.gmCapture()),inMg=typeof MG!=='undefined'&&MG.open;
    if(!inV&&!inMg)return;
    G.save('interval');
    G.hold=true;
    try{if(MG.open)T3.mgClose()}catch(e){console.warn('[gm] arcade',e)}
    try{if(T3.vila)T3.vila.close('interval')}catch(e){console.warn('[gm] vila',e)}
    G.hold=false;
    toast('⏸ O Mestre encerrou o Intervalo. Sua Vila ficou guardada para a próxima vez.');
  });
  /* cópia silenciosa quando a página é escondida ou fechada (F5 no meio de uma rodada não perde onde estava) */
  const snapHide=()=>{try{if(document.visibilityState==='hidden'&&T3.vila&&T3.vila.gmCapture&&T3.vila.gmCapture())G.save('hide')}catch(e){}};
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden')snapHide();
    else{const s=G.get();if(s&&s.reason==='hide'&&T3.vila&&T3.vila.gmCapture&&T3.vila.gmCapture())G.clear()}
  });
  window.addEventListener('pagehide',snapHide);

  T3.gm=G;
})();
