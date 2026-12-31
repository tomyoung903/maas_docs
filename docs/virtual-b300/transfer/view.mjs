import {report,groups,comparison,validate} from './calc.mjs'
const el=id=>document.getElementById(id)
const us=v=>(v/1000).toFixed(3)
const pct=(v,k=2)=>v.toFixed(k)+'%'
const kinds={
 apart:'matrix operands only',
 reads:'also shared loads',
 stores:'also shared loads and stores',
 together:'all shared traffic, overlapped',
 sequential:'all shared traffic, serialized'
}
function describe(s) {
  const [a,b,c]=s.split('-')
  return (a==='stream'?'Streaming':'Local')+' · '+(b==='shared'?'shared':'split')+' TMEM · '+kinds[c]
}
const arm=i=>i===0?'first':'repeat'
function details(d) {
  const model=el('rule').value, batch=Number(el('batch').value),board=el('board').value,i=Number(el('arm').value)
  const v=report(d,model,board,[i],batch)
  const max=Math.ceil(Math.max(...v.rows.map(t=>Math.max(t.p,t.hi)))/10000)*10000
  const scale=v=>100*v/max+'%'
  const tag=model===d.primary?'Primary rule':model===d.reference?'Reference rule':'Comparison rule'
  el('ruleText').textContent=tag+' · '+model+' · same prediction for the first call and the repeat.'
  el('summary').textContent=board+' · '+batch+' sequences · '+arm(i)+'   /   '+pct(v.mape)+' mean absolute percentage error   /   '+v.right+' of '+v.cross+' tile crossings correct   /   '+pct(v.ratio)+' ratio error'
  el('axis').textContent='0 – '+max/1000+' μs'
  el('times').innerHTML=v.rows.map(({p,lo,y,hi,err,row:r})=>{
    const mark=r.t===129||r.t===256
    return '<tr class="'+(mark?'focus ':'')+(r.t===r.boundary-1?'start':'')+'"><th scope="row">'+r.t+'</th>'+
      '<td><div aria-hidden="true" class="segment"><i class="spanline" style="left:'+scale(lo)+';width:'+scale(hi-lo)+'"></i><i class="dot" style="left:'+scale(y)+'"></i><i class="marker" style="left:'+scale(p)+'"></i></div></td>'+
      '<td class="teal">'+us(p)+'</td><td class="blue">'+us(y)+'</td><td class="muted">'+us(lo)+' – '+us(hi)+'</td><td>'+pct(err*100)+'</td></tr>'
  }).join('')
}
function bounds(d){
 const b=el('boundBoard').value,m=el('measure').value,k=el('featuresIn').value
 const a=groups(d,b,k,m)
 const msg=(x,t)=>x.b+' sequences · '+x.t+' tokens · '+arm(x.i)+' · <b>'+us(t)+' μs</b>'
 el('limits').innerHTML='<div class="pair"><div><strong>'+pct(a.value,4)+'</strong>minimum worst-case error</div><div><strong>'+a.count+'</strong>groups across 180 targets</div><div><strong>'+a.fail5+'</strong>groups that cannot reach 5%</div></div>'+
    '<div class="eq"><div>'+msg(a.high,a.high.lo)+'</div><div>'+msg(a.low,a.low.hi)+'</div>'+
    '<div class="muted">('+us(a.high.lo)+' − '+us(a.low.hi)+') / ('+us(a.high.lo)+' + '+us(a.low.hi)+') = '+pct(a.value,4)+'</div></div>'
 el('bands').innerHTML=a.cases.map((x,j)=>'<span title="Group '+(j+1)+' · '+pct(x.value,4)+'" class="'+(x.value>5?'exceeds':'')+'" style="height:'+Math.max(.65,x.value*100/12)+'%"></span>').join('')
 el('foot').textContent='One bar per group, ordered by its error floor. Orange exceeds 5%. The top of the scale is 12%. The pair above forces the largest error on board '+b+'. '+(m==='median'?'Both values are medians.':'The values are the closest permitted endpoints of the two ranges.')
}
async function start(){
 const v=await fetch('clocks.json')
 if(!v.ok)throw Error('Timing data unavailable')
 const d=await v.json()
 validate(d)
 const c=comparison(d)
 if(c.strict!==360 || c.repeat!==180)throw Error('Unexpected result')
 for(const k of d.rules)el('rule').add(new Option(describe(k),k))
 for(const n of [...new Set(d.rows.map(r=>r.b))].sort((a,b)=>a-b))el('batch').add(new Option(n,n))
 const pick=()=>{el('rule').value=d.primary;el('board').value='B';el('arm').value='1';el('batch').value='74';details(d)}
 for(const k of ['rule','batch','board','arm'])el(k).addEventListener('change',()=>details(d))
 for(const k of ['featuresIn','measure','boundBoard'])el(k).addEventListener('change',()=>bounds(d))
 el('mainRule').onclick=()=>{el('rule').value=d.primary;details(d)}
 el('baseRule').onclick=()=>{el('rule').value=d.reference;details(d)}
 el('example').onclick=pick
 el('planned').innerHTML=d.plans.map(v=>'<tr><th scope="row">'+v.b+'</th><td>'+us(v.ns[0])+'</td><td>'+us(v.ns[1])+'</td><td class="orange">Tie</td><td><code title="'+v.digest+'">'+v.digest.slice(0,14)+'…</code></td></tr>').join('')
 pick();bounds(d)
}
start().catch(e=>{el('failure').hidden=false;el('failure').textContent='Could not verify the chart data. The offline downloads are below.';console.error(e)})
