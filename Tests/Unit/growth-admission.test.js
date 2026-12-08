import test from 'node:test';
import assert from 'node:assert/strict';
import {firstCloudBudget,seedAllowed} from '../../Manager/Cloud/cloud-seed.js';
import {nextPortStep} from '../../Core/Resources/program-priority.js';
import {MODULES} from '../../Core/Registry/modules.js';
test('first cloud seed preserves program budget and requires income controller',()=>{
 assert.equal(firstCloudBudget(1e6,nextPortStep(false,[])),75000);
 assert.equal(firstCloudBudget(500000,nextPortStep(false,[])),0);
 const rows=[{pid:1,filename:'Core/Supervisor/supervisor.js',args:['--managed']},{pid:2,filename:'Manager/Hacking/scheduler.js',args:[]}];
 assert.equal(seedAllowed(rows,3),true);assert.equal(seedAllowed(rows.slice(0,1),3),false);
 assert.equal(seedAllowed([...rows,{pid:4,filename:'Manager/Cloud/cloud-manager.js',args:['--once']}],3),false);
});
test('hacking admission before root, home buyer periodic',()=>{assert.ok(MODULES.findIndex(m=>m.id==='hacking')<MODULES.findIndex(m=>m.id==='root'));assert.equal(MODULES.find(m=>m.id==='home-auto-ram').kind,'periodic');});
