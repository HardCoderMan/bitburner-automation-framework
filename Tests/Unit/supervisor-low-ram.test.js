import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {collectAutomationCapabilities,collectCapabilities} from '../../Core/Capabilities/capabilities.js';
import {createRecoveryPolicy} from '../../Core/Supervisor/recovery-policy.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('automatic admission does not probe the manual Go API; diagnostics still do',()=>{
 let calls=0;const ns={getResetInfo:()=>({currentNode:4,ownedSF:new Map(),lastAugReset:1,lastNodeReset:1}),fileExists:()=>false,go:{getBoardState:()=>{calls++;return [];}}};
 const a=collectAutomationCapabilities(ns);
 assert.equal(a.flags.singularity,true);assert.equal(a.flags.ipvgo,null);assert.equal(calls,0);
 assert.equal(collectCapabilities(ns).flags.ipvgo,true);assert.equal(calls,1);
});
test('renamed launch retry method preserves the legacy policy interface',()=>{
 const policy=createRecoveryPolicy({clock:()=>1000});
 policy.recordLaunchAttempt('hacking');assert.equal(policy.snapshot().hacking.count,1);
 policy.attempt('hacking');assert.equal(policy.snapshot().hacking.count,2);
});
test('supervisor avoids known Netscript identifier collisions and manual Go probe',()=>{
 const s=read('Core/Supervisor/supervisor.js');
 assert.doesNotMatch(s,/\brecovery\.attempt\s*\(|\bconst share\s*=|\bcollectCapabilities\b/);
 assert.match(s,/recovery\.recordLaunchAttempt/);
 assert.match(s,/collectAutomationCapabilities/);
 assert.doesNotMatch(read('Core/Supervisor/system.js'),/\bcollectCapabilities\b/);
});
