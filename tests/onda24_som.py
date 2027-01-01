"""Testes da Onda 24: motor de som por arquivos (js/60zzz-som.js), folhas e laços de assets/som,
trilha gravada da Mesa, da Vila e do Arcade e pré-render dos temas. Edge headless, Supabase falso.

    python onda24_som.py [--so carga|banco|fx|mesa|vila|arcade|reserva]
Mede (nível, silêncio, emenda); não diz se o som agrada: isso só ouvindo."""
import json, os, re, sys, time, traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import REPO, Server, Browser, Falha, abrir_app  # noqa: E402

FALHAS, TOTAL = [], [0]
SOM = os.path.join(REPO, 'assets', 'som')
REQ = "performance.getEntriesByType('resource').map(r=>r.name).filter(n=>/assets\\/som\\//.test(n)).map(n=>n.split('/').pop())"
AN = """(()=>{actx();window.__an=A5.ctx.createAnalyser();__an.fftSize=2048;A5.out.connect(__an);
  window.__pico=async(ms=700)=>{let m=0;const t=performance.now();while(performance.now()-t<ms){const d=new Float32Array(2048);__an.getFloatTimeDomainData(d);for(const v of d)m=Math.max(m,Math.abs(v));await new Promise(r=>setTimeout(r,16))}return m};
  window.__rms=async(ms=1500)=>{let s=0,n=0;const t=performance.now();while(performance.now()-t<ms){const d=new Float32Array(2048);__an.getFloatTimeDomainData(d);for(const v of d){s+=v*v;n++}await new Promise(r=>setTimeout(r,43))}return Math.sqrt(s/n)}})()"""


def ok(cond, nome, det=''):
    TOTAL[0] += 1
    if not cond:
        FALHAS.append('%s %s' % (nome, det)); print('   x', nome, str(det)[:500], flush=True)
    return bool(cond)


def espera(pg, js, nome, t=12):
    try:
        pg.wait(js, t, nome); return ok(True, nome)
    except Falha as e:
        return ok(False, nome, e)


def nova(br, url, **k):
    pg = br.page(); abrir_app(pg, url, **k); return pg


def fecha(br, pg, parte):
    ok(not pg.errors, '[%s] sem erro no console' % parte, pg.errors[:4])


def folhas(pg, *ns):
    pg.eval("T3.som.pre(%s)" % ','.join(json.dumps(n) for n in ns))
    return espera(pg, "%s.every(n=>T3.som.estado().folhas.includes(n))" % json.dumps(ns), 'folhas %s' % (ns,), 20)


def mapa_disco():
    js = open(os.path.join(REPO, 'js', '60zzz-som.js'), encoding='utf-8').read()
    n = re.search(r"mapa\.[0-9a-f]{8}\.json", js)[0]
    return js, json.load(open(os.path.join(SOM, n), encoding='utf-8'))


def carga(br, url):
    pg = br.page(); pg.viewport(1440, 900, False)
    pg.init_script("window.__FAKE_ROLE='master'"); pg.goto(url)
    pg.wait("document.querySelector('#campaignList [data-campaign]')", 15, 'lista de campanhas')
    pg.eval("tulpaFx('click');tulpaFx('confirm')"); pg.pause(1500)
    ok(pg.eval(REQ) == [], '[carga] nada de assets/som na abertura do portal, nem com som tocando', pg.eval(REQ))
    ok(not pg.eval("T3.som.estado().mapa"), '[carga] mapa não carregado no portal')
    pg.eval("document.querySelector('#campaignList [data-campaign]').click()")
    pg.wait("typeof camp3==='function'&&camp3()&&M6.live", 12, 'campanha')
    pg.eval("fx5('confirm')")
    espera(pg, "T3.som.estado().folhas.includes('nucleo')", '[carga] o primeiro som na campanha traz mapa e núcleo')
    r = pg.eval(REQ)
    ok(not any(x.startswith(('arcade', 'vila', 'armas', 'cena', 'ritual', 'casa', 'l-')) for x in r), '[carga] só o mapa, o núcleo e no máximo a folha da mesa', r)
    pg.eval("prefs.sound='off'")
    n = pg.eval("T3.som.estado().tocados"); pg.eval("fx5('confirm');fx5('error')")
    ok(pg.eval("T3.som.estado().tocados") == n, '[carga] som desligado não toca nem baixa')
    fecha(br, pg, 'carga')


