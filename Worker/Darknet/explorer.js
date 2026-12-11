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
export function gameArithmetic(raw,allowFraction=false){
 if(typeof raw!=='string'||raw.length>512)return null;
 const s=raw.replaceAll('ҳ','*').replaceAll('÷','/').replaceAll('➕','+').replaceAll('➖','-').trim();
 if(!s||!/^[0-9 +*/()\-]+$/.test(s))return null;
 const tokens=s.match(/\d+|[+*/()\-]/g)??[];let i=0;
 if(tokens.length>128)return null;
 const apply=(a,b,op)=>{
  if(a===null||b===null||op==='/'&&b===0)return null;
  const n=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:a/b;
  return (allowFraction?Number.isFinite(n)&&Math.abs(n)<=Number.MAX_SAFE_INTEGER:Number.isSafeInteger(n))?n:null;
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

// Finite, game-generated v3.0.2 puzzle catalogs. Select only a unique
// candidate matching the in-game hint, length and format; no retry guessing.
function uniqueGameCandidate(words,d){
 const format=s=>/^[0-9]+$/.test(s)?'numeric':/^[A-Za-z]+$/.test(s)?'alphabetic':/^[A-Za-z0-9]+$/.test(s)?'alphanumeric':'ASCII';
 const matches=words.filter(s=>s.length===d.passwordLength&&format(s)===d.passwordFormat);
 return matches.length===1?matches[0]:null;
}
export function puzzleAnswer(d){
 if(!d||!Number.isSafeInteger(d.passwordLength)||d.passwordLength<0||d.passwordLength>64)return null;
 if(d.passwordLength===0)return '';
 const hint=typeof d.passwordHint==='string'&&d.passwordHint.length<=1024?d.passwordHint:'';
 const data=typeof d.data==='string'&&d.data.length<=1024?d.data:'';
 let answer=null;
 switch(d.modelId){
  case 'FreshInstall_1.0':
   if(["The password is the default password","It's still the default","The default password is set","I never changed the password","It's still the factory settings"].includes(hint))answer=uniqueGameCandidate(['admin','password','0000','12345'],d);
   break;
  case 'EuroZone Free':
   if(hint==='My favorite EU country')answer=uniqueGameCandidate(GAME_COUNTRIES,d);
   break;
  case 'Laika4':
   if(["It's my dog's name","It's the dog's name","my first dog's name"].includes(hint))answer=uniqueGameCandidate(['fido','spot','rover','max'],d);
   break;
  case 'PHP 5.4':
   // Sorted clues only determine the original when all digits are equal.
   if(/^[0-9]{1,9}$/.test(data)&&new Set(data).size===1&&["The password is shuffled","The key is made from","I accidentally sorted the password:","The PIN uses"].some(p=>hint===p+' '+data))answer=data;
   break;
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
   if(hint==='The password is the evaluation of this expression')answer=gameArithmetic(data,true);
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
   const m=/^([0-9]{1,2}(?:\.[0-9]{1,15})?),([0-9A-G]{1,32}(?:\.[0-9A-G]{1,64})?)$/.exec(data);
   if(!m||hint!=='the password is the base '+m[1]+' number '+m[2]+' in base 10')break;
   const base=Number(m[1]);if(base<2||base>17.6)break;
   if(Number.isInteger(base)&&m[2].includes('.'))break;
   const [whole,fraction='']=m[2].split('.');let n=0,valid=true;
   for(let i=0;i<whole.length+fraction.length;i++){const digit=parseInt((whole+fraction)[i],36);if(!Number.isInteger(digit)||digit>=base){valid=false;break;}n+=digit*base**(whole.length-i-1);}
   const rounded=Math.round(n);
   if(valid&&Number.isSafeInteger(rounded)&&rounded>0&&Math.abs(n-rounded)<0.001)answer=String(rounded);break;
  }
 }
 if(typeof answer!=='string'||answer.length!==d.passwordLength)return null;
 const format=/^[0-9]+$/.test(answer)?'numeric':/^[A-Za-z]+$/.test(answer)?'alphabetic':/^[A-Za-z0-9]+$/.test(answer)?'alphanumeric':/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(answer)&&d.modelId==='MathML'||d.modelId==='EuroZone Free'&&/^[A-Za-z ]+$/.test(answer)?'ASCII':null;
 return format!==null&&format===d.passwordFormat?answer:null;
}

// Bounded numeric guessing minigames in Bitburner v3.0.2.
export const NUMBER_PUZZLE_STEPS=10;
function romanGameNumber(s){
 if(s==='nulla')return 0;
 if(typeof s!=='string'||!s||!/^(M{0,6})(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s))return null;
 const v={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};let n=0;
 for(let i=0;i<s.length;i++)n+=v[s[i]]<(v[s[i+1]]??0)?-v[s[i]]:v[s[i]];
 return n;
}
export function numberPuzzleRange(d){
 if(d?.passwordFormat!=='numeric'||!Number.isSafeInteger(d.passwordLength)||d.passwordLength<1||d.passwordLength>4)return null;
 let lo=d.passwordLength===1?0:10**(d.passwordLength-1),hi=10**d.passwordLength-1;
 if(d.modelId==='AccountsManager_4.2'){
  if(d.passwordHint!=='The password is a number between 0 and '+(hi+1)||d.data!=='')return null;
 }else if(d.modelId==='BellaCuore'){
  if(typeof d.data!=='string'||d.data.length>64)return null;
  const parts=d.data.split(',');if(parts.length!==2||d.passwordHint!=="The password is between '"+parts[0]+"' and '"+parts[1]+"'")return null;
  const min=romanGameNumber(parts[0]),max=romanGameNumber(parts[1]);if(min===null||max===null||min>max)return null;
  lo=Math.max(lo,min);hi=Math.min(hi,max);
 }else return null;
 return lo<=hi&&hi-lo<1024?{lo,hi}:null;
}
export function numberPuzzleDirection(logs,model,guess){
 if(!Array.isArray(logs)||logs.length>16)return null;
 const found=new Set();
 for(const raw of logs){
  if(typeof raw!=='string'||raw.length>2048)continue;
  let d;try{d=JSON.parse(raw);}catch{continue;}
  if(d?.code!==401||d.passwordAttempted!==guess)continue;
  const direction=model==='AccountsManager_4.2'?(d.data==='Higher'?1:d.data==='Lower'?-1:null):model==='BellaCuore'?(d.data==='PARUM BREVIS'?1:d.data==='ALTUS NIMIS'?-1:null):null;
  if(direction!==null)found.add(direction);
 }
 return found.size===1?[...found][0]:null;
}
export async function playNumberPuzzle(ns,target,d,allowed){
 const range=numberPuzzleRange(d);if(!range)return 'unsupported';
 let {lo,hi}=range;
 const same=()=>{if(!allowed())return false;const fresh=ns.dnet.getServerDetails(target);return connectedDetails(fresh)&&fresh.modelId===d.modelId&&fresh.passwordHint===d.passwordHint&&fresh.data===d.data&&fresh.passwordLength===d.passwordLength&&fresh.passwordFormat===d.passwordFormat;};
 for(let step=0;step<NUMBER_PUZZLE_STEPS&&lo<=hi;step++){
  if(!same())return 'deferred';
  const guess=String(Math.floor((lo+hi)/2));
  const outcome=authOutcome(await ns.dnet.authenticate(target,guess));
  if(outcome!=='auth-failed')return outcome;
  if(lo===hi||!same())return 'auth-failed';
  const feedback=await ns.dnet.heartbleed(target,{peek:true,logsToCapture:16});
  if(!same()||feedback?.success!==true)return 'deferred';
  const direction=numberPuzzleDirection(feedback.logs,d.modelId,guess);
  if(direction===null)return 'deferred';
  if(direction===1)lo=Number(guess)+1;else hi=Number(guess)-1;
 }
 return 'auth-failed';
}

// Bounded finite-domain logic puzzles from Bitburner v3.0.2.
// Use the game model's clue grammar and exact feedback, never external inputs.
export const FINITE_GAME_LIMIT=900, FINITE_GAME_STEPS=10;
const gameAlphabetic=s=>/^[A-Za-z]+$/.test(s);
const gameFormat=s=>/^[0-9]+$/.test(s)?'numeric':gameAlphabetic(s)?'alphabetic':/^[A-Za-z0-9]+$/.test(s)?'alphanumeric':'ASCII';
const GAME_COUNTRIES=['Austria','Belgium','Bulgaria','Croatia','Republic of Cyprus','Czech Republic','Denmark','Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy','Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal','Romania','Slovakia','Slovenia','Spain','Sweden'];
export function finiteGamePlan(d){
 if(!d||!Number.isSafeInteger(d.passwordLength)||d.passwordLength<1||d.passwordLength>64)return null;
 const {modelId,passwordHint:hint,passwordLength:n,passwordFormat:format,data}=d;
 const filter=rows=>rows.filter(x=>x.length===n&&gameFormat(x)===format);
 let values=null,kind='direct';
 if(modelId==='Laika4'&&["It's my dog's name","It's the dog's name","my first dog's name"].includes(hint))values=filter(['fido','spot','rover','max']);
 else if(modelId==='EuroZone Free'&&hint==='My favorite EU country')values=filter(GAME_COUNTRIES);
 else if(modelId==='PHP 5.4'&&format==='numeric'&&typeof data==='string'&&/^[0-9]{1,9}$/.test(data)&&data.length===n&&data===[...data].sort().join('')&&["The password is shuffled","The key is made from","I accidentally sorted the password:","The PIN uses"].some(p=>hint===p+' '+data)){
  values=[];
  const permute=(prefix,remaining)=>{
   if(values.length>FINITE_GAME_LIMIT)return;
   if(!remaining.length){values.push(prefix);return;}
   for(let i=0;i<remaining.length;i++){
    if(i&&remaining[i]===remaining[i-1]||!prefix&&n>1&&remaining[i]==='0')continue;
    permute(prefix+remaining[i],remaining.slice(0,i)+remaining.slice(i+1));
    if(values.length>FINITE_GAME_LIMIT)return;
   }
  };
  permute('',data);
  if(n>=5)kind='rms';
 }else if(format==='numeric'&&n<=3){
  const model={
   'DeepGreen':['Only a true master may pass','mastermind'],
   'NIL':["you are one who's'nt authorized",'positions'],
   'RateMyPix.Auth':['!!🌶️!!','count'],
   'Factori-Os':['The password is divisible by 1 ;)','divisibility'],
   'BigMo%od':['(password % n) % (n % 32)','modulo'],
   'KingOfTheHill':['Ascend the highest mountain!','direct']
  }[modelId];
  if(model&&hint===model[0])kind=model[1];
  else if(modelId==='2G_cellular'&&["I thought about it for some time, but that is not the password.","I spent a while on it, but that's not right","I considered it for a bit, but that's not it","I spent some time on it, but that's not the password"].includes(hint))kind='prefix';
  else return null;
  const lo=n===1?0:10**(n-1),hi=10**n-1;
  if(kind==='direct'&&hi-lo+1>FINITE_GAME_STEPS)return null;
  values=Array.from({length:hi-lo+1},(_,i)=>String(lo+i));
 }
 return values&&values.length&&values.length<=FINITE_GAME_LIMIT?{kind,values}:null;
}
// Pure model-specific puzzle scoring. Null means a malformed query, not zero.
export function finiteGameScore(kind,value,guess){
 const v=Number(value),g=Number(guess);
 if(kind==='divisibility')return g>0?String(v%g===0):null;
 if(kind==='modulo')return g>0?String((v%g)%(((g-1)%32)+1)):null;
 if(kind==='rms'){
  if(value.length!==guess.length)return null;
  return Math.sqrt([...value].reduce((sum,c,i)=>sum+(Number(c)-Number(guess[i]))**2,0)/value.length).toFixed(3);
 }
 if(value.length!==guess.length)return null;
 const matches=[...value].map((c,i)=>c===guess[i]);
 const exact=matches.filter(Boolean).length;
 if(kind==='positions')return matches.map(x=>x?'yes':"yesn't").join(',');
 if(kind==='count')return String(exact);
 if(kind==='prefix')return String(matches.indexOf(false));
 if(kind==='mastermind'){
  const a=[...value].filter((_,i)=>!matches[i]),b=[...guess].filter((_,i)=>!matches[i]);let misplaced=0;
  for(const c of a){const i=b.indexOf(c);if(i>=0){b.splice(i,1);misplaced++;}}
  return exact+','+misplaced;
 }
 return null;
}
export function finiteGameFeedback(logs,kind,guess,n,clue){
 if(!Array.isArray(logs)||logs.length>16)return null;
 const found=new Set();
 for(const raw of logs){
  if(typeof raw!=='string'||raw.length>2048)continue;
  let d;try{d=JSON.parse(raw);}catch{continue;}
  if(d?.code!==401||d.passwordAttempted!==guess)continue;
  let v=null;
  if(kind==='mastermind'&&/^\d+,\d+$/.test(d.data??'')){
   const [a,b]=d.data.split(',').map(Number);if(a>=0&&b>=0&&a+b<=n)v=d.data;
  }else if(kind==='positions'&&typeof d.data==='string'){
   const a=d.data.split(',');if(a.length===n&&a.every(x=>x==='yes'||x==="yesn't"))v=d.data;
  }else if(kind==='count'&&typeof d.data==='string'){
   const a=d.data.split('/');if(a.length===2&&a[1]===String(n)){const count=a[0]==='0'?0:a[0].split('🌶️').length-1;if(count<=n&&(count===0?a[0]==='0':a[0]==='🌶️'.repeat(count)))v=String(count);}
  }else if(kind==='prefix'&&typeof d.message==='string'){
   const m=/^Found a mismatch while checking each character \((\d+)\)$/.exec(d.message);if(m&&Number(m[1])<n)v=m[1];
  }else if(kind==='rms'&&typeof d.data==='string'&&d.data.startsWith(clue+'; RMS Deviation:')){
   const x=d.data.slice(clue.length+'; RMS Deviation:'.length);if(/^\d\.\d{3}$/.test(x))v=x;
  }else if(kind==='divisibility'&&(d.data==='true'||d.data==='false'))v=d.data;
  else if(kind==='modulo'&&typeof d.data==='string'&&/^(?:0|[1-9]\d?)$/.test(d.data)&&Number(d.data)<32)v=d.data;
  if(v!==null)found.add(v);
 }
 return found.size===1?[...found][0]:null;
}
function gameProbe(values,kind,round,used){
 const choices=[];
 // Sample at most 16 candidates, choose a query that splits the current
 // finite game domain; deterministic rotation prevents identical tie order.
 for(let i=0;i<Math.min(16,values.length);i++){
  const x=values[(Math.floor(i*values.length/Math.min(16,values.length))+round)%values.length];
  if(!used.has(x))choices.push(x);
 }
 if(kind==='divisibility'||kind==='modulo')for(const x of ['2','3','5','7','11','13','17','19','23','29','31','32'])if(!used.has(x))choices.push(x);
 let best=values.find(x=>!used.has(x))??null,worst=Infinity;
 for(const guess of choices){
  const bins=new Map();for(const x of values){const score=finiteGameScore(kind,x,guess);bins.set(score,(bins.get(score)??0)+1);}
  const largest=Math.max(...bins.values());if(largest<worst){worst=largest;best=guess;}
 }
 return best;
}
export async function playFiniteGamePuzzle(ns,target,d,allowed,round=0){
 const plan=finiteGamePlan(d);if(!plan)return 'unsupported';
 let values=plan.values.slice(),kind=plan.kind;
 const same=()=>{if(!allowed())return false;const fresh=ns.dnet.getServerDetails(target);return connectedDetails(fresh)&&fresh.modelId===d.modelId&&fresh.passwordHint===d.passwordHint&&fresh.data===d.data&&fresh.passwordLength===d.passwordLength&&fresh.passwordFormat===d.passwordFormat;};
 const used=new Set();
 if(kind==='direct'){const offset=round%values.length;values=[...values.slice(offset),...values.slice(0,offset)];}
 for(let step=0;step<FINITE_GAME_STEPS&&values.length;step++){
  if(!same())return 'deferred';
  const guess=kind==='direct'||values.length===1?values[0]:gameProbe(values,kind,round,used);
  if(guess===null||used.has(guess))return 'deferred';
  used.add(guess);
  const result=await ns.dnet.authenticate(target,guess),outcome=authOutcome(result);
  if(outcome!=='auth-failed')return outcome;
  if(result?.code!==401||!same())return 'deferred';
  values=values.filter(x=>x!==guess);
  if(!values.length)return 'auth-failed';
  if(kind==='direct')continue;
  if(step+1>=FINITE_GAME_STEPS)return 'deferred';
  const feedback=await ns.dnet.heartbleed(target,{peek:true,logsToCapture:16});
  if(!same()||feedback?.success!==true)return 'deferred';
  const score=finiteGameFeedback(feedback.logs,kind,guess,d.passwordLength,d.data);
  if(score===null)return 'deferred';
  values=values.filter(x=>finiteGameScore(kind,x,guess)===score);
  if(!values.length)return 'deferred';
 }
 return 'deferred';
}

// Special game models, only in the simulated Bitburner network.
export const LAB_MOVE_LIMIT=128;
const LAB_DIRS=[['north',0,-2],['east',2,0],['south',0,2],['west',-2,0]];
const validLabCoords=a=>Array.isArray(a)&&a.length===2&&a.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=4096&&n%2===1);
export function labView(data,coords){
 if(typeof data!=='string'||!validLabCoords(coords))return null;
 const rows=data.split('\n');
 if(rows.length!==3||rows.some(row=>row.length!==3||!/^[ █@]{3}$/.test(row))||rows[1][1]!=='@')return null;
 return {coords,north:rows[0][1]===' ',east:rows[1][2]===' ',south:rows[2][1]===' ',west:rows[1][0]===' '};
}
function validLabReport(view){return view?.success===true&&validLabCoords(view.coords)&&LAB_DIRS.every(([name])=>typeof view[name]==='boolean');}
export function labStep(view,visited,stack){
 if(!validLabCoords(view?.coords)||!LAB_DIRS.every(([name])=>typeof view[name]==='boolean'))return null;
 const [x,y]=view.coords;
 const options=LAB_DIRS.filter(([name,dx,dy])=>view[name]&&validLabCoords([x+dx,y+dy])).map(([name,dx,dy])=>({name,coords:[x+dx,y+dy]}));
 const forward=options.find(o=>!visited.has(o.coords.join(',')));
 if(forward)return {...forward,back:false};
 const previous=stack.at(-1);
 const back=previous&&options.find(o=>o.coords[0]===previous[0]&&o.coords[1]===previous[1]);
 return back?{...back,back:true}:null;
}
export async function playLabyrinth(ns,target,d,allowed){
 if(d?.modelId!=='(The Labyrinth)'||!ns.dnet.isDarknetServer(ns.getHostname()))return 'unsupported';
 const same=()=>allowed()&&(()=>{const x=ns.dnet.getServerDetails(target);return connectedDetails(x)&&x.modelId===d.modelId&&x.depth===d.depth&&x.passwordHint===d.passwordHint;})();
 if(!same())return 'deferred';
 let view=await ns.dnet.labreport();
 if(!same()||!validLabReport(view))return 'deferred';
 const visited=new Set([view.coords.join(',')]),stack=[];
 for(let i=0;i<LAB_MOVE_LIMIT;i++){
  if(!same())return 'deferred';
  const step=labStep(view,visited,stack);
  if(!step)return 'deferred';
  const result=await ns.dnet.authenticate(target,'go '+step.name);
  if(!same())return 'deferred';
  if(result?.success===true)return sessionReady(ns.dnet.getServerDetails(target))?'ok':'session-lost';
  if([351,404,408,503].includes(result?.code))return authOutcome(result);
  if(result?.code!==401||result.message!=='You have moved to '+step.coords.join(',')+'.')return 'deferred';
  const fresh=labView(result.data,step.coords);if(!fresh)return 'deferred';
  if(step.back)stack.pop();else stack.push(view.coords);
  visited.add(step.coords.join(','));view=fresh;
 }
 return 'deferred';
}
export function specialGamePlan(d){
 if(!d||!Number.isSafeInteger(d.passwordLength)||d.passwordLength<1||d.passwordLength>64)return null;
 if(d.modelId==='Pr0verFl0'&&d.passwordLength>=4&&d.passwordLength<=7&&['numeric','alphabetic','alphanumeric'].includes(d.passwordFormat)&&d.passwordHint==='Warning: password buffer is '+d.passwordLength+' bytes')return 'buffer-game';
 if(d.modelId==='OpenWebAccessPoint'&&d.passwordHint==="(I'm busy browsing social media at the cafe)"&&d.passwordLength<=10&&['numeric','alphabetic','alphanumeric'].includes(d.passwordFormat))return 'packet-game';
 if(d.modelId==='NIL'&&d.passwordHint==="you are one who's'nt authorized"&&d.passwordFormat==='numeric'&&d.passwordLength>=4&&d.passwordLength<=15)return 'position-game';
 return null;
}
// Only the exact synthetic login announcement from packetSniffing.ts.
// Do not scan arbitrary files, network traffic, unrelated logs or prefixes.
export function gamePacketClue(logs,d){
 if(!Array.isArray(logs)||logs.length>16)return null;
 const matches=new Set();
 for(const row of logs){
  if(typeof row!=='string'||row.length>256)continue;
  const m=/^Logging in with passcode: ([A-Za-z0-9]{1,10}) \.\.\.$/.exec(row);
  if(m&&m[1].length===d.passwordLength&&gameFormat(m[1])===d.passwordFormat)matches.add(m[1]);
 }
 return matches.size===1?[...matches][0]:null;
}
export async function playSpecialGamePuzzle(ns,target,d,allowed){
 const kind=specialGamePlan(d);if(!kind)return 'unsupported';
 const same=()=>allowed()&&(()=>{const fresh=ns.dnet.getServerDetails(target);return connectedDetails(fresh)&&fresh.modelId===d.modelId&&fresh.passwordHint===d.passwordHint&&fresh.data===d.data&&fresh.passwordLength===d.passwordLength&&fresh.passwordFormat===d.passwordFormat;})();
 if(!same())return 'deferred';
 if(kind==='buffer-game'){
  // v3.0.2 simulated two equal text fields; not a real memory operation.
  const move='■'.repeat(d.passwordLength*2);
  return authOutcome(await ns.dnet.authenticate(target,move));
 }
 if(kind==='packet-game'){
  const feedback=await ns.dnet.heartbleed(target,{peek:true,logsToCapture:16});
  if(!same()||feedback?.success!==true)return 'deferred';
  const answer=gamePacketClue(feedback.logs,d);
  return answer===null?'deferred':authOutcome(await ns.dnet.authenticate(target,answer));
 }
 // Numeric position-matching puzzle: nine game feedback rounds at most,
 // followed by a final game answer. No search over arbitrary strings.
 const positions=Array(d.passwordLength).fill(null);
 for(let digit=0;digit<9;digit++){
  if(!same())return 'deferred';
  const guess=String(digit).repeat(d.passwordLength);
  const result=await ns.dnet.authenticate(target,guess),outcome=authOutcome(result);
  if(outcome!=='auth-failed')return outcome;
  if(result?.code!==401||!same())return 'deferred';
  const feedback=await ns.dnet.heartbleed(target,{peek:true,logsToCapture:16});
  if(!same()||feedback?.success!==true)return 'deferred';
  const score=finiteGameFeedback(feedback.logs,'positions',guess,d.passwordLength,d.data);
  if(score===null)return 'deferred';
  const rows=score.split(',');
  for(let i=0;i<rows.length;i++)if(rows[i]==='yes'){
   if(positions[i]!==null&&positions[i]!==String(digit))return 'deferred';
   positions[i]=String(digit);
  }
  if(positions.every(x=>x!==null))break;
 }
 const answer=positions.map(x=>x??'9').join('');
 if(answer[0]==='0'||!same())return 'deferred';
 return authOutcome(await ns.dnet.authenticate(target,answer));
}

