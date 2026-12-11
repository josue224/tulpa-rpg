/* ==========================================================================
   TULPA RPG · Fase 4 · Cockpit do Mestre
   Teste em grupo, Barra de Chefe, Cronômetro de tensão e Enquete rápida.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.cockpit.

   - Tudo mora em M6.state.cockpit (só o Mestre grava; sem SQL).
   - O jogador responde por uma linha cmb:'cockresp' em campaign_rolls e o
     aparelho do Mestre confere o autor e grava no estado.
   - A barra de chefe com "números ocultos" publica só a porcentagem.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__cockpit)return;
  window.__cockpit=true;

  const gm=()=>{try{return isGM6()}catch(e){return false}};
  const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const el=id=>document.getElementById(id);
  const est=()=>(M6.state&&M6.state.cockpit)||{};
  const grava=patch=>{if(!gm())return;const c={...est(),...patch};Object.keys(c).forEach(k=>{if(c[k]==null)delete c[k]});setState6({cockpit:c});paint()};
  const novoId=p=>p+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
  const num=(v,a,b,d)=>{const n=Number(v);return Number.isFinite(n)?Math.min(b,Math.max(a,Math.round(n))):d};
  const jogadores=()=>{try{return T3.mesaSeats().players.map(s=>s.ch).filter(Boolean)}catch(e){return[]}};
  const meus=()=>jogadores().filter(c=>c.ownerId===uid3());
  const toca=s=>{try{fx5(s)}catch(e){}};

  /* ====================== teste em grupo ====================== */
  const ATR=()=>ATTR8;
  function pedir({kind,key,cd,ids,showCd}){
    if(!gm())return null;
    const alvo=(ids&&ids.length?ids:jogadores().map(c=>c.id)).filter(id=>charById(id)).slice(0,12);
    if(!alvo.length){toast('Nenhum personagem de jogador para testar.');return null}
    if(!key){toast('Escolha a perícia ou o atributo.');return null}
    const roll={id:novoId('r'),kind:kind==='attr'?'attr':'skill',key:String(key).slice(0,60),cd:num(cd,1,60,12),ids:alvo,res:{},showCd:!!showCd,at:Date.now()};
    grava({roll});
    return roll.id;
  }
  /* aplica uma resposta já conferida; usada pela linha do jogador e pelo botão do Mestre */
  function registra(charId,r){
    const roll=est().roll;
    if(!gm()||!roll||roll.id!==r.id||!roll.ids.includes(charId)||roll.res[charId])return false;
    const res={...roll.res,[charId]:{total:num(r.total,-99,999,0),best:num(r.best,1,20,1)}};
    grava({roll:{...roll,res}});
    return true;
  }
  const veredito=(roll,x)=>{
    if(!x)return{cls:'espera',txt:'Aguardando'};
    if(x.best===20)return{cls:'crit',txt:'Crítico (20)'};
    const ok=x.total>=roll.cd;
    if(x.best===1&&!ok)return{cls:'falha',txt:'Falha crítica (1)'};
    return ok?{cls:'passou',txt:'Passou'}:{cls:'falha',txt:'Falhou'};
  };
  let rolando=false;
  async function rolar(charId){
    const roll=est().roll,ch=charById(charId);
    if(rolando||!roll||!ch||roll.res[charId]||(!gm()&&ch.ownerId!==uid3()))return;
    rolando=true;
    try{
      const r=roll.kind==='attr'?await rollAttr6(ch,roll.key):await rollSkillAs6(ch,roll.key);
      if(!r)return;
      const resp={id:roll.id,total:r.total,best:Math.max(...r.dice)};
      if(gm())registra(charId,resp);
      else{
        enviados[roll.id+':'+charId]=resp;
        await envia(charId,nm(ch),{k:'roll',...resp});
      }
    }catch(e){
      console.warn('[cockpit] rolagem',e);toast('Não consegui enviar a rolagem ao Mestre.');
    }finally{rolando=false;paint()}
  }
  const enviados={};
  async function envia(charId,nome,detail){
    const c=camp3();if(!c||!sb())throw new Error('Sem campanha conectada.');
    const r=await sb().from('campaign_rolls').insert({campaign_id:c.id,character_id:charId||null,character_name:nome||myLabel(),roller_id:uid3(),roller_label:myLabel(),skill:'Mesa',attribute:null,dice:[],bonus:0,total:0,detail:{cmb:'cockresp',...detail}});
    if(r&&r.error)throw r.error;
  }

  /* ====================== enquete ====================== */
  function enquete(q,opts){
    const o=(opts||[]).map(x=>String(x||'').trim().slice(0,60)).filter(Boolean).slice(0,4);
    q=String(q||'').trim().slice(0,120);
    if(!q||o.length<2){toast('A enquete pede uma pergunta e pelo menos duas opções.');return null}
    if(!gm()){envia(null,null,{k:'pollreq',q,opts:o}).then(()=>toast('Enquete enviada ao Mestre.')).catch(()=>toast('Não consegui propor a enquete.'));return null}
    const poll={id:novoId('p'),q,opts:o,votes:{},closed:false,by:myLabel(),at:Date.now()};
    grava({poll});
    return poll.id;
  }
  const meusVotos={};
  function votar(i){
    const p=est().poll;if(!p||p.closed||!(i>=0&&i<p.opts.length))return;
    meusVotos[p.id]=i;
    if(gm()){grava({poll:{...p,votes:{...p.votes,[uid3()]:i}}});return}
    envia(null,null,{k:'vote',id:p.id,opt:i}).catch(()=>{delete meusVotos[p.id];toast('Não consegui registrar o voto.');paint()});
    paint();
  }
  const contagem=p=>p.opts.map((_,i)=>Object.values(p.votes||{}).filter(v=>v===i).length);

  /* ====================== respostas dos jogadores (aparelho do Mestre) ====================== */
  const vistas=new Set();
  function aplica(row){
    const d=row&&row.detail;
    if(!d||d.cmb!=='cockresp'||!gm()||!row.id||vistas.has(row.id))return;
    vistas.add(row.id);
    const c=camp3();if(!c||row.campaign_id!==c.id)return;
    if(d.k==='roll'){
      const ch=charById(String(row.character_id||''));
      if(ch&&(ch.ownerId===row.roller_id||row.roller_id===c.createdBy))registra(ch.id,d);
    }else if(d.k==='vote'){
      const p=est().poll,i=Number(d.opt);
      if(p&&p.id===d.id&&!p.closed&&Number.isInteger(i)&&i>=0&&i<p.opts.length&&row.roller_id)
        grava({poll:{...p,votes:{...p.votes,[row.roller_id]:i}}});
    }else if(d.k==='pollreq'){
      if(row.created_at&&Date.now()-Date.parse(row.created_at)>10*60e3)return;
      const p=est().poll;
      if(p&&!p.closed){toast((row.roller_label||'Um jogador')+' propôs uma enquete, mas já há uma aberta.');return}
      const o=(Array.isArray(d.opts)?d.opts:[]).map(x=>String(x||'').slice(0,60)).filter(Boolean).slice(0,4);
      if(!d.q||o.length<2)return;
      grava({poll:{id:novoId('p'),q:String(d.q).slice(0,120),opts:o,votes:{},closed:false,by:String(row.roller_label||'Jogador').slice(0,40),at:Date.now()}});
    }
  }
  if(typeof processRow==='function'){
    const _pr=processRow;
    processRow=function(row){const out=_pr.apply(this,arguments);try{if(row&&row.detail&&row.detail.cmb==='cockresp')aplica(row)}catch(e){console.warn('[cockpit] linha',e)}return out};
  }

  /* ====================== cronômetro ====================== */
  const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  const resta=t=>!t?0:t.left!=null?t.left:Math.max(0,Math.ceil((t.end-Date.now())/1000));
  function timer(seg,{label='',tick=false}={}){
    if(!gm())return;
    seg=num(seg,5,3600,90);
    grava({timer:{end:Date.now()+seg*1000,dur:seg,left:null,label:String(label).slice(0,50),tick:!!tick}});
  }
  function pausa(){const t=est().timer;if(!gm()||!t)return;grava({timer:t.left!=null?{...t,end:Date.now()+t.left*1000,left:null}:{...t,left:resta(t)}})}
  function maisTempo(s){const t=est().timer;if(!gm()||!t)return;grava({timer:t.left!=null?{...t,left:Math.min(3600,t.left+s)}:{...t,end:Math.max(Date.now(),t.end)+s*1000}})}
  let ultimoSeg=-1,fimEm=0;
  function bip(f,d){
    try{
      if(window.tulpaAbaMuda&&window.tulpaAbaMuda())return;
      if(prefs.sound===false||/mut|off/i.test(String(prefs.sound||'')))return;
      const a=actx();if(!a||!A5.out)return;
      const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
      o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.09,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
      o.connect(g);g.connect(A5.out);o.start(t);o.stop(t+d+.02);
    }catch(e){}
  }
  function relogio(){
    const t=est().timer,box=el('ckTimer');
    if(!t||!box)return;
    const s=resta(t),v=fmt(s),b=box.querySelector('.ck-clock');
    if(b&&b.textContent!==v)b.textContent=v;
    const vermelho=s<=15;
    if(box.classList.contains('urgente')!==vermelho)box.classList.toggle('urgente',vermelho);
    if(s!==ultimoSeg){
      if(t.left==null&&t.tick&&s>0&&s<=15&&ultimoSeg>=0)bip(s<=5?880:620,.09);
      if(s===0&&ultimoSeg>0){bip(300,.5);fala('Tempo esgotado.')}
      else if((s===60||s===30||s===10)&&ultimoSeg>s)fala('Faltam '+s+' segundos.');
      ultimoSeg=s;
    }
  }
  function fala(m){const a=el('ckLive');if(a)a.textContent=m}

  /* ====================== barra de chefe ====================== */
  const ESTAGIOS=[[66,'Intacto'],[33,'Ferido'],[0,'Descontrolado'],[-1,'Colapso']];
  const estagio=p=>ESTAGIOS.find(e=>p>e[0])[1];
  const faseAuto=(p,n)=>n<2?1:Math.min(n,Math.max(1,n-Math.ceil(p*n/100)+1));
  function candidatos(){
    const out=[];
    for(const t of (M6.state.tokens||[])){
      const ch=charById(t.charId);
      if(ch&&gmChar6(ch))out.push({id:ch.id,nome:nm(ch)});
    }
    return out;
  }
  function vitalDe(id){
    const ch=charById(id);if(!ch)return null;
    const d=dOf6(ch),mx=dmax(d).vt||0;
    return mx>0?{hp:Math.max(0,Number(d.vital)||0),max:mx}:null;
  }
  function chefe(o){
    if(!gm())return;
    const nome=String(o.name||(o.charId&&charById(o.charId)?nm(charById(o.charId)):'')||'').trim().slice(0,60);
    if(!nome){toast('Dê um nome ao chefe.');return}
    const v=o.charId?vitalDe(o.charId):null,max=v?v.max:num(o.max,1,9999,100),hp=v?v.hp:max;
    const boss={id:novoId('b'),charId:o.charId||'',name:nome,sub:String(o.sub||'').slice(0,100),phases:num(o.phases,1,3,1),fase:0,hide:!!o.hide,lair:String(o.lair||'').slice(0,200)};
    grava({boss:{...boss,...publico(boss,hp,max)}});
  }
  /* o que vai para o estado: com números ocultos, só a porcentagem */
  function publico(b,hp,max){
    const pct=Math.max(0,Math.min(100,Math.ceil(hp*100/max)));
    return b.hide&&b.charId?{pct,hp:null,max:null}:{pct,hp:Math.round(hp),max:Math.round(max)};
  }
  function golpe(delta){
    const b=est().boss;if(!gm()||!b)return;
    if(b.charId){const ch=charById(b.charId);if(ch){adjustResource(ch.id,'vital',delta);setTimeout(sincroniza,60)}return}
    const hp=Math.max(0,Math.min(b.max,b.hp+delta));
    grava({boss:{...b,...publico(b,hp,b.max)}});
  }
  function sincroniza(){
    const b=est().boss;if(!gm()||!b||!b.charId)return;
    const v=vitalDe(b.charId);if(!v)return;
    const p=publico(b,v.hp,v.max);
    if(p.pct!==b.pct||p.hp!==b.hp||p.max!==b.max)grava({boss:{...b,...p}});
  }
  /* ação de covil: lembra o Mestre quando a rodada vira */
  let rodada=0;
  function covil(){
    const b=est().boss,cm=camp3()?.combat,r=cm&&cm.active?Number(cm.round)||0:0;
    if(gm()&&b&&b.lair&&r>1&&rodada&&r>rodada){toast('🏚 Ação de Covil ('+b.name+'): '+b.lair);toca('sfx_sino')}
    rodada=r;
  }

  /* ====================== tela ====================== */
  function caixa(){
    const st=el('mapStage');if(!st)return null;
    let c=el('ckHud');
    if(!c){
      c=document.createElement('div');c.id='ckHud';
      c.innerHTML='<div id="ckBoss" hidden></div><div id="ckTimer" hidden></div><div class="ck-cards"><div id="ckRoll" hidden></div><div id="ckPoll" hidden></div></div><div id="ckLive" class="ck-sr" aria-live="polite"></div>';
      c.addEventListener('click',clique);
      ['pointerdown','wheel','dblclick'].forEach(t=>c.addEventListener(t,e=>{if(e.target!==c)e.stopPropagation()}));
    }
    if(!st.contains(c))pilhaDeCena(st).appendChild(c);
    return c;
  }
  function poe(id,html,sig){
    const n=el(id);if(!n)return;
    if(!html){if(!n.hidden){n.hidden=true;n.innerHTML='';n.dataset.sig=''}return}
    if(n.hidden)n.hidden=false;
    if(n.dataset.sig!==sig){
      const foco=n.contains(document.activeElement)?document.activeElement.dataset.ck:null;
      n.dataset.sig=sig;n.innerHTML=html;
      if(foco)n.querySelector('[data-ck="'+foco+'"]')?.focus();
    }
  }
  const x=(ck,rot)=>'<button type="button" class="ck-x" data-ck="'+ck+'" aria-label="'+rot+'" title="'+rot+'">✕</button>';
  let pctAntes=null,faseAntes=null;
  function pintaChefe(){
    const b=est().boss;
    if(!b){poe('ckBoss','');pctAntes=faseAntes=null;return}
    const fase=b.fase||faseAuto(b.pct,b.phases);
    const sig=JSON.stringify([b.id,b.name,b.sub,b.phases,b.hide,gm()]);
    const n=el('ckBoss');
    poe('ckBoss','<div class="ck-boss-top"><b class="ck-boss-nome">'+h(b.name)+'</b><span class="ck-boss-estado"></span>'+(gm()?x('boss-x','Encerrar a barra de chefe'):'')+'</div>'+
      (b.sub?'<div class="ck-boss-sub">'+h(b.sub)+'</div>':'')+
      '<div class="ck-bar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="Vida do chefe"><i class="ck-dano"></i><i class="ck-vida"></i>'+Array.from({length:b.phases-1},(_,i)=>'<s style="left:'+((i+1)*100/b.phases)+'%"></s>').join('')+'</div>'+
      '<div class="ck-boss-pe"><span class="ck-fases"></span><span class="ck-hp"></span>'+(gm()?'<span class="ck-gm">'+[['-10','−10'],['-5','−5'],['-1','−1'],['5','+5']].map(([v,t])=>'<button type="button" data-ck="golpe|'+v+'">'+t+'</button>').join('')+(b.phases>1?'<button type="button" data-ck="fase">Fase ▸</button>':'')+'</span>':'')+'</div>',sig);
    if(!n)return;
    const vida=n.querySelector('.ck-vida'),dano=n.querySelector('.ck-dano'),w=b.pct+'%';
    if(vida&&vida.style.width!==w){vida.style.width=w;dano.style.width=w}
    const est2=n.querySelector('.ck-boss-estado'),et=estagio(b.pct);
    if(est2&&est2.textContent!==et)est2.textContent=et;
    const m=n.querySelector('.ck-bar');
    if(m&&m.getAttribute('aria-valuenow')!==String(b.pct)){m.setAttribute('aria-valuenow',String(b.pct));m.setAttribute('aria-valuetext',et)}
    const hp=n.querySelector('.ck-hp'),ht=b.hide?(gm()&&b.charId?(v=>v?v.hp+' / '+v.max+' (só você)':'')(vitalDe(b.charId)):''):b.hp+' / '+b.max;
    if(hp&&hp.textContent!==ht)hp.textContent=ht;
    const fz=n.querySelector('.ck-fases'),ft=b.phases>1?'Fase '+fase+' de '+b.phases:'';
    if(fz&&fz.textContent!==ft)fz.textContent=ft;
    if(pctAntes!=null&&b.pct<pctAntes){n.classList.remove('hit');void n.offsetWidth;n.classList.add('hit')}
    if(faseAntes!=null&&fase>faseAntes){n.classList.remove('virou');void n.offsetWidth;n.classList.add('virou');fala(b.name+': fase '+fase+'.');toca('sfx_trovao')}
    pctAntes=b.pct;faseAntes=fase;
  }
  function pintaTimer(){
    const t=est().timer;
    if(!t){poe('ckTimer','');ultimoSeg=-1;return}
    const parado=t.left!=null;
    poe('ckTimer','<span class="ck-clock" role="timer">'+fmt(resta(t))+'</span>'+(t.label?'<span class="ck-rot">'+h(t.label)+'</span>':'')+
      (parado?'<span class="ck-rot">pausado</span>':'')+
      (gm()?'<span class="ck-gm"><button type="button" data-ck="pausa" aria-label="'+(parado?'Retomar':'Pausar')+' o cronômetro">'+(parado?'▶':'⏸')+'</button><button type="button" data-ck="mais">+30 s</button>'+x('timer-x','Encerrar o cronômetro')+'</span>':''),
      JSON.stringify([t.label,parado,gm()]));
    relogio();
  }
  function pintaRoll(){
    const r=est().roll;
    if(!r){poe('ckRoll','');return}
    const titulo=(r.kind==='attr'?'Teste de ':'')+r.key;
    const linhas=r.ids.map(id=>{
      const ch=charById(id);if(!ch)return'';
      const meu=ch.ownerId===uid3(),feito=r.res[id]||enviados[r.id+':'+id];
      if(!gm()&&!meu)return'';
      const v=veredito(r,feito),mostra=gm()||r.showCd;
      return'<li class="ck-'+(mostra?v.cls:feito?'feito':'espera')+'"><span>'+h(nm(ch))+'</span>'+
        (feito?'<b>'+feito.total+'</b><em>'+(mostra?v.txt:'Enviado')+'</em>':'<button type="button" data-ck="rolar|'+h(id)+'">🎲 '+(gm()?'Rolar por':'Rolar')+'</button>')+'</li>';
    }).join('');
    if(!linhas){poe('ckRoll','');return}
    const n=Object.keys(r.res).length;
    poe('ckRoll','<div class="ck-card-top"><b>'+h(titulo)+'</b>'+(gm()||r.showCd?'<span>DT '+r.cd+'</span>':'')+(gm()?x('roll-x','Encerrar o teste'):x('roll-hide','Dispensar este aviso'))+'</div><ul>'+linhas+'</ul>'+(gm()?'<small>'+n+' de '+r.ids.length+' responderam</small>':''),
      JSON.stringify([r.id,r.res,r.showCd,gm(),Object.keys(enviados).filter(k=>k.startsWith(r.id))]));
    if(!gm()&&dispensado===r.id){const nr=el('ckRoll');if(nr&&!nr.hidden)nr.hidden=true}
  }
  let dispensado='';
  function pintaPoll(){
    const p=est().poll;
    if(!p){poe('ckPoll','');return}
    const meu=(p.votes||{})[uid3()]??meusVotos[p.id],c=contagem(p),total=c.reduce((a,b)=>a+b,0);
    poe('ckPoll','<div class="ck-card-top"><b>📊 '+h(p.q)+'</b>'+(gm()?x('poll-x','Remover a enquete'):'')+'</div><div class="ck-opts">'+
      p.opts.map((o,i)=>'<button type="button" data-ck="voto|'+i+'" aria-pressed="'+(meu===i)+'"'+(p.closed?' disabled':'')+'><i style="width:'+(total?c[i]*100/total:0)+'%"></i><span>'+(meu===i?'✔ ':'')+h(o)+'</span><b>'+c[i]+'</b></button>').join('')+
      '</div><small>'+total+(total===1?' voto':' votos')+(p.closed?' · encerrada':'')+'</small>'+(gm()&&!p.closed?' <button type="button" class="ck-mini" data-ck="poll-fim">Encerrar votação</button>':''),
      JSON.stringify([p.id,p.votes,p.closed,meu,gm()]));
  }
  let vistoRoll='',vistaPoll='';
  function paint(){
    const e=est(),algo=e.boss||e.timer||e.roll||e.poll,c=el('ckHud');
    if(!algo&&!c)return;
    if(!caixa())return;
    pintaChefe();pintaTimer();pintaRoll();pintaPoll();
    if(!gm()){
      if(e.roll&&vistoRoll!==e.roll.id&&meus().some(m=>e.roll.ids.includes(m.id)&&!e.roll.res[m.id])){vistoRoll=e.roll.id;toast('🎲 O Mestre pediu um teste de '+e.roll.key+'. Role na Mesa.');toca('sfx_sino')}
      if(e.poll&&vistaPoll!==e.poll.id){vistaPoll=e.poll.id;if(!e.poll.closed)toast('📊 Nova enquete na Mesa.')}
    }
  }
  function clique(ev){
    const b=ev.target.closest('[data-ck]');if(!b)return;
    ev.stopPropagation();
    const [a,v]=b.dataset.ck.split('|'),e=est();
    if(a==='rolar')rolar(v);
    else if(a==='roll-hide'){dispensado=e.roll?.id||'';paint();const n=el('ckRoll');if(n)n.hidden=true}
    else if(a==='voto')votar(Number(v));
    else if(a==='roll-x')grava({roll:null});
    else if(a==='poll-x')grava({poll:null});
    else if(a==='poll-fim'){if(e.poll)grava({poll:{...e.poll,closed:true}})}
    else if(a==='boss-x')grava({boss:null});
    else if(a==='golpe')golpe(Number(v));
    else if(a==='fase'){const bs=e.boss;if(bs){const at=bs.fase||faseAuto(bs.pct,bs.phases);grava({boss:{...bs,fase:at>=bs.phases?1:at+1}})}}
    else if(a==='pausa')pausa();
    else if(a==='mais')maisTempo(30);
    else if(a==='timer-x')grava({timer:null});
  }

  /* ====================== janela do Mestre ====================== */
  function janela(aba='roll'){
    if(!gm())return;
    const pl=jogadores(),cands=candidatos();
    openModal('COCKPIT DO MESTRE','Mesa ao vivo',
      '<div class="ck-tabs" role="tablist">'+[['roll','🎲 Teste'],['boss','👹 Chefe'],['timer','⏱ Tempo'],['poll','📊 Enquete']].map(([k,t])=>'<button type="button" role="tab" data-ckt="'+k+'" aria-selected="'+(k===aba)+'">'+t+'</button>').join('')+'</div>'+
      '<section data-ckp="roll"><div class="field"><label for="ckKey">Perícia ou atributo</label><select id="ckKey"><optgroup label="Perícias">'+BASE_SKILLS.slice().sort((a,b)=>a.localeCompare(b,'pt-BR')).map(s=>'<option value="skill|'+h(s)+'">'+h(s)+'</option>').join('')+'</optgroup><optgroup label="Atributo puro">'+ATR().map(a=>'<option value="attr|'+h(a)+'">'+h(a)+'</option>').join('')+'</optgroup></select></div>'+
        '<div class="field"><label for="ckCd">Dificuldade (DT)</label><input id="ckCd" type="number" min="1" max="60" value="12" inputmode="numeric"></div>'+
        '<fieldset class="ck-quem"><legend>Quem testa</legend>'+(pl.map(c=>'<label><input type="checkbox" value="'+h(c.id)+'" checked> '+h(nm(c))+'</label>').join('')||'<p class="sub">Nenhum personagem de jogador na mesa.</p>')+'</fieldset>'+
        '<label class="t3-check"><input type="checkbox" id="ckShow"> Os jogadores veem a DT e se passaram</label></section>'+
      '<section data-ckp="boss"><div class="field"><label for="ckBossCh">Criatura no mapa</label><select id="ckBossCh"><option value="">Barra avulsa (ajuste manual)</option>'+cands.map(c=>'<option value="'+h(c.id)+'">'+h(c.nome)+'</option>').join('')+'</select></div>'+
        '<div class="field"><label for="ckBossNome">Nome na barra</label><input id="ckBossNome" maxlength="60" placeholder="O nome que os jogadores veem"></div>'+
        '<div class="field"><label for="ckBossSub">Subtítulo dramático</label><input id="ckBossSub" maxlength="100" placeholder="O que sobrou do zelador"></div>'+
        '<div class="field"><label for="ckBossF">Fases</label><select id="ckBossF"><option>1</option><option selected>2</option><option>3</option></select></div>'+
        '<div class="field"><label for="ckBossMax">Vida (só para a barra avulsa)</label><input id="ckBossMax" type="number" min="1" max="9999" value="100"></div>'+
        '<div class="field"><label for="ckBossLair">Ação de Covil (lembrete a cada rodada, opcional)</label><input id="ckBossLair" maxlength="200" placeholder="As luzes piscam e uma porta bate"></div>'+
        '<label class="t3-check"><input type="checkbox" id="ckBossHide" checked> Esconder os números (jogadores veem Intacto, Ferido, Descontrolado, Colapso)</label></section>'+
      '<section data-ckp="timer"><div class="field"><label for="ckSeg">Segundos</label><input id="ckSeg" type="number" min="5" max="3600" value="90" inputmode="numeric"></div><div class="ck-rapidos">'+[30,60,90,120,300].map(s=>'<button type="button" class="btn small" data-seg="'+s+'">'+fmt(s)+'</button>').join('')+'</div>'+
        '<div class="field"><label for="ckTRot">Rótulo (opcional)</label><input id="ckTRot" maxlength="50" placeholder="A porta vai ceder"></div><label class="t3-check"><input type="checkbox" id="ckTick"> Som discreto nos últimos 15 segundos</label></section>'+
      '<section data-ckp="poll"><div class="field"><label for="ckQ">Pergunta</label><input id="ckQ" maxlength="120" placeholder="Por onde vocês vão?"></div>'+[1,2,3,4].map(i=>'<div class="field"><label for="ckO'+i+'">Opção '+i+(i>2?' (opcional)':'')+'</label><input id="ckO'+i+'" maxlength="60"></div>').join('')+'</section>',
      'Lançar',()=>{
        const k=el('modalBody').querySelector('[role=tab][aria-selected="true"]').dataset.ckt;
        let ok=true;
        if(k==='roll'){const [kind,key]=el('ckKey').value.split('|'),ids=[...el('modalBody').querySelectorAll('.ck-quem input:checked')].map(i=>i.value);ok=ids.length?!!pedir({kind,key,cd:el('ckCd').value,ids,showCd:el('ckShow').checked}):(toast('Marque pelo menos um personagem.'),false)}
        else if(k==='boss'){chefe({charId:el('ckBossCh').value,name:el('ckBossNome').value,sub:el('ckBossSub').value,phases:el('ckBossF').value,max:el('ckBossMax').value,lair:el('ckBossLair').value,hide:el('ckBossHide').checked});ok=!!est().boss}
        else if(k==='timer')timer(el('ckSeg').value,{label:el('ckTRot').value,tick:el('ckTick').checked});
        else ok=!!enquete(el('ckQ').value,[1,2,3,4].map(i=>el('ckO'+i).value));
        if(ok)closeModal();
      });
    const body=el('modalBody'),mostra=k=>{
      body.querySelectorAll('[data-ckp]').forEach(s=>{s.hidden=s.dataset.ckp!==k});
      body.querySelectorAll('[data-ckt]').forEach(t=>t.setAttribute('aria-selected',String(t.dataset.ckt===k)));
    };
    body.querySelectorAll('[data-ckt]').forEach(t=>t.onclick=()=>mostra(t.dataset.ckt));
    body.querySelectorAll('[data-seg]').forEach(t=>t.onclick=()=>{el('ckSeg').value=t.dataset.seg});
    el('ckBossCh').onchange=()=>{const c=charById(el('ckBossCh').value),n=el('ckBossNome');if(c&&!n.value)n.value=nm(c).slice(0,60)};
    mostra(aba);
  }
  function proporEnquete(){
    openModal('ENQUETE RÁPIDA','Propor ao grupo','<div class="field"><label for="ckQ">Pergunta</label><input id="ckQ" maxlength="120"></div>'+[1,2,3,4].map(i=>'<div class="field"><label for="ckO'+i+'">Opção '+i+(i>2?' (opcional)':'')+'</label><input id="ckO'+i+'" maxlength="60"></div>').join(''),'Propor',()=>{
      const q=el('ckQ').value.trim(),o=[1,2,3,4].map(i=>el('ckO'+i).value.trim()).filter(Boolean);
      if(!q||o.length<2){toast('A enquete pede uma pergunta e pelo menos duas opções.');return}
      enquete(q,o);closeModal();
    });
  }

  /* ====================== botão na barra do mapa ====================== */
  function botao(){
    const row=document.querySelector('#mapTools>.mt-row:not(.mt-view)');if(!row||row.querySelector('.ck-open'))return;
    const b=document.createElement('button');b.type='button';b.className='mt-btn ck-open';b.textContent='🎲';
    const rot=gm()?'Mesa ao vivo: teste, chefe, tempo e enquete':'Propor uma enquete ao grupo';
    b.setAttribute('aria-label',rot);b.title=rot;
    b.onclick=()=>gm()?janela():proporEnquete();
    row.appendChild(b);
  }
  if(typeof mapTools7==='function'){const _mt=mapTools7;mapTools7=function(){const out=_mt.apply(this,arguments);try{botao()}catch(e){}return out}}
  if(typeof layoutMesa6==='function'){const _l=layoutMesa6;layoutMesa6=function(){const out=_l.apply(this,arguments);try{paint()}catch(e){console.warn('[cockpit]',e)}return out};T3.mesaLayout=layoutMesa6}
  onState6(()=>{try{paint()}catch(e){console.warn('[cockpit]',e)}});
  let n=0;
  setInterval(()=>{
    if(!M6.state)return;
    try{
      if(est().timer)relogio();
      if(++n%4)return;
      if(!document.hidden)paint();
      if(gm()){sincroniza();covil()}
    }catch(e){console.warn('[cockpit]',e)}
  },250);

  T3.cockpit={open:janela,pedir,rolar,registra,enquete,votar,timer,pausa,maisTempo,chefe,golpe,sincroniza,estado:est,paint,
    limpar:()=>grava({roll:null,boss:null,timer:null,poll:null})};
  if(T3.trabalho&&T3.trabalho.add){
    T3.trabalho.add('combate',{label:'🎲 Mesa ao vivo',run:()=>janela('boss'),gm:true});
    T3.trabalho.add('narrativa',{label:'🎲 Mesa ao vivo',run:()=>janela('roll'),gm:true});
  }
})();
