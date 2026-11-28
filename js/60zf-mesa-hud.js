/* ==========================================================================
   TULPA RPG — Onda 4 (28/11) · Botões rápidos da Mesa: Rolagens e Recursos
   Carrega ANTES de js/61-init.js. IIFE estrita: nenhum nome global novo.
   Publica T3.resShown() e T3.mesaHud = { closeRolls, openRolls, toggleRes }.

   - "Rolagens": painel sobre o mapa para rolar sem sair da Mesa, com o
     histórico ao lado (o mesmo do painel).
   - "Recursos": mostra ou esconde Vital, Essência e Lucidez nesta tela
     (cartões, quadro sobre o mapa e barras nos tokens). A escolha é do
     aparelho e começa recolhida para o jogador. Com combate ativo os recursos
     aparecem para todos; quando ele acaba, volta a escolha de antes.
     Nada disso grava na mesa nem muda quem pode ver o quê: ficha com status
     ocultos continua oculta e criaturas do Mestre não entram no quadro.
   - Menu do token (só o Mestre): falar como, recursos e ações da ficha.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__mesaHud)return;
  window.__mesaHud=true;

  var camp='',combat=false,over=null,PREF=null,prefKey='',last=null;
  var nodes=null,pick='',obs=null,histSrc=null;
  function h(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

  /* ---------- preferência de recursos ---------- */
  function key(){return 'tulpa_res_'+(uid3()||'x')}
  function pref(){
    var gm=isGM6(),k=key()+(gm?'|m':'|j');
    if(prefKey!==k){prefKey=k;var v=null;try{v=localStorage.getItem(key())}catch(e){}PREF=v==='1'?true:v==='0'?false:gm}
    return PREF;
  }
  /* a escolha feita durante um combate vale só para ele */
  function track(){
    var c=camp3(),id=(c&&c.id)||'',on=!!(c&&c.combat&&c.combat.active);
    if(id!==camp||on!==combat){camp=id;combat=on;over=null}
  }
  function shown(){track();return combat?over!==false:pref()}
  function toggleRes(){
    var v=!shown();
    if(combat)over=v;
    else{PREF=v;try{localStorage.setItem(key(),v?'1':'0')}catch(e){}}
    apply();
  }
  T3.resShown=shown;

  var SVG={
    dado:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l8 4.6v8.8L12 21l-8-4.6V7.6z"/><path d="M12 3l4.2 11.2H7.8zM4 7.6l3.8 6.6L4 16.4M20 7.6l-3.8 6.6 3.8 2.2M7.8 14.2L12 21l4.2-6.8"/></svg>',
    vida:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20s-8-4.9-8-11a4.4 4.4 0 018-2.5A4.4 4.4 0 0120 9c0 6.1-8 11-8 11z"/><path d="M5 12h4l1.5-3 3 6 1.5-3h4"/></svg>'
  };
  function build(st){
    if(nodes&&nodes.hud.parentNode===st)return nodes;
    var hud=document.createElement('div');hud.id='mesaHud';hud.className='mesa-hud';hud.setAttribute('role','group');hud.setAttribute('aria-label','Atalhos da Mesa');
    hud.innerHTML='<button type="button" class="mh-btn" data-hud="rolls" aria-expanded="false" aria-controls="mesaRolls" title="Rolagens: rolar e ver o histórico">'+SVG.dado+'<span class="mh-lbl">Rolagens</span></button>'+
      '<button type="button" class="mh-btn" data-hud="res" aria-pressed="false" title="Recursos: mostrar ou esconder Vital, Essência e Lucidez">'+SVG.vida+'<span class="mh-lbl">Recursos</span></button>';
    var res=document.createElement('div');res.id='mesaRes';res.className='mesa-res';res.hidden=true;res.setAttribute('role','region');res.setAttribute('aria-label','Recursos dos personagens');res.tabIndex=0;
    var rolls=document.createElement('div');rolls.id='mesaRolls';rolls.className='mesa-rolls mesa-pop';rolls.hidden=true;rolls.setAttribute('role','dialog');rolls.setAttribute('aria-labelledby','mesaRollsT');
    rolls.innerHTML='<div class="mp-head"><h3 id="mesaRollsT">Rolagens</h3><button type="button" class="mp-x" data-hud="close" aria-label="Fechar as rolagens">✕</button></div>'+
      '<div class="mr-body"><div class="mr-who" role="group" aria-label="Rolar por"></div><div class="mr-roll"></div><h4>Histórico</h4><div class="mr-hist roll-history-list" aria-live="polite"></div></div>';
    st.appendChild(hud);st.appendChild(res);st.appendChild(rolls);
    nodes={hud:hud,res:res,rolls:rolls,btnRolls:hud.querySelector('[data-hud="rolls"]'),btnRes:hud.querySelector('[data-hud="res"]'),
      who:rolls.querySelector('.mr-who'),roll:rolls.querySelector('.mr-roll'),hist:rolls.querySelector('.mr-hist')};
    hud.addEventListener('click',onClick);rolls.addEventListener('click',onClick);
    rolls.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeRolls()}});
    return nodes;
  }
  function onClick(e){
    var b=e.target.closest('button');if(!b)return;
    var a=b.dataset.hud;
    if(a==='rolls'){if(nodes.rolls.hidden)openRolls();else closeRolls();return}
    if(a==='res'){toggleRes();return}
    if(a==='close'){closeRolls();return}
    if(b.dataset.who){pick=b.dataset.who;paintRolls();return}
    var ch=charById(pick);if(!ch)return;
    if(b.dataset.attr)rollAttr6(ch,b.dataset.attr).catch(function(x){fail3('rolagem',x)});
    else if(b.dataset.mr==='picker')openRollPicker6(ch);
  }

  /* ---------- quadro de recursos sobre o mapa ---------- */
  /* só personagens de jogadores, os mesmos que já aparecem nos cartões */
  function rows(){
    var gm=isGM6(),me=uid3();
    return seats6().players.filter(function(s){return gm||inScene(s.ch)||s.uid===me}).map(function(s){
      var ch=s.ch,d=dOf6(ch),hid=!!d.hideStats&&!gm&&s.uid!==me,mx=hid?null:dmax(d);
      return{id:ch.id,n:nm(ch),hid:hid,v:hid?[]:[['VT','vt',Number(d.vital)||0,mx.vt],['ES','es',Number(d.essence)||0,mx.es],['LU','luc',Number(d.lucidity)||0,mx.luc]],tmp:hid?0:Math.max(0,Number(d.vitalTemp)||Number(d.temp)||0)};
    });
  }
  function paintRes(on){
    var box=nodes.res,list=on?rows():[];
    var sig=JSON.stringify(list);
    if(box.hidden!==!list.length)box.hidden=!list.length;
    if(box.dataset.sig===sig)return;box.dataset.sig=sig;
    box.innerHTML=list.map(function(r){
      return '<div class="mres-it"><b>'+h(r.n)+(r.tmp?' <small>+'+r.tmp+' temp.</small>':'')+'</b>'+(r.hid?'<span class="mres-hid">Status ocultos</span>':'<div class="mres-bars">'+r.v.map(function(x){var p=x[3]?Math.max(0,Math.min(100,x[2]/x[3]*100)):0;return '<span class="mres-v"><span class="mres-t">'+x[0]+' <em>'+x[2]+'/'+x[3]+'</em></span><span class="resource-bar '+x[1]+'" aria-hidden="true"><span style="width:'+p+'%"></span></span></span>'}).join('')+'</div>')+'</div>';
    }).join('');
  }

  /* ---------- rolagens ---------- */
  function mine(){
    var me=uid3(),gm=isGM6(),l=chars3().filter(function(c){return gm||(!!me&&c.ownerId===me)});
    if(gm){var sp=T3.palco&&T3.palco.current();l.sort(function(a,b){return (sp&&sp.id===b.id?1:0)-(sp&&sp.id===a.id?1:0)||(gmChar6(b)?1:0)-(gmChar6(a)?1:0)})}
    else if(M6.myChar)l.sort(function(a,b){return (b.id===M6.myChar?1:0)-(a.id===M6.myChar?1:0)});
    return l;
  }
  function paintRolls(){
    if(!nodes||nodes.rolls.hidden)return;
    var l=mine();if(!l.some(function(c){return c.id===pick}))pick=l.length?l[0].id:'';
    var ch=pick?charById(pick):null,d=ch?dOf6(ch):null,m=d?E.computeMods(d):null;
    var sig=[l.map(function(c){return c.id+nm(c)}).join(),pick,ch?ATTR8.map(function(a){return attrDice6(d,a,m)}).join():''].join('|');
    if(nodes.roll.dataset.sig!==sig){
      var foco=document.activeElement&&nodes.rolls.contains(document.activeElement)?document.activeElement:null;
      var fk=foco?(foco.dataset.who?'[data-who="'+foco.dataset.who+'"]':foco.dataset.attr?'[data-attr="'+foco.dataset.attr+'"]':foco.dataset.mr?'[data-mr]':''):'';
      nodes.roll.dataset.sig=sig;
      nodes.who.innerHTML=l.length>1?l.map(function(c){return '<button type="button" class="btn small" data-who="'+h(c.id)+'" aria-pressed="'+(c.id===pick?'true':'false')+'">'+h(nm(c))+'</button>'}).join(''):'';
      nodes.who.hidden=l.length<2;
      nodes.roll.innerHTML=ch?'<button type="button" class="btn primary mr-main" data-mr="picker">🎲 Rolar perícia ou especialização</button><h4>Atributo puro de '+h(nm(ch))+'</h4><div class="mr-attrs">'+ATTR8.map(function(a){return '<button type="button" class="mesa-skill" data-attr="'+a+'"><b>'+a+'</b><small>'+attrDice6(d,a,m)+'d20</small></button>'}).join('')+'</div>':'<p class="sub">Crie um personagem para rolar pela Mesa.</p>';
      if(fk){var f=nodes.rolls.querySelector(fk);if(f)f.focus({preventScroll:true})}
    }
    paintHist();
  }
  function paintHist(){
    if(!nodes||nodes.rolls.hidden)return;
    var src=document.getElementById('rollHistoryList');
    if(src!==histSrc){if(obs)obs.disconnect();histSrc=src;if(src){obs=new MutationObserver(paintHist);obs.observe(src,{childList:true})}}
    var html=src?Array.prototype.slice.call(src.children,0,12).map(function(n){return n.outerHTML}).join(''):'';
    if(!html)html='<div class="empty">Nenhuma rolagem registrada ainda.</div>';
    if(nodes.hist.__html!==html){nodes.hist.__html=html;nodes.hist.innerHTML=html}
  }
  function openRolls(){
    apply();if(!nodes)return;
    try{T3.palco&&T3.palco.close()}catch(e){}
    nodes.rolls.hidden=false;nodes.btnRolls.setAttribute('aria-expanded','true');document.body.classList.add('rolls-aberto');
    nodes.roll.dataset.sig='';paintRolls();
    var f=nodes.rolls.querySelector('[data-mr]')||nodes.rolls.querySelector('.mp-x');if(f)f.focus({preventScroll:true});
  }
  function closeRolls(){
    if(!nodes||nodes.rolls.hidden)return;
    var devolve=nodes.rolls.contains(document.activeElement);
    nodes.rolls.hidden=true;nodes.btnRolls.setAttribute('aria-expanded','false');document.body.classList.remove('rolls-aberto');
    if(obs){obs.disconnect();obs=null;histSrc=null}
    if(devolve)nodes.btnRolls.focus({preventScroll:true});
  }

  function apply(){
    if(!camp3())return;
    var on=shown(),b=document.body;
    if(b.classList.contains('mesa-res-off')===on)b.classList.toggle('mesa-res-off',!on);
    var st=MAP7&&MAP7.stage;if(!st||!st.isConnected||!st.querySelector('canvas'))return;
    var n=build(st),p=on?'true':'false';
    if(n.btnRes.getAttribute('aria-pressed')!==p)n.btnRes.setAttribute('aria-pressed',p);
    var lbl=(on?'Esconder':'Mostrar')+' Vital, Essência e Lucidez'+(combat?' (combate em andamento)':'');
    if(n.btnRes.getAttribute('aria-label')!==lbl)n.btnRes.setAttribute('aria-label',lbl);
    paintRes(on);paintRolls();
    if(last!==on){last=on;try{mapDraw7()}catch(e){}}
  }
  function safe(){try{apply()}catch(e){console.warn('[mesa] atalhos',e)}}
  var _lay=layoutMesa6;layoutMesa6=function(){_lay.apply(this,arguments);safe()};T3.mesaLayout=layoutMesa6;
  var _rc=renderCombatUI;renderCombatUI=function(){_rc.apply(this,arguments);safe()};
  onState6(safe);
  M6.hooks.leave.push(function(){closeRolls();if(nodes){nodes.hud.remove();nodes.res.remove();nodes.rolls.remove()}nodes=null;pick='';camp='';combat=false;over=null;prefKey='';last=null;document.body.classList.remove('mesa-res-off')});

  /* ---------- menu do token (Mestre) ---------- */
  var _menu=mapMenu7;
  mapMenu7=function(t){
    var r=_menu.apply(this,arguments);
    try{menuExtra(t)}catch(e){console.warn('[mesa] menu do token',e)}
    return r;
  };
  function menuExtra(t){
    var m=document.getElementById('mapMenu');
    if(!t||!m||m.hidden||!isGM6()||t.npc)return;
    var ch=charById(t.charId);if(!ch||ch.npcLite)return;
    var d=dOf6(ch),mx=dmax(d),cm=camp3().combat,cb=!!(cm&&cm.active),fora=cb&&!(cm.order||[]).some(function(o){return o.characterId===ch.id});
    var sp=T3.palco&&T3.palco.current(),fala=!!(sp&&sp.mode==='char'&&sp.id===ch.id);
    var box=document.createElement('div');box.className='mm-ficha';
    box.innerHTML='<div class="mm-row"><button type="button" class="mt-chip" data-mm="palco">'+(fala?'🎭 Tirar do palco':'🎭 Pôr para falar')+'</button>'+(fora?'<button type="button" class="mt-chip" data-mm="init">⚔ Adicionar à ordem</button>':'')+'</div>'+
      [['Vital','vital',mx.vt],['Essência','essence',mx.es],['Lucidez','lucidity',mx.luc]].map(function(x){var v=Number(d[x[1]])||0;return '<div class="mm-row mm-res"><span class="sub">'+x[0]+' <b>'+v+'/'+x[2]+'</b></span>'+[-5,-1,1,5].map(function(k){return '<button type="button" class="mt-chip" data-mres="'+x[1]+'|'+k+'" aria-label="'+x[0]+' '+(k>0?'mais ':'menos ')+Math.abs(k)+'">'+(k>0?'+':'−')+Math.abs(k)+'</button>'}).join('')+'</div>'}).join('')+
      '<div class="mm-row"><button type="button" class="mt-chip" data-mm="roll">🎲 Rolar</button><button type="button" class="mt-chip" data-mm="sheet">Abrir ficha</button><button type="button" class="mt-chip" data-mm="st">☠ Estados</button></div>'+
      '<div class="mm-row"><button type="button" class="mt-chip" data-mm="hide">'+(d.hideStats?'👁 Mostrar status':'🙈 Ocultar status')+'</button><button type="button" class="mt-chip" data-mm="scene"'+(cb?' disabled':'')+'>'+(inScene(ch)?'◉ Na cena':'◌ Fora da cena')+'</button></div>';
    m.appendChild(box);
    var reabrir=function(){setTimeout(function(){var q=(M6.state.tokens||[]).find(function(k){return k.id===t.id});if(q&&!m.hidden)mapMenu7(q)},80)};
    Array.prototype.forEach.call(box.querySelectorAll('button'),function(b){b.onclick=function(){
      if(b.dataset.mres){var q=b.dataset.mres.split('|');adjustResource(ch.id,q[0],Number(q[1]));reabrir();return}
      var a=b.dataset.mm;
      if(a==='palco'){T3.palco.select(fala?'none':'char',fala?'':ch.id);reabrir()}
      else if(a==='init'){mapMenu7(null);cbAdd22([ch.id])}
      else if(a==='roll'){mapMenu7(null);openRollPicker6(ch)}
      else if(a==='sheet'){mapMenu7(null);loadCharacter(ch.id)}
      else if(a==='st'){mapMenu7(null);masterStatuses(ch)}
      else if(a==='hide'){toggleHideStats(ch);reabrir()}
      else if(a==='scene'){if(window.tulpaSetCharacterPresence){Promise.resolve(window.tulpaSetCharacterPresence(ch.id,!inScene(ch))).then(reabrir)}}
    }});
    /* o menu cresceu: volta para dentro do palco */
    var W=MAP7.stage.clientWidth,H=MAP7.stage.clientHeight;
    m.style.left=Math.max(6,Math.min(W-m.offsetWidth-6,parseFloat(m.style.left)||6))+'px';
    m.style.top=Math.max(6,Math.min(H-m.offsetHeight-6,parseFloat(m.style.top)||6))+'px';
  }

  T3.mesaHud={openRolls:openRolls,closeRolls:closeRolls,toggleRes:toggleRes,paint:safe};
})();
