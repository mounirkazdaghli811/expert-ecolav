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
 const select=(title,rows,map)=>({...info(title),choices:rows.map(map)});
 const query=a.search||a.phone||'';
 const reservationActions=['reservation','move','cancel','discount','payment','wash_start','wash_remaining','wash_finish','pickup','receipt','archive_reservation'];
 if(a.action==='find_reservation'||reservationActions.includes(a.action)&&!idOK(a.id)){
  const search=query||a.name||'';need(search||dateOK(a.date),'Indiquez le nom, téléphone, véhicule, date ou numéro de réservation.');
  const filters={search,archived:'0',page:1,...(a.action!=='move'&&dateOK(a.date)?{from:a.date,to:a.date}:{})};
  let result=await api('admin/history?'+qs(filters));
  if(!result.total&&search.includes(' ')){result=await api('admin/history?'+qs({...filters,search:search.split(/\s+/)[0]}));}
  const rows=result.reservations.filter(r=>['reservation','receipt','find_reservation','archive_reservation'].includes(a.action)||r.status==='confirmed');
  return select(rows.length?'Sélectionnez la réservation ('+result.total+' résultat(s))':'Aucune réservation correspondante.',rows,r=>({label:'#'+r.id+' · '+r.name+' · '+r.date+' '+clock(r.start)+' · '+r.status,action:{...a,action:a.action==='find_reservation'?'reservation':a.action,id:r.id}}));
 }
 const customerActions=['edit_customer','delete_contact','restore_contact','garage_add','garage_edit','garage_delete'];
 if(customerActions.includes(a.action)){
  let c=null;
  if(/^\d{8}$/.test(phoneValue(a.phone)))c=await api('admin/customer?'+qs({phone:phoneValue(a.phone)}));
  if(!c){need(query,'Indiquez le nom ou le téléphone du client.');let r=await api('admin/contacts?'+qs({search:query,visibility:a.action==='restore_contact'?'archived':'visible'}));if(!r.filtered&&query.includes(' '))r=await api('admin/contacts?'+qs({search:query.split(/\s+/)[0],visibility:a.action==='restore_contact'?'archived':'visible'}));return select(r.filtered?'Sélectionnez le client':'Aucun client correspondant.',r.contacts,x=>({label:x.name+' · '+x.phone,action:{...a,phone:x.phone}}));}
  const base=[c.name+' · '+c.phone];
  const fresh=async()=>{const n=await api('admin/customer?'+qs({phone:c.phone}));need(n&&n.id===c.id&&JSON.stringify(n)===JSON.stringify(c),'Le client a changé. Recommencez.');};
  if(a.action==='edit_customer'){
   const data={};for(const k of ['name','first_name','last_name','address','new_phone','language'])if(typeof a[k]==='string'&&a[k].length)data[k]=a[k];
   need(Object.keys(data).length,'Précisez les informations à modifier.');if(data.new_phone){data.new_phone=phoneValue(data.new_phone);need(/^\d{8}$/.test(data.new_phone),'Nouveau téléphone invalide.');}
   if(data.language)need(['fr','it'].includes(data.language),'Langue client : fr ou it.');
   return plan('Modifier le client',[...base,...Object.entries(data).map(([k,v])=>k+' : '+v),...(data.new_phone?['Vérifiez l’identité : les anciennes connexions seront révoquées.']:[])],async()=>{await fresh();await api('admin/customer-profile','POST',{phone:c.phone,...data,confirm:true,identity_verified:!!data.new_phone});return 'Profil modifié.';});
  }
  if(['delete_contact','restore_contact'].includes(a.action)){const restore=a.action==='restore_contact';need(restore?!!c.archived_at:!c.archived_at,'État du contact incompatible.');return plan(restore?'Restaurer le contact':'Supprimer le contact',[...base,...(restore?[]:['Les comptes et historiques existants seront archivés, les connexions révoquées.'])],async()=>{await fresh();const res=await api('admin/contact',restore?'POST':'DELETE',{id:c.id,phone:c.phone,confirm:true,...(restore?{action:'restore'}:{})});return res.restored?'Contact restauré.':res.archived?'Contact archivé.':'Contact supprimé.';});}
  const deleting=a.action==='garage_delete',editing=a.action==='garage_edit';
  const oldPlate=deleting?a.vehicle_plate:editing?a.previous_plate:'';
  if(deleting||editing){need(oldPlate&&c.vehicles.some(v=>v.plate.toUpperCase()===oldPlate.toUpperCase()),'Indiquez une immatriculation existante dans le garage.');}
  if(!deleting)need(a.vehicle_model&&a.vehicle_plate,'Indiquez le modèle et l’immatriculation.');
  return plan(deleting?'Supprimer le véhicule':editing?'Modifier le véhicule':'Ajouter le véhicule',[...base,...(oldPlate?[oldPlate]:[]),...(!deleting?[a.vehicle_model+' · '+a.vehicle_plate]:[])],async()=>{await fresh();await api('admin/customer-garage',deleting?'DELETE':'POST',{phone:c.phone,vehicle_plate:deleting?oldPlate:a.vehicle_plate,...(!deleting?{vehicle_model:a.vehicle_model}:{}),...(editing?{previous_plate:oldPlate}:{}),confirm:true});return 'Garage mis à jour.';});
 }
 if(['claims','approve_account','reject_account'].includes(a.action)){
  const all=await api('admin/claims');const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const matches=all.filter(c=>idOK(a.id)?c.id===a.id:!query||norm(c.name+' '+c.phone).includes(norm(query)));
  if(a.action==='claims')return info('Demandes de compte · '+matches.length,matches.map(c=>c.name+' · '+c.phone+' · #'+c.id));
  if(!idOK(a.id))return select(matches.length?'Sélectionnez la demande':'Aucune demande correspondante.',matches,c=>({label:c.name+' · '+c.phone,action:{...a,id:c.id}}));
  const c=matches[0];need(c,'Demande introuvable.');const approve=a.action==='approve_account';need(!approve||!c.expired,'Demande expirée.');
  return plan(approve?'Accepter le compte':'Refuser le compte',[c.name+' · '+c.phone,'Vérifiez l’identité du client.'],async()=>{await api('admin/claims','POST',{id:c.id,at:c.at,action:approve?'approve':'reject',confirm:true});return approve?'Compte accepté.':'Demande refusée.';});
 }
 if(a.action==='availability'){
  need(dateOK(a.date)&&Array.isArray(a.services)&&a.services.length,'Précisez la date et les prestations.');const x=await api('availability?'+qs({date:a.date,services:a.services.join(',')}));return info('Disponibilités · '+a.date,[money(x.total)+' · '+x.duration+' min',...x.slots.map(s=>clock(s.start)+' · Piste(s) '+s.lanes.join(', ')),...(!x.slots.length?['Aucun créneau disponible.']:[])]);
 }
 if(['receipt','pickup','archive_reservation'].includes(a.action)){
  const r=await reservation();if(a.action==='receipt')return {...info('Reçu',reservationText(r)),receipt:r};
  if(a.action==='archive_reservation'){need(r.status==='cancelled'&&!r.archived_at,'Seules les réservations annulées peuvent être archivées.');return plan('Archiver la réservation',reservationText(r),async()=>{await api('admin/history','DELETE',{id:r.id,confirm:true});return 'Réservation archivée.';});}
  need(typeof a.approve==='boolean','Précisez si le rappel GPS doit être activé ou désactivé.');return plan(a.approve?'Autoriser le rappel GPS':'Désactiver le rappel GPS',reservationText(r),async()=>{await api('admin/pickup','POST',{id:r.id,approve:a.approve});return 'Rappel GPS mis à jour.';});
 }
 if(a.action==='export')return {...info('Exporter les données commerciales',['Le fichier contient des données clients confidentielles.']),download:{type:'business'}};
 if(a.action==='backup'){need(dateOK(day),'Date invalide.');return plan('Sauvegarder la journée',[day],async()=>{const r=await api('admin/day-backup','POST',{date:day});need(r.saved,'Sauvegarde non confirmée.');return 'Sauvegarde enregistrée · '+day;});}
 if(['expense_add','expense_delete','block_add','block_delete','close_day','open_day','service_add','service_edit','service_disable'].includes(a.action)){
  const d=await api('admin/day?'+qs({date:day,report:1}));
  const mutate=(title,lines,path,method,data)=>plan(title,lines,async()=>{await api(path,method,data);return 'Opération enregistrée.';});
  if(a.action==='expense_add'){need(a.label&&typeof a.amount==='number'&&a.amount>=0,'Précisez le libellé et le montant.');return mutate('Ajouter une dépense',[day,a.label,money(Math.round(a.amount*1000))],'admin/expense','POST',{date:day,label:a.label,amount:a.amount});}
  if(a.action==='block_add'){need(Number.isInteger(a.start)&&Number.isInteger(a.duration)&&a.duration>0&&[1,2].includes(a.lane),'Précisez heure, durée et piste.');return mutate('Bloquer le créneau',[day,clock(a.start)+' · '+a.duration+' min · Piste '+a.lane],'admin/block','POST',{date:day,start:a.start,duration:a.duration,lane:a.lane,notes:a.notes||''});}
  if(a.action==='expense_delete'||a.action==='block_delete'){const expense=a.action==='expense_delete',rows=expense?d.expenses:d.blocks;if(!idOK(a.id))return select('Sélectionnez '+(expense?'la dépense':'le créneau'),rows,x=>({label:'#'+x.id+' · '+(expense?x.label+' · '+money(x.amount):clock(x.start)+' · Piste '+x.lane),action:{...a,id:x.id,date:day}}));const x=rows.find(x=>x.id===a.id);need(x,'Élément introuvable pour cette journée.');return mutate(expense?'Supprimer la dépense':'Débloquer le créneau',[day,'#'+x.id,expense?x.label+' · '+money(x.amount):clock(x.start)+' · Piste '+x.lane],expense?'admin/expense':'admin/block','DELETE',{id:x.id});}
  if(a.action==='close_day'||a.action==='open_day')return mutate(a.action==='close_day'?'Fermer la journée':'Ouvrir la journée',[day],'admin/closure','POST',{date:day,closed:a.action==='close_day'});
  if(a.action==='service_add'){need(a.name&&typeof a.price==='number'&&Number.isInteger(a.duration)&&a.duration>0,'Précisez le nom, prix et durée.');return mutate('Ajouter la prestation',[a.name,money(Math.round(a.price*1000)),a.duration+' min'],'admin/service','POST',{name:a.name,price:a.price,duration:a.duration});}
  if(!idOK(a.id))return select('Sélectionnez la prestation',d.services,x=>({label:'#'+x.id+' · '+x.name+' · '+money(x.price),action:{...a,id:x.id}}));
  const service=d.services.find(x=>x.id===a.id);need(service,'Prestation introuvable.');
  if(a.action==='service_disable')return mutate('Désactiver la prestation',[service.name,money(service.price)],'admin/service','DELETE',{id:service.id});
  const data={id:service.id,name:a.name||service.name,price:a.price??service.price/1000,duration:a.duration??service.duration};return mutate('Modifier la prestation',[service.name+' → '+data.name,money(service.price)+' → '+money(Math.round(data.price*1000)),service.duration+' → '+data.duration+' min'],'admin/service','POST',data);
 }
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
  const r=await api('admin/contacts?'+qs({search,page:1,...(['active','pending','inactive','all'].includes(a.account)?{account:a.account}:{})}));return info('Contacts · '+r.filtered+' résultat(s)',[],r.contacts.slice(0,20).map(contactLink));
 }
 if(a.action==='reservation'){const r=await reservation();return info('Réservation',reservationText(r));}
 if(a.action==='book'){
  need(dateOK(a.date)&&Number.isInteger(a.start)&&Array.isArray(a.services)&&a.services.length,'Précisez la date, l’heure et les prestations.');
  let phone=phoneValue(a.phone);if(!/^\d{8}$/.test(phone)&&a.search){const r=await api('admin/contacts?'+qs({search:a.search}));return select(r.filtered?'Sélectionnez le client':'Aucun client correspondant. Indiquez son téléphone.',r.contacts,c=>({label:c.name+' · '+c.phone,action:{...a,phone:c.phone}}));}need(/^\d{8}$/.test(phone),'Indiquez le numéro tunisien du client (8 chiffres).');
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
