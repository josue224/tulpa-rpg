/* ===== CATÁLOGOS DO MANUAL TULPA (V1.2) ===== */
const CARGA={Leve:1,'Médio':2,Pesado:3,Bolso:0};
const SOCIAL=['Empatia','Enganação','Etiqueta','Intimidação','Liderança','Persuasão','Sedução'];
const MENTAL_ATTRS=['Inteligência','Percepção','Presença','Carisma','Aparência'];
const AGILITY_SKILLS=['Acrobacia','Atletismo','Escalada','Esquiva','Furtividade','Natação','Reflexo'];
const ATTACK_SKILLS=['Briga','Armas Brancas','Armas de Disparo','Arremesso'];

/* Armas: [nome, categoria, peso, dado, margem de crítico, perícia, efeito] */
const BLEED='sangrando',STUN='atordoado';
const _W=[
['Faca / Canivete','Corpo a corpo','Leve','1d4',19,'Armas Brancas','b'],['Cassetete / Bastão','Corpo a corpo','Médio','1d6',20,'Armas Brancas','s'],['Martelo','Corpo a corpo','Médio','1d6',20,'Armas Brancas','s'],['Machado de mão','Corpo a corpo','Médio','1d8',20,'Armas Brancas','b'],['Espada curta','Corpo a corpo','Médio','1d6',19,'Armas Brancas','b'],['Espada longa','Corpo a corpo','Pesado','1d8',19,'Armas Brancas','b'],['Machado grande','Corpo a corpo','Pesado','1d12',20,'Armas Brancas','b'],['Cajado','Corpo a corpo','Pesado','1d8',20,'Armas Brancas','s'],
['Arco curto','Distância','Médio','1d6',20,'Armas de Disparo','b'],['Arco longo','Distância','Pesado','1d8',20,'Armas de Disparo','b'],['Estilingue','Distância','Leve','1d4',20,'Armas de Disparo',''],['Besta leve','Distância','Médio','1d6',19,'Armas de Disparo','b'],['Besta pesada','Distância','Pesado','1d10',19,'Armas de Disparo','b'],['Pistola','Distância','Médio','1d8',19,'Armas de Disparo','b'],['Revólver','Distância','Médio','1d10',20,'Armas de Disparo','b'],['Espingarda curta','Distância','Pesado','2d6',20,'Armas de Disparo','b'],['Escopeta (12 gauge)','Distância','Pesado','2d8',20,'Armas de Disparo','b'],['Rifle de precisão','Distância','Pesado','2d10',19,'Armas de Disparo','b'],['Granada (explosivo)','Especial','Médio','2d6',20,'Arremesso','A'],['Coquetel molotov','Especial','Médio','1d6',20,'Arremesso','F'],
['Soco inglês','Corpo a corpo','Leve','1d4',20,'Briga','s'],['Corrente/Chicote','Corpo a corpo','Médio','1d6',20,'Armas Brancas','b'],['Bastão retrátil (tonfa)','Corpo a corpo','Médio','1d6',20,'Armas Brancas','s'],['Katana','Corpo a corpo','Médio','1d8',19,'Armas Brancas','b'],['Lança curta','Corpo a corpo','Médio','1d6',20,'Armas Brancas','b'],['Lança longa','Corpo a corpo','Pesado','1d8',20,'Armas Brancas','b'],['Marreta','Corpo a corpo','Pesado','1d10',20,'Armas Brancas','s'],['Foice','Corpo a corpo','Pesado','1d10',20,'Armas Brancas','b'],['Tridente','Corpo a corpo','Pesado','1d8',20,'Armas Brancas','b'],['Arpão','Distância','Pesado','1d8',20,'Armas de Disparo','b'],['Zarabatana','Distância','Leve','1d4',20,'Armas de Disparo','V'],['Arpão de pesca (lançado)','Distância','Médio','1d6',20,'Arremesso','b'],['Pistola de pregos (adaptada)','Distância','Médio','1d6',20,'Armas de Disparo','b'],['Submetralhadora','Distância','Médio','2d6',19,'Armas de Disparo','b'],['Fuzil de assalto','Distância','Pesado','2d8',19,'Armas de Disparo','b'],['Lança-chamas','Distância','Pesado','2d6',20,'Armas de Disparo','F'],['Arco composto','Distância','Médio','1d8',20,'Armas de Disparo','b'],['Dardo de arremesso','Distância','Leve','1d4',20,'Arremesso','b'],['Bomba caseira','Especial','Médio','2d6',20,'Arremesso','A'],['Mina terrestre','Especial','Pesado','3d6',20,'Arremesso','A'],
['Adaga cerimonial','Corpo a corpo','Leve','1d4',19,'Armas Brancas','b'],['Punhal duplo','Corpo a corpo','Leve','1d6',19,'Armas Brancas','b'],['Bastão elétrico (taser melee)','Corpo a corpo','Médio','1d6',20,'Armas Brancas','E'],['Machado de bombeiro','Corpo a corpo','Pesado','1d10',20,'Armas Brancas','b'],['Espada bastarda','Corpo a corpo','Pesado','1d10',19,'Armas Brancas','b'],['Montante / Claymore','Corpo a corpo','Pesado','2d6',19,'Armas Brancas','b'],['Nunchaku','Corpo a corpo','Leve','1d6',20,'Armas Brancas','s'],['Bo staff (bastão longo)','Corpo a corpo','Médio','1d8',20,'Armas Brancas','s'],['Picareta','Corpo a corpo','Pesado','1d10',20,'Armas Brancas','b'],['Lança tribal (ponta de pedra)','Corpo a corpo','Médio','1d6',20,'Armas Brancas','b'],['Shuriken (estrela ninja)','Distância','Leve','1d4',20,'Arremesso','b'],['Kunai','Distância','Leve','1d4',20,'Arremesso','b'],['Chakram (disco cortante)','Distância','Médio','1d6',19,'Arremesso','b'],['Bumerangue','Distância','Médio','1d6',20,'Arremesso',''],['Mosquete antigo','Distância','Pesado','1d10',20,'Armas de Disparo','b'],['Espingarda de caça (cano longo)','Distância','Pesado','2d8',20,'Armas de Disparo','b'],['Pistola automática','Distância','Médio','1d8',19,'Armas de Disparo','b'],['Metralhadora leve','Distância','Pesado','1d12',19,'Armas de Disparo','b'],['Lança-granadas','Distância','Pesado','2d8',20,'Armas de Disparo','A'],['Bazuca','Distância','Pesado','3d10',20,'Armas de Disparo','A'],
['Facão (regra da casa)','Corpo a corpo','Médio','1d6',19,'Armas Brancas','b']
];
const WEAPONS=_W.map(([name,cat,peso,dado,critMin,skill,fx])=>{
  const w={name,cat,peso,dado,critMin,skill,area:false,effects:[],note:''};
  if(fx==='b')w.effects.push({status:BLEED,when:'crit'});
  if(fx==='s')w.effects.push({status:STUN,when:'crit',house:true});
  if(fx==='E')w.effects.push({status:STUN,when:'crit'}),w.note='+ choque';
  if(fx==='V')w.effects.push({status:'envenenado',when:'hit'}),w.note='+ veneno';
  if(fx==='F')w.effects.push({status:'queimando',when:'hit'}),w.note='+ fogo contínuo';
  if(fx==='A')w.area=true,w.note='em área';
  if(name.startsWith('Lança-granadas')||name==='Bazuca')w.area=true,w.note='em área';
  return w;
});
const UNARMED={name:'Soco',cat:'Corpo a corpo',peso:'Bolso',dado:'1d2',critMin:20,skill:'Briga',area:false,effects:[],note:'desarmado'};

/* Proteções: [nome, categoria, peso, defesa, slot] */
const PROTECTIONS=[
['Roupas comuns','Vestimenta','Leve',0,'roupa'],['Roupas grossas','Vestimenta','Leve',1,'roupa'],['Jaqueta reforçada','Vestimenta','Leve',1,'roupa'],['Casaco pesado','Vestimenta','Médio',2,'roupa'],['Couro simples','Vestimenta','Médio',2,'roupa'],['Couro reforçado','Vestimenta','Pesado',3,'roupa'],['Armadura de tecido antigo','Vestimenta','Médio',2,'roupa'],['Armadura de couro antiga','Vestimenta','Pesado',3,'roupa'],['Colete acolchoado','Vestimenta','Médio',2,'tronco'],
['Colete tático leve','Equipamento','Médio',3,'tronco'],['Colete tático pesado','Equipamento','Pesado',4,'tronco'],['Colete à prova de balas I','Equipamento','Médio',4,'tronco'],['Colete à prova de balas II','Equipamento','Pesado',5,'tronco'],['Armadura leve moderna','Equipamento','Médio',4,'tronco'],['Armadura média moderna','Equipamento','Pesado',5,'tronco'],['Armadura pesada moderna','Equipamento','Pesado',6,'tronco'],
['Cota de malha','Equipamento','Pesado',5,'tronco'],['Peitoral de placas','Equipamento','Pesado',6,'tronco'],['Capacete simples','Equipamento','Leve',1,'cabeca'],['Capacete reforçado','Equipamento','Médio',2,'cabeca'],['Capacete tático','Equipamento','Médio',3,'cabeca'],
['Escudo improvisado','Equipamento','Médio',2,'escudo'],['Escudo pequeno','Equipamento','Médio',2,'escudo'],['Escudo médio','Equipamento','Pesado',3,'escudo'],['Escudo grande','Equipamento','Pesado',4,'escudo'],['Escudo balístico','Equipamento','Pesado',5,'escudo'],
['Placas de metal improvisadas','Equipamento','Pesado',4,'tronco'],['Proteção improvisada urbana','Equipamento','Médio',2,'tronco'],['Jaqueta com placas ocultas','Vestimenta','Médio',3,'tronco'],['Roupa tática camuflada','Vestimenta','Leve',2,'roupa'],['Exoesqueleto defensivo','Equipamento','Pesado',6,'tronco'],['Colete urbano discreto','Vestimenta','Leve',2,'tronco']
].map(([name,cat,peso,def,slot])=>({name,cat,peso,def,slot}));
const SLOT_LABEL={roupa:'Roupa',tronco:'Tronco (colete/armadura)',cabeca:'Cabeça',escudo:'Escudo (ocupa 1 mão)'};

const GEAR=[
['Lanterna','Leve'],['Medidor EMF','Leve'],['Termômetro','Leve'],['Toca-fitas','Leve'],['Câmera','Médio'],['Kit médico','Médio',3],['Kit cirúrgico','Médio',3],['Suprimento de Emergência (ataduras/kit tático)','Leve',3],['Chaves','Bolso'],['Isqueiro','Bolso'],['Fita K7','Bolso'],['Munição solta','Bolso'],['Ampola','Bolso'],['Pílula','Bolso'],['Calmante forte','Bolso'],['Antibiótico','Bolso']
].map(([name,peso,qty])=>({name,peso,qty:qty||1}));

/* ---- Onda 2 (Expansão): armas, proteções e equipamentos novos ---- */
const W2=(name,cat,peso,dado,critMin,skill,fx=[],note='',area=false)=>({name,cat,peso,dado,critMin,skill,area,effects:fx.map(([status,when])=>({status,when})),note});
WEAPONS.push(
W2('Pé-de-cabra','Corpo a corpo','Médio','1d6',20,'Armas Brancas',[['atordoado','crit']],'também força portas e tampas (+5 em Atletismo para arrombar)'),
W2('Bisturi','Corpo a corpo','Bolso','1d4',18,'Armas Brancas',[['sangrando','crit']],'cortes precisos'),
W2('Foice de jardinagem','Corpo a corpo','Médio','1d8',19,'Armas Brancas',[['sangrando','crit']]),
W2('Taco com pregos','Corpo a corpo','Médio','1d8',20,'Armas Brancas',[['sangrando','crit']],'improvisado e cruel'),
W2('Corrente com cadeado','Corpo a corpo','Médio','1d6',20,'Armas Brancas',[['agarrado','crit']],'enrola o alvo no crítico'),
W2('Punhal de ferro frio','Corpo a corpo','Leve','1d4',19,'Armas Brancas',[['exposto','crit']],'ferro frio: criaturas de Inexistência e Ilusão sofrem +1d4'),
W2('Pistola sinalizadora','Distância','Médio','1d6',20,'Armas de Disparo',[['queimando','hit'],['ofuscado','crit']],'ilumina a área por 1 rodada'),
W2('Arpão de mergulho','Distância','Médio','1d8',19,'Armas de Disparo',[['agarrado','hit']],'alcance curto; o cabo prende o alvo'),
W2('Rifle de dardos tranquilizantes','Distância','Médio','1d2',20,'Armas de Disparo',[['sonolento','hit']],'dardo sedativo'),
W2('Espingarda de sal grosso','Distância','Pesado','1d6',20,'Armas de Disparo',[['exposto','crit']],'sal grosso: espantos e espíritos recuam'),
W2('Bomba de fumaça','Especial','Leve','1d2',20,'Arremesso',[['ofuscado','hit']],'nuvem de 3 m por 2 rodadas',true),
W2('Granada de luz (flashbang)','Especial','Leve','1d2',20,'Arremesso',[['ofuscado','hit'],['surdo','hit']],'estouro de luz e som',true),
W2('Frasco de água benta','Especial','Leve','1d4',20,'Arremesso',[['corroido','hit']],'queima o que é profano',true),
W2('Coquetel de ácido','Especial','Leve','1d6',20,'Arremesso',[['corroido','hit']],'frasco artesanal',true),
W2('Boleadeira','Distância','Leve','1d4',20,'Arremesso',[['caido','hit']],'enrola as pernas do alvo')
);
[['Jaqueta de couro com tachas','Vestimenta','Médio',2,'roupa'],['Colete de cerâmica leve','Equipamento','Médio',4,'tronco'],['Capacete de motociclista','Equipamento','Médio',2,'cabeca'],['Porta de carro (escudo)','Equipamento','Pesado',3,'escudo'],['Manto bordado com sigilos','Vestimenta','Leve',1,'roupa']].forEach(([name,cat,peso,def,slot])=>PROTECTIONS.push({name,cat,peso,def,slot}));
[['Kit de gazuas','Bolso'],['Lupa de joalheiro','Bolso'],['Binóculos','Leve'],['Estetoscópio','Bolso'],['Máscara de gás','Leve'],['Gravador de voz digital','Leve'],
 ['Morfina (ampola)','Bolso',2],['Adrenalina (autoinjetor)','Bolso',2],['Ansiolítico','Bolso',3],['Antídoto','Bolso',2],['Bandagem hemostática','Bolso',3],['Café extraforte','Bolso',3],['Sais aromáticos','Bolso',2],['Pomada para queimaduras','Bolso',2],
 ['Amuleto de olho turco','Bolso'],['Relógio de bolso parado','Bolso'],['Espelho de obsidiana','Leve'],['Rosário de dentes','Bolso'],['Vela de sebo negro','Leve'],['Ferradura torta','Bolso'],['Medalhão do vigia','Leve'],['Boneca sem rosto','Leve']
].forEach(([name,peso,qty])=>GEAR.push({name,peso,qty:qty||1}));

