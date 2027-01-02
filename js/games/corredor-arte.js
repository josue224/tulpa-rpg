/* ===================================================================
   CORREDOR DO VAZIO · arte e som (T3.corredorArte)
   Cenários e peças pintados em tools/corredor/arte.py, sons em audio.py.
   Só visual e som: nada aqui muda regras, semente, rede ou pontuação.
   Cada função devolve false se a imagem não chegou: o jogo (js/51) desenha como antes.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.corredorArte)return;
  const ARTE='dbafede49e';
  const VEL=[.06,.18,.4];

  function cria(){
    const K=T3.estudio?.pacote('corredor',ARTE);if(!K)return null;
    const R=K.radio(),still=!!window.GFX60?.reduced?.();
    ['pulo','pulo2','pouso','dash','raspao','orbe','poder','escudo','morte','tiro','marco','chefe'].forEach(n=>R.pega(n));
    const pega=n=>{const i=K.img(n);return K.pronta(i)?i:null};
    /* um bioma só vale quando o céu e as três camadas dele chegaram */
    const pecas=(b,n)=>{const t=n?'n':'d',l=[pega(`ceu${b}_${t}`),pega(`c${b}_0_${t}`),pega(`c${b}_1_${t}`),pega(`c${b}_2_${t}`)];return l.every(Boolean)?l:null};
    let acaba=false,lb=-1;
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};
    function um(x,l,cam,a,W){
      if(a<=.004)return;const g=x.globalAlpha;x.globalAlpha=g*a;x.drawImage(l[0],0,0,W,320);
      for(let i=0;i<3;i++){let X=still?0:-((cam*VEL[i])%W+W)%W;for(;X<W;X+=W)x.drawImage(l[i+1],X,0,W+.6,320)}
      x.globalAlpha=g}
    function fundo(x,bio,cam,nk,alpha,W){
      const d=pecas(bio,0),n=pecas(bio,1);if(!d||!n)return false;
      if(nk<.996)um(x,d,cam,alpha,W);um(x,n,cam,alpha*nk,W);return true}
    function chao(x,bio,cam,GY,W,alpha){
      const im=pega('chao'+bio);if(!im)return false;const g=x.globalAlpha;x.globalAlpha=g*alpha;
      for(let X=-((cam%256)+256)%256;X<W;X+=256)x.drawImage(im,X,GY-6,256.6,64);
      x.globalAlpha=g;return true}
    const totem=(x,bio,X,GY)=>{const im=pega('totem'+bio);if(!im)return false;x.drawImage(im,X,GY-72,44,76);return true};
    const cristal=(x,bio,X,GY,h)=>{const im=pega('cris'+bio);if(!im)return false;x.drawImage(im,X-12,GY-h-2,24,h+4);return true};
    const voador=(x,bio,X,Y,t)=>{const im=pega('voa'+bio+'_'+(still?0:[0,1,2,3][Math.floor(t*14)%4]));if(!im)return false;x.drawImage(im,X-34,Y-26,68,52);return true};
    const SOM={jump:'pulo',dj:'pulo2',dash:'dash',shield:'escudo',quase:'raspao',orb:'orbe',boss:'chefe',fire:'tiro',pouso:'pouso',marco:'marco',morte:'morte'};
    function evento(ev){
      const n=ev.startsWith('pw:')?'poder':SOM[ev];if(!n)return;
      toca(n,{g:ev==='pouso'?.6:ev==='orb'?.7:1,taxa:ev==='orb'||ev==='quase'?.94+Math.random()*.12:1})}
    const ambiente=(bio,on)=>{if(acaba)return;if(lb>=0&&lb!==bio)R.laco('l_'+lb,0);lb=bio;R.laco('l_'+bio,on?.5:0)};
    return{fundo,chao,totem,cristal,voador,evento,ambiente,calar(){if(lb>=0)R.laco('l_'+lb,0)},fim(){acaba=true;R.fim()}};
  }
  T3.corredorArte={cria};
})();
