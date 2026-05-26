// --- POLYBOOL ENTEGRASYONU ---

/**
 * PolyBool.js kullanarak tüm dolu şekillerin ve boşlukların birleşimini/farkını hesaplar.
 * Sonuç olarak birleştirilmiş polygonları döner.
 */
function getUnifiedPolygons() {
    if (typeof PolyBool === 'undefined') {
        console.error("PolyBool kütüphanesi yüklenemedi!");
        return null;
    }

    let unionSegments = PolyBool.segments({ regions: [], inverted: false });

    // 1. Dolu Şekilleri (Dikdörtgenler ve Daireler) Birleştir (Union)

    // Dikdörtgenler
    if (typeof rectangles !== 'undefined' && rectangles.length > 0) {
        rectangles.forEach(r => {
            const poly = rectToPolygon(r);
            const segs = PolyBool.segments({ regions: [poly], inverted: false });
            unionSegments = PolyBool.combine(unionSegments, segs);
        });
    }

    // Daireler
    if (typeof circles !== 'undefined' && circles.length > 0) {
        circles.forEach(c => {
            const poly = circleToPolygon(c);
            const segs = PolyBool.segments({ regions: [poly], inverted: false });
            unionSegments = PolyBool.combine(unionSegments, segs);
        });
    }

    // 2. Delikleri Çıkar (Difference)
    if (typeof holes !== 'undefined' && holes.length > 0) {
        holes.forEach(h => {
            let poly;
            if (h.type === 'rect') {
                poly = rectToPolygon(h);
            } else {
                poly = circleToPolygon(h);
            }
            const segs = PolyBool.segments({ regions: [poly], inverted: false });
            // Difference: Union - Hole
            // PolyBool.selectDifference(combined, segments2)
            // Ama önce formatı dönüştürmek gerekebilir. PolyBool api'si biraz farklı çalışıyor.
            // combine işlemi segments döndürür.
            unionSegments = PolyBool.selectDifference(unionSegments, segs);
        });
    }

    // Sonucu polygon regions'a çevir
    const result = PolyBool.polygon(unionSegments);
    return result.regions;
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
