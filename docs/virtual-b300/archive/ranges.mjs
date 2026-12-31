// Byte ranges of one immutable offline kit. Index names and both SHA-256s are local.
// There is no remote code execution. Only compressed schedule JSON is read.
const base='https://raw.githubusercontent.com/tomyoung903/maas_docs/'
const item='tools/virtual_b300/packages/archive-6052-b55108c8ec6a60d2.zip'
const expected='b55108c8ec6a60d23d02459ededd0bf3dc8b0d7a04c9298cf901dd880ef007a7'
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('')
const need=(v,why)=>{if(!v)throw Error(why)}
export function sourceURL(index){
  need(/^[a-f0-9]{40}$/.test(index.revision)&&index.sha256===expected&&index.bytes===34196242,'Wrong archive revision')
  return base+index.revision+'/'+item
}
export async function decodeMember(z,d){
  const [,count,size,hash,expanded]=d
  need(z.byteLength===count&&await sha(z)===hash,'Compressed data mismatch')
  const body=new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const b=await new Response(body).arrayBuffer()
  need(b.byteLength===size&&await sha(b)===expanded,'Program library mismatch')
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b))
}
export function reader(index,request=fetch){
  const url=sourceURL(index)
  let whole
  return async name=>{
    need(Object.hasOwn(index.parts,name),'Unknown program library')
    const d=index.parts[name],[pos,count]=d
    need(pos>=0&&count>0&&pos+count<=index.bytes,'Invalid program range')
    if(!whole){
      let r=await request(url,{headers:{Range:'bytes='+pos+'-'+(pos+count-1)},credentials:'omit',referrerPolicy:'no-referrer'})
      if(!r.ok&&[403,416].includes(r.status))r=await request(url,{credentials:'omit',referrerPolicy:'no-referrer'})
      need(r.ok,'Program library HTTP '+r.status)
      const b=await r.arrayBuffer()
      if(r.status===206)return decodeMember(b,d)
      need(r.status===200&&b.byteLength===index.bytes&&await sha(b)===index.sha256,'Archive digest mismatch')
      whole=b
    }
    return decodeMember(whole.slice(pos,pos+count),d)
  }
}
