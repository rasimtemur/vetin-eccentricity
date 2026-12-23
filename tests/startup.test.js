// Açılış ekranı: her hazır model hatasız yüklenir ve BEKLENEN mekanik sonucu verir.
//
// Beklenen değerler iki bağımsız yoldan gelir ve uygulamanın formüllerini kullanmaz:
//   1) EXPECTED tablosu — elle hesap: σ = N/A·(1 ± 6e/h) (dikdörtgen), σ = N/A ± M·c/I,
//      T ve L için parçalara ayırma + paralel eksen teoremi.
//   2) solveRects() — gerilme alanını σ = a + b·x + c·y diye alıp üç denge
//      denkleminden (∫σ dA = N, ∫σx dA = N·eₓ, ∫σy dA = N·e_y) çözer. Simetrik olmayan
//      kesitte de geçerlidir; tablodaki elle hesabı da sınar (yazım hatası yakalanır).
//
// Koordinatlar modelin kendi düzenindedir (x sağa, y yukarı); uygulamanın ızgarası
// (x sola, y aşağı, merkez 1000) burada geri çevrilir.
'use strict';
const { test, assert } = require('./lib/harness');
const { loadApp } = require('./lib/load');

const W = 1000;   // dünya merkezi (WORLD_SIZE / 2)

// Birimler: mm², mm⁴, MPa; konum: en büyük / en küçük gerilmenin köşesi (model düzeni)
const EXPECTED = {
    kern:     { A: 60000, Ix: 450e6, Iy: 200e6, Ixy: 0, smax: 0, smin: -10, pmin: [null, 150], pmax: [null, -150] },
    biaxial:  { A: 120000, Ix: 1600e6, Iy: 900e6, Ixy: 0, smax: 3.75, smin: -13.75, pmin: [150, 200], pmax: [-150, -200] },
    tsection: { A: 14400, Ix: 50.27556e6, Iy: 27.52e6, Ixy: 0, smax: -3.437, smin: -23.805, pmin: [null, 0], pmax: [null, 200] },
    // Ix = 20·150³/12 + 3000·(75 − ȳ)² + 80·20³/12 + 1600·(10 − ȳ)², ȳ = 241000/4600 (elle: 10 087 029)
    lsection: { A: 4600, Ix: 10.08703e6, Iy: 3.56203e6, Ixy: -3.39130e6, smax: 22.581, smin: -54.057, pmin: [0, 0], pmax: [100, 20] },
    corbel:   { A: 90000, Ix: 675e6, Iy: 675e6, Ixy: 0, smax: 1.111, smin: -12.222, pmin: [150, null], pmax: [-150, null] },
    notch:    { A: 1200, Ix: 40000, Iy: 360000, Ixy: 0, smax: 100, smin: 0, pmin: [-30, null], pmax: [30, null] }
};
// Daire (Ø200, P = −200 kN merkezde + M = 10 kNm): A = πr², I = πr⁴/4
const R = 100;
const EQUIV = {
    A: Math.PI * R * R,
    I: Math.PI * R ** 4 / 4,
    smax: -200e3 / (Math.PI * R * R) + 10e6 * R / (Math.PI * R ** 4 / 4),     // +6.366
    smin: -200e3 / (Math.PI * R * R) - 10e6 * R / (Math.PI * R ** 4 / 4)      // −19.099
};

// Kesit özellikleri KAPALI FORMDA (poly_utils.js: sectionProperties) tam hesaplanır; sapma yalnız
// beklenen tablosundaki yuvarlamadır. (Eskiden 1 mm'lik hücre integraliydi: dikdörtgende Ix tam
// değerden A/12 küçük, dairede A ve I %0.05-3 sapıyordu; bkz. tests/section.test.js.)
const REL_RECT = 1e-3;     // σ: tablodaki 3-4 anlamlı basamak
const REL_CIRCLE = 1e-9;   // daire: beklenenler π'den türetilir, kapalı form tam
const ABS_STRESS = 0.05;   // MPa: sıfır beklenen gerilmeler için

