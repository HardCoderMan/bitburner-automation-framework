import test from 'node:test';
import assert from 'node:assert/strict';
import {fleetFeedbackIdentity,trustedCloudRate,chooseCloudInvestment,currentMigrationFeedback} from '../../Core/Resources/cloud-feedback.js';
const parent=(pid,target)=>({filename:'Worker/Batch/batch-loop.js',pid,threads:1,args:[target,14,4]});
const hosts=['b','a'],ps={a:[parent(1,'alpha')],b:[parent(2,'beta')]};
const identity=(rows=ps,ram=64)=>fleetFeedbackIdentity(hosts,()=>ram,h=>rows[h]);
const owner={filename:'Manager/Hacking/cloud-batch-manager.js',pid:99,args:[]};
test('full fleet identity is independent of ordering, rejects idle/mixed/duplicate targets',()=>{
 assert.deepEqual(identity(),fleetFeedbackIdentity(['a','b'],()=>64,h=>ps[h]));
 assert.equal(identity({...ps,b:[]}),null);
 assert.equal(identity({...ps,b:[{filename:'Worker/Hacking/worker.js',pid:2,threads:4,args:['beta',14]}]}),null);
 assert.equal(identity({...ps,b:[parent(2,'alpha')]}),null);
});
test('only fresh sample from exact live owner and unchanged fleet is usable',()=>{
 const id=identity(),s={at:100000,rate:12,ram:id.ram,fleetSignature:id.signature,ownerPid:99,windowMs:30000};
 assert.equal(trustedCloudRate(s,id,[owner],100001),12);
 assert.equal(trustedCloudRate(s,id,[owner],190001),null);
 assert.equal(trustedCloudRate(s,identity({...ps,a:[parent(3,'alpha')]}),[owner],100001),null);
 assert.equal(trustedCloudRate(s,identity({...ps,a:[parent(1,'gamma')]}),[owner],100001),null);
 assert.equal(trustedCloudRate(s,identity(ps,128),[owner],100001),null);
 assert.equal(trustedCloudRate(s,id,[{...owner,pid:100}],100001),null);
 assert.equal(trustedCloudRate(s,id,[],100001),null);
 assert.equal(trustedCloudRate({...s,windowMs:1000},id,[owner],100001),null);
 assert.equal(trustedCloudRate({...s,rate:0},id,[owner],100001),0);
});
test('managed bootstrap exemption applies to cheapest viable first server only',()=>{
 const a={kind:'buy',ram:2,cost:10},b={kind:'buy',ram:4,cost:20};
 assert.deepEqual(chooseCloudInvestment([a,b],0,true,3),{best:b,bootstrap:true});
 assert.deepEqual(chooseCloudInvestment([a,b],1,true,3),{best:b,bootstrap:false});
 assert.deepEqual(chooseCloudInvestment([a,b],0,true,Infinity),{best:null,bootstrap:false});
 assert.deepEqual(chooseCloudInvestment([a,b],0,false,3),{best:b,bootstrap:false});
});

test('migration needs current fleet identity, owner and matching assignment model',()=>{
 const id=identity(),s={at:100000,rate:12,model:20,ram:id.ram,fleetSignature:id.signature,signature:'model',ownerPid:99,windowMs:30000};
 let current=ps,home=[owner];
 const ns={cloud:{getServerNames:()=>hosts},getServerMaxRam:()=>64,ps:h=>h==='home'?home:current[h]};
 assert.equal(currentMigrationFeedback(ns,s,'model',100001),true);
 assert.equal(currentMigrationFeedback(ns,s,'changed',100001),false);
 current={...ps,a:[parent(8,'alpha')]};
 assert.equal(currentMigrationFeedback(ns,s,'model',100001),false);
 current=ps;home=[{...owner,pid:100}];
 assert.equal(currentMigrationFeedback(ns,s,'model',100001),false);
});
