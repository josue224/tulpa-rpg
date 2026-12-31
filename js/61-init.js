window.tulpaPubSummary=pubSummary;
Object.assign(T3,{postInitiative,rescueAction,isDyingCh,showRollPopup,announceRoll,TALENT_TARGETS,E,setResource,STATUS_DEFS,parseSkillBonuses,resolveFor,processRow,CB,TURN,skillCalc3,sendFx,performAttack,doDefense,startAttack,UNARMED,WEAPONS,renderCombatUI,applyFxLocal,processTurnStart,charById});
/* Sem ficha aberta e com o portal na frente, montar a ficha inteira (mais de 7 mil elementos) é trabalho perdido.
   Fica por fora de todos os encadeamentos de render(); showApp() (js/02) desenha se algo ficou pendente. */
{const _r=render;render=function(){
  if(!activeCharacterId&&document.body.classList.contains('app-locked')){
    window.tulpaFichaPend=true;
    try{mergeCatalog();applyVoc29();applyTrack29()}catch(e){console.warn('[ficha] catálogo',e)}
    return;
  }
  window.tulpaFichaPend=false;return _r.apply(this,arguments);
}}
T3.initTheme();T3.renderSheetTabs();T3.initNav();T3.initPerseus();try{render()}catch(e){console.error(e)}
console.info('[Tulpa] Etapa 3 carregada');
