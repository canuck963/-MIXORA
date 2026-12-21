# MIXORA ilerleme kaydı — 21 Aralık 2026

## Bu turda tamamlanan gerçek geliştirme
- `assets/mix-core.js`: `MixCore.MAX_CLIPS=64` sınırı eklendi. `plan()`, dizi olmayan çizelgeyi ve 64'ten fazla klibi scheduler düğümleri/otomasyon eğrileri oluşturulmadan önce reddeder.
- `Remix.html` ve `remix.html`: Manuel bölüm ekleme eylemi aynı sınırı kullanıcıya anlaşılır mesajla uygular. Böylece 65. klip planlama sırasında istisna üretmek yerine eklenmeden durdurulur.
- `tests/mix-core.test.cjs`: 64 sınırı, aşırı klip sayısı ve dizi olmayan giriş regresyon testleri eklendi.
- Bu sınır iPhone/Safari gibi bellek ve AudioNode bütçesi kısıtlı tarayıcılarda kontrolsüz çizelge büyümesini önlemek içindir; var olan ses/efekt/WSOLA işlevlerini değiştirmez.

## Depo incelemesi
- PR #1 hâlâ açık ve taslak; iki kaynak, crossfade, WAV ve iPhone Safari doğrulaması şart.
- Issue #2 hâlâ açık; üç ayrı Duygusal/Enerjik/Sinematik timeline, preview/WAV tutarlılığı ve gerçek cihaz testleri şart.
- PR #20 head `2ddf593a8562fe02df5fec8fe5835cfa44b36faf` için Actions run #50634030991 başarılı: Node testleri, JS syntax, Python unittest, Chromium ve WebKit.
- PR #20'nin mevcut değişiklikleri bu dalın tabanı olarak korundu; bu dal yeni bir takip dalıdır.
- PR #20 tabanındaki ağaçta `AGENTS.md` bulunamadı.

## Bu turda doğrulanmayanlar
- Yeni commit için GitHub Actions henüz çalıştırılmadı; CI sonucu bekleniyor.
- Bu çalışma ortamında yerel checkout bulunmadığından yerel Node/Python/browser/build komutları çalıştırılmadı.
- Gerçek ses dosyalarıyla dinleme ve fiziksel iPhone Safari testi yapılmadı.
- 64 klip sınırı bir kaynak lisansı, gerçek müzik kalitesi veya production-ready garantisi değildir.

## Sonraki işler
1. Yeni PR head CI'sinin Node, syntax, Python, Chromium ve WebKit adımlarını doğrula; hata varsa gerçek log'a göre düzelt.
2. İzinli iki gerçek ses dosyasıyla üç önerinin farklı zaman çizelgelerini dinle; preview ve WAV çıktısının aynı MixCore planını ve WSOLA hazırlanmış tamponları kullandığını doğrula.
3. Fiziksel iPhone Safari'de decode, playback, bellek ve WAV paylaşımını ölç.
4. Hesap/profil/topluluk akışlarında gerçek auth, moderasyon, SMTP teslimatı, yedekleme ve dağıtım yapılandırmasını doğrula.

## Güvenli çalışma
- `main`, PR #1 ve PR #20 dalları değiştirilmedi.
- Gizli anahtar eklenmedi; ücretli hizmet satın alınmadı.
