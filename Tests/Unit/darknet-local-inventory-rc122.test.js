import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPLORER,LOCAL_VISITS,localVisitRecord,openLocalVisits,main} from '../../Worker/Darknet/explorer.js';
function fixture(){
 let now=1000000,epoch={currentNode:4,lastNodeReset:100,lastAugReset:200},raw=null,pid=20,duplicates=false,attempts=0;
 const ns={pid,getHostname:()=> 'remote',getResetInfo:()=>epoch,ps:()=>[{filename:EXPLORER,pid:ns.pid,threads:1},...(duplicates?[{filename:EXPLORER,pid:99,threads:1}]:[])],
 fileExists:(p,h)=>p===LOCAL_VISITS&&raw!==null,read:()=>raw,write:async(p,v)=>{raw=v;},isRunning:()=>true,tprint:()=>{},dnet:{isDarknetServer:()=>false,probe:()=>['neighbor'],getServerDetails:()=>({isOnline:true,isConnectedToCurrentServer:true,hasSession:false,passwordLength:0}),authenticate:async()=>{attempts++;return {success:false};}}};
 return {ns,clock:()=>now,advance:ms=>now+=ms,raw:()=>raw,change:v=>raw=v,reset:()=>epoch={...epoch,lastAugReset:300},duplicate:()=>duplicates=true,attempts:()=>attempts};
}
test('remote inventory persists cooldown across fresh worker instance and releases after timeout',async()=>{
 const f=fixture(),a=openLocalVisits(f.ns,f.clock);
 assert.equal(a.eligible('neighbor'),true);
 await a.beforeAttempt('neighbor');
 assert.equal(openLocalVisits(f.ns,f.clock).eligible('neighbor'),false);
 a.note('neighbor','auth-failed');await a.save();
 f.ns.pid=21;const b=openLocalVisits(f.ns,f.clock);
 f.advance(119999);assert.equal(b.eligible('neighbor'),false);
 f.advance(1);assert.equal(b.eligible('neighbor'),true);
 assert.deepEqual(Object.keys(JSON.parse(f.raw()).rows[0]).sort(),['at','host','result']);
});
test('remote inventory is reset scoped and rejects malformed or future snapshots',async()=>{
 const f=fixture(),a=openLocalVisits(f.ns,f.clock);await a.beforeAttempt('neighbor');f.reset();
 assert.equal(openLocalVisits(f.ns,f.clock).eligible('neighbor'),true);
 assert.equal(localVisitRecord(f.raw(),'another',[4,100,300]).status,'invalid');
 assert.equal(localVisitRecord(f.raw(),'remote',[4,100,199]).status,'invalid');
 f.change('{');assert.throws(()=>openLocalVisits(f.ns,f.clock),/Unsafe/);
});
test('duplicate local owners or changed snapshot prevent checkpoint overwrite',async()=>{
 const f=fixture(),a=openLocalVisits(f.ns,f.clock);f.change('foreign');
 await assert.rejects(a.beforeAttempt('neighbor'),/changed/);assert.equal(f.raw(),'foreign');
 f.duplicate();assert.throws(()=>openLocalVisits(f.ns,f.clock),/owner/);
});
test('actual worker uses persistent local cooldown on repeated exploration',async()=>{
 const f=fixture(),ns=f.ns;
 ns.args=[1,JSON.stringify(['home']),Date.now()+10000,0,1];
 await main(ns);assert.equal(f.attempts(),1);
 ns.pid=21;await main(ns);assert.equal(f.attempts(),1);
 assert.equal(JSON.parse(f.raw()).rows[0].result,'auth-failed');
});
test('pre-attempt checkpoint failure blocks actual authentication',async()=>{
 const f=fixture(),ns=f.ns;ns.args=[1,JSON.stringify(['home']),Date.now()+10000,0,1];
 ns.write=async()=>{};await main(ns);assert.equal(f.attempts(),0);
});
