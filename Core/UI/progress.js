import { colorize } from '../Logger/colors.js';
export function progressLine({label, completed, total, elapsedMs=0}) {
 const time=`${(Math.max(0,elapsedMs)/1000).toFixed(1)}s`;
 if (!Number.isFinite(total)||total<=0||!Number.isFinite(completed)) return `Working: ${label} (${time})`;
 const p=Math.min(1,Math.max(0,completed/total)), n=Math.floor(p*20);
 return `${label} [${'='.repeat(n)}${'.'.repeat(20-n)}] ${Math.floor(p*100)}% (${completed}/${total}, ${time})`;
}
export function coloredProgressLine({label, completed, total, elapsedMs=0}) {
 const time=`${(Math.max(0,elapsedMs)/1000).toFixed(1)}s`;
 const c=colorize;
 if (!Number.isFinite(total)||total<=0||!Number.isFinite(completed)) return `${c('↻ Working:', 'mutedYellow')} ${c(label,'white')} ${c(`(${time})`,'mutedGray')}`;
 const p=Math.min(1,Math.max(0,completed/total)), n=Math.floor(p*20);
 return `${c(label,'white')} ${c('[','mutedGray')}${c('='.repeat(n),'mutedGreen')}${c('.'.repeat(20-n),'mutedGray')}${c(']','mutedGray')} ${c(`${Math.floor(p*100)}%`,'mutedCyan')} ${c(`(${completed}/${total}, ${time})`,'mutedGray')}`;
}
// One terminal React node, updated in place. No DOM injection or tail window.
export function progressStore(initial){let current=initial;const listeners=new Set();return {get:()=>current,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},set(next){current=next;for(const fn of listeners)fn();}};}
function ProgressRow({store}){
 const h=React.createElement;
 const [data,setData]=React.useState(store.get);
 React.useEffect(()=>{const off=store.subscribe(()=>setData(store.get()));setData(store.get());return off;},[store]);
 const {label,completed,total,elapsedMs,phaseMs,status}=data;
 const p=Number.isFinite(total)&&total>0&&Number.isFinite(completed)?Math.min(1,Math.max(0,completed/total)):null;
 const elapsed=(elapsedMs/1000).toFixed(1)+'s';
 const eta=p>0&&p<1?` · ETA ~${Math.ceil((phaseMs??elapsedMs)*(1-p)/p/1000)}s`:'';
 const color=status==='error'?'#d75f5f':status==='done'?'#00af5f':'#d7af5f';
 return h('div',{style:{display:'flex',alignItems:'center',flexWrap:'wrap',gap:8,fontFamily:'monospace',padding:'3px 0'}},
 h('span',{style:{color}},status==='done'?'✔':status==='error'?'✖':'↻'),h('span',{style:{color:'#ddd'}},label),
 p===null?null:h('span',{role:'progressbar','aria-valuenow':Math.floor(p*100),'aria-valuemin':0,'aria-valuemax':100,style:{display:'inline-block',width:180,height:9,background:'#333',borderRadius:2,overflow:'hidden'}},h('span',{style:{display:'block',height:'100%',width:`${p*100}%`,background:'#00af5f'}})),
 p===null?null:h('span',{style:{color:'#00afaf'}},`${Math.floor(p*100)}%`),
 h('span',{style:{color:'#999'}},`(${p===null?'':`${completed}/${total}, `}${elapsed}${eta})`));
}
export function createProgress(ns,title,{mutation=false,live=true,fallbackIntervalMs=1000}={}){
 const start=Date.now();let last=0,previous='',phaseStart=start,raw=false,finished=false;
 const store=progressStore({label:title,elapsedMs:0,status:'running'});
 ns.tprint(colorize(`${mutation?'⚠ ':''}Starting ${title}…`,mutation?'mutedRed':'mutedCyan'));
 if(live){
  try{if(typeof React==='undefined')throw Error('React global unavailable');if(typeof React.useState!=='function'||typeof React.useEffect!=='function')throw Error('React state/effect hooks unavailable');if(typeof ns.tprintRaw!=='function')throw Error('tprintRaw unavailable');ns.tprintRaw(React.createElement(ProgressRow,{store}));raw=true;}catch(e){ns.tprint(colorize('Progress fallback: '+String(e),'mutedYellow'));}
 }
 const finish=(message,status)=>{if(finished)return;finished=true;const elapsedMs=Date.now()-start;store.set({label:message,elapsedMs,status});if(!raw)ns.tprint(colorize(`${status==='done'?'✔':'✖'} ${message} (${(elapsedMs/1000).toFixed(1)}s)`,status==='done'?'mutedGreen':'mutedRed'));};
 if(raw&&typeof ns.atExit==='function')ns.atExit(()=>{if(!finished)finish('Operation interrupted','error');});
 return {report(label,completed,total){if(finished)return;const now=Date.now();if(label===previous&&now-last<(raw?1000:fallbackIntervalMs)&&completed!==total)return;if(label!==previous)phaseStart=now;previous=label;last=now;const data={label,completed,total,elapsedMs:now-start,phaseMs:now-phaseStart,status:'running'};store.set(data);if(!raw)ns.tprint(coloredProgressLine(data));},done(message){finish(message,'done');},fail(error){finish(String(error),'error');}};
}
