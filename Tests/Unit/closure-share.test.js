import test from 'node:test';
import assert from 'node:assert/strict';
import {shareThreads,reconcileHomeShare} from '../../Manager/Share/home-share-manager.js';
const script='Worker/Share/share-ram.js',tag='baf-home-share';
function fixture({own=2,kill=true,other=0}={}){
 const s={ps:[{filename:script,args:[tag],pid:1,threads:own},{filename:script,args:[tag,'manual'],pid:2,threads:3}],calls:[],allowed:true,other};
 const ns={ps:()=>s.ps.slice(),getServerMaxRam:()=>128,getServerUsedRam:()=>s.other+s.ps.reduce((n,p)=>n+p.threads*4,0),
 kill:pid=>{s.calls.push(['kill',pid]);if(kill)s.ps=s.ps.filter(p=>p.pid!==pid);return kill;},exec:(...args)=>{s.calls.push(['exec',...args]);return 123;}};
 return {s,ns,opts:{script,tag,ram:4,reserve:()=>0,allowed:()=>s.allowed}};
}
test('share rejects invalid RAM and claimed own RAM above actual usage',()=>{
 for(const args of [[NaN,0,0,4,0],[128,129,1,4,0],[128,0,1,4,0],[128,0,0,4,-1]])assert.equal(shareThreads(...args),0);
});
test('share keeps manual invocations even with matching first argument',()=>{
 const {s,ns,opts}=fixture();assert.equal(reconcileHomeShare(ns,opts).status,'started');assert.deepEqual(s.calls,[['kill',1],['exec',script,'home',13,tag]]);
 assert.equal(s.ps[0].pid,2);
});
test('share failed stop does not launch duplicate worker',()=>{
 const {s,ns,opts}=fixture({kill:false});assert.equal(reconcileHomeShare(ns,opts).status,'stop-failed');assert.deepEqual(s.calls,[['kill',1]]);
});
test('share safety lock blocks all changes',()=>{
 const {s,ns,opts}=fixture();s.allowed=false;assert.equal(reconcileHomeShare(ns,opts).status,'blocked');assert.deepEqual(s.calls,[]);
});
test('share check is read-only even while blocked',()=>{
 const {s,ns,opts}=fixture();s.allowed=false;assert.equal(reconcileHomeShare(ns,{...opts,check:true}).status,'preview');assert.deepEqual(s.calls,[]);
});
