import {title,count} from './numbers.mjs'
import {unpack} from './runner.mjs'
function check(b){if(!b)throw Error('Invalid warp program or inconsistent count')}
export const keys=['cta','warp','load','copy','store']
const empty=()=>Object.fromEntries(keys.map(k=>[k,0]))
const add=(t,p,m=1)=>{for(const k of keys){t[k]+=m*p[k];check(Number.isSafeInteger(t[k]))}}
export function work(source){
  const tape=source.trim().split('\n')
  let offset=0
  const row=c=>{
    const [op,...args]=tape[offset++].split(' ')
    check(op===c&&args.every(s=>/^\d+$/.test(s)))
    const fields=args.map(Number)
    check(fields.every(Number.isSafeInteger))
    return fields
  }
  check(row('B').join(',')==='148,2032000,7680,3996000')
  const [w,blocks,n,waves]=row('K')
  const paths=[]
  for(let j=0;j<n;j++){
    const [length]=row('P'),p=empty()
    check(length>0)
    for(let i=0;i<length;i++){
      const [unit,kind,,bytes]=tape[offset++].split(' ')
      p.warp++
      if(unit!=='memory'||kind==='shared')continue
      check(['load','copy','store'].includes(kind)&&/^\d+$/.test(bytes)&&+bytes%32===0)
      p[kind]+=Number(bytes)/32
    }
    paths.push(p)
  }
  const used=paths.map(()=>0)
  const totals=empty()
  for(let j=0;j<waves;j++){
    const [groups]=row('W')
    for(let g=0;g<groups;g++){
      const [copies,...indices]=row('G')
      check(copies>0&&indices.length>0&&indices.length<=64&&indices.length%w===0)
      totals.cta+=copies*(indices.length/w)
      for(const i of indices){check(i<paths.length);used[i]+=copies}
    }
  }
  for(let i=0;i<n;i++)add(totals,paths[i],used[i])
  check(offset===tape.length&&blocks===totals.cta&&w*blocks===used.reduce((a,b)=>a+b,0))
  return {totals,used,paths,w,waves,blocks}
}
export async function replay(rows){
  const all=empty(),seen=new Set()
  check(rows.length===38)
  const details=await Promise.all(rows.map(async t=>{
    const s=await unpack(t.program,t.input),x=work(s)
    check(t.id===t.counts.id&&keys.every(k=>x.totals[k]===t.counts[k]))
    seen.add(t.op);add(all,x.totals)
    return {...x,id:t.id,op:t.op}
  }))
  check(seen.size===38&&keys.map(k=>all[k]).join(',')==='122368,273892864,40927232,524288,17147904')
  return details
}
const $=id=>document.getElementById(id)
async function start(){
  const req=await fetch(new URL('./traffic.json',import.meta.url))
  if(!req.ok)throw Error('HTTP '+req.status)
  const rows=await replay(await req.json())
  const select=$('loadcase')
  select.replaceChildren(...rows.map((v,i)=>new Option(title(v.op)+' · #'+v.id,String(i))))
  function show(){
    const {id,totals:t,used,paths,w,blocks}=rows[Number(select.value)]
    $('workjump').href='?case='+id+'#explore'
    $('workjump').hidden=false
    const line=(name,xs)=>'<tr><th>'+name+'</th>'+xs.map(x=>'<td>'+count(x)+'</td>').join('')+'</tr>'
    const detail=paths.map((p,i)=>line('Path '+(i+1),[used[i],p.warp,p.load,p.copy,p.store])).join('')
    const full=line('Total work',[blocks*w,t.warp,t.load,t.copy,t.store]).replace('<tr>','<tr class="total">')
    $('workrows').innerHTML=detail+full
    $('worksummary').textContent=count(blocks)+' blocks × '+w+' warps. The prediction for the load counter is '+count(t.load+t.copy)+' sectors including copies. The store counter should report '+count(t.store)+' sectors.'
  }
  select.value=String(rows.findIndex(x=>x.id===5038));select.onchange=show
  select.disabled=false;show()
  $('workcheck').textContent='All 38 counts reproduced in this browser.'
}
if(typeof document!=='undefined')start().catch(e=>{$('workcheck').textContent='Recount failed. '+e.message+'. Use the Python download below.'})
