// --- SCRIPT.JS : HESAP VE ÇİZİM MANTIĞI ---

// === CANVAS VE DOM ELEMENTLERİ ===
const canvas = document.getElementById('mainCanvas');
let ctx = canvas.getContext('2d');

// Girdiler
const inputs = {
    tbMoment: document.getElementById('tbMoment'),
    tbMomentAngle: document.getElementById('tbMomentAngle'),
    trackBarMomentAngle: document.getElementById('trackBarMomentAngle'),
    tbMomentX: document.getElementById('tbMomentX'),
    tbMomentY: document.getElementById('tbMomentY'),
    tbForce: document.getElementById('tbForce'),
    tbRotationAngle: document.getElementById('tbRotationAngle'),
    trackBarRotationAngle: document.getElementById('trackBarRotationAngle'),
    // Sağ panel moment girişleri
    tbMomentRight: document.getElementById('tbMomentRight'),
    tbMomentAngleRight: document.getElementById('tbMomentAngleRight'),
    trackBarMomentAngleRight: document.getElementById('trackBarMomentAngleRight'),
    tbMomentXRight: document.getElementById('tbMomentXRight'),
    tbMomentYRight: document.getElementById('tbMomentYRight'),
    // Modal moment girişleri
    modalMoment: document.getElementById('modalMoment'),
    modalMomentAngle: document.getElementById('modalMomentAngle'),
    modalMomentX: document.getElementById('modalMomentX'),
    modalMomentY: document.getElementById('modalMomentY'),
    // Eğilme modunda sağ panel moment girişleri
    tbMomentEgilme: document.getElementById('tbMomentEgilme'),
    tbMomentAngleEgilme: document.getElementById('tbMomentAngleEgilme'),
    trackBarMomentAngleEgilme: document.getElementById('trackBarMomentAngleEgilme'),
    tbMomentXEgilme: document.getElementById('tbMomentXEgilme'),
    tbMomentYEgilme: document.getElementById('tbMomentYEgilme'),
    // Point force popup input
    tbPointForceValue: document.getElementById('tbPointForceValue')
};

// Çıktılar
const outputs = {
    valIx: document.getElementById('valIx'),
    valIy: document.getElementById('valIy'),
    valIxy: document.getElementById('valIxy'),
    valI1: document.getElementById('valI1'),
    valI2: document.getElementById('valI2'),
    valPhi: document.getElementById('valPhi'),
    valArea: document.getElementById('valArea'),
    valExL: document.getElementById('valExL'),
    valExR: document.getElementById('valExR'),
    valEyT: document.getElementById('valEyT'),
    valEyB: document.getElementById('valEyB'),
    valSigmaMax: document.getElementById('valSigmaMax'),
    valSigmaMin: document.getElementById('valSigmaMin'),
    valNeutralPhi: document.getElementById('valNeutralPhi'),
    valNeutralXt: document.getElementById('valNeutralXt'),
    valNeutralYt: document.getElementById('valNeutralYt'),
    valResM: document.getElementById('valResM'),
    valResPhiM: document.getElementById('valResPhiM'),
    valResMx: document.getElementById('valResMx'),
    valResMy: document.getElementById('valResMy'),
    boxMomentResults: document.getElementById('momentResultsBox'),
    valIxRot: document.getElementById('valIxRot'),
    valIyRot: document.getElementById('valIyRot'),
    valIxyRot: document.getElementById('valIxyRot'),
    boxRotatedResults: document.getElementById('rotatedResultsBox'),
    boxBendingMomentInput: document.getElementById('bendingMomentInputBox'),
    appliedMomentSection: document.getElementById('appliedMomentSection')
};

// Kontroller
const controls = {
    cbAxes: document.getElementById('cbAxes'),
    cbPrincipalAxes: document.getElementById('cbPrincipalAxes'),
    cbNeutralAxis: document.getElementById('cbNeutralAxis'),
    cbStress: document.getElementById('cbStress'),
    cbStressMap: document.getElementById('cbStressMap'),
    cbForceVector: document.getElementById('cbForceVector'),
    cbPartBorders: document.getElementById('cbPartBorders'),
    cbDimensions: document.getElementById('cbDimensions'),
    cbGeometricCenter: document.getElementById('cbGeometricCenter'),
    cbElementCenters: document.getElementById('cbElementCenters'),
    cbMomentComponents: document.getElementById('cbMomentComponents'),
    cb3DView: document.getElementById('cb3DView'),
    cbMohrCircle: document.getElementById('cbMohrCircle'),
    cbSnapLoads: document.getElementById('cbSnapLoads')
};

// Listeler
const listRectangles = document.getElementById('listRectangles');
const listPoints = document.getElementById('listPoints');

// Status label
const statusLabel = document.getElementById('statusLabel');
const dimensionLabel = document.getElementById('dimensionLabel');

// === GLOBAL DEĞİŞKENLER ===
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

// Hesap modu: 'dismerkezlik' (bu sayfa sadece dış merkezlik modundadır)
const calcMode = 'dismerkezlik';

// Tuvaldeki noktasal kuvvet ve moment vektörü renkleri; açılış kartları da aynısını
// kullanır ki kart, model yüklendiğinde tuvalde görüneni göstersin.
// Kuvvet noktası kırmızıdır (VB'deki gibi): eskiden kesit kenarıyla aynı
// mavi-yeşil tondaydı (#4E94B1) ve kesitin üstünde seçilmiyordu. Seçili nokta daha koyu kırmızıdır (#C0392B).
const POINT_LOAD_COLOR = '#E13838';
// "Kuvveti ızgaraya yapıştır" kapalıyken kuvvet noktası bu adıma yuvarlanır (mm): serbest konum, ama dosyada ve
// panelde 15 basamaklı kayan nokta artığı kalmaz
const FREE_LOAD_STEP = 0.1;
const MOMENT_VECTOR_COLOR = '#F27179';

// Seçili eleman (liste üzerinden)
let selectedElement = null; // { type: 'rectangle' | 'point' | 'circle', index: number }
let hoverElement = null;    // { type: 'rectangle' | 'point' | 'circle', index: number }
let pointPreview = null;    // Kuvvet aracında imlecin altındaki (yapışmış) yerleştirme noktası (ızgara)

// Daireler dizisi
let circles = []; // [{cx, cy, r}, ...]

// Delikler dizisi (Negatif alanlar)
let holes = []; // [{type: 'rect'|'circle', ...params}]

// Seçim/resize parametreleri
const HANDLE_SIZE = 8; // px
const DELETE_HANDLE_SIZE = 16;
let deleteButtonBounds = null; // {x, y, w, h} screen coords

let isResizing = false;
let currentDraftSubtype = null; // Stores dynamic subtype during drawing
let activeHandle = null; // 'tl','tr','bl','br'
let isMoving = false;
let moveStart = { x: 0, y: 0 }; // grid coords
let dragStartObjectPos = null; // Shift axis locking
let dragStartMousePos = null; // Shift axis locking
let editMode = false;

function getCursorForHandle(handleKey) {
    switch (handleKey) {
        case 'tl':
            return 'nesw-resize';
        case 'br':
            return 'nesw-resize';
        case 'tr':
            return 'nwse-resize';
        case 'bl':
            return 'nwse-resize';
        case 'tm':
        case 'bm':
            return 'ns-resize';
        case 'ml':
        case 'mr':
            return 'ew-resize';
        case 'body':
            return 'move';
        default:
            return editMode ? 'default' : 'grab';
    }
}

// Çizim aracı: 'rectangle', 'point', 'move'
let currentTool = 'rectangle';

// Eleman dizileri
let rectangles = []; // [{x1, y1, x2, y2}, ...]
let points = [];     // [{x, y, force}, ...]

// Izgara ayarları
let gridSpacing = 10;
const WORLD_SIZE_X = 2000;
const WORLD_SIZE_Y = 2000;

// Görünüm ayarları
let viewState = {
    zoom: 2.0,   // Mutlak ölçek (birim başına piksel)
    panX: 0,
    panY: 0,
    minZoom: 0.01,
    maxZoom: 200.0
};

// Başlangıç görünüm ayarlarını saklamak için
let initialViewState = null;

// Çizim durumu
let isDrawing = false;
let drawStart = { x: 0, y: 0 };
let drawEnd = { x: 0, y: 0 };
let isPanning = false;
let panStart = { x: 0, y: 0 };

// Hesaplanan değerler
let calc = {
    // Geometrik
    area: 0,
    centroidX: 0,
    centroidY: 0,

    // Atalet momentleri
    Ix: 0,
    Iy: 0,
    Ixy: 0,
    I1: 0,
    I2: 0,
    phi: 0, // Asal eksen açısı (derece)

    // Kesit sınırları
    xMin: 0, xMax: 0,
    yMin: 0, yMax: 0,

    // Eğilme/Dış merkezlik
    moment: 0,
    momentAngle: 0, // Derece
    momentX: 0,
    momentY: 0,

    // Gerilme
    sigmaMax: 0,
    Gx: 0, Gy: 0,
    sigmaMin: 0,

    // Tarafsız eksen
    neutralPhi: 0, // Derece
    neutralXt: 0,
    neutralYt: 0,

    // Kuvvetler (Dış merkezlik)
    totalForce: 0,

    // Eksen Dönüştürme
    rotationAngle: 0,
    IxRot: 0,
    IyRot: 0,
    IxyRot: 0
};

// === KALICI TERCİHLER ===
// localStorage'a erişimin KENDİSİ istisna atabilir (gizli sekme, gömülü webview,
// site verisi kapalı tarayıcı). Tema okuması init()'in ilk işi olduğundan korumasız
// bir okuma uygulamanın hiç açılmamasına yol açar; bütün erişim buradan geçer.
const THEME_KEY = 'theme';
// Dil anahtarı vetin uygulamaları arasında ORTAKTIR (aynı kaynakta yayınlanırlar): birinde seçilen dil
// öbürüne geçince korunsun; ana sayfa, beam, planestress ve planestrain de aynı anahtarı kullanır.
// (Açılış ekranı anahtarı ise bilerek projeye özeldir; bkz. STARTUP_HIDE_KEY.)
const LANG_KEY = 'selectedLanguage';
// Bu uygulamanın eski sürümü dili burada saklıyordu; yalnız geri uyum için OKUNUR, yazılmaz.
const LEGACY_LANG_KEY = 'vetinLanguage';
// Ortak anahtarda Çince 'cn' diye saklanır (ana sayfa, beam, planestress, planestrain ve atlas böyle
// adlandırır); bu uygulamanın sözlüğünde 'zh'.
const toSharedLang = (lang) => (lang === 'zh' ? 'cn' : lang);
const fromSharedLang = (lang) => (lang === 'cn' ? 'zh' : lang);

function prefGet(key, fallback = null) {
    try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v;
    } catch (e) {
        return fallback;
    }
}

function prefSet(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        // Tercih saklanamıyorsa yalnız bu oturumda geçerli kalır
    }
}

// === TEMA YÖNETİMİ ===
function updateThemeSubmenuActive() {
    // Depodan değil sayfadan okunur: depo kapalıysa da seçili tema doğru işaretlensin
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    ['light', 'dark', 'blueprint'].forEach(t => {
        const btn = document.getElementById('submenu-theme-' + t);
        if (btn) btn.classList.toggle('active', t === currentTheme);
    });
}

// Kayıtlı tema yokken işletim sisteminin tercihi izlenir (ana sayfa, beam ve atlas da böyle yapar).
function systemTheme() {
    try {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (e) {
        return 'light';
    }
}

function initTheme() {
    // Sistemden türetilen tema kaydedilmez: yalnız kullanıcının bilinçli seçimi kalıcı olur. Kaydedilseydi
    // ilk ziyaret 'light'ı depoya yazar, ana sayfanın ve öteki uygulamaların sistem tercihini ezerdi.
    setTheme(prefGet(THEME_KEY) || systemTheme(), false, false);

    const settingsMenuBtn = document.getElementById('settings-menu-toggle-left');
    const settingsMenu = document.getElementById('settingsMenuLeft');
    if (settingsMenuBtn && settingsMenu) {
        settingsMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            settingsMenu.classList.toggle('show');
            // stopPropagation belge dinleyicisini atladığından uygulama menüsü elle kapanır
            document.getElementById('appSwitcherMenu')?.classList.remove('show');
            document.getElementById('btnAppSwitcher')?.setAttribute('aria-expanded', 'false');
            document.getElementById('left-panel')?.classList.remove('app-menu-open');
        });
        document.addEventListener('click', (e) => {
            if (!settingsMenu.contains(e.target) && e.target !== settingsMenuBtn) {
                settingsMenu.classList.remove('show');
            }
        });
    }

    document.getElementById('submenu-theme-light')?.addEventListener('click', () => {
        if (settingsMenu) settingsMenu.classList.remove('show');
        setTheme('light');
    });
    document.getElementById('submenu-theme-dark')?.addEventListener('click', () => {
        if (settingsMenu) settingsMenu.classList.remove('show');
        setTheme('dark');
    });
    document.getElementById('submenu-theme-blueprint')?.addEventListener('click', () => {
        if (settingsMenu) settingsMenu.classList.remove('show');
        setTheme('blueprint');
    });

    const settingsAboutBtn = document.getElementById('settings-about-left');
    if (settingsAboutBtn) {
        settingsAboutBtn.addEventListener('click', () => {
            if (settingsMenu) settingsMenu.classList.remove('show');
            showAboutModal();
        });
    }

    updateThemeSubmenuActive();
}

// vetin uygulamaları arası geçiş menüsü (logonun yanındaki 3×3 simge).
// Kutucuklar düz bağlantıdır; burada yalnız aç/kapa ve klavye erişimi var.
function initAppSwitcher() {
    const btn = document.getElementById('btnAppSwitcher');
    const menu = document.getElementById('appSwitcherMenu');
    if (!btn || !menu) return;
    const setOpen = (open) => {
        menu.classList.toggle('show', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        // Menü tuvalin üstüne taşar; sol panelin yığın düzeyi araç çubuğunun altında kalıyordu
        document.getElementById('left-panel')?.classList.toggle('app-menu-open', open);
    };
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = !menu.classList.contains('show');
        setOpen(open);
        if (open) document.getElementById('settingsMenuLeft')?.classList.remove('show');
    });
    document.addEventListener('click', (e) => {
        if (menu.classList.contains('show') && !menu.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menu.classList.contains('show')) {
            setOpen(false);
            btn.focus();
        }
    });
}

function setTheme(theme, shouldRedraw = true, persist = true) {
    document.documentElement.setAttribute('data-theme', theme);
    if (persist) prefSet(THEME_KEY, theme);
    updateThemeSubmenuActive();

    if (shouldRedraw) {
        setTimeout(() => {
            if (typeof draw === 'function') draw();
            if (typeof window.update3DVisualization === 'function') window.update3DVisualization();
            if (typeof window.update3DTheme === 'function') window.update3DTheme();
            // Kart görselleri tuval paletinden üretilir: tema değişti, yenile
            if (isStartupModalOpen()) renderStartupPresets();
        }, 0);
    }
}

function showAboutModal() {
    const lang = (typeof currentLanguage !== 'undefined' && currentLanguage) || 'tr';
    const tr = (typeof translations !== 'undefined' && translations[lang]) || (typeof translations !== 'undefined' && translations['tr']) || {};
    const title    = tr.aboutTitle    || 'Hakkında';
    const tagline  = tr.aboutTagline  || 'KESİT ÖZELLİKLERİ HESABI';
    const version  = tr.aboutVersion  || 'v1.0 · MIT Lisansı';
    const content  = tr.aboutContent  || '';
    const content2 = tr.aboutContent2 || 'Vetin ekosistemindeki diğer akademik çözümlere şu adresten ulaşabilirsiniz:';
    const closeText = tr.aboutClose   || 'Tamam';

    let backdrop = document.getElementById('about-modal-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'about-modal-backdrop';
        backdrop.className = 'ps-about-modal-backdrop';
        document.body.appendChild(backdrop);
    }
    backdrop.innerHTML = `
        <div class="ps-about-modal" role="dialog" aria-modal="true">
            <div class="ps-about-modal-grid">
                <div class="ps-about-modal-left">
                    <div class="ps-about-modal-left-content">
                        <img src="logo.svg" alt="Vetin" class="ps-about-logo">
                        <div class="ps-about-modal-tagline">${tagline}</div>
                        <div class="ps-about-modal-version">${version}</div>
                    </div>
                    <a href="http://www.iuc.edu.tr" target="_blank" rel="noopener noreferrer" class="ps-about-iuc-link">
                        <img src="IUC.svg" alt="IUC" class="ps-about-iuc-logo">
                    </a>
                </div>
                <div class="ps-about-modal-right">
                    <h2>${title}</h2>
                    <div class="ps-about-modal-body">
                        <p>${content}</p>
                        <p><span>${content2}</span> <a href="https://www.rasimtemur.com/vetin/" target="_blank" rel="noopener noreferrer">rasimtemur.com/vetin</a></p>
                    </div>
                    <div class="ps-about-modal-footer">
                        <button id="ps-about-modal-close">${closeText}</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    backdrop.classList.add('show');
    document.getElementById('ps-about-modal-close').addEventListener('click', () => backdrop.classList.remove('show'));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.classList.remove('show'); });
}

// === CANVAS RENK YÖNETİMİ ===
function getCanvasColors() {
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    const isDark = theme === 'dark' || theme === 'blueprint';

    if (isDark) {
        return {
            // Grid colors
            gridLine: theme === 'blueprint' ? '#1a3a6a' : '#1E293B',
            gridLineMajor: '#2A3A4F',
            // Background
            background: '#0F1419',
            // Section fill and stroke
            sectionFill: '#1E3A5F',
            sectionStroke: '#3B82F6',
            // Preview colors
            previewFill: 'rgba(30, 58, 95, 0.5)',
            previewStroke: '#3B82F6',
            previewCutFill: 'rgba(255, 0, 0, 0.3)',
            previewCutStroke: '#FF4444',
            // Text color
            textColor: '#F0F0F0'
        };
    } else {
        return {
            // Grid colors
            gridLine: '#e8e8e8',
            gridLineMajor: '#c8c8c8',
            // Background
            background: '#FFFFFF',
            // Section fill and stroke
            sectionFill: '#D4E5EE',
            sectionStroke: '#4E94B1',
            // Preview colors
            previewFill: 'rgba(212, 229, 238, 0.5)',
            previewStroke: '#4E94B1',
            previewCutFill: 'rgba(255, 0, 0, 0.2)',
            previewCutStroke: '#ff0000',
            // Text color
            textColor: '#000000'
        };
    }
}

// === BAŞLATMA ===
function init() {
    initTheme();
    initAppSwitcher();

    // Bu sayfa sadece Dış Merkezlik modundadır
    {
        const modeTitle = "vetin : Dış Merkezlik";
        const manifestFile = "./manifest.json";

        document.title = modeTitle;
        const manifestLink = document.getElementById('pwa-manifest');
        if (manifestLink) manifestLink.setAttribute('href', manifestFile);

        // Hide the Mode Selection Panel
        const modeSelector = document.querySelector('.mode-selector');
        if (modeSelector) {
            const panelSection = modeSelector.closest('.panel-section');
            if (panelSection) panelSection.style.display = 'none';
        }

        // Alt bilgideki ad (data-i18n="footerTitle") sözlükten gelir ve dil değişince çevrilir;
        // eskiden burada Türkçe sabitle ezilip her dilde Türkçe kalıyordu.
    }

    setupEventListeners();
    initStressScale();
    initLanguage();   // dil düğmeleri (ve ek dil menüsü) setupEventListeners'ta kurulur

    // Başlangıç görünüm ayarlarını kaydet
    initialViewState = { ...viewState };
    
    // Uygulama başlangıcında 3B görünüm durumunu kontrol et
    if (controls.cb3DView && controls.cb3DView.checked) {
        const middleArea = document.getElementById('middle-area');
        if (middleArea) middleArea.classList.add('view-3d-active');
        document.body.classList.add('view-3d-active');
        if (typeof init3D === 'function') init3D();
    }

    updateMode();
    initPanelResizer();
    
    // Uygulama başlangıcında dikdörtgen kesit seçili olsun
    setTool('rectangle');
    
    // Grid aralığını başlat
    const tbGridSize = document.getElementById('tbGridSize');
    if (tbGridSize) {
        const val = parseFloat(tbGridSize.value);
        if (val > 0) gridSpacing = val;
    }

    // Boyutları hesapla ve çiz. Açılış ekranı tuval ÖLÇÜLDÜKTEN sonra kurulur:
    // hazır model seçilince fitToScreen() doğru canvas boyutuyla çalışsın.
    setTimeout(() => {
        resizeCanvas();
        updateAll();
        initStartupModal();
    }, 50);
}

// Seçilen dili kaydeder ve açılışta kayıtlı dili geri yükler. Dil her yoldan (panel düğmeleri, ek dil menüsü,
// açılış ekranı) setLanguage → 'languageChanged' ile değiştiğinden kayıt tek yerden yapılır.
function initLanguage() {
    window.addEventListener('languageChanged', (e) => {
        if (e && e.detail && e.detail.language) prefSet(LANG_KEY, toSharedLang(e.detail.language));
    });

    // Ortak anahtar önce, eski anahtar sonra. Bu uygulamanın sözlüğünde olmayan bir dil (başka bir
    // uygulamanın 33 dilinden biri) atlanır.
    const saved = [prefGet(LANG_KEY), prefGet(LEGACY_LANG_KEY)].map(fromSharedLang).find(l => l && Object.prototype.hasOwnProperty.call(translations, l));   // çıplak translations[l] 'constructor' gibi prototip adlarını geçerli sayardı
    if (!saved || saved === currentLanguage) return;
    // Düğmeye tıklamak hem dili değiştirir hem etkin dil işaretini (ve ek dil menüsünü) günceller
    const btn = document.querySelector(`.language-switcher button[data-lang="${saved}"], #moreLangsDropdown button[data-lang="${saved}"]`);
    if (btn) btn.click(); else setLanguage(saved);
}

function resizeCanvas() {
    const wrapper = document.getElementById('canvas-content-wrapper');
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();

    // Kapsayıcı çökmüşse (0 boyut: gizli sekme, çok dar düzen) 0 boyutlu tuvale çizilmez: drawPart'taki
    // drawImage "width or height of 0" hatası verirdi. Tuval son geçerli boyutunda kalır.
    if (!(rect.width >= 1 && rect.height >= 1)) return;

    // Mutlak ölçek kullandığımız için ekran boyutu değiştiğinde
    // zoom değerini (pixels/unit) değiştirmemize gerek yok.
    canvas.width = rect.width;
    canvas.height = rect.height;

    constrainView();
    draw();
}

// === EVENT LİSTENERLARI ===
function setupEventListeners() {
    // Canvas boyut değişikliği
    window.addEventListener('resize', resizeCanvas);

    // Dil seçimi
    document.querySelectorAll('.language-switcher button[data-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
            const lang = btn.getAttribute('data-lang');
            setLanguage(lang);

            // Aktif butonu güncelle
            document.querySelectorAll('.language-switcher button[data-lang], .more-langs-dropdown button[data-lang]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Dropdown'dan seçilmişse kapat
            const dd = document.getElementById('moreLangsDropdown');
            if (dd) dd.style.display = 'none';
        });
    });

    // Ek dil dropdown - document.body'e ekle (stacking context sorunundan kaçınmak için)
    const moreLangs = [
        'es','it','pt','fa','hi','ne','hy','el','ro','id',
        'tl','ja','ko','ru','ar','bn','fr','my','th','uz',
        'dz','tg','ky','bg','he','sl','sq','ka','ur'
    ];
    const dropdown = document.createElement('div');
    dropdown.id = 'moreLangsDropdown';
    dropdown.className = 'more-langs-dropdown';
    dropdown.style.display = 'none';
    moreLangs.forEach(lang => {
        const btn = document.createElement('button');
        btn.setAttribute('data-lang', lang);
        btn.textContent = lang.toUpperCase();
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            setLanguage(lang);
            document.querySelectorAll('.language-switcher button[data-lang]').forEach(b => b.classList.remove('active'));
            dropdown.querySelectorAll('button[data-lang]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            dropdown.style.display = 'none';
        });
        dropdown.appendChild(btn);
    });
    document.body.appendChild(dropdown);

    const btnMore = document.getElementById('btnMoreLanguages');
    btnMore.addEventListener('click', (e) => {
        e.stopPropagation();
        if (dropdown.style.display === 'none') {
            dropdown.style.display = 'grid';
            const rect = btnMore.getBoundingClientRect();
            const ddRect = dropdown.getBoundingClientRect();
            dropdown.style.left = Math.max(4, rect.right - ddRect.width) + 'px';
            dropdown.style.top = (rect.top - ddRect.height - 6) + 'px';
        } else {
            dropdown.style.display = 'none';
        }
    });

    document.addEventListener('click', () => {
        dropdown.style.display = 'none';
    });

    // Araç seçimi
    document.getElementById('btnRectangle').addEventListener('click', () => setTool('rectangle'));
    // document.getElementById('btnCut').addEventListener('click', () => setTool('cut')); // Removed
    document.getElementById('btnCircle').addEventListener('click', () => setTool('circle'));
    document.getElementById('btnHalfCircle').addEventListener('click', () => setTool('halfCircle'));
    document.getElementById('btnQuarterCircle').addEventListener('click', () => setTool('quarterCircle'));
    
    // Noktasal kuvvet butonu (dış merkezlik modu için)
    const btnPoint = document.getElementById('btnPoint');
    if (btnPoint) {
        btnPoint.addEventListener('click', () => setTool('point'));
    }

    // Eğilme momenti butonu - Modal açar
    const btnBendingMoment = document.getElementById('btnBendingMoment');
    const addMomentModal = document.getElementById('addMomentModal');
    if (btnBendingMoment) {
        btnBendingMoment.addEventListener('click', () => {
            // Aracı değiştir (bu sayede point force popup kapanır ve buton aktifleşir)
            setTool('bendingMoment');
            
            if (addMomentModal) {
                // Eğer mevcut moment 0 ise varsayılan olarak 1.0 kNm göster, değilse mevcut değeri dolsun
                const currentM = parseFloat(inputs.tbMoment.value) || 0;
                if (currentM <= 0) {
                    inputs.modalMoment.value = "1.00";
                    inputs.modalMomentAngle.value = "0.0";
                    inputs.modalMomentX.value = "1.00";
                    inputs.modalMomentY.value = "0.00";
                } else {
                    inputs.modalMoment.value = inputs.tbMoment.value;
                    inputs.modalMomentAngle.value = inputs.tbMomentAngle.value;
                    inputs.modalMomentX.value = inputs.tbMomentX.value;
                    inputs.modalMomentY.value = inputs.tbMomentY.value;
                }
                addMomentModal.style.display = 'flex';
            }
        });
    }

    // Modal Butonları
    const btnModalMomentAdd = document.getElementById('btnModalMomentAdd');
    const btnModalMomentCancel = document.getElementById('btnModalMomentCancel');

    if (btnModalMomentAdd) {
        btnModalMomentAdd.addEventListener('click', () => {
            inputs.tbMoment.value = inputs.modalMoment.value;
            inputs.tbMomentAngle.value = inputs.modalMomentAngle.value;
            inputs.trackBarMomentAngle.value = inputs.modalMomentAngle.value;
            inputs.tbMomentX.value = inputs.modalMomentX.value;
            inputs.tbMomentY.value = inputs.modalMomentY.value;
            
            hesapla();
            draw();
            if (addMomentModal) addMomentModal.style.display = 'none';
        });
    }

    if (btnModalMomentCancel) {
        btnModalMomentCancel.addEventListener('click', () => {
            if (addMomentModal) addMomentModal.style.display = 'none';
        });
    }

    if (addMomentModal) {
        addMomentModal.onclick = (e) => {
            if (e.target === addMomentModal) addMomentModal.style.display = 'none';
        };
    }

    // Modal İçi Senkronizasyon
    const syncModalFromPolar = () => {
        const m = parseFloat(inputs.modalMoment.value) || 0;
        const angle = parseFloat(inputs.modalMomentAngle.value) || 0;
        const mx = m * Math.cos(angle * DEG2RAD);
        const my = m * Math.sin(angle * DEG2RAD);
        inputs.modalMomentX.value = mx.toFixed(2);
        inputs.modalMomentY.value = my.toFixed(2);
    };

    const syncModalFromComponents = () => {
        const mx = parseFloat(inputs.modalMomentX.value) || 0;
        const my = parseFloat(inputs.modalMomentY.value) || 0;
        const m = Math.sqrt(mx * mx + my * my);
        let angle = Math.atan2(my, mx) * RAD2DEG;
        if (angle < 0) angle += 360;
        inputs.modalMoment.value = m.toFixed(2);
        inputs.modalMomentAngle.value = angle.toFixed(1);
    };

    if (inputs.modalMoment) inputs.modalMoment.addEventListener('input', syncModalFromPolar);
    if (inputs.modalMomentAngle) inputs.modalMomentAngle.addEventListener('input', syncModalFromPolar);
    if (inputs.modalMomentX) inputs.modalMomentX.addEventListener('input', syncModalFromComponents);
    if (inputs.modalMomentY) inputs.modalMomentY.addEventListener('input', syncModalFromComponents);

    // Zoom butonları
    document.getElementById('btnZoomIn').addEventListener('click', () => applyZoom(1.2));
    document.getElementById('btnZoomOut').addEventListener('click', () => applyZoom(1 / 1.2));
    document.getElementById('btnResetView').addEventListener('click', fitToScreen);
    
    // File Action Buttons (Side Panel)
    const btnSideOpen = document.getElementById('btnSideOpen');
    const btnSideSave = document.getElementById('btnSideSave');
    if (btnSideOpen) btnSideOpen.addEventListener('click', openProject);
    if (btnSideSave) btnSideSave.addEventListener('click', saveProject);

    
    document.getElementById('fileInput').addEventListener('change', handleFileSelect);
    // Clear All with Custom Modal
    const modalConfirm = document.getElementById('confirmModal');
    const btnConfirmYes = document.getElementById('btnConfirmYes');
    const btnConfirmNo = document.getElementById('btnConfirmNo');
    
    // Pan Button Logic
    const btnPan = document.getElementById('btnPan');
    if (btnPan) {
        btnPan.addEventListener('click', () => setTool('pan'));
    }

    document.getElementById('btnClearAll').addEventListener('click', () => {
        if (modalConfirm) modalConfirm.style.display = 'flex';
    });

    if (btnConfirmYes) {
        btnConfirmYes.onclick = () => {
            clearAll();
            if (modalConfirm) modalConfirm.style.display = 'none';
        };
    }

    if (btnConfirmNo) {
        btnConfirmNo.onclick = () => {
            if (modalConfirm) modalConfirm.style.display = 'none';
        };
    }

    if (modalConfirm) {
        modalConfirm.onclick = (e) => {
            if (e.target === modalConfirm) modalConfirm.style.display = 'none';
        };
    }
    
    // SVG Export
    const btnExportSVG = document.getElementById('btnExportSVG');
    if (btnExportSVG) {
        btnExportSVG.addEventListener('click', exportToSVG);
    }


    // Drag and Drop (Open Project)
    canvas.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        canvas.style.borderColor = 'var(--fluent-accent-fill-rest)';
    });
    canvas.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        canvas.style.borderColor = 'var(--fluent-stroke-color-default)';
    });
    canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        canvas.style.borderColor = 'var(--fluent-stroke-color-default)';
        
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileSelect({ target: { files: e.dataTransfer.files } });
        }
    });

    // Edit mode toggle
    document.getElementById('btnEditMode').addEventListener('click', () => {
        editMode = !editMode;
        if (!editMode) {
            clearElementSelection();
            setTool('rectangle');
        } else {
            setTool('move');
        }
        draw();
    });

    // Liste temizleme
    const btnClearRect = document.getElementById('btnClearRect');
    if (btnClearRect) {
        btnClearRect.addEventListener('click', () => {
            rectangles = [];
            updateRectangleList();
            clearElementSelection();
            hesapla();
            draw();
        });
    }

    const btnClearPoints = document.getElementById('btnClearPoints');
    if (btnClearPoints) {
        btnClearPoints.addEventListener('click', () => {
            points = [];
            circles = [];
            holes = []; // Delikleri de temizle
            updatePointList();
            clearElementSelection();
            hesapla();
            draw();
        });
    }

    // Liste silme (Delete tuşu) ve Seçim
    if (listRectangles) {
        listRectangles.addEventListener('keydown', (e) => {
            if (e.key === 'Delete' && listRectangles.selectedIndex >= 0) {
                rectangles.splice(listRectangles.selectedIndex, 1);
                updateRectangleList();
                clearElementSelection();
                hesapla();
                draw();
            }
        });
        listRectangles.addEventListener('change', () => {
            if (listRectangles.selectedIndex >= 0) {
                selectElement('rectangle', listRectangles.selectedIndex);
            }
        });
    }

    if (listPoints) {
        listPoints.addEventListener('keydown', (e) => {
            if (e.key === 'Delete' && listPoints.selectedIndex >= 0) {
                points.splice(listPoints.selectedIndex, 1);
                updatePointList();
                clearElementSelection();
                hesapla();
                draw();
            }
        });
        listPoints.addEventListener('change', () => {
            if (listPoints.selectedIndex >= 0) {
                selectElement('point', listPoints.selectedIndex);
            }
        });
    }


    // Liste dışına tıklandığında seçimleri temizle
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.element-list') && !editMode) {
            clearElementSelection();
        }
    });

    // Tuşlar
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Delete' && selectedElement) {
            if (selectedElement.type === 'rectangle') {
                rectangles.splice(selectedElement.index, 1);
                updateRectangleList();
            } else if (selectedElement.type === 'point') {
                points.splice(selectedElement.index, 1);
                updatePointList();
            } else if (selectedElement.type === 'circle') {
                circles.splice(selectedElement.index, 1);
            } else if (selectedElement.type === 'hole') {
                holes.splice(selectedElement.index, 1);
            }
            updateRectangleList(); // Belki gerek yok ama garanti olsun
            clearElementSelection();
            hesapla();
            draw();
        }
    });


    // Moment girişleri
    inputs.tbMoment.addEventListener('input', () => {
        hesapla();
        draw();
    });
    inputs.tbMomentAngle.addEventListener('input', () => {
        inputs.trackBarMomentAngle.value = inputs.tbMomentAngle.value;
        hesapla();
        draw();
    });
    inputs.trackBarMomentAngle.addEventListener('input', () => {
        inputs.tbMomentAngle.value = inputs.trackBarMomentAngle.value;
        hesapla();
        draw();
    });

    const updateMomentFromComponents = () => {
        const mx = parseFloat(inputs.tbMomentX.value) || 0;
        const my = parseFloat(inputs.tbMomentY.value) || 0;
        
        const m = Math.sqrt(mx*mx + my*my);
        let angle = Math.atan2(my, mx) * RAD2DEG;
        if (angle < 0) angle += 360;
        
        inputs.tbMoment.value = m.toFixed(2);
        inputs.tbMomentAngle.value = angle.toFixed(1);
        inputs.trackBarMomentAngle.value = angle;
        
        hesapla();
        draw();
    };

    if (inputs.tbMomentX) inputs.tbMomentX.addEventListener('input', updateMomentFromComponents);
    if (inputs.tbMomentY) inputs.tbMomentY.addEventListener('input', updateMomentFromComponents);

    // Sağ panel moment girişleri senkronizasyonu
    if (inputs.tbMomentRight) {
        inputs.tbMomentRight.addEventListener('input', () => {
            inputs.tbMoment.value = inputs.tbMomentRight.value;
            hesapla();
            draw();
        });
    }
    if (inputs.tbMomentAngleRight) {
        inputs.tbMomentAngleRight.addEventListener('input', () => {
            const val = inputs.tbMomentAngleRight.value;
            inputs.tbMomentAngle.value = val;
            inputs.trackBarMomentAngle.value = val;
            inputs.trackBarMomentAngleRight.value = val;
            hesapla();
            draw();
        });
    }
    if (inputs.trackBarMomentAngleRight) {
        inputs.trackBarMomentAngleRight.addEventListener('input', () => {
            const val = inputs.trackBarMomentAngleRight.value;
            inputs.tbMomentAngle.value = val;
            inputs.trackBarMomentAngle.value = val;
            inputs.tbMomentAngleRight.value = val;
            hesapla();
            draw();
        });
    }
    if (inputs.tbMomentXRight) {
        inputs.tbMomentXRight.addEventListener('input', () => {
            inputs.tbMomentX.value = inputs.tbMomentXRight.value;
            updateMomentFromComponents();
        });
    }
    if (inputs.tbMomentYRight) {
        inputs.tbMomentYRight.addEventListener('input', () => {
            inputs.tbMomentY.value = inputs.tbMomentYRight.value;
            updateMomentFromComponents();
        });
    }

    // Eğilme paneli (sağ) listeners
    if (inputs.tbMomentEgilme) {
        inputs.tbMomentEgilme.addEventListener('input', () => {
            inputs.tbMoment.value = inputs.tbMomentEgilme.value;
            hesapla();
            draw();
        });
    }
    if (inputs.tbMomentAngleEgilme) {
        inputs.tbMomentAngleEgilme.addEventListener('input', () => {
            const val = inputs.tbMomentAngleEgilme.value;
            inputs.tbMomentAngle.value = val;
            inputs.trackBarMomentAngle.value = val;
            inputs.trackBarMomentAngleEgilme.value = val;
            hesapla();
            draw();
        });
    }
    if (inputs.trackBarMomentAngleEgilme) {
        inputs.trackBarMomentAngleEgilme.addEventListener('input', () => {
            const val = inputs.trackBarMomentAngleEgilme.value;
            inputs.tbMomentAngle.value = val;
            inputs.trackBarMomentAngle.value = val;
            inputs.tbMomentAngleEgilme.value = val;
            hesapla();
            draw();
        });
    }
    if (inputs.tbMomentXEgilme) {
        inputs.tbMomentXEgilme.addEventListener('input', () => {
            inputs.tbMomentX.value = inputs.tbMomentXEgilme.value;
            updateMomentFromComponents();
        });
    }
    if (inputs.tbMomentYEgilme) {
        inputs.tbMomentYEgilme.addEventListener('input', () => {
            inputs.tbMomentY.value = inputs.tbMomentYEgilme.value;
            updateMomentFromComponents();
        });
    }

    // Kuvvet girişi
    inputs.tbForce.addEventListener('input', () => {
        hesapla();
        draw();
    });

    // Görselleştirme toggleları
    controls.cbAxes.addEventListener('change', draw);
    controls.cbPrincipalAxes.addEventListener('change', draw);
    controls.cbNeutralAxis.addEventListener('change', draw);
    controls.cbStress.addEventListener('change', draw);
    // Harita 2B tuvali, renk skalasını ve 3B gövdeyi birlikte besler
    if (controls.cbStressMap) {
        controls.cbStressMap.addEventListener('change', () => {
            updateStressScaleRow();
            redrawStressScale();
        });
    }

    document.querySelectorAll('[data-stress-scale]').forEach(btn => {
        btn.addEventListener('click', () => setStressScaleMode(btn.getAttribute('data-stress-scale')));
    });

    const tbStressRef = document.getElementById('tbStressRef');
    if (tbStressRef) {
        tbStressRef.addEventListener('input', () => {
            const v = parseFloat(tbStressRef.value);
            if (isFinite(v) && v > 0) {
                stressRefSigma = v;
                saveStressScale();
                redrawStressScale();
            }
        });
    }

    const tbStressGamma = document.getElementById('tbStressGamma');
    if (tbStressGamma) {
        tbStressGamma.addEventListener('input', () => {
            const v = parseFloat(tbStressGamma.value);
            if (isFinite(v) && v > 0) {
                stressGamma = Math.max(STRESS_GAMMA_MIN, Math.min(STRESS_GAMMA_MAX, v));
                saveStressScale();
                redrawStressScale();
            }
        });
    }

    controls.cbForceVector.addEventListener('change', draw);
    controls.cbPartBorders.addEventListener('change', draw);
    controls.cbDimensions.addEventListener('change', draw);
    controls.cbDimensions.addEventListener('change', draw);
    controls.cbGeometricCenter.addEventListener('change', draw);
    controls.cbElementCenters.addEventListener('change', draw);
    controls.cbMomentComponents.addEventListener('change', draw);
    
    // Izgara Aralığı
    const tbGridSize = document.getElementById('tbGridSize');
    if (tbGridSize) {
        tbGridSize.addEventListener('change', () => {
            const val = parseFloat(tbGridSize.value);
            if (val > 0) {
                gridSpacing = val;
                draw();
            }
        });
        tbGridSize.addEventListener('input', () => {
             const val = parseFloat(tbGridSize.value);
            if (val > 0) {
                gridSpacing = val;
                draw();
            }
        });
    }
    controls.cb3DView.addEventListener('change', () => {
        const middleArea = document.getElementById('middle-area');
        if (middleArea) middleArea.classList.toggle('view-3d-active', controls.cb3DView.checked);
        document.body.classList.toggle('view-3d-active', controls.cb3DView.checked);
        if (!controls.cb3DView.checked) {
            // Reset flex style if 3D is turned off, so it expands back to 100%
            const centerPanel = document.getElementById('center-panel');
            if (centerPanel) centerPanel.style.flex = '';
        }
        
        // Give browser a moment to update layout before resizing
        setTimeout(() => {
            resizeCanvas();
            if (typeof onResize3D === 'function') onResize3D();
            draw();
            if (typeof window.update3DVisualization === 'function') {
                window.update3DVisualization();
            }
        }, 50);
    });

    // Dil değişikliği
    window.addEventListener('languageChanged', () => {
        updateMode(); // Ensure panel titles are correct
        updateStatus();
        draw();
    });

    // Eksen Dönüştürme
    if (inputs.tbRotationAngle) {
        inputs.tbRotationAngle.addEventListener('input', () => {
            calc.rotationAngle = parseFloat(inputs.tbRotationAngle.value) || 0;
            if (inputs.trackBarRotationAngle) inputs.trackBarRotationAngle.value = calc.rotationAngle;
            
            // Otomatik göster/gizle: Açı sıfırdan farklıysa ekseni aç, 0 ise kapat
            if (controls.cbMohrCircle) {
                controls.cbMohrCircle.checked = (calc.rotationAngle !== 0);
            }
            
            hesapla();
            draw();
        });
    }
    if (inputs.trackBarRotationAngle) {
        inputs.trackBarRotationAngle.addEventListener('input', () => {
            calc.rotationAngle = parseFloat(inputs.trackBarRotationAngle.value) || 0;
            if (inputs.tbRotationAngle) inputs.tbRotationAngle.value = calc.rotationAngle;
            
            // Otomatik göster/gizle: Açı sıfırdan farklıysa ekseni aç, 0 ise kapat
            if (controls.cbMohrCircle) {
                controls.cbMohrCircle.checked = (calc.rotationAngle !== 0);
            }
            
            hesapla();
            draw();
        });
    }
    if (controls.cbMohrCircle) {
        controls.cbMohrCircle.addEventListener('change', draw);
    }

    // Canvas mouse olayları
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('mouseleave', onMouseUp);
    canvas.addEventListener('wheel', onWheel);
}

