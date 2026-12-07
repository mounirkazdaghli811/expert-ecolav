import assert from 'node:assert/strict';
import {landing} from './public/landing.js';
import {enhanceLanding} from './public/landing-next.js';
const c={meta:{services:[{id:7,name:'Test',price:12000,duration:30}]},esc:x=>String(x),money:x=>x/1000+' TND',dur:x=>x+' min',serviceLabel:s=>s.name};
const html=enhanceLanding(landing(c),c);
for(const id of ['accueil','prestations','studio','experience','galerie','histoire','avis','devis','faq','contact','nx-reserve','nx-slider','nx-quote'])assert.ok(html.includes('id="'+id+'"'),id);
assert.ok(html.includes('value="7"'));assert.ok(html.includes('12 TND'));assert.ok(html.includes('data-home="book"'));assert.ok(html.includes('SIMULATION'));assert.ok(html.includes('nx-it'));console.log('Landing structure and catalog integration passed');

assert.equal((html.match(/src="\/garage-comparison\.png"/g)||[]).length,2);assert.ok(html.includes('nx-after'));assert.ok(html.includes('nx-before'));
