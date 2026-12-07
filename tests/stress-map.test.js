'use strict';
const { loadApp, read } = require('./lib/load');
const { test, assert } = require('./lib/harness');

function loadedSection() {
    const app = loadApp();
    app.run(`rectangles = [{x1:900, y1:850, x2:1100, y2:1150}];
        points = [{x:1000, y:950, force:-300}];
        inputs.tbMoment.value = 15;
        inputs.tbMomentAngle.value = 0;
        hesapla();
        controls.cbStressMap.checked = true;`);
    return app;
}

test('gerilme haritası: N/A ve iki moment aynı alanda toplanır, tarafsız lif nötr renktir', () => {
    const { run } = loadedSection();
    // 200 × 300: N/A = −5 MPa, toplam Mx = 30 kNm, uçlarda −5 ± 10 MPa.
    assert.close(run('sectionStressAt(0, -150)'), -15);
    assert.close(run('sectionStressAt(0, 150)'), 5);
    assert.close(run('sectionStressAt(0, 75)'), 0);
    assert.deepEqual(run('stressMapRGB(stressColorPos(sectionStressAt(0, 75)))'), [247, 247, 247]);
    assert.deepEqual(run('[stressBarRange().min, stressBarRange().max]'), [-15, 5]);
    run('points[0].x += 50; hesapla()');
    // My = −Δx·N ; sol ve sağ lifler arasında |My|·b/Iy = 15 MPa.
    assert.close(run('Math.abs(sectionStressAt(100, 0) - sectionStressAt(-100, 0))'), 15);
});

test('gerilme haritası: sabit ölçek, gama, tek işaretli gerilme ve yükün kaldırılması', () => {
    const { run } = loadedSection();
    run("stressScaleMode = 'fixed'; stressRefSigma = 20; stressGamma = 0.5");
    assert.deepEqual(run('[stressBarRange().min, stressBarRange().max]'), [-20, 20]);
    assert.close(run('stressColorPos(-5)'), -0.5);
    assert.close(run('stressSigmaAtPos(-0.5)'), -5);
    assert.equal(run('stressColorPos(30)'), 1);
    assert.equal(run('stressColorPos(-30)'), -1);
    run("inputs.tbMoment.value = 0; points[0].y = 1000; hesapla(); stressScaleMode = 'auto'");
    assert.ok(run('getStressMapGeometry().uniform'));
    assert.deepEqual(run('[stressBarRange().min, stressBarRange().max]'), [-5, -5]);
    run('points[0].force *= -1; hesapla()');
    assert.deepEqual(run('stressMapRGB(stressColorPos(sectionStressAt(0, 0)))'), [178, 24, 43]);
    run("points = []; hesapla(); stressScaleMode = 'fixed'");
    assert.equal(run('getStressMapGeometry()'), null);
    assert.equal(run('stressBarRange()'), null);
});

test('gerilme haritası: 3B doku koordinatları ızgara işaretlerini ve eksenel gerilmeyi korur', () => {
    const { run } = loadedSection();
    run(read('script3d.js'));
    const uv = run(`stressScaleMode = 'fixed'; stressRefSigma = 10;
        const geometry = { attributes: {position: {count: 2, getX: () => 0, getY: i => i ? -150 : 150}},
            setAttribute(key, value) { this.attributes[key] = value; } };
        const THREE = {BufferAttribute: class { constructor(array) { this.array = array; } }};
        applyStressUVs(geometry, {br: stressBarRange()});
        Array.from(geometry.attributes.uv.array)`);
    // Alt ve üst lif doyma uygulanmadan önce −15 ve +5 MPa olarak enterpole edilmeli.
    assert.close(uv[0], (0.5 - 0.25 * 511) / 512);
    assert.close(uv[2], (0.5 + 0.75 * 511) / 512);
});
