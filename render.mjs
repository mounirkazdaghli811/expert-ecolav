import {locale,esc,clock,slugs,languages,brand,icon,paths} from './public/site/shared.js'
export function render(lang,route,services,settings,reviews,origin){
 const {t,row,href,name,duration,money,labels:l,demo}=locale(lang)
 const detail=route.startsWith('prestations/')?services.find(s=>(slugs[s.id]||String(s.id))===route.split('/')[1]):null
 const i=detail?1:paths.indexOf(route)
 if(i<0)return null
 const book=t('Réserver maintenant','Book now','Prenota ora','احجز الآن')
 const price=t('Prestations et tarifs','Services and prices','Servizi e prezzi','الخدمات والأسعار')
 const see=t('Voir les prestations','View services','Vedi i servizi','تصفّح الخدمات')
 const ref=s=>href('prestations/'+(slugs[s.id]||s.id))
 const link=n=>`<a href="${href(paths[n])}">${l[n]}</a>`
 const drop=(title,body)=>`<details><summary>${title} ${icon('ChevronDown')}</summary><div class="drop">${body}</div></details>`
 const choices=services.map(s=>`<a href="${ref(s)}">${name(s)}</a>`).join('')
 const nav=drop(l[1],`<a href="${href('prestations')}">${price}</a>`+choices)+drop(t('Notre univers','Discover','Scopri','اكتشف'),[2,3,4,6].map(link).join(''))+link(5)+link(7)
 const languagesMenu=drop(icon('Globe2')+' '+lang.toUpperCase(),Object.keys(languages).map(k=>`<a hreflang="${k}" lang="${k}" data-lang="${k}" href="${href(route).replace('/'+lang+'/','/'+k+'/')}">${languages[k]}</a>`).join(''))
 const cta=(s,short=false)=>`<a class="main" data-start="${s?.id||''}" href="${href('reserver')}">${short?l[9]+' '+icon('ArrowUpRight'):icon('CalendarDays')+book}</a>`
 const heading=t('L’art du <span>lavage vapeur</span> <span>à Hammamet</span>','The art of <span>steam cleaning</span> <span>in Hammamet</span>','L’arte del <span>lavaggio a vapore</span> <span>a Hammamet</span>','فنّ <span>الغسيل بالبخار</span> <span>في الحمامات</span>')
 const intro=t('De l’habitacle à la carrosserie, choisissez le soin de votre voiture et vérifiez les horaires disponibles.','From cabin to bodywork, choose the care your car needs and see available times.','Dagli interni alla carrozzeria, scegli il trattamento e verifica gli orari disponibili.','من المقصورة إلى الهيكل، اختر العناية المناسبة لسيارتك واطّلع على المواعيد المتاحة.')
 const art=t('Illustrations IA','AI illustrations','Illustrazioni IA','صور مولّدة بالذكاء الاصطناعي')
 const hours=t('Du lundi au samedi','Monday to Saturday','Dal lunedì al sabato','من الاثنين إلى السبت')
 const period=clock(settings.open)+' – '+clock(settings.close)
 const ordered=[...services].sort((a,b)=>(a.id===2?-1:b.id===2?1:a.price-b.price))
 const options=ordered.map(s=>`<option value="${s.id}">${name(s)} · ${money(s.price)}</option>`).join('')
 const address='Rue Taher Ben Fraj, Hammamet'
 const tip=t('Tarifs de base, variables selon la catégorie. Un supplément peut s’appliquer selon l’état du véhicule, après examen à la station.','Base rates vary by category. A surcharge may apply after inspection at the station, depending on vehicle condition.','Tariffe di base variabili per categoria. Dopo la verifica in sede può essere richiesto un supplemento in base alle condizioni del veicolo.','تختلف الأسعار حسب الفئة. قد تُضاف تكلفة حسب حالة السيارة بعد معاينتها في المحطة.')
 const quote=t('Préparer un devis','Estimate the price','Calcola un preventivo','احسب التكلفة')
 const galleryLabels=[t('Coupé argenté dans la vapeur','Silver coupé in steam','Coupé nella nebbia di vapore','سيارة فضية وسط البخار'),t('Nettoyage d’une jante à la vapeur','Steam cleaning a wheel','Pulizia a vapore del cerchio','تنظيف جنط بالبخار'),t('Finition de la carrosserie','Paintwork detail','Dettaglio della carrozzeria','تفاصيل الهيكل')]
 const images=['portrait','vapeur','atelier']
 const img=(n,fast=false)=>`<img src="/site/assets/${images[n]}.webp" srcset="/site/assets/${images[n]}-small.webp 850w, /site/assets/${images[n]}.webp ${n===1?1536:1774}w" sizes="${n===1?'(max-width:767px) 100vw, 55vw':'100vw'}" width="${n===1?1536:1774}" height="${n===1?1024:887}" alt="${galleryLabels[n]}" ${fast?'id="scene" fetchpriority="high"':'loading="lazy"'}>`
 const hero=`<section class="hero">
 <div class="photos">${img(0,true)}<div class="controls"><button data-step="-1" aria-label="${t('Précédente','Previous','Precedente','السابقة')}">${icon('ArrowLeft')}</button><span aria-live="polite" id="count">01 / 03</span><button data-step="1" aria-label="${t('Suivante','Next','Successiva','التالية')}">${icon('ArrowRight')}</button></div></div>
 <div class="wrap copy"><h1>${heading}</h1><p class="intro">${intro}</p>
 <label class="quick">${t('Votre prestation','Choose a service','Il tuo servizio','اختر خدمة')}<select id="quick">${options}</select></label>
 <div class="actions">${cta()}<a class="more" href="#tarifs">${see} ${icon('ArrowDown')}</a></div></div></section>
 <div class="about"><div class="wrap">${[['SprayCan',name(ordered[0]),money(ordered[0].price)+' · '+duration(ordered[0].duration)],['Clock3',hours,period],['MapPin','Hammamet','Rue Taher Ben Fraj']].map(([ic,a,b])=>`<div>${icon(ic)}<div><strong>${a}</strong><span dir="auto">${b}</span></div></div>`).join('')}</div></div>`
 const catalogue=`<section class="paper" data-theme="light" id="tarifs"><div class="wrap catalogue"><div>${i===0?' <h2>'+price+'</h2>':''}<p>${tip}</p><div class="actions">${cta()}<button data-wa>${quote}</button></div></div>
 <div>${ordered.map(s=>`<a href="${ref(s)}"><span>${name(s)}<small>${duration(s.duration)}</small></span><b>${money(s.price)}</b>${icon('ChevronRight')}</a>`).join('')}</div></div>
 <figure class="panorama">${img(2)}<figcaption>${art}</figcaption></figure></section>`
 const section=(n,html)=>`<section class="wrap story">${i===n?'':'<h2>'+l[n]+'</h2>'}${html}</section>`
 const steam=`<section class="process" id="vapeur">${img(1)}<div>${i===2?'':`<h2>${l[2]}</h2>`}<p>${t('La vapeur aide à décoller les saletés jusque dans les recoins des jantes et de l’habitacle. Son application ciblée permet de limiter l’eau utilisée pendant le lavage.','Steam helps loosen dirt in tight spaces around the wheels and cabin. Targeted application helps limit water use.','Il vapore scioglie lo sporco anche negli angoli dei cerchi e degli interni. L’applicazione mirata aiuta a limitare il consumo di acqua.','يساعد البخار على إزالة الأوساخ من زوايا الجنوط والمقصورة. ويساعد توجيهه إلى المواضع المطلوبة على الحدّ من استعمال الماء.')}</p>
 <p>${t('Comparez le temps prévu et le tarif avant de choisir votre créneau. Vous pouvez réserver sans créer de compte.','Compare time and cost before choosing a slot. You can book as a guest.','Confronta durata e costo prima di scegliere un orario. Puoi prenotare come ospite.','قارن المدّة والسعر قبل اختيار موعدك. يمكنك الحجز دون حساب.')}</p>${cta()}</div></section>`
 const gallery=section(3,`<p>${art} · ${t('Les photos et vidéos de la station restent à fournir.','Station photos and video are pending.','Foto e video della stazione non ancora disponibili.','لم تُضف صور المحطة ومقاطع الفيديو بعد.')}</p><div class="gallery">${images.map((_,n)=>`<button data-photo="${n}">${img(n)}</button>`).join('')}</div>
 <details class="comparison"><summary>${t('Comparer deux illustrations','Compare illustrations','Confronta le illustrazioni','قارن بين الصورتين')} ${icon('ChevronDown')}</summary>
 <p>${t('Simulation visuelle de l’ancien site. Aucun résultat client.','Visual simulation from the original site. No customer results.','Simulazione del sito originale. Non è un risultato reale.','محاكاة من الموقع السابق وليست نتيجة لسيارة زبون.')}</p>
 <div id="compare"><div></div></div><input type="range" value="50" aria-label="${t('Séparation','Divider','Separatore','موضع الفاصل')}"><button data-side>${t('Côte à côte','Side by side','Affianca','جنبًا إلى جنب')}</button></details>`)
 const history=section(4,`<p>${t('À Hammamet, L’Expert Eco’Lav se consacre au lavage automobile à la vapeur. Notre station accueille les conducteurs de citadines comme de véhicules haut de gamme sur deux pistes.','L’Expert Eco’Lav is a steam car wash in Hammamet. Our two lanes welcome everyday and premium cars alike.','A Hammamet L’Expert Eco’Lav offre lavaggi a vapore su due piste, dalle utilitarie alle auto di lusso.','تختص L’Expert Eco’Lav في غسل السيارات بالبخار في الحمامات. نستقبل السيارات الصغيرة والفاخرة على مسارين.')}</p>${link(7)}`)
 const loyalty=section(5,`<p>${t('Avec un compte validé, chaque dinar payé rapporte 0,7 point, arrondi par réservation. Dès 100 points, profitez de 10 % le mercredi. Dès 250 points, bénéficiez de 15 % et de la priorité sur liste d’attente.','Verified members earn 0.7 points per dinar paid, rounded per visit. Get 10% off Wednesdays from 100 points or 15% off and waiting list priority from 250.','Con un conto verificato ottieni 0,7 punti per dinaro pagato, arrotondati per visita. Da 100 punti hai il 10% il mercoledì, da 250 il 15% e la priorità in lista.','كل دينار تدفعه بحساب مفعّل يمنحك 0.7 نقطة مع التقريب لكل حجز. ابتداءً من 100 نقطة، تحصل على تخفيض 10٪ يوم الأربعاء، ومن 250 نقطة تحصل على تخفيض 15٪ وأولوية في قائمة الانتظار.')}</p>${link(10)}`)
 const avis=section(6,reviews.length?reviews.map(r=>`<p><b>${esc(r.initials)} · ${r.rating}/5</b><br>${esc(r.body)}</p>`).join(''):`<p>${t('Aucun avis publié. Après le lavage, vous pourrez donner votre avis en privé ou autoriser sa publication.','No published reviews yet. After your wash you can leave private feedback or allow publication.','Nessuna recensione pubblicata. Dopo il lavaggio puoi lasciare un commento privato o autorizzare la pubblicazione.','لا توجد آراء منشورة. بعد الغسيل يمكنك تقديم رأيك بصفة خاصة أو السماح بنشره.')}</p>`)
 const contact=section(7,`<div class="faq"><h2>${t('Questions fréquentes','Common questions','Domande frequenti','أسئلة شائعة')}</h2>${[
 ['Faut-il un compte ?|Do I need an account?|Serve un account?|هل أحتاج إلى حساب؟','Non, un numéro de téléphone ou une immatriculation suffit.|No, a phone number or plate is enough.|No, basta un telefono o una targa.|يكفي رقم الهاتف أو رقم لوحة السيارة.'],
 ['Comment modifier un rendez-vous ?|Can I change the time?|Come cambio orario?|كيف أغيّر موعدي؟','Depuis votre compte ou le lien privé, avant le début prévu, si le lavage et le paiement n’ont pas eu lieu.|Use your account or private link before the scheduled time, before washing or payment.|Usa il tuo account o il link privato prima dell’orario previsto, del lavaggio e del pagamento.|من حسابك أو الرابط الخاص، قبل الموعد وقبل بدء الغسل أو الدفع.'],
 ['Où régler ?|Where do I pay?|Dove pago?|أين أدفع؟','Sur place à la station.|At the station.|In stazione.|في المحطة.']
 ].map(([a,b])=>`<details><summary>${row(a)} ${icon('ChevronDown')}</summary><p>${row(b)}</p></details>`).join('')}</div><p><bdi>${address}</bdi><br>${hours} · <bdi dir="ltr">${period}</bdi><br><bdi dir="ltr">+216 54 459 463</bdi></p><div class="actions"><button data-copy>${icon('MapPin')} ${t('Copier l’adresse','Copy address','Copia indirizzo','انسخ العنوان')}</button><button data-wa>WhatsApp</button></div>`)
 const privacy=section(8,'<p>'+t('Vos coordonnées et les informations du véhicule servent à gérer vos rendez-vous et votre compte. Gardez votre lien privé confidentiel. Pour toute correction, contactez la station.','We use contact and vehicle details to manage bookings and accounts. Keep your booking link private. Contact the station for corrections.','Usiamo i dati di contatto e del veicolo per gestire gli appuntamenti e il profilo. Non condividere il link privato. Contatta la stazione per le correzioni.','نستخدم بيانات الاتصال والسيارة لإدارة المواعيد والحساب. لا تشارك رابط الحجز الخاص بك. اتصل بالمحطة لتصحيح بياناتك.')+'</p>')
 const title=detail?name(detail):i===1?price:i?l[i]:t('Lavage auto vapeur à Hammamet','Steam car wash in Hammamet','Lavaggio auto a vapore a Hammamet','غسيل السيارات بالبخار في الحمامات')
 const detailBody=detail?`<div class="wrap detail"><h2>${money(detail.price)} · ${duration(detail.duration)}</h2><p>${[
 '', 'Une journée pour le soin de l’habitacle. Prévoyez de déposer votre voiture à l’ouverture.|Allow a full day for cabin care and arrive at opening.|Un giorno per gli interni, con arrivo all’apertura.|خصّص يوماً كاملاً للعناية بالمقصورة وسلّم السيارة عند الفتح.',
 'Un seul rendez-vous pour la carrosserie et l’habitacle.|Bodywork and cabin in one visit.|Esterni e interni in un solo appuntamento.|الهيكل والمقصورة في موعد واحد.',
 'Un soin ciblé pour le compartiment moteur.|Focused cleaning of the engine bay.|Pulizia mirata del vano motore.|تنظيف خاص بحجرة المحرك.',
 'Un nettoyage dédié au revêtement du plafond.|A wash focused on the cabin roof lining.|Pulizia del rivestimento del tetto.|تنظيف بطانة سقف السيارة.',
 'Un soin des surfaces textiles du plancher.|Care for the textile flooring.|Trattamento delle superfici tessili del pavimento.|عناية بسجاد أرضية السيارة.',
 'Le lavage de l’habitacle et de la carrosserie avec une finition à la cire.|Cabin and exterior cleaning with a wax finish.|Lavaggio interno ed esterno con finitura a cera.|تنظيف المقصورة والهيكل مع التشميع.'
 ].map(row)[detail.id]||''}</p><p>${tip}</p><div class="actions">${cta(detail)} ${link(1)}</div></div>`:''
 const blocks=[hero+catalogue+steam+gallery+history+loyalty+avis+contact,catalogue,steam,gallery,history,loyalty,avis,contact,privacy]
 const path=origin+href(route)
 const schema={'@context':'https://schema.org','@type':detail?'Service':'AutoWash',name:detail?name(detail):brand,areaServed:'Hammamet',...(detail?{provider:{'@type':'AutoWash',name:brand},offers:{'@type':'Offer',price:detail.price/1000,priceCurrency:'TND'}}:{telephone:'+21654459463',address:{'@type':'PostalAddress',addressLocality:'Hammamet',streetAddress:'Rue Taher Ben Fraj',addressCountry:'TN'}})}
 return `<!DOCTYPE html><html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}" data-theme="dark" data-view="1" data-route="${esc(route)}"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#050709">
 <title>${title} · ${brand}</title><meta name="description" content="${title} · ${esc(intro)}">
 ${i<9?`<link rel="canonical" href="${path}"><meta property="og:title" content="${title} · ${brand}"><meta property="og:image" content="${origin}/site/assets/portrait.webp">${Object.keys(languages).map(k=>`<link rel="alternate" hreflang="${k}" href="${path.replace('/'+lang+'/','/'+k+'/')}">`).join('')}<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`:''}
 <link rel="icon" href="/site/assets/seal.webp"><link rel="manifest" href="/manifest.webmanifest">
 <link rel="preload" as="font" type="font/woff2" href="/site/assets/${lang==='ar'?'arabic':'sora'}.woff2" crossorigin>
 <link rel="stylesheet" href="/site/tokens.css"><link rel="stylesheet" href="/site/layout.css"><link rel="stylesheet" href="/site/site.css">
 <script type="module" src="/site/main.js"></script></head><body>
 <a class="skip" href="#main">${t('Aller au contenu','Skip to content','Vai al contenuto','انتقل إلى المحتوى')}</a>
 <aside class="demo"><div class="wrap"><span>Hammamet · ${art}</span><span>Hammamet <bdi dir="ltr">${period}</bdi></span></div></aside>
 <header><div class="wrap"><a class="brand" aria-label="L’Expert Eco’Lav" href="${href()}"><img src="/site/assets/seal.webp" width="60" height="60" alt=""><bdi>${brand}</bdi></a>
 <nav class="desktop">${nav}</nav><div class="tools"><div class="desktop">${languagesMenu}</div><a class="desktop" href="${href('compte')}">${icon('UserRound')} ${l[10]}</a>
 ${cta(null,true)}<button class="mobile" data-menu aria-label="Menu">${icon('Menu')}</button></div></div></header>
 <template id="menu"><nav class="drawer">${nav}${link(10)}${languagesMenu}</nav></template>
 <main id="main">${i?`<div class="wrap heading"><h1>${title}</h1></div>`:''}${detailBody||blocks[i]||`<div id="flow" class="wrap" aria-busy="true"><progress></progress><noscript>JavaScript</noscript></div>`}</main>
 <footer><div class="wrap"><div><strong>${brand}</strong><br><bdi>${address}</bdi><br><bdi dir="ltr">+216 54 459 463</bdi></div>${i!==9?cta():''}
 <nav>${[1,7,8,11].map(link).join('')}</nav></div></footer>
 ${i<9?`<button class="wa" data-wa aria-label="WhatsApp">${icon('Phone')}</button>`:''}
 <dialog aria-labelledby="title"><div class="dialog-head"><strong>Eco’Lav</strong><button data-close aria-label="${t('Fermer','Close','Chiudi','أغلق')}">${icon('X')}</button></div><div id="content"></div></dialog>
 <div role="status" id="notice"></div></body></html>`
}
