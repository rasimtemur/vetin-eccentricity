// Kesit özellikleri (poly_utils.js: sectionProperties) ve katı çakışması (shapesOverlapExact).
//
// Beklenenler iki bağımsız yoldan gelir:
//   1) elle hesap (kare: I = h⁴/12),
//   2) uygulamanın KENDİ şekil tanımına (isPointInShape) karşı ince örneklemeli sayısal integral — bu,
//      kapalı formdaki yay yönlerinin (half-top = ekranda üst yarı vb.) şeklin gerçek tanımıyla uyuştuğunu da sınar.
//
// PolyBool CDN'den gelir ve testte yüklü değildir. Kardeş projede (bending) yerel kopyası varsa onu gerektiren
// testler çalışır; yoksa o testler atlanır ve bir uyarı yazılır.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, assert } = require('./lib/harness');
const { loadApp, ROOT } = require('./lib/load');

const W = 1000;   // ızgara merkezi; şekiller ızgara koordinatlarında (x sola, y aşağı) verilir
const POLYBOOL = path.join(ROOT, '..', '..', 'bending', 'bending', 'vendor', 'polybool.min.js');

function fresh() { const app = loadApp(); return { ctx: app.context, run: (c) => app.run(c) }; }
function withPolyBool() {
    const f = fresh();
    if (!fs.existsSync(POLYBOOL)) return null;
    vm.runInContext(fs.readFileSync(POLYBOOL, 'utf8'), f.ctx);
    return typeof f.ctx.PolyBool === 'undefined' ? null : f;
}
const SKIP = (name) => console.log(`    (atlandı: ${name} — PolyBool bulunamadı: ${path.relative(ROOT, POLYBOOL)})`);

const rect = (x1, y1, x2, y2) => ({ type: 'rect', x1, y1, x2, y2 });
const circ = (cx, cy, r, subtype = 'full') => ({ type: 'circle', cx, cy, r, subtype });
const SUBTYPES = ['full', 'half-top', 'half-bottom', 'half-left', 'half-right', 'quarter-tr', 'quarter-tl', 'quarter-bl', 'quarter-br'];

// Kapalı form: [katı dikdörtgenler, katı daireler, boşluklar]
function closedForm(f, solids, holes) {
    f.ctx.__s = solids; f.ctx.__h = holes;
    return f.run(`sectionProperties(__s.filter(s => s.x1 !== undefined), __s.filter(s => s.cx !== undefined), __h)`);
}
// Bağımsız sayısal integral (uygulamanın isPointInShape'ine göre; hücre merkezleri, ince adım)
function sampled(f, solids, holes, step = 0.2) {
    f.ctx.__cfg = { solids, holes, step };
    return f.run(`(() => {
        const { solids, holes, step } = __cfg;
        const bb = (s) => s.x1 !== undefined
            ? [Math.min(s.x1, s.x2), Math.min(s.y1, s.y2), Math.max(s.x1, s.x2), Math.max(s.y1, s.y2)]
            : [s.cx - s.r, s.cy - s.r, s.cx + s.r, s.cy + s.r];
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        solids.forEach(s => { const b = bb(s); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); });
        let n = 0, su = 0, sv = 0, suu = 0, svv = 0, suv = 0;
        for (let x = x0 + step / 2; x < x1; x += step) {
            for (let y = y0 + step / 2; y < y1; y += step) {
                if (!solids.some(s => isPointInShape(x, y, s))) continue;
                if (holes.some(h => isPointInShape(x, y, h))) continue;
                const u = x - x0, v = y - y0;
                n++; su += u; sv += v; suu += u * u; svv += v * v; suv += u * v;
            }
        }
        const dA = step * step, A = n * dA, cu = su / n, cv = sv / n;
        return { area: A, centroidX: x0 + cu, centroidY: y0 + cv,
                 Ix: (svv - n * cv * cv) * dA, Iy: (suu - n * cu * cu) * dA, Ixy: (suv - n * cu * cv) * dA };
    })()`);
}
// Kapalı form ile örnekleme aynı mı? (örnekleme sınırı hücre boyutunda belirsizdir)
function sameAsSampled(a, b, tag, relA = 2e-3, relI = 5e-3) {
    assert.close(a.area, b.area, relA, tag + ' A');
    const scale = Math.sqrt(b.area);
    assert.close(a.centroidX, b.centroidX, 0, tag + ' x̄', 3e-3 * scale);
    assert.close(a.centroidY, b.centroidY, 0, tag + ' ȳ', 3e-3 * scale);
    assert.close(a.Ix, b.Ix, relI, tag + ' Ix');
    assert.close(a.Iy, b.Iy, relI, tag + ' Iy');
    assert.close(a.Ixy, b.Ixy, 0, tag + ' Ixy', relI * (b.Ix + b.Iy));
}

