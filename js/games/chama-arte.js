/* ===================================================================
   CHAMA & ABISMO · arte e som (T3.chamaArte)
   Templos e peças pintados em tools/chama/arte.py, sons em tools/chama/audio.py.
   Só visual e som: nada aqui muda a física, as regras, a rede ou a pontuação.
   Sem as imagens (carregando ou falha) o jogo desenha como antes (js/60s).
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.chamaArte)return;
  const ARTE='9051b88868';
  const TAU=Math.PI*2,W=768,H=576,clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const IMAGENS=['porta_0','porta_0_on','porta_1','porta_1_on','gema_0','gema_1','laje','grade','base'];

  const el=(x,a,b,rx,ry,c,rot=0)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,Math.max(0,rx),Math.max(0,ry),rot,0,TAU);x.fill()};
  function halo(x,a,b,r,cor,f=1){x.save();x.globalCompositeOperation='lighter';x.globalAlpha=f;const g=x.createRadialGradient(a,b,1,a,b,r);g.addColorStop(0,cor);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2);x.restore()}

  function cria(li){
    const K=T3.estudio?.pacote('chama',ARTE);if(!K)return null;
    const R=K.radio(),still=!!window.GFX60?.reduced?.();
    IMAGENS.forEach(n=>K.img(n));K.img('bg_'+li);
    ['pulo0','pulo1','pousa','gema0','gema1','alavanca','botao','portao','porta','morte_F','morte_W','morte_T','vitoria','l_templo','l_fogo','l_agua'].forEach(n=>R.pega(n));
    const pronta=n=>K.pronta(K.img(n));
    const P=[];                     /* partículas do cenário, em coordenadas do mundo */
    const H_=[0,1].map(()=>({g:true,vy:0,sq:0,anda:0,pisca:1+Math.random()*3,rastro:0}));
    const ang=[];                   /* braço das alavancas */
    let ant=null,rel=0,acaba=false;

    function solta(n,o){if(P.length<220)P.push({x:0,y:0,vx:0,vy:0,g:0,v:0,d:.6,r:2,c:'#fff',...o,t:0,k:n})}
    function particulas(x,dt){
      for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>=p.d){P.splice(i,1);continue}
        p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const a=1-p.t/p.d;
        x.globalAlpha=a;
        if(p.k==='anel'){x.strokeStyle=p.c;x.lineWidth=2.4*a;x.beginPath();x.arc(p.x,p.y,p.r+(1-a)*18,0,TAU);x.stroke()}
        else if(p.k==='luz'){x.save();x.globalCompositeOperation='lighter';el(x,p.x,p.y,p.r*(.4+a),p.r*(.4+a),p.c);x.restore()}
        else el(x,p.x,p.y,p.r*(.5+a*.5),p.r*(.5+a*.5),p.c);
      }
      x.globalAlpha=1;
    }

    /* ---------- peças ---------- */
    function fundo(x){if(!pronta('bg_'+li))return false;x.drawImage(K.img('bg_'+li),0,0,W,H);return true}
    function porta(x,X,Y,i,on,t){
      const n='porta_'+i+(on?'_on':'');if(!pronta(n))return false;
      if(on)halo(x,X+16,Y+40,62,i?'rgba(157,123,255,.65)':'rgba(255,154,46,.65)',.8+(still?0:Math.sin(t*5)*.2));
      x.drawImage(K.img(n),X-8,Y-8,48,74);
      if(on&&!still&&Math.random()<.14)solta('luz',{x:X+6+Math.random()*20,y:Y+60,vy:-30-Math.random()*20,d:1,r:1.6,c:i?'#c9b4ff':'#ffd36b'});
      return true;
    }
    function gema(x,i,X,Y,t,k){
      if(!pronta('gema_'+i))return false;
      const gira=still?1:.72+.28*Math.abs(Math.cos(t*2.2+k));
      halo(x,X,Y,21,i?'rgba(157,123,255,.55)':'rgba(255,154,46,.55)',.75+(still?0:Math.sin(t*3+k)*.25));
      x.save();x.translate(X,Y);x.scale(gira,1);x.drawImage(K.img('gema_'+i),-12,-12,24,24);x.restore();
      const f=(t*.6+k*.37)%1;
      if(!still&&f<.16){const s=Math.sin(f/.16*Math.PI)*5;x.strokeStyle='#fff';x.lineWidth=1.3;x.beginPath();x.moveTo(X-5-s,Y-5);x.lineTo(X-5+s,Y-5);x.moveTo(X-5,Y-5-s);x.lineTo(X-5,Y-5+s);x.stroke()}
      return true;
    }
    function alavanca(x,X,Y,d,on,col,i){
      if(!pronta('base'))return false;
      const alvo=(on?d:-d)*.62;ang[i]=ang[i]===undefined||still?alvo:ang[i]+(alvo-ang[i])*.22;
      const px=X+Math.sin(ang[i])*18,py=Y-6-Math.cos(ang[i])*18;
      x.lineCap='round';x.strokeStyle='#1a1224';x.lineWidth=5.5;x.beginPath();x.moveTo(X,Y-6);x.lineTo(px,py);x.stroke();x.strokeStyle='#d8d0e0';x.lineWidth=3;x.stroke();
      halo(x,px,py,13,col,.45);el(x,px,py,5,5,col);el(x,px-1.6,py-1.8,1.6,1.6,'#fff');
      x.drawImage(K.img('base'),X-15,Y-12,30,17);
      return true;
    }
    function botao(x,X,Y,h,col){
      if(!pronta('base'))return false;
      x.fillStyle=col;x.beginPath();x.roundRect(X+5,Y-h-3,22,h+2,[7,7,1,1]);x.fill();
      x.fillStyle='rgba(255,255,255,.45)';x.fillRect(X+9,Y-h-1,14,2);
      x.strokeStyle='rgba(8,4,14,.8)';x.lineWidth=1.2;x.beginPath();x.roundRect(X+5,Y-h-3,22,h+2,[7,7,1,1]);x.stroke();
      x.drawImage(K.img('base'),X,Y-9,32,14);
      return true;
    }
    /* plataforma: as pontas ficam inteiras e o meio estica */
    function laje(x,p,w,col){
      if(!pronta('laje'))return false;
      const i=K.img('laje'),e=i.naturalWidth/96,b=12;
      x.fillStyle='rgba(0,0,0,.3)';x.fillRect(p.x+4,p.y+14,w-8,5);
      x.drawImage(i,0,0,b*e,24*e,p.x,p.y-8,b,24);x.drawImage(i,b*e,0,(96-2*b)*e,24*e,p.x+b,p.y-8,w-2*b,24);x.drawImage(i,(96-b)*e,0,b*e,24*e,p.x+w-b,p.y-8,b,24);
      x.fillStyle=col;x.globalAlpha=.9;x.fillRect(p.x+9,p.y,w-18,2.4);x.globalAlpha=1;
      return true;
    }
    function portao(x,q,col){
      if(!pronta('grade'))return false;
      const i=K.img('grade');
      x.save();x.beginPath();x.rect(q.x,q.y,q.w,q.h);x.clip();
      x.fillStyle='rgba(10,6,18,.45)';x.fillRect(q.x,q.y,q.w,q.h);
      /* a grade sobe junto com a borda de baixo, como se entrasse na pedra */
      for(let y=q.y+q.h-32;y>q.y-32;y-=32)for(let a=q.x;a<q.x+q.w;a+=32)x.drawImage(i,a,y,32,32);
      x.restore();
      halo(x,q.x+q.w/2,q.y+q.h-3,q.w*.8,col,.35);
      x.fillStyle=col;x.fillRect(q.x+2,q.y+q.h-4,q.w-4,4);
      return true;
    }
    /* poças: fogo, água e lodo com brilho, superfície viva e o que sobe delas */
    const POCA={F:['#5a1406','#e8540f','#ffd36b','rgba(255,130,40,.5)'],W:['#06254a','#1e7ad6','#c8ecff','rgba(70,170,255,.4)'],T:['#0b1c06','#3f8a22','#d2ff8a','rgba(120,220,60,.34)']};
    function poca(x,k,c0,c1,r,t){
      const c=POCA[k],X=c0*32,Y=r*32,w=(c1-c0+1)*32,onda=i=>k==='F'?-Math.abs(Math.sin(i*.17+t*5))*3-Math.sin(i*.07-t*3)*1.2:k==='W'?Math.sin(i*.14+t*3)*2+Math.sin(i*.05-t*1.7):Math.sin(i*.08+t*1.3)*1.8;
      x.save();x.globalCompositeOperation='lighter';
      const h=x.createLinearGradient(0,Y-26,0,Y+4);h.addColorStop(0,'rgba(0,0,0,0)');h.addColorStop(1,c[3]);x.fillStyle=h;x.globalAlpha=.55+.15*Math.sin(t*3+c0);x.fillRect(X,Y-26,w,30);x.restore();
      x.save();x.beginPath();x.rect(X,Y-7,w,24);x.clip();
      const g=x.createLinearGradient(0,Y,0,Y+16);g.addColorStop(0,c[1]);g.addColorStop(1,c[0]);
      x.beginPath();x.moveTo(X,Y+17);for(let i=0;i<=w;i+=4)x.lineTo(X+i,Y+3+onda(i+X));x.lineTo(X+w,Y+17);x.closePath();x.fillStyle=g;x.fill();
      x.beginPath();for(let i=0;i<=w;i+=4){const a=Y+3+onda(i+X);i?x.lineTo(X+i,a):x.moveTo(X+i,a)}x.strokeStyle=c[2];x.lineWidth=1.6;x.stroke();
      x.fillStyle=c[2];
      if(k==='F'){for(let i=9;i<w;i+=15){const a=5+4*Math.abs(Math.sin(i*1.7+t*6)),s=Math.sin(t*8+i)*2.4;x.globalAlpha=.9;x.beginPath();x.moveTo(X+i-4,Y+4);x.quadraticCurveTo(X+i-2,Y-a*.4,X+i+s,Y-a);x.quadraticCurveTo(X+i+3,Y-a*.3,X+i+4,Y+4);x.fill()}}
      else if(k==='W'){for(let i=6;i<w;i+=23){const q=X+((i+t*13)%w);x.globalAlpha=.35+.4*Math.abs(Math.sin(t*2+i));x.fillRect(q,Y+6+(i%5),8,1.5)}}
      else{for(let i=10;i<w;i+=19){const q=(t*.6+i*.137)%1;x.globalAlpha=1-q*.6;x.beginPath();x.arc(X+i,Y+13-q*11,1.2+q*2.6,0,TAU);x.fill()}}
      x.restore();
      if(!still&&Math.random()<.012*(c1-c0+1))solta('luz',{x:X+6+Math.random()*(w-12),y:Y+2,vx:(Math.random()-.5)*10,vy:k==='F'?-34-Math.random()*30:-12,d:k==='F'?.9:.7,r:k==='F'?1.4:1.1,c:c[2]});
    }

    /* ---------- os dois ---------- */
    function heroi(x,i,p,t,dt){
      const q=H_[i],X=p.x+10,Y=p.y+28,correndo=p.g&&Math.abs(p.vx)>20,face=p.face<0?-1:1;
      q.sq+=(0-q.sq)*Math.min(1,dt*11);
      q.anda+=correndo?dt*15:0;q.pisca-=dt;if(q.pisca<-.12)q.pisca=2+Math.random()*3;
      const bob=still?0:correndo?-Math.abs(Math.sin(q.anda))*2.4:Math.sin(t*2.6+i*2)*.9;
      let sy=1-q.sq*.28,sx=1+q.sq*.22;
      if(!p.g&&!still){const v=clamp(-p.vy/400,-1,1);sy*=1+Math.abs(v)*.12;sx*=1-Math.abs(v)*.09}
      const claro=i?'#c9b4ff':'#ffd04a',meio=i?'#6a45c9':'#ff7f1e',fundo_=i?'#1d0f45':'#b8300c';
      halo(x,X,Y-16,40,i?'rgba(140,100,255,.5)':'rgba(255,140,40,.5)',.75+(still?0:Math.sin(t*7+i)*.15));
      /* pés */
      for(const s of [-1,1]){const passo=correndo?Math.sin(q.anda+(s>0?Math.PI:0)):0;
        el(x,X+s*5+passo*4.5*face,Y-2.4-Math.max(0,passo*face)*3-(p.g?0:s*face>0?3:0),4.6,3,i?'#160b33':'#7a1c06')}
      x.save();x.translate(X,Y-3+bob);x.scale(sx,sy);
      if(!still)x.rotate(clamp(p.vx/160,-1,1)*(p.g?.09:.13));
      const vento=still?0:-clamp(p.vx/160,-1,1)*5;
      if(i===0){
        /* chama: três línguas, cada uma no seu tempo */
        const lingua=(s,c,fase,alt)=>{const o=still?0:Math.sin(t*9+fase)*2.2,o2=still?0:Math.sin(t*13+fase*2)*1.6,top=-30*alt+(p.vy<-60&&!p.g?3:0);
          x.beginPath();x.moveTo(vento*s+o,top);
          x.bezierCurveTo(4+vento*.5,top+9,14*s,-17*s+o2,13*s,-9*s);x.bezierCurveTo(13*s,3,-13*s,3,-13*s,-9*s);
          x.bezierCurveTo(-14*s,-17*s,-9*s+vento*.4,-18*s+o,-9*s+vento*.6-o2,top+5);x.bezierCurveTo(-5,-20*s,-2,top+10,vento*s+o,top);
          x.fillStyle=c;x.fill()};
        x.strokeStyle='rgba(70,14,2,.9)';lingua(1.08,'#7a1c06',0,1.04);lingua(1,'#d8440f',0,1);lingua(.82,'#ff8a1e',2,.9);lingua(.56,'#ffd04a',4,.72);
        el(x,0,-8,5.5,4.6,'rgba(255,248,210,.8)');
      }else{
        const o=still?0:Math.sin(t*3.4)*2;
        const corpo=()=>{x.beginPath();x.moveTo(vento-o*.6,-31);x.bezierCurveTo(5+vento*.4,-22,15,-16,14,-8);x.bezierCurveTo(13,5,-13,5,-14,-8);x.bezierCurveTo(-15,-16,-5+vento*.4,-22,vento-o*.6,-31);x.closePath()};
        corpo();const g=x.createRadialGradient(-4,-15,2,0,-9,19);g.addColorStop(0,'#d8c8ff');g.addColorStop(.45,'#6f4bd0');g.addColorStop(1,'#1a0c40');x.fillStyle=g;x.fill();
        x.strokeStyle='#e3d6ff';x.lineWidth=1.3;x.stroke();
        x.save();corpo();x.clip();
        /* o vazio gira por dentro, com estrelas */
        x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=1.3;x.beginPath();x.arc(1,-6,8,t*2.4,t*2.4+3.4);x.stroke();x.beginPath();x.arc(1,-6,4.5,-t*3,-t*3+2.6);x.stroke();
        for(let k=0;k<5;k++){const a=t*(.7+k*.13)+k*1.9;x.globalAlpha=.4+.6*Math.abs(Math.sin(t*3+k));el(x,Math.cos(a)*9,-11+Math.sin(a*1.3)*9,1,1,'#fff')}x.globalAlpha=1;
        x.restore();
        el(x,-5,-19,2.4,3.6,'rgba(255,255,255,.55)',.5);
      }
      /* rosto: olha para onde anda e para cima ou para baixo no pulo */
      const ox=face*1.8,oy=p.g?0:clamp(p.vy/300,-1,1)*1.4,fechado=q.pisca<0;
      for(const a of [-5,6]){
        if(fechado){x.strokeStyle='#120818';x.lineWidth=1.6;x.beginPath();x.moveTo(a-3+ox,-10);x.quadraticCurveTo(a+ox,-8,a+3+ox,-10);x.stroke();continue}
        el(x,a+ox*.6,-11,3.8,4.8,'#fff');el(x,a+ox,-10.4+oy,2.2,2.8,'#120818');el(x,a+ox-.8,-11.6+oy,.9,.9,'#fff');
      }
      x.strokeStyle='#120818';x.lineWidth=1.4;x.beginPath();
      if(!p.g&&p.vy<0){el(x,ox+.5,-3,2.2,2.6,'#120818')}else{x.arc(ox+.5,-5,3,.35,2.8);x.stroke()}
      x.restore();
      /* rastro */
      if(!still){q.rastro-=dt;if(q.rastro<=0){q.rastro=correndo||!p.g?.05:.16;
        solta(i?'ponto':'luz',i?{x:X+(Math.random()-.5)*16,y:Y-6-Math.random()*14,vx:-p.vx*.12,vy:8+Math.random()*14,d:.7,r:1.7,c:'#8f6aff'}
          :{x:X+(Math.random()-.5)*14,y:Y-18-Math.random()*8,vx:-p.vx*.12+(Math.random()-.5)*8,vy:-24-Math.random()*22,d:.6,r:1.5,c:Math.random()<.5?'#ffd36b':'#ff8a1e'})}}
    }

    /* ---------- o que mudou desde o quadro anterior vira som e efeito (vale para solo, anfitrião e convidado) ---------- */
    const pan=a=>clamp((a/W-.5)*1.3,-.8,.8);
    const toca=(n,a,g=1,taxa=1)=>R.toca(n,{g,pan:a===undefined?0:pan(a),taxa});
    function retrato(sim,ph){return{s:sim,ph,gem:sim.gem.slice(),lev:sim.lev.slice(),press:sim.press.slice(),gate:sim.gate.slice(),door:sim.p.map(p=>!!p.door),g:sim.p.map(p=>!!p.g),vy:sim.p.map(p=>p.vy),latch:(sim.latch||[]).slice(),dead:!!sim.dead}}
    function observa(sim,ph,foco){
      if(acaba)return;
      const a=ant&&ant.s===sim?ant:null;
      if(a){
        const L=sim.L;
        sim.p.forEach((p,i)=>{
          const X=p.x+10,Y=p.y+28;
          if(a.g[i]&&!p.g&&p.vy<-200){toca('pulo'+i,X,.75,.95+Math.random()*.1);H_[i].sq=-.5;solta('anel',{x:X,y:Y-2,r:3,d:.3,c:i?'#c9b4ff':'#ffd36b'})}
          else if(!a.g[i]&&p.g&&a.vy[i]>150){const f=clamp(a.vy[i]/520,.3,1);toca('pousa',X,f,.9+Math.random()*.2);H_[i].sq=f;
            for(let k=0;k<7;k++)solta('ponto',{x:X+(k-3)*3,y:Y-1,vx:(k-3)*16,vy:-14-Math.random()*16,g:90,d:.45,r:2,c:'rgba(225,210,190,.8)'})}
          if(!a.door[i]&&p.door)toca('porta',X,.8,i?.94:1);
        });
        sim.gem.forEach((on,i)=>{if(!on||a.gem[i])return;const m=L.gems[i],X=m.c*32+16,Y=m.r*32+17;toca('gema'+m.o,X,.9,.97+Math.random()*.06);
          solta('anel',{x:X,y:Y,r:6,d:.4,c:m.o?'#c9b4ff':'#ffd36b'});for(let k=0;k<10;k++){const q=k/10*TAU;solta('luz',{x:X,y:Y,vx:Math.cos(q)*60,vy:Math.sin(q)*60,g:60,d:.55,r:1.8,c:m.o?'#b9a0ff':'#ffb43a'})}});
        sim.lev.forEach((on,i)=>{if(on!==a.lev[i])toca('alavanca',L.levers[i].x*32+16,.85)});
        sim.press.forEach((on,i)=>{if(on!==a.press[i])toca('botao',L.btns[i].x*32+16,on?.8:.45,on?1:.8)});
        sim.gate.forEach((g,i)=>{const o=a.gate[i];if((o===0&&g>0)||(o===1&&g<1)){const q=L.gates[i];toca('portao',q.x*32+16,.75,g>o?1:.86);
          for(let k=0;k<8;k++)solta('ponto',{x:q.x*32+Math.random()*32,y:q.y*32+4,vy:10+Math.random()*30,g:200,d:.6,r:1.6,c:'rgba(190,175,200,.8)'})}});
        if(!a.dead&&sim.dead){const p=sim.p[sim.dead.who],X=p.x+10,Y=p.y+20,k=sim.dead.k;toca('morte_'+(k==='F'||k==='W'?k:'T'),X,1);
          const c=k==='F'?['#ffd36b','#e8540f']:k==='W'?['#c8ecff','#1e7ad6']:['#d2ff8a','#3f8a22'];
          for(let n=0;n<30;n++)solta('ponto',{x:X+(Math.random()-.5)*18,y:Y,vx:(Math.random()-.5)*190,vy:-60-Math.random()*190,g:520,d:.9,r:1.5+Math.random()*2.6,c:c[n%2]})}
        if(a.ph!=='win'&&ph==='win')toca('vitoria',undefined,.9);
      }
      ant=retrato(sim,ph);
      /* ambiente: o templo inteiro, e o fogo e a água conforme a distância de quem se controla */
      const agora=performance.now();if(agora-rel<120)return;rel=agora;
      const perto=k=>{let m=1e9;const g=sim.L.g,px=foco.x+10,py=foco.y+14;for(let r=0;r<g.length;r++)for(let c=0;c<g[r].length;c++)if(g[r][c]===k){const d=Math.hypot(c*32+16-px,r*32+6-py);if(d<m)m=d}return clamp(1-(m-20)/220,0,1)};
      const ativo=ph!=='over';
      R.laco('l_templo',ativo?.5:0);
      R.laco('l_fogo',ativo?Math.max(.02,perto('F')*.6):0);
      R.laco('l_agua',ativo?Math.max(.02,perto('W')*.55,perto('T')*.4):0);
    }

    return{fundo,porta,gema,alavanca,botao,laje,portao,poca,heroi,particulas,observa,still,
      calar(){R.laco('l_templo',0);R.laco('l_fogo',0);R.laco('l_agua',0)},
      fim(){acaba=true;R.fim()}};
  }
  T3.chamaArte={cria};
})();
