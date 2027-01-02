/* ===================================================================
   POÇO DAS ALMAS · arte e som (T3.pocoArte)
   Poço e pinos pintados em tools/poco/arte.py, sons em audio.py.
   Só visual e som: física, sementes, pontuação e rede são os de js/57.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.pocoArte)return;
  const ARTE='c869d0bf54';
  const SOM={gelo:'gelo',jg_agua:'agua',jg_bom:'balde',jg_laser:'tiro',jg_linha:'linha',jg_poder:'poder',jg_ricochete:'mola',vl_teleporte:'portal',pino:'pino',roxo:'roxo',vence:'vence',derrota:'derrota'};
  /* acertos seguidos sobem a escala pentatônica */
  const ESCALA=[1,1.122,1.26,1.498,1.682,2,2.245,2.52];

  function cria(){
    const K=T3.estudio?.pacote('poco',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    K.img('fundo_0');K.img('fundo_1');
    ['b','o','p','g'].forEach(k=>{K.img('pino_'+k+0);K.img('pino_'+k+1)});
    let acaba=false,seq=0,ult=0;
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    function veste(art){
      const v={bg:art.bg,peg:art.peg};
      art.bg=f=>pega('fundo_'+(f?1:0))||v.bg(f);
      art.peg=(k,lit)=>pega('pino_'+k+(lit?1:0))||v.peg(k,lit);
      return art}
    const evento=n=>{const s=SOM[n];if(!s||acaba)return;
      let taxa=1;
      if(s==='pino'){const t=performance.now();seq=t-ult<900?Math.min(ESCALA.length-1,seq+1):0;ult=t;taxa=ESCALA[seq]}
      R.toca(s,{taxa})};
    const ambiente=on=>{if(!acaba)R.laco('l_poco',on?.4:0)};
    return{veste,evento,ambiente,calar(){R.laco('l_poco',0)},fim(){acaba=true;R.fim()}};
  }
  T3.pocoArte={cria};
})();