// --- Bağımsız çözüm: dikdörtgen parçalar + noktasal yükler ---
function solveRects(rects, loads) {
    let A = 0, Sx = 0, Sy = 0;
    rects.forEach(([x1, y1, x2, y2]) => {
        const a = (x2 - x1) * (y2 - y1);
        A += a; Sx += a * (x1 + x2) / 2; Sy += a * (y1 + y2) / 2;
    });
    const cx = Sx / A, cy = Sy / A;
    let Ix = 0, Iy = 0, Ixy = 0;
    rects.forEach(([x1, y1, x2, y2]) => {
        const b = x2 - x1, h = y2 - y1, a = b * h;
        const dx = (x1 + x2) / 2 - cx, dy = (y1 + y2) / 2 - cy;
        Ix += b * h ** 3 / 12 + a * dy * dy;
        Iy += h * b ** 3 / 12 + a * dx * dx;
        Ixy += a * dx * dy;
    });
    const N = loads.reduce((s, l) => s + l.P * 1e3, 0);
    const Qx = loads.reduce((s, l) => s + l.P * 1e3 * (l.x - cx), 0);
    const Qy = loads.reduce((s, l) => s + l.P * 1e3 * (l.y - cy), 0);
    const det = Ix * Iy - Ixy * Ixy;
    const a0 = N / A, b = (Qx * Ix - Qy * Ixy) / det, c = (Qy * Iy - Qx * Ixy) / det;
    const corners = [];
    rects.forEach(([x1, y1, x2, y2]) => [x1, x2].forEach(x => [y1, y2].forEach(y =>
        corners.push({ x, y, s: a0 + b * (x - cx) + c * (y - cy) }))));
    const max = corners.reduce((m, p) => (p.s > m.s ? p : m));
    const min = corners.reduce((m, p) => (p.s < m.s ? p : m));
    return { A, cx, cy, Ix, Iy, Ixy, smax: max.s, smin: min.s, pmax: [max.x, max.y], pmin: [min.x, min.y] };
}

function fresh() {
    const app = loadApp();
    return { app, run: (code) => app.run(code) };
}

function loadPreset(run, id) {
    run(`loadProjectData(presetProjectData(STARTUP_PRESETS.find(p => p.id === '${id}')))`);
    return run(`({
        intersect: checkIntersectionExists(),
        A: calc.area, Ix: calc.Ix, Iy: calc.Iy, Ixy: calc.Ixy, N: calc.totalForce,
        smax: calc.sigmaMax, smin: calc.sigmaMin,
        pmax: calc.maxStressPoint && [${W} - calc.maxStressPoint.x, ${W} - calc.maxStressPoint.y],
        pmin: calc.minStressPoint && [${W} - calc.minStressPoint.x, ${W} - calc.minStressPoint.y]
    })`);
}

// Konum: beklenen tablo yalnız anlamlı ekseni verir (null = o eksen serbest; örn.
// tek eksenli dış merkezlikte en büyük gerilme bütün bir kenar boyuncadır)
function assertAt(got, want, msg) {
    want.forEach((v, i) => { if (v !== null) assert.close(got[i], v, 0, msg + ['.x', '.y'][i], 1e-6); });
}

test('her hazır modelin kimliği tek ve tanımı tam', () => {
    const { run } = fresh();
    const ids = Array.from(run('STARTUP_PRESETS.map(p => p.id)'));
    assert.equal(new Set(ids).size, ids.length, 'kimlikler tek');
    assert.deepEqual(ids.slice().sort(), Object.keys(EXPECTED).concat('equiv').sort(), 'her modelin beklenen sonucu var');
});

test('elle hesap tablosu bağımsız denge çözümüyle tutarlı', () => {
    const { run } = fresh();
    for (const id of Object.keys(EXPECTED)) {
        const p = run(`STARTUP_PRESETS.find(p => p.id === '${id}')`);
        const s = solveRects(Array.from(p.rects, r => Array.from(r)), Array.from(p.loads));
        const e = EXPECTED[id];
        ['A', 'Ix', 'Iy', 'Ixy'].forEach(k => assert.close(s[k], e[k], 1e-5, `${id}.${k}`, 1));
        assert.close(s.smax, e.smax, 1e-3, `${id}.σmax`, 1e-3);
        assert.close(s.smin, e.smin, 1e-3, `${id}.σmin`, 1e-3);
        assertAt(s.pmax, e.pmax, `${id} σmax konumu`);
        assertAt(s.pmin, e.pmin, `${id} σmin konumu`);
    }
});

