// PWA önbelleği (sw.js) ve dil kalıcılığı gibi tarayıcı dışı davranışlar: service worker kodu vm'de, sahte
// self/caches ile çalıştırılır.
'use strict';
const vm = require('vm');
const { test, assert } = require('./lib/harness');
const { loadApp, read } = require('./lib/load');

// sw.js'i sahte bir service worker bağlamında yükler; dinleyicileri ve önbellek deposunu döndürür
function loadSW(initialCaches) {
    const store = new Set(initialCaches);
    const deleted = [];
    const listeners = {};
    const sandbox = {
        self: { addEventListener: (t, fn) => { listeners[t] = fn; }, skipWaiting() {}, clients: { claim() {} } },
        caches: {
            keys: () => Promise.resolve([...store]),
            delete: (k) => { deleted.push(k); store.delete(k); return Promise.resolve(true); },
            open: () => Promise.resolve({ addAll: () => Promise.resolve(), put: () => Promise.resolve() })
        }
    };
    vm.createContext(sandbox);
    vm.runInContext(read('sw.js'), sandbox);
    return { listeners, deleted, store, cacheName: vm.runInContext('CACHE_NAME', sandbox) };
}

test('sw: etkinleşirken yalnız bu uygulamanın eski önbelleklerini siler, öteki vetin uygulamalarınkine dokunmaz', async () => {
    const sw = loadSW(['vetin-eccentricity-v1', 'vetin-eccentricity-v2', 'vetin-bending-v4', 'vetin-momentofinertia-v3', 'baska-site-v1']);
    let waited = null;
    sw.listeners.activate({ waitUntil: (p) => { waited = p; } });
    await waited;
    assert.deepEqual(sw.deleted, ['vetin-eccentricity-v1'], 'yalnız kendi eski sürümü silinir');
    assert.deepEqual([...sw.store].sort(), ['baska-site-v1', 'vetin-bending-v4', 'vetin-eccentricity-v2', 'vetin-momentofinertia-v3'], 'öteki önbellekler yerinde');
    assert.equal(sw.cacheName, 'vetin-eccentricity-v2', 'güncel önbellek korunur');
});


// --- Dar ekran ---
test('mobil: 0 boyutlu tuvale çizilmez (drawImage hatası); son geçerli boyut korunur', () => {
    const { ctx, run } = langApp();
    const wrap = ctx.document.getElementById('canvas-content-wrapper');
    wrap.getBoundingClientRect = () => ({ width: 640, height: 480 });
    run('resizeCanvas()');
    assert.equal(run('canvas.width'), 640, 'normal boyutlanma');
    wrap.getBoundingClientRect = () => ({ width: 0, height: 480 });   // sol + sağ panel tuvale yer bırakmadı
    ctx.__drawn = 0;
    run('draw = function () { __drawn++; }');
    run('resizeCanvas()');
    assert.equal(run('canvas.width'), 640, 'önceki boyut korunur');
    assert.equal(ctx.__drawn, 0, '0 boyutlu tuvale çizim denenmedi');
});

test('mobil: dar ekran kuralı gövdeyi dikey akıtır, tuvali ilk sıraya koyar, 3B paneli alta alır', () => {
    const css = read('style.css');
    const at = css.indexOf('@media (max-width: 860px)');
    assert.ok(at > 0, '860 px kuralı yok');
    const block = css.slice(at);
    ['flex-direction: column', 'overflow-y: auto', '#middle-area {', 'order: 1', '#left-panel {', 'order: 2', 'order: 3',
        '#middle-area.view-3d-active #center-panel', '!important', '#panel-resizer'].forEach((s) => assert.ok(block.includes(s), 'eksik: ' + s));
    // Sabit panel genişlikleri: kural eşiği bunların toplamından (≈560 px) büyük olmalı, yoksa tuval yine çöker
    const w = (sel) => Number((css.match(new RegExp(sel + ' \\{[^}]*?width: (\\d+)px')) || [])[1]);
    assert.ok(860 > w('#left-panel') + w('#right-panel') + 2 * 15 + 30 + 250, 'eşik panel genişliklerinden küçük kalmamalı');
});

