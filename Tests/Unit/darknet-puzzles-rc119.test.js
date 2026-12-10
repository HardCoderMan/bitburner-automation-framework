import test from 'node:test';
import assert from 'node:assert/strict';
import {puzzleAnswer,explore} from '../../Worker/Darknet/explorer.js';

const details=(modelId,passwordHint,data,answer,passwordFormat='numeric')=>({modelId,passwordHint,data,passwordLength:answer.length,passwordFormat});
const examples=[
 [details('DeskMemo_3.1','The PIN is 42','','42'),'42'],
 [details('CloudBlare(tm)','Type the numbers to prove you are human','1/╬2#3','123'),'123'],
 [details('110100100','beep boop','01000001 00110001','A1','alphanumeric'),'A1'],
 [details('BellaCuore',"The password is the value of the number 'XLII'",'XLII','42'),'42'],
 [details('BellaCuore',"The password is the value of the number 'nulla'",'nulla','0'),'0'],
 [details('PrimeTime 2','The password is the largest prime factor of 385','385','11'),'11'],
 [details('OctantVoxel','the password is the base 16 number 2A in base 10','16,2A','42'),'42']
];
test('game generator puzzle models resolve deterministic values',()=>{
 for(const [d,answer] of examples)assert.equal(puzzleAnswer(d),answer,d.modelId);
 assert.equal(puzzleAnswer({passwordLength:0}),'');
});
test('ambiguous, malformed, noncanonical and out-of-bounds clues are not guessed',()=>{
 const bad=[
 details('unknown','The PIN is 42','','42'),
 details('DeskMemo_3.1','The PIN is 42','','123'),
 details('CloudBlare(tm)','Type the numbers to prove you are human','1a2','12'),
 details('110100100','beep boop','01000001 00110001','A1','numeric'),
 details('BellaCuore',"The password is between 'I' and 'X'",'I,X','3'),
 details('BellaCuore',"The password is the value of the number 'IIII'",'IIII','4'),
 details('PrimeTime 2','The password is the largest prime factor of 1','1','1'),
 details('PrimeTime 2','The password is the largest prime factor of 9999999999999999','9999999999999999','9'),
 details('OctantVoxel','the password is the base 2 number 22 in base 10','2,22','6'),
 details('OctantVoxel','the password is the base 2.5 number 11 in base 10','2.5,11','4'),
 ];
 for(const d of bad)assert.equal(puzzleAnswer(d),null,d.modelId);
});
test('exploration submits one game puzzle answer and does not expose it in logs',async()=>{
 const calls=[],notes=[],logs=[];let session=false;
 const d=details('DeskMemo_3.1','The PIN is 987','','987');
 const ns={getHostname:()=> 'home',pid:42,dnet:{isDarknetServer:()=>false,probe:()=>['puzzle'],getServerDetails:()=>({...d,isConnectedToCurrentServer:true,isOnline:true,hasSession:session}),authenticate:async(h,p)=>{calls.push([h,p]);session=true;return {success:true};}},scp:async()=>true,exec:()=>77,isRunning:()=>false};
 await explore(ns,{depth:1},s=>logs.push(s),()=>true,{note:(h,r)=>notes.push([h,r])});
 assert.deepEqual(calls,[['puzzle','987']]);assert.deepEqual(notes,[['puzzle','launched']]);assert.equal(logs.some(s=>s.includes('987')),false);
});
test('unsupported clue does not authenticate or deploy',async()=>{
 let attempts=0;const notes=[];
 const ns={getHostname:()=> 'home',pid:42,dnet:{isDarknetServer:()=>false,probe:()=>['unknown'],getServerDetails:()=>({modelId:'unknown',passwordLength:2,isConnectedToCurrentServer:true,isOnline:true,hasSession:false}),authenticate:async()=>{attempts++;return {success:false};}}};
 await explore(ns,{depth:1},()=>{},()=>true,{note:(h,r)=>notes.push([h,r])});
 assert.equal(attempts,0);assert.deepEqual(notes,[['unknown','unsupported']]);
});
