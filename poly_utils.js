// --- POLYBOOL ENTEGRASYONU ---

/**
 * PolyBool.js kullanarak tüm dolu şekillerin ve boşlukların birleşimini/farkını hesaplar.
 * Sonuç olarak birleştirilmiş polygonları döner.
 */
function getUnifiedPolygons(solids = [...rectangles, ...circles], cuts = holes) {
    if (typeof PolyBool === 'undefined') return null;
    const segments = shapes => unionSegs(shapes.map(s => shapeToPolygonGrid(s, 96)));
    const filled = segments(solids);
    return PolyBool.polygon(cuts.length
        ? PolyBool.selectDifference(PolyBool.combine(filled, segments(cuts)))
        : filled).regions;
}

function unionSegs(polys) {
    let segs = PolyBool.segments({ regions: [], inverted: false });
    polys.forEach(p => {
        if (!p || p.length < 3) return;
        segs = PolyBool.selectUnion(PolyBool.combine(segs, PolyBool.segments({ regions: [p], inverted: false })));
    });
    return segs;
}

// Yardımcı: Dikdörtgeni Polygon'a çevir (CW/CCW?) 
// PolyBool yönü kendi halleder ama biz sırayla verelim.
function rectToPolygon(r) {
    // Eğer r rect objesi değilse (x1, y1...) diye, map et
    const x1 = r.x1 !== undefined ? r.x1 : r.cx - r.r; // Hatalı fallback, rect ise x1 vardır
    // Düzeltme: sadece r.x1, r.y1 vs.

    // Koordinatları al
    const rx1 = Math.min(r.x1, r.x2);
    const rx2 = Math.max(r.x1, r.x2);
    const ry1 = Math.min(r.y1, r.y2);
    const ry2 = Math.max(r.y1, r.y2);

    // [ [x, y], [x, y], ... ]
    return [
        [rx1, ry1], // Sol Alt (Grid Y Up, ama değer olarak min Y)
        [rx2, ry1], // Sağ Alt
        [rx2, ry2], // Sağ Üst
        [rx1, ry2]  // Sol Üst
    ];
}

// Yardımcı: Daireyi Polygon'a çevir (Discretize)
function circleToPolygon(c, segments = 64) {
    const points = [];
    const cx = c.cx;
    const cy = c.cy;
    const r = c.r;
    const subtype = c.subtype || 'full';

    let startAngle = 0;
    let endAngle = Math.PI * 2;

    // Açıları belirle (script3d.js'deki mantıkla aynı olmalı)
    switch (subtype) {
        case 'half-top': startAngle = 0; endAngle = Math.PI; break;
        case 'half-bottom': startAngle = Math.PI; endAngle = 2 * Math.PI; break;
        case 'half-right': startAngle = -Math.PI / 2; endAngle = Math.PI / 2; break;
        case 'half-left': startAngle = Math.PI / 2; endAngle = 3 * Math.PI / 2; break;
        case 'quarter-tr': startAngle = 0; endAngle = Math.PI / 2; break;
        case 'quarter-tl': startAngle = Math.PI / 2; endAngle = Math.PI; break;
        case 'quarter-bl': startAngle = Math.PI; endAngle = 3 * Math.PI / 2; break;
        case 'quarter-br': startAngle = 3 * Math.PI / 2; endAngle = 2 * Math.PI; break;
        default: startAngle = 0; endAngle = Math.PI * 2;
    }

    // Eğer partial ise merkeze git (Wedge / Pasta dilimi için)
    // PolyBool kapalı polygon ister.
    // Eğer full değilse: Merkez -> Start Arc -> End Arc -> Merkez
    if (subtype !== 'full') {
        points.push([cx, cy]);
    }

    // Yayı noktalaştır
    // Yön önemli mi? PolyBool segmentleri analiz eder.
    // CCW çizelim
    const totalAngle = endAngle - startAngle;
    // Eğer negatif veya tersse düzelt
    // Math.abs kullanmıyoruz, loop doğru kurulsun.

    // Normalize angles?
    // Basitçe: start'tan end'e step step git.

    // Quarter/Half için segments sayısını oranlayalım
    let stepCount = segments;
    if (subtype.includes('quarter')) stepCount = segments / 4;
    else if (subtype.includes('half')) stepCount = segments / 2;

    stepCount = Math.max(8, Math.ceil(stepCount));

    for (let i = 0; i <= stepCount; i++) {
        const theta = startAngle + (endAngle - startAngle) * (i / stepCount);
        const px = cx + r * Math.cos(theta);
        const py = cy + r * Math.sin(theta);
        points.push([px, py]);
    }

    // Kapanış noktası (merkez) zaten ilk nokta ile birleşecek (regions otomatik kapanır mı?)
    // PolyBool regions array of points döner, son nokta ilk noktaya bağlanır.

    return points;
}


