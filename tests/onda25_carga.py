"""Onda 25 · carga: consultas em paralelo, corridas entre campanhas, ficha não desenhada à toa,
primeira conexão que só confere as datas e telas sob demanda.

    python tests/onda25_carga.py            (da raiz do repositório)
    python tests/onda25_carga.py --so painel|troca|conexao|ficha|parada|demanda|recorte

Edge sem janela e Supabase falso; nada toca a produção.
"""
import os, sys, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import Server, Browser  # noqa: E402
from onda6 import ok, FALHAS, TOTAL  # noqa: E402

SO = sys.argv[sys.argv.index('--so') + 1] if '--so' in sys.argv else ''

# roda antes de o site pedir a sessão: segunda campanha, diário das consultas, atraso e falha por tabela
ESPIA = """
window.__FAKE_ROLE='%s';window.__q=[];window.__fl=%s;window.__at=%s;
document.addEventListener('DOMContentLoaded',()=>{
  const D=__fake.db,c=__fake.client,f=c.from,N=new Date().toISOString();
  if(!D.campaigns.some(x=>x.id==='camp-2')){
    D.campaigns.push({id:'camp-2',name:'Segunda',description:'',invite_code:'DEF456',created_by:'u-gm',created_at:N,updated_at:N});
    D.campaign_members.push({campaign_id:'camp-2',user_id:'u-gm',role:'master'},{campaign_id:'camp-2',user_id:'u-p1',role:'player'});
    D.characters.push({id:'ch-9',campaign_id:'camp-2',owner_id:'u-p1',owner_label:'Jogadora Teste',in_scene:true,created_at:N,updated_at:N,public_data:{name:'Outra Mesa'}});
    D.character_sheets.push({character_id:'ch-9',sheet_data:{name:'Outra Mesa',stage:1,vital:12,lucidity:10,essence:10},vocations:null,tracks:null,updated_by:'u-p1',updated_at:N});
    D.campaign_runtime.push({campaign_id:'camp-2',combat_state:{}});
  }
  c.from=function(t){
    const q=f.call(c,t),run=q.run,then=q.then;let e=null;
    q.then=function(a,b){
      e={t,op:q.op,cols:q.cols,i:performance.now()};__q.push(e);
      const at=typeof __at[t]==='function'?__at[t](q):(__at[t]||0);
      return new Promise(r=>setTimeout(r,at)).then(()=>then.call(q)).then(v=>{e.f=performance.now();return v}).then(a,b);
    };
    q.run=function(){if(q.op==='select'&&__fl[t]>0){__fl[t]--;return{data:null,error:{code:'57014',message:'falha simulada em '+t}}}return run.call(q)};
    return q;
  };
},{once:true});
"""


def abre(br, url, role='master', falhas='{}', atraso='{}'):
    pg = br.page()
    pg.call('Emulation.setFocusEmulationEnabled', {'enabled': True})
    pg.viewport(1440, 900)
    pg.init_script(ESPIA % (role, falhas, atraso))
    pg.goto(url)
    return pg


def fecha(br, pg, tag, espera=()):
    e = [x for x in pg.errors if not any(s in x for s in espera)]
    ok(not e, '[%s] sem erros de console' % tag, ' | '.join(e[:5]))
    br.call('Target.closeTarget', {'targetId': pg.tid})


LISTA = "document.querySelectorAll('#campaignList [data-campaign]').length===2"
ABRE = "document.querySelector('#campaignList [data-campaign=\"%s\"]').click()"
HUB = "document.querySelectorAll('#characterList [data-open-char]').length>0"


def painel(br, url):
    pg = abre(br, url, atraso="{characters:300,campaign_members:300}")
    pg.wait(LISTA, 15, 'lista de campanhas')
    q = pg.eval("__q.map(x=>[x.t,x.i,x.f])")
    mem = [x for x in q if x[0] == 'campaign_members']
    cha = [x for x in q if x[0] == 'characters']
    ok(len(mem) == 1, '[painel] participantes numa consulta só', q)
    ok(abs(mem[0][1] - cha[0][1]) < 100, '[painel] contagem e participantes em paralelo', q)
    ok(pg.eval("portalStore.campaigns.find(c=>c.id==='camp-1').participants.length===3&&portalStore.campaigns.find(c=>c.id==='camp-2').participants.length===2"),
       '[painel] participantes na campanha certa')
    ok(pg.eval("/3 fichas/.test(document.getElementById('campaignList').innerText)&&/1 ficha\\b/.test(document.getElementById('campaignList').innerText)"), '[painel] contagem de fichas')
    fecha(br, pg, 'painel')
    for t in ('campaign_members', 'characters'):
        pg = abre(br, url, falhas='{%s:1}' % t)
        pg.wait(LISTA, 15, 'lista com falha em ' + t)
        pg.pause(300)
        ok(pg.eval("/faltaram dados/.test(document.body.innerText)"), '[painel] falha em %s: a lista aparece e a pessoa é avisada' % t)
        pg.eval(ABRE % 'camp-1')
        pg.wait(HUB, 10, 'campanha abre depois da falha')
        fecha(br, pg, 'painel/' + t, ['falha simulada', 'lista de campanhas'])


