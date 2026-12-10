/* ===================================================================
   TULPA · Onda 7 — 🏘️ VISITAS, RECADOS, FOTOS E TROCAS DO PERSEUS
   Onde cada coisa é guardada:
   - Perfil do quarto (visual, móveis, figurinhas): resumo "pt" dentro de
     characters.public_data, que o dono já pode gravar e a campanha lê.
     O Mestre não tem ficha: o mesmo resumo dele vai em campaign_store (petgm).
   - Visitas, carinho, petisco, curtida, recado e proposta de troca:
       1) com o SQL tulpa-perseus-social.sql: tabela perseus_social (cada um
          grava o que é seu; a troca muda de estado só pela função do banco);
       2) sem o SQL: o jogador PEDE por uma linha cmb:'psocreq' em
          campaign_rolls e o aparelho do Mestre aplica em campaign_store
          (chave psocial). Vale quando o Mestre estiver com o site aberto.
       3) fora da nuvem: só neste aparelho.
   - Fotos dos quadros: campaign_blobs (pfoto:<dono>:<1-4>), nunca no estado.
   TROCA sem duplicar: quem propõe e quem aceita RESERVA a própria figurinha
   (x.esc) e o resultado é aplicado uma única vez (x.tr), na mesma gravação
   das quantidades. F5, duas abas e clique duplo não mudam o resultado.
   =================================================================== */
