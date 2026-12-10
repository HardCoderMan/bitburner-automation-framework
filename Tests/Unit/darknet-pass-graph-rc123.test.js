import test from 'node:test';
import assert from 'node:assert/strict';
import {explore,main,EXPLORER,graphFile,graphHosts,mergeGraphResult,GRAPH_LIMIT} from '../../Worker/Darknet/explorer.js';
import {darknetPassReadiness,DARKNET_PASS_MS} from '../../Manager/Darknet/darknet-manager.js';
const online={isConnectedToCurrentServer:true,isOnline:true,hasSession:true};
function fixture({missing=false}={}){
 const files=new Map(),launches=[],deadline=Date.now()+100000,graph=new Set(['home']);
 const key=(host,file)=>host+'|'+file;
 const ns={pid:1,getHostname:()=> 'home',getScriptRam:()=>8,getServerMaxRam:()=>32,getServerUsedRam:()=>0,dnet:{isDarknetServer:()=>false,probe:()=>['a','b','c'],getServerDetails:()=>online},fileExists:(p,h)=>files.has(key(h,p)),read:p=>files.get(key('home',p)),rm:(p,h)=>files.delete(key(h,p)),scp:async(p,to,from)=>{if(p===EXPLORER)return true;const v=files.get(key(from,p));if(!v)return false;files.set(key(to,p),v);return true;},exec:(script,host,threads,...args)=>{launches.push({host,args});if(!missing){const token=args[6],hosts=JSON.parse(args[7]);if(host==='a')hosts.push('b');files.set(key(host,graphFile(token)),JSON.stringify({token,host,status:'complete',hosts}));}return 100+launches.length;},isRunning:()=>false};
 return {ns,files,launches,deadline,graph};
}
test('managed graph merges child observations before choosing another branch',async()=>{
 const f=fixture();await explore(f.ns,{depth:2,deadline:f.deadline,graph:f.graph},()=>{});
 assert.deepEqual(f.launches.map(x=>x.host),['a','c']);
 assert.equal(f.launches[0].args.length,8);assert.equal(f.launches[0].args[5],1);
 assert.deepEqual([...f.graph].sort(),['a','b','c','home']);assert.equal(f.files.size,0);
});
test('missing child graph defers remaining traversal rather than guessing',async()=>{
 const f=fixture({missing:true});const result=await explore(f.ns,{depth:2,deadline:f.deadline,graph:f.graph},()=>{});
 assert.equal(result.status,'graph-unverified');assert.equal(f.launches.length,1);
});
test('graph results must be bounded and preserve original seed and child identity',()=>{
 const seed=['home','a'],token='1-100-1',raw=JSON.stringify({token,host:'a',status:'complete',hosts:['home','a','b']});
 assert.deepEqual(mergeGraphResult(raw,token,'a',seed),['home','a','b']);
 assert.equal(mergeGraphResult(raw,'1-100-2','a',seed),null);
 assert.equal(mergeGraphResult(raw,token,'b',seed),null);
 assert.equal(mergeGraphResult(JSON.stringify({token,host:'a',status:'complete',hosts:['a']}),token,'a',seed),null);
 assert.equal(graphHosts(JSON.stringify(['a','a'])),null);
 assert.equal(graphHosts(JSON.stringify(Array.from({length:GRAPH_LIMIT+1},(_,i)=>'n'+i))),null);
});
test('actual remote worker publishes a verified graph result for a leaf',async()=>{
 const deadline=Date.now()+10000,token='1-'+deadline+'-1',files=new Map(),host='a';
 const ns={pid:2,args:[0,JSON.stringify(['home']),deadline,0,1,1,token,JSON.stringify(['home','a'])],getHostname:()=>host,isRunning:()=>true,getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),ps:()=>[{filename:EXPLORER,pid:2,threads:1}],fileExists:p=>files.has(p),read:p=>files.get(p),write:async(p,v)=>files.set(p,v),tprint:()=>{},dnet:{isDarknetServer:()=>false}};
 await main(ns);assert.deepEqual(mergeGraphResult(files.get(graphFile(token)),token,host,['home','a']),['home','a']);
});
test('durable journal recognizes both prior and extended child launch protocols',()=>{
 const started=1000,deadline=started+DARKNET_PASS_MS,owner=1,legacy=[1,JSON.stringify(['home']),deadline,0,owner],extended=[...legacy,owner,'1-'+deadline+'-1',JSON.stringify(['home','a'])];
 for(const args of [legacy,extended]){
  const record={status:'active',data:{started,deadline,owner,status:'pending',child:{host:'a',args}}};
  assert.equal(darknetPassReadiness(record,deadline+1,()=>[{filename:EXPLORER,args}]).status,'waiting-child');
  assert.equal(darknetPassReadiness(record,deadline+1,()=>[]).status,'ready');
 }
});
