import {randomBytes,createHash} from 'node:crypto'
import {categories,priced,categoryOf,lookup,checkServices} from './public/site/vehicles.js'
import {holdMinutes,priceFor,normal} from './schedule.mjs'
import {languages} from './public/site/shared.js'
import QRCode from 'qrcode'
const token=()=>randomBytes(24).toString('hex')
const digest=value=>createHash('sha256').update(String(value)).digest('hex')
const bad=(msg='Accès refusé.',status=403,details)=>{throw Object.assign(Error(msg),{status,details})}
const must=v=>{if(!v)bad('Confirmation requise.',400)}
const stamp=()=>new Date().toISOString()
const defaults={open:510,close:1110,grid:15,promo:0,cap:25,combine:false,methods:['Espèces'],before:60,short:5,medium:15,long:30,channels:['inbox'],message:{},costs:{express:100,vacuum:40,scent:25,premium:60}}
export function localApp(deps){
 const {db,get,all,run,conf,set,demo,test,now,addDay,stationTime,requireDate,closed,slots,items,integer,plateFormat,phone,txt,canClientChange,rowRes,login,transaction,loyalty,credentials,match,safeCustomer,saveGarage,reserve,limited}=deps
 const settings=()=>({...defaults,...JSON.parse(conf('preview_settings')||'{}')})
 const find=id=>get('SELECT * FROM reservations WHERE id=?',integer(id,1,1e9))
 const customer=id=>get('SELECT * FROM customers WHERE id=?',id)
 const pref=id=>JSON.parse(conf('pref:'+id)||'{}')
 const minutes=(d,m)=>Date.parse(d+'T00:00Z')/60000+m
 const dist=(date,start)=>minutes(date,start)-minutes(now().date,now().minute)
 const event=(uid,kind,ref,once=token())=>{if(uid)run('INSERT OR IGNORE INTO inbox VALUES (?,?,?,?,?)',once,uid,kind,ref||0,stamp())}
 db.exec(`CREATE TABLE IF NOT EXISTS access(id INTEGER PRIMARY KEY REFERENCES reservations(id),secret TEXT UNIQUE,expires INTEGER);
 CREATE TABLE IF NOT EXISTS submissions(k TEXT PRIMARY KEY,fp TEXT,booking INTEGER);
 CREATE TABLE IF NOT EXISTS inbox(k TEXT PRIMARY KEY,uid INTEGER,kind TEXT,ref INTEGER,created TEXT);
 CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY,uid INTEGER,rating INTEGER,body TEXT,initials TEXT,consent INTEGER,approved INTEGER);
 CREATE TABLE IF NOT EXISTS staff(id INTEGER PRIMARY KEY,username TEXT UNIQUE,h TEXT,salt TEXT,role TEXT,enabled INTEGER,perms TEXT);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT,kind TEXT,ref INTEGER,created TEXT);
 CREATE TABLE IF NOT EXISTS waiting(id INTEGER PRIMARY KEY,uid INTEGER,date TEXT,start INTEGER,duration INTEGER,plate TEXT,model TEXT,ids TEXT,state TEXT,lane INTEGER,until INTEGER);
 CREATE TABLE IF NOT EXISTS passes(code TEXT PRIMARY KEY,kind TEXT,ref INTEGER,expires INTEGER,used INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS visits(id INTEGER PRIMARY KEY,arrived TEXT,method TEXT,invoice TEXT,billing TEXT);
 CREATE TABLE IF NOT EXISTS reminders(uid INTEGER,kind TEXT,due TEXT,ref INTEGER,state TEXT,PRIMARY KEY(uid,kind));
 CREATE INDEX IF NOT EXISTS byday ON reservations(date,status,lane,start);
 CREATE INDEX IF NOT EXISTS byowner ON reservations(customer_id,date);
 CREATE INDEX IF NOT EXISTS byblock ON blocks(date,lane);
 CREATE INDEX IF NOT EXISTS bywait ON waiting(date,state,until);
 CREATE INDEX IF NOT EXISTS byrecipient ON inbox(uid,created);`)
 function intervals(date,exclude=0){
   const n=now()
   const minute=iso=>{const at=stationTime(new Date(iso));return at.date===date?at.minute:at.date>date?1440:0}
   const rows=all(`SELECT start,duration,lane,wash_started_at,wash_finished_at,wash_eta_at,vehicle_plate FROM reservations WHERE date=? AND status='confirmed' AND id!=?
   UNION ALL SELECT start,duration,lane,NULL,released_at,NULL,NULL FROM blocks WHERE date=?
   UNION ALL SELECT start,duration,lane,NULL,NULL,NULL,plate FROM waiting WHERE date=? AND state='offered' AND until>?`,date,exclude,date,date,Date.now())
   return rows.map(r=>{
    const start=r.wash_started_at?Math.min(minute(r.wash_started_at),r.start):r.start
    let end=r.start+r.duration
    if(r.wash_finished_at)end=minute(r.wash_finished_at)
    else if(r.wash_started_at){
     if(r.wash_eta_at)end=Math.max(end,minute(r.wash_eta_at))
     if(date===n.date&&end<=n.minute)end=1440
    }
    return {start,end,lane:r.lane,plate:normal(r.vehicle_plate),released:!!r.wash_finished_at&&end<=n.minute&&n.date===date}
   }).filter(o=>o.end>o.start)
 }
 function free(date,start,duration,exclude=0){
  const rows=intervals(date,exclude)
  return [1,2].filter(lane=>!rows.some(o=>o.lane===lane&&o.end>start&&o.start<start+duration))
 }
 function guard(plate,date,start,duration,exclude=0){
  if(plate&&intervals(date,exclude).some(o=>o.plate===normal(plate)&&o.end>start&&o.start<start+duration))bad('Véhicule déjà réservé à cette heure.',409,{reason:'plate'})
 }
 function quote(b,uid){
   const date=requireDate(b.date),category=categoryOf(b.vehicle_model,b.category,settings()),lines=priced(items(b.ids),settings(),category),duration=lines.reduce((n,x)=>n+x.duration,0),base=lines.reduce((n,x)=>n+x.price,0)
   const cfg=settings(),total=priceFor(base,uid?loyalty.summary(uid).balance:0,date,cfg)
   try{checkServices(cfg,b.vehicle_model,lines,category)}catch(e){bad(e.message,409)}
   if(duration>cfg.close-cfg.open)bad('Durée incompatible avec les horaires.',409,{reason:'duration'})
   return {date,category,lines,duration,base,total,discount:base-total,revision:digest(JSON.stringify([date,lines,total]))}
 }
 function own(b,uid){
  const r=find(b.id)
  if(!r)bad()
  if(r.customer_id?uid!==r.customer_id:!b.secret||!get('SELECT id FROM access WHERE id=? AND secret=? AND expires>?',r.id,digest(b.secret),Date.now()))bad()
  return r
 }
 function view(r){
  const visit=get('SELECT arrived,method,invoice FROM visits WHERE id=?',r.id)||{}
  const review=get('SELECT rating,body,initials,consent FROM feedback WHERE id=?',r.id)
  return {...rowRes(r),notes:undefined,...visit,review,changeable:canClientChange(r)}
 }
 function submit(b,uid){
  const key=txt(b.key,100)
  must(/^[a-f0-9-]{32,64}$/i.test(key)&&b.confirm===true)
  const fp=digest(JSON.stringify([uid,b.ids,b.date,b.start,b.name,b.phone,b.vehicle_model,b.vehicle_plate,b.revision]))
  const saved=get('SELECT * FROM submissions WHERE k=?',digest(key))
  const secret=digest('guest:'+key+conf('admin_salt'))
  if(saved){
   if(saved.fp!==fp)bad('Demande modifiée.',409)
   return {id:saved.booking,secret:uid?undefined:secret}
  }
  if(!uid&&!b.vehicle_plate&&b.phone&&get("SELECT id FROM reservations WHERE guest_phone=? AND status='confirmed' AND vehicle_plate='' AND date=? AND start=? AND created_at>?",txt(b.phone).replace(/[\s().-]/g,''),requireDate(b.date),integer(b.start,0,1439),new Date(Date.now()-120000).toISOString()))bad('Demande déjà enregistrée.',409)
  if(!lookup(b.vehicle_model,settings()))bad('Sélectionnez un modèle du catalogue ou contactez la station.',400)
  const q=quote(b,uid)
  if(q.revision!==b.revision)bad('Tarif ou durée modifiés.',409,{reason:'quote',quote:q})
  const start=integer(b.start,0,1439)
  if(!slots(q.date,q.duration).some(x=>x.start===start))bad('Créneau indisponible.',409,{reason:'slot'})
  if(uid&&b.saved&&!safeCustomer(customer(uid)).vehicles.some(v=>v.plate===b.vehicle_plate&&v.model===b.vehicle_model))bad()
  const {id}=reserve({services:b.ids,date:b.date,start,vehicle_model:b.vehicle_model,vehicle_plate:b.vehicle_plate,language:b.language,name:b.name,phone:b.phone,notes:q.category,category:q.category},{role:uid?'client':'guest',customer_id:uid,catalogue:true})
  run('UPDATE reservations SET total=?,discount_amount=?,discount_reason=? WHERE id=?',q.total,q.discount,q.discount?'Fidélité / offre':'',id)
  run('INSERT INTO submissions VALUES(?,?,?)',digest(key),fp,id)
  if(!uid)run('INSERT INTO access VALUES(?,?,?)',id,digest(secret),Date.now()+(Math.max(0,dist(b.date,start))+90*1440)*60000)
  event(uid,'booking',id)
  if(uid)run("UPDATE reminders SET state='done' WHERE uid=? AND kind='wash' AND state!='off'",uid)
  return {id,secret:uid?undefined:secret}
 }
 function move(b,uid){
   const r=own(b,uid)
   must(b.confirm===true)
   if(!canClientChange(r)||b.old!==r.date+'/'+r.start)bad('Modification impossible.',409)
   if(b.op==='cancel')run("UPDATE reservations SET status='cancelled' WHERE id=?",r.id)
   else{
    const date=requireDate(b.date),start=integer(b.start,0,1439)
    const slot=slots(date,r.duration,false,r.id).find(x=>x.start===start)
    if(!slot)bad('Créneau indisponible.',409,{reason:'slot'})
    guard(r.vehicle_plate,date,start,r.duration,r.id)
    const total=moveCost(r,uid,date)
    if(b.total!==total)bad('Tarif modifié.',409,{reason:'quote'})
    run('UPDATE reservations SET date=?,start=?,lane=?,discount_amount=discount_amount+total-?,total=? WHERE id=?',date,start,slot.lanes[0],total,total,r.id)
   }
   invalidate(r.id);event(r.customer_id,b.op,r.id)
   return view(find(r.id))
 }
 function moveCost(r,uid,date){
   if(r.discount_reason&&r.discount_reason!=='Fidélité / offre')return r.total
   return priceFor(r.total+r.discount_amount-r.surcharge_amount,r.customer_id&&uid?loyalty.summary(uid).balance:0,date,settings())+r.surcharge_amount
 }
 function invalidate(id){run("UPDATE passes SET used=1 WHERE ref=? AND kind='visit'",id);run('UPDATE visits SET arrived=NULL WHERE id=?',id)}
 function pass(kind,ref,ttl){
  const live=get('SELECT code,expires FROM passes WHERE kind=? AND ref=? AND used=0 AND expires>?',kind,ref,Date.now())
  if(live)return live
  const code='ECO-'+(kind==='visit'?'V':'M')+'-'+token(),expires=Date.now()+ttl
  run('INSERT INTO passes(code,kind,ref,expires) VALUES(?,?,?,?)',code,kind,ref,expires)
  return {code,expires}
 }
 function audit(s,kind,ref){run('INSERT INTO audit(actor,kind,ref,created) VALUES(?,?,?,?)',s?.role==='admin'?'owner':String(s?.customer_id||'guest'),kind,Number(ref)||0,stamp())}
 function staff(s){return s?.role==='staff'?get('SELECT id,role,perms,username FROM staff WHERE enabled=1 AND id=?',-s.customer_id):null}
 function rights(s){
   if(s?.role==='admin')return ['owner','planning','claims','checkout','bookings','reviews']
   const user=staff(s)
   return user?JSON.parse(user.perms):[]
 }
 function authorize(s,p,m){
  const group={'admin/wash':'planning','admin/claims':'claims','admin/reservation-payment':'checkout','admin/reservation':'bookings','admin/block':'bookings','reservations':'bookings'}[p]
  return rights(s).includes(group)
 }
 function payment(r,b){
   const method=b.method||'Espèces'
   if(!settings().methods.includes(method))bad('Moyen indisponible.',400)
   run('INSERT INTO visits(id,method) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET method=excluded.method',r.id,method)
   event(r.customer_id,'paid',r.id);if(r.customer_id)event(r.customer_id,'points',r.id)
 }
 function tick(){
  const cfg=settings()
  run("UPDATE waiting SET state='expired' WHERE state='offered' AND until<=?",Date.now())
  const waiting=all("SELECT * FROM waiting WHERE state='waiting' ORDER BY id").sort((a,b)=>Number(loyalty.summary(b.uid).tier==='gold')-Number(loyalty.summary(a.uid).tier==='gold'))
  for(const w of waiting){
    const ttl=holdMinutes(dist(w.date,w.start),cfg)
    if(!ttl){run("UPDATE waiting SET state='expired' WHERE id=?",w.id);continue}
    let duration
    try{duration=quote({date:w.date,vehicle_model:w.model,ids:JSON.parse(w.ids)},w.uid).duration}catch{continue}
    const slot=slots(w.date,duration).find(x=>x.start===w.start)
    if(!slot)continue
    try{guard(w.plate,w.date,w.start,duration)}catch{continue}
    run("UPDATE waiting SET state='offered',until=?,lane=?,duration=? WHERE id=?",Date.now()+ttl*60000,slot.lanes[0],duration,w.id)
    event(w.uid,'offer',w.id)
  }
  for(const r of all("SELECT * FROM reminders WHERE state='on' AND due<=?",now().date)){
    if(r.kind==='wash'&&get("SELECT id FROM reservations WHERE customer_id=? AND date>=? AND status='confirmed' AND wash_finished_at IS NULL",r.uid,now().date)){
      run("UPDATE reminders SET state='done' WHERE uid=? AND kind=?",r.uid,r.kind);continue
    }
    event(r.uid,r.kind,r.ref,'reminder:'+r.kind+':'+r.uid+':'+r.due)
    run("UPDATE reminders SET state='sent' WHERE uid=? AND kind=?",r.uid,r.kind)
  }
  for(const r of all("SELECT * FROM reservations WHERE customer_id IS NOT NULL AND status='confirmed' AND date>=? AND wash_finished_at IS NULL",now().date)){
   const gap=dist(r.date,r.start)
   if(gap>0&&gap<=cfg.before&&pref(r.customer_id).visits!==false)event(r.customer_id,'upcoming',r.id,'next:'+r.id+':'+r.date+':'+r.start)
   if(r.pickup_consent&&r.pickup_approved&&r.wash_eta_at&&!r.pickup_sent_at&&Date.parse(r.wash_eta_at)-Date.now()<=(r.pickup_minutes+5)*60000){
    run("UPDATE reservations SET pickup_sent_at=?,pickup_delivery='local' WHERE id=?",stamp(),r.id)
    event(r.customer_id,'pickup',r.id)
   }
  }
 }
 setInterval(()=>transaction(tick),30000).unref()
 function published(){return all('SELECT initials,rating,body FROM feedback WHERE consent=1 AND approved=1 ORDER BY id DESC LIMIT 30')}
 function action(b,s,req,res){
  const uid=s?.role==='client'?s.customer_id:null,perms=rights(s),owner=perms.includes('owner'),op=b.op
  const need=p=>{if(!perms.includes(p))bad()}
  if(op==='context')return {role:s?.role||'',customer:uid?safeCustomer(customer(uid)):null,perms,now:now(),settings:settings(),services:all('SELECT * FROM services WHERE active=1')}
  if(op==='staffLogin'){
   const u=get('SELECT * FROM staff WHERE username=? AND enabled=1',txt(b.username))
   if(!u||!match(b.password,u.salt,u.h))bad()
   return login(res,'staff',-u.id)
  }
  if(op==='code'){
   let data
   if(b.kind==='member'&&uid)data=pass('member',uid,300000)
   else{
    const r=own(b,uid)
    if(r.status!=='confirmed'||r.wash_started_at||dist(r.date,r.start)+r.duration<=0||view(r).arrived)bad()
    data=pass('visit',r.id,(dist(r.date,r.start)+r.duration)*60000)
   }
   return QRCode.toDataURL(data.code,{width:264}).then(src=>({...data,src}))
  }
  if(op==='times'){
   const date=requireDate(b.date)
   const r=b.id?own(b,uid):null
   if(r&&!canClientChange(r))bad()
   const q=r?{duration:r.duration,total:moveCost(r,uid,date),lines:JSON.parse(r.items)}:quote(b,uid)
   const days=[]
   for(let n=0;n<(b.first?90:7);n++){
     const day=addDay(date,n),choices=slots(day,q.duration,false,r?.id||0)
     days.push({date:day,closed:closed(day),slots:choices.map(({start})=>({start})),total:r?moveCost(r,uid,day):quote({...b,date:day},uid).total})
     if(b.first&&choices.length)break
   }
   return {days,quote:q}
  }
  if(op==='quote')return quote(b,uid)
  if(op==='booking')return view(own(b,uid))
  if(op==='submit'){
   if(limited('reserve',40,60000))bad('Patientez.',429)
   if((b.uid||null)!==uid)bad('Session modifiée.',409)
   return transaction(()=>submit(b,uid))
  }
  if(['move','cancel'].includes(op))return transaction(()=>move(b,uid))
  if(op==='review'){
   const r=own(b,uid)
   if(!r.wash_finished_at)bad()
   const body=txt(b.body,500),initials=txt(b.initials,3)
   if(b.consent&&(!/^[\p{L}]{1,3}$/u.test(initials)||/[\p{N}@]|https?:/iu.test(body)))bad('Initiales uniquement. Retirez les coordonnées.',400)
   run('INSERT INTO feedback VALUES(?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET rating=excluded.rating,body=excluded.body,initials=excluded.initials,consent=excluded.consent,approved=0',r.id,r.customer_id,integer(b.rating,1,5),body,initials,b.consent===true?1:0)
   return {ok:true}
  }
  if(uid){
   if(op==='account'){
    transaction(tick)
    return {client:safeCustomer(customer(uid)),history:all("SELECT * FROM reservations WHERE customer_id=? AND history_hidden=0 ORDER BY date DESC,start DESC",uid).map(view),rewards:loyalty.account(uid),prefs:pref(uid),messages:all('SELECT * FROM inbox WHERE uid=? ORDER BY created DESC LIMIT 100',uid),offers:all("SELECT * FROM waiting WHERE uid=? AND state IN ('offered','waiting')",uid),reminders:all("SELECT * FROM reminders WHERE uid=?",uid)}
   }
   if(op==='password'){
    const c=customer(uid)
    if(!match(b.current,c.password_salt,c.password_hash))bad()
    const [h,salt]=credentials(b.password)
    run('UPDATE customers SET password_hash=?,password_salt=? WHERE id=?',h,salt,uid)
    run("DELETE FROM sessions WHERE role='client' AND customer_id=? AND token!=?",uid,s.token)
    return {ok:true}
   }
   if(op==='preferences'){set('pref:'+uid,JSON.stringify({visits:!!b.visits,push:!!b.push,promos:!!b.promos}));return {ok:true}}
   if(op==='remind'){
    const r=own(b,uid)
    if(!r.wash_finished_at||r.customer_id!==uid||!['wash','maintenance'].includes(b.kind)||!['on','paused','off'].includes(b.state))bad()
    run('INSERT OR REPLACE INTO reminders VALUES(?,?,?,?,?)',uid,b.kind,requireDate(b.due),r.id,b.state)
    return {ok:true}
   }
   if(op==='journey'){
    const r=own(b,uid)
    if(r.customer_id!==uid||!r.wash_started_at||r.wash_finished_at)bad()
    run("UPDATE reservations SET pickup_method='demo',pickup_consent=?,pickup_minutes=? WHERE id=?",b.consent?1:0,integer(b.minutes,1,180),r.id)
    return {ok:true}
   }
   if(op==='wait'){
    const v=safeCustomer(customer(uid)).vehicles.find(v=>v.plate===b.plate)
    if(!lookup(v?.model,settings()))bad('Vérifiez le modèle dans votre garage.',400)
    const q=quote({...b,vehicle_model:v?.model},uid),cfg=settings(),start=integer(b.start,cfg.open,cfg.close-q.duration)
    if(!v||!holdMinutes(dist(q.date,start))||!([510,600,720,840,960].includes(start)||(start-cfg.open)%cfg.grid===0))bad('Créneau invalide.',400)
    if(get("SELECT id FROM waiting WHERE uid=? AND date=? AND start=? AND state IN ('waiting','offered')",uid,q.date,start))bad('Déjà inscrit.',409)
    run("INSERT INTO waiting(uid,date,start,duration,plate,model,ids,state) VALUES(?,?,?,?,?,?,?,'waiting')",uid,q.date,start,q.duration,v.plate,v.model,JSON.stringify(b.ids))
    transaction(tick);return {ok:true}
   }
   if(op==='answer')return transaction(()=>{
    const w=get("SELECT * FROM waiting WHERE uid=? AND id=? AND state IN ('waiting','offered')",uid,b.id)
    if(!w)bad()
    if(!b.accept){run("UPDATE waiting SET state='declined' WHERE id=?",w.id);return {ok:true}}
    if(w.state!=='offered'||w.until<=Date.now())bad('Offre expirée.',409)
    run("UPDATE waiting SET state='accepted' WHERE id=?",w.id)
    return submit({...b,ids:JSON.parse(w.ids),date:w.date,start:w.start,vehicle_model:w.model,vehicle_plate:w.plate,saved:true},uid)
   })
  }
  need('planning')
  if(op==='dropWait'){
    need('bookings');must(b.confirm===true)
    run("UPDATE waiting SET state='declined' WHERE id=? AND state IN ('waiting','offered')",b.id)
    transaction(tick);return {ok:true}
  }
  if(op==='team'){
    transaction(tick)
    const d=requireDate(b.date),to=addDay(d,integer(b.days,1,31)-1)
    const bookings=all("SELECT r.*,c.name FROM reservations r LEFT JOIN customers c ON c.id=r.customer_id WHERE date BETWEEN ? AND ? ORDER BY date,start,lane",d,to).map(view)
    const expenses=owner?get('SELECT coalesce(sum(amount),0) total FROM expenses WHERE date BETWEEN ? AND ?',d,to).total:undefined
    const pending=perms.includes('claims')?get('SELECT count(*) n FROM customers WHERE pending_signup IS NOT NULL AND password_hash IS NULL').n:0
    const current=now(),cfg=settings(),freeUntil={}
    if(d===current.date&&d===to&&!closed(d)&&current.minute>=cfg.open&&current.minute<cfg.close){
     const active=intervals(d).filter(o=>o.end>current.minute)
     for(const lane of [1,2]){
      const next=Math.min(cfg.close,...active.filter(o=>o.lane===lane).map(o=>o.start))
      if(next>current.minute)freeUntil[lane]=next
     }
    }
    return {freeUntil,expenses,pending,bookings:bookings.map(r=>perms.includes('checkout')?r:{id:r.id,date:r.date,start:r.start,lane:r.lane,duration:r.duration,items:r.items,vehicle:r.vehicle,vehicle_model:r.vehicle_model,status:r.status,arrived:r.arrived,wash_started_at:r.wash_started_at,wash_finished_at:r.wash_finished_at,wash_eta_at:r.wash_eta_at}),blocks:all('SELECT * FROM blocks WHERE date BETWEEN ? AND ?',d,to),waiting:all("SELECT id,uid,date,start,state,until FROM waiting WHERE state IN ('offered','waiting')"),feedback:perms.includes('reviews')?all('SELECT * FROM feedback ORDER BY id DESC'):[],people:owner?all('SELECT id,username,role,enabled,perms FROM staff'):[],audit:owner?all('SELECT * FROM audit ORDER BY id DESC LIMIT 40'):[],days:Array.from({length:b.days},(_,i)=>({date:addDay(d,i),closed:closed(addDay(d,i))}))}
  }
  if(op==='moderate'){need('reviews');run('UPDATE feedback SET approved=? WHERE id=? AND consent=1',b.approve?1:0,b.id);return {ok:true}}
  if(op==='scan'){
   const p=get('SELECT * FROM passes WHERE code=? AND kind=? AND used=0 AND expires>?',txt(b.code),b.kind,Date.now())
   if(!p)bad('Code inconnu, déjà utilisé ou expiré.',400)
   if(p.kind==='member'){const c=customer(p.ref);return {member:c.name,loyalty:loyalty.summary(c.id)}}
   const r=find(p.ref);if(r.status!=='confirmed')bad()
   return {id:r.id,vehicle:r.vehicle,date:r.date,start:r.start}
  }
  if(op==='arrive')return transaction(()=>{
   const r=find(b.id)
   must(b.confirm&&r&&r.status==='confirmed'&&!r.wash_started_at&&!view(r).arrived)
   if(b.code&&!get("SELECT * FROM passes WHERE code=? AND kind='visit' AND ref=? AND used=0 AND expires>?",b.code,r.id,Date.now()))bad()
   invalidate(r.id)
   run('INSERT INTO visits(id,arrived) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET arrived=excluded.arrived',r.id,stamp());event(r.customer_id,'arrival',r.id)
   return {ok:true}
  })
  need('owner')
  if(op==='permission'){
    const id=integer(b.id,1,1e9)
    must(b.confirm===true)
    const perms=['planning',...['claims','reviews','checkout','bookings'].filter(x=>b[x]===true)]
    run('UPDATE staff SET perms=? WHERE id=?',JSON.stringify(perms),id)
    run("DELETE FROM sessions WHERE role='staff' AND customer_id=?",-id)
    return {ok:true}
  }
  if(op==='program'){
    const costs=Object.fromEntries(Object.keys(defaults.costs).map(k=>[k,integer(b[k],1,9999)]))
    const channels=['inbox',...['push','WhatsApp','SMS','email'].filter(k=>b[k])]
    const message=Object.fromEntries(Object.keys(languages).map(k=>[k,txt(b[k],180)]))
    const whatsapp=Object.fromEntries(Object.keys(languages).map(k=>[k,txt(b['wa_'+k],180)]))
    set('preview_settings',JSON.stringify({...settings(),costs,channels,message,whatsapp,short:integer(b.short,1,59),medium:integer(b.medium,1,60),long:integer(b.long,1,1440)}))
    return {ok:true}
  }
  if(op==='classify'){
    const cfg=settings(),car=lookup(b.model,cfg)
    if(!car||!categories.includes(b.category))bad('Vérifiez la catégorie et le modèle.',400)
    set('preview_settings',JSON.stringify({...cfg,modelCategories:{...cfg.modelCategories,[car.full]:b.category}}))
    return {ok:true}
  }
  if(op==='addModel'){
    const cfg=settings(),full=String(b.model||'').trim().replace(/\s+/g,' ')
    if(!categories.includes(b.category)||!/^([\p{L}\p{N}][\p{L}\p{N} .+!()’'-]{1,99})$/u.test(full)||!/[a-z0-9]/i.test(full))bad('Indiquez la marque et le modèle.',400)
    if(lookup(full,cfg))bad('Ce modèle existe déjà.',409)
    set('preview_settings',JSON.stringify({...cfg,extraModels:[...cfg.extraModels||[],{full,category:b.category}]}))
    return {ok:true}
  }
  if(op==='exclude'||op==='excludeCategory'){
    const cfg=settings(),group=op==='excludeCategory'
    const field=group?'categoryExclusions':'exclusions',exclusions={...cfg[field]}
    const key=group?(categories.includes(b.category)?b.category:null):lookup(b.model,cfg)?.full
    if(!key||!Array.isArray(b.ids)||!b.ids.every(id=>Number.isInteger(id)&&get('SELECT id FROM services WHERE active=1 AND id=?',id)))bad('Vérifiez le modèle et les prestations.',400)
    const active=new Set(all('SELECT id FROM services WHERE active=1').map(s=>s.id))
    const keep=(exclusions[key]||[]).filter(id=>!active.has(id))
    const ids=[...new Set([...keep,...b.ids])]
    if(ids.length)exclusions[key]=ids
    else delete exclusions[key]
    set('preview_settings',JSON.stringify({...cfg,[field]:exclusions}))
    return {ok:true}
  }
  if(op==='rates'){
    const id=integer(b.id,1,1e9),cfg=settings(),rates={...cfg.rates}
    must(!!get('SELECT id FROM services WHERE active=1 AND id=?',id))
    rates[id]={}
    for(const key of categories){
     const value=b[key]
     if(value==='')continue
     must(typeof value==='string'&&/^\d{1,6}(?:[.,]\d{1,3})?$/.test(value))
     rates[id][key]=Math.round(Number(value.replace(',','.'))*1000)
    }
    set('preview_settings',JSON.stringify({...cfg,rates}))
    return {ok:true}
  }
  if(op==='configure'){
   const open=integer(b.open,0,1438),close=integer(b.close,open+1,1439)
   const methods=['Espèces',...(b.card?['Carte']:[]),...(b.transfer?['Virement']:[])]
   set('preview_settings',JSON.stringify({...settings(),open,close,methods,grid:integer(b.grid,5,60),promo:integer(b.promo,0,100),cap:integer(b.cap,0,100),combine:b.combine===true,before:integer(b.before,0,1440)}))
   if(b.promo>0)for(const c of all('SELECT id FROM customers'))if(pref(c.id).promos)event(c.id,'promo',0)
   return {ok:true}
  }
  if(op==='staff'){
    const username=txt(b.username,50)
    if(!username||username==='owner')bad()
    const [h,salt]=credentials(b.password)
    const role=b.role==='manager'?'manager':'employee'
    const perms=['planning',...['claims','reviews','checkout','bookings'].filter(x=>b[x]===true)]
    if(get('SELECT id FROM staff WHERE username=?',username))bad('Identifiant utilisé.',409)
    run('INSERT INTO staff(username,h,salt,role,enabled,perms) VALUES(?,?,?,?,1,?)',username,h,salt,role,JSON.stringify(perms))
    return {ok:true}
  }
  if(op==='suspend'){
   const id=integer(b.id,1,1e9)
   run('UPDATE staff SET enabled=1-enabled WHERE id=?',id)
   run("DELETE FROM sessions WHERE role='staff' AND customer_id=?",-id)
   return {ok:true}
  }
  if(op==='link'){
    const c=get('SELECT * FROM customers WHERE phone=?',phone(b.phone)),r=find(b.id)
    must(c?.password_hash&&r&&!r.customer_id&&r.guest_phone!=null&&b.confirm===true)
    transaction(()=>{run('UPDATE reservations SET customer_id=?,guest_phone=NULL WHERE id=?',c.id,r.id);run('DELETE FROM access WHERE id=?',r.id);invalidate(r.id)})
    return {ok:true}
  }
  bad()
 }
 function after(path,b,s,value){
   if(path==='/api/local'){
    if(['staff','suspend','excludeCategory','exclude','classify','addModel','rates','configure','link','arrive','moderate','program','permission','dropWait','password','cancel','move','review'].includes(b.op))audit(s,b.op,b.id)
    return
   }
   if(path==='/api/client/loyalty/redeem')event(s.customer_id,'reward',0)
   if(path==='/api/admin/loyalty/fulfill')event(b.customer_id,'fulfilled',0)
   if(path.startsWith('/api/admin/')||path==='/api/reservations'){
    audit(s,path,b.id||value?.id)
    if(['reservation','reservation-move'].includes(path.split('/').pop())&&b.id)invalidate(b.id)
    if(path==='/api/admin/wash'){
      const r=find(b.id)
      event(r.customer_id,b.action,r.id)
      if(b.action==='finish')event(r.customer_id,'review',r.id,'review:'+r.id)
    }
    if(path==='/api/admin/claims'&&b.action==='approve')event(b.id,'approved',0)
   }
 }
 function document(b,s){
   const r=rights(s).includes('checkout')?find(b.id):own(b,s?.role==='client'?s.customer_id:null)
   const kind=b.kind
   if(!r||!['booking','receipt','invoice'].includes(kind)||kind!=='booking'&&!r.paid_at)bad()
   if(kind==='invoice'&&!view(r).invoice){
    must(txt(b.billing,250))
    run('INSERT INTO visits(id,invoice,billing) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET invoice=excluded.invoice,billing=excluded.billing',r.id,'DEMO-'+r.id,txt(b.billing,250))
   }
   const code=kind==='booking'&&!view(r).arrived&&r.status==='confirmed'&&!r.wash_started_at&&dist(r.date,r.start)+r.duration>0?pass('visit',r.id,(dist(r.date,r.start)+r.duration)*60000).code:null
   return {r:view(r),kind,code,billing:kind==='invoice'?get('SELECT billing FROM visits WHERE id=?',r.id).billing:'',lang:Object.hasOwn(languages,b.lang)?b.lang:'fr'}
 }
 return {settings,intervals,free,guard,payment,authorize,published,action,after,document}
}
