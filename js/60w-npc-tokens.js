/* TULPA · Tokens de NPC rápidos, sem ficha e sem status (só interpretação)
   O Mestre cria um token em segundos (nome, foto recortada ou cor com sigla/emoji, papel, tamanho, nota pública e
   secreta, visível ou oculto). Todo NPC aparece no seletor "Quem está falando" (js/60ze). Não há Vital, Defesa nem
   iniciativa: inimigo com combate vem do Bestiário (js/60zg). Campos antigos (vt, vm, df, rf) guardados em tokens e
   na biblioteca são preservados, mas não são mais editados nem mostrados. O token vive em M6.state.tokens com charId
   "npc:<id>" e um objeto leve `npc` (sem imagem). A foto 256×256 vai para campaign_blobs ("npcimg:<id>"); a nota secreta fica num registro
   `npcsec` do campaign_store com audience = [uid do Mestre] (sem a tabela nova, só neste aparelho).
   `charById` (js/13) devolve um personagem virtual (T3.npcLiteChar), então trava de turno, névoa, tempo real e um
   combate salvo que ainda o tenha na ordem continuam funcionando sem mexer nas regras.
   Cópias (duplicar) reaproveitam o mesmo arquivo de foto pelo campo `ph`; ele só é apagado quando ninguém mais usa. */
