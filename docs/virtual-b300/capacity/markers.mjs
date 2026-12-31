import {answer,laws,adaptive,sum} from './law.mjs'
const req=(v,label)=>{if(!v)throw Error('Inconsistent capacity measurement: '+label)}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const int=(n,l=0,h=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=l&&n<=h
const specs={confirm:['second',42,106,438968,24646144],allocation:['fixed',153,336,893180,51295616]}
export function witness(row,i,limit){
  const r=row.best
  req(int(row.valid,0,row.tries)&&int(row.tries,1,limit),'repetitions')
  if(!row.valid){
    req(r===null&&row.radius===null&&row.run===null&&row.top.every(v=>v===null),'excluded')
    return 0
  }
  req(r&&r.length===10&&r.slice(0,9).every(z=>int(z)),'interval header')
  const [run,condition,grid,sm,n,g0,g1,c0,c1,list]=r
  req(condition===i&&grid===row.grid&&run<limit&&run===row.run,'provenance')
  req(list.length===n&&n&&row.top[2]===n&&n<=Math.min(...row.top),'joint count')
  req(int(row.saturated,0,148)&&int(row.whole,n,grid)&&row.top.every(t=>int(t,n,grid)),'peaks')
  req(sm<4096&&g1>g0&&c1>c0,'nonempty intersection')
  req(eq(row.radius,[Math.floor((g1-g0-1)/2),Math.floor((c1-c0-1)/2)]),'uncertainty')
  let last=-1
  for(const a of list){
    req(a.length===7&&a.every(x=>int(x)),'interval')
    const [k,b,d,g,h,s,t]=a
    req(b===sm&&d===sm&&k>last&&k<grid,'same SM and distinct block')
    req(g<=g0&&g1<=h&&s<=c0&&c1<=t,'interval inclusion')
    last=k
  }
  for(const [j,x,op]of [[3,g0,Math.max],[4,g1,Math.min],[5,c0,Math.max],[6,c1,Math.min]])
    req(x===op(...list.map(v=>v[j])),'common endpoints')
  return n
}
export function auditMarkers(d,s){
  const m=laws(d.controls)
  req(s.designs===d.designs&&['A','B','AB'].includes(Object.keys(s.boards).join('')),'source')
  let blocks=0,seen=0,runs=0
  for(const b of Object.values(s.boards)){
    req(eq(Object.keys(b).sort(),['allocation','confirm']),'plans')
    for(const [k,plan]of Object.entries(b)){
      const [id,n,t,total,outputs]=specs[k],rows=plan.rows,desc=d.inputs[id]
      req(plan.cases===t&&plan.conditions===n&&rows.length===n&&desc.length===n,'shape')
      req(plan.blocks===total&&plan.outputs===outputs,'footprint')
      req(Date.parse(plan.started)>Date.parse(plan.sealed)&&plan.sealed===(id==='second'?d.sealed:d.initial),'seal')
      const runsHere=new Set()
      for(const [i,row]of rows.entries()){
        req(row.goal===desc[i][5]&&int(row.driver,1,32)&&int(row.grid,1),'driver answer')
        const count=witness(row,i,t)
        if(count){req(!runsHere.has(row.run),'distinct launches');runsHere.add(row.run)}
        blocks+=count
      }
      const valid=sum(rows.map(z=>z.valid))
      req(valid+(plan.matches.excluded||0)===t&&sum(Object.values(plan.matches))===t,'excluded count')
      req(sum(rows.map(z=>z.tries))===t&&sum(rows.map(z=>z.tries*z.grid))===total,'grid count')
      req(sum(rows.map((z,i)=>z.tries*z.grid*32*desc[i][1]))===outputs,'checked outputs')
      req(int(plan.witnesses,valid,total),'all witnesses')
      const values=desc.map(a=>a.slice(1,5)),pred=m.map(l=>values.map(q=>answer(l,q)))
      if(id==='second'){
        const {confirm,candidate,path}=plan.adaptive,answers=[]
        req(eq(confirm,rows.slice(0,4).map(z=>z.driver)),'first four')
        for(const [j,a]of path){
          req(eq(adaptive(answers),values[j])&&rows[j].driver===a,'adaptive query')
          answers.push(a)
        }
        req(!adaptive(answers)&&[7,8].includes(path.length),'stopping step')
        const agree=pred.flatMap((p,i)=>path.every(([j,v])=>p[j]===v)?[i]:[])
        req(agree.length===0||eq(agree,[candidate]),'adaptive rule')
      }
      for(const source of ['driverModels','markerModels']){
        const tests=plan.models[source],stops=(id==='second'?[1,4,n]:[10,n])
        req(eq(Object.keys(tests).map(Number),stops),'model checkpoints')
        const measured=rows.map(z=>source==='driverModels'?z.driver:z.top[2])
        for(const cutoff of stops){
          for(const sense of ['equal','lower']){
            const survives=pred.flatMap((p,i)=>measured.slice(0,cutoff).every((z,j)=>z==null||(sense==='equal'?p[j]===z:p[j]>=z))?[i]:[])
            req(eq(survives,tests[cutoff][sense]),'candidate count')
          }
        }
      }
      seen+=n;runs+=t
    }
  }
  return {blocks,descriptors:seen,runs}
}
