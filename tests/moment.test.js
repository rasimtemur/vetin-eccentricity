// Moment işaret kuralı: ek moment (M, φ) SAĞ EL KURALI vektörüdür ve Eğilme uygulamasıyla aynı yüzü çeker;
// panelde gösterilen moment gerilmede kullanılanla tutarlıdır (rapordaki 03: panel 30 kNm gösterirken gerilmede
// 15 − 15 = 0 kullanılıyor, σ düzgün −5 MPa çıkıyordu).
//
// Eğilme uygulamasından ölçülmüş değerler (100 × 200 dikdörtgen, M = 30 kNm, yük yok; model düzeni: x sağa,
// y yukarı = ekran yönleri; φ ızgara eksenlerinden ölçülür, tablo uygulamanın kendi çıktısıdır):
//   φ      σmaks  σmaks köşesi         tarafsız eksen α
//   0°      45    alt kenar (y = −100)       0°
//   30°    83.97  (+50, −100)               66.59°
//   90°     90    sağ kenar (x = +50)        90°
//   150°   83.97  (+50, +100)              −66.59°
//   180°    45    üst kenar (y = +100)       0°
//   210°   83.97  (−50, +100)               66.59°
//   270°    90    sol kenar (x = −50)        90°
//   330°   83.97  (−50, −100)              −66.59°
'use strict';
const { test, assert } = require('./lib/harness');
const { loadApp, read } = require('./lib/load');

const W = 1000;
function fresh() { const a = loadApp(); a.context.W = W; return { ctx: a.context, run: (c) => a.run(c) }; }
// Model düzeni (x sağa, y yukarı) → ızgara (x sola, y aşağı)
const R = ([x1, y1, x2, y2]) => ({ x1: Math.min(W - x1, W - x2), y1: Math.min(W - y1, W - y2), x2: Math.max(W - x1, W - x2), y2: Math.max(W - y1, W - y2) });
function load(f, rects, loads, M, phi) {
    f.ctx.__p = { version: '1.0', rectangles: rects.map(R), circles: [], holes: [],
        points: loads.map(([x, y, P]) => ({ x: W - x, y: W - y, force: P })),
        inputs: { tbMoment: String(M), tbMomentAngle: String(phi) } };
    f.run('loadProjectData(__p); hesapla()');
}
const modelPt = (f, k) => f.run(`[W - calc.${k}.x, W - calc.${k}.y]`).map(Number);

test('3B şekil değiştirme: dış merkezli yükte lif boyları kesit gerilmelerini izler', () => {
    const f = fresh();
    f.run(read('script3d.js'));
    // 200 × 300 kesitte N = −300 kN ve e = h/6: üst lif basınçta,
    // alt lifte gerilme sıfır. İki lifin yay boyunu çizilen noktalardan ölç.
    load(f, [[-100, -150, 100, 150]], [[0, 50, -300]], 0, 0);
    f.run(`barLength = 3000;
        function fiberLength(y) {
            const deformation = getMemberDeformation();
            let length = 0, prev = deformVertex({ x: 0, y, z: 0 }, deformation);
            for (let i = 1; i <= DEFORM_STEPS; i++) {
                const p = deformVertex({ x: 0, y, z: barLength * i / DEFORM_STEPS }, deformation);
                length += Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z);
                prev = p;
            }
            return length;
        }`);
    assert.close(f.run('fiberLength(-150)'), 3000, 1e-6, 'gerilmesiz lif boyunu korur');
    assert.ok(f.run('fiberLength(150) < fiberLength(0) && fiberLength(0) < 3000'), 'üst lif daha çok kısalır');
    load(f, [[-100, -150, 100, 150]], [[0, 0, 300]], 0, 0);
    assert.equal(f.run('getMemberDeformation().curvature'), 0, 'merkezi çekmede eğrilik sıfır');
    assert.ok(f.run('fiberLength(0) > 3000'), 'merkezi çekmede uzar');
    f.run("document.getElementById('cb3DDeformed').checked = false");
    assert.equal(f.run('getMemberDeformation()'), null, 'anahtar kapalı');
    f.run("document.getElementById('cb3DDeformed').checked = true");
    load(f, [[-100, -150, 100, 150]], [], 0, 0);
    assert.equal(f.run('getMemberDeformation()'), null, 'yük kaldırıldığında düz çubuk');
});

const BENDING = [
    { phi: 0, smax: 45, alpha: 0, edge: ['y', -100] },
    { phi: 30, smax: 83.971, alpha: 66.59, corner: [50, -100] },
    { phi: 90, smax: 90, alpha: 90, edge: ['x', 50] },
    { phi: 150, smax: 83.971, alpha: -66.59, corner: [50, 100] },
    { phi: 180, smax: 45, alpha: 0, edge: ['y', 100] },
    { phi: 210, smax: 83.971, alpha: 66.59, corner: [-50, 100] },
    { phi: 270, smax: 90, alpha: 90, edge: ['x', -50] },
    { phi: 330, smax: 83.971, alpha: -66.59, corner: [-50, -100] }
];

