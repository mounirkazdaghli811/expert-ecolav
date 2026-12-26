import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir=fs.mkdtempSync('data-test-')
const port=48565
const base='http://127.0.0.1:'+port
const origin=base
const pass=crypto.randomUUID()
const p=spawn(process.execPath,['server.mjs'],{env:{...process.env,ADMIN_PASSWORD:pass,PORT:port,HOST:'127.0.0.1',DATA_DIR:dir,DATABASE_URL:'',PUBLIC_HTTPS:'0',RENDER:'false'},windowsHide:true})
p.stderr.pipe(process.stderr)
try{
 for await(const data of p.stdout)if(String(data).includes('http://'))break

 for(const path of ['/fr/','/it/','/ar/','/en/','/fr/compte/','/fr/administration/','/site/assets/sora.woff2'])assert.equal((await fetch(base+path)).status,200,path)
 const guest=session(),owner=session()
 const c=await guest.act('context')
 const date=c.now.date
 await owner.api('admin-login',{password:pass})
 const board=await owner.act('team',{date,days:7})
 assert.equal(board.bookings.length,0)
 await guest.act('team',{date,days:1},403)
 const cal=await guest.act('times',{date,ids:[2]})
 const day=cal.days.find(x=>x.slots.length)
 const item=await guest.act('submit',await guest.prepare(day.date,day.slots[0].start,'TEST 711'))
 const job=await guest.act('booking',item)
 assert.equal(job.total,20000)
 assert.equal((await owner.act('team',{date,days:7})).bookings.length,1)
 console.log('Release smoke OK')
}finally{p.kill();await once(p,'exit')}
export function session(){
 let cookie=''
 const api=async(path,data,status=200,method=data?'POST':'GET')=>{
  const res=await fetch(origin+'/api/'+path,{method,headers:{cookie,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined})
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
  const json=await res.json()
  if(res.status!==status)throw Error([path,data?.op,status,res.status,json?.error].join(' '))
  return json
 }
 const act=(op,b={},status)=>api('local',{...b,op},status)
 const prepare=async(date,start,plate,uid=null,ids=[2])=>({uid,date,ids,start,key:crypto.randomUUID(),vehicle_plate:plate,vehicle_model:'Démo',revision:(await act('quote',{date,ids})).revision,confirm:true})
 return {api,act,prepare}
}

