import test from 'node:test';
import assert from 'node:assert/strict';
import {programAttemptOwnership,programAttemptSummary} from '../../Core/UI/presentation.js';
const record={status:'active',data:{id:'Formulas.exe',ok:false,reason:'budget: need $5000000000; available $92310000',at:123}};
const format=String;
test('external acquisition replaces historical budget warning without claiming a purchase',()=>{
 const ns={fileExists:(name,host)=>name==='Formulas.exe'&&host==='home'};
 const owned=programAttemptOwnership(ns,record);
 assert.equal(owned,true);
 assert.deepEqual(programAttemptSummary(record,format,owned),{id:'Formulas.exe',at:null,status:'OWNED',detail:'Current ownership verified; no purchase needed'});
 assert.equal(record.data.ok,false);
});
test('missing or unreadable ownership preserves historical attempt, not invented ownership',()=>{
 assert.equal(programAttemptOwnership({fileExists:()=>false},record),false);
 assert.equal(programAttemptOwnership({fileExists:()=>{throw Error('unavailable');}},record),null);
 for(const owned of [false,null])assert.equal(programAttemptSummary(record,format,owned).status,'WAITING BUDGET');
 assert.equal(programAttemptOwnership({}, {status:'stale',data:record.data}),null);
 assert.equal(programAttemptSummary({status:'stale',data:record.data},format,true),null);
});
test('TOR uses router ownership and lost program does not show current success',()=>{
 const tor={...record,data:{...record.data,id:'TOR'}};
 assert.equal(programAttemptOwnership({hasTorRouter:()=>true},tor),true);
 const purchased={...record,data:{...record.data,ok:true,reason:'purchased'}};
 assert.equal(programAttemptSummary(purchased,format,false).status,'NOT OWNED');
 assert.equal(programAttemptSummary(purchased,format,null).status,'PURCHASED');
});
