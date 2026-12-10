/* ==========================================================================
   TULPA RPG — Onda 4 (28/11) · Bestiário no mapa
   Carrega ANTES de js/61-init.js. IIFE estrita: nenhum nome global novo.
   Publica T3.bestia = { invoke, sizeOf, icon, photo, cached, formHtml,
   formBind, formApply, drop }.

   - "＋ Adicionar como Token no Mapa" (cartões do Bestiário no Manual e janela
     Tokens): cria a ficha da criatura pelo fluxo que já existe (T3.npcData +
     tulpaInsertChar, com beastId) e põe o token no mapa, com retrato e tamanho.
   - Foto própria opcional por criatura (central ⚙️): fica em campaign_blobs
     `beastimg:<id>`, só para o Mestre; na regra vai apenas a versão (`im`).
     Sem foto, o retrato é um ícone desenhado no aparelho.
   - Iniciativa, trava de turno e benefícios de atributo não mudam.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__bestia)return;
  window.__bestia=true;

  /* cor do ícone por Elemento (só desenho no canvas, não é estilo de interface) */
  var CORES={'Fé':'#8a6d1f','Natureza':'#3f6b32','Inexistência':'#453a66','Ilusão':'#74408c','Verdade':'#276977','Sol':'#9a5a14','Desrealização':'#33508a','Pofenia':'#86324f','Confabulação':'#5a5e27','Metáfora':'#8c4430'};
  var ICO={},FOTO={},LENDO={},PEND={},ED=null;
  function h(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function lista(){try{return T3.beasts?T3.beasts():[]}catch(e){return[]}}
  function beast(id){return lista().find(function(b){return b.id===id})||null}
  function hash(s){var x=2166136261;for(var i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}return (x>>>0).toString(36)+'.'+s.length}
  function prefOculto(){try{return localStorage.getItem('tulpa_tok36_hid')==='1'}catch(e){return false}}

  /* tamanho no mapa: o que o Mestre escolheu na criatura; senão, pelo tipo */
  function sizeOf(b){var n=Math.round(Number(b&&b.size));if(n>=1&&n<=3)return n;return b&&(b.tier==='Chefe'||b.tier==='Entidade')?2:1}

  /* ---------- retrato ---------- */
  function icon(b){
    b=b||{};
    var nome=String(b.name||'?').trim(),key=nome+'|'+(b.el||'')+'|'+(b.tier||'');if(ICO[key])return ICO[key];
    var c=document.createElement('canvas');c.width=c.height=128;var x=c.getContext('2d');
    var cor=CORES[b.el]||'#4a4d57';
    var g=x.createRadialGradient(44,36,8,64,64,92);g.addColorStop(0,cor);g.addColorStop(1,'#14121a');
    x.fillStyle=g;x.fillRect(0,0,128,128);
    /* olhos e presas: lê como criatura mesmo no token pequeno */
    x.fillStyle='rgba(255,255,255,.92)';
    [[40,1],[88,-1]].forEach(function(o){x.beginPath();x.moveTo(o[0]-14*o[1],34);x.quadraticCurveTo(o[0],26,o[0]+14*o[1],46);x.quadraticCurveTo(o[0]-4*o[1],52,o[0]-14*o[1],34);x.fill()});
    var sig=nome.split(/\s+/).filter(function(w){return w.length>2||!/^(de|da|do|o|a|e)$/i.test(w)}).slice(0,2).map(function(w){return [...w][0]||''}).join('').toUpperCase()||'?';
    x.font='700 46px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(sig,64,86);
    var pts={'Elite':1,'Entidade':2,'Chefe':3}[b.tier]||0;
    for(var i=0;i<pts;i++){x.beginPath();x.arc(64+(i-(pts-1)/2)*14,114,4,0,Math.PI*2);x.fillStyle='#f0c85a';x.fill()}
    return ICO[key]=c.toDataURL('image/jpeg',.82);
  }
  function chave(b){return b.id+'|'+b.im}
  /* foto própria já lida neste aparelho (ou null) */
  function cached(id){var b=beast(id);return b&&b.im&&FOTO[chave(b)]||null}
  function photo(id){
    var b=beast(id);if(!b||!b.im)return Promise.resolve(null);
    var k=chave(b);if(FOTO[k])return Promise.resolve(FOTO[k]);
    if(LENDO[k])return LENDO[k];
    return LENDO[k]=Promise.resolve(blobGet6('beastimg:'+id)).then(function(v){
      if(v&&avOk(v)){FOTO[k]=v;delete LENDO[k];try{window.dispatchEvent(new CustomEvent('tulpa:npclib'))}catch(e){}return v}
      return null; /* a promessa fica guardada: arquivo ausente não é pedido a cada redesenho */
    }).catch(function(e){delete LENDO[k];console.warn('[bestiário] foto',e);return null});
  }

  /* ---------- invocar ---------- */
  /* "Capanga Urbano", "Capanga Urbano 2", "Capanga Urbano 3"… */
  function nomeLivre(base){
    var usados={};chars3().forEach(function(c){usados[nm(c).toLowerCase()]=1});
    Object.keys(PEND).forEach(function(n){usados[n.toLowerCase()]=1});
    if(!usados[base.toLowerCase()])return base;
    var i=2;while(usados[(base+' '+i).toLowerCase()])i++;return base+' '+i;
  }
  /* quadrado livre de lado s o mais perto possível do centro da câmera do Mestre */
  function lugar(s){
    var g=mapCfg7(),W=mapWorld7(),toks=M6.state.tokens||[];
    var mx=Math.max(0,g.cols-s),my=Math.max(0,g.rows-s);
    var cx=Math.max(0,Math.min(mx,Math.round((MAP7.cam.x*W.W-g.ox)/g.cell-s/2))),cy=Math.max(0,Math.min(my,Math.round((MAP7.cam.y*W.H-g.oy)/g.cell-s/2)));
    var livre=function(x,y){return !toks.some(function(t){var z=t.s||1;return x<t.x+z-.01&&t.x<x+s-.01&&y<t.y+z-.01&&t.y<y+s-.01})};
    var R=Math.max(g.cols,g.rows);
    for(var r=0;r<=R;r++){
      for(var dy=-r;dy<=r;dy++)for(var dx=-r;dx<=r;dx++){
        if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
        var x=cx+dx,y=cy+dy;if(x<0||y<0||x>mx||y>my)continue;
        if(livre(x,y))return{x:x,y:y};
      }
    }
    return{x:cx,y:cy};
  }
  function invoke(id,opts){
    var nada=Promise.resolve(null);
    if(!isGM6()){toast('Só o Mestre invoca criaturas.');return nada}
    var b=beast(id);if(!b){toast('Não encontrei essa criatura no Bestiário.');return nada}
    var c=camp3();
    if(!c||typeof window.tulpaInsertChar!=='function'||!cloud6()){toast('Entre numa campanha na nuvem para invocar criaturas.');return nada}
    if(M6.campId!==c.id||!M6.loaded){toast('A Mesa ainda está carregando. Tente de novo em instantes.');return nada}
    var oculto=opts&&opts.hidden!=null?!!opts.hidden:prefOculto(),nome=nomeLivre(b.name),s=sizeOf(b);
    PEND[nome]=1;
    return photo(id).then(function(f){
      var d=T3.npcData(b),img=f||icon(b);
      d.name=nome;d.avatar=img;d.tokenAvatar=img;
      return window.tulpaInsertChar('Mestre',{hidden:oculto,boss:b.tier!=='Capanga',data:d,open:false});
    }).then(function(cid){
      if(!cid)return null; /* o erro já foi avisado por quem grava */
      if(!camp3()||camp3().id!==c.id||M6.campId!==c.id)return null;
      var p=(opts&&opts.at)||lugar(s),tok={id:'k'+rid(),charId:cid,x:p.x,y:p.y,s:s,a:Math.PI/2};
      setState6({tokens:(M6.state.tokens||[]).concat([tok])});
      try{fx5('confirm')}catch(e){}
      try{mapDraw7()}catch(e){}
      var cb=c.combat&&c.combat.active;
      toast(nome+' entrou no mapa'+(oculto?', oculto dos jogadores':'')+'.'+(cb?' Para lutar agora, toque no token e adicione à ordem.':''));
      return{charId:cid,tokenId:tok.id,name:nome};
    }).catch(function(e){console.warn('[bestiário] invocar',e);toast('Não consegui invocar a criatura: '+((e&&e.message)||'erro')+'.');return null})
      .then(function(r){delete PEND[nome];return r});
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-tok36]');if(!b)return;
    e.preventDefault();
    if(b.getAttribute('aria-busy')==='true')return;
    var bid=b.dataset.tok36,bb=beast(bid);
    if(bb&&isGM6()&&T3.placeThen&&T3.placeThen(bb.name,function(wx,wy){invoke(bid,{at:T3.placeCell(wx,wy,sizeOf(bb))})}))return;
    b.setAttribute('aria-busy','true');
    invoke(bid).then(function(){b.removeAttribute('aria-busy')});
  });
  document.addEventListener('change',function(e){
    var i=e.target.closest&&e.target.closest('[data-tok36-hid]');if(!i)return;
    try{localStorage.setItem('tulpa_tok36_hid',i.checked?'1':'0')}catch(x){}
    Array.prototype.forEach.call(document.querySelectorAll('[data-tok36-hid]'),function(o){o.checked=i.checked});
  });

  /* ---------- ficha própria para a cópia de um token (js/32, "Duplicar Token" e Ctrl+V) ----------
     A cópia leva a ficha do original como está (com o que o Mestre editou) e passa a ser independente.
     Criatura do Bestiário entra inteira: recursos cheios e sem estados. Devolve o id ou null. */
  function cloneSheet(charId){
    var nada=Promise.resolve(null),src=charById(charId),c=camp3();
    if(!isGM6()||!src||src.npcLite||(src.ownerId&&!gmChar6(src)))return nada; /* ficha de jogador nunca é copiada */
    if(!c||typeof window.tulpaInsertChar!=='function'||!cloud6()){toast('Entre numa campanha na nuvem para duplicar fichas.');return nada}
    if(!src._sheetAvailable&&charId!==activeCharacterId){toast('A ficha de '+nm(src)+' ainda não foi carregada. Tente de novo.');return nada}
    var d0=dOf6(src),d=JSON.parse(JSON.stringify(d0)),nome=nomeLivre(String(nm(src)).replace(/\s+\d+$/,''));
    delete d.dropsIn;
    if(d.beastId){
      var mx=E.maxStats(d),vt=Number(d.beastMax)||mx.vt;
      d.vital=Math.min(mx.vt,vt);d.vitalTemp=Math.max(0,vt-mx.vt);d.essence=mx.es;d.lucidity=mx.luc;
      d.statuses=[];d.activeEffects=[];d.phaseDone=[];delete d.reacao;delete d.lucShieldUsed;
    }
    d.name=nome;PEND[nome]=1;
    var opts={hidden:!inScene(src),boss:!!d0.hideStats,data:d,open:false,vocations:src.vocations,tracks:src.tracks};
    return Promise.resolve(window.tulpaInsertChar('Mestre',opts)).catch(function(e){console.warn('[bestiário] duplicar',e);return null})
      .then(function(id){delete PEND[nome];return id||null});
  }

  /* ---------- janela Tokens: criaturas prontas para invocar ---------- */
  var _tm=mapTokensModal7;
  mapTokensModal7=function(){
    _tm.apply(this,arguments);
    try{
      var l=document.getElementById('tkList');if(!l||!isGM6()||document.getElementById('beastTk'))return;
      var d=document.createElement('details');d.id='beastTk';d.className='bt-box';
      d.innerHTML='<summary>👹 Bestiário: invocar criatura</summary><label class="t3-check"><input type="checkbox" data-tok36-hid'+(prefOculto()?' checked':'')+'> Entrar oculto dos jogadores</label><ul class="mu-list tk-list">'+
        lista().map(function(b){var s=sizeOf(b);return '<li><img class="npc-prev bt-mini" alt="" src="'+h(cached(b.id)||icon(b))+'"><span class="mu-t">'+h(b.name)+' <small>'+h(b.tier||'Inimigo')+' · '+s+'×'+s+'</small></span><button type="button" class="btn small" data-tok36="'+h(b.id)+'" aria-label="Adicionar '+h(b.name)+' como token no mapa">＋ Adicionar como Token no Mapa</button></li>'}).join('')+'</ul>';
      var depois=document.getElementById('npcLibBox')||l;depois.after(d);
    }catch(e){console.warn('[bestiário] janela',e)}
  };

  /* ---------- central ⚙️: tamanho e foto do token ---------- */
  function formHtml(c){
    var s=Math.round(Number(c&&c.size));
    return '<fieldset class="sys29-fs bt-form"><legend>Token no mapa</legend>'+
      '<label class="field"><span class="field-label">Tamanho</span><select id="e29size"><option value="">Automático pelo tipo</option>'+[1,2,3].map(function(n){return '<option value="'+n+'"'+(s===n?' selected':'')+'>'+n+'×'+n+' quadrados</option>'}).join('')+'</select></label>'+
      '<div class="bt-foto"><img class="npc-prev" id="e29prev" alt="Prévia do token"><button type="button" class="btn small" id="e29pick">Escolher foto…</button><button type="button" class="btn small" id="e29icon">Usar ícone automático</button><input type="file" id="e29file" accept="image/*" hidden></div>'+
      '<p class="sub">Usados ao adicionar a criatura como token e quando ela fala na Mesa.</p></fieldset>';
  }
  function formBind(m,c){
    var prev=m.querySelector('#e29prev');if(!prev)return;
    var ed=ED={photo:undefined};
    function val(id){var e=m.querySelector('#'+id);return e?e.value:''}
    function auto(){return icon({name:val('e29n'),el:val('e29bel'),tier:val('e29tier')})}
    function pinta(){prev.src=ed.photo||(ed.photo===undefined&&c&&c.im&&FOTO[chave(c)])||auto()}
    ['e29n','e29bel','e29tier'].forEach(function(id){var e=m.querySelector('#'+id);if(e){e.addEventListener('input',pinta);e.addEventListener('change',pinta)}});
    m.querySelector('#e29pick').onclick=function(){m.querySelector('#e29file').click()};
    m.querySelector('#e29file').onchange=function(e){var f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
      T3.cropImage(f,{title:'Enquadrar o token da criatura'}).then(function(out){if(out){ed.photo=out;pinta()}})};
    m.querySelector('#e29icon').onclick=function(){ed.photo=null;pinta()};
    pinta();
    if(c&&c.id&&c.im)photo(c.id).then(function(){if(prev.isConnected)pinta()});
  }
  /* grava a foto e completa o registro `o`; devolve as mudanças (para o histórico) ou false se não salvou */
  function formApply(key,o,c){
    var sel=document.getElementById('e29size');if(!sel)return Promise.resolve([]);
    var ed=ED||{photo:undefined},ch=[],n=Math.round(Number(sel.value)),antes=Math.round(Number(c&&c.size))||0;
    var rot=function(v){return v?v+'×'+v:'automático'};
    if(n>=1&&n<=3)o.size=n;else delete o.size;
    if(antes!==(o.size||0))ch.push(['Tamanho do token',rot(antes),rot(o.size||0)]);
    var velho=c&&c.im;
    if(velho)o.im=velho;else delete o.im;
    if(ed.photo===undefined)return Promise.resolve(ch);
    if(ed.photo===null){
      if(velho){delete o.im;blobDel6('beastimg:'+key);ch.push(['Foto do token','foto própria','ícone automático'])}
      return Promise.resolve(ch);
    }
    var v=hash(ed.photo),foto=ed.photo;if(v===velho)return Promise.resolve(ch);
    /* audience = só o Mestre: o retrato de uma criatura ainda não revelada não fica à vista dos jogadores */
    return blobPut6('beastimg:'+key,foto,[uid3()]).then(function(){o.im=v;FOTO[key+'|'+v]=foto;ch.push(['Foto do token',velho?'foto própria':'ícone automático','nova foto']);return ch})
      .catch(function(e){console.warn('[bestiário] salvar foto',e);toast('Não consegui salvar a foto: '+((e&&e.message)||'erro')+'.');return false});
  }
  function drop(key){var b=beast(key);if(b&&b.im)blobDel6('beastimg:'+key)}

  M6.hooks.leave.push(function(){FOTO={};LENDO={};PEND={};ED=null});
  T3.bestia={invoke:invoke,cloneSheet:cloneSheet,sizeOf:sizeOf,icon:icon,photo:photo,cached:cached,hiddenPref:prefOculto,formHtml:formHtml,formBind:formBind,formApply:formApply,drop:drop};
})();
