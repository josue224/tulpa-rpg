/* ===================================================================
   COLETA DE ESSÊNCIA · arte e som (T3.coletaArte)
   Oficina pintada em tools/coleta/arte.py, sons em audio.py.
   Só visual e som: queda, receitas, rede e pontuação são as de js/59.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.coletaArte)return;
  const ARTE='ff4970fd0d';
  const SOM={alerta_inimigo:'chefe',jg_bolha:'bolha',jg_bom:'pega',jg_dano:'dano',jg_estoura:'explode',jg_fase:'onda',jg_impulso:'dash',jg_linha:'trinca',jg_poder:'poder',jg_porta:'porta',jg_quebra:'quebra',jg_supremo:'vence',gelo:'gelo',vence:'vence',derrota:'derrota'};

  function cria(){
    const K=T3.estudio?.pacote('coleta',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    K.img('fundo_v');K.img('fundo_o');
    let acaba=false;
    const fundo=ouro=>{const im=K.img('fundo_'+(ouro?'o':'v'));return K.pronta(im)?im:null};
    const evento=n=>{const s=SOM[n];if(s&&!acaba)R.toca(s,{taxa:s==='pega'?.94+Math.random()*.14:1})};
    const ambiente=on=>{if(!acaba)R.laco('l_coleta',on?.4:0)};
    return{fundo,evento,ambiente,calar(){R.laco('l_coleta',0)},fim(){acaba=true;R.fim()}};
  }
  T3.coletaArte={cria};
})();
