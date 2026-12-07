#!/usr/bin/env python3
"""Настоящие скины (блогеры и наши герои «Мурдо и друзья»): tools/realskins/*.png (64×64) -> web/js/realskins.js.
Формат: base64( n[2 байта] + палитра n×RGBA + индексы (1 байт, если n<=256, иначе 2) )."""
import base64, os, struct
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = {  # откуда взят каждый скин (самые популярные варианты из Яндекс Картинок)
    'kompot': 'minecraft-inside.ru/skins 154176 «Компот»',
    'domer': 'minecraft-inside.ru/skins 205253 «Домер»',
    'tumka': 'minecraft-inside.ru/skins 247049 «Тумка»',
    'lololoshka': 'minecraft-inside.ru/skins 29441 «Лололошка» (64×32 -> 64×64)',
    'nubik': 'namemc.com skin 462971fd07da6f6b «Нубик»',
    # «Мурдо и друзья» — наши герои (нарисованы по картинке, ~/CODE/mc-skins/white-gold-mage/make_skin.py), подборка в skinlib6.js
    'murdo': 'свой герой «Мурдо»', 'rumdo': 'свой герой «Румдо»', 'purdo': 'свой герой «Пурдо»', 'pando': 'свой герой «Пандо»',
    'lyumdo': 'своя героиня «Люмдо»', 'sindo': 'свой герой «Синдо»', 'lamdo': 'свой герой «Ламдо»', 'goldo': 'свой герой «Голдо»',
    'ledo': 'свой герой «Ледо»', 'shado': 'свой герой «Шадо»',
}
out = ["'use strict';", '// Настоящие скины блогеров (пиксель в пиксель). Генерирует tools/make_realskins.py.']
for k in SRC: out.append('// ' + k + ': ' + SRC[k])
out.append('MC.REAL_SKINS = {')
for k in SRC:
    im = Image.open(os.path.join(HERE, 'realskins', k + '.png')).convert('RGBA')
    assert im.size == (64, 64)
    px = [p if p[3] else (0, 0, 0, 0) for p in im.getdata()]
    pal, idx = [], {}
    for p in px:
        if p not in idx: idx[p] = len(pal); pal.append(p)
    b = bytearray(struct.pack('>H', len(pal)))
    for p in pal: b += bytes(p)
    fmt = 'B' if len(pal) <= 256 else '>H'
    for p in px: b += struct.pack(fmt, idx[p])
    out.append("  %s: '%s'," % (k, base64.b64encode(bytes(b)).decode()))
out.append('};')
open(os.path.join(HERE, '..', 'web', 'js', 'realskins.js'), 'w').write('\n'.join(out) + '\n')
print('ok', os.path.getsize(os.path.join(HERE, '..', 'web', 'js', 'realskins.js')))
