import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
const SHARE='Worker/Share/share-ram.js',JOB='job.js';
function fixture({managed=true,threads=24}={}){
 let used=230;const processes=[{filename:SHARE,pid:7,threads,args:['baf-home-share']},{filename:'unrelated.js',pid:8,threads:1,args:[]}],killed=[],started=[];
 const ns={ps:()=>[...processes],fileExists:()=>true,getServerMaxRam:()=>256,getServerUsedRam:()=>used,getScriptRam:p=>p===SHARE?4:p===JOB?42:1,kill:pid=>{killed.push(pid);const i=processes.findIndex(x=>x.pid===pid);if(i<0)return false;used-=processes[i].threads*4;processes.splice(i,1);return true;},exec:p=>{started.push(p);used+=42;return 10;}};
 const sup=createSupervisor(ns,createRegistry([{id:'faction',script:JOB,kind:'periodic',intervalMs:60000,enabled:true}]),{clock:()=>1000});
 const events=sup.tick(resolveConfig(),{flags:{}},{managedAdmission:managed});return {events,killed,started};
}
test('managed admission reclaims only exact home share worker to launch due jobs with default config',()=>{
 const r=fixture();assert.deepEqual(r.killed,[7]);assert.deepEqual(r.started,[JOB]);assert.equal(r.events[0].status,'started');
});
test('unmanaged admission does not change default coordinated RAM opt-in',()=>{
 const r=fixture({managed:false});assert.deepEqual(r.killed,[]);assert.deepEqual(r.started,[]);assert.equal(r.events[0].status,'wait-ram');
});
test('do not interrupt share when reclaim cannot provide enough RAM',()=>{
 const r=fixture({threads:1});assert.deepEqual(r.killed,[]);assert.deepEqual(r.started,[]);assert.equal(r.events[0].status,'wait-ram');
});
