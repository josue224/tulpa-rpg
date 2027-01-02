"""Som da praça da Vila -> assets/vila/som/*.webm + .m4a   (síntese própria)

    python tools/vila/audio.py [pasta_do_espectrograma]

Depois de mudar um som: python tools/estudio/versao.py vila js/60zzp-vila-cena.js
"""
import os, sys, tempfile
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'estudio'))
from som import SR, RNG, t, env, filtro, ruido, reverb, pos, grava_wav, codifica  # noqa: E402

SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'vila', 'som')


def norm(x, pico):
    return x / (np.abs(x).max() + 1e-9) * pico


def chirp(f0, f1, d, harm=.18):
    x = t(d)
    f = np.linspace(f0, f1, len(x))
    fase = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(fase) + harm * np.sin(2 * fase)) * np.sin(np.pi * x / d) ** 1.5


def passarinho(k):
    """quatro cantos diferentes"""
    y = np.zeros(int(1.2 * SR))
    if k == 0:
        for i in range(4):
            pos(y, chirp(3400, 4600, .07), .05 + i * .11, 1 - i * .12, False)
    elif k == 1:
        pos(y, chirp(2600, 3900, .18), .05, 1, False)
        pos(y, chirp(3900, 2900, .24), .28, .8, False)
    elif k == 2:
        for i in range(9):
            pos(y, chirp(4300 + (i % 2) * 500, 3800, .035), .05 + i * .048, .8, False)
    else:
        pos(y, chirp(2100, 2100, .14, .05), .05, 1, False)
        pos(y, chirp(1750, 1750, .22, .05), .27, .9, False)
    return reverb(y, .6, .22, 7000)


def asas():
    y = np.zeros(int(1.1 * SR))
    for i in range(13):
        d = .05
        p = ruido(d, 350, 2600) * np.sin(np.pi * t(d) / d) ** 2
        pos(y, p, .02 + i * .062 * (1 - i * .018), 1 - i * .065, False)
    return y


def pato():
    y = np.zeros(int(.7 * SR))
    for i, em in enumerate((.02, .25)):
        d = .16
        x = t(d)
        f = np.linspace(420, 300, len(x))
        s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + .6 * ruido(d, 800, 2400)
        pos(y, filtro(s, 500, 2300, 2) * env(len(x), .01, .07), em, 1 - i * .25, False)
    return reverb(y, .4, .12, 4000)


def sapo():
    y = np.zeros(int(.9 * SR))
    for em, f in ((.02, 150), (.36, 128)):
        d = .26
        x = t(d)
        s = np.sin(2 * np.pi * f * x + 3 * np.sin(2 * np.pi * f * .5 * x)) * (.55 + .45 * np.sign(np.sin(2 * np.pi * 34 * x)))
        pos(y, filtro(s, 90, 1500, 2) * env(len(x), .02, .1), em, 1, False)
    return reverb(y, .5, .15, 3000)


def peixe():
    y = np.zeros(int(1.0 * SR))
    d = .25
    pos(y, ruido(d, 700, 6000) * np.exp(-t(d) * 16), .02, 1, False)
    for i in range(6):
        f = RNG.uniform(500, 1300)
        pos(y, chirp(f, f * 1.9, .05, 0), .1 + i * .06 + RNG.uniform(0, .03), .45 - i * .05, False)
    return reverb(y, .5, .18, 6000)


def moeda():
    y = np.zeros(int(1.4 * SR))
    for i, f in enumerate((2637, 3520)):
        x = t(.35)
        pos(y, np.sin(2 * np.pi * f * x) * np.exp(-x * 13) * env(len(x), .002, .03), .02 + i * .07, .6, False)
    pos(y, chirp(380, 900, .09, 0), .42, 1, False)
    pos(y, ruido(.2, 900, 5000) * np.exp(-t(.2) * 22), .42, .5, False)
    for i, f in enumerate((1568, 2093, 2637, 3136)):
        x = t(.5)
        pos(y, np.sin(2 * np.pi * f * x) * np.exp(-x * 7) * env(len(x), .004, .04), .58 + i * .07, .28, False)
    return reverb(y, .8, .25, 7000)