def banco(br, url):
    js, m = mapa_disco()
    for n in list(m['folhas'].values()) + [l[0] for l in m['lacos'].values()]:
        for x in ('.webm', '.m4a'):
            ok(os.path.exists(os.path.join(SOM, n + x)), '[banco] arquivo existe', n + x)
    ok(len(m['sons']) == 122 and len(m['lacos']) == 15, '[banco] 122 sons e 15 laços', (len(m['sons']), len(m['lacos'])))
    usados = set(re.findall(r"'((?:ui|jg|vl|cs|ritual|dado|tiro|sfx)_[a-z_]+)'", js)) | {v for t in m['troca'].values() for v in t.values()}
    ok(not [u for u in usados if u not in m['sons'] and not u.startswith('sfx_')], '[banco] todo nome usado existe', [u for u in usados if u not in m['sons']])
    pg = nova(br, url); pg.eval(AN)
    pg.eval("fx5('confirm')"); espera(pg, "T3.som.estado().mapa", '[banco] mapa')
    folhas(pg, *m['folhas'])
    ok(pg.eval("Object.values(T3.som.estado().off).every(o=>Math.abs(o)<.06)"), '[banco] atraso do codec corrigido', pg.eval("T3.som.estado().off"))
    # cada fatia: tem som, não estoura e a borda do recorte é silenciosa
    r = pg.eval("""(async()=>{const m=%s,c=new OfflineAudioContext(1,48000,48000),ruim=[];
      for(const n in m.folhas){const b=await c.decodeAudioData(await(await fetch('assets/som/'+m.folhas[n]+'.webm')).arrayBuffer()),d=b.getChannelData(0),sr=b.sampleRate;
        let p=0,k=0;for(let i=0;i<sr*.25;i++)if(Math.abs(d[i])>p){p=Math.abs(d[i]);k=i}const off=k/sr-.05;
        for(const id in m.sons){const s=m.sons[id];if(s.f!==n)continue;s.t.forEach(([i,du],v)=>{const a=Math.round((i+off)*sr),z=Math.round((i+off+du)*sr);let x=0;for(let q=a;q<z;q++)x=Math.max(x,Math.abs(d[q]));
          let ant=0;if(!s.l)for(let q=a-Math.round(.03*sr);q<a-Math.round(.006*sr);q++)ant=Math.max(ant,Math.abs(d[q]));if(x<.35||x>1.05||ant>.05)ruim.push([id,v,+x.toFixed(2),+ant.toFixed(3)])})}}
      return ruim})()""" % json.dumps(m))
    ok(r == [], '[banco] toda fatia com nível e recorte certos', r)
    fecha(br, pg, 'banco')


