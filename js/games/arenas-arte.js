/* ===================================================================
   ARENAS · arte e som (T3.arenasArte): Serpente Astral, Essência.io,
   Tank! Tank! e Arena Elemental.
   Chãos, paredes e pilares pintados em tools/arenas/arte.py, sons em audio.py.
   Só visual e som: movimento, colisão, rede e pontuação não mudam.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.arenasArte)return;
  const ARTE='c439af08ec';
  const SOM={jg_bolha:'engole',jg_morte:'morre',jg_poder:'poder',jg_impulso:'impulso',ui_confirma:'ok',jg_estoura:'estoura',explosao:'boom',jg_fase:'onda',jg_golpe:'golpe',jg_laser:'canhao',jg_ricochete:'pica',lamina_bloqueio:'bloqueio',
    alerta_inimigo:'alerta',colapso:'alerta',jg_dano:'dano',jg_supremo:'sobe',lamina_golpe:'lamina',moeda:'moeda',vence:'vence',derrota:'derrota'};
  const IMGS={slither:['chao_slither'],agar:['chao_agar'],tank_boom:['chao_tank','bloco1','bloco2','bloco9'],arena:[0,1,2,3,4].flatMap(i=>['bio'+i,'pilar'+i])};

  function cria(id){
    const K=T3.estudio?.pacote('arenas',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    (IMGS[id]||[]).forEach(n=>K.img(n));
    let acaba=false,padrao=null,ult=0;
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    /* cobre o retângulo visível da arena (0,0)-(aw,ah) com o ladrilho, em coordenadas do mundo */
    const chao=(x,n,aw,ah,x0,y0,x1,y1)=>{const im=pega(n);if(!im)return false;
      if(!padrao)padrao=x.createPattern(im,'repeat');
      const a=Math.max(0,x0),b=Math.max(0,y0),c=Math.min(aw,x1),d=Math.min(ah,y1);
      if(c>a&&d>b){x.fillStyle=padrao;x.fillRect(a,b,c-a,d-b)}
      return true};
    const evento=n=>{const s=SOM[n];if(!s||acaba)return;
      if(s==='engole'||s==='pica'){const t=performance.now();if(t-ult<70)return;ult=t}
      R.toca(s,{taxa:s==='engole'||s==='canhao'?.92+Math.random()*.18:1})};
    const ambiente=on=>{if(!acaba)R.laco('l_'+id,on?.36:0)};
    /* esferas com volume, feitas uma vez por cor: bolas e gomos das serpentes, Essências soltas */
    const bolas=new Map();
    const bola=(cor,aura)=>{const k=cor+(aura?'+':'');let c=bolas.get(k);if(c)return c;
      c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=aura?20:31;
      if(aura){const a=g.createRadialGradient(32,32,r*.6,32,32,32);a.addColorStop(0,cor);a.addColorStop(1,'transparent');g.globalAlpha=.4;g.fillStyle=a;g.fillRect(0,0,64,64);g.globalAlpha=1}
      g.fillStyle=cor;g.beginPath();g.arc(32,32,r,0,7);g.fill();
      const s=g.createRadialGradient(32-r*.38,32-r*.42,r*.08,32,32,r);
      s.addColorStop(0,'rgba(255,255,255,.75)');s.addColorStop(.28,'rgba(255,255,255,.16)');s.addColorStop(.62,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,.52)');
      g.fillStyle=s;g.beginPath();g.arc(32,32,r,0,7);g.fill();bolas.set(k,c);return c};
    /* só a luz, para pôr por cima de uma célula grande */
    let lustro=null;
    const brilho=()=>{if(lustro)return lustro;lustro=document.createElement('canvas');lustro.width=lustro.height=128;const g=lustro.getContext('2d');
      const s=g.createRadialGradient(42,38,2,64,64,64);s.addColorStop(0,'rgba(255,255,255,.4)');s.addColorStop(.35,'rgba(255,255,255,.06)');s.addColorStop(.72,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,.34)');
      g.fillStyle=s;g.beginPath();g.arc(64,64,64,0,7);g.fill();
      g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2.5;g.beginPath();g.arc(64,64,52,.5,1.35);g.stroke();return lustro};
    return{img:pega,chao,bola,brilho,evento,ambiente,calar(){R.laco('l_'+id,0)},fim(){acaba=true;R.fim()}};
  }
  T3.arenasArte={cria};
})();