// === ARAÇ YÖNETİMİ ===
function setTool(tool) {
    // Yeni bir çizim aracı seçildiğinde düzenleme modundan çık
    if (tool !== 'move' && editMode) {
        editMode = false;
        clearElementSelection();
    }

    currentTool = tool;
    if (tool !== 'point' && pointPreview) {
        pointPreview = null;
        if (dimensionLabel) dimensionLabel.style.display = 'none';
    }

    // Buton aktiflik durumları
    document.querySelectorAll('.tool-btn-vertical').forEach(btn => btn.classList.remove('active'));
    
    // Popup menüyü gizle/göster
    const pointInputContainer = document.getElementById('pointForcePopup');
    if (pointInputContainer) {
        pointInputContainer.style.display = (tool === 'point') ? 'flex' : 'none';
        // Araç değiştiğinde inputa focus yapalım ki kullanıcı direk yazabilsin
        if (tool === 'point' && inputs.tbPointForceValue) {
            setTimeout(() => inputs.tbPointForceValue.focus(), 50);
        }
    }

    const activeBtn = document.getElementById('btn' + tool.charAt(0).toUpperCase() + tool.slice(1));
    if (activeBtn) activeBtn.classList.add('active');
    
    // Edit mode butonu aktiflik durumu
    const btnEditMode = document.getElementById('btnEditMode');
    if (btnEditMode) {
        if (editMode) btnEditMode.classList.add('active');
        else btnEditMode.classList.remove('active');
    }

    // Cursor
    switch (tool) {
        case 'rectangle':
        case 'cut':
        case 'circle':
        case 'halfCircle':
        case 'quarterCircle':
        case 'cutCircle':
        case 'cutHalfCircle':
        case 'cutQuarterCircle':
        case 'point':
            canvas.style.cursor = 'crosshair';
            break;
        case 'move':
            canvas.style.cursor = editMode ? 'default' : 'grab';
            break;
    }

    updateStatus();
}

function updateStatus() {
    const messages = {
        rectangle: t('statusDrawRectangle'),
        cut: t('statusSubtractRectangle'),
        circle: t('statusDrawCircle'),
        halfCircle: t('statusDrawHalfCircle'),
        quarterCircle: t('statusDrawQuarterCircle'),
        cutCircle: t('statusSubtractCircle'),
        cutHalfCircle: t('statusSubtractHalfCircle'),
        cutQuarterCircle: t('statusSubtractQuarterCircle'),
        point: t('statusAddPoint'),
        move: "Modeli düzenle",
        pan: "Çizimi taşı"
    };
    const msg = messages[currentTool] || t('statusReady');
    statusLabel.textContent = "🚧 " + msg;
}

function selectElement(type, index) {
    selectedElement = { type, index };

    if (type === 'rectangle') {
        if (listRectangles) listRectangles.selectedIndex = index;
        if (listPoints) listPoints.selectedIndex = -1;
    } else if (type === 'point') {
        if (listPoints) listPoints.selectedIndex = index;
        if (listRectangles) listRectangles.selectedIndex = -1;
    }
    
    if (typeof updateShapesList === 'function') updateShapesList();
    if (typeof updateForcesList === 'function') updateForcesList();
    draw();
}

function clearElementSelection() {
    if (!selectedElement) return;
    selectedElement = null;
    deleteButtonBounds = null; // buttonu kaldır

    if (listRectangles) listRectangles.selectedIndex = -1;
    if (listPoints) listPoints.selectedIndex = -1;
    isResizing = false;
    activeHandle = null;
    updateShapesList();
    updateForcesList();
    draw();
}

// === MOD YÖNETİMİ ===
function updateMode() {
    // Bu sayfa sadece Dış Merkezlik modundadır

    // Load section gizle
    const loadSection = document.getElementById('loadSection');
    if (loadSection) loadSection.style.display = 'none';

    // Moment inputları: dış merkezlik için sol panelde gizli (harici moment sağ panelde)
    const momentInputsEl = document.getElementById('momentInputs');
    if (momentInputsEl) momentInputsEl.style.display = 'none';

    const forceInputsEl = document.getElementById('forceInputs');
    if (forceInputsEl) forceInputsEl.style.display = 'none';

    // Nokta listesi göster (dış merkezlik'te kullanılır)
    const pointListContainer = document.getElementById('pointListContainer');
    if (pointListContainer) pointListContainer.style.display = 'block';

    // Gerilme ve tarafsız eksen sonuçları göster
    const stressResultsBox = document.getElementById('stressResultsBox');
    if (stressResultsBox) stressResultsBox.style.display = 'flex';
    const neutralAxisBox = document.getElementById('neutralAxisBox');
    if (neutralAxisBox) neutralAxisBox.style.display = 'flex';

    // Bileşke Eğilme Momenti paneli göster (dış merkezlik'e özgü)
    if (outputs.boxMomentResults) outputs.boxMomentResults.style.display = 'flex';

    // Eğilme Momenti giriş paneli gizle (sadece eğilmede)
    if (outputs.boxBendingMomentInput) outputs.boxBendingMomentInput.style.display = 'none';

    // Dış Kuvvetler paneli göster
    const externalForcesBox = document.getElementById('externalForcesBox');
    if (externalForcesBox) externalForcesBox.style.display = 'flex';

    // Görselleştirme toggleları göster
    const neutralAxisRow = document.getElementById('neutralAxisRow');
    if (neutralAxisRow) neutralAxisRow.style.display = 'flex';
    const stressRow = document.getElementById('stressRow');
    if (stressRow) stressRow.style.display = 'flex';
    const forceVectorRow = document.getElementById('forceVectorRow');
    if (forceVectorRow) forceVectorRow.style.display = 'flex';

    // Noktasal kuvvet butonu göster
    const pointToolContainer = document.getElementById('pointToolContainer');
    if (pointToolContainer) pointToolContainer.style.display = 'inline-flex';
    const pointInputContainer = document.getElementById('pointForcePopup');
    if (pointInputContainer && currentTool === 'point') {
        pointInputContainer.style.display = 'flex';
    }

    // Eğilme Momenti butonu göster (dış merkezlik'te de kullanılabilir)
    const btnBendingMoment = document.getElementById('btnBendingMoment');
    if (btnBendingMoment) btnBendingMoment.style.display = 'inline-flex';

    // Kuvvet başlığı göster
    const forceSectionTitle = document.getElementById('forceSectionTitle');
    if (forceSectionTitle) forceSectionTitle.style.display = 'block';

    // Eksen Dönüşümü ve Asal Atalet - gizle (sadece atalet modunda)
    const rotationSection = document.getElementById('rotationSection');
    if (rotationSection) rotationSection.style.display = 'none';
    const rotatedResultsBox = document.getElementById('rotatedResultsBox');
    if (rotatedResultsBox) rotatedResultsBox.style.display = 'none';
    const principalResultsBox = document.getElementById('principalResultsBox');
    if (principalResultsBox) principalResultsBox.style.display = 'none';

    updateForcesList();
    updateStatus();
}

// === MOUSE OLAYLARI ===
function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (deleteButtonBounds && e.button === 0) {
        if (x >= deleteButtonBounds.x && x <= deleteButtonBounds.x + deleteButtonBounds.w &&
            y >= deleteButtonBounds.y && y <= deleteButtonBounds.y + deleteButtonBounds.h) {

            // Delete Action
            if (selectedElement) {
                if (selectedElement.type === 'rectangle') {
                    rectangles.splice(selectedElement.index, 1);
                    updateRectangleList();
                } else if (selectedElement.type === 'point') {
                    points.splice(selectedElement.index, 1);
                    updatePointList();
                } else if (selectedElement.type === 'circle') {
                    circles.splice(selectedElement.index, 1);
                } else if (selectedElement.type === 'hole') {
                    holes.splice(selectedElement.index, 1);
                }
                clearElementSelection();
                hesapla();
                draw();
            }
            return;
        }
    }

    if (e.button === 1) {
        // Orta tık = Pan
        isPanning = true;
        panStart = { x: e.clientX - viewState.panX, y: e.clientY - viewState.panY };
        canvas.style.cursor = 'grabbing';
    } else if (e.button === 0) {
        // Sol tık için Pan aracı aktifse
        if (currentTool === 'pan') {
            isPanning = true;
            panStart = { x: e.clientX - viewState.panX, y: e.clientY - viewState.panY };
            canvas.style.cursor = 'grabbing';
            return;
        }

        if (currentTool === 'move') {
            if (editMode) {
                const hit = hitTestElements(x, y);
                if (hit) {
                    selectElement(hit.type, hit.index);
                    const gridPos = screenToGrid(x, y);
                    const snapped = snapToGrid(gridPos.x, gridPos.y);
                    if (hit.handle && hit.handle !== 'body') {
                        isResizing = true;
                        activeHandle = hit.handle;
                    } else {
                        isMoving = true;
                        moveStart = { x: snapped.x, y: snapped.y };
                        
                        // Kuvvet noktası MUTLAK konumla taşınır (bkz. onMouseMove): imlecin ham ızgara konumu ve
                        // noktanın başlangıç konumu saklanır; Shift eksen kilidi de bunlarla yapılır
                        if (hit.type === 'point') {
                            const p = points[hit.index];
                            dragStartMousePos = { x: gridPos.x, y: gridPos.y };
                            dragStartObjectPos = p ? { x: p.x, y: p.y } : null;
                        } else {
                            dragStartMousePos = null;
                            dragStartObjectPos = null;
                        }
                    }
                    return;
                } else {
                    // Clicked on empty space in edit mode - clear selection
                    clearElementSelection();
                    draw();
                }
            }

            // Move aracı, boş alanda pan
            isPanning = true;
            panStart = { x: e.clientX - viewState.panX, y: e.clientY - viewState.panY };
            canvas.style.cursor = 'grabbing';
            return;
        }

        if (currentTool === 'rectangle') {
            // Dikdörtgen çizimi başlat
            isDrawing = true;
            const gridPos = screenToGrid(x, y);
            const snapped = snapToGrid(gridPos.x, gridPos.y);
            drawStart = snapped;
            drawEnd = snapped;
        } else if (currentTool === 'cut') {
            // Kesme alanı çizimi başlat
            isDrawing = true;
            const gridPos = screenToGrid(x, y);
            const snapped = snapToGrid(gridPos.x, gridPos.y);
            drawStart = snapped;
            drawEnd = snapped;
            drawStart = snapped;
            drawEnd = snapped;
        } else if (currentTool === 'circle' || currentTool === 'cutCircle' ||
            currentTool === 'halfCircle' || currentTool === 'quarterCircle' ||
            currentTool === 'cutHalfCircle' || currentTool === 'cutQuarterCircle') {
            // Daire benzeri çizim başlat
            isDrawing = true;
            const gridPos = screenToGrid(x, y);
            const snapped = snapToGrid(gridPos.x, gridPos.y);
            drawStart = snapped; // Merkez
            drawEnd = snapped;   // Radius point
        } else if (currentTool === 'point') {
            // Nokta ekle (ızgaraya yapışma isteğe bağlı: snapLoadPoint)
            const gridPos = screenToGrid(x, y);
            const snapped = snapLoadPoint(gridPos.x, gridPos.y);
            // Yeni popup input'tan değeri al
            const force = parseFloat(inputs.tbPointForceValue.value) || 10;
            points.push({ x: snapped.x, y: snapped.y, force: force });
            updatePointList();
            hesapla();
            draw();
        }
    }
}

function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Hover cursor updates (edit mode)
    if (!isPanning && !isResizing && !isMoving && currentTool === 'move') {
        if (editMode) {
            const hit = hitTestElements(x, y);
            
            // Hover durumunu güncelle
            const oldHit = hoverElement;
            hoverElement = hit;
            if (oldHit?.type !== hit?.type || oldHit?.index !== hit?.index || oldHit?.handle !== hit?.handle) {
                draw();
            }

            if (hit) {
                if (hit.handle === 'body') {
                    const isAlreadySelected = selectedElement && selectedElement.type === hit.type && selectedElement.index === hit.index;
                    canvas.style.cursor = isAlreadySelected ? 'move' : 'pointer';
                } else {
                    canvas.style.cursor = getCursorForHandle(hit.handle || 'body');
                }
            } else {
                canvas.style.cursor = 'default';
            }
        } else {
            canvas.style.cursor = 'grab';
            if (hoverElement) {
                hoverElement = null;
                draw();
            }
        }
    } else if (currentTool === 'pan') {
        canvas.style.cursor = isPanning ? 'grabbing' : 'grab';
    } else {
        // Aktif sürükleme/panning sırasında hover elementini temizle
        if (hoverElement) {
            hoverElement = null;
            draw();
        }
    }

    if (isPanning) {
        viewState.panX = e.clientX - panStart.x;
        viewState.panY = e.clientY - panStart.y;
        constrainView();
        draw();
    } else if (isResizing && selectedElement && selectedElement.type === 'rectangle') {
        const gridPos = screenToGrid(x, y);
        const snapped = snapToGrid(gridPos.x, gridPos.y);
        const r = rectangles[selectedElement.index];
        if (!r) return;

        canvas.style.cursor = getCursorForHandle(activeHandle);

        switch (activeHandle) {
            case 'tl':
                r.x1 = snapped.x;
                r.y1 = snapped.y;
                break;
            case 'tr':
                r.x2 = snapped.x;
                r.y1 = snapped.y;
                break;
            case 'bl':
                r.x1 = snapped.x;
                r.y2 = snapped.y;
                break;
            case 'br':
                r.x2 = snapped.x;
                r.y2 = snapped.y;
                break;
            case 'tm':
                r.y1 = snapped.y;
                break;
            case 'bm':
                r.y2 = snapped.y;
                break;
            case 'ml':
                r.x1 = snapped.x;
                break;
            case 'mr':
                r.x2 = snapped.x;
                break;
        }
        hesapla();
        draw();
    } else if (isResizing && selectedElement && selectedElement.type === 'circle') {
        const gridPos = screenToGrid(x, y);
        // Daire resize sadece 'tr', 'br', 'tl', 'bl' gibi radius değişimi
        // Basitçe merkezden uzaklığa göre yeni yarıçap belirle
        const c = circles[selectedElement.index];
        if (!c) return;

        const dist = Math.sqrt(Math.pow(gridPos.x - c.cx, 2) + Math.pow(gridPos.y - c.cy, 2));
        // En yakın grid
        c.r = Math.max(gridSpacing, Math.round(dist / gridSpacing) * gridSpacing);

        hesapla();
        draw();
    } else if (isMoving && selectedElement && selectedElement.type === 'point') {
        // Kuvvet noktası: başlangıç konumu + imlecin ham yer değiştirmesi, sonra snapLoadPoint. Yapışma açıkken
        // nokta ızgara kesişimine oturur (ızgara dışında konmuş olsa da); kapalıyken serbest kayar.
        canvas.style.cursor = 'move';
        const p = points[selectedElement.index];
        if (!p || !dragStartObjectPos || !dragStartMousePos) return;
        const gridPos = screenToGrid(x, y);
        let dx = gridPos.x - dragStartMousePos.x;
        let dy = gridPos.y - dragStartMousePos.y;
        // Shift: eksen kilidi (baskın yönde kayar, öbür koordinat başlangıçtaki gibi kalır)
        const lockX = e.shiftKey && Math.abs(dx) < Math.abs(dy);
        const lockY = e.shiftKey && !lockX;
        if (lockX) dx = 0;
        if (lockY) dy = 0;
        const target = snapLoadPoint(dragStartObjectPos.x + dx, dragStartObjectPos.y + dy);
        if (lockX) target.x = dragStartObjectPos.x;
        if (lockY) target.y = dragStartObjectPos.y;
        if (target.x !== p.x || target.y !== p.y) {
            p.x = target.x; p.y = target.y;
            hesapla();
            draw();
        }
        showLoadCoordsLabel(p, x, y);
    } else if (isMoving && selectedElement) {
        canvas.style.cursor = 'move';
        const gridPos = screenToGrid(x, y);
        const snapped = snapToGrid(gridPos.x, gridPos.y);
        const dx = snapped.x - moveStart.x;
        const dy = snapped.y - moveStart.y;
        if (dx === 0 && dy === 0) return;
        moveStart = { x: snapped.x, y: snapped.y };

        if (selectedElement.type === 'rectangle') {
            const r = rectangles[selectedElement.index];
            if (!r) return;
            r.x1 += dx; r.x2 += dx;
            r.y1 += dy; r.y2 += dy;
        } else if (selectedElement.type === 'circle') {
            const c = circles[selectedElement.index];
            if (!c) return;
            c.cx += dx; c.cy += dy;
        } else if (selectedElement.type === 'hole') {
            const h = holes[selectedElement.index];
            if (!h) return;
            if (h.type === 'rect') {
                h.x1 += dx; h.x2 += dx; h.y1 += dy; h.y2 += dy;
            } else {
                h.cx += dx; h.cy += dy;
            }
        }
        hesapla();
        draw();
    } else if (isDrawing && (currentTool === 'rectangle' || currentTool === 'cut')) {
        const gridPos = screenToGrid(x, y);
        const snapped = snapToGrid(gridPos.x, gridPos.y);
        drawEnd = snapped;

        // Boyut etiketi göster
        const width = Math.abs(drawEnd.x - drawStart.x);
        const height = Math.abs(drawEnd.y - drawStart.y);
        if (width > 0 || height > 0) {
            dimensionLabel.textContent = `(${width}; ${height})`;
            dimensionLabel.style.display = 'block';
            dimensionLabel.style.left = (x + 15) + 'px';
            dimensionLabel.style.top = (y + 15) + 'px';
        }

        draw();
    } else if (isDrawing && currentTool.toLowerCase().includes('circle')) {
        const gridPos = screenToGrid(x, y);
        const snapped = snapToGrid(gridPos.x, gridPos.y);

        const dx = snapped.x - drawStart.x;
        const dy = snapped.y - drawStart.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Snap radius
        const snappedR = Math.max(gridSpacing, Math.round(dist / gridSpacing) * gridSpacing);
        drawEnd = { x: drawStart.x + snappedR, y: drawStart.y };

        // DETERMINING SUBTYPE
        currentDraftSubtype = 'full';
        if (currentTool.toLowerCase().includes('half')) {
            // Determine Top/Bottom/Left/Right based on Grid Coordinates (X-left, Y-down)
            if (Math.abs(dx) > Math.abs(dy)) {
                // Horizontal Drag
                // dx > 0 means current gx > start gx (more to the LEFT)
                currentDraftSubtype = dx > 0 ? 'half-left' : 'half-right';
            } else {
                // Vertical Drag
                // dy > 0 means current gy > start gy (more to the BOTTOM)
                currentDraftSubtype = dy > 0 ? 'half-bottom' : 'half-top';
            }
        } else if (currentTool.toLowerCase().includes('quarter')) {
            // Determine Quadrant based on Grid Coordinates (X-left, Y-down)
            // dx > 0 (Left), dx < 0 (Right)
            // dy > 0 (Bottom), dy < 0 (Top)
            if (dx >= 0 && dy >= 0) currentDraftSubtype = 'quarter-bl';
            else if (dx < 0 && dy >= 0) currentDraftSubtype = 'quarter-br';
            else if (dx < 0 && dy < 0) currentDraftSubtype = 'quarter-tr';
            else if (dx >= 0 && dy < 0) currentDraftSubtype = 'quarter-tl';
        }

        if (snappedR > 0) {
            dimensionLabel.textContent = `R: ${snappedR} (${currentDraftSubtype})`; // Debug info mostly
            dimensionLabel.style.display = 'block';
            dimensionLabel.style.left = (x + 15) + 'px';
            dimensionLabel.style.top = (y + 15) + 'px';
        }
        draw();
    }

    // Kuvvet aracı: yerleşeceği nokta (yapışmış) önizlenir, imlecin yanında G'ye göre koordinatı yazar
    if (currentTool === 'point' && !isPanning) {
        const gridPos = screenToGrid(x, y);
        pointPreview = snapLoadPoint(gridPos.x, gridPos.y);
        showLoadCoordsLabel(pointPreview, x, y);
        draw();
    }
}

function onMouseUp(e) {
    // Kuvvet koordinatı etiketi (kuvvet aracı / nokta taşıma): imleç tuvalden çıkınca ya da sürükleme bitince gizlenir
    if (currentTool === 'point' || (isMoving && selectedElement && selectedElement.type === 'point')) {
        dimensionLabel.style.display = 'none';
        if (e && e.type === 'mouseleave' && pointPreview) { pointPreview = null; draw(); }
    }
    if (isPanning) {
        isPanning = false;
        canvas.style.cursor = currentTool === 'move' ? 'grab' : 'crosshair';
    } else if (isResizing) {
        isResizing = false;
        activeHandle = null;
        hesapla();
        draw();
    } else if (isMoving) {
        isMoving = false;
        hesapla();
        draw();
        canvas.style.cursor = editMode ? 'default' : 'grab';
    } else if (isDrawing && (currentTool === 'rectangle' || currentTool === 'cut')) {
        isDrawing = false;
        dimensionLabel.style.display = 'none';

        const x1 = Math.min(drawStart.x, drawEnd.x);
        const x2 = Math.max(drawStart.x, drawEnd.x);
        const y1 = Math.min(drawStart.y, drawEnd.y);
        const y2 = Math.max(drawStart.y, drawEnd.y);

        if (x1 !== x2 && y1 !== y2) {
            if (currentTool === 'rectangle') {
                rectangles.push({ x1, y1, x2, y2 });
            } else {
                performCut({ x1, y1, x2, y2 });
            }
            updateRectangleList();
            hesapla();
        }

        draw();
    } else if (isDrawing && (
        currentTool === 'circle' || currentTool === 'cutCircle' ||
        currentTool === 'halfCircle' || currentTool === 'cutHalfCircle' ||
        currentTool === 'quarterCircle' || currentTool === 'cutQuarterCircle'
    )) {
        isDrawing = false;
        dimensionLabel.style.display = 'none';

        const mouseGrid = screenToGrid(e.clientX - canvas.getBoundingClientRect().left, e.clientY - canvas.getBoundingClientRect().top);
        const dist = Math.sqrt(Math.pow(mouseGrid.x - drawStart.x, 2) + Math.pow(mouseGrid.y - drawStart.y, 2));
        const r = Math.max(gridSpacing, Math.round(dist / gridSpacing) * gridSpacing);

        if (r > 0) {
            // Use the subtype determined dynamically during drawing
            let subtype = currentDraftSubtype || 'full';

            // Fallback (e.g. if single click without move)
            if (!currentDraftSubtype) {
                if (currentTool.includes('half')) subtype = 'half-top'; // Default top
                if (currentTool.includes('quarter')) subtype = 'quarter-tr'; // Default TR
            }

            const isCut = currentTool.startsWith('cut');

            if (!isCut) {
                circles.push({
                    type: 'circle',
                    cx: drawStart.x,
                    cy: drawStart.y,
                    r: r,
                    subtype: subtype
                });
            } else {
                performCutCircle({
                    type: 'circle',
                    cx: drawStart.x,
                    cy: drawStart.y,
                    r: r,
                    subtype: subtype
                });
            }
            hesapla();
        }
        currentDraftSubtype = null; // Reset
        draw();
    }
}

function onWheel(e) {
    e.preventDefault();
    // Zoom adımı %2 (Daha yavaş ve kontrollü zoom yapılması için düşürüldü)
    const delta = e.deltaY > 0 ? 0.98 : 1.02;
    applyZoom(delta);
}

// Yeni zoom fonksiyonu: Centroid'i sabit tutar
function applyZoom(delta) {
    const oldZoom = viewState.zoom;
    let newZoom = oldZoom * delta;
    newZoom = Math.max(viewState.minZoom, Math.min(viewState.maxZoom, newZoom));
    
    if (newZoom === oldZoom) return;

    // Sabit tutulacak hedef nokta (grid koordinatları)
    let targetGX, targetGY;
    
    // Eğer kesit varsa ve alanı > 0 ise ağırlık merkezini hedef al
    if (calc && calc.area > 0) {
        targetGX = calc.centroidX;
        targetGY = calc.centroidY;
    } else {
        // Kesit yoksa veya alanı 0 ise ızgara merkezini hedef al
        targetGX = WORLD_SIZE_X / 2;
        targetGY = WORLD_SIZE_Y / 2;
    }
    
    // Zoom öncesi hedef noktanın ekran koordinatı
    const posBefore = gridToScreen(targetGX, targetGY);
    
    // Zoom'u güncelle
    viewState.zoom = newZoom;
    
    // Yeni zoom ile hedef noktanın (aynı pan ile) ekran koordinatı
    const posAfter = gridToScreen(targetGX, targetGY);
    
    // Pan değerini düzelt: Hedef noktanın ekrandaki yeri değişmesin
    viewState.panX += (posBefore.x - posAfter.x);
    viewState.panY += (posBefore.y - posAfter.y);
    
    constrainView();
    draw();
}

// Görünüm sınırlarını zorla: Referans çizgileri dışına çıkılmasına izin verme
function constrainView() {
    const maxX = WORLD_SIZE_X;
    const maxY = WORLD_SIZE_Y;
    
    const scale = viewState.zoom;
    
    // Pan limitlerini hesapla (Izgara sınırları dışına çıkılamaz)
    const maxPanX = Math.max(0, (maxX * scale - canvas.width) / 2);
    const maxPanY = Math.max(0, (maxY * scale - canvas.height) / 2);
    
    viewState.panX = Math.max(-maxPanX, Math.min(maxPanX, viewState.panX));
    viewState.panY = Math.max(-maxPanY, Math.min(maxPanY, viewState.panY));
}

// === KOORDİNAT DÖNÜŞÜMÜ ===
function getTransformParams() {
    const centerX = canvas.width / 2 + viewState.panX;
    const centerY = canvas.height / 2 + viewState.panY;
    const scale = viewState.zoom; // Mutlak ölçek (birim başına piksel)
    return { centerX, centerY, scale };
}

function gridToScreen(gx, gy) {
    const { centerX, centerY, scale } = getTransformParams();
    const maxX = WORLD_SIZE_X;
    const maxY = WORLD_SIZE_Y;
    return {
        x: (centerX - (gx - maxX / 2) * scale),
        y: (centerY + (gy - maxY / 2) * scale)
    };
}

function screenToGrid(sx, sy) {
    const { centerX, centerY, scale } = getTransformParams();
    const maxX = WORLD_SIZE_X;
    const maxY = WORLD_SIZE_Y;
    return {
        x: -(sx - centerX) / scale + maxX / 2,
        y: (sy - centerY) / scale + maxY / 2
    };
}

function snapToGrid(gx, gy) {
    return {
        x: Math.round(gx / gridSpacing) * gridSpacing,
        y: Math.round(gy / gridSpacing) * gridSpacing
    };
}

// Kuvvet noktasının konumu (yerleştirme ve taşıma): "Kuvveti ızgaraya yapıştır" açıkken (varsayılan) en yakın
// ızgara kesişimine, kapalıyken serbest (FREE_LOAD_STEP'e yuvarlanır). Parçalar her zaman ızgaraya yapışır.
function snapLoadPoint(gx, gy) {
    if (!controls.cbSnapLoads || controls.cbSnapLoads.checked) return snapToGrid(gx, gy);
    const r = (v) => Number((Math.round(v / FREE_LOAD_STEP) * FREE_LOAD_STEP).toFixed(6));
    return { x: r(gx), y: r(gy) };
}

// Kuvvet noktasının kesitin geometrik merkezine (G) göre koordinatları, TUVAL eksenlerinde (x sola, y aşağı +;
// tuvaldeki x, y okları ve paneldeki x_t, y_t ile aynı). Kesit yoksa null.
function loadCoordsFromCentroid(p) {
    if (!p || !(calc && calc.area > 0)) return null;
    return { x: p.x - calc.centroidX, y: p.y - calc.centroidY };
}
function formatLoadCoords(c) {
    const f = (v) => (Math.abs(v) < 5e-7 ? 0 : v).toFixed(2).replace(/\.?0+$/, '').replace('-', '−');
    return `x = ${f(c.x)}, y = ${f(c.y)} mm`;
}
// İmlecin yanında kuvvet noktasının G'ye göre koordinatları (kesit yoksa gizli)
function showLoadCoordsLabel(p, sx, sy) {
    const c = loadCoordsFromCentroid(p);
    if (!c) { dimensionLabel.style.display = 'none'; return; }
    dimensionLabel.textContent = formatLoadCoords(c);
    dimensionLabel.style.display = 'block';
    dimensionLabel.style.left = (sx + 15) + 'px';
    dimensionLabel.style.top = (sy + 15) + 'px';
}

