// Sonuç paneli yazımı (φM, tarafsız eksen, N), ayrık parça uyarısı, geri al / yinele ve erişilebilirlik adları.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, assert } = require('./lib/harness');
const { loadApp, read, ROOT } = require('./lib/load');

const W = 1000;
const POLYBOOL = path.join(ROOT, '..', '..', 'bending', 'bending', 'vendor', 'polybool.min.js');
const SQ = { x1: W - 100, y1: W - 150, x2: W + 100, y2: W + 150 };   // 200 × 300, G = (1000, 1000)
function fresh() { const a = loadApp(); return { ctx: a.context, run: (c) => a.run(c) }; }
function load(f, { rectangles = [], circles = [], holes = [], points = [], M = 0, phi = 0 }) {
    f.ctx.__p = JSON.parse(JSON.stringify({ version: '1.0', rectangles, circles, holes, points, inputs: { tbMoment: String(M), tbMomentAngle: String(phi) } }));
    f.run('loadProjectData(__p)');
}
const out = (f, k) => f.run(`outputs.${k}.textContent`);

test('panel: φM moment vektörünün yönüdür; x ekseni yönünde 0.0 yazar, 360.0 değil', () => {
    const f = fresh();
    [[0, '0.0'], [360, '0.0'], [90, '90.0'], [180, '180.0'], [270, '270.0'], [326.5, '326.5'], [359.97, '0.0']].forEach(([phi, want]) => {
        load(f, { rectangles: [SQ], M: 10, phi });
        assert.equal(out(f, 'valResPhiM'), want, `φ = ${phi}`);
    });
});

test('panel: moment yokken φM, φn, xt, yt "—" yazar; "-0.00" yazılmaz', () => {
    const f = fresh();
    for (const points of [[], [{ x: W, y: W, force: -300 }]]) {
        load(f, { rectangles: [SQ], points });
        ['valResPhiM', 'valNeutralPhi', 'valNeutralXt', 'valNeutralYt'].forEach((k) => assert.equal(out(f, k), '—', k));
        ['valResMx', 'valResMy', 'valResM'].forEach((k) => assert.equal(out(f, k), '0.00', k));
    }
    // T kesit: G ızgarada yuvarlak değil, tam G'ye konan yükün momenti yalnız yuvarlama artığıdır
    load(f, { rectangles: [{ x1: 900, y1: 900, x2: 1100, y2: 937 }, { x1: 981, y1: 937, x2: 1020, y2: 1100 }] });
    f.run('points = [{ x: calc.centroidX, y: calc.centroidY, force: -777.7 }]; hesapla()');
    assert.equal(out(f, 'valNeutralPhi'), '—');
});

test('panel: N = ΣP, çekme +; çakışmada "—"', () => {
    const f = fresh();
    load(f, { rectangles: [SQ], points: [{ x: 1000, y: 950, force: -400 }, { x: 950, y: 1000, force: 150.5 }] });
    assert.equal(out(f, 'valN'), '-249.50');
    load(f, { rectangles: [SQ, { x1: 1000, y1: 1000, x2: 1200, y2: 1200 }], points: [{ x: 1000, y: 950, force: -400 }] });
    assert.equal(out(f, 'valN'), '—');
});

test('panel: asal momentler "Asal Eksenler" açıkken görünür', () => {
    const f = fresh();
    f.run('controls.cbPrincipalAxes.checked = false; updatePrincipalResults()');
    assert.equal(f.run(`document.getElementById('principalResultsBox').style.display`), 'none');
    f.run('controls.cbPrincipalAxes.checked = true; updatePrincipalResults()');
    assert.equal(f.run(`document.getElementById('principalResultsBox').style.display`), 'flex');
});

