import test from 'node:test';
import assert from 'node:assert/strict';
import {collectorOwner,telemetryReadStatus,TELEMETRY_SCRIPT} from '../../Core/Telemetry/policy.js';
import {collectIncomeStep} from '../../Core/Telemetry/income-collector.js';
import {chartSeries} from '../../Core/UI/presentation.js';
const own={filename:TELEMETRY_SCRIPT,pid:2,threads:1,args:['--managed']},sup={filename:'Core/Supervisor/supervisor.js',pid:1,threads:1,args:['--managed']},profile={status:'active',data:{enabled:{hacking:true}}};
test('collector requires exactly one owned managed process and Supervisor',()=>{
 assert.equal(collectorOwner([own,sup],2,profile),1);
 assert.equal(collectorOwner([own,sup,{...own,pid:3}],2,profile),null);
 assert.equal(collectorOwner([own],2,profile),null);
 assert.equal(collectorOwner([own,sup],2,{status:'stale'}),null);
});
test('telemetry statuses distinguish absent, stale, blocked and ready history',()=>{
 assert.equal(telemetryReadStatus('ready',[],1000,[]),'COLLECTOR NOT RUNNING');
 assert.equal(telemetryReadStatus('blocked',[],1000,[own]),'SAVE BLOCKED');
 assert.equal(telemetryReadStatus('restored',[{time:1000}],70000,[sup,own]),'CHECKPOINT STALE');
 assert.equal(telemetryReadStatus('restored',[{time:1000}],2000,[sup,own]),'CHECKPOINT READY');
});
test('collector computes signed short cash rate and never bridges downtime',()=>{
 const a={time:1000,reset:1,cash:1000},b={time:6000,reset:1,cash:500};
 const step=collectIncomeStep([a],b);assert.equal(step.point.cashSample,-100);
 const gap=collectIncomeStep(step.samples,{...b,time:30000,cash:10});assert.equal(gap.point.cashSample,null);assert.equal(gap.samples.length,1);
 assert.equal(collectIncomeStep(step.samples,{...b,time:9000,reset:2}).point.cashSample,null);
});
test('global plot limit retains extrema even for fragmented six-hour chart',()=>{
 const rows=Array.from({length:4000},(_,i)=>({time:i*5000,cash:i%2?null:i===100?-999:i===200?999:2}));
 const m=chartSeries(rows,'cash',360),points=m.segments.flat();
 assert.ok(points.length<=964);assert.equal(m.low,-999);assert.equal(m.high,999);assert.ok(points.some(p=>p.value===-999));assert.ok(points.some(p=>p.value===999));assert.ok(m.segments.every(s=>s.length===1));
});
