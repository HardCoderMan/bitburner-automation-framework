import test from 'node:test';
import assert from 'node:assert/strict';
import { findPath, connectCommand, printServerLink } from '../../Core/Terminal/terminal.js';
const graph = {home:['a','b'], a:['home','c'], b:['home','d'], c:['a','d'], d:['b','c']};
const scan = h => graph[h];
function mock(owned = true, fail = false) {
    const raw = [], text = [];
    return { raw, text, scan, fileExists: () => owned, tprint: x => text.push(x), tprintRaw: x => raw.push(x), ui: { createConnectLink: (path,label) => { if(fail) throw Error('unsupported'); return {path,label}; } } };
}
test('shortest route with cycles', () => assert.deepEqual(findPath(scan,'d'), ['home','b','d']));
test('missing and empty destinations', () => { assert.equal(findPath(scan,'x'),null); assert.equal(findPath(scan,''),null); });
test('home route', () => assert.deepEqual(findPath(scan,'home'),['home']));
test('safe manual commands', () => { assert.equal(connectCommand(['home','a','c']),'home; connect a; connect c'); assert.throws(()=>connectCommand(['home','a; killall'])); });
test('AutoLink renders route', () => { const ns=mock(); assert.equal(printServerLink(ns,'d').clickable,true); assert.deepEqual(ns.raw[0].path,['home','b','d']); });
test('without AutoLink prints manual route', () => { const ns=mock(false); assert.equal(printServerLink(ns,'d').clickable,false); assert.match(ns.text[0],/home; connect b; connect d/); });
test('UI error falls back', () => { const ns=mock(true,true); assert.equal(printServerLink(ns,'d').clickable,false); assert.equal(ns.text.length,1); });
test('plain mode and missing server do not render links', () => { const ns=mock(); assert.equal(printServerLink(ns,'d',{links:false}).clickable,false); assert.equal(printServerLink(ns,'missing').found,false); assert.equal(ns.raw.length,0); });
