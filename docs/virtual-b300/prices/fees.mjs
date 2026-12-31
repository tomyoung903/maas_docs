// A falsification test for shared rules. No simulator reads this module.
import {evidence,prepare,ratio,gt,vectorsSHA,countersSHA} from './logic.mjs';
export const files={
  'inputs/vectors.json':vectorsSHA,
  'inputs/counters.json':countersSHA,
  'inputs/fields.json':'c76148776d79d81d4f20830027dffac3796dbcfdd9e2ff2c8e9e5a0671d51f51',
  'summary/four.json':'11506d07f9bf9c1baf5bcfed22fe4ee93ef2131423b9d97a7749f5398c2f8aa8',
  'summary/triples.json':'3fb7beaffa0bb45aae6ead279dd006efbae8c762458cce07de5ce08693dbd123',
  'summary/quartets.json':'3066204bb6844c3cccbf3ab8bb3551ba478774b2647e32c9a3818ca06c9201f0'
};
function must(test,key='input'){if(!test)throw new Error('Check failed for '+key);}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const integer=(x)=>{must(Number.isSafeInteger(x),'exact integer');return x;};
const frac=(p,q)=>{const [a,b]=ratio(Math.abs(integer(p)),integer(q));return [Math.sign(p)*a,b];};
export const value=([p,q])=>p/q;
const eq=(x,y)=>!gt(x,y)&&!gt(y,x);
const key=a=>a.join(',');
const bound=(r,pad)=>[970*(r.lo-pad),1030*(r.hi+pad)];
function pair(panel,i,j,pad){
  const a=panel.rows[i],b=panel.rows[j],k=panel.table[i][j];
  const x=a.x[k],y=b.x[k];
  const g=integer(bound(a,pad)[0]*y-bound(b,pad)[1]*x);
  const d=integer(a.counts.miss*y-b.counts.miss*x);
  must(d>0||g<=0,'no immediate conflict');
  if(g>0)return {min:ratio(g,d),i,j,k};
  if(d<0)return {max:ratio(-g,-d),i,j,k};
  return null;
}
export function group(panel,ids,pad=0){
  must(Number.isInteger(pad)&&pad>=0&&pad<=1000&&ids.length>0);
  let lower=[0,1],upper=null,w1=null,w2=null;
  for(const i of ids){
    const a=panel.rows[i];
    if(a.counts.miss){
      const r=ratio(bound(a,pad)[1],a.counts.miss);
      if(!upper||gt(upper,r)){upper=r;w2=[i];}
    }
    for(const j of ids){
      const test=pair(panel,i,j,pad);
      if(test?.min&&gt(test.min,lower)){lower=test.min;w1=[i,j];}
      if(test?.max&&(!upper||gt(upper,test.max))){upper=test.max;w2=[i,j];}
    }
  }
  return {lower,upper,w1,w2,possible:upper===null||!gt(lower,upper)};
}
export function pencil(panel,ids,weights,pad=0){
  const [a,b,c,d]=ids.map(i=>panel.rows[i]);
  const [p,q,r,s]=weights;
  const f=bound(a,pad)[0],g=bound(b,pad)[1],l=bound(c,pad)[0],h=bound(d,pad)[1];
  const lk=integer(p*a.counts.miss-q*b.counts.miss);
  const uk=integer(s*d.counts.miss-r*c.counts.miss);
  must(lk>0&&uk>=lk&&a.x.every((x,k)=>p*x<=q*b.x[k]&&r*c.x[k]<=s*d.x[k]),'weighted order');
  const L=p*(a.lo-pad)+r*(c.lo-pad),H=q*(b.hi+pad)+s*(d.hi+pad);
  const lower=frac(p*f-q*g,lk),upper=frac(s*h-r*l,uk);
  return {lower,upper,L,H,blocked:gt(lower,upper),ordered:97*L>103*H,
    gap:frac(L-H,L+H),margin:frac(97*L-103*H,97*(p+r)+103*(q+s))};
}
export function convex(panel,cert,pad=0){
  const [i,j,k]=cert.id,[p,q]=cert.weights,[x,y,z]=[i,j,k].map(n=>panel.rows[n]);
  const endpoints=[x.lo-pad,y.hi+pad,z.hi+pad];
  const L=(p+q)*endpoints[0],H=p*endpoints[1]+q*endpoints[2];
  return {endpoints,L,H,gap:frac(L-H,L+H),margin:frac(97*L-103*H,200*(p+q)),blocked:97*L>103*H};
}
function conflicting(panel,expected){
  const n=panel.rows.length;
  const lows=[],highs=[];
  // Collapse each unordered pair to two extremal prices before crossing
  // pairs. Includes single-row tests. Denominators are kept exact.
  for(let i=0;i<n;i++)for(let j=i;j<n;j++){
    const z=group(panel,i===j?[i]:[i,j]);
    must(z.possible,'a pair');
    if(z.lower[0]>0)lows.push([z.lower,i,j]);
    if(z.upper)highs.push([z.upper,i,j]);
  }
  const threshold=lows.reduce((v,[w])=>gt(w,v)?w:v,[0,1]);
  const relevant=highs.filter(([u])=>gt(threshold,u));
  const keys=new Set();
  for(const [v,i,j]of lows)for(const [u,k,l]of relevant)if(gt(v,u)){
    const set=new Set([i,j,k,l]);
    must(set.size===4,'every triple');
    keys.add(key([...set].sort((a,b)=>a-b)));
  }
  must(keys.size===expected.length&&expected.every(a=>keys.has(key(a)))&&new Set(expected.map(key)).size===keys.size,'four-call sets');
  return keys;
}
export function verify([v,c,fields,four,triples,quartets]){
  const model=evidence(v,c);
  const fieldsAt=i=>fields.rows[model.rows[i].key];
  const bothAt=i=>model.rows[i].x.concat(fieldsAt(i));
  const names=model.rules.concat(fields.names);
  must(fields.source===four.pipeline&&four.samples===vectorsSHA&&triples.samples===vectorsSHA&&quartets.source===vectorsSHA,'sources');
  must(names.length===1017&&new Set(names).size===1017&&fields.names[800]==='113/miss');
  for(const r of model.rows){
    const fs=fieldsAt(r.id);
    must(fs.length===912&&fs[800]===r.counts.miss&&fs.every(x=>Number.isSafeInteger(x)&&x>=0&&x<2**32));
  }
  const signals=model.rows.map(r=>bothAt(r.id));
  must(new Set(names.map((_,i)=>signals.map(row=>row[i]).join(','))).size===triples.distinct,'distinct signals');
  for(const cert of Object.values(triples.cases)){
    const [a,b,d]=cert.id.map(bothAt),[p,q]=cert.weights;
    const bad=a.flatMap((x,i)=>(p+q)*x>p*b[i]+q*d[i]?[i]:[]);
    must(same(bad,cert.bad)&&same(bad.map(i=>names[i]),cert.labels),'exceptions');
  }
  const {ledger}=four;
  const [a,b,d,e]=ledger.ids.map(fieldsAt);
  const list=a.flatMap((x,i)=>54*x+d[i]<=56*b[i]+e[i]?[i]:[]);
  const primary=fields.names.flatMap((t,i)=>['miss','hbmSectors','stallsHBM'].includes(t.split('/')[1])?[i]:[]);
  must(same(list,ledger.retained)&&list.length===756&&same(primary,ledger.important)&&primary.length===72&&primary.every(k=>list.includes(k)),'ledger');
  const pages={},sets={};
  for(const b of ['A','B','AB']){
    const panel=prepare(model,b,'range');
    const data=ledger.results[b];
    const z=pencil(panel,ledger.ids,[54,56,1,1]);
    must(z.ordered&&z.blocked&&value(z.margin)>100&&z.L===data.L&&z.H===data.H);
    for(const k of ['gap','lower','upper','margin'])must(same(z[k],data[k]),b+' '+k);
    for(const cert of Object.values(triples.cases)){
      const w=convex(panel,cert);
      for(const k of ['endpoints','gap','margin'])must(same(w[k],cert.stats[b][k]),b+' '+k);
    }
    if(b==='AB')continue;
    pages[b]=panel;
    const all=group(panel,panel.rows.map(r=>r.id));
    const ref=four.sharp[b];
    must(!all.possible&&eq(all.lower,ref.lower)&&eq(all.upper,ref.upper),'full constraints');
    sets[b]=conflicting(panel,quartets[b]);
    for(const p of quartets.examples){
      const row=pencil(panel,[16,17,p.second+1,p.second],p.weights);
      must(row.ordered&&same(row.gap,p.tests[b].gap)&&same(row.margin,p.tests[b].margin));
    }
  }
  const res=quartets.A.filter(q=>sets.B.has(key(q)));
  must(same(res,quartets.joint)&&quartets.sets===180*179*178*177/24&&quartets.shapes===90*89/2);
  for(const f of ['A','B','joint']){
    const twice=quartets[f].filter(q=>new Set(q.map(i=>i>>1)).size===2);
    must(twice.length===quartets.matched[f]);
    if(f==='joint')must(same(twice,quartets.examples.map(a=>[16,17,a.second,a.second+1])));
  }
  return {model,pages,four,triples,quartets};
}
