import test from 'node:test';
import assert from 'node:assert/strict';
import {stageCloudFleet} from '../../Manager/Hacking/cloud-batch-manager.js';

const parent={filename:'Worker/Batch/batch-loop.js',pid:10,threads:1,args:['n00dles',14,2]};
const child={filename:'Worker/Batch/batch-worker.js',pid:11,threads:2,args:['n00dles','hack',1000,'10:0',1]};
const other={filename:'manual.js',pid:12,threads:1,args:[]};

function fixture({killHook=null,allowed=()=>true}={}){
 const rows=new Map([['cloud-worker-0',[parent,child,other]],['cloud-worker-1',[]]]);
 const killed=[];
 const ns={ps:h=>[...rows.get(h)],scp:async()=>true,isRunning:pid=>[...rows.values()].some(p=>p.some(x=>x.pid===pid)),kill:pid=>{killed.push(pid);if(killHook)return killHook(pid,rows);for(const [h,p] of rows)rows.set(h,p.filter(x=>x.pid!==pid));return true;}};
 const run=()=>stageCloudFleet(ns,{hosts:[...rows.keys()],replace:[...rows.keys()],files:['Worker/Batch/batch-loop.js'],allowed,externalLimit:1});
 return {rows,killed,run};
}
test('fleet replacement verifies parent and child exit and preserves unrelated scripts',async()=>{
 const f=fixture();assert.deepEqual(await f.run(),{ok:true});assert.deepEqual(f.killed,[10,11]);assert.deepEqual(f.rows.get('cloud-worker-0'),[other]);
});
test('successful kill acknowledgement with surviving PID blocks fleet deployment',async()=>{
 const f=fixture({killHook:()=>true});assert.deepEqual(await f.run(),{ok:false,reason:'stop-unverified'});assert.deepEqual(f.killed,[10]);
});
test('changed identity after parent stop is not killed',async()=>{
 const f=fixture({killHook:(pid,rows)=>{rows.set('cloud-worker-0',[{...child,args:['other','hack',1000,'10:0',1]},other]);return true;}});
 assert.deepEqual(await f.run(),{ok:false,reason:'changed-workers'});assert.deepEqual(f.killed,[10]);
});
test('unexpected managed replacement appearing during stop blocks the entire deployment',async()=>{
 const f=fixture({killHook:(pid,rows)=>{const h='cloud-worker-0';rows.set(h,rows.get(h).filter(x=>x.pid!==pid));if(pid===11)rows.set(h,[...rows.get(h),{...parent,pid:99}]);return true;}});
 assert.deepEqual(await f.run(),{ok:false,reason:'stop-unverified'});assert.deepEqual(f.killed,[10,11]);
});
