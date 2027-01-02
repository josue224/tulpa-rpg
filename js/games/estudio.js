/* ===================================================================
   TULPA · ARCADE · ESTÚDIO (T3.estudio) — peças compartilhadas pelos
   jogos com arte e som próprios em assets/<jogo>/. Sob demanda (js/60d),
   sempre antes do jogo que usa. Guia: docs/reforma/GUIA.md.
     const K=T3.estudio.pacote('jogo', ARTE);
     K.img(nome) · K.sombra(nome,a) · K.pronta(i) · K.json(nome) · K.radio()
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.estudio)return;

  const pronta=i=>!!i&&i.complete&&i.naturalWidth>0;

  /* chiado de TV: 6 quadros de ruído, feitos uma vez */
  let RUIDO=null;
  function ruidos(){
    return RUIDO||(RUIDO=[0,1,2,3,4,5].map(()=>{const c=document.createElement('canvas');c.width=c.height=200;const g=c.getContext('2d'),d=g.createImageData(200,200);
      for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);return c}));
  }

  const PACOTES={};
  function pacote(nome,versao){
    const k=nome+'@'+versao;if(PACOTES[k])return PACOTES[k];
    const url=f=>'assets/'+nome+'/'+f+'?v='+encodeURIComponent(versao);
    const IMG={},ESCURO=new Map(),JSONS={},BUF={};let ext='webm';
    const img=n=>{let i=IMG[n];if(!i){i=IMG[n]=new Image();i.decoding='async';i.src=url(n+'.webp')}return i};
    /* cópia escurecida de um boneco (sem ctx.filter, que não existe em todo celular) */
    function sombra(n,a){
      const i=img(n);if(!pronta(i))return null;if(a<=0)return i;
      const q=n+'|'+a;let c=ESCURO.get(q);
      if(!c){c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d');g.drawImage(i,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(4,4,14,${a})`;g.fillRect(0,0,c.width,c.height);ESCURO.set(q,c)}
      return c;
    }
    const json=n=>JSONS[n]||(JSONS[n]=fetch(url(n+'.json')).then(r=>r.json()).catch(e=>{delete JSONS[n];console.warn('['+nome+']',n,e);return null}));

    /* som: sai por A5.out, respeita aba muda e os volumes do site. Um rádio por partida. */
    function radio(){
      const lacos={},soltos=new Set();let morto=false;
      const vol=musica=>{const m=window.tulpaAbaMuda&&window.tulpaAbaMuda()?0:vol5();return m*(musica?(typeof musicVol6==='function'?musicVol6()/100:1)*1.4:1)};
      function pega(n){
        if(BUF[n])return BUF[n];
        const c=vol5()&&actx();if(!c)return Promise.resolve(null);
        const um=e=>fetch(url('som/'+n+'.'+e)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no)));
        return BUF[n]=um(ext).catch(()=>{ext='m4a';return um('m4a')}).catch(e=>{console.warn('['+nome+'] som',n,e);delete BUF[n];return null});
      }
      function toca(n,{g=1,pan=0,loop=false,musica=false,taxa=1}={}){
        const h={n,parado:false,no:null,gn:null,vol(v){g=v;if(this.gn)this.gn.gain.value=g*vol(musica)},stop(){this.parado=true;soltos.delete(this);try{this.no&&this.no.stop()}catch(e){}}};
        pega(n).then(b=>{
          const c=A5.ctx;if(!b||!c||h.parado||morto)return;
          const s=c.createBufferSource(),gn=c.createGain();s.buffer=b;s.loop=loop;s.playbackRate.value=taxa;gn.gain.value=g*vol(musica);s.connect(gn);
          let fim=gn;if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;gn.connect(p);fim=p}
          fim.connect(A5.out);s.start();h.no=s;h.gn=gn;h.dur=b.duration;soltos.add(h);s.onended=()=>{soltos.delete(h);try{gn.disconnect()}catch(e){}};
        });
        return h;
      }
      return{
        pega,toca,
        /* laço ligado enquanto for pedido: g=0 desliga */
        laco(n,g,o){const h=lacos[n];if(g>0){if(!h)lacos[n]=toca(n,{...o,g,loop:true});else h.vol(g)}else if(h){h.stop();delete lacos[n]}},
        cala(){for(const n in lacos){lacos[n].stop();delete lacos[n]}[...soltos].forEach(h=>h.stop())},
        fim(){morto=true;this.cala()}
      };
    }
    return PACOTES[k]={url,img,pronta,sombra,json,radio,solta(){ESCURO.clear()}};
  }

  T3.estudio={pacote,pronta,ruidos};
})();
