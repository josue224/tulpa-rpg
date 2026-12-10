/* ===================================================================
   TULPA · MEDALHAS, DESAFIO DO DIA E PELES ELEMENTAIS (sob demanda)
   - Medalha por jogo (Bronze, Prata, Ouro, Platina) pelo recorde numa
     partida ou, nos jogos sem pontuação comparável, pelas vitórias.
   - Desafio do Dia: três metas sorteadas pela data local (iguais em todo
     aparelho), com barra de progresso e Óbolos por meta e pelo trio.
   - Peles elementais da Serpente Astral e da Essência.io: compradas com
     Óbolos ou liberadas pelo total de medalhas. Só aparência.
   Guarda em localStorage tulpa_med_<uid> (vai para a nuvem pessoal).
   Só observa o fim das partidas: não muda regra, pontuação nem rede.
   IIFE, sem globais além de T3.medalhas.
   =================================================================== */
(function(){
  'use strict';
  if(window.__medalhas)return;window.__medalhas=true;

  const TIERS=[{id:'bronze',n:'Bronze',g:'🥉'},{id:'prata',n:'Prata',g:'🥈'},{id:'ouro',n:'Ouro',g:'🥇'},{id:'platina',n:'Platina',g:'💠'}];
  /* jogos medidos pela pontuação de uma partida: [bronze, prata, ouro, platina] */
  const SCORE={
    slither:{t:[80,150,280,400],u:'de massa'},agar:{t:[80,180,350,600],u:'de massa'},tank_boom:{t:[3,5,7,9],u:'abates'},
    pacman:{t:[2000,5000,10000,20000],u:'pontos'},
    sinal:{t:[800,2000,4000,6500],u:'pontos'},arena:{t:[400,1200,2500,5000],u:'pontos'},ritmo:{t:[3000,8000,14000,22000],u:'pontos'},frequencia:{t:[800,1500,2200,3000],u:'pontos'}
  };
  const WINS=[1,5,15,30];
  /* metas possíveis do Desafio do Dia: kind win = vencer n vezes · play = jogar n partidas · score = n numa partida */
  const POOL=[
    {id:'sl80',g:'slither',kind:'score',n:80,t:'Chegue a 80 de massa na Serpente Astral'},
    {id:'ag80',g:'agar',kind:'score',n:80,t:'Chegue a 80 de massa na Essência.io'},
    {id:'tk3',g:'tank_boom',kind:'score',n:3,t:'Faça 3 abates no Tank! Boom!'},
    {id:'bk1',g:'buckshot',kind:'win',n:1,t:'Vença 1 partida na Roleta do Cartucho'},
    {id:'dm1',g:'dama',kind:'win',n:1,t:'Vença 1 partida na Dama do Véu'},
    {id:'bt1',g:'battletabs',kind:'win',n:1,t:'Vença 1 batalha na Frota Tática'},
    {id:'cj1',g:'card_jitsu',kind:'win',n:1,t:'Vença 1 duelo no Card-Jitsu'},
    {id:'tm1',g:'termo',kind:'win',n:1,t:'Descubra 1 palavra no Termo'},
    {id:'vl1',g:'velha',kind:'play',n:2,t:'Jogue 2 partidas de Jogo da Velha'},
    {id:'sd1',g:'sudoku',kind:'play',n:1,t:'Termine 1 Sudoku Teosófico'},
    {id:'bj1',g:'blackjack',kind:'play',n:1,t:'Jogue 1 mesa de Blackjack Ritual'},
    {id:'pm1',g:'pacman',kind:'score',n:2000,t:'Faça 2.000 pontos no Labirinto do Véu'},
    {id:'sn1',g:'sinal',kind:'score',n:800,t:'Faça 800 pontos no Sinal de Interferência'},
    {id:'ar1',g:'arena',kind:'score',n:600,t:'Faça 600 pontos na Arena Elemental'},
    {id:'rt1',g:'ritmo',kind:'play',n:1,t:'Toque 1 música no Ritmo da Ressonância'},
    {id:'fq1',g:'frequencia',kind:'win',n:1,t:'Decifre 1 Código da Frequência'},
    {id:'to1',g:'torneio',kind:'play',n:1,t:'Dispute 1 Torneio Relâmpago'},
    {id:'vt1',g:'vinteum',kind:'win',n:1,t:'Vença 1 duelo no 21 da Interferência'}
  ];
  const GOAL_PAY=15,BONUS=30;
  const SKINS=[
    {id:'nat',n:'Seiva Primordial',g:'🌿',a:'#7ee08a',b:'#1f7a3a',glow:'#9dffb0',price:150,medals:3},
    {id:'ine',n:'Fenda do Nada',g:'◐',a:'#b79bff',b:'#2a1456',glow:'#c9a8ff',price:150,medals:6},
    {id:'ilu',n:'Miragem',g:'🌀',a:'#ff9bf0',b:'#7a1f8f',glow:'#ffb8f5',price:200,medals:9},
    {id:'ver',n:'Olho Dourado',g:'👁',a:'#ffe08a',b:'#8a6210',glow:'#ffe9a8',price:200,medals:12},
    {id:'fe',n:'Aurora da Fé',g:'✶',a:'#bfe6ff',b:'#1d5f9e',glow:'#d8f1ff',price:250,medals:15}
  ];

  const uid=()=>(typeof uid3==='function'&&uid3())||(window.__tulpaUid&&window.__tulpaUid())||'anon';
  const key=()=>'tulpa_med_'+uid();
  const num=v=>Number(v)||0;
  const today=()=>typeof day30==='function'?day30():new Date().toISOString().slice(0,10);
  function load(){let o=null;try{o=JSON.parse(localStorage.getItem(key())||'null')}catch(e){}o=o&&typeof o==='object'?o:{};
    o.best=o.best||{};o.wins=o.wins||{};o.days=o.days||{};o.sk=o.sk||{};o.eq=typeof o.eq==='string'?o.eq:'';return o}
  function save(o){const ds=Object.keys(o.days).sort();while(ds.length>4)delete o.days[ds.shift()];try{localStorage.setItem(key(),JSON.stringify(o))}catch(e){}}
  const dayOf=o=>{const d=today();const q=o.days[d]||(o.days[d]={p:{},c:{},b:0});return q};

  /* três metas de jogos diferentes, sempre as mesmas para a mesma data */
  function goals(date){
    const d=date||today(),h=s=>typeof hash30==='function'?hash30(s):[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
    return POOL.slice().sort((a,b)=>h(d+a.id)-h(d+b.id)).filter((q,i,l)=>l.findIndex(x=>x.g===q.g)===i).slice(0,3);
  }
  const tierOf=(g,o=load())=>{const s=SCORE[g],v=s?num(o.best[g]):num(o.wins[g]),t=s?s.t:WINS;let i=-1;t.forEach((n,k)=>{if(v>=n)i=k});return i};
  const medals=(o=load())=>Object.keys({...o.best,...o.wins}).reduce((n,g)=>n+tierOf(g,o)+1,0);

  /* fim de uma partida deste aparelho */
  function record(g,mine){
    if(!g||!mine)return null;
    const o=load(),was=tierOf(g,o),d=dayOf(o),score=num(mine.s),win=!!mine.w;
    if(score>num(o.best[g]))o.best[g]=score;
    if(win)o.wins[g]=num(o.wins[g])+1;
    const done=[];
    goals().forEach(q=>{
      if(q.g!==g)return;
      const before=num(d.p[q.id]);
      d.p[q.id]=Math.min(q.n,q.kind==='score'?Math.max(before,score):q.kind==='win'?before+(win?1:0):before+1);
      if(before<q.n&&d.p[q.id]>=q.n)done.push(q);
    });
    save(o);
    const now=tierOf(g,o);
    return{medal:now>was?TIERS[now]:null,done,goals:goals().filter(q=>num(d.p[q.id])>=q.n).length};
  }
  async function pay(n){
    if(typeof petTx20!=='function')return false;
    let ok=false;
    await petTx20(()=>{PET.coins=num(PET.coins)+n;if(PET.st)PET.st.earned=num(PET.st.earned)+n;ok=true});
    if(ok)typeof petHeader20==='function'&&petHeader20();
    return ok;
  }
  async function claim(id){
    const o=load(),d=dayOf(o);
    if(id==='bonus'){
      if(d.b||!goals().every(q=>d.c[q.id]))return false;
      d.b=1;save(o);if(!await pay(BONUS)){const z=load();dayOf(z).b=0;save(z);return false}
      return true;
    }
    const q=goals().find(x=>x.id===id);if(!q||d.c[id]||num(d.p[id])<q.n)return false;
    d.c[id]=1;save(o);if(!await pay(GOAL_PAY)){const z=load();delete dayOf(z).c[id];save(z);return false}
    return true;
  }

  /* ---------- peles ---------- */
  const skinOwned=(s,o=load())=>!!o.sk[s.id]||medals(o)>=s.medals;
  const skins={
    list:()=>SKINS.map(s=>({...s})),
    owned:id=>{const s=SKINS.find(x=>x.id===id);return!!s&&skinOwned(s)},
    equipped:()=>{const o=load(),s=SKINS.find(x=>x.id===o.eq);return s&&skinOwned(s,o)?{...s}:null},
    byId:id=>{const s=SKINS.find(x=>x.id===id);return s?{...s}:null},
    equip:id=>{const o=load();if(id&&!skins.owned(id))return false;o.eq=id||'';save(o);return true},
    async buy(id){
      const s=SKINS.find(x=>x.id===id);if(!s||skins.owned(id)||typeof petTx20!=='function')return false;
      let ok=false;
      await petTx20(()=>{if(num(PET.coins)<s.price)return false;PET.coins-=s.price;ok=true});
      if(ok){const o=load();o.sk[id]=1;o.eq=id;save(o);typeof petHeader20==='function'&&petHeader20()}
      return ok;
    }
  };

  /* ---------- janela ---------- */
  const h=t=>typeof esc==='function'?esc(t):String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  let box=null,back=null,tab='hoje';
  const games=()=>typeof GAMES12==='object'?Object.keys(GAMES12).filter(g=>GAMES12[g].status!=='soon'):[];
  const gname=g=>GAMES12?.[g]?.name||g;
  function bar(v,n,label){const p=n?Math.round(Math.min(1,v/n)*100):0;
    return'<div class="med-bar" role="progressbar" aria-label="'+h(label)+'" aria-valuemin="0" aria-valuemax="'+n+'" aria-valuenow="'+Math.min(v,n)+'"><i style="width:'+p+'%"></i></div>'}
  function tabHoje(){
    const o=load(),d=dayOf(o),l=goals();
    const rows=l.map(q=>{const v=num(d.p[q.id]),ok=v>=q.n,got=!!d.c[q.id];
      return'<li><div class="med-grow"><b>'+h(q.t)+'</b><small>'+Math.min(v,q.n)+' de '+q.n+' · '+h(gname(q.g))+'</small>'+bar(v,q.n,q.t)+'</div>'+
        (got?'<span class="med-ok">✔ Recebido</span>':'<button type="button" class="btn small'+(ok?' primary':'')+'" data-claim="'+q.id+'"'+(ok?'':' disabled')+'>🪙 '+GOAL_PAY+'</button>')+'</li>'}).join('');
    const all=l.every(q=>d.c[q.id]);
    return'<p class="med-note">As metas mudam a cada dia. Vale o que você jogar no Salão, no Cassino ou no Dojo.</p><ul class="med-list">'+rows+'</ul>'+
      '<p class="med-foot">Bônus das três metas: '+(d.b?'<b>✔ Recebido</b>':'<button type="button" class="btn small primary" data-claim="bonus"'+(all?'':' disabled')+'>Receber 🪙 '+BONUS+'</button>')+'</p>';
  }
  function tabMedalhas(){
    const o=load(),total=medals(o);
    const rows=games().map(g=>{const s=SCORE[g],t=s?s.t:WINS,i=tierOf(g,o),v=s?num(o.best[g]):num(o.wins[g]),next=t[Math.min(3,i+1)];
      return'<li data-g="'+g+'"><span class="med-ico" aria-hidden="true">'+(i<0?'▫️':TIERS[i].g)+'</span><div class="med-grow"><b>'+h(gname(g))+'</b><small>'+(i<0?'Sem medalha':TIERS[i].n)+' · '+
        (i>=3?'tudo conquistado':v+' de '+next+' '+(s?s.u+' numa partida':next===1?'vitória':'vitórias'))+'</small>'+bar(v,next,gname(g))+'</div></li>'}).join('');
    return'<p class="med-note">Você tem <b>'+total+'</b> '+(total===1?'medalha':'medalhas')+'. Elas também liberam peles na Serpente Astral e na Essência.io.</p><ul class="med-list">'+rows+'</ul>';
  }
  function tabPeles(){
    const o=load(),total=medals(o),coins=typeof PET==='object'?num(PET.coins):0;
    const rows=SKINS.map(s=>{const own=skinOwned(s,o),on=o.eq===s.id&&own;
      return'<li><span class="med-skin" style="--a:'+s.a+';--b:'+s.b+';--g:'+s.glow+'" aria-hidden="true">'+s.g+'</span><div class="med-grow"><b>'+h(s.n)+'</b><small>'+
        (own?(on?'Em uso':'É sua'):'🪙 '+s.price+' ou '+s.medals+' medalhas (você tem '+total+')')+'</small></div>'+
        (own?'<button type="button" class="btn small" data-wear="'+(on?'':s.id)+'" aria-pressed="'+on+'">'+(on?'Tirar':'Usar')+'</button>'
          :'<button type="button" class="btn small" data-buy="'+s.id+'"'+(coins<s.price?' disabled':'')+'>Comprar</button>')+'</li>'}).join('');
    return'<p class="med-note">Peles da Serpente Astral e da Essência.io. Só mudam a aparência. Saldo: <b>🪙 '+coins+'</b></p><ul class="med-list">'+rows+'</ul>';
  }
  function paint(focus){
    if(!box)return;
    const views={hoje:tabHoje,medalhas:tabMedalhas,peles:tabPeles};
    box.querySelector('.med-body').innerHTML=views[tab]();
    box.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
    if(focus){const el=box.querySelector(focus);(el&&!el.disabled?el:box.querySelector('[data-tab="'+tab+'"]'))?.focus({preventScroll:true})}
  }
  function close(){if(!box)return;box.remove();box=null;document.removeEventListener('keydown',onKey,true);try{back?.focus({preventScroll:true})}catch(e){}}
  function onKey(e){
    if(!box)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
    if(e.key==='Tab'){const f=[...box.querySelectorAll('button:not([disabled])')];if(!f.length)return;
      const i=f.indexOf(document.activeElement),n=e.shiftKey?(i<=0?f.length-1:i-1):(i===f.length-1?0:i+1);e.preventDefault();f[n].focus()}
    e.stopPropagation();
  }
  async function open(which){
    tab=which||'hoje';
    if(typeof petLoad20==='function')try{petLoad20()}catch(e){}
    if(!box){
      back=document.activeElement;
      box=document.createElement('div');box.className='med-bg';
      box.innerHTML='<div class="med-card" role="dialog" aria-modal="true" aria-labelledby="medT"><header><h2 id="medT">🏅 Medalhas e Desafio do Dia</h2><button type="button" class="btn small" data-close aria-label="Fechar">✕</button></header>'+
        '<div class="med-tabs" role="tablist">'+[['hoje','Hoje'],['medalhas','Medalhas'],['peles','Peles']].map(([k,n])=>'<button type="button" role="tab" data-tab="'+k+'">'+n+'</button>').join('')+'</div><div class="med-body"></div></div>';
      box.addEventListener('click',async e=>{
        if(e.target===box||e.target.closest('[data-close]'))return close();
        const t=e.target.closest('button');if(!t)return;
        if(t.dataset.tab){tab=t.dataset.tab;paint('[data-tab="'+tab+'"]')}
        else if(t.dataset.claim){t.disabled=true;if(await claim(t.dataset.claim)){typeof fx5==='function'&&fx5('coin20')}paint('[data-claim]')}
        else if(t.dataset.wear!=null){skins.equip(t.dataset.wear);paint('[data-wear="'+t.dataset.wear+'"]')}
        else if(t.dataset.buy){t.disabled=true;const ok=await skins.buy(t.dataset.buy);typeof fx5==='function'&&fx5(ok?'buy20':'error');paint('[data-wear]')}
      });
      document.body.append(box);
      document.addEventListener('keydown',onKey,true);
    }
    paint('[data-tab="'+tab+'"]');
  }

  /* fim de partida: registra e mostra no cartão de resultado */
  if(typeof mgShowOver==='function'){const _so=mgShowOver;mgShowOver=function(res){
    const out=_so.apply(this,arguments);
    try{
      const C=MG.C;if(C&&C._med)return out;if(C)C._med=1;
      const g=MG.room?.g||C?.room?.g,mine=(res?.rows||[]).find(r=>r.u===uid3());
      const r=record(g,mine);
      if(r){
        const card=document.getElementById('mgOver')?.querySelector('.mg-ocard');
        if(card){
          const p=document.createElement('p');p.className='med-over';
          p.innerHTML=(r.medal?'<span class="med-new">'+r.medal.g+' Medalha de '+r.medal.n+'!</span> ':'')+
            '<button type="button" class="btn small">🏅 Desafio do dia: '+r.goals+'/3</button>';
          p.querySelector('button').onclick=()=>open('hoje');
          (card.querySelector('.mg-rank')||card.lastElementChild)?.insertAdjacentElement('afterend',p);
          if(r.medal&&window.GFX60)window.GFX60.celebrate?.(MG.W/2,MG.H*.3);
        }
      }
    }catch(e){console.warn('[medalhas]',e)}
    return out;
  }}

  T3.medalhas={open,close,record,claim,goals,tierOf,medals,skins};
})();
