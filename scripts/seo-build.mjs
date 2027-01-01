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

const org = { '@type': 'Organization', name: 'Çatonut', alternateName: ['Catonut', 'ÇATONUT', 'Çato Nut', 'catonut_tr'], url: SITE + '/', email: s.eposta || undefined,
  sameAs: [s.instagram, s.facebook, s.shopier_magaza, s.trendyol_magaza].filter(Boolean) };

// <!--seo--> ... <!--/seo--> bloğu her derlemede yeniden yazılır
function seoHead({ title, desc, keywords = '', path, image, type = 'website', noindex = false, schema = [] }) {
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
  ];
  return '<!--seo-->\n' + tags.join('\n') + '\n<!--/seo-->';
}

function setHead(html, head, base) {
  // eski title/description veya önceki seo bloğunu kaldır
  html = html.replace(/<!--seo-->[\s\S]*?<!--\/seo-->\n?/, '')
    .replace(/<title>[\s\S]*?<\/title>\n?/, '')
    .replace(/<meta name="description"[^>]*>\n?/, '')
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
  'index.html': { path: '/', title: 'Yağlı Fındık, Fındık Ezmesi ve Kakaolu Fındık Kreması | Çatonut',
    desc: clip(`Terme'nin yağlı fındığından siparişe göre kavrulan iç fındık, %85 fındıklı fındık ezmesi ve kakaolu fındık kreması. Shopier güvencesiyle öde, anlaşmalı kargoyla güvenle kapına gelsin. Yılbaşı paketi ve hediyelik kutu seçeneklerini keşfedin.`),
    keywords: 'fındık, fındık ezmesi, fındık kreması, kakaolu fındık kreması, kavrulmuş fındık, iç fındık, yağlı fındık, karadeniz fındığı, terme fındığı, fındık ezmesi fiyat, fındık krokan, fındık seti, fındık hediyesi, findik ezmesi, findik kremasi, çatonut, catonut',
    schema: [{ '@context': 'https://schema.org', ...org }, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Çatonut', alternateName: ['Catonut', 'ÇATONUT'], url: SITE + '/',
      potentialAction: { '@type': 'SearchAction', target: SITE + '/ara.html?q={q}', 'query-input': 'required name=q' } }] },
  'kurumsal-satis.html': { path: '/kurumsal-satis.html', title: 'Kurumsal ve Toptan Satış | Çatonut',
    desc: 'Çatonut kurumsal hediye kutuları, toptan fındık, fındık ezmesi ve kakaolu fındık kreması. Firmanıza özel adet ve teslimat planı için teklif isteyin.',
    keywords: 'kurumsal hediye, toptan fındık, kurumsal yılbaşı hediyesi, toptan fındık ezmesi, bayilik' },
  'hakkimizda.html': { path: '/hakkimizda.html', title: 'Hakkımızda: Terme\'den Fındık Üreticisi | Çatonut',
    desc: 'Terme’de kurulmuş aile markası Çatonut: kendi bahçemizden ve bölgemizin üreticilerinden kavrulmuş iç fındık, fındık ezmesi ve kakaolu fındık kreması. Misyonumuz, vizyonumuz ve değerlerimiz.' },
  'findik-ezmesi-rehberi.html': { path: '/findik-ezmesi-rehberi.html', title: 'Fındık Ezmesi Nedir, Nasıl Tüketilir? | Çatonut Rehber', type: 'article',
    desc: 'Fındık ezmesi nedir, kakaolu fındık kremasından farkı ne, fındık oranına neden bakılmalı? Tüketim ve saklama önerileriyle kısa rehber.',
    image: (all.find(p => p.kategori === 'findik-ezmesi') || {}).gorsel,
    schema: [{ '@context': 'https://schema.org', '@type': 'Article', headline: 'Fındık Ezmesi Nedir, Nasıl Tüketilir?', inLanguage: 'tr',
      author: { '@type': 'Organization', name: 'Çatonut' }, publisher: { '@type': 'Organization', name: 'Çatonut' },
      mainEntityOfPage: SITE + '/findik-ezmesi-rehberi.html' }] },
  'findik-ezmesi-ile-findik-kremasi-farki.html': { path: '/findik-ezmesi-ile-findik-kremasi-farki.html', title: 'Fındık Ezmesi ile Fındık Kreması Farkı | Çatonut', type: 'article',
    desc: 'Ezmenin %85\'i fındık, kremanın %40\'ı. İçindekiler, tat ve alerjen farkı tek tabloda; hangisini seçeceğinize kolayca karar verin.',
    image: 'img/urunler/paket/ezme-krema.jpg',
    schema: [{ '@context': 'https://schema.org', '@type': 'Article', headline: 'Fındık Ezmesi ile Fındık Kreması Arasındaki Fark', inLanguage: 'tr',
      author: { '@type': 'Organization', name: 'Çatonut' }, publisher: { '@type': 'Organization', name: 'Çatonut' },
      mainEntityOfPage: SITE + '/findik-ezmesi-ile-findik-kremasi-farki.html' }] },
  'iletisim.html': { path: '/iletisim.html', title: 'İletişim ve Sipariş Soruları | Çatonut', desc: `Çatonut ile iletişime geçin: sipariş, toptan alım ve ürün soruları için ${s.eposta || 'bize yazın'}.` },
  'iade.html': { path: '/iade.html', title: 'İade ve Değişim Koşulları | Çatonut', desc: 'Çatonut iade ve değişim koşulları: açılmamış üründe 14 gün iade hakkı, iade kargosu bizden.' },
  'kvkk.html': { path: '/kvkk.html', title: 'KVKK Aydınlatma Metni | Çatonut', desc: 'Çatonut kişisel verilerin korunması (KVKK) aydınlatma metni.' },
  'nasil-siparis-verilir.html': { path: '/nasil-siparis-verilir.html', title: 'Nasıl Sipariş Verilir? | Çatonut',
    desc: 'Çatonut’tan 4 adımda sipariş: ürünü seçin, Satın Al’a dokunun, Shopier güvencesiyle ödeyin, anlaşmalı kargoyla kapınıza gelsin.' },
  'tesekkurler.html': { path: '/tesekkurler.html', title: 'Teşekkürler | Çatonut', desc: 'Mesajınız bize ulaştı.', noindex: true },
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

