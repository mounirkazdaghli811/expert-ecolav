import {resolveAIAction} from './admin-ai-actions.js?v=2';
export async function showAdminAI({screen,api,esc,openTarget,openCustomer,openReceipt,downloadBusiness,language}){
 const it=language()==='it',t=(fr,italian)=>it?italian:fr;
 screen('adminAI',`
  <div class="hero"><div class="eyebrow">Administration</div>
   <h1 data-no-translate>EcoLav AI</h1>
   <p>${t('Assistant de gestion','Assistente gestionale')}</p>
  </div>
  <section class="card ai-panel stack">
   <div id="aiStatus" class="notice" role="status" data-no-translate>${t('Vérification de la configuration…','Verifica della configurazione…')}</div>
   <div id="aiProviders" class="muted" data-no-translate></div>
   <details data-no-translate>
    <summary>${t('Quelles données sont envoyées ?','Quali dati vengono inviati?')}</summary>
    <p>${t('Le service sélectionné reçoit la commande, jusqu’à six messages récents, la date et le catalogue. En cas d’échec, le service suivant reçoit la même demande. Seul Groq reçoit les enregistrements. Vérifiez la transcription avant l’envoi.',
           'Il servizio selezionato riceve il comando, fino a sei messaggi recenti, la data e il catalogo. Se non risponde, il servizio successivo riceve la stessa richiesta. Solo Groq riceve le registrazioni. Controlla la trascrizione prima di inviarla.')}</p>
   </details>
   <div id="aiLog" class="ai-log" role="log" aria-live="polite"></div>
   <div id="aiReview"></div>
   <form id="aiForm" class="stack">
    <label>${t('Votre commande','Il tuo comando')}
     <textarea id="aiInput" rows="3" maxlength="2000" placeholder="${t('Ex. Combien ai-je encaissé aujourd’hui ?','Es. Quanto ho incassato oggi?')}" required></textarea>
    </label>
    <small class="muted">${t('Ne saisissez ni mot de passe ni clé API. Vérifiez chaque opération avant de la confirmer.',
      'Non inserire password o chiavi API. Verifica ogni operazione prima di confermarla.')}</small>
    <div class="ai-controls">
     <button class="primary" id="aiSend" type="submit" disabled>${t('Envoyer','Invia')}</button>
     <button class="outline" id="aiMic" type="button" hidden disabled>${t('Microphone','Microfono')}</button>
     <label id="aiAudioOptions" hidden>${t('Langue audio','Lingua audio')}
      <select id="aiLanguage"><option value="">Auto</option><option value="ar">Tunisien / العربية</option><option value="fr">Français</option><option value="en">English</option><option value="de">Deutsch</option><option value="it">Italiano</option></select>
     </label>
    </div>
    <button type="button" class="outline" id="aiClear">${t('Nouvelle conversation','Nuova conversazione')}</button>
   </form>
   <details><summary>${t('Exemples de commandes','Esempi di comandi')}</summary><div id="aiExamples" class="ai-examples"></div></details>
  </section>`);
 const $=s=>document.querySelector(s),root=$('#aiLog'),input=$('#aiInput'),review=$('#aiReview'),status=$('#aiStatus'),send=$('#aiSend'),mic=$('#aiMic'),clear=$('#aiClear');
 let history=[],ready=false,voice=false,busy=false,recording=null,request=0;
 let initialStatus='';
 function report(intent){
  if(!intent.provider)return;
  const route=intent.attempted?.length>1 ? intent.attempted.join(' → ') : intent.provider;
  status.textContent=t('Commande traitée par ','Comando elaborato da ')+intent.provider+
   (intent.attempted?.length>1 ? ' · '+t('Relais automatique','Passaggio automatico')+' · '+route : '');
 }
 const alive=()=>root.isConnected;
 function add(role,text){if(!alive())return;const el=document.createElement('div');el.className='ai-message '+(role==='user'?'ai-user':'ai-assistant');el.textContent=text;el.setAttribute('data-no-translate','');root.append(el);root.scrollTop=root.scrollHeight;}
 function update(){if(!alive())return;send.disabled=!ready||busy||!!recording;mic.disabled=!voice||busy;mic.hidden=!voice;$('#aiAudioOptions').hidden=!voice;$('#aiLanguage').disabled=busy||!!recording;clear.disabled=busy||!!recording;}
 function showResult(result){if(!alive())return;review.replaceChildren();add('assistant',result.title+(result.lines?.length?'\n'+result.lines.join('\n'):''));
  for(const link of result.links||[]){const b=document.createElement('button');b.type='button';b.className='outline';b.textContent=link.label;b.onclick=()=>link.type==='customer'?openCustomer(link.value):openTarget(link.value);review.append(b);}
  for(const choice of result.choices||[]){const b=document.createElement('button');b.type='button';b.className='outline';b.textContent=choice.label;b.onclick=async()=>{if(busy)return;busy=true;update();review.querySelectorAll('button').forEach(x=>x.disabled=true);try{const m=await api('meta');const next=await resolveAIAction(choice.action,api,m.now.date);showResult(next);}catch(e){add('assistant',e.message);review.replaceChildren()}finally{busy=false;update()}};review.append(b);}
  if(result.receipt){const b=document.createElement('button');b.type='button';b.className='primary';b.textContent=t('Afficher / imprimer le reçu','Mostra / stampa ricevuta');b.onclick=()=>openReceipt([result.receipt]);review.append(b);}
  if(result.download){const b=document.createElement('button');b.type='button';b.className='primary';b.textContent=t('Télécharger le fichier Excel','Scarica il file Excel');b.onclick=async()=>{if(busy)return;busy=true;update();b.disabled=true;try{await downloadBusiness();add('assistant',t('Export téléchargé.','Esportazione scaricata.'))}catch(e){add('assistant',e.message)}finally{busy=false;b.disabled=false;update()}};review.append(b);}
  if(result.execute){const p=document.createElement('p');p.textContent=t('Vérifiez les détails ci-dessus. Aucune modification n’a encore été effectuée.','Verifica i dettagli. Non è stata ancora effettuata alcuna modifica.');review.append(p);
   const yes=document.createElement('button'),no=document.createElement('button');yes.className='primary';no.className='outline';yes.textContent=t('Confirmer l’opération','Conferma operazione');no.textContent=t('Annuler','Annulla');yes.type=no.type='button';review.append(yes,no);
   no.onclick=()=>{review.replaceChildren();add('assistant',t('Opération annulée.','Operazione annullata.'))};
   yes.onclick=async()=>{if(busy)return;busy=true;yes.disabled=no.disabled=true;update();try{const message=await result.execute();add('assistant',message);history=[];}catch(e){add('assistant',e.message)}finally{busy=false;review.replaceChildren();update()}};
  }
 }
 const examples=['Combien ai-je encaissé aujourd’hui ?','Montre le planning de demain','Cherche le client Ahmed','Confirm payment for reservation #42, received 50 TND','Nheb na3mel réservation ba3d 5 nharat','Mostrami i clienti','Zeig mir den morgigen Terminplan'];
 for(const example of examples){const b=document.createElement('button');b.type='button';b.className='outline';b.textContent=example;b.setAttribute('data-no-translate','');b.onclick=()=>{input.value=example;input.focus()};$('#aiExamples').append(b);}
 $('#aiForm').onsubmit=async e=>{
  e.preventDefault();
  if(busy||!ready||!input.value.trim()||recording)return;
  const text=input.value.trim(),seq=++request;
  input.value='';review.replaceChildren();busy=true;update();add('user',text);
  status.textContent=t('Analyse de la commande…','Analisi del comando…');
  let interpreted=false;
  try{
   const intent=await api('admin/ai/chat','POST',{text,history:history.slice(-6)});
   if(!alive()||seq!==request)return;
   interpreted=true;report(intent);
   history.push({role:'user',content:text});
   if(intent.reply)history.push({role:'assistant',content:intent.reply});
   history=history.slice(-6);
   const now=await api('meta');
   const result=await resolveAIAction(intent,api,now.now.date);
   if(!alive()||seq!==request)return;
   showResult(result);
  }catch(e){
   if(!alive()||seq!==request)return;
   if(!interpreted){
    status.textContent=t('Commande non traitée','Comando non elaborato');
    if(!input.value)input.value=text;
   }
   add('assistant',e.message);
  }finally{busy=false;update()}
 };
 clear.onclick=()=>{if(busy||recording)return;request++;status.textContent=initialStatus;history=[];root.replaceChildren();review.replaceChildren();input.value='';add('assistant',t('Nouvelle conversation.','Nuova conversazione.'))};
 mic.onclick=async()=>{
  if(recording){recording.stop();return;}if(busy||!ready||!voice)return;
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){add('assistant',t('Microphone non pris en charge. Utilisez la saisie texte.','Microfono non supportato. Usa il testo.'));return;}
  busy=true;update();let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!alive()){stream.getTracks().forEach(t=>t.stop());return;}
   const choices=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'];const format=choices.find(x=>MediaRecorder.isTypeSupported(x));const rec=new MediaRecorder(stream,{...(format?{mimeType:format}:{}),audioBitsPerSecond:24000}),chunks=[];recording=rec;rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   let timer;rec.onstop=async()=>{clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());recording=null;if(!alive())return;busy=true;mic.textContent=t('Microphone','Microfono');update();try{const blob=new Blob(chunks,{type:rec.mimeType||format||'audio/webm'});if(blob.size>600000)throw Error('Enregistrement trop long.');const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob)});const result=await api('admin/ai/voice','POST',{audio:data,mime:blob.type,language:$('#aiLanguage').value});if(alive()){input.value=result.text;input.focus();add('assistant',t('Transcription prête. Corrigez-la si nécessaire, puis envoyez la commande.','Trascrizione pronta. Correggila se necessario, poi invia.'))}}catch(e){if(alive())add('assistant',e.message)}finally{busy=false;update()}};
   rec.onerror=()=>{if(rec.state!=='inactive')rec.stop();else stream.getTracks().forEach(t=>t.stop());};
   rec.start();timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},20000);mic.textContent=t('Arrêter l’enregistrement','Ferma registrazione');
  }catch(e){stream?.getTracks().forEach(t=>t.stop());add('assistant',t('Microphone indisponible : vérifiez les autorisations.','Microfono non disponibile: verifica i permessi.'))}finally{busy=false;update()}
 };
 update();
 try{
  const s=await api('admin/ai/status');if(!alive())return;
  ready=s.configured;voice=!!s.voice&&ready;
  const providers=s.providers||[];
  initialStatus=ready
    ? t('Texte · ','Testo · ')+(providers[0]||s.model)+(voice?t('   /   Voix · Groq Whisper','   /   Voce · Groq Whisper'):'')
    : t('Aucun fournisseur configuré sur le serveur.','Nessun servizio configurato sul server.');
  status.textContent=initialStatus;
  $('#aiProviders').textContent=providers.length>1
   ? t('En cas d’échec, la même demande passe au service suivant. ','In caso di errore, la stessa richiesta passa al servizio successivo. ')+providers.join(' → ')
   : '';
  add('assistant',ready?t('Bonjour ! Que puis-je faire pour la station ?','Ciao! Come posso aiutare la stazione?'):t('Ajoutez une clé API dans les paramètres de Render.','Aggiungi una chiave API nelle impostazioni di Render.'));
 }catch(e){if(alive())status.textContent=initialStatus=e.message}finally{update()}
}
