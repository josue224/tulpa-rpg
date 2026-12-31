/* ==========================================================================
   TULPA RPG — Leitura imersiva de documentos
   Abre o documento que a pessoa JÁ está vendo na Bancada (o texto e a imagem
   vêm do próprio painel de detalhe, então o sigilo é o mesmo): tamanho da
   letra, zoom e lupa na imagem, aparências temáticas e um post-it pessoal,
   guardado só neste aparelho. O original nunca é alterado.
   Carrega ANTES de js/61-init.js. IIFE: só publica T3.leitura.
   ========================================================================== */
(()=>{
'use strict';
if(window.__leitura)return;window.__leitura=true;

const ESTILOS=[['tema','Do tema'],['papel','Papel antigo'],['maquina','Datilografado'],['fax','Cópia de fax'],['noite','Leitura noturna']];
const LS='tulpa_leit_estilo';
const noteKey=id=>`tulpa_postit_${camp3()?.id||'x'}_${uid3()||'eu'}_${id}`;
const get=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
const set=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
let root=null,back=null,font=18,zoom=1,lens=false;

function close(){
  if(!root)return;
  root.remove();root=null;
  window.removeEventListener('keydown',onKey,true);
  if(back&&back.isConnected)back.focus({preventScroll:true});
}
function onKey(e){
  if(!root)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return}
  if(e.key==='Tab'){
    const f=[...root.querySelectorAll('button,select,textarea,[tabindex="0"]')].filter(x=>!x.hidden&&!x.closest('[hidden]'));
    if(!f.length)return;
    const first=f[0],last=f[f.length-1];
    if(e.shiftKey&&(document.activeElement===first||!root.contains(document.activeElement))){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&(document.activeElement===last||!root.contains(document.activeElement))){e.preventDefault();first.focus()}
  }
  e.stopPropagation();
}
function apply(){
  root.querySelector('.lt-text').style.fontSize=font+'px';
  const img=root.querySelector('.lt-img');if(img)img.style.width=zoom*100+'%';
  const z=root.querySelector('[data-lt-z]');if(z)z.textContent=Math.round(zoom*100)+'%';
}
function open(d){
  if(!d||!d.id)return false;
  close();back=document.activeElement;zoom=1;lens=false;
  const style=ESTILOS.some(s=>s[0]===get(LS))?get(LS):'tema';
  const el=document.createElement('div');
  el.className='lt';el.dataset.estilo=style;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Leitura: '+(d.title||'documento'));
  el.innerHTML=`<header class="lt-bar dx-cab">
      <div class="dx-ttl"><h2 class="lt-title">${esc((d.code?d.code+' · ':'')+(d.title||'Documento'))}</h2></div>
      <div class="dx-ferr">
      <label class="lt-f"><span class="sr-only">Aparência</span><select class="lt-style">${ESTILOS.map(([v,l])=>`<option value="${v}" ${v===style?'selected':''}>${l}</option>`).join('')}</select></label>
      <button type="button" class="u-btn nu so" data-lt="menos" aria-label="Diminuir a letra">A−</button>
      <button type="button" class="u-btn nu so" data-lt="mais" aria-label="Aumentar a letra">A+</button>
      ${d.img?'<span class="lt-zg"><button type="button" class="u-btn nu so" data-lt="zout" aria-label="Afastar a imagem">−</button><span data-lt-z>100%</span><button type="button" class="u-btn nu so" data-lt="zin" aria-label="Aproximar a imagem">＋</button><button type="button" class="u-btn nu" data-lt="lupa" aria-pressed="false">Lupa</button></span>':''}
      <button type="button" class="u-btn nu" data-lt="nota" aria-pressed="false">Minha nota</button>
      <button type="button" class="u-btn nu so dx-x" data-lt="x" aria-label="Fechar a leitura" title="Fechar">${T3.dxi?.x||'×'}</button>
      </div>
    </header>
    <div class="lt-scroll" tabindex="0"><article class="lt-page">
      ${d.img?'<figure class="lt-fig"><div class="lt-pan"><img class="lt-img" alt="Imagem do documento"></div><div class="lt-lens" hidden aria-hidden="true"></div></figure>':''}
      <div class="lt-text"></div>
    </article></div>
    <aside class="lt-note u-via" hidden><label for="ltNote">Minha nota <span>Só você vê, neste aparelho</span></label><textarea id="ltNote" maxlength="2000" rows="6"></textarea></aside>`;
  el.querySelector('.lt-text').innerHTML=d.html||'<p><em>Sem texto.</em></p>';
  const img=el.querySelector('.lt-img');if(img)img.src=d.img;
  document.body.append(el);root=el;
  const ta=el.querySelector('#ltNote'),aside=el.querySelector('.lt-note'),nb=el.querySelector('[data-lt="nota"]');
  ta.value=get(noteKey(d.id));
  const showNote=on=>{aside.hidden=!on;nb.setAttribute('aria-pressed',on)};
  showNote(!!ta.value);
  ta.oninput=()=>set(noteKey(d.id),ta.value);
  el.querySelector('.lt-style').onchange=e=>{el.dataset.estilo=e.target.value;set(LS,e.target.value)};
  el.querySelectorAll('[data-lt]').forEach(b=>b.onclick=()=>{
    const a=b.dataset.lt;
    if(a==='x')return close();
    if(a==='nota'){showNote(aside.hidden);if(!aside.hidden)ta.focus();return}
    if(a==='mais')font=Math.min(30,font+2);else if(a==='menos')font=Math.max(14,font-2);
    else if(a==='zin')zoom=Math.min(4,zoom+.5);else if(a==='zout')zoom=Math.max(1,zoom-.5);
    else if(a==='lupa'){lens=!lens;b.setAttribute('aria-pressed',lens);el.querySelector('.lt-lens').hidden=true;el.querySelector('.lt-fig').classList.toggle('lupa',lens)}
    apply();
  });
  const fig=el.querySelector('.lt-fig');
  if(fig){
    const glass=el.querySelector('.lt-lens'),hide=()=>{glass.hidden=true};
    fig.addEventListener('pointermove',e=>{
      if(!lens)return;
      const r=img.getBoundingClientRect(),f=fig.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      if(x<0||y<0||x>r.width||y>r.height)return hide();
      glass.hidden=false;
      const s=glass.offsetWidth,k=2.5;
      glass.style.left=(e.clientX-f.left-s/2)+'px';glass.style.top=(e.clientY-f.top-s/2)+'px';
      glass.style.backgroundImage=`url("${String(d.img).replace(/["\\]/g,'\\$&')}")`;
      glass.style.backgroundSize=`${r.width*k}px ${r.height*k}px`;
      glass.style.backgroundPosition=`${s/2-x*k}px ${s/2-y*k}px`;
    });
    fig.addEventListener('pointerdown',e=>{if(lens)e.preventDefault()});
    fig.addEventListener('pointerleave',hide);
  }
  window.addEventListener('keydown',onKey,true);
  apply();el.querySelector('[data-lt="x"]').focus({preventScroll:true});
  return true;
}
T3.leitura={open,close,isOpen:()=>!!root};
})();
