/* ===================================================================
   TULPA · ARCADE · 🕰 VIGÍLIA DAS FORMAS — simulação pura (T3.vigilia)
   Sem DOM, sem som, sem relógio do navegador: cria(noite, semente) e
   passo(estado, dt). O estado é um objeto simples (Guarda-Memória) e o
   acaso sai de uma semente guardada nele.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.vigilia)return;

  const HORA=60,NOITE=6*HORA;
  const IDS=['corda','bento','lila','faisca','estanho','nina','riso','vitrine','eco','forma'];
  const NOMES={corda:'Maestro Corda',bento:'Urso Bento',lila:'Coelha Lila',faisca:'Raposa Faísca',estanho:'Soldado Estanho',
    nina:'Boneca Nina',riso:'Bobo Riso',vitrine:'Manequim',eco:'O Eco',forma:'A Forma'};
  const DICAS={corda:'Dê corda na caixa de música (câmera 8) antes que ela pare.',
    bento:'Ele vem pela porta da esquerda. Acenda a luz, veja, feche.',lila:'Ela vem pela porta da direita. Acenda a luz, veja, feche.',
    faisca:'Quando sumir da cortina, pisque a lanterna no corredor ou feche a porta da esquerda.',
    estanho:'Quando ele entrar na sala, máscara na hora.',nina:'Se a boneca estiver no duto, ponha a máscara e espere ela passar.',
    riso:'Acenda a luz do duto e segure até ele fugir.',vitrine:'Ele só anda sem ser visto. Feche a porta quando chegar.',
    eco:'Ele aparece na sua sala: máscara ou suba o monitor na mesma hora.',forma:'Ela imita os outros. Olhos brancos: faça o que faria com quem ela imita.'};
  /*            corda bento lila faisca estanho nina riso vitrine eco forma */
  const NIVEIS=[[  4,   3,   3,    0,     0,    2,   0,    0,    0,   0],
                [  6,   5,   5,    4,     4,    4,   0,    0,    0,   0],
                [  8,   6,   7,    6,     5,    6,   5,    4,    0,   0],
                [ 10,   8,   8,    8,     7,    7,   6,    7,    5,   0],
                [ 12,  11,  11,   10,    10,   10,   8,   10,    8,   0],
                [ 14,  12,  12,   11,    12,   12,  10,   12,   10,   9]];
  const ROTA={bento:['c01','c02','c03','c04','porta_esq'],lila:['c01','c02','c06','c05','porta_dir'],
    estanho:['c01','c06','c10','corr_longe','corr_perto','dentro'],nina:['c03','c09','no_duto'],riso:['c06','c09','no_duto'],
    vitrine:['c03','c02','lado','porta']};
  const CADENCIA={bento:4.9,lila:5.1,faisca:5.2,estanho:5.3,nina:4.7,riso:5.8,vitrine:4.3,forma:7};
  /* consumo por segundo (100 = cheio) */
  const GASTO={base:.09,porta:.18,luz:.12,monitor:.06};

  function rnd(s){let x=s.rs;x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;s.rs=x||1;return x/4294967296}
  const entre=(s,a,b)=>a+rnd(s)*(b-a);
  const emit=(s,e)=>{s.ev.push(e);if(s.ev.length>40)s.ev.shift()};

  function niveisDe(noite,custom){
    const o={};const base=custom||NIVEIS[Math.max(0,Math.min(5,noite-1))];
    IDS.forEach((id,i)=>{const v=Array.isArray(base)?base[i]:base[id];o[id]=Math.max(0,Math.min(20,v|0))});
    return o;
  }

  function cria(noite,semente,custom){
    const s={noite,rs:(semente>>>0)||7,t:0,fim:'',morte:'',niv:niveisDe(noite,custom),custom:!!custom,
      energia:100,porta:{esq:false,dir:false},luz:{esq:false,dir:false,duto:false,corredor:false},mascara:false,monitor:false,cam:'c01',
      caixa:100,dando:false,vazia:0,corda:0,cego:0,ev:[],a:{},hora:0,apg:null,paradas:0,defesas:0,olhou:0,feitos:{porta:0,mascara:0,lanterna:0,duto:0,eco:0,forma:0},caixaMin:100};
    const calma=noite===1&&!custom?35:14;
    IDS.forEach(id=>{s.a[id]={i:0,at:(ROTA[id]||[''])[0],t:calma+entre(s,0,CADENCIA[id]||6),e:0,lado:'',luz:0,n:0}});
    Object.assign(s.a.faisca,{at:'c07',i:0});Object.assign(s.a.eco,{at:'',t:calma+20});Object.assign(s.a.forma,{at:'',como:''});
    s.a.corda.at='c08';
    return s;
  }

  const janela=(s,id,a,b)=>a-(a-b)*Math.min(1,s.niv[id]/20);   /* tempo que o jogador tem: encurta com o nível */
  const rola=(s,id)=>1+Math.floor(rnd(s)*20)<=s.niv[id];
  const vendo=(s,cam)=>s.monitor&&s.cam===cam;
  function morre(s,id,como){
    if(s.fim)return;s.fim='morte';s.morte=id;s.como=id==='forma'?como||'':'';s.monitor=false;s.mascara=false;emit(s,'susto');
  }
  function volta(s,id,i=0){
    const a=s.a[id];a.i=i;a.at=ROTA[id]?ROTA[id][i]:'';a.e=0;a.luz=0;a.t=CADENCIA[id]*entre(s,1,1.8);
    if(id==='vitrine')a.lado='';
  }
  function moveu(s,de,para){if(s.monitor&&(s.cam===de||s.cam===para))emit(s,'glitch')}

  /* chegou no ponto de ataque: começa a contagem */
  function chegou(s,id,a){
    const at=a.at;
    if(at==='porta_esq'||at==='porta_dir'){a.e=janela(s,id,8,4.2)+entre(s,0,1.5);emit(s,at==='porta_esq'?'passos_e':'passos_d')}
    else if(at==='dentro'){a.e=janela(s,id,2.5,1.4);a.n=0;s.monitor=false;emit(s,'entrou')}
    else if(at==='no_duto'){a.e=janela(s,id,7,3.6)+entre(s,0,1);emit(s,'duto')}
    else if(at==='corr_longe'||at==='corr_perto')emit(s,'passos');
  }

  /* o que cada um faz enquanto está no ponto de ataque; devolve true se tratou */
  function ataque(s,id,a,dt,como){
    const at=a.at,quem=como||id;
    if(at==='porta_esq'||at==='porta_dir'){
      const lado=at==='porta_esq'?'esq':'dir';
      a.e-=dt;
      if(a.e<=0){
        if(s.porta[lado]){s.defesas++;s.feitos.porta++;if(id==='forma')s.feitos.forma++;emit(s,lado==='esq'?'batida_e':'batida_d');volta(s,id,id==='vitrine'||id==='forma'?0:1)}
        else morre(s,id,quem);
      }
      return true;
    }
    if(at==='dentro'){
      if(s.mascara){a.n+=dt;a.e=Math.max(a.e,.35);if(a.n>=2.6){s.defesas++;s.feitos.mascara++;if(id==='forma')s.feitos.forma++;emit(s,'sumiu');volta(s,id)}}
      else{a.e-=dt*(a.n>0?3:1);if(a.e<=0)morre(s,id,quem)}
      return true;
    }
    if(at==='no_duto'){
      if(quem==='riso'){
        if(s.luz.duto){a.luz+=dt;if(a.luz>=1.3){s.defesas++;s.feitos.duto++;emit(s,'fugiu');volta(s,id)}}
        a.e-=dt*(s.luz.duto?.3:1);
        if(a.e<=0&&a.at==='no_duto'){s.cego=18;emit(s,'risada');volta(s,id)}
        return true;
      }
      a.e-=dt;
      if(a.e<=0){if(s.mascara){s.defesas++;s.feitos.mascara++;if(id==='forma')s.feitos.forma++;emit(s,'duto');volta(s,id)}else morre(s,id,quem)}
      return true;
    }
    return false;
  }

  function andar(s,id,dt){
    const a=s.a[id],rota=ROTA[id];
    if(!s.niv[id])return;
    if(ataque(s,id,a,dt))return;
    a.t-=dt;if(a.t>0)return;
    a.t=CADENCIA[id]*entre(s,.85,1.15);
    if(!rola(s,id))return;
    if(id==='vitrine'&&vendo(s,a.at))return;               /* envergonhado: visto, não anda */
    const de=a.at;
    a.i++;
    let alvo=rota[a.i];
    if(alvo==='lado'){a.lado=rnd(s)<.5?'esq':'dir';alvo=a.lado==='esq'?'c04':'c05'}
    if(alvo==='porta')alvo='porta_'+a.lado;
    a.at=alvo;moveu(s,de,alvo);chegou(s,id,a);
  }

  function faisca(s,dt){
    const a=s.a.faisca;if(!s.niv.faisca)return;
    if(a.at==='c07'){
      if(vendo(s,'c07'))return;                             /* olhada, ela espera */
      a.t-=dt;if(a.t>0)return;
      a.t=CADENCIA.faisca*entre(s,.85,1.15);
      if(!rola(s,'faisca'))return;
      a.i++;moveu(s,'c07','c07');
      if(a.i>=3){a.i=3;a.at='corre';a.e=janela(s,'faisca',7,4.6);a.luz=0;a.n=0;emit(s,'raposa')}
      return;
    }
    const acesa=s.luz.corredor&&s.cego<=0;
    if(acesa&&!a.n)a.luz++;
    a.n=acesa?1:0;
    if(a.luz>=3){s.defesas++;s.feitos.lanterna++;emit(s,'fugiu');a.at='c07';a.i=0;a.t=CADENCIA.faisca*1.6;return}
    a.e-=dt;
    if(a.e<=0){
      if(s.porta.esq){s.defesas++;s.feitos.porta++;s.paradas++;s.energia=Math.max(0,s.energia-1-2*Math.min(3,s.paradas));emit(s,'toc_raposa');a.at='c07';a.i=0;a.t=CADENCIA.faisca*1.4}
      else morre(s,'faisca');
    }
  }

  function caixa(s,dt){
    const a=s.a.corda;if(!s.niv.corda)return;
    if(a.at==='c08'){
      if(s.t<(s.noite===1&&!s.custom?35:12))return;
      if(s.dando&&vendo(s,'c08'))s.caixa=Math.min(100,s.caixa+15*dt);
      else s.caixa=Math.max(0,s.caixa-100/janela(s,'corda',105,34)*dt);
      s.caixaMin=Math.min(s.caixaMin,s.caixa);
      if(s.caixa<=0){
        s.vazia+=dt;
        if(s.vazia>6){a.at='solto';a.e=entre(s,6,9);emit(s,'alarme');emit(s,'eco')}
      }else s.vazia=0;
      return;
    }
    a.e-=dt;if(a.e<=0)morre(s,'corda');
  }

  function eco(s,dt){
    const a=s.a.eco;if(!s.niv.eco)return;
    if(a.at==='sala'){
      if(s.mascara||s.monitor){s.defesas++;s.feitos.eco++;a.at='';a.t=entre(s,28,45);emit(s,'sumiu');return}
      a.e-=dt;if(a.e<=0)morre(s,'eco');
      return;
    }
    a.t-=dt;
  }

  function forma(s,dt){
    const a=s.a.forma;if(!s.niv.forma)return;
    if(a.at){ataque(s,'forma',a,dt,a.como);return}
    a.t-=dt;if(a.t>0)return;
    a.t=CADENCIA.forma*entre(s,1,1.6);
    if(!rola(s,'forma'))return;
    const op=[['bento','porta_esq'],['lila','porta_dir'],['estanho','dentro'],['nina','no_duto']].filter(([q,onde])=>s.a[q].at!==onde&&!(onde==='dentro'&&s.a.estanho.at==='dentro'));
    if(!op.length)return;
    const[q,onde]=op[Math.floor(rnd(s)*op.length)];
    a.como=q;a.at=onde;chegou(s,'forma',a);
  }

  function gasta(s,dt){
    let g=GASTO.base;
    if(s.porta.esq)g+=GASTO.porta;if(s.porta.dir)g+=GASTO.porta;
    for(const k of['esq','dir','duto','corredor'])if(s.luz[k])g+=GASTO.luz;
    if(s.monitor)g+=GASTO.monitor;
    s.energia=Math.max(0,s.energia-g*dt);
    if(s.energia<=0&&!s.apg){
      s.apg={f:0,t:entre(s,5,14)};s.porta.esq=s.porta.dir=false;for(const k in s.luz)s.luz[k]=false;
      s.monitor=false;s.mascara=false;s.dando=false;emit(s,'queda');
    }
  }

  function passo(s,dt){
    if(s.fim)return s;
    s.t+=dt;
    const h=Math.min(6,Math.floor(s.t/HORA));
    if(h!==s.hora){
      s.hora=h;
      if(h>=2&&h<=4&&!s.custom)['bento','lila','vitrine'].forEach(id=>{if(s.niv[id])s.niv[id]=Math.min(20,s.niv[id]+1)});
      if(h<6)emit(s,'hora');
    }
    if(s.t>=NOITE){s.fim='vitoria';emit(s,'seis');return s}
    if(s.apg){
      /* no escuro só resta esperar: a música, depois o susto */
      const p=s.apg;p.t-=dt;
      if(p.t<=0){
        if(p.f===0){p.f=1;p.t=entre(s,8,18);emit(s,'apagao')}
        else if(p.f===1){p.f=2;p.t=entre(s,2,9);emit(s,'silencio')}
        else morre(s,'bento');
      }
      return s;
    }
    if(s.cego>0){s.cego=Math.max(0,s.cego-dt);if(s.cego>0)for(const k in s.luz)s.luz[k]=false}
    gasta(s,dt);if(s.apg)return s;
    caixa(s,dt);
    for(const id of['bento','lila','estanho','nina','riso','vitrine']){andar(s,id,dt);if(s.fim)return s}
    faisca(s,dt);eco(s,dt);forma(s,dt);
    return s;
  }

  /* ---------- comandos do jogador ---------- */
  function porta(s,lado){if(s.fim||s.apg||s.monitor||s.mascara)return false;s.porta[lado]=!s.porta[lado];emit(s,s.porta[lado]?'porta_'+lado:'abre_'+lado);return true}
  function luz(s,qual,v){
    if(s.fim||s.apg||s.monitor||s.mascara)v=false;
    if(v&&s.cego>0){emit(s,'negado');return false}
    if(s.luz[qual]===!!v)return false;
    s.luz[qual]=!!v;return true;
  }
  function mascara(s,v){
    if(s.fim||s.apg)return false;v=v==null?!s.mascara:!!v;if(v===s.mascara)return false;
    s.mascara=v;if(v){if(s.monitor)monitor(s,false);for(const k in s.luz)s.luz[k]=false}
    emit(s,'mascara');return true;
  }
  function monitor(s,v){
    if(s.fim||s.apg)return false;v=v==null?!s.monitor:!!v;if(v===s.monitor)return false;
    if(v&&s.a.estanho.at==='dentro')return false;
    s.monitor=v;
    if(v){s.mascara=false;for(const k in s.luz)s.luz[k]=false;emit(s,'monitor');s.olhou=s.t}
    else{
      s.dando=false;emit(s,'fecha');
      /* o Eco só se senta na cadeira quando você tira os olhos do monitor */
      const e=s.a.eco;
      if(s.niv.eco&&!e.at&&e.t<=0&&s.t-s.olhou>1.5&&rnd(s)<.12+s.niv.eco/40){e.at='sala';e.e=janela(s,'eco',2.4,1.3);emit(s,'eco')}
    }
    return true;
  }
  function camera(s,c){if(s.fim||s.cam===c)return false;s.cam=c;s.dando=false;emit(s,'troca');return true}
  function darCorda(s,v){s.dando=!!v&&s.monitor&&s.cam==='c08'&&!s.fim}

  /* quem aparece numa câmera: [{id, slot, como}] */
  function naCamera(s,cam){
    const l=[];
    for(const id of['bento','lila','estanho','nina','riso','vitrine'])if(s.niv[id]&&s.a[id].at===cam)l.push({id});
    return l.map((v,i)=>({...v,slot:i}));
  }
  /* quem está diante de uma abertura da sala: 'esq' | 'dir' | 'corr_longe' | 'corr_perto' | 'duto' | 'dentro' */
  function naSala(s,onde){
    const alvo={esq:'porta_esq',dir:'porta_dir',duto:'no_duto'}[onde]||onde,l=[];
    for(const id of['bento','lila','estanho','nina','riso','vitrine','forma']){
      const a=s.a[id];if(s.niv[id]&&a.at===alvo)l.push({id,como:id==='forma'?a.como:''});
    }
    if(onde==='corr_longe'&&s.a.faisca.at==='corre'&&s.a.faisca.e>2)l.push({id:'faisca'});
    if(onde==='corr_perto'&&s.a.faisca.at==='corre'&&s.a.faisca.e<=2)l.push({id:'faisca'});
    if(onde==='dentro'){if(s.a.eco.at==='sala')l.push({id:'eco'});if(s.a.corda.at==='solto'&&s.a.corda.e<3)l.push({id:'corda'})}
    return l;
  }
  const uso=s=>1+(s.porta.esq?1:0)+(s.porta.dir?1:0)+(s.monitor?1:0)+(Object.values(s.luz).some(Boolean)?1:0);
  const relogio=s=>(s.hora===0?12:s.hora)+' AM';

  /* jogador perfeito (sabe tudo): prova que cada noite tem como ser vencida e serve de demonstração nos testes */
  function robo(s){
    if(s.fim||s.apg)return;
    const em=(alvo)=>['bento','lila','vitrine','forma'].some(id=>s.niv[id]&&s.a[id].at===alvo);
    const precisaMascara=s.a.estanho.at==='dentro'||(s.niv.forma&&(s.a.forma.at==='dentro'||(s.a.forma.at==='no_duto')))
      ||(s.niv.nina&&s.a.nina.at==='no_duto'&&s.a.nina.e<1.6)||s.a.eco.at==='sala';
    const raposa=s.a.faisca.at==='corre',bobo=s.niv.riso&&s.a.riso.at==='no_duto';
    const querE=em('porta_esq')||(raposa&&s.cego>0),querD=em('porta_dir');
    if(precisaMascara){if(!s.mascara){mascara(s,true)}}
    else if(s.mascara)mascara(s,false);
    if(s.mascara)return;
    const urgente=querE!==s.porta.esq||querD!==s.porta.dir||raposa||bobo;
    const corda=s.niv.corda&&s.a.corda.at==='c08'&&(s.caixa<45||(s.dando&&s.caixa<96));
    if(corda&&!urgente){monitor(s,true);camera(s,'c08');darCorda(s,true);return}
    if(s.monitor)monitor(s,false);
    if(s.monitor)return;
    if(querE!==s.porta.esq)porta(s,'esq');
    if(querD!==s.porta.dir)porta(s,'dir');
    luz(s,'duto',!!bobo);
    if(raposa){s._p=(s._p||0)+1;luz(s,'corredor',s._p%3<1)}else luz(s,'corredor',false);
  }

  T3.vigilia={HORA,NOITE,IDS,NOMES,DICAS,NIVEIS,niveisDe,cria,passo,porta,luz,mascara,monitor,camera,darCorda,naCamera,naSala,uso,relogio,robo};
})();
