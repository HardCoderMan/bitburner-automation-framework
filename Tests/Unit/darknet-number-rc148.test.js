import test from 'node:test';
import assert from 'node:assert/strict';
import {numberPuzzleRange,numberPuzzleDirection,playNumberPuzzle,puzzleAnswer,NUMBER_PUZZLE_STEPS} from '../../Worker/Darknet/explorer.js';
const d={modelId:'AccountsManager_4.2',passwordLength:2,passwordFormat:'numeric',passwordHint:'The password is a number between 0 and 100',data:'',isConnectedToCurrentServer:true};
test('game number ranges honor exact clue and length',()=>{
 assert.deepEqual(numberPuzzleRange(d),{lo:10,hi:99});
 assert.deepEqual(numberPuzzleRange({...d,modelId:'BellaCuore',passwordHint:"The password is between 'X' and 'L'",data:'X,L'}),{lo:10,hi:50});
 assert.equal(numberPuzzleRange({...d,passwordHint:'unknown'}),null);
 assert.equal(numberPuzzleRange({...d,passwordLength:4,passwordHint:'The password is a number between 0 and 10000'}),null);
});
test('direction requires exact game attempt and unambiguous feedback',()=>{
 const log=(guess,data)=>JSON.stringify({code:401,passwordAttempted:guess,data});
 assert.equal(numberPuzzleDirection([log('40','Higher'),log('55','Lower')],d.modelId,'40'),1);
 assert.equal(numberPuzzleDirection([log('40','Higher'),log('40','Lower')],d.modelId,'40'),null);
 assert.equal(numberPuzzleDirection([log('40','PARUM BREVIS')],'BellaCuore','40'),1);
});
test('numeric minigame finishes within bounded steps and preserves feedback logs',async()=>{
 let guess,attempts=0;
 const ns={dnet:{getServerDetails:()=>d,authenticate:async(h,p)=>{guess=p;attempts++;return Number(p)===87?{success:true}:{code:401};},heartbleed:async(h,o)=>{assert.equal(o.peek,true);return {success:true,logs:[JSON.stringify({code:401,passwordAttempted:guess,data:Number(guess)<87?'Higher':'Lower'})]};}}};
 assert.equal(await playNumberPuzzle(ns,'game-host',d,()=>true),'ok');assert.ok(attempts<=NUMBER_PUZZLE_STEPS);
});
test('missing feedback or cancellation never continues guessing',async()=>{
 let calls=0;const ns={dnet:{getServerDetails:()=>d,authenticate:async()=>{calls++;return {code:401};},heartbleed:async()=>({success:true,logs:[]})}};
 assert.equal(await playNumberPuzzle(ns,'game-host',d,()=>true),'deferred');assert.equal(calls,1);
 assert.equal(await playNumberPuzzle(ns,'game-host',d,()=>false),'deferred');assert.equal(calls,1);
});
test('unique country and bounded fractional-base game clues',()=>{
 assert.equal(puzzleAnswer({modelId:'EuroZone Free',passwordLength:11,passwordFormat:'alphabetic',passwordHint:'My favorite EU country'}),'Netherlands');
 assert.equal(puzzleAnswer({modelId:'OctantVoxel',passwordLength:1,passwordFormat:'numeric',passwordHint:'the password is the base 2.5 number 20 in base 10',data:'2.5,20'}),'5');
 assert.equal(puzzleAnswer({modelId:'OctantVoxel',passwordLength:1,passwordFormat:'numeric',passwordHint:'the password is the base 2.5 number 11 in base 10',data:'2.5,11'}),null);
});
