import test from 'node:test';
import assert from 'node:assert/strict';
import {main,WATCHDOG} from '../../Core/Supervisor/watchdog.js';

const SUP='Core/Supervisor/supervisor.js';
const managed=(filename,pid)=>({filename,pid,threads:1,args:['--managed']});
const epoch={currentNode:4,lastNodeReset:0,lastAugReset:0};
const profile=JSON.stringify({version:'1.0.0',scope:'augmentation',epoch,data:{enabled:{hacking:true},stockArgs:[]}});
const profilePath='/BAF/State/system-profile.txt';

// Exercise the actual Netscript entrypoint, not only its pure policy.
// The virtual clock advances on each sleep; a missing own PID terminates it.
async function runScenario({until,processes,used=()=>20,execResult=()=>0,profileAt=()=>profile}){
 let now=0;const calls=[],messages=[],logs=[];
 const clock=Date.now;
 const ns={
  pid:7,args:['--managed'],getHostname:()=> 'home',disableLog:()=>{},
  ps:()=>now>=until?[]:[managed(WATCHDOG,7),...processes(now)],
  getResetInfo:()=>epoch,
  fileExists:path=>path===SUP||path===profilePath,
  read:path=>path===profilePath?profileAt(now):'',
  getServerMaxRam:()=>64,getServerUsedRam:()=>used(now),getScriptRam:()=>20,
  exec:(...args)=>{calls.push({now,args});return execResult(now);},
  tprint:s=>messages.push(s),print:s=>logs.push(s),
  sleep:async ms=>{assert.equal(ms,5000);now+=ms;}
 };
 try{Date.now=()=>now;await main(ns);}finally{Date.now=clock;}
 return {calls,messages,logs};
}
test('watchdog entrypoint defers for RAM without consuming retries, then stops after three failed launches',async()=>{
 const result=await runScenario({until:110000,processes:t=>t===0?[managed(SUP,8)]:[],used:t=>t<25000?50:20});
 assert.deepEqual(result.calls.map(c=>c.now),[25000,40000,70000]);
 for(const c of result.calls)assert.deepEqual(c.args,[SUP,'home',1,'--managed']);
 assert.equal(result.logs.filter(s=>s.includes('waiting for Supervisor RAM')).length,1);
 assert.equal(result.messages.filter(s=>s.includes('attempts exhausted')).length,1);
});
test('watchdog entrypoint never launches after observed deliberate stop, until a fresh managed Supervisor is seen',async()=>{
 const stop={filename:'Core/Supervisor/system.js',pid:9,threads:1,args:['stop']};
 const result=await runScenario({until:65000,processes:t=>t===0?[managed(SUP,8)]:t===5000?[managed(SUP,8),stop]:t===35000?[managed(SUP,10)]:[],execResult:()=>11});
 assert.deepEqual(result.calls.map(c=>c.now),[50000]);
});
test('watchdog entrypoint refuses ambiguous ownership and corrupt profile',async()=>{
 const duplicate=await runScenario({until:45000,processes:t=>t===0?[managed(SUP,8)]:t===5000?[managed(SUP,8),managed(SUP,9)]:[]});
 assert.equal(duplicate.calls.length,0);
 const corrupt=await runScenario({until:45000,processes:t=>t===0?[managed(SUP,8)]:[],profileAt:t=>t>=5000?'corrupt':profile});
 assert.equal(corrupt.calls.length,0);
});
test('watchdog entrypoint exits on duplicate watcher identity without attempting recovery',async()=>{
 const result=await runScenario({until:45000,processes:t=>t===0?[managed(SUP,8)]:t===5000?[managed(WATCHDOG,9)]:[]});
 assert.equal(result.calls.length,0);
});