(function(){
  'use strict';
  var ROLES={
    ally:{l:'Aliado',c:'#4cae6a',i:'🛡'},
    neutral:{l:'Neutro/Civil',c:'#b9b3a7',i:'🙂'},
    suspect:{l:'Suspeito',c:'#e0a42b',i:'❓'},
    hostile:{l:'Hostil/Criatura',c:'#c2493d',i:'⚔'},
    informant:{l:'Informante',c:'#4aa3d6',i:'🗣'}
  };
  var COLORS=['#7a4fa3','#2f7d8c','#a8553a','#4f7a3f','#8a6d2f','#3b5b9a','#9a3b5b','#555b66'];
  var IMG={},IMGK={},GEN={},PEND={},CH={},SEC={},LIB={},secLoaded='',card=null,cardId=null,secT=0,libT=0;
  function $(s,r){return (r||document).querySelector(s)}
  function esc2(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function toks(){return (M6.state&&M6.state.tokens)||[]}
  function nidOf(cid){return String(cid).slice(4)}
  function isNpc(t){return !!(t&&t.npc&&typeof t.charId==='string'&&t.charId.slice(0,4)==='npc:')}
  function clampN(v,a,b,d){v=Number(v);if(!isFinite(v))v=d;return Math.max(a,Math.min(b,Math.round(v)))}
  /* avisa quem lista NPCs (seletor de quem está falando) */
  function libEvent(){try{window.dispatchEvent(new CustomEvent('tulpa:npclib'))}catch(e){}}

  /* ---------- avatar gerado (cor + sigla): nada vai para o banco ---------- */
  function lumOf(hex){var n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return (.2126*r+.7152*g+.0722*b)/255}
  function genAvatar(n){
    var key=(n.c||'')+'|'+(n.g||'')+'|'+(n.n||'');if(GEN[key])return GEN[key];
    var c=document.createElement('canvas');c.width=c.height=96;var x=c.getContext('2d');
    var col=/^#[0-9a-f]{6}$/i.test(n.c||'')?n.c:COLORS[(n.n||'?').length%COLORS.length];
    x.fillStyle=col;x.fillRect(0,0,96,96);
    var txt=(n.g||(String(n.n||'?').trim().split(/\s+/).slice(0,2).map(function(w){return w.charAt(0)}).join('')||'?')).toUpperCase().slice(0,2);
    x.fillStyle=lumOf(col)>.55?'#111':'#fff';x.font='700 44px "Cormorant Garamond",Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,48,52);
    return GEN[key]=c.toDataURL('image/jpeg',.8);
  }
  /* arquivo da foto: o do próprio NPC, ou o do original quando é uma cópia */
  function photoKey(nid,n){return (n&&n.ph)||nid}
  function imgFor(nid,n){
    var k=photoKey(nid,n);
    if(IMGK[nid]&&IMGK[nid]!==k){delete IMG[nid];delete PEND[nid];delete IMGK[nid]}
    if(n.im&&IMG[nid])return IMG[nid];
    if(n.im&&!PEND[nid]){
      var p=PEND[nid]={tries:0};IMGK[nid]=k;
      (function get(){
        if(PEND[nid]!==p)return;p.tries++;
        Promise.resolve(assetData6('npcimg:'+k)).then(function(v){
          if(PEND[nid]!==p)return;
          if(v&&avOk(v)){IMG[nid]=v;delete CH['npc:'+nid];try{mapDraw7()}catch(e){}if(card)renderCard();libEvent()}
          else if(p.tries<6)setTimeout(get,2500*p.tries);
        }).catch(function(){if(p.tries<6)setTimeout(get,2500*p.tries)});
      })();
    }
    return genAvatar(n);
  }
  /* algum outro NPC (biblioteca, mapa atual ou guardados) usa este arquivo de foto? */
  function photoShared(key,except){
    var uses=function(id,n){return id!==except&&!!n&&!!n.im&&photoKey(id,n)===key};
    return Object.keys(LIB).some(function(id){return uses(id,LIB[id])})||toks().concat(parked()).some(function(t){return isNpc(t)&&uses(nidOf(t.charId),t.npc)});
  }

  /* ---------- personagem virtual (charById) ---------- */
  T3.npcLiteChar=function(id){
    if(typeof id!=='string'||id.slice(0,4)!=='npc:')return undefined;
    var t=null,a=toks();for(var i=0;i<a.length;i++)if(a[i].charId===id){t=a[i];break}
    if(!t||!t.npc){delete CH[id];return undefined}
    var n=t.npc,av=imgFor(nidOf(id),n);
    var sig=[n.n,n.rf,n.r,n.hid,n.im,n.ph,n.c,n.g,av.length,IMG[nidOf(id)]?1:0].join('|'),c=CH[id];
    if(c&&c.sig===sig)return c.ch;
    var role=ROLES[n.r]||ROLES.neutral;
    /* números fixos só para o motor não tratar o token como ferido: nada disso é mostrado nem usado em ataques */
    var d=Object.assign(blank(),{name:n.n||'NPC',vital:10,vtMax:10,essence:0,esMax:1,lucidity:20,
      defense:0,avatar:av,tokenAvatar:av,_publico:true,combatCache:{reflexDice:1,reflexBonus:clampN(n.rf,-20,40,0)}});
    var ch={id:id,ownerId:null,inScene:true,data:d,vocations:[],tracks:[],npcLite:{role:n.r,ring:role.c,tid:t.id,rf:clampN(n.rf,-20,40,0)}};
    CH[id]={sig:sig,ch:ch};return ch;
  };

  /* ---------- nota secreta (só o Mestre) ---------- */
  function secKey(){var c=camp3();return 'tulpa_npcsec_'+(c&&c.id)+'_'+uid3()}
  function loadSec(){
    if(!isGM6()||!camp3())return;var k=secKey();if(secLoaded===k)return;secLoaded=k;
    try{SEC=JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){SEC={}}
    try{LIB=JSON.parse(localStorage.getItem(libKey())||'{}')||{}}catch(e){LIB={}}
    if(M6.backend==='store')Promise.resolve(stGet6('npclib')).then(function(v){if(v&&typeof v==='object'){LIB=Object.assign({},v,LIB);refreshLib()}}).catch(function(){});
    libEvent();
    if(M6.backend==='store')Promise.resolve(stGet6('npcsec')).then(function(v){if(v&&typeof v==='object'){SEC=Object.assign({},v,SEC);if(card)renderCard()}}).catch(function(){});
  }
  function libKey(){var c=camp3();return 'tulpa_npclib_'+(c&&c.id)+'_'+uid3()}
  function saveLib(){
    try{localStorage.setItem(libKey(),JSON.stringify(LIB))}catch(e){}
    if(M6.backend!=='store')return;
    clearTimeout(libT);libT=setTimeout(function(){stPut6('npclib','npclib',Object.assign({},LIB),[uid3()]).catch(function(e){console.warn('[npc] biblioteca',e)})},800);
  }
  function saveSec(){
    try{localStorage.setItem(secKey(),JSON.stringify(SEC))}catch(e){}
    if(M6.backend!=='store')return;
    clearTimeout(secT);secT=setTimeout(function(){
      /* audience SEMPRE [uid do Mestre]: nulo seria público */
      stPut6('npcsec','npcsec',Object.assign({},SEC),[uid3()]).catch(function(e){console.warn('[npc] nota secreta',e)});
    },800);
  }

  /* ---------- criar / editar ---------- */
  function freeCell(){
    var g=mapCfg7(),W=mapWorld7(),cx=Math.round((MAP7.cam.x*W.W-g.ox)/g.cell),cy=Math.round((MAP7.cam.y*W.H-g.oy)/g.cell),used=new Set(toks().map(function(t){return Math.round(t.x)+','+Math.round(t.y)}));
    var x=cx,y=cy;for(var i=0;i<60&&used.has(x+','+y);i++){x=cx+(i%6)-2;y=cy+Math.floor(i/6)}
    return{x:Math.max(0,Math.min(g.cols-1,x)),y:Math.max(0,Math.min(g.rows-1,y))};
  }
  function openForm(t){
    if(!isGM6())return;loadSec();
    var edit=isNpc(t)?t:null,n=edit?edit.npc:{},nid=edit?nidOf(edit.charId):'n'+rid();
    var f={n:n.n||'',g:n.g||'',c:n.c||COLORS[0],r:n.r||'neutral',s:edit?(edit.s||1):1,pub:n.pub||'',hid:!!n.hid,photo:edit?(IMG[nid]||(n.im?(imgFor(nid,n),IMG[nid]||null):null)):null,photoChanged:false,sec:edit?(SEC[nid]||''):''};
    var wrap=document.createElement('div');wrap.className='npc-wrap';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.setAttribute('aria-label',edit?'Editar token NPC':'Novo token NPC');
    var chips=function(name,items,cur){return items.map(function(it){return '<label class="npc-chip'+(String(cur)===String(it[0])?' on':'')+'"><input type="radio" name="'+name+'" value="'+it[0]+'"'+(String(cur)===String(it[0])?' checked':'')+'>'+it[1]+'</label>'}).join('')};
    wrap.innerHTML='<form class="npc-box" novalidate><h3 class="npc-t">'+(edit?'Editar token NPC':'＋ Novo Token NPC')+'</h3>'+
      '<div class="field"><label for="npName">Nome</label><input type="text" id="npName" maxlength="40" required autocomplete="off" value="'+esc2(f.n)+'"></div>'+
      '<div class="field"><label>Foto ou ícone</label><div class="npc-photo"><img class="npc-prev" id="npPrev" alt="Prévia do token"><button type="button" class="btn small" id="npPhoto">Escolher foto…</button><button type="button" class="btn small" id="npPhotoX">Usar cor e sigla</button><input type="file" id="npFile" accept="image/*" hidden></div></div>'+
      '<div class="npc-grid" id="npColorRow"><div class="field" style="grid-column:span 2"><label for="npSigla">Ícone: 2 letras ou 1 emoji</label><input type="text" id="npSigla" maxlength="2" autocomplete="off" value="'+esc2(f.g)+'"></div><div class="field"><label for="npColor">Cor</label><select id="npColor">'+COLORS.map(function(c,i){return '<option value="'+c+'"'+(c===f.c?' selected':'')+'>Cor '+(i+1)+'</option>'}).join('')+'</select></div></div>'+
      '<fieldset><legend>Papel / atitude (cor do anel)</legend>'+Object.keys(ROLES).map(function(k){var r=ROLES[k];return '<label class="npc-chip'+(f.r===k?' on':'')+'"><input type="radio" name="npRole" value="'+k+'"'+(f.r===k?' checked':'')+'><span class="npc-dot" style="background:'+r.c+'"></span>'+r.l+'</label>'}).join('')+'</fieldset>'+
      '<fieldset><legend>Tamanho</legend>'+chips('npSize',[[1,'1×1'],[2,'2×2'],[3,'3×3']],f.s)+'</fieldset>'+
      '<div class="field"><label for="npPub">Nota pública (os jogadores veem)</label><textarea id="npPub" maxlength="400">'+esc2(f.pub)+'</textarea></div>'+
      '<div class="field"><label for="npSec">Nota secreta do Mestre (só você vê)</label><textarea id="npSec" maxlength="800">'+esc2(f.sec)+'</textarea></div>'+
      '<fieldset><legend>Visibilidade</legend>'+chips('npVis',[['0','Visível no mapa'],['1','Oculto dos jogadores']],f.hid?'1':'0')+'</fieldset>'+
      '<p class="sub">NPC de interpretação: sem Vital, Defesa nem iniciativa. Para um inimigo que luta, use o Bestiário; para um NPC com ficha e status, crie pela Visão de Personagens.</p>'+
      '<div class="cr-row cr-end"><button type="button" class="btn" id="npCancel">Cancelar</button><button type="submit" class="btn primary" id="npOk">'+(edit?'Salvar':'Criar Token')+'</button></div></form>';
    document.body.appendChild(wrap);
    var prev=$('#npPrev',wrap),form=$('form',wrap);
    function repaint(){
      var col=$('#npColor',wrap).value,g=$('#npSigla',wrap).value,nm=$('#npName',wrap).value;
      prev.src=f.photo||genAvatar({c:col,g:g,n:nm});
      prev.style.borderColor=(ROLES[(wrap.querySelector('input[name=npRole]:checked')||{}).value]||ROLES.neutral).c;
      $('#npColorRow',wrap).style.display=f.photo?'none':'';
    }
    ['npColor','npSigla','npName'].forEach(function(id){$('#'+id,wrap).addEventListener('input',repaint)});
    wrap.addEventListener('change',function(e){
      if(e.target.type==='radio'){var grp=wrap.querySelectorAll('input[name="'+e.target.name+'"]');Array.prototype.forEach.call(grp,function(r){r.closest('.npc-chip').classList.toggle('on',r.checked)});repaint()}
    });
    $('#npPhoto',wrap).onclick=function(){$('#npFile',wrap).click()};
    $('#npFile',wrap).onchange=function(e){var file=e.target.files&&e.target.files[0];e.target.value='';if(!file)return;
      T3.cropImage(file,{title:'Enquadrar o retrato do NPC'}).then(function(out){if(out){f.photo=out;f.photoChanged=true;repaint()}})};
    $('#npPhotoX',wrap).onclick=function(){f.photo=null;f.photoChanged=true;repaint()};
    repaint();
    var done=false;function close(){if(done)return;done=true;document.removeEventListener('keydown',key,true);wrap.remove()}
    function key(e){
      if(document.querySelector('.cr-wrap'))return;
      if(e.key==='Escape'){e.preventDefault();close()}
      else if(e.key==='Tab'){var fs=wrap.querySelectorAll('button:not([hidden]),input:not([type=hidden]):not([hidden]),textarea,select');var vis=Array.prototype.filter.call(fs,function(x){return x.offsetParent!==null});if(!vis.length)return;var a=vis[0],b=vis[vis.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}
    }
    document.addEventListener('keydown',key,true);
    $('#npCancel',wrap).onclick=close;
    setTimeout(function(){$('#npName',wrap).focus()},30);
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var name=$('#npName',wrap).value.trim();if(!name){toast('Dê um nome ao NPC.');$('#npName',wrap).focus();return}
      var role=(wrap.querySelector('input[name=npRole]:checked')||{}).value||'neutral',size=clampN((wrap.querySelector('input[name=npSize]:checked')||{}).value,1,3,1);
      var npc={n:name.slice(0,40),r:ROLES[role]?role:'neutral',c:$('#npColor',wrap).value,g:$('#npSigla',wrap).value.trim().slice(0,2),
        pub:$('#npPub',wrap).value.trim().slice(0,400),hid:(wrap.querySelector('input[name=npVis]:checked')||{}).value==='1',im:f.photo?1:0};
      var secret=$('#npSec',wrap).value.trim().slice(0,800);
      var btn=$('#npOk',wrap);btn.disabled=true;
      var pr=Promise.resolve(),old=Object.assign({},LIB[nid],edit?edit.npc:null),key=photoKey(nid,old),shared=!!old.im&&photoShared(key,nid);
      npc.ph=old.ph||'';
      if(f.photo&&(f.photoChanged||!edit)){
        /* se uma cópia usa o arquivo atual, a foto nova vai para um arquivo novo e a cópia fica como estava */
        if(shared)key='p'+rid();
        npc.ph=key===nid?'':key;IMG[nid]=f.photo;IMGK[nid]=key;delete PEND[nid];M6.assetCache['npcimg:'+key]=f.photo;pr=blobPut6('npcimg:'+key,f.photo)
      }
      else if(!f.photo&&edit&&f.photoChanged){delete IMG[nid];delete PEND[nid];delete IMGK[nid];npc.ph='';if(!shared){delete M6.assetCache['npcimg:'+key];pr=blobDel6('npcimg:'+key)}}
      pr.then(function(){
        if(secret)SEC[nid]=secret;else delete SEC[nid];saveSec();
        delete CH['npc:'+nid];
        /* mistura sobre o registro anterior: campos de versões antigas continuam guardados */
        LIB[nid]=Object.assign({},LIB[nid],npc,{s:size});saveLib();
        var tk=toks().find(function(q){return q.charId==='npc:'+nid});
        if(tk){setState6({tokens:toks().map(function(q){return q.id===tk.id?Object.assign({},q,{s:size,npc:Object.assign({},q.npc,npc)}):q})})}
        else if(!edit){var c=freeCell();setState6({tokens:toks().concat([{id:'k'+rid(),charId:'npc:'+nid,x:c.x,y:c.y,s:size,a:Math.PI/2,npc:npc}])})}
        fx5('confirm');toast(edit?'NPC atualizado.':'Token de '+npc.n+' criado no mapa e salvo na biblioteca.');close();try{mapDraw7()}catch(e2){}refreshLib();
        try{T3.palco&&T3.palco.changed('npc',nid)}catch(e3){}
      }).catch(function(err){btn.disabled=false;toast('Não consegui salvar a foto do NPC: '+(err&&err.message||'erro')+'.')});
    });
  }

  /* ---------- ações do Mestre ---------- */
  function patchNpc(t,p){setState6({tokens:toks().map(function(q){return q.id===t.id?Object.assign({},q,{npc:Object.assign({},q.npc,p)}):q})})}
  function removeTok(t){
    var c=camp3(),cm=c&&c.combat;
    setState6({tokens:toks().filter(function(q){return q.id!==t.id})});
    if(cm&&cm.active&&(cm.order||[]).some(function(o){return o.characterId===t.charId})&&window.tulpaSaveCombatState){
      var idx=cm.order.findIndex(function(o){return o.characterId===t.charId}),order=cm.order.filter(function(o){return o.characterId!==t.charId});
      var ti=Number(cm.turnIndex)||0;if(idx<ti)ti--;ti=Math.max(0,Math.min(ti,Math.max(0,order.length-1)));
      Promise.resolve(window.tulpaSaveCombatState(Object.assign({},cm,{order:order,participants:(cm.participants||[]).filter(function(p){return p.characterId!==t.charId}),turnIndex:ti}))).catch(function(){});
    }
    delete CH[t.charId];
    MAP7.sel=null;closeCard();try{mapDraw7()}catch(e){}refreshLib();toast('Tirado do mapa. O NPC continua salvo em Tokens.');
  }

  /* ---------- biblioteca de NPCs (janela Tokens) ---------- */
  function addFromLib(nid,at){
    var e=LIB[nid];if(!e)return;
    if(toks().some(function(t){return t.charId==='npc:'+nid})){toast(e.n+' já está no mapa.');return}
    if(!at&&T3.placeThen&&T3.placeThen(e.n,function(wx,wy){addFromLib(nid,T3.placeCell(wx,wy,e.s||1))}))return;
    var c=at||freeCell(),npc=Object.assign({},e);delete npc.s;
    setState6({tokens:toks().concat([{id:'k'+rid(),charId:'npc:'+nid,x:c.x,y:c.y,s:e.s||1,a:Math.PI/2,npc:npc}])});delete CH['npc:'+nid];
    toast(e.n+' entrou no mapa.');refreshLib();try{mapDraw7()}catch(x){}
  }
  /* "Guarda", "Guarda 2", "Guarda 3"… */
  function freeName(base){
    var used={};Object.keys(LIB).forEach(function(k){used[String(LIB[k].n).toLowerCase()]=1});
    toks().concat(parked()).forEach(function(t){if(isNpc(t))used[String(t.npc.n).toLowerCase()]=1});
    var raiz=String(base||'NPC').replace(/\s+\d+$/,''),i=2,n;
    do{var suf=' '+(i++);n=raiz.slice(0,40-suf.length)+suf}while(used[n.toLowerCase()]);
    return n;
  }
  /* cópia de um registro: identidade nova, mesma foto (sem gravar o arquivo de novo) e a mesma nota secreta */
  function cloneEntry(nid,e){
    var id2='n'+rid(),n=Object.assign({},e,{n:freeName(e.n)});
    if(e.im){n.ph=photoKey(nid,e);if(IMG[nid]){IMG[id2]=IMG[nid];IMGK[id2]=n.ph}}else delete n.ph;
    if(SEC[nid])SEC[id2]=SEC[nid];
    LIB[id2]=n;saveLib();saveSec();
    return{id:id2,n:n};
  }
  /* usado pelo "Duplicar Token" e pelo Ctrl+V (js/32): devolve o charId e o objeto leve do novo token */
  function clone(t){
    if(!isGM6()||!isNpc(t))return null;loadSec();
    var nid=nidOf(t.charId),k=cloneEntry(nid,Object.assign({},LIB[nid],t.npc,{s:t.s||1})),npc=Object.assign({},k.n);delete npc.s;
    setTimeout(refreshLib,0);
    return{charId:'npc:'+k.id,npc:npc};
  }
  /* desfazer uma cópia: some também da biblioteca; a foto fica enquanto o original usar */
  function forget(nid){
    var e=LIB[nid];if(!isGM6()||!e)return;var key=photoKey(nid,e);
    delete LIB[nid];delete SEC[nid];delete IMG[nid];delete IMGK[nid];delete PEND[nid];delete CH['npc:'+nid];
    if(e.im&&!photoShared(key,nid))blobDel6('npcimg:'+key);
    saveLib();saveSec();refreshLib();
  }
  function dupLib(nid){var e=LIB[nid];if(!e)return;cloneEntry(nid,e);refreshLib()}
  function deleteNpc(nid){
    var tk=toks().find(function(t){return t.charId==='npc:'+nid});
    var e=Object.assign({},LIB[nid],tk&&tk.npc),key=photoKey(nid,e);
    if(tk)removeTok(tk);
    try{T3.palco&&T3.palco.dropped('npc',nid)}catch(x){}
    delete LIB[nid];delete SEC[nid];delete IMG[nid];delete IMGK[nid];delete PEND[nid];delete CH['npc:'+nid];
    if(!photoShared(key,nid)){delete M6.assetCache['npcimg:'+key];blobDel6('npcimg:'+key)}
    saveLib();saveSec();refreshLib();
  }
  function refreshLib(){
    libEvent();
    var box=$('#npcLibBox');if(!box)return;
    var ids=Object.keys(LIB),on=new Set(toks().map(function(t){return t.charId}));
    box.innerHTML='<h4>NPCs salvos <small class="sub">(sem ficha)</small></h4><div class="inline"><button type="button" class="btn small primary" id="npcNew">＋ Novo Token NPC</button></div>'+
      (ids.length?'<ul class="mu-list tk-list">'+ids.map(function(id){var e=LIB[id],r=ROLES[e.r]||ROLES.neutral,inMap=on.has('npc:'+id);
        return '<li><img class="npc-prev" style="width:36px;height:36px" alt="" src="'+imgFor(id,e)+'"><span class="mu-t">'+esc2(e.n)+' <small>'+r.l+' · '+(e.s||1)+'×'+(e.s||1)+(e.hid?' · oculto':'')+'</small></span>'+
          (inMap?'<span class="sub">no mapa</span>':'<button type="button" class="btn small" data-lib="add" data-id="'+id+'">Adicionar ao mapa</button>')+
          '<button type="button" class="btn small" data-lib="edit" data-id="'+id+'">Editar</button><button type="button" class="btn small" data-lib="dup" data-id="'+id+'">Duplicar</button><button type="button" class="btn small danger" data-lib="del" data-id="'+id+'">Excluir</button></li>'}).join('')+'</ul>':'<p class="sub">Nenhum NPC salvo ainda. Crie um: ele fica guardado aqui para você colocar no mapa quando quiser.</p>');
    $('#npcNew',box).onclick=function(){openForm()};
    Array.prototype.forEach.call(box.querySelectorAll('[data-lib]'),function(b){var armed=false;b.onclick=function(){
      var id=b.dataset.id,a=b.dataset.lib;
      if(a==='add')addFromLib(id);else if(a==='dup')dupLib(id);
      else if(a==='edit'){var e=LIB[id];openForm({id:null,lib:true,charId:'npc:'+id,s:e.s||1,npc:e})}
      else if(a==='del'){if(!armed){armed=true;b.textContent='Excluir mesmo?';setTimeout(function(){armed=false;if(b.isConnected)b.textContent='Excluir'},3000)}else deleteNpc(id)}
    }});
  }
  var _tm=mapTokensModal7;
  mapTokensModal7=function(){
    _tm.apply(this,arguments);
    try{loadSec();var l=$('#tkList');if(l&&!$('#npcLibBox')){var b=document.createElement('div');b.id='npcLibBox';l.after(b);refreshLib()}}catch(e){console.warn('[npc] biblioteca',e)}
  };

  /* ---------- card flutuante ---------- */
  function closeCard(){if(card){card.remove();card=null}cardId=null}
  function openCard(t){cardId=t.id;if(card)delete card.dataset.press;try{if(isGM6()&&!LIB[nidOf(t.charId)]){loadSec();LIB[nidOf(t.charId)]=Object.assign({},t.npc,{s:t.s||1});saveLib()}}catch(e){}renderCard()}
  function renderCard(){
    var t=toks().find(function(q){return q.id===cardId});
    if(!t||!isNpc(t)||!MAP7.stage||(t.npc.hid&&!isGM6())){closeCard();return}
    var n=t.npc,nid=nidOf(t.charId),role=ROLES[n.r]||ROLES.neutral,gm=isGM6(),av=imgFor(nid,n);
    if(gm)loadSec();
    var keepSec=card&&card.querySelector('#npcSec')===document.activeElement;
    if(keepSec)return; /* não apaga o que o Mestre está digitando */
    if(!card||!card.isConnected){card=document.createElement('div');card.className='npc-card';card.setAttribute('role','dialog');MAP7.stage.appendChild(card);
      guardGhost7(card);
      card.addEventListener('keydown',function(e){if(e.key!=='Escape')return;e.preventDefault();e.stopPropagation();closeCard();try{MAP7.cv.focus({preventScroll:true})}catch(x){}})}
    card.setAttribute('aria-label','Token '+n.n);
    var noPalco=false;try{var sp=T3.palco.current();noPalco=sp.mode==='npc'&&sp.id===nid}catch(e){}
    card.innerHTML='<button type="button" class="npc-x" aria-label="Fechar">✕</button>'+
      '<div class="npc-head"><img alt="" src="'+av+'"><div><b>'+esc2(n.n)+'</b><span class="npc-role"><span class="npc-dot" style="background:'+role.c+'"></span><span aria-hidden="true">'+role.i+'</span> '+role.l+(gm&&n.hid?' · oculto':'')+'</span></div></div>'+
      (n.pub?'<p class="npc-note">'+esc2(n.pub)+'</p>':(gm?'':'<p class="npc-note sub">Sem anotações públicas.</p>'))+
      (gm?'<div class="npc-sec"><label for="npcSec" class="sub">Nota secreta (só você vê)</label><textarea id="npcSec" maxlength="800">'+esc2(SEC[nid]||'')+'</textarea></div>'+
        '<div class="npc-act"><button type="button" class="btn small primary" data-act="palco">'+(noPalco?'🎭 Tirar do palco':'🎭 Pôr para falar')+'</button>'+
        '<button type="button" class="btn small" data-act="dup">⧉ Duplicar</button>'+
        '<button type="button" class="btn small" data-act="vis">'+(n.hid?'👁 Revelar no mapa':'🙈 Ocultar dos players')+'</button>'+
        '<button type="button" class="btn small" data-act="edit">✎ Editar</button><button type="button" class="btn small danger" data-act="rm">Remover do Mapa</button></div>':'');
    $('.npc-x',card).onclick=function(){closeCard();MAP7.sel=null;mapDraw7()};
    if(gm){
      $('#npcSec',card).onchange=function(e){var v=e.target.value.trim().slice(0,800);if(v)SEC[nid]=v;else delete SEC[nid];saveSec();toast('Nota secreta salva.')};
      var rm=$('[data-act=rm]',card),armed=false;
      Array.prototype.forEach.call(card.querySelectorAll('[data-act]'),function(b){b.onclick=function(){
        var a=b.dataset.act;
        if(a==='vis')patchNpc(t,{hid:!n.hid});
        else if(a==='palco'){if(T3.palco){T3.palco.select(noPalco?'none':'npc',noPalco?'':nid);renderCard()}}
        else if(a==='dup'){closeCard();T3.sel.duplicate([t.id])}
        else if(a==='edit'){closeCard();openForm(t)}
        else if(a==='rm'){if(!armed){armed=true;b.textContent='Toque de novo para remover';setTimeout(function(){armed=false;if(rm&&rm.isConnected)rm.textContent='Remover do Mapa'},3000)}else removeTok(t)}
      }});
    }
    /* posição junto ao token, dentro do palco */
    try{
      var v=mapView7(),g=mapCfg7(),p=tokPos7(t),pt=w2s7(v,g.ox+(p.x+(t.s||1))*g.cell,g.oy+p.y*g.cell),sw=MAP7.stage.clientWidth,sh=MAP7.stage.clientHeight;
      card.style.left=Math.max(8,Math.min(sw-card.offsetWidth-8,pt[0]+8))+'px';card.style.top=Math.max(8,Math.min(sh-card.offsetHeight-8,pt[1]))+'px';
    }catch(e){}
  }
  /* um clique fora do token do card fecha o card (quem abre é o duplo clique ou toque duplo, como nos outros tokens) */
  var dn=null;
  document.addEventListener('pointerdown',function(e){
    if(e.target&&e.target.id==='mapCanvas')dn={x:e.clientX,y:e.clientY,t:Date.now(),id:e.pointerId};else dn=null;
  },true);
  document.addEventListener('pointerup',function(e){
    if(!dn||!e.target||e.target.id!=='mapCanvas'||e.pointerId!==dn.id)return;
    var d=dn;dn=null;if(!card||Math.hypot(e.clientX-d.x,e.clientY-d.y)>9||Date.now()-d.t>600)return;
    try{var p=mapPt7(e),t=mapHit7(p.wx,p.wy);if(!t||t.id!==cardId)closeCard()}catch(x){}
  },true);
  /* o menu do token (duplo clique) abre o card no lugar */
  var _menu=mapMenu7;
  mapMenu7=function(t,e){
    if(t&&isNpc(t)){var m=$('#mapMenu');if(m)m.hidden=true;openCard(t);return}
    return _menu.apply(this,arguments);
  };
  onState6(function(){if(card)renderCard()});
  M6.hooks.leave.push(function(){closeCard();CH={};IMGK={};secLoaded=''});

  /* ---------- botões: mapa e barra da Visão de Mesa ---------- */
  function ensureUi(){
    try{
      var gm=isGM6()&&camp3();
      var st=MAP7&&MAP7.stage,fab=st&&st.querySelector('.npc-fab');
      if(st&&gm&&!fab){var b=document.createElement('button');b.type='button';b.className='btn small primary npc-fab';b.textContent='＋ Novo Token NPC';b.setAttribute('aria-label','Criar um novo token de NPC sem ficha');b.onclick=function(){openForm()};st.appendChild(b)}
      else if(fab&&!gm)fab.remove();
      var bar=$('#mbImg'),nb=$('#mbNpc');
      if(bar&&gm&&!nb){var b2=document.createElement('button');b2.type='button';b2.className='btn small';b2.id='mbNpc';b2.textContent='＋ Novo Token NPC';b2.onclick=function(){openForm()};bar.after(b2)}
      else if(nb&&!gm)nb.remove();
    }catch(e){}
  }
  setInterval(function(){if(!document.hidden)ensureUi()},1500);
  window.addEventListener('tulpa:sync',ensureUi);

  /* mapa: marca "oculto" para o Mestre */
  var _hud=T3.tokHud;
  T3.tokHud=function(x,t,ch,d,cx,cy,r,sz){
    if(_hud)_hud.apply(this,arguments);
    if(t&&t.npc&&t.npc.hid&&isGM6()){x.save();x.font='700 '+Math.max(11,r*.6)+'px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(0,0,0,.7)';x.beginPath();x.arc(cx+r*.75,cy-r*.75,Math.max(8,r*.32),0,Math.PI*2);x.fill();x.fillStyle='#fff';x.fillText('🙈',cx+r*.75,cy-r*.75+1);x.restore()}
  };

  /* NPCs conhecidos neste aparelho: os do mapa e, para o Mestre, a biblioteca e os guardados em outros mapas */
  function parked(){var out=[],p=(M6.state&&M6.state.parked)||{};Object.keys(p).forEach(function(k){(p[k].tokens||[]).forEach(function(t){if(isNpc(t))out.push(t)})});return out}
  function entry(nid){var cid='npc:'+nid,same=function(q){return q.charId===cid},t=toks().find(same);if(t&&t.npc)return t.npc;if(LIB[nid])return LIB[nid];t=parked().find(same);return t?t.npc:null}
  function list(){
    loadSec();var ids={},gm=isGM6();
    if(gm){Object.keys(LIB).forEach(function(k){ids[k]=1});parked().forEach(function(t){ids[nidOf(t.charId)]=1})}
    toks().forEach(function(t){if(isNpc(t)&&(gm||!t.npc.hid))ids[nidOf(t.charId)]=1});
    return Object.keys(ids).map(function(k){var n=entry(k)||{},role=ROLES[n.r]||ROLES.neutral;if(n.im&&!IMG[k])imgFor(k,n);
      return{id:k,n:n.n||'NPC',r:n.r||'neutral',c:n.c||'',g:n.g||'',hid:!!n.hid,roleLabel:role.l,photo:IMG[k]||null,onMap:toks().some(function(t){return t.charId==='npc:'+k})}});
  }
  function photo(nid){
    if(IMG[nid])return Promise.resolve(IMG[nid]);var n=entry(nid);if(!n||!n.im)return Promise.resolve(null);
    return Promise.resolve(assetData6('npcimg:'+photoKey(nid,n))).then(function(v){if(v&&avOk(v)){IMG[nid]=v;IMGK[nid]=photoKey(nid,n);return v}return null});
  }
  onState6(function(){libEvent()});
  T3.npc={create:openForm,roles:ROLES,isNpc:isNpc,list:list,photo:photo,avatar:genAvatar,clone:clone,forget:forget,photoKey:function(nid){return photoKey(nid,entry(nid))},openCard:function(id){var t=toks().find(function(q){return q.id===id});if(t)openCard(t)}};
})();