// =========================================================================
// KESİT ÖZELLİKLERİ — KAPALI FORM
// =========================================================================
//
// Alan, statik momentler ve atalet momentleri parçaların KAPALI FORM integrallerinden
// toplanır (her eleman için paralel eksen teoremi; boşluklar negatif alanla).
//
// Eskiden kesit 1 mm'lik hücre MERKEZLERİNDE örneklenip Riemann toplamı alınıyordu:
//   - 10 × 10 mm karede Ix 825 çıkıyordu (tam 833.33; hata 1/h²),
//   - kenarı hücre merkezine denk gelen ondalıklı kesitte hata %10-20'ye çıkıyordu
//     (11 × 11 mm karede A = 144, tam 121),
//   - dairede alan ve I %0.05-3 sapıyordu.
//
// Açılar IZGARA çerçevesindedir (x SOLA, y AŞAĞI; isPointInShape ile aynı): ekranda 'half-top'
// üst yarıdır. Dikkat: circleToPolygon (yukarıda) 3B çerçevesi içindir ve alt tipleri her iki
// eksende ters çevirir; ızgarada çokgen gerektiğinde shapeToPolygonGrid kullanılır.
const ARC_RANGE_GRID = {
    'full':        [0, 2 * Math.PI],
    'half-top':    [Math.PI, 2 * Math.PI],
    'half-bottom': [0, Math.PI],
    'half-left':   [1.5 * Math.PI, 2.5 * Math.PI],
    'half-right':  [0.5 * Math.PI, 1.5 * Math.PI],
    'quarter-tr':  [Math.PI, 1.5 * Math.PI],
    'quarter-tl':  [1.5 * Math.PI, 2 * Math.PI],
    'quarter-bl':  [0, 0.5 * Math.PI],
    'quarter-br':  [0.5 * Math.PI, Math.PI]
};

function arcRangeGrid(subtype) {
    return ARC_RANGE_GRID[subtype || 'full'] || ARC_RANGE_GRID['full'];
}

// Izgara çerçevesinde çokgen: dikdörtgen ya da (alt tipli) daire. Yay uzunluğuyla orantılı nokta sayısı.
function shapeToPolygonGrid(s, segments = 720) {
    if (s.cx === undefined) return rectToPolygon(s);
    const subtype = s.subtype || 'full';
    const [a, b] = arcRangeGrid(subtype);
    const sweep = b - a;
    const pts = subtype === 'full' ? [] : [[s.cx, s.cy]];
    const n = Math.max(8, Math.ceil(segments * sweep / (2 * Math.PI)));
    for (let i = 0; i <= n - (subtype === 'full' ? 1 : 0); i++) {
        const t = a + sweep * (i / n);
        pts.push([s.cx + s.r * Math.cos(t), s.cy + s.r * Math.sin(t)]);
    }
    return pts;
}

// Gösterim (hepsi GLOBAL orijine göre): A, mx = ∫x dA, my = ∫y dA, mxx = ∫x² dA, myy = ∫y² dA, mxy = ∫xy dA
// (mühendislik Ix = ∫y² dA olduğundan karışmasın diye ham adlar kullanılır)
const ZERO_MOMENTS = { A: 0, mx: 0, my: 0, mxx: 0, myy: 0, mxy: 0 };

