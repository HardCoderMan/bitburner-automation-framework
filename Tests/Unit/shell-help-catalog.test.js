import test from 'node:test';
import assert from 'node:assert/strict';
import {SHELL_COMMANDS,shellHelp,parseConsole} from '../../Core/UI/console-model.js';
import {ABOUT} from '../../Core/UI/about.js';
import {focusCss,theme} from '../../Core/UI/theme.js';
test('each documented Shell command has matching parser and help',()=>{
 assert.equal(new Set(SHELL_COMMANDS.map(c=>c.name)).size,SHELL_COMMANDS.length);
 for(const c of SHELL_COMMANDS){assert.ok(c.description);assert.ok(c.usage);assert.equal(parseConsole(c.name).command,c.name);assert.deepEqual(shellHelp(c.name),[c]);for(const a of c.args)assert.deepEqual(parseConsole(c.name+' '+a),{command:c.name,args:[a]});}
 assert.deepEqual(parseConsole('help rollback'),{command:'help',args:['rollback']});
 assert.equal(parseConsole('help unknown'),null);
});
test('Shell help does not enable mutations',()=>{
 for(const s of ['update --apply','rollback --yes','programs --apply','ipvgo --play','backdoor --apply','about --apply','help update --apply','stop','restart'])assert.equal(parseConsole(s),null);
 assert.deepEqual(parseConsole('update'),{command:'update',args:['--check']});
 assert.deepEqual(parseConsole('rollback'),{command:'rollback',args:['--list']});
});
test('About uses only explicit HTTPS developer links; focus is scoped',()=>{
 assert.equal(ABOUT.author,'Soner Taşcı');assert.equal(ABOUT.links.length,4);
 for(const l of ABOUT.links)assert.equal(new URL(l.url).protocol,'https:');
 assert.ok(focusCss.includes('.baf-ui button:focus'));assert.ok(focusCss.includes(theme.accent));assert.ok(focusCss.includes(':focus-visible'));
});

import {AUTHOR_PORTRAIT} from '../../Core/UI/about.js';
test('creator portrait is bounded printable ASCII and needs no image resource',()=>{
 const rows=AUTHOR_PORTRAIT.split('\n');assert.equal(rows.length,35);assert.ok(rows.every(r=>r.length<=92&&/^[ -~]*$/.test(r)));assert.ok(AUTHOR_PORTRAIT.length<3500);
});
