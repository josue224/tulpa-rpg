/* ===================================================================
   SORVETE QUEBRADO · arte e som (T3.sorveteArte)
   Arena e peças pintadas em tools/sorvete/arte.py, sons em tools/sorvete/audio.py.
   Só visual e som: nada aqui muda as regras, a rede ou a pontuação.
   Sem as imagens (carregando ou falha) o jogo desenha como antes (js/60s).
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3||T3.sorveteArte)return;
  const ARTE='3b1117ab60';
  const S=48,O=24,TAU=Math.PI*2;
  const IMAGENS=['bg','pedra','gelo',...[0,1,2,3,4,5].map(k=>'fruta'+k),
    ...[0,1].flatMap(i=>['f','c','e'].flatMap(v=>[0,1].map(q=>'heroi'+i+'_'+v+q))),...['p','c','b','g'].flatMap(k=>[0,1].map(q=>'bicho_'+k+q))];
  const SONS=['gelo','quebra','fruta0','fruta1','fruta2','onda','derrete','volta','estilhaco','cerca','bate','vitoria','derrota','l_neve'];

  function cria(){
    const K=T3.estudio?.pacote('sorvete',ARTE);if(!K)return null;
    const R=K.radio();
    IMAGENS.forEach(n=>K.img(n));SONS.forEach(n=>R.pega(n));
    const ult={};let antes='',acaba=false;
    const som=(n,x,g=1,taxa=1,gap=45)=>{const t=performance.now();if(t-(ult[n]||0)<gap)return;ult[n]=t;R.toca(n,{g,taxa,pan:x===undefined?0:Math.max(-.6,Math.min(.6,(x-6)/10))})};

    /* desenha a arena inteira, de trás para a frente; devolve false se ainda não dá */
    function cena(x,sim,o){
      if(!IMAGENS.every(n=>K.pronta(K.img(n))))return false;
      const G=window.GFX60,{t,IB,still,cores}=o,img=n=>K.img(n);
      const mid=(cx,cy)=>[O+cx*S+24,O+cy*S+24];
      const sombra=(X,Y,w)=>{x.fillStyle='rgba(20,52,96,.28)';x.beginPath();x.ellipse(X,Y,w,w*.36,0,0,TAU);x.fill()};
      const anda=(a,b)=>still?0:Math.floor(t*a+b)%2;
      x.drawImage(img('bg'),0,0,IB.GW*S+O*2,IB.GH*S+O*2);

      /* onde o sopro vai começar */
      sim.p.forEach((p,i)=>{if(!p.alive||p.mv||!o.meu(i))return;const a=p.x+IB.DX[p.dir],b=p.y+IB.DY[p.dir];if(!IB.inside(a,b))return;
        const c=sim.g[IB.idx(a,b)];if(c==='#')return;x.save();x.strokeStyle=c==='i'?'#ff7a1a':'#0b5c96';x.lineWidth=3;x.setLineDash([7,5]);x.lineDashOffset=still?0:-t*18;x.beginPath();x.roundRect(O+a*S+5,O+b*S+5,S-10,S-10,8);x.stroke();x.restore()});

      const fila=[],poe=(z,f)=>fila.push([z,f]);
      sim.fr.forEach((f,i)=>{if(f.got)return;const[X,Y]=mid(f.x,f.y),presa=sim.g[IB.idx(f.x,f.y)]==='i',bob=still||presa?0:Math.sin(t*3.4+i)*2.6;
        poe(f.y-.2,()=>{if(!presa){sombra(X,Y+16,13);G.glow(x,X,Y+bob,30,'#ffd36b',.45)}
          x.drawImage(img('fruta'+f.k%6),X-22,Y-28+bob,44,51);
          const q=(t*.5+i*.31)%1;if(!still&&!presa&&q<.14){const r=Math.sin(q/.14*Math.PI)*6;x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.moveTo(X+10-r,Y-12);x.lineTo(X+10+r,Y-12);x.moveTo(X+10,Y-12-r);x.lineTo(X+10,Y-12+r);x.stroke()}})});

      for(let y=0;y<IB.GH;y++)for(let c=0;c<IB.GW;c++){
        const k=sim.g[IB.idx(c,y)];if(k==='.')continue;const[X,Y]=mid(c,y);
        if(k==='#'){poe(y,()=>x.drawImage(img('pedra'),X-28,Y-36,56,72));continue}
        const nasceu=o.born.get(IB.idx(c,y)),cresce=nasceu&&!still?Math.min(1,(performance.now()-nasceu)/140):1,s=.4+.6*cresce;
        const presa=sim.fr.some(f=>!f.got&&f.x===c&&f.y===y);
        poe(y,()=>{x.globalAlpha=presa?.58:.92;x.drawImage(img('gelo'),X-28*s,Y+4-40*s,56*s,72*s);x.globalAlpha=1;
          const q=(t*.35+(c*7+y*3)*.071)%1;if(!still&&q<.08){x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=2;const a=q/.08;x.beginPath();x.moveTo(X-14+a*22,Y-18);x.lineTo(X-19+a*22,Y-4);x.stroke()}});
      }

      for(const e of sim.e){const[ex,ey]=IB.pos(e),X=O+ex*S+24,Y=O+ey*S+24,treme=e.brk>0&&!still?Math.sin(t*50)*2.5:0;
        poe(ey+.1,()=>{sombra(X,Y+19,17);
          if(e.k==='g')G.glow(x,X,Y,36,'#cfe8ff',.7);
          x.save();x.translate(X+treme,Y);if(e.dir===1)x.scale(-1,1);x.globalAlpha=e.k==='g'?.86:1;
          x.drawImage(img('bicho_'+e.k+anda(5,e.id*.5)),-32,-42-(e.k==='g'&&!still?Math.sin(t*4+e.id)*3+3:0));x.restore();
          if(e.brk>0){const bx=O+(e.x+IB.DX[e.dir])*S+24,by=O+(e.y+IB.DY[e.dir])*S+24;x.strokeStyle='#8a4300';x.lineWidth=3;x.beginPath();x.moveTo(bx-14,by-26);x.lineTo(bx-2,by-16);x.lineTo(bx-9,by-9);x.lineTo(bx+3,by+1);x.moveTo(bx-2,by-16);x.lineTo(bx+13,by-21);x.stroke()}});
      }

      sim.p.forEach((p,i)=>{
        if(p.gone)return;
        if(!p.alive){if(o.jogando){const[X,Y]=mid(p.x,p.y);poe(p.y-.3,()=>{x.fillStyle=G.rgba(cores[i][0],.65);x.beginPath();x.ellipse(X,Y+15,21,9,0,0,TAU);x.ellipse(X+13,Y+9,6,3,0,0,TAU);x.fill()})}return}
        const[px,py]=IB.pos(p),X=O+px*S+24,Y=O+py*S+24,q=p.mv?anda(8,0):0;
        poe(py+.2,()=>{
          sombra(X,Y+21,16);
          if(p.inv>0){x.strokeStyle='#fff';x.lineWidth=2.5;x.setLineDash([6,5]);x.lineDashOffset=still?0:-t*30;x.beginPath();x.arc(X,Y-2,28,0,TAU);x.stroke();x.setLineDash([])}
          const ax=X+IB.DX[p.dir]*31,ay=Y+IB.DY[p.dir]*(p.dir===0?44:29),seta=()=>{x.save();x.translate(ax,ay);x.rotate(Math.atan2(IB.DY[p.dir],IB.DX[p.dir]));x.beginPath();x.moveTo(8,0);x.lineTo(-4,-8);x.lineTo(-4,8);x.closePath();x.fillStyle=cores[i][0];x.strokeStyle='#180a20';x.lineWidth=2.4;x.stroke();x.fill();x.restore()};
          if(p.dir===0)seta();
          x.save();x.translate(X,Y);if(p.dir===1)x.scale(-1,1);
          x.globalAlpha=p.inv>0&&!still&&Math.floor(performance.now()/110)%2?.5:1;
          const respira=still||p.mv?0:Math.sin(t*4+i)*.02;x.scale(1-respira,1+respira);
          x.drawImage(img('heroi'+i+'_'+(p.dir===0?'c':p.dir===2?'f':'e')+q),-32,-41);x.restore();
          if(p.dir!==0)seta();
        });
      });
      fila.sort((a,b)=>a[0]-b[0]).forEach(f=>f[1]());
      sim.p.forEach((p,i)=>{if(!p.gone&&p.alive&&o.nome&&(sim.t<8||p.inv>0)){const[px,py]=IB.pos(p);o.nome(i,O+px*S+24,O+py*S+24-46)}});
      return true;
    }

    /* os acontecimentos da partida viram som */
    function evento(e,sim,meu){
      if(acaba)return;
      if(e.k==='ice')som('gelo',e.x,.6,.9+Math.random()*.25);
      else if(e.k==='crack')som('quebra',e.x,.75,.9+Math.random()*.25);
      else if(e.k==='fruit')som('fruta'+Math.floor(Math.random()*3),e.x,.85,1,30);
      else if(e.k==='wave'&&e.n>0)som('onda',undefined,.9);
      else if(e.k==='die')som('derrete',sim.p[e.i].x,1);
      else if(e.k==='respawn')som('volta',sim.p[e.i].sx,.8);
      else if(e.k==='breakEnd'){if(e.i>=0&&e.n>=3)som('estilhaco',undefined,.9)}
      else if(e.k==='cage')som('cerca',undefined,.9);
      else if(e.k==='bump'){if(meu)som('bate',sim.p[e.i].x,.6,1,220)}
    }
    function fase(ph){
      if(acaba)return;
      if(ph!==antes){if(antes&&(ph==='win'||ph==='next'))som('vitoria',undefined,.9);else if(antes&&ph==='lose')som('derrota',undefined,.9);antes=ph}
      R.laco('l_neve',ph==='over'?0:.45);
    }
    return{cena,evento,fase,toca:n=>{if(!acaba)som(n)},calar(){R.laco('l_neve',0)},fim(){acaba=true;R.fim()}};
  }
  T3.sorveteArte={cria};
})();
