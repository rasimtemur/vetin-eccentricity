# CLAUDE.md — Vetin | Dış Merkezlik (Eccentricity)

Dış merkezli eksenel yük altında kesit gerilmelerini hesaplayan, tarayıcıda çalışan
ders aracı. Derleme adımı, paket yöneticisi, bağımlılık kurulumu **yok**: klasik
`<script>` etiketleriyle yüklenen statik dosyalar, tek bir genel kapsam.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | HTML iskeleti, araçlar, sonuç panelleri, açılış ekranı (`#startupModal`) |
| `script.js` | Neredeyse her şey: durum, tema, olaylar, hesap (`hesapla`), 2B çizim, dosya, açılış ekranı |
| `script3d.js` | Three.js 3B görünüm (Three.js CDN'den gelir) |
| `poly_utils.js` | Kesit özellikleri (`sectionProperties`), katı çakışma denetimi (`shapesOverlapExact`) ve SVG ile boşluklu 3B kesitler için PolyBool konturları (`getUnifiedPolygons`) |
| `translations.js` | 33 dil, tek sözlük; `t()`, `setLanguage()`, `applyTranslations()` |
| `style.css` | Temalar (light / dark / blueprint) |
| `sw.js` | PWA önbelleği (network-first; sürüm `vetin-eccentricity-v2`; etkinleşirken YALNIZ `vetin-eccentricity-` önekli eski önbellekleri siler) |
| `tests/` | Kalıcı testler: `node tests/run.js` (bkz. Doğrulama) |

Kaynak VB projesi (`Hesap.vb`, `NKDMCizim.vb` vb.) bu klasörde değildir; kardeş projede
`../../bending/bending/20221206 - Atalet Momenti - Eğilme - Dış Merkezlik/`. exe/rar/pdb içerir —
buraya kopyalanmamalı, yayımlanmamalı.

Yükleme sırası: `translations.js → three.min.js (CDN) → polybool (CDN) → poly_utils.js
→ script.js → script3d.js`. `init()` `DOMContentLoaded`'a bağlıdır.

## Dil ve üslup

- Kod yorumları, arayüz metinleri ve kullanıcıyla iletişim **Türkçe**; `README.md`
  İngilizce (dışa dönük belge).
- Yorumlar *neden*i anlatır. Mevcut yoğunluğa ve adlandırmaya uy (hesap fonksiyonları
  Türkçe: `hesapla`, `hesaplaDisMerkezlik`).
- Yeni sabitler dosya başındaki sabit bloğuna; sihirli sayı gömme. Tuvaldeki yük ve
  moment renkleri `POINT_LOAD_COLOR` / `MOMENT_VECTOR_COLOR` — kartlar da bunları kullanır. Kuvvet noktası
  kırmızıdır (`#E13838`; seçili nokta `#C0392B`); eskiden kesit kenarıyla aynı
  mavi-yeşil tondaydı ve kesitin üstünde seçilmiyordu.
- Yeni betik dosyası açmadan önce sor: her dosya `sw.js` ASSETS'e ve sürüm artışına girer.

## Koordinatlar ve veri modeli — en sık hata kaynağı

- **Izgara: x SOLA, y AŞAĞI pozitif**, dünya merkezi `(WORLD_SIZE_X/2, WORLD_SIZE_Y/2)`
  = (1000, 1000). `gridToScreen` x'i aynalar. Ekranda "sağ" küçük x demektir.
- Parçalar: `rectangles` `{x1,y1,x2,y2}`, `circles` `{type:'circle',cx,cy,r,subtype}`
  (`full`, `half-*`, `quarter-*`), `holes` (kesme araçları), `points` `{x,y,force}`.
- Kuvvet kN, **+ çekme, − basınç**. Ek merkezi moment `tbMoment` (kNm) ve
  `tbMomentAngle` (°); sağ paneldeki kutular `updateOutputs()` ile bunlardan eşitlenir.
  Sayfa varsayılanı **0**'dır ve `clearAll()` ikisini de sıfırlar (eskiden 1.5 kNm'ydi: yüksüz yeni kesitte
  σ = ±4 MPa görünüyordu).