def fx(br, url):
    pg = nova(br, url); pg.eval(AN)
    pg.eval("fx5('confirm')"); espera(pg, "T3.som.estado().mapa", '[fx] mapa')
    folhas(pg, 'nucleo', 'mesa', 'armas', 'cena', 'arcade', 'vila', 'ritual', 'casa')
    for nome, quer in (('dice', 'dado_mesa'), ('crit', 'dado_critico'), ('error', 'ui_erro'), ('perigo', 'ui_perigo'), ('dead', 'morte'), ('doorOpen', 'porta_madeira'), ('granada', 'explosao'), ('burn', 'garrafa_fogo'), ('success', 'ui_confirma'), ('jg_pulo', 'jg_pulo'), ('sfx_trovao', 'trovao')):
        pg.pause(60); pg.eval("fx5(%s)" % json.dumps(nome))
        ok(pg.eval("T3.som.estado().ultimo") == quer, '[fx] %s toca %s' % (nome, quer), pg.eval("T3.som.estado().ultimo"))
    for el, n in (('Fé', 1), ('Verdade', 1), ('Pofenia', 2), ('Metáfora', 2)):
        pg.pause(80); a = pg.eval("T3.som.estado().tocados"); pg.eval("fx5('cast',%s)" % json.dumps(el))
        ok(pg.eval("T3.som.estado().tocados") - a == n, '[fx] ritual de %s: %d som(ns)' % (el, n))
    pg.pause(3000)
    nv = {}
    for i in ('ui_toque', 'dado_mesa', 'tiro_fuzil', 'ritual_fe', 'morte'):
        nv[i] = pg.eval("(async()=>{const p=__pico(900);T3.som.play(%s);return p})()" % json.dumps(i)); pg.pause(900)
    print('   picos em A5.out:', {k: round(v, 3) for k, v in nv.items()})
    ok(all(.01 < v < 1 for v in nv.values()) and nv['tiro_fuzil'] > nv['ui_toque'] * 2, '[fx] sons soam na hierarquia certa', nv)
    ok(pg.eval("(()=>{for(let i=0;i<60;i++)T3.som.ids().forEach((id,k)=>{if(k%60===i)T3.som.play(id)});return T3.som.estado().vozes})()") <= 20, '[fx] nunca mais de 20 vozes')
    ok(pg.eval("T3.somTem('jg_pulo')&&!T3.somTem('nao_existe')"), '[fx] T3.somTem')
    # os sons largos tocam meio e lado: os dois canais saem diferentes e a soma continua inteira
    r = pg.eval("""(async()=>{const s=A5.ctx.createChannelSplitter(2),a=A5.ctx.createAnalyser(),b=A5.ctx.createAnalyser();a.fftSize=b.fftSize=2048;A5.out.connect(s);s.connect(a,0);s.connect(b,1);await new Promise(r=>setTimeout(r,4500));T3.som.play('jg_vitoria');let d=0,m=0;
      for(let i=0;i<25;i++){await new Promise(r=>setTimeout(r,60));const x=new Float32Array(2048),y=new Float32Array(2048);a.getFloatTimeDomainData(x);b.getFloatTimeDomainData(y);for(let k=0;k<2048;k++){d=Math.max(d,Math.abs(x[k]-y[k]));m=Math.max(m,Math.abs(x[k]+y[k]))}}return[d,m]})()""")
    ok(r[0] > .02 and r[1] > r[0], '[fx] som largo sai em estéreo', r)
    # Casa de Apostas: o mesmo pedido muda conforme o jogo
    pg.eval("T3.som.casa('spin',0,'roulette')"); ok(pg.eval("T3.som.estado().ultimo") == 'cs_giro', '[fx] roleta tem a bola correndo')
    pg.eval("T3.som.casa('win')"); ok(pg.eval("T3.som.estado().ultimo") == 'cs_premio', '[fx] prêmio da Casa')
    # som de arma pela linha do ataque; dano de Lucidez
    pg.pause(300)
    pg.eval("processRow({id:'x1',created_at:new Date().toISOString(),roller_id:'z',detail:{cmb:'atk',aid:'a1',weapon:{name:'Espingarda',cat:'À distância',skill:'Armas de Disparo'},targets:[]}},true)")
    ok(pg.eval("T3.som.estado().ultimo") == 'tiro_escopeta', '[fx] o tiro soa pela arma', pg.eval("T3.som.estado().ultimo"))
    pg.eval("(()=>{const d=JSON.parse(JSON.stringify(camp3().characters[0].data));d.lucidity=10;E.applyLucidityDamage(d,2,{ignoreShield:true})})()")
    ok(pg.eval("T3.som.estado().ultimo") in ('lucidez_cai', 'sussurro'), '[fx] perder Lucidez tem som', pg.eval("T3.som.estado().ultimo"))
    fecha(br, pg, 'fx')


