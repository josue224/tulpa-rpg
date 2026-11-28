"""Ajuda "?" só pelo teclado: foco mostra, Enter fixa e leva ao texto, Tab sai, Esc devolve o foco.
Também passar o mouse (mostra sem clicar)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tulpa_cdp import *

srv, br = Server(), Browser()
falhas = 0


def ok(c, nome, det=''):
    global falhas
    falhas += 0 if c else 1
    print(('  ok ' if c else '  X  ') + nome + ('' if c else '  ' + str(det)))


try:
    pg = br.page()
    abrir_app(pg, srv.url, 'player', 1440, 900)
    pg.eval("loadCharacter('ch-1')")
    pg.wait("document.querySelector('#sheetHead60 .aj-btn')", 5)
    pg.pause(300)
    tab = lambda mod=0: pg.key('Tab', 'Tab', 9, mod)
    enter = lambda: pg.key('Enter', 'Enter', 13, 0, '\r')
    est = lambda: pg.eval("(()=>{const p=document.getElementById('ajPop'),a=document.activeElement;return {aberta:!!p&&!p.hidden,foco:a.id||a.className||a.tagName,aj:a.dataset?a.dataset.aj||'':''}})()")
    pg.eval("document.getElementById('shDef60').focus()")
    tab(); pg.pause(100); e = est()
    ok(e['aj'] == 'ficha' and e['aberta'], 'foco pelo teclado mostra a ajuda', e)
    ok(pg.eval("getComputedStyle(document.activeElement).outlineStyle") != 'none', 'anel de foco visível')
    enter(); pg.pause(100); e = est()
    ok(e['foco'] == 'ajPop' and e['aberta'], 'Enter fixa e leva o foco ao texto', e)
    pg.key('Escape', 'Escape', 27); pg.pause(100); e = est()
    ok(not e['aberta'] and e['aj'] == 'ficha', 'Esc fecha e devolve o foco ao "?"', e)
    enter(); pg.pause(100); tab(); pg.pause(60); tab(); pg.pause(100); e = est()
    ok(not e['aberta'] and e['aj'] != 'ficha' and e['foco'] != 'BODY', 'Tab sai da caixa, fecha e segue a ordem', e)
    pg.eval("document.activeElement.blur()")
    p = pg.eval("(()=>{const b=document.querySelector('#sheetHead60 .aj-btn').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()")
    pg.hover(5, 600); pg.hover(*p); pg.pause(450)
    ok(est()['aberta'], 'passar o mouse mostra')
    pg.hover(900, 700); pg.pause(450)
    ok(not est()['aberta'], 'tirar o mouse esconde')
    ok(not pg.errors, 'sem erros de console', pg.errors[:4])
finally:
    br.close(); srv.close()
print('falhas:', falhas)
sys.exit(1 if falhas else 0)
