/* ===================================================================
   TULPA · ETAPA 30 — Motivos para juntar Óbolos (100% fora das regras)
   🪑 Quarto decorado + 🏘️ visitar o Perseus dos amigos com carinho
   🃏 Cápsulas e Álbum de Figurinhas (Comum, Raro, Épico, Mítico)
   ✨ Cosméticos: molduras animadas, títulos e efeitos de dado
   🎯 Missões do dia e 🎰 apostas amigáveis nos jogos competitivos
   Tudo fica em PET.x30 (salvo junto com o Perseus, na ficha).
   Onda 7: álbum, cápsulas e venda estão no js/60zl; visitas e trocas no
   js/60zm; missões do dia e login no js/60zn; quarto no js/60zk. As
   funções com o mesmo nome aqui são os pontos de encaixe dessas camadas.
   =================================================================== */
const PS30={deco:null,visit:null,raf:0,gtab:'cap',opening:false,likes:{},likesAt:0,bets:{},paid:{},betDone:{}};
T3.x30=PS30;
const MV30={
  poster:{n:'Pôster do Véu',ico:'🖼️',p:40,x:58,y:96,s:56,d:'Um mapa antigo do Véu, preso com fita.'},
  neon:{n:'Letreiro Neon',ico:'💡',p:70,x:232,y:44,s:42,d:'Pisca “TULPA” de madrugada.'},
  globo:{n:'Globo Astral',ico:'🔮',p:65,x:334,y:96,s:44,d:'Mostra o céu de outro plano.'},
  estante:{n:'Estante de Grimórios',ico:'📚',p:55,x:46,y:214,s:58,d:'Livros que sussurram quando ninguém olha.'},
  aquario:{n:'Aquário Etéreo',ico:'🐠',p:90,x:432,y:150,s:44,d:'Peixes que nadam no ar.'},
  fliperama:{n:'Fliperama',ico:'🕹️',p:150,x:46,y:330,s:64,d:'Joga Voo Além do Véu sozinho, de noite.'},
  planta:{n:'Plantinha da Natureza',ico:'🪴',p:30,x:446,y:360,s:52,d:'Cresce um pouco a cada carinho.'},
  vitrola:{n:'Vitrola',ico:'📻',p:80,x:378,y:376,s:46,d:'Toca discos antigos de Essência.'},
  discos:{n:'Coleção de Discos',ico:'💿',p:45,x:336,y:398,s:30,d:'Do Ritual Rhythm aos clássicos.'},
  tapete:{n:'Tapete Rúnico',ico:'🟣',p:35,x:214,y:404,s:34,d:'Fica embaixo do Perseus. Ele aprova.'},
  telescopio:{n:'Telescópio',ico:'🔭',p:110,x:142,y:392,s:40,d:'Para espiar o Plano Astral.'},
  trofeu:{n:'Troféu do Arcade',ico:'🏆',p:120,x:130,y:96,s:38,d:'Ninguém sabe de qual jogo.'},
};
const CARDS30=[
  ['nat','Natureza','🌿','c','Folha que fala com raízes.'],['ine','Inexistência','🕳️','c','Um buraco que olha de volta.'],['ilu','Ilusão','🎭','c','Nada aqui é o que parece.'],['ver','Verdade','👁️','c','O olho que não pisca.'],['fe','Fé','🕯️','c','A vela que nunca apaga.'],
  ['ampola','Ampola de Essência','🧪','c','Brilha quando alguém mente.'],['fita','Fita K7 Maldita','📼','c','Lado B: só estática.'],['lanterna','Lanterna Fraca','🔦','c','Pisca nas horas erradas.'],['emf','Medidor EMF','📟','c','Apita perto do Mestre.'],['racao','Ração Astral','🥣','c','O Perseus aprova.'],
  ['loaf','Perseus Pão','🍞','c','Formato de pão. Cortisol zero.'],['chill','Perseus de Boa','😎','c','Nada abala.'],['guaxinim','Guaxinim do Lixo','🦝','c','Parente distante.'],
  ['cao','Cão de Fumaça','🐕','r','Late sem som.'],['guarda','Homem do Guarda-chuva','☂️','r','Nunca chove onde ele está.'],['sombra','Sombra Faminta','👤','r','Come a luz da lanterna.'],['boneca','Boneca do Sótão','🪆','r','Muda de lugar à noite.'],
  ['67','Perseus 67','6️⃣','r','Ninguém sabe por quê.'],['omg','Perseus OMG','😱','r','Viu o 20 natural.'],['guitarra','Perseus Guitarrista','🎸','r','Solo de Essência.'],['espelho','Espelho Partido','🪞','r','Sete anos de Lucidez.'],
  ['colapso','Colapso de Lucidez','🌀','e','A mente rachou.'],['extase','Êxtase','✨','e','Tudo brilha demais.'],['abismo','Labirinto do Abismo','🗝️','e','A chave abre outra porta.'],['trono','Trono do Mestre','👑','e','Só um senta.'],['vazio','O Vazio','⬛','e','Não tem verso.'],
  ['veu','Além do Véu','🌌','m','O outro lado também te vê.'],['perseus','Perseus Cósmico','🐈‍⬛','m','O gato original. Holográfico.'],['mestre','O Mestre','🎲','m','Rola atrás do escudo.'],['tulpa','A Tulpa','🫥','m','Nasceu da sua mente.'],
].map(([id,n,ico,r,d])=>({id,n,ico,r,d}));
const RAR30={c:{n:'Comum',w:60,dup:4},r:{n:'Raro',w:27,dup:8},e:{n:'Épico',w:10,dup:15},m:{n:'Mítico',w:3,dup:30}};
const CAP30=25;
const FR30={fogo:{n:'Fogo Astral',ico:'🔥',p:120,d:'Chamas azuis giram em volta da foto.'},glitch:{n:'Glitch',ico:'📺',p:110,d:'A foto treme como fita velha.'},neon:{n:'Brilho Neon',ico:'💗',p:90,d:'Contorno rosa e ciano que pulsa.'},dourado:{n:'Dourado',ico:'🥇',p:180,d:'Moldura de ouro com brilho correndo.'}};
const TT30={volei:{n:'Lenda do Vôlei',p:80},inabalavel:{n:'Mente Inabalável',p:80},uno:{n:'Mestre do UNO',p:70},rei:{n:'Rei do Arcade',p:150},gato:{n:'Tutor de Gato Astral',p:50},colecao:{n:'Colecionador do Véu',p:0,need:'Complete 20 figurinhas do Álbum.'},sortudo:{n:'Sortudo do 20',p:100},sombra:{n:'Andarilho das Sombras',p:90},
  cacador:{n:'Caçador de Interferências',p:0,need:'Álbum de selos da Vila: resolva um caso no Sinal de Interferência.'},
  mdojo:{n:'Mestre do Dojo',p:0,need:'Álbum de selos da Vila: chegue a Mestre do Véu no Dojo.'},
  robolos:{n:'Rei dos Óbolos',p:0,need:'Álbum de selos da Vila: tenha 1.000 Óbolos.'},
  maestria:{n:'Maestria Rítmica',p:0,need:'Álbum de selos da Vila: tire S no Ritmo da Ressonância.'},
  sobrevivente:{n:'Sobrevivente da Arena',p:0,need:'Álbum de selos da Vila: derrube um chefe na Arena Elemental.'}};