// === HIT TEST ===
function hitTestElements(sx, sy) {
    // Önce dikdörtgen handle'ları
    if (editMode) {
        for (let i = rectangles.length - 1; i >= 0; i--) {
            const r = rectangles[i];
            const handles = [
                { key: 'tl', gx: Math.min(r.x1, r.x2), gy: Math.min(r.y1, r.y2) },
                { key: 'tr', gx: Math.max(r.x1, r.x2), gy: Math.min(r.y1, r.y2) },
                { key: 'bl', gx: Math.min(r.x1, r.x2), gy: Math.max(r.y1, r.y2) },
                { key: 'br', gx: Math.max(r.x1, r.x2), gy: Math.max(r.y1, r.y2) },
                { key: 'tm', gx: (r.x1 + r.x2) / 2, gy: Math.min(r.y1, r.y2) },
                { key: 'bm', gx: (r.x1 + r.x2) / 2, gy: Math.max(r.y1, r.y2) },
                { key: 'ml', gx: Math.min(r.x1, r.x2), gy: (r.y1 + r.y2) / 2 },
                { key: 'mr', gx: Math.max(r.x1, r.x2), gy: (r.y1 + r.y2) / 2 }
            ];
            for (const c of handles) {
                const sp = gridToScreen(c.gx, c.gy);
                const { hw, hh } = getHandleHalfSize(c.key);
                if (Math.abs(sx - sp.x) <= hw && Math.abs(sy - sp.y) <= hh) {
                    return { type: 'rectangle', index: i, handle: c.key };
                }
            }
        }
    }

    // Noktalar - Öncelikli seçim için dikdörtgenlerden önce
    for (let i = points.length - 1; i >= 0; i--) {
        const p = gridToScreen(points[i].x, points[i].y);
        const dist2 = Math.pow(sx - p.x, 2) + Math.pow(sy - p.y, 2);
        if (dist2 <= Math.pow(8, 2)) {
            return { type: 'point', index: i, handle: 'body' };
        }
    }

    // Dikdörtgen gövdesi (en üstteki önden seçilsin)
    for (let i = rectangles.length - 1; i >= 0; i--) {
        const r = rectangles[i];
        const p1 = gridToScreen(r.x1, r.y1);
        const p2 = gridToScreen(r.x2, r.y2);
        const minX = Math.min(p1.x, p2.x), maxX = Math.max(p1.x, p2.x);
        const minY = Math.min(p1.y, p2.y), maxY = Math.max(p1.y, p2.y);
        if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY) {
            return { type: 'rectangle', index: i, handle: 'body' };
        }
    }

    // Delikler (Move modunda seçilebilir olsun)
    if (editMode) {
        for (let i = holes.length - 1; i >= 0; i--) {
            const h = holes[i];
            if (h.type === 'rect') {
                // Rect hole hit test
                const p1 = gridToScreen(h.x1, h.y1);
                const p2 = gridToScreen(h.x2, h.y2);
                const minX = Math.min(p1.x, p2.x), maxX = Math.max(p1.x, p2.x);
                const minY = Math.min(p1.y, p2.y), maxY = Math.max(p1.y, p2.y);
                if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY) {
                    return { type: 'hole', index: i, handle: 'body' };
                }
            } else {
                const p = gridToScreen(h.cx, h.cy);
                const { scale } = getTransformParams();
                const screenR = h.r * scale;
                const dist = Math.sqrt(Math.pow(sx - p.x, 2) + Math.pow(sy - p.y, 2));
                const gridClick = screenToGrid(sx, sy);
                if (dist <= screenR && isPointInShape(gridClick.x, gridClick.y, h)) {
                    return { type: 'hole', index: i, handle: 'body' };
                }
            }
        }
    }

    // Daireler & Handleları
    if (editMode) {
        for (let i = circles.length - 1; i >= 0; i--) {
            const c = circles[i];
            const subtype = c.subtype || 'full';
            let handles = [];

            if (subtype === 'full') {
                handles = [
                    { key: 'mr', gx: c.cx + c.r, gy: c.cy },
                    { key: 'ml', gx: c.cx - c.r, gy: c.cy },
                    { key: 'tm', gx: c.cx, gy: c.cy + c.r },
                    { key: 'bm', gx: c.cx, gy: c.cy - c.r }
                ];
            } else if (subtype === 'half-top') {
                handles = [
                    { key: 'ml', gx: c.cx + c.r, gy: c.cy },
                    { key: 'mr', gx: c.cx - c.r, gy: c.cy }
                ];
            } else if (subtype === 'half-bottom') {
                handles = [
                    { key: 'ml', gx: c.cx + c.r, gy: c.cy },
                    { key: 'mr', gx: c.cx - c.r, gy: c.cy }
                ];
            } else if (subtype === 'half-left') {
                handles = [
                    { key: 'tm', gx: c.cx, gy: c.cy - c.r },
                    { key: 'bm', gx: c.cx, gy: c.cy + c.r }
                ];
            } else if (subtype === 'half-right') {
                handles = [
                    { key: 'tm', gx: c.cx, gy: c.cy - c.r },
                    { key: 'bm', gx: c.cx, gy: c.cy + c.r }
                ];
            } else if (subtype === 'quarter-tr') {
                handles = [
                    { key: 'tm', gx: c.cx, gy: c.cy - c.r },
                    { key: 'mr', gx: c.cx - c.r, gy: c.cy }
                ];
            } else if (subtype === 'quarter-tl') {
                handles = [
                    { key: 'tm', gx: c.cx, gy: c.cy - c.r },
                    { key: 'ml', gx: c.cx + c.r, gy: c.cy }
                ];
            } else if (subtype === 'quarter-bl') {
                handles = [
                    { key: 'bm', gx: c.cx, gy: c.cy + c.r },
                    { key: 'ml', gx: c.cx + c.r, gy: c.cy }
                ];
            } else if (subtype === 'quarter-br') {
                handles = [
                    { key: 'bm', gx: c.cx, gy: c.cy + c.r },
                    { key: 'mr', gx: c.cx - c.r, gy: c.cy }
                ];
            }

            for (const h of handles) {
                const hp = gridToScreen(h.gx, h.gy);
                const { w, h: hh } = getHandleSize(h.key);
                if (Math.abs(sx - hp.x) <= w && Math.abs(sy - hp.y) <= hh) {
                    return { type: 'circle', index: i, handle: h.key };
                }
            }
        }
    }

    // Daire Gövde
    for (let i = circles.length - 1; i >= 0; i--) {
        const c = circles[i];
        const p = gridToScreen(c.cx, c.cy);
        const { scale } = getTransformParams();
        const screenR = c.r * scale;
        const dist = Math.sqrt(Math.pow(sx - p.x, 2) + Math.pow(sy - p.y, 2));
        const gridClick = screenToGrid(sx, sy);
        if (dist <= screenR && isPointInShape(gridClick.x, gridClick.y, c)) {
            return { type: 'circle', index: i, handle: 'body' };
        }
    }

    return null;
}

function getHandleSize(handleKey) {
    const corner = ['tl', 'tr', 'bl', 'br'].includes(handleKey);
    const horiz = ['tm', 'bm'].includes(handleKey);
    const vert = ['ml', 'mr'].includes(handleKey);

    if (corner) return { w: HANDLE_SIZE, h: HANDLE_SIZE };
    if (horiz) return { w: HANDLE_SIZE * 1.8, h: HANDLE_SIZE * 0.6 };
    if (vert) return { w: HANDLE_SIZE * 0.6, h: HANDLE_SIZE * 1.8 };
    return { w: HANDLE_SIZE, h: HANDLE_SIZE };
}

function getHandleHalfSize(handleKey) {
    const { w, h } = getHandleSize(handleKey);
    return { hw: w / 2, hh: h / 2 };
}

// === FİT TO SCREEN ===
// Sadece enkesit boyutlarına göre sığdırma (ızgara boyutlarını dikkate almaz)
function fitToScreen() {
    // Tüm çizim unsurlarını (ızgara hariç) kapsayan sınırları hesapla
    if (rectangles.length === 0 && circles.length === 0 && holes.length === 0 && points.length === 0) {
        if (initialViewState) {
            viewState.zoom = initialViewState.zoom;
            viewState.panX = initialViewState.panX;
            viewState.panY = initialViewState.panY;
        } else {
            viewState.zoom = 2.0; 
            viewState.panX = 0;
            viewState.panY = 0;
        }
        draw();
        return;
    }

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    const includePoint = (x, y) => {
        if (!isFinite(x) || !isFinite(y)) return;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
    };

    // 1. Enkesit Parçaları
    rectangles.forEach(r => { includePoint(r.x1, r.y1); includePoint(r.x2, r.y2); });
    circles.forEach(c => {
        const subtype = c.subtype || 'full';
        let cmX1 = c.cx - c.r, cmX2 = c.cx + c.r;
        let cmY1 = c.cy - c.r, cmY2 = c.cy + c.r;

        // Grid Coordinate System: X-left (larger X = left), Y-down (larger Y = down)
        if (subtype === 'half-top') { cmY2 = c.cy; } // Top: Y [cy-r, cy]
        else if (subtype === 'half-bottom') { cmY1 = c.cy; } // Bottom: Y [cy, cy+r]
        else if (subtype === 'half-right') { cmX2 = c.cx; } // Right (Small X): X [cx-r, cx]
        else if (subtype === 'half-left') { cmX1 = c.cx; } // Left (Large X): X [cx, cx+r]
        else if (subtype === 'quarter-tr') { cmX2 = c.cx; cmY2 = c.cy; } // TR (Small X, Small Y) -> Bounds corrected
        else if (subtype === 'quarter-tl') { cmX1 = c.cx; cmY2 = c.cy; } // TL (Large X, Small Y)
        else if (subtype === 'quarter-bl') { cmX1 = c.cx; cmY1 = c.cy; } // BL (Large X, Large Y)
        else if (subtype === 'quarter-br') { cmX2 = c.cx; cmY1 = c.cy; } // BR (Small X, Large Y)
        
        includePoint(cmX1, cmY1); includePoint(cmX2, cmY2);
    });
    holes.forEach(h => {
        if (h.type === 'rect') { includePoint(h.x1, h.y1); includePoint(h.x2, h.y2); }
        else { includePoint(h.cx - h.r, h.cy - h.r); includePoint(h.cx + h.r, h.cy + h.r); }
    });
    points.forEach(p => includePoint(p.x, p.y));

    // 2. Eksenler
    if (controls.cbAxes.checked && calc && calc.area > 0) {
        const axisLen = Math.max(calc.xMax - calc.xMin, calc.yMax - calc.yMin) * 0.64;
        includePoint(calc.centroidX - axisLen, calc.centroidY - axisLen);
        includePoint(calc.centroidX + axisLen, calc.centroidY + axisLen);
    }
    if (controls.cbPrincipalAxes.checked && calc && calc.area > 0) {
        const axisLen = Math.max(calc.xMax - calc.xMin, calc.yMax - calc.yMin) * 0.64;
        includePoint(calc.centroidX - axisLen, calc.centroidY - axisLen);
        includePoint(calc.centroidX + axisLen, calc.centroidY + axisLen);
    }

    // 3. Hesaplama Göstergeleri
    if (calc && calc.area > 0 && Math.abs(calc.moment) > 1e-6) {
        if (controls.cbForceVector.checked) {
            const sectionSize = Math.max(calc.xMax - calc.xMin, calc.yMax - calc.yMin);
            const len = sectionSize * 0.20;
            const phiRad = calc.momentAngle * DEG2RAD;
            includePoint(calc.centroidX + len * Math.cos(phiRad), calc.centroidY + len * Math.sin(phiRad));
        }
        if (controls.cbNeutralAxis.checked) {
            const phiRad = calc.neutralPhi * DEG2RAD; 
            const p0 = getNeutralAxisAnchor();
            const axisLen = Math.sqrt(Math.pow(calc.xMax - calc.xMin, 2) + Math.pow(calc.yMax - calc.yMin, 2)) * 0.8;
            includePoint(p0.x - axisLen * Math.cos(phiRad), p0.y - axisLen * Math.sin(phiRad));
            includePoint(p0.x + axisLen * Math.cos(phiRad), p0.y + axisLen * Math.sin(phiRad));
        }
        if (controls.cbStress && controls.cbStress.checked) {
            const p0 = getNeutralAxisAnchor();
            const phiRad = calc.neutralPhi * DEG2RAD;
            const diagLen = Math.sqrt(Math.pow(calc.xMax - calc.xMin, 2) + Math.pow(calc.yMax - calc.yMin, 2)) * 0.8;
            const mAngleRad = calc.momentAngle * DEG2RAD;
            const dot = Math.cos(mAngleRad) * Math.cos(phiRad) + Math.sin(mAngleRad) * Math.sin(phiRad);
            const dirSign = dot >= 0 ? 1 : -1;
            const teP2 = { x: p0.x + dirSign * diagLen * Math.cos(phiRad), y: p0.y + dirSign * diagLen * Math.sin(phiRad) };
            const normX = Math.sin(phiRad), normY = -Math.cos(phiRad);
            let dMin = 0, dMax = 0;
            if (calc.minStressPoint) dMin = (calc.minStressPoint.x - p0.x) * normX + (calc.minStressPoint.y - p0.y) * normY;
            if (calc.maxStressPoint) dMax = (calc.maxStressPoint.x - p0.x) * normX + (calc.maxStressPoint.y - p0.y) * normY;
            includePoint(teP2.x + dMin * normX, teP2.y + dMin * normY);
            includePoint(teP2.x + dMax * normX, teP2.y + dMax * normY);
            // Tangents
            const incT = (pGrid) => {
                if (!pGrid) return;
                const s = (p0.x - pGrid.x) * Math.cos(phiRad) + (p0.y - pGrid.y) * Math.sin(phiRad);
                const cx = pGrid.x + s * Math.cos(phiRad), cy = pGrid.y + s * Math.sin(phiRad);
                includePoint(cx - diagLen * Math.cos(phiRad), cy - diagLen * Math.sin(phiRad));
                includePoint(cx + diagLen * Math.cos(phiRad), cy + diagLen * Math.sin(phiRad));
            };
            incT(calc.minStressPoint); incT(calc.maxStressPoint);
            const margin = diagLen * 0.15;
            minX -= margin; maxX += margin; minY -= margin; maxY += margin;
        }
    } else if (calc && calc.area > 0 && controls.cbStress && controls.cbStress.checked
               && (Math.abs(calc.sigmaMax) > 1e-10 || Math.abs(calc.sigmaMin) > 1e-10)) {
        // Merkezi yük: düzgün yayılı diyagram kesitin ekranda sağında (ızgarada −x), drawStressDistribution ile aynı yerde
        const diagLen = Math.sqrt(Math.pow(calc.xMax - calc.xMin, 2) + Math.pow(calc.yMax - calc.yMin, 2)) * 0.68;
        const margin = diagLen * 0.75;   // ok boyu (65 px) ve "σ=… MPa" etiketleri için pay
        includePoint(calc.centroidX - diagLen - margin, calc.yMin);
        includePoint(calc.centroidX - diagLen - margin, calc.yMax);
    }

    // 4. Boyut Çizgileri
    if (controls.cbDimensions.checked) {
        const dimPadding = gridSpacing * 3;
        minX -= dimPadding; maxX += dimPadding; minY -= dimPadding; maxY += dimPadding;
    }

    // Final Bounding Box
    let sectionWidth = maxX - minX;
    let sectionHeight = maxY - minY;
    let sectionCenterX = (minX + maxX) / 2;
    let sectionCenterY = (minY + maxY) / 2;

    const padding = 50; 
    const availableWidth = canvas.width - padding * 2;
    const availableHeight = canvas.height - padding * 2;

    const requiredScaleX = availableWidth / sectionWidth;
    const requiredScaleY = availableHeight / sectionHeight;
    let optimalScale = Math.min(requiredScaleX, requiredScaleY);
    if (!isFinite(optimalScale) || optimalScale <= 0) optimalScale = 2.0;

    optimalScale *= 1.15; // Küçük bir pay daha bırak
    viewState.zoom = Math.max(viewState.minZoom, Math.min(viewState.maxZoom, optimalScale));

    const currentScale = viewState.zoom;
    const gridCenterX = WORLD_SIZE_X / 2;
    const gridCenterY = WORLD_SIZE_Y / 2;

    viewState.panX = (sectionCenterX - gridCenterX) * currentScale;
    const yOffset = -(canvas.height * 0.05);
    viewState.panY = -(sectionCenterY - gridCenterY) * currentScale + yOffset;
    
    draw();
}

// === TEMİZLE ===
function clearAll() {
    rectangles = [];
    circles = [];
    points = [];
    holes = [];
    selectedElement = null;
    updateRectangleList();
    updatePointList();
    if (listRectangles) listRectangles.selectedIndex = -1;
    if (listPoints) listPoints.selectedIndex = -1;
    hesapla();
    draw();
}

// === DOSYA İŞLEMLERİ ===
async function saveProject() {
    const data = {
        version: '1.0',
        calcMode: calcMode,
        rectangles: rectangles,
        points: points,
        circles: circles,
        holes: holes,
        gridSpacing: gridSpacing,
        viewState: viewState,
        inputs: {
            tbMoment: inputs.tbMoment.value,
            tbMomentAngle: inputs.tbMomentAngle.value,
            trackBarMomentAngle: inputs.trackBarMomentAngle.value,
            tbForce: inputs.tbForce.value
        }
    };
    const json = JSON.stringify(data, null, 2);

    // Browser support check for File System Access API
    if (window.showSaveFilePicker) {
        try {
            const handle = await window.showSaveFilePicker({
                suggestedName: 'momentofinertia_project.json',
                types: [{
                    description: 'JSON Files',
                    accept: { 'application/json': ['.json'] },
                }],
            });
            const writable = await handle.createWritable();
            await writable.write(json);
            await writable.close();
            return;
        } catch (err) {
            if (err.name === 'AbortError') return;
            console.error("Save error using File System Access API:", err);
        }
    }

    // Fallback: Default download behavior
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'momentofinertia_project.json';
    a.click();
    URL.revokeObjectURL(url);
}

function openProject() {
    document.getElementById('fileInput').click();
}







// Proje verisini uygulamaya yükler. Dosya açma ve açılış ekranındaki hazır modeller
// AYNI yoldan geçer; dosya okumadan ayrı olduğu için testte doğrudan çağrılabilir.
function loadProjectData(data) {
    if (data.rectangles) rectangles = data.rectangles;
    if (data.points) points = data.points;
    if (data.circles) circles = data.circles;
    if (data.holes) holes = data.holes;
    selectedElement = null;
    if (data.gridSpacing) {
        gridSpacing = data.gridSpacing;
        const tbGridSize = document.getElementById('tbGridSize');
        if (tbGridSize) tbGridSize.value = gridSpacing;
    }
    if (data.viewState) viewState = data.viewState;

    // Değer varlığı !== undefined ile sınanır: eskiden "if (değer)" vardı ve 0 olan
    // bir moment (sayı olarak kaydedilmişse) atlanıp ekrandaki eski değer kalıyordu
    const inp = data.inputs;
    if (inp) {
        if (inp.tbMoment !== undefined) inputs.tbMoment.value = inp.tbMoment;
        if (inp.tbMomentAngle !== undefined) {
            inputs.tbMomentAngle.value = inp.tbMomentAngle;
            inputs.trackBarMomentAngle.value = inp.tbMomentAngle;
        }
        if (inp.tbForce !== undefined) inputs.tbForce.value = inp.tbForce;
    }

    updateRectangleList();
    updatePointList();
    updateAll();

    if (statusLabel) statusLabel.textContent = t('statusReady');
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            loadProjectData(JSON.parse(e.target.result));
        } catch (err) {
            console.error("Error parsing project file:", err);
            alert("Dosya okuma hatası!");
        }
        // Clear input to allow loading the same file again
        if (event.target && event.target.value) {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}

// === AÇILIŞ EKRANI (HAZIR MODELLER) ===
// Uygulama boş bir tuvalle açıldığında ne yapılacağı belli olmuyordu. Açılışta bir
// seçim ekranı çıkar: yeni model, dosya aç ya da hazır bir örnek.
//
// Örnekler dış merkezliğin birbirinden AYRI yönlerini gösterir (yalnız ölçü
// değişikliği değil): çekirdek sınırı, iki eksenli dış merkezlik, ağırlık merkezinin
// geometrik ortada olmaması, Ixy ≠ 0'da eğik tarafsız eksen, çok yük ve kesit dışı
// yük, moment ile dış merkezli yükün eşdeğerliği, dış merkezli çekme. Beklenen
// sonuçlar tests/startup.test.js'te bağımsız hesapla sınanır.
//
// Modeller okunaklı olsun diye x SAĞA, y YUKARI pozitif ve kendi merkezlerine göre
// yazılır; ızgaranın düzenine (x sola, y aşağı, dünya merkezi WORLD_SIZE/2)
// presetProjectData() çevirir. Birimler: mm, kN (+ çekme, − basınç), kNm.
//
// Kart görselleri SVG'dir ve MODELİN KENDİSİNDEN üretilir (presetThumbSVG); elle
// çizilmiş resim olsaydı ölçüler değiştiğinde sessizce yalan söylerdi.

const STARTUP_HIDE_KEY = 'eccentricityHideStartup';

const STARTUP_PRESETS = [
    {
        id: 'kern',
        name: 'Çekirdek Sınırı',
        desc: '200×300 · e = h/6 · kenarda σ = 0',
        rects: [[-100, -150, 100, 150]],
        loads: [{ x: 0, y: 50, P: -300 }]
    },
    {
        id: 'biaxial',
        name: 'İki Eksenli Dış Merkezlik',
        desc: '300×400 · e = (50, 50) mm · köşede çekme',
        rects: [[-150, -200, 150, 200]],
        loads: [{ x: 50, y: 50, P: -600 }]
    },
    {
        id: 'tsection',
        name: 'T Kesit',
        desc: 'Yük yükseklik ortasında, ağırlık merkezinde değil',
        rects: [[-100, 160, 100, 200], [-20, 0, 20, 160]],
        loads: [{ x: 0, y: 100, P: -144 }]
    },
    {
        id: 'lsection',
        name: 'L Kesit',
        desc: 'Yük tek yönde kaçık, tarafsız eksen eğik',
        rects: [[0, 0, 20, 150], [20, 0, 100, 20]],
        // Düşey kolun ekseninde, ağırlık merkezi yüksekliğinde (ȳ = ΣA·y / ΣA):
        // e_y = 0 olsun ki eğiklik yalnız Ixy'den gelsin
        loads: [{ x: 10, y: (3000 * 75 + 1600 * 10) / 4600, P: -100 }]
    },
    {
        id: 'corbel',
        name: 'Konsollu Kolon',
        desc: 'Merkezi yük + kesit dışında konsol yükü',
        rects: [[-150, -150, 150, 150]],
        loads: [{ x: 0, y: 0, P: -400 }, { x: 300, y: 0, P: -100 }]
    },
    {
        id: 'equiv',
        name: 'Moment ile Eşdeğerlik',
        desc: 'Ø200 · N + M ≡ e = M/N',
        circles: [{ x: 0, y: 0, r: 100 }],
        loads: [{ x: 0, y: 0, P: -200 }],
        moment: 10,
        momentAngle: 0
    },
    {
        id: 'notch',
        name: 'Çentikli Lama',
        desc: '60×20 net kesit · çekmede σ iki katı',
        rects: [[-30, -10, 30, 10]],
        // Yük çentiksiz lamanın (80×20) ekseninde: net kesitin merkezinden 10 mm kaçık
        loads: [{ x: 10, y: 0, P: 60 }]
    }
];

// Hazır modeli proje dosyası biçimine çevirir; yükleme dosya açmayla aynı yoldan
// (loadProjectData) geçer. Moment açıkça yazılır: yazılmasaydı paneldeki varsayılan
// 1.5 kNm sessizce hesaba girerdi.
function presetProjectData(p) {
    const gx = (x) => WORLD_SIZE_X / 2 - x;
    const gy = (y) => WORLD_SIZE_Y / 2 - y;
    return {
        version: '1.0',
        calcMode: calcMode,
        rectangles: (p.rects || []).map(([x1, y1, x2, y2]) => ({
            x1: Math.min(gx(x1), gx(x2)), y1: Math.min(gy(y1), gy(y2)),
            x2: Math.max(gx(x1), gx(x2)), y2: Math.max(gy(y1), gy(y2))
        })),
        circles: (p.circles || []).map(c => ({
            type: 'circle', cx: gx(c.x), cy: gy(c.y), r: c.r, subtype: 'full'
        })),
        holes: [],
        points: p.loads.map(l => ({ x: gx(l.x), y: gy(l.y), force: l.P })),
        inputs: {
            tbMoment: String(p.moment || 0),
            tbMomentAngle: String(p.momentAngle || 0)
        }
    };
}

// Kart metni: sözlükten (`preset_<id>` / `presetDesc_<id>`). t() eksik anahtarda
// anahtarın kendisini döndürdüğü için model tanımındaki Türkçe metne düşülür —
// kartta "preset_kern" yazması yerine.
function presetText(p, field) {
    const key = (field === 'name' ? 'preset_' : 'presetDesc_') + p.id;
    const s = t(key);
    return s === key ? p[field] : s;
}

// Kart görseli: modelin kendi geometrisinden SVG. Renkler tuval paletinden
// (getCanvasColors) gelir; kart, model yüklendiğinde tuvalde görüneni gösterir ve
// temayla birlikte değişir.
function presetThumbSVG(p) {
    const W = 220, H = 120, PAD = 14;
    const colors = getCanvasColors();
    const rects = p.rects || [], circs = p.circles || [];

    // Sınırlayıcı kutu: kesit + yükler (konsol yükü kesitin dışında olabilir)
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const inc = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    rects.forEach(r => { inc(r[0], r[1]); inc(r[2], r[3]); });
    circs.forEach(c => { inc(c.x - c.r, c.y - c.r); inc(c.x + c.r, c.y + c.r); });
    p.loads.forEach(l => inc(l.x, l.y));
    const s = Math.min((W - 2 * PAD) / (x1 - x0), (H - 2 * PAD) / (y1 - y0));
    const X = (x) => (W / 2 + (x - (x0 + x1) / 2) * s).toFixed(1);
    const Y = (y) => (H / 2 - (y - (y0 + y1) / 2) * s).toFixed(1);   // SVG'de y aşağı

    const shapes = [
        ...rects.map(r => `<rect x="${X(Math.min(r[0], r[2]))}" y="${Y(Math.max(r[1], r[3]))}" ` +
            `width="${(Math.abs(r[2] - r[0]) * s).toFixed(1)}" height="${(Math.abs(r[3] - r[1]) * s).toFixed(1)}"`),
        ...circs.map(c => `<circle cx="${X(c.x)}" cy="${Y(c.y)}" r="${(c.r * s).toFixed(1)}"`)
    ];
    // Önce kalın kenarlıklar, sonra dolgular: bitişik parçaların ortak kenarı örtülür,
    // tuvaldeki gibi yalnız birleşik kesitin dış çizgisi görünür
    const parts = [
        ...shapes.map(sh => `${sh} fill="none" stroke="${colors.sectionStroke}" stroke-width="3"/>`),
        ...shapes.map(sh => `${sh} fill="${colors.sectionFill}"/>`)
    ];

    // Merkezi moment: tuvaldeki çift oklu moment vektörünün küçük karşılığı. Izgarada
    // x sola pozitif olduğundan φ açısı ekranda (−cos φ, +sin φ) yönünü gösterir.
    if (p.moment) {
        const phi = (p.momentAngle || 0) * DEG2RAD;
        const ux = -Math.cos(phi), uy = Math.sin(phi);
        const cx = +X(p.loads[0] ? p.loads[0].x : 0), cy = +Y(p.loads[0] ? p.loads[0].y : 0);
        const len = Math.min(x1 - x0, y1 - y0) * s * 0.42;
        const ex = cx + ux * len, ey = cy + uy * len;
        const head = (tx, ty) => {
            const a = Math.atan2(uy, ux), hl = 7, ha = Math.PI / 6;
            return `<path d="M ${(tx - hl * Math.cos(a - ha)).toFixed(1)} ${(ty - hl * Math.sin(a - ha)).toFixed(1)} ` +
                `L ${tx.toFixed(1)} ${ty.toFixed(1)} L ${(tx - hl * Math.cos(a + ha)).toFixed(1)} ${(ty - hl * Math.sin(a + ha)).toFixed(1)}" ` +
                `fill="none" stroke="${MOMENT_VECTOR_COLOR}" stroke-width="2"/>`;
        };
        parts.push(`<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" ` +
            `stroke="${MOMENT_VECTOR_COLOR}" stroke-width="2.5"/>`);
        parts.push(head(ex, ey), head(ex - ux * 6, ey - uy * 6));
    }

    // Noktasal kuvvetler tuvaldeki renkle
    p.loads.forEach(l => {
        parts.push(`<circle cx="${X(l.x)}" cy="${Y(l.y)}" r="4" fill="${POINT_LOAD_COLOR}" ` +
            `stroke="${colors.background}" stroke-width="1"/>`);
    });

    const label = presetText(p, 'name').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" ` +
        `preserveAspectRatio="xMidYMid meet" role="img" aria-label="${label}">${parts.join('')}</svg>`;
}

// Modeli dosya açmayla aynı yoldan yükler, sonra görünümü modele sığdırır
function applyStartupPreset(p) {
    loadProjectData(presetProjectData(p));
    fitToScreen();
}

function shouldShowStartup() {
    return prefGet(STARTUP_HIDE_KEY) !== '1';
}

function isStartupModalOpen() {
    const m = document.getElementById('startupModal');
    return !!m && m.style.display !== 'none';
}

function closeStartupModal() {
    const m = document.getElementById('startupModal');
    if (m) m.style.display = 'none';
}

function openStartupModal() {
    const m = document.getElementById('startupModal');
    if (!m) return;
    renderStartupPresets();
    m.style.display = 'flex';
}

// Kartlar data-i18n ile değil JS ile kurulur; applyTranslations() onlara dokunmaz.
// Dil ya da tema değişince bu fonksiyon yeniden çağrılmalıdır.
function renderStartupPresets() {
    const grid = document.getElementById('startupGrid');
    if (!grid) return;
    grid.innerHTML = '';
    STARTUP_PRESETS.forEach(p => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'startup-card';
        card.innerHTML =
            '<div class="startup-thumb">' + presetThumbSVG(p) + '</div>' +
            '<div class="startup-card-name"></div>' +
            '<div class="startup-card-desc"></div>';
        card.querySelector('.startup-card-name').textContent = presetText(p, 'name');
        card.querySelector('.startup-card-desc').textContent = presetText(p, 'desc');
        card.addEventListener('click', () => {
            closeStartupModal();
            applyStartupPreset(p);
        });
        grid.appendChild(card);
    });
}

function markStartupLang() {
    document.querySelectorAll('[data-startup-lang]').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-startup-lang') === currentLanguage);
    });
}

function initStartupModal() {
    const m = document.getElementById('startupModal');
    if (!m) return;

    document.getElementById('startupNew').addEventListener('click', () => {
        closeStartupModal();
        clearAll();
    });
    document.getElementById('startupOpen').addEventListener('click', () => {
        closeStartupModal();
        openProject();
    });
    document.getElementById('startupClose').addEventListener('click', closeStartupModal);
    m.addEventListener('click', (e) => { if (e.target === m) closeStartupModal(); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isStartupModalOpen()) closeStartupModal();
    });

    const cb = document.getElementById('startupHide');
    if (cb) {
        cb.checked = !shouldShowStartup();
        cb.addEventListener('change', () => prefSet(STARTUP_HIDE_KEY, cb.checked ? '1' : '0'));
    }

    // Ekrandaki dil düğmeleri sol paneldeki karşılığına tıklar: etkin dil işareti ve
    // açılır dil listesi tek yerden (setupEventListeners) güncellensin
    m.querySelectorAll('[data-startup-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
            const lang = btn.getAttribute('data-startup-lang');
            const panelBtn = document.querySelector(`.language-switcher button[data-lang="${lang}"]`);
            if (panelBtn) panelBtn.click(); else setLanguage(lang);
        });
    });
    window.addEventListener('languageChanged', () => {
        markStartupLang();
        if (isStartupModalOpen()) renderStartupPresets();
    });
    markStartupLang();

    if (shouldShowStartup()) openStartupModal();
}

// === LİSTE GÜNCELLEME ===
function updateRectangleList() {
    if (!listRectangles) return;
    listRectangles.innerHTML = '';
    rectangles.forEach((r, i) => {
        const option = document.createElement('option');
        option.textContent = `D${i + 1}`;
        option.value = i;
        listRectangles.appendChild(option);
    });
}

function updatePointList() {
    if (!listPoints) return;
    listPoints.innerHTML = '';
    points.forEach((p, i) => {
        const option = document.createElement('option');
        option.textContent = `N${i + 1} (${p.force} kN)`;
        option.value = i;
        listPoints.appendChild(option);
    });
}

function calculateShapeArea(shape) {
    if (shape.x1 !== undefined || shape.type === 'rect') {
        return Math.abs(shape.x1 - shape.x2) * Math.abs(shape.y1 - shape.y2);
    } else {
        const subtype = shape.subtype || 'full';
        const fullArea = Math.PI * shape.r * shape.r;
        if (subtype.startsWith('half')) return fullArea / 2;
        if (subtype.startsWith('quarter')) return fullArea / 4;
        return fullArea;
    }
}

function updateShapesList() {
    const list = document.getElementById('shapesList');
    const container = document.getElementById('shapesListSection');
    if (!list) return;
    list.innerHTML = '';

    const allItems = [];

    rectangles.forEach((shape, i) => {
        allItems.push({ type: 'rectangle', index: i, label: `D${i + 1}`, shape });
    });

    circles.forEach((shape, i) => {
        let prefix = 'Yu'; // Yuvarlak
        if (shape.subtype?.startsWith('half')) prefix = 'Ya'; // Yarım
        if (shape.subtype?.startsWith('quarter')) prefix = 'Çe'; // Çeyrek
        allItems.push({ type: 'circle', index: i, label: `${prefix}${i + 1}`, shape });
    });

    holes.forEach((shape, i) => {
        let prefix = 'H'; // Hole (Delik)
        if (shape.type === 'circle') {
            prefix = 'HYu';
            if (shape.subtype?.startsWith('half')) prefix = 'HYa';
            if (shape.subtype?.startsWith('quarter')) prefix = 'HÇe';
        }
        allItems.push({ type: 'hole', index: i, label: `${prefix}${i + 1}`, shape });
    });

    allItems.forEach(item => {
        const div = document.createElement('div');
        div.className = 'shape-item';
        if (selectedElement && selectedElement.type === item.type && selectedElement.index === item.index) {
            div.classList.add('selected');
        }

        const nameSpan = document.createElement('span');
        nameSpan.className = 'shape-name';
        nameSpan.textContent = item.label;

        const areaSpan = document.createElement('span');
        areaSpan.className = 'shape-area';
        const areaVal = calculateShapeArea(item.shape);
        areaSpan.textContent = formatNumber(areaVal) + ' mm²';

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete-shape';
        deleteBtn.innerHTML = '×';
        deleteBtn.title = 'Sil';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            if (item.type === 'rectangle') {
                rectangles.splice(item.index, 1);
            } else if (item.type === 'circle') {
                circles.splice(item.index, 1);
            } else if (item.type === 'hole') {
                holes.splice(item.index, 1);
            }
            clearElementSelection();
            hesapla();
            draw();
        };

        const textContainer = document.createElement('div');
        textContainer.style.display = 'flex';
        textContainer.style.flexDirection = 'column';
        textContainer.appendChild(nameSpan);
        textContainer.appendChild(areaSpan);

        div.appendChild(textContainer);
        div.appendChild(deleteBtn);

        div.onclick = (e) => {
            e.stopPropagation();
            selectElement(item.type, item.index);
            if (!editMode) {
                editMode = true;
                const btnEditMode = document.getElementById('btnEditMode');
                if (btnEditMode) btnEditMode.classList.add('active');
                setTool('move');
            }
        };

        list.appendChild(div);
    });

    if (container) {
        container.style.display = allItems.length > 0 ? 'block' : 'none';
    }
}

