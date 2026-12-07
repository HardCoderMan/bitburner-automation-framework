import test from 'node:test';import assert from 'node:assert/strict';import {advancedAccess,ADVANCED} from '../../Core/Capabilities/advanced-access.js';import {recoveryPlan} from '../../Manager/Sleeve/sleeve-manager.js';import {main as commands} from '../../Core/Commands/commands.js';import {MODULES} from '../../Core/Registry/modules.js';
const ns=(node=1,sf=[])=>({getResetInfo:()=>({currentNode:node,ownedSF:new Map(sf)})});
test('advanced access closed on BN1',()=>{for(const k of ADVANCED)assert.equal(advancedAccess(ns(),k),false);});
test('advanced source files unlock independent routes',()=>{for(const [k,n] of Object.entries({gang:2,corporation:3,bladeburner:7,sleeve:10,stanek:13})){assert.equal(advancedAccess(ns(n),k),true);assert.equal(advancedAccess(ns(1,[[n,1]]),k),true);}});
test('unknown access fails closed',()=>assert.equal(advancedAccess({},'gang'),null));
test('advanced manager routes never dispatch on locked node',async()=>{for(const k of ADVANCED)await commands({...ns(),args:[k,'--check'],tprint(){},spawn(){assert.fail('locked route spawned');}});});
test('advanced catalog is opt-in',()=>{for(const k of ADVANCED){const m=MODULES.find(m=>m.id===k);assert.equal(m.kind,k==='corporation'?'manual':'periodic');assert.equal(m.enabled,false);}});
test('sleeve recovery preserves healthy task assignments',()=>assert.deepEqual(recoveryPlan([{shock:5,sync:90},{shock:0,sync:90},{shock:0,sync:100}]),[{i:0,task:'shock'},{i:1,task:'sync'}]));
