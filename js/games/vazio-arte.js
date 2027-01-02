/* ===================================================================
   SALTO PARA O VAZIO · arte e som (T3.vazioArte)
   Cenários, ladrilhos e peças pintados em tools/vazio/arte.py, sons em audio.py.
   Só visual e som: a grade, a física, o tempo e a rede são os de js/51.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.vazioArte)return;
  const ARTE='f3f4053aea';

  function cria(cap){
    const K=T3.estudio?.pacote('vazio',ARTE);if(!K)return null;
    const R=K.radio(),still=!!window.GFX60?.reduced?.();
    ['pulo','parede','pouso','dash','mola','pedra','cristal','chave','morte','saida','vence'].forEach(n=>R.pega(n));
    const pega=n=>{const i=K.img(n);return K.pronta(i)?i:null};
    ['fundo'+cap,'meio'+cap,'bloco'+cap,'espinho','mola','bloco_cai','chave','serra','porta0','porta1'].forEach(n=>K.img(n));
    const MAPAS=new Map();let acaba=false;
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};

    /* o mapa parado é montado uma vez por fase, no dobro da resolução */
    function mapa(L){
      let c=MAPAS.get(L.id);if(c)return c;
      const at=pega('bloco'+cap),es=pega('espinho');if(!at||!es)return null;
      c=document.createElement('canvas');c.width=1600;c.height=900;const g=c.getContext('2d');g.scale(2,2);
      const T=25,cheio=(i,j)=>i<0||j<0||i>=32||j>=18||L.g[j][i]==='#';
      g.fillStyle='rgba(0,0,0,.38)';for(let j=0;j<18;j++)for(let i=0;i<32;i++)if(cheio(i,j))g.fillRect(i*T+6,j*T+8,T,T);
      for(let j=0;j<18;j++)for(let i=0;i<32;i++){const k=L.g[j][i];
        if(k==='#'){const m=(cheio(i,j-1)?0:1)|(cheio(i,j+1)?0:2)|(cheio(i-1,j)?0:4)|(cheio(i+1,j)?0:8),v=((i*7+j*13)%7)%3;g.drawImage(at,m*50,v*50,50,50,i*T,j*T,T+.4,T+.4)}
        else if(k==='^')g.drawImage(es,i*T,j*T,T,T)}
      MAPAS.set(L.id,c);return c}

    /* troca as peças do desenho antigo pelas pintadas, uma a uma, quando chegam */
    function veste(art){
      const velho={...art};
      art.back=(x,S,t)=>{const f=pega('fundo'+cap),m=pega('meio'+cap);if(!f||!m)return velho.back(x,S,t);
        x.drawImage(f,0,0,800,450);let X=-((((S.x-400)*.1+(still?0:0))%800)+800)%800;for(;X<800;X+=800)x.drawImage(m,X,0,800.6,450)};
      art.map=(x,L)=>{const c=mapa(L);if(c)x.drawImage(c,0,0,800,450);else velho.map(x,L)};
      for(const[k,n]of[['crumble','bloco_cai'],['spring','mola'],['key','chave'],['saw','serra']])Object.defineProperty(art,k,{get:()=>pega(n)||velho[k],configurable:true});
      art.door=open=>pega('porta'+(open?1:0))||velho.door(open);
      return art}
    const SOM={jump:'pulo',wall:'parede',dash:'dash',spring:'mola',crys:'cristal',key:'chave',pouso:'pouso',morte:'morte',saida:'saida',vence:'vence',pedra:'pedra'};
    const evento=ev=>{const n=SOM[ev];if(n)toca(n,{g:ev==='pouso'?.55:1,taxa:ev==='jump'?.95+Math.random()*.1:1})};
    const ambiente=on=>{if(!acaba)R.laco('l_'+cap,on?.5:0)};
    return{veste,evento,ambiente,calar(){R.laco('l_'+cap,0)},fim(){acaba=true;R.fim();MAPAS.clear()}};
  }
  T3.vazioArte={cria};
})();
