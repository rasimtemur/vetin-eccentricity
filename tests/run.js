#!/usr/bin/env node
// Bütün testler:   node tests/run.js
// Süzgeçle:        node tests/run.js çekirdek
'use strict';
const fs = require('fs');
const path = require('path');
const { runAll } = require('./lib/harness');

const filter = process.argv.slice(2).find(a => !a.startsWith('--'));

fs.readdirSync(__dirname)
    .filter(f => f.endsWith('.test.js'))
    .sort()
    .forEach(f => require(path.join(__dirname, f)));

(async () => {
    const t0 = Date.now();
    const { passed, failed } = await runAll(filter);
    console.log(`${passed} geçti, ${failed} başarısız (${Date.now() - t0} ms)`);
    process.exit(failed ? 1 : 0);
})();
