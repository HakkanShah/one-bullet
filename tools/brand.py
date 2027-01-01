"""Builds the app icon and the loading picture from two pictures of the bullet drawn by tests/icon.html.
usage: python brand.py <icon.png> <side.png> <repo folder>"""
import sys
import numpy as np
from PIL import Image, ImageFilter
a, b, R = sys.argv[1:4]
RES = R + '/android/app/src/main/res/mipmap-nodpi/'
N = 432


def cut(p):
    i = Image.open(p).convert('RGBA')
    return i.crop(i.getbbox())


def fit(i, k):
    k = k / np.hypot(*i.size)
    return i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS)


def smooth(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def barrel(n, cx, cy):  # looking back down a rifled barrel, with the shot going off behind
    y, x = np.mgrid[0:n * 2, 0:n * 2] / (n * 2)
    r = np.hypot(x - cx, y - cy) + 1e-4
    t = np.arctan2(y - cy, x - cx)
    g = np.sin(7 * (t + 1.5 * np.log(r)))
    land, edge = smooth(g, -.15, .15), np.exp(-(g / .13) ** 2)
    glow = np.exp(-r * 4.6)
    c = np.zeros((n * 2, n * 2, 3))
    for k, (dark, red, hot) in enumerate([(.10, .78, 1.0), (.012, .035, .44), (.025, .07, .12)]):
        c[..., k] = dark + red * (.28 + .72 * land) * (.16 + 1.15 * glow) + edge * (.06 + glow * .9) * [1, .42, .3][k] + hot * np.exp(-(r / .115) ** 2) * 1.5
    c *= (1 - .45 * smooth(r, .45, .95))[..., None]
    return Image.fromarray((np.clip(c, 0, 1) ** .88 * 255).astype('uint8')).resize((n, n), Image.LANCZOS)


bg = barrel(N, .40, .62)
bg.save(RES + 'ic_back.webp', quality=92)
f = fit(cut(a), N * .60)
F = Image.new('RGBA', (N, N))
at = ((N - f.width) // 2 + 6, (N - f.height) // 2 - 6)
sh = Image.new('RGBA', (N, N))
sh.paste((20, 0, 2, 150), (at[0] - 8, at[1] + 10), f.getchannel('A'))
F.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
F.alpha_composite(f, at)
F.save(RES + 'ic_front.webp', lossless=True)
M = Image.new('RGBA', (N, N), (255, 255, 255, 0))
m = Image.new('L', (N, N))
m.paste(f.getchannel('A'), at)
M.putalpha(m)
M.save(RES + 'ic_mono.webp', lossless=True)
full = bg.convert('RGBA')
full.alpha_composite(F)
full.crop((60, 60, N - 60, N - 60)).resize((256, 256), Image.LANCZOS).convert('RGB').save(R + '/assets/icon.webp', quality=90)
s = cut(b)
s.resize((720, round(720 * s.height / s.width)), Image.LANCZOS).save(R + '/assets/hero.webp', quality=88)
barrel(640, .5, .5).save(R + '/assets/barrel.webp', quality=82)
