/* ===================================================================
   VOO ALÉM DO VÉU · arte e som (T3.vooArte)
   Céus, colunas e asas pintados em tools/voo/arte.py, sons em audio.py.
   Só visual e som: física, colunas, semente e rede são as de js/58.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.vooArte)return;
  const ARTE='7123f48864';
  const SOM={jg_asa:'asa',trovao:'trovao',jg_impulso:'espelho',jg_bom:'anel',jg_pega:'moeda',jg_poder:'poder',jg_quebra:'quebra',jg_sobe:'passa',jg_fase:'fase',vence:'vence',morte:'morte'};

  function cria(sk){
    const K=T3.estudio?.pacote('voo',ARTE);if(!K)return null;
    const R=K.radio(),still=!!window.GFX60?.reduced?.(),i=sk<0?6:sk;
    Object.values(SOM).forEach(n=>R.pega(n));
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    const seis=[0,1,2,3,4,5];
    ['fundo'+i,'c'+i+'_0','c'+i+'_1','col'+i+'_0','col'+i+'_1','cap'+i+'_0','cap'+i+'_1','chao'+i,...seis.map(q=>'asa'+q),...seis.map(q=>'morcego'+q)].forEach(n=>K.img(n));
    let acaba=false;
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};

    /* troca as peças do desenho antigo pelas pintadas, uma a uma, quando chegam */
    function veste(art){
      const velho={...art};
      const bg={draw(x,cam,y,t){const f=pega('fundo'+i),a=pega('c'+i+'_0'),b=pega('c'+i+'_1');if(!f||!a||!b)return velho.bg.draw(x,cam,y,t);
        x.drawImage(f,0,0,480,640);
        [[a,.14],[b,.38]].forEach(([im,v])=>{let X=-(((still?0:cam*v)%480)+480)%480;for(;X<480;X+=480)x.drawImage(im,X,0,480.6,640)})}};
      art.bg=bg;
      art.column=mv=>{const im=pega('col'+i+'_'+(mv?1:0));if(!im)return velho.column(mv);im.gs=im.naturalWidth/66;return im};
      art.cap=mv=>pega('cap'+i+'_'+(mv?1:0))||velho.cap(mv);
      art.floorImg=()=>pega('chao'+i)||velho.floorImg();
      for(const[k,n]of[['wings','asa'],['bats','morcego']])Object.defineProperty(art,k,{configurable:true,get(){const l=seis.map(q=>pega(n+q));return l.every(Boolean)?l:velho[k]}});
      return art}
    const evento=n=>{const s=SOM[n];if(s)toca(s,{g:s==='asa'?.6:1,taxa:s==='asa'||s==='moeda'?.93+Math.random()*.14:1})};
    const ambiente=on=>{if(!acaba)R.laco('l_'+i,on?.5:0)};
    return{veste,evento,ambiente,calar(){R.laco('l_'+i,0)},fim(){acaba=true;R.fim()}};
  }
  T3.vooArte={cria};
})();
