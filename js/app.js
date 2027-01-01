// Catonut vitrin sitesi: ürünler urunler.json dosyasından okunur, satın alma Shopier'de yapılır.
(async function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tl = n => Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
  const nl2p = s => esc(s).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  const q = new URLSearchParams(location.search);
  const page = document.body.dataset.page;
  const main = document.getElementById('icerik');
  const kod = document.body.dataset.kod;
  // Eski adresleri (urun.html?u=..., kategori.html?k=...) kalıcı sayfalara yönlendir
  if (!kod && page === 'urun' && q.get('u')) { location.replace('/urun/' + encodeURIComponent(q.get('u')) + '.html'); return; }
  if (!kod && page === 'kategori' && q.get('k')) { location.replace('/kategori/' + encodeURIComponent(q.get('k')) + '.html'); return; }

  let data;
  try { data = await (await fetch('/urunler.json', { cache: 'no-cache' })).json(); }
  catch (e) { main.innerHTML = '<section class="wrap"><p class="alert">Ürünler yüklenemedi, sayfayı yenileyin.</p></section>'; return; }
  const s = data.ayarlar || {}, cats = data.kategoriler || [], all = data.urunler || [], yorumlar = data.yorumlar || [];
  const catName = k => (cats.find(c => c.kod === k) || {}).ad || '';

  const logo = `<a class="logo" href="./" aria-label="Çatonut ana sayfa"><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><path d="M20 5c-9 0-15 7-15 16 0 8 7 14 15 14s15-6 15-14C35 12 29 5 20 5z" fill="#a0612f"/><path d="M6 17c4-6 9-8 14-8s10 2 14 8c-4-2-9-3-14-3S10 15 6 17z" fill="#5a3418"/><path d="M20 3v6" stroke="#5a3418" stroke-width="3" stroke-linecap="round"/><ellipse cx="14" cy="24" rx="3.5" ry="2.2" fill="#ffffff40"/></svg><span>ÇATO<b>NUT</b></span></a>`;
  document.getElementById('ust').innerHTML = `<div class="topbar">${s.trendyol_magaza ? `<a href="./#urunler">Trendyol'da da varız, <b>setlerde en uygun fiyat catonut.com'da</b></a>` : ''}${s.duyuru ? `<span>${esc(s.duyuru)}</span>` : ''}</div>
<header class="header"><div class="wrap head-row">${logo}
<form class="search" action="ara.html"><input name="q" placeholder="Ürün ara..." aria-label="Ürün ara" value="${esc(q.get('q'))}"><button>Ara</button></form>
<nav class="head-links">${s.shopier_magaza ? `<a href="${esc(s.shopier_magaza)}" rel="noopener">Mağazamız</a>` : ''}<a href="nasil-siparis-verilir.html">Nasıl Sipariş Verilir?</a><a href="kurumsal-satis.html">Kurumsal Satış</a><a href="iletisim.html">İletişim</a></nav></div>
<nav class="catnav"><div class="wrap"><a href="./">Ana Sayfa</a>${cats.map(c => `<a href="kategori/${esc(c.kod)}.html">${esc(c.ad)}</a>`).join('')}<a href="tarifler.html">Tarifler</a><a href="hakkimizda.html">Hakkımızda</a><a href="kurumsal-satis.html">Kurumsal Satış</a></div></nav></header>`;
  document.getElementById('alt').innerHTML = `<section class="trust"><div class="wrap trust-row"><div><b>Güvenli Kargo</b><span>Anlaşmalı kargo firmalarıyla gönderim</span></div><div><b>Güvenli Ödeme</b><span>Shopier güvencesiyle kartla ödeme</span></div><div><b>Taze Ürün</b><span>Yeni mahsul, özenli paketleme</span></div><div><b>Kolay İade</b><span>14 gün içinde iade hakkı</span></div></div></section>
<footer class="footer"><div class="wrap foot-grid"><div>${logo}<p>Terme'nin yağlı fındığından kavrulmuş iç fındık, fındık ezmesi ve kakaolu fındık kreması.</p><p class="foot-loc">Terme / Samsun, Türkiye</p></div>
<div><h4>Kategoriler</h4>${cats.map(c => `<a href="kategori/${esc(c.kod)}.html">${esc(c.ad)}</a>`).join('')}</div>
<div><h4>Kurumsal</h4><a href="hakkimizda.html">Hakkımızda</a><a href="nasil-siparis-verilir.html">Nasıl Sipariş Verilir?</a><a href="kurumsal-satis.html">Kurumsal ve Toptan Satış</a>${s.trendyol_magaza ? `<a href="${esc(s.trendyol_magaza)}" target="_blank" rel="noopener">Trendyol Mağazamız</a>` : ''}<a href="iletisim.html">İletişim</a><a href="findik-ezmesi-rehberi.html">Fındık Ezmesi Rehberi</a><a href="yagli-findik-nedir.html">Yağlı Fındık Nedir?</a><a href="findik-fiyatlari.html">Fındık Fiyatları</a><a href="iade.html">İade ve Değişim</a><a href="kvkk.html">KVKK Aydınlatma Metni</a></div>
<div><h4>İletişim</h4><p>${s.telefon ? esc(s.telefon) + "<br>" : ""}${esc(s.eposta)}</p><p class="social">${s.instagram ? `<a href="${esc(s.instagram)}" rel="noopener" target="_blank"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 4.7a5.1 5.1 0 100 10.2 5.1 5.1 0 000-10.2zm0 8.4a3.3 3.3 0 110-6.6 3.3 3.3 0 010 6.6zm5.3-9.8a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z"/></svg> @catonut_tr</a>` : ''}${s.facebook ? `<a href="${esc(s.facebook)}" rel="noopener" target="_blank"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M22 12a10 10 0 10-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0022 12z"/></svg> @catonut_tr</a>` : ''}</p></div>
</div><div class="wrap copy">© ${new Date().getFullYear()} Çatonut · Tüm hakları saklıdır.<span id="ziyaret-sayac-alani" data-hit-url="https://abacus.jasoncameron.dev/hit/catonut/ziyaret" data-get-url="https://abacus.jasoncameron.dev/get/catonut/ziyaret"> · Ziyaretçi sayısı: <b id="ziyaret-sayac">…</b></span><span class="copy-pay">Ödemeler Shopier güvencesiyle alınır.</span></div></footer>`;


  (async () => {
    const sayacEl = document.getElementById('ziyaret-sayac');
    const sayacAlani = document.getElementById('ziyaret-sayac-alani');
    if (!sayacEl || !sayacAlani) return;
    const hitUrl = sayacAlani.dataset.hitUrl;
    const getUrl = sayacAlani.dataset.getUrl;
    if (!hitUrl || !getUrl) { sayacAlani.style.display = 'none'; return; }
    const sayacAnahtari = 'ziyaret-sayildi';
    const onceSayildi = sessionStorage.getItem(sayacAnahtari) === '1';
    try {
      const r = await fetch(onceSayildi ? getUrl : hitUrl, { cache: 'no-store' });
      if (!r.ok) throw new Error(`Sayaç isteği başarısız: ${r.status}`);
      const j = await r.json();
      const n = Number(j?.value);
      if (!Number.isFinite(n)) throw new Error('Sayaç değeri yok');
      sayacEl.textContent = n.toLocaleString('tr-TR');
      if (!onceSayildi) sessionStorage.setItem(sayacAnahtari, '1');
    } catch {
      sayacAlani.style.display = 'none';
    }
  })();

  // Kimliksiz sayaç (çerez yok, kişi bilgisi yok): günlük ziyaret, geldiği yer, bakılan ürün, Satın Al tıklaması. Sonuçlar ziyaret.html'de
  (() => {
    let sahip = false, yeni = false;
    try { sahip = localStorage.getItem('sayma') === '1'; yeni = !sessionStorage.getItem('sayildi'); } catch { return; }
    if (sahip || !/(^|\.)catonut\.com$/.test(location.hostname) || navigator.webdriver) return;
    const t = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }).replace(/-/g, ''), ay = t.slice(0, 6);
    const say = a => { try { fetch('https://abacus.jasoncameron.dev/hit/catonut/' + a, { keepalive: true }).catch(() => {}); } catch {} };
    if (yeni) {
      try { sessionStorage.setItem('sayildi', '1'); } catch {}
      let r = ''; try { r = new URL(document.referrer).hostname; } catch {}
      r += ' ' + (q.get('utm_source') || '');
      const yer = [['instagram', /instagram/], ['google', /google/], ['bing', /bing/], ['trendyol', /trendyol/], ['shopier', /shopier/], ['facebook', /facebook|fb\./], ['yapayzeka', /chatgpt|openai|perplexity|claude|gemini/]].find(([, x]) => x.test(r));
      say('g-' + t); say('k-' + (yer ? yer[0] : r.trim() ? 'diger' : 'dogrudan') + '-' + ay);
    }
    if (kod && page === 'urun') say(`u-${kod}-${ay}`);
    document.addEventListener('click', e => {
      const a = e.target.closest('a'); if (!a) return;
      const p = a.textContent.trim() === 'Satın Al' && all.find(x => x.shopier_link === a.getAttribute('href'));
      if (p) { say('sg-' + t); say(`s-${p.kod}-${ay}`); } else if (a.classList.contains('wa-float') || a.classList.contains('wa-btn')) say('c-' + ay);
    });
  })();

  // Hafif WebP kopyası (scripts/kucuk-resim.py üretir); dosya yoksa asıl resme döner
  const hafif = (g, k = 'k') => { g = g || 'img/placeholder.svg'; const m = /^img\/(.+)\.jpg(\?.*)?$/.exec(g);
    return m ? `src="img/${k}/${esc(m[1].replace(/\//g, '-'))}.webp" onerror="this.onerror=null;this.src='${esc(g)}'"` : `src="${esc(g)}"`; };
  const buyBtn = (p, cls = '') => !p.stokta ? `<button class="btn ghost ${cls}" disabled>Tükendi</button>`
    : p.shopier_link ? `<a class="btn ${cls}" href="${esc(p.shopier_link)}" rel="noopener">Satın Al</a>`
    : `<a class="btn ${cls}" href="https://ig.me/m/catonut_tr" target="_blank" rel="noopener">Instagram'dan Sipariş Ver</a>`;
  const card = p => `<article class="card"><a href="urun/${esc(p.kod)}.html" class="card-img">${p.eski_fiyat ? `<span class="tag">%${Math.round((1 - p.fiyat / p.eski_fiyat) * 100)} İndirim</span>` : ''}<img ${hafif(p.gorsel)} alt="${esc(p.ad)}" loading="lazy" width="600" height="600"></a>
<div class="card-body"><a href="urun/${esc(p.kod)}.html" class="card-name">${esc(p.ad)}</a><div class="price">${p.eski_fiyat ? `<s>${tl(p.eski_fiyat)}</s>` : ''}<b>${tl(p.fiyat)}</b></div>${buyBtn(p)}</div></article>`;
  const grid = ps => ps.length ? `<div class="grid">${ps.map(card).join('')}</div>` : '<p class="empty">Bu bölümde henüz ürün yok.</p>';
  const setTitle = t => { if (!kod) document.title = t + ' | Çatonut'; };

  // Nasıl sipariş verilir? adımları (ana sayfa ve nasil-siparis-verilir.html)
  const ico = {
    sec: '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#f1e6d4"/><rect x="38" y="18" width="44" height="84" rx="8" fill="#5a3418"/><rect x="42" y="26" width="36" height="66" rx="3" fill="#fff"/><rect x="51" y="34" width="18" height="6" rx="2" fill="#9aa0a6"/><rect x="49" y="40" width="22" height="28" rx="4" fill="#8a1c22"/><rect x="51" y="47" width="18" height="12" rx="2" fill="#fbf6ee"/><circle cx="60" cy="53" r="3.5" fill="#a0612f"/><rect x="46" y="74" width="28" height="4" rx="2" fill="#2b1d12"/><rect x="50" y="82" width="20" height="6" rx="3" fill="#a0612f"/></svg>',
    tikla: '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#f1e6d4"/><rect x="18" y="40" width="84" height="30" rx="8" fill="#a0612f"/><text x="60" y="60" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="#fff">Satın Al</text><path d="M70 62l0 36 9-9 7 15 7-3-7-15 13 0z" fill="#2b1d12" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>',
    ode: '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#f1e6d4"/><rect x="16" y="34" width="68" height="44" rx="6" fill="#5a3418"/><rect x="16" y="44" width="68" height="9" fill="#2b1d12"/><rect x="24" y="62" width="22" height="5" rx="2" fill="#e9c27a"/><path d="M84 46l20 7v14c0 13-9 21-20 25-11-4-20-12-20-25V53z" fill="#5f7d2e" stroke="#fff" stroke-width="3"/><path d="M75 68l7 7 13-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    kargo: '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#f1e6d4"/><rect x="12" y="44" width="58" height="36" rx="3" fill="#a0612f"/><path d="M70 54h18l12 14v12H70z" fill="#5a3418"/><rect x="76" y="58" width="12" height="9" rx="1.5" fill="#f1e6d4"/><rect x="26" y="30" width="28" height="22" rx="2" fill="#e9c27a"/><path d="M40 30v22M26 41h28" stroke="#a0612f" stroke-width="2"/><circle cx="30" cy="82" r="8" fill="#2b1d12"/><circle cx="30" cy="82" r="3" fill="#f1e6d4"/><circle cx="86" cy="82" r="8" fill="#2b1d12"/><circle cx="86" cy="82" r="3" fill="#f1e6d4"/></svg>'
  };
  const adimlar = `<div class="steps-grid">${[
    ['sec', 'Ürününüzü seçin', 'Sitemizden fındık, fındık ezmesi, kakaolu krema veya yılbaşı paketini inceleyin.'],
    ['tikla', '“Satın Al”a dokunun', 'Ürünün Shopier mağazamızdaki sipariş sayfası açılır. Adedi seçip sepete ekleyin.'],
    ['ode', 'Güvenle ödeyin', 'Teslimat adresinizi girin, kredi veya banka kartınızla Shopier güvencesiyle ödeyin.'],
    ['kargo', 'Kapınıza gelsin', 'Siparişinizi taze hazırlayıp anlaşmalı kargo firmalarıyla gönderiyoruz; takip bilgisi size iletilir.']
  ].map(([k, b, t], i) => `<div class="step"><div class="step-ico">${ico[k]}<span class="step-no">${i + 1}</span></div><h3>${b}</h3><p>${t}</p></div>`).join('')}</div>`;
  // WhatsApp: urunler.json > ayarlar.whatsapp doluysa görünür (ör. "0532 123 45 67")
  const waNo = String(s.whatsapp || '').replace(/\D/g, '').replace(/^0/, '90').replace(/^(?!90)(\d{10})$/, '90$1');
  const wa = waNo.length >= 11;
  const waLink = msg => `https://wa.me/${waNo}?text=${encodeURIComponent(msg)}`;
  const waIco = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.9 11.9 0 004.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
  // Sohbet düğmesi: WhatsApp numarası varsa WhatsApp, yoksa Instagram mesajı açar
  const sohbet = wa ? { href: waLink('Merhaba, catonut.com üzerinden yazıyorum.'), ad: "WhatsApp'tan yazın", ico: waIco, cls: '' }
    : { href: 'https://ig.me/m/catonut_tr', ad: 'Bize sorun', cls: ' ig', ico: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg>' };
  if (!document.querySelector('.wa-float')) document.body.insertAdjacentHTML('beforeend', `<a class="wa-float${sohbet.cls}" href="${sohbet.href}" target="_blank" rel="noopener" aria-label="${sohbet.ad}">${sohbet.ico}<span>${sohbet.ad}</span></a>`);
  const wc = document.getElementById('wa-kart'); if (wc) wc.innerHTML = wa ? `<div class="info-card"><h3>WhatsApp</h3><p><a href="${waLink('Merhaba, catonut.com üzerinden yazıyorum.')}" target="_blank" rel="noopener">WhatsApp'tan mesaj gönderin</a></p><p class="muted">Hızlı sorular için</p></div>` : '';
  if (page === 'ana') {
    const img = k => (all.find(p => p.kategori === k) || {}).gorsel || 'img/placeholder.svg';
    const pic = c => hafif((all.find(p => p.kod === c) || {}).gorsel);
    const shop = esc(s.shopier_magaza || '#urunler');
    const ty = esc(s.trendyol_magaza || '');
    // Trendyol duyurusu: urunler.json > ayarlar.trendyol_magaza boşaltılırsa her yerden kalkar
    const tySlide = cls => ty ? `<a href="${ty}" target="_blank" rel="noopener" class="bn-ty ${cls}"><span class="bn-tyt"><small>Yeni satış noktamız</small><strong>Çatonut artık <em>Trendyol'da!</em></strong><span>Fındık ezmesi, kakaolu fındık kreması, kavrulmuş iç fındık, 3'lü ve 5'li setler Trendyol mağazamızda.</span><b class="btn">Trendyol mağazamıza git</b></span><img src="img/o/banner-trendyol-5li-set.webp" loading="lazy" alt="Çatonut 5'li set: fındık ezmesi, kakaolu krema, kavrulmuş ve naturel fındık, krokan"></a>` : '';
    main.innerHTML = `<section class="banner" aria-label="Kampanya"><div class="bn-slides"><a href="${shop}" rel="noopener" class="on"><picture><source media="(max-width:860px)" srcset="img/o/banner-banner-mobil.webp" width="900" height="900"><img src="img/o/banner-banner-1.webp" fetchpriority="high" width="1600" height="667" alt="Çatonut ürün ailesiyle tanışın: kakaolu fındık kreması, fındık ezmesi, kavrulmuş fındık ve fındık krokan"></picture></a>${yorumlar.map(y => `<a href="#yorumlar" class="bn-q">${y.gorsel ? `<img ${hafif(y.gorsel)} alt="" loading="lazy">` : '<span class="bn-qm" aria-hidden="true">“</span>'}<span class="bn-qt"><small>Müşterilerimiz ne diyor?</small><q>${esc(y.metin)}</q><b>@${esc(y.kullanici)}</b></span></a>`).join('')}${tySlide('')}<div class="bn-dots">${[...(ty ? [0] : []), 0, ...yorumlar].map((_, i) => `<button${i ? '' : ' class="on"'} aria-label="${i + 1}. görsel"></button>`).join('')}</div></div></section>
<section class="how-band" id="nasil-siparis"><div class="wrap how"><div class="how-head"><span class="how-tag">Kolay sipariş</span><h2>Nasıl sipariş verilir?</h2><p class="how-lead">4 kolay adımda siparişiniz yola çıksın.</p></div>${adimlar}<p class="how-more"><a href="nasil-siparis-verilir.html">Sipariş, ödeme ve kargo hakkında detaylı bilgi →</a></p></div></section>
<section class="hero"><div class="wrap hero-row"><div class="hero-text"><span class="eyebrow">Yağlı Fındıktan</span><h1>Karadeniz'den sofranıza<br><em>taze ve doğal</em> lezzet</h1><p>Siparişe göre kavrulan iç fındık, %85 fındıklı fındık ezmesi ve %40 fındıklı kakaolu fındık kreması. Özenle paketlenir, kapınıza gelir.</p><div class="hero-cta"><a class="btn big" href="#urunler">Alışverişe Başla</a><a class="btn big light" href="kategori/yilbasi-paketi.html">Yılbaşı Paketi</a><a class="btn big light" href="kategori/findik.html">Fındıkları İncele</a></div></div>
<div class="hero-pics"><img class="p1" ${pic('kavrulmus-ic-findik-500g')} loading="lazy" alt=""><img class="p2" ${pic('findik-ezmesi-350g')} loading="lazy" alt=""><img class="p3" ${pic('kakaolu-findik-kremasi')} loading="lazy" alt=""></div></div></section>
<section class="perks"><div class="wrap perk-row"><div><b>🌰 Yağlı fındıktan</b><span>Aroması yoğun, seçilmiş fındık</span></div><div><b>🌱 Tarladan sofraya</b><span>Kendi bahçemizden ve bölgemizin üreticilerinden</span></div><div><b>🔒 Güvenli ödeme</b><span>Shopier ile kart veya havale</span></div><div><b>🚚 Güvenli kargo</b><span>Anlaşmalı kargo firmalarıyla Türkiye'nin her yerine</span></div></div></section>
<section class="wrap"><h2 class="sec-title">Kategoriler</h2><div class="cats">${cats.map(c => `<a class="cat" href="kategori/${esc(c.kod)}.html"><img ${hafif(img(c.kod))} alt="" loading="lazy" width="600" height="600"><span>${esc(c.ad)}</span></a>`).join('')}</div></section>
<section class="wrap"><h2 class="sec-title">Öne Çıkan Ürünler</h2>${grid(all.filter(p => p.one_cikan))}</section>
<section class="guarantee"><div class="wrap g-row"><div class="g-text"><span class="eyebrow">Güvencemiz</span><h2>Ürünlerimize güveniyoruz</h2><p>Fındığımız kendi bahçemizden ve bölgemizin üreticilerinden gelir; siparişe göre kavrulur, özenle paketlenir. Her kavanozun ve her paketin arkasında duruyoruz; içiniz rahat sipariş verin.</p><a class="btn" href="iade.html">İade ve Değişim Koşulları</a></div><div class="g-items"><div><b>14 gün iade hakkı</b><span>Açılmamış ürünlerde, teslimattan itibaren 14 gün içinde gerekçe göstermeden iade.</span></div><div><b>Hasarlı ürüne yenisi</b><span>Kargoda zarar gören veya kusurlu çıkan ürünü yenisiyle değiştirir ya da ücretini iade ederiz.</span></div><div><b>Güvenli ödeme</b><span>Ödemeniz Shopier güvencesiyle alınır, kart bilgileriniz bizde tutulmaz.</span></div></div></div></section>
${yorumlar.length ? `<section class="wrap" id="yorumlar"><h2 class="sec-title">Müşterilerimiz ne diyor?</h2>${[yorumlar.filter(y => y.gorsel), yorumlar.filter(y => !y.gorsel)].filter(g => g.length).map((g, gi) => `<div class="reviews${gi ? '' : ' pics'}">${g.map(y => `<figure class="review">${y.gorsel ? `<img ${hafif(y.gorsel)} alt="@${esc(y.kullanici)} kullanıcısının paylaştığı Çatonut ürünleri" loading="lazy">` : ''}<blockquote>“${esc(y.metin)}”</blockquote><figcaption><b>@${esc(y.kullanici)}</b>${y.kaynak ? ` · ${esc(y.kaynak)}` : ''}</figcaption></figure>`).join('')}</div>`).join('')}</section>` : ''}
<section class="wrap" id="urunler"><h2 class="sec-title">Tüm Ürünler</h2>${grid(all)}</section>`;
    // Telefonda Trendyol görseli gösterilmez, dönen bannerdan çıkar
    if (ty && window.matchMedia?.('(max-width:860px)').matches) { main.querySelector('.bn-slides > .bn-ty').remove(); main.querySelector('.bn-dots button:last-child').remove(); }
    const sl = [...main.querySelectorAll('.bn-slides > a')], dots = [...main.querySelectorAll('.bn-dots button')];
    let cur = 0; const show = i => { cur = i; sl.forEach((a, j) => a.classList.toggle('on', j === i)); dots.forEach((d, j) => d.classList.toggle('on', j === i)); };
    dots.forEach((d, i) => d.addEventListener('click', () => show(i)));
    setInterval(() => show((cur + 1) % sl.length), 5000);
  } else if (page === 'kategori') {
    const k = kod || q.get('k'), name = catName(k) || 'Ürünler', cat = cats.find(c => c.kod === k) || {}; setTitle(name);
    main.innerHTML = `<section class="wrap"><nav class="crumbs"><a href="./">Ana Sayfa</a> / ${esc(name)}</nav><h1>${esc(name)}</h1>${cat.aciklama ? `<p class="lead">${esc(cat.aciklama)}${k === 'findik-ezmesi' ? ' <a href="findik-ezmesi-rehberi.html">Fındık ezmesi rehberi →</a> <a href="findik-ezmesi-ile-findik-kremasi-farki.html">Ezme ve krema farkı →</a>' : ''}</p>` : ''}${grid(all.filter(p => p.kategori === k))}</section>`;
  } else if (page === 'ara') {
    const t = (q.get('q') || '').toLocaleLowerCase('tr').trim(); setTitle('Arama');
    const duz = x => x.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const es = { cig: 'naturel', pure: 'ezme', puresi: 'ezme', cikolata: 'krema', cikolatali: 'krema', kuruyemis: 'findik', hediye: 'paket' };
    const kel = duz(t).split(/\s+/).filter(Boolean).map(k => es[k] || k);
    const res = kel.length ? all.filter(p => { const m = duz([p.ad, p.baslik, p.kisa].join(' ')); return kel.every(k => m.includes(k)); }) : [];
    main.innerHTML = `<section class="wrap"><h1>“${esc(q.get('q'))}” için sonuçlar</h1>${grid(res)}</section>`;
  } else if (page === 'urun') {
    const p = all.find(x => x.kod === (kod || q.get('u')));
    if (!p) { main.innerHTML = '<section class="wrap narrow"><h1>Ürün bulunamadı</h1><p><a href="./">Ana sayfaya dön</a></p></section>'; return; }
    setTitle(p.baslik || p.ad);
    const rel = all.filter(x => x.kategori === p.kategori && x.kod !== p.kod).slice(0, 4);
    main.innerHTML = `<section class="wrap"><nav class="crumbs"><a href="./">Ana Sayfa</a> / <a href="kategori/${esc(p.kategori)}.html">${esc(catName(p.kategori))}</a> / ${esc(p.ad)}</nav>
<div class="pd"><div class="pd-img"><img ${hafif(p.gorsel, 'o')} fetchpriority="high" alt="${esc(p.ad)}">${p.video ? `<video class="pd-video" src="${esc(p.video)}" poster="${esc(p.gorsel)}" autoplay muted loop playsinline preload="metadata" width="1080" height="1080" aria-label="${esc(p.ad)} videosu"></video>` : ''}</div>
<div class="pd-info"><h1>${esc(p.baslik || p.ad)}</h1><p class="lead">${esc(p.kisa)}</p>
<div class="price big">${p.eski_fiyat ? `<s>${tl(p.eski_fiyat)}</s>` : ''}<b>${tl(p.fiyat)}</b></div>
<p class="stock ${p.stokta ? 'in' : 'out'}">${p.stokta ? 'Stokta var' : 'Tükendi'}</p>
<div class="buy">${buyBtn(p, 'big')}${wa ? `<a class="btn wa-btn big" href="${waLink('Merhaba, ' + p.ad + ' hakkında bilgi almak istiyorum.')}" target="_blank" rel="noopener">${waIco} WhatsApp'tan Sorun</a>` : ''}</div>
<ul class="perks"><li>Ödeme Shopier güvencesiyle kredi/banka kartı ile</li><li>Anlaşmalı kargo firmalarıyla güvenli teslimat</li></ul></div></div>
<div class="pd-desc"><h2>Ürün Açıklaması</h2>${nl2p(p.aciklama)}</div>
${(p.sss || []).length ? `<div class="pd-desc sss"><h2>Sık Sorulan Sorular</h2>${p.sss.map(([s, c]) => `<h3>${esc(s)}</h3><p>${esc(c)}</p>`).join('')}</div>` : ''}
${rel.length ? `<h2 class="sec-title">Benzer Ürünler</h2>${grid(rel)}` : ''}</section>`;
  } else if (page === 'iletisim') {
    const ib = main.querySelector('.iletisim-bilgi'); if (ib) ib.innerHTML = `${s.telefon ? "Telefon: " + esc(s.telefon) + "<br>" : ""}E-posta: ${esc(s.eposta)}`;
  }
  const sa = document.getElementById('siparis-adimlari'); if (sa) sa.innerHTML = adimlar;
})();
