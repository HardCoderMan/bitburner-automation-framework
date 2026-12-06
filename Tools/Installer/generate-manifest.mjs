import {ROUTES} from '../../Core/Commands/commands.js';
import {MODULES} from '../../Core/Registry/modules.js';
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {checksum} from './installer.js';
import {VERSION} from '../../Core/Version/version.js';
const files=[];
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const path=`${dir}/${e.name}`;if(e.isDirectory()) await walk(path);else if(e.isFile()&&path.endsWith('.js')) files.push({path,checksum:checksum(await readFile(path,'utf8'))});}}
await walk('Core');
for(const dir of ['Manager','Booster','Worker','Analyzer']) {try {await walk(dir);} catch(e){if(e.code!=='ENOENT')throw e;}}
files.sort((a,b)=>a.path.localeCompare(b.path));
const tools=await Promise.all(['Tools/Updater/updater.js','Tools/Rollback/rollback.js'].map(async path=>({path,checksum:checksum(await readFile(path,'utf8'))})));
const listed=new Set([...files,...tools].map(f=>f.path));
for(const path of [...Object.values(ROUTES),...MODULES.map(m=>m.script)])if(!listed.has(path.replace(/^\//,'')))throw Error('Missing canonical release path: '+path);
await writeFile('manifest.json',JSON.stringify({schema:1,version:VERSION,files,tools},null,2)+'\n');
