import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';
const dir=mkdtempSync(path.join(tmpdir(),'wash-test-'));const port=18765;const env={...process.env,HOST:'127.0.0.1'};
delete env.DATABASE_URL;delete env.RENDER;delete env.AI_VERIFY_UNTIL;
const p=spawn(process.execPath,['server.mjs'],{env:{...env,DATA_DIR:dir,PORT:String(port),ADMIN_PASSWORD:'test-only-pass-123'},stdio:['ignore','pipe','inherit']});let result=0;try{await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('server start timeout')),6000);p.stdout.on('data',x=>{if(String(x).includes('http://')){clearTimeout(t);resolve()}});p.on('exit',()=>reject(Error('server exited')))});const base=`http://127.0.0.1:${port}/api/`;function client(){let cookie='';return async(route,method='GET',data,status=200)=>{const r=await fetch(base+route,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const a=await r.json();assert.equal(r.status,status,JSON.stringify(a));return a;}}const a=client(),c=client(),c2=client(),c3=client();const m=await a('meta');assert.equal(m.services.length,6);assert.equal(m.services[0].price,140000);await a('admin-login','POST',{password:'test-only-pass-123'});async function register(user,phone,first_name,last_name,password,vehicle_plate,checkPending=false){
 const data={phone,first_name,last_name,password,vehicle_model:'Test',vehicle_plate};
 assert.equal((await user('register','POST',data)).pending,true);
 if(checkPending)await user('login','POST',{phone,password},401);
 const claim=(await a('admin/claims')).find(x=>x.phone===phone.replace(/^\+216 /,'').replaceAll(' ',''));
 assert.ok(claim);
 const approval={id:claim.id,at:claim.at,action:'approve',confirm:true};
 await user('admin/claims','POST',approval,401);
 await a('admin/claims','POST',{...approval,confirm:false},400);
 await a('admin/claims','POST',approval);
 await a('admin/claims','POST',approval,400);
 await user('login','POST',{phone,password});
}
await register(c,'+216 20 123 456','Client','A','client-A-test-123','100 TU 1001',true);
await register(c2,'20123457','Client','B','client-B-test-123','100 TU 1002');
await register(c3,'20123458','Client','C','client-C-test-123','100 TU 1003');
await client()('login','POST',{phone:'20123456'},401);await client()('login','POST',{phone:'20123456',password:'wrong-password'},401);const cLogin=client();await cLogin('login','POST',{phone:'20123456',password:'client-A-test-123'});const profile=(await cLogin('session')).customer;
assert.equal(profile.name,'Client A');assert.equal(profile.phone,'20123456');
assert.ok(profile.id);assert.equal(profile.vehicles.length,1);
assert.ok(!Object.keys(profile).some(k=>/password|salt|hash|pending_signup/.test(k)));
const date=new Date(Date.now()+3*86400000).toISOString().slice(0,10);await a('admin/closure','POST',{date,closed:false});const av=await c(`availability?date=${date}&services=2,3`);assert.equal(av.duration,120);assert.equal(av.total,50000);assert.deepEqual(av.slots[0].lanes,[1,2]);const r1=await c('reservations','POST',{date,start:510,services:[2,3],vehicle_model:'Test',vehicle_plate:'100 TU 1001'});const r2=await c2('reservations','POST',{date,start:510,services:[2,3],vehicle_model:"Test",vehicle_plate:"100 TU 1002"});await c3('reservations','POST',{date,start:510,services:[2],vehicle_model:'Test',vehicle_plate:'100 TU 1003'},400);await a('admin/block','POST',{date,start:720,duration:60,lane:1});const av2=await c3(`availability?date=${date}&services=3`);assert.deepEqual(av2.slots.find(s=>s.start===720).lanes,[2]);await a('admin/block','POST',{date,start:510,duration:30,lane:1},400);await a('admin/reservation','DELETE',{id:r2.id});assert.deepEqual((await c3(`availability?date=${date}&services=3`)).slots[0].lanes,[2]);await a('admin/reservation','PUT',{id:r1.id,date,start:840,services:[2,3],phone:'20123456',name:'Client A',lane:1});const h=await c('history');assert.equal(h.length,1);assert.equal(h[0].start,840);assert.equal((await a('admin/day?date='+date)).reservations.find(r=>r.id===r1.id).start,h[0].start);assert.equal(h[0].items.length,2);await c('admin/day?date='+date,'GET',undefined,400);await a('admin/expense','POST',{date,label:'Savon',amount:12.5});const report=await a(`admin/reports?from=${date}&to=${date}`);assert.equal(report.reservations.reduce((n,r)=>n+r.total,0),50000);assert.equal(report.expenses[0].amount,12500);const imp=await a('admin/import','POST',{vcf:'BEGIN:VCARD\nFN:Test Import\nTEL:+216 21 111 111\nEND:VCARD'});assert.equal(imp.imported,1);const legacy=client();await legacy('login','POST',{phone:'21111111',password:'wrong-password'},401);await legacy('register','POST',{name:'Impostor',phone:'21111111',password:'wrong-password'},400);
await register(legacy,'21111111','Test','Import','legacy-password-123','100 TU 1004');
assert.equal((await legacy('session')).customer.name,'Test Import');
const reset={phone:'21111111',password:'legacy-new-pass-123',confirm:true};
await a('admin/client-password','POST',{...reset,confirm:false},400);
await a('admin/client-password','POST',reset);
assert.deepEqual(await legacy('session'),{});
await legacy('login','POST',{phone:reset.phone,password:'legacy-password-123'},401);
await legacy('login','POST',{phone:reset.phone,password:reset.password});
await a('admin/service','POST',{name:'Test',price:15,duration:30});assert.equal((await a('meta')).services.length,7);await c('reservations','POST',{date:'2020-01-01',start:510,services:[3]},400);const d=await a('admin/day?date='+date);await a('admin/block','DELETE',{id:d.blocks[0].id});assert.equal((await a('admin/day?date='+date)).blocks.length,0);const html=await fetch(`http://localhost:${port}/`);assert.equal(html.status,200);console.log('PASS: registration, service pricing, multi-service slots, simultaneous lanes, conflict rejection, block/unblock, edit/cancel, history, permissions, expenses, reports, import, past-date rejection, static page.');}catch(e){console.error(e);result=1;}finally{p.kill();await new Promise(r=>p.on('exit',r));rmSync(dir,{recursive:true,force:true});process.exitCode=result;}
