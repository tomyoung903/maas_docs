import {summary,audit,reconstruct,fetchVerified,rawDigest} from './projection.mjs'
self.onmessage=async e=>{
  try{
    const book=summary(e.data)
    const rows=reconstruct(await fetchVerified('repeats.gz',rawDigest))
    let checks=0
    for(let i=0;i<8;i++){
      checks+=audit(rows,i,book.features[i])
      postMessage({views:i+1,checks})
    }
  }catch{postMessage({error:true})}
}
