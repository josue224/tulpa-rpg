/* ==========================================================================
   TULPA RPG · Portal vivo
   Carrega ANTES de js/61-init.js. IIFE, sem globais.
   - Capa: telhado à noite em camadas (assets/site, tools/site/arte.py). Cada
     letra do nome ou e-mail manda um pensamento até a forma e acende uma
     janela; o Perseus no telhado reage (fecha os olhos na senha).
   - Nada é gravado, nada vai à rede além das imagens, e a senha nunca é lida
     (só o foco no campo). Parado quando a capa não está à vista; com
     "reduzir movimento" desenha quadros soltos.
   - Lista de campanhas: um selo próprio por campanha e a passagem ao abrir.
   ========================================================================== */
(function(){
  'use strict';
  const ARTE='229cf4071c';
  const $p=id=>document.getElementById(id);
  const portal=$p('portal'),casa=$p('portalHome');
  if(!portal||!casa||$p('pCena'))return;
  const esq=casa.querySelector('.p-esq');
  const parado=matchMedia('(prefers-reduced-motion: reduce)');
  const NOMES={fe:'Fé',nat:'Natureza',inx:'Inexistência',ilu:'Ilusão',ver:'Verdade'};
  const LUZ={fe:'#ffd860',nat:'#60e088',inx:'#b898ff',ilu:'#ff84c4',ver:'#64ccff'};
  const CORES=Object.keys(LUZ);
  /* uma nota por cor: pentatônica, nunca desafina */
  const NOTA={fe:523.25,nat:587.33,inx:659.25,ilu:783.99,ver:880};

  function nota(f,vol=.05,dur=.7){
    if(typeof vol5!=='function'||!vol5()||window.tulpaAbaMuda?.())return;
    const c=actx();if(!c||c.state==='suspended'&&!navigator.userActivation?.isActive)return;
    const t=c.currentTime,g=c.createGain();g.connect(A5.out);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*vol5(),t+.008);g.gain.exponentialRampToValueAtTime(.0004,t+dur);
    [[1,1],[2.01,.28],[3.02,.1]].forEach(([k,v])=>{const o=c.createOscillator(),a=c.createGain();o.type='sine';o.frequency.value=f*k;a.gain.value=v;o.connect(a);a.connect(g);o.start(t);o.stop(t+dur+.02)});
    setTimeout(()=>{try{g.disconnect()}catch(e){}},dur*1000+200);
  }

  /* ---------- cena ---------- */
  const cv=document.createElement('canvas');cv.id='pCena';cv.setAttribute('aria-hidden','true');
  esq.insertBefore(cv,esq.firstChild);
  const x=cv.getContext('2d');
  const IMG={};let cena=null,pedidas=false;
  function carrega(){
    if(pedidas)return;pedidas=true;
    if(typeof sprLoad==='function')sprLoad();
    ['ceu','longe','perto','telhado'].forEach(n=>{const i=new Image();i.onload=()=>{IMG[n]=i;pede()};i.src='assets/site/'+n+'.webp?v='+ARTE});
    fetch('assets/site/cena.json?v='+ARTE).then(r=>r.json()).then(j=>{cena=j;pede()}).catch(()=>{});
  }
  let W=0,H=0,dpr=1,k=1,ox=0,oy=0,base=0,alvo={x:0,y:0},gato={x:0,y:0,s:96},apertado=false;
  function mede(){
    const r=esq.getBoundingClientRect();if(!r.width||!r.height)return false;
    W=r.width;H=r.height;dpr=Math.min(devicePixelRatio||1,1.5);
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    apertado=W<600;
    const chave=esq.querySelector('.p-chave');
    base=chave?chave.getBoundingClientRect().top-r.top:H;
    const pw=cena?cena.w:1600,ph=cena?cena.h:1000;
    k=Math.max(W/pw,H/ph);ox=(W-pw*k)/2;oy=H-ph*k;
    const f=$p('pForma').getBoundingClientRect();alvo={x:f.left-r.left+f.width/2,y:f.top-r.top+f.height/2};
    const e=apertado?.46:Math.min(1,Math.max(.62,W/1000));
    gato={s:apertado?58:112*e,tw:360*e,th:220*e};
    gato.tx=W-gato.tw-(apertado?4:24);gato.ty=base-gato.th*(apertado?.66:.7);
    gato.x=gato.tx+gato.tw*.4;gato.y=gato.ty+gato.th*(104/220);
    botao.style.cssText='left:'+(gato.x-gato.s/2)+'px;top:'+(gato.y-gato.s)+'px;width:'+gato.s+'px;height:'+gato.s+'px';
    return true;
  }

  /* o Perseus é um botão de verdade por cima do desenho */
  const botao=document.createElement('button');
  botao.type='button';botao.id='pGato';botao.setAttribute('aria-label','Fazer carinho no Perseus');
  esq.appendChild(botao);

  /* ---------- o que o Perseus sente ---------- */
  let humor='normal',ate=0,pulo=0,foco='';
  const reage=(m,ms=1500)=>{humor=m;ate=performance.now()+ms;pede()};
  function moodAgora(t){
    if(document.body.classList.contains('p-abrindo'))return'party';
    const m=$p('pMsg');
    if(t<ate)return humor;
    if(foco==='senha')return $p('tulpaAuthPassword').type==='password'?'sleep':'surprise';
    if(m&&!m.hidden)return m.classList.contains('ok')?'happy':'sad';
    return'normal';
  }
  botao.addEventListener('click',()=>{
    pulo=performance.now();reage('love',1900);nota(NOTA.ilu,.06);setTimeout(()=>nota(NOTA.fe,.05),110);
    try{T3.perseusVoz?.humor('love')}catch(e){}
    for(let i=0;i<6;i++)brasas.push({x:gato.x+(Math.random()-.5)*gato.s*.6,y:gato.y-gato.s*.6,vx:(Math.random()-.5)*30,vy:-34-Math.random()*30,v:1,c:LUZ.ilu,r:2.4});
  });

  /* ---------- pensamentos, brasas, ondas ---------- */
  const voos=[],brasas=[],ondas=[],riscos=[];
  let acesas=0,prox=0;
  const tintas=()=>{const l=[...$p('pFormaTintas').textContent.matchAll(/Fé|Natureza|Inexistência|Ilusão|Verdade/g)].map(m=>CORES.find(c=>NOMES[c]===m[0]));return l.length?l:CORES};
  function pensa(campo){
    const r=esq.getBoundingClientRect(),c=campo.getBoundingClientRect(),n=campo.value.length;
    const cor=tintas()[n%tintas().length];
    /* sai de onde se escreve: aproxima a posição do cursor pela quantidade de letras */
    const de={x:c.left-r.left+Math.min(c.width-20,16+n*8),y:c.top-r.top+c.height/2};
    if(!parado.matches&&voos.length<24)voos.push({de,m:{x:(de.x+alvo.x)/2,y:Math.min(de.y,alvo.y)-90-Math.random()*90},t:0,c:cor});
    nota(NOTA[cor],.035,.5);
  }
  const campos=$p('loginFields');
  campos.addEventListener('input',e=>{
    const c=e.target;if(c.id!=='tulpaAuthEmail'&&c.id!=='tulpaAuthName')return;
    const nome=$p('tulpaAuthName');
    const n=($p('tulpaAuthEmail').value.length)+(nome.closest('[hidden]')?0:nome.value.length);
    if(n>acesas){pensa(c);reage('happy',700)}
    acesas=n;pede();
  });
  campos.addEventListener('focusin',e=>{foco=e.target.id==='tulpaAuthPassword'?'senha':'';pede()});
  campos.addEventListener('focusout',e=>{if(e.target.id==='tulpaAuthPassword'){foco='';pede()}});
  $p('pVerSenha').addEventListener('click',()=>{if($p('tulpaAuthPassword').type==='text'){foco='senha';reage('surprise',1200)}else pede()});

  /* a chave das cores é um instrumento: cada cor manda uma onda pelo céu */
  esq.querySelector('.p-chave').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const li=b.parentElement,c=li.dataset.c,r=esq.getBoundingClientRect(),q=b.getBoundingClientRect();
    const cor=c?LUZ[c]:getComputedStyle(li).getPropertyValue('--t').trim();
    ondas.push({x:q.left-r.left+q.width/2,y:q.top-r.top,t:0,c:cor});
    const i=[...li.parentElement.children].indexOf(li);
    nota([523.25,587.33,659.25,783.99,880,392,440,329.63][i],.07,1.1);
    li.classList.remove('toca');void li.offsetWidth;li.classList.add('toca');
    reage('surprise',600);
  });

  /* ---------- laço ---------- */
  let raf=0,antes=0,mx=0,my=0,alisa={x:0,y:0};
  const avista=()=>!document.hidden&&!casa.classList.contains('hide')&&casa.offsetParent!==null;
  function pede(){if(!raf&&avista())raf=requestAnimationFrame(quadro)}
  addEventListener('pointermove',e=>{if(!avista())return;mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});

  function camada(img,par,py){if(img)x.drawImage(img,ox-alisa.x*par,oy-alisa.y*py,cena?cena.w*k:W,cena?cena.h*k:H)}
  function ponto(px,py,r,c,a){x.globalAlpha=a;x.fillStyle=c;x.beginPath();x.arc(px,py,r,0,7);x.fill()}
  function quadro(agora){
    raf=0;
    if(!avista())return;
    const quieto=parado.matches;
    /* 30 quadros bastam para uma cena calma */
    if(!quieto&&agora-antes<31){raf=requestAnimationFrame(quadro);return}
    const dt=Math.min(.06,(agora-antes)/1000||.033);antes=agora;
    const t=quieto?0:agora/1000;
    if(!W&&!mede())return;
    alisa.x+=((quieto?0:mx)*2-alisa.x)*.08;alisa.y+=((quieto?0:my)*2-alisa.y)*.08;
    x.setTransform(dpr,0,0,dpr,0,0);x.globalAlpha=1;
    x.fillStyle='#0d0b26';x.fillRect(0,0,W,H);
    camada(IMG.ceu,3,2);
    if(cena){
      /* estrelas que piscam e, de vez em quando, uma cadente */
      for(let i=0;i<34;i++){const sx=(i*263%1000)/1000*W,sy=(i*419%997)/997*H*.45;
        ponto(sx-alisa.x*3,sy,1.1,'#f4ecff',.25+.6*Math.max(0,Math.sin(t*(.6+i%5*.23)+i)))}
      if(!quieto&&t>prox){if(prox)riscos.push({x:Math.random()*W*.7,y:20+Math.random()*H*.2,t:0});prox=t+6+Math.random()*9}
      const lx=ox+cena.lua[0]*k-alisa.x*3,ly=oy+cena.lua[1]*k-alisa.y*2,halo=x.createRadialGradient(lx,ly,50*k,lx,ly,190*k);
      halo.addColorStop(0,'rgba(255,220,180,'+(.16+.05*Math.sin(t*.7))+')');halo.addColorStop(1,'rgba(255,220,180,0)');
      x.globalAlpha=1;x.fillStyle=halo;x.fillRect(lx-190*k,ly-190*k,380*k,380*k);
    }
    for(let i=riscos.length-1;i>=0;i--){const r=riscos[i];r.t+=dt*1.4;
      if(r.t>1){riscos.splice(i,1);continue}
      const px=r.x+r.t*260,py=r.y+r.t*110,g=x.createLinearGradient(px-70,py-30,px,py);
      g.addColorStop(0,'rgba(255,240,255,0)');g.addColorStop(1,'rgba(255,240,255,'+Math.sin(r.t*Math.PI)+')');
      x.globalAlpha=1;x.strokeStyle=g;x.lineWidth=1.6;x.beginPath();x.moveTo(px-70,py-30);x.lineTo(px,py);x.stroke();
    }
    camada(IMG.longe,7,3);
    camada(IMG.perto,16,5);
    if(cena){
      const cores=tintas(),n=Math.min(cena.janelas.length,acesas*3);
      for(let i=0;i<n;i++){const j=cena.janelas[i],c=LUZ[cores[i%cores.length]];
        const px=ox+j[0]*k-alisa.x*16,py=oy+j[1]*k-alisa.y*5;
        x.globalAlpha=.22;x.fillStyle=c;x.fillRect(px-4*k,py-4*k,16*k,21*k);
        x.globalAlpha=.95;x.fillRect(px,py,8*k,13*k);}
    }
    /* brasas das cinco cores subindo da cidade */
    if(!quieto&&brasas.length<26&&Math.random()<.18){const c=CORES[brasas.length%5];
      brasas.push({x:Math.random()*W,y:base,vx:(Math.random()-.5)*8,vy:-12-Math.random()*20,v:1,c:LUZ[c],r:1+Math.random()*1.4})}
    for(let i=brasas.length-1;i>=0;i--){const b=brasas[i];b.x+=(b.vx+Math.sin(t+i)*6)*dt;b.y+=b.vy*dt;b.v-=dt*.14;
      if(b.v<=0){brasas.splice(i,1);continue}
      ponto(b.x,b.y,b.r*2.6,b.c,b.v*.12);ponto(b.x,b.y,b.r,b.c,b.v*.8)}
    /* telhado e Perseus */
    x.globalAlpha=1;
    if(IMG.telhado)x.drawImage(IMG.telhado,gato.tx,gato.ty,gato.tw,gato.th);
    const im=typeof petImg20==='function'?petImg20({},null):null;
    if(im&&IMG.telhado){
      const m=moodAgora(agora),p=(agora-pulo)/420,salto=!quieto&&p<1?Math.sin(p*Math.PI)*gato.s*.28:0;
      const ar=!quieto&&p<1?1+Math.sin(p*Math.PI*2)*.07:1+Math.sin(t*1.8)*.012;
      x.globalAlpha=.4;x.fillStyle='#07040f';x.beginPath();x.ellipse(gato.x,gato.y-gato.s*.03,gato.s*.34*(1-salto/gato.s),gato.s*.055,0,0,7);x.fill();x.globalAlpha=1;
      x.save();x.translate(gato.x,gato.y-salto);x.scale(2-ar,ar);
      const a=idleAnim20(t,m,1.7);
      drawCat20(x,im,gato.s,{mood:m,t,tail:a.tail,ear:a.ear,peek:a.peek&&foco!=='senha'});
      x.restore();
    }else if(!im)setTimeout(pede,400);
    /* pensamentos a caminho da forma */
    for(let i=voos.length-1;i>=0;i--){const v=voos[i];v.t+=dt*1.25;
      if(v.t>=1){voos.splice(i,1);ondas.push({x:alvo.x,y:alvo.y,t:0,c:LUZ[v.c],pq:1});continue}
      for(let s=0;s<6;s++){const u=Math.max(0,v.t-s*.028),a=1-u;
        const px=a*a*v.de.x+2*a*u*v.m.x+u*u*alvo.x,py=a*a*v.de.y+2*a*u*v.m.y+u*u*alvo.y;
        if(!s)ponto(px,py,10,LUZ[v.c],.22);
        ponto(px,py,4.4-s*.6,s?LUZ[v.c]:'#fff',.9-s*.14)}}
    for(let i=ondas.length-1;i>=0;i--){const o=ondas[i];o.t+=dt*(o.pq?1.8:.9);
      if(o.t>=1){ondas.splice(i,1);continue}
      x.globalAlpha=(1-o.t)*(o.pq?.5:.8);x.strokeStyle=o.c;x.lineWidth=o.pq?2:5*(1-o.t)+1;
      x.beginPath();x.arc(o.x,o.y,o.pq?20+o.t*110:12+o.t*Math.max(W,H)*.9,0,7);x.stroke()}
    x.globalAlpha=1;
    /* a forma flutua junto com o céu */
    $p('pForma').style.transform=quieto?'':'translate3d('+(-alisa.x*6).toFixed(1)+'px,'+(Math.sin(t*.8)*6-alisa.y*5).toFixed(1)+'px,0)';
    if(!quieto)raf=requestAnimationFrame(quadro);
    else if(agora<ate)setTimeout(pede,ate-agora+20);
  }

  function acorda(){if(!avista()){W=0;return}carrega();W=0;pede()}
  const olha=new MutationObserver(acorda);
  olha.observe(casa,{attributes:true,attributeFilter:['class','hidden']});
  olha.observe(portal,{attributes:true,attributeFilter:['class','style']});
  new MutationObserver(()=>pede()).observe($p('pMsg'),{attributes:true,childList:true});
  if(window.ResizeObserver)new ResizeObserver(()=>{W=0;pede()}).observe(esq);
  addEventListener('visibilitychange',pede);
  parado.addEventListener?.('change',acorda);

  /* ---------- lista de campanhas: selo próprio e passagem ---------- */
  const lista=$p('campaignList');
  function selos(){
    lista.querySelectorAll('.campaign-item:not([data-selo])').forEach(it=>{
      const h=it.querySelector('h3');if(!h)return;
      it.dataset.selo='1';
      const s=document.createElement('span');s.className='cp-selo';s.setAttribute('aria-hidden','true');
      try{s.innerHTML=Forma.texto(h.textContent.trim())}catch(e){return}
      it.insertBefore(s,it.firstChild);
    });
  }
  new MutationObserver(selos).observe(lista,{childList:true,subtree:true});
  selos();
  lista.addEventListener('click',e=>{
    const it=e.target.closest('.campaign-item');
    if(!it||parado.matches||e.target.closest('.cp-cod,.cp-exc,[data-delete]')||/excluir/i.test(e.target.textContent||''))return;
    const d=document.createElement('div');d.className='pv-iris';d.setAttribute('aria-hidden','true');
    const r=it.getBoundingClientRect();
    d.style.setProperty('--x',(e.clientX||r.left+60)+'px');d.style.setProperty('--y',(e.clientY||r.top+r.height/2)+'px');
    d.innerHTML=CORES.map((c,i)=>'<i style="--c:'+LUZ[c]+';--i:'+i+'"></i>').join('');
    document.body.appendChild(d);
    CORES.forEach((c,i)=>setTimeout(()=>nota(NOTA[c],.045,.6),i*70));
    setTimeout(()=>d.remove(),1200);
  },true);

  acorda();
})();