def troca(br, url):
    pg = abre(br, url)
    pg.wait(LISTA, 15, 'lista')
    # a primeira campanha responde bem depois da segunda
    pg.eval("__at.characters=q=>q.f.some(f=>f({campaign_id:'camp-1',id:'x'}))?900:20")
    pg.eval(ABRE % 'camp-1')
    pg.pause(60)
    pg.eval(ABRE % 'camp-2')
    pg.wait(HUB, 10, 'segunda campanha')
    pg.pause(1500)
    d = pg.eval("({c:currentCampaign().id,n:document.getElementById('characterList').innerText,ch:__fake.channels.map(x=>x.name).filter(n=>/^tulpa-campaign-/.test(n)),m:M6.campId})")
    ok(d['c'] == 'camp-2' and 'Outra Mesa' in d['n'] and 'Helena' not in d['n'], '[troca] resposta atrasada não troca as fichas', d)
    ok(d['ch'] == ['tulpa-campaign-camp-2'], '[troca] canal só da campanha aberta', d)
    ok(d['m'] == 'camp-2', '[troca] mesa ligada na campanha aberta', d)
    fecha(br, pg, 'troca')

    # combate que chega pelo tempo real durante a leitura vence a resposta velha
    pg = abre(br, url)
    pg.wait(LISTA, 15, 'lista')
    pg.eval(ABRE % 'camp-1')
    pg.wait(HUB + "&&__tulpaCampSt==='SUBSCRIBED'", 10, 'campanha')
    pg.pause(1500)
    pg.eval("""(()=>{const f=__fake.client.from;__fake.client.from=function(t){const q=f.call(this,t);if(t==='campaign_runtime'){const r=q.run;q.run=()=>{const v=r.call(q);return v};
      const th=q.then;q.then=function(a,b){return th.call(q,v=>new Promise(k=>setTimeout(()=>k(v),700))).then(a,b)}}return q};
      __done=0;tulpaResyncCharacters().then(()=>__done=1);
      setTimeout(()=>{const r=__fake.db.campaign_runtime[0];r.combat_state={active:true,phase:'active',round:4,turnIndex:0,participants:[{characterId:'ch-1',name:'Helena'}],order:[{characterId:'ch-1',name:'Helena'}]};__fake.emit('campaign_runtime','UPDATE',r)},250)})()""")
    pg.wait("__done===1", 10, 'releitura')
    ok(pg.eval("currentCampaign().combat.round") == 4, '[troca] leitura velha do combate é descartada')
    fecha(br, pg, 'troca/combate')

    # falha do combate não esconde as fichas; falha das fichas avisa
    pg = abre(br, url, falhas='{campaign_runtime:1}')
    pg.wait(LISTA, 15, 'lista')
    pg.eval(ABRE % 'camp-1')
    pg.wait(HUB, 10, 'fichas mesmo sem combate')
    ok(pg.eval("/carregar o combate/.test(document.body.innerText)"), '[troca] avisa que o combate não veio')
    pg.wait("__tulpaCampSt==='SUBSCRIBED'", 8, 'canal ligado mesmo assim')
    fecha(br, pg, 'troca/falha', ['falha simulada', 'carregar o combate'])

    # voltar à lista antes da resposta
    pg = abre(br, url, atraso='{character_sheets:700}')
    pg.wait(LISTA, 15, 'lista')
    pg.eval(ABRE % 'camp-1')
    pg.pause(50)
    pg.eval("T3.manualOpen()")
    pg.wait(HUB, 10, 'fichas')
    pg.pause(900)
    ok(pg.eval("document.body.classList.contains('doc-open')"), '[troca] Manual aberto durante a entrada continua aberto')
    fecha(br, pg, 'troca/manual')


