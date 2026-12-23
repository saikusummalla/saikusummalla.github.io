"""Copies the full-size original photos from Wix into the folder given, unchanged.
Reads the photo list in photos.json. Crops and directly uploaded photos are skipped."""
import hashlib, io, json, os, sys, time, urllib.request
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
FOLDER = {'meridian': 'Meridian', 'islaa': 'Islaa', 'rosa': 'Vintage-Rosa', 'iris': 'Iris',
          'postcards': 'Postcards-from-Home', 'blues': 'Beyond-the-Blues', 'portrait': 'Portrait'}
rows, bad, total = [], [], 0
for name, p in json.load(open(HERE + '/photos.json')).items():
    if 'crop' in p or p['id'] == 'uploaded':
        continue
    folder = FOLDER[name.split('-')[0]]
    path = f"{folder}/{name}.{p['id'].rsplit('.', 1)[1]}"
    try:
        for attempt in range(3):
            try:
                req = urllib.request.Request('https://static.wixstatic.com/media/' + p['id'], headers={'User-Agent': 'Mozilla/5.0'})
                with urllib.request.urlopen(req, timeout=180) as r:
                    raw, want = r.read(), r.headers.get('Content-Length')
                assert not want or int(want) == len(raw), 'incomplete download'
                break
            except Exception:
                if attempt == 2: raise
                time.sleep(5)
        im = Image.open(io.BytesIO(raw)); im.load()
        assert len(raw) < 100_000_000, f'too large for GitHub ({len(raw)} bytes)'
        assert im.width >= max(p['widths']), 'smaller than the website copy'
    except Exception as e:
        bad.append(f'{path}: {e}'); print('PROBLEM', bad[-1], flush=True); continue
    os.makedirs(f'{OUT}/{folder}', exist_ok=True)
    open(f'{OUT}/{path}', 'wb').write(raw)
    total += len(raw)
    rows.append(f'{path}\t{im.width}x{im.height}\t{len(raw)}\t{hashlib.sha256(raw).hexdigest()}')
    print(path, im.size, len(raw), flush=True)
open(f'{OUT}/file-list.tsv', 'w').write('file\tpixels\tbytes\tsha256\n' + '\n'.join(rows) + '\n')
open(f'{OUT}/README.md', 'w').write('# Original photos\n\nFull-size original photos from the portfolio of Sai Kusum Malla, sorted by collection.\n')
print(len(rows), 'saved,', round(total / 1e6), 'MB,', len(bad), 'problems')
if bad: open(f'{OUT}/problems.txt', 'w').write('\n'.join(bad) + '\n')
