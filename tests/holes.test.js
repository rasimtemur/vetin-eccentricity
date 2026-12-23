// Boşluk (Çıkar) aracı, boşlukla kesilmiş kesitte uç gerilme, çakışma iletisi, momentin sıfırlanması ve dokunma.
//
// Uç gerilmenin beklenenleri uygulamanın aday noktalarını kullanmaz: malzeme (katı − boşluk) isPointInShape ile
// ince ızgarada taranır ve en büyük / en küçük değer oradan alınır.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, assert } = require('./lib/harness');
const { loadApp, ROOT } = require('./lib/load');

const W = 1000;
const POLYBOOL = path.join(ROOT, '..', '..', 'bending', 'bending', 'vendor', 'polybool.min.js');
const SUBTYPES = ['full', 'half-top', 'half-bottom', 'half-left', 'half-right', 'quarter-tr', 'quarter-tl', 'quarter-bl', 'quarter-br'];

function fresh({ polybool = false } = {}) {
    const a = loadApp();
    if (polybool) {
        if (!fs.existsSync(POLYBOOL)) return null;
        vm.runInContext(fs.readFileSync(POLYBOOL, 'utf8'), a.context);
    }
    return { ctx: a.context, run: (c) => a.run(c) };
}
function load(f, { rectangles = [], circles = [], holes = [], points = [], M = 0, phi = 0 }) {
    f.ctx.__p = { version: '1.0', rectangles, circles, holes, points, inputs: { tbMoment: String(M), tbMomentAngle: String(phi) } };
    f.run('loadProjectData(__p); hesapla(); gridSpacing = 10');
}
const R200x300 = { x1: W - 100, y1: W - 150, x2: W + 100, y2: W + 150 };
const at = (f, gx, gy, extra = {}) => {
    const s = f.run(`gridToScreen(${gx}, ${gy})`);
    return Object.assign({ clientX: s.x, clientY: s.y, button: 0, shiftKey: false }, extra);
};
function drag(f, tool, [x1, y1], [x2, y2]) {
    f.run(`setTool('${tool}')`);
    f.ctx.onMouseDown(at(f, x1, y1));
    f.ctx.onMouseMove(at(f, x2, y2));
    f.ctx.onMouseUp(at(f, x2, y2, { type: 'mouseup' }));
}

// --- Moment ---
test('moment: yeni sayfada ek moment yok, yüksüz kesitte gerilme 0', () => {
    const f = fresh();
    f.run(`rectangles.push({ x1: 950, y1: 925, x2: 1050, y2: 1075 }); hesapla()`);
    assert.equal(f.run('calc.sigmaMax'), 0);
    assert.equal(f.run('calc.sigmaMin'), 0);
});

test('moment: "Temizle" momenti ve açısını da sıfırlar', () => {
    const f = fresh();
    load(f, { rectangles: [R200x300], M: 30, phi: 40 });
    assert.ok(f.run('calc.sigmaMax') > 1);
    f.run('clearAll()');
    ['tbMoment', 'tbMomentAngle', 'trackBarMomentAngle', 'tbMomentX', 'tbMomentY'].forEach((k) =>
        assert.equal(Number(f.run(`inputs.${k}.value`)), 0, k));
    f.run(`rectangles.push({ x1: 950, y1: 925, x2: 1050, y2: 1075 }); hesapla()`);
    assert.equal(f.run('calc.sigmaMax'), 0, 'yeni kesitte eski moment yok');
});

