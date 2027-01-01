/* TULPA · Motor de som por arquivos (folhas em assets/som). Publica T3.som.
   - Efeitos gravados e sintetizados fora do navegador, em oito folhas (nucleo, mesa, ritual,
     armas, cena, arcade, casa, vila), e quinze laços de música. O mapa e as folhas só são baixados no primeiro som depois
     de entrar numa campanha: a abertura do portal não busca nada.
   - fx5 (js/19) continua sendo a porta de entrada. Som sem arquivo, folha ainda baixando, aparelho sem
     rede ou formato recusado: toca a síntese antiga (S5), como sempre.
   - Tudo sai por A5.out: aba muda, volume e limitador continuam valendo. Som novo: acrescente o arquivo
     pelo montador e o nome em GERAL (ou em troca, por jogo, no mapa). Detalhes no ARQUITETURA.md. */
(function(){
  'use strict';
  const MAPA='mapa.9216531f.json';
  const BASE=new URL('../assets/som/',document.currentScript&&document.currentScript.src||location.href).href;
  const COFRE='tulpa-som-1',leve=(navigator.deviceMemory||8)<=2,pequeno=matchMedia('(max-width:860px)').matches;
  const VOZES=pequeno?12:20,SEGURA=['nucleo'],OCIO=180000;
  let M=null,mapaP=null,mapaErro=0,EXT='webm';

  /* nome antigo -> som novo: 'id' ou ['id',{n:variação,vol,alt}] */
  const GERAL={ui:'ui_toque',click:'ui_toque',perigo:'ui_perigo',confirm:'ui_confirma',error:'ui_erro',success:'ui_confirma',dice:'dado_mesa',crit:'dado_critico',fumble:'dado_falha',
    violent:'acerto_violento',dodge:'sopro_esquiva',block:'lamina_bloqueio',heal:'cura',turn:'turno_seu',round:'rodada',start:'combate_inicio',activate:'ficha_talento',learn:'aprende',
    dying:'morrendo',dead:'morte',collapse:'colapso',whisper:'sussurro',lucidez:'lucidez_cai',despertar:'despertar',obolos:'obolos',burn:'garrafa_fogo',granada:'explosao',
    meow:'gato_mia',purr:['gato_ronrona',{dur:1.8}],chomp:'gato_come',yawn:'vl_boceja',splash:'vl_agua',bubble:'jg_bolha',lamp:'interruptor',coin20:'moeda',buy20:'vl_loja',
    pageTurn:'papel_folha',doorOpen:['porta_madeira',{n:0}],doorClose:['porta_madeira',{n:1}],doorLocked:'porta_trancada',switchClick:'interruptor',torchClick:['interruptor',{alt:1.2}],power:'energia',
    hand:'mao',handBell:'mao',mping:'ping',achieve:'conquista',zonaAlerta:'alerta_inimigo',rlTick:'jg_relogio',rlFull:'sino_cena',k7Click:'fita_k7',
    sfx_porta:['porta_madeira',{n:1}],sfx_trovao:'trovao',sfx_radio:'estatica',sfx_coracao:'coracao',sfx_choque:'energia',sfx_emf:'jg_radar',sfx_sino:'sino_cena',
    mgJump:'jg_pulo',mgCoin:'jg_pega',mgBall:'bola',mgGo:['jg_contagem',{n:1}],arHit:'jg_golpe',arOrb:'jg_pega',arUp:'jg_poder',arHurt:'jg_dano',arBoss:'jg_supremo',btPing:'jg_radar',
    bkBeat:'coracao',bkBang:'tiro_escopeta',bkClick:['arma_mecanica',{n:1}],bkShell:['arma_mecanica',{n:0}],cjCer:'conquista',fqKey:'jg_tecla',fqSend:'estatica',fqOk:'jg_bom',fqNo:['estatica',{alt:.8}],
    siBlip:'jg_radar',siSwitch:'interruptor',siKnock:'madeira_bate',siDoor:'porta_trancada',siHit:'jg_dano',siStamp:'carimbo',siStatic:'estatica',trGo:['jg_contagem',{n:1}],trPonto:'jg_bom',trErro:'jg_dano',vtCard:'carta',vtPower:'jg_poder'};
  for(let i=0;i<8;i++)GERAL['bb'+i]=['jg_golpe',{n:Math.min(3,i>>1),vol:.6+.055*i}];
  /* dentro de uma partida, quando o jogo não diz outra coisa */
  const JOGO={activate:'jg_poder',confirm:'jg_bom',fumble:'jg_morte',round:'jg_fase',start:'jg_fase',turn:'jg_vez',hit:'jg_golpe',violent:'jg_supremo',crit:'jg_bom'};
  const ESPERA={jg_vitoria:1500,jg_derrota:1500,intervalo_abre:3000,intervalo_fecha:3000,combate_inicio:1500,conquista:700,despertar:4000,obolos:900,jg_supremo:350,sussurro:1500,vl_boceja:900,gato_ronrona:1200,jg_risco:160,passo_madeira:140};
  const PAR={Sol:['Fé','Natureza'],Desrealização:['Natureza','Inexistência'],Pofenia:['Inexistência','Ilusão'],Confabulação:['Ilusão','Verdade'],Metáfora:['Verdade','Fé']};
  const RITO={Fé:'ritual_fe',Natureza:'ritual_natureza',Inexistência:'ritual_inexistencia',Ilusão:'ritual_ilusao',Verdade:'ritual_verdade'};
  const CASA={chip:'ficha',tick:'cs_tique',up:'jg_sobe',win:'cs_premio',big:'cs_grande',lose:'cs_perde',boom:'jg_estoura',spin:'jg_gira',flip:'carta',click:'ui_toque',error:'ui_erro'};
  /* o mesmo pedido muda de som conforme o jogo da Casa */
  const CASAJ={roulette:{spin:'cs_giro'},dice:{spin:'dado_mesa'},keno:{flip:'jg_bom',tick:'jg_tecla'},mines:{up:'jg_bom'}};

  const muda=()=>!!(window.tulpaAbaMuda&&window.tulpaAbaMuda());
  const dentro=()=>{try{return !!camp3()}catch(e){return false}};
  const rede=()=>dentro()&&!muda();

  /* ---------- baixar ---------- */
  async function pega(nome){
    const url=BASE+nome;let c=null;
    try{c=await caches.open(COFRE);const r=await c.match(url);if(r)return r}catch(e){c=null}
    const r=await fetch(url);if(!r.ok)throw Error('som '+r.status+' '+nome);
    if(c)try{await c.put(url,r.clone())}catch(e){}
    return r;
  }
  function mapa(){
    if(M)return Promise.resolve(M);
    if(mapaP)return mapaP;
    if(!rede()||Date.now()-mapaErro<60000)return Promise.resolve(null);
    return mapaP=pega(MAPA).then(r=>r.json()).then(j=>{M=j;faxina();return j}).catch(e=>{mapaErro=Date.now();console.warn('[som] mapa',e);return null}).finally(()=>{mapaP=null});
  }
  /* arquivos de versões antigas saem do cofre */
  async function faxina(){
    try{const c=await caches.open(COFRE),vale=new Set([MAPA]);Object.values(M.folhas).concat(Object.values(M.lacos).map(l=>l[0])).forEach(n=>{vale.add(n+'.webm');vale.add(n+'.m4a')});
      for(const q of await c.keys())if(!vale.has(q.url.split('/').pop()))c.delete(q)}catch(e){}
  }
  const abre=(c,ab)=>new Promise((ok,no)=>{const p=c.decodeAudioData(ab,ok,no);if(p&&p.catch)p.catch(no)});
  async function baixa(nome){
    const c=actx();if(!c)throw Error('sem áudio');
    try{return await abre(c,await (await pega(nome+'.'+EXT)).arrayBuffer())}
    catch(e){if(EXT!=='webm'||/^som|fetch/i.test(e&&e.message||''))throw e;const b=await abre(c,await (await pega(nome+'.m4a')).arrayBuffer());EXT='m4a';return b}
  }

  /* ---------- folhas ---------- */
  const F={};let limpa=0;
  function pede(n){
    if(!M||!M.folhas[n])return;const f=F[n]||(F[n]={});f.uso=Date.now();
    if(f.buf||f.indo||f.erro&&Date.now()-f.erro<60000||!rede()||!vol5())return;
    f.indo=true;
    baixa(M.folhas[n]).then(b=>{
      /* um estalo marcado em 50 ms mostra quanto o codec atrasou o arquivo */
      const d=b.getChannelData(0),fim=Math.min(d.length,b.sampleRate*.25);let p=0,k=0;for(let i=0;i<fim;i++){const v=Math.abs(d[i]);if(v>p){p=v;k=i}}
      f.off=p>.2?k/b.sampleRate-.05:0;if(Math.abs(f.off)>.15)f.off=0;f.buf=b;f.uso=Date.now();
      if(!limpa&&!SEGURA.includes(n))limpa=setTimeout(solta,OCIO);
    }).catch(e=>{f.erro=Date.now();console.warn('[som] folha',n,e)}).finally(()=>{f.indo=false});
  }
  /* folha parada há três minutos sai da memória (continua no cofre do navegador) */
  function solta(nome){
    limpa=0;let sobra=false;
    for(const n in F){const f=F[n];if(!f.buf||SEGURA.includes(n))continue;if(nome===n||Date.now()-f.uso>=OCIO)f.buf=null;else sobra=true}
    if(sobra)limpa=setTimeout(solta,OCIO/2);
  }
  function pre(...ns){if(!rede()||!vol5())return;if(M)ns.forEach(pede);else mapa().then(m=>{if(m)ns.forEach(pede)})}

  /* ---------- barramentos ---------- */
  let B=null;const LUGAR={sala:[.5,.12],pedra:[1.5,.24],praca:[.35,.05],seco:[0,0]};let ondeE='';
  function bus(c){
    if(B&&B.c===c)return B;
    B={c};for(const k of['ui','jogo','mundo','musica']){B[k]=c.createGain();B[k].connect(A5.out)}
    B.ida=c.createGain();B.conv=null;B.mundo.connect(B.ida);ondeE='';return B;
  }
  function lugar(n){
    const c=A5.ctx;if(!c||!LUGAR[n]||n===ondeE)return;const b=bus(c),[t,g]=LUGAR[n];ondeE=n;
    try{b.ida.disconnect();b.conv&&b.conv.disconnect()}catch(e){}
    b.conv=null;if(!t||leve)return;
    const len=Math.floor(c.sampleRate*t),ir=c.createBuffer(2,len,c.sampleRate);
    for(let k=0;k<2;k++){const d=ir.getChannelData(k);let y=0;for(let i=0;i<len;i++){const s=i/len,a=.75-.6*s;y+=a*((Math.random()*2-1)-y);d[i]=y*Math.exp(-6.5*s)}}
    b.conv=c.createConvolver();b.conv.buffer=ir;b.ida.gain.value=g*2.2;b.ida.connect(b.conv);b.conv.connect(A5.out);
  }
  const ondeEstou=()=>{const b=document.body.classList;return b.contains('vila-on')?'praca':b.contains('mesa-view')?'pedra':'sala'};

  /* ---------- tocar ---------- */
  const VIVAS=[],ULT={},ALT={},FILA={};
  function fonte(id,s,n,c){
    const f=F[s.f];if(!f||!f.buf||f.buf.length<2){pede(s.f);return null}
    f.uso=Date.now();const [i,d,l]=s.t[n],q=c.createBufferSource();q.buffer=f.buf;
    /* som largo: o lado (L−R) vem gravado logo depois do meio e entra somado num canal e subtraído no outro */
    let w=null;if(l&&!leve){w=c.createBufferSource();w.buffer=f.buf}
    return{q,w,i:Math.max(0,i+f.off),l:l?Math.max(0,l+f.off):0,d};
  }
  function play(id,o={}){
    if(!vol5()||muda())return null;
    if(!M){mapa();pre('nucleo');return null}
    const s=M.sons[id];if(!s)return null;
    const c=actx();if(!c)return null;
    const ag=performance.now();
    if(ag-(ULT[id]||-1e9)<(ESPERA[id]||40))return MUDO;       /* repetição colada: engole, sem cair na síntese */
    const nt=s.t.length;let n=o.n;
    if(n==null){n=Math.floor(Math.random()*nt);if(nt>1&&n===ALT[id])n=(n+1)%nt}
    n=Math.min(nt-1,n);
    const r=fonte(id,s,n,c);if(!r)return null;
    ULT[id]=ag;ALT[id]=n;
    for(let i=VIVAS.length-1;i>=0;i--)if(VIVAS[i].fim<c.currentTime)VIVAS.splice(i,1);
    const meus=VIVAS.filter(v=>v.id===id);if(meus.length>=(o.max||3))meus[0].stop(.03);
    if(VIVAS.length>=VOZES)VIVAS[0].stop(.03);
    const b=bus(c),g=c.createGain(),t=c.currentTime+.005+(o.quando||0),alt=(o.alt||1)*(1+(Math.random()*2-1)*s.a);
    g.gain.value=(s.g.length?s.g[n]:s.g)*vol5()*(o.vol==null?1:o.vol)*Math.pow(10,-Math.random()*s.q/20);
    r.q.playbackRate.value=alt;r.q.connect(g);
    if(r.w){const m=c.createChannelMerger(2),x=c.createGain();x.gain.value=-1;r.w.playbackRate.value=alt;r.w.connect(m,0,0);r.w.connect(x);x.connect(m,0,1);m.connect(g)}
    let sai=g;if(o.pan&&c.createStereoPanner){sai=c.createStereoPanner();sai.pan.value=Math.max(-1,Math.min(1,o.pan));g.connect(sai)}
    if(s.b==='mundo')lugar(ondeEstou());
    sai.connect(o.dest||b[s.b]||b.jogo);
    const d=Math.min(r.d,o.dur||1e9);r.q.start(t,r.i,d);if(r.w)r.w.start(t,r.l,d);
    if(d<r.d){const f=t+d/alt;g.gain.setValueAtTime(g.gain.value,Math.max(t,f-.35));g.gain.linearRampToValueAtTime(0,f)}
    const v={id,fim:t+d/alt,stop(fd=.08){const x=c.currentTime;try{g.gain.cancelScheduledValues(x);g.gain.setTargetAtTime(0,x,fd/3);r.q.stop(x+fd+.02);if(r.w)r.w.stop(x+fd+.02)}catch(e){}const k=VIVAS.indexOf(v);if(k>=0)VIVAS.splice(k,1)}};
    r.q.onended=()=>{try{g.disconnect();if(sai!==g)sai.disconnect()}catch(e){}const k=VIVAS.indexOf(v);if(k>=0)VIVAS.splice(k,1)};
    VIVAS.push(v);TOTAL.n++;TOTAL.ult=id;return v;
  }
  const MUDO={stop(){}},TOTAL={n:0,ult:''};
  /* som contínuo (motor, ronronar): devolve {vol,alt,stop} ou null se a folha ainda não chegou */
  function laco(id,o={}){
    if(!vol5()||muda())return null;if(!M){pre('nucleo');return null}
    const s=M.sons[id],c=s&&actx();if(!c)return null;const r=fonte(id,s,0,c);if(!r)return null;
    const g=c.createGain(),q=r.q,base=(s.g.length?s.g[0]:s.g)*vol5(),t=c.currentTime;q.loop=true;q.loopStart=r.i;q.loopEnd=r.i+r.d;
    g.gain.value=0;g.gain.setTargetAtTime(base*(o.vol==null?1:o.vol),t,(o.fade||.2)/3);q.playbackRate.value=o.alt||1;q.connect(g);g.connect(o.dest||bus(c)[s.b]);q.start(t,r.i);
    const f=F[s.f];
    return{vol(v){f.uso=Date.now();g.gain.setTargetAtTime(base*v,c.currentTime,.05)},alt(v){q.playbackRate.setTargetAtTime(v,c.currentTime,.06)},stop(fd=.2){const x=c.currentTime;try{g.gain.cancelScheduledValues(x);g.gain.setTargetAtTime(0,x,fd/3);q.stop(x+fd+.05)}catch(e){}setTimeout(()=>{try{g.disconnect()}catch(e){}},fd*1000+200)}};
  }

  /* ---------- laços de música (Mesa, Vila e Arcade); quem toca é o js/60x e o js/60zh ---------- */
  const TR=new Map(),MAXTR=pequeno||leve?1:2;
  async function trilha(nome){
    const m=await mapa(),l=m&&m.lacos[nome];if(!l||(navigator.connection&&navigator.connection.saveData))return null;
    let p=TR.get(nome);
    if(p){TR.delete(nome);TR.set(nome,p)}
    else{
      p=baixa(l[0]).then(buf=>({buf,ini:l[1],fim:l[2],dur:l[2]-l[1],nome}));p.catch(()=>{TR.delete(nome)});TR.set(nome,p);
      while(TR.size>MAXTR)TR.delete(TR.keys().next().value);
    }
    try{const r=await p;p.pronta=r;return r}catch(e){console.warn('[som] laço',nome,e);return null}
  }
  /* já decodificada? devolve na hora, sem promessa */
  const trilhaPronta=n=>{const p=TR.get(n);return p&&p.pronta||null};
  const clima=j=>M&&M.clima[j]||null;

  /* ---------- fx5: nomes antigos -> arquivos ---------- */
  const emJogo=()=>{try{return typeof MG!=='undefined'&&MG.open&&MG.view==='game'&&MG.room?MG.room.g:''}catch(e){return''}};
  const pausa=()=>{try{return !!M6.state.pause?.on}catch(e){return false}};
  const lutando=()=>{try{return !!camp3()?.combat?.active}catch(e){return false}};
  const ARMA={k:'',t:0};
  function classe(w){
    if(!w)return'';const n=normTxt(String(w.name||'')+' '+(w.skill||'')+' '+(w.cat||''));
    if(/briga|soco|desarmado/.test(n))return'soco';if(/corpo a corpo|brancas/.test(n))return'lamina_golpe';
    if(/granada|explos|molotov|bomba/.test(n))return'';if(/espingard|escopeta|calibre 12/.test(n))return'tiro_escopeta';
    if(/\barco|besta|flecha/.test(n))return'arco';if(/arremesso/.test(n))return'erro_golpe';
    if(/fuzil|rifle|precis|sniper|metralhadora|carabina/.test(n))return'tiro_fuzil';return/disparo|pistola|revolver|fogo/.test(n)?'tiro_pistola':'';
  }
  let degrau=0,degrauT=0;
  function resolve(kind){
    const j=emJogo();
    if(j){const t=M.troca[j];if(t&&t[kind])return[t[kind]];if(JOGO[kind])return[JOGO[kind]]}
    else{
      if(kind==='round'){if(pausa())return['intervalo_abre'];if(!lutando())return['sistema_motivo']}
      if(kind==='hit')return[Date.now()-ARMA.t<60000&&ARMA.k==='lamina_golpe'?'lamina_golpe':'soco'];
    }
    const g=GERAL[kind];return g?Array.isArray(g)?g:[g]:M.sons[kind]?[kind]:null;   /* aceita também o id novo direto */
  }
  function troca(kind,el){
    if(!M){mapa();pre('nucleo');return false}
    if(kind==='cast'){
      const p=PAR[el]||[RITO[el]?el:'Fé'],a=play(RITO[p[0]]);if(!a)return false;
      if(p[1])play(RITO[p[1]],{quando:.12,vol:.63});return true;
    }
    if(lutando()&&!F.armas)pre('mesa','armas');
    if(kind==='activate'&&!emJogo()&&!F.ritual)pre('ritual');   /* quem usa talento costuma conjurar logo depois */
    /* fim de partida ou só um bom momento? o jogo decide logo depois de pedir o som */
    if((kind==='mgWin'||kind==='mgLose')){
      const w=kind==='mgWin';if(!F.arcade||!F.arcade.buf){pede('arcade');return false}
      if(!emJogo()||MG.over)return !!play(w?'jg_vitoria':'jg_derrota');
      const t=M.troca[emJogo()];if(t&&t[kind])return !!play(t[kind]);
      setTimeout(()=>play(MG.over?(w?'jg_vitoria':'jg_derrota'):w?'jg_fase':'jg_morte'),30);return true;
    }
    const r=resolve(kind);if(!r)return false;
    if(r[0]==='jg_pega'){                                     /* itens seguidos sobem a escala */
      const n=performance.now();if(n-(ULT.jg_pega||-1e9)<40)return true;degrau=n-degrauT<900?Math.min(degrau+1,7):0;degrauT=n;
      return !!play('jg_pega',{n:0,alt:[1,1.125,1.25,1.5,1.667,2,2.25,2.5][degrau]});
    }
    const v=play(r[0],r[1]);if(!v)return false;
    if(kind==='violent'&&!emJogo()&&v!==MUDO&&ARMA.k)play(ARMA.k==='lamina_golpe'?'lamina_golpe':'soco',{vol:.7});
    if(kind==='pageTurn'&&v!==MUDO)degrau=0;
    return true;
  }
  /* a folha dos rituais é grande: vem quando alguém abre os rituais, não antes */
  document.addEventListener('pointerdown',e=>{if(e.target.closest?.('[data-cast],[data-learn],[data-tab="ritual"],[data-tab="rituals"]'))pre('ritual')},{passive:true,capture:true});
  const _fx=fx5;
  fx5=function(kind='click',element=''){
    try{if(dentro()&&vol5()&&!muda()&&troca(kind,element))return}catch(e){console.warn('[som]',kind,e)}
    return _fx(kind,element);
  };
  window.tulpaFx5=fx5;window.tulpaFx=fx5;T3.fx=fx5;

  /* ---------- momentos que não tinham som ---------- */
  const T=T3.fxTela;
  if(T){
    const _d=T.despertar,_o=T.obolos;
    if(_d)T.despertar=function(){try{play('despertar')}catch(e){}return _d.apply(this,arguments)};
    if(_o)T.obolos=function(v){try{if(Number(v)>0)play('obolos')}catch(e){}return _o.apply(this,arguments)};
  }
  /* o tiro sai quando o ataque chega à mesa (todos ouvem o mesmo); o impacto continua no resultado */
  if(typeof processRow==='function'){
    const _pr=processRow,vistos=new Set();
    processRow=function(row,live=true){
      const out=_pr.apply(this,arguments);
      try{const d=row&&row.detail;
        if(live&&d&&row.id&&!vistos.has(row.id)&&Date.now()-(Date.parse(row.created_at)||Date.now())<20000){
          vistos.add(row.id);if(vistos.size>300)vistos.delete(vistos.values().next().value);
          if(d.cmb==='atk'&&d.weapon){ARMA.k=classe(d.weapon);ARMA.t=Date.now();if(/^tiro|arco|erro/.test(ARMA.k))play(ARMA.k)}
          if(d.cmb==='res'&&d.shot&&/^(mergulho|queda)$/.test(d.shot.outcome||''))play('queda_corpo',{quando:.25});
        }}catch(e){console.warn('[som] linha',e)}
      return out;
    };
  }
  if(typeof E!=='undefined'&&E.applyLucidityDamage){
    const _l=E.applyLucidityDamage;
    E.applyLucidityDamage=function(){const r=_l.apply(this,arguments);try{if(r&&r.after<r.before)fxSe(r.before>0&&r.after<=0?'colapso':'lucidez_cai')}catch(e){}return r};
  }
  const fxSe=id=>{if(!dentro())return;if(play(id)&&id==='lucidez_cai')play('sussurro',{vol:.6,quando:.15})};
  /* passos: um por casa andada, no máximo quatro */
  if(typeof mapCommitMove7==='function'){
    const _m=mapCommitMove7;
    mapCommitMove7=function(id,x,y){
      try{const t=(M6.state.tokens||[]).find(q=>q.id===id);if(t){const n=Math.min(4,Math.round(Math.hypot(x-t.x,y-t.y)));for(let i=0;i<n;i++)setTimeout(()=>play('passo_madeira'),i*170)}}catch(e){}
      return _m.apply(this,arguments);
    };
  }

  /* ---------- Intervalo: aviso de fim e laço da Trégua no lugar da caixinha ---------- */
  let pausaV=null,W=null;
  function esperaFim(){if(!W)return;const w=W;W=null;const c=w.g.context,t=c.currentTime;try{w.g.gain.cancelScheduledValues(t);w.g.gain.setTargetAtTime(0,t,.3);w.q.stop(t+1.4)}catch(e){}}
  const esperaVol=()=>muda()||MU6.hold?0:musicVol6()/100*MU6.duck*MU6.soft*.8;
  function espera(){
    const m=wantMusic6();if(W||!MU6.synth||!m||!m.wait||!m.synth||!esperaVol()||!rede())return;
    trilha('tregua').then(l=>{
      const m=wantMusic6(),c=A5.ctx;if(!l||W||!MU6.synth||!m||!m.wait||!m.synth||!c)return;
      const q=c.createBufferSource(),g=c.createGain();q.buffer=l.buf;q.loop=true;q.loopStart=l.ini;q.loopEnd=l.fim;g.gain.value=0;q.connect(g);g.connect(bus(c).musica);
      q.start(0,l.ini+(Date.now()/1000)%l.dur);g.gain.setTargetAtTime(esperaVol(),c.currentTime,.7);W={q,g};
      clearInterval(MU6.synth);MU6.synth=setInterval(()=>{},2147483000);   /* a caixinha cede o lugar; stopWait6 continua limpando a marca */
    });
  }
  if(typeof startWait6==='function'){
    const _s=startWait6,_p=stopWait6,_a=applyVol6;
    startWait6=function(){_s.apply(this,arguments);try{espera()}catch(e){}};
    stopWait6=function(){esperaFim();return _p.apply(this,arguments)};
    applyVol6=function(){const r=_a.apply(this,arguments);if(W)try{W.g.gain.setTargetAtTime(esperaVol(),W.g.context.currentTime,.12)}catch(e){}return r};
    onState6(()=>{const p=pausa();if(pausaV!==null&&p!==pausaV&&!document.hidden)play(p?'intervalo_abre':'intervalo_fecha');pausaV=p});
    M6.hooks.leave.push(()=>{pausaV=null;esperaFim();for(const n in F)if(!SEGURA.includes(n))F[n].buf=null;TR.clear()});
  }

  /* o id existe no banco e já pode tocar? (se a folha ainda não veio, pede para a próxima vez) */
  T3.somTem=id=>{if(!vol5()||muda()||!dentro())return false;if(!M){pre('nucleo');return false}const s=M.sons[id];if(!s)return false;if(F[s.f]&&F[s.f].buf)return true;pede(s.f);return false};
  T3.som={play,laco,pre,lugar,solta,trilha,trilhaPronta,clima,mapa,
    /* Casa de Apostas (js/60zq): devolve true se tocou */
    casa(k,m,j){const id=CASAJ[j]&&CASAJ[j][k]||CASA[k];if(!id||!dentro())return false;if(!M||!F.casa){pre('nucleo','casa','arcade');return false}return !!play(id,k==='up'&&id==='jg_sobe'?{alt:Math.min(2.4,.85+(Number(m)||1)*.09)}:undefined)},
    estado:()=>({mapa:!!M,ext:EXT,folhas:Object.keys(F).filter(n=>F[n].buf),off:Object.fromEntries(Object.keys(F).map(n=>[n,F[n].off])),trilhas:[...TR.keys()],vozes:VIVAS.length,tocados:TOTAL.n,ultimo:TOTAL.ult,espera:!!W,lugar:ondeE}),
    ids:()=>M?Object.keys(M.sons):[],resolve:k=>M?resolve(k):null};
})();
