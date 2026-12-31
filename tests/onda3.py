"""Defesa Base fixa, aprimoramentos de armas e Grimório (denso e em tela cheia).

    python tests/onda3.py                 (da raiz do repositório)
    python tests/onda3.py --so motor|ficha|combate|grimorio
    python tests/onda3.py --capturas      salva as telas em tests/_saida/shots/onda3/

Mesmo princípio do validar.py: Edge sem janela e Supabase falso; nada toca a produção.
Dados inventados. 1440x900 e 390x844, como Mestre e como jogador.
"""
import os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import SAIDA, OVERFLOW_JS, Server, Browser, Falha, abrir_app  # noqa: E402

SHOTS = os.path.join(SAIDA, 'shots', 'onda3')
CAPTURAS = '--capturas' in sys.argv
SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''
FALHAS, TOTAL, INFO = [], [0], []
TELAS = [(1440, 900, False), (390, 844, True)]
ANTIGOS = ['afiada', 'contrapeso', 'serrilha', 'bobina', 'envenenada', 'mira', 'canolongo', 'incendiaria', 'salgrosso', 'sigilo']
NOVOS = ['supressor', 'reddot', 'acog', 'laser', 'empunhadura', 'coronha', 'estendido', 'duplo', 'freio', 'lanterna', 'gatilho',
         'pontaoca', 'perfurante', 'subsonica', 'baioneta', 'temperado', 'cabo', 'polimero']


def ok(cond, nome, det=''):
    TOTAL[0] += 1
    if not cond:
        FALHAS.append('%s %s' % (nome, str(det)[:400]))
    return bool(cond)


def nova(br, url, role, w, h, mob):
    pg = br.page()
    pg.call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'reduce' if mob else 'no-preference'}]})
    abrir_app(pg, url, role, w, h, mob)
    return pg


