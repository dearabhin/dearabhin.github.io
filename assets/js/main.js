(() => {
  'use strict';
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const root = document.documentElement, nav = $('#nav'), menu = $('#menu');
  function toggleMenu(open) {
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',open);
    menu.querySelector('use').setAttribute('href',open?'#i-close':'#i-menu');
  }
  menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggleMenu(false);menu.focus()}});
  const theme=$('#theme');
  function themeLabel(){
    const light=root.dataset.theme==='light';
    theme.setAttribute('aria-label',light?'Switch to dark theme':'Switch to light theme');
    theme.querySelector('use').setAttribute('href',light?'#i-moon':'#i-sun');
    $('meta[name=theme-color]').content=light?'#f8fbff':'#030507';
  }
  themeLabel();
  theme.onclick=()=>{
    root.dataset.theme=root.dataset.theme==='light'?'dark':'light';
    try{localStorage.setItem('theme',root.dataset.theme)}catch{}
    themeLabel();
  };
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
  function showTime(){$('#clock').textContent=clock.format(new Date())+' IST'}
  showTime();setInterval(showTime,10000);
  const sections=all('section.section'),links=all('nav a[href^="#"]'),bar=$('.progress');
  let pending=false;
  function update(){
    pending=false;
    bar.style.transform='scaleX('+scrollY/Math.max(1,root.scrollHeight-innerHeight)+')';
    let id='';
    for(const sec of sections)if(sec.getBoundingClientRect().top<innerHeight*.38)id=sec.id;
    if(scrollY+innerHeight>=root.scrollHeight-3)id='contact';
    const group=innerWidth<=900?id:({honors:'publications',skills:'about'})[id]||id;
    links.forEach(link=>{
      if(link.hash==='#'+group)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  function refresh(){if(!pending){pending=true;requestAnimationFrame(update)}}
  addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh);
  update();
  const projects=all('.project');
  all('[data-filter]').forEach(button=>button.onclick=()=>{
    all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b===button));
    projects.forEach(p=>{
      p.hidden=button.dataset.filter!=='all'&&button.dataset.filter!==p.dataset.group;
      p.open=false;
      if(!p.hidden)p.classList.add('in');
    });
    projects.find(p=>!p.hidden).open=true;
    refresh();
  });
  document.addEventListener('toggle',refresh,true);
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const item of entries)if(item.isIntersecting){
        item.target.classList.add('in');observer.unobserve(item.target)
      }
    },{rootMargin:'40px 0px'});
    all('[data-reveal]').forEach(e=>observer.observe(e));
    root.classList.add('motion');
    const stats = new IntersectionObserver(([event])=>{
      if(!event.isIntersecting)return;
      stats.disconnect();
      if(matchMedia('(prefers-reduced-motion: reduce)').matches||root.classList.contains('paused'))return;
      const nums=all('[data-count]'),start=performance.now();
      const counter=t=>{
        const fraction=root.classList.contains('paused')?1:Math.min(1,Math.max(0,t-start)/950);
        const f=1-(1-fraction)**3;
        for(const el of nums){
          const target=Number(el.dataset.count);
          el.textContent=target===50?'Top '+Math.round(500-450*f):Math.round(target*f).toLocaleString('en-US')+'+';
        }
        if(fraction<1)requestAnimationFrame(counter);
      };
      requestAnimationFrame(counter);
    },{threshold:.25});
    stats.observe($('.stats'));
  }
  const copy=$('[data-copy-email]'),email=copy.dataset.user+'@'+copy.dataset.domain;
  const anchor=document.createElement('a');
  anchor.href='mailto:'+email;anchor.textContent=email;
  $('.email-text').lastChild.replaceWith(anchor);
  $('.networks a:last-child').href=anchor.href;
  copy.hidden=false;
  const original=copy.innerHTML;
  let reset;
  copy.setAttribute('aria-live','polite');
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(email);
      copy.innerHTML='<svg class="i"><use href="#i-check"/></svg>Copied';
    }catch{
      const range=document.createRange();
      range.selectNodeContents(anchor);
      getSelection().removeAllRanges();getSelection().addRange(range);
      copy.textContent='Email selected';
    }
    clearTimeout(reset);reset=setTimeout(()=>copy.innerHTML=original,2200);
  };
  // Decorative simulated spike trains, independent of the research data.
  const trace=$('.trace'),ctx=trace.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let live=false,t=0,last=0;
  function plot(now){
    const w=trace.clientWidth,h=trace.clientHeight,d=Math.min(2,devicePixelRatio);
    if(trace.width!==Math.round(w*d)||trace.height!==Math.round(h*d)){
      trace.width=Math.round(w*d);trace.height=Math.round(h*d);
    }
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
    if(!reduce.matches&&!root.classList.contains('paused'))t+=Math.min(50,now-last)*.024;
    last=now;ctx.strokeStyle=getComputedStyle(root).getPropertyValue('--blue');
    for(let j=0;j<7;j++){
      ctx.globalAlpha=.85-j*.105;ctx.lineWidth=1.4;ctx.beginPath();
      for(let x=0;x<=w;x++){
        const v=x+t-j*3,u=v%111-40, spike=Math.exp(-u*u/28)-.31*Math.exp(-((u-10)**2)/48);
        ctx.lineTo(x,h*(.52+.039*j-.4*spike*(.77+.23*Math.cos(v*.023))+.024*Math.sin(v*.13)+.016*Math.cos(v*.37)));
      }
      ctx.stroke();
    }
    if(live&&!root.classList.contains('paused')&&!reduce.matches)requestAnimationFrame(plot);
    else live=false;
  }
  let onScreen=false;
  function start(){if(onScreen&&!live){live=true;requestAnimationFrame(plot)}}
  new IntersectionObserver(([e])=>{onScreen=e.isIntersecting; if(onScreen)start();else live=false}).observe(trace);
  new ResizeObserver(start).observe(trace);
  new MutationObserver(start).observe(root,{attributes:true,attributeFilter:['data-theme','class']});
  reduce.addEventListener('change',start);
})();
