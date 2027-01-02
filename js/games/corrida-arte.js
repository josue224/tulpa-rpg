/* ===================================================================
   CORRIDA DO VÉU · arte e som (T3.corridaArte)
   Terrenos e enfeites pintados em tools/corrida/arte.py, sons em audio.py.
   Só visual e som: pista, física, rede e pontuação são as de js/52.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.corridaArte)return;
  const ARTE='b7bea5d3bf';
  const SOM={jg_bom:'bom',jg_dano:'batida',jg_derrapa:'derrapa',jg_fase:'volta',jg_pega:'pega',jg_poder:'poder',jg_sobe:'solta',jg_vitoria:'vence',turbo:'turbo'};

  function cria(){
    const K=T3.estudio?.pacote('corrida',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    for(let i=0;i<4;i++){K.img('chao'+i);for(let k=0;k<4;k++)K.img('e'+i+'_'+k)}
    let acaba=false,pista=-1;
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    /* o terreno e os quatro enfeites do circuito, só quando todos chegaram */
    const terreno=i=>{const chao=pega('chao'+i),enf=[0,1,2,3].map(k=>pega('e'+i+'_'+k));return chao&&enf.every(Boolean)?{chao,enf}:null};
    const evento=n=>{const s=SOM[n];if(s&&!acaba)R.toca(s,{taxa:s==='derrapa'?.9+Math.random()*.2:1})};
    const ambiente=(on,i)=>{if(acaba)return;if(pista>=0&&pista!==i)R.laco('l_'+pista,0);pista=i;R.laco('l_'+i,on?.4:0)};
    return{terreno,evento,ambiente,calar(){if(pista>=0)R.laco('l_'+pista,0)},fim(){acaba=true;R.fim()}};
  }
  T3.corridaArte={cria};
})();