function updateForcesList() {
    const list = document.getElementById('forcesList');
    const container = document.getElementById('forcesListSection');
    if (!list || !container) return;
    list.innerHTML = '';

    if (points.length === 0) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';

    points.forEach((p, i) => {
        const div = document.createElement('div');
        div.className = 'shape-item';
        if (selectedElement && selectedElement.type === 'point' && selectedElement.index === i) {
            div.classList.add('selected');
        }

        const nameSpan = document.createElement('span');
        nameSpan.className = 'shape-name';
        nameSpan.textContent = `Fz${i + 1}`;

        const valueSpan = document.createElement('span');
        valueSpan.className = 'shape-area';
        valueSpan.textContent = `${p.force} kN`;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete-shape';
        deleteBtn.innerHTML = '×';
        deleteBtn.title = 'Sil';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            points.splice(i, 1);
            clearElementSelection();
            hesapla();
            draw();
        };

        const textContainer = document.createElement('div');
        textContainer.style.display = 'flex';
        textContainer.style.flexDirection = 'column';
        textContainer.appendChild(nameSpan);
        textContainer.appendChild(valueSpan);

        // Uygulama noktasının G'ye göre koordinatları (tuval eksenleri). Liste her hesaptan sonra
        // (updateOutputs) yeniden kurulduğundan nokta taşınınca ya da kesit değişince güncel kalır.
        const coords = loadCoordsFromCentroid(p);
        if (coords) {
            const coordSpan = document.createElement('span');
            coordSpan.className = 'shape-area load-coords';
            coordSpan.textContent = formatLoadCoords(coords);
            coordSpan.title = t('loadCoordsHint');
            textContainer.appendChild(coordSpan);
        }

        div.appendChild(textContainer);
        div.appendChild(deleteBtn);

        div.onclick = (e) => {
            e.stopPropagation();
            selectElement('point', i);
            if (!editMode) {
                editMode = true;
                const btnEditMode = document.getElementById('btnEditMode');
                if (btnEditMode) btnEditMode.classList.add('active');
                setTool('move');
            }
        };

        list.appendChild(div);
    });
}

// === HESAPLAMA FONKSİYONLARI ===
// === HESAPLAMA FONKSİYONLARI ===
function checkIntersectionExists() {
    // Sadece Katı-Katı çakışmalarını kontrol et
    // (Delikler çakışabilir veya katıları delebilir, bu normaldir)
    
    // 1. Rectangle - Rectangle
    for (let i = 0; i < rectangles.length; i++) {
        for (let j = i + 1; j < rectangles.length; j++) {
            if (rectsIntersect(rectangles[i], rectangles[j])) return true;
        }
    }

    // 2. Circle - Circle
    for (let i = 0; i < circles.length; i++) {
        for (let j = i + 1; j < circles.length; j++) {
            const c1 = circles[i];
            const c2 = circles[j];
            const dx = c1.cx - c2.cx;
            const dy = c1.cy - c2.cy;
            const dist = Math.sqrt(dx*dx + dy*dy);
            // Basit kontrol: Merkezler arası mesafe < (r1 + r2)
            // Daha hassas kontrol (Yarım/Çeyrek daireler için) gerekebilir ama
            // şimdilik bounding circle kontrolü yeterli mi?
            // "Asla çakışamaz" dediği için katıların herhangi bir noktada örtüşmesi yasak.
            // Bounding Circle çakışması kesin çakışma demek değildir (Subtype varsa).
            // Ancak tam daireler için kesin. Subtype için bounding box kontrolü daha iyi olabilir.
            
            // Subtype varsa, Bounding Box kontrolü yapalım
            if (shapesIntersect(c1, c2)) return true;
        }
    }

    // 3. Rectangle - Circle
    for (let i = 0; i < rectangles.length; i++) {
        for (let j = 0; j < circles.length; j++) {
            if (shapesIntersect(rectangles[i], circles[j])) return true;
        }
    }

    return false;
}

function isPointStrictlyInside(px, py, shape) {
    const eps = 1e-5;
    if (shape.x1 !== undefined) { // Rect
        const x1 = Math.min(shape.x1, shape.x2);
        const x2 = Math.max(shape.x1, shape.x2);
        const y1 = Math.min(shape.y1, shape.y2);
        const y2 = Math.max(shape.y1, shape.y2);
        return px > x1 + eps && px < x2 - eps && py > y1 + eps && py < y2 - eps;
    } else { // Circle/Arc
        const dx = px - shape.cx;
        const dy = py - shape.cy;
        const distSq = dx * dx + dy * dy;
        const r = shape.r;
        
        if (distSq >= (r - eps) * (r - eps)) return false;

        const subtype = shape.subtype || 'full';
        if (subtype === 'full') return true;

        if (subtype === 'half-top') return py < shape.cy - eps;
        if (subtype === 'half-bottom') return py > shape.cy + eps;
        if (subtype === 'half-left') return px > shape.cx + eps; 
        if (subtype === 'half-right') return px < shape.cx - eps; 

        // Quarters
        // TR: Top & Right
        if (subtype === 'quarter-tr') return px < shape.cx - eps && py < shape.cy - eps;
        // TL: Top & Left
        if (subtype === 'quarter-tl') return px > shape.cx + eps && py < shape.cy - eps;
        // BL: Bottom & Left
        if (subtype === 'quarter-bl') return px > shape.cx + eps && py > shape.cy + eps;
        // BR: Bottom & Right
        if (subtype === 'quarter-br') return px < shape.cx - eps && py > shape.cy + eps;

        return true;
    }
}

function detailedShapeIntersection(s1, s2) {
    // Get overlap bbox
    const b1 = getShapeBBox(s1);
    const b2 = getShapeBBox(s2);

    const ix1 = Math.max(b1.x1, b2.x1);
    const ix2 = Math.min(b1.x2, b2.x2);
    const iy1 = Math.max(b1.y1, b2.y1);
    const iy2 = Math.min(b1.y2, b2.y2);

    // Strict overlap size check (Must have Area)
    if (ix2 - ix1 < 1e-4 || iy2 - iy1 < 1e-4) return false;

    // Check center points first (optimization)
    const midX = (ix1 + ix2) / 2;
    const midY = (iy1 + iy2) / 2;
    if (isPointStrictlyInside(midX, midY, s1) && isPointStrictlyInside(midX, midY, s2)) return true;

    // Adaptive step size
    // If overlap is small, use finer step to avoid missing it due to strict edge exclusion
    let step = 2;
    if (ix2 - ix1 < 4 || iy2 - iy1 < 4) step = 0.5;

    for (let x = ix1; x <= ix2; x += step) {
        for (let y = iy1; y <= iy2; y += step) {
            if (isPointStrictlyInside(x, y, s1) && isPointStrictlyInside(x, y, s2)) {
                return true;
            }
        }
    }
    
    return false;
}

function shapesIntersect(s1, s2) {
    // Genel Bounding Box Kontrolü
    const b1 = getShapeBBox(s1);
    const b2 = getShapeBBox(s2);

    if (b1.x2 <= b2.x1 || b1.x1 >= b2.x2 || b1.y2 <= b2.y1 || b1.y1 >= b2.y2) {
        return false;
    }

    // Both are Full Circle -> Analytic Check
    if (s1.cx !== undefined && s2.cx !== undefined && 
        (!s1.subtype || s1.subtype === 'full') && 
        (!s2.subtype || s2.subtype === 'full')) {
        
        const dist = Math.sqrt(Math.pow(s1.cx - s2.cx, 2) + Math.pow(s1.cy - s2.cy, 2));
        return dist < (s1.r + s2.r) - 1e-5;
    }
    
    // Dar faz: kesin örtüşme ALANI (poly_utils.js). Kesit özellikleri kapalı formdadır ve katıların
    // kesişmemesine dayanır; aşağıdaki nokta örnekleme adımdan ince dilim örtüşmeleri kaçırır.
    if (typeof shapesOverlapExact === 'function') {
        const exact = shapesOverlapExact(s1, s2);
        if (exact !== null) return exact;
    }

    // PolyBool yoksa (CDN açılmadı) örnekleme yöntemine düş.
    // For all other cases (Rect vs Partial, Partial vs Partial, Rect vs FullCircle?),
    // use detailed sampling to respect visual shapes.
    return detailedShapeIntersection(s1, s2);
}

function getShapeBBox(s) {
    if (s.x1 !== undefined) {
        return {
            x1: Math.min(s.x1, s.x2), x2: Math.max(s.x1, s.x2),
            y1: Math.min(s.y1, s.y2), y2: Math.max(s.y1, s.y2)
        };
    } else {
        // Circle BBox based on subtype
        const cx = s.cx, cy = s.cy, r = s.r;
        const subtype = s.subtype || 'full';
        let x1=cx-r, x2=cx+r, y1=cy-r, y2=cy+r;
        
        if (subtype === 'half-top') { y2 = cy; }
        else if (subtype === 'half-bottom') { y1 = cy; }
        else if (subtype === 'half-left') { x1 = cx; } // Left part is Right in Grid? No. Left part (larger X) -> x1=cx, x2=cx+r
        // WAIT. Grid X-left. Larger X is Left.
        // half-left: px >= cx. Bounds [cx, cx+r]. Correct.
        else if (subtype === 'half-right') { x2 = cx; } // Right part (smaller X) -> [cx-r, cx].
        
        // Similar for quarters...
        // For simplicity, using Full Circle BBox is safer (over-conservative) but might annoy user.
        // Let's use Full Circle BBox for safety against complex shapes checks for now.
        // Correct BB logic is implemented in drawDimensions, can copy if needed.
        // Keeping it simple: Full BBox for intersection check
        return { x1: cx-r, x2: cx+r, y1: cy-r, y2: cy+r };
    }
}

function rectCircleIntersect(rect, circle) {
    const rx = Math.min(rect.x1, rect.x2);
    const ry = Math.min(rect.y1, rect.y2);
    const rw = Math.abs(rect.x2 - rect.x1);
    const rh = Math.abs(rect.y2 - rect.y1);
    
    // Find closest point on rect to circle center
    let testX = circle.cx;
    let testY = circle.cy;
    
    if (circle.cx < rx) testX = rx;
    else if (circle.cx > rx+rw) testX = rx+rw;
    
    if (circle.cy < ry) testY = ry;
    else if (circle.cy > ry+rh) testY = ry+rh;
    
    const distX = circle.cx - testX;
    const distY = circle.cy - testY;
    const distance = Math.sqrt(distX*distX + distY*distY);
    
    // Strict inequality: Tangent (distance == r) is NOT intersection
    return distance < circle.r - 1e-5;
}

function resetCalcResults() {
    calc.area = 0;
    calc.centroidX = 0; calc.centroidY = 0;
    calc.Ix = 0; calc.Iy = 0; calc.Ixy = 0;
    calc.I1 = 0; calc.I2 = 0; calc.phi = 0;
    
    calc.xMin = 0; calc.xMax = 0; calc.yMin = 0; calc.yMax = 0;
    
    calc.sigmaMax = 0; calc.sigmaMin = 0;
    calc.Gx = calc.Gy = 0;
    calc.neutralPhi = 0; calc.neutralXt = 0; calc.neutralYt = 0;
    calc.moment = 0; calc.totalForce = 0;
    
    // Reset points
    calc.maxStressPoint = null;
    calc.minStressPoint = null;
    
    // Note: Inputs are not reset, just results.
}

function hesapla() {
    // Check for intersections
    if (checkIntersectionExists()) {
        resetCalcResults();
        updateOutputs();
         // 3D görünümü güncelle (boş/hatalı)
        if (typeof window.update3DVisualization === 'function') {
            window.update3DVisualization();
        }
        return;
    }

    // Bu sayfa sadece dış merkezlik modundadır
    hesaplaDisMerkezlik();

    hesaplaRotasyon();
    updateOutputs();

    // 3D görünümü güncelle
    if (typeof window.update3DVisualization === 'function') {
        window.update3DVisualization();
    }
}

function isPointInShape(px, py, shape) {
    if (shape.x1 !== undefined || shape.type === 'rect') { // Rect
        const x1 = Math.min(shape.x1, shape.x2);
        const x2 = Math.max(shape.x1, shape.x2);
        const y1 = Math.min(shape.y1, shape.y2);
        const y2 = Math.max(shape.y1, shape.y2);
        return px >= x1 && px <= x2 && py >= y1 && py <= y2;
    } else { // Circle or Arc
        const dx = px - shape.cx;
        const dy = py - shape.cy;
        const distSq = dx * dx + dy * dy;
        if (distSq > shape.r * shape.r) return false;

        const subtype = shape.subtype || 'full';
        if (subtype === 'full') return true;

        // Grid Coordinate System: X-left (larger X = more left), Y-down (larger Y = more down)
        // half-top: py <= cy (Smaller Y)
        // half-bottom: py >= cy (Larger Y)
        // half-right: px <= cx (Smaller X - Right side)
        // half-left: px >= cx (Larger X - Left side)

        if (subtype === 'half-top') return py <= shape.cy;
        if (subtype === 'half-bottom') return py >= shape.cy;
        if (subtype === 'half-right') return px <= shape.cx;
        if (subtype === 'half-left') return px >= shape.cx;

        // Quarter circles
        // TR: Top (<= cy) and Right (<= cx)
        if (subtype === 'quarter-tr') return px <= shape.cx && py <= shape.cy;
        // TL: Top (<= cy) and Left (>= cx)
        if (subtype === 'quarter-tl') return px >= shape.cx && py <= shape.cy;
        // BL: Bottom (>= cy) and Left (>= cx)
        if (subtype === 'quarter-bl') return px >= shape.cx && py >= shape.cy;
        // BR: Bottom (>= cy) and Right (<= cx)
        if (subtype === 'quarter-br') return px <= shape.cx && py >= shape.cy;

        return true;
    }
}
function hesaplaAtalet() {
    rectangles = rectangles || [];
    circles = circles || [];
    holes = holes || [];

    // 1. Determine Bounding Box (Based on solids only)
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    
    // Solids define the outer bounds
    const solids = [...rectangles, ...circles];

    if (solids.length === 0) {
        calc.area = 0; calc.Ix = 0; calc.Iy = 0; calc.Ixy = 0;
        calc.centroidX = 0; calc.centroidY = 0;
        return;
    }

    // KAPALI FORM (poly_utils.js: sectionProperties): alan, ağırlık merkezi ve atalet momentleri parçaların
    // integrallerinden TAM bulunur. Aşağıdaki 1 mm'lik hücre integrali yalnız yedektir: PolyBool gereken
    // bir boşluk durumunda PolyBool yüklenmediyse (sectionProperties null döner) çalışır.
    const exact = sectionProperties(rectangles, circles, holes);
    if (exact && exact.area > 0) {
        calc.area = exact.area;
        calc.centroidX = exact.centroidX; calc.centroidY = exact.centroidY;
        calc.Ix = exact.Ix; calc.Iy = exact.Iy; calc.Ixy = exact.Ixy;
        calc.xMin = exact.xMin; calc.xMax = exact.xMax; calc.yMin = exact.yMin; calc.yMax = exact.yMax;
        hesaplaAsalAtalet();
        return;
    }

    solids.forEach(s => {
        if (s.x1 !== undefined) {
            // Rectangle
            minX = Math.min(minX, s.x1, s.x2);
            maxX = Math.max(maxX, s.x1, s.x2);
            minY = Math.min(minY, s.y1, s.y2);
            maxY = Math.max(maxY, s.y1, s.y2);
        } else if (s.cx !== undefined) {
            // Circle/Arc
            minX = Math.min(minX, s.cx - s.r);
            maxX = Math.max(maxX, s.cx + s.r);
            minY = Math.min(minY, s.cy - s.r);
            maxY = Math.max(maxY, s.cy + s.r);
        }
    });

    // Holes only for numerical integration grid expansion (already inside total grid calculation)
    // However, for the 'calc.xMin/Max' used in dimensioning, solids are enough.
    const allShapes = [...rectangles, ...circles, ...holes]; // used for step loop if needed, but we use startX/startY based on minX...


    // 2. Numerical Integration
    // Resolution: 1 unit step (Grid spacing is 10).
    const step = 1;
    const dA = step * step;

    let totalArea = 0;
    let sumAx = 0;
    let sumAy = 0;

    let sumIx_origin = 0;
    let sumIy_origin = 0;
    let sumIxy_origin = 0;

    // Reset Material Bounds
    let mMinX = Infinity, mMaxX = -Infinity, mMinY = Infinity, mMaxY = -Infinity;

    // Expand bounds slightly to ensure coverage
    const startX = Math.floor(minX) - 1;
    const endX = Math.ceil(maxX) + 1;
    const startY = Math.floor(minY) - 1;
    const endY = Math.ceil(maxY) + 1;

    for (let x = startX + step / 2; x < endX; x += step) {
        for (let y = startY + step / 2; y < endY; y += step) {

            // Check Inside Positive
            let isInsideSolid = false;
            for (const s of rectangles) {
                if (isPointInShape(x, y, s)) { isInsideSolid = true; break; }
            }
            if (!isInsideSolid) {
                for (const s of circles) {
                    if (isPointInShape(x, y, s)) { isInsideSolid = true; break; }
                }
            }

            if (!isInsideSolid) continue;

            // Check Inside Negative
            let isInsideHole = false;
            for (const h of holes) {
                if (isPointInShape(x, y, h)) { isInsideHole = true; break; }
            }

            if (isInsideHole) continue;

            // Point is Material
            totalArea += dA;
            sumAx += dA * x;
            sumAy += dA * y;

            sumIx_origin += dA * y * y;
            sumIy_origin += dA * x * x;
            sumIxy_origin += dA * x * y;

            // Update Material Bounds
            if (x < mMinX) mMinX = x;
            if (x > mMaxX) mMaxX = x;
            if (y < mMinY) mMinY = y;
            if (y > mMaxY) mMaxY = y;
        }
    }

    calc.area = totalArea;
    
    if (totalArea > 0) {
        calc.centroidX = sumAx / totalArea;
        calc.centroidY = sumAy / totalArea;
        
        // Exact Material Bounds
        calc.xMin = mMinX - step/2;
        calc.xMax = mMaxX + step/2;
        calc.yMin = mMinY - step/2;
        calc.yMax = mMaxY + step/2;

        // Parallel Axis Theorem to shift to Centroid
        calc.Ix = sumIx_origin - totalArea * calc.centroidY * calc.centroidY;
        calc.Iy = sumIy_origin - totalArea * calc.centroidX * calc.centroidX;
        calc.Ixy = sumIxy_origin - totalArea * calc.centroidX * calc.centroidY;
    } else {
        calc.centroidX = 0; calc.centroidY = 0;
        calc.Ix = 0; calc.Iy = 0; calc.Ixy = 0;
        calc.xMin = 0; calc.xMax = 0; calc.yMin = 0; calc.yMax = 0;
    }

    hesaplaAsalAtalet();
}

// Asal atalet momentleri ve asal eksen açısı (calc.Ix, Iy, Ixy'den)
function hesaplaAsalAtalet() {
    if (calc.area > 0) {
        const Iavg = (calc.Ix + calc.Iy) / 2;
        const R = Math.sqrt(Math.pow((calc.Ix - calc.Iy) / 2, 2) + Math.pow(calc.Ixy, 2));
        calc.I1 = Iavg + R;
        calc.I2 = Iavg - R;

        // Use atan2 to handle Ix == Iy case correctly (e.g. L-section -> 45 deg)
        calc.phi = Math.atan2(-2 * calc.Ixy, calc.Ix - calc.Iy) / 2 * RAD2DEG;
    }
}

// hesaplaEgilme bu sayfada kullanılmaz (sadece dış merkezlik modu)

function hesaplaDisMerkezlik() {
    // Önce atalet hesabı
    hesaplaAtalet();

    if (calc.area === 0) return;

    // Toplam kuvvet ve momentler
    let totalForce = 0;
    let momentFX = 0;
    let momentFY = 0;

    points.forEach(p => {
        // İşaret konvansiyonu: + çekme, - basınç
        // Kullanıcı + yükün ÇEKME (Pozitif Sigma) olmasını istiyor.
        // Orijinal kodda +force -> +sigma (çekme) üretiyordu. Buna geri dönüyoruz.
        const forceN = p.force * 1000; // kN -> N
        totalForce += forceN;
        momentFX += forceN * (calc.centroidY - p.y);
        momentFY -= forceN * (calc.centroidX - p.x); // Orijinal formül (Stres için doğru)
    });

    // Harici merkezi moment (Input kNm -> Nmm)
    const extM = parseFloat(inputs.tbMoment.value) || 0;
    const extAngle = parseFloat(inputs.tbMomentAngle.value) || 0;
    const Mx_ext = extM * 1e6 * Math.cos(extAngle * DEG2RAD);
    const My_ext = extM * 1e6 * Math.sin(extAngle * DEG2RAD);

    // MOMENT İŞARET KURALI
    // Panelde ve okta gösterilen moment (calc.momentX/Y), ızgara eksenlerinde (x sola, y aşağı) SAĞ EL KURALI
    // vektörüdür ve Eğilme uygulamasıyla aynıdır: ek moment M·(cos φ, sin φ) olduğu gibi girer, kuvvetin
    // momenti −momentFX / −momentFY'dir. Gerilme formülü (calculateStresses: σ = Gx·x + Gy·y + N/A,
    // Gx = (Mx·Ixy + My·Ix)/det, Gy = −(Mx·Iy + My·Ixy)/det) bu vektörün TERSİYLE yazılmıştır
    // (VB'deki Hesap.vb biçimi); bu yüzden gerilmede kullanılan "fiziksel" moment, gösterilenin tam tersidir.
    // Eskiden kuvvet kısmı çevriliyor, ek moment çevrilmiyordu: kuvvet + ek momentte panel 30 kNm gösterirken
    // gerilmede 15 − 15 = 0 kullanılıyordu (gerilmeler düzgün çıkıyordu); aynı M, φ girdisi Eğilme'de ters yüzü çekiyordu.
    calc.totalForce = totalForce;
    calc.momentX = -momentFX + Mx_ext;
    calc.momentY = -momentFY + My_ext;
    calc.moment = Math.sqrt(calc.momentX * calc.momentX + calc.momentY * calc.momentY);

    // Moment açısı (Toplam moment için)
    if (Math.abs(calc.momentX) > 1e-10) {
        let angle = Math.atan(Math.abs(calc.momentY / calc.momentX)) * RAD2DEG;
        if (calc.momentX > 0) {
            calc.momentAngle = calc.momentY > 0 ? angle : 360 - angle;
        } else {
            calc.momentAngle = calc.momentY > 0 ? 180 - angle : 180 + angle;
        }
    } else {
        calc.momentAngle = calc.momentY > 0 ? 90 : 270;
    }

    // Sol paneldeki Mx ve My inputlarını güncelle (dış merkezlik modu)
    if (inputs.tbMomentX) inputs.tbMomentX.value = (Mx_ext / 1e6).toFixed(2);
    if (inputs.tbMomentY) inputs.tbMomentY.value = (My_ext / 1e6).toFixed(2);

    // Gerilme ve tarafsız eksen aynı "fiziksel" momentle hesaplanır (tarafsız eksen σ = 0 yeridir): gösterilen
    // momentin tersi, yani calc.momentX/Y = −physicalMomentX/Y (yukarıdaki işaret kuralı).
    const physicalMomentX = momentFX - Mx_ext;
    const physicalMomentY = momentFY - My_ext;

    // Tarafsız eksen (VB projesindeki Hesap.vb referans alınarak)
    const Ix = calc.Ix, Iy = calc.Iy, Ixy = calc.Ixy;
    const Mx = physicalMomentX;
    const My = physicalMomentY; // DİKKAT: calc.momentY değil!

    // VB: tanNeutfi = ...
    let tanNeutPhi;
    const denom = Mx * Iy + My * Ixy;
    if (Math.abs(denom) < 1e-10) {
        tanNeutPhi = 1e10;
    } else {
        tanNeutPhi = (Mx * Ixy + My * Ix) / denom;
    }

    // Doğru açı: tan(phi) = -Gx / Gy
    calc.neutralPhi = Math.atan(tanNeutPhi) * RAD2DEG;

    // Tarafsız eksenin eksenleri kestiği noktalar (ızgara eksenlerinde, G'ye göre: x sola, y aşağı +).
    // σ = Gx·x + Gy·y + N/A (calculateStresses); σ = 0 ile y = 0 → x_t = −(N/A)/Gx, x = 0 → y_t = −(N/A)/Gy.
    // Gx = (Mx·Ixy + My·Ix)/det, Gy = −(Mx·Iy + My·Ixy)/det olduğundan x_t'nin önünde eksi vardır; eskiden
    // yoktu ve panel x_t'yi ters işaretle gösteriyordu (çizim getNeutralAxisAnchor'da bunu telafi ediyordu).
    const A = calc.area;
    const det = Ix * Iy - Ixy * Ixy;

    if (Math.abs(Mx * Ixy + My * Ix) > 1e-10) {
        calc.neutralXt = -totalForce * det / (A * (Mx * Ixy + My * Ix));
    } else {
        calc.neutralXt = Infinity;
    }

    if (Math.abs(Mx * Iy + My * Ixy) > 1e-10) {
        calc.neutralYt = totalForce * det / (A * (Mx * Iy + My * Ixy));
    } else {
        calc.neutralYt = Infinity;
    }

    // Gerilmeler
    const sigmaN = totalForce / A; // Normal kuvvetten gerilme
    calculateStresses(Mx, My, sigmaN);
}

function calculateStresses(Mx, My, sigmaN) {
    const Ix = calc.Ix, Iy = calc.Iy, Ixy = calc.Ixy;
    const det = Ix * Iy - Ixy * Ixy;

    if (det === 0) {
        calc.sigmaMax = calc.sigmaMin = 0;
        calc.Gx = calc.Gy = 0;
        return;
    }

    // Tüm köşe noktalarında gerilme hesapla
    let sigmas = [];

    // Calculate Gradient Coefficients based on VB project (Hesap.vb)
    // sigma = [(Mx * Ixy + My * Ix) / det] * x + [-(Mx * Iy + My * Ixy) / det] * y + sigmaN
    const Gx = (Mx * Ixy + My * Ix) / det;
    const Gy = -(Mx * Iy + My * Ixy) / det;
    calc.Gx = Gx;
    calc.Gy = Gy;

    rectangles.forEach(r => {
        const corners = [
            { x: r.x1, y: r.y1 },
            { x: r.x1, y: r.y2 },
            { x: r.x2, y: r.y1 },
            { x: r.x2, y: r.y2 }
        ];

        corners.forEach(c => {
            const dx = c.x - calc.centroidX;
            const dy = c.y - calc.centroidY;

            // Use the pre-calculated gradient coefficients
            const sigma = Gx * dx + Gy * dy + sigmaN;
            sigmas.push({ x: c.x, y: c.y, sigma: sigma });
        });
    });

    circles.forEach(c => {
        const subtype = c.subtype || 'full';
        let start = 0, end = Math.PI * 2;
        
        // Açıları belirle (Grid koordinat sistemine göre: 0.5PI=Top, 1.5PI=Bottom)
        switch (subtype) {
            case 'half-top': start = Math.PI; end = 0; break; // Grid Top (Small Y): PI->0 (Right->Left via Top) - Correct
            case 'half-bottom': start = 0; end = Math.PI; break; // Grid Bottom (Large Y): 0->PI (Left->Right via Bottom) - Correct
            case 'half-left': start = 1.5 * Math.PI; end = 0.5 * Math.PI; break; // Grid Left (Large X): 1.5PI(Top)->0.5PI(Bot) via 0(Left)
            case 'half-right': start = 0.5 * Math.PI; end = 1.5 * Math.PI; break; // Grid Right (Small X): 0.5PI(Bot)->1.5PI(Top) via PI(Right)
            case 'quarter-tr': start = Math.PI; end = 1.5 * Math.PI; break; // Grid Top-Right (Small Y, Small X): PI->1.5PI
            case 'quarter-tl': start = 1.5 * Math.PI; end = 0; break; // Grid Top-Left (Small Y, Large X): 1.5PI->0
            case 'quarter-bl': start = 0; end = 0.5 * Math.PI; break; // Grid Bottom-Left (Large Y, Large X): 0->0.5PI
            case 'quarter-br': start = 0.5 * Math.PI; end = Math.PI; break; // Grid Bottom-Right (Large Y, Small X): 0.5PI->PI"
            default: start = 0; end = Math.PI * 2;
        }

        // Aday noktalar listesi
        let candidatePoints = [];

        // 1. Köşe Noktaları (Merkez + Yay Uçları)
        // Full daire için merkez bir köşe değildir ama algoritma zarar vermez.
        // Ancak full dairede yay uçları (start/end) 0 ve 2PI, yani aynı nokta (sağ taraf).
        if (subtype !== 'full') {
            candidatePoints.push({ x: c.cx, y: c.cy }); // Merkez (Sector vertex)
            candidatePoints.push({ x: c.cx + c.r * Math.cos(start), y: c.cy + c.r * Math.sin(start) });
            candidatePoints.push({ x: c.cx + c.r * Math.cos(end), y: c.cy + c.r * Math.sin(end) });
        }

        // 2. Teğet Noktaları (Gradient yönündeki uç noktalar)
        const gradMag = Math.sqrt(Gx * Gx + Gy * Gy);

        if (gradMag > 1e-10) {
            // Teğet noktalarının açıları
            // P1: Gradient yönü
            const theta1 = Math.atan2(Gy, Gx);
            // P2: Gradient tersi
            const theta2 = Math.atan2(-Gy, -Gx);

            // Noktaları kontrol et: Yay üzerinde mi?
            [theta1, theta2].forEach(theta => {
                // Normalize theta to [0, 2PI)
                let normTheta = theta % (2 * Math.PI);
                if (normTheta < 0) normTheta += 2 * Math.PI;

                // Normalize start/end for comparison checks
                // Arc is drawn Clockwise from start to end.
                // It means acceptable range is [start, end] traversing CW.
                // Examples:
                // start=PI, end=0 (Top half). CW goes PI->1.5PI->2PI(0).
                // So valid if angle >= PI || angle <= 0.
                


                let inArc = false;
                const eps = 1e-9;
                if (subtype === 'full') {
                    inArc = true;
                } else {
                    let nt = normTheta;
                    const eps = 1e-9;
                    // Grid Coordinate System: X-left (larger X = Left), Y-down (larger Y = Bottom)
                    // Angles (CW): 0(Left/Start Grid) -> 0.5PI(Bot) -> PI(Right) -> 1.5PI(Top) ???
                    // WAIT. Math.cos(0)=1 -> +X (Left). Math.sin(0.5PI)=1 -> +Y (Bottom).
                    // So: 0=Left, 0.5PI=Bottom, PI=Right, 1.5PI=Top.

                    if (subtype === 'half-top') {
                        // Top: 1.5PI is Top. Range: PI(Right) to 0(Left) via Top. 
                        // Angle: PI to 2PI (if 0 is 2PI). Or just check Sin < 0? No, checking arc range.
                        // Range: [PI, 2PI] (or [PI, 0] wrapping).
                        inArc = (nt >= Math.PI - eps || nt <= eps); 
                    } else if (subtype === 'half-bottom') {
                        // Bottom: 0.5PI is Bottom. Range: 0(Left) to PI(Right) via Bottom.
                        // Range: [0, PI].
                        inArc = (nt >= -eps && nt <= Math.PI + eps);
                    } else if (subtype === 'half-left') {
                        // Left: 0 is Left. Range: 1.5PI(Top) to 0.5PI(Bot) via Left.
                        // Range: [1.5PI, 2PI] U [0, 0.5PI].
                        inArc = (nt >= 1.5 * Math.PI - eps || nt <= 0.5 * Math.PI + eps);
                    } else if (subtype === 'half-right') {
                        // Right: PI is Right. Range: 0.5PI(Bot) to 1.5PI(Top) via Right.
                        // Range: [0.5PI, 1.5PI].
                        inArc = (nt >= 0.5 * Math.PI - eps && nt <= 1.5 * Math.PI + eps);
                    } else if (subtype === 'quarter-tr') {
                        // Top-Right: Top(1.5PI) to Right(PI). Note direction.
                        // Start PI, End 1.5PI.
                        inArc = (nt >= Math.PI - eps && nt <= 1.5 * Math.PI + eps);
                    } else if (subtype === 'quarter-tl') {
                        // Top-Left: Left(0/2PI) to Top(1.5PI). 
                        // Start 1.5PI, End 0.
                        inArc = (nt >= 1.5 * Math.PI - eps || nt <= eps);
                    } else if (subtype === 'quarter-bl') {
                        // Bottom-Left: Left(0) to Bot(0.5PI).
                        // Start 0, End 0.5PI.
                        inArc = (nt >= -eps && nt <= 0.5 * Math.PI + eps);
                    } else if (subtype === 'quarter-br') {
                        // Bottom-Right: Bot(0.5PI) to Right(PI).
                        // Start 0.5PI, End PI.
                        inArc = (nt >= 0.5 * Math.PI - eps && nt <= Math.PI + eps);
                    }
                }
                if (inArc) {
                    candidatePoints.push({
                        x: c.cx + c.r * Math.cos(normTheta),
                        y: c.cy + c.r * Math.sin(normTheta)
                    });
                }
            });
        } else {
             // Gradient 0 ise her yer aynı gerilme (örneğin moment yok)
            const pdx = c.cx - calc.centroidX;
            const pdy = c.cy - calc.centroidY;
            const sigma = Gx * pdx + Gy * pdy + sigmaN;
            sigmas.push({ x: c.cx, y: c.cy, sigma: sigma });
        }

        // Tüm aday noktalar için gerilme hesapla
        candidatePoints.forEach(p => {
             const pdx = p.x - calc.centroidX;
             const pdy = p.y - calc.centroidY;
             const sigma = Gx * pdx + Gy * pdy + sigmaN;
             sigmas.push({ x: p.x, y: p.y, sigma: sigma });
        });
    });

    if (sigmas.length > 0) {
        // En büyük ve en küçük gerilme değerlerini ve konumlarını bul
        let maxS = -Infinity, minS = Infinity;
        let maxP = null, minP = null;

        sigmas.forEach(s => {
            if (s.sigma > maxS) {
                maxS = s.sigma;
                maxP = { x: s.x, y: s.y };
            }
            if (s.sigma < minS) {
                minS = s.sigma;
                minP = { x: s.x, y: s.y };
            }
        });

        calc.sigmaMax = maxS;
        calc.sigmaMin = minS;
        calc.maxStressPoint = maxP;
        calc.minStressPoint = minP;
    } else {
        calc.sigmaMax = calc.sigmaMin = 0;
        calc.maxStressPoint = null;
        calc.minStressPoint = null;
    }

}

