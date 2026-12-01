# paraNerde

**Paran nereye gidiyor?** Harcamalarını birkaç saniyede yaz; günlük, haftalık ve aylık raporlarla paranın nereye aktığını sakin sakin gör.

> Sürüm 0.5. Temel akış çalışıyor, geliştirmeler yolda.

<p>
  <img src="docs/bugun.png" width="260" alt="Bugün ekranı">
  <img src="docs/rapor.png" width="260" alt="Haftalık rapor">
  <img src="docs/koyu-tema.png" width="260" alt="Koyu tema, aylık rapor">
</p>

## Neler var

- **Hızlı kayıt:** Tutar, kategori, not, tarih. `1.250,50` gibi Türkçe yazımı anlar.
- **Bugün ekranı:** Bugün ne harcadın, ay ne durumda, ay sonuna kadar günde ne kadar harcayabilirsin.
- **Gelir:** Maaş ve diğer gelirler; ana ekranda “bu ay elinde kalan” (gelir − harcama − birikim).
- **Birikim:** Altın (gram, çeyrek, yarım, tam, cumhuriyet), gümüş, döviz, nakit, fon. Kaç tane, kaçtan aldığın ve ortalama alış fiyatı. Bozdurduğunda ya da harcadığında “Birikimden kullan” ile düşülür.
- **Canlı altın ve döviz kuru (telefon uygulaması):** Fiyatlar [Altınkaynak](https://www.altinkaynak.com/)'ın açık verisinden alınır. Birikimin bugünkü değeri, kâr/zarar ve “Piyasa” tablosu; birikim eklerken güncel satış fiyatı tek dokunuşla yazılır. İnternet yoksa uygulama normal çalışır, kur kısmı son bilinen değeri ve saatini gösterir. (Altınkaynak verisi tarayıcıdan çağrılmaya izin vermediği için web sürümünde canlı kur yoktur.)
- **Kira:** Ayarlar'da “Kirada mı oturuyorsun?” → Evet dersen kira tutarı ve ödeme günü girilir; her ay deftere yazılır ve aylık bütçeden düşülür.
- **Sabit giderler:** Kira, fatura, abonelik… Bir kere girilir, her ay ödeme gününde deftere kendiliğinden yazılır; yaklaşanlar ana ekranda görünür, bütçe hesabına katılır.
- **Raporlar:** Günlük / haftalık / aylık. Kategori dağılımı, günlere göre grafik, önceki dönemle kıyas (süren dönemde geçen dönemin *aynı günleriyle*), kısa özetler.
- **Defter:** Tüm kayıtlar gün gün; arama ve kategori filtresi.
- **Gün kapatma ritüeli:** Her akşam “Bugünü kapat” ile günü gözden geçir, nasıl geçtiğini coinlerle işaretle, seriyi büyüt. Dünü unuttuysan ertesi gün öğlene kadar kapatıp serini kurtarabilirsin.
- **Akşam hatırlatması (telefon uygulaması):** Seçtiğin saatte bildirim; o günü kapattıysan rahatsız etmez.
- **Coin kasası:** Günü kapat +1, harcamasız gün +2, her 7 günlük seri +5, her 30 günlük seri +15. Seviyeler: Çırak → Kalfa → Usta → Sarraf → Hazinedar.
- **Ayın özeti:** Ay bitince ana ekranda “… nasıl geçti?” kartı: toplam, geçen ayla kıyas, en çok nereye gitti, gelir/birikim/kalan, kapatılan günler, harcamasız günler, coinler, ruh hâli. Paylaşılabilir görsel (tutarlar isteğe bağlı).
- **Kategori bütçeleri:** Her kategoriye aylık sınır; dolmaya yaklaşınca ve aşınca uyarı, raporda bütçeye göre çubuk.
- **Günün sözü:** Her gün bir atasözü.
- **Açık & koyu tema:** Fildişi–zümrüt–pirinç ve gece yeşili.
- **Uygulama gibi:** Android için APK, iPhone için Xcode projesi hazır (Capacitor). Web sürümü de “Ana ekrana ekle” ile kurulur, internet olmadan açılır (PWA).
- **Gizlilik:** Hesap yok, sunucu yok. Veriler yalnızca senin cihazında durur. Ayarlar'dan yedek alıp geri yükleyebilirsin.

## Telefonda deneme

### Android
1. GitHub'da **Actions → Android APK** altındaki en son başarılı çalışmaya gir, en alttaki **paraNerde-android** dosyasını indir (zip içinden `app-debug.apk` çıkar).
2. APK'yı telefona at ve aç. Telefon “bilinmeyen uygulama” uyarısı verirse, dosyayı açtığın uygulamaya (ör. Dosyalar, Chrome) **bu kaynaktan yüklemeye izin ver**.
3. Play Protect uyarısında **Yine de yükle** de. Uygulama Play Store'dan gelmediği için bu uyarı normaldir.

### iPhone
Apple, mağaza dışından uygulama kurmaya izin vermediği için iki yol var:
- **Ana ekrana ekle (en kolayı):** Uygulamanın web adresini iPhone'da **Safari** ile aç → Paylaş → **Ana Ekrana Ekle**. İkonuyla, tam ekran bir uygulama gibi açılır, internet olmadan da çalışır.
- **Gerçek iOS uygulaması:** Bir Mac ve Xcode gerekir. `npm install` → `npm run ios` ile Xcode açılır; **Signing & Capabilities**'te Apple kimliğini seç, iPhone'u kabloyla bağla ve ▶ ile kur. Ücretsiz Apple kimliğiyle kurulan uygulama 7 gün çalışır; TestFlight ile başkalarına dağıtmak için Apple Developer Program (yıllık ücretli) gerekir.

### Elle derleme
```bash
npm install
npm run android   # android/app/build/outputs/apk/debug/app-debug.apk
```
Android SDK (API 35) ve JDK 21 gerekir.

## Çalıştırma

Web sürümünde derleme adımı yok; düz HTML, CSS ve JavaScript.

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
css/fonts.css, fonts/  Uygulamaya gömülü yazı tipleri
sw.js                  Çevrimdışı çalışma
manifest.webmanifest   Ana ekrana ekleme bilgileri
icons/                 Web ikonları
assets/                Telefon ikonu ve açılış ekranı kaynakları
android/, ios/         Capacitor ile üretilen telefon projeleri
scripts/               Derleme ve yazı tipi betikleri
```

## Yol haritası

- [ ] Hesap ve cihazlar arası eşitleme
- [ ] iPhone'da hatırlatma (Web Push ya da iOS uygulaması)
- [ ] App Store ve Google Play'e yayın (öncesinde Altınkaynak verisinin kullanım koşulları/izni netleştirilmeli)
