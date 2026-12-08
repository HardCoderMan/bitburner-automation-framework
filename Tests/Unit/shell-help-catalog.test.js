import test from 'node:test';
import assert from 'node:assert/strict';
import {SHELL_COMMANDS,shellHelp,shellHelpDetails,parseConsole} from '../../Core/UI/console-model.js';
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

test('structured help describes every admitted flag and only shows valid examples',()=>{
 for(const c of shellHelpDetails()){
  assert.deepEqual(c.parameters.filter(p=>p.name.startsWith('--')).map(p=>p.name),c.args);
  for(const p of c.parameters)assert.ok(p.description);
  for(const ex of c.examples)assert.ok(parseConsole(ex),ex);
  assert.equal(c.parameters.filter(p=>p.default).length,c.args.length?1:0);
 }
 assert.equal(shellHelpDetails('rollback')[0].parameters[0].name,'--list');
 assert.equal(shellHelpDetails('help')[0].parameters[0].name,'command');
});

test('help presentation uses bare command titles and unprefixed parameter labels',()=>{
 for(const c of shellHelpDetails()){
  assert.equal(c.title,c.name);
  for(const p of c.parameters)assert.equal(p.label,p.name+(p.default?' (default)':''));
 }
 const r=shellHelpDetails('rollback')[0];
 assert.equal(r.title,'rollback');
 assert.deepEqual(r.parameters.map(p=>p.label),['--list (default)','--check']);
 assert.equal(r.usage,'rollback [--list|--check]');
 assert.deepEqual(parseConsole('rollback'),{command:'rollback',args:['--list']});
});