- **Moment işaret kuralı** (`hesaplaDisMerkezlik`): panelde ve okta gösterilen `calc.momentX/Y`, ızgara
  eksenlerinde SAĞ EL KURALI vektörüdür ve Eğilme uygulamasıyla AYNIDIR: ek moment `M·(cos φ, sin φ)`
  olduğu gibi girer, kuvvetin momenti `−momentFX/FY`. Gerilme formülü (VB Hesap.vb biçimi) bunun TERSİYLE
  yazılmıştır: `physicalMomentX = momentFX − Mx_ek`, yani `calc.momentX = −physicalMomentX` HER durumda.
  Aynı M, φ girdisi iki uygulamada aynı yüzü çeker (φ = 0° alt yüzü çeker). Eskiden ek moment çevrilmiyordu:
  kuvvet + ek momentte panel 30 kNm gösterirken gerilmede 15 − 15 = 0 kullanılıyordu, ve aynı M, φ Eğilme'de
  ters yüzü çekiyordu. `drawStressDistribution` gradyanı `calc.momentX/Y`'den kurar (global işareti
  önemsiz), bu eşitlik sayesinde karışık durumda da gerilme noktalarıyla uyuşur. Testi `tests/moment.test.js`
  (Eğilme uygulamasından ölçülmüş 8 açı + rapordaki örnek). Saklı projeler ek momentle farklı gerilme verir.
- `calc.neutralXt` / `neutralYt` ızgara eksenlerinde, G'ye göre (panelde de öyle): σ = Gx·x + Gy·y + N/A
  ile x_t = −(N/A)/Gx, y_t = −(N/A)/Gy. x_t'nin eksisi eskiden yoktu; `getNeutralAxisAnchor` bunu `cx − xt`
  ile telafi ediyordu (şimdi `cx + xt`). Testi `tests/neutral.test.js` (çekirdek yarıçapı bağıntısı).
- Moment yoksa (merkezi yük) `drawStressDistribution` düzgün yayılı diyagramı ekranda kesitin sağına çizer
  (T1/T2 ve tarafsız eksen yok); `fitToScreen` bu durumda da diyagramı kapsar.
