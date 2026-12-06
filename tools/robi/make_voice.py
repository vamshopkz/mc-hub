# -*- coding: utf-8 -*-
"""Голос робота Роби для мода MC HUB.

usage: ELEVENLABS_API_KEY=... python3 tools/robi/make_voice.py [line_id ...]
lines.json: [режим, id, текст]; режим g — добрый, x — сбой, e — злой.
1) ElevenLabs (голос Nikolay) → raw/<id>.mp3 (кэш, повторно не тратит кредиты; id в аргументах — заново)
2) ffmpeg: обрезка тишины + робот-эффект своего режима → ogg/<id>.ogg (Vorbis, моно, 16 кГц, 16 кбит — Minecraft понимает .ogg)
3) web/js/robi_lines.js (тексты, грузится всегда) и web/js/robi_voice.js (звуки base64, грузится когда нужно)
"""
import base64
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
FF = os.path.expanduser('~/CODE/cartoon/bin/ffmpeg')
VOICE = '3EuKHIEZbSzrHGNmdYsx'  # Nikolay (ru, v3)
lines = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
RAW, OGG = os.path.join(HERE, 'raw'), os.path.join(HERE, 'ogg')
os.makedirs(RAW, exist_ok=True)
os.makedirs(OGG, exist_ok=True)
only = set(sys.argv[1:])

TRIM = 'silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse'
RING = lambda f, d: "aeval='val(0)*(%.2f+%.2f*sin(2*PI*%d*t))':c=same" % (1 - d, d, f)
GOOD = ','.join(['highpass=f=110', 'asetrate=44100*1.05', 'aresample=44100', 'atempo=0.97', RING(46, 0.26),
                 'flanger=delay=1:depth=1.2:regen=35:speed=0.3:width=55', 'aecho=0.9:0.45:7:0.3'])
FX = {
    'g': GOOD,
    'x': GOOD + ',vibrato=f=6.5:d=0.35,tremolo=f=9:d=0.45',
    'e': ','.join(['highpass=f=70', 'asetrate=44100*0.76', 'aresample=44100', 'atempo=1.12', RING(31, 0.4),
                   'aecho=0.85:0.6:32|64:0.35|0.2', 'acrusher=bits=10:mix=0.18:mode=log', 'lowpass=f=6000']),
}


def tts(lid, text, mode):
    import requests
    r = requests.post(
        'https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=mp3_44100_128' % VOICE,
        headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY']},
        json={'text': text, 'model_id': 'eleven_v3', 'language_code': 'ru',
              'voice_settings': {'stability': 0.5 if mode == 'g' else 0.3}},
        timeout=180)
    if not r.ok:
        raise SystemExit('%s %s %s' % (lid, r.status_code, r.text[:300]))
    open(os.path.join(RAW, lid + '.mp3'), 'wb').write(r.content)
    print('tts', lid, len(r.content))


def fx(lid, mode):
    src, dst = os.path.join(RAW, lid + '.mp3'), os.path.join(OGG, lid + '.ogg')
    af = TRIM + ',' + FX[mode] + ',loudnorm=I=-15:TP=-1.5:LRA=7,apad=pad_dur=0.12'
    subprocess.run([FF, '-loglevel', 'error', '-y', '-i', src, '-af', af, '-ac', '1', '-ar', '16000',
                    '-c:a', 'libvorbis', '-b:a', '16k', dst], check=True)
    return dst


texts, voice, total = {}, {}, 0
for mode, lid, text in lines:
    if not os.path.exists(os.path.join(RAW, lid + '.mp3')) or lid in only:
        tts(lid, text, mode)
    dst = fx(lid, mode)
    b = open(dst, 'rb').read()
    total += len(b)
    voice[lid] = base64.b64encode(b).decode()
    texts[lid] = [mode, text]

J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(ROOT, 'web/js/robi_lines.js'), 'w', encoding='utf-8').write(
    "'use strict';\n// Фразы робота Роби (создано tools/robi/make_voice.py из lines.json): id → [режим, текст]\nMC.robiLines = " + J(texts) + ';\n')
open(os.path.join(ROOT, 'web/js/robi_voice.js'), 'w', encoding='utf-8').write(
    "'use strict';\n// Голос робота Роби (создано tools/robi/make_voice.py): id → .ogg в base64\nMC.robiVoice = " + J(voice) + ';\nif (MC.robi && MC.robi.voiceLoaded) MC.robi.voiceLoaded();\n')
print('ok', len(voice), 'lines,', total // 1024, 'KB ogg')