// --- Boşluk aracı ---
test('boşluk: dikdörtgen ve daire boşluk çizilir, alan ve atalet elle hesapla uyuşur', () => {
    const f = fresh();
    load(f, { rectangles: [R200x300] });
    drag(f, 'cut', [W - 50, W - 100], [W + 50, W + 100]);
    assert.equal(f.run('holes.length'), 1);
    assert.equal(f.run('rectangles.length'), 1, 'katı parçalanmadı; boşluk ayrı öğe');
    assert.close(f.run('calc.area'), 200 * 300 - 100 * 200, 1e-9);
    assert.close(f.run('calc.Ix'), (200 * 300 ** 3 - 100 * 200 ** 3) / 12, 1e-9);
    f.run('holes = []; hesapla()');
    drag(f, 'cutCircle', [W, W], [W - 40, W]);
    assert.close(f.run('calc.area'), 200 * 300 - Math.PI * 1600, 1e-9);
    assert.equal(f.run('calc.overlap'), false, 'boşluk çakışma sayılmaz');
});

test('boşluk: katıya değmeyen boşluk eklenmez ve nedeni durum satırına yazılır', () => {
    const f = fresh();
    drag(f, 'cut', [W - 50, W - 50], [W + 50, W + 50]);
    assert.equal(f.run('holes.length'), 0);
    assert.ok(f.run('statusLabel.textContent').includes(f.run(`t('errorNoSection')`)), 'kesit yok');
    load(f, { rectangles: [R200x300] });
    drag(f, 'cut', [W + 200, W], [W + 250, W + 50]);
    assert.equal(f.run('holes.length'), 0);
    assert.ok(f.run('statusLabel.textContent').startsWith('⚠️'));
});

test('boşluk: düzenleme kipinde içinde durduğu katıdan önce seçilir', () => {
    const f = fresh();
    load(f, { rectangles: [R200x300], holes: [{ type: 'rect', x1: W - 30, y1: W - 30, x2: W + 30, y2: W + 30 }] });
    f.run('editMode = true');
    const p = f.run('gridToScreen(1010, 1010)'), q = f.run('gridToScreen(1080, 1120)');
    assert.equal(f.ctx.hitTestElements(p.x, p.y).type, 'hole');
    assert.equal(f.ctx.hitTestElements(q.x, q.y).type, 'rectangle');
});

test('boşluk: katının bir kenarını tümüyle kesen boşlukta sınır kutusu malzemeye çekilir', () => {
    const f = fresh({ polybool: true });
    if (!f) return console.log('    (atlandı: PolyBool yok)');
    // Alttan 100 mm kesilir: geriye 200 × 200 kalır
    load(f, { rectangles: [R200x300], holes: [{ type: 'rect', x1: W - 120, y1: W + 50, x2: W + 120, y2: W + 170 }] });
    assert.close(f.run('calc.area'), 200 * 200, 1e-9);
    assert.close(f.run('calc.yMax'), W + 50, 1e-12);
    assert.close(f.run('calc.yMin'), W - 150, 1e-12);
});

// --- Uç gerilme ---
// Malzemenin [min, max] değeri: gx·x + gy·y
function scan(f, solids, holes, gx, gy, step) {
    f.ctx.__c = { solids, holes, gx, gy, step };
    return Array.from(f.run(`(() => {
        const { solids, holes, gx, gy, step } = __c;
        let lo = Infinity, hi = -Infinity;
        solids.forEach(s => {
            const b = getShapeBBox(s);
            for (let x = b.x1; x <= b.x2 + 1e-9; x += step) for (let y = b.y1; y <= b.y2 + 1e-9; y += step) {
                if (!isPointInShape(x, y, s) || holes.some(h => isPointInShape(x, y, h))) continue;
                const v = gx * x + gy * y; if (v < lo) lo = v; if (v > hi) hi = v;
            }
        });
        return [lo, hi];
    })()`));
}

