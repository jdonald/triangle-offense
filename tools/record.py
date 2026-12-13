#!/usr/bin/env python3
"""Record the game's narration with Microsoft neural voices (edge-tts, no API key).

    pip install edge-tts      # plus ffmpeg on PATH
    python3 tools/record.py   # re-records only lines whose text or voice changed

Lines come from index.html (tools/lines.mjs), so edit the script there and re-run.
"""
import asyncio, hashlib, json, os, re, subprocess, sys, tempfile
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, 'audio')
# voice, rate, pitch, then an ffmpeg resample factor (<1 = deeper, slower, bigger)
VOICES = {
    'trig': ('en-US-AndrewMultilingualNeural', '+0%', '-10Hz', 0.85),   # "Bigger" Big Trig
    'pyth': ('el-GR-NestorasNeural', '-3%', '+0Hz', 1.0),               # Greek Pythagoras
    'cake': ('en-US-EmmaMultilingualNeural', '+0%', '+0Hz', 1.12),      # squeaky Flat Pancake
}
PROXY = os.environ.get('HTTPS_PROXY') or None

def speech_text(t):
    t = re.sub(r'<[^>]+>', ' ', t)
    t = re.sub(r'√\s*(\d+)', r'the square root of \1', t)
    t = re.sub(r'(\d)²', r'\1 squared', t)
    t = t.replace('×', ' times ').replace('−', ' minus ').replace('+', ' plus ').replace('=', ' equals ')
    t = re.sub(r'(\d)-(?=\d)', r'\1, ', t)
    t = re.sub(r"\b([A-Z][A-Z'-]+)\b", lambda m: m.group(1) if m.group(1) in ('MVP',) else m.group(1).capitalize(), t)
    return re.sub(r'\s+', ' ', t).strip()

async def tts(text, voice, rate, pitch, out):
    kw = {'proxy': PROXY} if PROXY else {}
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, **kw).save(out)

async def record_one(ln, sem, manifest, man_path, total, counter):
    who, key = ln['who'], ln['key']
    voice, rate, pitch, fac = VOICES[who]
    text = speech_text(ln['text'])
    sig = hashlib.sha1(json.dumps([text, voice, rate, pitch, fac]).encode()).hexdigest()[:12]
    rel = f'{who}/{key}.mp3'; out = os.path.join(AUDIO, rel)
    have = os.path.exists(out) and os.path.getsize(out) > 0
    if have and (manifest.get(rel) == sig or (rel not in manifest and '--adopt' in sys.argv)):
        manifest[rel] = sig
        return rel
    os.makedirs(os.path.dirname(out), exist_ok=True)
    async with sem:
        for attempt in range(4):
            fd, raw = tempfile.mkstemp(suffix='.mp3'); os.close(fd)
            try:
                await asyncio.wait_for(tts(text, voice, rate, pitch, raw), 90)
                if os.path.getsize(raw) == 0: raise RuntimeError('empty audio')
                af = f'asetrate=24000*{fac},aresample=24000' if fac != 1.0 else 'anull'
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', af, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', out], check=True)
                break
            except Exception as e:
                print(f'  retry {key}: {e!r}', file=sys.stderr, flush=True); await asyncio.sleep(2)
            finally:
                os.unlink(raw)
        else:
            raise SystemExit(f'failed: {rel}')
    manifest[rel] = sig
    json.dump(dict(sorted(manifest.items())), open(man_path, 'w'), indent=1)
    counter[0] += 1
    print(f'[{counter[0]}] {rel}', flush=True)
    return rel

async def run(lines, manifest, man_path):
    sem = asyncio.Semaphore(4); counter = [0]
    return await asyncio.gather(*(record_one(ln, sem, manifest, man_path, len(lines), counter) for ln in lines))

def main():
    lines = json.loads(subprocess.check_output(['node', os.path.join(ROOT, 'tools', 'lines.mjs')]))
    man_path = os.path.join(AUDIO, 'manifest.json')
    try: manifest = json.load(open(man_path))
    except Exception: manifest = {}
    keep = set(asyncio.run(run(lines, manifest, man_path)))
    for rel in list(manifest):
        if rel not in keep:
            manifest.pop(rel); p = os.path.join(AUDIO, rel)
            if os.path.exists(p): os.unlink(p)
    json.dump(dict(sorted(manifest.items())), open(man_path, 'w'), indent=1)
    print(f'done: {len(keep)} clips')

if __name__ == '__main__':
    main()
