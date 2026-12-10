import test from 'node:test';
import assert from 'node:assert/strict';
import {matureCloudFleet,formulasSavings,FORMULAS_COST,establishedProgramReserve} from '../../Core/Resources/program-savings.js';
test('mature cloud fleet protects all available Formulas savings up to the quote',()=>{
 const rams=Array(25).fill(256);
 assert.equal(matureCloudFleet(rams,25,1024),true);
 assert.equal(formulasSavings(74e6,rams,25,1024),74e6);
 assert.equal(formulasSavings(6e9,rams,25,1024),FORMULAS_COST);
});
test('incomplete or undersized cloud fleet retains early investment pacing',()=>{
 for(const rams of [[],[256],Array(25).fill(64),Array(25).fill(NaN),Array(25).fill(2048)])assert.equal(formulasSavings(100e6,rams,25,1024),25e6);
 assert.equal(formulasSavings(100e6,Array(25).fill(64),25,64),100e6);
 assert.equal(formulasSavings(NaN,Array(25).fill(128),25,1024),0);
});
test('reserve requires enabled programs and established infrastructure',()=>{
 const infra={homeRam:128,cloudCount:25,cloudLimit:25,programsEnabled:true,cloudRams:Array(25).fill(256),cloudRamLimit:1024};
 assert.equal(establishedProgramReserve(null,100e6,infra,false),100e6);
 assert.equal(establishedProgramReserve(null,100e6,infra,true),0);
 assert.equal(establishedProgramReserve(null,100e6,{...infra,programsEnabled:false},false),0);
});
