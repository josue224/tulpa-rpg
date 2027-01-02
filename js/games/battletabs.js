/* ===================================================================
   TULPA · ARCADE · ⚓ FROTA TÁTICA (id: battletabs)
   Sob demanda (js/60d). IIFE, sem globais. Batalha naval em grade 8×8
   em que cada navio canaliza um Elemento ou Sub-elemento com recarga.
   Solo contra o Almirante Perseus (IA tática) ou PvP por convite. O
   anfitrião é a autoridade: guarda as duas frotas, valida cada ação e
   chama C.finish. O convidado só recebe a própria frota e as marcas
   públicas (a frota do anfitrião nunca viaja).
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcFrota)return;window.__arcFrota=true;
  const N=8,TAU=Math.PI*2;
  const EX=64,EY=46,ECS=44,OCS=24;
  const COR=window.GFX60.pal;
  const SH=[
    {k:'nat',n:'Corveta de Natureza',sz:2,cd:3,c:COR.natureza,g:'🌿',ab:'Tiro Rápido',d:'um tiro que não gasta a vez'},
    {k:'ver',n:'Barco da Verdade',sz:3,cd:3,c:COR.verdade,g:'👁',ab:'Sonar 3×3',d:'conta as casas de navio em 3×3'},
    {k:'sol',n:'Cruzador do Sol',sz:3,cd:4,c:'#ffc060',g:'☀',ab:'Raio em Cruz',d:'atinge 5 casas em cruz'},
    {k:'ine',n:'Bombardeiro de Inexistência',sz:4,cd:5,c:COR.inexistencia,g:'◐',ab:'Linha do Vazio',d:'atinge a linha ou a coluna inteira'},
    {k:'pof',n:'Submarino de Pofenia',sz:3,cd:3,c:'#b58cf0',g:'▣',ab:'Ataque Furtivo',d:'dois tiros de uma vez em casas livres'}];
  /* ordens do Almirante: não dependem de um navio e têm recarga própria */
  const CM=[{k:'rad',n:'Varredura de Radar',t:'RADAR',cd:5,ini:0,c:'#4ee0a8',g:'📡',d:'marca uma casa com navio sem gastar a vez'},
    {k:'sal',n:'Salva Pesada',t:'SALVA',cd:6,ini:3,c:'#ff7a4a',g:'💣',d:'atinge um quadrado 2×2'}];
  const NEW=[['bt_cruz','☀️','Cruz Radiante','Atinja 3 casas de navio com um só Raio em Cruz.'],['bt_linha','🌑','Linha do Vazio','Atinja 3 casas de navio com uma Linha do Vazio.'],
    ['bt_mestre','⚓','Almirante do Véu','Vença o Almirante Perseus no Difícil da Frota Tática.'],['bt_perfeito','🛡️','Frota Intacta','Vença sem perder nenhum navio.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().bt||{};
  Object.assign(PROG20,{bt_cruz:()=>[pg().cruz?1:0,1],bt_linha:()=>[pg().linha?1:0,1],bt_mestre:()=>[pg().mestre?1:0,1],bt_perfeito:()=>[pg().perf?1:0,1]});
  const tally=f=>progPut38(q=>{q.bt=q.bt||{};f(q.bt)});
  S5.btPing=t=>{o5('sine',1320,t,.5,{to:1240,gain:.05,wet:.8});o5('sine',1320,t+.32,.4,{to:1240,gain:.018,wet:.9})};
  const rc=i=>[i>>3,i&7],ix=(r,c)=>r*8+c,inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
  function place(){const occ=new Set(),ships=[];
    for(const s of SH){for(let t=0;t<500;t++){const hz=Math.random()<.5,r=Math.floor(Math.random()*(hz?8:8-s.sz+1)),c=Math.floor(Math.random()*(hz?8-s.sz+1:8));
      const cells=[];for(let i=0;i<s.sz;i++)cells.push(hz?ix(r,c+i):ix(r+i,c));
      /* sem encostar em outro navio (nem na diagonal) */
      const bad=cells.some(q=>{const[a,b]=rc(q);for(let da=-1;da<=1;da++)for(let db=-1;db<=1;db++)if(inb(a+da,b+db)&&occ.has(ix(a+da,b+db)))return true;return false});
      if(!bad){cells.forEach(q=>occ.add(q));ships.push({k:s.k,cells});break}}}
    return ships}
  function area(ab,t,dir){const[r,c]=rc(t);
    if(ab==='sal'){const a=Math.min(r,6),b=Math.min(c,6);return[ix(a,b),ix(a,b+1),ix(a+1,b),ix(a+1,b+1)]}
    if(ab==='sol')return[[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(a=>inb(a[0],a[1])).map(a=>ix(a[0],a[1]));
    if(ab==='ver'){const o=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(inb(r+a,c+b))o.push(ix(r+a,c+b));return o}
    if(ab==='ine'){const o=[];for(let i=0;i<8;i++)o.push(dir?ix(i,c):ix(r,i));return o}
    return[t]}

  function frota(C){
    const GX=window.GFX60;GX.skin({acc:'#4aa3c8'});
    const MS=window.T3?.mesasArte?.cria('battletabs')||null,som=(a,b)=>{if(!MS?.evento(a))GX.som(a,b)};
    const o=C.room.opt||{},net=C.net,host=!net||C.host,me=C.me,pvp=net;
    const ids=pvp?[C.players[0].u,C.players[1]?C.players[1].u:'~ai']:[me,'~ai'];
    const mySide=Math.max(0,ids.indexOf(me)),foe=1-mySide;
    const diffN={facil:1,medio:2,dificil:3,pesadelo:4}[C.diff]||2;
    const info=u=>u==='~ai'?{n:'Almirante Perseus',c:-1}:(C.players.find(p=>p.u===u)||{n:'?',c:0});
    const S={fl:[[],[]],m:[Array(64).fill(0),Array(64).fill(0)],sc:[{},{}],rad:[[],[]],cd:[[0,0,0,0,0,CM[0].ini,CM[1].ini],[0,0,0,0,0,CM[0].ini,CM[1].ini]],boom:[],sweep:0,turn:0,over:false,rw:null,last:null,sk:[[],[]],
      ab:'basic',dir:0,pick:[],hover:-1,mira:-1,hint:'',hintT:0,aiAt:0,again:false,btn:[],n:0,tiros:0,certos:0,arr:null};
    if(host){S.fl=[place(),place()];S.turn=0}
    const fila=GX.fila(),calm=()=>GX.reduced();
    /* V = marcas que a tela mostra; só alcançam S.m quando o projétil chega */
    let V=[S.m[0].slice(),S.m[1].slice()];
    const L=GX.palco({retrato:[480,800],paisagem:[820,462]});
    const lay=()=>L.id==='retrato'?{bt:[12,446,110,52,4,5],desc:[14,556,452],own:[16,602],msg:[226,612,240],arr:[14,604]}:{bt:[440,262,88,52,4,5],desc:[440,376,366],own:[612,46],msg:[440,60,162],arr:[440,60]};
    const sunk=(side,ship)=>ship.cells.every(q=>S.m[side][q]>=2);
    const alive=(side,k)=>{const s=S.fl[side].find(q=>q.k===k);return!!s&&!sunk(side,s)};
    const shipsLeft=side=>S.nl?S.nl[side]:S.fl[side].filter(s=>!sunk(side,s)).length;
    const pl=(n,a,b)=>`${n} ${n===1?a:b}`,nome=q=>'ABCDEFGH'[q&7]+((q>>3)+1);
    function bcast(){if(!(net&&host))return;const g=S.fl[1];
      C.send('tstate',{k:'st',m:[S.m[0].join(''),S.m[1].join('')],sc:S.sc,rad:S.rad,cd:S.cd,turn:S.turn,over:S.over,again:S.again,last:S.last,n:S.n,sk:S.sk,nl:[shipsLeft(0),shipsLeft(1)],fl:g.map(s=>({k:s.k,c:s.cells})),
        /* a frota do anfitrião só viaja depois que a batalha acabou */
        ...(S.over?{rv:S.fl[0].map(s=>({k:s.k,c:s.cells}))}:{})})}
    function finish(win,why){if(S.over||!host)return;S.over=true;
      const rows=ids.map((u,i)=>({u,n:info(u).n,c:info(u).c,s:shipsLeft(i),w:i===win})),por={};
      ids.forEach((u,i)=>{if(u!=='~ai')por[u]={title:i===win?'Vitória no mar do Véu':`${info(ids[win]).n} venceu`,html:`<p>${esc(why||(i===win?'Todos os navios inimigos foram a pique.':'Os seus cinco navios foram a pique.'))}</p>`}});
      bcast();
      /* a última cena e a frota inimiga revelada vêm antes do cartão */
      mgLater(()=>C.finish({title:`${info(ids[win]).n} venceu`,rows,unit:'navios',html:`<p>${esc(why||'Uma das frotas foi inteira a pique.')}</p>`,por}),Math.min(2600,fila.resta())+(calm()?500:1300))}
    function fire(def,t,af){const f=S.fl[def].find(s=>s.cells.includes(t));
      if(S.m[def][t]>=1)return 0;
      if(!f){S.m[def][t]=1;return 0}
      S.m[def][t]=2;if(sunk(def,f)){f.cells.forEach(q=>{S.m[def][q]=3});S.sk[def].push(f.k);af.push({k:f.k,c:f.cells.slice()});
        /* navios nunca se encostam: a água em volta do que afundou fica marcada */
        f.cells.forEach(q=>{const[r,c]=rc(q);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(inb(r+a,c+b)&&S.m[def][ix(r+a,c+b)]===0)S.m[def][ix(r+a,c+b)]=1})}return 1}
    const alvos=a=>a.ab==='basic'||a.ab==='nat'||a.ab==='pof'?a.cells:area(a.ab,a.cells[0],a.dir);
    /* conquistas e contas de cada aparelho */
    function conta(l){if(l.side!==mySide||l.ab==='ver'||l.ab==='rad')return;S.tiros++;if(l.hits)S.certos++;
      if(l.ab==='sol'&&l.hits>=3){tally(q=>{q.cruz=1});C.achieve?.('bt_cruz')}if(l.ab==='ine'&&l.hits>=3){tally(q=>{q.linha=1});C.achieve?.('bt_linha')}}
    function leitura(l){if(l.side!==mySide)return;
      if(l.ab==='rad'){S.sweep=performance.now();const q=S.rad[foe][S.rad[foe].length-1];som('jg_radar','btPing');if(q!=null)hintMsg('Radar: contato em '+nome(q)+'.',4000)}
      if(l.ab==='ver'){const n=S.sc[foe][l.cells[0]]|0;som('jg_radar','btPing');hintMsg(n?`Sonar: ${pl(n,'casa de navio','casas de navio')} na área.`:'Sonar: só água na área.',4000)}}
    /* executa uma ação já validada */
    function exec(side,a){const def=1-side,af=[];let hits=0;const sh=SH.findIndex(s=>s.k===a.ab),cm=CM.findIndex(s=>s.k===a.ab);
      S.n++;S.arr=null;
      if(a.ab==='rad'){
        const pool=[];S.fl[def].forEach(s=>s.cells.forEach(q=>{if(S.m[def][q]===0&&!S.rad[def].includes(q))pool.push(q)}));
        if(pool.length)S.rad[def].push(pool[Math.floor(Math.random()*pool.length)]);
        S.last={side,ab:'rad',cells:[0],dir:0,hits:0,af:[]};leitura(S.last);
        S.cd[side][SH.length+cm]=CM[cm].cd;S.aiAt=performance.now()+900;bcast();return}
      if(a.ab==='ver'){let n=0;area('ver',a.cells[0]).forEach(q=>{if(S.fl[def].some(s=>s.cells.includes(q)&&S.m[def][q]<2))n++});S.sc[def][a.cells[0]]=n}
      else alvos(a).forEach(q=>{hits+=fire(def,q,af)});
      S.last={side,ab:a.ab,cells:a.cells.slice(),dir:a.dir|0,hits,af};
      if(cm>=0)S.cd[side][SH.length+cm]=CM[cm].cd+1;
      conta(S.last);leitura(S.last);cena(S.last);
      if(sh>=0&&a.ab!=='basic')S.cd[side][sh]=SH[sh].cd+1;
      if(!S.fl[def].some(s=>!sunk(def,s))){finish(side,'');return}
      if(a.ab==='nat'&&hits>=0&&!S.again){S.again=true;S.aiAt=performance.now()+fila.resta()+400;bcast();return}
      S.again=false;S.cd[side]=S.cd[side].map(v=>Math.max(0,v-1));S.turn=def;S.aiAt=performance.now()+(pvp?0:fila.resta()+480);bcast()}
    function valid(side,a){if(S.over||S.turn!==side||!a||typeof a.ab!=='string')return false;
      const cells=Array.isArray(a.cells)?a.cells.map(Number):[];if(cells.some(q=>!Number.isInteger(q)||q<0||q>63))return false;a.cells=cells;a.dir=a.dir?1:0;
      const unk=q=>S.m[1-side][q]===0;
      if(a.ab==='basic')return cells.length===1&&unk(cells[0]);
      const ci=CM.findIndex(s=>s.k===a.ab);
      if(ci>=0)return cells.length===1&&!S.again&&S.cd[side][SH.length+ci]<=0&&S.fl[side].some(f=>!sunk(side,f));
      const si=SH.findIndex(s=>s.k===a.ab);if(si<0||!alive(side,a.ab)||S.cd[side][si]>0)return false;
      if(S.again&&a.ab!=='basic')return false;
      if(a.ab==='pof')return cells.length===2&&cells[0]!==cells[1]&&cells.every(unk);
      if(a.ab==='nat')return cells.length===1&&unk(cells[0]);
      return cells.length===1}
    /* ---------- encenação: o tiro voa, bate, e só então a marca aparece ---------- */
    const pos=(q,noInimigo)=>{const[r,c]=rc(q);if(noInimigo)return[EX+c*ECS+ECS/2,EY+r*ECS+ECS/2,ECS];const[OX,OY]=lay().own;return[OX+c*OCS+OCS/2,OY+r*OCS+OCS/2,OCS]};
    function cena(l){if(l.ab==='ver'||l.ab==='rad')return;const meu=l.side===mySide,def=1-l.side,cells=alvos(l),depois=S.m[def].slice(),vazias=cells.filter(q=>depois[q]>=1);
      const poe=()=>{V[def]=depois};
      fila.push({id:'voa',ms:meu?380:330,curto:90,som:'jg_golpe',antigo:'click',desenha(x,k){vazias.forEach((q,i)=>{const kk=Math.min(1,k*1.25-i*.04);if(kk<=0||kk>=1)return;const[X,Y]=pos(q,meu),x0=meu?EX+ECS*4:lay().own[0]+OCS*4,y0=meu?EY+ECS*8+30:lay().own[1]-60,h=meu?90:46,px=x0+(X-x0)*kk,py=y0+(Y-y0)*kk-Math.sin(Math.PI*kk)*h;
          x.fillStyle='rgba(255,214,150,.35)';x.beginPath();x.arc(x0+(X-x0)*(kk-.06),y0+(Y-y0)*(kk-.06)-Math.sin(Math.PI*(kk-.06))*h,4,0,TAU);x.fill();x.fillStyle='#ffe2a8';x.beginPath();x.arc(px,py,meu?6:4,0,TAU);x.fill()})}},
        {id:'bate',ms:300+Math.min(260,vazias.length*45),curto:160,entra(){poe();vazias.forEach((q,i)=>{const[X,Y,r]=pos(q,meu),hit=depois[q]>=2;S.boom.push({X,Y,hit,t:performance.now()+(calm()?0:i*45),r});if(S.boom.length>24)S.boom.shift();GX.emit(hit?'explosao':'brilho',X,Y,{col:hit?'#ff9a4a':'#bfe6ff',amount:hit?.7:.35})});
          if(l.hits)som('explosao',meu?'mgCoin':'fumble');else som('jg_agua','click');
          if(l.hits){const[X,Y]=pos(cells.find(q=>depois[q]>=2)??cells[0],meu);GX.impact(X,Y,{col:'#ff9a4a',force:Math.min(2,.6+l.hits*.35)});if(meu)GX.combo(EX+ECS*4,EY+30,{key:'bt',window:60000,quiet:true});else GX.vibra(30)}else if(meu)GX.comboBreak('bt')},sai:poe});
      (l.af||[]).forEach(z=>{const s=SH.find(q=>q.k===z.k);if(!s)return;fila.push({id:'afunda',ms:1050,curto:420,som:'jg_fase',antigo:meu?'mgWin':'mgLose',desenha(x,k){
        const p=z.c.map(q=>pos(q,meu)),X=(p[0][0]+p[p.length-1][0])/2,Y=(p[0][1]+p[p.length-1][1])/2,vert=p[0][0]===p[p.length-1][0],esc2=(meu?ECS:OCS)/40;
        const afoga=GX.trecho(k,.15,.85);x.save();x.translate(X,Y);if(vert)x.rotate(Math.PI/2);x.rotate(calm()?0:afoga*.35);x.globalAlpha=1-afoga;GX.draw(x,navioImg(z.k),0,afoga*14,{w:s.sz*40*esc2*(1-.15*afoga),h:40*esc2*(1-.4*afoga)});x.restore();
        for(let i=0;i<3;i++){const r=((k*2+i/3)%1);x.strokeStyle=`rgba(190,230,255,${.6*(1-r)*(1-k)})`;x.lineWidth=2.5;x.beginPath();x.ellipse(X,Y,10+r*50*esc2*1.3,6+r*30*esc2,0,0,TAU);x.stroke()}
        const f=Math.min(1,k*6,(1-k)*6),by=EY+ECS*4-28;x.globalAlpha=f;x.fillStyle='#f4ead6';rr21(x,EX-10,by,ECS*8+20,56,8);x.fill();GX.hud.text(x,s.n,EX+ECS*4,by+20,{size:19,al:'center',col:'#14202e',max:ECS*8});GX.hud.text(x,meu?'afundou. Em volta dele só há água.':'da sua frota afundou.',EX+ECS*4,by+41,{size:14,al:'center',col:'#3a4656',w:500,max:ECS*8+8})}})});
    }
    /* ---------- IA do Almirante ---------- */
    function aiWeights(side){const def=1-side,M=S.m[def],w=Array(64).fill(0);
      for(let q=0;q<64;q++){if(M[q]!==0)continue;const[r,c]=rc(q);w[q]=1;if(diffN>=2&&(r+c)%2===0)w[q]+=1}
      S.rad[def].forEach(q=>{if(M[q]===0)w[q]+=30});
      for(let q=0;q<64;q++)if(M[q]===2){const[r,c]=rc(q);
        [[0,1],[0,-1],[1,0],[-1,0]].forEach(([a,b])=>{const rr=r+a,cc=c+b;if(!inb(rr,cc)||M[ix(rr,cc)]!==0)return;w[ix(rr,cc)]+=diffN>=2?9:5;
          if(diffN>=3&&inb(r-a,c-b)&&M[ix(r-a,c-b)]===2)w[ix(rr,cc)]+=10})}
      if(diffN>=3)Object.keys(S.sc[def]).forEach(k=>{const n=S.sc[def][k];area('ver',+k).forEach(q=>{if(M[q]===0)w[q]=n?w[q]+3*n:0})});
      return w}
    function aiAct(){const side=1,def=0,w=aiWeights(side);const M=S.m[def];
      const best=(arr)=>{let m=-1,pool=[];arr.forEach(([q,v])=>{if(v>m){m=v;pool=[q]}else if(v===m)pool.push(q)});return pool[Math.floor(Math.random()*pool.length)]};
      const unk=[];for(let q=0;q<64;q++)if(M[q]===0)unk.push(q);if(!unk.length)return;
      const ready=SH.filter((s,i)=>alive(side,s.k)&&S.cd[side][i]===0&&!S.again).map(s=>s.k);
      const hasHit=M.some(v=>v===2);
      const centerScore=ab=>{let bq=-1,bv=-1;for(let q=0;q<64;q++){const v=area(ab,q,0).reduce((s,x)=>s+(M[x]===0?w[x]:0),0);if(v>bv){bv=v;bq=q}}return[bq,bv]};
      let a=null;
      if(diffN>=2&&!S.again&&S.cd[side][5]<=0&&!hasHit){exec(side,{ab:'rad',cells:[0],dir:0});return}
      if(diffN>=2&&!S.again&&S.cd[side][6]<=0){const[q,v]=centerScore('sal');if(v>=(diffN>=3?10:6)&&Math.random()<.8){a={ab:'sal',cells:[q]};if(valid(side,a)){exec(side,a);return}a=null}}
      if(diffN>=2&&ready.length&&Math.random()<(diffN===2?.4:.85)){
        if(diffN>=3&&!hasHit&&ready.includes('ver')){const[q]=centerScore('ver');a={ab:'ver',cells:[q]}}
        else if(ready.includes('sol')){const[q,v]=centerScore('sol');if(v>=(diffN>=3?10:6))a={ab:'sol',cells:[q]}}
        if(!a&&ready.includes('ine')){let bq=-1,bv=-1,bd=0;for(let q=0;q<64;q++)for(let d=0;d<2;d++){const v=area('ine',q,d).reduce((s,x)=>s+(M[x]===0?w[x]:0),0);if(v>bv){bv=v;bq=q;bd=d}}if(bv>=(diffN>=3?14:10))a={ab:'ine',cells:[bq],dir:bd}}
        if(!a&&ready.includes('pof')&&unk.length>3){const q1=best(unk.map(q=>[q,w[q]]));const q2=best(unk.filter(q=>q!==q1).map(q=>[q,w[q]]));a={ab:'pof',cells:[q1,q2]}}
        if(!a&&ready.includes('nat')&&!S.again){a={ab:'nat',cells:[best(unk.map(q=>[q,w[q]]))]}}}
      if(!a){const q=diffN===1?unk[Math.floor(Math.random()*unk.length)]:best(unk.map(q=>[q,w[q]]));a={ab:'basic',cells:[q]}}
      if(valid(side,a))exec(side,a);else{const q=unk[0];exec(side,{ab:'basic',cells:[q],dir:0})}}
    /* ---------- arrumar a frota: só antes do primeiro tiro da batalha ---------- */
    const podeArr=()=>!S.over&&S.n===0;
    const cabe=(fl,i,cells)=>cells.length===SH.find(s=>s.k===fl[i].k).sz&&!cells.some(q=>{if(q<0)return true;const[a,b]=rc(q);return fl.some((s,j)=>j!==i&&s.cells.some(z=>{const[c,d]=rc(z);return Math.abs(a-c)<2&&Math.abs(b-d)<2}))});
    const casas=(q,sz,vert)=>{const[r,c]=rc(q),l=[];for(let i=0;i<sz;i++){const a=r+(vert?i:0),b=c+(vert?0:i);l.push(inb(a,b)?ix(a,b):-1)}return l};
    const emPe=s=>s.cells.length>1&&s.cells[1]-s.cells[0]===8;
    function certo(fl){return Array.isArray(fl)&&fl.length===5&&SH.every((s,i)=>fl[i]&&fl[i].k===s.k)&&fl.every((s,i)=>{const v=emPe(s),l=casas(s.cells[0],SH[i].sz,v);return l.every((q,j)=>q===s.cells[j])&&cabe(fl,i,s.cells)})}
    function manda(){if(!host)C.send('tmove',{k:'fl',fl:S.fl[mySide].map(s=>({k:s.k,c:s.cells}))});else bcast()}
    function arruma(t,x,y){const A=S.arr,q=enemyCell(x,y),fl=S.fl[mySide];
      if(t==='down'){if(q<0){A.sel=-1;return}const i=fl.findIndex(s=>s.cells.includes(q));if(i>=0){A.era=A.sel===i;A.sel=i;A.off=fl[i].cells.indexOf(q);A.de=q;A.mexeu=false}else if(A.sel>=0){const l=casas(q,fl[A.sel].cells.length,emPe(fl[A.sel]));if(cabe(fl,A.sel,l)){fl[A.sel].cells=l;som('peca_madeira','click');manda()}else som('ui_erro','error')}}
      else if(t==='move'&&A.de!=null&&q>=0&&q!==A.de){const s=fl[A.sel],v=emPe(s),[r,c]=rc(q),r0=r-(v?A.off:0),c0=c-(v?0:A.off);if(!inb(r0,c0))return;const l=casas(ix(r0,c0),s.cells.length,v);if(cabe(fl,A.sel,l)&&l[0]!==s.cells[0]){s.cells=l;A.de=q;A.mexeu=true}}
      else if(t==='up'&&A.de!=null){if(A.mexeu){som('peca_madeira','click');manda()}else if(A.era)gira();A.de=null}}
    function gira(){const A=S.arr,fl=S.fl[mySide];if(!A||A.sel<0)return;const s=fl[A.sel],v=!emPe(s),[r,c]=rc(s.cells[0]);
      for(const[a,b]of [[0,0],[-1,0],[0,-1],[-2,0],[0,-2],[-3,0],[0,-3],[1,0],[0,1]]){if(!inb(r+a,c+b))continue;const l=casas(ix(r+a,c+b),s.cells.length,v);if(cabe(fl,A.sel,l)){s.cells=l;som('peca_madeira','click');manda();return}}
      som('ui_erro','error')}
    /* ---------- entrada do jogador ---------- */
    function act(a){if(S.turn!==mySide||S.over)return;S.mira=-1;
      if(host){if(valid(mySide,a)){exec(mySide,a);S.pick=[]}}
      else if(valid(mySide,a)){C.send('tmove',{k:'act',ab:a.ab,cells:a.cells,dir:a.dir});S.pick=[];S.wait=true}}
    function hintMsg(t,ms=2200){S.hint=t;S.hintT=performance.now()+ms}
    function enemyCell(x,y){const c=Math.floor((x-EX)/ECS),r=Math.floor((y-EY)/ECS);return inb(r,c)&&x>=EX&&y>=EY?ix(r,c):-1}
    function usa(b){if(b.off){hintMsg(b.why);som('ui_erro','error');return}
      if(b.ab==='rad')return radar();
      if(b.ab==='ine'&&S.ab==='ine')S.dir^=1;S.ab=S.ab===b.ab&&b.ab!=='ine'?'basic':b.ab;S.pick=[];S.mira=-1;som('ui_toque','click')}
    function click(x,y,e){if(S.over)return;
      for(const b of S.btn)if(GX.dentro(b,x,y)){if(b.t==='ab')usa(b);else if(b.t==='arr')S.arr={sel:-1};else if(b.t==='sorte'){S.fl[mySide]=place();S.arr.sel=-1;som('carta_embaralha','click');manda()}else if(b.t==='gira'){if(S.arr.sel<0)hintMsg('Toque num navio antes de girar.');else gira()}else if(b.t==='ok'){S.arr=null;som('ui_confirma','confirm')}return}
      const q=enemyCell(x,y);if(q<0){S.mira=-1;return}
      if(S.turn!==mySide){hintMsg('Aguarde a vez.');return}
      if(fila.ativa())fila.pula();
      const M=S.m[foe],toque=e?.pointerType==='touch';
      if(S.ab==='pof'){if(M[q]!==0){som('ui_erro','error');return}if(S.pick.includes(q)){S.pick=S.pick.filter(v=>v!==q);return}S.pick.push(q);if(S.pick.length===2)act({ab:'pof',cells:S.pick.slice(),dir:0});return}
      if((S.ab==='basic'||S.ab==='nat')&&M[q]!==0){hintMsg('Essa casa já foi revelada.');som('ui_erro','error');return}
      /* no toque não há prévia ao passar o dedo: o primeiro toque pinta a área, o segundo dispara */
      if(toque&&S.ab!=='basic'&&S.ab!=='nat'&&S.mira!==q){S.mira=q;hintMsg('Toque de novo na mesma casa para disparar.',4000);return}
      act({ab:S.ab,cells:[q],dir:S.dir});if(S.ab!=='basic'&&S.ab!=='nat'&&S.ab!=='pof')S.ab='basic'}
    function radar(){if(S.over||S.turn!==mySide)return hintMsg('Aguarde a vez.');if(S.again)return hintMsg('Depois do Tiro Rápido só vale tiro comum.');
      if(S.cd[mySide][5]>0)return hintMsg('Radar em recarga: '+pl(S.cd[mySide][5],'turno','turnos')+'.');act({ab:'rad',cells:[0],dir:0})}
    function btnRects(){const l=lay(),b=[];
      if(S.arr){const[x,y]=l.arr,r=L.id==='retrato',w=r?452:366;['sorte','gira','ok'].forEach((t,i)=>b.push({t,x:x+i*(w/3+1),y:r?y-150:262,w:w/3-6,h:56}));return b}
      const[bx,by,bw,bh,cols,g]=l.bt,todas=[{ab:'basic',c:'#cfe6f5'},...SH.map(s=>({ab:s.k,s,c:s.c})),...CM.map(m=>({ab:m.k,m,c:m.c}))];
      todas.forEach((q,i)=>{let off=false,why='',cd=0,al=true;
        if(q.s){al=alive(mySide,q.ab);cd=S.cd[mySide][i-1]|0;if(!al){off=true;why='Navio afundado: a habilidade se perdeu.'}else if(cd>0){off=true;why=`Em recarga: ${pl(cd,'turno','turnos')}.`}else if(S.again){off=true;why='Depois do Tiro Rápido só vale tiro comum.'}}
        if(q.m){cd=S.cd[mySide][5+i-6]|0;off=cd>0||S.again;why=cd>0?`Em recarga: ${pl(cd,'turno','turnos')}.`:'Depois do Tiro Rápido só vale tiro comum.'}
        b.push({t:'ab',ab:q.ab,x:bx+(i%cols)*(bw+g),y:by+(i/cols|0)*(bh+g),w:bw,h:bh,off,why,cd,al,c:q.c,i})});
      if(podeArr()){const[OX,OY]=l.own;b.push({t:'arr',x:OX,y:OY,w:OCS*8,h:OCS*8})}
      return b}
    /* ---------- pinturas prontas ---------- */
    const navioImg=k=>GX.bake('bt:n:'+k,SH.find(s=>s.k===k).sz*40,40,(g,w,h)=>{const s=SH.find(q=>q.k===k),c=GX.mix(s.c,'#8fa3b5',.35);
      g.fillStyle=GX.shade(c,-.6);g.beginPath();g.moveTo(4,20);g.quadraticCurveTo(6,7,20,7);g.lineTo(w-24,7);g.quadraticCurveTo(w-8,9,w-2,20);g.quadraticCurveTo(w-8,33,w-24,34);g.lineTo(20,34);g.quadraticCurveTo(6,34,4,20);g.fill();
      g.fillStyle=c;g.beginPath();g.moveTo(8,19);g.quadraticCurveTo(10,10,21,10);g.lineTo(w-25,10);g.quadraticCurveTo(w-12,11,w-6,19);g.quadraticCurveTo(w-12,29,w-25,30);g.lineTo(21,30);g.quadraticCurveTo(10,30,8,19);g.fill();
      g.strokeStyle=GX.shade(c,.4);g.lineWidth=1.5;g.beginPath();g.moveTo(14,13);g.lineTo(w-26,13);g.stroke();
      if(k==='pof'){g.fillStyle=GX.shade(c,-.35);g.beginPath();g.ellipse(w/2,20,20,7,0,0,TAU);g.fill();g.fillStyle=GX.shade(c,.3);g.beginPath();g.arc(w/2,20,5,0,TAU);g.fill()}
      else for(let i=0;i<s.sz-1;i++){const X=26+i*(w-52)/Math.max(1,s.sz-1.2);g.fillStyle=GX.shade(c,-.42);g.beginPath();g.arc(X,20,7,0,TAU);g.fill();g.fillRect(X,18,15,4);g.fillStyle=GX.shade(c,.2);g.beginPath();g.arc(X-1,19,3.4,0,TAU);g.fill()}
      g.fillStyle='#f4ead6';g.globalAlpha=.85;g.beginPath();g.arc(w-30,20,3,0,TAU);g.fill()},{s:2});
    const poeNavio=(x,s,X0,Y0,cs,a=1)=>{const[r,c]=rc(s.cells[0]),n=s.cells.length,v=emPe(s),X=X0+(c+(v?.5:n/2))*cs,Y=Y0+(r+(v?n/2:.5))*cs;GX.draw(x,navioImg(s.k),X,Y,{w:n*cs,h:cs,rot:v?Math.PI/2:0,alpha:a})};
    const marImg=(cs,nome2)=>GX.bake('bt:mar:'+cs+(nome2?1:0),cs*8,cs*8,(g,w,h,r)=>{g.fillStyle='#134a68';g.fillRect(0,0,w,h);for(let i=0;i<64;i++)if(((i>>3)+i)%2){g.fillStyle='#165575';g.fillRect((i&7)*cs,(i>>3)*cs,cs,cs)}
      g.strokeStyle='rgba(180,225,245,.16)';g.lineWidth=1.2;for(let i=0;i<(cs>30?70:30);i++){const X=r()*w,Y=r()*h,l=5+r()*9;g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+l/2,Y-3,X+l,Y);g.quadraticCurveTo(X+l*1.5,Y+3,X+l*2,Y);g.stroke()}
      g.strokeStyle='rgba(180,225,245,.22)';g.lineWidth=1;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*cs,0);g.lineTo(i*cs,h);g.moveTo(0,i*cs);g.lineTo(w,i*cs);g.stroke()}},{s:2});
    const marca=(x,v,X,Y,cs)=>{const m=cs/2;if(v===1){x.strokeStyle='rgba(214,240,255,.75)';x.lineWidth=cs>30?2.4:1.8;x.beginPath();x.arc(X+m,Y+m,cs*.15,0,TAU);x.stroke()}
      else{x.fillStyle=v===3?'rgba(28,10,12,.72)':'rgba(120,34,20,.8)';x.fillRect(X+2,Y+2,cs-4,cs-4);x.strokeStyle=v===3?'#ff8a72':'#ffc25a';x.lineWidth=cs>30?4:2.6;x.lineCap='round';const d=cs*.26;x.beginPath();x.moveTo(X+d,Y+d);x.lineTo(X+cs-d,Y+cs-d);x.moveTo(X+cs-d,Y+d);x.lineTo(X+d,Y+cs-d);x.stroke()}};
    return{
      g60intro:{title:'Frota Tática',sub:'Cada navio canaliza um Elemento',acc:'#4aa3c8'},
      state:()=>S,reward:()=>S.rw,
      fim(res,mine){if(!mine)return;S.rw={ob:Math.round((mine.w?(pvp?25:16+diffN*4):4)*(pvp?1.3:gdMul38(C.diff))),why:'Frota Tática'};
        if(mine.w){if(!pvp&&(C.diff==='dificil'||C.diff==='pesadelo')){tally(q=>{q.mestre=1});C.achieve?.('bt_mestre')}if(!S.sk[mySide].length){tally(q=>{q.perf=1});C.achieve?.('bt_perfeito')}}
        const p=document.querySelector('#mgOver .mg-rank');if(p&&S.tiros)p.insertAdjacentHTML('afterend',`<p>${pl(S.tiros,'ataque seu','ataques seus')}, ${S.certos} com acerto.</p>`)},
      esc(){if(S.arr){S.arr=null;return true}if(S.pick.length||S.mira>=0||S.ab!=='basic'){S.pick=[];S.mira=-1;S.ab='basic';return true}return false},
      key(code,down){if(!down)return;const n={Digit1:'basic',Digit2:'nat',Digit3:'ver',Digit4:'sol',Digit5:'ine',Digit6:'pof',Digit7:'rad',Digit8:'sal'}[code];
        if(S.arr){if(code==='KeyR')gira();else if(code==='Enter')S.arr=null;return}
        if(n){const b=S.btn.find(q=>q.ab===n);if(b&&!(n==='ine'&&S.ab==='ine'))usa(b);return}
        if(code==='KeyR'){S.dir^=1;return}
        const d={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[code];
        if(d){if(S.hover<0){S.hover=27;return}const[r,c]=rc(S.hover);if(inb(r+d[0],c+d[1]))S.hover=ix(r+d[0],c+d[1]);return}
        if((code==='Enter'||code==='Space')&&S.hover>=0){const[r,c]=rc(S.hover);click(EX+c*ECS+5,EY+r*ECS+5)}},
      ptr(t,x,y,e){if(S.arr&&!S.btn.some(b=>GX.dentro(b,x,y))){arruma(t,x,y);return}if(t==='down')click(x,y,e);else if(t==='move'&&e?.pointerType!=='touch')S.hover=enemyCell(x,y)},
      step(){
        S.btn=btnRects();fila.tick();
        if(!fila.ativa()&&!S.over)V=[S.m[0],S.m[1]];
        if(host&&net&&performance.now()>(S.bt||0)){S.bt=performance.now()+2000;bcast()}
        if(host&&!pvp&&S.turn===1&&!S.over&&performance.now()>S.aiAt&&!fila.ativa())aiAct();
        C.hud(GX.chips([{icon:'escudo',label:'Seus navios',value:shipsLeft(mySide),tone:shipsLeft(mySide)<2?'bad':''},{icon:'caveira',label:'Do rival',value:shipsLeft(foe)}]))},
      msg(p){
        if(host&&p.t==='tmove'&&pvp){const side=ids.indexOf(p.from);if(side!==1)return;
          if(p.k==='act'){const a={ab:String(p.ab),cells:p.cells,dir:p.dir};if(valid(1,a))exec(1,a);else bcast()}
          else if(p.k==='fl'&&podeArr()){const fl=(Array.isArray(p.fl)?p.fl:[]).slice(0,5).map(s=>({k:String(s&&s.k),cells:(Array.isArray(s&&s.c)?s.c:[]).slice(0,4).map(Number)}));if(certo(fl))S.fl[1]=fl;bcast()}}
        if(!host&&p.t==='tstate'&&p.k==='st'&&p.from===C.room.host){
          const m0=String(p.m&&p.m[0]||'').split('').map(Number),m1=String(p.m&&p.m[1]||'').split('').map(Number);if(m0.length!==64||m1.length!==64)return;
          S.m=[m0,m1];S.sc=[p.sc&&p.sc[0]||{},p.sc&&p.sc[1]||{}];S.cd=[(p.cd&&p.cd[0]||[]).map(Number),(p.cd&&p.cd[1]||[]).map(Number)];
          if(!(S.arr&&S.arr.de!=null))S.fl[1]=(Array.isArray(p.fl)?p.fl:[]).map(s=>({k:String(s.k),cells:(s.c||[]).map(Number)}));
          if(Array.isArray(p.rv))S.fl[0]=p.rv.slice(0,5).filter(s=>SH.some(q=>q.k===s.k)).map(s=>({k:s.k,cells:(s.c||[]).map(Number)}));
          S.sk=[0,1].map(i=>(p.sk&&Array.isArray(p.sk[i])?p.sk[i]:[]).map(String).slice(0,5));
          S.rad=[0,1].map(i=>(p.rad&&Array.isArray(p.rad[i])?p.rad[i]:[]).map(Number).filter(q=>q>=0&&q<64).slice(0,32));
          S.turn=p.turn===1?1:0;S.again=!!p.again;S.nl=Array.isArray(p.nl)?p.nl.map(Number):null;S.wait=false;S.over=!!p.over;
          const l=p.last&&Array.isArray(p.last.cells)?{side:p.last.side===1?1:0,ab:String(p.last.ab),cells:p.last.cells.map(Number).filter(q=>q>=0&&q<64),dir:p.last.dir|0,hits:p.last.hits|0,af:(Array.isArray(p.last.af)?p.last.af:[]).slice(0,5).map(z=>({k:String(z.k),c:(z.c||[]).map(Number)}))}:null;
          const novo=(p.n|0)>S.n;S.n=p.n|0;S.last=l;if(novo)S.arr=null;
          if(novo&&l){conta(l);leitura(l);cena(l)}
          if(S.turn===mySide&&!S.over&&!S.again&&novo)S.ab='basic'}},
      left(u){if(!host||S.over||!pvp)return;const i=ids.indexOf(u);if(i>=0)finish(1-i,'O adversário saiu da mesa.')},
      draw(x){
        const W=L.W,H=L.H,l=lay(),ret=L.id==='retrato',now=performance.now(),mine=S.turn===mySide&&!S.over,A=S.arr;
        x.drawImage(GX.bake(`bt:bg:${W}x${H}:${MS?MS.chave():0}`,W,H,g=>{g.fillStyle='#0b1a26';g.fillRect(0,0,W,H);const q=g.createRadialGradient(240,200,40,240,200,520);q.addColorStop(0,'#16364a');q.addColorStop(1,'rgba(11,26,38,0)');g.fillStyle=q;g.fillRect(0,0,W,H);MS?.cobre(g,'frota',0,0,W,H)}),0,0,W,H);
        const vez=A?'Arrume a sua frota':S.over?'Fim da batalha':mine?(S.again?'Tiro Rápido: atire de novo':'Sua vez'):pvp?'Vez de '+info(ids[S.turn]).n:'O Almirante mira';
        GX.hud.text(x,vez,EX,18,{size:18,col:mine||A?'#ffd36b':'#d6e6f0',stroke:0,max:ECS*8});
        x.drawImage(marImg(ECS,1),EX,EY,ECS*8,ECS*8);
        for(let i=0;i<8;i++){GX.hud.text(x,'ABCDEFGH'[i],EX+i*ECS+ECS/2,EY-9,{size:12,al:'center',col:'#a9c3d2',w:500,stroke:0});GX.hud.text(x,String(i+1),EX-14,EY+i*ECS+ECS/2,{size:12,al:'center',col:'#a9c3d2',w:500,stroke:0})}
        if(A){S.fl[mySide].forEach((s,i)=>{poeNavio(x,s,EX,EY,ECS);if(A.sel===i){const[r,c]=rc(s.cells[0]),v=emPe(s),n=s.cells.length;x.strokeStyle='#ffd36b';x.lineWidth=3;rr21(x,EX+c*ECS+2,EY+r*ECS+2,(v?1:n)*ECS-4,(v?n:1)*ECS-4,10);x.stroke()}});
          S.btn.forEach(b=>GX.botao(x,{X:b.x,Y:b.y,w:b.w,h:b.h,txt:{sorte:'Sortear',gira:'Girar',ok:'Pronto'}[b.t],sub:touch12()?'':{gira:'R',ok:'Enter',sorte:''}[b.t],cheio:b.t==='ok'}));
          const[tx,ty]=ret?[14,528]:[440,60];GX.linhas(x,'Arraste um navio ou toque nele e depois no lugar novo. Tocar duas vezes gira. Os navios nunca se encostam, nem na diagonal.',tx,ty,ret?452:366,{size:15,min:12,col:'#d6e6f0',max:6});return}
        const M=V[foe];
        /* fim: a frota que você caçava */
        if(S.over)S.fl[foe].forEach(s=>{if(!S.sk[foe].includes(s.k))poeNavio(x,s,EX,EY,ECS,.85)});
        for(let q=0;q<64;q++)if(M[q]){const[r,c]=rc(q);marca(x,M[q],EX+c*ECS,EY+r*ECS,ECS)}
        Object.keys(S.sc[foe]).forEach(k=>{const[r,c]=rc(+k),x0=Math.max(0,c-1),y0=Math.max(0,r-1),x1=Math.min(8,c+2),y1=Math.min(8,r+2);x.strokeStyle='#7fe3ff';x.lineWidth=2;x.setLineDash([6,5]);x.strokeRect(EX+x0*ECS+2,EY+y0*ECS+2,(x1-x0)*ECS-4,(y1-y0)*ECS-4);x.setLineDash([]);GX.hud.text(x,String(S.sc[foe][k]),EX+x0*ECS+11,EY+y0*ECS+14,{size:16,al:'center',col:'#c9f1ff',w:800})});
        S.rad[foe].forEach(q=>{if(M[q]!==0)return;const[X,Y]=pos(q,1),p=calm()?0:(now/900)%1;x.strokeStyle='#7dffa8';x.lineWidth=2.5;x.beginPath();x.arc(X,Y,8,0,TAU);x.stroke();if(p){x.globalAlpha=1-p;x.beginPath();x.arc(X,Y,8+p*13,0,TAU);x.stroke();x.globalAlpha=1}});
        if(S.sweep&&now-S.sweep<1100&&!calm()){const a=(now-S.sweep)/1100*TAU,cx=EX+ECS*4,cy=EY+ECS*4;x.save();x.beginPath();x.rect(EX,EY,ECS*8,ECS*8);x.clip();for(let i=0;i<10;i++){x.strokeStyle='rgba(125,255,168,'+(.6-i*.055)+')';x.lineWidth=4;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a-i*.07)*260,cy+Math.sin(a-i*.07)*260);x.stroke()}x.restore()}
        /* prévia da área: segue o cursor; no toque, a casa do primeiro toque */
        const pv=S.mira>=0?S.mira:S.hover;if(mine&&pv>=0){const cells=S.ab==='pof'?S.pick.concat(S.pick.length<2?[pv]:[]):area(S.ab,pv,S.dir);cells.forEach(q=>{const[r,c]=rc(q);x.fillStyle='rgba(255,211,107,.34)';x.fillRect(EX+c*ECS+1,EY+r*ECS+1,ECS-2,ECS-2)});const[r,c]=rc(pv);x.strokeStyle='#ffd36b';x.lineWidth=2.5;x.strokeRect(EX+c*ECS+2,EY+r*ECS+2,ECS-4,ECS-4)}
        S.pick.forEach(q=>{const[r,c]=rc(q);x.strokeStyle='#fff';x.lineWidth=3;x.strokeRect(EX+c*ECS+3,EY+r*ECS+3,ECS-6,ECS-6)});
        /* navios do rival que restam */
        let tx=EX-4;const ty=EY+ECS*8+22;SH.forEach(s=>{const w=s.sz*22,fora=S.sk[foe].includes(s.k);GX.draw(x,navioImg(s.k),tx+w/2,ty,{w,h:22,alpha:fora?.28:1});if(fora){x.strokeStyle='#ff8a72';x.lineWidth=3;x.beginPath();x.moveTo(tx+2,ty+8);x.lineTo(tx+w-2,ty-8);x.stroke()}tx+=w+9});
        /* sua frota */
        const[OX,OY]=l.own,MM=V[mySide];x.drawImage(marImg(OCS,0),OX,OY,OCS*8,OCS*8);S.fl[mySide].forEach(s=>poeNavio(x,s,OX,OY,OCS));for(let q=0;q<64;q++)if(MM[q]){const[r,c]=rc(q);marca(x,MM[q],OX+c*OCS,OY+r*OCS,OCS)}
        if(!mine&&!S.over){x.strokeStyle='#ffd36b';x.lineWidth=2;x.strokeRect(OX-2,OY-2,OCS*8+4,OCS*8+4)}
        if(!ret)GX.hud.text(x,'Sua frota',OX,OY+OCS*8+13,{size:13,col:'#a9c3d2',w:500,stroke:0});
        S.boom=S.boom.filter(b=>now-b.t<520);S.boom.forEach(b=>{const k=(now-b.t)/520;if(k<0)return;x.strokeStyle=b.hit?'rgba(255,170,90,'+(1-k)+')':'rgba(214,240,255,'+(1-k)+')';x.lineWidth=3.5*(1-k)+1;x.beginPath();x.arc(b.X,b.Y,b.r*(.15+k*.6),0,TAU);x.stroke();if(!b.hit){x.fillStyle='rgba(214,240,255,'+.7*(1-k)+')';const h=b.r*.8*Math.sin(Math.PI*k);x.fillRect(b.X-b.r*.07,b.Y-h,b.r*.14,h)}});
        /* habilidades */
        S.btn.forEach(b=>{if(b.t!=='ab'||!b.w)return;const sel=S.ab===b.ab,n={basic:'Tiro',nat:'Rápido',ver:'Sonar',sol:'Cruz',ine:sel&&S.dir?'Coluna':'Linha',pof:'Duplo',rad:'Radar',sal:'Salva'}[b.ab],ic={basic:'alvo',nat:'folha',ver:'olho',sol:'sol',ine:'lua',pof:'mais',rad:'ondas',sal:'chama'}[b.ab];
          GX.botao(x,{X:b.x,Y:b.y,w:b.w,h:b.h,ico:ic,txt:n,sub:!b.al?'afundado':b.cd>0?`em ${b.cd}`:touch12()?'':String(b.i+1),col:b.c,sel,off:b.off||!mine,size:ret?15:14})});
        const at=SH.find(s=>s.k===S.ab)||CM.find(s=>s.k===S.ab);
        GX.linhas(x,at?`${at.ab||at.n}: ${at.d}.${S.ab==='ine'?(touch12()?' Toque de novo no botão para virar.':' R vira.'):''}`:'Tiro comum: revela uma casa.',l.desc[0],l.desc[1],l.desc[2],{size:14,min:12,col:'#ffe3a0',max:2});
        const dica=now<S.hintT?S.hint:S.wait?'Enviando o tiro…':S.last?lastTxt():'Afunde os cinco navios do rival antes que ele afunde os seus.';
        GX.linhas(x,dica,l.msg[0],l.msg[1],l.msg[2],{size:15,min:12,col:'#d6e6f0',max:6});
        if(podeArr())GX.linhas(x,'Toque na sua frota para mudar os navios de lugar.',l.msg[0],l.msg[1]+(ret?96:120),l.msg[2],{size:14,min:12,col:'#ffd36b',max:4});
        fila.draw(x);
        function lastTxt(){const q=S.last,quem=q.side===mySide?'Você':pvp?info(ids[q.side]).n:'O Almirante',s=SH.find(z=>z.k===q.ab)||CM.find(z=>z.k===q.ab),n=s?(s.ab||s.n):'Tiro comum';return q.ab==='rad'||q.ab==='ver'?`${quem} usou ${n}.`:`${quem} usou ${n}: ${q.hits?pl(q.hits,'acerto','acertos'):'só água'}.`}
      }};
  }
  defineArcadeGame('battletabs',{name:'Frota Tática',short:'Frota',ico:'⚓',status:'ready',make:frota,modes:['ai','pvp'],max:2,rec:false,unit:'vitória',W:480,H:640,pad:'',
    desc:'Batalha naval 8×8 em que cada navio canaliza um Elemento: sonar da Verdade, raio em cruz do Sol, linha do Vazio, ataque furtivo duplo de Pofenia e tiro rápido da Natureza.',
    rule:'O Almirante também tem a Varredura de Radar (marca um navio, sem gastar o turno) e a Salva Pesada (2×2), ambas com recarga. Cada jogador esconde 5 navios. Na sua vez, use um tiro comum ou a habilidade de um navio vivo (todas têm recarga). Navio afundado perde a habilidade. Navios nunca se encostam, nem na diagonal: em volta de um navio afundado só há água. Vence quem afundar a frota inimiga primeiro.',
    keys:'Clique na habilidade (ou 1 a 8) e na casa inimiga, ou setas e Enter · R vira a linha · Esc cancela',touch:'Toque na habilidade e na casa; nas de área, toque de novo para disparar',
    setup:{def:()=>({}),intro:o=>o._m==='pvp'?'As frotas começam sorteadas e cada lado vê só a própria. Antes do primeiro tiro dá para mudar os navios de lugar.':'O Almirante Perseus comanda a outra frota. Escolha a dificuldade.',fields:()=>[],sum:()=>'A dificuldade muda a pontaria e o uso de habilidades do Almirante.'}});
  console.info('[Tulpa] Frota Tática carregada');
})();
