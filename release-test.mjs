import {categories,categoryOf,vehicleCount,lookup,suggest} from './public/site/vehicles.js'
import {cars} from './public/site/car-data.js'
assert(vehicleCount>7000)
for(const [make,model,i] of cars){
 const full=make+' '+model
 assert.equal(lookup(full)?.full,full)
 assert.equal(categoryOf(full),categories[i])
}
assert.equal(lookup('Panda'),undefined)
assert.deepEqual(suggest('panda').slice(0,2).map(e=>e.make).sort(),['Fiat','Geely'])
assert(suggest('vw golf').some(x=>x.full==='Volkswagen Golf 7'&&x.category==='Berline'))
assert(suggest('citro').some(x=>x.make==='Citroën'))
assert.equal(categoryOf('Hyundai H1 (passagers)'),'Autre')
assert.equal(categoryOf('Mercedes-Benz Sprinter'),'Utilitaire')
assert.equal(categoryOf('Dacia Sandero Stepway'),'SUV')
assert.equal(categoryOf('Tesla Model Y'),'SUV')
assert.equal(categoryOf('Tesla Model 3'),'Berline')
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir=fs.mkdtempSync('data-test-')
const port=48565
const base='http://127.0.0.1:'+port
const origin=base
const pass=crypto.randomUUID()
// Keep the test station open at 10:17 Tunis time, between grid slots.
const clockScript="const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[Date.now()]))}static now(){return RealDate.parse('2030-03-04T09:17:00Z')}}"
const p=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(clockScript),'server.mjs'],{env:{...process.env,ADMIN_PASSWORD:pass,PORT:port,HOST:'127.0.0.1',DATA_DIR:dir,DATABASE_URL:'',PUBLIC_HTTPS:'0',RENDER:'false'},windowsHide:true})
p.stderr.pipe(process.stderr)
try{
 for await(const data of p.stdout)if(String(data).includes('http://'))break

 for(const path of ['/fr/','/it/','/ar/','/en/','/fr/compte/','/fr/administration/','/site/assets/sora.woff2'])assert.equal((await fetch(base+path)).status,200,path)
 const rules=await fetch(base+'/robots.txt')
 const robots=await rules.text()
 assert.match(robots,/^Allow: \/$/m)
 assert.equal(rules.headers.get('cache-control'),'public, max-age=86400')
 const media=await fetch(base+'/site/assets/portrait-small.webp',{method:'HEAD'})
 assert.equal(media.headers.get('content-type'),'image/webp')
 assert.equal(media.headers.get('cache-control'),'public, max-age=86400')
 const canonical=await fetch(base+'/fr//prestations//lavage-moteur?utm_source=test',{redirect:'manual'})
 assert.equal(canonical.status,301)
 assert.equal(canonical.headers.get('location'),'/fr/prestations/lavage-moteur/?utm_source=test')
 assert.match((await fetch(base+'/api/health')).headers.get('x-robots-tag'),/noindex/)
 const map=await (await fetch(base+'/sitemap.xml')).text()
 const urls=[...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]))
 assert.equal(urls.length,4*(7+6))
 assert.equal(new Set(urls.map(u=>u.href)).size,urls.length)
 assert(robots.includes('Sitemap: '+urls[0].origin+'/sitemap.xml'))
 const titles=new Set()
 for(const u of urls){
  const response=await fetch(base+u.pathname)
  assert.equal(response.status,200)
  assert.equal(response.headers.get('x-robots-tag'),null)
  const html=await response.text()
  assert(!html.includes('noindex'))
  assert(html.includes('rel="canonical" href="'+u.href+'"'))
  assert.equal(html.match(/rel="alternate" hreflang/g).length,5)
  const graph=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
  assert.equal(graph[0]['@type'],'AutoWash')
  assert.equal(graph[1].url,u.href)
  if(u.pathname.split('/').length===5)assert.equal(graph[2]['@type'],'Service')
  titles.add(html.match(/<title>(.*?)<\/title>/)[1])
 }
 assert.equal(titles.size,urls.length)
 for(const key of ['compte','administration','suivi','attente','reserver','confidentialite']){
  const response=await fetch(base+'/fr/'+key+'/')
  assert.match(response.headers.get('x-robots-tag'),/noindex/)
  assert((await response.text()).includes('noindex'))
 }
 assert.equal((await fetch(base+'/fr/prestations/lavage-moteur/invalid/')).status,404)
 const guest=session(),owner=session()
 const c=await guest.act('context')
 const date=c.now.date
 await owner.api('admin-login',{password:pass})
 const board=await owner.act('team',{date,days:7})
 assert.equal(board.bookings.length,0)
 await guest.act('team',{date,days:1},403)
 const cal=await guest.act('times',{date,ids:[2]})
 const day=cal.days.find(x=>x.slots.length)
 const incomplete=await guest.prepare(day.date,day.slots[0].start,'TEST 711')
 for(const bad of [{name:''},{phone:''},{name:'   '},{phone:'12'}])await guest.act('submit',{...incomplete,...bad},400)
 assert.deepEqual(Object.keys(day.slots[0]),['start'])
 const item=await guest.act('submit',await guest.prepare(day.date,day.slots[0].start,'TEST 711'))
 const job=await guest.act('booking',item)
 assert.equal(job.total,20000)
 assert.equal(job.name,'Test Guest')
 assert.equal(job.phone,'20123456')
 assert(!('lane' in job))
 assert.equal((await owner.act('team',{date,days:7})).bookings.length,1)
 const rates={id:2,...Object.fromEntries(categories.map(k=>[k,''])),SUV:'32.500'}
 await guest.act('rates',rates,403)
 await owner.act('rates',rates)
 const hours={...c.settings,open:390,close:1320}
 await owner.act('configure',hours)
 const next=cal.days[1].date
 const request={date:next,ids:[2],vehicle_model:'Nissan Qashqai+2',category:'Citadine'}
 const result=await guest.act('times',request)
 assert.equal(result.quote.total,32500)
 assert.equal(result.days[0].slots[0].start,390)
 assert(result.days[0].slots.some(s=>s.start>960))
 assert(result.days[0].slots.every(s=>s.start+result.quote.duration<=1320))
 const booked=await guest.act('submit',{...await guest.prepare(next,390,'TEST 712'),...request,revision:result.quote.revision})
 await owner.act('rates',{...rates,SUV:''})
 assert.equal((await guest.act('quote',request)).total,20000)
 const original=await guest.act('booking',booked)
 assert.equal(original.vehicle_model,request.vehicle_model)
 assert.equal(original.total,32500)
 assert.equal(original.items[0].price,32500)
 assert.equal((await guest.act('booking',item)).total,20000)
 const rule={model:'Nissan Qashqai+2',ids:[2]}
 await guest.act('exclude',rule,403)
 await owner.act('exclude',{...rule,ids:[-1]},400)
 await owner.act('exclude',rule)
 await guest.act('quote',request,409)
 await guest.act('times',{...request,vehicle_model:'QASHQAI +2',ids:[1,2]},409)
 await guest.act('quote',{...request,vehicle_model:''},409)
 await guest.act('quote',{...request,vehicle_model:'Nissan Qashqai'})
 await guest.act('quote',{...request,ids:[1]})
 assert.equal((await guest.act('booking',booked)).total,32500)
 await owner.act('exclude',{...rule,ids:[]})
 await guest.act('quote',request)
 const custom={model:'Renault Test Z6',category:'Citadine'}
 await guest.act('addModel',custom,403)
 await owner.act('addModel',custom)
 await owner.act('addModel',custom,409)
 assert.equal((await guest.act('quote',{...request,vehicle_model:custom.model,category:'SUV'})).category,'Citadine')
 await owner.act('exclude',{model:custom.model,ids:[1,2]})
 await guest.act('quote',{...request,vehicle_model:'renault test-z6'},409)
 const group={category:'Citadine',ids:[2]}
 await guest.act('excludeCategory',group,403)
 await owner.act('excludeCategory',{...group,category:'invalide'},400)
 await owner.act('excludeCategory',group)
 await guest.act('quote',{date:next,ids:[2],category:'Citadine'},409)
 await guest.act('times',{...request,vehicle_model:'Renault Clio 3',category:'SUV'},409)
 await guest.act('quote',{...request,vehicle_model:'Renault Clio 3',ids:[1]})
 await guest.act('quote',request)
 await owner.act('addModel',{model:'Test City',category:'Citadine'})
 await guest.act('quote',{...request,vehicle_model:'Test City'},409)
 await owner.act('excludeCategory',{...group,ids:[]})
 await guest.act('quote',{...request,vehicle_model:'Test City'})
 await guest.act('quote',{...request,vehicle_model:custom.model},409)
 const unknown={...await guest.prepare(next,600,'TEST 717'),vehicle_model:'Unlisted guest car',category:'Citadine'}
 await guest.act('submit',unknown,400)
 await guest.api('guest/reservations',{...unknown,services:[2]},400)
 const change={model:'Test City',category:'SUV'}
 await guest.act('classify',change,403)
 await owner.act('classify',change)
 assert.equal((await guest.act('quote',{...request,category:'Citadine',vehicle_model:change.model})).category,'SUV')
 const walk={date,start:617,lane:2,guest:true,walkIn:true,vehicle_model:'Toyota Hilux',vehicle_plate:'TEST 811',services:[2]}
 const first=await owner.api('reservations',walk)
 const available=async()=> (await owner.api('availability?date='+date+'&services=2')).slots.some(x=>x.start===617&&x.lanes.includes(2))
 await owner.api('admin/wash',{id:first.id,action:'start',minutes:60})
 assert.equal(await available(),false)
 await owner.api('admin/wash',{id:first.id,action:'finish'})
 assert.equal(await available(),true)
 const freed=await owner.act('team',{date,days:1})
 assert(freed.freeUntil[2]>617)
 assert(freed.bookings.find(x=>x.id===first.id).wash_finished_at)
 await owner.api('reservations',{...walk,vehicle_plate:'TEST 812'})
 assert.equal(await available(),false)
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
 const prepare=async(date,start,plate,uid=null,ids=[2])=>({uid,date,ids,start,name:'Test Guest',phone:'20123456',key:crypto.randomUUID(),vehicle_plate:plate,vehicle_model:'Peugeot 208',revision:(await act('quote',{date,ids,vehicle_model:'Peugeot 208'})).revision,confirm:true})
 return {api,act,prepare}
}

