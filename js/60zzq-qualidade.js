/* ==========================================================================
   TULPA RPG — Qualidade visual
   Alto (padrão) · Equilibrado (sem desfoque, menos partículas) · Leve (sem
   partículas extras, clima parado, sem sombras nem texturas).
   A escolha é deste aparelho (localStorage tulpa_qualidade) e só muda a
   aparência. Carrega ANTES de js/61-init.js. IIFE: publica T3.qualidade e as
   variáveis window.tulpaQ / window.tulpaQF, lidas pelos efeitos.
   ========================================================================== */
(()=>{
'use strict';
if(window.__qualidade)return;window.__qualidade=true;
const NIVEIS=[['alto','Alto','Todos os efeitos.'],['equilibrado','Equilibrado','Sem desfoque e com menos partículas.'],['leve','Leve','Para aparelhos fracos: quase sem partículas, sem sombras, texturas ou clima animado.']];
const FATOR={alto:1,equilibrado:.55,leve:.15};
const get=()=>{let v='';try{v=localStorage.getItem('tulpa_qualidade')||''}catch(e){}return FATOR[v]!=null?v:'alto'};
const info=k=>NIVEIS.find(x=>x[0]===k)[2]+' Vale só neste aparelho.';
function apply(){
  const q=get();window.tulpaQ=q;window.tulpaQF=FATOR[q];
  if(document.body&&document.body.dataset.q!==q)document.body.dataset.q=q;
}
function set(v){
  if(FATOR[v]==null)return false;
  try{localStorage.setItem('tulpa_qualidade',v)}catch(e){}
  apply();window.dispatchEvent(new CustomEvent('tulpa:qualidade',{detail:v}));try{mapDraw7()}catch(e){}return true;
}
function bloco(){
  const body=$('modalBody');if(!body||body.querySelector('.q-bloco'))return;
  const q=get(),d=document.createElement('section');d.className='q-bloco';
  d.innerHTML='<h3 id="qT">Qualidade visual</h3><div class="q-ops" role="group" aria-labelledby="qT">'+NIVEIS.map(([k,n])=>'<button type="button" class="btn small" data-q="'+k+'" aria-pressed="'+(k===q)+'">'+n+'</button>').join('')+'</div><p class="sub" aria-live="polite">'+info(q)+'</p>';
  d.onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;set(b.dataset.q);d.querySelectorAll('[data-q]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));d.querySelector('p').textContent=info(b.dataset.q)};
  const bk=body.querySelector('.t3-backup');bk?bk.before(d):body.appendChild(d);
}
{const _os=openSettings;openSettings=function(){const out=_os.apply(this,arguments);try{bloco()}catch(e){console.warn('[qualidade]',e)}return out};T3.openSettings=openSettings;
  document.querySelectorAll('.t3-setbtn').forEach(b=>b.onclick=openSettings)}
apply();
T3.qualidade={get,set,niveis:NIVEIS};
})();
