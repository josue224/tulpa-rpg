/* Ficha minimalista de criatura do Bestiário (Rodada 1). IIFE.
   Só vale quando data.beastId existe: atributos livres (sem pontos nem limite de estágio) e apenas
   as perícias de confronto. Fichas de personagem não mudam. Nada é apagado: os valores antigos ficam em data. */
(function(){
  var SK=['Briga','Armas de Disparo','Armas Brancas','Reflexo','Esquiva'];
  var isB=function(){try{return !!(data&&data.beastId)}catch(e){return false}};
  var panel=function(id){var e=document.getElementById(id);return e&&e.closest?e.closest('.panel'):null};
  function setHidden(el,on){if(el&&el.hidden!==on)el.hidden=on}
  function toggleChrome(){
    var on=isB();
    setHidden(panel('skillSlots'),on);
    var ss=document.getElementById('skillSearch');setHidden(ss&&(ss.closest('.field')||ss),on);
    var ap=document.getElementById('attrPoints');if(ap&&on&&ap.textContent!=='livre')ap.textContent='livre';
    var h=document.querySelector('#attributes')&&document.querySelector('#attributes').closest('.panel');
    var sub=h&&h.querySelector('.sub');if(sub&&on&&!sub.dataset.bst){sub.dataset.bst=sub.textContent;sub.textContent='Criatura do Bestiário: o Mestre define cada valor livremente, sem limite de pontos.'}
    if(sub&&!on&&sub.dataset.bst){sub.textContent=sub.dataset.bst;delete sub.dataset.bst}
  }
  var _ra=renderAttributes;
  renderAttributes=function(){
    _ra.apply(this,arguments);
    try{
      toggleChrome();if(!isB())return;
      var box=document.getElementById('attributes');if(!box)return;
      box.innerHTML=ATTRS.map(function(a){return '<div class="attr-card"><div class="attr-top"><strong>'+a.toUpperCase()+'</strong></div><div class="counter"><label class="sr-only" for="bat-'+a+'">'+a+'</label><input id="bat-'+a+'" class="bst-num" type="number" min="1" max="99" inputmode="numeric" data-bst-attr="'+a+'" value="'+(Number(data.attributes[a])||1)+'"></div></div>'}).join('');
      box.querySelectorAll('[data-bst-attr]').forEach(function(i){i.onchange=function(){
        var v=Math.max(1,Math.min(99,Math.trunc(Number(i.value))||1)),max0=E.maxStats(data);
        data.attributes[i.dataset.bstAttr]=v;E.syncMax(data,max0);save()}});
    }catch(e){console.warn('[criatura] atributos',e)}
  };
  var _rs=renderSkills;
  renderSkills=function(){
    _rs.apply(this,arguments);
    try{
      toggleChrome();if(!isB())return;
      var g=document.getElementById('skillGrid');if(!g)return;
      g.innerHTML=SK.map(function(s){return '<div class="skill"><div class="skill-info"><div class="skill-name">'+s+'</div><div class="skill-attr">'+SKILL_ATTR[s]+' · '+currentAttr(s)+'d20</div></div><div class="skill-right"><label class="sr-only" for="bsk-'+s+'">Bônus de '+s+'</label><input id="bsk-'+s+'" class="bst-num" type="number" min="0" max="99" inputmode="numeric" data-bst-sk="'+s+'" value="'+(Number(data.skillOverrides&&data.skillOverrides[s])||0)+'"><button class="roll" data-bst-roll="'+s+'" aria-label="Rolar '+s+'">D20</button></div></div>'}).join('');
      g.querySelectorAll('[data-bst-sk]').forEach(function(i){i.onchange=function(){
        data.skillOverrides=data.skillOverrides||{};data.skillOverrides[i.dataset.bstSk]=Math.max(0,Math.min(99,Math.trunc(Number(i.value))||0));save()}});
      g.querySelectorAll('[data-bst-roll]').forEach(function(b){b.onclick=function(){rollSkill(b.dataset.bstRoll)}});
    }catch(e){console.warn('[criatura] perícias',e)}
  };
})();
