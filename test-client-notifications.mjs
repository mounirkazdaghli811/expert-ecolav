import assert from 'node:assert/strict';
import {clientLanguage,clientMessage,detectClientLanguage} from './client-notifications.mjs';
const data={id:42,date:'2028-01-03',start:600,duration:90,lane:1,updated:'2028-01-03T09:00:00Z',eta:'2028-01-03T10:30:00Z',minutes:90,buffer:5,approx:true,testId:'abc'};
const expectations={test:['Notifications de lavage','Notifiche di lavaggio'],booking:['Votre réservation est confirmée','Prenotazione confermata'],move:['Votre réservation a été modifiée','La tua prenotazione è stata modificata'],cancel:['Votre réservation a été annulée','La tua prenotazione è stata annullata'],start:['Votre lavage a commencé','Il tuo lavaggio è iniziato'],update:['Temps restant de votre lavage','Tempo rimanente del lavaggio'],finish:['Votre lavage est terminé','Il tuo lavaggio è terminato'],pickup:['Il est temps de partir','È ora di partire']};
for(const [type,[fr,it]] of Object.entries(expectations)){
 const a=clientMessage('fr',type,data),b=clientMessage('it',type,data);
 assert.equal(a.lang,'fr');assert.equal(b.lang,'it');
 assert.ok((type==='test'?a.body:a.title).includes(fr),type+' French');
 assert.ok((type==='test'?b.body:b.title).includes(it),type+' Italian');
 assert.notEqual(a.body,b.body);assert.equal(a.url,b.url);
 if(type!=='test')assert.equal(a.tag,b.tag);
}
assert.equal(clientLanguage(null,'it'),'it');assert.equal(clientLanguage(null),'fr');assert.equal(clientLanguage('it','fr'),'it');assert.equal(clientLanguage('de'),'fr');
assert.equal(clientMessage('it','test',data).testId,'abc');
assert.match(clientMessage('it','update',data).body,/90 min.*Fine prevista/s);
assert.match(clientMessage('fr','finish',data).body,/Votre véhicule est prêt/);
assert.match(clientMessage('it','pickup',data).body,/90 min.*5 min di margine/s);
assert.equal(detectClientLanguage(['it-IT','fr-FR']),'it');assert.equal(detectClientLanguage(['en-US','fr-TN']),'fr');assert.equal(detectClientLanguage(['en-US']),'fr');
console.log('French and Italian notification templates passed.');
