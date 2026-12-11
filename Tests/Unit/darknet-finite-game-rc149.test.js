import test from 'node:test';
import assert from 'node:assert/strict';
import {finiteGamePlan,finiteGameScore,finiteGameFeedback,playFiniteGamePuzzle,FINITE_GAME_STEPS} from '../../Worker/Darknet/explorer.js';
const d=(modelId,passwordHint,passwordLength=2,passwordFormat='numeric',data='')=>({modelId,passwordHint,passwordLength,passwordFormat,data,isConnectedToCurrentServer:true});
test('finite game domains are exact and bounded',()=>{
 assert.deepEqual(finiteGamePlan(d('Laika4',"It's my dog's name",4,'alphabetic')).values,['fido','spot']);
 assert.deepEqual(finiteGamePlan(d('PHP 5.4','The PIN uses 112',3,'numeric','112')).values,['112','121','211']);
 assert.equal(finiteGamePlan(d('PHP 5.4','The PIN uses 1234567',7,'numeric','1234567')),null);
 assert.equal(finiteGamePlan(d('DeepGreen','Only a true master may pass',4)),null);
 assert.equal(finiteGamePlan(d('unknown','Only a true master may pass')),null);
});
test('pure logic puzzle scoring matches the game rules',()=>{
 assert.equal(finiteGameScore('mastermind','112','121'),'1,2');
 assert.equal(finiteGameScore('positions','42','43'),"yes,yesn't");
 assert.equal(finiteGameScore('count','42','43'),'1');
 assert.equal(finiteGameScore('prefix','42','43'),'1');
 assert.equal(finiteGameScore('rms','12345','12346'),'0.447');
 assert.equal(finiteGameScore('divisibility','42','7'),'true');
 assert.equal(finiteGameScore('modulo','42','7'),'0');
});
test('game feedback requires matching attempt and rejects contradictory records',()=>{
 const log=(data)=>JSON.stringify({code:401,passwordAttempted:'12',data});
 assert.equal(finiteGameFeedback([log('1,1')],'mastermind','12',2,''),'1,1');
 assert.equal(finiteGameFeedback([log('1,1'),log('0,0')],'mastermind','12',2,''),null);
 assert.equal(finiteGameFeedback([log('🌶️/2')],'count','12',2,''),'1');
 assert.equal(finiteGameFeedback([log('🌶️🌶️🌶️/2')],'count','12',2,''),null);
});
test('finite numeric logic puzzle verified within the shared attempt ceiling',async()=>{
 const info=d('DeepGreen','Only a true master may pass'),secret='42';let guess,attempts=0;
 const ns={dnet:{getServerDetails:()=>info,authenticate:async(h,p)=>{guess=p;attempts++;return p===secret?{success:true}:{code:401};},heartbleed:async(h,o)=>{assert.equal(o.peek,true);return {success:true,logs:[JSON.stringify({code:401,passwordAttempted:guess,data:finiteGameScore('mastermind',secret,guess)})]};}}};
 assert.equal(await playFiniteGamePuzzle(ns,'game-host',info,()=>true),'ok');assert.ok(attempts<=FINITE_GAME_STEPS);
});
test('short direct game clue resolves without feedback API',async()=>{
 const info=d('Laika4',"It's my dog's name",4,'alphabetic'),calls=[];
 const ns={dnet:{getServerDetails:()=>info,authenticate:async(h,p)=>{calls.push(p);return p==='spot'?{success:true}:{code:401};}}};
 assert.equal(await playFiniteGamePuzzle(ns,'game-host',info,()=>true),'ok');assert.deepEqual(calls,['fido','spot']);
});
test('no continued search after missing feedback or cancellation',async()=>{
 const info=d('NIL',"you are one who's'nt authorized");let calls=0;
 const ns={dnet:{getServerDetails:()=>info,authenticate:async()=>{calls++;return {code:401};},heartbleed:async()=>({success:true,logs:[]})}};
 assert.equal(await playFiniteGamePuzzle(ns,'game-host',info,()=>true),'deferred');assert.equal(calls,1);
 assert.equal(await playFiniteGamePuzzle(ns,'game-host',info,()=>false),'deferred');assert.equal(calls,1);
});
