# MIXORA ilerleme kaydı — 19 Aralık 2026

## Tamamlanan kod değişikliği
- `assets/mix-core.js`: `applyPeakCeiling()` attenuation gain'ine küçük bir güvenlik payı eklendi. Web Audio AudioBuffer kanalları Float32 örnekler tuttuğu için, matematiksel olarak tam ceiling'e eşit gain uygulaması Float32 yuvarlamasıyla tekil bir sample'ı sınırın hemen üstüne taşıyabilirdi.
- Gain yalnızca kaynak peak istenen ceiling'i aştığında azaltılır; sessiz miksler yükseltilmez.
- Yeni `tests/wav-peak-ceiling.test.cjs`: 4.096 örnekli deterministik Float32 sinyalinde her örneğin -1 dBFS sample-peak ceiling altında kaldığı ve sessiz örneklerin aynen korunduğu doğrulanır.

## Depo ve iş kapsamı
- Bu dal, PR #18'in son doğrulanmış head'i `cedc7d311727142be72477f34d4dbc3f69bb9dbd` üzerinden oluşturuldu.
- PR #18'in CI run #50309950687 ve #50309942432 başarılı: Node testleri, syntax, Python unittest ve Chromium/WebKit browser kontrolleri geçti.
- PR #1 açık ve taslak; Issue #2'nin kabul kriterleri iki kaynak, üç farklı timeline, preview/WAV tutarlılığı ve gerçek cihaz doğrulamasını gerektiriyor.
- Depo ağacında `AGENTS.md` bulunamadı.

## Bu turda doğrulanmayanlar
- Yeni dal için GitHub Actions sonucu henüz alınmadı; test/build başarısı varsayılmamalı.
- Yerel checkout bu çalışma ortamında bulunmadığından yerel Node/Python/build komutları çalıştırılmadı.
- Float32 regresyon testi gerçek müzik kalitesi, true-peak/oversampling ölçümü veya fiziksel iPhone Safari testi değildir. Bu koruma sample-peak ceiling içindir; true-peak limiter olarak tanıtılmamalıdır.

## Sonraki işler
1. Bu dalın tüm CI adımlarını doğrula; hata varsa gerçek log'a göre düzelt.
2. İzinli iki gerçek ses dosyasında Duygusal/Enerjik/Sinematik önerilerin farklı kesit ve geçiş zamanları ürettiğini dinleyerek doğrula.
3. Her önerinin önizleme ve WAV çıktısının aynı MixCore timeline ve WSOLA hazırlanmış tamponları kullandığını uçtan uca test et.
4. Fiziksel iPhone Safari'de decode, playback, bellek ve WAV paylaşımını ölç.
5. Downbeat/phrase detection, gerçek SMTP teslimatı, moderasyon, yedekleme ve canlı dağıtım doğrulamasını tamamla.

## Güvenli çalışma
- `main`, PR #1 ve PR #18'in dalı değiştirilmedi.
- Gizli anahtar eklenmedi ve ücretli servis kullanılmadı.


## 20 Aralık 2026 — gerçek Float32 peak ölçümü
- applyPeakCeiling() attenuation sonrasında tüm kanalları yeniden tarar ve peakAfter alanında matematiksel gain tahmini yerine saklanan Float32 örneklerinin gerçek maksimumunu döndürür.
- wav-peak-ceiling testi attenuated ve quiet sinyalde raporlanan değeri gerçek örnek maksimumuyla karşılaştırır. Gain yalnızca azaltma yapar; ceiling ve sessiz sinyal davranışı korunur.
- Bu takip dalı PR #19'dan ayrıdır. PR #1, #18, #19 ve main değiştirilmedi.
- Kalan: Node/syntax/Python/Chromium/WebKit CI; izinli iki gerçek parçada üç farklı timeline ve preview/WAV eşitliği; fiziksel iPhone Safari; SMTP/moderasyon/yedekleme/dağıtım. Bu ölçüm true-peak limiter değildir.
