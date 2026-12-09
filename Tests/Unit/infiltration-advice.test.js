import test from 'node:test';
import assert from 'node:assert/strict';
import {infiltrationRows,rankInfiltration,infiltrationFrontier} from '../../Manager/Infiltration/infiltration-manager.js';
const row=(name,difficulty,levels,cash,rep=cash)=>({name,city:'Sector-12',difficulty,levels,cash,rep,eligible:true});
test('infiltration rejects malformed and repeated locations without discarding valid ones',()=>{
 const api={getInfiltration:()=>({difficulty:.5,maxClearanceLevel:3,reward:{sellCash:100,tradeRep:10}})};
 const result=infiltrationRows(api,[{name:'A',city:'Sector-12'},null,{name:'A',city:'Sector-12'},{name:'B'}]);
 assert.equal(result.rows.length,1);assert.equal(result.errors.length,3);
 assert.equal(infiltrationRows(api,null).rows.length,0);
});
test('ranking rejects unknown, impossible or malformed reward/difficulty records',()=>{
 const a=row('A',.5,2,100),rows=[a,{...a,name:'B',cash:NaN},{...a,name:'C',difficulty:-1},{...a,name:'D',levels:1.5},{...a,name:'E',eligible:'true'},null];
 assert.deepEqual(rankInfiltration(rows,'cash',1),[a]);
});
test('frontier retains meaningful reward and difficulty tradeoffs and excludes dominated choices',()=>{
 const a=row('A',.5,2,100),b=row('B',.7,3,90),c=row('C',.8,4,500),d=row('D',.3,2,50),e=row('E',2,1,1000);
 assert.deepEqual(infiltrationFrontier([a,b,c,d,e],'cash',1).map(r=>r.name),['C','A','D']);
 assert.deepEqual(infiltrationFrontier([a,b],'unknown',1),[]);
});
