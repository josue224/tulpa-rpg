/* ===================================================================
   TULPA · VILA DO PERSEUS — guarda-roupa nas quatro direções
   (sob demanda, pelo js/60d, depois do js/60zp)
   - Veste as três poses (frente, costas, lado; a direita é o lado
     espelhado no js/60zp) com a MESMA pintura do quarto (SKX20, HTX20,
     ACX20 do js/33 e do js/60zk). Só muda o mapa "espaço do rosto →
     pose" e os olhos.
   - Aqui ficam apenas as variações que a frente não resolve: costas e
     perfil de roupas, chapéus e acessórios.
   - Peça nova sem variação: de lado usa a pintura da frente; de costas
     usa a textura (fur) e o chapéu, e não desenha detalhes de rosto.
   Nada aqui trafega pela rede: a presença leva só os ids sk, ht e ac.
   IIFE: publica só T3.vilaWear.
   =================================================================== */
(function(){
  'use strict';
  if(window.__vilaGuarda60zs)return;
  window.__vilaGuarda60zs=true;

  const TAU=Math.PI*2,S=128,RES=2.5;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;

  /* ===================== geometria das poses ===================== */
  /* a arte ocupa o canvas lógico de 128 px, com folga em cima para os chapéus */
  const front=img=>{const aw=104,ah=aw*img.height/img.width,ox=12,oy=S-ah-2;
    return{aw,ah,ox,oy,sz:aw,P:(u,v)=>[ox+aw*(.495+(u-.44)*.92),oy+ah*(.32+(v-.32)*(v<.32?.76:.955))]}};
  const profile=img=>{const ah=104,aw=ah*img.width/img.height,ox=(S-aw)/2,oy=S-ah-2,sz=88;
    /* a cabeça fica mais à esquerda que o corpo: o centro escorrega de um para o outro */
    return{aw,ah,ox,oy,sz,P:(u,v)=>[ox+aw*(.40+clamp((v-.25)/.4,0,1)*.12)+(u-.445)*.92*sz,oy+ah*(.375+(v-.32)*(v<.32?.98:.89))]}};
  const VIEWS={
    frente:{view:'f',geo:front,eyes:EYE20,paws:[[.13,.73,.13,.12],[.87,.73,.13,.12]]},
    costas:{view:'b',geo:front,eyes:[],paws:[[.12,.73,.12,.12],[.88,.73,.12,.12]]},
    lado:{view:'s',geo:profile,eyes:[[.312,.303],[.488,.337]],paws:[[.41,.69,.2,.14]]}
  };

  /* ===================== pincéis no espaço do rosto ===================== */
  const el=(x,a,b,rx,ry,f,s,lw,rot)=>{x.beginPath();x.ellipse(a,b,rx,ry,rot||0,0,TAU);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||1.6;x.stroke()}};
  const body=(x,K,pts,f,s,lw)=>{x.beginPath();pts.forEach(([u,v],i)=>{const p=K.P(u,v);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath();if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||1.4;x.stroke()}};
  const line=(x,K,pts,s,lw)=>{x.beginPath();pts.forEach(([u,v],i)=>{const p=K.P(u,v);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.strokeStyle=s;x.lineWidth=lw||1.6;x.stroke()};
  const dot=(x,K,u,v,r,f,s)=>el(x,...K.P(u,v),K.sz*r,K.sz*r,f,s,1.2);
  const quad=(x,K,a,c,b,s,lw)=>{x.beginPath();x.moveTo(...K.P(...a));x.quadraticCurveTo(...K.P(...c),...K.P(...b));x.strokeStyle=s;x.lineWidth=lw||1.6;x.stroke()};
  const star=(x,K,u,v,r,f)=>{x.fillStyle=f;star20(x,...K.P(u,v),K.sz*r,0)};
  const sigil=(x,K,u,v,r)=>{const[cx,cy]=K.P(u,v),R=K.sz*r;el(x,cx,cy,R,R,null,'#ffd36b',1.4);x.beginPath();x.moveTo(cx,cy-R);x.lineTo(cx+R*.87,cy+R*.5);x.lineTo(cx-R*.87,cy+R*.5);x.closePath();x.strokeStyle='#ffd36b';x.lineWidth=1.2;x.stroke();el(x,cx,cy,R*.22,R*.22,'#c58bff')};
  /* peça que dá a volta no corpo: só aparece dentro do contorno, e o traço volta por cima */
  const on=(x,K,fn)=>{const l=layer20(x);fn(l);const m=mat20(K.art);l.globalCompositeOperation='source-atop';l.drawImage(m.dark,K.ox,K.oy,K.aw,K.ah);l.globalCompositeOperation='destination-in';l.drawImage(K.art,K.ox,K.oy,K.aw,K.ah);
    x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(l.canvas,0,0);x.restore();x.drawImage(ink20(K.art,false),K.ox,K.oy,K.aw,K.ah)};
  const base=id=>(x,K)=>SKX20[id]?.base?.(x,K);
  /* faixa que dá a volta no pescoço, vista de trás ou de lado */
  const band=(x,K,color,edge,v,h)=>body(x,K,[[.08,v-.015],[.44,v+.035],[.82,v-.015],[.82,v+h-.015],[.44,v+h+.035],[.08,v+h-.015]],color,edge);

  /* ===================== pelagens e roupas por direção ===================== */
  const ribs=(x,K,list)=>{K.b.strokeStyle='#f1eee6';K.b.lineWidth=2.4;K.b.lineCap='round';list.forEach(([a,c,b])=>quad(K.b,K,a,c,b,'#f1eee6',2.4))};
  const SKIN={
    esqueleto:{
      b:{fur(K){K.ramp(['#0c0b13','#1a1926','#2b2a3c','#454563','#8f93bd']);K.atop(()=>{ribs(K.b,K,[.6,.7,.8].flatMap(v=>[[[.2,v],[.31,v-.05],[.4,v]],[[.48,v],[.58,v-.05],[.69,v]]]));
        line(K.b,K,[[.44,.5],[.44,.92]],'#f1eee6',2.6);for(let v=.53;v<.92;v+=.075)dot(K.b,K,.44,v,.021,'#f1eee6')})}},
      s:{fur(K){K.ramp(['#0c0b13','#1a1926','#2b2a3c','#454563','#8f93bd']);K.atop(()=>{ribs(K.b,K,[.6,.69,.78].map(v=>[[.42,v+.03],[.6,v-.06],[.82,v]]));quad(K.b,K,[.5,.46],[.86,.62],[.8,.94],'#f1eee6',2.6);
        K.eyes.forEach(([u,v])=>{dot(K.b,K,u,v,.045,'#0b0b10');dot(K.b,K,u,v,.014,'#ff3b3b')})})}}
    },
    ciber:{
      b:{wear(x,K){line(x,K,[[.08,.285],[.44,.31],[.82,.285]],'#14202a',3);x.shadowColor='#ff2a3a';x.shadowBlur=7;dot(x,K,.44,.31,.025,'#ff3346')}},
      s:{wear(x,K){line(x,K,[[.5,.31],[.74,.27]],'#14202a',3);x.shadowColor='#ff2a3a';x.shadowBlur=8;body(x,K,[[.22,.27],[.54,.30],[.54,.36],[.22,.33]],'#ff3346')}}
    },
    noir:{
      b:{wear(x,K){on(x,K,x=>{line(x,K,[[.44,.58],[.44,.97]],'#1c140e',1.4);body(x,K,[[-.1,.735],[1.1,.735],[1.1,.79],[-.1,.79]],'#2f241c','#14100a')});dot(x,K,.44,.762,.016,'#d8b45a');body(x,K,[[.2,.475],[.44,.55],[.68,.475],[.66,.585],[.44,.64],[.22,.585]],'#6a584a','#1c140e')}},
      s:{wear(x,K){body(x,K,[[.2,.5],[.42,.56],[.4,.72],[.22,.6]],'#6a584a','#1c140e');on(x,K,x=>body(x,K,[[-.1,.79],[1.1,.79],[1.1,.845],[-.1,.845]],'#2f241c','#14100a'));[.86,.93].forEach(v=>dot(x,K,.26,v,.015,'#d8b45a'))}}
    },
    neon:{
      b:{wear(x,K){x.shadowColor='#ff2bd6';x.shadowBlur=6;quad(x,K,[.12,.52],[.44,.63],[.76,.52],'#ff2bd6',2.4);body(x,K,[[.34,.64],[.54,.64],[.44,.78]],null,'#00f0ff',2);dot(x,K,.44,.685,.016,'#ff2bd6')}},
      s:{wear(x,K){x.shadowColor='#ff2bd6';x.shadowBlur=6;line(x,K,[[.2,.5],[.44,.62],[.34,.94]],'#ff2bd6',2.2);line(x,K,[[.62,.68],[.8,.74]],'#00f0ff',1.8)}}
    },
    ocultista:{
      b:{wear(x,K){quad(x,K,[.14,.52],[.44,.63],[.74,.52],'#c58bff',2);sigil(x,K,.44,.755,.15);[[.2,.88],[.68,.88]].forEach(([u,v])=>star(x,K,u,v,.024,'#c58bff'))}},
      s:{wear(x,K){quad(x,K,[.18,.52],[.44,.63],[.74,.5],'#c58bff',2);sigil(x,K,.66,.76,.1);dot(x,K,.335,.19,.036,'#fff4d8','#14081c');dot(x,K,.325,.19,.015,'#a02ad0')}}
    },
    arqueologo:{
      /* de costas o colete é inteiro e leva a mochila de campo */
      b:{wear(x,K){body(x,K,[[.32,.52],[.57,.52],[.55,.99],[.35,.99]],'#6f6a3a');body(x,K,[[.28,.60],[.60,.60],[.62,.86],[.26,.86]],'#8a6a3a','#2e1c08');body(x,K,[[.28,.60],[.60,.60],[.58,.69],[.30,.69]],'#a2804a','#2e1c08');dot(x,K,.44,.70,.018,'#ffd36b');
        line(x,K,[[.30,.60],[.22,.51]],'#3a2a10',2.6);line(x,K,[[.58,.60],[.66,.51]],'#3a2a10',2.6)}},
      s:{wear(x,K){body(x,K,[[.66,.55],[.92,.62],[.92,.84],[.66,.84]],'#8a6a3a','#2e1c08');line(x,K,[[.28,.52],[.68,.72]],'#c9a35a',3.4);body(x,K,[[.22,.8],[.38,.8],[.38,.9],[.22,.9]],'#837c46','#26220c')}}
    },
    astronomo:{
      b:{wear(x,K){quad(x,K,[.14,.52],[.44,.64],[.74,.52],'#ffd36b',2.2);star(x,K,.44,.75,.085,'#ffd36b');dot(x,K,.44,.75,.02,'#fff4b0')}},
      s:{wear(x,K){quad(x,K,[.18,.52],[.42,.64],[.76,.49],'#ffd36b',2.2);dot(x,K,.3,.585,.028,'#fff4b0');star(x,K,.68,.77,.055,'#ffd36b')}}
    },
    samurai:{b:{wear:base('samurai')},s:{wear:base('samurai')}},
    pirata:{
      b:{wear(x,K){quad(x,K,[.1,.245],[.44,.28],[.8,.245],'#14101a',2);quad(x,K,[.2,.52],[.44,.6],[.7,.52],'#7a1c24',3)}},
      s:{wear(x,K){const[u,v]=K.eyes[1];line(x,K,[[.2,.2],[u,v],[.74,.28]],'#14101a',2);dot(x,K,u,v,.056,'#14101a','#000');body(x,K,[[.2,.5],[.46,.58],[.66,.5],[.42,.66]],'#7a1c24','#2a060a')}}
    },
    chef:{
      b:{wear(x,K){on(x,K,x=>{line(x,K,[[.24,.52],[.6,.8]],'#fff',3.4);line(x,K,[[.66,.52],[.3,.8]],'#fff',3.4);line(x,K,[[-.1,.81],[1.1,.81]],'#fff',3.4)});
        body(x,K,[[.44,.81],[.31,.76],[.33,.87]],'#fff','#7a7266');body(x,K,[[.44,.81],[.58,.76],[.56,.87]],'#fff','#7a7266');line(x,K,[[.42,.82],[.37,.95]],'#fff',2.4);line(x,K,[[.47,.82],[.52,.95]],'#fff',2.4);dot(x,K,.445,.81,.022,'#e8e4dc','#7a7266')}},
      s:{wear(x,K){on(x,K,x=>{body(x,K,[[-.1,.55],[.4,.57],[.46,1.05],[-.1,1.05]],'#fff','#7a7266');line(x,K,[[.4,.57],[.58,.5]],'#7a7266',1.8);line(x,K,[[.45,.82],[1.1,.8]],'#fff',2.6)});[.64,.74].forEach(v=>dot(x,K,.28,v,.017,'#2a2430'))}}
    },
    boo:{
      b:{wear(x,K){ruffle(x,K);bow(x,K,.23,.12)}},
      s:{wear(x,K){ruffle(x,K);el(x,...K.P(.375,.40),K.sz*.04,K.sz*.022,'rgba(255,120,170,.55)');bow(x,K,.6,.13)}}
    },
    vampiro:{
      b:{wear(x,K){body(x,K,[[.14,.50],[.44,.58],[.74,.50],[.9,.96],[.66,.92],[.44,.98],[.22,.92],[0,.96]],'#1a0f1e','#000');line(x,K,[[.34,.6],[.24,.9]],'#4a2450',1.6);line(x,K,[[.54,.6],[.64,.9]],'#4a2450',1.6);
        body(x,K,[[.1,.40],[.3,.54],[.18,.60]],'#7a0f24','#200308');body(x,K,[[.78,.40],[.58,.54],[.70,.60]],'#7a0f24','#200308');quad(x,K,[.2,.53],[.44,.62],[.68,.53],'#7a0f24',3)}},
      s:{wear(x,K){body(x,K,[[.5,.50],[.74,.48],[1,.94],[.72,.90],[.56,.98],[.48,.66]],'#1a0f1e','#000');line(x,K,[[.62,.58],[.8,.88]],'#4a2450',1.6);body(x,K,[[.5,.38],[.64,.54],[.42,.58]],'#7a0f24','#200308');
        body(x,K,[[.32,.375],[.345,.375],[.333,.415]],'#fff','#3a2a30',.8)}}
    },
    aurora:{b:{wear:base('aurora')},s:{wear:base('aurora')}},
    ninja:{
      b:{wear(x,K){body(x,K,[[.16,.76],[.74,.76],[.74,.84],[.16,.84]],'#0b0a10','#ffd36b');quad(x,K,[.2,.53],[.44,.62],[.7,.53],'#4a4260',2.4);body(x,K,[[.4,.83],[.48,.83],[.52,.98],[.43,.99]],'#0b0a10','#ffd36b')}},
      s:{wear(x,K){body(x,K,[[.2,.77],[.74,.74],[.76,.82],[.22,.85]],'#0b0a10','#ffd36b');body(x,K,[[.18,.44],[.5,.46],[.44,.57],[.24,.55]],'#17141f','#08060c');quad(x,K,[.2,.55],[.44,.66],[.7,.5],'#4a4260',2.4)}}
    }
  };
  function ruffle(x,K){x.fillStyle='rgba(255,255,255,.92)';x.strokeStyle='#8a74b8';x.lineWidth=1.4;x.beginPath();x.moveTo(...K.P(.08,.76));for(let i=0;i<7;i++)x.quadraticCurveTo(...K.P(.13+i*.11,i%2?.74:.86),...K.P(.185+i*.11,.78));x.lineTo(...K.P(.9,.94));x.quadraticCurveTo(...K.P(.45,1.01),...K.P(.06,.94));x.closePath();x.fill();x.stroke()}
  function bow(x,K,u,v){body(x,K,[[u,v],[u-.1,v-.05],[u-.09,v+.06]],'#ff8fc4','#6a1a48');body(x,K,[[u,v],[u+.11,v-.06],[u+.10,v+.06]],'#ff8fc4','#6a1a48');dot(x,K,u+.005,v+.002,.025,'#ffb8da')}

  /* fones vistos de lado: uma concha só, com o arco subindo */
  const earcup=(x,K,band,cup,edge,gem)=>{quad(x,K,[.4,.06],[.66,.06],[.6,.28],band,K.sz*.045);const[a,b]=K.P(.6,.30);el(x,a,b,K.sz*.075,K.sz*.095,cup,edge,1.8);el(x,a,b,K.sz*.03,K.sz*.04,gem)};
  /* chapéu que a própria pelagem traz, quando o perfil pede outro desenho */
  const TOP={neon:{s:(x,K)=>earcup(x,K,'#14101c','#171226','#00f0ff','#ff2bd6')}};

  /* ===================== chapéus por direção ===================== */
  const HAT={
    headphones:{s:(x,K)=>earcup(x,K,'#201a30','#c0392b','#200a08','#ffd36b')},
    capuz:{
      b(x,K){x.fillStyle='#3b1d5e';x.strokeStyle='#170828';x.lineWidth=2;x.beginPath();x.moveTo(...K.P(.05,.5));x.quadraticCurveTo(...K.P(.02,.02),...K.P(.44,-.09));x.quadraticCurveTo(...K.P(.86,.02),...K.P(.83,.5));x.quadraticCurveTo(...K.P(.64,.6),...K.P(.44,.66));x.quadraticCurveTo(...K.P(.24,.6),...K.P(.05,.5));x.closePath();x.fill();x.stroke();
        quad(x,K,[.44,-.07],[.47,.28],[.44,.64],'#5a2e8a',1.6);star(x,K,.44,.36,.05,'#ffd36b')},
      s(x,K){x.fillStyle='#3b1d5e';x.strokeStyle='#170828';x.lineWidth=2;x.beginPath();x.moveTo(...K.P(.17,.17));x.quadraticCurveTo(...K.P(.36,-.12),...K.P(.62,.02));x.quadraticCurveTo(...K.P(.9,.18),...K.P(.8,.52));x.quadraticCurveTo(...K.P(.6,.62),...K.P(.4,.52));x.quadraticCurveTo(...K.P(.62,.38),...K.P(.55,.22));x.quadraticCurveTo(...K.P(.42,.08),...K.P(.17,.17));x.closePath();x.fill();x.stroke();star(x,K,.64,.16,.036,'#ffd36b')}
    }
  };

  /* ===================== acessórios por direção ===================== */
  const ACC={
    oculos:{
      b(x,K){line(x,K,[[.09,.285],[.19,.31]],'#111',3);line(x,K,[[.79,.285],[.69,.31]],'#111',3)},
      s(x,K){const E=K.eyes;E.forEach(([u,v],i)=>{const[a,b]=K.P(u,v),w=K.sz*(i?.15:.11);x.beginPath();x.roundRect?x.roundRect(a-w/2,b-K.sz*.045,w,K.sz*.09,K.sz*.028):x.rect(a-w/2,b-K.sz*.045,w,K.sz*.09);x.fillStyle='#111';x.fill();x.fillStyle='rgba(255,255,255,.75)';x.fillRect(a-w*.3,b-K.sz*.028,K.sz*.032,K.sz*.013)});
        line(x,K,[[E[0][0],E[0][1]-.02],[E[1][0],E[1][1]-.02]],'#000',2);line(x,K,[[E[1][0]+.07,E[1][1]-.02],[.68,.27]],'#000',2.4)}
    },
    monoculo:{b(x,K){quad(x,K,[.1,.31],[.05,.42],[.16,.5],'#d8a83c',1.6);dot(x,K,.1,.31,.02,'#d8a83c')}},
    gravata:{
      b(x,K){band(x,K,'#d7263d','#4a0b14',.455,.035)},
      s(x,K){quad(x,K,[.24,.47],[.46,.55],[.76,.46],'#d7263d',3.2);const[a,b]=K.P(.245,.485),r=K.sz*.062;x.fillStyle='#d7263d';x.strokeStyle='#4a0b14';x.lineWidth=1.4;x.beginPath();x.moveTo(a,b);x.lineTo(a-r*1.25,b-r*.8);x.lineTo(a-r*1.25,b+r*.8);x.closePath();x.moveTo(a,b);x.lineTo(a+r*1.25,b-r*.8);x.lineTo(a+r*1.25,b+r*.8);x.closePath();x.fill();x.stroke();el(x,a,b,r*.4,r*.4,'#d7263d','#4a0b14',1.4)}
    },
    cachecol:{
      b(x,K){body(x,K,[[.46,.55],[.58,.55],[.62,.84],[.50,.85]],'#c0392b','#40100a');body(x,K,[[.34,.55],[.45,.56],[.40,.76],[.29,.74]],'#a82e24','#40100a');band(x,K,'#c0392b','#40100a',.475,.08);
        [[.28,.50,.28,.58],[.60,.50,.60,.58],[.47,.66,.60,.65],[.49,.76,.61,.75]].forEach(([a,b,c,d])=>line(x,K,[[a,b],[c,d]],'#f4e0b0',2.4))},
      s(x,K){body(x,K,[[.6,.52],[.76,.52],[.92,.76],[.78,.80]],'#c0392b','#40100a');body(x,K,[[.14,.47],[.44,.55],[.8,.47],[.8,.555],[.44,.64],[.14,.555]],'#c0392b','#40100a');
        [[.3,.52,.3,.60],[.56,.55,.56,.62],[.72,.62,.84,.58],[.77,.71,.9,.67]].forEach(([a,b,c,d])=>line(x,K,[[a,b],[c,d]],'#f4e0b0',2.4))}
    },
    medalha:{
      b(x,K){quad(x,K,[.14,.485],[.44,.565],[.74,.485],'#2a4aa0',3.4)},
      s(x,K){line(x,K,[[.22,.48],[.31,.66],[.5,.52],[.76,.47]],'#2a4aa0',3.2);const[a,b]=K.P(.31,.69);el(x,a,b,K.sz*.052,K.sz*.056,'#f2c230','#6a4200',1.6);star(x,K,.31,.69,.032,'#fff6d0')}
    }
  };

  /* ===================== composição ===================== */
  /* quadro pronto de uma pose: {c,w,h,cx,foot} em px do mundo (cx = centro, foot = linha dos pés) */
  function compose(pose,eq,img,height){
    const V=VIEWS[pose],G=V.geo(img),side=V.view;
    const sk=SHOP20.sk.items[eq.sk]?eq.sk:'orig',ht=SHOP20.ht.items[eq.ht]?eq.ht:'',ac=SHOP20.ac.items[eq.ac]?eq.ac:'';
    const make=()=>{const c=document.createElement('canvas');c.width=c.height=S*RES;const x=c.getContext('2d');x.scale(RES,RES);return[c,x]};
    const [baseC,b]=make();b.drawImage(img,G.ox,G.oy,G.aw,G.ah);
    const X=SKX20[sk],alt=SKIN[sk]?.[side];
    const K=kit20(b,{P:G.P,sz:G.sz,ox:G.ox,oy:G.oy,aw:G.aw,ah:G.ah,art:img,hat:!!ht,view:side,eyes:V.eyes,paws:V.paws,rnd:mb32(sk.length*7919+sk.charCodeAt(0)+pose.length)});
    const fur=alt?.fur||X?.fur;if(fur)fur(K);
    const [c,x]=make();
    if(X?.glow){x.save();x.shadowColor=X.glow;x.shadowBlur=10*RES;x.globalAlpha=X.alpha||1;x.drawImage(baseC,0,0,S,S);x.restore()}else x.drawImage(baseC,0,0,S,S);
    const paint=fn=>{if(fn)lay20(x,l=>fn(l,K))};
    if(side==='f')paint(X?.wear);
    else{
      /* de lado, pelagem nova sem variação usa a frente; de costas, fica só a textura */
      const known=!!SKIN[sk];paint(alt?.wear||(side==='s'&&!known?X?.base:null));
      if(!ht)paint(TOP[sk]?.[side]||X?.top);
      if(X?.base||X?.top)paint((x,K)=>{x.beginPath();K.paws.forEach(([u,v,a,h])=>{x.moveTo(K.ox+(u+a)*K.aw,K.oy+v*K.ah);x.ellipse(K.ox+u*K.aw,K.oy+v*K.ah,a*K.aw,h*K.ah,0,0,TAU)});x.clip();x.drawImage(ink20(K.art,false),K.ox,K.oy,K.aw,K.ah)});
    }
    if(ac)paint(side==='f'?ACX20[ac]:ACC[ac]?(ACC[ac][side]||ACX20[ac]):side==='s'?ACX20[ac]:null);
    if(ht)paint(side==='f'?HTX20[ht]:HAT[ht]?.[side]||HTX20[ht]);
    const k=height/G.ah;
    return{c,w:S*k,h:S*k,cx:(G.ox+G.aw/2)*k,foot:(G.oy+G.ah)*k,sk,ht,ac,view:side,fsz:G.sz*k,fp:(u,v)=>{const p=G.P(u,v);return[p[0]*k,p[1]*k]}};
  }
  T3.vilaWear={compose,VIEWS};
})();
