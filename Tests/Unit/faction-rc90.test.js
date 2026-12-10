import test from 'node:test';
import assert from 'node:assert/strict';
import {factionJoinOutcome} from '../../Core/Resources/faction-join.js';
import {startVerifiedFactionWork} from '../../Manager/Faction/faction-manager.js';
test('join success requires observed membership; contradictions stop',()=>{
 assert.equal(factionJoinOutcome(true,['CyberSec'],'CyberSec'),'confirmed');
 assert.equal(factionJoinOutcome(false,[],'CyberSec'),'rejected');
 for(const [ack,members] of [[true,[]],[false,['CyberSec']],[true,null],[true,Array(1)],[undefined,[]]])assert.equal(factionJoinOutcome(ack,members,'CyberSec'),'unknown');
});
test('confirmed work is tracked only after observing exact faction and type',()=>{
 let work=null,calls=0;
 const s={getCurrentWork:()=>work,getFactionWorkTypes:()=>['hacking','field'],workForFaction:(f,k)=>{calls++;work={type:'FACTION',factionName:f,factionWorkType:k};return true;}};
 assert.equal(startVerifiedFactionWork(s,'CyberSec',w=>w===null),'hacking');assert.equal(calls,1);
});
test('rejected unchanged work may try another type; ambiguous response cannot',()=>{
 let work=null,calls=0;
 const s={getCurrentWork:()=>work,getFactionWorkTypes:()=>['hacking','field'],workForFaction:(f,k)=>{calls++;if(k==='hacking')return false;work={type:'FACTION',factionName:f,factionWorkType:k};return true;}};
 assert.equal(startVerifiedFactionWork(s,'CyberSec',w=>w===null),'field');assert.equal(calls,2);
 work=null;calls=0;s.workForFaction=()=>{calls++;work={type:'FACTION',factionName:'other',factionWorkType:'hacking'};return false;};
 assert.throws(()=>startVerifiedFactionWork(s,'CyberSec',()=>true),/unverified/);assert.equal(calls,1);
});
test('closed admission and unverified true result never start fallback',()=>{
 let calls=0;const s={getCurrentWork:()=>null,getFactionWorkTypes:()=>['hacking','field'],workForFaction:()=>{calls++;return true;}};
 assert.equal(startVerifiedFactionWork(s,'CyberSec',()=>false),null);assert.equal(calls,0);
 assert.throws(()=>startVerifiedFactionWork(s,'CyberSec',()=>true),/unverified/);assert.equal(calls,1);
});
