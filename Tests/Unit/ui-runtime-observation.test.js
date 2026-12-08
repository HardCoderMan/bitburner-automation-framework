import test from 'node:test';
import assert from 'node:assert/strict';
import {lastLoggedError,observeModuleErrors,valueTone} from '../../Core/UI/presentation.js';
import {createLogger} from '../../Core/Logger/logger.js';
test('explicit error logs only, compact and legacy formats',()=>{
 assert.equal(lastLoggedError(['INFO STOCK | ERROR in payload']),null);
 assert.equal(lastLoggedError(['[12:00:00] \x1b[31m✖ ERROR\x1b[0m STOCK | failed']).message,'failed');
 assert.equal(lastLoggedError(['2026-12-08T13:00:00.000Z | ERROR   | STOCK | failed']).message,'failed');
});
test('home module observations survive log eviction and do not refresh old timestamp',()=>{
 const modules=[{id:'stock',script:'Manager/Stock/stock-manager.js'}];
 const p={server:'home',pid:3,filename:'/Manager/Stock/stock-manager.js',logs:['ERROR STOCK | failed']};
 const a=observeModuleErrors(modules,[p,{...p,server:'other',pid:4}],{},100);
 assert.equal(a.stock.time,100);assert.equal(a.stock.pid,3);
 assert.deepEqual(observeModuleErrors(modules,[p],a,200),a);
 assert.deepEqual(observeModuleErrors(modules,[],a,300),a);
 assert.equal(observeModuleErrors(modules,[{...p,pid:5}],a,400).stock.pid,5);
});
test('terminal error mirror and negative value tone',()=>{
 const local=[],terminal=[];const l=createLogger({print:x=>local.push(x),tprint:x=>terminal.push(x)},'TEST',{output:'terminal',colors:false,icons:false,timestamps:false});
 l.info('ready');l.error('failed');assert.equal(local.length,1);assert.equal(local[0],terminal[1]);assert.equal(lastLoggedError(local).message,'failed');
 assert.equal(valueTone('-$10.00b/s'),'error');assert.equal(valueTone('$10.00b/s'),'success');
});

test('legacy cloud summary Failed 0 is not a runtime error; positive failures remain visible',()=>{
 const s='ERROR HACKING | CLOUD v14 | BATCH | Active 25/25 | Idle 0 | Failed 0 | RAM 7.2% | Potential $1.474t/s';
 assert.equal(lastLoggedError([s]),null);
 assert.match(lastLoggedError([s.replace('Failed 0','Failed 1')]).message,/Failed 1/);
 assert.equal(lastLoggedError(['ERROR HACKING | Failed 0 unexpectedly']).message,'Failed 0 unexpectedly');
 assert.equal(lastLoggedError(['ERROR STOCK | '+s]).message,s);
});