function hesaplaRotasyon() {
    if (!calc || calc.area <= 0) {
        calc.IxRot = 0;
        calc.IyRot = 0;
        calc.IxyRot = 0;
        return;
    }

    // Rotation angle from input
    calc.rotationAngle = parseFloat(inputs.tbRotationAngle.value) || 0;
    const thetaRad = calc.rotationAngle * DEG2RAD;
    
    const Ix = calc.Ix;
    const Iy = calc.Iy;
    const Ixy = calc.Ixy;

    // Transformation Formulas for Moments of Inertia
    // Ix' = (Ix + Iy)/2 + (Ix - Iy)/2 * cos(2θ) - Ixy * sin(2θ)
    // Iy' = (Ix + Iy)/2 - (Ix - Iy)/2 * cos(2θ) + Ixy * sin(2θ)
    // Ix'y' = (Ix - Iy)/2 * sin(2θ) + Ixy * cos(2θ)
    
    const cos2t = Math.cos(2 * thetaRad);
    const sin2t = Math.sin(2 * thetaRad);
    
    calc.IxRot = (Ix + Iy) / 2 + ((Ix - Iy) / 2) * cos2t - Ixy * sin2t;
    calc.IyRot = (Ix + Iy) / 2 - ((Ix - Iy) / 2) * cos2t + Ixy * sin2t;
    calc.IxyRot = ((Ix - Iy) / 2) * sin2t + Ixy * cos2t;
}

// === ÇIKTI GÜNCELLEME ===
function updateOutputs() {
    // 1. Atalet Momentleri
    if (outputs.valIx) outputs.valIx.textContent = formatNumber(calc.Ix);
    if (outputs.valIy) outputs.valIy.textContent = formatNumber(calc.Iy);
    if (outputs.valIxy) outputs.valIxy.textContent = formatNumber(calc.Ixy);
    
    // 2. Asal Atalet Momentleri
    if (outputs.valI1) outputs.valI1.textContent = formatNumber(calc.I1);
    if (outputs.valI2) outputs.valI2.textContent = formatNumber(calc.I2);
    if (outputs.valPhi) outputs.valPhi.textContent = calc.phi.toFixed(1);

    // 3. Geometrik Özellikler
    if (outputs.valArea) outputs.valArea.textContent = formatNumber(calc.area);

    if (calc.area <= 0) {
        if (outputs.valExL) outputs.valExL.textContent = "0.0";
        if (outputs.valExR) outputs.valExR.textContent = "0.0";
        if (outputs.valEyT) outputs.valEyT.textContent = "0.0";
        if (outputs.valEyB) outputs.valEyB.textContent = "0.0";
    } else {
        if (outputs.valExL) outputs.valExL.textContent = (calc.xMax - calc.centroidX).toFixed(1);
        if (outputs.valExR) outputs.valExR.textContent = (calc.centroidX - calc.xMin).toFixed(1);
        if (outputs.valEyT) outputs.valEyT.textContent = (calc.centroidY - calc.yMin).toFixed(1);
        if (outputs.valEyB) outputs.valEyB.textContent = (calc.yMax - calc.centroidY).toFixed(1);
    }

    // 4. Gerilmeler
    if (outputs.valSigmaMax) outputs.valSigmaMax.textContent = calc.sigmaMax.toFixed(2);
    if (outputs.valSigmaMin) outputs.valSigmaMin.textContent = calc.sigmaMin.toFixed(2);

    // 5. Tarafsız Eksen
    if (outputs.valNeutralPhi) outputs.valNeutralPhi.textContent = calc.neutralPhi.toFixed(1);
    if (outputs.valNeutralXt) outputs.valNeutralXt.textContent = isFinite(calc.neutralXt) ? calc.neutralXt.toFixed(1) : '∞';
    if (outputs.valNeutralYt) outputs.valNeutralYt.textContent = isFinite(calc.neutralYt) ? calc.neutralYt.toFixed(1) : '∞';

    // 6. Dönüştürülmüş Atalet Momentleri
    if (outputs.boxRotatedResults) {
        outputs.boxRotatedResults.style.display = (calc.rotationAngle !== 0) ? 'block' : 'none';
    }
    if (outputs.valIxRot) outputs.valIxRot.textContent = formatNumber(calc.IxRot);
    if (outputs.valIyRot) outputs.valIyRot.textContent = formatNumber(calc.IyRot);
    if (outputs.valIxyRot) outputs.valIxyRot.textContent = formatNumber(calc.IxyRot);

    // 7. Moment Sonuçları
    if (outputs.boxMomentResults) {
        outputs.boxMomentResults.style.display = 'flex';
    }
    if (outputs.valResM) outputs.valResM.textContent = (calc.moment / 1e6).toFixed(2);
    if (outputs.valResPhiM) outputs.valResPhiM.textContent = calc.momentAngle.toFixed(1);
    if (outputs.valResMx) outputs.valResMx.textContent = (calc.momentX / 1e6).toFixed(2);
    if (outputs.valResMy) outputs.valResMy.textContent = (calc.momentY / 1e6).toFixed(2);

    // 8. Uygulanan Moment (Dış Merkezlik Modu İçin)
    const extM = parseFloat(inputs.tbMoment.value) || 0;

    if (outputs.appliedMomentSection) {
        outputs.appliedMomentSection.style.display = (extM > 0) ? 'block' : 'none';
    }

    {
        const extAngle = parseFloat(inputs.tbMomentAngle.value) || 0;
        const extMx = parseFloat(inputs.tbMomentX.value) || 0;
        const extMy = parseFloat(inputs.tbMomentY.value) || 0;

        if (inputs.tbMomentRight && document.activeElement !== inputs.tbMomentRight)
            inputs.tbMomentRight.value = extM.toFixed(2);

        if (inputs.tbMomentAngleRight && document.activeElement !== inputs.tbMomentAngleRight)
            inputs.tbMomentAngleRight.value = extAngle.toFixed(1);

        if (inputs.trackBarMomentAngleRight && document.activeElement !== inputs.trackBarMomentAngleRight)
            inputs.trackBarMomentAngleRight.value = extAngle;

        if (inputs.tbMomentXRight && document.activeElement !== inputs.tbMomentXRight)
            inputs.tbMomentXRight.value = extMx.toFixed(2);

        if (inputs.tbMomentYRight && document.activeElement !== inputs.tbMomentYRight)
            inputs.tbMomentYRight.value = extMy.toFixed(2);
    }

    updateShapesList();
    updateForcesList();
}

function formatNumber(num) {
    if (Math.abs(num) < 0.01) return '0.00';
    if (Math.abs(num) >= 1e6) {
        // Convert to scientific notation and format as mantissa × 10^exponent
        const exp = num.toExponential(2);
        const parts = exp.split('e');
        const mantissa = parseFloat(parts[0]);
        const exponent = parseInt(parts[1]);
        
        // Format exponent with superscript
        const superscripts = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
        const expStr = exponent.toString().split('').map(d => {
            if (d === '-') return '⁻';
            return superscripts[parseInt(d)];
        }).join('');
        
        return mantissa.toFixed(2) + '×10' + expStr;
    }
    return num.toFixed(2);
}

// === ÇİZİM FONKSİYONLARI ===

function defineShapePath(targetCtx, shape) {
    targetCtx.beginPath();
    if (shape.x1 !== undefined) {
        // Rectangle
        const p1 = gridToScreen(shape.x1, shape.y1);
        const p2 = gridToScreen(shape.x2, shape.y2);
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.abs(p2.x - p1.x);
        const h = Math.abs(p2.y - p1.y);
        targetCtx.rect(x, y, w, h);
    } else {
        // Circle
        const p = gridToScreen(shape.cx, shape.cy);
        const { scale } = getTransformParams();
        const screenR = shape.r * scale;
        drawShapePath(targetCtx, p.x, p.y, screenR, shape.subtype || 'full');
    }
}

function drawIntersections() {
    if (ctx.isSVG) return; // Skip intersections in SVG (visual feedback only)
    const allShapes = [...rectangles, ...circles];
    if (allShapes.length < 2) return;

    const iCanvas = document.createElement('canvas');
    iCanvas.width = canvas.width;
    iCanvas.height = canvas.height;
    const iCtx = iCanvas.getContext('2d');

    // Hatch pattern setup
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = 10; patternCanvas.height = 10;
    const pCtx = patternCanvas.getContext('2d');
    pCtx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
    pCtx.lineWidth = 1;
    // Cross-hatch
    pCtx.beginPath(); pCtx.moveTo(0,0); pCtx.lineTo(10,10); pCtx.stroke();
    pCtx.beginPath(); pCtx.moveTo(10,0); pCtx.lineTo(0,10); pCtx.stroke();
    const pattern = iCtx.createPattern(patternCanvas, 'repeat');

    iCtx.lineWidth = 2;
    iCtx.strokeStyle = '#FF0000'; // Red Border
    
    let hasIntersection = false;

    for (let i = 0; i < allShapes.length; i++) {
        for (let j = i + 1; j < allShapes.length; j++) {
            const s1 = allShapes[i];
            const s2 = allShapes[j];
            
            // Ignore touching or disjoint shapes
            if (!shapesIntersect(s1, s2)) continue;
            
            // 1. Fill (Hatch)
            iCtx.save();
            defineShapePath(iCtx, s1);
            iCtx.clip();
            defineShapePath(iCtx, s2);
            iCtx.fillStyle = pattern;
            iCtx.fill();
            iCtx.restore();
             
            // 2. Borders
            // Border of S2 inside S1
            iCtx.save();
            defineShapePath(iCtx, s1);
            iCtx.clip();
            defineShapePath(iCtx, s2);
            iCtx.stroke();
            iCtx.restore();
            
            // Border of S1 inside S2
            iCtx.save();
            defineShapePath(iCtx, s2);
            iCtx.clip();
            defineShapePath(iCtx, s1);
            iCtx.stroke();
            iCtx.restore();
        }
    }
    
    // Subtract holes from the intersection highlights
    cutHoles(iCtx);
    
    // Draw onto main canvas
    ctx.drawImage(iCanvas, 0, 0);
}

function drawGrid() {
    const colors = getCanvasColors();
    ctx.lineWidth = 0.5;

    // Viewport boundaries in grid coordinates
    const pTopLeft = screenToGrid(0, 0);
    const pBottomRight = screenToGrid(canvas.width, canvas.height);

    // Visible range restricted to world boundaries
    const startX = Math.max(0, Math.floor(Math.min(pTopLeft.x, pBottomRight.x) / gridSpacing) * gridSpacing);
    const endX = Math.min(WORLD_SIZE_X, Math.ceil(Math.max(pTopLeft.x, pBottomRight.x) / gridSpacing) * gridSpacing);
    const startY = Math.max(0, Math.floor(Math.min(pTopLeft.y, pBottomRight.y) / gridSpacing) * gridSpacing);
    const endY = Math.min(WORLD_SIZE_Y, Math.ceil(Math.max(pTopLeft.y, pBottomRight.y) / gridSpacing) * gridSpacing);

    // Dikey çizgiler (Vertical Lines)
    for (let gx = startX; gx <= endX; gx += gridSpacing) {
        // Grid index for major line check
        // Use Math.round to avoid floating point issues with modulo
        const idx = Math.round(gx / gridSpacing);
        
        ctx.strokeStyle = idx % 5 === 0 ? colors.gridLineMajor : colors.gridLine;

        const p1 = gridToScreen(gx, startY);
        const p2 = gridToScreen(gx, endY); // Just need two points far enough, but actually gridToScreen is linear transforms.
        // Better: draw line from top of screen to bottom of screen at screen X corresponding to gx.
        
        // gridToScreen returns screen coordinates for a grid point.
        // For a vertical line at grid X = gx:
        const screenP = gridToScreen(gx, 0); // Y doesn't matter for X-coordinate in this transform (assuming no rotation)
        
        // Optimize: Draw full height
        ctx.beginPath();
        ctx.moveTo(screenP.x, 0);
        ctx.lineTo(screenP.x, canvas.height);
        ctx.stroke();
    }

    // Yatay çizgiler (Horizontal Lines)
    for (let gy = startY; gy <= endY; gy += gridSpacing) {
        const idx = Math.round(gy / gridSpacing);
        
        ctx.strokeStyle = idx % 5 === 0 ? colors.gridLineMajor : colors.gridLine;
        
        // For a horizontal line at grid Y = gy:
        const screenP = gridToScreen(0, gy); // X doesn't matter for Y-coordinate

        // Optimize: Draw full width
        ctx.beginPath();
        ctx.moveTo(0, screenP.y);
        ctx.lineTo(canvas.width, screenP.y);
        ctx.stroke();
    }
}

function draw() {
    // UI Güncelleme
    const rowMomComp = document.getElementById('rowMomentComponents');
    if (rowMomComp) {
        rowMomComp.style.display = 'flex';
    }

    const colors = getCanvasColors();
    // Arka planı temizle ve renklendir
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawGrid();

    // Draw the unified part (Solids - Holes) with border
    const stressMap = controls.cbStressMap.checked ? getStressMapGeometry() : null;
    try { drawPart(stressMap); } catch (e) { console.error("drawPart error:", e); }

    // Draw indicators for holes (in edit mode) or selection highlights
    // Skip UI helpers in SVG mode to prevent errors and keep output clean
    if (!ctx.isSVG) {
        drawHoleOutlines(ctx);
        drawSelectionHighlight();
        drawIntersections();
        drawHandles();
        drawPreview();
    }

    if (typeof points !== 'undefined' && Array.isArray(points)) {
        drawPoints();
    }
    if (currentTool === 'point' && pointPreview && !ctx.isSVG) drawPointPreview();   // SVG'ye önizleme girmez
    drawAxes();
    drawCentroid();
    
    const shapesExist = typeof rectangles !== 'undefined' && typeof circles !== 'undefined';

    if (shapesExist) {
        try { drawElementCenters(); } catch (e) { console.error("drawElementCenters error:", e); }
        
        // Skip Part Borders in SVG (Vector drawing handles it)
        if (controls.cbPartBorders.checked && !ctx.isSVG) {
            try { drawPartBorders(); } catch (e) { console.error("drawPartBorders error:", e); }
        }
        
        if (controls.cbMohrCircle && controls.cbMohrCircle.checked) {
            try { drawRotatedAxes(); } catch (e) { console.error("drawRotatedAxes error:", e); }
        }

        if (controls.cbNeutralAxis.checked) try { drawNeutralAxis(); } catch (e) {}
            if (controls.cbStress.checked) try { drawStressDistribution(); } catch (e) {}
            if (controls.cbForceVector.checked) try { drawMomentVector(); } catch (e) {}
            if (controls.cbMomentComponents && controls.cbMomentComponents.checked) {
                try { drawMomentComponents(); } catch (e) {}
            }
    }
    
    // Construct preview shape object for dimensions
    let previewShape = null;
    if (isDrawing) {
        if (currentTool === 'rectangle' || currentTool === 'cut') {
            const x1 = Math.min(drawStart.x, drawEnd.x);
            const x2 = Math.max(drawStart.x, drawEnd.x);
            const y1 = Math.min(drawStart.y, drawEnd.y);
            const y2 = Math.max(drawStart.y, drawEnd.y);
            if (Math.abs(x2-x1) > 0.1 && Math.abs(y2-y1) > 0.1) {
                previewShape = { x1, y1, x2, y2 }; // Rectangle-like structure
            }
        } else if (currentTool.toLowerCase().includes('circle') || currentTool.toLowerCase().includes('half') || currentTool.toLowerCase().includes('quarter')) {
             const dist = Math.sqrt(Math.pow(drawEnd.x - drawStart.x, 2) + Math.pow(drawEnd.y - drawStart.y, 2));
             if (dist > 0.1) {
                 // Determine subtype if not set yet (e.g. start of drag)
                 let subtype = currentDraftSubtype || 'full';
                 if (!currentDraftSubtype) {
                     if (currentTool.toLowerCase().includes('half')) subtype = 'half-top';
                     if (currentTool.toLowerCase().includes('quarter')) subtype = 'quarter-tr';
                 }
                 previewShape = { cx: drawStart.x, cy: drawStart.y, r: dist, subtype: subtype }; // Circle-like structure
             }
        }
    }

    if (controls.cbDimensions.checked && shapesExist) {
        try { drawDimensions(previewShape); } catch (e) { console.error("drawDimensions error:", e); }
    }
    if (stressMap) {
        ctx.save();
        drawStressColorbar(stressMap);
        ctx.restore();
    }
}

function drawPart(stressMap) {
    const colors = getCanvasColors();
    
    // SVG Export Mode: Use Vector Polygons
    if (ctx.isSVG) {
        let polygons = null;
        try {
            if (typeof getUnifiedPolygons === 'function') {
                polygons = getUnifiedPolygons();
            }
        } catch (e) {
            console.error("Vectorization failed:", e);
        }

        ctx.fillStyle = stressMap ? getStressMapFill(ctx, stressMap) : colors.sectionFill;
        ctx.strokeStyle = colors.sectionStroke;
        ctx.lineWidth = 1;

        if (Array.isArray(polygons)) {
            ctx.beginPath();
            polygons.forEach(poly => {
                if (poly.length < 3) return;
                const start = gridToScreen(poly[0][0], poly[0][1]);
                ctx.moveTo(start.x, start.y);
                for (let i = 1; i < poly.length; i++) {
                    const p = gridToScreen(poly[i][0], poly[i][1]);
                    ctx.lineTo(p.x, p.y);
                }
                ctx.closePath();
            });
            ctx.fill('evenodd');
            ctx.stroke();
        } else {
            // FALLBACK: Draw individual shapes if vectorization fails
            if (typeof rectangles !== 'undefined') {
                rectangles.forEach(r => {
                    const p1 = gridToScreen(r.x1, r.y1);
                    const p2 = gridToScreen(r.x2, r.y2);
                    const x = Math.min(p1.x, p2.x);
                    const y = Math.min(p1.y, p2.y);
                    const w = Math.abs(p2.x - p1.x);
                    const h = Math.abs(p2.y - p1.y);
                    ctx.beginPath();
                    ctx.rect(x, y, w, h);
                    ctx.fill();
                    ctx.stroke();
                });
            }

            if (typeof circles !== 'undefined') {
                 let scale = 1;
                 if (typeof getTransformParams === 'function') {
                     scale = getTransformParams().scale;
                 }
                circles.forEach(c => {
                    const p = gridToScreen(c.cx, c.cy);
                    const screenR = c.r * scale;
                    ctx.beginPath();
                    if (typeof drawShapePath === 'function') {
                        drawShapePath(ctx, p.x, p.y, screenR, c.subtype || 'full');
                    } else {
                        ctx.arc(p.x, p.y, screenR, 0, Math.PI * 2);
                    }
                    ctx.fill();
                    ctx.stroke();
                });
            }
            ctx.fillStyle = colors.background;
            for (const h of holes) {
                defineShapePath(ctx, h);
                ctx.fill();
            }
        }
        return;
    }

    // 1. Create Mask for Fill
    const fillCanvas = document.createElement('canvas');
    fillCanvas.width = canvas.width;
    fillCanvas.height = canvas.height;
    const fCtx = fillCanvas.getContext('2d');

    // Draw Solids (Fill Color)
    const fillColor = stressMap ? getStressMapFill(fCtx, stressMap) : colors.sectionFill;
    drawSolids(fCtx, fillColor);
    // Cut Holes
    cutHoles(fCtx);

    // 2. Create Mask for Border
    const borderCanvas = document.createElement('canvas');
    borderCanvas.width = canvas.width;
    borderCanvas.height = canvas.height;
    const bCtx = borderCanvas.getContext('2d');

    // Draw Solids (Border Color)
    const borderColor = colors.sectionStroke;
    drawSolids(bCtx, borderColor);
    // Cut Holes
    cutHoles(bCtx);

    // 3. Draw Border to Main Context (4 offsets for outline effect)
    // This creates a 1px outline around the entire Resultant Shape
    ctx.drawImage(borderCanvas, -1, 0);
    ctx.drawImage(borderCanvas, 1, 0);
    ctx.drawImage(borderCanvas, 0, -1);
    ctx.drawImage(borderCanvas, 0, 1);

    // 4. Draw Fill to Main Context
    ctx.drawImage(fillCanvas, 0, 0);
}

function drawSolids(targetCtx, color) {
    targetCtx.fillStyle = color;

    // Rectangles
    rectangles.forEach(r => {
        const p1 = gridToScreen(r.x1, r.y1);
        const p2 = gridToScreen(r.x2, r.y2);
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.abs(p2.x - p1.x);
        const h = Math.abs(p2.y - p1.y);
        targetCtx.fillRect(x, y, w, h);
    });

    // Circles (and curved shapes)
    circles.forEach(c => {
        const p = gridToScreen(c.cx, c.cy);
        const { scale } = getTransformParams();
        const screenR = c.r * scale;

        targetCtx.beginPath();
        drawShapePath(targetCtx, p.x, p.y, screenR, c.subtype || 'full');
        targetCtx.fill();
        
        // Bitişik parçalar arasında boşluk kalmaması için çok ince bir kenarlıkla doldur
        targetCtx.lineWidth = 0.5;
        targetCtx.strokeStyle = color;
        targetCtx.stroke();
    });
}

function cutHoles(targetCtx) {
    if (holes.length === 0) return;
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'destination-out';
    targetCtx.fillStyle = '#000'; // Color irrelevant
    holes.forEach(h => {
        // Intersection check is done in calculation, but we want visual feedback always?
        // Actually visual feedback should probably show the hole regardless of intersection with solid,
        // because the user placed it there.

        if (h.type === 'rect') {
            const p1 = gridToScreen(h.x1, h.y1);
            const p2 = gridToScreen(h.x2, h.y2);
            const x = Math.min(p1.x, p2.x);
            const y = Math.min(p1.y, p2.y);
            const w = Math.abs(p2.x - p1.x);
            const H = Math.abs(p2.y - p1.y);
            targetCtx.fillRect(x, y, w, H);
        } else {
            const p = gridToScreen(h.cx, h.cy);
            const { scale } = getTransformParams();
            const screenR = h.r * scale;
            targetCtx.beginPath();
            drawShapePath(targetCtx, p.x, p.y, screenR, h.subtype || 'full');
            targetCtx.fill();
        }
    });
    targetCtx.restore();
}

function drawPartBorders() {
    if (!controls.cbPartBorders.checked) return;
    if (ctx.isSVG) return; // Skip complex masking borders in SVG, simple borders are drawn in drawPart
    const colors = getCanvasColors();
    
    // Parça sınırlarını çizerken birbirine değen kenarların görünmemesi için maskeleme kullanılır
    const borderBuffer = document.createElement('canvas');
    borderBuffer.width = canvas.width;
    borderBuffer.height = canvas.height;
    const bCtx = borderBuffer.getContext('2d');
    
    bCtx.lineWidth = 1.5;
    bCtx.lineJoin = 'round';
    bCtx.lineCap = 'round';
    bCtx.strokeStyle = colors.sectionStroke;

    // 1. Tüm sınırları geçici canvasa çiz
    rectangles.forEach(r => {
        const p1 = gridToScreen(r.x1, r.y1);
        const p2 = gridToScreen(r.x2, r.y2);
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.abs(p2.x - p1.x);
        const h = Math.abs(p2.y - p1.y);
        bCtx.strokeRect(x, y, w, h);
    });

    circles.forEach(c => {
        const p = gridToScreen(c.cx, c.cy);
        const { scale } = getTransformParams();
        const screenR = c.r * scale;
        bCtx.beginPath();
        drawShapePath(bCtx, p.x, p.y, screenR, c.subtype || 'full');
        bCtx.stroke();
    });

    // 2. İç kısımdaki (çakışan/bitişik) çizgileri sil
    // Şekillerin birleşim alanını 'destination-out' ile kullanarak içeride kalan sınırları temizleriz
    bCtx.globalCompositeOperation = 'destination-out';
    drawSolids(bCtx, '#000');
    cutHoles(bCtx);

    // 3. Delik sınırlarını (isteğe bağlı farklı renk) ekle
    bCtx.globalCompositeOperation = 'source-over';
    bCtx.strokeStyle = '#E74C3C'; 
    holes.forEach(h => {
        if (h.type === 'rect') {
            const p1 = gridToScreen(h.x1, h.y1);
            const p2 = gridToScreen(h.x2, h.y2);
            const x = Math.min(p1.x, p2.x);
            const y = Math.min(p1.y, p2.y);
            const w = Math.abs(p2.x - p1.x);
            const H = Math.abs(p2.y - p1.y);
            bCtx.strokeRect(x, y, w, H);
            
            bCtx.beginPath();
            bCtx.moveTo(x, y); bCtx.lineTo(x + w, y + H);
            bCtx.moveTo(x + w, y); bCtx.lineTo(x, y + H);
            bCtx.stroke();
        } else {
            const p = gridToScreen(h.cx, h.cy);
            const { scale } = getTransformParams();
            const screenR = h.r * scale;
            bCtx.beginPath();
            drawShapePath(bCtx, p.x, p.y, screenR, h.subtype || 'full');
            bCtx.stroke();
            
            if ((h.subtype || 'full') === 'full') {
                bCtx.beginPath();
                bCtx.moveTo(p.x - screenR * 0.5, p.y - screenR * 0.5);
                bCtx.lineTo(p.x + screenR * 0.5, p.y + screenR * 0.5);
                bCtx.moveTo(p.x + screenR * 0.5, p.y - screenR * 0.5);
                bCtx.lineTo(p.x - screenR * 0.5, p.y + screenR * 0.5);
                bCtx.stroke();
            }
        }
    });

    // 4. Sonucu ana canvasa aktar
    ctx.drawImage(borderBuffer, 0, 0);
    ctx.restore(); // Optional safety
}

function drawShapePath(ctx, x, y, r, subtype) {
    let start = 0, end = Math.PI * 2;
    let ccw = false;

    // Tam daire için özel durum: Radius çizgisi çizilmez
    if (!subtype || subtype === 'full') {
        ctx.arc(x, y, r, 0, Math.PI * 2);
        return;
    }

    // Canvas Arc system: 0=Right, 0.5PI=Bottom, 1.0PI=Left, 1.5PI=Top

    switch (subtype) {
        // Half Circles
        case 'half-top': start = Math.PI; end = 0; ccw = false; break; 
        case 'half-bottom': start = 0; end = Math.PI; ccw = false; break;
        case 'half-left': start = 0.5 * Math.PI; end = 1.5 * Math.PI; ccw = false; break;
        case 'half-right': start = 1.5 * Math.PI; end = 0.5 * Math.PI; ccw = false; break;

        // Quarter Circles
        case 'quarter-tr': start = 1.5 * Math.PI; end = 0; ccw = false; break; 
        case 'quarter-tl': start = Math.PI; end = 1.5 * Math.PI; ccw = false; break;
        case 'quarter-bl': start = 0.5 * Math.PI; end = Math.PI; ccw = false; break;
        case 'quarter-br': start = 0; end = 0.5 * Math.PI; ccw = false; break;

        default: // custom or old types
            if (subtype === 'half') { start = Math.PI; end = 0; }
            else if (subtype === 'quarter') { start = 1.5 * Math.PI; end = 0; }
            else { ctx.arc(x, y, r, 0, Math.PI * 2); return; }
    }

    ctx.moveTo(x, y); // Center point
    ctx.arc(x, y, r, start, end, ccw);
    ctx.closePath();
}

function drawSelectionHighlight() {
    if (!selectedElement) return;

    // If we want to show the selected primitive clearly
    // We can draw it with a specific stroke or semi-transparent fill
    const color = '#C0392B';

    if (selectedElement.type === 'rectangle') {
        const r = rectangles[selectedElement.index];
        if (!r) return;
        const p1 = gridToScreen(r.x1, r.y1);
        const p2 = gridToScreen(r.x2, r.y2);
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.abs(p2.x - p1.x);
        const h = Math.abs(p2.y - p1.y);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);

    } else if (selectedElement.type === 'circle') {
        const c = circles[selectedElement.index];
        if (!c) return;
        const p = gridToScreen(c.cx, c.cy);
        const { scale } = getTransformParams();
        const screenR = c.r * scale;
        const subtype = c.subtype || 'full';

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        drawShapePath(ctx, p.x, p.y, screenR, subtype);
        ctx.stroke();
        ctx.setLineDash([]);
    }
}
// Remove old drawRectangles and drawCircles if they are no longer used by basic draw?
// Actually I'll keep them as helpers or just overwrite them if the instruction range covers them.
// The instruction range covers `draw` down to `drawCircles`. OK.

function drawDeleteHandle(gx, gy) {
    const p = gridToScreen(gx, gy);
    const size = DELETE_HANDLE_SIZE;
    // Draw slightly offset to bottom-left of the point
    const x = p.x - size - 10;
    const y = p.y + 10;

    deleteButtonBounds = { x: x, y: y, w: size, h: size };

    ctx.fillStyle = '#dc3545';
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    // Draw X
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + size - 4, y + size - 4);
    ctx.moveTo(x + size - 4, y + 4);
    ctx.lineTo(x + 4, y + size - 4);
    ctx.stroke();
}

function drawHandles() {
    if (!selectedElement || !editMode || currentTool !== 'move') return;

    if (selectedElement.type === 'rectangle') {
        const r = rectangles[selectedElement.index];
        if (!r) return;
        // Draw delete handle at bottom-left
        drawDeleteHandle(Math.min(r.x1, r.x2), Math.max(r.y1, r.y2));

        const handles = [
            { key: 'tl', gx: Math.min(r.x1, r.x2), gy: Math.min(r.y1, r.y2) },
            { key: 'tr', gx: Math.max(r.x1, r.x2), gy: Math.min(r.y1, r.y2) },
            { key: 'bl', gx: Math.min(r.x1, r.x2), gy: Math.max(r.y1, r.y2) },
            { key: 'br', gx: Math.max(r.x1, r.x2), gy: Math.max(r.y1, r.y2) },
            { key: 'tm', gx: (r.x1 + r.x2) / 2, gy: Math.min(r.y1, r.y2) },
            { key: 'bm', gx: (r.x1 + r.x2) / 2, gy: Math.max(r.y1, r.y2) },
            { key: 'ml', gx: Math.min(r.x1, r.x2), gy: (r.y1 + r.y2) / 2 },
            { key: 'mr', gx: Math.max(r.x1, r.x2), gy: (r.y1 + r.y2) / 2 }
        ];
        ctx.fillStyle = '#C0392B';
        handles.forEach(h => {
            const hp = gridToScreen(h.gx, h.gy);
            const { w, h: hh } = getHandleSize(h.key);
            ctx.fillRect(hp.x - w / 2, hp.y - hh / 2, w, hh);
        });
    } else if (selectedElement.type === 'circle') {
        const c = circles[selectedElement.index];
        if (!c) return;

        const subtype = c.subtype || 'full';

        // Silme butonu için Ekran Sağ-Alt (Grid Min X, Grid Max Y) köşeyi hesapla
        let deleteX, deleteY;
        const r = c.r;
        if (subtype === 'full') {
            deleteX = c.cx - r;
            deleteY = c.cy + r;
        } else if (subtype === 'half-top') {
            deleteX = c.cx - r;
            deleteY = c.cy;
        } else if (subtype === 'half-bottom') {
            deleteX = c.cx - r;
            deleteY = c.cy + r;
        } else if (subtype === 'half-left') {
            deleteX = c.cx;
            deleteY = c.cy + r;
        } else if (subtype === 'half-right') {
            deleteX = c.cx - r;
            deleteY = c.cy + r;
        } else if (subtype === 'quarter-tr') {
            deleteX = c.cx - r;
            deleteY = c.cy;
        } else if (subtype === 'quarter-tl') {
            deleteX = c.cx;
            deleteY = c.cy;
        } else if (subtype === 'quarter-bl') {
            deleteX = c.cx;
            deleteY = c.cy + r;
        } else if (subtype === 'quarter-br') {
            deleteX = c.cx - r;
            deleteY = c.cy + r;
        } else {
            deleteX = c.cx - r;
            deleteY = c.cy + r;
        }
        drawDeleteHandle(deleteX, deleteY);

        // Handle'ları yay üzerinde konumlandır
        let handles = [];

        if (subtype === 'full') {
            // Tam daire: 4 yönde
            handles = [
                { key: 'mr', gx: c.cx - c.r, gy: c.cy }, // Sağ (Low Grid X)
                { key: 'ml', gx: c.cx + c.r, gy: c.cy }, // Sol (High Grid X)
                { key: 'tm', gx: c.cx, gy: c.cy - c.r }, // Üst
                { key: 'bm', angle: 0.5 * Math.PI, gx: c.cx, gy: c.cy + c.r }  // Alt
            ];
        } else if (subtype === 'half-top') {
            // Üst yarım daire: sol, sağ (köşeler)
            handles = [
                { key: 'ml', gx: c.cx + c.r, gy: c.cy },
                { key: 'mr', gx: c.cx - c.r, gy: c.cy }
            ];
        } else if (subtype === 'half-bottom') {
            // Alt yarım daire: sol, sağ (köşeler)
            handles = [
                { key: 'ml', gx: c.cx + c.r, gy: c.cy },
                { key: 'mr', gx: c.cx - c.r, gy: c.cy }
            ];
        } else if (subtype === 'half-left') {
            // Sol yarım daire: üst, alt (köşeler)
            handles = [
                { key: 'tm', gx: c.cx, gy: c.cy - c.r },
                { key: 'bm', gx: c.cx, gy: c.cy + c.r }
            ];
        } else if (subtype === 'half-right') {
            // Sağ yarım daire: üst, alt (köşeler)
            handles = [
                { key: 'tm', gx: c.cx, gy: c.cy - c.r },
                { key: 'bm', gx: c.cx, gy: c.cy + c.r }
            ];
        } else if (subtype === 'quarter-tr') {
            // Üst-sağ çeyrek: üst, sağ
            handles = [
                { key: 'tm', gx: c.cx, gy: c.cy - c.r },
                { key: 'mr', gx: c.cx - c.r, gy: c.cy }
            ];
        } else if (subtype === 'quarter-tl') {
            // Üst-sol çeyrek: üst, sol
            handles = [
                { key: 'tm', gx: c.cx, gy: c.cy - c.r },
                { key: 'ml', gx: c.cx + c.r, gy: c.cy }
            ];
        } else if (subtype === 'quarter-bl') {
            // Alt-sol çeyrek: alt, sol
            handles = [
                { key: 'bm', gx: c.cx, gy: c.cy + c.r },
                { key: 'ml', gx: c.cx + c.r, gy: c.cy }
            ];
        } else if (subtype === 'quarter-br') {
            // Alt-sağ çeyrek: alt, sağ
            handles = [
                { key: 'bm', gx: c.cx, gy: c.cy + c.r },
                { key: 'mr', gx: c.cx - c.r, gy: c.cy }
            ];
        }

        ctx.fillStyle = '#C0392B';
        handles.forEach(h => {
            const hp = gridToScreen(h.gx, h.gy);
            const { w, h: hh } = getHandleSize(h.key);
            ctx.fillRect(hp.x - w / 2, hp.y - hh / 2, w, hh);
        });
    } else if (selectedElement.type === 'hole') {
        // Draw hole handles if needed, or at least delete button
        const h = holes[selectedElement.index];
        if (!h) return;

        let tx, ty;
        if (h.type === 'rect') {
            tx = Math.min(h.x1, h.x2);
            ty = Math.max(h.y1, h.y2); // Sol alt
        } else {
            // Daire boşluk için subtype'a göre sol alt köşeyi hesapla
            const subtype = h.subtype || 'full';
            if (subtype === 'full') {
                tx = h.cx - h.r;
                ty = h.cy + h.r;
            } else if (subtype === 'half-top') {
                tx = h.cx - h.r;
                ty = h.cy;
            } else if (subtype === 'half-bottom') {
                tx = h.cx - h.r;
                ty = h.cy;
            } else if (subtype === 'half-left') {
                tx = h.cx - h.r;
                ty = h.cy + h.r;
            } else if (subtype === 'half-right') {
                tx = h.cx;
                ty = h.cy + h.r;
            } else if (subtype === 'quarter-tr') {
                tx = h.cx;
                ty = h.cy;
            } else if (subtype === 'quarter-tl') {
                tx = h.cx - h.r;
                ty = h.cy;
            } else if (subtype === 'quarter-bl') {
                tx = h.cx - h.r;
                ty = h.cy;
            } else if (subtype === 'quarter-br') {
                tx = h.cx;
                ty = h.cy;
            } else {
                tx = h.cx - h.r;
                ty = h.cy + h.r;
            }
        }
        drawDeleteHandle(tx, ty);
    } else if (selectedElement.type === 'point') {
        // Noktasal yük için silme butonu
        const p = points[selectedElement.index];
        if (!p) return;
        // Noktanın sağ altında silme butonu göster
        drawDeleteHandle(p.x, p.y);
    }
}

