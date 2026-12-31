// Exhaustive compatibility test. Nothing in this module forecasts a duration.
export const vectorsSHA='d777619a6606ef985a879aaad6e565ea6f99f4cc8f62585a18c0c8ca13d35921';
export const countersSHA='7f48c69bd290bb0ca1b8ea9ca16629b80e81b27e61ce64a369e2bcf19aa0c59b';
export const resultSHA='4d42c3b5f5c25d2c45e3084598bf063448ba572428675d57baff1dee61a9f6b7';
function must(t,k){if(!t) throw new Error(k||'Invalid input');}
const small=(x,top)=>Number.isSafeInteger(x)&&x>=0&&x<top;
function median(xs){return [...xs].sort((x,y)=>x-y)[10];}
function endpoint(xs,mode,lower){
  return mode==='median'?median(xs):(lower?Math.min(...xs):Math.max(...xs));
}
export function ratio(n,d){
  must(Number.isSafeInteger(d)&&d>0&&Number.isSafeInteger(n)&&n>=0,'bad fraction');
  let x=n,y=d;
  while(y) [x,y]=[y,x%y];
  return [n/x,d/x];
}
export const gt=([a,b],[u,v])=>BigInt(a)*BigInt(v)>BigInt(b)*BigInt(u);
export function bounds(c,board,mode){
  must(['A','B','AB'].includes(board)&&['range','median'].includes(mode),'target');
  const lo=Math.max(...[...board].map(b=>endpoint(c.ns[b],mode,true)));
  const hi=Math.min(...[...board].map(b=>endpoint(c.ns[b],mode,false)));
  return {lo,hi};
}

export function evidence(vectors,counts){
  const {calls,rules,ticks}=vectors;
  must(calls.length===180&&rules.length===105&&rules[0]==='constant');
  must(Object.keys(ticks).length===96&&Object.keys(counts).length===96);
  const families=[...new Set(rules.slice(1).map(t=>t.split('/')[0]))];
  const cols=families.map(f=>rules.flatMap((n,k)=>n.startsWith(f+'/')?[k]:[]));
  must(cols.map(x=>x.length).join(',')==='30,20,18,12,24');
  for(const [k,x] of Object.entries(ticks)){
    must(x.length===105&&x[0]===1&&x.every(n=>n>0&&small(n,2**20)),k);
    must(Object.values(counts[k]).every(t=>small(t,2**32)),k);
  }
  const extras=Object.keys(counts[calls[0].key]);
  const observed=new Set();
  const rows=calls.map((c,i)=>{
    must(c.phase===i%2&&[0,1].includes(c.phase));
    must(c.label===c.batch+'-'+c.length&&c.key===c.batch+'-'+Math.ceil(c.length/128)+'/'+c.phase);
    must(i%2===0||c.label===calls[i-1].label);
    observed.add(c.label);
    for(const v of [c.ns.A,c.ns.B])must(v.length===21&&v.every(t=>small(t,2**20)&&t>0));
    return {...c,id:i,x:ticks[c.key],counts:counts[c.key]};
  });
  must(observed.size===90);
  // Direct integer products. Every pair is recomputed, including repeated vectors.
  const table=rows.map(a=>rows.map(b=>{
    let k=0;
    for(let r=1;r<rules.length;r++)if(b.x[r]*a.x[k]<a.x[r]*b.x[k])k=r;
    return k;
  }));
  return {rows,rules,table,extras,families,cols};
}

export function prepare(model,board,mode){
  const rows=model.rows.map(r=>({...r,...bounds(r,board,mode)}));
  const links=[];
  for(const a of rows)for(const b of rows){
    const k=model.table[a.id][b.id],x=a.x[k],y=b.x[k],l=a.lo*y,h=b.hi*x;
    const gap=[Math.max(l-h,0),l+h];
    links.push({a,b,k,x,y,gap});
  }
  return {...model,board,mode,rows,links};
}
export const scopes={
 all:()=>true,
 paired:({a,b})=>!a.phase&&b.id===a.id+1,
 sameKey:({a,b})=>a.key===b.key,
 samePhase:({a,b})=>a.phase===b.phase,
 first:({a,b})=>!a.phase&&!b.phase,
 repeat:({a,b})=>a.phase&&b.phase
};
export function extra(row,signal){
  if(signal==='bit')return 2-row.phase;
  if(signal==='none')return 1;
  must(Object.hasOwn(row.counts,signal),'unknown field');
  return 1+row.counts[signal];
}
export function analyse(panel,bps=300,scope='all',signal='miss'){
  // bps is in hundredths of a percent.
  must(small(bps,10001)&&Object.hasOwn(scopes,scope));
  const subset=panel.links.filter(scopes[scope]);
  const breaks=[],remaining=[],phases={'00':0,'01':0,'10':0,'11':0};
  let worst=subset[0],span=null;
  for (const r of subset){
    if(gt(r.gap,worst.gap))worst=r;
    let {a,b,x,y}=r;
    const u=(10000-bps)*a.lo,v=(10000+bps)*b.hi;
    const left=u*y,right=v*x;
    must(Number.isSafeInteger(left)&&Number.isSafeInteger(right),'tolerance overflow');
    if(left<=right)continue;
    breaks.push(r);
    phases[String(a.phase)+b.phase]++;
    if(!span||gt([u,v],span.need))span={need:[u,v],row:r};
    if(BigInt(u)*BigInt(extra(b,signal))>BigInt(v)*BigInt(extra(a,signal)))remaining.push(r);
  }
  return {worst,span,breaks,remaining,phases,count:subset.length,floor:ratio(...worst.gap)};
}
export function check(panel,result){
  const {results}=result;
  const v=results[panel.board+'-'+panel.mode];
  must(v.ordered===panel.links.length);
  const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const data=r=>[r.a.id,r.b.id,r.a.lo,r.b.hi,r.x,r.y,r.k];
  let groups=0;
  for(const [tag,ref] of Object.entries(v.floor)){
    const t=analyse(panel,300,tag);
    must(eq(t.floor,ref.ratio)&&eq(data(t.worst),ref.example),'unmatched threshold '+tag);
    groups++;
    if(tag!=='all')continue;
    must(t.breaks.length===v.violations&&t.phases['01']===v.violations,'violations');
    must(eq(ratio(...t.span.need),v.additionalSpan.ratio)&&eq(data(t.span.row),v.additionalSpan.example),'span');
    for(const n of panel.extras){
      const failed=t.breaks.filter(({a,b})=>97n*BigInt(a.lo)*BigInt(extra(b,n))>103n*BigInt(b.hi)*BigInt(extra(a,n)));
      must(failed.length===v.addedCounterStillFails[n],'extra signal '+n);
    }
  }
  const paired=panel.links.filter(scopes.paired);
  for(let j=0;j<90;j++){
    const actual=paired[j],z=v.paired[j];
    must(eq(ratio(...actual.gap),z.floor)&&eq(data(actual),z.example),'matched witness '+j);
  }
  for(const [ns,list] of Object.entries(v.violationsWithNS))for(let i=0;i<list.length;i++){
    const k=Number(ns);
    const n=paired.filter(({a,b,x,y})=>(100-i)*(a.lo-k)*y>(100+i)*(b.hi+k)*x).length;
    must(n===list[i],'endpoint expansion');
  }
  return {groups,ordered:panel.links.length,matched:paired.length};
}
