/* ===================================================================
   FUGA ALÉM DO VÉU · arte (T3.fugaArte)
   Um cenário distante pintado por fase (tools/fuga/arte.py). A música e os sons
   continuam os de js/60zzz-banda.js; mapa, física e pontuação não mudam.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.fugaArte)return;
  const ARTE='89c5e0ab29';
  function cria(si){
    const K=T3.estudio?.pacote('fuga',ARTE);if(!K)return null;
    K.img('longe_'+si);
    return{longe(){const im=K.img('longe_'+si);return K.pronta(im)?im:null}};
  }
  T3.fugaArte={cria};
})();