// Google'da kesilmemesi için başlık 60 karakteri geçmez; özet içerik + fiyat + sipariş bilgisi taşır
const ozelBaslik = { 'besli-set': "5'li Fındık Seti: Ezme, Krema, Fındık, Krokan | Çatonut", 'uclu-paket': "3'lü Fındık Paketi: Ezme, Krema, Kavrulmuş | Çatonut",
  'findik-ezmesi-350g': 'Fındık Ezmesi 350 g, %85 Fındık | Çatonut', 'kakaolu-findik-kremasi': 'Kakaolu Fındık Kreması 320 g, %40 Fındık | Çatonut',
  'set-2-ezme-2-krema-findik': "5'li Set: 2 Ezme, 2 Kakaolu Krema, Kavrulmuş | Çatonut", 'set-krokan-ezme-krema': "3'lü Set: Fındık Krokanı, Ezme, Kakaolu Krema | Çatonut" };
function kisaBaslik(p) {
  if (ozelBaslik[p.kod]) return ozelBaslik[p.kod];
  const t = String(p.baslik || p.ad).replace(/^ÇATONUT (Premium )?/, '');
  return (t + ' | Çatonut').length <= 60 ? t + ' | Çatonut' : clip(t, 60);
}
function urunOzeti(p) {
  const son = ` Fiyatı ${Number(p.fiyat).toLocaleString('tr-TR')} TL. Shopier'den kartla sipariş verin.`;
  const kisa = p.kod === 'set-krokan-ezme-krema' ? 'Fındık krokanı 400 g, fındık ezmesi 350 g ve kakaolu fındık kreması 320 g.' : p.kod === 'set-2-ezme-2-krema-findik' ? '2 fındık ezmesi 350 g, 2 kakaolu fındık kreması 320 g ve kavrulmuş iç fındık 500 g.' : String(p.kisa).trim();
  const ek = " Terme'den, Çatonut.";
  return (kisa + ek + son).length <= 155 ? kisa + ek + son : clip(kisa, 155 - son.length) + son;
}

