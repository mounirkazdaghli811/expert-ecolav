import {$,lang,L,button as btn,field,submit,box,check,action,api,draft,notice,modal,close,screen,listen,go,logout,copy} from './main.js'
import {esc,clock,shift,languages} from './shared.js'
import {initSearch,searchBox} from './car-search.js'
import {rewards} from '../loyalty-rules.js'
const {t,row,href,labels:l,money,duration,date,name}=L
const phone=t('Téléphone tunisien','Tunisian phone','Telefono tunisino','رقم هاتف تونسي'),password=t('Mot de passe','Password','Password','كلمة المرور'),login=t('Connexion','Sign in','Accedi','دخول'),signup=t('Créer un compte','Register','Registrati','إنشاء حساب'),vehicle=t('Modèle','Model','Modello','الطراز'),plate=t('Immatriculation','Plate','Targa','رقم اللوحة'),save=t('Enregistrer','Save','Salva','حفظ'),confirm=t('Confirmer','Confirm','Conferma','تأكيد')
const tabs={home:t('Aperçu','Overview','Riepilogo','نظرة عامة'),history:t('Réservations','Bookings','Prenotazioni','الحجوزات'),garage:t('Garage','Garage','Garage','السيارات'),points:l[5],offers:l[13],inbox:t('Messages','Inbox','Messaggi','الرسائل'),profile:t('Profil','Profile','Profilo','الملف الشخصي')}
const text={points:t('Points crédités','Points added','Punti accreditati','تمت إضافة النقاط'),reward:t('Bon créé','Voucher issued','Buono emesso','تم إصدار قسيمة'),fulfilled:t('Bon utilisé','Voucher used','Buono utilizzato','تم استعمال القسيمة'),booking:l[12],cancel:t('Annulation','Cancelled','Annullata','إلغاء'),move:t('Horaire modifié','Time changed','Orario aggiornato','تغيير الموعد'),arrival:t('Arrivée','Arrival','Arrivo','الوصول'),start:t('Lavage en cours','Washing','Lavaggio in corso','جاري الغسيل'),finish:t('Véhicule prêt','Ready','Veicolo pronto','السيارة جاهزة'),remaining:t('Durée ajustée','Time updated','Durata aggiornata','تعديل الوقت'),paid:t('Paiement enregistré','Paid','Pagato','تم الدفع'),offer:l[13],review:l[6],wash:t('Prochain lavage','Next wash','Prossimo lavaggio','الغسيل القادم'),maintenance:t('Entretien','Maintenance','Manutenzione','الصيانة'),approved:t('Compte validé','Account approved','Account approvato','تم تفعيل الحساب'),upcoming:t('Rendez-vous à venir','Upcoming appointment','Prossimo appuntamento','موعد قريب'),pickup:t('Départ vers la station','Leave for the station','Parti per la stazione','انطلق إلى المحطة'),promo:t('Promotion','Offer','Promozione','عرض')}
const back=t('Retour','Back','Indietro','رجوع')
import {forgot,recovery,watchPhone} from './account-choice.js'
let ctx,me,account,timer,checkPhone,entered=''
const form=(id,html,label=save)=>`<form class="stack" id="${id}">${html}${submit(label)}</form>`
const veh=(v={})=>searchBox(ctx.settings,v.model)+field(plate,'vehicle_plate','text',v.plate)
const personal=(u={})=>field(t('Prénom','First name','Nome','الاسم'),'first_name','text',u.first_name)+field(t('Nom','Last name','Cognome','اللقب'),'last_name','text',u.last_name)+field(t('Adresse','Address','Indirizzo','العنوان'),'address','text',u.address,false)
const number=()=>field(phone,'phone','tel',me?.phone||entered,true,'autocomplete="username"')
const pass=()=>field(password+' · 10–128','password','password','',true,'autocomplete="new-password" minlength="10" maxlength="128"')
const resume=()=>draft().ids.length?`<a href="${href('reserver')}" class="main">${t('Reprendre la réservation','Resume booking','Riprendi prenotazione','متابعة الحجز')}</a>`:''
function auth(register=false,pending=false){
 const body=register?form('register',number()+'<div data-account-choice></div>'+personal()+veh()+pass(),signup):form('login',number()+field(password,'password','password','',true,'autocomplete="current-password"')+check(t('Rester connecté 7 jours','Remember me for 7 days','Resta connesso 7 giorni','تذكّرني لمدة 7 أيام'),'rememberDevice'),login)
 screen(`<div class="split">${box(register?signup:login,body+(register?'':btn("forgot",forgot)))}${box(pending?t('Demande envoyée','Request submitted','Richiesta inviata','أُرسل الطلب'):l[10],`<p>${t('Validation en station sous 48 h. En attendant, vous pouvez réserver comme invité. Pour récupérer un compte, contactez la station.','Approval requires a staff check within 48 hours. Book as a guest meanwhile. Contact the station for account recovery.','Approvazione in stazione entro 48 ore. Intanto prenota come ospite. Contatta la stazione per recuperare il conto.','يتم التثبت في المحطة خلال 48 ساعة. يمكنك الحجز كضيف في الأثناء. لاسترجاع حسابك اتصل بالمحطة.')}</p><bdi dir="ltr">+216 54 459 463</bdi>${resume()||'<a href="'+href('reserver')+'">'+l[9]+'</a>'}${btn(register?'signin':'signup',register?login:signup)}`)}</div>`)
}
function card(r){
 const status=r.status==='cancelled'?text.cancel:r.wash_finished_at?text.finish:r.wash_started_at?text.start:r.arrived?text.arrival:l[12]
 const eta=r.wash_started_at&&!r.wash_finished_at?r.wash_eta_at:!r.wash_started_at&&r.status==='confirmed'?r.date+'T'+clock(r.start)+':00+01:00':null
 return box('#'+r.id+' · '+status,`<b>${date(r.date,true)} · ${clock(r.start)} · ${money(r.total)}</b><p>${esc(r.vehicle)} · ${r.items.map(name).join(' + ')}</p>
 ${eta&&Date.parse(eta)>Date.now()?`<div><progress aria-label="Min" max="${r.duration}" value="${r.wash_started_at?Math.max(0,r.duration-(Date.parse(eta)-Date.now())/60000):0}"></progress> <span data-eta="${esc(eta)}"></span></div>`:''}
 <div class="actions">${btn('booking',t('Détails et documents','Details & documents','Dettagli e documenti','التفاصيل والوثائق'),r.id,true)}${btn('again',l[9],r.id)}
 ${r.wash_finished_at?btn('reminder',t('Rappel','Reminder','Promemoria','تذكير'),r.id):''}
 ${r.wash_started_at&&!r.wash_finished_at?btn('pickup','GPS · '+L.demo,r.id):''}</div>`)
}
const rewardName=id=>{
 const i=rewards.findIndex(r=>r.id===id)
 return t(rewards[i]?.fr,['Exterior wash','Vacuum','Car fragrance','20% off Premium'][i],rewards[i]?.it,['غسيل خارجي','تنظيف بالمكنسة','عطر سيارة','خصم 20٪ على Premium'][i])
}
function balance(){
 const a=account.rewards,n=a.balance,goal=n<100?100:n<250?250:null
 return box((n<100?'Bronze':n<250?t('Argent','Silver','Argento','فضي'):t('Or','Gold','Oro','ذهبي'))+' · '+n+' pts',`${goal?`<progress aria-label="${l[5]}" max="${goal}" value="${n}"></progress><small>${n} / ${goal}</small>`:''}
 ${btn('membership','QR · '+l[5])}<a href="${href('fidelite')}">${l[5]}</a>`)
}
function view(page){
 const {history,rewards:a,prefs,offers,reminders,messages}=account
 const upcoming=history.filter(r=>r.status==='confirmed'&&!r.wash_finished_at&&(r.wash_started_at||r.date>=ctx.now.date)).reverse().sort((a,b)=>Number(!!b.wash_started_at)-Number(!!a.wash_started_at))
 const empty='<p>'+t('Rien à afficher pour le moment.','Nothing here yet.','Nessun elemento.','لا توجد بيانات حالياً.')+'</p>'
 if(page==='home')return `<div class="split"><div class="stack"><h2>${t('Bonjour','Hello','Ciao','مرحباً')} ${esc(me.first_name||me.name)}</h2>${resume()}${offers.some(x=>x.state==='offered')?btn('tab',l[13],'offers',true):''}
 ${upcoming[0]?card(upcoming[0]):`<a class="main" href="${href('reserver')}">${l[9]}</a>`}</div>${balance()}</div>`
 if(page==='history')return history.map(card).join('')||empty
 if(page==='garage')return box(tabs.garage,me.vehicles.map((v,i)=>`<div class="actions"><b>${esc(v.model+' · '+v.plate)}</b>${btn('vehicle',t('Modifier','Edit','Modifica','تعديل'),i)}${btn('remove',t('Retirer','Remove','Rimuovi','حذف'),i)}</div>`).join('')+btn('vehicle',t('Ajouter un véhicule','Add vehicle','Aggiungi veicolo','إضافة سيارة'),'',true))
 if(page==='points')return `<div class="split"><div class="stack">${balance()}${box(l[5],rewards.map(r=>nButton(r)).join(''))}</div>${box(tabs.history+' · '+l[5],a.events.map(x=>`<div class="row"><span>${x.reward?rewardName(x.reward):'#'+x.reservation_id}<small>${date(x.created_at.slice(0,10),true)} ${x.fulfilled_at?'✓':''}</small></span><b>${x.points} pts</b></div>`).join('')||empty)}</div>`
 function nButton(r){return `<button data-do="redeem" data-key="${r.id}" ${a.balance<r.cost?'disabled':''}>${rewardName(r.id)} · ${r.cost} pts</button>`}
 if(page==='offers')return offers.map(w=>box(date(w.date,true)+' · '+clock(w.start),`<p>${esc(w.model)} · ${duration(w.duration)}</p>${w.state==='offered'?`<span data-eta="${new Date(w.until).toISOString()}"></span>${btn('accept',t('Voir l’offre','View offer','Vedi offerta','عرض الموعد'),w.id,true)}`:''}${btn('decline',t('Quitter la liste','Leave list','Esci dalla lista','مغادرة القائمة'),w.id)}`)).join('')||empty
 if(page==='inbox')return box(tabs.inbox,messages.map(m=>`<div class="row"><span>${text[m.kind]||esc(m.kind)}${m.kind==='upcoming'?' · '+esc(ctx.settings.message[lang]):''}<small>${date(m.created.slice(0,10),true)} · ${ctx.settings.channels.filter(k=>k==='inbox'||k==='push'&&prefs.push).join(' / ')}</small></span>${m.kind==='offer'?btn('tab',l[13],'offers'):m.ref?btn('booking','#'+m.ref,m.ref):''}</div>`).join('')||empty)+box(t('Rappels','Reminders','Promemoria','التذكيرات'),reminders.map(r=>`<div class="stack"><b>${text[r.kind]} · ${r.due} · ${esc(r.state)}</b><div class="actions">${['on','paused','off'].map((s,i)=>btn('update', [t('Reporter à demain','Snooze to tomorrow','Rinvia a domani','تأجيل للغد'),t('Pause','Pause','Pausa','تعليق'),t('Arrêter','Stop','Ferma','إيقاف')][i],r.kind+':'+s)).join('')}</div></div>`).join('')||empty)
 return `<div class="split">${box(tabs.profile,form('profile',personal(me)+number()+field(password+' ('+phone+')','current_password','password','',false)+`<label>${languages[lang]}<select name="lang">${Object.entries(languages).map(([k,v])=>`<option value="${k}" ${lang===k?'selected':''}>${v}</option>`).join('')}</select></label>`))}
 <div class="stack">${box(tabs.inbox,form('prefs',check(text.upcoming,'visits',prefs.visits!==false)+check('Push · '+L.demo,'push',prefs.push)+check(text.promo,'promos',prefs.promos)))}${box(password,form('password',field(password,'current','password')+pass()))}</div></div>`
}
let pending
async function refresh(page=location.hash.slice(1)||'home'){
 if(!Object.hasOwn(tabs,page))page='home'
 account=await action('account');me=account.client
 history.replaceState(null,'','#'+page)
 screen(`<nav class="tabs">${Object.entries(tabs).map(([k,v])=>btn('tab',v,k,k===page)).join('')}${btn('logout',t('Déconnexion','Sign out','Esci','الخروج'))}</nav><div class="stack">${view(page)}</div>`)
 countdown()
}
function countdown(){
 document.querySelectorAll('[data-eta]').forEach(el=>{el.textContent=duration(Math.max(0,Math.ceil((Date.parse(el.dataset.eta)-Date.now())/60000)))})
}
async function click(op,key){
 if(['forgot','existing-reset','existing-login'].includes(op)){
   entered=$('input[name=phone]')?.value||entered
   if(op==='existing-login')auth()
   else screen(box(forgot,recovery()+btn('signin',login)))
   return
 }
 if(op==='signin'||op==='signup')return auth(op==='signup')
 if(op==='tab')return refresh(key)
 if(op==='logout')return logout()
 if(op==='booking')return go(+key)
 if(op==='again'){
  const r=account.history.find(r=>r.id===+key)
  draft({ids:r.items.map(s=>s.id),vehicle_plate:r.vehicle_plate,vehicle_model:r.vehicle_model,owner:me.id,step:1})
  location.assign(href('reserver'));return
 }
 if(op==='vehicle')modal(tabs.garage,form('vehicle',veh(me.vehicles[key])+`<input type="hidden" name="previous_plate" value="${esc(me.vehicles[key]?.plate)}">`))
 if(op==='remove')modal(esc(me.vehicles[key].plate),btn('delete',confirm,key,true))
 if(op==='delete'){await api('vehicles',{vehicle_plate:me.vehicles[key].plate,confirm:true},'DELETE');close();await refresh()}
 if(op==='membership'){
  const qr=await action('code',{kind:'member'})
  modal(esc(me.name)+' · '+account.rewards.balance+' pts',`<img src="${qr.src}" alt="QR" class="qr"><small>${new Date(qr.expires).toLocaleTimeString(lang,{timeZone:'Africa/Tunis'})} · Hammamet</small>${btn('copy','QR · '+t('Copier','Copy','Copia','نسخ'),qr.code)}`)
  clearTimeout(timer);timer=setTimeout(()=>{if($('[data-do="copy"]'))click('membership').catch(e=>notice(e.message))},qr.expires-Date.now()+200)
 }
 if(op==='copy')await copy(key)
 if(op==='redeem')modal(rewardName(key),btn('debit',confirm,key,true))
 if(op==='debit'){await api('client/loyalty/redeem',{reward:key,cost:ctx.settings.costs[key],revision:account.rewards.revision,confirm:true});close();await refresh()}
 if(op==='reminder')modal(t('Rappel personnel','Personal reminder','Promemoria','تذكير شخصي'),form('reminder',`<input type="hidden" name="id" value="${key}"><label>${tabs.inbox}<select name="kind"><option value="wash">${text.wash}</option><option value="maintenance">${text.maintenance}</option></select></label>${field(t('Date','Date','Data','التاريخ'),'due','date','',true,'min="'+ctx.now.date+'"')}`))
 if(op==='update'){
  const [kind,state]=key.split(':'),r=account.reminders.find(r=>r.kind===kind)
  await action('remind',{kind,state,due:state==='on'?shift(ctx.now.date,1):r.due,id:r.ref})
  await refresh()
 }
 if(op==='pickup')modal('GPS · '+L.demo,form('journey',`<input type="hidden" name="id" value="${key}">${field('Min','minutes','number',15,true,'min="1" max="180"')}${check(text.pickup,'consent')}`))
 if(op==='decline'){await action('answer',{id:+key,accept:false});await refresh()}
 if(op==='accept'){
  const w=account.offers.find(o=>o.id===+key),q=await action('quote',{ids:JSON.parse(w.ids),vehicle_model:w.model,date:w.date})
  pending={revision:q.revision,id:w.id,accept:true,key:crypto.randomUUID(),confirm:true}
  modal(date(w.date)+' · '+clock(w.start),`<p>${q.lines.map(name).join(' + ')} · ${money(q.total)}</p>${btn('book',confirm,'',true)}`)
 }
 if(op==='book'){const result=await action('answer',pending);go(result.id)}
}
async function handle(id,b){
 if(id==='register'){
 if(await checkPhone($('#register [name=phone]'))){$('[data-account-choice]').scrollIntoView({block:'center'});return}
 await api('register',{...b,language:lang});auth(false,true);return}
 if(id==='login'){
   await api('login',{...b,rememberDevice:!!b.rememberDevice,language:lang,language_explicit:true})
   const ref=sessionStorage.getItem('returnVisit');sessionStorage.removeItem('returnVisit')
   if(ref)return go(+ref)
   location.replace(draft().ids.length?href('reserver'):href('compte'));return
 }
 if(id==='vehicle')await api('vehicles',b)
 if(id==='profile'){
   await api('profile',b);await api('client/language',{language:b.lang,customer_id:me.id})
   if(b.lang!==lang){document.querySelector('[data-lang="'+b.lang+'"]').click();return}
 }
 if(id==='password')await action('password',b)
 if(id==='prefs')await action('preferences',b)
 if(id==='journey')await action('journey',b)
 if(id==='reminder')await action('remind',{...b,state:'on'})
 close();await refresh(id==='reminder'?'inbox':undefined);notice(t('Enregistré','Saved','Salvato','تم الحفظ'))
}
export async function init(model){
 entered=sessionStorage.getItem("account-phone")||"";sessionStorage.removeItem("account-phone");checkPhone=watchPhone();ctx=model;initSearch(()=>ctx.settings);for(const reward of rewards)reward.cost=ctx.settings.costs[reward.id]
 listen(click,handle)
 if(ctx.customer){await refresh();setInterval(countdown,10000)}
 else if(location.hash==='#reset')screen(box(forgot,recovery()+btn('signin',login)))
 else auth()
}
