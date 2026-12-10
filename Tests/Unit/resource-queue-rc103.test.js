import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupervisor,reclaimHomeShare} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
import {queuedAdmissions} from '../../Core/Supervisor/admission-status.js';
import {moduleRows} from '../../Core/UI/console-model.js';
import {reconcileHomeShare} from '../../Manager/Share/home-share-manager.js';
test('queued buyer has an observable reason, preserved age and unconsumed interval',()=>{
 let now=1000,rows=[];const entries=['programs','hacknet','cloud'].map(id=>({id,script:id+'.js',kind:'periodic',intervalMs:60000,enabled:true}));
 const ns={ps:()=>rows,fileExists:()=>true,getServerMaxRam:()=>128,getServerUsedRam:()=>rows.length*2,getScriptRam:()=>2,exec:(filename,h,t,...args)=>{rows.push({filename,args,pid:10+rows.length});return 10+rows.length;}};
 const sup=createSupervisor(ns,createRegistry(entries),{clock:()=>now}),cfg=resolveConfig();
 const tick=()=>sup.tick(cfg,{flags:{}},{managedAdmission:true});
 assert.deepEqual(tick().map(x=>x.id),['programs']);
 assert.deepEqual(sup.queueSnapshot(),[{id:'hacknet',reason:'buyer',since:1000},{id:'cloud',reason:'buyer',since:1000}]);
 assert.equal(sup.snapshot().hacknet,undefined);now+=15000;tick();
 assert.equal(sup.queueSnapshot()[0].since,1000);
 rows=[];now+=15000;assert.equal(tick()[0].id,'hacknet');assert.equal(sup.queueSnapshot()[0].id,'cloud');
});
test('queue observation is owner-bound and distinguishes queued from RAM',()=>{
 const owner={host:'home',filename:'Core/Supervisor/supervisor.js',args:['--managed'],pid:3};
 const record={status:'active',data:{pid:3,time:1000,interval:15000,waiting:[],queue:[{id:'hacknet',reason:'buyer',since:500}]}};
 const q=queuedAdmissions(record,[owner],1100);
 assert.equal(q.length,1);assert.deepEqual(queuedAdmissions(record,[owner],40000),[]);
 assert.deepEqual(queuedAdmissions(record,[owner,{...owner,pid:4,args:['other']}],1100),[]);
 const profile={status:'active',data:{enabled:{hacknet:true}}};
 assert.equal(moduleRows([owner],profile,{flags:{hacknet:true}},[],q).find(m=>m.id==='hacknet').status,'QUEUED');
 assert.equal(moduleRows([owner],profile,{flags:{hacknet:true}},['hacknet'],q).find(m=>m.id==='hacknet').status,'WAITING RAM');
});
test('unverified share exit cannot permit replacement or reclaim',()=>{
 const script='Worker/Share/share-ram.js',tag='baf-home-share',rows=[{filename:script,pid:2,threads:4,args:[tag]}];let launches=0;
 const ns={ps:()=>rows,getServerMaxRam:()=>16,getServerUsedRam:()=>8,getScriptRam:()=>2,kill:()=>true,exec:()=>{launches++;return 4;}};
 assert.equal(reclaimHomeShare(ns,10,2),false);
 const r=reconcileHomeShare(ns,{script,tag,ram:2,reserve:()=>14,allowed:()=>true});
 assert.equal(r.status,'stop-failed');assert.equal(launches,0);
});

test('share immediately shrinks even for a small reserve shortfall',()=>{
 const script='Worker/Share/share-ram.js',tag='baf-home-share';let rows=[{filename:script,pid:2,threads:4,args:[tag]}];
 const ns={ps:()=>rows,getServerMaxRam:()=>16,getServerUsedRam:()=>rows.reduce((n,p)=>n+p.threads*2,0),kill:pid=>{rows=rows.filter(p=>p.pid!==pid);return true;},exec:(filename,host,threads,...args)=>{rows.push({filename,pid:3,threads,args});return 3;}};
 const r=reconcileHomeShare(ns,{script,tag,ram:2,reserve:()=>14,allowed:()=>true});
 assert.deepEqual(r,{status:'started',threads:1});assert.equal(rows[0].threads,1);
});
