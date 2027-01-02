/* Interiores da Vila: gabinetes com tela viva, piso, parede, móveis e som ambiente.
   Arte: tools/vila/interior.py (mesmo pacote da praça). Só visual e local; sem ela, o js/60zq desenha o simples. */
(function(){
  const IDS='agar arena battletabs blackjack blast buckshot card_jitsu clicker codenames coleta corrida dama diner doom eco elemental_duo frequencia fuga gartic ice_breaker julgamento pacman poco rhythm rinha ritmo runner salto santuario sinal slither stop sudoku tank_boom termo torneio trono uno vazio velha vigilia vinteum volley voo _'.split(' ');
  const TAU=Math.PI*2;
  const quieto=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
  const C=()=>T3.vilaCena;
  const ready=()=>!!(C()&&C().ready());
  const img=n=>C().P.img(n);

  /* gabinete: corpo pré-renderizado (seis cores) */
  function gabinete(x,i,cx,cy){
    x.fillStyle='rgba(8,4,18,.42)';x.beginPath();x.ellipse(cx+6,cy+17,62,15,0,0,TAU);x.fill();
    C().obj(x,'gab'+(i%6),cx,cy);
    tela(x,0,IDS[IDS.length-1],i,cx,cy);
  }
  /* tela: dois quadros em pixel art, linhas de tubo e um reflexo que passa */
  function tela(x,t,g,i,cx,cy){
    let k=IDS.indexOf(g);if(k<0)k=IDS.length-1;
    const f=quieto()?0:Math.floor(t*2.2+i*.37)&1,a=cx-32,b=cy-106;
    x.imageSmoothingEnabled=false;
    x.drawImage(img('telas'),(k%8*2+f)*64,Math.floor(k/8)*44,64,44,a,b,64,42);
    x.imageSmoothingEnabled=true;
    x.fillStyle='rgba(0,0,0,.22)';for(let y=1;y<42;y+=3)x.fillRect(a,b+y,64,1);
    if(!quieto()){const p=(t*.22+i*.13)%1;x.fillStyle='rgba(255,255,255,.1)';x.fillRect(a,b+p*36,64,6)}
    x.strokeStyle='#0d0918';x.lineWidth=3;x.strokeRect(a,b,64,42);
  }
  const balcao=(x,cx,cy)=>{x.fillStyle='rgba(8,4,18,.4)';x.beginPath();x.ellipse(cx+6,cy+24,132,18,0,0,TAU);x.fill();C().obj(x,'balcao',cx,cy)};

  const MOVEIS=w=>[['refri',74,156],['planta',w-52,152],['jukebox',w-126,154],['planta',160,150]];
  const solidos=w=>MOVEIS(w).map(([n,a,b])=>({x:a-34,y:b-30,w:68,h:36}));
  /* fundo inteiro (pintado uma vez): carpete, parede, móveis e a luz de cada tela no chão */
  function fundo(x,sc,titulo,luzes){
    const{w,h}=sc,pat=n=>{const p=x.createPattern(img(n),'repeat');p.setTransform&&p.setTransform(new DOMMatrix([n==='piso_salao'?320/img(n).naturalWidth:320/img(n).naturalWidth,0,0,n==='piso_salao'?320/img(n).naturalHeight:142/img(n).naturalHeight,0,0]));return p};
    x.fillStyle=pat('piso_salao');x.fillRect(0,0,w,h);
    x.fillStyle=pat('parede_salao');x.fillRect(0,0,w,142);
    let g=x.createLinearGradient(0,142,0,190);g.addColorStop(0,'rgba(6,3,14,.65)');g.addColorStop(1,'rgba(6,3,14,0)');x.fillStyle=g;x.fillRect(0,142,w,48);
    x.save();x.globalCompositeOperation='lighter';
    for(const[a,b,r,c]of luzes){const q=x.createRadialGradient(a,b,0,a,b,r);q.addColorStop(0,c+'.16)');q.addColorStop(1,c+'0)');x.fillStyle=q;x.fillRect(a-r,b-r,r*2,r*2)}
    x.restore();
    /* letreiro de neon */
    x.save();x.font='900 44px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
    const lw=x.measureText(titulo).width+56;
    x.fillStyle='rgba(14,8,28,.85)';x.beginPath();x.roundRect(w/2-lw/2,34,lw,72,18);x.fill();
    x.shadowColor='#ff5fc4';x.shadowBlur=18;x.strokeStyle='#ff9ddc';x.lineWidth=4;x.stroke();
    x.shadowColor='#53e6ff';x.fillStyle='#dffbff';x.fillText(titulo,w/2,72);x.fillText(titulo,w/2,72);
    x.restore();
    for(const[n,a,b]of MOVEIS(w)){x.fillStyle='rgba(8,4,18,.4)';x.beginPath();x.ellipse(a+5,b+4,42,12,0,0,TAU);x.fill();C().obj(x,n,a,b)}
    g=x.createRadialGradient(w/2,h/2,h*.35,w/2,h/2,Math.max(w,h)*.78);g.addColorStop(0,'rgba(6,3,14,0)');g.addColorStop(1,'rgba(6,3,14,.5)');x.fillStyle=g;x.fillRect(0,0,w,h);
  }
  function tapete(x,a,b,w,h,c){
    x.save();x.beginPath();x.roundRect(a,b,w,h,26);
    x.fillStyle='rgba(14,8,30,.5)';x.fill();x.globalAlpha=.07;x.fillStyle=c;x.fill();
    x.globalAlpha=.9;x.strokeStyle=c;x.lineWidth=4;x.stroke();
    x.globalAlpha=.4;x.setLineDash([2,12]);x.lineCap='round';x.beginPath();x.roundRect(a+11,b+11,w-22,h-22,18);x.stroke();
    x.restore();
  }
  /* lâmpadas correndo no alto da parede */
  function vivo(x,t,w){
    const cor=['#ff6ec7','#ffd45c','#5ce6ff'],p=quieto()?0:Math.floor(t*4);
    for(let i=0,a=18;a<w;a+=34,i++){const on=(i+p)%3===0;x.fillStyle=on?cor[i%3]:'#43305f';x.beginPath();x.arc(a,13,on?5:3.5,0,TAU);x.fill();
      if(on){x.globalAlpha=.22;x.beginPath();x.arc(a,13,11,0,TAU);x.fill();x.globalAlpha=1}}
  }
  function step(){try{C().radio().laco('salao',.75)}catch(e){console.warn('[vila] som',e)}}
  const passo=()=>{C().toca('passo_tapete'+(Math.random()*3|0),{g:.6,taxa:.9+Math.random()*.22});return['150,120,210','90,70,140']};
  const blip=i=>C().toca('blip',{g:.35,taxa:[1,1.125,1.25,1.333,1.5,1.667][i%6]});
  const ficha=()=>C().toca('ficha',{g:.7});

  T3.vilaInt={ready,gabinete,tela,balcao,fundo,tapete,vivo,step,passo,blip,ficha,solidos,IDS};
})();
