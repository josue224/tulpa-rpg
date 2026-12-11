/* ==========================================================================
   TULPA RPG — Direção de cena: clima, cartões cinematográficos, mesa de som
   e música que abaixa sozinha. Carrega ANTES de js/61-init.js.
   IIFE: publica só T3.direcao.

   - Clima (M6.state.clima = {id, at}): só o Mestre escolhe; é uma camada de
     CSS sobre o mapa, que cada aparelho pode desligar (prefs.climaOff).
     Com "reduzir movimento" fica parada.
   - Cartão de cena: aviso ao vivo do Mestre (cast 'cartao'), some sozinho e
     nunca pega cliques. Nada é gravado no estado.
   - Mesa de som: efeitos sintetizados no mesmo motor do js/19 (cast 'sfx'),
     respeitando o som de cada aparelho, a aba muda e o Arcade aberto.
   - Abaixar a música: fator local MU6.soft (separado do MU6.duck dos jogos de
     ritmo), enquanto toca um efeito, um cartão ou alguém fala na call.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__direcao)return;
  window.__direcao=true;

  var CLIMAS=[
    ['','☀ Limpo',''],
    ['chuva','🌧 Tempestade','rain'],
    ['nevoa','🌫 Névoa densa','noir'],
    ['estatica','📼 Estática VHS','terror'],
    ['breu','🕯 Breu e tensão','terror'],
    ['brasas','🔥 Brasas e caos','combat']
  ];
  var SONS=[
    ['porta','🚪 Porta',1.6],['trovao','⛈ Trovão',3],['radio','📻 Estática',1.4],['coracao','💓 Batimento',2.6],
    ['choque','⚡ Estalo',.8],['emf','📟 Bipe EMF',1.8],['sino','🔔 Sino',3],['suspense','🎻 Suspense',3.2]
  ];
  var ESTILOS=[['cena','Cena'],['alerta','Interferência'],['fita','Fita K7']];
  var por=function(l,id){for(var i=0;i<l.length;i++)if(l[i][0]===id)return l[i];return null};
  var quieto=function(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};

  /* ---------- efeitos sonoros ---------- */
  function som(nome,fn){S5['sfx_'+nome]=fn}
  som('porta',function(t){for(var i=0;i<9;i++){var f=150+Math.sin(i*2.1)*55+i*14;o5('sawtooth',f,t+i*.12,.14,{to:f*1.16,gain:.035,wet:.25})}n5(t+1.15,.2,{freq:240,type:'lowpass',gain:.3})});
  som('trovao',function(t){n5(t,.1,{freq:3600,type:'highpass',gain:.16});n5(t+.07,2.6,{freq:620,to:60,type:'lowpass',gain:.55,wet:.7});o5('sine',58,t+.1,2.2,{to:26,gain:.2})});
  som('radio',function(t){for(var i=0;i<14;i++)n5(t+i*.085,.07,{freq:900+Math.random()*3800,q:1+Math.random()*5,gain:.05+Math.random()*.1});o5('sine',1900,t+.2,.9,{to:520,gain:.025})});
  som('coracao',function(t){for(var i=0;i<3;i++){var b=t+i*.85;o5('sine',68,b,.14,{to:42,gain:.3,wet:.1});o5('sine',62,b+.24,.16,{to:38,gain:.2,wet:.1})}});
  som('choque',function(t){for(var i=0;i<10;i++){var q=t+Math.random()*.5;n5(q,.02,{freq:4200+Math.random()*3000,type:'highpass',gain:.2});o5('square',90+Math.random()*900,q,.03,{gain:.035})}});
  som('emf',function(t){var a=0;for(var i=0;i<11;i++){o5('square',1180+(i%2)*260,t+a,.06,{gain:.035,wet:.1});a+=.24-i*.016}});
  som('sino',function(t){[[392,.11,2.8],[784,.045,2.2],[1054,.03,1.6],[1568,.015,1]].forEach(function(p){o5('sine',p[0],t,p[2],{gain:p[1],attack:.006,wet:.85})})});
  som('suspense',function(t){[73.4,77.8,110,155.6].forEach(function(f,i){o5('sawtooth',f,t,2.8,{to:f*1.04,gain:.03,attack:1.1+i*.15,wet:.7})});o5('sine',2093,t+.8,2,{gain:.008,attack:1,wet:.9})});

  /* ---------- música que abaixa sozinha ---------- */
  var ate=0,alvoFx=1;
  function abaixa(seg,nivel){ate=Math.max(ate,Date.now()+seg*1000);alvoFx=nivel||.35}
  function falando(){
    if(typeof V8==='undefined'||!V8.on)return false;
    if(V8.me.speaking)return true;
    var s=V8.states;for(var u in s)if(s[u]&&s[u].speaking&&Date.now()-s[u].at<6000)return true;
    return false;
  }
  var ultimaFala=0;
  function ducking(){
    var alvo=1,agora=Date.now();
    if(prefs.autoDuck!==false){
      if(falando())ultimaFala=agora;
      if(agora-ultimaFala<900)alvo=.45;
      if(agora<ate)alvo=Math.min(alvo,alvoFx);
    }
    var v=MU6.soft==null?1:MU6.soft;
    if(Math.abs(v-alvo)<.005){if(v!==alvo){MU6.soft=alvo;applyVol6()}return}
    /* desce depressa, volta devagar */
    MU6.soft=v+(alvo-v)*(alvo<v?.6:.18);
    applyVol6();
  }
  setInterval(function(){try{if(camp3())ducking()}catch(e){}},150);

  function toca(id){
    var s=por(SONS,id);if(!s||MU6.hold)return;
    abaixa(s[2],.35);fx5('sfx_'+id);
  }

  /* ---------- clima ---------- */
  var camada=null;
  function climaAtual(){var c=M6.state&&M6.state.clima;return c&&por(CLIMAS,c.id)?c.id:''}
  function pintaClima(){
    var st=MAP7.stage;if(!st||!MAP7.cv||MAP7.cv.parentNode!==st)return;
    var id=prefs.climaOff?'':climaAtual();
    if(camada&&(!camada.isConnected||camada.parentNode!==st))camada=null;
    if(!id){if(camada){camada.remove();camada=null}return}
    if(!camada){
      camada=document.createElement('div');camada.setAttribute('aria-hidden','true');
      camada.innerHTML='<i></i><i></i>';
      /* logo depois do mapa: fica por baixo das ferramentas e menus */
      st.insertBefore(camada,MAP7.cv.nextSibling);
    }
    var cls='dc-clima dc-'+id;if(camada.className!==cls)camada.className=cls;
  }
  function defineClima(id,comTrilha){
    if(!isGM6()||!por(CLIMAS,id))return false;
    setState6({clima:id?{id:id,at:Date.now()}:null});
    var amb=por(CLIMAS,id)[2];
    if(comTrilha&&amb)playAmbient6(amb);
    /* Limpo: o som ambiente de clima também acaba (música de arquivo ou link não é mexida) */
    else if(!id){var m=M6.state&&M6.state.music;if(m&&m.amb)stopMusic6()}
    return true;
  }

  /* ---------- cartão de cena ---------- */
  var cartao=null,some=0,digita=0;
  function limpaCartao(){clearTimeout(some);clearInterval(digita);if(cartao){cartao.remove();cartao=null}}
  function mostraCartao(c){
    var titulo=String(c&&c.title||'').trim().slice(0,80);if(!titulo)return;
    var sub=String(c.sub||'').trim().slice(0,160),estilo=por(ESTILOS,c.style)?c.style:'cena';
    limpaCartao();
    cartao=document.createElement('div');cartao.className='dc-card dc-card-'+estilo;
    cartao.setAttribute('role','status');cartao.setAttribute('aria-live','assertive');
    var box=document.createElement('div'),sm=document.createElement('small'),b=document.createElement('b'),p=document.createElement('p');
    sm.textContent=estilo==='alerta'?'⚠ ALERTA':estilo==='fita'?'● REC · REGISTRO':'';
    b.textContent=titulo;p.textContent=sub;
    if(sm.textContent)box.appendChild(sm);box.appendChild(b);if(sub)box.appendChild(p);
    cartao.appendChild(box);(document.fullscreenElement||document.body).appendChild(cartao);
    if(estilo==='fita'&&!quieto()){
      /* o leitor de tela recebe a frase inteira; a digitação é só visual */
      b.setAttribute('aria-label',titulo);var n=0;b.textContent='';
      digita=setInterval(function(){n++;b.textContent=titulo.slice(0,n);if(n>=titulo.length)clearInterval(digita)},55);
    }
    abaixa(estilo==='cena'?4:3,.5);
    if(!MU6.hold)fx5(estilo==='alerta'?'sfx_radio':estilo==='fita'?'sfx_choque':'sfx_sino');
    some=setTimeout(limpaCartao,5600);
  }
  var ultimoCartao=0;
  function enviaCartao(c){
    if(!isGM6()||!String(c.title||'').trim())return false;
    if(Date.now()-ultimoCartao<1200)return false;ultimoCartao=Date.now();
    var d={title:String(c.title).slice(0,80),sub:String(c.sub||'').slice(0,160),style:c.style};
    cast6({t:'cartao',c:d});mostraCartao(d);
    window.dispatchEvent(new CustomEvent('tulpa:cartao',{detail:d}));
    return true;
  }
  function enviaSom(id){
    if(!isGM6()||!por(SONS,id))return false;
    cast6({t:'sfx',id:id});toca(id);return true;
  }
  onCast6(function(p){
    if(!p||p.from!==gmUid7()||p.from===uid3())return;
    if(p.t==='cartao')mostraCartao(p.c||{});
    else if(p.t==='sfx')toca(String(p.id));
  });

  /* ---------- painel ---------- */
  var painel=null,trilha=true;
  function bt(attr,val,txt,extra){return '<button type="button" class="btn small" data-'+attr+'="'+val+'"'+(extra||'')+'>'+txt+'</button>'}
  function monta(){
    var st=MAP7.stage,gm=isGM6();
    if(painel&&painel.isConnected&&painel.parentNode===st&&painel.dataset.gm===String(gm))return painel;
    if(painel)painel.remove();
    painel=document.createElement('div');painel.className='mv-quick dc-painel';painel.hidden=true;painel.dataset.gm=String(gm);
    painel.setAttribute('role','dialog');painel.setAttribute('aria-label',gm?'Direção de cena':'Efeitos da cena neste aparelho');
    var h='<div class="mv-head"><b>🎬 '+(gm?'Direção de cena':'Efeitos da cena')+'</b><button type="button" class="mv-x" data-dc="x" aria-label="Fechar">✕</button></div>';
    if(gm){
      h+='<h5>Clima para todos</h5><div class="dc-grade">'+CLIMAS.map(function(c){return bt('clima',c[0],c[1],' aria-pressed="false"')}).join('')+'</div>'+
        '<label class="dc-check"><input type="checkbox" data-in="trilha"> Trocar a trilha ambiente junto</label>'+
        '<h5>Cartão de cena</h5><label>Estilo <select data-in="estilo">'+ESTILOS.map(function(e){return '<option value="'+e[0]+'">'+e[1]+'</option>'}).join('')+'</select></label>'+
        '<label>Título <input type="text" data-in="titulo" maxlength="80" placeholder="Cena 02: A mansão na ilha"></label>'+
        '<label>Linha de baixo <input type="text" data-in="sub" maxlength="160" placeholder="Opcional"></label>'+
        '<button type="button" class="btn small primary" data-dc="cartao">Exibir para todos</button>'+
        '<h5>Efeitos sonoros</h5><div class="dc-grade">'+SONS.map(function(s){return bt('sfx',s[0],s[1])}).join('')+'</div>';
    }
    h+='<h5>Neste aparelho</h5><label class="dc-check"><input type="checkbox" data-in="ver"> Mostrar o clima sobre o mapa</label>'+
      '<label class="dc-check"><input type="checkbox" data-in="duck"> Abaixar a música com efeitos e falas</label>';
    painel.innerHTML=h;
    painel.addEventListener('pointerdown',function(e){e.stopPropagation()});
    painel.addEventListener('wheel',function(e){e.stopPropagation()},{passive:true});
    painel.addEventListener('keydown',function(e){
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fecha()}
      else if(e.key==='Enter'&&e.target.matches('input[type=text]')){e.preventDefault();exibir()}
    });
    painel.addEventListener('change',function(e){
      var k=e.target.dataset.in;
      if(k==='trilha')trilha=e.target.checked;
      else if(k==='ver'){prefs.climaOff=!e.target.checked;savePrefs();pintaClima()}
      else if(k==='duck'){prefs.autoDuck=e.target.checked;savePrefs()}
    });
    painel.addEventListener('click',function(e){
      var b=e.target.closest('button');if(!b)return;
      if(b.dataset.dc==='x')fecha();
      else if(b.dataset.dc==='cartao')exibir();
      else if(b.dataset.clima!==undefined){defineClima(b.dataset.clima,trilha);atualiza()}
      else if(b.dataset.sfx)enviaSom(b.dataset.sfx);
    });
    st.appendChild(painel);
    return painel;
  }
  function exibir(){
    var q=function(k){return painel.querySelector('[data-in='+k+']')};
    if(!q('titulo').value.trim()){q('titulo').focus();toast('Escreva o título do cartão.');return}
    if(enviaCartao({title:q('titulo').value,sub:q('sub').value,style:q('estilo').value}))toast('🎬 Cartão enviado para a mesa.');
  }
  function atualiza(){
    if(!painel)return;
    var cur=climaAtual();
    painel.querySelectorAll('[data-clima]').forEach(function(b){var on=b.dataset.clima===cur;b.setAttribute('aria-pressed',String(on));b.classList.toggle('primary',on)});
    var set=function(k,v){var el=painel.querySelector('[data-in='+k+']');if(el&&el.checked!==v)el.checked=v};
    set('trilha',trilha);set('ver',!prefs.climaOff);set('duck',prefs.autoDuck!==false);
  }
  function abre(){
    if(!MAP7.stage||!MAP7.cv||!MAP7.cv.getClientRects().length)return false;
    try{T3.mesaViva&&T3.mesaViva.close()}catch(e){}
    var p=monta();p.hidden=false;MAP7.stage.classList.add('mv-on');atualiza();
    p.querySelector('.mv-x').focus({preventScroll:true});
    return true;
  }
  function fecha(){
    if(!painel||painel.hidden)return;
    var had=painel.contains(document.activeElement);painel.hidden=true;MAP7.stage.classList.remove('mv-on');
    if(had&&MAP7.cv)MAP7.cv.focus({preventScroll:true});
  }
  function alterna(){if(painel&&!painel.hidden)fecha();else abre()}

  var _kok=keyOk10;
  keyOk10=function(e){if(e.target&&e.target.closest&&e.target.closest('.dc-painel'))return false;return _kok.apply(this,arguments)};

  function botao(){
    var bar=$('mapTools');if(!bar||bar.querySelector('.dc-open'))return;
    var row=bar.querySelector('.mt-row');if(!row)return;
    var b=document.createElement('button');b.type='button';b.className='mt-btn dc-open';b.textContent='🎬';
    b.title=isGM6()?'Direção de cena: clima, cartões e sons':'Efeitos da cena neste aparelho';
    b.setAttribute('aria-label',b.title);b.onclick=alterna;
    row.appendChild(b);
  }
  var _mt=mapTools7;
  mapTools7=function(){var out=_mt.apply(this,arguments);try{botao()}catch(e){}return out};
  setInterval(function(){try{if(MAP7.cv&&camp3()){botao();pintaClima()}}catch(e){}},1500);
  onState6(function(){try{pintaClima();atualiza()}catch(e){console.warn('[cena] clima',e)}});
  M6.hooks.leave.push(function(){limpaCartao();fecha();ate=0;MU6.soft=1;if(camada){camada.remove();camada=null}if(painel){painel.remove();painel=null}});

  T3.direcao={clima:defineClima,cartao:enviaCartao,som:enviaSom,mostra:mostraCartao,open:abre,close:fecha,pinta:pintaClima,
    climas:CLIMAS,sons:SONS,duck:abaixa};
})();
