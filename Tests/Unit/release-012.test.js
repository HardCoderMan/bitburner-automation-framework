import test from 'node:test';import assert from 'node:assert/strict';
import {auditPaths} from '../../Core/Diagnostics/release-audit.js';
import {chooseMove} from '../../Manager/IPvGO/ipvgo-manager.js';
import {ROUTES} from '../../Core/Commands/routes.js';
test('audit normalizes and deduplicates registered paths and reports missing files',()=>{const ns={fileExists:p=>p==='a.js',getScriptRam:()=>2};assert.deepEqual(auditPaths(ns,['/a.js','a.js','b.js']),[{path:'a.js',present:true,ram:2},{path:'b.js',present:false,ram:0}]);assert.ok(ROUTES.audit);});
test('IPvGO chooses immediate capture when legal',()=>{const b=['.X.','XO.','.X.'];const valid=b.map(r=>Array.from(r,c=>c==='.'));const m=chooseMove(b,valid);assert.deepEqual([m.x,m.y],[1,2]);});
test('IPvGO never chooses illegal moves',()=>assert.equal(chooseMove(['.'],[[false]]),null));
