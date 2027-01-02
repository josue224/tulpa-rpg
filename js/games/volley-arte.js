/* ===================================================================
   TULPA VOLLEY · arte e som (T3.volleyArte)
   Quadras, pisos e bolas pintados em tools/volley/arte.py, sons em audio.py.
   Só visual e som: física, toques, rede e pontuação são os de js/58.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.volleyArte)return;
  const ARTE='7322addb5d';
  const SOM={bola:'toque',jg_aviso:'aviso',jg_bom:'ponto',jg_golpe:'corte',jg_impulso:'dash',jg_poder:'poder',jg_pulo:'pulo',ritual_natureza:'raiz',vence:'vence',derrota:'derrota',torcida:'torcida'};

  function cria(ar){
    const K=T3.estudio?.pacote('volley',ARTE);if(!K)return null;
    const R=K.radio(),q=['normal','vento','lua','pesada'].includes(ar)?ar:'normal';
    Object.values(SOM).forEach(n=>R.pega(n));
    ['fundo_'+q,'piso_'+q,'bola_n','bola_fire','bola_heavy'].forEach(n=>K.img(n));
    let acaba=false;
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    function veste(art){
      const v={...art};
      art.bg=()=>pega('fundo_'+q)||v.bg();
      art.floor=()=>pega('piso_'+q)||v.floor();
      art.ball=k=>pega('bola_'+k)||v.ball(k);
      return art}
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};
    const evento=n=>{const s=SOM[n];if(s)toca(s,{taxa:s==='toque'?.9+Math.random()*.22:1})};
    const ambiente=on=>{if(!acaba)R.laco('l_'+q,on?.42:0)};
    return{veste,evento,ambiente,calar(){R.laco('l_'+q,0)},fim(){acaba=true;R.fim()}};
  }
  T3.volleyArte={cria};
})();
