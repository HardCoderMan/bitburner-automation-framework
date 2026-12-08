import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateHomeUpgrade,homeUpgradeOpportunity,growthFraction} from '../../Core/Resources/growth-policy.js';
import {noticeDue} from '../../Manager/Home/home-growth.js';
import {profileFor} from '../../Core/Supervisor/system.js';
import {MODULES} from '../../Core/Registry/modules.js';
test('standard-node home price, reserve and unknown or capped targets',()=>{
 const price=32*32000*1.58**5;
 assert.equal(estimateHomeUpgrade(32,1),price);
 assert.equal(estimateHomeUpgrade(32,3),price*1.5);
 assert.equal(estimateHomeUpgrade(32,9),price*5);
 assert.equal(estimateHomeUpgrade(32,12),null);
 assert.equal(estimateHomeUpgrade(128,1),null);
 assert.equal(homeUpgradeOpportunity(32,price,100,1).affordable,false);
 assert.equal(homeUpgradeOpportunity(32,price+100,100,1).affordable,true);
});
test('notification is once per observed RAM level, invalid state fails closed',()=>{
 assert.equal(noticeDue({status:'missing'},32),true);
 assert.equal(noticeDue({status:'active',data:{ram:32}},32),false);
 assert.equal(noticeDue({status:'active',data:{ram:32}},64),true);
 assert.equal(noticeDue({status:'invalid'},32),false);
});
test('managed growth is explicitly opted in and uses periodic passes',()=>{
 const off=profileFor([]).enabled,on=profileFor(['--invest']).enabled;
 for(const id of ['hacknet','hacknet-seed','cloud','cloud-seed','home-auto-ram']){assert.equal(off[id],false);assert.equal(on[id],true);assert.equal(MODULES.find(m=>m.id===id).kind,'periodic');}
 assert.equal(on['home-growth'],true);assert.equal(on.programs,true);assert.equal(off.programs,false);assert.equal(on.backdoor,false);assert.equal(on.stock,false);assert.equal(on['aug-reset'],false);
 assert.ok(growthFraction(32,'cloud')>growthFraction(512,'cloud'));
});