def mesa(br, url):
    pg = nova(br, url); pg.eval(AN)
    pg.eval("prefs.musicVol=0;playAmbient6('noir')"); pg.pause(1200)
    ok(not any(x.startswith('l-') for x in pg.eval(REQ)), '[mesa] volume zero não baixa laço', pg.eval(REQ))
    pg.eval("setVol6(60)"); pg.pause(200); viva = pg.eval("__rms(900)")
    espera(pg, "T3.ambient.state().laco", '[mesa] o ambiente troca para o laço gravado', 20)
    ok(pg.eval("T3.ambient.state().id") == 'noir', '[mesa] a cena continua a mesma'); pg.pause(2200); lv = pg.eval("__rms(2500)")
    print('   ambiente noir: síntese %.4f, laço %.4f' % (viva, lv)); ok(.005 < lv < .3, '[mesa] o laço soa', lv)
    pg.eval("playAmbient6('rain')"); pg.pause(300); ok(pg.eval("!T3.ambient.state().laco&&T3.ambient.state().id==='rain'"), '[mesa] chuva continua sintetizada')
    pg.eval("stopMusic6()"); pg.pause(1500); ok(pg.eval("__pico(300)") < .003, '[mesa] parar cala tudo', pg.eval("__pico(200)"))
    pg.eval("setState6({pause:{on:true,since:Date.now()}})")
    espera(pg, "T3.som.estado().espera", '[mesa] Intervalo: a Trégua entra no lugar da caixinha', 20)
    ok(pg.eval("!!MU6.synth&&!T3.ambient.state().id"), '[mesa] MU6.synth continua marcado')
    pg.eval("setState6({pause:{on:false}})"); pg.pause(300)
    ok(pg.eval("!T3.som.estado().espera&&!MU6.synth"), '[mesa] fim do Intervalo solta a espera')
    fecha(br, pg, 'mesa')


def vila(br, url):
    pg = nova(br, url, ls={'tulpa_vila_hora': 'noite'}); pg.eval(AN)
    pg.eval("T3.vilaOpen()"); espera(pg, "T3.ost&&T3.ost.state().id==='vila'", '[vila] trilha começa', 25)
    espera(pg, "T3.ost.state().clima==='praca_noite'", '[vila] praça à noite', 20)
    pg.eval("localStorage.setItem('tulpa_vila_hora','manha')"); espera(pg, "T3.ost.state().clima==='praca_dia'", '[vila] a hora muda o trecho sem sair da cena', 20)
    pg.pause(2500); v = pg.eval("__rms(2500)"); print('   praça: rms %.4f' % v); ok(.005 < v < .4, '[vila] soa', v)
    ok(len(pg.eval("T3.som.estado().trilhas")) <= 2, '[vila] no máximo dois laços na memória')
    pg.eval("T3.vila.close()"); espera(pg, "!T3.ost.state().timer&&!T3.ost.state().id", '[vila] sair solta tudo', 6)
    pg.pause(900); ok(pg.eval("__pico(300)") < .003, '[vila] silêncio depois de sair')
    fecha(br, pg, 'vila')


