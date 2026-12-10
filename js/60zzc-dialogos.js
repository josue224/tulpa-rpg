/* ==========================================================================
   TULPA RPG — Diálogos no estilo do site, no lugar de alert/confirm/prompt
   Carrega ANTES de js/61-init.js. IIFE: publica só T3.dlg.

     await T3.dlg.confirm(texto, {titulo, ok, nao, perigo})  → true | false
     await T3.dlg.prompt(texto, valor, {titulo, ok, max})    → texto | null
     await T3.dlg.alert(texto, {titulo})                     → true

   Fica numa camada própria (não usa openModal): uma pergunta pode aparecer
   por cima de uma janela aberta sem apagar o que há nela, e entra dentro do
   elemento em tela cheia quando houver um. Um diálogo por vez; o resto espera.
   Em ação destrutiva o foco começa no "Cancelar".
   ========================================================================== */
(function(){
  'use strict';
  if(T3.dlg)return;
  var fila=[],atual=null,n=0;

  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}

  function mostra(){
    if(atual||!fila.length)return;
    atual=fila.shift();
    var o=atual.o,id='tdlg'+(++n),antes=document.activeElement;
    var fundo=el('div','tdlg'),caixa=el('div','tdlg-box');
    caixa.setAttribute('role','alertdialog');caixa.setAttribute('aria-modal','true');
    caixa.setAttribute('aria-labelledby',id+'t');caixa.setAttribute('aria-describedby',id+'m');
    var titulo=el('h3','tdlg-t',o.titulo||(atual.tipo==='alert'?'Aviso':atual.tipo==='prompt'?'Responda':'Confirmar'));titulo.id=id+'t';
    var msg=el('p','tdlg-m',atual.msg);msg.id=id+'m';
    caixa.appendChild(titulo);caixa.appendChild(msg);
    var campo=null;
    if(atual.tipo==='prompt'){
      campo=el('input','tdlg-in');campo.type='text';campo.value=atual.valor||'';campo.maxLength=o.max||200;
      campo.setAttribute('aria-labelledby',id+'m');caixa.appendChild(campo);
    }
    var linha=el('div','tdlg-act'),nao=null;
    if(atual.tipo!=='alert'){nao=el('button','btn tdlg-nao',o.nao||'Cancelar');nao.type='button';linha.appendChild(nao)}
    var sim=el('button','btn '+(o.perigo?'danger':'primary')+' tdlg-ok',o.ok||(atual.tipo==='alert'?'Entendi':'Confirmar'));sim.type='button';linha.appendChild(sim);
    caixa.appendChild(linha);fundo.appendChild(caixa);
    (document.fullscreenElement||document.body).appendChild(fundo);

    function fecha(aceitou){
      var pedido=atual;if(!pedido||pedido.fundo!==fundo)return;
      atual=null;fundo.remove();
      try{if(antes&&antes.isConnected&&antes.focus)antes.focus({preventScroll:true})}catch(e){}
      pedido.fim(pedido.tipo==='prompt'?(aceitou?campo.value:null):aceitou);
      mostra();
    }
    atual.fundo=fundo;atual.fecha=fecha;
    sim.onclick=function(){fecha(true)};
    if(nao)nao.onclick=function(){fecha(false)};
    /* só fecha no fundo se o toque começou e terminou nele */
    var noFundo=false;
    fundo.addEventListener('pointerdown',function(e){noFundo=e.target===fundo;e.stopPropagation()});
    fundo.addEventListener('click',function(e){e.stopPropagation();if(e.target===fundo&&noFundo)fecha(atual.tipo==='alert')});
    /* nenhuma tecla vaza para o mapa, o Arcade ou as outras janelas */
    fundo.addEventListener('keydown',function(e){
      e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();fecha(atual.tipo==='alert')}
      else if(e.key==='Enter'&&e.target===campo){e.preventDefault();fecha(true)}
      else if(e.key==='Tab'){
        var f=[].slice.call(caixa.querySelectorAll('input,button')),i=f.indexOf(document.activeElement);
        e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();
      }
    });
    (campo||(o.perigo&&nao)||sim).focus({preventScroll:true});
    if(campo)campo.select();
  }

  /* tecla com o foco fora do diálogo (clique no vazio da página) também não passa */
  window.addEventListener('keydown',function(e){
    if(!atual||atual.fundo.contains(e.target))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(e.key==='Escape')atual.fecha(atual.tipo==='alert');
    else{var b=atual.fundo.querySelector('.tdlg-nao,.tdlg-ok');if(b)b.focus()}
  },true);

  function pede(tipo,msg,valor,o){
    return new Promise(function(fim){
      fila.push({tipo:tipo,msg:String(msg),valor:valor,o:o||{},fim:fim});
      mostra();
    });
  }

  T3.dlg={
    confirm:function(msg,o){return pede('confirm',msg,'',o)},
    prompt:function(msg,valor,o){return pede('prompt',msg,valor,o)},
    alert:function(msg,o){return pede('alert',msg,'',o)},
    aberto:function(){return !!atual}
  };
})();
