import test from 'node:test';
import assert from 'node:assert/strict';
import {labView,labStep,playLabyrinth,gamePacketClue,playSpecialGamePuzzle,specialGamePlan,gameArithmetic,puzzleAnswer} from '../../Worker/Darknet/explorer.js';
const d=(modelId,passwordHint,passwordLength,passwordFormat='numeric')=>({modelId,passwordHint,passwordLength,passwordFormat,data:'',isConnectedToCurrentServer:true});
test('maze uses exact local geometry and backtracks',()=>{
 const v=labView('███\n @ \n███',[3,1]);
 assert.deepEqual(labStep(v,new Set(['3,1','5,1']),[[1,1]]),{name:'west',coords:[1,1],back:false});
 assert.deepEqual(labStep(v,new Set(['3,1','5,1','1,1']),[[1,1]]),{name:'west',coords:[1,1],back:true});
 assert.equal(labView('bad',[3,1]),null);
});
test('maze verifies moves and session in a game-only fixture',async()=>{
 const info={...d('(The Labyrinth)','maze',4),depth:8};let calls=[],session=false;
 const ns={getHostname:()=> 'game-start',dnet:{isDarknetServer:()=>true,getServerDetails:()=>({...info,hasSession:session}),labreport:async()=>({success:true,coords:[1,1],north:false,east:true,south:false,west:false}),authenticate:async(h,move)=>{calls.push(move);if(calls.length===1)return {code:401,message:'You have moved to 3,1.',data:'███\n @ \n███'};session=true;return {success:true};}}};
 assert.equal(await playLabyrinth(ns,'game-maze',info,()=>true),'ok');assert.deepEqual(calls,['go east','go east']);
});
test('maze stops on inconsistent move coordinates',async()=>{
 const info={...d('(The Labyrinth)','maze',4),depth:8};let calls=0;
 const ns={getHostname:()=> 'game-start',dnet:{isDarknetServer:()=>true,getServerDetails:()=>info,labreport:async()=>({success:true,coords:[1,1],north:false,east:true,south:false,west:false}),authenticate:async()=>{calls++;return {code:401,message:'You have moved to 9,9.',data:'███\n @ \n███'};}}};
 assert.equal(await playLabyrinth(ns,'game-maze',info,()=>true),'deferred');assert.equal(calls,1);
});
test('special game model identity and synthetic clue are strict',()=>{
 const packet=d('OpenWebAccessPoint',"(I'm busy browsing social media at the cafe)",3);
 assert.equal(specialGamePlan(packet),'packet-game');
 assert.equal(gamePacketClue(['Logging in with passcode: 123 ...'],packet),'123');
 assert.equal(gamePacketClue(['Logging in with passcode: 123 ...','Logging in with passcode: 456 ...'],packet),null);
 assert.equal(gamePacketClue(['Connecting to other:123 ...'],packet),null);
 assert.equal(specialGamePlan({...packet,modelId:'unknown'}),null);
});
test('simulated buffer text puzzle uses bounded game move',async()=>{
 const info=d('Pr0verFl0','Warning: password buffer is 4 bytes',4,'alphanumeric');let calls=0;
 const ns={dnet:{getServerDetails:()=>info,authenticate:async(h,move)=>{calls++;assert.equal(move.length,8);return {success:true};}}};
 assert.equal(await playSpecialGamePuzzle(ns,'game-host',info,()=>true),'ok');assert.equal(calls,1);
});
test('numeric position game supports larger clue within ten attempts',async()=>{
 const info=d('NIL',"you are one who's'nt authorized",5),secret='90321';let guess,calls=0;
 const ns={dnet:{getServerDetails:()=>info,authenticate:async(h,p)=>{guess=p;calls++;return p===secret?{success:true}:{code:401};},heartbleed:async()=>({success:true,logs:[JSON.stringify({code:401,passwordAttempted:guess,data:[...secret].map((c,i)=>c===guess[i]?'yes':"yesn't").join(',')})]})}};
 assert.equal(await playSpecialGamePuzzle(ns,'game-host',info,()=>true),'ok');assert.ok(calls<=10);
});
test('fractional MathML uses arithmetic grammar only',()=>{
 assert.equal(gameArithmetic('3 / 2'),null);
 assert.equal(gameArithmetic('3 / 2',true),'1.5');
 assert.equal(puzzleAnswer({...d('MathML','The password is the evaluation of this expression',3,'ASCII'),data:'3 / 2'}),'1.5');
 assert.equal(gameArithmetic('2 + 3, unexpected()',true),null);
});
