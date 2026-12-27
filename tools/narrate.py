"""Record the narration and its sentence cues (Kokoro v1).

python tools/narrate.py kokoro-v1.0.onnx voices-v1.0.bin [--force] [es|en] [stop ids...]

The text comes from the app itself through tools/texts.mjs, so what you hear is what you read.
Existing recordings are kept unless --force is given. Durations go to js/recordings.js.
"""
import json
from pathlib import Path
import re
import subprocess
import sys

import numpy as np
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[1]
RATE = 24000
args = sys.argv[3:]
FORCE = '--force' in args
args = [a for a in args if a != '--force']
LANGS = [a for a in args if a in ('es', 'en')] or ['es', 'en']
ONLY = [a for a in args if a not in ('es', 'en')]

# ---- Numbers, dates, kings and centuries as a person would say them -----------------------
ROMAN = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'VI': 6, 'X': 10, 'XI': 11, 'XIII': 13, 'XIV': 14, 'XV': 15,
         'XVI': 16, 'XVII': 17, 'XVIII': 18, 'XIX': 19}
ES_CARD = {10: 'diez', 11: 'once', 13: 'trece', 14: 'catorce', 15: 'quince', 16: 'dieciséis', 17: 'diecisiete',
           18: 'dieciocho', 19: 'diecinueve'}
ES_KING = {1: 'primero', 2: 'segundo', 3: 'tercero', 4: 'cuarto', 6: 'sexto'}
EN_KING = {1: 'the First', 2: 'the Second', 3: 'the Third', 4: 'the Fourth', 6: 'the Sixth'}
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split()
ORD = {'one': 'first', 'two': 'second', 'three': 'third', 'five': 'fifth', 'eight': 'eighth', 'nine': 'ninth', 'twelve': 'twelfth'}
MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
KINGS = 'Alfonso|Fernando|Sancho|Carlos|Charles'