function drawHoleOutlines(targetCtx) {
    if (!editMode) return;

    holes.forEach((h, i) => {
        const isSelected = selectedElement && selectedElement.type === 'hole' && selectedElement.index === i;

        targetCtx.strokeStyle = isSelected ? '#C0392B' : '#FF0000';
        targetCtx.lineWidth = isSelected ? 2 : 1;
        targetCtx.setLineDash([5, 5]); // Kesik çizgi

        if (h.type === 'rect') {
            const p1 = gridToScreen(h.x1, h.y1);
            const p2 = gridToScreen(h.x2, h.y2);

            const x = Math.min(p1.x, p2.x);
            const y = Math.min(p1.y, p2.y);
            const w = Math.abs(p2.x - p1.x);
            const H = Math.abs(p2.y - p1.y);

            // Sadece çerçeve
            targetCtx.strokeRect(x, y, w, H);

            // X işareti (opsiyonel, delik olduğunu vurgulamak için)
            targetCtx.beginPath();
            targetCtx.moveTo(x, y); targetCtx.lineTo(x + w, y + H);
            targetCtx.moveTo(x + w, y); targetCtx.lineTo(x, y + H);
            targetCtx.stroke();

        } else { // type === 'circle'
            const p = gridToScreen(h.cx, h.cy);
            const { scale } = getTransformParams();
            const screenR = h.r * scale;
            const subtype = h.subtype || 'full';

            // Yarım ve çeyrek daireler için doğru şekli çiz
            targetCtx.beginPath();
            drawShapePath(targetCtx, p.x, p.y, screenR, subtype);
            targetCtx.stroke();

            // X işareti sadece tam daire için
            if (subtype === 'full') {
                targetCtx.beginPath();
                targetCtx.moveTo(p.x - screenR * 0.5, p.y - screenR * 0.5);
                targetCtx.lineTo(p.x + screenR * 0.5, p.y + screenR * 0.5);
                targetCtx.moveTo(p.x + screenR * 0.5, p.y - screenR * 0.5);
                targetCtx.lineTo(p.x - screenR * 0.5, p.y + screenR * 0.5);
                targetCtx.stroke();
            }
        }
        targetCtx.setLineDash([]); // Çizgi stilini sıfırla
    });
}

// Kuvvet aracında yerleşeceği nokta: yarı saydam kırmızı nokta ve halka (yapışma açıkken ızgara kesişiminde)
function drawPointPreview() {
    const pos = gridToScreen(pointPreview.x, pointPreview.y);
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = POINT_LOAD_COLOR;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = POINT_LOAD_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function drawPoints() {
    
    points.forEach((p, i) => {
        const pos = gridToScreen(p.x, p.y);

        const isSelected = selectedElement && selectedElement.type === 'point' && selectedElement.index === i;
        const isHovered = hoverElement && hoverElement.type === 'point' && hoverElement.index === i;

        ctx.fillStyle = isSelected ? '#C0392B' : POINT_LOAD_COLOR;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
        ctx.fill();

        // Kuvvet etiketi: Fz^n = Val kN
        const colors = getCanvasColors();
        ctx.fillStyle = colors.textColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle'; // Base align for consistent metrics

        const mainFont = 'italic 14px Times New Roman'; // Serif font for Math
        const subSuperFont = 'italic 10px Times New Roman';
        const valueFont = '14px Times New Roman'; // Normal font for value
        
        const mainText = 'F';
        const subText = 'z';
        const superText = (i + 1).toString();
        const valueText = ` = ${p.force} kN`;

        let currentX = pos.x + 10;
        const currentY = pos.y;

        // Draw F
        ctx.font = mainFont;
        ctx.fillText(mainText, currentX, currentY);
        const fWidth = ctx.measureText(mainText).width;
        currentX += fWidth;

        // Draw z (subscript)
        ctx.font = subSuperFont;
        ctx.fillText(subText, currentX, currentY + 4); // Shift down
        const zWidth = ctx.measureText(subText).width;

        // Draw index (superscript) - placed closer to F (above z), but slightly offset to right to avoid clash with italic F
        ctx.fillText(superText, currentX + 3, currentY - 5); // Shift up, +3px right
        const superWidth = ctx.measureText(superText).width;

        currentX += Math.max(zWidth, superWidth + 3) + 2; // Add some spacing based on widest sub/super

        // Draw = Value
        ctx.font = valueFont; // Back to normal font for value
        ctx.fillText(valueText, currentX, currentY); 

        if ((isSelected || isHovered) && (currentTool === 'move' || editMode)) {
            ctx.strokeStyle = '#C0392B';
            ctx.lineWidth = isSelected ? 2 : 1;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 8, 0, Math.PI * 2);
            ctx.stroke();
        }
    });
}

function drawPreview() {
    if (!isDrawing) return;
    const colors = getCanvasColors();

    if (currentTool === 'rectangle' || currentTool === 'cut') {
        const p1 = gridToScreen(drawStart.x, drawStart.y);
        const p2 = gridToScreen(drawEnd.x, drawEnd.y);

        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.abs(p2.x - p1.x);
        const h = Math.abs(p2.y - p1.y);

        ctx.fillStyle = currentTool === 'cut' ? colors.previewCutFill : colors.previewFill;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = currentTool === 'cut' ? colors.previewCutStroke : colors.previewStroke;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);

        // Boyut önizlemesi (Eğer ana boyutlandırma kapalıysa göster)
        const gridW = Math.abs(drawEnd.x - drawStart.x);
        const gridH = Math.abs(drawEnd.y - drawStart.y);
        if ((gridW > 0.1 || gridH > 0.1) && !controls.cbDimensions.checked) {
            drawPreviewDimensions(x, y, w, h, gridW, gridH);
        }
    } else if (currentTool.includes('circle') || currentTool.includes('half') || currentTool.includes('quarter')) {
        const p = gridToScreen(drawStart.x, drawStart.y);
        const { scale } = getTransformParams();
        const dist = Math.sqrt(Math.pow(drawEnd.x - drawStart.x, 2) + Math.pow(drawEnd.y - drawStart.y, 2));

        const isCut = currentTool.startsWith('cut-');
        const subtype = currentDraftSubtype || 'full';

        ctx.fillStyle = isCut ? colors.previewCutFill : colors.previewFill;
        ctx.beginPath();
        drawShapePath(ctx, p.x, p.y, dist * scale, subtype);
        ctx.fill();

        ctx.strokeStyle = isCut ? colors.previewCutStroke : colors.previewStroke;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        drawShapePath(ctx, p.x, p.y, dist * scale, subtype);
        ctx.stroke();
        ctx.setLineDash([]);

        // Çap/yarıçap önizlemesi (Eğer ana boyutlandırma kapalıysa göster)
        if (dist > 0.1 && !controls.cbDimensions.checked) {
            drawPreviewCircleDimensions(p.x, p.y, dist * scale, dist, subtype);
        }
    }
}

function drawPreviewDimensions(x, y, w, h, gridW, gridH) {
    const colors = getCanvasColors();
    const dimColor = '#888888';
    const offset = 15;

    ctx.save();
    ctx.strokeStyle = dimColor;
    ctx.fillStyle = dimColor;
    ctx.font = '11px Arial';
    ctx.lineWidth = 1;
    ctx.setLineDash([]);

    // Genişlik (alt)
    if (w > 20) {
        ctx.beginPath();
        ctx.moveTo(x, y + h + offset);
        ctx.lineTo(x + w, y + h + offset);
        ctx.stroke();
        // Uç işaretleri
        ctx.beginPath();
        ctx.moveTo(x, y + h + offset - 4);
        ctx.lineTo(x, y + h + offset + 4);
        ctx.moveTo(x + w, y + h + offset - 4);
        ctx.lineTo(x + w, y + h + offset + 4);
        ctx.stroke();
        // Yazı
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(gridW.toFixed(1) + ' mm', x + w / 2, y + h + offset + 5);
    }

    // Yükseklik (sağ)
    if (h > 20) {
        ctx.beginPath();
        ctx.moveTo(x + w + offset, y);
        ctx.lineTo(x + w + offset, y + h);
        ctx.stroke();
        // Uç işaretleri
        ctx.beginPath();
        ctx.moveTo(x + w + offset - 4, y);
        ctx.lineTo(x + w + offset + 4, y);
        ctx.moveTo(x + w + offset - 4, y + h);
        ctx.lineTo(x + w + offset + 4, y + h);
        ctx.stroke();
        // Yazı (dikey)
        ctx.save();
        ctx.translate(x + w + offset + 15, y + h / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(gridH.toFixed(1) + ' mm', 0, 0);
        ctx.restore();
    }

    ctx.restore();
}

function drawPreviewCircleDimensions(cx, cy, screenR, gridR, subtype) {
    const dimColor = '#888888';
    subtype = subtype || 'full';

    ctx.save();
    ctx.strokeStyle = dimColor;
    ctx.fillStyle = dimColor;
    ctx.font = '11px Arial';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);

    if (subtype === 'full') {
        // Tam daire: Yatay çap çizgisi
        ctx.beginPath();
        ctx.moveTo(cx - screenR, cy);
        ctx.lineTo(cx + screenR, cy);
        ctx.stroke();
        ctx.setLineDash([]);
        // Çap etiketi
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Ø' + (gridR * 2).toFixed(1) + ' mm', cx, cy - 5);
    } else if (subtype.startsWith('half-')) {
        // Yarım daire: Genişlik ve yükseklik
        let w = screenR * 2;
        let h = screenR;
        let labelX = cx;
        let labelY = cy;
        
        if (subtype === 'half-top') {
            // Genişlik çizgisi (üstte)
            ctx.beginPath();
            ctx.moveTo(cx - screenR, cy);
            ctx.lineTo(cx + screenR, cy);
            ctx.stroke();
            // Yükseklik çizgisi (solda)
            ctx.beginPath();
            ctx.moveTo(cx - screenR - 10, cy);
            ctx.lineTo(cx - screenR - 10, cy - screenR);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText((gridR * 2).toFixed(1), cx, cy + 3);
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(gridR.toFixed(1), cx - screenR - 13, cy - screenR / 2);
        } else if (subtype === 'half-bottom') {
            ctx.beginPath();
            ctx.moveTo(cx - screenR, cy);
            ctx.lineTo(cx + screenR, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - screenR - 10, cy);
            ctx.lineTo(cx - screenR - 10, cy + screenR);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText((gridR * 2).toFixed(1), cx, cy - 3);
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(gridR.toFixed(1), cx - screenR - 13, cy + screenR / 2);
        } else if (subtype === 'half-left') {
            ctx.beginPath();
            ctx.moveTo(cx, cy - screenR);
            ctx.lineTo(cx, cy + screenR);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, cy - screenR - 10);
            ctx.lineTo(cx - screenR, cy - screenR - 10);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText((gridR * 2).toFixed(1), cx + 3, cy);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(gridR.toFixed(1), cx - screenR / 2, cy - screenR - 13);
        } else if (subtype === 'half-right') {
            ctx.beginPath();
            ctx.moveTo(cx, cy - screenR);
            ctx.lineTo(cx, cy + screenR);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, cy - screenR - 10);
            ctx.lineTo(cx + screenR, cy - screenR - 10);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText((gridR * 2).toFixed(1), cx - 3, cy);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(gridR.toFixed(1), cx + screenR / 2, cy - screenR - 13);
        }
    } else if (subtype.startsWith('quarter-')) {
        // Çeyrek daire: İki yarıçap çizgisi
        let x1, y1, x2, y2;
        
        if (subtype === 'quarter-tl') {
            x1 = cx; y1 = cy - screenR; // Üst
            x2 = cx - screenR; y2 = cy; // Sol
        } else if (subtype === 'quarter-tr') {
            x1 = cx; y1 = cy - screenR; // Üst
            x2 = cx + screenR; y2 = cy; // Sağ
        } else if (subtype === 'quarter-bl') {
            x1 = cx; y1 = cy + screenR; // Alt
            x2 = cx - screenR; y2 = cy; // Sol
        } else if (subtype === 'quarter-br') {
            x1 = cx; y1 = cy + screenR; // Alt
            x2 = cx + screenR; y2 = cy; // Sağ
        }
        
        // İlk yarıçap
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        // İkinci yarıçap
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Yarıçap etiketi (merkeze yakın)
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const labelOffX = (x1 + x2) / 2 - cx;
        const labelOffY = (y1 + y2) / 2 - cy;
        const labelDist = Math.sqrt(labelOffX * labelOffX + labelOffY * labelOffY);
        const normX = labelOffX / labelDist;
        const normY = labelOffY / labelDist;
        ctx.fillText('R=' + gridR.toFixed(1), cx + normX * screenR * 0.5, cy + normY * screenR * 0.5);
    }

    ctx.restore();
}


function drawAxes() {
    if (!controls.cbAxes.checked || !calc || calc.area <= 0) return;
    const colors = getCanvasColors();

    const cx = calc.centroidX;
    const cy = calc.centroidY;

    // Unified length for all axes (main and principal)
    const axisLen = Math.max(calc.xMax - calc.xMin, calc.yMax - calc.yMin) * 0.64;

    ctx.lineWidth = 1.5;

    // X ekseni (Lacivert)
    const xAxisColor = '#000080'; // Navy
    ctx.strokeStyle = xAxisColor;
    const xStart = gridToScreen(cx - axisLen, cy);
    const xEnd = gridToScreen(cx + axisLen, cy);
    ctx.beginPath();
    ctx.moveTo(xStart.x, xStart.y);
    ctx.lineTo(xEnd.x, xEnd.y);
    ctx.stroke();
    // X ok ucu
    ctx.fillStyle = xAxisColor; // Arrow head fill
    drawArrowHeadSimple(xEnd.x, xEnd.y, Math.atan2(xEnd.y - xStart.y, xEnd.x - xStart.x));
    // X Label
    ctx.font = 'italic 12px "Times New Roman"';
    ctx.fillText('x', xEnd.x - 15, xEnd.y + 12);

    // Y ekseni (Yeşil)
    const yAxisColor = '#008000'; // Green
    ctx.strokeStyle = yAxisColor;
    const yStart = gridToScreen(cx, cy - axisLen);
    const yEnd = gridToScreen(cx, cy + axisLen);
    ctx.beginPath();
    ctx.moveTo(yStart.x, yStart.y);
    ctx.lineTo(yEnd.x, yEnd.y);
    ctx.stroke();
    // Y ok ucu
    ctx.fillStyle = yAxisColor; // Arrow head fill
    drawArrowHeadSimple(yEnd.x, yEnd.y, Math.atan2(yEnd.y - yStart.y, yEnd.x - yStart.x));
    // Y Label
    ctx.font = 'italic 12px "Times New Roman"';
    ctx.fillText('y', yEnd.x + 8, yEnd.y + 15);

    // Asal eksenler
    if (controls.cbPrincipalAxes.checked) {
        const phiRad = calc.phi * DEG2RAD;
        // axisLen already defined above consistently

        ctx.strokeStyle = '#F27179';
        ctx.lineWidth = 2.25; // (Old: 1.5) %50 artırıldı

        // İki asal eksen doğrultusu
        const dir1 = { x: Math.cos(phiRad), y: Math.sin(phiRad) };
        const dir2 = { x: Math.cos(phiRad + Math.PI/2), y: Math.sin(phiRad + Math.PI/2) };

        // Hangi doğrultu daha "yatay"? (Mutlak x bileşeni daha büyük olan)
        let primaryDir, secondaryDir;
        if (Math.abs(dir1.x) >= Math.abs(dir1.y)) {
            primaryDir = dir1;     // xp adayı
            secondaryDir = dir2;   // yp adayı
        } else {
            primaryDir = dir2;     // xp adayı
            secondaryDir = dir1;   // yp adayı
        }

        // --- xp Ekseni (Yatay-ish) ---
        // Pozitif yönü seç: Grid X'in arttığı yön (Ekranda SOL)
        const xpSign = primaryDir.x >= 0 ? 1 : -1;
        const xpEndG = { x: cx + xpSign * axisLen * primaryDir.x, y: cy + xpSign * axisLen * primaryDir.y };
        const xpStartG = { x: cx - xpSign * axisLen * primaryDir.x, y: cy - xpSign * axisLen * primaryDir.y };
        
        const xpEndS = gridToScreen(xpEndG.x, xpEndG.y);
        const xpStartS = gridToScreen(xpStartG.x, xpStartG.y);

        ctx.beginPath();
        ctx.moveTo(xpStartS.x, xpStartS.y);
        ctx.lineTo(xpEndS.x, xpEndS.y);
        ctx.stroke();

        const scrAngX = Math.atan2(xpEndS.y - xpStartS.y, xpEndS.x - xpStartS.x);
        drawArrowHeadSimple(xpEndS.x, xpEndS.y, scrAngX);
        drawSubscriptText("x", "p", xpEndS.x + 20 * Math.cos(scrAngX), xpEndS.y + 20 * Math.sin(scrAngX), '#F27179');

        // --- yp Ekseni (Dikey-ish) ---
        // Pozitif yönü seç: Grid Y'nin arttığı yön (Ekranda AŞAĞI)
        const ypSign = secondaryDir.y >= 0 ? 1 : -1;
        const ypEndG = { x: cx + ypSign * axisLen * secondaryDir.x, y: cy + ypSign * axisLen * secondaryDir.y };
        const ypStartG = { x: cx - ypSign * axisLen * secondaryDir.x, y: cy - ypSign * axisLen * secondaryDir.y };

        const ypEndS = gridToScreen(ypEndG.x, ypEndG.y);
        const ypStartS = gridToScreen(ypStartG.x, ypStartG.y);

        ctx.beginPath();
        ctx.moveTo(ypStartS.x, ypStartS.y);
        ctx.lineTo(ypEndS.x, ypEndS.y);
        ctx.stroke();

        const scrAngY = Math.atan2(ypEndS.y - ypStartS.y, ypEndS.x - ypStartS.x);
        drawArrowHeadSimple(ypEndS.x, ypEndS.y, scrAngY);
        drawSubscriptText("y", "p", ypEndS.x + 20 * Math.cos(scrAngY), ypEndS.y + 20 * Math.sin(scrAngY), '#F27179');
    }
}

function drawRotatedAxes() {
    if (!controls.cbMohrCircle || !controls.cbMohrCircle.checked || !calc || calc.area <= 0) return;

    const cx = calc.centroidX;
    const cy = calc.centroidY;
    const axisLen = Math.max(calc.xMax - calc.xMin, calc.yMax - calc.yMin) * 0.64;

    const thetaRad = calc.rotationAngle * DEG2RAD;

    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]); // Kesikli çizgiler

    // X' ekseni (Turuncu)
    const xRotColor = '#E67E22'; 
    ctx.strokeStyle = xRotColor;
    ctx.fillStyle = xRotColor;
    
    const xDir = { x: Math.cos(thetaRad), y: Math.sin(thetaRad) };
    const xEndG = { x: cx + axisLen * xDir.x, y: cy + axisLen * xDir.y };
    const xStartG = { x: cx - axisLen * xDir.x, y: cy - axisLen * xDir.y };
    
    const xEndS = gridToScreen(xEndG.x, xEndG.y);
    const xStartS = gridToScreen(xStartG.x, xStartG.y);
    
    ctx.beginPath();
    ctx.moveTo(xStartS.x, xStartS.y);
    ctx.lineTo(xEndS.x, xEndS.y);
    ctx.stroke();
    
    const scrAngX = Math.atan2(xEndS.y - xStartS.y, xEndS.x - xStartS.x);
    drawArrowHeadSimple(xEndS.x, xEndS.y, scrAngX);
    drawSubscriptText("x", "'", xEndS.x + 20 * Math.cos(scrAngX), xEndS.y + 20 * Math.sin(scrAngX), xRotColor);

    // Y' ekseni (Mor)
    const yRotColor = '#9B59B6';
    ctx.strokeStyle = yRotColor;
    ctx.fillStyle = yRotColor;
    
    const yDir = { x: Math.cos(thetaRad + Math.PI/2), y: Math.sin(thetaRad + Math.PI/2) };
    const yEndG = { x: cx + axisLen * yDir.x, y: cy + axisLen * yDir.y };
    const yStartG = { x: cx - axisLen * yDir.x, y: cy - axisLen * yDir.y };
    
    const yEndS = gridToScreen(yEndG.x, yEndG.y);
    const yStartS = gridToScreen(yStartG.x, yStartG.y);
    
    ctx.beginPath();
    ctx.moveTo(yStartS.x, yStartS.y);
    ctx.lineTo(yEndS.x, yEndS.y);
    ctx.stroke();
    
    const scrAngY = Math.atan2(yEndS.y - yStartS.y, yEndS.x - yStartS.x);
    drawArrowHeadSimple(yEndS.x, yEndS.y, scrAngY);
    drawSubscriptText("y", "'", yEndS.x + 20 * Math.cos(scrAngY), yEndS.y + 20 * Math.sin(scrAngY), yRotColor);

    ctx.setLineDash([]);
}

