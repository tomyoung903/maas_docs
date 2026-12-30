const $=id=>document.getElementById(id)
const put=(id,value)=>{$(id).innerHTML=value}
const check=x=>{if(!x)throw Error('Invalid paired forecast')}
const B=[4,12,44,68,72,74],K=[128,256,384,1024,2048]
function study(data){
  const rows=data.draws
  check(data.n===90 && data.arms===2 && rows.length===90 && /^[a-f0-9]{64}$/.test(data.seal))
  const index=new Map()
  for(const x of rows){
    check(B.includes(x.b)&&K.includes(x.boundary)&&Math.abs(x.boundary-x.t)<=1)
    check([x.ns,x.ticks,x.charged,x.dirty].every(v=>v.length===2&&v.every(n=>Number.isSafeInteger(n)&&n>=0)))
    check(x.ns.every((n,i)=>n>0 && Math.ceil(x.ticks[i]*1000/2032)===n))
    check(x.work===x.b*35651584*Math.ceil(x.t/128))
    index.set(x.b+','+x.t,x)
  }
  check(index.size===90)
  const first=rows.filter(r=>r.t===r.boundary)
  const row=(b,t)=>index.get(b+','+t)
  const same=first.filter(x=>x.ns[0]===row(x.b,x.t-1).ns[0]).length
  const jumps=first.filter(x=>x.ns[0]<row(x.b,x.t+1).ns[0]).length
  const faster=rows.filter(x=>x.ns[1]<x.ns[0]).length
  const ties=rows.filter(x=>x.ns[1]===x.ns[0]).length
  const less=rows.filter(x=>x.charged[1]<x.charged[0]).length
  check(same===30 && jumps===30 && faster===0 && ties===90 && less===81)
  const opts=xs=>xs.map(v=>'<option value="'+v+'">'+v.toLocaleString('en-US')+'</option>').join('')
  put('batchSize',opts(B))
  put('edgeSize',opts(K))
  $('batchSize').value='74'
  $('edgeSize').value='2048'
  $('sealName').textContent='Sealed '+new Date(data.utc).toLocaleString('en-SG',{timeZone:'Asia/Singapore',hour12:false})+' SGT · SHA-256 '+data.seal
  $('forecastTotal').textContent='Across the 30 boundaries, '+same+' first-pass comparisons tie within a tile and '+jumps+' take longer after crossing it. Across all 90 shapes the repeat uses less HBM traffic in '+less+' cases, runs faster in '+faster+' and has the same predicted duration in '+ties+'.'
  function render(){
    const b=Number($('batchSize').value),t=Number($('edgeSize').value),mode=$('dimension').value
    const group=[row(b,t-1),row(b,t),row(b,t+1)]
    const max=Math.max(...group.flatMap(x=>x[mode]),1)
    const format=n=>mode==='ns'?(n/1000).toFixed(3)+' µs':(n/1048576).toFixed(3)+' MiB'
    put('forecastBars',group.map(x=>'<b>'+x.t.toLocaleString('en-US')+' tokens</b>'+x[mode].map((n,i)=>'<div><i class="'+(i?'repeat':'first')+'" style="width:'+100*n/max+'%"></i></div><span>'+format(n)+'</span>').join('')).join('<hr>'))
    const delta=(a,b)=>a===b?'no change':(b>a?'+':'−')+format(Math.abs(b-a))
    const diff=i=>delta(group[1][mode][i],group[2][mode][i])
    put('forecastDetail','At '+(t+1).toLocaleString('en-US')+' tokens a new tile begins. Relative to '+t.toLocaleString('en-US')+' tokens the model predicts <b class="blue">'+diff(0)+'</b> on the first pass and <b class="teal">'+diff(1)+'</b> on the repeat.')
  }
  for(const k of ['batchSize','edgeSize','dimension'])$(k).onchange=render
  render()
  $('trialLive').hidden=false;$('trialLoading').hidden=true
}
fetch('paired.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(study).catch(e=>{
  $('trialLoading').textContent='Could not verify the paired records. '+e.message+'. The original files are linked below.'
})
