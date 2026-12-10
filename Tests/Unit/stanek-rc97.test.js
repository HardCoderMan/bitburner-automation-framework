import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutIdentity,verifiedPlacement,fillGift,placeEmptyGift} from '../../Manager/Stanek/stanek-manager.js';
const old={id:1,x:0,y:0,rotation:0},added={id:2,x:1,y:0,rotation:0};
test('placement requires exact layout delta and preserves original identities',()=>{
 assert.equal(verifiedPlacement([old],[old,added],added,true),'confirmed');
 assert.equal(verifiedPlacement([old],[old],added,false),'rejected');
 assert.equal(verifiedPlacement([old],[added],added,true),'unknown');
 assert.equal(verifiedPlacement([old],[old],added,true),'unknown');
 assert.equal(layoutIdentity([old,{...added,x:0}]),null);
});
test('fill preserves old fragments and rechecks permission',()=>{
 let rows=[old],calls=0;
 const api={activeFragments:()=>rows.map(x=>({...x})),giftWidth:()=>2,giftHeight:()=>1,fragmentDefinitions:()=>[{id:2,power:1,shape:[[true]]}],canPlaceFragment:x=>x===1,placeFragment:(x,y,rotation,id)=>{calls++;rows.push({x,y,rotation,id});return true;}};
 assert.equal(placeEmptyGift(api),0);assert.equal(fillGift(api,()=>false),0);
 assert.equal(fillGift(api),1);assert.equal(calls,1);assert.deepEqual(layoutIdentity(rows),layoutIdentity([old,added]));
});
test('unverified placement acknowledgement aborts further mutations',()=>{
 let calls=0;const api={activeFragments:()=>[],giftWidth:()=>2,giftHeight:()=>1,fragmentDefinitions:()=>[{id:2,power:1,shape:[[true]]}],canPlaceFragment:()=>true,placeFragment:()=>{calls++;return true;}};
 assert.throws(()=>placeEmptyGift(api),/unverified/);assert.equal(calls,1);
});
