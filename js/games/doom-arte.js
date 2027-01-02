/* ===================================================================
   DOOM: COLAPSO MENTAL · arte e som (T3.doomArte)
   Paredes, portas, chão e teto pintados em tools/doom/arte.py, sons em audio.py.
   Só visual e som: mapa, inimigos, rede e pontuação são os de js/55.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.doomArte)return;
  const ARTE='3bd2636ec7';
  const SOM={arma_mecanica:'mecanica',explosao:'explosao',jg_bom:'bom',jg_dano:'dor',jg_derrota:'derrota',jg_fase:'andar',jg_laser:'laser',jg_poder:'poder',jg_radar:'radar',jg_vitoria:'vence',
    passo_madeira:'passo',porta_madeira:'porta',soco:'soco',tiro_escopeta:'escopeta',tiro_pistola:'pistola',jg_pega:'pega'};

  function cria(){
    const K=T3.estudio?.pacote('doom',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    for(let t=0;t<4;t++){for(let i=1;i<4;i++)K.img('p'+t+'_'+i);K.img('c'+t+'_0');K.img('c'+t+'_1')}
    K.img('porta4');K.img('porta5');
    let acaba=false,andar=-1;
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    const parede=(th,tipo)=>pega(tipo===4||tipo===5?'porta'+tipo:'p'+th+'_'+(tipo===6?1:tipo));
    const chao=(th,k)=>pega('c'+th+'_'+k);
    const evento=n=>{const s=SOM[n];if(s&&!acaba)R.toca(s,{taxa:s==='passo'||s==='pistola'?.92+Math.random()*.16:1})};
    const ambiente=(on,th)=>{if(acaba)return;if(andar>=0&&andar!==th)R.laco('l_'+andar,0);andar=th;R.laco('l_'+th,on?.45:0)};
    return{parede,chao,evento,ambiente,calar(){if(andar>=0)R.laco('l_'+andar,0)},fim(){acaba=true;R.fim()}};
  }
  T3.doomArte={cria};
})();
