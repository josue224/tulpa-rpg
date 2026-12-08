/* Badges de condição nos tokens do mapa (Rodada 1). IIFE, só desenho: nada é gravado.
   Encadeia T3.tokHud; mesmas regras de privacidade do HUD (ficha escondida, inimigos para jogadores). */
(function(){
  var IC={ansioso:'😰',envenenado:'☠️',tenso:'😬',agarrado:'✊',caido:'⤵️',suprimido:'🔻',atordoado:'💫',exausto:'🥵',confuso:'❓',amedrontado:'😨',sangrando:'🩸',cego:'🙈',surdo:'🔇',silenciado:'🤐',enlouquecido:'🌀',paralisado:'⚡',congelado:'❄️',queimando:'🔥',euforico:'🤩',ofuscado:'🌟',embriagado:'🍷',apatia:'😶',frenesi:'💢',hipnotizado:'🌀',amarrado:'🪢',afogado:'💧',enjoado:'🤢',sonolento:'💤',marcado:'🎯',corrompido:'🕳️',apavorado:'😱',exaurido:'🪫',torpor:'💊',estigmas:'🩹',infeccao:'🦠',feridaexposta:'🩹',agonia:'💀',vulneravel:'⚠️',alerta:'👁️',morto:'💀',desistente:'🏳️',emotivo:'💔',segurando:'🤝',desrealizado:'🫥',ecoado:'🔔',abencoado:'✨',enraizado:'🌿',iluminado:'💡',corroido:'🧪',velado:'🌫️',exposto:'🔓',inspirado:'🎵',fragmentado:'🧩',vaticinado:'🔮'};
  var KO={desmaiado:'💫'};
  function idsOf(d){return(d&&d.statuses||[]).map(function(s){return typeof s==='string'?s:s&&s.id}).filter(Boolean)}
  function nameOf(id){try{var s=(typeof STATUS_DEFS!=='undefined'?STATUS_DEFS:[]).find(function(q){return q.id===id});return s?s.name:id}catch(e){return id}}
  T3.tokCondList=function(t){try{var ch=charById(t.charId);return idsOf(dOf6(ch)).map(nameOf)}catch(e){return[]}};
  var _hud=T3.tokHud;
  T3.tokHud=function(x,t,ch,d,cx,cy,r,sz){
    if(_hud)_hud.apply(this,arguments);
    try{
      if(!ch||!d||ch.npcLite||r<7)return;
      var isM=isGM6(),own=ch.ownerId&&ch.ownerId===uid3();
      if(gmChar6(ch)&&!isM)return;
      if(d.hideStats&&!isM&&!own)return;
      var ids=idsOf(d).filter(function(i){return IC[i]||KO[i]});
      if(!ids.length)return;
      var br=Math.max(6.5,Math.min(11,r*.42)),show=ids.slice(0,3),extra=ids.length-show.length;
      x.save();x.textAlign='center';x.textBaseline='middle';
      /* canto inferior direito, em arco para fora do rosto */
      show.forEach(function(id,k){
        var a=Math.PI*(.18+.2*k),bx=cx+Math.cos(a)*(r+br*.15),by=cy+Math.sin(a)*(r+br*.15);
        x.beginPath();x.arc(bx,by,br,0,Math.PI*2);x.fillStyle='rgba(18,12,10,.72)';x.fill();
        x.lineWidth=1.2;x.strokeStyle='rgba(255,255,255,.55)';x.stroke();
        x.font=Math.round(br*1.25)+'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",system-ui';x.fillStyle='#fff';x.fillText(IC[id]||KO[id],bx,by+.5);
      });
      if(extra>0){var a2=Math.PI*(.18+.2*show.length),ex=cx+Math.cos(a2)*(r+br*.15),ey=cy+Math.sin(a2)*(r+br*.15);
        x.beginPath();x.arc(ex,ey,br*.85,0,Math.PI*2);x.fillStyle='rgba(18,12,10,.85)';x.fill();x.fillStyle='#fff';x.font='700 '+Math.round(br*1.05)+'px system-ui';x.fillText('+'+extra,ex,ey+.5)}
      x.restore();
    }catch(e){try{x.restore()}catch(_){}}
  };
  /* hover: lista todas as condições do token sob o cursor (título do palco) */
  function hover(ev){
    var cv=MAP7&&MAP7.cv;if(!cv||ev.target!==cv)return;
    try{var v=mapView7(),g=mapCfg7(),rc=cv.getBoundingClientRect(),px=ev.clientX-rc.left,py=ev.clientY-rc.top,hit=null;
      (M6.state.tokens||[]).forEach(function(t){if(!mapTokVisible7(t))return;var p=tokPos7(t),s=w2s7(v,g.ox+p.x*g.cell,g.oy+p.y*g.cell),z=(t.s||1)*g.cell*v.s;if(px>=s[0]&&px<=s[0]+z&&py>=s[1]&&py<=s[1]+z)hit=t});
      var tip='';if(hit){var ch=charById(hit.charId),d=dOf6(ch);if(ch&&d&&!ch.npcLite&&(isGM6()||(!gmChar6(ch)&&(!d.hideStats||ch.ownerId===uid3()))))tip=T3.tokCondList(hit).join(', ')}
      if(cv.title!==tip)cv.title=tip;
    }catch(e){}
  }
  document.addEventListener('mousemove',hover,{passive:true});
})();
