import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLogger } from '../../Core/Logger/logger.js';
import { colorize } from '../../Core/Logger/colors.js';
import { money, ram, duration, percent, number } from '../../Core/Logger/formatter.js';
test('formatters', () => { assert.equal(money(-1e9), '-$1.00b'); assert.equal(ram(1024), '1.00 TB'); assert.equal(duration(3661000), '1h 01m 01s'); assert.equal(percent(.95), '95.00%'); assert.equal(number(Infinity), 'N/A'); });
test('ANSI reset and disabled colors', () => { assert.equal(colorize('ok','green'), '\x1b[32mok\x1b[0m'); assert.equal(colorize('ok','green',false), 'ok'); });
test('filter, formatting, both sinks', () => { const a=[], b=[]; const log=createLogger({print:x=>a.push(x),tprint:x=>b.push(x)},'cloud',{colors:false,icons:false,timestamps:false,output:'both'}); assert.equal(log.debug('hidden'),false); assert.equal(log.success('ready'),true); assert.deepEqual(a,['SUCCESS  CLOUD  ready']); assert.deepEqual(a,b); });
test('default log only and invalid options', () => { const a=[]; const ns={print:x=>a.push(x),tprint:()=>assert.fail('terminal called')}; createLogger(ns).warn('test'); assert.match(a[0], /WARNING/); assert.throws(()=>createLogger(ns,'x',{level:'bad'})); });
test('semantic statuses use separate colors and preserve severity filtering', () => {
    const lines = []; const ns = {print:x=>lines.push(x)};
    const log=createLogger(ns,'CAP',{timestamps:false});
    log.status('AVAILABLE','formulas'); log.status('LOCKED','singularity'); log.status('UNKNOWN','darknet');
    assert.match(lines[0], /\x1b\[38;5;35m✔ AVAILABLE/);
    assert.match(lines[1], /\x1b\[38;5;179m◷ LOCKED/);
    assert.match(lines[2], /\x1b\[38;5;246m\? UNKNOWN/);
    assert.equal(createLogger(ns,'CAP',{level:'WARNING'}).status('LOCKED','x'),false);
    assert.throws(()=>log.status('INVALID','x'));
});
test('plain semantic status respects color and icon settings',()=>{
    const lines=[];createLogger({print:x=>lines.push(x)},'CAP',{colors:false,icons:false,timestamps:false}).status('LOCKED','x');
    assert.equal(lines[0],'LOCKED  CAP  x');
});
test('compact timestamp uses exactly one separator',()=>{const lines=[];createLogger({print:x=>lines.push(x)},'CAP',{colors:false,icons:false}).info('ready');assert.match(lines[0],/^\d\d:\d\d:\d\d \|  INFO  CAP  ready$/);});
