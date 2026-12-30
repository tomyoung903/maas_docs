// Each bit says whether the first block on this SM has the shorter loop.
const seq=n=>Array.from({length:n},(_,j)=>j)
export function parse(raw){
 const {first,orders}=raw
 const check=flag=>{if(!flag)throw new Error('Release test input mismatch')}
 check(first.length===148&&seq(148).every(i=>first.includes(i)))
 for(const [key,size] of [['directed',10],['separate',8]]){
    const a=orders[key]
    check(a.length===148&&new Set(a).size===148)
    check(a.every(v=>Number.isInteger(v)&&v>=1&&v<2**size))
    for(const i of seq(size))check(a.filter(x=>x>>i&1).length===74)
    if(size===10)for(const x of a){
       check(seq(10).filter(j=>x>>j&1).length===5)
       check(a.every(y=>x===y||(x&y)!==x))
    }
 }
 return (key,i,j)=>{
    check(Object.hasOwn(orders,key)&&first.includes(i)&&first.includes(j))
    const u=orders[key][i],v=orders[key][j],n=key==='directed'?10:8
    const bits=x=>seq(n).map(k=>(x>>k)&1)
    const a=bits(u),b=bits(v)
    return {i,j,first:first.indexOf(i),other:first.indexOf(j),n,a,b,
       held:seq(n).filter(k=>a[k]&&!b[k]),rev:seq(n).filter(k=>b[k]&&!a[k])}
 }
}
async function boot(){
 const $=id=>document.getElementById('rf-'+id)
 const row=(name,arr)=>'<tr><th scope="row">'+name+'</th>'+arr.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
 const tag=(ok,name)=>'<span class="'+(ok?'teal':'muted')+'">'+name+'</span>'
 const label=x=>tag(x,x?'Short':'Long')
 const input=await fetch('release-plan.json')
 if(!input.ok)throw new Error('Missing inputs')
 const probe=parse(await input.json())
 function show(){
   const slots=['i','j'].map(k=>Math.round(Math.min(147,Math.max(0,Number($(k).value)||0))))
   for(const [idx,k] of ['i','j'].entries())$(k).value=slots[idx]
   const z=probe($('test').value,...slots)
   $('list').innerHTML='<thead>'+row('Test',seq(z.n).map(k=>k+1))+'</thead><tbody>'+
     row('SM '+z.i,z.a.map(label))+row('SM '+z.j,z.b.map(label))+
     row('Can test wait',seq(z.n).map(k=>z.held.includes(k)?tag(true,'Yes'):'·'))+'</tbody>'
   $('switch').disabled=z.i===z.j
   const describe=z.i===z.j?'Choose different SMs to test a dependency.':
     z.held.length?'If SM '+z.i+' must wait for SM '+z.j+', it cannot take another block early in '+(z.held.length===1?'test ':'tests ')+z.held.map(k=>k+1).join(', ')+'.':
     'The eight-test design separates this pair only in the opposite direction. Use ten tests to check both directions.'
   $('example').textContent=describe
   $('labels').textContent='Predicted initial mapping · block '+z.first+' → SM '+z.i+' and block '+z.other+' → SM '+z.j+'.'
 }
 for(const k of ['i','j','test'])$(k).onchange=show
 $('switch').onclick=()=>{
    const i=$('i').value
    $('i').value=$('j').value;$('j').value=i;show()
 }
 show()
 $('panel').hidden=false
}
if(typeof document!=='undefined')boot().catch(()=>{
 document.getElementById('rf-status').textContent='The availability patterns could not be checked. Use the prediction archive below.'
})