/* Estados (Tabela de Estado + estados do sistema). mods: attrDice, skillDice, physDice, socialDice, skillFlat, defense, disadv, flags, dot */
const ST=(id,name,group,narr,text,extra)=>({id,name,group,narr,text,...extra});
const STATUS_DEFS=[
ST('ansioso','Ansioso','manual','Seu coração acelera, suas mãos tremem e você olha para todos os lados.','−1 em Inteligência e Percepção; não pode descansar totalmente.',{attrDice:{'Inteligência':-1,'Percepção':-1},flags:['semDescansoTotal']}),
ST('envenenado','Envenenado','manual','Queimação pelo corpo, músculos pesados e visão embaçada.','Perde 1 de vida por turno; −1 em Força e Destreza.',{dot:{fixed:1,label:'Veneno'},attrDice:{'Força':-1,'Destreza':-1}}),
ST('tenso','Tenso','manual','Cada som parece alto demais; músculos rígidos.','−1 em testes sociais; +1 em testes de Percepção.',{socialDice:-1,attrDice:{'Percepção':1}}),
ST('agarrado','Agarrado','manual','Algo prende seus braços e pernas.','Deslocamento 0; não usa armas de duas mãos; −1 dado em testes físicos. Escapar gasta a Ação Padrão.',{flags:['semMover','semDuasMaos'],physDice:-1}),
ST('caido','Caído','manual','Você perde o equilíbrio e vai ao chão.','Oponente tem vantagem em ataques corpo a corpo; +2 na Defesa contra disparos; levantar gasta 1 ação.',{flags:['caido']}),
ST('suprimido','Suprimido','manual','As balas varrem o seu esconderijo e você não ousa levantar a cabeça.','Sair da cobertura ou se expor dá ao atirador um Tiro Livre imediato contra a sua Defesa. Dura até o próximo turno dele.'),
ST('atordoado','Atordoado','manual','Zumbido na mente, visão dupla.','Perde a próxima ação; −5 na Defesa até se recuperar.',{defense:-5,flags:['perdeAcao']}),
ST('exausto','Exausto','manual','Músculos doem, respiração pesada.','−1 em testes físicos; não pode correr.',{physDice:-1,flags:['semCorrer']}),
ST('confuso','Confuso','manual','As vozes se embaralham; não distingue amigo de inimigo.','50% de chance de agir errado (atacar aliado, andar para o lado errado).',{flags:['confuso']}),
ST('amedrontado','Amedrontado','manual','Um arrepio percorre sua espinha; instintos gritam para fugir.','Deve rolar Empatia para não fugir.',{flags:['testeFuga']}),
ST('sangrando','Sangrando','manual','O sangue escorre pela ferida aberta.','Perde 1 PV a cada rodada; se não tratado, pode agravar.',{dot:{fixed:1,label:'Sangramento'}}),
ST('cego','Cego','manual','Tudo fica escuro diante de você.','Desvantagem total em ataques e Percepção baseada em visão.',{disadv:['ataque'],disadvSkills:['Observação','Investigação','Rastreamento']}),
ST('surdo','Surdo','manual','Um silêncio absoluto toma conta.','Desvantagem em Audição; não percebe emboscadas.',{disadvSkills:['Audição']}),
ST('silenciado','Silenciado','manual','Sua voz foi arrancada por algo invisível.','Não pode lançar rituais que exijam fala nem se comunicar verbalmente.',{flags:['semFala']}),
ST('enlouquecido','Enlouquecido','manual','A realidade se distorce; risadas ecoam na sua cabeça.','Ataca qualquer alvo aleatório ao redor; não distingue aliados.',{flags:['alvoAleatorio']}),
ST('paralisado','Paralisado','manual','Seu corpo endurece como pedra.','Não pode agir ou se mover até passar no teste.',{flags:['semAgir','semMover']}),
ST('congelado','Congelado','manual','Uma camada de gelo prende seus movimentos.','Não pode se mover e nem atacar.',{flags:['semMover','semAtacar']}),
ST('queimando','Queimando','manual','As chamas envolvem sua pele.','Perde 1d4 PV por turno até apagar o fogo.',{dot:{dice:'1d4',label:'Fogo'}}),
ST('euforico','Eufórico','manual','Uma onda de energia artificial invade seu corpo.','+1 em Força e Destreza (agilidade); −2 na Defesa.',{attrDice:{'Força':1,'Destreza':1},defense:-2}),
ST('ofuscado','Ofuscado','manual','Uma luz intensa cega seus olhos temporariamente.','Desvantagem em ataques à distância e percepção visual.',{disadv:['ataqueDistancia'],disadvSkills:['Observação']}),
ST('embriagado','Embriagado','manual','Sua fala enrola e o mundo gira.','−1 em Precisão (disparo/arremesso) e Defesa; ignora o estado Amedrontado.',{skillDice:{'Armas de Disparo':-1,'Arremesso':-1},defense:-1,flags:['imuneMedo']}),
ST('apatia','Apatia','manual','Você perde o interesse e o corpo pesa.','Não pode usar reações; −1 em testes sociais.',{flags:['semReacao'],socialDice:-1}),
ST('frenesi','Frenesi','manual','Um instinto animalesco toma conta de você.','+1 em ataques corpo a corpo, mas não pode se defender.',{skillDice:{'Briga':1,'Armas Brancas':1},flags:['semDefender']}),
ST('hipnotizado','Hipnotizado','manual','Sua mente é puxada por palavras estranhas.','Obedece a uma ordem simples; pode tentar resistir a cada turno.',{flags:['obedece']}),
ST('amarrado','Amarrado','manual','Cordas ou correntes apertam seus membros.','Não pode se mover; testes físicos para escapar.',{flags:['semMover']}),
ST('afogado','Afogado','manual','A água invade seus pulmões.','Perde 1d4 PV por turno até respirar; −1 em Força.',{dot:{dice:'1d4',label:'Afogamento'},attrDice:{'Força':-1}}),
ST('enjoado','Enjoado','manual','Seu estômago revira.','−1 em todos os testes físicos; Resistência para não vomitar.',{physDice:-1}),
ST('sonolento','Sonolento','manual','Seus olhos pesam e a mente desacelera.','−1 em testes de Concentração (Resistência/Teosofia); falhando 3 vezes, adormece.',{skillDice:{'Resistência':-1,'Teosofia':-1}}),
ST('marcado','Marcado','manual','Um símbolo brilha em sua pele.','Ao tentar se esconder, inimigos têm vantagem para encontrá-lo.',{flags:['marcado']}),
ST('corrompido','Corrompido','manual','Energia sombria pulsa em suas veias.','−1 em testes sociais; +10 em ataques de Inexistência.',{socialDice:-1,flags:['ataqueInexistencia']}),
ST('apavorado','Apavorado','manual','O pavor congela sua alma.','Não pode atacar a fonte do medo; deve fugir ou se esconder.',{flags:['semAtacarFonte']}),
ST('exaurido','Exaurido','sistema','Falta de sono e esgotamento mental.','−1d20 no primeiro teste (consumido ao rolar).',{once:{dieDelta:-1}}),
ST('torpor','Torpor','sistema','Efeito do sedativo.','−1d20 em Agilidade (Destreza) e Percepção durante a cena.',{attrDice:{'Destreza':-1,'Percepção':-1}}),
ST('estigmas','Estigmas de Sobrecarga','sistema','Vasos oculares estourados, sangramento nasal, tremores.','−1d20 em Furtividade ou interações sociais que tentem ocultar o estado físico.',{skillDice:{'Furtividade':-1}}),
ST('infeccao','Infecção Tecidual','sistema','A ferida mal fechada infecciona.','−1d20 em Vigor (Constituição) e Força até tratar com antibióticos ou nova Síntese.',{attrDice:{'Constituição':-1,'Força':-1}}),
ST('feridaexposta','Ferida Exposta','sistema','Os grampos rasgaram a pele.','+3 na DT da futura cirurgia.',{}),
ST('agonia','Agonia / Morrendo','sistema','Os tecidos internos estão rompidos.','Incapaz de agir. Tem 3 turnos para ser estabilizado (cura ou Sutura); um golpe com dano ≥ metade do Vital máximo o finaliza.',{flags:['semAgir','semMover']}),
ST('vulneravel','Vulnerável','sistema','Você se expôs ao agir sem cobertura.','−1 em Destreza até o início do seu próximo turno.',{attrDice:{'Destreza':-1},untilTurn:true}),
ST('alerta','Em Alerta','sistema','Sentidos focados no ambiente.','+1 em Destreza, somente para Reflexo e Esquiva. Termina ao ser atacado ou no início do seu próximo turno (pode ativar de novo).',{skillDice:{'Esquiva':1,'Reflexo':1},untilTurn:true}),
ST('morto','Morto','sistema','O corpo não resistiu.','Fora de combate definitivamente (o Mestre decide o destino do personagem).',{flags:['semAgir','semMover','semDefender']}),
ST('almavazia','Alma Esvaziada','sistema','Sem Essência, a alma começa a se desfazer.','Essência em 0: −1d20 em todos os testes e perde 1 Vital por rodada (ignora resistência). Some quando recupera qualquer Essência.',{allDice:-1,dot:{fixed:1,label:'Alma esvaziada'}}),
ST('desistente','Desistente (Colapso)','sistema','Você desistiu do Êxtase e a mente apagou.','Incapacitado até o fim da cena; Lucidez fica em 0 sem recuperar pontos.',{flags:['semAgir']}),
ST('emotivo','Emotivo','sistema','Memória forte do passado.','Teste de Resistência falhou: fica emotivo por uma rodada.',{}),
ST('segurando','Segurando','sistema','Você mantém alguém preso com uma das mãos.','Metade do deslocamento e 1 mão ocupada enquanto segurar. Soltar é livre.',{flags:['segurando']})
];
/* Onda 1 · novos estados (efeitos lidos pelo motor de combate) */
STATUS_DEFS.push(
ST('desrealizado','Desrealizado','manual','O mundo parece um cenário de papelão; nada ao redor parece sólido.','−1 dado em Observação e Audição; +1 dado em Resistência contra ilusões (nada parece real o bastante para assustar).',{skillDice:{'Observação':-1,'Audição':-1,'Resistência':1}}),
ST('ecoado','Ecoado','manual','Toda mancha vira um rosto, todo ruído vira uma palavra.','−1 dado em Intuição e Investigação; o Mestre pode entregar uma pista falsa a cada teste falho.',{skillDice:{'Intuição':-1,'Investigação':-1}}),
ST('abencoado','Abençoado','manual','Um calor tranquilo pousa nos ombros, como uma mão amiga.','+1 dado em Resistência e +1 na Defesa até o fim da cena.',{skillDice:{'Resistência':1},defense:1}),
ST('enraizado','Enraizado','manual','Raízes prendem seus pés ao chão, firmes como pedra.','Não pode se mover, mas ganha +2 na Defesa e não pode ser derrubado.',{flags:['semMover'],defense:2}),
ST('iluminado','Iluminado','manual','Uma luz insiste em seguir você por onde for.','+1 dado em Observação e Investigação; desvantagem em Furtividade e inimigos o encontram com facilidade.',{skillDice:{'Observação':1,'Investigação':1},disadvSkills:['Furtividade'],flags:['marcado']}),
ST('corroido','Corroído','manual','Algo come sua pele e suas proteções devagar.','Perde 1d4 de VT por turno e −1 na Defesa até ser lavado (ação padrão com água ou Medicina DT 12).',{dot:{dice:'1d4',label:'Corrosão'},defense:-1}),
ST('velado','Velado','manual','Sua silhueta escorrega da atenção dos outros.','+1 dado em Furtividade e Esquiva; termina se você atacar.',{skillDice:{'Furtividade':1,'Esquiva':1}}),
ST('exposto','Exposto','manual','Cada mentira sua parece escrita na testa.','−2 na Defesa e desvantagem em Enganação.',{defense:-2,disadvSkills:['Enganação']}),
ST('inspirado','Inspirado','manual','Uma certeza súbita: agora vai dar certo.','+1 dado no próximo teste (consumido ao rolar).',{once:{dieDelta:1}}),
ST('fragmentado','Fragmentado','manual','Lembranças trocam de lugar; você já não sabe o que viveu.','−1 dado em Pesquisa e Intuição e −1 em testes sociais.',{skillDice:{'Pesquisa':-1,'Intuição':-1},socialDice:-1}),
ST('vaticinado','Vaticinado','manual','Você ouviu a história de como cai, e ela não sai da cabeça.','−1 dado em ataques (Briga, Armas Brancas, Armas de Disparo, Arremesso) e em Resistência.',{skillDice:{'Briga':-1,'Armas Brancas':-1,'Armas de Disparo':-1,'Arremesso':-1,'Resistência':-1}})
);
const STATUS_BY_ID=Object.fromEntries(STATUS_DEFS.map(s=>[s.id,s]));

