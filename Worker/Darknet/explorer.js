// Bitburner-only bounded exploration. No external networking or persistent secrets.
export const EXPLORER='Worker/Darknet/explorer.js';
export function cacheFiles(files){return [...new Set(files.filter(f=>typeof f==='string'&&f.endsWith('.cache')))].sort();}
export function explorationTargets(neighbors,trail){return [...new Set(neighbors)].filter(x=>typeof x==='string'&&!trail.includes(x)).sort();}
export function rotatedTargets(neighbors,trail,round=0){const list=explorationTargets(neighbors,trail);const offset=list.length?round%list.length:0;return [...list.slice(offset),...list.slice(0,offset)];}
export function connectedDetails(d){return d?.isConnectedToCurrentServer===true&&d.isOnline!==false;}
// Bitburner 3.0.2 game API response codes, not external network requests.
export function authOutcome(result){
 if(result?.success===true)return 'ok';
 if(result?.code===408)return 'auth-timeout';
 if([351,404,503].includes(result?.code))return 'disconnected';
 return 'auth-failed';
}
export function sessionReady(details){return connectedDetails(details)&&details.hasSession===true;}
// Deterministic game puzzle decoding only. Source: Bitburner v3.0.2,
// src/DarkNet/controllers/ServerGenerator.ts and models/dictionaryData.ts.
// Unknown/ambiguous models, ranges and unsupported encodings stay manual.
// MathML's generated expressions may contain executable-looking text.
// Parse only the arithmetic grammar; never evaluate the clue as JavaScript.
// Accept exact safe-integer intermediate results only, avoiding game parser
// rounding and scientific-notation differences.
export function gameArithmetic(raw){
 if(typeof raw!=='string'||raw.length>512)return null;
 const s=raw.replaceAll('ҳ','*').replaceAll('÷','/').replaceAll('➕','+').replaceAll('➖','-').trim();
 if(!s||!/^[0-9 +*/()\-]+$/.test(s))return null;
 const tokens=s.match(/\d+|[+*/()\-]/g)??[];let i=0;
 if(tokens.length>128)return null;
 const apply=(a,b,op)=>{
  if(a===null||b===null||op==='/'&&b===0)return null;
  const n=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:a/b;
  return Number.isSafeInteger(n)?n:null;
 };
 function atom(depth){
  if(depth>12)return null;
  const t=tokens[i++];
  if(t==='('){const n=sum(depth+1);return tokens[i++]===')'?n:null;}
  return /^\d{1,2}$/.test(t??'')&&Number(t)<=98?Number(t):null;
 }
 function product(depth){
  let n=atom(depth);
  while(n!==null&&(tokens[i]==='*'||tokens[i]==='/')){const op=tokens[i++];n=apply(n,atom(depth),op);}
  return n;
 }
 function sum(depth){
  let n=product(depth);
  while(n!==null&&(tokens[i]==='+'||tokens[i]==='-')){const op=tokens[i++];n=apply(n,product(depth),op);}
  return n;
 }
 const n=sum(0);
 return i===tokens.length&&n!==null&&n!==0?String(n):null;
}

