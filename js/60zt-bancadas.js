/* ===================================================================
   TULPA · BANCADAS (Mestre, Pessoal, Compartilhada e Personalizadas)
   Quarta visão da aba Bancada & Investigação. Cada bancada é um mural
   (o motor do Quadro, js/60s) com ferramentas: post-its e cards, fluxograma
   com conexões, textos, imagens enviadas pela pessoa, documentos que o
   Mestre enviou (Documentos) e tokens liberados.
   - Bancada do Mestre (`gm`): só o Mestre.
   - Bancada Compartilhada (`shared`): o mural da campanha (js/60s).
   - Bancada Pessoal (`p-<uid>`): uma por jogador; o Mestre vê todas.
   - Personalizadas (`<id>`): Mestre ou jogador escolhe quem vê e quem edita.
   Armazenamento: campaign_store, uma linha por bancada (`bch:<id>`, kind
   `bch`) com audience = só os participantes: o próprio banco (RLS) impede
   quem não participa de ler. Só o Mestre grava; o jogador manda pedidos
   (campaign_rolls, cmb:'bchreq') que o aparelho do Mestre confere e aplica.
   Imagens da bancada: campaign_blobs `bimg:<bancada>:<id>` (mesma audience).
   Tokens liberados: `bchtok:map` (público, só ids e destinatários),
   `bchtok:all` (público) e `bchtok:<uid>` (só da pessoa); retrato em
   `bchimg:<id>`.
   SIGILO DE DOCUMENTO/TOKEN: um item só entra numa bancada com mais de uma
   pessoa se TODOS os participantes (menos o Mestre) já têm acesso a ele.
   Vale na interface, ao inserir, ao aplicar o pedido no aparelho do Mestre
   e ao desenhar o nó. Sem SQL novo. IIFE: publica só T3.bancadasX.
   =================================================================== */
