import test from 'node:test';
import assert from 'node:assert/strict';
import {explore,main,MAX_NEIGHBOR_ATTEMPTS} from '../../Worker/Darknet/explorer.js';
const online={isConnectedToCurrentServer:true,isOnline:true,hasSession:true};
test('local topology is refreshed after visits, without retrying the same host',async()=>{
 let neighbors=['a','stale'];const launched=[];
 const ns={pid:1,getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>neighbors,getServerDetails:()=>online},scp:async()=>true,exec:(script,host,threads,...args)=>{launched.push({host,args});neighbors=['a','new'];return 10+launched.length;},isRunning:()=>false};
 await explore(ns,{depth:2,round:0},()=>{});
 assert.deepEqual(launched.map(x=>x.host),['a','new']);
 assert.equal(launched[0].args.length,5);
 assert.deepEqual(JSON.parse(launched[0].args[1]),['home']);
});
test('dynamic re-probe never exceeds the existing local attempt budget',async()=>{
 let attempt=0;const noted=[];
 const ns={pid:1,getHostname:()=> 'home',dnet:{isDarknetServer:()=>false,probe:()=>['n'+attempt],getServerDetails:()=>{attempt++;return {isOnline:false};}}};
 await explore(ns,{depth:2},()=>{},()=>true,{note:(h,r)=>noted.push([h,r])});
 assert.equal(attempt,MAX_NEIGHBOR_ATTEMPTS);
 assert.equal(new Set(noted.map(x=>x[0])).size,MAX_NEIGHBOR_ATTEMPTS);
});
test('descendants preserve the root owner and stop on its exit',async()=>{
 const launched=[];let rootAlive=true;
 const ns={pid:20,getHostname:()=> 'branch',isRunning:pid=>pid===1?rootAlive:pid===10,dnet:{isDarknetServer:()=>false,probe:()=>['next'],getServerDetails:()=>online},scp:async()=>true,exec:(script,host,threads,...args)=>{launched.push(args);return 30;}};
 await explore(ns,{depth:2,trail:['home','previous'],parentPid:10,rootPid:1},()=>{});
 assert.equal(launched.length,1);
 assert.equal(launched[0][4],20);
 assert.equal(launched[0][5],1);
 rootAlive=false;
 await explore(ns,{depth:2,trail:['home','previous'],parentPid:10,rootPid:1},()=>{});
 assert.equal(launched.length,1);
});
test('root exit during copy prevents new descendant launch',async()=>{
 let rootAlive=true,launches=0;
 const ns={pid:20,getHostname:()=> 'branch',isRunning:pid=>pid===1?rootAlive:pid===10,dnet:{isDarknetServer:()=>false,probe:()=>['next'],getServerDetails:()=>online},scp:async()=>{rootAlive=false;return true;},exec:()=>{launches++;return 30;}};
 await explore(ns,{depth:1,trail:['home','previous'],parentPid:10,rootPid:1},()=>{});
 assert.equal(launches,0);
});
test('worker rejects duplicate trails and nested legacy arguments without root owner',async()=>{
 const logs=[];
 for(const trail of [['home','home'],['home','previous']]){
  const ns={args:[1,JSON.stringify(trail),Date.now()+1000,0,10],tprint:x=>logs.push(x)};
  await main(ns);
 }
 assert.equal(logs.length,2);
 assert.ok(logs.every(x=>x==='Invalid explorer parameters'));
});
