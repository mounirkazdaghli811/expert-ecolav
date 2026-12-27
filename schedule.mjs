export const normal=plate=>String(plate||'').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
export const holdMinutes=(gap,options={})=>Math.max(0,Math.min(gap-15,gap>1440?(options.long??30):gap>=60?(options.medium??15):(options.short??5)))
export function priceFor(total,points,date,config){
 const tier=points>=250?15:points>=100&&new Date(date+'T12:00Z').getUTCDay()===3?10:0
 const promotion=config.promo||0
 const percent=config.combine?Math.min(config.cap,tier+promotion):Math.max(tier,promotion)
 return total-Math.round(total*percent/100)
}
export function calendar(now,date,duration,occupied,{open,close,grid}){
 if(date<now.date||duration<1||duration>close-open)return []
 const earliest=date===now.date?Math.max(open,now.minute+15):open
 const primary=[open,510,600,720,840,960]
 const candidates=new Set([...primary,open])
 for(let at=open;at+duration<=close;at+=grid)candidates.add(at)
 if(duration<=30&&occupied.some(o=>o.released))candidates.add(earliest)
 const result=[]
 for(const start of [...candidates].sort((a,b)=>a-b)){
   const end=start+duration
   if(start<earliest||end>close)continue
   const choices=[]
   for(const lane of [1,2]){
     const rows=occupied.filter(r=>r.lane===lane)
     if(rows.some(r=>start<r.end&&end>r.start))continue
     const gap=[start-Math.max(open,...rows.filter(r=>r.end<=start).map(r=>r.end)), Math.min(close,...rows.filter(r=>r.start>=end).map(r=>r.start))-end]
     choices.push({lane,waste:gap.reduce((a,n)=>a+(n<30?n:0),0)})
   }
   if(choices.length)result.push({start,primary:primary.includes(start),lanes:choices.sort((a,b)=>a.waste-b.waste||a.lane-b.lane).map(x=>x.lane)})
 }
 return result
}