def conexao(br, url):
    FICHAS = "__q.filter(x=>x.t==='character_sheets'&&/sheet_data/.test(x.cols)).length"
    pg = abre(br, url)
    pg.wait(LISTA, 15, 'lista')
    pg.eval(ABRE % 'camp-1')
    pg.wait("T3.syncStatus().state==='ok'", 15, 'sincronizado')
    pg.pause(2500)
    ok(pg.eval(FICHAS) == 1, '[conexao] fichas lidas uma vez na entrada', pg.eval("__q.map(x=>x.t+' '+x.cols)"))
    ok(pg.eval("__q.some(x=>x.t==='character_sheets'&&!/sheet_data/.test(x.cols))"), '[conexao] datas conferidas na primeira conexão')
    # queda e volta: relê tudo, como antes
    pg.eval("M6.dbSt='CHANNEL_ERROR';dispatchEvent(new CustomEvent('tulpa:sync'))")
    ok(pg.eval("T3.syncStatus().state") == 'reconnecting', '[conexao] queda percebida')
    pg.eval("(()=>{const s=__fake.db.character_sheets.find(x=>x.character_id==='ch-1');s.sheet_data.name='Helena Mudou'})()")
    pg.eval("M6.dbSt='SUBSCRIBED';dispatchEvent(new CustomEvent('tulpa:sync'))")
    pg.wait(FICHAS + ">=2&&/Helena Mudou/.test(document.getElementById('characterList').innerHTML)", 10, 'releitura completa depois da queda')
    ok(True, '[conexao] reconexão relê as fichas inteiras')
    fecha(br, pg, 'conexao')

    # algo mudou entre a leitura e a assinatura: a conferência acha e relê
    pg = abre(br, url)
    pg.wait(LISTA, 15, 'lista')
    pg.eval("""(()=>{const o=__fake.client.channel;__fake.client.channel=function(n,c){if(n==='tulpa-campaign-camp-1'&&!window.__mx){__mx=1;
      const s=__fake.db.character_sheets.find(x=>x.character_id==='ch-1');s.sheet_data.name='Helena no Vão';s.updated_at=new Date(Date.now()+5000).toISOString();
      __fake.db.campaign_runtime[0].combat_state={active:true,phase:'active',round:2,turnIndex:0,participants:[{characterId:'ch-1',name:'H'}],order:[{characterId:'ch-1',name:'H'}]}}
      return o.call(this,n,c)}})()""")
    pg.eval(ABRE % 'camp-1')
    pg.wait("/Helena no Vão/.test(document.getElementById('characterList').innerHTML)", 12, 'mudança do vão')
    ok(pg.eval("currentCampaign().combat.round") == 2, '[conexao] ficha e combate mudados no vão chegam sem F5')
    fecha(br, pg, 'conexao/vao')


def ficha(br, url):
    for papel in ('master', 'player'):
        pg = abre(br, url, papel)
        pg.wait(LISTA, 15, 'lista')
        pg.eval(ABRE % 'camp-1')
        pg.wait(HUB, 10, 'campanha')
        pg.pause(1500)
        n = pg.eval("document.querySelectorAll('.shell *').length")
        ok(n < 3000, '[ficha/%s] ficha não montada com o portal na frente' % papel, n)
        pg.eval("loadCharacter('ch-1')")
        pg.pause(500)
        d = pg.eval("({r:document.querySelectorAll('#tab-records *').length,s:document.querySelectorAll('#tab-skills *').length,n:document.querySelector('.shell').innerText.includes('Helena')||[...document.querySelectorAll('.shell input')].some(i=>/Helena/.test(i.value)),v:viewKey(),p:!!tulpaFichaPend})")
        ok(d['r'] > 300 and d['s'] > 100 and d['n'] and d['v'].startswith('sheet:') and not d['p'], '[ficha/%s] abre completa' % papel, d)
        fecha(br, pg, 'ficha/' + papel)
    # mostrar a ficha sem ter escolhido personagem (atalho do Perseus) ainda desenha
    pg = abre(br, url)
    pg.wait(LISTA, 15, 'lista')
    pg.pause(300)
    pg.eval("showApp()")
    ok(pg.eval("document.querySelectorAll('#tab-records *').length") > 300, '[ficha] mostrar a ficha desenha o que ficou pendente')
    fecha(br, pg, 'ficha/pend')


