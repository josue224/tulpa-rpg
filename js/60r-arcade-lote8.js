/* ===================================================================
   TULPA · ARCADE · LOTE 8 — 🕵 CÓDIGO DO VÉU e 🎨 ESBOÇO OCULTO
   ------------------------------------------------------------------
   (O js/60r-bancada-investigacao.js é outro arquivo: os dois não se
   conhecem.) Carregado pela QUEUE do js/60d, depois do lote 7 (usa a
   caixa cifrada T3.lote7.box) e do motor gráfico. IIFE: nenhum nome
   global novo (só T3.lote8, com a lógica pura usada pelos testes).

   Rede: o anfitrião é a única autoridade e o único que chama C.finish.
   - Código do Véu: 'cdns' (retrato público) e 'cdna' (comando).
   - Esboço Oculto: 'gts' (retrato), 'gtq' (comando), 'gtk' (lote de
     traços de quem desenha), 'gtl' (reenvio de traços pelo anfitrião)
     e 'gtd' (pedaços de transferências do Telefone Sem Fio).
   Retratos são numerados; comandos são repetidos até o retrato
   confirmar e carregam turno/versão. Quem perdeu o começo monta a
   partida pelo retrato.
   Segredos: o mapa de cores só vai cifrado para os Mestres Espiões; a
   palavra secreta só vai cifrada para quem desenha; os chutes, as
   frases e os desenhos do Telefone vão cifrados até o anfitrião, e o
   que cada pessoa recebe vem cifrado só para ela. Sem crypto.subtle
   (página fora de https), vai em claro.
   =================================================================== */
