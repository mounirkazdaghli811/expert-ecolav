// Resolve model proposals into explicit, reviewable operations using the site's own APIs.
// No external model receives query results. No arbitrary endpoints or code from the model.
const qs=o=>new URLSearchParams(o).toString();
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
const idOK=n=>Number.isSafeInteger(n)&&n>0;
const money=n=>new Intl.NumberFormat('fr-TN',{maximumFractionDigits:3}).format(n/1000)+' TND';
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const phoneValue=v=>String(v||'').replace(/\D/g,'').replace(/^00216(?=\d{8}$)|^216(?=\d{8}$)/,'');
const need=(condition,message)=>{if(!condition)throw Error(message)};
const info=(title,lines=[],links=[])=>({title,lines,links});
const plan=(title,lines,execute)=>({title,lines,execute});
const reservationText=r=>['#'+r.id+' · '+r.name,r.date+' · '+clock(r.start)+' · Piste '+r.lane,r.vehicle||'—',money(r.total),r.status+(r.paid_at?' · Payé':' · Non encaissé')];
export async function resolveAIAction(a,api,today){
 const day=dateOK(a.date)?a.date:today;
 const reservation=async()=>{need(idOK(a.id),'Indiquez le numéro exact de réservation.');return api('admin/ai/reservation?'+qs({id:a.id}))};
 const contactLink=c=>({label:c.name+' · '+c.phone,type:'customer',value:c.phone});
 if(a.action==='clarify')return info(a.reply||'Précisez votre demande.');
 if(a.action==='help')return info(a.reply||'EcoLav AI',['Planning, recettes, contacts, réservations, remises, encaissements, suivi des lavages.','Les tâches avancées ouvrent les outils habituels.']);
 if(a.action==='open'){need(['dashboard','contacts','claims','reports','history','backup','comparison','settings'].includes(a.target),'Choisissez un outil.');return info('Ouvrir l’outil',[],[{label:a.target,type:'open',value:a.target}])}
 if(a.action==='planning'||a.action==='revenue'){
  const d=await api('admin/day?'+qs({date:day,report:1})),rs=d.reservations.filter(r=>r.status==='confirmed');
  if(a.action==='revenue'){const paid=rs.filter(r=>r.paid_at),sum=x=>x.reduce((n,r)=>n+r.total,0);return info('Recettes · '+day,['Réservations confirmées : '+rs.length,'Total réservé : '+money(sum(rs)),'Total encaissé (réservations de cette journée) : '+money(sum(paid)),'Non encaissé : '+money(sum(rs)-sum(paid)),'Dépenses : '+money(d.expenses.reduce((n,e)=>n+e.amount,0))]);}
  return info('Planning · '+day,[rs.length+' réservation(s) confirmée(s)',...rs.slice(0,30).map(r=>'#'+r.id+' · '+clock(r.start)+' · '+r.name+' · '+(r.vehicle||'—')+' · Piste '+r.lane),...(rs.length>30?['Consultez le planning pour la liste complète.']:[])]);
 }
 if(a.action==='contacts'||a.action==='customer'){
  const search=a.search||a.phone||a.name||'';
  if(a.action==='customer'&&a.phone&&/^\d{8}$/.test(phoneValue(a.phone))){const c=await api('admin/customer?'+qs({phone:phoneValue(a.phone)}));if(c)return info(c.name,[c.phone,c.address||'—',c.activated?'Compte actif':'Compte non activé',...c.vehicles.map(v=>v.model+' · '+v.plate)],[contactLink(c)]);}
  const r=await api('admin/contacts?'+qs({search,page:1}));return info('Contacts · '+r.filtered+' résultat(s)',[],r.contacts.slice(0,20).map(contactLink));
 }
 if(a.action==='reservation'){const r=await reservation();return info('Réservation',reservationText(r));}
 if(a.action==='book'){
  need(dateOK(a.date)&&Number.isInteger(a.start)&&Array.isArray(a.services)&&a.services.length,'Précisez la date, l’heure et les prestations.');
  const phone=phoneValue(a.phone);need(/^\d{8}$/.test(phone),'Indiquez le numéro tunisien du client (8 chiffres).');
  const c=await api('admin/customer?'+qs({phone})),name=c?.name||a.name;need(name,'Indiquez le nom du nouveau client.');
  need(Boolean(a.vehicle_model)===Boolean(a.vehicle_plate),'Indiquez ensemble le modèle et l’immatriculation, ou laissez les deux vides.');
  const meta=await api('meta'),services=a.services.map(id=>meta.services.find(s=>s.id===id&&s.active));need(services.every(Boolean),'Prestation introuvable ou désactivée.');
  const availability=()=>api('availability?'+qs({date:a.date,services:a.services.join(',')}));
  const available=await availability(),slot=available.slots.find(s=>s.start===a.start);need(slot,'Créneau indisponible. Demandez un autre horaire.');
  const lane=a.lane||slot.lanes[0];need(slot.lanes.includes(lane),'Piste indisponible.');
  const data={date:a.date,start:a.start,lane,services:a.services,phone,name,expectedTotal:available.total,expectedDuration:available.duration,...(a.vehicle_model?{vehicle_model:a.vehicle_model,vehicle_plate:a.vehicle_plate}:{vehicle:''})};
  return plan('Créer la réservation',[name+' · '+phone,a.date+' · '+clock(a.start)+' · Piste '+lane,services.map(s=>s.name).join(' + '),(a.vehicle_model||'Aucun véhicule renseigné')+' '+(a.vehicle_plate||''),money(available.total)+' · '+available.duration+' min'],async()=>{const fresh=await availability();need(fresh.total===available.total&&fresh.duration===available.duration&&fresh.slots.some(s=>s.start===a.start&&s.lanes.includes(lane)),'Disponibilité ou tarif modifié. Recommencez.');const result=await api('reservations','POST',data);return 'Réservation enregistrée · #'+result.id;});
 }
 if(['move','cancel','discount','payment','wash_start','wash_remaining','wash_finish'].includes(a.action)){
  const r=await reservation();need(r.status==='confirmed'&&!r.archived_at,'Réservation non disponible.');
  const base=reservationText(r);
  const fresh=async()=>{const n=await reservation();for(const k of ['status','archived_at','date','start','lane','total','discount_amount','paid_at','wash_started_at','wash_finished_at','wash_eta_at','wash_updated_at'])need(n[k]===r[k],'La réservation a changé. Recommencez.');return n;};
  if(a.action==='move'){
   need(dateOK(a.date)&&Number.isInteger(a.start),'Précisez la nouvelle date et l’heure.');
   const lane=a.lane||r.lane;return plan('Déplacer la réservation',[...base,'Nouveau : '+a.date+' · '+clock(a.start)+' · Piste '+lane],async()=>{await fresh();await api('admin/reservation-move','POST',{id:r.id,date:a.date,start:a.start,lane,previousDate:r.date,previousStart:r.start,previousLane:r.lane,confirm:true});return 'Réservation déplacée.';});
  }
  if(a.action==='cancel'){need(!r.paid_at,'Réservation encaissée : remboursement nécessaire.');return plan('Annuler la réservation',base,async()=>{await fresh();await api('admin/reservation','DELETE',{id:r.id,confirm:true});return 'Réservation annulée.';});}
  if(a.action==='payment'||a.action==='discount'){
   need(!r.paid_at,'Paiement déjà confirmé.');need(typeof a.amount==='number'&&Number.isFinite(a.amount)&&a.amount>=0,'Précisez le montant en TND.');
   const amount=Math.round(a.amount*1000),discount=a.action==='discount',gross=r.total+(r.discount_amount||0);
   need(discount?amount<=gross:amount>=r.total,discount?'Remise supérieure au prix initial.':'Montant reçu inférieur au total.');
   return plan(discount?'Appliquer la remise':'Confirmer le paiement',[...base,...(discount?['Prix initial : '+money(gross),'Remise : '+money(amount),'Nouveau total : '+money(gross-amount)]:['Espèces reçues : '+money(amount),'Monnaie à rendre : '+money(amount-r.total),'Confirmez que les espèces ont été reçues.'])],async()=>{await fresh();await api(discount?'admin/reservation-discount':'admin/reservation-payment','POST',{id:r.id,expected_total:r.total,confirm:true,...(discount?{amount:amount/1000,expected_discount:r.discount_amount||0}:{received:amount/1000})});return discount?'Remise enregistrée.':'Paiement confirmé.';});
  }
  const action={wash_start:'start',wash_remaining:'remaining',wash_finish:'finish'}[a.action],minutes=action==='finish'?0:a.minutes;
  need(Number.isInteger(minutes)&&(action==='finish'||minutes>0&&minutes<=1440),'Précisez le temps restant en minutes.');
  need(['fr','it'].includes(r.client_language),'Langue du client inconnue. Ouvrez le planning pour choisir la langue avant de notifier.');
  return plan('Suivi du lavage',[...base,action==='finish'?'Véhicule prêt':(action==='start'?'Démarrage · ':'Temps restant · ')+minutes+' min','Notification client · '+r.client_language.toUpperCase()],async()=>{await fresh();await api('admin/wash','POST',{id:r.id,action,minutes});return 'Suivi enregistré. Notification demandée.';});
 }
 throw Error('Commande non prise en charge.');
}
