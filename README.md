# paraNerde

**Paran nereye gidiyor?** Harcamalarını birkaç saniyede yaz; günlük, haftalık ve aylık raporlarla paranın nereye aktığını sakin sakin gör.

> Taslak sürüm (v0.1). Temel akış çalışıyor, geliştirmeler yolda.

<p>
  <img src="docs/bugun.png" width="260" alt="Bugün ekranı">
  <img src="docs/rapor.png" width="260" alt="Haftalık rapor">
  <img src="docs/koyu-tema.png" width="260" alt="Koyu tema, aylık rapor">
</p>

## Neler var

- **Hızlı kayıt:** Tutar, kategori, not, tarih. `1.250,50` gibi Türkçe yazımı anlar.
- **Bugün ekranı:** Bugün ne harcadın, ay ne durumda, ay sonuna kadar günde ne kadar harcayabilirsin.
- **Raporlar:** Günlük / haftalık / aylık. Kategori dağılımı, günlere göre grafik, önceki dönemle kıyas (süren dönemde geçen dönemin *aynı günleriyle*), kısa özetler.
- **Defter:** Tüm kayıtlar gün gün; arama ve kategori filtresi.
- **Gün kapatma ritüeli:** Her akşam “Bugünü kapat” ile günü gözden geçir, nasıl geçtiğini işaretle, seriyi büyüt. Haftalık şerit ve seri sayacı her gün geri gelmen için.
- **Günün sözü:** Her gün bir atasözü.
- **Açık & koyu tema:** Fildişi–zümrüt–pirinç ve gece yeşili.
- **Uygulama gibi:** Telefonda “Ana ekrana ekle” ile kurulur, internet olmadan da açılır (PWA).
- **Gizlilik:** Hesap yok, sunucu yok. Veriler yalnızca senin cihazında durur. Ayarlar'dan yedek alıp geri yükleyebilirsin.

## Çalıştırma

Derleme adımı yok; düz HTML, CSS ve JavaScript.

```bash
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini aç. Denemek için **Ayarlar → Örnek verilerle dene**.

## Yayın

`main` dalına her gönderimde `.github/workflows/pages.yml` uygulamayı GitHub Pages'e yayınlar. İlk seferde depo ayarlarından **Settings → Pages → Source: GitHub Actions** seçili olmalı.

## Proje yapısı

```
index.html             Uygulama kabuğu
css/style.css          Tasarım (renkler en üstte, değişkenler halinde)
js/app.js              Tüm mantık: veri, raporlar, ekranlar
sw.js                  Çevrimdışı çalışma
manifest.webmanifest   Ana ekrana ekleme bilgileri
icons/                 Uygulama ikonları
```

## Yol haritası

- [ ] Akşam hatırlatma bildirimi
- [ ] Gelir kaydı ve “ay sonunda ne kaldı?”
- [ ] Kategori bazlı bütçeler
- [ ] Düzenli ödemeler (kira, abonelik) otomatik eklensin
- [ ] Unutulan günü ertesi sabah kapatabilme
- [ ] Hesap ve cihazlar arası eşitleme
- [ ] Aylık özet kartı (paylaşılabilir)
- [ ] Mobil uygulama (iOS / Android)
