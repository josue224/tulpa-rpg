/* ===================================================================
   TULPA · ARCADE · 📻 CÓDIGO DA FREQUÊNCIA (id: frequencia)
   Sob demanda (js/60d). IIFE, sem globais. Rádio da D.S.I.: descubra a
   sequência de selos elementais antes que a interferência derrube o
   sinal. LED quadrado verde: selo certo na casa certa. LED anel âmbar:
   selo certo na casa errada. Solo, com Desafio do Dia determinístico.
   Estado completo em getState/restoreState (Guarda-Memória).
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcFreq)return;window.__arcFreq=true;
  const W=480,H=640;
  const SIM=[{n:'Fé',g:'✶',c:'#ffe08a'},{n:'Natureza',g:'❦',c:'#7ee08a'},{n:'Inexistência',g:'◐',c:'#b79bff'},{n:'Ilusão',g:'≋',c:'#ff9bf0'},{n:'Verdade',g:'◉',c:'#8fd8ff'}];
  const NIVEL={1:{n:'Sinal Fraco',casas:4,rep:false,tent:10,seg:240,base:10},2:{n:'Interferência',casas:4,rep:true,tent:8,seg:200,base:18},3:{n:'Colapso',casas:5,rep:true,tent:8,seg:200,base:30}};

  const NEW=[['fq_primeiro','📻','Sinal Limpo','Decifre um Código da Frequência.'],
    ['fq_colapso','🌋','No Meio do Colapso','Decifre uma frequência no nível Colapso.'],
    ['fq_diario','🗓️','Boletim do Dia','Decifre o Desafio do Dia.'],
    ['fq_relampago','⚡','Sintonia Perfeita','Decifre uma frequência em até 3 transmissões.',1]];
  NEW.forEach(([id,ico,n,d,s])=>{ACH[id]={ico,n,d,...(s?{secret:true}:{})};REW20[id]=s?50:30});
  const pg=()=>prog38().fq||{};
  Object.assign(PROG20,{fq_primeiro:()=>[Math.min(1,pg().ok||0),1],fq_colapso:()=>[pg().col?1:0,1],fq_diario:()=>[pg().dia?1:0,1],fq_relampago:()=>[pg().rel?1:0,1]});
  const tally=f=>progPut38(q=>{q.fq=q.fq||{};f(q.fq)});

  S5.fqKey=t=>o5('square',520,t,.05,{gain:.035,wet:.1});
  S5.fqSend=t=>{n5(t,.18,{freq:3200,to:800,gain:.1,wet:.2});o5('sine',330,t+.05,.25,{to:660,gain:.06,wet:.3})};
  S5.fqOk=t=>{[523,659,784,1046].forEach((f,i)=>o5('triangle',f,t+i*.09,.28,{gain:.06,wet:.4}))};
  S5.fqNo=t=>{n5(t,.7,{freq:2800,to:200,gain:.2,wet:.4});o5('sawtooth',220,t,.6,{to:55,gain:.07,wet:.4})};

  const dia=()=>typeof day30==='function'?day30():new Date().toISOString().slice(0,10);
  /* gerador com semente (FNV-1a + xorshift): mesmo dia e nível = mesmo código */
  function rng(semente){
    let h=2166136261;for(const ch of semente){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}
    h=h>>>0||1;
    return()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h/4294967296};
  }
  function sorteia(nv,rand){
    const N=NIVEL[nv],bolsa=[0,1,2,3,4],out=[];
    for(let i=0;i<N.casas;i++){
      if(N.rep)out.push(Math.floor(rand()*5));
      else out.push(bolsa.splice(Math.floor(rand()*bolsa.length),1)[0]);
    }
    return out;
  }
  /* [verdes, âmbar] */
  function avalia(cod,palpite){
    let v=0,a=0;const r=[0,0,0,0,0],p=[0,0,0,0,0];
    cod.forEach((c,i)=>{if(palpite[i]===c)v++;else{r[c]++;p[palpite[i]]++}});
    for(let s=0;s<5;s++)a+=Math.min(r[s],p[s]);
    return[v,a];
  }

  function frequencia(C){
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#7fd6ff'});
    const opt=C.room.opt||{},nv=NIVEL[opt.n]?+opt.n:1,N=NIVEL[nv],diario=opt.m==='diario';
    const S={cod:sorteia(nv,diario?rng('frequencia:'+dia()+':'+nv):Math.random),rows:[],cur:[],rest:N.seg,over:false,rw:null,msg:'Monte a sequência e transmita.',msgT:8,day:diario?dia():''};
    const calm=()=>!!(GX&&GX.reduced&&GX.reduced());
    const say=(t,s=3)=>{S.msg=t;S.msgT=s};

    function end(won){
      if(S.over)return;S.over=true;
      const usadas=S.rows.length,seg=Math.max(0,Math.ceil(S.rest));
      const pontos=won?nv*500+(N.tent-usadas)*150+seg*2:0;
      const jaPago=diario&&pg().pago===S.day+':'+nv;
      let ob=won?N.base+(N.tent-usadas)*2:2;if(jaPago)ob=0;
      S.rw={ob,why:diario?'Desafio do Dia · '+N.n:N.n};
      if(won){
        fx5('fqOk');GX&&GX.celebrate&&GX.celebrate(W/2,200,{col:'#7fd6ff'});
        tally(q=>{q.ok=(q.ok||0)+1;if(nv===3)q.col=1;if(usadas<=3)q.rel=1;if(diario){q.dia=1;q.pago=S.day+':'+nv}});
        C.achieve?.('fq_primeiro');if(nv===3)C.achieve?.('fq_colapso');if(diario)C.achieve?.('fq_diario');if(usadas<=3)C.achieve?.('fq_relampago');
      }else fx5('fqNo');
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0};
      C.finish({title:won?'📻 Frequência decifrada':'📼 O sinal se perdeu',rows:[{u:C.me,n:me.n,c:me.c,s:pontos,w:won}],unit:'pts',
        html:'<p>A sequência era <b>'+S.cod.map(i=>SIM[i].g+' '+SIM[i].n).join(' · ')+'</b>.</p>'+(jaPago?'<p>O Desafio do Dia deste nível já tinha sido pago hoje.</p>':'')});
    }
    function poe(i){if(S.over||S.cur.length>=N.casas)return;S.cur.push(i);fx5('fqKey')}
    function apaga(i){if(S.over||!S.cur.length)return;if(i==null)S.cur.pop();else S.cur.splice(i,1);fx5('fqKey')}
    function envia(){
      if(S.over)return;
      if(S.cur.length<N.casas){say('Faltam '+(N.casas-S.cur.length)+' selo(s).',2);fx5('error');return}
      const p=S.cur.slice(),[v,a]=avalia(S.cod,p);S.rows.push({p,v,a});S.cur=[];fx5('fqSend');
      if(v===N.casas){end(true);return}
      if(S.rows.length>=N.tent){end(false);return}
      say(v+' no lugar · '+a+' fora do lugar',3.5);
    }

    const BTN=[];
    function btn(x,id,X,Y,w,h,label,{col='#7fd6ff',off=false,size=14,sub=''}={}){
      BTN.push({id,x:X,y:Y,w,h});
      x.fillStyle=off?'#151b22':GX.rgba(col,.18);rr21(x,X,Y,w,h,10);x.fill();x.strokeStyle=off?'#2b3440':col;x.lineWidth=1.8;x.stroke();
      GX.hud.text(x,label,X+w/2,Y+h/2-(sub?9:0),{size,al:'center',col:off?'#68788a':'#eef8ff',w:800,max:w-8});
      if(sub)GX.hud.text(x,sub,X+w/2,Y+h/2+14,{size:10,al:'center',col:'#cfe3f2',max:w-4});
    }
    const casaW=48,passo=56,x0=()=>30;
    function selo(x,i,cx,cy,r){
      const s=SIM[i];x.fillStyle=GX.rgba(s.c,.24);x.beginPath();x.arc(cx,cy,r,0,6.283);x.fill();x.strokeStyle=s.c;x.lineWidth=2;x.stroke();
      GX.hud.text(x,s.g,cx,cy+1,{size:Math.round(r*1.15),al:'center',col:'#fff',w:700});
    }
    function leds(x,v,a,Y){
      for(let i=0;i<N.casas;i++){
        const X=x0()+N.casas*passo+14+i*24;
        if(i<v){x.fillStyle='#4ee08a';x.fillRect(X,Y-8,16,16)}
        else if(i<v+a){x.strokeStyle='#ffc14d';x.lineWidth=4;x.beginPath();x.arc(X+8,Y,7,0,6.283);x.stroke()}
        else{x.fillStyle='#232d38';x.beginPath();x.arc(X+8,Y,3,0,6.283);x.fill()}
      }
    }
    function draw(x){
      BTN.length=0;
      x.fillStyle='#0a0f15';x.fillRect(0,0,W,H);
      GX.hud.text(x,(diario?'DESAFIO DO DIA · ':'')+N.n.toUpperCase(),14,18,{size:13,col:'#9fd0ee',w:800});
      const m=Math.floor(Math.max(0,S.rest)/60),s=Math.floor(Math.max(0,S.rest)%60);
      GX.hud.text(x,m+':'+('0'+s).slice(-2),W-14,18,{size:20,al:'right',col:S.rest<=20?'#ff7a6a':'#eef8ff',w:900});
      x.fillStyle='#16202b';x.fillRect(14,30,W-28,6);x.fillStyle=S.rest<=20?'#ff6a5a':'#7fd6ff';x.fillRect(14,30,(W-28)*Math.max(0,S.rest/N.seg),6);
      const alt=Math.min(42,420/N.tent);
      for(let r=0;r<N.tent;r++){
        const Y=46+r*alt+alt/2,row=S.rows[r];
        x.fillStyle=r===S.rows.length&&!S.over?'#17222e':'#101720';rr21(x,12,Y-alt/2+2,W-24,alt-4,8);x.fill();
        GX.hud.text(x,String(r+1),21,Y,{size:10,al:'center',col:'#6f859a'});
        for(let i=0;i<N.casas;i++){
          const cx=x0()+i*passo+casaW/2;
          if(row)selo(x,row.p[i],cx,Y,Math.min(16,alt/2-4));
          else{x.fillStyle='#223040';x.beginPath();x.arc(cx,Y,4,0,6.283);x.fill()}
        }
        if(row)leds(x,row.v,row.a,Y);
      }
      /* sequência sendo montada: toque numa casa para tirar */
      for(let i=0;i<N.casas;i++){
        const X=x0()+i*passo,Y=470;BTN.push({id:'c:'+i,x:X,y:Y,w:casaW,h:48});
        x.fillStyle='#121b25';rr21(x,X,Y,casaW,48,10);x.fill();x.strokeStyle=S.cur[i]!=null?SIM[S.cur[i]].c:'#41546a';x.lineWidth=2;x.stroke();
        if(S.cur[i]!=null)selo(x,S.cur[i],X+casaW/2,Y+24,17);else GX.hud.text(x,'?',X+casaW/2,Y+24,{size:18,al:'center',col:'#5d7590'});
      }
      SIM.forEach((sm,i)=>btn(x,'s:'+i,12+i*92,522,88,58,sm.g,{col:sm.c,size:24,sub:(i+1)+' '+sm.n}));
      btn(x,'del',12,586,150,48,'⌫ Apagar',{off:!S.cur.length});
      btn(x,'go',170,586,298,48,'📡 Transmitir',{off:S.cur.length<N.casas,col:'#4ee08a',size:16});
      if(S.msgT>0)GX.hud.text(x,S.msg,W-14,494,{size:12,al:'right',col:'#ffe08a',max:W-x0()-N.casas*passo-24});
      /* chiado da interferência cresce com o tempo curto */
      if(!calm()&&!S.over){const n=Math.round((1-S.rest/N.seg)*(nv*24));for(let i=0;i<n;i++){x.fillStyle='rgba(180,220,255,'+Math.random()*.22+')';x.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*18,1)}}
      GX.vignette&&GX.vignette(x,W,H,{a:.3});
    }
    function press(id){
      if(id.startsWith('s:'))poe(+id.slice(2));else if(id.startsWith('c:'))apaga(+id.slice(2));else if(id==='del')apaga();else if(id==='go')envia();
    }
    return{
      g60intro:{title:'Código da Frequência',sub:'Decifre a sequência antes que o sinal caia',acc:'#7fd6ff'},
      state:()=>S,reward:()=>S.rw,
      next(){return{opt:{...C.room.opt},label:'Nova frequência'}},
      key(code,down){if(!down||S.over)return;
        const n=/^(?:Digit|Numpad)([1-5])$/.exec(code);
        if(n)poe(+n[1]-1);else if(code==='Backspace'||code==='Delete')apaga();else if(code==='Enter'||code==='Space')envia()},
      ptr(t,x,y){if(t!=='down'||S.over)return;const b=BTN.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);if(b)press(b.id)},
      step(dt){
        if(!S.over&&Date.now()>=C.t0){
          S.rest-=dt;if(S.msgT>0)S.msgT-=dt;
          if(S.rest<=0){S.rest=0;end(false)}
        }
        C.hud(GX.chips([{icon:'olho',label:'Transmissões',value:S.rows.length+'/'+N.tent},{icon:'espiral',label:'Nível',value:N.n}]));
      },
      msg(){},left(){},draw,
      getState(){return S.over?null:JSON.parse(JSON.stringify({nv,diario,day:S.day,cod:S.cod,rows:S.rows,cur:S.cur,rest:S.rest}))},
      restoreState(o){
        const bom=v=>Number.isInteger(v)&&v>=0&&v<5;
        if(!o||o.nv!==nv||!!o.diario!==diario||!Array.isArray(o.cod)||o.cod.length!==N.casas||!o.cod.every(bom)||(diario&&o.day!==S.day))return false;
        S.cod=o.cod.slice();S.cur=(o.cur||[]).filter(bom).slice(0,N.casas);S.rest=Math.max(1,Math.min(N.seg,Number(o.rest)||N.seg));
        S.rows=(o.rows||[]).filter(r=>r&&Array.isArray(r.p)&&r.p.length===N.casas&&r.p.every(bom)).slice(0,N.tent-1).map(r=>{const[v,a]=avalia(S.cod,r.p);return{p:r.p.slice(),v,a}});
        say('Memória recuperada: '+S.rows.length+' transmissão(ões).',3);return true;
      },
      end(){S.over=true}
    };
  }
  T3.frequencia={avalia,codigoDoDia:(nv,d)=>sorteia(nv,rng('frequencia:'+(d||dia())+':'+nv))};
  defineArcadeGame('frequencia',{name:'Código da Frequência',short:'Frequência',ico:'📻',status:'ready',make:frequencia,modes:['solo'],max:1,rec:true,unit:'pts',W,H,pad:'',
    solo:'📡 Sintonizar',
    desc:'Rádio da D.S.I.: descubra a sequência de selos elementais antes que a interferência derrube o sinal. Com Desafio do Dia.',
    rule:'Monte a sequência e transmita. Quadrado verde: selo certo na casa certa. Anel âmbar: selo certo na casa errada. Sinal Fraco não repete selo; Interferência e Colapso podem repetir. Acaba quando as transmissões ou o tempo terminam.',
    keys:'1–5 selos · Backspace apaga · Enter transmite',touch:'Toque nos selos e em Transmitir',
    setup:{def:()=>({n:1,m:'livre'}),intro:()=>'Escolha o nível e a frequência.',
      fields:()=>[{k:'n',l:'Nível',opts:Object.keys(NIVEL).map(k=>({v:+k,n:NIVEL[k].n,ico:['📶','📻','🌋'][k-1],d:NIVEL[k].casas+' selos · '+NIVEL[k].tent+' tentativas'}))},
        {k:'m',l:'Frequência',opts:[{v:'livre',n:'Livre',ico:'🎲',d:'Código novo a cada partida'},{v:'diario',n:'Desafio do Dia',ico:'🗓️',d:'O mesmo código para todos hoje'}]}],
      fix:o=>{o.n=NIVEL[o.n]?+o.n:1;if(o.m!=='diario')o.m='livre'},sum:o=>NIVEL[o.n]?NIVEL[o.n].casas+' selos, '+NIVEL[o.n].tent+' transmissões.':''}});
  console.info('[Tulpa] Código da Frequência carregado');
})();
