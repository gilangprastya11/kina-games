"""Makes a page to hear every line of the game and to write down the bad ones.

    python tools/voice/page.py <work folder>

Open <work folder>/listen.html in a browser. The page stays on this computer.
With an older voice in <work folder>/before/ there is a Before button.
"""
import base64
import html
import json
import sys
from pathlib import Path

PAGE = """<!doctype html><meta charset="utf-8" /><meta name="viewport" content="width=device-width" />
<title>Suara Mamah</title>
<style>
  body { font: 18px/1.5 system-ui; margin: 2rem auto; max-width: 46rem; padding: 0 1rem; background: #fff8ec; color: #3a2a25; }
  li { display: flex; gap: .75rem; align-items: center; padding: .3rem 0; border-bottom: 1px solid #f1dfc4; }
  ul { padding: 0; }
  span { flex: 1; }
  small { color: #a0563c; }
  button { font: inherit; border: 0; border-radius: 9px; padding: .35rem .9rem; background: #ff8fb1; color: #40101f; cursor: pointer; }
  button.bad { background: #eee2d0; }
  .is-bad { background: #ffe0d6; }
  textarea { width: 100%; height: 6rem; font: inherit; }
</style>
<h1>Suara Mamah</h1>
<p>Press Play to hear a line, and Bad if it is not good. Copy the list at the bottom and send it back.</p>
<ul>ROWS</ul>
<h2>Lines to make again</h2>
<textarea readonly></textarea>
<script>
  const player = new Audio();
  const bad = new Set();
  document.querySelector('ul').onclick = ({ target }) => {
    if (target.dataset.sound) { player.src = 'data:audio/mpeg;base64,' + target.dataset.sound; player.play(); }
    if (target.className !== 'bad') return;
    const row = target.closest('li');
    if (row.classList.toggle('is-bad')) bad.add(row.id); else bad.delete(row.id);
    document.querySelector('textarea').value = [...bad].join(', ');
  };
</script>
"""

work = Path(sys.argv[1])
voice = Path(__file__).parents[2] / 'family-voice'
lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))


def clips(folder):
    """{ key: sound as text for the page }"""
    if not (folder / 'voice.json').exists():
        return {}
    places = json.loads((folder / 'voice.json').read_text(encoding='utf8'))
    parts = {p: (folder / f'voice-{p}.bin').read_bytes() for p in {place[0] for place in places.values()}}
    return {key: base64.b64encode(parts[p][at : at + n]).decode() for key, (p, at, n) in places.items()}


now, before = clips(voice), clips(work / 'before')
rows = []
for key in sorted(now):
    text = lines.get(key) or f'{lines.get(key.rpartition("-")[0], key)} (another way)'
    real = '<small>real recording</small>' if (work / 'real' / f'{key}.wav').exists() else ''
    old = f'<button data-sound="{before[key]}">Before</button>' if key in before else ''
    rows.append(
        f'<li id="{key}"><span>{html.escape(text)} {real}</span>'
        f'<button data-sound="{now[key]}">Play</button>{old}<button class="bad">Bad</button></li>'
    )
(work / 'listen.html').write_text(PAGE.replace('ROWS', '\n'.join(rows)), encoding='utf8')
print(len(rows), 'lines in', work / 'listen.html')
