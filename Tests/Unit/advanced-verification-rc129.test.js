import test from 'node:test';
import assert from 'node:assert/strict';
import {maintainOffices} from '../../Manager/Corporation/office-care.js';
import {unchangedAscension} from '../../Manager/Gang/gang-manager.js';
import {assignIdleFaction} from '../../Manager/Sleeve/sleeve-manager.js';
import {chargeExisting} from '../../Manager/Stanek/stanek-manager.js';

test('corporation party uses refreshed employee count and morale',()=>{
 let reads=0;const costs=[];
 const c={getDivision:()=>({cities:['Aevum']}),getOffice:()=>({numEmployees:++reads===1?2:3,avgEnergy:50,avgMorale:50}),getCorporation:()=>({funds:1e12}),buyTea:()=>true,throwParty:()=>1};
 const budget={spend:(cost,fn)=>{costs.push(cost);return Boolean(fn());}};
 assert.equal(maintainOffices(c,{divisions:['A']},{info:()=>{}},budget,()=>true,()=>''),2);
 assert.deepEqual(costs,[1000000,300000]);
});
test('rejected gang ascension must preserve every relevant multiplier',()=>{
 const before={name:'A',str_asc_mult:2,def_asc_mult:2,dex_asc_mult:2,agi_asc_mult:2,hack_asc_mult:2};
 assert.equal(unchangedAscension(before,{...before},false),true);
 assert.equal(unchangedAscension(before,{...before,str_asc_mult:3},false),false);
 assert.equal(unchangedAscension(before,{...before,hack_asc_mult:NaN},true),false);
});
test('sleeve faction work verifies exact observed task and rejects ambiguity',()=>{
 const sleeve={shock:0,sync:100};let task=null;
 const api={getSleeve:()=>sleeve,getTask:()=>task,setToFactionWork:()=>{task={type:'FACTION',factionName:'CyberSec',factionWorkType:'field'};return true;}};
 assert.throws(()=>assignIdleFaction(api,[sleeve],['CyberSec'],'CyberSec','hacking'),/unverified/);
 task=null;assert.equal(assignIdleFaction(api,[sleeve],['CyberSec'],'CyberSec','field'),true);
});
test('Stanek charge stops when another fragment changes during the awaited charge',async()=>{
 const f={id:1,x:0,y:0,rotation:0,numCharge:0,highestCharge:1},g={...f,id:2,x:1};
 let rows=[f,g],calls=0;const notes=[];
 const api={activeFragments:()=>rows,chargeFragment:async()=>{calls++;rows=[{...f,numCharge:1},{...g,rotation:1}];}};
 assert.equal(await chargeExisting(api,[f,g],()=>true,x=>notes.push(x)),0);
 assert.equal(calls,1);assert.match(notes[0],/layout changed/);
});
