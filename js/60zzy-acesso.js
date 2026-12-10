/* ==========================================================================
   TULPA RPG · Fase 4 · Acessibilidade do aparelho e tour guiado
   Carrega ANTES de js/61-init.js. IIFE: publica T3.acesso e T3.tour.
   - Letra (Padrão/Grande) e contraste (Normal/Alto, com padrões para quem
     não distingue cores). Valem só neste aparelho.
   - Tour de 5 passos, opcional: Ajuda "?" da Mesa ou "Mais" › Tour.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__acesso)return;
  window.__acesso=true;

  const OPS={fonte:{k:'tulpa_fonte',t:'Tamanho da letra',v:[['padrao','Padrão'],['grande','Grande']]},
    contraste:{k:'tulpa_contraste',t:'Contraste',v:[['normal','Normal'],['alto','Alto (cores e padrões)']]}};
  function get(op){
    let v='';try{v=localStorage.getItem(OPS[op].k)||''}catch(e){}
    if(OPS[op].v.some(x=>x[0]===v))return v;
    if(op==='contraste')try{if(matchMedia('(prefers-contrast: more)').matches)return'alto'}catch(e){}
    return OPS[op].v[0][0];
  }
  function aplica(){
    for(const op in OPS){const v=get(op);if(document.documentElement.dataset[op]!==v)document.documentElement.dataset[op]=v}
  }
  function set(op,v){
    if(!OPS[op]||!OPS[op].v.some(x=>x[0]===v))return false;
    try{localStorage.setItem(OPS[op].k,v)}catch(e){}
    aplica();
    try{window.dispatchEvent(new Event('resize'));mapDraw7()}catch(e){}
    return true;
  }
  function bloco(){
    const body=document.getElementById('modalBody');if(!body||body.querySelector('.ac-bloco'))return;
    const s=document.createElement('section');s.className='ac-bloco';
    s.innerHTML='<h3>Acessibilidade neste aparelho</h3>'+Object.entries(OPS).map(([op,o])=>'<div class="ac-linha" role="group" aria-label="'+o.t+'"><span>'+o.t+'</span>'+o.v.map(([v,n])=>'<button type="button" class="btn small" data-ac="'+op+'|'+v+'" aria-pressed="'+(get(op)===v)+'">'+n+'</button>').join('')+'</div>').join('')+'<p class="sub">As animações já seguem a opção "reduzir movimento" do seu aparelho.</p>';
    s.onclick=e=>{
      const b=e.target.closest('[data-ac]');if(!b)return;
      const[op,v]=b.dataset.ac.split('|');set(op,v);
      b.parentNode.querySelectorAll('[data-ac]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    };
    const bk=body.querySelector('.q-bloco,.t3-backup');bk?bk.before(s):body.appendChild(s);
  }
  if(typeof openSettings==='function'){
    const _os=openSettings;
    openSettings=function(){const out=_os.apply(this,arguments);try{bloco()}catch(e){console.warn('[acesso]',e)}return out};
    T3.openSettings=openSettings;
    document.querySelectorAll('.t3-setbtn').forEach(b=>b.onclick=openSettings);
  }
  aplica();
  T3.acesso={get,set};

  /* ====================== tour ====================== */
  const visivel=sel=>[...document.querySelectorAll(sel)].find(e=>e.getClientRects().length&&e.offsetWidth>0)||null;
  const PASSOS=[
    {t:'O palco',x:'O mapa é o centro da cena. As ferramentas ficam agrupadas no topo e o Grupo mostra Vital, Lucidez e Essência.',s:'#mapStage'},
    {t:'A ficha sem sair da Mesa',x:'A mini-ficha abre por cima do mapa: recursos, armas, rituais e rolagens em um toque.',s:'#gvBtn, #appRail60 [data-id="fichas"]'},
    {t:'Bancada & Investigação',x:'Documentos, quadros e o que o grupo descobriu. O Prontuário de Campo fica no 🗂 do mapa.',s:'#appRail60 [data-id="bancada"]'},
    {t:'Vila e Intervalo',x:'A Vila do Perseus guarda o quarto, os jogos e a Casa de Apostas. No Intervalo ela continua aberta.',s:'#appRail60 [data-id="vila"]'},
    {t:'Ache qualquer coisa',x:'Ctrl+K abre a busca rápida (no celular, em "Mais"). Shift+? lista os atalhos.',s:'#appRail60 [data-id="buscar"], #appRail60 .rl-more'}
  ];
  let caixa=null,luz=null,i=0,volta=null;
  function coloca(){
    if(!caixa)return;
    const el=visivel(PASSOS[i].s),vw=document.documentElement.clientWidth,vh=window.innerHeight;
    if(el){
      const r=el.getBoundingClientRect();
      Object.assign(luz.style,{display:'block',left:Math.max(2,r.left-4)+'px',top:Math.max(2,r.top-4)+'px',width:Math.min(vw-4,r.width+8)+'px',height:Math.min(vh-4,r.height+8)+'px'});
      const cw=caixa.offsetWidth,ch=caixa.offsetHeight;
      let top=r.bottom+12;if(top+ch>vh-8)top=r.top-ch-12;if(top<8)top=Math.max(8,vh-ch-90);
      caixa.style.left=Math.round(Math.max(8,Math.min(vw-cw-8,r.left+r.width/2-cw/2)))+'px';
      caixa.style.top=Math.round(top)+'px';
    }else{
      luz.style.display='none';
      caixa.style.left=Math.round((vw-caixa.offsetWidth)/2)+'px';caixa.style.top=Math.round((vh-caixa.offsetHeight)/2)+'px';
    }
  }
  function pinta(){
    const p=PASSOS[i];
    caixa.querySelector('h4').textContent=p.t;
    caixa.querySelector('p').textContent=p.x;
    caixa.querySelector('small').textContent='Passo '+(i+1)+' de '+PASSOS.length;
    caixa.querySelector('[data-t="v"]').disabled=!i;
    caixa.querySelector('[data-t="a"]').textContent=i===PASSOS.length-1?'Concluir':'Próximo';
    coloca();
  }
  function fim(){
    if(!caixa)return;
    caixa.remove();luz.remove();caixa=luz=null;
    document.removeEventListener('keydown',tecla,true);window.removeEventListener('resize',coloca);
    try{volta&&volta.isConnected&&volta.focus({preventScroll:true})}catch(e){}
  }
  function anda(d){
    if(d>0&&i===PASSOS.length-1){fim();return}
    i=Math.max(0,Math.min(PASSOS.length-1,i+d));pinta();
  }
  function tecla(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fim()}
    else if(e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();anda(1)}
    else if(e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();anda(-1)}
    else if(e.key==='Tab'){
      const f=[...caixa.querySelectorAll('button:not([disabled])')];let n=f.indexOf(document.activeElement)+(e.shiftKey?-1:1);
      e.preventDefault();f[(n+f.length)%f.length].focus();
    }
  }
  function start(){
    fim();volta=document.activeElement;i=0;
    try{T3.ajuda&&T3.ajuda.close()}catch(e){}
    luz=document.createElement('div');luz.id='tourLuz';luz.setAttribute('aria-hidden','true');
    caixa=document.createElement('div');caixa.id='tourCaixa';caixa.setAttribute('role','dialog');caixa.setAttribute('aria-modal','true');caixa.setAttribute('aria-labelledby','tourT');
    caixa.innerHTML='<small></small><h4 id="tourT"></h4><p aria-live="polite"></p><div><button type="button" class="btn small" data-t="p">Pular</button><span></span><button type="button" class="btn small" data-t="v">Voltar</button><button type="button" class="btn small primary" data-t="a">Próximo</button></div>';
    caixa.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;b.dataset.t==='p'?fim():anda(b.dataset.t==='a'?1:-1)};
    document.body.append(luz,caixa);
    document.addEventListener('keydown',tecla,true);window.addEventListener('resize',coloca);
    pinta();caixa.querySelector('[data-t="a"]').focus();
  }
  T3.tour={start,close:fim,get passo(){return caixa?i+1:0},total:PASSOS.length};

  const tp=T3.ajuda&&T3.ajuda.topics&&T3.ajuda.topics.mesa;
  if(tp){const _h=tp.h;tp.h=function(){return _h.apply(this,arguments)+'<p><button type="button" class="btn small" data-tour>🧭 Fazer o tour de 5 passos</button></p>'}}
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-tour]'))start()});
})();