// --- Ayrık parçalar ---
const R = (x1, y1, x2, y2) => ({ x1, y1, x2, y2 });
const C = (cx, cy, r, subtype = 'full') => ({ type: 'circle', cx, cy, r, subtype });
test('ayrık parça: değen ve değmeyen katılar', () => {
    const f = fresh();
    const connected = (...s) => { f.ctx.__s = s; return f.run('isSectionConnected(__s, [])'); };
    assert.ok(connected(R(0, 0, 100, 50)), 'tek parça');
    assert.ok(connected(R(0, 0, 100, 50), R(40, 50, 60, 150)), 'kenar içinde değme (T)');
    assert.ok(connected(R(0, 0, 100, 50), R(0, 50, 100, 90)), 'tam çakışık kenar');
    assert.ok(connected(R(0, 0, 100, 50), C(50, 80, 30)), 'dikdörtgene teğet daire');
    assert.ok(connected(C(0, 0, 30), C(30 * Math.SQRT2 + 20 * Math.SQRT2, 0 + 0, 50 * Math.SQRT2 - 30)), 'teğet daireler');
    assert.ok(connected(R(0, 0, 60, 50), C(30, 50, 30, 'half-bottom')), 'düz kenarından değen yarım daire');
    assert.ok(connected(R(0, 0, 10, 10), R(20, 0, 30, 10), R(0, 10, 30, 20)), 'üçüncü parça üzerinden dolaylı');
    assert.ok(!connected(R(0, 0, 100, 50), R(0, 51, 100, 90)), '1 mm aralık');
    assert.ok(!connected(R(0, 0, 100, 50), C(50, 81, 30)), 'dairede 1 mm aralık');
    assert.ok(!connected(R(0, 0, 60, 50), C(30, 81, 30, 'half-bottom')), 'yay tarafı var sanılmaz');
});

test('ayrık parça: uyarı yazar ama sonuç hesaplanır; parça değince kalkar', () => {
    const f = fresh();
    load(f, { rectangles: [R(900, 900, 950, 1000), R(1050, 900, 1100, 1000)] });
    assert.ok(f.run('statusLabel.textContent').includes(f.run(`t('statusSeparate')`)));
    assert.close(f.run('calc.area'), 10000, 1e-9);
    f.run('rectangles.push({ x1: 950, y1: 940, x2: 1050, y2: 960 }); hesapla()');
    assert.ok(!f.run('statusLabel.textContent').includes('⚠️'));
});

test('ayrık parça: kesiti ikiye bölen boşluk yakalanır, iç boşluk yakalanmaz', () => {
    const f = fresh();
    if (!fs.existsSync(POLYBOOL)) return console.log('    (atlandı: PolyBool yok)');
    vm.runInContext(fs.readFileSync(POLYBOOL, 'utf8'), f.ctx);
    const connected = (s, h) => { f.ctx.__s = s; f.ctx.__h = h; return f.run('isSectionConnected(__s, __h)'); };
    const rh = (...a) => Object.assign({ type: 'rect' }, R(...a));
    assert.ok(!connected([SQ], [rh(880, 990, 1120, 1010)]), 'boydan boya yarık');
    assert.ok(connected([SQ], [rh(950, 950, 1050, 1050), C(1000, 900, 20)]), 'iç boşluklar');
    assert.ok(connected([SQ], [C(900, 850, 60)]), 'köşe kesiği');
});

test('ayrık parça: hazır modellerin hiçbiri uyarı vermez', () => {
    const f = fresh();
    f.run('STARTUP_PRESETS').forEach((p, i) => {
        f.run(`loadProjectData(presetProjectData(STARTUP_PRESETS[${i}]))`);
        assert.equal(f.run('calc.separate'), false, p.id);
    });
});

// --- Geri al / yinele ---
const at = (f, x, y, type) => { const s = f.run(`gridToScreen(${x}, ${y})`); return { clientX: s.x, clientY: s.y, button: 0, shiftKey: false, type }; };
test('geri al: çizim, yük, silme ve temizleme adım adım geri alınır ve yinelenir', () => {
    const f = fresh();
    f.run(`gridSpacing = 10; hesapla(); setTool('rectangle')`);
    f.ctx.onMouseDown(at(f, 900, 850)); f.ctx.onMouseMove(at(f, 1100, 1150)); f.ctx.onMouseUp(at(f, 1100, 1150, 'mouseup'));
    f.run(`setTool('point')`);
    f.ctx.onMouseDown(at(f, 950, 900));
    f.run(`inputs.tbMoment.value = '12'; inputs.tbMomentAngle.value = '30'; hesapla()`);
    const state = () => f.run(`[rectangles.length, points.length, Number(inputs.tbMoment.value), Number(inputs.tbMomentAngle.value)].join()`);
    const sigma = f.run('calc.sigmaMin');
    f.run('clearAll()');
    assert.equal(state(), '0,0,0,0');
    f.run('undo()'); assert.equal(state(), '1,1,12,30', 'temizleme');
    assert.equal(f.run('calc.sigmaMin'), sigma, 'sonuçlar da geri geldi');
    f.run('undo()'); assert.equal(state(), '1,1,0,0', 'moment');
    f.run('undo()'); assert.equal(state(), '1,0,0,0', 'yük');
    f.run('undo()'); assert.equal(state(), '0,0,0,0', 'dikdörtgen');
    f.run('undo(); undo()'); assert.equal(state(), '0,0,0,0', 'başta durur');
    f.run('redo(); redo(); redo()'); assert.equal(state(), '1,1,12,30');
    f.run('undo(); points = []; hesapla(); redo()'); assert.equal(state(), '1,0,0,0', 'yeni değişiklik yineleme dalını siler');
});