// --- Bağlantılar ---
test('bağlantı: GitHub bağlantısı bu uygulamanın deposuna (vetin-eccentricity) gider, Atalet Momenti\'ne değil', () => {
    const { read } = require('./lib/load');
    const bad = [];
    ['index.html', 'translations.js', 'README.md'].forEach((f) => {
        if (/github\.com\/rasimtemur\/vetin-momentofinertia/.test(read(f))) bad.push(f);
    });
    assert.deepEqual(bad, [], 'yanlış depo bağlantısı');
    // "Hakkında" metni 33 dilin hepsinde doğru depoya bağlanır
    const { run } = langApp();
    const missing = Array.from(run(`Object.keys(translations).filter(l => !/github\\.com\\/rasimtemur\\/vetin-eccentricity/.test(translations[l].aboutContent))`));
    assert.deepEqual(missing, [], 'aboutContent doğru depoya bağlanmayan diller');
    assert.ok(/github\.com\/rasimtemur\/vetin-eccentricity/.test(read('index.html')), 'panel alt bilgisindeki bağlantı');
});

// --- Dil kalıcılığı ---
// Sahte pencerede dinleyiciler çalışmaz: addEventListener kaydedilir, olay elle tetiklenir.
function langApp() {
    const app = loadApp();
    const listeners = {};
    app.context.addEventListener = (t, fn) => { listeners[t] = fn; };
    return { ctx: app.context, run: (c) => app.run(c), listeners };
}

test('dil: seçilen dil ortak anahtara kaydedilir (panel, ek menü ve açılış ekranı aynı olaydan)', () => {
    const { ctx, run, listeners } = langApp();
    run('initLanguage()');
    run(`setLanguage('de')`);
    listeners.languageChanged({ detail: { language: 'de' } });
    assert.equal(ctx.localStorage.getItem('selectedLanguage'), 'de');
    listeners.languageChanged({ detail: { language: 'ja' } });
    assert.equal(ctx.localStorage.getItem('selectedLanguage'), 'ja', 'son seçim kalır');
    listeners.languageChanged({});   // detail'siz olay depoyu bozmaz
    assert.equal(ctx.localStorage.getItem('selectedLanguage'), 'ja');
});

test('dil: açılışta kayıtlı dil geri yüklenir; geçersiz ya da boş kayıt Türkçe bırakır', () => {
    let a = langApp();
    assert.equal(a.run('currentLanguage'), 'tr', 'varsayılan');
    a.ctx.localStorage.setItem('selectedLanguage', 'en');
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'en', 'kayıtlı dil yüklendi');
    assert.equal(a.run(`t('appMenuAbout')`), a.run(`translations.en.appMenuAbout`), 'çeviriler o dilde');

    a = langApp();
    a.ctx.localStorage.setItem('selectedLanguage', 'xx');
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'tr', 'bilinmeyen dil yok sayılır');

    a = langApp();
    a.ctx.localStorage.setItem('selectedLanguage', 'constructor');
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'tr', 'prototip adları (constructor) dil sayılmaz');

    a = langApp();
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'tr', 'kayıt yok');
});

test('dil: kayıtlı dil için düğme varsa düğmeye tıklanır (etkin dil işareti ve ek dil menüsü güncellensin)', () => {
    const a = langApp();
    a.ctx.localStorage.setItem('selectedLanguage', 'fr');
    let clicked = null;
    a.ctx.document.querySelector = (sel) => (sel.includes('data-lang="fr"') ? { click: () => { clicked = 'fr'; a.run(`setLanguage('fr')`); } } : null);
    a.run('initLanguage()');
    assert.equal(clicked, 'fr', 'düğme tıklandı');
    assert.equal(a.run('currentLanguage'), 'fr');
});

test('dil: tercih deposu istisna atsa da açılış çalışır', () => {
    const a = langApp();
    Object.defineProperty(a.ctx, 'localStorage', { get() { throw new Error('SecurityError'); } });
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'tr');
    a.listeners.languageChanged({ detail: { language: 'en' } });   // yazma da sessizce başarısız olur
});

