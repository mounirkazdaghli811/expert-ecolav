import {esc,icon,locale,clock,languages,shift} from './shared.js'
export const $=s=>document.querySelector(s)
export const lang=document.documentElement.lang
export const route=document.documentElement.dataset.route
export const L=locale(lang)
const {t,href,labels:l,demo}=L
const dialog=$('dialog')
export const data=form=>Object.fromEntries(new FormData(form))
export const button=(action,text,key='',primary=false)=>`<button type="button" data-do="${action}" data-key="${esc(key)}" class="${primary?'main':'alt'}">${text}</button>`
export const field=(label,name,type='text',value='',required=true,attrs='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${required?'required':''} ${attrs}></label>`
export const submit=label=>`<button class="main" type="submit">${label}</button>`
export const box=(title,body)=>`<section class="panel stack"><h2>${title}</h2>${body}</section>`
export const check=(label,name,checked=false)=>`<label class="check"><input type="checkbox" name="${name}" ${checked?'checked':''}>${label}</label>`
export function modal(title,body){
 $('#content').innerHTML=`<h2 id="title" tabindex="-1">${title}</h2>${body}<div class="error" role="alert"></div>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0; $('#title').focus({preventScroll:true})
}
export function close(){dialog.close()}
export function notice(msg){
 const target=dialog.open?$('#content .error'):$('#notice')
 target.textContent=msg
 if(dialog.open)target.scrollIntoView({block:'nearest'})
 else {clearTimeout(notice.timer);notice.timer=setTimeout(()=>{target.textContent=''},5500)}
}
export async function api(path,body,method=body?'POST':'GET'){
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'})
 const out=await r.json()
 if(!r.ok)throw Object.assign(Error(out.error||'Erreur'),{status:r.status,...out})
 return out
}
export const action=(op,b={})=>api('local',{...b,op})
export function draft(next){
 const key='wash-draft-v3'
 if(next===null){sessionStorage.removeItem(key);return}
 if(next){sessionStorage.setItem(key,JSON.stringify({...next,until:next.until||Date.now()+7200000}));return next}
 const saved=JSON.parse(sessionStorage.getItem(key)||'null')
 if(saved?.until>Date.now())return saved
 sessionStorage.removeItem(key)
 return {ids:[],step:0}
}
export async function copy(text){
 try{await navigator.clipboard.writeText(text);notice(t('Copié','Copied','Copiato','تم النسخ'))}
 catch{modal(t('Copier','Copy','Copia','انسخ'),`<textarea readonly>${esc(text)}</textarea>`)}
}
export async function wa(message=''){
 const cfg=(await action('context')).settings
 const pre=cfg.whatsapp?.[lang]
 if(pre)message=pre+'\n'+message
 modal('WhatsApp',`<div class="stack"><p>${t('Préparez un message. Aucun envoi réel.','Prepare a message. Nothing is sent.','Prepara un messaggio. Nessun invio reale.','حضّر الرسالة دون إرسالها.')}</p><label>+216 54 459 463<textarea id="message">${esc(message)}</textarea></label><button data-openwa class="main">WhatsApp ↗</button><button data-copytext class="main">${t('Copier le message','Copy text','Copia messaggio','انسخ الرسالة')}</button></div>`)
}
let photo=0
const pictures=['portrait','vapeur','atelier']
function show(n,popup){
 photo=(n+3)%3
 const src='/site/assets/'+pictures[photo]+'.webp'
 const alt=document.querySelectorAll('.gallery img')[photo]?.alt||l[3]
 if(popup)modal(l[3]+' · '+(photo+1)+'/3',`<img class="bigpic" src="${src}" alt="${esc(alt)}"><div dir="ltr" class="actions"><button data-big="-1" aria-label="-1">${icon('ArrowLeft')}</button><button data-big="1" aria-label="+1">${icon('ArrowRight')}</button></div>`)
 else {
  const scene=$('#scene')
  const small='/site/assets/'+pictures[photo]+'-small.webp'
  const source=scene.closest('picture')?.querySelector('source')
  if(source)source.srcset=small
  scene.srcset=small+' 850w, '+src+(photo===1?' 1536w':' 1774w')
  scene.src=src;scene.alt=alt
  scene.classList.toggle('detail',photo!==0)
  $('#count').textContent='0'+(photo+1)+' / 03'
 }
}
let x
document.addEventListener('pointerdown',e=>{if(e.target.matches('.bigpic,#scene'))x=e.clientX})
document.addEventListener('pointerup',e=>{if(x!=null&&Math.abs(x-e.clientX)>55&&e.target.matches('.bigpic,#scene'))show(photo+(x>e.clientX?1:-1),dialog.open);x=null})
document.addEventListener('pointercancel',()=>x=null)
function menus(except){for(const el of document.querySelectorAll('details[open]:not(.comparison):not(.faq details)')) if(el!==except&&el.closest('nav,header'))el.open=false}
document.addEventListener('keydown',e=>{
 const open=$('header details[open],.drawer details[open]')
 if(open&&e.key==='Escape'){e.preventDefault();menus();open.querySelector('summary').focus()}
 if(dialog.open&&$('.bigpic')&&['ArrowLeft','ArrowRight'].includes(e.key))show(photo+(e.key==='ArrowRight'?1:-1),true)
})
dialog.addEventListener('close',()=>{if(!dialog.open)$('#content').replaceChildren()})
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button')
 menus(el?null:e.target.closest('details'))
 if(!el)return
 const d=el.dataset
 if('lang'in d){
   document.cookie='eco_lang='+d.lang+'; Path=/; SameSite=Strict; Max-Age=31536000'
   if(location.hash)el.hash=location.hash
 }
 if('menu'in d)modal('Menu',$('#menu').innerHTML)
 if('close'in d)close()
 if('start'in d){
  const id=Number(d.start||el.closest('.hero')?.querySelector('#quick')?.value)
  if(id)draft({ids:[id],step:0})
 }
 if('step'in d)show(photo+Number(d.step),false)
 if('photo'in d)show(+d.photo,true)
 if('big'in d)show(photo+Number(d.big),true)
 if('copy'in d)copy('Rue Tahar Ben Fraj, Hammamet, Tunisie')
 if('openwa'in d)window.open('https://wa.me/21654459463?text='+encodeURIComponent($('#message').value),'_blank','noopener,noreferrer')
 if('copytext'in d)copy($('#message').value)
 if('wa'in d)wa(t('Bonjour, je souhaite un devis pour ','Hello, I would like a quote for ','Buongiorno, vorrei un preventivo per ','مرحباً، أريد معرفة تكلفة ')+($('#quick')?.selectedOptions[0].textContent||$('h1').textContent)).catch(e=>notice(e.message))
 if('side'in d){
   const side=$('#compare').classList.toggle('side')
   $('.comparison input').hidden=side
   el.setAttribute('aria-pressed',String(side))
 }
})
$('.comparison input')?.addEventListener('input',e=>$('#compare div').style.clipPath='inset(0 '+(100-e.target.value)+'% 0 0)')
if($('.wa')&&$('.hero'))new IntersectionObserver(([entry])=>$('.wa').classList.toggle('visible',!entry.isIntersecting)).observe($('.hero'))
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
if($('#flow')){
 const load=async()=>{
   const model=await action('context')
   const mod=await (route==='administration'?import('./team.js'):route==='compte'?import('./account.js'):import('./booking.js'))
   $('#flow').removeAttribute('aria-busy')
   await mod.init(model)
 }
 load().catch(err=>{$('#flow').textContent=err.message;$('#flow').removeAttribute('aria-busy')})
}
export function screen(body,focus=true){
 const root=$('#flow')
 root.innerHTML=body
 if(focus){const el=root.querySelector('h2');if(el){el.tabIndex=-1;el.focus({preventScroll:true})}window.scrollTo(0,0)}
}
export function listen(click,form){
 const run=async(el,fn)=>{
  if(!el||el.disabled||el.dataset.busy)return
  el.dataset.busy='yes';el.setAttribute('aria-busy','true')
  try{await fn()}catch(e){notice(e.message)}finally{delete el.dataset.busy;el.removeAttribute('aria-busy')}
 }
 document.addEventListener('click',e=>{const el=e.target.closest('[data-do]');if(el)run(el,()=>click(el.dataset.do,el.dataset.key,el))})
 document.addEventListener('submit',e=>{e.preventDefault();const el=e.target;run(el,()=>form(el.getAttribute('id'),data(el),el))})
}
export async function download(kind,id,secret,billing){
 const response=await fetch('/api/pdf',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,id,secret,lang,billing})})
 if(!response.ok)throw Error((await response.json()).error)
 const url=URL.createObjectURL(await response.blob())
 const a=document.createElement('a');a.href=url;a.download='EcoLav-'+kind+'-'+id+'.pdf';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function go(id,secret){
 sessionStorage.setItem('visit',JSON.stringify({id,secret}))
 location.href=href('suivi')+'#'+id+(secret?'.'+secret:'')
}
export const logout=async()=>{await api('logout',{});sessionStorage.removeItem('visit');draft(null);location.assign(href())}
window.addEventListener('pageshow',e=>{if(e.persisted&&$('#flow'))location.reload()})

