# MIXORA ilerleme notu — 9 Aralık 2026

## BPM RMS analizinde taşma koruması

- PR #10 dalındaki `analyzePulse()` RMS örneklemesi incelendi. NaN/Infinity örnekleri atlanıyordu; ancak sonlu fakat bozuk bir PCM değeri (ör. 1e30) karesi alındığında güç toplamını Infinity yapabiliyor ve sonraki enerji zarfını bozabiliyordu.
- RMS hesabı artık mutlak değeri 4'ü aşan örnekleri de geçersiz sayıyor. Web Audio decoded PCM için olağan aralık [-1, 1]'dir; 4 değeri bozuk/ölçeklenmiş veri için toleranslı bir headroom sınırıdır. Geçerli örnekler aynı örnekleme yoğunluğu ve RMS hesabıyla işlenir.
- `tests/tempo-sampling.test.cjs` içine 44.1 kHz/120 BPM sentetik sinyalde tek 10 ms pencereye 1e30 sonlu outlier yerleştirip BPM ve beat listesinin sağlam kaldığını doğrulayan regresyon testi eklendi.
- Bu çalışma PR #10 head SHA'sı `4a697c4414e5d945faab100bd0a4887d11815d27` üzerinden ayrı dalda yürütülür; PR #10, PR #9, PR #8, PR #1 ve main değiştirilmedi.
- Tam Node/Python/Chromium/WebKit test paketi bu çalışma ortamında yerel checkout olmadığı için çalıştırılamadı. Yeni dalın CI sonucu commit sonrası ayrıca kontrol edilmeli; başarılı olduğu varsayılmamalı.

## Sonraki somut işler

1. Yeni dal CI'ında Node/syntax/Python ve Chromium/WebKit adımlarını doğrula; başarısızlıkları düzelt.
2. İki kullanım izni olan gerçek parçada BPM ve beat fazını dinleyerek ölç; sentetik test müzikal doğruluk kanıtı değildir.
3. Fiziksel iPhone Safari'de analiz süresi, bellek ve dosya çözme davranışını ölç.
4. Downbeat/phrase detection ve pitch-preserving time-stretch geliştirmesini ayrı kapsamda ele al.
5. Duygusal, Enerjik ve Sinematik önerilerin preview/WAV timeline eşitliğini üç ayrı çıktı ile doğrula.
6. Gerçek SMTP, moderasyon, üretim yedekleri ve canlı dağıtım öncesi güvenlik/yük testleri tamamlanmalı.