/* Traumas */
const TRAUMA_DEFS=[
{id:'tremor',name:'Tremor',grp:'Combate',text:'−1 dado em todos os testes referentes a ataque.',skillDice:{'Briga':-1,'Armas Brancas':-1,'Armas de Disparo':-1,'Arremesso':-1}},
{id:'paralisia',name:'Paralisia',grp:'Combate',text:'No primeiro turno de cada combate, deve passar em Resistência ou perde a ação.',flags:['paralisiaTrauma']},
{id:'ira',name:'Ira',grp:'Combate',text:'−1 dado em Reflexo e Esquiva; só pode atacar corpo a corpo.',skillDice:{'Reflexo':-1,'Esquiva':-1},flags:['soCorpoACorpo']},
{id:'vinganca',name:'Vingança',grp:'Combate',text:'−1 dado em ataques à distância; recusa-se a recuar.',skillDice:{'Armas de Disparo':-1,'Arremesso':-1}},
{id:'hesitacao',name:'Hesitação',grp:'Combate',text:'−1 dado em Resistência e Empatia.',skillDice:{'Resistência':-1,'Empatia':-1}},
{id:'eco',name:'Eco',grp:'Combate',text:'−1 dado em testes que exigem concentração ou uso de habilidades especiais.',skillDice:{'Teosofia':-1,'Resistência':-1}},
{id:'isolamento',name:'Isolamento',grp:'Fora de combate',text:'−1 dado em Persuasão.',skillDice:{'Persuasão':-1}},
{id:'hipocondria',name:'Hipocondria',grp:'Fora de combate',text:'−1 dado em testes de perícias físicas (Atletismo, Acrobacia etc.).',physDice:-1},
{id:'culpa',name:'Culpa',grp:'Fora de combate',text:'−1 dado em testes sociais de Enganação ou Persuasão.',skillDice:{'Enganação':-1,'Persuasão':-1}},
{id:'desespero',name:'Desespero',grp:'Fora de combate',text:'−1 dado em todos os testes.',allDice:-1},
{id:'ceticismo',name:'Ceticismo',grp:'Fora de combate',text:'−1 dado em Intuição e Investigação.',skillDice:{'Intuição':-1,'Investigação':-1}},
{id:'sombras',name:'Sombras',grp:'Fora de combate',text:'−1 dado em testes de Percepção.',attrDice:{'Percepção':-1}}
];
/* Onda 3 · traumas novos */
TRAUMA_DEFS.push(
{id:'despersonalizacao',name:'Despersonalização',grp:'Fora de combate',text:'Você se vê de fora, como num filme: −1 dado em Empatia e Intuição.',skillDice:{'Empatia':-1,'Intuição':-1}},
{id:'hipervigilancia',name:'Hipervigilância',grp:'Combate',text:'+1 dado em Reflexo, mas −1 dado em Furtividade e nunca descansa totalmente.',skillDice:{'Reflexo':1,'Furtividade':-1},flags:['semDescansoTotal']},
{id:'pareidolia',name:'Pareidolia Crônica',grp:'Fora de combate',text:'Vê rostos e sinais em tudo: −1 dado em Investigação e Observação.',skillDice:{'Investigação':-1,'Observação':-1}},
{id:'mutismo',name:'Mutismo Seletivo',grp:'Fora de combate',text:'A voz some sob pressão: −1 em testes sociais.',socialDice:-1},
{id:'claustrofobia',name:'Claustrofobia',grp:'Combate',text:'Lugares fechados apertam o peito: −1 dado em testes físicos (o Mestre pode suspender em espaços abertos).',physDice:-1},
{id:'fequebrada',name:'Fé Quebrada',grp:'Fora de combate',text:'Algo que você acreditava morreu: −1 dado em Teosofia e Resistência mental contra medo.',skillDice:{'Teosofia':-1}},
{id:'amnesialacunar',name:'Amnésia Lacunar',grp:'Fora de combate',text:'Horas inteiras somem da memória: −1 dado em Pesquisa e Intuição.',skillDice:{'Pesquisa':-1,'Intuição':-1}}
);
const TRAUMA_BY_ID=Object.fromEntries(TRAUMA_DEFS.map(t=>[t.id,t]));

/* Êxtase */
const EXTASE_DEFS=[
{id:'furia',name:'Fúria',grp:'Combate',text:'+1 dado em testes de ataque corpo a corpo.',skillDice:{'Briga':1,'Armas Brancas':1}},
{id:'precisao',name:'Precisão',grp:'Combate',text:'+1 dado em testes de pontaria.',skillDice:{'Armas de Disparo':1,'Arremesso':1}},
{id:'escudo',name:'Escudo',grp:'Combate',text:'Resistência total ao próximo dano físico.',flags:['escudoExtase']},
{id:'reflexo',name:'Reflexo',grp:'Combate',text:'+1 dado em testes de Reflexo (e Esquiva).',skillDice:{'Reflexo':1,'Esquiva':1}},
{id:'desarme',name:'Desarme',grp:'Combate',text:'Em um ataque bem-sucedido, o alvo sofre −1 dado de acerto na próxima jogada de ataque.',flags:['desarmeExtase']},
{id:'sobrevida',name:'Sobrevida',grp:'Combate',text:'Ao chegar a 0 VT, role 1d6; em 4–6 permanece de pé com 1 VT.',flags:['sobrevidaExtase']},
{id:'visao',name:'Visão',grp:'Fora de combate',text:'+1 dado em Percepção (Investigação ou Observação).',skillDice:{'Investigação':1,'Observação':1}},
{id:'persuasao',name:'Persuasão',grp:'Fora de combate',text:'+1 dado de Carisma (Enganação ou Persuasão).',skillDice:{'Enganação':1,'Persuasão':1}},
{id:'memoria',name:'Memória',grp:'Fora de combate',text:'Vantagem em recuperação de informações (+10 em Intuição).',skillFlat:{'Intuição':10}},
{id:'foco',name:'Foco',grp:'Fora de combate',text:'Vantagem contra efeitos mágicos (+10 de Resistência).',skillFlat:{'Resistência':10}},
{id:'intuicao',name:'Intuição',grp:'Fora de combate',text:'Uma vez na cena, descubra a motivação real de um NPC sem teste.',flags:[]},
{id:'genio',name:'Gênio',grp:'Fora de combate',text:'+1 de INT e PRE em testes de Artesanato ou tarefas que exijam inovação.',skillDice:{'Artesanato':2,'Arte':2,'Tecnologia':2}}
];
const EXTASE_BY_ID=Object.fromEntries(EXTASE_DEFS.map(t=>[t.id,t]));

/* Correções de catálogo: arquétipo correto das trilhas segundo o manual */
/* ---- Onda 2 (Expansão): trilhas novas do Despertar ---- */
const NEW_TRACKS=[
{archetype:'Lutador',name:'Corpo Votivo',desc:'Você oferece o próprio corpo como promessa: a dor vira escudo para quem luta ao seu lado.',stages:[
 {stage:3,name:'Pele Votiva',desc:'Gaste 5 ES: +3 na Defesa por 2 rodadas.',cost:5},
 {stage:5,name:'Juramento de Sangue',desc:'Gaste 10 ES: +2 no dano dos seus ataques corpo a corpo até o fim da cena. Sempre que um aliado a até 3 m cair a 0 VT, você recupera 1d8 VT.',cost:10},
 {stage:8,name:'Mártir',desc:'Gaste 15 ES: por 3 rodadas, você recebe no lugar de um aliado a até 3 m todo o dano que ele sofreria, e tem resistência 5 a qualquer dano.',cost:15},
 {stage:10,name:'Relicário Vivo',desc:'+3 na Defesa enquanto estiver com menos da metade do Vital, e imunidade a Amedrontado e Apavorado.',cost:0}]},
{archetype:'Lutador',name:'Caçador do Véu',desc:'Treinado para enfrentar o que atravessa o véu: rastreia, prende e quebra criaturas que não deveriam existir.',stages:[
 {stage:3,name:'Faro do Outro Lado',desc:'Gaste 5 ES: +5 em Rastreamento e Observação até o fim da cena para seguir criaturas teosóficas.',cost:5},
 {stage:5,name:'Golpe de Ferro Frio',desc:'Gaste 10 ES: seu próximo ataque causa +1d8 de dano e o alvo fica Exposto.',cost:10},
 {stage:8,name:'Corrente de Prata',desc:'Gaste 15 ES: prende um inimigo a até 6 m, que fica Agarrado e Iluminado (Atletismo DT 16 para se soltar).',cost:15},
 {stage:10,name:'Sentença do Caçador',desc:'+1 dado de dano contra criaturas de Inexistência e Ilusão, e seus críticos contra elas acontecem com 18–20.',cost:0}]},
{archetype:'Gênio',name:'Arquivista do Impossível',desc:'Cataloga o inexplicável. Cada fato anotado vira uma arma, e cada contradição, uma porta.',stages:[
 {stage:3,name:'Índice Remissivo',desc:'Gaste 5 ES: +10 em Pesquisa e Investigação até o fim da cena.',cost:5},
 {stage:5,name:'Nota de Rodapé',desc:'Gaste 10 ES: marca um inimigo estudado. Ele fica Marcado, e você e aliados têm +2 no ataque contra ele por 3 rodadas.',cost:10},
 {stage:8,name:'Errata',desc:'Gaste 15 ES, uma vez por cena: anule o último teste (seu, de um aliado ou de um inimigo a até 9 m), que deve ser rolado de novo.',cost:15},
 {stage:10,name:'Biblioteca Interior',desc:'Imune a Fragmentado e Ecoado, e +5 em Teosofia em todos os testes.',cost:0}]},
{archetype:'Gênio',name:'Engenheiro de Ruído',desc:'Domina som, sinal e interferência. Silencia aliados, ensurdece inimigos e derruba qualquer aparelho.',stages:[
 {stage:3,name:'Interferência',desc:'Gaste 5 ES: cria ruído que encobre o grupo, e você e aliados próximos têm +5 em Furtividade por 2 rodadas.',cost:5},
 {stage:5,name:'Frequência Dissonante',desc:'Gaste 10 ES: inimigos a até 6 m fazem Resistência (DT 14) ou ficam Surdos por 2 rodadas.',cost:10},
 {stage:8,name:'Pulso Eletromagnético',desc:'Gaste 15 ES: desliga eletrônicos em 15 m. Inimigos de Ilusão ou tecnológicos sofrem 4d6 de dano (Resistência DT 16 reduz à metade).',cost:15},
 {stage:10,name:'Silêncio Calculado',desc:'Você e aliados a até 6 m abrem portas e andam sem fazer barulho (portas furtivas sem teste), e você tem +5 em Tecnologia sempre.',cost:0}]},
{archetype:'Ritualista',name:'Liturgista do Sol',desc:'Sacerdote da luz que cura e queima. A Fé e a Natureza respondem à sua voz.',stages:[
 {stage:3,name:'Brasa Benta',desc:'Gaste 5 ES: cura 8 VT de um aliado tocado e remove Envenenado.',cost:5},
 {stage:5,name:'Coroa de Raios',desc:'Gaste 10 ES: até 3 aliados ficam Abençoados até o fim da cena.',cost:10},
 {stage:8,name:'Meio-Dia Eterno',desc:'Gaste 15 ES: inimigos a até 9 m sofrem 3d6 de dano radiante e ficam Ofuscados (Resistência DT 16 reduz à metade e evita o estado).',cost:15},
 {stage:10,name:'Coração de Estrela',desc:'Rituais de Fé, Natureza e Sol custam 2 ES a menos (mínimo 1), e suas curas somam +2 VT.',cost:0}]},
{archetype:'Ritualista',name:'Cartógrafo do Nada',desc:'Desenha mapas de lugares que não existem e caminha por eles. Distância, para você, é sugestão.',stages:[
 {stage:3,name:'Passo Sem Chão',desc:'Gaste 5 ES: teleporte-se até 6 m para um ponto visível e ganhe +2 na Defesa até o próximo turno.',cost:5},
 {stage:5,name:'Mapa Rasurado',desc:'Gaste 10 ES: um inimigo a até 9 m fica Desrealizado e perde o movimento no próximo turno.',cost:10},
 {stage:8,name:'Atlas do Vazio',desc:'Gaste 15 ES: abra uma passagem para um lugar onde você esteve nas últimas 24 h. Até 4 aliados podem atravessar antes de ela fechar.',cost:15},
 {stage:10,name:'Ninguém em Lugar Nenhum',desc:'Uma vez por cena, quando seria reduzido a 0 VT, você some e reaparece a até 9 m com 1 VT.',cost:0}]}
];
NEW_TRACKS.forEach(t=>{if(!ORIGINAL_TRACKS.some(x=>x.name===t.name))ORIGINAL_TRACKS.push(JSON.parse(JSON.stringify(t)))});
const TRACK_ARCH_FIX={'Operador Neural':'Gênio','Canalizador das Sombras':'Ritualista','Bombardeiro Mental':'Lutador'};

/* ---- Rodada 3 · Despertar elemental: cada Trilha pertence a um Elemento Primordial ----
   O Arquétipo (Lutador, Gênio, Ritualista) é a identidade do personagem e não filtra mais a Trilha;
   o Elemento Base escolhido no Despertar é que libera as Trilhas. 24 trilhas: 5 + 5 + 5 + 5 + 4. */
const ELEMENTOS_PRIM=['Fé','Natureza','Inexistência','Ilusão','Verdade'];
const TRACK_ELEMENT={
 'Guarda da Fé':'Fé','Corpo Votivo':'Fé','Liturgista do Sol':'Fé','Arquiteto do Pensamento':'Fé','Lâmina Psíquica':'Fé',
 'Colosso Psíquico':'Natureza','Caçador do Véu':'Natureza','Punho Astral':'Natureza','Caçador Psíquico':'Natureza','Mestre das Correntes Etéreas':'Natureza',
 'Canalizador das Sombras':'Inexistência','Entropista':'Inexistência','Chamado do Abismo':'Inexistência','Cartógrafo do Nada':'Inexistência','Bombardeiro Mental':'Inexistência',
 'Tecelão do Véu':'Ilusão','Dominador Mental':'Ilusão','Agente Psíquico':'Ilusão','Manipulador de Probabilidades':'Ilusão','Engenheiro de Ruído':'Ilusão',
 'Arsenal Mental':'Verdade','Analista de Campo':'Verdade','Arquivista do Impossível':'Verdade','Operador Neural':'Verdade'};
