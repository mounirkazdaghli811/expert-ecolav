import {$,L,lang,screen,listen,action,api,field,button as btn,submit,box,check,data,modal,close,notice,logout,download} from './main.js'
import {esc,clock,shift,icon} from './shared.js'
import {initSearch,searchBox,badge,categoryLabel} from './car-search.js'
import {categories,lookup,categoryOf,unavailable} from './vehicles.js'
let chosen='',chosenCategory=''
function categoryPanel(){
 const rules=config.categoryExclusions||{}
 const select='<label>Catégorie<select name="category" required><option value="">Choisir une catégorie</option>'+
  categories.map(k=>'<option '+(chosenCategory===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'
 const list=Object.entries(rules).map(([k,ids])=>'<div class="stack">'+btn('categoryRule',k,k)+
  '<small>'+ctx.services.filter(s=>ids.includes(s.id)).map(name).join(' · ')+'</small></div>').join('')
 return box('Interdire par catégorie',form('excludeCategory',select+
  '<p>Cochez les prestations et forfaits à interdire pour tous les modèles actuels et futurs de cette catégorie. Décochez pour lever ces restrictions.</p>'+
  ctx.services.map(s=>check(name(s),'deny-'+s.id,rules[chosenCategory]?.includes(s.id))).join(''))+
  '<h3>Catégories concernées</h3>'+(list||'<p>Aucune restriction par catégorie.</p>'))
}
function vehiclePanel(){
 const rules=config.exclusions||{}
 const select=searchBox(config,chosen,'model')
 const blocked=Object.entries(rules).map(([m,ids])=>'<div class="stack">'+btn('restriction',esc(m),m)+
  '<small>'+ctx.services.filter(s=>ids.includes(s.id)).map(name).join(' · ')+'</small></div>').join('')
 return '<div class="split">'+categoryPanel()+box('Interdire par modèle',form('exclude',select+
  '<p>Cochez chaque prestation à bloquer, y compris les forfaits concernés. Les restrictions de catégorie restent applicables même si tout est décoché ici.</p>'+
  ctx.services.map(s=>check(name(s),'deny-'+s.id,rules[chosen]?.includes(s.id))).join('')))+
  '<div class="stack">'+box('Liste noire par modèle',blocked||'<p>Aucune restriction.</p>')+
  box('Corriger la catégorie',form('classify',searchBox(config,chosen,'model')+pick('Nouvelle catégorie','category',[['','Choisir'],...categories.map(k=>[k,k])])+'<p>Pour les prochaines réservations uniquement.</p>'))+
  box('Ajouter un modèle au catalogue',form('addModel',field('Marque et modèle','model','text','',true,'maxlength="100" placeholder="Marque et modèle complet"')+
  pick('Catégorie','category',categories.map(k=>[k,k]))))+'</div></div>'
}
function rateForms(){
 return box(t('Tarifs par catégorie · DT','Category prices · DT','Prezzi per categoria · DT','الأسعار حسب الفئة · د.ت'),
 '<p>'+t('Laissez vide pour garder le tarif de base. Les réservations existantes restent inchangées.','Leave blank for the base rate. Existing bookings keep their prices.','Lascia vuoto per il prezzo base. Le prenotazioni esistenti restano invariate.','اترك الحقل فارغًا للسعر الأساسي. تبقى أسعار الحجوزات السابقة كما هي.')+'</p>'+
 ctx.services.map(s=>{
  const inputs=categories.map(k=>{
   const rate=config.rates?.[s.id]?.[k]
   return field(k,k,'number',rate==null?'':rate/1000,false,'min="0" max="999999.999" step="0.001" placeholder="'+s.price/1000+'"')
  }).join('')
  return '<details><summary>'+name(s)+' · '+money(s.price)+'</summary>'+form('rates-'+s.id,hidden(s.id)+inputs)+'</details>'
 }).join(''))
}
const {t,href,date,name,duration,money,labels:l}=L
let ctx,day,period=1,board,claims=[],config,active='plan',scanCode='',timer
const can=p=>ctx.perms.includes(p)
const num=(label,key,value,min=0,max=1440)=>field(label,key,'number',value,true,`min="${min}" max="${max}"`)
const save=t('Enregistrer','Save','Salva','حفظ'),confirm=t('Confirmer','Confirm','Conferma','تأكيد'),label=t('Planning','Schedule','Agenda','المواعيد'),lane=t('Piste','Lane','Pista','المسار'),arrival=t('Arrivée','Arrival','Arrivo','الوصول'),pay=t('Encaisser','Payment','Incassa','الدفع'),newV=t('Sans rendez-vous','Walk-in','Senza prenotazione','دون موعد')
const tabs={vehicles:t("Véhicules","Vehicles","Veicoli","السيارات"),plan:label,claims:t('Demandes','Requests','Richieste','الطلبات'),reviews:l[6],settings:t('Réglages','Settings','Impostazioni','الإعدادات'),program:'Programme',staff:t('Équipe','Staff','Staff','الفريق'),audit:t('Journal','Activity','Registro','السجل')}
const form=(id,body,text=save)=>`<form id="${id}" class="stack">${body}${submit(text)}</form>`
const hidden=id=>`<input type="hidden" name="id" value="${id}">`
const pick=(label,key,values)=>`<label>${label}<select name="${key}">${values.map(([v,n])=>`<option value="${esc(v)}">${n}</option>`).join('')}</select></label>`
const minute=v=>+v.slice(0,2)*60+ +v.slice(3)
const line=r=>`<bdi>${r.wash_finished_at?t('Terminé à','Finished at','Terminato alle','انتهى في')+' '+new Intl.DateTimeFormat('fr-FR',{timeZone:'Africa/Tunis',hour:'2-digit',minute:'2-digit'}).format(new Date(r.wash_finished_at)):clock(r.start)+' – '+clock(r.start+r.duration)}</bdi> · #${r.id} · ${esc(r.vehicle||r.guest_phone||r.name||'—')}`
const options=[1,2].map(n=>[n,lane+' '+n])
const state=r=>r.status==='cancelled'?t('Annulé','Cancelled','Annullata','ملغى'):r.wash_finished_at?t('Prêt','Ready','Pronto','جاهزة'):r.wash_started_at?t('Lavage','Washing','Lavaggio','الغسيل'):r.arrived?arrival:t('Réservé','Booked','Prenotato','محجوز')
function booking(r){
 const car=lookup(r.vehicle_model,config)
 const review=car?.source>1&&!config.modelCategories?.[car.full]
 return `<article class="stack job" draggable="${can('owner')&&!r.wash_started_at&&r.status==='confirmed'}" data-job="${r.id}">
 <b>${line(r)}</b>${r.guest_phone!=null?'<small>'+esc([r.guest_name,r.guest_phone].filter(Boolean).join(' · '))+'</small>':''}<small>${categoryLabel(car?.category)}${review?' · '+t('Catégorie à vérifier','Check category','Verifica categoria','تحقق من الفئة'):''}</small><small>${r.items.map(name).join(' + ')}</small>
 <div class="actions"><span class="good">${state(r)}</span>${r.wash_started_at&&!r.wash_finished_at?`<span data-eta="${esc(r.wash_eta_at)}"></span>`:''}
 ${r.total!=null?money(r.total):''}${r.paid_at?'✓':''}</div>
 ${r.status!=='confirmed'?'':`<div class="actions">
 ${!r.wash_started_at?(!r.arrived?btn('arrive',arrival,r.id):'')+btn('start',t('Démarrer','Start','Avvia','ابدأ'),r.id,true)+(can('owner')?btn('move',t('Déplacer','Move','Sposta','نقل'),r.id):''):r.wash_finished_at?'':btn('remaining','Min',r.id)+btn('finish',t('Terminer','Finish','Termina','إنهاء'),r.id,true)}
 ${can('checkout')?r.paid_at?btn('receipt','PDF',r.id):btn('cash',pay,r.id):''}
 ${can('owner')&&r.pickup_consent&&!r.pickup_approved&&r.wash_started_at&&!r.wash_finished_at?btn('pickup','GPS ✓',r.id):''}
 </div>`}</article>`
}
function plan(){
 const times=board.bookings.filter(r=>r.status==='confirmed')
 const list=period===1?`<div class="lanes">${[1,2].map(n=>{
 const rows=board.bookings.filter(r=>r.lane===n)
 const blocks=board.blocks.filter(b=>b.lane===n&&!b.released_at)
 const busy=rows.some(r=>r.wash_started_at&&!r.wash_finished_at)
 return `<section class="panel stack" data-lane="${n}"><h2>${lane} ${n}</h2>
 <p>${board.days[0].closed?t('Fermé','Closed','Chiuso','مغلق'):busy?t('Lavage en cours','Washing','In corso','قيد الغسيل'):board.freeUntil?.[n]?t('Libre jusqu’à','Free until','Libera fino alle','متاح حتى')+' '+clock(board.freeUntil[n]):rows.filter(r=>r.status==='confirmed'&&!r.wash_finished_at).length+' · '+l[12]}</p>
 ${blocks.map(b=>`<b>${clock(b.start)} – ${clock(b.start+b.duration)} · ${esc(b.notes||'Bloc')}</b>`).join('')}
 ${rows.sort((a,b)=>Number(!!a.wash_finished_at)-Number(!!b.wash_finished_at)).map(booking).join('')}</section>`
 }).join('')}</div>`:`<div class="calendar">${board.days.map(x=>btn('day',date(x.date)+' · '+(x.closed?'—':times.filter(r=>r.date===x.date).length),x.date)).join('')}</div>`
 return `<div class="actions">${field(t('Date','Date','Data','اليوم'),'day','date',day)}
 ${[1,7,31].map((n,i)=>btn('period',[t('Jour','Day','Giorno','يوم'),t('Semaine','Week','Settimana','أسبوع'),t('Mois','Month','Mese','شهر')][i],n,(period===n||i===2&&period>7))).join('')}
 ${btn('scan','QR') }${can('bookings')?btn('new',newV):''}${btn('reload',icon('RotateCcw')+t('Actualiser','Refresh','Aggiorna','تحديث'))}</div>
 ${can('checkout')?`<b>${pay} · ${money(times.filter(r=>r.paid_at).reduce((n,r)=>n+r.total,0))} / ${money(times.reduce((n,r)=>n+r.total,0))}</b>`:''}
 ${can('owner')?'<p>'+t('Dépenses','Expenses','Spese','المصاريف')+' · '+money(board.expenses)+' · '+tabs.claims+' · '+board.pending+'</p>':''}
 ${period===1?'<div class="actions">'+field(t('Filtrer les véhicules','Filter vehicles','Filtra veicoli','تصفية السيارات'),'filterCar','search','',false,'placeholder="Clio, Toyota, 123 TU…"')+pick(t('Catégorie','Category','Categoria','الفئة'),'filterType',[['',t('Toutes','All','Tutte','الكل')],...categories.map(k=>[k,categoryLabel(k)])])+'</div>':''}
 ${list}${box(l[13],board.waiting.map(w=>`<div>#${w.id} · ${date(w.date)} · ${clock(w.start)} · ${w.state} ${can('bookings')?btn('drop',t('Retirer','Remove','Rimuovi','إزالة'),w.id):''}</div>`).join('')||'0')}`
}
function contents(){
 if(active==='plan')return plan()
 if(active==='claims')return claims.map(c=>box(esc(c.first+' '+c.last),`<b>${esc(c.phone)} · ${esc(c.model+' '+c.plate)}</b><div class="actions">${!c.expired?btn('approve',confirm,c.id,true):''}${btn('reject',t('Refuser','Reject','Rifiuta','رفض'),c.id)}</div>`)).join('')||'0'
 if(active==='reviews')return board.feedback.map(f=>box('#'+f.id+' · '+f.rating+'/5',`<p>${esc(f.body)}</p>${f.consent?btn('moderate',f.approved?t('Masquer','Hide','Nascondi','إخفاء'):t('Publier sur le site','Publish on website','Pubblica sul sito','انشر على الموقع'),f.id):t('Privé','Private','Privato','خاص')}`)).join('')||'0'
 if(active==='program')return program()
 if(active==='vehicles')return vehiclePanel()
 if(active==='settings')return `<div class="split">${box(tabs.settings,form('config',
 field('Ouverture','open','time',clock(config.open))+field('Fermeture','close','time',clock(config.close))+num('Pas des créneaux · min','grid',config.grid,5,60)+num('Rappel avant la visite · min','before',config.before)+num('Promotion · %','promo',config.promo,0,100)+check('Cumuler les offres','combine',config.combine)+num('Plafond du cumul · %','cap',config.cap,0,100)+check('Carte sur place','card',config.methods.includes('Carte'))+check('Virement','transfer',config.methods.includes('Virement'))))}
 ${rateForms()}${box('Associer une réservation à un compte',form('link',num('Réservation','id','',1,1e9)+field('Téléphone vérifié','phone','tel')+check('Identité vérifiée en station','confirm'),confirm))}</div>`
 if(active==='staff')return `<div class="split">${box(tabs.staff,form('staff',field('Identifiant','username')+field('Mot de passe','password','password','',true,'minlength="12" autocomplete="new-password"')+pick('Rôle','role',[['employee','Employé'],['manager','Responsable']])+'<p>Planning et arrivée inclus</p>'+check('Validation des comptes','claims')+check('Encaissement','checkout')+check('Réservations','bookings')+check('Avis','reviews')))}
 ${box('Accès',board.people.map(u=>`<b>${esc(u.username)} · ${u.role}</b><small>${esc(JSON.parse(u.perms).join(', '))}</small>${btn('permissions',tabs.settings,u.id)}${btn('suspend',u.enabled?'Suspendre':'Réactiver',u.id)}`).join('')||'0')}</div>`
 return box(tabs.audit,board.audit.map(a=>`<small>${esc(a.created)} · ${esc(a.actor)} · ${esc(a.kind)} #${a.ref}</small>`).join('')||'0')
}
async function refresh(){
 const days=period===31?new Date(Date.parse(day.slice(0,8)+'01T12:00Z')).getUTCMonth():0
 const count=period===31?new Date(Date.UTC(+day.slice(0,4),days+1,0)).getUTCDate():period
 board=await action('team',{date:period===31?day.slice(0,8)+'01':day,days:count})
 if(active==='claims')claims=await api('admin/claims')
 const allowed=['plan',...['claims','reviews'].filter(can),...(can('owner')?['settings','vehicles','program','staff','audit']:[])]
 screen(`<nav class="tabs">${allowed.map(k=>btn('tab',tabs[k],k,k===active)).join('')}
 ${can('owner')?`<a href="/operations">${t('Outils avancés','Advanced tools','Strumenti avanzati','الأدوات المتقدمة')} ${icon('ArrowUpRight')}</a>`:''}
 ${btn('logout',t('Déconnexion','Sign out','Esci','خروج'))}</nav><div class="stack">${contents()}</div>`)
 tick()
}
function tick(){document.querySelectorAll('[data-eta]').forEach(el=>el.textContent=duration(Math.max(0,Math.ceil((Date.parse(el.dataset.eta)-Date.now())/60000))))}
function moving(r,n){
 modal('#'+r.id,form('move',hidden(r.id)+field('Date','date','date',r.date)+field('Heure','time','time',clock(r.start))+pick(lane,'lane',options),confirm))
 $('[name=lane]').value=n||r.lane
}
async function click(op,key){
 const id=+key,r=board?.bookings.find(r=>r.id===id)
 if(op==='logout')return logout()
 if(op==='categoryRule'){
   chosenCategory=key;await refresh();$('#excludeCategory select').focus();return
 }
 if(op==='restriction'){
   chosen=key;await refresh();$('#exclude [role=combobox]').focus();return
 }
 if(op==='tab'){active=key;return refresh()}
 if(op==='period'){period=id;return refresh()}
 if(op==='day'){day=key;period=1;return refresh()}
 if(op==='reload')return refresh()
 if(op==='permissions')return permissions(board.people.find(u=>u.id===id))
 if(op==='scan')return modal('QR',form('scan',pick('QR','kind',[['visit',arrival],['member',l[5]]])+field('Code','code'),confirm))
 if(op==='new')return modal(newV,form('walk',pick(lane,'lane',options)+searchBox(config)+pick(l[1],'service',ctx.services.map(s=>[s.id,name(s)]))+field('Immatriculation','plate')+field('Téléphone','phone','tel','',false),confirm))
 if(op==='move')return moving(r)
 if(op==='receipt')return download('receipt',id)
 if(op==='cash')return modal(pay+' · '+money(r.total),form('cash',hidden(id)+badge(lookup(r.vehicle_model,config))+ '<b>'+esc(r.vehicle||'')+'</b>'+ (r.customer_id?'<label class="check"><input type="checkbox" required>'+t('Véhicule, plaque et tarif vérifiés','Vehicle, plate and rate checked','Veicolo, targa e prezzo verificati','تم التحقق من السيارة واللوحة والسعر')+'</label>':'')+pick(pay,'method',config.methods.map(m=>[m,m]))+field('TND','received','number',r.total/1000,true,'step="0.001"'),confirm))
 if(op==='start'||op==='remaining')return modal(line(r),form('wash',hidden(id)+`<input type="hidden" name="action" value="${op}">`+num('Min','minutes',r.duration,1),confirm))
 if(['finish','arrive','suspend','approve','reject','pickup','moderate','drop'].includes(op)){
   scanCode=''
   return modal(r&&['finish','arrive','pickup'].includes(op)?line(r):'#'+id,btn('ok-'+op,confirm,id,true))
 }
 if(op==='ok-drop')await action('dropWait',{id,confirm:true})
 if(op==='ok-arrive')await action('arrive',{id,confirm:true,code:scanCode})
 if(op==='ok-finish')await api('admin/wash',{id,action:'finish'})
 if(op==='ok-suspend')await action('suspend',{id})
 if(op==='ok-moderate')await action('moderate',{id,approve:!board.feedback.find(x=>x.id===id).approved})
 if(op==='ok-pickup')await api('admin/pickup',{id,approve:true})
 if(op==='ok-approve'||op==='ok-reject')await api('admin/claims',{id,at:claims.find(c=>c.id===id).at,action:op.slice(3),confirm:true})
 close();await refresh()
}
async function handle(id,b){
 if(id==='login'){
   if(b.username==='owner')await api('admin-login',{password:b.password})
   else await action('staffLogin',b)
   return location.reload()
 }
 const r=board.bookings.find(r=>r.id===+b.id)
 if(id==='wash')await api('admin/wash',b)
 if(id==='classify'){
   if(!b.category)throw Error('Choisissez la nouvelle catégorie.')
   if(!window.confirm(b.model+' → '+b.category+' ?'))return
   await action('classify',b)
   config=(await action('context')).settings
   chosen=b.model
   await refresh();notice('Catégorie enregistrée');return
 }
 if(['excludeCategory','exclude','addModel'].includes(id)){
   if(id!=='addModel'&&!window.confirm('Enregistrer les restrictions pour '+(b.category||b.model)+' ?'))return
   await action(id,{model:b.model,category:b.category,ids:ctx.services.filter(s=>b['deny-'+s.id]).map(s=>s.id)})
   config=(await action('context')).settings
   if(id==='excludeCategory')chosenCategory=b.category
   else chosen=b.model.trim().replace(/\s+/g,' ')
   await refresh()
   notice(id!=='addModel'?'Restrictions enregistrées':'Modèle ajouté au catalogue')
   return
 }
 if(id==='walk'){
   const m=await action('context')
   await api('reservations',{date:m.now.date,start:m.now.minute,lane:+b.lane,guest:true,phone:b.phone,vehicle_plate:b.plate,walkIn:true,vehicle_model:b.vehicle_model,category:categoryOf(b.vehicle_model,'',config),notes:categoryOf(b.vehicle_model,'',config),services:[+b.service]})
   day=m.now.date;period=1
 }
 if(id==='cash'){
   const out=await api('admin/reservation-payment',{...b,received:Number(b.received),confirm:true,expected_total:r.total})
   notice(money(out.reservation.cash_change))
 }
 if(id==='move')await api('admin/reservation-move',{...b,start:minute(b.time),confirm:true,previousDate:r.date,previousLane:r.lane,previousStart:r.start})
 if(id==='link')await action('link',{...b,confirm:!!b.confirm})
 if((id.startsWith('rates-')||['staff','config','program','permission'].includes(id))&&!window.confirm(confirm+' ?'))return
 if(id.startsWith('rates-')){await action('rates',b);config=(await action('context')).settings;notice(t('Tarifs enregistrés','Rates saved','Prezzi salvati','تم الحفظ'))}
 if(id==='config'){await action('configure',{...b,open:minute(b.open),close:minute(b.close),combine:!!b.combine});config=(await action('context')).settings}

 if(id==='program'){await action('program',b);config=(await action('context')).settings}
 if(id==='permission')await action('permission',{id:+b.id,confirm:true,...Object.fromEntries(['claims','reviews','checkout','bookings'].map(k=>[k,!!b[k]]))})
 if(id==='staff')await action('staff',{...b,...Object.fromEntries(['claims','reviews','checkout','bookings'].map(k=>[k,!!b[k]]))})
 if(id==='scan'){
  scanCode=b.code
  const out=await action('scan',b)
  return out.member?modal(esc(out.member),out.loyalty.balance+' pts'):modal('#'+out.id,`<p>${esc(out.vehicle)} · ${out.date} · ${clock(out.start)}</p>${btn('ok-arrive',confirm,out.id,true)}`)
 }
 close();await refresh()
}
export async function init(c){
 ctx=c;config=c.settings;initSearch(()=>config);day=c.now.date;listen(click,handle)
 if(!can('planning'))return screen(box(l[11],form('login',field(t('Identifiant','Username','Utente','المستخدم'),'username','text','owner')+field(t('Mot de passe','Password','Password','كلمة المرور'),'password','password'),t('Connexion','Sign in','Accedi','دخول'))))
 await refresh();timer=setInterval(tick,10000)
 document.addEventListener('input',e=>{
  if(!['filterCar','filterType'].includes(e.target.name))return
  const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  const text=norm($('[name=filterCar]').value),type=$('[name=filterType]').value
  for(const el of document.querySelectorAll('[data-job]')){
   const r=board.bookings.find(x=>x.id===+el.dataset.job)
   el.hidden=!norm(r.vehicle).includes(text)||!!type&&lookup(r.vehicle_model,config)?.category!==type
  }
 })
 document.addEventListener('change',e=>{
  if(e.target.name==='day'&&e.target.value){day=e.target.value;refresh().catch(e=>notice(e.message))}
  if(e.target.closest('#walk input[name=vehicle_model]')){
    const service=e.target.form.elements.service
    for(const opt of service.options)opt.disabled=unavailable(config,e.target.value,+opt.value)
    if(service.selectedOptions[0]?.disabled)service.selectedIndex=-1
    service.required=true
  }
  if(e.target.closest('#excludeCategory select')){
    chosenCategory=e.target.value
    for(const s of ctx.services)e.target.form.elements['deny-'+s.id].checked=!!config.categoryExclusions?.[chosenCategory]?.includes(s.id)
  }
  if(e.target.closest('#exclude input[name=model]')){
    chosen=e.target.value
    for(const s of ctx.services)e.target.form.elements['deny-'+s.id].checked=!!config.exclusions?.[chosen]?.includes(s.id)
  }
  if(e.target.name==='role')for(const k of ['claims','checkout','bookings','reviews'])e.target.form.elements[k].checked=e.target.value==='manager'
 })
 document.addEventListener('dragstart',e=>{const job=e.target.closest('[data-job]');if(job)e.dataTransfer.setData('text/plain',job.dataset.job)})
 document.addEventListener('dragover',e=>{if(e.target.closest('[data-lane]'))e.preventDefault()})
 document.addEventListener('drop',e=>{const drop=e.target.closest('[data-lane]');if(!drop||!can('owner'))return;e.preventDefault();const r=board.bookings.find(r=>r.id===Number(e.dataTransfer.getData('text/plain')));if(r)moving(r,drop.dataset.lane)})
}
function program(){
 return box('Fidélité · liste d’attente · notifications',form('program',
 Object.entries({express:'Lavage extérieur',vacuum:'Aspiration',scent:'Parfum',premium:'Premium'}).map(([k,n])=>num(n+' · points',k,config.costs[k],1,9999)).join('')+
 ['short','medium','long'].map((k,i)=>num(['Moins de 1 h','De 1 à 24 h','Plus de 24 h'][i]+' · min',k,config[k],1,[59,60,1440][i])).join('')+
 '<p>Canaux simulés uniquement. Aucun envoi externe.</p>'+['push','WhatsApp','SMS','email'].map(k=>check(k,k,config.channels.includes(k))).join('')+
 ['fr','en','ar','it'].map(k=>field('Rappel avant visite · '+k,k,'text',config.message[k],false,'maxlength="180"')+field('WhatsApp · '+k,'wa_'+k,'text',config.whatsapp?.[k],false,'maxlength="180"')).join('')
 ))
}
function permissions(u){
 const granted=JSON.parse(u.perms)
 modal(esc(u.username),form('permission',hidden(u.id)+['claims','checkout','bookings','reviews'].map((k,i)=>check([tabs.claims,pay,l[12],tabs.reviews][i],k,granted.includes(k))).join(''),confirm))
}
