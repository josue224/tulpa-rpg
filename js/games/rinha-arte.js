/* ===================================================================
   RINHA DE TULPAS · arte e som (T3.rinhaArte)
   Arenas pintadas em tools/rinha/arte.py, sons em audio.py.
   Só visual e som: golpes, dano, rede e pontuação são os de js/56.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.rinhaArte)return;
  const ARTE='2873c4ffdb';
  const SOM={lamina_bloqueio:'bloqueio',queda_corpo:'queda',jg_impulso:'dash',jg_poder:'especial',jg_supremo:'supremo',bb2:'leve',bb4:'forte',bb7:'pesado',teleporte:'teleporte',gongo:'gongo',vence:'vence',torcida:'torcida'};

  function cria(k){
    const K=T3.estudio?.pacote('rinha',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    ['fundo_'+k,'meio_'+k,'piso_'+k].forEach(n=>K.img(n));
    let acaba=false,abriu=false;
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};
    /* cenário inteiro pintado; a torcida e os brilhos continuam por conta do js/56 */
    function cenario(x,cam){
      const f=pega('fundo_'+k),m=pega('meio_'+k),p=pega('piso_'+k);if(!f||!m||!p)return false;
      x.drawImage(f,0,0,800,450);x.drawImage(m,-40-cam*.16,0,880,450);return true}
    const piso=x=>{const p=pega('piso_'+k);if(!p)return false;x.drawImage(p,-20,375,840,76);return true};
    const evento=n=>{const s=SOM[n];if(s)toca(s,{taxa:s==='leve'||s==='forte'?.92+Math.random()*.16:1})};
    const ambiente=on=>{if(!abriu){abriu=true;evento('gongo')}if(!acaba)R.laco('l_'+k,on?.5:0)};
    return{cenario,piso,evento,ambiente,calar(){R.laco('l_'+k,0)},fim(){acaba=true;R.fim()}};
  }
  T3.rinhaArte={cria};
})();
