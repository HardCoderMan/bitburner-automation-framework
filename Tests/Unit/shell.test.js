import test from 'node:test';import assert from 'node:assert/strict';import {parseShell} from '../../Core/UI/shell.js';
test('shell defaults to read-only checks',()=>{assert.deepEqual(parseShell('update'),{command:'update',args:['--check']});assert.deepEqual(parseShell('status'),{command:'status',args:[]});});
test('shell rejects mutations and arbitrary paths',()=>{for(const s of ['update --apply','stop --apply','backdoor --apply','run foo.js','status --apply','__proto__','ipvgo --apply'])assert.equal(parseShell(s),null);});
test('shell allows navigation and rollback listing',()=>{assert.deepEqual(parseShell('dashboard'),{command:'dashboard',args:[]});assert.deepEqual(parseShell('rollback --list'),{command:'rollback',args:['--list']});});
