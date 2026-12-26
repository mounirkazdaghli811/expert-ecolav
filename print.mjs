import {chromium} from 'playwright-core'
import fs from 'node:fs'
import QRCode from 'qrcode'
import {esc,locale,clock,brand} from './public/site/shared.js'
export async function documentPDF({r,kind,code,billing,lang},root){
 const {t,labels:l,money,name,date,duration,demo}=locale(lang)
 const title=kind==='booking'?l[12]:kind==='receipt'?t('Reçu','Receipt','Ricevuta','وصل الدفع'):t('Facture','Invoice','Fattura','فاتورة')
 const embed=file=>fs.readFileSync(root+'/public/site/assets/'+file).toString('base64')
 const html=`<!doctype html><html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}"><meta charset="utf-8"><style>
 @font-face{font-family:Body;src:url(data:font/woff2;base64,${embed('manrope.woff2')})}
 @font-face{font-family:Arabic;src:url(data:font/woff2;base64,${embed('arabic.woff2')})}
 body{font:15px/1.6 Body,Arabic,sans-serif;color:#0b1622;margin:0}header,article{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ccd5dc;padding:8px 0}
 strong{font-size:19px}h1{margin-bottom:0}img{width:82px}small{color:#475765}p{overflow-wrap:anywhere}section{break-inside:avoid}footer{margin-top:24px}
 </style><header><img src="data:image/webp;base64,${embed('seal.webp')}"><div><strong>${brand}</strong><br>Rue Taher Ben Fraj, Hammamet · +216 54 459 463</div><b>${demo}</b></header>
 <h1>${title} · ${kind==='invoice'?r.invoice:'#'+r.id}</h1>
 <p>${date(r.date,true)} · ${clock(r.start)} · ${duration(r.duration)} · ${t('Piste','Lane','Pista','المسار')} ${r.lane} · ${r.status==='cancelled'?t('Annulé','Cancelled','Annullata','ملغى'):r.paid_at?t('Payé','Paid','Pagato','مدفوع'):t('Confirmé','Confirmed','Confermato','مؤكد')}<br>${esc(r.vehicle)}<br>${esc(billing)}</p>
 ${r.items.map(i=>`<article><span>${name(i)}</span><b>${money(i.price)}</b></article>`).join('')}
 <section><article>${t('Remise','Discount','Sconto','تخفيض')} <b>− ${money(r.discount_amount)}</b></article><article>${t('Supplément','Extra','Supplemento','إضافة')} <b>${money(r.surcharge_amount)}</b></article>
 <article><strong>${t('Total','Total','Totale','المجموع')}</strong><strong>${money(r.total)}</strong></article>
 <p>${r.paid_at?`${esc(r.method||'Espèces')} · ${esc(r.paid_at)} · PAY-${r.id}<br>${t('Reçu','Received','Ricevuto','المبلغ المستلم')} ${money(r.cash_received)} · ${t('Monnaie','Change','Resto','الباقي')} ${money(r.cash_change)}`:''}</p></section>
 ${code?`<img style="width:135px" src="${await QRCode.toDataURL(code)}">`:''}
 <footer>${demo} · ${t('Sans valeur fiscale','Not a tax document','Senza valore fiscale','ليست وثيقة ضريبية')}</footer></html>`
 const chromiumBin=process.platform==="linux"?(await import("@sparticuz/chromium")).default:null; const browser=await chromium.launch(chromiumBin?{executablePath:await chromiumBin.executablePath(),args:chromiumBin.args}:{channel:"chrome",args:['--disable-background-networking','--disable-sync','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']})
 try{
  const page=await browser.newPage({offline:true})
  await page.route('**/*',r=>r.abort())
  await page.setContent(html);await page.evaluate(()=>document.fonts.ready)
  return await page.pdf({format:'A4',tagged:true,margin:{top:'18mm',bottom:'18mm',left:'17mm',right:'17mm'}})
 }finally{await browser.close()}
}
