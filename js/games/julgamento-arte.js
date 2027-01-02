/* ===================================================================
   JULGAMENTO DA ESSÊNCIA · arte e som (T3.julgamentoArte)
   Tribunais pintados em tools/julgamento/arte.py, sons em audio.py.
   Só visual e som: balas, turnos, rede e pontuação são os de js/55.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.julgamentoArte)return;
  const ARTE='ff0097a724';
  const SOM={jg_dano:'dano',lamina_bloqueio:'bloqueio',jg_letra:'letra',jg_golpe:'golpe',jg_supremo:'critico',ui_erro:'erro',jg_bom:'cura',jg_pega:'item',jg_vitoria:'vence',jg_derrota:'derrota'};

  function cria(bk){
    const K=T3.estudio?.pacote('julgamento',ARTE);if(!K)return null;
    const R=K.radio();
    [...Object.values(SOM),'martelo'].forEach(n=>R.pega(n));
    K.img('palco_'+bk);
    let acaba=false,abriu=false;
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};
    const palco=()=>{const im=K.img('palco_'+bk);return K.pronta(im)?im:null};
    const evento=n=>{const s=SOM[n];if(s)toca(s,{taxa:s==='letra'?.9+Math.random()*.2:1})};
    const ambiente=on=>{if(!abriu){abriu=true;toca('martelo')}if(!acaba)R.laco('l_'+bk,on?.45:0)};
    return{palco,evento,ambiente,calar(){R.laco('l_'+bk,0)},fim(){acaba=true;R.fim()}};
  }
  T3.julgamentoArte={cria};
})();
