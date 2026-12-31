/* ==========================================================================
   TULPA RPG · Fase 4 · Modos de trabalho, Modo Zen e central de atalhos
   Carrega ANTES de js/61-init.js. IIFE estrita: publica T3.trabalho, T3.zen
   e T3.atalhos. Só reorganiza a tela deste aparelho; nada vai para a mesa.
   ========================================================================== */
(()=>{
'use strict';
if(window.__trabalho)return;window.__trabalho=true;

const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const digitando=el=>!!(el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)));
const ocupado=()=>!!($('modalWrap')?.classList.contains('open')||window.T3?.mg?.open||document.querySelector('#mgRoot.open,#vilaRoot:not([hidden])'));
const naMesa=()=>viewKey()==='hub:table';
const clica=sel=>{const b=document.querySelector(sel);if(b)b.click();return!!b};

/* ===================== modos de trabalho ===================== */
const MODOS=[
  {id:'narrativa',nome:'Narrativa',desc:'Palco, chat, fitas e relógios',seats:false,dock:true,aba:'chat',grupo:true},
  {id:'combate',nome:'Combate',desc:'Mapa amplo, iniciativa, grupo e ações',seats:false,dock:true,aba:'combate',grupo:true},
  {id:'investigacao',nome:'Investigação',desc:'Bancada, documentos e prontuário',seats:false,dock:true,aba:'docs',grupo:false},
  {id:'intervalo',nome:'Vila',desc:'Vila do Perseus, Arcade e Casa de Apostas',seats:false,dock:true,aba:'chat',grupo:true}
];
let modo=MODOS.some(m=>m.id===ls('tulpa_modo'))?ls('tulpa_modo'):'';

function painel(sel,ligado){
  /* usa os próprios botões da barra: o app shell guarda a preferência */
  const atual=sel==='seats'?!document.body.classList.contains('mesa-seats-off'):document.body.classList.contains('mesa-dock-on');
  if(atual!==ligado)clica(sel==='seats'?'#mbSeats60':'#mbDock60');
}
function arruma(m){
  if(!naMesa())return;
  if(window.innerWidth>860){painel('seats',m.seats);painel('dock',m.dock)}
  setDock6(m.aba,true);
  const t=document.querySelector('#partyBar .pb-toggle');
  if(t&&(t.getAttribute('aria-expanded')==='true')!==(m.grupo&&window.innerWidth>860))t.click();
  T3.mesaHud?.closeRolls();
}
function define(id){
  const m=MODOS.find(x=>x.id===id);
  modo=m?id:'';ls('tulpa_modo',modo||null);
  if(m&&!naMesa())clica('#appRail60 [data-id=mesa]');
  if(m)setTimeout(()=>{arruma(m);barra()},naMesa()?0:200);
  document.body.dataset.modo=modo;
  barra();rotulo();
}
function irVila(depois){
  if(typeof T3.canAccessArcade==='function'&&!T3.canAccessArcade()){toast('A Vila fica disponível sem call ativa, no Intervalo ou fora do mapa principal.');return}
  Promise.resolve(T3.vilaOpen?.()).then(()=>{if(depois)setTimeout(depois,350)}).catch(e=>console.warn('[modo] vila',e));
}
/* atalhos do modo escolhido: {label, run, gm, show} */
const extras={narrativa:[],combate:[],investigacao:[],intervalo:[]};
const ATALHOS={
  narrativa:[
    {label:'Quem fala',run:()=>clica('#mapStage .palco button')},
    {label:'Clima e cartões',run:()=>clica('#mapTools .dc-open')},
    {label:'Fitas K7',gm:true,run:()=>T3.fita?.open()},
    {label:'Novo relógio',gm:true,run:()=>T3.relogios?.novo()},
    {label:'Chat e sussurros',run:()=>setDock6('chat',true)}
  ],
  combate:[
    {label:'Iniciar ou ver combate',run:()=>{setDock6('combate',true);clica('#cbStart')}},
    {label:'Ações rápidas',gm:true,run:()=>T3.mesaViva?.open()},
    {label:'Rolagens',run:()=>T3.mesaHud?.openRolls()}
  ],
  investigacao:[
    {label:'Bancada',run:()=>{fechaAbas();T3.bancada?.open()}},
    {label:'Documentos',run:()=>{fechaAbas();vaiMesa(()=>setDock6('docs',true))}},
    {label:'Manual',run:()=>{fechaAbas();T3.manualOpen?.()}}
  ],
  intervalo:[
    {label:'Vila do Perseus',run:()=>irVila()},
    {label:'Salão Arcade (pela Vila)',run:()=>irVila()},
    {label:'Casa de Apostas',run:()=>irVila(()=>T3.casaApostas?.open())}
  ]
};
function fechaAbas(){['#m31x','#sys29x','#bn60rClose'].forEach(s=>{const b=document.querySelector(s),box=b&&b.closest('#man31,#sys29,#bn60r');if(box&&!box.classList.contains('hide'))b.click()})}
function vaiMesa(depois){if(naMesa())return depois();clica('#appRail60 [data-id=mesa]');setTimeout(depois,200)}
const itens=id=>ATALHOS[id].concat(extras[id]).filter(a=>(!a.gm||isGM6())&&(!a.show||a.show()));

