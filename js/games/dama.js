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
  const BX=20,BY=108,CS=55,TAU=Math.PI*2;
  /* a ordem é a do setup salvo (e0/e1); as cores e os desenhos vêm da tabela comum dos Elementos */
  const COR=['Natureza','Inexistência','Ilusão','Verdade','Fé'].map(n=>window.GFX60.elemento(n));
  const EL=COR.map((e,i)=>({n:e.n,c:window.GFX60.shade(e.col,-.1),ico:e.ico,g:['🌿','◐','🌀','👁','✶'][i]}));
  /* cada Elemento forma o Sub-elemento com o próximo do Ciclo (Fé→Natureza→Inexistência→Ilusão→Verdade→Fé) */
  const SUB=[{n:'Desrealização',c:'#9fe0b8'},{n:'Pofenia',c:'#d9c2ff'},{n:'Confabulação',c:'#ffd0b0'},{n:'Metáfora',c:'#c9f1ff'},{n:'Sol',c:'#fff0b0'}];
  const clamp8=v=>v<0?0:v>7?7:v;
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

  /* ---------- jeitos do Perseus: pesos somados à busca ---------- */
  const EST=[{n:'cauteloso',d:'guarda a última fileira e as bordas'},{n:'caçador',d:'avança e força trocas'},{n:'estrategista',d:'briga pelo centro'}];
  function gosto(b,s,e){let v=0;for(let i=0;i<64;i++){const p=b[i];if(!own(p,s))continue;const r=i>>3,c=i&7,adv=s?r:7-r;
      if(e===0){if(!king(p)&&adv===0)v+=7;if(c===0||c===7)v+=4}else if(e===1){if(!king(p))v+=adv*3}else if(c>1&&c<6&&r>1&&r<6)v+=6}return v}

  function dama(C){
    const GX=window.GFX60;GX.skin({acc:'#c9972a'});
    const MS=window.T3?.mesasArte?.cria('dama')||null,som=(a,b)=>{if(!MS?.evento(a))GX.som(a,b)};
    const o=C.room.opt||{},net=C.net,host=!net||C.host,me=C.me,pvp=net;
    const ids=pvp?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me));
    let e0=EL[+o.e0]?+o.e0:4,e1=EL[+o.e1]?+o.e1:1;if(e0===e1)e1=(e1+1)%5;
    const ELS=[e0,e1];
    const diffN={facil:1,medio:3,dificil:5,pesadelo:6}[C.diff]||3;
    const est=EST[+o.est]&&o.est!==''&&o.est!=null?+o.est:(C.seed>>>3)%3;
    const info=u=>u==='~ai'?{n:'Perseus',c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const S={b:init(),turn:0,pre:[],cands:[],last:null,lastCaps:[],over:false,rw:null,lost:0,hint:'',noCap:0,bestChain:0,msgT:0,n:0,cap:0,ajuda:0,pilha:[],dica:null,cur:null,hum:'normal',humT:0,ant:0};
    const fila=GX.fila(),calm=()=>GX.reduced();
    /* em pé: tabuleiro e, embaixo, as ferramentas; deitado: ferramentas ao lado. O tabuleiro fica no mesmo ponto */
    const L=GX.palco({retrato:[480,762],paisagem:[770,640]});
    /* jogadas da vez: refeitas só quando o tabuleiro muda */
    let mem=null,memK='';const legal=()=>{const k=S.b.join('')+S.turn;if(k!==memK){memK=k;mem=movesFor(S.b,S.turn)}return mem};
    const flipped=mySide===1;
    const sqXY=i=>{let r=i>>3,c=i&7;if(flipped){r=7-r;c=7-c}return[BX+c*CS,BY+r*CS]},meio=i=>{const[X,Y]=sqXY(i);return[X+CS/2,Y+CS/2]};
    const sqAt=(x,y)=>{let c=Math.floor((x-BX)/CS),r=Math.floor((y-BY)/CS);if(c<0||c>7||r<0||r>7)return -1;if(flipped){r=7-r;c=7-c}return r*8+c};
    const aviso=(t,ms=1900)=>{S.hint=t;S.msgT=performance.now()+ms};
    const humor=(m,ms=1600)=>{S.hum=m;S.humT=performance.now()+ms};
    function bcast(){if(net&&host)C.send('tstate',{k:'st',b:S.b.join(''),turn:S.turn,last:S.last,lc:S.lastCaps,over:S.over,nc:S.noCap})}
    function finish(win,why){if(S.over||!host)return;S.over=true;S.fim=win;
      const rows=ids.map((u,i)=>({u,n:info(u).n,c:info(u).c,s:i===win?1:0,w:i===win})),por={};
      ids.forEach((u,i)=>{if(u!=='~ai')por[u]={title:win==null?'Empate':i===win?'Vitória no tabuleiro do Véu':`${info(ids[win]).n} venceu`,html:`<p>${esc(typeof why==='function'?why(i):why)}</p>`}});
      bcast();
      const ultimo=()=>C.finish({title:win==null?'Empate':`${info(ids[win]).n} venceu`,rows,unit:'vitória',html:`<p>${esc(typeof why==='function'?why(-1):why)}</p>`,por});
      /* a última captura aparece antes do resultado */
      const falta=Math.min(1400,fila.resta());if(falta>30)mgLater(ultimo,falta+120);else ultimo()}
    function afterMove(){
      S.turn=1-S.turn;S.pre=[];S.cands=[];S.dica=null;
      const ms=legal();
      if(!ms.length){const p=S.turn;finish(1-p,i=>i===p?'Você ficou sem jogadas.':i<0?`${info(ids[p]).n} ficou sem jogadas.`:'O adversário ficou sem jogadas.');return}
      if(S.noCap>=40){finish(null,'40 jogadas sem captura nem avanço de peça comum.');return}
      bcast();if(!pvp&&S.turn===1){clearTimeout(S.aiT?.id);S.aiT=mgLater(aiMove,fila.resta()+420+Math.min(800,ms.length*55)+Math.random()*220)}}
    /* contas de cada aparelho: valem para o anfitrião e para o convidado */
    function conta(m,side,antes,depois){S.n++;
      if(side===mySide){S.cap+=m.caps.length;S.bestChain=Math.max(S.bestChain,m.caps.length);if(m.caps.length>=3){tally(q=>{q.cadeia=1});C.achieve?.('dm_cadeia')}
        if(!king(antes)&&king(depois)){tally(q=>{q.coroa=1});C.achieve?.('dm_coroa')}}
      else S.lost+=m.caps.length}
    /* a cena: a peça desliza ou salta de casa em casa; a capturada só some quando a peça pousa depois dela */
    function cena(b0,m,side,coroa){
      const n=m.path.length-1,cor=EL[ELS[side]].c,passo=m.caps.length?290:230+Math.min(160,(Math.abs((m.path[0]>>3)-(m.path[1]>>3))-1)*45),ms=Math.min(1250,n*passo)+(coroa?420:0);
      const mv={b0,m,side,n,feitas:0,coroa,parte:Math.min(1250,n*passo)/ms};
      const bate=ate=>{while(mv.feitas<Math.min(ate,m.caps.length)){const k=mv.feitas++,[X,Y]=meio(m.caps[k]);
          som('peca_madeira','mgCoin');GX.emit('estilhacos',X,Y,{col:EL[ELS[1-side]].c});if(k)GX.tone(k);
          if(k===m.caps.length-1&&k){GX.impact(X,Y,{col:cor,force:Math.min(2,(k+1)*.5)});GX.pop(X,Y-20,'Cadeia de '+(k+1),{size:20+Math.min(12,(k+1)*3)})}}};
      fila.push({id:'mv',ms,curto:200,entra(){S.mv=mv;if(!m.caps.length)som('peca_madeira','click')},desenha(x,k){mv.k=k;bate(Math.floor(k/mv.parte*n+.02));if(coroa&&k>=mv.parte&&!mv.cor){mv.cor=1;const[X,Y]=meio(m.path[n]);som('jg_poder','mgWin');GX.emit('confete',X,Y,{amount:.5})}},
        sai(){bate(9);S.mv=null;if(!m.caps.length)som('peca_madeira','')}})}
    function exec(m,side){
      const v=S.b[m.from],b0=S.b;
      if(side===mySide&&!pvp)S.pilha.push({b:b0,noCap:S.noCap,lost:S.lost,cap:S.cap,n:S.n,last:S.last,lc:S.lastCaps});
      S.b=apply(S.b,m,side);S.last=m.path;S.lastCaps=m.caps;const fim=S.b[m.path[m.path.length-1]];
      if(m.caps.length||!king(v))S.noCap=0;else S.noCap++;
      conta(m,side,v,fim);cena(b0,m,side,!king(v)&&king(fim));
      if(!pvp)humor(side===1?(m.caps.length?'happy':'normal'):m.caps.length>1?'surprise':m.caps.length?'sad':'normal',2200);
      afterMove()}
    function aiMove(){if(S.over||S.turn!==1||pvp)return;const ms=legal();if(!ms.length)return;let m;
      if(C.diff==='facil'&&Math.random()<.5)m=ms[Math.floor(Math.random()*ms.length)];
      else if(ms.length===1)m=ms[0];
      else{/* notas de todas as jogadas; entre as quase iguais, o sorteio evita partidas repetidas */
        const nota=ms.map(q=>{const b=apply(S.b,q,1);return search(b,0,diffN-1,-1e9,1e9,1)[0]+gosto(b,1,est)*(C.diff==='pesadelo'?.6:1)}),mx=Math.max(...nota),bons=ms.filter((q,i)=>nota[i]>=mx-15);
        m=bons[Math.floor(Math.random()*bons.length)]}
      exec(m,1)}
    const podeDesfazer=()=>!pvp&&!S.over&&S.turn===mySide&&S.pilha.length>0;
    function desfaz(){if(!podeDesfazer())return;fila.pula();const q=S.pilha.pop();S.b=q.b;S.noCap=q.noCap;S.lost=q.lost;S.cap=q.cap;S.n=q.n;S.last=q.last;S.lastCaps=q.lc;S.pre=[];S.cands=[];S.dica=null;S.ajuda++;som('papel_folha','click');aviso('Jogada desfeita. Com ajuda, a conquista do Difícil não conta.',2600)}
    function dica(){if(pvp||S.over||S.turn!==mySide)return;const m=search(S.b,mySide,Math.max(3,Math.min(5,diffN)),-1e9,1e9,mySide)[1];if(!m)return;S.dica={p:m.path,ate:performance.now()+5000};S.pre=[];S.cands=[];S.ajuda++;som('papel_folha','click');aviso(`Tente ${m.path.map(sqName).join(' para ')}.`,5000)}
    function pickSq(i){
      if(S.over||S.turn!==mySide||i<0)return;if(fila.ativa())fila.pula();
      const ms=legal();
      if(!S.pre.length){const c=ms.filter(m=>m.from===i);if(!c.length){if(!own(S.b[i],mySide))return;aviso(ms.some(m=>m.cap)?'A captura é obrigatória: use uma peça marcada.':'Essa peça não pode andar.');som('ui_erro','error');return}S.pre=[i];S.cands=c;som('ui_toque','click');return}
      /* próxima casa do caminho */
      const k=S.pre.length;const nx=S.cands.filter(m=>m.path[k]===i);
      if(!nx.length){if(i===S.pre[0]){S.pre=[];S.cands=[];return}const c=ms.filter(m=>m.from===i);if(c.length){S.pre=[i];S.cands=c}else{som('ui_erro','error')}return}
      S.pre.push(i);S.cands=nx;
      const done=nx.find(m=>m.path.length===S.pre.length);
      if(done){if(host)exec(done,mySide);else{C.send('tmove',{k:'mv',path:done.path});S.pre=[];S.cands=[];S.waiting=true}}}
    /* ---------- pinturas prontas ---------- */
    const pecaImg=(e,k)=>GX.bake('dm:p:'+e+(k?'k':''),60,66,(g)=>{const c=EL[e].c,cx=30,cy=k?28:31;
      g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.ellipse(cx,54,21,7,0,0,TAU);g.fill();
      const disco=(y,b)=>{g.fillStyle=GX.shade(c,-.52);g.beginPath();g.ellipse(cx,y+5,22,20,0,0,TAU);g.fill();g.fillStyle=GX.shade(c,b);g.beginPath();g.ellipse(cx,y,22,20,0,0,TAU);g.fill();
        g.strokeStyle=GX.shade(c,-.38);g.lineWidth=1.6;g.beginPath();g.ellipse(cx,y,16.5,14.8,0,0,TAU);g.stroke();g.strokeStyle=GX.shade(c,.5);g.lineWidth=1.8;g.beginPath();g.arc(cx,y,20,Math.PI*1.1,Math.PI*1.75);g.stroke()};
      if(k)disco(cy+9,-.18);disco(cy,-.08);GX.icon(g,EL[e].ico,cx,cy,k?20:19,GX.shade(c,-.72));
      if(k){const s=SUB[e].c;g.strokeStyle=s;g.lineWidth=3;g.beginPath();g.ellipse(cx,cy,22,20,0,0,TAU);g.stroke();g.fillStyle='#1b1424';g.beginPath();g.arc(46,13,11,0,TAU);g.fill();g.strokeStyle=s;g.lineWidth=2;g.stroke();GX.icon(g,'coroa',46,13,14,s)}},{s:3});
    const tabImg=()=>GX.bake('dm:tab'+(flipped?1:0),472,472,(g,w,h,r)=>{
      g.fillStyle='#2c1a10';rr21(g,0,0,472,472,8);g.fill();g.fillStyle='#6b4527';rr21(g,3,3,466,466,6);g.fill();g.fillStyle='#24150c';g.fillRect(13,13,446,446);
      for(let R=0;R<8;R++)for(let c=0;c<8;c++){const esc2=(R+c)%2===1,X=16+c*55,Y=16+R*55;g.fillStyle=esc2?'#5a3a24':'#e2cfa6';g.fillRect(X,Y,55,55);g.save();g.beginPath();g.rect(X,Y,55,55);g.clip();g.strokeStyle=esc2?'rgba(25,10,2,.28)':'rgba(140,100,50,.2)';g.lineWidth=1;
        for(let i=0;i<6;i++){const y=Y+r()*55;g.beginPath();g.moveTo(X,y);g.bezierCurveTo(X+18,y+r()*6-3,X+36,y+r()*6-3,X+55,y+r()*4-2);g.stroke()}g.restore();
        const cc=flipped?7-c:c,rr2=flipped?7-R:R;g.font='600 10px "IBM Plex Sans",system-ui,sans-serif';g.fillStyle=esc2?'#e2cfa6':'#5a3a24';g.textBaseline='alphabetic';if(R===7){g.textAlign='right';g.fillText('ABCDEFGH'[cc],X+52,Y+52)}if(c===0){g.textAlign='left';g.fillText(String(8-rr2),X+3,Y+12)}}},{s:2});
    const BTN=[];
    return{
      g60intro:{title:'Dama do Véu',sub:`${EL[e0].n} contra ${EL[e1].n}`,acc:'#c9972a'},
      state:()=>S,reward:()=>S.rw,
      fim(res,mine){if(!mine)return;const emp=!(res.rows||[]).some(q=>q.w);
        S.rw={ob:Math.round((emp?5:mine.w?(pvp?22:18+diffN*2):4)*(pvp?1.3:gdMul38(C.diff))),why:'Dama do Véu'};
        if(mine.w){if(!pvp&&!S.ajuda&&(C.diff==='dificil'||C.diff==='pesadelo')){tally(q=>{q.mestre=1});C.achieve?.('dm_mestre')}
          if(S.lost===0&&!S.ajuda){tally(q=>{q.intacta=1});C.achieve?.('dm_intacta')}}
        const p=document.querySelector('#mgOver .mg-rank');if(p&&S.n)p.insertAdjacentHTML('afterend',`<p>${S.n} jogadas, ${S.cap} ${S.cap===1?'captura sua':'capturas suas'}${S.bestChain>1?`, maior cadeia de ${S.bestChain}`:''}.</p>`)},
      esc(){if(S.pre.length){S.pre=[];S.cands=[];return true}return false},
      key(code,down){if(!down)return;
        const d={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[code];
        if(d){let r,c;if(S.cur==null){const m=legal()[0];S.cur=S.turn===mySide&&m?m.from:flipped?1*8+2:5*8+2;return}
          r=S.cur>>3;c=S.cur&7;const f=flipped?-1:1;r=clamp8(r+d[0]*f);c=clamp8(c+d[1]*f);S.cur=r*8+c;return}
        if(code==='Enter'||code==='Space'){if(S.cur!=null)pickSq(S.cur)}
        else if(code==='KeyZ')desfaz();else if(code==='KeyH')dica()},
      ptr(t,x,y){if(t!=='down')return;S.cur=null;const b=BTN.find(q=>GX.dentro(q,x,y,2));if(b){if(b.on){if(b.id==='z')desfaz();else dica()}return}pickSq(sqAt(x,y))},
      step(){
        if(host&&net&&performance.now()>(S.bt||0)){S.bt=performance.now()+2000;bcast()}
        C.hud(GX.chips([{icon:'bandeira',label:'Jogadas',value:S.n},!pvp&&{icon:'olho',label:DIFF12[C.diff]?.n||'Médio',value:'Perseus '+EST[est].n}]))},
      msg(p){
        if(host&&p.t==='tmove'&&p.k==='mv'&&pvp){const side=ids.indexOf(p.from);if(side<0||side!==S.turn||S.over)return;const path=(Array.isArray(p.path)?p.path:[]).map(Number);const m=legal().find(q=>q.path.length===path.length&&q.path.every((v,i)=>v===path[i]));if(m)exec(m,side)}
        if(!host&&p.t==='tstate'&&p.k==='st'&&p.from===C.room.host){const nb=String(p.b||'').split('').map(Number);
          const turn=p.turn===1?1:0,last=Array.isArray(p.last)?p.last.slice(0,20).map(Number):null,lc=Array.isArray(p.lc)?p.lc.slice(0,20).map(Number):[];
          if(nb.length===64&&nb.join('')!==S.b.join('')){const b0=S.b;S.b=nb;
            if(last&&last.length>1&&b0[last[0]]){const side=b0[last[0]]>2?1:0,m={from:last[0],path:last,caps:lc},f=nb[last[last.length-1]];conta(m,side,b0[last[0]],f);cena(b0,m,side,!king(b0[last[0]])&&king(f))}
            S.pre=[];S.cands=[]}
          if(turn!==S.turn){S.pre=[];S.cands=[]}
          S.turn=turn;S.last=last;S.lastCaps=lc;S.over=!!p.over;S.noCap=p.nc|0;S.waiting=false}},
      left(u){if(!host||S.over||!pvp)return;const i=ids.indexOf(u);if(i>=0)finish(1-i,'O adversário saiu da mesa.')},
      draw(x){
        const W=L.W,H=L.H,ret=L.id==='retrato',now=performance.now(),mine=S.turn===mySide&&!S.over;BTN.length=0;
        fila.tick();const mv=S.mv,parado=!mv;
        x.drawImage(GX.bake(`dm:bg:${W}x${H}:${MS?MS.chave():0}`,W,H,g=>{g.fillStyle='#17110f';g.fillRect(0,0,W,H);MS?.ladrilho(g,'madeira_e',0,0,W,H);const q=g.createRadialGradient(240,320,60,240,320,560);q.addColorStop(0,'#3a2719');q.addColorStop(1,'rgba(23,17,15,0)');g.fillStyle=q;g.fillRect(0,0,W,H)}),0,0,W,H);
        const conta2=side=>{const b=mv?mv.b0:S.b;let n=0;for(const v of b)if(v&&(v>2?1:0)===side)n++;return n-(mv&&mv.side!==side?mv.feitas:0)};
        /* faixa de cada jogador: retrato, Elemento e peças */
        const faixa=(side,y)=>{const u=ids[side],i=info(u),e=EL[ELS[side]],vez=S.turn===side&&!S.over;x.fillStyle=vez?'#3d2c1c':'#241a14';rr21(x,12,y,456,56,10);x.fill();if(vez){x.fillStyle='#ffd36b';rr21(x,12,y+8,4,40,2);x.fill()}
          x.save();x.beginPath();x.rect(20,y-14,60,70);x.clip();GX.perseus(x,i.c,50,y+56,58,side!==mySide&&now<S.humT?S.hum:u==='~ai'&&vez?'wink':'normal',{cauda:false});x.restore();
          GX.hud.text(x,i.n,88,y+19,{size:17,max:230,stroke:0});GX.icon(x,e.ico,96,y+41,15,e.c);GX.hud.text(x,e.n,108,y+41,{size:14,col:'#e4d6bf',w:500,stroke:0});
          GX.draw(x,pecaImg(ELS[side]),398,y+28,{w:36,h:40});GX.hud.text(x,String(conta2(side)),452,y+29,{size:24,al:'right',stroke:0})};
        faixa(1-mySide,40);faixa(mySide,564);
        x.drawImage(tabImg(),BX-16,BY-16,472,472);
        /* última jogada */
        if(S.last&&parado){const p=S.last;[p[0],p[p.length-1]].forEach(i=>{const[X,Y]=sqXY(i);x.fillStyle='rgba(255,211,107,.26)';x.fillRect(X,Y,CS,CS)});
          x.strokeStyle='rgba(255,211,107,.7)';x.lineWidth=3;x.lineCap='round';x.lineJoin='round';x.beginPath();p.forEach((i,k)=>{const[X,Y]=meio(i);k?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke()}
        const ms=mine&&parado?legal():[],mand=ms.some(m=>m.cap),from=S.pre.length?S.pre[0]:-1;
        const casa=(i,col,lw=3)=>{const[X,Y]=sqXY(i);x.strokeStyle=col;x.lineWidth=lw;x.strokeRect(X+lw/2+1,Y+lw/2+1,CS-lw-2,CS-lw-2)};
        if(from<0&&mand)new Set(ms.map(m=>m.from)).forEach(i=>casa(i,'#ff8a5c'));
        if(from>=0){casa(from,'#8df0b4');S.pre.slice(1).forEach(i=>casa(i,'#8df0b4',2));
          new Set(S.cands.map(m=>m.path[S.pre.length]).filter(v=>v!=null)).forEach(i=>{const[X,Y]=meio(i);x.fillStyle='#8df0b4';x.beginPath();x.arc(X,Y,10,0,TAU);x.fill();x.strokeStyle='#123420';x.lineWidth=2;x.stroke()})}
        /* perigo: só no Fácil, as suas peças que podem ser tomadas agora */
        if(!pvp&&C.diff==='facil'&&mine&&parado&&from<0){const k=memK;if(S.pk!==k){S.pk=k;S.per=[...new Set(movesFor(S.b,1-mySide).filter(m=>m.cap).flatMap(m=>m.caps))]}S.per.forEach(i=>{const[X,Y]=sqXY(i);GX.icon(x,'caveira',X+45,Y+45,15,'#ff9a8a')})}
        /* peças; a que se move é desenhada por último */
        const b=mv?mv.b0:S.b,peca=(v,X,Y,al=0)=>GX.draw(x,pecaImg(ELS[v>2?1:0],king(v)),X,Y-al-1,{w:58,h:64});
        for(let i=0;i<64;i++){const v=b[i];if(!v||(mv&&i===mv.m.from))continue;if(mv){const q=mv.m.caps.indexOf(i);if(q>=0&&q<mv.feitas)continue}const[X,Y]=meio(i);peca(v,X,Y)}
        if(mv){const p=mv.m.path,t=Math.min(.9999,(mv.k||0)/mv.parte)*mv.n,k=Math.min(mv.n-1,Math.floor(t)),f=calm()?1:GX.vai(t-k),[ax,ay]=meio(p[k]),[bx,by]=meio(p[k+1]),alt=mv.m.caps.length&&!calm()?Math.sin(Math.PI*f)*26:0,X=ax+(bx-ax)*f,Y=ay+(by-ay)*f,v=mv.b0[mv.m.from];
          if(alt)GX.shadow(x,X,Y+18,40,{alt});const gira=mv.coroa&&mv.k>=mv.parte?GX.trecho(mv.k,mv.parte,1):0,nv=gira>.4?(v>2?4:2):v;
          if(gira){x.save();x.translate(X,Y);const s=1+.35*Math.sin(Math.PI*gira);x.scale(s,s);peca(nv,0,0);x.restore()}else peca(nv,X,Y,alt)}
        if(mine&&mand&&parado){const best={};ms.forEach(m=>{best[m.from]=Math.max(best[m.from]||0,m.caps.length)});
          Object.keys(best).forEach(k=>{if(best[k]<2)return;const[X,Y]=sqXY(+k);x.fillStyle='#ff8a5c';x.beginPath();x.arc(X+11,Y+11,11,0,TAU);x.fill();GX.hud.text(x,String(best[k]),X+11,Y+12,{size:13,al:'center',col:'#1b1424',w:800})});
          if(from>=0)new Set(S.cands.flatMap(m=>m.caps)).forEach(i=>{const[X,Y]=meio(i);x.strokeStyle='#ff8a5c';x.lineWidth=3;x.beginPath();x.arc(X,Y,25,0,TAU);x.stroke()})}
        if(S.dica&&now<S.dica.ate&&mine){x.strokeStyle='#7fe3ff';x.lineWidth=5;x.setLineDash([9,7]);x.beginPath();S.dica.p.forEach((i,k)=>{const[X,Y]=meio(i);k?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke();x.setLineDash([]);const[X,Y]=meio(S.dica.p[S.dica.p.length-1]);x.beginPath();x.arc(X,Y,16,0,TAU);x.stroke()}
        if(S.cur!=null)casa(S.cur,'#ffffff',4);
        fila.draw(x);
        /* de quem é a vez e o que fazer: numa faixa só dela */
        const vez=S.over?'Fim da partida':mine?'Sua vez':!pvp?'Perseus está pensando':'Vez de '+info(ids[S.turn]).n;
        const txt=now<S.msgT?S.hint:S.waiting?'Enviando a sua jogada…':S.over?'':mine?(mand?'Captura obrigatória: toque na peça marcada e nas casas do caminho.':from>=0?'Agora toque na casa de destino.':'Toque numa peça e depois na casa de destino.'):!pvp&&S.n<3?`Hoje ele joga ${EST[est].n}: ${EST[est].d}.`:'';
        const tx=ret?14:494,tw=ret?452:262,ty=ret?632:60;
        GX.hud.text(x,vez,ret?14:494,ret?642:46,{size:19,col:mine?'#ffd36b':'#f4ead6',stroke:0,max:tw});
        GX.linhas(x,txt,tx,ret?655:66,tw,{size:14,min:12,col:'#e4d6bf',max:ret?2:5});
        if(!pvp){const pd=podeDesfazer(),hw=ret?220:262,Y=ret?702:500;
          BTN.push({id:'z',on:pd,...GX.botao(x,{X:ret?14:494,Y,w:hw,h:52,txt:'Desfazer',sub:touch12()?'':'Z',off:!pd})});
          BTN.push({id:'h',on:mine,...GX.botao(x,{X:ret?246:494,Y:ret?702:564,w:hw,h:52,txt:'Dica',sub:touch12()?'':'H',ico:'olho',off:!mine})})}
        if(!ret){/* peças tomadas, dos dois lados */
          [[1-mySide,'Tomadas por você',210],[mySide,'Tomadas de você',330]].forEach(([sd,t,y])=>{const n=12-conta2(sd);GX.hud.text(x,t,494,y,{size:14,col:'#cdbca2',w:500,stroke:0});if(!n)GX.hud.text(x,'nenhuma',494,y+26,{size:15,col:'#e4d6bf',w:500,stroke:0});for(let i=0;i<n;i++)GX.draw(x,pecaImg(ELS[sd]),512+(i%6)*42,y+36+(i/6|0)*32,{w:34,h:37})})}
      }};
  }
  T3.damaVeu={moves:movesFor,init,apply,search};
  const elOpts=(sk)=>EL.map((e,i)=>({v:String(i),n:e.n,ico:e.g}));
  defineArcadeGame('dama',{name:'Dama do Véu',short:'Dama',ico:'♟',status:'ready',make:dama,modes:['ai','pvp'],max:2,rec:false,unit:'vitória',W:480,H:640,pad:'',
    desc:'Damas 8×8 com captura obrigatória, cadeias de capturas e Dama voadora. Cada lado joga com um Elemento; a promoção ganha o selo de Sub-elemento.',
    rule:'Peças comuns andam para a frente e capturam em qualquer sentido. A captura é obrigatória e a cadeia deve ser completada. Ao chegar à última fileira a peça vira Dama e anda quantas casas quiser na diagonal.',
    keys:'Clique na peça e nas casas do caminho, ou setas e Enter · Esc cancela · Z desfaz · H dá uma dica',touch:'Toque na peça e nas casas do caminho',
    setup:{def:()=>({e0:'4',e1:'1',est:''}),
      intro:o=>o._m==='pvp'?'O anfitrião define os Elementos dos dois lados.':'Escolha os Elementos e a dificuldade do Perseus.',
      fields:o=>[{k:'e0',l:o._m==='pvp'?'Elemento do anfitrião':'Seu Elemento',opts:elOpts()},{k:'e1',l:o._m==='pvp'?'Elemento do rival':'Elemento do Perseus',opts:elOpts()},...(o._m==='pvp'?[]:[{k:'est',l:'Jeito do Perseus',opts:[{v:'',n:'Surpresa',ico:'🎲'},{v:'0',n:'Cauteloso',ico:'🛡'},{v:'1',n:'Caçador',ico:'🏹'},{v:'2',n:'Estrategista',ico:'🧭'}]}])],
      fix:o=>{if(!EL[+o.e0])o.e0='4';if(!EL[+o.e1])o.e1='1';if(o.e0===o.e1)o.e1=String((+o.e1+1)%5);if(!['0','1','2'].includes(o.est))o.est=''},
      sum:()=>'Vence quem capturar tudo ou deixar o rival sem jogadas.'}});
  console.info('[Tulpa] Dama do Véu carregada');
})();
