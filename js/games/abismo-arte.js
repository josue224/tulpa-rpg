/* ===================================================================
   LABIRINTO DO ABISMO · arte e som (T3.abismoArte)
   Salas pintadas em tools/abismo/arte.py, sons em audio.py.
   Só visual e som: mapa, combate, rede e pontuação são os de js/56.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.abismoArte)return;
  const ARTE='d4a982f27b';
  const SOM={alerta_inimigo:'alerta',arma_mecanica:'mecanica',cura:'cura',explosao:'bomba',garrafa_fogo:'fogo',jg_dano:'dano',jg_golpe:'golpe',jg_impulso:'dash',jg_laser:'lagrima',jg_pega:'pega',jg_poder:'poder',jg_porta:'porta',lamina_bloqueio:'escudo',porta_madeira:'madeira',vence:'vence',morte:'morte'};

  function cria(){
    const K=T3.estudio?.pacote('abismo',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    for(let f=0;f<4;f++)for(let v=0;v<2;v++)K.img('sala'+f+'_'+v);
    let acaba=false,andar=-1;
    const sala=(fl,seed)=>{const im=K.img('sala'+fl+'_'+(Math.abs(seed)%2));return K.pronta(im)?im:null};
    const evento=n=>{const s=SOM[n];if(s&&!acaba)R.toca(s,{taxa:s==='lagrima'?.9+Math.random()*.2:1})};
    const ambiente=(on,fl)=>{if(acaba)return;if(andar>=0&&andar!==fl)R.laco('l_'+andar,0);andar=fl;R.laco('l_'+fl,on?.5:0)};
    return{sala,evento,ambiente,calar(){if(andar>=0)R.laco('l_'+andar,0)},fim(){acaba=true;R.fim()}};
  }
  T3.abismoArte={cria};
})();
