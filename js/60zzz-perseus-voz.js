/* ===================================================================
   TULPA · VOZ DO PERSEUS (T3.perseusVoz)
   Um miado para cada humor e passinhos na Vila (assets/perseus/som,
   gerado por tools/perseus/audio.py). Baixa cada som só na 1ª vez.
   Sai por A5.out: aba muda, volume e limitador continuam valendo.
   Sem arquivo ou sem áudio, o miado antigo (fx5) toca no lugar.
   =================================================================== */
(function(){
  'use strict';
  const VERSAO='2';
  /* pelagens que entram com faísca em vez de farfalhar */
  const BRILHAM=new Set(['cosmico','fantasma','dourado','ciber','neon','aurora','boo','ocultista','astronomo']);
  const HUMOR={happy:'feliz',love:'carente',wink:'trinado',party:'trinado',surprise:'surpreso',scared:'surpreso',angry:'bravo',sad:'triste',hungry:'carente',tired:'triste',dirty:'bravo'};
  const BUF={};let ext='webm',ultimo=0,pisou=0,pe=0;
  const mudo=()=>!!(window.tulpaAbaMuda&&window.tulpaAbaMuda())||!vol5();
  function pega(n){
    const c=actx();if(!c)return Promise.resolve(null);
    if(BUF[n])return BUF[n];
    const um=e=>fetch('assets/perseus/som/'+n+'.'+e+'?v='+VERSAO).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no)));
    return BUF[n]=um(ext).catch(()=>{ext='m4a';return um('m4a')}).catch(e=>{console.warn('[perseus] som',n,e);delete BUF[n];return null});
  }
  function toca(n,ganho,taxa,reserva){
    if(mudo())return;
    const pedido=performance.now();
    pega(n).then(b=>{
      const c=A5.ctx;
      if(!b||!c){if(reserva)fx5(reserva);return}
      if(mudo()||performance.now()-pedido>900)return;   /* chegou tarde: um miado atrasado só confunde */
      const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=taxa;g.gain.value=ganho*vol5();
      s.connect(g);g.connect(A5.out);s.start();s.onended=()=>{try{g.disconnect()}catch(e){}};
    });
  }
  T3.perseusVoz={
    /* mood é o nome da expressão (FACES20, js/33) */
    humor(mood){
      const agora=performance.now();if(agora-ultimo<260)return;ultimo=agora;
      toca(HUMOR[mood]||'feliz',.55,.94+Math.random()*.12,'meow');
    },
    /* troca de visual: cat = 'sk', 'ht' ou 'ac'; id vazio = tirou */
    veste(cat,id){
      const n=!id||id==='orig'?'tirar':cat==='ht'?'chapeu':cat==='ac'?'joia':BRILHAM.has(id)?'brilho':'vestir';
      toca(n,.6,.96+Math.random()*.08,'confirm');
    },
    passo(){
      const agora=performance.now();if(agora-pisou<170)return;pisou=agora;pe=(pe+1+(Math.random()*2|0))%4;
      toca('passo'+pe,.22,.9+Math.random()*.2);
    }
  };
})();