function addMoments(a, b, sign = 1) {
    return {
        A: a.A + sign * b.A, mx: a.mx + sign * b.mx, my: a.my + sign * b.my,
        mxx: a.mxx + sign * b.mxx, myy: a.myy + sign * b.myy, mxy: a.mxy + sign * b.mxy
    };
}

// Dikdörtgen: değişkenlerine ayrılabilen integraller
function rectMoments(r) {
    const x1 = Math.min(r.x1, r.x2), x2 = Math.max(r.x1, r.x2);
    const y1 = Math.min(r.y1, r.y2), y2 = Math.max(r.y1, r.y2);
    const dx = x2 - x1, dy = y2 - y1;
    if (!(dx > 0) || !(dy > 0)) return Object.assign({}, ZERO_MOMENTS);
    const ix1 = (x2 * x2 - x1 * x1) / 2, iy1 = (y2 * y2 - y1 * y1) / 2;
    const ix2 = (x2 ** 3 - x1 ** 3) / 3, iy2 = (y2 ** 3 - y1 ** 3) / 3;
    return { A: dx * dy, mx: ix1 * dy, my: dx * iy1, mxx: ix2 * dy, myy: dx * iy2, mxy: ix1 * iy1 };
}

// Daire dilimi (tam / yarım / çeyrek): kutupsal integraller, MERKEZE göre
//     A = r²Δ/2,  ∫u dA = (r³/3)(sinθ₂ − sinθ₁),  ∫v dA = (r³/3)(cosθ₁ − cosθ₂),
//     ∫u² dA = (r⁴/8)[Δ + (sin2θ₂ − sin2θ₁)/2],  ∫v² dA = (r⁴/8)[Δ − (sin2θ₂ − sin2θ₁)/2],
//     ∫uv dA = (r⁴/8)(sin²θ₂ − sin²θ₁)
// sonra merkez (cx, cy) kaydırmasıyla global orijine taşınır.
function circleMoments(c) {
    const r = c.r;
    if (!(r > 0)) return Object.assign({}, ZERO_MOMENTS);
    const [t1, t2] = arcRangeGrid(c.subtype || 'full');
    const d = t2 - t1;
    const r2 = r * r, r3 = r2 * r, r4 = r2 * r2;
    const A = r2 * d / 2;
    const mu = (r3 / 3) * (Math.sin(t2) - Math.sin(t1));
    const mv = (r3 / 3) * (Math.cos(t1) - Math.cos(t2));
    const s2 = (Math.sin(2 * t2) - Math.sin(2 * t1)) / 2;
    const muu = (r4 / 8) * (d + s2);
    const mvv = (r4 / 8) * (d - s2);
    const muv = (r4 / 8) * (Math.sin(t2) ** 2 - Math.sin(t1) ** 2);
    const cx = c.cx, cy = c.cy;
    return {
        A: A,
        mx: cx * A + mu,
        my: cy * A + mv,
        mxx: cx * cx * A + 2 * cx * mu + muu,
        myy: cy * cy * A + 2 * cy * mv + mvv,
        mxy: cx * cy * A + cx * mv + cy * mu + muv
    };
}

// Basit çokgen (Green teoremi); sarım yönünden bağımsız (mutlak alan)
function polygonMoments(pts) {
    let A = 0, mx = 0, my = 0, mxx = 0, myy = 0, mxy = 0;
    const n = pts.length;
    if (n < 3) return Object.assign({}, ZERO_MOMENTS);
    for (let i = 0, j = n - 1; i < n; j = i++) {
        const xj = pts[j][0], yj = pts[j][1], xi = pts[i][0], yi = pts[i][1];
        const cr = xj * yi - xi * yj;
        A += cr;
        mx += (xj + xi) * cr;
        my += (yj + yi) * cr;
        mxx += (xj * xj + xj * xi + xi * xi) * cr;
        myy += (yj * yj + yj * yi + yi * yi) * cr;
        mxy += (xj * yi + 2 * xj * yj + 2 * xi * yi + xi * yj) * cr;
    }
    const sgn = A < 0 ? -1 : 1;
    return {
        A: sgn * A / 2, mx: sgn * mx / 6, my: sgn * my / 6,
        mxx: sgn * mxx / 12, myy: sgn * myy / 12, mxy: sgn * mxy / 24
    };
}

