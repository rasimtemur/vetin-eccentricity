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
    if (!(A > 0)) return ZERO;
    const cx = tot.mx / A, cy = tot.my / A;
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