test('moment: yalnız ek moment: aynı M, φ Eğilme uygulamasıyla aynı yüzü, aynı σ ve tarafsız eksen açısını verir', () => {
    const f = fresh();
    BENDING.forEach((b) => {
        load(f, [[-50, -100, 50, 100]], [], 30, b.phi);
        const tag = `φ = ${b.phi}°`;
        assert.close(f.run('calc.sigmaMax'), b.smax, 1e-4, tag + ' σmaks', 1e-3);
        assert.close(f.run('calc.sigmaMin'), -b.smax, 1e-4, tag + ' σmin', 1e-3);
        assert.close(f.run('calc.neutralPhi'), b.alpha, 0, tag + ' α', 0.01);
        const p = modelPt(f, 'maxStressPoint');
        if (b.corner) { assert.close(p[0], b.corner[0], 0, tag + ' x', 1e-6); assert.close(p[1], b.corner[1], 0, tag + ' y', 1e-6); }
        else assert.close(p[b.edge[0] === 'x' ? 0 : 1], b.edge[1], 0, tag + ' ' + b.edge[0], 1e-6);
    });
});

test('moment: rapordaki 03: kuvvet + ek momentte panel momenti gerilmede kullanılanla aynı (30 kNm → σ doğrusal)', () => {
    const f = fresh();
    // 200 × 300, −300 kN merkezin 50 mm ÜSTÜNDE (kuvvetin momenti 15 kNm), ek moment 15 kNm, φ = 0°
    load(f, [[-100, -150, 100, 150]], [[0, 50, -300]], 15, 0);
    assert.close(f.run('calc.momentX') / 1e6, 30, 1e-9, 'panelde Mx');
    assert.equal(f.run('outputs.valResM.textContent'), '30.00', 'panelde M');
    // Kuvvet: σ = −5 ± 5 (üstte −10, altta 0). Ek moment 15 kNm, φ = 0° → ALT çeker: ±5. Toplam: üst −15, alt +5.
    // (Eskiden iki moment gerilmede birbirini götürüyor, σ her yerde −5 çıkıyordu.)
    assert.close(f.run('calc.sigmaMax'), 5, 1e-9, 'σmaks');
    assert.close(f.run('calc.sigmaMin'), -15, 1e-9, 'σmin');
    assert.close(modelPt(f, 'maxStressPoint')[1], -150, 0, 'σmaks alt kenarda', 1e-6);
    assert.close(modelPt(f, 'minStressPoint')[1], 150, 0, 'σmin üst kenarda', 1e-6);
    // Kuvvet yönü ters (alt) ise iki moment gerçekten birbirini götürür: σ düzgün −5
    load(f, [[-100, -150, 100, 150]], [[0, -50, -300]], 15, 0);
    assert.close(f.run('calc.sigmaMax'), -5, 1e-9, 'moment sıfır: σ düzgün');
    assert.close(f.run('calc.sigmaMin'), -5, 1e-9, 'moment sıfır: σ düzgün');
    assert.close(f.run('calc.momentX') / 1e6, 0, 0, 'panel momenti de sıfır', 1e-9);
});

test('moment: panelde gösterilen moment, gerilme alanını yeniden üretir (kuvvet + ek moment, Ixy ≠ 0, çok yük)', () => {
    const f = fresh();
    const cases = [
        { rects: [[-100, -150, 100, 150]], loads: [[30, 40, -120]], M: 7, phi: 40 },
        { rects: [[0, 0, 20, 150], [20, 0, 100, 20]], loads: [[10, 90, -80], [60, 10, 35]], M: 3, phi: 200 },   // L kesit, Ixy ≠ 0
        { rects: [[-60, 90, 10, 110], [-10, -90, 10, 90], [-10, -110, 60, -90]], loads: [[0, 100, -60], [40, -100, 25]], M: 5, phi: 120 }
    ];
    cases.forEach((c, i) => {
        load(f, c.rects, c.loads, c.M, c.phi);
        // Gösterilen (sağ el) moment ve gerilme formülü: σ = N/A − Gx'·dx − Gy'·dy ile, gradyan gösterilen momentten
        const r = f.run(`(() => {
            const Mx = calc.momentX, My = calc.momentY, det = calc.Ix * calc.Iy - calc.Ixy * calc.Ixy;
            const gx = -(Mx * calc.Ixy + My * calc.Ix) / det, gy = (Mx * calc.Iy + My * calc.Ixy) / det;   // sağ el: σ = Mx·y/Ix ... (ızgara)
            const sig = (p) => calc.totalForce / calc.area + gx * (p.x - calc.centroidX) + gy * (p.y - calc.centroidY);
            return { max: sig(calc.maxStressPoint), min: sig(calc.minStressPoint), sMax: calc.sigmaMax, sMin: calc.sigmaMin };
        })()`);
        assert.close(r.max, r.sMax, 1e-9, `durum ${i} σmaks (gösterilen momentten)`, 1e-9);
        assert.close(r.min, r.sMin, 1e-9, `durum ${i} σmin (gösterilen momentten)`, 1e-9);
    });
});

test('moment: yalnız kuvvet: panelde moment oku kuvvetin sağ el momentidir (değişmedi)', () => {
    const f = fresh();
    // Kuvvet merkezin 50 mm ÜSTÜNDE, 300 kN çekme: M_x(sağ el, ızgara) = F·e_y(ızgara) = 300e3·(−50) = −15 kNm
    load(f, [[-100, -150, 100, 150]], [[0, 50, 300]], 0, 0);
    assert.close(f.run('calc.momentX') / 1e6, -15, 1e-9, 'Mx');
    assert.close(f.run('calc.momentY') / 1e6, 0, 0, 'My', 1e-9);
});
