import test from 'node:test';
import assert from 'node:assert/strict';
import {stockExecutionOutcome,validStockSymbols,validPosition} from '../../Core/Resources/stock-exposure.js';
test('buy requires exact long increase and unchanged short exposure',()=>{
 const before=[10,100,0,0];
 assert.equal(stockExecutionOutcome(before,[15,105,0,0],'buy',5,115),'confirmed');
 for(const after of [[10,100,0,0],[14,105,0,0],[15,105,1,90],[15,105,0,NaN]])assert.equal(stockExecutionOutcome(before,after,'buy',5,115),'unknown');
});
test('sell requires exact reduction and preserves remaining entry and short state',()=>{
 const before=[10,100,2,90];
 assert.equal(stockExecutionOutcome(before,[0,0,2,90],'sell',10,120),'confirmed');
 assert.equal(stockExecutionOutcome(before,[5,100,2,90],'sell',5,120),'confirmed');
 assert.equal(stockExecutionOutcome(before,[5,105,2,90],'sell',5,120),'unknown');
 assert.equal(stockExecutionOutcome(before,[0,0,0,0],'sell',10,120),'unknown');
 assert.equal(stockExecutionOutcome(before,[0,0,2,90],'sell',11,120),'unknown');
});
test('zero price is rejected only with unchanged position; unknown not counted',()=>{
 const p=[10,100,0,0];
 assert.equal(stockExecutionOutcome(p,[...p],'buy',5,0),'rejected');
 assert.equal(stockExecutionOutcome(p,[15,100,0,0],'buy',5,0),'unknown');
 for(const price of [undefined,NaN,-1,Infinity])assert.equal(stockExecutionOutcome(p,p,'buy',5,price),'unknown');
});
test('symbol inventory and position must not be sparse or duplicated',()=>{
 assert.equal(validStockSymbols(['AAA','BBB']),true);
 for(const s of [[],['AAA','AAA'],['AAA',null],Array(2)])assert.equal(validStockSymbols(s),false);
 const p=[1,100,0,0];delete p[3];assert.equal(validPosition(p),false);
});
