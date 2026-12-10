import test from 'node:test';
import assert from 'node:assert/strict';
import {previewFactionPriority} from '../../Manager/Faction/faction-manager.js';
const rows=[{name:'A',faction:'CyberSec',price:10,rep:9,required:10,prereqs:[]},{name:'B',faction:'NiteSec',price:20,rep:1,required:10,prereqs:[]}];
const work={type:'FACTION',factionName:'CyberSec',factionWorkType:'hacking'};
test('temporary preference selects cross-faction goal and does not retain lower priority work',()=>{
 const result=previewFactionPriority(rows,[],100,'B',work);
 assert.equal(result.baseline.name,'A');assert.equal(result.selected.name,'B');assert.equal(result.rank,0);assert.equal(result.retain,false);
});
test('unaffordable or unknown preference does not displace an affordable target',()=>{
 for(const [cash,name] of [[15,'B'],[100,'unknown']]){
  const result=previewFactionPriority(rows,[],cash,name,work);
  assert.equal(result.selected.name,'A');assert.equal(result.rank,null);assert.equal(result.retain,true);
 }
});
