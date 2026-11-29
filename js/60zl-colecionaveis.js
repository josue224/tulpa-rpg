/* ===================================================================
   TULPA · Onda 7 — 🃏 ÁLBUM DE COLECIONÁVEIS
   Amplia o álbum que já existia (js/41), sem criar um segundo: as 30
   figurinhas antigas viram o conjunto "Álbum Clássico" e entram seis
   conjuntos novos, a raridade Incomum, pacotes temáticos, pacotes
   grátis, venda (e "Vender Repetidos") e prêmio por conjunto.
   Tudo continua em PET.x30 (cards = quantidade por id). Toda mudança
   passa por petTx20, para F5 ou duas abas não duplicarem nada.
   Óbolos são só do Arcade, fora das regras do RPG.
   =================================================================== */
(function(){
  'use strict';
  if(window.__colec60zl)return;
  window.__colec60zl=true;

  const SETS=[
    {k:'classico',n:'Álbum Clássico',ico:'📒',bonus:150},
    {k:'veu',n:'Relíquias do Véu',ico:'🌌',bonus:120},
    {k:'bestiario',n:'Bestiário em Miniatura',ico:'🐾',bonus:120},
    {k:'arqueo',n:'Artefatos Arqueológicos',ico:'🏺',bonus:120},
    {k:'retro',n:'Cartuchos Retrô',ico:'🕹️',bonus:120},
    {k:'selos',n:'Selos Elementais',ico:'🔯',bonus:120},
    {k:'memorias',n:'Memórias do Perseus',ico:'🐱',bonus:120},
  ];
  /* [id, nome, emoji, raridade, frase] */
  const NEW={
    veu:[['v_fio','Fio do Véu','🧵','c','Puxe e alguém espirra do outro lado.'],['v_pena','Pena Sem Pássaro','🪶','c','Caiu de um céu que não existe.'],['v_moeda','Moeda Sem Rosto','🪙','c','Dá cara e coroa ao mesmo tempo.'],
      ['v_chave','Chave de Osso','🦴','u','Abre uma porta por campanha.'],['v_sino','Sino Mudo','🔔','u','Toca dentro da cabeça.'],['v_mascara','Máscara de Cera','🎭','u','Sorri quando você vira.'],
      ['v_ampulheta','Ampulheta Invertida','⏳','r','A areia sobe.'],['v_bussola','Bússola Astral','🧭','r','Aponta para quem mente.'],['v_olho','Olho em Conserva','👁️','e','Ainda acompanha a mesa.'],['v_coroa','Coroa do Limiar','👑','m','Quem usa não volta igual.']],
    bestiario:[['b_rato','Rato de Fichário','🐀','c','Rói só a perícia que você usa.'],['b_mariposa','Mariposa da Lucidez','🦋','c','Pousa em quem dormiu pouco.'],['b_sapo','Sapo Oraculoso','🐸','c','Coaxa o resultado do d20. Errado.'],
      ['b_corvo','Corvo Anotador','🐦‍⬛','u','Guarda segredos e miçangas.'],['b_aranha','Tecelã de Pistas','🕷️','u','Liga tudo com fio vermelho.'],['b_peixe','Peixe Abissal','🐡','u','Brilha quando há porta secreta.'],
      ['b_lobo','Lobo de Neblina','🐺','r','Uiva sem som nenhum.'],['b_serpente','Serpente do Ciclo','🐍','r','Morde o próprio Elemento.'],['b_cervo','Cervo de Raízes','🦌','e','A floresta anda junto.'],['b_dragao','Dragão de Bolso','🐉','m','Pequeno só por educação.']],
    arqueo:[['a_caco','Caco de Cerâmica','🏺','c','Faltam só 4 mil pedaços.'],['a_pergaminho','Pergaminho Roído','📜','c','O final foi um lanche.'],['a_ponta','Ponta de Obsidiana','🔻','c','Corta até o silêncio.'],
      ['a_lampiao','Lampião de Latão','🏮','u','Ilumina o que já passou.'],['a_tabuleta','Tabuleta Cuneiforme','🧱','u','É uma lista de compras sagrada.'],['a_amuleto','Amuleto Escaravelho','🪲','u','Vibra perto de tumbas.'],
      ['a_estatua','Gato de Basalto','🗿','r','Jura que é um autorretrato.'],['a_astrolabio','Astrolábio Torto','🧿','r','Mede estrelas que sumiram.'],['a_sarcofago','Sarcófago de Brinquedo','⚱️','e','Alguém bate por dentro.'],['a_calice','Cálice do Primeiro Ritual','🏆','m','Nunca está vazio por completo.']],
    retro:[['r_voo','Cartucho: Voo do Véu','🦇','c','Sopre antes de usar.'],['r_salto','Cartucho: Salto Astral','⬆️','c','Fase 3 nunca salva.'],['r_blast','Cartucho: Block Blast','🧱','c','Etiqueta escrita à mão.'],
      ['r_eco','Cartucho: Eco','🧠','u','Repete a própria música.'],['r_uno','Cartucho: UNO Astral','🃏','u','Vem com carta escondida.'],['r_volley','Cartucho: Volley','🏐','u','Areia dentro do plástico.'],
      ['r_doom','Cartucho: Colapso','💀','r','Aviso ignorado por todos.'],['r_rinha','Cartucho: Rinha','🥊','r','O botão A está gasto.'],['r_dourado','Cartucho Dourado','📀','e','Edição de torneio.'],['r_proto','Protótipo Zero','👾','m','O jogo que joga você.']],
    selos:[['s_nat','Selo da Natureza','🍃','c','Cresce no escuro do bolso.'],['s_fe','Selo da Fé','✨','c','Aquece a mão de quem crê.'],['s_ine','Selo da Inexistência','⚫','c','Às vezes não está lá.'],
      ['s_ilu','Selo da Ilusão','🌀','u','Muda de desenho sozinho.'],['s_ver','Selo da Verdade','🔎','u','Não cola em mentira.'],['s_sol','Selo do Sol','☀️','u','Sub-Elemento que queima sem fogo.'],
      ['s_desr','Selo da Desrealização','🫧','r','O mundo fica de papel.'],['s_pof','Selo da Pofenia','🥀','r','Cheira a lembrança.'],['s_meta','Selo da Metáfora','🪞','e','Significa exatamente outra coisa.'],['s_ciclo','Selo do Ciclo','♾️','m','Cinco Elementos, uma volta.']],
    memorias:[['m_filhote','Filhote Pensado','🐣','c','O primeiro miado de uma Tulpa.'],['m_caixa','A Caixa Perfeita','📦','c','Ele morou ali três semanas.'],['m_sono','Cochilo no Mapa','💤','c','Em cima do token do chefe.'],
      ['m_gravata','A Gravata Aposentada','👔','u','Ele não fala sobre isso.'],['m_petisco','Primeiro Petisco','🍤','u','Mudou tudo.'],['m_banho','O Grande Banho','🛁','u','Nunca foi perdoado.'],
      ['m_festa','Festa do Estágio 10','🎉','r','Teve bolo de Essência.'],['m_amigo','Visita de um Amigo','🤝','r','Dois ronrons no mesmo quarto.'],['m_20','O 20 que Salvou','🎲','e','Contado em toda sessão.'],['m_origem','Lembrança de Origem','🌠','m','Quem pensou nele primeiro.']],
  };
  CARDS30.forEach(c=>{c.set=c.set||'classico'});
  Object.entries(NEW).forEach(([set,list])=>list.forEach(([id,n,ico,r,d])=>{if(!CARDS30.some(c=>c.id===id))CARDS30.push({id,n,ico,r,d,set})}));

  /* raridades: chance na cápsula e valor de venda (a venda média paga menos que a metade da cápsula) */
  const RORD=['c','u','r','e','m'];
  Object.assign(RAR30,{c:{n:'Comum',w:50,sell:5},u:{n:'Incomum',w:27,sell:9},r:{n:'Raro',w:15,sell:16},e:{n:'Épico',w:6,sell:35},m:{n:'Mítico',w:2,sell:90}});
  const PACK=60,PACKN=3;
  const cardOf=id=>CARDS30.find(c=>c.id===id)||null;
  const setCards=k=>CARDS30.filter(c=>c.set===k);
  const count=(x,id)=>Math.max(0,Math.floor(Number(x.cards[id])||0));
  const distinct=x=>CARDS30.filter(c=>count(x,c.id)>0).length;
  const escrowed=(x,id)=>Object.values(x.esc||{}).filter(e=>e&&e.card===id).length;
  const ownsSet=(x,k)=>setCards(k).every(c=>count(x,c.id)>0);

  function roll(set,min){
    const lo=Math.max(0,RORD.indexOf(min||'c')),pool=set?setCards(set):CARDS30;
    const R=RORD.slice(lo).filter(r=>pool.some(c=>c.r===r)),tot=R.reduce((a,r)=>a+RAR30[r].w,0);
    let k=Math.random()*tot,rar=R[0];for(const r of R){if(k<RAR30[r].w){rar=r;break}k-=RAR30[r].w}
    const list=pool.filter(c=>c.r===rar);return list[Math.floor(Math.random()*list.length)];
  }
  /* entrega uma carta (dentro de uma transação) */
  function give(x,c){const had=count(x,c.id)>0;x.cards[c.id]=count(x,c.id)+1;return{c,dup:had,back:0}}
  /* prêmios que dependem do que está no álbum: uma vez só cada um */
  function awards(){
    const x=x30(),msgs=[];x.setDone={...(x.setDone||{})};
    SETS.forEach(s=>{if(x.setDone[s.k]||!ownsSet(x,s.k))return;
      x.setDone[s.k]=Date.now();PET.coins+=s.bonus;PET.st.earned=(PET.st.earned||0)+s.bonus;x.packs=(Number(x.packs)||0)+1;x.mv.own['tf_'+s.k]=1;x.mv.on['tf_'+s.k]=1;
      msgs.push(`📒 Conjunto completo: ${s.n}! +${s.bonus} Óbolos, 1 pacote grátis e a taça no quarto.`)});
    if(distinct(x)>=20&&!x.cos.own.tt.colecao){x.cos.own.tt.colecao=1;msgs.push('🏅 Título liberado: Colecionador do Véu')}
    return msgs;
  }
  const after=msgs=>{(msgs||[]).forEach((m,i)=>setTimeout(()=>{toast(m);fx5('mgWin');petReact20('party',2400)},i*500));try{T3.o7Check?.()}catch(e){}};

  /* ---------- cápsula (1 carta) e pacote (3 cartas) ---------- */
  openCap30=async function(){
    let r=null,msgs=[],lack=0;
    await petTx20(()=>{const x=x30();if(PET.coins<CAP30){lack=CAP30-PET.coins;return false}
      PET.coins-=CAP30;x.caps++;r=give(x,roll());msgs=awards()});
    if(lack){toast(`🪙 Faltam ${lack} Óbolos para uma cápsula.`);fx5('error');return null}
    if(r){progress30('caps');after(msgs)}
    return r;
  };
  T3.cap30=openCap30;
  /* set = conjunto escolhido; free = gasta um pacote grátis. A terceira carta é Incomum ou melhor. */
  async function openPack(set,free){
    if(!SETS.some(s=>s.k===set))return null;
    let out=null,msgs=[],why='';
    await petTx20(()=>{const x=x30();
      if(free){if(!(Number(x.packs)>0)){why='Você não tem pacote grátis agora.';return false}x.packs-=1}
      else{if(PET.coins<PACK){why=`🪙 Faltam ${PACK-PET.coins} Óbolos para um pacote.`;return false}PET.coins-=PACK}
      x.packsOpen=(Number(x.packsOpen)||0)+1;
      out=Array.from({length:PACKN},(_,i)=>give(x,roll(set,i===PACKN-1?'u':'c')));msgs=awards()});
    if(why){toast(why);fx5('error');return null}
    if(out){progress30('caps');after(msgs)}
    return out;
  }
  /* ---------- venda ---------- */
  async function sell(id,n=1){
    const c=cardOf(id);if(!c)return 0;let got=0,sold=0;
    await petTx20(()=>{const x=x30(),q=Math.min(count(x,id),Math.max(1,Math.floor(n)));if(!q)return false;
      x.cards[id]=count(x,id)-q;if(!x.cards[id])delete x.cards[id];got=q*RAR30[c.r].sell;sold=q;PET.coins+=got;PET.st.earned=(PET.st.earned||0)+got;x.sold=(Number(x.sold)||0)+q});
    if(sold){fx5('coin20');progress30('sell',{n:sold});after([])}
    return got;
  }
  const dupInfo=x=>CARDS30.reduce((a,c)=>{const extra=Math.max(0,count(x,c.id)-1);a.n+=extra;a.v+=extra*RAR30[c.r].sell;return a},{n:0,v:0});
  async function sellDups(){
    let n=0,v=0;
    await petTx20(()=>{const x=x30();CARDS30.forEach(c=>{const extra=count(x,c.id)-1;if(extra<1)return;x.cards[c.id]=1;n+=extra;v+=extra*RAR30[c.r].sell});
      if(!n)return false;PET.coins+=v;PET.st.earned=(PET.st.earned||0)+v;x.sold=(Number(x.sold)||0)+n});
    if(n){fx5('coin20');progress30('sell',{n});after([])}
    return{n,v};
  }

  /* ---------- telas ---------- */
  const UI={set:'all',sel:'',arm:'',armT:0,opening:false,pset:'veu'};
  const cardHtml=(c,n,extra='')=>`<div class="x30-card big r-${c.r} reveal"><span class="x30-cico" aria-hidden="true">${c.ico}</span><b>${esc(c.n)}</b><span class="x30-rar">${RAR30[c.r].n}</span><span class="sub">${esc(c.d)}</span>${extra}</div>`;
  const newTag=r=>r.dup?'<span class="sub">Repetida: dá para vender ou trocar.</span>':'<span class="x30-new">Nova no álbum!</span>';
  /* confirmar em dois toques */
  function armed(key){
    if(UI.arm===key){UI.arm='';clearTimeout(UI.armT);return true}
    UI.arm=key;clearTimeout(UI.armT);UI.armT=setTimeout(()=>{UI.arm='';if(PS20.tab==='gacha'&&PS30.gtab==='alb')repaint()},4500);return false;
  }
  function repaint(focus){
    if(!MG.open||MG.view!=='pet'||PS20.tab!=='gacha')return;
    const m=$('mgMain'),top=m?m.scrollTop:0;petRender20();if(m)m.scrollTop=top;
    if(focus)document.querySelector(focus)?.focus({preventScroll:true});
  }
  function machine(g){
    g.innerHTML=`<div class="x30-mach"><div class="x30-capsule" id="x30cap" aria-hidden="true">🥚</div><p>Cada cápsula custa <b>🪙 ${CAP30}</b> e traz 1 figurinha de qualquer conjunto.<br><span class="sub">Chances: ${RORD.map(r=>`${RAR30[r].n} ${RAR30[r].w}%`).join(', ')}.</span></p><button type="button" class="btn primary" id="x30open">Girar a máquina · 🪙 ${CAP30}</button><div id="x30res" aria-live="polite"></div></div>`;
    $('x30open').onclick=async()=>{if(UI.opening)return;UI.opening=true;const r=await openCap30();if(!r){UI.opening=false;return}
      const cap=$('x30cap');if(cap){cap.classList.add('shake');fx5('activate')}
      setTimeout(()=>{UI.opening=false;const res=$('x30res');if(!res)return;cap.classList.remove('shake');cap.textContent='✨';res.innerHTML=cardHtml(r.c,1,newTag(r));fx5(r.c.r==='m'||r.c.r==='e'?'mgWin':'confirm');if(r.c.r==='m')try{T3.perseusAnim?.react('win')}catch(e){}tabLabel()},reduce30()?40:900)};
  }
  function packs(g){
    const x=x30(),free=Number(x.packs)||0;
    g.innerHTML=`<div class="o7-packs"><p class="pt-hint">Cada pacote traz <b>${PACKN} figurinhas de um conjunto</b>, a última Incomum ou melhor. Preço: <b>🪙 ${PACK}</b>.${free?` Você tem <b>${free} ${free===1?'pacote grátis':'pacotes grátis'}</b>.`:' Login diário e missões dão pacotes grátis.'}</p>
      <div class="o7-sets" role="radiogroup" aria-label="Conjunto do pacote">${SETS.map(s=>{const L=setCards(s.k),h=L.filter(c=>count(x,c.id)).length;return`<button type="button" role="radio" aria-checked="${UI.pset===s.k}" class="o7-set${UI.pset===s.k?' on':''}" data-pset="${s.k}"><span aria-hidden="true">${s.ico}</span><b>${esc(s.n)}</b><small>${h} de ${L.length}</small></button>`}).join('')}</div>
      <div class="o7-row">${free?`<button type="button" class="btn primary" data-pack="free">Abrir pacote grátis (${free})</button>`:''}<button type="button" class="btn ${free?'small':'primary'}" data-pack="buy">Comprar e abrir · 🪙 ${PACK}</button></div><div class="o7-reveal" id="o7res" aria-live="polite"></div></div>`;
    $$('[data-pset]',g).forEach(b=>b.onclick=()=>{UI.pset=b.dataset.pset;repaint(`[data-pset="${UI.pset}"]`)});
    $$('[data-pack]',g).forEach(b=>b.onclick=async()=>{if(UI.opening)return;UI.opening=true;$$('[data-pack]',g).forEach(q=>q.disabled=true);
      const kind=b.dataset.pack,out=await openPack(UI.pset,kind==='free');UI.opening=false;
      if(!out){repaint();return}
      repaint(`[data-pack="${(Number(x30().packs)||0)&&kind==='free'?'free':'buy'}"]`);const res=$('o7res');if(res)res.innerHTML=out.map(r=>cardHtml(r.c,1,newTag(r))).join('');fx5(out.some(r=>r.c.r==='m'||r.c.r==='e')?'mgWin':'confirm');if(out.some(r=>r.c.r==='m'))petReact20('party',2400)});
  }
  function album(g){
    const x=x30(),D=dupInfo(x),list=CARDS30.filter(c=>UI.set==='all'||c.set===UI.set),sel=cardOf(UI.sel),n=sel?count(x,sel.id):0,es=sel?escrowed(x,sel.id):0;
    const S=SETS.find(s=>s.k===UI.set);
    g.innerHTML=`<div class="o7-album"><div class="o7-row"><p class="pt-hint">Repetidas ficam no álbum: venda por Óbolos ou troque com os amigos. Venda: ${RORD.map(r=>`${RAR30[r].n} ${RAR30[r].sell}`).join(' · ')}.</p>
        <button type="button" class="btn small ${D.n?'primary':''}" id="o7dups" ${D.n?'':'disabled'}>${UI.arm==='dups'?`Confirmar: vender ${D.n} por 🪙 ${D.v}`:D.n?`Vender Repetidos (${D.n}) · 🪙 ${D.v}`:'Vender Repetidos'}</button></div>
      <div class="pt-filt" role="group" aria-label="Conjunto">${[{k:'all',n:'Todos',ico:'📚'},...SETS].map(s=>{const L=s.k==='all'?CARDS30:setCards(s.k),h=L.filter(c=>count(x,c.id)).length;return`<button type="button" class="pt-chip${UI.set===s.k?' on':''}" aria-pressed="${UI.set===s.k}" data-aset="${s.k}">${s.ico} ${esc(s.n)} ${h}/${L.length}</button>`}).join('')}</div>
      ${S?`<p class="o7-bonus">${x.setDone?.[S.k]?'✔ Conjunto completo: prêmio já recebido.':`Complete as ${setCards(S.k).length} para ganhar 🪙 ${S.bonus}, 1 pacote grátis e uma taça no quarto.`}</p>`:''}
      ${sel&&n+es?`<div class="o7-detail r-${sel.r}" aria-live="polite"><span class="x30-cico" aria-hidden="true">${sel.ico}</span><div class="pt-itx"><b>${esc(sel.n)}</b><span class="sub">${RAR30[sel.r].n} · ${n} no álbum${es?` · ${es} reservada em troca`:''}</span><span class="sub">${esc(sel.d)}</span></div>
        <div class="o7-btns">${n?`<button type="button" class="btn small primary" data-sell="${sel.id}">${UI.arm==='s:'+sel.id?'Confirmar: é a última':`Vender 1 · 🪙 ${RAR30[sel.r].sell}`}</button>`:''}${n&&T3.soc?.canTrade?.()?`<button type="button" class="btn small" data-offer="${sel.id}">Oferecer em troca</button>`:''}</div></div>`:'<p class="sub">Toque numa figurinha sua para ver, vender ou oferecer em troca.</p>'}
      <ul class="x30-album">${list.map(c=>{const q=count(x,c.id),e=escrowed(x,c.id),have=q+e>0;return`<li class="x30-card r-${c.r}${have?'':' lock'}${UI.sel===c.id?' on':''}"><button type="button" data-card="${c.id}" ${have?'':'disabled'} aria-pressed="${UI.sel===c.id}"><span class="x30-cico" aria-hidden="true">${have?c.ico:'?'}</span><b>${have?esc(c.n):'???'}</b><span class="x30-rar">${RAR30[c.r].n}${q>1?' · x'+q:''}${e?' · em troca':''}</span></button></li>`}).join('')}</ul></div>`;
    $$('[data-aset]',g).forEach(b=>b.onclick=()=>{UI.set=b.dataset.aset;UI.sel='';repaint(`[data-aset="${UI.set}"]`)});
    $$('[data-card]',g).forEach(b=>b.onclick=()=>{UI.sel=b.dataset.card;UI.arm='';repaint(`[data-card="${UI.sel}"]`)});
    const d=$('o7dups');d.onclick=async()=>{if(!armed('dups')){repaint('#o7dups');return}d.disabled=true;const r=await sellDups();if(r.n)toast(`🪙 Vendidas ${r.n} repetidas por ${r.v} Óbolos.`);repaint()};
    $$('[data-sell]',g).forEach(b=>b.onclick=async()=>{const id=b.dataset.sell;if(count(x30(),id)<=1&&!armed('s:'+id)){repaint(`[data-sell="${id}"]`);return}
      b.disabled=true;const v=await sell(id,1);if(v)toast(`🪙 +${v} Óbolos.`);repaint(count(x30(),id)?`[data-sell="${id}"]`:'')});
    $$('[data-offer]',g).forEach(b=>b.onclick=()=>{T3.soc.offer(b.dataset.offer);PS30.gtab='trade';repaint('[data-g30="trade"]')});
  }
  const subTabs=()=>{const x=x30(),free=Number(x.packs)||0,inc=T3.soc?.incoming?.().length||0;
    return[['cap','🎰 Máquina'],['pack',`🎁 Pacotes${free?' ('+free+')':''}`],['alb',`📒 Álbum ${distinct(x)}/${CARDS30.length}`],['trade',`🔁 Trocas${inc?' ('+inc+')':''}`]]};
  const tabLabel=()=>subTabs().forEach(([k,l])=>{const b=document.querySelector(`[data-g30="${k}"]`);if(b&&b.textContent!==l)b.textContent=l});
  gachaTab30=function(body){
    if(!subTabs().some(([k])=>k===PS30.gtab))PS30.gtab='cap';
    body.innerHTML=`<div class="x30"><div class="x30-sub" role="tablist" aria-label="Colecionáveis">${subTabs().map(([k,l])=>`<button type="button" role="tab" class="pt-tab${PS30.gtab===k?' on':''}" aria-selected="${PS30.gtab===k}" data-g30="${k}">${l}</button>`).join('')}</div><div id="x30g"></div></div>`;
    $$('[data-g30]',body).forEach(b=>b.onclick=()=>{PS30.gtab=b.dataset.g30;UI.arm='';petRender20();document.querySelector(`[data-g30="${PS30.gtab}"]`)?.focus()});
    const g=$('x30g');
    if(PS30.gtab==='alb')album(g);else if(PS30.gtab==='pack')packs(g);
    else if(PS30.gtab==='trade'){if(T3.soc?.tradesView)T3.soc.tradesView(g);else g.innerHTML='<p class="empty">As trocas não carregaram. Recarregue a página.</p>'}
    else machine(g);
  };
  T3.col={sets:SETS,cards:()=>CARDS30,card:cardOf,setCards,count,distinct,roll,openPack,sell,sellDups,dupInfo,awards,after,PACK,order:RORD,tabLabel,ui:UI};
})();