// Ürün ve kategori anahtar kelimeleri: yalnızca üründe gerçekten olan şeyler; Türkçe ve Türkçe karaktersiz yazımlar
const kelime = {
  ezme: ['fındık ezmesi', 'fındık ezmesi fiyat', 'fındık ezmesi 350 g', 'fındık püresi', 'kahvaltılık fındık ezmesi', 'sürülebilir fındık ezmesi', 'findik ezmesi', 'fındık ezmesi satın al'],
  krema: ['kakaolu fındık kreması', 'fındık kreması', 'fındık kreması fiyatları', 'kakaolu krema', 'kahvaltılık fındık kreması', 'sürülebilir kakaolu fındık kreması', 'findik kremasi', 'kakaolu findik kremasi'],
  kavrulmus: ['kavrulmuş fındık', 'kavrulmuş iç fındık', 'kavrulmuş fındık fiyatı', 'yağlı fındık', 'iç fındık', 'karadeniz fındığı', 'terme fındığı', 'kavrulmus findik', 'yagli findik', 'ic findik'],
  naturel: ['naturel fındık', 'çiğ fındık', 'çiğ iç fındık', 'kavrulmamış fındık', 'cig findik'],
  krokan: ['fındık krokan', 'fındık krokanı', 'fındık krokan fiyat', 'krokan', 'findik krokan'],
};
function anahtar(metin) {
  const m = metin.toLocaleLowerCase('tr'), k = [];
  if (/ezme/.test(m)) k.push(...kelime.ezme);
  if (/krema/.test(m)) k.push(...kelime.krema);
  if (/kavrulmuş|3'lü paket/.test(m)) k.push(...kelime.kavrulmus);
  if (/naturel/.test(m)) k.push(...kelime.naturel);
  if (/krokan/.test(m)) k.push(...kelime.krokan);
  return [...new Set([...k, 'çatonut', 'catonut'])].join(', ');
}

// --- Ürün sayfaları ---
for (const d of ['urun', 'kategori']) if (existsSync(d)) rmSync(d, { recursive: true });
for (const p of all) {
  const path = `/urun/${p.kod}.html`, cat = cats.find(c => c.kod === p.kategori) || {};
  const isYilbasi = p.kategori === 'yilbasi-paketi' || p.kod === 'yilbasi-paketi';
  const title = isYilbasi
    ? 'Yılbaşı Paketi – 3 Ürünlü Fındık Hediyelik Kutu | Çatonut'
    : kisaBaslik(p);
  const desc = isYilbasi
    ? clip('Yılbaşı paketi: %85 fındık ezmesi, kakaolu fındık kreması ve kavrulmuş iç fındık tek kutuda. Yılbaşı hediyesi ve kurumsal hediye için özel paket.')
    : urunOzeti(p);
  const keywords = isYilbasi
    ? 'yılbaşı paketi, yılbaşı hediyesi, yılbaşı hediye kutusu, fındık hediyesi, kurumsal hediye, fındık krokan, fındıklı çikolata'
    : anahtar(p.ad);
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
  let html = setHead(tpl('urun', p.kod), seoHead({ title, desc, keywords, path, image: p.gorsel, type: 'product', schema }), true);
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
  const isYilbasiCategory = c.kod === 'yilbasi-paketi';
  const desc = isYilbasiCategory
    ? clip('Yılbaşı paketi kategorisi: 3 ürünlü hediyelik kutu, 999 TL kampanya fiyatı (eski fiyat 1098 TL). Yılbaşı hediyesi ve kurumsal hediye için ideal seçenek.')
    : clip(c.aciklama || `Çatonut ${c.ad}: ${ps.map(p => p.ad).join(', ') || 'yakında'}. Terme\'nin yağlı fındığından, Shopier güvencesiyle sipariş verin.`);
  const title = isYilbasiCategory ? 'Yılbaşı Paketi ve Yılbaşı Hediyesi | Çatonut' : ({ findik: 'Yağlı Fındık ve Kavrulmuş İç Fındık | Çatonut', 'findik-ezmesi': 'Fındık Ezmesi, %85 Fındıklı | Çatonut', 'kakaolu-findik-kremasi': 'Kakaolu Fındık Kreması, %40 Fındıklı | Çatonut', 'findik-setleri': 'Fındık Setleri: Ezme, Krema ve Fındık Paketleri | Çatonut' })[c.kod] || `${c.ad} | Çatonut`;
  const keywords = isYilbasiCategory
    ? 'yılbaşı paketi, yılbaşı hediyesi, yılbaşı hediye kutusu, fındık hediyesi, kurumsal hediye, fındık krokan, fındıklı çikolata'
    : c.kod === 'findik' ? anahtar('kavrulmuş') : anahtar(c.ad + ' ' + (c.kod === 'findik-setleri' ? 'ezme krema kavrulmuş naturel krokan' : ''));
  const schema = [{ '@context': 'https://schema.org', '@type': 'ItemList', name: c.ad,
    itemListElement: ps.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/urun/${p.kod}.html`, name: p.ad })) }];
  let html = setHead(tpl('kategori', c.kod), seoHead({ title, desc, keywords, path, image: (ps[0] || {}).gorsel, schema }), true);
  write(path.slice(1), await prerender(html, path));
  urls.push({ loc: path, pri: '0.7' });
}

// --- Tarifler (tarifler.json) ---
// "gorsel" alanına yemeğin gerçek fotoğrafı eklenince Google tarif kartı (Recipe şeması) kendiliğinden açılır
const tarifler = existsSync('tarifler.json') ? JSON.parse(readFileSync('tarifler.json', 'utf8')) : [];
if (existsSync('tarif')) rmSync('tarif', { recursive: true });
const govdeli = (kod, ic) => tpl('tarif', kod).replace(/<main id="icerik">[\s\S]*?<\/main>(<!--\/icerik-->)?/, () => `<main id="icerik">${ic}</main>`);
for (const t of tarifler) {
  const path = `/tarif/${t.kod}.html`, p = all.find(x => x.kod === t.urun) || {};
  const ic = `<article class="wrap narrow prose"><nav class="crumbs"><a href="./">Ana Sayfa</a> / <a href="tarifler.html">Tarifler</a> / ${esc(t.ad)}</nav>
<h1>${esc(t.ad)}</h1><p>${esc(t.ozet)}</p>${t.gorsel ? `<img src="${esc(t.gorsel)}" alt="${esc(t.ad)}" style="width:100%;height:auto;border-radius:12px">` : ''}
<p><b>${esc(t.sure)}</b> · ${esc(t.kisi)}</p>
<h2>Malzemeler</h2><ul>${t.malzeme.map(m => `<li>${esc(m)}</li>`).join('')}</ul>
<h2>Yapılışı</h2><ol>${t.adim.map(a => `<li>${esc(a)}</li>`).join('')}</ol>
<p>${esc(t.ipucu)}</p><p><b>Alerjen:</b> ${esc(t.alerjen)}</p>
<h2>Bu tarifte kullandığımız ürün</h2><p>${esc(p.ad)}, ${Number(p.fiyat).toLocaleString('tr-TR')} TL.</p><p><a class="btn" href="urun/${esc(p.kod)}.html">Ürünü incele</a></p>
<h2>Diğer tarifler</h2><ul>${tarifler.filter(x => x !== t).slice(0, 4).map(x => `<li><a href="tarif/${x.kod}.html">${esc(x.ad)}</a></li>`).join('')}</ul></article>`;
  const yazar = { '@type': 'Organization', name: 'Çatonut' };
  const schema = [t.gorsel ? { '@context': 'https://schema.org', '@type': 'Recipe', name: t.ad, description: t.ozet, image: [abs(t.gorsel)], author: yazar, totalTime: t.pt, recipeYield: t.kisi, inLanguage: 'tr',
      recipeIngredient: t.malzeme, recipeInstructions: t.adim.map(x => ({ '@type': 'HowToStep', text: x })) }
    : { '@context': 'https://schema.org', '@type': 'Article', headline: t.ad + ' Tarifi', author: yazar, publisher: yazar, inLanguage: 'tr', mainEntityOfPage: SITE + path }];
  write(path.slice(1), await prerender(setHead(govdeli(t.kod, ic), seoHead({ title: `${t.ad} Tarifi | Çatonut`, desc: clip(t.ozet), path, image: t.gorsel || p.gorsel, type: 'article', schema }), true), path));
  urls.push({ loc: path, pri: '0.6' });
}
if (tarifler.length) {
  const path = '/tarifler.html', ic = `<section class="wrap narrow prose"><nav class="crumbs"><a href="./">Ana Sayfa</a> / Tarifler</nav><h1>Fındıklı Tarifler</h1>
<p>Fındık ezmesi, kakaolu fındık kreması ve kavrulmuş fındıkla evde yapılan tarifler.</p>
<div class="tarifler">${tarifler.map(t => `<a href="tarif/${t.kod}.html"><b>${esc(t.ad)}</b><span>${esc(t.sure)} · ${esc(t.kisi)}</span><p>${esc(t.ozet)}</p></a>`).join('')}</div>
<p>Bütün fındık küçük çocuklarda boğulmaya yol açabilir. 5 yaşından küçüklere bütün fındık vermeyin.</p></section>`;
  write('tarifler.html', await prerender(setHead(govdeli('tarifler', ic), seoHead({ title: 'Fındıklı Tarifler: Ezmeli, Kremalı, Kurabiye | Çatonut', desc: 'Fındık ezmeli kurabiye, yulaf lapası, hurma topları ve kakaolu fındık kremalı krep: ölçülü, kısa ve evde yapılan fındıklı tarifler.', path, image: 'img/urunler/uclu-paket.jpg',
    schema: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Fındıklı tarifler', itemListElement: tarifler.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/tarif/${t.kod}.html`, name: t.ad })) }] }), true), path));
  urls.push({ loc: path, pri: '0.7' });
}

