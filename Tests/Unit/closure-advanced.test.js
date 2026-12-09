import test from 'node:test';
import assert from 'node:assert/strict';
import {corporationPassBudget} from '../../Manager/Corporation/corporation-manager.js';
import {bestAscension} from '../../Manager/Gang/gang-manager.js';
import {bestAction} from '../../Manager/Bladeburner/bladeburner-manager.js';
import {validSleeve,recoveryPlan} from '../../Manager/Sleeve/sleeve-manager.js';
import {chargeExisting} from '../../Manager/Stanek/stanek-manager.js';
test('corporation shares one budget across care and growth and charges rejected attempts',()=>{
 let funds=1e10;const c={getCorporation:()=>({funds,expenses:0})},b=corporationPassBudget(c);
 assert.equal(b.spend(1e9,()=>{funds-=1e9;}),true);
 assert.equal(b.spend(5e8,()=>false),false);
 assert.equal(b.available(),5e8);
 assert.equal(b.spend(6e8,()=>assert.fail('over budget')),false);
 funds=1e9;assert.equal(b.available(),0);
});
test('gang ranks eligible ascensions by weakest relevant stat',()=>{
 const api={getAscensionResult:n=>n==='a'?{hack:1.5}:n==='b'?{hack:2}:null};
 assert.equal(bestAscension(api,['a','b','c'],true),'b');
 assert.equal(bestAscension(api,['c'],true),null);
});
test('Bladeburner rejects invalid probability and count',()=>{
 const p={name:'x',count:1,low:.95,rep:5,time:2};
 assert.equal(bestAction([{...p,low:1.1},{...p,count:Infinity}]),null);
 assert.equal(bestAction([p]).name,'x');
});
test('Sleeve recovery does not mutate unknown or impossible stats',()=>{
 assert.equal(validSleeve({shock:0,sync:100}),true);
 assert.deepEqual(recoveryPlan([{shock:NaN,sync:100},{shock:0,sync:101},{shock:1,sync:100},{shock:0,sync:99}]),[{i:2,task:'shock'},{i:3,task:'sync'}]);
});
test('Stanek charging stops after lock appears during an awaited charge',async()=>{
 const f=[{id:1,x:0,y:0,rotation:0,numCharge:0,highestCharge:0},{id:2,x:1,y:0,rotation:0,numCharge:1,highestCharge:1}];let allowed=true;const calls=[];
 const api={activeFragments:()=>f.map(x=>({...x})),chargeFragment:async(x)=>{calls.push(x);f[x].numCharge++;f[x].highestCharge=1;allowed=false;}};
 assert.equal(await chargeExisting(api,f,()=>allowed),1);
 assert.deepEqual(calls,[0]);assert.equal(f[1].numCharge,1);
});
test('Stanek skips fragments moved or replaced after snapshot',async()=>{
 const f=[{id:1,x:0,y:0,rotation:0,numCharge:0,highestCharge:0}];
 assert.equal(await chargeExisting({activeFragments:()=>[{...f[0],id:2}],chargeFragment:async()=>assert.fail('unexpected charge')},f),0);
});
