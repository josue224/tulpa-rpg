/* ==========================================================================
   TULPA RPG · A ficha sente e o papel responde
   Carrega ANTES de js/61-init.js. IIFE, sem globais.
   - Ficha aberta: perder Vital, Essência ou Lucidez pulsa a borda na cor do
     recurso; com um quarto ou menos, a borda fica respirando.
   - Bancada: o dossiê se desdobra ao abrir e o selo bate como carimbo.
   Só visual e som: lê os valores, não grava nada e não muda regra.
   ========================================================================== */
(function(){
  'use strict';
  if(document.getElementById('fsente'))return;
  const som=id=>{try{T3.som?.play(id)}catch(e){}};
  const veu=document.createElement('div');veu.id='fsente';veu.setAttribute('aria-hidden','true');veu.innerHTML='<i></i><b></b>';
  document.body.appendChild(veu);
  const pulso=veu.firstChild,fundo=veu.lastChild;
  const REC=[['vital','vt','vital'],['essence','es','essencia'],['lucidity','luc','lucidez']];
  let quem=null,antes=null,baixo='';

  function olha(){
    if(document.hidden)return;
    if(!document.body.classList.contains('sheet-view')||document.body.classList.contains('doc-open')){if(!veu.hidden)veu.hidden=true;quem=null;return}
    let mx,agora;
    try{mx=dmax(data);agora=REC.map(r=>Number(data[r[0]])||0)}catch(e){return}
    if(veu.hidden)veu.hidden=false;
    /* o pior recurso em um quarto ou menos; Vital pesa mais, depois Lucidez */
    const crit=[0,2,1].find(i=>mx[REC[i][1]]>0&&agora[i]<=mx[REC[i][1]]/4);
    const tom=crit===undefined?'':REC[crit][2];
    if(tom!==baixo){baixo=tom;fundo.className=tom}
    if(quem===activeCharacterId&&antes){
      const i=REC.findIndex((r,k)=>agora[k]<antes[k]);
      if(i>=0){
        pulso.className='';void pulso.offsetWidth;pulso.className=REC[i][2]+' vai';
        som(REC[i][0]==='vital'&&agora[0]<=mx.vt/4?'coracao':'ui_perigo');
      }
    }
    quem=activeCharacterId;antes=agora;
  }
  veu.hidden=true;
  setInterval(olha,400);

  /* ---------- Bancada ---------- */
  function liga(raiz){
    const det=raiz.querySelector('#bnDetail');if(!det||det.dataset.papel)return;
    det.dataset.papel='1';let ult='';
    new MutationObserver(()=>{
      const doc=det.querySelector('.bn-doc');if(!doc){ult='';return}
      const id=doc.querySelector('.bn-ccode')?.textContent+'|'+doc.querySelector('h2')?.textContent;
      /* o mesmo documento redesenhado não repete a cena */
      if(id===ult)return;ult=id;
      doc.classList.add('pp-abre');som('papel_folha');
      if(doc.querySelector('.bn-seal'))setTimeout(()=>{if(doc.isConnected)som('carimbo')},330);
    }).observe(det,{childList:true});
  }
  const pega=()=>{const r=document.getElementById('bn60r');if(r){liga(r);return true}return false};
  if(!pega()){const o=new MutationObserver(()=>{if(pega())o.disconnect()});o.observe(document.body,{childList:true})}
})();