(function(){
  'use strict';
  if(window.__social60zm)return;
  window.__social60zm=true;

  const TBL='perseus_social',KINDS=['visit','care','treat','star','note'];
  const REW={visit:{ob:5,af:1,t:'visitou o seu Perseus'},care:{ob:2,af:1,t:'fez carinho no seu Perseus'},treat:{ob:4,af:2,t:'deu um petisco ao seu Perseus'},star:{ob:5,af:1,t:'curtiu a decoração do quarto'},note:{ob:1,af:0,t:'deixou um recado no seu livro'}};
  const TREAT=5,VISITOB=10,MAXOUT=5,MAXTXT=140;
  const S={mode:null,camp:'',rows:{},done:[],loaded:false,p:null,q:Promise.resolve(),ch:null,busy:new Set(),photos:new Map(),loading:new Set(),sentAt:{},sig:'',offer:'',offerTo:'',view:null,warned:false,gmPet:null,gmSig:''};
  const cid=()=>camp3()?.id||'';
  const me=()=>uid3()||'';
  const gm=()=>isGM6();
  const cloud=()=>{try{return cloud6()}catch(e){return false}};
  const lsKey=k=>'tulpa_psoc_'+k+'_'+cid()+'_'+me();
  const rnd=()=>Math.random().toString(36).slice(2,9);
  const today=()=>day30();
  const dayShift=(d,n)=>{const [y,m,q]=d.split('-').map(Number),t=new Date(y,m-1,q+n,12);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
  const str=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').slice(0,n);
  const masterHere=()=>{try{return gm()||Object.values(M6.present||{}).some(p=>p&&p.role==='master')}catch(e){return false}};
  const cardOk=id=>!!T3.col?.card(id);
  const cname=id=>{const c=T3.col?.card(id);return c?c.ico+' '+c.n:'figurinha'};

  /* =================== perfil público (vai na ficha pública) =================== */
  T3.petPublic=p=>{
    if(!p||typeof p!=='object'||!p.eq)return undefined;
    const x=p.x30||{},cards={},on={},ph={};
    Object.entries(x.cards||{}).forEach(([k,n])=>{if(Number(n)>0)cards[k]=Math.floor(n)});
    Object.keys(x.mv?.on||{}).forEach(k=>{on[k]=1});
    Object.entries(x.ph||{}).forEach(([k,v])=>{if(v)ph[k]=v});
    const bars={};['f','h','d','e'].forEach(k=>bars[k]=Math.round(Number(p.bars?.[k])||0));
    return{eq:{...p.eq},xp:Math.round(Number(p.xp)||0),ap:Math.round(Number(p.ap)||0),bars,x30:{mv:{on},cos:{eq:{...(x.cos?.eq||{})}},cards,ph}};
  };
  const petOfChar=c=>{const d=d14(c);return d.perseus&&d.perseus.eq?d.perseus:d.pt&&d.pt.eq?d.pt:null};
  petOfUid30=function(u){
    if(!u)return null;if(u===me()){petLoad20();return PET}
    for(const c of chars3()||[]){if(c.ownerId===u&&!gmChar6(c)){const p=petOfChar(c);if(p)return p}}
    const g=gmHouse();return g&&g.uid===u?g.pt:null;
  };
  friends30=function(){
    const seen=new Set(),out=[];
    (chars3()||[]).forEach(c=>{if(!c||!c.ownerId||c.ownerId===me()||gmChar6(c)||seen.has(c.ownerId))return;const p=petOfChar(c);if(!p)return;seen.add(c.ownerId);out.push({u:c.ownerId,n:nm(c),p})});
    const g=gmHouse();if(g&&!seen.has(g.uid))out.unshift({u:g.uid,n:'Mestre',p:g.pt});
    return out;
  };
  /* a casa do Mestre, como os jogadores a veem */
  const gmHouse=()=>{const g=S.gmPet;return g&&S.camp===cid()&&!gm()&&g.uid!==me()?g:null};
  async function loadGm(c){
    if(gm())return;
    try{const v=await stGet6('petgm');if(cid()===c)S.gmPet=v&&typeof v.uid==='string'&&v.pt?.eq?v:null}catch(e){console.warn('[social] casa do Mestre',e)}
  }
  /* o Mestre publica quando o resumo muda; sem Perseus neste aparelho não publica o padrão por cima */
  async function publishGm(){
    if(!gm()||!cloud()||!cid()||!localStorage.getItem(PETK20()))return;
    petLoad20();const v={uid:me(),pt:T3.petPublic(PET)},sig=cid()+JSON.stringify(v);
    if(sig===S.gmSig)return;S.gmSig=sig;
    try{await stPut6('petgm','petgm',v)}catch(e){S.gmSig='';console.warn('[social] publicar a casa do Mestre',e)}
  }
  const friend=u=>friends30().find(f=>f.u===u)||null;
  const nameOf=(u,alt)=>friend(u)?.n||str(alt,40)||'Alguém';
  /* publica o resumo uma vez por sessão: ficha pública antiga ainda não o tem (depois, cada gravação já o leva) */
  const published=new Set();
  function publishProfile(){
    if(gm())return publishGm();
    const ch=myArcChar();if(!ch||!cloud()||!(ch._sheetAvailable||ch.id===activeCharacterId))return;
    petLoad20();if(!d14(ch).perseus)return;
    const k=cid()+':'+ch.id;
    if(published.has(k))return;published.add(k);
    petSave20(true);
  }

  /* =================== armazenamento =================== */
  const noTable=e=>!!e&&(e.code==='42P01'||e.code==='PGRST205'||/does not exist|schema cache|could not find the table/i.test(e.message||''));
  async function detect(){
    if(S.mode)return S.mode;
    if(!cloud())return S.mode='local';
    const {error}=await sb().from(TBL).select('id').eq('campaign_id',cid()).limit(1);
    if(!error)return S.mode='db';
    if(noTable(error))return S.mode='relay';
    throw error;
  }
  /* o que outra pessoa gravou é só dado: textos cortados, dia no formato certo */
  function fromDb(r){
    const v={...(r.value||{})};
    ['n','tn'].forEach(k=>{if(v[k]!=null)v[k]=str(v[k],40)});if(v.txt!=null)v.txt=str(v.txt,MAXTXT);
    if(v.day!=null&&v.day!=='_'&&!/^\d{4}-\d\d-\d\d$/.test(v.day))v.day='';
    return{id:r.id,k:r.kind,a:r.author,t:r.target,v,at:Date.parse(r.updated_at||r.created_at)||Date.now()};
  }
  function load(force){
    const c=cid();if(!c)return Promise.resolve();
    if(S.camp!==c){leaveDb();Object.assign(S,{camp:c,mode:null,rows:{},done:[],loaded:false,p:null,sig:'',view:null,offer:'',offerTo:''});S.photos.clear();S.loading.clear();S.busy.clear();S.gmPet=null}
    if(S.p&&!force)return S.p;
    if(S.loaded&&!force)return Promise.resolve();
    S.p=(async()=>{
      const mode=await detect();if(cid()!==c)return;
      if(mode==='db'){
        const {data:r,error}=await sb().from(TBL).select('*').eq('campaign_id',c).order('updated_at',{ascending:false}).limit(1000);if(error)throw error;
        const rows={};(r||[]).forEach(q=>rows[q.id]=fromDb(q));S.rows=rows;subDb(c);
      }else if(mode==='relay'){
        const q=S.q,v=await stGet6('psocial');if(cid()!==c)return;
        if(gm()&&S.loaded&&q!==S.q)return; /* uma gravação do próprio Mestre passou na frente desta leitura */
        S.rows=v&&v.rows&&typeof v.rows==='object'?v.rows:{};S.done=Array.isArray(v&&v.done)?v.done:[];
      }else{const v=lsGet6(lsKey('local'),null);S.rows=v&&v.rows||{}}
      await loadGm(c);if(cid()!==c)return;
      S.loaded=true;
    })().then(()=>settle()).catch(e=>{console.warn('[social] carregar',e)}).finally(()=>{S.p=null});
    return S.p;
  }
  function leaveDb(){if(S.ch){try{sb()?.removeChannel(S.ch)}catch(e){}S.ch=null}}
  function subDb(c){
    if(S.ch)return;
    try{const ch=sb().channel('tulpa-psocial-'+c).on('postgres_changes',{event:'*',schema:'public',table:TBL,filter:'campaign_id=eq.'+c},()=>{if(cid()===c)soon()});ch.subscribe();S.ch=ch}catch(e){console.warn('[social] tempo real',e)}
  }
  let soonT=0;const soon=()=>{clearTimeout(soonT);soonT=setTimeout(()=>load(true),200)};

  /* ---------- regra de cada operação (Mestre no modo relay, e modo local) ---------- */
  const tradeId=id=>{const m=/^trade:([^:]+):([^:]+):[a-z0-9]{4,12}$/.exec(String(id||''));return m?{t:m[1],a:m[2]}:null};
  function cleanRec(r,by){
    if(!r||!KINDS.includes(r.k)||r.a!==by||!r.t||r.t===by)return null;
    const v=r.v||{},day=r.k==='star'?'_':/^\d{4}-\d\d-\d\d$/.test(v.day)?v.day:'';
    if(!day||r.id!==`${r.k}:${r.t}:${by}:${day}`)return null;
    const nv={day,n:str(v.n,40),rq:str(v.rq,16)};
    if(r.k==='note'){nv.txt=str(v.txt,MAXTXT).trim();if(!nv.txt)return null}
    if(r.k==='star')nv.on=v.on!==false;
    return{id:r.id,k:r.k,a:by,t:r.t,v:nv,at:Date.now()};
  }
  function applyOp(rows,op,by){
    if(!op||!by)return false;
    if(op.op==='put'){const r=cleanRec(op.rec,by);if(!r)return false;rows[r.id]=r;return true}
    if(op.op==='del'){const r=rows[op.id];if(!r||r.k!=='note'||(r.t!==by&&r.a!==by))return false;delete rows[op.id];return true}
    if(op.op==='propose'){
      const q=op.rec||{},p=tradeId(q.id),v=q.v||{};if(!p||p.a!==by||p.t===by||rows[q.id])return false;
      const good=cardOk(v.give)&&cardOk(v.want)&&v.give!==v.want&&Object.values(rows).filter(r=>r.k==='trade'&&r.a===by&&r.v.st==='pend').length<MAXOUT;
      rows[q.id]={id:q.id,k:'trade',a:by,t:p.t,v:{give:str(v.give,24),want:str(v.want,24),n:str(v.n,40),tn:str(v.tn,40),st:good?'pend':'no',rq:str(v.rq,16)},at:Date.now()};return true;
    }
    if(op.op==='act'){
      const r=rows[op.id],p=tradeId(op.id);if(!p)return false;
      /* desistir de uma proposta que nunca chegou: grava o cancelamento para a reserva voltar */
      if(!r){if(op.action!=='cancel'||p.a!==by)return false;rows[op.id]={id:op.id,k:'trade',a:p.a,t:p.t,v:{st:'cancel'},at:Date.now()};return true}
      if(r.k!=='trade'||r.v.st!=='pend')return false;
      const st=op.action==='accept'&&by===r.t?'ok':op.action==='decline'&&by===r.t?'no':op.action==='cancel'&&by===r.a?'cancel':'';
      if(!st)return false;r.v={...r.v,st};r.at=Date.now();return true;
    }
    return false;
  }
  /* limpeza do registro do Mestre: o que já foi entregue não cresce para sempre */
  function prune(rows){
    const now=Date.now(),old=dayShift(today(),-10),notes={};
    Object.values(rows).forEach(r=>{
      if((r.k==='visit'||r.k==='care'||r.k==='treat')&&String(r.v.day)<old)delete rows[r.id];
      else if(r.k==='trade'&&r.v.st!=='pend'&&now-r.at>60*864e5)delete rows[r.id];
      else if(r.k==='note')(notes[r.t]=notes[r.t]||[]).push(r)});
    Object.values(notes).forEach(L=>L.sort((a,b)=>b.at-a.at).slice(30).forEach(r=>delete rows[r.id]));
  }
  /* só o Mestre (relay) ou o modo local gravam por aqui; uma operação por vez */
  function commit(op,by,rollId){
    const run=async()=>{
      if(!S.loaded)await load(true);
      if(!S.loaded)throw new Error('registro indisponível');
      /* relê antes de aplicar: outra aba do Mestre pode ter gravado agora há pouco */
      if(S.mode==='relay'){const v=await stGet6('psocial');if(v&&v.rows){S.rows=v.rows;S.done=Array.isArray(v.done)?v.done:[]}}
      if(rollId&&S.done.includes(rollId))return false;
      const rows=JSON.parse(JSON.stringify(S.rows)),ok=applyOp(rows,op,by),done=rollId?S.done.concat(rollId).slice(-600):S.done;
      if(!ok&&!rollId)return false;
      prune(rows);
      if(S.mode==='local')lsSet6(lsKey('local'),{v:1,rows});
      else{await stPut6('psocial','psocial',{v:1,rows,done});try{cast6({t:'psocial'})}catch(e){}}
      S.rows=rows;S.done=done;return ok;
    };
    S.q=S.q.then(()=>navigator.locks?.request?navigator.locks.request('tulpa-psoc:'+cid(),run):run());
    const p=S.q;S.q=S.q.catch(e=>{console.warn('[social] gravar',e)});
    return p;
  }
  /* ---------- pedidos do jogador (modo relay) ---------- */
  const pend=()=>{const a=lsGet6(lsKey('pend'),[]);return Array.isArray(a)?a:[]};
  const pendSet=a=>lsSet6(lsKey('pend'),a.slice(-60));
  function reconcilePend(){
    const now=Date.now(),a=pend(),keep=a.filter(p=>{
      if(now-p.at>3*864e5)return false;const o=p.op,r=S.rows[o.rec?o.rec.id:o.id];
      if(o.op==='put')return!(r&&r.v.rq===o.rec.v.rq);
      if(o.op==='del')return!!r;
      if(o.op==='propose')return!r;
      return!(r&&r.v.st!=='pend');
    });
    if(keep.length!==a.length)pendSet(keep);
  }
  /* o que a pessoa vê: o registro mais os próprios pedidos ainda não confirmados */
  function view(){
    const out={...S.rows};
    if(S.mode==='relay'&&!gm())pend().forEach(p=>{const o=p.op;
      if(o.op==='put')out[o.rec.id]={...o.rec,at:p.at,p:1};
      else if(o.op==='del')delete out[o.id];
      else if(o.op==='propose'){if(!out[o.rec.id])out[o.rec.id]={...o.rec,v:{...o.rec.v,st:'pend'},at:p.at,p:1}}
      else if(out[o.id]&&out[o.id].v.st==='pend')out[o.id]={...out[o.id],waiting:o.action}});
    return out;
  }
  const list=()=>Object.values(view());
  async function sendReq(op){
    const c=camp3(),ch=myArcChar();
    const row={campaign_id:c.id,character_id:ch?.id||null,character_name:str(mgName(),40),roller_id:me(),roller_label:str(mgName(),40),skill:'Perseus',attribute:null,dice:[],bonus:0,total:0,detail:{cmb:'psocreq',op}};
    const {error}=await sb().from('campaign_rolls').insert(row);if(error)throw error;
    pendSet(pend().concat({op,at:Date.now()}));
  }
  async function send(op){
    if(!S.loaded||S.camp!==cid())await load(true);
    if(!S.loaded)throw new Error('sem conexão com o registro');
    const c=cid(),mode=S.mode;
    if(mode==='db'){
      let res;
      if(op.op==='put'){const r=op.rec;res=await sb().from(TBL).upsert({campaign_id:c,id:r.id,kind:r.k,author:r.a,target:r.t,value:r.v,updated_at:new Date().toISOString()},{onConflict:'campaign_id,id'})}
      else if(op.op==='del')res=await sb().from(TBL).delete().eq('campaign_id',c).eq('id',op.id);
      else if(op.op==='propose'){const r=op.rec;res=await sb().rpc('perseus_trade_propose',{p_campaign:c,p_id:r.id,p_to:r.t,p_give:r.v.give,p_want:r.v.want,p_from_name:r.v.n,p_to_name:r.v.tn})}
      else res=await sb().rpc('perseus_trade_act',{p_campaign:c,p_id:op.id,p_action:op.action});
      if(res&&res.error)throw res.error;
      await load(true);
    }else if(mode==='local'||gm()){await commit(op,me());settle()}
    else{await sendReq(op);settle()}
  }
  /* lado do Mestre no modo relay */
  const infl=new Set();
  async function applyRow(row){
    const d=row&&row.detail;if(!d||d.cmb!=='psocreq'||!gm()||!row.id||infl.has(row.id))return;
    if(row.created_at&&Date.now()-Date.parse(row.created_at)>10*864e5)return;
    infl.add(row.id);
    try{await load();if(S.mode!=='relay'||S.done.includes(row.id))return;await commit(d.op,String(row.roller_id||''),row.id);settle()}
    catch(e){console.warn('[social] pedido',e)}finally{infl.delete(row.id)}
  }
  async function scan(){
    if(!gm()||!cloud()||!cid())return;await load();if(S.mode!=='relay')return;
    const {data:r,error}=await sb().from('campaign_rolls').select('*').eq('campaign_id',cid()).eq('detail->>cmb','psocreq').order('created_at',{ascending:false}).limit(300);
    if(error)return;for(const row of (r||[]).slice().reverse())await applyRow(row);
  }

  /* =================== o que chegou: prêmios e trocas =================== */
  let settling=null,again=false;
  function settle(){
    if(settling){again=true;return settling}
    settling=(async()=>{
      reconcilePend();
      const uid=me();if(!uid||!cid()||!S.loaded)return;
      petLoad20();const x0=x30(),rows=Object.values(S.rows),min=dayShift(today(),-8),max=dayShift(today(),1);
      const gifts=rows.filter(r=>r.t===uid&&r.a!==uid&&REW[r.k]&&!x0.got?.[r.id]&&(r.k==='star'?r.v.on!==false:String(r.v.day)>=min&&String(r.v.day)<=max));
      const trades=rows.filter(r=>r.k==='trade'&&r.v.st!=='pend'&&(r.a===uid||r.t===uid)&&!x0.tr?.[r.id]);
      const msgs=[];
      if(gifts.length||trades.length)await petTx20(()=>{
        const x=x30();x.got={...(x.got||{})};x.tr={...(x.tr||{})};x.esc={...(x.esc||{})};x.af={...(x.af||{})};let ch=false;
        const by={};
        gifts.forEach(r=>{if(x.got[r.id])return;const w=REW[r.k];x.got[r.id]=today();ch=true;PET.coins+=w.ob;PET.st.earned=(PET.st.earned||0)+w.ob;x.af[r.a]=(x.af[r.a]||0)+w.af;x.recv=(Number(x.recv)||0)+1;
          if(r.k==='treat')petGain20('f',20);if(r.k==='care')petGain20('d',8);
          const g=by[r.a]=by[r.a]||{n:nameOf(r.a,r.v.n),ob:0,t:[]};g.ob+=w.ob;g.t.push(w.t)});
        Object.values(by).forEach(g=>msgs.push(`💜 ${g.n} ${g.t.length>2?'passou no seu quarto':g.t.join(' e ')} (+${g.ob} 🪙)`));
        trades.forEach(r=>{if(x.tr[r.id])return;const mine=r.a===uid,e=x.esc[r.id],st=r.v.st;
          if(st==='ok'){const out=mine?r.v.give:r.v.want,inc=mine?r.v.want:r.v.give;
            if(!cardOk(out)||!cardOk(inc))return;
            if(e)delete x.esc[r.id];else if(x.cards[out]>0){x.cards[out]-=1;if(!x.cards[out])delete x.cards[out]}
            x.cards[inc]=(Number(x.cards[inc])||0)+1;x.trN=(Number(x.trN)||0)+1;if(T3.col.card(inc)?.r==='m')x.trMyth=1;
            msgs.push(`🔁 Troca concluída: você recebeu ${cname(inc)} de ${mine?nameOf(r.t,r.v.tn):nameOf(r.a,r.v.n)}.`);
          }else if(e){if(cardOk(e.card))x.cards[e.card]=(Number(x.cards[e.card])||0)+1;delete x.esc[r.id];msgs.push(`🔁 A troca ${st==='no'?'foi recusada':'foi cancelada'}: ${cname(e.card)} voltou para o seu álbum.`)}
          else if(!mine&&st==='cancel')msgs.push(`🔁 ${nameOf(r.a,r.v.n)} cancelou a proposta de troca.`);
          x.tr[r.id]=today();ch=true});
        /* marcadores antigos saem; os de curtida (sem dia) ficam */
        const old=dayShift(today(),-45);Object.keys(x.got).forEach(k=>{if(!k.endsWith(':_')&&x.got[k]<old)delete x.got[k]});
        const T=Object.keys(x.tr);if(T.length>200)T.slice(0,T.length-200).forEach(k=>delete x.tr[k]);
        if(!ch)return false;if(trades.length)msgs.push(...(T3.col?.awards()||[]));
      });
      msgs.slice(0,4).forEach((m,i)=>setTimeout(()=>toast(m),i*350));
      if(msgs.length){fx5('coin20');if(MG.open&&MG.view==='pet')petReact20('party',2200)}
      try{T3.o7Check?.()}catch(e){}
    })().catch(e=>console.warn('[social] aplicar',e)).finally(()=>{settling=null;notify();if(again){again=false;settle()}});
    return settling;
  }
  /* avisa quem está olhando, sem apagar o que a pessoa está digitando */
  function notify(){
    const seen=lsGet6(lsKey('seen'),[]),inc=incoming(),fresh=inc.filter(r=>!seen.includes(r.id));
    if(fresh.length){lsSet6(lsKey('seen'),seen.concat(fresh.map(r=>r.id)).slice(-80));fresh.slice(0,3).forEach((r,i)=>setTimeout(()=>toast(`🔁 ${nameOf(r.a,r.v.n)} propôs uma troca. Veja em Perseus › Cápsulas › Trocas.`),i*400));fx5('activate')}
    try{T3.diario?.badge()}catch(e){}
    repaint();
  }
  function sigNow(){const x=PET&&PET.x30||{};return JSON.stringify([S.mode,masterHere(),S.gmPet&&S.gmPet.pt.eq,list().map(r=>[r.id,r.v.st||'',r.at,r.p||0,r.waiting||'']),Object.keys(x.esc||{}),x.cards,PET&&PET.coins])}
  function repaint(force){
    if(!MG.open||MG.view!=='pet')return;
    const t=PS20.tab;if(!(t==='visit'||(t==='gacha'&&PS30.gtab==='trade'))){T3.col?.tabLabel?.();return}
    const s=sigNow();if(!force&&s===S.sig)return;
    const a=document.activeElement,body=$('ptBody');if(!force&&a&&body?.contains(a)&&/^(TEXTAREA|SELECT|INPUT)$/.test(a.tagName))return;
    S.sig=s;const m=$('mgMain'),top=m?m.scrollTop:0;
    const key=a&&body?.contains(a)?['data-v30','data-care','data-tr','data-g30','data-ptab','id'].map(k=>a.getAttribute(k)!=null?`[${k}="${CSS.escape(a.getAttribute(k))}"]`:'').find(Boolean):'';
    petRender20();if(m)m.scrollTop=top;if(key)document.querySelector(key)?.focus({preventScroll:true});
  }

  /* =================== trocas =================== */
  const outgoing=()=>list().filter(r=>r.k==='trade'&&r.a===me()&&r.v.st==='pend');
  const incoming=()=>list().filter(r=>r.k==='trade'&&r.t===me()&&r.v.st==='pend');
  const have=id=>T3.col.count(x30(),id);
  async function flushSheet(){
    const ch=myArcChar();if(!ch||!(ch._sheetAvailable||ch.id===activeCharacterId))return;
    try{const base=ch.id===activeCharacterId?data:ch.data;base.perseus=petPlain20();await persistRemote({...ch,data:base})}catch(e){console.warn('[social] salvar antes da troca',e)}
  }
  /* o envio falhou: só devolve a reserva se der para confirmar que o registro não mudou */
  async function verify(id,wasPend){
    try{await load(true)}catch(e){return}
    const r=S.rows[id];
    if((!r&&!wasPend)||(r&&r.v.st==='pend'&&wasPend))await petTx20(()=>{const x=x30(),e=x.esc?.[id];if(!e)return false;x.cards[e.card]=(Number(x.cards[e.card])||0)+1;delete x.esc[id]});
  }
  async function propose(to,give,want){
    const f=friend(to),key='p:'+to+give+want;if(S.busy.has(key))return false;
    if(!f||!cardOk(give)||!cardOk(want)){toast('Escolha o amigo e as duas figurinhas.');return false}
    if(give===want){toast('Escolha figurinhas diferentes.');return false}
    if(!(Number(f.p.x30?.cards?.[want])>0)){toast(`${f.n} não tem mais essa figurinha.`);return false}
    S.busy.add(key);
    try{
      await load();
      if(outgoing().length>=MAXOUT){toast(`Você já tem ${MAXOUT} propostas abertas. Espere uma resposta ou cancele uma.`);return false}
      if(outgoing().some(r=>r.t===to&&r.v.give===give&&r.v.want===want)){toast('Essa mesma proposta já está aberta.');return false}
      const id=`trade:${to}:${me()}:${rnd()}`;let ok=false;
      await petTx20(()=>{const x=x30();if(have(give)<1)return false;x.cards[give]-=1;if(!x.cards[give])delete x.cards[give];x.esc={...(x.esc||{}),[id]:{card:give,want,to,at:Date.now()}};ok=true});
      if(!ok){toast(`Você não tem mais ${cname(give)}.`);return false}
      try{
        if(S.mode==='db')await flushSheet();
        await send({op:'propose',rec:{id,k:'trade',a:me(),t:to,v:{give,want,n:str(mgName(),40),tn:str(f.n,40),rq:rnd()}}});
      }catch(e){console.warn('[social] propor',e);toast('Não consegui enviar a proposta agora. Tente de novo.');await verify(id,false);return false}
      fx5('confirm');toast(S.mode==='relay'&&!gm()&&!masterHere()?'Proposta guardada. Ela chega quando o Mestre abrir o site.':`Proposta enviada para ${f.n}.`);return true;
    }finally{S.busy.delete(key);repaint(true)}
  }
  async function act(id,action){
    const r=view()[id],key='a:'+id;if(S.busy.has(key))return false;
    if(!r&&action!=='cancel')return false;
    S.busy.add(key);
    try{
      if(action==='accept'){
        let ok=false,dup=false;
        await petTx20(()=>{const x=x30();x.esc={...(x.esc||{})};if(x.esc[id]||x.tr?.[id]){dup=true;return false}const c=r.v.want;if(!cardOk(c)||have(c)<1)return false;x.cards[c]-=1;if(!x.cards[c])delete x.cards[c];x.esc[id]={card:c,at:Date.now()};ok=true});
        if(dup)return false;
        if(!ok){toast(`Você não tem mais ${cname(r.v.want)}. Recuse a proposta ou consiga outra.`);fx5('error');return false}
      }
      try{
        if(S.mode==='db'&&action==='accept')await flushSheet();
        await send({op:'act',id,action});
      }catch(e){console.warn('[social] responder',e);toast(/item/i.test(e?.message||'')?'A figurinha de um dos lados não está mais disponível.':'Não consegui responder agora. Tente de novo.');if(action==='accept')await verify(id,true);return false}
      if(S.mode==='relay'&&!gm())toast(masterHere()?'Resposta enviada ao Mestre.':'Resposta guardada. Vale quando o Mestre abrir o site.');
      fx5('confirm');return true;
    }finally{S.busy.delete(key);await settle();repaint(true)}
  }
  const modeNote=()=>S.mode==='relay'&&!gm()?`<p class="o7-note${masterHere()?'':' warn'}">${masterHere()?'Visitas, recados, trocas e fotos passam pelo aparelho do Mestre, que está online.':'O Mestre está fora: o que você fizer fica guardado e vale quando ele abrir o site.'}</p>`:S.mode==='local'?'<p class="o7-note warn">Sem conexão com a campanha: nada disto chega aos outros.</p>':'';
  const opt=(id,n)=>{const c=T3.col.card(id);return`<option value="${id}">${esc(c.ico+' '+c.n)} · ${RAR30[c.r].n} (x${n})</option>`};
  const optsOf=cards=>Object.entries(cards||{}).filter(([k,n])=>n>0&&cardOk(k)).sort((a,b)=>T3.col.order.indexOf(T3.col.card(b[0]).r)-T3.col.order.indexOf(T3.col.card(a[0]).r)).map(([k,n])=>opt(k,n)).join('');
  function composer(f){
    const mine=optsOf(x30().cards),theirs=optsOf(f.p.x30?.cards);
    if(!mine)return'<p class="sub">Você ainda não tem figurinha para oferecer. Abra uma cápsula ou um pacote.</p>';
    if(!theirs)return`<p class="sub">${esc(f.n)} ainda não tem figurinhas.</p>`;
    const none='<option value="">Escolha a figurinha…</option>';
    return`<form class="o7-compose" data-compose="${esc(f.u)}"><label>Você oferece<select name="give">${none}${mine}</select></label><label>Você pede<select name="want">${none}${theirs}</select></label><button type="submit" class="btn primary">Enviar proposta</button></form>`;
  }
  function bindComposer(root){
    root.querySelectorAll('[data-compose]').forEach(fm=>{const g=fm.querySelector('[name=give]');if(S.offer&&[...g.options].some(o=>o.value===S.offer))g.value=S.offer;
      fm.onsubmit=async e=>{e.preventDefault();const b=fm.querySelector('button');if(b.disabled)return;b.disabled=true;const ok=await propose(fm.dataset.compose,g.value,fm.querySelector('[name=want]').value);if(!ok&&b.isConnected)b.disabled=false;else S.offer=''}});
  }
  const stTx={ok:'Concluída',no:'Recusada',cancel:'Cancelada'};
  function tradeLi(r){
    const mine=r.a===me(),other=mine?nameOf(r.t,r.v.tn):nameOf(r.a,r.v.n),x=x30(),waiting=r.waiting||(!mine&&x.esc?.[r.id]?'accept':'');
    const get=mine?r.v.want:r.v.give,lose=mine?r.v.give:r.v.want;
    let btns='';
    if(r.v.st==='pend')btns=mine?`<button type="button" class="btn small" data-tr="cancel|${esc(r.id)}" ${waiting?'disabled':''}>Cancelar proposta</button>`
      :waiting?`<button type="button" class="btn small" data-tr="decline|${esc(r.id)}">Desistir</button>`
      :`<button type="button" class="btn small primary" data-tr="accept|${esc(r.id)}" ${have(lose)<1?'disabled':''}>Aceitar troca</button><button type="button" class="btn small" data-tr="decline|${esc(r.id)}">Recusar</button>`;
    const st=r.v.st!=='pend'?stTx[r.v.st]||'':r.p?'Aguardando o Mestre':waiting?'Resposta enviada, aguardando confirmação':mine?`Aguardando ${other}`:have(lose)<1?'Você não tem essa figurinha':'Esperando a sua resposta';
    return`<li class="o7-trade st-${esc(r.v.st)}"><div class="pt-itx"><b>${mine?`Para ${esc(other)}`:`De ${esc(other)}`}</b>${get?`<span class="sub">Você ${r.v.st==='ok'?'recebeu':'recebe'}: ${esc(cname(get))}</span><span class="sub">Você ${r.v.st==='ok'?'entregou':'entrega'}: ${esc(cname(lose))}</span>`:''}<span class="o7-st">${esc(st)}</span></div><div class="o7-btns">${btns}</div></li>`;
  }
  function tradesView(g){
    load();
    const x=x30(),inc=incoming(),out=outgoing(),ids=new Set(out.map(r=>r.id));
    /* reserva sem registro (pedido perdido): dá para desistir e recuperar */
    Object.entries(x.esc||{}).forEach(([id,e])=>{if(e.to&&!ids.has(id)&&!view()[id])out.push({id,k:'trade',a:me(),t:e.to,v:{give:e.card,want:e.want,st:'pend'},p:1})});
    const hist=list().filter(r=>r.k==='trade'&&r.v.st!=='pend'&&r.v.give&&(r.a===me()||r.t===me())).sort((a,b)=>b.at-a.at).slice(0,6);
    const fr=friends30(),to=fr.find(f=>f.u===S.offerTo)||fr[0];
    const sec=(t,L,empty)=>`<section class="pt-shop-sec"><h3>${t}</h3>${L.length?`<ul class="o7-trades">${L.map(tradeLi).join('')}</ul>`:`<p class="sub">${empty}</p>`}</section>`;
    g.innerHTML=`<div class="o7-trview">${modeNote()}${sec('Propostas recebidas',inc,'Nenhuma proposta esperando você.')}${sec('Propostas enviadas',out,'Você não tem proposta aberta.')}
      <section class="pt-shop-sec"><h3>Nova proposta</h3>${fr.length?`<label class="o7-pick">Amigo<select id="o7to">${fr.map(f=>`<option value="${esc(f.u)}" ${f.u===to.u?'selected':''}>${esc(f.n)}</option>`).join('')}</select></label>${composer(to)}`:'<p class="empty">Ninguém da mesa abriu o Perseus ainda. Quando abrirem, dá para trocar.</p>'}</section>
      ${hist.length?sec('Últimas trocas',hist,''):''}</div>`;
    const s=g.querySelector('#o7to');if(s)s.onchange=()=>{S.offerTo=s.value;repaint(true);$('o7to')?.focus()};
    bindComposer(g);bindActs(g);S.sig=sigNow();
  }
  const bindActs=g=>g.querySelectorAll('[data-tr]').forEach(b=>b.onclick=async()=>{const [a,id]=b.dataset.tr.split('|');g.querySelectorAll(`[data-tr$="|${CSS.escape(id)}"]`).forEach(q=>q.disabled=true);await act(id,a)});

  /* =================== visitas =================== */
  const rec=(k,t,extra={})=>{const day=k==='star'?'_':today();return{id:`${k}:${t}:${me()}:${day}`,k,a:me(),t,v:{day,n:str(mgName(),40),rq:rnd(),...extra},at:Date.now()}};
  /* marca antes de enviar (duas abas não repetem) e desfaz se o envio falhar */
  async function gift(kind,u,{cost=0,ob=0,af=1,extra}={}){
    const key=kind+':'+u;if(S.busy.has(key)||!friend(u))return false;S.busy.add(key);
    try{
      let ok=false,lack=0;
      await petTx20(()=>{const x=x30(),map=x['o_'+kind]={...(x['o_'+kind]||{})};if(map[u]===today())return false;if(PET.coins<cost){lack=cost-PET.coins;return false}
        map[u]=today();PET.coins+=ob-cost;if(ob>0)PET.st.earned=(PET.st.earned||0)+ob;x.af={...(x.af||{})};x.af[u]=(x.af[u]||0)+af;x['n_'+kind]=(Number(x['n_'+kind])||0)+1;if(kind==='visit'){x.visF={...(x.visF||{}),[u]:1};const h=new Date().getHours();if(h<5)x.nightVisit=1}ok=true});
      if(lack){toast(`🪙 Faltam ${lack} Óbolos.`);fx5('error');return false}
      if(!ok)return false;
      try{await send({op:'put',rec:rec(kind,u,extra)})}
      catch(e){console.warn('[social] '+kind,e);await petTx20(()=>{const x=x30();delete x['o_'+kind][u];PET.coins+=cost-ob;x.af[u]=Math.max(0,(x.af[u]||0)-af);x['n_'+kind]=Math.max(0,(x['n_'+kind]||1)-1)});toast('Não consegui enviar agora. Tente de novo.');return false}
      return true;
    }finally{S.busy.delete(key)}
  }
  async function visit(u){
    await load();
    if(await gift('visit',u,{ob:VISITOB})){fx5('coin20');toast(`🏘️ Visita do dia: +${VISITOB} 🪙 e mais afinidade com ${nameOf(u)}.`);progress30('visit');try{T3.o7Check?.()}catch(e){}return true}
    return false;
  }
  const react=m=>{if(S.view){S.view.rx={m,until:Date.now()+2200};S.view.bounce=1}petReact20(m,1600)};
  async function care(u){if(!await gift('care',u,{ob:2}))return false;react('love');fx5('purr');progress30('like');toast(`💜 Carinho no Perseus de ${nameOf(u)} (+2 🪙).`);after();return true}
  async function treat(u){if(!await gift('treat',u,{cost:TREAT,af:2}))return false;react('eat');fx5('chomp');progress30('like');toast(`🍤 Petisco entregue ao Perseus de ${nameOf(u)}.`);after();return true}
  async function star(u){
    const key='star:'+u;if(S.busy.has(key))return false;S.busy.add(key);
    try{
      let on=false,first=false,prev;
      await petTx20(()=>{const x=x30();x.starred={...(x.starred||{})};prev=x.starred[u];on=!(prev&&prev>0);first=prev===undefined;x.starred[u]=on?1:0;if(first){x.af={...(x.af||{}),[u]:((x.af||{})[u]||0)+1};x.n_star=(Number(x.n_star)||0)+1}});
      try{await send({op:'put',rec:rec('star',u,{on})})}catch(e){console.warn('[social] curtida',e);await petTx20(()=>{const x=x30();if(prev===undefined)delete x.starred[u];else x.starred[u]=prev});toast('Não consegui enviar a curtida agora.');return false}
      if(on){react('party');fx5('confirm');progress30('like');toast('⭐ Curtida deixada na decoração.')}else toast('Curtida retirada.');
      after();return true;
    }finally{S.busy.delete(key)}
  }
  async function note(u,txt){
    txt=str(txt,MAXTXT).trim();if(!txt){toast('Escreva um recado antes de assinar.');return false}
    const key='note:'+u;if(S.busy.has(key)||!friend(u))return false;S.busy.add(key);
    try{
      try{await send({op:'put',rec:rec('note',u,{txt})})}catch(e){console.warn('[social] recado',e);toast('Não consegui enviar o recado agora. O texto continua aí.');return false}
      await petTx20(()=>{const x=x30(),map=x.o_note={...(x.o_note||{})};if(map[u]===today())return false;map[u]=today();x.n_note=(Number(x.n_note)||0)+1;x.af={...(x.af||{}),[u]:((x.af||{})[u]||0)+1}});
      fx5('confirm');react('happy');toast('📖 Recado assinado no livro de visitas.');after();return true;
    }finally{S.busy.delete(key)}
  }
  const after=()=>{try{T3.o7Check?.()}catch(e){}repaint(true)};
  const stars=u=>list().filter(r=>r.k==='star'&&r.t===u&&r.v.on!==false).length;
  const notesOf=u=>list().filter(r=>r.k==='note'&&r.t===u).sort((a,b)=>b.at-a.at).slice(0,12);
  const noteLi=(r,own)=>`<li><div class="pt-itx"><b>${esc(nameOf(r.a,r.v.n))}${r.a===me()?' (você)':''}</b><span class="o7-txt">${esc(r.v.txt)}</span><span class="sub">${esc(String(r.v.day).split('-').reverse().join('/'))}${r.p?' · aguardando o Mestre':''}</span></div>${own?`<button type="button" class="btn small" data-ndel="${esc(r.id)}" aria-label="Apagar o recado de ${esc(nameOf(r.a,r.v.n))}">Apagar</button>`:''}</li>`;

  /* ---------- fotos ---------- */
  const shareKey=()=>lsKey('shared');
  const shared=()=>lsGet6(shareKey(),{});
  const markShared=(n,v)=>{const m=shared();m[n]=v;lsSet6(shareKey(),m)};
  const wrap=(v,d)=>`v:${v};${d}`;
  function unwrap(s){const m=/^v:(\d+);(data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+)$/.exec(String(s||''));return m?{v:Number(m[1]),d:m[2]}:null}
  const photoCached=(u,n,v)=>S.photos.get(u+':'+n+':'+v)||'';
  async function photoLoad(u,n,v){
    const k=u+':'+n+':'+v;if(S.photos.has(k)||S.loading.has(k)||!cloud())return photoCached(u,n,v);
    S.loading.add(k);
    try{const o=unwrap(await blobGet6(`pfoto:${u}:${n}`));if(o&&o.v===Number(v)){S.photos.set(k,o.d);return o.d}return o?o.d:''}
    catch(e){console.warn('[social] foto',e);return''}finally{setTimeout(()=>S.loading.delete(k),8000)}
  }
  async function putBlob(u,n,v,d){const k=`pfoto:${u}:${n}`;if(d)await blobPut6(k,wrap(v,d),null);else await blobDel6(k)}
  async function share(){
    if(!cloud()||!cid())return;await load();if(!S.loaded||S.mode==='local')return;
    petLoad20();const want=x30().ph||{},got=shared();
    for(let n=1;n<=4;n++){
      const v=Number(want[n])||0;if((Number(got[n])||0)===v)continue;
      const local=v?T3.quarto.localPhoto(n):null;if(v&&(!local||local.v!==v))continue; /* a foto está em outro aparelho */
      const d=local?local.d:'';
      if(S.mode==='db'||gm()){
        try{await putBlob(me(),n,v,d);markShared(n,v);if(v)S.photos.set(me()+':'+n+':'+v,d);paintStatus()}catch(e){console.warn('[social] enviar foto',e)}
      }else if(masterHere()&&Date.now()-(S.sentAt[n+':'+v]||0)>9000){S.sentAt[n+':'+v]=Date.now();cast6({t:'pfoto',slot:n,v,data:d})}
    }
  }
  function photoStatus(n,v){
    if((Number(shared()[n])||0)===Number(v)&&S.mode!=='local')return'Compartilhada com a mesa.';
    if(S.mode==='local'||!cloud())return'Só neste aparelho.';
    if(S.mode==='relay'&&!gm())return masterHere()?'Enviando para a mesa…':'Neste aparelho. Vai para a mesa quando o Mestre abrir o site.';
    return'Enviando para a mesa…';
  }
  const paintStatus=()=>document.querySelectorAll('[data-phst]').forEach(e=>{const n=+e.dataset.phst,v=x30().ph?.[n];if(v){const t=photoStatus(n,v);if(e.textContent!==t)e.textContent=t}});
  async function receivePhoto(p){
    if(!gm()||!p.from||!(chars3()||[]).some(c=>c.ownerId===p.from))return;
    const n=p.slot|0,v=Number(p.v)||0,d=String(p.data||'');
    if(n<1||n>4||d.length>70000||(d&&!unwrap(wrap(v,d))))return;
    await load();if(S.mode!=='relay')return;
    try{await putBlob(p.from,n,v,d);cast6({t:'pfotoack',to:p.from,slot:n,v})}catch(e){console.warn('[social] guardar foto de jogador',e)}
  }

  /* ---------- telas ---------- */
  function showcase(p){
    const L=Object.keys(p.x30?.cards||{}).map(id=>T3.col.card(id)).filter(Boolean).sort((a,b)=>T3.col.order.indexOf(b.r)-T3.col.order.indexOf(a.r)).slice(0,8),n=Object.keys(p.x30?.cards||{}).length;
    return L.length?`<p class="sub">${n} figurinhas no álbum. As mais raras:</p><ul class="x30-album o7-show">${L.map(c=>`<li class="x30-card r-${c.r}"><span class="x30-cico" aria-hidden="true">${c.ico}</span><b>${esc(c.n)}</b><span class="x30-rar">${RAR30[c.r].n}</span></li>`).join('')}</ul>`:'<p class="sub">A estante ainda está vazia.</p>';
  }
  function visitRoom(body,u){
    const f=friend(u);if(!f){PS30.visit=null;return visitList(body)}
    const V=S.view&&S.view.u===u?S.view:(S.view={u,photos:{},rx:null,bounce:0,big:0});
    const x=x30(),day=today(),did=k=>x['o_'+k]?.[u]===day,starred=x.starred?.[u]>0,af=x.af?.[u]||0,ph=f.p.x30?.ph||{},slots=['1','2','3','4'].filter(n=>ph[n]);
    const draft=$('o7note')?.value||'';
    body.innerHTML=`<div class="x30 o7-visit"><div class="x30-vhead"><button type="button" class="btn small" id="x30back">← Voltar</button><h3>Quarto do Perseus de ${esc(f.n)}</h3>${TT30[cosOf30(u).tt]?`<span class="tt30">${esc(TT30[cosOf30(u).tt].n)}</span>`:''}<span class="o7-st">♥ Afinidade ${af} · ⭐ ${stars(u)}</span></div>${modeNote()}
      <canvas class="x30-room" id="x30vroom" width="480" height="420" role="img" aria-label="Quarto do Perseus de ${esc(f.n)}"></canvas>
      <div class="o7-acts"><button type="button" class="btn primary" data-care="care" ${did('care')?'disabled':''}>${did('care')?'💜 Carinho feito hoje':'💜 Fazer carinho'}</button>
        <button type="button" class="btn" data-care="treat" ${did('treat')?'disabled':''}>${did('treat')?'🍤 Petisco dado hoje':`🍤 Dar petisco · 🪙 ${TREAT}`}</button>
        <button type="button" class="btn" data-care="star" aria-pressed="${starred}">${starred?'⭐ Você curtiu':'☆ Curtir decoração'}</button></div>
      <section class="pt-shop-sec"><h3>Quadros</h3>${slots.length?`<div class="o7-gallery">${slots.map(n=>`<button type="button" class="o7-fphoto" data-big="${n}" aria-pressed="${V.big==n}" aria-label="Ampliar a foto do quadro ${n}" ${V.photos[n]?'':'disabled'}>${V.photos[n]?`<img src="${esc(V.photos[n])}" alt="">`:'<span>Carregando…</span>'}</button>`).join('')}</div>${V.big&&V.photos[V.big]?`<img class="o7-big" src="${esc(V.photos[V.big])}" alt="Foto do quadro ${V.big} de ${esc(f.n)}">`:''}<p class="sub" id="o7phmsg"></p>`:'<p class="sub">Nenhuma foto na parede ainda.</p>'}</section>
      <section class="pt-shop-sec"><h3>Estante de colecionáveis</h3>${showcase(f.p)}</section>
      <section class="pt-shop-sec"><h3>Livro de visitas</h3><form class="o7-noteform" id="o7noteform"><label for="o7note">Seu recado (até ${MAXTXT} letras; um por dia, dá para reescrever)</label><textarea id="o7note" maxlength="${MAXTXT}" rows="2">${esc(draft)}</textarea><button type="submit" class="btn small primary">Assinar o livro</button></form>
        ${notesOf(u).length?`<ul class="o7-notes">${notesOf(u).map(r=>noteLi(r,false)).join('')}</ul>`:'<p class="sub">Seja a primeira pessoa a assinar.</p>'}</section>
      <section class="pt-shop-sec"><h3>Trocar figurinhas com ${esc(f.n)}</h3>${composer(f)}</section></div>`;
    const cv=$('x30vroom');cancelAnimationFrame(PS30.raf);
    const loop=now=>{if(!MG.open||!cv||!cv.isConnected){PS30.raf=0;return}
      const rx=V.rx&&Date.now()<V.rx.until?V.rx.m:'';V.bounce=Math.max(0,V.bounce-.04);
      roomCanvas30(cv,petOfUid30(u)||f.p,now/1000,{mood:rx||'happy',bounce:reduce30()?0:V.bounce,photos:V.photos,over:c=>{if(rx&&!reduce30()){const ico=rx==='eat'?'🍤':rx==='party'?'⭐':'💜';c.font='22px system-ui,"Segoe UI Emoji"';c.textAlign='center';for(let i=0;i<6;i++){const ph=((now/900)+i/6)%1;c.globalAlpha=1-ph;c.fillText(ico,CX20-90+i*36,CY20-30-ph*110)}c.globalAlpha=1}}});
      PS30.raf=requestAnimationFrame(loop)};
    if(SPR.ok)PS30.raf=requestAnimationFrame(loop);else setTimeout(()=>{if(cv.isConnected)PS30.raf=requestAnimationFrame(loop)},400);
    $('x30back').onclick=()=>{PS30.visit=null;S.view=null;petRender20();document.querySelector(`[data-v30="${CSS.escape(u)}"]`)?.focus()};
    $$('[data-care]',body).forEach(b=>b.onclick=async()=>{const k=b.dataset.care;b.disabled=true;await({care,treat,star}[k])(u);repaint(true);document.querySelector(`[data-care="${k}"]`)?.focus({preventScroll:true})});
    $$('[data-big]',body).forEach(b=>b.onclick=()=>{V.big=V.big==b.dataset.big?0:+b.dataset.big;petRender20();document.querySelector(`[data-big="${b.dataset.big}"]`)?.focus({preventScroll:true})});
    $('o7noteform').onsubmit=async e=>{e.preventDefault();const t=$('o7note'),b=e.target.querySelector('button');if(b.disabled)return;b.disabled=true;if(await note(u,t.value)){const n=$('o7note');if(n)n.value='';petRender20()}else if(b.isConnected)b.disabled=false};
    bindComposer(body);
    slots.forEach(n=>{if(V.photos[n])return;photoLoad(u,n,ph[n]).then(d=>{if(S.view!==V)return;if(d){V.photos[n]=d;const a=document.activeElement;if(!(a&&/^(TEXTAREA|SELECT)$/.test(a.tagName))&&PS20.tab==='visit'&&PS30.visit===u)petRender20()}else{const m=$('o7phmsg');if(m)m.textContent='Há foto que ainda não chegou à mesa. Ela aparece quando o dono enviar.'}})});
    S.sig=sigNow();
    visit(u).then(ok=>{if(ok&&PS30.visit===u){react('happy');repaint(true)}});
  }
  function visitList(body){
    load();
    const fr=friends30(),x=x30(),day=today(),mine=notesOf(me());
    body.innerHTML=`<div class="x30 o7-visit">${modeNote()}<p class="pt-hint">A primeira visita do dia em cada quarto vale <b>🪙 ${VISITOB}</b> para você e <b>🪙 ${REW.visit.ob}</b> para quem recebe. Carinho, petisco, curtida e recado também rendem.</p>
      ${fr.length?`<ul class="x30-fr">${fr.map(f=>`<li><canvas width="160" height="140" data-fr30="${esc(f.u)}" aria-hidden="true"></canvas><div><b>${esc(f.n)}</b><span class="sub">♥ ${x.af?.[f.u]||0} · ⭐ ${stars(f.u)} · ${Object.keys(f.p.x30?.mv?.on||{}).length} móveis${x.o_visit?.[f.u]===day?' · visitado hoje':' · bônus disponível'}</span></div><button type="button" class="btn small primary" data-v30="${esc(f.u)}">Visitar</button></li>`).join('')}</ul>`:'<p class="empty">Ninguém da mesa abriu o Perseus ainda. Quando abrirem, o quarto aparece aqui.</p>'}
      <section class="pt-shop-sec"><h3>Seu quarto</h3><p class="sub">⭐ ${stars(me())} ${stars(me())===1?'curtida':'curtidas'} · ${Number(x.recv)||0} gentilezas recebidas.</p>${mine.length?`<ul class="o7-notes">${mine.map(r=>noteLi(r,true)).join('')}</ul>`:'<p class="sub">O seu livro de visitas ainda está em branco.</p>'}</section></div>`;
    const draw=()=>$$('[data-fr30]').forEach(cv=>{const f=fr.find(q=>q.u===cv.dataset.fr30);if(f)roomCanvas30(cv,f.p,1,{still:true})});if(SPR.ok)draw();else setTimeout(draw,400);
    $$('[data-v30]',body).forEach(b=>b.onclick=()=>{PS30.visit=b.dataset.v30;S.view=null;petRender20();$('x30back')?.focus()});
    $$('[data-ndel]',body).forEach(b=>b.onclick=async()=>{if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Confirmar';return}b.disabled=true;try{await send({op:'del',id:b.dataset.ndel});toast('Recado apagado.')}catch(e){toast('Não consegui apagar agora.')}repaint(true)});
    S.sig=sigNow();
  }
  visitTab30=function(body){if(PS30.visit)return visitRoom(body,PS30.visit);S.view=null;return visitList(body)};

  /* =================== ligações =================== */
  if(typeof onStoreChange6==='function'){const _o=onStoreChange6;onStoreChange6=function(p){const out=_o.apply(this,arguments);try{const r=p&&p.new,k=r?(r.key||r.item_key||''):'';if(S.mode==='relay'&&/(^|~)psocial$/.test(String(k))||/(^|~)petgm$/.test(String(k))&&!gm())soon()}catch(e){}return out}}
  onCast6(p=>{
    if(!p||p.from===me())return;
    if(p.t==='psocial'&&S.mode==='relay')soon();
    else if(p.t==='pfoto')receivePhoto(p);
    else if(p.t==='pfotoack'&&p.to===me()){markShared(p.slot|0,Number(p.v)||0);paintStatus()}
  });
  if(typeof processRow==='function'){const _pr=processRow;processRow=function(row){const out=_pr.apply(this,arguments);try{if(row?.detail?.cmb==='psocreq'&&gm())applyRow(row)}catch(e){}return out}}
  window.addEventListener('tulpa:sync',()=>{if(cid()&&S.loaded&&S.mode!=='local')soon()});
  let last='',tick=0,hadMaster=false;
  function watch(){
    const c=cid();
    if(c!==last){last=c;tick=0;if(!c){leaveDb();S.camp='';S.loaded=false;S.mode=null;S.rows={};return}load(true).then(()=>{if(gm())scan();share();publishProfile()});return}
    if(!c||document.hidden)return;tick++;
    if(!S.loaded){if(tick%6===0)load();return}
    const m=masterHere();if(m&&!hadMaster&&!gm()){S.sentAt={};if(MG.open&&MG.view==='pet')soon()}hadMaster=m;
    if(MG.open&&MG.view==='pet'){if(tick%5===0)load(true);share()}
    else if(tick%36===0)load(true);
    if(tick%6===0){share();publishProfile();if(gm()&&tick%12===0)scan()}
    if(S.sig&&MG.open&&MG.view==='pet')repaint();
  }
  setInterval(()=>{try{watch()}catch(e){console.warn('[social]',e)}},5000);
  setTimeout(()=>{try{watch()}catch(e){}},1800);
  {const _po=petOpen20;petOpen20=function(){const out=_po.apply(this,arguments);try{if(MG.open){load(true).then(()=>{share();publishProfile()})}}catch(e){}return out};T3.petOpen=petOpen20}

  T3.soc={state:S,load,send,list,view,settle,scan,applyOp,prune,visit,care,treat,star,note,propose,act,incoming,outgoing,tradesView,share,photoCached,photoLoad,photoStatus,publishProfile,
    canTrade:()=>friends30().length>0,
    offer:id=>{S.offer=id},
    photoChanged:(n,v)=>{S.sentAt={};setTimeout(share,60)},
    mode:()=>S.mode,masterHere,watch};
})();
