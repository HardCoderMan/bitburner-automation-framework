import test from 'node:test';
import assert from 'node:assert/strict';
import {createIncomeWatch,createTickGuard,readRuntimeStatus,createScheduleCheckpoint} from '../../Core/Supervisor/runtime-recovery.js';
test('income watch separates absent counters, stalls, recovery and intentional pause',()=>{
 let now=1000;const watch=createIncomeWatch({clock:()=>now,stallMs:600000});
 assert.equal(watch(100,true,false).status,'observing');now+=600000;
 assert.equal(watch(100,true,false).status,'stalled');
 assert.equal(watch(101,true,false).status,'earning');
 assert.equal(watch(null,true,false).status,'unavailable');
 assert.equal(watch(101,true,true).status,'paused');
 now+=900000;assert.equal(watch(101,true,false).status,'observing');
 assert.equal(watch(10,true,false).status,'observing');
 assert.equal(watch(10,false,false).status,'disabled');
});
test('tick exception retries only after exponential cooldown and clears after successful pass',()=>{
 let now=1000,calls=0;const guard=createTickGuard({clock:()=>now});
 const bad=()=>{calls++;throw Error('temporary inventory failure');};
 assert.equal(guard(bad).status,'failed');assert.equal(guard(bad).status,'backoff');assert.equal(calls,1);
 now+=15000;assert.equal(guard(bad).next,now+30000);assert.equal(calls,2);
 now+=30000;const r=guard(()=>[{id:'hacking',status:'started'}]);assert.equal(r.status,'ok');assert.equal(r.recovered,true);assert.equal(r.failures,0);assert.equal(r.events.length,1);
});
test('health accepts only fresh runtime observations from exact active supervisor',()=>{
 const data={pid:12,at:1000,interval:15000,income:{status:'stalled',idleMs:600000},tick:{status:'ok',failures:0,next:0,message:null}};
 const ps=[{host:'home',filename:'Core/Supervisor/supervisor.js',args:['--managed'],pid:12}];
 const record={status:'active',data};
 assert.equal(readRuntimeStatus(record,ps,1001),data);assert.equal(readRuntimeStatus(record,ps,40000),null);
 assert.equal(readRuntimeStatus(record,[],1001),null);assert.equal(readRuntimeStatus(record,[{...ps[0],pid:13}],1001),null);
 assert.equal(readRuntimeStatus({status:'active',data:{...data,income:{status:'fake'}}},ps,1001),null);
});

test('schedule checkpoint retains failed snapshot and does not repeat successful keys',async()=>{
 const writes=[];let fail=true;
 const c=createScheduleCheckpoint(async(key,data)=>{writes.push([key,data]);if(key==='retry'&&fail)throw Error('disk');});
 c.stage('schedule',{root:100});c.stage('retry',{root:2});
 assert.match(await c.flush(),/retry: Error: disk/);
 fail=false;assert.equal(await c.flush(),null);assert.equal(await c.flush(),null);
 assert.deepEqual(writes,[['schedule',{root:100}],['retry',{root:2}],['retry',{root:2}]]);
});

test('runtime telemetry rejects contradictory admission and income states',()=>{
 const data={pid:12,at:1000,interval:15000,income:{status:'earning',idleMs:0},tick:{status:'ok',failures:0,next:0,message:null}},ps=[{host:'home',filename:'Core/Supervisor/supervisor.js',args:['--managed'],pid:12}];
 for(const patch of [{tick:{...data.tick,failures:1}},{tick:{...data.tick,status:'failed'}},{income:{status:'paused',idleMs:0}},{income:{status:'earning',idleMs:null}}])assert.equal(readRuntimeStatus({status:'active',data:{...data,...patch}},ps,1001),null);
 assert.equal(readRuntimeStatus({status:'active',data},null,1001),null);
});
test('checkpoint retains a newer snapshot staged while persistence is pending',async()=>{
 let c;const writes=[];c=createScheduleCheckpoint(async(key,data)=>{writes.push(data);if(data===1)c.stage(key,2);});c.stage('schedule',1);await c.flush();await c.flush();assert.deepEqual(writes,[1,2]);
});
