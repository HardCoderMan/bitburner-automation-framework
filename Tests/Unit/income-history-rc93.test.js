import test from 'node:test';
import assert from 'node:assert/strict';
import {chartSeries,chartWindow,retainIncomeHistory,INCOME_HISTORY_MS,chartPlotPoints} from '../../Core/UI/presentation.js';
import {cashSampleRate} from '../../Core/UI/dashboard.js';
test('short net cash rate exposes spending even when rolling rate is positive',()=>{
 const a={time:1000,reset:1,cash:1000},b={time:3000,reset:1,cash:800};
 assert.equal(cashSampleRate(a,b),-100);
 assert.equal(cashSampleRate(a,{...b,reset:2}),null);
 assert.equal(cashSampleRate(a,{...b,time:20000}),null);
 const model=chartSeries([{time:1000,cashSample:30},{time:3000,cashSample:-100}],'cashSample');
 assert.equal(model.low,-100);assert.equal(model.min,-100);assert.equal(model.max,30);
});
test('historical view is anchored and bounded, live follows newest observation',()=>{
 const rows=[{time:0,cash:1},{time:3600000,cash:-5},{time:7200000,cash:9}];
 const v=chartWindow(rows,30,3600000);
 assert.equal(v.end,3600000);assert.equal(v.canBack,true);assert.equal(v.canForward,true);
 assert.equal(chartSeries(rows,'cash',30,3600000).current,-5);
 assert.equal(chartWindow(rows,30).end,7200000);
 assert.equal(chartWindow(rows,30,-1).end,1800000);
});
test('history retains at most six hours and resets on clock regression',()=>{
 assert.deepEqual(retainIncomeHistory([{time:0},{time:10}],{time:INCOME_HISTORY_MS+1}),[{time:10},{time:INCOME_HISTORY_MS+1}]);
 assert.deepEqual(retainIncomeHistory([{time:10}],{time:5}),[{time:5}]);
});
test('long plot preserves signed extremes, full statistics and chronological order',()=>{
 const rows=Array.from({length:3600},(_,i)=>({time:i*2000,cash:i===1001?-999:i===2001?888:3}));
 const model=chartSeries(rows,'cash',180);
 assert.equal(model.low,-999);assert.equal(model.high,888);assert.equal(model.count,3600);
 const points=model.segments.flat();assert.ok(points.length<rows.length);
 assert.ok(points.some(p=>p.value===-999));assert.ok(points.some(p=>p.value===888));
 assert.ok(points.every((p,i)=>!i||p.time>points[i-1].time));
});
