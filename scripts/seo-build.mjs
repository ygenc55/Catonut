// Çatonut SEO derlemesi
// urunler.json'dan her ürün/kategori için statik HTML sayfası üretir, sayfa içeriğini
// önceden render eder (Google JavaScript beklemeden metni görür), meta/OG/şema etiketlerini
// ekler, sitemap.xml ve robots.txt yazar.
// Çalıştırma: npm i jsdom@24 --no-save && node scripts/seo-build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const SITE = 'https://www.catonut.com';
const data = JSON.parse(readFileSync('urunler.json', 'utf8'));
const appJs = readFileSync('js/app.js', 'utf8');
const s = data.ayarlar || {}, cats = data.kategoriler || [], all = data.urunler || [];
const today = new Date().toISOString().slice(0, 10);

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (t, n = 155) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };
const abs = p => /^https?:/.test(p) ? p : SITE + '/' + String(p || 'img/placeholder.svg').replace(/^\//, '');
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const org = { '@type': 'Organization', name: 'Çatonut', url: SITE + '/', email: s.eposta || undefined,
  sameAs: [s.instagram, s.facebook, s.shopier_magaza].filter(Boolean) };

// <!--seo--> ... <!--/seo--> bloğu her derlemede yeniden yazılır
function seoHead({ title, desc, path, image, type = 'website', noindex = false, schema = [], keywords = '' }) {
  const url = SITE + path;
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    keywords ? `<meta name="keywords" content="${esc(keywords)}">` : '',
    noindex ? '<meta name="robots" content="noindex,follow">' : `<link rel="canonical" href="${url}">`,
    `<meta property="og:site_name" content="Çatonut">`,
    `<meta property="og:locale" content="tr_TR">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${esc(abs(image || 'img/banner/banner-1.jpg'))}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ...schema.map(ld),
  ].filter(Boolean);
  return '<!--seo-->\n' + tags.join('\n') + '\n<!--/seo-->';
}

function setHead(html, head, base) {
  // eski title/description veya önceki seo bloğunu kaldır
  html = html.replace(/<!--seo-->[\s\S]*?<!--\/seo-->\n?/, '')
    .replace(/<title>[\s\S]*?<\/title>\n?/, '')
    .replace(/<meta name="description"[^>]*>\n?/, '')
    .replace(/<meta name="keywords"[^>]*>\n?/, '')
    .replace(/<base [^>]*>\n?/, '');
  const b = base ? '<base href="/">\n' : '';
  return html.replace(/(<meta name="viewport"[^>]*>\n)/, `$1${b}${head}\n`);
}

// app.js'i sayfa üzerinde çalıştırıp #ust, #icerik, #alt içeriklerini HTML'e gömer
async function prerender(html, path) {
  const dom = new JSDOM(html, { url: SITE + path, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.fetch = async () => ({ json: async () => JSON.parse(JSON.stringify(data)) });
  w.eval(appJs);
  await new Promise(r => setTimeout(r, 50));
  const d = w.document;
  if (d.body.dataset.page === 'ana') d.querySelectorAll('.bn-slides > a').forEach((a, i) => a.classList.toggle('on', i === 0));
  let out = html;
  for (const id of ['ust', 'icerik', 'alt']) {
    const el = d.getElementById(id);
    const tag = id === 'icerik' ? 'main' : 'div';
    out = out.replace(new RegExp(`<${tag} id="${id}">[\\s\\S]*?</${tag}><!--/${id}-->|<${tag} id="${id}">[\\s\\S]*?</${tag}>(?=\\n<(?:div|main|script))`),
      `<${tag} id="${id}">${el.innerHTML}</${tag}><!--/${id}-->`);
  }
  w.close();
  return out;
}

const write = (f, html) => { mkdirSync(f.split('/').slice(0, -1).join('/') || '.', { recursive: true }); writeFileSync(f, html); };
const urls = [];

// --- Kök sayfalar ---
const minPrice = Math.min(...all.map(p => p.fiyat));
const pages = {
  'index.html': { path: '/', title: 'Fındık Ezmesi, Yağlı Fındık ve Kakaolu Fındık Kreması | Çatonut',
    desc: clip(`Terme'nin yağlı fındığından hazırlanan %85 fındıklı fındık ezmesi (findik ezme), taze kavrulmuş iç fındık ve kakaolu fındık kreması. Shopier güvencesiyle sipariş verin.`),
    keywords: 'fındık ezmesi, findik ezme, fındık ezmesi fiyat, fındık ezmesi satın al, şekersiz fındık ezmesi, %85 fındık ezmesi, kakaolu fındık kreması, fındık kreması, kavrulmuş fındık, kavrulmuş iç fındık, iç fındık fiyatları, terme fındık, yağlı fındık',
    schema: [{ '@context': 'https://schema.org', ...org }, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Çatonut', url: SITE + '/',
      potentialAction: { '@type': 'SearchAction', target: SITE + '/ara.html?q={q}', 'query-input': 'required name=q' } }] },
  'hakkimizda.html': { path: '/hakkimizda.html', title: 'Hikâyemiz | Çatonut',
    desc: 'Adı Çağatay’dan, lezzeti Terme fındığından: Çatonut’un hikâyesi ve kendi tarlamızdan sofranıza aracısız fındık yolculuğu.' },
  'findik-ezmesi-rehberi.html': { path: '/findik-ezmesi-rehberi.html', title: 'Fındık Ezmesi (Findik Ezme) Nedir, Nasıl Tüketilir? | Çatonut Rehber', type: 'article',
    desc: 'Fındık ezmesi (findik ezme) nedir, kakaolu fındık kremasından farkı ne, fındık oranına neden bakılmalı? Tüketim ve saklama önerileriyle kısa rehber.',
    keywords: 'fındık ezmesi, findik ezme, fındık ezmesi nedir, fındık ezmesi nasıl tüketilir, fındık ezmesi faydaları, fındık ezmesi kalori, şekersiz fındık ezmesi, %85 fındık ezmesi',
    image: (all.find(p => p.kategori === 'findik-ezmesi') || {}).gorsel,
    schema: [{ '@context': 'https://schema.org', '@type': 'Article', headline: 'Fındık Ezmesi (Findik Ezme) Nedir, Nasıl Tüketilir?', inLanguage: 'tr',
      author: { '@type': 'Organization', name: 'Çatonut' }, publisher: { '@type': 'Organization', name: 'Çatonut' },
      mainEntityOfPage: SITE + '/findik-ezmesi-rehberi.html',
      keywords: ['fındık ezmesi', 'findik ezme', 'fındık ezmesi nedir', 'fındık ezmesi nasıl tüketilir', 'fındık ezmesi faydaları', 'fındık ezmesi kalori'] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
      { '@type': 'Question', name: 'Fındık ezmesi ile kakaolu fındık kreması aynı mı?', acceptedAnswer: { '@type': 'Answer', text: 'Hayır. Fındık ezmesinde ana malzeme fındıktır, kakaolu fındık kremasında kakao ve şeker de bulunur.' } },
      { '@type': 'Question', name: 'Fındık ezmesinde yağ ayrışması normal mi?', acceptedAnswer: { '@type': 'Answer', text: 'Evet. Fındığın doğal yağı zamanla üste çıkabilir; tüketmeden önce karıştırmanız yeterlidir.' } }
    ] }] },
  'iletisim.html': { path: '/iletisim.html', title: 'İletişim | Çatonut', desc: `Çatonut ile iletişime geçin: sipariş, toptan alım ve ürün soruları için ${s.eposta || 'bize yazın'}.` },
  'iade.html': { path: '/iade.html', title: 'İade ve Değişim | Çatonut', desc: 'Çatonut iade ve değişim koşulları: 14 gün içinde iade hakkı ve süreç adımları.' },
  'kvkk.html': { path: '/kvkk.html', title: 'KVKK Aydınlatma Metni | Çatonut', desc: 'Çatonut kişisel verilerin korunması (KVKK) aydınlatma metni.' },
  'ara.html': { path: '/ara.html', title: 'Arama | Çatonut', desc: 'Çatonut ürünlerinde arama.', noindex: true },
  'urun.html': { path: '/urun.html', title: 'Ürün | Çatonut', desc: 'Çatonut ürün sayfası.', noindex: true, skipRender: true },
  'kategori.html': { path: '/kategori.html', title: 'Kategori | Çatonut', desc: 'Çatonut ürün kategorisi.', noindex: true, skipRender: true },
  '404.html': { path: '/404.html', title: 'Sayfa bulunamadı | Çatonut', desc: 'Aradığınız sayfa bulunamadı.', noindex: true, skipRender: true },
};
for (const [f, c] of Object.entries(pages)) {
  let html = setHead(readFileSync(f, 'utf8'), seoHead(c), false);
  if (!c.skipRender) html = await prerender(html, c.path);
  write(f, html);
  if (!c.noindex) urls.push({ loc: c.path, pri: c.path === '/' ? '1.0' : c.type === 'article' ? '0.6' : '0.3' });
}

