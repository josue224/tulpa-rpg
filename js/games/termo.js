/* ===================================================================
   TULPA · ARCADE · 🔤 TERMO DO VÉU (id: termo)
   Carregado sob demanda pela QUEUE/GAME do js/60d (nunca no index.html).
   IIFE: nenhum nome global. Palavras de 5 letras do português (e do
   universo do RPG); aceita digitar sem acento e mostra com o acento.
   Modos: Clássico (6 tentativas), Sequência Infinita e Duelo (mesa: a
   mesma palavra para todos, o anfitrião sorteia e decide o resultado).
   Sem repetição: os índices já jogados ficam no aparelho (tulpa_termo_<uid>)
   e a fila restante é embaralhada por uma semente também guardada.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcTermo)return;window.__arcTermo=true;
  const WORDS='ábaco abafa abafo abalo abano abate abeto abrem abril abrir abriu abuso acaba acabo acaso acata acena aceno acesa aceso achar ácido acima ações acuar acude acusa adaga adega adeus adiar adora adore adubo afago afeta afins afoga afogo afora agave agita agito agora aguar agudo águia ainda ajuda alado álamo álbum alcar alega aleta algas algoz algum alhos aliar álibi almas altar altas altos alude aluga aluno alvos amado amaga amais amaro amava âmbar ambos amena amiga amigo âmnio amora amplo anais andar anelo anexo anjos anota ânsia antes antro anual anuir anzol aorta apelo apito apoio apura aquém arado arara arcar arcos ardem arder ardeu ardil ardor areia arena armar armas aroma arpão arroz artes asilo aspas assar assim astro atado atara atear ateia ateus atina atira atiro atlas átomo atono atras átrio atriz atroz atual atuar audaz áudio aurea áureo autor avaro aveia avião ávido avisa aviso avoca axila azedo babar bacia bacon bagre baila baita baixa baixo balão balas balde balsa banal banca banco banda bando banha banir banjo barão barba barca barco bares barra barro basta batel bater batia batom beato bebem beber bebes bebia beijo beira belas belos bemol bento berço berro besta betao bicho bicos bilro bingo bioma birra bisar bispo blusa bobos bocal bocas bodes bolas bolha bolor bolsa bolso bomba bonde bônus borda borra bosta botão botar botas braba braço brado brasa brava bravo breca brejo breve brida briga brisa broca bruma bruto bruxa bruxo bucho bulbo bulir bumba burla burro busca busto buzio cabal caber cabos cabra cacar cacau cacho cacos cacto cadas cafes caiba caixa calar calça calda calma calmo calor calos calvo camas campo canal canas canja canoa cansa canto capas capaz capim capuz caqui cardo carga cargo carne caros carpa carro carta casal casar casas casca casco casos caspa casta catar cauda causa cavar cavas ceder cedro cegar cegas cegos celas celta cenas censo cento ceras cerca cerco cerne certa certo cesta cetim chaga chama chamo chapa chata chato chave chefe chega cheio chiar chita choca choco chora choro chuva ciclo cidra cifra cílio cimos cinco cinto cinza circo cisma citar ciúme civil clara claro clava clero clima clube coala cobra cobre cobro cocar cocho cocos cofre coice coisa colar colas colhe colmo comas combe comer comia comum conde cones conta copas copia copos coque coral corar corda cores corja corno coroa coros corpo corre corso corte corvo coser cosmo costa cotas couro couve covas coxas crava credo creem creia creme crena crepe criar crias crime crise cruas cruel cubos cueca cuida cuido cujos culpa culto cumes cunha cunho curar curas curso curto curva curvo custa cutis dadas dados damas damos danar dança dando danos daqui dardo datar datas davam débil decai decor dedos deite deito deixa delas deles delta demos densa denso dente depor deram derme desce desde dessa desse desta deste detem deusa dever deveu diabo dicas dieta digno dique disco disse ditar divas dizem dizer dizia doado dobra dobro doces dogma doido dolar domar donos dopar dores dorso dosar doses dotar dotes douro douta draga drama drena drops duais ducha duelo duplo duque durar duras duros ébano ecoar edema edito educa egito eixos elevo elfos elite elmos email emana emite emulo enche encho enfia enfim enjoo entao entra entre envia envio épico época equal ermos errar erros ervas esqui estar estas estes estio estou etapa ética etnia evita evoca exala exame exato exibe exige exila êxito êxodo expor extra facao facas facho fácil fadas faina faixa falar falas falha falsa falso falta fardo faria farol farta farto fases fasto fatal fatia fatos fauna favor favos fazer fecha fecho feira feita feito feixe feliz fenda fênix feras feria ferir feriu feroz ferro festa fetos feudo fiapo fibra ficam ficar ficha ficou fidéu fieis figos filas filha filho filme final finda findo finge finja finos firma firme fisco fitas fixar fixas flama flash flora fluir flume fluxo fobia focar focos fofos fogão fogos folga folha folia fomos fonte foram força force forem fores forja forma forno forro forte fórum fosco fossa fosse fosso fotos fraca fraco frade frase freio frete frias frios frota fruta fruto fugas fugir fugiu fulge fumar fumos fundo funil furar fúria furor furos fusão fuste fútil fuzil gabar gaita gajos galgo galho galos gamas ganha ganho ganso garfo garoa garra gasta gaste gasto gatos geada gelar gêmeo gemer gênio gente geral gerar germe gerou gesso gesto ginga girar giria girou globo glote gnomo godos goela goles golfo golpe gomas gorda gordo gorro gosto gotas graça grade grafo grama grana grata grato graus grave graxa grife grilo gripe grito gruas grude grupo gruta guaxe guiar guias guisa guizo hábil haras harpa haste haver havia hedor herói herva hiato hidra hiena hifen hinos homem honra horas horda horto hotel humor ícone ideal ideia ídolo idoso ígnea igual ilhas ilude imaos impor imune inato indio insto irado irmão irmas isola itens jacas jarro jatos jaula jazer jegue jeito jejum jibia jipes jogam jogar jogos jogou joias jorra jorro jovem jubas judeu juízo julga julho junco junho junta junto jurar juras juros jurou justa justo kiwis labor lacos lacre ladao lados ladra ladro lagar lagoa lagos laico lajes lamas lambe lamer lampa lance lápis lapso laque larga largo larva lasca laser lasso latao latas latim laudo lavar lavra lavro lazer leais lebre legal legua leigo leira leite leito lemes lemos lenco lenda lente lento leões leque lerdo lesão lesma letal letra levar levei leves levou liame libra libre lição lidar lidas líder ligar lilas limão limbo limpa limpo lince linda lindo linha linho liras lírio lisos lista lítio litro livre livro lixar lixos lobos local locar lodos logar logos logro loira loiro lomba lombo longa longe longo lorde lotar lotes lotos louro lousa lucra lucro lugar lutar lutas luvas luzes luzir macas macho macia macio madre mafia magas magia mágoa magos magro maior major malha malta mamãe mamar mamas mande mando manga mania manso manta manto mapas marca marco marea mares marmo massa matar matas mates matiz matos médio medir medos meias meiga meigo meios melão melar melro memes menos mensa menta mente mercê merda mesas meses mesmo metal metas meter metro mexer micro mídia milho mimar minas minha miolo mirar miras missa mista misto mitos mocas mocho modal modas modos moeda mofar mofos moita molas molde molho monge monta monte monto moral morar morde morno morro morta morte morto mosca mosto motel motim motor motos mouro móvel movem mover mudar mudei mudos mudou muito mulas multa mumia mundo munir murar muros murro musas museu musgo mutua mutuo nabos nação nácar nadar nadas nadou nafta naipe namor nariz narra nasal nasce natal natas naval naves navio necio negar negra negro nenem nervo nesse nesta neste nevar névoa nicho ninfa ninho nisso nobel nobre noção nódoa nodos noite noiva noivo nomes nonos norma norte nosso notar notas novas novel novos nozes nublo nulas nulos numen nunca nuvem obeso óbolo obrar obras obter óbvio ocaso ocupa ocupo odiar odres oeste ofego olhar olhei olhos olhou oliva ombro omega omite ondas ontem opaca opaco opção opera optar orais orbes orcos ordem órfão órgão orgia orlar ornar ossos ostra ótimo ouros ousar outra outro ouvem ouvia ouvir ovais oxala óxido ozono pacas pacto padre pagar pagas pagos pagou paina paiol pairo pajem palco palha pálio palma palmo pampa panda panos papai papel parar parca parco pardo pares parou parte parto passa passo pasta pasto patas pátio patos pausa pavão pavio pavor pecar pecas pedal pedem pedir pediu pedra pegar pegou peito peixe pelar pelas pelos penas pensa penso pente perda perde perdi perna perto pesam pesar pesca pesos pesou peste piada piano picar piche picos pilar pilha pinho pinos pinta pinto pipas pique pires pisar pisou pista pitao pivos plaga plano plebe plena pleno pluma pneus pobre poção podem poder podia podre poema poeta polar pólen polia polos polpa polvo pomar pomba pombo pompa ponha ponta ponte ponto porão porca porco porém porta porte porto posar posse posso posto pouca pouco poupa pousa pouso povos prado praga praia prata prato prazo prece preço prega prego presa preso preta preto prime primo prosa prova puder pudim púgil pular pulga pulou pulso punho punir pupas purga puros puxar puxou quais quase queda quero quica quilo quina quota quote rabos racha radar radio raios raiva ralar ramal ramos rampa ranho rapaz rapto raras raros rasga rasgo rasos ratar ratos razão reage reais reata recém recua redes redor refaz refém regar regra reina reino reler reles remar remem remos renda rente repor resta resto retas retem reter retro reune reves rezar rezas rifas rigor rimar rimas rimou rinha riram risco risos ritmo ritos rival rixas robos rocha rodar rodas rogar rolar rolas rolha rolos rombo rosas rosca rosna rosto rotas rotor rotos roubo rouca rouco roupa roxas roxos rubro rugas rugir ruído ruína ruins ruiva ruivo rumar rumor rumos runas rural sabão sabem saber sabia sábio sabor sabre sacar sacia sacos sacra sacro sadia sadio safra sagaz saiam saias saiba saida saíra salão salas saldo salmo salsa salto salva salvo sanar santo sapão sapos saque sarar sarda sarna sarro saúde secar secas secos sedar sedas sedes segar segue segui seiva sejam selar selas selos selva sendo senha senis senso senta sente serão serem seres seria sério serra serve servo sesta setas sexta sexto sigla signo silos silva sinal sinos sinto sirva sítio sobem sobra sobre socio socos sofas sofre sogra sogro solar solda soldo solos solto somar somos sonda sonha sonho sonos sonsa sopas sopro sorri sorte sorva sótão sovar suave subia subir sucos sugar sujar sujas sujos sulco sumir super supor surdo susto sutil tábua tabus tacar tacos taipa talao talar talco talha talos tampa tanga tango tanto tapar tapas tarda tarde tardo tarja tarot tatos taxas tecer tecla tédio teias telão telas telha temas temem temer temor tempo tenaz tenda tenho tenro tense tenso tenta tente tenue terao terça terem terno terra terso testa teste tetos tetra texto tiara tidos tigre tinha tinta tipos tiram tiras tiros tirou titas tiver toada tocar tocha tocou todas todos toldo tolos tomar tomba tombo tonel tonta tonto topar topos toque torce torna torno toros torra torre tosca tosco tosse total totem touro trago traje trama trapo trata trato trave treco trela treva trevo tribo trigo tripa troca troco trono tropa trote trufa trupe tubos tufão tulpa tumba tumor túnel tupis turba turco turma turno turva turvo tutor ufano uivar ultra umbra undas ungir unhas união única único unida unido untar urbes urdir urgir urros usado usava usina usual usura uteis útero vacas vagão vagar vagas vagem vagos vaiar vaias valas valem valer vales valeu valha valia valor valsa vamos vapor varal varao varas varre vasos vasta vasto vazar vazia vazio veado veias veiga veios velar velas velha velho veloz venal vence venda vendo venha venta vento verão verba verbo verde veria verme verso vesgo vespa vesti vetar vetor vexar vezes viado viaja viajo vício vidas vídeo vidro vigas vigia vigor vilão vilas vinho vinte viola viral virão virar virei virou vírus visão visar visco visgo vista vital viúva vivaz vivem viver vivia vivos vizir voava vocal vocar voila volta volto vomir vossa votar votos votou vozes vulgo vulto xampu xaxim xeque xerox zanga zebra zelar zelos zerar zeros zinco zonas zumbi zunir zurro'.split(' ');
  const strip=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');
  /* palavras do universo do Tulpa e da D.S.I. (Termo do Tulpa e Desafio do Dia) */
  const TEMA='tulpa vigia selos magia fenda vazio culto ritos pacto runas medos mente sonho vulto sinal ruído fitas caixa aviso rádio mapas pista almas ossos corvo gatos miado lenda bruxa feras grito susto névoa lacre chave porta porão cinza brasa chama noite prata pedra cetro manto adaga lança poção ervas vidro laudo sinos velas altar prece clero monge santo dogma ídolo totem mitos seita carta pulso sombra trevo choro abalo tomos véus espio ecoar'.split(' ').filter(w=>strip(w).length===5);
  const KEYS=WORDS.map(strip),SET=new Map(KEYS.map((k,i)=>[k,i]));
  /* o que faltar no banco entra no fim, sem mudar os índices antigos */
  TEMA.forEach(w=>{const k=strip(w);if(!SET.has(k)){SET.set(k,WORDS.length);WORDS.push(w);KEYS.push(k)}});
  const TI=TEMA.map(w=>SET.get(strip(w))).filter((v,i,l)=>l.indexOf(v)===i);
  const N=WORDS.length,W=480,H=640,ROWS=6,TAU=Math.PI*2;
  const EL={verdade:{c:'#e8b83c',g:'👁'},ilusao:{c:'#c056d6',g:'🌀'},inex:{c:'#6b4fa0',g:'◐'}};
  const THEME={
    hc:{ok:'#3f9142',pos:'#b89b1f',no:'#4a4a56',mk:['✓','↔','×'],name:'Alto contraste'},
    el:{ok:'#c9972a',pos:'#a63dbd',no:'#5a3f8a',mk:[EL.verdade.g,EL.ilusao.g,EL.inex.g],name:'Elementos'}
  };
  const mb=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  /* ---------- fila sem repetição (por aparelho e pessoa) ---------- */
  const SK=()=>'tulpa_termo_'+(uid3()||'anon');
  function store(){let o={};try{o=JSON.parse(localStorage.getItem(SK())||'{}')||{}}catch(e){}
    o.p=Array.isArray(o.p)?o.p.filter(i=>Number.isInteger(i)&&i>=0&&i<N):[];o.sq=(o.sq>>>0)||((Math.random()*2**31)>>>0);return o}
  function save(o){try{localStorage.setItem(SK(),JSON.stringify(o))}catch(e){}}
  function nextIndex(){
    const o=store();let used=new Set(o.p);
    if(used.size>=N){o.p=[];o.sq=(o.sq+1)>>>0;used=new Set()}
    const rest=[];for(let i=0;i<N;i++)if(!used.has(i))rest.push(i);
    const r=mb(o.sq^(o.p.length*7919));for(let i=rest.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]]}
    const idx=rest[0];o.p.push(idx);save(o);return idx}
  /* fila própria do Termo do Tulpa, também sem repetir */
  function nextTema(){const o=store();let used=new Set(Array.isArray(o.tp)?o.tp:[]);if(used.size>=TI.length){used=new Set()}
    const rest=TI.filter(i=>!used.has(i)),idx=rest[Math.floor(Math.random()*rest.length)];used.add(idx);o.tp=[...used];save(o);return idx}
  /* a palavra do dia é a mesma em todo aparelho */
  const hoje=()=>typeof day30==='function'?day30():new Date().toISOString().slice(0,10);
  const diaIdx=d=>{let h=2166136261;for(const ch of 'termo'+(d||hoje())){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return TI[(h>>>0)%TI.length]};
  function markPlayed(i){const o=store();if(!o.p.includes(i)){o.p.push(i);save(o)}}
  const left=()=>N-store().p.length;
  /* ---------- avaliação (letras repetidas tratadas como no Termo) ---------- */
  function rate(g,a){const r=[2,2,2,2,2],c={};
    for(let i=0;i<5;i++){if(g[i]===a[i])r[i]=0;else c[a[i]]=(c[a[i]]||0)+1}
    for(let i=0;i<5;i++)if(r[i]!==0&&c[g[i]]>0){r[i]=1;c[g[i]]--}
    return r}
  /* ---------- conquistas ---------- */
  const pg=()=>prog38().te||{};
  const NEW=[
    ['te_verdade','👁️','Palavra Certeira','Descubra a palavra em até 2 tentativas.',1],
    ['te_ilusao','🌀','Ilusão Desfeita','Acerte 5 palavras seguidas na Sequência Infinita.'],
    ['te_fe','🕯️','Fé nas Letras','Termine 10 palavras certas, em qualquer modo.'],
    ['te_duelo','⚔️','Língua Afiada','Vença um Duelo do Termo do Véu.']];
  NEW.forEach(([id,ico,n,d,secret])=>{ACH[id]={ico,n,d,...(secret?{secret:true}:{})};REW20[id]=secret?50:30});
  Object.assign(PROG20,{te_ilusao:()=>[Math.min(5,pg().best||0),5],te_fe:()=>[Math.min(10,pg().wins||0),10],te_verdade:()=>[pg().te_verdade?1:0,1],te_duelo:()=>[pg().te_duelo?1:0,1]});
  const tally=f=>progPut38(q=>{q.te=q.te||{};f(q.te)});

  function termo(C){
    const MS=window.T3?.mesasArte?.cria('termo')||null,som=(a,b)=>{if(!MS?.evento(a))window.GFX60.som(a,b)};
    const o=C.room.opt||{},duel=C.net,mode=duel?'duel':(['inf','tema','dia'].includes(o.m)?o.m:'cls'),tm=THEME[o.t]?o.t:'hc',T=THEME[tm];
    const GX=window.GFX60;GX&&GX.skin&&GX.skin({acc:'#e8b83c'});
    const S={mode,idx:-1,key:'',disp:'',rows:[],pat:[],cur:'',kb:{},over:false,won:false,streak:0,best:0,msg:'',msgT:0,shake:0,flip:{r:-1,t:0},t:0,tries:0,words:0,
      P:{},wait:duel&&!C.host,done:false,rw:null,tEnd:0,solvedAt:0};
    const me=C.me,info=u=>C.players.find(p=>p.u===u)||{n:'?',c:0};
    const note=(t,ms)=>{S.msg=t;S.msgT=performance.now()+(ms||1800)};
    function setWord(i){S.idx=i;S.key=KEYS[i];S.disp=WORDS[i];S.rows=[];S.pat=[];S.cur='';S.kb={};S.over=false;S.won=false;S.wait=false;S.t=0;S.solvedAt=0;markPlayed(i)}
    const dia=hoje();
    if(!duel||C.host){setWord(mode==='dia'?diaIdx(dia):mode==='tema'?nextTema():nextIndex())}
    /* o prêmio do dia vale só na primeira tentativa de cada data */
    const diaPago=()=>store().dd===dia;let diaVale=mode==='dia'&&!diaPago();
    if(mode==='dia'&&!diaVale)setTimeout(()=>note('Você já jogou a palavra de hoje: esta partida não paga Óbolos.',3600),600);
    if(duel){S.tEnd=C.t0+4*60000}
    const bcast=()=>{if(C.net&&C.host)C.send('tstate',{k:'board',i:S.idx,P:S.P,end:S.tEnd})};
    function report(){ /* convidado e anfitrião guardam o próprio quadro */
      const rec={n:S.rows.length,ok:S.won,done:S.over,pat:S.pat.join('|'),t:S.solvedAt};S.P[me]=rec;
      if(C.net){if(C.host)bcast();else C.send('tmove',{k:'prog',...rec})}}
    function finishDuel(reason){
      if(S.done||!C.host)return;S.done=true;
      const rows=C.players.map(p=>{const r=S.P[p.u]||{n:0,ok:false,t:0};return{u:p.u,n:p.n,c:p.c,s:r.ok?Math.max(10,(7-r.n)*100-Math.floor((r.t||0)/1000)):0,w:false,_ok:r.ok,_n:r.n,_t:r.t||0}});
      rows.sort((a,b)=>b.s-a.s||a._t-b._t);const top=rows[0];if(top&&top._ok)top.w=true;
      const clean=rows.map(({_ok,_n,_t,...r})=>r);
      S.over=true;S.rw={ob:Math.round((top&&top.u===me?24:8)*gdMul38(C.gd)),why:'Duelo do Termo'};
      C.finish({title:top&&top._ok?`🔤 ${top.n} descobriu "${S.disp.toUpperCase()}"!`:`🔤 Ninguém descobriu: era "${S.disp.toUpperCase()}"`,rows:clean,unit:'pts',html:`<p>A palavra era <b>${esc(S.disp.toUpperCase())}</b> (${reason}).</p>`});
      if(top&&top.u===me)C.achieve?.('te_duelo')}
    function submit(){
      if(S.over||S.wait||performance.now()<S.flip.t)return;
      if(S.cur.length<5){note('Só 5 letras.');S.shake=performance.now();som('ui_erro','error');return}
      const k=strip(S.cur);
      if(!SET.has(k)){note('Palavra desconhecida.');S.shake=performance.now();som('ui_erro','error');return}
      if(S.rows.includes(k)){note('Você já tentou essa.');S.shake=performance.now();som('ui_erro','error');return}
      if(mode==='dia'&&diaVale){const st=store();st.dd=dia;save(st)}
      const r=rate(k,S.key);S.rows.push(k);S.pat.push(r.join(''));S.cur='';
      S.flip={r:S.rows.length-1,t:performance.now()+5*130+250};
      for(let i=0;i<5;i++){const c=k[i],cur=S.kb[c];if(cur===undefined||r[i]<cur)S.kb[c]=r[i]}
      fx5('click');
      if(k===S.key){S.won=true;S.over=true;S.solvedAt=mgNow()-C.t0;fx5('mgWin');
        tally(q=>{q.wins=(q.wins||0)+1;if(S.rows.length<=2)q.te_verdade=1;if(S.mode==='inf'){S.streak++;q.best=Math.max(q.best||0,S.streak)}});
        if(S.rows.length<=2)C.achieve?.('te_verdade');if(S.mode==='inf'&&S.streak>=5)C.achieve?.('te_ilusao');
        if((pg().wins||0)>=10)C.achieve?.('te_fe');
        C.say?.(S.rows.length===1?'Miau?! De primeira?':'Palavra certa. Quase me impressionou.',false);
        report();endCheck()}
      else if(S.rows.length>=ROWS){S.over=true;S.won=false;fx5('mgLose');if(S.mode==='inf'){S.best=Math.max(S.best,S.streak)}report();endCheck()}
      else report();
    }
    function endCheck(){
      if(duel){if(C.host){const all=C.players.every(p=>S.P[p.u]&&S.P[p.u].done);const win=Object.values(S.P).some(r=>r.ok);if(all||win)setTimeout(()=>finishDuel(all?'todos terminaram':'primeiro acerto'),900)}return}
      if(S.mode==='inf'&&S.won){S.t=performance.now()+1500;S.advance=true;return}
      mgLater(()=>{if(S.done)return;S.done=true;
        const solved=S.won,sc=S.mode==='inf'?S.streak:(solved?(7-S.rows.length)*100:0);
        S.rw={ob:S.mode==='dia'?(diaVale?(solved?30+(7-S.rows.length)*5:5):0):Math.round((solved?8+(7-S.rows.length)*3:2)*gdMul38(C.gd)*(S.mode==='inf'?1+S.streak*.2:1)),why:S.mode==='inf'?`sequência de ${S.streak}`:S.mode==='dia'?'Desafio do Dia':S.mode==='tema'?'Termo do Tulpa':'Termo do Véu'};
        if(solved&&GX&&GX.celebrate)GX.celebrate(W/2,200,{col:'#8bf0a8'});
        C.finish({title:S.mode==='inf'?`🔤 Sequência de ${S.streak} palavra${S.streak===1?'':'s'}`:solved?`🔤 Descobriu em ${S.rows.length} tentativa${S.rows.length>1?'s':''}!`:`🔤 Era "${S.disp.toUpperCase()}"`,
          rows:[{u:me,n:info(me).n,c:info(me).c,s:sc,w:solved}],unit:S.mode==='inf'?'seguidas':'pts',html:`<p>A palavra era <b>${esc(S.disp.toUpperCase())}</b>.</p>`})},S.mode==='inf'||!S.won?1400:1700);
    }
    function typeKey(ch){if(S.over||S.wait)return;if(ch==='⌫'){S.cur=S.cur.slice(0,-1);return}if(ch==='↵'){submit();return}if(S.cur.length<5&&/^[a-z]$/.test(ch)){S.cur+=ch;som('jg_tecla','click')}}
    const LAY=['qwertyuiop','asdfghjkl','↵zxcvbnm⌫'];
    const KB=[];{LAY.forEach((row,ri)=>{const ks=[...row],ws=ks.map(c=>c==='↵'||c==='⌫'?62:40),tot=ws.reduce((a,b)=>a+b,0)+(ks.length-1)*5;let x=(W-tot)/2;
      ks.forEach((c,i)=>{KB.push({c,x,y:468+ri*55,w:ws[i],h:50});x+=ws[i]+5})})}
    const TX=84,TY=62,TS=56,TG=8;
    const tileX=i=>TX+i*(TS+TG),tileY=r=>TY+r*(TS+TG);
    return{
      g60intro:{title:'Termo do Véu',sub:duel?'Duelo: a mesma palavra para todos':S.mode==='inf'?'Sequência Infinita':'6 tentativas',acc:'#e8b83c'},
      state:()=>S,reward:()=>S.rw,
      next(){return C.net?null:{opt:{m:S.mode==='dia'?'cls':S.mode,t:tm},label:S.mode==='inf'?'Nova sequência':'Nova palavra'}},
      key(code,down){if(!down)return;
        if(code==='Enter'||code==='NumpadEnter')typeKey('↵');else if(code==='Backspace')typeKey('⌫');else{const m=/^Key([A-Z])$/.exec(code);if(m)typeKey(m[1].toLowerCase())}},
      ptr(t,x,y){if(t!=='down')return;const k=KB.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);if(k)typeKey(k.c)},
      step(dt){
        S.tick=(S.tick||0)+dt;
        if(S.advance&&performance.now()>S.t){S.advance=false;setWord(nextIndex());report()}
        if(duel){
          if(C.host){S.sync=(S.sync||0)+dt;if(S.sync>2&&!S.done){S.sync=0;bcast()}
            if(!S.done&&mgNow()>S.tEnd&&mgNow()>C.t0)finishDuel('tempo esgotado')}
          else if(S.wait&&!S.ask){S.ask=1}
        }
        const left=duel?Math.max(0,Math.ceil((S.tEnd-mgNow())/1000)):0;
        const chips=[{icon:'brilho',label:'Modo',value:duel?'Duelo':{inf:'Sequência',tema:'Tulpa',dia:'Do Dia'}[S.mode]||'Clássico'},
          {icon:'olho',label:'Tentativa',value:`${Math.min(ROWS,S.rows.length+(S.over?0:1))}/${ROWS}`}];
        if(S.mode==='inf')chips.push({icon:'chama',label:'Seguidas',value:S.streak});
        if(duel)chips.push({icon:'relogio',label:'Tempo',value:Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),tone:left<30?'warn':null});
        chips.push({icon:'estrela',label:'Palavras novas',value:String(Math.max(0,N-store().p.length))});
        C.hud(GX.chips(chips));
      },
      msg(p){
        if(!duel)return;
        if(C.host&&p.t==='tmove'&&p.k==='prog'&&C.players.some(q=>q.u===p.from)){
          S.P[p.from]={n:Math.min(ROWS,p.n|0),ok:!!p.ok,done:!!p.done,pat:String(p.pat||'').slice(0,40).replace(/[^0-9|]/g,''),t:Math.max(0,Number(p.t)||0)};bcast();endCheck()}
        if(!C.host&&p.t==='tstate'&&p.k==='board'&&p.from===C.room.host){
          if(Number.isInteger(p.i)&&p.i>=0&&p.i<N&&p.i!==S.idx){setWord(p.i)}
          S.tEnd=Number(p.end)||S.tEnd;
          if(p.P&&typeof p.P==='object')for(const u in p.P){if(u!==me)S.P[u]=p.P[u]}}
      },
      left(u){if(duel&&C.host&&!S.done){C.players=C.players.filter(p=>p.u!==u);delete S.P[u];if(C.players.length<2)finishDuel('adversário saiu');else endCheck()}},
      draw(x){
        const now=performance.now(),red=GX.reduced&&GX.reduced();
        const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#17112b');bg.addColorStop(1,'#0c0a18');x.fillStyle=bg;x.fillRect(0,0,W,H);
        MS?.cobre(x,'veu',0,0,W,H);GX.glow(x,W/2,200,260,'#e8b83c',.07);
        if(S.wait){GX.hud.text(x,'Sincronizando a palavra do duelo…',W/2,H/2,{size:18,al:'center',col:'#f4ead6'});return}
        /* tabuleiro */
        for(let r=0;r<ROWS;r++){
          const filled=r<S.rows.length,isCur=r===S.rows.length&&!S.over,sh=isCur&&now-S.shake<320&&!red?Math.sin((now-S.shake)/22)*6:0;
          for(let i=0;i<5;i++){
            let X=tileX(i)+sh,Y=tileY(r),ch='',fill='rgba(255,255,255,.06)',stroke='rgba(255,255,255,.28)',mk='';
            if(filled){ch=WORDS[SET.get(S.rows[r])][i]||S.rows[r][i];const st=+S.pat[r][i];
              let rv=1;if(r===S.flip.r&&!red){const k=(now-(S.flip.t-5*130-250)-i*130)/250;rv=k<0?0:k>1?1:k}
              const showCol=rv>=.5||r!==S.flip.r;
              fill=showCol?[T.ok,T.pos,T.no][st]:'rgba(255,255,255,.06)';stroke=showCol?'rgba(0,0,0,.35)':stroke;mk=showCol?T.mk[st]:'';
              const sc=r===S.flip.r&&!red?Math.abs(Math.cos(Math.min(1,Math.max(0,rv))*Math.PI)):1;
              x.save();x.translate(X+TS/2,Y+TS/2);x.scale(1,Math.max(.05,sc));x.translate(-TS/2,-TS/2);
              x.fillStyle=fill;rr21(x,0,0,TS,TS,8);x.fill();x.strokeStyle=stroke;x.lineWidth=2;x.stroke();
              x.fillStyle='#fff';x.font='800 30px "IBM Plex Sans",system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(ch.toUpperCase(),TS/2,TS/2+2);
              if(mk){x.font='700 13px system-ui,"Segoe UI Emoji"';x.textAlign='right';x.textBaseline='top';x.fillStyle='rgba(255,255,255,.92)';x.fillText(mk,TS-4,3)}
              x.restore();continue}
            if(isCur&&i<S.cur.length){ch=S.cur[i];stroke='#e8b83c'}else if(isCur&&i===S.cur.length)stroke='rgba(232,184,60,.8)';
            x.fillStyle=fill;rr21(x,X,Y,TS,TS,8);x.fill();x.strokeStyle=stroke;x.lineWidth=isCur?2.5:1.5;x.stroke();
            if(ch){x.fillStyle='#f4ead6';x.font='800 30px "IBM Plex Sans",system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(ch.toUpperCase(),X+TS/2,Y+TS/2+2)}
          }}
        /* mensagem e fim */
        if(now<S.msgT)GX.hud.text(x,S.msg,W/2,40,{size:16,al:'center',col:'#ffd36b',max:W-40});
        else if(S.over)GX.hud.text(x,S.won?'✨ Certo! '+S.disp.toUpperCase():'A palavra era '+S.disp.toUpperCase(),W/2,40,{size:18,al:'center',col:S.won?'#8bf0a8':'#ff9a8a',max:W-40});
        else GX.hud.text(x,duel?'Duelo do Termo do Véu':'Descubra a palavra de 5 letras',W/2,40,{size:15,al:'center',col:'#cbbfe0',max:W-40});
        /* adversários do duelo: só as cores */
        if(duel){let k=0;C.players.forEach(p=>{if(p.u===me)return;const r=S.P[p.u];const X=8,Y=70+k*86;if(k>3)return;k++;
          x.fillStyle='rgba(255,255,255,.08)';rr21(x,X,Y,70,78,6);x.fill();GX.hud.text(x,p.n,X+35,Y+9,{size:10,al:'center',col:'#cbbfe0',max:64});
          const pats=r&&r.pat?r.pat.split('|').filter(Boolean):[];
          for(let a=0;a<6;a++)for(let b=0;b<5;b++){const st=pats[a]?+pats[a][b]:null;x.fillStyle=st==null?'rgba(255,255,255,.1)':[T.ok,T.pos,T.no][st];x.fillRect(X+8+b*11,Y+18+a*9.5,9,7.5)}})}
        /* teclado virtual */
        KB.forEach(b=>{const st=S.kb[b.c];const col=st===undefined?'rgba(255,255,255,.16)':[T.ok,T.pos,T.no][st];
          x.fillStyle=col;rr21(x,b.x,b.y,b.w,b.h,7);x.fill();x.fillStyle='#fff';x.font=(b.w>50?'700 17px':'700 19px')+' "IBM Plex Sans",system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(b.c==='↵'?'ENTER':b.c==='⌫'?'⌫':b.c.toUpperCase(),b.x+b.w/2,b.y+b.h/2+1);
          if(st!==undefined){x.font='700 10px system-ui,"Segoe UI Emoji"';x.textAlign='right';x.textBaseline='top';x.fillText(T.mk[st],b.x+b.w-3,b.y+2)}});
      }
    };
  }
  T3.termoVeu={rate,words:WORDS,norm:strip,N};
  defineArcadeGame('termo',{name:'Termo do Véu',short:'Termo',ico:'🔤',status:'ready',make:termo,modes:['solo','mesa'],max:6,rec:true,unit:'pts',W,H,pad:'',
    solo:'🎯 Clássico ou Sequência',
    desc:`Descubra a palavra de 5 letras em 6 tentativas. Mais de ${Math.floor(N/100)*100} palavras, nunca repetidas até acabarem; Sequência Infinita e Duelo.`,
    rule:'Verde (ou Verdade 👁) = letra no lugar certo · Amarelo (ou Ilusão 🌀) = a letra existe, em outro lugar · Cinza (ou Inexistência ◐) = a letra não existe. No Duelo todos recebem a mesma palavra e vence quem acertar com menos tentativas.',
    keys:'Digite as letras (sem acento) · Enter confirma · Backspace apaga',touch:'Toque no teclado da tela',
    setup:{
      def:()=>({m:'cls',t:'hc'}),
      intro:o=>o._m==='mesa'?'Todos recebem a mesma palavra. Vence quem acertar com menos tentativas (e mais rápido).':'Escolha o modo. A palavra nunca se repete até todas terem saído.',
      fields:o=>[...(o._m==='mesa'?[]:[{k:'m',l:'Modo',opts:[{v:'cls',n:'Clássico',ico:'🔤',d:'Uma palavra, 6 tentativas.'},{v:'dia',n:'Desafio do Dia',ico:'📅',d:'A mesma palavra para todos hoje. Paga Óbolos uma vez.'},{v:'tema',n:'Termo do Tulpa',ico:'👁',d:'Só palavras do universo da D.S.I. e do Véu.'},{v:'inf',n:'Sequência Infinita',ico:'♾️',d:'Acerte palavras seguidas até errar uma.'}]}]),
        {k:'t',l:'Cores do teclado',opts:[{v:'hc',n:'Alto contraste',ico:'🟩',d:'Verde, amarelo e cinza.'},{v:'el',n:'Elementos',ico:'👁',d:'Verdade, Ilusão e Inexistência.'}]}],
      fix:o=>{if(!['cls','inf','tema','dia'].includes(o.m)||o._m==='mesa')o.m='cls';if(!THEME[o.t])o.t='hc'},
      sum:()=>`Restam ${left()} palavras novas neste aparelho.`}});
  console.info('[Tulpa] Termo do Véu carregado ('+N+' palavras)');
})();
