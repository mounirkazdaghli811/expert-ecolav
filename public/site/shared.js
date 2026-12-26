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
 const name=s=>esc(t(s.name,([null,'Interior restoration','Interior & exterior','Engine cleaning','Headliner cleaning','Carpet cleaning','Interior & exterior with wax'])[s.id],s.name_it||[null,'Ripristino interni','Interni ed esterni','Lavaggio motore','Pulizia cielo','Pulizia moquette','Interni ed esterni con cera'][s.id],[null,'تجديد المقصورة','غسيل داخلي وخارجي','تنظيف المحرك','تنظيف بطانة السقف','تنظيف السجاد','غسيل داخلي وخارجي مع التشميع'][s.id]))
 const labels=['Accueil|Home|Home|الرئيسية','Prestations|Services|Servizi|الخدمات','Le lavage vapeur|Steam cleaning|Lavaggio a vapore|الغسيل بالبخار','Galerie|Gallery|Galleria|الصور','Notre histoire|Our story|La nostra storia|قصتنا','Fidélité|Rewards|Fedeltà|الوفاء','Avis|Reviews|Recensioni|الآراء','Contact|Contact|Contatti|اتصل بنا','Confidentialité|Privacy|Privacy|الخصوصية','Réserver|Book|Prenota|احجز','Compte|Account|Account|حسابي','Administration|Administration|Amministrazione|الإدارة','Ma réservation|My booking|La mia prenotazione|حجزي','Liste d’attente|Waiting list|Lista d’attesa|قائمة الانتظار'].map(row)
 const demo=t('Démo locale','Local demo','Demo locale','نسخة تجريبية محلية')
 return {t,row,href,money,duration,date,name,labels,demo}
}
