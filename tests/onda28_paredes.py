"""Paredes e portas automáticas (js/60zzz-paredes-auto.js): mapa sintético, prévia, aplicar, desfazer, sala e IA fora do ar."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import Server, Browser, abrir_app

FALHAS = []


def ok(cond, nome, det=''):
    print(('ok    ' if cond else 'FALHA ') + nome + ('' if cond else '  ' + str(det)))
    if not cond:
        FALHAS.append(nome)


# dois cômodos lado a lado com uma porta entre eles e uma mesa solta no meio de um
MAPA = """new Promise(res=>{const c=document.createElement('canvas');c.width=1400;c.height=1050;const x=c.getContext('2d');
x.fillStyle='#6a4630';x.fillRect(0,0,1400,1050);
const parede=(a,b,w,h)=>{x.fillStyle='#000';x.fillRect(a-6,b-6,w+12,h+12)};
const miolo=(a,b,w,h)=>{x.fillStyle='#57534f';x.fillRect(a,b,w,h)};
const R=[[200,200,1000,28],[200,800,1000,28],[200,200,28,628],[1172,200,28,628],[690,200,28,250],[690,560,28,268]];
R.forEach(r=>parede(...r));R.forEach(r=>miolo(...r));
x.fillStyle='#000';x.fillRect(360,460,150,90);x.fillStyle='#8a5a2a';x.fillRect(366,466,138,78);
const i=new Image();i.onload=()=>{M6.state.map={key:'map:teste',w:1400,h:1050,name:'teste'};MAP7.imgKey='map:teste';MAP7.img=i;MAP7.tool='edit';mapTools7();mapDraw7();res(1)};i.src=c.toDataURL()})"""

srv = Server()
br = Browser()
try:
    for w, h, mob in ((1440, 900, False), (390, 844, True)):
        pg = br.page()
        abrir_app(pg, srv.url, 'master', w, h, mob)
        pg.eval("(()=>{const b=document.querySelector('#appRail60 [data-id=\"mesa\"]')||document.querySelector('#appMore60 [data-mid=\"mesa\"]');b.click();return 1})()")
        pg.wait("viewKey()==='hub:table'&&M6.live&&MAP7.cv", 15, 'mesa')
        pg.eval(MAPA)
        pg.eval("tacTool10('e:detect')")
        pg.frames(3)
        r = pg.eval("""(()=>{const p=document.querySelector('#paredesAuto'),b=p&&p.getBoundingClientRect();
          return {txt:p&&p.querySelector('.pa-n').textContent,esq:b&&b.left,dir:b&&b.right,sw:document.documentElement.scrollWidth}})()""")
        ok(r['txt'] and ' 1 porta' in r['txt'], '%d: prévia acha as paredes e a porta' % w, r)
        ok(r['esq'] >= 0 and r['dir'] <= w and r['sw'] <= w, '%d: painel cabe na tela' % w, r)
        r = pg.eval("""(()=>{document.querySelector('[data-pa=ok]').click();const g=geo10(),d=g.walls.filter(q=>q.door);
          const mesa=g.walls.filter(q=>q.a[0]>300&&q.a[0]<560&&q.a[1]>420&&q.a[1]<600).length;
          const porta=d[0]&&[(d[0].a[0]+d[0].b[0])/2,(d[0].a[1]+d[0].b[1])/2];geoUndo10();
          return {n:g.walls.length,portas:d.length,porta,mesa,depois:geo10().walls.length}})()""")
        ok(r['n'] >= 7 and r['portas'] == 1 and abs(r['porta'][0] - 704) < 25 and abs(r['porta'][1] - 505) < 40, '%d: aplica paredes e a porta no lugar' % w, r)
        ok(r['mesa'] == 0, '%d: móvel solto não vira parede' % w, r)
        ok(r['depois'] == 0, '%d: Desfazer tira tudo' % w, r)
        r = pg.eval("""(()=>{tacTool10('e:autoroom');editDown10({button:0},{wx:450,wy:350,v:mapView7()});const g=geo10();
          const xs=g.rooms[0]?g.rooms[0].pts.map(p=>p[0]):[];return {salas:g.rooms.length,paredes:g.walls.length,min:Math.min(...xs),max:Math.max(...xs)}})()""")
        ok(r['salas'] == 1 and r['paredes'] >= 4 and r['min'] < 260 and 650 < r['max'] < 730, '%d: sala automática contorna só o cômodo clicado' % w, r)
        r = pg.eval("""(async()=>{geoUndo10();tacTool10('e:detect');const n=document.querySelector('.pa-n').textContent;
          document.querySelector('[data-pa=ai]').click();await new Promise(r=>setTimeout(r,400));
          const igual=document.querySelector('.pa-n').textContent===n,livre=!document.querySelector('[data-pa=ai]').disabled;
          tacTool10('e:done');await new Promise(r=>setTimeout(r,200));return {igual,livre,fechou:!document.querySelector('#paredesAuto')}})()""")
        ok(r['igual'] and r['livre'] and r['fechou'], '%d: IA fora do ar não estraga a prévia e Concluir fecha o painel' % w, r)
        r = pg.eval("""(()=>{MAP7.tool='edit';TAC10.edit='wall';TAC10.snap=true;TAC10.chain=null;geoSet10({walls:[],rooms:[]});
          const v=mapView7(),c=mapCfg7(),x0=c.ox+c.cell*3.17,y0=c.oy+c.cell*2.31;
          const clk=(wx,wy,m={})=>editDown10({button:0,...m},{wx,wy,v,sx:wx*v.s,sy:wy*v.s});
          clk(x0,y0,{altKey:true});clk(x0+c.cell*.3,y0+c.cell*3);const reta=geo10().walls[0];
          clk(x0+c.cell*2,y0+c.cell*5,{shiftKey:true});const forc=geo10().walls[1];
          clk(x0+c.cell*3.37,y0+c.cell*6.13,{altKey:true});const livre=geo10().walls[2];
          return {reta:[reta.a,reta.b],forc:[forc.a,forc.b],livre:livre.b,quer:[Math.round((x0+c.cell*3.37)*10)/10,Math.round((y0+c.cell*6.13)*10)/10]}})()""")
        ok(r['reta'][0][0] == r['reta'][1][0], '%d: trecho quase reto sai reto a partir de ponto fora da grade' % w, r)
        ok(r['forc'][0][0] == r['forc'][1][0] or r['forc'][0][1] == r['forc'][1][1], '%d: Shift força reto' % w, r)
        ok(r['livre'] == r['quer'], '%d: Alt desenha sem encaixe' % w, r)
        r = pg.eval("""(()=>{tacTool10('e:adjust');TAC10.chain=null;const v=mapView7(),g=geo10(),p=g.walls[0].b;
          const ev=(wx,wy)=>({wx,wy,v,sx:wx*v.s,sy:wy*v.s});
          editDown10({button:0},ev(p[0],p[1]));MAP7.drag.ext.move(ev(p[0]+80,p[1]+37),{altKey:true});MAP7.drag.ext.up();MAP7.drag=null;
          const n=geo10();mapDraw7();const res={a:n.walls[0].b,b:n.walls[1].a,de:p};geoUndo10();res.volta=geo10().walls[0].b;return res})()""")
        ok(r['a'] == r['b'] and abs(r['a'][0] - r['de'][0] - 80) < 1 and r['volta'] == r['de'], '%d: Ajustar move a ponta com o que está preso e o Desfazer volta' % w, r)
        pg.frames(3)
        ok(not pg.errors, '%d: sem erro no console' % w, pg.errors[:5])
finally:
    br.close()
    srv.close()
print('\n%d falha(s)' % len(FALHAS))
sys.exit(1 if FALHAS else 0)
