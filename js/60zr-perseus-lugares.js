/* ===================================================================
   TULPA · O PERSEUS MORA NA VILA — a janela do Perseus por lugar
   O menu e os botões levam à Vila; cada prédio abre a parte da janela
   que é dele (casa, boutique, mural, casas dos amigos). A janela é a
   mesma de sempre (js/33, js/41, js/60zk–60zn): aqui só se escondem as
   abas dos outros lugares e se põe o caminho de volta à Vila.
   Carrega depois do js/60zn, para ficar por cima das outras camadas.
   IIFE: não publica nada novo.
   =================================================================== */
(function(){
  'use strict';
  if(window.__lugares60zr)return;
  window.__lugares60zr=true;

  const PLACES={
    casa:{t:'🏠 Minha Casa',tabs:['room','deco']},
    boutique:{t:'🧵 Boutique do Perseus',tabs:['shop','deco','gacha','cos']},
    mural:{t:'📌 Mural da Praça',tabs:['miss','ach','rank']},
    visitas:{t:'👥 Casas dos amigos',tabs:['visit']}
  };
  const placeOf=tab=>{const cur=PS20.place;if(cur&&PLACES[cur].tabs.includes(tab))return cur;return Object.keys(PLACES).find(k=>PLACES[k].tabs.includes(tab))||'casa'};
  function toVila(){mgClose();if(T3.vilaOpen)T3.vilaOpen()}

  {const _pr=petRender20;petRender20=function(){
    const out=_pr.apply(this,arguments);
    try{
      const head=document.querySelector('#mgMain .pt-head');if(!head)return out;
      const id=PS20.place=placeOf(PS20.tab),P=PLACES[id];
      mgTitle(P.t);
      let shown=0;
      head.querySelectorAll('[data-ptab]').forEach(b=>{const on=P.tabs.includes(b.dataset.ptab);b.hidden=!on;if(on)shown++});
      const list=head.querySelector('.pt-tabs');if(list){list.hidden=shown<2;list.setAttribute('aria-label','Seções: '+P.t.replace(/^\S+ /,''))}
      if(!head.querySelector('#ptVila')){const b=document.createElement('button');b.type='button';b.id='ptVila';b.className='btn small pt-vila';b.textContent='🏘️ Voltar à Vila';b.onclick=toVila;head.insertBefore(b,list||null)}
    }catch(e){console.warn('[perseus] lugares',e)}
    return out;
  }}
  /* quem entrou pela vitrine volta para ela; os demais voltam para a Vila que está por baixo */
  {const _po=petOpen20;petOpen20=function(tab){
    const fromHub=MG.open&&MG.view==='hub';
    if(!(MG.open&&MG.view==='pet'))PS20.back=fromHub?'hub':'vila';
    PS20.place=null;
    return _po.apply(this,arguments);
  };T3.petOpen=petOpen20}
  {const _mb=mgBack;mgBack=function(){
    if(MG.view==='pet'&&PS20.back!=='hub'&&T3.vila&&T3.vila.state&&T3.vila.state()){mgClose();return}
    return _mb.apply(this,arguments);
  };T3.mgBack=mgBack}
})();
