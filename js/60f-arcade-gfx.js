/* ===================================================================
   TULPA · 🎨 MOTOR GRÁFICO DO ARCADE (GFX60)
   -------------------------------------------------------------------
   Camada SOMENTE VISUAL compartilhada pelos jogos do Tulpa Arcade.
   Não altera regras, física, pontuação, dificuldade, apostas, rede,
   defineArcadeGame nem C.finish. Documentação: ARQUITETURA.md,
   seção "Motor gráfico do Arcade (GFX60)".
   - Sprites e tilesets procedurais em canvas offscreen, com cache LRU.
   - Loader opcional de assets/arcade/ (só pede o que estiver no
     manifesto, que começa vazio; sempre há reserva procedural).
   - Paralaxe, ambiente, glow, luzes, sombras de contato e vinheta.
   - Partículas novas por cima do FX20 e hit-stop apenas visual.
   - Moldura de HUD (canvas e DOM), legível em 390 px.
   Carregado pela QUEUE do js/60d, antes de todos os jogos.
   IIFE: o único nome global é window.GFX60.
   =================================================================== */
(function(){
  if(window.GFX60)return;
  const G={ver:1};
  const TAU=Math.PI*2,FONT='"IBM Plex Sans",system-ui,sans-serif';
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const mod=(v,m)=>((v%m)+m)%m;
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
  const rr=(x,X,Y,w,h,r)=>{x.beginPath();r=Math.max(0,Math.min(r,w/2,h/2));if(x.roundRect)x.roundRect(X,Y,w,h,r);else x.rect(X,Y,w,h)};

  /* ===================== preferências e desempenho ===================== */
  const mq=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  /* force.reduced / force.low: true|false para testes; null = automático */
  G.force={reduced:null,low:null};
  const PERF={low:false,last:0,sum:0,n:0,bad:0,good:0};
  G.reduced=()=>G.force.reduced??!!(mq&&mq.matches);
  G.low=()=>G.force.low??PERF.low;
  function sample(now){
    const d=now-PERF.last;PERF.last=now;
    if(!(d>0&&d<100))return;
    PERF.sum+=d;if(++PERF.n<90)return;
    const avg=PERF.sum/PERF.n;PERF.sum=0;PERF.n=0;
    if(avg>22){PERF.good=0;if(++PERF.bad>=2)PERF.low=true}
    else if(avg<18){PERF.bad=0;if(++PERF.good>=3)PERF.low=false}
  }

  /* ===================== cor ===================== */
  const COLS=new Map();let pc=null;
  function rgb(col){
    let v=COLS.get(col);if(v)return v;
    let s=String(col);
    if(!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)){
      pc=pc||mk(1,1).getContext('2d');pc.fillStyle='#000';pc.fillStyle=s;s=String(pc.fillStyle);
    }
    if(s[0]==='#'){const h=s.length===4?s.slice(1).replace(/./g,'$&$&'):s.slice(1,7);v=[0,2,4].map(i=>parseInt(h.substr(i,2),16))}
    else v=(s.match(/[\d.]+/g)||[0,0,0]).slice(0,3).map(Number);
    if(COLS.size>600)COLS.clear();
    COLS.set(col,v);return v;
  }
  const hex=v=>'#'+v.map(n=>clamp(Math.round(n),0,255).toString(16).padStart(2,'0')).join('');
  G.rgba=(col,a=1)=>{const v=rgb(col);return`rgba(${v[0]},${v[1]},${v[2]},${a})`};
  G.mix=(a,b,k)=>{const p=rgb(a),q=rgb(b);return hex(p.map((n,i)=>n+(q[i]-n)*k))};
  /* k>0 clareia, k<0 escurece */
  const luz=col=>{const v=rgb(col);return v[0]*.2126+v[1]*.7152+v[2]*.0722};
  G.luz=luz;
  G.shade=(col,k)=>G.mix(col,k>0?'#ffffff':'#000000',Math.min(1,Math.abs(k)));
  G.pal={fe:'#ffd36b',natureza:'#7dffa8',inexistencia:'#b9a6ff',ilusao:'#ff9be0',verdade:'#7fe3ff',
    ink:'#f4ead6',bg:'#120d18',acc:'#ffd36b',perigo:'#ff5b6b'};

  /* tira emojis de um texto que vai para o canvas (o texto original não muda) */
  G.clean=str=>String(str??'').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/\s{2,}/g,' ').trim();

  /* ===================== cache offscreen ===================== */
  /* PRNG próprio: a arte nunca consome a semente nem o RNG dos jogos */
  G.rng=seed=>{let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
  const CACHE=new Map(),MAXPX=16e6;let px=0,uid=0;
  const idOf=c=>c.g60id||(c.g60id=++uid);
  /* bake(chave,w,h,paint(ctx,w,h,rnd),{s}) -> canvas pintado uma única vez.
     w/h são lógicos (guardados em .lw/.lh); s = densidade do bitmap. */
  function bake(key,w,h,paint,{s=1}={}){
    let c=CACHE.get(key);
    if(c){CACHE.delete(key);CACHE.set(key,c);return c}
    c=mk(w*s,h*s);c.lw=w;c.lh=h;c.gs=s;
    const x=c.getContext('2d');x.scale(s,s);
    try{paint(x,w,h,G.rng(hash(key)))}catch(e){console.warn('[GFX60] arte '+key,e)}
    CACHE.set(key,c);px+=c.width*c.height;
    for(const[k,v]of CACHE){if(px<=MAXPX||k===key)break;CACHE.delete(k);px-=v.width*v.height}
    return c;
  }
  G.bake=bake;
  G.clear=prefix=>{for(const[k,v]of CACHE)if(!prefix||k.startsWith(prefix)){CACHE.delete(k);px-=v.width*v.height}};
  G.stats=()=>({sprites:CACHE.size,pixels:px,low:G.low(),reduced:G.reduced()});

  /* ===================== sprites ===================== */
  /* draw(x,img,cx,cy,{w,h,rot,flip,alpha,sx,sy,ax,ay,add}) — âncora padrão no centro */
  G.draw=(x,img,cx,cy,{w,h,rot=0,flip=false,alpha=1,sx=1,sy=1,ax=.5,ay=.5,add=false}={})=>{
    if(!img||alpha<=0)return;
    const lw=img.lw||img.width,lh=img.lh||img.height;
    const W=w??(h!=null?h*lw/lh:lw),H=h??(w!=null?w*lh/lw:lh);
    if(!rot&&!flip&&alpha===1&&sx===1&&sy===1&&!add){x.drawImage(img,cx-W*ax,cy-H*ay,W,H);return}
    x.save();x.globalAlpha*=Math.min(1,alpha);if(add)x.globalCompositeOperation='lighter';
    x.translate(cx,cy);if(rot)x.rotate(rot);x.scale(flip?-sx:sx,sy);
    x.drawImage(img,-W*ax,-H*ay,W,H);x.restore();
  };
  /* quadros de animação pré-pintados */
  G.sheet=(key,n,w,h,paint,{s=2}={})=>{const out=[];for(let i=0;i<n;i++)out.push(bake(`sh:${key}:${i}`,w,h,(x,W,H,r)=>paint(x,i,n,r,W,H),{s}));return out};
  G.anim=(frames,t,fps=8,loop=true)=>{const i=Math.floor(Math.max(0,t)*(G.reduced()&&loop?0:fps));return frames[loop?i%frames.length:Math.min(frames.length-1,i)]};
  /* pixel art a partir de linhas de texto; '.' ou ' ' = transparente */
  G.pix=(key,rows,pal,{p=4}={})=>{const cols=Math.max(...rows.map(r=>r.length));
    return bake('pix:'+key,cols*p,rows.length*p,x=>{rows.forEach((r,j)=>{for(let i=0;i<r.length;i++){const c=pal[r[i]];if(c){x.fillStyle=c;x.fillRect(i*p,j*p,p,p)}}})})};
  /* silhueta tingida (clarão de dano) sem usar ctx.filter */
  G.tint=(img,col='#fff',a=1)=>{if(!img)return null;const w=img.lw||img.width,h=img.lh||img.height,s=img.gs||1;
    return bake(`tint:${idOf(img)}:${col}:${a}`,w,h,x=>{x.drawImage(img,0,0,w,h);x.globalCompositeOperation='source-atop';x.globalAlpha=a;x.fillStyle=col;x.fillRect(0,0,w,h)},{s})};

  /* ===================== peças prontas ===================== */
  const poly=(x,pts)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()};
  const fillPoly=(x,pts,col)=>{poly(x,pts);x.fillStyle=col;x.fill()};
  const vgrad=(x,y0,y1,stops)=>{const g=x.createLinearGradient(0,y0,0,y1);stops.forEach((c,i)=>g.addColorStop(stops.length>1?i/(stops.length-1):0,c));return g};
  G.prop={
    /* esfera com brilho */
    orb:(col,r=16)=>bake(`orb:${col}:${r}`,r*2+4,r*2+4,x=>{const c=r+2,g=x.createRadialGradient(c-r*.35,c-r*.4,r*.1,c,c,r);
      g.addColorStop(0,G.shade(col,.75));g.addColorStop(.45,col);g.addColorStop(1,G.shade(col,-.55));x.fillStyle=g;x.beginPath();x.arc(c,c,r,0,TAU);x.fill();
      x.fillStyle='rgba(255,255,255,.7)';x.beginPath();x.ellipse(c-r*.34,c-r*.42,r*.22,r*.13,-.6,0,TAU);x.fill()},{s:2}),
    /* bloco: 'chanfro' | 'pedra' | 'vidro' */
    block:(col,sz=32,style='chanfro')=>bake(`blk:${col}:${sz}:${style}`,sz,sz,(x,w,h,r)=>{
      const b=Math.max(2,sz*.15),rad=sz*(style==='pedra'?.08:.18);
      rr(x,.5,.5,w-1,h-1,rad);x.save();x.clip();
      x.fillStyle=style==='vidro'?G.rgba(col,.55):col;x.fillRect(0,0,w,h);
      fillPoly(x,[[0,0],[w,0],[w-b,b],[b,b]],'rgba(255,255,255,.42)');
      fillPoly(x,[[0,0],[b,b],[b,h-b],[0,h]],'rgba(255,255,255,.18)');
      fillPoly(x,[[w,0],[w,h],[w-b,h-b],[w-b,b]],'rgba(0,0,0,.2)');
      fillPoly(x,[[0,h],[b,h-b],[w-b,h-b],[w,h]],'rgba(0,0,0,.38)');
      x.fillStyle=vgrad(x,b,h-b,['rgba(255,255,255,.16)','rgba(0,0,0,.14)']);x.fillRect(b,b,w-b*2,h-b*2);
      if(style==='pedra')for(let i=0;i<sz*.9;i++){x.fillStyle=r()<.5?'rgba(0,0,0,.18)':'rgba(255,255,255,.12)';x.fillRect(r()*w,r()*h,1+r()*2,1+r()*1.4)}
      if(style==='vidro')fillPoly(x,[[w*.2,b],[w*.45,b],[b,h*.5],[b,h*.25]],'rgba(255,255,255,.28)');
      x.restore();rr(x,.5,.5,w-1,h-1,rad);x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=1;x.stroke()},{s:2}),
    /* gema facetada */
    gem:(col,sz=32,n=6)=>bake(`gem:${col}:${sz}:${n}`,sz,sz,x=>{const c=sz/2,R=sz*.48,r=R*.55;
      const pt=(i,k)=>{const a=-Math.PI/2+i*TAU/n;return[c+Math.cos(a)*k,c+Math.sin(a)*k]};
      for(let i=0;i<n;i++){const k=Math.cos(-Math.PI/2+(i+.5)*TAU/n+2.2);fillPoly(x,[pt(i,R),pt(i+1,R),pt(i+1,r),pt(i,r)],G.shade(col,k*.45))}
      poly(x,Array.from({length:n},(_,i)=>pt(i,r)));x.fillStyle=vgrad(x,c-r,c+r,[G.shade(col,.5),col,G.shade(col,-.2)]);x.fill();
      poly(x,Array.from({length:n},(_,i)=>pt(i,R)));x.strokeStyle=G.shade(col,-.6);x.lineWidth=1.2;x.stroke();
      x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.arc(c-r*.35,c-r*.4,Math.max(1,sz*.05),0,TAU);x.fill()},{s:2}),
    /* cristal pontiagudo, base em y=h */
    crystal:(col,w=24,h=48)=>bake(`cry:${col}:${w}:${h}`,w,h,x=>{
      fillPoly(x,[[0,h],[w*.12,h*.38],[w*.5,0],[w*.5,h]],G.shade(col,.22));
      fillPoly(x,[[w*.5,0],[w*.88,h*.32],[w,h],[w*.5,h]],G.shade(col,-.35));
      fillPoly(x,[[w*.5,0],[w*.66,h*.42],[w*.5,h],[w*.36,h*.45]],col);
      x.strokeStyle=G.shade(col,.65);x.lineWidth=1;x.beginPath();x.moveTo(w*.12,h*.38);x.lineTo(w*.5,0);x.lineTo(w*.5,h*.9);x.stroke()},{s:2}),
    /* óbolo / moeda */
    coin:(r=12,col='#f2c14e')=>bake(`coin:${r}:${col}`,r*2+2,r*2+2,x=>{const c=r+1;
      x.fillStyle=vgrad(x,0,r*2,[G.shade(col,.55),col,G.shade(col,-.45)]);x.beginPath();x.arc(c,c,r,0,TAU);x.fill();
      x.strokeStyle=G.shade(col,-.55);x.lineWidth=1;x.stroke();x.strokeStyle=G.shade(col,.4);x.lineWidth=Math.max(1,r*.12);x.beginPath();x.arc(c,c,r*.68,0,TAU);x.stroke();
      fillPoly(x,[[c,c-r*.42],[c+r*.26,c],[c,c+r*.42],[c-r*.26,c]],G.shade(col,-.3))},{s:2}),
  };

  /* ===================== tilesets (sem emendas) ===================== */
  /* repete o desenho nas bordas para o ladrilho fechar */
  const wrap9=(x,S,fn)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){x.save();x.translate(i*S,j*S);fn();x.restore()}};
  const specks=(x,S,r,n,cols,max=2)=>{for(let i=0;i<n;i++){const X=r()*S,Y=r()*S,s=.6+r()*max;x.fillStyle=cols[i%cols.length];wrap9(x,S,()=>x.fillRect(X,Y,s,s))}};
  const TILES={
    pedra:{a:'#4a4458',b:'#1d1928',f(x,S,r,a,b){x.fillStyle=b;x.fillRect(0,0,S,S);const n=3,c=S/n;
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=i*c+(j%2)*c*.5+r()*c*.12,Y=j*c+r()*c*.1,w=c*(.82+r()*.14),h=c*(.8+r()*.14),col=G.shade(a,(r()-.5)*.28);
        wrap9(x,S,()=>{rr(x,X,Y,w,h,c*.22);x.fillStyle=col;x.fill();x.fillStyle='rgba(255,255,255,.13)';x.fillRect(X+c*.14,Y+1,w-c*.28,2);x.fillStyle='rgba(0,0,0,.28)';x.fillRect(X+c*.14,Y+h-3,w-c*.28,2)})}
      specks(x,S,r,S,['rgba(0,0,0,.22)','rgba(255,255,255,.08)'])}},
    tijolo:{a:'#8a4638',b:'#2c1a18',f(x,S,r,a,b){x.fillStyle=b;x.fillRect(0,0,S,S);const h=S/4,w=S/2;
      for(let j=0;j<4;j++){const cols=[G.shade(a,(r()-.5)*.25),G.shade(a,(r()-.5)*.25)];
        for(let i=-1;i<3;i++){const X=i*w+(j%2)*w*.5+1,Y=j*h+1;x.fillStyle=cols[mod(i,2)];x.fillRect(X,Y,w-2,h-2);x.fillStyle='rgba(255,255,255,.15)';x.fillRect(X,Y,w-2,1.5);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(X,Y+h-4,w-2,2)}}
      specks(x,S,r,S,['rgba(0,0,0,.2)','rgba(255,220,190,.12)'])}},
    madeira:{a:'#7a5232',b:'#3a2415',f(x,S,r,a,b){const h=S/4;
      for(let j=0;j<4;j++){x.fillStyle=G.shade(a,(r()-.5)*.22);x.fillRect(0,j*h,S,h);
        x.strokeStyle=G.rgba(b,.5);x.lineWidth=1;for(let k=1;k<4;k++){const y=j*h+k*h/4,ph=r()*TAU,am=.6+r()*1.6;x.beginPath();for(let i=0;i<=S;i+=4){const Y=y+Math.sin(i/S*TAU+ph)*am;i?x.lineTo(i,Y):x.moveTo(i,Y)}x.stroke()}
        x.fillStyle=b;x.fillRect(0,j*h,S,1.5);const cut=r()*(S-6);x.fillRect(cut,j*h,2,h);x.fillStyle='rgba(255,230,190,.14)';x.fillRect(0,j*h+1.5,S,1)}}},
    grama:{a:'#2f6b3a',b:'#8fd47a',f(x,S,r,a,b){x.fillStyle=a;x.fillRect(0,0,S,S);specks(x,S,r,S*2,[G.shade(a,-.25),G.shade(a,.12)],3);
      for(let i=0;i<S*.8;i++){const X=r()*S,Y=r()*S,h=3+r()*6,d=(r()-.5)*4;x.strokeStyle=G.mix(a,b,.3+r()*.7);x.lineWidth=1.1;wrap9(x,S,()=>{x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X,Y-h*.6,X+d,Y-h);x.stroke()})}}},
    terra:{a:'#5a4030',b:'#a88a6a',f(x,S,r,a,b){x.fillStyle=a;x.fillRect(0,0,S,S);specks(x,S,r,S*3,[G.shade(a,-.3),G.shade(a,.15)],2.4);
      for(let i=0;i<S/8;i++){const X=r()*S,Y=r()*S,R=1.5+r()*3.5,col=G.mix(a,b,.35+r()*.5);wrap9(x,S,()=>{x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(X,Y+1.2,R,R*.7,0,0,TAU);x.fill();x.fillStyle=col;x.beginPath();x.ellipse(X,Y,R,R*.7,0,0,TAU);x.fill()})}}},
    areia:{a:'#c9a86a',b:'#8f7040',f(x,S,r,a,b){x.fillStyle=a;x.fillRect(0,0,S,S);x.lineWidth=2;
      for(let j=0;j<5;j++){const y=(j+.5)*S/5,ph=r()*TAU;[[0,G.rgba(b,.45)],[-2,'rgba(255,245,210,.4)']].forEach(([d,c])=>{x.strokeStyle=c;x.beginPath();for(let i=0;i<=S;i+=3){const Y=y+d+Math.sin(i/S*TAU*2+ph)*2.6;i?x.lineTo(i,Y):x.moveTo(i,Y)}x.stroke()})}
      specks(x,S,r,S*2,[G.rgba(b,.6),'rgba(255,250,225,.55)'],1)}},
    metal:{a:'#566070',b:'#1c222c',f(x,S,r,a,b){const h=S/2;
      for(let j=0;j<2;j++)for(let i=0;i<2;i++){const X=i*h,Y=j*h;x.fillStyle=vgrad(x,Y,Y+h,[G.shade(a,.18),a,G.shade(a,-.22)]);x.fillRect(X,Y,h,h);x.fillStyle=b;x.fillRect(X,Y,h,1.5);x.fillRect(X,Y,1.5,h);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(X+1.5,Y+1.5,h-1.5,1);
        [[5,5],[h-5,5],[5,h-5],[h-5,h-5]].forEach(([u,v])=>{x.fillStyle=b;x.beginPath();x.arc(X+u,Y+v+.8,2,0,TAU);x.fill();x.fillStyle=G.shade(a,.4);x.beginPath();x.arc(X+u,Y+v,1.6,0,TAU);x.fill()})}
      for(let i=0;i<S/2;i++){x.fillStyle=r()<.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.1)';x.fillRect(r()*S*.8,r()*S,6+r()*S*.2,.7)}}},
    cristal:{a:'#4a3a8a',b:'#b9a6ff',f(x,S,r,a,b){const n=4,c=S/n,P=[];
      for(let j=0;j<n;j++){P[j]=[];for(let i=0;i<n;i++)P[j][i]=[(r()-.5)*c*.6,(r()-.5)*c*.6]}
      const p=(i,j)=>{const o=P[mod(j,n)][mod(i,n)];return[i*c+o[0],j*c+o[1]]};
      x.fillStyle=a;x.fillRect(0,0,S,S);
      for(let j=-1;j<=n;j++)for(let i=-1;i<=n;i++){const k1=G.rng(mod(j,n)*17+mod(i,n)+3)(),k2=G.rng(mod(j,n)*31+mod(i,n)+9)();
        [[[p(i,j),p(i+1,j),p(i,j+1)],k1],[[p(i+1,j),p(i+1,j+1),p(i,j+1)],k2]].forEach(([t,k])=>{fillPoly(x,t,G.mix(a,b,k*.6));x.strokeStyle=G.rgba(b,.4);x.lineWidth=.8;x.stroke()})}}},
    agua:{a:'#14506e',b:'#7fe3ff',f(x,S,r,a,b){x.fillStyle=a;x.fillRect(0,0,S,S);
      for(let j=0;j<6;j++){const y=(j+.5)*S/6,ph=r()*TAU,k=1+(j%2);x.strokeStyle=G.rgba(b,.14+r()*.22);x.lineWidth=1+r()*1.5;x.beginPath();for(let i=0;i<=S;i+=3){const Y=y+Math.sin(i/S*TAU*k+ph)*3;i?x.lineTo(i,Y):x.moveTo(i,Y)}x.stroke()}
      specks(x,S,r,S/5,[G.rgba(b,.6)],1.4)}},
    feltro:{a:'#1f4a38',b:'#000000',f(x,S,r,a){x.fillStyle=a;x.fillRect(0,0,S,S);specks(x,S,r,S*S/10,[G.shade(a,-.18),G.shade(a,.1),G.shade(a,-.08)],1)}},
    pergaminho:{a:'#e8d9b4',b:'#9a7a48',f(x,S,r,a,b){x.fillStyle=a;x.fillRect(0,0,S,S);
      for(let i=0;i<7;i++){const X=r()*S,Y=r()*S,R=S*(.12+r()*.22),al=.07+r()*.1;wrap9(x,S,()=>{const g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,G.rgba(b,al));g.addColorStop(1,G.rgba(b,0));x.fillStyle=g;x.fillRect(X-R,Y-R,R*2,R*2)})}
      specks(x,S,r,S*3,[G.rgba(b,.28),'rgba(255,255,255,.3)'],1.2)}},
    runa:{a:'#171024',b:'#8a6cd0',f(x,S,r,a,b){x.fillStyle=a;x.fillRect(0,0,S,S);specks(x,S,r,S,['rgba(0,0,0,.3)','rgba(255,255,255,.05)']);
      x.strokeStyle=G.rgba(b,.26);x.lineWidth=1.2;const h=S/2;
      for(let j=0;j<2;j++)for(let i=0;i<2;i++){const cx=i*h+h/2,cy=j*h+h/2,R=h*.28;x.beginPath();x.arc(cx,cy,R,0,TAU);x.stroke();x.beginPath();let k=Math.floor(r()*6);for(let s=0;s<4;s++){const an=k*TAU/6,X=cx+Math.cos(an)*R,Y=cy+Math.sin(an)*R;s?x.lineTo(X,Y):x.moveTo(X,Y);k+=2+Math.floor(r()*2)}x.stroke()}}},
  };
  G.tiles=Object.keys(TILES);
  /* tile(tipo,{size,a,b,seed}) -> ladrilho em cache */
  G.tile=(kind,{size=64,a,b,seed=1}={})=>{const T=TILES[kind]||TILES.pedra,A=a||T.a,B=b||T.b;
    return bake(`tile:${kind}:${size}:${A}:${B}:${seed}`,size,size,x=>{x.beginPath();x.rect(0,0,size,size);x.clip();T.f(x,size,G.rng(hash(kind)+seed),A,B)},{s:2})};
  /* preenche uma área repetindo o ladrilho; ox/oy = rolagem (câmera) */
  G.fillTile=(x,tile,X,Y,W,H,{ox=0,oy=0,alpha=1}={})=>{
    if(!tile||W<=0||H<=0)return;
    const p=tile.g60pat||(tile.g60pat=x.createPattern(tile,'repeat')),s=tile.gs||1,tw=tile.lw||tile.width,th=tile.lh||tile.height;
    if(p.setTransform)p.setTransform(new DOMMatrix([1/s,0,0,1/s,mod(ox,tw),mod(oy,th)]));
    const a=x.globalAlpha;x.globalAlpha=a*alpha;x.fillStyle=p;x.fillRect(X,Y,W,H);x.globalAlpha=a;
  };

  /* peça de qualquer tamanho: ladrilho + chanfro + aresta (plataformas, paredes) */
  G.slab=(x,tile,X,Y,w,h,{acc='#ffd36b',r=5,ox=0,oy=0,dim=0}={})=>{
    if(w<=0||h<=0)return;x.save();rr(x,X,Y,w,h,r);x.clip();
    if(tile)G.fillTile(x,tile,X,Y,w,h,{ox,oy});else{x.fillStyle='#241a3a';x.fillRect(X,Y,w,h)}
    if(dim){x.fillStyle=`rgba(6,3,14,${dim})`;x.fillRect(X,Y,w,h)}
    x.fillStyle='rgba(255,255,255,.2)';x.fillRect(X,Y,w,3);x.fillStyle='rgba(255,255,255,.1)';x.fillRect(X,Y,3,h);
    x.fillStyle='rgba(0,0,0,.42)';x.fillRect(X,Y+h-4,w,4);x.fillRect(X+w-3,Y,3,h);
    x.restore();rr(x,X+.75,Y+.75,w-1.5,h-1.5,r);x.strokeStyle=acc;x.lineWidth=1.5;x.stroke();
  };

  /* ===================== assets opcionais (assets/arcade/) ===================== */
  let VER='';try{VER=window.T3?.arcLoader?.version||(document.currentScript.src.match(/[?&]v=([^&]+)/)||[])[1]||''}catch(e){}
  /* o manifesto começa vazio: nada é requisitado (sem 404) */
  const MAN={},IMG={};
  function loadOne(n){
    if(!MAN[n])return Promise.resolve(null);
    if(IMG[n])return IMG[n].p;
    const img=new Image(),r=IMG[n]={ok:false,img};
    r.p=new Promise(res=>{img.onload=()=>{r.ok=true;res(img)};img.onerror=()=>res(null);img.src='assets/arcade/'+MAN[n]+(VER?'?v='+VER:'')});
    return r.p;
  }
  G.assets={manifest:MAN,
    add(map){Object.assign(MAN,map);return this},
    load:names=>Promise.all((names||Object.keys(MAN)).map(loadOne)),
    get:n=>IMG[n]&&IMG[n].ok?IMG[n].img:null};
  /* imagem do manifesto se já carregou; senão a reserva procedural */
  G.art=(name,fallback)=>{if(MAN[name]){const r=IMG[name];if(!r)loadOne(name);else if(r.ok)return r.img}return typeof fallback==='function'?fallback():fallback};

  /* ===================== pintores de camada (fecham na horizontal) ===================== */
  const wrapX=(x,w,X,r,fn)=>{fn(X);if(X-r<0)fn(X+w);if(X+r>w)fn(X-w)};
  const softDisc=(x,X,Y,R,col,a)=>{const g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,G.rgba(col,a));g.addColorStop(1,G.rgba(col,0));x.fillStyle=g;x.fillRect(X-R,Y-R,R*2,R*2)};
  G.paint={
    sky:stops=>(x,w,h)=>{x.fillStyle=vgrad(x,0,h,stops);x.fillRect(0,0,w,h)},
    stars:({n=90,col='#ffffff',size=1.6,top=0,bottom=.8}={})=>(x,w,h,r)=>{for(let i=0;i<n;i++){const X=r()*(w-4)+2,Y=h*(top+r()*(bottom-top)),s=.5+r()*size;x.fillStyle=G.rgba(col,.25+r()*.7);x.fillRect(X,Y,s,s);if(s>size*.85)softDisc(x,X+s/2,Y+s/2,s*3,col,.28)}},
    ridge:({col='#241a3a',base=.7,amp=.18,k=[1,3,7],edge,fade}={})=>(x,w,h,r)=>{const ph=k.map(()=>r()*TAU),yy=i=>{let v=0,t=0;k.forEach((f,j)=>{const a=1/(j+1);v+=Math.sin(i/w*TAU*f+ph[j])*a;t+=a});return h*(base-v/t*amp)};
      const path=()=>{x.beginPath();x.moveTo(0,yy(0));for(let i=4;i<w;i+=4)x.lineTo(i,yy(i));x.lineTo(w,yy(w))};
      path();x.lineTo(w,h);x.lineTo(0,h);x.closePath();x.fillStyle=vgrad(x,h*(base-amp),h,[col,fade||G.shade(col,-.35)]);x.fill();
      if(edge){path();x.strokeStyle=edge;x.lineWidth=1.5;x.stroke()}},
    spires:({col='#1a1230',n=14,min=.15,max=.5,base=1,edge}={})=>(x,w,h,r)=>{for(let i=0;i<n;i++){const X=(i+r()*.8)*w/n,H=h*(min+r()*(max-min)),W=w/n*(.4+r()*.7),tip=(r()-.5)*W*.5,Y=h*base;
      wrapX(x,w,X,W,X=>{fillPoly(x,[[X-W/2,Y],[X-W*.18,Y-H*.62],[X+tip,Y-H],[X+W*.24,Y-H*.5],[X+W/2,Y]],col);fillPoly(x,[[X+tip,Y-H],[X+W*.24,Y-H*.5],[X+W/2,Y],[X+W*.08,Y]],'rgba(0,0,0,.28)');
        if(edge){x.strokeStyle=edge;x.lineWidth=1;x.beginPath();x.moveTo(X-W/2,Y);x.lineTo(X-W*.18,Y-H*.62);x.lineTo(X+tip,Y-H);x.stroke()}})}
      if(base<1){x.fillStyle=col;x.fillRect(0,h*base-1,w,h*(1-base)+1)}},
    trees:({col='#0d2a1c',n=16,min=.18,max=.45,base=.92}={})=>(x,w,h,r)=>{for(let i=0;i<n;i++){const X=(i+r()*.9)*w/n,H=h*(min+r()*(max-min)),W=H*(.36+r()*.22),Y=h*base;
      wrapX(x,w,X,W,X=>{x.fillStyle=col;x.fillRect(X-W*.06,Y-H*.35,W*.12,H*.35);for(let k=0;k<4;k++){const y=Y-H*.2-k*H*.2,ww=W*(1-k*.2)/2;fillPoly(x,[[X-ww,y],[X,y-H*.34],[X+ww,y]],col);fillPoly(x,[[X,y-H*.34],[X+ww,y],[X,y]],'rgba(0,0,0,.2)')}})}
      x.fillStyle=col;x.fillRect(0,h*base-1,w,h*(1-base)+1)},
    pillars:({col='#0f2a36',n=7,min=.35,max=.7,base=.95,edge}={})=>(x,w,h,r)=>{for(let i=0;i<n;i++){const X=(i+.2+r()*.5)*w/n,H=h*(min+r()*(max-min)),W=w/n*(.18+r()*.14),Y=h*base,broke=r()<.3;
      wrapX(x,w,X,W*2,X=>{x.fillStyle=col;x.fillRect(X-W/2,Y-H,W,H);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(X+W*.12,Y-H,W*.38,H);x.fillStyle='rgba(255,255,255,.07)';x.fillRect(X-W*.28,Y-H,W*.1,H);
        x.fillStyle=col;x.fillRect(X-W*.75,Y-6,W*1.5,6);if(broke)fillPoly(x,[[X-W/2,Y-H],[X-W*.15,Y-H-W*.4],[X+W*.1,Y-H-W*.05],[X+W/2,Y-H-W*.3],[X+W/2,Y-H]],col);else{x.fillRect(X-W*.72,Y-H-6,W*1.44,6);x.fillRect(X-W*.9,Y-H-11,W*1.8,5)}
        if(edge){x.fillStyle=edge;x.fillRect(X-W/2,Y-H,1.2,H)}})}
      x.fillStyle=col;x.fillRect(0,h*base-1,w,h*(1-base)+1)},
    nebula:({cols=['#6a3fb0','#2f6fb0'],n=8,a=.28,top=.05,bottom=.7}={})=>(x,w,h,r)=>{for(let i=0;i<n;i++){const X=r()*w,Y=h*(top+r()*(bottom-top)),R=Math.min(w,h)*(.18+r()*.3),c=cols[i%cols.length];wrapX(x,w,X,R,X=>softDisc(x,X,Y,R,c,a*(.5+r()*.5)))}},
    clouds:({col='#ffffff',n=6,a=.16,top=.08,bottom=.5}={})=>(x,w,h,r)=>{for(let i=0;i<n;i++){const X=r()*w,Y=h*(top+r()*(bottom-top)),R=18+r()*34,parts=[0,1,2,3,4].map(k=>[(k-2)*R*.55,(r()-.5)*R*.35,R*(.45+r()*.4)]);
      wrapX(x,w,X,R*2.4,X=>parts.forEach(([u,v,q])=>softDisc(x,X+u,Y+v,q,col,a)))}},
    fog:({col='#ffffff',a=.22,from=.55}={})=>(x,w,h,r)=>{x.fillStyle=vgrad(x,h*from,h,[G.rgba(col,0),G.rgba(col,a)]);x.fillRect(0,h*from,w,h*(1-from));
      for(let i=0;i<8;i++){const X=r()*w,Y=h*(from+r()*(1-from)),R=40+r()*70;wrapX(x,w,X,R,X=>softDisc(x,X,Y,R,col,a*.4))}},
  };

  /* ===================== paralaxe ===================== */
  /* camada: {paint, w, h, y, speed, vy, drift (px/s), alpha, s}
     speed 0 = parado, 1 = junto com a câmera. */
  G.parallax=(id,W,H,layers)=>{
    const L=layers.map((l,i)=>({speed:0,vy:0,drift:0,alpha:1,y:0,w:Math.round(W),h:Math.round(H),s:1,...l,key:`px:${id}:${W}x${H}:${i}`}));
    return{layers:L,
      /* from/to desenham só parte das camadas (ex.: a névoa por cima dos sprites) */
      draw(x,camX=0,camY=0,t=0,{from=0,to=L.length}={}){
        const red=G.reduced(),k=Math.abs(x.getTransform?x.getTransform().a:1)||1,base=x.globalAlpha;
        for(let i=from;i<to&&i<L.length;i++){const l=L[i],img=bake(l.key,l.w,l.h,l.paint,{s:l.s});
          const sp=red&&l.speed<1?0:l.speed,off=camX*sp+(red?0:l.drift*t),y=l.y-(red?0:camY*l.vy);
          x.globalAlpha=base*l.alpha;
          for(let X=-mod(off,l.w);X<W;X+=l.w){const a=Math.round(X*k)/k,b=Math.round((X+l.w)*k)/k;x.drawImage(img,a,y,b-a,l.h)}}
        x.globalAlpha=base;
      }};
  };
  const SCENES={
    fe:p=>[{paint:p.sky(['#1f1533','#6e3442','#d98f4a'])},{paint:p.clouds({col:'#ffd9a0',n:7,a:.14}),speed:.04,drift:5},{paint:p.ridge({col:'#6b3a46',base:.66,amp:.16}),speed:.14},{paint:p.pillars({col:'#3c2236',n:6,min:.18,max:.42}),speed:.32},{paint:p.ridge({col:'#241322',base:.88,amp:.08,k:[2,5,11]}),speed:.55}],
    natureza:p=>[{paint:p.sky(['#04110d','#103527','#3d7a52'])},{paint:p.stars({n:40,col:'#d9ffe6',bottom:.45}),speed:.03},{paint:p.ridge({col:'#1d4a37',base:.62,amp:.15}),speed:.12},{paint:p.trees({col:'#123424',n:18,min:.18,max:.38,base:.82}),speed:.3},{paint:p.trees({col:'#071a12',n:11,min:.25,max:.5,base:.94}),speed:.55},{paint:p.fog({col:'#a8e8c0',a:.18}),speed:.7,drift:9}],
    inexistencia:p=>[{paint:p.sky(['#030208','#120c26','#2c2150'])},{paint:p.stars({n:110,col:'#d9cfff'}),speed:.03},{paint:p.nebula({cols:['#5a3aa8','#25306a'],n:7,a:.24}),speed:.07,drift:3},{paint:p.spires({col:'#231a40',n:13,min:.18,max:.46}),speed:.22},{paint:p.spires({col:'#0d0919',n:9,min:.1,max:.3,edge:'rgba(185,166,255,.35)'}),speed:.5}],
    ilusao:p=>[{paint:p.sky(['#12071f','#46164e','#a9468a'])},{paint:p.stars({n:70,col:'#ffd6f4'}),speed:.04},{paint:p.nebula({cols:['#ff7ad0','#7a5aff','#4ad0e0'],n:9,a:.2}),speed:.08,drift:6},{paint:p.spires({col:'#5c2266',n:10,min:.2,max:.5,edge:'rgba(255,155,224,.5)'}),speed:.24},{paint:p.ridge({col:'#200a2a',base:.87,amp:.09}),speed:.52}],
    verdade:p=>[{paint:p.sky(['#031019','#0b2e42','#357f92'])},{paint:p.stars({n:60,col:'#d6f6ff',bottom:.5}),speed:.03},{paint:p.pillars({col:'#164658',n:9,min:.3,max:.55,base:.86}),speed:.16},{paint:p.pillars({col:'#08222e',n:5,min:.45,max:.72,edge:'rgba(127,227,255,.3)'}),speed:.4},{paint:p.fog({col:'#bff0ff',a:.16}),speed:.6,drift:7}],
    espaco:p=>[{paint:p.sky(['#02030a','#0a0c22','#161338'])},{paint:p.stars({n:140,size:1.1,bottom:1}),speed:.02},{paint:p.nebula({cols:['#3a4ab8','#8a3a9a','#1f7a8a'],n:10,a:.22,bottom:.95}),speed:.06,drift:2},{paint:p.stars({n:45,size:2.4,bottom:1}),speed:.18,drift:4}],
    cripta:p=>[{paint:p.sky(['#0a0710','#19121f','#2a1c24'])},{paint:p.pillars({col:'#241a2a',n:10,min:.55,max:.75,base:.9}),speed:.12},{paint:p.pillars({col:'#120c16',n:5,min:.7,max:.9,edge:'rgba(255,200,130,.16)'}),speed:.35},{paint:p.fog({col:'#8a7aa0',a:.2}),speed:.5,drift:6}],
  };
  G.scenes=Object.keys(SCENES);
  /* cenário pronto: scene('fe'|'natureza'|'inexistencia'|'ilusao'|'verdade'|'espaco'|'cripta',W,H,{seed}) */
  G.scene=(name,W,H,{seed=1}={})=>{const n=SCENES[name]?name:'inexistencia';return G.parallax(`sc-${n}-${seed}`,W,H,SCENES[n](G.paint))};

  /* paralaxe VERTICAL (escaladas e quedas): cada camada fecha de cima a baixo.
     Mesma forma de camada do parallax; camY cresce quando a câmera sobe. */
  G.vparallax=(id,W,H,layers)=>{
    const L=layers.map((l,i)=>({speed:0,drift:0,alpha:1,w:Math.round(W),h:Math.round(H),s:1,...l,key:`vp:${id}:${W}x${H}:${i}`}));
    return{layers:L,
      draw(x,camY=0,t=0,{from=0,to=L.length}={}){
        const red=G.reduced(),k=Math.abs(x.getTransform?x.getTransform().d:1)||1,base=x.globalAlpha;
        for(let i=from;i<to&&i<L.length;i++){const l=L[i],img=bake(l.key,l.w,l.h,l.paint,{s:l.s});
          const off=(red?0:camY*l.speed+l.drift*t);
          x.globalAlpha=base*l.alpha;
          for(let Y=mod(off,l.h)-l.h;Y<H;Y+=l.h){if(Y+l.h<=0)continue;const a=Math.round(Y*k)/k,b=Math.round((Y+l.h)*k)/k;x.drawImage(img,0,a,l.w,b-a)}}
        x.globalAlpha=base;
      }};
  };
  /* desenha um elemento repetido nas bordas, para a camada fechar. fn não pode sortear. */
  G.wrap=(x,w,h,fn,{vert=false}={})=>{for(let i=-1;i<2;i++){x.save();x.translate(vert?0:i*w,vert?i*h:0);fn();x.restore()}};
  /* polígono preenchido [[x,y],...] */
  G.poly=(x,pts,col)=>fillPoly(x,pts,col);

  /* ===================== luz, sombra e acabamento ===================== */
  const dot=col=>bake('dot:'+col,96,96,x=>{const g=x.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,G.rgba(col,1));g.addColorStop(.22,G.rgba(col,.62));g.addColorStop(.55,G.rgba(col,.2));g.addColorStop(1,G.rgba(col,0));x.fillStyle=g;x.fillRect(0,0,96,96)});
  /* brilho aditivo (substitui shadowBlur). Use cores fixas: cada cor vira 1 sprite. */
  G.glow=(x,cx,cy,r,col='#ffd36b',a=.6,{add=true,sy=1}={})=>{if(a<=0||r<=0)return;const o=x.globalCompositeOperation,ga=x.globalAlpha;
    if(add)x.globalCompositeOperation='lighter';x.globalAlpha=ga*Math.min(1,a);x.drawImage(dot(col),cx-r,cy-r*sy,r*2,r*2*sy);x.globalAlpha=ga;x.globalCompositeOperation=o};
  /* luz ambiente: escurece a cena e abre as luzes (mapa em baixa resolução) */
  G.lights=(W,H,{dark=.55,color='#05030c',res=.25}={})=>{
    const c=mk(W*res,H*res),lx=c.getContext('2d'),q=[];
    return{canvas:c,
      begin(d){q.length=0;if(d!=null)dark=d;return this},
      add(X,Y,r,col,i=1){if(q.length<(G.low()?12:28))q.push([X,Y,r,col,i]);return this},
      apply(x,{glow=.22}={}){
        lx.globalCompositeOperation='source-over';lx.globalAlpha=1;lx.clearRect(0,0,c.width,c.height);
        lx.globalAlpha=clamp(dark,0,1);lx.fillStyle=color;lx.fillRect(0,0,c.width,c.height);
        lx.globalCompositeOperation='destination-out';const d=dot('#000000');
        for(const[X,Y,r,,i]of q){lx.globalAlpha=clamp(i,0,1);lx.drawImage(d,(X-r)*res,(Y-r)*res,r*2*res,r*2*res);lx.drawImage(d,(X-r*.55)*res,(Y-r*.55)*res,r*1.1*res,r*1.1*res)}
        x.drawImage(c,0,0,W,H);
        if(glow>0)for(const[X,Y,r,col,i]of q)if(col)G.glow(x,X,Y,r*.8,col,glow*i);
        return this}};
  };
  /* feixes de luz girando devagar */
  G.rays=(x,cx,cy,{n=7,len=260,width=.2,col='#fff3c0',a=.12,t=0,from=0,spread=TAU}={})=>{
    const img=bake('ray:'+col,128,64,g=>{for(let i=0;i<8;i++){g.fillStyle=vgradX(g,128,col,.16);g.beginPath();g.moveTo(0,32);g.lineTo(128,i*4);g.lineTo(128,64-i*4);g.closePath();g.fill()}});
    const rot=G.reduced()?0:t*.08;
    for(let i=0;i<n;i++){const an=from+rot+i*spread/n;x.save();x.globalCompositeOperation='lighter';x.globalAlpha*=a;x.translate(cx,cy);x.rotate(an);x.drawImage(img,0,-len*width/2,len,len*width);x.restore()}
  };
  function vgradX(x,w,col,a){const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,G.rgba(col,a*2));g.addColorStop(1,G.rgba(col,0));return g}
  /* sombra de contato no chão; alt = altura do objeto acima do chão */
  G.shadow=(x,cx,groundY,w,{alt=0,alpha=.45,h}={})=>{const k=1/(1+Math.max(0,alt)/110),W=w*(.55+.45*k),H=h??w*.24;
    const img=bake('contact',96,32,g=>{g.translate(48,16);g.scale(1,1/3);const q=g.createRadialGradient(0,0,0,0,0,48);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(.55,'rgba(0,0,0,.65)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(-48,-48,96,96)});
    const ga=x.globalAlpha;x.globalAlpha=ga*alpha*k;x.drawImage(img,cx-W/2,groundY-H*k/2,W,H*k);x.globalAlpha=ga};
  G.vignette=(x,W,H,{a=.5,col='#000000'}={})=>{
    const img=bake(`vg:${W}x${H}:${col}`,W/2,H/2,(g,w,h)=>{g.translate(w/2,h/2);g.scale(w/2,h/2);const q=g.createRadialGradient(0,0,.55,0,0,1.42);q.addColorStop(0,G.rgba(col,0));q.addColorStop(.55,G.rgba(col,.5));q.addColorStop(1,G.rgba(col,1));g.fillStyle=q;g.fillRect(-1,-1,2,2)});
    const ga=x.globalAlpha;x.globalAlpha=ga*a;x.drawImage(img,0,0,W,H);x.globalAlpha=ga};
  G.scanlines=(x,W,H,a=.1)=>G.fillTile(x,bake('scan',4,4,g=>{g.fillStyle='#000';g.fillRect(0,0,4,1.4)},{s:2}),0,0,W,H,{alpha:a});

  /* ambiente sem estado: ambient('poeira'|'brasas'|'folhas'|'neve'|'chuva'|'motes'|'vagalumes',{W,H,n,col,seed}) */
  const AMB={poeira:{vx:7,vy:5,s:1.8,col:'#f4ead6',a:.35},brasas:{vx:6,vy:-38,s:2.6,col:'#ff9a3c',a:.8,add:1},folhas:{vx:-34,vy:34,s:5,col:'#6fcf6a',a:.75,sway:18},
    neve:{vx:-8,vy:30,s:2.4,col:'#eef6ff',a:.75,sway:10},chuva:{vx:-90,vy:520,s:1.2,col:'#a8c8ff',a:.4},motes:{vx:3,vy:-9,s:3.2,col:'#b9a6ff',a:.55,add:1,sway:14},vagalumes:{vx:4,vy:-3,s:3.6,col:'#e8ff8a',a:.9,add:1,sway:26}};
  G.ambient=(kind,{W=800,H=450,n=34,col,seed=7}={})=>{
    const A=AMB[kind]||AMB.poeira,r=G.rng(seed+hash(kind)),C=col||A.col,P=Array.from({length:n},()=>[r(),r(),.5+r()*.8,r()*TAU]);
    return{draw(x,t=0,camX=0){
      const red=G.reduced();if(red){t=0;camX=0}
      const m=G.low()?Math.ceil(n/2):n,ga=x.globalAlpha,o=x.globalCompositeOperation;if(A.add)x.globalCompositeOperation='lighter';
      for(let i=0;i<m;i++){const[a,b,k,ph]=P[i],X=mod(a*(W+40)+A.vx*k*t-camX*k*.25+Math.sin(t*k+ph)*(A.sway||0),W+40)-20,Y=mod(b*(H+40)+A.vy*k*t,H+40)-20,s=A.s*k;
        x.globalAlpha=ga*A.a*(kind==='vagalumes'?.35+.65*Math.abs(Math.sin(t*1.7*k+ph)):1);
        if(kind==='chuva'){x.strokeStyle=C;x.lineWidth=s;x.beginPath();x.moveTo(X,Y);x.lineTo(X+3,Y-14*k);x.stroke()}
        else if(kind==='folhas'){x.fillStyle=C;x.beginPath();x.ellipse(X,Y,s,s*.45,t*k*1.6+ph,0,TAU);x.fill()}
        else x.drawImage(dot(C),X-s*2,Y-s*2,s*4,s*4)}
      x.globalAlpha=ga;x.globalCompositeOperation=o}};
  };

  /* ===================== partículas (estende o FX20) ===================== */
  /* tipos novos para C.fx.burst({kind}): faisca, brilho, estilhaco, fumaca, onda, brasa, folha, confete */
  const KIND={
    faisca(x,p,a){x.globalCompositeOperation='lighter';x.strokeStyle=p.col;x.lineWidth=Math.max(1,p.s*.8);x.lineCap='round';x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*.04,p.y-p.vy*.04);x.stroke()},
    brilho(x,p){x.globalCompositeOperation='lighter';const r=p.s*3.4;x.drawImage(dot(p.col),p.x-r,p.y-r,r*2,r*2)},
    estilhaco(x,p){x.translate(p.x,p.y);x.rotate(p.r);fillPoly(x,[[p.s*2,0],[-p.s,p.s*1.1],[-p.s*.6,-p.s]],p.col);fillPoly(x,[[p.s*2,0],[-p.s*.6,-p.s],[0,0]],'rgba(255,255,255,.4)')},
    fumaca(x,p,a,k){x.globalAlpha=a*.42;const r=p.s*(2+k*5);x.drawImage(dot(p.col),p.x-r,p.y-r,r*2,r*2)},
    onda(x,p,a,k){x.globalCompositeOperation='lighter';x.strokeStyle=p.col;x.lineWidth=Math.max(.6,p.s*(1-k));x.beginPath();x.arc(p.x,p.y,p.s*(1+(1-(1-k)*(1-k))*11),0,TAU);x.stroke()},
    brasa(x,p){x.globalCompositeOperation='lighter';const r=p.s*(2+Math.sin(p.r*3)*.6);x.drawImage(dot(p.col),p.x-r,p.y-r,r*2,r*2);x.fillStyle='#fff6d0';x.fillRect(p.x-p.s*.35,p.y-p.s*.35,p.s*.7,p.s*.7)},
    folha(x,p){x.fillStyle=p.col;x.beginPath();x.ellipse(p.x,p.y,p.s*1.8,p.s*.8,p.r,0,TAU);x.fill()},
    confete(x,p){x.translate(p.x,p.y);x.rotate(p.r*.7);x.scale(1,Math.cos(p.r*2));x.fillStyle=p.col;x.fillRect(-p.s*1.2,-p.s*.8,p.s*2.4,p.s*1.6)},
  };
  if(typeof fxDraw20==='function'){
    const _fd=fxDraw20;
    fxDraw20=function(x,W,H){
      const all=FX20.p;
      if(!all.some(p=>KIND[p.k]))return _fd.apply(this,arguments);
      const old=[];
      for(const p of all){const f=KIND[p.k];if(!f){old.push(p);continue}
        const k=clamp(p.t/p.life,0,1),a=1-k;x.save();x.globalAlpha=a;try{f(x,p,a,k)}catch(e){}x.restore()}
      FX20.p=old;
      try{return _fd.apply(this,arguments)}finally{FX20.p=all}
    };
  }
  const EMIT={
    impacto:c=>[{kind:'onda',n:1,sp:0,g:0,size:5,life:.32,col:c||'#ffffff'},{kind:'faisca',n:14,sp:340,g:420,size:2.4,life:.34,col:c?[c,'#fff']:['#ffd36b','#fff']}],
    explosao:c=>[{kind:'onda',n:1,sp:0,g:0,size:9,life:.45,col:c||'#ffb25a'},{kind:'fumaca',n:8,sp:90,g:-40,size:7,life:.9,col:'#6a5a68'},{kind:'brasa',n:18,sp:240,g:260,size:2.8,life:.8,col:c||['#ff9a3c','#ffd36b']},{kind:'estilhaco',n:8,sp:260,g:520,size:3,life:.7,col:c||'#c8b8d8'}],
    brilho:c=>[{kind:'brilho',n:10,sp:80,g:-40,size:2.6,life:.7,col:c||'#ffd36b'},{kind:'star',n:5,sp:130,g:60,size:2.2,life:.6,col:'#ffffff'}],
    coleta:c=>[{kind:'onda',n:1,sp:0,g:0,size:3.4,life:.3,col:c||'#ffd36b'},{kind:'brilho',n:7,sp:110,g:-20,size:2,life:.45,col:c||'#ffd36b'}],
    poeira:c=>[{kind:'fumaca',n:5,sp:70,g:-20,size:3.4,life:.45,col:c||'#b8a88a',ang:-Math.PI/2,spread:2.6}],
    rastro:c=>[{kind:'brilho',n:2,sp:22,g:0,size:2.4,life:.35,col:c||'#8fe8ff'}],
    fumaca:c=>[{kind:'fumaca',n:6,sp:34,g:-50,size:5,life:1.1,col:c||'#8a7a90'}],
    estilhacos:c=>[{kind:'estilhaco',n:14,sp:240,g:560,size:3,life:.75,col:c||['#b9a6ff','#e8e0ff']}],
    folhas:c=>[{kind:'folha',n:10,sp:110,g:90,size:2.8,life:1,col:c||['#6fcf6a','#b8e07a']}],
    confete:()=>[{kind:'confete',n:48,sp:330,g:360,size:3,life:1.5,col:['#ffd36b','#7dffa8','#b9a6ff','#ff9be0','#7fe3ff']}],
  };
  G.emitters=Object.keys(EMIT);
  /* emit('impacto'|...,x,y,{col,amount,ang,spread,size}) — usa o mesmo FX20 do C.fx */
  G.emit=(preset,X,Y,{col,amount=1,ang,spread,size=1}={})=>{
    const f=EMIT[preset];if(!f||typeof fx20==='undefined')return;
    const red=G.reduced(),q=amount*(red?.3:G.low()?.6:1)*(window.tulpaQF??1);
    for(const o of f(col)){if(red&&o.kind==='onda')continue;const b={...o,n:Math.max(1,Math.round(o.n*q)),size:o.size*size,grav:o.g};if(ang!=null)b.ang=ang;if(spread!=null)b.spread=spread;fx20.burst(X,Y,b)}
  };

  /* ===================== hit-stop (só a imagem) ===================== */
  /* O laço, o step, os timers, a rede e o RNG seguem normais: apenas o
     quadro do impacto fica na tela por alguns milissegundos. */
  const HS={until:0,cool:0,fresh:false,zoom:0,snap:null};
  G.hitstop=(ms=70,{zoom=.012}={})=>{
    if(G.reduced())return false;
    const now=performance.now();if(now<HS.cool)return false;
    HS.until=now+clamp(ms,16,140);HS.cool=HS.until+120;HS.fresh=true;HS.zoom=zoom;return true;
  };
  G.frozen=()=>performance.now()<HS.until;
  function present(){
    if(!HS.until)return;
    if(performance.now()>=HS.until){HS.until=0;return}
    const cv=MG.cv,x=MG.x;if(!cv||!x)return;
    const s=HS.snap||(HS.snap=mk(1,1));
    if(HS.fresh||s.width!==cv.width||s.height!==cv.height){
      HS.fresh=false;if(s.width!==cv.width||s.height!==cv.height){s.width=cv.width;s.height=cv.height}
      const g=s.getContext('2d');g.clearRect(0,0,s.width,s.height);g.drawImage(cv,0,0);return}
    const z=HS.zoom,w=cv.width,h=cv.height;
    x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.drawImage(s,-w*z/2,-h*z/2,w*(1+z),h*(1+z));x.restore();
  }
  /* atalho: congela, treme e solta faíscas. force 0.5 (leve) a 2 (pesado) */
  G.impact=(X,Y,{col,force=1}={})=>{G.hitstop(35+35*force);if(typeof fx20!=='undefined')fx20.shake(4*force,.12+.08*force);G.emit('impacto',X,Y,{col,amount:Math.min(2,force),size:.8+.2*force})};
  G.reset=()=>{CMB.clear();HS.until=0;HS.cool=0;HS.fresh=false;PERF.low=false;PERF.last=0;PERF.sum=0;PERF.n=0;PERF.bad=0;PERF.good=0};

  /* ===================== combos, estouros e tom crescente ===================== */
  /* Só enfeite: usa as partículas, os textos flutuantes e o tremor do C.fx.
     Nada aqui mexe em regra, rede, RNG ou pontuação do jogo. */
  const CMB=new Map();
  const som=()=>typeof vol5==='function'&&vol5()&&typeof actx==='function'&&actx();
  const vibra=p=>{try{if(!G.reduced()&&window.T3?.ost?.prefs?.().vib)navigator.vibrate?.(p)}catch(e){}};
  /* tom que sobe um passo a cada acerto seguido (até duas oitavas) */
  G.tone=(step=0,{type='triangle',base=392,gain=.05}={})=>{
    try{const c=som();if(!c)return false;const t=c.currentTime+.01,f=base*Math.pow(2,Math.min(24,Math.max(0,step)*2)/12);
      o5(type,f,t,.09,{gain,wet:.3});o5('sine',f*1.5,t+.05,.13,{gain:gain*.6,wet:.4});return true}catch(e){return false}
  };
  G.shake=(force=1)=>{if(!G.reduced()&&typeof fx20!=='undefined')fx20.shake(4*force,.12+.08*force)};
  G.pop=(X,Y,txt,{col='#ffd36b',size=22,life=.95}={})=>{if(typeof fx20!=='undefined')fx20.float(X,Y,txt,{col,size,life,rise:G.reduced()?0:56})};
  G.confetti=(X,Y,amount=1)=>G.emit('confete',X,Y,{amount});
  G.comboText=n=>n>=5?'Imparável, '+n+'x':n+'x';
  /* acertos seguidos dentro da janela viram combo: texto, som, tremor e confete */
  G.combo=(X,Y,{key='c',window:win=2500,col='#ffd36b',min=2,quiet=false}={})=>{
    const now=performance.now();let q=CMB.get(key);
    if(!q||now-q.t>win)q={n:0,t:now};
    q.n++;q.t=now;CMB.set(key,q);
    if(!quiet)G.tone(q.n-1);
    if(q.n>=min){
      G.pop(X,Y,G.comboText(q.n),{col,size:Math.min(42,20+q.n*3),life:1.1});
      if(q.n>=3){G.shake(Math.min(2,q.n*.35));vibra(18)}
      if(q.n===5)G.confetti(X,Y,1);
    }
    return q.n;
  };
  G.comboBreak=key=>{CMB.delete(key)};
  G.comboCount=key=>CMB.get(key)?.n||0;
  /* momento grande: congela, treme, estoura confete e toca o arpejo */
  G.celebrate=(X,Y,{col}={})=>{
    G.hitstop(70);G.shake(1.4);G.emit('explosao',X,Y,{col,amount:.8});G.confetti(X,Y,1.6);vibra([20,40,30]);
    [0,3,5,8].forEach((s,i)=>setTimeout(()=>G.tone(s,{base:523}),i*90));
  };

  /* ===================== HUD ===================== */
  /* ícones vetoriais 24x24 (mesmo desenho no canvas e no HUD em HTML) */
  const ICONS={
    coracao:'M12 21C7 17 2.5 13.4 2.5 8.8c0-3.2 2.4-5.3 5.1-5.3 1.8 0 3.4 1 4.4 2.6 1-1.6 2.6-2.6 4.4-2.6 2.7 0 5.1 2.1 5.1 5.3C21.5 13.4 17 17 12 21z',
    estrela:'M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z',
    moeda:'M12 2a10 10 0 100 20 10 10 0 100-20zM12 5.5a6.5 6.5 0 110 13 6.5 6.5 0 110-13zM12 8l-2.6 4 2.6 4 2.6-4z',
    raio:'M13.5 2L4 14h6l-1.5 8L19 9.500h-6z',
    escudo:'M12 2l8 3v6c0 5.200-3.400 9.200-8 11-4.600-1.800-8-5.800-8-11V5z',
    caveira:'M12 2C7 2 3.5 5.500 3.500 10c0 2.700 1.300 4.700 3.500 6v5h3v-2h1v2h2v-2h1v2h3v-5c2.200-1.300 3.500-3.300 3.500-6 0-4.500-3.500-8-8.500-8zM8.500 8.500a2.2 2.2 0 110 4.400 2.200 2.200 0 110-4.400zM15.500 8.500a2.2 2.2 0 110 4.400 2.200 2.200 0 110-4.400z',
    relogio:'M12 2a10 10 0 100 20 10 10 0 100-20zM12 4.500a7.500 7.500 0 110 15 7.500 7.500 0 110-15zM11 7h2v4.600l3.500 2.100-1 1.700L11 12.800z',
    olho:'M12 5C6.500 5 2.500 9.500 1.500 12c1 2.500 5 7 10.500 7s9.500-4.500 10.500-7c-1-2.500-5-7-10.500-7zM12 8a4 4 0 110 8 4 4 0 110-8zM12 10.200a1.800 1.800 0 100 3.600 1.800 1.800 0 100-3.600z',
    chama:'M12.500 2c.5 4-6 6.500-6 12 0 4.400 2.500 8 5.500 8s6-3 6-7.500c0-2.500-1-4.500-2.500-6 0 2-1 3-2 3.500 1-4 .5-7.500-1-10z',
    alvo:'M12 2a10 10 0 100 20 10 10 0 100-20zM12 5a7 7 0 110 14 7 7 0 110-14zM12 8a4 4 0 100 8 4 4 0 100-8z',
    coroa:'M3 7l4.500 4L12 4l4.500 7L21 7l-2 12H5z',
    gota:'M12 2c-3 5-7 8.800-7 13a7 7 0 0014 0c0-4.200-4-8-7-13z',
    trofeu:'M6 3h12v2h3v3c0 2.500-1.800 4.300-4.100 4.500-.8 1.800-2.200 3-3.9 3.400V18h3v3H8v-3h3v-2.100c-1.700-.4-3.1-1.6-3.9-3.4C4.800 12.300 3 10.500 3 8V5h3z',
    bandeira:'M5 2h2v20H5zM8 3h11l-3 4.500 3 4.500H8z',
    nota:'M9 3l12-2v14.5a3.5 3.5 0 11-2-3.2V5.3L11 6.7v11.8a3.5 3.5 0 11-2-3.2z',
    chave:'M8 2a6 6 0 105.2 9H14v3h3v3h3v3h3v-5l-8.2-8.2A6 6 0 008 2zM6.5 5.5a2.2 2.2 0 110 4.4 2.2 2.2 0 110-4.4z',
    cadeado:'M12 2a5.5 5.5 0 00-5.5 5.5V10H5v12h14V10h-1.5V7.5A5.5 5.5 0 0012 2zM12 4.5a3 3 0 013 3V10H9V7.5a3 3 0 013-3zM12 13.5a2 2 0 011 3.7v2.3h-2v-2.3a2 2 0 011-3.7z',
    folha:'M20 3C10 3 4 8 4 15c0 1.5.3 2.8.8 4L3 21l1.5 1.2 1.8-2c1.2.8 2.7 1.3 4.2 1.3C18 21.5 21 13 20 3zM7 18c2-5 5.5-8 10-10-3.5 3-6.5 6-8.5 11z',
    nuvem:'M7 19a5 5 0 01-.6-10A6.5 6.5 0 0119 10.5 4.3 4.3 0 0118 19z',
    sol:'M12 7a5 5 0 110 10 5 5 0 110-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM3.5 5L5 3.5l2.8 2.8-1.5 1.5zM16.2 17.7l1.5-1.5 2.8 2.8-1.5 1.5zM3.5 19l2.8-2.8 1.5 1.5L5 20.5zM16.2 6.3L19 3.5 20.5 5l-2.8 2.8z',
    espiral:'M12 2a10 10 0 11-10 10h3a7 7 0 107-7 4.5 4.5 0 000 9 3 3 0 000-6v3.4a1.6 1.6 0 110-3.2V5.9a6.1 6.1 0 110 12.2A6.6 6.6 0 0112 2z',
    seta:'M12 2l9 10h-5v10H8V12H3z',
    lua:'M12 2a10 10 0 100 20 10 10 0 100-20zM12 4.500v15a7.500 7.500 0 010-15z',
    brilho:'M12 1l2.600 6.500L21.500 6l-4 6 4 6-6.900-1.500L12 23l-2.600-6.500L2.500 18l4-6-4-6 6.900 1.500z',
    mais:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    ima:'M4 3h5v9a3 3 0 006 0V3h5v9a8 8 0 01-16 0zM4 3h5v3.500H4zM15 3h5v3.500h-5z',
    ampulheta:'M5 2h14v3h-1.500c0 3-1.500 5-3.500 7 2 2 3.500 4 3.500 7H19v3H5v-3h1.500c0-3 1.500-5 3.500-7-2-2-3.500-4-3.500-7H5zM9 5c0 2 1.500 3.500 3 5 1.500-1.500 3-3 3-5z',
    caldeirao:'M3 7h18v3h-1c1 6-2 10-5 10.500l1 2h-2.500l-.8-1.500h-1.400l-.8 1.500H8l1-2C6 20 3 16 4 10H3zM8 1.500a2 2 0 110 4 2 2 0 110-4zM15 2.500a1.500 1.500 0 110 3 1.500 1.500 0 110-3z',
    ondas:'M2 7c3-3.500 6-3.500 10 0 3 2.500 6 2.500 10 0v3.500c-4 3-7 3-10 .5-4-3-7-3-10 0zM2 15c3-3.500 6-3.500 10 0 3 2.500 6 2.500 10 0v3.500c-4 3-7 3-10 .5-4-3-7-3-10 0z',
  };
  /* sigilos dos 5 Elementos, na ordem do EL12 (Natureza, Inexistência, Ilusão, Verdade, Fé) */
  G.sigils=['folha','lua','espiral','olho','brilho'];
  const P2D={};
  G.icons=Object.keys(ICONS);
  G.icon=(x,name,cx,cy,size=18,col='#ffd36b')=>{const d=ICONS[name];if(!d)return;const p=P2D[name]||(P2D[name]=new Path2D(d));
    x.save();x.translate(cx-size/2,cy-size/2);x.scale(size/24,size/24);x.fillStyle=col;x.fill(p,'evenodd');x.restore()};
  /* quantos px de tela vale 1 unidade lógica do canvas (≈0,45 num celular de 390 px) */
  G.cssScale=()=>{try{const w=parseFloat(MG.cv.style.width);return w>0&&MG.W?w/MG.W:1}catch(e){return 1}};
  /* tamanho de fonte lógico que nunca fica menor que minCss px na tela */
  G.fs=(size,minCss=11)=>Math.max(size,minCss/G.cssScale());
  const font=(w,s)=>`${w} ${s}px ${FONT}`;
  G.hud={
    text(x,str,X,Y,{size=16,col='#f4ead6',al='left',bl='middle',w=700,stroke=3,min=11,max}={}){
      const s=G.fs(size,min);x.save();x.font=font(w,s);x.textAlign=al;x.textBaseline=bl;
      /* tinta escura sobre papel não leva contorno: ele viraria borrão */
      if(stroke&&luz(col)>88){x.lineJoin='round';x.lineWidth=Math.max(stroke,s*.18);x.strokeStyle='rgba(8,4,14,.82)';x.strokeText(str,X,Y,max)}
      x.fillStyle=col;x.fillText(str,X,Y,max);x.restore();return s},
    panel(x,X,Y,w,h,{r=10,acc='#ffd36b',a=.86}={}){
      const W=Math.max(8,Math.round(w)),H=Math.max(8,Math.round(h));
      const img=bake(`pan:${W}x${H}:${r}:${acc}`,W+4,H+4,g=>{g.translate(2,2);
        rr(g,0,0,W,H,r);g.fillStyle=vgrad(g,0,H,['#2b2139','#140e1f']);g.fill();
        g.strokeStyle=G.rgba(acc,.55);g.lineWidth=1.5;g.stroke();rr(g,2.5,2.5,W-5,H-5,Math.max(0,r-2.5));g.strokeStyle='rgba(255,255,255,.09)';g.lineWidth=1;g.stroke();
        g.fillStyle=acc;const L=Math.min(14,W/4,H/3);[[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]].forEach(([u,v,i,j])=>{g.fillRect(u+(i<0?-L:0),v+(j<0?-2:0),L,2);g.fillRect(u+(i<0?-2:0),v+(j<0?-L:0),2,L)})},{s:2});
      const ga=x.globalAlpha;x.globalAlpha=ga*a;x.drawImage(img,X-2,Y-2,W+4,H+4);x.globalAlpha=ga},
    /* v e ghost entre 0 e 1 */
    bar(x,X,Y,w,h,v,{col='#7dffa8',bg='#1a1226',ghost,segs=0,label,val}={}){
      v=clamp(v||0,0,1);x.save();rr(x,X-1.5,Y-1.5,w+3,h+3,h/2+1.5);x.fillStyle='rgba(8,4,14,.8)';x.fill();
      rr(x,X,Y,w,h,h/2);x.clip();x.fillStyle=bg;x.fillRect(X,Y,w,h);
      if(ghost!=null&&ghost>v){x.fillStyle='rgba(255,255,255,.55)';x.fillRect(X,Y,w*clamp(ghost,0,1),h)}
      x.fillStyle=col;x.fillRect(X,Y,w*v,h);x.fillStyle='rgba(255,255,255,.3)';x.fillRect(X,Y,w*v,h*.35);x.fillStyle='rgba(0,0,0,.22)';x.fillRect(X,Y+h*.72,w*v,h*.28);
      if(segs>1){x.fillStyle='rgba(8,4,14,.7)';for(let i=1;i<segs;i++)x.fillRect(X+w*i/segs-.75,Y,1.5,h)}
      x.restore();
      if(label)G.hud.text(x,label,X,Y-G.fs(12)*.75,{size:12});
      if(val!=null)G.hud.text(x,String(val),X+w,Y-G.fs(12)*.75,{size:12,al:'right'})},
    /* pílula com ícone; devolve a largura usada */
    chip(x,X,Y,{icon,text='',col='#ffd36b',size=15,al='left',min=11}={}){
      const s=G.fs(size,min),pad=s*.55,ic=icon?s*1.15:0,gap=icon&&text!==''?s*.35:0;
      x.save();x.font=font(800,s);const w=pad*2+ic+gap+x.measureText(String(text)).width,h=s*1.75;
      const L=al==='right'?X-w:al==='center'?X-w/2:X;
      rr(x,L,Y-h/2,w,h,h/2);x.fillStyle='rgba(18,12,28,.84)';x.fill();x.strokeStyle=G.rgba(col,.6);x.lineWidth=1.2;x.stroke();
      if(icon)G.icon(x,icon,L+pad+ic/2,Y,ic,col);
      x.font=font(800,s);x.textAlign='left';x.textBaseline='middle';x.fillStyle='#f4ead6';x.fillText(String(text),L+pad+ic+gap,Y+s*.04);x.restore();return w},
    /* vidas/cargas: n cheias de max */
    pips(x,X,Y,n,max,{icon='coracao',size=18,col='#ff5b6b',min=11}={}){const s=G.fs(size,min);for(let i=0;i<max;i++)G.icon(x,icon,X+s/2+i*s*1.12,Y,s,i<n?col:'rgba(244,234,214,.22)');return max*s*1.12},
    /* moldura nos cantos da tela, por cima de tudo, sem cobrir o jogo */
    frame(x,W,H,{acc='#ffd36b',a=.8}={}){
      const img=bake(`frm:${W}x${H}:${acc}`,W,H,g=>{g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=6;g.strokeRect(0,0,W,H);g.strokeStyle=G.rgba(acc,.3);g.lineWidth=1;g.strokeRect(4.5,4.5,W-9,H-9);
        [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]].forEach(([u,v,i,j])=>{g.save();g.translate(u,v);g.scale(i,j);g.strokeStyle=acc;g.lineWidth=2;g.beginPath();g.moveTo(4,30);g.lineTo(4,10);g.lineTo(10,4);g.lineTo(30,4);g.stroke();fillPoly(g,[[9,6],[12,9],[9,12],[6,9]],acc);g.restore()})});
      const ga=x.globalAlpha;x.globalAlpha=ga*a;x.drawImage(img,0,0,W,H);x.globalAlpha=ga},
    /* faixa de título (início de fase, chefe...); k = opacidade 0..1 */
    banner(x,W,H,title,{sub='',k=1,acc='#ffd36b',y}={}){
      if(k<=0)return;const s=G.fs(30,18),s2=G.fs(15,11),h=s*1.5+(sub?s2*1.7:0),Y=(y??H*.38)-h/2;
      x.save();x.globalAlpha*=Math.min(1,k);
      const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'rgba(10,6,18,0)');g.addColorStop(.2,'rgba(10,6,18,.85)');g.addColorStop(.8,'rgba(10,6,18,.85)');g.addColorStop(1,'rgba(10,6,18,0)');
      x.fillStyle=g;x.fillRect(0,Y,W,h);x.fillStyle=G.rgba(acc,.8);x.fillRect(W*.24,Y,W*.52,1.5);x.fillRect(W*.24,Y+h-1.5,W*.52,1.5);
      G.hud.text(x,title,W/2,Y+s*.8,{size:s,al:'center',w:900,col:acc,max:W-24});
      if(sub)G.hud.text(x,sub,W/2,Y+s*1.5+s2*.7,{size:s2,al:'center',max:W-24});
      x.restore()},
  };
  /* HUD em HTML: skin() veste a partida atual; chips() gera o HTML para C.hud() */
  G.skin=({acc='#ffd36b'}={})=>{const g=document.querySelector('#mgMain .mg-game');if(g){g.classList.add('gfx60');g.style.setProperty('--g60-acc',acc)}return!!g};
  const escH=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  G.svg=name=>ICONS[name]?`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${ICONS[name]}"/></svg>`:'';
  /* itens: {icon,label,value,tone:'ok'|'warn'|'bad'}; texto sempre escapado */
  G.chips=items=>`<span class="g60-hud">${(items||[]).filter(Boolean).map(i=>`<span class="g60-chip${['ok','warn','bad'].includes(i.tone)?' g60-'+i.tone:''}">${G.svg(i.icon)}${i.label?`<small>${escH(i.label)}</small>`:''}${i.value!=null?`<b>${escH(i.value)}</b>`:''}</span>`).join('')}</span>`;

  /* contagem regressiva comercial: o jogo põe g60intro:{title,sub,acc} no objeto do make() */
  function drawIntro(x,W,H,it,left){
    const n=Math.max(1,Math.ceil(left)),f=G.reduced()?0:Math.max(0,left-(n-1)),acc=it.acc||'#ffd36b';
    x.save();x.fillStyle='rgba(6,3,12,.46)';x.fillRect(0,0,W,H);x.restore();
    const cy=H*.56,R=Math.min(W,H)*.14;
    G.glow(x,W/2,cy,R*2.4,acc,.3);
    x.save();x.lineWidth=Math.max(3,R*.09);x.strokeStyle='rgba(255,255,255,.16)';x.beginPath();x.arc(W/2,cy,R,0,TAU);x.stroke();
    x.strokeStyle=acc;x.lineCap='round';x.beginPath();x.arc(W/2,cy,R,-Math.PI/2,-Math.PI/2+TAU*(G.reduced()?1:f||1));x.stroke();x.restore();
    G.hud.text(x,String(n),W/2,cy+R*.04,{size:R*1.15*(1+f*.12),al:'center',w:900,col:'#ffffff',stroke:6});
    G.hud.banner(x,W,H,it.title||'Prepare-se',{sub:it.sub||'Prepare-se',acc,y:Math.max(H*.2,cy-R-G.fs(30,18)*1.7)});
  }
  if(typeof mgOverlay==='function'){const _ov=mgOverlay;mgOverlay=function(x){
    const C=MG.C,it=MG.g&&MG.g.g60intro;
    if(!it||!C||Date.now()>=C.t0)return _ov.apply(this,arguments);
    try{drawIntro(x,MG.W,MG.H,it,(C.t0-Date.now())/1000)}catch(e){console.warn('[GFX60]',e);return _ov.apply(this,arguments)}
    MG.C=null;try{return _ov.apply(this,arguments)}finally{MG.C=C}
  }}

  /* ===================== botões de toque ===================== */
  /* Só a aparência do .mg-pad: ícones SVG no lugar de emojis, nomes
     acessíveis e grupos que quebram linha sem sobrepor. data-k (o que cada
     botão envia) e os ouvintes do padBind não mudam. */
  const PI={
    esq:'M15.5 3.5L5 12l10.5 8.5z',dir:'M8.500 3.500L19 12 8.500 20.500z',cima:'M3.500 15.500L12 5l8.500 10.500z',baixo:'M3.500 8.500L12 19l8.500-10.500z',
    sl:'M11 3l-9 9 9 9v-5.500h11v-7H11z',sr:'M13 3l9 9-9 9v-5.500H2v-7h11z',su:'M12 2l9 9h-5.500v11h-7V11H3z',sd:'M12 22l-9-9h5.500V2h7v11H21z',
    pular:'M12 2l8 8h-4.500v7h-7v-7H4zM4 19h16v3H4z',agachar:'M12 17l-8-8h4.500V2h7v7H20zM4 19h16v3H4z',
    dash:'M2 4l8 8-8 8v-5l3-3-3-3zM11 4l11 8-11 8v-5l4-3-4-3z',
    parede:'M3 4h18v4.500H3zM3 10h8.500v4.500H3zM13 10h8v4.500h-8zM3 16h18v4H3z',
    drift:'M12 3a9 9 0 11-9 9h3.500a5.500 5.500 0 105.500-5.500V10L6 5l6-5v3z',
    presente:'M3 8h18v4H3zM4.500 13.500H11V22H4.500zM13 13.500h6.500V22H13zM11 8C6 8 5.500 2 9 2c2 0 3 3 3 6zM13 8c5 0 5.500-6 2-6-2 0-3 3-3 6z',
    girE:'M12 4a8 8 0 11-7.700 10.200l3-.8A5 5 0 1012 7v3.500L5 5.500 12 .5z',girD:'M12 4a8 8 0 107.700 10.200l-3-.8A5 5 0 1112 7v3.500l7-5L12 .5z',
    passoE:'M11 4v5h11v6H11v5l-9-8z',passoD:'M13 4v5H2v6h11v5l9-8z',
    mao:'M7 11V5.500a1.500 1.500 0 013 0V10h.8V3.500a1.500 1.500 0 013 0V10h.8V5a1.500 1.500 0 013 0v7l1.600-1.800a1.600 1.600 0 012.400 2.100L16.500 20c-1 1.400-2.300 2-4 2C9 22 7 19.500 7 16z',
    trocar:'M7 3l-5 5 5 5V9.500h13v-3H7zM17 11v3.500H4v3h13V21l5-5z',
    mapa:'M2 5l6-2.500v16.500L2 21.500zM9.500 2.500l5 2.500v16.500l-5-2.500zM16 5l6-2.500v16.500L16 21.500z',
    v:'M9 16.200L4.800 12 2.500 14.300 9 20.800 21.800 8 19.500 5.700z',x:'M5.500 3L12 9.500 18.500 3 21 5.500 14.500 12l6.500 6.500-2.500 2.500-6.500-6.500L5.500 21 3 18.500 9.500 12 3 5.500z',
    punho:'M5 8a2 2 0 013.500-1.300A2 2 0 0112 6a2 2 0 013.500.5A2 2 0 0119 8v7c0 2-1 3-2 4v3H8v-3c-2-1.500-3-3.500-3-6z',
    golpe:'M12 1l2.500 6.500L21 4l-3 6.500 5 2.500-6 1.500 3 7-6.500-4L11 23l-1.500-6-6.500 3 3-6.500-5-2.500 6-1.500L4 3.500l6 4z',
    faisca:'M12 1c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11C8 11 11 8 12 1z',
    bomba:'M10 7a8 8 0 100 16 8 8 0 100-16zM13.500 3.500h4v4h-4zM17 3l3-2.500 1.500 1.700-3 2.800z',
    reviver:'M12 21C7 17 2.500 13.400 2.500 8.800c0-3.200 2.400-5.300 5.100-5.300 1.8 0 3.400 1 4.400 2.600 1-1.600 2.600-2.600 4.400-2.600 2.700 0 5.100 2.100 5.100 5.300C21.500 13.400 17 17 12 21zM10.500 7.500v3h-3v3h3v3h3v-3h3v-3h-3v-3z',
    reiniciar:'M12 4a8 8 0 108 8h-3.500a4.500 4.500 0 11-4.500-4.500V11l7-5.500L12 .5z',
  };
  /* [ícone, nome acessível, rótulo visível (opcional)] */
  const mv={KeyA:['esq','Esquerda'],KeyD:['dir','Direita'],KeyW:['cima','Cima'],KeyS:['baixo','Baixo']};
  const PADS={
    rn40:{ArrowDown:['agachar','Agachar'],KeyE:['dash','Dash'],Space:['pular','Pular','Pular']},
    rh38:{ArrowLeft:['sl','Nota esquerda'],ArrowDown:['sd','Nota de baixo'],ArrowUp:['su','Nota de cima'],ArrowRight:['sr','Nota direita'],Space:['olho','Despertar'],Digit1:['nuvem','Neblina de Ilusão'],Digit2:['espiral','Distorção do Vazio'],Digit3:['folha','Raízes Trêmulas']},
    fu38:{Space:['pular','Pular ou segurar','Pular / Segurar'],KeyQ:['bandeira','Encerrar'],KeyC:['bandeira','Marcar checkpoint','Marcar'],KeyX:['x','Apagar checkpoint','Apagar']},
    sv41:{...mv,Space:['pular','Pular'],KeyJ:['dash','Dash'],KeyR:['reiniciar','Reiniciar fase']},
    kt42:{...mv,KeyS:['baixo','Frear'],KeyK:['drift','Drift'],KeyE:['presente','Item'],KeyW:['cima','Acelerar','Acelerar']},
    dm48:{ArrowLeft:['girE','Virar à esquerda'],KeyA:['passoE','Passo à esquerda'],KeyW:['cima','Andar'],KeyS:['baixo','Recuar'],KeyD:['passoD','Passo à direita'],ArrowRight:['girD','Virar à direita'],Space:['alvo','Atirar','Atirar'],KeyE:['mao','Usar'],KeyQ:['trocar','Trocar arma'],KeyM:['mapa','Mapa']},
    ju49:{...mv,KeyZ:['v','Confirmar','Confirmar'],KeyX:['x','Voltar']},
    ri50:{...mv,KeyW:['pular','Pular'],KeyS:['escudo','Defender'],KeyJ:['punho','Golpe leve'],KeyK:['golpe','Golpe pesado'],KeyL:['faisca','Especial'],KeyH:['mao','Agarrão'],Space:['dash','Dash'],KeyU:['raio','Especial EX','EX'],KeyI:['coroa','Supremo']},
    ab51:{KeyA:['esq','Andar à esquerda'],KeyW:['cima','Andar para cima'],KeyS:['baixo','Andar para baixo'],KeyD:['dir','Andar à direita'],ArrowLeft:['sl','Atirar à esquerda'],ArrowUp:['su','Atirar para cima'],ArrowDown:['sd','Atirar para baixo'],ArrowRight:['sr','Atirar à direita'],KeyE:['bomba','Bomba'],Space:['faisca','Item ativo'],ShiftLeft:['dash','Dash'],KeyF:['reviver','Reviver']},
    vb54:{...mv,Space:['pular','Pular'],KeyS:['golpe','Ação: cortada, bloqueio ou mergulho'],KeyE:['faisca','Poder Elemental']},
    sa56:{...mv,Space:['estrela','Atirar estrela']},
    co57:{...mv,ShiftLeft:['raio','Impulso','Impulso']},
    ed61:{PadL:['esq','Andar à esquerda'],PadR:['dir','Andar à direita'],PadJ:['pular','Pular','Pular'],PadSwap:['trocar','Trocar de personagem','Trocar'],KeyR:['reiniciar','Reiniciar templo'],PadZoom:['olho','Aproximar ou ver o mapa inteiro','Zoom']},
    ib61:{...mv,Space:['brilho','Soprar gelo','Soprar']},
    pm62:{...mv},
    sl63:{KeyW:['raio','Boost (mão esquerda)','Boost'],Space:['raio','Boost','Boost']},
    ag63:{KeyW:['brilho','Ejetar Essência','Ejetar'],Space:['faisca','Dividir célula','Dividir']},
  };
  const AIM={ArrowLeft:1,ArrowUp:1,ArrowDown:1,ArrowRight:1};
  /* Layout de portátil: o que cada polegar alcança. l = canto esquerdo, r = canto direito; cada lado é uma
     pilha de blocos, de cima para baixo (o último fica junto ao polegar):
     cross = direcional [cima, esquerda, baixo, direita] · lanes = botões grandes lado a lado ·
     big = ação principal · row = linha comum · grid = grade de 3 colunas · sel = grupo que o jogo mostra e esconde */
  const HAND={
    rn40:{l:[['lanes',['ArrowDown']]],r:[['row',['KeyE']],['big',['Space']]]},
    rh38:{l:[['row',['Digit1','Digit2','Digit3']],['lanes',['ArrowLeft','ArrowDown']]],r:[['row',['Space']],['lanes',['ArrowUp','ArrowRight']]]},
    fu38:{l:[['row',['KeyQ']],['sel','.fu38-pr']],r:[['big',['Space']]]},
    sv41:{l:[['cross',['KeyW','KeyA','KeyS','KeyD']]],r:[['row',['KeyR','KeyJ']],['big',['Space']]]},
    kt42:{l:[['lanes',['KeyA','KeyD']]],r:[['row',['KeyK','KeyE']],['row',['KeyS','KeyW']]]},
    dm48:{l:[['row',['KeyQ','KeyM']],['cross',['KeyW','KeyA','KeyS','KeyD']]],r:[['row',['KeyE']],['row',['ArrowLeft','ArrowRight']],['big',['Space']]]},
    ju49:{l:[['cross',['KeyW','KeyA','KeyS','KeyD']]],r:[['row',['KeyX']],['big',['KeyZ']]]},
    ri50:{l:[['cross',['KeyW','KeyA','KeyS','KeyD']]],r:[['grid',['KeyI','KeyU','KeyL','KeyH','KeyK','KeyJ','Space']]]},
    ab51:{l:[['row',['KeyE','KeyF']],['cross',['KeyW','KeyA','KeyS','KeyD']]],r:[['row',['Space','ShiftLeft']],['cross',['ArrowUp','ArrowLeft','ArrowDown','ArrowRight']]]},
    vb54:{l:[['lanes',['KeyA','KeyD']]],r:[['row',['KeyE','KeyS']],['big',['Space']]]},
    sa56:{l:[['lanes',['KeyA','KeyD']]],r:[['big',['Space']]]},
    co57:{l:[['lanes',['KeyA','KeyD']]],r:[['big',['ShiftLeft']]]},
    ed61:{l:[['lanes',['PadL','PadR']]],r:[['row',['PadZoom','KeyR','PadSwap']],['big',['PadJ']]]},
    ib61:{l:[['cross',['KeyW','KeyA','KeyS','KeyD']]],r:[['big',['Space']]]},
    pm62:{l:[['lanes',['KeyA','KeyD']]],r:[['big',['KeyW']],['big',['KeyS']]]},
    sl63:{l:[['big',['KeyW']]],r:[['big',['Space']]]},
    ag63:{l:[['big',['KeyW']]],r:[['big',['Space']]]}
  };
  const CROSS=['u','l','d','r'];
  /* só muda os botões de lugar: os elementos (e o data-k) são os mesmos, antes de o padBind ligar os toques */
  function handLayout(pad,id){
    const plan=HAND[id];if(!plan)return false;
    const btn={};pad.querySelectorAll('[data-k]').forEach(b=>btn[b.dataset.k]=b);
    const old=[...pad.children],used=new Set(),cols=[];
    for(const side of ['l','r']){
      const col=document.createElement('div');col.className='pad-side pad-'+side;
      plan[side].forEach(([kind,keys])=>{
        if(kind==='sel'){const g=pad.querySelector(keys);if(g){g.classList.add('pad-blk','row');g.querySelectorAll('[data-k]').forEach(b=>used.add(b.dataset.k));col.append(g)}return}
        const blk=document.createElement('div');blk.className='pad-blk '+kind;
        keys.forEach((k,i)=>{const b=btn[k];if(!b)return;used.add(k);if(kind==='cross')b.dataset.pos=CROSS[i];blk.append(b)});
        if(blk.children.length)col.append(blk)});
      cols.push(col);
    }
    /* botão que o plano não conhece continua acessível, no lado direito */
    const extra=Object.keys(btn).filter(k=>!used.has(k));
    if(extra.length){const blk=document.createElement('div');blk.className='pad-blk row';extra.forEach(k=>blk.append(btn[k]));cols[1].prepend(blk)}
    old.forEach(g=>{if(g.parentElement===pad)g.remove()});pad.append(...cols);
    return true;
  }
  const padSvg=n=>{const d=PI[n]||ICONS[n];return d?`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${d}"/></svg>`:''};
  function dressPad(){
    const pad=document.getElementById('mgPad');if(!pad||pad.classList.contains('pad60'))return;
    const id=(pad.className.match(/mg-pad-([\w-]+)/)||[])[1]||'',map=PADS[id]||mv;let total=0;
    for(const group of pad.children){let n=0;
      group.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k,m=map[k],wide=b.classList.contains('wide');n+=wide?2:1;total++;
        if(!m)return;const svg=padSvg(m[0]);if(!svg)return;
        b.innerHTML=svg+(m[2]?`<span>${m[2]}</span>`:'');if(m[2])b.dataset.l='1';b.setAttribute('aria-label',m[1]);b.title=m[1];
        if(id==='ab51'&&AIM[k])b.classList.add('mira')});
      group.style.setProperty('--n',n||1)}
    pad.classList.add('pad60');
    if(handLayout(pad,id))pad.closest('.mg-game')?.classList.add('hand60');
  }
  G.dressPad=dressPad;
  if(typeof padBind==='function'){const _bind=padBind;padBind=function(){try{dressPad()}catch(e){console.warn('[GFX60] pad',e)}return _bind.apply(this,arguments)}}
  /* o HUD e os botões podem crescer depois do primeiro ajuste: o canvas acompanha o palco */
  let stageObs=null;
  function watchStage(){
    const st=document.getElementById('mgStage');if(stageObs)stageObs.disconnect();
    if(!st||!window.ResizeObserver||typeof mgFit!=='function')return;
    let last='';stageObs=new ResizeObserver(()=>{const r=st.getBoundingClientRect(),k=Math.round(r.width)+'x'+Math.round(r.height);if(k!==last){last=k;requestAnimationFrame(()=>{if(st.isConnected)mgFit()})}});
    stageObs.observe(st);
  }

  /* ===================== kit de apresentação =====================
     Peças que qualquer jogo pode usar. Só mostram: a regra, a rede e a
     semente já decidiram tudo antes de a cena começar. */
  /* os 5 Elementos na ordem do Ciclo: cada um vence o seguinte */
  G.el=[['fe','Fé','brilho'],['natureza','Natureza','folha'],['inexistencia','Inexistência','lua'],['ilusao','Ilusão','espiral'],['verdade','Verdade','olho']]
    .map(([id,n,ico],i)=>({id,n,ico,i,col:G.pal[id],ink:G.shade(G.pal[id],-.66),vence:(i+1)%5,perde:(i+4)%5}));
  G.elemento=v=>G.el.find(e=>e.id===v||e.n===v)||G.el[v]||null;
  /* som novo por id; enquanto ele não existir no motor de som, toca o antigo */
  G.som=(id,antigo,el)=>{try{const tem=(typeof S5!=='undefined'&&S5[id])||window.T3?.somTem?.(id);if(tem||antigo)fx5(tem?id:antigo,el)}catch(e){}};
  G.vibra=vibra;
  /* curvas de tempo: k de 0 a 1 */
  G.sai=k=>1-Math.pow(1-clamp(k,0,1),3);
  G.vai=k=>{k=clamp(k,0,1);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
  G.mola=k=>{k=clamp(k,0,1);return 1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2)};
  /* parte do tempo: trecho(k,.2,.5) vai de 0 a 1 entre 20% e 50% */
  G.trecho=(k,a,b)=>clamp((k-a)/(b-a),0,1);

  /* fila de cenas curtas: push({id,ms,curto,som,antigo,entra,desenha(x,k,ms),sai,fixa}).
     draw(x) uma vez por quadro; resta() em ms serve para somar ao tempo do adversário;
     pula() encerra tudo de uma vez (entra e sai ainda rodam, sem som). Movimento reduzido: usa curto (160 ms). */
  G.fila=()=>{
    let q=[],at=0;const now=()=>performance.now();
    const run=(c,f)=>{try{c[f]?.()}catch(e){console.warn('[GFX60] cena',e)}};
    const abre=(c,t,mudo)=>{at=t;c._d=G.reduced()?Math.min(c.ms,c.curto??160):c.ms;if(!mudo&&c.som)G.som(c.som,c.antigo,c.el);run(c,'entra')};
    const tick=()=>{while(q.length&&now()-at>=q[0]._d){const fim=at+q[0]._d,c=q.shift();run(c,'sai');if(q.length)abre(q[0],fim)}};
    return{
      push(...cs){tick();const v=!q.length;q.push(...cs.filter(Boolean));if(v&&q.length)abre(q[0],now())},
      tick,draw(x){tick();const c=q[0];if(c?.desenha){const d=now()-at;x.save();try{c.desenha(x,clamp(d/c._d,0,1),d)}catch(e){console.warn('[GFX60] cena',e)}x.restore()}},
      cena(){tick();return q[0]?.id??null},k(){return q.length?clamp((now()-at)/q[0]._d,0,1):1},
      ativa(){tick();return!!q.length},
      resta(){tick();return q.reduce((s,c,i)=>s+(i?(G.reduced()?Math.min(c.ms,c.curto??160):c.ms):c._d-(now()-at)),0)},
      pula(){tick();if(!q.length||q[0].fixa)return false;const l=q;q=[];l.forEach((c,i)=>{if(i){c._d=0;run(c,'entra')}run(c,'sai')});return true},
      limpa(){q=[]}
    };
  };

  /* carta: frente e verso são {k:'chave',p:(g,w,h)=>pinta}; vira 0 = verso, 1 = frente */
  G.carta=(x,{X,Y,w=70,h=98,frente,verso,vira=1,rot=0,alpha=1,sobe=0,esc=1,brilho,r=8}={})=>{
    const f=vira>=.5?frente:verso;if(!f)return;const sx=Math.max(.03,Math.abs(Math.cos(Math.PI*clamp(vira,0,1))));
    const img=bake('carta:'+f.k+':'+w+'x'+h,w,h,g=>{rr(g,0,0,w,h,r);g.clip();f.p(g,w,h)},{s:2});
    const s=bake('cartaS:'+w+'x'+h,w+24,h+24,g=>{g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=14;g.fillStyle='rgba(0,0,0,.5)';rr(g,12,12,w,h,r);g.fill()});
    x.save();x.globalAlpha*=alpha;x.translate(X,Y-sobe);x.rotate(rot);x.scale(sx*esc,esc);
    x.drawImage(s,-w/2-12,-h/2-8+sobe*.5,w+24,h+24);
    if(brilho){x.strokeStyle=brilho;x.lineWidth=4;rr(x,-w/2-2,-h/2-2,w+4,h+4,r+2);x.stroke()}
    x.drawImage(img,-w/2,-h/2,w,h);x.restore()};

  /* Perseus com expressão (as do quarto: happy, surprise, angry, tired, love, scared, party, wink, sad…).
     ci = cor do jogador, -1 = original; pé = y do chão */
  G.perseus=(x,ci,cx,pe,size,mood='normal',{t=performance.now()/1000,flip=false,cauda=true}={})=>{
    let im=null;try{im=petImg20({},ci)}catch(e){}
    if(!im){mgCat(x,ci,cx,pe-size/2,size,'',{flip});return}
    x.save();x.translate(cx,pe);if(flip)x.scale(-1,1);
    try{drawCat20(x,im,size,{mood,t,tail:cauda&&!G.reduced()?Math.sin(t*1.7)*.12:0})}catch(e){x.restore();mgCat(x,ci,cx,pe-size/2,size,'',{flip});return}
    x.restore()};

  /* botão no canvas: o mesmo desenho em todos os jogos. Devolve a área, para o toque com G.dentro(b,x,y) */
  G.botao=(x,{X,Y,w,h=48,txt='',sub='',ico,col='#ffd36b',cheio=false,sel=false,off=false,size=16}={})=>{
    const img=bake(`bt:${Math.round(w)}x${Math.round(h)}:${col}:${cheio?1:0}${sel?1:0}${off?1:0}`,w+4,h+4,g=>{g.translate(2,2);rr(g,0,0,w,h,10);g.fillStyle=off?'#1d1728':cheio?col:sel?G.mix('#251c33',col,.28):'#2a2138';g.fill();
      g.lineWidth=sel?2.5:1.2;g.strokeStyle=off?'rgba(244,234,214,.14)':sel?col:cheio?G.shade(col,-.3):'rgba(244,234,214,.3)';g.stroke()},{s:2});
    x.drawImage(img,X-2,Y-2,w+4,h+4);
    const tc=off?'#8f879a':cheio?'#17101f':'#f4ead6',fs=G.fs(size,12),ic=ico?fs*1.3:0,cy=Y+h/2-(sub?fs*.42:0);
    x.save();x.font=font(700,fs);const tw=Math.min(w-12-ic,x.measureText(txt).width);x.restore();
    const tot=tw+(ic&&txt?ic+6:ic),L=X+(w-tot)/2;
    if(ico)G.icon(x,ico,L+ic/2,cy,ic,off?'#8f879a':cheio?'#17101f':col);
    if(txt)G.hud.text(x,txt,L+(ic?ic+6:0),cy+1,{size,min:12,col:tc,stroke:0,max:w-12-ic});
    if(sub)G.hud.text(x,sub,X+w/2,cy+fs*1.05,{size:size*.78,min:11,col:cheio?'#17101f':'#cbbfd6',al:'center',stroke:0,w:500,max:w-10});
    return{x:X,y:Y,w,h}};
  G.dentro=(b,X,Y,f=0)=>!!b&&X>=b.x-f&&X<=b.x+b.w+f&&Y>=b.y-f&&Y<=b.y+b.h+f;
  /* texto que quebra linha; devolve a altura usada. tinta clara ou escura, sem contorno em texto corrido */
  G.linhas=(x,txt,X,Y,w,{size=14,min=11,col='#f4ead6',al='left',lh=1.35,peso=500,max=9,stroke=0}={})=>{
    const s=G.fs(size,min),out=[];x.save();x.font=font(peso,s);
    String(txt).split('\n').forEach(par=>{let cur='';par.split(' ').forEach(p=>{const t=cur?cur+' '+p:p;if(cur&&x.measureText(t).width>w){out.push(cur);cur=p}else cur=t});out.push(cur)});x.restore();
    out.slice(0,max).forEach((l,i)=>G.hud.text(x,l,X,Y+s*lh*(i+.5),{size:s,min:0,col,al,w:peso,stroke}));
    return Math.min(max,out.length)*s*lh};

  /* palco que muda de forma com a tela: chame em make() com {retrato:[w,h],paisagem:[w,h]}.
     Devolve L={W,H,id}, sempre atual; o jogo põe as peças lendo L (e L.muda=()=>… se guardar posições) */
  let PALCO=null;
  const escolhe=p=>{const st=document.getElementById('mgStage'),r=st?.getBoundingClientRect();if(!r||r.width<10||r.height<10)return;
    let best=null,nota=-1;for(const id of ['retrato','paisagem']){const o=p.o[id];if(!o)continue;const s=Math.min(r.width/o[0],r.height/o[1]),n=s*s*o[0]*o[1];if(n>nota*(p.L.id===id?.98:1.02)){nota=n;best=id}}
    if(best&&best!==p.L.id){p.L.id=best;[p.L.W,p.L.H]=p.o[best];MG.W=p.L.W;MG.H=p.L.H;p.L.muda?.()}};
  G.palco=o=>{const a=o.paisagem||o.retrato,L={W:a[0],H:a[1],id:''};PALCO={o,L};escolhe(PALCO);if(!L.id)L.id=o.paisagem?'paisagem':'retrato';MG.W=L.W;MG.H=L.H;if(o.retrato)document.querySelector('#mgMain .mg-rot')?.remove();return L};
  if(typeof mgFit==='function'){const _fit=mgFit;mgFit=function(){if(PALCO&&MG.view==='game'){try{escolhe(PALCO)}catch(e){console.warn('[GFX60] palco',e)}}return _fit.apply(this,arguments)}}

  /* melhor marca por fase, música ou nível (segue a conta junto com o progresso do Arcade) */
  G.recorde=(jogo,chave,valor,{menor=false}={})=>{
    const a=(typeof prog38==='function'?prog38():{}).rec60?.[jogo]?.[chave];if(valor==null)return a??null;
    const novo=a==null||(menor?valor<a:valor>a);
    if(novo&&typeof progPut38==='function')progPut38(o=>{o.rec60=o.rec60||{};o.rec60[jogo]={...(o.rec60[jogo]||{}),[chave]:valor}});
    return{novo,antes:a??null,melhor:novo?valor:a}};

  /* ===================== avisos e cartão final =====================
     Durante a partida os avisos aparecem na faixa do título (css/75), nunca
     sobre botões ou cartas; prêmio, missão e conquista ficam anotados e
     entram no cartão final. */
  const AV={l:[],on:false};
  const emJogo=()=>MG.open&&MG.view==='game';
  const premio=m=>/Miss[ãa]o pronta|Óbolos|desbloqueou|Conquista|conjunto|figurinha|medalha|Dia completo/i.test(m);
  const anota=(t,forte)=>{t=String(t||'').trim();if(t&&!AV.l.some(a=>a.t===t)){AV.l.push({t,forte});if(MG.over)pintaAv()}};
  function pintaAv(){
    const card=document.querySelector('#mgOver:not([hidden]) .mg-ocard');if(!card||!AV.l.length)return;
    let ul=card.querySelector('.kit-av');if(!ul){ul=document.createElement('ul');ul.className='kit-av';ul.setAttribute('role','status');const lb=card.querySelector('.mg-lbtn');lb?lb.before(ul):card.append(ul)}
    ul.replaceChildren(...AV.l.slice(-6).map(a=>{const li=document.createElement('li');if(a.forte)li.className='forte';li.textContent=a.t;return li}));
  }
  if(typeof toast==='function'){const _t=toast;toast=function(m){
    if(emJogo()&&premio(m)){
      /* o cartão já mostra os Óbolos da partida: não repetir */
      if(!/^🪙 \+\d+ Óbolos · (vitória no Arcade|recorde pessoal|partida no Arcade)/.test(m))anota(m);
      if(MG.over||/^🪙/.test(m))return}
    return _t.apply(this,arguments)}}
  if(typeof achBanner==='function'){const _b=achBanner;achBanner=function(){
    if(!emJogo()||!document.getElementById('mgOver'))return _b.apply(this,arguments);
    const ids=ARC.banner.splice(0);if(!ids.length)return;
    ids.forEach(id=>{const a=ACH[id];if(!a)return;anota(`${a.ico} Conquista: ${a.n}. ${a.d}`,true);if(!MG.over)try{toast(`${a.ico} ${a.n}`)}catch(e){}});
    fx5('achieve')}}
  function arruma(){
    const e=document.getElementById('mgOver'),card=e?.querySelector('.mg-ocard');if(!card||e.hidden)return;
    card.closest('.mg-game')?.classList.add('kit-fim');
    /* um botão principal só */
    const nx=document.getElementById('s38Next'),ag=document.getElementById('mgAgain');if(nx&&ag){ag.classList.remove('primary');ag.classList.add('small')}
    const x=card.querySelector('.r38-earn');if(x)x.textContent=x.textContent.replace(/\s*·\s*✨ \+0 XP do Perseus/,'').replace(/\+0 Óbolos extras · /,'');
    pintaAv();
    if(!e.contains(document.activeElement)){card.tabIndex=-1;try{card.focus({preventScroll:true})}catch(q){}}
  }
  if(typeof mgShowOver==='function'){const _so=mgShowOver;mgShowOver=function(){const out=_so.apply(this,arguments);queueMicrotask(()=>{try{arruma()}catch(e){console.warn('[GFX60] fim',e)}});return out}}
  /* o estilo vem do carregador do Arcade; se ele ainda não o conhecer, entra por aqui */
  if(!document.querySelector('link[href*="75-arcade-kit"]')){const v=(document.querySelector('script[src*="61-init"]')?.src.match(/\?.*$/)||[''])[0],l=document.createElement('link');l.rel='stylesheet';l.href='css/75-arcade-kit.css'+v;document.head.append(l)}

  /* ===================== ganchos no Arcade ===================== */
  if(typeof mgLoop==='function'){const _loop=mgLoop;mgLoop=function(now){const out=_loop.apply(this,arguments);try{sample(now);present()}catch(e){console.warn('[GFX60]',e)}return out}}
  if(typeof mgStartLocal==='function'){const _start=mgStartLocal;mgStartLocal=function(){G.reset();PALCO=null;AV.l=[];const out=_start.apply(this,arguments);try{watchStage()}catch(e){console.warn('[GFX60] palco',e)}return out}}
  /* movimento reduzido: sem tremor de tela e com clarão suave (só visual) */
  if(typeof fxOff20==='function'){const _off=fxOff20;fxOff20=function(){return G.reduced()?[0,0]:_off.apply(this,arguments)}}
  if(typeof fx20!=='undefined'){const _flash=fx20.flash;fx20.flash=function(col,a=.35){return _flash.call(this,col,G.reduced()?Math.min(a,.12):a)}}

  window.GFX60=G;
  console.info('[Tulpa] Motor gráfico do Arcade (GFX60) carregado');
})();
