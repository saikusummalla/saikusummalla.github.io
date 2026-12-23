"""Makes site/Sai-Kusum-Malla-Portfolio.pdf from tools/portfolio.html.
Only runs again when portfolio.html or this file has changed."""
import glob, hashlib, os, re, shutil, subprocess, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE, OUT = HERE + '/portfolio.html', HERE + '/../site/Sai-Kusum-Malla-Portfolio.pdf'
SUM = HERE + '/portfolio.sum'
now = hashlib.sha256(open(PAGE, 'rb').read() + open(__file__, 'rb').read()).hexdigest()
if os.path.exists(OUT) and os.path.exists(SUM) and open(SUM).read() == now:
    print('Portfolio PDF is up to date')
    sys.exit()
os.makedirs(HERE + '/img', exist_ok=True)
html = open(PAGE).read()
for name in set(re.findall(r'img/([\w-]+)\.jpg', html)):
    best = max(glob.glob(f'{HERE}/../site/photos/{name}-*.webp'), key=lambda f: int(re.search(r'-(\d+)\.webp$', f)[1]))
    im = Image.open(best).convert('RGB')
    limit = 2500 if name == 'meridian-00' else 1750   # long side, sharp in print at A4
    im.thumbnail((limit, limit), Image.LANCZOS)
    im.save(f'{HERE}/img/{name}.jpg', quality=84, optimize=True)
chrome = next(filter(None, map(shutil.which, ['google-chrome', 'chromium', 'chrome'])))
subprocess.run([chrome, '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer',
                '--virtual-time-budget=20000', '--print-to-pdf=' + os.path.abspath(OUT), 'file://' + PAGE], check=True, timeout=300)
shutil.rmtree(HERE + '/img')
assert os.path.getsize(OUT) > 1_000_000, 'PDF looks incomplete'
open(SUM, 'w').write(now)
print('Portfolio PDF', round(os.path.getsize(OUT) / 1e6, 1), 'MB')