/* por que cada Trilha pertence ao seu Elemento (sabor temático; o efeito mecânico não muda) */
const TRACK_ELEMENT_WHY={
 'Guarda da Fé':'A fé como bastião: proteger os outros é o ato de crer.',
 'Corpo Votivo':'O corpo oferecido como promessa; a dor é o voto que a fé cobra e protege.',
 'Liturgista do Sol':'Rito e luz: a fé que cura e queima. Os rituais de Sol (Fé + Natureza) são naturais para ele.',
 'Arquiteto do Pensamento':'Crença numa ordem maior: cada passo do plano já estava escrito, e ele apenas o lê (Providência).',
 'Lâmina Psíquica':'A arma consagrada: a fé do duelista é a lâmina que não hesita (Espada do Pensamento).',
 'Colosso Psíquico':'O corpo que cresce como a terra: pele de aço, raiz firme, ninguém o move.',
 'Caçador do Véu':'Instinto de predador: rastreia o que atravessa o véu como quem segue um rastro na mata.',
 'Punho Astral':'Força bruta e primal moldada pela Aura; o golpe é o de um animal que nunca foi domado.',
 'Caçador Psíquico':'O olho da caça: marca a presa no éter e a persegue até o fim.',
 'Mestre das Correntes Etéreas':'Raízes, redes e laços vivos: o que une os seres como a seiva une a floresta.',
 'Canalizador das Sombras':'O vazio que se condensa em sombra: o que não existe também pode agarrar.',
 'Entropista':'Decadência e ruína: tudo o que existe volta a não existir.',
 'Chamado do Abismo':'Convoca o que mora onde nada existe; os lacaios são ausências com forma.',
 'Cartógrafo do Nada':'Mapas de lugares que não existem: caminhar pelo nada é a sua geografia.',
 'Bombardeiro Mental':'A explosão que apaga: o dano é de Inexistência, o que sobra é o vazio.',
 'Tecelão do Véu':'Mestre da aparência: cria e desfaz cenários que só existem para quem acredita.',
 'Dominador Mental':'Impõe uma realidade na mente do outro, a ilusão mais íntima que existe.',
 'Agente Psíquico':'Invade e reescreve a percepção alheia: o inimigo vê o que ele quiser.',
 'Manipulador de Probabilidades':'Distorce as chances como quem ilude o acaso: a sorte é só mais uma aparência.',
 'Engenheiro de Ruído':'Sinal, eco e interferência: engana ouvidos e aparelhos com o que não está lá.',
 'Arsenal Mental':'Precisão pura: a arma como extensão exata da vontade (a verdade do alvo).',
 'Analista de Campo':'Lê o campo como dados: encontra a falha, a fraqueza, o que realmente é.',
 'Arquivista do Impossível':'Cataloga o inexplicável até que ele confesse o que é.',
 'Operador Neural':'Sistemas, sinais e máquinas só obedecem a quem entende como de fato funcionam.'};
/* Sub-Elementos aceitos sem penalidade por quem tem o Elemento Base (os dois elementos de origem) */
const subsDoElemento=el=>(typeof SUBEL_BASE!=='undefined'?SUBEL_BASE:[]).filter(s=>s.a===el||s.b===el).map(s=>s.name);

/* Novas vocações (última página do manual) */
const NEW_VOCATIONS=[
{name:'Eletricista',desc:'Instala, mantém e repara redes elétricas e sistemas de alta tensão, unindo raciocínio lógico, coragem e precisão técnica sob risco constante.',skills:['Tecnologia','Mecânica','Reflexo'],talents:[
 {name:'Manutenção Segura',cost:1,desc:'Isola circuitos e desvia de curtos-circuitos repentinos, concedendo vantagem; +5 em Reflexo.'},
 {name:'Carga Energizada',cost:2,desc:'Sobrecarrega o sistema elétrico de um dispositivo ou painel, causando curto em instalações próximas; +10 em Tecnologia.'}]},
{name:'Bombeiro',desc:'Combate incêndios e realiza salvamentos em circunstâncias extremas, unindo condicionamento físico robusto, bravura e resiliência.',skills:['Atletismo','Resistência','Medicina'],talents:[
 {name:'Avanço na Fumaça',cost:1,desc:'Avança por ambientes sufocantes e bloqueados por escombros; +5 em Resistência.'},
 {name:'Resgate de Emergência',cost:2,desc:'Retira feridos de áreas em chamas ou colapso, carregando aliados sem penalidade de peso; +10 em Atletismo.'}]},
{name:'Detetive',desc:'Investiga crimes e segredos ocultos, combinando capacidade analítica, perspicácia e leitura minuciosa de evidências.',skills:['Investigação','Observação','Intuição'],talents:[
 {name:'Pista Oculta',cost:1,desc:'Examina minuciosamente uma cena de crime ou ambiente hostil; +5 em Investigação.'},
 {name:'Interrogatório Sagaz',cost:2,desc:'Conduz perguntas cortantes com precisão psicológica para arrancar confissões superficiais; +10 em Intuição.'}]},
{name:'Seguranças',desc:'Protege locais restritos e VIPs contra ameaças iminentes, unindo vigilância constante, postura intimidadora e resposta tática rápida.',skills:['Intimidação','Observação','Briga'],talents:[
 {name:'Postura de Alerta',cost:1,desc:'Identifica comportamentos suspeitos na multidão ou ambiente; +5 em Observação.'},
 {name:'Contenção Física',cost:2,desc:'Imobiliza invasores rapidamente com técnicas corporais, para algemar ou derrubar um alvo sem armas; +10 em Briga.'}]},
{name:'Piloto de Fuga',desc:'Domina a direção extrema em perseguições urbanas e terrenos difíceis, combinando reflexos sobre-humanos e sangue-frio no volante.',skills:['Condução','Reflexo','Mecânica'],talents:[
 {name:'Curva Fechada',cost:1,desc:'Executa manobras arriscadas com veículos em alta velocidade; +5 em Condução.'},
 {name:'Derrapagem Tática',cost:2,desc:'Posiciona o veículo para criar bloqueios ou fugir de cercos, escapando de colisões; +10 em Reflexo.'}]},
{name:'Arqueólogo',desc:'Explora ruínas e artefatos antigos, desvendando línguas perdidas, armadilhas ancestrais e segredos soterrados pelo tempo.',skills:['Pesquisa','Ciências','Investigação'],talents:[
 {name:'Análise de Relíquia',cost:1,desc:'Estuda inscrições ou objetos antigos com extremo cuidado; +5 em Pesquisa.'},
 {name:'Desarmar Armadilha Ancestral',cost:2,desc:'Identifica e neutraliza mecanismos de defesa arcaicos para evitar armadilhas de ruínas; +10 em Tática.'}]},
{name:'Alpinista',desc:'Domina a ascensão em terrenos extremos de rocha, gelo e neve, combinando técnicas avançadas de escalada, resistência física e equipamentos especializados.',skills:['Atletismo','Acrobacia','Resistência'],talents:[
 {name:'É Logo Ali',cost:2,desc:'Ao falhar em um teste de Escalada, refaz a rolagem usando Constituição em vez de Força (deve aceitar o segundo resultado).',noBonus:true},
 {name:'Duro na Queda',cost:3,desc:'Amortece o impacto de quedas vertiginosas, reduzindo todo o dano sofrido por altura à metade.',noBonus:true}]},
{name:'Biólogo',desc:'Estuda a vida, os organismos vivos e suas interações complexas com o ecossistema, aplicando conhecimento científico rigoroso para desvendar anomalias orgânicas.',skills:['Ciências','Investigação','Observação'],talents:[
 {name:'Análise Minuciosa',cost:2,desc:'Mapeia terrenos desconhecidos analisando o solo e os nichos ecológicos; +5 em Tática e +10 em Rastreamento na área, e identifica vestígios recentes de criaturas durante a cena.',effects:[{skill:'Tática',value:5},{skill:'Rastreamento',value:10}]},
 {name:'Improviso Científico',cost:1,desc:'Mistura compostos químicos para improvisar remédios ou toxinas em cenários complexos.',noBonus:true}]},
{name:'Perito Criminal',desc:'Lê cenas de crime como quem lê um livro: fibras, manchas, ângulos e silêncios. Trabalha entre o laboratório e o corredor isolado com fita amarela.',skills:['Investigação','Ciências','Observação'],talents:[
 {name:'Cena Congelada',cost:1,desc:'Fotografa a cena mentalmente e percebe o que mudou de lugar desde a última visita; +5 em Investigação.'},
 {name:'Laudo Irrefutável',cost:2,desc:'Analisa uma amostra e descobre origem, idade e contato com algo sobrenatural; +10 em Ciências.'}]},
{name:'Enfermeiro de UTI',desc:'Sobreviveu a plantões de 36 horas, sabe ler um monitor de longe e manter a calma quando todo mundo grita.',skills:['Medicina','Empatia','Resistência'],talents:[
 {name:'Plantão Sem Fim',cost:1,desc:'Ignora o cansaço por uma cena inteira; não sofre os efeitos de Exausto no próximo teste; +5 em Resistência.'},
 {name:'Triagem Relâmpago',cost:2,desc:'Avalia vários feridos de uma vez e sabe quem morre primeiro; +10 em Medicina.'}]},
{name:'Legista',desc:'Conversa com os mortos do único jeito seguro: pela mesa de autópsia. Nada mais o assusta, ou quase nada.',skills:['Medicina','Investigação','Resistência'],talents:[
 {name:'Autópsia Narrativa',cost:1,desc:'Reconstrói as últimas horas da vítima a partir do corpo; +5 em Investigação.'},
 {name:'Estômago de Ferro',cost:2,desc:'Encara o horrível sem desviar o olhar e resiste à perda de Lucidez diante de cadáveres e mutilações; +10 em Resistência.'}]},
{name:'Bibliotecário de Acervo Restrito',desc:'Guardião das estantes que ninguém consulta. Sabe onde está cada livro proibido e por que ele foi proibido.',skills:['Pesquisa','Teosofia','Identificação'],talents:[
 {name:'Catálogo Mental',cost:1,desc:'Lembra exatamente em qual livro viu um símbolo ou nome; +5 em Pesquisa.'},
 {name:'Marginália',cost:2,desc:'Encontra notas escritas à mão nas margens de textos ocultistas que revelam um ritual ou fraqueza; +10 em Teosofia.'}]},
{name:'Médium de Feira',desc:'Lia mãos e jogava cartas por trocados, até descobrir que algumas vozes eram de verdade.',skills:['Teosofia','Enganação','Intuição'],talents:[
 {name:'Leitura Fria',cost:1,desc:'Deduz medos, perdas e desejos de alguém em poucos minutos de conversa; +5 em Intuição.'},
 {name:'Sessão Espírita',cost:2,desc:'Monta uma sessão convincente que acalma, assusta ou manipula os presentes; +10 em Enganação.'}]},
{name:'Batedor de Carteira',desc:'Cresceu nos terminais de ônibus e nas feiras lotadas. Tem dedos rápidos e um sorriso que ninguém lembra.',skills:['Furtividade','Acrobacia','Enganação'],talents:[
 {name:'Mãos Leves',cost:1,desc:'Pega ou planta um objeto pequeno em alguém sem ser notado; +5 em Furtividade.'},
 {name:'Esbarrão Calculado',cost:2,desc:'Cria uma distração física que desequilibra o alvo e abre caminho para a fuga; +10 em Acrobacia.'}]},
{name:'Chaveiro',desc:'Abre portas para quem perdeu a chave, e às vezes para quem nunca teve uma. Conhece cada mecanismo pelo som.',skills:['Segurança','Mecânica','Artesanato'],talents:[
 {name:'Gazua Improvisada',cost:1,desc:'Abre fechaduras comuns com grampos, clipes ou arame; +5 em Segurança.'},
 {name:'Ouvido de Tambor',cost:2,desc:'Escuta os pinos de cofres e fechaduras complexas e os vence em silêncio; +10 em Mecânica.'}]},
{name:'Agente Penitenciário',desc:'Anos de corredor, grade e grito ensinaram a ler ameaça antes do primeiro movimento.',skills:['Intimidação','Briga','Observação'],talents:[
 {name:'Revista Minuciosa',cost:1,desc:'Encontra armas, bilhetes e objetos escondidos no corpo ou num cômodo; +5 em Observação.'},
 {name:'Contenção',cost:2,desc:'Imobiliza alguém com técnica, sem precisar machucar; +10 em Briga.'}]},
{name:'Ator de Teatro',desc:'Vive outras vidas no palco toda noite. Fora dele, nunca se sabe se está atuando.',skills:['Arte','Enganação','Persuasão'],talents:[
 {name:'Personagem',cost:1,desc:'Assume uma identidade convincente por uma cena, com voz, postura e manias; +5 em Enganação.'},
 {name:'Monólogo',cost:2,desc:'Prende a atenção de uma plateia ou multidão, que para tudo para ouvir; +10 em Persuasão.'}]},
{name:'Operador de Drone',desc:'Pilotou drones em mapeamentos, eventos e operações que não podia contar. Vê o mundo de cima.',skills:['Tecnologia','Tática','Observação'],talents:[
 {name:'Olho no Céu',cost:1,desc:'Faz um reconhecimento aéreo rápido e marca entradas, rotas e vigias; +5 em Observação.'},
 {name:'Rota de Patrulha',cost:2,desc:'Prevê por onde inimigos ou vigias vão passar e quando; +10 em Tática.'}]},
{name:'Restaurador de Arte',desc:'Remove séculos de sujeira com um cotonete e paciência infinita. Às vezes encontra outra pintura por baixo.',skills:['Arte','Identificação','Artesanato'],talents:[
 {name:'Olhar de Restauro',cost:1,desc:'Data e identifica a origem de objetos, pinturas e manuscritos; +5 em Identificação.'},
 {name:'Camada Oculta',cost:2,desc:'Revela inscrições, símbolos ou imagens escondidos sob tinta, verniz ou reparos; +10 em Arte.'}]},
{name:'Contrabandista',desc:'Leva o que não pode ser levado, por onde não se pode passar. Conhece fronteiras, portos e silêncios.',skills:['Enganação','Condução','Segurança'],talents:[
 {name:'Fundo Falso',cost:1,desc:'Esconde objetos em veículos, malas ou roupas de forma quase impossível de achar; +5 em Segurança.'},
 {name:'Rota Clandestina',cost:2,desc:'Conhece um caminho alternativo, escuro e rápido, para sair de qualquer cerco urbano; +10 em Condução.'}]}
];
const NEW_SKILLS=[];

