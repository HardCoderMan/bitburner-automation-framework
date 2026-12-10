import test from 'node:test';import assert from 'node:assert/strict';
import {discover,rootPlan} from '../../Manager/Root/root-manager.js';
import {isNote} from '../../Manager/Notes/note-scanner.js';
import {MODULES} from '../../Core/Registry/modules.js';
import {createRegistry} from '../../Core/Registry/registry.js';
test('root plan handles cycles and missing port programs',()=>{const ns={scan:h=>h==='home'?['a','b']:['home'],fileExists:f=>f==='BruteSSH.exe',hasRootAccess:h=>h==='home',getServerNumPortsRequired:h=>h==='a'?1:2};assert.deepEqual(discover(ns),['home','a','b']);assert.deepEqual(rootPlan(ns).eligible,['a']);});
test('note scanner ignores framework journals',()=>{assert.equal(isNote('/BAF/update-journal.txt'),false);assert.equal(isNote('BAF/State/lock.txt'),false);assert.equal(isNote('truthgazer.msg'),true);});
test('pilot catalog is disabled by default',()=>{assert.equal(createRegistry(MODULES).list().length,37);assert.ok(MODULES.every(m=>!m.enabled));assert.ok(MODULES.some(m=>m.id==='telemetry'&&m.kind==='service'&&m.args?.[0]==='--managed'));assert.ok(MODULES.some(m=>m.id==='watchdog'&&m.kind==='service'&&m.args?.[0]==='--managed'));});
