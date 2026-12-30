// Fixed-input analysis. The recorded times are never used to generate a forecast.
export const method={panel:'Tile panel',trace:'Instruction pair',stream:'Every request',resident:'All on chip',cold:'Shared inputs',private:'Private stack',repeat:'Writes only'}
const modes=['resident','cold','stream','private','repeat']
const need=(p,s='Inconsistent records')=>{if(!p)throw Error(s)}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function times(r,k){
  if(k==='panel')return r.panel
  if(k==='trace')return [r.clock[1],r.clock[4]]
  const j=modes.indexOf(k)
  need(j>=0)
  return [r.clock[j],r.clock[j]]
}
export function sample(v){
  const y=[...v].sort((a,b)=>a-b)
  need(y.length===21&&y.every(t=>Number.isSafeInteger(t)&&t>0),'Need 21 positive integer times')
  return [y[0],y[10],y[20]]
}
export function features(r){
  return [r.flops,r.copies,...r.bytes,...r.grants]
}
export function evaluate(shapes,d){
  const readings=d.y.map(q=>q.map(row=>row&&row.map(sample)))
  const ready=i=>readings.every(r=>r[i])
  const fresh=shapes.map((h,i)=>!h.seen&&ready(i)?i:-1).filter(i=>i>=0)
  need(fresh.length===d.new&&fresh.length>0,'Missing new measurements')
  let repeats=0
  for(const i of fresh)repeats+=+readings.every(r=>r[i][0][0]>r[i][1][2])
  need(repeats===d.repeatClear,'Repeat interval comparison')
  const scores={}
  for(const k of Object.keys(method)){
    let mape=0,early=0,late=0,within=0
    for(const arm of [0,1])for(const epoch of [0,1]){
      let sum=0,sign=0,left=0,right=0,close=0,above=0
      for(const i of fresh){
        const y=readings[epoch][i][arm],t=times(shapes[i],k)[arm]
        sum+=Math.abs(t/y[1]-1)
        sign+=t/y[1]-1
        left+=+(t<y[0]);right+=+(t>y[2]);close+=+(Math.abs(t-y[1])*10<=y[1])
        above+=+(y[1]>shapes[i].ceiling)
      }
      const v=d.methods[k].at[arm*2+epoch],val=100*sum/fresh.length
      need(Math.abs(val-v.mape)<1e-8&&Math.abs(100*sign/fresh.length-v.signed)<1e-8&&left===v.early&&right===v.late&&close===v.within,'Score check '+k)
      need(above===d.bounds[arm*2+epoch],'Ceiling check')
      mape+=val/4;early+=left;late+=right;within+=close
    }
    need(Math.abs(mape-d.methods[k].mape)<1e-8)
    scores[k]={mape,early,late,within}
  }
  return {readings,fresh,repeats,scores}
}
export function bound(s,stats,i,j,arm){
  const a=features(s[i]),b=features(s[j])
  if(!a.every((x,k)=>x<=b[k]))return null
  const p=stats.readings
  if(!p.every(r=>r[i]&&r[j]))return null
  const test=(u,v)=>({a:u,b:v,e:Math.max(0,u-v)/(u+v)})
  return {median:test(Math.min(...p.map(r=>r[i][arm][1])),Math.max(...p.map(r=>r[j][arm][1]))),
    all:test(Math.min(...p.map(r=>r[i][arm][0])),Math.max(...p.map(r=>r[j][arm][2])))}
}
export function validate(x){
  const {shapes:s,boards,edges,cross}=x
  need(s.length===129&&s.filter(h=>h.seen).length===3,'Shape count')
  need(cross.jsMatches===645&&cross.jsGrants===36593991&&cross.crossCTA===645&&cross.grants===73187982,'Endpoint counts')
  const pairs=new Set()
  for(const r of s){
    need(r.k%128===0&&r.n%128===0&&r.flops===256*r.k*r.n&&r.copies===r.n/64&&r.copies<=148)
    need(r.panel.length===2&&r.clock.length===5&&r.grants.length===5&&r.bytes.length===5&&r.external.length===5)
    need([...r.panel,...r.clock,...features(r)].every(z=>Number.isSafeInteger(z)&&z>0))
    const [data,scale,out,stores,reads]=r.bytes
    need(out===2*128*r.n&&data===192*r.k*r.copies&&scale===288*r.k*r.copies/128)
    need(r.external[0]===0&&r.external[4]===out&&r.external[2]===data+scale+out+stores+reads&&r.external[1]===r.external[3]+stores+reads)
    const k=r.k+'/'+r.n
    need(!pairs.has(k),'Duplicate shape');pairs.add(k)
  }
  const used=new Set()
  for(const [a,i,j]of edges){
    need(a==='k'||a==='n')
    const b=a==='k'?'n':'k',u=s[i],v=s[j]
    need(u[a]<v[a]&&u[b]===v[b]&&!s.some(w=>w[b]===u[b]&&u[a]<w[a]&&w[a]<v[a]))
    need(!used.has(i+'/'+j));used.add(i+'/'+j)
  }
  need(edges.length===212&&edges.filter(z=>z[0]==='n').length===100)
  need(boards.A&&Object.keys(boards).every(x=>['A','B'].includes(x)))
  const results={}
  for(const [name,d]of Object.entries(boards)){
    need(d.y.length===2&&d.y.every(row=>row.length===129))
    const stats=results[name]=evaluate(s,d)
    for(const arm of [0,1]){
      const c=bound(s,stats,107,2,arm)
      if(c)for(const metric of ['median','all']){
        const z=c[metric],[a,b,u,v]=d.limits.check[2][arm][metric]
        need(a===z.a&&b===z.b&&v>0&&Math.max(0,a-b)*v===(a+b)*u,'Witness mismatch')
      }
      for(const axis of ['n','k']){
        const t={all:0,up:0,down:0,same:0,traceBoth:0,panelBoth:0,privateBoth:0,disjointUp:0,disjointDown:0,pooledUp:0,pooledDown:0,traceConflict:0,panelConflict:0,privateConflict:0}
        for(const [a,i,j]of edges)if(a===axis&&stats.readings.every(y=>y[i]&&y[j])){
          const v=stats.readings.map(y=>[y[i][arm],y[j][arm]])
          const change=v.map(([a,b])=>Math.sign(b[1]-a[1]))
          const up=v.every(([a,b])=>a[2]<b[0]),dn=v.every(([a,b])=>a[0]>b[2])
          t.all++
          t.up+=+change.every(x=>x>0);t.down+=+change.every(x=>x<0);t.same+=+(change[0]===change[1])
          t.disjointUp+=+up;t.disjointDown+=+dn
          t.pooledUp+=+(Math.max(...v.map(p=>p[0][2]))<Math.min(...v.map(p=>p[1][0])))
          t.pooledDown+=+(Math.min(...v.map(p=>p[0][0]))>Math.max(...v.map(p=>p[1][2])))
          for(const k of ['trace','panel','private']){
            const direction=Math.sign(times(s[j],k)[arm]-times(s[i],k)[arm])
            t[k+'Both']+=+change.every(x=>x===direction)
            t[k+'Conflict']+=+((up&&direction<=0)||(dn&&direction>=0))
          }
        }
        const witness=d.paired[arm].byaxis[axis].directions
        need(Object.entries(t).every(([k,v])=>witness[k]===v),'Direction count')
      }
    }
  }
  need(s[107].k===12288&&s[107].n===4480&&s[2].k===8960&&s[2].n===6144)
  need(same(boards.A.limits.check[2][1].median,[26144,20672,9,77]))
  return results
}
