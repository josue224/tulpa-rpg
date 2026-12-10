/* ==========================================================================
   TULPA RPG — Efeitos curtos de tela: Despertar na cor do Elemento e o sinal
   de Desfazer/Refazer. Só visual (não pega cliques e some sozinho).
   Carrega ANTES de js/61-init.js. IIFE: publica só T3.fxTela.
   ========================================================================== */
(function(){
  'use strict';
  if(T3.fxTela)return;
  function solta(el,ms){
    var vell=document.querySelector('.fxt');if(vell)vell.remove();
    el.setAttribute('aria-hidden','true');
    (document.fullscreenElement||document.body).appendChild(el);
    setTimeout(function(){el.remove()},ms);
  }
  function despertar(elemento){
    var d=document.createElement('div'),cor=(T3.mesaViva&&T3.mesaViva.colors[elemento])||'#ffe6a8';
    d.className='fxt fxt-desp';d.style.setProperty('--fxt',cor);
    var i=document.createElement('i'),b=document.createElement('b');b.textContent=String(elemento||'Despertar');
    d.appendChild(i);d.appendChild(b);
    solta(d,2400);
  }
  function historico(dir){
    var d=document.createElement('div');d.className='fxt fxt-hist';d.textContent=dir<0?'↶':'↷';
    solta(d,700);
  }
  T3.fxTela={despertar:despertar,historico:historico};
})();
