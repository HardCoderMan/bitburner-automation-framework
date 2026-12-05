import test from 'node:test';
import assert from 'node:assert/strict';
import {rollback,listJournals} from '../../Tools/Rollback/rollback.js';
const a='/Core/Test/a.js', b='/Core/Test/b.js', j='/BAF/update-journal-100-7.txt';
function mock(status='committed'){
 const files=new Map([[a,'new'],[b,'added'],[j,JSON.stringify({schema:1,status,entries:[{path:a,before:'old',after:'new'},{path:b,before:null,after:'added'}]})]]);
 return {files,ls:()=>[...files.keys()],scan:()=>[],ps:()=>[],fileExists:p=>files.has(p),read:p=>files.get(p)??'',write:async(p,t)=>files.set(p,t),rm:p=>files.delete(p)};
}
test('default check does not modify files',async()=>{const n=mock(),before=[...n.files];assert.equal((await rollback(n)).status,'check');assert.deepEqual([...n.files],before);});
test('restore old and remove added file',async()=>{const n=mock();assert.equal((await rollback(n,{apply:true})).status,'restored');assert.equal(n.read(a),'old');assert.equal(n.fileExists(b),false);assert.equal(JSON.parse(n.read(j)).status,'restored');});
test('restored journals skipped',async()=>{assert.equal((await rollback(mock('restored'))).status,'none');});
test('manual edits block all changes',async()=>{const n=mock();n.files.set(a,'custom');await assert.rejects(rollback(n,{apply:true}),/Unexpected/);assert.equal(n.read(b),'added');});
test('running BAF blocks rollback',async()=>{const n=mock();n.ps=()=>[{filename:a}];await assert.rejects(rollback(n,{apply:true}),/Stop BAF/);});
test('pending partial rollback resumes',async()=>{const n=mock('pending');n.files.delete(b);await rollback(n,{apply:true});assert.equal(n.read(a),'old');});
test('latest journal selected',()=>{const n=mock();n.files.set('/BAF/update-journal-200-1.txt',n.read(j));assert.equal(listJournals(n)[0].time,200);});
test('invalid path rejected',async()=>{const n=mock();const x=JSON.parse(n.read(j));x.entries[0].path='/Core/../startup.js';n.files.set(j,JSON.stringify(x));await assert.rejects(rollback(n,{apply:true}),/Invalid/);});
test('failed restore retains pending journal',async()=>{const n=mock();const write=n.write;n.write=async(p,t)=>{if(p===a)throw Error('failure');return write(p,t);};await assert.rejects(rollback(n,{apply:true}),/failure/);assert.equal(JSON.parse(n.read(j)).status,'pending');n.write=write;await rollback(n,{apply:true});assert.equal(n.read(a),'old');});
