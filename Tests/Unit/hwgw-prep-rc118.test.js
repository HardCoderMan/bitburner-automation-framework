import test from 'node:test';
import assert from 'node:assert/strict';
import {main} from '../../Worker/Batch/batch-loop.js';
import {batchTargetState} from '../../Core/Resources/batch-budget.js';

const stop=Error('end test');
function fixture(overrides={}){
 const calls=[],sleeps=[],kills=[],running=new Set();
 const ns={args:['n00dles',14,2],pid:100,getHostname:()=> 'cloud-worker-0',getScriptRam:()=>2,disableLog:()=>{},tprint:()=>{},print:()=>{},
 serverExists:()=>true,hasRootAccess:()=>true,getServerMaxMoney:()=>100,getServerMoneyAvailable:()=>50,getServerSecurityLevel:()=>1,getServerMinSecurityLevel:()=>1,
 getServerMaxRam:()=>32,getServerUsedRam:()=>2,getServer:()=>({cpuCores:1}),weakenAnalyze:()=>.05,growthAnalyze:()=>4,growthAnalyzeSecurity:()=>.004,
 getGrowTime:()=>1000,getWeakenTime:()=>1200,ps:()=>[],isRunning:p=>running.has(p),kill:p=>{kills.push(p);return false;},
 run:(...args)=>{calls.push(args);return 100+calls.length;},sleep:async ms=>{sleeps.push(ms);throw stop;},...overrides};
 return {ns,calls,sleeps,kills,running,run:()=>assert.rejects(main(ns),e=>e===stop)};
}
test('inconsistent and nonfinite target snapshots are rejected',()=>{
 for(const a of [[NaN,1,100,100],[1,1,NaN,100],[.5,1,100,100],[1,1,101,100],[1,1,-1,100],[1,0,100,100]])assert.equal(batchTargetState(...a),null);
 assert.equal(batchTargetState(1,1,100,100).ready,true);
 assert.equal(batchTargetState(1,1,50,100).ready,false);
});
test('actual batch loop yields on invalid target snapshot without launching',async()=>{
 const f=fixture({getServerMoneyAvailable:()=>NaN});await f.run();assert.deepEqual(f.calls,[]);assert.deepEqual(f.sleeps,[2000]);
});
test('actual preparation defers invalid weaken and growth security estimates',async()=>{
 for(const overrides of [{getServerSecurityLevel:()=>2,weakenAnalyze:()=>0},{growthAnalyzeSecurity:()=>NaN},{getServerUsedRam:()=>NaN}]){
  const f=fixture(overrides);await f.run();assert.deepEqual(f.calls,[]);assert.deepEqual(f.sleeps,[1000]);
 }
});
test('incomplete grow/weaken preparation drains surviving child before retry',async()=>{
 const f=fixture();f.ns.run=(...args)=>{f.calls.push(args);if(f.calls.length===1){f.running.add(101);return 101;}return 0;};
 f.ns.sleep=async ms=>{f.sleeps.push(ms);if(ms===100){f.running.delete(101);return;}throw stop;};
 await f.run();assert.equal(f.calls.length,2);assert.deepEqual(f.calls.map(x=>x[3]),['grow','weaken']);assert.deepEqual(f.kills,[101]);assert.deepEqual(f.sleeps,[100,1000]);
});
