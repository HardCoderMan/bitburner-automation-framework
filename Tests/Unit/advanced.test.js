import test from 'node:test';import assert from 'node:assert/strict';
import {budget} from '../../Manager/Programs/program-manager.js';import {pathTo} from '../../Manager/Backdoor/backdoor-manager.js';import {chooseMove} from '../../Manager/IPvGO/ipvgo-manager.js';
test('program budget preserves reserve',()=>{assert.equal(budget(500000),0);assert.equal(budget(1e8),2.5e7);assert.equal(budget(1.1e6),1e5);});
test('backdoor route handles cycles',()=>{assert.deepEqual(pathTo({scan:h=>({home:['a'],a:['home','b'],b:['a']}[h])},'home','b'),['home','a','b']);});
test('IPvGO only selects legal empty cells',()=>{const m=chooseMove(['X.','..'],[[false,false],[false,true]]);assert.deepEqual([m.x,m.y],[1,1]);assert.ok(Number.isFinite(m.score));assert.equal(chooseMove(['.'],[[false]]),null);});