// --- Fiyat ve bilgi sayfaları (fiyatlar urunler.json'dan gelir, elle yazılmaz) ---
{
  const u = k => all.find(p => p.kod === k), tl = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
  const satir = (k, ad, gram) => { const p = u(k); return p ? `<tr><th><a href="urun/${k}.html">${ad}</a></th><td>${gram.toLocaleString('tr-TR')} g</td><td>${tl(p.fiyat)}</td><td>${tl(p.fiyat / gram * 1000)}</td></tr>` : ''; };
  const tablo = r => `<div style="overflow-x:auto"><table class="fark" style="width:100%;border-collapse:collapse;text-align:left"><thead><tr><th>Ürün</th><th>Net</th><th>Fiyat</th><th>1 kg karşılığı</th></tr></thead><tbody>${r}</tbody></table></div>`;
  const bilgi = [
    { kod: 'findik-fiyatlari', kirinti: 'Fındık fiyatları', title: 'Fındık Ezmesi, Krema ve Kavrulmuş Fındık Fiyatı | Çatonut',
      h1: 'Fındık Ezmesi, Fındık Kreması ve Kavrulmuş Fındık Fiyatları',
      desc: `Fındık ezmesi 350 g ${tl(u('findik-ezmesi-350g').fiyat)}, kakaolu fındık kreması 320 g ${tl(u('kakaolu-findik-kremasi').fiyat)}, kavrulmuş iç fındık 500 g ${tl(u('kavrulmus-ic-findik-500g').fiyat)}. 1 kg karşılıkları ve set fiyatları.`,
      image: 'img/urunler/uclu-paket.jpg',
      ic: `<p>Aşağıdaki tablolar catonut.com'daki güncel satış fiyatlarıdır. Kavanozların gramajı farklı olduğu için 1 kilogram karşılığını da yazdık, karşılaştırması kolay olsun.</p>
<h2>Kavrulmuş fındık fiyatı</h2>${tablo(satir('kavrulmus-ic-findik-500g', 'Kavrulmuş iç fındık 500 g', 500) + satir('ikili-kavrulmus-findik', 'Kavrulmuş iç fındık 1 kg (2 x 500 g)', 1000) + satir('set-3-findik', 'Kavrulmuş iç fındık 1,5 kg (3 x 500 g)', 1500))}
<h2>Fındık ezmesi fiyatı</h2>${tablo(satir('findik-ezmesi-350g', 'Fındık ezmesi 350 g', 350) + satir('ikili-findik-ezmesi', '2 kavanoz fındık ezmesi', 700) + satir('set-3-ezme', '3 kavanoz fındık ezmesi', 1050) + satir('set-4-ezme', '4 kavanoz fındık ezmesi', 1400))}
<h2>Kakaolu fındık kreması fiyatı</h2>${tablo(satir('kakaolu-findik-kremasi', 'Kakaolu fındık kreması 320 g', 320) + satir('ikili-kakaolu-krema', '2 kavanoz kakaolu fındık kreması', 640) + satir('uclu-kakaolu-krema', '3 kavanoz kakaolu fındık kreması', 960) + satir('set-4-krema', '4 kavanoz kakaolu fındık kreması', 1280))}
<h2>Kargo ücreti</h2><p>1.000 TL altındaki siparişlerde kargo 100 TL, 1.000 TL ve üzerinde ücretsizdir.</p>
<h2>Fındık fiyatı neden değişir?</h2><ul><li>Kabuklu fındığın içi, toplam ağırlığın aşağı yukarı yarısıdır. Bu yüzden iç fındığın kilosu kabuklununkinin kabaca iki katıdır.</li><li>Kavrulunca fındık su kaybeder, kilosu hafifler. Kavrulmuş fındık çiğden bu nedenle pahalıdır.</li><li>Ezmede ve kremada fındık oranı fiyatı belirler. Etikette yüzdeye bakın.</li></ul>
<p><a class="btn" href="kategori/findik-setleri.html">Bütün setleri gör</a></p>` },
    { kod: 'yagli-findik-nedir', kirinti: 'Yağlı fındık nedir', title: 'Yağlı Fındık Nedir, Nasıl Anlaşılır? | Çatonut',
      h1: 'Yağlı Fındık Nedir, Nasıl Anlaşılır?',
      desc: 'Yağlı fındık nedir, kavrulunca zarı neden kolay çıkar, çiğ ve kavrulmuş fındık nasıl saklanır? Alırken bakılacak noktalarla kısa rehber.',
      image: u('kavrulmus-ic-findik-500g').gorsel,
      ic: `<p>Yağlı fındık, Karadeniz'de tombul çeşidi için kullanılan addır. Yağı boldur, içi yuvarlak ve dolgundur, kavrulunca zarını kolay bırakır. Fındık ezmesi ve çerezlik fındık için bu yüzden tercih edilir.</p>
<h2>Yağlı fındık nasıl anlaşılır?</h2><ul><li>Şekli yuvarlağa yakındır. Uzun ya da köşeli taneler çoğunlukla başka çeşittir.</li><li>Kavrulduktan sonra avuçta ovunca kahverengi zarı büyük ölçüde dökülür.</li><li>Kırınca içi dolu ve açık krem renktedir, ağızda yağlı bir tat bırakır.</li><li>Acı ya da boya gibi bir koku varsa fındığın yağı bozulmuştur, almayın.</li></ul>
<h2>Çiğ fındık mı, kavrulmuş fındık mı?</h2><p>Çiğ (naturel) fındık daha yumuşak ve süt tadına yakındır, daha uzun dayanır. Kavrulmuş fındık çıtırdır ve kokusu belirgindir, açıldıktan sonra daha çabuk tüketmek gerekir. Tatlı, kek ve ezme için kavrulmuş olan daha çok koku verir.</p>
<h2>Çiğ fındık evde nasıl kavrulur?</h2><p>Fırını 150 dereceye ısıtın, fındığı tek sıra yayın. Arada karıştırarak 12-15 dakika kavurun. Rengi koyulaşmadan çıkarın, soğudukça çıtırlaşır.</p>
<h2>Kavrulmuş fındık nasıl saklanır?</h2><p>Ağzı sıkı kapanan bir kapta, serin, kuru ve ışık almayan yerde saklayın. Uzun süre duracaksa buzdolabına ya da derin dondurucuya koyabilirsiniz. Kabı açmadan önce oda sıcaklığına gelmesini bekleyin, yoksa nemlenir.</p>
<h2>Çatonut'un fındığı nereden geliyor?</h2><p>Kendi bahçemizden ve bölgemizin üreticilerinden. Siparişe göre kavrulup 500 g paketlerde gönderilir.</p>
<p>Fındık alerji yapabilir. Bütün fındık küçük çocuklarda boğulmaya yol açabilir, 5 yaşından küçüklere bütün fındık vermeyin.</p>
<p><a class="btn" href="urun/kavrulmus-ic-findik-500g.html">Kavrulmuş iç fındığı incele</a></p><p><a href="findik-fiyatlari.html">Fındık fiyatlarına bakın</a></p>` },
  ];
  for (const b of bilgi) {
    const path = `/${b.kod}.html`, yz = { '@type': 'Organization', name: 'Çatonut' };
    const ic = `<article class="wrap narrow prose"><nav class="crumbs"><a href="./">Ana Sayfa</a> / <a href="findik-ezmesi-rehberi.html">Rehber</a> / ${b.kirinti}</nav><h1>${esc(b.h1)}</h1>${b.ic}</article>`;
    write(b.kod + '.html', await prerender(setHead(govdeli(b.kod, ic), seoHead({ title: b.title, desc: clip(b.desc), path, image: b.image, type: 'article',
      schema: [{ '@context': 'https://schema.org', '@type': 'Article', headline: b.h1, inLanguage: 'tr', author: yz, publisher: yz, mainEntityOfPage: SITE + path }] }), true), path));
    urls.push({ loc: path, pri: '0.7' });
  }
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
// Alışveriş aramasında ürün adı başta olsun, marka sonda kalsın
const feedBaslik = p => String(p.baslik || p.ad).replace(/^ÇATONUT (Premium )?/, '').replace(/Kakaolu Krema/g, 'Kakaolu Fındık Kreması') + ' – Çatonut';
const feedTur = p => ({ 'findik': 'Kuruyemiş > Fındık > Kavrulmuş İç Fındık', 'findik-ezmesi': 'Kahvaltılık > Sürülebilir > Fındık Ezmesi', 'kakaolu-findik-kremasi': 'Kahvaltılık > Sürülebilir > Kakaolu Fındık Kreması',
  'findik-setleri': 'Kahvaltılık > Fındık Setleri', 'yilbasi-paketi': 'Hediyelik > Yılbaşı Paketi' })[p.kategori] || 'Fındık';
const strip = t => String(t || '').replace(/\s+/g, ' ').trim();
writeFileSync('google-urunler.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>Çatonut</title><link>${SITE}/</link><description>Çatonut ürünleri</description>
${all.map(p => `<item>
<g:id>${esc(p.kod)}</g:id>
<title>${esc(feedBaslik(p))}</title>
<description>${esc(clip(strip(p.aciklama || p.kisa), 4900))}</description>
<link>${SITE}/urun/${esc(p.kod)}.html</link>
<g:image_link>${esc(abs(p.gorsel))}</g:image_link>
${(p.ek_gorseller || []).map(g => `<g:additional_image_link>${esc(abs(g))}</g:additional_image_link>\n`).join('')}<g:availability>${p.stokta ? 'in_stock' : 'out_of_stock'}</g:availability>
${p.eski_fiyat > p.fiyat ? `<g:price>${Number(p.eski_fiyat).toFixed(2)} TRY</g:price>\n<g:sale_price>${Number(p.fiyat).toFixed(2)} TRY</g:sale_price>` : `<g:price>${Number(p.fiyat).toFixed(2)} TRY</g:price>`}
<g:shipping><g:country>TR</g:country><g:price>${p.fiyat >= 1000 ? '0.00' : '100.00'} TRY</g:price></g:shipping>
<g:brand>Çatonut</g:brand>
<g:condition>new</g:condition>
<g:identifier_exists>no</g:identifier_exists>
<g:google_product_category>${esc(gcat[p.kategori] || 'Food, Beverages & Tobacco > Food Items')}</g:google_product_category>
<g:product_type>${esc(feedTur(p))}</g:product_type>
</item>`).join('\n')}
</channel></rss>
`);
writeFileSync('robots.txt', `User-agent: *\nAllow: /\nDisallow: /ara.html\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Tamam: ${urls.length} adres sitemap'te (${all.length} ürün, ${cats.length} kategori).`);
