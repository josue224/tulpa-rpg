/* ===================================================================
   LABIRINTO DO VÉU · arte e som (T3.labirintoArte)
   Labirintos e peças pintados em tools/labirinto/arte.py, sons em tools/labirinto/audio.py.
   Só visual e som: nada aqui muda a simulação, a rede ou a pontuação.
   Sem as imagens (carregando ou falha) o jogo desenha como antes (js/60t).
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.labirintoArte)return;
  const ARTE='e97c0e78ac';
  const CORPOS=['brasa','agouro','delirio','vigia','medo','pisca'];
  const PECAS=[...CORPOS.flatMap(k=>['esp_'+k+'0','esp_'+k+'1']),'selo','reliq_0','reliq_1','reliq_2','reliq_3','reliq_4'];
  const SONS=['orbe0','orbe1','selo','espectro','reliq_on','reliq','morte','vida','vence','pronto','l_sirene','l_medo','l_olhos'];
  let K=null;
  const pacote=()=>K||(K=T3.estudio?.pacote('labirinto',ARTE)||null);
  const pega=n=>{const k=pacote();if(!k)return null;const i=k.img(n);return k.pronta(i)?i:null};

  /* o desenho pede uma peça; sem ela pronta, devolve false e o jogo desenha como antes */
  function fundo(x,i,w,h){const im=pega('maze_'+i);if(!im)return false;x.drawImage(im,0,0,w,h);return true}
  function corpo(x,k,q,X,Y){const im=pega('esp_'+k+q);if(!im)return false;x.drawImage(im,X-16,Y-19,32,39);return true}
  function selo(x,X,Y,k){const im=pega('selo');if(!im)return false;x.drawImage(im,X-12*k,Y-16*k,24*k,26*k);return true}
  function reliquia(x,k,X,Y){const im=pega('reliq_'+k);if(!im)return false;x.drawImage(im,X-13,Y-17,26,28);return true}

  function cria(maze){
    const k=pacote();if(!k)return null;
    const R=k.radio();
    PECAS.forEach(n=>k.img(n));k.img('maze_'+maze);SONS.forEach(n=>R.pega(n));
    let boca=0,rel=0,antes='',acaba=false;
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};
    const pan=c=>Math.max(-.5,Math.min(.5,(c-9)/14));
    function evento(e){
      if(e.k==='orb')toca('orbe'+(boca^=1),{g:.7,pan:pan(e.x)});
      else if(e.k==='seal')toca('selo');
      else if(e.k==='ghost')toca('espectro',{pan:pan(e.x),taxa:1+Math.min(3,Math.log2(e.n/200))*.12});
      else if(e.k==='relicOn')toca('reliq_on');
      else if(e.k==='relic')toca('reliq');
      else if(e.k==='die')toca('morte',{pan:pan(e.x)});
      else if(e.k==='life')toca('vida');
      else if(e.k==='clear')toca('vence');
    }
    /* os sons de fundo seguem o estado: caça, medo e olhos voltando */
    function observa(S,parado){
      if(acaba)return;
      if(S.ph!==antes){if(S.ph==='ready'&&!parado)toca('pronto',{g:.8});antes=S.ph}
      const t=performance.now();if(t-rel<100)return;rel=t;
      const vivo=S.ph==='play'&&!parado,olhos=vivo&&S.g.some(g=>g.st==='eyes'),medo=vivo&&S.fr>0;
      R.laco('l_sirene',vivo&&!medo&&!olhos?.7:0);R.laco('l_medo',medo?.8:0);R.laco('l_olhos',olhos?.8:0);
    }
    return{evento,observa,calar(){['l_sirene','l_medo','l_olhos'].forEach(n=>R.laco(n,0))},fim(){acaba=true;R.fim()}};
  }
  T3.labirintoArte={cria,fundo,corpo,selo,reliquia};
})();
