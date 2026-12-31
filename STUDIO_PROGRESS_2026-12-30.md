# MIXORA ilerleme — 30 Aralık 2026

## Sinematik vuruş hizalamasında bindirme bütçesi

- Taban: PR #29 head `12db531d65a8f7ee02c13f44899104f3ec91c565`; PR #29 için GitHub Actions run #52534985462 `success`.
- Kod incelemesinde `selectedSuggestion(2)` içindeki `alignOverlayPair()` başarılı hizalamada `entry.delay` değerini doğrudan beat adayına taşıyordu. Bu gecikme, `MixCore.suggestions()` tarafından oluşturulan güvenli geometrik gecikmeden daha büyük olabiliyordu. Böylece core öneri gerçek bindirme sağlasa bile beat hizalaması B'yi A'nın sonuna yaklaştırıp bindirmeyi azaltabilir veya kaldırabilirdi.
- `assets/studio.js`: hizalanmış B kaynak başlangıcı korunur; hizalanmış gecikme, A seçili süresi ve B'nin WSOLA sonrası çıktı süresinden hesaplanan `min(A,B)-0.15s` bütçesine sınırlandırılır.
- `tests/tempo-match.test.cjs`: sahte beat hizalamasının 9 saniyelik gecikme döndürdüğü, fakat 10 sn A / 8 sn B kesitlerinde B'nin en fazla 7.85 sn gecikmeyle başlaması ve en az yaklaşık 150 ms gerçek bindirme bırakması doğrulanır.
- Bu test sentetik geometriyi doğrular; gerçek müzikal kalite, downbeat veya subjektif ses kalitesi iddiası değildir.

## Doğrulama

- PR #29 head Actions run #52534985462 30 Aralık 2026 tarihinde `success` olarak doğrulandı.
- Bu takip PR'ın CI sonucu commit push sonrasında ayrıca kontrol edilmelidir.
- Yerel checkout bu çalışma ortamında yok; yerel Node/Python/browser/production build çalıştırılmadı.
- AGENTS.md kök ve ilgili `assets/`, `tests/` yollarında 404; depo talimat dosyası bulunamadı.

## Kalan işler

1. Yeni PR CI Node, JavaScript syntax, Python ve Chromium/WebKit sonuçlarını doğrula; gerçek hata varsa workflow loguna göre düzelt.
2. İzinli iki gerçek müzik dosyasında Duygusal/Enerjik/Sinematik önerileri dinle; önizleme ile WAV çıktısının aynı plan ve WSOLA tamponlarını kullandığını doğrula.
3. Fiziksel iPhone Safari'de decode, oynatma, bellek, IndexedDB ve WAV paylaşımını test et.
4. Üretim SMTP teslimatı, moderasyon, yedek/geri yükleme, güvenlik/yük testleri ve canlı dağıtımı doğrula.
5. Issue #2 kabul kriterlerini gerçek seslerle tamamla. `main` ve PR #1 testler bitmeden değiştirilmemeli.


## 31 Aralık 2026 — CI regresyon test fikstürü düzeltmesi

- PR #30 head `ec14ba83e2e87bc70c7f66606c87a685435a9ab8` için Actions run #52763585505 incelendi. Node paketi 124 testten 123'ünü geçti; tek hata yeni sinematik hizalama testindeydi.
- Hata ürün kodunda değil, test doubles/fixture sözleşmesindeydi: `selectedSuggestion(2)` üreticiden üç önerilik dizi beklerken mock doğrudan tek bir öneri nesnesi döndürüyordu. Bu nedenle `suggestions(...)[2]` undefined oldu.
- Takip dalında yalnızca `tests/tempo-match.test.cjs` fikstürü düzeltildi; mock artık üçüncü indekste Sinematik öneriyi döndürüyor. Ürün kodu ve PR #30 dalı değiştirilmedi.
- Yeni commit: `e75f4ff8b393010cd6c633ce421949cf82d61289`. Yeni dal: `codex/fix-cinematic-alignment-test-fixture-20261231`, taban PR #30 head.
- Bu düzeltmenin yeni Actions çalışması henüz sonuçlanmadı; CI yeniden doğrulanmalı. Yerel checkout olmadığı için yerel Node/Python/browser/build çalıştırılmadı.
- Kalanlar: gerçek müzikle üç öneriyi dinleme ve preview/WAV/WSOLA eşitliği; fiziksel iPhone Safari; üretim SMTP, moderasyon, yedek/geri yükleme, güvenlik/yük testi ve dağıtım.


### 31 Aralık CI ikinci turu — doğru çıktı süresi beklentisi

- İlk fixture düzeltmesinden sonra Actions run #52976996329, 124 testten 123'ünü geçti; aynı regresyon testinde artık gerçek hesaplama beklentisi yanlış çıktı.
- Hizalama `entry.start` değerini 0.2 sn'ye taşıdığı için B'nin kullanılabilir kaynak/çıktı süresi 8.0 değil 7.8 sn olur. 150 ms güvenlik payıyla doğru maksimum gecikme 7.65 sn'dir (7.85 sn değil).
- Regresyon assertion'ı 7.65 sn olarak düzeltildi; ürün kodu değişmedi. Yeni Actions sonucu yeniden kontrol edilmeli.
