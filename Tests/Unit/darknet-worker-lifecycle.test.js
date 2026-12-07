import test from 'node:test';
import assert from 'node:assert/strict';
import {explore,collectLocal} from '../../Worker/Darknet/explorer.js';
test('orphaned Darknet worker does not collect or probe',async()=>{let calls=0;const ns={getHostname:()=> 'child',isRunning:()=>false,dnet:{isDarknetServer:()=>{calls++;return true;}}};await explore(ns,{parentPid:42},()=>{});assert.equal(calls,0);});
test('cache collection checks cancellation between actions',async()=>{let calls=0;const ns={ls:()=>['a.cache','b.cache'],dnet:{openCache:async()=>{calls++;return {success:true};}}};assert.equal(await collectLocal(ns,'child',()=>{},()=>calls===0),1);assert.equal(calls,1);});
