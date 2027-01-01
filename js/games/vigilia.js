/* ===================================================================
   TULPA · ARCADE · 🕰 VIGÍLIA DAS FORMAS (id: vigilia)
   Sob demanda (js/60d), depois de js/games/vigilia-sim.js. Desenho,
   controles, som próprio, ligações e registro. As regras estão na
   simulação (T3.vigilia); arte e áudio em assets/vigilia/ (gerados por
   tools/vigilia/).
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcVig||!T3.vigilia)return;window.__arcVig=true;
  const V=T3.vigilia,RAIZ='assets/vigilia/';
  const tok=f=>RAIZ+f+'?v='+encodeURIComponent((window.tulpaToken||(()=>'1'))('assets/vigilia'));
  const CAMS={c01:['Palco',.20,.08],c02:['Salão de Festas',.50,.08],c03:['Oficina',.80,.08],c06:['Depósito',.14,.40],c10:['Saguão',.50,.38],
    c09:['Duto',.86,.40],c04:['Corredor Oeste',.25,.72],c05:['Corredor Leste',.75,.72],c07:['Cortina',.12,.98],c08:['Caixa de Música',.50,.98]};
  const ORDEM=['c01','c02','c03','c04','c05','c06','c07','c08','c09','c10'];
  const LIG=[
    'Alô? Tá gravando? Ótimo. Aqui é o Seu Amâncio. Eu fui o vigia daqui por onze anos. As portas seguram o Bento e a Lila, mas gastam a bateria, então abra assim que eles forem embora. O duto fica no teto. Se vir a boneca lá em cima, põe a máscara. E a caixa de música, na câmera oito, nunca deixa parar. Boa noite.',
    'Segunda noite. Eu sabia que você voltava. A raposa mora atrás da cortina, na câmera sete. Quando ela sumir de lá, pisca a lanterna no corredor. Piscar, não segurar. O soldado de estanho entra andando, como se fosse dono. Máscara nele. Ele respeita outro boneco.',
    'Terceira noite. Olha, o Bobo Riso não morde. É pior. Ele apaga suas luzes. Se ouvir risada no duto, acende a luz de lá e não espera. E o Manequim, coitado, tem vergonha. Enquanto você olha, ele não mexe.',
    'Quarta noite. Às vezes eu via uma coisa sentada na minha cadeira. Tinha o meu formato. Quando ela aparecer, máscara, ou sobe o monitor na mesma hora. Não fique olhando pra ela. Quanto mais se olha, mais ela acredita que existe.',
    'Quinta noite. Vou ser franco. Eles não são máquinas. As crianças acreditaram neles com tanta força que eles ficaram. Forma pensamento, é o nome. E eu, que vigiei tanto tempo com medo, acho que fiz mais uma sem querer. Se você chegar às seis, não volte.',
    'Você voltou. Tem uma nova. Ela veste os outros. Reconheça pelos olhos brancos, e faça o que faria com quem ela imita. Não acredite nela. Pelo amor de Deus, não acredite nela.'];

  /* ---------- progresso no aparelho ---------- */
  const chave=()=>'tulpa_vig_'+((typeof uid3==='function'&&uid3())||'anon');
  const prog=()=>{try{const o=JSON.parse(localStorage.getItem(chave()))||{};return{max:Math.max(1,Math.min(6,o.max|0||1)),feitas:o.feitas||{},sustos:o.sustos||{},custom:!!o.custom}}catch(e){return{max:1,feitas:{},sustos:{},custom:false}}};
  const salva=f=>{const p=prog();f(p);try{localStorage.setItem(chave(),JSON.stringify(p))}catch(e){}return p};

  /* ---------- conquistas ---------- */
  const NEW=[
    ['vg_n1','🕕','Primeira Vigília','Sobreviva à primeira noite.'],['vg_n2','🌒','Voltou Mesmo','Sobreviva à segunda noite.'],
    ['vg_n3','🌓','Três Madrugadas','Sobreviva à terceira noite.'],['vg_n5','🌕','Semana de Trabalho','Sobreviva à quinta noite.'],
    ['vg_n6','⏰','Hora Extra','Sobreviva à sexta noite.'],['vg_custom','🎚','Você Que Pediu','Vença a Noite Personalizada com soma de níveis 60 ou mais.'],
    ['vg_2020','👑','Ninguém Mais Acredita Neles','Vença a Noite Personalizada com todas as formas no nível 20.',1],
    ['vg_corda','🎶','Maestro Satisfeito','Vença uma noite sem a caixa de música passar de um quarto.'],['vg_econ','🔋','Conta de Luz em Dia','Vença uma noite com 40% de energia ou mais.'],
    ['vg_porta','🚪','Porta na Cara','Barre 8 visitas com as portas numa noite.'],['vg_mascara','🎭','Cara de Boneco','Engane 3 visitas com a máscara numa noite.'],
    ['vg_raposa','🦊','Xô, Raposa','Espante a Raposa Faísca com a lanterna.'],['vg_riso','🔦','Riso Amarelo','Espante o Bobo Riso pela luz do duto.'],
    ['vg_eco','🪑','A Cadeira É Minha','Sobreviva a uma aparição do Eco.',1],['vg_escuro','🕯','No Escuro','Chegue às 6h depois de a energia acabar.',1],
    ['vg_susto','😱','Apresentações Feitas','Leve susto de 6 formas diferentes.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?60:30});
  const um=c=>()=>[c()?1:0,1];
  Object.assign(PROG20,{
    vg_n1:um(()=>prog().feitas[1]),vg_n2:um(()=>prog().feitas[2]),vg_n3:um(()=>prog().feitas[3]),vg_n5:um(()=>prog().feitas[5]),vg_n6:um(()=>prog().feitas[6]),
    vg_custom:um(()=>prog().custom),vg_2020:um(()=>prog().feitas['2020']),vg_corda:um(()=>false),vg_econ:um(()=>false),vg_porta:um(()=>false),vg_mascara:um(()=>false),
    vg_raposa:um(()=>false),vg_riso:um(()=>false),vg_eco:um(()=>false),vg_escuro:um(()=>false),
    vg_susto:()=>[Math.min(6,Object.keys(prog().sustos).length),6]});

  /* ---------- som: sai por A5.out, respeita aba muda e os volumes do site ---------- */
  function radio(){
    const buf={},lacos={},soltos=new Set();let ext='webm',morto=false;
    const vol=musica=>{const m=window.tulpaAbaMuda&&window.tulpaAbaMuda()?0:vol5();return m*(musica?(typeof musicVol6==='function'?musicVol6()/100:1)*1.4:1)};
    function pega(n){
      if(buf[n])return buf[n];
      const c=vol5()&&actx();if(!c)return Promise.resolve(null);
      const um=e=>fetch(tok('som/'+n+'.'+e)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no)));
      return buf[n]=um(ext).catch(()=>{ext='m4a';return um('m4a')}).catch(e=>{console.warn('[vigília] som',n,e);delete buf[n];return null});
    }
    function toca(n,{g=1,pan=0,loop=false,musica=false}={}){
      const h={n,parado:false,no:null,gn:null,vol(v){g=v;if(this.gn)this.gn.gain.value=g*vol(musica)},stop(){this.parado=true;soltos.delete(this);try{this.no&&this.no.stop()}catch(e){}}};
      pega(n).then(b=>{
        const c=A5.ctx;if(!b||!c||h.parado||morto)return;
        const s=c.createBufferSource(),gn=c.createGain();s.buffer=b;s.loop=loop;gn.gain.value=g*vol(musica);s.connect(gn);
        let fim=gn;if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;gn.connect(p);fim=p}
        fim.connect(A5.out);s.start();h.no=s;h.gn=gn;h.dur=b.duration;soltos.add(h);s.onended=()=>{soltos.delete(h);try{gn.disconnect()}catch(e){}};
      });
      return h;
    }
    return{
      pega,toca,
      /* laço ligado enquanto for pedido: g=0 desliga */
      laco(n,g,o){const h=lacos[n];if(g>0){if(!h)lacos[n]=toca(n,{...o,g,loop:true});else h.vol(g)}else if(h){h.stop();delete lacos[n]}},
      cala(){for(const n in lacos){lacos[n].stop();delete lacos[n]}[...soltos].forEach(h=>h.stop())},
      fim(){morto=true;this.cala()}
    };
  }

  /* ---------- arte ---------- */
  const IMG={};let META=null,metaP=null;
  function img(n){let i=IMG[n];if(!i){i=IMG[n]=new Image();i.decoding='async';i.src=tok(n+'.webp')}return i}
  const pronta=i=>i.complete&&i.naturalWidth>0;
  function carregaMeta(){return metaP||(metaP=fetch(tok('meta.json')).then(r=>r.json()).then(j=>{META=j}).catch(e=>{metaP=null;console.warn('[vigília] meta',e)}))}
  const ESCURO=new Map();
  /* cópia escurecida do boneco (sem ctx.filter, que não existe em todo celular) */
  function sombra(n,a){
    const i=img(n);if(!pronta(i))return null;if(a<=0)return i;
    const k=n+'|'+a;let c=ESCURO.get(k);
    if(!c){c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d');g.drawImage(i,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(4,4,14,${a})`;g.fillRect(0,0,c.width,c.height);ESCURO.set(k,c)}
    return c;
  }
  let RUIDO=null;
  function ruidos(){
    if(RUIDO)return RUIDO;
    return RUIDO=[0,1,2,3,4,5].map(()=>{const c=document.createElement('canvas');c.width=c.height=200;const g=c.getContext('2d'),d=g.createImageData(200,200);
      for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);return c});
  }

  function vigilia(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#ffd36b'});
    const opt=C.room.opt||{},custom=+opt.n===7,noite=custom?6:Math.max(1,Math.min(6,+opt.n||1)),legenda=opt.leg!==0;
    const L=GX.palco({retrato:[480,800],paisagem:[960,600]});
    const calmo=()=>!!(GX.reduced&&GX.reduced());
    const R=radio(),semente=(C.seed>>>0)||1;
    const niveis={};V.IDS.forEach(id=>niveis[id]=0);
    if(custom)Object.assign(niveis,{corda:8,bento:8,lila:8,faisca:8,estanho:8,nina:8,riso:6,vitrine:6,eco:5,forma:0});
    let s=custom?null:V.cria(noite,semente),fase=custom?'niveis':'noite';
    let pan=.5,alvoPan=null,arrasto=null,BTN=[],olhar={},glitch=0,virada=0,portaK={esq:0,dir:0},maskK=0,monK=0,tempo=0,fimT=0,susto=null,acabou=false,visto=0,lig=null,aviso='',avisoT=0,relogioT=0;
    const sustos=[];
    carregaMeta();
    ['o_base','o_mesa','o_esq','o_dir','o_corredor','o_duto','o_portas'].forEach(img);
    const prepara=()=>{V.IDS.forEach(id=>{if(s&&s.niv[id]){img('p_'+id);img('s_'+id)}});Object.keys(CAMS).forEach(img);['c07b','c07c','c07d'].forEach(img);
      ['susto','porta','porta_abre','monitor','monitor_fecha','troca','passos','batida','duto','risada','raposa','toc_raposa','eco','alarme','queda','corda'].forEach(n=>R.pega(n))};
    if(s)prepara();

    const diz=(t,seg=2.5)=>{aviso=t;avisoT=seg};
    const ach=id=>C.achieve?.(id);

    /* ligação do antigo vigia: legenda frase a frase, no tempo da gravação */
    function ligacao(){
      if(custom)return;
      const frases=LIG[noite-1].match(/[^.!?]+[.!?]+/g)||[LIG[noite-1]],total=frases.join('').length;
      lig={t:-2.6,dur:total/14,frases,total,h:null,n:'lig'+noite};
      R.toca('telefone',{g:.8});R.pega(lig.n);
    }
    function passaLigacao(dt){
      if(!lig)return;lig.t+=dt;
      if(lig.t>=0&&!lig.h){lig.h=R.toca(lig.n,{g:1})}
      if(lig.h&&lig.h.dur)lig.dur=lig.h.dur;
      if(lig.t>lig.dur+1)lig=null;
    }
    const corta=()=>{if(lig){lig.h&&lig.h.stop();lig=null;return true}return false};
    if(s)ligacao();

    /* ---------- eventos da simulação viram som e efeito ---------- */
    function eventos(){
      while(s.ev.length){
        const e=s.ev.shift();
        if(e==='porta_esq'||e==='porta_dir')R.toca('porta',{pan:e==='porta_esq'?-.5:.5});
        else if(e==='abre_esq'||e==='abre_dir')R.toca('porta_abre',{pan:e==='abre_esq'?-.5:.5});
        else if(e==='passos_e')R.toca('passos',{pan:-.75});
        else if(e==='passos_d')R.toca('passos',{pan:.75});
        else if(e==='passos')R.toca('passos',{g:.5});
        else if(e==='batida_e'||e==='batida_d')R.toca('batida',{pan:e==='batida_e'?-.7:.7});
        else if(e==='duto')R.toca('duto');
        else if(e==='risada')R.toca('risada');
        else if(e==='raposa')R.toca('raposa',{pan:-.4});
        else if(e==='toc_raposa')R.toca('toc_raposa',{pan:-.7});
        else if(e==='entrou'){R.toca('coracao');glitch=.5}
        else if(e==='eco'){R.toca('eco');glitch=.4}
        else if(e==='alarme')R.toca('alarme');
        else if(e==='queda'){R.cala();lig=null;R.toca('queda')}
        else if(e==='apagao')R.toca('apagao',{g:.9});
        else if(e==='silencio')R.cala();
        else if(e==='monitor'){R.toca('monitor');glitch=.35}
        else if(e==='fecha')R.toca('monitor_fecha');
        else if(e==='troca'){R.toca('troca');glitch=.3}
        else if(e==='glitch'){glitch=.7;R.toca('troca',{g:.6})}
        else if(e==='mascara')R.toca('mascara');
        else if(e==='negado')R.toca('negado');
        else if(e==='hora')R.toca('clique',{g:.8});
        else if(e==='susto'){R.cala();lig=null;R.toca('susto');susto={id:s.morte,como:s.como,t:0};fase='susto'}
        else if(e==='seis'){R.cala();lig=null;R.toca('seis');fase='seis';fimT=0}
      }
    }

    function termina(won){
      if(acabou)return;acabou=true;R.cala();
      const f=s.feitos,soma=V.IDS.reduce((a,id)=>a+s.niv[id],0),vinte=custom&&V.IDS.every(id=>s.niv[id]===20);
      if(won){
        salva(p=>{if(custom){if(soma>=60)p.custom=true;if(vinte)p.feitas['2020']=1}else{p.feitas[noite]=1;p.max=Math.max(p.max,Math.min(6,noite+1))}});
        if(!custom){if(noite===1)ach('vg_n1');if(noite===2)ach('vg_n2');if(noite===3)ach('vg_n3');if(noite===5)ach('vg_n5');if(noite===6)ach('vg_n6')}
        else{if(soma>=60)ach('vg_custom');if(vinte)ach('vg_2020')}
        if(s.niv.corda&&s.caixaMin>=25)ach('vg_corda');if(s.energia>=40)ach('vg_econ');if(s.apg)ach('vg_escuro');
      }else if(s.morte){const p=salva(q=>{q.sustos[s.morte]=1});if(Object.keys(p.sustos).length>=6)ach('vg_susto')}
      const pontos=won?Math.round((custom?soma*60:noite*1000)+s.energia*10+s.defesas*25):Math.round(s.t*2);
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0},quem=s.como&&s.morte==='forma'?'forma':s.morte;
      const prox=!custom&&won&&noite<6?`<p>A noite ${noite+1} está liberada.</p>`:!custom&&won&&noite===5?'<p>A Noite Personalizada está liberada.</p>':'';
      C.finish({title:won?'6 AM — você sobreviveu':'A Vigília acabou às '+V.relogio(s),rows:[{u:C.me,n:me.n,c:me.c,s:pontos,w:won}],unit:'pts',
        html:(won?`<p>${custom?'Noite Personalizada (soma '+soma+')':'Noite '+noite} vencida com ${Math.floor(s.energia)}% de energia e ${s.defesas} visitas barradas.</p>`:`<p><b>${V.NOMES[quem]||'Algo'}</b> pegou você. ${V.DICAS[quem]||''}</p>`)+prox});
    }

    function feitosAoVivo(){
      const f=s.feitos;
      if(f.porta>=8&&!olhar.p){olhar.p=1;ach('vg_porta')}
      if(f.mascara>=3&&!olhar.m){olhar.m=1;ach('vg_mascara')}
      if(f.lanterna&&!olhar.l){olhar.l=1;ach('vg_raposa')}
      if(f.duto&&!olhar.d){olhar.d=1;ach('vg_riso')}
      if(f.eco&&!olhar.e){olhar.e=1;ach('vg_eco')}
    }

    /* ---------- passo ---------- */
    function step(dt){
      if(mgNow()<C.t0)return;
      tempo+=dt;visto=performance.now();
      if(avisoT>0)avisoT-=dt;if(glitch>0)glitch-=dt*1.6;
      for(const k of['esq','dir']){const alvo=s&&s.porta[k]?1:0;portaK[k]+=Math.max(-dt*6,Math.min(dt*6,alvo-portaK[k]))}
      maskK+=Math.max(-dt*7,Math.min(dt*7,(s&&s.mascara?1:0)-maskK));monK+=Math.max(-dt*7,Math.min(dt*7,(s&&s.monitor?1:0)-monK));
      if(alvoPan!=null)pan=Math.max(0,Math.min(1,pan+alvoPan*dt*1.6));
      if(fase==='noite'){
        passaLigacao(dt);
        V.passo(s,dt);eventos();feitosAoVivo();
        if(fase==='noite'){
          R.laco('ambiente',s.apg?0:.5);
          R.laco('luz',(s.luz.esq||s.luz.dir||s.luz.duto||s.luz.corredor)?.5:0);
          R.laco('estatica',s.monitor&&!s.apg?Math.max(.12,Math.min(1,glitch+.14)):0);
          R.laco('respiro',s.mascara?.8:0);
          R.laco('box',s.monitor&&s.cam==='c08'&&s.a.corda.at==='c08'&&s.caixa>0?.7:0,{musica:true});
          if(s.dando&&(relogioT-=dt)<=0){relogioT=.5;R.toca('corda',{g:.7})}
          if(s.niv.corda&&s.a.corda.at==='c08'&&s.caixa<25&&!s.apg){olhar.bip=(olhar.bip||0)-dt;if(olhar.bip<=0){olhar.bip=s.caixa<=0?.9:2.2;R.toca('alarme',{g:.6})}}
        }
      }else if(fase==='susto'){susto.t+=dt;if(susto.t>1.5){fase='fim';termina(false)}}
      else if(fase==='seis'){fimT+=dt;if(fimT>5){fase='fim';termina(true)}}
      else if(fase==='niveis')R.laco('menu',.6,{musica:true});
      const e=s?Math.ceil(s.energia):100;
      C.hud(GX.chips([{icon:'olho',label:custom?'Personalizada':'Noite',value:custom?'':noite},s&&{icon:'olho',label:'Hora',value:V.relogio(s)},s&&{icon:'olho',label:'Energia',value:e+'%',tone:e<20?'bad':e<40?'warn':''}]));
    }

    /* ===================== desenho ===================== */
    const OW=1600,OH=720;
    let VS={k:1,ox:0,h:600};
    const poli=(x,p)=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath()};
    const caixaDe=p=>{const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)]};
    function boneco(x,n,a,escuro,treme=0){
      const im=sombra('p_'+n,escuro);if(!im||!META)return;
      const[sw,sh,pe]=META.spr,k=a.u/META.ppu,t=calmo()?0:Math.sin(tempo*1.3+n.length)*.004,j=treme&&!calmo()?(Math.random()-.5)*treme:0;
      x.save();x.translate(a.x+j,a.y);x.scale(1+t,1-t);x.drawImage(im,-sw*k/2,-pe*k,sw*k,sh*k);x.restore();
    }
    /* A Forma veste o outro; os olhos brancos denunciam */
    function olhosBrancos(x,n,a){
      const m=META&&META['p_'+n];if(!m)return;const[sw,,pe]=META.spr,k=a.u/META.ppu;
      x.save();x.globalCompositeOperation='lighter';
      m.olhos.forEach(([ex,ey])=>{const X=a.x+(ex-sw/2)*k,Y=a.y+(ey-pe)*k,r=Math.max(2.5,a.u*.06),g=x.createRadialGradient(X,Y,0,X,Y,r*2.4);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(210,230,255,.9)');g.addColorStop(1,'rgba(180,200,255,0)');x.fillStyle=g;x.beginPath();x.arc(X,Y,r*2.4,0,6.3);x.fill()});
      x.restore();
    }
    function visita(x,v,a,escuro){const n=v.como||v.id;boneco(x,n,a,escuro);if(v.como)olhosBrancos(x,n,a)}
    function recorte(x,nome,p){const i=img(nome);if(!pronta(i))return;const[a,b,w,h]=caixaDe(p);x.drawImage(i,a,b,w,h,a,b,w,h)}

    function sala(x){
      const W=L.W,ret=L.id==='retrato',h=ret?650:600,k=h/OH,sobra=OW*k-W;
      VS={k,ox:-sobra*pan,h};
      x.save();x.translate(VS.ox,0);x.scale(k,k);
      const base=img('o_base');if(pronta(base))x.drawImage(base,0,0,OW,OH);
      if(META){
        const m=META.o_base;
        /* corredor */
        x.save();poli(x,m.corredor);x.clip();
        const lan=s.luz.corredor&&s.cego<=0,pisca=lan&&s.energia<15&&Math.random()<.2;
        if(lan&&!pisca)recorte(x,'o_corredor',m.corredor);
        V.naSala(s,'corr_longe').forEach(v=>visita(x,v,m.corr_longe,lan&&!pisca?.25:.9));
        V.naSala(s,'corr_perto').forEach(v=>visita(x,v,m.corr_perto,lan&&!pisca?0:.88));
        x.restore();
        /* portas */
        for(const lado of['esq','dir']){
          const p=m[lado],acesa=s.luz[lado]&&s.cego<=0;
          x.save();poli(x,p);x.clip();
          if(acesa){recorte(x,'o_'+lado,p);V.naSala(s,lado).forEach(v=>visita(x,v,m['p_'+lado],.05))}
          else V.naSala(s,lado).forEach(v=>{if(v.como)olhosBrancos(x,v.como,m['p_'+lado])});
          if(portaK[lado]>0){const i=img('o_portas'),[a,b,w,hh]=caixaDe(p),d=hh*(1-portaK[lado]);if(pronta(i))x.drawImage(i,a,b,w,hh,a,b-d,w,hh)}
          x.restore();
          /* botões da parede, acesos */
          const bt=m['bot_'+lado];[[s.porta[lado],'255,80,70'],[acesa,'255,240,190']].forEach(([on,c],i)=>{if(!on)return;const[X,Y]=bt[i],g=x.createRadialGradient(X,Y,2,X,Y,34);g.addColorStop(0,`rgba(${c},.95)`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.beginPath();x.arc(X,Y,34,0,6.3);x.fill()});
        }
        /* duto */
        x.save();poli(x,m.duto);x.clip();
        const ld=s.luz.duto&&s.cego<=0;
        if(ld)recorte(x,'o_duto',m.duto);
        V.naSala(s,'duto').forEach(v=>{const n=v.como||v.id,mt=META['p_'+n],[a,b,w,hh]=caixaDe(m.duto);if(!mt)return;
          const u=m.no_duto.u*1.55,kk=u/META.ppu,ey=mt.olhos[0][1],an={x:a+w/2,y:b+hh*.46+(META.spr[2]-ey)*kk,u};
          if(ld)visita(x,v,an,.08);else if(v.como)olhosBrancos(x,n,an)});
        x.restore();
        /* quem já está dentro */
        V.naSala(s,'dentro').forEach(v=>visita(x,v,m.dentro,v.id==='eco'?.1:.3));
      }
      const mesa=img('o_mesa');if(pronta(mesa))x.drawImage(mesa,0,0,OW,OH);
      /* ventilador */
      if(META&&META.o_mesa){const[vx,vy]=META.o_mesa.ventilador,r=META.o_mesa.vent_r,a=calmo()||s.apg?.4:tempo*17;x.save();x.translate(vx,vy);x.fillStyle='rgba(150,158,175,.55)';for(let i=0;i<3;i++){x.save();x.rotate(a+i*2.094);x.beginPath();x.ellipse(r*.5,0,r*.52,r*.2,.25,0,6.3);x.fill();x.restore()}x.fillStyle='#8a8f9c';x.beginPath();x.arc(0,0,r*.14,0,6.3);x.fill();x.restore()}
      x.restore();
      /* clima: queda de energia, vinheta e cintilação */
      if(s.apg){x.fillStyle='rgba(0,0,8,.86)';x.fillRect(0,0,W,h);
        if(s.apg.f===1&&META&&Math.floor(tempo*2)%2){const m=META.o_base;x.save();x.translate(VS.ox,0);x.scale(k,k);olhosBrancos(x,'bento',m.p_esq);x.restore()}}
      else if(s.energia<15&&!calmo()&&Math.random()<.08){x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,0,W,h)}
      if(s.cego>0){x.fillStyle='rgba(60,0,60,'+(.12+.08*Math.sin(tempo*6))+')';x.fillRect(0,0,W,h)}
      const g=x.createRadialGradient(W/2,h*.48,h*.25,W/2,h*.48,Math.max(W,h)*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.72)');x.fillStyle=g;x.fillRect(0,0,W,h);
    }

    function chiado(x,a,X,Y,w,h){
      const r=ruidos()[Math.floor(calmo()?0:tempo*24)%6];x.save();x.globalAlpha=Math.max(0,Math.min(1,a));x.beginPath();x.rect(X,Y,w,h);x.clip();
      const dx=calmo()?0:-Math.random()*200,dy=calmo()?0:-Math.random()*200;
      for(let i=dx;i<w;i+=400)for(let j=dy;j<h;j+=400)x.drawImage(r,X+i,Y+j,400,400);x.restore();
    }

    /* área da imagem da câmera: {X,Y,k}. As âncoras do meta estão em 800×600. */
    const visor=()=>L.id==='retrato'?{X:0,Y:46,k:.6,w:480,h:360}:{X:0,Y:-60,k:1.2,w:960,h:600};
    function cameras(x){
      const W=L.W,H=L.H,ret=L.id==='retrato',v=visor(),cam=s.cam;
      x.fillStyle='#05070a';x.fillRect(0,0,W,H);
      x.save();x.beginPath();x.rect(0,ret?46:0,W,ret?360:H);x.clip();
      const balanco=calmo()?0:Math.sin(tempo*.42)*10;
      x.translate(v.X+(ret?0:balanco),v.Y);x.scale(v.k,v.k);
      let fundo=cam;
      const fa=s.a.faisca;
      if(cam==='c07'&&s.niv.faisca){fundo=fa.at!=='c07'?'c07d':['c07','c07b','c07c','c07c'][fa.i]}
      const bg=img(fundo);if(pronta(bg))x.drawImage(bg,0,0,800,600);
      if(META){
        const anc=META[cam==='c07'?'c07':cam]?.anc||[];
        V.naCamera(s,cam).forEach(q=>{const a=anc[q.slot%anc.length];if(!a)return;
          if(cam==='c09'){const m=META['p_'+q.id],kk=a.u/META.ppu;if(m)boneco(x,q.id,{x:a.x,y:330+(META.spr[2]-m.olhos[0][1])*kk,u:a.u},.35)}
          else boneco(x,q.id,a,.22)});
        /* raposa: espiando pela fresta, depois na frente, depois correndo no corredor oeste */
        if(cam==='c07'&&s.niv.faisca&&fa.at==='c07'&&fa.i>0){const a=anc[0];x.save();x.beginPath();const meia=[0,26,80][Math.min(2,fa.i)];x.rect(a.x-meia,60,meia*2,a.y-60);x.clip();boneco(x,'faisca',a,.35);x.restore()}
        if(cam==='c04'&&fa.at==='corre'){const t=Math.max(0,Math.min(1,1-fa.e/6)),l=META.c04.anc,a=l[2],b={x:l[0].x+40,y:l[0].y+90,u:l[0].u*1.35};boneco(x,'faisca',{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t+Math.abs(Math.sin(tempo*14))*-14,u:a.u+(b.u-a.u)*t},.15,6)}
        /* o Maestro sobe da caixa quando a corda afrouxa */
        if(cam==='c08'&&s.niv.corda&&s.a.corda.at==='c08'&&s.caixa<60){const a=anc[0],sobe=(1-s.caixa/60);x.save();x.beginPath();x.rect(0,0,800,a.y+6);x.clip();boneco(x,'corda',{x:a.x,y:a.y+(1-sobe)*a.u*1.35+a.u*.55,u:a.u*.8},.1,s.caixa<=0?5:0);x.restore()}
      }
      x.restore();
      const alto=ret?360:H,topo=ret?46:0;
      x.fillStyle='rgba(40,90,70,.13)';x.fillRect(0,topo,W,alto);
      chiado(x,.06+Math.max(0,glitch),0,topo,W,alto);
      x.fillStyle='rgba(0,0,0,.18)';for(let y=topo;y<topo+alto;y+=4)x.fillRect(0,y,W,1.4);
      const g=x.createRadialGradient(W/2,topo+alto/2,alto*.3,W/2,topo+alto/2,Math.max(W,alto)*.72);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.75)');x.fillStyle=g;x.fillRect(0,topo,W,alto);
      GX.hud.text(x,'CAM '+cam.slice(1)+' · '+CAMS[cam][0],18,ret?74:64,{size:ret?18:22,col:'#dff'});
      if(Math.floor(tempo*1.4)%2){x.fillStyle='#ff4a4a';x.beginPath();x.arc(W-28,ret?72:62,8,0,6.3);x.fill()}
      mapa(x,ret);
    }
    function mapa(x,ret){
      const mx=ret?16:640,my=ret?428:286,mw=ret?448:304,mh=ret?220:206,bw=ret?84:60,bh=ret?44:34;
      x.fillStyle='rgba(6,12,16,.78)';rr21(x,mx-8,my-10,mw+16,mh+20,10);x.fill();x.strokeStyle='rgba(180,230,220,.35)';x.lineWidth=1.5;x.stroke();
      const P=c=>[mx+bw/2+CAMS[c][1]*(mw-bw),my+bh/2+(CAMS[c][2]-.08)/.9*(mh-bh)];
      x.strokeStyle='rgba(160,200,200,.35)';x.lineWidth=2;
      [['c01','c02'],['c02','c03'],['c02','c06'],['c03','c09'],['c06','c09'],['c06','c10'],['c03','c04'],['c06','c05'],['c04','c07'],['c10','c08']].forEach(([a,b])=>{x.beginPath();x.moveTo(...P(a));x.lineTo(...P(b));x.stroke()});
      const[vx,vy]=[mx+mw/2,my+bh/2+(.72-.08)/.9*(mh-bh)];x.fillStyle='#ffd36b';x.font='700 13px "IBM Plex Sans",system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('VOCÊ',vx,vy);
      ORDEM.forEach((c,i)=>{const[X,Y]=P(c),on=s.cam===c,alerta=c==='c08'&&s.niv.corda&&s.a.corda.at==='c08'&&s.caixa<25&&Math.floor(tempo*3)%2;
        x.fillStyle=alerta?'#a8232c':on?'#2f7d5c':'#1c2a30';rr21(x,X-bw/2,Y-bh/2,bw,bh,7);x.fill();x.strokeStyle=on?'#c9ffe4':'#6f8f92';x.lineWidth=on?2.5:1.2;x.stroke();
        x.fillStyle='#fff';x.font=`700 ${ret?15:13}px "IBM Plex Sans",system-ui,sans-serif`;x.fillText('CAM '+c.slice(1)+(alerta?' !':''),X,Y+1);
        BTN.push({id:'cam:'+c,x:X-bw/2,y:Y-bh/2,w:bw,h:bh})});
      if(s.cam==='c08'&&s.niv.corda){
        const bx=ret?100:250,by=ret?344:460,bwid=ret?280:260,solto=s.a.corda.at!=='c08';
        BTN.push({id:'corda',...GX.botao(x,{X:bx,Y:by,w:bwid,h:56,txt:solto?'A caixa está vazia':'Segure para dar corda',sel:s.dando,off:solto,col:'#ffd36b',cheio:s.dando})});
        const f=s.caixa/100;x.fillStyle='#10161a';rr21(x,bx,by-22,bwid,12,6);x.fill();x.fillStyle=f<.25?'#ff6a6a':'#8dffc0';rr21(x,bx,by-22,Math.max(6,bwid*f),12,6);x.fill();
      }
    }

    function mascaraDesenho(x){
      if(maskK<=0)return;
      const W=L.W,H=VS.h||L.H,y=-(1-maskK)*H,mx=calmo()?0:Math.sin(tempo*1.9)*5,my=calmo()?0:Math.cos(tempo*1.9)*4;
      x.save();x.translate(mx,y+my);
      x.beginPath();x.rect(-30,-30,W+60,H+60);
      const ox=W<600?96:150,oy=H*.4,rx=W<600?72:112,ry=W<600?58:78;
      [[-1,.08],[1,-.08]].forEach(([d,g])=>{const cx=W/2+d*ox;x.moveTo(cx+rx*Math.cos(g),oy+rx*Math.sin(g));x.ellipse(cx,oy,rx,ry,g,0,6.2832,true)});
      x.fillStyle='#120b14';x.fill('evenodd');
      x.lineWidth=16;x.strokeStyle='#d9cdb8';[-1,1].forEach(d=>{x.beginPath();x.ellipse(W/2+d*ox,oy,rx+8,ry+8,-d*.08,0,6.3);x.stroke()});
      x.fillStyle='#d9cdb8';x.beginPath();x.moveTo(W/2,oy-10);x.lineTo(W/2-34,oy+ry+46);x.lineTo(W/2+34,oy+ry+46);x.closePath();x.fill();
      x.fillStyle='#b4525c';[-1,1].forEach(d=>{x.beginPath();x.arc(W/2+d*(ox+rx*.3),oy+ry+54,26,0,6.3);x.fill()});
      x.restore();
    }

    /* barra de comandos */
    function comandos(x){
      const ret=L.id==='retrato',W=L.W,H=L.H;
      const bts=[['pe','Porta ◀',s.porta.esq,'#ff6a5c'],['le','Luz ◀',s.luz.esq,'#fff0b0'],['mask','Máscara',s.mascara,'#d9cdb8'],['lan','Lanterna',s.luz.corredor,'#fff6d0'],
        ['mon','Monitor',s.monitor,'#8dffc0'],['duto','Luz duto',s.luz.duto,'#b8ffd0'],['ld','Luz ▶',s.luz.dir,'#fff0b0'],['pd','Porta ▶',s.porta.dir,'#ff6a5c']];
      const desenha=(i,X,Y,w,h)=>{const[id,txt,on,col]=bts[i],off=!!s.apg||(s.monitor&&id!=='mon'&&id!=='mask')||(s.mascara&&id!=='mask'&&id!=='mon');
        BTN.push({id,...GX.botao(x,{X,Y,w,h,txt,sel:on,cheio:on,off,col,size:ret?15:14})})};
      if(ret){
        x.fillStyle='#0a080d';x.fillRect(0,H-150,W,150);
        [[0,1,6,7],[2,3,4,5]].forEach((fila,f)=>fila.forEach((i,k)=>desenha(i,8+k*117,H-142+f*70,110,62)));
      }else{
        x.fillStyle='rgba(8,6,12,.72)';x.fillRect(0,H-66,W,66);
        bts.forEach((_,i)=>desenha(i,8+i*119,H-58,111,50));
      }
    }

    function placar(x){
      const W=L.W,ret=L.id==='retrato',e=Math.ceil(s.energia);
      if(!s.monitor){
        GX.hud.text(x,V.relogio(s),W-16,30,{size:30,al:'right',w:900});
        GX.hud.text(x,custom?'Personalizada':'Noite '+noite,W-16,58,{size:15,al:'right',col:'#d8d0e4'});
      }else GX.hud.text(x,V.relogio(s),W-52,ret?74:64,{size:20,al:'right'});
      const by=ret?(s.monitor?18:612):500;
      GX.hud.text(x,'Energia '+e+'%',16,by,{size:19,col:e<20?'#ff9a8c':'#f4ead6'});
      const u=V.uso(s);for(let i=0;i<5;i++){x.fillStyle=i<u?['#6cf0a0','#6cf0a0','#ffd36b','#ff9a5c','#ff6a5c'][i]:'rgba(255,255,255,.14)';x.fillRect(16+i*17,by+13,13,14)}
      if(s.niv.corda&&s.a.corda.at==='c08'&&s.caixa<25&&!(s.monitor&&s.cam==='c08')&&Math.floor(tempo*3)%2)GX.hud.text(x,'♪ Caixa de música!',ret?W-16:150,ret?(s.monitor?18:612):by+20,{size:18,col:'#ff9a8c',al:ret?'right':'left'});
      if(s.cego>0)GX.hud.text(x,'O Riso apagou suas luzes',W/2,ret?92:36,{size:17,al:'center',col:'#ffb0f0'});
      if(avisoT>0)GX.hud.text(x,aviso,W/2,ret?116:64,{size:17,al:'center'});
    }

    function legendas(x){
      if(!lig||lig.t<0)return;
      const W=L.W,ret=L.id==='retrato';
      let alvo=Math.max(0,Math.min(1,lig.t/lig.dur))*lig.total,f=lig.frases[lig.frases.length-1];
      for(const q of lig.frases){if(alvo<=q.length){f=q;break}alvo-=q.length}
      const Y=ret?(s.monitor?722:500):(s.monitor?16:422);
      if(legenda&&!(ret&&s.monitor)){
        const w=ret?448:s.monitor?560:640,X=(W-w)/2;
        x.fillStyle='rgba(0,0,0,.74)';rr21(x,X,Y,w,ret?92:64,10);x.fill();
        GX.linhas(x,f.trim(),W/2,Y+(ret?8:8),w-24,{size:16,min:13,col:'#f0e8d8',al:'center',max:ret?4:2,lh:1.3});
      }
      BTN.push({id:'pula',...GX.botao(x,{X:12,Y:ret?(s.monitor?98:12):(s.monitor?84:12),w:170,h:44,txt:'Pular ligação',size:14})});
    }

    function telaNiveis(x){
      const W=L.W,H=L.H,ret=L.id==='retrato';BTN=[];
      const bg=img('c01');x.fillStyle='#0b0810';x.fillRect(0,0,W,H);
      if(pronta(bg)){x.globalAlpha=.25;const k=Math.max(W/800,H/600);x.drawImage(bg,(W-800*k)/2,(H-600*k)/2,800*k,600*k);x.globalAlpha=1}
      GX.hud.text(x,'Noite Personalizada',W/2,ret?30:34,{size:ret?24:30,al:'center',w:900,col:'#ffd36b'});
      GX.hud.text(x,'Quanto as crianças acreditam em cada um? (0 a 20)',W/2,ret?58:68,{size:14,al:'center',col:'#d8d0e4'});
      const col=ret?2:5,cw=ret?228:180,ch=ret?132:200,x0=(W-col*cw)/2,y0=ret?76:92;
      V.IDS.forEach((id,i)=>{const X=x0+(i%col)*cw+4,Y=y0+Math.floor(i/col)*ch+4,w=cw-8,h=ch-8,n=niveis[id];
        x.fillStyle=n?'rgba(74,34,56,.88)':'rgba(24,18,32,.88)';rr21(x,X,Y,w,h,10);x.fill();x.strokeStyle=n?'#ffd36b':'#5a4a6a';x.lineWidth=1.5;x.stroke();
        const im=img('p_'+id);
        if(pronta(im)){const ph=ret?h-34:h-82,pw=ph*520/880;x.globalAlpha=n?1:.35;x.drawImage(im,ret?X+6:X+(w-pw)/2,ret?Y+4:Y+4,pw,ph);x.globalAlpha=1}
        const tx=ret?X+w*.64:X+w/2;
        GX.hud.text(x,V.NOMES[id],tx,ret?Y+22:Y+h-66,{size:14,al:'center',max:ret?w*.66:w-8});
        GX.hud.text(x,String(n),tx,ret?Y+50:Y+h-27,{size:26,al:'center',w:900,col:n===20?'#ff9a8c':'#fff'});
        const by=ret?Y+h-50:Y+h-49,menos=ret?X+w*.34:X+8,mais=ret?X+w-52:X+w-52;
        BTN.push({id:'m:'+id,...GX.botao(x,{X:menos,Y:by,w:44,h:44,txt:'−',size:22,off:n<=0})},{id:'M:'+id,...GX.botao(x,{X:mais,Y:by,w:44,h:44,txt:'+',size:22,off:n>=20})})});
      const by=ret?H-56:H-70,lw=ret?148:200;
      BTN.push({id:'zero',...GX.botao(x,{X:ret?8:150,Y:by,w:lw,h:48,txt:'Zerar'})},{id:'max',...GX.botao(x,{X:ret?166:380,Y:by,w:lw,h:48,txt:'Todos 20',col:'#ff9a8c'})},
        {id:'vai',...GX.botao(x,{X:ret?324:610,Y:by,w:lw,h:48,txt:'Começar',cheio:true,off:!V.IDS.some(i=>niveis[i])})});
    }

    function draw(x){
      const W=L.W,H=L.H;
      if(fase==='niveis')return telaNiveis(x);
      BTN=[];
      x.fillStyle='#05040a';x.fillRect(0,0,W,H);
      if(s.monitor&&monK>.5)cameras(x);
      else{sala(x);if(monK>0){x.fillStyle='#0a1014';x.fillRect(0,H*(1-monK*2),W,H);chiado(x,monK*.5,0,H*(1-monK*2),W,H)}}
      if(fase==='noite'){
        mascaraDesenho(x);placar(x);comandos(x);legendas(x);
        if(!META)GX.hud.text(x,'Abrindo o ateliê…',W/2,H*.3,{size:22,al:'center'});
        if(tempo<3.5){const a=Math.min(1,3.5-tempo);x.globalAlpha=a;x.fillStyle='#000';x.fillRect(0,0,W,H);GX.hud.text(x,'12 AM',W/2,H*.42,{size:64,al:'center',w:900});GX.hud.text(x,custom?'Noite Personalizada':'Noite '+noite+' · Ateliê Boa Forma',W/2,H*.52,{size:20,al:'center',col:'#ffd36b'});x.globalAlpha=1}
      }else if(fase==='susto'||fase==='fim'&&susto){
        const n=susto.como||susto.id,i=img('s_'+n),t=susto.t;
        x.fillStyle=t%0.14<.07&&t<1&&!calmo()?'#2a0004':'#000';x.fillRect(0,0,W,H);
        if(pronta(i)){const e=calmo()?1:Math.min(1,t/.18),k=Math.max(W,H*.9)/820*(.55+.6*e+.12*t),j=calmo()?0:26*Math.max(0,1-t/1.4),w=820*k;
          x.drawImage(i,(W-w)/2+(Math.random()-.5)*j,H*.52-w/2+(Math.random()-.5)*j,w,w)}
        if(susto.id==='forma'){GX.hud.text(x,'A Forma',W/2,H-40,{size:24,al:'center',col:'#dfe8ff'})}
        if(fase==='fim'){x.fillStyle='rgba(0,0,0,.82)';x.fillRect(0,0,W,H);chiado(x,.08,0,0,W,H)}else if(t>1.05)chiado(x,(t-1.05)*2.6,0,0,W,H);
      }else if(fase==='seis'||fase==='fim'){
        x.fillStyle='rgba(6,4,14,'+Math.min(1,fimT)+')';x.fillRect(0,0,W,H);
        const v=Math.max(0,Math.min(1,(fimT-1.2)*1.4));
        x.save();x.beginPath();x.rect(0,H*.28,W,H*.24);x.clip();
        GX.hud.text(x,'5 AM',W/2,H*.4-v*H*.22,{size:96,al:'center',w:900});GX.hud.text(x,'6 AM',W/2,H*.4+(1-v)*H*.22,{size:96,al:'center',w:900,col:'#ffd36b'});x.restore();
        if(fimT>2.4){GX.hud.text(x,'O sol entra. Eles voltam a ser brinquedos.',W/2,H*.62,{size:18,al:'center',col:'#d8d0e4',max:W-30});
          if(!calmo())for(let i=0;i<70;i++){const px=(i*137.5)%W,py=((i*61+ (fimT-2.4)*(90+i%7*25))%(H+40))-20;x.fillStyle=['#ffd36b','#ff8fa8','#8dffc0','#9fd8ff'][i%4];x.fillRect(px,py,6,10)}}
      }
    }

    /* ---------- comandos ---------- */
    function aperta(id,seg){
      if(id==='pula'){corta();return}
      if(fase==='niveis'){
        const[c,q]=id.split(':');
        if(c==='m'||c==='M'){niveis[q]=Math.max(0,Math.min(20,niveis[q]+(c==='M'?1:-1)));R.toca('clique')}
        else if(id==='zero')V.IDS.forEach(i=>niveis[i]=0);else if(id==='max')V.IDS.forEach(i=>niveis[i]=20);
        else if(id==='vai'&&V.IDS.some(i=>niveis[i])){s=V.cria(6,semente,{...niveis});fase='noite';tempo=0;R.laco('menu',0);prepara()}
        return;
      }
      if(fase!=='noite')return;
      if(id==='pe')V.porta(s,'esq');else if(id==='pd')V.porta(s,'dir');
      else if(id==='le')V.luz(s,'esq',!s.luz.esq);else if(id==='ld')V.luz(s,'dir',!s.luz.dir);
      else if(id==='mask')V.mascara(s);else if(id==='mon'){if(!V.monitor(s)&&s.a.estanho.at==='dentro')diz('Ele está na sua frente!')}
      else if(id==='lan'){V.luz(s,'corredor',seg)}else if(id==='duto'){V.luz(s,'duto',seg)}
      else if(id==='corda')V.darCorda(s,seg);
      else if(id.startsWith('cam:'))V.camera(s,id.slice(4));
      eventos();
    }
    const SEGURA={lan:1,duto:1,corda:1};
    const solta=id=>{if(!s||fase!=='noite')return;if(id==='lan')V.luz(s,'corredor',false);else if(id==='duto')V.luz(s,'duto',false);else if(id==='corda')V.darCorda(s,false)};
    const dedos=new Map();
    function ptr(t,X,Y,e){
      const pid=e?.pointerId??0;
      if(t==='down'){
        const b=[...BTN].reverse().find(q=>GX.dentro(q,X,Y));
        if(b){dedos.set(pid,b.id);aperta(b.id,true);return}
        if(s&&!s.monitor&&META){
          /* toque nos botões da parede e no vão */
          const wx=(X-VS.ox)/VS.k,wy=Y/VS.k,m=META.o_base;
          for(const[l,a,c]of[['esq','pe','le'],['dir','pd','ld']]){const bt=m['bot_'+l];
            if(Math.hypot(wx-bt[0][0],wy-bt[0][1])<34){aperta(a);return}if(Math.hypot(wx-bt[1][0],wy-bt[1][1])<34){aperta(c);return}}
          const[a,b2,w,h]=caixaDe(m.corredor);if(wx>a&&wx<a+w&&wy>b2&&wy<b2+h){dedos.set(pid,'lan');aperta('lan',true);arrasto={x:X,pan,pid};return}
        }
        arrasto={x:X,pan,pid};return;
      }
      if(t==='move'){
        if(arrasto&&arrasto.pid===pid){const sobra=OW*VS.k-L.W;if(sobra>0&&Math.abs(X-arrasto.x)>8){pan=Math.max(0,Math.min(1,arrasto.pan-(X-arrasto.x)/sobra));if(dedos.get(pid)==='lan'){solta('lan');dedos.delete(pid)}}return}
        /* com o mouse, encostar na beirada gira a cabeça */
        if(e?.pointerType==='mouse')alvoPan=Y<L.H-70&&X<L.W*.16?-1:Y<L.H-70&&X>L.W*.84?1:null;
        return;
      }
      const id=dedos.get(pid);if(id){if(SEGURA[id])solta(id);dedos.delete(pid)}
      if(arrasto&&arrasto.pid===pid)arrasto=null;
    }
    function key(code,down){
      if(fase==='niveis'){if(down&&(code==='Enter'||code==='Space'))aperta('vai');return}
      if(!s||fase!=='noite')return;
      const seg={KeyF:'lan',ControlLeft:'lan',ArrowUp:'lan',KeyW:'duto',KeyR:'corda'}[code];
      if(seg){if(down){if(!olhar['k'+code]){olhar['k'+code]=1;aperta(seg,true)}}else{olhar['k'+code]=0;solta(seg)}return}
      if(code==='ArrowLeft'){alvoPan=down?-1:null;return}if(code==='ArrowRight'){alvoPan=down?1:null;return}
      if(!down)return;
      const um={KeyA:'pe',KeyD:'pd',KeyQ:'le',KeyE:'ld',KeyS:'mask',Space:'mon',ArrowDown:'mon',Enter:'pula'}[code];
      if(um){aperta(um);return}
      const n=/^(?:Digit|Numpad)(\d)$/.exec(code);
      if(n&&s.monitor)aperta('cam:'+ORDEM[(+n[1]||10)-1]);
    }

    /* partida congelada (Arcade fechado) ou aba escondida: nada continua tocando */
    const vigia=setInterval(()=>{if(visto&&performance.now()-visto>500){R.cala();if(lig&&lig.h){lig=null}visto=0;if(s){for(const k in s.luz)s.luz[k]=false;s.dando=false}alvoPan=null}},250);

    return{
      g60intro:{title:'Vigília das Formas',sub:custom?'Escolha quem acredita em quê':'Sobreviva até as 6 AM',acc:'#ffd36b'},
      st:()=>({s,fase,pan,META:!!META}),
      reward:()=>acabou&&s?{ob:s.fim==='vitoria'?(custom?60:15+noite*8):2,why:custom?'Noite Personalizada':'Noite '+noite}:null,
      step,draw,ptr,key,msg(){},left(){},
      getState(){return fase==='noite'&&s&&!s.fim?JSON.parse(JSON.stringify({noite,custom,s})):null},
      restoreState(o){
        if(!o||o.noite!==noite||!!o.custom!==custom||!o.s||!o.s.a||typeof o.s.t!=='number')return false;
        const base=V.cria(noite,semente,custom?o.s.niv:null);s=Object.assign(base,o.s,{ev:[],fim:'',dando:false,luz:{esq:false,dir:false,duto:false,corredor:false}});
        fase='noite';lig=null;tempo=4;prepara();return true;
      },
      end(){clearInterval(vigia);R.fim();ESCURO.clear()}
    };
  }

  defineArcadeGame('vigilia',{name:'Vigília das Formas',short:'Vigília',ico:'🕰',status:'ready',make:vigilia,modes:['solo'],max:1,rec:true,unit:'pts',W:960,H:600,pad:'',
    solo:'🔦 Assumir o turno',
    desc:'Terror de vigia noturno no Ateliê Boa Forma: portas, energia, câmeras, máscara, lanterna e a caixa de música. Dez formas, cada uma com a sua defesa.',
    rule:'Sobreviva da meia-noite às 6 AM. Luz para olhar as portas e fechar na hora certa; máscara para quem entra ou vem pelo duto; lanterna em pulsos contra a raposa; corda na caixa de música (câmera 8). Tudo gasta energia.',
    keys:'A/D portas · Q/E luzes · S máscara · Espaço monitor · F lanterna · W luz do duto · R corda · 1 a 0 câmeras · Enter pula a ligação',
    touch:'Use a barra de baixo; arraste para olhar em volta; segure Lanterna, Luz duto e a corda',
    setup:{def:()=>({n:prog().max,leg:1}),intro:()=>'Escolha a noite. Cada uma vencida libera a próxima.',
      fields:()=>{const p=prog(),custom=!!p.feitas[5];return[
        {k:'n',l:'Noite',opts:[1,2,3,4,5,6].filter(n=>n<=p.max).map(n=>({v:n,n:'Noite '+n,ico:p.feitas[n]?'⭐':'🌙',d:p.feitas[n]?'Vencida':'A próxima'})).concat(custom?[{v:7,n:'Personalizada',ico:'🎚',d:'Você escolhe os níveis'}]:[])},
        {k:'leg',l:'Legendas das ligações',opts:[{v:1,n:'Com legenda',ico:'💬',d:''},{v:0,n:'Só a voz',ico:'📞',d:''}]}]},
      fix:o=>{const p=prog();o.n=+o.n;if(o.n===7){if(!p.feitas[5])o.n=p.max}else o.n=Math.max(1,Math.min(p.max,o.n||1));o.leg=+o.leg===0?0:1},
      sum:o=>+o.n===7?'Você monta a noite.':'Noite '+o.n+'.'}});
  console.info('[Tulpa] Vigília das Formas carregada');
})();
