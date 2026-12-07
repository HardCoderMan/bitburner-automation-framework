import test from 'node:test';
import assert from 'node:assert/strict';
import {retryRows} from '../../Core/Diagnostics/health.js';
test('retry diagnostics expose remaining delay and recorded attempts',()=>{assert.deepEqual(retryRows({status:'active',data:{batch:{count:2,since:100,next:30100}}},1000),{status:'active',rows:[{id:'batch',attempts:2,remainingMs:29100}]});});
test('retry diagnostics distinguish missing, expired and malformed state',()=>{assert.equal(retryRows({status:'missing'},1000).status,'missing');assert.equal(retryRows({status:'active',data:{batch:{count:1,since:0,next:500}}},1000).rows[0].remainingMs,0);assert.equal(retryRows({status:'active',data:{batch:{count:0,since:0,next:500}}},1000).status,'invalid');assert.equal(retryRows({status:'unknown'},1000).status,'invalid');});
