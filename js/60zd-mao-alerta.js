/* ==========================================================================
   TULPA RPG — Bloco 1 · Onda 2 · Aviso grande de "Mão Levantada" (Mestre)
   Carrega ANTES de js/61-init.js. IIFE estrita: nenhum nome global novo.

   Quando um jogador levanta a mão (js/26), o aparelho do Mestre da campanha
   mostra um cartão grande em QUALQUER tela (Mesa, ficha, Manual, Bancada,
   Alterações, Arcade e mapa em tela cheia): avatar, nome, há quanto tempo,
   pulso, sino suave e "Atender / Baixar Mão". Várias mãos formam uma fila, na
   ordem em que subiram. Dá para minimizar (vira um selo que continua
   pulsando); mão nova reabre. O sino toca uma vez por mão levantada, mesmo
   depois de recarregar a página. Não é modal e não rouba o foco.
   Os jogadores continuam vendo só o indicador discreto de sempre.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__mao60)return;
  window.__mao60=true;

  var box=null,live=null,min=false,sig='',clock=0,told={},title='';

  S5.handBell=function(t){
    /* sino pequeno: parciais de sino com cauda longa, volume baixo */
    [[880,.07,1.6],[1318.5,.04,1.2],[2217,.015,.7]].forEach(function(p){o5('sine',p[0],t,p[2],{gain:p[1],attack:.006,wet:.7})});
    [[880,.045,1.3],[1318.5,.022,.9]].forEach(function(p){o5('sine',p[0],t+.34,p[2],{gain:p[1],attack:.006,wet:.7})});
  };

  /* só o Mestre DESTA campanha */
  function master(){
    var c=camp3();if(!c||!isGM6())return false;
    return !c.createdBy||!uid3()||c.createdBy===uid3();
  }
  function hands(){
    if(!master())return [];
    return handList13().filter(function(u){return u!==uid3()}).map(function(u){return{u:u,at:HAND13.hands[u],key:u+':'+HAND13.hands[u]}});
  }
  function store(){return 'tulpa_mao_ok_'+(camp3()?camp3().id:'x')+'_'+(uid3()||'x')}
  function rung(){try{var l=JSON.parse(localStorage.getItem(store())||'[]');return Array.isArray(l)?l:[]}catch(e){return[]}}
  /* toca o sino das mãos ainda não anunciadas (só na aba dona do áudio, que é quem as marca) */
  function ring(list){
    if(window.tulpaAbaMuda&&window.tulpaAbaMuda())return;
    var seen=rung(),fresh=list.filter(function(h){return seen.indexOf(h.key)<0&&!told['s'+h.key]});
    if(!fresh.length)return;
    fresh.forEach(function(h){told['s'+h.key]=1;seen.push(h.key)});
    try{localStorage.setItem(store(),JSON.stringify(seen.slice(-80)))}catch(e){}
    HAND13.beeps=(HAND13.beeps||0)+1;
    fx5('handBell');
  }
  function who(u){
    var ch=charOfUser6(u),player=M6.present&&M6.present[u]&&M6.present[u].name||(ch&&ch.ownerLabel)||'';
    var name=ch&&nm(ch)||player||'Jogador';
    return{name:String(name).slice(0,40),player:player&&player!==name?String(player).slice(0,40):'',data:ch?dOf6(ch):{name:name}};
  }
  function ago(at){
    var s=Math.max(0,Math.round((Date.now()-at)/1000));
    if(s<5)return 'agora mesmo';
    return s<60?'há '+s+' s':'há '+Math.floor(s/60)+' min';
  }
  function host(){return document.fullscreenElement||document.body}
  function place(){if(box&&box.parentNode!==host())host().appendChild(box)}
  function build(){
    box=document.createElement('section');box.id='maoAlerta';box.setAttribute('aria-label','Mãos levantadas');
    box.addEventListener('click',function(e){
      var b=e.target.closest('button');if(!b)return;
      e.stopPropagation();
      var a=b.getAttribute('data-ma');
      if(a==='min'){min=true;sig='';paint();var p=box&&box.querySelector('.ma-pill');if(p)p.focus()}
      else if(a==='max'){min=false;sig='';paint();var f=box&&box.querySelector('.ma-ok');if(f)f.focus()}
      else if(a==='talk'){
        /* a palavra é dada ao vivo: o jogador ouve o aviso e a mão baixa */
        var u=b.getAttribute('data-u'),vivo=M6.live;
        var tinha=box.contains(document.activeElement);handDown13(u);
        if(vivo)cast6({t:'palavra',to:u});
        if(tinha&&box){var nx=box.querySelector('.ma-ok');if(nx)nx.focus()}
      }
      else if(a==='ok'||a==='all'){
        var had=box.contains(document.activeElement);
        handDown13(a==='all'?'*':b.getAttribute('data-u'));
        if(had&&box){var n=box.querySelector('.ma-ok');if(n)n.focus()}
      }
    });
    place();
  }
  function announce(list){
    var fresh=list.filter(function(h){return !told['a'+h.key]});
    if(!fresh.length)return false;
    fresh.forEach(function(h){told['a'+h.key]=1});
    if(!live){live=document.createElement('div');live.id='maoLive';live.setAttribute('aria-live','assertive');live.setAttribute('role','alert');document.body.appendChild(live)}
    live.textContent='';
    var txt=fresh.map(function(h){return who(h.u).name}).join(', ')+(fresh.length>1?' levantaram a mão.':' levantou a mão.');
    setTimeout(function(){if(live)live.textContent=txt},60);
    return true;
  }
  function tabTitle(n){
    try{
      if(n){if(!title)title=document.title.replace(/^✋ \(\d+\) /,'');var t='✋ ('+n+') '+title;if(document.title!==t)document.title=t}
      else if(title){document.title=title;title=''}
    }catch(e){}
  }
  function clear(){
    if(box){box.remove();box=null}
    sig='';min=false;clearInterval(clock);clock=0;tabTitle(0);
    if(live)live.textContent='';
  }
  function times(){
    if(!box)return;
    var l=box.querySelectorAll('[data-at]');
    for(var i=0;i<l.length;i++){var t=ago(Number(l[i].getAttribute('data-at')));if(l[i].textContent!==t)l[i].textContent=t}
  }
  function item(h,i){
    var w=who(h.u);
    return '<li class="ma-item'+(i?'':' first')+'"><span class="ma-n" aria-hidden="true">'+(i+1)+'º</span><span class="ma-av" aria-hidden="true">'+av5(w.data,i?'sm':'xl')+'</span>'
      +'<span class="ma-who"><b>'+esc(w.name)+'</b><small>'+(w.player?esc(w.player)+' · ':'')+'<span data-at="'+h.at+'">'+ago(h.at)+'</span></small></span>'
      +'<button type="button" class="btn'+(i?' small':' primary')+' ma-ok" data-ma="ok" data-u="'+esc(h.u)+'" aria-label="Atender e baixar a mão de '+esc(w.name)+'">'+(i?'✓ Atender':'✓ Atender / Baixar Mão')+'</button>'
      +'<button type="button" class="btn small ma-talk" data-ma="talk" data-u="'+esc(h.u)+'" aria-label="Dar a palavra a '+esc(w.name)+'">🎙 Dar a palavra</button></li>';
  }
  function paint(){
    var list=hands();
    if(!list.length){if(box||title)clear();return}
    if(announce(list))min=false;
    ring(list);
    var s=(min?'m|':'o|')+list.map(function(h){var w=who(h.u);return h.key+w.name+((w.data&&w.data.avatar)||'').length}).join(',');
    if(!box){build();sig=''}
    place();
    tabTitle(list.length);
    if(s!==sig){
      sig=s;
      var n=list.length,first=who(list[0].u),focusU=box.contains(document.activeElement)?document.activeElement.getAttribute('data-u'):null;
      box.classList.toggle('min',min);
      box.innerHTML=min
        ?'<button type="button" class="ma-pill" data-ma="max" aria-label="'+n+(n>1?' mãos levantadas':' mão levantada')+'. Mostrar o aviso"><span class="ma-hand" aria-hidden="true">✋</span><b>'+n+'</b><span class="ma-pn">'+esc(first.name)+'</span></button>'
        :'<div class="ma-card"><div class="ma-head"><span class="ma-hand" aria-hidden="true">✋</span><h2>'+(n>1?n+' mãos levantadas':'Mão levantada')+'</h2><button type="button" class="btn small ma-min" data-ma="min" aria-label="Minimizar o aviso de mão levantada" title="Minimizar">–</button></div>'
          +'<ol class="ma-list">'+list.map(item).join('')+'</ol>'+(n>1?'<button type="button" class="btn small ma-all" data-ma="all">Baixar todas as mãos</button>':'')+'</div>';
      if(focusU){var f=box.querySelector('[data-u="'+(window.CSS&&CSS.escape?CSS.escape(focusU):focusU)+'"]');if(f)f.focus()}
    }
    times();
    if(!clock)clock=setInterval(times,1000);
  }
  function safe(){try{paint()}catch(e){console.warn('[mão] aviso',e)}}

  /* o aviso grande substitui o bipe e o recado pequeno do js/26 */
  handNew13=function(){};
  var _paint=handPaint13;
  handPaint13=function(){_paint.apply(this,arguments);safe()};
  T3.handPaint=handPaint13;
  onState6(safe);
  S5.palavra=function(t){o5('sine',660,t,.25,{gain:.06,wet:.6});o5('sine',990,t+.16,.5,{gain:.06,wet:.6})};
  onCast6(function(p){
    if(!p||p.t!=='palavra'||p.to!==uid3()||p.from!==gmUid7()||isGM6())return;
    fx5('palavra');toast('🎙 O Mestre te deu a palavra!');
  });
  /* duas abas do mesmo jogador: levantar ou abaixar numa vale para as duas */
  onCast6(function(p){
    if(!p||p.t!=='hand'||p.from!==uid3()||isGM6())return;
    var at=p.on?(Number(p.at)||Date.now()):0;
    if(!!M6.myHand===!!at)return;
    M6.myHand=at;HAND13.hands[uid3()]=at;
    try{sessionStorage.setItem(handKey13(),String(at))}catch(e){}
    trackMe6();handPaint13();
  });
  document.addEventListener('fullscreenchange',function(){if(box)place()});
  window.addEventListener('tulpa:abaudio',safe);
  M6.hooks.leave.push(function(){told={};clear()});
})();
