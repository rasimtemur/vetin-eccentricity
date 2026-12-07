// En küçük test çatısı: bağımlılık yok (paket yöneticisi kullanılmıyor).
'use strict';

const tests = [];

function test(name, fn) {
    tests.push({ name, fn });
}

class AssertionError extends Error {}

function fail(msg) { throw new AssertionError(msg); }

const assert = {
    ok(cond, msg) { if (!cond) fail(msg || 'koşul sağlanmadı'); },
    equal(a, b, msg) {
        if (a !== b) fail((msg ? msg + ': ' : '') + `beklenen ${JSON.stringify(b)}, gelen ${JSON.stringify(a)}`);
    },
    // Bağıl + mutlak tolerans: |a − b| ≤ max(abs, rel·|b|)
    close(a, b, rel = 1e-9, msg, abs = 0) {
        if (!(typeof a === 'number' && isFinite(a))) fail((msg ? msg + ': ' : '') + `sonlu sayı değil: ${a}`);
        const tol = Math.max(abs, rel * Math.abs(b));
        if (Math.abs(a - b) > tol) {
            fail((msg ? msg + ': ' : '') + `beklenen ${b}, gelen ${a} (fark ${Math.abs(a - b).toExponential(2)}, tolerans ${tol.toExponential(2)})`);
        }
    },
    deepEqual(a, b, msg) {
        const sa = JSON.stringify(a), sb = JSON.stringify(b);
        if (sa !== sb) fail((msg ? msg + ': ' : '') + `\n  beklenen ${sb}\n  gelen    ${sa}`);
    }
};

async function runAll(filter) {
    let passed = 0;
    const failures = [];
    for (const t of tests) {
        if (filter && !t.name.includes(filter)) continue;
        try {
            await t.fn();
            passed++;
        } catch (e) {
            failures.push({ name: t.name, error: e });
        }
    }
    failures.forEach(f => {
        console.log('BAŞARISIZ  ' + f.name);
        console.log('    ' + (f.error instanceof AssertionError ? f.error.message : (f.error && f.error.stack) || f.error));
    });
    return { passed, failed: failures.length };
}

module.exports = { test, assert, runAll };
