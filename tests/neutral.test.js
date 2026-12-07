// Tarafsız eksenin eksenleri kestiği noktalar (sağ panel x_t, y_t) ve tuvaldeki gerilme diyagramı.
//
// x_t, y_t ızgara eksenlerindedir (G'ye göre, x SOLA, y AŞAĞI pozitif — tuvaldeki x, y okları). Beklenenler
// uygulamanın formüllerini kullanmaz: dikdörtgende çekirdek yarıçapı bağıntısı. Model düzeninde (x sağa, y yukarı)
// σ = N/A·(1 + e_x·x/i_y² + e_y·y/i_x²) = 0 → x = −i_y²/e_x, y = −i_x²/e_y (i² = I/A); ızgaraya geçerken iki
// eksen de ters döner: x_t = +i_y²/e_x, y_t = +i_x²/e_y.
'use strict';
const { test, assert } = require('./lib/harness');
const { loadApp } = require('./lib/load');

const W = 1000;
function fresh() { const app = loadApp(); return { ctx: app.context, run: (code) => app.run(code) }; }
// Model düzenindeki dikdörtgen + yükler → proje (ızgara)
function project(b, h, loads, M = 0, phi = 0) {
    return {
        version: '1.0',
        rectangles: [{ x1: W - b / 2, y1: W - h / 2, x2: W + b / 2, y2: W + h / 2 }],
        circles: [], holes: [],
        points: loads.map(([x, y, P]) => ({ x: W - x, y: W - y, force: P })),
        inputs: { tbMoment: String(M), tbMomentAngle: String(phi) }
    };
}

test('x_t, y_t: işaret ve büyüklük çekirdek yarıçapı bağıntısıyla aynı (dört çeyrek)', () => {
    const { ctx, run } = fresh();
    const b = 180, h = 240;
    // Kesit özellikleri kapalı formdadır (tam): i² = I/A = b²/12, h²/12
    const iy2 = b * b / 12, ix2 = h * h / 12;
    [[30, 40], [-30, 40], [30, -40], [-30, -40]].forEach(([ex, ey]) => {
        [-100, 10].forEach((P) => {
            ctx.__p = project(b, h, [[ex, ey, P]]);
            run('loadProjectData(__p); hesapla()');
            const tag = `e = (${ex}, ${ey}), P = ${P}`;
            assert.close(run('calc.neutralXt'), iy2 / ex, 1e-9, tag + ' x_t');
            assert.close(run('calc.neutralYt'), ix2 / ey, 1e-9, tag + ' y_t');
            // Panelde de aynı işaretle
            assert.equal(run('outputs.valNeutralXt.textContent'), (iy2 / ex).toFixed(1), tag + ' panel x_t');
            assert.equal(run('outputs.valNeutralYt.textContent'), (ix2 / ey).toFixed(1), tag + ' panel y_t');
        });
    });
});

test('x_t, y_t noktalarında gerilme sıfır (ek moment ve Ixy ≠ 0 ile de)', () => {
    const { ctx, run } = fresh();
    // L kesit (Ixy ≠ 0), iki yük + ek moment
    ctx.__p = {
        version: '1.0',
        rectangles: [{ x1: W - 20, y1: W - 150, x2: W, y2: W }, { x1: W - 100, y1: W - 20, x2: W - 20, y2: W }],
        circles: [], holes: [],
        points: [{ x: W - 10, y: W - 60, force: -80 }, { x: W - 70, y: W - 5, force: 30 }],
        inputs: { tbMoment: '2', tbMomentAngle: '35' }
    };
    run('loadProjectData(__p); hesapla()');
    const o = run(`(() => {
        // calculateStresses'teki alan: σ = Gx·dx + Gy·dy + N/A (fiziksel momentlerle)
        let N = 0, Mx = 0, My = 0;
        points.forEach(p => { const F = p.force * 1000; N += F; Mx += F * (calc.centroidY - p.y); My -= F * (calc.centroidX - p.x); });
        const M = parseFloat(inputs.tbMoment.value) * 1e6, a = parseFloat(inputs.tbMomentAngle.value) * Math.PI / 180;
        Mx -= M * Math.cos(a); My -= M * Math.sin(a);   // gerilmede kullanılan moment, sağ el vektörünün tersi
        const det = calc.Ix * calc.Iy - calc.Ixy * calc.Ixy;
        const Gx = (Mx * calc.Ixy + My * calc.Ix) / det, Gy = -(Mx * calc.Iy + My * calc.Ixy) / det;
        const s = (dx, dy) => Gx * dx + Gy * dy + N / calc.area;
        return { sx: s(calc.neutralXt, 0), sy: s(0, calc.neutralYt), ref: Math.max(Math.abs(calc.sigmaMax), Math.abs(calc.sigmaMin)), ixy: calc.Ixy };
    })()`);
    assert.ok(Math.abs(o.ixy) > 1e5, 'Ixy ≠ 0');
    assert.close(o.sx, 0, 0, 'σ(x_t, 0)', 1e-9 * o.ref);
    assert.close(o.sy, 0, 0, 'σ(0, y_t)', 1e-9 * o.ref);
});

