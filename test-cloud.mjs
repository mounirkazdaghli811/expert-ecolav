import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createCloudStore} from './cloud-store.mjs';
let state={revision:0,payload:null}, lock=Promise.resolve();
const fakePool={on(){},async query(){return {rows:[]}},async connect(){let release,working;return {async query(sql,args){if(sql==='BEGIN'){const prev=lock;lock=new Promise(r=>release=r);await prev;working={...state};return {rows:[]}}if(sql.startsWith('SELECT revision'))return {rows:[{revision:working.revision}]};if(sql.startsWith('SELECT payload'))return {rows:[{payload:working.payload}]};if(sql.startsWith('UPDATE ecolav_state')){working={revision:working.revision+1,payload:args[0]};return {rows:[{revision:working.revision}]}}if(sql==='COMMIT'){state=working;release();return {rows:[]}}if(sql==='ROLLBACK'){release();return {rows:[]}}throw Error(sql)},release(){}}},async end(){}};
function makeDb(){const db=new DatabaseSync(':memory:');for(const t of ['config','customers','services','reservations','blocks','expenses','sessions','subscriptions','closures','day_backups','loyalty_events',...["access","submissions","inbox","feedback","staff","audit","waiting","passes","visits","reminders"]])db.exec('CREATE TABLE '+t+' (id INTEGER PRIMARY KEY, val TEXT)');return db;}
const d1=makeDb(),d2=makeDb();const a=await createCloudStore(d1,fakePool),b=await createCloudStore(d2,fakePool);await a.run(()=>d1.prepare('INSERT INTO reservations VALUES(?,?)').run(1,'booking one'),true);assert.equal(await b.run(()=>d2.prepare('SELECT val FROM reservations').get().val),'booking one');await Promise.all([a.run(()=>d1.prepare('INSERT INTO reservations VALUES(?,?)').run(2,'two'),true),b.run(()=>d2.prepare('INSERT INTO reservations VALUES(?,?)').run(3,'three'),true)]);assert.equal(await a.run(()=>d1.prepare('SELECT count(*) AS n FROM reservations').get().n),3);await assert.rejects(a.run(()=>{d1.prepare('DELETE FROM reservations').run();throw Error('failure')},true));assert.equal(await a.run(()=>d1.prepare('SELECT count(*) AS n FROM reservations').get().n),3);const d3=makeDb(),c=await createCloudStore(d3,fakePool);assert.equal(await c.run(()=>d3.prepare('SELECT count(*) AS n FROM reservations').get().n),3);
await a.run(()=>d1.prepare('INSERT INTO loyalty_events VALUES(?,?)').run(1,'earned 49'),true);
assert.equal(await b.run(()=>d2.prepare('SELECT val FROM loyalty_events WHERE id=1').get().val),'earned 49');
await b.run(()=>d2.prepare('INSERT INTO loyalty_events VALUES(?,?)').run(2,'spent 40'),true);
assert.deepEqual(await c.run(()=>d3.prepare('SELECT val FROM loyalty_events ORDER BY id').all().map(row=>row.val)),['earned 49','spent 40']);
console.log('PASS: loyalty and reservation persistence, serialized concurrent writes, failed-write recovery (mock PostgreSQL).');

const legacyNames=['config','customers','services','reservations','blocks','expenses','sessions','subscriptions','closures','day_backups','loyalty_events'];
const legacyState=Object.fromEntries(legacyNames.map((k,i)=>[k,[{id:i+1,val:'original '+k+' تونس'}]]));
state={revision:5931,payload:gzipSync(JSON.stringify(legacyState))};
const migrated=makeDb(),store=await createCloudStore(migrated,fakePool);
await store.run(()=>{for(const [t,rows] of Object.entries(legacyState))assert.deepEqual(migrated.prepare('SELECT * FROM '+t).all().map(x=>({...x})),rows);migrated.prepare('INSERT INTO inbox VALUES(?,?)').run(1,'test')},true);
const next=JSON.parse(gunzipSync(state.payload));
for(const t of legacyNames)assert.deepEqual(next[t],legacyState[t]);
assert.equal(Object.keys(next).length,21);
const reopened=makeDb(),second=await createCloudStore(reopened,fakePool);
await second.run(()=>assert.equal(reopened.prepare('SELECT val FROM inbox').get().val,'test'));
console.log('PASS legacy snapshot, all original fields, new inbox and 21-table restart');
