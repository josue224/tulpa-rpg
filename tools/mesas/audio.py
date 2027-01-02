"""Cartas e mesa -> assets/mesas/som   ·   python tools/mesas/audio.py
Depois: python tools/estudio/versao.py mesas js/games/mesas-arte.js"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from efeitos import *  # noqa


def estalo(f, d, banda, k, peso=1.0):
    return np.sin(sweep(f, f * .55, d)) * np.exp(-k * t(d)) + ruido(d, *banda) * np.exp(-k * 2.2 * t(d)) * peso


def carta():
    d = .16
    return norm(ruido(d, 1200, 8000) * np.sin(np.pi * t(d) / d) ** 2 * np.exp(-10 * t(d)), .36)


def embaralha():
    y = vazio(.8)
    for i in range(16):
        pos(y, ruido(.05, 1000, 7000) * np.exp(-60 * t(.05)), i * .036 + (i % 3) * .004, .6 + (i % 4) * .1, False)
    return norm(y, .36)


def ficha():
    y = vazio(.4)
    for i, f in enumerate((2400, 3100, 2700)):
        pos(y, sino(f, .14, 38, ((1, 1), (1.47, .4))), i * .055, .5, False)
    return norm(y, .3)


def toque():
    return norm(estalo(900, .07, (1500, 6000), 70, .4), .22)


def tique():
    return norm(estalo(1900, .05, (3000, 8000), 90, .3), .2)


def peca():
    return norm(reverb(estalo(320, .18, (300, 2600), 30, .8), .5, .2, 4000), .45)


def erro():
    y = vazio(.4)
    for i, f in enumerate((220, 165)):
        pos(y, np.sin(sweep(f, f, .14)) * env(int(.14 * SR), .01, .08), i * .12, .8, False)
    return norm(y, .3)


def vez():
    y = vazio(.8)
    pos(y, sino(659, .6, 7), 0, .6, False)
    pos(y, sino(988, .5, 8), .11, .5, False)
    return norm(reverb(y, 1.0, .3, 7000), .34)


def arma():
    y = vazio(.5)
    for i, (f, g) in enumerate(((700, .7), (480, 1.0), (900, .5))):
        pos(y, estalo(f, .09, (900, 7000), 52, 1.1), i * .12, g, False)
    return norm(y, .45)


def tiro():
    d = 1.1
    return norm(reverb(ruido(d, 60, 6000) * np.exp(-11 * t(d)) * 1.2 + np.sin(sweep(120, 34, d)) * np.exp(-6 * t(d)), 1.4, .4, 3200), .82)


def batida():
    y = vazio(.7)
    for a, g in ((0, 1.0), (.22, .7)):
        pos(y, np.sin(sweep(90, 44, .18)) * np.exp(-18 * t(.18)), a, g, False)
    return norm(y, .6)


def agua():
    d = .7
    return norm(reverb(ruido(d, 250, 3200) * np.exp(-6 * t(d)) + np.sin(sweep(520, 140, d)) * np.exp(-9 * t(d)) * .5, 1.0, .3, 4000), .45)


def radar():
    return norm(reverb(sino(1320, .8, 5, ((1, 1), (2, .15))), 1.5, .45, 6000), .34)


def bum():
    d = .9
    return norm(reverb(np.sin(sweep(150, 40, d)) * np.exp(-6 * t(d)) + ruido(d, 100, 3200) * np.exp(-9 * t(d)), 1.0, .32, 2600), .62)


def papel():
    d = .3
    return norm(ruido(d, 900, 6500) * np.sin(np.pi * t(d) / d) ** 1.5 * (1 + .6 * np.sin(2 * np.pi * 34 * t(d))), .22)


def tecla():
    return norm(estalo(520, .06, (1800, 7000), 75, .7), .2)


def estatica():
    d = .45
    r = np.random.default_rng(5)
    return norm(ruido(d, 900, 7000) * (r.random(int(SR * d)) > .55) * np.exp(-4 * t(d)), .22)


def carimbo():
    return norm(reverb(estalo(140, .25, (150, 1400), 20, 1.2), .6, .2, 3000), .55)


def metal():
    y = vazio(.5)
    for i, f in enumerate((1760, 2350)):
        pos(y, sino(f, .35, 14, ((1, 1), (2.7, .3))), i * .07, .55, False)
    return norm(y, .3)


SONS = {'tecla': tecla, 'estatica': estatica, 'carimbo': carimbo, 'metal': metal, 'carta': carta, 'embaralha': embaralha, 'ficha': ficha, 'toque': toque, 'tique': tique, 'peca': peca, 'erro': erro, 'vez': vez, 'arma': arma, 'tiro': tiro, 'batida': batida, 'agua': agua,
        'radar': radar, 'bum': bum, 'papel': papel, 'risco': lambda: raspao(.14), 'porta': lambda: golpe(110), 'golpe': lambda: golpe(170), 'dano': lambda: golpe(85), 'quebra': escudo,
        'bom': lambda: poder(('E5', 'G#5', 'B5')), 'ok': lambda: poder(('G5', 'D6')), 'poder': lambda: poder(('A4', 'C#5', 'E5', 'A5')), 'linha': lambda: poder(('D5', 'F#5', 'A5', 'D6')),
        'gira': lambda: impulso(.5), 'vence': fanfarra, 'derrota': lambda: morte(220), 'l_mesa': lambda: vento(lo=60, hi=320, fogo=22)}

if __name__ == '__main__':
    grava(SONS, os.path.join(AQUI, '..', '..', 'assets', 'mesas', 'som'), sys.argv[1:])