test('kesit: kare tam: 10×10 → Ix = 833.33 (eski hücre integrali 825), ondalıklı kenarda da tam', () => {
    const f = fresh();
    [[10, 0], [11, 0.5], [10.6, 0.3]].forEach(([h, off]) => {
        const p = closedForm(f, [rect(W - h / 2 + off - off, W - h / 2, W + h / 2, W + h / 2)], []);
        assert.close(p.area, h * h, 1e-12, `${h}×${h} A`);
        assert.close(p.Ix, h ** 4 / 12, 1e-12, `${h}×${h} Ix`);
        assert.close(p.Iy, h ** 4 / 12, 1e-12, `${h}×${h} Iy`);
        assert.close(p.Ixy, 0, 0, `${h}×${h} Ixy`, 1e-9);
        assert.close(p.centroidX, W, 1e-12, 'x̄');
    });
    // Uygulamanın tam yolundan (proje yükle → hesapla)
    f.ctx.__p = { version: '1.0', rectangles: [rect(W - 5, W - 5, W + 5, W + 5)], circles: [], holes: [],
        points: [{ x: W, y: W, force: -1 }], inputs: { tbMoment: '0', tbMomentAngle: '0' } };
    f.run('loadProjectData(__p); hesapla()');
    assert.close(f.run('calc.Ix'), 10 ** 4 / 12, 1e-12, 'calc.Ix');
    assert.close(f.run('calc.xMin'), W - 5, 0, 'calc.xMin', 1e-12);
    assert.close(f.run('calc.yMax'), W + 5, 0, 'calc.yMax', 1e-12);
});

test('kesit: tam, yarım ve çeyrek daireler isPointInShape ile tanımlanan şekle uyar (yay yönleri dahil)', () => {
    const f = fresh();
    SUBTYPES.forEach((sub) => {
        const c = circ(W, W, 30, sub);
        sameAsSampled(closedForm(f, [c], []), sampled(f, [c], []), sub);
    });
});

test('kesit: ızgara çerçevesindeki çokgen (shapeToPolygonGrid) şeklin kendisidir; kapalı formla aynı alan', () => {
    const f = fresh();
    SUBTYPES.forEach((sub) => {
        f.ctx.__c = circ(W, W, 40, sub);
        const r = f.run(`(() => { const poly = shapeToPolygonGrid(__c); const m = polygonMoments(poly), e = circleMoments(__c);
            return { A: m.A, cx: m.mx / m.A, cy: m.my / m.A, inShape: isPointInShape(m.mx / m.A, m.my / m.A, __c), eA: e.A,
                     ecx: e.mx / e.A, ecy: e.my / e.A }; })()`);
        assert.ok(r.inShape || sub === 'full', sub + ': çokgenin ağırlık merkezi şeklin içinde');
        assert.close(r.A, r.eA, 2e-5, sub + ' çokgen alanı');
        assert.close(r.cx, r.ecx, 0, sub + ' x̄', 5e-3);
        assert.close(r.cy, r.ecy, 0, sub + ' ȳ', 5e-3);
    });
});