// === BOYUTLANDIRMA ÇİZİMİ ===
function drawDimensions(previewShape = null) {
    if ((!calc.area || calc.area <= 0) && !previewShape) return;

    const colors = getCanvasColors();
    let { xMin, xMax, yMin, yMax, centroidX, centroidY } = calc;

    // Preview varsa sınırları yeniden hesapla
    const allShapes = [...rectangles, ...circles];
    if (previewShape) {
        allShapes.push(previewShape);
        
        // Recalculate geometric bounds
        let pxMin = Infinity, pxMax = -Infinity, pyMin = Infinity, pyMax = -Infinity;
        if (allShapes.length > 0) {
            allShapes.forEach(s => {
                if (s.x1 !== undefined) { // Rect
                    pxMin = Math.min(pxMin, s.x1, s.x2);
                    pxMax = Math.max(pxMax, s.x1, s.x2);
                    pyMin = Math.min(pyMin, s.y1, s.y2);
                    pyMax = Math.max(pyMax, s.y1, s.y2);
                } else if (s.cx !== undefined) { // Circle
                    const subtype = s.subtype || 'full';
                    let cmX = s.cx - s.r, cmXX = s.cx + s.r;
                    let cmY = s.cy - s.r, cmYY = s.cy + s.r;

                    // Grid Coordinate System: X-left (negative right), Y-down (positive down)
                    // half-top: py <= cy (Smaller Y). Bounds: [cy-r, cy] -> cmY=cy-r, cmYY=cy
                    // half-bottom: py >= cy (Larger Y). Bounds: [cy, cy+r] -> cmY=cy, cmYY=cy+r
                    // half-left: px >= cx (Larger X). Bounds: [cx, cx+r] -> cmX=cx, cmXX=cx+r
                    // half-right: px <= cx (Smaller X). Bounds: [cx-r, cx] -> cmX=cx-r, cmXX=cx

                    if (subtype === 'half-top') { cmYY = s.cy; } // Top: Y from cy-r to cy
                    else if (subtype === 'half-bottom') { cmY = s.cy; } // Bottom: Y from cy to cy+r
                    else if (subtype === 'half-right') { cmXX = s.cx; } // Right (Small X): X from cx-r to cx
                    else if (subtype === 'half-left') { cmX = s.cx; } // Left (Large X): X from cx to cx+r
                    else if (subtype === 'quarter-tr') { cmXX = s.cx; cmYY = s.cy; } // TR (Small X, Small Y)
                    else if (subtype === 'quarter-tl') { cmX = s.cx; cmYY = s.cy; } // TL (Large X, Small Y)
                    else if (subtype === 'quarter-bl') { cmX = s.cx; cmY = s.cy; } // BL (Large X, Large Y)
                    else if (subtype === 'quarter-br') { cmXX = s.cx; cmY = s.cy; } // BR (Small X, Large Y)

                    pxMin = Math.min(pxMin, cmX);
                    pxMax = Math.max(pxMax, cmXX);
                    pyMin = Math.min(pyMin, cmY);
                    pyMax = Math.max(pyMax, cmYY);
                }
            });
            xMin = pxMin; xMax = pxMax; yMin = pyMin; yMax = pyMax;
        } else {
             // Sadece preview var ve o da hatalıysa
             return;
        }
        
        // centroidX/Y güncellenmiyor (Preview sırasında kütle merkezi değişimi çizilmiyor)
        // Ancak ilk eleman çiziliyorsa centroid merkezdedir
        if (!calc.area || calc.area <= 0) {
            centroidX = (xMin + xMax) / 2;
            centroidY = (yMin + yMax) / 2;
        }
    }
    
    if (!isFinite(xMin) || !isFinite(xMax) || !isFinite(yMin) || !isFinite(yMax)) return;

    const width = xMax - xMin;
    const height = yMax - yMin;

    ctx.save();
    const dimColor = '#888888'; // Daha açık gri
    ctx.strokeStyle = dimColor;
    ctx.fillStyle = dimColor;
    ctx.font = '11px Arial';
    ctx.lineWidth = 1;

    const scale = viewState.zoom;
    const gDist = gridSpacing * scale; // 1 Izgara mesafesi (pixel)

    // Seviyeli ofsetler (Şekle olan uzaklık)
    // Şekle en yakın çizgi 1 ızgara, sonrakiler de 1'er ızgara mesafeli
    const level1 = gDist; 
    const level2 = level1 + gDist;
    const level3 = level2 + gDist;

    // --- 1. YATAY BOYUTLAR (TOP & BOTTOM) ---
    
    // Gather points for extremes (X and Y)
    let xMinLocal = xMin, xMaxLocal = xMax, yMinLocal = yMin, yMaxLocal = yMax;
    
    if (previewShape) {
        if (previewShape.x1 !== undefined) {
            xMinLocal = Math.min(xMinLocal, previewShape.x1, previewShape.x2);
            xMaxLocal = Math.max(xMaxLocal, previewShape.x1, previewShape.x2);
            yMinLocal = Math.min(yMinLocal, previewShape.y1, previewShape.y2);
            yMaxLocal = Math.max(yMaxLocal, previewShape.y1, previewShape.y2);
        } else if (previewShape.cx !== undefined) {
            const r = previewShape.r;
            // Simplified extreme check for preview
            xMinLocal = Math.min(xMinLocal, previewShape.cx - r);
            xMaxLocal = Math.max(xMaxLocal, previewShape.cx + r);
            yMinLocal = Math.min(yMinLocal, previewShape.cy - r);
            yMaxLocal = Math.max(yMaxLocal, previewShape.cy + r);
        }
    }

    const currentWidth = xMaxLocal - xMinLocal;
    const currentHeight = yMaxLocal - yMinLocal;

    // A) YATAY BOYUTLAR (TOP & BOTTOM)
    const screenTopY = gridToScreen(xMinLocal, yMinLocal).y;
    const screenBottomY = gridToScreen(xMinLocal, yMaxLocal).y;
    
    // Toplam Genişlik (ALTTA)
    const bLeft = gridToScreen(xMaxLocal, yMaxLocal);
    const bRight = gridToScreen(xMinLocal, yMaxLocal);
    drawDimLine(bLeft.x, screenBottomY + level1, bRight.x, screenBottomY + level1, currentWidth.toFixed(1) + " mm", false, 1);

    // Ağırlık Merkezi Mesafeleri (ÜSTTE)
    const cGrid = gridToScreen(centroidX, centroidY);
    const dToMin = Math.abs(centroidX - xMinLocal);
    const dToMax = Math.abs(centroidX - xMaxLocal);

    if (dToMax > 0.1) {
        const pEdge = gridToScreen(xMaxLocal, yMinLocal);
        drawDimLine(pEdge.x, screenTopY - level1, cGrid.x, screenTopY - level1, dToMax.toFixed(1) + " mm", false, -1);
    }
    if (dToMin > 0.1) {
        const pEdge = gridToScreen(xMinLocal, yMinLocal);
        drawDimLine(cGrid.x, screenTopY - level1, pEdge.x, screenTopY - level1, dToMin.toFixed(1) + " mm", false, -1);
    }

    // B) DİKEY BOYUTLAR (LEFT & RIGHT)
    const screenLeftX = gridToScreen(xMaxLocal, yMinLocal).x;
    const screenRightX = gridToScreen(xMinLocal, yMinLocal).x;
    
    // Toplam Yükseklik (SOLDA)
    const p1Y = gridToScreen(xMaxLocal, yMinLocal);
    const p2Y = gridToScreen(xMaxLocal, yMaxLocal);
    drawDimLine(screenLeftX - level1, p1Y.y, screenLeftX - level1, p2Y.y, currentHeight.toFixed(1) + " mm", true, -1);

    // Ağırlık Merkezi Mesafeleri (SAĞDA)
    const dToBottom = Math.abs(centroidY - yMaxLocal);
    const dToTop = Math.abs(centroidY - yMinLocal);
    if (dToTop > 0.1) {
        const p1 = gridToScreen(xMinLocal, yMinLocal);
        const pC = gridToScreen(xMinLocal, centroidY);
        drawDimLine(screenRightX + level1, p1.y, screenRightX + level1, pC.y, dToTop.toFixed(1) + " mm", true, 1);
    }
    if (dToBottom > 0.1) {
        const p2 = gridToScreen(xMinLocal, yMaxLocal);
        const pC = gridToScreen(xMinLocal, centroidY);
        drawDimLine(screenRightX + level1, pC.y, screenRightX + level1, p2.y, dToBottom.toFixed(1) + " mm", true, 1);
    }

    // Dairesel Elemanlar İçin Özel İşaretler (Merkezde kalsın)
    circles.forEach(c => {
        const subtype = c.subtype || 'full';
        const pCenter = gridToScreen(c.cx, c.cy);
        const scale = viewState.zoom;
        const rPix = c.r * scale;

        ctx.beginPath();
        ctx.setLineDash([2, 4]);

        if (subtype === 'full') {
            ctx.moveTo(pCenter.x - rPix, pCenter.y); ctx.lineTo(pCenter.x + rPix, pCenter.y);
            ctx.moveTo(pCenter.x, pCenter.y - rPix); ctx.lineTo(pCenter.x, pCenter.y + rPix);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    });

    ctx.restore();
}

function drawDimLine(x1, y1, x2, y2, text, vertical = false, textSide = -1) {
    // textSide: -1 -> above/left, 1 -> below/right
    
    // Ana çizgi
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Ok uçları (Diagonaller ve Dik çizgiler)
    const tick = 4;
    ctx.beginPath();
    ctx.moveTo(x1 - tick, y1 + tick); ctx.lineTo(x1 + tick, y1 - tick);
    ctx.moveTo(x2 - tick, y2 + tick); ctx.lineTo(x2 + tick, y2 - tick);
    
    if (vertical) {
        ctx.moveTo(x1 - tick, y1); ctx.lineTo(x1 + tick, y1);
        ctx.moveTo(x2 - tick, y2); ctx.lineTo(x2 + tick, y2);
    } else {
        ctx.moveTo(x1, y1 - tick); ctx.lineTo(x1, y1 + tick);
        ctx.moveTo(x2, y2 - tick); ctx.lineTo(x2, y2 + tick);
    }
    ctx.stroke();

    // Yazı
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const offset = textSide * 12;

    if (vertical) {
        ctx.save();
        ctx.translate((x1 + x2) / 2 + offset, (y1 + y2) / 2);
        ctx.rotate(Math.PI / 2);
        ctx.fillText(text, 0, 0);
        ctx.restore();
    } else {
        ctx.fillText(text, (x1 + x2) / 2, (y1 + y2) / 2 + offset);
    }
}

function drawCentroid() {
    if (!controls.cbGeometricCenter.checked || !calc || calc.area <= 0) return;
    const colors = getCanvasColors();

    const pos = gridToScreen(calc.centroidX, calc.centroidY);

    ctx.fillStyle = colors.textColor;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'italic 12px Times New Roman';
    ctx.fillText('G', pos.x + 6, pos.y - 6);
}

function getPartialCircleCentroid(c) {
    // Returns the actual centroid of a partial circle
    // For a semicircle: centroid is at 4r/(3π) from the diameter
    // For a quarter circle: centroid is at 4r/(3π) from each straight edge
    const cx = c.cx;
    const cy = c.cy;
    const r = c.r;
    const subtype = c.subtype || 'full';
    
    const offset = (4 * r) / (3 * Math.PI);
    
    if (subtype === 'full') {
        return { x: cx, y: cy };
    }
    
    // Half circles - offset towards the curved part
    // Grid: X-left (larger X = left), Y-down (larger Y = down)
    if (subtype === 'half-top') {
        // Top half: curved part at top (smaller Y), flat edge at cy
        return { x: cx, y: cy - offset };
    }
    if (subtype === 'half-bottom') {
        // Bottom half: curved part at bottom (larger Y), flat edge at cy
        return { x: cx, y: cy + offset };
    }
    if (subtype === 'half-left') {
        // Left half: curved part at left (larger X), flat edge at cx
        return { x: cx + offset, y: cy };
    }
    if (subtype === 'half-right') {
        // Right half: curved part at right (smaller X), flat edge at cx
        return { x: cx - offset, y: cy };
    }
    
    // Quarter circles - offset in both directions
    if (subtype === 'quarter-tr') {
        // Top-Right: curved towards top (smaller Y) and right (smaller X)
        return { x: cx - offset, y: cy - offset };
    }
    if (subtype === 'quarter-tl') {
        // Top-Left: curved towards top (smaller Y) and left (larger X)
        return { x: cx + offset, y: cy - offset };
    }
    if (subtype === 'quarter-bl') {
        // Bottom-Left: curved towards bottom (larger Y) and left (larger X)
        return { x: cx + offset, y: cy + offset };
    }
    if (subtype === 'quarter-br') {
        // Bottom-Right: curved towards bottom (larger Y) and right (smaller X)
        return { x: cx - offset, y: cy + offset };
    }
    
    return { x: cx, y: cy };
}

function drawElementCenters() {
    // Not used in dismerkezlik mode
    return;
    if (!controls.cbElementCenters || !controls.cbElementCenters.checked) return;
    if (!calc || calc.area <= 0) return;

    const colors = getCanvasColors();
    const gScreen = gridToScreen(calc.centroidX, calc.centroidY);
    
    // Style for dimension lines
    ctx.strokeStyle = '#8B4513'; // SaddleBrown for visibility
    ctx.fillStyle = '#8B4513';
    ctx.lineWidth = 1;
    ctx.font = '10px Consolas';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.setLineDash([4, 3]);

    // Draw for Rectangles
    rectangles.forEach((r, i) => {
        const partCX = (r.x1 + r.x2) / 2;
        const partCY = (r.y1 + r.y2) / 2;
        const pScreen = gridToScreen(partCX, partCY);
        
        // Draw part centroid marker
        ctx.beginPath();
        ctx.arc(pScreen.x, pScreen.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#8B4513';
        ctx.fill();
        
        // Calculate dx and dy (distances from part centroid to overall centroid)
        const dx = partCX - calc.centroidX;
        const dy = partCY - calc.centroidY;
        
        // Draw horizontal dimension line (dx)
        if (Math.abs(dx) > 0.5) {
            const gSame = gridToScreen(calc.centroidX, partCY);
            ctx.beginPath();
            ctx.moveTo(pScreen.x, pScreen.y);
            ctx.lineTo(gSame.x, pScreen.y);
            ctx.stroke();
            
            // Label
            const midX = (pScreen.x + gSame.x) / 2;
            ctx.setLineDash([]);
            ctx.fillStyle = colors.background;
            const textW = ctx.measureText(`dx=${Math.abs(dx).toFixed(1)}`).width + 4;
            ctx.fillRect(midX - textW/2, pScreen.y - 16, textW, 12);
            ctx.fillStyle = '#8B4513';
            ctx.fillText(`dx=${Math.abs(dx).toFixed(1)}`, midX, pScreen.y - 10);
            ctx.setLineDash([4, 3]);
        }
        
        // Draw vertical dimension line (dy)
        if (Math.abs(dy) > 0.5) {
            const gSame = gridToScreen(partCX, calc.centroidY);
            ctx.beginPath();
            ctx.moveTo(pScreen.x, pScreen.y);
            ctx.lineTo(pScreen.x, gSame.y);
            ctx.stroke();
            
            // Label
            const midY = (pScreen.y + gSame.y) / 2;
            ctx.setLineDash([]);
            ctx.fillStyle = colors.background;
            const textW = ctx.measureText(`dy=${Math.abs(dy).toFixed(1)}`).width + 4;
            ctx.fillRect(pScreen.x + 4, midY - 6, textW, 12);
            ctx.fillStyle = '#8B4513';
            ctx.fillText(`dy=${Math.abs(dy).toFixed(1)}`, pScreen.x + 4 + textW/2, midY);
            ctx.setLineDash([4, 3]);
        }
        
        // Label: Part number
        ctx.setLineDash([]);
        ctx.fillStyle = colors.background;
        ctx.fillRect(pScreen.x - 8, pScreen.y + 5, 16, 12);
        ctx.fillStyle = '#8B4513';
        ctx.fillText(`D${i+1}`, pScreen.x, pScreen.y + 11);
        ctx.setLineDash([4, 3]);
    });

    // Draw for Circles (including partial circles)
    circles.forEach((c, i) => {
        // Get the actual centroid of the circle (handles partial circles)
        const partCentroid = getPartialCircleCentroid(c);
        const pScreen = gridToScreen(partCentroid.x, partCentroid.y);
        
        // Draw part centroid marker
        ctx.beginPath();
        ctx.arc(pScreen.x, pScreen.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#8B4513';
        ctx.fill();
        
        // Calculate dx and dy using actual centroid
        const dx = partCentroid.x - calc.centroidX;
        const dy = partCentroid.y - calc.centroidY;
        
        // Horizontal dx
        if (Math.abs(dx) > 0.5) {
            const gSame = gridToScreen(calc.centroidX, partCentroid.y);
            ctx.beginPath();
            ctx.moveTo(pScreen.x, pScreen.y);
            ctx.lineTo(gSame.x, pScreen.y);
            ctx.stroke();
            
            const midX = (pScreen.x + gSame.x) / 2;
            ctx.setLineDash([]);
            ctx.fillStyle = colors.background;
            const textW = ctx.measureText(`dx=${Math.abs(dx).toFixed(1)}`).width + 4;
            ctx.fillRect(midX - textW/2, pScreen.y - 16, textW, 12);
            ctx.fillStyle = '#8B4513';
            ctx.fillText(`dx=${Math.abs(dx).toFixed(1)}`, midX, pScreen.y - 10);
            ctx.setLineDash([4, 3]);
        }
        
        // Vertical dy
        if (Math.abs(dy) > 0.5) {
            const gSame = gridToScreen(partCentroid.x, calc.centroidY);
            ctx.beginPath();
            ctx.moveTo(pScreen.x, pScreen.y);
            ctx.lineTo(pScreen.x, gSame.y);
            ctx.stroke();
            
            const midY = (pScreen.y + gSame.y) / 2;
            ctx.setLineDash([]);
            ctx.fillStyle = colors.background;
            const textW = ctx.measureText(`dy=${Math.abs(dy).toFixed(1)}`).width + 4;
            ctx.fillRect(pScreen.x + 4, midY - 6, textW, 12);
            ctx.fillStyle = '#8B4513';
            ctx.fillText(`dy=${Math.abs(dy).toFixed(1)}`, pScreen.x + 4 + textW/2, midY);
            ctx.setLineDash([4, 3]);
        }
        
        // Label
        ctx.setLineDash([]);
        ctx.fillStyle = colors.background;
        ctx.fillRect(pScreen.x - 8, pScreen.y + 5, 16, 12);
        ctx.fillStyle = '#8B4513';
        ctx.fillText(`C${i+1}`, pScreen.x, pScreen.y + 11);
        ctx.setLineDash([4, 3]);
    });

    ctx.setLineDash([]);
}

function getNeutralAxisAnchor() {
    const cx = calc.centroidX;
    const cy = calc.centroidY;

    // Anchor Point (P0) belirleme
    // Eğer xt, yt sonsuz ise (basit eğilme), merkezden (cx, cy) geçer.
    // Değilse eksenleri kestiği noktalardan birini referans al.

    let p0 = { x: cx, y: cy };

    const xt = calc.neutralXt;
    const yt = calc.neutralYt;

    // Sonsuzluk kontrolü (Büyük sayı kontrolü)
    const isXtInf = !isFinite(xt) || Math.abs(xt) > 1e12;
    const isYtInf = !isFinite(yt) || Math.abs(yt) > 1e12;

    // x_t ve y_t ızgara eksenlerindedir (G'ye göre, x sola, y aşağı +): kesişim noktası G + (x_t, 0) / G + (0, y_t)
    if (!isXtInf) {
        p0 = { x: cx + xt, y: cy };
    } else if (!isYtInf) {
        p0 = { x: cx, y: cy + yt };
    }

    return p0;
}

function drawNeutralAxis() {
    if (rectangles.length === 0 && circles.length === 0) return;
    if (Math.abs(calc.moment) < 1e-6) return;

    const phiRad = calc.neutralPhi * DEG2RAD; 
    const p0 = getNeutralAxisAnchor();

    const size = Math.sqrt(
        Math.pow(calc.xMax - calc.xMin, 2) +
        Math.pow(calc.yMax - calc.yMin, 2)
    );
    const axisLen = size * 0.68; // Standart uzunluk (Küçültüldü)

    // Tarafsız eksen yön vektörü
    const naDirX = Math.cos(phiRad);
    const naDirY = Math.sin(phiRad);

    // Tarafsız ekseni ağırlık merkezine göre ortala (Görsel denge için)
    const cx = calc.centroidX;
    const cy = calc.centroidY;
    const s = (cx - p0.x) * naDirX + (cy - p0.y) * naDirY;
    const pCenter = { x: p0.x + s * naDirX, y: p0.y + s * naDirY };

    // Tarafsız eksen her iki yönde eşit uzunlukta çizilir
    const p1 = gridToScreen(
        pCenter.x - axisLen * naDirX,
        pCenter.y - axisLen * naDirY
    );
    const p2 = gridToScreen(
        pCenter.x + axisLen * naDirX,
        pCenter.y + axisLen * naDirY
    );

    ctx.strokeStyle = '#F27179';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4, 2, 4]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Etiket
    ctx.fillStyle = '#000';
    ctx.font = '11px sans-serif';
    ctx.fillText('T.E.', p1.x + 5, p1.y - 5);
}

/// === GERİLME HARİTASI ===
// Gerilmeyi kesitin kendi alanı üzerinde renkle gösterir. drawStressDistribution
// diyagramı kesitin yanına çizerken, harita değeri doğrudan malzemenin üstüne boyar.
// 2B tuval, renk skalası ve 3B gövde köşe renkleri TEK bu modelden beslenir
// (stressColorPos); üçü hiçbir zaman ayrışmasın diye.

// Sapmalı (diverging) palet: basınç mavi, çekme kırmızı, σ = 0 nötr.
// Duraklar u ∈ [-1, 1] üzerinde tanımlıdır ve u = 0 daima nötr renktir; burulma
// uygulamasındaki jet skalasından bilinçli olarak ayrılır, çünkü τ işaretsizken
// σ İŞARETLİDİR: tarafsız eksenin haritada kendiliğinden okunması ancak sıfırın
// sabit bir renge çakılmasıyla olur.
const STRESS_MAP_PALETTE = [
    { u: -1.00, c: [ 33, 102, 172] },
    { u: -0.60, c: [ 67, 147, 195] },
    { u: -0.30, c: [146, 197, 222] },
    { u: -0.10, c: [209, 229, 240] },
    { u:  0.00, c: [247, 247, 247] },
    { u:  0.10, c: [253, 219, 199] },
    { u:  0.30, c: [244, 165, 130] },
    { u:  0.60, c: [214,  96,  77] },
    { u:  1.00, c: [178,  24,  43] }
];

function stressMapRGB(u) {
    const v = isFinite(u) ? Math.max(-1, Math.min(1, u)) : 0;
    const p = STRESS_MAP_PALETTE;
    for (let i = 1; i < p.length; i++) {
        if (v <= p[i].u) {
            const a = p[i - 1], b = p[i];
            const span = b.u - a.u;
            const f = span < 1e-12 ? 0 : (v - a.u) / span;
            return [
                Math.round(a.c[0] + (b.c[0] - a.c[0]) * f),
                Math.round(a.c[1] + (b.c[1] - a.c[1]) * f),
                Math.round(a.c[2] + (b.c[2] - a.c[2]) * f)
            ];
        }
    }
    const last = p[p.length - 1].c;
    return [last[0], last[1], last[2]];
}

function stressMapColor(u) {
    const c = stressMapRGB(u);
    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

// === RENK ÖLÇEĞİ AYARLARI ===
// Ölçek modu, haritanın hangi ARALIĞA oturacağını belirler:
//   'auto'  → kesitin KENDİ ucu (|σ|mak). Dağılımın BİÇİMİ okunur; σ ile |σ|mak
//             birlikte momentle ölçeklendiğinden renkler momentten bağımsızdır.
//   'fixed' → ±σ_ref (kullanıcının girdiği referans, örn. emniyet gerilmesi).
//             Renkler gerilmenin MUTLAK şiddetini gösterir: moment büyüdükçe
//             kesit soluktan doyuma gider, σ_ref aşılınca uç renkte doyar.
// Aralık her iki modda da SIFIRA GÖRE SİMETRİKTİR; asimetrik bir aralık σ = 0'ı
// paletin ortasından kaydırır ve tarafsız eksen nötr rengini kaybederdi.
//
// Gama ise rampanın EĞRİSİDİR (aralığı değil): u → sign(u)·|u|^γ. İşaret
// korunarak uygulanır, yoksa sıfır yine kayardı. γ<1 tarafsız eksene yakın
// düşük gerilme farklarını, γ>1 uç liflerdeki farkları ayırt eder.
const STRESS_SCALE_KEY = 'eccentricityStressScale';
const STRESS_GAMMA_MIN = 0.2, STRESS_GAMMA_MAX = 5;
const STRESS_SPAN_EPS = 1e-12;
let stressScaleMode = 'auto';
let stressRefSigma = 100;        // MPa — yalnız 'fixed' modda kullanılır
let stressGamma = 1;

function stressFieldRange() {
    if (stressScaleMode === 'fixed') {
        return { vRef: Math.max(0, stressRefSigma), fixed: true };
    }
    const hi = (typeof calc !== 'undefined' && calc)
        ? Math.max(Math.abs(calc.sigmaMax || 0), Math.abs(calc.sigmaMin || 0)) : 0;
    return { vRef: hi, fixed: false };
}

// İşareti koruyan gama rampası
function stressRampPos(u) {
    const c = u < -1 ? -1 : (u > 1 ? 1 : u);
    if (stressGamma === 1 || c === 0) return c;
    return Math.sign(c) * Math.pow(Math.abs(c), stressGamma);
}

// Ham σ → palet konumu u ∈ [-1, 1]
function stressColorPos(sigma, range) {
    const r = range || stressFieldRange();
    if (!(r.vRef > STRESS_SPAN_EPS) || !isFinite(sigma)) return 0;
    return stressRampPos(sigma / r.vRef);
}

// stressColorPos'un tersi: paletin u konumundaki renk hangi σ değerine düşer.
// Renk duraklarını σ ekseninde doğru yere koymak için gerekir.
function stressSigmaAtPos(u, range) {
    const r = range || stressFieldRange();
    const a = Math.abs(u < -1 ? -1 : (u > 1 ? 1 : u));
    const s = (stressGamma === 1 || a === 0) ? a : Math.pow(a, 1 / stressGamma);
    return Math.sign(u) * s * r.vRef;
}

// Kesitteki herhangi bir noktanın gerilmesi. (dx, dy) AĞIRLIK MERKEZİNE göredir;
// calculateStresses ile aynı eksenel ve eğilme gerilmeleri toplanır.
function sectionStressAt(dx, dy) {
    if (!(calc.area > 0)) return 0;
    return calc.totalForce / calc.area + calc.Gx * dx + calc.Gy * dy;
}

// Harita 2B tuvali, renk skalasını ve 3B gövdeyi birlikte besler:
// ölçek ayarı değişince üçü de yenilenmeli
function redrawStressScale() {
    draw();
    if (typeof window.update3DVisualization === 'function') window.update3DVisualization();
}

// Referans üst sınır yalnız sabit ölçekte anlamlıdır; otomatik moddayken gizlenir
function markStressScale() {
    document.querySelectorAll('[data-stress-scale]').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-stress-scale') === stressScaleMode);
    });
    const row = document.getElementById('stressRefRow');
    if (row) row.style.display = (stressScaleMode === 'fixed') ? 'flex' : 'none';
}

function setStressScaleMode(mode) {
    stressScaleMode = (mode === 'fixed') ? 'fixed' : 'auto';
    markStressScale();
    saveStressScale();
    redrawStressScale();
}

function saveStressScale() {
    prefSet(STRESS_SCALE_KEY,
        JSON.stringify({ mode: stressScaleMode, ref: stressRefSigma, gamma: stressGamma }));
}

function initStressScale() {
    try {
        const s = JSON.parse(prefGet(STRESS_SCALE_KEY) || 'null');
        if (s) {
            if (s.mode === 'fixed' || s.mode === 'auto') stressScaleMode = s.mode;
            if (Number.isFinite(s.ref) && s.ref > 0) stressRefSigma = s.ref;
            if (Number.isFinite(s.gamma) && s.gamma > 0) {
                stressGamma = Math.max(STRESS_GAMMA_MIN, Math.min(STRESS_GAMMA_MAX, s.gamma));
            }
        }
    } catch (e) { /* bozuk kayıt: varsayılanlarla devam */ }

    const tbRef = document.getElementById('tbStressRef');
    if (tbRef) tbRef.value = stressRefSigma;
    const tbGamma = document.getElementById('tbStressGamma');
    if (tbGamma) tbGamma.value = stressGamma;
    markStressScale();
    updateStressScaleRow();
}

// Ölçek denetimleri yalnız harita açıkken anlamlıdır
function updateStressScaleRow() {
    const row = document.getElementById('stressScaleRow');
    if (!row) return;
    const on = controls.cbStressMap && controls.cbStressMap.checked;
    row.style.display = on ? 'block' : 'none';
}

// Renk skalasının uçları. 2B tuvaldeki çubuk ve 3B panelindeki lejant BURADAN
// beslenir, yoksa aynı kesit iki panelde farklı sayılar gösterirdi.
// Sabit ölçekte aralık kullanıcının referansıdır (±σ_ref), otomatikte kesitin
// gerçek uçlarıdır — böylece otomatik moddaki çubukta görünen her renk kesitte
// de gerçekten bulunur.
function stressBarRange() {
    if (!(calc.area > 0) || Math.max(Math.abs(calc.sigmaMin), Math.abs(calc.sigmaMax)) < STRESS_SPAN_EPS) return null;
    const range = stressFieldRange();
    if (!(range.vRef > STRESS_SPAN_EPS)) return null;
    return range.fixed
        ? { min: -range.vRef, max: range.vRef, range }
        : { min: calc.sigmaMin, max: calc.sigmaMax, range };
}

// Haritanın gradyan geometrisini hazırlar. σ yalnızca gradyan doğrultusunda
// değiştiğinden, uç lifleri bu doğrultuya izdüşürmek ekranda doğrusal bir renk
// geçişi kurmaya yeter: geçişin eş-renk çizgileri eş-gerilme doğrularıyla çakışır.
function getStressMapGeometry() {
    if (rectangles.length === 0 && circles.length === 0) return null;
    if (calc.area <= 0) return null;

    const sigMin = calc.sigmaMin, sigMax = calc.sigmaMax;

    const br = stressBarRange();
    if (!br) return null;
    const range = br.range;

    const base = { sigmaMin: sigMin, sigmaMax: sigMax, range, barMin: br.min, barMax: br.max };
    const gradLen = Math.sqrt(calc.Gx * calc.Gx + calc.Gy * calc.Gy);

    // Üniform gerilme: gradyan yok, kesit tek renge boyanır
    if (gradLen < 1e-15 || Math.abs(sigMax - sigMin) < 1e-12) {
        return Object.assign({ uniform: true }, base);
    }
    if (!calc.minStressPoint || !calc.maxStressPoint) return null;

    const nx = calc.Gx / gradLen, ny = calc.Gy / gradLen;
    const cx = calc.centroidX, cy = calc.centroidY;

    const dMin = (calc.minStressPoint.x - cx) * nx + (calc.minStressPoint.y - cy) * ny;
    const dMax = (calc.maxStressPoint.x - cx) * nx + (calc.maxStressPoint.y - cy) * ny;

    // gridToScreen bir yansıma + düzgün ölçeklemedir, yani dikliği korur;
    // bu yüzden gradyan doğrultusu ekrana bozulmadan taşınır
    const a = gridToScreen(cx + dMin * nx, cy + dMin * ny);
    const b = gridToScreen(cx + dMax * nx, cy + dMax * ny);

    // Aşırı uzaklaşmada iki uç ekranda çakışırsa gradyan kurulamaz
    if (Math.abs(b.x - a.x) < 0.5 && Math.abs(b.y - a.y) < 0.5) {
        return Object.assign({ uniform: true }, base);
    }

    return Object.assign({ uniform: false, a, b }, base);
}

// Renk duraklarını σ ekseninde [sMin, sMax] aralığına yerleştirir.
// Palet düğümleri rampanın kırılma noktalarıdır; γ = 1'de bunları koymak
// geçişi birebir verir, γ ≠ 1'de aralar da örneklenir çünkü düğümler arası
// artık doğrusal değildir.
function addStressMapStops(grad, sMin, sMax, range) {
    const r = range || stressFieldRange();
    const span = sMax - sMin;
    const ts = new Set([0, 1]);

    if (span > STRESS_SPAN_EPS) {
        STRESS_MAP_PALETTE.forEach(p => {
            const t = (stressSigmaAtPos(p.u, r) - sMin) / span;
            if (t > 0 && t < 1) ts.add(t);
        });
        if (stressGamma !== 1) {
            for (let i = 1; i < 32; i++) ts.add(i / 32);
        }
    }

    [...ts].sort((x, y) => x - y).forEach(t => {
        const sigma = sMin + span * t;
        grad.addColorStop(Math.max(0, Math.min(1, t)), stressMapColor(stressColorPos(sigma, r)));
    });
}

function getStressMapFill(targetCtx, geo) {
    if (geo.uniform) return stressMapColor(stressColorPos(geo.sigmaMax, geo.range));
    const grad = targetCtx.createLinearGradient(geo.a.x, geo.a.y, geo.b.x, geo.b.y);
    addStressMapStops(grad, geo.sigmaMin, geo.sigmaMax, geo.range);
    return grad;
}

// Tuvalin sağ kenarındaki renk skalası: üstte büyük σ, altta küçük σ.
// Tuvale çizildiği için PNG/SVG dışa aktarımına da dahil olur.
function drawStressColorbar(geo) {

    const colors = getCanvasColors();
    const W = canvas.width, H = canvas.height;

    const span = geo.barMax - geo.barMin;
    const hi = Math.max(Math.abs(geo.barMin), Math.abs(geo.barMax));
    const decimals = hi >= 100 ? 0 : (hi >= 10 ? 1 : 2);

    ctx.setLineDash([]);
    ctx.font = '11px sans-serif';

    // Şerit, en geniş etiket sığacak kadar sola çekilir
    const labelW = Math.max(
        ctx.measureText(geo.barMax.toFixed(decimals)).width,
        ctx.measureText(geo.barMin.toFixed(decimals)).width
    );
    const barW = 16;
    const barH = Math.max(120, Math.min(280, H * 0.45));
    const x = W - (barW + labelW + 23);
    if (x < 60 || H < barH + 40) return;     // dar tuvalde skalayı gizle

    // Sağ üstteki tuval kontrol butonlarının altında kal
    let y = Math.max(120, (H - barH) / 2);
    if (y + barH > H - 16) y = H - 16 - barH;
    if (y < 8) return;

    // Zemin paneli: tarafsız eksen kesitin dışına taşıp skalanın altından
    // geçebildiği için skala kendi zemini üzerinde okunur kalsın
    const padL = x - 36, padR = x + barW + 11 + labelW;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = colors.background;
    ctx.fillRect(padL, y - 26, padR - padL, barH + 38);
    ctx.restore();
    ctx.strokeStyle = colors.gridLineMajor;
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, y - 26, padR - padL, barH + 38);

    // Şerit (alt uç barMin, üst uç barMax)
    let barFill;
    if (span <= STRESS_SPAN_EPS) {
        barFill = stressMapColor(stressColorPos(geo.barMax, geo.range));
    } else {
        const grad = ctx.createLinearGradient(0, y + barH, 0, y);
        addStressMapStops(grad, geo.barMin, geo.barMax, geo.range);
        barFill = grad;
    }
    ctx.fillStyle = barFill;
    ctx.fillRect(x, y, barW, barH);

    ctx.strokeStyle = colors.textColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, barW, barH);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colors.textColor;

    if (span <= STRESS_SPAN_EPS) {
        // Üniform gerilme: tek değer
        ctx.fillText(geo.barMax.toFixed(decimals), x + barW + 7, y + barH / 2);
    } else {
        const sigmaToY = (s) => y + barH * (geo.barMax - s) / span;
        const TICKS = 4;

        for (let i = 0; i <= TICKS; i++) {
            const s = geo.barMax - span * (i / TICKS);
            const ty = sigmaToY(s);

            ctx.strokeStyle = colors.textColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + barW, ty);
            ctx.lineTo(x + barW + 4, ty);
            ctx.stroke();

            ctx.fillStyle = colors.textColor;
            ctx.fillText(s.toFixed(decimals), x + barW + 7, ty);
        }

        // Sabit ölçekte kesitin gerçek uçları skalanın neresine düşüyor?
        // Bu işaretler olmadan "σ_ref'in ne kadarındayız" okunamaz.
        if (geo.range.fixed) {
            ctx.strokeStyle = colors.textColor;
            ctx.lineWidth = 2;
            [geo.sigmaMax, geo.sigmaMin].forEach(s => {
                const my = sigmaToY(Math.max(geo.barMin, Math.min(geo.barMax, s)));
                ctx.beginPath();
                ctx.moveTo(x - 5, my);
                ctx.lineTo(x, my);
                ctx.stroke();
            });
        }

        // σ = 0 tarafsız eksene karşılık gelir; aralığın içindeyse ayrıca işaretle
        if (geo.barMin < 0 && geo.barMax > 0) {
            const zy = sigmaToY(0);
            ctx.strokeStyle = '#F27179';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x - 6, zy);
            ctx.lineTo(x + barW, zy);
            ctx.stroke();

            // Sayısal etiketlerden biri zaten sıfırı gösteriyorsa metni tekrarlama
            let alreadyLabelled = false;
            for (let i = 0; i <= TICKS; i++) {
                if (Math.abs(sigmaToY(geo.barMax - span * (i / TICKS)) - zy) < 6) {
                    alreadyLabelled = true;
                    break;
                }
            }
            if (!alreadyLabelled) {
                ctx.fillStyle = '#F27179';
                ctx.textAlign = 'right';
                ctx.fillText('0', x - 9, zy);
                ctx.textAlign = 'left';
            }
        }
    }

    // Başlık
    ctx.fillStyle = colors.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('σ (MPa)', x + barW / 2, y - 8);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
}

function drawStressDistribution() {
    if (rectangles.length === 0 && circles.length === 0) return;
    // Eğilme momenti yoksa (merkezi yük) gerilme düzgün yayılıdır: tarafsız eksen yoktur ama diyagram
    // (dikdörtgen) yine çizilir. Eskiden burada moment = 0 için çıkılıyordu ve aşağıdaki düzgün yayılı
    // gerilme dalına hiç ulaşılmıyordu.
    if (Math.abs(calc.sigmaMax) < 1e-10 && Math.abs(calc.sigmaMin) < 1e-10) return;

    // VB projesindeki mantığı taklit ediyoruz
    const cx = calc.centroidX;
    const cy = calc.centroidY;
    const phiRad = calc.neutralPhi * DEG2RAD; // Tarafsız eksen açısı (radyan)

    // Bounding Box (Min/Max X,Y)
    const minX = calc.xMin, maxX = calc.xMax;
    const minY = calc.yMin, maxY = calc.yMax;

    // Kesit boyutlarına göre diyagram uzunluğunu belirle
    const size = Math.sqrt(
        Math.pow(calc.xMax - calc.xMin, 2) +
        Math.pow(calc.yMax - calc.yMin, 2)
    );
    // Kullanıcı isteği: Çizgiler %15 kısa, diyagram %10 yakın.
    // 0.8 * 0.85 = 0.68. Bu, diyagramı da %15 yaklaştırır ki bu da "%10 daha yakın" isteğini kapsar.
    const axisLen = size * 0.68; 

    // Tarafsız Eksen Üzerindeki Referans Noktaları
    // ÖNCEKİ MANTIK HATALIYDI: T.E. çizgisi cx,cy'den değil, p0'dan başlar!
    const p0 = getNeutralAxisAnchor(); // (x,y)

    // T.E. doğrusu vektörü (Birim değil, yön): (cos(phi), -sin(phi)) -> Gridde Y ters
    // phiRad = -neutralPhi * DEG2RAD.
    // Yani açıyı ters çevirdik.
    // cos(phiRad), sin(phiRad) grid koordinatlarında YUKARI doğru (+Y mathematical) döner.
    // AMA biz Y AŞAĞI (+Y Grid) kullanıyoruz.
    // O yüzden: dx = cos(phiRad), dy = -sin(phiRad) (Klasik matematik Y yukarı ise)
    // HESAP sisteminde Y aşağı.
    // NEUTRAL PHI hesaplanırken Y aşağı pozitif kabul edildi.
    // Yani phi = atan(tanPhi) -> X ekseni ile Y ekseni arası?
    // Normal matematik (Y yukarı) phi standardı.
    // Burada Y aşağı. 
    // phiRad zaten negatif alınmış.
    // Neyse, T.E. doğrultusu: (cos(-phi), sin(-phi)) = (cos(phi), -sin(phi))
    // Biz T.E. boyunca bir uç seçiyoruz.

    // Tarafsız Eksen Yönünü Doğrudan Gradyandan Hesapla (En Güvenli Yol)
    const Ix = calc.Ix, Iy = calc.Iy, Ixy = calc.Ixy;
    const Mx = calc.momentX, My = calc.momentY;
    const det = Ix * Iy - Ixy * Ixy;
    
    if (Math.abs(det) < 1e-10) return;

    // Gradyan: sigma = Gx*x + Gy*y + C
    const Gx = (Mx * Ixy + My * Ix) / det;
    const Gy = -(Mx * Iy + My * Ixy) / det;

    const gradLen = Math.sqrt(Gx * Gx + Gy * Gy);
    
    let teDirX, teDirY, normX, normY, distMin, distMax;
    const uniform = Math.abs(calc.moment) < 1e-6 || gradLen < 1e-15;

    if (uniform) {
        // Üniform gerilme durumu (Gradyan sıfır, T.E. sonsuzda)
        if (Math.abs(calc.sigmaMax) < 1e-10) return;
        
        // Varsayılan bir yön seç (Yatay T.E., Dikey Gradyan)
        teDirX = 1; teDirY = 0;
        normX = 0; normY = 1;

        // Geometrik sınırları kullan
        distMin = (calc.yMin - p0.y);
        distMax = (calc.yMax - p0.y);
    } else {
        // Eğilme veya Dışmerkezlik (Gradyan var)
        teDirX = -Gy / gradLen;
        teDirY = Gx / gradLen;
        normX = Gx / gradLen;
        normY = Gy / gradLen;

        distMin = (calc.minStressPoint.x - p0.x) * normX + (calc.minStressPoint.y - p0.y) * normY;
        distMax = (calc.maxStressPoint.x - p0.x) * normX + (calc.maxStressPoint.y - p0.y) * normY;
    }

    // Diyagramın Yeri: Moment okunun gösterdiği uç
    const mAngleRad = calc.momentAngle * DEG2RAD;
    const mDirX = Math.cos(mAngleRad);
    const mDirY = Math.sin(mAngleRad);

    const dot = mDirX * teDirX + mDirY * teDirY;
    // Düzgün yayılı gerilmede moment yönü anlamsızdır: diyagram ekranda kesitin sağına (ızgarada −x) konur
    const dirSign = uniform ? -1 : (dot >= 0 ? 1 : -1);

    // dirSign yönündeki diyagram yeri: Her zaman T.E. çizgisinin ucu
    // T.E.'nin merkezini (centroid projeksiyonu) bul ve onun üzerinden git
    const s = (cx - p0.x) * teDirX + (cy - p0.y) * teDirY;
    const pCenter = { x: p0.x + s * teDirX, y: p0.y + s * teDirY };

    const teP2 = { x: pCenter.x + dirSign * axisLen * teDirX, y: pCenter.y + dirSign * axisLen * teDirY };

    // Asıl kullanacağımız anchor noktası: teP2
    // Bu nokta diagramın SIFIR noktası olacak (Base Line üzerinde).

    // Şimdi teP2 noktasını "referans sıfır" kabul etmek yerine,
    // teP2, T.E.'nin ucu olduğu için Gerilme=0 noktası.
    // Base Line, teP2'den geçen ve N vektörü yönünde uzanan doğrudur.
    // Bu doğru üzerinde, distMin ve distMax kadar giderek Kesit Uçlarını işaretleyelim.

    const blP1 = { x: teP2.x + distMin * normX, y: teP2.y + distMin * normY }; // Min lifi
    const blP2 = { x: teP2.x + distMax * normX, y: teP2.y + distMax * normY }; // Max lifi

    // Çizim (Grid -> Screen)
    const sBL1 = gridToScreen(blP1.x, blP1.y);
    const sBL2 = gridToScreen(blP2.x, blP2.y);
    const sZeroP = gridToScreen(teP2.x, teP2.y); // Sıfır noktası (T.E. kesişimi)

    // EKSEN ÇİZİMİ (Base Line)
    ctx.beginPath();
    ctx.strokeStyle = '#F27179'; // Eksen rengi
    ctx.lineWidth = 2;
    ctx.moveTo(sBL1.x, sBL1.y);
    ctx.lineTo(sBL2.x, sBL2.y);
    ctx.stroke();

    // OKLAR VE ZARF
    // Her uçtan (blP1 ve blP2), T.E. yönünde (paralel), gerilme değeri kadar ok çiz.
    // Yön: T.E. vektörü (teDirX, teDirY).
    // Okun yönü, Sigma'nın işaretine göre değişmeli.
    // T.E. yönü (+) kabul edilirse, (-) sigma ters yöne.

    // Ölçek: Max gerilmeyi belli bir piksel boyuna (örn 50px) sabitle.
    const maxSigmaAbs = Math.max(Math.abs(calc.sigmaMax), Math.abs(calc.sigmaMin));
    // Scale sadece gridToScreen'den etkilenmemeli, piksel bazlı görsel olmalı.
    // O yüzden "vektör" boyunu grid biriminde değil, ekran biriminde ayarlayıp ekleyelim.
    // VEYA grid biriminde hesaplayıp toplayalım.
    const visualLen = 65 / getTransformParams().scale; // 50 * 1.3 = 65 piksel (Artırıldı)
    const sScale = maxSigmaAbs === 0 ? 0 : visualLen / maxSigmaAbs;

    // Vektörler (Grid units) - T.E. paralel
    // teDirX/Y = (cos, -sin).

    const head1 = {
        x: blP1.x + calc.sigmaMin * sScale * teDirX * dirSign,
        y: blP1.y + calc.sigmaMin * sScale * teDirY * dirSign
    };

    // Max Noktası Oku
    const head2 = {
        x: blP2.x + calc.sigmaMax * sScale * teDirX * dirSign,
        y: blP2.y + calc.sigmaMax * sScale * teDirY * dirSign
    };

    // Ekran koordinatları
    const sHead1 = gridToScreen(head1.x, head1.y);
    const sHead2 = gridToScreen(head2.x, head2.y);

    // ZARF (Envelope) - Uçları birleştiren çapraz çizgi
    ctx.beginPath();
    ctx.strokeStyle = '#F27179';
    ctx.lineWidth = 2;
    ctx.moveTo(sHead1.x, sHead1.y);
    ctx.lineTo(sHead2.x, sHead2.y);
    ctx.stroke();

    // Oklar (Ara değerler)
    const numArrows = 15;
    for (let i = 0; i <= numArrows; i++) {
        // Lineer interpolasyon (Base Line üzerinde)
        const t = i / numArrows;

        // Base Point (Grid)
        const bx = blP1.x + (blP2.x - blP1.x) * t;
        const by = blP1.y + (blP2.y - blP1.y) * t;

        // Bu noktadaki gerilmeyi bul (Lineer)
        // Sigma(t) = SigmaMin + t * (SigmaMax - SigmaMin)
        const sigma = calc.sigmaMin + t * (calc.sigmaMax - calc.sigmaMin);

        // Tip Point
        const tx = bx + sigma * sScale * teDirX * dirSign;
        const ty = by + sigma * sScale * teDirY * dirSign;

        // Screen
        const sb = gridToScreen(bx, by);
        const st = gridToScreen(tx, ty);

        // Çiz
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#F27179';
        ctx.fillStyle = '#F27179';
        drawArrowLine(ctx, sb.x, sb.y, st.x, st.y);
    }

    // Etiketler (Değerler): σ_min ve σ_max (alt indis)
    ctx.textAlign = 'left';
    
    // Tema durumuna göre renkleri al
    const colors = getCanvasColors();
    const isDark = ['dark', 'blueprint'].includes(document.documentElement.getAttribute('data-theme') || 'light');
    const labelBgColor = isDark ? 'rgba(26, 31, 46, 0.95)' : 'rgba(255, 255, 255, 0.9)';
    const labelTextColor = isDark ? colors.textColor : '#000';

    const drawLabelWithSubscript = (label, sub, valueStr, unit = '', x, y, angle) => {
        const fontSize = 14;
        const subSize = 12;
        
        ctx.save();
        ctx.translate(x, y); // Move to label position (center point)
        
        // Ensure text is readable (not upside down)
        let rotation = angle;
        if (rotation > Math.PI / 2 || rotation <= -Math.PI / 2) {
            rotation += Math.PI;
        }
        ctx.rotate(rotation);

        ctx.font = `${fontSize}px sans-serif`;
        const labelWidth = ctx.measureText(label).width;
        
        ctx.font = `${subSize}px sans-serif`;
        const subWidth = ctx.measureText(sub).width;
        
        ctx.font = `${fontSize}px sans-serif`;
        const valueText = `=${valueStr} ${unit}`;
        const valueWidth = ctx.measureText(valueText).width;
        
        const totalWidth = labelWidth + subWidth + valueWidth + 2;
        const totalHeight = 18;
        
        // Draw Background - centered at x=0 (which is the center point)
        ctx.fillStyle = labelBgColor;
        ctx.fillRect(-totalWidth / 2 - 2, -totalHeight / 2, totalWidth + 4, totalHeight);

        ctx.fillStyle = labelTextColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        
        // Draw text components, starting from -totalWidth/2 to center the text
        const startX = -totalWidth / 2;
        
        // Draw σ
        ctx.font = `${fontSize}px sans-serif`;
        ctx.fillText(label, startX, 0);
        
        // Draw subscript
        ctx.font = `${subSize}px sans-serif`;
        ctx.fillText(sub, startX + labelWidth, 3); // Slightly lower
        
        // Draw = value + unit
        ctx.font = `${fontSize}px sans-serif`;
        ctx.fillText(valueText, startX + labelWidth + subWidth + 2, 0);

        ctx.restore();
    };

    const unit = "MPa";

    // Direction vector for Head 1 (arrow direction - parallel to T.E.)
    const dx1 = sHead1.x - sBL1.x;
    const dy1 = sHead1.y - sBL1.y;
    const len1 = Math.sqrt(dx1*dx1 + dy1*dy1);
    const nx1 = len1 > 0 ? dx1 / len1 : 0;
    const ny1 = len1 > 0 ? dy1 / len1 : 0;
    // Angle for text rotation - parallel to arrow line
    const angle1 = Math.atan2(dy1, dx1);
    
    // Direction vector for Head 2 (arrow direction - parallel to T.E.)
    const dx2 = sHead2.x - sBL2.x;
    const dy2 = sHead2.y - sBL2.y;
    const len2 = Math.sqrt(dx2*dx2 + dy2*dy2);
    const nx2 = len2 > 0 ? dx2 / len2 : 0;
    const ny2 = len2 > 0 ? dy2 / len2 : 0;
    // Angle for text rotation - parallel to arrow line
    const angle2 = Math.atan2(dy2, dx2);

    // Offset from arrow line to labels
    const labelOffset = 15; // 15 pixels from arrow line

    // Calculate middle points of arrow lines
    const midArrow1 = { x: (sBL1.x + sHead1.x) / 2, y: (sBL1.y + sHead1.y) / 2 };
    const midArrow2 = { x: (sBL2.x + sHead2.x) / 2, y: (sBL2.y + sHead2.y) / 2 };

    // Calculate direction from neutral axis (sZeroP) to each arrow middle point
    // This determines which side of neutral axis each arrow is on
    // Sigma min: below neutral axis (in direction of arrow 1 from neutral axis)
    // Sigma max: above neutral axis (in direction of arrow 2 from neutral axis)
    const dir1X = midArrow1.x - sZeroP.x;
    const dir1Y = midArrow1.y - sZeroP.y;
    const dir1Len = Math.sqrt(dir1X * dir1X + dir1Y * dir1Y);
    const dir1NormX = dir1Len > 0 ? dir1X / dir1Len : 0;
    const dir1NormY = dir1Len > 0 ? dir1Y / dir1Len : 0;
    
    const dir2X = midArrow2.x - sZeroP.x;
    const dir2Y = midArrow2.y - sZeroP.y;
    const dir2Len = Math.sqrt(dir2X * dir2X + dir2Y * dir2Y);
    const dir2NormX = dir2Len > 0 ? dir2X / dir2Len : 0;
    const dir2NormY = dir2Len > 0 ? dir2Y / dir2Len : 0;
    
    // Position labels: center of text aligned with center of arrow line
    // Offset away from neutral axis, beyond the longest arrow line
    // Sigma min: below neutral axis (in direction of arrow 1 from neutral axis)
    // Sigma max: above neutral axis (in direction of arrow 2 from neutral axis)
    drawLabelWithSubscript('σ', 'min', calc.sigmaMin.toFixed(2), unit, 
        midArrow1.x + dir1NormX * labelOffset, midArrow1.y + dir1NormY * labelOffset, angle1);
    drawLabelWithSubscript('σ', 'max', calc.sigmaMax.toFixed(2), unit, 
        midArrow2.x + dir2NormX * labelOffset, midArrow2.y + dir2NormY * labelOffset, angle2);

    // T1, T2 Noktalarını İşaretle (Kesit üzerinde) ve TEĞET ÇİZGİLER (T.E. Paralel)
    // T.E. Paralel çizgiler, kesitin en uç noktalarından (T1, T2) geçecek.
    // Bu çizgiler, tarafsız eksenin uç noktalarıyla aynı "hizada" (longitudinal alignment) başlamalı ve bitmeli.

    // T.E. Uzunluğu (Daha önce hesaplanan axisLen kullanılıyor)

    // Helper: Draw Parallel Line through Point P aligned to NA
    // The tangent line is centered at pGrid (T1 or T2 extreme stress point)
    // and extends based on dirSign to match the diagram boundary.
    const drawAlignedParallelLine = (pGrid, label) => {
        if (!pGrid) return;

        const dx = teDirX;
        const dy = teDirY;

        // Kesit ağırlık merkezini (centroid) teğet çizgisi üzerine iz düşürerek hizalı merkezi bul
        const s = (cx - pGrid.x) * dx + (cy - pGrid.y) * dy;
        const centerX = pGrid.x + s * dx;
        const centerY = pGrid.y + s * dy;

        // Tarafsız eksenin uçlarıyla hizalı olsun (Daima axisLen kadar uzansın)
        const gP1 = {
            x: centerX - axisLen * dx,
            y: centerY - axisLen * dy
        };
        const gP2 = {
            x: centerX + axisLen * dx,
            y: centerY + axisLen * dy
        };

        const sP1 = gridToScreen(gP1.x, gP1.y);
        const sP2 = gridToScreen(gP2.x, gP2.y);

        ctx.beginPath();
        ctx.strokeStyle = '#7f8c8d'; // Gri renk
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]); // Kesikli
        ctx.moveTo(sP1.x, sP1.y);
        ctx.lineTo(sP2.x, sP2.y);
        ctx.stroke();
        ctx.setLineDash([]);
    };

    // T1 en büyük, T2 en küçük gerilmenin noktası (eskiden tuvalde tersiydi: T1 = σmin).
    if (!uniform && calc.maxStressPoint) {
        drawAlignedParallelLine(calc.maxStressPoint, 'T1');

        const p = gridToScreen(calc.maxStressPoint.x, calc.maxStressPoint.y);
        ctx.fillStyle = 'red';
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('T1', p.x + 5, p.y);
    }
    if (!uniform && calc.minStressPoint) {
        drawAlignedParallelLine(calc.minStressPoint, 'T2');

        const p = gridToScreen(calc.minStressPoint.x, calc.minStressPoint.y);
        ctx.fillStyle = 'red';
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('T2', p.x + 5, p.y);
    }
}