function shapeMoments(s) {
    return (s.cx !== undefined) ? circleMoments(s) : rectMoments(s);
}

// Parçanın SIKI sınır kutusu: yay uçları, sektör tepesi (merkez) ve yayın içine düşen eksen açıları
function shapeBBox(s) {
    if (s.cx === undefined) {
        return {
            x1: Math.min(s.x1, s.x2), x2: Math.max(s.x1, s.x2),
            y1: Math.min(s.y1, s.y2), y2: Math.max(s.y1, s.y2)
        };
    }
    const { cx, cy, r } = s;
    const sub = s.subtype || 'full';
    const [t1, t2] = arcRangeGrid(sub);
    const angles = [t1, t2];
    for (let k = -2; k <= 6; k++) {
        const a = k * Math.PI / 2;
        if (a >= t1 - 1e-12 && a <= t2 + 1e-12) angles.push(a);
    }
    const xs = [], ys = [];
    if (sub !== 'full') { xs.push(cx); ys.push(cy); }
    angles.forEach(a => { xs.push(cx + r * Math.cos(a)); ys.push(cy + r * Math.sin(a)); });
    return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) };
}

// --- Boşluklar ---
// Kapalı formda her boşluk TÜM alanıyla çıkarılır. Bu yalnız boşluk katının İÇİNDEYSE ve başka
// boşlukla örtüşmüyorsa doğrudur; oysa uygulamada boşluk katıyı delip dışarı taşabilir, birden çok
// katıya yayılabilir ve boşluklar birbirini kesebilir (eski sayısal yöntem bunları doğal olarak
// "yalnız katı içinde, bir kez" sayıyordu). Bu yüzden:
//   - boşluk TEK bir katının içinde olduğu KESİN ise ve boşluklar ayrıksa: kapalı form (tam),
//   - değilse: PolyBool ile (katıların birleşimi ∩ boşlukların birleşimi) çokgenleri çıkarılır,
//   - PolyBool yoksa (CDN açılmadı) null döner; çağıran sayısal yönteme düşer.
const HOLE_EPS = 1e-9;
const CLIP_SEGMENTS = 720;

// h boşluğu s katısının içinde mi? Yalnız KESİN olan durumlar (muhafazakâr); şüphede false.
function holeInsideSolid(h, s) {
    const hb = shapeBBox(h);
    if (s.cx === undefined) {
        // Dikdörtgen katı: boşluğun sınır kutusu içindeyse şekli de içindedir
        const b = shapeBBox(s);
        return hb.x1 >= b.x1 - HOLE_EPS && hb.x2 <= b.x2 + HOLE_EPS && hb.y1 >= b.y1 - HOLE_EPS && hb.y2 <= b.y2 + HOLE_EPS;
    }
    if ((s.subtype || 'full') !== 'full') return false;   // yay dilimli katı: PolyBool yolu
    const R = s.r + HOLE_EPS;
    if (h.cx === undefined) {
        // Dikdörtgen boşluk: dört köşesi daire içindeyse (dışbükey) tamamı içindedir
        return [[hb.x1, hb.y1], [hb.x2, hb.y1], [hb.x2, hb.y2], [hb.x1, hb.y2]]
            .every(p => Math.hypot(p[0] - s.cx, p[1] - s.cy) <= R);
    }
    // Dairesel boşluk (dilim dahil): merkezindeki r yarıçaplı tam dairenin içindeyse dilim de içindedir
    return Math.hypot(h.cx - s.cx, h.cy - s.cy) + h.r <= R;
}

// Boşlukların sınır kutuları alanla örtüşüyor mu (örtüşmeyenler kesinlikle ayrıktır)
function holesBBoxOverlap(hs) {
    const bb = hs.map(shapeBBox);
    for (let i = 0; i < bb.length; i++) {
        for (let j = i + 1; j < bb.length; j++) {
            if (!(bb[j].x1 >= bb[i].x2 || bb[j].x2 <= bb[i].x1 || bb[j].y1 >= bb[i].y2 || bb[j].y2 <= bb[i].y1)) return true;
        }
    }
    return false;
}