- Tuvalde T1 = `maxStressPoint` (σmaks), T2 = `minStressPoint` (σmin) (eskiden tersti).
- Kuvvet noktası konumu `snapLoadPoint`: "Kuvveti ızgaraya yapıştır" (`cbSnapLoads`, varsayılan açık, saklanmaz)
  açıkken ızgara kesişimine, kapalıyken serbest (`FREE_LOAD_STEP` = 0.1 mm'ye yuvarlanır). Parçalar her zaman
  `snapToGrid`. Nokta MUTLAK konumla taşınır (başlangıç + imlecin ham kayması, sonra `snapLoadPoint`); Shift
  baskın olmayan koordinatı başlangıçtaki gibi kilitler.
- Kuvvetin G'ye göre koordinatı (`loadCoordsFromCentroid`, `formatLoadCoords`; tuval eksenleri, x_t/y_t gibi):
  kuvvet aracında imleç yanındaki `dimensionLabel` (+ yarı saydam `pointPreview`), taşırken aynı etiket, sağ
  paneldeki kuvvet listesinde (`updateForcesList`, her hesaptan sonra yeniden kurulur). Kesit yoksa gösterilmez.
  Testi `tests/loads.test.js` (gerçek fare işleyicileriyle).
- Çakışan dolu parçalar hata sayılır (`checkIntersectionExists` → `calc.overlap`, sonuçlar sıfırlanır, panelde
  "—", durum satırında `statusOverlap`; `updateStatus` bu iletiyi araç yönergesinin önüne koyar);
  bitişik kenarlar çakışma değildir.
- Birbirine DEĞMEYEN parçalar (ya da boşluğun ikiye böldüğü kesit) hata değil uyarıdır: `isSectionConnected`
  → `calc.separate`, durum satırında `statusSeparate`; sonuçlar gösterilir (tek rijit kesit varsayımı). Noktasal
  değme "değiyor" sayılır; boşluklu kesitte PolyBool çevrelerinin sayısına bakılır (PolyBool yoksa bakılmaz).
- `MIN_MOMENT` (1 N·mm) altındaki moment yok sayılır: φM, φn, x_t, y_t "—" yazar, tarafsız eksen çizilmez.
  Açılar `formatAngle`, sonuçlar `formatFixed` ile yazılır ("360.0" ve "-0.00" çıkmaz).
- Geri al / yinele: model anlık görüntüleri (`modelHistory`) `hesapla()` içindeki `recordHistory()`'den kaydedilir;
  modeli değiştiren her yol oradan geçer. Sürükleme sürerken kaydedilmez (bırakınca tek adım), 1 sn içinde art arda
  gelen moment değişiklikleri tek adımdır. Kısayollar ve Delete, metin/sayı kutusunda yazarken çalışmaz (`isTextEntry`).
  Modele yeni bir alan eklenirse `captureModel` / `restoreHistory`'ye de eklenmelidir.
- N = ΣP `externalForcesBox`'ta; I1, I2, φ yalnız "Asal Eksenler" açıkken görünür (`updatePrincipalResults`).
- Boşluk aracı: `btnCutMode` aynı dört çizim aracını `CUT_TOOLS` karşılığına (cut*) çevirir; kip ayrı değişkende
  değil `currentTool`'dadır. `addHole` boşluğu hep `holes`'a koyar (dikdörtgen kesme de artık katıyı
  parçalamaz); hiçbir katıya değmeyen boşluk eklenmez. Boşluk taşınır ve silinir, boyutu değiştirilemez.
- Kesit özellikleri parçaların KAPALI FORM integralleridir (`sectionProperties`, `hesaplaAtalet`):
  tam sonuç (10×10 karede Ix = 833.33). Eskiden 1 mm'lik hücre merkezlerinde integraldi: Ix, A/12
  kadar küçük çıkıyor, kenarı hücre merkezine denk gelen ondalıklı kesitte hata %10-20'ye varıyordu.
  Hesap kesitin sınır kutusu MERKEZİNE ötelenmiş çerçevede yapılır (orijin ≈1000'de `∫y²−Aȳ²`
  çıkarması 1e-11 bağıl gürültü bırakırdı).
  - Boşluk TEK katının içindeyse ve başka boşlukla örtüşmüyorsa kapalı formla çıkarılır (`holeInsideSolid`,
    muhafazakâr: şüphede false). Katıyı delip taşan, birden çok katıya yayılan, kesişen boşluklarda ve yay
    dilimli katılarda PolyBool ile (katılar ∩ boşluklar) çokgenleri çıkarılır; PolyBool yoksa
    `sectionProperties` null döner ve `hesaplaAtalet` ESKİ 1 mm'lik hücre integraline düşer (yedek).
  - Ön koşul: katılar KESİŞMEZ. `shapesIntersect` bu yüzden kesin örtüşme alanını PolyBool'dan alır
    (`shapesOverlapExact`; eski nokta örnekleme adımdan ince dilimi kaçırırdı); PolyBool yoksa örneklemeye düşer.
  - Yay açıları ızgara çerçevesindedir (`ARC_RANGE_GRID`, isPointInShape ile aynı). `circleToPolygon` ise 3B
    çerçevesindedir ve alt tipleri her iki eksende ters çevirir: ızgarada çokgen gerekirse `shapeToPolygonGrid`.
  Gerilme uç değerleri MALZEMENİN sınırında aranır (`stressCandidates`, PolyBool'suz): katı ve boşluk köşeleri,
  yay teğet noktaları, boşluk–katı ve boşluk–boşluk sınır kesişimleri; çevresinde malzeme olmayan aday elenir
  (`touchesMaterial`). Eskiden yalnız katı köşelerine bakılırdı; boşluğun kestiği köşe σ'yu yanlış verirdi.
  Boşluklu kesitte `calc.xMin…yMax` de buradan gelir (`materialBounds`).
- Tuval pointer olaylarını dinler (`onPointerDown/Move/Up/Cancel/Leave`), fare ve kalem doğrudan
  `onMouseDown/Move/Up`'a gider. Dokunmada iki parmak yakınlaştırır/kaydırır ve süren çizimi iptal eder; kuvvet
  basınca değil parmak kalkınca konur (parmak noktayı kapatır).
- Proje dosyası `saveProject()` / `loadProjectData()`. Dosya açma ve hazır modeller
  AYNI `loadProjectData()` yolundan geçer. Değer varlığı `!== undefined` ile sınanır;
  eskiden `if (değer)` vardı ve 0 moment atlanıyordu.

## Açılış ekranı

- `initStartupModal()`, `init` içindeki 50 ms'lik setTimeout'ta, `resizeCanvas()`
  SONRASINDA kurulur: hazır model seçilince `fitToScreen()` doğru tuval boyutuyla çalışsın.
- "Bir daha gösterme" → `prefSet('eccentricityHideStartup', '1')`. Anahtar projeye
  özeldir; vetin uygulamaları aynı kökenden yayınlandığı için ortak bir ad öteki
  uygulamaların ekranını da kapatırdı.
- Hazır modeller `STARTUP_PRESETS`'te **x sağa, y yukarı** ve modelin kendi merkezine
  göre yazılır (okunaklı olsun); ızgaraya `presetProjectData()` çevirir. Moment HER
  modelde açıkça yazılır (yoksa 0) — yazılmasaydı önceki modelin momenti sessizce girerdi.
- **Kart görselleri SVG'dir ve modelin kendi geometrisinden üretilir**
  (`presetThumbSVG`): elle çizilmiş resim olsaydı ölçüler değiştiğinde sessizce yalan
  söylerdi. Renkler `getCanvasColors()` ve yük/moment sabitlerinden gelir; önce kalın
  kenarlıklar, sonra dolgular çizilir ki bitişik parçaların ek yeri görünmesin.
- Örnekler dış merkezliğin AYRI yönlerini gösterir (yalnız ölçü değişikliği değil):
  çekirdek sınırı, iki eksenli, T'de merkezin kayması, L'de Ixy ≠ 0 ile eğik tarafsız
  eksen, çok yük + kesit dışı yük, N + M ≡ e = M/N, dış merkezli çekme. Yeni örnek bu
  listede olmayan bir kavram göstermeli ve beklenen sonucuyla teste girmelidir.
- **Kart metinleri 33 dile çevrilir**: `preset_<id>` / `presetDesc_<id>`. `presetText()`
  anahtar yoksa (t() anahtarın kendisini döndürür) modelin Türkçe `name`/`desc`'ine
  düşer. Kartlar JS ile kurulduğu için `applyTranslations()` onlara dokunmaz:
  `languageChanged` ve tema değişiminde (`setTheme`) `renderStartupPresets()` yeniden
  çağrılır (yalnız ekran açıkken).
- Ekrandaki TR/EN/DE/CN düğmeleri sol paneldeki karşılığına tıklar; etkin dil işareti
  tek yerden (`setupEventListeners`) güncellenir.

## Çok dillilik

- Tek sözlük `translations.js`. `t()`'nin **yedek zinciri yok**: seçili dilde anahtar
  yoksa anahtarın kendisini döndürür. Bu yüzden yeni anahtar 33 dile birden yazılır
  (açılış ekranı anahtarları testle denetlenir).
- JS ile kurulan içerik `languageChanged` dinleyip kendini yeniden kurmalıdır.
- Metni simge olan düğmeler `data-i18n-title` alır: `applyTranslations` hem `title` hem `aria-label` yazar. Metni
  hiç olmayan öğe (3B tuval) `data-i18n-aria` alır. 2B tuvalin `aria-label`'ı sonuç özetidir (`updateCanvasSummary`).
  Yeni girişe `<label for>` ya da (sembol etiketliyse) `aria-label` verilir; adsız giriş testte yakalanır.
- "T.E." kısaltması yalnız tr/en'de vardır (`neutralAxisAbbr`); öteki dillerde "σ = 0" yazar (kısaltma uydurulmadı).
- Sözlük değerleri çift tırnaklı JS dizesidir; HTML içeren değerlerde öznitelikler tek
  tırnakla yazılır.

## Kalıcı tercihler

`localStorage`'a erişimin KENDİSİ istisna atabilir (gizli sekme, gömülü webview, site
verisi kapalı). Bütün okuma/yazma `prefGet()` / `prefSet()` üzerinden geçer —
doğrudan `localStorage` çağırma. Tema okuması `init()`'in ilk işidir; korumasız olsaydı
uygulama hiç açılmazdı. Seçili temanın işareti depodan değil `data-theme`'den okunur.

Dil de saklanır: `initLanguage()` (`init` içinde, `setupEventListeners`'tan sonra) `languageChanged`
olayını dinleyip `LANG_KEY` (`selectedLanguage`) yazar ve açılışta kayıtlı dili geri yükler (düğmeye
tıklayarak: etkin dil işareti ve ek dil menüsü de güncellensin). Bu anahtar bilerek vetin uygulamaları
arasında ORTAKTIR (aynı kaynakta yayınlanırlar): ana sayfa, beam, planestress, planestrain ve öteki
uygulamalar da bunu okur/yazar. Ortak anahtarda Çince `cn`'dir, bu uygulamanın sözlüğünde `zh`:
`toSharedLang`/`fromSharedLang` çevirir. Eski sürümün `vetinLanguage` anahtarı yalnız geri uyum için,
ortak anahtar yoksa ya da sözlükte olmayan bir dil taşıyorsa OKUNUR; hiç yazılmaz. Açılış ekranı anahtarı
ise bilerek projeye özeldir.

Tema: kayıtlı tema yokken `systemTheme()` ile işletim sisteminin tercihi uygulanır ve KAYDEDİLMEZ
(`setTheme(theme, shouldRedraw, persist = false)`); yalnız kullanıcının bilinçli seçimi `theme` anahtarına
yazılır. Açılışta 'light' yazılsaydı bu uygulamanın ilk ziyareti ana sayfanın ve öteki uygulamaların sistem
tercihini ezerdi.

## Doğrulama

```
node tests/run.js            # bütün testler (~5 sn; çoğu ince örneklemeli bağımsız integral), paket kurulumu yok
node tests/run.js notch      # adında "notch" geçenler
node tests/run.js kesit      # kesit özellikleri (kapalı form ↔ örnekleme)
```

- `tests/lib/load.js` → `loadApp()`: `index.html`'deki yerel betikleri (3B hariç) sahte DOM'la ayrı bir vm bağlamında yükler. `init()` çalışmaz; test durumu kendisi kurar.
  Üst düzey adlara `run('calc.sigmaMax')` ile erişilir. PolyBool CDN'den geldiği için
  testte yoktur; yalnız onun iletisi susturulur.
- `tests/section.test.js`: kapalı form kesit özellikleri, uygulamanın KENDİ şekil tanımına (`isPointInShape`)
  karşı ince örneklemeli integralle (9 alt tipin hepsi, yay yönleri dahil), kare için elle (h⁴/12);
  boşluk sınıfları. PolyBool gerektiren testler (taşan/kesişen/çok katılı boşluk, ince örtüşme) kardeş
  projedeki `../bending/bending/vendor/polybool.min.js` varsa çalışır, yoksa ATLANIR ve uyarı yazılır.
- `tests/holes.test.js`: boşluk aracı (gerçek işleyicilerle), boşluklu kesitte uç gerilme (malzemenin ince
  taranmasıyla karşılaştırma, bütün daire dilimleri), çakışma iletisi, momentin sıfırlanması, dokunma.
- `tests/neutral.test.js`: x_t, y_t (çekirdek yarıçapı bağıntısı), gerilme diyagramı, T1/T2 adları.
- `tests/moment.test.js`: moment işaret kuralı. Eğilme uygulamasından ÖLÇÜLMÜŞ tablo (aynı kesit, M, φ → aynı
  σ, köşe, α), rapordaki 03 örneği, panel momentinin gerilme alanını yeniden üretmesi.
- `tests/pwa.test.js`: sw.js yalnız kendi önbelleklerini siler (vm'de sahte `caches`), dil kalıcılığı (ortak anahtar, cn↔zh, eski anahtar), tema (sistem tercihi kaydedilmez),
  0 boyutlu tuval, dar ekran CSS kuralı, GitHub bağlantıları.
- `tests/panel.test.js`: φM / "—" / N yazımı, değmeyen parçalar, geri al / yinele (gerçek işleyicilerle), adsız giriş
  kalmaması, sayfadaki ve betiklerdeki BÜTÜN çeviri anahtarlarının 33 dilde olması.
- `tests/startup.test.js`: her hazır model hatasız yüklenir ve beklenen A, Ix, Iy, Ixy,
  σmax, σmin ve uç gerilmenin KONUMUNU verir. Beklenenler uygulamanın formüllerini
  kullanmaz: elle hesap tablosu + denge denklemlerinden bağımsız çözüm (`solveRects`).
  Ayrıca: momentin devralınmaması, 0 değerlerin yüklenmesi, çeviri yedeği, 33 dilde
  anahtarlar, görselin geometriden üretilmesi, depo istisnası.
- Mekanik bir iddia ekliyorsan bağımsız bir kaynağa karşı testle gelsin; oturumluk
  betikte kalmasın.
- Görsel değişiklikte başsız Chrome ile render alıp bak (açık / koyu / ozalit, dar ekran).

## Bilinen sorunlar (bu işin kapsamı dışında kaldı)

- Ozalit temada logo alanı beyaz kalır (burulmadaki `.logo-container` kuralı yok).
- Dar ekran düzeni (≤ 860 px) tuvali üstte, panelleri altta alt alta dizer; araç çubuğu tuvalin üstünde yataydır ve
  `fitToScreen` çizimi onun altına sığdırır; dokunmatik cihazda tuval
  `touch-action: none` olduğundan sayfa kaydırması tuvalin dışından yapılır. Gerçek telefonda denenmedi
  (yalnız 390 px emülasyon ve Chrome'un dokunma emülasyonu).

## Değişiklik sonrası

- `node tests/run.js` yeşil olmalı.
- Kullanıcıya görünen davranış değiştiyse `README.md`'yi güncelle (örnek tablosu dahil).
- Yeni betik dosyası: index.html sırası + `sw.js` ASSETS + önbellek sürümü birlikte.
