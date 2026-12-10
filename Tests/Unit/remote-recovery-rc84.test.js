import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectRemoteLease,remoteRamAvailableToScheduler,acquireRemoteLease} from '../../Core/Resources/remote-ram-lease.js';
import {reconcileSchedulerHost} from '../../Manager/Hacking/scheduler.js';
import {managerPlacement,remoteHostRows,prepareRemoteCapacity} from '../../Core/Resources/manager-placement.js';
const broker={filename:'Manager/Contract/contract-broker.js',pid:9,args:['--once']};
test('ambiguous broker invocations block scheduler and lease acquisition',async()=>{
 for(const ps of [[{...broker,args:[]}],[broker,{...broker,pid:10,args:['--check']}],[{...broker,pid:0}]]){
 const ns={pid:9,ps:()=>ps,getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),fileExists:()=>false};
 assert.equal(inspectRemoteLease({status:'missing'},ps).status,'unknown');
 assert.equal(remoteRamAvailableToScheduler(ns,'iron-gym'),false);
 assert.equal(await acquireRemoteLease(ns,'iron-gym',2,'job'),false);
 }
});
const script='Worker/Hacking/worker.js';
const worker=(pid=2,threads=1,args=['n00dles',7])=>({filename:script,pid,threads,args});
function runtime({throws=false,blockAfter=false,foreignAfter=false}={}){
 let processes=[worker()],calls=[],allowed=true;
 const ns={ps:()=>processes,getServerMaxRam:()=>8,getServerUsedRam:()=>processes.reduce((sum,p)=>sum+p.threads*2,0),getScriptRam:()=>2,scp:async()=>true,kill:pid=>{processes=processes.filter(p=>p.pid!==pid);return true;},exec:(filename,host,threads,...args)=>{
 calls.push({threads,args});
 if(calls.length===1){if(blockAfter)allowed=false;if(foreignAfter)processes.push(worker(88,1,['foodnstuff','manual']));if(throws)throw Error('failed');return 0;}
 processes.push({filename,pid:3,threads,args});return 3;
 }};
 return {ns,calls,opts:{host:'iron-gym',script,version:7,targets:['n00dles'],preferredTarget:'n00dles',ramCost:2,allowed:()=>allowed}};
}
test('failed or throwing replacement restores exact prior scheduler worker once',async()=>{
 for(const throws of [false,true]){
 const r=runtime({throws});const out=await reconcileSchedulerHost(r.ns,r.opts);
 assert.equal(out.status,'scheduler-restored');assert.equal(out.threads,1);
 assert.deepEqual(r.calls,[{threads:4,args:['n00dles',7]},{threads:1,args:['n00dles',7]}]);
 }
});
test('replacement recovery respects fresh policy and foreign ownership',async()=>{
 for(const opt of [{blockAfter:true},{foreignAfter:true}]){
 const r=runtime(opt);assert.equal((await reconcileSchedulerHost(r.ns,r.opts)).status,'launch-failed');assert.equal(r.calls.length,1);
 }
});
test('unknown starter protocol permits free RAM only, never reclaim',()=>{
 const ps=[worker(2,2),worker(3,1,['n00dles','manual'])],killed=[];
 const ns={ps:()=>ps,hasRootAccess:()=>true,serverExists:()=>true,getServerMaxRam:()=>8,getServerUsedRam:()=>6,getScriptRam:()=>2,kill:p=>{killed.push(p);return true;}};
 const rows=remoteHostRows(ns,['iron-gym'],[]);
 assert.equal(rows[0].reclaim,0);assert.equal(managerPlacement(rows,2).length,1);assert.equal(managerPlacement(rows,4).length,0);
 assert.equal(prepareRemoteCapacity(ns,'iron-gym',4,{allowed:()=>true,cloudHosts:()=>[]}).ok,false);assert.deepEqual(killed,[]);
});
