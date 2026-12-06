import test from 'node:test';
import assert from 'node:assert/strict';
import {coloredProgressLine} from '../../Core/UI/progress.js';
import {formatUpdateFile} from '../../Tools/Updater/updater.js';
const plain=s=>s.replace(/\x1b\[[0-9;]*m/g,'');
test('working has semantic colors and no false percent',()=>{const s=coloredProgressLine({label:'Fetching manifest',elapsedMs:1000});assert.equal(plain(s),'↻ Working: Fetching manifest (1.0s)');assert.match(s,/\x1b\[38;5;179m/);});
test('progress colors preserve measured count',()=>{const s=coloredProgressLine({label:'Downloading',completed:1,total:4,elapsedMs:1500});assert.match(plain(s),/25% \(1\/4, 1.5s\)/);assert.match(s,/\x1b\[38;5;35m/);});
test('preview and applied file labels differ',()=>{assert.equal(plain(formatUpdateFile({kind:'added',path:'/a'},false)),'+ NEW /a');assert.equal(plain(formatUpdateFile({kind:'changed',path:'/a'},true)),'~ UPDATED /a');assert.equal(plain(formatUpdateFile({kind:'added',path:'/a'},true)),'+ ADDED /a');});
