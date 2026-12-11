import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameNoteBank,gameNoteClues,graphSeed,graphNoteResult,GAME_NOTE_TTL} from '../../Worker/Darknet/explorer.js';
const details={passwordLength:3,passwordFormat:'alphabetic'};
test('only named game clues transfer, deduplicate and survive checkpoint roundtrip',()=>{
 let now=1000;const bank=createGameNoteBank({status:'missing'},()=>now);
 const clues=gameNoteClues([{name:'secrets.data.txt',text:'Server: puzzle Password: "abc"'},{name:'key.data.txt',text:'Remember this password: xyz'}]);
 assert.equal(bank.observe(clues.named),true);
 assert.equal(bank.candidate('puzzle',details),'abc');
 assert.equal(bank.candidate('other',details),null);
 const packet=graphSeed(JSON.stringify({hosts:['home','puzzle'],notes:bank.snapshot()}));
 const restored=createGameNoteBank({status:'active',data:packet.notes},()=>now);
 assert.equal(restored.candidate('puzzle',details),'abc');
 assert.equal(restored.merge(graphNoteResult(JSON.stringify({notes:bank.snapshot()}))),true);
 assert.equal(restored.snapshot().length,1);
 now+=GAME_NOTE_TTL;assert.equal(restored.candidate('puzzle',details),null);
});
test('conflicts and malformed or future records fail safely',()=>{
 const bank=createGameNoteBank({status:'missing'},()=>100);
 bank.observe([{host:'puzzle',word:'abc'},{host:'puzzle',word:'xyz'}]);
 assert.equal(bank.candidate('puzzle',details),null);
 assert.equal(bank.merge([{host:'puzzle',word:'zzz',at:101}]),false);
 assert.equal(graphSeed(JSON.stringify({hosts:['home'],notes:[{host:'bad host',word:'x',at:0}]})),null);
 assert.equal(graphNoteResult('{"notes":"bad"}'),null);
 assert.deepEqual(graphSeed('["home"]'),{hosts:['home'],notes:[]});
});
test('old reset records do not seed new note bank',()=>{
 assert.deepEqual(createGameNoteBank({status:'stale',data:[{host:'puzzle',word:'abc',at:0}]},()=>100).snapshot(),[]);
 assert.throws(()=>createGameNoteBank({status:'invalid'},()=>100));
});
