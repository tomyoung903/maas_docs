// Recompute integer capacities and the decision tree from observed clock windows.
export const masks=Array.from({length:255},(_,i)=>i+1), widths=[8,16,32,64,128], target=[17,34,68,136], bytes=4161536;
export const warps=[0,1,2,3,4,5,6,7], count=m=>warps.reduce((n,i)=>n+(m>>i&1),0);
export const members=m=>warps.filter(i=>m>>i&1).join(', ');
export const hits=(layout,m)=>layout.some(v=>(v&m)===v);
export const demand=(cell,m,t)=>Math.ceil(count(cell&m)*bytes/t);
export function layouts(n=255){
  if(n===0)return [[]];
  const high=2**Math.floor(Math.log2(n)),rest=n-high,list=[];
  for(let a=rest;;a=(a-1)&rest){
    for(const prev of layouts(rest-a))list.push([...prev,a+high]);
    if(!a)break;
  }
  return list;
}
const ok=v=>{if(!v)throw Error('An evidence check failed')};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function path(tree,p,candidates){
  const q=[];let node=tree,live=candidates;
  while(node.length===3){
    const [m,y,n]=node,v=hits(p,m);
    ok((count(m)===2||count(m)===3)&&m>0&&m<=255&&q.length<7);
    live=live.filter(b=>hits(b,m)===v);
    node=v?y:n;
    q.push({m,v,left:live.length});
  }
  ok(live.length===1&&same(live[0],p)&&same([...node].sort((a,b)=>a-b),p));
  return q;
}
export function details(board,w,m){
  const series=board.widths[w][m-1],ordered=[...series].sort((a,b)=>a-b);
  const active=count(m),busy=hits(target,m)?2:1,work=active*bytes;
  const total=work/512,local=busy*bytes/256,pooled=work/1024;
  return {series,active,work,total,local,pooled,first:ordered[0],mid:ordered[3],last:ordered[6],busy,
    misses:series.filter(t=>t<total).length};
}
export function checkBoard(b,tree){
  const partitions=layouts(),pairs=partitions.filter(p=>p.every(m=>count(m)===2)),all=b.groups;
  ok(partitions.length===4140&&pairs.length===105);
  const histories=pairs.map(p=>path(tree,p,pairs));
  ok(histories.filter(p=>p.length===6).length===23&&histories.filter(p=>p.length===7).length===82);
  const times=[0];let bad=0,low=Infinity,high=0;
  for(const m of masks){
    let fastest=Infinity;
    for(const w of widths){
      const a=details(b,w,m);
      ok(a.series.length===7&&a.series.every(t=>Number.isSafeInteger(t)&&t>0));
      ok(a.first>=a.local&&a.first>=a.pooled);
      ok((a.first>=32512)===hits(target,m)&&(a.last>=32512)===hits(target,m));
      bad+=a.misses;fastest=Math.min(fastest,a.first);
      if(a.busy===2)low=Math.min(low,a.first);else high=Math.max(high,a.last);
    }
    times.push(fastest);
  }
  ok(bad===b.summary.shared512&&low>high);
  const cuts=masks.filter(m=>m===255||count(m)===4&&!hits(target,m));
  ok(cuts.length===17);
  const min=[0],lost=[];
  for(const c of masks){
    const allMax=Math.max(...masks.map(m=>demand(c,m,times[m])));
    const chosen=cuts.map(m=>demand(c,m,b.widths[32][m-1][0]));
    ok(Math.max(...chosen)===allMax&&all.minimum[c-1]===allMax);
    min.push(allMax);
    if(cuts.includes(c)){
      const next=Math.max(...masks.map(m=>m===c?0:demand(c,m,times[m])));
      ok(next<allMax);
      lost.push([c,b.widths[32][c-1][0],allMax,next]);
    }
  }
  ok(same(lost,all.cuts));
  const results=partitions.map(p=>({p,k:p.length,c:Math.max(...p.map(m=>min[m]))}));
  let total=0;
  for(const [k,c,n]of all.hist){
    ok(results.filter(r=>r.k===k&&r.c===c).length===n);total+=n;
  }
  ok(total===4140);
  const paired=pairs.map(p=>Math.max(...p.map(m=>min[m])));
  ok(paired.filter(x=>x===255).length===1&&paired.filter(x=>x===509).length===104);
  const i=pairs.findIndex(p=>same(p,target));
  ok(i>=0&&paired[i]===255&&same(histories[i].map(({m,v})=>[m,Number(v)]),b.path));
  const atMostFour=results.filter(r=>r.k<=4);
  ok(atMostFour.length===2795&&atMostFour.filter(r=>r.c<=508).length===1);
  return {min,results,lost,times,low,high,bad,pairs,histories,i};
}
export const survive=(checked,k)=>checked.results.reduce((acc,r)=>(acc[r.k-1]+=Number(r.c<=k),acc),Array(8).fill(0));
