import test from 'node:test';
import assert from 'node:assert/strict';
import {starterCloudHostAllowed} from '../../Core/Resources/cloud-starter.js';
import {inspectResourceOwnership} from '../../Analyzer/Performance/performance-analyzer.js';
const supervisor={filename:'Core/Supervisor/supervisor.js',pid:1,args:['--managed']};
const scheduler={filename:'Manager/Hacking/scheduler.js',pid:2,args:[]};
const batch={filename:'Manager/Hacking/cloud-batch-manager.js',pid:3,args:[]};
const starter={filename:'Worker/Hacking/worker.js',pid:4,args:['foodnstuff',7],threads:4};
const normal={...starter,pid:5,args:['nectar-net',14]};
test('managed Scheduler resizes existing Cloud starter, not empty or Batch-owned hosts',()=>{
 const home=[supervisor,scheduler,batch];
 assert.equal(starterCloudHostAllowed(home,[starter]),true);
 assert.equal(starterCloudHostAllowed(home,[]),false);
 assert.equal(starterCloudHostAllowed(home,[normal]),false);
 assert.equal(starterCloudHostAllowed(home,[starter,normal]),false);
 assert.equal(starterCloudHostAllowed([scheduler,batch],[starter]),false);
 assert.equal(starterCloudHostAllowed([supervisor,scheduler],[]),true);
});
test('audit counts retained managed Cloud starter in Scheduler domain',()=>{
 const row=(host,processes)=>({host,max:32,used:10,processes});
 const network=[row('home',[supervisor,scheduler,batch]),row('foodnstuff',[starter]),row('cloud-a',[{...starter,pid:6}]),row('cloud-b',[normal])];
 const result=inspectResourceOwnership(network,['cloud-a','cloud-b'],100,{ok:true});
 assert.equal(result.status,'PASS');assert.equal(result.planned,2);assert.equal(result.observed,2);
 const unowned=inspectResourceOwnership(network.slice(1),['cloud-a','cloud-b'],100,{ok:true});
 assert.equal(unowned.status,'FAIL');
 const conflict=inspectResourceOwnership([...network.slice(0,3),row('cloud-b',[{...normal,args:['foodnstuff',14]}])],['cloud-a','cloud-b'],100,{ok:true});
 assert.equal(conflict.status,'FAIL');assert.ok(conflict.issues.some(x=>x.includes('Target conflict')));
});
