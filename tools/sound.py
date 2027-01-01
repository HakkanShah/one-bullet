"""Turns the recordings in sound/ into the files the game plays. usage: python tools/sound.py   (needs numpy and ffmpeg)
Every sound starts on its first loud sample so it lands with the picture, and is shaped to be clear on a phone speaker, which plays almost nothing below 250 Hz."""
import os, subprocess
import numpy as np
SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN, OUT = ROOT + '/sound/', ROOT + '/assets/'


def load(k, ch=1):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', IN + k + '.mp3', '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, 'f4').astype('f8').reshape(-1, ch)


def save(k, a, rate):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(a.shape[1]), '-i', '-', '-b:a', f'{rate}k', OUT + 's-' + k + '.mp3'], input=a.astype('f4').tobytes(), check=True)


def band(a, lo, hi):  # smooth filter
    X = np.fft.rfft(a, axis=0); f = np.fft.rfftfreq(len(a), 1 / SR)[:, None]
    return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1e-3)) ** 4) / (1 + (f / hi) ** 4), len(a), axis=0)


def pitch(a, k):
    n = int(len(a) / k); x = np.arange(n) * k
    return np.stack([np.interp(x, np.arange(len(a)), c) for c in a.T], 1)


def phone(a, want=.4, drive=2.2):  # bass gets overtones, so a small speaker still gives it weight
    a = a / np.abs(a).max(); low = band(a, 30, 250); top = a - low; over = band(np.tanh(low * drive * 2.5), 260, 2600)
    mix = a + over * .55; L, H = band(mix, 20, 250), band(mix, 250, 2e4); e = lambda x: (x ** 2).sum() + 1e-9; k = np.sqrt(want / (1 - want) * e(L) / e(H))
    return L * min(1, 1 / max(k, 1e-3) ** .5) + H * np.clip(k, 1, 4)


def start(a, pre=0):  # cut the silence in front
    e = np.abs(a).max(1); i = max(0, int(np.argmax(e > e.max() * .12)) - int(pre * SR) - 40); return a[i:]


def peak(a): return int(np.argmax(np.convolve(np.abs(a).max(1), np.ones(200) / 200, 'same')))


def finish(a, db, fade=.06, drive=1.25):  # same loudness for every sound of a kind, no clicks, no clipping
    a = a / np.abs(a).max(); w = SR // 20; m = np.sqrt(np.convolve((a ** 2).mean(1), np.ones(w) / w, 'valid').max()); a = a * 10 ** (db / 20) / m
    a = np.tanh(a * drive) / np.tanh(drive) if np.abs(a).max() > .8 else a; a = a * min(1, .93 / np.abs(a).max()); n = min(len(a), int(fade * SR)); a[-n:] *= np.linspace(1, 0, n)[:, None]; a[:30] *= np.linspace(0, 1, 30)[:, None]; return a


def put(mix, a, t, v):
    i = int(t * SR)
    if i < 0: a, i = a[-i:], 0
    n = min(len(a), len(mix) - i); mix[i:i + n] += a[:n] * v; return mix


def unit(a): return a / np.abs(a).max()


LOOPS = {}


def loop(k, a, rate): LOOPS[k] = round(len(a) / SR, 5); save(k, circle(a), rate)


def circle(a):  # a loop: both ends meet, with a spare piece on each side so the player can loop inside the file
    a = a - np.linspace(0, 1, len(a))[:, None] ** 60 * (a[-1] - a[0]); k = SR // 10; return np.concatenate([a[-k:], a, a[:k]])


one = lambda k, **o: start(load(k), **o)
shot, whip, hit = unit(phone(one('shot'), .5)), one('whip', pre=.1), unit(phone(one('hit'), .45))
save('shot', finish(shot, -6), 96)
glassy = unit(one('hit2')); big = np.zeros((int(3.2 * SR), 1)); put(big, hit, 0, .9); put(big, glassy, 0, .8); put(big, shot, 0, .35); save('hit', finish(big, -6), 96)
save('glassBig', finish(one('glassBig'), -9), 80); save('glass', finish(one('glass2'), -11), 80); save('glass2', finish(band(one('glass'), 300, 9000), -12), 80)
save('cloth', finish(phone(one('cloth'), .6), -14), 64); save('wood', finish(one('wood'), -10), 80)
save('pop', finish(pitch(band(shot[:int(.3 * SR)], 350, 9000), 1.35), -11, .15), 64)
save('ping', finish(one('ping2'), -11), 80); save('ping2', finish(one('ping'), -12), 80)
save('crack', finish(phone(one('crack'), .5), -7), 80); save('crack2', finish(phone(one('crack2'), .5), -8), 80)
for k in ('whip', 'whip2', 'whip3'):  # cut so the pass itself is .06 s in
    a = load(k); i = max(0, peak(a) - int(.06 * SR)); save(k, finish(a[i:], -11), 64)