// Ortak anahtar 'selectedLanguage': ana sayfa, beam, planestress ve planestrain da bunu okur/yazar.
// Çince orada 'cn', bu uygulamanın sözlüğünde 'zh'.
test('dil: Çince ortak anahtarda cn, bu uygulamada zh olarak geçer', () => {
    const { ctx, run, listeners } = langApp();
    run('initLanguage()');
    listeners.languageChanged({ detail: { language: 'zh' } });
    assert.equal(ctx.localStorage.getItem('selectedLanguage'), 'cn', 'ortak anahtara cn yazılır');

    const a = langApp();
    a.ctx.localStorage.setItem('selectedLanguage', 'cn');
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'zh', 'cn okununca zh uygulanır');
});

test('dil: eski vetinLanguage anahtarı yalnız ortak anahtar yokken okunur ve hiç yazılmaz', () => {
    let a = langApp();
    a.ctx.localStorage.setItem('vetinLanguage', 'de');
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'de', 'eski anahtar geri uyum için okunur');
    a.listeners.languageChanged({ detail: { language: 'fr' } });
    assert.equal(a.ctx.localStorage.getItem('vetinLanguage'), 'de', 'eski anahtara yazılmaz');
    assert.equal(a.ctx.localStorage.getItem('selectedLanguage'), 'fr');

    a = langApp();
    a.ctx.localStorage.setItem('vetinLanguage', 'de');
    a.ctx.localStorage.setItem('selectedLanguage', 'en');
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'en', 'ortak anahtar eskisinden üstündür');

    // Ortak anahtardaki dil bu sözlükte yoksa (başka uygulamanın dili) eski anahtara düşülür
    a = langApp();
    a.ctx.localStorage.setItem('selectedLanguage', 'xx');
    a.ctx.localStorage.setItem('vetinLanguage', 'it');
    a.run('initLanguage()');
    assert.equal(a.run('currentLanguage'), 'it');
});

// --- Tema ---
// Kayıtlı tema yokken işletim sistemi izlenir; türetilen tema kaydedilmez (kaydedilseydi bu uygulamanın
// ilk ziyareti 'light'ı depoya yazar, ana sayfanın ve öteki uygulamaların sistem tercihini ezerdi).
function themeApp(systemDark) {
    const app = loadApp();
    app.context.matchMedia = () => ({ matches: systemDark });
    return { ctx: app.context, run: (c) => app.run(c), theme: () => app.context.document.documentElement.getAttribute('data-theme') };
}

test('tema: kayıtlı tema yokken sistem tercihi uygulanır ve depoya yazılmaz', () => {
    let a = themeApp(true);
    a.run('initTheme()');
    assert.equal(a.theme(), 'dark', 'sistem koyuysa koyu');
    assert.equal(a.ctx.localStorage.getItem('theme'), null, 'türetilen tema kaydedilmez');

    a = themeApp(false);
    a.run('initTheme()');
    assert.equal(a.theme(), 'light');
    assert.equal(a.ctx.localStorage.getItem('theme'), null);
});

test('tema: kayıtlı tema (blueprint dahil) sistem tercihine üstündür; kullanıcı seçimi kaydedilir', () => {
    const a = themeApp(true);
    a.ctx.localStorage.setItem('theme', 'blueprint');
    a.run('initTheme()');
    assert.equal(a.theme(), 'blueprint');

    a.run(`setTheme('light', false)`);
    assert.equal(a.theme(), 'light');
    assert.equal(a.ctx.localStorage.getItem('theme'), 'light', 'kullanıcı seçimi kalıcıdır');
});

test('tema: sistem tercihi okunamazsa (matchMedia yok ya da istisna atar) açık tema', () => {
    const a = themeApp(false);
    a.ctx.matchMedia = () => { throw new Error('yok'); };
    a.run('initTheme()');
    assert.equal(a.theme(), 'light');
});
