import test from 'node:test';
import assert from 'node:assert/strict';
import {puzzleAnswer} from '../../Worker/Darknet/explorer.js';
const puzzle=(modelId,passwordHint,passwordLength,passwordFormat,data='')=>({modelId,passwordHint,passwordLength,passwordFormat,data});
test('FreshInstall game model resolves only unique format and length matches',()=>{
 const hint="It's still the default";
 for(const [answer,format] of [['admin','alphabetic'],['password','alphabetic'],['0000','numeric'],['12345','numeric']])assert.equal(puzzleAnswer(puzzle('FreshInstall_1.0',hint,answer.length,format)),answer);
 assert.equal(puzzleAnswer(puzzle('FreshInstall_1.0','unrecognized hint',5,'alphabetic')),null);
 assert.equal(puzzleAnswer(puzzle('FreshInstall_1.0',hint,6,'alphabetic')),null);
});
test('Laika game model rejects ambiguous four-letter clues',()=>{
 const hint="It's my dog's name";
 assert.equal(puzzleAnswer(puzzle('Laika4',hint,4,'alphabetic')),null);
 assert.equal(puzzleAnswer(puzzle('Laika4',hint,3,'alphabetic')),'max');
 assert.equal(puzzleAnswer(puzzle('Laika4',hint,5,'alphabetic')),'rover');
});
test('sorted game clues only resolve when order cannot change the result',()=>{
 assert.equal(puzzleAnswer(puzzle('PHP 5.4','The PIN uses 111',3,'numeric','111')),'111');
 assert.equal(puzzleAnswer(puzzle('PHP 5.4','The PIN uses 123',3,'numeric','123')),null);
 assert.equal(puzzleAnswer(puzzle('PHP 5.4','unrecognized',3,'numeric','111')),null);
});
