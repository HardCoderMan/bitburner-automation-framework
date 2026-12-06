import {BASE,checksum,validateManifest} from './installer.js';
export async function main(ns){
 if(ns.getHostname()!=='home')return ns.tprint('Run on home');
 const allowed=['Tools/Updater/updater.js','Tools/Rollback/rollback.js'];
 const busy=()=>ns.ps('home').some(p=>p.pid!==ns.pid&&/^Tools\/(Installer|Updater|Rollback)\//.test(p.filename.replace(/^\//,'')));
 if(busy())return ns.tprint('Package operation active');
 const tmp='/BAF/tools-download-'+ns.pid+'.txt';const staged=[];const written=[];
 const fetch=async path=>{if(ns.fileExists(tmp,'home'))ns.rm(tmp,'home');if(!await ns.wget(BASE+'/main/'+path,tmp,'home'))throw Error('Download failed: '+path);return ns.read(tmp);};
 try{const m=validateManifest(JSON.parse(await fetch('manifest.json')));if(!Array.isArray(m.tools)||m.tools.length!==allowed.length)throw Error('Invalid tools');
 for(const name of allowed){const matches=m.tools.filter(x=>x.path===name);if(matches.length!==1)throw Error('Missing tool '+name);const text=await fetch(name);if(checksum(text)!==matches[0].checksum)throw Error('Checksum mismatch '+name);const path='/'+name;staged.push({path,text,before:ns.fileExists(path,'home')?ns.read(path):null});}
 if(busy())throw Error('Package operation active');if(!ns.args.includes('--apply'))return ns.tprint('Tools check: '+staged.filter(x=>x.before!==x.text).length+' changes; add --apply');
 const changed=staged.filter(x=>x.before!==x.text);if(!changed.length)return ns.tprint('Tools already up to date');
 const backup='/BAF/tools-backup-'+Date.now()+'-'+ns.pid+'.txt';await ns.write(backup,JSON.stringify(changed),'w');
 for(const x of changed){if(busy())throw Error('Package operation active');if((ns.fileExists(x.path,'home')?ns.read(x.path):null)!==x.before)throw Error('Local tool changed');written.push(x);await ns.write(x.path,x.text,'w');if(ns.read(x.path)!==x.text)throw Error('Write failed');}
 ns.tprint('✔ Tools refreshed; backup '+backup);
 }catch(e){for(const x of written.reverse()){if(x.before===null)ns.rm(x.path,'home');else await ns.write(x.path,x.before,'w');}ns.tprint('Tools refresh failed: '+String(e));}finally{if(ns.fileExists(tmp,'home'))ns.rm(tmp,'home');}
}