(function(){
  'use strict';
  if(window.__arcLote8)return;
  window.__arcLote8=true;

  /* ===================== peças comuns ===================== */
  const FAST=()=>!!window.__l8Fast;
  const NOW=()=>mgNow();
  const GI=gd=>GD12[gd]??1;
  const rndInt=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n};
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rndInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  const num=v=>Number(v)||0;
  const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  /* só letras minúsculas sem acento: base de toda comparação de palavras */
  const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
  /* texto de outra pessoa: sem caracteres de controle nem de direção, espaços simples e tamanho limitado */
  const clean=(s,max)=>String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
  const WRAP_TYPES={cdns:'codenames',gts:'gartic'};
  const Box=T3.lote7.box;
  const b64=u=>{const a=new Uint8Array(u);let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
  const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const pubOf=m=>Box.ok()&&Box.validPub(m.k)?{kty:'RSA',n:m.k.n,e:m.k.e}:null;
  /* par de chaves deste aparelho (ou "plain" quando a página não tem crypto.subtle) */
  function myKey(L){
    if(!Box.ok()){L.key={plain:true};return}
    Box.pair().then(k=>{L.key=k}).catch(()=>{L.key={plain:true}});
  }

  /* ---------- painel em HTML embaixo (ou ao lado) do jogo ---------- */
  function mount(cls,label){
    const game=document.querySelector('#mgMain .mg-game');if(!game)return null;
    game.classList.add('l8',cls);
    game.querySelector('.mg-keys')?.remove();game.querySelector('.mg-rot')?.remove();
    const p=document.createElement('div');p.className='mg-ui l8-panel';p.setAttribute('role','group');p.setAttribute('aria-label',label);
    game.append(p);return p;
  }
  /* o anfitrião segue contando o tempo mesmo com a aba em segundo plano (sem rAF) */
  function keepAlive(inst,tick){
    let last=NOW();
    const iv=setInterval(()=>{
      if(MG.g!==inst){clearInterval(iv);return}
      if(!MG.over&&!MG.holdAt&&NOW()-last>700)try{tick()}catch(e){console.warn('[T12] jogo (2º plano)',e)}
    },500);
    return{beat(){last=NOW()},stop(){clearInterval(iv)}};
  }
  /* repinta o painel só quando muda, sem perder o foco */
  function paintPanel(el,sig,html){
    if(!el||el.dataset.sig===sig)return false;
    const a=document.activeElement,had=a&&el.contains(a)?a.dataset.act:null;
    el.dataset.sig=sig;el.innerHTML=html;
    if(had){const b=el.querySelector(`[data-act="${CSS.escape(had)}"]:not(:disabled)`);b?.focus({preventScroll:true})}
    return true;
  }
  const setText=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t};
  const setHtml=(el,h)=>{if(el&&el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;return true}return false};
  const setOff=(el,off)=>{if(el&&el.disabled!==!!off)el.disabled=!!off};
  function progress(group,fn){progPut38(o=>{o[group]=o[group]||{};fn(o[group])})}
  const pg=group=>prog38()[group]||{};
  function unlock(C,group,ids){if(!ids.length)return;progress(group,s=>ids.forEach(k=>s[k]=1));ids.forEach(k=>C.achieve?.(k))}
  const wrapText=(x,str,maxW)=>{const words=String(str).split(' '),lines=[];let cur='';
    words.forEach(w=>{while(x.measureText(w).width>maxW&&w.length>1){let k=w.length-1;while(k>1&&x.measureText(w.slice(0,k)).width>maxW)k--;if(cur){lines.push(cur);cur=''}lines.push(w.slice(0,k));w=w.slice(k)}
      const n=cur?cur+' '+w:w;if(x.measureText(n).width>maxW&&cur){lines.push(cur);cur=w}else cur=n});
    if(cur)lines.push(cur);return lines};

  /* ===================================================================
     🕵 CÓDIGO DO VÉU — banco de palavras e rede de associações
     Cada tema: [dicas que o Perseus usa, outras palavras que ele entende,
     palavras do tabuleiro]. Uma palavra em vários temas tem várias
     associações. Nenhuma passa de 10 letras (cabe na carta no celular).
     =================================================================== */
  const THEMES={
    mar:['OCEANO MARINHO NÁUTICO','mar praia navegar navegacao navegante marinheiro litoral maritimo submerso naufragio','NAVIO ÂNCORA ONDA PIRATA CORAL TUBARÃO BALEIA POLVO FAROL CONCHA SEREIA ILHA MARÉ PORTO VELA PÉROLA PEIXE BARCO AREIA CAIS'],
    agua:['ÁGUA LÍQUIDO MOLHADO','umido umidade hidratar mergulho nadar encharcado','CHUVA RIO LAGO GELO POÇO FONTE CACHOEIRA GOTA ONDA NEVE VAPOR POÇA CHAFARIZ BANHO AQUÁRIO'],
    ceu:['CÉU FIRMAMENTO ALTURA','ar aereo voar voo atmosfera alto','NUVEM LUA SOL ESTRELA AVIÃO BALÃO PÁSSARO RAIO CHUVA ARCO-ÍRIS COMETA PIPA ANJO ÁGUIA'],
    espaco:['ESPAÇO GALÁXIA COSMOS','universo astronomia astro sideral espacial astronomo constelacao','PLANETA FOGUETE LUA COMETA ESTRELA SATÉLITE METEORO ASTRONAUTA NEBULOSA ÓRBITA TELESCÓPIO SOL ECLIPSE MARTE NAVE'],
    noite:['NOITE ESCURIDÃO NOTURNO','escuro madrugada anoitecer trevas dormir penumbra','LUA ESTRELA CORUJA MORCEGO VELA SOMBRA SONHO PESADELO LANTERNA VAMPIRO INSÔNIA LOBO ECLIPSE BREU PIJAMA'],
    misterio:['MISTÉRIO SEGREDO OCULTO','investigacao suspense charada intriga conspiracao escondido veu','PISTA CHAVE CÓDIGO DETETIVE SOMBRA MÁSCARA COFRE CARTA PEGADA LUPA SUSPEITO ÁLIBI ENIGMA CIFRA DIÁRIO'],
    crime:['CRIME DELITO POLÍCIA','roubo assassinato bandido prisao policial culpado julgamento tribunal','DETETIVE SUSPEITO ÁLIBI ALGEMA FACA VENENO LADRÃO COFRE REFÉM CELA TESTEMUNHA JUIZ SIRENE PEGADA ARMA'],
    magia:['MAGIA FEITIÇARIA ENCANTO','bruxaria magico encantamento arcano sortilegio','VARINHA POÇÃO CALDEIRÃO BRUXA GRIMÓRIO RUNA AMULETO CRISTAL PORTAL MAGO VASSOURA TALISMÃ FEITIÇO SELO CARTOLA'],
    ritual:['RITUAL CERIMÔNIA INVOCAÇÃO','seita sacrificio esoterico ocultismo teosofia liturgia','VELA ALTAR RUNA SANGUE CÍRCULO INCENSO SÍMBOLO CULTO TOTEM CAPUZ OFERENDA MANTRA SELO GRIMÓRIO ADAGA'],
    fe:['SAGRADO RELIGIÃO DIVINO','fe deus santo oracao espiritual crenca devocao bencao catedral','ANJO TEMPLO ALTAR SINO CRUZ RELÍQUIA MONGE PADRE ORAÇÃO PROFETA AURÉOLA IGREJA MILAGRE PARAÍSO INCENSO'],
    morte:['MORTE FUNERAL CEMITÉRIO','morto tumba defunto falecimento enterro sepultura fim','CAVEIRA TÚMULO LÁPIDE FANTASMA CAIXÃO CORVO MÚMIA CEIFADOR VENENO LUTO OSSO ZUMBI ALMA VELÓRIO CRIPTA'],
    monstro:['MONSTRO CRIATURA ABERRAÇÃO','demonio assombracao terror horror pavor medo','DRAGÃO VAMPIRO LOBISOMEM ZUMBI FANTASMA GÁRGULA KRAKEN MÚMIA DEMÔNIO GOLEM HIDRA SEREIA CICLOPE OGRO SACI'],
    folclore:['LENDA FOLCLORE MITOLOGIA','mito fabula fantasia conto lendario','SACI CURUPIRA BOITATÁ IARA SEREIA UNICÓRNIO FÊNIX DRAGÃO CENTAURO FADA DUENDE GIGANTE ORÁCULO TITÃ MEDUSA'],
    mente:['MENTE PENSAMENTO PSIQUE','razao lucidez psicologia consciencia imaginacao juizo','SONHO MEMÓRIA IDEIA PESADELO ESPELHO ILUSÃO TRAUMA CÉREBRO LOUCURA TRANSE VISÃO DELÍRIO ENIGMA INSÔNIA'],
    tempo:['TEMPO ÉPOCA DURAÇÃO','hora horario passagem antigo era cronometro antiguidade','RELÓGIO AMPULHETA CALENDÁRIO SÉCULO PÊNDULO MINUTO PASSADO FUTURO OUTONO RUGA FÓSSIL HISTÓRIA SINO AURORA IDADE'],
    guerra:['GUERRA BATALHA COMBATE','exercito luta militar conflito arma guerreiro invasao','ESPADA ESCUDO CANHÃO SOLDADO LANÇA ARMADURA FLECHA BANDEIRA BOMBA CAVALEIRO TRINCHEIRA GENERAL ARCO ELMO MACHADO'],
    realeza:['REALEZA REINO MONARQUIA','castelo medieval nobreza real corte nobre feudal','REI RAINHA COROA CASTELO TRONO PRÍNCIPE CAVALEIRO MURALHA TORRE CETRO FOSSO MASMORRA BOBO PALÁCIO BRASÃO'],
    animal:['ANIMAL BICHO FAUNA','zoologico mamifero fera pet selvagem','GATO CACHORRO LEÃO ELEFANTE COBRA LOBO URSO CAVALO RATO CORUJA MACACO TIGRE ONÇA TARTARUGA GIRAFA SAPO ABELHA'],
    ave:['AVE PLUMAGEM ASA','passarinho voador bico emplumado passarada','ÁGUIA CORUJA CORVO PAPAGAIO PINGUIM GALO CISNE TUCANO POMBA FÊNIX PAVÃO PENA NINHO OVO PÁSSARO'],
    inseto:['INSETO PRAGA ANTENAS','rasteiro peconha zumbido picada','ABELHA ARANHA FORMIGA BORBOLETA MOSQUITO BESOURO ESCORPIÃO TEIA MEL LARVA CASULO VAGALUME GRILO COLMEIA'],
    natureza:['NATUREZA FLORESTA BOSQUE','mata selva planta vegetal verde jardim botanica','ÁRVORE RAIZ FOLHA FLOR SEMENTE COGUMELO MUSGO CIPÓ TRILHA CAVERNA ORQUÍDEA CACTO ESPINHO FRUTO TRONCO'],
    fogo:['FOGO CHAMA CALOR','quente queimar arder combustao ardente labareda','VULCÃO VELA TOCHA FOGUEIRA BRASA CINZA FUMAÇA DRAGÃO LAREIRA FÓSFORO FORNO FAÍSCA LAVA INCÊNDIO FÊNIX'],
    frio:['FRIO INVERNO GELADO','congelado polar congelar antartida artico','GELO NEVE PINGUIM IGLU TRENÓ GELEIRA SORVETE CASACO ICEBERG NEVASCA FOCA LUVA CACHECOL GEADA'],
    clima:['CLIMA TEMPESTADE METEOROLOGIA','temporal ventania previsao trovoada','CHUVA VENTO RAIO TROVÃO FURACÃO NEBLINA GRANIZO ARCO-ÍRIS TORNADO NEVASCA SOL GEADA NUVEM'],
    terra:['ROCHA MINERAL GEOLOGIA','terra montanha solo chao relevo pedregulho','MONTANHA CAVERNA VULCÃO DESERTO AREIA PEDRA CRISTAL FÓSSIL ABISMO PENHASCO ARGILA MINA PIRÂMIDE VALE DUNA'],
    tesouro:['TESOURO RIQUEZA FORTUNA','dinheiro joalheria precioso luxo valioso rico','OURO DIAMANTE MOEDA COFRE PÉROLA COROA JOIA BAÚ MAPA RUBI ESMERALDA PRATA ANEL BANCO PIRATA RELÍQUIA'],
    viagem:['VIAGEM TURISMO JORNADA','passeio rota caminho ferias expedicao viajante turista','MALA PASSAPORTE MAPA BÚSSOLA TREM AVIÃO ESTRADA HOTEL PONTE ILHA BILHETE TRILHA NAVIO PORTO MOCHILA'],
    transporte:['VEÍCULO TRANSPORTE CONDUÇÃO','dirigir pilotar motor transito motorista','CARRO TREM ÔNIBUS BICICLETA FOGUETE BALÃO CARROÇA MOTO SUBMARINO AVIÃO BARCO TRENÓ METRÔ CAMINHÃO PATINETE'],
    casa:['LAR MORADIA MOBÍLIA','casa residencia movel domestico sala quarto','PORTA JANELA TELHADO CAMA SOFÁ MESA CADEIRA ESCADA CHAMINÉ PORÃO SÓTÃO ESPELHO TAPETE LAREIRA CHAVE'],
    cozinha:['COZINHA COMIDA REFEIÇÃO','receita culinaria alimento almoco jantar cozinhar chef','PÃO QUEIJO PANELA FACA GARFO COLHER FORNO BOLO MEL SAL PIMENTA SOPA PRATO XÍCARA FEIJÃO'],
    doce:['DOCE SOBREMESA AÇÚCAR','confeitaria guloseima acucarado','BOLO SORVETE MEL CHOCOLATE BALA PUDIM BISCOITO TORTA PIRULITO BRIGADEIRO'],
    fruta:['FRUTA POMAR VITAMINA','suco salada feira colheita','MAÇÃ BANANA UVA LARANJA MORANGO ABACAXI COCO MANGA LIMÃO MELANCIA PÊSSEGO FIGO CEREJA CAJU'],
    musica:['MÚSICA MELODIA INSTRUMENTO','som banda cancao orquestra concerto ritmo cantar','VIOLÃO PIANO TAMBOR FLAUTA SINO HARPA CORO MAESTRO PARTITURA VIOLINO SANFONA NOTA GAITA ÓPERA DISCO'],
    arte:['ARTE PINTURA MUSEU','artista escultura exposicao criacao galeria cultura','PINCEL TINTA QUADRO ESTÁTUA MUSEU TELA MOSAICO ESCULTOR MÁSCARA VITRAL TEATRO PALCO POEMA MOLDURA GIZ'],
    escrita:['ESCRITA LEITURA LITERATURA','texto escrever ler escritor autor romance','LIVRO PENA TINTA PAPEL CARTA BIBLIOTECA PÁGINA DIÁRIO PERGAMINHO LÁPIS POEMA LETRA SELO JORNAL MAPA'],
    escola:['ESCOLA ESTUDO AULA','aprender colegio ensino aluno faculdade estudante','LÁPIS CADERNO PROFESSOR LOUSA MOCHILA PROVA GIZ RÉGUA BORRACHA SINO LIÇÃO NOTA DIPLOMA GLOBO'],
    ciencia:['CIÊNCIA LABORATÓRIO PESQUISA','cientista experimento quimica fisica biologia descoberta','TUBO FÓRMULA ÁTOMO MICRÓBIO TELESCÓPIO LUPA ÍMÃ VACINA CÉLULA ENERGIA ROBÔ GENE LENTE VENENO'],
    tecnologia:['TECNOLOGIA MÁQUINA ELETRÔNICO','computador internet informatica digital programa aparelho','ROBÔ COMPUTADOR CELULAR CABO TELA SENHA CÂMERA ANTENA BATERIA SATÉLITE CHIP DRONE CÓDIGO RADAR ENGRENAGEM'],
    saude:['SAÚDE HOSPITAL MEDICINA','medico remedios doenca cura enfermaria tratamento','AGULHA REMÉDIO CURATIVO VACINA SANGUE MÁSCARA ENFERMEIRO BISTURI FEBRE GAZE SORO OSSO CORAÇÃO PÍLULA'],
    corpo:['CORPO ANATOMIA ÓRGÃO','humano fisico carne membro','CORAÇÃO CÉREBRO OLHO MÃO PÉ OSSO SANGUE PELE LÍNGUA DENTE ORELHA JOELHO UNHA CABELO PULMÃO'],
    roupa:['ROUPA VESTUÁRIO MODA','vestir traje figurino armario costura','CHAPÉU LUVA CAPA BOTA VESTIDO GRAVATA CINTO MEIA CAPUZ CASACO SAIA SAPATO ÓCULOS ANEL FANTASIA'],
    esporte:['ESPORTE ATLETA COMPETIÇÃO','jogo time campeonato olimpiada partida treino','BOLA REDE TRAVE MEDALHA TROFÉU CORRIDA APITO RAQUETE LUVA PISCINA SKATE XADREZ DADO ARCO CAMPEÃO'],
    festa:['FESTA CELEBRAÇÃO ALEGRIA','aniversario carnaval comemoracao balada farra','BALÃO BOLO PRESENTE MÁSCARA CONFETE FOGOS FANTASIA DANÇA PALHAÇO VELA CONVITE FOGUEIRA TAMBOR BRINDE'],
    circo:['CIRCO PICADEIRO ESPETÁCULO','show plateia atracao malabarismo','PALHAÇO MÁGICO LEÃO TRAPÉZIO TENDA MALABAR CARTOLA PIPOCA ACROBATA BILHETE PALCO CANHÃO'],
    cidade:['CIDADE URBANO METRÓPOLE','rua bairro centro avenida capital','PRÉDIO SEMÁFORO PONTE PRAÇA METRÔ BECO BANCO MERCADO ESTÁTUA ÔNIBUS CALÇADA IGREJA POSTE HOTEL'],
    campo:['FAZENDA ROÇA AGRICULTURA','campo sitio rural interior lavoura plantio','CAVALO VACA GALO TRATOR CERCA MOINHO MILHO CELEIRO ENXADA PORCO OVELHA POÇO ESPANTALHO FEIJÃO'],
    ferramenta:['FERRAMENTA OFICINA OBRA','construcao conserto reforma pedreiro marceneiro','MARTELO SERRA PREGO CHAVE CORDA PÁ ESCADA TIJOLO ALICATE FURADEIRA MACHADO PARAFUSO CIMENTO ENXADA'],
    luz:['LUZ BRILHO CLARÃO','iluminacao claridade luminoso brilhante reluzente','SOL LANTERNA VELA LÂMPADA FAROL ESTRELA VAGALUME RAIO ESPELHO CRISTAL AURORA TOCHA PRISMA'],
    /* qualidades: cruzam os temas e dão ao Perseus como separar palavras da mesma família */
    vermelho:['VERMELHO ESCARLATE','rubro carmim','MAÇÃ SANGUE CORAÇÃO RUBI MORANGO CEREJA BRASA PIMENTA LAVA MELANCIA LÍNGUA SEMÁFORO'],
    amarelo:['AMARELO DOURADO','ouro gema','SOL OURO BANANA LIMÃO MEL MILHO QUEIJO COROA ABACAXI MOEDA AREIA MANGA TROFÉU'],
    verde:['VERDE ESVERDEADO','clorofila','FOLHA ESMERALDA MUSGO CACTO SAPO LIMÃO ÁRVORE COBRA TARTARUGA CIPÓ'],
    branco:['BRANCO CLAREZA','alvo palido','NEVE GELO OSSO PÉROLA NUVEM POMBA DENTE CISNE SAL IGLU PAPEL FANTASMA GIZ'],
    preto:['PRETO NEGRUME','negro','CORVO MORCEGO PIMENTA BREU SOMBRA LUTO CARTOLA CAPA PIANO ARANHA'],
    metal:['METAL FERRO AÇO','metalico ferreiro ferrugem','ÂNCORA ESPADA SINO PREGO MOEDA CHAVE ALGEMA CANHÃO ARMADURA ELMO FACA GARFO COLHER PANELA MARTELO SERRA ENGRENAGEM AGULHA PARAFUSO ÍMÃ PRATA TRAVE'],
    madeira:['MADEIRA CARPINTARIA','lenha tabua marcenaria','MESA CADEIRA BARCO VIOLÃO TRONCO CAIXÃO PORTA CERCA LÁPIS ESCADA TOTEM VIOLINO BAÚ PONTE'],
    redondo:['REDONDO ESFÉRICO','esfera redondeza oval','BOLA LUA SOL MOEDA ANEL PLANETA GLOBO LARANJA OVO COCO PRATO RELÓGIO PÉROLA TAMBOR'],
    vidro:['VIDRO TRANSPARÊNCIA','transparente vidraca reflexo','ESPELHO JANELA LUPA AQUÁRIO LÂMPADA VITRAL TUBO AMPULHETA CRISTAL ÓCULOS LENTE PRISMA'],
    papel:['PAPELARIA CELULOSE','folheto impresso','LIVRO CARTA CADERNO MAPA PIPA CONFETE BILHETE JORNAL PASSAPORTE DIPLOMA PÁGINA CALENDÁRIO'],
    afiado:['AFIADO PONTIAGUDO','ponta corte cortante furar','ESPINHO AGULHA FLECHA LANÇA FACA ADAGA PREGO BISTURI ESCORPIÃO CACTO GARFO SERRA'],
    enorme:['ENORME GIGANTESCO','grande imenso colossal','ELEFANTE BALEIA MONTANHA GIGANTE TITÃ PRÉDIO PIRÂMIDE DRAGÃO GIRAFA ICEBERG KRAKEN'],
    miudo:['MINÚSCULO DIMINUTO','pequeno miudo micro','FORMIGA ÁTOMO MICRÓBIO CÉLULA SEMENTE CHIP MOSQUITO GENE DUENDE FADA'],
    infancia:['INFÂNCIA CRIANÇA','brinquedo brincar menino parquinho','PIPA BOLA DADO BALÃO PIRULITO PATINETE SKATE FANTASIA SORVETE BALA'],
    brasil:['BRASIL TROPICAL','brasileiro amazonia sertao','SACI CURUPIRA BOITATÁ IARA TUCANO ONÇA CAJU FEIJÃO BRIGADEIRO SANFONA COCO'],
    egito:['EGITO FARAÓ','egipcio nilo esfinge','PIRÂMIDE MÚMIA DESERTO ESCORPIÃO PERGAMINHO TÚMULO OURO'],
  };
  /* temas vizinhos: uma associação fraca */
  const REL={};
  'mar-agua ceu-espaco ceu-clima noite-misterio misterio-crime magia-ritual ritual-fe fe-morte morte-monstro monstro-folclore mente-misterio noite-mente guerra-realeza animal-ave animal-inseto natureza-animal natureza-terra fogo-luz frio-clima agua-clima agua-frio tesouro-realeza viagem-transporte casa-cozinha cozinha-doce cozinha-fruta doce-festa musica-arte arte-escrita escrita-escola escola-ciencia ciencia-tecnologia ciencia-saude saude-corpo roupa-festa esporte-circo festa-circo cidade-transporte campo-natureza campo-animal ferramenta-casa luz-noite luz-ceu mar-viagem magia-misterio morte-noite'
    .split(' ').forEach(p=>{const[a,b]=p.split('-');(REL[a]=REL[a]||new Set()).add(b);(REL[b]=REL[b]||new Set()).add(a)});

  const stem=s=>{if(s.length<=3)return s;
    if(/(oes|aes)$/.test(s))return s.slice(0,-3)+'ao';if(/ais$/.test(s))return s.slice(0,-2)+'l';if(/(res|zes)$/.test(s))return s.slice(0,-2);
    return s.endsWith('s')?s.slice(0,-1):s};
  const WORDS=[],TAGS={},BYSTEM={},LABELS={},SENSE={};
  Object.entries(THEMES).forEach(([t,[labels,extra,words]])=>{
    LABELS[t]=labels.split(' ');
    [t,...labels.split(' '),...extra.split(' ')].forEach(w=>{const k=stem(norm(w));(SENSE[k]=SENSE[k]||new Set()).add(t)});
    words.split(' ').forEach(w=>{if(!TAGS[w]){TAGS[w]=new Set();WORDS.push(w);BYSTEM[stem(norm(w))]=w}TAGS[w].add(t)});
  });
  const commonPrefix=(a,b)=>{let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i};
  const derived=(a,b)=>{const p=commonPrefix(a,b);return p>=4&&p>=.7*Math.min(a.length,b.length)};

  /* a dica: uma palavra só, que não seja (nem contenha, nem derive de) palavra ainda fechada */
  function checkClue(raw,visible){
    const w=clean(raw,24);
    if(!w)return{err:'Escreva a dica.'};
    if(/\s/.test(w))return{err:'A dica é uma palavra só, sem espaços.'};
    if(!/^[A-Za-zÀ-ÖØ-öø-ÿ]+(-[A-Za-zÀ-ÖØ-öø-ÿ]+)?$/.test(w))return{err:'Use só letras (um hífen é permitido).'};
    const n=norm(w);if(n.length<2||n.length>20)return{err:'A dica precisa ter de 2 a 20 letras.'};
    const parts=t=>[...new Set([norm(t),...t.split('-').map(norm)])].filter(p=>p.length>1);
    const mine=parts(w);
    for(const v of visible||[]){
      for(const a of mine)for(const b of parts(v)){
        if(a===b||stem(a)===stem(b))return{err:`“${v}” está no tabuleiro.`,bad:v};
        if((b.length>=3&&a.includes(b))||(a.length>=3&&b.includes(a)))return{err:`A dica não pode conter “${v}” nem estar dentro dela.`,bad:v};
        if(derived(a,b))return{err:`A dica parece derivar de “${v}”.`,bad:v};
      }
    }
    return{word:w.toLocaleUpperCase('pt-BR')};
  }
  /* o que o Perseus entende de uma palavra: {tema: força} ou null */
  function senses(raw){
    const n=norm(raw),k=stem(n),out={};
    if(!n)return null;
    const add=(t,v)=>{if(!(out[t]>=v))out[t]=v};
    SENSE[k]?.forEach(t=>add(t,1));
    if(BYSTEM[k])TAGS[BYSTEM[k]].forEach(t=>add(t,.85));
    if(!Object.keys(out).length&&k.length>=5){
      for(const s in SENSE)if(s.length>=5&&derived(k,s)&&commonPrefix(k,s)>=5)SENSE[s].forEach(t=>add(t,.6));
      for(const s in BYSTEM)if(s.length>=5&&derived(k,s)&&commonPrefix(k,s)>=5)TAGS[BYSTEM[s]].forEach(t=>add(t,.55));
    }
    return Object.keys(out).length?out:null;
  }
  function wordScore(word,sn){
    const tags=TAGS[word];if(!tags||!sn)return 0;
    let best=0,direct=0,near=0;
    for(const t in sn){
      if(tags.has(t)){direct++;best=Math.max(best,sn[t])}
      else if(REL[t]&&[...tags].some(q=>REL[t].has(q)))near=Math.max(near,sn[t]*.35);
    }
    return direct?best+.12*(direct-1):near;
  }
  /* palavras fechadas, da mais ligada à dica para a menos ligada */
  function aiRank(words,rev,clue){
    const sn=senses(clue);
    return words.map((w,i)=>[i,rev[i]<0?wordScore(w,sn):-1]).filter(q=>q[1]>=0).sort((a,b)=>b[1]-a[1]);
  }
  /* o que o Perseus faria agora, como agente: índice da carta ou -1 (passar). err = chance de errar */
  function aiAgent({words,rev,clue,n,made,history=[],err=0,rand=Math.random}){
    const rank=aiRank(words,rev,clue);if(!rank.length)return-1;
    const wrong=()=>{const pool=rank.slice(1,6).filter(q=>q[1]>0);const p=pool.length?pool:rank;return p[Math.floor(rand()*p.length)][0]};
    if(n===0){
      /* zero: "nenhuma das nossas lembra isto": um palpite no que menos lembra e passa */
      if(made>0)return-1;
      const low=rank.filter(q=>q[1]===0),p=low.length?low:rank.slice(-3);return p[Math.floor(rand()*p.length)][0];
    }
    if(n>0&&made>=n){
      /* o palpite a mais só vem de uma dica antiga que ficou por completar */
      for(const h of history){if(!(h.owed>0))continue;const l=aiRank(words,rev,h.w),r=l[0];if(r&&r[1]>1&&!(l[1]&&l[1][1]>=r[1]-.001)&&rand()>err*2)return r[0]}
      return-1;
    }
    const top=rank[0];
    if(top[1]<=0)return-1;
    if(made>0&&top[1]<.5)return-1;
    /* empate: o Perseus não tem como adivinhar entre iguais */
    const tie=rank.filter(q=>q[1]>=top[1]-.001);
    return rand()<err?wrong():tie[Math.floor(rand()*tie.length)][0];
  }
  /* a dica do Perseus como Mestre Espião (conhece o mapa). Testa os rótulos dos temas e as palavras do
     banco que estão fora do tabuleiro: vale a que põe mais palavras da equipe à frente de todas as outras. */
  function aiClue({words,map,rev,team,used=[],cap=3,loose=0,rand=Math.random}){
    const open=words.map((w,i)=>i).filter(i=>rev[i]<0),visible=open.map(i=>words[i]),cands=[];
    const test=(w,label)=>{
      if(used.includes(w))return;
      const sn=senses(w);if(!sn)return;
      const sc=open.map(i=>[i,wordScore(words[i],sn)]).filter(q=>q[1]>0);
      if(!sc.some(q=>map[q[0]]===team&&q[1]>=.8))return;
      /* o teto das erradas: nada abaixo dele é seguro */
      let foe=0,civ=0,ass=0;sc.forEach(([i,v])=>{if(map[i]===1-team)foe=Math.max(foe,v);else if(map[i]===2)civ=Math.max(civ,v);else if(map[i]===3)ass=Math.max(ass,v)});
      const wall=Math.max(foe,civ,ass),own=sc.filter(q=>map[q[0]]===team&&q[1]>=.8);
      const safe=own.filter(q=>q[1]>wall+.001);
      /* sem folga, o Perseus vai escolher entre as de maior força: a dica só serve se houver nossa nesse grupo */
      const top=Math.max(...sc.map(q=>q[1])),first=sc.filter(q=>q[1]>=top-.001),odds=safe.length?1:first.filter(q=>map[q[0]]===team).length/first.length;
      if(!odds)return;
      const bold=!safe.length&&odds>=.66&&first.length>=3&&ass<.8;
      /* palavra do banco como dica: o número só conta o grupo que tem um assunto em comum, para a pessoa entender */
      const group=l=>label!==null?l.length:Math.max(0,...[...TAGS[w]].map(t=>l.filter(q=>TAGS[words[q[0]]].has(t)).length));
      const n=Math.max(1,Math.min(group(safe)||(bold?group(first.filter(q=>map[q[0]]===team)):1),cap)),strong=sc.filter(q=>q[1]>=.8).length;
      const margin=safe.length?Math.min(...safe.map(q=>q[1]))-wall:0;
      const risk=safe.length?(ass>=.8?1.5:ass>0?.25:0):(ass>=.8?9:ass>0?.5:0)+(foe>=.8?.5:0)+(civ>=.8?.3:0);
      if(checkClue(w,visible).err)return;
      cands.push({w,n,ass:!safe.length&&ass>=.8?1:0,targets:(safe.length?safe:own).map(q=>q[0]),
        value:n*odds*(safe.length?1:odds)+Math.min(.3,margin*.4)-risk+(label?.6:label===false?.45:0)-strong*.01+rand()*(.05+loose)});
    };
    for(const t in THEMES)LABELS[t].forEach((l,k)=>test(l,k===0));
    for(const w of WORDS)if(!words.includes(w)&&TAGS[w].size>1&&TAGS[w].size<4)test(w,null);
    cands.sort((a,b)=>b.value-a.value);
    const good=cands.filter(c=>!c.ass),best=(good.length?good:cands)[0];
    if(best)return{w:best.w,n:best.n,targets:best.targets};
    /* todas as dicas gastas ou proibidas: uma palavra do banco que lembre uma das nossas */
    const mine=open.filter(i=>map[i]===team);
    for(const i of mine)for(const w of WORDS){
      if(words.includes(w)||used.includes(w)||checkClue(w,visible).err)continue;
      if([...TAGS[w]].some(t=>TAGS[words[i]].has(t)))return{w,n:1,targets:[i]};
    }
    return{w:'VÉU',n:1,targets:mine.slice(0,1)};
  }

  /* quem ocupa cada papel. choice = {uid:'cs'|'ca'|'ss'|'sa'}; na Dupla basta indicar o espião */
  const SEAT={cs:[0,'spy'],ca:[0,'agent'],ss:[1,'spy'],sa:[1,'agent']};
  const seatKey=s=>(s.team?'s':'c')+(s.role==='spy'?'s':'a');
  function assign(players,mode,choice={}){
    const out=players.map(p=>({u:p.u,team:0,role:null}));
    if(mode==='dupla'){
      const spy=players.find(p=>String(choice[p.u]||'').endsWith('s'))||players[0];
      out.forEach(s=>s.role=spy&&s.u===spy.u?'spy':'agent');return out;
    }
    const has=(t,r)=>out.some(s=>s.role===r&&s.team===t),count=t=>out.filter(s=>s.role&&s.team===t).length;
    out.forEach(s=>{const k=SEAT[choice[s.u]];if(!k)return;s.team=k[0];s.role=k[1]==='spy'&&has(k[0],'spy')?'agent':k[1]});
    out.forEach(s=>{if(s.role)return;
      const slot=!has(0,'spy')&&!count(0)?[0,'spy']:!has(0,'agent')?[0,'agent']:!has(1,'agent')?[1,'agent']:!has(0,'spy')?[0,'spy']:!has(1,'spy')?[1,'spy']:[count(0)<=count(1)?0:1,'agent'];
      s.team=slot[0];s.role=slot[1]});
    return out;
  }
  /* o tabuleiro sai em famílias (7 temas com 3 palavras e 4 soltas) para existirem dicas que ligam várias.
     As cores são sorteadas depois, sem olhar para os temas. */
  function deal(){
    const set=new Set();let themes=0;
    for(const t of shuffle(Object.keys(THEMES))){
      const pool=shuffle(THEMES[t][2].split(' ').filter(w=>!set.has(w)));if(pool.length<3)continue;
      pool.slice(0,3).forEach(w=>set.add(w));if(++themes===7)break;
    }
    for(const w of shuffle(WORDS.slice())){if(set.size>=25)break;set.add(w)}
    const words=shuffle([...set].slice(0,25)),map=shuffle([...Array(9).fill(0),...Array(8).fill(1),...Array(7).fill(2),3]);
    return{words,map};
  }

  const TEAM=[{n:'Carmesim',c:'#e0455a',deep:'#7c1f30',ico:'chama',total:9},{n:'Safira',c:'#4f93e8',deep:'#1d3f7c',ico:'gota',total:8}];
  const CARD=[TEAM[0],TEAM[1],{n:'Civil',c:'#d8c394',deep:'#6d5c35',ico:'folha'},{n:'Entidade',c:'#b46bff',deep:'#0b0610',ico:'caveira'}];
  const CDMODE={equipes:{n:'Equipes',ico:'⚔️',d:'Carmesim contra Safira. Papel vazio é do Perseus.'},dupla:{n:'Cooperativo Dupla',ico:'🤝',d:'Um dá as dicas, o outro revela as 9 antes do relógio zerar.'}};
  const nTxt=n=>n<0?'∞':String(n);

  function codenames(C){
    const MS=window.T3?.mesasArte?.cria('codenames')||null,som=(a,b)=>{if(!MS?.evento(a))window.GFX60.som(a,b)};
    const G=window.GFX60,o=C.room.opt||{},mesa=!!C.net,host=!!C.host,gid=C.t0,di=GI(C.gd),ai=GI(C.diff);
    const mode=!mesa?'solo':o.m==='dupla'?'dupla':'equipes';
    /* salas: com o interruptor desligado o Perseus não ocupa papel nenhum */
    const bots=!mesa||C.room.bots!==false;
    const slack=mesa?1:1.5,TCLUE=[150,120,90,60][di]*1000*slack,TGUESS=[120,90,75,60][di]*1000*slack,CLOCK=[480,420,360,300][di]*1000;
    const think=()=>FAST()?90:2200,pace=()=>FAST()?90:1600;
    /* força do Perseus: no solo, o parceiro erra mais quanto maior a dificuldade e o rival erra menos */
    const aiErr=t=>mesa?[.2,.15,.1,.06][di]:t===0?[.03,.08,.14,.22][ai]:[.38,.25,.13,.05][ai];
    const aiCap=t=>mesa?[2,3,3,3][di]:t===0?3:[2,2,3,4][ai];
    /* ---------- estado do anfitrião ---------- */
    const S={ph:'wait',turn:0,tv:0,words:[],map:[],rev:Array(25).fill(-1),clue:null,left:0,made:0,turns:0,idle:0,openedAt:0,log:[],used:[],seats:[],dl:0,deadline:0,endAt:0,winner:null,why:'',by:'',note:'',warn:null,aiAt:0,clean:[true,true],tcount:[0,0],dirty:true,sent:0,seq:0};
    /* ---------- visão local ---------- */
    const L={V:null,at:0,seq:0,pend:null,map:null,mapSig:'',key:null,keyAt:0,sel:-1,cur:12,curOn:false,draft:'',num:1,tv:-1,seen:{},overDone:false,flip:{}};
    if(host){
      const d=window.__cdnDeal&&Array.isArray(window.__cdnDeal.words)?window.__cdnDeal:deal();window.__cdnDeal=null;
      S.words=d.words.slice();S.map=d.map.slice();
      const seats=mesa?assign(C.players,mode,o.seats||{}):[{u:C.me,team:0,role:o.p==='espiao'?'spy':'agent'}];
      S.seats=seats.map(s=>{const p=C.players.find(q=>q.u===s.u)||{};return{...s,n:p.n||'Jogador',c:p.c||0,gone:false,key:null,plain:false,box:null,pm:false}});
    }else myKey(L);
    const panel=mount('l8-cdn','Controles do Código do Véu');
    G.skin({acc:'#c9a7ff'});
    const touch=()=>{S.dirty=true};
    const humans=(t,role)=>S.seats.filter(s=>!s.gone&&s.team===t&&s.role===role);
    const remain=t=>S.map.reduce((a,c,i)=>a+(c===t&&S.rev[i]<0?1:0),0);
    const closed=()=>S.words.filter((w,i)=>S.rev[i]<0);

    /* ---------- regras (só o anfitrião) ---------- */
    function startTurn(t){
      S.turn=t;S.ph='clue';S.clue=null;S.made=0;S.left=0;S.openedAt=0;S.tcount[t]++;S.dl=NOW()+TCLUE;S.aiAt=0;S.warn=null;S.tv++;touch();
    }
    function giveClue(w,n,by,auto){
      S.clue={w,n,team:S.turn,by,auto:!!auto};S.used.push(w);S.left=n>0?n+1:-1;S.ph='guess';S.dl=NOW()+TGUESS;S.aiAt=0;S.warn=null;S.note='';
      S.log.push({team:S.turn,w,n,by,auto:!!auto,picks:[]});S.tv++;touch();
    }
    function endTurn(note){
      if(note)S.note=note;
      S.turns++;S.idle=S.openedAt?0:S.idle+1;
      if(S.turns>=30)return byCount('limite');
      if(S.idle>=4)return byCount('parada');
      startTurn(mode==='dupla'?0:1-S.turn);
    }
    function byCount(why){
      if(mode==='dupla')return win(-1,why);
      const a=(TEAM[0].total-remain(0))/TEAM[0].total,b=(TEAM[1].total-remain(1))/TEAM[1].total;
      win(a>b?0:b>a?1:-1,why);
    }
    function win(w,why,by=''){S.winner=w;S.why=why;S.by=by;S.ph='end';S.endAt=NOW()+(FAST()?120:3200);S.tv++;touch()}
    function reveal(i,by){
      const col=S.map[i],t=S.turn;S.rev[i]=col;S.openedAt++;S.made++;S.tv++;S.aiAt=0;touch();
      const entry=S.log[S.log.length-1];entry?.picks.push([i,col,by]);
      if(col===3){S.clean[t]=false;return win(mode==='dupla'?-1:1-t,'entidade',by)}
      if(col!==t){
        S.clean[t]=false;
        if(mode==='dupla'){
          S.deadline-=col===2?20000:30000;S.note=col===2?`${S.words[i]} era um Civil: −20 s no relógio.`:`${S.words[i]} era uma armadilha Safira: −30 s no relógio.`;
          return endTurn();
        }
        if(col!==2&&!remain(col))return win(col,'completo',by);
        return endTurn(`${S.words[i]} era ${col===2?'um Civil':'da equipe '+TEAM[col].n}. A vez passa.`);
      }
      if(!remain(t))return win(t,'completo',by);
      if(S.left>0){S.left--;if(!S.left)return endTurn('Os palpites desta dica acabaram.')}
      S.dl=Math.max(S.dl,NOW()+Math.min(30000,TGUESS));
    }
    function apply(s,m){
      if(!s||s.gone||NOW()<C.t0||m.tv!==S.tv||s.team!==S.turn)return false;
      if(m.a==='clue'){
        if(S.ph!=='clue'||s.role!=='spy')return false;
        const n=int(m.n,-1,9)?m.n:null;if(n===null)return false;
        const r=checkClue(m.w,closed());
        if(r.err){S.warn={u:s.u,tv:S.tv,k:++S.seq,err:r.err};touch();return false}
        /* se quem vai adivinhar é o Perseus e ele não conhece a palavra, avisa antes de gastar a vez */
        if(bots&&!humans(S.turn,'agent').length&&!m.force&&!senses(r.word)){S.warn={u:s.u,tv:S.tv,k:++S.seq,unknown:r.word,err:`O Perseus não conhece “${r.word}”. Troque a palavra ou envie assim mesmo (ele pode passar a vez).`};touch();return false}
        giveClue(r.word,n,s.u,false);return true;
      }
      if(S.ph!=='guess'||s.role!=='agent')return false;
      if(m.a==='pick'){if(!int(m.i,0,24)||S.rev[m.i]>=0)return false;reveal(m.i,s.u);return true}
      if(m.a==='pass'){if(!S.made)return false;endTurn(`${s.n} passou a vez.`);return true}
      return false;
    }
    function aiTurnClue(auto){
      const t=S.turn,r=aiClue({words:S.words,map:S.map,rev:S.rev,team:t,used:S.used,cap:aiCap(t),loose:!mesa&&t===1&&ai===0?1:0});
      giveClue(r.w,r.n,'~ai',auto);
    }
    function aiTurnGuess(){
      const t=S.turn,history=S.log.filter(e=>e.team===t&&e!==S.log[S.log.length-1]).map(e=>({w:e.w,owed:Math.max(0,e.n-e.picks.filter(p=>p[1]===t).length)}));
      const i=aiAgent({words:S.words,rev:S.rev,clue:S.clue.w,n:S.clue.n,made:S.made,history,err:aiErr(t)});
      if(i<0)return endTurn(S.made?'O Perseus passou a vez.':`O Perseus não ligou “${S.clue.w}” a nenhuma palavra e passou a vez.`);
      reveal(i,'~ai');
    }
    function finish(){
      if(S.ph==='over')return;S.ph='over';
      const got=t=>TEAM[t].total-remain(t),w=S.winner;
      const rows=S.seats.map(s=>({u:s.u,n:s.n,c:s.c,s:got(s.team)*10+(w===s.team&&!s.gone?50:0),st:`${TEAM[s.team].n} · ${s.role==='spy'?'Espião':'Agente'}`,w:!s.gone&&w===s.team}));
      if(bots&&mode!=='dupla')[0,1].forEach(t=>{if(!S.seats.some(s=>!s.gone&&s.team===t))rows.push({u:'~cd'+t,n:'Perseus · '+TEAM[t].n,c:-1,s:got(t)*10+(w===t?50:0),st:`${got(t)} de ${TEAM[t].total}`,w:w===t})});
      rows.sort((a,b)=>b.s-a.s);
      const why={saiu:'Sem bots, um papel ficou sem ninguém.',completo:'Todas as palavras da equipe foram reveladas.',entidade:'A Entidade foi revelada.',tempo:'O relógio zerou.',limite:'Limite de 30 turnos: decidiu quem revelou a maior parte.',parada:'Quatro turnos seguidos sem nenhuma carta: partida encerrada.'}[S.why]||'';
      const title=mode==='dupla'?(w===0?'A dupla decifrou o código':S.why==='entidade'?'A Entidade pegou a dupla':'O Véu venceu a dupla'):w<0?'Empate no Véu':`Equipe ${TEAM[w].n} venceu`;
      const html=`<p>${why}</p><table class="r38-t"><caption>${mode==='solo'?'Contra o Perseus':CDMODE[mode].n} · dicas da partida</caption><thead><tr><th scope="col">Equipe</th><th scope="col">Dica</th><th scope="col">Acertos</th></tr></thead><tbody>${S.log.map(e=>`<tr><th scope="row">${TEAM[e.team].n}</th><td>${esc(e.w)} · ${nTxt(e.n)}</td><td>${e.picks.filter(p=>p[1]===e.team).length}</td></tr>`).join('')}</tbody></table>`;
      pub(true);L.V=snap();watch(L.V);
      C.finish({title,rows,unit:'pts',html});
    }
    function hostTick(){
      if(NOW()<C.t0||S.ph==='over')return;const now=NOW();
      if(S.ph==='wait'){if(mode==='dupla')S.deadline=now+CLOCK;startTurn(0)}
      else if(S.ph==='end'){if(now>=S.endAt)return finish()}
      else if(mode==='dupla'&&now>=S.deadline)win(-1,'tempo');
      else if(S.ph==='clue'){
        if(bots&&!humans(S.turn,'spy').length){if(!S.aiAt)S.aiAt=now+think();else if(now>=S.aiAt)aiTurnClue(false)}
        else if(now>=S.dl){if(bots)aiTurnClue(true);else endTurn('O tempo da dica acabou.')}
      }else if(S.ph==='guess'){
        if(now>=S.dl)endTurn('O tempo do turno acabou.');
        else if(bots&&!humans(S.turn,'agent').length){if(!S.aiAt)S.aiAt=now+pace();else if(now>=S.aiAt)aiTurnGuess()}
      }
      pub();
    }
    /* sem bots: um agente assume o lugar do espião; se não der, o outro lado vence */
    function cover(s){
      if(mode==='dupla')return win(-1,'saiu');
      const spy=humans(s.team,'spy'),ag=humans(s.team,'agent');
      if(!spy.length&&ag.length>=2){const p=ag[0];p.role='spy';p.box=null;p.pm=false;sealMap(p);S.note=`${s.n} saiu: ${p.n} assume como Mestre Espião.`}
      else if(!spy.length||!ag.length)win(1-s.team,'saiu');
    }
    /* o mapa vai cifrado só para os espiões humanos */
    function sealMap(s){
      if(s.role!=='spy'||s.u===C.me||s.box||s.pm)return;
      if(s.plain){s.pm=true;touch();return}
      if(s.key)Box.seal(s.key,{m:S.map,g:gid}).then(b=>{s.box=b;touch()}).catch(e=>console.warn('[codigo] cifra',e));
    }
    /* retrato público: nunca leva a cor de uma carta fechada (até o fim) */
    function snap(){
      const now=NOW(),end=S.ph==='end'||S.ph==='over';
      return{gid,ph:S.ph,mode,turn:S.turn,tv:S.tv,words:S.words,rev:S.rev.slice(),clue:S.clue&&{...S.clue},left:S.left,made:S.made,
        log:S.log.slice(-10).map(e=>({...e,picks:e.picks.slice()})),dl:Math.max(0,S.dl-now),clock:mode==='dupla'?Math.max(0,(S.deadline||now+CLOCK)-now):0,
        winner:S.winner,why:S.why,by:S.by,note:S.note,warn:S.warn,clean:S.clean.slice(),tcount:S.tcount.slice(),remain:[0,1].map(remain),full:end?S.map:null,
        seats:S.seats.map(s=>({u:s.u,n:s.n,c:s.c,team:s.team,role:s.role,gone:s.gone,key:!!s.key||s.plain,box:end?null:s.box,pm:!end&&s.pm?S.map:null}))};
    }
    function pub(force){
      if(!mesa||!host)return;const now=NOW();
      if(!force&&!(S.dirty&&now-S.sent>90)&&now-S.sent<1100)return;
      S.dirty=false;S.sent=now;C.send('cdns',{s:snap(),n:++S.seq,seed:C.seed,t0:gid});
    }

    /* ---------- este aparelho ---------- */
    const meV=()=>L.V&&L.V.seats.find(s=>s.u===C.me);
    const rem=ms=>Math.max(0,ms-(host?0:NOW()-L.at));
    const myTurn=role=>{const V=L.V,m=meV();return!!(V&&m&&!MG.over&&NOW()>=C.t0&&V.ph===(role==='spy'?'clue':'guess')&&m.role===role&&m.team===V.turn)};
    const validMap=m=>Array.isArray(m)&&m.length===25&&m.every(c=>int(c,0,3));
    function readMap(){
      const V=L.V,m=meV();if(!V)return;
      if(V.full&&validMap(V.full)){L.map=V.full;return}
      if(host){L.map=m&&m.role==='spy'?S.map:null;return}
      if(!m||m.role!=='spy'){L.map=null;L.mapSig='';return}
      if(validMap(m.pm)&&L.key&&L.key.plain){L.map=m.pm;return}
      if(!m.box||!L.key||!L.key.priv||L.mapSig===m.box.d)return;
      const sig=L.mapSig=m.box.d;
      Box.open(L.key.priv,m.box).then(o=>{if(L.mapSig===sig&&o.g===gid&&validMap(o.m))L.map=o.m}).catch(()=>{L.mapSig=''});
    }
    function cmd(a,data={}){
      const V=L.V;if(!V||MG.over||NOW()<C.t0)return;
      const m={a,tv:V.tv,...data};
      if(host){const ok=apply(S.seats.find(s=>s.u===C.me),m);fx5(ok?(a==='pick'?'mgCoin':'confirm'):'error');pub();frame();return}
      if(L.pend&&L.pend.m.tv===V.tv&&L.pend.m.a===a)return;
      L.pend={m,t:NOW(),n:1,k:V.warn?.k||0};C.send('cdna',m);som('ui_toque','click');
    }
    function guestTick(){
      const V=L.V,me=meV(),now=NOW();
      if(L.key&&(!me||!me.key)&&now-L.keyAt>800){L.keyAt=now;C.send('cdna',{a:'key',k:L.key.pub||null,plain:!!L.key.plain})}
      const p=L.pend;
      if(p){const w=V&&V.warn;
        if(!V||V.tv!==p.m.tv||(w&&w.u===C.me&&w.tv===p.m.tv&&w.k>p.k)||p.n>7)L.pend=null;
        else if(now-p.t>900){p.t=now;p.n++;C.send('cdna',p.m)}}
    }
    function watch(V){
      const me=V.seats.find(s=>s.u===C.me);if(!me)return;
      const got=[];
      for(const e of V.log){
        if(e.team!==me.team)continue;
        if(me.role==='spy'&&e.by===C.me&&e.picks.filter(p=>p[1]===e.team).length>=3)got.push('cd_tres');
        if(me.role==='agent'&&e.picks.filter(p=>p[1]===e.team&&p[2]===C.me).length>=3)got.push('cd_agente');
      }
      if(V.why==='entidade'&&V.by===C.me)got.push('cd_entidade');
      if((V.ph==='end'||V.ph==='over')&&V.winner===me.team&&!me.gone){
        got.push('cd_vence');
        if(V.mode==='dupla')got.push('cd_dupla');
        if(V.mode==='solo'&&me.role==='spy')got.push('cd_felina');
        if(V.why==='completo'&&V.clean[me.team])got.push('cd_limpo');
        if(V.why==='completo'&&V.tcount[me.team]<=4)got.push('cd_golpe');
      }
      const fresh=got.filter(k=>!L.seen[k]);fresh.forEach(k=>L.seen[k]=1);
      unlock(C,'cdn',fresh);
    }

    /* ---------- painel ---------- */
    const btn=(a,label,{on=true,cls='',al=''}={})=>`<button type="button" class="l8-btn ${cls}" data-act="${a}" ${on?'':'disabled'}${al?` aria-label="${esc(al)}"`:''}>${label}</button>`;
    const who=(V,t,role)=>{const h=V.seats.filter(s=>!s.gone&&s.team===t&&s.role===role);return h.length?h.map(s=>s.u===C.me?'você':s.n).join(', '):'o Perseus'};
    function build(){
      panel.innerHTML=`<p class="l8-role" id="l8cdRole"></p><p class="l8-msg" id="l8cdMsg" role="status" aria-live="polite"></p>
        <form class="l8-clue" id="l8cdForm" novalidate autocomplete="off" hidden>
          <label class="l8-field grow" for="l8cdWord"><span>Sua dica (uma palavra)</span><input id="l8cdWord" type="text" maxlength="20" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="send"></label>
          <label class="l8-field" for="l8cdNum"><span>Número</span><select id="l8cdNum">${[1,2,3,4,5,6,7,8,9].map(v=>`<option value="${v}">${v}</option>`).join('')}<option value="0">0</option><option value="-1">∞ livre</option></select></label>
          <button type="submit" class="l8-btn primary" data-act="send">Enviar dica</button>
        </form>
        <p class="l8-warn" id="l8cdWarn" role="alert" hidden></p><div class="l8-row" id="l8cdForce" hidden>${btn('force','Enviar assim mesmo')}</div>
        <div class="l8-act" id="l8cdAct"></div>
        <details class="l8-log" id="l8cdLogBox"><summary>Dicas da partida</summary><ol id="l8cdLog"></ol></details>`;
      const form=panel.querySelector('#l8cdForm'),inp=panel.querySelector('#l8cdWord'),sel=panel.querySelector('#l8cdNum');
      inp.addEventListener('input',()=>{L.draft=inp.value;const w=panel.querySelector('#l8cdWarn');if(L.V&&L.V.warn)L.hideWarn=L.V.warn.k;w.hidden=true;panel.querySelector('#l8cdForce').hidden=true});
      sel.addEventListener('change',()=>L.num=Number(sel.value));
      form.addEventListener('submit',e=>{e.preventDefault();if(!myTurn('spy'))return;L.hideWarn=0;cmd('clue',{w:inp.value,n:Number(sel.value)})});
    }
    panel&&build();
    panel?.addEventListener('click',e=>{
      const b=e.target.closest('[data-act]');if(!b||b.disabled||b.type==='submit')return;const a=b.dataset.act;
      if(a==='force'){if(myTurn('spy'))cmd('clue',{w:L.draft,n:L.num,force:true})}
      else if(a==='reveal'){if(myTurn('agent')&&L.sel>=0){const i=L.sel;L.sel=-1;cmd('pick',{i})}}
      else if(a==='cancel'){L.sel=-1;som('ui_toque','click');frame()}
      else if(a==='pass'){if(myTurn('agent'))cmd('pass')}
    });
    function paint(V){
      if(!panel)return;const me=meV(),q=s=>panel.querySelector(s);
      if(V.tv!==L.tv){L.tv=V.tv;L.sel=-1}
      /* o campo só é limpo quando começa outra dica: ninguém perde o que está digitando */
      const turnKey=V.turn+':'+V.tcount[V.turn];
      if(turnKey!==L.turnKey){L.turnKey=turnKey;L.draft='';const i=q('#l8cdWord');if(i)i.value=''}
      const spy=myTurn('spy'),agent=myTurn('agent'),busy=!!(L.pend&&L.pend.m.tv===V.tv);
      setHtml(q('#l8cdRole'),me?`<span class="l8-dot t${me.team}" aria-hidden="true"></span><b>${V.mode==='dupla'?'Dupla':'Equipe '+TEAM[me.team].n}</b> · ${me.role==='spy'?'Mestre Espião (você vê o mapa)':'Agente'}`:'Você está assistindo.');
      const t=TEAM[V.turn];let msg='';
      if(V.ph==='wait')msg='Embaralhando as palavras…';
      else if(V.ph==='clue')msg=spy?'Sua vez: dê uma dica e diga quantas palavras ela alcança.':`${V.mode==='dupla'?'':'Vez da equipe '+t.n+'. '}Esperando a dica de ${who(V,V.turn,'spy')}…`;
      else if(V.ph==='guess'){
        const c=V.clue,left=V.left<0?'palpites livres':`${V.left} ${V.left===1?'palpite':'palpites'}`;
        msg=`Dica${V.mode==='dupla'?'':' de '+t.n}: ${c.w} · ${nTxt(c.n)}${c.auto?' (o tempo acabou e o Perseus deu a dica)':''}. ${agent?`Toque numa carta e confirme (${left}).`:`${who(V,V.turn,'agent')==='você'?'Você':who(V,V.turn,'agent')} adivinha (${left}).`}`;
      }else msg=V.winner<0?(V.mode==='dupla'?'A dupla não conseguiu.':'Empate.'):V.mode==='dupla'?'A dupla venceu!':`Equipe ${TEAM[V.winner].n} venceu!`;
      if(V.note&&V.ph!=='guess')msg=V.note+' '+msg;
      setText(q('#l8cdMsg'),msg);
      const form=q('#l8cdForm');if(form.hidden===spy)form.hidden=!spy;
      setOff(q('#l8cdForm button'),busy);
      const w=V.warn,showW=spy&&w&&w.u===C.me&&w.tv===V.tv&&w.k!==L.hideWarn;
      const we=q('#l8cdWarn');if(we.hidden===!!showW)we.hidden=!showW;if(showW)setText(we,w.err);
      const fo=q('#l8cdForce');const showF=!!(showW&&w.unknown);if(fo.hidden===showF)fo.hidden=!showF;
      let act='';
      if(agent){
        const picked=L.sel>=0&&V.rev[L.sel]<0?V.words[L.sel]:'';
        act=`<div class="l8-row two">${btn('reveal',picked?`Revelar ${esc(picked)}`:'Escolha uma carta',{on:!!picked&&!busy,cls:'primary'})}${picked?btn('cancel','Soltar carta',{on:!busy}):btn('pass','Passar a vez',{on:V.made>0&&!busy})}</div>${V.made?'':'<p class="l8-note">Abra pelo menos uma carta antes de passar.</p>'}`;
      }
      setHtml(q('#l8cdAct'),act);
      const log=V.log.slice().reverse().map((e,i)=>`<li><span class="l8-dot t${e.team}" aria-hidden="true"></span><b>${esc(e.w)} · ${nTxt(e.n)}</b><span>${TEAM[e.team].n}: ${e.picks.length?e.picks.map(p=>`${esc(V.words[p[0]]||'')}${p[1]===e.team?' ✓':' ✗'}`).join(', '):i===0&&V.ph==='guess'?'em andamento':'nenhuma carta'}</span></li>`).join('');
      setHtml(q('#l8cdLog'),log);
      const box=q('#l8cdLogBox');if(box.hidden===!!log)box.hidden=!log;
      if(!L.opened&&log&&MG.cv&&window.innerWidth>=1000){L.opened=true;box.open=true}
    }
    panel?.addEventListener('keydown',e=>{if(e.target.id==='l8cdNum'&&e.key==='Enter'){e.preventDefault();panel.querySelector('#l8cdForm').requestSubmit()}});

    /* ---------- desenho ---------- */
    const bg=(W,H)=>G.bake(`l8:cd:bg:${W}x${H}:${MS?MS.chave():0}`,W,H,g=>{
      G.fillTile(g,G.tile('pergaminho',{size:96,a:'#1f1734',b:'#0b0716',seed:11}),0,0,W,H);
      MS?.ladrilho(g,'cortica',0,0,W,H);
      const v=g.createRadialGradient(W/2,H*.4,20,W/2,H*.4,Math.max(W,H)*.8);v.addColorStop(0,'rgba(120,90,180,.25)');v.addColorStop(1,'rgba(3,0,10,.7)');g.fillStyle=v;g.fillRect(0,0,W,H);
    });
    const face=(w,h,kind)=>G.bake(`l8:cd:card:${kind}:${w}x${h}`,w,h,g=>{
      const col=kind<0?null:CARD[kind];
      g.beginPath();g.roundRect(.5,.5,w-1,h-1,8);
      const q=g.createLinearGradient(0,0,0,h);
      if(!col){q.addColorStop(0,'#fbf2dc');q.addColorStop(1,'#dfcba1')}else if(kind===3){q.addColorStop(0,'#2a1240');q.addColorStop(1,'#07030d')}else if(kind===2){q.addColorStop(0,'#cbb98f');q.addColorStop(1,'#9d8b63')}else{q.addColorStop(0,G.shade(col.c,-.25));q.addColorStop(1,col.deep)}
      g.fillStyle=q;g.fill();g.strokeStyle=col?(kind===3?'#b46bff':G.shade(col.c,.3)):'#7a6236';g.lineWidth=1.5;g.stroke();
      g.beginPath();g.roundRect(3.5,3.5,w-7,h-7,5);g.strokeStyle=col?'rgba(255,255,255,.2)':'rgba(90,60,20,.3)';g.lineWidth=1;g.stroke();
    },{s:2});
    function cells(){
      const W=MG.W,H=MG.H,port=W<500,top=port?54:52,gap=port?4:6,pad=port?4:8;
      const w=(W-pad*2-gap*4)/5,h=Math.min((H-top-pad-gap*4)/5,port?84:90),y0=top+Math.max(0,(H-top-pad-(h*5+gap*4))/2);
      return Array.from({length:25},(_,i)=>({x:pad+(i%5)*(w+gap),y:y0+Math.floor(i/5)*(h+gap),w,h}));
    }
    /* tamanho da fonte para a palavra caber na carta sem ficar ilegível */
    function fit(x,word,maxW,base){
      let s=G.fs(base,11);const min=G.fs(10,10.5);
      x.font=`800 ${s}px "IBM Plex Sans",system-ui,sans-serif`;const w=x.measureText(word).width;
      if(w>maxW)s=Math.max(min,s*maxW/w);return s;
    }
    function draw(x){
      const W=MG.W,H=MG.H,V=L.V,red=G.reduced(),now=performance.now();
      x.drawImage(bg(W,H),0,0,W,H);
      if(!V||!V.words.length){G.hud.text(x,'Embaralhando as palavras…',W/2,H/2,{size:18,al:'center'});return}
      const port=W<500;
      /* placar */
      if(V.mode==='dupla'){
        G.hud.chip(x,8,22,{icon:TEAM[0].ico,text:`Faltam ${V.remain[0]}`,col:TEAM[0].c,size:15});
        const s=Math.ceil(rem(V.clock)/1000);
        G.hud.chip(x,W-8,22,{icon:'relogio',text:`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`,col:s<=45?'#ff6b6b':'#ffd36b',size:15,al:'right'});
      }else{
        G.hud.chip(x,8,22,{icon:TEAM[0].ico,text:`${TEAM[0].n} ${V.remain[0]}`,col:TEAM[0].c,size:14});
        G.hud.chip(x,W-8,22,{icon:TEAM[1].ico,text:`${TEAM[1].n} ${V.remain[1]}`,col:TEAM[1].c,size:14,al:'right'});
      }
      const mid=V.ph==='guess'&&V.clue?`${V.clue.w} · ${nTxt(V.clue.n)}`:V.ph==='clue'?'Aguardando dica':'';
      if(mid){const ty=port?44:22;G.hud.text(x,mid,W/2,ty,{size:port?14:18,al:'center',w:900,col:G.shade(TEAM[V.turn].c,.45),max:port?W-24:W-300,min:11})}
      if(V.ph==='clue'||V.ph==='guess'){x.fillStyle=TEAM[V.turn].c;x.fillRect(0,0,W,4)}
      const C5=cells(),map=L.map,agent=myTurn('agent');
      C5.forEach((c,i)=>{
        const word=V.words[i],k=V.rev[i],open=k>=0,end=!!V.full;
        if(L.flip[i]==null)L.flip[i]={k,at:0};else if(L.flip[i].k!==k)L.flip[i]={k,at:now};
        const p=red||!L.flip[i].at?1:Math.min(1,(now-L.flip[i].at)/320),sx=Math.max(.06,Math.abs(p*2-1)),shown=p<.5&&L.flip[i].at?-1:k;
        x.save();x.translate(c.x+c.w/2,c.y+c.h/2);x.scale(sx,1);x.translate(-c.w/2,-c.h/2);
        G.shadow(x,c.w/2,c.h-1,c.w*1.05,{alpha:.45,h:7});
        x.drawImage(face(Math.round(c.w),Math.round(c.h),shown),0,0,c.w,c.h);
        const secret=map&&!open?map[i]:-1;
        if(secret>=0){
          const col=CARD[secret];
          x.beginPath();x.roundRect(1,1,c.w-2,c.h-2,7);x.fillStyle=G.rgba(secret===3?'#16041f':col.c,secret===3?.82:secret===2?.14:.3);x.fill();
          x.lineWidth=secret===2?1.5:3.5;x.strokeStyle=secret===3?'#b46bff':col.deep;x.stroke();
          G.icon(x,col.ico,c.w/2,Math.max(11,c.h*.24),Math.min(18,c.h*.3),secret===3?'#e2c4ff':col.deep);
        }
        if(shown>=0){x.globalAlpha=end&&!open?.7:1;G.icon(x,CARD[shown].ico,c.w/2,Math.max(12,c.h*.28),Math.min(22,c.h*.36),shown===3?'#e2c4ff':shown===2?'#3d3115':'#ffffff');x.globalAlpha=1}
        const dark=shown<0&&secret!==3,fs=fit(x,word,c.w-6,port?13:16),ty=shown>=0||secret>=0?c.h*.7:c.h*.52;
        x.font=`800 ${fs}px "IBM Plex Sans",system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';
        x.fillStyle=dark?(shown<0?'#231708':'#fff'):shown===2?'#241b06':'#ffffff';
        if(shown===0||shown===1||shown===3){x.lineWidth=3;x.strokeStyle='rgba(0,0,0,.6)';x.strokeText(word,c.w/2,ty,c.w-5)}
        x.fillText(word,c.w/2,ty,c.w-5);
        x.restore();
        if(agent&&!open){
          if(L.sel===i){x.beginPath();x.roundRect(c.x-1,c.y-1,c.w+2,c.h+2,9);x.lineWidth=4;x.strokeStyle='#ffd36b';x.stroke();G.glow(x,c.x+c.w/2,c.y+c.h/2,c.w*.8,'#ffd36b',.22)}
          if(L.curOn&&L.cur===i){x.save();x.setLineDash([5,3]);x.beginPath();x.roundRect(c.x+2,c.y+2,c.w-4,c.h-4,6);x.lineWidth=2.5;x.strokeStyle='#5b2aa8';x.stroke();x.restore()}
        }
      });
      G.vignette(x,W,H,{a:.22});
    }
    function pickCard(i){
      const V=L.V;if(!V||!myTurn('agent')||V.rev[i]>=0)return;
      L.sel=L.sel===i?-1:i;L.cur=i;som('carta','click');frame();
    }
    function frame(){
      if(host)L.V=snap();
      const V=L.V;if(!V)return;
      readMap();watch(V);
      const me=meV(),sec=Math.ceil(rem(V.dl)/1000),timed=V.ph==='clue'||V.ph==='guess';
      C.hud(G.chips([{icon:me&&me.team?'gota':'chama',value:V.mode==='dupla'?'Dupla':me?TEAM[me.team].n:'Plateia'},{icon:me&&me.role==='spy'?'olho':'alvo',value:me&&me.role==='spy'?'Espião':'Agente'},
        timed?{icon:'relogio',label:V.ph==='clue'?'dica':'palpites',value:sec+' s',tone:sec<=10?'bad':sec<=25?'warn':null}:null]));
      const cue=V.tv;
      if(cue!==L.cue){
        if(L.cue!=null){
          const e=V.log[V.log.length-1],last=e&&e.picks[e.picks.length-1],n=V.rev.filter(k=>k>=0).length;
          if(n>(L.opened_n||0)&&last){const c=cells()[last[0]],col=last[1];if(c){G.emit(col===3?'impacto':'brilho',c.x+c.w/2,c.y+c.h/2,{col:CARD[col].c,amount:col===3?2:1});
            if(col===3){C.fx?.shake(10,.5);C.fx?.flash('#7a2bd6',.4);som('jg_estoura','mgLose')}else fx5(col===e.team?'mgCoin':'error')}}
          else if(V.ph==='guess')som('jg_vez','activate');
          L.opened_n=n;
        }
        L.cue=cue;
      }
      paint(V);
    }

    let alive=null;
    const inst={
      l8:'codenames',gid:()=>gid,
      st:()=>host?S:L.V,view:()=>L.V,local:()=>L,cells,pickCard,
      /* quanto a palavra mede na carta fechada: altura da letra em px de tela e aperto horizontal */
      measure(word){const x=MG.x,c=cells()[0],s=fit(x,word,c.w-6,MG.W<500?13:16);x.save();x.font=`800 ${s}px "IBM Plex Sans",system-ui,sans-serif`;const w=x.measureText(word).width;x.restore();return{px:s*G.cssScale(),squeeze:Math.min(1,(c.w-5)/w),card:[c.w*G.cssScale(),c.h*G.cssScale()]}},
      g60intro:{title:'Código do Véu',sub:mode==='solo'?'Contra o Perseus':CDMODE[mode].n,acc:'#c9a7ff'},
      step(){
        alive?.beat();
        const st=document.getElementById('mgStage');
        if(st){const r=st.getBoundingClientRect();if(r.width>10&&r.height>10){const k=r.width/r.height;
          const[W,H]=k<1.15?[390,Math.round(clamp12(390/k,330,520))]:[Math.round(clamp12(420*k,540,760)),420];
          if(MG.W!==W||MG.H!==H){MG.W=W;MG.H=H;mgFit()}}}
        if(host)hostTick();else if(NOW()>=C.t0)guestTick();frame();
      },
      draw,
      ptr(type,px,py){if(type!=='down')return;L.curOn=false;const i=cells().findIndex(c=>px>=c.x&&px<=c.x+c.w&&py>=c.y&&py<=c.y+c.h);if(i>=0)pickCard(i)},
      key(code,down){
        if(!down||!myTurn('agent'))return;
        const mv={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[code];
        if(mv){const n=L.cur+mv;if(n>=0&&n<25&&(Math.abs(mv)===5||Math.floor(n/5)===Math.floor(L.cur/5))){L.cur=n}L.curOn=true;return}
        if(code==='Enter'||code==='Space'){if(L.sel===L.cur&&L.V.rev[L.sel]<0){const i=L.sel;L.sel=-1;cmd('pick',{i})}else{L.curOn=true;pickCard(L.cur)}}
        else if(code==='KeyP'&&L.V.made>0)cmd('pass');
      },
      msg(p){
        if(host){
          if(p.t!=='cdna'||p.from===C.me)return;const s=S.seats.find(q=>q.u===p.from);if(!s||s.gone||S.ph==='over')return;
          if(p.a==='key'){if(!s.key&&!s.plain){const k=pubOf(p);if(k)s.key=k;else if(p.plain||!Box.ok())s.plain=true;sealMap(s);touch()}return}
          if(!['clue','pick','pass'].includes(p.a))return;
          if(!apply(s,{a:p.a,tv:p.tv,w:typeof p.w==='string'?p.w.slice(0,40):'',n:p.n,i:p.i,force:!!p.force}))touch();
          pub();
        }else if(p.t==='cdns'&&p.from===C.room.host&&p.s&&Array.isArray(p.s.seats)&&Array.isArray(p.s.words)&&p.s.gid===gid&&p.n>L.seq){L.seq=p.n;L.V=p.s;L.at=NOW();if(p.s.ph==='over'){readMap();watch(p.s)}}
      },
      left(u){
        if(!host||S.ph==='over')return;const s=S.seats.find(q=>q.u===u);if(!s||s.gone)return;
        s.gone=true;S.aiAt=0;
        if(S.ph==='clue'&&s.team===S.turn&&s.role==='spy')S.note=`${s.n} saiu: o Perseus assume como Mestre Espião.`;
        else S.note=`${s.n} saiu da partida.`;
        if(!bots&&S.ph!=='end')cover(s);
        touch();pub();
      },
      reward(){
        const V=L.V,me=meV();if(!V||!me)return null;
        const row=MG.over?.rows?.find(r=>r.u===C.me);if(!row)return null;
        const level=mesa?C.gd:C.diff,ob=Math.min(90,Math.round((row.s/10+(row.w?14:0))*gdMul38(level)));
        return{ob,xp:Math.round(ob*.6),why:[row.w?'partida vencida':'partida concluída',V.mode==='dupla'?'em dupla':''].filter(Boolean).join(' ')};
      },
      end(){alive?.stop()}
    };
    if(host){L.V=snap();alive=keepAlive(inst,()=>{hostTick();frame()})}
    return inst;
  }

  /* ===================================================================
     🎨 ESBOÇO OCULTO — a lousa
     Resolução lógica fixa (640×480) pintada num buffer próprio, sem
     depender do antialias do navegador: o mesmo livro de operações dá a
     mesma imagem em qualquer aparelho, e o balde acerta as mesmas áreas.
     =================================================================== */
  const BW=640,BH=480;
  /* 12 cores: duas fileiras de 6 com botões de 48 px até em telas de 360 px */
  const INK=[['#14121a','Preto'],['#6b6b78','Cinza'],['#ffffff','Branco'],['#d7263d','Vermelho'],['#ff7a1a','Laranja'],['#ffd21f','Amarelo'],['#2fb457','Verde'],
    ['#5ac8fa','Azul-claro'],['#1f5fd6','Azul'],['#7b3fc4','Roxo'],['#ff6fb5','Rosa'],['#8a5a2b','Marrom']];
  const WHITE_I=2,SIZES=[4,10,20,38],SIZEN=['Fino','Médio','Grosso','Enorme'];
  const MAXOPS=700,MAXPTS=12000,TOL=64,EDGE=170;
  const RGB=INK.map(([h])=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
  const U32=RGB.map(([r,g,b])=>(0xff000000|(b<<16)|(g<<8)|r)>>>0);
  const inX=x=>int(x,0,BW-1),inY=y=>int(y,0,BH-1);

  function makeBoard(){
    const cv=document.createElement('canvas');cv.width=BW;cv.height=BH;
    const ctx=cv.getContext('2d',{alpha:false}),img=ctx.createImageData(BW,BH),buf=new Uint32Array(img.data.buffer);
    const seen=new Uint8Array(BW*BH);
    let ops=[],pts=0,ck=[],dirty=null;
    const mark=(a,b,c,d)=>{if(!dirty)dirty=[a,b,c,d];else{dirty[0]=Math.min(dirty[0],a);dirty[1]=Math.min(dirty[1],b);dirty[2]=Math.max(dirty[2],c);dirty[3]=Math.max(dirty[3],d)}};
    const wipe=()=>{buf.fill(U32[WHITE_I]);mark(0,0,BW,BH)};
    /* cápsula com borda suavizada */
    function seg(x0,y0,x1,y1,ci,w){
      const r=SIZES[w]/2,R=r+1,[cr,cg,cb]=RGB[ci],solid=U32[ci],dx=x1-x0,dy=y1-y0,L2=dx*dx+dy*dy;
      const ya=Math.max(0,Math.floor(Math.min(y0,y1)-R)),yb=Math.min(BH-1,Math.ceil(Math.max(y0,y1)+R));
      const xa=Math.max(0,Math.floor(Math.min(x0,x1)-R)),xb=Math.min(BW-1,Math.ceil(Math.max(x0,x1)+R));
      if(xa>xb||ya>yb)return;
      for(let y=ya;y<=yb;y++){
        let a=xa,b=xb;
        if(dy){let t0=(y-R-y0)/dy,t1=(y+R-y0)/dy;if(t0>t1){const t=t0;t0=t1;t1=t}t0=Math.max(0,t0);t1=Math.min(1,t1);if(t0>t1){t0=t1=dy>0?(y<y0?0:1):(y>y0?0:1)}
          const p=x0+dx*t0,q=x0+dx*t1;a=Math.max(xa,Math.floor(Math.min(p,q)-R));b=Math.min(xb,Math.ceil(Math.max(p,q)+R))}
        const row=y*BW;
        for(let x=a;x<=b;x++){
          let t=L2?((x-x0)*dx+(y-y0)*dy)/L2:0;t=t<0?0:t>1?1:t;
          const ex=x-x0-dx*t,ey=y-y0-dy*t,cov=r+.5-Math.sqrt(ex*ex+ey*ey);
          if(cov<=0)continue;
          const i=row+x;
          if(cov>=1){buf[i]=solid;continue}
          const o=buf[i],or=o&255,og=(o>>>8)&255,ob=(o>>>16)&255;
          buf[i]=(0xff000000|(Math.round(ob+(cb-ob)*cov)<<16)|(Math.round(og+(cg-og)*cov)<<8)|Math.round(or+(cr-or)*cov))>>>0;
        }
      }
      mark(xa,ya,xb+1,yb+1);
    }
    /* balde por varredura de linhas: pilha própria, sem recursão */
    function flood(sx,sy,ci){
      const col=U32[ci],start=sy*BW+sx,target=buf[start];if(target===col)return false;
      const tr=target&255,tg=(target>>>8)&255,tb=(target>>>16)&255;
      const diff=v=>v===target?0:Math.max(Math.abs((v&255)-tr),Math.abs(((v>>>8)&255)-tg),Math.abs(((v>>>16)&255)-tb));
      const ok=i=>!seen[i]&&(buf[i]===target||diff(buf[i])<=TOL);
      seen.fill(0);
      const st=[start];let x0=sx,x1=sx,y0=sy,y1=sy;
      while(st.length){
        let i=st.pop();if(!ok(i))continue;
        const y=(i/BW)|0,row=y*BW;let x=i-row;
        while(x>0&&ok(row+x-1))x--;
        let up=false,down=false;
        for(;x<BW&&ok(row+x);x++){
          i=row+x;seen[i]=1;buf[i]=col;
          if(x<x0)x0=x;if(x>x1)x1=x;
          if(y>0){const m=ok(i-BW);if(m&&!up)st.push(i-BW);up=m}
          if(y<BH-1){const m=ok(i+BW);if(m&&!down)st.push(i+BW);down=m}
        }
        if(y<y0)y0=y;if(y>y1)y1=y;
      }
      /* um pixel a mais nas bordas suavizadas, para não sobrar contorno claro */
      const edge=[];
      for(let y=Math.max(0,y0-1);y<=Math.min(BH-1,y1+1);y++)for(let x=Math.max(0,x0-1);x<=Math.min(BW-1,x1+1);x++){
        const i=y*BW+x;if(seen[i])continue;
        if(((x>0&&seen[i-1]===1)||(x<BW-1&&seen[i+1]===1)||(y>0&&seen[i-BW]===1)||(y<BH-1&&seen[i+BW]===1))&&diff(buf[i])<=EDGE)edge.push(i);
      }
      edge.forEach(i=>buf[i]=col);
      mark(Math.max(0,x0-1),Math.max(0,y0-1),Math.min(BW,x1+2),Math.min(BH,y1+2));
      return true;
    }
    function paint(o,from=0){
      if(o.k==='c')wipe();
      else if(o.k==='f')flood(o.x,o.y,o.c);
      else{const p=o.p;if(from===0)seg(p[0],p[1],p[0],p[1],o.c,o.w);for(let i=Math.max(2,from);i<p.length;i+=2)seg(p[i-2],p[i-1],p[i],p[i+1],o.c,o.w)}
    }
    /* guarda o desenho a cada 25 operações para o desfazer não repintar tudo */
    function checkpoint(){if(ops.length&&ops.length%25===0&&!ck.some(c=>c.n===ops.length)){ck.push({n:ops.length,d:buf.slice()});if(ck.length>5)ck.shift()}}
    function rebuild(){
      ck=ck.filter(c=>c.n<=ops.length);const c=ck[ck.length-1];
      if(c){buf.set(c.d);mark(0,0,BW,BH)}else wipe();
      for(let i=c?c.n:0;i<ops.length;i++)paint(ops[i]);
    }
    /* delta: ['s',id,cor,tam,[x,y,…]] · ['f',cor,x,y] · ['u'] · ['c']. Devolve false se for inválido */
    function apply(d){
      if(!Array.isArray(d))return false;
      if(d[0]==='s'){
        const[,id,c,w,p]=d;
        if(!int(id,0,1e9)||!int(c,0,INK.length-1)||!int(w,0,SIZES.length-1)||!Array.isArray(p)||p.length<2||p.length%2||p.length>400||pts+p.length/2>MAXPTS)return false;
        for(let i=0;i<p.length;i+=2)if(!inX(p[i])||!inY(p[i+1]))return false;
        const last=ops[ops.length-1];
        if(last&&last.k==='s'&&last.id===id&&last.c===c&&last.w===w){const n=last.p.length;for(const v of p)last.p.push(v);paint(last,n)}
        else{if(ops.length>=MAXOPS)return false;checkpoint();const o={k:'s',id,c,w,p:p.slice()};ops.push(o);paint(o)}
        pts+=p.length/2;return true;
      }
      if(d[0]==='f'){const[,c,x,y]=d;if(!int(c,0,INK.length-1)||!inX(x)||!inY(y)||ops.length>=MAXOPS)return false;checkpoint();const o={k:'f',c,x,y};ops.push(o);paint(o);return true}
      if(d[0]==='c'){if(!ops.length||ops[ops.length-1].k==='c'||ops.length>=MAXOPS)return false;checkpoint();ops.push({k:'c'});wipe();return true}
      if(d[0]==='u'){const o=ops.pop();if(!o)return false;if(o.k==='s')pts-=o.p.length/2;rebuild();return true}
      return false;
    }
    wipe();
    return{apply,buf,
      get ops(){return ops},get points(){return pts},
      reset(){ops=[];pts=0;ck=[];wipe()},
      load(list){this.reset();let id=0;for(const o of list){if(o.k==='s'){for(let i=0;i<o.p.length;i+=400)apply(['s',id,o.c,o.w,o.p.slice(i,i+400)]);id++}else apply(o.k==='f'?['f',o.c,o.x,o.y]:['c'])}return this},
      canvas(){if(dirty){const[a,b,c,d]=dirty;dirty=null;ctx.putImageData(img,0,0,a,b,c-a,d-b)}return cv},
      thumb(w=160){const t=document.createElement('canvas');t.width=w;t.height=Math.round(w*BH/BW);const g=t.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(this.canvas(),0,0,t.width,t.height);return t.toDataURL('image/png')},
      hash(){let h=2166136261;for(let i=0;i<buf.length;i++){h^=buf[i];h=Math.imul(h,16777619)}return h>>>0}
    };
  }
  /* livro de operações compacto para viajar: traços em diferenças */
  function packOps(ops){
    return ops.map(o=>{if(o.k==='f')return['f',o.c,o.x,o.y];if(o.k==='c')return['c'];
      const p=o.p,q=[p[0],p[1]];for(let i=2;i<p.length;i++)q.push(p[i]-p[i-2]);return['s',o.c,o.w,q]});
  }
  function unpackOps(list){
    if(!Array.isArray(list))return[];
    const out=[];let total=0;
    for(const a of list.slice(0,MAXOPS)){
      if(!Array.isArray(a))continue;
      if(a[0]==='c')out.push({k:'c'});
      else if(a[0]==='f'){if(int(a[1],0,INK.length-1)&&inX(a[2])&&inY(a[3]))out.push({k:'f',c:a[1],x:a[2],y:a[3]})}
      else if(a[0]==='s'){
        const q=a[3];if(!int(a[1],0,INK.length-1)||!int(a[2],0,SIZES.length-1)||!Array.isArray(q)||q.length<2||q.length%2)continue;
        const p=[];let x=0,y=0,ok=true;
        for(let i=0;i<q.length&&total<MAXPTS;i+=2){if(!Number.isInteger(q[i])||!Number.isInteger(q[i+1])){ok=false;break}x=i?x+q[i]:q[i];y=i?y+q[i+1]:q[i+1];if(!inX(x)||!inY(y)){ok=false;break}p.push(x,y);total++}
        if(ok&&p.length)out.push({k:'s',c:a[1],w:a[2],p});
      }
    }
    return out;
  }
  /* nota do Rascunho Rápido: cobertura da folha e quantidade de traço. Não reconhece o desenho. */
  function draftScore(board){
    let ops=board.ops;const lc=ops.map(o=>o.k).lastIndexOf('c');if(lc>=0)ops=ops.slice(lc+1);
    const strokes=ops.filter(o=>o.k==='s'&&o.c!==WHITE_I),fills=ops.filter(o=>o.k==='f'&&o.c!==WHITE_I);
    let len=0;const cells=new Set(),cols=new Set([...strokes,...fills].map(o=>o.c));
    strokes.forEach(o=>{for(let i=0;i<o.p.length;i+=2){cells.add((o.p[i]/80|0)+','+(o.p[i+1]/80|0));if(i){const dx=o.p[i]-o.p[i-2],dy=o.p[i+1]-o.p[i-1];len+=Math.sqrt(dx*dx+dy*dy);
      const n=Math.floor(Math.max(Math.abs(dx),Math.abs(dy))/60);for(let k=1;k<=n;k++)cells.add(((o.p[i-2]+dx*k/(n+1))/80|0)+','+((o.p[i-1]+dy*k/(n+1))/80|0))}}});
    let ink=0;const b=board.buf,white=U32[WHITE_I];for(let i=0;i<b.length;i+=3)if(b[i]!==white)ink++;ink/=Math.ceil(b.length/3);
    const spread=Math.round(Math.min(1,cells.size/26)*35);
    const trace=Math.round(Math.min(1,len/4500)*25+Math.min(1,strokes.length/16)*15);
    const cover=Math.round(15*(ink<.08?ink/.08:ink>.6?Math.max(0,(1-ink)/.4):1));
    const color=Math.round(Math.min(4,cols.size)/4*10);
    let total=spread+trace+cover+color;if(!strokes.length)total=Math.min(total,fills.length?8:0);
    return{total,spread,trace,cover,color,ink:Math.round(ink*100),strokes:strokes.length,colors:cols.size};
  }
  /* distância de edição (com troca de letras vizinhas) */
  function editDist(a,b){
    const m=a.length,n=b.length;if(!m)return n;if(!n)return m;
    const d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);for(let j=0;j<=n;j++)d[0][j]=j;
    for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){const c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}
    return d[m][n];
  }
  /* 'ok' acertou · 'near' quase (ou a frase entrega a palavra) · 'no' errou */
  function judge(word,guess){
    const w=norm(word),g=norm(guess);if(!g)return'no';if(g===w)return'ok';
    if(w.length>=3&&g.includes(w))return'near';
    if(g.length>=3&&w.includes(g)&&g.length>=w.length-2)return'near';
    return editDist(w,g)<=(w.length>7?2:1)?'near':'no';
  }
  const DWORDS=('GATO CACHORRO PEIXE PÁSSARO COBRA ARANHA BORBOLETA ELEFANTE GIRAFA LEÃO TARTARUGA CORUJA MORCEGO SAPO COELHO PORCO VACA CAVALO PINGUIM POLVO TUBARÃO BALEIA CARACOL ABELHA FORMIGA '+
    'CASA CASTELO IGREJA PONTE FAROL BARRACA PRÉDIO PIRÂMIDE IGLU MOINHO PORTA JANELA ESCADA CAMA CADEIRA MESA SOFÁ ESPELHO LÂMPADA RELÓGIO CHAVE CADEADO VASSOURA BALDE '+
    'ÁRVORE FLOR COGUMELO CACTO MONTANHA VULCÃO ILHA CACHOEIRA RIO SOL LUA ESTRELA NUVEM CHUVA RAIO ARCO-ÍRIS NEVE FOGUEIRA CAVERNA DESERTO '+
    'CARRO ÔNIBUS TREM AVIÃO BARCO NAVIO BICICLETA MOTO FOGUETE BALÃO SUBMARINO HELICÓPTERO TRATOR SKATE '+
    'BOLO PIZZA SORVETE MAÇÃ BANANA UVA MELANCIA ABACAXI CENOURA PÃO QUEIJO OVO PIPOCA PIRULITO HAMBÚRGUER XÍCARA GARFO PANELA '+
    'CHAPÉU ÓCULOS SAPATO LUVA GRAVATA COROA ANEL MOCHILA GUARDA-CHUVA BOTA CAMISA '+
    'LIVRO LÁPIS TESOURA CANETA PINCEL RÉGUA MARTELO SERRA PREGO ÂNCORA BÚSSOLA LUPA TELESCÓPIO LANTERNA VELA SINO TAMBOR VIOLÃO PIANO FLAUTA '+
    'CELULAR COMPUTADOR CÂMERA ROBÔ TELEVISÃO RÁDIO PILHA ÍMÃ ENGRENAGEM '+
    'FANTASMA CAVEIRA BRUXA VAMPIRO DRAGÃO SEREIA UNICÓRNIO MÚMIA ZUMBI ANJO FADA ALIENÍGENA MONSTRO PIRATA PALHAÇO ASTRONAUTA REI DETETIVE NINJA '+
    'ESPADA ESCUDO ARCO FLECHA VARINHA CALDEIRÃO POÇÃO GRIMÓRIO AMULETO PORTAL TÚMULO TOCHA BAÚ MAPA DIAMANTE MOEDA MÁSCARA PEGADA '+
    'CORAÇÃO MÃO PÉ OLHO NARIZ ORELHA DENTE BIGODE '+
    'BOLA TROFÉU MEDALHA PIPA DADO XADREZ PRESENTE BEXIGA PISCINA ESCORREGADOR BALANÇO').split(' ');
  const PHRASES=['Um gato lendo um grimório','Um detetive procurando a própria lupa','Um fantasma com medo do escuro','Um dragão tomando sopa','Uma bruxa andando de bicicleta',
    'Um polvo tocando piano','O Mestre escondendo um dado','Uma lua usando óculos escuros','Um astronauta pescando estrelas','Um zumbi na aula de dança',
    'Um castelo flutuando numa nuvem','Um pinguim vendendo sorvete','Uma caveira fazendo aniversário','Um cavaleiro fugindo de uma galinha','Um robô regando flores',
    'Um vampiro no dentista','Uma sereia no sofá','Um mago que perdeu o chapéu','Um cachorro dirigindo um ônibus','Um vulcão soltando pipocas'];

  const ICO={b:'M3 21c0-4 2-6 5-6l1 1c0 3-2 5-6 5zM10 13l9-10c1.5-1.5 3.500.5 2 2l-10 9z',e:'M3 17l10-11 8 7-6 7H8zM8 18h6l1-1-5-5-4 4.500z',
    f:'M5 11l7-8 8 8-7 8zM4 12l9-1h6l-6 6zM20.500 14s2.500 3 2.500 4.500a2.5 2.5 0 11-5 0c0-1.500 2.500-4.500 2.500-4.500z',
    u:'M9 4v4h4a7 7 0 017 7 7 7 0 01-7 7H7v-3.500h6a3.500 3.500 0 000-7H9v4L2 10z',c:'M9 2h6l1 2h5v3H3V4h5zM5 9h14l-1.500 13h-11z'};
  const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${ICO[k]}"/></svg>`;

  /* ---------- a caneta: ferramentas, toque e teclado ---------- */
  function drawKit({board,can,emit}){
    const K={tool:'b',c:0,s:1,pid:null,id:1,last:null,fillAt:0,clearAt:0,full:false};
    const push=d=>{if(!board.apply(d)){if(d[0]==='s'||d[0]==='f')K.full=true;return false}if(d[0]==='u'||d[0]==='c')K.full=false;emit(d);return true};
    const pt=(x,y)=>[Math.round(clamp12(x,0,BW-1)),Math.round(clamp12(y,0,BH-1))];
    const color=()=>K.tool==='e'?WHITE_I:K.c;
    function ptr(type,x,y,e){
      const id=e?.pointerId??0;
      if(type==='down'){
        if(!can()||K.pid!==null||(e&&e.pointerType==='mouse'&&e.button>0))return;
        const p=pt(x,y);
        if(K.tool==='f'){if(NOW()-K.fillAt<150)return;K.fillAt=NOW();push(['f',K.c,p[0],p[1]]);return}
        K.pid=id;K.id++;K.last=p;push(['s',K.id,color(),K.s,p]);
      }else if(type==='move'){
        if(K.pid!==id)return;if(!can()){K.pid=null;return}
        let raw=[[x,y]];
        const ev=e&&e.getCoalescedEvents?e.getCoalescedEvents():null;
        if(ev&&ev.length>1&&MG.cv){const r=MG.cv.getBoundingClientRect();raw=ev.map(q=>[(q.clientX-r.left)*MG.W/r.width,(q.clientY-r.top)*MG.H/r.height])}
        const add=[];
        raw.forEach(([a,b])=>{const p=pt(a,b),dx=p[0]-K.last[0],dy=p[1]-K.last[1];if(dx*dx+dy*dy>=5){add.push(p[0],p[1]);K.last=p}});
        if(add.length)push(['s',K.id,color(),K.s,add.slice(-200)]);
      }else if(K.pid===id)K.pid=null;
    }
    function act(a){
      if(!can())return false;
      const[k,v]=a.split(':');
      if(k==='c'){K.c=+v;if(K.tool==='e')K.tool='b'}
      else if(k==='s')K.s=+v;
      else if(k==='t')K.tool=v;
      else if(k==='undo'){K.pid=null;push(['u'])}
      else if(k==='clear'){K.pid=null;if(NOW()-K.clearAt>3000){K.clearAt=NOW()}else{K.clearAt=0;push(['c'])}}
      else return false;
      if(!window.T3?.mesasArte?.cria('gartic')?.evento('ui_toque'))window.GFX60.som('ui_toque','click');return true;
    }
    function html(){
      return`<div class="l8-tools"><div class="l8-pal" role="group" aria-label="Cores">${INK.map(([h,n],i)=>`<button type="button" class="l8-ink" data-act="c:${i}" style="--ink:${h}" aria-label="${n}" title="${n}" aria-pressed="false"></button>`).join('')}</div>
        <div class="l8-kit" role="group" aria-label="Ferramentas">${[['b','Pincel','B'],['e','Borracha','E'],['f','Balde','G']].map(([k,n,a])=>`<button type="button" class="l8-btn ico" data-act="t:${k}" aria-label="${n}" title="${n} (${a})" aria-pressed="false">${svg(k)}</button>`).join('')}${SIZES.map((z,i)=>`<button type="button" class="l8-btn ico" data-act="s:${i}" aria-label="Pincel ${SIZEN[i]}" title="${SIZEN[i]} (${i+1})" aria-pressed="false"><i class="l8-sz" style="--sz:${[6,10,17,26][i]}px"></i></button>`).join('')}<button type="button" class="l8-btn ico" data-act="undo" aria-label="Desfazer" title="Desfazer (Ctrl+Z)">${svg('u')}</button><button type="button" class="l8-btn ico l8-clear" data-act="clear" aria-label="Limpar a tela" title="Limpar a tela (dois toques)">${svg('c')}</button></div></div>`;
    }
    function sync(root){
      const tools=root&&root.querySelector('.l8-tools');if(!tools)return;
      const on=can(),armed=NOW()-K.clearAt<3000;
      tools.querySelectorAll('[data-act]').forEach(b=>{
        const[k,v]=b.dataset.act.split(':');setOff(b,!on);
        const sel=k==='c'?K.c===+v&&K.tool!=='e':k==='s'?K.s===+v:k==='t'?K.tool===v:null;
        if(sel!==null&&b.getAttribute('aria-pressed')!==String(sel))b.setAttribute('aria-pressed',String(sel));
      });
      const cl=tools.querySelector('.l8-clear');
      if(cl&&cl.classList.contains('armed')!==armed){cl.classList.toggle('armed',armed);cl.innerHTML=armed?'<span>Limpar?</span>':svg('c');cl.setAttribute('aria-label',armed?'Confirmar: limpar a tela':'Limpar a tela')}
    }
    function key(code){const a={KeyB:'t:b',KeyE:'t:e',KeyG:'t:f',Digit1:'s:0',Digit2:'s:1',Digit3:'s:2',Digit4:'s:3'}[code];return a?act(a):false}
    const onKey=e=>{
      /* a partida foi trocada sem aviso ("Jogar de novo"): este ouvinte sai sozinho */
      if(MG.g&&MG.g.kit?.K!==K){window.removeEventListener('keydown',onKey,true);return}
      if(!(e.ctrlKey||e.metaKey)||e.code!=='KeyZ'||!MG.open||MG.view!=='game')return;
      const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
      if(!can())return;e.preventDefault();act('undo');
    };
    window.addEventListener('keydown',onKey,true);
    return{K,ptr,act,html,sync,key,stop(){K.pid=null},destroy(){window.removeEventListener('keydown',onKey,true)}};
  }

  /* cartão desenhado no canvas quando não há desenho para mostrar */
  function cardScene(x,title,text,sub,acc='#7fe3ff'){
    const G=window.GFX60;
    const bg=G.bake('l8:gt:card:'+(window.T3?.mesasArte?.cria('gartic')?.chave()||0),BW,BH,g=>{G.fillTile(g,G.tile('pergaminho',{size:96,a:'#241a3f',b:'#0d0819',seed:23}),0,0,BW,BH);
      window.T3?.mesasArte?.cria('gartic')?.cobre(g,'atelie',0,0,BW,BH);
      const v=g.createRadialGradient(BW/2,BH/2,30,BW/2,BH/2,BW*.7);v.addColorStop(0,'rgba(110,90,190,.3)');v.addColorStop(1,'rgba(3,0,10,.75)');g.fillStyle=v;g.fillRect(0,0,BW,BH);
      g.strokeStyle='rgba(255,211,107,.5)';g.lineWidth=3;g.strokeRect(10,10,BW-20,BH-20);g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1;g.strokeRect(18,18,BW-36,BH-36);
      G.sigils.forEach((s,i)=>G.icon(g,s,BW/2-96+i*48,BH-52,26,'rgba(255,211,107,.5)'))});
    x.drawImage(bg,0,0,BW,BH);
    G.hud.text(x,title,BW/2,66,{size:30,al:'center',w:900,col:acc,max:BW-60,min:13});
    if(text){
      let s=G.fs(40,16);x.save();x.textAlign='center';x.textBaseline='middle';
      let lines;do{x.font=`800 ${s}px "IBM Plex Sans",system-ui,sans-serif`;lines=wrapText(x,text,BW-90);if(lines.length*s*1.25<=240)break;s-=2}while(s>16);
      const lh=s*1.25,y0=BH*.52-lh*(lines.length-1)/2;x.fillStyle='#ffffff';x.lineWidth=5;x.strokeStyle='rgba(0,0,0,.7)';x.lineJoin='round';
      lines.forEach((l,i)=>{x.strokeText(l,BW/2,y0+i*lh);x.fillText(l,BW/2,y0+i*lh)});x.restore();
    }
    if(sub)G.hud.text(x,sub,BW/2,BH-100,{size:20,al:'center',col:'#e6d8ff',max:BW-60,min:11});
  }

  /* ---------- pedaços: transferências grandes, numeradas e (quando há chave) cifradas ---------- */
  const PART=4800,MAXPARTS=64;
  function courier(send){
    const q=[],cache={};let last=0;
    return{
      async put(x,obj,pub,extra={}){
        if(cache[x])return;cache[x]={parts:[],extra,ready:false};
        let body=JSON.stringify(obj),head=null;
        if(pub&&pub.n&&Box.ok()){
          const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
          const aes=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt']);
          body=b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,new TextEncoder().encode(body)));
          head={k:await Box.seal(pub,{r:b64(raw)}),iv:b64(iv)};
        }
        const parts=[];for(let i=0;i<body.length;i+=PART)parts.push(body.slice(i,i+PART));
        cache[x]={parts,head,extra,ready:true};parts.forEach((_,i)=>q.push([x,i]));
      },
      again(x,miss){
        const c=cache[x];if(!c||!c.ready)return;
        const list=Array.isArray(miss)&&miss.length?miss.slice(0,MAXPARTS):c.parts.map((_,i)=>i);
        list.forEach(i=>{if(int(i,0,c.parts.length-1)&&!q.some(e=>e[0]===x&&e[1]===i))q.push([x,i])});
      },
      tick(){
        if(!q.length||NOW()-last<(FAST()?15:90))return;last=NOW();
        const[x,i]=q.shift(),c=cache[x];if(!c)return;
        send({x,i,z:c.parts.length,d:c.parts[i],...(i===0&&c.head?{h:c.head}:{}),...c.extra});
      },
      has:x=>!!cache[x],busy:x=>x?q.some(e=>e[0]===x)||(cache[x]&&!cache[x].ready):q.length>0,size:x=>cache[x]?.parts.length||0
    };
  }
  function mailbox(priv,done){
    const box={};
    return{
      take(p){
        const{x,i,z,d}=p;
        if(typeof x!=='string'||x.length>60||!int(z,1,MAXPARTS)||!int(i,0,z-1)||typeof d!=='string'||d.length>PART)return;
        const r=box[x]||(box[x]={z,parts:[],got:0,head:null,at:0,done:false,busy:false});
        if(r.done||r.busy||r.z!==z)return;
        if(r.parts[i]==null){r.parts[i]=d;r.got++}
        if(i===0&&p.h)r.head=p.h;
        r.at=NOW();
        if(r.got<z)return;
        r.busy=true;
        /* quem recebe pode recusar (false): aí a caixa é esquecida e o envio verdadeiro ainda entra */
        const body=r.parts.join(''),drop=()=>{delete box[x]},finish=obj=>{r.done=true;r.busy=false;r.parts=[];if(done(x,obj)===false)drop()};
        if(!r.head){try{finish(JSON.parse(body))}catch(e){drop()}return}
        const key=priv();if(!key){drop();return}
        (async()=>{
          const o=await Box.open(key,r.head.k);
          const aes=await crypto.subtle.importKey('raw',unb64(o.r),{name:'AES-GCM'},false,['decrypt']);
          const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(String(r.head.iv).slice(0,40))},aes,unb64(body));
          finish(JSON.parse(new TextDecoder().decode(clear)));
        })().catch(e=>{console.warn('[esboco] pedaços',e);drop()});
      },
      done:x=>!!box[x]?.done,
      quiet(x){const r=box[x];return r?NOW()-r.at:Infinity},
      miss(x){const r=box[x];if(!r)return null;const m=[];for(let i=0;i<r.z;i++)if(r.parts[i]==null)m.push(i);return m}
    };
  }

  const GTMODE={classico:{n:'Gartic Clássico',ico:'🎨',d:'Um desenha a palavra secreta, os outros chutam.'},telefone:{n:'Telefone Sem Fio',ico:'📞',d:'Frase vira desenho, que vira frase. No fim, o álbum. De 3 a 6 pessoas.'},
    rascunho:{n:'Rascunho Rápido',ico:'⏱️',d:'Desenhe temas sorteados contra o relógio.'}};
  const TELMIN=3;
  const timerChip=(sec,warn=15)=>({icon:'relogio',value:sec+' s',tone:sec<=5?'bad':sec<=warn?'warn':null});

  /* base comum das três modalidades: lousa, painel, caneta e geometria */
  function gtBase(C,sub){
    const G=window.GFX60,panel=mount('l8-gt','Controles do Esboço Oculto');
    G.skin({acc:'#7fe3ff'});
    const board=makeBoard();
    MG.W=BW;MG.H=BH;
    return{G,panel,board,intro:{title:'Esboço Oculto',sub,acc:'#7fe3ff'},
      showBoard(x){x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(board.canvas(),0,0,BW,BH)},
      view(id){const g=panel?.closest('.mg-game');if(g&&g.dataset.view!==id){g.dataset.view=id;const m=document.getElementById('mgMain');if(m)m.scrollTop=0;if(panel)panel.scrollTop=0}}
    };
  }

  /* =================== Rascunho Rápido (solo) =================== */
  function gtRascunho(C){
    const B=gtBase(C,GTMODE.rascunho.n),{G,panel,board}=B,o=C.room.opt||{},di=GI(C.gd);
    const ROUNDS=[3,5,8].includes(+o.r)?+o.r:3,TIME=[75,60,45,35][di]*1000,TARGET=[35,45,55,65][di];
    const S={ph:'wait',r:0,word:'',dl:0,res:[],used:[],cur:null};
    const kit=drawKit({board,can:()=>S.ph==='draw'&&!MG.over,emit(){}});
    function next(){
      if(S.r>=ROUNDS)return finish();
      S.r++;let w;do w=window.__gtWord||DWORDS[rndInt(DWORDS.length)];while(S.used.includes(w)&&!window.__gtWord);S.used.push(w);
      S.word=w;board.reset();kit.stop();S.ph='draw';S.dl=NOW()+TIME;GFX60.som('jg_vez','activate');
    }
    function deliver(){
      if(S.ph!=='draw')return;
      kit.stop();const left=Math.max(0,S.dl-NOW()),s=draftScore(board);
      s.fast=s.total>=50&&left>TIME*.25?5:0;s.total=Math.min(100,s.total+s.fast);s.word=S.word;s.thumb=board.thumb(160);
      S.cur=s;S.res.push(s);S.ph='score';S.dl=NOW()+45000;fx5(s.total>=TARGET?'mgWin':'confirm');
      const got=[];if(s.colors>=8)got.push('gt_paleta');if(s.total>=70)got.push('gt_nota');unlock(C,'gt',got);
      if(s.total>=TARGET)G.emit('confete',BW/2,BH*.4,{amount:.6});
    }
    function finish(){
      if(S.ph==='over')return;S.ph='over';
      const avg=Math.round(S.res.reduce((a,q)=>a+q.total,0)/Math.max(1,S.res.length)),me=C.players[0]||{},drawn=S.res.some(q=>q.strokes);
      if(drawn)unlock(C,'gt',['gt_traco']);
      const html=`<table class="r38-t"><caption>Rascunho Rápido: nota de cobertura e traço</caption><thead><tr><th scope="col">Tema</th><th scope="col">Desenho</th><th scope="col">Nota</th></tr></thead><tbody>${S.res.map(q=>`<tr><th scope="row">${esc(q.word)}</th><td><img class="l8-mini" src="${q.thumb}" alt="Seu desenho de ${esc(q.word)}" width="80" height="60"></td><td>${q.total}</td></tr>`).join('')}</tbody></table><p>A nota mede cobertura da folha, quantidade de traço e cores. Ela não reconhece o que foi desenhado. Meta desta dificuldade: média ${TARGET}.</p>`;
      C.finish({title:avg>=TARGET?`Média ${avg}: meta batida`:`Média ${avg}: a meta era ${TARGET}`,rows:[{u:C.me,n:me.n||'Você',c:me.c||0,s:avg,st:`média ${avg}`,w:avg>=TARGET}],unit:'pts',html});
    }
    panel?.addEventListener('click',e=>{
      const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act;
      if(a==='deliver')deliver();else if(a==='next'){if(S.ph==='score')next()}else kit.act(a);
      paint();
    });
    function paint(){
      if(!panel)return;
      if(S.ph==='score'){
        const s=S.cur;B.view('score');
        paintPanel(panel,'score'+S.r,`<p class="l8-msg" role="status">${esc(s.word)}: nota ${s.total} de 100.</p><ul class="l8-score"><li><span>Folha ocupada pelo traço</span><b>${s.spread}/35</b></li><li><span>Quantidade de traço</span><b>${s.trace}/40</b></li><li><span>Cobertura de tinta (${s.ink}%)</span><b>${s.cover}/15</b></li><li><span>Cores usadas (${s.colors})</span><b>${s.color}/10</b></li>${s.fast?`<li><span>Entrega adiantada</span><b>+${s.fast}</b></li>`:''}</ul><p class="l8-note">A nota é de cobertura e traço: o jogo não reconhece o desenho.</p><div class="l8-row"><button type="button" class="l8-btn primary" data-act="next">${S.r>=ROUNDS?'Ver o resultado':'Próximo tema'}</button></div>`);
      }else if(S.ph!=='over'){
        B.view('draw');
        paintPanel(panel,'draw',`<p class="l8-msg" role="status"></p>${kit.html()}<div class="l8-row"><button type="button" class="l8-btn primary" data-act="deliver">Entregar desenho</button></div><p class="l8-note">Nota por cobertura e traço: o jogo não reconhece o desenho.</p>`);
        setText(panel.querySelector('.l8-msg'),S.ph==='wait'?'Preparando a folha…':kit.K.full?'A folha atingiu o limite de traços. Desfaça ou limpe.':`Desenhe: ${S.word}`);
        setOff(panel.querySelector('[data-act=deliver]'),S.ph!=='draw');
        kit.sync(panel);
      }
    }
    function tick(){
      if(NOW()<C.t0||S.ph==='over')return;
      if(S.ph==='wait')next();else if(S.ph==='draw'&&NOW()>=S.dl)deliver();else if(S.ph==='score'&&NOW()>=S.dl)next();
    }
    let alive=null;
    const inst={
      l8:'gartic',mode:'rascunho',gid:()=>C.t0,st:()=>S,board:()=>board,kit,
      g60intro:B.intro,deliver,
      step(){alive?.beat();tick();if(S.ph==='over')return;
        const sec=Math.max(0,Math.ceil((S.dl-NOW())/1000));
        C.hud(G.chips([{icon:'estrela',label:'tema',value:`${Math.max(1,S.r)}/${ROUNDS}`},S.word?{icon:'alvo',value:S.word,tone:'ok'}:null,S.ph==='draw'?timerChip(sec):null,
          S.res.length?{icon:'trofeu',label:'média',value:Math.round(S.res.reduce((a,q)=>a+q.total,0)/S.res.length)}:null]));
        paint()},
      draw(x){if(S.ph==='wait'){cardScene(x,'Rascunho Rápido','Um tema, um relógio e a folha em branco.','');return}B.showBoard(x)},
      ptr:kit.ptr,key(code,down){if(down&&kit.key(code))paint()},msg(){},left(){},
      reward(){const row=MG.over?.rows?.[0];if(!row)return null;const ob=Math.min(60,Math.round(row.s/4*gdMul38(C.gd)*(S.res.length/3)));return{ob,xp:Math.round(ob*.6),why:`${S.res.length} desenhos, média ${row.s}`}},
      end(){alive?.stop();kit.destroy()}
    };
    alive=keepAlive(inst,tick);
    return inst;
  }

  /* =================== Gartic Clássico (mesa) =================== */
  function gtClassico(C){
    const B=gtBase(C,GTMODE.classico.n),{G,panel,board}=B,o=C.room.opt||{},host=!!C.host,gid=C.t0,di=GI(C.gd);
    const ROUNDS=[1,2,3].includes(+o.r)?+o.r:2,HINTS=o.h!=='n',TIME=[100,80,70,55][di]*1000,TPICK=15000,TREV=()=>FAST()?600:6000;
    const S={ph:'wait',turn:0,round:1,order:C.players.map(p=>p.u),di:-1,drawer:'',choices:[],pick:-1,word:'',pattern:'',hints:0,dl:0,used:[],chat:[],ack:{},sec:null,why:'',seats:C.players.map(p=>({u:p.u,n:p.n,c:p.c,score:0,gone:false,got:false,key:null,plain:false,hits:0})),key:null,priv:null,plain:false,wait:0,dirty:true,sent:0,seq:0,k:0,mids:{}};
    const L={V:null,at:0,seq:0,key:null,keyAt:0,turn:-1,secSig:'',words:null,pend:[],pickReq:null,draft:'',seen:{},wsent:[]};
    /* traços: o que sai deste aparelho e o que chegou, por turno */
    const N={out:[],log:[],last:0,next:0,buf:{},gapAt:0,askAt:0,tailAt:0,lastRe:0,future:[]};
    if(host){if(Box.ok())Box.pair().then(k=>{S.key=k.pub;S.priv=k.priv;S.dirty=true}).catch(()=>{S.plain=true});else S.plain=true}
    else myKey(L);
    const touch=()=>{S.dirty=true};
    const meV=()=>L.V&&L.V.players.find(p=>p.u===C.me);
    const left=()=>L.V?Math.max(0,L.V.left-(host?0:NOW()-L.at)):0;
    const amDrawer=()=>!!L.V&&L.V.drawer===C.me;
    const kit=drawKit({board,can:()=>!MG.over&&amDrawer()&&L.V.ph==='draw'&&L.V.turn===L.turn&&left()>0,emit:d=>N.out.push(d)});

    /* ---------- traços na rede ---------- */
    function resetTurn(t){
      L.turn=t;board.reset();kit.stop();N.out=[];N.log=[];N.next=0;N.buf={};N.gapAt=0;N.tailAt=0;L.draft='';L.pend=[];L.pickReq=null;L.words=null;L.secSig='';
      const wait=N.future.filter(m=>m.turn===t);N.future=N.future.filter(m=>m.turn>t);wait.forEach(takeBatch);
    }
    /* junta os traços seguidos num só e limita os pontos por mensagem */
    function flush(){
      if(!N.out.length||NOW()-N.last<60)return;
      const d=[];let n=0;
      while(N.out.length&&d.length<24){
        const q=N.out[0];
        if(q[0]!=='s'){d.push(N.out.shift());continue}
        if(n>=120)break;
        const room=(120-n)*2,take=q[4].slice(0,room),prev=d[d.length-1];
        if(prev&&prev[0]==='s'&&prev[1]===q[1]&&prev[2]===q[2]&&prev[3]===q[3]&&prev[4].length+take.length<=400)for(const v of take)prev[4].push(v);
        else d.push(['s',q[1],q[2],q[3],take.slice()]);
        n+=take.length/2;
        if(take.length<q[4].length){N.out[0]=['s',q[1],q[2],q[3],q[4].slice(take.length)];break}
        N.out.shift();
      }
      N.last=NOW();const k=N.log.length;N.log.push(d);N.next=N.log.length;
      C.send('gtk',{turn:L.turn,n:k,d});
    }
    function takeBatch(p){
      const V=L.V;if(!V||!int(p.turn,0,999)||!int(p.n,0,6000)||!Array.isArray(p.d)||p.d.length>40)return;
      if(p.turn>L.turn){if(N.future.length<400)N.future.push(p);return}
      if(p.turn!==L.turn||p.from!==V.drawer||V.drawer===C.me||p.n<N.next||p.n>N.next+600)return;
      N.buf[p.n]=p.d;pump();
    }
    function pump(){
      while(N.buf[N.next]){const d=N.buf[N.next];delete N.buf[N.next];N.log[N.next]=d;d.forEach(q=>board.apply(q));N.next++;N.gapAt=0}
      if(host)touch();
    }
    /* lote perdido: o convidado pede ao anfitrião; o anfitrião pede a quem desenha */
    function netCare(){
      const V=L.V,now=NOW();if(!V||V.ph!=='draw'&&V.ph!=='reveal'||V.turn!==L.turn)return;
      if(V.drawer===C.me){
        if(!host&&N.log.length&&V.dn<N.log.length){if(!N.tailAt)N.tailAt=now;else if(now-N.tailAt>1000){N.tailAt=now;resend(V.dn,4)}}else N.tailAt=0;
        return;
      }
      const behind=Object.keys(N.buf).length>0||(!host&&V.dn>N.next);
      if(!behind){N.gapAt=0;return}
      if(!N.gapAt){N.gapAt=now;return}
      if(now-N.gapAt>600&&now-N.askAt>800){N.askAt=now;C.send('gtq',{a:'need',turn:V.turn,from_n:N.next,to:host?V.drawer:C.room.host})}
    }
    function resend(from,max){for(let i=from;i<Math.min(N.log.length,from+max);i++)if(N.log[i])C.send('gtk',{turn:L.turn,n:i,d:N.log[i]})}
    function serveLog(to,from){
      if(NOW()-(S.served?.[to]||0)<500)return;(S.served=S.served||{})[to]=NOW();
      const list=[];let size=0;
      for(let i=from;i<N.next&&list.length<30&&size<7000;i++){if(!N.log[i])break;list.push(N.log[i]);size+=JSON.stringify(N.log[i]).length}
      if(list.length)C.send('gtl',{to,turn:L.turn,from_n:from,list});
    }

    /* ---------- regras (só o anfitrião) ---------- */
    const seat=u=>S.seats.find(s=>s.u===u);
    const present=()=>S.seats.filter(s=>!s.gone);
    function chat(e){S.chat.push({k:++S.k,...e});if(S.chat.length>16)S.chat.shift()}
    function nextTurn(){
      if(present().length<2)return finish();
      do{S.di++;if(S.di>=S.order.length){S.di=0;S.round++}}while(S.round<=ROUNDS&&seat(S.order[S.di]).gone);
      if(S.round>ROUNDS){S.round=ROUNDS;return finish()}
      S.turn++;S.drawer=S.order[S.di];S.seats.forEach(s=>s.got=false);S.hits=0;S.word='';S.pattern='';S.pick=-1;S.hints=0;S.ack={};S.why='';S.mids={};
      const pool=shuffle(DWORDS.filter(w=>!S.used.includes(w)));S.choices=window.__gtChoices?window.__gtChoices.slice(0,3):pool.slice(0,3);
      S.sec=null;sealWords();
      S.ph='pick';S.dl=NOW()+TPICK;touch();
    }
    function sealWords(){
      const s=seat(S.drawer),turn=S.turn;if(!s||s.u===C.me||S.sec)return;
      if(s.plain){S.sec={u:s.u,turn,p:S.choices};touch();return}
      if(s.key)Box.seal(s.key,{turn,c:S.choices}).then(b=>{if(S.turn===turn&&S.drawer===s.u){S.sec={u:s.u,turn,b};touch()}}).catch(e=>console.warn('[esboco] cifra',e));
    }
    function startDraw(i){
      if(S.ph!=='pick')return;S.pick=i;S.word=S.choices[i];S.used.push(S.word);
      /* o chat é de um turno só */
      S.pattern=S.word.replace(/[^ -]/g,'_');S.chat=[];S.ph='draw';S.dl=NOW()+TIME;touch();
    }
    function hint(){
      const w=[...S.word],hidden=w.map((c,i)=>i).filter(i=>S.pattern[i]==='_');if(hidden.length<=2)return;
      const i=hidden[rndInt(hidden.length)],p=[...S.pattern];p[i]=w[i];S.pattern=p.join('');touch();
    }
    function guess(s,text,mid){
      if(!s||s.gone||S.ph!=='draw'||s.u===S.drawer||NOW()<C.t0)return;
      const seen=S.mids[s.u]=S.mids[s.u]||[];if(seen.includes(mid))return touch();seen.push(mid);
      const txt=clean(text,40);if(!txt)return;
      const r=s.got?'done':judge(S.word,txt),a=S.ack[s.u]=S.ack[s.u]||[];a.push([mid,r]);if(a.length>6)a.shift();
      if(r==='ok'){
        const frac=Math.max(0,S.dl-NOW())/TIME,pts=100+Math.round(200*frac);
        s.got=true;s.score+=pts;s.hits++;S.hits++;const d=seat(S.drawer);if(d&&!d.gone)d.score+=50;
        chat({u:s.u,n:s.n,t:'ok',pts,fast:frac>.75});
        const rest=present().filter(q=>q.u!==S.drawer&&!q.got);
        if(!rest.length){if(d&&!d.gone&&S.hits){d.score+=30;S.why='todos'}reveal()}
      }else if(r==='no')chat({u:s.u,n:s.n,t:'msg',x:txt});
      touch();
    }
    function reveal(why){if(why)S.why=why;S.ph='reveal';S.dl=NOW()+TREV();touch()}
    function finish(){
      if(S.ph==='over')return;S.ph='over';
      const top=Math.max(0,...present().map(s=>s.score));
      const rows=S.seats.map(s=>({u:s.u,n:s.n,c:s.c,s:s.score,w:!s.gone&&top>0&&s.score===top})).sort((a,b)=>b.s-a.s),w=rows.filter(r=>r.w);
      pub(true);L.V=snap();watch(L.V);
      C.finish({title:!w.length?'Ninguém pontuou desta vez':w.length>1?`Empate com ${top} pontos`:`${w[0].n} venceu o Esboço Oculto`,rows,unit:'pts',
        html:`<table class="r38-t"><caption>Gartic Clássico: palavras acertadas</caption><thead><tr><th scope="col">Jogador</th><th scope="col">Acertos</th></tr></thead><tbody>${S.seats.map(s=>`<tr><th scope="row">${esc(s.n)}</th><td>${s.hits}</td></tr>`).join('')}</tbody></table>`});
    }
    function hostTick(){
      if(NOW()<C.t0||S.ph==='over')return;const now=NOW();
      if(S.ph==='wait'){if(!S.wait)S.wait=now+4000;if((S.key||S.plain)&&(present().every(s=>s.u===C.me||s.key||s.plain)||now>S.wait))nextTurn()}
      else if(S.ph==='pick'){if(now>=S.dl)startDraw(0)}
      else if(S.ph==='draw'){
        const f=(S.dl-now)/TIME;
        if(HINTS){const want=f<=.25?2:f<=.5?1:0,max=Math.floor([...S.word].filter(c=>c!=='-'&&c!==' ').length/3);while(S.hints<Math.min(want,max)){S.hints++;hint()}}
        if(now>=S.dl)reveal();
      }else if(S.ph==='reveal'&&now>=S.dl)nextTurn();
      pub();
    }
    /* retrato público: a palavra só aparece depois que o turno acaba */
    function snap(){
      const show=S.ph==='reveal'||S.ph==='over';
      return{gid,mode:'classico',ph:S.ph,turn:S.turn,round:S.round,rounds:ROUNDS,drawer:S.drawer,pick:S.pick,pattern:S.pattern,word:show?S.word:null,why:S.why,left:Math.max(0,S.dl-NOW()),time:TIME,
        key:S.key,plain:S.plain,sec:S.sec,dn:N.next,chat:S.chat.slice(),ack:S.ack,
        players:S.seats.map(s=>({u:s.u,n:s.n,c:s.c,score:s.score,gone:s.gone,got:s.got,key:!!s.key||s.plain}))};
    }
    function pub(force){
      if(!host)return;const now=NOW();
      if(!force&&!(S.dirty&&now-S.sent>110)&&now-S.sent<1000)return;
      S.dirty=false;S.sent=now;C.send('gts',{s:snap(),n:++S.seq,seed:C.seed,t0:gid});
    }

    /* ---------- este aparelho ---------- */
    function readWords(){
      const V=L.V;if(!V||V.drawer!==C.me)return;
      if(host){L.words=S.choices;return}
      const s=V.sec;if(!s||s.u!==C.me||s.turn!==V.turn)return;
      const ok=c=>Array.isArray(c)&&c.length&&c.every(w=>typeof w==='string'&&w.length<24);
      if(s.p){if(L.key?.plain&&ok(s.p))L.words=s.p.slice(0,3);return}
      if(!L.key?.priv||!s.b||L.secSig===s.b.d)return;const sig=L.secSig=s.b.d,turn=s.turn;
      Box.open(L.key.priv,s.b).then(o=>{if(L.secSig===sig&&o.turn===turn&&ok(o.c))L.words=o.c.slice(0,3)}).catch(()=>{L.secSig=''});
    }
    function sendGuess(){
      const V=L.V,me=meV();if(!V||!me||V.ph!=='draw'||amDrawer()||me.got||MG.over)return;
      const txt=clean(L.draft,40);if(!txt||NOW()-(L.lastGuess||0)<500)return;
      L.lastGuess=NOW();L.draft='';const inp=panel.querySelector('#l8gtGuess');if(inp)inp.value='';
      const mid=rndInt(1e9),req={mid,turn:V.turn,txt,msg:null,at:0,n:0};L.wsent.push(req);if(L.wsent.length>8)L.wsent.shift();
      if(host){guess(seat(C.me),txt,mid);pub();return}
      /* quem chutou vai dentro da caixa: copiar a caixa de outra pessoa não vale */
      if(V.key&&Box.ok())Box.seal(V.key,{x:txt,mid,turn:V.turn,u:C.me}).then(box=>{req.msg={a:'guess',turn:req.turn,mid,box}}).catch(e=>console.warn('[esboco] cifra',e));
      else if(V.plain||!Box.ok())req.msg={a:'guess',turn:req.turn,mid,x:txt};
      L.pend.push(req);
    }
    function choose(i){
      const V=L.V;if(!V||V.ph!=='pick'||!amDrawer()||!int(i,0,2))return;
      if(host){startDraw(i);pub();return}
      L.pickReq={turn:V.turn,i,at:0};GFX60.som('ui_confirma','confirm');
    }
    function guestTick(){
      const V=L.V,me=meV(),now=NOW();
      if(L.key&&(!me||!me.key)&&now-L.keyAt>800){L.keyAt=now;C.send('gtq',{a:'key',k:L.key.pub||null,plain:!!L.key.plain})}
      if(!V)return;
      const p=L.pickReq;if(p){if(V.ph!=='pick'||V.turn!==p.turn)L.pickReq=null;else if(now-p.at>900){p.at=now;C.send('gtq',{a:'pick',turn:p.turn,i:p.i})}}
      L.pend=L.pend.filter(q=>q.turn===V.turn&&V.ph==='draw'&&q.n<6&&!(V.ack[C.me]||[]).some(a=>a[0]===q.mid));
      const q=L.pend[0];if(q&&q.msg&&now-q.at>1000){q.at=now;q.n++;C.send('gtq',q.msg)}
    }
    function watch(V){
      const me=V.players.find(p=>p.u===C.me);if(!me)return;
      const got=[];
      V.chat.forEach(e=>{if(e.t==='ok'&&e.u===C.me){got.push('gt_acerto');if(e.fast)got.push('gt_rapido')}});
      if(V.why==='todos'&&V.drawer===C.me)got.push('gt_artista');
      if(V.drawer===C.me&&new Set(board.ops.filter(q=>q.k!=='c'&&q.c!==WHITE_I).map(q=>q.c)).size>=8)got.push('gt_paleta');
      const fresh=got.filter(k=>!L.seen[k]);fresh.forEach(k=>L.seen[k]=1);unlock(C,'gt',fresh);
    }

    /* ---------- painel ---------- */
    const nameOf=(V,u)=>{const p=V.players.find(q=>q.u===u);return p?(p.u===C.me?'Você':p.n):'?'};
    const chatHtml=V=>{
      const mine=(V.ack[C.me]||[]).filter(a=>a[1]==='near').map(a=>L.wsent.find(w=>w.mid===a[0]&&w.turn===V.turn)).filter(Boolean);
      return V.chat.map(e=>e.t==='ok'?`<li class="ok"><b>${esc(nameOf(V,e.u))}</b> acertou! +${num(e.pts)}</li>`:`<li><b>${esc(nameOf(V,e.u))}:</b> ${esc(e.x)}</li>`).join('')+mine.map(w=>`<li class="near"><b>Está perto!</b> “${esc(w.txt)}” (só você vê)</li>`).join('');
    };
    const scores=V=>`<ul class="l8-people">${V.players.slice().sort((a,b)=>b.score-a.score).map(p=>`<li class="${p.got?'ok':''}"><span class="l8-dot" style="background:${mgCol(p.c)}" aria-hidden="true"></span><b>${esc(p.n)}${p.u===C.me?' (você)':''}</b><span>${p.gone?'saiu':p.u===V.drawer?'desenha':p.got?'acertou':''}</span><em>${num(p.score)}</em></li>`).join('')}</ul>`;
    panel?.addEventListener('click',e=>{
      const b=e.target.closest('[data-act]');if(!b||b.disabled||b.type==='submit')return;const a=b.dataset.act;
      if(a.startsWith('w:'))choose(+a.slice(2));else kit.act(a);
      frame();
    });
    function paint(V){
      if(!panel)return;const drawer=V.drawer===C.me,me=meV(),q=s=>panel.querySelector(s);
      const kind=V.ph==='draw'?(drawer?'draw':'guess'):V.ph==='pick'&&drawer?'pick':V.ph==='reveal'?'reveal':'wait';
      B.view(kind);
      const sig=kind+'|'+V.turn+'|'+(kind==='pick'?(L.words||[]).join():'');
      if(panel.dataset.sig!==sig){
        panel.dataset.sig=sig;
        let h='<p class="l8-msg" role="status" aria-live="polite"></p>';
        if(kind==='pick')h+=`<div class="l8-row three">${(L.words||[]).map((w,i)=>`<button type="button" class="l8-btn primary" data-act="w:${i}">${esc(w)}</button>`).join('')}</div>`;
        if(kind==='draw')h+=kit.html();
        if(kind==='guess')h+=`<p class="l8-pattern" aria-label="Letras da palavra"></p><form class="l8-guess" novalidate autocomplete="off"><label class="l8-field grow" for="l8gtGuess"><span>Seu chute</span><input id="l8gtGuess" type="text" maxlength="40" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"></label><button type="submit" class="l8-btn primary" data-act="guess">Chutar</button></form>`;
        h+='<ol class="l8-chat" aria-live="polite" aria-label="Chutes da mesa"></ol><div class="l8-score-box"></div>';
        panel.innerHTML=h;
        const inp=q('#l8gtGuess');
        if(inp){inp.value=L.draft;inp.addEventListener('input',()=>L.draft=inp.value);q('form').addEventListener('submit',e=>{e.preventDefault();sendGuess()});
          if(!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))inp.focus({preventScroll:true})}
      }
      const who=nameOf(V,V.drawer);
      let msg='';
      if(V.ph==='wait')msg='Preparando a lousa…';
      else if(V.ph==='pick')msg=drawer?(L.words?'Escolha a palavra que vai desenhar.':'Recebendo as palavras…'):`${who} está escolhendo a palavra…`;
      else if(V.ph==='draw'){
        if(drawer){const w=L.words?.[V.pick];msg=kit.K.full?'A folha atingiu o limite de traços. Desfaça ou limpe.':w?`Desenhe: ${w}`:'Recebendo a palavra…'}
        else{const a=(V.ack[C.me]||[]).slice(-1)[0];msg=me?.got?'Você acertou! Esperando os outros…':a&&a[1]==='near'?'Está perto!':`${who} está desenhando. Chute!`}
      }else if(V.ph==='reveal')msg=`A palavra era ${V.word}.${V.why==='todos'?' Todo mundo acertou!':V.why==='saiu'?' Quem desenhava saiu.':''}`;
      else msg='Fim da partida.';
      setText(q('.l8-msg'),msg);
      const pat=q('.l8-pattern');
      if(pat){const s=[...V.pattern].map(c=>c===' '?'\u00a0\u00a0':c).join(' ');setText(pat,s?`${s}  (${[...V.pattern].filter(c=>c!=='-'&&c!==' ').length} letras)`:'')}
      const inp=q('#l8gtGuess');
      if(inp){const off=!!me?.got||left()<=0;setOff(inp,off);setOff(q('[data-act=guess]'),off)}
      const ch=q('.l8-chat');if(setHtml(ch,chatHtml(V)))ch.scrollTop=ch.scrollHeight;
      setHtml(q('.l8-score-box'),scores(V));
      kit.sync(panel);
    }
    function frame(){
      if(host)L.V=snap();
      const V=L.V;if(!V)return;
      if(V.turn!==L.turn)resetTurn(V.turn);
      readWords();watch(V);
      const sec=Math.ceil(left()/1000),drawer=V.drawer===C.me,me=meV();
      C.hud(G.chips([{icon:'estrela',label:'rodada',value:`${V.round}/${V.rounds}`},{icon:drawer?'olho':'alvo',value:drawer?'Desenhe':'Adivinhe'},{icon:'trofeu',label:'pontos',value:me?me.score:0},V.ph==='draw'||V.ph==='pick'?timerChip(sec):null]));
      const cue=V.turn+V.ph,oks=V.chat.filter(e=>e.t==='ok').length,lastK=V.chat.length?V.chat[V.chat.length-1].k:0;
      if(cue!==L.cue){L.cue=cue;if(V.ph==='draw')GFX60.som('jg_vez','activate');if(V.ph==='reveal')GFX60.som('papel_folha','mgCoin')}
      if(lastK!==L.lastK){const e=V.chat[V.chat.length-1];if(L.lastK!=null&&e&&e.t==='ok'){GFX60.som('jg_linha','mgWin');if(e.u===C.me)G.emit('confete',BW/2,BH*.4,{amount:.5})}L.lastK=lastK}
      paint(V);
    }
    let alive=null;
    function step(){
      alive?.beat();
      if(host)hostTick();else if(NOW()>=C.t0)guestTick();
      frame();
      if(amDrawer())flush();
      netCare();
    }
    const inst={
      l8:'gartic',mode:'classico',gid:()=>gid,st:()=>host?S:L.V,view:()=>L.V,local:()=>L,board:()=>board,net:()=>N,kit,choose,
      guessText(t){L.draft=t;sendGuess()},
      g60intro:B.intro,step,
      draw(x){
        const V=L.V;
        if(!V){cardScene(x,'Esboço Oculto','Aguardando o anfitrião…','');return}
        if(V.ph==='wait')cardScene(x,'Gartic Clássico','Um desenha, a mesa adivinha.','');
        else if(V.ph==='pick')cardScene(x,`Turno ${V.turn}`,V.drawer===C.me?'Escolha uma palavra abaixo':`${V.players.find(p=>p.u===V.drawer)?.n||'?'} vai desenhar`,'');
        else B.showBoard(x);
      },
      ptr:kit.ptr,key(code,down){if(down&&kit.key(code))frame()},
      msg(p){
        if(p.t==='gtk'){takeBatch(p);return}
        if(p.t==='gtq'&&p.a==='need'){
          if(p.to!==C.me||!int(p.from_n,0,6000)||p.turn!==L.turn||!L.V)return;
          if(host&&p.from!==L.V.drawer&&seat(p.from)&&p.from_n<N.next)serveLog(p.from,p.from_n);
          else if(!host&&L.V.drawer===C.me&&p.from===C.room.host&&NOW()-N.lastRe>500){N.lastRe=NOW();resend(p.from_n,6)}
          return;
        }
        if(host){
          if(p.t!=='gtq'||p.from===C.me)return;const s=seat(p.from);if(!s||s.gone||S.ph==='over')return;
          if(p.a==='key'){if(!s.key&&!s.plain){const k=pubOf(p);if(k)s.key=k;else if(p.plain||!Box.ok())s.plain=true;if(S.drawer===s.u)sealWords();touch()}return}
          if(p.turn!==S.turn){touch();return}
          if(p.a==='pick'){if(s.u===S.drawer&&S.ph==='pick'&&int(p.i,0,S.choices.length-1)){startDraw(p.i);pub()}return}
          if(p.a==='guess'&&int(p.mid,0,1e9)){
            if((S.mids[s.u]||[]).includes(p.mid)){touch();return}
            if(p.box&&S.priv)Box.open(S.priv,p.box).then(o=>{if(o.turn===S.turn&&o.mid===p.mid&&o.u===s.u){guess(s,o.x,p.mid);pub()}}).catch(()=>{});
            else if(typeof p.x==='string'&&(s.plain||S.plain)){guess(s,p.x,p.mid);pub()}
          }
        }else{
          if(p.from!==C.room.host)return;
          if(p.t==='gts'&&p.s&&p.s.mode==='classico'&&Array.isArray(p.s.players)&&p.s.gid===gid&&p.n>L.seq){L.seq=p.n;L.V=p.s;L.at=NOW();if(L.V.turn!==L.turn)resetTurn(L.V.turn);if(p.s.ph==='over')watch(p.s)}
          else if(p.t==='gtl'&&p.to===C.me&&p.turn===L.turn&&Array.isArray(p.list)&&int(p.from_n,0,6000)&&L.V&&L.V.drawer!==C.me){
            p.list.slice(0,40).forEach((d,i)=>{const k=p.from_n+i;if(k>=N.next&&Array.isArray(d)&&d.length<=40)N.buf[k]=d});pump();
          }
        }
      },
      left(u){
        if(!host||S.ph==='over')return;const s=seat(u);if(!s||s.gone)return;
        s.gone=true;touch();
        if(present().length<2){finish();return}
        if(u===S.drawer&&(S.ph==='pick'||S.ph==='draw')){if(S.ph==='pick'){S.word=S.choices[0];S.pattern=S.word.replace(/[^ -]/g,'_')}reveal('saiu')}
        else if(S.ph==='draw'&&present().every(q=>q.u===S.drawer||q.got))reveal();
        pub();
      },
      reward(){const row=MG.over?.rows?.find(r=>r.u===C.me);if(!row)return null;const ob=Math.min(90,Math.round((row.s/25+(row.w?10:0))*gdMul38(C.gd)));return{ob,xp:Math.round(ob*.6),why:[`${row.s} pontos`,row.w?'partida vencida':''].filter(Boolean).join(' · ')}},
      end(){alive?.stop();kit.destroy()}
    };
    if(host){L.V=snap();alive=keepAlive(inst,step)}
    return inst;
  }

  /* =================== Telefone Sem Fio (mesa, 3 a 6) =================== */
  const stepKind=k=>k%2?'draw':'text';
  function gtTelefone(C){
    const B=gtBase(C,GTMODE.telefone.n),{G,panel,board}=B,host=!!C.host,gid=C.t0,di=GI(C.gd);
    const TTEXT=[75,60,50,40][di]*1000,TDRAW=[130,100,80,65][di]*1000,TVOTE=45000,GRACE=()=>FAST()?1500:7000;
    const dwell=k=>FAST()?350:k==='draw'?7500:5000;
    const order=host?shuffle(C.players.map(p=>p.u)):[];
    const S={ph:'wait',k:0,N:C.players.length,order,chains:order.map(()=>[]),dl:0,page:0,votes:{},seats:C.players.map(p=>({u:p.u,n:p.n,c:p.c,gone:false,done:false,key:null,plain:false,got:0,voted:false})),key:null,priv:null,plain:false,wait:0,dirty:true,sent:0,seq:0,tally:null};
    const L={V:null,at:0,seq:0,key:null,keyAt:0,k:-1,prev:null,sent:false,sentAt:0,text:'',pages:{},shown:'',anim:null,askAt:{},vote:'',voteAt:0,seen:{},upAt:0,thumbs:{},seenDraws:0};
    if(host){if(Box.ok())Box.pair().then(k=>{S.key=k.pub;S.priv=k.priv;S.dirty=true}).catch(()=>{S.plain=true});else S.plain=true}
    else myKey(L);
    const touch=()=>{S.dirty=true};
    const out=courier(m=>C.send('gtd',m));
    /* o que chega: o item anterior da minha corrente, as páginas do álbum e (no anfitrião) as folhas da mesa */
    const inbox=mailbox(()=>host?S.priv:L.key?.priv,(x,obj)=>{if(host)return gotUp(x,obj);gotDown(x,obj)});
    const meV=()=>L.V&&L.V.players.find(p=>p.u===C.me);
    const left=()=>L.V?Math.max(0,L.V.left-(host?0:NOW()-L.at)):0;
    const kit=drawKit({board,can:()=>!MG.over&&!!L.V&&L.V.ph==='step'&&stepKind(L.V.k)==='draw'&&L.k===L.V.k&&!L.sent&&!!L.prev&&left()>0,emit(){}});
    /* valida um item vindo de outra pessoa */
    function item(kind,o){
      if(kind==='text')return{t:'text',v:clean(o&&o.v,80)};
      return{t:'draw',o:packOps(unpackOps(o&&o.o))};
    }

    /* ---------- regras (só o anfitrião) ---------- */
    const seat=u=>S.seats.find(s=>s.u===u);
    const chainOf=(u,k)=>((S.order.indexOf(u)-k)%S.N+S.N)%S.N;
    const present=()=>S.seats.filter(s=>!s.gone);
    function autoItem(u,k){
      const it=stepKind(k)==='text'?{t:'text',v:PHRASES[rndInt(PHRASES.length)]}:{t:'draw',o:[]};
      return{...it,u,auto:true};
    }
    function startStep(k){
      S.k=k;S.ph='step';S.dl=NOW()+(stepKind(k)==='draw'?TDRAW:TTEXT);
      S.seats.forEach(s=>{s.done=false});
      S.seats.forEach(s=>{
        const c=chainOf(s.u,k);
        if(s.gone){S.chains[c][k]=autoItem(s.u,k);s.done=true;return}
        sendPrev(s);
      });
      touch();checkStep();
    }
    function sendPrev(s){
      if(S.ph!=='step'||s.u===C.me||s.gone||(!s.key&&!s.plain))return;
      const k=S.k,x=`a${gid}.${k}.${s.u}`;if(out.has(x))return;
      const prev=k?S.chains[chainOf(s.u,k)][k-1]:null;
      out.put(x,{k,p:prev?{t:prev.t,v:prev.v,o:prev.o}:{t:'start'}},s.key,{to:s.u}).catch(e=>console.warn('[esboco] envio',e));
    }
    function store(u,k,obj){
      const s=seat(u);if(!s||s.gone||S.ph!=='step'||k!==S.k||s.done)return false;
      const it=item(stepKind(k),obj);
      /* folha em branco (texto vazio ou desenho sem traço) é preenchida pelo Véu e não conta como participação */
      const blank=it.t==='text'?!it.v:!it.o.length;
      S.chains[chainOf(u,k)][k]=blank?autoItem(u,k):{...it,u,auto:false};
      s.done=true;touch();checkStep();return true;
    }
    function gotUp(x,obj){
      const m=/^u(\d+)\.(\d+)\.(.+)$/.exec(x);if(!m||+m[1]!==gid||!obj||obj.k!==+m[2]||obj.u!==m[3])return false;
      if(store(m[3],+m[2],obj))pub();
    }
    function checkStep(){
      if(S.ph!=='step'||!S.seats.every(s=>s.done))return;
      if(S.k+1<S.N)startStep(S.k+1);else startAlbum();
    }
    function startAlbum(){S.ph='album';S.page=0;showPage();touch()}
    function showPage(){
      const c=Math.floor(S.page/S.N),k=S.page%S.N,it=S.chains[c][k],x=`p${gid}.${c}.${k}`;
      S.dl=NOW()+dwell(it.t);
      if(!out.has(x))out.put(x,{c,k,t:it.t,v:it.v,o:it.o,u:it.u,auto:it.auto},null).catch(e=>console.warn('[esboco] álbum',e));
      L.pages[x]={c,k,t:it.t,v:it.v,o:it.o,u:it.u,auto:it.auto};touch();
    }
    function turnPage(){
      if(S.ph!=='album')return;
      if(S.page+1<S.N*S.N){S.page++;showPage()}else startVote();
    }
    function startVote(){
      if(S.ph!=='album')return;
      /* quem pulou o álbum ainda precisa receber as cenas para votar */
      for(let c=0;c<S.N;c++)for(let k=0;k<S.N;k++){const it=S.chains[c][k],x=`p${gid}.${c}.${k}`,o={c,k,t:it.t,v:it.v,o:it.o,u:it.u,auto:it.auto};L.pages[x]=o;if(it.t==='draw'&&!out.has(x))out.put(x,o,null).catch(()=>{})}
      S.ph='vote';S.dl=NOW()+TVOTE;S.votes={};touch();checkVotes();
    }
    const draws=()=>{const l=[];for(let c=0;c<S.N;c++)for(let k=1;k<S.N;k+=2)l.push(`${c}.${k}`);return l};
    function vote(u,id){
      const s=seat(u);if(!s||s.gone||S.ph!=='vote'||s.voted||!draws().includes(id))return;
      const[c,k]=id.split('.').map(Number);if(S.chains[c][k].u===u)return;
      s.voted=true;S.votes[u]=id;touch();checkVotes();
    }
    function checkVotes(){
      if(S.ph!=='vote')return;
      if(present().every(s=>s.voted||!draws().some(id=>{const[c,k]=id.split('.').map(Number);return S.chains[c][k].u!==s.u})))finish();
    }
    function finish(){
      if(S.ph==='over')return;
      const tally={};Object.values(S.votes).forEach(id=>tally[id]=(tally[id]||0)+1);
      S.ph='over';S.tally=tally;
      const votesOf=u=>Object.entries(tally).reduce((a,[id,n])=>{const[c,k]=id.split('.').map(Number);return a+(S.chains[c][k]?.u===u?n:0)},0);
      const top=Math.max(0,...present().map(s=>votesOf(s.u))),steps=S.chains.reduce((a,ch)=>a+ch.filter(Boolean).length,0),done=steps>=S.N*S.N;
      const rows=S.seats.map(s=>({u:s.u,n:s.n,c:s.c,s:votesOf(s.u)*100+(S.chains.some(ch=>ch.some(it=>it&&it.u===s.u&&!it.auto))?20:0),st:`${votesOf(s.u)} ${votesOf(s.u)===1?'voto':'votos'}`,w:!s.gone&&top>0&&votesOf(s.u)===top})).sort((a,b)=>b.s-a.s);
      const w=rows.filter(r=>r.w),name=u=>seat(u)?.n||'?';
      /* em lista: frases compridas cabem inteiras no celular */
      const html=`<p>De onde cada corrente saiu e onde chegou:</p><ul class="l8-chains">${S.chains.map((ch,c)=>{const texts=ch.filter(it=>it&&it.t==='text'),a=texts[0],b=texts[texts.length-1];return`<li><strong>Corrente de ${esc(name(S.order[c]))}</strong><span>Começou: ${a?`“${esc(a.v)}”`:'—'}</span><span>Terminou: ${b&&b!==a?`“${esc(b.v)}”`:'num desenho'}</span></li>`}).join('')}</ul>`;
      pub(true);L.V=snap();watch(L.V,done);
      C.finish({title:!w.length?(done?'Álbum encerrado, sem votos':'Telefone encerrado antes da hora'):w.length>1?'Empate na melhor cena':`Melhor cena: ${w[0].n}`,rows,unit:'pts',html});
    }
    function hostTick(){
      if(NOW()<C.t0||S.ph==='over')return;const now=NOW();
      if(S.ph==='wait'){if(!S.wait)S.wait=now+4000;if((S.key||S.plain)&&(present().every(s=>s.u===C.me||s.key||s.plain)||now>S.wait))startStep(0)}
      else if(S.ph==='step'){
        if(now>=S.dl+GRACE()){S.seats.forEach(s=>{if(!s.done){S.chains[chainOf(s.u,S.k)][S.k]=autoItem(s.u,S.k);s.done=true}});touch();checkStep()}
      }else if(S.ph==='album'){if(now>=S.dl)turnPage()}
      else if(S.ph==='vote'&&now>=S.dl)finish();
      pub();
    }
    /* retrato público: nada do conteúdo das correntes aparece aqui */
    function snap(){
      const up={};
      if(S.ph==='step')S.seats.forEach(s=>{if(!s.done&&!s.gone){const m=inbox.miss(`u${gid}.${S.k}.${s.u}`);if(m&&m.length)up[s.u]=m.slice(0,24)}});
      return{gid,mode:'telefone',ph:S.ph,k:S.k,N:S.N,order:S.order,page:S.page,left:Math.max(0,S.dl-NOW()),key:S.key,plain:S.plain,up,
        votes:S.ph==='over'?S.tally:null,authors:S.ph==='vote'||S.ph==='over'?Object.fromEntries(draws().map(id=>{const[c,k]=id.split('.').map(Number);return[id,S.chains[c][k]?.u||'']})):null,
        players:S.seats.map(s=>({u:s.u,n:s.n,c:s.c,gone:s.gone,done:s.done,voted:s.voted,key:!!s.key||s.plain}))};
    }
    function pub(force){
      if(!host)return;const now=NOW();
      if(!force&&!(S.dirty&&now-S.sent>110)&&now-S.sent<1000)return;
      S.dirty=false;S.sent=now;C.send('gts',{s:snap(),n:++S.seq,seed:C.seed,t0:gid});
    }

    /* ---------- este aparelho ---------- */
    function gotDown(x,obj){
      if(!obj||!L.V)return;
      if(x[0]==='a'){
        const m=/^a(\d+)\.(\d+)\.(.+)$/.exec(x);if(!m||+m[1]!==gid||m[3]!==C.me||obj.k!==+m[2])return;
        L.in=L.in||{};L.in[obj.k]=obj.p;
      }else if(x[0]==='p'){
        const m=/^p(\d+)\.(\d+)\.(\d+)$/.exec(x);if(!m||+m[1]!==gid)return;
        const it=item(obj.t==='draw'?'draw':'text',obj);
        L.pages[x]={...it,c:+m[2],k:+m[3],u:String(obj.u||''),auto:!!obj.auto};
      }
    }
    /* o passo mudou: limpa a folha e prepara o que veio da corrente */
    function setStep(V){
      L.k=V.k;L.prev=null;L.sent=false;L.sentAt=0;L.text='';board.reset();kit.stop();L.shown='';
    }
    function readPrev(V){
      if(L.prev||V.ph!=='step')return;
      if(V.k===0){L.prev={t:'start'};return}
      if(host){const it=S.chains[chainOf(C.me,V.k)][V.k-1];if(it)L.prev=it}
      else if(L.in&&L.in[V.k]){const p=L.in[V.k];L.prev=p.t==='start'?{t:'start'}:item(p.t==='draw'?'draw':'text',p)}
      if(L.prev&&L.prev.t==='draw')board.load(unpackOps(L.prev.o));
      else if(L.prev&&stepKind(V.k)==='draw')board.reset();
    }
    function submit(auto){
      const V=L.V;if(!V||V.ph!=='step'||L.sent||MG.over||!meV()||meV().done)return;
      const kind=stepKind(V.k);
      if(!auto&&!L.prev)return;
      const text=clean(L.text,80);
      if(!auto&&kind==='text'&&!text){GFX60.som('ui_erro','error');L.cue2='Escreva alguma coisa antes de enviar.';return}
      if(!auto&&kind==='draw'&&!board.ops.length){GFX60.som('ui_erro','error');L.cue2='Desenhe alguma coisa antes de enviar.';return}
      L.sent=true;L.sentAt=NOW();L.cue2='';kit.stop();
      const obj=kind==='text'?{k:V.k,u:C.me,v:text}:{k:V.k,u:C.me,o:L.prev?packOps(board.ops):[]};
      L.mine={kind,v:obj.v};
      if(host){store(C.me,V.k,obj);pub()}
      else{L.upX=`u${gid}.${V.k}.${C.me}`;out.put(L.upX,obj,V.plain?null:V.key).catch(e=>{console.warn('[esboco] envio',e);L.sent=false})}
      if(!auto)GFX60.som('ui_confirma','confirm');
    }
    const pageX=(c,k)=>`p${gid}.${c}.${k}`;
    function castVote(id){
      const V=L.V,me=meV();if(!V||V.ph!=='vote'||!me||me.voted||MG.over)return;
      if(!V.authors?.[id]&&V.authors?.[id]!=='')return;if(V.authors[id]===C.me)return;
      L.vote=id;GFX60.som('ui_confirma','confirm');
      if(host){vote(C.me,id);pub()}else{L.voteAt=NOW();C.send('gtq',{a:'vote',v:id})}
    }
    /* pede de novo só o que demorou: espera um pouco antes do primeiro pedido */
    function ask(x){
      const now=NOW(),first=FAST()?600:1800,again=FAST()?600:1600;
      if(!(x in L.askAt)){L.askAt[x]=now+first-again;return}
      if(inbox.done(x)||inbox.quiet(x)<(FAST()?500:1500)||now-L.askAt[x]<again)return;
      L.askAt[x]=now;const m=inbox.miss(x);C.send('gtq',{a:'miss',x,m:m||[]});
    }
    function guestTick(){
      const V=L.V,me=meV(),now=NOW();
      if(L.key&&(!me||!me.key)&&now-L.keyAt>800){L.keyAt=now;C.send('gtq',{a:'key',k:L.key.pub||null,plain:!!L.key.plain})}
      if(!V||!me)return;
      if(V.ph==='step'){
        if(V.k>0&&!(L.in&&L.in[V.k]))ask(`a${gid}.${V.k}.${C.me}`);
        /* a folha não confirmou: manda de novo o que o anfitrião diz que falta */
        if(L.sent&&!me.done&&L.upX&&!out.busy(L.upX)&&now-L.upAt>(FAST()?900:2500)&&now-L.sentAt>(FAST()?900:2500)){L.upAt=now;out.again(L.upX,V.up[C.me])}
      }else if(V.ph==='album'){const x=pageX(Math.floor(V.page/V.N),V.page%V.N);if(!L.pages[x])ask(x)}
      else if(V.ph==='vote'){
        const miss=Object.keys(V.authors||{}).map(id=>pageX(...id.split('.'))).filter(x=>!L.pages[x]);if(miss.length)ask(miss[Math.floor(now/700)%miss.length]);
        if(L.vote&&!me.voted&&now-L.voteAt>900){L.voteAt=now;C.send('gtq',{a:'vote',v:L.vote})}
      }
    }
    function watch(V,done){
      const me=V.players.find(p=>p.u===C.me);if(!me||V.ph!=='over'||L.seen.over)return;L.seen.over=1;
      const got=[],votes={};Object.entries(V.votes||{}).forEach(([id,n])=>{const u=V.authors?.[id];if(u)votes[u]=(votes[u]||0)+n});
      const top=Math.max(0,...Object.values(votes));
      if(done!==false&&L.reached&&!me.gone)got.push('gt_album');
      if(top>0&&votes[C.me]===top&&!me.gone)got.push('gt_voto');
      unlock(C,'gt',got);
    }
    const nameOf=(V,u)=>{const p=V.players.find(q=>q.u===u);return p?p.n:'?'};

    /* ---------- painel ---------- */
    panel?.addEventListener('click',e=>{
      const b=e.target.closest('[data-act]');if(!b||b.disabled||b.type==='submit')return;const a=b.dataset.act;
      if(a==='send')submit(false);
      else if(a==='idea'){const i=panel.querySelector('#l8gtText');if(i){i.value=L.text=PHRASES[rndInt(PHRASES.length)];GFX60.som('papel_folha','click')}}
      else if(a==='next'){if(host){turnPage();pub()}}
      else if(a==='toVote'){if(host){startVote();pub()}}
      else if(a.startsWith('v:'))castVote(a.slice(2));
      else{if(kit.act(a))L.cue2=''}
      frame();
    });
    const doneCount=V=>{const h=V.players.filter(p=>!p.gone);return`${h.filter(p=>V.ph==='vote'?p.voted:p.done).length} de ${h.length} prontos`};
    function paint(V){
      if(!panel)return;const me=meV(),q=s=>panel.querySelector(s);
      if(V.ph==='step'){
        const kind=stepKind(V.k),waiting=L.sent||!!me?.done,view=waiting?'wait':L.prev?kind:'wait';
        B.view(view);
        const sig='st'+V.k+view;
        if(panel.dataset.sig!==sig){
          panel.dataset.sig=sig;
          let h='<p class="l8-msg" role="status" aria-live="polite"></p>';
          if(view==='text')h+=`<form class="l8-guess" novalidate autocomplete="off"><label class="l8-field grow" for="l8gtText"><span>${V.k?'O que é este desenho?':'Sua frase'}</span><input id="l8gtText" type="text" maxlength="80" autocomplete="off" spellcheck="true" enterkeyhint="send"></label><button type="submit" class="l8-btn primary" data-act="submit">Enviar</button></form>${V.k?'':'<div class="l8-row"><button type="button" class="l8-btn" data-act="idea">Sortear uma ideia</button></div>'}`;
          if(view==='draw')h+=`${kit.html()}<div class="l8-row"><button type="button" class="l8-btn primary" data-act="send">Enviar desenho</button></div>`;
          h+='<p class="l8-note l8-count"></p>';
          panel.innerHTML=h;
          const i=q('#l8gtText');
          if(i){i.value=L.text;i.addEventListener('input',()=>{L.text=i.value;L.cue2=''});q('form').addEventListener('submit',e=>{e.preventDefault();submit(false);frame()});
            if(!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))i.focus({preventScroll:true})}
        }
        let msg;
        if(waiting)msg=me?.done?'Enviado. Esperando a mesa…':'Enviando…';
        else if(!L.prev)msg='Recebendo a sua parte da corrente…';
        else if(L.cue2)msg=L.cue2;
        else if(kind==='draw')msg=kit.K.full?'A folha atingiu o limite de traços. Desfaça ou limpe.':`Desenhe: “${L.prev.v||''}”`;
        else msg=V.k?'Descreva o desenho que você recebeu.':'Escreva uma frase para outra pessoa desenhar.';
        setText(q('.l8-msg'),msg);
        setText(q('.l8-count'),`Passo ${V.k+1} de ${V.N} · ${doneCount(V)}. Ninguém vê a corrente inteira antes do álbum.`);
        kit.sync(panel);
      }else if(V.ph==='album'){
        B.view('album');L.reached=true;
        const c=Math.floor(V.page/V.N),k=V.page%V.N,pgd=L.pages[pageX(c,k)];
        const sig='al'+V.page+(pgd?1:0);
        if(panel.dataset.sig!==sig){
          const head=`Álbum de ${nameOf(V,V.order[c])} · ${k+1} de ${V.N}`;
          const body=!pgd?'Recebendo a página…':pgd.t==='text'?`${nameOf(V,pgd.u)} ${k?'descreveu':'escreveu'}${pgd.auto?' (preenchido pelo Véu)':''}: “${pgd.v}”`:`${nameOf(V,pgd.u)} desenhou${pgd.auto?' nada (o tempo acabou)':''}.`;
          paintPanel(panel,sig,`<p class="l8-msg" role="status" aria-live="polite">${esc(head)}</p><p class="l8-page">${esc(body)}</p>${host?`<div class="l8-row two"><button type="button" class="l8-btn primary" data-act="next">${V.page+1>=V.N*V.N?'Ir para a votação':'Próxima página'}</button><button type="button" class="l8-btn" data-act="toVote">Pular o álbum</button></div>`:'<p class="l8-note">O anfitrião passa as páginas (elas também viram sozinhas).</p>'}<p class="l8-note">Página ${V.page+1} de ${V.N*V.N}</p>`);
        }
      }else if(V.ph==='vote'){
        B.view('vote');L.reached=true;
        const ids=Object.keys(V.authors||{}),sig='vt'+ids.map(id=>L.pages[pageX(...id.split('.'))]?1:0).join('');
        if(panel.dataset.sig!==sig){
          const cards=ids.map((id,n)=>{
            const p=L.pages[pageX(...id.split('.'))],mine=V.authors[id]===C.me;
            if(p&&!L.thumbs[id]){const b=makeBoard();b.load(unpackOps(p.o));L.thumbs[id]=b.thumb(240)}
            const alt=`Cena ${n+1}, desenho de ${nameOf(V,V.authors[id])}${mine?' (seu)':''}`;
            return`<button type="button" class="l8-scene" data-act="v:${esc(id)}" ${mine||!p?'disabled':''} aria-label="Votar: ${esc(alt)}" aria-pressed="false">${L.thumbs[id]?`<img src="${L.thumbs[id]}" alt="" width="240" height="180">`:'<span class="l8-load">Carregando…</span>'}<span>${esc(mine?'Sua cena':nameOf(V,V.authors[id]))}</span></button>`;
          }).join('');
          paintPanel(panel,sig,`<p class="l8-msg" role="status" aria-live="polite"></p><div class="l8-gallery">${cards}</div><p class="l8-note l8-count"></p>`);
        }
        setText(q('.l8-msg'),me?.voted||L.vote?'Voto registrado. Esperando a mesa…':'Vote na melhor cena (menos a sua).');
        setText(q('.l8-count'),`${doneCount(V)} · ${Math.ceil(left()/1000)} s`);
        panel.querySelectorAll('.l8-scene').forEach(b=>{const id=b.dataset.act.slice(2),sel=L.vote===id;if(b.getAttribute('aria-pressed')!==String(sel))b.setAttribute('aria-pressed',String(sel));setOff(b,V.authors[id]===C.me||!L.pages[pageX(...id.split('.'))]||!!me?.voted||!!L.vote)});
      }else{
        B.view('wait');
        paintPanel(panel,'w'+V.ph,`<p class="l8-msg" role="status">${V.ph==='wait'?'Preparando os cadernos…':'Fim do telefone.'}</p>`);
      }
    }
    function frame(){
      if(host)L.V=snap();
      const V=L.V;if(!V)return;
      if(V.ph==='step'){if(V.k!==L.k)setStep(V);readPrev(V);if(!L.sent&&left()<=0&&NOW()>=C.t0)submit(true)}
      const sec=Math.ceil(left()/1000);
      C.hud(G.chips([V.ph==='step'?{icon:'estrela',label:'passo',value:`${V.k+1}/${V.N}`}:{icon:'estrela',value:V.ph==='album'?'Álbum':V.ph==='vote'?'Votação':'Telefone'},
        V.ph==='step'?{icon:stepKind(V.k)==='draw'?'olho':'nota',value:stepKind(V.k)==='draw'?'Desenhe':'Escreva'}:null,V.ph==='step'||V.ph==='vote'?timerChip(sec):null]));
      const cue=V.ph+V.k+'.'+V.page;
      if(cue!==L.cue){L.cue=cue;fx5(V.ph==='album'?'mgCoin':'activate')}
      paint(V);
    }
    /* no álbum, o desenho aparece traço a traço */
    function albumScene(x,V){
      const c=Math.floor(V.page/V.N),k=V.page%V.N,key=pageX(c,k),p=L.pages[key];
      if(!p){cardScene(x,'Álbum','Virando a página…','');return}
      if(p.t==='text'){L.shown='';cardScene(x,`${nameOf(V,p.u)} ${k?'descreveu':'escreveu'}`,`“${p.v}”`,`Álbum de ${nameOf(V,V.order[c])}`,'#ffd36b');return}
      if(L.shown!==key){L.shown=key;const ops=unpackOps(p.o);board.reset();
        const total=ops.reduce((a,q)=>a+(q.k==='s'?q.p.length/2:4),0);L.anim={ops,i:0,j:0,id:0,t0:performance.now(),total,done:0,ms:FAST()?150:Math.min(3600,600+total*6)};
        if(G.reduced()){board.load(ops);L.anim=null}}
      const a=L.anim;
      if(a){
        const want=Math.min(a.total,Math.ceil(a.total*(performance.now()-a.t0)/a.ms));
        let guard=0;
        while(a.done<want&&a.i<a.ops.length&&guard++<400){
          const o=a.ops[a.i];
          if(o.k==='s'){const n=Math.max(1,Math.min(200,Math.ceil(want-a.done))),part=o.p.slice(a.j,a.j+n*2);board.apply(['s',a.id,o.c,o.w,part]);a.j+=part.length;a.done+=part.length/2;if(a.j>=o.p.length){a.i++;a.j=0;a.id++}}
          else{board.apply(o.k==='f'?['f',o.c,o.x,o.y]:['c']);a.i++;a.done+=4}
        }
        if(a.i>=a.ops.length)L.anim=null;
      }
      B.showBoard(x);
    }
    let alive=null;
    function step(){
      alive?.beat();
      if(host)hostTick();else if(NOW()>=C.t0)guestTick();
      frame();out.tick();
    }
    const inst={
      l8:'gartic',mode:'telefone',gid:()=>gid,st:()=>host?S:L.V,view:()=>L.V,local:()=>L,board:()=>board,kit,submit,castVote,
      g60intro:B.intro,step,
      draw(x){
        const V=L.V;
        if(!V||V.ph==='wait'){cardScene(x,'Telefone Sem Fio','Frase, desenho, frase… até o álbum.','');return}
        if(V.ph==='album'){albumScene(x,V);return}
        if(V.ph==='step'){
          const kind=stepKind(V.k);
          if(!L.prev){cardScene(x,`Passo ${V.k+1} de ${V.N}`,'Recebendo…','');return}
          if(kind==='draw'){B.showBoard(x);return}
          if(L.prev.t==='draw'){B.showBoard(x);return}
          cardScene(x,'Comece a corrente',L.sent&&L.mine?`“${L.mine.v}”`:'Escreva uma frase curta e desenhável','');return;
        }
        cardScene(x,V.ph==='vote'?'Melhor cena':'Fim do álbum',V.ph==='vote'?'Escolha a sua favorita na galeria':'','');
      },
      ptr:kit.ptr,key(code,down){if(down&&kit.key(code))frame()},
      msg(p){
        if(p.t==='gtd'){
          if(host){const m=/^u(\d+)\.(\d+)\.(.+)$/.exec(String(p.x||''));if(!m||+m[1]!==gid||+m[2]!==S.k||m[3]!==p.from||S.ph!=='step')return;const s=seat(p.from);if(!s||s.done||s.gone)return;inbox.take(p);touch()}
          else if(p.from===C.room.host){if(p.to&&p.to!==C.me)return;inbox.take(p)}
          return;
        }
        if(host){
          if(p.t!=='gtq'||p.from===C.me)return;const s=seat(p.from);if(!s||s.gone||S.ph==='over')return;
          if(p.a==='key'){if(!s.key&&!s.plain){const k=pubOf(p);if(k)s.key=k;else if(p.plain||!Box.ok())s.plain=true;sendPrev(s);touch()}return}
          if(p.a==='vote'&&typeof p.v==='string'){vote(s.u,p.v.slice(0,8));touch();pub();return}
          if(p.a==='miss'&&typeof p.x==='string'){
            const x=p.x.slice(0,60);
            /* só reenvia o que é daquela pessoa, ou uma página já pública */
            const own=x===`a${gid}.${S.k}.${s.u}`,page=x.startsWith(`p${gid}.`)&&(S.ph==='album'||S.ph==='vote');
            if(!own&&!page)return;
            if(!out.has(x)){if(own)sendPrev(s);return}
            if(!out.busy(x))out.again(x,p.m);
          }
        }else if(p.t==='gts'&&p.from===C.room.host&&p.s&&p.s.mode==='telefone'&&Array.isArray(p.s.players)&&p.s.gid===gid&&p.n>L.seq){
          L.seq=p.n;L.V=p.s;L.at=NOW();if(p.s.ph==='album'||p.s.ph==='vote')L.reached=true;if(p.s.ph==='over')watch(p.s,true);
        }
      },
      left(u){
        if(!host||S.ph==='over')return;const s=seat(u);if(!s||s.gone)return;
        s.gone=true;touch();
        if(present().length<2){
          if(S.ph==='album'||S.ph==='vote')return finish();
          S.chains.forEach(ch=>ch.length=Math.min(ch.length,S.k));finish();return;
        }
        if(S.ph==='step'&&!s.done){S.chains[chainOf(u,S.k)][S.k]=autoItem(u,S.k);s.done=true;checkStep()}
        else if(S.ph==='vote')checkVotes();
        pub();
      },
      reward(){const row=MG.over?.rows?.find(r=>r.u===C.me);if(!row)return null;const ob=Math.min(70,Math.round((Math.floor(row.s/100)*8+(row.s%100?10:0)+(row.w?8:0))*gdMul38(C.gd)));return{ob,xp:Math.round(ob*.6),why:row.st}},
      end(){alive?.stop();kit.destroy()}
    };
    if(host){L.V=snap();alive=keepAlive(inst,step)}
    return inst;
  }

  function gartic(C){
    const MS=window.T3?.mesasArte?.cria('gartic')||null,som=(a,b)=>{if(!MS?.evento(a))window.GFX60.som(a,b)};
    if(!C.net)return gtRascunho(C);
    return(C.room.opt||{}).m==='telefone'?gtTelefone(C):gtClassico(C);
  }

  /* ===================== conquistas ===================== */
  const NEW=[
    ['cd_vence','🕵️','Código Decifrado','Vença uma partida de Código do Véu.','cdn'],
    ['cd_tres','📡','Uma Palavra, Três Portas','Como Mestre Espião, dê uma dica que revele 3 palavras da sua equipe.','cdn'],
    ['cd_agente','🎯','Leitura de Mente','Como Agente, acerte 3 palavras sob a mesma dica.','cdn'],
    ['cd_felina','🐾','Sintonia Felina','Vença o Perseus como Mestre Espião, com ele de parceiro.','cdn'],
    ['cd_dupla','🤝','Dupla do Véu','Vença o Cooperativo Dupla antes de o relógio zerar.','cdn'],
    ['cd_limpo','🧼','Sem Danos Colaterais','Vença revelando todas as palavras sem sua equipe abrir carta errada.','cdn'],
    ['cd_golpe','⚡','Golpe de Mestre','Vença revelando todas as palavras em até 4 turnos da sua equipe.','cdn',1],
    ['cd_entidade','👁️','Olhar na Entidade','Revele a Entidade. Ninguém disse que era bom.','cdn',1],
    ['gt_traco','✏️','Primeiro Traço','Termine um Rascunho Rápido com pelo menos um desenho.','gt'],
    ['gt_nota','🖌️','Nanquim Afiado','Tire 70 ou mais num desenho do Rascunho Rápido.','gt'],
    ['gt_acerto','💡','Leitor de Rabiscos','Acerte uma palavra no Gartic Clássico.','gt'],
    ['gt_artista','🎨','Traço que Fala','Desenhe no Gartic Clássico e faça todos acertarem.','gt'],
    ['gt_album','📖','Corrente Completa','Chegue ao álbum de um Telefone Sem Fio.','gt'],
    ['gt_voto','🏆','Cena da Noite','Vença a votação de melhor cena do Telefone Sem Fio.','gt'],
    ['gt_rapido','⏱️','Olho Clínico','Acerte no Gartic Clássico com mais de três quartos do tempo sobrando.','gt',1],
    ['gt_paleta','🌈','Paleta Inteira','Use 8 cores num só desenho (Clássico ou Rascunho).','gt',1],
  ];
  NEW.forEach(([id,ico,n,d,group,secret])=>{
    ACH[id]={ico,n,d,...(secret?{secret:true}:{})};REW20[id]=secret?50:30;
    PROG20[id]=()=>[num(pg(group)[id]),1];
  });

  /* ===================== rede e sala ===================== */
  ['cdns','cdna','gts','gtq','gtk','gtl','gtd'].forEach(t=>MG_FAST.add(t));
  /* retrato de uma partida que este aparelho ainda não montou (perdeu o começo ou o Arcade
     estava carregando): monta agora, com a mesma semente e o mesmo instante do anfitrião */
  {const _on=mgOnMsg;mgOnMsg=function(p){
    try{
      const g=p&&WRAP_TYPES[p.t],r=MG.room;
      if(g&&r&&p.id===r.id&&r.g===g&&p.from===r.host&&r.host!==uid3()&&p.s&&p.s.ph!=='over'&&MG.open){
        const cur=MG.g;
        if(!cur||cur.l8!==g||p.t0>cur.gid()){
          r.st='play';if(g==='gartic'&&p.s.mode)r.opt={...(r.opt||{}),m:p.s.mode};
          mgStartLocal(r,p.seed,p.t0)}
      }
    }catch(e){console.warn('[lote 8] retrato',e)}
    return _on.apply(this,arguments)}}
  /* no fim, o resultado ocupa o palco inteiro */
  {const _so=mgShowOver;mgShowOver=function(res){
    const o=_so.apply(this,arguments);
    try{const g=document.querySelector('#mgMain .mg-game.l8');if(g){g.classList.add('l8-over');document.activeElement?.blur?.();const m=$('mgMain');if(m)m.scrollTop=0;requestAnimationFrame(()=>{if(g.isConnected)mgFit()})}}catch(e){console.warn('[lote 8] fim',e)}
    return o}}
  const tooFew=r=>!!r&&r.mode==='multi'&&r.g==='gartic'&&r.opt?.m==='telefone'&&r.players.length<TELMIN;
  /* Código do Véu em equipes sem bots: papéis que ficariam vazios */
  const vacant=r=>{const s=assign(r.players,'equipes',r.opt?.seats||{});return[0,1].flatMap(t=>['spy','agent'].filter(role=>!s.some(q=>q.team===t&&q.role===role)).map(role=>`${TEAM[t].n} · ${role==='spy'?'Espião':'Agente'}`))};
  const noRoles=r=>!!r&&r.mode==='multi'&&r.g==='codenames'&&r.bots===false&&r.opt?.m!=='dupla'&&vacant(r).length>0;
  {const _go=mgStartHost;mgStartHost=function(){
    const r=MG.room;
    if(tooFew(r)&&r.host===uid3()){r.st='lobby';mgPublish();toast(`O Telefone Sem Fio precisa de pelo menos ${TELMIN} pessoas.`);mgLobby();return}
    if(noRoles(r)&&r.host===uid3()){r.st='lobby';mgPublish();toast('Sem bots, os quatro papéis precisam de pessoas.');mgLobby();return}
    return _go.apply(this,arguments)}}
  /* sala: aviso do Telefone e escolha de equipe e papel do Código do Véu */
  function lobbyExtra(){
    const r=MG.room,m=$('mgMain');if(!r||!m||MG.view!=='lobby'||r.mode!=='multi'||m.querySelector('.l8-lobby'))return;
    const host=r.host===uid3(),after=m.querySelector('.s38-lobby')||m.querySelector('.mg-rule');if(!after)return;
    if(r.g==='gartic'){
      if(r.opt?.m!=='telefone')return;
      const box=document.createElement('p'),few=tooFew(r),n=r.players.length;box.className='l8-lobby l8-tel'+(few?' few':'');box.setAttribute('role','status');
      box.textContent=few?`Telefone Sem Fio: mínimo de ${TELMIN} pessoas. Falta${TELMIN-n===1?'':'m'} ${TELMIN-n}.`:n===TELMIN?`Com ${n} pessoas cada corrente tem só um desenho. Com 4 a 6 fica melhor.`:`${n} pessoas: cada corrente passa por todas.`;
      after.before(box);
      if(few){const b=$('mgStart');if(b)b.disabled=true}
      return;
    }
    if(r.g!=='codenames')return;
    const mode=r.opt?.m==='dupla'?'dupla':'equipes',seats=assign(r.players,mode,r.opt?.seats||{});
    const opts=mode==='dupla'?[['cs','Espião'],['ca','Agente']]:[['cs','Carmesim · Espião'],['ca','Carmesim · Agente'],['ss','Safira · Espião'],['sa','Safira · Agente']];
    const fill=mode==='dupla'?(seats.length>2?'Com mais de 2 pessoas, quem sobra entra como Agente.':''):vacant(r).join(', '),off=r.bots===false;
    if(noRoles(r)){const b=$('mgStart');if(b)b.disabled=true}
    const box=document.createElement('section');box.className='l8-lobby l8-seats';box.setAttribute('aria-label','Equipes e papéis');
    box.innerHTML=`<p class="mgb-h">Equipes e papéis</p><ul>${seats.map(s=>{const p=r.players.find(q=>q.u===s.u),k=seatKey(s);return`<li><b>${esc(p.n)}</b>${host?`<div class="l8-segs" role="group" aria-label="Papel de ${esc(p.n)}">${opts.map(([v,n])=>`<button type="button" class="s38-o l8-seg${v===k?' on':''}" data-seat="${esc(s.u)}|${v}" aria-pressed="${v===k}">${n}</button>`).join('')}</div>`:`<span class="sub">${opts.find(o=>o[0]===k)?.[1]||''}</span>`}</li>`}).join('')}</ul>
      <p class="sub">${mode==='dupla'?fill||'Um dá as dicas, o outro revela.':fill?(off?`Sem bots, falta gente em: ${fill}.`:`O Perseus assume: ${fill}.`):'Todos os papéis estão com pessoas.'}</p>${host?'<button type="button" class="btn small" data-seat="auto">Distribuir automaticamente</button>':''}`;
    after.after(box);
    box.querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>{
      const room=MG.room;if(!room||room.host!==uid3())return;
      if(b.dataset.seat==='auto')room.opt={...room.opt,seats:{}};
      else{
        const cut=b.dataset.seat.lastIndexOf('|'),u=b.dataset.seat.slice(0,cut),v=b.dataset.seat.slice(cut+1);
        const cur=Object.fromEntries(assign(room.players,mode,room.opt.seats||{}).map(s=>[s.u,seatKey(s)])),old=cur[u];
        /* espião é um por equipe: quem estava no posto troca de lugar */
        if(v.endsWith('s'))Object.keys(cur).forEach(q=>{if(q!==u&&(cur[q]===v||(mode==='dupla'&&cur[q].endsWith('s'))))cur[q]=old});
        cur[u]=v;room.opt={...room.opt,seats:cur};
      }
      window.GFX60.som('ui_confirma','confirm');const f=b.dataset.seat;mgPublish();mgLobby();$('mgMain')?.querySelector(`[data-seat="${CSS.escape(f)}"]`)?.focus();
    });
  }
  {const _lb=mgLobby;mgLobby=function(){const o=_lb.apply(this,arguments);try{lobbyExtra()}catch(e){console.warn('[lote 8] sala',e)}return o}}

  /* ===================== registro ===================== */
  const cdFix=o=>{if(!CDMODE[o.m])o.m='equipes';if(!['agente','espiao'].includes(o.p))o.p='agente';
    const s={};if(o.seats&&typeof o.seats==='object')Object.entries(o.seats).slice(0,8).forEach(([u,v])=>{if(SEAT[v])s[u]=v});o.seats=s};
  defineArcadeGame('codenames',{...GAMES12.codenames,name:'Código do Véu',short:'Código',ico:'🕵️',status:'ready',make:codenames,modes:['ai','mesa'],max:6,rec:false,unit:'pts',W:640,H:480,pad:'',
    desc:'Palavras-código no tabuleiro 5×5: o Mestre Espião dá uma dica, os Agentes revelam. Cuidado com a Entidade.',
    rule:'Carmesim tem 9 palavras e começa; Safira tem 8; há 7 Civis e 1 Entidade (quem a revela perde na hora). A dica é uma palavra, sem repetir nem derivar das cartas fechadas, com um número: até número + 1 palpites. Com 0 ou ∞ os palpites são livres. É preciso abrir ao menos uma carta antes de passar.',
    keys:'Clique na carta e confirme · setas movem, Enter escolhe e confirma · P passa',touch:'Toque na carta e confirme no botão',
    setup:{
      def:()=>({m:'equipes',p:'agente',seats:{}}),
      fields:o=>o._m==='ai'?[{k:'p',l:'Seu papel',opts:[{v:'agente',n:'Agente',ico:'🎯',d:'O Perseus dá as dicas e você revela as cartas.'},{v:'espiao',n:'Mestre Espião',ico:'👁️',d:'Você vê o mapa e dá as dicas; o Perseus adivinha.'}]}]
        :[{k:'m',l:'Modo',opts:Object.entries(CDMODE).map(([v,m])=>({v,n:m.n,ico:m.ico,d:m.d}))}],
      fix:cdFix,
      intro:o=>o._m==='mesa'?'Papel sem ninguém é assumido pelo Perseus. O anfitrião escolhe quem fica onde.':'Sua equipe é a Carmesim; o Perseus também joga pela Safira.',
      sum:o=>o._m==='mesa'&&o.m==='dupla'?'Relógio de 8, 7, 6 ou 5 minutos pela dificuldade. Civil custa 20 s; carta Safira, 30 s.':'A dificuldade muda o tempo de cada turno. Se o espião humano não responder, o Perseus dá a dica.'
    }});
  const gtFix=o=>{
    if(o._m==='solo'){o.m='rascunho';if(!['3','5','8'].includes(String(o.r)))o.r='3'}
    else{if(o.m!=='telefone')o.m='classico';if(!['1','2','3'].includes(String(o.r)))o.r='2'}
    o.r=String(o.r);if(o.h!=='n')o.h='s'};
  defineArcadeGame('gartic',{...GAMES12.gartic,name:'Esboço Oculto',short:'Esboço',ico:'🖍️',status:'ready',make:gartic,modes:['solo','mesa'],max:6,rec:true,unit:'pts',top3:true,W:BW,H:BH,pad:'',solo:'⏱️ Rascunho Rápido',
    desc:'Lousa de desenho em três jogos: Gartic Clássico, Telefone Sem Fio com álbum e Rascunho Rápido contra o relógio.',
    rule:'Clássico: um desenha a palavra secreta e a mesa chuta; quanto antes, mais pontos. Telefone: frase vira desenho que vira frase, e no fim o álbum vai a voto. Solo: a nota é de cobertura e traço, não de reconhecimento.',
    keys:'Arraste para desenhar · B pincel · E borracha · G balde · 1-4 tamanho · Ctrl+Z desfaz',touch:'Desenhe com o dedo; as ferramentas ficam embaixo',
    setup:{
      def:()=>({m:'classico',r:'2',h:'s'}),
      fields:o=>o._m==='solo'?[{k:'r',l:'Temas',opts:['3','5','8'].map(v=>({v,n:`${v} temas`}))}]
        :[{k:'m',l:'Modo',opts:['classico','telefone'].map(v=>({v,n:GTMODE[v].n,ico:GTMODE[v].ico,d:GTMODE[v].d}))},
          ...(o.m==='telefone'?[]:[{k:'r',l:'Rodadas',opts:['1','2','3'].map(v=>({v,n:v==='1'?'1 rodada':`${v} rodadas`,d:'Todos desenham em cada uma'}))},{k:'h',l:'Dicas de letras',opts:[{v:'s',n:'Ligadas',d:'Uma letra na metade e outra aos três quartos do tempo.'},{v:'n',n:'Desligadas'}]}])],
      fix:gtFix,
      intro:o=>o._m==='mesa'?(o.m==='telefone'?`Telefone Sem Fio: de ${TELMIN} a 6 pessoas.`:'Gartic Clássico: de 2 a 6 pessoas.'):'Rascunho Rápido: a nota mede cobertura e traço. O jogo não reconhece o desenho.',
      sum:o=>o._m==='solo'?'Tempo por tema: 75, 60, 45 ou 35 s pela dificuldade.':o.m==='telefone'?'A dificuldade muda o tempo para escrever e desenhar. Parte não enviada é preenchida pelo Véu.':'Tempo por desenho: 100, 80, 70 ou 55 s pela dificuldade.'
    }});

  T3.lote8={
    cdn:{THEMES,WORDS,tags:w=>[...(TAGS[w]||[])],check:checkClue,senses,rank:aiRank,agent:aiAgent,clue:aiClue,assign,deal},
    gt:{board:makeBoard,pack:packOps,unpack:unpackOps,score:draftScore,judge,dist:editDist,WORDS:DWORDS,PHRASES,INK:INK.map(q=>q[0]),SIZES,courier,mailbox,W:BW,H:BH,MAXPTS,TELMIN},
    ach:NEW.map(a=>a[0])
  };
  console.info('[Tulpa] Arcade lote 8 carregado (Código do Véu e Esboço Oculto)');
})();
