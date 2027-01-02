"""Chama & Abismo -> assets/chama/som/*.webm + .m4a   (síntese própria)

    python tools/chama/audio.py
Depois de mudar um som: python tools/estudio/versao.py chama js/60s-arcade-lote9.js
"""
import os, sys, tempfile
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from som import SR, RNG, t, env, sweep, filtro, ruido, reverb, pos, hz, pente, corda, grava_wav, codifica  # noqa: E402

SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'chama', 'som')


def norm(x, pico):
    return x / (np.abs(x).max() + 1e-9) * pico


def curva(d, pontos):
    xs, ys = zip(*pontos)
    return np.interp(t(d), xs, ys)


def sino(f, d, dec=6, parc=((1, 1), (2.76, .35), (5.4, .15))):
    x = t(d)
    return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-dec * m ** .5 * x) for m, a in parc if f * m < SR / 2.2) * env(len(x), .002, .03)


def bolha(f, d=.07):
    return np.sin(sweep(f, f * 2.4, d)) * np.sin(np.pi * t(d) / d) ** 1.4


def pulo_chama():
    d = .26
    sopro = ruido(d, 300, 2600) * curva(d, ((0, 0), (.03, 1), (.26, 0)))
    tom = np.sin(sweep(230, 560, d)) * curva(d, ((0, 0), (.01, 1), (.2, 0), (.26, 0)))
    y = norm(sopro, .7) + tom * .45
    for _ in range(14):
        pos(y, ruido(.004, 2500) * RNG.uniform(.2, .7), RNG.uniform(0, .2), 1, False)
    return norm(y, .6)


def pulo_abismo():
    d = .3
    tom = np.sin(sweep(150, 430, d)) * curva(d, ((0, 0), (.012, 1), (.3, 0)))
    y = tom * .8
    pos(y, bolha(520), .05, .5, False)
    pos(y, bolha(780, .05), .13, .35, False)
    return norm(reverb(y, .5, .25, 3000), .6)


def pousa():
    y = ruido(.12, 60, 500) * np.exp(-34 * t(.12))
    return norm(y, .45)


def gema(agudo):
    y = np.zeros(int(.7 * SR))
    base = 988 if agudo else 1319
    pos(y, sino(base, .45, 7), 0, 1, False)
    pos(y, sino(base * 1.5, .5, 7), .075, .9, False)
    pos(y, sino(base * 2, .4, 9), .15, .5, False)
    return norm(reverb(y, .9, .28, 7000), .55)


def alavanca():
    y = np.zeros(int(.4 * SR))
    for em, f, g in ((0, 900, .6), (.05, 620, .5), (.13, 240, 1)):
        pos(y, (sino(f, .16, 22, ((1, 1), (2.3, .6), (3.9, .4))) + ruido(.16, 800, 4000) * np.exp(-90 * t(.16))), em, g, False)
    return norm(reverb(y, .6, .2, 4000), .65)


def botao():
    y = np.zeros(int(.25 * SR))
    pos(y, np.sin(sweep(420, 180, .09)) * env(int(.09 * SR), .002, .05), 0, 1, False)
    pos(y, ruido(.03, 500, 3000) * np.exp(-160 * t(.03)), 0, .8, False)
    pos(y, sino(1175, .16, 18), .06, .35, False)
    return norm(y, .55)


def portao():
    d = .75
    pedra = ruido(d, 40, 420) * curva(d, ((0, 0), (.05, 1), (.55, .8), (.75, 0))) * (1 + .6 * np.sin(2 * np.pi * 23 * t(d)))
    y = norm(pedra, .8)
    for i in range(9):
        pos(y, sino(RNG.uniform(700, 1100), .06, 40, ((1, 1), (2.6, .7))), .05 + i * .062, .18, False)
    pos(y, ruido(.14, 50, 700) * np.exp(-30 * t(.14)), .58, 1.1, False)
    return norm(reverb(y, .9, .22, 2500), .7)


def porta():
    y = np.zeros(int(1.3 * SR))
    for i, n in enumerate(('E4', 'B4', 'E5', 'G#5')):
        pos(y, corda(n, 1.0 - i * .1, .25), .04 * i, .5, False)
        pos(y, sino(hz(n) * 2, .5, 8), .08 + .07 * i, .22, False)
    return norm(reverb(y, 1.6, .38, 5000), .5)


def morte_fogo():
    d = .9
    chia = ruido(d, 1800, 9000) * curva(d, ((0, 0), (.02, 1), (.25, .5), (.9, 0)))
    tom = np.sin(sweep(520, 90, d)) * curva(d, ((0, 0), (.02, .7), (.5, .2), (.9, 0)))
    y = norm(chia, .7) + tom * .4
    for _ in range(40):
        pos(y, ruido(.006, 2000) * RNG.uniform(.2, .8), RNG.uniform(0, .6), 1, False)
    return norm(reverb(y, .8, .2, 6000), .65)


