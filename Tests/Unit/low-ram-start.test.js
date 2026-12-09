import test from 'node:test';
import assert from 'node:assert/strict';
import {bootstrapFlags,earlyStartPlan} from '../../Core/Bootstrap/options.js';
import {main as commands} from '../../Core/Commands/commands.js';
const baseline={max:8,free:8,system:7,supervisor:8,scheduler:7.2,root:2.6,commands:7,bootstrap:8,args:['--invest','--advanced']};
test('low RAM fallback uses measured capacity and preserves only supported flags',()=>{
 assert.deepEqual(bootstrapFlags(['--advanced','--invest']),{invest:true,advanced:true});
 assert.equal(bootstrapFlags(['--auto-reset']),null);assert.equal(bootstrapFlags(['--invest','--invest']),null);
 assert.equal(earlyStartPlan(baseline),'bootstrap');
 assert.equal(earlyStartPlan({...baseline,free:7.9}),'normal');
 assert.equal(earlyStartPlan({...baseline,bootstrap:8.1}),'normal');
 assert.equal(earlyStartPlan({...baseline,max:128,free:8}),'normal');
 assert.equal(earlyStartPlan({...baseline,args:['--check']}),'normal');
});
test('dispatcher starts bootstrap without dropping permissions or redirecting previews',async()=>{
 const calls=[],ram={'/Core/Supervisor/system.js':7,'Core/Supervisor/supervisor.js':8,'Manager/Hacking/scheduler.js':7.2,'Manager/Root/root-manager.js':2.6,'Core/Commands/commands.js':5.25,'Core/Diagnostics/health.js':5,'/Core/Bootstrap/bootstrap.js':8};
 const ns={args:['start','--invest','--advanced'],tprint:()=>{},getHostname:()=> 'home',fileExists:()=>true,getScriptRam:p=>ram[p]??0,getRunningScript:()=>({ramUsage:5.25,threads:1}),getServerMaxRam:()=>8,getServerUsedRam:()=>5.25,spawn:(...a)=>calls.push(a)};
 await commands(ns);
 ns.args=['start','--check'];await commands(ns);
 ns.args=['bootstrap','--invest','--advanced'];await commands(ns);
 assert.deepEqual(calls.map(x=>[x[0],...x.slice(2)]),[['/Core/Bootstrap/bootstrap.js','--invest','--advanced'],['/Core/Supervisor/system.js','start','--check'],['/Core/Bootstrap/bootstrap.js','--invest','--advanced']]);
});