def fecha(br, pg, tag):
    ok(not pg.errors, '[%s] sem erros de console' % tag, ' | '.join(pg.errors[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


def tela(pg, tag, nome):
    pg.frames(2)
    ov = pg.eval(OVERFLOW_JS)
    ok(not ov['bad'] and ov['sw'] <= ov['W'], '[%s] sem estouro horizontal em %s' % (tag, nome), ov)
    if CAPTURAS:
        pg.shot(os.path.join(SHOTS, '%s-%s.png' % (tag, nome)))


# arma de teste montada pelo mesmo caminho do inventário (catálogo + ids de aprimoramento)
ARMA = r"""
window.__arma=(nome,mods,loc,id)=>{const b=WEAPONS.find(w=>w.name===nome),w=JSON.parse(JSON.stringify(b));
  const it={id:id||('t-'+Math.random().toString(36).slice(2,8)),kind:'weapon',name:nome,peso:b.peso,qty:1,loc:loc||'maos',w,wBase:JSON.parse(JSON.stringify(b)),pesoBase:b.peso};
  if(mods&&mods.length){it.mods=mods.slice();it.w.mods=mods.slice()}return it};
window.__ficha=(itens,attrs)=>({attributes:Object.assign({'Força':2,'Destreza':3,'Constituição':2,'Inteligência':2,'Percepção':2,'Presença':2,'Carisma':2,'Aparência':2},attrs||{}),
  stage:3,vital:20,essence:10,lucidity:10,statuses:[],traumas:[],activeEffects:[],inventory:{items:itens||[],mochila:false,bandoleira:true}});
"""


def combate_ativo(pg):
    """põe a campanha falsa em combate, na vez de ch-1"""
    pg.eval("""(()=>{const r=__fake.db.campaign_runtime[0];r.combat_state={active:true,phase:'active',round:1,turnIndex:0,
      order:[{characterId:'ch-1',total:15},{characterId:'ch-2',total:9}]};__fake.emit('campaign_runtime','UPDATE',r);return 1})()""")
    pg.wait("camp3().combat&&camp3().combat.active&&TURN.actor==='ch-1'", 8, 'combate ativo')


def motor(br, url):
    pg = nova(br, url, 'master', 1440, 900, False)
    pg.eval(ARMA + ';1')
    j = pg.eval
    # ---- Defesa Base
    ok(j("E.DB===10&&E.regra('db')===10&&E.regraDef('db')===null&&!REGRA_DEFS.some(r=>r.id==='db')"), 'DB é 10 e não é uma regra editável')
    ok(j("(()=>{try{E.DB=15}catch(e){}return E.DB===10})()"), 'DB não aceita atribuição')
    r = j("""(()=>{setRules29({rev:9,num:{db:17,coberturaParcial:5}});const R=rules29();
      const o={db:E.DB,r:E.regra('db'),cob:E.COVER.parcial,salvo:R.num.db,man:rules14('{{r:db}}'),
        df:E.defenseInfo(__ficha()).DF,base:E.defenseInfo(__ficha()).DB,
        tiro:E.resolveShot({ATA:11,RF:12,DB:20,DF:13}).shotOutcome,bl:E.resolveBlock({block:12,ATA:8,DB:5,damage:6}).outcome,
        at:E.resolveAttack({ATA:12,RF:8,DB:3,DF:13}).outcome,
        central:list29('num').map(x=>x.sub).join(' | ')};setRules29({});return o})()""")
    ok(r['db'] == 10 and r['r'] == 10 and r['man'] == '10' and r['base'] == 10, 'valor antigo em rules.num.db é ignorado', r)
    ok(r['cob'] == 5 and r['salvo'] == 17, 'os outros números valem e o dado antigo não é apagado', r)
    ok(r['tiro'] == 'mergulho' and r['bl'] == 'erro' and r['at'] == 'violento', 'confrontos ignoram qualquer DB passada', r)
    ok('Defesa Base' not in r['central'], 'central não lista a Defesa Base', r['central'])
    r = j("""(()=>{const d=__ficha();d.inventory.items.push({id:'c1',kind:'prot',name:'Colete tático leve',peso:'Médio',loc:'vestido',p:{def:3,slot:'tronco'}});
      const i=E.defenseInfo(d);return{f:E.defenseFormula(i),DF:i.DF,x:E.defenseFormula(i,[{label:'Cobertura parcial',v:4}]),p:E.defenseFormula(E.defenseInfo({_publico:true,df:14,attributes:null}))}})()""")
    ok(r['DF'] == 16 and r['f'] == '10 + 3 proteções + 3 DES = 16', 'conta da Defesa', r)
    ok(r['x'].endswith('+ 4 cobertura parcial = 20') and 'publicada' in r['p'], 'conta com cobertura e cópia pública', r)
    # ---- catálogo
    r = j("""(()=>{const ids=WMOD35.map(m=>m.id),ruins=WMOD35.filter(m=>!(BASE_SKILLS.includes(m.skill)&&m.dt>=5&&m.dt<=30&&m.mat&&m.txt&&m.req&&m.aceita&&(m.ap||m.mec))).map(m=>m.id);
      return{ids,ruins,semCon:WMOD35.filter(m=>m.mec&&!m.con).map(m=>m.id),semAlvo:WMOD35.filter(m=>!WEAPONS.some(w=>m.ok(w))).map(m=>m.id)}})()""")
    ok(r['ids'] == ANTIGOS + NOVOS, '10 ids antigos mais 18 novos', r['ids'])
    ok(not r['ruins'] and not r['semCon'], 'todo aprimoramento tem perícia, DT, material, textos e efeito', r)
    ok(not r['semAlvo'], 'todo aprimoramento serve em alguma arma', r['semAlvo'])
    r = j("""(()=>{const ok=(m,n)=>WMOD35.find(x=>x.id===m).ok(WEAPONS.find(w=>w.name===n));
      return[ok('supressor','Pistola'),ok('supressor','Revólver'),ok('supressor','Arco longo'),ok('acog','Fuzil de assalto'),ok('acog','Pistola'),ok('baioneta','Fuzil de assalto'),
        ok('temperado','Katana'),ok('temperado','Cassetete / Bastão'),ok('perfurante','Arco longo'),ok('pontaoca','Escopeta (12 gauge)'),ok('reddot','Pistola sinalizadora'),ok('cabo','Dardo de arremesso')]})()""")
    ok(r == [True, False, False, True, False, True, True, False, True, False, False, True], 'quem aceita o quê', r)
    # ---- efeitos no motor
    r = j("""(()=>{const g=(n,m)=>__arma(n,m).w,d=__ficha(),o={};
      o.ruido=[E.shotNoise(d,g('Pistola',[])),E.shotNoise(d,g('Pistola',['supressor'])),E.shotNoise(d,g('Pistola',['supressor','subsonica'])),E.shotNoise(d,g('Fuzil de assalto',['freio']))];
      const s=E.shotEffects(d,g('Pistola',['supressor']),{pointBlank:true}),s0=E.shotEffects(d,g('Pistola',[]),{pointBlank:true});o.sup=s.extraDice-s0.extraDice;
      const f=E.shotEffects(d,g('Fuzil de assalto',['freio','estendido']),{suppress:true,cover:'parcial'}),f0=E.shotEffects(d,g('Fuzil de assalto',[]),{suppress:true});o.supr=[f.bonus-f0.bonus,f.extraDice-f0.extraDice,f.flat-f0.flat];
      const l=E.shotEffects(d,g('Fuzil de assalto',['acog']),{rangePenalty:true}),l0=E.shotEffects(d,g('Fuzil de assalto',[]),{rangePenalty:true});o.acog=[l.extraDice-l0.extraDice,l.notes.some(n=>/ignora a penalidade/.test(n))];
      const rd=g('Pistola',['reddot']);o.rd=[E.shotEffects(d,rd,{short:true}).bonus,E.shotEffects(d,rd,{rangePenalty:true}).bonus,E.shotEffects(d,rd,{}).bonus];
      o.lan=E.shotEffects(d,g('Pistola',['lanterna']),{pointBlank:true}).effects;
      const alvoNu=__ficha(),alvoBl=__ficha([{id:'v',kind:'prot',name:'Colete II',peso:'Pesado',loc:'vestido',p:{def:5,slot:'tronco'}}]);
      const af=g('Fuzil de assalto',['perfurante']);o.furo=[E.shotDF(alvoBl,{},af).DF-E.shotDF(alvoBl,{}).DF,E.shotDF(alvoNu,{},af).DF-E.shotDF(alvoNu,{}).DF,E.shotEffects(d,af,{}).flat];
      const po=g('Pistola',['pontaoca']);o.oca=[E.wmodTargetDamage(po,alvoNu,7).damage,E.wmodTargetDamage(po,alvoBl,7).damage,E.wmodTargetDamage(po,alvoBl,1).damage,E.wmodTargetDamage(g('Pistola',[]),alvoNu,7).damage];
      const t=__ficha([__arma('Katana',['temperado'],'maos')]);const mp=E.meleePlan(t,t.inventory.items[0].w);o.temp=[mp.flat,E.blockPlan(t,'arma').extraDice];
      const cb=E.meleePlan(t,g('Katana',['cabo']));o.cabo=[cb.bonus,cb.flat,E.resolveManeuver({m:'desarmar',atk:14,def:13,defBonus:E.wmodSum(g('Katana',['cabo']),'disarmDef')}).success,E.resolveManeuver({m:'desarmar',atk:14,def:13}).success];
      const fur=m=>E.computeMods(__ficha([__arma('Pistola',['laser'],m)])).skillDice['Furtividade']||0;o.fur=[fur('maos'),fur('cintura')];
      const peso=(n,m)=>E.itemCarga(__arma(n,m,'cintura'));o.carga=[peso('Fuzil de assalto',[]),peso('Fuzil de assalto',['coronha']),peso('Fuzil de assalto',['estendido']),peso('Pistola',['polimero','coronha'])];
      const bi=__arma('Fuzil de assalto',['baioneta'],'maos','fz1'),lst=E.attackItems([bi]);o.bay=[lst.length,lst[1].id,lst[1].baseId,lst[1].w.name,lst[1].w.dado,E.isMeleeWeapon(lst[1].w),lst[1].useAmmo];
      o.dmin=E.rollDamage({dado:'1d4'},{flat:-9}).total;
      return o})()""")
    ok(r['ruido'][0] == 16 and r['ruido'][1] == 6 and r['ruido'][2] == 2 and r['ruido'][3] == 24, 'barulho: supressor, subsônica e freio', r['ruido'])
    ok(r['sup'] == -1, 'supressor: -1d20 à queima-roupa', r['sup'])
    ok(r['supr'] == [2, 1, 0], 'freio e carregador estendido na supressão', r['supr'])
    ok(r['acog'] == [1, True], 'luneta ignora a penalidade de alcance', r['acog'])
    ok(r['rd'] == [2, -2, 0], 'red dot por contexto', r['rd'])
    ok(r['lan'] == [{'status': 'ofuscado', 'when': 'crit'}], 'lanterna tática ofusca no crítico à queima-roupa', r['lan'])
    ok(r['furo'] == [-2, 0, -1], 'perfurante só tira Defesa das proteções', r['furo'])
    ok(r['oca'] == [9, 5, 1, 7], 'ponta oca conforme a blindagem', r['oca'])
    ok(r['temp'] == [2, -1], 'fio temperado: dano e Bloqueio', r['temp'])
    ok(r['cabo'] == [1, -1, False, True], 'cabo: ataque, dano e resistir a Desarmar', r['cabo'])
    ok(r['fur'] == [-1, 0], 'contrapartida de Furtividade só com a arma nas mãos', r['fur'])
    ok(r['carga'] == [3, 2, 4, 1], 'Carga com aprimoramentos', r['carga'])
    ok(r['bay'] == [2, 'fz1~bay', 'fz1', 'Baioneta (Fuzil de assalto)', '1d6', True, False], 'baioneta vira um modo de ataque', r['bay'])
    ok(r['dmin'] == 1, 'dano nunca zera por modificador', r['dmin'])
    # ---- itens antigos e conflitos
    r = j("""(()=>{const it=__arma('Pistola',['mira','incendiaria','salgrosso']);const antes=['mira','incendiaria','salgrosso'];
      return{velho:E.wmodConflict(antes,antes),novo:!!E.wmodConflict(['mira','reddot'],['mira']),livre:E.wmodConflict(['supressor','reddot'],[]),
        ef:E.shotEffects(__ficha(),it.w,{pointBlank:true}).bonus,barulho:E.shotNoise(__ficha(),it.w)}})()""")
    ok(r['velho'] is None and r['novo'] and r['livre'] is None and r['ef'] == 0 and r['barulho'] == 16, 'combinações antigas continuam valendo', r)
    # ---- Manual vivo, edição antiga e Perseus
    r = j("""(()=>{const html=LIVE31.wmods();const M=man31();M.tbl=M.tbl||{};M.tbl.tb=M.tbl.tb||{};
      M.tbl.wmods=[{id:'afiada',name:'Fio do Mestre',txt:'Texto antigo',req:'Pedra'},{id:'supressor',name:'Supressor',txt:'Novo texto',con:'Outra contrapartida',req:'R'}];applyTbl31();
      const a=WMOD35.find(m=>m.id==='afiada'),s=WMOD35.find(m=>m.id==='supressor'),l=WMOD35.find(m=>m.id==='laser');
      const o={html,a:[a.name,a.con],s:[s.con,s.mec.noise],l:!!l.con,k:allK14().find(x=>x.id==='dyn-aprimoramentos').a.includes('Fio do Mestre')};
      delete M.tbl.wmods;applyTbl31();o.volta=WMOD35.find(m=>m.id==='afiada').name;
      o.prompt=rulesBrief().includes('fixa');return o})()""")
    ok(all(x in r['html'] for x in ('Benefício', 'Contrapartida', 'Supressor / Silenciador', 'Mecânica DT 17')), 'tabela do Manual com benefício e contrapartida')
    ok(r['a'] == ['Fio do Mestre', ''] and r['s'] == ['Outra contrapartida', .35] and r['l'] and r['volta'] == 'Fio Afiado', 'edição do Mestre (antiga e nova) sem perder o efeito', r)
    ok(r['k'] and r['prompt'], 'Perseus lê o catálogo vivo e a Defesa Base fixa', r)
    ok(j("BASE_REV31>=3&&BASE_CHG31['c5.4.f1']===3&&BASE_CHG31['c9.w2.p']===3&&BASE_CHG31['c9.3.p1']===3"), 'revisão do texto base registrada')
    ok(not j("JSON.stringify(RITUAL_FULL||[]).includes(' DB ')") if j("typeof RITUAL_FULL!=='undefined'") else True, 'nenhum ritual fala em alterar a DB')
    fecha(br, pg, 'motor')


def ficha(br, url):
    for (w, h, mob) in TELAS:
        for role in ('master', 'player'):
            tag = 'ficha-%d-%s' % (w, role)
            pg = nova(br, url, role, w, h, mob)
            pg.eval(ARMA + ';1')
            j = pg.eval
            j("loadCharacter('ch-1')")
            pg.wait("viewKey().startsWith('sheet')&&activeCharacterId==='ch-1'", 8, 'abrir ficha')
            j("""(()=>{data.inventory=data.inventory||{};data.inventory.items=[__arma('Fuzil de assalto',[],'maos','fz1'),
              {id:'c1',kind:'prot',name:'Colete tático leve',peso:'Médio',qty:1,loc:'vestido',p:{def:3,slot:'tronco'}}];render();return 1})()""")
            for aba in ('overview', 'inventory', 'combat'):
                j("document.querySelector('.side [data-tab=%s]').click();render()" % aba)
                pg.wait("document.querySelector('#tab-%s .def-duo')" % aba, 5, 'defesa em ' + aba)
                t = j("(()=>{const s=document.getElementById('tab-%s');return [s.querySelector('.def-base').innerText,s.querySelector('.def-df').innerText,s.querySelector('.def-conta').innerText]})()" % aba)
                if aba == 'overview':  # na Visão geral os dois números ficam na faixa fixa; a conta mora em "Pessoa, foto e estágio"
                    b = j("(()=>{const q=s=>document.querySelector('#shDef60 '+s).innerText.trim();return [q('.sh-dc'),q('.sh-dn')]})()")
                    ok(b[0].startswith('Base 10') and b[1].startswith('Defesa'), '[%s] Base e Defesa separadas em overview' % tag, b)
                    tela(pg, tag, aba)
                    continue
                ok('10' in t[0] and 'Defesa Base' in t[0] and 'Defesa:' in t[1] and t[2].startswith('Defesa = 10'), '[%s] Base e Defesa separadas em %s' % (tag, aba), t)
                j("document.querySelector('#tab-%s .def-duo').scrollIntoView({block:'center'})" % aba)
                tela(pg, tag, aba)
            pg.wait("document.querySelector('#tab-combat .def-duo .aj-btn[data-aj=defesa]')", 4, '"?" da defesa')
            pg.wait("(document.getElementById('shDef60')||{}).textContent.startsWith('Base 10')", 4, 'etiqueta do cabeçalho')
            j("T3.ajuda.open('defesa')")
            txt = j("(document.getElementById('ajPop')||{}).innerText||''")
            ok('Defesa Base' in txt and 'sempre 10' in txt, '[%s] ajuda explica a diferença' % tag, txt)
            j("T3.ajuda.close()")
            j("document.querySelector('.side [data-tab=attributes]').click();render()")
            ok(j("document.getElementById('tab-attributes').innerText.includes('Defesa Base')"), '[%s] atributos mostram a Defesa Base' % tag)
            # janela de aprimorar
            j("document.querySelector('.side [data-tab=inventory]').click();render()")
            pg.wait("document.querySelector('[data-mod35=fz1]')", 4, 'botão Aprimorar')
            j("document.querySelector('[data-mod35=fz1]').click()")
            pg.wait("document.querySelectorAll('#modalBody .wm35').length>5", 4, 'janela de aprimorar')
            t = j("document.getElementById('modalBody').innerText")
            ok('Benefício:' in t and 'Contrapartida:' in t and 'DT 17' in t and 'Banho de Veneno' not in t, '[%s] janela com benefício, contrapartida e teste' % tag, t[:300])
            marca = lambda i: j("document.querySelector('#modalBody .wm35 input[value=%s]').click()" % i)
            marcados = lambda: j("[...document.querySelectorAll('#modalBody .wm35 input:checked')].map(x=>x.value)")
            marca('supressor'); marca('freio')
            ok(marcados() == ['freio'], '[%s] mesmo grupo troca o anterior' % tag, marcados())
            marca('supressor'); marca('baioneta'); marca('reddot')
            ok(sorted(marcados()) == ['baioneta', 'supressor'], '[%s] no máximo 2' % tag, marcados())
            tela(pg, tag, 'aprimorar')
            j("document.getElementById('modalOk')?.click()")
            if j("document.getElementById('modalWrap').classList.contains('open')"):
                j("[...document.querySelectorAll('#modalWrap button')].find(b=>b.textContent.trim()==='Aplicar').click()")
            pg.wait("(data.inventory.items.find(i=>i.id==='fz1').mods||[]).length===2", 5, 'aplicar')
            ok(j("(()=>{const i=data.inventory.items.find(i=>i.id==='fz1');return i.w.mods.length===2&&document.querySelector('#invBody').innerText.includes('Supressor / Silenciador')})()"), '[%s] aprimoramentos na arma e no inventário' % tag)
            tela(pg, tag, 'inventario-aprimorado')
            j("document.querySelector('.side [data-tab=combat]').click();render()")
            ok(j("(()=>{const t=(document.getElementById('tiroSheet')||{}).innerText||'';return t.includes('Supressor / Silenciador')})()"), '[%s] painel Tiroteio mostra o aprimoramento' % tag)
            combate_ativo(pg)
            j("closeModal();startAttack(charById('ch-1'))")
            pg.wait("document.querySelector('#modalBody [data-w]')", 5, 'janela de ataque')
            ok(j("document.getElementById('modalBody').innerText.includes('Baioneta (Fuzil de assalto)')"), '[%s] ataque com baioneta oferecido' % tag)
            j("closeModal()")
            fecha(br, pg, tag)


def combate(br, url):
    """ataque real pelo fluxo de linhas: defesa com a Defesa Base 10 e efeitos de munição"""
    for (w, h, mob) in TELAS:
        tag = 'combate-%d' % w
        pg = nova(br, url, 'master', w, h, mob)
        pg.eval(ARMA + ';1')
        j = pg.eval
        j("loadCharacter('ch-1')")
        pg.wait("activeCharacterId==='ch-1'", 8)
        j("""(()=>{data.inventory=data.inventory||{};data.inventory.items=[__arma('Pistola',['pontaoca','perfurante'],'maos','p1')];render();
          mutateChar(charById('ch-2'),d=>{d.attributes=d.attributes||__ficha().attributes;d.vital=30;d.inventory={items:[{id:'c9',kind:'prot',name:'Colete II',peso:'Pesado',qty:1,loc:'vestido',p:{def:5,slot:'tronco'}}]}});return 1})()""")
        combate_ativo(pg)
        pg.pause(600)
        j("closeModal()")
        # um 20 natural garante o acerto: o resultado fica determinístico
        j("""(()=>{window.__die=E.die;E.die=s=>s===20?20:Math.min(6,s);const it=data.inventory.items[0],w={peso:it.peso,...it.w,_itemId:it.id,_ammo:false};
          return performAttack(charById('ch-1'),w,['ch-2'],{shot:{aware:false,pointBlank:false,short:false,cover:'',sprint:false,aimed:false,rangePenalty:false,dist:6,targetId:'ch-2'}}).then(()=>1)})()""")
        pg.wait("Object.keys(CB.pending).length>0&&Object.values(CB.pending).some(p=>p.dt.targets.some(t=>t.id==='ch-2'))", 8, 'ataque pendente')
        j("closeModal()")
        aid = j("Object.keys(CB.pending).pop()")
        ok(j("JSON.stringify(CB.pending['%s'].dt.weapon.mods)" % aid) == '["pontaoca","perfurante"]', '[%s] o ataque leva os aprimoramentos' % tag)
        j("doDefense('%s','ch-2','tiro',true).then(()=>1)" % aid)
        pg.wait("(__fake.db||{}).campaign_rolls?__fake.db.campaign_rolls.some(r=>r.detail&&r.detail.cmb==='res'):Object.values(CB.pending).some(p=>p.targets['ch-2']&&p.targets['ch-2'].res)", 8, 'resultado')
        j("E.die=window.__die")
        d = j("(()=>{const l=__fake.db.campaign_rolls.filter(r=>r.detail&&r.detail.cmb==='res').pop();return l&&l.detail})()")
        notas = ' '.join(d.get('notes', [])) if d else ''
        ok(d and d['DB'] == 10 and d['hit'], '[%s] resultado com Defesa Base 10' % tag, d)
        ok('Ponta Oca' in notas and 'blindado' in notas, '[%s] ponta oca aplicada no resultado' % tag, notas)
        ok('Munição perfurante' in notas, '[%s] perfurante na conta da Defesa' % tag, notas)
        j("openModal('x','y',defHtml12(E.defenseInfo(charById('ch-2').data)),'Fechar',closeModal)")
        tela(pg, tag, 'janela-defesa')
        j("closeModal()")
        fecha(br, pg, tag)
        # quem é atacado (jogador) vê as duas defesas, corpo a corpo e tiro; a Mesa mostra as duas etiquetas
        tag = 'defesa-%d-player' % w
        pg = nova(br, url, 'player', w, h, mob)
        j = pg.eval
        j("loadCharacter('ch-1')")
        pg.wait("activeCharacterId==='ch-1'", 8)
        for tiro in (False, True):
            j("""(()=>{CB.pending['z%d']={dt:{aid:'z%d',attackerName:'Atacante Teste',attackerId:'ch-3',best:12,%s
              weapon:{name:'Arma Teste',skill:'%s',cat:'%s',critMin:19,peso:'Leve',effects:[]}},row:{total:12,dice:[12],bonus:0},targets:{}};defendPrompt('z%d','ch-1');return 1})()""" % (
                tiro, tiro, "shot:{aware:true,pointBlank:false,cover:'parcial',targetId:'ch-1'}," if tiro else '',
                'Armas de Disparo' if tiro else 'Armas Brancas', 'Distância' if tiro else 'Corpo a corpo', tiro))
            pg.wait("document.getElementById('modalWrap').classList.contains('open')", 5, 'janela de defesa')
            pg.pause(300)
            t = j("document.getElementById('modalBody').innerText")
            ok('Defesa Base' in t and ('cobertura parcial' in t if tiro else 'Defesa = ' in t), '[%s] janela de %s mostra Base e Defesa' % (tag, 'tiro' if tiro else 'ataque'), t[:300])
            ok(j("[...document.querySelectorAll('#modalBody .btn')].every(b=>b.scrollWidth<=b.clientWidth+1)"), '[%s] botões da janela cabem' % tag)
            tela(pg, tag, 'janela-tiro' if tiro else 'janela-ataque')
            j("closeModal()")
        j("""(()=>{const b=document.querySelector('#appRail60 [data-id="mesa"]')||document.querySelector('#appMore60 [data-mid="mesa"]');if(b)b.click();return 1})()""")
        pg.pause(900)
        j("render()");pg.pause(500)
        n = j("document.querySelectorAll('.table-char .def-chip').length")
        ok(n >= 2 and j("[...document.querySelectorAll('.def-chip-base')].every(x=>x.textContent==='Base 10')"), '[%s] cartões da Mesa com Base e Defesa' % tag, n)
        tela(pg, tag, 'mesa')
        fecha(br, pg, tag)


PAGINA = r"""(()=>{const g=T3.manualGrim,s=g.state(),out={pages:s.pages,cols:s.cols,altas:[],cortadas:[],rolagem:[],orfaos:[],ocup:[]};
  const slot=()=>[...document.querySelectorAll('#grSL .gr-page,#grSR .gr-page')];
  const visto=new Set();let texto='';
  for(let t=0;t<=s.max;t++){
    g.go(t,{instant:true});
    for(const p of slot()){
      const i=+p.dataset.grI;if(p.dataset.grI==null||visto.has(i))continue;visto.add(i);
      const inn=p.querySelector('.gr-in');if(!inn||p.classList.contains('gr-cover'))continue;
      const cs=getComputedStyle(p);if(cs.display==='none'||getComputedStyle(p.parentElement).display==='none')continue;
      texto+=' '+inn.textContent;
      const alta=inn.classList.contains('gr-tall');if(alta)out.altas.push(i+1);
      if(!alta&&inn.scrollHeight>inn.clientHeight+2)out.cortadas.push([i+1,inn.scrollHeight,inn.clientHeight]);
      if(inn.scrollWidth>inn.clientWidth+2||[...inn.querySelectorAll('.m31-tw,pre')].some(x=>x.scrollWidth>x.clientWidth+2))out.rolagem.push(i+1);
      const ult=inn.lastElementChild;if(ult){const r=inn.getBoundingClientRect();let fundo=r.top;inn.querySelectorAll('.gr-u').forEach(u=>fundo=Math.max(fundo,u.getBoundingClientRect().bottom));out.ocup.push((fundo-r.top)/r.height)}
    }
  }
  /* nada some: todo parágrafo, item de lista, célula e título do Manual está em alguma página */
  const n=x=>x.replace(/[\s­]+/g,''),tudo=n(texto),src=document.getElementById('m31content');
  const faltam=[];
  src.querySelectorAll('.m31-chap :is(p,li,td,dd,h3,h4)').forEach(e=>{
    if(e.closest('.m31-gm,.gm29,.m31-addrow,.m31-edit,.m31-gone,[class*="rec-"]'))return;
    const c=e.cloneNode(true);c.querySelectorAll('.m31-gm,.gm29,.gm29-b,.m31-st,input,select,textarea,script,style').forEach(x=>x.remove());
    const t=n(c.textContent.replace(/✏️/g,''));if(t.length>3&&!tudo.includes(t))faltam.push(t.slice(0,60))});
  out.faltam=faltam.slice(0,8);out.nFaltam=faltam.length;
  out.ocupMedia=out.ocup.reduce((a,b)=>a+b,0)/Math.max(1,out.ocup.length);delete out.ocup;
  g.go(0,{instant:true});return out})()"""


def grimorio(br, url):
    casos = [(1440, 900, False, 'master', 150), (1440, 900, False, 'player', 150), (390, 844, True, 'player', 345), (390, 844, True, 'master', 345), (1024, 768, False, 'player', 270)]
    for (w, h, mob, role, teto) in casos:
        tag = 'grim-%d-%s' % (w, role)
        pg = nova(br, url, role, w, h, mob)
        j = pg.eval
        j("(()=>{const b=document.querySelector('#appRail60 [data-id=\"manual\"]')||document.querySelector('#appMore60 [data-mid=\"manual\"]');b.click();return 1})()")
        pg.wait("window.T3&&T3.manualGrim&&document.getElementById('grWrap')", 10)
        pg.pause(300)
        j("T3.manualGrim.setMode('grimorio',{persist:false})")
        pg.wait("T3.manualGrim.state().pages>1", 25, 'paginar')
        pg.pause(1200)

        def confere(nome, limite):
            r = pg.eval(PAGINA, timeout=120)
            INFO.append('%s %s: %d páginas, %d coluna(s), ocupação média %.0f%%, páginas com rolagem própria %s' % (tag, nome, r['pages'], r['cols'], r['ocupMedia'] * 100, r['altas']))
            ok(r['pages'] <= limite, '[%s] %s: total de páginas' % (tag, nome), r['pages'])
            ok(not r['cortadas'], '[%s] %s: nenhuma página cortada' % (tag, nome), r['cortadas'][:6])
            ok(not r['altas'], '[%s] %s: nenhuma página precisou de rolagem própria' % (tag, nome), r['altas'])
            ok(not r['rolagem'], '[%s] %s: nada estoura para o lado' % (tag, nome), r['rolagem'][:6])
            ok(r['nFaltam'] == 0, '[%s] %s: todo o texto do Manual está nas páginas' % (tag, nome), (r['nFaltam'], r['faltam']))
            ok(r['ocupMedia'] > .6, '[%s] %s: páginas bem aproveitadas' % (tag, nome), r['ocupMedia'])
            return r

        normal = confere('janela', teto)
        j("T3.manualGrim.goPage(6,{instant:true})"); pg.pause(200)
        tela(pg, tag, 'pagina')
        ms = j("(()=>{const t=performance.now();T3.manualGrim.repaginate();return performance.now()-t})()")
        ok(ms < 2500, '[%s] paginar não trava' % tag, ms)
        fs = j("getComputedStyle(document.querySelector('#grWrap .gr-in:not(.gr-measure) p')||document.body).fontSize")
        ok(float(fs[:-2]) >= 13, '[%s] texto legível' % tag, fs)
        if mob:
            ok(j("(()=>{const r=document.getElementById('grFull').getBoundingClientRect();return r.width>=44&&r.height>=44})()"), '[%s] botão de tela cheia com 44 px' % tag)
        antes = j("(()=>{const s=T3.manualGrim.state();return s.pw*s.ph})()")
        # tela cheia pelo botão e saída por Esc
        j("document.getElementById('grFull').click()")
        pg.wait("document.body.classList.contains('gr-full-on')", 4, 'tela cheia')
        pg.pause(1100)
        r = j("""(()=>{const m=document.getElementById('man31').getBoundingClientRect(),s=T3.manualGrim.state(),b=document.getElementById('grFull');
          return{w:Math.round(m.width),h:Math.round(m.height),W:innerWidth,H:innerHeight,area:s.pw*s.ph,label:b.getAttribute('aria-label'),
          top:getComputedStyle(document.querySelector('#man31 .m31-top')).display,
          rail:(()=>{const e=document.elementFromPoint(4,innerHeight/2);return !!(e&&e.closest('#man31'))})()}})()""")
        ok(r['w'] == r['W'] and r['h'] == r['H'] and r['rail'] and r['top'] == 'none', '[%s] o livro toma a janela' % tag, r)
        ok(r['area'] > antes and 'Sair' in r['label'], '[%s] página maior e botão de sair' % tag, (antes, r['area'], r['label']))
        cheia = confere('tela cheia', teto)
        ok(cheia['pages'] < normal['pages'], '[%s] tela cheia cabe mais por folha' % tag, (normal['pages'], cheia['pages']))
        j("T3.manualGrim.goPage(8,{instant:true})"); pg.pause(300)
        tela(pg, tag, 'tela-cheia')
        pg.key('Escape', 'Escape', 27)
        pg.pause(500)
        ok(j("!document.body.classList.contains('gr-full-on')&&!document.getElementById('man31').classList.contains('hide')"), '[%s] Esc sai da tela cheia sem fechar o Manual' % tag)
        # reserva sem Fullscreen API (iOS)
        j("(()=>{document.documentElement.requestFullscreen=undefined;document.documentElement.webkitRequestFullscreen=undefined;document.getElementById('grFull').click();return 1})()")
        pg.pause(400)
        ok(j("document.body.classList.contains('gr-full-on')&&!document.fullscreenElement"), '[%s] sem a API: modo expandido por CSS' % tag)
        j("document.getElementById('grFull').click()"); pg.pause(300)
        ok(j("!document.body.classList.contains('gr-full-on')"), '[%s] botão sai do modo expandido' % tag)
        j("document.getElementById('grFull').click()"); j("T3.manualGrim.setMode('rolagem',{persist:false})"); pg.pause(300)
        ok(j("!document.body.classList.contains('gr-full-on')&&!document.getElementById('man31').classList.contains('gr-full')"), '[%s] Modo Rolagem encerra a tela cheia' % tag)
        j("T3.manualGrim.setMode('grimorio',{persist:false})"); pg.pause(400)
        j("document.getElementById('grFull').click()"); j("document.getElementById('m31x').click()"); pg.pause(300)
        ok(j("!document.body.classList.contains('gr-full-on')&&document.getElementById('man31').classList.contains('hide')"), '[%s] fechar o Manual encerra a tela cheia' % tag)
        fecha(br, pg, tag)


def main():
    srv = Server()
    br = Browser()
    try:
        for nome, fn in (('motor', motor), ('ficha', ficha), ('combate', combate), ('grimorio', grimorio)):
            if SO and SO != nome:
                continue
            try:
                fn(br, srv.url)
            except Exception as e:
                ok(False, 'roteiro %s interrompido' % nome, '%s\n%s' % (e, traceback.format_exc()[-900:]))
    finally:
        br.close()
        srv.close()
    for i in INFO:
        print(i)
    print('\n%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' -', f)
    return 1 if FALHAS else 0


if __name__ == '__main__':
    sys.exit(main())