// (katıların birleşimi) ∩ (boşlukların birleşimi) bölgeleri; PolyBool yoksa null
function clippedHoleRegions(solids, hs) {
    if (typeof PolyBool === 'undefined') return null;
    // combine() "combined" nesnesi döndürür: bir sonraki combine'a girmeden önce select* gerekir
    const S = unionSegs(solids.map(s => shapeToPolygonGrid(s, CLIP_SEGMENTS)));
    const H = unionSegs(hs.map(h => shapeToPolygonGrid(h, CLIP_SEGMENTS)));
    return PolyBool.polygon(PolyBool.selectIntersect(PolyBool.combine(S, H))).regions || [];
}

// Kesit özellikleri (enkesit birimlerinde, ızgara çerçevesinde). Ön koşul: katılar birbirini KESMEZ
// (checkIntersectionExists). PolyBool gereken bir boşluk durumunda PolyBool yoksa null döner.
function sectionProperties(rects, circles, holes) {
    const solids0 = [...(rects || []), ...(circles || [])];
    const ZERO = { area: 0, centroidX: 0, centroidY: 0, Ix: 0, Iy: 0, Ixy: 0, xMin: 0, xMax: 0, yMin: 0, yMax: 0 };
    if (solids0.length === 0) return ZERO;

    // Hesap kesit sınır kutusunun MERKEZİNE ötelenmiş çerçevede yapılır: ızgara orijini (≈1000) uzaktayken
    // Ix = ∫y² dA − A·ȳ² çıkarması 10⁻¹¹ bağıl gürültü bırakırdı. Sonuç geri taşınır.
    let bb = null;
    solids0.forEach(s => {
        const b = shapeBBox(s);
        bb = bb ? {
            x1: Math.min(bb.x1, b.x1), x2: Math.max(bb.x2, b.x2),
            y1: Math.min(bb.y1, b.y1), y2: Math.max(bb.y2, b.y2)
        } : b;
    });
    const ox = (bb.x1 + bb.x2) / 2, oy = (bb.y1 + bb.y2) / 2;
    const shift = (s) => (s.cx === undefined
        ? Object.assign({}, s, { x1: s.x1 - ox, x2: s.x2 - ox, y1: s.y1 - oy, y2: s.y2 - oy })
        : Object.assign({}, s, { cx: s.cx - ox, cy: s.cy - oy }));
    const solids = solids0.map(shift);
    let tot = Object.assign({}, ZERO_MOMENTS);
    solids.forEach(s => { tot = addMoments(tot, shapeMoments(s), +1); });

    const hs = (holes || []).map(shift);
    if (hs.length) {
        const simple = hs.every(h => solids.some(s => holeInsideSolid(h, s))) && !holesBBoxOverlap(hs);
        if (simple) {
            hs.forEach(h => { tot = addMoments(tot, shapeMoments(h), -1); });
        } else {
            const regions = clippedHoleRegions(solids, hs);
            if (regions === null) return null;
            regions.forEach(p => { tot = addMoments(tot, polygonMoments(p), -1); });
        }
    }

    const A = tot.A;
    // Eşik: katıyı tümüyle kaplayan boşlukta geriye yuvarlama artığı kadar alan kalabilir
    if (!(A > 1e-9 * (bb.x2 - bb.x1) * (bb.y2 - bb.y1))) return ZERO;
    const cx = tot.mx / A, cy = tot.my / A;
    if (hs.length) bb = materialBounds(solids0, holes);   // boşluk bir kenarı tümüyle kesmiş olabilir
    return {
        area: A,
        centroidX: cx + ox,
        centroidY: cy + oy,
        // Ağırlık merkezine taşıma (paralel eksen teoremi)
        Ix: tot.myy - A * cy * cy,
        Iy: tot.mxx - A * cx * cx,
        Ixy: tot.mxy - A * cx * cy,
        xMin: bb.x1, xMax: bb.x2,
        yMin: bb.y1, yMax: bb.y2
    };
}


