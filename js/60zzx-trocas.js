/* ==========================================================================
   TULPA RPG · Fase 4 · Trocas entre jogadores (item ou Óbolos)
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.trocas. Sem SQL.

   - Linhas cmb:'trade' em campaign_rolls: offer, accept, refuse, cancel.
     A PRIMEIRA resposta de uma oferta decide, nos dois aparelhos.
   - Quem oferece reserva (o item sai da ficha dele e fica em d.trocas; os
     Óbolos saem da carteira e ficam em PET.esc2). Aceitou: a reserva some e
     quem recebe aplica uma única vez. Recusou ou cancelou: a reserva volta.
   - Funciona com o outro aparelho desligado: a conferência roda ao entrar.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__trocas)return;
  window.__trocas=true;

  const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const el=id=>document.getElementById(id);
  const gm=()=>{try{return isGM6()}catch(e){return false}};
  const nid=()=>'t'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
  const copia=v=>JSON.parse(JSON.stringify(v));
  const jogadores=()=>{try{return T3.mesaSeats().players.map(s=>s.ch).filter(Boolean)}catch(e){return[]}};
  const meus=()=>chars3().filter(c=>c.ownerId===uid3()&&c._sheetAvailable!==false);
  const alvos=de=>jogadores().filter(c=>c.id!==de&&c.ownerId&&c.ownerId!==uid3());
  const nomeItem=(it,q)=>(q>1?q+'× ':'')+String((it&&it.name)||'item').slice(0,60);
  const oque=o=>o.coins?o.coins+' Óbolos':nomeItem(o.item,o.item&&o.item.qty);

  /* ---------- registro da sessão (neste aparelho) ---------- */
  const logKey=()=>'tulpa_trocas_'+((camp3()||{}).id||'')+'_'+uid3();
  const lerLog=()=>{try{const a=JSON.parse(localStorage.getItem(logKey())||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
  function anota(txt){const a=lerLog();a.unshift({t:Date.now(),txt});try{localStorage.setItem(logKey(),JSON.stringify(a.slice(0,30)))}catch(e){}}

  /* ---------- banco ---------- */
  async function linha(detail,ch){
    const c=camp3();if(!c||!sb())throw new Error('Sem campanha conectada.');
    const r=await sb().from('campaign_rolls').insert({campaign_id:c.id,character_id:(ch&&ch.id)||null,character_name:ch?nm(ch):myLabel(),roller_id:uid3(),roller_label:myLabel(),skill:'Troca',attribute:null,dice:[],bonus:0,total:0,detail:{cmb:'trade',...detail}});
    if(r&&r.error)throw r.error;
  }
  async function todas(){
    const c=camp3();if(!c||!sb())return null;
    const r=await sb().from('campaign_rolls').select('*').eq('campaign_id',c.id).eq('detail->>cmb','trade').order('created_at',{ascending:true}).limit(400);
    if(r.error)throw r.error;
    return r.data||[];
  }
  /* oferta + a primeira resposta válida de cada uma */
  function resolve(rows){
    const m=new Map();
    for(const r of rows){
      const d=r.detail||{};
      if(d.t==='offer'&&d.tid&&!m.has(d.tid)&&r.roller_id===d.fromU)m.set(d.tid,{o:d,res:''});
    }
    for(const r of rows){
      const d=r.detail||{},x=m.get(d.tid);
      if(!x||x.res||d.t==='offer')continue;
      const doAlvo=(d.t==='accept'||d.t==='refuse')&&r.roller_id===x.o.toU,doDono=d.t==='cancel'&&r.roller_id===x.o.fromU;
      if(doAlvo||doDono)x.res=d.t;
    }
    return m;
  }

  /* ---------- reserva do remetente ---------- */
  async function carteira(fn){let out;await petTx20(p=>{const r=fn(p);out=r;return r===false?false:true});return out}
  const saldo=()=>petTx20(p=>{ultimoSaldo=Math.max(0,Math.floor(Number(p.coins)||0));return false}).then(()=>ultimoSaldo);
  let ultimoSaldo=0;
  const reservasItem=()=>{const out=[];meus().forEach(c=>(dOf6(c).trocas||[]).forEach(t=>out.push({...t,ch:c})));return out};
  let reservasCoin=[];
  async function lerCarteira(){await petTx20(p=>{reservasCoin=Array.isArray(p.esc2)?p.esc2.filter(x=>x.camp===(camp3()||{}).id):[];return false})}

  async function oferecer({de,para,itemId,qtd,coins}){
    const from=charById(de),to=charById(para);
    if(!from||!to||from.id===to.id||!to.ownerId||to.ownerId===uid3()||from.ownerId!==uid3()){toast('Escolha o seu personagem e o de outra pessoa.');return null}
    const tid=nid(),base={t:'offer',tid,fromU:uid3(),toU:to.ownerId,fromC:from.id,toC:to.id,fromN:nm(from),toN:nm(to)};
    if(itemId){
      const d=dOf6(from),it=E.ensureInv(d).items.find(i=>i.id===itemId);
      if(!it||it.dropPend){toast('Esse item não está disponível para troca.');return null}
      const total=Math.max(1,Number(it.qty)||1),n=Math.max(1,Math.min(total,Math.floor(Number(qtd)||total)));
      const vai=copia(it);delete vai.id;delete vai.equipped;if(it.qty!=null)vai.qty=n;
      const guarda=x=>{
        const inv=E.ensureInv(x),t=inv.items.find(i=>i.id===itemId);if(!t)return;
        if(n<total)t.qty=total-n;else{inv.items=inv.items.filter(i=>i.id!==itemId);if(x.armaEmUso===itemId)x.armaEmUso=''}
        x.trocas=[...(x.trocas||[]),{tid,item:vai,toN:nm(to),camp:camp3().id}].slice(-12);
      };
      mutateChar(from,guarda);
      try{await linha({...base,item:vai},from)}
      catch(e){devolveItem(from,tid);toast('Não consegui enviar a oferta. O item continua com você.');return null}
    }else{
      const n=Math.floor(Number(coins));
      if(!(Number.isSafeInteger(n)&&n>0)){toast('Informe quantos Óbolos, em número inteiro.');return null}
      const ok=await carteira(p=>{
        if((Number(p.coins)||0)<n)return false;
        p.coins-=n;p.esc2=[...(p.esc2||[]),{tid,coins:n,toN:nm(to),camp:camp3().id}].slice(-12);return true;
      });
      if(!ok){toast('Óbolos insuficientes.');return null}
      try{await linha({...base,coins:n},from)}
      catch(e){await devolveCoins(tid);toast('Não consegui enviar a oferta. Os Óbolos continuam com você.');return null}
    }
    toast('Oferta enviada para '+nm(to)+'. Fica reservada até a resposta.');
    await confere();
    return tid;
  }
  function devolveItem(ch,tid){
    mutateChar(ch,x=>{
      const t=(x.trocas||[]).find(y=>y.tid===tid);if(!t)return;
      x.trocas=x.trocas.filter(y=>y.tid!==tid);
      E.autoPlace(x,{...copia(t.item),id:rid()});
    });
  }
  const devolveCoins=tid=>carteira(p=>{
    const t=(p.esc2||[]).find(y=>y.tid===tid);if(!t)return false;
    p.esc2=p.esc2.filter(y=>y.tid!==tid);p.coins=(Number(p.coins)||0)+t.coins;return true;
  });

  /* ---------- conferência: aplica o que as linhas já decidiram ---------- */
  let fila=Promise.resolve(),pendentes=[],enviadas=[];
  const avisadas=new Set();
  const confere=()=>(fila=fila.then(passo).catch(e=>console.warn('[trocas]',e)));
  async function passo(){
    if(!camp3()||!sb())return;
    const rows=await todas();if(!rows)return;
    const m=resolve(rows),eu=uid3();
    await lerCarteira();
    /* minhas reservas */
    for(const t of reservasItem()){
      if(t.camp!==camp3().id)continue;
      const x=m.get(t.tid);if(!x||!x.res)continue;
      if(x.res==='accept'){mutateChar(t.ch,d=>{d.trocas=(d.trocas||[]).filter(y=>y.tid!==t.tid)});anota('Você entregou '+oque(x.o)+' para '+x.o.toN+'.')}
      else{devolveItem(t.ch,t.tid);anota((x.res==='refuse'?x.o.toN+' recusou: ':'Cancelada: ')+oque(x.o)+' voltou para você.')}
    }
    for(const t of reservasCoin.slice()){
      const x=m.get(t.tid);if(!x||!x.res)continue;
      if(x.res==='accept'){await carteira(p=>{p.esc2=(p.esc2||[]).filter(y=>y.tid!==t.tid);return true});anota('Você entregou '+t.coins+' Óbolos para '+x.o.toN+'.')}
      else{await devolveCoins(t.tid);anota(t.coins+' Óbolos voltaram para você.')}
    }
    /* o que me deram e eu aceitei */
    for(const [tid,x] of m){
      if(x.o.toU!==eu||x.res!=='accept')continue;
      if(x.o.coins){
        const n=Math.floor(Number(x.o.coins));if(!(n>0&&Number.isSafeInteger(n)))continue;
        const novo=await carteira(p=>{if((p.trk||[]).includes(tid))return false;p.coins=(Number(p.coins)||0)+n;p.trk=[...(p.trk||[]),tid].slice(-80);return true});
        if(novo){anota(x.o.fromN+' entregou '+n+' Óbolos para você.');toast('💰 Você recebeu '+n+' Óbolos de '+x.o.fromN+'.')}
      }else if(x.o.item){
        const ch=charById(x.o.toC);
        if(!ch||ch.ownerId!==eu||ch._sheetAvailable===false||(dOf6(ch).trocasFeitas||[]).includes(tid))continue;
        mutateChar(ch,d=>{
          if((d.trocasFeitas||[]).includes(tid))return;
          d.trocasFeitas=[...(d.trocasFeitas||[]),tid].slice(-80);
          E.autoPlace(d,{...copia(x.o.item),id:rid()});
        });
        anota(x.o.fromN+' entregou '+oque(x.o)+' para '+nm(ch)+'.');toast('📦 '+nm(ch)+' recebeu '+oque(x.o)+'.');
      }
    }
    pendentes=[...m.values()].filter(x=>!x.res&&x.o.toU===eu).map(x=>x.o);
    enviadas=[...m.values()].filter(x=>!x.res&&x.o.fromU===eu).map(x=>x.o);
    for(const o of pendentes)if(!avisadas.has(o.tid)){avisadas.add(o.tid);toast('🤝 '+o.fromN+' quer te entregar '+oque(o)+'. Abra o Grupo › Trocas para responder.');try{fx5('sfx_sino')}catch(e){}}
    await lerCarteira();
    render();
  }
  async function responder(tid,aceita){
    const o=pendentes.find(x=>x.tid===tid);if(!o)return;
    if(!await T3.dlg.confirm((aceita?'Aceitar ':'Recusar ')+oque(o)+' de '+o.fromN+'?',{ok:aceita?'Aceitar':'Recusar'}))return;
    try{
      await linha({t:aceita?'accept':'refuse',tid},charById(o.toC));
      await confere();
      if(aceita)await linha({t:'log',tid,cmb:'log',text:'🤝 '+o.toN+' recebeu '+oque(o)+' de '+o.fromN+'.'},charById(o.toC));
    }catch(e){toast('Não consegui responder. Tente de novo.')}
    abre();
  }
  async function cancelar(tid){
    try{
      const rows=await todas();
      if(rows&&!resolve(rows).has(tid)){
        /* a oferta sumiu (histórico apagado): devolve direto */
        const t=reservasItem().find(x=>x.tid===tid);
        if(t)devolveItem(t.ch,tid);else await devolveCoins(tid);
      }else await linha({t:'cancel',tid});
      await confere();
    }catch(e){toast('Não consegui cancelar. Tente de novo.')}
  }

  /* ---------- janela ---------- */
  let escolha={};
  function render(){
    const r=el('trRoot');if(!r)return;
    const sig=JSON.stringify([pendentes.map(o=>o.tid),reservasItem().map(t=>t.tid),reservasCoin.map(t=>t.tid),lerLog().length]);
    if(r.dataset.sig===sig)return;r.dataset.sig=sig;
    const res=reservasItem().filter(t=>t.camp===(camp3()||{}).id).map(t=>({tid:t.tid,txt:nomeItem(t.item,t.item.qty)+' para '+t.toN})).concat(reservasCoin.map(t=>({tid:t.tid,txt:t.coins+' Óbolos para '+t.toN})));
    el('trListas').innerHTML=
      (pendentes.length?'<h4>Para você responder</h4><ul class="tr-lista">'+pendentes.map(o=>'<li><span><b>'+h(o.fromN)+'</b> quer entregar <b>'+h(oque(o))+'</b> para '+h(o.toN)+'</span><button type="button" class="btn small primary" data-tr="sim|'+h(o.tid)+'">Aceitar</button><button type="button" class="btn small" data-tr="nao|'+h(o.tid)+'">Recusar</button></li>').join('')+'</ul>':'')+
      (res.length?'<h4>Aguardando resposta</h4><ul class="tr-lista">'+res.map(t=>'<li><span>'+h(t.txt)+'</span><button type="button" class="btn small" data-tr="cancelar|'+h(t.tid)+'">Cancelar e pegar de volta</button></li>').join('')+'</ul>':'')+
      (lerLog().length?'<h4>Nesta campanha</h4><ul class="tr-log">'+lerLog().slice(0,8).map(l=>'<li>'+h(new Date(l.t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}))+' · '+h(l.txt)+'</li>').join('')+'</ul>':'');
  }
  function formulario(){
    const f=el('trForm');if(!f)return;
    const mine=meus(),de=mine.find(c=>c.id===escolha.de)||mine[0];
    const lista=de?alvos(de.id):[];
    if(!de||!lista.length){f.innerHTML='<p class="sub">'+(de?'Não há personagem de outra pessoa nesta mesa.':'Você precisa de um personagem seu para trocar.')+'</p>';return}
    escolha.de=de.id;
    if(!lista.some(c=>c.id===escolha.para))escolha.para=lista[0].id;
    const itens=E.ensureInv(dOf6(de)).items.filter(i=>!i.dropPend),tipo=escolha.tipo==='coins'||!itens.length?'coins':'item';
    escolha.tipo=tipo;
    if(!itens.some(i=>i.id===escolha.item))escolha.item=itens[0]?.id||'';
    const it=itens.find(i=>i.id===escolha.item),q=Math.max(1,Number(it?.qty)||1);
    const opt=(v,t,s)=>'<option value="'+h(v)+'"'+(s===v?' selected':'')+'>'+h(t)+'</option>';
    f.innerHTML='<div class="tr-grade">'+(mine.length>1?'<div class="field"><label for="trDe">De</label><select id="trDe">'+mine.map(c=>opt(c.id,nm(c),de.id)).join('')+'</select></div>':'')+
      '<div class="field"><label for="trPara">Para</label><select id="trPara">'+lista.map(c=>opt(c.id,nm(c),escolha.para)).join('')+'</select></div>'+
      '<div class="field"><label for="trTipo">O quê</label><select id="trTipo">'+(itens.length?opt('item','Um item da ficha',tipo):'')+opt('coins','Óbolos',tipo)+'</select></div>'+
      (tipo==='item'?'<div class="field"><label for="trItem">Item</label><select id="trItem">'+itens.map(i=>opt(i.id,nomeItem(i,i.qty),escolha.item)).join('')+'</select></div>'+(q>1?'<div class="field"><label for="trQtd">Quantidade (até '+q+')</label><input id="trQtd" type="number" min="1" max="'+q+'" value="'+q+'" inputmode="numeric"></div>':'')
        :'<div class="field"><label for="trN">Óbolos (você tem <span id="trSaldo">…</span>)</label><input id="trN" type="number" min="1" value="10" inputmode="numeric"></div>')+
      '</div><button type="button" class="btn primary" data-tr="oferecer">Oferecer</button>';
    if(tipo==='coins')saldo().then(v=>{const s=el('trSaldo');if(s)s.textContent=v});
  }
  async function clique(e){
    const b=e.target.closest('[data-tr]');if(!b)return;
    const [a,id]=b.dataset.tr.split('|');
    if(a==='sim'||a==='nao')responder(id,a==='sim');
    else if(a==='cancelar')cancelar(id);
    else if(a==='oferecer'){
      const de=escolha.de,para=escolha.para,item=escolha.tipo==='item'?escolha.item:'';
      const qtd=el('trQtd')?.value,coins=el('trN')?.value,to=charById(para),it=item&&E.ensureInv(dOf6(charById(de))).items.find(i=>i.id===item);
      if(!item&&!(Math.floor(Number(coins))>0)){toast('Informe quantos Óbolos.');return}
      const txt=item?nomeItem(it,qtd||it?.qty):Math.floor(Number(coins))+' Óbolos';
      if(!await T3.dlg.confirm('Entregar '+txt+' para '+nm(to)+'? Sai de você agora e volta se a pessoa recusar.',{ok:'Entregar'}))return;
      await oferecer({de,para,itemId:item,qtd,coins});
      abre();
    }
  }
  function abre(pre){
    if(pre)escolha={...escolha,...pre};
    openModal('TROCAS','Entregar e receber','<div id="trRoot"><div id="trForm"></div><div id="trListas"></div></div>','Fechar',()=>closeModal());
    const r=el('trRoot');
    r.addEventListener('click',clique);
    r.addEventListener('change',e=>{
      const k={trDe:'de',trPara:'para',trTipo:'tipo',trItem:'item'}[e.target.id];
      if(k){escolha[k]=e.target.value;formulario();el(e.target.id)?.focus()}
    });
    formulario();render();confere();
  }

  /* ---------- ligações ---------- */
  if(typeof processRow==='function'){
    const _pr=processRow;
    processRow=function(row){const out=_pr.apply(this,arguments);try{if(row&&row.detail&&row.detail.cmb==='trade')confere()}catch(e){}return out};
  }
  /* "🎁 Dar" do inventário: para outra pessoa passa pela oferta com aceite */
  if(typeof giveItem==='function'){
    const _g=giveItem;
    giveItem=function(id){
      const ch=charById(activeCharacterId);
      if(!gm()&&ch&&ch.ownerId===uid3()&&alvos(ch.id).length){abre({de:ch.id,tipo:'item',item:id});return Promise.resolve()}
      return _g.apply(this,arguments);
    };
  }
  let campAtual='';
  setInterval(()=>{
    if(document.hidden)return;
    const c=camp3(),id=c&&sb()&&c.characters&&c.characters.length?c.id:'';
    if(id&&id!==campAtual){campAtual=id;confere()}else if(!id)campAtual='';
  },3000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&campAtual)confere()});
  M6.hooks.leave.push(()=>{pendentes=[];enviadas=[];campAtual=''});

  if(T3.party)T3.party.add({id:'trocas',label:'🤝 Trocas',show:ch=>!gm()&&meus().length>0,run:ch=>abre(ch.ownerId!==uid3()?{para:ch.id}:{de:ch.id})});
  if(T3.gaveta&&T3.gaveta.add)T3.gaveta.add({titulo:'Trocas',html:ch=>!gm()&&ch.ownerId===uid3()?'<button type="button" class="btn small" data-gvt="trocas">🤝 Entregar item ou Óbolos</button>':'',click:(b,ch)=>{if(b.dataset.gvt==='trocas'){T3.gaveta.close();abre({de:ch.id})}}});

  T3.trocas={open:abre,oferecer,confere,responder,cancelar,resolve,pendentes:()=>pendentes.slice()};
})();
