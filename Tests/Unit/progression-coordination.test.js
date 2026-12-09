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

import {factionWorkTransition,retainFactionWork} from '../../Manager/Faction/faction-manager.js';
test('faction switching fails closed on unknown and externally changed work',()=>{
 const work={type:'FACTION',factionName:'CyberSec',factionWorkType:'hacking'},record={status:'active',data:{faction:'CyberSec',kind:'hacking'}};
 assert.equal(factionWorkTransition(null,null,record,false),true);
 assert.equal(factionWorkTransition(null,undefined,record,true),false);
 assert.equal(factionWorkTransition(undefined,null,record,true),false);
 assert.equal(factionWorkTransition(work,work,record,true),true);
 assert.equal(factionWorkTransition(work,work,record,false),false);
 assert.equal(factionWorkTransition(work,{...work,factionName:'NiteSec'},record,true),false);
 assert.equal(factionWorkTransition(null,work,record,true),false);
});
test('existing managed faction is retained only within the reachable priority class',()=>{
 const work={factionName:'CyberSec'},a={faction:'CyberSec',name:'A',price:1000},b={faction:'NiteSec',name:'B',price:100};
 assert.equal(retainFactionWork(work,[a,b],b,100),false);
 assert.equal(retainFactionWork(work,[a,b],b,1000),true);
 assert.equal(retainFactionWork(work,[a,b],b,0),true);
 assert.equal(retainFactionWork(work,[a,b],{...b,name:'The Red Pill'},1000),false);
});
