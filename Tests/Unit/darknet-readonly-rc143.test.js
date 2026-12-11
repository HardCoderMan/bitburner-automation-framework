import test from 'node:test';
import assert from 'node:assert/strict';
import {darknetOwners} from '../../Manager/Darknet/darknet-manager.js';
const p=(pid,args,filename='Manager/Darknet/darknet-manager.js')=>({pid,args,filename});
test('valid read-only diagnostics do not claim exploration ownership',()=>{
 assert.deepEqual(darknetOwners([p(1,['--watch',2,3]),p(2,['--check']),p(3,['--hints']),p(4,[]),p(5,[],'unrelated.js')]).map(x=>x.pid),[1]);
});
test('mutating and malformed invocations remain conflicting',()=>{
 assert.deepEqual(darknetOwners([p(1,['--explore',2]),p(2,['--service',2]),p(3,['--collect']),p(4,['--check','bad']),p(5,null),p(6,['--hints'],'/Manager/Darknet/darknet-manager.js')]).map(x=>x.pid),[1,2,3,4,5]);
});
