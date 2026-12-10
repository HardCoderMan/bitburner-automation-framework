// Early faction conditions from the Bitburner 3.0.2 faction list.
// Server hacking requirements are read at runtime, not hard-coded.
export const HACKING_FACTIONS=Object.freeze([['CyberSec','CSEC'],['NiteSec','avmnite-02h'],['The Black Hand','I.I.I.I'],['BitRunners','run4theh111z']]);
export const ADVICE_KEY='faction-advice';
const row=(faction,status,detail,action=null)=>({faction,status,detail,action});
export function factionRows({members=[],level,cash,city,servers={},hacknet=null}){
 const has=f=>members.includes(f),rows=[];
 for(const [faction,host] of HACKING_FACTIONS){
  const s=servers[host];
  if(has(faction)){rows.push(row(faction,'MEMBER','Membership confirmed; inspect available augmentations and reputation.'));continue;}
  if(!s||!Number.isFinite(s.requiredHackingSkill)){rows.push(row(faction,'UNKNOWN',host+' not visible or data unavailable'));continue;}
  if(s.backdoorInstalled){rows.push(row(faction,'CHECK INVITE','Backdoor installed; actual invitation not verified.','Check Factions > Invitations for '+faction+'.'));continue;}
  const missing=[];
  if(!s.hasAdminRights)missing.push('root access');
  if(level<s.requiredHackingSkill)missing.push('hacking '+level+'/'+s.requiredHackingSkill);
  rows.push(missing.length?row(faction,'LOCKED',host+': '+missing.join(', ')):row(faction,'READY',host+': root and hacking ready','Connect to '+host+' and run backdoor; then check '+faction+' invitation.'));
 }
 if(has('Tian Di Hui'))rows.push(row('Tian Di Hui','MEMBER','Membership confirmed; inspect augmentations.'));
 else{
  const missing=[];if(level<50)missing.push('hacking '+level+'/50');if(cash<1e6)missing.push('cash $1m');
  const east=['Chongqing','New Tokyo','Ishima'].includes(city);
  rows.push(missing.length?row('Tian Di Hui','LOCKED',missing.join(', ')+(east?'':'; eligible city required')):east?row('Tian Di Hui','CHECK INVITE','Known conditions met; invitation not verified.','Check Tian Di Hui invitation.'):row('Tian Di Hui','OPTIONAL','Eligible hacking and cash; travel to Chongqing, New Tokyo or Ishima required. No automatic travel.'));
 }
 if(has('Netburners'))rows.push(row('Netburners','MEMBER','Membership confirmed; inspect augmentations.'));
 else if(!hacknet)rows.push(row('Netburners','UNKNOWN','Hacking 80, total Hacknet levels 100, RAM 8, cores 4; totals not sampled.'));
 else{
  const missing=[];if(level<80)missing.push('hacking '+level+'/80');for(const [k,n] of [['level',100],['ram',8],['cores',4]])if(hacknet[k]<n)missing.push(k+' '+hacknet[k]+'/'+n);
  rows.push(missing.length?row('Netburners','LOCKED',missing.join(', ')):row('Netburners','CHECK INVITE','Known conditions met; invitation not verified.','Check Netburners invitation.'));
 }
 return rows;
}
export function collectFactionBasics(ns,hacknet=null){
 const p=ns.getPlayer(),servers={};
 for(const [,host] of HACKING_FACTIONS)try{if(ns.serverExists(host))servers[host]=ns.getServer(host);}catch{}
 return {members:[...p.factions],level:p.skills.hacking,cash:p.money,city:p.city,servers,hacknet};
}
export function suggestedWork(rows){
 const joined=rows.find(r=>r.status==='MEMBER'&&HACKING_FACTIONS.some(([f])=>f===r.faction));
 return joined?'If idle, inspect '+joined.faction+' augmentations and choose hacking contracts for a useful reputation target. Actual reputation and offers not sampled.':null;
}
export function readAdviceRows(record,now=Date.now()){
 const s=record?.data;
 if(record?.status!=='active'||!Number.isFinite(s?.at)||s.at>now||now-s.at>600000||!Array.isArray(s.rows))return [];
 return s.rows.filter(r=>typeof r?.faction==='string'&&typeof r.status==='string'&&typeof r.detail==='string').slice(0,12);
}

export function hacknetTotals(ns){
 try{const totals={level:0,ram:0,cores:0};for(let i=0;i<ns.hacknet.numNodes();i++){const n=ns.hacknet.getNodeStats(i);for(const k of Object.keys(totals)){if(!Number.isFinite(n[k])||n[k]<0)return null;totals[k]+=n[k];}}return totals;}catch{return null;}
}