test('uç gerilme: boşluğun kestiği köşe artık aday değil (inceleme örneği: −25.89 yerine −21.83)', () => {
    const f = fresh({ polybool: true });
    if (!f) return console.log('    (atlandı: PolyBool yok)');
    const holes = [{ type: 'circle', cx: 900, cy: 850, r: 60, subtype: 'full' }];
    load(f, { rectangles: [R200x300], holes, points: [{ x: 950, y: 925, force: -300 }] });
    const c = f.run('({ Gx: calc.Gx, Gy: calc.Gy, xg: calc.centroidX, yg: calc.centroidY, A: calc.area, hi: calc.sigmaMax, lo: calc.sigmaMin })');
    const s0 = -300e3 / c.A - c.Gx * c.xg - c.Gy * c.yg;
    const [lo, hi] = scan(f, [R200x300], holes, c.Gx, c.Gy, 0.25).map((v) => v + s0);
    const tol = 0.25 * (Math.abs(c.Gx) + Math.abs(c.Gy));
    assert.ok(Math.abs(c.lo - lo) <= tol, `σmin ${c.lo} ↔ tarama ${lo}`);
    assert.ok(Math.abs(c.hi - hi) <= tol, `σmaks ${c.hi} ↔ tarama ${hi}`);
    const p = f.run('({ x: calc.minStressPoint.x, y: calc.minStressPoint.y })');
    assert.ok(Math.hypot(p.x - 900, p.y - 850) >= 60 - 1e-6, 'T2 boşluğun içinde değil');
});

test('uç gerilme: rastgele katı + boşluklarda adaylar ince taramayla uyuşur (bütün daire dilimleri)', () => {
    const f = fresh();
    let seed = 7;
    const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
    const step = 0.5;
    for (let i = 0; i < 36; i++) {
        const sub = SUBTYPES[i % 9];
        const solids = i % 2
            ? [{ x1: 950, y1: 940, x2: 1050, y2: 1060 }]
            : [{ type: 'circle', cx: 1000, cy: 1000, r: 60, subtype: SUBTYPES[(i >> 1) % 9] }];
        const holes = [{ type: 'circle', cx: rnd(950, 1050), cy: rnd(950, 1050), r: rnd(15, 45), subtype: sub }];
        if (i % 3 === 0) { const x = rnd(940, 1030), y = rnd(940, 1030); holes.push({ type: 'rect', x1: x, y1: y, x2: x + rnd(10, 60), y2: y + rnd(10, 60) }); }
        const th = rnd(0, 2 * Math.PI), gx = Math.cos(th), gy = Math.sin(th);
        const [lo, hi] = scan(f, solids, holes, gx, gy, step);
        if (!isFinite(lo)) continue;   // malzeme kalmadı
        const v = Array.from(f.run('stressCandidates(__c.solids, __c.holes, __c.gx, __c.gy).map(p => __c.gx * p.x + __c.gy * p.y)'));
        const cLo = Math.min(...v), cHi = Math.max(...v), id = `#${i} ${JSON.stringify({ solids, holes, th })}`;
        // Aday, taramadan geride kalamaz; ileri geçmesi yalnız ızgara adımı (sivri uçta birkaç adım) kadar olabilir
        assert.ok(cHi >= hi - 1e-6 && cHi <= hi + 6 * step, `maks ${cHi} ↔ ${hi} ${id}`);
        assert.ok(cLo <= lo + 1e-6 && cLo >= lo - 6 * step, `min ${cLo} ↔ ${lo} ${id}`);
    }
});

// --- Çakışma ---
test('çakışma: nedeni durum satırında yazar, sonuçlar "—" olur, önceki modelin momenti kalmaz', () => {
    const f = fresh();
    load(f, { rectangles: [R200x300], points: [{ x: 950, y: 925, force: -300 }] });
    assert.ok(Math.abs(f.run('calc.momentX')) > 1, 'ön koşul: moment var');
    f.run(`circles.push({ type: 'circle', cx: 1000, cy: 1000, r: 40, subtype: 'full' }); hesapla()`);
    const msg = () => f.run('statusLabel.textContent');
    assert.ok(msg().includes(f.run(`t('toolSubtract')`)), 'boşluk aracını gösterir: ' + msg());
    ['momentX', 'momentY', 'momentAngle', 'moment', 'sigmaMax', 'Ix'].forEach((k) => assert.equal(f.run(`calc.${k}`), 0, k));
    ['valSigmaMax', 'valArea', 'valResMx'].forEach((k) => assert.equal(f.run(`outputs.${k}.textContent`), '—', k));
    f.run(`setTool('circle')`);
    assert.ok(msg().startsWith('⚠️'), 'araç değişince ileti kaybolmaz');
    f.run(`circles = []; hesapla()`);
    assert.ok(!msg().startsWith('⚠️'), 'çakışma bitince araç yönergesi döner: ' + msg());
    assert.ok(f.run('outputs.valSigmaMax.textContent') !== '—');
});