// =========================================================================
// KATI ÇAKIŞMASI — KESİN YÜKLEM
// =========================================================================
//
// Kapalı form kesit hesabı katıların kesişmemesine dayanır (örtüşen bölge iki kez sayılırdı;
// eski sayısal yöntem birleşimi bir kez sayıyordu). Eski yüklem örtüşme kutusunu 0.5-2 mm'lik
// adımlarla tarayıp "içeride" nokta arıyordu: adımdan ince bir dilim örtüşme ızgaradan
// kaçabiliyordu. Bu yüzden örtüşme ALANI PolyBool kesişiminden hesaplanır. Daireler içe çizili
// çokgenle temsil edildiği için sapma HOŞGÖRÜLÜ yöndedir (teğet parçalar kesişmiş sayılmaz);
// hata yarıçapın ~%0.03'ü kadardır.
const OVERLAP_SEGMENTS = 128;

// İki parçanın örtüşme alanı; PolyBool yoksa null (çağıran yedek yola düşer)
function shapesOverlapArea(a, b) {
    if (typeof PolyBool === 'undefined') return null;
    const pa = shapeToPolygonGrid(a, OVERLAP_SEGMENTS), pb = shapeToPolygonGrid(b, OVERLAP_SEGMENTS);
    if (!pa || !pb || pa.length < 3 || pb.length < 3) return 0;
    const sa = PolyBool.segments({ regions: [pa], inverted: false });
    const sb = PolyBool.segments({ regions: [pb], inverted: false });
    const inter = PolyBool.selectIntersect(PolyBool.combine(sa, sb));
    const regions = PolyBool.polygon(inter).regions || [];
    let area = 0;
    regions.forEach(r => { area += Math.abs(polygonMoments(r).A); });
    return area;
}

// Örtüşme "gerçek" mi? Eşik yalnız sayısal artığa karşıdır: kenar kenara duran parçalar (alan 0)
// kesişme sayılmaz. true/false; PolyBool yoksa null.
function shapesOverlapExact(a, b) {
    const ov = shapesOverlapArea(a, b);
    if (ov === null) return null;
    const aa = Math.abs(shapeMoments(a).A), ab = Math.abs(shapeMoments(b).A);
    const ref = Math.max(1e-12, Math.min(aa, ab));
    return ov > ref * 1e-9;
}


// =========================================================================
// UÇ NOKTALAR — BOŞLUKLU KESİT DAHİL
// =========================================================================
//
// Doğrusal bir alanın (σ ya da yalnız x, y) uçları malzemenin SINIRINDADIR: köşelerde, yay uçlarında,
// gradyana dik teğet noktalarında ve iki sınırın kesiştiği yerlerde. Eskiden yalnız katıların kendi
// köşelerine bakılıyordu; köşesi boşlukla kesilmiş kesitte σ artık var olmayan köşeden okunuyordu.

const TOUCH_TOL = 1e-7;   // mm

// Şeklin sınırı: doğru parçaları {p, q} ve yaylar {cx, cy, r, a, sweep}
function shapeEdges(s) {
    const loop = pts => pts.map((p, i) => ({ p, q: pts[(i + 1) % pts.length] }));
    if (s.cx === undefined) return loop(rectToPolygon(s));
    const sub = s.subtype || 'full';
    const [a, b] = arcRangeGrid(sub);
    const arc = { cx: s.cx, cy: s.cy, r: s.r, a, sweep: b - a };
    if (sub === 'full') return [arc];
    const at = t => [s.cx + s.r * Math.cos(t), s.cy + s.r * Math.sin(t)];
    return [{ p: [s.cx, s.cy], q: at(a) }, arc, { p: at(b), q: [s.cx, s.cy] }];
}

function onArc(e, theta) {
    const tau = 2 * Math.PI;
    const d = (((theta - e.a) % tau) + tau) % tau;
    return d <= e.sweep + 1e-9 || d >= tau - 1e-9;
}

