import assert from 'node:assert/strict';
import {landing} from './public/landing.js';
import {enhanceLanding} from './public/landing-next.js';
import {adminLoyalty,guestNotice,loyaltyView} from './public/loyalty.js';
const c={meta:{services:[{id:7,name:'Test',price:12000,duration:30}]},esc:x=>String(x),money:x=>x/1000+' TND',dur:x=>x+' min',serviceLabel:s=>s.name};
const html=enhanceLanding(landing(c),c);
for(const id of ['accueil','prestations','studio','experience','galerie','histoire','avis','devis','faq','contact','nx-reserve','nx-slider','nx-quote'])assert.ok(html.includes('id="'+id+'"'),id);
assert.ok(html.includes('value="7"'));assert.ok(html.includes('12 TND'));assert.ok(html.includes('data-home="book"'));assert.ok(html.includes('SIMULATION'));assert.ok(html.includes('nx-it'));console.log('Landing structure and catalog integration passed');

assert.equal((html.match(/src="\/garage-comparison\.png"/g)||[]).length,2);assert.ok(html.includes('nx-after'));assert.ok(html.includes('nx-before'));
for (const page of [html,guestNotice()]) {
  assert.match(page,/compte vérifié/);
  assert.match(page,/Client passager » ne rapportent aucun point/);
  assert.match(page,/account verificato/);
  assert.match(page,/Cliente occasionale» non danno diritto a punti/);
}
const voucher={id:4,reward:'express',points:-100,created_at:'2026-12-18T12:00:00Z'};
const account={balance:12,earned:112,tier:'bronze',events:[voucher],vouchers:[voucher]};
const wallet=loyaltyView(account);
for (const page of [html,wallet,adminLoyalty(account)]) {
  assert.match(page,/Lavage extérieur offert/);
  assert.match(page,/Lavaggio esterno gratuito/);
  assert.doesNotMatch(page,/Lavage Express|Lavaggio Express/i);
}
assert.match(wallet,/ECO-00004/);
assert.match(wallet,/−15 % et priorité de réservation/);
assert.match(wallet,/−15% e priorità di prenotazione/);
assert.equal((wallet.match(/aspiration offerte/gi)||[]).length,1);
assert.equal((wallet.match(/aspirazione gratuita/gi)||[]).length,1);
