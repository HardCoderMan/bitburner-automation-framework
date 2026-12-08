import test from 'node:test';
import assert from 'node:assert/strict';
import {exerciseContracts,main} from '../Live/contract-acceptance.js';
import {SUPPORTED_TYPES} from '../../Manager/Contract/contract-solver.js';
function fixture(){
 const files=new Set(['real.cct']),calls=[];
 const ns={ls:()=>[...files],fileExists:f=>files.has(f),codingcontract:{
 getContractTypes:()=>[...SUPPORTED_TYPES],createDummyContract:t=>{const f='dummy-'+SUPPORTED_TYPES.indexOf(t)+'.cct';files.add(f);calls.push(['create',t]);return f;},
 getContractType:f=>SUPPORTED_TYPES[Number(f.slice(6,-4))],
 getData:f=>{if(f==='dummy-0.cct')return 'AAA';throw Error('fixture only supplies first type');},
 attempt:(answer,f)=>{assert.equal(answer,'3A');assert.equal(f,'dummy-0.cct');files.delete(f);calls.push(['attempt',f]);return 'No reward for this contract';}
 }};
 return {ns,files,calls};
}
test('live contract harness only submits answers to newly created verified dummy files',()=>{
 const {ns,files,calls}=fixture(),rows=exerciseContracts(ns);
 assert.equal(rows.length,30);assert.equal(rows[0].status,'PASS');assert.equal(rows[1].status,'FAIL');assert.ok(files.has('real.cct'));
 assert.deepEqual(calls.filter(x=>x[0]==='attempt'),[['attempt','dummy-0.cct']]);
});
test('catalog mismatch blocks creation entirely',()=>{
 const {ns,calls}=fixture();ns.codingcontract.getContractTypes=()=>['unknown'];assert.throws(()=>exerciseContracts(ns),/catalog differs/);assert.deepEqual(calls,[]);
});
test('existing filename returned by generator is never submitted',()=>{
 const {ns,calls}=fixture();ns.codingcontract.createDummyContract=()=> 'real.cct';
 assert.equal(exerciseContracts(ns).every(r=>r.status==='FAIL'),true);assert.deepEqual(calls,[]);
});
test('dummy success requires exact no-reward result and disappearance',()=>{
 const {ns}=fixture();ns.codingcontract.attempt=()=> 'No reward for this contract';assert.equal(exerciseContracts(ns)[0].status,'FAIL');
});
test('test-save confirmation and no active Supervisor required',async()=>{
 let lines=[];const ns={getHostname:()=> 'home',args:[],tprint:x=>lines.push(x),get codingcontract(){assert.fail('must not access API');}};
 await main(ns);assert.match(lines[0],/Test only/);
 ns.args=['--confirm-test-save'];ns.pid=1;ns.ps=()=>[{pid:2,filename:'Core/Supervisor/supervisor.js'}];await main(ns);assert.match(lines[1],/BLOCKED/);
});
