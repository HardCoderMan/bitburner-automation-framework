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

export function incomeObservation(ns){
 const reset=ns.getResetInfo().lastAugReset,time=Date.now(),cash=ns.getServerMoneyAvailable('home');
 let source=null,stock=null;
 try{source=ns.getMoneySources().sinceInstall;}catch{}
 try{
  if(ns.stock.hasTixApiAccess()){
   const symbols=ns.stock.getSymbols();let value=0;
   if(!Array.isArray(symbols)||!symbols.length||new Set(symbols).size!==symbols.length)throw Error('Invalid symbols');
   for(const sym of symbols){const [l,,s]=ns.stock.getPosition(sym);
    if(![l,s].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid positions');
    if(l>0)value+=ns.stock.getSaleGain(sym,l,'L');
    if(s>0)value+=ns.stock.getSaleGain(sym,s,'S');
   }
   if(Number.isFinite(value))stock={value};
  }
 }catch{}
 return {time,reset,cash,source,stock};
}
