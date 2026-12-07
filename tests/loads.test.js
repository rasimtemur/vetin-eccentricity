// Tekil kuvvet noktası: ızgaraya yapışma seçeneği (varsayılan açık), imlecin yanında ve sağ paneldeki kuvvet
// listesinde uygulama noktasının G'ye göre koordinatları (tuval eksenleri: x sola, y aşağı +).
// Fare olayları sahte DOM'da gerçek işleyicilere (onMouseDown/Move/Up) verilir.
'use strict';
const { test, assert } = require('./lib/harness');
const { loadApp } = require('./lib/load');

const W = 1000;
function fresh() {
    const a = loadApp();
    const run = (c) => a.run(c);
    a.context.W = W;
    // 200 × 300 dikdörtgen, G = (1000, 1000)
    a.context.__p = { version: '1.0', rectangles: [{ x1: W - 100, y1: W - 150, x2: W + 100, y2: W + 150 }], circles: [], holes: [],
        points: [], inputs: { tbMoment: '0', tbMomentAngle: '0' } };
    run('loadProjectData(__p); hesapla(); gridSpacing = 10');
    return { ctx: a.context, run };
}
// Izgara noktası → fare olayı (tuvale göre ekran koordinatı)
function ev(f, gx, gy, extra = {}) {
    const s = f.run(`gridToScreen(${gx}, ${gy})`);
    return Object.assign({ clientX: s.x, clientY: s.y, button: 0, shiftKey: false, type: 'mousemove' }, extra);
}
const pt = (f, i = 0) => f.run(`({ x: points[${i}].x, y: points[${i}].y })`);
const snap = (f, on) => f.run(`controls.cbSnapLoads.checked = ${on}`);

test('kuvvet: "Kuvveti ızgaraya yapıştır" seçeneği var ve varsayılan olarak açık', () => {
    const f = fresh();
    assert.ok(f.run('!!controls.cbSnapLoads'), 'seçenek kutusu var');
    assert.equal(f.run('controls.cbSnapLoads.checked'), true, 'varsayılan açık');
    assert.deepEqual(f.run('snapLoadPoint(1023.7, 996.2)'), { x: 1020, y: 1000 }, 'açıkken ızgara kesişimi');
    snap(f, false);
    assert.deepEqual(f.run('snapLoadPoint(1023.74, 996.21)'), { x: 1023.7, y: 996.2 }, 'kapalıyken serbest (0.1 mm)');
});

test('kuvvet: yerleştirme — yapışma açıkken ızgara kesişimine, kapalıyken tıklanan noktaya', () => {
    const f = fresh();
    f.run(`setTool('point')`);
    f.ctx.onMouseDown(ev(f, 1023.7, 996.2, { type: 'mousedown' }));
    assert.deepEqual(pt(f, 0), { x: 1020, y: 1000 }, 'yapışık');
    snap(f, false);
    f.ctx.onMouseDown(ev(f, 1023.7, 996.2, { type: 'mousedown' }));
    assert.deepEqual(pt(f, 1), { x: 1023.7, y: 996.2 }, 'serbest');
});

test('kuvvet: taşıma — yapışma açıkken kesişime oturur, kapalıyken serbest; Shift öbür koordinatı kilitler', () => {
    const f = fresh();
    f.run(`points.push({ x: 1020, y: 1030, force: -10 }); hesapla(); setTool('move'); editMode = true`);
    const drag = (dx, dy, shift = false) => {
        f.ctx.onMouseDown(ev(f, 1020, 1030, { type: 'mousedown' }));
        f.ctx.onMouseMove(ev(f, 1020 + dx, 1030 + dy, { shiftKey: shift }));
        const p = pt(f);
        f.ctx.onMouseUp({ type: 'mouseup' });
        f.run('points[0].x = 1020; points[0].y = 1030; hesapla()');
        return p;
    };
    assert.deepEqual(drag(13.7, 4.2), { x: 1030, y: 1030 }, 'açık: en yakın kesişim');
    assert.deepEqual(drag(13.7, 4.2, true), { x: 1030, y: 1030 }, 'açık + Shift: y kilitli');
    snap(f, false);
    assert.deepEqual(drag(13.7, 4.2), { x: 1033.7, y: 1034.2 }, 'kapalı: serbest');
    assert.deepEqual(drag(13.7, 4.2, true), { x: 1033.7, y: 1030 }, 'kapalı + Shift: y kilitli');
    assert.deepEqual(drag(2.1, -16.3, true), { x: 1020, y: 1013.7 }, 'kapalı + Shift: düşey baskın, x kilitli');
});

