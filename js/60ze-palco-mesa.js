/* ==========================================================================
   TULPA RPG — Onda 4 (28/11) · Palco narrativo: quem está falando na cena
   Carrega ANTES de js/61-init.js. IIFE estrita: nenhum nome global novo.
   Publica T3.palco = { select, open, close, changed, dropped, current, view }.

   - Um retrato grande sobre o mapa (#mesaPalco, dentro de #mapStage).
   - O Mestre troca o falante no seletor (personagens, NPCs rápidos, criaturas
     do Bestiário, Narrador ou Ninguém). Jogadores veem só retrato e nome.
   - O estado da mesa guarda só uma referência leve em `speaker`
     ({mode,id,name,role,img,v,c,g,el,at}). A imagem NUNCA vai para o estado:
     NPC usa o próprio `npcimg:<id>`; ficha e criatura têm o retrato publicado
     em campaign_blobs (`spk:<tipo>:<id>`) só quando o Mestre as escolhe.
   - Só o Mestre grava (setState6).
   ========================================================================== */
(function(){
  'use strict';
  if(window.__palco)return;
  window.__palco=true;

  var PUB={},BLOB={},CHK={},nodes=null,listSig='',opener=null,said='';
  var KINDS={char:1,npc:1,beast:1};
  function lsGet(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}}
  function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  var mini=!!lsGet('tulpa_palco_mini',false);
  function recKey(){var c=camp3();return 'tulpa_palco_rec_'+(c&&c.id)}
  function recent(){var a=lsGet(recKey(),[]);return Array.isArray(a)?a:[]}
  function h(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function tail(s){return s?s.length+':'+s.slice(-16):''}
  function hash(s){var x=2166136261;for(var i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}return (x>>>0).toString(36)+'.'+s.length}

  /* ---------- referência do falante ---------- */
  /* o padrão antigo ({mode:'narrator'} sem `at`) era "ninguém escolheu nada": o palco fica vazio */
  function current(){
    var s=(M6.state&&M6.state.speaker)||{};
    if(s.mode==='narrator')return s.at?{mode:'narrator',id:'',at:s.at}:{mode:'none',id:''};
    if(s.mode==='char'&&(s.id||s.charId))return Object.assign({},s,{id:s.id||s.charId});
    if((s.mode==='npc'||s.mode==='beast')&&s.id)return Object.assign({},s);
    return{mode:'none',id:''};
  }
  function beastOf(id){try{return (T3.beasts?T3.beasts():[]).find(function(b){return b.id===id})||null}catch(e){return null}}
  function npcOf(id){try{return (T3.npc&&T3.npc.list?T3.npc.list():[]).find(function(n){return n.id===id})||null}catch(e){return null}}
  function charPhoto(ch){var d=dOf6(ch);return avOk(d.avatar)?d.avatar:avOk(d.tokenAvatar)?d.tokenAvatar:null}

  /* ---------- imagem ---------- */
  /* retrato publicado pelo Mestre: lido uma vez por versão, com espera se o aviso chegar antes do arquivo */
  function published(key,v){
    var k=key+'|'+v,e=BLOB[k];if(e)return e.d;
    e=BLOB[k]={d:null,n:0};
    (function get(){
      e.n++;
      var again=function(){if(BLOB[k]===e&&e.n<6)setTimeout(get,1200*e.n)};
      Promise.resolve(blobGet6(key)).then(function(d){
        if(BLOB[k]!==e)return;
        if(d&&avOk(d)){e.d=d;paint()}else again();
      }).catch(again);
    })();
    return e.d;
  }
  function generated(r,name){
    if(r.mode==='beast'&&T3.bestia){var b=beastOf(r.id);return T3.bestia.icon({name:name,el:b?b.el:r.el,tier:b?b.tier:''})}
    if(T3.npc&&T3.npc.avatar)return T3.npc.avatar({n:name,c:r.c,g:r.g});
    return '';
  }
  /* o que desenhar para uma referência: nome, rótulo (só o Mestre vê) e imagem */
  function view(r){
    var gm=isGM6();
    if(r.mode==='narrator')return{name:'Narrador',role:'Narração',img:NARR_IMG,narr:true};
    var name=r.name||'Personagem',role='',img=null;
    if(r.mode==='char'){
      var ch=charById(r.id);
      if(ch){name=nm(ch);role=gmChar6(ch)?(dOf6(ch).beastId?'Criatura com ficha':'Personagem do Mestre'):'Personagem de '+(ch.ownerLabel||'jogador');if(gm)img=charPhoto(ch)}
      if(!img&&r.img&&r.v)img=published(r.img,r.v);
      if(!img&&ch)img=charPhoto(ch);
    }else if(r.mode==='npc'){
      var n=npcOf(r.id);
      if(n){if(gm){name=n.n;img=n.photo}role=n.roleLabel}else role='NPC';
      if(!img&&r.img&&r.v)img=published(r.img,r.v);
    }else if(r.mode==='beast'){
      var b=beastOf(r.id);role=b?'Criatura · '+(b.tier||'Inimigo'):'Criatura';
      if(gm&&b){name=b.name;img=T3.bestia?T3.bestia.cached(r.id):null}
      if(!img&&r.img&&r.v)img=published(r.img,r.v);
    }
    return{name:name,role:role,img:img||generated(r,name),narr:false};
  }

  /* ---------- escolher (só o Mestre) ---------- */
  function sourcePhoto(r){
    if(r.mode==='char'){var ch=charById(r.id);return Promise.resolve(ch?charPhoto(ch):null)}
    if(r.mode==='npc')return T3.npc&&T3.npc.photo?T3.npc.photo(r.id):Promise.resolve(null);
    if(r.mode==='beast')return T3.bestia?T3.bestia.photo(r.id):Promise.resolve(null);
    return Promise.resolve(null);
  }
  /* referência completa a partir de tipo + id, com os dados de agora */
  function refOf(mode,id){
    if(mode==='char'){var ch=charById(id);return ch&&!ch.npcLite?{mode:mode,id:id,name:nm(ch).slice(0,60),role:gmChar6(ch)?'gm':'player'}:null}
    if(mode==='npc'){var n=npcOf(id);return n?{mode:mode,id:id,name:String(n.n).slice(0,40),role:n.r,c:n.c,g:n.g}:null}
    if(mode==='beast'){var b=beastOf(id);return b?{mode:mode,id:id,name:String(b.name).slice(0,60),role:'criatura',el:b.el||''}:null}
    return mode==='narrator'||mode==='none'?{mode:mode,id:''}:null;
  }
  function select(mode,id,opts){
    if(!isGM6()||!camp3())return false;
    var r=refOf(mode,id);if(!r){toast('Não encontrei esse personagem.');return false}
    var at=Date.now(),sp={mode:r.mode,charId:null,at:at};
    if(KINDS[r.mode]){
      sp.id=r.id;sp.name=r.name;sp.role=r.role;if(r.c)sp.c=r.c;if(r.g)sp.g=r.g;if(r.el)sp.el=r.el;
      if(r.mode==='char')sp.charId=r.id;
    }
    if(!setState6({speaker:sp}))return false;
    if(!(opts&&opts.quiet)){
      try{fx5('click')}catch(e){}
      if(KINDS[r.mode]){
        var list=[{mode:r.mode,id:r.id}].concat(recent().filter(function(x){return !(x.mode===r.mode&&x.id===r.id)})).slice(0,5);
        lsSet(recKey(),list);
      }
    }
    if(KINDS[r.mode])sourcePhoto(r).then(function(p){
      if(!p||!avOk(p))return;
      /* NPC: a foto já está em campaign_blobs (npcimg:<id>); ficha e criatura ganham uma cópia só do retrato */
      var key=r.mode==='npc'?'npcimg:'+(T3.npc&&T3.npc.photoKey?T3.npc.photoKey(r.id):r.id):'spk:'+r.mode+':'+r.id,v=hash(p);
      CHK[r.mode+r.id]=tail(p);
      var up=r.mode==='npc'||PUB[key]===v?Promise.resolve():blobPut6(key,p,null).then(function(){PUB[key]=v});
      return up.then(function(){
        var s=M6.state.speaker;if(!s||s.at!==at)return; /* o Mestre já trocou de novo */
        BLOB[key+'|'+v]={d:p,n:1};
        setState6({speaker:Object.assign({},s,{img:key,v:v})});
      });
    }).catch(function(e){console.warn('[palco] retrato',e);toast('Não consegui enviar o retrato aos jogadores: '+((e&&e.message)||'erro')+'. Eles veem o nome.')});
    return true;
  }
  /* a fonte mudou (foto ou nome editados): publica de novo */
  function changed(mode,id){var r=current();if(isGM6()&&r.mode===mode&&r.id===id)select(mode,id,{quiet:true})}
  function dropped(mode,id){
    if(!isGM6())return;
    lsSet(recKey(),recent().filter(function(x){return !(x.mode===mode&&x.id===id)}));
    var r=current();if(r.mode===mode&&r.id===id)select('none','',{quiet:true});
  }
  /* ficha no palco renomeada ou com foto nova */
  function watchChar(r){
    if(r.mode!=='char')return;
    var ch=charById(r.id);if(!ch)return;
    var p=charPhoto(ch),k='char'+r.id,t=tail(p);
    var s=M6.state.speaker;
    if(nm(ch).slice(0,60)!==s.name){if(CHK[k+'n']!==nm(ch)){CHK[k+'n']=nm(ch);setTimeout(function(){changed('char',r.id)},0)}return}
    if(CHK[k]===undefined){CHK[k]=t;if(p&&!s.img&&Date.now()-(s.at||0)>4000)setTimeout(function(){changed('char',r.id)},0);return}
    if(CHK[k]!==t){CHK[k]=t;if(p)setTimeout(function(){changed('char',r.id)},0)}
  }

  /* ---------- palco ---------- */
  function build(st){
    if(nodes&&nodes.sel.parentNode===st&&nodes.box.isConnected)return nodes;
    if(nodes){nodes.box.remove();nodes.sel.remove()}
    var box=document.createElement('div');box.id='mesaPalco';box.className='palco';
    box.innerHTML='<div class="palco-card" hidden><button type="button" class="palco-face" data-pl="face"><img alt=""></button>'+
      '<div class="palco-name"><b></b><small></small></div>'+
      '<button type="button" class="palco-min" data-pl="min"></button></div>'+
      '<div class="palco-gm" hidden><button type="button" class="palco-open" data-pl="open" aria-haspopup="dialog" aria-expanded="false" aria-controls="palcoSel">'+T3.mesaIc('fala')+'<span class="palco-lbl">Quem fala</span></button><div class="palco-recent" role="group" aria-label="Falantes recentes"></div></div>'+
      '<span class="palco-live" aria-live="polite"></span>';
    var sel=document.createElement('div');sel.id='palcoSel';sel.className='palco-sel mesa-pop';sel.hidden=true;
    sel.setAttribute('role','dialog');sel.setAttribute('aria-labelledby','palcoSelT');
    sel.innerHTML='<div class="mp-head"><h3 id="palcoSelT">Quem está falando</h3><button type="button" class="mp-x" data-pl="close" aria-label="Fechar o seletor">✕</button></div>'+
      '<div class="ps-quick" role="group" aria-label="Narração"><button type="button" class="ps-it" data-sel="narrator|"><span class="ps-av"><img alt="" src="'+NARR_IMG+'"></span><span class="ps-t"><b>Narrador</b><small>máscara na tela</small></span></button>'+
      '<button type="button" class="ps-it" data-sel="none|"><span class="ps-av ps-none" aria-hidden="true">–</span><span class="ps-t"><b>Ninguém</b><small>palco vazio</small></span></button></div>'+
      '<div class="ps-ficha" hidden></div>'+
      '<input type="search" class="ps-q" aria-label="Buscar personagem, NPC ou criatura" placeholder="Buscar nome…" autocomplete="off">'+
      '<div class="ps-list"></div>';
    (T3.party&&T3.party.slot('speaker')||st).appendChild(box);st.appendChild(sel);
    nodes={box:box,card:box.querySelector('.palco-card'),face:box.querySelector('.palco-face'),img:box.querySelector('.palco-face img'),
      name:box.querySelector('.palco-name b'),role:box.querySelector('.palco-name small'),min:box.querySelector('.palco-min'),
      gm:box.querySelector('.palco-gm'),open:box.querySelector('.palco-open'),recent:box.querySelector('.palco-recent'),live:box.querySelector('.palco-live'),
      sel:sel,q:sel.querySelector('.ps-q'),list:sel.querySelector('.ps-list'),ficha:sel.querySelector('.ps-ficha')};
    listSig='';said='';
    box.addEventListener('click',onClick);sel.addEventListener('click',onClick);
    sel.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}});
    nodes.q.addEventListener('input',function(){paintList()});
    return nodes;
  }
  function onClick(e){
    var b=e.target.closest('button');if(!b)return;
    var a=b.dataset.pl;
    if(a==='face'){if(isGM6())toggle(b);else setMini(!mini);return}
    if(a==='min'){setMini(!mini);return}
    if(a==='open'){toggle(b);return}
    if(a==='close'){close();return}
    if(b.dataset.sel){var p=b.dataset.sel.split('|');select(p[0],p.slice(1).join('|'));return}
    var ch=current().mode==='char'?charById(current().id):null;if(!ch||!isGM6())return;
    if(b.dataset.pres){var q=b.dataset.pres.split('|');adjustResource(ch.id,q[0],Number(q[1]));paint();return}
    if(b.dataset.pact){
      var w=b.dataset.pact;
      if(w==='roll')openRollPicker6(ch);
      else if(w==='sheet')loadCharacter(ch.id);
      else if(w==='st')masterStatuses(ch);
      else if(w==='hide'){toggleHideStats(ch);setTimeout(paint,60)}
      else if(w==='scene'){if(camp3().combat&&camp3().combat.active)toast('A cena fica travada durante o combate.');else window.tulpaSetCharacterPresence&&window.tulpaSetCharacterPresence(ch.id,!inScene(ch))}
    }
  }
  function setMini(on){mini=!!on;lsSet('tulpa_palco_mini',mini);paint()}
  function paint(){
    var st=MAP7&&MAP7.stage;if(!st||!st.isConnected||!camp3()||!st.querySelector('canvas'))return;
    var n=build(st),gm=isGM6(),r=current(),v=r.mode==='none'?null:view(r);
    if(gm&&r.mode==='char')watchChar(r);
    var rec=gm?recent().filter(function(x){return !(x.mode===r.mode&&x.id===r.id)}).map(function(x){var f=refOf(x.mode,x.id);if(!f)return null;var w=view(f);return{mode:f.mode,id:f.id,name:w.name,img:w.img}}).filter(Boolean).slice(0,3):[];
    var noGrupo=!!v&&r.mode==='char'&&!!(T3.party&&T3.party.has(r.id));
    var sig=[noGrupo,gm,r.mode,r.id,v&&v.name,v&&v.role,v&&tail(v.img),mini,rec.map(function(x){return x.mode+x.id+x.name+tail(x.img)}).join(',')].join('|');
    if(n.box.dataset.sig!==sig){
      var who=r.mode+'|'+r.id,novo=n.box.dataset.who!==who;
      n.box.dataset.sig=sig;n.box.dataset.who=who;n.box.dataset.mode=r.mode;
      n.box.hidden=!gm&&(!v||noGrupo);
      n.box.classList.toggle('mini',mini);
      n.card.hidden=!v||noGrupo;
      if(v){
        if(n.img.getAttribute('src')!==v.img)n.img.setAttribute('src',v.img);
        n.img.alt='Retrato de '+v.name;
        n.name.textContent=v.name;
        n.role.textContent=gm?v.role:'';n.role.hidden=!gm||!v.role;
        n.card.classList.toggle('narr',v.narr);
        n.face.setAttribute('aria-label',gm?v.name+' está falando. Trocar quem fala':v.name+' está falando. '+(mini?'Ampliar':'Reduzir')+' o retrato');
        n.min.textContent=mini?'+':'−';
        n.min.setAttribute('aria-label',mini?'Ampliar o retrato':'Reduzir o retrato');
        if(novo){n.card.classList.remove('entra');void n.card.offsetWidth;n.card.classList.add('entra')}
      }
      var say=v?v.name+' está falando':'';
      if(say!==said){said=say;n.live.textContent=say}
      n.gm.hidden=!gm;
      n.recent.innerHTML=rec.map(function(x){return '<button type="button" class="palco-rec" data-sel="'+h(x.mode+'|'+x.id)+'" title="'+h(x.name)+'" aria-label="Pôr '+h(x.name)+' para falar"><img alt="" src="'+h(x.img)+'"></button>'}).join('')+
        (v&&gm?'<button type="button" class="palco-rec palco-off" data-sel="none|" title="Ninguém falando" aria-label="Tirar do palco">✕</button>':'');
      try{T3.voicePaint&&T3.voicePaint()}catch(e){}
    }
    if(!gm&&!n.sel.hidden)close();
    if(!n.sel.hidden){paintList();paintFicha()}
  }

  /* ---------- seletor ---------- */
  function sections(){
    var chars=chars3().slice().sort(function(a,b){return nm(a).localeCompare(nm(b),'pt-BR')});
    var item=function(ch){var d=dOf6(ch);return{mode:'char',id:ch.id,name:nm(ch),sub:gmChar6(ch)?(d.beastId?'Criatura':'Mestre')+(inScene(ch)?'':' · fora da cena'):(ch.ownerLabel||'Jogador'),img:charPhoto(ch)||(T3.npc&&T3.npc.avatar?T3.npc.avatar({n:nm(ch)}):'')}};
    var npcs=(T3.npc&&T3.npc.list?T3.npc.list():[]).map(function(n){return{mode:'npc',id:n.id,name:n.n,sub:n.roleLabel+(n.onMap?' · no mapa':'')+(n.hid?' · token oculto':''),img:n.photo||(T3.npc.avatar({n:n.n,c:n.c,g:n.g}))}}).sort(function(a,b){return a.name.localeCompare(b.name,'pt-BR')});
    var beasts=(T3.beasts?T3.beasts():[]).map(function(b){if(b.im&&T3.bestia&&!T3.bestia.cached(b.id))T3.bestia.photo(b.id);return{mode:'beast',id:b.id,name:b.name,sub:(b.tier||'Inimigo')+(b.el?' · '+b.el:''),img:(T3.bestia&&(T3.bestia.cached(b.id)||T3.bestia.icon(b)))||''}});
    return[
      {k:'jog',t:'Personagens dos jogadores',items:chars.filter(function(c){return !gmChar6(c)}).map(item)},
      {k:'gm',t:'Personagens e criaturas do Mestre (com ficha)',items:chars.filter(gmChar6).map(item)},
      {k:'npc',t:'NPCs rápidos (sem ficha)',items:npcs,empty:'Nenhum NPC rápido ainda. Use “＋ Novo Token NPC”.'},
      {k:'beast',t:'Bestiário',items:beasts,fold:true}
    ];
  }
  var foldOpen=false;
  function paintList(){
    var n=nodes;if(!n)return;
    var q=normTxt(n.q.value||''),r=current();
    var secs=sections().map(function(s){return Object.assign({},s,{items:q?s.items.filter(function(i){return normTxt(i.name+' '+i.sub).indexOf(q)>=0}):s.items})});
    var sig=q+'§'+foldOpen+'§'+secs.map(function(s){return s.k+s.items.map(function(i){return i.id+i.name+i.sub+tail(i.img)}).join(',')}).join('§');
    if(sig!==listSig){
      listSig=sig;
      var foco=document.activeElement&&n.list.contains(document.activeElement)?(document.activeElement.dataset.sel||(document.activeElement.tagName==='SUMMARY'?'#sum':'')):'';
      var html=secs.map(function(s){
        if(!s.items.length&&(q||!s.empty))return '';
        var body=s.items.length?'<div class="ps-grid">'+s.items.map(function(i){return '<button type="button" class="ps-it" data-sel="'+h(i.mode+'|'+i.id)+'"><span class="ps-av"><img alt="" loading="lazy" src="'+h(i.img)+'"></span><span class="ps-t"><b>'+h(i.name)+'</b><small>'+h(i.sub)+'</small></span></button>'}).join('')+'</div>':'<p class="sub">'+h(s.empty)+'</p>';
        if(s.fold)return '<details class="ps-sec" data-sec="'+s.k+'"'+(foldOpen||q?' open':'')+'><summary>'+h(s.t)+' ('+s.items.length+')</summary>'+body+'</details>';
        return '<section class="ps-sec" data-sec="'+s.k+'"><h4>'+h(s.t)+'</h4>'+body+'</section>';
      }).join('');
      n.list.innerHTML=html||'<p class="sub">Nenhum nome encontrado.</p>';
      var d=n.list.querySelector('details[data-sec="beast"]');
      if(d&&!q)d.addEventListener('toggle',function(){if(d.isConnected&&d.open!==foldOpen){foldOpen=d.open;listSig='';paintList()}});
      if(foco){var alvo=foco==='#sum'?n.list.querySelector('summary'):Array.prototype.find.call(n.list.querySelectorAll('[data-sel]'),function(b){return b.dataset.sel===foco});if(alvo)alvo.focus({preventScroll:true})}
    }
    var cur=r.mode+'|'+(KINDS[r.mode]?r.id:'');
    Array.prototype.forEach.call(n.sel.querySelectorAll('[data-sel]'),function(b){var on=b.dataset.sel===cur?'true':'false';if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)});
  }
  /* ações da ficha de quem está falando (antes ficavam na caixa do topo) */
  function paintFicha(){
    var n=nodes,r=current(),ch=r.mode==='char'?charById(r.id):null;
    if(!ch||!gmChar6(ch)){if(!n.ficha.hidden){n.ficha.hidden=true;n.ficha.innerHTML='';n.ficha.dataset.sig=''}return}
    var d=dOf6(ch),mx=dmax(d),cb=!!(camp3().combat&&camp3().combat.active);
    var res=[['Vital','vital',mx.vt],['Essência','essence',mx.es],['Lucidez','lucidity',mx.luc]];
    var sig=[ch.id,res.map(function(x){return (Number(d[x[1]])||0)+'/'+x[2]}).join(),!!d.hideStats,inScene(ch),cb].join('|');
    if(n.ficha.dataset.sig===sig&&!n.ficha.hidden)return;
    var foco=document.activeElement&&n.ficha.contains(document.activeElement)?(document.activeElement.dataset.pres||'a:'+document.activeElement.dataset.pact):'';
    var aberto=n.ficha.querySelector('details');aberto=aberto?aberto.open:false;
    n.ficha.dataset.sig=sig;n.ficha.hidden=false;
    n.ficha.innerHTML='<details'+(aberto?' open':'')+'><summary>Ficha de '+h(nm(ch))+'</summary>'+res.map(function(x){var v=Number(d[x[1]])||0;return '<div class="ps-res"><span>'+x[0]+' <b>'+v+'/'+x[2]+'</b></span>'+[-5,-1,1,5].map(function(k){return '<button type="button" data-pres="'+x[1]+'|'+k+'" aria-label="'+x[0]+' '+(k>0?'mais ':'menos ')+Math.abs(k)+'">'+(k>0?'+':'−')+Math.abs(k)+'</button>'}).join('')+'</div>'}).join('')+
      '<div class="ps-act"><button type="button" class="btn small primary" data-pact="roll">🎲 Rolar</button><button type="button" class="btn small" data-pact="sheet">Abrir ficha</button><button type="button" class="btn small" data-pact="st">☠ Estados</button><button type="button" class="btn small" data-pact="hide">'+(d.hideStats?'👁 Mostrar status':'🙈 Ocultar status')+'</button><button type="button" class="btn small" data-pact="scene"'+(cb?' disabled':'')+'>'+(inScene(ch)?'◉ Na cena':'◌ Fora da cena')+'</button></div></details>';
    if(foco){var a=foco.indexOf('a:')===0?n.ficha.querySelector('[data-pact="'+foco.slice(2)+'"]'):n.ficha.querySelector('[data-pres="'+foco+'"]');if(a)a.focus({preventScroll:true})}
  }
  function open(from){
    if(!isGM6())return;paint();var n=nodes;if(!n)return;
    try{T3.mesaHud&&T3.mesaHud.closeRolls()}catch(e){}
    opener=from||n.open;listSig='';n.q.value='';n.sel.hidden=false;n.open.setAttribute('aria-expanded','true');
    document.body.classList.add('palco-aberto');
    paintList();paintFicha();
    /* no celular o teclado virtual não deve abrir sozinho */
    var foco=window.matchMedia&&matchMedia('(max-width:860px)').matches?n.sel.querySelector('.mp-x'):n.q;
    try{foco.focus({preventScroll:true})}catch(e){}
  }
  function close(){
    var n=nodes;if(!n||n.sel.hidden)return;
    var devolve=n.sel.contains(document.activeElement);
    n.sel.hidden=true;n.open.setAttribute('aria-expanded','false');document.body.classList.remove('palco-aberto');
    if(devolve){var a=opener&&opener.isConnected&&opener.getClientRects().length?opener:n.open;try{a.focus({preventScroll:true})}catch(e){}}
  }
  function toggle(from){if(nodes&&!nodes.sel.hidden)close();else open(from)}

  function safe(){try{paint()}catch(e){console.warn('[palco]',e)}}
  /* teclado: dentro dos painéis sobre o mapa as setas e letras são do painel, não do token; num botão do
     palco ou dos atalhos, Espaço e Enter acionam o botão em vez de interagir com a porta */
  var _ko=keyOk10;
  keyOk10=function(e){
    var el=e&&e.target;
    if(el&&el.closest){
      if(el.closest('.mesa-pop,.mesa-res'))return false;
      if((e.code==='Space'||e.code==='Enter')&&el.closest('.palco,.mesa-hud'))return false;
    }
    return _ko.apply(this,arguments);
  };
  var _lay=layoutMesa6;layoutMesa6=function(){_lay.apply(this,arguments);safe()};T3.mesaLayout=layoutMesa6;
  onState6(safe);
  var raf=0;function soon(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;safe()})}
  window.addEventListener('tulpa:npclib',soon);
  window.addEventListener('tulpa:sync',soon);
  M6.hooks.leave.push(function(){close();if(nodes){nodes.box.remove();nodes.sel.remove()}nodes=null;PUB={};BLOB={};CHK={};listSig='';said=''});

  T3.palco={select:select,open:open,close:close,changed:changed,dropped:dropped,current:current,view:function(){return view(current())},paint:safe};
})();
