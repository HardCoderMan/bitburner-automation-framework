import test from 'node:test';
import assert from 'node:assert/strict';
import {authOutcome,sessionReady,explore,MAX_NEIGHBOR_ATTEMPTS} from '../../Worker/Darknet/explorer.js';
import {createVisitLedger} from '../../Manager/Darknet/darknet-manager.js';
test('game response codes distinguish transient network errors',()=>{
 assert.equal(authOutcome({success:true}),'ok');
 assert.equal(authOutcome({success:false,code:408}),'auth-timeout');
 for(const code of [351,404,503])assert.equal(authOutcome({success:false,code}),'disconnected');
 assert.equal(authOutcome({success:false,code:401}),'auth-failed');
 assert.equal(sessionReady({isOnline:true,isConnectedToCurrentServer:true,hasSession:true}),true);
 assert.equal(sessionReady({isOnline:true,isConnectedToCurrentServer:true,hasSession:false}),false);
});
test('transient session and timeout failures have bounded retry windows',()=>{
 let now=1000;const ledger=createVisitLedger({status:'missing'},()=>now);
 ledger.note('a','auth-timeout');ledger.note('b','session-lost');
 assert.equal(ledger.eligible('a'),false);now+=15000;
 assert.equal(ledger.eligible('b'),true);assert.equal(ledger.eligible('a'),false);
 now+=15000;assert.equal(ledger.eligible('a'),true);
});
test('session lost during staging prevents child launch',async()=>{
 let session=true,launches=0,copies=0;const notes=[];
 const ns={pid:1,getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>['a'],getServerDetails:()=>({isOnline:true,isConnectedToCurrentServer:true,hasSession:session})},scp:async()=>{copies++;session=false;return true;},exec:()=>{launches++;return 2;}};
 await explore(ns,{depth:1},()=>{},()=>true,{note:(...x)=>notes.push(x)});
 assert.equal(copies,1);assert.equal(launches,0);assert.deepEqual(notes,[['a','session-lost']]);
});
test('neighbor inspections are bounded even when no child is launched',async()=>{
 let count=0;
 const ns={pid:1,getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>Array.from({length:30},(_,i)=>'s'+i),getServerDetails:()=>{count++;return {isOnline:false};}}};
 await explore(ns,{depth:1},()=>{});assert.equal(count,MAX_NEIGHBOR_ATTEMPTS);
});