/* Sub-Elementos oficiais (Etapa 34): nascem entre dois elementos vizinhos do Ciclo Elemental */
const SUBEL_BASE=[
{id:'sub-sol',k:'sol',name:'Sol',a:'Fé',b:'Natureza',desc:'Energia vital e purificação.'},
{id:'sub-desrealizacao',k:'dsr',name:'Desrealização',a:'Natureza',b:'Inexistência',desc:'Dissolução da realidade física.'},
{id:'sub-pofenia',k:'pof',name:'Pofenia',a:'Inexistência',b:'Ilusão',desc:'Padrões falsos e realidades alternativas.'},
{id:'sub-confabulacao',k:'cnf',name:'Confabulação',a:'Ilusão',b:'Verdade',desc:'Memórias falsas que parecem reais.'},
{id:'sub-metafora',k:'met',name:'Metáfora',a:'Verdade',b:'Fé',desc:'Revelações expressas simbolicamente.'}];
/* Onda 3 · Bestiário oficial. ai: agressivo | cacador | covarde | protetor | conjurador | emboscador | chefe */
const BEAST_BASE=[
{id:'bb-capanga',name:'Capanga Urbano',tier:'Capanga',el:'',vital:12,def:11,atk:'+2',dano:'1d6',skills:'Briga +5, Intimidação +5',ai:'covarde',notes:'Trabalha por dinheiro, não por fé. Foge quando a coisa aperta.',abil:[{n:'Chamar reforço',d:'Uma vez por cena, grita e traz mais 1 Capanga em 2 rodadas.'}]},
{id:'bb-matilha',name:'Matilha de Sombras',tier:'Capanga',el:'Inexistência',vital:8,def:12,atk:'+2',dano:'1d4',skills:'Furtividade +5',ai:'agressivo',notes:'Sempre em grupos de 3 a 6. Somem na luz forte.',abil:[{n:'Cercar',d:'+1 dado no ataque para cada outra sombra adjacente ao alvo.'}]},
{id:'bb-cao',name:'Cão de Fumaça',tier:'Inimigo',el:'Inexistência',vital:18,def:13,atk:'+3',dano:'1d8',skills:'Furtividade +10, Rastreamento +5',ai:'emboscador',notes:'Ataca quem está distraído e desaparece antes do revide.',abil:[{n:'Mordida que some',d:'No acerto, o alvo fica Desrealizado até o fim do próximo turno dele.',st:'desrealizado'}]},
{id:'bb-espantalho',name:'Espantalho de Raízes',tier:'Inimigo',el:'Natureza',vital:24,def:12,atk:'+3',dano:'1d6',skills:'Atletismo +5, Resistência +5',ai:'agressivo',notes:'Parado, parece só um espantalho. Até alguém passar perto.',abil:[{n:'Agarrão de raiz',d:'No crítico, o alvo fica Agarrado (Atletismo DT 14).',st:'agarrado'}]},
{id:'bb-eco',name:'Eco Faminto',tier:'Inimigo',el:'Ilusão',vital:16,def:14,atk:'+2',dano:'1d6',skills:'Enganação +10',ai:'cacador',notes:'Imita a voz de pessoas amadas para atrair quem está sozinho.',abil:[{n:'Voz copiada',d:'Ação: imita um aliado; quem ouvir faz Intuição (DT 13) ou fica Confuso por 1 rodada.',st:'confuso'}]},
{id:'bb-atirador',name:'Atirador Mercenário',tier:'Inimigo',el:'',vital:22,def:13,atk:'+4',dano:'1d10',skills:'Armas de Disparo +10, Tática +5',ai:'cacador',notes:'Procura o alvo mais ferido e não perde munição à toa.',abil:[{n:'Mira estável',d:'Se não se mover no turno, o crítico acontece com 18–20.'}]},
{id:'bb-mancha',name:'Mancha Pareidólica',tier:'Inimigo',el:'Pofenia',vital:20,def:12,atk:'+3',dano:'1d6',skills:'Teosofia +5',ai:'conjurador',notes:'Uma mancha de umidade que forma rostos. Cresce quando é notada.',abil:[{n:'Rosto na parede',d:'A cada 2 rodadas: quem estiver a até 9 m faz Resistência (DT 13) ou fica Amedrontado.',st:'amedrontado'}]},
{id:'bb-juiz',name:'Juiz de Cera',tier:'Elite',el:'Verdade',vital:34,def:14,atk:'+4',dano:'1d10',skills:'Intimidação +10, Intuição +10',ai:'conjurador',notes:'Derrete quando alguém diz uma verdade dolorosa na frente dele.',abil:[{n:'Sentença',d:'A cada 2 rodadas: até 3 alvos fazem Resistência (DT 14) ou ficam Expostos.',st:'exposto'},{n:'Lacre',d:'No crítico, o alvo fica Silenciado por 1 rodada.',st:'silenciado'}]},
{id:'bb-freira',name:'Freira de Vidro',tier:'Elite',el:'Fé',vital:30,def:15,atk:'+4',dano:'1d8',skills:'Teosofia +10, Medicina +5',ai:'protetor',notes:'Protege os outros monstros como se fossem seus fiéis.',abil:[{n:'Bênção profana',d:'A cada 2 rodadas: cura 2d6 VT de um aliado dela e fica Abençoada.',st:'abencoado'}]},
{id:'bb-cervo',name:'Cervo Solar',tier:'Elite',el:'Sol',vital:38,def:14,atk:'+5',dano:'2d6',skills:'Atletismo +10',ai:'agressivo',notes:'Belo demais para ser olhado por muito tempo.',abil:[{n:'Investida radiante',d:'Avança até 9 m e ataca: no acerto o alvo fica Ofuscado; no crítico, também Caído.',st:'ofuscado'}]},
{id:'bb-colecionador',name:'Colecionador de Lembranças',tier:'Elite',el:'Confabulação',vital:32,def:13,atk:'+4',dano:'1d8',skills:'Enganação +10, Persuasão +5',ai:'cacador',notes:'Guarda memórias roubadas em potes de vidro.',abil:[{n:'Roubar memória',d:'No acerto, o alvo fica Fragmentado e o Colecionador recupera 1d6 VT.',st:'fragmentado'}]},
{id:'bb-arquiteto',name:'Arquiteto do Avesso',tier:'Elite',el:'Desrealização',vital:36,def:15,atk:'+4',dano:'1d10',skills:'Ciências +10, Furtividade +5',ai:'emboscador',notes:'Redesenha corredores enquanto o grupo anda por eles.',abil:[{n:'Chão que some',d:'A cada 2 rodadas: área de 3 m, Reflexo (DT 14) ou Caído.',st:'caido'}]},
{id:'bb-profeta',name:'Profeta Sem Boca',tier:'Elite',el:'Metáfora',vital:30,def:13,atk:'+3',dano:'1d8',skills:'Teosofia +10, Arte +5',ai:'conjurador',notes:'Conta histórias desenhando no ar. Todas terminam mal para quem ouve.',abil:[{n:'Fábula',d:'A cada 2 rodadas: um alvo faz Resistência (DT 14) ou fica Vaticinado.',st:'vaticinado'}]},
{id:'bb-tulpa',name:'Tulpa Rebelde',tier:'Elite',el:'Ilusão',vital:40,def:14,atk:'+5',dano:'1d10',skills:'Intimidação +10, Briga +5',ai:'agressivo',notes:'Criada por alguém do grupo, ou de alguém que o grupo conhece.',abil:[{n:'Forma do medo',d:'No crítico, o alvo fica Apavorado.',st:'apavorado'}]},
{id:'bb-inquilino',name:'O Inquilino',tier:'Entidade',el:'Inexistência',vital:60,def:15,atk:'+5',dano:'1d12',skills:'Furtividade +15, Intimidação +10',ai:'emboscador',notes:'Mora nos cômodos que a casa não deveria ter. Só aparece para quem está sozinho.',abil:[{n:'Mudança de cômodo',d:'A cada 2 rodadas: some e reaparece atrás do alvo mais isolado; o próximo ataque dele tem +1 dado.'},{n:'Toque do inquilino',d:'No acerto, o alvo fica Desrealizado.',st:'desrealizado'}]},
{id:'bb-mariposas',name:'A Mãe das Mariposas',tier:'Chefe',el:'Ilusão',vital:90,def:16,atk:'+6',dano:'2d8',skills:'Teosofia +15, Enganação +10',ai:'chefe',notes:'Uma silhueta feita de milhares de asas. Odeia luz artificial.',abil:[{n:'Pó das asas',d:'A cada 2 rodadas: quem estiver a até 6 m faz Resistência (DT 15) ou fica Ofuscado.',st:'ofuscado'}],
 phases:[{at:66,name:'Revoada',text:'As mariposas se espalham: todos a até 6 m ficam Ofuscados e ela fica Velada.',st:'velado'},{at:33,name:'Casulo',text:'Ela se fecha num casulo: fica Enraizada e recupera 3d8 VT no início do próximo turno.',st:'enraizado'}]},
{id:'bb-relojoeiro',name:'O Relojoeiro Invertido',tier:'Chefe',el:'Confabulação',vital:110,def:17,atk:'+6',dano:'2d10',skills:'Tecnologia +15, Tática +10',ai:'chefe',notes:'Cada tique do seu peito apaga um segundo da vida de alguém.',abil:[{n:'Segundo roubado',d:'Uma vez por rodada, em reação: um inimigo dele repete a última rolagem.'}],
 phases:[{at:66,name:'Hora Errada',text:'Os ponteiros giram ao contrário: ele fica Eufórico e age duas vezes por rodada.',st:'euforico'},{at:33,name:'Meia-noite',text:'O relógio para: ele entra em Frenesi e todos os relógios da cena quebram.',st:'frenesi'}]},
{id:'bb-santo',name:'Santo Sem Nome',tier:'Chefe',el:'Fé',vital:120,def:16,atk:'+7',dano:'2d8',skills:'Teosofia +15, Liderança +10',ai:'chefe',notes:'Foi adorado por uma cidade inteira que esqueceu o nome dele.',abil:[{n:'Milagre invertido',d:'A cada 2 rodadas: um aliado do grupo perde o estado positivo mais forte que tiver.'}],
 phases:[{at:66,name:'Auréola Negra',text:'Uma luz escura o envolve: ele fica Abençoado e cura 2d10 VT.',st:'abencoado'},{at:33,name:'Martírio',text:'Ele sangra luz: entra em Frenesi e cada golpe dele causa +1d6.',st:'frenesi'}]}
];
/* Rituais completos: [nome, elemento, execução, alcance, alvo, duração, base, avançada, próspera, auto] */
const RITUAL_FULL=[
['Conversa Silvestre','Natureza','simples','pessoal ou toque em objeto natural','pessoal ou único','cena','Sintoniza a mente com a flora e a fauna: comunica-se de forma rudimentar com plantas (sinais, terreno, água, presença de criaturas) e animais simples até porte médio, recebendo sugestões e avisos de perigo.','Entende emoções básicas de criaturas vegetais ou animais; uma vez por cena pede ajuda a um animal ou convence uma planta consciente a ceder passagem ou criar pequena barreira. Requer punhado de terra ou folha fresca.','Afeta até 2 aliados com a conexão; sintonia grupal com a rede viva em até 15 m, obtendo mapas naturais (caminhos, água) e influenciando pequenos animais ou plantas (guiar raízes rasas, suporte temporário). Requer oferenda vegetal e breve meditação.',null],
['Conversa Silvestre (Raízes)','Natureza','simples','pessoal ou toque','pessoal ou área pequena','cena','Ao tocar a terra, escuta os sussurros das raízes: sente vibrações do solo, passagens instáveis, túneis, umidade ou criaturas que se movem pelo chão. Vantagem narrativa para evitar armadilhas e terrenos perigosos.','“Pergunta” ao solo sobre eventos recentes (últimas horas); uma vez por cena fortalece o chão, impedindo desmoronamentos leves ou criando solo firme. Requer tocar o solo com ambas as mãos e deixar gota de água ou sangue.','Afeta até 2 aliados em contato com o solo; todos sentem o fluxo da terra em até 15 m (escavadoras, fontes subterrâneas, caminhos estáveis). Uma vez na cena, raízes e terra formam proteção baixa ou passagem segura. Requer meditação ajoelhada e oferenda de sementes.',null],
['Passagem Verde','Natureza','complexa','curto a médio','únicos ou diversos','cena sustentada','Faz a vegetação crescer ou se deslocar para abrir/fechar caminhos: remove obstáculos (raízes, arbustos) ou ergue ponte/escada de vinhas enquanto mantiver concentração.','Guia o crescimento das plantas: cobertura protetora leve (VT 8) ou armadilha de vinhas que prende levemente inimigos desavisados (Briga para escapar). Requer sementes cerimoniais ou raiz seca.','Área de até 30 m; caminhos seguros por terreno hostil (pântano, encostas) ou barreira vegetal robusta (VT 40). Requer oferenda vegetal e ritual prolongado.',null],
['Seiva Revitalizante','Natureza','simples','toque','único','cena','Ao tocar o aliado, canaliza energia vegetal: recupera 1d8+3 VT e, na cena, vantagem em resistência contra venenos e doenças leves.','Cura 2d8+5 VT e cria camada de vinhas protetoras: +1 na Defesa contra ataques físicos na cena. Requer terra fértil e seiva fresca.','Alcança curto para até 3 aliados tocados em sequência; cada um recupera 3d8+7 VT e ganha resistência a veneno até o fim da próxima cena. Requer ramo antigo ou talismã de madeira sagrada.',{heal:['1d8+3','2d8+5','3d8+7'],targets:[1,1,3]}],
['Raiz Gélida','Natureza','simples','médio','único','cena','O alvo é envolto por camadas de gelo e terra: congelado, rígido, movimentos pesados; qualquer ação exige esforço adicional.','Raízes envolvem armas, braços e pernas: −1 em Força e Destreza; escapar exige teste de Briga. Cristais de gelo dificultam a aproximação de outros.','Onda de frio em até 3 inimigos num raio de 10 m; solo escorregadio e barreiras naturais. Congelados têm desvantagem em ataques.',{status:'congelado',targets:[1,1,3]}],
['Raízes Amarradoras','Natureza','simples','curto','único','cena','Raízes surgem do chão e envolvem pernas, braços e armas do alvo, deixando-o agarrado e quase paralisado.','Prende até dois inimigos próximos; ataques e defesas mais lentos; o solo vira um emaranhado que limita o movimento.','Até 5 inimigos numa área de 15 m; raízes quase inteligentes tentam desequilibrar ou derrubar. Aliados podem usá-las como apoio ou cobertura.',{status:'agarrado',targets:[1,2,5]}],
['Canto da Floresta','Natureza','simples','médio','aliados próximos','cena','Canto suave de folhas e pássaros dissipa tensão e apatia: mente calma, percepção aguçada, espírito fortalecido.','Aliados ganham bônus de percepção e resistência emocional; sons da floresta avisam de perigos.','Área de 20 m: aliados da cena têm vantagem em resistência a efeitos emocionais ou ilusões; percebem inimigos escondidos e armadilhas; inimigos sentem desconforto.',null],
['Serpente Venenosa','Natureza','simples','médio','único','cena','Névoa verde envolve o alvo: fica envenenado, com dor aguda e músculos trêmulos que atrapalham movimentos e ataques.','Sombras de serpente enrolam o corpo: testes físicos com desvantagem; alvo se move com dificuldade.','Até 3 inimigos na área sentem o veneno; movimentos lentos e erráticos, ataques falham com mais frequência.',{status:'envenenado',targets:[1,1,3]}],
['Passo Fantasma','Inexistência','simples','pessoal','pessoal','cena','Passos quase imperceptíveis: vantagem em Furtividade; inimigos têm desvantagem em percebê-lo por som ou visão periférica. Se atacar, o efeito cessa.','Atravessa material leve (até 10 cm) uma vez na cena. Requer fragmento simbólico de vazio (obsidiana/cristal escuro).','Alcança curto para um aliado: ambos usam intangibilidade parcial até 2 vezes na cena e ganham vantagem extra em Furtividade e esquiva de armadilhas. Sustentada; oferenda de vazio.',null],
['Silêncio Absoluto','Inexistência','simples','médio','diversos (área)','cena','Suprime sons numa área de até 10 m: nenhuma fala ou ruído se propaga para fora; dentro, ruídos externos são atenuados (vantagem em Furtividade/sigilo).','Anula também o som internamente, impedindo magia baseada em som; comunicação telepática leve entre aliados. Requer concha vazia.','Longo e sustentado: 30 m; impede magias de detecção sonora e rastreadores auditivos têm grande penalidade. Oferenda de recipiente vazio e ritual prolongado.',null],
['Brecha Rápida','Inexistência','reação','pessoal','pessoal','instantânea','Em reação a ser cercado ou atacado, abre uma brecha na realidade e teleporta-se até 5 m para local vazio visível, negando a ameaça imediata.','Após o salto, mantém intangibilidade parcial até a próxima ação, podendo atravessar material leve. Requer fragmento ritual do nada.','Redireciona a reação para um aliado próximo: ambos teleportam-se e ficam parcialmente intangíveis até o fim da rodada. Oferenda de símbolo de ausência.',null],
['Esquecimento Suave','Inexistência','simples','toque','único','cena','Ao tocar uma criatura disposta, remove memórias superficiais do evento recente (até a última cena); difícil para ela e observadores recordarem detalhes.','Remove rastros mentais de 1d4 testemunhas menores; penalidade em Investigação/Memória. Requer papel em branco ou objeto sem inscrições.','Alcança curto para 2 alvos; afeta também rastros externos (pegadas, indícios) dificultando rastreamento por várias cenas. Oferenda de algo descartado e recitação prolongada.',null],
['Corpo Espectral','Inexistência','simples','pessoal','pessoal','cena','O corpo fica translúcido; a luz se distorce. Estado ofuscado, difícil de ser detectado.','Atravessa brechas pequenas (portas estreitas, correntes) com intangibilidade parcial; confunde quem tenta mirar ou tocar.','Um aliado próximo também usa a intangibilidade parcial até 2 vezes na cena; inimigos têm desvantagem em percepção auditiva ou visual.',null],
['Sono do Vazio','Inexistência','simples','curto','único','cena','Sintoniza a mente com o vazio: o alvo fica sonolento, movimentos lentos e hesitantes.','Se falhar na Resistência mental, o alvo cai em sono profundo.','Até 3 inimigos num raio de 10 m devem resistir ou adormecer; silêncio absoluto; inimigos ficam vulneráveis e impotentes.',{status:'sonolento',statusAdv:'paralisado',targets:[1,1,3]}],
['Memória Desvanecida','Inexistência','simples','médio','único','cena','Toque do nada: memórias recentes e antigas ficam nebulosas; o inimigo fica confuso, incapaz de lembrar detalhes essenciais.','Afeta dois inimigos próximos; esquecem posições, alianças e estratégias, errando ataques ou defesas.','Até 5 inimigos em 10 m: confusão quase total — podem agir contra aliados, tropeçar, atacar o vazio ou hesitar.',{status:'confuso',targets:[1,2,5]}],
['Corpo Evaporado','Inexistência','simples','pessoal','pessoal','cena','Corpo perde densidade, translúcido e quase imperceptível; estado ofuscado reduz drasticamente a percepção dos inimigos.','Atravessa superfícies leves como portas ou barreiras frágeis.','Um aliado próximo compartilha o efeito; inimigos têm desvantagem significativa em ataques visuais ou auditivos.',null],
['Som das Sombras','Ilusão','simples','médio','único ou diversos','cena','Projeta sons ilusórios (sussurros, passos) numa área de até 10 m: distrai inimigos (Percepção para ignorar) ou disfarça passos de aliados.','Sons induzem hesitação: quem falhar sofre 1d4 de dano psíquico leve e desvantagem na próxima ação direcionada. Requer concha que reverbere.','Sons mudam conforme o movimento dos alvos; podem induzir Confusão leve em quem falhar em Resistência mental. Requer instrumento ressonante ou gravação simbólica.',null],
['Disfarce Mutável','Ilusão','simples','toque','único','cena','Ilusão de disfarce: aparência genérica (pessoa comum), dificultando identificação superficial. Percepção bem-sucedida revela a brecha.','Inclui gestos e voz simulados: vantagem em Enganação/Performance; precisa falar baixinho. Requer fragmento de espelho.','Médio, até 2 alvos; disfarces reagem ao ambiente; pode induzir hesitação em quem investiga. Sustentada; oferenda de lente prismática.',null],
['Labirinto Visual','Ilusão','complexa','médio','diversos (área)','sustentada','Ilusão em área de até 20 m: labirinto aparente ou miragem; inimigos perdem a direção (Sabedoria/Percepção ou Inteligência para navegar). Aliados têm mapa mental real.','Efeitos interativos (portas ilusórias, caminhos que mudam): quem falhar sofre 1d6 de dano psíquico leve e demora extra. Requer lentes prismáticas ou espelho quebrado.','Até 30 m; o labirinto se ajusta às ações; induz Confusão leve em quem insistir sem auxílio; aliados podem emboscar. Concentração e recitação prolongada.',{status:'confuso',targets:[1,1,5]}],
['Duplica Efêmera','Ilusão','reação','pessoal','pessoal','cena','Em reação a ataque, cria uma duplicata ilusória; o inimigo pode atacar a ilusão (Percepção para discernir). Dura até o fim da cena ou ser atacada.','A duplicata reage a ações do original; causa 1d4 de dano psíquico em quem errar o ataque atingindo a ilusão. Requer espelho ou tinta ilusória.','Também duplica um aliado próximo; duplicatas sincronizadas aumentam a confusão e podem desviar ataques mágicos simples. Concentração e lente ritual.',null],
['Máscara Risonha','Ilusão','simples','médio','único','cena','Ilusões de alegria ou humor grotesco: o alvo fica em euforia descontrolada, agindo de forma imprevisível; ataques erráticos.','Até dois alvos próximos em comportamento desordenado, ataques imprecisos.','Área de 10 m: múltiplos inimigos descontrolados; aliados manipulam a situação para ataques estratégicos ou fugas.',{status:'euforico',targets:[1,2,5]}],
['Eco Frenético','Ilusão','simples','médio','único','cena','Sons e imagens ilusórias deformam a percepção: o alvo entra em frenesi, ataca com força exacerbada, mas é incapaz de se defender.','Afeta até 2 alvos, que atacam qualquer um próximo; pequenas armadilhas parecem inimigos.','Área de 15 m: histeria coletiva em até 5 inimigos; aliados podem perceber a ilusão e usá-la.',{status:'frenesi',targets:[1,2,5]}],
['Espelho Sombrio','Ilusão','simples','médio','único','cena','O alvo vê reflexos distorcidos de si mesmo, ficando apavorado: tremores, suor frio e sensação de ameaça constante.','Multiplica os reflexos, confundindo ataques e aumentando a hesitação.','Até 3 inimigos em 10 m; quem falhar em Resistência mental entra em pânico.',{status:'apavorado',targets:[1,1,3]}],
['Névoa Enganadora','Ilusão','simples','longo','área (15 m)','cena','Névoa ilusória distorce sons, formas e profundidade: inimigos ficam ofuscados; aliados se movem quase invisíveis.','Inimigos sofrem desvantagem em ataques à distância; aliados usam a ilusão como cobertura.','A névoa reage aos movimentos: inimigos atacam na direção errada, hesitam ou tropeçam.',{status:'ofuscado',targets:[1,3,5]}],
['Oráculo Sincero','Verdade','simples','pessoal','pessoal','cena','Sintoniza a intuição com o fluxo da verdade: vantagem em Sabedoria/Insight para discernir intenções ocultas e mentiras.','Pode fazer uma pergunta direta ao oráculo e receber resposta breve (conselho ou sinal simbólico). Requer cristal claro.','Alcança curto para um aliado; uma vez por cena podem dissipar ilusão menor ou forçar falha de um engano detectado. Espelho ritual de clareza.',null],
['Revelação de Mentiras','Verdade','reação','curto','único','instantânea','Em reação a uma afirmação suspeita, expõe o engano ou dissolve ilusão fraca; o alvo sabe que foi desmascarado. Se não houver mentira, recebe insight sobre motivação oculta.','Resistência mental do alvo: em falha, revela um detalhe verdadeiro ou sofre 1d4 de dano psíquico. Requer cristal ou pergaminho de juramento.','Médio, até 2 alvos em 5 m; quem estiver sob engano sofre 3d6 de dano psíquico e fica sob aura de sinceridade (não mente nem lança ilusões).',null],
['Julgamento Silencioso','Verdade','simples','médio','diversos','cena','Aura de verdade em até 10 m: aliados ganham bônus em decisões baseadas em informações reais; inimigos sob mentiras/ilusões sofrem penalidade em ataques e resistência.','Resistência mental de quem mantém engano: em falha revela um segredo ou sofre 1d6 de dano psíquico. Requer objeto simbólico de justiça.','Longo e sustentado, 30 m: 3d6 de dano psíquico por cena a quem teimar em mentir; impede ilusão ou engano social na área. Espelho ritual maior e juramento.',null],
['Julgamento Silencioso (Culpa)','Verdade','simples','médio','único','cena','Projeta a energia da verdade sobre o alvo: sensação de ser avaliado por uma presença invisível; entra em estado de culpa ou apreensão e hesita.','Expõe fraquezas ocultas; testes de resistência mental ou social sofrem penalidade; decisões ficam lentas e confusas.','Até 3 inimigos em 10 m: quem falhar em Resistência mental entra em intensa culpa ou hesitação, ações imprevisíveis.',null],
['Farol Interior','Verdade','simples','pessoal','pessoal','cena','Luz interna que guia por honestidade: vantagem em Resistência mental contra mentiras implantadas e percepção aguçada para contradições.','A luz revela ilusões ou esconderijos próximos (Percepção automático em área curta). Cristal claro ou tocha cerimonial.','Alcança curto para até 2 aliados com vantagem reforçada; dissipam ilusões menores ou obrigam falha de engano detectado.',null],
['Olhar Despido','Verdade','simples','curto','único','cena','Fixa o olhar no alvo, revelando pensamentos, intenções e medos: o alvo fica apavorado, sentindo-se observado.','Dissipa ilusões e disfarces mentais; vulnerabilidade intensa dificulta ataques e decisões.','Até 3 inimigos em 10 m; quem falhar em Resistência mental fica apavorado; aliados ganham bônus contra medo.',{status:'apavorado',targets:[1,1,3]}],
['Espelho da Alma','Verdade','simples','curto','único','cena','Projeta a essência da verdade num espelho metafórico: o alvo vê suas falhas e mentiras e fica desorientado, incapaz de manter foco ou enganar.','Desvantagem em ações estratégicas ou sociais; tentar enganar ou resistir é frustrado por inevitabilidade.','Até 3 inimigos em 10 m: Resistência mental ou ficam em confusão e hesitação, ações imprevisíveis.',null],
['Voz Reveladora','Verdade','simples','médio','único ou grupo pequeno','cena','Palavra ou som que força o alvo a revelar sentimentos e intenções genuínas: confissão involuntária de segredos, planos ou fraquezas.','Afeta até dois alvos, que agem conforme suas emoções expostas.','Até 5 inimigos em 15 m: quem falhar em Resistência mental age conforme suas verdades internas, previsível ou ineficaz.',null],
['Inspiração Eterna','Fé','simples','pessoal ou toque','pessoal ou único','cena','Ímpeto de fé que eleva a coragem: vantagem em Carisma (liderança) e Resistência mental contra dúvida ou desânimo.','Bônus extra (+1 ou +2) em moral de grupo; em reação a falha crítica motivacional, cura emocional leve (remove medo ou hesitação). Símbolo de devoção ou cântico.','Curto, até 2 aliados com vantagem reforçada; inspiram outros; em reação, nega efeito que quebraria o espírito de um aliado (VT temporário ou bônus de resistência).',null],
['Purificação Santificada','Fé','complexa','toque em área ou objeto','únicos ou diversos','cena ou sustentada','Purifica alvo ou área de energias malignas: limpa maldição leve, doença mística ou corrupção, removendo condições negativas menores.','Purifica área de até 10 m, removendo aura maléfica e dando resistência leve a reinfestação; em reação a maldição, revoga o efeito e cura 2d6 VT espirituais. Água benta ou incenso.','Longo e sustentado, 30 m: purifica corrupção moderada, impede efeitos maléficos, regeneração suave (1 VT por cena) a aliados e repele criaturas sombrias. Oferenda profunda.',{heal:['0','2d6','0'],targets:[1,1,1]}],
['Intervenção Divina Menor','Fé','reação','pessoal ou toque','único','instantânea','Em reação a um evento crítico (aliado prestes a sofrer dano mortal ou falhar drasticamente) invoca auxílio divino: reverte um resultado ou reduz dano mortal em valor leve.','Cura 3d6 VT ou garante vantagem no teste decisivo; proteção espiritual breve (resistência leve a um tipo de dano por cena). Símbolo sagrado ou prece.','Curto, inclui aliado próximo; pode negar a morte iminente concedendo VT temporário (4d6) e proteção contra o ataque seguinte, ou garantir sucesso numa ação crucial. Oferenda profunda.',{heal:['0','3d6','0'],temp:['0','0','4d6'],targets:[1,1,2]}],
['Abrigo Sagrado','Fé','simples','médio','diversos (área)','cena','Proteção espiritual em até 10 m: aliados têm +1 em Resistência contra medo, maldições leves ou influências sombrias e cura leve de 1d4+1 VT se expostos a efeitos sombrios.','Repele energias negativas: em reação a maldição leve ou medo forte, cura 2d6 VT e remove desespero. Símbolo sagrado ou incenso.','Longo e sustentado, 30 m: vantagem em Resistência mental contra aflições e cura automática de 3d6 VT; inimigos sombrios sofrem penalidade em ataques contra protegidos.',{heal:['1d4+1','2d6','3d6'],targets:[3,3,6]}],
['Abrigo Sagrado (Serenidade)','Fé','simples','médio','área (diversos)','cena','Proteção espiritual em até 10 m: presença confortante como mãos invisíveis que protegem de maldições, medos ou energias negativas; aumenta a resistência a efeitos prejudiciais.','Reage a ameaças imediatas: cura ferimentos leves e remove desespero de aliados expostos a energia sombria.','Até 30 m com concentração: vantagem em Resistência mental contra qualquer aflição e cura automática ao fim de cada cena; inimigos têm dificuldade em atacar os protegidos.',null],
['Guardiã Divina','Fé','simples','médio','único ou grupo pequeno','cena','Invoca a presença de uma guardiã espiritual: calor e proteção contra ataques físicos e espirituais; confiança inabalável.','Barreiras simbólicas reduzem o dano de ataques e efeitos; bônus em resistência física e mental contra influências negativas.','Até 5 aliados em 15 m: aura de luz; vantagem em resistência mental e física; inimigos na área têm dificuldade em atacar ou manipular.',null],
['Coração Iluminado','Fé','simples','curto','único','cena','Energia de fé sobre um aliado (ou si): coragem inabalável, medos e dúvidas desaparecem, percepção de perigos aguçada.','Amplifica a resistência contra medo, confusão e dúvida, permitindo agir sem hesitação.','Estende-se a um grupo pequeno, todos com vantagem em resistência mental; aura de fé protetora.',null],
['Luz Purificadora','Fé','simples','médio','área (até 15 m)','cena','Luz suave e intensa varre a área: inimigos sofrem desespero e fraqueza; aliados sentem alívio de estados negativos, dores ou fardos mágicos.','Purifica maldições leves, medos intensos e efeitos ilusórios; inimigos afetados têm penalidade em ataques ou manipulação mental.','Até 5 aliados e inimigos: aliados ganham cura automática e proteção contra efeitos mentais ou mágicos; inimigos têm desvantagem contínua em ataque ou controle.',null],
/* ---- Sub-Elementos (Etapa 34): rituais inéditos ---- */
['Coroa do Meio-Dia','Sol','simples','toque','único','cena','Uma coroa de luz quente pousa sobre o aliado: cura 1d8+2 VT e remove Envenenado ou Sangrando (à escolha). Até o fim da cena, ele tem +1 dado em Resistência contra doenças, venenos e influências sombrias.','Cura 2d8+4 VT em até 3 aliados tocados em sequência e remove um estado físico de cada um (Envenenado, Sangrando, Queimando ou Enjoado).','Explosão de aurora em 6 m: aliados curam 3d8+6 VT e ficam imunes a Envenenado e Sangrando até o fim da cena. Requer oferenda de mel, flor ou pão.',{heal:['1d8+2','2d8+4','3d8+6'],targets:[1,3,6]}],
['Lança de Aurora','Sol','simples','médio','único','instantânea','Um feixe de sol concentrado: teste de Teosofia contra a Defesa do alvo. No acerto causa 2d6 de dano radiante e o alvo faz Resistência (DT 12) ou fica Ofuscado por 1 rodada. Criaturas de Inexistência sofrem +1d6.','O feixe atravessa em linha reta (até 12 m): até 3 alvos sofrem 3d6 cada e fazem Resistência (DT 14) contra Ofuscado.','A lança explode no impacto: 4d6 no alvo e 2d6 em quem estiver a até 3 m dele. Os atingidos ficam Queimando (Resistência DT 15 no fim do turno apaga).',{status:'ofuscado',targets:[1,3,4]}],
['Jardim Solar','Sol','complexa','curto','área (6 m)','cena sustentada','Raios dourados e brotos cobrem uma área de 6 m: a luz dissipa escuridão sobrenatural e revela criaturas invisíveis e ilusões de estágio igual ou menor que o seu. Aliados dentro recuperam 1 VT no início de cada turno.','Área de 10 m. Inimigos de Inexistência ou Ilusão que entrarem ficam Ofuscados; aliados dentro têm +1 dado em Resistência contra Amedrontado e Apavorado.','Santuário vivo de 15 m até o fim da cena, sem precisar de concentração: aliados recuperam 1d4 VT por turno e 1 Lucidez por rodada; inimigos dentro ficam Marcados e não conseguem se esconder.',null],
['Passo Através da Matéria','Desrealização','simples','toque','pessoal','1 rodada','Seu corpo perde a solidez por um instante: atravesse uma barreira natural ou leve (madeira, terra, vegetação, porta comum) de até 30 cm. Não funciona em metal.','Até 1 m de espessura, incluindo pedra e alvenaria, e você pode levar 1 aliado de mãos dadas. Durante a travessia, ataques contra vocês erram automaticamente.','Por uma cena, você e até 2 aliados atravessam paredes à vontade (o movimento custa o dobro). Quem terminar o turno dentro da matéria sofre 4d6 e é expulso para o espaço livre mais próximo.',null],
['Erosão do Real','Desrealização','simples','curto','único','cena','A matéria ao redor do alvo esfarela: a proteção dele perde 2 de Defesa até o fim da cena (mínimo 0) e ele fica Vulnerável até o início do próximo turno dele.','Defesa −4. A arma do alvo racha: na primeira vez que ele errar um ataque, ela quebra e perde 1 dado de dano.','Até 3 alvos em 6 m: Defesa −4 e Vulnerável por 3 rodadas. Objetos inanimados de até 1 m³ à sua escolha simplesmente deixam de existir.',{status:'vulneravel',targets:[1,1,3]}],
['Chão que Não Existe','Desrealização','complexa','médio','área (3 m)','instantânea','O solo numa área de 3 m se desfaz em vazio por um instante: quem estiver dentro faz Reflexo (DT 13) ou fica Caído e perde o restante do movimento.','Área de 6 m. Quem falhar afunda até a cintura e fica Agarrado (Atletismo DT 14 para sair).','Área de 9 m vira um poço de não-existência por 2 rodadas: quem falhar em Reflexo (DT 16) cai 3 m, sofre 2d6 e fica Agarrado. Aliados escolhidos flutuam sobre a borda.',{status:'caido',statusAdv:'agarrado',targets:[3,5,8]}],
['Constelação Falsa','Pofenia','simples','pessoal','pessoal','cena','Você enxerga ligações escondidas entre pistas soltas: +1 dado em Investigação e Pesquisa até o fim da cena. Se um desses testes tirar 1 em todos os d20, o Mestre entrega uma conexão falsa e convincente.','Faça 1 pergunta ao Mestre sobre como duas pistas se relacionam. A resposta é verdadeira, mas vem como padrão ou imagem, sem nomes.','Você monta um mural de padrões: o grupo inteiro tem +1 dado em Investigação, Pesquisa e Intuição até o fim da sessão, e você descobre o próximo local importante da trama, ainda que de forma enigmática.',null],
['Rosto na Parede','Pofenia','simples','médio','único','cena','O alvo passa a ver rostos e olhos em manchas, sombras e texturas: Resistência (DT 13) ou fica Amedrontado até o fim da cena.','Até 2 alvos. Quem falhar por 5 ou mais fica Apavorado (não pode atacar você).','Toda superfície num raio de 9 m ganha rostos que sussurram: inimigos que falharem em Resistência (DT 15) ficam Apavorados; quem já estava Apavorado fica Confuso.',{status:'amedrontado',statusAdv:'apavorado',targets:[1,2,5]}],
['Coincidência Fatal','Pofenia','reação','pessoal','pessoal','instantânea','Reação a um ataque contra você: o mundo encaixa um acaso. Role 1d6; em 4–6 o golpe acerta outro alvo adjacente a você (à escolha do Mestre) ou não acerta nada.','Role 1d6; em 3–6 o golpe é desviado. Em 6, o atacante fica Confuso por 1 rodada.','Até o fim da cena, o primeiro ataque de cada rodada contra você ou um aliado a até 3 m é sorteado: em 4–6 no 1d6, erra completamente.',null],
['Lembrança Emprestada','Confabulação','complexa','toque','único','permanente','Você insere uma memória pequena e plausível no alvo (um nome, um rosto, um detalhe de conversa). Resistência (DT 13): na falha, ele acredita nela como se sempre tivesse sabido.','A memória pode ser uma cena inteira de até 1 minuto ou substituir uma lembrança recente (DT 15). Você tem +1 dado em Persuasão com o alvo enquanto ela durar.','Reescreva uma noite inteira da vida do alvo ou implante a mesma lembrança em até 3 pessoas (DT 16). Só um trauma ou um ritual de Verdade revela a falsificação.',null],
['Déjà Vu','Confabulação','reação','curto','único','instantânea','Reação quando um inimigo a até 9 m acerta um ataque: você o faz lembrar que já errou esse golpe. Ele repete a rolagem com −1 dado e fica com o pior resultado.','Também vale contra testes de perícia e rituais inimigos, e o alvo fica Vulnerável até o início do próximo turno dele.','Uma vez na cena, desfaça a última ação de um inimigo (dano e efeitos não acontecem); ele fica Atordoado pela própria memória e perde a próxima ação.',{status:'vulneravel',targets:[1,1,1]}],
['Testemunha Fabricada','Confabulação','complexa','toque em objeto ou local','área (local)','cena','Ao tocar um objeto ou local, você reconstrói como lembrança o que provavelmente aconteceu ali nas últimas 24 h. Teste de Intuição (DT 12): no sucesso a cena é fiel; na falha, mistura verdade e invenção, e o Mestre não diz quais partes.','Alcança até 1 semana e permite interrogar a lembrança: faça 2 perguntas sobre detalhes (rostos, roupas, palavras ditas).','Projeta a reconstrução para o grupo como visão compartilhada: todos têm +1 dado em Investigação naquela cena, e você sabe se alguém presente mentiu sobre o ocorrido.',null],
['Parábola Viva','Metáfora','simples','curto','diversos (aliados que ouvirem)','cena','Você conta uma pequena parábola que dá sentido ao momento: até 2 aliados ganham +1 dado no próximo teste ligado à lição da história e recuperam 1d4 de Lucidez.','Até 4 aliados. O bônus vale para todos os testes ligados à lição durante a cena e remove Amedrontado ou Ansioso.','A parábola vira verdade por uma cena: os aliados que a ouviram ficam Eufóricos e recuperam 2d6 de Lucidez, e um deles pode repetir uma rolagem que falhou.',null],
['Selo do Significado','Metáfora','simples','médio','único','cena','Você grava um símbolo de luz sobre o alvo: ele fica Marcado e ataques de aliados contra ele ganham +1 dado até o fim da cena.','O selo revela intenções: você sabe a próxima ação que o alvo pretende fazer (o Mestre diz em uma frase), e ele não consegue ficar invisível nem se disfarçar.','Até 3 alvos. Quem mentir enquanto estiver Marcado sente o selo queimar: 1d6 de dano e Silenciado por 1 rodada.',{status:'marcado',targets:[1,1,3]}],
['Oráculo das Imagens','Metáfora','complexa','pessoal','pessoal','instantânea','Faça uma pergunta sobre algo oculto: o Mestre responde com uma imagem simbólica verdadeira (um animal, um objeto, uma cor). Requer 10 minutos de meditação.','Duas perguntas, ou uma pergunta respondida com uma cena curta e simbólica. +1 dado em Intuição para interpretá-la.','Você recebe uma visão completa sobre uma pessoa, lugar ou evento: o Mestre revela um segredo importante em forma de alegoria e uma frase literal. Custa 1d4 de Lucidez.',null],
/* ---- Onda 1 (Expansão): rituais novos ---- */
['Pele de Casca','Natureza','simples','toque','único','cena','A pele do alvo endurece como casca de árvore: +2 na Defesa e +1 dado em Resistência contra Sangrando até o fim da cena. Movimentos ficam um pouco rígidos (−1 dado em Acrobacia).','+3 na Defesa e todo dano físico recebido é reduzido em 2 (mínimo 1).','Até 3 aliados recebem a casca (+3 na Defesa). Quem atacar um deles corpo a corpo sofre 1d6 de dano de espinhos.',null],
['Esporos do Sono','Natureza','simples','médio','área (3 m)','instantânea','Uma nuvem de esporos dourados se abre numa área de 3 m: quem respirar faz Resistência (DT 13) ou fica Sonolento.','Área de 6 m e DT 14. Quem já estava Sonolento fica também Enjoado.','Área de 9 m. Quem falhar por 5 ou mais adormece de vez (Paralisado até ser sacudido por alguém ou sofrer dano).',{status:'sonolento',targets:[3,5,8]}],
['Mão do Vazio','Inexistência','simples','toque','único','instantânea','Sua mão toca o alvo e apaga um pedaço dele: teste de Teosofia contra a Defesa. No acerto causa 2d6 de dano que ignora proteções.','3d6 de dano, e o alvo fica Desrealizado até o fim da cena.','4d6 de dano. Se o golpe deixar o alvo com 0 VT, ele some sem deixar corpo; o Mestre decide se ele pode ser resgatado de lugar nenhum.',{status:'desrealizado',targets:[1,1,1]}],
['Véu da Ausência','Inexistência','complexa','curto','diversos','cena','Você puxa o vazio sobre si e sobre 1 aliado: ambos ficam Velados (+1 dado em Furtividade e Esquiva) até o fim da cena ou até atacarem.','Até 4 aliados. O som dos passos de vocês não se propaga: inimigos têm −1 dado em Audição para notá-los.','O grupo inteiro (até 6) some de câmeras, fotos e gravações por uma cena, e quem os vir esquece os rostos ao fim da cena.',{status:'velado',targets:[2,4,6]}],
['Porta que Não Estava Lá','Ilusão','complexa','curto','área (local)','cena','Você cria a ilusão de uma porta ou passagem numa parede, ou de uma parede onde há passagem. Quem desconfiar faz Investigação (DT 13) para perceber.','A ilusão fica sólida ao toque por 1 rodada: quem tentar atravessar a porta falsa bate nela e fica Caído.','Um corredor ilusório inteiro: inimigos dentro andam em círculos por 2 rodadas (Confusos) e saem onde você quiser dentro de 9 m.',null],
['Fantoche de Sombra','Ilusão','simples','médio','único','cena','Uma sombra se descola do chão e imita um aliado. Inimigos que falharem em Observação (DT 13) gastam o primeiro ataque da rodada nela.','A sombra ganha mãos: agarra um inimigo a até 3 m (Agarrado, Atletismo DT 14 para se soltar).','Duas sombras. Quem for agarrado por uma delas também fica Apavorado enquanto estiver preso.',{status:'agarrado',targets:[1,1,2]}],
['Luz da Evidência','Verdade','simples','curto','área (local)','cena','Uma luz fria revela digitais, sangue, rastros e objetos tocados nas últimas 24 h: +1 dado em Investigação na cena. Quem estiver invisível ou disfarçado ali fica Iluminado.','A luz mostra a ordem dos acontecimentos (o que foi tocado primeiro) e atravessa até 30 cm de parede.','A luz segue os rastros até a fonte: você sabe a direção da última pessoa que esteve ali e ela fica Iluminada onde estiver, até o fim da cena.',{status:'iluminado',targets:[1,3,6]}],
['Sentença Exposta','Verdade','simples','médio','único','cena','Você pronuncia a verdade sobre o alvo: Resistência (DT 13) ou ele fica Exposto (−2 na Defesa e desvantagem em Enganação) até o fim da cena.','Até 2 alvos, e aliados ganham +1 dado em Intimidação e Persuasão contra eles.','Até 3 alvos. Quem mentir enquanto estiver Exposto sofre 1d6 de dano e fica Silenciado por 1 rodada.',{status:'exposto',targets:[1,2,3]}],
['Bênção do Limiar','Fé','simples','toque','único','cena','Você traça um sinal de proteção na testa do aliado: ele fica Abençoado (+1 dado em Resistência e +1 na Defesa) até o fim da cena.','Até 3 aliados, e o primeiro dano de Lucidez que cada um sofrer na cena é reduzido em 2.','Até 6 aliados. Quem cair a 0 VT nesta cena fica com 1 VT em vez disso (uma vez por aliado).',{status:'abencoado',targets:[1,3,6]}],
['Chama da Devoção','Fé','simples','curto','único','instantânea','Uma chama acende no peito do aliado: ele fica Inspirado (+1 dado no próximo teste) e recupera 1d4 de Lucidez.','Inspirado, e cura 1d8 VT.','Até 3 aliados ficam Inspirados e curam 2d8 VT cada.',{status:'inspirado',heal:['0','1d8','2d8'],targets:[1,1,3]}],
['Fotossíntese Sagrada','Sol','complexa','pessoal','pessoal ou aliados','cena','Sob luz do sol ou luz forte, você converte luz em vida: recupera 1d6 VT e 1d4 ES. Requer 1 minuto parado.','Compartilha com até 2 aliados que toquem em você: cada um cura 2d6 VT.','Funciona até no escuro (você é a própria luz): até 4 aliados curam 3d6 VT e removem Exausto.',{heal:['1d6','2d6','3d6'],targets:[1,3,5]}],
['Gravidade Esquecida','Desrealização','simples','médio','único','rodada','O chão esquece o alvo: Resistência (DT 13) ou ele flutua 1 m, não consegue se mover por conta própria e fica Desrealizado até o fim do próximo turno dele.','Até 2 alvos; ao fim do efeito eles caem e ficam Caídos.','Área de 6 m: inimigos que falharem flutuam por 2 rodadas e caem de 6 m ao fim (2d6 de dano e Caídos).',{status:'desrealizado',statusAdv:'caido',targets:[1,2,5]}],
['Profecia Estatística','Pofenia','simples','pessoal','pessoal ou aliados','cena','Você lê o padrão escondido no acaso: role 1d20 agora e guarde o resultado. Uma vez na cena, substitua um d20 seu ou de um aliado a até 9 m por ele.','Guarde 2 resultados.','Guarde 3 resultados, e eles também podem substituir rolagens de inimigos.',null],
['Álibi Perfeito','Confabulação','complexa','médio','diversos','permanente','Todos que viram você nos últimos 10 minutos passam a lembrar de você em outro lugar. Quem tiver motivo para desconfiar faz Resistência (DT 13) e, na falha, fica Fragmentado.','Vale para a última hora e inclui um aliado.','Vale para a última noite inteira, inclui até 3 aliados e deixa provas falsas na memória (testemunhas juram sob pressão).',{status:'fragmentado',targets:[3,5,8]}],
['Fábula do Inimigo','Metáfora','simples','médio','único','cena','Você conta, em voz alta, a fábula de como o inimigo cai. Resistência (DT 13) ou ele fica Vaticinado (−1 dado em ataques e Resistência) até o fim da cena.','Até 2 alvos, e aliados ganham +1 dado no primeiro ataque contra cada um.','Até 3 alvos. Quem estiver Vaticinado e falhar num ataque contra você fica Atordoado por 1 rodada.',{status:'vaticinado',targets:[1,2,3]}]
].map(([name,element,exec,alcance,alvo,dur,base,adv,pro,auto])=>({id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,element,cost:'5 ES',exec,alcance,alvo,dur,levels:[base,adv,pro],desc:base,auto}));