def morte_agua():
    d = .9
    tchibum = ruido(d, 200, 2400) * curva(d, ((0, 0), (.015, 1), (.18, .35), (.9, 0)))
    y = norm(tchibum, .8) + np.pad(np.sin(sweep(300, 60, .3)) * env(int(.3 * SR), .004, .2), (0, int(.6 * SR)))[:len(tchibum)] * .6
    for i in range(12):
        pos(y, bolha(RNG.uniform(340, 900), RNG.uniform(.04, .09)), .18 + i * .05, .5 * (1 - i / 14), False)
    return norm(reverb(y, 1.0, .3, 3500), .68)


def morte_lodo():
    y = np.zeros(int(1.0 * SR))
    for i in range(14):
        pos(y, bolha(RNG.uniform(90, 260), RNG.uniform(.09, .16)), i * .055, 1 - i / 18, False)
    y += np.pad(np.sin(sweep(190, 45, .8)) * env(int(.8 * SR), .02, .3), (0, int(.2 * SR))) * .5
    y += np.pad(ruido(.5, 100, 700) * np.exp(-7 * t(.5)), (0, int(.5 * SR))) * .25
    return norm(reverb(y, .7, .2, 1800), .68)


def vitoria():
    y = np.zeros(int(2.4 * SR))
    for i, n in enumerate(('A4', 'C#5', 'E5', 'A5', 'E5', 'A5')):
        pos(y, sino(hz(n), .8, 4.5), i * .13, .7, False)
        pos(y, pente(n, 1.0), i * .13, .5, False)
    for n in ('A3', 'E4', 'A4', 'C#5'):
        pos(y, corda(n, 1.4, .3), .75, .22, False)
    return norm(reverb(y, 1.8, .35, 6000), .62)


def laco_templo():
    d = 14.0
    n = int(d * SR)
    x = t(d)
    vento = filtro(RNG.standard_normal(n), 70, 320) * (1 + .45 * np.sin(2 * np.pi * 2 / d * x) + .25 * np.sin(2 * np.pi * 5 / d * x))
    y = norm(vento, .5)
    for f, a in ((55, .16), (82.5, .09), (110.3, .05)):
        f = round(f * d) / d
        y += a * np.sin(2 * np.pi * f * x) * (1 + .5 * np.sin(2 * np.pi * 3 / d * x + f))
    for i in range(9):      # gotas longe, com eco
        gota = np.sin(sweep(RNG.uniform(900, 1600), RNG.uniform(1900, 2600), .05)) * np.sin(np.pi * t(.05) / .05)
        pos(y, reverb(gota, 1.2, .7, 4000), RNG.uniform(0, d), RNG.uniform(.05, .13))
    return norm(reverb(y, 2.2, .35, 1500, circular=True), .34)


def laco_fogo():
    d = 7.0
    n = int(d * SR)
    y = filtro(RNG.standard_normal(n), 90, 700) * (1 + .4 * np.sin(2 * np.pi * 9 / d * t(d)))
    y = norm(y, .22)
    for _ in range(150):
        pos(y, ruido(.005, 1500, 7000) * np.exp(-500 * t(.005)), RNG.uniform(0, d), RNG.uniform(.1, .55))
    return norm(y, .4)


def laco_agua():
    d = 7.0
    n = int(d * SR)
    y = norm(filtro(RNG.standard_normal(n), 300, 1400) * (1 + .5 * np.sin(2 * np.pi * 4 / d * t(d))), .12)
    for _ in range(46):
        pos(y, bolha(RNG.uniform(420, 1100), RNG.uniform(.03, .08)), RNG.uniform(0, d), RNG.uniform(.04, .17))
    return norm(reverb(y, .8, .25, 3000, circular=True), .36)


SONS = {'pulo0': pulo_chama, 'pulo1': pulo_abismo, 'pousa': pousa, 'gema0': lambda: gema(False), 'gema1': lambda: gema(True), 'alavanca': alavanca,
        'botao': botao, 'portao': portao, 'porta': porta, 'morte_F': morte_fogo, 'morte_W': morte_agua, 'morte_T': morte_lodo, 'vitoria': vitoria,
        'l_templo': laco_templo, 'l_fogo': laco_fogo, 'l_agua': laco_agua}

if __name__ == '__main__':
    tmp = tempfile.mkdtemp()
    for nome in sys.argv[1:] or SONS:
        x = SONS[nome]()
        w = os.path.join(tmp, nome + '.wav')
        grava_wav(w, x)
        codifica(w, nome, SAIDA)
        print(nome, '%.2fs pico %.2f' % (len(x) / SR, np.abs(x).max()))
