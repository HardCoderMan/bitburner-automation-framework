import test from 'node:test';
import assert from 'node:assert/strict';
import {backdoorWorkReady,managedFactionWork} from '../../Manager/Backdoor/backdoor-manager.js';
import {growthFraction} from '../../Core/Resources/growth-policy.js';
import {MODULES} from '../../Core/Registry/modules.js';
test('backdoor allows matching recorded faction work without interrupting it',()=>{
 const work={type:'FACTION',factionName:'CyberSec',factionWorkType:'hacking'};
 const record={status:'active',data:{faction:'CyberSec',kind:'hacking'}};
 assert.equal(managedFactionWork(work,record),true);
 assert.equal(managedFactionWork(work,{...record,status:'stale'}),false);
 assert.equal(managedFactionWork({...work,factionName:'NiteSec'},record),false);
 assert.equal(backdoorWorkReady({work,bladeAccess:false,managedFaction:true}),true);
 assert.equal(backdoorWorkReady({work,bladeAccess:false}),false);
 assert.equal(backdoorWorkReady({work,bladeAccess:true,bladeMember:true,bladeAction:{type:'General'},managedFaction:true}),false);
});
test('full Hacknet manager preferred and early investment remains enabled at 128 GB',()=>{
 assert.ok(MODULES.findIndex(x=>x.id==='hacknet')<MODULES.findIndex(x=>x.id==='hacknet-seed'));
 assert.equal(growthFraction(128,'hacknet'),.15);
 assert.equal(growthFraction(512,'hacknet'),.01);
});
