/* Lojas da Vila por dentro (Padaria, Spa e Boutique): cenário pintado, o Perseus no meio dele e uma
   cena para cada compra. Só visual e som: preço, efeito e saldo continuam no js/60zq.
   Arte: tools/vila/lojas.py (mesmo pacote da praça). Sem ela, a loja fica como lista simples. */
(function(){
  'use strict';
  if(!window.T3||T3.vilaLoja)return;
  const TAU=Math.PI*2,W=640,H=380,CHAO=326,CX=320,PE=346,ESC=1.75;
  const C=()=>T3.vilaCena;
  const ready=()=>!!(C()&&C().ready());
  const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const suave=p=>p*p*(3-2*p);
  const url=n=>C().P.img(n).src;
  /* ícone pintado no lugar do emoji; sem arte, devolve o emoji */
  const icone=(k,emoji)=>ready()?'<img class="vl-ic" src="'+url('ic_'+k)+'" alt="">':'<span class="vl-gi" aria-hidden="true">'+emoji+'</span>';
  const toca=(n,o)=>{try{C().toca(n,o)}catch(e){}};

  /* ação em cena: {k, t0}. Fica no módulo porque o painel é redesenhado a cada compra */
  let ACAO=null;
  const DUR={racao:2.6,peixe:2.6,cafe:2.4,bolo:2.6,leite:2.4,escova:2.4,espuma:3,spa:3.4,rede:3.4,futon:3.8,novelo:2.8,pena:2.8};
  const BEBE=['cafe','leite'],COMIDA=['racao','peixe','cafe','bolo','leite'];
  const MIGALHA={racao:'#b87a40',peixe:'#9fd4ff',cafe:'#7a4a2a',bolo:'#ff9ab8',leite:'#f2f8ff'};

  /* sons marcados no tempo da cena, uma vez cada */
  function roteiro(k){
    if(COMIDA.includes(k))return(BEBE.includes(k)?[[.6,'gole'],[1.05,'gole'],[1.5,'gole']]:[[.62,'mordida0'],[1.02,'mordida1'],[1.42,'mordida2']]).concat([[1.9,'ronron']]);
    return{escova:[[.05,'escova'],[.7,'escova'],[1.35,'escova'],[1.9,'brilho']],espuma:[[.1,'splash'],[.5,'bolhas'],[1.4,'bolhas'],[2.4,'brilho']],
      spa:[[.1,'splash'],[.5,'bolhas'],[1.4,'harpa'],[2.2,'bolhas'],[2.8,'brilho']],rede:[[.2,'harpa'],[1,'ronco'],[2.3,'ronco']],
      futon:[[.2,'harpa'],[1,'ronco'],[2.2,'ronco'],[3.2,'brilho']],novelo:[[.1,'guizo'],[.9,'guizo'],[1.7,'guizo']],pena:[[.1,'pluma'],[.9,'pluma'],[1.7,'pluma'],[2.3,'ronron']]}[k]||[];
  }
  function acao(k){if(!DUR[k])return;ACAO={k,t0:performance.now(),sons:roteiro(k),i:0}}

  function estrela(x,px,py,r,cor){x.fillStyle=cor;x.beginPath();for(let i=0;i<8;i++){const a=i*TAU/8,d=i%2?r*.3:r;x.lineTo(px+Math.cos(a)*d,py+Math.sin(a)*d)}x.closePath();x.fill()}
  function coracao(x,px,py,s,a){x.save();x.globalAlpha=a;x.fillStyle='#ff5f8d';x.translate(px,py);x.scale(s,s);x.beginPath();x.moveTo(0,5);x.bezierCurveTo(-12,-4,-6,-13,0,-6);x.bezierCurveTo(6,-13,12,-4,0,5);x.fill();x.restore()}
  function brilho(x,px,py,r,cor,a){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba('+cor+','+a+')');g.addColorStop(1,'rgba('+cor+',0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}
  function sombraOval(x,px,py,rx){x.fillStyle='rgba(20,10,30,.34)';x.beginPath();x.ellipse(px,py,rx,rx*.2,0,0,TAU);x.fill()}
  /* ícone desenhado na cena, centrado no ponto */
  function sprite(x,k,px,py,s,giro){const i=C().P.img('ic_'+k);if(!i.complete||!i.naturalWidth)return;const w=i.naturalWidth/1.5*s,h=i.naturalHeight/1.5*s;x.save();x.translate(px,py);x.rotate(giro||0);x.drawImage(i,-w/2,-h/2,w,h);x.restore()}

  /* o que se mexe no cenário, mesmo sem compra */
  function vida(x,loja,t){
    x.save();x.globalCompositeOperation='lighter';
    const tremula=a=>.75+.25*Math.sin(t*9+a)*Math.sin(t*5.3+a*2);
    if(loja==='padaria'){brilho(x,88,241,96,'255,140,40',.28*tremula(1));[170,390].forEach(a=>brilho(x,a,100,70,'255,215,130',.16))}
    if(loja==='spa'){[198,216,446,618].forEach((a,i)=>brilho(x,a,270-(i===3?6:0),34,'255,190,90',.3*tremula(i*2.1)))}
    if(loja==='boutique'){brilho(x,314,94,96,'255,215,130',.17)}
    x.restore();
    if(loja==='padaria')fumaca(x,t,88,178,'255,236,214',.16);
    if(loja==='spa'){fumaca(x,t,90,196,'255,255,255',.22);fumaca(x,t+1.7,122,200,'255,255,255',.18)}
    if(loja==='boutique'){const p=(t*.45)%1.6;if(p<1){estrela(x,240+p*36,96+p*46,7*Math.sin(p*Math.PI),'rgba(255,255,255,.85)')}}
  }
  function fumaca(x,t,px,py,cor,a){
    for(let i=0;i<5;i++){const p=(t*.22+i*.2)%1,r=7+p*18;brilho(x,px+Math.sin(p*6+i*2+t)*9,py-p*90,r,cor,a*Math.sin(p*Math.PI))}
  }

  /* como o Perseus fica em cada cena */
  function pose(k,e){
    const q={dx:0,dy:0,sx:1,sy:1,dir:'down'};
    if(COMIDA.includes(k)){
      if(e>.55&&e<1.7){const m=Math.abs(Math.sin((e-.55)*Math.PI/.4));q.sy=1-m*.07;q.sx=1+m*.06}
      if(e>1.85){const p=clamp((e-1.85)/.5,0,1);q.dy=-Math.sin(p*Math.PI)*22}
    }else if(k==='escova'){q.sx=1+Math.sin(e*9)*.025;q.dx=Math.sin(e*9)*3}
    else if(k==='espuma'||k==='spa'){if(e>DUR[k]-.7){q.dx=Math.sin(e*46)*5*(DUR[k]-e)}else q.sy=1+Math.sin(e*5)*.02}
    else if(k==='rede'||k==='futon'){const d=clamp(e/.5,0,1)*clamp((DUR[k]-e)/.4,0,1);q.sy=1-.2*d+Math.sin(e*2.6)*.025*d;q.sx=1+.14*d}
    else if(k==='novelo'){q.dx=Math.sin(e*2.3)*66;q.dy=-Math.abs(Math.sin(e*4.6))*18;q.dir=Math.cos(e*2.3)<0?'left':'right'}
    else if(k==='pena'){const p=(e%.9)/.9;q.dy=-Math.sin(clamp((p-.25)/.6,0,1)*Math.PI)*34;q.sy=p<.25?1-p*.5:1}
    return q;
  }

  /* efeitos por cima do boneco */
  function efeitos(x,k,e){
    const boca=PE-94;
    if(COMIDA.includes(k)){
      if(e<.6){const p=suave(e/.6);sprite(x,k,534-(534-CX)*p,232+(boca+18-232)*p-Math.sin(p*Math.PI)*90,1.1-.35*p,p*(BEBE.includes(k)?.3:6.28))}
      else if(e<1.75){const p=(e-.6)/1.15;sprite(x,k,CX,boca+44,.75*(1-p*.85),BEBE.includes(k)?-.5*Math.sin(p*9):0)}
      for(let m=0;m<3;m++){const a=e-.64-m*.4;if(a<0||a>.5)continue;
        for(let i=0;i<7;i++){const an=i*.9+m,v=40+i*9;x.fillStyle=MIGALHA[k];x.globalAlpha=1-a*2;x.beginPath();x.arc(CX+Math.cos(an)*v*a*1.6,boca+30-Math.abs(Math.sin(an))*v*a+260*a*a,3.4,0,TAU);x.fill()}x.globalAlpha=1}
      if(e>1.85)for(let i=0;i<5;i++){const a=clamp((e-1.85-i*.09)/.7,0,1);if(a>0)coracao(x,CX+(i-2)*30,boca-20-a*66-(i%2)*14,1.2+(i%2)*.4,Math.sin(a*Math.PI))}
    }else if(k==='escova'){
      if(e<2){const p=(e%.65)/.65;sprite(x,'escova',CX-52+p*104,boca-18+Math.sin(p*Math.PI)*-18+Math.floor(e/.65)*30,.9,-.5+p)}
      for(let i=0;i<10;i++){const a=(e*1.4+i*.1)%1;if(e>.3)estrela(x,CX+Math.cos(i*2.4)*(46+a*30),boca+14+Math.sin(i*3.7)*46,6*Math.sin(a*Math.PI),i%2?'#fff2a8':'#fff')}
    }else if(k==='espuma'||k==='spa'){
      const n=k==='spa'?34:24,f=clamp(e/.5,0,1)*clamp((DUR[k]-.5-e)/.4,0,1);
      for(let i=0;i<n;i++){const a=i*2.4,lado=Math.cos(a)*(20+(i%5)*13),alto=(i%7)*13,sobe=((e*.5+i*.137)%1),solta=i%4===0;
        const px=CX+lado+(solta?Math.sin(e*3+i)*8:0),py=PE-14-alto-(solta?sobe*120:Math.sin(e*5+i)*2),r=(6+(i%5)*2.4)*(solta?1-sobe*.5:f);
        if(r<=.5||(solta&&e>DUR[k]-.5))continue;
        x.fillStyle=solta?'rgba(220,244,255,.55)':'rgba(248,252,255,.94)';x.beginPath();x.arc(px,py,r,0,TAU);x.fill();
        x.strokeStyle='rgba(140,190,230,.8)';x.lineWidth=1.4;x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(px-r*.35,py-r*.35,r*.25,0,TAU);x.fill()}
      if(k==='spa')for(let i=0;i<12;i++){const a=(e*.35+i*.083)%1;x.save();x.translate(CX+Math.sin(i*5+e)*30+(i-6)*22,40+a*300);x.rotate(a*8+i);x.globalAlpha=Math.sin(a*Math.PI);x.fillStyle='#ff9ec4';x.beginPath();x.ellipse(0,0,7,4,0,0,TAU);x.fill();x.restore()}
      if(e>DUR[k]-.7)for(let i=0;i<14;i++){const a=(e-(DUR[k]-.7))/.7,an=i*.45;estrela(x,CX+Math.cos(an)*(40+a*70),boca+20+Math.sin(an)*(40+a*50),7*(1-a),i%2?'#bfe9ff':'#fff')}
    }else if(k==='rede'||k==='futon'){
      for(let i=0;i<4;i++){const a=(e-.5-i*.45)/1.4;if(a<0||a>1)continue;x.globalAlpha=Math.sin(a*Math.PI);x.fillStyle='#fff';x.strokeStyle='#332a66';x.lineWidth=4;x.font='900 '+(18+a*22)+'px system-ui,sans-serif';x.textAlign='center';
        const px=CX+50+a*46+Math.sin(a*7)*9,py=boca-a*90;x.strokeText('z',px,py);x.fillText('z',px,py)}x.globalAlpha=1;
      if(k==='futon'&&e>3)for(let i=0;i<12;i++){const a=(e-3)/.8,an=i*.52;estrela(x,CX+Math.cos(an)*(50+a*60),boca+30+Math.sin(an)*(40+a*40),8*(1-a),'#ffe27a')}
    }else if(k==='novelo'){
      const px=CX+Math.sin(e*2.3+.75)*150;sombraOval(x,px,PE+2,26);x.strokeStyle='#d94f72';x.lineWidth=3;x.beginPath();x.moveTo(px,PE-6);
      for(let i=1;i<8;i++){const q=CX+Math.sin((e-i*.09)*2.3+.75)*150;x.lineTo(q,PE+Math.sin(i*1.7)*5)}x.stroke();sprite(x,'novelo',px,PE-24,.8,px/22);
    }else if(k==='pena'){
      const px=CX+Math.sin(e*4.4)*92,py=boca-74+Math.cos(e*7)*18;x.strokeStyle='#6b4a34';x.lineWidth=3;x.beginPath();x.moveTo(CX+150+Math.sin(e*4.4)*10,24);x.quadraticCurveTo(px+60,py-50,px,py);x.stroke();
      sprite(x,'pena',px,py,.95,Math.sin(e*4.4)*.6+2.4);
      const a=(e%.9)/.9;if(a>.55)for(let i=0;i<6;i++)estrela(x,px+Math.cos(i)*a*30,py+Math.sin(i)*a*30,5*(1-a)*2,'#fff2a8');
    }
  }

  /* o laço do cenário: um por canvas; para sozinho quando o painel fecha */
  let vivos=0,R=null,LACO=null;
  const radio=()=>R||(R=C().radio&&C().P.radio());
  function ambiente(loja){try{const r=radio();if(LACO&&LACO!==loja)r.laco('loja_'+LACO,0);LACO=loja;r.laco('loja_'+loja,.48)}catch(e){console.warn('[vila] som',e)}}
  function cala(){if(R){try{R.cala()}catch(e){}}LACO=null}

  function monta(cv,loja,eq,gato){
    const x=cv.getContext('2d'),red=quieto(),bicho={dir:'down',moving:false,phase:0,eq,born:0},nasce=performance.now();
    let antes=0,ultimoAm=0,entrou=false;vivos++;
    const solta=()=>{vivos--;setTimeout(()=>{if(vivos<=0)cala()},60)};
    const quadro=now=>{
      if(!cv.isConnected&&entrou){solta();return}
      entrou=true;
      if(!red)requestAnimationFrame(quadro);
      if(now-antes<30)return;antes=now;
      const parada=!!cv.closest('.off');
      if(!parada&&now-ultimoAm>500){ultimoAm=now;ambiente(loja)}
      if(parada)return;
      const t=(now-nasce)/1000;
      let k=null,e=0;
      if(ACAO){e=(now-ACAO.t0)/1000;while(ACAO.i<ACAO.sons.length&&ACAO.sons[ACAO.i][0]<=e){const n=ACAO.sons[ACAO.i++][1];toca(n,{g:.75,taxa:.95+Math.random()*.1})}
        if(e<DUR[ACAO.k])k=ACAO.k;else ACAO=null}
      x.setTransform(cv.width/W,0,0,cv.height/H,0,0);x.clearRect(0,0,W,H);
      const fundo=C().P.img('loja_'+loja);if(fundo.complete&&fundo.naturalWidth)x.drawImage(fundo,0,0,W,H);
      vida(x,loja,red?0:t);
      const q=k&&!red?pose(k,e):{dx:0,dy:0,sx:1,sy:1,dir:'down'};
      const noite=k==='rede'||k==='futon';
      if(noite){const d=clamp(e/.5,0,1)*clamp((DUR[k]-e)/.5,0,1);x.fillStyle='rgba(18,14,60,'+.5*d+')';x.fillRect(0,0,W,H)}
      if(k==='rede'||k==='futon')sprite(x,k,CX,PE-8,2.1);
      sombraOval(x,CX+q.dx,PE+4,62*(1+q.dy/120));
      bicho.dir=q.dir;bicho.moving=(k==='novelo');bicho.phase=bicho.moving?t*11:0;
      x.save();x.translate(CX+q.dx,PE+q.dy);x.scale(ESC*q.sx,ESC*q.sy);gato(x,0,0,bicho,red);x.restore();
      if(k){if(red){sprite(x,k,CX+110,PE-140,1.2);coracao(x,CX+62,PE-150,2,1)}else efeitos(x,k,e)}
      const v=x.createRadialGradient(W/2,H*.6,H*.3,W/2,H*.6,W*.68);v.addColorStop(0,'rgba(30,10,40,0)');v.addColorStop(1,'rgba(30,10,40,.42)');x.fillStyle=v;x.fillRect(0,0,W,H);
    };
    quadro(performance.now());
    if(red){let n=0;const de_novo=()=>{if(!cv.isConnected){solta();return}antes=0;quadro(performance.now());n++;setTimeout(de_novo,n<6?200:700)};setTimeout(de_novo,120)}
  }

  const palco=(loja,alt)=>ready()?'<canvas class="vl-cena" width="'+W+'" height="'+H+'" data-cena="'+loja+'" role="img" aria-label="'+alt+'"></canvas>':'';
  const entra=loja=>{ACAO=null;toca('sino',{g:.7})};

  T3.vilaLoja={ready,icone,palco,monta,acao,entra,cala,estado:()=>({acao:ACAO&&ACAO.k,vivos})};
})();
