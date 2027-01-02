/* ===================================================================
   RITUAL RHYTHM · arte (T3.rhythmArte)
   Um santuário pintado por Semana (tools/rhythm/arte.py). A música e o som
   continuam os de js/60zzz-banda.js: janelas, notas e pontuação não mudam.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.rhythmArte)return;
  const ARTE='88e8eee793';
  function veste(art){
    const K=T3.estudio?.pacote('rhythm',ARTE);if(!K)return art;
    ['fe','nat','ine','ilu','ver'].forEach(k=>K.img('palco_'+k));
    const bg=art.bg;
    art.bg=T=>{const im=K.img('palco_'+T.wk.k);return K.pronta(im)?im:bg(T)};
    return art;
  }
  T3.rhythmArte={veste};
})();