(function(){
  'use strict';
  if(window.__bch60zt)return;
  window.__bch60zt=true;

  /* ---------- utilitários ---------- */
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var say=function(m){try{toast(m)}catch(e){console.log(m)}};
  var C=function(){try{return camp3()}catch(e){return null}};
  var cid=function(){var c=C();return c&&c.id||null};
  var me=function(){try{return uid3()||'local'}catch(e){return 'local'}};
  var gm=function(){try{return !!isGM6()}catch(e){return false}};
  var myName=function(){try{return myLabel()}catch(e){return 'Jogador'}};
  var backend=function(){try{return M6.backend}catch(e){return ''}};
  /* quem grava direto: o Mestre; em campanha local (sem nuvem) qualquer um */
  var direct=function(){return gm()||backend()==='local'};
  var uniq=function(a){return a.filter(function(x,i){return x&&a.indexOf(x)===i})};
  var rid=function(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
  var safe=function(s){return String(s||'').replace(/[^\w-]/g,'_').slice(0,48)};
  var DAY=864e5;

  /* ---------- quem participa ---------- */
  function players(){
    try{return seats6().players.map(function(s){return{u:s.uid,n:nm(s.ch)||'Jogador'}})}catch(e){return[]}
  }
  function pname(u){var p=players().filter(function(x){return x.u===u})[0];return p?p.n:'um jogador'}

  /* ---------- ACL: documentos e tokens ---------- */
  var canRead=function(aud,u){return !Array.isArray(aud)||!aud.length||aud.indexOf(u)>=0};
  function docMeta(key){var l=(M6&&M6.docs)||[];for(var i=0;i<l.length;i++)if(l[i].key===key)return l[i];return null}
  /* nomes de quem, entre os participantes, NÃO tem acesso ao documento */
  function docMissing(key,parts){
    var d=docMeta(key);if(!d)return parts.slice();
    return parts.filter(function(u){return !canRead(d.audience,u)});
  }
  function docAllowed(key,parts){return !!docMeta(key)&&docMissing(key,parts).length===0}

  var REL={map:{},all:[],mine:[],loaded:false,camp:null};
  /* map: {idDoToken: '*' | [uids]}; só o Mestre sabe todos os nomes */
  function tokRecipients(tid){return REL.map[tid]}
  function tokMissing(tid,parts){
    var r=tokRecipients(tid);if(r==='*')return[];if(!Array.isArray(r))return parts.slice();
    return parts.filter(function(u){return r.indexOf(u)<0});
  }
  function tokAllowed(tid,parts){return tokMissing(tid,parts).length===0}

  /* ---------- bancadas ---------- */
  var LIST=[],LISTED=false;
  function isPersonalId(id){return /^p-/.test(id)}
  function meta(b){return{id:b.id,name:String(b.name||'Bancada').slice(0,60),owner:b.owner||'',ownerName:String(b.ownerName||'').slice(0,60),members:(b.members||[]).map(function(m){return{u:m.u,n:String(m.n||'').slice(0,60),rw:m.rw?1:0}}),at:b.at||Date.now(),upd:Date.now()}}
  function fromMeta(m,pend){
    if(!m||typeof m!=='object'||!m.id)return null;
    var id=String(m.id).slice(0,40);if(!/^[\w-]{1,40}$/.test(id))return null;
    return{id:id,name:String(m.name||'Bancada').slice(0,60),owner:String(m.owner||''),ownerName:String(m.ownerName||''),
      members:(Array.isArray(m.members)?m.members:[]).slice(0,24).map(function(x){return{u:String(x.u||''),n:String(x.n||''),rw:x.rw?1:0}}).filter(function(x){return x.u}),
      at:Number(m.at)||0,kind:isPersonalId(id)?'personal':'custom',_pend:!!pend};
  }
  function allBenches(){
    var out=[],mine='p-'+me();
    if(gm())out.push({id:'gm',name:'Bancada do Mestre',kind:'gm',owner:me(),members:[]});
    out.push({id:'shared',name:'Bancada Compartilhada',kind:'shared',owner:'',members:[]});
    if(!gm())out.push({id:mine,name:'Bancada Pessoal',kind:'personal',owner:me(),ownerName:myName(),members:[{u:me(),n:myName(),rw:1}]});
    LIST.forEach(function(b){if(b.id!==mine||gm())out.push(b)});
    return out;
  }
  function benchById(id){var a=allBenches();for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}
  /* quem precisa ter acesso a um documento para ele entrar nesta bancada (o Mestre nunca conta) */
  function partsOf(b){
    if(!b||b.kind==='gm')return[];
    if(b.kind==='shared')return players().map(function(p){return p.u});
    return uniq([b.owner].concat((b.members||[]).map(function(m){return m.u}))).filter(function(u){return u&&u!==(C()&&C().createdBy)});
  }
  function audOf(b){
    if(b.kind==='shared'||b.id==='shared')return null;
    if(b.kind==='gm'||b.id==='gm')return[me()];
    return uniq([b.owner].concat((b.members||[]).map(function(m){return m.u})));
  }
  function canEdit(b){
    if(!b)return false;if(gm())return true;
    if(b.kind==='shared')return true;
    if(b.owner===me())return true;
    return (b.members||[]).some(function(m){return m.u===me()&&m.rw});
  }
  function isOwner(b){return gm()||(b&&b.owner===me()&&b.kind!=='gm'&&b.kind!=='shared')}
  function label(b){
    if(b.kind==='personal'&&b.owner!==me())return 'Pessoal de '+(b.ownerName||pname(b.owner));
    return b.name;
  }
  function who(b){
    if(b.kind==='gm')return 'Só você';
    if(b.kind==='shared')return 'Grupo inteiro';
    if(b.kind==='personal')return b.owner===me()?'Só você (o Mestre também vê)':'Só '+(b.ownerName||pname(b.owner))+' e o Mestre';
    var names=uniq([b.owner].concat((b.members||[]).map(function(m){return m.u}))).map(function(u){return u===me()?'você':(u===b.owner&&b.ownerName)||pname(u)});
    return names.join(', ');
  }

  /* ---------- leitura do banco ---------- */
  function loadList(){
    var c=cid();if(!c||typeof stList6!=='function')return Promise.resolve();
    return stList6('bch').then(function(rows){
      if(cid()!==c)return;
      var out=[];(rows||[]).forEach(function(r){var b=fromMeta(r.meta);if(b)out.push(b)});
      /* o que ainda espera o Mestre continua na lista até aparecer */
      var pend=lsGet('bchp',[]);pend.forEach(function(p){if(!out.some(function(b){return b.id===p.meta.id})&&Date.now()-p.t<3*DAY){var b=fromMeta(p.meta,true);if(b)out.push(b)}});
      lsSet('bchp',pend.filter(function(p){return !out.some(function(b){return b.id===p.meta.id})&&Date.now()-p.t<3*DAY}));
      LIST=out;LISTED=true;paintAll();
    }).catch(function(e){console.warn('[bancadas] lista',e)});
  }
  function lsGet(k,d){try{var v=localStorage.getItem('tulpa_bch_'+k+'_'+cid()+'_'+me());return v==null?d:JSON.parse(v)}catch(e){return d}}
  function lsSet(k,v){try{localStorage.setItem('tulpa_bch_'+k+'_'+cid()+'_'+me(),JSON.stringify(v))}catch(e){}}

  function loadRel(){
    var c=cid();if(!c)return Promise.resolve();
    if(REL.camp!==c){REL={map:{},all:[],mine:[],loaded:false,camp:c}}
    return Promise.all([stGet6('bchtok:map').catch(function(){return null}),stGet6('bchtok:all').catch(function(){return null}),stGet6('bchtok:'+me()).catch(function(){return null})]).then(function(r){
      if(cid()!==c)return;
      REL.map=r[0]&&r[0].m&&typeof r[0].m==='object'?r[0].m:{};
      REL.all=r[1]&&Array.isArray(r[1].tokens)?r[1].tokens:[];
      REL.mine=r[2]&&Array.isArray(r[2].tokens)?r[2].tokens:[];
      REL.loaded=true;
      if(OPEN)paintPanel();
    });
  }
  function myTokens(){
    var seen={},out=[];REL.all.concat(REL.mine).forEach(function(t){if(t&&t.id&&!seen[t.id]){seen[t.id]=1;out.push(t)}});
    return out;
  }

  /* ---------- gravação (aparelho do Mestre) ---------- */
  var WQ=Promise.resolve();
  function queue(fn){WQ=WQ.then(fn).catch(function(e){console.warn('[bancadas] fila',e)});return WQ}
  function putBench(id,val){
    var b=id==='gm'?{id:'gm',kind:'gm',members:[]}:{id:id,kind:isPersonalId(id)?'personal':'custom',owner:val.meta&&val.meta.owner,members:val.meta&&val.meta.members||[]};
    return stPut6('bch:'+id,'bch',val,audOf(b));
  }
  function cast(){try{cast6({t:'bch',rev:Date.now()})}catch(e){}}

  /* ---------- pedidos do jogador ---------- */
  function sendReq(op,payload){
    var c=C();
    if(!c||typeof sb!=='function'||!sb())return Promise.reject(new Error('Abra uma campanha conectada.'));
    var row={campaign_id:c.id,character_id:null,character_name:myName(),roller_id:me(),roller_label:myName(),
      skill:'Bancada',attribute:null,dice:[],bonus:0,total:0,detail:Object.assign({cmb:'bchreq',req:'q-'+rid(),op:op},payload)};
    return sb().from('campaign_rolls').insert(row).then(function(r){if(r&&r.error)throw r.error;return true});
  }

  /* o que passa para dentro de uma bancada (nunca nada que o dono dela não pudesse ver) */
  var NT={note:1,suspect:1,entity:1,place:1,frame:1,text:1,stamp:1,img:1,mdoc:1,tok:1};
  function vet(bid,ops,by,bench){
    var b=bench||benchById(bid)||{id:bid,kind:bid==='shared'?'shared':isPersonalId(bid)?'personal':'custom',owner:isPersonalId(bid)?bid.slice(2):'',members:[]};
    /* sem registro conhecido de quem participa, nada que dependa de acesso entra */
    if(b.kind!=='shared'&&b.kind!=='gm'&&!b.owner)ops=(Array.isArray(ops)?ops:[]).filter(function(o){return !(o&&o.k==='n'&&o.v&&(o.v.t==='mdoc'||o.v.t==='tok'))});
    var parts=partsOf(b);
    if(bid==='shared')NT_=Object.assign({doc:1},NT);else NT_=NT;
    var out=[];
    (Array.isArray(ops)?ops:[]).slice(0,80).forEach(function(op){
      if(!op||typeof op!=='object')return;
      if(op.k==='n'){
        var n=op.v;if(!n||typeof n!=='object'||!NT_[n.t])return;
        if(n.t==='mdoc'){if(!n.d||!docAllowed(String(n.d.k||''),parts))return}
        if(n.t==='tok'){if(!n.d||!tokAllowed(String(n.d.id||''),parts))return}
        if(n.t==='img'&&!(n.d&&/^[\w-]{3,40}$/.test(String(n.d.k||''))))return;
        out.push(op);
      }else if(op.k==='c'||op.k==='x')out.push(op);
    });
    return out;
  }
  var NT_=NT;

  /* ---- Mestre aplica ---- */
  var INFL={};
  function applyReq(row){
    var dt=row&&row.detail;
    if(!dt||dt.cmb!=='bchreq'||!gm()||!row.id)return Promise.resolve();
    if(INFL[row.id])return Promise.resolve();
    if(row.created_at&&Date.now()-Date.parse(row.created_at)>14*DAY)return Promise.resolve();
    INFL[row.id]=1;
    var by=String(row.roller_id||''),byName=String(row.roller_label||'Jogador').slice(0,60);
    return queue(function(){return doReq(row.id,dt,by,byName)}).then(function(){delete INFL[row.id]});
  }
  function playerSet(){return players().map(function(p){return p.u})}
  function doReq(rowId,dt,by,byName){
    if(!by)return;
    var bid=String(dt.bid||'').slice(0,40);if(!/^[\w-]{1,40}$/.test(bid))return;
    var op=dt.op;
    if(op==='create')return createBench(by,byName,bid,dt.meta);
    if(op==='delete')return stGet6('bch:'+bid).then(function(v){
      if(!v||!v.meta)return;if(v.meta.owner!==by)return;
      return stDel6('bch:'+bid).then(function(){cast()});
    });
    if(op==='members'||op==='rename')return stGet6('bch:'+bid).then(function(v){
      if(!v||!v.meta||v.meta.owner!==by||isPersonalId(bid))return;
      var m=meta(Object.assign({},v.meta,{name:dt.name||v.meta.name,members:op==='members'?cleanMembers(dt.members,by):v.meta.members}));
      m.owner=v.meta.owner;m.ownerName=v.meta.ownerName;m.at=v.meta.at;
      v.meta=m;return putBench(bid,v).then(cast);
    });
    if(op==='img')return stGet6('bch:'+bid).then(function(v){
      var b=bid==='shared'?{kind:'shared'}:(v&&v.meta?{kind:'custom',owner:v.meta.owner,members:v.meta.members}:isPersonalId(bid)&&bid==='p-'+by?{kind:'personal',owner:by,members:[]}:null);
      if(!b||!imgOk(dt.data))return;
      if(bid!=='shared'&&!can(b,by,true))return;
      var iid=String(dt.iid||'');if(!/^[\w-]{3,40}$/.test(iid))return;
      return blobPut6('bimg:'+bid+':'+iid,dt.data,audOf(b.kind==='shared'?{kind:'shared'}:{kind:b.kind,owner:b.owner||by,members:b.members||[]})).then(cast);
    });
    if(op==='ops')return stGet6('bch:'+bid).then(function(v){
      if(bid==='shared')return;
      if(!v){
        /* a Pessoal de um jogador nasce no primeiro uso */
        if(bid==='p-'+by)v={v:1,meta:meta({id:bid,name:'Bancada Pessoal',owner:by,ownerName:byName,members:[{u:by,n:byName,rw:1}]}),nodes:{},conns:{},del:{},done:[]};
        else return;
      }
      if(!can({owner:v.meta&&v.meta.owner,members:v.meta&&v.meta.members||[],kind:isPersonalId(bid)?'personal':'custom'},by,true))return;
      if((v.done||[]).indexOf(rowId)>=0)return;
      var bb=fromMeta(v.meta)||{id:bid,kind:'custom',owner:by,members:[]};
      var ops=vet(bid,dt.ops,by,bb),d={nodes:{},conns:{},del:{}};
      ops.forEach(function(o){
        if(o.k==='n'&&o.v&&o.v.id)d.nodes[o.v.id]=o.v;else if(o.k==='c'&&o.v&&o.v.id)d.conns[o.v.id]=o.v;
        else if(o.k==='x'&&o.id)d.del[String(o.id)]=Math.min(Number(o.upd)||Date.now(),Date.now()+60000);
      });
      var mg=T3.quadroEngine.merge({nodes:v.nodes,conns:v.conns,del:v.del},d);
      if(Object.keys(mg.nodes).length>600)return;
      v.nodes=mg.nodes;v.conns=mg.conns;v.del=mg.del;v.done=(v.done||[]).concat(rowId).slice(-300);
      return putBench(bid,v).then(cast);
    });
  }
  /* quem pode (ver / editar) uma bancada, olhando só o registro */
  function can(b,u,write){
    if(!b)return false;
    if(b.owner===u)return true;
    return (b.members||[]).some(function(m){return m.u===u&&(!write||m.rw)});
  }
  function cleanMembers(list,owner){
    var ok=playerSet(),seen={},out=[];
    (Array.isArray(list)?list:[]).slice(0,24).forEach(function(m){
      if(!m||typeof m.u!=='string'||m.u===owner||seen[m.u]||ok.indexOf(m.u)<0)return;
      seen[m.u]=1;out.push({u:m.u,n:pname(m.u),rw:m.rw?1:0});
    });
    return out;
  }
  function createBench(by,byName,bid,m0){
    return stGet6('bch:'+bid).then(function(ex){
      if(ex)return;
      var personal=isPersonalId(bid);
      if(personal&&bid!=='p-'+by)return;
      var owned=LIST.filter(function(b){return b.owner===by&&!isPersonalId(b.id)}).length;
      if(!personal&&owned>=12)return;
      var name=String(m0&&m0.name||'').trim().slice(0,60);if(!name&&!personal)return;
      var mm=meta({id:bid,name:personal?'Bancada Pessoal':name,owner:by,ownerName:byName,members:personal?[{u:by,n:byName,rw:1}]:cleanMembers(m0&&m0.members,by)});
      return putBench(bid,{v:1,meta:mm,nodes:{},conns:{},del:{},done:[]}).then(cast);
    });
  }
  function scanReqs(){
    var c=cid();
    if(!gm()||!c||typeof sb!=='function'||!sb()||typeof cloud6!=='function'||!cloud6())return Promise.resolve();
    return sb().from('campaign_rolls').select('*').eq('campaign_id',c).eq('detail->>cmb','bchreq').order('created_at',{ascending:true}).limit(300).then(function(r){
      if(!r||r.error||!Array.isArray(r.data))return;
      var p=Promise.resolve();r.data.forEach(function(row){p=p.then(function(){return applyReq(row)})});
      return p.then(function(){return loadList()});
    }).catch(function(e){console.warn('[bancadas] ler pedidos',e)});
  }

  /* ---------- imagens da bancada ---------- */
  var IMGMAX=70000;
  function imgOk(d){return typeof d==='string'&&d.length<=IMGMAX*1.5&&/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(d)}
  var imgKey=function(bid,iid){return 'bimg:'+bid+':'+iid};
  function getImg(bid,iid,tries){
    var k=imgKey(bid,iid);
    return Promise.resolve(typeof assetData6==='function'?assetData6(k):null).then(function(v){
      if(v)return v;
      if((tries||0)<5)return new Promise(function(r){setTimeout(r,2500)}).then(function(){return getImg(bid,iid,(tries||0)+1)});
      return null;
    }).catch(function(){return null});
  }
  function uploadImg(b,file,inst){
    if(!canEdit(b)||!inst){say('Você não pode editar esta bancada.');return Promise.resolve()}
    return imgFit6(file,560,IMGMAX).then(function(im){
      if(!imgOk(im.data)){say('Não consegui reduzir essa imagem. Tente outra.');return}
      var iid='i'+rid(),bid=b.id;
      M6.assetCache[imgKey(bid,iid)]=im.data;
      var put=direct()?blobPut6(imgKey(bid,iid),im.data,audOf(b)):sendReq('img',{bid:bid,iid:iid,data:im.data});
      return put.then(function(){
        var c=inst.viewportCenter();
        var n=inst.addNode('img',{d:{k:iid},w:240,h:Math.round(240*(im.h/im.w))||190},{at:{x:c.x,y:c.y}});
        if(n)say(direct()?'Imagem adicionada.':'Imagem adicionada. O Mestre confirma para os outros participantes.');
      });
    }).catch(function(e){say('Não consegui enviar a imagem: '+((e&&e.message)||'erro'))});
  }
  function pickFile(cb){
    var f=document.createElement('input');f.type='file';f.accept='image/*';f.style.display='none';
    f.onchange=function(){var x=f.files&&f.files[0];f.remove();if(x)cb(x)};
    document.body.appendChild(f);f.click();
  }

  /* ---------- tipos de nó extras ---------- */
  var IC={
    img:'<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M5 17l5-4 3 3 3-2 3 3"/>',
    mdoc:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8 10h8M8 14h8M8 18h5"/><circle cx="17" cy="17" r="3"/>',
    tok:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="10" r="2.6"/><path d="M7 18c1-3 3-4 5-4s4 1 5 4"/>'
  };
  function ctxFor(bid,instFn){
    return{get id(){return bid},inst:instFn,bench:function(){return benchById(bid)},parts:function(){return partsOf(benchById(bid)||{kind:bid==='shared'?'shared':'custom',members:[]})}};
  }
  function blocked(d,msg){d.innerHTML='<div class="qd-in bx-node bx-lock"><p>'+esc(msg)+'</p></div>'}
  function typesFor(bid,instFn){
    var ctx=ctxFor(bid,instFn),t={};
    t.img={label:'Imagem',short:'Imagem',icon:IC.img,group:'Mídia',w:240,h:190,minW:100,minH:80,resizable:true,noEdit:true,addLabel:'Enviar uma imagem sua',sizeInSig:false,
      render:function(n,d){
        var k=n.d&&n.d.k,id=n.id;d.innerHTML='<div class="qd-in bx-node bx-img"><span class="bx-ph">Carregando imagem…</span></div>';
        var box=d.firstChild;if(!k)return;
        getImg(bid,k).then(function(src){
          if(!box.isConnected||d.dataset.id!==id)return;
          if(!src){box.innerHTML='<span class="bx-ph">Imagem aguardando o Mestre ou indisponível para você.</span>';return}
          var im=new Image();im.alt='Imagem da bancada';im.decoding='async';im.draggable=false;im.referrerPolicy='no-referrer';
          im.onload=function(){box.textContent='';box.appendChild(im)};im.src=src;
        });
      },
      pick:function(api){var b=ctx.bench();pickFile(function(f){uploadImg(b,f,instFn())})},
      onOpen:function(n){var k=n.d&&n.d.k;if(k)getImg(bid,k,4).then(function(s){if(s)showDoc6('Imagem',s)})},openLabel:'Ver imagem'};
    t.mdoc={label:'Documento do Mestre',short:'Documento',icon:IC.mdoc,group:'Mídia',w:230,h:200,minW:140,minH:110,resizable:true,noEdit:true,addLabel:'Inserir documento enviado pelo Mestre',sizeInSig:false,
      render:function(n,d){
        var key=n.d&&n.d.k,title=(n.d&&n.d.t)||'Documento',id=n.id,parts=ctx.parts();
        if(!docAllowed(key,parts)){blocked(d,'Este documento não está liberado para todos os participantes desta bancada.');return}
        d.innerHTML='<div class="qd-in bx-node bx-doc"><p class="bx-cap">'+esc(title)+'</p><div class="bx-thumb"><span class="bx-ph">Carregando…</span></div></div>';
        var th=d.querySelector('.bx-thumb');
        Promise.resolve(assetData6(key)).then(function(src){
          if(!th.isConnected||d.dataset.id!==id)return;
          if(!src){th.innerHTML='<span class="bx-ph">Sem acesso ou indisponível.</span>';return}
          var im=new Image();im.alt=title;im.decoding='async';im.draggable=false;im.onload=function(){th.textContent='';th.appendChild(im)};im.src=src;
        }).catch(function(){});
      },
      pick:function(){focusTab('docs')},
      onOpen:function(n){var key=n.d&&n.d.k;if(key&&docAllowed(key,ctx.parts()))openDoc6(key,(n.d&&n.d.t)||'Documento')},openLabel:'Abrir documento'};
    t.tok={label:'Token',short:'Token',icon:IC.tok,group:'Mídia',w:130,h:160,minW:90,minH:110,resizable:true,noEdit:true,addLabel:'Inserir token liberado',sizeInSig:false,
      render:function(n,d){
        var tid=n.d&&n.d.id,name=(n.d&&n.d.n)||'Token',id=n.id;
        if(!tokAllowed(tid,ctx.parts())){blocked(d,'Este token não foi liberado para todos os participantes desta bancada.');return}
        d.innerHTML='<div class="qd-in bx-node bx-tok"><div class="bx-face" aria-hidden="true">'+esc((n.d&&n.d.e)||'🙂')+'</div><p class="bx-cap">'+esc(name)+'</p></div>';
        fillFace(d.querySelector('.bx-face'),tid);
      },
      pick:function(){focusTab('toks')}};
    return t;
  }

  /* ---------- instâncias do motor ---------- */
  var INST={},CUR=null,OPEN=false,HOST=null,TAB='docs',CAMP=null;
  function mkAdapter(b){
    var A={cb:null,done:[],pending:0,pt:0},key='bch:'+b.id,okey='ov_'+b.id;
    var ovl=function(){var v=lsGet(okey,null);return{nodes:v&&v.nodes||{},conns:v&&v.conns||{},del:v&&v.del||{}}};
    A.reconcile=function(remote){
      var ov=ovl(),r=remote&&typeof remote==='object'?remote:{nodes:{},conns:{},del:{}},now=Date.now(),cnt=0;
      ['nodes','conns'].forEach(function(f){Object.keys(ov[f]).forEach(function(id){
        var x=ov[f][id],rx=(r[f]||{})[id],tomb=Number((r.del||{})[id])||0,u=Number(x&&x.upd)||0;
        if((rx&&(Number(rx.upd)||0)>=u)||tomb>=u||now-u>3*DAY)delete ov[f][id];else cnt++;
      })});
      Object.keys(ov.del).forEach(function(id){var ts=Number(ov.del[id])||0,tomb=Number((r.del||{})[id])||0;if(tomb>=ts||now-ts>3*DAY)delete ov.del[id];else cnt++});
      lsSet(okey,ov);A.pending=cnt;return T3.quadroEngine.merge(r,ov);
    };
    A.load=function(){return stGet6(key).then(function(v){if(direct()){A.done=v&&Array.isArray(v.done)?v.done.slice(-300):[];return v||null}return A.reconcile(v)})};
    A.save=function(doc,delta,inst){
      if(direct()){
        return stGet6(key).catch(function(){return null}).then(function(v){
          if(v&&typeof v==='object')inst.mergeRemote(v,{silent:true});
          var snap=inst.getDoc(),mm=v&&v.meta?v.meta:meta(Object.assign({},b,{ownerName:b.ownerName||myName()}));
          return putBench(b.id,{v:1,meta:mm,nodes:snap.nodes,conns:snap.conns,del:snap.del,done:(v&&v.done||A.done).slice(-300)});
        }).then(function(){cast();return{}});
      }
      var ov=ovl(),ops=[];
      delta.nodes.forEach(function(n){ov.nodes[n.id]=n;delete ov.del[n.id];ops.push({k:'n',v:n})});
      delta.conns.forEach(function(c){ov.conns[c.id]=c;delete ov.del[c.id];ops.push({k:'c',v:c})});
      delta.removed.forEach(function(r){delete ov.nodes[r.id];delete ov.conns[r.id];ov.del[r.id]=r.upd;ops.push({k:'x',id:r.id,upd:r.upd})});
      lsSet(okey,ov);
      var cnt=Object.keys(ov.nodes).length+Object.keys(ov.conns).length+Object.keys(ov.del).length;A.pending=cnt;
      var p=Promise.resolve();
      for(var i=0;i<ops.length;i+=25)(function(chunk){p=p.then(function(){return sendReq('ops',{bid:b.id,ops:chunk})})})(ops.slice(i,i+25));
      return p.then(function(){return{pending:true,note:cnt+(cnt===1?' alteração aguardando':' alterações aguardando')+' o Mestre'}});
    };
    A.subscribe=function(cb){A.cb=cb;return function(){A.cb=null}};
    A.pull=function(){
      clearTimeout(A.pt);
      A.pt=setTimeout(function(){
        if(!A.cb)return;
        stGet6(key).then(function(v){if(A.cb&&v)A.cb(direct()?v:A.reconcile(v))}).catch(function(e){console.warn('[bancadas] ler',e)});
      },150);
    };
    return A;
  }
  function instOf(b){
    if(b.id==='shared')return T3.quadro&&T3.quadro.ensure?T3.quadro.ensure():null;
    var hit=INST[b.id];if(hit&&hit.camp===CAMP)return hit.inst;
    if(!T3.quadroEngine||!T3.quadro||!T3.quadro.base)return null;
    var base=T3.quadro.base(),types={};
    Object.keys(base.nodes).forEach(function(k){if(k!=='doc')types[k]=base.nodes[k]});
    var mine=typesFor(b.id,function(){return INST[b.id]&&INST[b.id].inst});
    Object.keys(mine).forEach(function(k){types[k]=mine[k]});
    var A=mkAdapter(b),ref={camp:CAMP,A:A,inst:null};
    ref.inst=T3.quadroEngine.create(null,{id:'bch-'+b.id,title:label(b),nodeTypes:types,connTypes:base.conns,defaultConn:'fio',templates:base.templates,
      adapter:{load:A.load,save:A.save,subscribe:A.subscribe},
      readOnly:function(){var x=benchById(b.id)||b;return !cid()||!canEdit(x)},dblAdd:'note',viewKey:'tulpa_bch_v_'+cid()+'_'+me()+'_'+b.id,maxNodes:400,toast:say});
    INST[b.id]=ref;return ref.inst;
  }
  function pullAll(){Object.keys(INST).forEach(function(k){try{INST[k].A.pull()}catch(e){}});try{T3.quadro&&T3.quadro.ensure&&0}catch(e){}}
  function destroyAll(){Object.keys(INST).forEach(function(k){try{INST[k].inst.destroy()}catch(e){}});INST={};CUR=null}

  /* ---------- interface ---------- */
  var ICO={plus:'<path d="M12 5v14M5 12h14"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'};
  var ic=function(p){return '<svg viewBox="0 0 24 24" class="bx-ic" aria-hidden="true" focusable="false">'+p+'</svg>'};
  function $(s,r){return(r||HOST).querySelector(s)}
  function build(){
    if(HOST.dataset.built==='1')return;HOST.dataset.built='1';
    HOST.innerHTML='<div class="bx-wrap"><nav class="bx-list" aria-label="Bancadas" id="bxList"></nav>'+
      '<section class="bx-main"><header class="bx-head"><div><h2 id="bxTitle"></h2><p class="sub" id="bxWho"></p></div><div class="bx-act" id="bxAct"></div><button type="button" class="u-btn" id="bxItens" data-act="itens" aria-expanded="true" aria-controls="bxPanel">Inserir</button></header>'+
      '<div class="bx-work"><div class="bx-canvas" id="bxCanvas"></div><aside class="bx-panel" id="bxPanel" aria-label="O que dá para pôr nesta bancada"></aside></div></section></div>'+
      '<div class="bx-dlg" id="bxDlg" hidden></div>';
    HOST.addEventListener('click',onClick);
    painel(!matchMedia('(max-width:1100px)').matches);
  }
  /* o painel de inserir sai da frente quando falta largura */
  function painel(on){var w=$('.bx-wrap'),b=$('#bxItens');w.classList.toggle('bx-aberto',on);b.setAttribute('aria-expanded',String(on))}
  function paintAll(){
    if(!OPEN||!HOST)return;
    build();
    var list=allBenches();
    if(!CUR||!list.some(function(b){return b.id===CUR}))CUR=list.length?(gm()?'gm':'p-'+me()):null;
    if(!list.some(function(b){return b.id===CUR}))CUR='shared';
    var h='';
    var group=function(t,items){if(!items.length)return;h+='<h3 class="bx-g">'+t+'</h3>';items.forEach(function(b){
      h+='<button type="button" class="bx-item" data-b="'+esc(b.id)+'" aria-pressed="'+(b.id===CUR)+'"><b>'+esc(label(b))+'</b><small>'+esc(who(b))+(b._pend?' · aguardando o Mestre':'')+'</small></button>'})};
    group('Principais',list.filter(function(b){return b.kind==='gm'||b.kind==='shared'||(b.kind==='personal'&&b.owner===me())}));
    group(gm()?'Pessoais dos jogadores':'',gm()?list.filter(function(b){return b.kind==='personal'&&b.owner!==me()}):[]);
    group('Personalizadas',list.filter(function(b){return b.kind==='custom'}));
    h+='<button type="button" class="u-btn bx-new" data-act="new">'+ic(ICO.plus)+' Nova bancada</button>';
    var L=$('#bxList');if(L.dataset.h!==h){L.dataset.h=h;L.innerHTML=h}
    var b=benchById(CUR);if(!b)return;
    $('#bxTitle').textContent=label(b);
    $('#bxWho').textContent=who(b)+(canEdit(b)?'':' · só leitura');
    var act='';
    if(b.kind==='custom'&&isOwner(b))act+='<button type="button" class="btn small" data-act="manage">'+ic(ICO.gear)+' Participantes</button>';
    var A=$('#bxAct');if(A.dataset.h!==act){A.dataset.h=act;A.innerHTML=act}
    mountBench(b);paintPanel();
  }
  var MOUNTED=null;
  function mountBench(b){
    if(MOUNTED===b.id)return;
    var cv=$('#bxCanvas');
    if(MOUNTED){var old=MOUNTED==='shared'?(T3.quadro&&T3.quadro.instance&&T3.quadro.instance()):INST[MOUNTED]&&INST[MOUNTED].inst;try{old&&old.detach()}catch(e){}}
    MOUNTED=b.id;
    var inst=instOf(b);
    if(!inst){cv.innerHTML='<p class="sub bx-ph">O mural ainda não carregou. Tente de novo em instantes.</p>';MOUNTED=null;return}
    cv.textContent='';inst.attach(cv);
    if(!inst.isReady())inst.load();
    setTimeout(function(){try{inst.focus()}catch(e){}},80);
    if(b.id==='shared'){try{inst.refresh(function(n){return n.t==='doc'||n.t==='mdoc'||n.t==='tok'})}catch(e){}}
  }
  function curInst(){var b=benchById(CUR);if(!b)return null;return b.id==='shared'?(T3.quadro&&T3.quadro.instance()):INST[b.id]&&INST[b.id].inst}
  function focusTab(t){TAB=t;if(OPEN){paintPanel();if($('#bxItens'))painel(true)}var p=$('#bxPanel');if(p)try{p.scrollIntoView({block:'nearest'})}catch(e){}}

  /* painel lateral: Documentos · Tokens · Imagens · (Mestre) */
  function paintPanel(){
    if(!OPEN||!HOST||!HOST.dataset.built)return;
    var b=benchById(CUR);if(!b)return;
    var tabs=[['docs','Documentos'],['toks','Tokens'],['imgs','Imagens']];if(gm())tabs.push(['mestre','Liberar']);
    if(!tabs.some(function(t){return t[0]===TAB}))TAB='docs';
    var parts=partsOf(b),h='<div class="bx-tabs" role="tablist">'+tabs.map(function(t){return '<button type="button" role="tab" data-tab="'+t[0]+'" aria-selected="'+(TAB===t[0])+'">'+t[1]+'</button>'}).join('')+'</div><div class="bx-tb">';
    var edit=canEdit(b);
    if(TAB==='docs'){
      var docs=(M6&&M6.docs)||[];
      h+='<p class="bx-hint">Documentos que o Mestre enviou. Só entram aqui os que <b>todos os participantes</b> desta bancada já podem ver.</p>';
      if(!docs.length)h+='<p class="sub">Nenhum documento disponível para você ainda.</p>';
      h+='<ul class="bx-ul">'+docs.map(function(d){
        var miss=docMissing(d.key,parts).map(pname),ok=!miss.length;
        return '<li><div><b>'+esc(d.title)+'</b>'+(ok?'':'<small class="bx-no">Bloqueado: '+esc(miss.join(', '))+' não '+(miss.length>1?'têm':'tem')+' acesso.</small>')+'</div>'+
          '<button type="button" class="btn small" data-ins="doc" data-k="'+esc(d.key)+'"'+(ok&&edit?'':' disabled')+'>Inserir</button></li>'}).join('')+'</ul>';
    }else if(TAB==='toks'){
      var tl=gm()?tokenCandidates():myTokens();
      h+='<p class="bx-hint">'+(gm()?'Todos os tokens. Os jogadores só veem os que você liberar (aba Liberar).':'Tokens que o Mestre liberou para você. Só entram na bancada se liberados para todos os participantes.')+'</p>';
      if(!tl.length)h+='<p class="sub">Nenhum token liberado por enquanto.</p>';
      h+='<ul class="bx-ul">'+tl.map(function(t){
        var miss=gm()&&!REL.map[t.id]&&parts.length?parts.map(pname):tokMissing(t.id,parts).map(pname),ok=gm()&&!parts.length?true:!miss.length;
        return '<li><span class="bx-face bx-mini" data-face="'+esc(t.id)+'" aria-hidden="true">'+esc(t.e||'🙂')+'</span><div><b>'+esc(t.n)+'</b><small>'+esc(t.r||'')+'</small>'+(ok?'':'<small class="bx-no">Bloqueado: '+esc(miss.join(', '))+' não '+(miss.length>1?'viram':'viu')+' este token.</small>')+'</div>'+
          '<button type="button" class="btn small" data-ins="tok" data-k="'+esc(t.id)+'"'+(ok&&edit?'':' disabled')+'>Inserir</button></li>'}).join('')+'</ul>';
    }else if(TAB==='imgs'){
      h+='<p class="bx-hint">Envie imagens suas (desenhos, fotos, mapas). Ficam só nesta bancada e são vistas por quem participa dela.</p><button type="button" class="btn primary" data-act="upimg"'+(edit?'':' disabled')+'>Enviar imagem…</button>'+(edit?'':'<p class="sub">Você só pode ler esta bancada.</p>');
    }else if(TAB==='mestre'&&gm()){
      h+=masterPanel();
    }
    h+='</div>';
    var P=$('#bxPanel');if(P.dataset.h!==h){P.dataset.h=h;P.innerHTML=h;
      [].forEach.call(P.querySelectorAll('[data-face]'),function(el){fillFace(el,el.dataset.face)})}
  }
  function tokenCandidates(){
    var seen={},out=[];
    var add=function(id,n,r,e){if(!id||seen[id])return;seen[id]=1;out.push({id:id,n:String(n||'Token').slice(0,60),r:r,e:e})};
    try{(M6.state.tokens||[]).forEach(function(t){
      var ch=null;try{ch=charById(t.charId)}catch(e){}
      var npc=t.npc||(ch&&ch.npcLite);
      add(t.charId,(ch&&ch.data&&ch.data.name)||(npc&&npc.name),npc?'NPC':'Personagem',npc&&npc.em||npc&&npc.ico||'🙂');
    })}catch(e){}
    try{chars3().forEach(function(c){add(c.id,c.data&&c.data.name,'Personagem','🙂')})}catch(e){}
    return out;
  }
  /* painel do Mestre: documentos enviados e liberação de tokens */
  function masterPanel(){
    var h='<h3>Documentos</h3><p class="bx-hint">Envie uma imagem para todos ou só para alguns jogadores. Quem não recebeu não consegue colocá-la em bancadas compartilhadas com outras pessoas.</p><button type="button" class="btn small primary" data-act="senddoc">Enviar documento…</button>';
    var docs=(M6&&M6.docs)||[];
    h+='<ul class="bx-ul">'+docs.map(function(d){return '<li><div><b>'+esc(d.title)+'</b><small>'+(d.audience?'Só para '+esc(d.audience.map(pname).join(', ')):'Todos na mesa')+'</small></div></li>'}).join('')+'</ul>';
    var ps=players(),tl=tokenCandidates();
    h+='<h3>Liberar tokens</h3><p class="bx-hint">Marque quem já conhece cada personagem. Jogadores só veem na aba Tokens o que você liberar.</p>';
    if(!ps.length)h+='<p class="sub">Ainda não há jogadores na campanha.</p>';
    else{
      h+='<div class="bx-grid" role="group" aria-label="Liberação de tokens"><table><thead><tr><th>Token</th><th>Todos</th>'+ps.map(function(p){return '<th>'+esc(p.n)+'</th>'}).join('')+'</tr></thead><tbody>'+
        tl.map(function(t){var r=REL.map[t.id];
          return '<tr><th scope="row">'+esc(t.n)+'</th><td><input type="checkbox" data-rel="'+esc(t.id)+'" data-u="*" aria-label="Liberar '+esc(t.n)+' para todos"'+(r==='*'?' checked':'')+'></td>'+
            ps.map(function(p){return '<td><input type="checkbox" data-rel="'+esc(t.id)+'" data-u="'+esc(p.u)+'" aria-label="Liberar '+esc(t.n)+' para '+esc(p.n)+'"'+(r==='*'||(Array.isArray(r)&&r.indexOf(p.u)>=0)?' checked':'')+'></td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'+
        '<button type="button" class="btn primary" data-act="saverel">Salvar liberações</button>';
    }
    return h;
  }
  function saveRel(){
    var tl=tokenCandidates(),ps=players(),map={},per={},all=[];
    tl.forEach(function(t){
      var boxes=[].slice.call(HOST.querySelectorAll('[data-rel="'+CSS.escape(t.id)+'"]')),every=false,list=[];
      boxes.forEach(function(x){if(!x.checked)return;if(x.dataset.u==='*')every=true;else list.push(x.dataset.u)});
      if(every||(ps.length&&list.length===ps.length)){map[t.id]='*';all.push(t)}
      else if(list.length){map[t.id]=list;list.forEach(function(u){(per[u]=per[u]||[]).push(t)})}
    });
    var info=function(t){return{id:t.id,n:t.n,r:t.r||'',e:t.e||'🙂'}};
    var ops=[stPut6('bchtok:map','bchtok',{m:map},null),stPut6('bchtok:all','bchtok',{tokens:all.map(info)},null)];
    ps.forEach(function(p){ops.push(stPut6('bchtok:'+p.u,'bchtok',{tokens:(per[p.u]||[]).map(info)},[p.u]))});
    /* retratos: um por token, com a mesma audience da liberação */
    tl.forEach(function(t){
      var r=map[t.id];if(!r)return;
      var p=portrait(t.id);
      if(p)ops.push(Promise.resolve(p).then(function(src){if(src)return blobPut6('bchimg:'+safe(t.id),src,r==='*'?null:r)}));
    });
    return Promise.all(ops).then(function(){cast();say('Liberações salvas.');return loadRel()}).catch(function(e){say('Não consegui salvar: '+((e&&e.message)||'erro'))});
  }
  function portrait(tid){
    try{
      var ch=charById(tid),d=ch&&ch.data;
      var v=d&&(d.tokenAvatar||d.avatar);if(typeof v!=='string'||!/^data:image\//.test(v)||v.length>=200000)v=null;
      /* NPC rápido: a foto vem antes do avatar, que é só a sigla enquanto a foto não carregou */
      if(String(tid).slice(0,4)==='npc:'){
        var nid=String(tid).slice(4),tk=(M6.state.tokens||[]).filter(function(x){return x.charId===tid})[0];
        var k=(tk&&tk.npc&&tk.npc.ph)||nid;
        return Promise.resolve(assetData6('npcimg:'+k)).then(function(f){return f||v},function(){return v});
      }
      return v;
    }catch(e){}
    return null;
  }
  /* retrato para mostrar neste aparelho: o Mestre tem a ficha à mão; o jogador usa a cópia publicada na liberação */
  function faceSrc(tid){
    var pub=function(){return Promise.resolve(assetData6('bchimg:'+safe(tid))).catch(function(){return null})};
    var own=function(){return Promise.resolve(portrait(tid)).catch(function(){return null})};
    var a=gm()?own:pub,b=gm()?pub:own;
    return a().then(function(src){return src||b()});
  }
  function fillFace(el,tid){
    faceSrc(tid).then(function(src){
      if(!src||!el.isConnected)return;
      var im=new Image();im.alt='';im.draggable=false;im.onload=function(){el.textContent='';el.appendChild(im)};im.src=src;
    });
  }

  /* ---------- inserir ---------- */
  function insert(kind,key){
    var b=benchById(CUR),inst=curInst();if(!b||!inst||!canEdit(b))return;
    var parts=partsOf(b),c=inst.viewportCenter(),j=((insert.n=(insert.n||0)+1)%7)*22,at={x:c.x+j-60,y:c.y+j-40};
    if(kind==='doc'){
      if(!docAllowed(key,parts)){say('Esse documento não está liberado para todos os participantes desta bancada.');return}
      var d=docMeta(key);
      if(inst.find(function(n){return n.t==='mdoc'&&n.d&&n.d.k===key})){say('Esse documento já está na bancada.');return}
      inst.addNode('mdoc',{d:{k:key,t:String(d.title||'Documento').slice(0,80)}},{at:at});
    }else{
      if(!(gm()&&!parts.length)&&!tokAllowed(key,parts)){say('Esse token não foi liberado para todos os participantes desta bancada.');return}
      var t=(gm()?tokenCandidates():myTokens()).filter(function(x){return x.id===key})[0];if(!t)return;
      inst.addNode('tok',{d:{id:t.id,n:t.n,e:t.e||'🙂'}},{at:at});
    }
  }

  /* ---------- diálogos ---------- */
  function dialog(html){var d=$('#bxDlg');d.innerHTML='<div class="bx-card" role="dialog" aria-modal="true" aria-labelledby="bxDT">'+html+'</div>';d.hidden=false;var f=d.querySelector('input,select,button');if(f)try{f.focus()}catch(e){}}
  function closeDlg(){var d=$('#bxDlg');if(d){d.hidden=true;d.innerHTML=''}}
  function benchForm(b){
    var ps=players().filter(function(p){return p.u!==(b?b.owner:me())||false});
    if(!b)ps=players().filter(function(p){return p.u!==me()});
    var cur={};if(b)(b.members||[]).forEach(function(m){cur[m.u]=m});
    var h='<h3 id="bxDT">'+(b?'Participantes de “'+esc(b.name)+'”':'Nova bancada')+'</h3>';
    h+=(b?'':'<label class="bx-lab" for="bxName">Nome da bancada</label><input id="bxName" maxlength="60" autocomplete="off" placeholder="Ex.: Caso do Porto (só eu e Max)">');
    h+='<p class="bx-hint">Escolha quem vê e quem pode editar. Você sempre participa; o Mestre vê todas as bancadas.</p>';
    h+=ps.length?'<ul class="bx-ul">'+ps.map(function(p){var m=cur[p.u];
      return '<li><label><input type="checkbox" data-m="'+esc(p.u)+'"'+(m?' checked':'')+'> <b>'+esc(p.n)+'</b></label><label class="bx-rw"><input type="checkbox" data-rw="'+esc(p.u)+'"'+(!m||m.rw?' checked':'')+'> pode editar</label></li>'}).join('')+'</ul>':'<p class="sub">Ainda não há outros jogadores na campanha.</p>';
    h+='<div class="bx-btns"><button type="button" class="btn small" data-act="dlgx">Cancelar</button>'+(b?'<button type="button" class="btn small danger" data-act="delb">Excluir bancada</button>':'')+'<button type="button" class="btn small primary" data-act="'+(b?'savem':'create')+'">'+(b?'Salvar':'Criar')+'</button></div>';
    dialog(h);
  }
  function readMembers(){
    var out=[];[].slice.call(HOST.querySelectorAll('[data-m]')).forEach(function(x){
      if(!x.checked)return;var u=x.dataset.m,rw=HOST.querySelector('[data-rw="'+CSS.escape(u)+'"]');
      out.push({u:u,n:pname(u),rw:rw&&rw.checked?1:0});
    });
    return out;
  }
  function doCreate(){
    var name=($('#bxName').value||'').trim();if(!name){say('Dê um nome à bancada.');return}
    var members=readMembers(),id='b'+rid();
    var m=meta({id:id,name:name,owner:me(),ownerName:myName(),members:members});
    closeDlg();
    var done=function(){CUR=id;LIST.push(fromMeta(m,!direct()));paintAll();loadList()};
    if(direct()){queue(function(){return createBench(me(),myName(),id,m)}).then(done)}
    else sendReq('create',{bid:id,meta:m}).then(function(){var p=lsGet('bchp',[]);p.push({t:Date.now(),meta:m});lsSet('bchp',p);say('Bancada criada. O Mestre confirma em instantes.');done()}).catch(function(e){say('Não consegui criar: '+((e&&e.message)||'erro'))});
  }
  function doManage(){
    var b=benchById(CUR);if(!b)return;var members=readMembers();closeDlg();
    var apply=direct()?queue(function(){return stGet6('bch:'+b.id).then(function(v){if(!v)return;var m=meta(Object.assign({},v.meta,{members:cleanMembers(members,v.meta.owner)}));m.owner=v.meta.owner;m.ownerName=v.meta.ownerName;m.at=v.meta.at;v.meta=m;return putBench(b.id,v).then(cast)})}):sendReq('members',{bid:b.id,members:members});
    apply.then(function(){say(direct()?'Participantes atualizados.':'Pedido enviado. O Mestre aplica em instantes.');return loadList()}).catch(function(e){say('Não consegui salvar: '+((e&&e.message)||'erro'))});
  }
  async function doDelete(){
    var b=benchById(CUR);if(!b)return;
    if(!await T3.dlg.confirm('Excluir a bancada “'+b.name+'” para todos? Isso não pode ser desfeito.',{ok:'Excluir bancada',perigo:true}))return;
    closeDlg();
    var p=direct()?queue(function(){return stDel6('bch:'+b.id).then(cast)}):sendReq('delete',{bid:b.id});
    p.then(function(){LIST=LIST.filter(function(x){return x.id!==b.id});if(INST[b.id]){try{INST[b.id].inst.destroy()}catch(e){}delete INST[b.id]}CUR=null;MOUNTED=null;paintAll();loadList()}).catch(function(e){say('Não consegui excluir: '+((e&&e.message)||'erro'))});
  }

  function onClick(e){
    var t=e.target.closest('[data-b],[data-act],[data-tab],[data-ins]');if(!t||!HOST.contains(t))return;
    if(t.dataset.b){CUR=t.dataset.b;paintAll();return}
    if(t.dataset.tab){TAB=t.dataset.tab;paintPanel();return}
    if(t.dataset.ins){insert(t.dataset.ins,t.dataset.k);return}
    var a=t.dataset.act;
    if(a==='itens')painel(t.getAttribute('aria-expanded')!=='true');
    else if(a==='new')benchForm(null);
    else if(a==='manage')benchForm(benchById(CUR));
    else if(a==='create')doCreate();
    else if(a==='savem')doManage();
    else if(a==='delb')doDelete();
    else if(a==='dlgx')closeDlg();
    else if(a==='upimg'){var b=benchById(CUR);pickFile(function(f){uploadImg(b,f,curInst())})}
    else if(a==='senddoc'){try{openSendDoc6()}catch(x){say('Não consegui abrir o envio.')}}
    else if(a==='saverel')saveRel();
  }

  /* ---------- abrir, fechar, sincronizar ---------- */
  function show(host){
    HOST=host;OPEN=true;CAMP=cid();
    if(!CAMP||!HOST)return;
    build();
    Promise.all([loadList(),loadRel(),(typeof refreshDocs6==='function'?refreshDocs6():null)]).then(function(){if(OPEN)paintAll()}).catch(function(){});
    paintAll();
    if(gm())scanReqs();
  }
  function hide(){
    OPEN=false;
    var b=MOUNTED&&benchById(MOUNTED);
    var i=MOUNTED&&(MOUNTED==='shared'?(T3.quadro&&T3.quadro.instance&&T3.quadro.instance()):INST[MOUNTED]&&INST[MOUNTED].inst);
    try{i&&i.detach()}catch(e){}
    MOUNTED=null;void b;
  }
  window.addEventListener('tulpa:bancada-view',function(e){
    var d=e.detail||{};
    if(d.view==='bancadas')show(d.host);else if(OPEN)hide();
  });
  var soon=null;
  function refreshSoon(){clearTimeout(soon);soon=setTimeout(function(){if(!cid())return;loadList();loadRel();pullAll();if(OPEN&&typeof refreshDocs6==='function')Promise.resolve(refreshDocs6()).then(function(){paintPanel()})},200)}
  if(typeof onStoreChange6==='function'){
    var _osc=onStoreChange6;
    onStoreChange6=function(p){
      var out=_osc.apply(this,arguments);
      try{var r=p&&p.new&&Object.keys(p.new).length?p.new:null,k=r?(r.key||r.item_key||''):'';if(!r||/(^|~)(bch:|bchtok)/.test(String(k))||/(^|~)doc:/.test(String(k)))refreshSoon()}catch(e){console.warn('[bancadas] store',e)}
      return out;
    };
  }
  try{M6.hooks.cast.push(function(p){if(p&&(p.t==='bch'||p.t==='doc')&&p.from!==me())refreshSoon()})}catch(e){}
  window.addEventListener('tulpa:sync',function(){refreshSoon()});
  if(typeof processRow==='function'){
    var _pr=processRow;
    processRow=function(row,live){
      var out=_pr.apply(this,arguments);
      try{if(row&&row.detail&&row.detail.cmb==='bchreq'&&gm()&&T3.bancadasX.pronta)applyReq(row)}catch(e){console.warn('[bancadas] linha',e)}
      return out;
    };
  }
  var lastCamp=null,tick=0;
  function vigia(){
    try{
      var c=cid();
      if(c!==lastCamp){lastCamp=c;destroyAll();LIST=[];LISTED=false;REL={map:{},all:[],mine:[],loaded:false,camp:null};MOUNTED=null;CAMP=c}
      else if(c&&gm()&&++tick%12===0)scanReqs();
    }catch(e){}
  }
  setInterval(vigia,4000);
  vigia();

  T3.bancadasX={
    typesFor:typesFor,vet:vet,
    docAllowed:function(bid,key){var b=benchById(bid);return docAllowed(key,partsOf(b||{kind:bid==='shared'?'shared':'custom',members:[]}))},
    tokAllowed:function(bid,id){var b=benchById(bid);return tokAllowed(id,partsOf(b||{kind:'custom',members:[]}))},
    select:function(id){CUR=id;if(OPEN)paintAll()},
    benches:allBenches,state:function(){return{cur:CUR,tab:TAB,open:OPEN,list:LIST.length,rel:REL}},
    _acl:{canRead:canRead,docMissing:docMissing,partsOf:partsOf}
  };
  /* este arquivo chega depois da entrada na campanha (js/60d). Os pedidos que esperavam só são aplicados com a lista de
     bancadas, os acessos e os documentos lidos: antes disso o filtro de sigilo recusaria o que é permitido */
  function pronto(){
    T3.bancadasX.pronta=true;
    window.dispatchEvent(new CustomEvent('tulpa:bancadas-prontas'));
    if(cid()&&gm())scanReqs();
  }
  if(!cid())pronto();
  else Promise.all([loadList(),loadRel(),gm()&&typeof refreshDocs6==='function'?refreshDocs6():null].map(function(p){return Promise.resolve(p).catch(function(e){console.warn('[bancadas] carga',e)})})).then(pronto);
})();
