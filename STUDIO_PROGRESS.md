# Remix Studio devam kaydı — 30 Ekim 2026

Temel: `codex/mixora-platform-beta`, `9c693a7747bc7d1135a0fcac10686782e4c345c6`.
PR #1, issue #2, açık PR #3/#4/#5 ve PR #1/#3 tartışmaları incelendi. Temel ağacın tüm dosyalarında AGENTS.md yok. PR #4 hesap kurtarma, PR #5 mobil tasarım çalışmaları ayrı tutuldu; ana dala veya canlı servise yazılmadı.

## Tamamlanan davranış
- Kaydet düğmesine basıldığı anda iki kaynak dosyası, çizelge, geçiş süresi, ad ve A/B seçili aralıkları birlikte yakalanır. Dosyalar okunurken yapılan değişiklikler eski/yeni kaynakları aynı kayıtta karıştırmaz.
- Proje açılırken kaynak seçimi veya çizelge/ad/aralık/geçiş değişirse işlem anlaşılır mesajla iptal olur; güncel çalışma korunur. Daha önce başlamış dosya çözümlemeleri açılan projenin üzerine yazamaz.
- İki ses de çözülüp doğrulanmadan çalışma değişmez. Kaynaklara mevcut 40 MB/7 dakika sınırı uygulanır. Eski File tabanlı kayıtlar ve yeni ArrayBuffer kayıtları desteklenir. Yeni kayıtlar seçili aralıkları da geri getirir.
- Aynı işlem ikinci kez başlatılmaz; yerel WAV kaydının adı render başlangıcındaki adla eşleşir.
- CI tüm Node test dosyalarını çalıştırır; stüdyo testleri sunucu testlerinden önce raporlanır.

## Doğrulama
- `node --test tests/*.test.cjs`: **13/13 geçti** (9 stüdyo yarış durumu/geri yükleme testi, 4 mevcut remix testi).
- `node tests/syntax.cjs`, `node --check tests/browser.cjs`, `python -m py_compile server.py`, `git diff --check`: geçti. Ayrı frontend build sistemi yok.
- `python -m unittest discover -s tests -v`: **6/8 geçti**. Aynı iki hata değiştirilmemiş temel sunucuyla da tekrarlandı; stüdyo değişikliklerinden kaynaklanmıyor:
  1. `test_email_delivery_failure_rolls_back_and_missing_config_is_uniform`: test yalnızca SMTP host ayarlıyor; mevcut kod dört SMTP alanını gerektiriyor, bu nedenle 503 yerine geliştirme modu 200 dönüyor. PR #4 bu test kurulumunu düzeltme işini zaten içeriyor; tekrar uygulanmadı.
  2. `test_verification_rejects_invalid_expired_and_wrong_purpose_tokens`: `no-referrer` beklenirken temel sürüm `strict-origin-when-cross-origin` gönderiyor. Güncel sunucu başlıklarında doğrulama/şifre sıfırlama sayfalarına özel gizlilik kuralı yeniden uygulanmalı ve test edilmeli.
- `node tests/browser.cjs`: Chromium yürütülebilir dosyası kurulu değil; çalıştırılamadı. Mevcut Chromium/WebKit senaryosuna geri yüklemede seçili aralıkların korunması kontrolü eklendi. Node testleri gerçek IndexedDB, Safari veya ses çözücüsü yerine kontrollü taklitler kullanır; fiziksel iPhone doğrulamasının yerine geçmez.

## Sonraki somut işler
1. PR #4 test yapılandırmasını beta dalına kontrollü şekilde entegre et; yukarıdaki Referrer-Policy gerilemesini düzelt. Sunucu testleri yeşil olmadan genel yayın hazır kabul edilmemeli.
2. CI ve fiziksel iPhone Safari'de iki farklı gerçek sesle kayıt/açma, işlem sırasında dosya değiştirme, seçili aralıklar, IndexedDB kota hatası ve eski kayıt uyumluluğunu doğrula.
3. Issue #2: çevrimdışı BPM/vuruş güven puanı, beat-grid, ritme uygun kesitler ve pitch-preserving time-stretch hâlâ yok. Mevcut üç öneri kurallıdır; bu PR bu müzik analizlerini gerçekleştirdiğini iddia etmez.
4. Gerçek e-posta teslimatı, lisanslı katalog/remix izinleri, moderasyon, ses çözücüyle sunucu doğrulaması, yedek geri yükleme ve yük testleri ayrı açık işlerdir. Yeni ücretli hizmet açılmadı.

Bu PR kod incelemesine hazırdır; canlı dağıtım ve genel üretim hazırlığı iddiası içermez.

 
## 13 Kasım 2026 — Kesit kenarlarını gözlenen vuruşa hizalama
- Her iki stüdyo sayfasında A ve B seçimi için ayrı, kullanıcı kontrollü **Vuruşa hizala** düğmesi eklendi. Otomatik olarak kesit veya çizelge değiştirmez; yalnızca yakın ve güvenilir vuruş bulunan kenarı günceller. Kullanıcı sonucu kontrol edip çizelgeye ekler.
- Yeni `snapRangeToBeats` yardımcı işlevi BPM analizinin gözlenen düzenli beat konumlarını kullanır. Varsayılan tolerans çeyrek vuruştur (0,08–0,30 sn sınırları); iki kenar da yakın değilse, aralık geçersizse veya hizalama 0,15 sn'den kısa kalıyorsa `null` döner. Bir kenar hizalanırsa diğer kenar aynen korunur.
- 4 regresyon testi: iki kenar/tek kenar hizalama, tolerans dışı ve sessiz içerik, geçersiz aralıklar, iki HTML sayfasındaki gerçek düğme bağları ve VM UI davranışı. Tam Node/Python ve browser CI sonucu commit sonrası kontrol edilmeli; fiziksel iPhone Safari doğrulaması hâlâ gerekli.
- Tempo tahmini algoritmik ve yerel kalır; bu değişiklik pitch-preserving time-stretch veya otomatik BPM uygulaması değildir. PR #1 ses motoru ve issue #2'nin kalan müzik kalite hedefleri ayrı.

## 14 Kasım 2026 — DJ deck vuruş başlatma yarışını giderme

