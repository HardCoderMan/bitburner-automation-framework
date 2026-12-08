import test from 'node:test';
import assert from 'node:assert/strict';
import {nextPortStep,programEarmark,portNotice,PORT_PROGRAMS} from '../../Core/Resources/program-priority.js';
test('TOR and first tool precede cloud investment; created files advance progression',()=>{
 const a=nextPortStep(false,[]);assert.equal(a.id,'TOR');assert.equal(programEarmark(a,1e6),700000);assert.equal(programEarmark(a,100000),100000);
 const b=nextPortStep(true,[]);assert.equal(b.id,'BruteSSH.exe');assert.equal(programEarmark(b,1e6),500000);
 const f=nextPortStep(true,['BruteSSH.exe']);assert.equal(f.id,'FTPCrack.exe');assert.equal(programEarmark(f,1e6),0);assert.equal(programEarmark(f,2e6),1500000);
 assert.equal(nextPortStep(false,PORT_PROGRAMS.map(p=>p.id)),null);
});
test('manual advice distinguishes affordable purchase and free creation',()=>{
 const a=nextPortStep(false,[]);assert.equal(portNotice(a,199999,49),null);assert.equal(portNotice(a,199999,50).mode,'create');assert.equal(portNotice(a,200000,1).id,'TOR');
 const b=nextPortStep(true,['BruteSSH.exe']);assert.equal(portNotice(b,0,100).id,'FTPCrack.exe');assert.equal(portNotice(b,1500000,1).mode,'buy');
});