// İki sınır parçasının kesişimleri. Çakışık doğrular / yaylar boş döner: uçları zaten köşe adayıdır.
function edgeCrossings(e, f) {
    if (e.r !== undefined && f.r === undefined) return edgeCrossings(f, e);
    if (e.r !== undefined) {
        const dx = f.cx - e.cx, dy = f.cy - e.cy, d = Math.hypot(dx, dy);
        if (d < 1e-12 || d > e.r + f.r + TOUCH_TOL || d < Math.abs(e.r - f.r) - TOUCH_TOL) return [];
        const m = (d * d + e.r * e.r - f.r * f.r) / (2 * d);
        const h = Math.sqrt(Math.max(0, e.r * e.r - m * m));
        return [h, -h].map(k => [e.cx + (m * dx - k * dy) / d, e.cy + (m * dy + k * dx) / d])
            .filter(p => onArc(e, Math.atan2(p[1] - e.cy, p[0] - e.cx)) && onArc(f, Math.atan2(p[1] - f.cy, p[0] - f.cx)));
    }
    const ux = e.q[0] - e.p[0], uy = e.q[1] - e.p[1];
    const inUnit = t => t >= -1e-9 && t <= 1 + 1e-9;
    if (f.r === undefined) {
        const vx = f.q[0] - f.p[0], vy = f.q[1] - f.p[1], wx = f.p[0] - e.p[0], wy = f.p[1] - e.p[1];
        const det = ux * vy - uy * vx;
        if (Math.abs(det) < 1e-12) return [];
        const t = (wx * vy - wy * vx) / det, u = (wx * uy - wy * ux) / det;
        return inUnit(t) && inUnit(u) ? [[e.p[0] + t * ux, e.p[1] + t * uy]] : [];
    }
    const wx = e.p[0] - f.cx, wy = e.p[1] - f.cy;
    const A = ux * ux + uy * uy, B = ux * wx + uy * wy, D = B * B - A * (wx * wx + wy * wy - f.r * f.r);
    if (A === 0 || D < -2 * A * f.r * TOUCH_TOL) return [];
    const q = Math.sqrt(Math.max(0, D));
    return [(-B - q) / A, (-B + q) / A].filter(inUnit)
        .map(t => [e.p[0] + t * ux, e.p[1] + t * uy])
        .filter(p => onArc(f, Math.atan2(p[1] - f.cy, p[0] - f.cx)));
}

// Şeklin kendi adayları: köşeler; dairede merkez, yay uçları ve gradyan yönündeki teğet noktaları
function shapeExtremePoints(s, gx, gy) {
    if (s.cx === undefined) {
        return [[s.x1, s.y1], [s.x1, s.y2], [s.x2, s.y1], [s.x2, s.y2]].map(([x, y]) => ({ x, y }));
    }
    const sub = s.subtype || 'full';
    const [a, b] = arcRangeGrid(sub);
    const arc = { a, sweep: b - a };
    const at = t => ({ x: s.cx + s.r * Math.cos(t), y: s.cy + s.r * Math.sin(t) });
    const pts = sub === 'full' ? [] : [{ x: s.cx, y: s.cy }, at(a), at(b)];
    if (Math.hypot(gx, gy) > 1e-10) {
        [Math.atan2(gy, gx), Math.atan2(-gy, -gx)].forEach(t => { if (onArc(arc, t)) pts.push(at(t)); });
    } else if (sub === 'full') {
        pts.push({ x: s.cx, y: s.cy }, at(0), at(Math.PI));   // düzgün gerilme: her nokta aynı
    }
    return pts;
}

// Noktaya malzeme değiyor mu? Çevresindeki küçük bir çemberde katı ama boşluk olmayan bir yön aranır.
// Yönler eksenlere denk gelmez (yarım adım kayık): ızgaraya oturan kenarların üstüne düşülmesin.
const MATERIAL_PROBE_R = 1e-4;    // mm
const MATERIAL_PROBE_DIRS = 180;
function touchesMaterial(p, solids, hs) {
    for (let i = 0; i < MATERIAL_PROBE_DIRS; i++) {
        const t = (i + 0.5) * 2 * Math.PI / MATERIAL_PROBE_DIRS;
        const x = p.x + MATERIAL_PROBE_R * Math.cos(t), y = p.y + MATERIAL_PROBE_R * Math.sin(t);
        if (solids.some(s => isPointInShape(x, y, s)) && !hs.some(h => isPointInShape(x, y, h))) return true;
    }
    return false;
}

