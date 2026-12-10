import test from 'node:test';
import assert from 'node:assert/strict';
import {gameArithmetic,puzzleAnswer} from '../../Worker/Darknet/explorer.js';

const math=(data,passwordLength,passwordFormat='numeric')=>({modelId:'MathML',passwordHint:'The password is the evaluation of this expression',data,passwordLength,passwordFormat});
test('MathML handles exact arithmetic with precedence, parentheses and game symbols',()=>{
 assert.equal(gameArithmetic('4 + 5 * ( 6 + 8 ) / 2'),'39');
 assert.equal(gameArithmetic('12 ÷ 3 ➕ 2 ҳ 5'),'14');
 assert.equal(puzzleAnswer(math('5 - 12',2,'ASCII')),'-7');
 assert.equal(puzzleAnswer(math('4 + 5 * ( 6 + 8 ) / 2',2)),'39');
});
test('MathML rejects ambiguous, unsafe or out-of-bounds expressions without evaluation',()=>{
 for(const s of ['2 / 3','5 / 0','2 +','1 2','2 + 3, unexpected()','(ns.exit(), 2 + 3)','2 ** 3','99 + 1','1+'.repeat(100)+'1','('.repeat(13)+'2'+')'.repeat(13),'2 - 2'])assert.equal(gameArithmetic(s),null,s);
 assert.equal(puzzleAnswer(math('5 - 12',2,'numeric')),null);
 assert.equal(puzzleAnswer(math('4 + 5',2)),null);
});
test('OrdoXenos accepts only matching game clues with bounded masks and exact format',()=>{
 const d={modelId:'OrdoXenos',passwordHint:'XOR mask encrypted password: "B0".',data:'B0;00000011 00000001',passwordLength:2,passwordFormat:'alphanumeric'};
 assert.equal(puzzleAnswer(d),'A1');
 for(const patch of [{data:'B0;00100011 00000001'},{data:'B0;00000011'},{data:'B0;00000011 00000001;extra'},{passwordHint:'different'},{passwordLength:3},{passwordFormat:'numeric'}])assert.equal(puzzleAnswer({...d,...patch}),null);
});
test('BellaCuore zero uses actual game encoding, not a blank clue',()=>{
 const d={modelId:'BellaCuore',passwordHint:"The password is the value of the number 'nulla'",data:'nulla',passwordLength:1,passwordFormat:'numeric'};
 assert.equal(puzzleAnswer(d),'0');
 assert.equal(puzzleAnswer({...d,data:'',passwordHint:"The password is the value of the number ''"}),null);
});
