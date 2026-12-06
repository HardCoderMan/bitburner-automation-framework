/** Pure solvers. Unknown contract names remain unsupported. */
export function solveExtra(type,data){
 switch(type){
 case 'Sanitize Parentheses in Expression': {
  let level=new Set([data]);
  const valid=s=>{let n=0;for(const c of s){if(c==='(')n++;if(c===')'&&--n<0)return false;}return n===0;};
  while(level.size){const good=[...level].filter(valid);if(good.length)return good.sort();const next=new Set();for(const s of level)for(let i=0;i<s.length;i++)if(s[i]==='('||s[i]===')')next.add(s.slice(0,i)+s.slice(i+1));level=next;}return [];
 }
 case 'Find All Valid Math Expressions': {
  const [digits,target]=data,out=[];
  function visit(i,expr,total,last){if(i===digits.length){if(total===target)out.push(expr);return;}for(let j=i+1;j<=digits.length;j++){if(j>i+1&&digits[i]==='0')break;const token=digits.slice(i,j),n=Number(token);if(i===0)visit(j,token,n,n);else{visit(j,expr+'+'+token,total+n,n);visit(j,expr+'-'+token,total-n,-n);visit(j,expr+'*'+token,total-last+last*n,last*n);}}}
  visit(0,'',0,0);return out.sort();
 }
 case 'Shortest Path in a Grid': {
  const n=data.length,m=data[0].length;if(data[0][0]||data[n-1][m-1])return '';
  const q=[[0,0,'']],seen=new Set(['0,0']);for(let i=0;i<q.length;i++){const [r,c,path]=q[i];if(r===n-1&&c===m-1)return path;for(const [dr,dc,k] of [[1,0,'D'],[-1,0,'U'],[0,1,'R'],[0,-1,'L']]){const x=r+dr,y=c+dc,key=x+','+y;if(data[x]?.[y]===0&&!seen.has(key)){seen.add(key);q.push([x,y,path+k]);}}}return '';
 }
 case 'Compression III: LZ Compression': {
  // Dynamic programming on position and next chunk type. A zero chunk switches type.
  const s=data,n=s.length,best=Array.from({length:n+1},()=>[null,null]);best[0][0]='';
  const put=(i,t,v)=>{if(best[i][t]===null||v.length<best[i][t].length)best[i][t]=v;};
  for(let i=0;i<n;i++){
   const a=best[i][0],b=best[i][1];if(a!==null)put(i,1,a+'0');if(b!==null)put(i,0,b+'0');
   for(let len=1;len<=9&&i+len<=n;len++){
    if(best[i][0]!==null)put(i+len,1,best[i][0]+len+s.slice(i,i+len));
    if(best[i][1]!==null)for(let off=1;off<=9&&off<=i;off++){let ok=true;for(let k=0;k<len;k++)if(s[i+k]!==s[i+k-off]){ok=false;break;}if(ok)put(i+len,0,best[i][1]+len+off);}
   }
  }
  return best[n].filter(v=>v!==null).sort((a,b)=>a.length-b.length)[0]??'';
 }
 default:return null;
 }
}
