import test from 'node:test';
import assert from 'node:assert/strict';
import {createVisitLedger} from '../../Manager/Darknet/darknet-manager.js';
import {chooseMove,immediateLoss} from '../../Manager/IPvGO/ipvgo-manager.js';
import {stockRiskQuote,validPaperState} from '../../Manager/Stock/stock-manager.js';
test('Darknet visit ledger persists bounded retry timing',()=>{
 let now=1000;const ledger=createVisitLedger({status:'missing'},()=>now);
 ledger.note('alpha','unsupported');ledger.note('beta','launched');
 assert.equal(ledger.eligible('alpha'),false);assert.equal(ledger.eligible('beta'),true);
 const restored=createVisitLedger({status:'active',data:ledger.snapshot()},()=>now);
 now+=300000;assert.equal(restored.eligible('alpha'),true);
});
test('Darknet visit ledger fails closed on unknown or corrupt records',()=>{
 for(const r of [{status:'unknown'},{status:'active',data:[{host:'a',at:0,result:'secret'}]},{status:'active',data:[{host:'a',at:1001,result:'launched'}]}])
 assert.throws(()=>createVisitLedger(r,()=>1000));
});
test('Darknet visit ledger has bounded retention',()=>{
 const l=createVisitLedger({status:'missing'},()=>1000);for(let i=0;i<300;i++)l.note('h'+i,'deferred');
 assert.equal(l.snapshot().length,256);assert.equal(l.eligible('h0'),true);
});
test('IPvGO recognizes immediate loss of a vulnerable group',()=>{
 assert.equal(immediateLoss(['OXO','O.O','...'],0,1),1);
 assert.equal(immediateLoss(['...','.X.','...'],1,1),0);
});
test('IPvGO rejects zero-liberty moves even with inconsistent validity data',()=>{
 const b=['.O.','O.O','.O.'],valid=b.map(r=>[...r].map(()=>false));valid[1][1]=true;
 assert.equal(chooseMove(b,valid),null);
});
test('Stock quote includes round-trip fees and volatility buffer',()=>{
 const q=stockRiskQuote({forecast:.65,vol:.02,ask:1000,bid:990,shares:100000});
 assert.ok(q.net>0);assert.ok(Math.abs(q.friction-.012)<1e-10);
 assert.ok(stockRiskQuote({forecast:.65,vol:.02,ask:1000,bid:990,shares:100}).net<0);
});
test('Stock rejects invalid quotes',()=>{
 const q={forecast:.7,vol:.02,ask:1000,bid:990,shares:100};
 for(const patch of [{forecast:2},{vol:NaN},{bid:1001},{shares:0},{fee:-1}])assert.equal(stockRiskQuote({...q,...patch}),null);
});
test('Paper state must contain finite cash and valid positions',()=>{
 const s={cash:100,positions:{AAA:{shares:2,price:10}},realized:-1,trades:1,ticks:1};
 assert.equal(validPaperState(s,['AAA']),true);
 for(const patch of [{cash:-1},{positions:{BBB:{shares:1,price:1}}},{positions:{AAA:{shares:1.5,price:1}}},{realized:NaN}])assert.equal(validPaperState({...s,...patch},['AAA']),false);
});
