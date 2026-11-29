/* ===================================================================
   TULPA · Onda 6 — 📱 CONTROLE POR INCLINAÇÃO e VIBRAÇÃO
   ------------------------------------------------------------------
   Salto Astral, Corrida do Véu e Coleta de Essência aceitam inclinar o
   celular. O jogo só lê T3.giro.value() (de -1 a 1, ou null) quando
   nenhum botão está apertado e nenhum dedo está na tela: o toque sempre
   ganha. Sem sinal do sensor, value() é null e tudo segue pelo toque.
   - iPhone: o navegador pede permissão, e só dentro de um toque no botão.
   - Retrato usa a inclinação lateral (gamma); deitado, a outra (beta),
     com o sinal do lado para o qual o aparelho foi virado.
   - Preferência e sensibilidade ficam neste aparelho (tulpa_giro).
   - O ouvinte do sensor só existe durante uma partida compatível.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcCtl60zj)return;
  window.__arcCtl60zj=true;

  const GAMES={salto:1,corrida:1,coleta:1},KEY='tulpa_giro';
  const DEAD=2.5,FULL=20;
  const P={on:false,sens:100};
  try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s){P.on=!!s.on;if(isFinite(s.sens))P.sens=Math.max(50,Math.min(200,+s.sens))}}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
  const G={listening:false,raw:null,zero:null,at:0,granted:false,note:'',timer:0,angle:null};
  const supported=()=>'DeviceOrientationEvent' in window;
  const needsAsk=()=>supported()&&typeof window.DeviceOrientationEvent.requestPermission==='function';

  const angle=()=>{const a=window.screen?.orientation?.angle;const v=typeof a==='number'?a:Number(window.orientation)||0;return((v%360)+360)%360};
  function onTilt(e){
    const b=e.beta,g=e.gamma;if(b==null&&g==null)return;
    const a=angle();
    const raw=a===90?+b:a===270?-b:a===180?-g:+g;if(!isFinite(raw))return;
    /* virou a tela: o centro volta a ser o aparelho "reto" nesse novo sentido */
    if(G.angle!==a){if(G.angle!==null)G.zero=0;G.angle=a}
    G.raw=raw;G.at=performance.now();
    if(G.zero===null)G.zero=Math.max(-25,Math.min(25,raw));
    if(G.note){G.note='';paint()}
  }
  function value(){
    if(!G.listening||G.raw===null||performance.now()-G.at>1000)return null;
    const d=G.raw-(G.zero||0),m=Math.abs(d);
    if(m<=DEAD)return 0;
    const full=FULL*100/P.sens;
    return Math.sign(d)*Math.min(1,(m-DEAD)/Math.max(1,full-DEAD));
  }
  function start(){
    if(G.listening||!supported())return;
    G.listening=true;G.raw=null;G.zero=null;G.angle=null;G.at=0;G.note='Aguardando o sensor…';
    window.addEventListener('deviceorientation',onTilt);
    clearTimeout(G.timer);
    G.timer=setTimeout(()=>{if(G.listening&&G.raw===null){stop();G.note='Este aparelho não mandou sinal do sensor. O toque continua valendo.';paint()}},1800);
    paint();
  }
  function stop(){
    clearTimeout(G.timer);
    if(G.listening){window.removeEventListener('deviceorientation',onTilt);G.listening=false;G.raw=null;G.note=''}
    paint();
  }
  function calibrate(){if(G.raw===null)return false;G.zero=G.raw;fx5('confirm');G.note='Centro marcado nesta posição.';paint();setTimeout(()=>{if(G.note.startsWith('Centro')){G.note='';paint()}},1800);return true}
  /* chamado dentro do toque no botão (o iPhone exige isso) */
  async function enable(){
    if(!supported()){G.note='Este navegador não tem sensor de inclinação.';paint();return false}
    if(needsAsk()&&!G.granted){
      let r='denied';
      try{r=await window.DeviceOrientationEvent.requestPermission()}catch(e){console.warn('[giro] permissão',e)}
      if(r!=='granted'){G.note='O navegador não liberou o sensor. Libere o movimento nos ajustes do navegador ou jogue pelo toque.';paint();return false}
      G.granted=true;
    }
    P.on=true;save();start();return true;
  }
  function disable(){P.on=false;save();stop();G.note='';paint()}

  /* ---------- barra dentro da partida ---------- */
  const PHONE='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="8" y="4" width="8" height="16" rx="2" transform="rotate(-20 12 12)"/><path d="M3.500 8.500a10 10 0 000 7M20.500 8.500a10 10 0 010 7"/></svg>';
  function bar(){
    const game=document.querySelector('#mgMain .mg-game'),stage=document.getElementById('mgStage');if(!game||!stage||document.getElementById('giro60'))return;
    const b=document.createElement('div');b.id='giro60';b.className='giro60';b.setAttribute('role','group');b.setAttribute('aria-label','Controle por inclinação');
    b.innerHTML=`<button type="button" class="giro-b" id="giroOn" aria-pressed="false">${PHONE}<span></span></button><button type="button" class="giro-b" id="giroCal" hidden>Centralizar</button><label class="giro-s" hidden><span>Sensibilidade</span><input type="range" id="giroSens" min="50" max="200" step="10" value="${P.sens}"></label><p class="giro-n" id="giroNote" role="status"></p>`;
    game.insertBefore(b,stage);
    b.querySelector('#giroOn').onclick=()=>{G.listening?disable():enable()};
    b.querySelector('#giroCal').onclick=()=>calibrate();
    b.querySelector('#giroSens').oninput=e=>{P.sens=+e.target.value;save()};
    /* depois de mexer nos controles, o teclado volta para o jogo */
    b.addEventListener('pointerup',e=>{if(e.target.closest('button'))setTimeout(()=>document.activeElement?.blur?.(),0)});
    paint();
  }
  function paint(){
    const b=document.getElementById('giro60');if(!b)return;
    const on=G.listening,btn=b.querySelector('#giroOn'),lbl=btn.querySelector('span');
    const txt=on?'Inclinação ligada':P.on&&needsAsk()&&!G.granted?'Ativar inclinação':'Jogar inclinando';
    if(lbl.textContent!==txt)lbl.textContent=txt;
    if(btn.getAttribute('aria-pressed')!==String(on))btn.setAttribute('aria-pressed',String(on));
    const cal=b.querySelector('#giroCal'),sl=b.querySelector('.giro-s'),n=b.querySelector('#giroNote');
    if(cal.hidden===on)cal.hidden=!on;if(sl.hidden===on)sl.hidden=!on;
    if(n.textContent!==G.note)n.textContent=G.note;
  }
  function removeBar(){document.getElementById('giro60')?.remove()}

  {const _st=mgStartLocal;mgStartLocal=function(room){
    stop();const out=_st.apply(this,arguments);
    try{if(GAMES[room.g]&&supported()&&touch12()){bar();if(P.on&&(!needsAsk()||G.granted))start()}}catch(e){console.warn('[giro]',e)}
    return out}}
  {const _stop=mgStop;mgStop=function(){stop();return _stop.apply(this,arguments)}}
  {const _o=mgShowOver;mgShowOver=function(){stop();removeBar();return _o.apply(this,arguments)}}

  /* ---------- vibração curta nos botões de toque ---------- */
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'||!navigator.vibrate||!e.target.closest?.('#mgPad .mg-pb'))return;
    if(T3.ost&&!T3.ost.prefs().vib)return;
    try{navigator.vibrate(12)}catch(x){}
  },true);

  T3.giro={games:Object.keys(GAMES),value,start,stop,enable,disable,calibrate,
    setSens(v){P.sens=Math.max(50,Math.min(200,+v||100));save()},
    state:()=>({on:P.on,sens:P.sens,listening:G.listening,raw:G.raw,zero:G.zero,note:G.note,needsAsk:needsAsk()})};
})();
