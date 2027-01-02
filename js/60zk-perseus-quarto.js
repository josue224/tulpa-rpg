/* ===================================================================
   TULPA · Onda 7 — 🐱 QUARTO DO PERSEUS
   - Pelagens temáticas, chapéus, acessórios e cenários novos (Loja).
   - Móveis, plantas, tapetes, papéis de parede, janelas e troféus
     (desenhados no canvas; ficam em PET.x30.mv, como os antigos).
   - Quadros na parede com fotos do aparelho, recortadas no recortador
     C.R.I.S. A imagem NUNCA vai para a ficha nem para o campaign_store:
     fica neste aparelho (localStorage) e o js/60zm a compartilha por
     campaign_blobs quando dá.
   =================================================================== */
(function(){
  'use strict';
  if(window.__quarto60zk)return;
  window.__quarto60zk=true;

  /* ---------- pincéis ---------- */
  const TAU=Math.PI*2;
  const rr=(x,a,b,w,h,r,f,s,lw)=>{x.beginPath();x.roundRect?x.roundRect(a,b,w,h,r):x.rect(a,b,w,h);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||2;x.stroke()}};
  const el=(x,a,b,rx,ry,f,s,lw,rot)=>{x.beginPath();x.ellipse(a,b,rx,ry,rot||0,0,TAU);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||2;x.stroke()}};
  const pg=(x,pts,f,s,lw)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=lw||2;x.stroke()}};
  const ln=(x,pts,s,lw)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.strokeStyle=s;x.lineWidth=lw||2;x.stroke()};
  const star=(x,a,b,r,f)=>{x.fillStyle=f;star20(x,a,b,r,0)};
  const vg=(x,y0,y1,c0,c1)=>{const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,c0);g.addColorStop(1,c1);return g};

  /* =================== pelagens temáticas ===================
     Coordenadas no espaço do rosto: olhos em v .32, boca em .35, topo da cabeça em .10.
     Nada cobre a faixa do rosto (v .24 a .45). */
  const body=(x,K,pts,f,s,lw)=>pg(x,pts.map(([u,v])=>K.P(u,v)),f,s,lw);
  const dot=(x,K,u,v,r,f)=>el(x,...K.P(u,v),K.sz*r,K.sz*r,f);
  const line=(x,K,pts,s,lw)=>ln(x,pts.map(([u,v])=>K.P(u,v)),s,lw);
  /* patas por cima da roupa: [centro u, centro v, raio u, raio v] no sprite */
  const PAWS=[[.235,.665,.135,.115],[.635,.66,.135,.12]];
  function paws(x,K,halo){
    const list=K.paws||PAWS;
    x.save();x.beginPath();list.forEach(([u,v,a,b])=>{x.moveTo(K.ox+(u+a)*K.aw,K.oy+v*K.ah);x.ellipse(K.ox+u*K.aw,K.oy+v*K.ah,a*K.aw,b*K.ah,0,0,TAU)});x.clip();
    if(halo){x.globalAlpha=.42;[[-1.2,0],[1.2,0],[0,-1.2],[0,1.2]].forEach(([a,b])=>x.drawImage(ink20(K.art,true),K.ox+a,K.oy+b,K.aw,K.ah));x.globalAlpha=1}
    x.drawImage(ink20(K.art,false),K.ox,K.oy,K.aw,K.ah);x.restore();
  }
  /* tecido que só aparece dentro do contorno do gato, com o volume do corpo (js/33b) */
  const cloth=(K,fn)=>K.cloth(fn);
  /* def.wear = detalhes de frente; def.top = chapéu que a própria pelagem traz (some se houver outro) */
  const skin=(id,item,def)=>{SHOP20.sk.items[id]=item;const front=def.wear,top=def.top;SKX20[id]={...def,base:front,wear:(x,K)=>{front?.(x,K);if(!K.hat&&top)top(x,K);paws(x,K,def.halo)}}};

  skin('noir',{n:'Perseus Detetive Noir',ico:'🕵',p:210,d:'Sobretudo, chapéu de aba e um caso sem solução.'},{halo:true,gear:true,
    fur(K){K.ramp(['#30303d','#585968','#8a8c99','#b2b4bf','#e2e3ea']);cloth(K,b=>body(b,K,[[0,.52],[1,.52],[1,1.05],[0,1.05]],'#4a3d33'))},
    wear(x,K){
      body(x,K,[[.30,.52],[.44,.66],[.38,.50]],'#6a584a','#1c140e',1.4);body(x,K,[[.58,.52],[.44,.66],[.50,.50]],'#6a584a','#1c140e',1.4);
      line(x,K,[[.44,.66],[.44,.92]],'#1c140e',1.4);[.72,.82].forEach(v=>dot(x,K,.49,v,.014,'#d8b45a'));
    },
    top(x,K){const [cx,cy]=K.P(.445,.10),z=K.sz;el(x,cx,cy,z*.31,z*.048,'#26242c','#0c0a10',1.6,-.05);pg(x,[[cx-z*.19,cy-z*.012],[cx-z*.14,cy-z*.15],[cx-z*.03,cy-z*.12],[cx+z*.1,cy-z*.16],[cx+z*.18,cy-z*.02]],'#34323c','#0c0a10',1.6);rr(x,cx-z*.185,cy-z*.055,z*.37,z*.034,2,'#7a1c28')
    }});

  skin('neon',{n:'Perseus Cyberpunk',ico:'🌃',p:230,d:'Fones, jaqueta e néon que acende no escuro.'},{halo:true,gear:true,dark:true,glow:'#ff2bd6',
    fur(K){K.ramp(['#130928','#281552','#40238a','#6a46c4','#c79cff']);cloth(K,b=>{body(b,K,[[0,.56],[1,.56],[1,1.05],[0,1.05]],'#141022');line(b,K,[[0,.80],[.3,.74],[.45,.86],[.7,.78],[1,.84]],'#00f0ff',2)})},
    wear(x,K){
      body(x,K,[[.26,.52],[.40,.70],[.42,.52]],'#241a38','#ff2bd6',1.6);body(x,K,[[.62,.52],[.48,.70],[.46,.52]],'#241a38','#ff2bd6',1.6);
      line(x,K,[[.44,.70],[.44,.94]],'#00f0ff',1.4);
    },
    top(x,K){x.strokeStyle='#14101c';x.lineWidth=K.sz*.04;x.beginPath();x.moveTo(...K.P(.09,.30));x.quadraticCurveTo(...K.P(.44,-.09),...K.P(.80,.28));x.stroke();
        [[.09,.31],[.80,.29]].forEach(([u,v])=>{el(x,...K.P(u,v),K.sz*.055,K.sz*.085,'#171226','#00f0ff',2);dot(x,K,u,v,.022,'#ff2bd6')})
    }});

  skin('ocultista',{n:'Perseus Ocultista',ico:'🔯',p:220,d:'Capa de iniciado, runas e um terceiro olho que não pisca.'},{halo:true,dark:true,
    fur(K){K.ramp(['#180e3c','#2f2068','#4a3794','#725dc2','#c0aef4']);cloth(K,b=>body(b,K,[[0,.50],[.30,.58],[.44,.52],[.60,.58],[1,.50],[1,1.05],[0,1.05]],'#1c0f2e'))},
    wear(x,K){
      const [cx,cy]=K.P(.45,.79),r=K.sz*.12;x.strokeStyle='#ffd36b';x.lineWidth=1.4;el(x,cx,cy,r,r,null,'#ffd36b',1.4);
      pg(x,[[cx,cy-r],[cx+r*.87,cy+r*.5],[cx-r*.87,cy+r*.5]],null,'#ffd36b',1.2);el(x,cx,cy,r*.22,r*.22,'#c58bff');
      line(x,K,[[.20,.53],[.44,.66],[.68,.53]],'#c58bff',1.8);dot(x,K,.44,.665,.022,'#ffd36b');
      const [ex,ey]=K.P(.44,.19);el(x,ex,ey,K.sz*.05,K.sz*.027,'#fff4d8','#14081c',1.2);el(x,ex,ey,K.sz*.016,K.sz*.022,'#a02ad0');
    }});

  skin('arqueologo',{n:'Perseus Arqueólogo',ico:'🧭',p:200,d:'Chapéu de expedição, colete cheio de bolsos e corda no ombro.'},{gear:true,
    fur(K){K.ramp(['#6b3a1a','#a86a34','#dba262','#f2c88c','#fff1d2']);cloth(K,b=>{body(b,K,[[0,.52],[.34,.52],[.40,.98],[0,1.05]],'#6f6a3a');body(b,K,[[.56,.52],[1,.52],[1,1.05],[.50,.98]],'#6f6a3a')})},
    wear(x,K){
      [[.22,.76],[.66,.76]].forEach(([u,v])=>{const [a,b]=K.P(u,v);rr(x,a-K.sz*.07,b,K.sz*.14,K.sz*.1,3,'#837c46','#26220c',1.2);line(x,K,[[u-.07,v+.025],[u+.07,v+.025]],'#26220c',1)});
      line(x,K,[[.20,.52],[.72,.82]],'#c9a35a',3.4);line(x,K,[[.20,.52],[.72,.82]],'#6a4a1a',1);
    },
    top(x,K){const [cx,cy]=K.P(.445,.10),z=K.sz;el(x,cx,cy,z*.29,z*.05,'#cdb27a','#3a2a10',1.6);x.beginPath();x.ellipse(cx,cy-z*.012,z*.18,z*.15,0,Math.PI,0);x.closePath();x.fillStyle='#dcc48e';x.fill();x.stroke();rr(x,cx-z*.18,cy-z*.052,z*.36,z*.032,2,'#6a4a2a')
    }});

  skin('astronomo',{n:'Perseus Astrônomo',ico:'🔭',p:230,d:'Manto da noite e um chapéu que aponta para as estrelas.'},{halo:true,gear:true,
    fur(K){K.ramp(['#2b367f','#4f60bd','#889fee','#b8c8ff','#ecf1ff']);cloth(K,b=>{body(b,K,[[0,.52],[1,.52],[1,1.05],[0,1.05]],'#14215a');for(let i=0;i<22;i++){b.fillStyle=i%4?'#fff':'#ffd36b';const [a,c]=K.P(.08+(i*.37)%.82,.56+(i*.23)%.4);if(i%5)b.fillRect(a,c,1.6,1.6);else star20(b,a,c,3,0)}})},
    wear(x,K){
      line(x,K,[[.20,.53],[.44,.62],[.68,.53]],'#ffd36b',2.2);dot(x,K,.44,.63,.028,'#fff4b0');
    },
    top(x,K){body(x,K,[[.20,.13],[.40,.04],[.62,-.15],[.60,.02],[.70,.13],[.44,.16]],'#1c2e7a','#08102c',1.6);line(x,K,[[.20,.13],[.44,.17],[.70,.13]],'#ffd36b',2.4);
        star(x,...K.P(.42,.075),K.sz*.032,'#ffd36b');star(x,...K.P(.54,-.01),K.sz*.02,'#fff');
        const [a,b]=K.P(.66,-.155);el(x,a,b,K.sz*.028,K.sz*.028,'#fff4b0')
    }});

  skin('samurai',{n:'Perseus Samurai',ico:'🏯',p:260,d:'Elmo com crista dourada e armadura de placas vermelhas.'},{halo:true,gear:true,
    fur(K){K.ramp(['#7a5852','#b0958a','#e4d3c2','#f6eadc','#fffdf6']);cloth(K,b=>body(b,K,[[0,.54],[1,.54],[1,1.05],[0,1.05]],'#3a1418'))},
    wear(x,K){
      [.58,.70,.82].forEach((v,i)=>{body(x,K,[[.17+i*.01,v],[.73-i*.01,v],[.71-i*.01,v+.09],[.19+i*.01,v+.09]],'#a8222c','#2a060a',1.2);line(x,K,[[.20,v+.045],[.70,v+.045]],'#ffd36b',1.4);[.28,.45,.62].forEach(u=>dot(x,K,u,v+.045,.012,'#ffe9a8'))});
      [[.12,.54,-1],[.76,.54,1]].forEach(([u,v,s])=>body(x,K,[[u,v],[u+s*.12,v+.02],[u+s*.10,v+.16],[u,v+.13]],'#8a1a24','#2a060a',1.2));
    },
    top(x,K){x.fillStyle='#8a1a24';x.strokeStyle='#2a060a';x.lineWidth=1.6;x.beginPath();x.moveTo(...K.P(.16,.17));x.quadraticCurveTo(...K.P(.44,-.12),...K.P(.72,.17));x.quadraticCurveTo(...K.P(.44,.09),...K.P(.16,.17));x.fill();x.stroke();
        x.strokeStyle='#ffd36b';x.lineWidth=K.sz*.034;x.beginPath();x.moveTo(...K.P(.25,-.12));x.quadraticCurveTo(...K.P(.33,.07),...K.P(.44,.07));x.quadraticCurveTo(...K.P(.55,.07),...K.P(.63,-.12));x.stroke();dot(x,K,.44,.065,.032,'#fff0b0')
    }});

  skin('pirata',{n:'Perseus Pirata',ico:'🏴‍☠',p:220,d:'Bandana, tapa-olho e camisa listrada. O tesouro é ração.'},{gear:true,hideEye:1,
    fur(K){K.ramp(['#58403a','#8c705f','#c4ab94','#e2cfb9','#fcf3e3']);cloth(K,b=>{body(b,K,[[0,.54],[1,.54],[1,1.05],[0,1.05]],'#f2ead8');for(let i=0;i<5;i++)body(b,K,[[0,.58+i*.095],[1,.58+i*.095],[1,.625+i*.095],[0,.625+i*.095]],'#b3262e')})},
    wear(x,K){
      line(x,K,[[.10,.21],[.73,.36]],'#14101a',2);const [ex,ey]=K.P(.603,.318);el(x,ex,ey,K.sz*.062,K.sz*.052,'#14101a','#000',1.2);
      body(x,K,[[.30,.53],[.44,.62],[.58,.53],[.44,.545]],'#7a1c24','#2a060a',1);
    },
    top(x,K){x.fillStyle='#b3262e';x.strokeStyle='#2a060a';x.lineWidth=1.6;x.beginPath();x.moveTo(...K.P(.13,.21));x.quadraticCurveTo(...K.P(.44,-.06),...K.P(.75,.20));x.quadraticCurveTo(...K.P(.44,.12),...K.P(.13,.21));x.fill();x.stroke();
        body(x,K,[[.74,.19],[.90,.16],[.84,.23],[.89,.30],[.75,.23]],'#b3262e','#2a060a',1.2);[[.30,.11],[.46,.07],[.60,.12]].forEach(([u,v])=>dot(x,K,u,v,.016,'#fff'))
    }});

  skin('chef',{n:'Perseus Chef',ico:'👨‍🍳',p:180,d:'Touca alta, avental e opinião forte sobre ração.'},{gear:true,
    fur(K){K.ramp(['#8a5036','#c68a64','#f4cba4','#ffe5c9','#fff9f0']);cloth(K,b=>body(b,K,[[0,.54],[1,.54],[1,1.05],[0,1.05]],'#e8e4dc'))},
    wear(x,K){
      body(x,K,[[.27,.55],[.62,.55],[.70,.98],[.19,.98]],'#ffffff','#7a7266',1.4);line(x,K,[[.27,.55],[.19,.50]],'#7a7266',1.6);line(x,K,[[.62,.55],[.70,.50]],'#7a7266',1.6);
      [.63,.72].forEach(v=>{dot(x,K,.36,v,.017,'#2a2430');dot(x,K,.53,v,.017,'#2a2430')});
      const [a,b]=K.P(.45,.84);rr(x,a-K.sz*.11,b,K.sz*.22,K.sz*.09,3,'#f1eee6','#7a7266',1.2);line(x,K,[[.52,.84],[.57,.76]],'#8a5a28',2.6);
    },
    top(x,K){const z=K.sz,[cx,cy]=K.P(.445,.10);[[-.12,-.07,.09],[0,-.12,.11],[.12,-.07,.09]].forEach(([u,v,r])=>el(x,cx+u*z,cy+v*z,r*z,r*z*.85,'#fff','#9a9488',1.4));rr(x,cx-z*.17,cy-z*.07,z*.34,z*.085,3,'#fff','#9a9488',1.4)
    }});

  skin('boo',{n:'Perseus Fantasminha',ico:'🫧',p:240,d:'Fofo, translúcido e com um lacinho. Assusta ninguém.'},{glow:'#e7d8ff',alpha:.86,
    fur(K){K.ramp(['#7860b6','#b09ae2','#dccdfb','#f1e9ff','#ffffff']);cloth(K,b=>{const g=b.createLinearGradient(0,K.P(0,.55)[1],0,K.P(0,1)[1]);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(206,180,255,.9)');b.fillStyle=g;b.fillRect(0,0,128,128)})},
    wear(x,K){
      x.fillStyle='rgba(255,255,255,.92)';x.strokeStyle='#8a74b8';x.lineWidth=1.4;x.beginPath();x.moveTo(...K.P(.15,.76));for(let i=0;i<6;i++)x.quadraticCurveTo(...K.P(.20+i*.1,i%2?.74:.86),...K.P(.25+i*.1,.78));x.lineTo(...K.P(.78,.94));x.quadraticCurveTo(...K.P(.45,1.01),...K.P(.14,.94));x.closePath();x.fill();x.stroke();
      [[.255,.405],[.63,.395]].forEach(([u,v])=>el(x,...K.P(u,v),K.sz*.045,K.sz*.024,'rgba(255,120,170,.55)'));
      body(x,K,[[.66,.12],[.56,.07],[.57,.18]],'#ff8fc4','#6a1a48',1.2);body(x,K,[[.66,.12],[.77,.06],[.76,.18]],'#ff8fc4','#6a1a48',1.2);dot(x,K,.665,.122,.025,'#ffb8da');
    }});

  skin('vampiro',{n:'Perseus Vampiro',ico:'🦇',p:200,d:'Capa de gola alta, duas presas e horário noturno.'},{halo:true,
    fur(K){K.ramp(['#544a78','#8c82b0','#c8c2e0','#e4e0f4','#ffffff']);cloth(K,b=>body(b,K,[[0,.52],[.30,.60],[.44,.54],[.60,.60],[1,.52],[1,1.05],[0,1.05]],'#1a0f1e'))},
    wear(x,K){
      body(x,K,[[.10,.40],[.30,.60],[.13,.66]],'#7a0f24','#200308',1.4);body(x,K,[[.80,.40],[.60,.60],[.77,.66]],'#7a0f24','#200308',1.4);
      body(x,K,[[.36,.58],[.52,.58],[.44,.86]],'#f4f0e8','#3a2a30',1);dot(x,K,.44,.585,.026,'#d0233b');
      [[.405,.385],[.475,.383]].forEach(([u,v])=>body(x,K,[[u-.012,v],[u+.012,v],[u,v+.04]],'#fff','#3a2a30',.8));
    }});

  skin('aurora',{n:'Perseus Aurora',ico:'🌈',p:0,excl:'Prêmio do Dia 7',d:'Pelagem exclusiva do login diário: a luz do céu do norte no pelo.'},{glow:'#7fffd4',
    fur(K){K.ramp(['#0a5562','#129a8c','#34d2ae','#92f4ca','#ecfff4']);cloth(K,b=>{const g=b.createLinearGradient(K.ox,K.oy,K.ox+K.sz,K.oy+K.sz);[['0','rgba(120,255,200,.2)'],['.35','rgba(130,200,255,.75)'],['.65','rgba(200,140,255,.8)'],['1','rgba(255,150,210,.55)']].forEach(([o,c])=>g.addColorStop(+o,c));b.fillStyle=g;b.fillRect(0,0,128,128)})},
    wear(x,K){[[.20,.62,.03],[.66,.70,.024],[.40,.86,.02],[.70,.20,.018],[.22,.16,.022]].forEach(([u,v,r])=>star(x,...K.P(u,v),K.sz*r,'#fffbe0'))}});

  skin('ninja',{n:'Perseus Ninja do Dojo',ico:'🥷',p:0,excl:'Faixa Preta do Dojo',d:'Exclusiva do Card-Jitsu: traje da noite, máscara e a Faixa Preta.'},{halo:true,gear:true,dark:true,
    fur(K){K.ramp(['#0d0c17','#1d1a2e','#35314c','#57507a','#a99ed8']);cloth(K,b=>body(b,K,[[0,.52],[1,.52],[1,1.05],[0,1.05]],'#17141f'))},
    wear(x,K){
      body(x,K,[[.28,.53],[.58,.53],[.44,.70]],'#2a2436','#08060c',1.4);line(x,K,[[.30,.54],[.52,.78]],'#4a4260',2);line(x,K,[[.57,.54],[.35,.78]],'#4a4260',2);
      body(x,K,[[.18,.78],[.72,.78],[.72,.85],[.18,.85]],'#0b0a10','#ffd36b',1.2);body(x,K,[[.52,.84],[.60,.84],[.64,.98],[.56,.99]],'#0b0a10','#ffd36b',1);
      body(x,K,[[.15,.44],[.73,.44],[.64,.55],[.24,.55]],'#17141f','#08060c',1.4);
    },
    top(x,K){body(x,K,[[.14,.17],[.74,.17],[.75,.25],[.13,.25]],'#17141f','#08060c',1.4);body(x,K,[[.74,.19],[.92,.14],[.86,.22],[.93,.31],[.75,.24]],'#b3262e','#2a060a',1.2);const[a,b]=K.P(.445,.21);el(x,a,b,K.sz*.055,K.sz*.03,'#c9cdd8','#3a3e4a',1.4)
    }});

  /* =================== chapéus e acessórios novos =================== */
  const hat=(id,item,fn)=>{SHOP20.ht.items[id]=item;HTX20[id]=fn};
  const acc=(id,item,fn)=>{SHOP20.ac.items[id]=item;ACX20[id]=fn};
  hat('cartola',{n:'Cartola de Ilusionista',ico:'🎩',p:90,d:'Dentro dela mora um coelho que ninguém viu.'},(x,K)=>{const z=K.sz,[cx,cy]=K.P(.445,.12),H=z*.25;
    el(x,cx,cy,z*.25,z*.052,grad20(x,0,cy-z*.04,0,cy+z*.06,['#3c3650','#0d0b14']),'#000',1.4);
    x.beginPath();x.moveTo(cx-z*.135,cy-z*.01);x.quadraticCurveTo(cx-z*.125,cy-H*.6,cx-z*.16,cy-H);x.lineTo(cx+z*.16,cy-H);x.quadraticCurveTo(cx+z*.125,cy-H*.6,cx+z*.135,cy-z*.01);x.quadraticCurveTo(cx,cy+z*.025,cx-z*.135,cy-z*.01);x.closePath();x.fillStyle=grad20(x,cx-z*.16,0,cx+z*.16,0,['#15121f','#4a4464','#221e30','#0b0912']);x.fill();x.strokeStyle='#000';x.lineWidth=1.4;x.stroke();
    el(x,cx,cy-H,z*.16,z*.03,'#2c2740','#000',1.2);x.beginPath();x.moveTo(cx-z*.133,cy-z*.075);x.quadraticCurveTo(cx,cy-z*.045,cx+z*.133,cy-z*.075);x.lineTo(cx+z*.135,cy-z*.025);x.quadraticCurveTo(cx,cy+z*.005,cx-z*.135,cy-z*.025);x.closePath();x.fillStyle=grad20(x,cx-z*.14,0,cx+z*.14,0,['#4a1a78','#a25ce0','#4a1a78']);x.fill();star(x,cx+z*.06,cy-z*.04,z*.025,'#ffe9a8');
    ln(x,[[cx-z*.085,cy-H*.86],[cx-z*.075,cy-H*.38]],'rgba(255,255,255,.28)',z*.022)});
  hat('aureola',{n:'Auréola da Fé',ico:'😇',p:110,d:'Brilha mais quando ele se comporta. Quase nunca.'},(x,K)=>{const [cx,cy]=K.P(.445,-.005),z=K.sz;x.shadowColor='#ffd36b';x.shadowBlur=11;el(x,cx,cy,z*.18,z*.048,null,'#c98c14',z*.044);el(x,cx,cy,z*.18,z*.048,null,grad20(x,cx-z*.18,0,cx+z*.18,0,['#ffd95a','#fffbe0','#ffc93c','#fff0a8']),z*.028);x.shadowBlur=0;el(x,cx,cy-z*.008,z*.18,z*.044,null,'rgba(255,255,255,.75)',z*.007)});
  hat('flores',{n:'Coroa de Flores',ico:'🌸',p:75,d:'Colhidas do lado de lá, sem perguntar.'},(x,K)=>{const z=K.sz;line(x,K,[[.18,.18],[.32,.11],[.44,.095],[.58,.11],[.72,.18]],'#1f4f24',4.6);line(x,K,[[.18,.18],[.32,.11],[.44,.095],[.58,.11],[.72,.18]],'#4f9a46',2.2);
    [[.25,.125,-.9],[.38,.115,.6],[.5,.11,-.5],[.63,.125,.9],[.17,.19,.4],[.73,.19,-.4]].forEach(([u,v,a])=>{const[p,q]=K.P(u,v);el(x,p,q,z*.042,z*.018,grad20(x,p,q-z*.02,p,q+z*.02,['#8fd46a','#2f6a2c']),'#163a18',.8,a)});
    [[.22,.155,'#ff5f93','#ffd0e0',1],[.33,.105,'#f2a91c','#fff0a8',1.1],[.455,.085,'#9a5ce8','#e8d0ff',1.35],[.57,.105,'#2fb4e0','#d0f6ff',1.1],[.68,.155,'#ff5f93','#ffd0e0',1]].forEach(([u,v,c,c2,k])=>{const [a,b]=K.P(u,v),r=z*.03*k;
      for(let i=0;i<5;i++){const t=i*TAU/5-1.57,px=a+Math.cos(t)*r,py=b+Math.sin(t)*r;const g=x.createRadialGradient(a,b,0,px,py,r*1.4);g.addColorStop(.2,c);g.addColorStop(1,c2);el(x,px,py,r*.92,r*.68,g,'rgba(60,10,50,.6)',.7,t)}el(x,a,b,r*.55,r*.55,'#ffe35a','#8a5a00',.8);el(x,a-r*.15,b-r*.15,r*.18,r*.18,'#fffbe0')})});
  hat('headphones',{n:'Fones de Ritmo',ico:'🎧',p:85,d:'Para o Ritual Rhythm. Ou para ignorar o Mestre.'},(x,K)=>{const z=K.sz,arco=(c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(...K.P(.09,.30));x.quadraticCurveTo(...K.P(.44,-.07),...K.P(.80,.28));x.stroke()};
    arco('#0c0914',z*.062);arco('#3c3358',z*.042);arco('rgba(255,255,255,.3)',z*.012);
    [[.09,.31],[.80,.29]].forEach(([u,v])=>{const[a,b]=K.P(u,v);el(x,a,b,z*.07,z*.1,'#1a1428','#06040c',1.4);el(x,a,b,z*.052,z*.082,grad20(x,a-z*.05,b-z*.08,a+z*.05,b+z*.08,['#ff7a62','#d23a2a','#6e120c']),'#2a0805',1.2);el(x,a,b,z*.028,z*.042,'#2a2138');dot(x,K,u,v,.018,'#ffd36b');el(x,a-z*.022,b-z*.045,z*.012,z*.022,'rgba(255,255,255,.65)',null,0,.4)})});
  hat('laurel',{n:'Coroa de Estrelas',ico:'🌟',p:0,excl:'Prêmio do Dia 7',d:'Exclusiva do login diário: sete dias viram sete estrelas.'},(x,K)=>{const z=K.sz;line(x,K,[[.17,.19],[.28,.09],[.44,.055],[.61,.09],[.72,.19]],'#7a5408',3.6);line(x,K,[[.17,.19],[.28,.09],[.44,.055],[.61,.09],[.72,.19]],'#f2cf66',1.6);
    x.shadowColor='#ffd36b';x.shadowBlur=8;[[.17,.19,.03],[.23,.125,.034],[.33,.08,.042],[.445,.05,.058],[.56,.08,.042],[.66,.125,.034],[.72,.19,.03]].forEach(([u,v,r])=>{const[a,b]=K.P(u,v);star(x,a,b,z*r*1.25,'#c98c14');star(x,a,b,z*r,'#ffe58a');el(x,a,b,z*r*.25,z*r*.25,'#fff')})});
  hat('faixaninja',{n:'Faixa do Dojo',ico:'🎽',p:0,excl:'Faixa Verde do Dojo',d:'Exclusiva do Card-Jitsu: uma faixa na testa e muita concentração.'},(x,K)=>{const pano=grad20(x,...K.P(.44,.15),...K.P(.44,.255),['#56b887','#2f7d55','#174a30']);
    body(x,K,[[.74,.19],[.93,.13],[.87,.21],[.75,.23]],pano,'#0c2a18',1.2);body(x,K,[[.74,.21],[.9,.31],[.82,.3],[.74,.24]],pano,'#0c2a18',1.2);
    x.beginPath();x.moveTo(...K.P(.14,.17));x.quadraticCurveTo(...K.P(.44,.135),...K.P(.74,.17));x.lineTo(...K.P(.755,.238));x.quadraticCurveTo(...K.P(.44,.205),...K.P(.125,.238));x.closePath();x.fillStyle=pano;x.fill();x.strokeStyle='#0c2a18';x.lineWidth=1.4;x.stroke();
    line(x,K,[[.16,.22],[.44,.192],[.73,.22]],'rgba(255,255,255,.28)',1);dot(x,K,.75,.215,.026,'#1f5c3c');dot(x,K,.445,.187,.036,'#d8a83c');star(x,...K.P(.445,.187),K.sz*.028,'#fff4c8')});
  acc('monoculo',{n:'Monóculo do Perito',ico:'🧐',p:70,d:'Aumenta pistas e o ego.'},(x,K)=>{const [a,b]=K.P(...K.eyes[1]),r=K.sz*.076,g=x.createRadialGradient(a-r*.4,b-r*.4,0,a,b,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.45,'rgba(180,230,255,.16)');g.addColorStop(1,'rgba(90,170,220,.34)');
    el(x,a,b,r,r,g,'#6a4a08',3.6);el(x,a,b,r,r,null,grad20(x,a-r,b-r,a+r,b+r,['#fff0a8','#d8a83c','#8a6210','#ffd95a']),2.2);x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=1.4;x.beginPath();x.arc(a,b,r*.64,3.6,4.5);x.stroke();
    x.strokeStyle='#d8a83c';x.lineWidth=1.1;x.setLineDash([1.6,1.4]);x.beginPath();x.moveTo(a+r*.6,b+r*.78);x.quadraticCurveTo(a+r*2,b+r*1.9,a+r*1.4,b+r*3.4);x.stroke();x.setLineDash([])});
  acc('cachecol',{n:'Cachecol Listrado',ico:'🧣',p:65,d:'Para as noites frias do Véu.'},(x,K)=>{const la=grad20(x,...K.P(.15,.48),...K.P(.75,.64),['#e4564a','#c0392b','#86201a']),
      ponta=()=>body(x,K,[[.56,.57],[.68,.55],[.73,.80],[.60,.82]],la,'#40100a',1.4),volta=()=>{x.beginPath();x.moveTo(...K.P(.16,.475));x.quadraticCurveTo(...K.P(.45,.565),...K.P(.74,.475));x.quadraticCurveTo(...K.P(.785,.52),...K.P(.75,.565));x.quadraticCurveTo(...K.P(.45,.665),...K.P(.15,.565));x.quadraticCurveTo(...K.P(.115,.52),...K.P(.16,.475));x.closePath();x.fillStyle=la;x.fill();x.strokeStyle='#40100a';x.lineWidth=1.4;x.stroke()};
    ponta();[[.58,.66,.70,.64],[.59,.74,.71,.72]].forEach(([a,b,c,d])=>line(x,K,[[a,b],[c,d]],'#f4e0b0',3));[.62,.655,.69,.72].forEach(u=>line(x,K,[[u,.805],[u+.008,.85]],'#a82e24',1.6));
    volta();[[.28,.52,.28,.61],[.57,.545,.58,.635]].forEach(([a,b,c,d])=>line(x,K,[[a,b],[c,d]],'#f4e0b0',3));
    /* o tricô */
    for(let u=.19;u<.72;u+=.045)line(x,K,[[u,.53+.03*Math.sin((u-.15)*5.2)],[u+.016,.548+.03*Math.sin((u-.15)*5.2)],[u+.032,.53+.03*Math.sin((u-.15)*5.2)]],'rgba(60,8,4,.45)',1);
    body(x,K,[[.56,.555],[.70,.54],[.70,.60],[.57,.615]],la,'#40100a',1.2)});
  acc('medalha',{n:'Medalha de Bom Gato',ico:'🏅',p:80,d:'Concedida por ele mesmo.'},(x,K)=>{const fita=[[.30,.50],[.445,.66],[.59,.50]];line(x,K,fita,'#122458',5.4);line(x,K,fita,'#3a63c8',3.4);line(x,K,fita,'#f4f0e8',1);
    const [a,b]=K.P(.445,.70),r=K.sz*.068;el(x,a,b-r*1.05,r*.28,r*.28,null,'#c98c14',1.8);el(x,a,b,r,r,grad20(x,a-r,b-r,a+r,b+r,['#fff3a8','#f2c230','#9a6604']),'#5c3a00',1.4);el(x,a,b,r*.72,r*.72,grad20(x,a-r,b-r,a+r,b+r,['#b87a08','#ffd95a']),'#8a5a00',.9);star(x,a,b,r*.62,'#fff6d0')});

  /* =================== cenários novos =================== */
  const BG7={
    dojo(x,W,H){x.fillStyle='#e9d8b4';x.fillRect(0,0,W,H);for(let i=0;i<=W;i+=80){x.fillStyle='#5a3a24';x.fillRect(i-3,0,6,H*.74)}for(let j=20;j<H*.74;j+=70){x.fillStyle='#5a3a24';x.fillRect(0,j,W,3)}x.fillStyle='#b8302a';el(x,372,86,34,34,'#b8302a');x.fillStyle='#8a6a34';x.fillRect(0,H*.74,W,H*.26);for(let i=0;i<W;i+=96){x.strokeStyle='#4a3414';x.lineWidth=3;x.strokeRect(i,H*.74,96,H*.26)}},
    navio(x,W,H,t){x.fillStyle=vg(x,0,H*.74,'#1a3a6a','#5a9ac8');x.fillRect(0,0,W,H);for(let j=0;j<4;j++){x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=2;x.beginPath();for(let i=0;i<=W;i+=20)x.lineTo(i,230+j*22+Math.sin(i/40+t*1.4+j)*5);x.stroke()}rr(x,60,20,10,290,4,'#5a3a1a');pg(x,[[72,34],[210,70],[72,160]],'#f2ead8','#6a5a3a');x.fillStyle='#14101a';x.beginPath();x.moveTo(70,10);x.lineTo(112,20);x.lineTo(70,32);x.fill();x.fillStyle='#7a4a28';x.fillRect(0,H*.74,W,H*.26);for(let j=H*.74;j<H;j+=18){x.fillStyle='#4a2a14';x.fillRect(0,j,W,3)}},
    observatorio(x,W,H,t){x.fillStyle='#10142c';x.fillRect(0,0,W,H);x.save();x.beginPath();x.ellipse(W/2,150,220,150,0,0,TAU);x.clip();x.fillStyle=vg(x,0,300,'#050818','#24356a');x.fillRect(0,0,W,H);for(let i=0;i<70;i++){x.globalAlpha=.35+.65*Math.abs(Math.sin(t*.7+i));x.fillStyle=i%6?'#fff':'#ffd36b';x.fillRect((i*83)%W,(i*47)%290,i%8?1.6:3,i%8?1.6:3)}x.globalAlpha=1;el(x,120,80,18,18,'#c9b0ff');el(x,120,80,30,6,null,'#ffd36b',2,-.4);x.restore();el(x,W/2,150,220,150,null,'#8a7a4a',8);ln(x,[[W/2,0],[W/2,300]],'#8a7a4a',4);x.fillStyle='#2a2036';x.fillRect(0,H*.74,W,H*.26);x.fillStyle='#8a7a4a';x.fillRect(0,H*.74,W,5)},
    cafeteria(x,W,H,t){x.fillStyle='#5a3a30';x.fillRect(0,0,W,H);for(let j=0;j<H*.74;j+=22)for(let i=(j/22%2)*-24;i<W;i+=48)rr(x,i+1,j+1,46,20,2,'#7a4a38');rr(x,300,44,130,100,8,'#17281f','#c9a35a',5);x.fillStyle='#e8e4d8';x.font='700 15px "IBM Plex Sans",system-ui,sans-serif';x.textAlign='left';['CAFÉ  6','LEITE  5','BOLO  10'].forEach((s,i)=>x.fillText(s,320,76+i*22));[60,150].forEach(i=>{ln(x,[[i,0],[i,52]],'#2a1a14',3);pg(x,[[i-22,72],[i+22,72],[i+10,52],[i-10,52]],'#f2b34a');const g=x.createRadialGradient(i,78,2,i,78,70);g.addColorStop(0,'rgba(255,200,110,.4)');g.addColorStop(1,'rgba(255,200,110,0)');x.fillStyle=g;x.fillRect(i-70,60,140,130)});x.fillStyle='#3a2418';x.fillRect(0,H*.74,W,H*.26);x.fillStyle='#b8895a';x.fillRect(0,H*.74,W,7)},
    telhado(x,W,H,t){x.fillStyle=vg(x,0,H,'#0a0c1c','#2a2450');x.fillRect(0,0,W,H);el(x,86,70,30,30,'#f4ecd0');el(x,98,62,26,26,'#12142a');for(let i=0;i<9;i++){const bx=i*56-10,bh=90+(i*67)%130;rr(x,bx,H*.74-bh,48,bh,2,'#14122a');for(let r=0;r<bh-20;r+=22)for(let c=0;c<2;c++){x.fillStyle=(i+r+c)%5?'#2a2848':'#ffd36b';x.fillRect(bx+9+c*18,H*.74-bh+10+r,8,10)}}for(let i=0;i<40;i++){const px=(i*53+t*30)%W,py=(i*97+t*230)%H;ln(x,[[px,py],[px-3,py+11]],'rgba(170,200,255,.28)',1)}x.fillStyle='#3a2c34';x.fillRect(0,H*.74,W,H*.26);for(let j=0;j<5;j++)for(let i=(j%2)*-16;i<W;i+=32){x.strokeStyle='#1a1018';x.lineWidth=2;x.beginPath();x.arc(i+16,H*.74+j*22,16,0,Math.PI);x.stroke()}},
  };
  Object.assign(SHOP20.bg.items,{
    dojo:{n:'Dojo Silencioso',ico:'🏯',p:120,d:'Paredes de papel, sol vermelho e piso de tatame.'},
    navio:{n:'Convés do Corsário',ico:'⛵',p:140,d:'Mar aberto, vela esticada e bandeira.'},
    observatorio:{n:'Observatório',ico:'🔭',p:160,d:'Uma cúpula aberta para o céu astral.'},
    cafeteria:{n:'Café da Meia-Noite',ico:'☕',p:110,d:'Tijolos, lousa de preços e luz quente.'},
    telhado:{n:'Telhado Noir',ico:'🌧',p:130,d:'Chuva, cidade acesa e lua cheia.'},
  });

  /* =================== móveis, plantas, tapetes, paredes, janelas, troféus =================== */
  const CAT7=[['movel','Móveis'],['planta','Plantas'],['tapete','Tapetes'],['parede','Papéis de parede'],['janela','Janelas'],['trofeu','Troféus']];
  const SLOT7={tapete:1,parede:1,janela:1};
  const OLDCAT={planta:'planta',trofeu:'trofeu',tapete:'tapete'};
  Object.entries(MV30).forEach(([k,m])=>{m.cat=OLDCAT[k]||'movel'});
  /* it(id, nome, categoria, preço, caixa da prévia [x,y,w,h], descrição, desenho) */
  const it=(id,n,cat,p,box,d,draw,extra)=>{MV30[id]={n,cat,p,box,d,draw,x:box[0]+box[2]/2,y:box[1]+box[3]/2,s:Math.min(box[2],box[3]),...(extra||{})}};
  const pot=(x,a,b,c)=>pg(x,[[a-15,b],[a+15,b],[a+11,b+24],[a-11,b+24]],c||'#a8522c','#4a1c0c',1.6);

  it('poltrona','Poltrona de Veludo','movel',95,[6,262,92,90],'Funda, vermelha e já ocupada pelo pelo dele.',x=>{rr(x,18,270,62,52,16,'#8a2440','#3a0a18');rr(x,10,304,20,36,8,'#a02c4a','#3a0a18');rr(x,68,304,20,36,8,'#a02c4a','#3a0a18');rr(x,24,312,50,22,7,'#b83a5a','#3a0a18');[[22,340],[72,340]].forEach(([a,b])=>rr(x,a,b,6,10,2,'#3a2010'))});
  it('lareira','Lareira Acesa','movel',140,[4,250,96,110],'Estala sem queimar. Quase sempre.',(x,t)=>{rr(x,10,262,84,92,4,'#6a5a58','#2a1c1a');rr(x,4,254,96,14,3,'#8a7a74','#2a1c1a');rr(x,24,286,56,68,22,'#160a08');for(let i=0;i<5;i++){const h=24+Math.sin(t*7+i*1.7)*8,a=32+i*10;x.fillStyle=i%2?'#ffb43a':'#ff6a2a';x.beginPath();x.moveTo(a-7,346);x.quadraticCurveTo(a-4,346-h*.6,a,346-h);x.quadraticCurveTo(a+5,346-h*.6,a+7,346);x.fill()}rr(x,26,344,52,8,4,'#5a3018')});
  it('escrivaninha','Escrivaninha do Perito','movel',120,[356,356,120,64],'Mapa, lupa e um café frio.',x=>{rr(x,362,374,108,10,3,'#7a4a28','#32180a');rr(x,368,384,8,34,2,'#5a3418');rr(x,456,384,8,34,2,'#5a3418');pg(x,[[376,373],[410,368],[418,374],[384,380]],'#efe2bc','#7a6a40',1);el(x,434,366,9,9,'rgba(190,230,255,.5)','#c9a35a',3);ln(x,[[440,372],[450,376]],'#5a3418',4);rr(x,450,360,12,14,3,'#e8e4dc','#6a6458',1.4)});
  it('bau','Baú do Tesouro','movel',100,[402,376,76,44],'Cheio de tampinhas e uma moeda do Véu.',x=>{rr(x,412,390,58,28,4,'#7a4a20','#2e1804');x.beginPath();x.ellipse(441,390,29,14,0,Math.PI,0);x.fillStyle='#96601e';x.fill();x.strokeStyle='#2e1804';x.lineWidth=2;x.stroke();[420,456].forEach(a=>rr(x,a,378,6,40,1,'#d8a83c'));rr(x,435,388,12,12,2,'#ffd36b','#5a3a00',1.4)});
  it('pocoes','Prateleira de Poções','movel',85,[372,140,104,60],'Rótulos apagados. Boa sorte.',(x,t)=>{rr(x,376,188,96,8,2,'#6a4020','#2e1804');[['#5fd6ff',388],['#ff5a9e',414],['#9bff6b',440],['#c58bff',462]].forEach(([c,a],i)=>{rr(x,a-3,154+(i%2)*6,6,12,1,'#d8e8f0');el(x,a,176,10,12,c,'#1a1c24',1.6);el(x,a-3,172+Math.sin(t*2+i)*1.5,2,3,'rgba(255,255,255,.7)')})});
  it('pendulo','Relógio de Pêndulo','movel',115,[4,180,48,112],'Atrasa treze minutos por noite.',(x,t)=>{rr(x,10,188,36,98,6,'#5a3018','#22100a');el(x,28,208,13,13,'#f4ecd0','#c9a35a',2.4);ln(x,[[28,208],[28,199]],'#22100a',2);ln(x,[[28,208],[35,211]],'#22100a',2);rr(x,18,228,20,50,4,'#2a1408');const a=Math.sin(t*2.2)*.35,px=28+Math.sin(a)*34,py=232+Math.cos(a)*34;ln(x,[[28,232],[px,py]],'#d8a83c',2);el(x,px,py,6,6,'#ffd36b','#6a4a00',1.4)});
  it('mesaritual','Mesa de Velas','movel',105,[58,362,96,58],'Três velas, um círculo e nenhuma explicação.',(x,t)=>{el(x,106,398,44,13,'#3a2448','#14081c');el(x,106,396,28,7,null,'#c58bff',1.6);rr(x,102,404,8,16,2,'#241030');[82,106,130].forEach((a,i)=>{rr(x,a-4,374+(i%2)*4,8,22-(i%2)*4,2,'#efe6cf','#8a7a54',1);el(x,a,368+(i%2)*4+Math.sin(t*9+i),3,6+Math.sin(t*11+i),'#ffb43a')})});
  it('cacto','Cacto Teimoso','planta',35,[332,356,48,64],'Floresce quando ninguém está olhando.',x=>{rr(x,349,364,15,34,7,'#2f8a4a','#0e3a1c');rr(x,339,372,10,16,5,'#2f8a4a','#0e3a1c');rr(x,364,368,10,16,5,'#2f8a4a','#0e3a1c');el(x,356,364,5,5,'#ff7ab6');pot(x,356,394)});
  it('samambaia','Samambaia Pendurada','planta',55,[422,0,56,92],'Desce um pouco mais a cada semana.',(x,t)=>{ln(x,[[450,0],[450,30]],'#c9a35a',2);for(let i=-4;i<=4;i++){const a=450+i*6,sw=Math.sin(t*1.3+i)*2;x.strokeStyle=i%2?'#3f9a52':'#2f7a40';x.lineWidth=4;x.beginPath();x.moveTo(450+i*2,36);x.quadraticCurveTo(a+i*3,30,a+i*2+sw,62+(i*i)%23);x.stroke()}pot(x,450,28,'#7a4a8a')});
  it('bonsai','Bonsai Antigo','planta',95,[384,146,76,64],'Tem mais idade que a campanha.',x=>{rr(x,396,196,56,10,3,'#2a4a7a','#0c1a2c');ln(x,[[424,196],[420,182],[432,172],[426,164]],'#6a4020',6);[[408,172,16,9],[436,166,18,10],[422,154,14,9]].forEach(([a,b,c,d])=>el(x,a,b,c,d,'#3a8a48','#0e3a1c',1.4))});
  it('girassol','Girassol da Verdade','planta',60,[4,312,52,108],'Vira para quem mente.',(x,t)=>{const s=Math.sin(t*.9)*3;ln(x,[[30,394],[30+s,348]],'#3f8a3a',4);el(x,38,372,11,5,'#3f8a3a',null,0,-.5);for(let i=0;i<12;i++){const a=i*TAU/12;el(x,30+s+Math.cos(a)*15,338+Math.sin(a)*15,8,4,'#ffc83a',null,0,a)}el(x,30+s,338,10,10,'#5a3418','#2a1408',1.4);pot(x,30,394)});
  it('cogumelos','Cogumelos Luminosos','planta',70,[268,376,64,44],'Acendem quando o abajur apaga.',(x,t)=>{[[282,404,13,'#7fe3ff'],[302,396,17,'#c58bff'],[320,408,10,'#7dffa8']].forEach(([a,b,r,c],i)=>{x.save();x.shadowColor=c;x.shadowBlur=9+Math.sin(t*2+i)*4;rr(x,a-4,b,8,16,3,'#efe6cf');x.beginPath();x.ellipse(a,b+2,r,r*.8,0,Math.PI,0);x.fillStyle=c;x.fill();x.restore();el(x,a-r*.35,b-r*.25,2.4,2.4,'#fff')})});
  it('carnivora','Planta Carnívora','planta',110,[92,312,56,80],'Não coloque a pata.',(x,t)=>{const o=4+Math.abs(Math.sin(t*1.7))*7;ln(x,[[120,366],[112,348],[122,336]],'#3f8a3a',5);x.beginPath();x.ellipse(122,330-o/2,17,11,-.2,Math.PI,0);x.fillStyle='#5ac04a';x.fill();x.beginPath();x.ellipse(122,330+o/2,17,11,-.2,0,Math.PI);x.fill();for(let i=-2;i<=2;i++){pg(x,[[122+i*6-3,330-o/2],[122+i*6+3,330-o/2],[122+i*6,330-o/2+5]],'#fff');pg(x,[[122+i*6-3,330+o/2],[122+i*6+3,330+o/2],[122+i*6,330+o/2-5]],'#fff')}pot(x,120,366)});

  const RUGY=361;
  const rug=(id,n,p,d,paint)=>it(id,n,'tapete',p,[56,326,316,70],d,paint);
  rug('rpersa','Tapete Persa',60,'Padrão antigo, cheiro de biblioteca.',x=>{el(x,CX20,RUGY,152,28,'#8a1c2c','#ffd36b',3);el(x,CX20,RUGY,122,21,'#1c3a6a','#efe2bc',2);for(let i=-5;i<=5;i++)pg(x,[[CX20+i*20,RUGY-8],[CX20+i*20+7,RUGY],[CX20+i*20,RUGY+8],[CX20+i*20-7,RUGY]],i%2?'#ffd36b':'#d0455a')});
  rug('rpenta','Tapete Pentáculo',90,'Cinco pontas, cinco Elementos.',x=>{el(x,CX20,RUGY,150,30,'#1c0c30','#c58bff',2.4);el(x,CX20,RUGY,128,24,null,'#c58bff',1.2);const P=[0,1,2,3,4].map(i=>{const a=-Math.PI/2+i*TAU/5;return[CX20+Math.cos(a)*120,RUGY+Math.sin(a)*22]});[0,2,4,1,3].forEach((i,k,A)=>ln(x,[P[i],P[A[(k+1)%5]]],'#ffd36b',1.8));['#7dffa8','#c58bff','#7fe3ff','#ff8fb1','#ffd36b'].forEach((c,i)=>el(x,P[i][0],P[i][1],5,3.4,c))});
  rug('rpatas','Tapete de Patinhas',45,'Para ele não esquecer de quem é.',x=>{el(x,CX20,RUGY,150,28,'#e8b0c8','#8a3a5a',2.4);for(let i=-4;i<=4;i++){const a=CX20+i*29,b=RUGY+(i%2?8:-8);el(x,a,b+2,7,5,'#8a3a5a');[-6,0,6].forEach(o=>el(x,a+o,b-6,2.6,2.2,'#8a3a5a'))}});
  rug('rnuvem','Tapete Nuvem',55,'Macio como um cochilo.',x=>{[[-110,4,48],[-62,-6,56],[-8,2,62],[52,-5,58],[108,4,46]].forEach(([a,b,r])=>el(x,CX20+a,RUGY+b,r,r*.34,'#e8f0ff'));el(x,CX20,RUGY+6,140,16,'#d4e0fa')});
  rug('rxadrez','Tapete Xadrez',40,'Xeque-mate em ração.',x=>{x.save();el(x,CX20,RUGY,150,28,'#efe6cf','#2a2430',2.4);x.clip();for(let i=0;i<12;i++)for(let j=0;j<4;j++)if((i+j)%2){x.fillStyle='#3a3048';x.fillRect(CX20-150+i*25,RUGY-28+j*14,25,14)}x.restore();el(x,CX20,RUGY,150,28,null,'#2a2430',2.4)});

  const WALL=[0,0,480,310];
  const wall=(id,n,p,d,base,paint)=>it(id,n,'parede',p,WALL,d+' Aparece no cenário Quarto do Perseus.',x=>{x.fillStyle=base;x.fillRect(0,0,480,310.8);paint(x)});
  wall('plistras','Parede Listrada',40,'Listras verde-musgo.','#2f4a3a',x=>{x.fillStyle='#3a5a46';for(let i=0;i<480;i+=34)x.fillRect(i,0,15,311);x.fillStyle='rgba(255,220,150,.22)';for(let i=19;i<480;i+=34)x.fillRect(i,0,2,311)});
  wall('pestrelas','Parede Estrelada',70,'Céu pintado à mão.','#1c2150',x=>{for(let i=0;i<60;i++){const a=(i*89+13)%476,b=(i*53+9)%300;if(i%3)el(x,a,b,1.6,1.6,'#fff');else star(x,a,b,5+(i%4),'#ffd36b')}});
  wall('ptijolos','Parede de Tijolos',55,'Industrial e acolhedora.','#4a2a24',x=>{for(let j=0;j<311;j+=24)for(let i=(j/24%2)*-26;i<480;i+=52)rr(x,i+1,j+1,49,21,2,(i+j)%3?'#8a4a38':'#7a3e30')});
  wall('pdamasco','Parede Damasco',90,'Elegância de mansão assombrada.','#3a1c3c',x=>{for(let j=24;j<311;j+=54)for(let i=((j-24)/54%2)*32+18;i<480;i+=64){el(x,i,j,7,16,'#5a2e5c');el(x,i-10,j+4,9,5,'#5a2e5c',null,0,.7);el(x,i+10,j+4,9,5,'#5a2e5c',null,0,-.7);el(x,i,j-20,3,3,'#8a5a8c')}});
  wall('ppatas','Parede de Patinhas',50,'Papel de parede oficial dos gatos.','#f0d8b0',x=>{for(let j=30;j<300;j+=50)for(let i=((j-30)/50%2)*30+22;i<480;i+=60){el(x,i,j+3,8,6,'#c08a5a');[-7,0,7].forEach(o=>el(x,i+o,j-6,3,2.8,'#c08a5a'))}});
  wall('prunas','Parede Rúnica',110,'As runas piscam quando o dado rola 20.','#14101f',x=>{x.font='700 22px "IBM Plex Mono",monospace';x.textAlign='center';x.textBaseline='middle';const R='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ';for(let j=22;j<300;j+=44)for(let i=22;i<480;i+=46){x.fillStyle=(i+j)%5?'#3c2f60':'#8a6ae0';x.fillText(R[(i*7+j)%R.length],i,j)}});

  const win=(id,n,p,d,paint)=>it(id,n,'janela',p,[292,32,136,114],d+' Aparece no cenário Quarto do Perseus.',paint);
  win('jredonda','Janela Redonda',70,'De navio, com o mar lá fora.',(x,t)=>{el(x,360,88,54,54,'#123a5a','#c9a35a',9);x.save();x.beginPath();x.arc(360,88,48,0,TAU);x.clip();for(let j=0;j<3;j++){x.fillStyle=['#1c5a8a','#2a74a8','#3a8ec4'][j];x.beginPath();x.moveTo(300,150);for(let i=300;i<=420;i+=8)x.lineTo(i,92+j*14+Math.sin(i/14+t*1.6+j)*4);x.lineTo(420,150);x.fill()}el(x,338,62,9,9,'#fff4c8');x.restore();for(let i=0;i<8;i++){const a=i*TAU/8;el(x,360+Math.cos(a)*54,88+Math.sin(a)*54,3,3,'#6a4a10')}});
  win('jvitral','Vitral dos Elementos',140,'Cinco cores e uma luz que não vem do sol.',x=>{x.save();x.beginPath();x.moveTo(300,140);x.lineTo(300,76);x.quadraticCurveTo(360,12,420,76);x.lineTo(420,140);x.closePath();x.clip();const C=['#2f8a4a','#6a2ab0','#2a7ac8','#c8d8e8','#e0a82a'];C.forEach((c,i)=>pg(x,[[360,92],[360+Math.cos(i*TAU/5-1.57)*110,92+Math.sin(i*TAU/5-1.57)*110],[360+Math.cos((i+1)*TAU/5-1.57)*110,92+Math.sin((i+1)*TAU/5-1.57)*110]],c,'#1a1018',3));el(x,360,92,17,17,'#fff0c0','#1a1018',3);x.restore();x.beginPath();x.moveTo(300,140);x.lineTo(300,76);x.quadraticCurveTo(360,12,420,76);x.lineTo(420,140);x.closePath();x.strokeStyle='#4a3418';x.lineWidth=7;x.stroke()});
  win('jchuva','Noite Chuvosa',60,'O barulho ajuda a dormir.',(x,t)=>{rr(x,300,40,120,96,4,'#1c2840');x.save();x.beginPath();x.rect(300,40,120,96);x.clip();el(x,330,70,30,12,'#38486a');el(x,382,62,38,14,'#38486a');for(let i=0;i<26;i++){const a=300+(i*37)%124,b=40+(i*29+t*150)%110;ln(x,[[a,b],[a-3,b+9]],'rgba(180,210,255,.7)',1.4)}x.restore();rr(x,300,40,120,96,4,null,'#6a5a4a',6);ln(x,[[360,40],[360,136]],'#6a5a4a',3)});
  win('jaurora','Janela da Aurora',120,'O céu do norte, sem passagem.',(x,t)=>{rr(x,300,40,120,96,10,'#081428');x.save();x.beginPath();x.rect(302,42,116,92);x.clip();['#38e0a0','#5aa8ff','#c070ff'].forEach((c,j)=>{x.strokeStyle=c;x.globalAlpha=.6;x.lineWidth=13;x.beginPath();for(let i=296;i<=424;i+=10)x.lineTo(i,66+j*16+Math.sin(i/26+t*.8+j*2)*11);x.stroke()});x.globalAlpha=1;pg(x,[[300,136],[332,108],[352,124],[388,98],[420,136]],'#0c1020');x.restore();rr(x,300,40,120,96,10,null,'#c9d8e8',5)});
  win('jcidade','Janela da Cidade',80,'Prédios acesos a noite toda.',(x,t)=>{rr(x,300,40,120,96,4,'#1a1438');x.save();x.beginPath();x.rect(300,40,120,96);x.clip();for(let i=0;i<7;i++){const a=300+i*18,h=34+(i*41)%48;x.fillStyle='#0c0a20';x.fillRect(a,136-h,15,h);for(let r=6;r<h-4;r+=10){x.fillStyle=(i*3+r+Math.floor(t/2))%7?'#2a2650':'#ffd36b';x.fillRect(a+4,136-h+r,6,5)}}el(x,398,60,10,10,'#f4ecd0');x.restore();rr(x,300,40,120,96,4,null,'#7a4a3a',6);ln(x,[[360,40],[360,136]],'#7a4a3a',3);ln(x,[[300,88],[420,88]],'#7a4a3a',3)});

  /* troféus: um por conjunto de colecionáveis (não se compram) */
  const cup=(id,n,i,col,need,sym)=>{const a=116+(i%4)*0,px=[334,366,334,366,100,132,66,36][i],py=[190,190,152,152,150,128,104,104][i];
    it(id,n,'trofeu',0,[px-24,py-36,48,52],need,x=>{rr(x,px-10,py,20,8,2,'#5a3418','#22100a',1);rr(x,px-3,py-8,6,9,1,col);pg(x,[[px-12,py-28],[px+12,py-28],[px+8,py-12],[px,py-7],[px-8,py-12]],col,'#3a2400',1.4);el(x,px-13,py-21,4,6,null,col,2.4);el(x,px+13,py-21,4,6,null,col,2.4);x.fillStyle='#1c1008';x.font='12px system-ui,"Segoe UI Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillText(sym,px,py-18)},{need})};
  [['tf_classico','Taça do Álbum Clássico','#d8a83c','★'],['tf_veu','Taça das Relíquias','#a878ff','🌌'],['tf_bestiario','Taça do Bestiário','#6ac07a','🐾'],['tf_arqueo','Taça do Arqueólogo','#d09050','🏺'],
   ['tf_retro','Taça Retrô','#5ac8e0','🕹'],['tf_selos','Taça dos Selos','#e0687a','✦'],['tf_memorias','Taça das Memórias','#ffb0d0','🐱']]
    .forEach(([id,n,c,s],i)=>cup(id,n,i,c,'Prêmio por completar o conjunto no Álbum.',s));
  it('luaprata','Lua de Prata','movel',0,[420,96,56,48],'Exclusiva do login diário: sete dias seguidos de visita.',(x,t)=>{x.save();x.shadowColor='#dfe8ff';x.shadowBlur=14+Math.sin(t*1.4)*5;el(x,448,120,17,17,'#eef3ff');x.restore();el(x,456,114,15,15,'#3a2440');star(x,470,100,5,'#ffd36b')},{excl:'Prêmio do Dia 7'});

  /* ---------- desenho em camadas ---------- */
  const drawItem=(x,k,t)=>{const m=MV30[k];if(!m)return;x.save();x.lineCap='round';x.lineJoin='round';
    if(m.draw)m.draw(x,t||0);
    else{x.font=`${m.s}px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif`;x.textAlign='center';x.textBaseline='middle';if(k==='neon'){x.shadowColor='#ff4fd8';x.shadowBlur=10+Math.sin((t||0)*3)*6}if(k==='aquario')x.translate(0,Math.sin((t||0)*1.6)*2);x.fillStyle='#fff';x.fillText(m.ico,m.x,m.y)}
    x.restore()};
  const onList=(on,cat)=>Object.keys(on||{}).filter(k=>MV30[k]&&MV30[k].cat===cat);
  /* móveis, plantas e troféus (os tapetes, paredes e janelas entram junto com o cenário) */
  deco30=function(x,on,t){['trofeu','movel','planta'].forEach(c=>onList(on,c).forEach(k=>drawItem(x,k,t)))};

  /* ---------- quadros com fotos ---------- */
  const FRAMES=[[92,54,58],[160,44,58],[228,58,58],[10,126,56]];
  const IMGS=new Map();
  function img(src){if(!src)return null;let i=IMGS.get(src);if(!i){i=new Image();i.src=src;IMGS.set(src,i);if(IMGS.size>40)IMGS.delete(IMGS.keys().next().value)}return i.complete&&i.naturalWidth?i:null}
  function drawFrames(x,photos){
    FRAMES.forEach(([a,b,s],i)=>{const src=photos&&photos[i+1];if(!src)return;const im=img(src);
      x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=8;x.shadowOffsetY=4;rr(x,a,b,s,s,4,'#8a5a2a');x.restore();rr(x,a,b,s,s,4,null,'#d8a83c',2);rr(x,a+4,b+4,s-8,s-8,1,'#efe6cf');
      if(im)x.drawImage(im,a+5,b+5,s-10,s-10);else{x.fillStyle='#8a7a5a';x.fillRect(a+5,b+5,s-10,s-10)}});
  }
  const defaultWindow=x=>{x.fillStyle='#1b2a52';x.fillRect(300,40,120,96);el(x,380,72,12,12,'#fff6cf');el(x,386,68,11,11,'#1b2a52');x.strokeStyle='#7a4a3a';x.lineWidth=6;x.strokeRect(300,40,120,96);x.lineWidth=3;x.beginPath();x.moveTo(360,40);x.lineTo(360,136);x.moveTo(300,88);x.lineTo(420,88);x.stroke()};
  {const _bg=drawBg20;drawBg20=function(x,bg,W,H,t,lampOn){
    const pintado=T3.quartoArte?.fundo(x,bg,t||0);
    if(!pintado){if(BG7[bg]){x.save();BG7[bg](x,W,H,t||0);x.restore()}else _bg.apply(this,arguments)}
    const on=PS30.deco;if(!on)return;
    x.save();
    if(bg==='quarto'||!SHOP20.bg.items[bg]){
      const w=onList(on,'parede')[0],j=onList(on,'janela')[0];
      if(w)drawItem(x,w,t);
      if(j)drawItem(x,j,t);else if(w&&!T3.quartoArte?.janela(x))defaultWindow(x);
    }
    drawFrames(x,PS30.photos);
    const r=onList(on,'tapete')[0];if(r)drawItem(x,r,t);
    x.restore();
  }}
  /* fotos deste aparelho: {v,d} por quadro */
  const phKey=n=>'tulpa_pfoto_'+(uid3()||'anon')+'_'+n;
  function localPhoto(n){try{const o=JSON.parse(localStorage.getItem(phKey(n))||'null');return o&&typeof o.d==='string'&&o.d.startsWith('data:image/')?o:null}catch(e){return null}}
  /* desenhado a cada quadro: a foto só é lida do armazenamento quando a versão muda */
  const MINE=new Map();
  function myPhotos(){const out={},v=(PET&&PET.x30&&PET.x30.ph)||{};for(let n=1;n<=4;n++){if(!v[n])continue;const k=phKey(n)+':'+v[n];let d=MINE.get(k);
    if(!d){const o=localPhoto(n);d=o&&o.v===v[n]?o.d:T3.soc?.photoCached?.(uid3(),n,v[n])||'';if(d){MINE.set(k,d);if(MINE.size>12)MINE.delete(MINE.keys().next().value)}}
    if(d)out[n]=d}return out}
  async function setPhoto(n,data){
    const ver=data?Date.now():0;
    if(data){try{localStorage.setItem(phKey(n),JSON.stringify({v:ver,d:data}))}catch(e){toast('O armazenamento deste navegador está cheio. Tire outra foto dos quadros antes.');return false}}
    else try{localStorage.removeItem(phKey(n))}catch(e){}
    await petTx20(()=>{const x=x30();x.ph={...(x.ph||{})};if(data)x.ph[n]=ver;else delete x.ph[n]});
    try{T3.soc?.photoChanged?.(n,ver,data||'')}catch(e){console.warn('[quarto] compartilhar foto',e)}
    try{T3.o7Check?.()}catch(e){}
    return true;
  }
  async function pickPhoto(n,file){
    if(!file)return;
    if(!T3.cropImage){toast('O recortador de imagem não carregou. Recarregue a página.');return}
    const out=await T3.cropImage(file,{title:'Enquadrar a foto do quadro '+n});if(!out)return;
    if(out.length>60000){toast('Essa foto ficou pesada demais. Aproxime o zoom e tente de novo.');return}
    if(await setPhoto(n,out)){fx5('confirm');toast('Foto pendurada no quadro '+n+'.');petReact20('love',1800);if(PS20.tab==='deco')petRender20()}
  }

  /* o quarto de qualquer um: "pet" é o dono, "opt" traz fotos, humor e reação */
  roomCanvas30=function(cv,pet,t=1,opt={}){
    const x=cv.getContext('2d'),eq=pet?.eq||{sk:'orig',bg:'quarto'},k=cv.width/PW20;
    x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.scale(k,cv.height/PH20);
    PS30.deco=pet?.x30?.mv?.on||{};PS30.photos=opt.photos||(pet===PET?myPhotos():null);
    try{drawBg20(x,eq.bg||'quarto',PW20,PH20,t,true);drawLamp20(x,true,t)}finally{PS30.deco=null;PS30.photos=null}
    const im=petImg20(eq,-1),mood=opt.mood||'happy';
    if(im){x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(CX20,CY20+CS20*.47,CS20*.32,12,0,0,TAU);x.fill();
      const br=opt.still?1:1+Math.sin(t*2.4)*.018,bo=opt.bounce>0?Math.sin(opt.bounce*Math.PI)*-26:0;
      x.save();x.translate(CX20,CY20+CS20*.5+bo);x.scale(1/br,br);drawCat20(x,im,CS20,{mood,eq,t,...(opt.still?{}:idleAnim20(t,mood,1.7))});x.restore()}
    opt.over?.(x);
    x.restore();
  };
  {const _pd=petDraw20;petDraw20=function(x,t){PS30.photos=myPhotos();try{return _pd.apply(this,arguments)}finally{PS30.photos=null}}}

  /* ---------- aba Decorar ---------- */
  let cat='movel';
  const preview=(cv,k)=>{const m=MV30[k],x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);
    const b=m.box||[m.x-m.s*.7,m.y-m.s*.7,m.s*1.4,m.s*1.4],s=Math.min(cv.width/b[2],cv.height/b[3]);
    x.setTransform(s,0,0,s,(cv.width-b[2]*s)/2-b[0]*s,(cv.height-b[3]*s)/2-b[1]*s);drawItem(x,k,1.2)};
  function frameCards(){
    const v=x30().ph||{};
    return[1,2,3,4].map(n=>{const o=v[n]?localPhoto(n):null,src=o&&o.v===v[n]?o.d:v[n]?T3.soc?.photoCached?.(uid3(),n,v[n]):'',st=v[n]?(T3.soc?.photoStatus?.(n,v[n])||'Só neste aparelho.'):'Quadro vazio.';
      return`<article class="o7-frame"><div class="o7-fphoto">${src?`<img src="${esc(src)}" alt="Foto do quadro ${n}">`:`<span aria-hidden="true">🖼</span>`}</div><div class="pt-itx"><b>Quadro ${n}</b><span class="sub" data-phst="${n}">${esc(v[n]&&!src?'Esta foto está em outro aparelho.':st)}</span></div>
        <div class="o7-btns"><label class="btn small primary o7-file"><input type="file" accept="image/*" data-ph="${n}"><span>${v[n]?'Trocar foto':'Escolher foto'}</span></label>${v[n]?`<button type="button" class="btn small" data-phx="${n}" aria-label="Tirar a foto do quadro ${n}">Tirar</button>`:''}</div></article>`}).join('');
  }
  decoTab30=function(body){
    const x=x30(),items=Object.entries(MV30).filter(([,m])=>m.cat===cat);
    body.innerHTML=`<div class="x30 o7-deco"><p class="pt-hint">Monte o quarto do seu Perseus. Os amigos da mesa podem visitar, olhar os quadros e deixar recado.</p>
      <canvas class="x30-room" id="x30room" width="480" height="420" aria-label="Prévia do quarto"></canvas>
      <section class="pt-shop-sec"><h3>Quadros com fotos</h3><p class="sub">Escolha qualquer foto do seu aparelho. Ela é recortada, fica leve e aparece na parede.</p><div class="o7-frames">${frameCards()}</div></section>
      <section class="pt-shop-sec"><h3>Móveis e enfeites</h3><div class="pt-filt" role="group" aria-label="Tipo de enfeite">${CAT7.map(([k,l])=>`<button type="button" class="pt-chip${cat===k?' on':''}" aria-pressed="${cat===k}" data-cat="${k}">${l}</button>`).join('')}</div>
        ${SLOT7[cat]?'<p class="sub">Só um por vez neste tipo.</p>':''}
        <div class="pt-shop">${items.map(([k,m])=>{const own=!!x.mv.own[k],on=!!x.mv.on[k],lock=!own&&(m.excl||m.need);
          return`<article class="pt-item${on?' eq':''}"><canvas class="o7-prev" width="180" height="120" data-mvp="${k}" aria-hidden="true"></canvas><div class="pt-itx"><b>${esc(m.n)}</b><span class="sub">${esc(m.d)}</span></div><button type="button" class="btn small ${own||lock?'':'primary'}" data-mv30="${k}" ${lock?'disabled':''}>${!own?(m.excl?esc(m.excl):m.need?'Complete o conjunto':`Comprar · 🪙 ${m.p}`):on?'Guardar':'Colocar no quarto'}</button></article>`}).join('')}</div></section></div>`;
    const cv=$('x30room');
    const loop=now=>{if(!MG.open||!cv||!cv.isConnected){PS30.raf=0;return}roomCanvas30(cv,PET,now/1000,{mood:moodOf20()});PS30.raf=requestAnimationFrame(loop)};
    if(SPR.ok)PS30.raf=requestAnimationFrame(loop);else setTimeout(()=>{if(cv.isConnected)PS30.raf=requestAnimationFrame(loop)},400);
    $$('[data-mvp]',body).forEach(c=>preview(c,c.dataset.mvp));
    $$('[data-cat]',body).forEach(b=>b.onclick=()=>{cat=b.dataset.cat;petRender20();document.querySelector(`[data-cat="${cat}"]`)?.focus()});
    $$('[data-ph]',body).forEach(i=>i.onchange=()=>{const f=i.files&&i.files[0],n=+i.dataset.ph;i.value='';pickPhoto(n,f)});
    $$('[data-phx]',body).forEach(b=>b.onclick=async()=>{await setPhoto(+b.dataset.phx,'');toast('Foto retirada.');petRender20()});
    $$('[data-mv30]',body).forEach(b=>b.onclick=async()=>{const k=b.dataset.mv30,m=MV30[k];let msg='',bought=false;
      await petTx20(()=>{const x=x30();
        if(!x.mv.own[k]){if(m.excl||m.need)return false;if(PET.coins<m.p){msg=`🪙 Faltam ${m.p-PET.coins} Óbolos para ${m.n}.`;return false}PET.coins-=m.p;x.mv.own[k]=1;bought=true}
        else if(x.mv.on[k]){delete x.mv.on[k];return}
        if(SLOT7[m.cat])Object.keys(x.mv.on).forEach(o=>{if(MV30[o]?.cat===m.cat)delete x.mv.on[o]});
        x.mv.on[k]=1;
      });
      if(msg){toast(msg);fx5('error');return}
      if(bought){fx5('buy20');toast(`🪑 ${m.n} já está no quarto.`);petReact20('party',1800)}
      try{T3.o7Check?.()}catch(e){}
      if(PS20.tab==='deco'){petRender20();document.querySelector(`[data-mv30="${k}"]`)?.focus()}
    });
  };
  T3.quarto={frames:FRAMES,cats:CAT7,drawItem,preview,localPhoto,myPhotos,setPhoto,pickPhoto,backgrounds:Object.keys(BG7)};
})();