for (const id of Object.keys(EXPECTED)) {
    test(`hazır model "${id}": hatasız yüklenir, beklenen kesit ve gerilmeleri verir`, () => {
        const { run } = fresh();
        const got = loadPreset(run, id);
        const e = EXPECTED[id];
        assert.equal(got.intersect, false, 'parçalar kesişmiyor');
        assert.close(got.A, e.A, 1e-9, 'A');
        ['Ix', 'Iy'].forEach(k => assert.close(got[k], e[k], 1e-6, k, 1));
        assert.close(got.Ixy, e.Ixy, 1e-5, 'Ixy', 1);
        assert.close(got.smax, e.smax, REL_RECT, 'σmax', ABS_STRESS);
        assert.close(got.smin, e.smin, REL_RECT, 'σmin', ABS_STRESS);
        assertAt(got.pmax, e.pmax, 'σmax konumu');
        assertAt(got.pmin, e.pmin, 'σmin konumu');
    });
}

test('hazır model "equiv": merkezi yük + moment, e = M/N kadar kaydırılmış yükle aynı', () => {
    const { run } = fresh();
    const got = loadPreset(run, 'equiv');
    assert.equal(got.intersect, false);
    assert.close(got.A, EQUIV.A, REL_CIRCLE, 'A');
    assert.close(got.Ix, EQUIV.I, REL_CIRCLE, 'I');
    assert.close(got.smax, EQUIV.smax, REL_CIRCLE, 'σmax');
    assert.close(got.smin, EQUIV.smin, REL_CIRCLE, 'σmin');
    // Eşdeğerlik: momentsiz, e = M/N = 50 mm kaydırılmış tek yük AYNI gerilmeyi AYNI
    // yerlerde verir. φ = 0°'lık moment (sağ el kuralı; Eğilme uygulamasıyla aynı) ALT yüzü çeker, ÜST yüzü
    // bastırır → basınç yükünün eşdeğeri merkezin ÜSTÜNDE (model düzeninde y yukarı).
    run(`loadProjectData(presetProjectData(Object.assign({}, STARTUP_PRESETS.find(p => p.id === 'equiv'),
         { moment: 0, loads: [{ x: 0, y: 10e6 / 200e3, P: -200 }] })))`);
    const shifted = run(`({ smax: calc.sigmaMax, smin: calc.sigmaMin,
        pmax: [${W} - calc.maxStressPoint.x, ${W} - calc.maxStressPoint.y],
        pmin: [${W} - calc.minStressPoint.x, ${W} - calc.minStressPoint.y] })`);
    assert.close(shifted.smax, got.smax, 1e-9, 'σmax eşdeğer');
    assert.close(shifted.smin, got.smin, 1e-9, 'σmin eşdeğer');
    assertAt(Array.from(shifted.pmax), Array.from(got.pmax), 'σmax konumu eşdeğer');
    assertAt(Array.from(shifted.pmin), Array.from(got.pmin), 'σmin konumu eşdeğer');
});

test('hazır model paneldeki eski momenti devralmaz', () => {
    const { run } = fresh();
    assert.equal(run('inputs.tbMoment.value'), '0', 'sayfanın varsayılanı: moment yok');
    run("inputs.tbMoment.value = '1.5'");
    const got = loadPreset(run, 'kern');
    assert.equal(run('inputs.tbMoment.value'), '0');
    assert.close(got.smin, -10, REL_RECT, 'σmin yalnız yükten');
});

