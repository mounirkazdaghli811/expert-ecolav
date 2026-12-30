import {paths,slugs,languages,brand,esc,locale,clock,washDescription} from './public/site/shared.js'

export const siteOrigin='https://'+(process.env.PUBLIC_HOST||process.env.RENDER_EXTERNAL_HOSTNAME||'expert-ecolav.onrender.com')
export const publicSite=siteOrigin==='https://expert-ecolav.onrender.com'
export const directions='https://maps.app.goo.gl/H7jPpwmDUh2DDRXCA'
const langs=Object.keys(languages)
const visible=(route,reviews)=>paths.slice(0,8).includes(route)&&(route!=='avis'||reviews.length)
export function sitemap(services,reviews){
 const routes=paths.filter(p=>visible(p,reviews)).concat(services.map(s=>'prestations/'+(slugs[s.id]||s.id)))
 const urls=langs.flatMap(lang=>routes.map(p=>'<url><loc>'+esc(siteOrigin+locale(lang).href(p))+'</loc></url>'))
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>'
}
export function metadata({lang,route,detail,title,origin,settings,reviews,intro}){
 const {t,row,href,money,duration}=locale(lang)
 if(!publicSite||(!detail&&!visible(route,reviews)))return '<title>'+title+' · '+brand+'</title><meta name="robots" content="noindex,nofollow">'
 const url=origin+href(route),home=origin+href()
 const location=t('à Hammamet','in Hammamet','a Hammamet','في الحمامات')
 const pageName=detail?title:({
  prestations:t('Lavage auto et detailing • Tarifs','Car wash and detailing prices','Prezzi lavaggio auto e detailing','أسعار غسيل وتنظيف السيارات'),
  contact:t('Lavage auto • Horaires et accès','Car wash hours and directions','Orari e indicazioni per l’autolavaggio','مواعيد وموقع محطة غسيل السيارات'),
  vapeur:t('Nettoyage auto à la vapeur','Steam car cleaning','Pulizia auto a vapore','تنظيف السيارات بالبخار')
 })[route]||title
 const headline=pageName+(route?' '+location:'')+' | '+brand
 const blurbs={
  prestations:'Comparez les prix en dinars et les durées des lavages intérieur, extérieur et moteur à Hammamet. Choisissez votre modèle pour obtenir votre tarif.|Compare car wash prices in Tunisian dinars and service times in Hammamet. Select your vehicle for a quote.|Confronta prezzi in dinari e tempi di lavaggio a Hammamet. Seleziona il modello per un preventivo.|قارن أسعار غسيل السيارات في الحمامات بالدينار التونسي واختر طراز سيارتك لمعرفة السعر والمدة.',
  vapeur:'Découvrez comment la vapeur nettoie l’habitacle et les jantes tout en limitant la consommation d’eau à notre station de Hammamet.|See how our Hammamet car wash uses steam to clean interiors and wheels while limiting water use.|Scopri come puliamo interni e cerchi a vapore a Hammamet limitando il consumo di acqua.|اكتشف كيف ننظف المقصورة والجنوط بالبخار في الحمامات مع الحد من استهلاك الماء.',
  galerie:'Illustrations du lavage vapeur, des jantes et des finitions de carrosserie à Hammamet.|Explore illustrations of steam washing, wheel cleaning and bodywork finishing in Hammamet.|Illustrazioni del lavaggio a vapore e delle finiture a Hammamet.|صور توضيحية لغسيل السيارات بالبخار وتنظيف الجنوط والعناية بالهيكل في الحمامات.',
  histoire:'Découvrez L’Expert Eco’Lav, station de lavage auto à la vapeur rue Tahar Ben Fraj à Hammamet, Tunisie.|Meet our steam car wash team on Rue Tahar Ben Fraj in Hammamet, Tunisia.|Scopri il nostro autolavaggio a vapore in Rue Tahar Ben Fraj a Hammamet, Tunisia.|تعرّف على محطة غسيل السيارات بالبخار في شارع الطاهر بن فرج بالحمامات، تونس.',
  fidelite:'Découvrez le programme de fidélité de notre station de lavage à Hammamet et les avantages de votre compte client.|Explore loyalty points and benefits at our Hammamet car wash.|Scopri i punti fedeltà e i vantaggi del nostro autolavaggio a Hammamet.|اكتشف نقاط الوفاء ومزايا حسابك في محطة غسيل السيارات بالحمامات.',
  avis:'Consultez les avis publiés par les clients de notre station de lavage auto à Hammamet.|Read customer reviews of our car wash in Hammamet.|Leggi le recensioni del nostro autolavaggio a Hammamet.|اقرأ آراء عملاء محطة غسيل السيارات بالحمامات.'
 }
 const service=detail&&washDescription(detail.id,t)
 const description=detail?[pageName+' '+location,money(detail.price),duration(detail.duration),service?.split('. ')[0]].filter(Boolean).join(' · '):
 route==='contact'?'Rue Tahar Ben Fraj, Hammamet, '+t('Tunisie','Tunisia','Tunisia','تونس')+' · '+t('Lundi au samedi','Monday to Saturday','Lunedì–sabato','الاثنين إلى السبت')+' '+clock(settings.open)+' – '+clock(settings.close)+' · +216 54 459 463':
 blurbs[route]?row(blurbs[route]):intro
 const station={'@type':'AutoWash','@id':origin+'/#station',name:brand,url:home,telephone:'+21654459463',hasMap:directions,
  logo:origin+'/site/assets/seal.webp',image:origin+'/site/assets/portrait.webp',
  address:{'@type':'PostalAddress',streetAddress:'Rue Tahar Ben Fraj',addressLocality:'Hammamet',addressRegion:'Nabeul',addressCountry:'TN'},
  openingHoursSpecification:{'@type':'OpeningHoursSpecification',dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],opens:clock(settings.open),closes:clock(settings.close)}}
 const graph=[station,{'@type':'WebPage','@id':url,url,inLanguage:lang,name:headline,description,mainEntity:{'@id':detail?url+'#service':station['@id']}}]
 if(detail)graph.push({'@type':'Service','@id':url+'#service',name:title,description:service||description,url,provider:{'@id':station['@id']},areaServed:'Hammamet',offers:{'@type':'Offer',url,price:detail.price/1000,priceCurrency:'TND'}})
 return [
 '<title>'+headline+'</title>','<meta name="robots" content="index,follow,max-image-preview:large">',
 '<meta name="description" content="'+esc(description)+'">','<link rel="canonical" href="'+url+'">',
 ...[...langs,'x-default'].map(k=>'<link rel="alternate" hreflang="'+k+'" href="'+origin+locale(k==='x-default'?'fr':k).href(route)+'">'),
 ...Object.entries({title:headline,description,url,type:'website',site_name:brand,image:station.image,locale:{fr:'fr_TN',ar:'ar_TN',en:'en_GB',it:'it_IT'}[lang]}).map(([k,v])=>'<meta property="og:'+k+'" content="'+esc(v)+'">'),
 '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')+'</script>'
 ].join('\n')
}