const DX30={brasas:{n:'Brasas',ico:'🔥',p:70,col:['#ff9b3d','#ffd36b','#ff5a2a']},estrelas:{n:'Chuva de Estrelas',ico:'⭐',p:80,col:['#fff4b0','#ffd36b','#b9c8ff']},glitch:{n:'Glitch',ico:'👾',p:90,col:['#00f0ff','#ff2bd6','#ffffff']},ouro:{n:'Ouro',ico:'🪙',p:120,col:['#ffd36b','#e8b04a','#fff1c0']},coracoes:{n:'Corações',ico:'💜',p:60,col:['#ff7ab6','#c08cff','#ffd1e8']}};
const MS30=[
  {id:'voo20',t:'Faça 20 pontos no Voo Além do Véu',g:'voo',k:'score',n:20,r:40},
  {id:'salto',t:'Faça 300 pontos no Salto Astral',g:'salto',k:'score',n:300,r:35},
  {id:'uno',t:'Vença 1 partida de UNO Teosófico',g:'uno',k:'win',n:1,r:50},
  {id:'velha',t:'Vença 1 Jogo da Velha Teosófico',g:'velha',k:'win',n:1,r:35},
  {id:'volley',t:'Vença 1 partida de Tulpa Volley',g:'volley',k:'win',n:1,r:50},
  {id:'rinha',t:'Vença 1 luta na Rinha de Tulpas',g:'rinha',k:'win',n:1,r:45},
  {id:'rhythm',t:'Vença 1 duelo no Ritual Rhythm',g:'rhythm',k:'win',n:1,r:45},
  {id:'play3',t:'Jogue 3 partidas de qualquer jogo',g:'*',k:'play',n:3,r:30},
  {id:'play5',t:'Jogue 5 partidas de qualquer jogo',g:'*',k:'play',n:5,r:45},
  {id:'runner',t:'Corra 600 m no Corredor do Vazio',g:'runner',k:'score',n:600,r:40},
  {id:'blast',t:'Faça 400 pontos no Block Blast Astral',g:'blast',k:'score',n:400,r:35},
  {id:'feed',t:'Alimente o Perseus 3 vezes',g:'pet',k:'feed',n:3,r:25},
  {id:'caps',t:'Abra 1 cápsula de figurinhas',g:'pet',k:'caps',n:1,r:20},
  {id:'visit',t:'Deixe um carinho no Perseus de alguém',g:'pet',k:'like',n:1,r:25},
];
/* jogos competitivos que a Casa de Apostas aceita em mesa PvP (só entre pessoas; cooperativos ficam de fora) */
const BETG30=['volley','rhythm','uno','rinha','velha','fuga','runner','vazio','corrida','blackjack','stop','codenames','gartic','pacman','dama','buckshot','battletabs','card_jitsu','termo','slither','agar','tank_boom','vinteum','julgamento','poco','voo','salto','coleta','eco','abismo','torneio'];
const BETV30=[0,10,25,50,100];

