/* ==========================================================================
   TULPA RPG · Portal e Central da campanha
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.central.
   - Portal: a forma-pensamento nasce do nome ou e-mail escrito na capa.
   - Central (#centralPanel): o grupo, o que falta antes de jogar, a última
     sessão (só o Mestre) e a Bancada. Só lê o que o site já carregou: nada é
     gravado e nenhum número de regra mora aqui. Bloco sem dado não aparece.
   Mora na mesma tela das Fichas; body.cp-fichas (js/60b) diz qual se vê.
   ========================================================================== */
(function(){
  'use strict';
  if(T3.central)return;
  const $c=id=>document.getElementById(id);
  const NOME={fe:'Fé',nat:'Natureza',inx:'Inexistência',ilu:'Ilusão',ver:'Verdade'};
  const COR={'Fé':'fe','Natureza':'nat','Inexistência':'inx','Ilusão':'ilu','Verdade':'ver'};
  const gm=()=>{try{return !!camp3()&&isGM6()}catch(e){return false}};
  const avOk=v=>/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(v||'');
  const frase=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l[l.length-1];
  const clica=id=>{const b=document.querySelector('#appRail60 [data-id="'+id+'"]');if(b)b.click()};

  /* ---------- capa ---------- */
  let forma='';
  function pintaForma(){
    const caixa=$c('pForma');if(!caixa)return;
    const nome=$c('tulpaAuthName'),mail=$c('tulpaAuthEmail');
    const t=((nome&&!nome.closest('[hidden]')&&nome.value.trim())||(mail?mail.value.trim().split('@')[0]:'')||'Tulpa').slice(0,40);
    if(t===forma)return;forma=t;
    const s=Forma.texto(t);caixa.innerHTML=s;
    const usadas=[...new Set([...s.matchAll(/--h-([a-z]+)/g)].map(m=>m[1]))];
    $c('pFormaNome').textContent=t;
    $c('pFormaTintas').innerHTML=usadas.map(k=>'<span class="u-leg"><i class="u-am" style="--t:var(--h-'+k+')"></i>'+NOME[k]+'</span>').join('');
    document.querySelectorAll('.p-chave [data-c]').forEach(li=>li.classList.toggle('on',usadas.includes(li.dataset.c)));
  }
  {
    let t=0;const depois=()=>{clearTimeout(t);t=setTimeout(pintaForma,120)};
    const f=$c('loginFields');if(f)f.addEventListener('input',e=>{if(e.target.type!=='password'&&e.target.id!=='tulpaAuthPassword')depois()});
    ['pAbaEntrar','pAbaCriar'].forEach(id=>{const b=$c(id);if(b)b.addEventListener('click',depois)});
    pintaForma();
  }

  /* ---------- aviso único da troca de aparência ---------- */
  function avisoPele(){
    const velho=$c('peleAviso');
    if(!prefs.peleAviso||prefs.theme!=='ae:chave'){if(velho)velho.remove();return}
    if(velho)return;
    const wrap=document.querySelector('#portal .portal-wrap');if(!wrap)return;
    const d=document.createElement('div');d.id='peleAviso';d.className='u-tom2';d.setAttribute('role','status');
    d.innerHTML='<span>O site mudou de aparência. A antiga continua na galeria, em Aparência.</span><span class="u-ferr"><button type="button" class="u-btn" data-v="light">Voltar ao Pergaminho</button><button type="button" class="u-btn" data-v="">Ficar com a nova</button></span>';
    d.onclick=e=>{const b=e.target.closest('button');if(!b)return;delete prefs.peleAviso;if(b.dataset.v)prefs.theme=b.dataset.v;savePrefs();if(b.dataset.v)T3.applyPrefs();d.remove()};
    wrap.insertBefore(d,wrap.firstChild);
  }

  /* ---------- central ---------- */
  const estados=d=>(d.statuses||[]).map(s=>STATUS_BY_ID[s&&s.id||s]).filter(Boolean);
  /* o estado leva a tinta do que ele ameaça */
  const tinta=s=>s.dot||s.id==='morto'||s.id==='morrendo'?'var(--c-vital)':s.id==='almavazia'?'var(--c-essencia)':'var(--c-lucidez)';
  const minha=ch=>ch.ownerId===uid3();
  const doMestre=ch=>{const c=camp3();return !ch.ownerId||ch.ownerId===c.createdBy};
  function grupo(){
    const g=gm();
    return chars3().filter(ch=>!ch.npcLite&&!doMestre(ch)&&(g||minha(ch)||inScene(ch)))
      .sort((a,b)=>(minha(b)&&!g)-(minha(a)&&!g));
  }
  /* no celular o desenho fica pequeno: o selo, cheio, se lê melhor que a prancha */
  const mqCel=window.matchMedia('(max-width:860px)');
  const desenho=(d,luc)=>mqCel.matches?Forma.selo(d):Forma.prancha(d,{lucMax:luc});
  function pessoa(ch){
    const g=gm(),d=dOf6(ch)||{},abre=g||minha(ch),oculto=!!d.hideStats&&!abre,mx=dmax(d),nome=nm(ch),foto=avOk(d.avatar)?d.avatar:avOk(d.tokenAvatar)?d.tokenAvatar:'';
    const pr=M6.live&&M6.present&&M6.present[ch.ownerId];
    const med=(rot,v,n,t)=>{v=Math.max(0,Number(v)||0);n=Math.max(1,Number(n)||1);return'<div class="u-mlin"><span>'+rot+'</span><i class="u-medidor" style="--v:'+Math.min(v,n)+';--n:'+n+';--t:var(--c-'+t+')"></i><b>'+v+'/'+n+'</b></div>'};
    const el=COR[d.baseElement],est=oculto?[]:estados(d);
    return'<article class="cp-pess"><div class="cp-fig'+(foto?' foto':'')+'">'+(foto?'<img alt="" src="'+foto+'">':desenho(oculto?{name:d.name,hideStats:true}:d,mx.luc))+'</div>'+
      '<h3>'+(abre?'<button type="button" data-ficha="'+esc(ch.id)+'">'+esc(nome)+'</button>':esc(nome))+'</h3>'+
      '<p class="cp-dados"><span>'+(minha(ch)&&!g?'Seu personagem':esc(ch.ownerLabel||'Jogador'))+'</span><span>Estágio '+(Number(d.stage)||1)+'</span>'+(el&&!oculto?'<span class="u-leg"><i class="u-am" style="--t:var(--h-'+el+')"></i>'+esc(d.baseElement)+'</span>':'')+(pr?'<span>Conectado agora</span>':'')+'</p>'+
      (oculto?'<p class="u-mut">Recursos ocultos</p>':'<div class="u-pilha">'+med('Vital',d.vital,mx.vt,'vital')+med('Essência',d.essence,mx.es,'essencia')+med('Lucidez',d.lucidity,mx.luc,'lucidez')+'</div>')+
      (est.length?'<div class="cp-est">'+est.slice(0,4).map(s=>'<span class="u-estado" style="--t:'+tinta(s)+'">'+esc(s.name)+'</span>').join('')+(est.length>4?'<span class="u-mut">e mais '+(est.length-4)+'</span>':'')+'</div>':'')+'</article>';
  }
  function pendencias(lista){
    const g=gm(),c=camp3(),out=[],add=(t,x,b,at)=>out.push({t:t,x:x,b:b,at:at});
    if(c.combat&&c.combat.active)add('Há um combate em andamento','Rodada '+(c.combat.round||1),'Ir para a Mesa','data-ir="mesa"');
    if(g){
      const donos=new Set(chars3().map(x=>x.ownerId)),jog=(c.members||[]).filter(m=>m.user_id!==c.createdBy&&m.role!=='master');
      const sem=jog.filter(m=>!donos.has(m.user_id)).length;
      if(c.members&&!jog.length)add('Nenhum jogador entrou ainda','Mande o código da campanha: '+(c.code||''),'Copiar código','data-copia="1"');
      if(sem)add(sem===1?'Um jogador está sem ficha':sem+' jogadores estão sem ficha','Eles podem criar a própria, ou você cria por eles','Nova ficha','data-nova="1"');
    }else if(!lista.some(minha))add('Você ainda não tem personagem aqui','A ficha guarda atributos, perícias e o que você carrega','Criar personagem','data-nova="1"');
    lista.filter(ch=>g||minha(ch)).forEach(ch=>{
      if(!ch._sheetAvailable)return;
      const d=dOf6(ch),nome=g?nm(ch):'Você',bt='data-ficha="'+esc(ch.id)+'"',est=estados(d).map(s=>s.name);
      if((Number(d.vital)||0)<=0)add(nome+' está sem Vital','Trate antes da próxima cena','Abrir ficha',bt);
      if(est.length)add(nome+' continua com '+(est.length===1?'um estado':est.length+' estados'),frase(est.slice(0,3))+(est.length>3?' e outros':''),'Abrir ficha',bt);
      if(!d.vocation)add(nome+' não escolheu a Vocação','Ela define perícias e talentos','Abrir ficha',bt);
    });
    if(g&&M6.live&&M6.state&&!M6.state.map)add('A Mesa está sem mapa','Dá para jogar na grade padrão ou enviar uma imagem','Abrir a Mesa','data-ir="mesa"');
    return out.slice(0,6);
  }
  const blocoPend=l=>l.length?'<section><div class="u-cab"><h2>'+(gm()?'Antes de começar':'Com você')+'</h2></div><ul class="u-lista">'+l.map(p=>'<li><span class="u-tx"><b>'+esc(p.t)+'</b><span class="u-mut">'+esc(p.x)+'</span></span><button type="button" class="u-btn" '+p.at+'>'+esc(p.b)+'</button></li>').join('')+'</ul></section>':'';
  function blocoSessao(){
    if(!gm()||!T3.sessao)return'';
    const l=T3.sessao.list();if(!l.length)return'';
    const hora=e=>new Date(e.at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
    return'<section class="u-via"><div class="u-cab"><h2>Últimos registros</h2><span class="u-mut">Só você vê</span></div><ul class="u-lista">'+l.slice(-5).reverse().map(e=>'<li><span class="u-tx">'+esc(e.t)+'<span class="u-mut cp-quando">'+hora(e)+'</span></span></li>').join('')+'</ul><button type="button" class="u-btn" data-diario="1">Abrir o diário</button></section>';
  }
  function blocoBancada(){
    let l=[];try{l=T3.bancada.list('shared')}catch(e){}
    const topo=l.slice().sort((a,b)=>(b.upd||b.at||0)-(a.upd||a.at||0)).slice(0,4);
    return'<section><div class="u-cab"><h2>Bancada</h2><button type="button" class="u-btn u-dir" data-ir="bancada">Abrir</button></div>'+
      (topo.length?'<ul class="u-lista">'+topo.map(d=>'<li><button type="button" class="cp-doc" data-doc="'+esc(d.id)+'"><b>'+esc(d.title||'Sem título')+'</b><span class="u-mut">'+esc(d.code||'')+(d.byName?' · '+esc(d.byName):'')+'</span></button></li>').join('')+'</ul>'
        :'<p class="u-mut">'+(gm()?'Nenhum documento ainda. O que você entregar aos jogadores aparece aqui.':'Nenhum documento ainda. Pistas que o grupo registrar aparecem aqui.')+'</p>')+'</section>';
  }
  let ultimo='',lido='';
  const visivel=()=>{try{return viewKey()==='hub:chars'&&!document.body.classList.contains('cp-fichas')}catch(e){return false}};
  function render(){
    avisoPele();
    const box=$c('centralPanel'),c=camp3();if(!box||!c||!visivel())return;
    const g=gm(),carregou=M6.campId===c.id||(c.characters||[]).length>0,lista=grupo(),npcs=g?chars3().filter(x=>!x.npcLite&&doMestre(x)).length:0;
    const html=!carregou?'<p class="u-mut" role="status">Carregando a campanha…</p>':
      '<div class="cp-acoes u-fundo"><button type="button" class="u-btn pri gr" data-ir="mesa">Entrar na Mesa</button><button type="button" class="u-btn" data-nova="1">Nova ficha</button>'+(g&&c.code?'<button type="button" class="u-btn" data-copia="1">Convidar: copiar o código '+esc(c.code)+'</button>':'')+'</div>'+
      (lista.length?'<section class="u-tom1 cp-gente" aria-label="O grupo">'+lista.map(pessoa).join('')+'</section>':'')+
      (npcs?'<p class="cp-npcs u-fundo"><button type="button" class="u-btn nu" data-ir="fichas">'+(npcs===1?'Ver a ficha do Mestre':'Ver as '+npcs+' fichas do Mestre')+'</button></p>':'')+
      '<div class="cp-baixo u-fundo">'+blocoPend(pendencias(lista))+blocoBancada()+blocoSessao()+'</div>';
    if(html!==ultimo||!box.firstChild){
      const f=document.activeElement,chave=f&&box.contains(f)?[...f.attributes].filter(a=>a.name.startsWith('data-')).map(a=>'['+a.name+'="'+CSS.escape(a.value)+'"]').join(''):'';
      ultimo=html;box.innerHTML=html;
      if(chave){const n=box.querySelector('button'+chave);if(n)n.focus({preventScroll:true})}
    }
    /* a primeira visita busca o que só carrega quando alguém pede */
    if(carregou&&M6.live&&lido!==c.id){
      lido=c.id;const de=c.id,volta=()=>{if(camp3()?.id===de)pede()};
      if(g&&T3.sessao)Promise.resolve(T3.sessao.load()).then(volta,()=>{});
      if(T3.bancada)Promise.resolve(T3.bancada.reload()).then(volta,()=>{});
    }
  }
  let fila=0;
  function pede(){if(fila)return;fila=requestAnimationFrame(()=>{fila=0;try{render()}catch(e){console.warn('[central]',e)}})}
  async function copia(){
    const c=camp3();if(!c||!c.code)return;
    try{await navigator.clipboard.writeText(c.code);toast('Código '+c.code+' copiado. O jogador cria a conta e o escreve em "Entrar em outra campanha".')}
    catch(e){toast('O código da campanha é '+c.code+'.')}
  }
  const alvo=$c('centralPanel');
  if(alvo)alvo.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;const s=b.dataset;
    if(s.ficha)loadCharacter(s.ficha);
    else if(s.ir)clica(s.ir);
    else if(s.nova)$c('newCharacter').click();
    else if(s.copia)copia();
    else if(s.diario)T3.escudo.open('diario');
    else if(s.doc&&T3.bancada)T3.bancada.show({scope:'shared',id:s.doc});
  });
  {const _r=renderCharacters;renderCharacters=function(){const o=_r.apply(this,arguments);pede();return o}}
  M6.hooks.layout.push(pede);
  window.addEventListener('tulpa:sync',pede);
  new MutationObserver(pede).observe($c('campaignHub'),{attributes:true,attributeFilter:['class']});
  new MutationObserver(pede).observe($c('portalDashboard'),{attributes:true,attributeFilter:['class']});
  if(mqCel.addEventListener)mqCel.addEventListener('change',pede);
  T3.central={render:pede};
})();
