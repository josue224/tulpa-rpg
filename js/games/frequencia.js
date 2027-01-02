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
  /* a tabela comum já está na ordem dos códigos salvos: Fé, Natureza, Inexistência, Ilusão, Verdade */
  const SIM=window.GFX60.el.map(e=>({n:e.n,c:e.col,ico:e.ico})),NOTA=[523,392,294,440,659];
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
  NOTA.forEach((f,i)=>{S5['fqS'+i]=t=>o5('triangle',f,t,.2,{gain:.06,wet:.3})});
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
    const MS=window.T3?.mesasArte?.cria('frequencia')||null,som=(a,b)=>{if(!MS?.evento(a))window.GFX60.som(a,b)};
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#7fd6ff'});
    const opt=C.room.opt||{},nv=NIVEL[opt.n]?+opt.n:1,N=NIVEL[nv],diario=opt.m==='diario';
    const S={cod:sorteia(nv,diario?rng('frequencia:'+dia()+':'+nv):Math.random),rows:[],cur:Array(N.casas).fill(null),pos:0,troca:false,fora:{},rev:null,ganhou:false,treino:false,rest:N.seg,over:false,rw:null,msg:'Monte a sequência e transmita.',msgT:6,day:diario?dia():''};
    /* o Dia de cada nível conta uma vez; depois é treino (o campo antigo "pago" guardava só o último) */
    const jaFoi=()=>diario&&((pg().pagos||{})[nv]===S.day||pg().pago===S.day+':'+nv);S.treino=jaFoi();
    const calm=()=>!!(GX&&GX.reduced&&GX.reduced());
    const say=(t,s=3)=>{S.msg=t;S.msgT=s};

    function end(won){
      if(S.over)return;S.over=true;
      const usadas=S.rows.length,seg=Math.max(0,Math.ceil(S.rest)),treino=S.treino;S.ganhou=won;
      const pontos=won&&!treino?nv*500+(N.tent-usadas)*150+seg*2:0;
      S.rw={ob:treino?0:won?N.base+(N.tent-usadas)*2:2,why:diario?'Desafio do Dia, '+N.n:N.n};let seq=0;
      if(won){
        som('jg_vitoria','fqOk');GX.celebrate(L.W/2,200,{col:'#7fd6ff'});
        if(!treino){tally(q=>{q.ok=(q.ok||0)+1;if(nv===3)q.col=1;if(usadas<=3)q.rel=1;
            if(diario){q.dia=1;q.pago=S.day+':'+nv;q.pagos={...(q.pagos||{}),[nv]:S.day};if(q.ult!==S.day){const d=new Date(S.day+'T12:00:00');d.setDate(d.getDate()-1);const o=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);q.seq=q.ult===o?(q.seq||0)+1:1;q.ult=S.day}seq=q.seq||1}});
          C.achieve?.('fq_primeiro');if(nv===3)C.achieve?.('fq_colapso');if(diario)C.achieve?.('fq_diario');if(usadas<=3)C.achieve?.('fq_relampago')}
      }else som('estatica','fqNo');
      const me=C.players.find(p=>p.u===C.me)||{n:'Você',c:0},rc=won&&!diario?GX.recorde('frequencia','n'+nv,usadas,{menor:true}):null;
      C.finish({title:treino&&won?'Treino concluído':won?'Frequência decifrada':'O sinal se perdeu',rows:[{u:C.me,n:me.n,c:me.c,s:pontos,w:won&&!treino}],unit:'pts',
        html:`<p>${won?`${usadas} ${usadas===1?'transmissão':'transmissões'} de ${N.tent}.`:''} A sequência era <b>${S.cod.map(i=>SIM[i].n).join(', ')}</b>.</p>`+(treino?'<p>O Desafio do Dia deste nível você já decifrou hoje. Repetir é treino e não vale pontos.</p>':'')+(seq>1?`<p>${seq} dias seguidos no Desafio do Dia.</p>`:'')+(rc?`<p>${rc.novo&&rc.antes!=null?'Novo recorde neste nível.':rc.novo?'Primeira marca neste nível.':`O seu melhor neste nível são ${rc.melhor}.`}</p>`:'')});
    }
    /* mexer na sequência: há uma casa escolhida; pôr um selo avança para a próxima vazia */
    const vazias=()=>S.cur.filter(v=>v==null).length;
    function poe(i){if(S.over)return;let p=S.pos;if(S.cur[p]!=null&&!S.troca){p=S.cur.indexOf(null);if(p<0)return}S.cur[p]=i;S.troca=false;const nx=S.cur.findIndex((v,k)=>v==null&&k>p);S.pos=nx>=0?nx:S.cur.indexOf(null)>=0?S.cur.indexOf(null):p;fx5('fqS'+i)}
    function casa(i){if(S.over)return;S.pos=i;S.troca=S.cur[i]!=null;som('jg_tecla','fqKey')}
    function apaga(){if(S.over)return;let p=S.cur[S.pos]!=null&&S.troca?S.pos:-1;if(p<0)for(let i=N.casas-1;i>=0;i--)if(S.cur[i]!=null){p=i;break}if(p<0)return;S.cur[p]=null;S.pos=p;S.troca=false;som('jg_tecla','fqKey')}
    function copia(r){if(S.over||!S.rows[r])return;S.cur=S.rows[r].p.slice();S.pos=0;S.troca=true;som('papel_folha','fqKey');say('Linha copiada. Escolha a casa que quer trocar.',3)}
    function envia(){
      if(S.over)return;const falta=vazias();
      if(falta){say(`${falta===1?'Falta 1 selo':'Faltam '+falta+' selos'}.`,2);som('ui_erro','error');return}
      const p=S.cur.slice(),[v,a]=avalia(S.cod,p);S.rows.push({p,v,a});S.cur=Array(N.casas).fill(null);S.pos=0;S.troca=false;S.rev={r:S.rows.length-1,t:performance.now()};canta(p,v,a);
      if(v===N.casas){end(true);return}
      if(S.rows.length>=N.tent){end(false);return}
      say(v||a?`${v} no lugar, ${a} fora do lugar.`:'Nenhum desses selos está na frequência.',4);
    }
    /* transmitir é uma melodia: os selos cantam em ordem e a resposta vem depois, na ordem dos LEDs
       (certos afinados, fora do lugar abafados, ausentes em chiado). O som diz o mesmo que os LEDs, nada além. */
    function canta(p,v,a){try{if(!vol5())return;const c=actx();if(!c)return;const t=c.currentTime+.02,g=.13;
      p.forEach((i,k)=>o5('triangle',NOTA[i],t+k*g,.2,{gain:.055,wet:.3}));const t2=t+N.casas*g+.12;
      for(let k=0;k<N.casas;k++){if(k<v)o5('sine',NOTA[4]*2,t2+k*.11,.16,{gain:.05,wet:.4});else if(k<v+a)o5('sine',NOTA[1],t2+k*.11,.12,{gain:.05,wet:.1});else n5(t2+k*.11,.08,{freq:2600,gain:.05,wet:.1})}}catch(e){}}

    /* ---------- desenho: um rádio de mesa ---------- */
    const L=GX.palco({retrato:[480,764],paisagem:[880,560]}),lay=()=>L.id==='retrato'?{osc:[12,40,456,96],tab:[12,146,456,346],cas:[24,506,62,58],sel:[12,578,88,66,4],del:[12,656,130,56],go:[150,656,318,56],msg:[16,722,448]}
      :{osc:[16,44,420,130],tab:[456,16,408,528],cas:[28,196,70,66],sel:[16,294,80,72,5],del:[16,388,130,62],go:[156,388,280,62],msg:[18,466,416]};
    const BTN=[];
    const seloImg=(i,r)=>GX.bake('fq:s'+i+':'+r,r*2+4,r*2+4,g=>{const s=SIM[i],m=r+2;g.fillStyle=GX.shade(s.c,-.5);g.beginPath();g.arc(m,m+1.5,r,0,6.3);g.fill();g.fillStyle=s.c;g.beginPath();g.arc(m,m,r-1,0,6.3);g.fill();GX.icon(g,s.ico,m,m,r*1.25,GX.shade(s.c,-.78))},{s:2});
    function leds(x,v,a,X,Y,ate){for(let i=0;i<N.casas;i++){const cx=X+i*23;if(i>=ate){x.fillStyle='#4a5a66';x.beginPath();x.arc(cx,Y,3,0,6.3);x.fill();continue}
        if(i<v){x.fillStyle='#6cf0a0';x.fillRect(cx-8,Y-8,16,16)}else if(i<v+a){x.strokeStyle='#ffc14d';x.lineWidth=4;x.beginPath();x.arc(cx,Y,7,0,6.3);x.stroke()}else{x.fillStyle='#7f93a3';x.fillRect(cx-5,Y-1.5,10,3)}}}
    function draw(x){
      BTN.length=0;const W=L.W,H=L.H,l=lay(),ret=L.id==='retrato',now=performance.now(),ult=S.rows[S.rows.length-1];
      x.drawImage(GX.bake(`fq:bg:${W}x${H}:${MS?MS.chave():0}`,W,H,(g,w,h,r)=>{g.fillStyle='#4a3020';g.fillRect(0,0,w,h);g.strokeStyle='rgba(20,10,5,.3)';for(let i=0;i<60;i++){const y=r()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+6,w*.7,y-6,w,y+3);g.stroke()}
        MS?.cobre(g,'oficina',0,0,w,h);const[a,b,c2,d]=l.osc;g.fillStyle='#1a120c';rr21(g,a-4,b-4,c2+8,d+8,12);g.fill();g.fillStyle='#0c1f22';rr21(g,a,b,c2,d,9);g.fill();const[e,f,k,q]=l.tab;g.fillStyle='#e6d8b8';rr21(g,e,f,k,q,6);g.fill();g.strokeStyle='#8a6a44';g.lineWidth=2;g.stroke()},{s:1.5}),0,0,W,H);
      const m=Math.floor(Math.max(0,S.rest)/60),s=Math.floor(Math.max(0,S.rest)%60);
      GX.hud.text(x,(diario?'Desafio do Dia, ':'')+N.n+(S.treino?' (treino)':''),16,20,{size:17,stroke:0,max:ret?340:330});GX.hud.text(x,m+':'+('0'+s).slice(-2),l.osc[0]+l.osc[2],20,{size:22,al:'right',col:S.rest<=20?'#ffb0a0':'#f4ead6',stroke:0});
      /* osciloscópio: de ruído a onda limpa conforme a última resposta, com o Perseus na escuta */
      const[ox,oy,ow,oh]=l.osc,lim=S.over&&S.ganhou?1:ult?(ult.v+ult.a*.45)/N.casas:0;S.lim=(S.lim??0)+(lim-(S.lim??0))*.06;const q=S.lim,gx=ox+96,gw=ow-108;
      x.save();rr21(x,ox,oy,ow,oh,9);x.clip();x.strokeStyle='rgba(120,220,220,.16)';x.lineWidth=1;for(let i=1;i<8;i++){x.beginPath();x.moveTo(gx+i*gw/8,oy);x.lineTo(gx+i*gw/8,oy+oh);x.stroke()}x.beginPath();x.moveTo(gx,oy+oh/2);x.lineTo(ox+ow,oy+oh/2);x.stroke();
      x.strokeStyle=q>.98?'#8dffc0':'#9fe6e0';x.lineWidth=2.6;x.beginPath();const ph=calm()?0:now/170;for(let i=0;i<=gw;i+=4){const lp=Math.sin(i/19+ph)*oh*.3,ru=(Math.random()-.5)*oh*.7*(calm()?.4:1),y=oy+oh/2+lp*q+ru*(1-q)*(.35+.65*(1-S.rest/N.seg));i?x.lineTo(gx+i,y):x.moveTo(gx+i,y)}x.stroke();
      const hum=S.over?(S.ganhou?'party':'sad'):S.rev&&now-S.rev.t<2400?(ult&&ult.v+ult.a>=N.casas-1?'happy':ult&&!ult.v&&!ult.a?'sad':'surprise'):S.rest<20?'scared':'normal',ph2=oy+oh+8;GX.perseus(x,-1,ox+48,ph2,ret?84:100,hum,{cauda:false});
      /* fone */
      const fy=ph2-(ret?84:100)*.62;x.strokeStyle='#e05a4a';x.lineWidth=5;x.beginPath();x.arc(ox+44,fy,ret?27:32,Math.PI*1.08,Math.PI*1.92);x.stroke();x.fillStyle='#e05a4a';[-1,1].forEach(d=>{rr21(x,ox+44+d*(ret?27:32)-5,fy-6,10,18,4);x.fill()});x.restore();
      /* transmissões: tocar numa linha a copia */
      const[tx,ty,tw,th]=l.tab,alt=(th-28)/N.tent,passo=Math.min(56,(tw-60-N.casas*23)/N.casas),R=Math.min(17,alt/2-3);GX.hud.text(x,'Transmissões',tx+12,ty+15,{size:15,col:'#3a2a18',stroke:0});if(S.rows.length)GX.hud.text(x,'toque numa linha para copiar',tx+tw-10,ty+15,{size:13,al:'right',col:'#5f4a30',w:500,stroke:0});
      for(let r=0;r<N.tent;r++){const Y=ty+28+r*alt+alt/2,row=S.rows[r];if(r===S.rows.length&&!S.over){x.fillStyle='rgba(255,211,107,.42)';x.fillRect(tx+2,Y-alt/2,tw-4,alt)}x.fillStyle='rgba(90,66,40,.28)';x.fillRect(tx+8,Y+alt/2-1,tw-16,1);
        GX.hud.text(x,String(r+1),tx+16,Y,{size:14,al:'center',col:'#5f4a30',stroke:0});
        for(let i=0;i<N.casas;i++){const cx=tx+34+i*passo+passo/2;if(row)GX.draw(x,seloImg(row.p[i],17),cx,Y,{w:R*2+3,h:R*2+3});else{x.fillStyle='rgba(90,66,40,.35)';x.beginPath();x.arc(cx,Y,3.5,0,6.3);x.fill()}}
        if(row){BTN.push({id:'l:'+r,x:tx,y:Y-alt/2,w:tw,h:alt});const ate=S.rev&&S.rev.r===r&&!calm()?Math.floor((now-S.rev.t)/150):9;x.fillStyle='#22303a';rr21(x,tx+tw-N.casas*23-12,Y-13,N.casas*23+6,26,13);x.fill();leds(x,row.v,row.a,tx+tw-N.casas*23+2,Y,ate)}}
      /* a sequência em montagem */
      const[cx0,cy,cw,ch]=l.cas,cp=Math.min(cw+12,(ret?440:400)/N.casas);for(let i=0;i<N.casas;i++){const X=cx0+i*cp;BTN.push({id:'c:'+i,x:X,y:cy,w:cw,h:ch});x.fillStyle='#231710';rr21(x,X,cy,cw,ch,8);x.fill();const on=S.pos===i&&!S.over;x.strokeStyle=on?'#ffd36b':'#8a6a44';x.lineWidth=on?3.5:1.5;x.stroke();if(S.cur[i]!=null)GX.draw(x,seloImg(S.cur[i],22),X+cw/2,cy+ch/2);else GX.hud.text(x,'?',X+cw/2,cy+ch/2,{size:22,al:'center',col:'#cdb48e',stroke:0})}
      const[sx,sy,sw,sh,sg]=l.sel;SIM.forEach((sm,i)=>{const X=sx+i*(sw+sg),f=S.fora[i];const b=GX.botao(x,{X,Y:sy,w:sw,h:sh,col:sm.c});BTN.push({id:'s:'+i,...b});x.globalAlpha=f?.35:1;GX.draw(x,seloImg(i,17),X+sw/2,sy+sh*.38,{w:36,h:36});GX.hud.text(x,sm.n,X+sw/2,sy+sh-13,{size:ret?14:13,al:'center',stroke:0,max:sw-6,w:600});x.globalAlpha=1;if(f){x.strokeStyle='#ffb0a0';x.lineWidth=3;x.beginPath();x.moveTo(X+12,sy+sh-24);x.lineTo(X+sw-12,sy+10);x.stroke()}});
      const pr=vazias()===0;BTN.push({id:'del',...GX.botao(x,{X:l.del[0],Y:l.del[1],w:l.del[2],h:l.del[3],txt:'Apagar',off:vazias()===N.casas})},{id:'go',...GX.botao(x,{X:l.go[0],Y:l.go[1],w:l.go[2],h:l.go[3],txt:'Transmitir',cheio:pr,off:!pr,size:19})});
      GX.linhas(x,S.msgT>0?S.msg:'Quadrado verde: selo na casa certa. Anel âmbar: selo certo em outra casa. Segure um selo para riscá-lo.',l.msg[0],l.msg[1],l.msg[2],{size:14.5,min:12,col:S.msgT>0?'#ffe3a0':'#f0e2c8',max:ret?2:4,lh:1.25});
      if(!calm()&&!S.over){const n=Math.round((1-S.rest/N.seg)*(nv*14));for(let i=0;i<n;i++){x.fillStyle='rgba(220,240,255,'+Math.random()*.2+')';x.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*18,1)}}
    }
    let dedo=null;
    function press(id){
      if(id.startsWith('c:'))casa(+id.slice(2));else if(id.startsWith('l:'))copia(+id.slice(2));else if(id==='del')apaga();else if(id==='go')envia();
    }
    return{
      g60intro:{title:'Código da Frequência',sub:S.treino?'Treino: o Dia deste nível já foi decifrado':'Decifre a sequência antes que o sinal caia',acc:'#7fd6ff'},
      state:()=>S,reward:()=>S.rw,
      /* resultado para mandar aos amigos: só as respostas, nunca o código */
      fim(){const alvo=document.querySelector('#mgOver .mg-lbtn');if(!alvo||!diario)return;const b=document.createElement('button');b.type='button';b.className='btn small';b.textContent='Copiar resultado';
        b.onclick=async()=>{const t=`Código da Frequência, ${N.n}, ${S.day.split('-').reverse().slice(0,2).join('/')}: ${S.ganhou?S.rows.length:'X'} de ${N.tent}\n`+S.rows.map(r=>'🟩'.repeat(r.v)+'🟨'.repeat(r.a)+'⬛'.repeat(N.casas-r.v-r.a)).join('\n');try{await navigator.clipboard.writeText(t);b.textContent='Copiado'}catch(e){b.textContent='Não deu para copiar'}};alvo.append(b)},
      key(code,down){if(!down||S.over)return;
        const n=/^(?:Digit|Numpad)([1-5])$/.exec(code);
        if(n)poe(+n[1]-1);else if(code==='Backspace'||code==='Delete')apaga();else if(code==='Enter'||code==='Space')envia();
        else if(code==='ArrowLeft'||code==='ArrowRight')casa((S.pos+(code==='ArrowRight'?1:-1)+N.casas)%N.casas);else if(code==='ArrowUp'&&S.rows.length)copia(S.rows.length-1)},
      ptr(t,x,y){if(S.over)return;
        if(t==='up'&&dedo){const d=dedo;dedo=null;if(performance.now()-d.t>420){S.fora[d.i]=!S.fora[d.i];som('jg_risco','fqKey')}else poe(d.i);return}
        if(t!=='down')return;const b=BTN.find(q=>GX.dentro(q,x,y));if(!b)return;if(b.id.startsWith('s:'))dedo={i:+b.id.slice(2),t:performance.now()};else press(b.id)},
      step(dt){
        if(!S.over&&mgNow()>=C.t0){
          S.rest-=dt;if(S.msgT>0)S.msgT-=dt;
          if(S.rest<=0){S.rest=0;end(false)}
        }
        C.hud(GX.chips([{icon:'olho',label:'Transmissões',value:S.rows.length+' de '+N.tent}]));
      },
      msg(){},left(){},draw,
      getState(){return S.over?null:JSON.parse(JSON.stringify({nv,diario,day:S.day,cod:S.cod,rows:S.rows,cur:S.cur,rest:S.rest}))},
      restoreState(o){
        const bom=v=>Number.isInteger(v)&&v>=0&&v<5;
        if(!o||o.nv!==nv||!!o.diario!==diario||!Array.isArray(o.cod)||o.cod.length!==N.casas||!o.cod.every(bom)||(diario&&o.day!==S.day))return false;
        S.cod=o.cod.slice();S.cur=Array.from({length:N.casas},(_,i)=>{const v=(o.cur||[])[i];return bom(v)?v:null});S.pos=Math.max(0,S.cur.indexOf(null));S.rest=Math.max(1,Math.min(N.seg,Number(o.rest)||N.seg));
        S.rows=(o.rows||[]).filter(r=>r&&Array.isArray(r.p)&&r.p.length===N.casas&&r.p.every(bom)).slice(0,N.tent-1).map(r=>{const[v,a]=avalia(S.cod,r.p);return{p:r.p.slice(),v,a}});
        say(`Memória recuperada: ${S.rows.length} ${S.rows.length===1?'transmissão':'transmissões'}.`,3);return true;
      },
      end(){S.over=true}
    };
  }
  T3.frequencia={avalia,codigoDoDia:(nv,d)=>sorteia(nv,rng('frequencia:'+(d||dia())+':'+nv))};
  defineArcadeGame('frequencia',{name:'Código da Frequência',short:'Frequência',ico:'📻',status:'ready',make:frequencia,modes:['solo'],max:1,rec:true,unit:'pts',W:480,H:640,pad:'',
    solo:'📡 Sintonizar',
    desc:'Rádio da D.S.I.: descubra a sequência de selos elementais antes que a interferência derrube o sinal. Com Desafio do Dia.',
    rule:'Monte a sequência e transmita. Quadrado verde: selo certo na casa certa. Anel âmbar: selo certo na casa errada. Sinal Fraco não repete selo; Interferência e Colapso podem repetir. Acaba quando as transmissões ou o tempo terminam.',
    keys:'1 a 5 selos · setas escolhem a casa · Backspace apaga · Enter transmite',touch:'Toque nos selos e em Transmitir; segure um selo para riscá-lo',
    setup:{def:()=>({n:1,m:'livre'}),intro:()=>'Escolha o nível e a frequência.',
      fields:()=>[{k:'n',l:'Nível',opts:Object.keys(NIVEL).map(k=>({v:+k,n:NIVEL[k].n,ico:['📶','📻','🌋'][k-1],d:NIVEL[k].casas+' selos · '+NIVEL[k].tent+' tentativas'}))},
        {k:'m',l:'Frequência',opts:[{v:'livre',n:'Livre',ico:'🎲',d:'Código novo a cada partida'},{v:'diario',n:'Desafio do Dia',ico:'🗓️',d:'O mesmo código para todos hoje'}]}],
      fix:o=>{o.n=NIVEL[o.n]?+o.n:1;if(o.m!=='diario')o.m='livre'},sum:o=>NIVEL[o.n]?NIVEL[o.n].casas+' selos, '+NIVEL[o.n].tent+' transmissões.':''}});
  console.info('[Tulpa] Código da Frequência carregado');
})();