function drawArrowLine(ctx, x1, y1, x2, y2) {
    const headLen = 8;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const angle = Math.atan2(dy, dx);
    const len = Math.sqrt(dx * dx + dy * dy);

    if (len < 2) return; // Çok kısa ise çizme

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Ok ucu
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.fill();
}

function drawMomentVector() {
    if (calc.area === 0 || calc.moment === 0) return;

    const cx = calc.centroidX;
    const cy = calc.centroidY;
    const phiRad = calc.momentAngle * DEG2RAD;

    // Uzunluk: Kesitin en uzun boyutunun %20'si
    const sectionSize = Math.max(calc.xMax - calc.xMin, calc.yMax - calc.yMin);
    const len = sectionSize * 0.20;

    const start = gridToScreen(cx, cy);
    const end = gridToScreen(
        cx + len * Math.cos(phiRad),
        cy + len * Math.sin(phiRad)
    );

    ctx.strokeStyle = MOMENT_VECTOR_COLOR;
    ctx.lineWidth = 4; // Daha kalın
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    // Ok ucu (Çift Ok - Double Arrowhead)
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    drawArrowHead(end.x, end.y, angle);
    // İkinci ok ucu biraz geride
    drawArrowHead(end.x - 10 * Math.cos(angle), end.y - 10 * Math.sin(angle), angle);

    // Etiket (M)
    ctx.fillStyle = MOMENT_VECTOR_COLOR;
    ctx.font = 'italic bold 16px "Times New Roman"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelDist = 25;
    const lblX = end.x + labelDist * Math.cos(angle);
    const lblY = end.y + labelDist * Math.sin(angle);
    ctx.fillText('M', lblX, lblY);
}

function drawArrowHead(x, y, angle) {
    const headLen = 10;
    const headAngle = Math.PI / 6;

    ctx.beginPath();
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 10;
    
    // Draw V-shape: Start from one side, go to tip, then to other side
    // This creates a sharp corner at the tip due to lineJoin
    ctx.moveTo(
        x - headLen * Math.cos(angle - headAngle),
        y - headLen * Math.sin(angle - headAngle)
    );
    ctx.lineTo(x, y); // Tip
    ctx.lineTo(
        x - headLen * Math.cos(angle + headAngle),
        y - headLen * Math.sin(angle + headAngle)
    );
    ctx.stroke();
}

// === ÇIKARMA (KESME) İŞLEMİ ===
// Boşluğun dolu elemanların içinde olup olmadığını kontrol et
function isHoleInsideSolid(hole) {
    // Dolu eleman yoksa boşluk eklenemez
    if (rectangles.length === 0 && circles.length === 0) {
        return false;
    }

    if (hole.type === 'rect') {
        // Dikdörtgen boşluk için tüm köşe noktalarını kontrol et
        const x1 = Math.min(hole.x1, hole.x2);
        const x2 = Math.max(hole.x1, hole.x2);
        const y1 = Math.min(hole.y1, hole.y2);
        const y2 = Math.max(hole.y1, hole.y2);

        const corners = [
            { x: x1, y: y1 },
            { x: x2, y: y1 },
            { x: x1, y: y2 },
            { x: x2, y: y2 },
            { x: (x1 + x2) / 2, y: (y1 + y2) / 2 } // Merkez noktası
        ];

        // Her köşe noktası en az bir dolu elemanın içinde olmalı
        for (const corner of corners) {
            let isInside = false;

            // Dikdörtgenler içinde mi?
            for (const r of rectangles) {
                if (isPointInShape(corner.x, corner.y, r)) {
                    isInside = true;
                    break;
                }
            }

            // Daireler içinde mi?
            if (!isInside) {
                for (const c of circles) {
                    if (isPointInShape(corner.x, corner.y, c)) {
                        isInside = true;
                        break;
                    }
                }
            }

            // Eğer bir köşe hiçbir dolu elemanın içinde değilse, boşluk geçersiz
            if (!isInside) {
                return false;
            }
        }

        return true;
    } else {
        // Daire boşluk için merkez ve birkaç örnek noktayı kontrol et
        const cx = hole.cx;
        const cy = hole.cy;
        const r = hole.r;

        // Merkez ve 8 yönlü örnek noktalar
        const testPoints = [
            { x: cx, y: cy }, // Merkez
            { x: cx + r, y: cy }, // Sağ
            { x: cx - r, y: cy }, // Sol
            { x: cx, y: cy + r }, // Alt
            { x: cx, y: cy - r }, // Üst
            { x: cx + r * 0.707, y: cy + r * 0.707 }, // Sağ-alt çapraz
            { x: cx - r * 0.707, y: cy + r * 0.707 }, // Sol-alt çapraz
            { x: cx + r * 0.707, y: cy - r * 0.707 }, // Sağ-üst çapraz
            { x: cx - r * 0.707, y: cy - r * 0.707 }  // Sol-üst çapraz
        ];

        // Her test noktası en az bir dolu elemanın içinde olmalı
        for (const point of testPoints) {
            // Önce subtype kontrolü yap (yarım/çeyrek daire için)
            const subtype = hole.subtype || 'full';
            let pointValid = false;

            if (subtype === 'full') {
                pointValid = true; // Tam daire için tüm noktalar geçerli
            } else {
                // Yarım/çeyrek daire için noktanın subtype bölgesinde olup olmadığını kontrol et
                const dx = point.x - cx;
                const dy = point.y - cy;
                const distSq = dx * dx + dy * dy;
                if (distSq > r * r) continue; // Daire dışında

                // Subtype kontrolü (Grid: Y-down positive, so Top = smaller Y, Bottom = larger Y)
                if (subtype === 'half-top' && point.y <= cy) pointValid = true; // Top: y <= cy
                else if (subtype === 'half-bottom' && point.y >= cy) pointValid = true; // Bottom: y >= cy
                else if (subtype === 'half-right' && point.x >= cx) pointValid = true;
                else if (subtype === 'half-left' && point.x <= cx) pointValid = true;
                else if (subtype === 'quarter-tr' && point.x >= cx && point.y <= cy) pointValid = true; // Top-Right
                else if (subtype === 'quarter-tl' && point.x <= cx && point.y <= cy) pointValid = true; // Top-Left
                else if (subtype === 'quarter-bl' && point.x <= cx && point.y >= cy) pointValid = true; // Bottom-Left
                else if (subtype === 'quarter-br' && point.x >= cx && point.y >= cy) pointValid = true; // Bottom-Right
            }

            if (!pointValid) continue; // Bu nokta subtype bölgesinde değil, atla

            let isInside = false;

            // Dikdörtgenler içinde mi?
            for (const rect of rectangles) {
                if (isPointInShape(point.x, point.y, rect)) {
                    isInside = true;
                    break;
                }
            }

            // Daireler içinde mi?
            if (!isInside) {
                for (const c of circles) {
                    if (isPointInShape(point.x, point.y, c)) {
                        isInside = true;
                        break;
                    }
                }
            }

            // Eğer geçerli bir nokta hiçbir dolu elemanın içinde değilse, boşluk geçersiz
            if (!isInside) {
                return false;
            }
        }

        return true;
    }
}

function performCut(cutter) {
    // Boşluk oluştur
    const hole = {
        type: 'rect',
        x1: Math.min(cutter.x1, cutter.x2),
        y1: Math.min(cutter.y1, cutter.y2),
        x2: Math.max(cutter.x1, cutter.x2),
        y2: Math.max(cutter.y1, cutter.y2)
    };

    // Boşluğun dolu elemanların içinde olup olmadığını kontrol et
    // if (!isHoleInsideSolid(hole)) {
    //     // Dolu elemanların içinde değilse işlem yapma
    //     clearElementSelection();
    //     return;
    // }

    let newRectangles = [];

    // Mevcut her dikdörtgen için
    rectangles.forEach(r => {
        // Kesişim kontrolü
        if (rectsIntersect(r, cutter)) {
            // Çıkarma işlemi
            const remaining = subtractRect(r, cutter);
            newRectangles.push(...remaining);
        } else {
            // Kesişim yoksa aynen kalır
            newRectangles.push(r);
        }
    });

    // Yeni listeyi kaydet
    rectangles = newRectangles;

    clearElementSelection();
}

function performCutCircle(circle) {
    // Boşluk oluştur
    const hole = {
        type: 'circle',
        cx: circle.cx,
        cy: circle.cy,
        r: circle.r,
        subtype: circle.subtype || 'full'
    };

    // Boşluğun dolu elemanların içinde olup olmadığını kontrol et
    if (!isHoleInsideSolid(hole)) {
        // Dolu elemanların içinde değilse işlem yapma
        clearElementSelection();
        return;
    }

    // Add as hole directly, preserving subtype (half/quarter/full)
    holes.push(hole);

    // Logic for splitting rectangles with circles? Too complex.
    // Just using holes is sufficient.
    clearElementSelection();
}

function rectsIntersect(r1, r2) {
    // Normalizasyon (her ihtimale karşı)
    const r1x1 = Math.min(r1.x1, r1.x2), r1x2 = Math.max(r1.x1, r1.x2);
    const r1y1 = Math.min(r1.y1, r1.y2), r1y2 = Math.max(r1.y1, r1.y2);
    const r2x1 = Math.min(r2.x1, r2.x2), r2x2 = Math.max(r2.x1, r2.x2);
    const r2y1 = Math.min(r2.y1, r2.y2), r2y2 = Math.max(r2.y1, r2.y2);

    return !(r2x1 >= r1x2 || r2x2 <= r1x1 || r2y1 >= r1y2 || r2y2 <= r1y1);
}

function subtractRect(source, cutter) {
    // Koordinatları normalize et
    const sx1 = Math.min(source.x1, source.x2);
    const sx2 = Math.max(source.x1, source.x2);
    const sy1 = Math.min(source.y1, source.y2);
    const sy2 = Math.max(source.y1, source.y2);

    const cx1 = Math.min(cutter.x1, cutter.x2);
    const cx2 = Math.max(cutter.x1, cutter.x2);
    const cy1 = Math.min(cutter.y1, cutter.y2);
    const cy2 = Math.max(cutter.y1, cutter.y2);

    // Kesişim alanını bul (Intersection)
    const ix1 = Math.max(sx1, cx1);
    const iy1 = Math.max(sy1, cy1);
    const ix2 = Math.min(sx2, cx2);
    const iy2 = Math.min(sy2, cy2);

    // Kesişim geçerli değilse
    if (ix1 >= ix2 || iy1 >= iy2) return [source];

    const result = [];

    // NOT: Parçalamayı 4 bölge (Üst, Alt, Sol, Sağ) olarak yaparsak köşelerde çakışma olabilir
    // VEYA bazı bölgeleri tam genişlikte alıp diğerlerini kalan kısımda alırız.
    // Şöyle yapalım:
    // 1. Üst parça (Tam genişlik)
    // 2. Alt parça (Tam genişlik)
    // 3. Sol parça (Üst ve Alt arasında kalan yükseklik)
    // 4. Sağ parça (Üst ve Alt arasında kalan yükseklik)

    // 1. Üst parça (Top)
    if (sy1 < iy1) {
        result.push({ x1: sx1, y1: sy1, x2: sx2, y2: iy1 });
    }

    // 2. Alt parça (Bottom)
    if (sy2 > iy2) {
        result.push({ x1: sx1, y1: iy2, x2: sx2, y2: sy2 });
    }

    // 3. Sol parça (Left) - Yükseklik [iy1, iy2] aralığında
    if (sx1 < ix1) {
        result.push({ x1: sx1, y1: iy1, x2: ix1, y2: iy2 });
    }

    // 4. Sağ parça (Right) - Yükseklik [iy1, iy2] aralığında
    if (sx2 > ix2) {
        result.push({ x1: ix2, y1: iy1, x2: sx2, y2: iy2 });
    }

    return result;
}

// === GÜNCELLE ===
function updateAll() {
    hesapla();
    draw();
}

// === BAŞLAT ===
document.addEventListener('DOMContentLoaded', init);
window.addEventListener('load', () => {
    resizeCanvas();
    updateAll();
});
function initPanelResizer() {
    const resizer = document.getElementById('panel-resizer');
    const centerPanel = document.getElementById('center-panel');
    const panel3d = document.getElementById('panel-3d');
    let isResizing = false;

    if (!resizer) return;

    resizer.addEventListener('mousedown', (e) => {
        isResizing = true;
        document.body.classList.add('resizing');
        resizer.classList.add('resizing');
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;

        const middleArea = document.getElementById('middle-area');
        if (!middleArea) return;

        const middleRect = middleArea.getBoundingClientRect();
        const mouseX = e.clientX;
        
        // available space is inside padding
        let leftWidth = mouseX - middleRect.left - 15; // subtract padding
        
        // Min/Max constraints (in pixels)
        // available space = total - padding_left(15) - gap(15) - padding_right(15)
        const totalWidth = middleRect.width;
        const netAvailable = totalWidth - 45; 
        
        const minWidth = 150;
        if (leftWidth < minWidth) leftWidth = minWidth;
        if (leftWidth > netAvailable - minWidth) leftWidth = netAvailable - minWidth;
        
        centerPanel.style.flex = `0 0 ${leftWidth}px`;
        
        // Update views
        resizeCanvas();
        if (typeof onResize3D === 'function') onResize3D();
    });

    document.addEventListener('mouseup', () => {
        if (isResizing) {
            isResizing = false;
            document.body.classList.remove('resizing');
            resizer.classList.remove('resizing');
            
            // Final resize to ensure everything is perfect
            resizeCanvas();
            if (typeof onResize3D === 'function') onResize3D();
        }
    });
}

// === MOMENT BİLEŞENLERİ ÇİZİMİ ===
function drawMomentComponents() {
    if (!calc || calc.area === 0 || calc.moment === 0) return;

    const cx = calc.centroidX;
    const cy = calc.centroidY;
    const phiRad = calc.momentAngle * DEG2RAD;

    // Ana vektör uzunluğu (Kesitin en uzun boyutunun %20'si)
    const sectionSize = Math.max(calc.xMax - calc.xMin, calc.yMax - calc.yMin);
    const len = sectionSize * 0.20;
    const { scale } = getTransformParams();

    const angle = phiRad;
    const dx = len * Math.cos(angle);
    const dy = len * Math.sin(angle);
    
    const start = gridToScreen(cx, cy);

    // Helper removed here and moved to top-level below drawArrowHeadSimple

    // --- Mx Bileşeni (X ekseni üzerindeki izdüşüm) ---
    if (Math.abs(dx) > 0.1/scale) {
        const endX = gridToScreen(cx + dx, cy);
        
        ctx.strokeStyle = '#2980b9'; // Koyu Mavi
        ctx.lineWidth = 3;
        
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(endX.x, endX.y);
        ctx.stroke();
        
        // Çift Ok Ucu
        const sAngleX = Math.atan2(endX.y - start.y, endX.x - start.x);
        drawArrowHeadSimple(endX.x, endX.y, sAngleX);
        drawArrowHeadSimple(endX.x - 8 * Math.cos(sAngleX), endX.y - 8 * Math.sin(sAngleX), sAngleX);

        // Etiket (Mx Üstte)
        const labelX = endX.x;
        const labelY = endX.y - 20; 
        drawSubscriptText("M", "x", labelX, labelY, '#2980b9');
    }

    // --- My Bileşeni (Y ekseni üzerindeki izdüşüm) ---
    if (Math.abs(dy) > 0.1/scale) {
        const endY = gridToScreen(cx, cy + dy);
        
        ctx.strokeStyle = '#2980b9';
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(endY.x, endY.y);
        ctx.stroke();

        // Çift Ok Ucu
        const sAngleY = Math.atan2(endY.y - start.y, endY.x - start.x);
        drawArrowHeadSimple(endY.x, endY.y, sAngleY);
        drawArrowHeadSimple(endY.x - 8 * Math.cos(sAngleY), endY.y - 8 * Math.sin(sAngleY), sAngleY);

        // Etiket (My Sağda)
        const labelX = endY.x + 25;
        const labelY = endY.y;
        drawSubscriptText("M", "y", labelX, labelY, '#2980b9');
    }
}

function drawArrowHeadSimple(x, y, angle) {
    const headLen = 10;
    const headAngle = Math.PI / 6;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(
        x - headLen * Math.cos(angle - headAngle),
        y - headLen * Math.sin(angle - headAngle)
    );
    ctx.moveTo(x, y);
    ctx.lineTo(
        x - headLen * Math.cos(angle + headAngle),
        y - headLen * Math.sin(angle + headAngle)
    );
    ctx.stroke();
}

// Helper for labels with subscripts (e.g. Mx, xp)
function drawSubscriptText(label, sub, x, y, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    
    ctx.font = 'italic bold 14px "Times New Roman"';
    const labelWidth = ctx.measureText(label).width;
    
    ctx.font = 'italic bold 10px "Times New Roman"';
    const subWidth = ctx.measureText(sub).width;
    
    const totalW = labelWidth + subWidth;
    const startX = x - totalW / 2;
    
    ctx.textAlign = 'left';
    ctx.fillText(label, startX, y);
    
    ctx.fillText(sub, startX + labelWidth, y + 4);
    ctx.restore();
}

// === SVG EXPORT ===

class SVGContext {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.pathCmd = '';
        this.elements = [];
        this.currentStyle = {
            strokeStyle: '#000',
            fillStyle: '#000',
            lineWidth: 1,
            font: '10px sans-serif',
            lineDash: [],
            textAlign: 'start',
            textBaseline: 'alphabetic',
            globalAlpha: 1.0
        };
        this.transformStack = [];
        this.currentTransform = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 };
        // Mock canvas property to prevent errors if code accesses ctx.canvas
        this.canvas = { width: width, height: height, style: {} };
        this.isSVG = true;
    }

    // Properties setters/getters
    set strokeStyle(v) { this.currentStyle.strokeStyle = v; }
    get strokeStyle() { return this.currentStyle.strokeStyle; }
    
    set fillStyle(v) { this.currentStyle.fillStyle = v; }
    get fillStyle() { return this.currentStyle.fillStyle; }
    
    set lineWidth(v) { this.currentStyle.lineWidth = v; }
    get lineWidth() { return this.currentStyle.lineWidth; }
    
    set font(v) { this.currentStyle.font = v; }
    get font() { return this.currentStyle.font; }

    set textAlign(v) { this.currentStyle.textAlign = v; }
    get textAlign() { return this.currentStyle.textAlign; }

    set textBaseline(v) { this.currentStyle.textBaseline = v; }
    get textBaseline() { return this.currentStyle.textBaseline; }

    set globalAlpha(v) { this.currentStyle.globalAlpha = v; }
    get globalAlpha() { return this.currentStyle.globalAlpha; }

    // Methods
    save() {
        this.transformStack.push({
            style: { ...this.currentStyle },
            transform: { ...this.currentTransform }
        });
    }

    restore() {
        if (this.transformStack.length > 0) {
            const state = this.transformStack.pop();
            this.currentStyle = state.style;
            this.currentTransform = state.transform;
        }
    }

    scale(sx, sy) {
        this.currentTransform.scaleX *= sx;
        this.currentTransform.scaleY *= sy;
    }

    translate(x, y) {
        this.currentTransform.x += x * this.currentTransform.scaleX;
        this.currentTransform.y += y * this.currentTransform.scaleY;
    }

    rotate(angle) {
        this.currentTransform.rotate += angle;
    }
    
    setTransform(a, b, c, d, e, f) {
        this.currentTransform = { x: e, y: f, scaleX: a, scaleY: d, rotate: 0 };
    }
    
    resetTransform() {
        this.currentTransform = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 };
    }
    
    set globalCompositeOperation(v) {
        this.currentStyle.globalCompositeOperation = v;
        if (v === 'destination-out' || v === 'xor') {
            // SVG'de silme işlemi zordur (Masking gerekir).
            // Basit workaround: Beyaz (arkaplan) rengiyle boya.
            // Not: Arkaplan rengi dinamik olmalı ama şimdilik beyaz varsayalım.
            this.forceWhiteFill = true;
        } else {
            this.forceWhiteFill = false;
        }
    }
    
    get globalCompositeOperation() { return this.currentStyle.globalCompositeOperation; }

    beginPath() {
        this.pathCmd = '';
    }

    moveTo(x, y) {
        const pt = this.transformPoint(x, y);
        this.pathCmd += `M ${pt.x.toFixed(2)} ${pt.y.toFixed(2)} `;
    }

    lineTo(x, y) {
        const pt = this.transformPoint(x, y);
        this.pathCmd += `L ${pt.x.toFixed(2)} ${pt.y.toFixed(2)} `;
    }
    
    closePath() {
        if (this.pathCmd) this.pathCmd += 'Z ';
    }

    rect(x, y, w, h) {
        this.moveTo(x, y);
        this.lineTo(x + w, y);
        this.lineTo(x + w, y + h);
        this.lineTo(x, y + h);
        this.closePath();
    }
    
    // Stub methods for compatibility
    clip() {}
    createPattern() { return null; }
    drawImage() {}

    // Gerilme haritası ve renk skalası için doğrusal gradyan desteği.
    // Canvas ile aynı arayüz; dolgu anında <defs> içine bir <linearGradient>
    // yazılır ve path'e url(#id) ile bağlanır.
    createLinearGradient(x0, y0, x1, y1) {
        return {
            isSVGGradient: true,
            x0: x0, y0: y0, x1: x1, y1: y1,
            stops: [],
            addColorStop(offset, color) { this.stops.push({ offset: offset, color: color }); }
        };
    }

    registerGradient(g) {
        if (!this.defs) this.defs = [];
        if (!g.svgId) {
            g.svgId = `vetinGrad${this.defs.length}`;
            const stops = g.stops
                .map(s => `<stop offset="${(s.offset * 100).toFixed(2)}%" stop-color="${s.color}" />`)
                .join('');
            // Koordinatlar ekran uzayında verildiği için userSpaceOnUse
            this.defs.push(
                `<linearGradient id="${g.svgId}" gradientUnits="userSpaceOnUse" ` +
                `x1="${g.x0.toFixed(2)}" y1="${g.y0.toFixed(2)}" ` +
                `x2="${g.x1.toFixed(2)}" y2="${g.y1.toFixed(2)}">${stops}</linearGradient>`
            );
        }
        return `url(#${g.svgId})`;
    }

    ellipse(x, y, radiusX, radiusY, rotation, startAngle, endAngle, counterClockwise) {
        this.arc(x, y, radiusX, startAngle, endAngle, counterClockwise);
    }
    
    arc(x, y, r, startAngle, endAngle, counterClockwise = false) {
        const step = 0.1;
        const startX = x + r * Math.cos(startAngle);
        const startY = y + r * Math.sin(startAngle);
        const ptStart = this.transformPoint(startX, startY);

        if (this.pathCmd === '' || this.pathCmd.endsWith('Z ')) {
             this.pathCmd += `M ${ptStart.x.toFixed(2)} ${ptStart.y.toFixed(2)} `;
        } else {
             this.pathCmd += `L ${ptStart.x.toFixed(2)} ${ptStart.y.toFixed(2)} `;
        }
        
        let deltaAngle = endAngle - startAngle;
        if (Math.abs(deltaAngle) < 2 * Math.PI) {
            if (counterClockwise && deltaAngle > 0) deltaAngle -= 2 * Math.PI;
            if (!counterClockwise && deltaAngle < 0) deltaAngle += 2 * Math.PI;
        }
        const totalSteps = Math.ceil(Math.abs(deltaAngle) / step) || 1;
        const actualStep = deltaAngle / totalSteps;

        for (let i = 1; i <= totalSteps; i++) {
            const theta = startAngle + i * actualStep;
            const px = x + r * Math.cos(theta);
            const py = y + r * Math.sin(theta);
            const pt = this.transformPoint(px, py);
            this.pathCmd += `L ${pt.x.toFixed(2)} ${pt.y.toFixed(2)} `;
        }
    }

    stroke() {
        if (!this.pathCmd.trim()) return;
        const strokeColor = this.currentStyle.strokeStyle || '#000000';
        this.elements.push(`<path d="${this.pathCmd.trim()}" fill="none" stroke="${strokeColor}" stroke-width="${this.currentStyle.lineWidth}" stroke-dasharray="${this.currentStyle.lineDash.join(',')}" stroke-linecap="round" stroke-linejoin="round" opacity="${this.currentStyle.globalAlpha}" />`);
    }

    fill(fillRule) {
        if (!this.pathCmd.trim()) return;
        const rule = (fillRule === 'evenodd') ? 'evenodd' : 'nonzero';
        let color = this.currentStyle.fillStyle || '#000000';
        
        if (color && color.isSVGGradient) color = this.registerGradient(color);
        if (this.forceWhiteFill) color = '#FFFFFF';
        if (color === 'transparent') return;

        this.elements.push(`<path d="${this.pathCmd.trim()}" fill="${color}" stroke="none" fill-rule="${rule}" opacity="${this.currentStyle.globalAlpha}" />`);
    }
    
    strokeRect(x, y, w, h) {
        this.beginPath();
        this.rect(x, y, w, h);
        this.stroke();
    }

    fillRect(x, y, w, h) {
        this.beginPath();
        this.rect(x, y, w, h);
        this.fill();
    }

    setLineDash(segments) {
        this.currentStyle.lineDash = segments || [];
    }

    getLineDash() {
        return this.currentStyle.lineDash;
    }

    fillText(text, x, y) {
        if (!text) return;
        const pt = this.transformPoint(x, y);
        const safeText = text.toString().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        
        let anchor = 'start';
        if (this.currentStyle.textAlign === 'center') anchor = 'middle';
        if (this.currentStyle.textAlign === 'right') anchor = 'end';
        
        let fontSize = 10;
        let fontFamily = 'sans-serif';
        const fontParts = this.currentStyle.font.match(/(\d+)px\s+(.*)/);
        if (fontParts) {
            fontSize = fontParts[1];
            // Remove quotes from font family to avoid XML attribute errors
            fontFamily = fontParts[2].replace(/['"]/g, '');
        }

        this.elements.push(`<text x="${pt.x}" y="${pt.y}" fill="${this.currentStyle.fillStyle}" font-family="${fontFamily}" font-size="${fontSize}" text-anchor="${anchor}" opacity="${this.currentStyle.globalAlpha}">${safeText}</text>`);
    }

    strokeText(text, x, y) {
         if (!text) return;
        const pt = this.transformPoint(x, y);
         const safeText = text.toString().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
         let anchor = 'start';
        if (this.currentStyle.textAlign === 'center') anchor = 'middle';
        if (this.currentStyle.textAlign === 'right') anchor = 'end';
        
        this.elements.push(`<text x="${pt.x}" y="${pt.y}" stroke="${this.currentStyle.strokeStyle}" stroke-width="${this.currentStyle.lineWidth}" fill="none" text-anchor="${anchor}">${safeText}</text>`);
    }

    measureText(text) {
        return { width: text.toString().length * 6, actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 2 };
    }

    clearRect(x, y, w, h) {
        // SVG'de temizleme yok
    }
    
    transformPoint(x, y) {
        // Basit transform
        return {
            x: x * this.currentTransform.scaleX + this.currentTransform.x,
            y: y * this.currentTransform.scaleY + this.currentTransform.y
        };
    }

    getSerializedSvg() {
        return `
<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}" style="background-color: #fff">
    <!-- Created by Vetin -->
    ${this.defs ? '<defs>' + this.defs.join('') + '</defs>' : ''}
    ${this.elements.join('\n')}
</svg>
        `.trim();
    }
}

async function exportToSVG() {
    try {
        const width = canvas.width;
        const height = canvas.height;
        
        // Setup SVG Context
        const svgCtx = new SVGContext(width, height);
        
        // Swap global context
        const originalCtx = ctx;
        ctx = svgCtx;
        
        // Redraw scene to SVG Context
        draw();
        
        // Restore global context
        ctx = originalCtx;
        
        const svgContent = svgCtx.getSerializedSvg();
        
        // Dosyaya kaydet
        if (window.showSaveFilePicker) {
            const handle = await window.showSaveFilePicker({
                suggestedName: 'kesit_cizimi.svg',
                types: [{
                    description: 'SVG Dosyası',
                    accept: { 'image/svg+xml': ['.svg'] },
                }],
            });
            const writable = await handle.createWritable();
            await writable.write(svgContent);
            await writable.close();
        } else {
            const blob = new Blob([svgContent], { type: 'image/svg+xml' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'kesit_cizimi.svg';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    } catch (err) {
        console.error('SVG Export Hatası:', err);
        // Ensure context is restored on error
        if (typeof svgCtx !== 'undefined' && ctx === svgCtx) {
            ctx = originalCtx; // logic error check: originalCtx scoping
        }
        // Actually originalCtx is scoped in try block.
        // It's safer to not rely on correct restore if error happens deep.
        // But for this simple flow it's ok. 
        // We can just reload the page if it crashes mostly... but let's try to be safe.
        // Re-assigning ctx if it was swapped.
        try { ctx = canvas.getContext('2d'); } catch(e){} 
        
        if (err.name !== 'AbortError') {
            alert('SVG kaydetme sırasında bir hata oluştu: ' + err.message);
        }
    }
}


