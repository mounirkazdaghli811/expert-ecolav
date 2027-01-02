// The local SQLite seed has six rows. Exercise all eleven published service IDs
// without reading customer data or depending on production prices.
import assert from 'node:assert/strict'
import {languages,locale,esc,paths} from './public/site/shared.js'
process.env.PUBLIC_HOST='expert-ecolav.onrender.com'
const {siteOrigin,serviceRoute,sitemap}=await import('./seo.mjs')
const {render}=await import('./render.mjs')
const labels=['Rénovation intérieure','Intérieur / extérieur','Lavage moteur','Nettoyage plafonnier','Nettoyage moquette','Intérieur / extérieur avec cire','Nettoyage des sieges','Lavage extérieur',null,'Spécial','Rénovation plastique intérieur','Lavage intérieur']
const services=labels.flatMap((name,i)=>name?[{id:i+1,name,price:15000+i*500,duration:(i+1)*15}]:[])
const settings={open:510,close:1110}
const languagesList=Object.keys(languages)
const allUrls=reviews=>Array.from(sitemap(services,reviews).matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1])
const urls=new Set(allUrls([]))
const pageFor=(lang,route,items=services,reviews=[])=>render(lang,route,items,settings,reviews,siteOrigin)
const graphOf=html=>JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1])['@graph']
const titles=new Set(),descriptions=new Set()
assert.equal(urls.size,72)
assert.equal(allUrls([]).length,urls.size)
assert.equal(allUrls([{}]).length,76)
for(const url of urls){
 const [,lang,...parts]=new URL(url).pathname.split('/')
 const route=parts.slice(0,-1).join('/')
 const html=pageFor(lang,route)
 assert.ok(html,url)
 assert.equal((html.match(/<h1>/g)||[]).length,1)
 assert.ok(html.includes('name="google-site-verification"'))
 assert.ok(html.includes('rel="canonical" href="'+url+'"'))
 assert.ok(!html.includes('noindex'))
 const alts=Array.from(html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g),m=>m.slice(1))
 assert.equal(alts.length,5)
 for(const k of [...languagesList,'x-default']){
  const expected=siteOrigin+locale(k==='x-default'?'fr':k).href(route)
  assert.ok(urls.has(expected))
  assert.equal(new Map(alts).get(k),expected)
 }
 const graph=graphOf(html)
 const [station,page]=graph
 const node=type=>graph.find(x=>x['@type']===type)
 assert.equal(station['@type'],'AutoWash')
 assert.equal(station.openingHoursSpecification.closes,'18:30')
 assert.equal(page.url,url)
 assert.equal(page.inLanguage,lang)
 assert.equal(page.isPartOf['@id'],node('WebSite')['@id'])
 assert.ok(html.includes('<title>'+esc(page.name)+'</title>'))
 assert.ok(html.includes('name="description" content="'+esc(page.description)+'"'))
 assert.ok(html.includes('property="og:title" content="'+esc(page.name)+'"'))
 assert.ok(!page.name.includes('&amp;'))
 titles.add(page.name)
 descriptions.add(page.description)
 if(!route){
  assert.ok(!page.breadcrumb)
  assert.match(html,/<source media="\(max-width:767px\)" srcset="\/site\/assets\/portrait-small.webp">/)
  assert.match(html,/id="scene" fetchpriority="high"/)
  assert.equal(node('AutoWash').foundingDate,'2016')
  assert.match(html,/2016/)
  continue
 }
 const crumbs=node('BreadcrumbList')
 assert.equal(crumbs['@id'],page.breadcrumb['@id'])
 assert.equal(crumbs.itemListElement.length,route.startsWith('prestations/')?3:2)
 assert.equal(crumbs.itemListElement.at(-1).item,url)
 const nav=html.match(/<nav class="crumbs".*?<\/nav>/s)[0]
 for(const [i,c] of crumbs.itemListElement.entries()){
  assert.ok(urls.has(c.item))
  assert.equal(c.position,i+1)
  assert.ok(nav.includes('>'+esc(c.name)+'<'))
  if(c.item!==url)assert.ok(nav.includes('href="'+new URL(c.item).pathname+'"'))
 }
 if(route==='prestations'){
  const list=node('ItemList')
  const links=Array.from(html.matchAll(/class="wash-row" href="([^"]+)"/g),m=>siteOrigin+m[1])
  assert.equal(list.numberOfItems,services.length)
  assert.deepEqual(list.itemListElement.map(x=>x.url),links)
  assert.ok(links.every(x=>urls.has(x)))
 }
 if(route.startsWith('prestations/')){
  const item=services.find(s=>serviceRoute(s.id)===route)
  const service=node('Service')
  assert.equal(service.name,locale(lang).serviceName(item))
  assert.ok(html.includes('<h1>'+esc(service.name)+'</h1>'))
  assert.ok(service.description.length>50)
  assert.ok(html.includes('<p>'+esc(service.description)+'</p>'))
  assert.equal(service.offers.price,item.price/1000)
  assert.equal(service.offers.priceCurrency,'TND')
  assert.ok(html.includes('data-start="'+item.id+'" href="/'+lang+'/reserver/"'))
  assert.ok(html.includes('href="tel:+21654459463"'))
 }
}
assert.equal(titles.size,urls.size)
assert.equal(descriptions.size,urls.size)
for(const lang of languagesList){
 for(const route of ['avis',...paths.slice(8)]){
  const html=pageFor(lang,route)
  assert.match(html,/noindex,nofollow/)
  assert.doesNotMatch(html,/application\/ld\+json|rel="canonical"|rel="alternate"/)
 }
 const reviews=pageFor(lang,'avis',services,[{initials:'A',rating:5,body:'Test'}])
 assert.ok(!reviews.includes('noindex'))
 assert.equal(pageFor(lang,'prestations/missing'),null)
 assert.ok(pageFor(lang,'',[]).includes('<h1>'))
}
const custom={id:45,name:'Finition & soin "test" </script> <b>',duration:45,price:21250}
const detail=pageFor('fr','prestations/45',[custom])
assert.equal(graphOf(detail)[2].name,custom.name)
assert.ok(detail.includes('<h1>'+esc(custom.name)+'</h1>'))
assert.ok(!detail.includes(custom.name))
assert.equal(graphOf(detail)[2].offers.price,21.25)
console.log('SEO OK: 72 URLs, 4 languages, 11 services, private pages, reviews and custom names.')
