import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudSeedRam,isCloudStarter,starterCloudAllowed} from '../../Core/Resources/cloud-starter.js';
import {cloudWorkerPlan} from '../../Manager/Hacking/cloud-batch-manager.js';
test('smallest cloud purchase fits a whole worker thread',()=>{
 assert.equal(cloudSeedRam(3.8),4);assert.equal(cloudSeedRam(4.1),8);assert.equal(cloudSeedRam(0),null);assert.equal(cloudSeedRam(Infinity),null);
});
test('batch ownership changes only with explicit managed adoption',()=>{
 const p={pid:1,filename:'Worker/Hacking/worker.js',args:['foodnstuff',7],threads:1};
 assert.equal(isCloudStarter(p),true);assert.equal(cloudWorkerPlan([p]),null);
 assert.ok(cloudWorkerPlan([p],{adoptStarter:true}));
 assert.equal(cloudWorkerPlan([{...p,args:['foodnstuff','bootstrap']}],{adoptStarter:true}),null);
 assert.ok(cloudWorkerPlan([{...p,args:['n00dles','bootstrap']}],{adoptStarter:true}));
 assert.equal(cloudWorkerPlan([{...p,args:['foodnstuff',99]}],{adoptStarter:true}),null);
});
test('scheduler yields cloud launches to active batch controller, not preview',()=>{
 assert.equal(starterCloudAllowed([]),true);
 assert.equal(starterCloudAllowed([{filename:'Manager/Hacking/cloud-batch-manager.js',args:['--check']}]),true);
 assert.equal(starterCloudAllowed([{filename:'Manager/Hacking/cloud-batch-manager.js',args:[]}]),false);
});