// Tuval çağrılarını sayan sahte bağlam
function spyCanvas(ctx, run) {
    const calls = { lineTo: 0, texts: [], at: {} };
    const c2d = run('ctx');
    c2d.lineTo = () => { calls.lineTo++; };
    c2d.fillText = (t, x, y) => { calls.texts.push(String(t)); calls.at[String(t)] = [x, y]; };
    return calls;
}

test('merkezi yükte (moment yok) gerilme diyagramı çizilir: düzgün yayılı, T1/T2 yok', () => {
    const { ctx, run } = fresh();
    ctx.__p = project(200, 300, [[0, 0, -500]]);
    run('loadProjectData(__p); hesapla()');
    assert.close(run('calc.moment'), 0, 0, 'moment', 1e-6);
    assert.close(run('calc.sigmaMax'), -500e3 / 60000, 1e-9, 'σ = N/A');
    const calls = spyCanvas(ctx, run);
    run('drawStressDistribution()');
    assert.ok(calls.lineTo > 10, 'taban, zarf ve oklar çizildi (lineTo: ' + calls.lineTo + ')');
    assert.ok(!calls.texts.includes('T1') && !calls.texts.includes('T2'), 'uç nokta işareti yok (tarafsız eksen yok)');
    // Tarafsız eksen çizilmez
    const before = calls.lineTo;
    run('drawNeutralAxis()');
    assert.equal(calls.lineTo, before, 'tarafsız eksen yok');
});

test('dış merkezli yükte gerilme diyagramı ve T1/T2 çizilmeye devam eder', () => {
    const { ctx, run } = fresh();
    ctx.__p = project(200, 300, [[40, 50, -500]]);
    run('loadProjectData(__p); hesapla()');
    const calls = spyCanvas(ctx, run);
    run('drawStressDistribution()');
    assert.ok(calls.lineTo > 10, 'diyagram çizildi');
    assert.ok(calls.texts.includes('T1') && calls.texts.includes('T2'), 'T1, T2 işaretli');
    // T1 en büyük, T2 en küçük gerilmenin noktası; etiket noktanın 5 px sağında
    const scr = (k) => run(`(() => { const p = gridToScreen(calc.${k}.x, calc.${k}.y); return [p.x + 5, p.y]; })()`);
    assert.deepEqual(Array.from(calls.at.T1), Array.from(scr('maxStressPoint')), 'T1 = σmaks noktası');
    assert.deepEqual(Array.from(calls.at.T2), Array.from(scr('minStressPoint')), 'T2 = σmin noktası');
    assert.ok(run('calc.sigmaMax') > run('calc.sigmaMin'), 'uç değerler farklı');
});

test('tuval: kuvvet noktası kırmızı dolguyla çizilir (seçili nokta daha koyu kırmızı)', () => {
    const { ctx, run } = fresh();
    ctx.__p = project(200, 300, [[40, 50, -500], [-30, 0, 20]]);
    run('loadProjectData(__p); hesapla()');
    const c2d = run('ctx'), fills = [];
    c2d.fill = () => { fills.push(c2d.fillStyle); };
    run('selectedElement = null; drawPoints()');
    const color = run('POINT_LOAD_COLOR');
    assert.deepEqual(fills, [color, color], 'iki nokta, sabit renkle');
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16));
    assert.ok(r >= 200 && g <= 80 && b <= 80, 'renk kırmızı: ' + color);
    fills.length = 0;
    run(`selectedElement = { type: 'point', index: 1 }; drawPoints()`);
    assert.deepEqual(fills, [color, '#C0392B'], 'seçili nokta koyu kırmızı');
});
