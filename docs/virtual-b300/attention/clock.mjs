const el=k=>document.getElementById('cl-'+k)
const pct=x=>x.toFixed(2)+'%'
const us=x=>(x/1000).toFixed(3)
const n=x=>x.toLocaleString('en-US')
function valid(t){if(!t)throw new Error('Unexpected clock certificate')}
function ratio([a,b]){valid(a>=0&&a<b&&Number.isSafeInteger(a)&&Number.isSafeInteger(b));return a/b}
export function bounds(z,rows){
  valid(z.shape==='peak'&&z.items.length===3)
  const [b,a,c]=z.items
  valid(a.x<b.x&&b.x<c.x)
  const field=z.field==='stream'?'ticks':'localTicks'
  for(const item of z.items){
    const r=rows[item.id]
    valid(r.id===item.id&&item.x===r[field])
    valid(item.lo===(z.kind==='Range'?r.fastest:r.median))
    valid(item.hi===(z.kind==='Range'?r.slowest:r.median))
  }
  const low=(c.x-a.x)*b.lo, high=(c.x-b.x)*a.hi+(b.x-a.x)*c.hi
  const limit=ratio(z.limit),pair=ratio(z.pair)
  valid(Number.isSafeInteger(high)&&Number.isSafeInteger(low)&&low>high&&limit>pair)
  valid(BigInt(low-high)*BigInt(z.limit[1])===BigInt(low+high)*BigInt(z.limit[0]))
  return {z,a,b,c,pair,limit,mid:high/(c.x-a.x),share:(b.x-a.x)/(c.x-a.x)}
}
export function inspect(g,t){
  valid(Number.isInteger(t)&&t>=0&&t<=500)
  const {z,mid,b}=g,rel=t/1000
  const ok=([e,k])=>1000n*BigInt(e)<=BigInt(k)*BigInt(t)
  return {all:ok(z.limit),pairs:ok(z.pair),rel,ceiling:mid*(1+rel),bottom:b.lo*(1-rel)}
}
export function draw(g,rows,t){
  const {a,b,c,z}=g
  const {all,pairs,rel,ceiling,bottom}=inspect(g,t)
  const num=n(z.count*(z.count-1)/2)
  const verdict=all?'One line can reach every input.':pairs?'Every pair can fit. The three together cannot.':'At least one pair already rules this out.'
  const result=all?'The allowed error reaches the certified limit for all '+z.count+' inputs.':pairs?'Each of the '+num+' pairs can use a different line. One common line falls at least '+us(bottom-ceiling)+' µs short at the middle input if it covers both endpoints.':'The strongest pair alone needs '+pct(100*g.pair)+'.'
  const bar=(v,title,col)=>'<div class="cl-bar"><span>'+title+'</span><div><i style="width:'+(200*v)+'%;background:var(--'+col+')"></i><em style="left:'+(200*rel)+'%"></em></div><b class="'+col+'">'+pct(100*v)+'</b></div>'
  const line=(v,kind)=>{
    const r=rows[v.id]
    return '<tr'+(v===b?' class="focus"':'')+'><td>'+kind+' · '+v.id+'</td><td>'+n(r.tokens)+'</td><td>'+n(r.heads)+'</td><td>'+n(v.x)+'</td><td>'+us(v.lo)+(v.hi===v.lo?'':'–'+us(v.hi))+'</td><td>'+us(v.lo*(1-rel))+'–'+us(v.hi*(1+rel))+'</td></tr>'
  }
  return '<div class="cl-group"><div class="cl-title"><b>Minimum worst error</b><span>White mark · allowed error</span></div>'+bar(g.pair,'Hardest pair','teal')+bar(g.limit,'All '+z.count+' inputs','purple')+'</div>'+
    '<div class="verdict '+(all?'good':'bad')+'"><b>'+verdict+'</b> '+result+'</div>'+
    '<div class="scroll" tabindex="0" aria-label="Three observations that force this bound"><table><thead><tr><th>Input</th><th>Tokens</th><th>Heads</th><th>Model ticks</th><th>Target (µs)</th><th>Allowed (µs)</th></tr></thead><tbody>'+
    line(a,'Left')+line(b,'Middle')+line(c,'Right')+'</tbody></table></div>'+
    '<p>Input '+b.id+' lies '+pct(100*g.share)+' of the way from '+a.id+' to '+c.id+' in model ticks. On a straight line its time has to be the same fraction of the way between the endpoint times. Even taking their largest allowed values gives at most <b>'+us(ceiling)+' µs</b>. The middle input needs at least <b>'+us(bottom)+' µs</b>.</p>'+
    '<p class="muted">Exact worst error &nbsp; '+n(z.limit[0])+' / '+n(z.limit[1])+' &nbsp; · &nbsp; Bounds use integer ticks and nanoseconds before rounding.</p>'
}
function start([data,info]){
  const rows=data.rows
  valid(rows.length===255&&Object.keys(info).length===12)
  const entries=Object.fromEntries(Object.entries(info).map(([k,z])=>[k,bounds(z,rows)]))
  const slider=el('tol')
  function update(){
    const key=el('group').value+el('clock').value+el('target').value
    const g=entries[key]
    el('tolval').textContent=Number(slider.value).toFixed(1)+'%'
    el('out').innerHTML=draw(g,rows,Math.round(10*Number(slider.value)))
  }
  for(const s of ['group','clock','target'])el(s).onchange=update
  slider.oninput=update
  update()
  el('ready').hidden=false;el('waiting').hidden=true
}
if(typeof document!=='undefined'){
  Promise.all(['results.json','bounds.json'].map(f=>fetch(f).then(r=>{valid(r.ok);return r.json()}))).then(start).catch(err=>{
    el('waiting').textContent='Could not verify the inputs. Download the proof to check the numbers locally.'
    console.error(err)
  })
}
