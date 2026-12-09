import test from 'node:test';
import assert from 'node:assert/strict';
import {portNoticeChanged} from '../../Manager/Programs/program-manager.js';
test('budget fluctuations alone do not repeat scheduled terminal notices',()=>{
 const record={status:'active',data:{id:'SQLInject.exe',ok:false,reason:'budget: need $250000000; available $26045808'}};
 assert.equal(portNoticeChanged(record,'SQLInject.exe','budget: need $250000000; available $29523805'),false);
 assert.equal(portNoticeChanged(record,'SQLInject.exe','API rejected'),true);
 assert.equal(portNoticeChanged(record,'HTTPWorm.exe','budget: need $30000000'),true);
 assert.equal(portNoticeChanged({status:'stale'},'SQLInject.exe','budget: need $250000000'),true);
 assert.equal(portNoticeChanged({status:'active',data:{...record.data,ok:true}},'SQLInject.exe',record.data.reason),true);
});
