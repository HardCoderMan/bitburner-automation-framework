import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VERSION} from '../../Core/Version/version.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('current README banner tracks runtime, package and manifest version',()=>{
 const banner=read('README.md').split('\n').find(line=>line.startsWith('**BAF by '));
 assert.ok(banner,'missing README release banner');
 assert.ok(banner.includes('v'+VERSION+' (release candidate)')||banner.includes('v'+VERSION+' (stable)'), 'README version banner is stale');
 assert.equal(JSON.parse(read('package.json')).version,VERSION);
 assert.equal(JSON.parse(read('manifest.json')).version,VERSION);
});

test('integrated acceptance runbook requires immutable SHA and preview',()=>{
 const runbook=read('Docs/RC74-ACCEPTANCE.md');
 for(const p of ['README.md','TEST-PLAN.md','ROADMAP.md'])assert.ok(read(p).includes('Docs/RC74-ACCEPTANCE.md'),p);
 assert.ok(runbook.includes('baf update --check --ref REVIEWED_SHA'));
 assert.ok(runbook.includes('baf update --ref REVIEWED_SHA'));
 assert.ok(runbook.includes('coherent=true'));
});
