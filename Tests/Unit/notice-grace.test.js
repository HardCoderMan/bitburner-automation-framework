import test from 'node:test';
import assert from 'node:assert/strict';
import {graceDecision,NOTICE_GRACE_MS} from '../../Core/Resources/notice-grace.js';
test('automatic buyer gets a bounded grace before a manual notice',()=>{
 const a=graceDecision({status:'missing'},'32',true,1000);
 assert.deepEqual(a,{defer:true,next:{id:'32',since:1000}});
 const record={status:'active',data:a.next};
 assert.equal(graceDecision(record,'32',true,1000+NOTICE_GRACE_MS-1).defer,true);
 assert.equal(graceDecision(record,'32',true,1000+NOTICE_GRACE_MS).defer,false);
 assert.equal(graceDecision(record,'64',true,200000).defer,true);
});
test('manual path remains immediate and unaffordable opportunities reset grace',()=>{
 const record={status:'active',data:{id:'HTTPWorm.exe',since:1000}};
 assert.equal(graceDecision(record,'HTTPWorm.exe',false,1001).defer,false);
 assert.deepEqual(graceDecision(record,null,false,1001).next,{id:null,since:1001});
 assert.equal(graceDecision({status:'invalid'},'32',true,1001).defer,true);
});
