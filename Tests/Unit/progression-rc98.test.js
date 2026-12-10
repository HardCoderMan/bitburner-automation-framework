import test from 'node:test';
import assert from 'node:assert/strict';
import {progressionSnapshot,sameProgressionSnapshot,transitionHomeCheck,main} from '../../Manager/Progression/progression.js';
const epoch={currentNode:4,lastNodeReset:100,lastAugReset:200,ownedSF:new Map([[4,1],[1,1]])};
test('progression identity includes reset epoch and sorted verified inventory',()=>{
 const a=progressionSnapshot(epoch);
 assert.equal(sameProgressionSnapshot(a,progressionSnapshot({...epoch,ownedSF:new Map([[1,1],[4,1]])})),true);
 assert.equal(sameProgressionSnapshot(a,progressionSnapshot({...epoch,lastAugReset:201})),false);
 assert.equal(sameProgressionSnapshot(a,progressionSnapshot({...epoch,ownedSF:new Map([[4,2],[1,1]])})),false);
 assert.equal(progressionSnapshot({...epoch,lastNodeReset:undefined}),null);
});
test('Home transition checklist is conservative on active processes and locks',()=>{
 const own={pid:1,filename:'Manager/Progression/progression.js'};
 assert.equal(transitionHomeCheck([own],[false,false,false],1).status,'clear');
 assert.equal(transitionHomeCheck([own,{pid:2,filename:'/Tools/Updater/updater.js'}],[false,false,false],1).status,'blocked');
 assert.equal(transitionHomeCheck([own],[false,true,false],1).status,'blocked');
 assert.equal(transitionHomeCheck([own,{pid:1,filename:'x.js'}],[false,false,false],1).status,'unknown');
 assert.equal(transitionHomeCheck([own],[false,null,false],1).status,'unknown');
});
test('changing reset epoch suppresses progression advice without mutation',async()=>{
 let calls=0;const lines=[];
 const ns={args:[],tprint:s=>lines.push(s),getResetInfo:()=>({...epoch,lastAugReset:200+(calls++)}),serverExists:()=>false,getHackingLevel:()=>10,fileExists:()=>false};
 await main(ns);
 assert.ok(lines.some(l=>l.includes('changed during inspection')));
 assert.ok(!lines.some(l=>l.includes('After completing current run')));
});
