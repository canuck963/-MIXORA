# MIXORA ilerleme — 1 Ocak 2027

## Gerçek bindirme semantiği

- Taban dal: `codex/fix-cinematic-alignment-test-fixture-20261231` (PR #31'in mevcut head dalı); PR #1 ve `main` değiştirilmedi.
- Kod incelemesinde `MixCore.plan()` için `overlay:true` olan klipte `delay` değerinin önceki klibin çıktı süresine eşit veya daha büyük olmasına izin verildiği görüldü. Bu durumda planlayıcı B'yi A bittikten sonra başlatıyor, fakat klip hâlâ bindirme olarak işaretleniyordu.
- `assets/mix-core.js`: bindirme gecikmesi artık önceki klibin çıktı süresinden (WSOLA stretch sonrası) kısa olmak zorunda. Sınır aşılırsa sessizce sıralı geçiş üretmek yerine kontrollü Türkçe hata döndürülür.
- `tests/overlay-plan.test.cjs`: önceki klibin normal ve WSOLA uygulanmış çıktı sürelerinde geçerli son an ile eşit/sınır dışı gecikmeler test edilir.

## Doğrulama sınırı

- Değişiklikler GitHub API üzerinden ilgili PR #31 head dalına commit edildi.
- Bu çalışma ortamında yerel checkout yok; Node/Python/Playwright/production build çalıştırılmadı.
- Yeni head için GitHub Actions sonucu ayrıca kontrol edilmeli. Gerçek iki parça ve fiziksel iPhone Safari kabul testi yapılmadı.

## Sonraki işler

1. PR #31'in yeni head CI'sinde Node, syntax, Python, Chromium ve WebKit sonuçlarını doğrula; test hatası çıkarsa gerçek loga göre düzelt.
2. İzinli iki gerçek ses dosyasında Duygusal/Enerjik/Sinematik önerileri dinle; önizleme ve WAV çıktısının aynı planı ve WSOLA tamponlarını kullandığını doğrula.
3. Fiziksel iPhone Safari decode, oynatma, bellek, IndexedDB ve WAV paylaşımını test et.
4. SMTP teslimatı, moderasyon, yedek/geri yükleme, güvenlik/yük testleri ve canlı dağıtımı doğrula.
