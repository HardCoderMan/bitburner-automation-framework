import test from 'node:test';
import assert from 'node:assert/strict';
import {graphSummary} from '../../Manager/Darknet/darknet-manager.js';
const data={at:100,hosts:4,round:5,status:'complete'};
test('bounded graph summary exposes only validated count, age source and rotation',()=>{
 assert.deepEqual(graphSummary({status:'active',data:{...data,ignored:'private'}},101),{status:'complete',at:100,hosts:4,round:5});
 assert.deepEqual(graphSummary({status:'active',data:{...data,status:'incomplete'}},101),{...data,status:'incomplete'});
});
test('stale, missing and invalid graph summaries never imply coverage',()=>{
 for(const status of ['stale','missing'])assert.deepEqual(graphSummary({status},101),{status});
 for(const d of [{...data,hosts:257},{...data,at:102},{...data,round:1001},{...data,status:'pending'}])assert.deepEqual(graphSummary({status:'active',data:d},101),{status:'unknown'});
});
