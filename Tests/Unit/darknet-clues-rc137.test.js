import test from 'node:test';
import assert from 'node:assert/strict';
import {gameNoteClues,gameClueCandidate,readGameClues} from '../../Worker/Darknet/explorer.js';
const file=(name,text)=>({name,text});
const d={modelId:'Pr0verFl0',passwordFormat:'numeric',passwordLength:4};
test('game-generated clue formats are collected, deduplicated and scoped to local game files',()=>{
 const c=gameNoteClues([file('secrets.data.txt','Server: example-node Password: "2468"'),file('password.data.txt','Remember this password: 1357'),file('key.data.txt','Some common passwords include 1234, 4321, 1234'),file('private.txt','Remember this password: 9999'),file('notes.data.txt','Remember this password: 1111'),file('login.data.txt','Server: other-node Password: "5678"')]);
 assert.deepEqual(c.named,[{host:'example-node',word:'2468'},{host:'other-node',word:'5678'}]);
 assert.deepEqual(c.nearby,['1357']);
 assert.deepEqual(c.common,['1234','4321']);
 assert.equal(gameClueCandidate(c,'example-node',d), '2468');
 assert.equal(gameClueCandidate(c,'unrelated-node',d), '1357');
 assert.equal(gameClueCandidate(c,'example-node',{...d,passwordLength:7}),null);
});
test('common game clues are used only for TopPass and bounded rotation',()=>{
 const c=gameNoteClues([file('password.data.txt','Some common passwords include 1234, 4321')]);
 assert.equal(gameClueCandidate(c,'example-node',d),null);
 assert.equal(gameClueCandidate(c,'example-node',{...d,modelId:'TopPass'},0),'1234');
 assert.equal(gameClueCandidate(c,'example-node',{...d,modelId:'TopPass'},1),'4321');
 assert.equal(gameClueCandidate(c,'example-node',{...d,modelId:'TopPass'},2),'1234');
});
test('only local game Darknet sources are read; normal Home files are excluded',()=>{
 const ns={dnet:{isDarknetServer:h=>h==='darkweb'},ls:()=>['secrets.data.txt','private.txt'],read:n=>{assert.equal(n,'secrets.data.txt');return 'Remember this password: 2468';}};
 assert.deepEqual(readGameClues(ns,'home'),{named:[],nearby:[],common:[]});
 assert.deepEqual(readGameClues(ns,'darkweb').nearby,['2468']);
});