test('loadProjectData: sayısal 0 değerler atlanmaz (eski "if (değer)" hatası)', () => {
    const { run } = fresh();
    run(`inputs.tbMoment.value = '2.5'; inputs.tbMomentAngle.value = '30';
         loadProjectData({ rectangles: [{ x1: 950, y1: 950, x2: 1050, y2: 1050 }], points: [],
                           inputs: { tbMoment: 0, tbMomentAngle: 0 } })`);
    assert.equal(String(run('inputs.tbMoment.value')), '0');
    assert.equal(String(run('inputs.tbMomentAngle.value')), '0');
    assert.equal(String(run('inputs.trackBarMomentAngle.value')), '0');
});

test('kart metni sözlükten gelir; anahtar eksikse ham anahtar değil modelin adı', () => {
    const { run } = fresh();
    run(`setLanguage('en')`);
    assert.equal(run(`presetText(STARTUP_PRESETS[0], 'name')`), 'Kern Limit');
    run(`delete translations.en.preset_kern; delete translations.en.presetDesc_kern`);
    assert.equal(run(`presetText(STARTUP_PRESETS[0], 'name')`), 'Çekirdek Sınırı');
    assert.equal(run(`presetText(STARTUP_PRESETS[0], 'desc')`), '200×300 · e = h/6 · kenarda σ = 0');
});

test('açılış ekranı anahtarları sözlükteki 33 dilin hepsinde var', () => {
    const { run } = fresh();
    const langs = Array.from(run('Object.keys(translations)'));
    assert.equal(langs.length, 33, 'dil sayısı');
    const keys = ['startupTitle', 'startupSubtitle', 'startupNew', 'startupOpen', 'startupPresets', 'startupHide', 'startupClose']
        .concat(...Array.from(run('STARTUP_PRESETS.map(p => p.id)')).map(id => ['preset_' + id, 'presetDesc_' + id]));
    const missing = [];
    langs.forEach(l => keys.forEach(k => { if (!run(`translations['${l}']['${k}']`)) missing.push(l + '.' + k); }));
    assert.deepEqual(missing, []);
});

test('kart görseli modelin geometrisinden üretilir; ölçü değişirse görsel değişir', () => {
    const { run } = fresh();
    const svg = run(`presetThumbSVG(STARTUP_PRESETS.find(p => p.id === 'tsection'))`);
    // Her parça iki kez (önce kenarlık, sonra dolgu), her yük bir nokta
    assert.equal((svg.match(/<rect /g) || []).length, 4, 'T kesit: 2 parça');
    assert.equal((svg.match(/<circle /g) || []).length, 1, '1 yük');
    assert.ok(svg.includes(run('getCanvasColors().sectionFill')), 'dolgu tuval paletinden');
    assert.ok(svg.includes(run('POINT_LOAD_COLOR')), 'yük tuvaldeki renkle');
    const wider = run(`presetThumbSVG(Object.assign({}, STARTUP_PRESETS.find(p => p.id === 'tsection'),
        { rects: [[-150, 160, 150, 200], [-20, 0, 20, 160]] }))`);
    assert.ok(wider !== svg, 'başlık genişleyince görsel değişti');
    const moment = run(`presetThumbSVG(STARTUP_PRESETS.find(p => p.id === 'equiv'))`);
    assert.ok(moment.includes(run('MOMENT_VECTOR_COLOR')), 'moment vektörü çizildi');
});

test('tercih deposu istisna atsa da açılış ve tema çalışır', () => {
    const { app, run } = fresh();
    Object.defineProperty(app.context, 'localStorage', { get() { throw new Error('SecurityError'); } });
    assert.equal(run(`prefGet(THEME_KEY, 'light')`), 'light');
    run(`prefSet(STARTUP_HIDE_KEY, '1')`);                       // sessizce yutulur
    assert.equal(run('shouldShowStartup()'), true);
});

test('"bir daha gösterme" projeye özel anahtarda saklanır', () => {
    const { run } = fresh();
    assert.equal(run('STARTUP_HIDE_KEY'), 'eccentricityHideStartup');
    assert.equal(run('shouldShowStartup()'), true);
    run(`prefSet(STARTUP_HIDE_KEY, '1')`);
    assert.equal(run('shouldShowStartup()'), false);
});
