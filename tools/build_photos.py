"""Makes the web-size photos in site/photos from the original photos.
Skips photos that are already there, so it only does work when something is new."""
import io, json, os, urllib.request
from PIL import Image, ImageCms, ImageOps
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'site', 'photos')
os.makedirs(OUT, exist_ok=True)
photos = json.load(open(os.path.join(HERE, 'photos.json')))
last = (None, None)
for name, p in photos.items():
    todo = [w for w in p['widths'] if not os.path.exists(f'{OUT}/{name}-{w}.webp')]
    if not todo:
        continue
    if last[0] != p['id']:
        req = urllib.request.Request('https://static.wixstatic.com/media/' + p['id'], headers={'User-Agent': 'Mozilla/5.0'})
        raw = urllib.request.urlopen(req, timeout=120).read()
        im = Image.open(io.BytesIO(raw)); icc = im.info.get('icc_profile')
        im = ImageOps.exif_transpose(im)
        if icc and im.mode == 'RGB':
            try: im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile('sRGB'))
            except ImageCms.PyCMSError: pass
        if im.mode != 'RGB':
            im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); im = bg.convert('RGB')
        last = (p['id'], im)
    im = last[1]
    if 'crop' in p:
        a, b, c, d = p['crop']; W, H = im.size
        im = im.crop((round(W*a), round(H*b), round(W*c), round(H*d)))
    for w in todo:
        r = im if im.width == w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(f'{OUT}/{name}-{w}.webp', quality=88, method=4)
    print(name, im.size, flush=True)
missing = [n for n, p in photos.items() for w in p['widths'] if not os.path.exists(f'{OUT}/{n}-{w}.webp')]
assert not missing, missing
