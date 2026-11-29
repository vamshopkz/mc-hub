#!/usr/bin/env python3
"""Иконки MC HUB: неоновые буквы из блоков. Пишет web/icon-*.png, web/og.png и android/res/mipmap-*/ic_launcher.png."""
import os, random, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L = {
    'M': ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X'],
    'C': ['XXXX', 'X...', 'X...', 'X...', 'XXXX'],
    'H': ['X..X', 'X..X', 'XXXX', 'X..X', 'X..X'],
    'U': ['X..X', 'X..X', 'X..X', 'X..X', 'XXXX'],
    'B': ['XXX.', 'X..X', 'XXXX', 'X..X', 'XXX.'],
}


def cells_of(word):
    cells, cx = set(), 0
    for ch in word:
        if ch == ' ':
            cx += 1
            continue
        g = L[ch]
        for y in range(5):
            for x in range(len(g[y])):
                if g[y][x] == 'X':
                    cells.add((cx + x, y))
        cx += len(g[0]) + 1
    return cells, cx - 1


def segs_of(cells):
    s = []
    for (i, j) in cells:
        if (i, j - 1) not in cells: s.append((i, j, i + 1, j))
        if (i, j + 1) not in cells: s.append((i, j + 1, i + 1, j + 1))
        if (i - 1, j) not in cells: s.append((i, j, i, j + 1))
        if (i + 1, j) not in cells: s.append((i + 1, j, i + 1, j + 1))
    return s


def neon_word(size, word, ox, oy, cs, img):
    cells, gw = cells_of(word)
    segs = segs_of(cells)
    ex, ey = cs * 0.62, cs * 0.5
    P = lambda i, j, dx=0, dy=0: (ox + i * cs + dx, oy + j * cs + dy)
    body = ImageDraw.Draw(img)
    steps = 16
    for k in range(steps, 0, -1):
        t = k / steps
        col = (26, 7, 49, 255) if k == steps else (34, 9, 61, 255)
        for (i, j) in cells:
            x, y = P(i, j, -ex * t, ey * t)
            body.rectangle([x, y, x + cs + 1, y + cs + 1], fill=col)
    glow = Image.new('RGBA', (size[0], size[1]), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    lw_back = max(1, int(cs * 0.09))
    for s in segs:
        gd.line([P(s[0], s[1], -ex, ey), P(s[2], s[3], -ex, ey)], fill=(154, 69, 240, 255), width=lw_back)
    corners = {}
    for s in segs:
        for p in [(s[0], s[1]), (s[2], s[3])]:
            o = corners.setdefault(p, [0, 0])
            o[0 if s[1] == s[3] else 1] += 1
    for p, (h, v) in corners.items():
        if h and v:
            gd.line([P(*p), P(p[0], p[1], -ex, ey)], fill=(154, 69, 240, 255), width=lw_back)
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(cs * 0.25)))
    img.alpha_composite(glow)
    for (i, j) in cells:
        x, y = P(i, j)
        body.rectangle([x, y, x + cs, y + cs], fill=(43, 11, 77, 255))
    front = Image.new('RGBA', (size[0], size[1]), (0, 0, 0, 0))
    fd = ImageDraw.Draw(front)
    for s in segs:
        fd.line([P(s[0], s[1]), P(s[2], s[3])], fill=(207, 125, 255, 255), width=max(2, int(cs * 0.2)))
    img.alpha_composite(front.filter(ImageFilter.GaussianBlur(cs * 0.45)))
    img.alpha_composite(front.filter(ImageFilter.GaussianBlur(cs * 0.15)))
    core = Image.new('RGBA', (size[0], size[1]), (0, 0, 0, 0))
    cd = ImageDraw.Draw(core)
    for s in segs:
        cd.line([P(s[0], s[1]), P(s[2], s[3])], fill=(255, 240, 255, 255), width=max(1, int(cs * 0.085)))
    img.alpha_composite(core)
    return gw * cs + ex


def background(W, H, seed=3):
    img = Image.new('RGBA', (W, H), (10, 5, 24, 255))
    px = img.load()
    cx, cy = W * 0.62, H * 0.38
    R = math.hypot(W, H) * 0.6
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - cx, y - cy) / R
            k = max(0.0, 1 - d)
            px[x, y] = (int(12 + 60 * k * k), int(6 + 14 * k * k), int(28 + 100 * k * k), 255)
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    s = max(2, W // 160)
    for _ in range(W * H // 2500):
        x, y = rnd.randrange(W), rnd.randrange(H)
        a = rnd.randint(90, 255)
        d.rectangle([x, y, x + s, y + s], fill=(230, 225, 255, a))
    return img


def icon(size):
    W = size
    img = background(W, W)
    cs = W * 0.085
    gw = (5 + 1 + 4) * cs
    ox = (W - gw) / 2 + cs * 0.3
    neon_word((W, W), 'MC', ox, W * 0.17, cs, img)
    cs2 = W * 0.05
    gw2 = (4 + 1 + 4 + 1 + 4) * cs2
    neon_word((W, W), 'HUB', (W - gw2) / 2 + cs2 * 0.3, W * 0.66, cs2, img)
    return img


def rounded(img, r):
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], r, fill=255)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out


def main():
    big = icon(1024)
    web = os.path.join(HERE, 'web')
    for s in (192, 512):
        big.resize((s, s), Image.LANCZOS).save(os.path.join(web, 'icon-%d.png' % s))
    for name, s in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
        d = os.path.join(HERE, 'android', 'res', 'mipmap-' + name)
        os.makedirs(d, exist_ok=True)
        rounded(big.resize((s, s), Image.LANCZOS), int(s * 0.22)).save(os.path.join(d, 'ic_launcher.png'))
    W, H = 1200, 630
    og = background(W, H, 5)
    cs = 34
    neon_word((W, H), 'MC HUB', (W - 26 * cs) / 2 + 10, 150, cs, og)
    f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 46)
    d = ImageDraw.Draw(og)
    t = 'Моды · Шейдеры · Скины · Читы'
    w = d.textlength(t, font=f)
    d.text(((W - w) / 2, 420), t, font=f, fill=(255, 255, 255, 255))
    f2 = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 32)
    t2 = 'Всё для Minecraft в одном месте'
    w2 = d.textlength(t2, font=f2)
    d.text(((W - w2) / 2, 490), t2, font=f2, fill=(165, 115, 255, 255))
    og.convert('RGB').save(os.path.join(web, 'og.png'))
    print('icons ok')


if __name__ == '__main__':
    main()