def two(n):
    return ONES[n] if n < 20 else TENS[n // 10] + (' ' + ONES[n % 10] if n % 10 else '')


def ordinal(n):
    head, _, last = two(n).rpartition(' ')
    last = ORD.get(last) or (last[:-1] + 'ieth' if last.endswith('y') else last + 'th')
    return (head + ' ' + last).strip()


def year(n):
    if n < 1000:
        return f'{ONES[n // 100]} {two(n % 100)}'
    tail = n % 100
    return two(n // 100) + (' hundred' if not tail else (' oh ' if tail < 10 else ' ') + two(tail))


def spoken(line, lang):
    if lang == 'es':
        line = re.sub(rf'\b({KINGS}) ([IVX]+)\b', lambda m: f'{m[1]} {ES_KING[ROMAN[m[2]]]}', line)
        line = re.sub(r'\b[IVX]{1,5}\b', lambda m: ES_CARD.get(ROMAN.get(m[0]), m[0]), line)
        return re.sub(r'\b1 de (?=[a-z])', 'primero de ', line)
    line = re.sub(rf'\b({KINGS}) ([IVX]+)\b', lambda m: f'{m[1]} {EN_KING[ROMAN[m[2]]]}', line)
    line = re.sub(rf'\b(\d+) ({MONTHS})\b', lambda m: f'the {ordinal(int(m[1]))} of {m[2]}', line)
    line = re.sub(r'\b(\d+)(?:st|nd|rd|th)\b', lambda m: ordinal(int(m[1])), line)
    line = re.sub(r'\b(\d\d)(\d)0s\b', lambda m: f'{two(int(m[1]))} {TENS[int(m[2])][:-1]}ies', line)
    line = line.replace('346', 'three hundred and forty six')
    return re.sub(r'\b\d{2,4}\b', lambda m: year(int(m[0])) if len(m[0]) > 2 else two(int(m[0])), line)


# ---- Spanish names keep their own sounds in the English reading ---------------------------
SPANISH = sorted('''Francisco de Miranda|Juan de Vallejo|Arco de Santa María|Casa de Angulo|Casa de Miranda|Casa del Cordón|Casa del Cubo|Atapuerca|Clunia
Puente de San Pablo|San Pablo|Jimena|Diego Porcelos|Diego de Siloé|Diego|Álvar Fáñez|Jerónimo|Ben Galbón|Rodrigo Díaz|Alfonso|Sancho|Fernando|Juan Cristóbal|Santa Fe
Pedro Fernández de Velasco|Mencía de Mendoza|Cortes|Lesmes|Vena|Presidio|Santiago|Cristóbal de Haro|Haro|Juan Sebastián Elcano|Francisco Franco|Franco|Calle de la Paloma
San Gil|Gil de Siloé|Manuel Romero|Tenebregosa|al-Andalus|Mudéjares|San Esteban|San Román|San Martín|Arlanzón|Salamanca|Doña Lambra|Pablo de Santa María|Alonso de Cartagena|Alonso
San Pedro de Cardeña|José Cortés|Juan Martín Díez|Duero|El Empecinado|empecinarse|Cádiz|Roa|Fernán González|León|Juan Ortega de Castañeda|Fray Luis de León|Fadrique de Basilea
La Celestina|Celestina|San Nicolás|Colonia|Palacio de Castilfalé|Llana|Simón de Colonia|Simón|Juan|Antonio José Martínez Palacios|Estépar|Manuel de la Torre|Nicolás Gutiérrez|Tomás Gredilla
Sarmental|Mauricio|Zamora|Juan de Muguiro|Jesuitas|Paseo de la Quinta|Francisco'''.replace('\n', '|').split('|'), key=len, reverse=True)
FIXED = {'Burgos': 'bˈuːɾɡos', 'Castile': 'kæstˈiːl', 'Comuneros': 'komunˈeɾos', 'Cid': 'θˈiːd'}
NAMES = re.compile(r'(?<!\w)(' + '|'.join(map(re.escape, SPANISH + list(FIXED))) + r')(?!\w)')


def phonemes(model, line, lang):
    line = spoken(line, lang)
    if lang == 'es':
        return model.tokenizer.phonemize(line, 'es')
    out = ''
    for part in NAMES.split(line):
        if not part.strip():
            out += ' '
        elif part in FIXED:
            out += ' ' + FIXED[part]
        elif NAMES.fullmatch(part):
            out += ' ' + model.tokenizer.phonemize(part, 'es')
        else:
            out += ' ' + model.tokenizer.phonemize(part, 'en-gb')
    return re.sub(r'\s+([,.;:!?’\'])', r'\1', re.sub(r'\s+', ' ', out)).strip()


def speak(model, line, lang):
    voice, speed, locale = ('bm_george', .95, 'en-gb') if lang == 'en' else ('ef_dora', .88, 'es')
    samples, rate = model.create(phonemes(model, line, lang), voice=voice, speed=speed, lang=locale, is_phonemes=True)
    assert rate == RATE
    # Keep consonants and trim the variable model padding before setting pauses.
    voiced = np.flatnonzero(abs(samples) > .005)
    return samples[max(0, voiced[0] - 1200):voiced[-1] + 2200]


def render(model, lang, stop, paragraphs):
    cues, parts = [], []
    for paragraph in paragraphs:
        for i, line in enumerate(paragraph):
            gap = 1.85 if not cues else (1.4 if not i else (.52 if lang == 'es' else .7))
            parts.append(np.zeros(round(RATE * gap)))
            cues.append(round(sum(map(len, parts)) / RATE, 3))
            parts.append(speak(model, line, lang))
    parts.append(np.zeros(round(RATE * 3.2)))
    audio, out = np.concatenate(parts), ROOT / 'audio' / lang
    out.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0',
                    '-af', 'highpass=f=65,loudnorm=I=-17:TP=-2:LRA=9', '-ar', str(RATE), '-c:a', 'aac', '-b:a', '64k',
                    '-movflags', '+faststart', str(out / f'{stop}.m4a')], input=audio.astype('<f4').tobytes(), check=True)
    (out / f'{stop}.json').write_text(json.dumps(cues) + '\n')
    print(lang, stop, round(len(audio) / RATE, 1), flush=True)


def index():
    found = {lang: {} for lang in ('es', 'en')}
    for lang in found:
        for cue in sorted((ROOT / 'audio' / lang).glob('*.json')):
            length = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(cue.with_suffix('.m4a'))])
            found[lang][cue.stem] = round(float(length))
    (ROOT / 'js' / 'recordings.js').write_text('// Seconds of recorded narration. Written by tools/narrate.py.\nexport const recordings = ' + json.dumps(found) + ';\n')


if __name__ == '__main__':
    texts = json.loads(subprocess.check_output(['node', str(ROOT / 'tools' / 'texts.mjs')]))
    model = Kokoro(sys.argv[1], sys.argv[2])
    for lang in LANGS:
        for stop, paragraphs in texts[lang].items():
            if ONLY and stop not in ONLY or (ROOT / 'audio' / lang / f'{stop}.json').exists() and not FORCE:
                continue
            render(model, lang, stop, paragraphs)
    index()
