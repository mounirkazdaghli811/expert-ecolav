// Deterministic, account-localized notification templates. No external translation service.
export const isClientLanguage=v=>v==='fr'||v==='it';
export const clientLanguage=(v,fallback='fr')=>isClientLanguage(v)?v:isClientLanguage(fallback)?fallback:'fr';
// The account preference wins. For a new client, detect a supported browser locale.
export function detectClientLanguage(locales=[]){for(const locale of locales){const value=String(locale||'').toLowerCase().split(/[-_]/)[0];if(isClientLanguage(value))return value;}return 'fr';}
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const when=(iso,it)=>new Intl.DateTimeFormat(it?'it-IT':'fr-FR',{timeZone:'Africa/Tunis',dateStyle:'short',timeStyle:'medium'}).format(new Date(iso));
export function clientMessage(language,type,data={}){
 const it=clientLanguage(language)==='it',id=data.id;
 const url='/?client=1&history=1';
 const make=(title,body,tag)=>({title,body,url,lang:it?'it':'fr',...(tag?{tag}:{} )});
 if(type==='test')return {...make('L’Expert Eco’Lav',it?'Notifiche di lavaggio attivate. Questo è un test.':'Notifications de lavage activées. Ceci est un test.'),testId:data.testId};
 if(type==='move'||type==='booking'||type==='cancel'){
  const titles=it?{move:'La tua prenotazione è stata modificata',booking:'Prenotazione confermata',cancel:'La tua prenotazione è stata annullata'}:{move:'Votre réservation a été modifiée',booking:'Votre réservation est confirmée',cancel:'Votre réservation a été annulée'};
  const date=new Intl.DateTimeFormat(it?'it-IT':'fr-FR',{dateStyle:'full',timeZone:'Africa/Tunis'}).format(new Date(data.date+'T12:00:00Z'));
  return make(titles[type],(it?'Prenotazione n. ':'Réservation n° ')+id+' · '+date+' · '+clock(data.start)+'–'+clock(data.start+data.duration)+' · '+(it?'Postazione ':'Piste ')+data.lane+(it?' (ora di Tunisi)':' (heure de Tunis)'),'reservation-'+type+'-'+id);
 }
 if(['start','update','finish'].includes(type)){
  const titles=it?{start:'Il tuo lavaggio è iniziato',update:'Tempo rimanente del lavaggio',finish:'Il tuo lavaggio è terminato!'}:{start:'Votre lavage a commencé',update:'Temps restant de votre lavage',finish:'Votre lavage est terminé !'};
  const body=(it?'Prenotazione n. ':'Réservation n° ')+id+' · '+when(data.updated,it)+(it?' (Tunisi)':' (Tunis)')+'\n'+(type==='finish'?(it?'Il tuo veicolo è pronto.':'Votre véhicule est prêt.'):(it?'Tempo rimanente stimato: ':'Temps restant estimé : ')+data.minutes+' min. '+(it?'Fine prevista: ':'Fin prévue : ')+when(data.eta,it)+(it?' (Tunisi).':' (Tunis).'));
  return make(titles[type],body,'wash-'+id);
 }
 if(type==='pickup'){
  const minutes=data.minutes,buffer=data.buffer,approx=data.approx;
  return make(it?'È ora di partire per il ritiro':'Il est temps de partir pour récupérer votre voiture',it?'Viaggio '+(approx?'stimato approssimativamente':'stimato')+': '+minutes+' min (+ '+buffer+' min di margine). Il lavaggio è in fase di completamento. Attendi la conferma finale.':'Trajet '+(approx?'approximatif':'estimé')+' : '+minutes+' min (+ '+buffer+' min de marge). Le lavage approche de sa fin. Attendez la confirmation finale.','pickup-'+id);
 }
 throw Error('Unknown notification type');
}
