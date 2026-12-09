import test from 'node:test';
import assert from 'node:assert/strict';
import {admissionOrder,periodicBurstLimit} from '../../Core/Resources/admission-order.js';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
const item=id=>({module:{id}});
test('old waiters precede newly due work without reversing full/fallback pairs',()=>{
 const plan=['hacking','root','programs','program-create','hacknet','hacknet-seed','cloud','cloud-seed','batch','share'].map(item);
 assert.deepEqual(admissionOrder(plan,new Map([['batch',10],['cloud-seed',20],['share',0]])).map(x=>x.module.id),['hacking','root','batch','cloud','cloud-seed','programs','program-create','hacknet','hacknet-seed','share']);
 assert.equal(periodicBurstLimit(128),4);assert.equal(periodicBurstLimit(256),Infinity);
});
test('managed startup bounds periodic burst; queued jobs run ahead of fresh due jobs, without false RAM warnings',()=>{
 let now=1000;const ps=[],calls=[];
 const entries=['a','b','c','d','e','f','g','h'].map(id=>({id,script:id+'.js',kind:'periodic',intervalMs:1000,enabled:true}));
 entries.push({id:'batch',script:'batch.js',kind:'service',enabled:true});
 const ns={ps:()=>[...ps],fileExists:()=>true,getScriptRam:()=>2,getServerMaxRam:()=>128,getServerUsedRam:()=>ps.length*2,exec:(filename,h,t,...args)=>{calls.push(filename);ps.push({filename,args,pid:calls.length});return calls.length;}};
 const s=createSupervisor(ns,createRegistry(entries),{clock:()=>now}),cfg=resolveConfig(),tick=()=>s.tick(cfg,{flags:{}},{managedAdmission:true});
 assert.deepEqual(tick().map(x=>x.id),['a','b','c','d','batch']);
 assert.equal(Object.hasOwn(s.snapshot(),'e'),false);
 ps.splice(0,4);now+=15000;
 assert.deepEqual(tick().map(x=>x.id),['e','f','g','h']);
 assert.deepEqual(calls,['a.js','b.js','c.js','d.js','batch.js','e.js','f.js','g.js','h.js']);
});
test('managed cloud seed does not duplicate a successful full-manager launch interval',()=>{
 let now=1000;const ps=[],calls=[];
 const entries=['cloud','cloud-seed'].map(id=>({id,script:id+'.js',kind:'periodic',intervalMs:60000,enabled:true}));
 const ns={ps:()=>[...ps],fileExists:()=>true,getScriptRam:()=>2,getServerMaxRam:()=>128,getServerUsedRam:()=>ps.length*2,exec:(filename,h,t,...args)=>{calls.push(filename);ps.push({filename,args,pid:calls.length});return calls.length;}};
 const s=createSupervisor(ns,createRegistry(entries),{clock:()=>now}),cfg=resolveConfig(),tick=()=>s.tick(cfg,{flags:{}},{managedAdmission:true,enabled:{cloud:true,'cloud-seed':true}});
 tick();ps.length=0;now+=15000;tick();assert.deepEqual(calls,['cloud.js']);
});
