import test from 'node:test';
import assert from 'node:assert/strict';
import {ordinaryOptions} from '../../Manager/Hacknet/hacknet-seed.js';
import {growthProgramReserve,nextPortStep} from '../../Core/Resources/program-priority.js';
test('near-term program savings do not freeze distant growth',()=>{
 const s=nextPortStep(true,['BruteSSH.exe','FTPCrack.exe']);
 assert.equal(growthProgramReserve(s,1e6),0);assert.equal(growthProgramReserve(s,3e6),2.5e6);assert.equal(growthProgramReserve(s,5e6),5e6);
});
test('ordinary fallback ranks positive ROI upgrades; never treats hash servers as money nodes',()=>{
 const h={numNodes:()=>1,maxNumNodes:()=>10,getNodeStats:()=>({level:1,ram:1,cores:1,production:1.5}),getLevelUpgradeCost:()=>100,getRamUpgradeCost:()=>1e9,getCoreUpgradeCost:()=>1e9,getPurchaseNodeCost:()=>1000};
 assert.equal(ordinaryOptions(h,2000)[0].kind,'level');assert.deepEqual(ordinaryOptions({...h,getNodeStats:()=>({cache:1})},2000),[]);
});

import {joinCandidates} from '../../Core/Resources/faction-join.js';
import {profileFor} from '../../Core/Supervisor/system.js';
import {MODULES} from '../../Core/Registry/modules.js';
test('faction join keeps city constraints and existing permissions',()=>{
 assert.deepEqual(joinCandidates(['CyberSec','Aevum'],[],'none'),['CyberSec']);
 assert.equal(profileFor([]).enabled['faction-join'],false);assert.equal(profileFor(['--advanced']).enabled['faction-join'],true);
 assert.ok(MODULES.findIndex(m=>m.id==='backdoor')<MODULES.findIndex(m=>m.id==='faction'));
});
