import {$,lang,route,L,button as btn,field,submit,box,check,action,copy,wa,draft,notice,modal,close,screen,listen,download,go} from './main.js'
import {washDescription,esc,clock,shift,icon} from './shared.js'
import {searchBox,initSearch,badge,categoryLabel} from "./car-search.js"
import {categories,priced,categoryDenied,unavailable,lookup} from './vehicles.js'
const {t,row,href,labels:l,money,duration,date,name}=L
const labels=['Véhicule|Vehicle|Veicolo|السيارة','Prestations|Services|Servizi|الخدمات','Horaire|Time|Orario|الموعد','Coordonnées|Details|Contatti|البيانات','Vérification|Review|Riepilogo|المراجعة'].map(row)
const back=t('Retour','Back','Indietro','رجوع'),next=t('Continuer','Continue','Continua','متابعة'),confirmLabel=t('Confirmer','Confirm','Conferma','تأكيد')
const plate=t('Immatriculation','License plate','Targa','رقم اللوحة'),phone=t('Téléphone','Phone','Telefono','الهاتف')
const cars=['Citadine|City car|Utilitaria|سيارة صغيرة','Berline|Sedan|Berlina|سيدان','SUV|SUV|SUV|رياضية','4×4|4WD|4×4|دفع رباعي','Utilitaire|Van|Furgone|نفعية','Autre|Other|Altro|أخرى'].map(row)
const points=t('points potentiels','potential points','punti potenziali','نقطة محتملة')
let ctx,d,ref,r,move=false,days=[],q,seq=0
import {watchPhone,openAccount} from './account-choice.js'
let checkPhone
let filter=''
async function chooseVehicle(value,car){
 const match=lookup(value,ctx.settings)
 if(!match){filter='';await step(0);notice(t('Sélectionnez le modèle exact.','Select the exact model.','Seleziona il modello esatto.','اختر الطراز الصحيح.'));return}
 d={ids:d.ids,category:match.category,saved:!!car&&car.model===match.full,vehicle_model:match.full,vehicle_plate:car?.plate||'',owner:ctx.customer?.id}
 filter=''
 await step(1)
}
const denied=id=>unavailable(ctx.settings,d.vehicle_model,id,d.category)
const restriction=id=>categoryDenied(ctx.settings,d.category,id)?
 t('Indisponible pour cette catégorie','Unavailable for this category','Non disponibile per questa categoria','غير متاح لهذه الفئة'):lookup(d.vehicle_model,ctx.settings)?
 t('Indisponible pour ce modèle','Unavailable for this model','Non disponibile per questo modello','غير متاح لهذا الطراز'):
 t('Sélectionnez un modèle du catalogue','Select a listed model','Seleziona un modello dal catalogo','اختر طرازًا من القائمة')
