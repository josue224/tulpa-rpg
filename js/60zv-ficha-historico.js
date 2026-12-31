/* Desfazer / Refazer da ficha e reverter o Despertar (Rodada 1). IIFE.
   O histórico guarda cópias da ficha ativa (sem os campos de combate, que mudam por outros caminhos) e fica só
   na memória do aparelho. Restaurar usa o save() normal, então o salvamento e a sincronização não mudam.
   Desligado durante o combate ativo e ao trocar de personagem. */
(function(){
  var LIM=40,undo=[],redo=[],last=null,lastId=null,lastAt=0,busy=false;
  var SKIP={vital:1,vitalTemp:1,temp:1,lucidity:1,essence:1,statuses:1,activeEffects:1,combatExtra:1,retalExtra:1,retalTarget:1,retalKey:1,retalCounter:1,reacao:1,violentKey:1,violentRow:1,lucShieldUsed:1,dying:1,drops:1,combatSurprised:1,armaEmUso:1,phaseDone:1};
  function snap(d){var o={};Object.keys(d||{}).forEach(function(k){if(!SKIP[k])o[k]=d[k]});try{return JSON.stringify(o)}catch(e){return null}}
  function inCombat(){try{return !!(camp3()&&camp3().combat&&camp3().combat.active)}catch(e){return false}}
  function ctl(){return document.getElementById('hist60')}
  function paint(){
    var c=ctl();if(!c)return;
    var u=c.querySelector('[data-h="u"]'),r=c.querySelector('[data-h="r"]'),off=inCombat();
    if(u){u.disabled=off||!undo.length;u.title='Desfazer (Ctrl+Z)'+(undo.length?' · '+undo.length:'')}
    if(r){r.disabled=off||!redo.length;r.title='Refazer (Ctrl+Y)'}
  }
  function ensureBtns(){
    if(ctl())return;var host=document.querySelector('#sheetHead60 .sh-chips');if(!host)return;
    var c=document.createElement('span');c.id='hist60';c.className='hist60';c.setAttribute('role','group');c.setAttribute('aria-label','Histórico da ficha');
    c.innerHTML='<button type="button" class="btn small" data-h="u" aria-label="Desfazer a última alteração da ficha">←</button><button type="button" class="btn small" data-h="r" aria-label="Refazer a alteração desfeita">→</button>';
    c.querySelector('[data-h="u"]').onclick=function(){step(-1)};c.querySelector('[data-h="r"]').onclick=function(){step(1)};
    host.appendChild(c);paint();
  }
  function record(){
    if(busy)return;
    var id=typeof activeCharacterId!=='undefined'?activeCharacterId:null,s=snap(data);
    if(s==null)return;
    if(id!==lastId){undo=[];redo=[];lastId=id;last=s;paint();return}
    if(last==null){last=s;return}
    if(s===last)return;
    var now=Date.now();
    if(now-lastAt>700||!undo.length){undo.push(last);if(undo.length>LIM)undo.shift()} /* digitar seguido vira um passo só */
    lastAt=now;last=s;redo=[];paint();
  }
  function step(dir){
    if(inCombat()){toast('Desfazer fica desligado durante o combate.');return}
    var from=dir<0?undo:redo,to=dir<0?redo:undo;if(!from.length){toast(dir<0?'Nada para desfazer.':'Nada para refazer.');return}
    var cur=snap(data),target=from.pop();if(cur!=null)to.push(cur);
    busy=true;
    try{
      var o=JSON.parse(target);
      /* conjuração desfeita pelo histórico devolve o custo (e refazer cobra de novo) */
      var had=data.ritualHistory||[],will=o.ritualHistory||[],key=function(e){return e.name+'|'+e.date+'|'+e.cost},cnt={};
      will.forEach(function(e){cnt[key(e)]=(cnt[key(e)]||0)+1});
      var gone=had.filter(function(e){if(cnt[key(e)]>0){cnt[key(e)]--;return false}return true});
      var back=will.filter(function(e){return cnt[key(e)]>0&&cnt[key(e)]--});
      [[gone,1],[back,-1]].forEach(function(p){p[0].forEach(function(e){if(!e.refund)return;
        data.essence=Math.max(0,(Number(data.essence)||0)+p[1]*e.refund.es);
        if(e.refund.luc)data.lucidity=Math.max(0,(Number(data.lucidity)||0)+p[1]*e.refund.luc)})});
      Object.keys(data).forEach(function(k){if(!SKIP[k]&&!(k in o))delete data[k]});
      Object.keys(o).forEach(function(k){data[k]=o[k]});
      last=snap(data);save();
      toast(dir<0?'Alteração desfeita.':'Alteração refeita.');
      try{T3.fxTela&&T3.fxTela.historico(dir)}catch(e){}
    }catch(e){console.warn('[histórico]',e);toast('Não foi possível restaurar.')}
    busy=false;paint();
  }
  var _sv=save;
  save=function(){var pre=null;try{pre=1;record()}catch(e){}return _sv.apply(this,arguments)};
  /* o primeiro save depois de uma mudança grava o estado ANTERIOR: registra antes de salvar exige o estado novo,
     então o registro acontece aqui, com data já alterada, comparando com a última cópia */
  var _r=render;
  render=function(){var out=_r.apply(this,arguments);try{var id=typeof activeCharacterId!=='undefined'?activeCharacterId:null;if(id!==lastId||last==null){undo=[];redo=[];lastId=id;last=snap(data)}ensureBtns();paint()}catch(e){}return out};
  document.addEventListener('keydown',function(e){
    if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
    var k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;
    var a=document.activeElement;if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))return;
    var h=document.getElementById('sheetHead60');if(!ctl()||!h||!h.getClientRects().length)return; /* só com a ficha à vista (o .hist60 é display:contents) */
    if(document.getElementById('mapStage')&&document.getElementById('mapStage').offsetParent)return; /* mapa tem o próprio Ctrl+Z */
    if(document.getElementById('modalWrap')&&document.getElementById('modalWrap').classList.contains('open'))return;
    e.preventDefault();step((k==='z'&&!e.shiftKey)?-1:1);
  });
  /* Reverter o Despertar */
  function revertAwaken(){
    var n=data.name||'Este personagem',hadTrack=!!(data.track||data.baseElement);
    openModal('REVERTER DESPERTAR',n,'<p>O personagem volta a <b>não ter despertado</b>.'+(hadTrack?' O Elemento Base, a Trilha e o Arquétipo escolhidos serão retirados e a Essência gasta nos talentos da Trilha volta.':'')+'</p><div class="notice">Dá para despertar de novo depois. Também funciona com Desfazer (←).</div>','Reverter Despertar',function(){
      var refund=0;
      try{var t=track();var el=t?t.stages.filter(function(s){return s.stage<=data.stage}):[];(data.activeTalents||[]).forEach(function(id){if(String(id).indexOf('track:')===0){var s=el[+String(id).split(':')[1]];if(s)refund+=Number(s.cost)||0}})}catch(e){}
      data.activeTalents=(data.activeTalents||[]).filter(function(id){return String(id).indexOf('track:')!==0});
      if(refund){var mx=E.maxStats(data);data.essence=Math.min(Number(mx&&mx.es)||Infinity,(Number(data.essence)||0)+refund)}
      data.awakened=false;delete data.awakenStage;delete data.awakenedAt;data.track='';data.archetype='';data.baseElement='';
      closeModal();save();toast('Despertar revertido.'+(refund?' +'+refund+' ES devolvidos.':''));
    });
  }
  var _rt=renderTracks;
  renderTracks=function(){
    var out=_rt.apply(this,arguments);
    try{var c=document.getElementById('awk27');
      if(c&&!data.freeMode&&(data.awakened===true||(data.awakened==null&&!!data.track))&&!c.querySelector('.awk-rev')){var b=document.createElement('button');b.type='button';b.className='btn small awk-rev';b.textContent='↩ Reverter Despertar';b.onclick=revertAwaken;c.appendChild(b)}}catch(e){}
    return out;
  };
})();
