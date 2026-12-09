import test from 'node:test';
import assert from 'node:assert/strict';
import {nextDarknetRound,watchDarknet} from '../../Manager/Darknet/darknet-manager.js';
test('Darknet rotation resumes only valid reset-scoped state',()=>{assert.equal(nextDarknetRound({status:'missing'}),0);assert.equal(nextDarknetRound({status:'stale'}),0);assert.equal(nextDarknetRound({status:'active',data:{nextRound:5}}),5);for(const r of [{status:'unknown'},{status:'active',data:{nextRound:1001}},{status:'active',data:{nextRound:-1}}])assert.throws(()=>nextDarknetRound(r),/Invalid/);});
test('paused exploration does not reserve a rotation',async()=>{let calls=0;await watchDarknet({}, {depth:2,rounds:1},()=>{},()=>false,{reserveRound:async()=>{calls++;return 0;}});assert.equal(calls,0);});
test('failed reservation blocks traversal',async()=>{let probes=0;const ns={getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>{probes++;return [];}}};await watchDarknet(ns,{depth:2,rounds:1},()=>{},()=>true,{reserveRound:async()=>{throw Error('invalid');}});assert.equal(probes,0);});

test('failed observation persistence blocks the next traversal until checkpoint is saved',async()=>{
 let rounds=0,saves=0,probes=0;
 const ns={getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>{probes++;return []; }},sleep:async()=>{}};
 await watchDarknet(ns,{depth:1,rounds:3},()=>{},()=>true,{
  reserveRound:async()=>rounds++,saveVisits:async()=>{if(++saves<=2)throw Error('write failed');}
 });
 assert.equal(rounds,2);assert.equal(probes,2);assert.equal(saves,4);
});
test('observations are checkpointed when traversal throws',async()=>{
 let saves=0;
 const ns={getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>{throw Error('offline');}}};
 await watchDarknet(ns,{depth:1,rounds:1},()=>{},()=>true,{saveVisits:async()=>{saves++;}});
 assert.equal(saves,1);
});