def porta():
    y = np.zeros(int(.9 * SR))
    d = .22
    x = t(d)
    f = np.linspace(210, 330, len(x))
    rang = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (.5 + .5 * np.sin(2 * np.pi * 43 * x))
    pos(y, filtro(rang, 400, 2600, 2) * env(len(x), .04, .06), .02, .25, False)
    for i, f in enumerate((1865, 2489)):      # sininho da porta
        x = t(.55)
        pos(y, (np.sin(2 * np.pi * f * x) + .3 * np.sin(2 * np.pi * f * 2.76 * x)) * np.exp(-x * 8) * env(len(x), .002, .04), .18 + i * .09, .6, False)
    return reverb(y, .5, .18, 6000)


def folhas():
    d = .7
    n = int(d * SR)
    y = np.zeros(n)
    for _ in range(90):
        em = RNG.beta(2, 3) * .55
        dd = RNG.uniform(.008, .03)
        pos(y, ruido(dd, 2200, 9000) * np.exp(-t(dd) * 120), em, RNG.uniform(.2, 1), False)
    return y


def trovao():
    d = 5.0
    x = t(d)
    y = ruido(d, 20, 220) * (np.exp(-x * .9) * (1 + 1.6 * np.exp(-((x - .9) ** 2) * 6) + np.exp(-((x - 2.1) ** 2) * 9)))
    y += ruido(d, 200, 1400) * np.exp(-x * 5) * .5
    return reverb(y * env(len(y), .06, 1.2), 2.0, .35, 1800)


def passo(chao, k):
    d = .12
    x = t(d)
    if chao == 'grama':
        y = ruido(d, 1200 + k * 200, 6500) * np.sin(np.pi * np.clip(x / .09, 0, 1)) ** 2 * np.exp(-x * 22)
        y += ruido(d, 100, 500) * np.exp(-x * 60) * .8
    elif chao == 'pedra':
        y = ruido(d, 700, 4200 + k * 300) * np.exp(-x * 110) + np.sin(2 * np.pi * (190 + k * 14) * x) * np.exp(-x * 55) * .7
    elif chao == 'madeira':
        y = np.sin(2 * np.pi * (240 + k * 22) * x) * np.exp(-x * 40) + ruido(d, 300, 2000) * np.exp(-x * 90) * .7
    else:                                                    # poça
        y = ruido(d, 1500, 8000) * np.exp(-x * 34) + ruido(d, 300, 1200) * np.exp(-x * 60)
    return y * env(len(y), .002, .02)


# ------------------------------------------------------------------ laços (emendam sozinhos)
def lento(d, ciclos, fase=0.0, base=.6, amp=.4):
    x = t(d)
    return base + amp * np.sin(2 * np.pi * ciclos * x / d + fase)


def dia():
    d = 24.0
    y = ruido(d, 120, 900) * lento(d, 3) * .05 + ruido(d, 900, 3500) * lento(d, 5, 2, .5, .5) * .012
    for _ in range(26):
        k = int(RNG.integers(0, 4))
        pos(y, filtro(passarinho(k), 1500, 7000, 2), RNG.uniform(0, d), RNG.uniform(.02, .09))
    return y


def noite():
    d = 24.0
    y = ruido(d, 80, 500) * lento(d, 2) * .045
    for f, ritmo, fase, g in ((4300, 38, 0.0, .03), (3900, 31, 2.1, .022), (4700, 44, 4.0, .014)):
        x = t(d)
        pulso = (np.sin(2 * np.pi * round(ritmo * d) / d * x) > 0) * 1.0
        bloco = np.clip(np.sin(2 * np.pi * round(1.35 * d) / d * x + fase) * 3, 0, 1)
        y += np.sin(2 * np.pi * round(f * d) / d * x) * filtro(pulso * bloco, 0, 400, 1) * g
    for em in (5.2, 17.4):                                   # coruja
        for i, (dd, f) in enumerate(((.28, 392), (.5, 370))):
            x = t(dd)
            pos(y, np.sin(2 * np.pi * f * x + .6 * np.sin(2 * np.pi * 6 * x)) * np.sin(np.pi * x / dd) ** 1.2, em + i * .46, .05)
    return reverb(y, 1.2, .2, 5000, circular=True)


