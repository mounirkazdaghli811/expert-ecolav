import {categories,lookup,suggest} from './vehicles.js'
import {esc,locale} from './shared.js'
const {t,row}=locale(document.documentElement.lang)
const labels=['Citadine|City car|Utilitaria|سيارة صغيرة','Berline|Sedan|Berlina|سيدان','SUV|SUV|SUV|رياضية','4×4|4WD|4×4|دفع رباعي','Utilitaire|Van|Furgone|نفعية','Autre|Other|Altro|أخرى'].map(row)
export const categoryLabel=c=>labels[categories.indexOf(c)]||''
const prompt=t('Choisissez un modèle dans la liste.','Select a model from the list.','Scegli un modello dalla lista.','اختر طرازًا من القائمة.')
let seq=0
export function badge(car){
 if(!car)return ''
 return '<div class="car-badge"><img src="/site/assets/car-'+car.category.toLowerCase()+'.svg" width="72" height="38" alt=""><span><bdi><strong>'+esc(car.make)+'</strong> '+esc(car.model)+'</bdi><small>'+categoryLabel(car.category)+'</small></span></div>'
}
export function searchBox(cfg,value='',key='vehicle_model',filter=''){
 const id='vehicle-'+(++seq),car=lookup(value,cfg)
 return `<div class="car-search" data-filter="${esc(filter)}">
 <div class="car-search-label"><label for="${id}">${t('Marque ou modèle','Make or model','Marca o modello','الماركة أو الطراز')}</label><a href="https://vehiclesdb.com" title="Vehicle data by VehiclesDB · CC BY 4.0" target="_blank" rel="noopener"><img src="/site/assets/vehiclesdb.png" width="24" height="24" alt="Vehicle data by VehiclesDB"></a></div>
 <input type="search" required maxlength="120" id="${id}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-list" autocomplete="off" spellcheck="false" value="${esc(car?.full||value)}" placeholder="${t('Ex. Clio, Golf, Toyota…','E.g. Clio, Golf, Toyota…','Es. Clio, Golf, Toyota…','مثلاً Clio، Golf، Toyota…')}">
 <input type="hidden" name="${key}" value="${esc(car?.full||'')}">
 <div role="listbox" id="${id}-list" hidden></div><div role="status">${badge(car)}</div></div>`
}
export function initSearch(config){
 const find=el=>el.closest('.car-search')
 function close(root){
  const input=root.querySelector('[role=combobox]')
  root.querySelector('[role=listbox]').hidden=true
  input.setAttribute('aria-expanded','false')
  input.removeAttribute('aria-activedescendant')
 }
 function show(input,limit=15){
  const root=find(input),list=root.querySelector('[role=listbox]'),status=root.querySelector('[role=status]')
  const filter=root.dataset.filter
  const matches=suggest(input.value,config(),filter,limit+1)
  root.dataset.limit=limit
  list.innerHTML=matches.slice(0,limit).map((e,i)=>`<button type="button" role="option" aria-selected="false" id="${input.id}-o${i}" tabindex="-1" data-car="${esc(e.full)}"><bdi>${esc(e.full)}</bdi><small>${categoryLabel(e.category)}</small></button>`).join('')+
    (matches.length>limit?'<button type="button" data-more>'+t('Voir plus','Show more','Mostra altri','المزيد')+'</button>':'')
  if(!root.querySelector('[type=hidden]').value)status.textContent=!matches.length&&input.value.trim()?t('Modèle absent ? Contactez la station pour le faire ajouter.','Missing model? Contact the station to add it.','Modello assente? Contatta la stazione.','لم تجد سيارتك؟ اتصل بالمحطة لإضافتها.'):''
  if(!matches.length&&input.value.trim()&&!root.querySelector('[type=hidden]').value){
   const link=document.createElement('a')
   link.href='tel:+21654459463';link.textContent=' +216 54 459 463';link.dir='ltr'
   status.append(link)
  }
  input.removeAttribute('aria-activedescendant')
  list.hidden=!matches.length
  input.setAttribute('aria-expanded',String(!list.hidden))
 }
 function choose(root,full){
  const car=lookup(full,config())
  if(!car)return
  const input=root.querySelector('[role=combobox]'),hidden=root.querySelector('[type=hidden]')
  input.value=hidden.value=car.full
  input.setCustomValidity('')
  root.querySelector('[role=status]').innerHTML=badge(car)
  close(root)
  hidden.dispatchEvent(new Event('change',{bubbles:true}))
 }
 document.addEventListener('input',e=>{
  const input=e.target,root=find(input)
  if(!root||input.type!=='search')return
  const hidden=root.querySelector('[type=hidden]')
  hidden.value=''
  input.setCustomValidity(input.value?prompt:'')
  show(input)
 })
 document.addEventListener('click',e=>{
  const root=find(e.target)
  for(const open of document.querySelectorAll('.car-search'))if(open!==root)close(open)
  if(!root)return
  const opt=e.target.closest('[data-car]'),input=root.querySelector('[role=combobox]')
  if(opt)choose(root,opt.dataset.car)
  else if(e.target.closest('[data-more]')){
    const list=root.querySelector('[role=listbox]'),top=list.scrollTop
    show(input,+root.dataset.limit+30);list.scrollTop=top
  }else if(e.target===input)show(input)
 })
 document.addEventListener('keydown',e=>{
  const input=e.target,root=find(input)
  if(!root||input.type!=='search'||e.isComposing)return
  const list=root.querySelector('[role=listbox]')
  if(e.key==='Escape'||e.key==='Tab'){if(!list.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation()}close(root);return}
  if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return
  if(list.hidden&&e.key==='Enter')return
  e.preventDefault()
  if(list.hidden)show(input)
  const opts=Array.from(list.querySelectorAll('[data-car]'))
  if(!opts.length)return
  const idx=opts.findIndex(o=>o.getAttribute('aria-selected')==='true')
  if(e.key==='Enter')return choose(root,opts[Math.max(0,idx)].dataset.car)
  const opt=opts[e.key==='ArrowDown'?(idx+1)%opts.length:idx<=0?opts.length-1:idx-1]
  opts.forEach(x=>x.setAttribute('aria-selected',String(x===opt)))
  input.setAttribute('aria-activedescendant',opt.id)
  opt.scrollIntoView({block:'nearest'})
 })
}
