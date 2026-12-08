/* ===================================================================
   TULPA · ARCADE · 🔤 TERMO DO VÉU
   Descubra a palavra de 5 letras em 6 tentativas. Clássico, Sequência
   Infinita e Duelo (mesma palavra por convite, até 6).
   Sem repetição: o aparelho guarda os índices já jogados e sorteia o
   resto pela semente, até o banco acabar.
   Rede: a palavra fica só no anfitrião; palpites sobem cifrados e a
   mesa vê apenas as cores dos outros, nunca as letras.
   =================================================================== */
(function(){
  'use strict';
  if(!window.T3?.j8||T3.j8.logic.termo)return;
  const J=T3.j8,P=T3.j8Palavras;
  const TRIES=6,LEN=5,DUEL_S=300;
  const KB=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
  const COL={2:['#2f7d4f','#8ff0b0'],1:['#8a6612','#ffd36b'],0:['#3a3542','#6a6274']};

  /* 2 lugar certo · 1 existe em outro lugar · 0 ausente (letras repetidas contam uma vez cada) */
  function marcar(word,guess){
    const m=[0,0,0,0,0],sobra={};
    for(let i=0;i<LEN;i++){if(guess[i]===word[i])m[i]=2;else sobra[word[i]]=(sobra[word[i]]||0)+1}
    for(let i=0;i<LEN;i++)if(!m[i]&&sobra[guess[i]]>0){m[i]=1;sobra[guess[i]]--}
    return m;
  }
  const memKey=()=>'tulpa_termo_'+(uid3()||'anon');
  function memoria(){let o=null;try{o=JSON.parse(localStorage.getItem(memKey())||'null')}catch(e){}return o&&Array.isArray(o.used)?o:{seed:J.rndInt(2147483647),used:[]}}
  const guarda=o=>{try{localStorage.setItem(memKey(),JSON.stringify(o))}catch(e){}};
  function usar(i){const o=memoria();if(!o.used.includes(i))o.used.push(i);guarda(o)}
  /* próxima da fila embaralhada pela semente, só entre as ainda não jogadas */
  function sortear(total){
    let o=memoria(),used=new Set(o.used);
    if(o.used.filter(i=>i<total).length>=total){o={seed:J.rndInt(2147483647),used:[]};used=new Set();guarda(o)}
    let best=-1,bv=2;
    for(let i=0;i<total;i++){if(used.has(i))continue;const v=hrand(o.seed,i);if(v<bv){bv=v;best=i}}
    usar(best);return best;
  }

  function termo(C){
    const banco=P.montar(),duelo=!!C.net,modo=duelo?'duelo':(C.room.opt?.m==='inf'?'inf':'classico');
    const host=!C.net||C.host,eu=J.eu(C);
    let S=null,V=null,mine={rows:[],msg:''},buf='',shake=0,flip=0,fim=false,inst,panel;

    /* ---------- anfitrião ---------- */
    function novaRodada(){
      const i=sortear(banco.sorteio);S.idx=i;S.word=banco.lista[i];S.ph='play';S.next=0;
      C.players.forEach(p=>{S.p[p.u]={rows:[],done:0,solved:0,t:0,msg:''}});
    }
    if(host){S={p:{},streak:0,round:1,ph:'play',next:0,answer:''};novaRodada()}
    function chute(g,u){
      const q=S.p[u];if(!q||q.done||S.ph!=='play'||J.NOW()<C.t0)return;
      g=String(g||'').toUpperCase();
      if(!banco.mapa.has(g)){q.msg='Essa palavra não está no banco.';return}
      const m=marcar(S.word,g);q.rows.push([g,m]);q.msg='';
      if(g===S.word){q.done=1;q.solved=1;q.t=Math.round((J.NOW()-C.t0)/1000)}
      else if(q.rows.length>=TRIES){q.done=1;q.t=Math.round((J.NOW()-C.t0)/1000)}
      if(q.done)fechaRodada();
    }
    function fechaRodada(force){
      const all=C.players.every(p=>S.p[p.u].done);
      if(!all&&!force)return;
      S.ph='fim';S.answer=banco.mapa.get(S.word);
      if(modo==='inf'&&S.p[C.me].solved){S.streak++;S.next=J.NOW()+2600}
      else S.next=J.NOW()+1900;
    }
    function resultado(){
      if(fim)return;fim=true;
      if(modo==='duelo'){
        const rows=C.players.map(p=>{const q=S.p[p.u];return{u:p.u,n:p.n,c:p.c,s:q.solved?(TRIES+1-q.rows.length)*1000+Math.max(0,DUEL_S-q.t):0,st:q.solved?q.rows.length+' tentativa(s) · '+q.t+' s':'não achou',w:false}}).sort((a,b)=>b.s-a.s);
        if(rows[0].s>0)rows[0].w=true;
        C.finish({title:'A palavra era '+S.answer+(rows[0].w?' · vitória de '+rows[0].n:''),rows,j8:'termo'});
      }else if(modo==='inf'){
        C.finish({title:'A sequência parou em '+S.streak+' · a palavra era '+S.answer,rows:[{u:C.me,n:eu.n,c:eu.c,s:S.streak,st:S.streak+' palavra(s) em sequência',w:S.streak>=3}],j8:'termo'});
      }else{
        const q=S.p[C.me];
        C.finish({title:(q.solved?'Acertou: ':'Não foi desta vez: ')+S.answer,rows:[{u:C.me,n:eu.n,c:eu.c,s:q.solved?(TRIES+1-q.rows.length)*100:0,st:q.solved?q.rows.length+' de '+TRIES+' tentativas':'sem acerto',w:!!q.solved}],j8:'termo'});
      }
    }
    const view=()=>({ph:S.ph,round:S.round,streak:S.streak,answer:S.ph==='fim'?S.answer:'',idx:S.ph==='fim'?S.idx:-1,
      left:modo==='duelo'?Math.max(0,Math.ceil(DUEL_S-(J.NOW()-C.t0)/1000)):0,
      p:C.players.map(p=>{const q=S.p[p.u];return{u:p.u,n:p.n,c:p.c,m:q.rows.map(r=>r[1]),done:q.done,solved:q.solved}})});
    const secret=u=>{const q=S.p[u];return q?{round:S.round,rows:q.rows,msg:q.msg}:null};

    /* ---------- tela ---------- */
    let seenRound=1,seenRows=0,seenPh='play',avisoT=0,aviso='';
    function diz(t){aviso=t;avisoT=performance.now()}
    function apply(pub,priv){
      V=pub;
      if(pub.round!==seenRound){seenRound=pub.round;mine={rows:[],msg:''};buf='';seenRows=0}
      if(priv&&priv.round===pub.round){
        if(priv.msg&&priv.msg!==mine.msg){diz(priv.msg);shake=performance.now()}
        mine=priv;
        if(mine.rows.length>seenRows){seenRows=mine.rows.length;flip=performance.now();buf='';fx5('click');
          const last=mine.rows[mine.rows.length-1];
          if(last[1].every(v=>v===2)){fx5('mgWin');J.ganha(C,'termo','tm_primeira');if(mine.rows.length<=2)J.ganha(C,'termo','tm_raio')}}
      }
      if(pub.ph==='fim'&&seenPh!=='fim'){
        if(pub.idx>=0)usar(pub.idx);
        const m=pub.p.find(p=>p.u===C.me);if(m&&!m.solved)fx5('mgLose');
        if(modo==='inf'&&pub.streak>=5)J.ganha(C,'termo','tm_seq');
      }
      seenPh=pub.ph;paintKeys();
    }
    const link=J.turno(C,{pre:'tm8',game:'termo',view,secret,cmd:(a,u)=>{if(a.t==='g'){chute(a.g,u);if(!C.net)link.pub()}},apply});

    const canType=()=>V&&V.ph==='play'&&J.NOW()>=C.t0&&!MG.over&&mine.rows.length<TRIES&&!mine.rows.some(r=>r[1].every(v=>v===2));
    function type(k){
      if(!canType())return;
      if(k==='<'){buf=buf.slice(0,-1);return}
      if(k==='ok'){
        if(buf.length<LEN){diz('Faltam letras.');shake=performance.now();fx5('error');return}
        if(!banco.mapa.has(buf)){diz('Essa palavra não está no banco.');shake=performance.now();fx5('error');return}
        const g=buf;if(C.net&&!host)buf='';link.send({t:'g',g});return;
      }
      if(buf.length<LEN)buf+=k;
    }
    function paintKeys(){
      if(!panel)return;
      const st={};mine.rows.forEach(([g,m])=>[...g].forEach((c,i)=>st[c]=Math.max(st[c]??0,m[i])));
      const cls=c=>st[c]===undefined?'':st[c]===2?'k-g':st[c]===1?'k-y':'k-x';
      const nome=c=>c+(st[c]===undefined?'':st[c]===2?', lugar certo':st[c]===1?', existe em outro lugar':', ausente');
      const k=c=>J.btn('k:'+c,c,{cls:cls(c),al:nome(c)});
      J.paint(panel,JSON.stringify(st),
        '<div class="j8-keys">'+[...KB[0]].map(k).join('')+'</div>'+
        '<div class="j8-keys">'+[...KB[1]].map(k).join('')+'</div>'+
        '<div class="j8-keys">'+J.btn('k:ok','Enter',{cls:'wide',primary:true})+[...KB[2]].map(k).join('')+J.btn('k:<','⌫',{cls:'wide',al:'Apagar'})+'</div>');
    }

    function grid(x,ox,oy,s,gap,rows,typing,big){
      const now=performance.now(),sh=big&&now-shake<350?Math.sin((now-shake)/22)*6:0;
      for(let r=0;r<TRIES;r++){
        const row=rows[r];
        for(let i=0;i<LEN;i++){
          let cx=ox+i*(s+gap),cy=oy+r*(s+gap),h=s,m=null,ch='';
          if(row){const t=big&&r===rows.length-1?(now-flip-i*110)/220:2;
            if(t<1){h=Math.max(3,s*Math.abs(1-2*Math.max(0,t)));m=t>.5?row[1][i]:null}else m=row[1][i];
            ch=row[0]?row[0][i]:''}
          else if(typing!=null&&r===rows.length){ch=typing[i]||'';cx+=sh}
          const y=cy+(s-h)/2;
          J.rr(x,cx,y,s,h,big?8:3,m==null?'#1d1628':COL[m][0],m==null?(ch?'#cdbfe8':'#4a3f60'):COL[m][1],big?2.5:1);
          if(m===1&&big){x.fillStyle=COL[1][1];x.beginPath();x.moveTo(cx+s-14,y+3);x.lineTo(cx+s-3,y+3);x.lineTo(cx+s-3,y+14);x.fill()}
          if(m===2&&big){x.fillStyle=COL[2][1];x.fillRect(cx+8,y+h-8,s-16,3)}
          if(ch&&big&&h>s*.5){
            /* grafia certa quando a palavra existe no banco */
            const w=row?banco.mapa.get(row[0]):null;
            J.txt(x,w?w[i]:ch,cx+s/2,y+h/2+1,s*.5,'#fff','center',800);
          }
        }
      }
    }

    const el=J.mount('j8termo','Teclado do Termo');panel=el;
    J.onAct(el,a=>type(a.slice(2)));
    el?.addEventListener('click',e=>{if(e.detail)e.target.closest('button')?.blur()});
    paintKeys();

    inst={
      j8:'termo',gid:C.t0,
      st:()=>S,view:()=>V,mine:()=>mine,type,
      key(code,down){
        if(!down)return;
        if(/^Key[A-Z]$/.test(code))type(code[3]);
        else if(code==='Backspace')type('<');
        else if(code==='Enter'||code==='NumpadEnter')type('ok');
      },
      ptr(){},
      step(){
        J.aspect((w,h)=>duelo?(w>h*1.15?[640,470]:[420,560]):[420,470]);
        if(host&&!fim){
          if(modo==='duelo'&&S.ph==='play'&&J.NOW()-C.t0>DUEL_S*1000){C.players.forEach(p=>{const q=S.p[p.u];if(!q.done){q.done=1;q.t=DUEL_S}});fechaRodada(true);link.pub()}
          if(S.ph==='fim'&&J.NOW()>=S.next){
            if(modo==='inf'&&S.p[C.me].solved){S.round++;novaRodada();link.pub()}
            else resultado();
          }
          if(!V)link.pub();
        }
        link.tick();
        const t=V&&modo==='duelo'?(host?view().left:V.left):0;
        C.hud(modo==='inf'?'🔤 Sequência <b>'+(V?V.streak:0)+'</b> · tentativa <b>'+Math.min(TRIES,mine.rows.length+1)+'</b>/'+TRIES
          :modo==='duelo'?'🔤 Duelo · ⏱ <b>'+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'</b> · tentativa <b>'+Math.min(TRIES,mine.rows.length+1)+'</b>/'+TRIES
          :'🔤 Termo do Véu · tentativa <b>'+Math.min(TRIES,mine.rows.length+1)+'</b>/'+TRIES);
      },
      draw(x){
        const W=MG.W,H=MG.H;x.fillStyle='#120d1a';x.fillRect(0,0,W,H);
        const wide=duelo&&W>H,main=wide?420:W,s=62,gap=7,gw=LEN*s+(LEN-1)*gap,ox=(main-gw)/2,oy=14;
        grid(x,ox,oy,s,gap,mine.rows,canType()?buf:null,true);
        const end=V&&V.ph==='fim';
        if(end){J.rr(x,main/2-110,oy+TRIES*(s+gap)-4,220,38,10,'#ffd36b');J.txt(x,V.answer,main/2,oy+TRIES*(s+gap)+16,24,'#2a1830','center',800)}
        else if(aviso&&performance.now()-avisoT<1800)J.txt(x,aviso,main/2,oy+TRIES*(s+gap)+16,16,'#ffd36b');
        if(duelo&&V){
          const others=V.p.filter(p=>p.u!==C.me);
          others.forEach((p,i)=>{
            const bx=wide?436+(i%2)*104:14+i*Math.min(80,(W-28)/others.length),by=wide?24+Math.floor(i/2)*150:H-76;
            const ms=wide?16:11;
            J.txt(x,(p.solved?'✅ ':p.done?'✖ ':'')+p.n.slice(0,wide?11:8),bx+ms*2.8,by-8,11,mgCol(p.c));
            grid(x,bx,by,ms,2,p.m.map(m=>['',m]),null,false);
          });
        }
      },
      msg(p){link.msg(p)},
      left(u){if(host&&S.p[u]){S.p[u].done=1;fechaRodada();link.pub()}},
      reward:res=>J.premio(C,res,modo==='inf'?24:20),
      end(){link.stop();alive?.stop()}
    };
    const alive=C.net&&host?J.keepAlive(inst,()=>{inst.step(0)}):null;
    if(duelo){const _r=inst.reward;inst.reward=res=>{const m=res.rows.find(q=>q.u===C.me);if(m?.w)J.ganha(C,'termo','tm_duelo');return _r(res)}}
    return inst;
  }

  J.conquistas('termo',[
    ['tm_primeira','🔤','Palavra Revelada','Acerte uma palavra no Termo do Véu.'],
    ['tm_raio','⚡','Vidente das Letras','Acerte uma palavra no Termo em até 2 tentativas.',1],
    ['tm_seq','📚','Dicionário Vivo','Chegue a 5 acertos na Sequência Infinita.'],
    ['tm_duelo','🗡️','Duelo de Letras','Vença um Duelo no Termo do Véu.']
  ]);
  J.jogo('termo',{name:'Termo do Véu',short:'Termo',ico:'🔤',make:termo,modes:['solo','mesa'],max:6,rec:true,unit:'pts',W:420,H:470,pad:'',
    solo:'🎯 Solo',mesaLabel:'👥 Duelo até 6',
    desc:'Descubra a palavra de 5 letras em 6 tentativas. Clássico, Sequência Infinita e Duelo com a mesma palavra.',
    rule:'Duelo: a mesma palavra para todos, 5 minutos. Vence quem acertar em menos tentativas; no empate, o mais rápido.',
    keys:'Digite sem acento · Enter envia · Backspace apaga',touch:'Use o teclado na tela',
    setup:{
      def:()=>({m:'classico'}),
      fields:o=>o._m==='mesa'?[]:[{k:'m',l:'Modo',opts:[{v:'classico',n:'Clássico',ico:'🔤',d:'Uma palavra, 6 tentativas.'},{v:'inf',n:'Sequência Infinita',ico:'♾',d:'Palavra atrás de palavra até errar uma.'}]}],
      fix:o=>{if(o.m!=='inf')o.m='classico'},
      intro:o=>o._m==='mesa'?'Mesma palavra para a mesa toda.':'Palavras já jogadas neste aparelho não se repetem enquanto houver novas.',
      sum:()=>{const b=P.montar(),u=memoria().used.length;return b.lista.length+' palavras no banco · '+Math.max(0,b.sorteio-u)+' ainda inéditas neste aparelho.'}
    }});
  J.logic.termo={marcar,sortear,memoria};
})();
