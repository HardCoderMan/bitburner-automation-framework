import test from 'node:test';
import assert from 'node:assert/strict';
import {cacheTargets,collectLocal,explore} from '../../Worker/Darknet/explorer.js';
import {watchDarknet} from '../../Manager/Darknet/darknet-manager.js';
test('automatic cache batches are bounded and rotate; manual collection unchanged',async()=>{
 const files=Array.from({length:40},(_,i)=>String(i).padStart(2,'0')+'.cache');
 assert.equal(cacheTargets(files,0).length,16);
 assert.equal(cacheTargets(files,1)[0],'16.cache');
 assert.equal(new Set([0,1,2].flatMap(r=>cacheTargets(files,r))).size,40);
 const opened=[],ns={ls:()=>files,dnet:{openCache:async f=>{opened.push(f);return {success:true};}}};
 assert.equal(await collectLocal(ns,'node',()=>{},()=>true,1),16);
 assert.deepEqual(opened,cacheTargets(files,1));
 assert.equal(await collectLocal(ns,'node',()=>{}),40);
});
test('cancellation while collecting prevents later probe',async()=>{
 let allowed=true,probes=0;
 const ns={getHostname:()=> 'node',ls:()=>['a.cache','b.cache'],dnet:{isDarknetServer:()=>true,openCache:async()=>{allowed=false;return {success:true};},probe:()=>{probes++;return [];} }};
 await explore(ns,{depth:2},()=>{},()=>allowed);
 assert.equal(probes,0);
});
test('finite watch stops when permission is lost during checkpoint',async()=>{
 let allowed=true,reserved=0,probes=0;
 const ns={getHostname:()=> 'home',dnet:{probe:()=>{probes++;return [];},isDarknetServer:()=>false}};
 await watchDarknet(ns,{depth:2,rounds:3},()=>{},()=>allowed,{reserveRound:async()=>{reserved++;allowed=false;return 0;}});
 assert.equal(reserved,1);assert.equal(probes,0);
});
test('unverified direct worker exit is reported to caller',async()=>{
 let allowed=true,launched=0;
 const ns={pid:4,getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>['a','b'],getServerDetails:()=>({isConnectedToCurrentServer:true,hasSession:true})},scp:async()=>true,exec:()=>{launched++;allowed=false;return 22;},isRunning:()=>true,kill:()=>false};
 const result=await explore(ns,{depth:1},()=>{},()=>allowed);
 assert.deepEqual(result,{status:'cleanup-unverified',childPid:22});assert.equal(launched,1);
});