save('beat', finish(phone(one('beat'), .35, 4), -10), 64); save('slow', finish(phone(one('slow'), .45), -11, .3), 80)
save('back', finish(one('back'), -13), 64); a = load('rise'); i = peak(a); save('rise', finish(a[max(0, i - int(.62 * SR)):i + 2000], -13, .03), 64)
save('tick', finish(phone(one('tick'), .6)[:int(.12 * SR)], -16, .06), 64); save('load', finish(one('load'), -13), 64); save('pick', finish(one('pick'), -11), 64)
save('open', finish(band(one('open'), 150, 6000), -19, .2), 64); save('close', finish(phone(one('close'), .5), -16, .2), 64)
go = np.zeros((int(1.5 * SR), 1)); put(go, unit(phone(one('go'), .45)), 0, 1); put(go, unit(one('pick')), 0, .5); save('go', finish(go, -9), 80)
save('star', finish(band(pitch(one('star'), .5), 200, 7000), -15, .3), 64); save('win', finish(phone(one('win'), .4), -9, .5), 96); save('fail', finish(phone(one('fail'), .45), -12, .3), 64)
save('alarm', finish(pitch(one('alarm'), .5)[:int(1.2 * SR)], -13), 64); save('mine', finish(phone(one('boomine'), .5), -7, .3), 80); save('gasp', finish(one('gasp'), -14), 64); save('train', finish(load('train'), -11, .8), 80)
m = np.zeros((int(3.4 * SR), 1)); r = load('rise'); put(m, unit(r)[:peak(r)], .62 - peak(r) / SR, .55); put(m, shot, .62, .85); w = load('whip'); put(m, unit(w), 1.5 - peak(w) / SR, .7); put(m, unit(one('ping2')), 1.56, .38); put(m, glassy, 1.56, .25); put(m, hit, 1.56, .8); save('intro', finish(m, -6, 1), 96)
for k in ('city', 'factory', 'snow', 'gala', 'rain', 'desert', 'deep', 'clock'):
    a = load('a-' + k); a = unit(band(phone(a, .5), 60, 12000) if k in ('desert', 'deep', 'factory') else band(a, 90, 12000)); loop('a-' + k, (a * .06 / np.sqrt((a ** 2).mean())).clip(-.95, .95), 64)
for k in ('wind', 'humdrone'): a = band(load(k), 120, 12000); loop(k, (a * .12 / np.sqrt((a ** 2).mean())).clip(-.95, .95), 64)
for k in ['menu'] + list(range(10)):
    a = load(f'm-{k}', 2); L = band(a, 25, 180); H = a - L; e = lambda x: (x ** 2).mean(); H *= np.clip(np.sqrt(e(L) / e(H) * .8), .7, 2.2); a = L * .8 + H; a = a * .2 / np.sqrt(e(a)); a = np.tanh(a * 1.1) / 1.1; loop(f'm-{k}', a.clip(-.97, .97), 112)
for k in ('headshot', 'bullseye', 'down', 'both', 'left', 'wrong', 'new', 'double'):
    a = one('v-' + k); a = band(a, 75, 9000) + band(pitch(a, 1), 75, 220) * .5; d = a.copy(); put(d, a * .22, .07, 1); tail = np.concatenate([a, np.zeros((int(.35 * SR), 1))]); wet = tail.copy(); [put(wet, band(a, 200, 4000), t, v) for t, v in ((.06, .2), (.13, .13), (.21, .08))]; save('v-' + k, finish(wet, -9, .2, 1.6), 64)
open(ROOT + '/js/loops.js', 'w').write('// Written by tools/sound.py: the length of each loop in seconds.\nexport const LOOPS = ' + str(LOOPS).replace("'", '"') + ';\n')