test('çakışma: çakışan proje açılınca "hazır" yazmaz', () => {
    const f = fresh();
    load(f, { rectangles: [R200x300, { x1: W, y1: W, x2: W + 150, y2: W + 200 }] });
    assert.ok(f.run('statusLabel.textContent').startsWith('⚠️'));
});

test('çeviri: çakışma iletisi 33 dilde var ve araç adına yer bırakır', () => {
    const f = fresh();
    const langs = Array.from(f.run('Object.keys(translations)'));
    assert.equal(langs.length, 33);
    langs.forEach((l) => assert.equal(String(f.run(`translations['${l}'].statusOverlap`)).split('%s').length, 2, l));
});

// --- Dokunma ---
const touch = (f, id, gx, gy) => at(f, gx, gy, { pointerType: 'touch', pointerId: id });
test('dokunma: tek parmakla dikdörtgen çizilir', () => {
    const f = fresh();
    f.run(`gridSpacing = 10; setTool('rectangle')`);
    f.ctx.onPointerDown(touch(f, 1, 950, 950));
    f.ctx.onPointerMove(touch(f, 1, 1050, 1100));
    f.ctx.onPointerUp(touch(f, 1, 1050, 1100));
    assert.close(f.run('calc.area'), 100 * 150, 1e-9);
});

test('dokunma: kuvvet parmak kalkınca, önizlemenin gösterdiği yere konur', () => {
    const f = fresh();
    load(f, { rectangles: [R200x300] });
    f.run(`setTool('point')`);
    f.ctx.onPointerDown(touch(f, 1, 980, 980));
    assert.equal(f.run('points.length'), 0, 'basınca konmaz');
    f.ctx.onPointerMove(touch(f, 1, 1041, 1019));
    f.ctx.onPointerUp(touch(f, 1, 1041, 1019));
    assert.deepEqual(f.run('({ x: points[0].x, y: points[0].y })'), { x: 1040, y: 1020 });
    assert.equal(f.run('pointPreview'), null, 'önizleme kalmaz');
});

test('dokunma: iki parmak çizimi iptal eder, görünümü yakınlaştırır; kalan parmak çizmez', () => {
    const f = fresh();
    load(f, { rectangles: [R200x300] });
    f.run(`canvas.width = 800; canvas.height = 600; viewState.zoom = 1; viewState.panX = viewState.panY = 0; setTool('rectangle')`);
    const e = (id, x, y) => ({ pointerType: 'touch', pointerId: id, clientX: x, clientY: y, button: 0, shiftKey: false });
    f.ctx.onPointerDown(e(1, 300, 300));
    f.ctx.onPointerMove(e(1, 320, 320));
    f.ctx.onPointerDown(e(2, 420, 320));
    const before = f.run('screenToGrid(370, 320)');
    f.ctx.onPointerMove(e(1, 270, 320));
    f.ctx.onPointerMove(e(2, 470, 320));
    assert.close(f.run('viewState.zoom'), 2, 1e-9, 'parmak aralığı 2 katı → yakınlaştırma 2 katı');
    const after = f.run('screenToGrid(370, 320)');
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < 1e-6, 'parmakların ortası yerinde');
    f.ctx.onPointerUp(e(2, 470, 320));
    f.ctx.onPointerMove(e(1, 100, 100));
    f.ctx.onPointerUp(e(1, 100, 100));
    assert.equal(f.run('rectangles.length'), 1, 'yanlışlıkla parça eklenmedi');
    assert.equal(f.run('isDrawing'), false);
});