def parada(br, url):
    pg = abre(br, url)
    pg.wait(LISTA, 15, 'lista')
    pg.eval(ABRE % 'camp-1')
    pg.wait(HUB, 10, 'campanha')
    pg.eval("document.getElementById('openTable').click()")
    pg.wait("viewKey()==='hub:table'&&MAP7.cv&&MAP7.cv.width>100&&M6.live", 12, 'Mesa')
    pg.pause(3500)
    pg.eval("(()=>{__mu=[];new MutationObserver(l=>l.forEach(m=>__mu.push((m.target.id||m.target.className||m.target.nodeName)+' '+(m.attributeName||m.type)))).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true})})()")
    pg.pause(5000)
    mu = pg.eval("__mu")
    ruim = [m for m in mu if m.split(' ')[0] in ('tacAct', 'tacJoy', 'tacHint', 'masterPanel', 'drop-bar')]
    ok(not ruim, '[parada] Mesa quieta não regrava botões e barras', ruim[:8])
    print('   mutações em 5 s:', len(mu), sorted(set(mu))[:12])
    fecha(br, pg, 'parada')


DEMANDA = ('45-assets-simbolos', '24b-guia', '60p-manual', '60q-manual', '60u-manual', '60s-quadro', '60t-guia', '60zt-bancadas', '60v-image')
TEM = "[...document.scripts].some(s=>s.src.includes('js/%s'))"


def bloqueia(pg, *partes):
    pg.call('Network.enable')
    pg.call('Network.setBlockedURLs', {'urls': ['*%s*' % p for p in partes]})


def demanda(br, url):
    # Mestre: nada disso vem na abertura; a Bancada chega sozinha depois e aplica o que esperava
    pg = abre(br, url)
    pg.wait(LISTA, 15, 'lista')
    veio = [p for p in DEMANDA if pg.eval(TEM % p)]
    ok(not veio, '[demanda] nenhum pacote na abertura', veio)
    pg.eval("""__fake.db.campaign_rolls.push({id:'qr-1',campaign_id:'camp-1',roller_id:'u-p1',created_at:new Date().toISOString(),
      detail:{cmb:'quadroreq',req:'q-1',ops:[{k:'n',v:{id:'nt-1',t:'postit',x:40,y:40,w:180,h:120,d:{text:'Do jogador'},upd:Date.now()}}]}})""")
    pg.eval(ABRE % 'camp-1')
    pg.wait(HUB, 10, 'campanha')
    pg.wait("T3.bancadasX&&T3.quadro", 20, 'Bancada no aparelho do Mestre sem abrir a tela')
    ok(pg.eval(TEM % '60t-guia'), '[demanda] Mestre recebe também o Guia')
    ok(pg.eval("[...document.scripts].map(s=>s.src).filter(s=>/60s-quadro|60t-guia|60zt-banc/.test(s)).map(s=>s.match(/60[a-z]+/)[0]).join()") == '60s,60t,60zt', '[demanda] ordem do pacote')
    pg.wait("(()=>{const r=__fake.db.campaign_store.find(x=>x.key==='quadro');return r&&(r.value.done||[]).includes('qr-1')})()", 15, 'pedido que esperava foi aplicado')
    ok(True, '[demanda] pedido do jogador feito antes da carga é aplicado')

    # ficha: os rituais oficiais têm arte própria; o ritual sem arte pede os traços e troca o anel no lugar
    pg.eval("loadCharacter('ch-1')")
    pg.eval("document.querySelector('.navbtn[data-tab=\"records\"]').click()")
    pg.wait("document.querySelectorAll('#ritualCatalog .rsym').length>60", 10, 'símbolos do catálogo')
    ok(pg.eval("typeof RSYM32") == 'undefined' and pg.eval("!document.querySelector('svg[data-rs]')"), '[demanda] rituais oficiais desenhados sem baixar os traços antigos')
    pg.eval("(()=>{const o=T3.ritSym;RITUALS.push({id:'zz-1',name:'Ritual do Zelo',element:'Fé',desc:''});const d=document.createElement('div');d.id='zz';d.innerHTML=ritSym32('Ritual do Zelo','lg',{cls:'rs-pop'});document.body.append(d);window.__an=!!d.querySelector('svg[data-rs]')})()")
    ok(pg.eval("__an"), '[demanda] ritual sem arte começa com o anel')
    pg.wait("typeof RSYM32!=='undefined'&&!document.querySelector('svg[data-rs]')", 10, 'símbolos trocados')
    ok(pg.eval("document.querySelector('#zz .rs-mono').textContent==='Z'&&document.querySelector('#zz svg').classList.contains('rs-pop')"), '[demanda] traços chegam e tomam o lugar do anel', pg.eval("document.getElementById('zz').innerHTML"))

    # Manual e guia
    pg.eval("T3.manualOpen()")
    pg.wait("document.body.classList.contains('doc-open')&&T3.manualPdf&&T3.manualRec&&T3.manualGrim&&T3.manualGrim.state().pages>10", 20, 'Manual com Grimório')
    pg.eval("document.querySelector('#m31x,#man31 [aria-label^=Fechar]')?.click()")
    ok(not pg.eval(TEM % '24b-guia'), '[demanda] guia ainda não veio')
    pg.eval("T3.openGuide('new')")
    pg.wait("document.querySelectorAll('#gdList .gd-item').length>3", 10, 'guia')
    fecha(br, pg, 'demanda/mestre')

    # jogador: só ao abrir, e sem o Guia do Mestre
    pg = abre(br, url, 'player')
    pg.wait(LISTA, 15, 'lista')
    pg.eval(ABRE % 'camp-1')
    pg.wait(HUB, 10, 'campanha')
    pg.pause(5000)
    ok(not pg.eval(TEM % '60s-quadro'), '[demanda] jogador não baixa a Bancada à toa')
    bloqueia(pg, '60zt-bancadas')
    pg.eval("T3.bancada.open(undefined,'bancadas')")
    pg.wait("/Não foi possível carregar/.test(document.body.innerText)", 10, 'aviso de falha')
    ok(pg.eval("!document.body.classList.contains('banc-on')"), '[demanda] sem rede a tela não abre pela metade')
    bloqueia(pg)
    pg.eval("T3.bancada.open(undefined,'bancadas')")
    pg.wait("document.body.classList.contains('banc-on')&&T3.bancadasX.state().open", 10, 'segunda tentativa')
    ok(not pg.eval(TEM % '60t-guia'), '[demanda] jogador não recebe o Guia do Mestre')
    fecha(br, pg, 'demanda/jogador', ['60zt-bancadas', 'carregar'])


