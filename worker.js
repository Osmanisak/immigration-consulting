export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/contact') return env.ASSETS.fetch(request);
  const reply = (status, ok=false) => Response.json({ok}, {status, headers:{'Cache-Control':'no-store'}});
  if(request.method !== 'POST') return reply(405);
  if(request.headers.get('Origin') !== url.origin) return reply(403);
  if(!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return reply(415);
  if(!env.RESEND_API_KEY) return reply(503);
  try {
   const reader=request.body.getReader(); let size=0; const decoder=new TextDecoder(); let body='';
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>24000){await reader.cancel();return reply(413);}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();
   const p=new URLSearchParams(body);
   if(p.get('bot-field')) return reply(400);
   const get=(a,b)=> (p.get(a)||p.get(b)||'').trim();
   const name=get('navn','name'), email=get('email','email'), company=get('firma','company'), phone=get('telefon','phone'), message=get('besked','message');
   if(!name||name.length>200||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||company.length>250||phone.length>80||message.length>5000) return reply(400);
   const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'Immigration Consulting <kontakt@mail.immigration-consulting.dk>',to:['info@immigration-consulting.dk'],reply_to:email,subject:'Ny henvendelse fra hjemmesiden',text:['Navn: '+name,'E-mail: '+email,'Virksomhed: '+company,'Telefon: '+phone,'','Besked:',message].join('\n')})});
   if(!result.ok) return reply(502);
   const data=await result.json(); return data.id?reply(200,true):reply(502);
  }catch{return reply(502);}
 }
};