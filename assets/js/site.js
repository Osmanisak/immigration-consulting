/* Immigration Consulting – fælles scripts (DA + EN) */
document.documentElement.classList.add('js');

(function(){
  const isEn = document.documentElement.lang === 'en';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Keep the copyright year current without changing company founding dates.
  const updateCopyrightYear = () => {
    const year = new Date().getFullYear();
    document.querySelectorAll('.footer-bottom span').forEach(el => {
      for (const node of el.childNodes) {
        if (node.nodeType === 3) node.nodeValue = node.nodeValue.replace(/©\s*\d{4}(?=\s+Immigration Consulting)/g, '© ' + year);
      }
    });
  };
  updateCopyrightYear();
  window.addEventListener('pageshow', updateCopyrightYear);
  document.addEventListener('visibilitychange', updateCopyrightYear);

  // Header-skygge ved scroll
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, {passive:true});

  // Sprog-klode (toggle)
  const langSwitch = document.getElementById('langSwitch');
  if(langSwitch){
    const btn = langSwitch.querySelector('.lang-btn');
    const open = (o) => { langSwitch.classList.toggle('open', o); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); };
    btn.addEventListener('click', () => open(!langSwitch.classList.contains('open')));
    document.addEventListener('click', e => { if(!langSwitch.contains(e.target)) open(false); });
    document.addEventListener('keydown', e => { if(e.key === 'Escape') open(false); });
  }

  // Mobil drawer
  const drawer = document.getElementById('drawer');
  const backdrop = document.getElementById('backdrop');
  const menuBurger = document.getElementById('menuBurger');
  function toggleDrawer(state){
    if(!drawer) return;
    const open = typeof state === 'boolean' ? state : !drawer.classList.contains('open');
    drawer.classList.toggle('open', open);
    backdrop && backdrop.classList.toggle('show', open);
    if(menuBurger) menuBurger.setAttribute('aria-expanded', open ? 'true' : 'false');
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';
    if(open){ const first = drawer.querySelector('a,button'); first && first.focus(); }
    else if(menuBurger && drawer.contains(document.activeElement)){ menuBurger.focus(); }
  }
  window.toggleDrawer = toggleDrawer;
  if(menuBurger) menuBurger.addEventListener('click', () => toggleDrawer());
  if(backdrop) backdrop.addEventListener('click', () => toggleDrawer(false));
  document.querySelectorAll('[data-drawer-close]').forEach(el => el.addEventListener('click', () => toggleDrawer(false)));
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && drawer && drawer.classList.contains('open')) toggleDrawer(false); });

  // Fade-in ved scroll
  const revealEls = document.querySelectorAll('.reveal, .process');
  if('IntersectionObserver' in window && !reduceMotion.matches){
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if(en.isIntersecting){
          en.target.classList.add(en.target.classList.contains('process') ? 'in-view' : 'in');
          io.unobserve(en.target);
        }
      });
    }, {threshold:.15, rootMargin:'0px 0px -40px 0px'});
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in', 'in-view'));
  }

  // Branche-slider med manuel navigation
  document.querySelectorAll('[data-slider]').forEach(root => {
    const track = root.querySelector('.slider');
    const prev = root.querySelector('[data-prev]');
    const next = root.querySelector('[data-next]');
    const bar = root.querySelector('.slider-progress span');
    if(!track) return;
    const step = () => {
      const card = track.querySelector('.industry');
      return card ? card.getBoundingClientRect().width + 20 : track.clientWidth * .8;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const nav = root.querySelector('.slider-nav');
      const progress = root.querySelector('.slider-progress');
      if(nav) nav.hidden = max <= 4;
      if(progress) progress.hidden = max <= 4;
      if(prev) prev.disabled = track.scrollLeft <= 4;
      if(next) next.disabled = track.scrollLeft >= max - 4;
      if(bar){
        const ratio = track.clientWidth / track.scrollWidth;
        bar.style.width = Math.max(ratio * 100, 12) + '%';
        bar.style.transform = 'translateX(' + (max > 0 ? (track.scrollLeft / max) * ((1 / Math.max(ratio, .12)) - 1) * 100 : 0) + '%)';
      }
    };
    const go = dir => track.scrollBy({left: dir * step(), behavior: reduceMotion.matches ? 'auto' : 'smooth'});
    prev && prev.addEventListener('click', () => go(-1));
    next && next.addEventListener('click', () => go(1));
    track.addEventListener('keydown', e => {
      if(e.key === 'ArrowRight'){ e.preventDefault(); go(1); }
      if(e.key === 'ArrowLeft'){ e.preventDefault(); go(-1); }
    });
    track.addEventListener('scroll', update, {passive:true});
    window.addEventListener('resize', update);
    update();
  });

  // Inline Netlify success (ingen redirect)
  function encodeFormData(fd){
    const p = new URLSearchParams();
    for(const [k, v] of fd.entries()) p.append(k, v);
    return p.toString();
  }
  document.addEventListener('submit', async function(e){
    const form = e.target;
    if(!(form instanceof HTMLFormElement)) return;
    if(!form.matches('form[data-inline-success][method="POST"]')) return;
    e.preventDefault();

    const successBox = form.querySelector('.form-success');
    const submitBtn = form.querySelector('button[type="submit"]');
    const fd = new FormData(form);
    if(!fd.get('form-name')){
      const fn = form.getAttribute('name');
      if(fn) fd.append('form-name', fn);
    }

    if(submitBtn) submitBtn.disabled = true;
    if(successBox) successBox.hidden = true;
    try{
      const cloudflare = location.hostname.endsWith('.workers.dev') || ['immigration-consulting.dk','www.immigration-consulting.dk'].includes(location.hostname);
      fd.set('language', isEn ? 'en' : 'da');
      const res = await fetch(cloudflare ? '/api/contact' : '/', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: encodeFormData(fd)
      });
      if(res.ok && (!cloudflare || (await res.json()).ok === true)){
        document.dispatchEvent(new Event('ic:lead-success'));
        form.reset();
        if(successBox){
          successBox.hidden = false;
          successBox.scrollIntoView({behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center'});
        }
      } else {
        alert((isEn ? 'Something went wrong while sending. Please try again in a moment.' : 'Der skete en fejl ved afsendelse. Prøv igen om et øjeblik.') + (cloudflare ? ' (HTTP ' + res.status + ')' : ''));
      }
    } catch(err){
      alert(isEn ? 'The form could not be sent right now. Check your connection and try again.' : 'Kunne ikke sende formularen lige nu. Tjek din forbindelse og prøv igen.');
    } finally {
      if(submitBtn) submitBtn.disabled = false;
    }
  }, {capture: true});
})();

