/* ==========================================================================
   TULPA RPG · Fase 4 · Prontuário de Campo, facções, pessoas e sinergia
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.prontuario.

   - Caso: M6.state.caso (só o Mestre grava). O jogador registra a suspeita
     por uma linha cmb:'casoreq' que o aparelho do Mestre aplica.
   - Facções e pessoas: o registro completo é só do Mestre (campaign_store
     com audience dele, ou só no aparelho sem a tabela). Para a mesa vai
     apenas o que ele marcou como visível (M6.state.registro).
   - Sinergia é narrativa: registra e sugere, nunca muda uma rolagem.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__prontuario)return;
  window.__prontuario=true;

  const gm=()=>{try{return isGM6()}catch(e){return false}};
  const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const el=id=>document.getElementById(id);
  const nid=p=>p+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
  const corta=(s,n)=>String(s==null?'':s).trim().slice(0,n);

  /* ====================== caso ====================== */
  const EVID=['EMF nível 5','Orbs','Escrita UV','Fita K7 3','Fita K7 4','Pista-chave'];
  const TIPOS=['Espírito','Entidade Elemental','Trauma Manifesto','Culto Humano','Possessão','Fraude'];
  const STATUS={aberto:'Em Aberto',proximo:'Próximo de Concluir',encerrado:'Encerrado'};
  const novoCaso=()=>({t:'Caso sem nome',status:'aberto',hip:'',tipos:TIPOS.slice(),ev:EVID.map((n,i)=>({i:'e'+i,n,on:false})),notas:{}});
  const caso=()=>(M6.state&&M6.state.caso)||null;
  const grava=c=>{if(!gm())return;setState6({caso:c});pinta()};
  function muda(fn){const c=JSON.parse(JSON.stringify(caso()||novoCaso()));fn(c);grava(c)}
  const marcadas=c=>c.ev.filter(e=>e.on).length;

  function suspeitar(tipo,texto){
    const c=caso();if(!c||c.status==='encerrado')return;
    const nota={tipo:corta(tipo,40),texto:corta(texto,240)};
    if(gm()){muda(x=>{x.notas[uid3()]={...nota,n:'Mestre',at:Date.now()}});return}
    const cm=camp3();
    if(!cm||!sb()){toast('Sem campanha conectada.');return}
    sb().from('campaign_rolls').insert({campaign_id:cm.id,character_id:null,character_name:myLabel(),roller_id:uid3(),roller_label:myLabel(),skill:'Prontuário',attribute:null,dice:[],bonus:0,total:0,detail:{cmb:'casoreq',...nota}})
      .then(r=>{if(r&&r.error)throw r.error;toast('Suspeita enviada ao Mestre.')}).catch(()=>toast('Não consegui enviar a suspeita.'));
  }
  const vistas=new Set();
  function aplica(row){
    const d=row&&row.detail,c=caso();
    if(!d||d.cmb!=='casoreq'||!gm()||!c||!row.id||vistas.has(row.id)||!row.roller_id)return;
    vistas.add(row.id);
    const at=Date.parse(row.created_at)||Date.now(),antes=c.notas[row.roller_id];
    if(antes&&antes.at>=at)return;
    muda(x=>{x.notas[row.roller_id]={tipo:corta(d.tipo,40),texto:corta(d.texto,240),n:corta(row.roller_label||'Jogador',40),at};
      const k=Object.keys(x.notas);if(k.length>12)delete x.notas[k[0]]});
  }
  if(typeof processRow==='function'){
    const _pr=processRow;
    processRow=function(row){const out=_pr.apply(this,arguments);try{if(row&&row.detail&&row.detail.cmb==='casoreq')aplica(row)}catch(e){console.warn('[caso] linha',e)}return out};
  }
  async function relerSuspeitas(){
    const cm=camp3();if(!gm()||!cm||!sb())return;
    try{
      const r=await sb().from('campaign_rolls').select('*').eq('campaign_id',cm.id).eq('detail->>cmb','casoreq').order('created_at',{ascending:true}).limit(100);
      (r.data||[]).forEach(aplica);
    }catch(e){}
  }

  /* ====================== facções e pessoas (registro do Mestre) ====================== */
  const FAC=['Hostil','Desconfiada','Neutra','Amistosa','Aliada'];
  const VIVO=['Vivo','Aliado','Suspeito','Desaparecido','Morto'];
  let REG={fac:[],npc:[]},regCamp='';
  const lsKey=()=>'tulpa_registro_'+((camp3()||{}).id||'')+'_'+uid3();
  function lerLocal(){try{return JSON.parse(localStorage.getItem(lsKey())||'null')}catch(e){return null}}
  const limpoReg=v=>({fac:(Array.isArray(v&&v.fac)?v.fac:[]).slice(0,40),npc:(Array.isArray(v&&v.npc)?v.npc:[]).slice(0,80)});
  async function carregaReg(){
    const cm=camp3();if(!gm()||!cm||regCamp===cm.id)return;
    regCamp=cm.id;REG=limpoReg(lerLocal());
    try{
      await stDetect6();
      if(M6.backend==='store'){const v=await stGet6('registro');if(v&&(v.at||0)>=((lerLocal()||{}).at||0))REG=limpoReg(v)}
    }catch(e){}
    pinta();
  }
  function salvaReg(){
    if(!gm())return;
    const v={...REG,at:Date.now()};
    try{localStorage.setItem(lsKey(),JSON.stringify(v))}catch(e){}
    if(M6.backend==='store')stPut6('registro','registro',v,[uid3()]).catch(e=>{console.warn('[registro]',e);toast('Registro salvo só neste aparelho por enquanto.')});
    setState6({registro:{fac:REG.fac.filter(f=>f.vis).map(f=>({id:f.id,n:f.n,v:f.v})),npc:REG.npc.filter(p=>p.vis).map(p=>({id:p.id,n:p.n,st:p.st,nota:p.nota}))}});
    pinta();
  }
  const publico=()=>(M6.state&&M6.state.registro)||{fac:[],npc:[]};
  function faccao(n,v=2,vis=false){n=corta(n,60);if(!gm()||!n)return null;const f={id:nid('f'),n,v:Math.max(0,Math.min(4,v|0)),vis:!!vis};REG.fac.push(f);salvaReg();return f.id}
  function pessoa(n,st='Vivo',nota='',vis=false){n=corta(n,60);if(!gm()||!n)return null;const p={id:nid('n'),n,st:VIVO.includes(st)?st:'Vivo',nota:corta(nota,160),vis:!!vis};REG.npc.push(p);salvaReg();return p.id}

  /* ====================== sinergia ====================== */
  const CICLO=['Fé','Natureza','Inexistência','Ilusão','Verdade'];
  const SUB=['Sol','Desrealização','Pofenia','Confabulação','Metáfora'];
  function afinidade(a,b){
    const i=CICLO.indexOf(a),j=CICLO.indexOf(b);
    if(i<0||j<0)return{tipo:'sem',txt:'Sem Elemento Base conhecido: ajuda comum.'};
    if(i===j)return{tipo:'ressonancia',txt:'Ressonância de '+a+': os dois puxam a mesma força.'};
    if((i+1)%5===j)return{tipo:'sub',sub:SUB[i],txt:a+' + '+b+' formam '+SUB[i]+'.'};
    if((j+1)%5===i)return{tipo:'sub',sub:SUB[j],txt:a+' + '+b+' formam '+SUB[j]+'.'};
    return{tipo:'sem',txt:a+' e '+b+' não se tocam no Ciclo: ajuda comum.'};
  }
  const elemDe=ch=>{try{return(M6.state.elems||{})[ch.id]||dOf6(ch).baseElement||''}catch(e){return''}};
  const jogadores=()=>{try{return T3.mesaSeats().players.map(s=>s.ch).filter(Boolean)}catch(e){return[]}};
  function publicaElementos(){
    if(!gm())return;
    const m={};jogadores().forEach(c=>{const e=c.data&&c.data.baseElement;if(e)m[c.id]=e});
    if(JSON.stringify(m)!==JSON.stringify(M6.state.elems||{}))setState6({elems:m});
  }
  function ajudar(alvoId){
    const alvo=charById(alvoId);if(!alvo)return;
    const meus=jogadores().filter(c=>c.id!==alvoId&&(gm()||c.ownerId===uid3()));
    if(!meus.length){toast('Você precisa de outro personagem na mesa para ajudar.');return}
    openModal('SINERGIA','Ajudar '+nm(alvo),
      '<div class="field"><label for="syQuem">Quem ajuda</label><select id="syQuem">'+meus.map(c=>'<option value="'+h(c.id)+'">'+h(nm(c))+'</option>').join('')+'</select></div>'+
      '<div class="field"><label for="syComo">Como ajuda (opcional)</label><input id="syComo" maxlength="120" placeholder="Seguro a lanterna e narro o que vejo"></div><div id="syAf" class="sy-af" aria-live="polite"></div>'+
      '<p class="sub">A ajuda fica registrada no chat e no registro da cena. Qualquer bônus é decisão do Mestre: nada é somado sozinho.</p>',
      'Registrar ajuda',()=>{
        const quem=charById(el('syQuem').value);if(!quem)return;
        const a=afinidade(elemDe(quem),elemDe(alvo)),como=corta(el('syComo').value,120);
        registraAjuda(quem,alvo,a,como);closeModal();
      });
    const mostra=()=>{
      const a=afinidade(elemDe(charById(el('syQuem').value)),elemDe(alvo)),box=el('syAf');
      box.className='sy-af sy-'+a.tipo;
      box.innerHTML='<b>'+h(a.tipo==='sub'?'✦ Afinidade: '+a.sub:a.tipo==='ressonancia'?'✦ Ressonância':'Ajuda comum')+'</b><span>'+h(a.txt)+'</span><span>Sugestão ao Mestre: '+h(a.tipo==='sem'?'vantagem narrativa na descrição.':'+1d20 narrativo ou um efeito de cena que combine os elementos.')+'</span>';
    };
    el('syQuem').onchange=mostra;mostra();
  }
  function registraAjuda(quem,alvo,a,como){
    const txt='🤝 '+nm(quem)+' ajuda '+nm(alvo)+(a.tipo==='sub'?' · afinidade '+a.sub:a.tipo==='ressonancia'?' · ressonância':'')+(como?': '+como:'');
    try{if(M6.live)T3.chat.send(txt)}catch(e){}
    const cm=camp3();
    if(cm&&sb())sb().from('campaign_rolls').insert({campaign_id:cm.id,character_id:quem.id,character_name:nm(quem),roller_id:uid3(),roller_label:myLabel(),skill:'Sinergia',attribute:null,dice:[],bonus:0,total:0,detail:{cmb:'log',text:txt}}).then(()=>{}).catch(()=>{});
    toast(txt);
    return txt;
  }

  /* ====================== janela ====================== */
  let aba='caso',sig='';
  function corpo(){
    const c=caso(),m=gm();
    const tabs='<div class="ck-tabs pr-tabs" role="tablist">'+[['caso','🗂 Caso'],['fac','⚖ Facções'],['npc','👥 Pessoas']].map(([k,t])=>'<button type="button" role="tab" data-pr="aba|'+k+'" aria-selected="'+(aba===k)+'">'+t+'</button>').join('')+'</div>';
    if(aba==='caso'){
      if(!c)return tabs+(m?'<p class="sub">Nenhum caso aberto.</p><button type="button" class="btn primary" data-pr="novo">Abrir um caso</button>':'<p class="sub">O Mestre ainda não abriu um caso.</p>');
      const minha=c.notas[uid3()]||{},outras=Object.entries(c.notas);
      return tabs+'<div class="pr-cab">'+(m?'<div class="field"><label for="prT">Nome do caso</label><input id="prT" maxlength="80" value="'+h(c.t)+'"></div><div class="field"><label for="prS">Situação</label><select id="prS">'+Object.entries(STATUS).map(([k,v])=>'<option value="'+k+'"'+(c.status===k?' selected':'')+'>'+v+'</option>').join('')+'</select></div>':'<h4>'+h(c.t)+'</h4><span class="pill pr-st pr-'+c.status+'">'+STATUS[c.status]+'</span>')+'</div>'+
        '<h4 class="pr-h">Evidências <span>'+marcadas(c)+' de '+c.ev.length+'</span></h4><ul class="pr-ev">'+c.ev.map(e=>'<li class="'+(e.on?'on':'')+'">'+(m?'<button type="button" data-pr="ev|'+h(e.i)+'" aria-pressed="'+e.on+'"><span aria-hidden="true">'+(e.on?'✔':'○')+'</span> '+h(e.n)+'</button><button type="button" class="pr-del" data-pr="evx|'+h(e.i)+'" aria-label="Remover '+h(e.n)+'">✕</button>':'<span aria-hidden="true">'+(e.on?'✔':'○')+'</span> '+h(e.n)+'<span class="pr-sr">'+(e.on?' (marcada)':' (não marcada)')+'</span>')+'</li>').join('')+'</ul>'+
        (m?'<div class="pr-add"><input id="prEv" maxlength="50" aria-label="Nova evidência" placeholder="Nova evidência"><button type="button" class="btn small" data-pr="evadd">Adicionar</button></div><div class="field"><label for="prH">Hipótese oficial (os jogadores veem)</label><input id="prH" maxlength="160" value="'+h(c.hip)+'"></div>':c.hip?'<p><b>Hipótese:</b> '+h(c.hip)+'</p>':'')+
        '<h4 class="pr-h">Suspeitas do grupo</h4><ul class="pr-notas">'+(outras.map(([,n])=>'<li><b>'+h(n.n)+'</b>'+(n.tipo?' <span class="pill">'+h(n.tipo)+'</span>':'')+(n.texto?'<span>'+h(n.texto)+'</span>':'')+'</li>').join('')||'<li class="sub">Ninguém arriscou um palpite ainda.</li>')+'</ul>'+
        (c.status==='encerrado'?'<p class="sub">Caso encerrado.</p>':'<div class="pr-susp"><div class="field"><label for="prTipo">Classificação</label><select id="prTipo"><option value="">Ainda não sei</option>'+c.tipos.map(t=>'<option'+(minha.tipo===t?' selected':'')+'>'+h(t)+'</option>').join('')+'</select></div><div class="field"><label for="prTx">Sua suspeita</label><input id="prTx" maxlength="240" value="'+h(minha.texto||'')+'"></div><button type="button" class="btn small" data-pr="susp">Registrar suspeita</button></div>')+
        (m?'<div class="pr-fim"><button type="button" class="btn small danger" data-pr="apaga">Arquivar o caso</button></div>':'');
    }
    if(aba==='fac'){
      const l=m?REG.fac:publico().fac;
      return tabs+'<ul class="pr-fac">'+(l.map(f=>'<li><div class="pr-linha"><b>'+h(f.n)+'</b><span>'+FAC[f.v]+'</span></div><div class="pr-barra v'+f.v+'" role="meter" aria-valuemin="0" aria-valuemax="4" aria-valuenow="'+f.v+'" aria-valuetext="'+FAC[f.v]+'" aria-label="Relação com '+h(f.n)+'">'+FAC.map((_,i)=>'<i class="'+(i===f.v?'on':'')+'"></i>').join('')+'</div>'+
        (m?'<div class="pr-acoes"><button type="button" class="btn small" data-pr="fv|'+h(f.id)+'|-1">◂ Piorar</button><button type="button" class="btn small" data-pr="fv|'+h(f.id)+'|1">Melhorar ▸</button><button type="button" class="btn small" data-pr="fvis|'+h(f.id)+'" aria-pressed="'+!!f.vis+'">'+(f.vis?'👁 Visível':'🙈 Só você')+'</button><button type="button" class="btn small danger" data-pr="fx|'+h(f.id)+'" aria-label="Excluir '+h(f.n)+'">✕</button></div>':'')+'</li>').join('')||'<li class="sub">Nenhuma facção conhecida.</li>')+'</ul>'+
        (m?'<div class="pr-add"><input id="prF" maxlength="60" aria-label="Nome da facção" placeholder="Nova facção"><button type="button" class="btn small" data-pr="fadd">Adicionar</button></div>':'');
    }
    const l=m?REG.npc:publico().npc;
    return tabs+'<ul class="pr-npc">'+(l.map(p=>'<li><div class="pr-linha"><b>'+h(p.n)+'</b>'+(m?'<select data-prsel="'+h(p.id)+'" aria-label="Situação de '+h(p.n)+'">'+VIVO.map(v=>'<option'+(p.st===v?' selected':'')+'>'+v+'</option>').join('')+'</select>':'<span class="pill pr-vivo pr-v-'+VIVO.indexOf(p.st)+'">'+h(p.st)+'</span>')+'</div>'+(p.nota?'<span class="sub">'+h(p.nota)+'</span>':'')+
      (m?'<div class="pr-acoes"><button type="button" class="btn small" data-pr="nvis|'+h(p.id)+'" aria-pressed="'+!!p.vis+'">'+(p.vis?'👁 Visível':'🙈 Só você')+'</button><button type="button" class="btn small danger" data-pr="nx|'+h(p.id)+'" aria-label="Excluir '+h(p.n)+'">✕</button></div>':'')+'</li>').join('')||'<li class="sub">Ninguém registrado ainda.</li>')+'</ul>'+
      (m?'<div class="pr-add"><input id="prN" maxlength="60" aria-label="Nome da pessoa" placeholder="Nova pessoa"><input id="prNn" maxlength="160" aria-label="Nota que os jogadores podem ler" placeholder="Nota pública"><button type="button" class="btn small" data-pr="nadd">Adicionar</button></div>':'');
  }
  const assinatura=()=>JSON.stringify([aba,gm(),caso(),gm()?REG:publico()]);
  function render(){
    const r=el('prRoot');if(!r)return;
    const foco=r.contains(document.activeElement)?(document.activeElement.id||document.activeElement.dataset.pr):'';
    const valores={};r.querySelectorAll('input[id]').forEach(i=>{if(i.value!==i.defaultValue)valores[i.id]=i.value});
    sig=assinatura();r.innerHTML=corpo();
    Object.entries(valores).forEach(([k,v])=>{if(el(k))el(k).value=v});
    if(foco)(el(foco)||r.querySelector('[data-pr="'+foco+'"]'))?.focus();
  }
  function abre(qual){
    if(qual)aba=qual;
    openModal('PRONTUÁRIO DE CAMPO','Dossiê da investigação','<div id="prRoot"></div>','Fechar',()=>closeModal());
    const r=el('prRoot');
    r.addEventListener('click',clique);r.addEventListener('change',troca);
    r.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.target.tagName!=='INPUT')return;e.preventDefault();const b={prEv:'evadd',prF:'fadd',prN:'nadd',prNn:'nadd',prTx:'susp'}[e.target.id];if(b)r.querySelector('[data-pr="'+b+'"]')?.click()});
    render();
    carregaReg().then(render);
    relerSuspeitas().then(render);
  }
  function troca(e){
    const t=e.target;
    if(t.id==='prT')muda(c=>{c.t=corta(t.value,80)||'Caso sem nome'});
    else if(t.id==='prS')muda(c=>{c.status=STATUS[t.value]?t.value:'aberto'});
    else if(t.id==='prH')muda(c=>{c.hip=corta(t.value,160)});
    else if(t.dataset.prsel){const p=REG.npc.find(x=>x.id===t.dataset.prsel);if(p){p.st=t.value;salvaReg()}}
    else return;
    sig=assinatura();
  }
  async function clique(ev){
    const b=ev.target.closest('[data-pr]');if(!b)return;
    const [a,id,v]=b.dataset.pr.split('|');
    const fac=()=>REG.fac.find(x=>x.id===id),npc=()=>REG.npc.find(x=>x.id===id);
    if(a==='aba')aba=id;
    else if(a==='novo')grava(novoCaso());
    else if(a==='ev')muda(c=>{const e=c.ev.find(x=>x.i===id);if(e)e.on=!e.on});
    else if(a==='evx')muda(c=>{c.ev=c.ev.filter(x=>x.i!==id)});
    else if(a==='evadd'){const n=corta(el('prEv').value,50);if(n){muda(c=>{if(c.ev.length<20)c.ev.push({i:nid('e'),n,on:false})});el('prEv').value=''}}
    else if(a==='susp'){suspeitar(el('prTipo').value,el('prTx').value)}
    else if(a==='apaga'){if(await T3.dlg.confirm('Arquivar este caso? Evidências e suspeitas saem da mesa.',{ok:'Arquivar',perigo:true}))grava(null);if(!el('prRoot'))abre('caso')}
    else if(a==='fadd'){const n=el('prF').value;el('prF').value='';faccao(n)}
    else if(a==='fv'){const f=fac();if(f){f.v=Math.max(0,Math.min(4,f.v+Number(v)));salvaReg()}}
    else if(a==='fvis'){const f=fac();if(f){f.vis=!f.vis;salvaReg()}}
    else if(a==='fx'){REG.fac=REG.fac.filter(x=>x.id!==id);salvaReg()}
    else if(a==='nadd'){const n=el('prN').value,nota=el('prNn').value;el('prN').value='';el('prNn').value='';pessoa(n,'Vivo',nota)}
    else if(a==='nvis'){const p=npc();if(p){p.vis=!p.vis;salvaReg()}}
    else if(a==='nx'){REG.npc=REG.npc.filter(x=>x.id!==id);salvaReg()}
    render();
  }

  /* ====================== selo no mapa ====================== */
  let antes=null,casoAntes='';
  function selo(){
    const bar=el('partyBar'),c=caso();
    let b=el('prHud');
    if(!c){b&&b.remove();antes=null;return}
    const n=marcadas(c);
    if(bar){
      if(!b){b=document.createElement('button');b.type='button';b.id='prHud';b.className='pr-hud';b.onclick=()=>abre('caso')}
      const faixa=bar.querySelector('.pb-tools');if(b.parentNode!==faixa)faixa.prepend(b);
      const t='🗂 '+n+'/'+c.ev.length,rot='Prontuário: '+c.t+', '+n+' de '+c.ev.length+' evidências, '+STATUS[c.status];
      if(b.textContent!==t)b.textContent=t;
      if(b.getAttribute('aria-label')!==rot){b.setAttribute('aria-label',rot);b.title=rot}
      if(antes!=null&&casoAntes===c.t&&n>antes){b.classList.remove('novo');void b.offsetWidth;b.classList.add('novo')}
    }
    if(antes!=null&&casoAntes===c.t&&n>antes){
      const e=c.ev.filter(x=>x.on).pop();
      toast('🔎 Nova evidência no prontuário'+(e?': '+e.n:'')+'.');try{fx5('sfx_sino')}catch(x){}
    }
    antes=n;casoAntes=c.t;
  }
  function pinta(){
    try{selo();if(el('prRoot')&&el('modalWrap').classList.contains('open')&&sig!==assinatura())render()}catch(e){console.warn('[prontuário]',e)}
  }

  function botao(){
    const row=document.querySelector('#mapTools>.mt-row:not(.mt-view)');if(!row||row.querySelector('.pr-open'))return;
    const b=document.createElement('button');b.type='button';b.className='mt-btn pr-open';b.textContent='🗂';
    b.setAttribute('aria-label','Prontuário de campo: caso, facções e pessoas');b.title='Prontuário de campo';
    b.onclick=()=>abre();
    row.appendChild(b);
  }
  if(typeof mapTools7==='function'){const _mt=mapTools7;mapTools7=function(){const out=_mt.apply(this,arguments);try{botao()}catch(e){}return out}}
  if(typeof layoutMesa6==='function'){const _l=layoutMesa6;layoutMesa6=function(){const out=_l.apply(this,arguments);pinta();return out};T3.mesaLayout=layoutMesa6}
  onState6(pinta);
  M6.hooks.leave.push(()=>{REG={fac:[],npc:[]};regCamp='';antes=null});
  setInterval(()=>{if(document.hidden||!M6.state)return;try{if(gm()){carregaReg();publicaElementos()}pinta()}catch(e){}},2000);

  if(T3.party)T3.party.add({id:'ajudar',label:'🌟 Ajudar aliado',show:ch=>jogadores().some(c=>c.id!==ch.id&&(gm()||c.ownerId===uid3())),run:ch=>ajudar(ch.id)});
  if(T3.trabalho&&T3.trabalho.add)T3.trabalho.add('investigacao',{label:'🗂 Prontuário',run:()=>abre('caso')});

  T3.prontuario={open:abre,caso,muda,suspeitar,faccao,pessoa,afinidade,ajudar,registraAjuda};
})();