test('geri al: sürükleme tek adımdır', () => {
    const f = fresh();
    load(f, { rectangles: [SQ] });
    const n = f.run('historyIndex');
    f.run(`gridSpacing = 10; editMode = true; setTool('move')`);
    f.ctx.onMouseDown(at(f, 1000, 1000));
    [1010, 1020, 1030, 1040].forEach((x) => f.ctx.onMouseMove(at(f, x, 1000)));
    f.ctx.onMouseUp(at(f, 1040, 1000, 'mouseup'));
    assert.equal(f.run('rectangles[0].x1'), 940);
    assert.equal(f.run('historyIndex'), n + 1);
    f.run('undo()');
    assert.equal(f.run('rectangles[0].x1'), 900);
});

test('geri al: momenti yazarken art arda gelen değişiklikler tek adımda toplanır', () => {
    const f = fresh();
    load(f, { rectangles: [SQ] });
    ['1', '15', '15.5'].forEach((v) => f.run(`inputs.tbMoment.value = '${v}'; hesapla()`));
    f.run('undo()');
    assert.equal(Number(f.run('inputs.tbMoment.value')), 0);
    f.run('redo()');
    assert.equal(Number(f.run('inputs.tbMoment.value')), 15.5);
});

// --- Erişilebilirlik ve çeviri ---
test('erişilebilirlik: her girişin adı var, tuvalin metin özeti sonuçları taşır', () => {
    const html = read('index.html').replace(/<!--[\s\S]*?-->/g, '');
    const unnamed = [...html.matchAll(/<(?:input|select)\b[^>]*>/g)].map((m) => m[0]).filter((tag) => {
        const id = (tag.match(/\bid="([^"]+)"/) || [])[1];
        const at0 = html.indexOf(tag), wrapped = html.lastIndexOf('<label', at0) > html.lastIndexOf('</label>', at0);
        return !/type="file"|aria-label=/.test(tag) && !html.includes(`for="${id}"`)
            && !(wrapped && /<label[^>]*>[^<]*<input[^>]*>\s*(<span[^>]*data-i18n|[^<\s])/.test(html.slice(html.lastIndexOf('<label', at0), at0 + tag.length + 80)));
    });
    assert.deepEqual(unnamed, []);
    const f = fresh();
    f.run(`canvas.setAttribute = function (k, v) { this['@' + k] = v; }`);
    load(f, { rectangles: [SQ], points: [{ x: 1000, y: 950, force: -300 }] });
    const s = f.run(`canvas['@aria-label']`);
    ['N = -300.00 kN', 'σmin = -10.00 MPa'].forEach((x) => assert.ok(s.includes(x), x + ' yok: ' + s));
});

test('çeviri: sayfadaki ve betiklerdeki bütün anahtarlar 33 dilde var', () => {
    const f = fresh();
    const src = read('index.html') + read('script.js') + read('script3d.js');
    const keys = new Set([...src.matchAll(/data-i18n(?:-title|-aria|-placeholder)?="([^"]+)"/g), ...src.matchAll(/\bt\('([A-Za-z0-9_]+)'\)/g)].map((m) => m[1]));
    assert.ok(keys.size > 80);
    const langs = Array.from(f.run('Object.keys(translations)'));
    const missing = langs.flatMap((l) => { const d = f.run(`translations['${l}']`); return [...keys].filter((k) => !d[k]).map((k) => l + '.' + k); });
    assert.deepEqual(missing, []);
});