/* menu na barra da Mesa */
let menu=null;
function fechaMenu(foco){
  if(!menu)return;
  menu.remove();menu=null;
  const b=$('wsBtn');if(b){b.setAttribute('aria-expanded','false');if(foco)b.focus()}
}
function abreMenu(){
  if(menu){fechaMenu(true);return}
  const b=$('wsBtn');if(!b)return;
  menu=document.createElement('div');menu.id='wsMenu';menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Modos de trabalho');
  menu.innerHTML='<p class="ws-t">Modos de trabalho</p><div class="ws-modos">'+MODOS.map(m=>'<button type="button" data-ws="'+m.id+'" aria-pressed="'+(modo===m.id)+'"><b>'+m.nome+'</b><small>'+m.desc+'</small></button>').join('')+'</div>'+
    (modo?'<p class="ws-t">Atalhos deste modo</p><div class="ws-kit">'+itens(modo).map((a,i)=>'<button type="button" class="btn small" data-wsa="'+i+'">'+a.label+'</button>').join('')+'<button type="button" class="btn small" data-ws="">Sair do modo</button></div>':'')+
    '<div class="ws-pe"><button type="button" class="btn small" data-wsz>Modo Zen</button><button type="button" class="btn small" data-wsk>Lista de atalhos</button></div>';
  document.body.appendChild(menu);
  const a=b.getClientRects().length?b:$('mbMoreBtn60'),r=a.getBoundingClientRect(),w=menu.offsetWidth;
  menu.style.top=Math.min(innerHeight-60,r.bottom+6)+'px';
  menu.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';
  menu.style.maxHeight=Math.max(200,innerHeight-r.bottom-90)+'px';
  b.setAttribute('aria-expanded','true');
  menu.addEventListener('click',e=>{
    const x=e.target.closest('button');if(!x)return;
    e.stopPropagation();
    if(x.dataset.ws!==undefined){define(x.dataset.ws);fechaMenu(false);return}
    if(x.dataset.wsa!==undefined){const a=itens(modo)[+x.dataset.wsa];fechaMenu(false);try{a.run()}catch(err){console.warn('[modo]',err)}return}
    fechaMenu(false);
    if(x.hasAttribute('data-wsz'))zen(true);else atalhos();
  });
  menu.querySelector('button').focus({preventScroll:true});
}
document.addEventListener('click',e=>{if(menu&&!menu.contains(e.target)&&!e.target.closest?.('#wsBtn'))fechaMenu(false)},true);