/* ---------- estado salvo ---------- */
function x30(){
  petLoad20();const b={mv:{own:{},on:{}},cards:{},caps:0,cos:{own:{fr:{},tt:{},dx:{}},eq:{fr:'',tt:'',dx:''}},miss:{day:'',list:[]},bets:{}};
  const x=PET.x30=PET.x30&&typeof PET.x30==='object'?PET.x30:{};
  x.mv={own:{...(x.mv?.own||{})},on:{...(x.mv?.on||{})}};x.cards={...(x.cards||{})};x.caps=Number(x.caps)||0;
  x.cos={own:{fr:{...(x.cos?.own?.fr||{})},tt:{...(x.cos?.own?.tt||{})},dx:{...(x.cos?.own?.dx||{})}},eq:{...b.cos.eq,...(x.cos?.eq||{})}};
  x.miss=x.miss&&typeof x.miss==='object'?x.miss:b.miss;x.bets=x.bets&&typeof x.bets==='object'?x.bets:{};
  return x;
}
T3.x30data=x30;
const save30=()=>petSave20(true);
/* cosméticos e quarto dos outros jogadores: o js/60zm lê a ficha ou o resumo público */
function petOfUid30(u){if(u&&u===uid3()){petLoad20();return PET}return null}
const cosOf30=u=>petOfUid30(u)?.x30?.cos?.eq||{};