// Bitburner v3.0.2 generated .data.txt files only (effects/effects.ts).
// The game itself retains these files on the originating server. Rebuild the
// bounded local candidate list from them each pass; never ingest arbitrary
// files, external credentials or log raw candidate values.
const GAME_CLUE_FILES=Object.freeze(['secrets','password','key','credentials','login','admin','root','access'].map(x=>x+'.data.txt'));
const validGameWord=s=>typeof s==='string'&&s.length>0&&s.length<=50&&!/[\r\n\x00-\x1f]/.test(s);
export function gameNoteClues(files){
 const named=[],nearby=[],common=[];
 for(const {name,text} of files.slice(0,8)){
  if(!GAME_CLUE_FILES.includes(String(name).replace(/^\//,''))||typeof text!=='string'||text.length>2048)continue;
  const exact=/^Server: ([^\r\n ]{1,128}) Password: "([^\r\n]*)"$/.exec(text);
  if(exact&&validGameWord(exact[2])){named.push({host:exact[1],word:exact[2]});continue;}
  const neighbor=/^Remember this password: ([^\r\n]+)$/.exec(text);
  if(neighbor&&validGameWord(neighbor[1])){nearby.push(neighbor[1]);continue;}
  const prefix='Some common passwords include ';
  if(text.startsWith(prefix)){const words=text.slice(prefix.length).split(', ');if(words.length<=15&&words.every(validGameWord))common.push(...words);}
 }
 return {named,nearby:[...new Set(nearby)],common:[...new Set(common)].slice(0,120)};
}
export function gameClueCandidate(clues,target,d,round=0){
 if(!d||!Number.isSafeInteger(d.passwordLength)||d.passwordLength<1||d.passwordLength>50||!Number.isSafeInteger(round)||round<0)return null;
 // Game formats are checked conservatively; unsupported characters remain manual.
 const fits=s=>validGameWord(s)&&s.length===d.passwordLength&&(/^[0-9]+$/.test(s)?'numeric':/^[A-Za-z]+$/.test(s)?'alphabetic':/^[A-Za-z0-9]+$/.test(s)?'alphanumeric':/^[\x20-\x7e]+$/.test(s)?'ASCII':null)===d.passwordFormat;
 const specific=[...new Set(clues.named.filter(x=>x.host===target).map(x=>x.word).filter(fits))];
 const adjacent=clues.nearby.filter(fits);
 const dictionary=d.modelId==='TopPass'?clues.common.filter(fits):[];
 const candidates=specific.length?specific:adjacent.length?adjacent:dictionary;
 return candidates.length?candidates[round%candidates.length]:null;
}
export function readGameClues(ns,host){
 if(!ns.dnet.isDarknetServer(host))return gameNoteClues([]);
 const files=ns.ls(host).filter(name=>GAME_CLUE_FILES.includes(name.replace(/^\//,''))).slice(0,8);
 return gameNoteClues(files.map(name=>({name,text:ns.read(name)})));
}
// Share only exact host-named, game-generated notes. Adjacent and generic
// dictionary clues retain their local scope. Bounded reset-scoped bank.
export const GAME_NOTE_TTL=1800000, GAME_NOTE_LIMIT=64;
const validNamedNote=r=>r&&typeof r.host==='string'&&r.host.length>0&&r.host.length<=128&&!/\s/.test(r.host)&&validGameWord(r.word)&&Number.isSafeInteger(r.at)&&r.at>=0;
export function validNamedNotes(rows){
 return Array.isArray(rows)&&rows.length<=GAME_NOTE_LIMIT&&rows.every(validNamedNote)&&new Set(rows.map(r=>JSON.stringify([r.host,r.word]))).size===rows.length;
}
export function createGameNoteBank(record,clock=Date.now){
 const entries=new Map();
 const key=r=>JSON.stringify([r.host,r.word]);
 function merge(rows){
  const now=clock();
  if(!validNamedNotes(rows)||rows.some(r=>r.at>now))return false;
  for(const r of rows){
   if(now-r.at>=GAME_NOTE_TTL)continue;
   const k=key(r),old=entries.get(k);
   if(!old||old.at<r.at)entries.set(k,{host:r.host,word:r.word,at:r.at});
  }
  prune();return true;
 }
 function prune(){
  const now=clock();
  for(const [k,r] of entries)if(now-r.at>=GAME_NOTE_TTL)entries.delete(k);
  const sorted=[...entries.entries()].sort((a,b)=>b[1].at-a[1].at||a[0].localeCompare(b[0]));
  // Evict entire host groups when over limit; never discard one conflicting
  // candidate and accidentally convert ambiguity into a unique answer.
  for(const [,r] of sorted.slice(GAME_NOTE_LIMIT))for(const [k,x] of entries)if(x.host===r.host)entries.delete(k);
 }
 if(record.status==='active'){if(!merge(record.data))throw Error('Invalid game note bank');}
 else if(!['missing','stale'].includes(record.status))throw Error('Unsafe game note bank');
 return {merge,observe(named){
  const at=clock(),rows=[...new Map(named.map(r=>[key(r),{host:r.host,word:r.word,at}])).values()];
  return merge(rows);
 },snapshot(){prune();return [...entries.values()];},candidate(target,d){
  prune();
  const matches=[...entries.values()].filter(r=>r.host===target);
  if(matches.length!==1)return null;
  return gameClueCandidate({named:matches,nearby:[],common:[]},target,d);
 }};
}
export function graphSeed(raw){
 if(typeof raw!=='string'||raw.length>50000)return null;
 const hosts=graphHosts(raw);if(hosts)return {hosts,notes:[]};
 let d;try{d=JSON.parse(raw);}catch{return null;}
 const list=graphHosts(JSON.stringify(d?.hosts));
 return list&&validNamedNotes(d.notes)?{hosts:list,notes:d.notes}:null;
}
export function graphNoteResult(raw){
 let d;try{d=JSON.parse(raw);}catch{return null;}
 if(!d||typeof d!=='object')return null;
 return d.notes===undefined?[]:validNamedNotes(d.notes)?d.notes:null;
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
// Only bounded host-named game notes may accompany the graph; no shared ports or external credentials.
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
// v3.0.2 CacheResult extends CacheReward. Independent access flags.
export function cacheRewardSummary(r){
 if(r?.success!==true)return [];
 const out=[];
 if(Number.isFinite(r.money)&&r.money>0)out.push('cash $'+r.money);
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
   if(result?.success===true){collected++;const rewards=cacheRewardSummary(result);report('Cache collected: '+host+'/'+file+(rewards.length?' | '+rewards.join(' | '):' | reward details unavailable'));}
   else report('Cache result unverified: '+host+'/'+file);
  }catch(e){report('Cache unavailable: '+host+'/'+file+': '+String(e));}
 }
 report('Cache scan: '+host+' | '+collected+'/'+targets.length+' collected');
 return collected;
}
export async function explore(ns,{depth=2,trail=[],deadline=Date.now()+180000,round=0,parentPid=null,rootPid=parentPid,graph=null,clueBank=null}={},report=s=>ns.tprint(s),permitted=()=>true,observation={}){
 // A descendant must observe both its immediate parent and original pass
 // owner. Direct Home children retain the five-argument journal protocol.
 const allowed=()=>Date.now()<deadline&&permitted()&&(parentPid===null||ns.isRunning(parentPid))&&(rootPid===null||rootPid===parentPid||ns.isRunning(rootPid));
 const host=ns.getHostname();if(trail.includes(host)||!allowed())return;
 const visited=[...trail,host];
 if(graph){for(const h of visited)graph.add(h);if(graph.size>GRAPH_LIMIT)return {status:'graph-unverified'};}
 if(ns.dnet.isDarknetServer(host))await collectLocal(ns,host,report,allowed,round);
 if(!allowed())return;
 if(depth<=0&&!clueBank)return;
 const clues=readGameClues(ns,host);
 if(clueBank&&!clueBank.observe(clues.named))return {status:'graph-unverified'};
 if(depth<=0)return;
 if(clues.named.length||clues.nearby.length||clues.common.length)report('Game note candidates: named '+clues.named.length+' | adjacent '+clues.nearby.length+' | dictionary '+clues.common.length);
 let launched=0,attempted=0,interactiveUsed=false;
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
    // Deterministic and note-derived answers first; bounded numeric minigame fallback.
    const maze=d.modelId==='(The Labyrinth)',deterministic=maze?null:puzzleAnswer(d),answer=maze?null:deterministic??gameClueCandidate(clues,target,d,round)??clueBank?.candidate(target,d)??null;
    let outcome;
    if(answer===null){
     const numberRange=numberPuzzleRange(d),special=specialGamePlan(d),finite=numberRange||special||maze?null:finiteGamePlan(d);
     if(interactiveUsed||!numberRange&&!finite&&!special&&!maze){report(target+': no supported solution or matching game note for '+(d.modelId??'unknown')+'; deferred');observation.note?.(target,'unsupported');continue;}
     interactiveUsed=true;outcome=maze?await playLabyrinth(ns,target,d,allowed):special?await playSpecialGamePuzzle(ns,target,d,allowed):numberRange?await playNumberPuzzle(ns,target,d,allowed):await playFiniteGamePuzzle(ns,target,d,allowed,round);
     if(outcome==='ok')report(target+': bounded game puzzle verified | '+d.modelId);
    }else{
     if(!allowed())break;
     outcome=authOutcome(await ns.dnet.authenticate(target,answer));
     if(outcome==='ok'&&deterministic===null)report(target+': game note authentication verified | '+(d.modelId??'unknown'));
    }
    if(outcome!=='ok'){report(target+': '+outcome);observation.note?.(target,outcome);continue;}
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
   const notes=clueBank?.snapshot()??[];
   const seedArg=notes.length?{hosts:seed,notes}:seed;
   const args=[depth-1,JSON.stringify(visited),deadline,round,ns.pid,...(graph?[rootPid??ns.pid,token,JSON.stringify(seedArg)]:parentPid===null?[]:[rootPid??parentPid])];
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
    let merged=null,notesResult=null;
    try{
     if(sessionReady(ns.dnet.getServerDetails(target))&&!ns.fileExists(resultFile,host)&&ns.fileExists(resultFile,target)&&await ns.scp(resultFile,host,target)){
      const raw=ns.read(resultFile);merged=mergeGraphResult(raw,token,target,seed);notesResult=graphNoteResult(raw);
     }
    }finally{
     // Names are scoped to this parent/attempt; never remove unrelated files.
     try{if(ns.fileExists(resultFile,host))ns.rm(resultFile,host);}catch{}
     try{if(sessionReady(ns.dnet.getServerDetails(target))&&ns.fileExists(resultFile,target))ns.rm(resultFile,target);}catch{}
    }
    if(!merged||notesResult===null||(clueBank&&!clueBank.merge(notesResult)))return {status:'graph-unverified'};
    for(const h of merged)graph.add(h);
   }
  }catch(e){observation.note?.(target,'deferred');report(`${target}: exploration deferred: ${String(e)}`);if(observation.beforeLaunch||observation.beforeAttempt||graph)throw e;}
 }
}
export async function main(ns){
 const [depth,raw,deadline,round=0,parentPid=null,rootPid=parentPid,token=null,rawGraph=null]=ns.args;let trail;try{trail=JSON.parse(raw);}catch{return ns.tprint('Invalid explorer trail');}
 const graphMode=ns.args.length===8,packet=graphMode?graphSeed(rawGraph):null,seed=packet?.hosts??null,file=graphMode?graphFile(token):null;
 if((!graphMode&&ns.args.length>6)||(graphMode&&(!file||!seed||token.split('-')[0]!==String(parentPid)||token.split('-')[1]!==String(deadline)))||(rootPid!==null&&(!Number.isSafeInteger(rootPid)||rootPid<=0))||(parentPid!==null&&(!Number.isSafeInteger(parentPid)||parentPid<=0))||!Number.isSafeInteger(depth)||depth<0||depth>4||!Array.isArray(trail)||trail.length>5||trail.some(x=>typeof x!=='string'||!x||x.length>128)||new Set(trail).size!==trail.length||(trail.length>1&&parentPid!==null&&!graphMode&&ns.args.length!==6)||!Number.isSafeInteger(round)||round<0||round>1000||!Number.isFinite(deadline)||deadline>Date.now()+180000)return ns.tprint('Invalid explorer parameters');
 try{
  const host=ns.getHostname();
  if(graphMode&&(host==='home'||parentPid===null||rootPid===null||!seed.includes(host)||trail.some(h=>!seed.includes(h))||ns.fileExists(file,host)))return ns.tprint('Invalid explorer graph');
  if(parentPid!==null&&host!=='home'){
   if(!ns.isRunning(parentPid)||!ns.isRunning(rootPid)||Date.now()>=deadline)return;
   const local=openLocalVisits(ns),graph=graphMode?new Set(seed):null,clueBank=graphMode?createGameNoteBank({status:'active',data:packet.notes}):null;
   let result;
   try{result=await explore(ns,{depth,trail,deadline,round,parentPid,rootPid,graph,clueBank},s=>ns.tprint(s),local.owner,local);}
   finally{if(local.owner())await local.save();}
   if(graphMode&&!result&&local.owner()&&ns.isRunning(parentPid)&&ns.isRunning(rootPid)&&Date.now()<deadline&&!ns.fileExists(file,host)){
    const notes=clueBank.snapshot();
    const raw=JSON.stringify({token,host,status:'complete',hosts:[...graph],...(notes.length?{notes}:{})});
    await ns.write(file,raw,'w');
    if(ns.read(file)!==raw)throw Error('Graph result write unverified');
   }
  }else await explore(ns,{depth,trail,deadline,round,parentPid,rootPid});
 }catch(e){ns.tprint(`Darknet exploration stopped: ${String(e)}`);}
}
