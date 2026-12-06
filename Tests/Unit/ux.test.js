import test from 'node:test';
import assert from 'node:assert/strict';
import {progressLine} from '../../Core/UI/progress.js';
import {theme} from '../../Core/UI/theme.js';
test('progress uses actual counts and clamps display',()=>{assert.match(progressLine({label:'Download',completed:2,total:4}),/50%/);assert.match(progressLine({label:'Verify',completed:5,total:4}),/100%/);});
test('unknown progress has no invented percentage',()=>assert.doesNotMatch(progressLine({label:'Check'}),/%/));
test('theme has semantic states',()=>assert.notEqual(theme.success,theme.warning));
