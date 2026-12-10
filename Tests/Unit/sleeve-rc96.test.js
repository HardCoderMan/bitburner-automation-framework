import test from 'node:test';
import assert from 'node:assert/strict';
import {sleeveAugOutcome,reconcileRecovery,assignIdleFaction} from '../../Manager/Sleeve/sleeve-manager.js';
test('augmentation acknowledgement requires exact observed installed inventory',()=>{
 assert.equal(sleeveAugOutcome(['old'],['old','new'],'new',true),'confirmed');
 assert.equal(sleeveAugOutcome(['old'],['old'],'new',false),'rejected');
 for(const [a,b,ack] of [[['old'],['new'],true],[[],['new'],false],[[],[],true],[[],['new','new'],true]])assert.equal(sleeveAugOutcome(a,b,'new',ack),'unknown');
});
test('recovery stops on unverified outcome without assigning next sleeve',()=>{
 let calls=0;const sleeves=[{shock:10,sync:100},{shock:20,sync:100}],api={getSleeve:i=>sleeves[i],getTask:()=>null,setToShockRecovery:()=>{calls++;return true;}};
 assert.deepEqual(reconcileRecovery(api,sleeves),{started:0,continuing:0,rejected:1});assert.equal(calls,1);
});
test('closed admission prevents recovery and idle faction mutation',()=>{
 const bad={shock:10,sync:100},healthy={shock:0,sync:100},api={getSleeve:()=>bad,getTask:()=>null,setToShockRecovery:()=>assert.fail('blocked'),setToFactionWork:()=>assert.fail('blocked')};
 assert.deepEqual(reconcileRecovery(api,[bad],()=>false),{started:0,continuing:0,rejected:0});
 assert.equal(assignIdleFaction(api,[healthy],['A'],'A','hacking',()=>false),false);
});
