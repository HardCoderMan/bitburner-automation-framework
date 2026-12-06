import test from 'node:test';import assert from 'node:assert/strict';
import {MODULES} from '../../Core/Registry/modules.js';
import {main as stock} from '../../Manager/Stock/stock-manager.js';
import {main as scheduler} from '../../Manager/Hacking/scheduler.js';
import {main as batch} from '../../Manager/Hacking/cloud-batch-manager.js';
test('money modules opt-in',()=>{for(const id of ['hacking','batch','stock'])assert.equal(MODULES.find(m=>m.id===id)?.enabled,false);});
test('stock check reads access only',async()=>{const lines=[];await stock({args:['--check'],flags:()=>({check:true,mode:'paper'}),disableLog(){},getHostname:()=> 'home',stock:{hasTixApiAccess:()=>true,has4SDataTixApi:()=>true},tprint:s=>lines.push(s)});assert.match(lines[0],/no orders/);});
test('entrypoints exported',()=>{assert.equal(typeof scheduler,'function');assert.equal(typeof batch,'function');});
