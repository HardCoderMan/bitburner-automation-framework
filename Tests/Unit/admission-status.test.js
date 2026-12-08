import test from 'node:test';
import assert from 'node:assert/strict';
import {waitingRam,createAdmissionReporter} from '../../Core/Supervisor/admission-status.js';
import {inspectHealth} from '../../Core/Diagnostics/health.js';
import {moduleRows} from '../../Core/UI/console-model.js';
const sup={host:'home',filename:'Core/Supervisor/supervisor.js',args:['--managed'],pid:53};
const profile={status:'active',data:{enabled:{hacking:true,contracts:true,share:true}}};
const hack={host:'home',filename:'Manager/Hacking/scheduler.js',pid:55};
const caps={flags:{}};
const rec={status:'active',data:{pid:53,time:1000,interval:15000,waiting:['contracts','share']}};
test('admission telemetry requires a fresh matching singleton supervisor',()=>{
 assert.deepEqual(waitingRam(rec,[sup],2000),['contracts','share']);
 for(const ps of [[],[{...sup,pid:54}],[sup,{...sup,pid:54}]])assert.deepEqual(waitingRam(rec,ps,2000),[]);
 assert.deepEqual(waitingRam(rec,[sup],40000),[]);
 assert.deepEqual(waitingRam({...rec,status:'stale'},[sup],2000),[]);
});
test('log only transitions into RAM waiting; retries and actual failures remain visible',()=>{
 const report=createAdmissionReporter(),wait={id:'share',status:'wait-ram'},fail={id:'share',status:'failed'};
 assert.deepEqual(report([wait]).output,[wait]);assert.deepEqual(report([wait]).output,[]);
 assert.deepEqual(report([fail]).output,[fail]);assert.deepEqual(report([wait]).output,[wait]);
 assert.deepEqual(report([]).waiting,[]);
});
test('capacity-limited health is not full health; missing core or unreported service is not excused',()=>{
 const r=inspectHealth([sup,hack],profile,caps,false,['contracts','share']);
 assert.equal(r.healthy,false);assert.equal(r.capacityLimited,true);assert.deepEqual(r.deferred,['contracts','share']);assert.deepEqual(r.missing,['share']);assert.deepEqual(r.unexpected,[]);
 assert.equal(inspectHealth([sup],profile,caps,false,['contracts','share','hacking']).capacityLimited,false);
 assert.equal(inspectHealth([sup,hack],profile,caps,false,['share']).capacityLimited,true); // periodic contracts need not be continuously active
 assert.equal(inspectHealth([sup,hack],profile,caps,false,['contracts']).capacityLimited,false); // missing share has no deferral
 assert.equal(inspectHealth([sup,hack,{host:'home',filename:'Manager/Share/home-share-manager.js'}],profile,caps,false,['contracts']).capacityLimited,true);
 const rows=moduleRows([sup,hack],profile,caps,['contracts','share']);
 assert.equal(rows.find(m=>m.id==='contracts').status,'WAITING RAM');
 assert.equal(rows.find(m=>m.id==='hacking').status,'ACTIVE');
 assert.equal(moduleRows([hack],profile,caps,['contracts']).find(m=>m.id==='contracts').status,'NOT RUNNING');
});