// Şablon: urun.html'in temiz hâli (seo bloğu ve önceden render edilmiş içerik olmadan)
const tpl = (page, kod) => readFileSync('urun.html', 'utf8')
  .replace(/<!--seo-->[\s\S]*?<!--\/seo-->\n?/, '')
  .replace(/<body data-page="[^"]*"[^>]*>/, `<body data-page="${page}" data-kod="${esc(kod)}">`)
  .replace(/href="css\//g, 'href="/css/').replace(/src="js\//g, 'src="/js/');

// Kategori bazlı popüler arama etiketleri (Google otomatik tamamlama önerilerinden, yalnızca satılan ürünler için)
const KEYWORDS = {
  'findik-ezmesi': 'fındık ezmesi, findik ezme, fındık ezmesi satın al, fındık ezmesi fiyat, fındık ezmesi fiyatı, şekersiz fındık ezmesi, %85 fındık ezmesi, doğal fındık ezmesi, fındık ezmesi kalori',
  'kakaolu-findik-kremasi': 'kakaolu fındık kreması, kakaolu findik kremasi, fındık kreması, kakaolu fındık kreması fiyatları, kakaolu fındık kreması markaları, kakaolu fındık kreması en iyisi, fındık kreması satın al, kakaolu fındık kreması faydaları',
  'findik': 'kavrulmuş fındık, kavrulmus findik, kavrulmuş iç fındık, iç fındık, kavrulmuş fındık fiyatı, kavrulmuş fındık kilosu, iç fındık fiyatları, kavrulmuş fındık içi fiyatları, terme fındık, yağlı fındık',
};

// --- Ürün sayfaları ---
for (const d of ['urun', 'kategori']) if (existsSync(d)) rmSync(d, { recursive: true });
for (const p of all) {
  const path = `/urun/${p.kod}.html`, cat = cats.find(c => c.kod === p.kategori) || {};
  const isFindikEzme = p.kategori === 'findik-ezmesi' || String(p.kod).includes('findik-ezmesi');
  const title = isFindikEzme
    ? `${p.baslik || p.ad} | Fındık Ezmesi (Findik Ezme) | Çatonut`
    : `${p.baslik || p.ad} | Çatonut`;
  const desc = clip(`${p.kisa} ${String(p.aciklama || '').split('\n')[0]}${isFindikEzme ? ' Doğal fındık ezmesi (findik ezme) arayanlar için yoğun kıvamlı seçenek.' : ''}`);
  const keywords = KEYWORDS[isFindikEzme ? 'findik-ezmesi' : p.kategori] || '';
  const schema = [{ '@context': 'https://schema.org', '@type': 'Product', name: p.baslik || p.ad, description: clip(p.aciklama || p.kisa, 500),
      image: [abs(p.gorsel)], sku: p.kod, brand: { '@type': 'Brand', name: 'Çatonut' }, category: cat.ad,
      offers: { '@type': 'Offer', url: SITE + path, priceCurrency: 'TRY', price: Number(p.fiyat).toFixed(2), itemCondition: 'https://schema.org/NewCondition',
        availability: p.stokta ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: 'Çatonut' } } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: cat.ad, item: `${SITE}/kategori/${p.kategori}.html` },
      { '@type': 'ListItem', position: 3, name: p.ad, item: SITE + path }] }];
  if ((p.sss || []).length) schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: p.sss.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  let html = setHead(tpl('urun', p.kod), seoHead({ title, desc, path, image: p.gorsel, type: 'product', schema, keywords }), true);
  write(path.slice(1), await prerender(html, path));
  urls.push({ loc: path, pri: '0.9', img: abs(p.gorsel) });
  for (const old of p.eski_kodlar || []) write(`urun/${old}.html`, `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(p.ad)} | Çatonut</title>
<link rel="canonical" href="${SITE + path}"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0; url=${path}">
<script>location.replace(${JSON.stringify(path)} + location.hash)</script></head><body><p><a href="${path}">${esc(p.ad)}</a></p></body></html>
`);
}

