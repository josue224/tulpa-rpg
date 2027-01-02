"""Efeitos sonoros comuns dos jogos de ação (síntese própria). Cada jogo escolhe timbre e tom."""
import os, sys, tempfile
import numpy as np
from som import SR, RNG, t, env, sweep, filtro, ruido, reverb, pos, hz, pente, corda, grava_wav, codifica  # noqa: F401


def norm(x, pico):
    return x / (np.abs(x).max() + 1e-9) * pico


def vazio(d):
    return np.zeros(int(d * SR))


def sino(f, d=.5, dec=7, parc=((1, 1), (2.76, .3), (5.4, .12))):
    return sum(a * np.sin(2 * np.pi * f * m * t(d)) * np.exp(-dec * m ** .5 * t(d)) for m, a in parc if f * m < SR / 2.2) * env(int(d * SR), .002, .03)


def pulo(f0=240, f1=520, d=.18):
    y = np.sin(sweep(f0, f1, d)) * np.exp(-9 * t(d)) * env(int(d * SR), .004, .03)
    return norm(y + ruido(d, 900, 4000) * np.exp(-40 * t(d)) * .25, .4)


def pouso(f=120):
    d = .16
    return norm(np.sin(sweep(f, f * .45, d)) * np.exp(-30 * t(d)) + ruido(d, 200, 1600) * np.exp(-45 * t(d)) * .8, .42)


def impulso(d=.35):
    n = ruido(d, 600, 7000) * np.sin(np.pi * t(d) / d) ** 2
    return norm(reverb(n + np.sin(sweep(200, 900, d)) * np.exp(-8 * t(d)) * .3, .5, .2, 6000), .45)


def raspao(f=1200):
    d = .16
    return norm(ruido(d, 2500, 9000) * np.sin(np.pi * t(d) / d) + np.sin(sweep(f, f * 1.8, d)) * np.exp(-18 * t(d)) * .4, .32)


def moeda(a='B5', b='E6'):
    y = vazio(.5)
    pos(y, sino(hz(a), .2, 16), 0, .7, False)
    pos(y, sino(hz(b), .4, 10), .06, 1, False)
    return norm(reverb(y, .4, .15, 9000), .36)


def poder(notas=('C5', 'E5', 'G5', 'C6')):
    y = vazio(1.0)
    for i, n in enumerate(notas):
        pos(y, sino(hz(n), .5, 8), i * .06, .7, False)
        pos(y, corda(n, .5, .35), i * .06, .4, False)
    return norm(reverb(y, 1.0, .3, 8000), .55)


def escudo():
    y = vazio(.9)
    pos(y, ruido(.4, 2000, 10000) * np.exp(-14 * t(.4)), 0, .7, False)
    for i in range(9):
        pos(y, sino(RNG.uniform(1800, 5200), .25, 20), RNG.uniform(0, .12), .35, False)
    pos(y, np.sin(sweep(420, 90, .35)) * np.exp(-9 * t(.35)), 0, .9, False)
    return norm(reverb(y, .9, .3, 9000), .6)


def morte(f=330):
    y = vazio(1.4)
    pos(y, np.sin(sweep(f, f * .18, .8)) * np.exp(-3 * t(.8)) * env(int(.8 * SR), .005, .1), 0, 1, False)
    pos(y, ruido(.3, 150, 2500) * np.exp(-14 * t(.3)), 0, .9, False)
    pos(y, np.sin(sweep(90, 40, .5)) * np.exp(-7 * t(.5)), .05, 1.1, False)
    return norm(reverb(y, 1.2, .3, 3000), .62)


def golpe(f=150):
    d = .25
    return norm(reverb(np.sin(sweep(f, f * .4, d)) * np.exp(-16 * t(d)) + ruido(d, 300, 3500) * np.exp(-28 * t(d)), .5, .2, 3500), .55)


def tiro(f=900):
    d = .22
    return norm(reverb(np.sin(sweep(f, f * .18, d)) * np.exp(-14 * t(d)) + ruido(d, 800, 6000) * np.exp(-30 * t(d)) * .6, .5, .2, 6000), .34)


def fanfarra(notas=('C5', 'E5', 'G5', 'C6', 'G5', 'C6'), acorde=('C4', 'G4', 'C5', 'E5')):
    y = vazio(2.4)
    for i, n in enumerate(notas):
        pos(y, sino(hz(n), .7, 5), i * .12, .7, False)
        pos(y, corda(n, .7, .35), i * .12, .4, False)
    for n in acorde:
        pos(y, corda(n, 1.4, .3), len(notas) * .12, .25, False)
    return norm(reverb(y, 1.7, .33, 6000), .62)


def vento(d=12.0, lo=120, hi=900, fogo=0, pingos=0, sinos=0):
    """laço de ambiente: vento que ondula, com estalos, gotas ou sininhos"""
    x = t(d)
    y = norm(filtro(RNG.standard_normal(int(d * SR)), lo, hi) * (1 + .55 * np.sin(2 * np.pi * 3 / d * x) * np.sin(2 * np.pi * 2 / d * x + 1)), .16)
    for _ in range(fogo):
        pos(y, ruido(.005, 1200, 6000) * np.exp(-500 * t(.005)), RNG.uniform(0, d), RNG.uniform(.03, .18))
    for _ in range(pingos):
        pos(y, np.sin(sweep(RNG.uniform(700, 1200), RNG.uniform(1700, 2600), .07)) * np.exp(-50 * t(.07)), RNG.uniform(0, d), RNG.uniform(.03, .09))
    for _ in range(sinos):
        pos(y, reverb(sino(RNG.uniform(1400, 3200), .6, 7), 1.2, .5, 8000), RNG.uniform(0, d), RNG.uniform(.012, .04))
    return norm(reverb(y, 1.4, .3, 4000, circular=True), .26)


def grava(sons, pasta, nomes=()):
    tmp = tempfile.mkdtemp()
    for n in nomes or sons:
        x = sons[n]()
        w = os.path.join(tmp, n + '.wav')
        grava_wav(w, x)
        codifica(w, n, pasta)
    print('sons', len(nomes or sons))
