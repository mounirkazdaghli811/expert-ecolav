import {cars} from './car-data.js'
export const categories=['Citadine','Berline','SUV','4x4','Utilitaire','Autre']
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}+]/gu,'')
const fullIndex=new Map(),shortIndex=new Map(),entries=[]
function entry(make,model,category,source,full=make+' '+model){
 const alternatives=[]
 if(make==='Volkswagen')alternatives.push('VW '+model)
 if(make==='Mercedes-Benz')alternatives.push('Mercedes '+model,'Benz '+model,'MB '+model)
 if(make==='SsangYong')alternatives.push('KGM '+model)
 if(make==='Great Wall'||make==='Haval')alternatives.push('GWM '+model)
 if(make==='BMW'&&model.startsWith('Série '))alternatives.push('BMW '+model.slice(6)+' Series',model.slice(6)+' Series')
 if(make==='Mercedes-Benz'&&model.startsWith('Classe '))alternatives.push('Mercedes '+model.slice(7)+' Class','Mercedes-Benz '+model.slice(7)+' Class')
 if(make==='Land Rover')alternatives.push(model.replace('Range Rover','Range'))
 if(/^(Golf|Polo|Clio|Mégane) [1-8]$/.test(model)){
  const roman=model.slice(0,-1)+['','I','II','III','IV','V','VI','VII','VIII'][+model.at(-1)]
  alternatives.push(roman,make+' '+roman)
 }
 const words=[full,model,...alternatives].map(norm).filter(Boolean)
 const parts=model.split(/\s+/).slice(1).map(norm).filter(Boolean)
 return {make,model,category,full,source,words,parts}
}
for(const [make,model,i,source] of cars){
 const e=entry(make,model,categories[i],source)
 entries.push(e)
 fullIndex.set(norm(e.full),e)
 const k=norm(model)
 shortIndex.set(k,shortIndex.has(k)?null:e)
}
const makes=[...new Set(entries.map(x=>x.make))].sort((a,b)=>b.length-a.length)
const cached=new WeakMap()
function additions(cfg){
 const list=cfg.extraModels
 if(!list?.length)return []
 if(!cached.has(list))cached.set(list,list.map(({full,category})=>{
  const make=makes.find(m=>full.toLowerCase().startsWith(m.toLowerCase()+' '))||full.split(' ')[0]
  return entry(make,full.slice(make.length).trim()||make,category,-1,full)
 }))
 return cached.get(list)
}
function classified(e,cfg){
 const override=e&&cfg.modelCategories?.[e.full]
 return categories.includes(override)?{...e,category:override}:e
}
export function lookup(model,cfg={}){
 const k=norm(model)
 if(!k)return
 return classified(additions(cfg).find(x=>x.words[0]===k)||fullIndex.get(k)||shortIndex.get(k)||undefined,cfg)
}
export function suggest(query,cfg={},filter='',limit=15){
 const q=norm(query)
 if(!q&&!filter)return []
 const tokens=String(query).split(/\s+/).map(norm).filter(Boolean)
 const hits=[],extra=additions(cfg),seen=new Set()
 function include(e){
  if(filter&&classified(e,cfg).category!==filter)return
  const w=e.words
  let score
  if(!q)score=4
  else if(w[0]===q)score=0
  else if(w[1]===q)score=1
  else if(w.some(v=>v.startsWith(q)))score=2
  else if(e.parts.some(v=>v.startsWith(q)))score=3
  else if(tokens.length>1&&tokens.every(t=>w.some(v=>v.startsWith(t))||e.parts.some(v=>v.startsWith(t))))score=4
  else return
  if(seen.has(w[0]))return
  seen.add(w[0])
  hits.push({e,rank:score*10+e.source})
 }
 extra.forEach(include)
 entries.forEach(include)
 return hits.sort((a,b)=>a.rank-b.rank).slice(0,limit).map(x=>classified(x.e,cfg))
}
export const vehicleCount=entries.length
export function categoryDenied(cfg,category,id){
 const rules=cfg.categoryExclusions||{}
 return categories.includes(category)?!!rules[category]?.includes(id):
  Object.values(rules).some(ids=>ids.includes(id))
}
export function unavailable(cfg,model,id,category=''){
 const match=lookup(model,cfg)
 if(categoryDenied(cfg,match?.category||category,id))return true
 return match?!!cfg.exclusions?.[match.full]?.includes(id):
  Object.values(cfg.exclusions||{}).some(ids=>ids.includes(id))
}
export function checkServices(cfg,model,lines,category=''){
 const actual=categoryOf(model,category,cfg)
 const blocked=lines.filter(s=>categoryDenied(cfg,actual,s.id))
 if(actual&&blocked.length)throw Error('Prestations indisponibles pour la catégorie '+actual+' : '+blocked.map(x=>x.name).join(', '))
 const denied=lines.filter(s=>unavailable(cfg,model,s.id,actual))
 if(denied.length)throw Error(lookup(model,cfg)?
  'Prestations indisponibles pour ce modèle : '+denied.map(x=>x.name).join(', '):
  'Sélectionnez un modèle du catalogue pour cette prestation.')
}
export function categoryOf(model,fallback='',cfg={}){
 return lookup(model,cfg)?.category||(categories.includes(fallback)?fallback:'')
}
export function priced(lines,settings,category){
 return lines.map(line=>({...line,price:settings.rates?.[line.id]?.[category]??line.price}))
}
