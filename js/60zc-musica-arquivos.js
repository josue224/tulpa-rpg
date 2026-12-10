/* ==========================================================================
   TULPA RPG — Bloco 1 · Onda 2 · Música por arquivos de áudio
   Carrega ANTES de js/61-init.js (depois do 60zb). IIFE estrita.

   - O Mestre envia arquivos do computador (.mp3 .ogg .wav .m4a .webm). O áudio
     vai para campaign_blobs (fora do tempo real) em pedaços, nas chaves
     "aud:<arquivo>:<n>", legíveis por quem é da campanha (RLS já existente,
     sem SQL novo). No estado da mesa só vão metadados e a posição.
   - Cada aparelho baixa a faixa uma vez e guarda no IndexedDB (na memória
     quando ele não existe, como em algumas janelas anônimas).
   - Dois tocadores com transição suave; play, pausa, posição, repetição e
     faixa seguem o estado da mesa (inclusive para quem entra no meio).
   - Só a aba dona do áudio toca e baixa (js/60zb).
   Preenche MU6.eng e substitui renderMusic6 (js/20). Publica T3.musica.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__mus60)return;
  window.__mus60=true;

  var MB=1048576;
  var PART=768*1024;              /* bytes por pedaço (≈1 MB em base64) */
  var MAXF=8*MB;                  /* limite por arquivo */
  var WARNF=4*MB;                 /* acima disso, aviso antes de enviar */
  var MAXT=120*MB;                /* soma dos arquivos da campanha (≈160 MB no banco) */
  var CACHE_MAX=250*MB;           /* guardado neste aparelho */
  var CROSS=2.4;                  /* segundos de transição entre faixas */
  var MIME={mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',m4a:'audio/mp4',webm:'audio/webm'};
  var SILENT='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
  var SVG={prev:'<path d="M18 5L8 12l10 7z"/><path d="M6 5v14"/>',next:'<path d="M6 5l10 7-10 7z"/><path d="M18 5v14"/>',play:'<path d="M8 5l11 7-11 7z"/>',
    pause:'<path d="M9 5v14M15 5v14"/>',stop:'<path d="M7 7h10v10H7z"/>',up:'<path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
    som:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 010 6M19 6.5a7.5 7.5 0 010 11"/>',mudo:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l5 6M21 9l-5 6"/>'};
  function ico(n){return '<svg class="mx-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+SVG[n]+'</svg>'}
  function clamp(v){return Math.max(0,Math.min(1,v||0))}
  function tabMuted(){return !!(window.tulpaAbaMuda&&window.tulpaAbaMuda())}
  function campId(){var c=camp3();return c?c.id:''}
  function isLoop(m){return !!m&&(m.loop==='one'||m.loop===true)}
  function srcKey(m){return m?(m.f&&m.f.k?'f:'+m.f.k:'u:'+m.url):''}
  function fmtSize(b){return b>=MB?(b/MB).toFixed(1).replace('.',',')+' MB':b>0?Math.max(1,Math.round(b/1024))+' KB':'0 KB'}
  function fmtTime(s){s=Math.max(0,Math.floor(Number(s)||0));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(r).padStart(2,'0')}
  function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}

  /* ================= cache neste aparelho (IndexedDB, com reserva em memória) ================= */
  var mem=new Map(),dbp=null,dbOk=null;
  function openDb(){
    if(dbp)return dbp;
    dbp=new Promise(function(res){
      var done=false,t=setTimeout(function(){end(null)},4000);
      function end(db){if(done)return;done=true;clearTimeout(t);dbOk=!!db;res(db)}
      try{
        if(window.__semIDB||!window.indexedDB){end(null);return}
        var r=indexedDB.open('tulpa-audio',1);
        r.onupgradeneeded=function(){r.result.createObjectStore('f')};
        r.onsuccess=function(){var db=r.result;db.onversionchange=function(){db.close();dbp=null};end(db)};
        r.onerror=r.onblocked=function(){end(null)};
      }catch(e){end(null)}
    });
    return dbp;
  }
  /* roda fn(store) numa transação; devolve {v} quando deu certo e null quando não */
  function tx(mode,fn){
    return openDb().then(function(db){
      if(!db)return null;
      return new Promise(function(res){
        try{
          var t=db.transaction('f',mode),out={v:undefined},rq=fn(t.objectStore('f'));
          if(rq)rq.onsuccess=function(){out.v=rq.result};
          t.oncomplete=function(){res(out)};t.onerror=t.onabort=function(){res(null)};
        }catch(e){res(null)}
      });
    });
  }
  function ck(fid,cid){return (cid||campId())+'/'+fid}
  function cacheGet(k){
    if(mem.has(k))return Promise.resolve(mem.get(k));
    return tx('readonly',function(s){return s.get(k)}).then(function(r){return r&&r.v&&r.v.blob?r.v.blob:null});
  }
  function cachePut(k,blob){
    return tx('readwrite',function(s){return s.put({blob:blob,size:blob.size,at:Date.now()},k)}).then(function(r){
      if(r){prune();return true}
      mem.delete(k);mem.set(k,blob);
      while(mem.size>6)mem.delete(mem.keys().next().value);
      return false;
    });
  }
  function cacheDel(k){mem.delete(k);return tx('readwrite',function(s){return s.delete(k)})}
  function entries(){
    return openDb().then(function(db){
      if(!db)return [];
      return new Promise(function(res){
        var out=[];
        try{
          var t=db.transaction('f','readonly'),rq=t.objectStore('f').openCursor();
          rq.onsuccess=function(){var c=rq.result;if(!c)return;out.push({k:c.key,size:c.value.size||0,at:c.value.at||0});c.continue()};
          t.oncomplete=function(){res(out)};t.onerror=t.onabort=function(){res(out)};
        }catch(e){res(out)}
      });
    });
  }
  function prune(){
    /* só apaga o que dá para baixar de novo: fora da nuvem o cache é o próprio arquivo */
    if(M6.backend!=='store')return;
    entries().then(function(l){
      var sum=l.reduce(function(a,x){return a+x.size},0);
      l.sort(function(a,b){return a.at-b.at});
      while(sum>CACHE_MAX&&l.length>1){var x=l.shift();sum-=x.size;cacheDel(x.k)}
    });
  }

  /* ================= banco: baixar em pedaços ================= */
  var DL=new Map(),PCT={};
  function b64Bytes(s){var bin=atob(s),n=bin.length,u=new Uint8Array(n);for(var i=0;i<n;i++)u[i]=bin.charCodeAt(i);return u}
  function retry(fn,n){return fn().catch(function(e){if(n<=1)throw e;return sleep(700*(4-n)).then(function(){return retry(fn,n-1)})})}
  function fetchFile(f){
    var cid=campId(),key=ck(f.k,cid);
    if(DL.has(key))return DL.get(key);
    var p=cacheGet(key).then(function(hit){
      if(hit&&(!f.s||hit.size===f.s))return hit;
      if(!f.n)throw new Error('o arquivo só existe no aparelho em que foi enviado');
      var parts=new Array(f.n),next=0,done=0;
      PCT[f.k]=0;progress(f.k);
      function worker(){
        if(next>=f.n)return Promise.resolve();
        var i=next++;
        return retry(function(){
          if(campId()!==cid)return Promise.reject(new Error('campanha trocada'));
          return blobGet6('aud:'+f.k+':'+i).then(function(d){if(!d)throw new Error('o arquivo não está (inteiro) no banco da campanha');return d});
        },3).then(function(d){parts[i]=b64Bytes(d);done++;PCT[f.k]=Math.round(done/f.n*100);progress(f.k);return worker()});
      }
      return Promise.all([worker(),worker(),worker()]).then(function(){
        var blob=new Blob(parts,{type:f.m||'audio/mpeg'});
        if(f.s&&blob.size!==f.s)throw new Error('o download veio incompleto');
        return cachePut(key,blob).then(function(){return blob});
      });
    });
    DL.set(key,p);
    var clear=function(){DL.delete(key);delete PCT[f.k]};
    p.then(clear,clear);
    return p;
  }
  function progress(fid){
    var m=pend&&pend.m;
    if(m&&m.f&&m.f.k===fid){MU6.load={tid:m.tid,pct:PCT[fid]||0};renderVol6();paintNow()}
  }

  /* ================= relógio ================= */
  var skew=0,lastTs=null;
  function now(){return Date.now()-skew}
  /* posição em que a faixa deveria estar agora (dur em segundos, se conhecida) */
  function expected(m,dur){
    var e=Math.max(0,Number(m.pos)||0)+(m.playing?Math.max(0,(now()-(m.ts||now()))/1000):0);
    dur=dur||(m.f&&Number(m.f.d))||0;
    if(dur&&isLoop(m))e%=dur;
    return e;
  }

  /* ================= os dois tocadores ================= */
  /* no iPhone o volume do <audio> não muda por código: a troca de faixa é direta */
  var VOL_OK=(function(){try{var a=new Audio();a.volume=.5;return a.volume===.5}catch(e){return false}})();
  function mkDeck(){
    var d={a:new Audio(),key:'',url:'',k:0,m:null,ramp:0};
    d.a.preload='auto';
    d.a.addEventListener('ended',function(){if(d===cur&&d.m)ended(d)});
    d.a.addEventListener('error',function(){if(d===cur&&d.key&&d.a.getAttribute('src'))fail(d.m,'O áudio não pôde ser tocado neste navegador (formato ou link).')});
    return d;
  }
  var decks=[mkDeck(),mkDeck()],cur=null,pend=null,token=0,drift=0,primed=false;
  function setVol(d){
    var m=d.m||{},t=m.vol==null?100:Number(m.vol);
    try{
      d.a.volume=clamp(musicVol6()/100*(isFinite(t)?t/100:1)*MU6.duck*MU6.soft*d.k);
      d.a.muted=musicMuted6()||tabMuted()||MU6.hold; /* hold: Arcade aberto */
    }catch(e){}
  }
  function ramp(d,to,sec,end){
    clearInterval(d.ramp);d.ramp=0;
    if(!VOL_OK||sec<=0){d.k=to;setVol(d);if(end)end();return}
    var from=d.k,t0=performance.now(),up=to>from;
    d.ramp=setInterval(function(){
      var p=Math.min(1,(performance.now()-t0)/(sec*1000));
      /* curva de potência constante: a soma das duas faixas não "afunda" no meio */
      var c=up?Math.sin(p*Math.PI/2):1-Math.cos(p*Math.PI/2);
      d.k=from+(to-from)*c;setVol(d);
      if(p>=1){clearInterval(d.ramp);d.ramp=0;if(end)end()}
    },60);
  }
  function release(d){
    clearInterval(d.ramp);d.ramp=0;
    if(cur===d)cur=null;
    if(!d.key&&!d.url&&!d.a.getAttribute('src')){d.m=null;d.k=0;return}
    try{d.a.pause();d.a.removeAttribute('src');d.a.load()}catch(e){}
    if(d.url){URL.revokeObjectURL(d.url);d.url=''}
    d.key='';d.m=null;d.k=0;
  }
  function fadeOut(d,sec){if(!d)return;if(cur===d)cur=null;if(d.a.paused){release(d);return}ramp(d,0,sec,function(){release(d)})}
  function playDeck(d){
    var p;try{p=d.a.play()}catch(e){p=Promise.reject(e)}
    return Promise.resolve(p).then(function(){
      if(MU6.blocked){MU6.blocked=false;renderVol6();paintNow()}
      return true;
    },function(e){
      if(e&&e.name==='NotAllowedError'){MU6.blocked=true;renderVol6();paintNow()}
      return false;
    });
  }
  function seek(d,t){try{if(isFinite(d.a.duration)&&d.a.duration>0)t=Math.min(t,Math.max(0,d.a.duration-.05));d.a.currentTime=Math.max(0,t)}catch(e){}}
  function durOf(d){var x=d&&d.a.duration;return isFinite(x)&&x>0?x:0}
  function fail(m,msg){
    MU6.load=null;if(!m)return;
    var k=m.tid+'|'+msg,first=!MU6.err||MU6.err.k!==k;
    /* "at": a mesma falha não é tentada de novo a cada mudança da mesa, só quando o Mestre mexe na faixa */
    MU6.err={tid:m.tid,key:srcKey(m),msg:msg,k:k,at:sig(m)};
    if(first&&!m.wait)toast('🎵 '+msg);
    renderVol6();paintNow();
  }
  function sig(m){return [m.pos,m.ts,m.playing?1:0].join('|')}

  /* aplica o que o estado pede (m = faixa de arquivo ou link; null = nenhuma) */
  function sync(m){
    if(tabMuted()){token++;pend=null;MU6.load=null;decks.forEach(release);watch();return}
    if(!m){token++;pend=null;MU6.load=null;MU6.err=null;decks.forEach(function(d){if(d===cur)fadeOut(d,.6);else if(!d.ramp)release(d)});watch();return}
    var key=srcKey(m);
    if(MU6.err&&MU6.err.key!==key)MU6.err=null;
    if(cur&&cur.key===key){
      /* a faixa certa já está no tocador (cancela uma troca pendente) */
      if(pend){token++;pend=null;MU6.load=null}
      update(cur,m);return;
    }
    if(pend&&pend.key===key){pend.m=m;return}
    if(MU6.err&&MU6.err.key===key&&MU6.err.at===sig(m))return;
    load(m,key);
  }
  function update(d,m){
    var changed=!d.m||sig(d.m)!==sig(m);
    d.m=m;d.a.loop=isLoop(m);
    if(changed){
      var t=expected(m,durOf(d));
      if(Math.abs(d.a.currentTime-t)>.35)seek(d,t);
    }
    if(m.playing){
      var dur=durOf(d);
      if(!isLoop(m)&&dur&&expected(m,dur)>=dur-.1){d.a.pause();setVol(d)}
      else if(d.a.paused){d.k=Math.min(d.k,.2);setVol(d);playDeck(d).then(function(){if(cur===d&&d.m&&d.m.playing)ramp(d,1,.35)})}
      else if(d.k<1&&(changed||!d.ramp))ramp(d,1,.35);else setVol(d);
    }else if(!d.a.paused)ramp(d,0,.25,function(){if(cur===d&&d.m&&!d.m.playing){d.a.pause();seek(d,Number(d.m.pos)||0)}});
    else setVol(d);
    watch();
  }
  function load(m,key){
    var tk=++token,t0=Date.now();
    pend={key:key,m:m};MU6.err=null;
    MU6.load=m.f?{tid:m.tid,pct:PCT[m.f.k]||0}:null;
    renderVol6();paintNow();
    /* download demorado: a faixa anterior sai de cena em vez de seguir tocando sozinha */
    setTimeout(function(){if(tk===token&&pend&&cur)fadeOut(cur,1.2)},Math.max(0,6000-(Date.now()-t0)));
    var got=m.f?fetchFile(m.f):Promise.resolve(null);
    got.then(function(blob){
      if(tk!==token||!pend)return;
      var d=decks[0]===cur?decks[1]:decks[0];
      release(d);
      d.key=key;d.m=pend.m;
      var src;
      if(blob){d.url=URL.createObjectURL(blob);src=d.url}else src=m.url;
      return new Promise(function(ok,no){
        var to=setTimeout(function(){end(new Error('o áudio demorou demais para abrir'))},15000);
        function end(err){clearTimeout(to);d.a.removeEventListener('loadedmetadata',yes);d.a.removeEventListener('error',nope);err?no(err):ok()}
        function yes(){end()}
        function nope(){end(new Error(m.f?'este navegador não toca este formato de áudio':'o link de áudio não abriu (formato, bloqueio do servidor ou link vencido)'))}
        d.a.addEventListener('loadedmetadata',yes);d.a.addEventListener('error',nope);
        d.a.src=src;d.a.load();
      }).then(function(){
        if(tk!==token||!pend){release(d);return}
        var want=pend.m;pend=null;MU6.load=null;d.m=want;d.a.loop=isLoop(want);
        var dur=durOf(d),pos=expected(want,dur);
        seek(d,pos);
        var old=cur,cross=old&&!old.a.paused&&want.playing?CROSS:0;
        cur=d;d.k=0;setVol(d);
        var finished=!isLoop(want)&&dur&&pos>=dur-.1;
        if(!want.playing||finished){d.k=0;if(old)fadeOut(old,.4);renderVol6();paintNow();watch();schedule();return}
        return playDeck(d).then(function(ok){
          if(cur!==d)return;
          if(ok){
            /* o play pode demorar: confere a posição de novo */
            var t=expected(d.m,durOf(d));if(Math.abs(d.a.currentTime-t)>.6)seek(d,t);
            ramp(d,1,cross||.6);if(old&&old!==d)fadeOut(old,cross||.4);
          }else{d.k=1;setVol(d);if(old&&old!==d)release(old)}
          renderVol6();paintNow();watch();schedule();
        });
      }).catch(function(e){
        if(tk!==token){release(d);return}
        var bad=(pend&&pend.m)||d.m||m;release(d);pend=null;
        fail(bad,(bad.title?bad.title+': ':'')+(e&&e.message||'erro')+'.');if(cur)fadeOut(cur,.6);
      });
    }).catch(function(e){
      if(tk!==token)return;var bad=(pend&&pend.m)||m;pend=null;
      if(cur)fadeOut(cur,.6);
      fail(bad,'Não consegui baixar "'+(m.title||'a faixa')+'": '+(e&&e.message||'erro')+'.');
    });
  }
  /* correção de deriva: só enquanto toca, de tempos em tempos e ao voltar à aba */
  function fix(){
    var d=cur;if(!d||!d.m||!d.m.playing||pend||tabMuted())return;
    var dur=durOf(d),t=expected(d.m,dur);
    if(!isLoop(d.m)&&dur&&t>=dur-.3)return;
    if(d.a.paused){if(!MU6.blocked)playDeck(d);seek(d,t);return}
    var diff=Math.abs(d.a.currentTime-t);if(isLoop(d.m)&&dur)diff=Math.min(diff,dur-diff);
    if(diff>1.5&&!d.a.seeking&&d.a.readyState>=3)seek(d,t);
  }
  function watch(){
    var on=!!(cur&&cur.m&&cur.m.playing);
    if(on&&!drift)drift=setInterval(fix,8000);else if(!on&&drift){clearInterval(drift);drift=0}
  }
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')fix()});

  /* ================= fim da faixa: o aparelho do Mestre decide o que vem depois ================= */
  var adv=0;
  function advSig(m){return m?[m.tid,m.ts,m.playing?1:0,m.loop].join('|'):''}
  function trackDur(m){return (m.f&&Number(m.f.d))||(cur&&cur.key===srcKey(m)?durOf(cur):0)}
  function schedule(){
    clearTimeout(adv);adv=0;
    var m=M6.state.music;
    if(!camp3()||!isGM6()||!m||!m.playing||!m.tid||isLoop(m)||(M6.state.pause&&M6.state.pause.on))return;
    var d=trackDur(m);if(!d)return;
    var lead=m.loop==='all'?Math.min(CROSS,d/4):0,s=advSig(m);
    /* uma aba muda espera um pouco mais: a dona do áudio (se for do Mestre) age primeiro */
    var wait=(d-lead-expected(m,0))*1000+(tabMuted()?1500:120);
    adv=setTimeout(function(){advance(s)},Math.max(900,wait));
  }
  function advance(s){
    var m=M6.state.music;if(!isGM6()||advSig(m)!==s)return;
    if(m.loop==='all'){if(!stepMusic6(1))setState6({music:{...m,playing:false,pos:0,ts:Date.now()}})}
    else setState6({music:{...m,playing:false,pos:0,ts:Date.now()}});
  }
  /* faixa sem duração conhecida (link direto): o próprio fim do tocador avisa */
  function ended(d){
    watch();paintNow();
    var m=M6.state.music;
    if(isGM6()&&m&&m.playing&&!isLoop(m)&&srcKey(m)===d.key&&!(m.f&&m.f.d))advance(advSig(m));
  }

  /* ================= acompanha o estado da mesa ================= */
  var listSig='';
  function onState(why){
    var st=M6.state,ts=st.pause&&st.pause.on?st.pause.since:st.music&&st.music.ts;
    /* aparelho com o relógio errado: aprende a diferença quando a mudança chega ao vivo */
    if(why==='remoto'&&!isGM6()&&ts&&lastTs!==null&&ts!==lastTs){var df=Date.now()-ts;if(Math.abs(df)<36e5)skew=Math.abs(df)>3000?df-250:0}
    lastTs=ts||0;
    schedule();
    var s=(st.playlist||[]).map(function(t){return t.f?t.f.k:''}).join()+'|'+(st.music?st.music.tid:'')+'|'+(st.rev>0);
    if(s!==listSig){listSig=s;setTimeout(housekeeping,400)}
  }
  function housekeeping(){
    var st=M6.state,pl=st.playlist||[];
    if(!camp3()||!(st.rev>0))return;
    if(M6.backend==='store'){
      /* tira deste aparelho os arquivos que o Mestre excluiu */
      var ok={};pl.forEach(function(t){if(t.f)ok[ck(t.f.k)]=1});if(st.music&&st.music.f)ok[ck(st.music.f.k)]=1;
      var pre=campId()+'/';
      if(!UP.busy)entries().then(function(l){l.forEach(function(x){if(String(x.k).indexOf(pre)===0&&!ok[x.k])cacheDel(x.k)})});
      if(isGM6())cleanPending();
    }
    prefetch();
  }
  /* adianta o download da música do Intervalo e da próxima faixa (uma de cada vez) */
  function prefetch(){
    if(tabMuted()||M6.backend!=='store')return;
    var st=M6.state,pl=(st.playlist||[]).filter(trackSrc6),want=[];
    var iv=pl.find(function(t){return t.f&&/intervalo|espera|pausa/.test(normTxt(t.moment||''))});if(iv)want.push(iv.f);
    var m=st.music;
    if(m&&m.loop==='all'){var i=pl.findIndex(function(t){return t.id===m.tid});if(i>=0){var n=pl[(i+1)%pl.length];if(n&&n.f)want.push(n.f)}}
    want.reduce(function(p,f){return p.then(function(){return fetchFile(f).catch(function(){})})},Promise.resolve());
  }

  /* ================= envio (só o Mestre) ================= */
  var UP={busy:false,cancel:false,name:'',i:0,n:0,pct:0,err:'',retry:null};
  function usedBytes(){var seen={},s=0;(M6.state.playlist||[]).forEach(function(t){if(t.f&&!seen[t.f.k]){seen[t.f.k]=1;s+=t.f.s||0}});return s}
  function probe(file){
    return new Promise(function(res){
      var a=new Audio(),url=URL.createObjectURL(file),done=false;
      var to=setTimeout(function(){end(null)},8000);
      function end(d){if(done)return;done=true;clearTimeout(to);a.removeAttribute('src');try{a.load()}catch(e){}URL.revokeObjectURL(url);res(d)}
      a.preload='metadata';
      a.onloadedmetadata=function(){
        if(isFinite(a.duration))end(a.duration);
        else{ /* gravações .webm sem duração no cabeçalho: pular para o fim a revela */
          a.ontimeupdate=a.ondurationchange=function(){if(isFinite(a.duration))end(a.duration)};
          try{a.currentTime=1e7}catch(e){end(0)}
          setTimeout(function(){end(0)},2500);
        }
      };
      a.onerror=function(){end(null)};
      a.src=url;
    });
  }
  function check(file){
    var m=/\.([a-z0-9]+)$/i.exec(file.name||''),ext=m?m[1].toLowerCase():'';
    var r={file:file,ext:ext,size:file.size,title:String(file.name||'Faixa').replace(/\.[a-z0-9]+$/i,'').replace(/[_]+/g,' ').trim().slice(0,90)||'Faixa',dur:0,err:''};
    if(!MIME[ext])r.err='formato não aceito (use MP3, OGG, WAV, M4A ou WEBM)';
    else if(!file.size)r.err='arquivo vazio';
    else if(file.size>MAXF)r.err='passa de '+fmtSize(MAXF)+' (tem '+fmtSize(file.size)+'). Converta para MP3 ou OGG: a 128 kbps cabem cerca de 8 minutos';
    if(r.err)return Promise.resolve(r);
    return probe(file).then(function(d){if(d===null)r.err='este navegador não consegue tocar o arquivo';else r.dur=Math.round(d*100)/100;return r});
  }
  function pick(files){
    if(!isGM6())return Promise.resolve();
    var all=Array.prototype.slice.call(files||[]),list=all.slice(0,20),extra=all.length-list.length;
    if(!list.length)return Promise.resolve();
    if(UP.busy){toast('Espere o envio atual terminar.');return Promise.resolve()}
    return stDetect6().then(function(b){
      if(b==='items'){openModal('MÚSICA','Envio de arquivos indisponível','<p>Para guardar áudio, a campanha precisa das tabelas <b>campaign_store</b> e <b>campaign_blobs</b> (arquivo <code>supabase/migrations/tulpa-mesa.sql</code>).</p><p class="sub">Enquanto isso, use os ambientes, a caixinha de música ou um link direto de áudio.</p>','Entendi',closeModal);return}
      return Promise.all(list.map(check)).then(function(items){confirmUp(items,b,extra)});
    }).catch(function(e){toast('Não consegui preparar o envio: '+(e.message||'erro')+'.')});
  }
  function confirmUp(items,backend,extra){
    var used=usedBytes(),sum=0,count=(M6.state.playlist||[]).length;
    items.forEach(function(r){
      if(r.err)return;
      if(used+sum+r.size>MAXT)r.err='passaria do limite de '+fmtSize(MAXT)+' de músicas da campanha (exclua faixas antigas)';
      else if(count>=80)r.err='a playlist já tem 80 faixas';
      else{sum+=r.size;count++}
    });
    var ok=items.filter(function(r){return !r.err});
    var big=ok.some(function(r){return r.size>WARNF});
    var cut=extra?'<div class="notice">Cada envio leva até 20 arquivos: '+(extra===1?'1 ficou':extra+' ficaram')+' de fora. Envie o restante depois.</div>':'';
    var body=cut+'<ul class="mx-files">'+items.map(function(r,i){
      return r.err?'<li class="bad"><b>'+esc(r.file.name)+'</b><span>Não será enviado: '+esc(r.err)+'.</span></li>'
        :'<li><label for="mxT'+i+'">Nome da faixa</label><input id="mxT'+i+'" data-i="'+i+'" maxlength="90" value="'+esc(r.title)+'"><span>'+esc(r.file.name)+' · '+(r.dur?fmtTime(r.dur)+' · ':'')+fmtSize(r.size)+(r.size>WARNF?' · <b>arquivo grande</b>':'')+'</span></li>';
    }).join('')+'</ul>';
    if(ok.length){
      body+='<div class="field"><label for="mxMom">Momento (opcional, vale para todos acima)</label><input id="mxMom" list="mxMoments" maxlength="40" placeholder="Ex.: Combate ou Intervalo"><datalist id="mxMoments">'+MOMENTS6.map(function(x){return '<option value="'+x+'">'}).join('')+'</datalist></div>';
      body+='<div class="notice">'+(backend==='store'
        ?'Vão ocupar cerca de <b>'+fmtSize(sum*4/3)+'</b> no banco da campanha. Músicas guardadas depois do envio: <b>'+fmtSize(used+sum)+'</b> de '+fmtSize(MAXT)+' (o plano gratuito tem 500 MB para tudo).'+(big?' Arquivos grandes demoram para enviar e para cada jogador baixar.':'')
        :'Sem a nuvem, os arquivos ficam <b>só neste aparelho</b>.')+'</div>';
    }
    openModal('MÚSICA',ok.length?'Enviar '+(ok.length===1?'1 faixa':ok.length+' faixas'):'Nada para enviar',body,ok.length?'⬆ Enviar':'Entendi',function(){
      if(!ok.length){closeModal();return}
      var mom=(document.getElementById('mxMom')||{}).value||'';
      document.querySelectorAll('#modalBody .mx-files input[data-i]').forEach(function(i){var r=items[+i.dataset.i];r.title=i.value.trim().slice(0,90)||r.title});
      closeModal();
      upload(ok,mom.trim().slice(0,40));
    });
  }
  /* envios interrompidos (aba fechada no meio): os pedaços órfãos são apagados depois */
  function pendKey(){return 'tulpa_aud_pend_'+campId()}
  function pendList(){try{var l=JSON.parse(localStorage.getItem(pendKey())||'[]');return Array.isArray(l)?l:[]}catch(e){return[]}}
  function pendSave(l){try{localStorage.setItem(pendKey(),JSON.stringify(l.slice(-60)))}catch(e){}}
  function pendSet(k,n,at){var l=pendList().filter(function(x){return x.k!==k});l.push({k:k,n:n,at:at});pendSave(l)}
  function pendDrop(k){pendSave(pendList().filter(function(x){return x.k!==k}))}
  /* arquivos que a mesa SALVA no banco usa (o estado deste aparelho pode estar à frente de uma gravação que falhou) */
  function savedFiles(){
    return stGet6('state').then(function(s){
      var k={};((s&&s.playlist)||[]).forEach(function(t){if(t.f)k[t.f.k]=1});
      if(s&&s.music&&s.music.f)k[s.music.f.k]=1;
      return k;
    });
  }
  function delParts(k,n){
    if(M6.backend!=='store')return Promise.resolve();
    var keys=[];for(var i=0;i<n;i++)keys.push('aud:'+k+':'+i);
    return Promise.resolve(sb().from('campaign_blobs').delete().eq('campaign_id',campId()).in('key',keys)).then(function(r){if(r&&r.error)throw r.error});
  }
  var cleaning=false;
  function cleanPending(){
    if(cleaning||UP.busy||!isGM6()||!(M6.state.rev>0))return;
    var used={};(M6.state.playlist||[]).forEach(function(t){if(t.f)used[t.f.k]=1});
    var old=pendList().filter(function(x){return Date.now()-x.at>30*60000});
    if(!old.length)return;
    cleaning=true;
    var cid=campId();
    savedFiles().then(function(saved){
      return old.reduce(function(p,x){return p.then(function(){
        if(campId()!==cid)return;
        /* enquanto o banco e este aparelho discordarem, nada é apagado nem esquecido */
        if(used[x.k]){if(saved[x.k])pendDrop(x.k);return}
        if(saved[x.k])return;
        return delParts(x.k,x.n).then(function(){pendDrop(x.k)}).catch(function(){});
      })},Promise.resolve());
    }).then(function(){cleaning=false},function(){cleaning=false});
  }
  function readB64(blob){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){var s=String(r.result);ok(s.slice(s.indexOf(',')+1))};r.onerror=function(){no(new Error('não consegui ler o arquivo'))};r.readAsDataURL(blob)})}
  function upError(e){
    var t=String(e&&(e.message||e.code)||e||'erro');
    if(/timeout|57014/i.test(t))return 'o banco demorou demais para gravar';
    if(/row-level|42501|permission/i.test(t))return 'o banco recusou a gravação (só o Mestre da campanha envia)';
    if(/fetch|network|offline/i.test(t))return 'a conexão caiu';
    if(/quota|disk|53100|payload|413/i.test(t))return 'o banco está cheio ou recusou o tamanho';
    return t;
  }
  function upload(items,moment){
    var cid=campId();
    UP.busy=true;UP.cancel=false;UP.err='';UP.retry=null;UP.n=items.length;UP.i=0;
    var queue=items.slice(),sent=0,unsaved=0;
    function stop(){if(UP.cancel)throw new Error('cancelado');if(campId()!==cid)throw new Error('a campanha foi trocada')}
    function one(r){
      var fid='a'+rid()+Math.random().toString(36).slice(2,6),n=Math.ceil(r.size/PART),mime=MIME[r.ext],cloud=M6.backend==='store';
      UP.i=sent+1;UP.name=r.title;UP.pct=0;paintUp(true);
      var i=0;
      function part(){
        stop();
        if(!cloud||i>=n)return Promise.resolve();
        var idx=i++;
        return readB64(r.file.slice(idx*PART,(idx+1)*PART)).then(function(b64){
          return retry(function(){stop();return blobPut6('aud:'+fid+':'+idx,b64,null)},3);
        }).then(function(){UP.pct=Math.round((idx+1)/n*100);pendSet(fid,n,Date.now());paintUp();return part()});
      }
      if(cloud)pendSet(fid,n,Date.now());
      return Promise.resolve().then(part).then(function(){
        stop();
        /* o arquivo já fica guardado neste aparelho: o Mestre não baixa de novo */
        return cachePut(ck(fid,cid),new Blob([r.file],{type:mime}));
      }).then(function(persisted){
        stop();
        if(!cloud&&!persisted)toast('Este navegador não guarda arquivos: a faixa vale só até fechar a aba.');
        var t={id:'t'+rid(),title:r.title,moment:moment,vol:100,f:{k:fid,n:cloud?n:0,s:r.size,m:mime,d:r.dur||0}};
        setState6({playlist:(M6.state.playlist||[]).concat(t)});
        /* a partir daqui a faixa já está na playlist: uma falha na conferência não pode apagar o arquivo */
        return flushState6().then(function(){return cloud&&campId()===cid?savedFiles().catch(function(){return null}):null}).then(function(saved){
          if(!cloud||(saved&&saved[fid]))pendDrop(fid);else unsaved++;
          sent++;
        });
      }).catch(function(e){
        if(cloud)delParts(fid,n).then(function(){pendDrop(fid)}).catch(function(){pendSet(fid,n,0)});
        cacheDel(ck(fid,cid));throw e;
      });
    }
    function next(){
      if(!queue.length)return Promise.resolve();
      return one(queue[0]).then(function(){queue.shift();return next()});
    }
    paintUp(true);
    return next().then(function(){
      UP.busy=false;fx5(unsaved?'error':'confirm');
      toast(unsaved?'🎵 Envio feito, mas não consegui confirmar que a playlist foi salva. Confira a conexão: a próxima mudança na música grava de novo.'
        :sent===1?'🎵 Faixa adicionada à playlist.':'🎵 '+sent+' faixas adicionadas à playlist.');paintUp(true);
    }).catch(function(e){
      UP.busy=false;
      if(e&&e.message==='cancelado'){UP.err='';toast(!sent?'Envio cancelado.':'Envio cancelado. '+(sent===1?'A faixa já enviada continua':'As '+sent+' faixas já enviadas continuam')+' na playlist.')}
      else{
        UP.err='Falha ao enviar "'+UP.name+'": '+upError(e)+'. Nada ficou pela metade.';
        var rest=queue.slice();UP.retry=function(){UP.err='';upload(rest,moment)};
        console.warn('[música] envio',e);fx5('error');toast('🎵 '+UP.err);
      }
      paintUp(true);
    });
  }
  window.addEventListener('beforeunload',function(e){if(UP.busy){e.preventDefault();e.returnValue=''}});

  /* ================= excluir e editar (só o Mestre) ================= */
  function removeTrack(id){
    var t=(M6.state.playlist||[]).find(function(x){return x.id===id});if(!t||!isGM6())return;
    var rest=(M6.state.playlist||[]).filter(function(x){return x.id!==id}),m=M6.state.music;
    var orphan=t.f&&!rest.some(function(x){return x.f&&x.f.k===t.f.k});
    var patch={playlist:rest};if(m&&m.tid===id)patch.music=null;
    setState6(patch);
    if(!orphan)return flushState6();
    var cid=campId(),fid=t.f.k,n=t.f.n||0,cloud=M6.backend==='store';
    /* anotado antes: se algo falhar no meio (rede, aba fechada), o arquivo é apagado depois */
    if(cloud)pendSet(fid,n,0);
    return flushState6().then(function(){
      if(campId()!==cid)return;
      if(!cloud){cacheDel(ck(fid,cid));return}
      return savedFiles().then(function(saved){
        if(saved[fid])throw new Error('a mesa ainda não foi salva sem a faixa');
        cacheDel(ck(fid,cid));
        return delParts(fid,n).then(function(){pendDrop(fid)});
      }).catch(function(e){
        console.warn('[música] excluir',e);toast('Tirei a faixa da playlist, mas o arquivo ainda não saiu do banco. Tento de novo depois.');
      });
    });
  }
  function askRemove(id){
    var t=(M6.state.playlist||[]).find(function(x){return x.id===id});if(!t)return;
    var legacy=!trackSrc6(t);
    openModal('MÚSICA','Excluir "'+(t.title||(legacy?'faixa antiga':trackName6(t)))+'"?',
      '<p>'+(t.f?'O arquivo sai do banco da campanha e dos aparelhos. Para tocar de novo será preciso enviar outra vez.':legacy?'Esta é uma faixa antiga de link de vídeo, que não toca mais. Ela sai da playlist.':'O link sai da playlist.')+'</p>',
      'Excluir faixa',function(){closeModal();removeTrack(id)});
  }
  function patchTrack(id,patch){
    if(!isGM6())return;
    var pl=(M6.state.playlist||[]).map(function(t){return t.id===id?Object.assign({},t,patch):t}),p={playlist:pl},m=M6.state.music;
    if(m&&m.tid===id){var q={};['vol','title','moment'].forEach(function(k){if(k in patch)q[k]=patch[k]});p.music=Object.assign({},m,q)}
    setState6(p);
  }
  function askEdit(id){
    var t=(M6.state.playlist||[]).find(function(x){return x.id===id});if(!t)return;
    openModal('MÚSICA','Editar faixa','<div class="field"><label for="mxEdT">Nome</label><input id="mxEdT" maxlength="90" value="'+esc(t.title||'')+'"></div><div class="field"><label for="mxEdM">Momento</label><input id="mxEdM" list="mxMoments2" maxlength="40" value="'+esc(t.moment||'')+'" placeholder="Ex.: Combate ou Intervalo"><datalist id="mxMoments2">'+MOMENTS6.map(function(x){return '<option value="'+x+'">'}).join('')+'</datalist></div>',
      'Salvar faixa',function(){
        var n=document.getElementById('mxEdT').value.trim().slice(0,90),mo=document.getElementById('mxEdM').value.trim().slice(0,40);
        closeModal();patchTrack(id,{title:n||t.title||'',moment:mo});
      });
  }

  /* ================= aba 🎵 Música ================= */
  var viewSig='',clock=0;
  function paneVisible(){var b=document.getElementById('mesaMusic');return !!(b&&b.getClientRects().length)&&document.visibilityState==='visible'}
  function nowInfo(){
    var st=M6.state,w=wantMusic6(),paused=!!(st.pause&&st.pause.on),m=paused?w:st.music;
    if(m&&!(m.amb||m.synth||trackSrc6(m)))m=null; /* faixa antiga de vídeo: como se não houvesse nada */
    var file=!!(m&&(m.f||m.url)),title=m?(m.synth?(m.wait?'Música de espera':'Caixinha de música'):(m.title||'Música da mesa')):'';
    var state=!m?'Nada tocando':m.playing?(paused?'Intervalo':'Tocando agora'):'Pausada';
    var note='';
    if(tabMuted())note='O áudio está em outra aba. Esta aba fica muda.';
    else if(m&&m.playing&&MU6.blocked)note='O navegador bloqueou o som: toque em "Ativar som".';
    else if(file&&MU6.err&&MU6.err.tid===m.tid)note='⚠ '+MU6.err.msg;
    else if(file&&MU6.load&&MU6.load.tid===m.tid)note='Baixando para este aparelho… '+MU6.load.pct+'%';
    else if(musicMuted6()&&m&&m.playing)note='Mudo neste aparelho.';
    return{m:m,file:file,title:title,state:state,note:note,paused:paused,dur:file?trackDur(m):0};
  }
  function paintNow(){
    var box=document.getElementById('mesaMusic');if(!box)return;
    var i=nowInfo(),set=function(k,v){var e=box.querySelector('[data-mx="'+k+'"]');if(e&&e.textContent!==v)e.textContent=v};
    set('note',i.note);
    var un=box.querySelector('[data-a="unlock"]');if(un)un.hidden=!(i.m&&i.m.playing&&MU6.blocked&&!tabMuted());
    var rt=box.querySelector('[data-a="retry"]');if(rt)rt.hidden=!(i.file&&MU6.err&&MU6.err.tid===i.m.tid);
    if(!i.file)return;
    var pos=i.paused?null:curPos6();
    if(pos!=null&&!i.paused){
      set('pos',fmtTime(pos));
      var r=box.querySelector('[data-k="seek"]');
      if(r&&r.dataset.drag!=='1'){if(i.dur){r.max=Math.ceil(i.dur);r.value=Math.floor(pos);r.setAttribute('aria-valuetext',fmtTime(pos)+' de '+fmtTime(i.dur))}}
      var p=box.querySelector('progress');if(p&&i.dur){p.max=i.dur;p.value=pos}
    }
    set('dur',i.dur?fmtTime(i.dur):'--:--');
  }
  function tick(){if(!paneVisible()){clearInterval(clock);clock=0;return}paintNow()}
  function paintUp(rebuild){
    var el=document.querySelector('#mesaMusic .mx-upst');
    if(rebuild||!el){viewSig='';renderMusic6();return}
    var b=el.querySelector('progress');if(b)b.value=UP.pct;
    var s=el.querySelector('[data-mx="up"]');if(s)s.textContent=upText();
  }
  function upText(){return 'Enviando '+UP.i+' de '+UP.n+': '+UP.name+' ('+UP.pct+'%)'}
  function rowHtml(t,isM,m){
    var cur2=!!(m&&m.tid&&m.tid===t.id),legacy=!trackSrc6(t),nm2=t.title||(legacy?'Faixa antiga':trackName6(t));
    var meta=legacy?'Link de vídeo antigo: não toca mais. Envie o arquivo de áudio.':[t.f&&t.f.d?fmtTime(t.f.d):'',t.f?fmtSize(t.f.s||0):'link direto'].filter(Boolean).join(' · ');
    return '<li class="mx-row'+(cur2?' cur':'')+(legacy?' old':'')+'"'+(cur2?' aria-current="true"':'')+'>'
      +(isM&&!legacy?'<button type="button" class="btn small mx-sq" data-a="play" data-id="'+esc(t.id)+'" data-k="p'+esc(t.id)+'" aria-label="Tocar '+esc(nm2)+'" title="Tocar para a mesa">'+ico('play')+'</button>':'')
      +'<span class="mx-t"><b>'+esc(nm2)+'</b><small>'+esc(meta)+'</small></span>'
      +(isM?'<span class="mx-acts">'+(legacy?'':'<button type="button" class="btn small mx-sq" data-a="edit" data-id="'+esc(t.id)+'" data-k="e'+esc(t.id)+'" aria-label="Editar '+esc(nm2)+'" title="Editar nome e momento">'+ico('edit')+'</button>')
        +'<button type="button" class="btn small mx-sq" data-a="del" data-id="'+esc(t.id)+'" data-k="d'+esc(t.id)+'" aria-label="Excluir '+esc(nm2)+'" title="Excluir da playlist">'+ico('x')+'</button></span>'
        +(legacy?'':'<label class="mx-vol"><span>Volume da faixa <output>'+trackVol6(t)+'%</output></span><input type="range" min="0" max="100" step="5" value="'+trackVol6(t)+'" data-a="tvol" data-id="'+esc(t.id)+'" data-k="v'+esc(t.id)+'" aria-label="Volume da faixa '+esc(nm2)+' para a mesa toda"></label>'):'')
      +'</li>';
  }
  function html(){
    var isM=isGM6(),st=M6.state,pl=st.playlist||[],i=nowInfo(),m=i.m,h='<div class="mx">';
    /* tocando agora */
    h+='<section class="mx-now'+(m&&m.playing?' on':'')+'" aria-label="Tocando agora"><div class="mx-ttl"><small>'+i.state+'</small><b>'+esc(i.title||(isM?'Escolha uma faixa':'Aguardando o Mestre'))+'</b>'+(m&&m.moment?'<span class="pill">'+esc(m.moment)+'</span>':'')+'</div>';
    h+='<p class="mx-note" role="status" data-mx="note">'+esc(i.note)+'</p>';
    h+='<div class="inline"><button type="button" class="btn small primary" data-a="unlock" hidden>▶ Ativar som</button><button type="button" class="btn small" data-a="retry" hidden>↻ Tentar de novo</button></div>';
    if(i.file&&!i.paused){
      h+='<div class="mx-time"><span data-mx="pos">0:00</span>'+(isM&&i.dur?'<input type="range" min="0" max="'+Math.ceil(i.dur)+'" step="1" value="0" data-a="seek" data-k="seek" aria-label="Posição da faixa para a mesa toda">':'<progress max="'+(i.dur||1)+'" value="0" aria-label="Andamento da faixa"></progress>')+'<span data-mx="dur">--:--</span></div>';
    }
    if(isM&&!i.paused){
      var has=pl.some(trackSrc6);
      h+='<div class="mx-ctl" role="group" aria-label="Controles da música">'
        +'<button type="button" class="btn mx-sq" data-a="prev" data-k="prev" aria-label="Faixa anterior" title="Faixa anterior"'+(has?'':' disabled')+'>'+ico('prev')+'</button>'
        +'<button type="button" class="btn primary mx-sq mx-main" data-a="toggle" data-k="toggle" aria-label="'+(m&&m.playing?'Pausar':'Tocar')+'" title="'+(m&&m.playing?'Pausar':'Tocar')+'"'+(m||has?'':' disabled')+'>'+ico(m&&m.playing?'pause':'play')+'</button>'
        +'<button type="button" class="btn mx-sq" data-a="next" data-k="next" aria-label="Próxima faixa" title="Próxima faixa"'+(has?'':' disabled')+'>'+ico('next')+'</button>'
        +'<button type="button" class="btn mx-sq" data-a="stop" data-k="stop" aria-label="Parar" title="Parar"'+(m?'':' disabled')+'>'+ico('stop')+'</button>'
        +'<label class="mx-loop"><span>Repetição</span><select data-a="loop" data-k="loop">'+[['one','Repetir a faixa'],['all','Tocar a lista'],['off','Tocar uma vez']].map(function(o){return '<option value="'+o[0]+'"'+(loopMode6()===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label></div>';
    }
    h+='<div class="mx-dev"><button type="button" class="btn small mx-sq" data-a="mute" data-k="mute" aria-pressed="'+musicMuted6()+'" aria-label="'+(musicMuted6()?'Desmutar a música (só neste aparelho)':'Mutar a música (só neste aparelho)')+'">'+ico(musicMuted6()?'mudo':'som')+'</button><label><span>Seu volume (só neste aparelho)</span><input type="range" min="0" max="100" step="1" value="'+musicVol6()+'" data-a="dev" data-k="dev"></label></div></section>';
    /* envio */
    if(isM){
      h+='<section class="mx-sec mx-up" data-drop><h4>Músicas do seu computador</h4><div class="inline"><button type="button" class="btn primary" data-a="add" data-k="add"'+(UP.busy?' disabled':'')+'>'+ico('up')+' Adicionar arquivos de áudio</button><input type="file" id="mxFile" accept=".mp3,.ogg,.wav,.m4a,.webm,audio/mpeg,audio/ogg,audio/wav,audio/mp4,audio/webm" multiple hidden></div>';
      h+='<p class="sub">MP3, OGG, WAV, M4A ou WEBM, até '+fmtSize(MAXF)+' cada. Guardadas: '+fmtSize(usedBytes())+' de '+fmtSize(MAXT)+'. Também dá para arrastar os arquivos para cá.</p>';
      if(UP.busy)h+='<div class="mx-upst" role="status"><span data-mx="up">'+esc(upText())+'</span><progress max="100" value="'+UP.pct+'" aria-label="Andamento do envio"></progress><button type="button" class="btn small" data-a="cancel" data-k="cancel">Cancelar envio</button></div>';
      else if(UP.err)h+='<div class="mx-upst err" role="alert"><span>'+esc(UP.err)+'</span><div class="inline"><button type="button" class="btn small primary" data-a="again" data-k="again">Tentar enviar de novo</button><button type="button" class="btn small" data-a="dismiss" data-k="dismiss">Dispensar</button></div></div>';
      h+='</section>';
    }
    /* playlist */
    var good=pl.filter(trackSrc6),old=pl.filter(function(t){return !trackSrc6(t)}),groups={};
    good.forEach(function(t){var k=t.moment||'Sem momento';(groups[k]=groups[k]||[]).push(t)});
    h+='<section class="mx-sec"><h4>Playlist da sessão</h4>';
    if(good.length)h+=Object.keys(groups).map(function(k){return '<h5>'+esc(k)+'</h5><ul class="mx-list">'+groups[k].map(function(t){return rowHtml(t,isM,m)}).join('')+'</ul>'}).join('');
    else h+='<p class="sub">'+(isM?'A playlist está vazia. Adicione arquivos de áudio e dê um momento a cada um.':'A playlist ainda está vazia.')+'</p>';
    if(isM&&old.length)h+='<details class="mx-old"><summary>Faixas antigas que não tocam mais ('+old.length+')</summary><ul class="mx-list">'+old.map(function(t){return rowHtml(t,true,m)}).join('')+'</ul></details>';
    h+='</section>';
    if(isM){
      h+='<section class="mx-sec"><h4>Rápidos, sem arquivo</h4><div class="mx-quick">'+(T3.ambient&&T3.ambient.list||[]).map(function(a){var on=!!(m&&m.amb===a[0]&&m.playing);return '<button type="button" class="btn small'+(on?' primary':'')+'" data-a="amb" data-id="'+a[0]+'" data-k="a'+a[0]+'" aria-pressed="'+on+'">'+a[1]+'</button>'}).join('')
        +'<button type="button" class="btn small'+(m&&m.synth&&m.playing&&!i.paused?' primary':'')+'" data-a="box" data-k="box" aria-pressed="'+!!(m&&m.synth&&m.playing&&!i.paused)+'">Caixinha de música</button></div>';
      h+='<p class="sub">Uma faixa com o momento <b>Intervalo</b> toca durante o ⏸ Intervalo; sem ela, toca a caixinha. Você também pode pedir ao Perseus: “toca a música para revelação da sala”.</p></section>';
      h+='<details class="mx-link"><summary>Link direto de áudio (avançado)</summary><form class="mx-form"><div class="field"><label for="mxUrl">Endereço que termina em .mp3, .ogg, .wav, .m4a ou .webm</label><input id="mxUrl" inputmode="url" placeholder="https://…/tema.mp3"></div><div class="field"><label for="mxUrlT">Nome (opcional)</label><input id="mxUrlT" maxlength="90"></div><div class="field"><label for="mxUrlM">Momento</label><input id="mxUrlM" list="mxMoments3" maxlength="40"><datalist id="mxMoments3">'+MOMENTS6.map(function(x){return '<option value="'+x+'">'}).join('')+'</datalist></div><button class="btn small">Adicionar link</button></form><p class="sub">Para arquivos hospedados em outro lugar: não ocupa o banco da campanha, mas depende do servidor continuar no ar.</p></details>';
    }else h+='<p class="sub">O Mestre escolhe a música. Cada faixa é baixada uma vez e fica guardada neste aparelho.</p>';
    return h+'</div>';
  }
  renderMusic6=function(){
    var box=document.getElementById('mesaMusic');if(!box)return;
    var ae=document.activeElement,inside=ae&&box.contains(ae);
    if(inside&&((ae.tagName==='INPUT'&&ae.type!=='range'&&ae.type!=='file')||ae.dataset.drag==='1'))return; /* não apaga o que está sendo digitado ou arrastado */
    var st=M6.state,m=st.music;
    var s=JSON.stringify([campId(),isGM6(),st.playlist,m&&[m.tid,m.amb,m.synth,m.playing,m.moment,m.title],st.pause&&st.pause.on,loopMode6(),UP.busy,UP.err,musicVol6(),!!(m&&trackDur(m)),(T3.ambient&&T3.ambient.list||[]).length]);
    if(s!==viewSig||!box.firstChild){
      viewSig=s;
      var key=inside&&ae.dataset.k,open=[].map.call(box.querySelectorAll('details'),function(d){return d.open?d.className:''});
      box.innerHTML=html();
      open.forEach(function(c){if(c){var d=box.querySelector('details.'+c);if(d)d.open=true}});
      if(key){var f=box.querySelector('[data-k="'+key+'"]');if(f)f.focus({preventScroll:true})}
      bindDrop(box);
    }
    paintNow();
    if(!clock&&paneVisible())clock=setInterval(tick,1000);
  };
  function bindDrop(box){
    var z=box.querySelector('[data-drop]');if(!z)return;
    ['dragenter','dragover'].forEach(function(ev){z.addEventListener(ev,function(e){e.preventDefault();z.classList.add('over')})});
    ['dragleave','drop'].forEach(function(ev){z.addEventListener(ev,function(e){e.preventDefault();if(ev==='drop'||!z.contains(e.relatedTarget))z.classList.remove('over')})});
    z.addEventListener('drop',function(e){if(e.dataTransfer&&e.dataTransfer.files)pick(e.dataTransfer.files)});
  }
  /* arquivo solto fora da área de envio, mas dentro da aba: o navegador abriria o áudio e sairia da mesa */
  ['dragover','drop'].forEach(function(ev){document.addEventListener(ev,function(e){
    var types=e.dataTransfer&&e.dataTransfer.types;
    if(!types||Array.prototype.indexOf.call(types,'Files')<0||!(e.target.closest&&e.target.closest('#mesaMusic'))||e.target.closest('[data-drop]'))return;
    e.preventDefault();
    if(ev==='drop')pick(e.dataTransfer.files);
  })});
  /* um só ouvinte por tipo de evento (a aba é redesenhada, os ouvintes não) */
  function target(e){var t=e.target.closest&&e.target.closest('#mesaMusic [data-a]');return t||null}
  document.addEventListener('click',function(e){
    var b=target(e);if(!b||b.tagName!=='BUTTON')return;
    var a=b.dataset.a,id=b.dataset.id;
    try{if(a!=='mute')actx()}catch(x){}
    if(a==='play')playTrack6(id);
    else if(a==='toggle'){var m=M6.state.music;if(m&&m.playing)pauseMusic6();else if(m&&(m.amb||m.synth||trackSrc6(m)))resumeMusic6();else stepMusic6(1)}
    else if(a==='prev')stepMusic6(-1);else if(a==='next')stepMusic6(1);else if(a==='stop')stopMusic6();
    else if(a==='mute'){muteMusic6();viewSig='';renderMusic6()}
    else if(a==='unlock')unlockMusic6();
    else if(a==='retry'){MU6.err=null;syncMusic6()}
    else if(a==='add')document.getElementById('mxFile').click();
    else if(a==='cancel'){UP.cancel=true;b.disabled=true}
    else if(a==='again'){if(UP.retry)UP.retry()}
    else if(a==='dismiss'){UP.err='';UP.retry=null;viewSig='';renderMusic6();var ad=document.querySelector('#mesaMusic [data-a="add"]');if(ad)ad.focus({preventScroll:true})}
    else if(a==='edit')askEdit(id);else if(a==='del')askRemove(id);
    else if(a==='amb'){var cm=M6.state.music;if(cm&&cm.amb===id&&cm.playing)stopMusic6();else playAmbient6(id)}
    else if(a==='box'){var bm=M6.state.music;if(bm&&bm.synth&&bm.playing)stopMusic6();else playBox6()}
  });
  document.addEventListener('input',function(e){
    var t=target(e);if(!t)return;var a=t.dataset.a;
    if(a==='dev'){t.dataset.drag='1';setVol6(t.value);renderVol6()}
    else if(a==='seek'){t.dataset.drag='1';var s=document.querySelector('#mesaMusic [data-mx="pos"]');if(s)s.textContent=fmtTime(t.value)}
    else if(a==='tvol'){
      t.dataset.drag='1';
      var o=t.parentNode.querySelector('output');if(o)o.textContent=t.value+'%';
      /* o Mestre ouve o ajuste na hora; a mesa recebe quando ele solta */
      if(cur&&cur.m&&cur.m.tid===t.dataset.id){cur.m=Object.assign({},cur.m,{vol:Number(t.value)});setVol(cur)}
    }
  });
  document.addEventListener('change',function(e){
    if(e.target.id==='mxFile'){var f=Array.prototype.slice.call(e.target.files||[]);e.target.value='';pick(f);return}
    var t=target(e);if(!t)return;var a=t.dataset.a;
    delete t.dataset.drag;
    if(a==='seek')seekMusic6(t.value)
    else if(a==='loop')setLoop6(t.value);
    else if(a==='tvol')patchTrack(t.dataset.id,{vol:Number(t.value)});
  });
  document.addEventListener('submit',function(e){
    var f=e.target.closest&&e.target.closest('#mesaMusic .mx-form');if(!f)return;
    e.preventDefault();
    var t=addTrack6(f.querySelector('#mxUrl').value,f.querySelector('#mxUrlT').value,f.querySelector('#mxUrlM').value);
    if(!t){toast('Use o endereço direto de um arquivo de áudio (termina em .mp3, .ogg, .wav, .m4a ou .webm). Páginas de sites de vídeo ou de música não funcionam.');return}
    f.reset();if(document.activeElement)document.activeElement.blur();fx5('confirm');toast('Link adicionado: '+(t.title||'sem nome')+'.');viewSig='';renderMusic6();
  });
  window.addEventListener('tulpa:musicvol',function(){
    var d=document.querySelector('#mesaMusic [data-a="dev"]');if(d&&d!==document.activeElement)d.value=musicVol6();
    var b=document.querySelector('#mesaMusic [data-a="mute"]');
    if(b){var m=musicMuted6();b.setAttribute('aria-pressed',String(m));b.setAttribute('aria-label',m?'Desmutar a música (só neste aparelho)':'Mutar a música (só neste aparelho)');b.innerHTML=ico(m?'mudo':'som')}
    paintNow();
  });

  /* ================= liga o motor ================= */
  function unlock(){
    if(!primed){
      /* no celular cada <audio> precisa de um primeiro play dentro de um toque */
      primed=true;
      decks.forEach(function(d){
        if(d.key||d.a.getAttribute('src'))return;
        d.a.src=SILENT;var p=d.a.play();
        if(p&&p.then)p.then(function(){if(d.a.getAttribute('src')===SILENT){d.a.pause();d.a.removeAttribute('src')}},function(){primed=false;if(d.a.getAttribute('src')===SILENT)d.a.removeAttribute('src')});
      });
    }
    var d=cur;
    if(d&&d.m&&d.m.playing&&d.a.paused){seek(d,expected(d.m,durOf(d)));d.k=1;setVol(d);playDeck(d).then(watch)}
  }
  MU6.eng={
    sync:sync,
    vol:function(){decks.forEach(function(d){if(d.key)setVol(d)})},
    unlock:unlock,
    state:onState,
    pos:function(m){return cur&&!pend&&cur.key===srcKey(m)&&!cur.a.paused?cur.a.currentTime:null},
    stop:function(){token++;pend=null;MU6.load=null;MU6.err=null;skew=0;lastTs=null;listSig='';viewSig='';clearTimeout(adv);UP.cancel=true;UP.err='';decks.forEach(release);watch()}
  };
  T3.musica={
    refresh:function(){viewSig='';syncMusic6();schedule();prefetch();if(M6.tab==='musica')renderMusic6()},
    pick:pick,remove:removeTrack,patch:patchTrack,upload:function(){return UP},
    limits:{file:MAXF,total:MAXT,part:PART,cross:CROSS},
    cache:{get:function(fid){return cacheGet(ck(fid))},keys:function(){return entries().then(function(l){return l.map(function(x){return x.k}).concat(Array.from(mem.keys()))})},persistent:function(){return dbOk}},
    debug:function(){return{cur:cur?{key:cur.key,tid:cur.m&&cur.m.tid,t:cur.a.currentTime,paused:cur.a.paused,vol:cur.a.volume,muted:cur.a.muted,loop:cur.a.loop,k:cur.k}:null,
      decks:decks.map(function(d){return{key:d.key,paused:d.a.paused,vol:d.a.volume,muted:d.a.muted,src:!!d.a.getAttribute('src'),url:d.url}}),pend:pend?pend.key:null,skew:skew,err:MU6.err&&MU6.err.msg,blocked:MU6.blocked}}
  };
})();
