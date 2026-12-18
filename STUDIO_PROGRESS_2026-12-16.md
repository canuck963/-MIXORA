# MIXORA ilerleme kaydı — 16 Aralık 2026

## Tamamlanan kod değişikliği
- `assets/mix-core.js`: `applyPeakCeiling()` artık AudioBuffer kanal okuyucusu bulunmadığında veya `getChannelData()` detached/bozuk kanal nedeniyle istisna verdiğinde aynı kontrollü `Ses kanalı okunamadı.` hatasını üretir.
- Kanal erişimi ve tüm örneklerin finite kontrolü tamamlanmadan hiçbir kanal örneği değiştirilmez. Böylece ikinci kanalda erişim hatası olduğunda ilk kanal kısmen attenuate edilmiş halde bırakılmaz.
- `tests/mix-core.test.cjs`: ikinci kanal erişiminin hata verdiği ve okuyucunun bulunmadığı durumlar eklendi; hata öncesi örneklerin değişmediği doğrulanır.

## Doğrulama
- PR #17 head `d369e51582c8b0c9e406d24e8fed9a0bd4debb21` için GitHub Actions run #400 başarılı: Node testleri, JS syntax, Python unittest ve Playwright Chromium/WebKit adımları geçti.
- Bu yeni dalın test sonucu henüz alınmadı. Yerel checkout bu çalışma ortamında bulunmadığından yerel komutlar çalıştırılmadı.
- Sentetik regresyon testi fiziksel iPhone Safari veya gerçek miks kalitesi testi değildir.

## Sonraki işler
1. Bu dalın CI sonucunu doğrula; başarısızlık varsa düzelt.
2. İzinli iki gerçek ses dosyasında Duygusal/Enerjik/Sinematik planlarının farklı kaynak kesitleri ve geçiş zamanları kullandığını dinleyerek doğrula.
3. Her önerinin önizleme ve WAV çıktısının aynı timeline ve WSOLA hazırlanmış tamponları kullandığını uçtan uca karşılaştır.
4. Fiziksel iPhone Safari'de decode, playback, bellek ve WAV paylaşımını ölç.
5. Downbeat/phrase detection, pitch-preserving time-stretch, gerçek SMTP teslimatı, moderasyon, yedekleme ve canlı dağıtım tamamlanmalı.

## Güvenli çalışma
- Dal PR #17'nin başarılı CI head'inden türetildi; PR #1 ve diğer açık PR dalları değiştirilmedi.
- `main` değiştirilmedi; gizli anahtar veya ücretli servis kullanılmadı.
- PR #17'nin tam ağaç listesinde `AGENTS.md` bulunamadı.


## Ek doğrulama — 17 Aralık 2026
- `tests/mix-core.test.cjs` dosyasına ek stereo regresyonu eklendi: ikinci kanalda NaN varsa ilk kanal attenuate edilmeden işlem reddedilir.
- Aynı test, geçerli stereo tamponda sol/sağ kanala aynı attenuation katsayısının uygulandığını ve sample peak'in ceiling altında kaldığını kontrol eder.
- Yeni test commit'i: `1f7d4c9e1cfa9b3a564fcd00a79fdb34bf52f023`.
- Bu commit sonrası GitHub Actions yeniden çalıştırılmalıdır; test sonucu alınmadan başarı varsayılmayacak.
- Gerçek müzik ve fiziksel iPhone doğrulaması hâlâ açık kabul kriteridir.


## CI düzeltmesi — 18 Aralık 2026
- Son head `d3ea065` için Actions run `50068714299` ve `50068700180` başarısızdı: 113 Node testinden 112'si geçti.
- Tek hata ürün kodunda değil, regresyon testinin beklentisindeydi: `Float32Array` değerleri 1.4 ve -0.8'i IEEE-754 tek duyarlıkla sakladığından, test bunları JavaScript çift duyarlıklı literal'larla birebir karşılaştırıyordu.
- Test artık mutasyondan önceki gerçek Float32 değerlerini `leftBefore` olarak kopyalıyor ve hata sonrasında bu snapshot ile karşılaştırıyor. Böylece test, atomik davranışı ölçüyor; Float32 yuvarlama farkını yanlışlıkla hata saymıyor.
- Üretim kodu değiştirilmedi. Stereo gain testi ve peak ceiling kontrolü aynen korundu.
- Bu düzeltmenin yeni CI sonucu bekleniyor. Yerel checkout olmadığından yerel test/build çalıştırılmadı.
- Sonraki işler: tüm workflow adımlarını doğrula; izinli iki gerçek ses dosyasıyla üç ayrı timeline ve preview/WAV eşitliğini dinleyerek test et; fiziksel iPhone Safari, SMTP, moderasyon, yedekleme ve canlı dağıtım doğrulamasını tamamla.
