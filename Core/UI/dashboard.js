import {loadIncomeHistory,saveIncomeHistory,resumeIncomeHistory,INCOME_CHECKPOINT_MS} from './income-history.js';
import {readInvestments} from '../Logger/investments.js';
import {processLogKey,logSources,logLines,selectedLogs} from './log-model.js';
import {MODULES} from '../Registry/modules.js';
import {statusTone,valueTone,moduleTiming,seriesDomain,observeModuleErrors,runtimeLabels,cloudAssignment,capacitySummary,sortCloudRows,hacknetCapacity,portfolioRateLabel,usageTone,HOME_RAM_LIMIT,programAttemptSummary,chartSeries,chartWindow,retainIncomeHistory,INCOME_WINDOWS} from './presentation.js';
import {backdoorStatus} from './network-status.js';
import {filterProcesses,canStop,stopProcess,capabilityInfo} from './control.js';
import {readAdviceRows} from '../Resources/faction-advice.js';
import {moduleRows,groupProcesses} from './console-model.js';
import {readState,isLocked} from '../State/state.js';
import {fullSession} from '../Resources/engine.js';
import {ADMISSION_KEY,waitingRam} from '../Supervisor/admission-status.js';
import {maintenanceActive} from '../Supervisor/recovery-policy.js';
import {RUNTIME_KEY,readRuntimeStatus} from '../Supervisor/runtime-recovery.js';
import {inspectHealth} from '../Diagnostics/health.js';
import {theme,focusCss} from './theme.js';
import {About,Attribution} from './about.js';
import {EARLY_HOME_TARGET} from '../Resources/growth-policy.js';
import {VERSION} from '../Version/version.js';
import {money,ram,percent} from '../Logger/formatter.js';
import {collectCapabilities} from '../Capabilities/capabilities.js';
const safe=(fn,fallback=null)=>{try{return fn()??fallback;}catch{return fallback;}};
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
export function snapshot(ns){
 const clouds=safe(()=>ns.cloud.getServerNames(),[]), cloudSet=new Set(clouds);
 const seen=new Set(['home',...clouds]), queue=[...seen];
 for(let i=0;i<queue.length;i++)for(const host of safe(()=>ns.scan(queue[i]),[]))if(!seen.has(host)){seen.add(host);queue.push(host);}
 const network=queue.map(host=>{
  const max=safe(()=>ns.getServerMaxRam(host),0),used=safe(()=>ns.getServerUsedRam(host),0),root=safe(()=>ns.hasRootAccess(host),false);
  const processes=root&&max>0?safe(()=>ns.ps(host),[]):[];
  return {host,max,used,root,cloud:cloudSet.has(host),backdoor:backdoorStatus(ns,host,cloudSet.has(host)),processes,target:cloudAssignment(processes)};
 });
 const cash=ns.getServerMoneyAvailable('home');
 const stock=safe(()=>{if(!ns.stock.hasTixApiAccess())return null;let value=0,positions=0;for(const sym of ns.stock.getSymbols()){const [l,,s]=ns.stock.getPosition(sym);if(l>0){value+=ns.stock.getSaleGain(sym,l,'L');positions++;}if(s>0){value+=ns.stock.getSaleGain(sym,s,'S');positions++;}}return {value,positions};});
 const hacknet=safe(()=>hacknetCapacity(Array.from({length:ns.hacknet.numNodes()},(_,i)=>ns.hacknet.getNodeStats(i)),safe(()=>ns.hacknet.maxNumNodes())));
 const cloudLimits={ram:safe(()=>ns.cloud.getRamLimit()),slots:safe(()=>ns.cloud.getServerLimit())};
 const programAttempt=safe(()=>readState(ns,'program-attempt'));
 return {cloudLimits,programAttempt,factionAdvice:safe(()=>readState(ns,'faction-advice')),runtime:safe(()=>readState(ns,RUNTIME_KEY)),paused:safe(()=>maintenanceActive(ns.ps('home'))||fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k))),profile:safe(()=>readState(ns,'system-profile')),admission:safe(()=>readState(ns,ADMISSION_KEY)),schedule:safe(()=>readState(ns,'supervisor').data,{}),errors:safe(()=>readState(ns,'supervisor-errors').data,{}),time:Date.now(),cash,hacking:ns.getHackingLevel(),network,stock,hacknet,source:safe(()=>ns.getMoneySources().sinceInstall),reset:safe(()=>ns.getResetInfo().lastAugReset),capabilities:safe(()=>collectCapabilities(ns))};
}
export function incomeRates(a,b){
 if(!a||!b||!Number.isFinite(a.reset)||a.reset<0||a.reset!==b.reset||![a.time,b.time].every(Number.isFinite)||b.time<=a.time)return null;
 const seconds=(b.time-a.time)/1000;
 const finite=v=>Number.isFinite(v)?v:null;
 const change=(before,after)=>[before,after].every(Number.isFinite)?finite((after-before)/seconds):null;
 const delta=k=>change(a.source?.[k],b.source?.[k]);
 const cash=change(a.cash,b.cash),stockValue=change(a.stock?.value,b.stock?.value);
 const wealth=cash!==null&&stockValue!==null?finite(cash+stockValue):null;
 const stock=delta('stock');
 return {seconds,hacking:delta('hacking'),hacknet:delta('hacknet'),contracts:delta('codingcontract'),cash,wealth,stock:stock!==null&&stockValue!==null?finite(stock+stockValue):null};
}
export function cashSampleRate(before,after){
 if(!before||!after||!Number.isFinite(before.reset)||before.reset!==after.reset||![before.time,after.time,before.cash,after.cash].every(Number.isFinite))return null;
 const seconds=(after.time-before.time)/1000;if(seconds<=0||seconds>10)return null;
 const value=(after.cash-before.cash)/seconds;return Number.isFinite(value)?value:null;
}
function Dashboard({initial,bridge,initialHistory=[]}){
 const h=React.createElement;
 const [data,setData]=React.useState(initial),[tab,setTab]=React.useState('Overview');
 const [query,setQuery]=React.useState(''),[sort,setSort]=React.useState('host'),[descending,setDescending]=React.useState(false),[page,setPage]=React.useState(0),[selected,setSelected]=React.useState(null),[feedback,setFeedback]=React.useState('');
 const [cloudSort,setCloudSort]=React.useState('host'),[cloudDescending,setCloudDescending]=React.useState(false);
 const [grouped,setGrouped]=React.useState(true),[about,setAbout]=React.useState(false);
 const [rates,setRates]=React.useState(null),[history,setHistory]=React.useState(initialHistory);
 const [logKey,setLogKey]=React.useState(''),[logQuery,setLogQuery]=React.useState(''),[logFilter,setLogFilter]=React.useState(''),[logLevel,setLogLevel]=React.useState('ALL');
 React.useEffect(()=>{bridge.logActive=tab==='Logs'&&!about;bridge.logKey=logKey;return()=>{bridge.logActive=false;};},[bridge,tab,about,logKey]);
 const [chartMetric,setChartMetric]=React.useState('hacking'),[chartMinutes,setChartMinutes]=React.useState(2),[chartAnchor,setChartAnchor]=React.useState(null);
 React.useEffect(()=>{setChartAnchor(null);},[data.reset]);
 React.useEffect(()=>{bridge.publish=(d,r,series)=>{setData(d);setRates(r);setHistory(series);};bridge.mounted=true;return()=>{bridge.mounted=false;bridge.publish=null;};},[bridge]);
 const panel={padding:16,background:theme.panel,border:`1px solid ${theme.border}`,borderRadius:8};
 const card=(label,value,detail='')=>h('div',{key:label,style:{...panel,minWidth:0,overflowWrap:'anywhere'}},h('div',{style:{color:theme.muted}},label),h('h2',{style:{color:theme[valueTone(value)],margin:'8px 0'}},value),h('small',{style:{color:theme.muted}},detail));
 const grid=(...children)=>h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:12}},...children);
 const table=(headers,rows)=>h('div',{style:{overflowX:'auto'}},h('table',{style:{width:'100%',borderCollapse:'collapse',textAlign:'left'}},h('thead',null,h('tr',null,...headers.map((v,i)=>h('th',{key:i,style:{padding:8,color:theme.muted}},v)))),h('tbody',null,...rows.map((row,i)=>h('tr',{key:i},...row.map((v,j)=>h('td',{key:j,style:{padding:8,borderBottom:`1px solid ${theme.border}`}},v)))))));
 const home=data.network.find(r=>r.host==='home'),cloud=data.network.filter(r=>r.cloud),root=data.network.filter(r=>r.root),usable=root.filter(r=>r.max>0),procs=data.network.flatMap(r=>r.processes.map(p=>({...p,host:r.host})));
 const cloudInfo=capacitySummary(cloud,data.cloudLimits?.ram,data.cloudLimits?.slots);
 const stockRate=v=>portfolioRateLabel(data.capabilities?.flags?.tix,v,x=>money(x)+'/s');
 const range=(r,format=String)=>r?format(r[0])+' – '+format(r[1]):'N/A';
 const hacknet=data.hacknet;
 const hacknetSlots=hacknet?.slots===Infinity?'Unlimited':hacknet?.slots??'N/A';
 const rate=v=>v===null||v===undefined?'Measuring…':money(v)+'/s';
 const usage=(u,m)=>m>0?percent(u/m,1):'—';
 const status=(yes,label)=>h('span',{style:{color:yes?theme.success:theme.warning}},`${yes?'✔':'◷'} ${label}`);
 const metrics={hacking:'Hacking income',hacknet:'Hacknet gross',contracts:'Contracts',cash:'Cash change (rolling)',cashSample:'Cash change (sample)',stock:'Stock contribution (est.)',wealth:'Liquid wealth change'};
 const chart=(overview=false)=>{
  const metric=overview?'hacking':chartMetric,minutes=overview?2:chartMinutes,anchor=overview?null:chartAnchor,view=chartWindow(history,minutes,anchor),model=chartSeries(history,metric,minutes,anchor);
  const locked=['stock','wealth'].includes(metric)&&data.capabilities?.flags?.tix===false;
  const controlStyle={background:theme.background,color:theme.text,border:'1px solid '+theme.border,padding:'7px 10px',borderRadius:4,font:'inherit'};
  const controls=h('div',{style:{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}},
   !overview&&h('select',{'aria-label':'Income metric',style:controlStyle,value:metric,onChange:e=>setChartMetric(e.target.value)},...Object.entries(metrics).map(([k,label])=>h('option',{key:k,value:k},label))),
   ...(!overview?INCOME_WINDOWS.map(m=>h('button',{key:m,'aria-pressed':minutes===m,onClick:()=>setChartMinutes(m),style:{...controlStyle,cursor:'pointer',color:minutes===m?theme.accent:theme.text,borderColor:minutes===m?theme.accent:theme.border}},m>=60?(m/60)+'h':m+'m')):[]),
   !overview&&h('button',{style:controlStyle,disabled:!view?.canBack,onClick:()=>setChartAnchor(Math.max(view.earliest,view.end-minutes*60000)),'aria-label':'Previous income period'},'←'),
   !overview&&h('button',{style:controlStyle,disabled:!view?.canForward,onClick:()=>setChartAnchor(view.end+minutes*60000>=view.last?null:view.end+minutes*60000),'aria-label':'Next income period'},'→'),
   !overview&&h('button',{style:{...controlStyle,color:anchor===null?theme.accent:theme.text},onClick:()=>setChartAnchor(null)},'Live'));
  const header=h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:16}},h('div',null,h('h2',{style:{margin:'0 0 6px'}},metrics[metric]),h('small',{style:{color:theme.muted}},(metric==='cashSample'?'Net cash change between adjacent samples':'Rolling rates')+' · up to 6h saved history · '+(anchor===null?'LIVE':'HISTORY')+' · '+(data.historyStatus==='blocked'?'SAVE BLOCKED':data.historyStatus==='pending'?'CHECKPOINT PENDING':'CHECKPOINT READY'))),controls);
  if(locked||!model)return h('section',{style:{...panel,width:'100%',boxSizing:'border-box',margin:'20px 0'}},header,h('div',{style:{padding:'48px 16px',textAlign:'center',color:locked?theme.warning:theme.muted}},locked?'LOCKED — TIX API access required':'Collecting income samples…'));
  const m=model,H=220,W=1000,x=t=>W*(t-m.start)/(m.end-m.start),y=v=>H*(m.max-v)/(m.max-m.min),zero=y(0),split=Math.max(0,Math.min(1,zero/H));
  const fmt=v=>Number.isFinite(v)?money(v)+'/s':'N/A';
  const labels=h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:12,marginBottom:20}},...[[anchor===null?'Current':'Period end',m.current],['Minimum',m.low],['Maximum',m.high],['Sample avg',m.avg]].map(([label,value])=>h('div',{key:label,style:{padding:'9px 12px',background:theme.background,borderRadius:4}},h('small',{style:{color:theme.muted}},label),h('div',{style:{fontWeight:'bold',fontSize:16,color:theme[valueTone(fmt(value))],overflowWrap:'anywhere'}},fmt(value)))));
  const points=s=>s.map(r=>x(r.time)+','+y(r.value)).join(' ');
  const area=s=>'M '+x(s[0].time)+' '+zero+' L '+s.map(r=>x(r.time)+' '+y(r.value)).join(' L ')+' L '+x(s.at(-1).time)+' '+zero+' Z';
  const defs=h('defs',null,...[['bafChartLine',1],['bafChartFill',.16]].map(([id,opacity])=>h('linearGradient',{key:id,id,gradientUnits:'userSpaceOnUse',x1:0,y1:0,x2:0,y2:H},h('stop',{offset:0,stopColor:theme.success,stopOpacity:opacity}),h('stop',{offset:split,stopColor:theme.success,stopOpacity:opacity}),h('stop',{offset:split,stopColor:theme.error,stopOpacity:opacity}),h('stop',{offset:1,stopColor:theme.error,stopOpacity:opacity}))));
  const axis=h('div',{style:{position:'relative',height:H,width:100,flexShrink:0,fontSize:11,color:theme.muted}},...Array.from({length:5},(_,i)=>{const v=m.max-(m.max-m.min)*i/4;return h('span',{key:i,style:{position:'absolute',right:8,top:H*i/4,transform:'translateY(-50%)',whiteSpace:'nowrap'}},fmt(v));}));
  const plot=h('svg',{viewBox:'0 0 '+W+' '+H,preserveAspectRatio:'none',role:'img','aria-label':metrics[metric]+' over '+minutes+' minutes',style:{display:'block',width:'100%',height:H,overflow:'hidden'}},defs,
    ...Array.from({length:5},(_,i)=>h('line',{key:'y'+i,x1:0,x2:W,y1:H*i/4,y2:H*i/4,stroke:theme.border,vectorEffect:'non-scaling-stroke'})),
    ...Array.from({length:5},(_,i)=>h('line',{key:'x'+i,x1:W*i/4,x2:W*i/4,y1:0,y2:H,stroke:theme.border,strokeDasharray:'3 5',opacity:.65,vectorEffect:'non-scaling-stroke'})),
    h('line',{x1:0,x2:W,y1:zero,y2:zero,stroke:theme.muted,strokeDasharray:'5 4',vectorEffect:'non-scaling-stroke'}),
    ...m.segments.map((s,i)=>h('g',{key:i},s.length>1&&h('path',{d:area(s),fill:'url(#bafChartFill)'}),s.length>1&&h('polyline',{points:points(s),fill:'none',stroke:'url(#bafChartLine)',strokeWidth:2,strokeLinejoin:'round',vectorEffect:'non-scaling-stroke'}),...s.map(r=>h('circle',{key:r.time,cx:x(r.time),cy:y(r.value),r:s.length===1?4:3,fill:r.value<0?theme.error:theme.success,opacity:s.length===1?1:.55},h('title',null,new Date(r.time).toLocaleTimeString()+' · '+fmt(r.value)))))));
  const timeLabels=h('div',{style:{marginLeft:100,display:'flex',justifyContent:'space-between',gap:8,color:theme.muted,fontSize:11,marginTop:10}},...[0,.5,1].map(v=>h('span',{key:v},new Date(m.start+(m.end-m.start)*v).toLocaleTimeString())));
  return h('section',{style:{...panel,width:'100%',boxSizing:'border-box',margin:'20px 0'}},header,labels,h('div',{style:{display:'flex',alignItems:'stretch',padding:'8px 0'}},axis,h('div',{style:{flex:1,minWidth:0}},plot)),timeLabels,h('p',{style:{color:theme.muted,fontSize:11,margin:'14px 0 0'}},m.count+' valid samples · '+(metric==='cashSample'?'Net change per sample, including spending; not individual transactions.':'Sample avg is the mean of rolling rates.')+' Missing periods stay blank. History is checkpointed every 30s while Dashboard is open. Closed periods remain blank; augmentation/BitNode resets start a new history.'));
 };

 const matching=filterProcesses(procs,query,'host'),filtered=filterProcesses(grouped?groupProcesses(matching):matching,'',grouped&&sort==='pid'?'host':sort,descending),pageCount=Math.max(1,Math.ceil(filtered.length/50)),currentPage=Math.min(page,pageCount-1);
 const button=(label,fn,disabled=false)=>h('button',{onClick:fn,disabled,style:{padding:'6px 10px',background:theme.panel,color:disabled?theme.muted:theme.text,border:`1px solid ${theme.border}`,borderRadius:4,cursor:disabled?'default':'pointer',font:'inherit'}},label);
 const waiting=waitingRam(data.admission,procs);
 const modules=moduleRows(procs,data.profile,data.capabilities,waiting);
 const date=v=>Number.isFinite(v)?new Date(v).toLocaleString():'—';
 const ramDetail=(u,m)=>`${ram(u)} used / ${ram(m)} total · ${ram(Math.max(0,m-u))} free`;
 const health=data.profile&&data.capabilities&&data.paused!==null?inspectHealth(procs.map(p=>({...p,filename:p.filename.replace(/^\//,'')})),data.profile,data.capabilities,data.paused,waiting):null;
 const meter=(u,m)=>h('div',{style:{minWidth:110}},h('span',null,usage(u,m)),h('div',{style:{color:theme.muted,fontSize:11}},ramDetail(u,m)),h('div',{style:{height:5,background:theme.border,borderRadius:4,marginTop:5}},h('div',{style:{height:'100%',width:`${m>0?Math.min(100,100*u/m):0}%`,background:theme[usageTone(u,m)],borderRadius:4}})));
 const programStatus=programAttemptSummary(data.programAttempt,money);
 const programPanel=()=>programStatus?h('section',{style:{...panel,marginTop:12,display:'flex',flexWrap:'wrap',alignItems:'center',gap:16}},h('div',{style:{flex:'1 1 220px',minWidth:0}},h('small',{style:{color:theme.muted}},'Program acquisition · last recorded attempt'),h('div',{style:{fontSize:18,fontWeight:'bold',overflowWrap:'anywhere',color:theme.accent}},programStatus.id)),h('div',{style:{flex:'2 1 280px',minWidth:0,overflowWrap:'anywhere'}},h('div',{style:{fontWeight:'bold',color:programStatus.status==='PURCHASED'?theme.success:theme.warning}},programStatus.status),h('div',null,programStatus.detail),h('small',{style:{color:theme.muted}},date(programStatus.at)))):null;
 const runtime=runtimeLabels(readRuntimeStatus(data.runtime,procs,data.time));
 const factionRows=readAdviceRows(data.factionAdvice,data.time);
 const investmentPanel=(module,limit=20)=>{
  const rows=(data.investments??[]).filter(r=>r.module===module);
  const retained=rows.reduce((n,r)=>n+r.cost,0);
  const amount=(r,v)=>v===null?'—':r.module==='CLOUD'||r.action==='ram'?ram(v):String(v);
  return h('section',{style:{...panel,marginTop:16}},h('h2',{style:{marginTop:0}},module+' · Investment history'),h('p',{style:{color:theme.muted}},rows.length?rows.length+' retained successful actions · '+money(retained)+' recorded spend':'No recorded actions yet. History begins with RC.79.'),table(['Time','Action','Device','Before','After','Cost'],rows.slice(0,limit).map(r=>[date(r.at),h('span',{style:{color:theme.success}},r.action.toUpperCase()),r.subject,amount(r,r.before),amount(r,r.after),money(r.cost)])),h('small',{style:{color:theme.muted}},'Reset-scoped, bounded history; not lifetime totals. Interrupted passes may omit events.'),button('View Logs',()=>{setLogQuery(module==='CLOUD'?'cloud':'hacknet');setTab('Logs');}));
 };
 const openLogs=p=>{setLogKey(processLogKey(p));setLogQuery('');setLogFilter('');setLogLevel('ALL');setTab('Logs');};
 const logPage=()=>{
  const sources=logSources(procs,data.recentLogSources??[],logQuery,logKey);
  const read=data.processLog?.key===logKey?data.processLog:{status:logKey?'loading':'select',lines:[]};
  const lines=logLines(read.lines,logLevel,logFilter);
  const style={background:theme.panel,color:theme.text,border:'1px solid '+theme.border,padding:8,font:'inherit',minWidth:0};
  return h('div',null,h('h2',null,'Process logs'),h('p',{style:{color:theme.muted}},'Read-only · select a running or recently ended process. Last 200 game log lines, refreshed while this tab is open.'),
   h('div',{style:{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}},h('input',{style:{...style,flex:'1 1 180px'},value:logQuery,placeholder:'Find host, script or PID',onChange:e=>setLogQuery(e.target.value)}),
   h('select',{style:{...style,flex:'2 1 300px'},value:logKey,onChange:e=>setLogKey(e.target.value),'aria-label':'Process'},h('option',{value:''},'Select process'),...(!sources.some(p=>processLogKey(p)===logKey)&&logKey?[h('option',{key:logKey,value:logKey},'Selected process (no longer listed)')]:[]),...sources.map(p=>h('option',{key:processLogKey(p),value:processLogKey(p)},(p.ended?'Recent · ':'Live · ')+p.host+' · '+p.filename+' · PID '+p.pid))),
   h('select',{style,value:logLevel,onChange:e=>setLogLevel(e.target.value),'aria-label':'Log level'},...['ALL','DEBUG','INFO','SUCCESS','WARNING','ERROR','OTHER'].map(v=>h('option',{key:v,value:v},v))),h('input',{style:{...style,flex:'1 1 160px'},value:logFilter,placeholder:'Search log text',onChange:e=>setLogFilter(e.target.value)})),
   h('div',{style:panel},h('div',{style:{color:theme.muted,marginBottom:12}},read.status.toUpperCase()+' · '+lines.length+' matching lines · '+sources.length+' selectable processes (bounded)'),
   ...lines.map((r,i)=>h('div',{key:i,style:{whiteSpace:'pre-wrap',overflowWrap:'anywhere',padding:'4px 0',color:theme[r.level==='ERROR'?'error':r.level==='WARNING'?'warning':r.level==='SUCCESS'?'success':r.level==='INFO'?'accent':'text']}},r.text)),
   !lines.length&&h('p',{style:{color:theme.muted}},read.status==='expired'?'Process log is no longer retained by the game.':read.status==='unavailable'?'Log unavailable.':logKey?'No matching retained log lines.':'Select a process or use View Logs in Processes.')),
   investmentPanel('CLOUD'),investmentPanel('HACKNET'));
 };
 const pages={
 Factions:()=>h('div',null,h('h2',null,'Faction progression'),h('p',{style:{color:theme.muted}},factionRows.length?'Read-only conditions; invitations and augmentation offers may be unknown.':'No fresh faction snapshot. Run the advisor or inspect module RAM.'),table(['Faction','Status','Requirements / next step'],factionRows.map(r=>[r.faction,r.status,r.action??r.detail])),factionRows.length&&data.factionAdvice?.data?.work?h('p',null,data.factionAdvice.data.work):null),
 Health:()=>h('div',null,grid(card('Process health',health?(health.healthy?'PASS':health.capacityLimited?'CAPACITY LIMITED':'CHECK REQUIRED'):'UNKNOWN','Income not verified by process health'),card('Supervisor instances',String(health?.supervisors??'—')),card('Legacy processes',String(health?.legacy??'—')),card('Safety pause',health?(health.paused?'ACTIVE':'OFF'):'UNKNOWN'),card('Income counter',runtime.income),card('Admission recovery',runtime.admission,runtime.detail),card('Cloud processes',String(cloud.reduce((n,r)=>n+r.processes.length,0))),card('Cloud RAM',usage(sum(cloud,'used'),sum(cloud,'max')),ramDetail(sum(cloud,'used'),sum(cloud,'max')))),h('h2',null,'Diagnostics'),h('p',{style:{color:(health?.conflict||health?.duplicates.length)?theme.error:theme.muted}},health?`Legacy conflict: ${health.conflict?'YES':'NO'} · Waiting RAM: ${health.deferred.join(', ')||'none'} · Missing eligible services: ${health.unexpected.join(', ')||'none'} · Duplicate managed services: ${health.duplicates.join(', ')||'none'}`:'Health unavailable'),h('p',{style:{color:theme.muted}},'This is a live read-only snapshot. Use income measurements to verify throughput.')) ,
 Modules:()=>h('div',null,grid(card('Active',String(modules.filter(m=>m.status==='ACTIVE').length)),card('Scheduled',String(modules.filter(m=>m.status==='SCHEDULED').length)),card('Locked',String(modules.filter(m=>m.status==='LOCKED').length)),card('Profile',data.profile?.status??'unknown')),h('h2',null,'Module registry'),table(['Module','Type','Status','Requirements / reason','Last launch','Last launch error','Last observed runtime error','Next eligible'],modules.map(m=>{const t=moduleTiming(m,data.schedule,data.errors,data.paused);return [m.id,m.kind,h('span',{style:{color:theme[statusTone(m.status)]}},m.status),m.reason||(m.requires??[]).join(', ')||'—',date(t.last),t.error?`${date(t.error.time)}: ${t.error.message}`:'—',data.runtimeErrors?.[m.id]?h('span',{style:{color:theme.error}},`${date(data.runtimeErrors[m.id].time)} · PID ${data.runtimeErrors[m.id].pid}: ${data.runtimeErrors[m.id].message}`):'—',date(t.next)];})),h('p',{style:{color:theme.muted}},'Managed services are protected. Launch telemetry is supervisor-only; next eligible is not a guaranteed start. Runtime error column shows explicit BAF ERROR log entries observed in this dashboard session; bounded game log history may miss errors. Observation time is not error occurrence time.')),
 Overview:()=>h('div',null,grid(card('Cash',money(data.cash)),card('Liquid wealth',data.stock?money(data.cash+data.stock.value):'N/A','Cash + liquidation value'),card('Hacking',String(data.hacking)),card('Hacking income',rate(rates?.hacking),'Measured over rolling window'),card('Home RAM',usage(home.used,home.max),`${ram(home.used)} / ${ram(home.max)} · ${ram(Math.max(0,home.max-home.used))} free · ${home.max===HOME_RAM_LIMIT?'MAXED':home.max>=EARLY_HOME_TARGET?'Early target reached':'Early target '+ram(EARLY_HOME_TARGET)} · Game cap ${ram(HOME_RAM_LIMIT)}`),card('Cloud servers',`${cloud.filter(r=>r.processes.length).length} / ${cloud.length}`,`Active · ${cloudInfo.maxed??'N/A'}/${cloud.length} RAM maxed · slots ${cloud.length}/${cloudInfo.slots??'N/A'}`),card('Network root',`${root.length} / ${data.network.length}`),card('Hacknet',hacknet?String(hacknet.count):'N/A',hacknet?`${hacknet.maxed??'N/A'}/${hacknet.count} maxed · slots ${hacknetSlots}`:'')),programPanel(),chart(true),h('h2',null,'System processes'),table(['Service','PID','Threads'],home.processes.map(p=>[p.filename,String(p.pid),String(p.threads)]))),
 Network:()=>h('div',null,grid(card('Discovered',String(data.network.length)),card('Rooted',String(root.length)),card('Usable RAM hosts',String(usable.length)),card('Network RAM',usage(sum(usable,'used'),sum(usable,'max')),ramDetail(sum(usable,'used'),sum(usable,'max')))),h('h2',null,'Server inventory'),table(['Host','Root','Backdoor','RAM used','Processes'],data.network.map(r=>[r.host,status(r.root,r.root?'YES':'NO'),h('span',{style:{color:r.backdoor==='INSTALLED'?theme.success:r.backdoor==='MISSING'?theme.warning:theme.muted}},r.backdoor),h('div',null,`${ram(r.used)} / ${ram(r.max)}`,meter(r.used,r.max)),String(r.processes.length)]))),
 Cloud:()=>h('div',null,grid(card('Servers',cloud.length+' / '+(cloudInfo.slots??'N/A'),'Purchased / available slots'),card('Total RAM',ram(sum(cloud,'max'))),card('RAM usage',usage(sum(cloud,'used'),sum(cloud,'max')),ramDetail(sum(cloud,'used'),sum(cloud,'max'))),card('Smallest configuration',ram(cloudInfo.min)),card('Largest configuration',ram(cloudInfo.max),'Per-host cap '+ram(cloudInfo.limit)),card('Maxed servers',String(cloudInfo.maxed??'N/A')+' / '+cloud.length,cloudInfo.fleetMaxed?'All slots and RAM maxed':cloudInfo.allExistingMaxed?'All existing servers maxed':'Upgrades or slots remain')),h('h2',null,'Cloud assignments'),h('div',{style:{display:'flex',gap:8,alignItems:'center',marginBottom:12}},h('label',null,'Sort by '),h('select',{value:cloudSort,onChange:e=>setCloudSort(e.target.value),style:{background:theme.panel,color:theme.text,padding:8,border:'1px solid '+theme.border}},...['host','target','ram','usage','processes'].map(k=>h('option',{key:k,value:k},k))),button(cloudDescending?'Descending':'Ascending',()=>setCloudDescending(v=>!v))),table(['Host','Target','RAM usage','Processes','Configuration'],sortCloudRows(cloud,cloudSort,cloudDescending).map(r=>[r.host,String(r.target??'—'),meter(r.used,r.max),String(r.processes.length),cloudInfo.limit===null?'N/A':r.max===cloudInfo.limit?h('span',{style:{color:theme.success}},'MAXED'):'Upgradeable'])),investmentPanel('CLOUD')),
 Hacknet:()=>hacknet?h('div',null,grid(card('Nodes / servers',String(hacknet.count)+' / '+hacknetSlots,hacknet.mode),card('Level range',range(hacknet.ranges.level),'Cap '+(hacknet.limits?.level??'N/A')),card('RAM range',range(hacknet.ranges.ram,ram),'Cap '+ram(hacknet.limits?.ram)),card('Core range',range(hacknet.ranges.cores),'Cap '+(hacknet.limits?.cores??'N/A')),card('Maxed',String(hacknet.maxed??'N/A')+' / '+hacknet.count,hacknet.fleetMaxed?'All slots and configurations maxed':hacknet.allExistingMaxed?'All existing devices maxed':'Upgrades or slots remain'),...(hacknet.mode==='server'?[card('Cache range',range(hacknet.ranges.cache),'Cap '+hacknet.limits.cache)]:[])),h('h2',null,'Hacknet inventory'),table(['Device','Level','RAM','Cores',...(hacknet.mode==='server'?['Cache']:[]),'Configuration'],hacknet.nodes.map(n=>[n.name??String(n.index),String(n.level),ram(n.ram),String(n.cores),...(hacknet.mode==='server'?[String(n.cache)]:[]),n.maxed===true?h('span',{style:{color:theme.success}},'MAXED'):n.maxed===false?'Upgradeable':'N/A'])),h('p',{style:{color:theme.muted}},'Read-only inventory; configuration maximum is not a purchase recommendation.'),investmentPanel('HACKNET')):h('p',null,'Hacknet inventory unavailable.'),
 Income:()=>h('div',null,grid(card('Hacking',rate(rates?.hacking)),card('Stock contribution (est.)',stockRate(rates?.stock)),card('Hacknet gross',rate(rates?.hacknet)),card('Contracts',rate(rates?.contracts)),card('Cash change',rate(rates?.cash)),card('Liquid wealth change',stockRate(rates?.wealth))),h('p',{style:{color:theme.muted}},rates?`Rolling measurement: ${rates.seconds.toFixed(1)} seconds. Stock contribution includes unrealized changes; cash change includes spending.`:'Collecting first measurement…'),chart()),
 Stock:()=>h('div',null,grid(card('Liquidation value',data.stock?money(data.stock.value):'N/A'),card('Open positions',data.stock?String(data.stock.positions):'N/A'),card('Estimated contribution',stockRate(rates?.stock))),h('p',null,data.capabilities?.flags?.tix===false?'TIX API locked. Read-only; no orders are placed.':'Read-only; no orders are placed.')),
 Capabilities:()=>table(['Capability','Status','Purpose','How to unlock / requirements'],Object.entries(data.capabilities?.flags??{}).map(([k,v])=>[k,h('span',{style:{color:v===true?theme.success:v===false?theme.warning:theme.muted}},v===true?'✔ AVAILABLE':v===false?'◷ LOCKED':'? UNKNOWN'),...(capabilityInfo[k]??['—','—'])])),
 Processes:()=>h('div',null,h('div',{style:{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}},h('input',{value:query,placeholder:'Filter host, script, PID, threads',onChange:e=>{setQuery(e.target.value);setPage(0);},style:{background:theme.panel,color:theme.text,padding:8,border:`1px solid ${theme.border}`,minWidth:260}}),h('select',{value:sort,style:{background:theme.panel,color:theme.text,border:`1px solid ${theme.border}`,padding:8},onChange:e=>{setSort(e.target.value);setPage(0);}},...(grouped?['host','filename','count','threads']:['host','filename','pid','threads']).map(k=>h('option',{key:k,value:k},k))),button(grouped?'Grouped':'Individual',()=>{setGrouped(!grouped);setSort('host');setPage(0);setSelected(null);}),button(descending?'Descending':'Ascending',()=>setDescending(!descending)),h('span',null,`${filtered.length} ${grouped?'groups':'matches'} · ${procs.length} processes`)),feedback&&h('p',{role:'status'},feedback),selected&&h('div',{style:panel},`Stop ${selected.filename} (PID ${selected.pid})? An incomplete report may remain. `,button('Confirm stop',()=>{setFeedback(bridge.stop(selected));setSelected(null);}),button('Cancel',()=>setSelected(null))),table(['Host','Script',grouped?'Instances':'PID','Threads','Action'],filtered.slice(currentPage*50,currentPage*50+50).map(p=>[p.host,p.filename,String(grouped?p.count:p.pid),String(p.threads),grouped?button('Expand individually',()=>{setQuery(p.host+' '+p.filename);setGrouped(false);setSort('host');setPage(0);}):h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},button('View Logs',()=>openLogs(p)),canStop(p,bridge.pid)?button('Stop',()=>setSelected(p)):h('span',{style:{color:theme.muted}},'Protected'))])),h('div',{style:{display:'flex',gap:12,alignItems:'center',marginTop:12}},button('Previous',()=>setPage(currentPage-1),currentPage===0),`Page ${currentPage+1} / ${pageCount}`,button('Next',()=>setPage(currentPage+1),currentPage+1>=pageCount))),
 Logs:logPage
 };
 return h('main',{className:'baf-ui',style:{color:theme.text,background:theme.background,fontFamily:'monospace',boxSizing:'border-box',height:'calc(100dvh - 16px)',minHeight:320,display:'flex',flexDirection:'column',overflow:'hidden'}},
 h('style',null,focusCss),
 h('header',{style:{padding:'18px 24px 12px',flexShrink:0,background:theme.background,borderBottom:'1px solid '+theme.border}},
  h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:8}},h('h1',{style:{color:theme.accent,margin:0}},'BAF Dashboard'),h('div',{style:{display:'flex',gap:8}},button('About',()=>setAbout(v=>!v)),button('Shell',()=>{bridge.navigate=true;}))),
  h('p',{style:{color:theme.muted,margin:'12px 0'}},`v${VERSION} · BitNode ${data.capabilities?.currentNode??'?'} · Live ${new Date(data.time).toLocaleTimeString()} · Monitor / analyzer controls`),
  h('nav',{style:{display:'flex',gap:8,flexWrap:'wrap'}},...Object.keys(pages).map(name=>h('button',{key:name,onClick:()=>{setTab(name);setAbout(false);},style:{cursor:'pointer',padding:'8px 12px',background:name===tab?theme.border:theme.panel,color:name===tab?theme.accent:theme.text,border:`1px solid ${theme.border}`,borderRadius:4,font:'inherit'}},name)))),
 h('section',{key:about?'About':tab,style:{flex:1,minHeight:0,overflowY:'auto',overflowX:'hidden',padding:'20px 24px',margin:'12px 0',boxSizing:'border-box',background:theme.background}},about?h(About,{onClose:()=>setAbout(false)}):pages[tab]()),
 h('footer',{style:{padding:'10px 24px',textAlign:'right',flexShrink:0,borderTop:'1px solid '+theme.border,background:theme.background}},h(Attribution)));

}
export async function main(ns){
 ns.disableLog('ALL');
 if(ns.getHostname()!=='home'){ns.tprint('Dashboard requires home');return;}
 const bridge={mounted:false,publish:null,pid:ns.pid,stop:p=>{try{return stopProcess(ns,p);}catch(e){return String(e);}}};
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,''))){ns.tprint('BAF Dashboard already running. Close its page or stop its process first.');return;}
 const compact=({time,reset,cash,stock,source})=>({time,reset,cash,stock,source});
 let runtimeErrors={},lastErrorPoll=-Infinity,investmentHistory=[],lastInvestmentPoll=-Infinity;
 const modulePaths=new Set(MODULES.map(m=>m.script));
 const withErrors=data=>{
  if(data.time-lastErrorPoll>=15000){
   lastErrorPoll=data.time;
   const recent=safe(()=>ns.getRecentScripts(),[]).filter(p=>p.server==='home'&&modulePaths.has(p.filename.replace(/^\//,''))).reverse();
   const active=(data.network.find(r=>r.host==='home')?.processes??[]).filter(p=>modulePaths.has(p.filename.replace(/^\//,''))).map(p=>({...p,server:'home',logs:safe(()=>ns.getScriptLogs(p.pid),[])}));
   runtimeErrors=observeModuleErrors(MODULES,[...recent,...active],runtimeErrors,data.time);
  }
  if(data.time-lastInvestmentPoll>=5000){lastInvestmentPoll=data.time;investmentHistory=safe(()=>readInvestments(ns),[]);}
  let recentLogSources=[],processLog=null;
  if(bridge.logActive){const recent=safe(()=>ns.getRecentScripts(),[]).slice(-200);const active=data.network.flatMap(r=>r.processes.map(p=>({...p,host:r.host})));recentLogSources=recent.map(({server,pid,filename,args})=>({server,pid,filename,args}));processLog=selectedLogs(ns,active,recent,bridge.logKey);}
  return {...data,runtimeErrors,investments:investmentHistory,recentLogSources,processLog};
 };
 const initial=withErrors(snapshot(ns));
 let storage=loadIncomeHistory(ns,initial.time),history=resumeIncomeHistory(storage.rows,initial.time),samples=[compact(initial)],lastCheckpoint=initial.time,dirty=false;
 const status=()=>storage.status==='blocked'?'blocked':dirty?'pending':'ready';
 const checkpoint=async()=>{if(!dirty||storage.status==='blocked')return;if(await saveIncomeHistory(ns,history,storage.epoch,Date.now())){dirty=false;lastCheckpoint=Date.now();}else{storage.status='blocked';ns.tprint('BAF Dashboard income checkpoint unavailable; history remains in memory, saved state preserved where possible');}};
 if(storage.status==='blocked')ns.tprint('BAF Dashboard: saved income history unavailable; checkpoint disabled');
 ns.ui.renderPage(React.createElement(Dashboard,{initial:{...initial,historyStatus:status()},bridge,initialHistory:history}));
 for(let i=0;i<20&&!bridge.mounted;i++)await ns.sleep(100);
 while(bridge.mounted){
  if(bridge.navigate){bridge.navigate=false;await checkpoint();const pid=ns.exec('/Core/Commands/commands.js','home',1,'shell');if(pid)return;ns.tprint('Unable to open Shell: check available RAM');}
  await ns.sleep(2000);if(!bridge.mounted)break;
  const data=withErrors(snapshot(ns));if(!Number.isFinite(data.reset)||data.reset!==samples.at(-1)?.reset||data.time<samples.at(-1)?.time){samples=[];history=[];storage=loadIncomeHistory(ns,data.time);lastCheckpoint=data.time;dirty=false;}const cashSample=cashSampleRate(samples.at(-1),data);samples.push(compact(data));while(samples.length>1&&data.time-samples[0].time>60000)samples.shift();
  const rates=incomeRates(samples[0],data);history=retainIncomeHistory(history,{...(rates??{}),cashSample,time:data.time});dirty=true;
  if(data.time-lastCheckpoint>=INCOME_CHECKPOINT_MS)await checkpoint();
  bridge.publish?.({...data,historyStatus:status()},rates,history);
 }
 await checkpoint();
}