// --- Kategori sayfaları ---
for (const c of cats) {
  const path = `/kategori/${c.kod}.html`, ps = all.filter(p => p.kategori === c.kod);
  const isFindikEzmesiCategory = c.kod === 'findik-ezmesi';
  const descBase = c.aciklama || `Çatonut ${c.ad}: ${ps.map(p => p.ad).join(', ') || 'yakında'}. Terme'nin yağlı fındığından, Shopier güvencesiyle sipariş verin.`;
  const desc = clip(descBase + (isFindikEzmesiCategory ? ' Fındık ezmesi (findik ezme) arayanlar için %85 fındıklı seçenekleri inceleyin.' : ''));
  const title = isFindikEzmesiCategory ? 'Fındık Ezmesi (Findik Ezme) | Çatonut' : `${c.ad} | Çatonut`;
  const keywords = KEYWORDS[c.kod] || '';
  const schema = [{ '@context': 'https://schema.org', '@type': 'ItemList', name: c.ad,
    itemListElement: ps.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/urun/${p.kod}.html`, name: p.ad })) }];
  let html = setHead(tpl('kategori', c.kod), seoHead({ title, desc, path, image: (ps[0] || {}).gorsel, schema, keywords }), true);
  write(path.slice(1), await prerender(html, path));
  urls.push({ loc: path, pri: '0.7' });
}

// --- sitemap.xml ve robots.txt ---
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(u => `  <url><loc>${SITE}${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.pri}</priority>${u.img ? `<image:image><image:loc>${esc(u.img)}</image:loc></image:image>` : ''}</url>`).join('\n')}
</urlset>
`);
// --- Google Merchant Center ürün feed'i ---
const gcat = { 'findik': 'Food, Beverages & Tobacco > Food Items > Nuts & Seeds',
  'findik-ezmesi': 'Food, Beverages & Tobacco > Food Items > Condiments & Sauces > Nut Butters',
  'kakaolu-findik-kremasi': 'Food, Beverages & Tobacco > Food Items > Condiments & Sauces > Nut Butters' };
const strip = t => String(t || '').replace(/\s+/g, ' ').trim();
writeFileSync('google-urunler.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>Çatonut</title><link>${SITE}/</link><description>Çatonut ürünleri</description>
${all.map(p => `<item>
<g:id>${esc(p.kod)}</g:id>
<title>${esc(p.baslik || p.ad)}</title>
<description>${esc(clip(strip(p.aciklama || p.kisa), 4900))}</description>
<link>${SITE}/urun/${esc(p.kod)}.html</link>
<g:image_link>${esc(abs(p.gorsel))}</g:image_link>
<g:availability>${p.stokta ? 'in_stock' : 'out_of_stock'}</g:availability>
<g:price>${Number(p.fiyat).toFixed(2)} TRY</g:price>
<g:brand>Çatonut</g:brand>
<g:condition>new</g:condition>
<g:identifier_exists>no</g:identifier_exists>
<g:google_product_category>${esc(gcat[p.kategori] || 'Food, Beverages & Tobacco > Food Items')}</g:google_product_category>
<g:product_type>${esc((cats.find(c => c.kod === p.kategori) || {}).ad || '')}</g:product_type>
</item>`).join('\n')}
</channel></rss>
`);
writeFileSync('robots.txt', `User-agent: *\nAllow: /\nDisallow: /ara.html\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Tamam: ${urls.length} adres sitemap'te (${all.length} ürün, ${cats.length} kategori).`);
