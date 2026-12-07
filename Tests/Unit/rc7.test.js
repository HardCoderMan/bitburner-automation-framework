import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDarknetArgs,darknetRetryDelay,watchDarknet} from '../../Manager/Darknet/darknet-manager.js';
import {explore} from '../../Worker/Darknet/explorer.js';
test('continuous Darknet mode is explicit and validates depth',()=>{
 assert.deepEqual(parseDarknetArgs(['--service',3]),{mode:'--service',depth:3,rounds:Infinity});
 assert.equal(parseDarknetArgs(['--service',5]),null);
 assert.equal(parseDarknetArgs(['--service',2,3]),null);
 assert.equal(parseDarknetArgs(['--watch',2,21]),null);
});
test('Darknet retry delays are bounded',()=>{assert.equal(darknetRetryDelay(0),15000);assert.equal(darknetRetryDelay(1),30000);assert.equal(darknetRetryDelay(100),300000);});
test('bounded watch exits under safety lock without network activity',async()=>{
 const logs=[];await watchDarknet({},{depth:2,rounds:3},s=>logs.push(s),()=>false);assert.equal(logs.length,1);assert.match(logs[0],/safety lock/);
});
test('explorer skips network operations when safety gate is closed',async()=>{
 await explore({getHostname:()=> 'home'},{},()=>{},()=>false);
});