def recorte(br, url):
    pg = abre(br, url, 'player')
    pg.wait(LISTA, 15, 'lista')
    pg.eval(ABRE % 'camp-1')
    pg.wait(HUB, 10, 'campanha')
    pg.eval("""(()=>{const c=document.createElement('canvas');c.width=c.height=300;c.getContext('2d').fillRect(0,0,150,150);
      c.toBlob(b=>{window.__r='';imgSquare6(new File([b],'a.png',{type:'image/png'})).then(x=>__r=x,e=>__r='erro '+e.message)})})()""")
    pg.wait("[...document.querySelectorAll('button')].some(b=>/^Confirmar/.test(b.textContent.trim())&&b.getClientRects().length)", 10, 'recortador aberto')
    pg.pause(300)
    pg.eval("[...document.querySelectorAll('button')].filter(b=>/^Confirmar/.test(b.textContent.trim())&&b.getClientRects().length).pop().click()")
    pg.wait("__r", 10, 'imagem')
    ok(pg.eval("__r").startswith('data:image/'), '[recorte] primeiro uso baixa e devolve a imagem', pg.eval("__r.slice(0,80)"))
    ok(pg.eval("T3._imgSquare===imgSquare6&&T3._avLoad===avLoad"), '[recorte] funções definitivas no lugar')
    fecha(br, pg, 'recorte')


PARTES = [painel, troca, conexao, ficha, parada, demanda, recorte]


def main():
    srv, br = Server(), Browser()
    try:
        for f in PARTES:
            if SO and f.__name__ not in SO.split(','):
                continue
            print('== ' + f.__name__)
            try:
                f(br, srv.url)
            except Exception as e:
                traceback.print_exc()
                ok(False, '[%s] interrompida' % f.__name__, repr(e)[:300])
    finally:
        br.close()
        srv.close()
    print('\n%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    for f in FALHAS:
        print(' ✗', f)
    sys.exit(1 if FALHAS else 0)


if __name__ == '__main__':
    main()