const services=()=>priced(ctx.services,ctx.settings,d.category)
function picker(){return badge(lookup(d.vehicle_model,ctx.settings))+btn('step',t('Changer de véhicule','Change vehicle','Cambia veicolo','تغيير السيارة'),0)}
const selected=()=>services().filter(s=>d.ids.includes(s.id))
const save=()=>draft(d)
const lines=items=>items.map(i=>`<div class="row"><span>${name(i)}<small>${duration(i.duration)}</small></span><b>${money(i.price)}</b></div>`).join('')
const adjust=(discount,surcharge=0)=>`${discount?'<p>'+t('Remise','Discount','Sconto','تخفيض')+' − '+money(discount)+'</p>':''}${surcharge?'<p>+ '+money(surcharge)+'</p>':''}`
const at=x=>`${date(x.date,true)} · <bdi>${clock(x.start)} – ${clock(x.start+x.duration)}</bdi>`
const title=(step)=>`<nav class="tabs">${labels.map((v,i)=>i<step?btn('step',v,i):`<span class="${i===step?'good':''}" ${i===step?'aria-current="step"':''}>${i+1}. ${v}</span>`).join('')}</nav>`
function estimate(){
 const a=selected().filter(x=>!denied(x.id)),m=a.reduce((n,x)=>n+x.duration,0),p=a.reduce((n,x)=>n+x.price,0)
 const tooLong=m>ctx.settings.close-ctx.settings.open
 return `<div class="stack" role="status"><h2>${money(p)} · ${duration(m)}</h2><details><summary>${t('Détail du tarif','Price breakdown','Riepilogo prezzi','تفاصيل السعر')} ${icon('ChevronDown')}</summary>${lines(a)}<small>${Math.round(p*.0007)} ${points}</small></details>
 ${tooLong?`<p class="error">${t('Ces soins dépassent la journée. Séparez vos rendez-vous.','These services exceed one day. Book separately.','Durata eccessiva. Prenota separatamente.','تتجاوز المدّة يوم عمل. احجز موعدين منفصلين.')}</p>`:''}
 ${a.length&&!tooLong&&!d.ids.some(denied)?btn('step',next,2,true):''}
 ${a.length?`<div class="actions">${btn('clear',t('Effacer','Clear','Cancella','مسح'))}${btn('quote','WhatsApp')}</div>`:''}</div>`
}
async function step(n){
 d.step=n;save()
 if(n===0){
  const garage=(ctx.customer?.vehicles||[]).map((v,k)=>btn('saved',esc(v.model)+' · '+esc(v.plate),k)).join('')
  screen(title(n)+`<div class="split">${box(labels[0],`${garage}${filter?btn('car',categoryLabel(filter)+' ×',categories.indexOf(filter)):''}${searchBox(ctx.settings,'','vehicle_model',filter)}<small>${t('Filtrer par catégorie','Filter by category','Filtra per categoria','تصفية حسب الفئة')}</small><div class="cars">${cars.map((v,i)=>btn('car',`<img src="/site/assets/car-${categories[i].toLowerCase()}.svg" width="256" height="136" alt="">${v}`,i).replace('<button ','<button aria-pressed="'+(filter===categories[i])+'" ')).join('')}</div>`)}
  ${box(l[1],`${lines(selected())}<p>${t('Choisissez votre modèle. La catégorie et les tarifs sont calculés automatiquement.','Choose your model to see its category and rates.','Scegli il modello per vedere categoria e prezzi.','اختر الطراز لعرض الفئة والأسعار.')}</p>${!ctx.customer?`<a href="${href('compte')}">${l[10]}</a>`:''}`)}</div>`)
 }else if(n===1){
  d.ids=d.ids.filter(id=>!categoryDenied(ctx.settings,d.category,id))
  save()
  if(lookup(d.vehicle_model,ctx.settings)){
   d.ids=d.ids.filter(id=>!denied(id));save()
  }
  screen(title(n)+`<div class="split">${box(l[1]+(d.category?` · ${categoryLabel(d.category)}`:""),`${picker()}<div>${services().map(s=>`<label class="check wash-row"><input type="checkbox" data-id="${s.id}" ${denied(s.id)?'disabled':''} ${d.ids.includes(s.id)&&!denied(s.id)?'checked':''}><span>${name(s)}<small>${denied(s.id)?restriction(s.id):duration(s.duration)}</small></span><b>${money(s.price)}</b><small class="wash-copy">${esc(washDescription(s.id,t))}</small></label>`).join('')}</div>`)}<aside class="panel" id="bill">${estimate()}</aside></div>`)
 }else if(n===2)await calendar(d.date>=ctx.now.date?d.date:ctx.now.date)
 else if(n===3){
  const c=ctx.customer
  screen(title(n)+`<div class="split">${box(labels[3],`<form id="details" class="stack">
  ${c?`<b>${esc(c.name)}</b>`:`<a href="${href('compte')}">${t('Connexion ou inscription','Sign in or register','Accedi o registrati','الدخول أو التسجيل')}</a>${field(t('Nom et prénom','Full name','Nome e cognome','الاسم الكامل'),'name','text',d.name,true,'maxlength="100" autocomplete="name"')}${field(phone,'phone','tel',d.phone,true,'autocomplete="tel" maxlength="24"')}<div data-account-choice></div>`}
  ${badge(lookup(d.vehicle_model,ctx.settings))}
  ${field(plate,'vehicle_plate','text',d.vehicle_plate,!!c,'maxlength="60"')}
  ${submit(next)}</form>`)}${box(labels[2],`<p>${at({...d,duration:q.duration})}</p>${lines(selected())}`)}</div>`)
 }else if(n===4){
  const fresh=await action('quote',{ids:d.ids,date:d.date,category:d.category,vehicle_model:d.vehicle_model})
  const changed=d.revision&&d.revision!==fresh.revision
  q=fresh;d.category=q.category;d.revision=q.revision;d.key||=crypto.randomUUID();save()
  screen(title(n)+`<div class="split">${box(labels[4],`${changed?'<p class="error">'+t('Tarif mis à jour','Updated quote','Tariffa aggiornata','تم تحديث السعر')+'</p>':''}<b>${at({...d,duration:q.duration})}</b><p>${esc([d.category,d.vehicle_model,d.vehicle_plate,d.name,d.phone].filter(Boolean).join(' · '))}</p>${lines(q.lines)}${adjust(q.discount)}`)}
  ${box(money(q.total)+' · '+duration(q.duration),`<p>${t('Paiement sur place. Un supplément est possible après examen du véhicule.','Pay at the station. A surcharge may apply after inspection.','Pagamento in sede. Possibile supplemento dopo la verifica.','الدفع في المحطة. قد تُضاف تكلفة بعد المعاينة.')}</p><small>${Math.round(q.total*.0007)} ${points}</small><b>${ctx.settings.methods.join(' · ')}</b>
   ${btn('confirm',t('Confirmer la réservation','Confirm booking','Conferma prenotazione','تأكيد الحجز'),'',true)}${btn('step',back,3)}`)}</div>`)
 }
}
async function calendar(from,first=false){
 const request=++seq
 const result=await action('times',{...(move?ref:{ids:d.ids,category:d.category,vehicle_model:d.vehicle_model}),date:from,first})
 if(request!==seq)return
 days=result.days;q=result.quote
 if(first){
   const day=days.find(x=>x.slots.length)
   if(!day)return notice(t('Aucune place sur 90 jours','No openings in 90 days','Nessun posto nei prossimi 90 giorni','لا موعد خلال 90 يوماً'))
   await calendar(day.date)
   return
 }
 screen((move?btn('return',back):title(2))+`<section class="stack panel"><h2>${labels[2]} · Hammamet</h2><div class="actions">
 ${field(t('Date','Date','Data','التاريخ'),'day','date',from,true,'min="'+ctx.now.date+'"')}
 ${btn('first',t('Premier jour disponible','First available day','Primo giorno libero','أول يوم متاح'))}
 ${btn('week',t('Semaine suivante','Next week','Settimana seguente','الأسبوع التالي'),shift(from,7))}</div>
 <div class="tiles">${days.map((x,i)=>`<button data-do="day" data-key="${i}" class="tile">${date(x.date)}<small>${x.closed?t('Fermé','Closed','Chiuso','مغلق'):x.slots.length?'':t('Complet','Full','Completo','مكتمل')}</small></button>`).join('')}</div>
 <div id="times" class="stack"></div></section>`)
 dayAt(0)
}
function dayAt(n){
 const day=days[n];d.date=day.date;delete d.start
 if(!move)save()
 document.querySelectorAll('[data-do="day"]').forEach((el,i)=>el.setAttribute('aria-pressed',i===n?'true':'false'))
 const times=day.slots.map(s=>btn('time',clock(s.start),s.start)).join('')

 $('#times').innerHTML=`<h3>${date(d.date,true)} · ${money(day.total)} · ${duration(q.duration)}</h3>
 <div class="tiles">${times}</div>
 ${!day.slots.length?`<p>${t('Aucun horaire disponible','No openings','Nessun orario disponibile','لا مواعيد متاحة')}</p>`:''}
 ${!move&&!day.closed&&ctx.customer?.vehicles.length?btn('wait',l[13]):''}`
}
async function visit(){
 move=false
 r=await action('booking',ref)
 const done=r.status==='cancelled'
 const guest=ref.secret?`<p>${t('Conservez votre lien privé pour gérer la réservation.','Save the private link to manage your booking.','Conserva il link privato per la gestione.','احتفظ بالرابط الخاص لإدارة حجزك.')}</p>${btn('private',t('Copier le lien privé','Copy private link','Copia link privato','نسخ الرابط الخاص'))}`:''
 screen(`<div class="split">${box('#'+r.id+' · '+(done?t('Annulé','Cancelled','Annullata','ملغى'):r.wash_finished_at?t('Prêt','Ready','Pronto','جاهزة'):r.wash_started_at?t('En cours','In progress','In corso','قيد الغسيل'):t('Confirmé','Confirmed','Confermata','مؤكد')),`<b>${at(r)}</b><p>${esc(r.vehicle)}</p>${lines(r.items)}${adjust(r.discount_amount,r.surcharge_amount)}<h3>${money(r.total)}</h3>
 <div class="actions">${r.changeable?btn('move',t('Déplacer','Reschedule','Sposta','تغيير الموعد'))+btn('cancel',t('Annuler','Cancel','Annulla','إلغاء')):''}${btn('repeat',t('Réserver à nouveau','Book again','Prenota di nuovo','حجز جديد'))}</div>
 ${r.wash_finished_at?btn('review',l[6]):''}${guest}`)}
 ${box(t('Mes documents','Documents','Documenti','وثائقي'),`<div id="qr"></div>${btn('pdf','PDF · '+l[12],'booking')}
 ${r.paid_at?btn('pdf','PDF · '+t('Reçu','Receipt','Ricevuta','وصل الدفع'),'receipt')+btn('pdf','PDF · '+t('Facture','Invoice','Fattura','فاتورة'),'invoice'):''}
 ${btn('help','WhatsApp')}<a href="${href('compte')}">${l[10]}</a>`)}</div>`)
 if(!done&&!r.wash_started_at&&!r.arrived&&(r.date>ctx.now.date||r.date===ctx.now.date&&r.start+r.duration>ctx.now.minute)){
   const code=await action('code',{...ref,kind:'visit'})
   if($('#qr'))$('#qr').innerHTML=`<img alt="QR · #${r.id}" class="qr" src="${code.src}"><small>${t('À présenter à l’arrivée','Show on arrival','Mostra all’arrivo','أظهره عند الوصول')} · #${r.id}</small>${btn('copycode','QR · '+t('Copier','Copy','Copia','نسخ'),code.code)}`
 }
}
async function click(op,key){
 if(op==='existing-login'||op==='existing-reset')return openAccount(op,d.phone)
 if(op==='step'){delete d.key;await step(+key)}
 if(['car','saved'].includes(op)){
   const car=op==='saved'?ctx.customer.vehicles[+key]:null
   if(car)return chooseVehicle(car.model,car)
   filter=filter===categories[key]?'':categories[key]
   await step(0)
   const search=$('.car-search [role=combobox]')
   search.focus();search.click()
 }
 if(op==='clear'){d.ids=[];await step(1)}
 if(op==='quote')await wa(selected().map(x=>x.name).join(' + '))
 if(op==='day')dayAt(+key)
 if(op==='week')await calendar(key)
 if(op==='first')await calendar(ctx.now.date,true)
 if(op==='time'){
   d.start=+key
   if(move){
    const total=days.find(x=>x.date===d.date).total
    modal(labels[2],`<p>${at({...d,duration:r.duration})} · ${money(total)}</p>${btn('doMove',confirmLabel,total,true)}`)
   }else {delete d.key;delete d.revision;await step(3)}
 }
 if(op==='confirm'){
   if(!draft().key){location.reload();return}
   try{
    const result=await action('submit',{...d,uid:ctx.customer?.id||null,language:lang,confirm:true})
    draft(null);go(result.id,result.secret)
   }catch(e){
    if(e.reason==='quote'){delete d.key;await step(4)}
    if(e.reason==='slot')await step(2)
    if(e.reason==='plate')await step(3)
    throw e
   }
 }
 if(op==='wait'){
   modal(l[13],`<form id="wait" class="stack"><p>${date(d.date,true)}</p>${field(labels[2],'start','time',clock(ctx.settings.open))}
   <label>${labels[0]}<select name="plate">${ctx.customer.vehicles.map(v=>`<option value="${esc(v.plate)}">${esc(v.model+' · '+v.plate)}</option>`).join('')}</select></label>${submit(confirmLabel)}</form>`)
 }
 if(op==='private')await copy(location.href)
 if(op==='copycode')await copy(key)
 if(op==='help')await wa(t('Je souhaite modifier ou annuler ma réservation','Please help me move or cancel booking','Vorrei spostare o annullare la prenotazione','أريد تعديل أو إلغاء الحجز')+' #'+r.id+' · '+at(r).replace(/<[^>]*>/g,''))
 if(op==='pdf'){
  if(key==='invoice'&&!r.invoice)modal(t('Facturation','Billing','Fatturazione','بيانات الفوترة'),`<form class="stack" id="invoice">${field(t('Nom et adresse fictifs','Fictional name and address','Nome e indirizzo fittizi','اسم وعنوان وهميان'),'billing')}${submit('PDF')}</form>`)
  else await download(key,r.id,ref.secret)
 }
 if(op==='repeat'){
   draft({ids:r.items.map(s=>s.id),step:0,vehicle_model:r.vehicle_model,vehicle_plate:r.vehicle_plate})
   location.assign(href('reserver'))
 }
 if(op==='move'){move=true;await calendar(ctx.now.date)}
 if(op==='return')await visit()
 if(op==='cancel')modal(t('Annuler la réservation ?','Cancel booking?','Annullare la prenotazione?','إلغاء الحجز؟'),`<p>${at(r)}</p>${btn('doCancel',confirmLabel,'',true)}`)
 if(op==='doCancel'||op==='doMove'){
  await action(op==='doMove'?'move':'cancel',{...ref,old:r.date+'/'+r.start,confirm:true,date:d.date,start:d.start,total:+key})
  close();await visit()
 }
 if(op==='review')modal(l[6],`<form id="review" class="stack">${field(t('Note sur 5','Score out of 5','Voto su 5','التقييم من 5'),'rating','number',r.review?.rating||'',true,'min="1" max="5"')}
 <label>${l[6]}<textarea name="body" maxlength="500">${esc(r.review?.body)}</textarea></label>
 ${check(t('Autoriser la publication avec mes initiales','Allow publication with my initials','Autorizzo la pubblicazione con le mie iniziali','أوافق على النشر بالأحرف الأولى لاسمي'),'consent',r.review?.consent)}
 ${field(t('Initiales','Initials','Iniziali','الأحرف الأولى'),'initials','text',r.review?.initials,false,'maxlength="3"') }${submit(confirmLabel)}</form>`)
}
async function form(id,b){
 if(id==='details'){
   if(!ctx.customer&&!/\p{L}/u.test(b.name.trim()))throw Error(t('Nom obligatoire','Name required','Nome obbligatorio','الاسم مطلوب'))
   if(!ctx.customer&&!/^(?:\d{8}|(?:\+|00)[1-9]\d{7,14}|216\d{8})$/.test(b.phone.replace(/[\s().-]/g,'')))throw Error(phone)
   if(b.vehicle_plate!==d.vehicle_plate)d.saved=false
   Object.assign(d,b);delete d.key;save()
   if(!ctx.customer&&await checkPhone($('#details [name=phone]'))){$('[data-account-choice]').scrollIntoView({block:'center'});return}
   await step(4)
 }
 if(id==='wait'){
  const [h,m]=b.start.split(':').map(Number)
  await action('wait',{...b,start:h*60+m,date:d.date,ids:d.ids});draft(null);location.assign(href('compte')+'#offers')
 }
 if(id==='review'){await action('review',{...ref,...b,consent:!!b.consent});close();await visit();notice(t('Avis enregistré','Feedback saved','Recensione salvata','تم حفظ رأيك'))}
 if(id==='invoice'){await download('invoice',r.id,ref.secret,b.billing);close();await visit()}
}
export async function init(c){
 ctx=c;d=draft()
 checkPhone=watchPhone(form=>{
   if(form.id==='details'&&!ctx.customer){Object.assign(d,Object.fromEntries(new FormData(form)));delete d.key;save()}
 })
 if(ctx.customer){delete d.name;delete d.phone}
 initSearch(()=>ctx.settings)
 listen(click,form)
 document.addEventListener('change',e=>{
  if(e.target.closest('.car-search')&&e.target.name==='vehicle_model'){chooseVehicle(e.target.value).catch(err=>notice(err.message));return}
  if(e.target.name==='day'&&e.target.value)calendar(e.target.value).catch(err=>notice(err.message))
  if(!e.target.dataset.id)return
  d.ids=Array.from(document.querySelectorAll('[data-id]:checked'),x=>+x.dataset.id)
  delete d.key;delete d.revision
  save();$('#bill').innerHTML=estimate()
 })
 if(route==='attente')return location.replace(href('compte')+'#offers')
 if(route==='suivi'){
   const [id,secret]=location.hash.slice(1).split('.')
   ref=id?{id:+id,secret}:JSON.parse(sessionStorage.getItem('visit')||'{}')
   if(!ref.id||(!ref.secret&&!c.customer)){sessionStorage.setItem('returnVisit',String(ref.id||''));return location.replace(href('compte'))}
   d={};return visit()
 }
 if(d.owner&&ctx.customer?.id!==d.owner)d={step:0,ids:d.ids}
 if(!d.ids.every(id=>ctx.services.some(s=>s.id===id)))d={step:1,ids:[]}
 const car=lookup(d.vehicle_model,ctx.settings)
 if(car){d.category=car.category;d.vehicle_model=car.full}
 else d.step=0
 if(d.step>1&&d.ids.some(denied))d.step=1
 if(d.step>=3){
  try{
   const fresh=await action('times',{date:d.date,ids:d.ids,category:d.category,vehicle_model:d.vehicle_model})
   q=fresh.quote
   if(!fresh.days[0].slots.some(x=>x.start===d.start))d.step=2
   if(d.step===4&&!ctx.customer&&(!d.name||!d.phone))d.step=3
   if(d.step===4&&ctx.customer&&(!d.vehicle_plate||!d.vehicle_model))d.step=3
  }catch{d.step=1}
 }
 await step(d.step)
}
