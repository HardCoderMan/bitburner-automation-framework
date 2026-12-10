import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileRecovery,assignFactionGoals,assignIdleFaction,sleevePurchases} from '../../Manager/Sleeve/sleeve-manager.js';
import {chargeExisting,effectiveCharge,chargeCandidates,fragmentOrder} from '../../Manager/Stanek/stanek-manager.js';
test('sleeve recovery preserves running work and checks new assignments',()=>{
 const rows=[{shock:20,sync:100},{shock:0,sync:50},{shock:1,sync:100},{shock:10,sync:100}];
 const tasks=[{type:'RECOVERY'},null,null,null],calls=[];
 const api={getSleeve:i=>i===2?{shock:0,sync:100}:rows[i],getTask:i=>tasks[i],setToSynchronize:i=>{calls.push(i);tasks[i]={type:'SYNCHRO'};return true;},setToShockRecovery:i=>{calls.push(i);return true;}};
 assert.deepEqual(reconcileRecovery(api,rows),{started:1,continuing:1,rejected:1});
 assert.deepEqual(calls,[1,3]);
});
test('idle sleeve faction planning prioritizes endgame without displacing active work',()=>{
 const calls=[],tasks=[null,{type:'FACTION',factionName:'Busy'}];
 const api={getSleeve:()=>({shock:0,sync:100}),getTask:i=>tasks[i],setToFactionWork:(i,faction,work)=>{tasks[i]={type:'FACTION',factionName:faction,factionWorkType:work};calls.push(faction);return true;}};
 assert.equal(assignFactionGoals(api,[{shock:0,sync:100},{shock:0,sync:100}],[{name:'Small',faction:'A',deficit:1},{name:'The Red Pill',faction:'Daedalus',deficit:1000}],null),1);
 assert.deepEqual(calls,['Daedalus']);assert.equal(tasks[1].factionName,'Busy');
});
const fragment=(id,x,numCharge,highestCharge)=>({id,x,y:0,rotation:0,numCharge,highestCharge});
test('charge ranking uses cumulative effective threads and excludes boosters',()=>{
 const a=fragment(1,0,10,2),b=fragment(2,1,5,10),boost=fragment(100,2,0,0);
 assert.equal(effectiveCharge(a),20);assert.deepEqual(chargeCandidates([b,boost,a]),[a,b]);
 assert.equal(effectiveCharge(fragment(3,3,NaN,1)),null);
});
test('charge verification handles normalization, unchanged charge and failure without abandoning other fragments',async()=>{
 let fs=[fragment(1,0,10,2),fragment(2,1,10,1),fragment(3,2,40,1),fragment(4,3,60,1)];
 const reports=[],calls=[];
 const api={activeFragments:()=>fs.map(x=>({...x})),chargeFragment:async x=>{calls.push(x);if(x===1)throw Error('changed');if(x===0)fs[0]=fragment(1,0,3,10);if(x===3)fs=fs.filter(f=>f.x!==3);}};
 assert.equal(await chargeExisting(api,fs,()=>true,s=>reports.push(s)),1);
 assert.deepEqual(calls,[1,0,2,3]);assert.equal(reports.length,3);
 assert.equal(await chargeExisting(api,fs,()=>false),0);
});

test('fresh sleeve health and verified faction assignment are mandatory',()=>{
 const rows=[{shock:0,sync:100}],api={getSleeve:()=>({shock:1,sync:100}),getTask:()=>null,setToFactionWork:()=>assert.fail('shocked sleeve')};
 assert.equal(assignIdleFaction(api,rows,['A'],'A','hacking'),false);
 api.getSleeve=()=>rows[0];api.setToFactionWork=()=>true;
 assert.throws(()=>assignIdleFaction(api,rows,['A'],'A','hacking'),/unverified/);
});
test('ambiguous Stanek coordinates and malformed fragment definitions fail closed',async()=>{
 const a=fragment(1,0,0,0),b=fragment(2,0,0,0);
 assert.deepEqual(chargeCandidates([a,b]),[]);
 assert.equal(await chargeExisting({activeFragments:()=>[a,b],chargeFragment:async()=>assert.fail('ambiguous')},[a]),0);
 const defs=[{id:1,power:2,shape:[[true]]},{id:1,power:3,shape:[[true]]},{id:2,power:NaN,shape:[[true]]},{id:3,power:1,shape:[[false]]},{id:4,power:1,shape:[[true],[true,false]]}];
 assert.deepEqual(fragmentOrder(defs).map(x=>x.id),[1]);
});

test('sleeve purchase stops when a fresh health check detects new shock',()=>{
 const ns={getHostname:()=> 'home',fileExists:()=>false,getResetInfo:()=>({currentNode:10,lastNodeReset:0,lastAugReset:0}),getServerMoneyAvailable:()=>1e12,sleeve:{getSleeve:()=>({shock:1,sync:100}),getSleevePurchasableAugs:()=>assert.fail('unhealthy sleeve quote'),purchaseSleeveAug:()=>assert.fail('unhealthy sleeve purchase')}};
 assert.equal(sleevePurchases(ns,[{shock:0,sync:100}]),0);
});
