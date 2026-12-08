import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileSchedulerHost} from '../../Manager/Hacking/scheduler.js';
const script='Worker/Hacking/worker.js',version=7;
const opts={host:'remote',script,version,targets:['joesguns','foodnstuff'],preferredTarget:'joesguns',ramCost:2,allowed:()=>true};
const proc=(threads=4,args=['joesguns',version],pid=1)=>({filename:script,args,pid,threads});
function mock({workers=[proc()],other=0,max=16,copy=true,kill=true,exec=123}={}){
    let ps=[...workers],external=other,permitted=true,copyHook=()=>{},calls=[];
    const ns={ps:()=>ps.slice(),getServerMaxRam:()=>max,getServerUsedRam:()=>external+ps.reduce((a,p)=>a+p.threads*2,0),
        getScriptRam:()=>2,scp:async()=>{calls.push('copy');copyHook();return copy;},
        kill:pid=>{calls.push('kill:'+pid);if(kill)ps=ps.filter(p=>p.pid!==pid);return kill;},
        exec:(s,h,t,...args)=>{calls.push(['exec',s,h,t,...args]);return exec;}};
    return {ns,calls,opts:{...opts,allowed:()=>permitted},setCopyHook:fn=>copyHook=fn,
        setWorkers:v=>ps=v,setOther:v=>external,block:()=>permitted=false};
}
test('correct existing worker never copies or restarts',async()=>{
 const s=mock({workers:[proc(8)]});
 assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'running');assert.deepEqual(s.calls,[]);
});
test('failed copy preserves the running worker',async()=>{
 const s=mock({copy:false});
 assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'copy-failed');assert.deepEqual(s.calls,['copy']);
});
test('copy happens before stop and fresh free RAM determines threads',async()=>{
 const s=mock();s.setCopyHook(()=>s.setOther(4));
 const r=await reconcileSchedulerHost(s.ns,s.opts);
 assert.equal(r.status,'started');assert.equal(r.threads,6);
 assert.deepEqual(s.calls,['copy','kill:1',['exec',script,'remote',6,'joesguns',7]]);
});
test('a safety lock or ownership change while copying blocks all mutation',async()=>{
 const s=mock();s.setCopyHook(s.block);
 assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'blocked');assert.deepEqual(s.calls,['copy']);
});
test('foreign invocation of worker is never killed',async()=>{
 for(const workers of [[proc(4,['joesguns'])],[proc(),proc(1,['foodnstuff','manual'],2)]]){
  const s=mock({workers});assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'foreign-worker');assert.deepEqual(s.calls,[]);
 }
 const s=mock();s.setCopyHook(()=>s.setWorkers([proc(),proc(1,['foodnstuff'],2)]));
 assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'foreign-worker');assert.deepEqual(s.calls,['copy']);
});
test('capacity lost during copy preserves worker',async()=>{
 const s=mock();s.setCopyHook(()=>s.setOther(16));
 assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'no-capacity');assert.deepEqual(s.calls,['copy']);
});
test('failed kill never launches duplicate worker',async()=>{
 const s=mock({kill:false});assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'stop-failed');assert.deepEqual(s.calls,['copy','kill:1']);
});
test('failed launch is reported, not counted as running',async()=>{
 const s=mock({exec:0});assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'launch-failed');
});
test('existing eligible target retained even when preferred target differs',async()=>{
 const s=mock({workers:[proc(4,['foodnstuff',7])]});
 assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).target,'foodnstuff');
});
