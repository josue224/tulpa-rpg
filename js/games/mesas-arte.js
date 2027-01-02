/* ===================================================================
   CARTAS E MESA · arte e som (T3.mesasArte): UNO, Blackjack, 21, Roleta,
   Card-Jitsu, Dama, Frota, Velha e Torneio.
   Materiais e cenários pintados em tools/mesas/mesa.py, sons em audio.py.
   Só visual e som: regras, cartas, sigilo, rede e apostas não mudam.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.mesasArte)return;
  const ARTE='b49a15941e';
  const SOM={carta:'carta',mao:'carta',carta_embaralha:'embaralha',ficha:'ficha',ui_toque:'toque',cs_tique:'tique',jg_contagem:'tique',peca_madeira:'peca',ui_erro:'erro',jg_vez:'vez',jg_aviso:'vez',
    arma_mecanica:'arma',tiro_escopeta:'tiro',coracao:'batida',jg_agua:'agua',jg_radar:'radar',explosao:'bum',papel_folha:'papel',jg_risco:'risco',porta_trancada:'porta',jg_golpe:'golpe',jg_dano:'dano',
    jg_quebra:'quebra',jg_bom:'bom',ui_confirma:'ok',jg_poder:'poder',jg_linha:'linha',conquista:'linha',jg_gira:'gira',
    jg_tecla:'tecla',jg_pega:'peca',explosao:'bum',jg_fase:'linha',jg_derrota:'derrota',jg_vitoria:'vence',moeda:'ficha',estatica:'estatica',carimbo:'carimbo',despertar:'poder',ui_aba:'papel',
    jg_estoura:'quebra',energia:'gira',interruptor:'metal',papel_pasta:'papel'};
  const IMGS={uno:['uno'],blackjack:['feltro_roxo'],vinteum:['madeira','feltro_verde'],buckshot:['sala','madeira'],card_jitsu:['dojo','tatame'],dama:['madeira_e'],battletabs:['frota'],torneio:['palco'],
    velha:['madeira','feltro_verde','feltro_azul','feltro_roxo'],
    blast:['observatorio'],sudoku:['madeira_e'],termo:['veu'],stop:['papeis'],codenames:['cortica'],gartic:['atelie'],eco:['camara'],trono:['salao'],clicker:['biblioteca'],sinal:['bunker'],frequencia:['oficina']};

  function cria(id){
    const K=T3.estudio?.pacote('mesas',ARTE);if(!K)return null;
    const R=K.radio(),nomes=IMGS[id]||[];
    [...new Set(Object.values(SOM))].forEach(n=>R.pega(n));
    nomes.forEach(n=>K.img(n));
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    /* quantas imagens já chegaram: vai na chave do cache de quem pré-desenha o fundo */
    const chave=()=>nomes.reduce((a,n)=>a+(pega(n)?1:0),0);
    /* cobre o retângulo sem distorcer; base = alinha pelo pé da imagem */
    const cobre=(g,n,x,y,w,h,base)=>{const im=pega(n);if(!im)return false;
      const k=Math.max(w/im.naturalWidth,h/im.naturalHeight),sw=w/k,sh=h/k;
      g.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)*(base?1:.5),sw,sh,x,y,w,h);return true};
    const ladrilho=(g,n,x,y,w,h)=>{const im=pega(n);if(!im)return false;
      g.save();g.fillStyle=g.createPattern(im,'repeat');g.fillRect(x,y,w,h);g.restore();return true};
    const evento=n=>{const s=SOM[n];if(!s)return false;R.toca(s,{taxa:s==='carta'||s==='peca'?.9+Math.random()*.2:1});return true};
    return{img:pega,chave,cobre,ladrilho,evento};
  }
  T3.mesasArte={cria};
})();