test('kuvvet: imlecin yanında G\'ye göre koordinat (yerleştirirken ve taşırken); tuvalden çıkınca gizlenir', () => {
    const f = fresh();
    const label = () => f.run(`({ text: dimensionLabel.textContent, shown: dimensionLabel.style.display === 'block' })`);
    f.run(`setTool('point')`);
    f.ctx.onMouseMove(ev(f, 1031.2, 958.9));
    assert.deepEqual(label(), { text: 'x = 30, y = −40 mm', shown: true }, 'yerleştirme: yapışık noktanın koordinatı');
    assert.deepEqual(f.run('pointPreview'), { x: 1030, y: 960 }, 'önizleme noktası');
    f.ctx.onMouseUp({ type: 'mouseleave' });
    assert.equal(label().shown, false, 'tuvalden çıkınca gizli');
    assert.equal(f.run('pointPreview'), null, 'önizleme silindi');

    snap(f, false);
    f.run(`points.push({ x: 1020, y: 1030, force: -10 }); hesapla(); setTool('move'); editMode = true`);
    f.ctx.onMouseDown(ev(f, 1020, 1030, { type: 'mousedown' }));
    f.ctx.onMouseMove(ev(f, 1020 - 32.45, 1030 + 5.5));
    assert.deepEqual(label(), { text: 'x = −12.5, y = 35.5 mm', shown: true }, 'taşıma: G\'ye göre');
    f.ctx.onMouseUp({ type: 'mouseup' });
    assert.equal(label().shown, false, 'sürükleme bitince gizli');
});

test('kuvvet: sağ menüdeki tekil kuvvetler listesinde her kuvvetin G\'ye göre koordinatı; taşıyınca güncellenir', () => {
    const f = fresh();
    const items = () => f.run(`document.getElementById('forcesList').children.map(d => d.children[0].children.map(s => s.textContent))`);
    f.run(`points.push({ x: 1030, y: 960, force: -10 }, { x: 950, y: 1150, force: 25 }); hesapla()`);
    assert.deepEqual(items(), [['Fz1', '-10 kN', 'x = 30, y = −40 mm'], ['Fz2', '25 kN', 'x = −50, y = 150 mm']]);
    assert.ok(f.run(`document.getElementById('forcesList').children[0].children[0].children[2].title`).length > 10, 'açıklama (title)');
    f.run('points[0].x = 1000; points[0].y = 1000; hesapla()');
    assert.equal(items()[0][2], 'x = 0, y = 0 mm', 'taşıyınca güncel');
    // Kesit değişince G kayar, koordinatlar da
    f.run('rectangles[0].x2 = 1200; hesapla()');   // genişlik 300: G = 1050
    assert.equal(items()[0][2], 'x = −50, y = 0 mm', 'kesit değişince güncel');
});

test('kuvvet: yeni metinler (seçenek etiketi, koordinat açıklaması) 33 dilin hepsinde', () => {
    const f = fresh();
    const langs = Array.from(f.run('Object.keys(translations)'));
    assert.equal(langs.length, 33);
    const missing = [];
    langs.forEach((l) => ['snapLoadsToGrid', 'loadCoordsHint'].forEach((k) => { if (!f.run(`translations['${l}']['${k}']`)) missing.push(`${l}.${k}`); }));
    assert.deepEqual(missing, []);
});
