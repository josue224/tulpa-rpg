/* ===================================================================
   RITMO DA RESSONÂNCIA · arte (T3.ritmoArte)
   Um palco pintado por música, deitado e em pé (tools/ritmo/arte.py).
   A música e os instrumentos continuam os de js/games/ritmo.js.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.ritmoArte)return;
  const ARTE='46c9ee6e29';
  function cria(id){
    const K=T3.estudio?.pacote('ritmo',ARTE);if(!K)return null;
    K.img(id+'_h');K.img(id+'_v');
    return{fundo(emPe){const im=K.img(id+(emPe?'_v':'_h'));return K.pronta(im)?im:null}};
  }
  T3.ritmoArte={cria};
})();
