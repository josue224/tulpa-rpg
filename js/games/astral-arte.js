/* ===================================================================
   SALTO ASTRAL · arte e som (T3.astralArte)
   Céus, ilhas, plataformas e criaturas pintados em tools/astral/arte.py, sons em audio.py.
   Só visual e som: torres, colisões, semente e rede são as de js/59.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.astralArte)return;
  const ARTE='6a4fae246a';
  const SOM={jg_laser:'tiro',jg_quebra:'quebra',madeira_bate:'madeira',jg_pega:'orbe',jg_poder:'poder',jg_impulso:'impulso',jg_estoura:'estoura',jg_golpe:'pisao',jg_fase:'fase',pulo:'pulo',mola:'mola',vence:'vence',morte:'morte'};

  function cria(th){
    const K=T3.estudio?.pacote('astral',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    const pega=n=>{const i=K.img(n);return K.pronta(i)?i:null};
    ['ceu'+th,'meio'+th,...'nbmc'.split('').map(t=>'plat'+th+'_'+t),'voa0','voa1','voa2','voa3','olho0','olho1','olho2','olho3','iris','armadilha','orbe'].forEach(n=>K.img(n));
    let acaba=false;
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};

    /* troca as peças do desenho antigo pelas pintadas, uma a uma, quando chegam */
    function veste(art){
      const velho={...art},tipo=k=>pega(k);
      art.sky=()=>pega('ceu'+th)||velho.sky();
      art.back={draw(x,cam,t){const m=pega('meio'+th);if(!m)return velho.back.draw(x,cam,t);
        let y=((cam*.17)%640+640)%640-640;for(;y<640;y+=640)x.drawImage(m,0,y,480,640.6)}};
      art.plat=t=>pega('plat'+th+'_'+(t==='s'?'n':t))||velho.plat(t);
      art.orb=()=>tipo('orbe')||velho.orb();art.iris=()=>tipo('iris')||velho.iris();art.trap=()=>tipo('armadilha')||velho.trap();
      /* folhas de quadros: o jogo pede GX.anim(art.bat(),...) */
      const quadros=(nome,folha)=>{const l=[0,1,2,3].map(i=>pega(nome+i));return l.every(Boolean)?l:folha()};
      art.bat=()=>quadros('voa',velho.bat);art.eye=()=>quadros('olho',velho.eye);
      return art}
    const evento=n=>{const s=SOM[n];if(s)toca(s,{g:s==='pulo'?.5:s==='tiro'?.6:1,taxa:s==='pulo'||s==='orbe'?.93+Math.random()*.14:1})};
    const ambiente=on=>{if(!acaba)R.laco('l_'+th,on?.5:0)};
    return{veste,evento,ambiente,calar(){R.laco('l_'+th,0)},fim(){acaba=true;R.fim()}};
  }
  T3.astralArte={cria};
})();