/* ---------- 🎯 missões do dia (js/60zn) e 🃏 cápsulas (js/60zl) ---------- */
const day30=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function hash30(s){let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function missions30(){return[]}
function progress30(){}
T3.mission30=(...a)=>progress30(...a);
function openCap30(){return null}
/* ---------- telas novas dentro do Perseus ---------- */
const NEWTABS30=[['deco','🪑 Decorar'],['visit','🏘️ Visitar'],['gacha','🃏 Cápsulas'],['cos','✨ Visual da Mesa'],['miss','📅 Diário']];
NEWTABS30.forEach(t=>{if(!TABS20.some(x=>x[0]===t[0]))TABS20.splice(TABS20.length-2,0,t)});
{const _pr30=petRender20;petRender20=function(){
  const mine=NEWTABS30.some(t=>t[0]===PS20.tab);cancelAnimationFrame(PS30.raf);PS30.raf=0;PS30.visit=PS30.visit&&PS20.tab==='visit'?PS30.visit:null;
  if(!mine)return _pr30.apply(this,arguments);
  const real=PS20.tab;PS20.tab='rank';try{_pr30.apply(this,arguments)}finally{PS20.tab=real}
  $$('[data-ptab]').forEach(b=>{const on=b.dataset.ptab===real;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  const body=$('ptBody');if(!body)return;
  if(real==='deco')decoTab30(body);else if(real==='visit')visitTab30(body);else if(real==='gacha')gachaTab30(body);else if(real==='cos')cosTab30(body);else missTab30(body);
}}
/* --- 🪑 quarto --- */
function deco30(x,on,t){
  Object.keys(on||{}).forEach(k=>{const m=MV30[k];if(!m)return;
    x.save();x.font=`${m.s}px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif`;x.textAlign='center';x.textBaseline='middle';
    if(k==='neon'){x.shadowColor='#ff4fd8';x.shadowBlur=10+Math.sin((t||0)*3)*6}
    if(k==='aquario'){x.translate(0,Math.sin((t||0)*1.6)*2)}
    x.fillText(m.ico,m.x,m.y);x.restore()});
}
{const _dl30=drawLamp20;drawLamp20=function(x,on,t){_dl30.apply(this,arguments);if(PS30.deco)try{deco30(x,PS30.deco,t)}catch(e){}}}
{const _pd30=petDraw20;petDraw20=function(x,t){PS30.deco=x30().mv.on;try{return _pd30.apply(this,arguments)}finally{PS30.deco=null}}}
function roomCanvas30(cv,pet,t=1){
  const x=cv.getContext('2d'),eq=pet?.eq||{sk:'orig',bg:'quarto'},k=cv.width/PW20;
  x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.scale(k,cv.height/PH20);
  drawBg20(x,eq.bg||'quarto',PW20,PH20,t,true);PS30.deco=pet?.x30?.mv?.on||{};drawLamp20(x,true,t);PS30.deco=null;
  const im=petImg20(eq,-1);if(im){const s=CS20;x.drawImage(im,CX20-s/2,CY20+s*.5-s,s,s)}
  x.restore();
}
function decoTab30(body){
  const x=x30();
  body.innerHTML=`<div class="x30"><p class="pt-hint">Monte o quarto do seu Perseus. Os amigos da mesa podem visitar e deixar carinho.</p><canvas class="x30-room" id="x30room" width="480" height="420" aria-label="Prévia do quarto"></canvas>
    <div class="pt-shop">${Object.entries(MV30).map(([k,m])=>{const own=!!x.mv.own[k],on=!!x.mv.on[k];return`<article class="pt-item${on?' eq':''}"><div class="x30-ico" aria-hidden="true">${m.ico}</div><div class="pt-itx"><b>${esc(m.n)}</b><span class="sub">${esc(m.d)}</span></div><button type="button" class="btn small ${own?'':'primary'}" data-mv30="${k}">${!own?`Comprar · 🪙 ${m.p}`:on?'Guardar':'Colocar no quarto'}</button></article>`}).join('')}</div></div>`;
  const cv=$('x30room');const loop=now=>{if(!MG.open||!cv||!cv.isConnected){PS30.raf=0;return}roomCanvas30(cv,PET,now/1000);PS30.raf=requestAnimationFrame(loop)};if(SPR.ok)PS30.raf=requestAnimationFrame(loop);else setTimeout(()=>roomCanvas30(cv,PET),400);
  $$('[data-mv30]').forEach(b=>b.onclick=()=>{const k=b.dataset.mv30,m=MV30[k];
    if(!x.mv.own[k]){if(PET.coins<m.p){toast(`🪙 Faltam ${m.p-PET.coins} Óbolos para ${m.n}.`);fx5('error');return}PET.coins-=m.p;x.mv.own[k]=1;x.mv.on[k]=1;fx5('buy20');toast(`🪑 ${m.n} já está no quarto.`)}
    else if(x.mv.on[k])delete x.mv.on[k];else x.mv.on[k]=1;
    save30();petRender20()});
}
/* --- 🏘️ visitar (js/60zm) --- */
function friends30(){return[]}
function visitTab30(){}
{const _om30=mgOnMsg;mgOnMsg=function(p){
  try{if(p&&p.t==='bet30'&&p.id){(PS30.paid[p.id]=PS30.paid[p.id]||{})[p.from]=!!p.ok;return}}catch(e){}
  return _om30.apply(this,arguments);
}}
/* --- 🃏 cápsulas e álbum (js/60zl) --- */
function gachaTab30(){}
const reduce30=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
/* --- ✨ cosméticos --- */
function cosTab30(body){
  const x=x30(),eq=x.cos.eq,own=x.cos.own;
  const btn=(cat,k,p,need)=>{const o=!!own[cat][k]||p===0&&!need,on=eq[cat]===k;return`<button type="button" class="btn small ${o?'':'primary'}" data-c30="${cat}|${k}" ${need&&!own[cat][k]?'disabled':''}>${on?'Tirar':o?'Usar':need?'Bloqueado':`Comprar · 🪙 ${p}`}</button>`};
  body.innerHTML=`<div class="x30"><p class="pt-hint">Só visual: aparece para a mesa toda e não muda nenhuma regra do RPG.</p>
   <section class="pt-shop-sec"><h3>Molduras animadas</h3><p class="sub">Na sua foto do card da mesa.</p><div class="pt-shop">${Object.entries(FR30).map(([k,f])=>`<article class="pt-item${eq.fr===k?' eq':''}"><div class="x30-frprev fr30 fr30-${k}"><span>${esc((nm(myArcChar?.()||{})||'?').slice(0,1))}</span></div><div class="pt-itx"><b>${f.ico} ${esc(f.n)}</b><span class="sub">${esc(f.d)}</span></div>${btn('fr',k,f.p)}</article>`).join('')}</div></section>
   <section class="pt-shop-sec"><h3>Títulos</h3><p class="sub">Embaixo do seu nome na mesa e no Arcade.</p><div class="pt-shop">${Object.entries(TT30).map(([k,t])=>`<article class="pt-item${eq.tt===k?' eq':''}"><div class="pt-itx"><b class="tt30">${esc(t.n)}</b><span class="sub">${t.need?esc(t.need):''}</span></div>${btn('tt',k,t.p,t.need)}</article>`).join('')}</div></section>
   <section class="pt-shop-sec"><h3>Efeitos de dado</h3><p class="sub">Partículas quando você rola um dado na mesa.</p><div class="pt-shop">${Object.entries(DX30).map(([k,d])=>`<article class="pt-item${eq.dx===k?' eq':''}"><div class="x30-dxprev" style="--c1:${d.col[0]};--c2:${d.col[1]}" aria-hidden="true">${d.ico}</div><div class="pt-itx"><b>${esc(d.n)}</b></div>${btn('dx',k,d.p)}</article>`).join('')}</div></section></div>`;
  $$('[data-c30]').forEach(b=>b.onclick=()=>{const [cat,k]=b.dataset.c30.split('|'),def=(cat==='fr'?FR30:cat==='tt'?TT30:DX30)[k];
    if(!own[cat][k]&&!(def.p===0&&!def.need)){if(def.need)return;if(PET.coins<def.p){toast(`🪙 Faltam ${def.p-PET.coins} Óbolos.`);fx5('error');return}PET.coins-=def.p;own[cat][k]=1;eq[cat]=k;fx5('buy20');toast(`✨ ${def.n} é seu e já está em uso.`)}
    else eq[cat]=eq[cat]===k?'':k;
    save30();petRender20();cosApply30(true)});
}
/* --- 📅 login diário e missões (js/60zn) --- */
function missTab30(){}
/* progresso de cuidados (alimentar) */
{const _pf30=petEat20;petEat20=function(){const out=_pf30.apply(this,arguments);try{progress30('feed')}catch(e){}return out}}

/* ---------- 🎰 apostas amigáveis ---------- */
/* Óbolos só valem em mesa da Casa de Apostas (room.casa): a Área Casual nunca aposta */
const betOk30=r=>!!r&&r.mode==='multi'&&!!r.casa&&BETG30.includes(r.g);
{const _lb30=mgLobby;mgLobby=function(){
  const out=_lb30.apply(this,arguments);
  try{
    const r=MG.room,m=$('mgMain');if(!r||!m)return out;
    /* títulos ao lado do nome */
    $$('.mg-players li',m).forEach((li,i)=>{const p=r.players[i];if(!p||li.querySelector('.tt30'))return;const tt=TT30[cosOf30(p.u).tt];if(tt)li.querySelector('b')?.insertAdjacentHTML('afterend',`<span class="tt30">${esc(tt.n)}</span>`)});
    if(r.casa)return out;/* a sala de espera da Casa (js/60zx) desenha o lance, o pote e o Pronto */
    (m.querySelector('.mg-rule')||m.querySelector('.mg-lbtn'))?.after(Object.assign(document.createElement('p'),{className:'sub x30-casual',textContent:'🎮 Área Casual: sem Óbolos em jogo. Para apostar contra outras pessoas, use as Mesas PvP da Casa de Apostas (Cassino do Véu).'}));
  }catch(e){console.warn('[T30] aposta',e)}
  return out;
}}
{const _sl30=mgStartLocal;mgStartLocal=function(room,seed,t0){
  const out=_sl30.apply(this,arguments);
  try{
    const bet=Number(room?.bet)||0,key=room.id+':'+seed;
    if(betOk30(room)&&bet>0&&room.players.some(p=>p.u===uid3())&&!PS30.betDone[key]){
      petLoad20();const x=x30(),ok=PET.coins>=bet;
      if(ok){PET.coins-=bet;x.bets[key]={bet,at:Date.now()};save30();toast(`🎰 Você apostou 🪙 ${bet}. Boa sorte!`)}else toast('🎰 Sem Óbolos para a aposta: você joga fora do pote.');
      PS30.betDone[key]={bet,ok,n:room.players.length};(PS30.paid[room.id]=PS30.paid[room.id]||{})[uid3()]=ok;PS30.cur=key;
      mgSend('bet30',{id:room.id,ok});
    }else PS30.cur=bet>0?key:null;
  }catch(e){console.warn('[T30] aposta início',e)}
  return out;
}}
{const _so30=mgShowOver;mgShowOver=function(res){
  const out=_so30.apply(this,arguments);
  try{
    const g=MG.room?.g||MG.C?.room?.g||'',mine=(res?.rows||[]).find(q=>q.u===uid3());
    if(mine){progress30('play',{g});progress30('score',{g,score:mine.s});if(mine.w)progress30('win',{g,win:true})}
    const key=PS30.cur,b=key&&PS30.betDone[key];
    if(b&&!b.settled){b.settled=true;const id=key.split(':')[0],paid=PS30.paid[id]||{},x=x30();
      const payers=Object.keys(paid).filter(u=>paid[u]),pot=b.bet*Math.max(payers.length,1);
      const wins=(res.rows||[]).filter(q=>q.w&&paid[q.u]);let line='',net=0,prize=0;
      if(b.ok){
        if(!wins.length){PET.coins+=b.bet;line=`🎰 Empate sem vencedor: seu lance de 🪙 ${b.bet} foi devolvido.`;prize=b.bet}
        else if(wins.some(q=>q.u===uid3())){
          /* pote dividido por igual; as sobras vão uma a uma aos vencedores em ordem de id (todos os aparelhos fazem a mesma conta) */
          const ws=wins.map(q=>q.u).sort(),base=Math.floor(pot/ws.length),extra=pot-base*ws.length;
          prize=base+(ws.indexOf(uid3())<extra?1:0);PET.coins+=prize;net=prize-b.bet;PET.st.earned=(PET.st.earned||0)+net;
          line=wins.length>1?`🤝 Empate entre vencedores: você recebeu 🪙 ${prize} do pote de 🪙 ${pot} (lucro líquido ${net>=0?'+':''}${net}).`:`🏆 Você levou o pote de 🪙 ${pot}! Lucro líquido +${net} Óbolos.`;fx5('coin20');
        }else{net=-b.bet;line=`🎰 Perdeu o lance (−🪙 ${b.bet}). Revanche com o mesmo lance?`}
        delete x.bets[key];save30();petHeader20?.();
      }else line=wins.length?`🎰 ${esc(wins.map(q=>q.n).join(', '))} levou o pote de 🪙 ${pot}.`:'';
      b.pot=pot;b.net=net;b.prize=prize;
      try{T3.casaPvp&&T3.casaPvp.settled({room:MG.room,g,res,pot,bet:b.bet,net,prize,ok:b.ok,wins:wins.map(q=>q.n),paidN:payers.length})}catch(e){console.warn('[casa] liquidação',e)}
      const card=$('mgOver')?.querySelector('.mg-ocard');if(card&&line)card.querySelector('.mg-rank')?.insertAdjacentHTML('afterend',`<p class="x30-betres">${line}</p>`);
    }
  }catch(e){console.warn('[T30] fim de jogo',e)}
  return out;
}}

/* ---------- ✨ cosméticos na mesa ---------- */
function cosApply30(force){
  const c=camp3();if(!c)return;
  $$('#tableCharacters .table-char').forEach(card=>{
    const ch=charById(card.dataset.cid);if(!ch||!ch.ownerId||gmChar6(ch))return;
    const eq=cosOf30(ch.ownerId),av=card.querySelector('.tc-head>:first-child'),sig=[eq.fr||'',eq.tt||''].join('|');
    if(!force&&card.dataset.c30===sig&&(!eq.fr||av?.classList.contains('fr30-'+eq.fr)))return;card.dataset.c30=sig;
    if(av){[...av.classList].filter(k=>k.startsWith('fr30-')).forEach(k=>av.classList.remove(k));av.classList.toggle('fr30',!!eq.fr);if(eq.fr)av.classList.add('fr30-'+eq.fr)}
    let t=card.querySelector('.tc-id .tt30');const tt=TT30[eq.tt];
    if(tt){if(!t){t=document.createElement('span');t.className='tt30';card.querySelector('.tc-id h3')?.after(t)}t.textContent=tt.n}else t?.remove();
  });
}
setInterval(()=>{try{cosApply30(false)}catch(e){}},1600);
/* efeito de dado: partículas na rolagem (pelo dono do personagem) */
{const _rf30=window.tulpaRollFx;window.tulpaRollFx=function(box,o={}){
  const out=_rf30?_rf30.apply(this,arguments):undefined;
  try{
    const who=(o.who||[])[0]||'',ch=(chars3()||[]).find(c=>nm(c)===who);const u=ch?.ownerId||(who?'':uid3());
    const dx=DX30[cosOf30(u||uid3()).dx];if(!dx||!box)return out;
    box.classList.add('dx30');box.style.setProperty('--dx1',dx.col[0]);box.style.setProperty('--dx2',dx.col[1]);
    if(reduce30())return out;
    const n=18;for(let i=0;i<n;i++){const s=document.createElement('i');s.className='dx30-p';const a=Math.random()*Math.PI*2,r=60+Math.random()*90;
      s.style.cssText=`--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r}px;background:${dx.col[i%dx.col.length]};animation-delay:${Math.random()*.15}s`;box.append(s);setTimeout(()=>s.remove(),1300)}
  }catch(e){}
  return out;
}}
console.info('[Tulpa] Etapa 30 carregada');
T3.mg30={lobby:()=>mgLobby(),start:(r,s,t)=>mgStartLocal(r,s,t),over:res=>mgShowOver(res)};

