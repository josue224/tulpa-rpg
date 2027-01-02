/* ===================================================================
   TAVERNA DO PERSEUS · arte e som (T3.tavernaArte)
   Salão e peças pintados em tools/taverna/arte.py, sons em tools/taverna/audio.py.
   Só visual e som: nada aqui muda a simulação, a rede ou a pontuação.
   Sem as imagens (carregando ou falha) o jogo desenha como antes (js/60t).
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.tavernaArte)return;
  const ARTE='486f7b7a11';
  const PECAS=['bg','mesa0','mesa1','mesa2',...[0,1,2,3,4,5].flatMap(i=>['freg'+i+'_0','freg'+i+'_1']),...[0,1,2,3,4].map(i=>'prato'+i)];
  const SONS=['porta','sentar','pedido','sineta','pegar','entregar','moeda','bravo','nao','compra','abre','vence','perde','l_taverna'];

  function cria(){
    const K=T3.estudio?.pacote('taverna',ARTE);if(!K)return null;
    const R=K.radio(),still=!!window.GFX60?.reduced?.();
    PECAS.forEach(n=>K.img(n));SONS.forEach(n=>R.pega(n));
    const pega=n=>{const i=K.img(n);return K.pronta(i)?i:null};
    let acaba=false;
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};
    const pan=X=>Math.max(-.5,Math.min(.5,(X-240)/420));
    /* o desenho pede uma peça; sem ela pronta, devolve false e o jogo desenha como antes */
    function fundo(x,w,h){const im=pega('bg');if(!im)return false;x.drawImage(im,0,0,w,h);return true}
    function mesa(x,nivel,X,Y,alpha=1){const im=pega('mesa'+Math.min(2,nivel));if(!im)return false;x.globalAlpha=alpha;x.drawImage(im,X-56,Y-39,112,90);x.globalAlpha=1;return true}
    /* w é a largura que o desenho antigo usava (54 na mesa): o boneco cresce junto */
    function fregues(x,tipo,X,Y,w=54,quadro=0,alpha=1){
      const im=pega('freg'+tipo+'_'+(still?0:quadro&1));if(!im)return false;
      const k=w/54;x.globalAlpha=alpha;x.drawImage(im,X-28*k,Y-32*k,56*k,70*k);x.globalAlpha=1;return true}
    const prato=i=>pega('prato'+i);
    function evento(e,meu){
      const o={pan:pan(e.x)};
      if(e.k==='door')toca('porta',{g:.8});
      else if(e.k==='seat'){if(meu)toca('sentar',o)}
      else if(e.k==='order')toca('pedido',o);
      else if(e.k==='bell')toca('sineta');
      else if(e.k==='pick'){if(meu)toca('pegar',o)}
      else if(e.k==='deliver')toca('entregar',o);
      else if(e.k==='coin')toca('moeda',o);
      else if(e.k==='angry')toca('bravo',o);
      else if(e.k==='no'||e.k==='full'){if(meu)toca('nao')}
      else if(e.k==='win')toca('vence');
      else if(e.k==='lose')toca('perde');
      else if(e.k==='buy')toca('compra');
      else if(e.k==='open')toca('abre');
    }
    const ambiente=aberto=>{if(!acaba)R.laco('l_taverna',aberto?.6:0)};
    return{fundo,mesa,fregues,prato,evento,ambiente,calar(){R.laco('l_taverna',0)},fim(){acaba=true;R.fim()}};
  }
  T3.tavernaArte={cria};
})();