export function puzzleAnswer(d){
 if(!d||!Number.isSafeInteger(d.passwordLength)||d.passwordLength<0||d.passwordLength>64)return null;
 if(d.passwordLength===0)return '';
 const hint=typeof d.passwordHint==='string'&&d.passwordHint.length<=1024?d.passwordHint:'';
 const data=typeof d.data==='string'&&d.data.length<=1024?d.data:'';
 let answer=null;
 switch(d.modelId){
  case 'DeskMemo_3.1':
   answer=/^(?:The password is|The PIN is|Remember to use|It's set to|The key is|The secret is) ([0-9]+)$/.exec(hint)?.[1]??null;break;
  case 'CloudBlare(tm)':
   if(hint==='Type the numbers to prove you are human'&&/^[0-9/\[\]╬╸.\-()*~:;><#\\]+$/.test(data))answer=data.replace(/[^0-9]/g,'');break;
  case '110100100':
   if(hint==='beep boop'&&/^[01]{8}( [01]{8})*$/.test(data))answer=data.split(' ').map(x=>String.fromCharCode(parseInt(x,2))).join('');break;
  case 'BellaCuore': {
   // Range clues have multiple possible answers: never guess.
   if(hint!=="The password is the value of the number '"+data+"'")break;
   if(data==='nulla'){answer='0';break;}
   if(!data||!/^(M{0,3})(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(data))break;
   const values={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};let n=0;
   for(let i=0;i<data.length;i++)n+=values[data[i]]<(values[data[i+1]]??0)?-values[data[i]]:values[data[i]];
   answer=String(n);break;
  }
  case 'PrimeTime 2': {
   if(!/^[0-9]{1,16}$/.test(data)||hint!=='The password is the largest prime factor of '+data)break;
   let n=Number(data),last=1;
   if(!Number.isSafeInteger(n)||n<2)break;
   // Explicit work ceiling avoids blocking the game thread on unknown input.
   for(let f=2;f<=n/f&&f<=100000;f=f===2?3:f+2)while(n%f===0){last=f;n/=f;}
   if(n>1&&n>100001**2)break;
   // Verify primality of the remaining factor within the same ceiling.
   if(n>1){let prime=true;for(let f=2;f<=n/f&&f<=100000;f=f===2?3:f+2)if(n%f===0){prime=false;break;}if(!prime||Math.sqrt(n)>100000)break;last=Math.max(last,n);}
   answer=String(last);break;
  }
  case 'MathML':
   if(hint==='The password is the evaluation of this expression')answer=gameArithmetic(data);
   break;
  case 'OrdoXenos': {
   const parts=data.split(';');if(parts.length!==2)break;
   const [encoded,rawMasks]=parts;
   if(hint!=='XOR mask encrypted password: "'+encoded+'".'||!encoded||encoded.length!==d.passwordLength||!/^[01]{8}( [01]{8})*$/.test(rawMasks))break;
   const masks=rawMasks.split(' ').map(x=>parseInt(x,2));
   if(masks.length!==encoded.length||masks.some(n=>n>31))break;
   answer=encoded.split('').map((ch,i)=>String.fromCharCode(ch.charCodeAt(0)^masks[i])).join('');
   if(!/^[A-Za-z0-9]+$/.test(answer))answer=null;
   break;
  }
  case 'OctantVoxel': {
   const m=/^([0-9]{1,2}),([0-9A-F]{1,32})$/.exec(data);
   if(!m||hint!=='the password is the base '+m[1]+' number '+m[2]+' in base 10')break;
   const base=Number(m[1]);if(base<2||base>16)break;
   let n=0,valid=true;for(const x of m[2]){const digit=parseInt(x,16);if(digit>=base){valid=false;break;}n=n*base+digit;if(!Number.isSafeInteger(n)){valid=false;break;}}
   if(valid)answer=String(n);break;
  }
 }
 if(typeof answer!=='string'||answer.length!==d.passwordLength)return null;
 const format=/^[0-9]+$/.test(answer)?'numeric':/^[A-Za-z]+$/.test(answer)?'alphabetic':/^[A-Za-z0-9]+$/.test(answer)?'alphanumeric':/^-\d+$/.test(answer)&&d.modelId==='MathML'?'ASCII':null;
 return format!==null&&format===d.passwordFormat?answer:null;
}

const RETRY_MS=Object.freeze({'unsupported':300000,'auth-failed':120000,'auth-timeout':30000,'session-lost':15000,'copy-failed':30000,'launch-failed':30000,'disconnected':15000,'deferred':30000,'launched':0});
export function createVisitLedger(record,clock=Date.now){
 const rows=new Map(),now=clock();
 if(record.status==='active'){
  if(!Array.isArray(record.data)||record.data.length>256)throw Error('Invalid Darknet visit ledger');
  for(const r of record.data){
   if(typeof r?.host!=='string'||!r.host||r.host.length>128||!Object.hasOwn(RETRY_MS,r.result)||
      !Number.isSafeInteger(r.at)||r.at<0||r.at>now||rows.has(r.host))throw Error('Invalid Darknet visit entry');
   rows.set(r.host,{host:r.host,result:r.result,at:r.at});
  }
 }else if(!['missing','stale'].includes(record.status))throw Error('Unsafe Darknet visit ledger');
 return {
  eligible(host){const r=rows.get(host);return !r||clock()-r.at>=RETRY_MS[r.result];},
  note(host,result){
   if(typeof host!=='string'||!host||host.length>128||!Object.hasOwn(RETRY_MS,result))return;
   rows.delete(host);rows.set(host,{host,result,at:clock()});
   while(rows.size>256)rows.delete(rows.keys().next().value);
  },
  snapshot(){return [...rows.values()];}
 };
}

// Remote observations are host-local and augmentation-scoped, never copied
// into Home's single-writer state. Store only host names, outcomes and times.
export const LOCAL_VISITS='/BAF/darknet-local-visits.txt';
function visitEpoch(ns){
 const {currentNode,lastNodeReset,lastAugReset}=ns.getResetInfo();
 if(!Number.isSafeInteger(currentNode)||currentNode<1||![lastNodeReset,lastAugReset].every(n=>Number.isFinite(n)&&n>=0))throw Error('Unknown Darknet reset epoch');
 return [currentNode,lastNodeReset,lastAugReset];
}
export function localVisitRecord(raw,host,epoch){
 if(raw===null)return {status:'missing'};
 let d;try{d=JSON.parse(raw);}catch{return {status:'invalid'};}
 if(d?.version!==1||d.host!==host||!Array.isArray(d.epoch)||d.epoch.length!==3||!Number.isSafeInteger(d.epoch[0])||d.epoch[0]<1||!d.epoch.slice(1).every(n=>Number.isFinite(n)&&n>=0)||!Array.isArray(d.rows))return {status:'invalid'};
 if(d.epoch[1]>epoch[1]||d.epoch[2]>epoch[2])return {status:'invalid'};
 return JSON.stringify(d.epoch)===JSON.stringify(epoch)?{status:'active',data:d.rows}:{status:'stale'};
}
export function openLocalVisits(ns,clock=Date.now){
 const host=ns.getHostname();
 if(host==='home')throw Error('Local Darknet inventory is remote only');
 const owner=()=>{
  const rows=ns.ps(host).filter(p=>String(p.filename).replace(/^\//,'')===EXPLORER);
  return rows.length===1&&rows[0].pid===ns.pid&&rows[0].threads===1;
 };
 if(!owner())throw Error('Ambiguous Darknet local inventory owner');
 const epoch=visitEpoch(ns),raw=ns.fileExists(LOCAL_VISITS,host)?ns.read(LOCAL_VISITS):null;
 const ledger=createVisitLedger(localVisitRecord(raw,host,epoch),clock);
 let expected=raw;
 const save=async()=>{
  if(!owner()||JSON.stringify(visitEpoch(ns))!==JSON.stringify(epoch))throw Error('Darknet inventory ownership or epoch changed');
  const current=ns.fileExists(LOCAL_VISITS,host)?ns.read(LOCAL_VISITS):null;
  if(current!==expected)throw Error('Darknet inventory changed');
  const next=JSON.stringify({version:1,host,epoch,rows:ledger.snapshot()});
  await ns.write(LOCAL_VISITS,next,'w');
  if(ns.read(LOCAL_VISITS)!==next)throw Error('Darknet inventory checkpoint unverified');
  expected=next;
 };
 return {eligible:ledger.eligible,note:ledger.note,owner,save,
  async beforeAttempt(target){ledger.note(target,'deferred');await save();}};
}


// Managed sequential DFS shares bounded observations via a child result file.
// No passwords, hints, cache names or shared Netscript ports.
export const GRAPH_LIMIT=256;
export function graphHosts(raw){
 if(typeof raw!=='string'||raw.length>34000)return null;
 let rows;try{rows=JSON.parse(raw);}catch{return null;}
 if(!Array.isArray(rows)||rows.length>GRAPH_LIMIT||rows.some(h=>typeof h!=='string'||!h||h.length>128)||new Set(rows).size!==rows.length)return null;
 return rows;
}
export function graphFile(token){
 return typeof token==='string'&&/^\d+-\d+-\d+$/.test(token)&&token.length<=64?'/BAF/darknet-graph-'+token+'.txt':null;
}
export function mergeGraphResult(raw,token,target,seed){
 let d;try{d=JSON.parse(raw);}catch{return null;}
 const rows=graphHosts(JSON.stringify(d?.hosts));
 if(d?.token!==token||d.host!==target||d.status!=='complete'||!rows||!rows.includes(target)||seed.some(h=>!rows.includes(h)))return null;
 return rows;
}

// v3.0.2 includes blocked RAM in ramUsed; do not subtract it twice.
export function explorerFits(max,used,cost){
 return [max,used,cost].every(Number.isFinite)&&used>=0&&max>=used&&cost>0&&max-used+1e-9>=cost;
}
function remoteExplorerFits(ns,host,target,staged=false){
 try{
  const cost=ns.getScriptRam(EXPLORER,host);
  return explorerFits(ns.getServerMaxRam(target),ns.getServerUsedRam(target),cost)&&(!staged||ns.getScriptRam(EXPLORER,target)===cost);
 }catch{return false;}
}
export const MAX_NEIGHBOR_ATTEMPTS=8;
export const MAX_CACHE_ATTEMPTS=16;
// Exploration rotates through bounded local work; explicit manual collection
// keeps its existing all-cache behavior. Do not persist cache names or secrets.
export function cacheTargets(files,round,limit=MAX_CACHE_ATTEMPTS){
 const sorted=cacheFiles(files);
 if(!Number.isSafeInteger(round)||round<0||!Number.isSafeInteger(limit)||limit<=0||!sorted.length)return [];
 const offset=(round%sorted.length)*(limit%sorted.length)%sorted.length;
 return [...sorted.slice(offset),...sorted.slice(0,offset)].slice(0,limit);
}
// v3.0.2 CacheResult extends CacheReward. Record only explicit rewards;
// WSE, TIX and 4S data are independent flags; never infer 4S TIX access.
export function cacheRewardSummary(r){
 if(r?.success!==true)return [];
 const out=[];
 if(Number.isFinite(r.money)&&r.money>0)out.push('cash 
export async function explore(ns,{depth=2,trail=[],deadline=Date.now()+180000,round=0,parentPid=null,rootPid=parentPid,graph=null}={},report=s=>ns.tprint(s),permitted=()=>true,observation={}){
 // A descendant must observe both its immediate parent and original pass
 // owner. Direct Home children retain the five-argument journal protocol.
 const allowed=()=>Date.now()<deadline&&permitted()&&(parentPid===null||ns.isRunning(parentPid))&&(rootPid===null||rootPid===parentPid||ns.isRunning(rootPid));
 const host=ns.getHostname();if(trail.includes(host)||!allowed())return;
 const visited=[...trail,host];
 if(graph){for(const h of visited)graph.add(h);if(graph.size>GRAPH_LIMIT)return {status:'graph-unverified'};}
 if(ns.dnet.isDarknetServer(host))await collectLocal(ns,host,report,allowed,round);
 if(depth<=0||!allowed())return;
 let launched=0,attempted=0;
 const seen=new Set();
 // Darknet edges mutate during an awaited authentication or child visit.
 // Re-probe at every selection, retaining the local per-pass attempt fence.
 while(launched<2&&attempted<MAX_NEIGHBOR_ATTEMPTS&&allowed()&&(!graph||graph.size<GRAPH_LIMIT)){
  const target=rotatedTargets(ns.dnet.probe(),visited,round).find(h=>!seen.has(h)&&(!graph||!graph.has(h))&&(!observation.eligible||observation.eligible(h)));
  if(target===undefined)break;
  seen.add(target);attempted++;if(graph)graph.add(target);
  try{
   if(observation.beforeAttempt)await observation.beforeAttempt(target);
   if(!allowed())break;
   const d=ns.dnet.getServerDetails(target);
   if(!allowed())break;
   if(!connectedDetails(d)){observation.note?.(target,'disconnected');continue;}
   if(!d.hasSession){
    // Exactly one deterministic game-puzzle answer, never brute force.
    const answer=puzzleAnswer(d);
    if(answer===null){report(`${target}: unsupported or ambiguous puzzle model ${d.modelId??'unknown'}; manual access needed`);observation.note?.(target,'unsupported');continue;}
    if(!allowed())break;
    const result=await ns.dnet.authenticate(target,answer);const outcome=authOutcome(result);if(outcome!=='ok'){report(`${target}: ${outcome}`);observation.note?.(target,outcome);continue;}
   }
   if(!allowed())break;
   const beforeCopy=ns.dnet.getServerDetails(target);
   if(!sessionReady(beforeCopy)){const reason=connectedDetails(beforeCopy)?'session-lost':'disconnected';report(`${target}: ${reason}; deferred`);observation.note?.(target,reason);continue;}
   if(graph&&!remoteExplorerFits(ns,host,target)){report(target+': insufficient or unknown explorer RAM; deferred');observation.note?.(target,'launch-failed');continue;}
   if(!await ns.scp(EXPLORER,target,host)){report(`${target}: worker copy failed`);observation.note?.(target,'copy-failed');continue;}
   if(!allowed())break;
   const beforeLaunch=ns.dnet.getServerDetails(target);
   if(!sessionReady(beforeLaunch)){const reason=connectedDetails(beforeLaunch)?'session-lost':'disconnected';observation.note?.(target,reason);report(`${target}: ${reason}; worker not launched`);continue;}
   if(!allowed())break;
   const token=graph?ns.pid+'-'+deadline+'-'+attempted:null, resultFile=graph?graphFile(token):null,seed=graph?[...graph]:null;
   if(graph&&(!resultFile||ns.fileExists(resultFile,host)||ns.fileExists(resultFile,target)))return {status:'graph-unverified'};
   const args=[depth-1,JSON.stringify(visited),deadline,round,ns.pid,...(graph?[rootPid??ns.pid,token,JSON.stringify(seed)]:parentPid===null?[]:[rootPid??parentPid])];
   if(observation.beforeLaunch)await observation.beforeLaunch(target,args);
   if(!allowed()||(observation.beforeLaunch&&!sessionReady(ns.dnet.getServerDetails(target)))){if(observation.afterExit)await observation.afterExit();break;}
   if(graph&&!remoteExplorerFits(ns,host,target,true)){if(observation.afterExit)await observation.afterExit();observation.note?.(target,'launch-failed');report(target+': explorer RAM changed; deferred');continue;}
   const child=ns.exec(EXPLORER,target,1,...args);
   if(!child){if(observation.afterExit)await observation.afterExit();report(`${target}: worker launch failed (RAM or session)`);observation.note?.(target,'launch-failed');continue;}
   launched++;observation.note?.(target,'launched');report(`${target}: exploration worker started`);
   let cleanupFailed=false;
   try{while(allowed()&&ns.isRunning(child))await ns.sleep(250);}
   finally{
    try{if(ns.isRunning(child)){
     ns.kill(child);
     cleanupFailed=ns.isRunning(child);
     observation.note?.(target,'deferred');
     report(`${target}: ${cleanupFailed?'worker stop unverified; ending this pass':'exploration worker stopped at deadline or interruption'}`);
    }}catch{cleanupFailed=true;observation.note?.(target,'deferred');report(`${target}: worker cleanup unavailable; ending this pass`);}
    if(cleanupFailed)return {status:'cleanup-unverified',childPid:child};
    if(observation.afterExit)await observation.afterExit();
   }
   if(graph){
    // Pull only a verified result from this exact child after observed exit.
    // Missing/changed topology is uncertainty, not permission to revisit.
    if(!allowed())return {status:'graph-unverified'};
    let merged=null;
    try{
     if(sessionReady(ns.dnet.getServerDetails(target))&&!ns.fileExists(resultFile,host)&&ns.fileExists(resultFile,target)&&await ns.scp(resultFile,host,target)){
      merged=mergeGraphResult(ns.read(resultFile),token,target,seed);
     }
    }finally{
     // Names are scoped to this parent/attempt; never remove unrelated files.
     try{if(ns.fileExists(resultFile,host))ns.rm(resultFile,host);}catch{}
     try{if(sessionReady(ns.dnet.getServerDetails(target))&&ns.fileExists(resultFile,target))ns.rm(resultFile,target);}catch{}
    }
    if(!merged)return {status:'graph-unverified'};
    for(const h of merged)graph.add(h);
   }
  }catch(e){observation.note?.(target,'deferred');report(`${target}: exploration deferred: ${String(e)}`);if(observation.beforeLaunch||observation.beforeAttempt||graph)throw e;}
 }
}
export async function main(ns){
 const [depth,raw,deadline,round=0,parentPid=null,rootPid=parentPid,token=null,rawGraph=null]=ns.args;let trail;try{trail=JSON.parse(raw);}catch{return ns.tprint('Invalid explorer trail');}
 const graphMode=ns.args.length===8,seed=graphMode?graphHosts(rawGraph):null,file=graphMode?graphFile(token):null;
 if((!graphMode&&ns.args.length>6)||(graphMode&&(!file||!seed||token.split('-')[0]!==String(parentPid)||token.split('-')[1]!==String(deadline)))||(rootPid!==null&&(!Number.isSafeInteger(rootPid)||rootPid<=0))||(parentPid!==null&&(!Number.isSafeInteger(parentPid)||parentPid<=0))||!Number.isSafeInteger(depth)||depth<0||depth>4||!Array.isArray(trail)||trail.length>5||trail.some(x=>typeof x!=='string'||!x||x.length>128)||new Set(trail).size!==trail.length||(trail.length>1&&parentPid!==null&&!graphMode&&ns.args.length!==6)||!Number.isSafeInteger(round)||round<0||round>1000||!Number.isFinite(deadline)||deadline>Date.now()+180000)return ns.tprint('Invalid explorer parameters');
 try{
  const host=ns.getHostname();
  if(graphMode&&(host==='home'||parentPid===null||rootPid===null||!seed.includes(host)||trail.some(h=>!seed.includes(h))||ns.fileExists(file,host)))return ns.tprint('Invalid explorer graph');
  if(parentPid!==null&&host!=='home'){
   if(!ns.isRunning(parentPid)||!ns.isRunning(rootPid)||Date.now()>=deadline)return;
   const local=openLocalVisits(ns),graph=graphMode?new Set(seed):null;
   let result;
   try{result=await explore(ns,{depth,trail,deadline,round,parentPid,rootPid,graph},s=>ns.tprint(s),local.owner,local);}
   finally{if(local.owner())await local.save();}
   if(graphMode&&!result&&local.owner()&&ns.isRunning(parentPid)&&ns.isRunning(rootPid)&&Date.now()<deadline&&!ns.fileExists(file,host)){
    const raw=JSON.stringify({token,host,status:'complete',hosts:[...graph]});
    await ns.write(file,raw,'w');
    if(ns.read(file)!==raw)throw Error('Graph result write unverified');
   }
  }else await explore(ns,{depth,trail,deadline,round,parentPid,rootPid});
 }catch(e){ns.tprint(`Darknet exploration stopped: ${String(e)}`);}
}
+r.money);
 if(r.wseAccount===true)out.push('WSE account');
 if(r.tixApiAccess===true)out.push('TIX API');
 if(r.fourSigmaData===true)out.push('4S market data');
 const name=s=>typeof s==='string'&&s.length>0&&s.length<=128&&!/[\r\n]/.test(s);
 if(name(r.programName))out.push('program '+r.programName);
 if(name(r.stockSymbol)&&Number.isSafeInteger(r.stockShares)&&r.stockShares>0)out.push('stock '+r.stockSymbol+' x'+r.stockShares);
 if(name(r.augmentationName))out.push('augmentation '+r.augmentationName);
 for(const [key,label] of [['dataFilePaths','data files'],['contractFilePaths','contracts']])if(Array.isArray(r[key])&&r[key].length)out.push(label+' '+r[key].length);
 if(Number.isFinite(r.karmaLoss)&&r.karmaLoss!==0)out.push('karma loss '+r.karmaLoss);
 return out;
}
export async function collectLocal(ns,host,report,permitted=()=>true,round=null){
 let collected=0;if(!permitted())return collected;
 const files=ns.ls(host),targets=round===null?cacheFiles(files):cacheTargets(files,round);
 if(!targets.length){report('Cache scan: '+host+' | none found');return 0;}
 for(const file of targets){
  if(!permitted())break;
  try{const result=await ns.dnet.openCache(file);
   if(result?.success===true){collected++;const rewards=cacheRewardSummary(result);report(`Cache collected: ${host}/${file}${rewards.length?' | '+rewards.join(' | '):' | reward details unavailable'}`);}
   else report(`Cache result unverified: ${host}/${file}`);
  }catch(e){report(`Cache unavailable: ${host}/${file}: ${String(e)}`);}
 }
 report('Cache scan: '+host+' | '+collected+'/'+targets.length+' collected');
 return collected;
}
export async function explore(ns,{depth=2,trail=[],deadline=Date.now()+180000,round=0,parentPid=null,rootPid=parentPid,graph=null}={},report=s=>ns.tprint(s),permitted=()=>true,observation={}){
 // A descendant must observe both its immediate parent and original pass
 // owner. Direct Home children retain the five-argument journal protocol.
 const allowed=()=>Date.now()<deadline&&permitted()&&(parentPid===null||ns.isRunning(parentPid))&&(rootPid===null||rootPid===parentPid||ns.isRunning(rootPid));
 const host=ns.getHostname();if(trail.includes(host)||!allowed())return;
 const visited=[...trail,host];
 if(graph){for(const h of visited)graph.add(h);if(graph.size>GRAPH_LIMIT)return {status:'graph-unverified'};}
 if(ns.dnet.isDarknetServer(host))await collectLocal(ns,host,report,allowed,round);
 if(depth<=0||!allowed())return;
 let launched=0,attempted=0;
 const seen=new Set();
 // Darknet edges mutate during an awaited authentication or child visit.
 // Re-probe at every selection, retaining the local per-pass attempt fence.
 while(launched<2&&attempted<MAX_NEIGHBOR_ATTEMPTS&&allowed()&&(!graph||graph.size<GRAPH_LIMIT)){
  const target=rotatedTargets(ns.dnet.probe(),visited,round).find(h=>!seen.has(h)&&(!graph||!graph.has(h))&&(!observation.eligible||observation.eligible(h)));
  if(target===undefined)break;
  seen.add(target);attempted++;if(graph)graph.add(target);
  try{
   if(observation.beforeAttempt)await observation.beforeAttempt(target);
   if(!allowed())break;
   const d=ns.dnet.getServerDetails(target);
   if(!allowed())break;
   if(!connectedDetails(d)){observation.note?.(target,'disconnected');continue;}
   if(!d.hasSession){
    // Exactly one deterministic game-puzzle answer, never brute force.
    const answer=puzzleAnswer(d);
    if(answer===null){report(`${target}: unsupported or ambiguous puzzle model ${d.modelId??'unknown'}; manual access needed`);observation.note?.(target,'unsupported');continue;}
    if(!allowed())break;
    const result=await ns.dnet.authenticate(target,answer);const outcome=authOutcome(result);if(outcome!=='ok'){report(`${target}: ${outcome}`);observation.note?.(target,outcome);continue;}
   }
   if(!allowed())break;
   const beforeCopy=ns.dnet.getServerDetails(target);
   if(!sessionReady(beforeCopy)){const reason=connectedDetails(beforeCopy)?'session-lost':'disconnected';report(`${target}: ${reason}; deferred`);observation.note?.(target,reason);continue;}
   if(graph&&!remoteExplorerFits(ns,host,target)){report(target+': insufficient or unknown explorer RAM; deferred');observation.note?.(target,'launch-failed');continue;}
   if(!await ns.scp(EXPLORER,target,host)){report(`${target}: worker copy failed`);observation.note?.(target,'copy-failed');continue;}
   if(!allowed())break;
   const beforeLaunch=ns.dnet.getServerDetails(target);
   if(!sessionReady(beforeLaunch)){const reason=connectedDetails(beforeLaunch)?'session-lost':'disconnected';observation.note?.(target,reason);report(`${target}: ${reason}; worker not launched`);continue;}
   if(!allowed())break;
   const token=graph?ns.pid+'-'+deadline+'-'+attempted:null, resultFile=graph?graphFile(token):null,seed=graph?[...graph]:null;
   if(graph&&(!resultFile||ns.fileExists(resultFile,host)||ns.fileExists(resultFile,target)))return {status:'graph-unverified'};
   const args=[depth-1,JSON.stringify(visited),deadline,round,ns.pid,...(graph?[rootPid??ns.pid,token,JSON.stringify(seed)]:parentPid===null?[]:[rootPid??parentPid])];
   if(observation.beforeLaunch)await observation.beforeLaunch(target,args);
   if(!allowed()||(observation.beforeLaunch&&!sessionReady(ns.dnet.getServerDetails(target)))){if(observation.afterExit)await observation.afterExit();break;}
   if(graph&&!remoteExplorerFits(ns,host,target,true)){if(observation.afterExit)await observation.afterExit();observation.note?.(target,'launch-failed');report(target+': explorer RAM changed; deferred');continue;}
   const child=ns.exec(EXPLORER,target,1,...args);
   if(!child){if(observation.afterExit)await observation.afterExit();report(`${target}: worker launch failed (RAM or session)`);observation.note?.(target,'launch-failed');continue;}
   launched++;observation.note?.(target,'launched');report(`${target}: exploration worker started`);
   let cleanupFailed=false;
   try{while(allowed()&&ns.isRunning(child))await ns.sleep(250);}
   finally{
    try{if(ns.isRunning(child)){
     ns.kill(child);
     cleanupFailed=ns.isRunning(child);
     observation.note?.(target,'deferred');
     report(`${target}: ${cleanupFailed?'worker stop unverified; ending this pass':'exploration worker stopped at deadline or interruption'}`);
    }}catch{cleanupFailed=true;observation.note?.(target,'deferred');report(`${target}: worker cleanup unavailable; ending this pass`);}
    if(cleanupFailed)return {status:'cleanup-unverified',childPid:child};
    if(observation.afterExit)await observation.afterExit();
   }
   if(graph){
    // Pull only a verified result from this exact child after observed exit.
    // Missing/changed topology is uncertainty, not permission to revisit.
    if(!allowed())return {status:'graph-unverified'};
    let merged=null;
    try{
     if(sessionReady(ns.dnet.getServerDetails(target))&&!ns.fileExists(resultFile,host)&&ns.fileExists(resultFile,target)&&await ns.scp(resultFile,host,target)){
      merged=mergeGraphResult(ns.read(resultFile),token,target,seed);
     }
    }finally{
     // Names are scoped to this parent/attempt; never remove unrelated files.
     try{if(ns.fileExists(resultFile,host))ns.rm(resultFile,host);}catch{}
     try{if(sessionReady(ns.dnet.getServerDetails(target))&&ns.fileExists(resultFile,target))ns.rm(resultFile,target);}catch{}
    }
    if(!merged)return {status:'graph-unverified'};
    for(const h of merged)graph.add(h);
   }
  }catch(e){observation.note?.(target,'deferred');report(`${target}: exploration deferred: ${String(e)}`);if(observation.beforeLaunch||observation.beforeAttempt||graph)throw e;}
 }
}
export async function main(ns){
 const [depth,raw,deadline,round=0,parentPid=null,rootPid=parentPid,token=null,rawGraph=null]=ns.args;let trail;try{trail=JSON.parse(raw);}catch{return ns.tprint('Invalid explorer trail');}
 const graphMode=ns.args.length===8,seed=graphMode?graphHosts(rawGraph):null,file=graphMode?graphFile(token):null;
 if((!graphMode&&ns.args.length>6)||(graphMode&&(!file||!seed||token.split('-')[0]!==String(parentPid)||token.split('-')[1]!==String(deadline)))||(rootPid!==null&&(!Number.isSafeInteger(rootPid)||rootPid<=0))||(parentPid!==null&&(!Number.isSafeInteger(parentPid)||parentPid<=0))||!Number.isSafeInteger(depth)||depth<0||depth>4||!Array.isArray(trail)||trail.length>5||trail.some(x=>typeof x!=='string'||!x||x.length>128)||new Set(trail).size!==trail.length||(trail.length>1&&parentPid!==null&&!graphMode&&ns.args.length!==6)||!Number.isSafeInteger(round)||round<0||round>1000||!Number.isFinite(deadline)||deadline>Date.now()+180000)return ns.tprint('Invalid explorer parameters');
 try{
  const host=ns.getHostname();
  if(graphMode&&(host==='home'||parentPid===null||rootPid===null||!seed.includes(host)||trail.some(h=>!seed.includes(h))||ns.fileExists(file,host)))return ns.tprint('Invalid explorer graph');
  if(parentPid!==null&&host!=='home'){
   if(!ns.isRunning(parentPid)||!ns.isRunning(rootPid)||Date.now()>=deadline)return;
   const local=openLocalVisits(ns),graph=graphMode?new Set(seed):null;
   let result;
   try{result=await explore(ns,{depth,trail,deadline,round,parentPid,rootPid,graph},s=>ns.tprint(s),local.owner,local);}
   finally{if(local.owner())await local.save();}
   if(graphMode&&!result&&local.owner()&&ns.isRunning(parentPid)&&ns.isRunning(rootPid)&&Date.now()<deadline&&!ns.fileExists(file,host)){
    const raw=JSON.stringify({token,host,status:'complete',hosts:[...graph]});
    await ns.write(file,raw,'w');
    if(ns.read(file)!==raw)throw Error('Graph result write unverified');
   }
  }else await explore(ns,{depth,trail,deadline,round,parentPid,rootPid});
 }catch(e){ns.tprint(`Darknet exploration stopped: ${String(e)}`);}
}
