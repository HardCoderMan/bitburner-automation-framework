import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileSchedulerHost} from '../../Manager/Hacking/scheduler.js';
const script='Worker/Hacking/worker.js',version=7;
const opts={host:'remote',script,version,targets:['joesguns','foodnstuff'],preferredTarget:'joesguns',ramCost:2,allowed:()=>true};
const proc=(threads=4,args=['joesguns',version],pid=1)=>({filename:script,args,pid,threads});
function mock({workers=[proc()],other=0,max=16,copy=true,kill=true,exec=123}={}){
    const state={ps:[...workers],external:other,permitted:true,copyHook:null,calls:[]};
    const ns={
        ps:()=>state.ps.slice(),
        getServerMaxRam:()=>max,
        getServerUsedRam:()=>state.external+state.ps.reduce((a,p)=>a+p.threads*2,0),
        getScriptRam:()=>2,
        scp:async()=>{state.calls.push('copy');if(state.copyHook)state.copyHook(state);return copy;},
        kill:pid=>{state.calls.push('kill:'+pid);if(kill)state.ps=state.ps.filter(p=>p.pid!==pid);return kill;},
        exec:(s,h,t,...args)=>{state.calls.push(['exec',s,h,t,...args]);return exec;}
    };
    return {ns,calls:state.calls,opts:{...opts,allowed:()=>state.permitted},setCopyHook:fn=>{state.copyHook=fn;},
        setWorkers:v=>{state.ps=v;},setOther:v=>{state.external=v;},block:()=>{state.permitted=false;}};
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
 const s=mock();s.setCopyHook(state=>{state.external=4;assert.equal(s.ns.getServerUsedRam(),12);});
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
 const s=mock({workers:[proc(1)]});s.opts.reserve=2;
 s.setCopyHook(state=>{state.external=14;assert.equal(s.ns.getServerUsedRam(),16);});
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

test('inconsistent RAM snapshot never stops workers',async()=>{
 const s=mock({other:16});assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'invalid-ram');assert.deepEqual(s.calls,[]);
});

test('scheduler refuses duplicate process identity or invalid worker threads',async()=>{
 for(const workers of [[proc(1,undefined,1),proc(1,undefined,1)],[proc(1.5)],[proc(1,undefined,0)]]){
  const s=mock({workers});assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'invalid-ram');assert.deepEqual(s.calls,[]);
 }
});
test('reported successful kill is verified before launching a replacement',async()=>{
 const s=mock();s.ns.kill=()=>true;
 assert.equal((await reconcileSchedulerHost(s.ns,s.opts)).status,'stop-failed');assert.deepEqual(s.calls,['copy']);
});
