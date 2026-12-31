/* ===================================================================
   TULPA · Forma-pensamento
   Desenho de uma pessoa a partir do nome e dos 8 atributos, sempre igual
   para a mesma ficha. Uma pétala por atributo; a cor é o Elemento Base.
     Forma.selo(d)            retrato de quem não tem foto (legível em 28 px);
                              o nome pesa 38%, para fichas novas não saírem iguais
     Forma.prancha(d,{eixos}) desenho grande, serve de gráfico dos atributos
     Forma.texto(t)           prancha que nasce de um texto (portal)
   Só devolve SVG em texto: sem DOM, sem estado, sem número de regra.
   As cores vêm de variáveis (--h-*, css/09), então a troca de estética
   não pede novo desenho. Ficha com status ocultos usa só o nome: a forma
   nunca denuncia atributos que o dono escondeu.
   =================================================================== */
const Forma=(()=>{
  const TAU=Math.PI*2,f=n=>n.toFixed(1);
  const SIG=['FOR','DES','CON','INT','PER','CAR','APA','PRE'],COR={'Fé':'fe','Natureza':'nat','Inexistência':'inx','Ilusão':'ilu','Verdade':'ver'};
  const cor=el=>COR[el]?'var(--h-'+COR[el]+')':'var(--forma-ink,var(--accent))';
  const semente=s=>{s=String(s||'?');let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
  const sorteio=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const deTexto=t=>{const R=sorteio(semente(t));return SIG.map(()=>1+Math.floor(R()*5))};
  const valores=d=>{
    if(!d||d.hideStats||!d.attributes)return deTexto(d&&d.name);
    return ATTRS.map(a=>Math.max(0,Math.min(12,Number(d.attributes[a])||0)));
  };
  const cache=new Map();
  const guarda=(k,fn)=>{let v=cache.get(k);if(v===undefined){v=fn();if(cache.size>160)cache.clear();cache.set(k,v)}return v};

  function selo(d){
    const nome=String(d&&d.name||'?'),A=valores(d),tn=cor(d&&d.baseElement);
    return guarda('s|'+nome+'|'+A+'|'+tn,()=>{
      const R=sorteio(semente(nome)),mx=Math.max(4,...A),ge=R()*.3-.15,larg=10.5+R()*5;let p='';
      A.forEach((x,i)=>{
        const v=.62*Math.pow(x/mx,.7)+.38*R(),L=22+64*v,W=larg*(.8+.45*v),a=ge-Math.PI/2+i/8*TAU,c=Math.cos(a),s=Math.sin(a),r=W*.92,x0=L-r;
        const P=(u,w)=>f(100+u*c-w*s)+' '+f(100+u*s+w*c);
        p+='M'+P(6,0)+'C'+P(L*.3,W*.35)+' '+P(x0-r*.6,W)+' '+P(x0,r)+'A'+f(r)+' '+f(r)+' 0 0 0 '+P(x0,-r)+'C'+P(x0-r*.6,-W)+' '+P(L*.3,-W*.35)+' '+P(6,0)+'Z';
      });
      return'<svg class="forma-selo" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><path style="fill:'+tn+'" d="M0 0H200V200H0Z"/><path style="fill:var(--forma-papel,#f2f4ef)" d="'+p+'"/><circle style="fill:'+tn+'" cx="100" cy="100" r="9"/></svg>';
    });
  }

  function desenha(nome,A,t1,t2,o){
    const R=sorteio(semente(nome)),mx=Math.max(4,...A),larg=.62+R()*.5,ponta=.55+R()*.5,curva=(R()*2-1)*.22;R();const ge=R()*.2-.1;
    const pet=(a,L,W,k,cv)=>{const c=Math.cos(a),s=Math.sin(a),l=L*k,w=W*k,b=cv*l,r0=3*(1-k)+1.5,P=(x,y)=>f(100+x*c-y*s)+' '+f(100+x*s+y*c),q=l*(.45+.35*ponta);
      return'M'+P(r0,0)+'C'+P(l*.25,w*.9)+' '+P(q,w+b*.4)+' '+P(l,b)+'C'+P(q,-w+b*.4)+' '+P(l*.25,-w*.9)+' '+P(r0,0)+'Z'};
    const abalo=(1-o.lucidez)*.5,torto=.16*o.colapso;let g='';
    [t1,t2].forEach((tn,c)=>{
      const rot=(c?Math.PI/8:0)+ge-Math.PI/2;let cheia='',lin='';
      for(let i=0;i<8;i++){
        const v=(c?(A[i]+A[(i+1)%8])/2:A[i])/mx,L=(c?.78:1)*(26+66*Math.pow(v,.8)),W=(6.5+9*larg)*(c?.8:1)*(.75+.5*v),a=rot+i/8*TAU+(R()-.5)*abalo,cv=curva+(R()-.5)*torto;
        cheia+=pet(a,L,W,1,cv);for(let j=1;j<=6;j++)lin+=pet(a,L,W,Math.pow(j/6,.8),cv);
      }
      g+='<path style="fill:'+tn+'" fill-opacity="'+(c?.16:.22)+'" d="'+cheia+'"/><path style="stroke:'+tn+'" fill="none" stroke-width=".8" d="'+lin+'"/>';
    });
    for(let e=0;e<o.estagio;e++)g+='<circle style="stroke:'+t1+'" fill="none" stroke-width=".9" cx="100" cy="100" r="'+(3+e*3)+'"/>';
    if(o.eixos){let t='',tk='';SIG.forEach((s,i)=>{const a=ge-Math.PI/2+i/8*TAU,c=Math.cos(a),q=Math.sin(a);
      t+='<text x="'+f(100+c*110)+'" y="'+f(104+q*108)+'" text-anchor="middle">'+s+'</text>';
      for(let n=1;n<=mx;n++){const r=26+66*Math.pow(n/mx,.8);tk+='M'+f(100+Math.cos(a-.03)*r)+' '+f(100+Math.sin(a-.03)*r)+'L'+f(100+Math.cos(a+.03)*r)+' '+f(100+Math.sin(a+.03)*r)}});
      g+='<path class="fm-tk" d="'+tk+'"/><g class="fm-tx">'+t+'</g>'}
    return'<svg class="forma-prancha" viewBox="'+(o.eixos?'-18 -14 236 230':'0 0 200 200')+'" aria-hidden="true" focusable="false">'+g+'</svg>';
  }
  function prancha(d,o){
    d=d||{};o=o||{};const nome=String(d.name||'?'),A=valores(d),oc=!!d.hideStats,el=d.baseElement;
    const P={eixos:!!o.eixos&&!oc,estagio:Math.max(1,Math.min(5,Number(d.stage)||1)),colapso:oc?0:Math.min(5,Number(d.collapseCount)||0),lucidez:oc||!o.lucMax?1:Math.max(0,Math.min(1,(Number(d.lucidity)||0)/o.lucMax))};
    return guarda('p|'+nome+'|'+A+'|'+el+'|'+JSON.stringify(P),()=>desenha(nome,A,cor(el),el?'var(--forma-ink,var(--accent))':'var(--h-inx)',P));
  }
  const TX=Object.values(COR);
  function texto(t){const h=semente(t),A=deTexto(t);return desenha(String(t||'?'),A,'var(--h-'+TX[h%5]+')','var(--h-'+TX[(h+2+h%3)%5]+')',{eixos:false,estagio:1+h%4,colapso:0,lucidez:1})}
  const sinal=d=>valores(d)+'|'+(d&&d.baseElement||'');
  return{selo,prancha,texto,sinal,cor};
})();
if(typeof module!=='undefined')module.exports=Forma;
