/* ==========================================================================
   TULPA RPG — Mesa viva: retorno visual no mapa e Ações rápidas do Mestre
   Carrega ANTES de js/61-init.js. IIFE: publica só T3.mesaViva.

   - Números sobre os tokens quando Vital, Essência ou Lucidez mudam por
     qualquer caminho (cura, ficha, ritual, dano por turno), com a mesma
     privacidade das barras do token. O dano de um confronto já tem o seu
     próprio número (js/27) e não é repetido.
   - Colapso: pulso sombrio no token. Faixa discreta anunciando de quem é a vez.
   - Ações rápidas (só o Mestre): tecla R ou botão ✦ do mapa.
     Dano, cura, estados e iniciativa nos tokens marcados, usando as
     mesmas regras dos talentos (applyFxLocal) e com Desfazer. Shift+N passa
     o turno. Nenhuma tecla vale dentro de campo de texto ou janela aberta.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__mesaViva)return;
  window.__mesaViva=true;

  var RES=[['vital','VT','#7dffa8','#ff6b5b'],['essence','ES','#c9a2ff','#c9a2ff'],['lucidity','LUC','#7fe3ff','#ffc266']];
  var EL={'Fé':'#ffd36b','Natureza':'#8fe07a','Inexistência':'#b79bff','Ilusão':'#ff9be0','Verdade':'#7fe3ff','Sol':'#ffb04a','Desrealização':'#7fa8ff','Pofenia':'#ff7a9a','Confabulação':'#e0b07a','Metáfora':'#9ff0d0'};

  function mapOn(){return !!(MAP7.cv&&MAP7.cv.isConnected&&MAP7.cv.getClientRects().length)}
  function sees(ch,d){
    if(isGM6())return true;
    if(gmChar6(ch))return false;
    return !(d.hideStats&&ch.ownerId!==uid3());
  }

  /* ---------- 1) números quando um recurso muda ---------- */
  var seen={},dmgAt={};
  var _ft=floatTxt14;
  floatTxt14=function(cid,txt){
    if(/VT|ABSORVIDO/.test(String(txt)))dmgAt[cid]=Date.now();
    return _ft.apply(this,arguments);
  };
  function snap(ch,d){
    return {k:[!!ch._sheetAvailable,!!d._publico,M6.state.map?M6.state.map.key:''].join('|'),
      vital:Number(d.vital),essence:Number(d.essence),lucidity:Number(d.lucidity),col:Number(d.collapseCount)||0};
  }
  function watch(){
    if(document.hidden||!camp3()||!mapOn()){seen={};return}
    var next={};
    (M6.state.tokens||[]).forEach(function(t){
      var ch=charById(t.charId);if(!ch||ch.npcLite||next[ch.id])return;
      var d=dOf6(ch);if(!d)return;
      var now=snap(ch,d),was=seen[ch.id];next[ch.id]=now;
      if(!was||was.k!==now.k||!sees(ch,d))return;
      var n=0;
      RES.forEach(function(r){
        var dif=now[r[0]]-was[r[0]];if(!dif||!isFinite(dif))return;
        var txt=(dif>0?'+':'−')+Math.abs(dif)+' '+r[1],col=dif>0?r[2]:r[3],cid=ch.id;
        /* espera o confronto anunciar o próprio dano antes de repetir */
        setTimeout(function(){
          if(r[0]==='vital'&&dif<0&&Date.now()-(dmgAt[cid]||0)<2500)return;
          _ft(cid,txt,col);
        },r[0]==='vital'&&dif<0?700:60+140*n);
        n++;
      });
      if(now.col>was.col){
        _ft(ch.id,'COLAPSO','#d9b3ff');
        addFx14({kind:'pulse',cid:ch.id,col:'120,60,170',dur:1500});
      }
    });
    seen=next;
  }
  setInterval(function(){try{watch()}catch(e){console.warn('[viva] números',e)}},400);

  /* ---------- 2) aura de ritual ou talento ---------- */
  function aura(cid,element){
    if(!cid)return;
    var f={kind:'aura',cid:cid,col:EL[element]||'#ffe6a8',dur:1100};
    addFx14(f);cast6({t:'cbfx',f:f});
  }

  /* ---------- 3) faixa da vez ---------- */
  var turnKey='',bannerOff=0;
  function banner(){
    var e=curEntry(),cm=camp3()&&camp3().combat,key=e?cm.round+':'+cm.turnIndex+':'+e.characterId:'';
    if(key===turnKey||!mapOn())return;
    turnKey=key;
    var st=MAP7.stage,el=st.querySelector(':scope>.mv-turn');
    if(!key){if(el)el.hidden=true;return}
    var ch=charById(e.characterId);if(!ch)return;
    var mine=!isGM6()&&ch.ownerId===uid3(),tok=(M6.state.tokens||[]).find(function(t){return t.charId===ch.id});
    /* jogador não fica sabendo de quem está escondido */
    var nome=!isGM6()&&tok&&!mapTokVisible7(tok)?'???':nm(ch);
    if(!el){el=document.createElement('div');el.className='mv-turn';el.setAttribute('role','status');el.setAttribute('aria-live','polite');st.appendChild(el)}
    el.innerHTML='<small>Rodada '+(Number(cm.round)||1)+'</small><b>'+(mine?'Sua vez!':'Vez de '+esc(nome))+'</b>';
    el.classList.toggle('mine',mine);
    el.hidden=false;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
    clearTimeout(bannerOff);bannerOff=setTimeout(function(){el.hidden=true},2400);
  }
  setInterval(function(){try{banner()}catch(e){console.warn('[viva] faixa',e)}},350);

  /* ---------- 4) Ações rápidas do Mestre ---------- */
  var box=null,undo=[],armed=0,amount=5,res='vital',cond='caido';
  function targets(){
    var ids=selIds19();
    return (M6.state.tokens||[]).filter(function(t){return ids.indexOf(t.id)>=0}).map(function(t){return charById(t.charId)}).filter(function(c){return c&&!c.npcLite});
  }
  function keep(list){
    undo.push(list.map(function(ch){
      var d=dOf6(ch),s={};
      ['vital','vitalTemp','essence','lucidity','statuses','collapsePending','lucShieldUsed'].forEach(function(k){if(d[k]!==undefined)s[k]=JSON.parse(JSON.stringify(d[k]))});
      return {id:ch.id,s:s};
    }));
    if(undo.length>10)undo.shift();
  }
  function revert(){
    var u=undo.pop();if(!u){toast('Nada para desfazer.');return}
    u.forEach(function(x){var ch=charById(x.id);if(ch)mutateChar(ch,function(d){Object.keys(x.s).forEach(function(k){d[k]=JSON.parse(JSON.stringify(x.s[k]))})})});
    toast('↶ Ajuste desfeito.');done();
  }
  function done(){try{renderTable()}catch(e){}mapDraw7();paint()}
  function apply(list,fx,what){
    if(!list.length){toast('Marque um token com ficha no mapa.');return}
    keep(list);
    list.forEach(function(ch){applyFxLocal(ch,fx)});
    toast('✦ '+what+': '+(list.length===1?nm(list[0]):list.length+' alvos')+'.');
    done();
  }
  function change(sign){
    var n=Math.max(1,Math.min(999,Math.floor(amount)||1)),list=targets(),fx;
    if(res==='vital')fx={t:sign<0?'dmg':'heal',n:n};
    else if(res==='essence')fx={t:'es',n:sign*n};
    else fx={t:'luc',n:sign*n};
    var nome={vital:'VT',essence:'ES',lucidity:'LUC'}[res];
    if(res==='essence'&&sign<0){
      if(!list.length){toast('Marque um token com ficha no mapa.');return}
      keep(list);list.forEach(function(ch){mutateChar(ch,function(d){d.essence=Math.max(0,(Number(d.essence)||0)-n)})});
      toast('✦ −'+n+' ES.');done();return;
    }
    apply(list,fx,(sign<0?'−':'+')+n+' '+nome);
  }
  function status(on){
    var def=STATUS_BY_ID[cond];if(!def)return;
    apply(targets(),{t:'status',id:cond,on:on},(on?'Aplicado ':'Removido ')+def.name);
  }
  function initiative(btn){
    var list=targets(),cm=camp3()&&camp3().combat,inside=cm&&cm.active?(cm.order||[]).map(function(o){return o.characterId}):[];
    var ids=list.map(function(c){return c.id}).filter(function(id){return inside.indexOf(id)<0});
    if(!ids.length){toast(list.length?'Já estão na ordem de combate.':'Marque um token com ficha no mapa.');return}
    if(cm&&cm.active){cbAdd22(ids);return}
    if(Date.now()-armed>4000){armed=Date.now();btn.textContent='⚔ Confirmar: iniciar combate';return}
    armed=0;
    /* cbStart22 é a entrada de combate da IA e marca aiCb, que encerra a luta sem
       inimigo em contato: luta começada pelo Mestre só termina quando ele mandar */
    cbStart22(ids).then(function(){if(M6.state.aiCb)setState6({aiCb:null})});
  }
  function nextTurn(){
    var cm=camp3()&&camp3().combat;
    if(!cm||!cm.active){toast('Não há combate ativo.');return}
    window.tulpaAdvanceTurn&&window.tulpaAdvanceTurn(true,true);
  }

  function build(){
    var st=MAP7.stage;
    if(box&&box.isConnected&&box.parentNode===st)return box;
    box=document.createElement('div');box.className='mv-quick';box.hidden=true;
    box.setAttribute('role','dialog');box.setAttribute('aria-label','Ações rápidas do Mestre');
    box.innerHTML='<div class="mv-head"><b>✦ Ações rápidas</b><button type="button" class="mv-x" data-q="close" aria-label="Fechar as ações rápidas">✕</button></div>'+
      '<p class="mv-who" role="status"></p>'+
      '<div class="mv-row"><label>Quanto <input type="number" data-in="n" min="1" max="999" inputmode="numeric"></label>'+
        '<label>De <select data-in="res"><option value="vital">Vital</option><option value="essence">Essência</option><option value="lucidity">Lucidez</option></select></label></div>'+
      '<div class="mv-row"><button type="button" class="btn small danger" data-q="minus">− Tirar</button><button type="button" class="btn small primary" data-q="plus">＋ Recuperar</button></div>'+
      '<div class="mv-row"><label class="mv-grow">Estado <select data-in="st"></select></label></div>'+
      '<div class="mv-row"><button type="button" class="btn small" data-q="on">Aplicar</button><button type="button" class="btn small" data-q="off">Remover</button></div>'+
      '<div class="mv-row"><button type="button" class="btn small" data-q="init">⚔ Pôr na iniciativa</button><button type="button" class="btn small" data-q="next" title="Atalho: Shift+N">⏭ Passar turno</button></div>'+
      '<div class="mv-row"><button type="button" class="btn small" data-q="undo">↶ Desfazer</button></div>';
    var sel=box.querySelector('[data-in=st]');
    STATUS_DEFS.slice().sort(function(a,b){return a.name.localeCompare(b.name,'pt-BR')}).forEach(function(s){
      var o=document.createElement('option');o.value=s.id;o.textContent=s.name;sel.appendChild(o);
    });
    box.addEventListener('input',function(e){
      var k=e.target.dataset.in;
      if(k==='n')amount=Number(e.target.value);else if(k==='res')res=e.target.value;else if(k==='st')cond=e.target.value;
    });
    box.addEventListener('click',function(e){
      var b=e.target.closest('[data-q]');if(!b||b.disabled)return;
      var q=b.dataset.q;
      if(q==='close')close();else if(q==='minus')change(-1);else if(q==='plus')change(1);
      else if(q==='on')status(true);else if(q==='off')status(false);
      else if(q==='init')initiative(b);else if(q==='next')nextTurn();else if(q==='undo')revert();
    });
    box.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}});
    box.addEventListener('pointerdown',function(e){e.stopPropagation()});
    st.appendChild(box);
    return box;
  }
  /* com o foco no painel, setas, Espaço, Q e E não movem o token */
  var _kok=keyOk10;
  keyOk10=function(e){if(e.target&&e.target.closest&&e.target.closest('.mv-quick'))return false;return _kok.apply(this,arguments)};
  function paint(){
    if(!box||box.hidden)return;
    var list=targets(),who=box.querySelector('.mv-who'),cm=camp3()&&camp3().combat;
    var txt=list.length?list.slice(0,4).map(nm).join(', ')+(list.length>4?' e mais '+(list.length-4):''):'Toque num token do mapa para escolher o alvo.';
    if(who.textContent!==txt)who.textContent=txt;
    box.querySelectorAll('[data-q=minus],[data-q=plus],[data-q=on],[data-q=off],[data-q=init]').forEach(function(b){if(b.disabled===!!list.length)b.disabled=!list.length});
    var nx=box.querySelector('[data-q=next]'),off=!(cm&&cm.active);if(nx.disabled!==off)nx.disabled=off;
    var un=box.querySelector('[data-q=undo]');if(un.disabled===!!undo.length)un.disabled=!undo.length;
    var ini=box.querySelector('[data-q=init]');if(ini.textContent!=='⚔ Pôr na iniciativa'&&Date.now()-armed>4000)ini.textContent='⚔ Pôr na iniciativa';
  }
  function open(){
    if(!isGM6()||!mapOn())return false;
    var b=build();b.hidden=false;MAP7.stage.classList.add('mv-on');
    b.querySelector('[data-in=n]').value=amount;b.querySelector('[data-in=res]').value=res;b.querySelector('[data-in=st]').value=cond;
    paint();
    (b.querySelector('[data-q=minus]:not(:disabled)')||b.querySelector('.mv-x')).focus({preventScroll:true});
    return true;
  }
  function close(){
    if(!box||box.hidden)return;
    var had=box.contains(document.activeElement);box.hidden=true;MAP7.stage.classList.remove('mv-on');
    if(had&&MAP7.cv)MAP7.cv.focus({preventScroll:true});
  }
  function toggle(){if(box&&!box.hidden)close();else open()}
  setInterval(function(){try{if(box&&!box.hidden){if(!isGM6())close();else paint()}}catch(e){}},500);

  /* botão na barra de ferramentas do mapa (só o Mestre) */
  function toolButton(){
    var bar=$('mapTools');if(!bar)return;
    var b=bar.querySelector('.mv-open');
    if(!isGM6()){if(b)b.remove();return}
    if(b)return;
    var row=bar.querySelector('.mt-row');if(!row)return;
    b=document.createElement('button');b.type='button';b.className='mt-btn mv-open';b.textContent='✦';
    b.title='Ações rápidas do Mestre (R)';b.setAttribute('aria-label','Ações rápidas do Mestre');
    b.onclick=toggle;
    /* logo depois de mover e ▣: também cabe na tela do celular */
    row.insertBefore(b,row.children[2]||null);
  }
  var _mt=mapTools7;
  mapTools7=function(){var out=_mt.apply(this,arguments);try{toolButton()}catch(e){}return out};
  setInterval(function(){try{if(MAP7.cv&&camp3())toolButton()}catch(e){}},1500);

  function typing(el){return !!(el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))}
  document.addEventListener('keydown',function(e){
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||typing(e.target))return;
    if(!camp3()||!isGM6()||!mapOn())return;
    if(document.getElementById('modalWrap')&&document.getElementById('modalWrap').classList.contains('open'))return;
    if(document.body.classList.contains('doc-open')||(typeof MG!=='undefined'&&MG.open))return;
    if(e.code==='KeyR'&&!e.shiftKey){e.preventDefault();toggle()}
    else if(e.code==='KeyN'&&e.shiftKey){e.preventDefault();nextTurn()}
  });
  M6.hooks.leave.push(function(){seen={};undo=[];turnKey='';if(MAP7.stage)MAP7.stage.classList.remove('mv-on');if(box){box.remove();box=null}});

  T3.mesaViva={aura:aura,open:open,close:close,toggle:toggle,colors:EL,undoSize:function(){return undo.length}};
})();
