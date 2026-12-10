import test from 'node:test';
import assert from 'node:assert/strict';
import {stockRiskQuote,rankStockOrders,validPaperState} from '../../Manager/Stock/stock-manager.js';
test('ranked stock orders account for size-dependent fees and spread',()=>{
 const a=stockRiskQuote({forecast:.67,vol:.04,ask:100,bid:99,shares:1000000});
 const b=stockRiskQuote({forecast:.75,vol:.04,ask:100,bid:99,shares:2000});
 assert.ok(a.net>0);assert.ok(b.net<0);
 assert.deepEqual(rankStockOrders([{s:'B',risk:b,quote:300000},{s:'A',risk:a,quote:100100000}]).map(p=>p.s),['A']);
});
test('ranked plans exclude unavailable quotes and sort deterministically',()=>{
 const a={s:'A',risk:{score:2,net:.2},quote:100},b={s:'B',risk:{score:3,net:.1},quote:100};
 assert.deepEqual(rankStockOrders([a,null,b,{s:'C',risk:{score:99,net:1},quote:Infinity},{s:'D',risk:{score:NaN,net:1},quote:100}]).map(p=>p.s),['B','A']);
 assert.deepEqual(rankStockOrders([{...a,s:'Z'},a]).map(p=>p.s),['A','Z']);
});
test('paper state accepts legacy positions and nonnegative cumulative fees only',()=>{
 const state={cash:100,realized:0,trades:2,ticks:1,positions:{ECP:{shares:2,price:50}}};
 assert.equal(validPaperState(state,['ECP']),true);
 for(const buyFees of [0,100000,200000])assert.equal(validPaperState({...state,positions:{ECP:{...state.positions.ECP,buyFees}}},['ECP']),true);
 for(const buyFees of [-1,NaN,Infinity,'100000'])assert.equal(validPaperState({...state,positions:{ECP:{...state.positions.ECP,buyFees}}},['ECP']),false);
});