// gx·x + gy·y alanının uçlarının bulunabileceği noktalar (ızgara çerçevesinde)
function stressCandidates(solids, hs, gx, gy) {
    const pts = solids.flatMap(s => shapeExtremePoints(s, gx, gy));
    if (!hs || hs.length === 0) return pts;
    hs.forEach(h => pts.push(...shapeExtremePoints(h, gx, gy)));
    const edges = hs.map(shapeEdges), solidEdges = solids.map(shapeEdges);
    const cross = (A, B) => A.forEach(e => B.forEach(f => edgeCrossings(e, f).forEach(([x, y]) => pts.push({ x, y }))));
    edges.forEach((h, i) => {
        solidEdges.forEach(s => cross(h, s));
        edges.slice(i + 1).forEach(k => cross(h, k));
    });
    return pts.filter(p => touchesMaterial(p, solids, hs));
}

// Malzemenin sınır kutusu (boyut çizgileri ve ekrana sığdırma için)
function materialBounds(solids, hs) {
    // (yalnız alanı 0'dan büyük kesitte çağrılır; aday kümesi o zaman boş kalmaz)
    const xs = stressCandidates(solids, hs, 1, 0).map(p => p.x), ys = stressCandidates(solids, hs, 0, 1).map(p => p.y);
    return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) };
}


// =========================================================================
// KESİT TEK PARÇA MI?
// =========================================================================

function onEdge(p, e) {
    if (e.r !== undefined) {
        return Math.abs(Math.hypot(p[0] - e.cx, p[1] - e.cy) - e.r) <= TOUCH_TOL && onArc(e, Math.atan2(p[1] - e.cy, p[0] - e.cx));
    }
    const ux = e.q[0] - e.p[0], uy = e.q[1] - e.p[1], L2 = ux * ux + uy * uy;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - e.p[0]) * ux + (p[1] - e.p[1]) * uy) / L2)) : 0;
    return Math.hypot(p[0] - e.p[0] - t * ux, p[1] - e.p[1] - t * uy) <= TOUCH_TOL;
}

// Kesişmeyen iki katının sınırları ortak nokta taşıyor mu? (çakışık kenarların kesişimi boş döner; onları uçlar yakalar)
function shapesTouch(s1, s2) {
    const E = shapeEdges(s1), F = shapeEdges(s2);
    const ends = L => L.filter(e => e.p).flatMap(e => [e.p, e.q]);
    return E.some(e => F.some(f => edgeCrossings(e, f).length > 0))
        || ends(E).some(p => F.some(f => onEdge(p, f))) || ends(F).some(p => E.some(e => onEdge(p, e)));
}

// Katılar birbirine (dolaylı da olsa) değiyor mu? Değmeyen parçalar gerçekte ayrı ayrı çalışır; uygulama
// onları tek rijit kesit sayar, bu yüzden uyarır. Boşluk kesiti ikiye ayırmışsa o da PolyBool ile bulunur
// (PolyBool yoksa yalnız katılara bakılır).
function isSectionConnected(solids, hs) {
    const seen = new Set(solids.length ? [0] : []);
    const queue = [...seen];
    while (queue.length) {
        const i = queue.pop();
        solids.forEach((s, j) => {
            if (!seen.has(j) && shapesTouch(solids[i], s)) { seen.add(j); queue.push(j); }
        });
    }
    if (seen.size < solids.length) return false;
    if (!hs || hs.length === 0) return true;
    const loops = getUnifiedPolygons(solids, hs);
    if (!loops) return true;
    // Dış çevre sayısı: çift sayıda çevrenin içinde duran her çevre ayrı bir malzeme parçasıdır
    const inside = (p, loop) => {
        let c = false;
        for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
            const a = loop[i], b = loop[j];
            if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
        }
        return c;
    };
    const within = (a, b) => a.filter(p => inside(p, b)).length > a.length / 2;
    return loops.filter((a, i) => loops.filter((b, j) => i !== j && within(a, b)).length % 2 === 0).length <= 1;
}