/* Descanso: tabela de recuperação por Patamar final */
const REST_TABLE={
0:{label:'Insatisfatório',es:'0',luc:'0',consequence:'Recebe Exaurido (−1d20 no primeiro teste).'},
1:{label:'Raso',es:'1',luc:'0',consequence:'Nenhuma penalidade adicional; mantém condições.'},
2:{label:'Reparador',es:'1d4',luc:'1',consequence:'Remove condições passageiras.'},
3:{label:'Pleno',es:'1d6',luc:'1d4+I',consequence:'Mente revigorada: +1d20 no primeiro teste.'}
};
const PASSING_STATUSES=['ansioso','tenso','enjoado','sonolento','exausto','exaurido','torpor','estigmas','emotivo','euforico','apatia','confuso','amedrontado'];


/* Quem cada habilidade pode afetar (conforme o manual). Fora desta tabela = estritamente pessoal.
   mode: ally (bônus/cura para aliados) · enemy (estado/dano em alvos; bônus fica com quem usa) · any
   area: efeito em área · status: estado sugerido · heal: VT · luc: dado de Lucidez · dmg: dano · save: Resistência reduz à metade */
const TALENT_TARGETS={
'Fisioterapeuta::Toque Relaxante':{mode:'ally'},'Fisioterapeuta::Alinhamento Rápido':{mode:'ally'},
'Padeiro::Pão Energético':{mode:'ally',heal:2},'Padeiro::Pitada de Saudades':{mode:'enemy',status:'emotivo'},
'Professor::Palestra Inspiradora':{mode:'ally',area:true},'Professor::Palavra de Comando':{mode:'enemy',status:'amedrontado'},
'Obstetra::Toque Acolhedor':{mode:'ally',luc:'1d6'},'Obstetra::Proteção Maternal':{mode:'ally'},
'Mãe de Reborn::Rotina de Conforto':{mode:'ally',area:true},
'Cozinheiro::Prato Revigorante':{mode:'ally'},'Cozinheiro::Tempero Enjoativo':{mode:'enemy',status:'enjoado',durDice:'1d4'},
'Costureira::Linha Aprisionadora':{mode:'enemy',status:'agarrado'},'Costureira::Bainha de Proteção':{mode:'ally'},
'Modelo::Aura Hipnótica':{mode:'enemy',area:true,status:'agarrado'},
'Ferreiro::Briga Tremenda':{mode:'enemy',status:'atordoado',durDice:'1d4'},
'Lenhador::Corte Preciso':{mode:'enemy',status:'sangrando',durDice:'1d4'},'Lenhador::Chamada da Floresta':{mode:'enemy',area:true,dmg:'1d12'},
'Gênio de TI::Injeção de Código':{mode:'enemy',status:'atordoado'},'Programador::Loop Infinito':{mode:'enemy'},
'Pastor::Consolo Empático':{mode:'ally'},'Psicólogo::Sessão Terapêutica':{mode:'ally'},'Dentista::Anestesia Segura':{mode:'ally'},
'Seguranças::Contenção Física':{mode:'enemy',status:'agarrado'},
'Golpe Repulsor':{mode:'enemy'},'Muralha Viva':{mode:'ally',area:true},'Saturação Psíquica':{mode:'enemy',area:true},
'Onda Expansiva':{mode:'enemy',area:true,dmg:'1d6',save:true},'Detonação Sinérgica':{mode:'enemy'},
'Explosão Neural':{mode:'enemy',area:true,dmg:'6d6',save:true},'Cataclismo Mental':{mode:'enemy',area:true,dmg:'8d6',save:true},
'Otimização Tática':{mode:'ally'},'Intervenção Perfeita':{mode:'ally'},'Plano Superior':{mode:'any',area:true},
'Nexus Psíquico':{mode:'ally',area:true},'Quebra Neural':{mode:'enemy'},'Sequestro Cognitivo':{mode:'enemy'},
'Mestre do Código Mental':{mode:'enemy',area:true},'Brecha Detectada':{mode:'ally'},'Análise Perfeita':{mode:'ally'},
'Desvio Improvável':{mode:'enemy'},'Impulso Psíquico':{mode:'enemy'},'Prisão Mental':{mode:'enemy',status:'paralisado'},
'Marionetista':{mode:'enemy',status:'hipnotizado'},'Braços das Sombras':{mode:'enemy',dmg:'1d6'},
'Névoa da Alma':{mode:'enemy',area:true},'Abraço do Vazio':{mode:'enemy',dmg:'4d6',status:'cego'},
'Entropia Viva':{mode:'enemy',area:true,dmg:'4d6'},'Toque da Ruína':{mode:'enemy',dmg:'2d6'},
'Olhar da Entropia':{mode:'enemy',area:true,dmg:'2d6'},'Colapso da Realidade':{mode:'enemy',area:true,dmg:'6d10',save:true,status:'caido'},
'Elo Espiritual':{mode:'ally'},'Corrente Reflexiva':{mode:'ally'},'Teia Etérea':{mode:'any',area:true,dmg:'1d8'},
'Núcleo das Correntes':{mode:'ally',area:true},
'Bastião de Energia':{mode:'self',tempSelf:15},
'Fragmento Sombrio':{mode:'self',summon:{name:'Fragmento Sombrio',vt:4,dmg:'1d6',rounds:3,el:'Ilusão'}},
'Lacaio da Inexistência':{mode:'self',summon:{name:'Lacaio da Inexistência',vt:'half',dmg:'weapon',rounds:3,el:'Inexistência'}},
'Avatar do Abismo':{mode:'self',summon:{name:'Avatar do Abismo',vt:'half',dmg:'4d10',rounds:3,el:'Ilusão'}}
};
Object.assign(TALENT_TARGETS,{
'Juramento de Sangue':{mode:'self'},'Golpe de Ferro Frio':{mode:'enemy',status:'exposto'},'Corrente de Prata':{mode:'enemy',status:'agarrado'},
'Nota de Rodapé':{mode:'enemy',status:'marcado'},'Errata':{mode:'any'},
'Interferência':{mode:'ally',area:true},'Frequência Dissonante':{mode:'enemy',area:true,status:'surdo',save:true},'Pulso Eletromagnético':{mode:'enemy',area:true,dmg:'4d6',save:true},
'Brasa Benta':{mode:'ally',heal:8},'Coroa de Raios':{mode:'ally',status:'abencoado'},'Meio-Dia Eterno':{mode:'enemy',area:true,dmg:'3d6',status:'ofuscado',save:true},
'Mapa Rasurado':{mode:'enemy',status:'desrealizado'},'Atlas do Vazio':{mode:'ally',area:true}
});

if(typeof module!=='undefined')module.exports={CARGA,SOCIAL,MENTAL_ATTRS,AGILITY_SKILLS,ATTACK_SKILLS,WEAPONS,UNARMED,PROTECTIONS,SLOT_LABEL,GEAR,STATUS_DEFS,STATUS_BY_ID,TRAUMA_DEFS,TRAUMA_BY_ID,EXTASE_DEFS,EXTASE_BY_ID,TRACK_ARCH_FIX,NEW_VOCATIONS,NEW_SKILLS,RITUAL_FULL,REST_TABLE,PASSING_STATUSES};

