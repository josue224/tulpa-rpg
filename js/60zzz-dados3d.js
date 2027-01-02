/* ==========================================================================
   TULPA RPG · Dados 3D das rolagens
   Carrega ANTES de js/61-init.js. IIFE: publica só T3.dados3d.
   - Envolve window.tulpaRollFx: uma bandeja sobre os dados da janela, onde
     sólidos de verdade rolam, quicam e param NO VALOR que o motor já sorteou.
   - Só visual: nada é sorteado, gravado ou enviado aqui. Os quadrados .die
     continuam na janela (são a leitura por texto) e aparecem no pouso.
   - Com "reduzir movimento" nada muda.
   ========================================================================== */
(function(){
  'use strict';
  if(T3.dados3d||typeof window.tulpaRollFx!=='function')return;
  const parado=matchMedia('(prefers-reduced-motion: reduce)');
  const F=(1+Math.sqrt(5))/2;
  const norm=v=>{const n=Math.hypot(...v)||1;return v.map(c=>c/n)};
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const ponto=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

  /* ---------- sólidos ---------- */
  function triangulos(V){
    let m=1e9;for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)m=Math.min(m,Math.hypot(...sub(V[i],V[j])));
    const viz=(i,j)=>Math.hypot(...sub(V[i],V[j]))<m*1.01,out=[];
    for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)for(let k=j+1;k<V.length;k++)if(viz(i,j)&&viz(j,k)&&viz(i,k))out.push([i,j,k]);
    return out;
  }
  function solido(V,faces){
    V=V.map(norm);faces=faces||triangulos(V);
    return faces.map(f=>{
      let p=f.map(i=>V[i]);
      const c=p.reduce((s,v)=>[s[0]+v[0]/p.length,s[1]+v[1]/p.length,s[2]+v[2]/p.length],[0,0,0]);
      let n=norm(cruz(sub(p[1],p[0]),sub(p[2],p[0])));
      if(ponto(n,c)<0){n=n.map(x=>-x);p=p.slice().reverse()}
      return{p,c,n};
    });
  }
  const ICO=[];for(const a of[-1,1])for(const b of[-F,F])ICO.push([0,a,b],[a,b,0],[b,0,a]);
  const CUBO=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  const SOL={
    4:solido([[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]),
    6:solido(CUBO,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[0,3,7,4]]),
    8:solido([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]),
    20:solido(ICO)
  };

  /* ---------- rotação ---------- */
  function gira(v,e,a){/* Rodrigues */
    const c=Math.cos(a),s=Math.sin(a),k=ponto(e,v)*(1-c),x=cruz(e,v);
    return[v[0]*c+x[0]*s+e[0]*k,v[1]*c+x[1]*s+e[1]*k,v[2]*c+x[2]*s+e[2]*k];
  }
  /* orientação de repouso: a face 0 olhando para a câmera, um vértice para cima, leve inclinação */
  function repouso(faces){
    const f=faces[0],e=cruz(f.n,[0,0,1]),ang=Math.acos(Math.max(-1,Math.min(1,f.n[2])));
    const a=v=>Math.hypot(...e)<1e-6?(f.n[2]<0?gira(v,[1,0,0],Math.PI):v):gira(v,norm(e),ang);
    const q=a(f.p[0]),c=a(f.c),r=Math.atan2(q[0]-c[0],q[1]-c[1]);
    if(faces.length===6)return v=>gira(gira(gira(a(v),[0,0,1],r+Math.PI/4),[0,1,0],.42),[1,0,0],.38);
    return v=>gira(gira(a(v),[0,0,1],r),[1,0,0],-.2);
  }

  const CORES={'Fé':'#d9a520','Natureza':'#2f9e57','Inexistência':'#7b55c8','Ilusão':'#c8418c','Verdade':'#1f7fc4'};
  const corDe=who=>{
    try{for(const n of who||[]){const ch=chars3().find(c=>nm(c)===n);const el=ch&&(ch.id===activeCharacterId?data:ch.data)?.baseElement;if(CORES[el])return CORES[el]}}catch(e){}
    return'#5a4aa0';
  };
  const mix=(hex,k)=>{/* k<0 escurece, k>0 clareia */
    const n=parseInt(hex.slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>Math.round(k<0?v*(1+k):v+(255-v)*k));return'rgb('+c+')'};

  function desenha(x,d,px,py,r,ang,alfa){
    const faces=d.faces,rot=v=>{const u=d.rep(v);return ang?gira(u,d.eixo,ang):u};
    const proj=v=>{const k=3.4/(3.4-v[2]);return[px+v[0]*r*k,py-v[1]*r*k]};
    const vis=faces.map((f,i)=>({f,i,n:rot(f.n)})).filter(o=>o.n[2]>0).sort((a,b)=>a.n[2]-b.n[2]);
    x.globalAlpha=alfa;x.lineJoin='round';
    for(const o of vis){
      const pts=o.f.p.map(v=>proj(rot(v)));
      const luz=ponto(o.n,[-.45,.62,.64]);
      x.fillStyle=mix(d.cor,Math.max(-.62,Math.min(.5,luz*.85-.4)));
      x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fill();
      x.strokeStyle='rgba(255,246,224,.55)';x.lineWidth=1.2;x.stroke();
    }
    for(const o of vis){
      const frente=o.i===0&&!ang;
      if(!frente&&o.n[2]<.55)continue;
      const c=proj(rot(o.f.c)),tam=r*(d.faces===SOL[6]?.72:d.faces.length===20?.44:.5)*(frente?1.06:o.n[2]*.8);
      const txt=o.i===0?d.valor:((d.valor+o.i*7-1)%d.lados)+1;
      x.font='700 '+tam.toFixed(1)+'px Georgia,serif';x.textAlign='center';x.textBaseline='middle';
      x.globalAlpha=alfa*(o.i===0?1:.5);
      x.lineWidth=3;x.strokeStyle='rgba(10,5,18,.75)';x.strokeText(txt,c[0],c[1]+1);
      x.fillStyle='#fff8e8';x.fillText(txt,c[0],c[1]+1);
    }
    x.globalAlpha=1;
  }

  let vivo=null;
  function rola(box,dados,{crit,fumble,who}){
    vivo?.para();
    box.querySelector('.d3-mesa')?.remove();
    const alvo=box.querySelector('.dice');if(!alvo||!dados.length)return;
    const cv=document.createElement('canvas');cv.className='d3-mesa';cv.setAttribute('aria-hidden','true');
    const antes=alvo.closest('.t3-set')||alvo;antes.parentNode.insertBefore(cv,antes);
    const W=Math.max(220,cv.clientWidth||320),porLinha=Math.max(1,Math.min(dados.length,Math.floor(W/62))),linhas=Math.ceil(dados.length/porLinha);
    const r=Math.min(30,W/porLinha/2.5),passo=r*2.5,H=Math.round(40+linhas*(r*2+14)),dpr=Math.min(devicePixelRatio||1,2);
    cv.style.height=H+'px';cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);
    const cor=corDe(who);
    const lista=dados.map((d,i)=>{
      const faces=SOL[d.lados]||SOL[20],l=Math.floor(i/porLinha),noL=Math.min(porLinha,dados.length-l*porLinha);
      return{...d,faces,rep:repouso(faces),eixo:norm([Math.random()-.5,Math.random()-.5,Math.random()*.6-.3]),
        giro:(9+Math.random()*7)*(Math.random()<.5?-1:1),
        fx:W/2+(i%porLinha-(noL-1)/2)*passo,fy:H-12-r-(linhas-1-l)*(r*2+14),
        atraso:i*.035,dx:(Math.random()<.5?-1:1)*(40+Math.random()*90),
        cor:d.descartado?'#4c4658':d.melhor&&crit?'#c89018':d.melhor&&fumble?'#a02828':cor};
    });
    const faiscas=[];let ini=0,raf=0,pousou=false;
    const DUR=.62;
    function quadro(agora){
      ini=ini||agora;const t=(agora-ini)/1000;
      if(!cv.isConnected)return;
      x.clearRect(0,0,W,H);
      let falta=false;
      for(const d of lista){
        const u=Math.max(0,Math.min(1,(t-d.atraso)/DUR));if(u<1)falta=true;
        const e=1-Math.pow(1-u,3);
        /* queda e dois quiques cada vez menores */
        const alt=u<.5?(1-Math.pow(u/.5,2))*(d.fy-r):u<.8?Math.sin((u-.5)/.3*Math.PI)*r*.9:Math.sin((u-.8)/.2*Math.PI)*r*.25;
        const px=d.fx+d.dx*(1-e),py=d.fy-Math.max(0,alt);
        x.fillStyle='rgba(8,4,16,'+(.38*(1-Math.min(1,alt/H)))+')';
        x.beginPath();x.ellipse(px,d.fy+r*.86,r*.86*(1-alt/H*.5),r*.2,0,0,7);x.fill();
        const pulso=d.melhor&&u>=1?.5+.5*Math.sin(t*7):0;
        if(d.melhor&&u>=1){const g=x.createRadialGradient(px,py,r*.5,px,py,r*1.9);
          g.addColorStop(0,crit?'rgba(255,214,90,'+(.5+pulso*.3)+')':fumble?'rgba(255,60,50,.35)':'rgba(255,248,224,.22)');g.addColorStop(1,'rgba(255,220,120,0)');
          x.fillStyle=g;x.fillRect(px-r*2,py-r*2,r*4,r*4)}
        desenha(x,d,px,py,r,u<1?d.giro*Math.pow(1-u,2):0,d.descartado&&u>=1?.55:1);
        /* 1 natural: o dado racha */
        if(fumble&&d.melhor&&u>=1){const k=Math.min(1,(t-d.atraso-DUR)/.3);x.strokeStyle='#150404';x.lineWidth=2;x.beginPath();
          x.moveTo(px-r*.15,py-r*.9*k);x.lineTo(px+r*.12,py-r*.35*k);x.lineTo(px-r*.2,py+r*.05);x.lineTo(px+r*.15,py+r*.45*k);x.lineTo(px-r*.02,py+r*.9*k);x.stroke()}
      }
      if(!falta&&!pousou){
        pousou=true;box.classList.add('d3-pousou');
        const m=lista.find(d=>d.melhor);
        if(crit&&m)for(let i=0;i<46;i++){const a=Math.random()*7,v=60+Math.random()*190;faiscas.push({x:m.fx,y:m.fy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,v:1})}
      }
      if(crit&&pousou){const m=lista.find(d=>d.melhor),k=(t-DUR)/1.4;
        if(m&&k<1){x.save();x.globalCompositeOperation='destination-over';x.translate(m.fx,m.fy);x.rotate(t*.6);x.fillStyle='rgba(255,208,80,'+(.34*(1-k))+')';
          for(let i=0;i<10;i++){x.rotate(Math.PI/5);x.beginPath();x.moveTo(0,0);x.lineTo(W,-14);x.lineTo(W,14);x.fill()}x.restore()}}
      for(const f of faiscas){if(f.v<=0)continue;f.v-=.022;f.vy+=5;f.x+=f.vx/60;f.y+=f.vy/60;x.globalAlpha=Math.max(0,f.v);x.fillStyle=f.v>.6?'#fff4c0':'#f0a830';x.fillRect(f.x,f.y,3,3)}
      x.globalAlpha=1;
      /* depois do pouso, só o crítico continua se mexendo, e por pouco tempo */
      if(falta||(crit&&t<2.6)||(fumble&&t<1.3))raf=requestAnimationFrame(quadro);
    }
    box.classList.add('d3-on');box.classList.remove('d3-pousou');
    raf=requestAnimationFrame(quadro);
    const seguro=setTimeout(()=>box.classList.add('d3-pousou'),1400);
    vivo={para(){cancelAnimationFrame(raf);clearTimeout(seguro)}};
  }

  const antes=window.tulpaRollFx;
  window.tulpaRollFx=function(box,o={}){
    let dados=null,info=null;
    try{
      box?.querySelector('.d3-mesa')?.remove();box?.classList.remove('d3-on','d3-pousou');
      if(box&&!parado.matches){
        const els=[...box.querySelectorAll('.die')].slice(0,14);
        const primeiros=[...(box.querySelector('.dice')?.querySelectorAll('.die')||[])].map(e=>Number(e.textContent));
        const topo=primeiros.length?Math.max(...primeiros):0;
        const eh20=o.d20||primeiros.some(v=>v>6);
        const crit=o.crit!==undefined?!!o.crit:!!(o.d20&&topo===20);
        const fumble=o.fumble!==undefined?!!o.fumble:!!(o.d20&&topo===1);
        dados=els.map(e=>{
          const v=Number(e.textContent);if(!Number.isInteger(v)||v<1)return null;
          const m=(e.closest('.t3-set')?.querySelector('.t3-setlabel')?.textContent||'').match(/d(\d+)/i);
          const lados=m?Number(m[1]):eh20?20:6;
          return{valor:v,lados:Math.max(lados,v),melhor:e.classList.contains('best'),descartado:e.classList.contains('discard')};
        }).filter(Boolean);
        /* só o primeiro dos dados iguais brilha */
        let um=false;dados.forEach(d=>{if(d.melhor){if(um)d.melhor=false;um=true}});
        if(dados.length===1)dados[0].melhor=true;
        info={crit,fumble,who:o.who};
      }
    }catch(e){dados=null;console.warn('[dados3d]',e)}
    const r=antes.apply(this,arguments);
    try{if(dados&&dados.length)rola(box,dados,info)}catch(e){box.classList.remove('d3-on');console.warn('[dados3d]',e)}
    return r;
  };
  T3.dados3d={solidos:SOL};
})();