def arcade(br, url):
    pg = nova(br, url); pg.eval(AN)
    pg.eval("T3.mgOpen()"); espera(pg, "T3.ost&&T3.ost.state().timer", '[arcade] aberto', 25)
    pg.eval("(()=>{window.__q='';window.__w=T3.ost.sync;T3.ost.prefs();})()")
    # o relógio do Arcade repõe o tema da tela: aqui o alvo é trocado para medir cada fonte
    pg.eval("T3.ost.play('hub')"); espera(pg, "T3.ost.state().clima==='salao'", '[arcade] balcão usa o laço do Salão', 20)
    r = pg.eval("""(async()=>{const o={};for(const id of['salto','volley','eco']){const t=performance.now(),l=await T3.ost.preRender(id);let p=0,s=0;const d=l.buf.getChannelData(0),e=l.buf.getChannelData(1);let dif=0;for(let i=0;i<d.length;i++){p=Math.max(p,Math.abs(d[i]));s+=d[i]*d[i];dif+=Math.abs(d[i]-e[i])}
      const n=d.length,sal=Math.abs(d[0]-d[n-1]);o[id]={ms:Math.round(performance.now()-t),dur:+l.dur.toFixed(1),pico:+p.toFixed(3),rms:+Math.sqrt(s/n).toFixed(4),est:dif/n>1e-4,salto:+sal.toFixed(4)}}return o})()""", 50)
    print('   pré-render:', r)
    ok(all(x['est'] and .02 < x['rms'] and x['pico'] < 2 and x['salto'] < .15 for x in r.values()), '[arcade] pré-render estéreo, com nível e volta sem salto', r)
    # nível: laço x tema ao vivo do mesmo jogo, pela cadeia real
    n = pg.eval("""(async()=>{const m=await T3.som.mapa(),o={};for(const [j,c] of[['corrida','velocidade'],['sudoku','calmo'],['doom','horror'],['uno','taverna'],['rinha','chefe']]){
      const r=async f=>{const c=new OfflineAudioContext(2,32000*12,32000),k=T3.ost.chain(c,c.destination,.7);f(c,k.input);const d=(await c.startRendering()).getChannelData(0);let s=0;for(let i=32000;i<d.length;i++)s+=d[i]*d[i];return 10*Math.log10(s/(d.length-32000))};
      const l=await T3.som.trilha(c),v=await r((x,i)=>T3.ost.schedule(x,i,j,12)),g=await r((x,i)=>{const q=x.createBufferSource(),a=x.createGain();q.buffer=l.buf;a.gain.value=T3.ost.LG;q.connect(a);a.connect(i);q.start(0,5)});o[j]=[+v.toFixed(1),+g.toFixed(1)]}return o})()""", 60)
    print('   dBFS rms [ao vivo, laço]:', n); med = sum(b - a for a, b in n.values()) / len(n)
    ok(abs(med) < 4, '[arcade] laços na altura dos temas ao vivo', round(med, 1))
    pg.eval("T3.ost.trace(true)"); ok(pg.eval("(T3.ost.play('corrida'),T3.ost.state().fonte)") == 'vivo', '[arcade] o registro de passos força o modo ao vivo')
    pg.eval("T3.ost.trace(false);mgClose()"); espera(pg, "!T3.ost.state().timer", '[arcade] fechar solta o relógio', 6)
    fecha(br, pg, 'arcade')


def reserva(br, url):
    pg = br.page()
    # registrado por fora: o abrir_app troca os scripts que o init_script guarda
    pg.call('Page.addScriptToEvaluateOnNewDocument', {'source': "(()=>{const f=window.fetch;window.fetch=function(u){if(/assets\\/som/.test(String(u&&u.url||u)))return Promise.reject(new TypeError('Failed to fetch'));return f.apply(this,arguments)}})()"})
    abrir_app(pg, url); pg.eval(AN)
    pg.eval("fx5('confirm')"); pg.pause(600)
    p = pg.eval("(async()=>{const p=__pico(1000);fx5('error');return p})()")
    ok(p > .01, '[reserva] sem os arquivos, a síntese antiga toca', p)
    ok(not pg.eval("T3.som.estado().mapa"), '[reserva] mapa ausente não quebra')
    ok(pg.eval("T3.somTem('jg_pulo')") is False, '[reserva] somTem é falso')
    pg.eval("playAmbient6('terror')"); pg.pause(900); ok(pg.eval("T3.ambient.state().id==='terror'&&!T3.ambient.state().laco"), '[reserva] ambiente sintetizado')
    fecha(br, pg, 'reserva')


PARTES = {'carga': carga, 'banco': banco, 'fx': fx, 'mesa': mesa, 'vila': vila, 'arcade': arcade, 'reserva': reserva}
if __name__ == '__main__':
    so = sys.argv[sys.argv.index('--so') + 1].split(',') if '--so' in sys.argv else list(PARTES)
    srv = Server()
    for n in so:
        t = time.time(); br = Browser(('--autoplay-policy=no-user-gesture-required',)); print('==', n, flush=True)
        try:
            PARTES[n](br, srv.url)
        except Exception as e:
            ok(False, '[%s] exceção' % n, repr(e)); traceback.print_exc()
        finally:
            br.close()
        print('   %.0f s' % (time.time() - t), flush=True)
    srv.close()
    print('\n%d verificações, %d falhas' % (TOTAL[0], len(FALHAS)))
    sys.exit(1 if FALHAS else 0)