def chuva():
    d = 12.0
    y = ruido(d, 700, 7500) * .11 + ruido(d, 120, 700) * .07 * lento(d, 4, 1, .8, .2)
    for _ in range(420):
        dd = .018
        pos(y, ruido(dd, RNG.uniform(1200, 3000), 9000) * np.exp(-t(dd) * 260), RNG.uniform(0, d), RNG.uniform(.05, .3))
    return y


def agua():
    d = 10.0
    y = ruido(d, 900, 5200) * lento(d, 7, 0, .75, .25) * .07 + ruido(d, 250, 900) * lento(d, 11, 1, .7, .3) * .05
    for _ in range(260):
        f = RNG.uniform(600, 2200)
        pos(y, chirp(f, f * 1.7, RNG.uniform(.015, .045), 0), RNG.uniform(0, d), RNG.uniform(.008, .05))
    return y


def vento():
    d = 16.0
    y = ruido(d, 150, 700) * lento(d, 2, 0, .55, .45) * .12 + ruido(d, 700, 1500) * np.clip(lento(d, 3, 2, .1, .9), 0, 1) * .04
    y += ruido(d, 3000, 8000) * np.clip(lento(d, 5, 1, .2, .8), 0, 1) * .012      # folhas
    return y


def salao():
    d = 16.0
    y = ruido(d, 60, 260) * .05 + ruido(d, 300, 900) * np.clip(lento(d, 3, 1, .2, .8), 0, 1) * .025   # burburinho
    y += np.sin(2 * np.pi * 60 * t(d)) * .012                                                          # reator
    notas = (523, 587, 659, 784, 880, 1047, 1319)
    r = np.random.default_rng(23)
    for _ in range(34):                                   # máquinas chamando ao longe
        em, f0 = r.uniform(0, d), notas[r.integers(len(notas))]
        for k in range(int(r.integers(2, 6))):
            u = t(.07)
            n = np.sign(np.sin(2 * np.pi * f0 * (1 + k * r.choice([.125, .25, -.1])) * u)) * np.exp(-u * 30)
            pos(y, filtro(n, 200, 3200), (em + k * .085) % d, r.uniform(.008, .03))
    return reverb(y, 1.1, .35, 3500, circular=True)


def tapete(k):
    u = t(.12)
    r = np.random.default_rng(40 + k)
    return ruido(.12, 90, 700) * np.exp(-u * 38) + np.sin(2 * np.pi * (95 + r.uniform(-8, 8)) * u) * np.exp(-u * 45) * .5


def ficha():
    u = t(.6)
    y = np.zeros_like(u)
    for em, f0 in ((0, 1760), (.09, 2349), (.2, 2793)):
        m = u >= em
        v = u[m] - em
        y[m] += (np.sin(2 * np.pi * f0 * v) + .4 * np.sin(2 * np.pi * f0 * 2.76 * v)) * np.exp(-v * 14)
    return y * env(len(y), .002, .08)


def blip():
    u = t(.11)
    return filtro(np.sign(np.sin(2 * np.pi * (660 + 2600 * u) * u)), 200, 4200) * np.exp(-u * 22) * env(len(u), .003, .02)


SONS = {'asas': (asas(), .5), 'pato': (pato(), .45), 'sapo': (sapo(), .45), 'peixe': (peixe(), .45), 'moeda': (moeda(), .5),
        'porta': (porta(), .45), 'folhas': (folhas(), .35), 'trovao': (trovao(), .6)}
