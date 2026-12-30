const pick=id=>document.getElementById('f-'+id)
const int=n=>n.toLocaleString('en-US')
const us=n=>(n/1000).toFixed(3)
const change=(a,b)=>((b>a?'+':'')+((b/a-1)*100).toFixed(1))+'%'
export const alternatives={
  SWB:"Wait for the whole wave",
  stream:"Grouped · shared link",
  local:"Grouped · local service",
  SCR:"Cyclic order · refill",
  SCB:"Cyclic order · wait",
  LWR:"Local service · refill",
  LWB:"Local service · wait",
  LCR:"Local · cyclic order · refill",
  LCB:"Local · cyclic order · wait"
}
export const heads=Array.from({length:12},(_,i)=>18+i*4)
export const groups=['one','inside','two']
const guard=k=>{if(!k)throw new Error('Invalid forecast')}
export function validate(data){
  const words=['SWR',...Object.keys(alternatives)]
  const {rows}=data
  guard(rows.length===108&&data.model==='ede45c2a1910ebdae125d3a620ece2586588bbd2c33527697e4ac26f0c55300c')
  for(const q of ['archive','forecast','sha'])guard(/^[0-9a-f]{64}$/.test(data[q]))
  guard(data.reference.outputs===682131456&&new Set(rows.map(r=>r.key)).size===108)
  let sum=0
  for(const [i,r] of rows.entries()){
    const h=heads[Math.floor(i/9)],g=groups[Math.floor((i%9)/3)]
    const b=128*(Math.floor((g==='two'?592:296)/h)+(g==='inside'?1:0))
    guard(r.id===300+i&&r.heads===h&&r.group===g&&r.step===(i%3-1)*4)
    guard(r.tokens===r.step+b&&r.boundary===b&&r.blocks===Math.ceil(r.tokens/128)*h)
    guard(Number.isSafeInteger(r.issues)&&r.issues>0)
    guard(Object.keys(r.ns).length===words.length&&Object.keys(r.ticks).length===words.length)
    for(const k of words){
      guard(Number.isSafeInteger(r.ticks[k])&&r.ticks[k]*592>=r.issues)
      guard(r.ns[k]===Math.ceil(1000*r.ticks[k]/2032))
    }
    guard(r.ticks.local===r.ticks.LCB)
    if(r.blocks<=296)for(const k of ['SW','SC','LW','LC'])guard(r.ticks[k+'B']===r.ticks[k+'R'])
    sum+=r.issues
  }
  guard(sum===data.issues)
  guard(rows[2].ns.SWR===76660&&rows[2].ns.SWB===129838)
  return data
}
export function triple(rows,h,g){
  const a=rows.filter(r=>r.heads===h&&r.group===g)
  guard(a.length===3&&a[2].blocks-a[0].blocks===h&&a[1].blocks===a[0].blocks)
  return a
}
export function view(rows,h,g,mode){
  const a=triple(rows,h,g)
  guard(Object.hasOwn(alternatives,mode))
  const ceiling=Math.max(...a.flatMap(r=>[r.ns.SWR,r.ns[mode]]))
  const bar=(v,css)=>'<div class="fc-bar"><span class="'+css+'" style="width:'+(100*v/ceiling).toFixed(3)+'%"></span></div><span class="fc-time '+css+'">'+us(v)+' µs</span>'
  const body=a.map(r=>'<div class="fc-line"><div class="fc-case"><b>'+int(r.tokens)+' tokens</b><span>'+int(r.blocks)+' blocks · '+Math.ceil(r.blocks/296)+' '+(r.blocks<=296?'wave':'waves')+'</span></div>'+bar(r.ns.SWR,'teal')+bar(r.ns[mode],'purple')+'</div>').join('')
  const x=a[0],y=a[2]
  return '<div class="fc-legend"><b class="teal">Slot refill</b><b class="purple">'+alternatives[mode]+'</b><span>Predicted kernel time</span></div>'+body+
    '<p class="eq">From '+int(x.tokens)+' to '+int(y.tokens)+' tokens, the predicted change is <b class="teal">'+change(x.ns.SWR,y.ns.SWR)+'</b> with refill and <b class="purple">'+change(x.ns[mode],y.ns[mode])+'</b> with the comparison clock.</p>'
}
function start(data){
  const node=pick('head'),zone=pick('group'),mode=pick('rule')
  for(const h of heads)node.add(new Option(String(h),String(h)))
  for(const [k,name]of Object.entries(alternatives))mode.add(new Option(name,k))
  const draw=()=>{pick('display').innerHTML=view(data.rows,+node.value,zone.value,mode.value)}
  node.onchange=zone.onchange=mode.onchange=draw
  draw()
  pick('hash').textContent=data.forecast
  pick('archive').textContent=data.archive
  pick('wait').hidden=true
  pick('ready').hidden=false
}
if(typeof document!=='undefined'){
  fetch('frontier.json').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(validate).then(start).catch(e=>{
    pick('wait').textContent='Could not check the forecast table. Download the archive to run the verification locally.'
    console.error(e)
  })
}
