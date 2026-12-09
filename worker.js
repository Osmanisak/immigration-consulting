export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/contact') return env.ASSETS.fetch(request);
  const reply = (status, ok=false) => Response.json({ok}, {status, headers:{'Cache-Control':'no-store'}});
  if(request.method !== 'POST') return reply(405);
  if(request.headers.get('Origin') !== url.origin) return reply(403);
  if(!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return reply(415);
  if(!env.RESEND_API_KEY || !env.CONTACT_IP_LIMIT || !env.CONTACT_EMAIL_LIMIT) return reply(503);
  try {
   const ip=request.headers.get('CF-Connecting-IP');
   if(!ip || !(await env.CONTACT_IP_LIMIT.limit({key:ip})).success) return reply(429);
   const reader=request.body.getReader(); let size=0; const decoder=new TextDecoder(); let body='';
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>24000){await reader.cancel();return reply(413);}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();
   const p=new URLSearchParams(body);
   if(p.get('bot-field')) return reply(400);
   const get=(a,b)=> (p.get(a)||p.get(b)||'').trim();
   const name=get('navn','name'), email=get('email','email'), company=get('firma','company'), phone=get('telefon','phone'), message=get('besked','message');
   if(!message||!name||name.length>200||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||company.length>250||phone.length>80||message.length>5000) return reply(400);
   if(!(await env.CONTACT_EMAIL_LIMIT.limit({key:email.toLowerCase()})).success) return reply(429);
   const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'Immigration Consulting <kontakt@mail.immigration-consulting.dk>',to:['info@immigration-consulting.dk'],reply_to:email,subject:'Ny henvendelse fra hjemmesiden',text:['Navn: '+name,'E-mail: '+email,'Virksomhed: '+company,'Telefon: '+phone,'','Besked:',message].join('\n')})});
   if(!result.ok) return reply(502);
   const data=await result.json(); if(!data.id) return reply(502);
   const en=p.get('language')==='en';
   const subject=en?'Thank you for contacting Immigration Consulting':'Tak for jeres henvendelse – Immigration Consulting';
   const intro=en?'We have received your message and will get back to you within one business day.':'Vi har modtaget jeres besked og vender tilbage inden for én hverdag.';
   const heading=en?'Preparing for our conversation':'Forberedelse til vores samtale';
   const items=en?['Employee nationality and job title.','Employment contract, salary and working hours.','Any existing residence and work permit and its expiry date.','Any correspondence from SIRI and relevant deadlines.']:['Medarbejderens nationalitet og stilling.','Ansættelseskontrakt, løn og arbejdstid.','Eventuel eksisterende opholds- og arbejdstilladelse samt udløbsdato.','Eventuelle henvendelser fra SIRI og relevante svarfrister.'];
   const privacy=en?'For data protection reasons, please do not send passports, personal identification numbers or other confidential documents until we have agreed on a secure method.':'Af hensyn til databeskyttelse bedes I vente med at fremsende pas, CPR-numre og andre fortrolige dokumenter, indtil vi har aftalt en sikker fremgangsmåde.';
   const prep=en?'Please have the following information ready if relevant to your case:':'I må gerne have følgende oplysninger klar, hvis de er relevante for jeres sag:';
   const closing=en?'Kind regards':'Med venlig hilsen';
   const tagline=en?'Your shortcut to work permits':'Din genvej til arbejdstilladelse';
   const signature='Immigration Consulting\n'+tagline+'\n+45 71 34 18 35\ninfo@immigration-consulting.dk\nhttps://immigration-consulting.dk';
   const plain=[intro,heading,prep,...items.map(x=>'- '+x),privacy,closing,signature].join('\n\n');
   const html='<div style="font-family:Arial,sans-serif;color:#173b32;max-width:600px;margin:auto"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#173b32;border-collapse:separate"><tr><td style="padding:20px 0 20px 20px;width:54px"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td width="46" height="46" align="center" bgcolor="#e5f8ef" style="border-radius:14px;color:#173b32;font-family:Arial,sans-serif;font-size:17px;font-weight:800">IC</td></tr></table></td><td style="padding:20px 16px 20px 8px;font-family:Arial,sans-serif;color:#ffffff;font-size:19px;font-weight:bold">Immigration Consulting<br><span style="font-size:13px;color:#34d399;font-weight:bold">'+tagline+'</span></td></tr></table><div style="padding:24px;border:1px solid #e4e8e4"><p>'+intro+'</p><h2 style="font-size:18px">'+heading+'</h2><p>'+prep+'</p><ul>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul><p>'+privacy+'</p><p>'+closing+'</p><table role="presentation" cellspacing="0" cellpadding="0"><tr><td width="38" height="38" align="center" bgcolor="#e5f8ef" style="border-radius:10px;color:#173b32;font-family:Arial,sans-serif;font-size:14px;font-weight:bold">IC</td><td style="padding-left:10px;color:#173b32;font-family:Arial,sans-serif;font-size:15px;font-weight:bold">Immigration Consulting<br><span style="font-size:11px;color:#087c58">'+tagline+'</span></td></tr></table><p style="font-size:13px;line-height:1.6">+45 71 34 18 35<br><a href="mailto:info@immigration-consulting.dk">info@immigration-consulting.dk</a><br><a href="https://immigration-consulting.dk">immigration-consulting.dk</a></p></div></div>';
   try { await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'Immigration Consulting <kontakt@mail.immigration-consulting.dk>',to:[email],reply_to:'info@immigration-consulting.dk',subject,text:plain,html})}); } catch {}
   return reply(200,true);
  }catch{return reply(502);}
 }
};