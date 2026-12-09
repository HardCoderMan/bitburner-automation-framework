import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudWorkerPlan,stageCloudFleet} from '../../Manager/Hacking/cloud-batch-manager.js';
const normal=(pid,target='foodnstuff')=>({pid,filename:'Worker/Hacking/worker.js',args:[target,14],threads:2});
const parent={pid:3,filename:'Worker/Batch/batch-loop.js',args:['foodnstuff',14,4],threads:1};
const child={pid:4,filename:'Worker/Batch/batch-worker.js',args:['foodnstuff','hack',0,'3:1',1],threads:1};
function fixture(){
 const state={a:[normal(1)],b:[normal(2,'joesguns')],calls:[],fail:null,hook:null,kill:true};
 const ns={ps:h=>state[h].slice(),scp:async(f,h)=>{state.calls.push('copy:'+h);state.hook?.(h);return h!==state.fail;},
 isRunning:pid=>[...state.a,...state.b].some(p=>p.pid===pid),kill:pid=>{state.calls.push('kill:'+pid);if(!state.kill)return false;for(const h of ['a','b'])state[h]=state[h].filter(p=>p.pid!==pid);return true;}};
 return {state,ns,opts:{hosts:['a','b'],replace:['a','b'],files:['worker'],allowed:()=>true,externalLimit:0}};
}
test('cloud protocol recognizes exact parent child relationship',()=>{
 assert.ok(cloudWorkerPlan([parent,child]));assert.equal(cloudWorkerPlan([child]),null);
 assert.equal(cloudWorkerPlan([{...normal(1),args:['foodnstuff',7]}]),null);
});
test('fleet stages every copy before first kill',async()=>{
 const {state,ns,opts}=fixture();assert.equal((await stageCloudFleet(ns,opts)).ok,true);
 assert.deepEqual(state.calls,['copy:a','copy:b','kill:1','kill:2']);
});
test('failed second copy preserves all existing workers',async()=>{
 const {state,ns,opts}=fixture();state.fail='b';assert.equal((await stageCloudFleet(ns,opts)).reason,'copy-failed');
 assert.deepEqual(state.calls,['copy:a','copy:b']);assert.equal(state.a.length,1);
});
test('foreign invocation blocks fleet before copying',async()=>{
 const {state,ns,opts}=fixture();state.b=[{...normal(2),args:['manual']}];
 assert.equal((await stageCloudFleet(ns,opts)).reason,'foreign-worker');assert.deepEqual(state.calls,[]);
});
test('changed worker ownership during stage aborts fleet',async()=>{
 const {state,ns,opts}=fixture();state.hook=h=>{if(h==='b')state.a=[normal(8)];};
 assert.equal((await stageCloudFleet(ns,opts)).reason,'changed-workers');assert.deepEqual(state.calls,['copy:a','copy:b']);
});
test('external process growth blocks deployment before stop',async()=>{
 const {state,ns,opts}=fixture();state.hook=h=>{if(h==='b')state.a.push({pid:9,filename:'manual.js',args:[]});};
 assert.equal((await stageCloudFleet(ns,opts)).reason,'changed-capacity');assert.deepEqual(state.calls,['copy:a','copy:b']);
});
test('fresh capacity or target validation can reject whole fleet',async()=>{
 for(const patch of [{ready:()=>false},{verify:()=>false}]){
 const {state,ns,opts}=fixture();assert.equal((await stageCloudFleet(ns,{...opts,...patch})).reason,'changed-capacity');assert.deepEqual(state.calls,['copy:a','copy:b']);}
});
test('failed kill stops fleet and does not continue stopping other hosts',async()=>{
 const {state,ns,opts}=fixture();state.kill=false;assert.equal((await stageCloudFleet(ns,opts)).reason,'stop-failed');assert.deepEqual(state.calls,['copy:a','copy:b','kill:1']);
});

test('live migration cannot interrupt a wave started while copies yield',async()=>{
 const {state,ns,opts}=fixture();state.a=[parent];state.hook=h=>{if(h==='b')state.a.push(child);};
 assert.equal((await stageCloudFleet(ns,{...opts,idleRequired:['a']})).reason,'active-wave');
 assert.deepEqual(state.calls,['copy:a','copy:b']);assert.equal(state.a.length,2);
});
test('live migration blocks an already active wave before staging',async()=>{
 const {state,ns,opts}=fixture();state.a=[parent,child];
 assert.equal((await stageCloudFleet(ns,{...opts,idleRequired:['a']})).reason,'active-wave');assert.deepEqual(state.calls,[]);
});

test('invalid process identities and parent thread counts cannot authorize fleet stops',async()=>{
 for(const bad of [[parent,parent],[{...parent,threads:2}],[{...normal(1),threads:0}]]){
  const {state,ns,opts}=fixture();state.a=bad;
  assert.equal((await stageCloudFleet(ns,opts)).reason,'foreign-worker');
  assert.deepEqual(state.calls,[]);
 }
 const {state,ns,opts}=fixture();
 assert.equal((await stageCloudFleet(ns,{...opts,replace:['a','a']})).reason,'duplicate-host');
 assert.deepEqual(state.calls,[]);
});