test('kesit: katının içindeki boşluk kapalı formla çıkarılır (dikdörtgen/daire katı; dikdörtgen/daire/dilim boşluk)', () => {
    const f = fresh();
    const cases = {
        'dikdörtgende dairesel boşluk': [[rect(W, W, W + 100, W + 100)], [circ(W + 40, W + 30, 20)]],
        'dikdörtgende dikdörtgen boşluk': [[rect(W, W, W + 100, W + 60)], [rect(W + 10, W + 10, W + 50, W + 30)]],
        'daire katıda eksantrik daire boşluk': [[circ(W, W, 50)], [circ(W + 20, W, 10)]],
        'daire katıda dikdörtgen boşluk': [[circ(W, W, 50)], [rect(W - 20, W - 10, W + 30, W + 10)]],
        'dikdörtgende yarım daire boşluk': [[rect(W, W, W + 100, W + 100)], [circ(W + 50, W + 50, 30, 'half-top')]]
    };
    Object.entries(cases).forEach(([name, [solids, holes]]) => {
        const p = closedForm(f, solids, holes);
        assert.ok(p, name + ': PolyBool gerektirmez');
        sameAsSampled(p, sampled(f, solids, holes), name);
    });
    // Tam: dikdörtgende dairesel boşluk, elle  A = 100² − πr²,  Iy (merkezden dikey eksen) = 100⁴/12 − (πr⁴/4 + πr²d²)
    const p = closedForm(f, [rect(W, W, W + 100, W + 100)], [circ(W + 50, W + 50, 20)]);
    assert.close(p.area, 10000 - Math.PI * 400, 1e-12, 'A');
    assert.close(p.Ix, 100 ** 4 / 12 - Math.PI * 20 ** 4 / 4, 1e-12, 'Ix (eksantriklik yok)');
});

test('kesit: PolyBool gereken boşluk durumunda PolyBool yoksa sayısal yedek çalışır (katıyı delip taşan boşluk yalnız katı içinde sayılır)', () => {
    const f = fresh();   // PolyBool yok
    const solids = [rect(W, W, W + 100, W + 100)], holes = [rect(W + 80, W + 40, W + 120, W + 60)];   // 20 mm taşıyor
    assert.equal(closedForm(f, solids, holes), null, 'sectionProperties null döner');
    f.ctx.__p = { version: '1.0', rectangles: solids, circles: [], holes,
        points: [{ x: W, y: W, force: -1 }], inputs: { tbMoment: '0', tbMomentAngle: '0' } };
    f.run('loadProjectData(__p); hesapla()');
    assert.close(f.run('calc.area'), 10000 - 20 * 20, 1e-9, 'alan: boşluğun yalnız katı içindeki 20×20 kısmı çıkar');
});

test('kesit: PolyBool ile karmaşık boşluklar (taşan, birden çok katıya yayılan, kesişen, dilimli katıda)', () => {
    const f = withPolyBool();
    if (!f) return SKIP('karmaşık boşluklar');
    const cases = {
        'katıyı delip taşan boşluk': [[rect(W, W, W + 100, W + 100)], [rect(W + 80, W + 40, W + 120, W + 60)]],
        'iki bitişik katıya yayılan boşluk': [[rect(W, W, W + 50, W + 40), rect(W + 50, W, W + 100, W + 40)], [rect(W + 30, W + 10, W + 70, W + 30)]],
        'kesişen iki dairesel boşluk': [[rect(W, W, W + 100, W + 100)], [circ(W + 40, W + 50, 20), circ(W + 60, W + 50, 20)]],
        'yarım daire katıda boşluk': [[circ(W, W, 40, 'half-top')], [rect(W - 15, W - 25, W + 15, W - 5)]],
        'daire katıdan taşan daire boşluk': [[circ(W, W, 40)], [circ(W + 45, W, 20)]]
    };
    Object.entries(cases).forEach(([name, [solids, holes]]) => {
        const p = closedForm(f, solids, holes);
        assert.ok(p && p.area > 0, name + ': hesaplandı');
        sameAsSampled(p, sampled(f, solids, holes), name, 3e-3, 8e-3);
    });
});

test('çakışma: ince dilim örtüşme yakalanır, teğet parçalar çakışmış sayılmaz (PolyBool ile kesin yüklem)', () => {
    const f = withPolyBool();
    if (!f) return SKIP('ince örtüşme');
    f.ctx.__c = circ(W, W, 50);
    const overlap = (x1) => { f.ctx.__r = rect(x1, W - 10, W + 80, W + 10); return f.run('shapesIntersect(__r, __c)'); };
    // Dairenin sağ ucu (ızgarada küçük x = sağ; burada dairenin x aralığı [950, 1050]) — dikdörtgen sol kenarı 1049.95'te: 0.05 mm örtüşür
    assert.equal(overlap(W + 49.95), true, '0.05 mm örtüşme');
    assert.equal(overlap(W + 50), false, 'teğet');
    assert.equal(overlap(W + 55), false, 'ayrık');
    assert.equal(overlap(W + 30), true, 'belirgin örtüşme');
});
