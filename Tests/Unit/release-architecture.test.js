import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {posix} from 'node:path';
import {ROUTES} from '../../Core/Commands/routes.js';
import {MODULES} from '../../Core/Registry/modules.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {deriveCapabilities} from '../../Core/Capabilities/capabilities.js';
import {profileFor} from '../../Core/Supervisor/system.js';
import {checksum} from '../../Tools/Installer/installer.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const manifest=JSON.parse(read('manifest.json'));
const entries=[...manifest.files,...manifest.tools];
const paths=new Set(entries.map(f=>f.path));

test('release manifest contains unique files and exact content checksums',()=>{
 assert.equal(paths.size,entries.length);
 for(const entry of entries)assert.equal(checksum(read(entry.path)),entry.checksum,entry.path);
});
test('relative static runtime imports resolve within the released package',()=>{
 let edges=0;
 for(const entry of entries){
  const source=read(entry.path);
  // Static import and re-export declarations, including multiline bindings.
  const pattern=/(?:^|\n)[ \t]*(?:import\s+(?:[^'";]+?\s+from\s+)?|export\s+(?:\{[^}]*\}|\*)\s+from\s*)['"]([^'"]+)['"]/g;
  for(const match of source.matchAll(pattern)){
   const spec=match[1];if(!spec.startsWith('.')&&!spec.startsWith('/'))continue;
   const target=spec.startsWith('/')?spec.slice(1):posix.normalize(posix.join(posix.dirname(entry.path),spec));
   // The installer is downloaded separately before setup and is never runtime-updated.
   const separateInstaller=entry.path==='Tools/Updater/updater.js'&&target==='Tools/Installer/installer.js';
   assert.ok(paths.has(target)||separateInstaller,entry.path+' -> '+target);
   if(separateInstaller){assert.ok(read(target).includes('export function validateManifest'));assert.ok(read('Tools/Installer/README.md').includes('/Tools/Installer/installer.js'));}
   edges++;
  }
 }
 assert.ok(edges>0);
});
test('routes and explicit dispatcher overrides are packaged; registry capabilities are defined',()=>{
 const overrides=['Core/Terminal/terminal.js','Core/Commands/alias-tools.js','Manager/Augmentation/reset-manager.js','Manager/Home/core-upgrade.js','Manager/Home/ram-upgrade.js','Manager/Backdoor/backdoor-check.js'];
 for(const p of [...Object.values(ROUTES),...MODULES.map(m=>m.script),...overrides])assert.ok(paths.has(p.replace(/^\//,'')),p);
 const flags=deriveCapabilities(),registry=createRegistry(MODULES);
 for(const m of registry.list())for(const key of m.requires)assert.ok(Object.hasOwn(flags,key),m.id+': '+key);
});
test('default profile never grants advanced or destructive permissions',()=>{
 const profile=profileFor([]);
 for(const id of ['stock','cloud','cloud-seed','home-auto-ram','hacknet','hacknet-seed','programs','program-create','backdoor','faction','faction-join','darknet','aug-purchase','aug-reset','gang','corporation','bladeburner','sleeve','stanek'])assert.equal(profile.enabled[id],false,id);
 assert.equal(profile.enabled.hacking,true);assert.equal(profile.enabled.root,true);assert.deepEqual(profile.stockArgs,[]);
 assert.equal(profileFor(['--invest','--advanced','--progression']).enabled['aug-reset'],false);
 assert.equal(profileFor(['--invest','--advanced','--progression']).enabled.stock,false);
});
test('closure ledger retains the original 26 unique gates and matching counts',()=>{
 const doc=read('Docs/FINAL-CLOSURE.md');
 const rows=[...doc.matchAll(/^\| (\d+) \| [^|]+ \| (Complete|Partial|Open) \|/gm)];
 assert.deepEqual(rows.map(r=>Number(r[1])),Array.from({length:26},(_,i)=>i+1));
 const counts=['Complete','Partial','Open'].map(status=>rows.filter(r=>r[2]===status).length);
 assert.ok(doc.includes(counts[0]+' complete / '+counts[1]+' partial / '+counts[2]+' open (26 total)'));
});
