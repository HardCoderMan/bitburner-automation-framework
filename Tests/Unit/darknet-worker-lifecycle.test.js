import test from 'node:test';
import assert from 'node:assert/strict';
import {explore,collectLocal} from '../../Worker/Darknet/explorer.js';
test('orphaned Darknet worker does not collect or probe',async()=>{let calls=0;const ns={getHostname:()=> 'child',isRunning:()=>false,dnet:{isDarknetServer:()=>{calls++;return true;}}};await explore(ns,{parentPid:42},()=>{});assert.equal(calls,0);});
test('cache collection checks cancellation between actions',async()=>{let calls=0;const ns={ls:()=>['a.cache','b.cache'],dnet:{openCache:async()=>{calls++;return {success:true};}}};assert.equal(await collectLocal(ns,'child',()=>{},()=>calls===0),1);assert.equal(calls,1);});

test('cancellation after server details prevents authentication',async()=>{
 let permitted=true,auths=0;
 const ns={getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>['a'],getServerDetails:()=>{permitted=false;return {isConnectedToCurrentServer:true,passwordLength:0};},authenticate:async()=>{auths++;return {success:true};}}};
 await explore(ns,{depth:1},()=>{},()=>permitted);
 assert.equal(auths,0);
});
test('unverified worker cleanup aborts pass and records deferred observation',async()=>{
 let permitted=true,launches=0;
 const notes=[],logs=[];
 const ns={pid:1,getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>['a','b'],getServerDetails:()=>({isConnectedToCurrentServer:true,hasSession:true})},scp:async()=>true,exec:()=>{launches++;return 2;},isRunning:()=>true,sleep:async()=>{permitted=false;},kill:()=>false};
 await explore(ns,{depth:1},s=>logs.push(s),()=>permitted,{note:(...args)=>notes.push(args)});
 assert.equal(launches,1);assert.deepEqual(notes,[['a','launched'],['a','deferred']]);assert.ok(logs.some(x=>x.includes('stop unverified')));
});
