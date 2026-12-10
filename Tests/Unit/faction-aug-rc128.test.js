import test from 'node:test';
import assert from 'node:assert/strict';
import {eligible} from '../../Manager/Augmentation/augmentation-policy.js';
const offer=(name,price,prereqs=[],rep=100)=>({name,price,prereqs,rep,required:100,faction:'CyberSec'});
test('reachable multi-stage prerequisite outranks unrelated purchase',()=>{
 const rows=[offer('A',10),offer('B',20,['A']),offer('C',100,['B']),offer('D',50)];
 assert.equal(eligible(rows,[],100)[0].name,'A');
 assert.equal(eligible(rows,['A'],100)[0].name,'B');
});
test('missing or reputation-locked dependencies do not inflate priority',()=>{
 for(const dep of [[],[offer('Missing',1,[],0)],[offer('Missing',101)]]){
  const rows=[offer('A',10),offer('B',100,['A','Missing']),offer('D',50),...dep];
  assert.equal(eligible(rows,[],100)[0].name,'D');
 }
});
test('cycles without reachable seed cannot inflate an eligible prerequisite',()=>{
 const rows=[offer('A',10),offer('B',100,['A','C']),offer('C',90,['B']),offer('D',50)];
 assert.deepEqual(eligible(rows,[],100).map(r=>r.name),['D','A']);
});
test('duplicate faction offers and owned prerequisites retain valid ordering',()=>{
 const rows=[offer('A',10),{...offer('A',10),faction:'NiteSec',rep:200},offer('B',100,['A','Owned']),offer('D',50)];
 const result=eligible(rows,['Owned'],100);
 assert.equal(result[0].name,'A');assert.equal(result[0].faction,'NiteSec');
 assert.equal(result.filter(r=>r.name==='A').length,1);
});