for k in range(4):
    SONS['passaro%d' % k] = (passarinho(k), .3)
for chao in ('grama', 'pedra', 'madeira', 'poca'):
    for k in range(3):
        SONS['passo_%s%d' % (chao, k)] = (passo(chao, k), .3 if chao == 'grama' else .34)
def cassino():
    d = 16.0
    y = ruido(d, 100, 500) * lento(d, 2, 1, .4, .6) * .05 + ruido(d, 500, 1200) * np.clip(lento(d, 5, 0, .1, .7), 0, 1) * .02
    r = np.random.default_rng(31)
    for _ in range(40):                                  # fichas batendo
        em = r.uniform(0, d)
        for k in range(int(r.integers(1, 5))):
            u = t(.05)
            pos(y, np.sin(2 * np.pi * r.uniform(3200, 4800) * u) * np.exp(-u * 110), (em + k * r.uniform(.03, .07)) % d, r.uniform(.008, .03))
    for i, f0 in enumerate((196, 233, 262, 294, 262, 233, 220, 174)):       # baixo de salão
        u = t(1.6)
        pos(y, np.sin(2 * np.pi * f0 / 2 * u) * np.exp(-u * 2.6) * env(len(u), .02, .2), i * 2.0, .035)
    return reverb(y, 1.3, .35, 4000, circular=True)


def dojo():
    d = 20.0
    y = ruido(d, 150, 600) * lento(d, 1, 0, .3, .7) * .02 + ruido(d, 2500, 6000) * np.clip(lento(d, 3, 2, .1, .8), 0, 1) * .006
    for em in (3.5, 13.0):                               # shishi-odoshi
        u = t(.25)
        pos(y, (np.sin(2 * np.pi * 620 * u) + .5 * ruido(.25, 500, 2000)) * np.exp(-u * 30), em, .09)
    for em, f0 in ((.5, 440), (2.4, 523), (7.0, 587), (9.2, 440), (11.0, 392), (16.5, 330), (18.0, 440)):   # koto
        u = t(2.4)
        n = sum(np.sin(2 * np.pi * f0 * k * u) / k ** 1.6 * np.exp(-u * (1.6 + k)) for k in range(1, 7))
        pos(y, n * env(len(u), .004, .3), em, .05)
    return reverb(y, 2.2, .4, 5000, circular=True)


def tatame(k):
    u = t(.14)
    r = np.random.default_rng(60 + k)
    return ruido(.14, 800, 3500) * np.exp(-u * 40) * .5 + np.sin(2 * np.pi * (150 + r.uniform(-12, 12)) * u) * np.exp(-u * 40) * .4


SONS.update({'ficha': (ficha(), .45), 'blip': (blip(), .3)})
for k in range(3):
    SONS['passo_tapete%d' % k] = (tapete(k), .32)
    SONS['passo_tatame%d' % k] = (tatame(k), .3)
LACOS = {'cassino': (cassino(), .3), 'dojo': (dojo(), .3), 'salao': (salao(), .3), 'dia': (dia(), .3), 'noite': (noite(), .28), 'chuva': (chuva(), .4), 'agua': (agua(), .32), 'vento': (vento(), .35)}

os.makedirs(SAIDA, exist_ok=True)
tmp = tempfile.mkdtemp()
for nome, (x, pico) in list(SONS.items()) + list(LACOS.items()):
    wav = os.path.join(tmp, nome + '.wav')
    grava_wav(wav, norm(x, pico))
    codifica(wav, nome, SAIDA)
    print(nome, round(len(x) / SR, 1), 's')
if len(sys.argv) > 1:
    ent = ' '.join('-i "%s"' % os.path.join(tmp, n + '.wav') for n in ('dia', 'noite', 'chuva'))
    os.system('ffmpeg -y -loglevel error %s -filter_complex "[0][1][2]concat=n=3:v=0:a=1,showspectrumpic=s=900x300:legend=0:stop=9000" "%s"' % (ent, sys.argv[1]))
