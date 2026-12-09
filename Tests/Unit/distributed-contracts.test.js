import test from 'node:test';
import assert from 'node:assert/strict';
import {managerPlacement,starterOwned,sameWorker} from '../../Core/Resources/manager-placement.js';
import {contractKey,ownerPresent,validGrant} from '../../Worker/Contract/contract-job.js';
import {validLedger} from '../../Manager/Contract/contract-broker.js';
test('manager placement never pools RAM or uses cloud/home; prefers idle host',()=>{
 const row=(host,max,used,reclaim=0,cloud=false)=>({host,max,used,reclaim,rooted:true,cloud});
 assert.deepEqual(managerPlacement([row('a',16,0),row('b',16,0)],24),[]);
 assert.deepEqual(managerPlacement([row('home',64,0),row('cloud',64,0,0,true),row('a',32,30,30),row('b',32,4)],24).map(x=>x.host),['b','a']);
 assert.deepEqual(managerPlacement([row('a',32,32,4)],24),[]);
});
test('only exact starter ownership can be reclaimed',()=>{
 const p={filename:'Worker/Hacking/worker.js',pid:1,threads:4,args:['foodnstuff',7]};
 assert.ok(starterOwned(p));assert.equal(starterOwned({...p,args:['foodnstuff',14]}),false);assert.equal(sameWorker(p,{...p,threads:3}),false);
});
test('remote job needs active exact broker, managed supervisor and no manual solver',()=>{
 const ps=[{filename:'Manager/Contract/contract-broker.js',pid:2,args:['--once']},{filename:'Core/Supervisor/supervisor.js',args:['--managed']}];
 assert.equal(ownerPresent(ps,2),true);assert.equal(ownerPresent(ps,3),false);assert.equal(ownerPresent([...ps,{filename:'Manager/Contract/contract-solver.js'}],2),false);
 assert.equal(contractKey('a','x.cct','Square Root',9n),JSON.stringify(['a','x.cct','Square Root','9']));
 assert.equal(validLedger({x:true}),true);assert.equal(validLedger({x:false}),false);
});

test('submission grant must match the exact job and cannot be expired',()=>{const request={token:'1-2-3',pid:1,key:'k',now:100};const grant={token:'1-2-3',pid:1,key:'k',expires:200};assert.equal(validGrant(grant,request),true);assert.equal(validGrant(grant,{...request,key:'other'}),false);assert.equal(validGrant(grant,{...request,now:201}),false);});
