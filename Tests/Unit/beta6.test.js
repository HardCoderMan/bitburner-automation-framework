import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleRows} from '../../Core/UI/console-model.js';
import {main as aug,stockSnapshot} from '../../Manager/Augmentation/augmentation-manager.js';
import {collectLocal,explorationTargets,explore} from '../../Worker/Darknet/explorer.js';
import {chooseMove} from '../../Manager/IPvGO/ipvgo-manager.js';
test('module reasons distinguish profile disabled from locked and unknown',()=>{
 const rows=moduleRows([],{status:'active',data:{enabled:{root:false}}},{flags:{singularity:false,darknet:null,ipvgo:true}});
 const row=id=>rows.find(r=>r.id===id);
 assert.equal(row('aug-reset').status,'LOCKED');assert.match(row('aug-reset').reason,/Source-File 4/);assert.match(row('aug-reset').reason,/disabled in profile/);
 assert.equal(row('root').status,'DISABLED');assert.equal(row('darknet').status,'UNKNOWN');assert.equal(row('ipvgo').status,'ON DEMAND');
});
test('locked augmentation status reports reason and refuses to assume stock is clear',async()=>{
 const lines=[];const ns={args:['--status'],getHostname:()=> 'home',ps:()=>[],getResetInfo:()=>({currentNode:1,ownedSF:new Map(),lastNodeReset:0,lastAugReset:0}),fileExists:()=>false,getServerMoneyAvailable:()=>1,format:{number:String},tprint:s=>lines.push(s),stock:{hasTixApiAccess:()=>true,getSymbols:()=>[],getOrders:()=>{throw Error('orders API unavailable');}}};
 await aug(ns);assert.match(lines.join('\n'),/Singularity API: LOCKED/);assert.match(lines.join('\n'),/Pending augmentations cannot be verified/);assert.match(lines.join('\n'),/orders API unavailable/);assert.match(lines.join('\n'),/automatic reset blocked/);assert.equal(stockSnapshot(ns).verified,false);
});
test('darknet neighbors are deduplicated and exclude current trail',()=>{assert.deepEqual(explorationTargets(['b','a','b','home'],['home','a']),['b']);});
test('cache collection only counts confirmed successful game result',async()=>{const logs=[];const n=await collectLocal({ls:()=>['a.cache','b.cache','c.txt','a.cache'],dnet:{openCache:async f=>({success:f==='a.cache'})}},'node',s=>logs.push(s));assert.equal(n,1);assert.match(logs.join('\n'),/unverified/);});
test('bounded exploration skips offline and unsupported puzzle models, and does not recurse when depth zero',async()=>{
 const calls=[],sessions=new Set();const ns={getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>['a','b','c','d','e'],getServerDetails:h=>({isOnline:h!=='a',isConnectedToCurrentServer:true,passwordLength:h==='b'?2:0,hasSession:sessions.has(h)}),authenticate:async h=>{calls.push(['auth',h]);sessions.add(h);return {success:true};}},scp:async()=>true,exec:(_,h)=>{calls.push(['exec',h]);return 1;},isRunning:()=>false};
 await explore(ns,{depth:1},()=>{});assert.deepEqual(calls,[['auth','c'],['exec','c'],['auth','d'],['exec','d']]);calls.length=0;await explore(ns,{depth:0},()=>{});assert.deepEqual(calls,[]);
});
test('exploration never deploys when authentication fails or deadline expired',async()=>{const ns={getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>['a'],getServerDetails:()=>({isOnline:true,isConnectedToCurrentServer:true,passwordLength:0}),authenticate:async()=>({success:false})},scp:()=>{assert.fail('must not deploy');}};await explore(ns,{},()=>{});await explore(ns,{deadline:0},()=>{});});
test('Go still captures immediately and avoids illegal cells after scoring change',()=>{const b=['.X.','XO.','.X.'];const valid=b.map(r=>Array.from(r,c=>c==='.'));assert.deepEqual([chooseMove(b,valid).x,chooseMove(b,valid).y],[1,2]);assert.equal(chooseMove(b,b.map(r=>Array.from(r,()=>false))),null);});