- Canlı DJ Studio'daki **B'yi sonraki vuruşta başlat** işlemi artık `assets/beat-align.js` içindeki tek kullanımlı/cancellable scheduler üzerinden yürür. Önceki düz `setTimeout` bekleyişi durdurma veya parça değiştirme sonrasında B'yi gecikmeli başlatabiliyordu.
- A duraklatılır/sona erer, A veya B kaynak dosyası değişir, kullanıcı manuel olarak iki deck'i başlatır, sayfa kapanır ya da scheduler iptal edilirse bekleyen B başlatması temizlenir. Zamanlayıcı çalıştığında kaynak URL'leri tekrar doğrular; Safari `play()` reddini yakalayıp kullanıcıya tekrar dokunma mesajı verir.
- A'nın oynatma hızı değişirse bekleme yeniden hesaplanır; wall-clock gecikmesi `playbackRate` ile ölçeklenir. Tam grid noktasında 0 ms yarışına girmemek için bir sonraki tam beat beklenir.
- Grid hâlâ parça zamanının 0 saniyesine göre varsayılır; gerçek downbeat/ilk vuruş fazı algılanmıyor. Bu nedenle kesin beat-sync veya pitch-preserving time-stretch değildir; arayüz bu sınırı açıkça bildirir.
- Yeni `tests/beat-align.test.cjs`: **8/8 geçti** (rate-aware delay, on-grid davranışı, invalid BPM/rate, cancel, A pause, ratechange yeniden zamanlama, değişen kaynakta stale play, Safari play rejection ve iOS play izni beklerken iptal sonrası B'nin tekrar susturulması). Test komutu: `node --test tests/beat-align.test.cjs`.
- GitHub branch/PR #8 üzerinde değişiklikler: [3e617fa](https://github.com/canuck963/-MIXORA/commit/3e617fad48eac96ebbfc47e4a1fb629e3d8da931) modül, [c01ce11](https://github.com/canuck963/-MIXORA/commit/c01ce11f5c96049ab2494bb030fda4445945bb70) test, [5481bb4](https://github.com/canuck963/-MIXORA/commit/5481bb4e23b357bd73faadbb6ba9bd3c198776a0) DJ Studio bağlantısı.
- Push sonrası tam `node --test tests/*.test.cjs`, `node tests/syntax.cjs`, Python unittest ve Chromium/WebKit CI sonucu ayrıca doğrulanmalı. Fiziksel iPhone Safari, gerçek müzikle kulak testi ve canlı dağıtım yapılmadı.

### Devam işleri
1. Yeni commit için GitHub Actions tüm Node/syntax/Python/browser adımlarını kontrol et; başarısızlığı düzelt.
2. iPhone Safari'de A'yı durdurma, rate slider değiştirme, hızlı parça değişimi ve izin reddi sırasında B'nin yanlış başlamadığını doğrula.
3. Gerçek ilk vuruş/downbeat fazını tahmin edip kullanıcıya güven puanı sun; track-zero varsayımını kaldırmadan önce gerçek davul/senkop örneklerinde ölç.
4. Issue #2'nin pitch-preserving time-stretch, cümle/kesit kalitesi, WAV/önizleme eşitliği ve gerçek müzik değerlendirmesi hâlâ açık.

### 14 Kasım CI ara sonucu — run #135

- [GitHub Actions #135](https://github.com/canuck963/-MIXORA/actions/runs/43602433169), test commit `647fe02` için: `node --test tests/*.test.cjs`, `node tests/syntax.cjs` ve `python -m unittest discover -s tests -v` adımları **başarılı**.
- Playwright kurulumu (Chromium/WebKit) o anda devam ediyordu; browser test adımı henüz başlamadığı için bu run tam yeşil olarak raporlanmıyor. Fiziksel iPhone testi yine ayrıca gerekli.

## 15 Kasım 2026 — DJ beat phase kestirimi

- assets/beat-align.js içine cihazda çözümlenen ses buffer'ından 10 ms RMS saldırı (onset) zarfıyla beat-grid fazı kestirimi eklendi. Bu bir downbeat/phrase tanıyıcı değildir; yalnızca girilen BPM'e göre düzenli saldırıların fazını bulur.
- DJ Studio'daki B'yi sonraki vuruşta başlat artık A dosyasını yerelde decode edip fazı tahmin eder; güven düşükse açıkça 0 sn fallback uyarısı verir. Dosya değişimi veya A'nın durması decode sırasında kontrol edilir. AudioContext kapanır ve buton tekrar etkinleşir.
- nextBeatDelaySeconds ve scheduler faz parametresiyle çalışır; playback-rate değişiminde aynı grid fazı korunur.
- tests/beat-align.test.cjs: sıfır olmayan faz, BPM uyuşmazlığı, faza göre zamanlayıcı ve önceki iptal/izin yarışları kapsanıyor.
- Kod commitleri: [ff717eb](https://github.com/canuck963/-MIXORA/commit/ff717eb5d1cd10945d5cdaf8e0e41c74f4aa08b9), [02e0d85](https://github.com/canuck963/-MIXORA/commit/02e0d85842d0b783a882e0efa725e7d557ba11de), [de1e4f6](https://github.com/canuck963/-MIXORA/commit/de1e4f62891e7b5da40f4cf9f43b57691ede211d), test kaynak düzeltmesi [0b8797c](https://github.com/canuck963/-MIXORA/commit/0b8797c3fca10d5e72bbb083cd3a9609a1e5235b), kapsam açıklaması [49e19d6](https://github.com/canuck963/-MIXORA/commit/49e19d6ee8da8358e598c31d27483393d7f0ab7f).
- Bu run'da GitHub Actions'ın önceki run #139 sonucu success idi (Node, syntax, Python ve browser workflow tamamlandı). Yeni faz değişikliği için CI henüz bekleniyor; GitHub bağlantısı nedeniyle container'da repo klonlayıp Node testlerini yerel çalıştırmak mümkün olmadı.
- Sonraki kontrol: yeni CI beat-phase testini doğrula; gerçek müzikte faz false-positive oranını dinleyerek değerlendir; iPhone Safari decode bellek/izin davranışını ölç. Faz güveni yalnızca onset uyumudur, müzikal downbeat garantisi değildir.
- Ek HTML regresyonu, DJ düğmesinin seçili yerel A dosyasını decode ettiğini, faz sonucunu scheduler'a aktardığını ve decode sırasında eski dosya referansını reddettiğini doğrular. [Test commit f09134c](https://github.com/canuck963/-MIXORA/commit/f09134cdf36697f1d6b6eea3b7e2bf9bf3d8753b); bu son test commit'i için CI bekleniyor.

## 17 Kasım 2026 — DJ deck B manuel başlatma yarışı

- Önceki scheduler, B deck kullanıcı tarafından geri sayım sırasında elle başlatılırsa bekleyen timer'ı iptal etmiyordu. Timer sonunda `play()` çağrısı zaten çalan parçaya ulaşabiliyor ve arayüz yanlış biçimde “tahmini vuruşta başlatıldı” diyebiliyordu.
- Scheduler artık B zaten çalıyorsa hizalı başlatmayı reddeder. Bekleme sırasında B'nin `play` olayı kullanıcı tarafından tetiklenirse timer ve dinleyiciler temizlenir; mevcut manuel oynatma durdurulmaz.
- Scheduler'ın kendi başlattığı `play` olayı `attemptedAudio` ile ayırt edilir; bu olay kendi zamanlayıcısını iptal etmez. Timer anında B'nin hâlâ duraklatılmış ve aynı kaynakta olduğu tekrar doğrulanır.
- Yeni regresyonlar: B önceden çalarken reddetme, geri sayım sırasında manuel B başlatıldığında iptal, scheduler kaynaklı B play olayının başarıyla tamamlanması.
- Yerel Node testleri bu otomasyon çalışma alanında doğrudan çalıştırılmadı; commit sonrası GitHub Actions sonucu izlenecek. Fiziksel iPhone Safari ve gerçek müzikle gecikme/ritim doğrulaması hâlâ gerekli.

### CI düzeltmesi — run #159

- İlk CI çalışması [#159](https://github.com/canuck963/-MIXORA/actions/runs/44098623856) yeni scheduler mantığındaki üretim hatasını değil, test çiftindeki varsayılanı yakaladı: FakeAudio B kanalı gerçek HTMLAudioElement gibi varsayılan olarak duraklatılmış başlamalıydı. Önceki test double `paused=false` verdiği için yeni güvenlik kontrolü mevcut testlerde beklenen şekilde zamanlayıcıyı reddetti.
- FakeAudio varsayılanı `paused=true` yapıldı; A testlerinde açıkça `false` verilmeye devam ediyor. Yeni manuel başlatma testleri B'yi özellikle `false` yaparak yarış durumunu sınar.
- Commit anında CI bekleniyordu; düzeltme sonrası sonuç aşağıdaki run #161 kaydında başarılı olarak doğrulandı.


### CI sonucu — run #161 (17 Kasım 2026)

- [GitHub Actions #161](https://github.com/canuck963/-MIXORA/actions/runs/44098892853) **başarılı**.
- Node: **50/50 test geçti** (yeni 3 B-play yarış testi dahil).
- `node tests/syntax.cjs`: başarılı.
- Python sunucu paketi: **12/12 test geçti**.
- Playwright: Chromium ve WebKit mobil stüdyo/topluluk akışları geçti; üç remix önizlemesi, WAV dışa aktarma, proje geri yükleme, yerel kayıt, hesap, yayınlama, beğeni, yorum ve eski canlı deck senaryoları PASS.
- CI'nin ilk localhost sağlık kontrolü sunucu açılmadan önce bağlantı reddetti; workflow retry döngüsü içinde sunucu hazır oldu ve browser testi başarılı tamamlandı.
- Bu CI fiziksel iPhone Safari veya gerçek müzikle öznel miks kalitesi doğrulaması değildir.


## 18 Kasım 2026 — Belirsiz vuruş fazında güvenli fallback

- DJ beat-phase analizine ikinci bir güven ölçüsü eklendi: **alternatif faz ayrımı**. En iyi grid skoru, en iyi fazın ana tolerans penceresi dışındaki en güçlü rakip grid ile karşılaştırılır.
- Aynı güçte beat ve offbeat saldırıları iki eşdeğer fazı destekliyorsa analiz artık rastgele birini seçmez; phaseMargin < 0.12 olduğunda sonuç reddedilir ve DJ Studio açıkça 0 saniye fallback mesajı gösterir.
- Ana vuruş saldırıları belirgin, senkoplu/offbeat saldırılar daha zayıf olduğunda baskın grid korunur. Mevcut saldırı uyumu (confidence) API alanı korunmuştur; yeni phaseMargin alanı eklenmiştir.
- Bu değer downbeat veya müzikal cümle güveni değildir; yalnızca girilen BPM'e göre en iyi ve rakip onset-grid ayrımını ölçer. Audio tarayıcıda analiz edilir ve sunucuya yüklenmez.
- Yeni regresyonlar: eşit güçte yarım-vuruş gridlerinin reddi, daha zayıf offbeat saldırılarında baskın fazın korunması ve UI'nın alternatif faz ayrımını kontrol etmesi.
- Commitler: algoritma [349cd1c](https://github.com/canuck963/-MIXORA/commit/349cd1c705234128dc83799545c5f72e7199da0e), sentetik regresyonlar [95d5b78](https://github.com/canuck963/-MIXORA/commit/95d5b782a9994c6d5fd08ce32f22785b5d051202), DJ Studio fallback mesajı [4da79ed](https://github.com/canuck963/-MIXORA/commit/4da79ed03128617b415104c1080feb227061380c), UI regresyon kontrolü [9322867](https://github.com/canuck963/-MIXORA/commit/9322867fd6343fb316057761613b979180ddf16e).
- [GitHub Actions #172](https://github.com/canuck963/-MIXORA/actions/runs/44318084797) **başarılı**: Node **52/52**, HTML/JS syntax, Python **12/12**, Playwright Chromium ve WebKit mobil stüdyo/topluluk senaryoları geçti. Browser adımında ilk localhost sağlık isteği sunucu hazır olmadan reddedildi; workflow retry ile servis hazır oldu ve iki tarayıcı da PASS verdi.
- Fiziksel iPhone Safari, gerçek davul/senkop parçalarıyla faz false-positive ölçümü ve pitch-preserving time-stretch hâlâ açık. CI sentetik sinyal ve tarayıcı akışını doğrular; gerçek müzikal downbeat veya ses kalitesi garantisi değildir.

## 19 Kasım 2026 — DJ beat scheduler zamanlayıcı gecikmesine karşı koruma

- `assets/beat-align.js` artık bir sonraki vuruşu yalnızca milisaniye gecikmesi olarak değil, A parçasının **hedef medya zamanı** olarak hesaplıyor. `setTimeout` erken tetiklenirse A'nın gerçek `currentTime` değeri hedefe yaklaşana kadar yeniden kontrol ediliyor.
- Tarayıcı ana iş parçacığı veya iOS arka plan zamanlayıcısı hedef vuruşu kaçırırsa B eski vuruşa geç kalmış biçimde başlatılmıyor; sonraki grid vuruşu bekleniyor. Böylece gecikmiş callback yanlış senkronizasyon başarısı üretmiyor.
- Geri sayım sırasında A kullanıcının seek/scrub işlemiyle konum değiştirirse bekleyen B başlatması iptal ediliyor.
- Yeni testler: hedef medya zamanı, erken callback yeniden kontrolü, kaçırılan vuruşta sonraki grid'e geçiş ve seek iptali. Fake clock artık medya saatinin callback anındaki konumunu açıkça simüle ediyor.
- Bu iyileştirme HTMLAudioElement + JavaScript zamanlayıcısının hassasiyet sınırlarını kaldırmaz; sample-accurate beat sync, downbeat/phrase tespiti veya pitch-preserving time-stretch değildir. Fiziksel iPhone Safari ve gerçek müzikle gecikme ölçümü hâlâ gerekli.
- GitHub Actions [#44538209059](https://github.com/canuck963/-MIXORA/actions/runs/44538209059) **başarılı**: Node **56/56**, HTML/JS sözdizimi ve yerel bağlantılar, Python **12/12**, Playwright Chromium ve WebKit mobil stüdyo/topluluk akışları geçti.
- Fiziksel iPhone Safari ve gerçek müzikle gecikme/kalite ölçümü hâlâ gerekli. PR #1 ayrı taslak, issue #2 açık; `main` ve PR #1 kapsamı değiştirilmedi.

## 20 Kasım 2026 — iOS play() izin yarışı ve eski scheduler sahipliği

- İncelemede şu yarış doğrulandı: B'nin `HTMLMediaElement.play()` çağrısı iOS izin/etkileşim beklerken A'nın `ratechange` olayı yeni bir vuruş planı oluşturabiliyor. Eski promise sonradan `play` olayı üreterek yeni geri sayımı manuel oynatma sanıp iptal edebiliyor; daha geç çözülürse yeni başlayan B'yi de durdurabiliyor.
- `assets/beat-align.js` her oynatma çağrısı için ayrı token tutuyor. İptal edilmiş fakat hâlâ bekleyen promise'ler izleniyor; onların `play` olayı yeni scheduler tarafından manuel başlatma sayılmıyor. Eski promise yalnızca aynı B kaynağı için daha yeni bir scheduler başlatması sahiplik almamışsa B'yi tekrar durdurabiliyor. Eski promise yeni denemenin listener/state alanını temizleyemiyor.
- Yeni regresyonlar: (1) eski izin promise'i yeni vuruş timer'ı beklerken çözülürse timer korunur ve eski ses durdurulur; (2) yeni B oynatması başarıyla başladıktan sonra eski promise çözülürse yeni oynatma durdurulmaz.
- Commitler: [ad7e2f7](https://github.com/canuck963/-MIXORA/commit/ad7e2f7d924e949035f5b88939dbad3cba687b33), [caa1280](https://github.com/canuck963/-MIXORA/commit/caa1280dbf16670940e1b04cfcebe6d2101b5daa), [0da6d9d](https://github.com/canuck963/-MIXORA/commit/0da6d9d10ca5d71901254f390494d8c7d3fb1502).
- [GitHub Actions #44748453647](https://github.com/canuck963/-MIXORA/actions/runs/44748453647) tam başarılı: Node test paketi, HTML/JS syntax, Python sunucu testleri ve Playwright Chromium + WebKit tarayıcı akışı geçti.
- Bu ortamda yerel checkout denenmiş ancak ağ DNS'i `github.com` adresini çözemedi; bu nedenle tam test/build doğrulaması GitHub Actions üzerinden yapılıyor. Ayrı frontend build sistemi yok.
- Kalan: fiziksel iPhone Safari'de ses izni açıkken hız değiştirme, B deck'i elle başlatma, hızlı tekrar hizalama ve dosya değiştirme senaryoları; iki gerçek şarkıyla kulak testi. Downbeat/phrase detection, pitch-preserving time-stretch ve üç remix WAV kalite karşılaştırması issue #2 kapsamında açık kalır. PR #1 taslak ses motoru ayrı korunur; main ve PR #5 değiştirilmedi.


## 21 Kasım 2026 — Senkop ve yarım/çift tempo belirsizliğini güvenli gösterme

- `assets/tempo.js` artık tek bir medyan onset aralığına güvenmek yerine 60–180 BPM arasında sınırlı tempo-grid taraması yapıyor. 10 ms pozitif-RMS onset'leri 32 faz örneğinde puanlanıyor; daha zayıf senkoplu saldırılar ana pulse'u otomatik olarak daha hızlı BPM'e zorlamıyor.
- Güven, toplam onset enerjisinin seçilen grid toleransına giren payı olarak korunuyor. 72/144 gibi eşit derecede makul yarım/çift zaman yorumları `candidateBpms` ve `ambiguous` ile raporlanıyor. Düşük destekli veya octave-ambiguous sonuçta `estimateTempo` null döner; kesit hizalama ve overlay giriş hizalaması belirsiz grid'i otomatik uygulamaz.
- Remix Studio tempo düğmesi ve iki BPM karşılaştırması belirsizliği açıkça gösterir. Ana DJ Studio'nun ayrı, eski autocorrelation tahmini kaldırıldı; aynı yerel analiz modülünü kullanıyor ve belirsiz sonuçta BPM alanını doldurmuyor. Dosyalar cihazdan çıkmaz.
- Yeni sentetik regresyonlar: zayıf offbeat vuruşlarında 120 BPM ana grid'i koruma, 72/144 octave belirsizliği, eşit güçlü beat/offbeat grid'inde güvenli ret, UI uyarısı ve canlı DJ sayfasında ortak analiz modülü.
- CI push ile otomatik çalışacak. Yerel prototipte 72/100/120/128/160 BPM ve zayıf/eşit offbeat örnekleri denendi; tam depo test paketi henüz çalıştırılmadı.
- Sınırlar: bu hâlâ 10 ms RMS onset + algoritmik grid puanlamasıdır; müzikal downbeat/4-8-16 bar phrase, tonalite, AI/stem separation veya pitch-preserving time-stretch değildir. 30 saniyeye kadar 241 BPM adayı ve 32 faz taraması iPhone'da gerçek dosyalarla performans ölçümü gerektirir.
- Sonraki: GitHub CI'nın tüm Node/syntax/Python/Chromium/WebKit adımlarını kontrol et; iPhone Safari'de 72/144 ve senkop örneklerini doğrula; iki izinli gerçek parçayla üç remix WAV/önizleme eşitliğini dinle. Issue #2 ve PR #1 ayrı açık kalır.


## 21 Kasım 2026 — BPM güven eşiği ve kesit hizalama raporu düzeltmesi

- İlk CI incelemesinde son tempo-grid commit'inin tam test paketi 60/63 geçti; üç başarısızlığın ikisi eski mix-core testinin 72 BPM'i kesin kabul etmesinden (yeni analiz doğru biçimde 72/144 belirsizliği bildiriyor) ve düzensiz transient dizisinin %62,5 onset enerjisiyle yanlışlıkla kesin sayılmasından kaynaklandı. Üçüncü hata UI testinin optional chaining (tempo?.ambiguous) sözdizimini regex'te hesaba katmamasıydı.
- Güvenli otomatik BPM eşiği %58'den %70'e yükseltildi. 70% altı enerji desteğinde analiz sonucu kullanıcıya belirsiz gösterilir ve otomatik BPM/beat-snap uygulanmaz. Eski 72/144 belirsizliği davranışı korunur; 100/128/160 BPM düzenli sentetik örnekleri kesin kalır.
- snapRangeToBeats artık yalnızca gerçekten hizalanan kenarın analizini raporlar. Bir kenarın analiz penceresi belirsiz/boş, diğer kenar güvenilir olduğunda ekranda kullanılmayan pencerenin BPM ve güven yüzdesi gösterilmez.
- Yeni regresyon, aynı dosyanın ilk bölümünde belirsiz 72/144, sonraki bölümünde güvenilir 120 BPM varken yalnızca bitiş kenarının hizalanıp 120 BPM raporlanmasını kontrol eder.
- İlgili testler: eski 72 BPM beklentisi yeni güvenli sözleşmeye uyarlandı; düzensiz transient reddi korunuyor; optional chaining UI kontrolü düzeltildi. GitHub Actions #44913193898/#44913187817'de ilk Node adımı 60/63 geçti ve sonraki adımlar bu nedenle çalışmadı. Yeni commit için tüm CI yeniden çalıştırılacak.
- Kalan: fiziksel iPhone Safari performansı ve gerçek müzikte BPM/beat-grid doğruluğu; pitch-preserving time-stretch ve üç farklı remix WAV kalite karşılaştırması. PR #1 taslak ve issue #2 açık kalır; main değiştirilmez.


### CI sonucu — 21 Kasım, commit 537a6c7

- [PR CI #44913966947](https://github.com/canuck963/-MIXORA/actions/runs/44913966947) ve [push CI #44913962305](https://github.com/canuck963/-MIXORA/actions/runs/44913962305) **başarılı**.
- Node: **64/64**, HTML/JavaScript syntax: başarılı, Python: **12/12**, Playwright Chromium + WebKit kurulum ve browser akışı: başarılı.
- Bu doğrulama GitHub Actions üzerinde yapıldı. Depoda `package.json` veya ayrı frontend build script'i bulunmuyor; CI'nın gerçek kontrol zinciri Node testleri, syntax, Python sunucu testleri ve Playwright tarayıcı senaryolarıdır.
- Fiziksel iPhone Safari, iki gerçek lisanslı/izinli müzik dosyasıyla dinleme testi, perde korumalı time-stretch ve üç WAV kalite karşılaştırması hâlâ yapılmadı.


## 22 Kasım 2026 — Sinematik overlay için iki kaynaklı vuruş fazı eşleştirmesi
- Sinematik öneri artık yalnızca A parçasındaki giriş vuruşunu aramaz: A'nın planlanan overlay anı ve B'nin seçili başlangıcı kendi güvenilir beat-grid'lerine göre ayrı ayrı en yakın gözlenen vuruşa yaklaştırılır.
- Öneri yalnızca iki analiz de belirsiz değilse, her iki giriş yakın bir vuruş içindeyse ve kalan gerçek overlap boyunca hesaplanan tempo kaynaklı faz kayması 100 ms'yi aşmıyorsa uygulanır. Aksi durumda hem B kesit başlangıcı hem overlay gecikmesi orijinal seçime döner.
- Bu işlem yalnızca iki başlangıç fazını eşleştirir; playback rate değiştirmez, pitch-preserving time-stretch veya downbeat/phrase tespiti değildir. Uzun süreli tempo farkı olan parçalar güvenli biçimde fallback kullanır.
- `tests/mix-core.test.cjs` senaryosu aynı tempolu iki sentetik kaynağın A ve B girişlerini ayrı ayrı hizaladığını, 120/110 BPM örneğinde tahmini kayma sınırı aşıldığı için varsayılan planı koruduğunu doğrular.
- GitHub Actions yeni commit üzerinde Node, syntax, Python ve Chromium/WebKit akışlarını çalıştıracak. Fiziksel iPhone Safari ve izinli gerçek müzikle dinleme testi hâlâ gereklidir.
- Sonraki işler: gerçek şarkılarda beat-grid/phase doğruluğunu ölç; pitch-preserving time-stretch'i ayrı bir ses motoru olarak tasarla ve CPU/bellek sınırlarını test et; üç önerinin WAV çıktısını aynı kaynaklarla karşılaştır. Issue #2 ve PR #1 ayrı açık kalır; ana dal ve diğer PR dalları değiştirilmez.


### 22 Kasım — çift kaynak hizalama test eşiği düzeltmesi
- İlk CI (#45030418255 / #45030423470) 63/64 Node testi geçti. Yeni sinematik testte A vuruşu planlanan girişten 160 ms uzaktı; algoritmanın çeyrek-vuruş toleransı 120 BPM'de 125 ms olduğundan güvenli fallback doğru çalıştı. Hata algoritmada değil, testin hizalanabilir örnek varsayımındaydı.
- Sentetik A vuruşu 100 ms farkla hizalanabilir konuma alındı; 120/110 BPM drift reddi ayrı senaryo olarak korunuyor. Yeni CI çalışması bu test düzeltmesini doğrulayacak.


### Son CI doğrulaması — 22 Kasım 2026, commit 53fcfd7
- [Push workflow #45030548801](https://github.com/canuck963/-MIXORA/actions/runs/45030548801) ve [PR workflow #45030555127](https://github.com/canuck963/-MIXORA/actions/runs/45030555127) **başarılı**.
- Node: **64/64**; HTML/JavaScript syntax: başarılı; Python sunucu testleri: **12/12**; Playwright Chromium + WebKit kurulumu ve browser akışı: başarılı.
- İlk kod commit'inde 63/64 testi geçiren yeni test fixture'ı çeyrek-beat toleransını 35 ms aşıyordu; güvenli fallback doğru davranmıştı. Fixture 100 ms yakınlığa alındı, 120/110 BPM drift fallback senaryosu korundu ve sonraki iki CI çalışması tamamen geçti.
- Fiziksel iPhone Safari ve iki gerçek, kullanım hakkı bulunan parça ile ses kalitesi/tempo drift doğrulaması yapılmadı. Bu sonuçlar canlı cihaz veya müzikal kalite onayı değildir.


### 22 Kasım — WebKit beğeni testi için kart bazlı bekleme
- Dokümantasyon commit'inin PR CI ilk denemesinde Chromium geçti; WebKit, beğeni API'si 200 döndükten sonra global akışta tam olarak `♥ 1` ararken zaman aşımına uğradı. Bu kontrol, akışta başka beğeniler varsa veya ilk eşleşen kart farklıysa kırılgandı.
- `tests/browser.cjs` artık global ve sabit sayıyı aramak yerine tıklanan kartın düğmesinin beğenilmiş duruma geçmesini bekler. Böylece test, doğru kartın gerçek UI durumunu doğrular.
- Düzeltme commit'i: [b710d49](https://github.com/canuck963/-MIXORA/commit/b710d49d34d97fc975936dd3b52ef67b82401c49). Yeni CI sonucu ayrıca kontrol edilecek; ilk WebKit başarısızlığı gizlenmedi.


### 22 Kasım — Beğeni tarayıcı testi hedefini yeni yayımlanan karta sabitleme
- İlk kart-bazlı bekleme denemesi de WebKit'te kalp karakterine göre locator ararken zaman aşımına uğradı. Bu nedenle test, Unicode kalp metnine göre kart bulmak yerine yayımlama sonrası URL'deki `post` kimliğini alır ve yalnızca `#post-<id>` kartının ilk `.actions` düğmesini kullanır.
- Yeni remix'in başlangıçta beğenilmemiş olduğu doğrulanır; POST yanıtından sonra aynı düğmenin beğenilmiş duruma geçtiği beklenir. Böylece hem kart seçimi hem durum geçişi açıkça sınanır.
- Düzeltme commit'i: [a130ce6](https://github.com/canuck963/-MIXORA/commit/a130ce638b57c9b44bb4d25d1530c0d6a72f6dc0). Push ve PR Chromium/WebKit CI sonucu bekleniyor.


### 22 Kasım — Yayın tamamlanmadan akış kartını seçme yarışını giderme
- WebKit'te yeni post için `waitForSelector('.post audio')` eski akış kartı nedeniyle erken tamamlanabiliyordu. Bu yüzden URL henüz `?post=<id>` olmadan test eski kartı seçiyor ve yeni post ID'sini bulamıyordu.
- Browser testi artık yayın düğmesinden sonra uygulamanın `Remixin yayımlandı` durumunu bekliyor; ardından URL'deki yeni post ID ve o karta ait beğeni düğmesi doğrulanıyor.
- Düzeltme commit'i: [c775745](https://github.com/canuck963/-MIXORA/commit/c775745363f1a9a04466e12d1e7c5a1df2d43174). Yeni CI sonucu bekleniyor.


### Nihai doğrulama — 22 Kasım 2026, PR head 23ae7141
- [Push CI #45031722363](https://github.com/canuck963/-MIXORA/actions/runs/45031722363) ve [PR CI #45031726697](https://github.com/canuck963/-MIXORA/actions/runs/45031726697) **başarılı**.
- Node **64/64**, syntax başarılı, Python **12/12**, Playwright Chromium + WebKit kurulum ve browser akışları başarılı.
- WebKit akış testinde önce eski kartın erken bulunması ve sabit beğeni sayısı varsayımı vardı. Test, yayın tamamlanmasını bekleyip URL'deki yeni post ID'sini ve o karta ait beğeni durumunu doğrulayacak şekilde düzeltildi.
- Sonraki işler: fiziksel iPhone Safari; kullanım hakkı bulunan gerçek iki şarkıyla beat-grid/phase ve drift dinleme ölçümü; pitch-preserving time-stretch; üç remix WAV çıktısının kalite karşılaştırması; gerçek e-posta teslimatı/üretim dağıtımı. Bu CI sonuçları gerçek cihaz veya müzikal kalite onayı değildir.


## 22 Kasım 2026 — WAV dışa aktarmada örnek tepe seviyesi güvenliği
- `assets/mix-core.js` içine `applyPeakCeiling(buffer, -1)` eklendi. Render edilmiş AudioBuffer'ın bütün kanallarını tarar; örneklerde NaN/Infinity varsa dışa aktarmayı reddeder. Tepe -1 dBFS sınırını aşıyorsa tüm kanallara aynı attenuation uygulanır; stereo denge/faz korunur ve düşük seviyeli miks asla yükseltilmez.
- Gelişmiş `Remix.html` WAV dışa aktarma akışı, OfflineAudioContext render'ından sonra ve 16-bit PCM kodlamasından önce bu işlemi çağırır. Arayüz kullanıcıya örnek tepe sınırını bildirir.
- `tests/mix-core.test.cjs`: çok kanallı attenuation, sessiz/quiet sinyalde gain=1, geçersiz sınır ve non-finite örnek testleri eklendi. `tests/browser.cjs` indirilen gerçek WAV örneklerini okuyup sample peak'in -1 dBFS tavanını aşmadığını doğrular.
- Sınır: bu sample-peak ceiling'dir; inter-sample true-peak limiter, LUFS loudness normalization veya mastering değildir. Çok yüksek miksleri yalnızca kısar; preview ile mutlak loudness farkı olabilir. Gerçek müzikte dinleme ve iPhone bellek testi hâlâ gerekir.
- Sonraki: yeni push/PR CI'da Node, syntax, Python, Chromium ve WebKit sonuçlarını kontrol et; iki kullanım hakkı bulunan parçada preview/WAV peak ve subjektif geçiş kalitesini dinle; iPhone Safari'de uzun export bellek davranışını ölç. Pitch-preserving time-stretch, phrase/downbeat tespiti, gerçek SMTP ve canlı dağıtım açık.


### CI düzeltmesi — WAV peak ceiling test fixture'ı
- İlk push CI #45032841318'de 65/66 Node testi geçti. Algoritma sonucu doğruydu; test, Float32Array'in 0.1 gibi değerleri ikili kayan nokta hassasiyetiyle saklamasını hesaba katmadan normal JS sayılarıyla deep-equal yaptı.
- Quiet-signal testi artık aynı Float32Array'in kayıt öncesi snapshot'ıyla karşılaştırıyor. Non-finite testine iki kanal eklendi; ikinci kanaldaki NaN nedeniyle hata oluştuğunda ilk yüksek kanala kısmi attenuation uygulanmadığı da doğrulanıyor.
- Düzeltme commit'i ayrı olacak; önceki CI başarısızlığı açıkça kaydedildi. Yeni Node, syntax, Python ve Chromium/WebKit sonucu bekleniyor.


### Nihai CI doğrulaması — WAV peak ceiling, 22 Kasım 2026
- [Push workflow #45032927608](https://github.com/canuck963/-MIXORA/actions/runs/45032927608) **başarılı**.
- Node **66/66**, JavaScript/HTML syntax başarılı, Python **12/12**, Playwright Chromium ve WebKit akışları başarılı.
- Browser testi indirilen 16-bit WAV dosyasını okuyup sample peak'in -1 dBFS tavanı içinde kaldığını, sesin sessiz olmadığını; üç öneri önizlemesi, proje kaydı/geri yükleme ve topluluk akışını doğruladı.
- İlk CI'daki tek hata Float32Array test fixture hassasiyetiydi; 237a199 düzeltmesi sonrasında push workflow tamamen geçti. PR workflow #45032931884 aynı commit için son kontrolde hâlâ çalışıyordu.
- Bu CI fiziksel iPhone Safari, true-peak, gerçek parça dinleme veya mastering kalitesi onayı değildir.


## 23 Kasım 2026 — Gelişmiş Remix Studio önizleme ses yolunda düğüm yeniden kullanımı

- Remix.html içindeki her önizlemede yeni DynamicsCompressorNode oluşturulması yerine, canlı AudioContext için tek bir master compressor bus yeniden kullanılıyor. Her yeni önizleme kendi kaynak/gain düğümlerini oluşturmaya devam eder; OfflineAudioContext WAV render'ı kendi bağlamına ait bağımsız bus kullanır.
- Sayfa pagehide olduğunda aktif kaynaklar durdurulur ve canlı master bus bağlantısı kesilip referansı bırakılır. Bu değişiklik, tekrarlı önizlemelerde gereksiz compressor/destination bağlantısı birikmesini önlemeyi ve iPhone Safari'de ses grafiği churn'ünü azaltmayı amaçlar; fiziksel cihaz bellek profili henüz alınmadı.
- tests/mix-core.test.cjs yeni regresyonu doğrular: aynı preview context'te iki schedule çağrısı tek compressor/tek destination bağlantısı oluşturur; offline context ayrı compressor kullanır ve her audition kendi source'unu planlar.
- Tam doğrulama, yeni commit için GitHub Actions Node, syntax, Python, Chromium ve WebKit adımlarıyla yapılacak. Fiziksel iPhone Safari, gerçek müzik dinleme/tempo drift, pitch-preserving time-stretch, üç WAV kalite karşılaştırması, gerçek SMTP ve üretim dağıtımı açık işler.

### Nihai CI doğrulaması — 23 Kasım 2026, preview master bus
- Push workflow [#45188829921](https://github.com/canuck963/-MIXORA/actions/runs/45188829921) ve PR workflow [#45188841228](https://github.com/canuck963/-MIXORA/actions/runs/45188841228) başarılı tamamlandı.
- Node testleri, JavaScript/HTML syntax, Python sunucu testleri, Chromium ve WebKit browser akışı geçti. Browser senaryosu iki mobil motor üzerinde üç öneri önizlemesi, WAV export, proje geri yükleme, yerel kayıt, hesap/yayın/beğeni/yorum ve eski live deck akışlarını çalıştırdı.
- Yeni regresyon, aynı canlı AudioContext'te iki schedule çağrısının tek compressor bus ve tek destination bağlantısı kullandığını; OfflineAudioContext'in ayrı bus oluşturduğunu doğruladı.
- Bu CI fiziksel iPhone Safari bellek profili veya gerçek müzik kalitesi testi değildir. Gerçek cihaz ve lisanslı/izinli parça ile kulak doğrulaması hâlâ gereklidir.

## 24 Kasım 2026 — Bütün WAV dışa aktarma yollarında örnek tepe seviyesi güvenliği

- 22 Kasım'da eklenen -1 dBFS sample-peak ceiling yalnızca gelişmiş `Remix.html` indirme düğmesinde uygulanıyordu. Kod incelemesinde iki ayrı yolun bu korumayı atladığı bulundu: `assets/studio.js` içindeki **Remixi cihaz kütüphaneme kaydet** (IndexedDB/topluluk yerel kaydı) ve eski `remix.html` manuel editörünün `toWav` dışa aktarması.
- Yerel kütüphane kaydı artık OfflineAudioContext render'ından sonra ve WAV PCM kodlamasından önce `MixCore.applyPeakCeiling(rendered, -1)` çağırır; kullanıcıya yalnızca kısma gerektiğinde bilgi verilir.
- Eski `remix.html` ortak `assets/mix-core.js` modülünü yükler ve indirme öncesinde `MixCore.applyPeakCeiling(result, -1)` uygular. Mevcut kesit, crossfade ve WAV kodlama davranışı korunur.
- `tests/mix-core.test.cjs` üç WAV yolunun ortak ceiling fonksiyonunu çağırdığını regresyon testiyle sabitler. `tests/browser.cjs` Chromium/WebKit'te IndexedDB'ye kaydedilen gerçek WAV'ın örnek tepe seviyesini okur; eski editörde yüksek seviyeli sentetik iki kaynakla indirilen WAV'ın -1 dBFS sınırını doğrular. Gelişmiş editörün mevcut indirilen WAV testi korunur.
- İlk PR CI denemeleri (#45409256527 ve #45409398990) iki test altyapısı sorununu görünür kıldı: yeni kaynak-regresyonunda kaçış karakteri nedeniyle geçersiz regex ve yerel kayıt testinin artık gerçek AudioBuffer alanlarını sağlayamaması. Regex kontrolleri açık string eşitliğine çevrildi ([149ab94](https://github.com/canuck963/-MIXORA/commit/149ab94601211fcee4412648f52e9e3c49e2a21b)); kayıt testi geçerli tek kanallı render tamponu kullanacak şekilde düzeltildi ([416c8a2](https://github.com/canuck963/-MIXORA/commit/416c8a2cf7ff4d2adcb6dd03e5f2fa882e256d35)).
- Sınır: bu işlem yalnızca sample-peak attenuation'dır; true-peak limiter, LUFS normalizasyonu veya mastering değildir. Gerçek cihazda uzun WAV bellek ölçümü, pitch-preserving time-stretch, üç remix WAV/önizleme kalite karşılaştırması, gerçek SMTP ve üretim dağıtımı açık kalır.


### Nihai CI doğrulaması — 24 Kasım 2026, tüm WAV yolları

- [PR workflow #45409469677](https://github.com/canuck963/-MIXORA/actions/runs/45409469677) **başarılı** (PR run #240).
- Node: **68/68**; JavaScript/HTML syntax: başarılı; Python sunucu testleri: **12/12**.
- Playwright Chromium ve WebKit mobil akışları başarılı. Yeni kontroller: IndexedDB'ye kaydedilen remix WAV'ında ceiling çağrısı ve gerçek PCM örnek tepe seviyesi; eski `remix.html` editöründe yüksek seviyeli sentetik iki kaynakla indirilen WAV'ın -1 dBFS ceiling altında kalması. Mevcut gelişmiş editör WAV export testi de geçti.
- Bu CI, fiziksel iPhone Safari veya gerçek şarkıların öznel miks kalitesi/tempo drift testi değildir. Sample-peak ceiling true-peak/LUFS mastering sağlamaz.


## 25 Kasım 2026 — Proje kaydetme/geri açma tutarlılığı

- Kod incelemesinde kaydetme yolunun geri yükleme yolundan daha gevşek olduğu doğrulandı: kaydetme 40 MB üzeri veya 420 saniyeyi aşan kaynakları kabul edebiliyor, ancak geri yükleme bunları reddediyordu. Eski bir çizelge kesiti yeni yüklenen kaynağın süresini aşsa veya fade 5 saniyeyi geçse de geri açılamayan proje kaydedilebiliyordu.
- `assets/studio.js` kaydetmeden önce iki kaynak için geri yüklemeyle aynı 40 MB ve 0,15–420 saniye sınırlarını, seçili aralıkları, mevcut kaynağı aşan klipleri ve 0–5 saniye fade aralığını doğrular.
- Her dosyanın `arrayBuffer()` sonucu beklenen `file.size` ile eşleşmeden IndexedDB yazımı yapılmaz; eksik okuma mevcut kaydı değiştirmez.
- `tests/studio-project.test.cjs` dört yeni regresyon senaryosu ekler: 40 MB sınırı, 420 saniye/eskimiş klip, fade sınırı ve kesik dosya okuması. Snapshot testi de gerçek dosya boyutuyla hizalandı.
- Kod/test commit'i: [a0baab2](https://github.com/canuck963/-MIXORA/commit/a0baab296e17705aba03a50ac75958cc8ee83c60).
- [GitHub Actions #45628627937](https://github.com/canuck963/-MIXORA/actions/runs/45628627937) **başarılı**: Node **72/72**, JavaScript/HTML syntax, Python **12/12**, Playwright Chromium ve WebKit. Browser akışında proje kaydetme/geri yükleme, üç remix önizlemesi, WAV export, yerel kayıt ve topluluk hesap/yayın/beğeni/yorum senaryoları geçti.
- Yerel container'dan GitHub klonu DNS çözümleme hatası nedeniyle açılamadı; tam test paketi GitHub Actions tarafından doğrudan aynı commit üzerinde çalıştırıldı. Depoda ayrı bir frontend bundle/build script'i yok; CI'nin syntax ve tarayıcı entegrasyon adımları kullanıldı.
- Bu CI fiziksel iPhone Safari, gerçek müziklerle subjektif miks kalitesi/tempo drift veya cihaz depolama kotası testi değildir. Pitch-preserving time-stretch, üç gerçek WAV çıktısının kalite karşılaştırması, gerçek SMTP ve üretim dağıtımı açık kalır.
- PR #8 güncellendi; PR #1 taslak olarak ayrı, Issue #2 açık bırakıldı. `main` değiştirilmedi ve canlı dağıtım yapılmadı.

## 26 Kasım 2026 — Enerjik remix için sürdürülen enerji yükselişi ve güvenilir vuruş girişi

- assets/tempo.js içine energeticDropEntry eklendi. B kesitinin ilk 12 saniyesinde 750 ms pencerelerle RMS enerji karşılaştırması yapar; ilk 1,5 saniyelik temel seviyeye göre en az %50 ve mutlak 0,012 RMS artış arar. Tek transient yerine sürdürülen pencere kullanılır.
- Aday giriş, yalnızca analyzeTempo güvenilir ve belirsiz olmayan bir grid döndürürse en yakın gözlenen vuruşa (en fazla 250 ms) taşınır. BPM/half-double belirsizliği, yeterli enerji kontrastı veya yakın vuruş yoksa orijinal Enerjik giriş korunur. Bu heuristik phrase/downbeat tespiti, time-stretch veya ML değildir.
- assets/studio.js Enerjik öneride önce mevcut sessiz giriş kısaltmasını korur; ardından yeni enerji yükselişi seçicisini çağırır. Duygusal ve Sinematik planlar ile manuel düzenleme akışı değiştirilmedi.
- tests/tempo-match.test.cjs içine sentetik 120 BPM enerji yükselişi, sabit enerji fallback'i, belirsiz beat/offbeat fallback'i ve üç öneri UI entegrasyon testi eklendi.
- Yeni kod commit'i için Node, syntax, Python, Chromium ve WebKit CI sonucu aşağıya eklenecek. Fiziksel iPhone Safari ve kullanım hakkı bulunan gerçek iki şarkıyla kulak/tempo drift testi hâlâ gerekli.
- Kalan işler: pitch-preserving time-stretch; üç önerinin gerçek WAV çıktılarının aynı kaynaklarla ses kalitesi/ayrışma karşılaştırması; downbeat/phrase analizi; gerçek SMTP/üretim yapılandırması ve canlı dağıtım. PR #1 taslak, PR #6/#7 ayrı, issue #2 açık; main değiştirilmez.

### 26 Kasım — Enerji yükselişi seçicisinde sabit ritim regresyonu

- İlk CI run #45835694240 yeni testte uniform 120 BPM pulse train için yanlış pozitif buldu: 1,5 saniyelik baseline ile 750 ms aday penceresi farklı uzunlukta olduğundan düzenli seyrek vuruşlar yapay enerji artışı gibi görünüyordu.
- Algoritma düzeltildi: baseline artık aynı 750 ms uzunluğundaki iki başlangıç penceresinin daha yüksek RMS değerini kullanıyor. Böylece sabit ritim için pencere uzunluğundan doğan sahte 2× enerji farkı oluşmuyor; gerçek 4. saniye enerji yükselişi korunuyor.
- Uniform pulse regression testi aynı şekilde tutuldu; yeni commit için tüm CI yeniden çalıştırılacak.
### Nihai CI doğrulaması — 26 Kasım 2026, Enerjik giriş seçicisi

- İlk deneme [Actions #45835694240](https://github.com/canuck963/-MIXORA/actions/runs/45835694240) uniform 120 BPM pulse train için yanlış pozitif gösterdi. 1,5 sn baseline ve 750 ms aday penceresinin farklı uzunlukta olması, sabit vuruşları yapay enerji artışı gibi gösterebiliyordu.
- Düzeltme commit'i 11ff1ad baseline'ı eşit uzunlukta iki 750 ms pencerenin maksimum RMS değeriyle karşılaştırdı. Uniform enerji testi korundu; gerçek 4. saniye enerji artışı test edildi.
- [Actions #45836023008](https://github.com/canuck963/-MIXORA/actions/runs/45836023008) **başarılı**: Node **74/74**, JavaScript/HTML syntax başarılı, Python **12/12**, Playwright Chromium ve WebKit mobil akışları başarılı.
- Yeni testler: 120 BPM enerji yükselişini 4. saniyeye vuruş hizalı seçme; sabit enerji ve eşit güçlü beat/offbeat belirsizliğinde orijinal girişi koruma; Enerjik öneri entegrasyonu. Duygusal ve Sinematik öneri davranışları regresyon testinde değişmeden kaldı.
- Bu CI sentetik sinyal doğrulamasıdır; gerçek şarkıların müzikal cümle/downbeat tespiti, fiziksel iPhone Safari ve kulakla kalite değerlendirmesi değildir. Pitch-preserving time-stretch ve üç ayrı WAV kalite karşılaştırması hâlâ açık.

## 27 Kasım 2026 — Enerjik girişte tek transient yanlış pozitifini engelleme

- Kod incelemesinde `energeticDropEntry` fonksiyonunun 750 ms RMS penceresindeki tek yüksek kick/snare transient'ini enerji yükselişi sanabileceği görüldü. Bu, “sürdürülen enerji” hedefiyle uyumlu değildi.
- Aday 750 ms pencere artık hemen arkasındaki ikinci, çakışmayan 750 ms pencereyle doğrulanıyor. İkinci pencere, adayın baseline üzerindeki enerji artışının en az %65'ini korumalı; böylece tek transient reddedilir, gerçek drop devamlılığı aranır.
- Algoritma artık en yüksek seviyeli geç bölümü değil, doğrulamadan geçen ilk sürdürülen yükselişi seçer. Bu, daha sonra gelen daha yüksek outro/zirve yerine ilk uygun drop girişini tercih eder.
- Güvenli fallback korunur: doğrulanan aday veya belirsiz olmayan beat-grid bulunamazsa Enerjik önerinin mevcut kesit başlangıcı değişmez.
- `tests/tempo-match.test.cjs` üç regresyon ekler: tek transient reddi; transient sonrası gerçek yükselişin bulunması; daha sonra daha yüksek bir bölüm olsa da ilk sürdürülen yükselişin seçilmesi.
- Yerel tam depo klonu bu çalışma ortamında DNS nedeniyle açılamadı (`github.com` çözümlenemedi). Bu nedenle tam test/build iddiası yapılmayacak; GitHub Actions aynı commit üzerinde Node, syntax, Python, Chromium ve WebKit kontrolleri için kullanılacak.
- Fiziksel iPhone Safari, kullanım hakkı bulunan gerçek parçalarla dinleme/tempo drift, pitch-preserving time-stretch, üç WAV kalite karşılaştırması, gerçek SMTP ve üretim dağıtımı açık kalır. PR #1 taslak ve Issue #2 açık tutulur; `main` değiştirilmez.


### 27 Kasım — İlk CI bulgusu ve beat hedefi düzeltmesi

- İlk push CI [#46013633347](https://github.com/canuck963/-MIXORA/actions/runs/46013633347) Node aşamasında 73/77 testle başarısız oldu. Tek transient'i reddeden yeni test geçti; iki eski enerji-drop testi ve iki yeni gerçek-yükseliş testi, enerji penceresinin başlangıç kenarının vuruştan yaklaşık 250 ms önce kalması nedeniyle güvenli beat toleransını aşabildiğini gösterdi.
- Düzeltme: beat arama hedefi artık 750 ms pencerenin başlangıç kenarı değil, ilk yükselen vuruşun beklenebileceği ilk üçte birlik nokta. Bu, sentetik 120 BPM örneğinde 4.0 sn / 6.0 sn vuruşunu tolerans içinde bulmayı sağlar; belirsiz analizde fallback davranışı değişmez.
- Bu commit için tam CI yeniden çalıştırılıyor; başarılı sonuç gelmeden test paketi yeşil sayılmayacak.


### 27 Kasım — Beat toleransı için ikinci CI düzeltmesi

- İkinci CI denemesi [#46013805526](https://github.com/canuck963/-MIXORA/actions/runs/46013805526) aynı dört yükseliş testinin başarısız olduğunu doğruladı. İlk aday penceresi, yükselen bölümden önceki düşük seviyeli vuruşu da içerdiği için pencere başlangıcı + 1/3 hesabı hedef vuruşa hâlâ erken kalıyordu.
- Beat arama hedefi artık 750 ms aday penceresinin merkezi; yakın vuruş toleransı BPM'e göre en fazla yarım beat (60–180 BPM aralığında 0,15–0,30 sn). Bu, pencere içinde ölçülen enerji yükselişini gözlenen vuruşla eşleştirirken pencere dışı uzak grid'e atlamayı sınırlar.
- Bir sonraki CI sonucu bekleniyor. Önceki iki başarısız workflow açıkça kaydedildi; başarılı doğrulama gelmeden değişiklik yeşil kabul edilmeyecek.


### CI ve entegrasyon notu — 28 Kasım 2026

- Yeni WSOLA test paketi ve tarayıcı akışı PR #8 dalına işlendi. Node/syntax/Python/Chromium/WebKit sonuçları tamamlanana kadar bu özellik doğrulanmış sayılmayacak.
- B kesiti 30 saniyeyi aşarsa manuel eklemede stretch oranı klibe yazılmaz; 30 saniyelik sınır aşılmaz. Hazır Seha/Gazapizm taslağı otomatik tempo oranı almaz; kullanıcı kısa bir B kesiti seçip açıkça uygular.


## 28 Kasım 2026 — WSOLA iPhone bellek sınırı ve önizleme/WAV eşitliği

- Kod incelemesi: `stretchAudioBufferAsync` önce her kanal için tam boyutlu `Float32Array` çıktı oluşturuyor, sonra aynı veriyi ikinci kez `AudioBuffer` içine kopyalıyordu. 30 saniyelik 96 kHz stereo kesitte bu, çıktı için yaklaşık 57,6 MB geçici + kalıcı tampon ayırabiliyordu.
- `assets/wsola.js`: WSOLA artık doğrudan hedef `AudioBuffer` kanal dizilerine yazar; tam boyutlu ara kanal kopyaları kaldırıldı. Ek olarak çıktı tamponu 24 MiB ile sınırlandırıldı; yüksek örnekleme hızlı stereo kesitlerde kullanıcıdan daha kısa bölüm seçmesi istenir. İptal edilen işlem tamamlanmış önbelleğe eklenmez.
- `assets/studio.js`: tempo eşitleme analiz aşamasında B kesitinin süre ve çıktı belleği bütçesi kontrol edilir; mevcut B klipleri uygulanırken de aynı kontrol tekrarlanır.
- `tests/wsola.test.cjs` 96 kHz stereo / 0,80× örneğinde 24 MiB sınırını, `tests/tempo-match.test.cjs` ise UI bütçe kapısını doğrular.
- `tests/browser.cjs`: WSOLA'nın gerçek tarayıcıda yüklendiğini kontrol etmeye devam eder; önizlemede ve proje geri yüklendikten sonraki WAV dışa aktarmada üretilen B kesitinin PCM hash ve süresi karşılaştırılır. Böylece aynı kaynak/kesit/hız için önizleme ile export'un aynı WSOLA örneklerini kullandığı doğrulanır.
- Önceki head `0d9c00e` için push/PR CI #46156166508 / #46156170488 tarayıcı adımında başarısız oldu. Node, syntax ve Python adımları geçti. Hata WSOLA ses üretiminden değil, browser test regex'inin nokta kaçışını iki kez yazmasından kaynaklandı; gerçek `önizlemesi.` durumuyla eşleşmedi. Regex düzeltildi; yeni CI sonucu bekleniyor.
- Fiziksel iPhone Safari, gerçek iki ticari/kullanım hakkı bulunan parçada kulakla kalite/tempo drift, phrase/downbeat tespiti, stem separation, gerçek SMTP ve üretim dağıtımı açık kalır. PR #1 taslak ve Issue #2 açık tutulur; `main` değiştirilmez.


### Nihai CI doğrulaması — 28 Kasım 2026, WSOLA bellek ve önizleme/WAV eşitliği

- Kod/test commit'i [ee65481](https://github.com/canuck963/-MIXORA/commit/ee65481f1df65d78a2b0c9da0dfd81ff0c24332e) için push CI [#46157666106](https://github.com/canuck963/-MIXORA/actions/runs/46157666106) ve PR CI [#46157671251](https://github.com/canuck963/-MIXORA/actions/runs/46157671251) **başarılı**.
- Node **90/90**, JavaScript/HTML syntax başarılı, Python **13/13**; Playwright Chromium ve WebKit mobil akışları başarılı.
- Tarayıcı testi üç öneriyi dinleme/uygulama, projeyi kaydetme ve geri yükleme, WAV dışa aktarma, yerel kütüphane kaydı, hesap/yayın/beğeni/yorum ve eski live deck akışlarını çalıştırdı. Yeni WSOLA doğrulaması, preview ve proje geri yükleme sonrası WAV export için aynı B kesitinin örnek hash'ini ve süresini karşılaştırdı; ikisi eşleşti.
- Yeni 24 MiB sınırı ve UI bütçe kapısı Node testlerinden geçti. Bu sınır, yüksek örnekleme hızlı stereo kesitlerde 30 saniyeden kısa bölüm gerektirebilir.
- Bu sonuçlar otomatik Chromium/WebKit testidir; fiziksel iPhone Safari, gerçek şarkılarla subjektif kalite/tempo drift, downbeat/phrase analizi, gerçek SMTP ve üretim dağıtımı doğrulaması değildir.


## 29 Kasım 2026 — Enerjik giriş RMS örnekleme hızı tutarlılığı

- Kod incelemesinde `energeticDropEntry` RMS hesabının sabit 8 örnek atlama kullandığı görüldü. Bu decimation, yüksek frekanslı içeriği 44.1/48/96 kHz kaynaklarda farklı fazlarla örnekleyebilir; aynı enerji yükselişi farklı bir ızgara penceresinde bulunabilir.
- `assets/tempo.js` RMS taraması artık ilk 13,5 saniyeyle sınırlı 10 ms mean-square profilini tüm örneklerden oluşturur. Prefix toplamları 750 ms aday/doğrulama pencerelerini sabit zamanda ölçer; uzun kaynakların tamamı taranmaz. Non-finite örnek veya bozuk kanal güvenli fallback döndürür.
- `tests/tempo-match.test.cjs` 5.5 kHz taşıyıcı ve 120 BPM pulse içeren sentetik sinyali 44.1, 48 ve 96 kHz'de karşılaştırır; aynı 4.0 saniye vuruşunu ve örnekleme hızından bağımsız enerji oranını doğrular. NaN kaynak örneğinin fallback'i de test edilir.
- Bu değişiklik downbeat/phrase detection veya ML değildir; mevcut sürdürülen enerji heuristiğinin örnekleme hızı tutarlılığını iyileştirir.
- Kod/test commit'i için Node, syntax, Python, Chromium ve WebKit CI sonucu henüz bekleniyor. Başarılı tam workflow görülmeden yeşil kabul edilmeyecek.
- Açık kalanlar: kullanım hakkı bulunan gerçek iki parçayla kulak/tempo-drift testi, fiziksel iPhone Safari, gerçek downbeat/phrase analizi, üç ayrı WAV kalite karşılaştırması, gerçek SMTP ve üretim dağıtımı.


### 29 Kasım — Sentetik test fixture düzeltmesi

- İlk CI [#46270376024](https://github.com/canuck963/-MIXORA/actions/runs/46270376024) Node adımında 90/91 testle başarısız oldu. Yeni üretim RMS profili değil, test taşıyıcısının 5.5125 kHz frekansı 44.1 kHz'de tempo analizinin 10 ms/4 örnek attack envelope'ında ek dalgalanma oluşturup beat analizini belirsizleştirdi.
- Fixture 5.5 kHz'e alındı: tüm üç örnekleme hızında 120 BPM onset analizi düzenli kalırken eski sabit-8 örnek RMS ölçümünün enerji oranı sample-rate'e göre belirgin değişiyor. Yeni tüm-örnek RMS profilinin aynı oranı vermesi bekleniyor.
- Kod değişikliği korunuyor; test fixture düzeltmesinden sonra tam CI yeniden çalıştırılıyor. Başarılı workflow olmadan yeşil kabul edilmeyecek.


### Nihai CI doğrulaması — 29 Kasım 2026, sample-rate invariant RMS

- Kod/test commit'i [ed2dce7](https://github.com/canuck963/-MIXORA/commit/ed2dce79c9db3790752340320ac22eadc670086a) ve test fixture düzeltmesi [625cb8a](https://github.com/canuck963/-MIXORA/commit/625cb8a33642ac305874c186fd036ed03122a8e4) için push CI [#46270550425](https://github.com/canuck963/-MIXORA/actions/runs/46270550425) ve PR CI [#46270555736](https://github.com/canuck963/-MIXORA/actions/runs/46270555736) **başarılı**.
- Node **91/91**, `tests/syntax.cjs`, Python **13/13**, Playwright Chromium ve WebKit mobil stüdyo/topluluk akışları geçti.
- Yeni regresyon, 44.1/48/96 kHz sentetik kaynaklarda aynı 4.0 saniye giriş vuruşunu ve aynı enerji oranını doğruluyor; NaN içeren kaynak güvenli fallback'e dönüyor.
- Tarayıcı akışında üç öneri önizlemesi, WAV export, proje kaydetme/geri yükleme, cihaz kütüphanesi, hesap/yayın/beğeni/yorum ve eski canlı DJ deck senaryoları iki motor üzerinde PASS.
- İlk commit'in test fixture hatası üretim kodu hatası değildi: 5.5125 kHz test taşıyıcısı 44.1 kHz'de BPM analizini belirsizleştirdi. 5.5 kHz fixture düzeltmesi sonrası tüm testler geçti. Başarısız ilk workflow kayıtları korunmuştur.
- Bu CI fiziksel iPhone Safari veya gerçek şarkılarla öznel miks/tempo drift testi değildir. Gerçek downbeat/phrase analizi, üç ayrı WAV'ın kalite karşılaştırması, gerçek SMTP ve üretim dağıtımı hâlâ açık.

## 30 Kasım 2026 — Sinematik overlay drift hesabı WSOLA hızını dikkate alıyor

- Kod incelemesinde Sinematik önerinin B klibine WSOLA stretchRate eklenmesine rağmen alignOverlayPair drift hesabının B'nin kaynak BPM/periyodunu kullandığı doğrulandı. Örneğin A=120 BPM, B=100 BPM ve WSOLA=1,20× iken ses gerçekte 120 BPM'e yaklaşsa da faz denetimi 100 BPM üzerinden yapılıp geçerli hizalamayı reddedebiliyordu.
- assets/tempo.js: alignOverlayPair(..., maxDriftSeconds, bStretchRate) artık WSOLA sonrası B periyodunu b.period / bStretchRate, B'nin çıktı örtüşme süresini de (bEnd - bBeat) / bStretchRate olarak hesaplıyor. Güvenli 0,80–1,25 sınırı ve belirsiz tempo fallback'i korunuyor. Sonuç hem kaynak B BPM'ini hem efektif B BPM'ini ve hesaplanan örtüşme süresini döndürüyor.
- assets/studio.js: Sinematik öneri, klibe uygulanmış WSOLA oranını faz/kayma kontrolüne geçiriyor; kullanıcıya kaynak B BPM'i, efektif BPM ve tempo oranı gösteriliyor.
- tests/tempo-match.test.cjs: 120/100 BPM sentetik kaynaklarda 1,20× WSOLA'nın efektif 120/120 BPM eşleşmesini kabul ettiğini; stretch uygulanmadığında, yanlış oranda veya geçersiz oranda güvenli fallback'in korunduğunu test ediyor. Ek UI regresyonu, Sinematik önerinin gerçek seçici fonksiyonunun WSOLA oranını hizalama motoruna aktardığını doğruluyor.
- Bu değişiklik beat-phase hizalamasını tempo dönüşümünden sonra doğru drift birimleriyle değerlendirir; downbeat/phrase detection veya sample-accurate senkron değildir. Fiziksel iPhone Safari ve kullanım hakkı bulunan gerçek iki parçayla kulak/tempo-drift testi hâlâ gereklidir.
- Sonraki işler: gerçek parçalarla üç önerinin ayrı WAV ve önizleme kalite karşılaştırması; gerçek downbeat/phrase seçimi; uzun süreli iPhone bellek/çıkış testi; gerçek SMTP ve üretim dağıtımı. PR #1 taslak ve Issue #2 açık tutulur; main değiştirilmez.


### 30 Kasım — İlk WSOLA overlay test CI bulgusu ve sınır-onset düzeltmesi

- İlk push CI [#46448451286](https://github.com/canuck963/-MIXORA/actions/runs/46448451286) Node aşamasında 91/93 testte durdu. İki test altyapısı/analiz sınırı bulundu: B kesiti tam ilk vuruş zamanında başladığında onset dedektörü analiz penceresinin 0. frame'indeki saldırıyı önceki frame olmadığı için tepe olarak kaydetmiyordu; yeni seçici entegrasyon fixture'ı da AudioBuffer.duration alanını sağlamıyordu.
- alignOverlayPair artık seçili A/B kesitlerinin 0,5 saniyelik öncesini analiz bağlamına ekliyor; gerçek klip başlangıcını yine aynı hedef olarak kullanıyor. Böylece kesit tam vuruşta başlasa da başlangıç onset'i gözlenebiliyor. Entegrasyon fixture'larına 12 saniyelik duration eklendi.
- İlk başarısız workflow korunmuştur; düzeltilmiş commit için tüm CI tekrar çalıştırılacak. Node dışındaki syntax/Python/browser adımları ilk çalışmada test adımı başarısız olduğu için atlandı.


### Nihai CI doğrulaması — 30 Kasım 2026, WSOLA-aware Sinematik overlay

- Düzeltilmiş kod/test commit'i 8874e63 için push CI [#46448756626](https://github.com/canuck963/-MIXORA/actions/runs/46448756626) ve PR CI [#46448771186](https://github.com/canuck963/-MIXORA/actions/runs/46448771186) **başarılı**.
- Her iki workflow'da Node **93/93**, JavaScript/HTML syntax başarılı, Python **13/13**, Playwright Chromium ve WebKit mobil akışları başarılı.
- Yeni regresyonlar: A=120/B=100 BPM kaynaklarda 1,20× WSOLA sonrası efektif 120/120 BPM overlay drift kabulü; stretch yok/yanlış oran/geçersiz oran için güvenli fallback; klip başlangıcındaki beat onset'inin pre-roll ile bulunması; Sinematik önerinin gerçek seçici fonksiyonundan WSOLA oranının aktarılması.
- Tarayıcı testlerinde mevcut üç öneri önizlemesi, WAV export, proje kaydetme/geri yükleme, cihaz kütüphanesi, hesap/yayın/beğeni/yorum ve eski live DJ deck akışları da Chromium + WebKit üzerinde PASS.
- İlk deneme [#46448451286](https://github.com/canuck963/-MIXORA/actions/runs/46448451286) 91/93 testte iki hata gösterdi. Pre-roll sınır-onset düzeltmesi ve eksik AudioBuffer.duration test fixture düzeltmesinden sonra tüm testler geçti. Başarısız ilk deneme korunmuştur.
- Bu otomatik CI gerçek iki şarkıyla öznel miks kalitesi/tempo drift, fiziksel iPhone Safari, downbeat/phrase tespiti, gerçek SMTP veya canlı dağıtım doğrulaması değildir.
## 1 Aralık 2026 — Duygusal geçiş süresini WSOLA çıktı zamanına dönüştürme

- Kod incelemesinde `emotionalFade()` değerinin B kaynağının zaman tabanında (source seconds) döndüğü, ancak `MixCore.plan()` ve playback/export çizelgesinin geçiş süresini WSOLA sonrası çıktı saniyesi olarak kullandığı bulundu. B'ye 1,20× WSOLA uygulandığında önceki kod 2,5 saniyelik kaynak yükselişini 2,5 saniyelik çıktı fade'i sayıyor; gerçek yükseliş 2,08 saniyede duyulacağı için geçiş yaklaşık 0,42 saniye geç bitiyordu. 0,80× hızda ise fade erken bitiyordu.
- `assets/studio.js`: Duygusal öneri artık B'nin WSOLA sonrası çıktı süresine göre izin verilen örtüşmeyi hesaplar; `emotionalFade()` için bu sınırı kaynak saniyesine çevirir ve bulunan fade'i `stretchRate` ile bölerek `MixCore.plan()` için çıktı saniyesine dönüştürür. B'nin yarım çıktı süresi ve A'nın yarım süresi aşılmaz. WSOLA uygulanmadığında önceki davranış korunur.
- `tests/tempo-match.test.cjs`: 48 kHz sentetik B sinyalinde ilk 2,5 saniye düşük, sonra yüksek enerji olacak şekilde yeni regresyon eklendi. 0,80×, 1,00× ve 1,20× oranlarında fade sürelerinin sırasıyla 3,125 / 2,5 / 2,083 saniye olduğunu ve B'nin enerji yükselişinin A→B crossfade bitişine denk geldiğini `MixCore.plan()` üzerinden doğrular.
- Kod commit'i: [45ab31b](https://github.com/canuck963/-MIXORA/commit/45ab31b9c25a528842ff718f0c0fe40ac4f91da3). İlk CI [push #46662347937](https://github.com/canuck963/-MIXORA/actions/runs/46662347937) ve [PR #46662357493](https://github.com/canuck963/-MIXORA/actions/runs/46662357493) 93/94 Node testinde başarısız oldu: test fixture'ındaki `startA/endA/startB/endB` değerleri 0/0 olduğu için seçim doğrulaması hata verdi. Üretim kodu değil, yeni test fixture'ı düzeltildi: [9c88ebc](https://github.com/canuck963/-MIXORA/commit/9c88ebc06694c48a786b5cd0a1e1271155dfa010).
- Düzeltilmiş head `9c88ebc` için push [#46662445192](https://github.com/canuck963/-MIXORA/actions/runs/46662445192) ve PR [#46662471332](https://github.com/canuck963/-MIXORA/actions/runs/46662471332) üzerinde Node **94/94**, JavaScript/HTML syntax ve Python **13/13** adımları başarılı. Bu ilerleme kaydı yazılırken Playwright Chromium/WebKit kurulum adımı hâlâ çalışıyordu; tarayıcı adımı tamamlanmadan tam CI yeşil sayılmayacak.
- Bu çalışma ortamında yerel `git clone` DNS nedeniyle başarısız oldu (`github.com` çözümlenemedi); yerel tam test iddiası yoktur. GitHub Actions aynı commit üzerinde test yürütüyor.
- Kalanlar: Chromium/WebKit CI sonucunu tamamla; fiziksel iPhone Safari'de WSOLA ile Duygusal fade'in gerçek iki izinli parçayla dinleme/WAV karşılaştırmasını yap; gerçek downbeat/phrase seçimi ve üç WAV kalite karşılaştırması; gerçek SMTP ve üretim dağıtımı. PR #1 taslak, Issue #2 açık, `main` değiştirilmedi.

## 2 Aralık 2026 — Kaydedilmiş projede WSOLA ayarını güvenli geri yükleme

Kod incelemesinde proje geri yükleme akışında bir durum tutarsızlığı bulundu: restoreProject() dosyaları IndexedDB'den okumaya başlarken resetTempoMatch() çağırdığı için mevcut düzenlemedeki B kliplerinin stretchRate değerlerini, kayıtlı proje henüz doğrulanmadan silebiliyordu. Ayrıca kayıtlı kliplerde WSOLA oranı saklandığı halde tempo paneli bu oranı geri yüklemiyor; kullanıcı kaydedilmiş eşitlemeyi panelden kaldıramıyordu.

- assets/studio.js: Geri yükleme artık mevcut çizelge/tempo durumunu önceden sıfırlamıyor. İki kaynak dosya decode edilip süre, aralık ve çizelge doğrulamaları tamamlanana kadar mevcut proje değişmeden kalır. editorState() analiz edilmiş ve uygulanmış tempo oranlarını da kapsar; geri yükleme sürerken kullanıcı yeni tempo analizi yaparsa eski kayıt mevcut çalışmanın üzerine yazılmaz.
- Başarılı geri yüklemeden sonra B kliplerinin oranları incelenir. Tek ve tutarlı bir WSOLA oranı varsa tempo paneli bu oranı ve kaldır eylemini geri yükler. Klip oranları farklıysa her klibin kayıtlı oranı korunur; toplu uygulama sunulmaz, güvenli tüm B oranlarını kaldır eylemi açılır. WSOLA kullanılmamış projede kontroller kapalı kalır.
- tests/studio-project.test.cjs: Dört regresyon eklendi: hatalı proje geri yüklemesinde mevcut WSOLA ayarının korunması; tek tip 1,20× oranın panelde geri yüklenmesi; karışık klip oranlarının korunup topluca temizlenebilmesi; depolama okunurken tempo analizi değişirse geri yüklemenin iptal edilmesi.
- Kod/test commit'i: https://github.com/canuck963/-MIXORA/commit/40ba3e0992824fbab542d0f8359bfff3e0e35538.
- GitHub Actions #46896024061 başarılı: Node 98/98, tests/syntax.cjs, Python 13/13, Playwright Chromium ve WebKit mobil akışları geçti. Tarayıcı senaryolarında mevcut üç öneri, WAV dışa aktarma, proje geri yükleme, yerel kayıt, hesap/topluluk ve eski canlı DJ deck akışları da geçti.
- Bu CI gerçek iki şarkıyla dinleme/öznel miks kalitesi, fiziksel iPhone Safari veya canlı SMTP/üretim dağıtımı değildir. Yerel git clone bu çalışma ortamında DNS nedeniyle başarısız olduğundan tam paket GitHub Actions üzerinde yürütüldü.

Sonraki somut işler: gerçek ve kullanım hakkı bulunan iki parçayla üç önerinin ayrı zaman çizelgesi ve WAV/önizleme çıktısını dinleyerek karşılaştır; fiziksel iPhone Safari'de proje aç/kapat ve WSOLA panelini doğrula; downbeat/phrase detection ve gerçek SMTP/üretim dağıtımını ayrı kabul testleriyle tamamla. PR #1 taslak ve Issue #2 açık kalır; main değiştirilmedi.

## 3 Aralık 2026 — Yerel remix render belleği için iPhone sınırı

Kod incelemesinde cihaz kütüphanesine kaydetme akışının yalnızca 5 dakika süre sınırı koyduğu, ancak 44,1 kHz stereo OfflineAudioContext'in PCM float tamponunu ayırmadan önce boyutunu sınırlamadığı görüldü. Beş dakikalık render yaklaşık 100 MiB decoded AudioBuffer gerektirebilir; WAV ve geçici nesnelerle iPhone Safari'de bellek baskısı yaratır.

- `assets/studio.js`: Render başlamadan önce tahmini stereo Float32 AudioBuffer belleği hesaplanır; 24 MiB üzerindeki işler reddedilir. Bu kontrol OfflineAudioContext oluşturulmadan önce çalışır; mevcut proje ve kaynaklar değiştirilmez.
- `tests/studio-project.test.cjs`: 24 MiB sınırını aşan yerel remix'in OfflineAudioContext başlatmadığını, kayıt yazmadığını ve butonu yeniden etkinleştirdiğini doğrulayan regresyon eklendi.
- Fiziksel iPhone testi yapılmadı; 24 MiB uygulama tarafı tahmini tampon bütçesidir, cihazın toplam boş belleğini ölçmez.
- Sonraki işler: izinli gerçek parçalarla üç ayrı öneri/WAV dinleme karşılaştırması, fiziksel iPhone Safari testi, gerçek downbeat/phrase tespiti, SMTP ve üretim dağıtımı. PR #1 taslak ve Issue #2 açık kalır; `main` değiştirilmedi.


## 4 Aralık 2026 — Yerel proje kaydında depolama ön kontrolü
- `saveProject` artık iki kaynak dosyanın toplam boyutunu, varsa Storage Estimate API'nin bildirdiği kullanılabilir kota ile karşılaştırır; 2 MiB güvenlik payı bırakır.
- Tarayıcı bu API'yi sunmuyorsa veya güvenilir kota verisi döndürmüyorsa eski davranış korunur; desteklenmeyen ortamda kayıt engellenmez.
- Kota yetersizse hiçbir ses dosyasının `arrayBuffer()` çağrısı yapılmadan kayıt durur; mevcut proje ve kaynaklar korunur.
- Yeni regresyon testi, kota yetersizliğinde kaynak okumalarının başlamadığını ve düğmenin tekrar kullanılabildiğini doğrular.
- Bu geliştirme yalnızca yerel IndexedDB proje kaydını kapsar; WAV render kotası ve topluluk sunucusundaki hesap depolama kotası ayrı sınırlardır.
- Doğrulama: GitHub Actions sonucu bu commit için ayrıca izlenmeli; fiziksel iPhone Safari depolama davranışı henüz doğrulanmadı.


## 5 Aralık 2026 — Storage Estimate API hata toleransı
- İnceleme sırasında navigator.storage.estimate() çağrısının reddedilmesi halinde saveProject akışının tüm yerel kayıt işlemini durdurduğu görüldü. API isteğe bağlı/tahmini olduğundan bu davranış desteklenmeyen veya kısıtlanan tarayıcılarda gereksiz kayıt engeli oluşturuyordu.
- ensureProjectStorageBudget() artık estimate çağrısı hata verirse veya quota/usage değerleri geçersiz/tutarsızsa ön kontrolü atlar. Geçerli tahmin yetersiz alan gösteriyorsa kayıt yine kaynak baytları okunmadan durur. IndexedDB yazımı nihai kota kontrolü olmaya devam eder.
- tests/studio-project.test.cjs içine iki regresyon grubu eklendi: estimate Promise rejection sonrası iki kaynak okunup kaydın sürmesi; sıfır/negatif/tutarsız/NaN tahminlerin ön kontrolü devre dışı bırakması. Mevcut yetersiz-kota testi, geçerli düşük kota halinde erken reddin korunduğunu doğrulamaya devam eder.
- Kod: https://github.com/canuck963/-MIXORA/commit/34975519f107e5cad306672302a20793159d385e. Test: https://github.com/canuck963/-MIXORA/commit/42e3cfd8b0ae27ec73d10f497e81cc728ffb3a2e.
- Bu commit için CI sonucu henüz alınmadı; GitHub Actions Node, syntax, Python, Chromium ve WebKit kontrolleri tamamlanmadan başarılı kabul edilmeyecek.
- Fiziksel iPhone Safari'de gerçek kota davranışı, iki izinli gerçek ses dosyasıyla kaydet/aç, üç önerinin ayrı WAV/önizleme dinleme karşılaştırması, downbeat/phrase detection, gerçek SMTP ve üretim dağıtımı açık kalır. PR #1 taslak ve Issue #2 açık; PR #8/#9 dışındaki dallara ve main'e yazılmadı.


## 6 Aralık 2026 — Storage API erişimcisi hata toleransı
- Ek incelemede navigator.storage veya storage.estimate özelliğinin kendisinin getter üzerinden hata fırlatabileceği görüldü (yalnızca Promise reddi değil). Gizlilik/kısıtlı tarayıcı ortamlarında bu senaryo isteğe bağlı ön kontrolü kaydı durdurarak bozabilirdi.
- ensureProjectStorageBudget() artık StorageManager/estimate özelliğine erişimi de try/catch içinde yapar. Erişimci hatasında ön kontrol atlanır; IndexedDB yazımı nihai kota kontrolü olarak kalır. Geçerli düşük kota tahmini hâlâ dosyalar okunmadan kaydı durdurur.
- Yeni regresyon testi, navigator erişimcisinin hata fırlattığı ortamda her iki kaynak dosyasının okunup projenin kaydedilebildiğini doğrular.
- CI bu commit sonrasında izlenecek; başarılı olduğu varsayılmayacak. Fiziksel iPhone Safari ve gerçek dosya testi hâlâ gerekli.
- Sonraki işler: iPhone Safari kota/kaydet/aç testi; gerçek iki parçayla üç farklı remix ve WAV karşılaştırması; downbeat/phrase tespiti; gerçek SMTP ve üretim dağıtımı. PR #1 taslak, Issue #2 açık; main değiştirilmedi.


## 7 Aralık 2026 — BPM analizinde örnekleme hızı dengeli RMS örneklemesi

- `assets/tempo.js` içindeki `analyzePulse` RMS zarfı, sabit `i += 4` örnekleme adımından 10 ms pencere başına en fazla yaklaşık 256 eşit aralıklı örnek kullanan sınırlı örneklemeye geçirildi. Önceki sabit stride 44.1/48/96 kHz decode hızlarında farklı analiz yoğunluğu oluşturabiliyordu; yeni adım bu farkı sınırlar ve mobil işlem maliyetini kontrol altında tutar.
- Yeni `tests/tempo-sampling.test.cjs`, 5.5 kHz sentetik vuruşları 44.1, 48 ve 96 kHz'de karşılaştırır; BPM, güven ve ilk vuruş fazının tutarlılığını denetler.
- Kod commit: 007b5ad; test commit: bf2b285. Ayrı dal: `codex/tempo-rms-sampling-20261207`, PR #9 dalından türetildi; PR #9 ve PR #8 dosyaları değiştirilmedi.
- CI henüz yeni test commit'i için sonuç vermedi. Yerel checkout bu çalışma ortamında mevcut olmadığından tam Node/Python/Chromium/WebKit paketi çalıştırılmadı. PR taslak açılarak CI ve kod incelemesi beklemeye alındı.
- Bu değişiklik BPM/onset analizindeki örnekleme yoğunluğunu dengeler; downbeat/phrase detection, pitch-preserving time-stretch, gerçek şarkı kalitesi veya fiziksel iPhone Safari doğrulaması değildir. Sonraki adımlar: yeni CI'da test eşiklerini doğrula; iki gerçek parçada BPM/beat fazını ölç ve dinle; iPhone Safari'de analiz süresi/belleğini kaydet; üç remix WAV/önizleme plan eşitliğini ayrıca tamamla.

## 8 Aralık 2026 — BPM RMS analizinde bozuk örnek toleransı

- `assets/tempo.js` içindeki 10 ms RMS zarfı, decode edilmiş ses örneği NaN/Infinity olduğunda artık bu örneği sayım ve güç toplamına katmıyor. Böylece tek bozuk örnek tüm sonraki frame'lerde `previous` seviyesini NaN yaparak pulse analizini zehirlemiyor. Tamamen geçersiz bir frame sıfır enerji kabul edilir; kalan geçerli örnekler analiz edilmeye devam eder.
- Örnekleme stride'ı analiz başına bir kez hesaplanır; her kanal/frame için tekrar oluşturulmaz.
- `tests/tempo-sampling.test.cjs` içine bir RMS frame'inin bozulduğu, ancak kalan 120 BPM sentetik atakların analiz edilebilir kaldığı regresyon eklendi.
- İlk kod commit'i [8af605d](https://github.com/canuck963/-MIXORA/commit/8af605deb8f6aac7e0e1dc4e16881cb5ee34f5e1); test commit'i [6444401](https://github.com/canuck963/-MIXORA/commit/6444401db23c699879cd58919b31bcc926e2dbaf).
- Önceki sample-rate değişikliği için push CI #352, #353 ve progress CI #354 başarılıydı. Yeni 8af605d/6444401 commit'leri için yeni CI sonucu henüz doğrulanmadı; yeşil kabul edilmemeli.
- Kalanlar: yeni CI'da tam Node/syntax/Python/Chromium/WebKit zincirini doğrula; iki kullanım izinli gerçek parçada BPM/beat fazını dinleyerek değerlendir; fiziksel iPhone Safari analiz süresi/bellek testi; gerçek downbeat/phrase tespiti; üç ayrı remix WAV/önizleme kalite karşılaştırması; gerçek SMTP ve üretim dağıtımı.
