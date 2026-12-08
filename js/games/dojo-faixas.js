/* ===================================================================
   TULPA · DOJO DO VÉU · faixas, XP e prêmios
   Pequeno de propósito: a Vila (quadro e Sensei) e o Card-Jitsu usam o
   mesmo arquivo, e nenhum dos dois precisa baixar o outro.
   Progresso local (tulpa_dojo_<uid>); fora das regras do RPG.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.dojo)return;
  /* [XP mínimo, nome, cor] */
  const BELTS=[[0,'Branca','#f4f1e8'],[100,'Amarela','#f4d03f'],[300,'Laranja','#f08a2c'],[600,'Verde','#3aa76d'],[1000,'Azul','#3b78d8'],[1500,'Vermelha','#d24141'],[2100,'Roxa','#8456c9'],[2800,'Marrom','#80512f'],[3600,'Preta','#17141c']];
  /* [loja, item, faixa que libera] */
  const PREMIOS=[['ht','faixaninja',3],['sk','ninja',8]];
  const K=()=>'tulpa_dojo_'+(uid3()||'anon');
  function load(){
    const o=lsGet6(K(),null)||{},w=Math.max(0,o.w|0);
    /* quem treinou antes do XP existir leva 100 por vitória */
    return{w,l:Math.max(0,o.l|0),xp:Number.isFinite(o.xp)?Math.max(0,o.xp|0):w*100};
  }
  const beltOf=xp=>{let i=0;BELTS.forEach((b,k)=>{if(xp>=b[0])i=k});return i};
  function grant(){
    const i=beltOf(load().xp);if(i<PREMIOS[0][2]||typeof petTx20!=='function')return Promise.resolve([]);
    const novos=[];
    return petTx20(()=>{
      for(const[c,k,min]of PREMIOS){const it=SHOP20[c]?.items[k];if(i>=min&&it&&!PET.own[c]?.[k]){PET.own[c]={...PET.own[c],[k]:1};novos.push(it.n)}}
      return novos.length?true:false;
    }).then(()=>{if(novos.length)toast('🥷 O Dojo entregou: '+novos.join(' e ')+'. Vista no Guarda-roupa.');return novos},e=>{console.warn('[dojo] prêmio',e);return[]});
  }
  function add(venceu,xp){
    const s=load(),antes=beltOf(s.xp);
    if(venceu)s.w++;else s.l++;s.xp+=Math.max(0,xp|0);lsSet6(K(),s);
    const depois=beltOf(s.xp);
    if(depois>antes)setTimeout(()=>toast('🥋 Nova faixa: '+BELTS[depois][1]+'!'),900);
    grant();
    return{antes,depois,s};
  }
  function html(){
    const s=load(),i=beltOf(s.xp),nx=BELTS[i+1];
    return'<div class="vl-belt"><span class="vl-strip" style="--cc:'+BELTS[i][2]+'" aria-hidden="true"></span><div><b>Faixa '+BELTS[i][1]+'</b><small>'+s.xp+' XP · '+s.w+' vitória(s) · '+s.l+' derrota(s)'+(nx?' · faltam '+(nx[0]-s.xp)+' XP para a '+nx[1]:' · grau máximo')+'</small></div></div>';
  }
  T3.dojo={BELTS,PREMIOS,load,beltOf,add,grant,html};
})();