/* Optional analytics: no Google requests before explicit consent. */
(function(){
  const id = 'G-BX0PVTF3NX', key = 'ic_analytics_consent_v1';
  const en = document.documentElement.lang === 'en';
  const production = ['immigration-consulting.dk','www.immigration-consulting.dk'].includes(location.hostname);
  let choice = null, loaded = false;
  try { const saved = JSON.parse(localStorage.getItem(key)); if(saved && Date.now() - saved.time < 180*86400000 && ['yes','no'].includes(saved.value)) choice = saved.value; } catch(e){}
  window['ga-disable-'+id] = true;
  function cleanCookies(){
    document.cookie.split(';').forEach(part=>{
      const name=part.split('=')[0].trim();
      if(/^_ga(?:_|$)/.test(name)) ['', '; domain='+location.hostname, '; domain=.immigration-consulting.dk'].forEach(domain=>{
        document.cookie=name+'=; Max-Age=0; path=/; SameSite=Lax'+domain;
      });
    });
  }
  function start(){
    if(!production || choice !== 'yes' || loaded) return;
    loaded=true; window['ga-disable-'+id]=false;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js',new Date());
    const safePaths=['/','/index.html','/ydelser','/ydelser.html','/om-os','/om-os.html','/kontakt','/kontakt.html','/en/','/en/index.html','/en/services','/en/services.html','/en/about','/en/about.html','/en/contact','/en/contact.html'];
    const safeUrl=location.origin+(safePaths.includes(location.pathname)?location.pathname:'/');
    let ref=''; try { if(document.referrer) ref=new URL(document.referrer).origin+'/'; } catch(e){}
    window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:safeUrl,page_referrer:ref, cookie_expires:15552000,cookie_update:false});
    window.gtag('event','page_view',{page_location:safeUrl,page_referrer:ref});
    const script=document.createElement('script'); script.async=true; script.src='https://www.googletagmanager.com/gtag/js?id='+id; script.referrerPolicy='no-referrer'; document.head.appendChild(script);
  }
  const panel=document.createElement('section');
  panel.setAttribute('aria-label',en?'Cookie preferences':'Cookieindstillinger');
  panel.style.cssText='position:fixed;bottom:16px;left:16px;right:16px;max-width:380px;box-sizing:border-box;z-index:10000;background:#fff;color:#172d26;border:1px solid #b8c9bf;border-radius:10px;padding:12px;box-shadow:0 4px 18px #0002;font:inherit;font-size:13px;line-height:1.4;max-height:60vh;overflow:auto';
  const heading=document.createElement('h2'); heading.textContent=en?'Your cookie choices':'Dine cookievalg'; heading.style.cssText='font-size:16px;margin:0 0 5px';
  const p=document.createElement('p'); p.textContent=en?'Google Analytics measures visits and contact requests with your consent. Google receives usage data and technical identifiers, not form contents. Cookies and your choice last up to six months. Withdraw consent via Cookie settings.':'Med dit samtykke måler Google Analytics besøg og henvendelser. Google modtager brugsdata og tekniske identifikatorer, ikke formularindhold. Cookies og dit valg gemmes i op til seks måneder. Træk samtykke tilbage via Cookieindstillinger.';
  const link=document.createElement('a'); link.href='https://policies.google.com/privacy'; link.textContent=en?'Google privacy information':'Googles privatlivspolitik'; link.target='_blank'; link.rel='noopener noreferrer';
  const actions=document.createElement('div'); actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:8px';
  const button=(label)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='font:inherit;background:#fff;color:#172d26;border:1px solid #315c49;border-radius:6px;padding:8px 10px;cursor:pointer';return b;};
  const yes=button(en?'Accept analytics':'Accepter statistik'), no=button(en?'Reject analytics':'Afvis statistik');
  const settings=button(en?'Cookie settings':'Cookieindstillinger');
  function choose(value){
    const wasLoaded=loaded; choice=value;
    try{localStorage.setItem(key,JSON.stringify({value,time:Date.now()}));}catch(e){}
    panel.hidden=true; settings.focus({preventScroll:true});
    if(value==='yes') start();
    else {window['ga-disable-'+id]=true;cleanCookies();if(wasLoaded) location.reload();}
  }
  yes.addEventListener('click',()=>choose('yes'));no.addEventListener('click',()=>choose('no'));
  settings.addEventListener('click',()=>{panel.hidden=false;yes.focus();});
  actions.append(yes,no);panel.append(heading,p,link,actions);
  const footer=document.querySelector('.footer-bottom')||document.querySelector('footer')||document.body;
  footer.appendChild(settings);document.body.appendChild(panel);panel.hidden=choice!==null;
  if(choice==='yes') start(); else cleanCookies();
  window.addEventListener('storage',e=>{if(e.key===key) location.reload();});
  document.addEventListener('ic:lead-success',()=>{
    if(production && choice==='yes' && loaded && typeof window.gtag==='function') window.gtag('event','generate_lead');
  });
})();