/* alternância rápida da investigação: continua à vista com a Bancada ou o Manual abertos */
let tira=null;
function barra(){
  const on=modo==='investigacao'&&document.body.classList.contains('has-shell')&&!document.body.classList.contains('zen');
  if(!on){if(tira){tira.remove();tira=null}return}
  const l=[{label:'Mesa',run:()=>{fechaAbas();vaiMesa(()=>{})}}].concat(itens('investigacao'));
  const sig=l.map(a=>a.label).join();
  if(!tira){tira=document.createElement('nav');tira.id='wsBar';tira.setAttribute('aria-label','Alternar na investigação');document.body.appendChild(tira)}
  if(tira.dataset.sig===sig)return;tira.dataset.sig=sig;
  tira.innerHTML=l.map((a,i)=>'<button type="button" data-wsb="'+i+'">'+a.label+'</button>').join('')+'<button type="button" data-wsb="x" aria-label="Sair do modo Investigação">✕</button>';
  tira.onclick=e=>{const b=e.target.closest('[data-wsb]');if(!b)return;if(b.dataset.wsb==='x'){define('');return}try{l[+b.dataset.wsb].run()}catch(err){console.warn('[modo]',err)}};
}
function rotulo(){
  const b=$('wsBtn');if(!b)return;
  const m=MODOS.find(x=>x.id===modo),h=T3.mesaIc('modos')+'<span class="ws-l">Atalhos</span>';
  if(b.__h!==h){b.__h=h;b.innerHTML=h;b.setAttribute('aria-label','Modos de trabalho'+(m?': '+m.nome:''))}
}
function botao(){
  const barraMesa=$('mesaBar');if(!barraMesa)return;
  let b=$('wsBtn');
  if(!b){
    b=document.createElement('button');b.type='button';b.id='wsBtn';b.className='btn small';
    b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');b.title='Modos de trabalho, Modo Zen e atalhos';
    b.onclick=abreMenu;
  }
  const esq=$('mbLeft');
  if(window.innerWidth<=860||!esq)T3.trabalho.encaixa(b,$('mbMoreBtn60'));
  else if(b.parentNode!==esq)esq.appendChild(b);
  segmentos(b);
  /* busca já está no menu lateral; fichas do grupo e foco são raros: ficam no Mais, com nome */
  const mais=$('mbMore60');
  if(mais){
    let g=$('mbVer60');if(!g){g=document.createElement('div');g.id='mbVer60';g.className='mb-group';mais.appendChild(g)}
    [['mbSeats60','Fichas do grupo'],['mbFocus60','Modo Foco']].forEach(([id,n])=>{const x=$(id);if(x&&x.parentNode!==g){x.textContent=n;x.classList.remove('mb-ico');g.appendChild(x)}});
  }
  {const d=$('mbDock60');if(d&&!d.querySelector('.mic'))d.innerHTML=T3.mesaIc('painel')}
  rotulo();
}
/* os quatro modos à vista; o botão ao lado guarda os atalhos do modo */
function segmentos(antes){
  let s=$('wsSeg');
  if(!s){
    s=document.createElement('div');s.id='wsSeg';s.setAttribute('role','group');s.setAttribute('aria-label','Modo de trabalho');
    s.innerHTML=MODOS.map(m=>'<button type="button" data-seg="'+m.id+'" title="'+m.desc+'"><span class="ws-n">'+m.nome+'</span></button>').join('');
    s.onclick=e=>{const x=e.target.closest('[data-seg]');if(x)define(modo===x.dataset.seg?'':x.dataset.seg)};
  }
  if(antes.parentNode&&(s.parentNode!==antes.parentNode||s.nextSibling!==antes))antes.parentNode.insertBefore(s,antes);
  s.querySelectorAll('[data-seg]').forEach(x=>{const on=String(x.dataset.seg===modo);if(x.getAttribute('aria-pressed')!==on)x.setAttribute('aria-pressed',on)});
}

/* ===================== modo zen ===================== */
let zenOn=false,sair=null;
function zen(on){
  on=on===undefined?!zenOn:!!on;
  if(on&&!naMesa()){clica('#appRail60 [data-id=mesa]');setTimeout(()=>zen(true),250);return}
  if(on===zenOn)return;
  zenOn=on;
  document.body.classList.toggle('zen',on);
  if(on){
    fechaMenu(false);T3.dock?.open('');
    sair=document.createElement('button');sair.type='button';sair.id='zenSair';sair.textContent='✕ Sair do Zen';
    sair.setAttribute('aria-label','Sair do Modo Zen (Esc)');sair.onclick=()=>zen(false);
    document.body.appendChild(sair);
    toast('Modo Zen. Esc ou o botão no canto para voltar.');
  }else{sair?.remove();sair=null}
  barra();
  requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
}
T3.zen={toggle:zen,get on(){return zenOn}};

