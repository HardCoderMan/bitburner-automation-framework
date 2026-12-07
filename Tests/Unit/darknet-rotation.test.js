import test from 'node:test';
import assert from 'node:assert/strict';
import {nextDarknetRound,watchDarknet} from '../../Manager/Darknet/darknet-manager.js';
test('Darknet rotation resumes only valid reset-scoped state',()=>{assert.equal(nextDarknetRound({status:'missing'}),0);assert.equal(nextDarknetRound({status:'stale'}),0);assert.equal(nextDarknetRound({status:'active',data:{nextRound:5}}),5);for(const r of [{status:'unknown'},{status:'active',data:{nextRound:1001}},{status:'active',data:{nextRound:-1}}])assert.throws(()=>nextDarknetRound(r),/Invalid/);});
test('paused exploration does not reserve a rotation',async()=>{let calls=0;await watchDarknet({}, {depth:2,rounds:1},()=>{},()=>false,{reserveRound:async()=>{calls++;return 0;}});assert.equal(calls,0);});
test('failed reservation blocks traversal',async()=>{let probes=0;const ns={getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>{probes++;return [];}}};await watchDarknet(ns,{depth:2,rounds:1},()=>{},()=>true,{reserveRound:async()=>{throw Error('invalid');}});assert.equal(probes,0);});
