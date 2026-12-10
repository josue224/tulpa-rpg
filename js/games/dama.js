/* ===================================================================
   TULPA · ARCADE · ♟ DAMA DO VÉU (id: dama)
   Sob demanda (js/60d). IIFE, sem globais. Damas 8×8 (regras brasileiras
   simplificadas): captura obrigatória, para trás também, cadeias de
   capturas, Dama voadora. Cada lado escolhe um Elemento (cor e emblema);
   a promoção ganha o selo do Sub-elemento do lado. Solo contra a IA
   (Fácil/Médio/Difícil) ou PvP por convite; o anfitrião valida cada
   jogada e é o único que chama C.finish. Sem regra da maioria: vale
   qualquer cadeia completa.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcDama)return;window.__arcDama=true;
  const W=480,H=640,BX=20,BY=108,CS=55,TAU=Math.PI*2;
  const EL=[{n:'Natureza',c:'#3fae5a',g:'🌿'},{n:'Inexistência',c:'#7a5ab8',g:'◐'},{n:'Ilusão',c:'#d060e6',g:'🌀'},{n:'Verdade',c:'#e8b83c',g:'👁'},{n:'Fé',c:'#5aa7e8',g:'✶'}];
  /* cada Elemento forma o Sub-elemento com o próximo do Ciclo (Fé→Natureza→Inexistência→Ilusão→Verdade→Fé) */
  const SUB=[{n:'Desrealização',c:'#9fe0b8',g:'◌'},{n:'Pofenia',c:'#b58cf0',g:'▣'},{n:'Confabulação',c:'#f0b080',g:'✎'},{n:'Metáfora',c:'#9fe4f8',g:'❖'},{n:'Sol',c:'#ffc060',g:'☀'}];
  const NEW=[['dm_cadeia','⛓️','Cadeia de Verdade','Capture 3 ou mais peças numa só jogada da Dama do Véu.'],['dm_coroa','👑','Coroa Elemental','Promova uma peça a Dama com o selo do Sub-elemento.'],
    ['dm_mestre','♟️','Mestre do Véu','Vença a IA no Difícil da Dama do Véu.'],['dm_intacta','🛡️','Fé Intacta','Vença sem perder nenhuma peça.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().dm||{};
  Object.assign(PROG20,{dm_cadeia:()=>[pg().cadeia?1:0,1],dm_coroa:()=>[pg().coroa?1:0,1],dm_mestre:()=>[pg().mestre?1:0,1],dm_intacta:()=>[pg().intacta?1:0,1]});
  const tally=f=>progPut38(q=>{q.dm=q.dm||{};f(q.dm)});
  /* ---------- regras puras: b[64], r*8+c; 1/2 = lado 0 (sobe), 3/4 = lado 1 (desce) ---------- */
  const own=(v,s)=>v&&((v>2?1:0)===s),king=v=>v===2||v===4;
  const ins=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
  function init(){const b=Array(64).fill(0);for(let r=0;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2){if(r<3)b[r*8+c]=3;else if(r>4)b[r*8+c]=1}return b}
  const DIRS=[[-1,-1],[-1,1],[1,-1],[1,1]];
  function caps(b,s,r0,c0,k,done,path,out){
    let any=false;
    for(const[dr,dc]of DIRS){
      let r=r0+dr,c=c0+dc;
      if(k){while(ins(r,c)&&!b[r*8+c]){r+=dr;c+=dc}}
      if(!ins(r,c))continue;const v=b[r*8+c];if(!v||own(v,s)||done.includes(r*8+c))continue;
      let lr=r+dr,lc=c+dc;const lands=[];
      while(ins(lr,lc)&&(!b[lr*8+lc]||(path[0]===lr*8+lc))){ // casa inicial (já vazia) conta como livre
        lands.push([lr,lc]);if(!k)break;lr+=dr;lc+=dc}
      for(const[ar,ac]of lands){any=true;caps(b,s,ar,ac,k,done.concat(r*8+c),path.concat(ar*8+ac),out)}}
    if(!any&&path.length>1)out.push({path:path.slice(),caps:done.slice()});
  }
  function movesFor(b,s){
    const out=[];let capt=false;
    for(let i=0;i<64;i++){const v=b[i];if(!own(v,s))continue;const r=i>>3,c=i&7,k=king(v);
      const tmp=b.slice();tmp[i]=0;const o=[];caps(tmp,s,r,c,k,[],[i],o);
      /* a casa de partida vira vazia: já está em tmp[i]=0 */
      o.forEach(m=>{m.from=i;m.cap=true});if(o.length){capt=true;out.push(...o)}}
    if(capt)return out;
    for(let i=0;i<64;i++){const v=b[i];if(!own(v,s))continue;const r=i>>3,c=i&7,k=king(v);
      for(const[dr,dc]of DIRS){if(!k&&dr!==(s?1:-1))continue;let rr=r+dr,cc=c+dc;
        while(ins(rr,cc)&&!b[rr*8+cc]){out.push({from:i,path:[i,rr*8+cc],caps:[],cap:false});if(!k)break;rr+=dr;cc+=dc}}}
    return out}
  function apply(b,m,s){const n=b.slice(),v=n[m.from];n[m.from]=0;m.caps.forEach(q=>n[q]=0);const to=m.path[m.path.length-1];let nv=v;
    if(!king(v)&&((s===0&&(to>>3)===0)||(s===1&&(to>>3)===7)))nv=s?4:2;n[to]=nv;return n}
  function evalB(b,s){let sc=0;for(let i=0;i<64;i++){const v=b[i];if(!v)continue;const side=v>2?1:0,r=i>>3,c=i&7;let x=king(v)?330:100;
      if(!king(v)){const adv=side?r:7-r;x+=adv*4;if(adv===0)x+=6}if(c>=2&&c<=5&&r>=2&&r<=5)x+=3;sc+=side===s?x:-x}return sc}
  function search(b,s,d,al,be,me){const ms=movesFor(b,s);if(!ms.length)return[-9999-d,null];if(d<=0)return[evalB(b,me),null];
    let best=null,bv=s===me?-1e9:1e9;
    for(const m of ms){const[v]=search(apply(b,m,s),1-s,d-1,al,be,me);
      if(s===me){if(v>bv){bv=v;best=m}al=Math.max(al,bv)}else{if(v<bv){bv=v;best=m}be=Math.min(be,bv)}if(be<=al)break}
    return[bv,best]}
  const sqName=i=>'ABCDEFGH'[i&7]+(8-(i>>3));

  function dama(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#c9972a'});
    const o=C.room.opt||{},net=C.net,host=!net||C.host,me=C.me,pvp=net;
    const ids=pvp?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me));
    let e0=EL[+o.e0]?+o.e0:4,e1=EL[+o.e1]?+o.e1:1;if(e0===e1)e1=(e1+1)%5;
    const ELS=[e0,e1];
    const diffN={facil:1,medio:3,dificil:5,pesadelo:6}[C.diff]||3;
    const info=u=>u==='~ai'?{n:'Perseus · '+(DIFF12[C.diff]||DIFF12.medio).n,c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const S={boom:[],b:init(),turn:0,sel:-1,pre:[],cands:[],last:null,lastCaps:[],over:false,rw:null,lost:0,anim:null,hint:'',noCap:0,promoted:false,bestChain:0,msgT:0};
    const legal=()=>movesFor(S.b,S.turn);
    const flipped=mySide===1;
    const sqXY=i=>{let r=i>>3,c=i&7;if(flipped){r=7-r;c=7-c}return[BX+c*CS,BY+r*CS]};
    const sqAt=(x,y)=>{let c=Math.floor((x-BX)/CS),r=Math.floor((y-BY)/CS);if(c<0||c>7||r<0||r>7)return -1;if(flipped){r=7-r;c=7-c}return r*8+c};
    function bcast(){if(net&&host)C.send('tstate',{k:'st',b:S.b.join(''),turn:S.turn,last:S.last,lc:S.lastCaps,over:S.over,nc:S.noCap})}
    function finish(win,why){if(S.over||!host)return;S.over=true;
      const youWon=win===mySide;
      if(!pvp){if(youWon){if(C.diff==='dificil'||C.diff==='pesadelo'){tally(q=>{q.mestre=1});C.achieve?.('dm_mestre')}if(S.lost===0){tally(q=>{q.intacta=1});C.achieve?.('dm_intacta')}}}
      else if(youWon&&S.lost===0){tally(q=>{q.intacta=1});C.achieve?.('dm_intacta')}
      S.rw={ob:Math.round((win==null?5:youWon?(pvp?22:18+diffN*2):4)*gdMul38(C.gd)),why:'Dama do Véu'};
      const rows=ids.map((u,i)=>({u,n:info(u).n,c:info(u).c,s:i===win?1:0,w:i===win}));
      bcast();C.finish({title:win==null?'♟ Empate':youWon?'♟ Vitória no tabuleiro do Véu!':`♟ ${info(ids[win]).n} venceu`,rows,unit:'vitória',html:`<p>${esc(why)}</p>`})}
    function afterMove(){
      S.turn=1-S.turn;S.sel=-1;S.pre=[];S.cands=[];
      const ms=legal();
      if(!ms.length){finish(1-S.turn,S.turn===mySide?'Você ficou sem jogadas.':'O adversário ficou sem jogadas.');return}
      if(S.noCap>=40){finish(null,'40 jogadas sem captura nem avanço de peça comum.');return}
      bcast();if(!pvp&&S.turn===1)setTimeout(aiMove,650)}
    function exec(m,side){
      const v=S.b[m.from];S.b=apply(S.b,m,side);S.last=m.path;S.lastCaps=m.caps;
      if(m.caps.length||!king(v))S.noCap=0;else S.noCap++;
      if(m.caps.length){fx5('mgCoin');S.cd=m.caps.length}else fx5('click');
      if(side===mySide){S.bestChain=Math.max(S.bestChain,m.caps.length);if(m.caps.length>=3){tally(q=>{q.cadeia=1});C.achieve?.('dm_cadeia')}
        const to=m.path[m.path.length-1];if(!king(v)&&king(S.b[to])){tally(q=>{q.coroa=1});C.achieve?.('dm_coroa');try{GX.emit&&GX.emit('confete',W/2,H/2)}catch(e){}}}
      else if(m.caps.length)S.lost+=m.caps.length;
      if(!m.caps.length&&false)0;
      S.anim={t:performance.now(),p:m.path};if(m.caps.length)capFx(m.caps,side);afterMove()}
    /* estouro nas casas capturadas; cadeias viram combo */
    function capFx(caps,side){
      const cor=EL[ELS[side]].c;
      caps.forEach((i,k)=>setTimeout(()=>{if(S.over&&!S.b)return;const[X,Y]=sqXY(i);S.boom.push({i,t:performance.now()});if(S.boom.length>12)S.boom.shift();
        GX.emit&&GX.emit('estilhacos',X+CS/2,Y+CS/2,{col:cor});GX.tone&&GX.tone(k);
        if(k===caps.length-1&&caps.length>1){GX.impact&&GX.impact(X+CS/2,Y+CS/2,{col:cor,force:Math.min(2,caps.length*.5)});GX.pop&&GX.pop(X+CS/2,Y,'Cadeia '+caps.length+'x',{col:'#ffd36b',size:20+Math.min(14,caps.length*3)})}},k*150))}
    function aiMove(){if(S.over||S.turn!==1||pvp)return;const ms=legal();if(!ms.length)return;let m;
      if(C.diff==='facil'&&Math.random()<.5)m=ms[Math.floor(Math.random()*ms.length)];
      else{const caps=ms.filter(x=>x.cap),pool=caps.length?caps:ms;m=search(S.b,1,diffN,-1e9,1e9,1)[1]||pool[0]}
      exec(m,1)}
    function pickSq(i){
      if(S.over||S.turn!==mySide||i<0)return;
      const ms=legal();
      if(!S.pre.length){const c=ms.filter(m=>m.from===i);if(!c.length){S.hint=ms.some(m=>m.cap)?'Captura obrigatória!':'Essa peça não pode andar.';S.msgT=performance.now()+1500;fx5('error');return}S.pre=[i];S.cands=c;return}
      /* próxima casa do caminho */
      const k=S.pre.length;const nx=S.cands.filter(m=>m.path[k]===i);
      if(!nx.length){if(i===S.pre[0]){S.pre=[];S.cands=[];return}const c=ms.filter(m=>m.from===i);if(c.length){S.pre=[i];S.cands=c}else{fx5('error')}return}
      S.pre.push(i);S.cands=nx;
      const done=nx.find(m=>m.path.length===S.pre.length);
      if(done){if(host)exec(done,mySide);else{C.send('tmove',{k:'mv',path:done.path});S.sel=-1;S.pre=[];S.cands=[];S.waiting=true}}}
    if(!pvp&&mySide===0&&host){}
    return{
      g60intro:{title:'Dama do Véu',sub:`${EL[e0].g} ${EL[e0].n} × ${EL[e1].g} ${EL[e1].n}`,acc:'#c9972a'},
      state:()=>S,reward:()=>S.rw,
      next(){return net?null:{opt:o,label:'Nova partida'}},
      key(code,down){if(down&&code==='Escape'){S.pre=[];S.cands=[]}},
      ptr(t,x,y){if(t==='down')pickSq(sqAt(x,y))},
      step(){const mine=S.turn===mySide;
        if(host&&net&&performance.now()>(S.bt||0)){S.bt=performance.now()+2000;bcast()}
        C.hud(GX.chips([{icon:'olho',label:'Vez de',value:S.over?'—':info(ids[S.turn]).n,tone:mine&&!S.over?'ok':null},{icon:'escudo',label:'Suas peças',value:S.b.filter(v=>v&&(v>2?1:0)===mySide).length},{icon:'caveira',label:'Do rival',value:S.b.filter(v=>v&&(v>2?1:0)!==mySide).length}]))},
      msg(p){
        if(host&&p.t==='tmove'&&p.k==='mv'&&pvp){const side=ids.indexOf(p.from);if(side<0||side!==S.turn||S.over)return;const path=(Array.isArray(p.path)?p.path:[]).map(Number);const m=legal().find(q=>q.path.length===path.length&&q.path.every((v,i)=>v===path[i]));if(m)exec(m,side)}
        if(!host&&p.t==='tstate'&&p.k==='st'&&p.from===C.room.host){const nb=String(p.b||'').split('').map(Number);if(nb.length===64){const had=S.b.filter(Boolean).length;S.b=nb;const now=nb.filter(Boolean).length;if(now<had)fx5('mgCoin');else fx5('click');if(now<had&&Array.isArray(p.lc))capFx(p.lc.slice(0,20).map(Number),p.turn===1?0:1)}
          S.turn=p.turn===1?1:0;S.last=Array.isArray(p.last)?p.last.slice(0,20):null;S.lastCaps=Array.isArray(p.lc)?p.lc.slice(0,20):[];S.over=!!p.over;S.noCap=p.nc|0;S.sel=-1;S.pre=[];S.cands=[];S.waiting=false;S.anim={t:performance.now(),p:S.last||[]}}},
      left(u){if(!host||S.over||!pvp)return;const i=ids.indexOf(u);if(i>=0)finish(1-i,'O adversário saiu da mesa.')},
      draw(x){
        const now=performance.now(),mine=S.turn===mySide&&!S.over;
        const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#1b1322');bg.addColorStop(1,'#0b0810');x.fillStyle=bg;x.fillRect(0,0,W,H);
        const pl=(side,y)=>{const u=ids[side],i=info(u),e=EL[ELS[side]];x.fillStyle='rgba(255,255,255,.07)';rr21(x,BX,y,CS*8,56,10);x.fill();if(S.turn===side&&!S.over){x.strokeStyle='#ffd36b';x.lineWidth=2.5;x.stroke()}
          if(i.c>=0)mgCat(x,i.c,BX+34,y+28,46,'');else{x.font='34px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('🐱',BX+34,y+28)}
          GX.hud.text(x,i.n,BX+66,y+19,{size:15,col:'#fff',w:700,max:230});GX.hud.text(x,e.g+' '+e.n+' · selo '+SUB[ELS[side]].g+' '+SUB[ELS[side]].n,BX+66,y+40,{size:12,col:e.c==='#7a5ab8'?'#c9b0f5':e.c,max:300});
          const cnt=S.b.filter(v=>v&&(v>2?1:0)===side).length;GX.hud.text(x,String(cnt),BX+CS*8-14,y+28,{size:22,al:'right',col:'#ffd36b',w:800})};
        pl(1-mySide,36);pl(mySide,H-86);
        GX.hud.text(x,S.over?'Fim da partida':S.turn===mySide?'Sua vez':(S.turn===1&&!pvp?'Perseus pensando…':'Vez de '+info(ids[S.turn]).n),W/2,18,{size:16,al:'center',col:S.turn===mySide?'#ffd36b':'#cbbfe0',w:700});
        /* tabuleiro */
        const ms=mine?legal():[],mand=ms.some(m=>m.cap);
        for(let r=0;r<8;r++)for(let c=0;c<8;c++){const dark=(r+c)%2===1;x.fillStyle=dark?'#4a3326':'#d9c7a3';x.fillRect(BX+c*CS,BY+r*CS,CS,CS)}
        x.strokeStyle='#8b6a3e';x.lineWidth=4;x.strokeRect(BX-2,BY-2,CS*8+4,CS*8+4);
        x.font='10px "IBM Plex Sans",system-ui,sans-serif';x.fillStyle='rgba(255,255,255,.4)';x.textAlign='center';x.textBaseline='top';
        for(let k=0;k<8;k++){const cc=flipped?7-k:k,rr=flipped?7-k:k;x.fillText('ABCDEFGH'[cc],BX+k*CS+CS/2,BY+8*CS+4);x.textAlign='right';x.fillText(String(8-rr),BX-6,BY+k*CS+CS/2-5);x.textAlign='center'}
        /* última jogada */
        if(S.last)S.last.forEach(i=>{const[X,Y]=sqXY(i);x.fillStyle='rgba(255,211,107,.22)';x.fillRect(X,Y,CS,CS)});
        /* destinos */
        const from=S.pre.length?S.pre[0]:-1;
        if(mine){const srcs=new Set(ms.map(m=>m.from));
          if(from<0)srcs.forEach(i=>{const[X,Y]=sqXY(i);x.strokeStyle=mand?'#ff8a5c':'rgba(255,211,107,.8)';x.lineWidth=2.5;x.strokeRect(X+3,Y+3,CS-6,CS-6)});
          else{const[X,Y]=sqXY(from);x.fillStyle='rgba(120,220,160,.35)';x.fillRect(X,Y,CS,CS);const k=S.pre.length;const nxt=new Set(S.cands.map(m=>m.path[k]).filter(v=>v!=null));
            S.pre.slice(1).forEach(i=>{const[X2,Y2]=sqXY(i);x.fillStyle='rgba(120,220,160,.25)';x.fillRect(X2,Y2,CS,CS)});
            nxt.forEach(i=>{const[X2,Y2]=sqXY(i);x.fillStyle='rgba(120,220,160,.55)';x.beginPath();x.arc(X2+CS/2,Y2+CS/2,9,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=2;x.stroke()})}}
        /* peças */
        for(let i=0;i<64;i++){const v=S.b[i];if(!v)continue;const side=v>2?1:0,e=EL[ELS[side]],[X,Y]=sqXY(i),cx=X+CS/2,cy=Y+CS/2,k=king(v);
          x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(cx,cy+22,19,6,0,0,TAU);x.fill();
          const g=x.createRadialGradient(cx-6,cy-8,3,cx,cy,22);g.addColorStop(0,GX.shade(e.c,.5));g.addColorStop(1,e.c);x.fillStyle=g;x.beginPath();x.arc(cx,cy,21,0,TAU);x.fill();
          x.strokeStyle=GX.shade(e.c,-.5);x.lineWidth=3;x.stroke();x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1.5;x.beginPath();x.arc(cx,cy,15,0,TAU);x.stroke();
          x.font='20px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(255,255,255,.92)';x.fillText(e.g,cx,cy+1);
          if(k){const sb=SUB[ELS[side]],pu=GX.reduced&&GX.reduced()?1:1+Math.sin(now/260)*.1;GX.glow(x,cx,cy,30*pu,sb.c,.55);x.strokeStyle=sb.c;x.lineWidth=3;x.beginPath();x.arc(cx,cy,23,0,TAU);x.stroke();
            x.fillStyle=sb.c;x.beginPath();x.arc(cx+14,cy-15,10,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();x.font='12px system-ui,"Segoe UI Emoji"';x.fillStyle='#10102a';x.fillText(sb.g,cx+14,cy-14);
            x.font='14px system-ui,"Segoe UI Emoji"';x.fillStyle='#fff';x.fillText('👑',cx-14,cy-17)}
          if(i===from){x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(cx,cy,25,0,TAU);x.stroke()}}
        /* quantas peças cada captura leva, e quais */
        if(mine&&mand){
          const best={};ms.forEach(m=>{best[m.from]=Math.max(best[m.from]||0,m.caps.length)});
          Object.keys(best).forEach(k=>{if(best[k]<2)return;const[X,Y]=sqXY(+k);x.fillStyle='#ff5d3a';x.beginPath();x.arc(X+11,Y+11,10,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();GX.hud.text(x,'×'+best[k],X+11,Y+12,{size:11,al:'center',col:'#fff',w:800})});
          if(from>=0){const alvo=new Set();S.cands.forEach(m=>m.caps.forEach(c=>alvo.add(c)));alvo.forEach(i=>{const[X,Y]=sqXY(i),c=X+CS/2,d=Y+CS/2;x.strokeStyle='#ff5d3a';x.lineWidth=2.5;x.beginPath();x.arc(c,d,26,0,TAU);x.moveTo(c-30,d);x.lineTo(c-20,d);x.moveTo(c+20,d);x.lineTo(c+30,d);x.moveTo(c,d-30);x.lineTo(c,d-20);x.moveTo(c,d+20);x.lineTo(c,d+30);x.stroke()})}}
        S.boom=S.boom.filter(b=>now-b.t<420);
        S.boom.forEach(b=>{const[X,Y]=sqXY(b.i),k=(now-b.t)/420;x.strokeStyle='rgba(255,211,107,'+(1-k)+')';x.lineWidth=4*(1-k)+1;x.beginPath();x.arc(X+CS/2,Y+CS/2,12+k*30,0,TAU);x.stroke()});
        if(now<S.msgT)GX.hud.text(x,S.hint,W/2,BY+CS*8+26,{size:15,al:'center',col:'#ffd36b'});
        else GX.hud.text(x,mine?(mand?'⚠ Captura obrigatória: toque na peça e nas casas do caminho':'Toque numa peça e depois na casa de destino'):'',W/2,BY+CS*8+26,{size:13,al:'center',col:mand?'#ff8a5c':'#cbbfe0',max:W-30});
        if(S.waiting)GX.hud.text(x,'Aguardando o anfitrião confirmar…',W/2,BY+CS*8+46,{size:12,al:'center',col:'#cbbfe0'});
        GX.vignette&&GX.vignette(x,W,H,{a:.3});
      }};
  }
  T3.damaVeu={moves:movesFor,init,apply,search};
  const elOpts=(sk)=>EL.map((e,i)=>({v:String(i),n:e.n,ico:e.g}));
  defineArcadeGame('dama',{name:'Dama do Véu',short:'Dama',ico:'♟',status:'ready',make:dama,modes:['ai','pvp'],max:2,rec:false,unit:'vitória',W,H,pad:'',
    desc:'Damas 8×8 com captura obrigatória, cadeias de capturas e Dama voadora. Cada lado joga com um Elemento; a promoção ganha o selo de Sub-elemento.',
    rule:'Peças comuns andam para a frente e capturam em qualquer sentido. A captura é obrigatória e a cadeia deve ser completada. Ao chegar à última fileira a peça vira Dama e anda quantas casas quiser na diagonal.',
    keys:'Clique na peça e nas casas do caminho · Esc cancela',touch:'Toque na peça e nas casas do caminho',
    setup:{def:()=>({e0:'4',e1:'1'}),
      intro:o=>o._m==='pvp'?'O anfitrião define os Elementos dos dois lados.':'Escolha os Elementos e a dificuldade do Perseus.',
      fields:o=>[{k:'e0',l:o._m==='pvp'?'Elemento do anfitrião':'Seu Elemento',opts:elOpts()},{k:'e1',l:o._m==='pvp'?'Elemento do rival':'Elemento do Perseus',opts:elOpts()}],
      fix:o=>{if(!EL[+o.e0])o.e0='4';if(!EL[+o.e1])o.e1='1';if(o.e0===o.e1)o.e1=String((+o.e1+1)%5)},
      sum:()=>'Vence quem capturar tudo ou deixar o rival sem jogadas.'}});
  console.info('[Tulpa] Dama do Véu carregada');
})();
