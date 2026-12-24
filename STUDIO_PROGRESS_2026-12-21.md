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


## Takip düzeltmesi — 22 Aralık 2026
- `MixCore.plan()` artık her klibin nesne olduğunu ve opsiyonel `overlay` / `duck` alanlarının boolean tipinde olduğunu doğrular. Bozuk/elle değiştirilmiş IndexedDB proje verisi kontrollü `Geçersiz ses bölümü.` hatası üretir.
- `tests/mix-core.test.cjs`: null/undefined/dizi/string/sayı/boş nesne, sparse array ve yanlış flag tipleri için regresyonlar eklendi; geçerli boolean bayraklar kabul edilir.
- Dal PR #21 head `c6abe119f9a9fad3027d3c2247f538179d8e35bb` üzerinden açıldı. PR #21 Actions run #50816301751 tamamlandı ve başarılı.
- Yeni head CI henüz çalıştırılmadı; yerel checkout olmadığı için tam Node/Python/browser/build komutları çalıştırılmadı.
- Kalan işler: yeni head CI'sini doğrula; izinli iki gerçek sesle üç öneri ve preview/WAV eşitliğini dinle; fiziksel iPhone Safari; SMTP, moderasyon, yedekleme ve production deployment.
- `main`, PR #1 ve PR #21 dalları değiştirilmedi; gizli anahtar veya ücretli servis kullanılmadı.



## 23 Aralık 2026 — yerel beat-grid tutarlılığı
- `assets/tempo.js`: `snapRangeToBeats()` artık seçimin başlangıç ve bitiş pencerelerinde güvenilir analiz varsa BPM farkı %3'ü aştığında iki kenarı farklı tempo ızgaralarına hizalamaz; güvenli davranış orijinal manuel aralığı korumaktır.
- `tests/mix-core.test.cjs`: aynı 120 BPM ızgarasında iki kenarın hizalanmasını ve 120/100 BPM yerel bölümler arasında hatalı birleşik hizalamanın reddini kapsayan sentetik stereo regresyonu eklendi.
- Bu düzeltme downbeat/phrase detection iddiası değildir; yalnızca iki yerel tempo ölçümü uyumsuz olduğunda snap'i iptal eder.
- Kalan doğrulama: yeni PR head CI; gerçek müzikte senkop/tempo değişimi örnekleri; fiziksel iPhone Safari.


### 23 Aralık CI düzeltmesi
- PR #23 ilk Actions çalışması #51348322005, 118 testten 116'sında geçti. Yeni testte aynı-tempo fixture son sınır yakınında yeterli vuruş içermiyordu; fixture 46 vuruşa genişletildi.
- Ayrıca mevcut bir testin gösterdiği gibi diğer uçtaki analiz belirsiz olduğunda tempo uyumluluğu karşılaştırması yapılmamalı. Kontrol yalnızca iki analiz de belirsiz değilse uygulanacak; belirsiz tek uç mevcut güvenli tek-kenar hizalamasını koruyacak.
- Düzeltme sonrası CI yeniden izlenecek; sonuç gelmeden doğrulandı denmeyecek.


## 24 Aralık 2026 — bozuk PCM oranı için tempo güven kapısı
- assets/tempo.js: analyzePulse(), analiz penceresinde örneklenen PCM değerlerini sayar. Sonlu olmayan veya mutlak değeri 4'ü aşan örnek oranı %1'i geçerse BPM/beat analizi null döndürür. Tekil bozuk örnekler tolere edilir; bozulmuş bir decode üzerinden ritim ızgarası üretilmez.
- tests/mix-core.test.cjs: 2 saniyelik bozuk stereo PCM bölgesi için regresyon testi eklendi.
- Bu kontrol gerçek downbeat/phrase detection değildir; yalnızca bozuk PCM'nin tempo tahminini kirletmesini engeller.
- Doğrulama: yeni branch head CI bekleniyor. Bu çalışma ortamında yerel checkout/build ve gerçek müzik/iPhone testi yapılamadı.
- Sonraki işler: izinli iki gerçek parçayla üç önerinin timeline/preview/WAV eşitliğini dinleyerek doğrula; senkop ve tempo değişimi örnekleri; fiziksel iPhone Safari; SMTP teslimatı, moderasyon, yedekleme ve canlı dağıtım.
- main, PR #1 ve önceki geliştirme dalları değiştirilmedi; gizli anahtar veya ücretli servis kullanılmadı.
