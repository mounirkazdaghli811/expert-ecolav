import {L,api,button,notice} from './main.js'
const {t,href}=L
export const forgot=t('Mot de passe oublié ?','Forgot password?','Password dimenticata?','نسيت كلمة المرور؟')
export function recovery(){
 return '<div class="stack"><p>'+t(
 'Appelez la station pour réinitialiser votre mot de passe après vérification de votre identité. Revenez ensuite ici pour vous connecter.',
 'Call the station to reset your password after identity verification. Then return here to sign in.',
 'Chiama la stazione per reimpostare la password dopo la verifica dell’identità. Poi torna qui per accedere.',
 'اتصل بالمحطة لإعادة تعيين كلمة المرور بعد التحقق من هويتك، ثم عد لتسجيل الدخول.'
 )+'</p><a class="main" href="tel:+21654459463">+216 54 459 463</a></div>'
}
export function choices(){
 return '<div class="stack" role="status"><strong>'+t('Ce numéro est déjà associé à un compte.','This number already has an account.','Questo numero è già associato a un account.','هذا الرقم مرتبط بحساب موجود.')+'</strong>'+
 '<div class="actions">'+button('existing-login',t('Se connecter','Sign in','Accedi','تسجيل الدخول'),'',true)+button('existing-reset',t('Réinitialiser le mot de passe','Reset password','Reimposta password','إعادة تعيين كلمة المرور'))+'</div></div>'
}
export function watchPhone(save=()=>{}){
 const cache=new WeakMap()
 async function check(input){
  const form=input.form,raw=input.value.trim(),target=form.querySelector('[data-account-choice]')
  const digits=raw.replace(/[\s.()-]/g,'')
  if(!/^(?:(?:\+|00)?216)?\d{8}$/.test(digits))return false
  if(cache.get(input)?.raw===raw)return cache.get(input).promise
  const promise=api('client-entry',{phone:raw}).then(({status})=>{
   if(!form.isConnected||input.value.trim()!==raw)return false
   target.innerHTML=status==='active'?choices():''
   return status==='active'
  }).catch(err=>{cache.delete(input);throw err})
  cache.set(input,{raw,promise})
  return promise
 }
 document.addEventListener('input',e=>{
  const input=e.target,form=input.form
  if(!form?.matches('#details,#register'))return
  save(form)
  if(input.name!=='phone')return
  form.querySelector('[data-account-choice]').replaceChildren()
  cache.delete(input)
  clearTimeout(input.checkTimer)
  input.checkTimer=setTimeout(()=>{if(input.isConnected)check(input).catch(err=>notice(err.message))},400)
 })
 return check
}
export function openAccount(op,number){
 sessionStorage.setItem('account-phone',number)
 location.assign(href('compte')+(op==='existing-reset'?'#reset':''))
}
