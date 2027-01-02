/* ===================================================================
   DEFESA DO SANTUÁRIO · arte e som (T3.defesaArte)
   Terrenos, calçamento, enfeites e templo pintados em tools/defesa/arte.py, sons em audio.py.
   Só visual e som: ondas, totens, rede e pontuação são os de js/53.
   Sem a imagem (carregando ou falha) vale o desenho antigo.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.defesaArte)return;
  const ARTE='fe5c395bbc';
  const SOM={jg_dano:'dano',jg_fase:'onda',madeira_bate:'madeira',moeda:'moeda',jg_vitoria:'vence',jg_agua:'agua',derrota:'derrota'};
  const ENF=['pedra','tufo','vela','cogumelo','raiz','cristal','obelisco','lapide','espelho'];

  function cria(mi){
    const K=T3.estudio?.pacote('defesa',ARTE);if(!K)return null;
    const R=K.radio();
    Object.values(SOM).forEach(n=>R.pega(n));
    K.img('chao'+mi);K.img('rua'+mi);K.img('templo');ENF.forEach(n=>K.img('e_'+n));
    let acaba=false;
    const pega=n=>{const im=K.img(n);return K.pronta(im)?im:null};
    /* tudo do mapa de uma vez: o chão é assado uma só vez */
    const mapa=()=>{const chao=pega('chao'+mi),rua=pega('rua'+mi);return chao&&rua&&ENF.every(n=>pega('e_'+n))?{chao,rua,enfeite:n=>pega('e_'+(ENF.includes(n)?n:'lapide'))}:null};
    const toca=(n,o)=>{if(!acaba)R.toca(n,o)};
    /* nomes desconhecidos são os disparos dos totens */
    const evento=n=>{if(!n)return;const s=SOM[n];if(s)toca(s);else toca(/agua|gelo|luz|raio|laser/.test(n)?'tiro_b':'tiro_a',{g:.6,taxa:.9+Math.random()*.2})};
    const ambiente=on=>{if(!acaba)R.laco('l_'+mi,on?.4:0)};
    return{mapa,templo:()=>pega('templo'),evento,ambiente,calar(){R.laco('l_'+mi,0)},fim(){acaba=true;R.fim()}};
  }
  T3.defesaArte={cria};
})();