/* ===================== central de atalhos ===================== */
const AREAS=[
  ['Geral',[['Ctrl+K','Busca rápida'],['Shift+?','Esta lista de atalhos'],['Alt+1','Mesa'],['Alt+2','Fichas'],['Alt+3','Manual Vivo'],['Alt+4','Vila do Perseus'],['Alt+5','Bancada'],['[','Abrir ou recolher a navegação'],['Esc','Fechar o que estiver aberto']]],
  ['Mesa',[['Alt+F','Modo Foco (esconde os painéis)'],['Shift+F ou F','Modo Zen (F vale quando seu token não tem lanterna)'],['Shift+S','Escudo do Mestre',true],['R','Ações rápidas do Mestre',true],['Shift+N','Próximo turno',true]]],
  ['Mapa',[['W A S D ou setas','Andar com o token'],['Q','Girar o olhar'],['E','Interagir (toque curto) ou girar'],['Espaço','Interagir com porta ou interruptor'],['F','Ligar ou desligar a lanterna'],['G','Pegar item no chão'],['Alt+clique','Ping para todos'],['L (segurar)','Ponto de destaque',true],[', e .','Trocar de token'],['Enter ou M','Menu do token'],['Shift ou Ctrl+clique','Selecionar vários tokens',true],['Ctrl+C / Ctrl+V / Ctrl+X','Copiar, colar e recortar tokens',true],['Ctrl+Z / Ctrl+Y','Desfazer e refazer (grupo, paredes, Quadro)']]],
  ['Quadro da Bancada',[['Setas','Mover o item'],['C','Ligar dois itens'],['Delete','Apagar'],['Ctrl+Z / Ctrl+Y','Desfazer e refazer']]]
];
function atalhos(){
  const gm=isGM6();
  openModal('ATALHOS','Teclado','<div class="kb">'+AREAS.map(([nome,l])=>'<section><h4>'+nome+'</h4><dl>'+l.filter(x=>!x[2]||gm).map(([k,d])=>'<div><dt><kbd>'+k+'</kbd></dt><dd>'+d+'</dd></div>').join('')+'</dl></section>').join('')+'</div><p class="sub">Os atalhos não disparam enquanto você escreve num campo.</p>','Fechar',()=>closeModal());
}
T3.atalhos=atalhos;

/* temLanterna: com lanterna, F continua sendo a lanterna do mapa */
const temLanterna=()=>{try{const t=ctlTok10();return!!(t&&hasLight10(charById(t.charId))&&keyOk10({target:document.body}))}catch(e){return false}};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(menu){e.preventDefault();e.stopPropagation();fechaMenu(true);return}
    if(zenOn&&!$('modalWrap')?.classList.contains('open')){zen(false)}
    return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||digitando(e.target)||!document.body.classList.contains('has-shell')||ocupado())return;
  if(e.key==='?'){e.preventDefault();e.stopPropagation();atalhos();return}
  if(e.code==='KeyF'&&(naMesa()||zenOn)){
    if(!e.shiftKey&&temLanterna())return;
    e.preventDefault();e.stopPropagation();zen();
  }
},true);

/* ===================== ligação ===================== */
/* no celular a barra não cabe mais botões: eles vão para o "⋯ Mais" */
function encaixa(b,antes){
  const bar=$('mesaBar'),mais=$('mbMore60');if(!bar)return;
  if(window.innerWidth<=860&&mais){if(b.parentNode!==mais)mais.appendChild(b)}
  else if(b.parentNode!==bar)bar.insertBefore(b,antes&&antes.parentNode===bar?antes:null);
}
const pinta=()=>{try{if(!camp3())return;botao();barra();if(zenOn&&!naMesa())zen(false)}catch(e){console.warn('[modo]',e)}};
{const _l=layoutMesa6;layoutMesa6=function(){const out=_l.apply(this,arguments);pinta();return out};T3.mesaLayout=layoutMesa6}
setInterval(()=>{if(!document.hidden)pinta()},1200);
M6.hooks.leave.push(()=>{zen(false);fechaMenu(false);if(tira){tira.remove();tira=null}});
document.body.dataset.modo=modo;

T3.trabalho={encaixa,open:abreMenu,set:define,get:()=>modo,modos:MODOS.map(m=>m.id),add:(id,a)=>{if(extras[id]&&!extras[id].some(x=>x.label===a.label))extras[id].push(a)}};
})();
