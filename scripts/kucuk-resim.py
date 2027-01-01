# Sitede gösterilen hafif WebP kopyalarını üretir: img/urunler/x.jpg -> img/k/urunler-x.webp (600px) ve img/o/... (1000px)
import glob, os
from PIL import Image
for f in glob.glob('img/urunler/**/*.jpg', recursive=True) + glob.glob('img/yorumlar/*.jpg') + glob.glob('img/banner/*.jpg'):
    ad = f[4:-4].replace('/', '-') + '.webp'
    im = Image.open(f).convert('RGB')
    for kl, en in (('k', 600), ('o', 1600 if 'banner' in f else 1000)):
        if kl == 'k' and 'banner' in f and 'mobil' not in f: continue
        os.makedirs('img/' + kl, exist_ok=True)
        g = im.copy(); g.thumbnail((en, en * 2))
        g.save(f'img/{kl}/{ad}', quality=80, method=6)
