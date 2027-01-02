import {icons} from './assets/icons.js'
export const languages={fr:'Français',en:'English',it:'Italiano',ar:'العربية'}
export const brand='L’Expert Eco’Lav'
export const paths=['','prestations','vapeur','galerie','histoire','fidelite','avis','contact','confidentialite','reserver','compte','administration','suivi','attente']
export const slugs=['','renovation-interieure','interieur-exterieur','lavage-moteur','nettoyage-plafonnier','nettoyage-moquette','interieur-exterieur-cire']
export const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
export const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[name].map(([tag,a])=>`<${tag} ${Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')}/>`).join('')}</svg>`
export const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
export const shift=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+864e5*n).toISOString().slice(0,10)
export function locale(lang){
 const t=(fr,en,it,ar)=>({fr,en,it,ar})[lang]||fr
 const row=s=>t(...s.split('|'))
 const href=(path='')=>'/'+lang+'/'+(path?path+'/':'')
 const money=m=>new Intl.NumberFormat(lang,{minimumFractionDigits:m%1000?2:0,maximumFractionDigits:3}).format(m/1000)+' TND'
 const duration=m=>[m>=60?Math.floor(m/60)+t(' h',' h',' h',' س'):'',m%60?m%60+t(' min',' min',' min',' دق'):''].filter(Boolean).join(' ')||'0 min'
 const date=(d,long=false)=>new Intl.DateTimeFormat(lang,{weekday:'short',day:'numeric',month:'short',year:long?'numeric':undefined,timeZone:'Africa/Tunis'}).format(new Date(d+'T12:00:00Z'))
 // The catalogue and forms interpolate HTML. Structured data needs plain text.
 const serviceName=s=>{
  const fr=s.name.replace('des sieges','des sièges')
  if(s.id===10&&/^sp[ée]cial$/i.test(fr.trim()))
   return t('Formule spéciale','Special wash',s.name_it&&!/^sp[ée]cial$/i.test(s.name_it)?s.name_it:'Lavaggio speciale','غسيل خاص')
  return t(fr,[null,'Interior restoration','Interior & exterior','Engine cleaning','Headliner cleaning','Carpet cleaning','Interior & exterior with wax','Seat cleaning','Exterior wash',null,null,'Interior plastic restoration','Interior wash'][s.id],s.name_it||[null,'Ripristino interni','Interni ed esterni','Lavaggio motore','Pulizia cielo','Pulizia moquette','Interni ed esterni con cera','Pulizia sedili','Lavaggio esterni',null,null,'Rinnovo plastiche interne','Lavaggio interni'][s.id],[null,'تجديد المقصورة','غسيل داخلي وخارجي','تنظيف المحرك','تنظيف بطانة السقف','تنظيف السجاد','غسيل داخلي وخارجي مع التشميع','تنظيف المقاعد','غسيل خارجي',null,null,'تجديد البلاستيك الداخلي','غسيل داخلي'][s.id])
 }
 const name=s=>esc(serviceName(s))
 const labels=['Accueil|Home|Home|الرئيسية','Prestations|Services|Servizi|الخدمات','Le lavage vapeur|Steam cleaning|Lavaggio a vapore|الغسيل بالبخار','Galerie|Gallery|Galleria|الصور','Notre histoire|Our story|La nostra storia|قصتنا','Fidélité|Rewards|Fedeltà|الوفاء','Avis|Reviews|Recensioni|الآراء','Contact|Contact|Contatti|اتصل بنا','Confidentialité|Privacy|Privacy|الخصوصية','Réserver|Book|Prenota|احجز','Compte|Account|Account|حسابي','Administration|Administration|Amministrazione|الإدارة','Ma réservation|My booking|La mia prenotazione|حجزي','Liste d’attente|Waiting list|Lista d’attesa|قائمة الانتظار'].map(row)
 const demo=t('Démo locale','Local demo','Demo locale','نسخة تجريبية محلية')
 return {t,row,href,money,duration,date,name,serviceName,labels,demo}
}

const descriptions={
  "1": [
    "Nettoyage complet et en profondeur de tout l’habitacle (detailing intérieur). Inclut le shampouinage, l’injection-extraction et le nettoyage à la vapeur des sièges, des tapis, de la moquette et du coffre, le nettoyage délicat du plafonnier, la désinfection à la vapeur des conduits d’aération, le décrassage et la rénovation de tous les plastiques et cuirs, ainsi que le séchage complet du véhicule.",
    "Full interior detailing. We shampoo, spray-extract and steam-clean the seats, mats, carpets and boot, gently clean the headliner and steam-disinfect the air ducts. We deep-clean and restore all plastic and leather surfaces, then thoroughly dry the vehicle.",
    "Pulizia approfondita di tutto l’abitacolo (detailing interno). Lavaggio con shampoo, iniezione-estrazione e vapore di sedili, tappetini, moquette e bagagliaio. Pulizia delicata del cielo, disinfezione a vapore dei condotti di aerazione, pulizia e rinnovo di plastiche e pelle, con asciugatura completa del veicolo.",
    "تنظيف عميق وشامل للمقصورة. نغسل المقاعد والدواسات والسجاد وصندوق الأمتعة بالشامبو والحقن والشفط والبخار، وننظف بطانة السقف برفق ونعقّم قنوات التهوية بالبخار. ننظف جميع الأسطح البلاستيكية والجلدية ونجددها، ثم نجفف السيارة بالكامل."
  ],
  "2": [
    "Lavage complet standard d’entretien courant. Combine le lavage de la carrosserie, des jantes et des vitres extérieures avec l’aspiration de l’habitacle, le dépoussiérage du tableau de bord et le nettoyage des vitres intérieures.",
    "A full routine wash. We wash the bodywork, rims and exterior glass, vacuum the cabin, dust the dashboard and clean the windows inside.",
    "Lavaggio completo di manutenzione ordinaria. Laviamo carrozzeria, cerchi e vetri esterni, aspiriamo l’abitacolo, spolveriamo il cruscotto e puliamo i vetri interni.",
    "غسيل كامل للعناية الدورية. نغسل الهيكل والجنوط والزجاج من الخارج، ونشفط الأوساخ من المقصورة ونزيل الغبار عن لوحة القيادة وننظف الزجاج من الداخل."
  ],
  "3": [
    "Nettoyage et dégraissage du compartiment moteur. Protection des composants électroniques sensibles, application d’un dégraissant spécifique, rinçage maîtrisé, séchage et soin protecteur sur les durites et plastiques.",
    "Engine bay cleaning and degreasing. We protect sensitive electronic components, apply a dedicated degreaser, rinse carefully and dry the area, then treat the hoses and plastics with a protective dressing.",
    "Pulizia e sgrassaggio del vano motore. Proteggiamo i componenti elettronici sensibili, applichiamo uno sgrassatore specifico, risciacquiamo con cura e asciughiamo. Completiamo con un trattamento protettivo per tubi e plastiche.",
    "تنظيف حجرة المحرك وإزالة الشحوم. نحمي المكونات الإلكترونية الحساسة ونستخدم مزيلاً مخصصًا للشحوم، ثم نشطف بعناية ونجفف ونضع طبقة واقية على الخراطيم والأسطح البلاستيكية."
  ],
  "4": [
    "Détachage et nettoyage du ciel de toit. Traitement manuel délicat avec un produit spécifique pour éliminer les taches (nicotine, traces de doigts, poussière) sans décoller le tissu.",
    "Headliner cleaning and stain removal. We gently work by hand with a specialist cleaner to remove nicotine stains, fingerprints and dust without loosening the fabric.",
    "Pulizia e smacchiatura del cielo dell’auto. Un trattamento manuale delicato con un prodotto specifico elimina macchie di nicotina, impronte e polvere senza staccare il tessuto.",
    "تنظيف بطانة السقف وإزالة البقع. نعالج القماش يدويًا وبرفق بمنتج مخصص لإزالة بقع النيكوتين وآثار الأصابع والغبار دون فصل القماش عن السقف."
  ],
  "5": [
    "Lavage en profondeur du revêtement de sol de la voiture. Aspiration poussée, brossage avec un nettoyant textile et passage de l’injecteur-extracteur (shampouineuse) pour retirer la boue, le sable et les taches incrustées, suivis d’un temps de séchage.",
    "Deep cleaning for the car’s fitted carpets. We vacuum thoroughly, brush in a textile cleaner and use a spray extractor to remove mud, sand and ground-in stains, then allow time for drying.",
    "Lavaggio approfondito della moquette dell’auto. Aspiriamo con cura, spazzoliamo con un detergente per tessuti e usiamo l’iniezione-estrazione per rimuovere fango, sabbia e macchie ostinate. Segue l’asciugatura.",
    "غسل عميق لسجاد أرضية السيارة. نشفط الأوساخ جيدًا ونفرك السجاد بفرشاة ومنظف للأقمشة، ثم نستخدم جهاز الحقن والشفط لإزالة الطين والرمال والبقع العالقة ونترك السجاد ليجف."
  ],
  "6": [
    "Lavage complet amélioré avec protection brillante. Comprend toutes les étapes du lavage « Intérieur / extérieur » classique, complétées par l’application d’une cire lustrante ou hydrophobe sur la carrosserie pour raviver la brillance et protéger la peinture.",
    "A full wash with a protective shine. Includes every step of the standard interior and exterior wash, followed by a gloss-enhancing or water-repellent wax to restore shine and protect the paintwork.",
    "Lavaggio completo con finitura protettiva brillante. Include tutte le fasi del lavaggio classico di interni ed esterni, seguite dall’applicazione di una cera lucidante o idrorepellente per ravvivare la brillantezza e proteggere la vernice.",
    "غسيل كامل مع حماية ولمعان. يشمل جميع مراحل الغسيل الداخلي والخارجي العادي، ثم نضع شمعًا ملمعًا أو طاردًا للماء على الهيكل لاستعادة اللمعان وحماية الطلاء."
  ],
  "7": [
    "Nettoyage intégral des assises et dossiers avant et arrière. Shampouinage par injection-extraction et vapeur pour les tissus afin d’éliminer les taches, les acariens et les odeurs, ou nettoyage doux et soin nourrissant pour le cuir. Temps de séchage inclus.",
    "Complete cleaning of front and rear seat cushions and backrests. For fabric, we use spray extraction with shampoo and steam cleaning to remove stains, dust mites and odours. For leather, we use a gentle cleaner and conditioner. Drying time is included.",
    "Pulizia completa delle sedute e degli schienali anteriori e posteriori. Per i tessuti usiamo shampoo a iniezione-estrazione e vapore per eliminare macchie, acari e odori. Per la pelle utilizziamo un detergente delicato e un trattamento nutriente. Asciugatura inclusa.",
    "تنظيف كامل لقواعد المقاعد الأمامية والخلفية ومساند الظهر. نغسل الأقمشة بالشامبو بتقنية الحقن والشفط ونستخدم البخار لإزالة البقع والعث والروائح. أما الجلد فننظفه برفق ونغذيه بمنتج مخصص. يشمل وقت التجفيف."
  ],
  "8": [
    "Nettoyage uniquement de l’extérieur du véhicule. Lavage de la carrosserie au shampoing moussant pour voiture, nettoyage des jantes et des passages de roues, rinçage et séchage à la microfibre.",
    "Exterior only. We wash the bodywork with foaming car shampoo, clean the rims and wheel arches, rinse and dry with microfibre towels.",
    "Solo esterni. Lavaggio della carrozzeria con shampoo schiumogeno per auto, pulizia di cerchi e passaruota, risciacquo e asciugatura con panni in microfibra.",
    "غسيل خارجي فقط. نغسل الهيكل بشامبو رغوي للسيارات وننظف الجنوط وأقواس العجلات، ثم نشطف ونجفف بمناشف من الألياف الدقيقة."
  ],
  "10": [
    "Appelez la station de Hammamet avant de réserver la formule spéciale. Indiquez votre modèle et les zones à nettoyer pour confirmer les soins inclus et le tarif.",
    "Call our Hammamet car wash before booking the special wash. Tell us your car model and which areas need cleaning so we can confirm what’s included and the price.",
    "Chiamaci a Hammamet prima di prenotare il lavaggio speciale. Indicaci il modello e le parti da pulire per confermare i trattamenti inclusi e il prezzo.",
    "اتصل بمحطتنا في الحمامات قبل حجز الغسيل الخاص. أخبرنا بطراز سيارتك والأجزاء التي تريد تنظيفها لتأكيد ما تشملُه الخدمة والسعر."
  ],
  "11": [
    "Décrassage et remise à neuf des surfaces plastiques et vinyles. Nettoyage en profondeur du tableau de bord, des panneaux de portes, de la console centrale et des seuils de portes, suivi d’un soin rénovateur anti-UV et antistatique.",
    "Deep cleaning and restoration of plastic and vinyl surfaces. We clean the dashboard, door panels, centre console and door sills, then apply an antistatic restorative treatment with UV protection.",
    "Pulizia e rinnovo delle superfici in plastica e vinile. Puliamo a fondo cruscotto, pannelli delle portiere, console centrale e battitacco, poi applichiamo un trattamento ravvivante antistatico con protezione UV.",
    "تنظيف وتجديد أسطح البلاستيك والفينيل. ننظف لوحة القيادة وألواح الأبواب والكونسول الوسطي وعتبات الأبواب بعمق، ثم نضع مستحضرًا مجددًا يحمي من الأشعة فوق البنفسجية ويقاوم الكهرباء الساكنة."
  ],
  "12": [
    "Entretien rapide de l’habitacle uniquement. Aspiration des tapis, des sièges et du coffre, dépoussiérage des plastiques et nettoyage des vitres intérieures.",
    "A quick interior-only clean. We vacuum the mats, seats and boot, dust plastic surfaces and clean the inside of the windows.",
    "Pulizia rapida dei soli interni. Aspiriamo tappetini, sedili e bagagliaio, spolveriamo le plastiche e puliamo i vetri interni.",
    "تنظيف سريع للمقصورة فقط. نشفط الأوساخ من الدواسات والمقاعد وصندوق الأمتعة، ونزيل الغبار عن الأسطح البلاستيكية وننظف الزجاج من الداخل."
  ]
}
export const washDescription=(id,t)=>descriptions[id]?t(...descriptions[id]):''
