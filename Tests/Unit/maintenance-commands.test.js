import test from 'node:test';
import assert from 'node:assert/strict';
import {main as commands} from '../../Core/Commands/commands.js';
import {runChecks,CHECK_STEPS} from '../../Core/Diagnostics/check.js';
test('upgrade uses existing updater, check dispatches to isolated runner',async()=>{
 const calls=[],ns={args:['upgrade'],tprint:()=>{},getHostname:()=> 'home',fileExists:()=>true,getScriptRam:()=>4,getRunningScript:()=>({ramUsage:5.25,threads:1}),getServerMaxRam:()=>32,getServerUsedRam:()=>10,spawn:(...x)=>calls.push(x)};
 await commands(ns);ns.args=['upgrade','--check'];await commands(ns);
 ns.args=['check'];await commands(ns);ns.args=['check','--apply'];await commands(ns);
 assert.deepEqual(calls.map(x=>[x[0],...x.slice(2)]),[['/Tools/Updater/updater.js','--apply'],['/Tools/Updater/updater.js','--check'],['/Core/Diagnostics/check.js']]);
});
function fixture({free=16,duration=500}={}){
 let now=1000,pid=0,active=null;const calls=[];
 const ns={ps:()=>active?[{filename:active.path,args:active.args,pid:active.pid}]:[],fileExists:()=>true,getScriptRam:()=>4,getServerMaxRam:()=>32,getServerUsedRam:()=>32-free,
 exec:(path,h,t,...args)=>{assert.equal(active,null);active={path,args,pid:++pid,until:now+duration};calls.push([path,...args]);return pid;},
 isRunning:p=>{if(active&&now>=active.until)active=null;return active?.pid===p;},
 sleep:async ms=>{now+=ms;}};
 return {ns,calls,clock:()=>now};
}
test('diagnostics execute serially and report process exit, not verdict',async()=>{
 const {ns,calls,clock}=fixture();const r=await runChecks(ns,{clock});
 assert.deepEqual(calls,CHECK_STEPS.map(s=>[s.path,...s.args]));
 assert.deepEqual(r.results.map(x=>x.status),['exited','exited','exited']);assert.equal(r.interrupted,null);
});
test('insufficient RAM skips without stopping any process; timeout leaves child running',async()=>{
 const a=fixture({free:2});const r=await runChecks(a.ns,{clock:a.clock,waitMs:500});
 assert.equal(a.calls.length,0);assert.ok(r.results.every(x=>x.status==='insufficient-ram'));
 const b=fixture({duration:5000});const t=await runChecks(b.ns,{clock:b.clock,timeoutMs:500});
 assert.equal(b.calls.length,1);assert.equal(t.results[0].status,'timeout');assert.equal(b.ns.isRunning(1),true);
});
test('maintenance blocks new diagnostics',async()=>{
 const a=fixture();a.ns.ps=()=>[{filename:'Tools/Updater/updater.js',args:['--apply']}];
 assert.equal((await runChecks(a.ns,{clock:a.clock})).interrupted,'maintenance');assert.equal(a.calls.length,0);
});

test('16 GB stop uses lightweight route rather than 7 GB system tool',async()=>{
 const calls=[],ns={args:['stop'],tprint:()=>{},getHostname:()=> 'home',fileExists:()=>true,getScriptRam:p=>p.includes('stop-workers')?3:7,getRunningScript:()=>({ramUsage:5.25,threads:1}),getServerMaxRam:()=>16,getServerUsedRam:()=>14.85,spawn:(...x)=>calls.push(x)};
 await commands(ns);ns.args=['stop','--check'];await commands(ns);ns.args=['stop','--invest'];await commands(ns);
 ns.getServerMaxRam=()=>32;ns.args=['stop'];await commands(ns);
 assert.deepEqual(calls.map(x=>[x[0],...x.slice(2)]),[['/Core/Bootstrap/stop-workers.js','--stop-controller'],['/Core/Bootstrap/stop-workers.js','--stop-controller','--check'],['/Core/Supervisor/system.js','stop']]);
});
