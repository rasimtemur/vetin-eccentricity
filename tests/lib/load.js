// Sayfa betiklerini Node'da, AYRI bir vm bağlamında ve sahte bir DOM ile yükler.
//
//   loadApp() → index.html'deki yerel betikler (translations.js, poly_utils.js,
//               script.js), sayfadaki sırayla. 3B modülü (script3d.js, Three.js CDN)
//               BİLEREK yüklenmez: hesap ve yükleme yolu 3B'siz de çalışmalı.
//
// init() DOMContentLoaded'a bağlıdır ve sahte belge olay tetiklemez; uygulama durumu
// boş başlar, test ne gerekiyorsa kendisi çağırır. Üst düzey let/const adlarına
// bağlamda çalıştırılan kodla erişilir: app.run('calc.sigmaMax').
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// index.html'deki yerel <script src="./..."> dosyaları, sayfadaki sırayla
function scriptOrder() {
    return [...read('index.html').matchAll(/<script\s+src="\.\/([^"]+)"/g)].map(m => m[1]);
}

// index.html'deki öğelerin başlangıç value/checked değerleri (ör. tbMoment="1.5")
function initialAttributes() {
    const out = {};
    for (const m of read('index.html').matchAll(/<(input|select|textarea|canvas|div|span|button|p|h2|h3|label)\b([^>]*)>/g)) {
        const id = m[2].match(/\bid="([^"]+)"/);
        if (!id) continue;
        const value = m[2].match(/\bvalue="([^"]*)"/);
        out[id[1]] = { value: value ? value[1] : '', checked: /\bchecked\b/.test(m[2]) };
    }
    return out;
}

function makeCanvasContext() {
    const noop = () => undefined;
    const target = {
        measureText: (s) => ({ width: String(s).length * 6 }),
        createLinearGradient: () => ({ addColorStop: noop }),
        createRadialGradient: () => ({ addColorStop: noop }),
        getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
        getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
    };
    return new Proxy(target, {
        get(t, p) { return (p in t) ? t[p] : noop; },
        set(t, p, v) { t[p] = v; return true; }
    });
}

class FakeClassList {
    constructor() { this.set = new Set(); }
    add(...c) { c.forEach(x => this.set.add(x)); }
    remove(...c) { c.forEach(x => this.set.delete(x)); }
    toggle(c, force) {
        const on = force === undefined ? !this.set.has(c) : !!force;
        if (on) this.set.add(c); else this.set.delete(c);
        return on;
    }
    contains(c) { return this.set.has(c); }
}

class FakeElement {
    constructor(tag, id, init) {
        this.tagName = String(tag || 'div').toUpperCase();
        this.id = id || '';
        this.value = init ? init.value : '';
        this.checked = init ? init.checked : false;
        this.textContent = '';
        this.innerHTML = '';
        this.style = { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } };
        this.classList = new FakeClassList();
        this.dataset = {};
        this.children = [];
        this.attrs = {};
        this.width = 800; this.height = 600;
        this.clientWidth = 800; this.clientHeight = 600;
        this.files = [];
        this.options = [];
    }
    // Gerçek DOM'daki gibi: innerHTML = '' çocukları da siler (listeleri yeniden kuran kod bunu kullanır)
    get innerHTML() { return this._innerHTML; }
    set innerHTML(v) { this._innerHTML = v; if (v === '' && this.children) this.children = []; }
    addEventListener() {}
    removeEventListener() {}
    dispatchEvent() { return true; }
    appendChild(c) { this.children.push(c); return c; }
    append(...c) { this.children.push(...c); }
    before() {} after() {}
    removeChild(c) { return c; }
    insertBefore(c) { return c; }
    remove() {}
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return (k in this.attrs) ? this.attrs[k] : null; }
    removeAttribute(k) { delete this.attrs[k]; }
    hasAttribute(k) { return k in this.attrs; }
    querySelector() { return null; }
    querySelectorAll() { return []; }
    closest() { return null; }
    contains() { return false; }
    getBoundingClientRect() { return { left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600, x: 0, y: 0 }; }
    getContext() { return this._ctx || (this._ctx = makeCanvasContext()); }
    focus() {} blur() {} click() {}
}

function makeDom() {
    const init = initialAttributes();
    const byId = new Map();
    const store = new Map();
    const document = {
        documentElement: new FakeElement('html'),
        body: new FakeElement('body'),
        head: new FakeElement('head'),
        readyState: 'complete',
        activeElement: null,
        getElementById(id) {
            if (!byId.has(id)) {
                if (!(id in init)) return null;                    // sayfada olmayan öğe
                byId.set(id, new FakeElement('div', id, init[id]));
            }
            return byId.get(id);
        },
        createElement: (tag) => new FakeElement(tag),
        createElementNS: (ns, tag) => new FakeElement(tag),
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener() {},
        removeEventListener() {}
    };
    const window = {
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() { return true; },
        matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
        devicePixelRatio: 1,
        innerWidth: 1500, innerHeight: 950
    };
    const localStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => { store.set(k, String(v)); },
        removeItem: (k) => { store.delete(k); }
    };
    class CustomEvent { constructor(type, init) { this.type = type; this.detail = init && init.detail; } }
    return {
        document, window, localStorage, CustomEvent,
        Event: CustomEvent,
        navigator: { userAgent: 'node' },
        requestAnimationFrame: () => 0,
        cancelAnimationFrame: () => {},
        setTimeout: () => 0, clearTimeout: () => {},     // zamanlayıcılar testte çalışmaz
        alert: () => {},
        getComputedStyle: () => ({ getPropertyValue: () => '' })
    };
}

function loadApp() {
    const dom = makeDom();
    // PolyBool CDN'den gelir ve testte yüklenmez; çizim her seferinde bunu bildirir.
    // Yalnız o ileti susturulur, diğer hatalar görünür kalır.
    const quiet = Object.assign(Object.create(console), {
        error: (...a) => { if (!/PolyBool/.test(String(a[0]))) console.error(...a); }
    });
    const ctx = vm.createContext(Object.assign({ console: quiet, Math, JSON }, dom));
    ctx.window = Object.assign(ctx, dom.window);                 // window === genel nesne
    scriptOrder().filter(f => f !== 'script3d.js').forEach(f => {
        vm.runInContext(read(f), ctx, { filename: path.join(ROOT, f) });
    });
    return { context: ctx, run: (code) => vm.runInContext(code, ctx) };
}

module.exports = { loadApp, scriptOrder, read, ROOT };
