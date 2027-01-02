import {metadata,directions,serviceRoute,trailFor} from './seo.mjs'
import {washDescription,locale,esc,clock,languages,brand,icon,paths} from './public/site/shared.js'
export function render(lang,route,services,settings,reviews,origin){
 const {t,row,href,name,serviceName,duration,money,labels:l}=locale(lang)
 const detail=route.startsWith('prestations/')?services.find(s=>serviceRoute(s.id)===route):null
 const i=detail?1:paths.indexOf(route)
 if(i<0)return null
 const book=t('Réserver maintenant','Book now','Prenota ora','احجز الآن')
 const price=t('Prestations et tarifs','Services and prices','Servizi e prezzi','الخدمات والأسعار')
 const see=t('Voir les prestations','View services','Vedi i servizi','تصفّح الخدمات')
 const ref=s=>href(serviceRoute(s.id))
 const link=n=>`<a href="${href(paths[n])}">${l[n]}</a>`
 const drop=(title,body)=>`<details><summary>${title} ${icon('ChevronDown')}</summary><div class="drop">${body}</div></details>`
 const choices=services.map(s=>`<a href="${ref(s)}">${name(s)}</a>`).join('')
 const nav=drop(l[1],`<a href="${href('prestations')}">${price}</a>`+choices)+drop(t('Notre univers','Discover','Scopri','اكتشف'),[2,3,4,6].map(link).join(''))+link(5)+link(7)
 const languagesMenu=drop(icon('Globe2')+' '+lang.toUpperCase(),Object.keys(languages).map(k=>`<a hreflang="${k}" lang="${k}" data-lang="${k}" href="${href(route).replace('/'+lang+'/','/'+k+'/')}">${languages[k]}</a>`).join(''))
 const cta=(s,short=false)=>`<a class="main" data-start="${s?.id||''}" href="${href('reserver')}">${short?l[9]+' '+icon('ArrowUpRight'):icon('CalendarDays')+book}</a>`
 const heading=t('L’art du <span>lavage vapeur</span> <span>à Hammamet</span>','The art of <span>steam cleaning</span> <span>in Hammamet</span>','L’arte del <span>lavaggio a vapore</span> <span>a Hammamet</span>','فنّ <span>الغسيل بالبخار</span> <span>في الحمامات</span>')
 const intro=t('Lavage auto à la vapeur et detailing intérieur à Hammamet, Tunisie. Consultez les tarifs et réservez votre créneau rue Tahar Ben Fraj.','Steam car washing and interior detailing in Hammamet, Tunisia. Check prices and book on Rue Tahar Ben Fraj.','Autolavaggio a vapore e pulizia degli interni a Hammamet, Tunisia. Consulta i prezzi e prenota in Rue Tahar Ben Fraj.','محطة غسيل سيارات بالبخار في الحمامات، ولاية نابل، تونس. اطّلع على أسعار تنظيف السيارات من الداخل والخارج واحجز موعدك.')
 const art=t('Illustrations IA','AI illustrations','Illustrazioni IA','صور مولّدة بالذكاء الاصطناعي')
 const hours=t('Du lundi au samedi','Monday to Saturday','Dal lunedì al sabato','من الاثنين إلى السبت')
 const period=clock(settings.open)+' – '+clock(settings.close)
 const ordered=[...services].sort((a,b)=>(a.id===2?-1:b.id===2?1:a.price-b.price))
 const options=ordered.map(s=>`<option value="${s.id}">${name(s)} · ${money(s.price)}</option>`).join('')
 const address='Rue Tahar Ben Fraj, Hammamet'
 const tip=t('Tarifs de base, variables selon la catégorie. Un supplément peut s’appliquer selon l’état du véhicule, après examen à la station.','Base rates vary by category. A surcharge may apply after inspection at the station, depending on vehicle condition.','Tariffe di base variabili per categoria. Dopo la verifica in sede può essere richiesto un supplemento in base alle condizioni del veicolo.','تختلف الأسعار حسب الفئة. قد تُضاف تكلفة حسب حالة السيارة بعد معاينتها في المحطة.')
 const quote=t('Préparer un devis','Estimate the price','Calcola un preventivo','احسب التكلفة')
 const galleryLabels=[t('Coupé argenté dans la vapeur','Silver coupé in steam','Coupé nella nebbia di vapore','سيارة فضية وسط البخار'),t('Nettoyage d’une jante à la vapeur','Steam cleaning a wheel','Pulizia a vapore del cerchio','تنظيف جنط بالبخار'),t('Finition de la carrosserie','Paintwork detail','Dettaglio della carrozzeria','تفاصيل الهيكل')]
 const images=['portrait','vapeur','atelier']
 const img=(n,{hero=false,thumb=false,priority=false}={})=>{
  const src='/site/assets/'+images[n],small=src+'-small.webp'
  const width=n===1?1536:1774,height=n===1?1024:887
  const attrs=thumb?'':`srcset="${small} 850w, ${src}.webp ${width}w" sizes="${n===1?'(max-width:767px) 100vw, 50vw':'100vw'}"`
  const image=`<img src="${thumb?small:src+'.webp'}" ${attrs} width="${width}" height="${height}" alt="${galleryLabels[n]}" ${hero?'id="scene"':''} ${hero||priority?'fetchpriority="high"':'loading="lazy" decoding="async"'}>`
  return thumb?image:`<picture><source media="(max-width:767px)" srcset="${small}">${image}</picture>`
 }
 const hero=`<section class="hero">
 <div class="photos">${img(0,{hero:true})}<div class="controls"><button data-step="-1" aria-label="${t('Précédente','Previous','Precedente','السابقة')}">${icon('ArrowLeft')}</button><span aria-live="polite" id="count">01 / 03</span><button data-step="1" aria-label="${t('Suivante','Next','Successiva','التالية')}">${icon('ArrowRight')}</button></div></div>
 <div class="wrap copy"><h1>${heading}</h1><p class="intro">${intro}</p>
 <label class="quick">${t('Votre prestation','Choose a service','Il tuo servizio','اختر خدمة')}<select id="quick">${options}</select></label>
 <div class="actions">${cta()}<a class="more" href="#tarifs">${see} ${icon('ArrowDown')}</a></div></div></section>
 <div class="about"><div class="wrap">${[ordered.length?['SprayCan',name(ordered[0]),money(ordered[0].price)+' · '+duration(ordered[0].duration)]:['Phone',brand,'+216 54 459 463'],['Clock3',hours,period],['MapPin','Hammamet','Rue Tahar Ben Fraj']].map(([ic,a,b])=>`<div>${icon(ic)}<div><strong>${a}</strong><span dir="auto">${b}</span></div></div>`).join('')}</div></div>`
 const catalogue=`<section class="paper" data-theme="light" id="tarifs"><div class="wrap catalogue"><div>${i===0?' <h2>'+price+'</h2>':''}<p>${tip}</p><div class="actions">${cta()}<button data-wa>${quote}</button></div></div>
 <div>${ordered.map(s=>`<a class="wash-row" href="${ref(s)}"><span>${name(s)}<small>${duration(s.duration)}</small></span><b>${money(s.price)}</b>${icon('ChevronRight')}<small class="wash-copy">${esc(washDescription(s.id,t))}</small></a>`).join('')}</div></div>
 <figure class="panorama">${img(2)}<figcaption>${art}</figcaption></figure></section>`
 const section=(n,html)=>`<section class="wrap story">${i===n?'':'<h2>'+l[n]+'</h2>'}${html}</section>`
 const steam=`<section class="process" id="vapeur">${img(1,{priority:i===2})}<div>${i===2?'':`<h2>${l[2]}</h2>`}<p>${t('La vapeur aide à décoller les saletés jusque dans les recoins des jantes et de l’habitacle. Son application ciblée permet de limiter l’eau utilisée pendant le lavage.','Steam helps loosen dirt in tight spaces around the wheels and cabin. Targeted application helps limit water use.','Il vapore scioglie lo sporco anche negli angoli dei cerchi e degli interni. L’applicazione mirata aiuta a limitare il consumo di acqua.','يساعد البخار على إزالة الأوساخ من زوايا الجنوط والمقصورة. ويساعد توجيهه إلى المواضع المطلوبة على الحدّ من استعمال الماء.')}</p>
 <p>${t('Pour la carrosserie, nous appliquons une mousse puis rinçons à l’eau. Pour nettoyer les sièges en tissu à la vapeur, nous commençons par déloger les poussières à l’air comprimé, puis nous passons l’aspirateur.','We foam and rinse the exterior with water. Before steam cleaning fabric seats, we loosen dust with compressed air and vacuum the interior.','Per la carrozzeria usiamo schiuma e risciacquo con acqua. Prima di pulire i sedili in tessuto a vapore, rimuoviamo la polvere con aria compressa e passiamo l’aspirapolvere.','نغسل الهيكل الخارجي بالرغوة ثم نشطفه بالماء. قبل تنظيف المقاعد القماشية بالبخار نزيل الغبار بالهواء المضغوط ثم نستعمل المكنسة الكهربائية.')}</p>
 <p>${t('Comparez le temps prévu et le tarif avant de choisir votre créneau. Vous pouvez réserver sans créer de compte.','Compare time and cost before choosing a slot. You can book as a guest.','Confronta durata e costo prima di scegliere un orario. Puoi prenotare come ospite.','قارن المدّة والسعر قبل اختيار موعدك. يمكنك الحجز دون حساب.')}</p><div class="actions">${cta()}${link(1)}</div></div></section>`
 const gallery=section(3,`<p>${art} · ${t('La vapeur, le nettoyage des jantes et la finition de la carrosserie.','Steam cleaning, wheel care and paintwork finishing.','Vapore, pulizia dei cerchi e finitura della carrozzeria.','التنظيف بالبخار والعناية بالجنوط وتلميع الهيكل.')}</p><div class="gallery">${images.map((_,n)=>`<button data-photo="${n}">${img(n,{thumb:i===3,priority:i===3&&n===0})}</button>`).join('')}</div>
 <details class="comparison"><summary>${t('Comparer deux illustrations','Compare illustrations','Confronta le illustrazioni','قارن بين الصورتين')} ${icon('ChevronDown')}</summary>
 <p>${t('Simulation visuelle de l’ancien site. Aucun résultat client.','Visual simulation from the original site. No customer results.','Simulazione del sito originale. Non è un risultato reale.','محاكاة من الموقع السابق وليست نتيجة لسيارة زبون.')}</p>
 <div id="compare"><div></div></div><input type="range" value="50" aria-label="${t('Séparation','Divider','Separatore','موضع الفاصل')}"><button data-side>${t('Côte à côte','Side by side','Affianca','جنبًا إلى جنب')}</button></details>`)
 const history=section(4,`<p>${t('Depuis 2016, notre famille vous accueille rue Tahar Ben Fraj à Hammamet. Chez L’Expert Eco’Lav, vous pouvez choisir un lavage extérieur, un entretien de l’habitacle ou un nettoyage en profondeur des sièges et des moquettes.','Our family has welcomed drivers to Rue Tahar Ben Fraj in Hammamet since 2016. At L’Expert Eco’Lav, choose an exterior wash, routine interior care or a deep clean for seats and carpets.','Dal 2016 la nostra famiglia vi accoglie in Rue Tahar Ben Fraj a Hammamet. Da L’Expert Eco’Lav potete scegliere il lavaggio esterno, la pulizia degli interni o un trattamento a fondo per sedili e moquette.','منذ عام 2016، تستقبلكم عائلتنا في شارع الطاهر بن فرج بالحمامات. في محطتنا يمكنكم اختيار غسل الهيكل الخارجي أو تنظيف المقصورة أو التنظيف العميق للمقاعد والسجاد.')}</p><div class="actions">${link(1)}${link(7)}</div>`)
 const loyalty=section(5,`<p>${t('Avec un compte validé, chaque dinar payé rapporte 0,7 point, arrondi par réservation. Dès 100 points, profitez de 10 % le mercredi. Dès 250 points, bénéficiez de 15 % et de la priorité sur liste d’attente.','Verified members earn 0.7 points per dinar paid, rounded per visit. Get 10% off Wednesdays from 100 points or 15% off and waiting list priority from 250.','Con un conto verificato ottieni 0,7 punti per dinaro pagato, arrotondati per visita. Da 100 punti hai il 10% il mercoledì, da 250 il 15% e la priorità in lista.','كل دينار تدفعه بحساب مفعّل يمنحك 0.7 نقطة مع التقريب لكل حجز. ابتداءً من 100 نقطة، تحصل على تخفيض 10٪ يوم الأربعاء، ومن 250 نقطة تحصل على تخفيض 15٪ وأولوية في قائمة الانتظار.')}</p>${link(10)}`)
 const avis=section(6,reviews.length?reviews.map(r=>`<p><b>${esc(r.initials)} · ${r.rating}/5</b><br>${esc(r.body)}</p>`).join(''):`<p>${t('Aucun avis publié. Après le lavage, vous pourrez donner votre avis en privé ou autoriser sa publication.','No published reviews yet. After your wash you can leave private feedback or allow publication.','Nessuna recensione pubblicata. Dopo il lavaggio puoi lasciare un commento privato o autorizzare la pubblicazione.','لا توجد آراء منشورة. بعد الغسيل يمكنك تقديم رأيك بصفة خاصة أو السماح بنشره.')}</p>`)
 const contact=section(7,`<div class="faq"><h2>${t('Questions fréquentes','Common questions','Domande frequenti','أسئلة شائعة')}</h2>${[
 ['Comment connaître le prix pour ma voiture ?|How do I find the price for my car?|Come verifico il prezzo per la mia auto?|كيف أعرف سعر الغسيل لسيارتي؟','Choisissez une prestation puis indiquez le modèle du véhicule. Le tarif dépend de sa catégorie. La station peut proposer un supplément après examen.|Select a service and enter your car model. The price depends on the vehicle category. An extra charge may apply after inspection.|Scegli il servizio e indica il modello. Il prezzo dipende dalla categoria del veicolo. Dopo il controllo in sede potrebbe essere applicato un supplemento.|اختر الخدمة وحدد طراز السيارة. يختلف السعر حسب فئة السيارة وقد تُضاف تكلفة بعد المعاينة في المحطة.'],
 ['Faut-il un compte ?|Do I need an account?|Serve un account?|هل أحتاج إلى حساب؟','Non. Indiquez votre nom et votre téléphone.|No. Enter your name and phone number.|No. Inserisci nome e telefono.|لا، أدخل اسمك ورقم هاتفك.'],
 ['Comment modifier un rendez-vous ?|Can I change the time?|Come cambio orario?|كيف أغيّر موعدي؟','Depuis votre compte ou le lien privé, avant le début prévu, si le lavage et le paiement n’ont pas eu lieu.|Use your account or private link before the scheduled time, before washing or payment.|Usa il tuo account o il link privato prima dell’orario previsto, del lavaggio e del pagamento.|من حسابك أو الرابط الخاص، قبل الموعد وقبل بدء الغسل أو الدفع.'],
 ['Où régler ?|Where do I pay?|Dove pago?|أين أدفع؟','Sur place à la station.|At the station.|In stazione.|في المحطة.']
 ].map(([a,b])=>`<details><summary>${row(a)} ${icon('ChevronDown')}</summary><p>${row(b)}</p></details>`).join('')}</div><p><bdi>${address}</bdi><br>${hours} · <bdi dir="ltr">${period}</bdi><br><a href="tel:+21654459463" dir="ltr">+216 54 459 463</a></p><div class="actions"><a href="${directions}">${t('Itinéraire','Directions','Indicazioni','الاتجاهات')}</a><button data-copy>${icon('MapPin')} ${t('Copier l’adresse','Copy address','Copia indirizzo','انسخ العنوان')}</button><button data-wa>WhatsApp</button></div>`)
 const privacy=section(8,'<p>'+t('Vos coordonnées et les informations du véhicule servent à gérer vos rendez-vous et votre compte. Gardez votre lien privé confidentiel. Pour toute correction, contactez la station.','We use contact and vehicle details to manage bookings and accounts. Keep your booking link private. Contact the station for corrections.','Usiamo i dati di contatto e del veicolo per gestire gli appuntamenti e il profilo. Non condividere il link privato. Contatta la stazione per le correzioni.','نستخدم بيانات الاتصال والسيارة لإدارة المواعيد والحساب. لا تشارك رابط الحجز الخاص بك. اتصل بالمحطة لتصحيح بياناتك.')+'</p>')
 const title=detail?serviceName(detail):i===1?price:i?l[i]:t('Lavage auto à la vapeur à Hammamet','Steam car wash in Hammamet','Lavaggio auto a vapore a Hammamet','غسيل السيارات بالبخار في الحمامات')
 const description=detail?washDescription(detail.id,t):intro
 const trail=trailFor(lang,route,title,detail)
 const breadcrumbs=trail.length?`<nav class="crumbs" aria-label="${t('Fil d’Ariane','Breadcrumb','Percorso','مسار التنقل')}">${trail.map(({name,path},j)=>
  j===trail.length-1?`<span aria-current="page">${esc(name)}</span>`:`<a href="${path}">${esc(name)}</a><span aria-hidden="true">/</span>`
 ).join('')}</nav>`:''
 const phone='<a dir="ltr" href="tel:+21654459463">+216 54 459 463</a>'
 const detailBody=detail?`<section class="wrap detail service-info">
  <h2><bdi>${money(detail.price)}</bdi> · <bdi>${duration(detail.duration)}</bdi></h2>
  ${description?`<p>${esc(description)}</p>`:''}
  <p class="rate-note">${tip}</p>
  <div class="actions">${cta(detail)}${phone}</div>
  <p class="where"><bdi>${address}</bdi> · ${hours} · <bdi dir="ltr">${period}</bdi></p>
  <div class="actions"><a href="${directions}">${t('Itinéraire','Directions','Indicazioni','الاتجاهات')}</a>${link(1)}${link(7)}</div>
 </section>`:''
 const blocks=[hero+catalogue+steam+gallery+history+loyalty+avis+contact,catalogue,steam,gallery,history,loyalty,avis,contact,privacy]
 return `<!DOCTYPE html><html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}" data-theme="dark" data-view="1" data-route="${esc(route)}"><head>
 <meta charset="utf-8">
 <meta name="google-site-verification" content="I1Nwmu1G3HbH3ki7auEZ2LXiE_LeKnDs0d-dvj9TdVQ" />
 <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#050709">
 ${metadata({lang,route,detail,title,origin,settings,reviews,intro,services:ordered,trail})}
 <link rel="icon" href="/site/assets/seal.webp"><link rel="manifest" href="/manifest.webmanifest">
 <link rel="preload" as="font" type="font/woff2" href="/site/assets/${lang==='ar'?'arabic':'sora'}.woff2" crossorigin>
 <link rel="modulepreload" href="/site/shared.js"><link rel="modulepreload" href="/site/assets/icons.js">
 <link rel="stylesheet" href="/site/tokens.css"><link rel="stylesheet" href="/site/layout.css"><link rel="stylesheet" href="/site/site.css">
 <script type="module" src="/site/main.js"></script></head><body>
 <a class="skip" href="#main">${t('Aller au contenu','Skip to content','Vai al contenuto','انتقل إلى المحتوى')}</a>
 <aside class="demo"><div class="wrap"><span>Hammamet · ${art}</span><span>Hammamet <bdi dir="ltr">${period}</bdi></span></div></aside>
 <header><div class="wrap"><a class="brand" aria-label="L’Expert Eco’Lav" href="${href()}"><img src="/site/assets/seal.webp" width="60" height="60" alt=""><bdi>${brand}</bdi></a>
 <nav class="desktop">${nav}</nav><div class="tools"><div class="desktop">${languagesMenu}</div><a class="desktop" href="${href('compte')}">${icon('UserRound')} ${l[10]}</a>
 ${cta(null,true)}<button class="mobile" data-menu aria-label="Menu">${icon('Menu')}</button></div></div></header>
 <template id="menu"><nav class="drawer">${nav}${link(10)}${languagesMenu}</nav></template>
 <main id="main">${i?`<div class="wrap heading">${breadcrumbs}<h1>${esc(title)}</h1></div>`:''}${detailBody||blocks[i]||`<div id="flow" class="wrap" aria-busy="true"><progress></progress><noscript>JavaScript</noscript></div>`}</main>
 <footer><div class="wrap"><div><strong>${brand}</strong><br><bdi>${address}</bdi><br><a href="tel:+21654459463" dir="ltr">+216 54 459 463</a></div>${i!==9?cta():''}
 <nav>${[1,7,8,11].map(link).join('')}</nav></div></footer>
 ${i<9?`<button class="wa" data-wa aria-label="WhatsApp">${icon('Phone')}</button>`:''}
 <dialog aria-labelledby="title"><div class="dialog-head"><strong>Eco’Lav</strong><button data-close aria-label="${t('Fermer','Close','Chiudi','أغلق')}">${icon('X')}</button></div><div id="content"></div></dialog>
 <div role="status" id="notice"></div></body></html>`
}
