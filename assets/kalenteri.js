import{API_URL}from'./asetukset.js';
// Seurojen varauslinkki (#k=…) kuuluu varaussivulle.
const isKey=()=>new URLSearchParams(location.hash.slice(1)).has('k')&&!location.replace('varaukset/'+location.hash);
isKey();addEventListener('hashchange',isKey);
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const D=await(await fetch('assets/kartta.json')).json(),$=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg';
const AREAS=[['','Koko Suomi'],['etela','Etelä-Suomi'],['lansi','Länsi-Suomi'],['ita','Itä-Suomi'],['oulu','Oulun lääni'],['lappi','Lappi'],['ahvenanmaa','Ahvenanmaa']];
const MON=['Tammikuu','Helmikuu','Maaliskuu','Huhtikuu','Toukokuu','Kesäkuu','Heinäkuu','Elokuu','Syyskuu','Lokakuu','Marraskuu','Joulukuu'],WD=['ma','ti','ke','to','pe','la','su'];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const today=new Date().toLocaleDateString('sv-SE');let ev=[],months=[],state='load',area='',month=today.slice(0,7),view='map',place=null,day='';
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const sv=(t,a,p)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);p&&p.append(n);return n};
const wd=s=>(new Date(s+'T12:00').getDay()+6)%7,dm=s=>`${+s.slice(8)}.${+s.slice(5,7)}.`;
const span=e=>e.s===e.e?`${WD[wd(e.s)]} ${dm(e.s)}`:`${WD[wd(e.s)]}–${WD[wd(e.e)]} ${e.s.slice(5,7)===e.e.slice(5,7)?+e.s.slice(8)+'.':dm(e.s)}–${dm(e.e)}`;
const inMonth=()=>ev.filter(e=>e.s.slice(0,7)<=month&&e.e.slice(0,7)>=month&&(!area||e.a===area));

// Kartta
// Kartta on kolmena kerroksena: kaksi tarkkaa (näkyvä ja seuraava alue) ja koko maan pohja. Lennon aikana
// selain vain siirtää ja suurentaa valmiita kuvia, eikä karttaa piirretä uudelleen joka ruudulla.
const MS=1100,map=$('map'),pins=$('pins'),bg=sv('g',{},$('waves'));let boxes=null;
const layers=[0,1,2].map(i=>{const s=sv('svg',{class:'layer'+(i?'':' base'),'aria-hidden':true});pins.before(s);const w=sv('g',{},s);sv('path',{class:'nb',d:D.nb},w);
 const glow=i&&sv('path',{class:'glow'},w),regs=D.regs.map(r=>{const p=sv('path',{class:'reg',d:r.d},w);p.onclick=()=>setArea(r.a===area?'':r.a);return{a:r.a,p}});
 sv('path',{class:'lake',d:D.lakes},w);D.areas.forEach(a=>sv('path',{class:'edge',d:a.d},w));return{s,w,glow,regs,cam:null}});
const[base]=layers;let[,front,back]=layers,cam=null,flight=null,moving=false;
const box=a=>{boxes||=base.regs.map(r=>r.p.getBBox());let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;base.regs.forEach((r,i)=>{if(!a||r.a===a){const b=boxes[i];x0=Math.min(x0,b.x);y0=Math.min(y0,b.y);x1=Math.max(x1,b.x+b.width);y1=Math.max(y1,b.y+b.height)}});
 const W=map.clientWidth,H=map.clientHeight,s=Math.min((W-70)/(x1-x0),(H-90)/(y1-y0),5.5);return{x:(x0+x1)/2,y:(y0+y1)/2+8/s,s}};
function paint(l,c){l.cam=c;l.w.setAttribute('transform',`translate(${map.clientWidth/2} ${map.clientHeight/2}) scale(${c.s}) translate(${-c.x} ${-c.y})`);for(const r of l.regs)r.p.classList.toggle('off',!!area&&r.a!==area);l.glow&&l.glow.setAttribute('d',D.areas.filter(r=>!area||r.a===area).map(r=>r.d).join(''))}
const px=e=>[(e.x-cam.x)*cam.s+map.clientWidth/2,(e.y-cam.y)*cam.s+map.clientHeight/2];
const at=(a,b,k)=>{const q=k<.5?4*k**3:1-((-2*k+2)**3)/2;return{x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,s:a.s*(b.s/a.s)**q}};
const css=(l,c)=>`translate(${(l.cam.x-c.x)*c.s}px,${(l.cam.y-c.y)*c.s}px) scale(${c.s/l.cam.s})`;
const show=(l,on)=>l.s.classList.toggle('on',on);
function land(){if(flight){flight.run.forEach(a=>a.cancel());flight=null}moving=false;for(const l of layers){l.s.style.transform='';l.s.style.opacity='';show(l,l===front)}}
function jump(){land();cam=box(area);paint(front,cam);drawPins()}
function fly(){if(!cam||still)return jump();
 // Kesken lennon valittu uusi alue: jatketaan siitä, missä kartta on nyt
 if(flight){const f=flight,k=f.run.length?Math.min(1,(f.run[0].currentTime||0)/MS):0;cam=at(f.a,f.b,k);if(k<.2)[front,back]=[back,front];land()}
 const a=cam,b=box(area),f=flight={a,b,run:[]};moving=true;pins.replaceChildren();[front,back]=[back,front];
 paint(front,b);paint(base,box(''));for(const l of[base,back,front]){l.s.style.transform=css(l,a);show(l,true)}front.s.style.opacity=0;base.s.after(back.s,front.s);
 // Uudet kerrokset piirretään valmiiksi ennen kuin liike alkaa
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(flight!==f)return;const N=40,ks=[...Array(N+1).keys()].map(i=>at(a,b,i/N)),o={duration:MS,fill:'both'};
  f.run=[base,back,front].map(l=>l.s.animate(ks.map(c=>({transform:css(l,c)})),o));
  f.run.push(front.s.animate([{opacity:0},{opacity:0,offset:.38},{opacity:1,offset:.75},{opacity:1}],o),back.s.animate([{opacity:1},{opacity:1,offset:.04},{opacity:0,offset:.36},{opacity:0}],o));
  f.run[0].onfinish=()=>{if(flight!==f)return;cam=b;land();drawPins()}}))}
function waves(){bg.replaceChildren();const W=$('map').clientWidth,H=$('map').clientHeight;for(let i=0;i<9;i++){let d='';for(let x=0;x<=W+420;x+=20)d+=`${x?'L':'M'}${x} ${(H/8*i+Math.sin(x/400*2*Math.PI+i*.9)*(12+i*2)+Math.sin(x/200*2*Math.PI+i)*6).toFixed(1)}`;sv('path',{class:'wave',d},bg)}}
function drawPins(){if(moving)return;pins.replaceChildren();const by=new Map();
 for(const e of inMonth())if(e.x&&(!day||e.s<=day&&e.e>=day)){const g=by.get(e.p)||{p:e.p,x:0,y:0,n:0};g.x+=e.x;g.y+=e.y;g.n++;by.set(e.p,g)}
 const cl=[];for(const g of [...by.values()].sort((a,b)=>b.n-a.n)){const[x,y]=px({x:g.x/g.n,y:g.y/g.n}),c=cl.find(c=>Math.hypot(c.x-x,c.y-y)<27);if(c){c.n+=g.n;c.ps.push(g.p)}else cl.push({x,y,n:g.n,ps:[g.p]})}
 const used=cl.map(c=>[c.x-15,c.y-38,c.x+15,c.y+3]),W=$('map').clientWidth,H=$('map').clientHeight;
 const label=c=>{const t=c.ps[0]+(c.ps.length>1?` +${c.ps.length-1}`:''),w=t.length*8+4;for(const[dx,dy]of[[18,-17],[-w-16,-17],[-w/2,16]]){const r=[c.x+dx,c.y+dy-12,c.x+dx+w,c.y+dy+5];if(r[0]>4&&r[2]<W-4&&r[3]<H-26&&!used.some(u=>u[0]<r[2]&&u[2]>r[0]&&u[1]<r[3]&&u[3]>r[1])){used.push(r);return[t,dx,dy]}}};
 cl.forEach(c=>c.lab=label(c));
 cl.sort((a,b)=>a.y-b.y).forEach((c,i)=>{const sel=place&&c.ps.some(p=>place.includes(p)),g=sv('g',{class:'pin'+(sel?' sel':''),transform:`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`,tabindex:0,'data-p':c.ps[0],role:'button','aria-pressed':!!sel,'aria-label':`${c.ps.join(', ')}: ${c.n} ${c.n===1?'kisa':'kisaa'}`},pins),n=sv('g',{class:'in',},g);n.style.setProperty('--d',Math.min(i*22,600)+'ms');
  sv('path',{d:'M0 0C-4-9-14-13-14-23a14 14 0 1 1 28 0C14-13 4-9 0 0Z'},n);sv('circle',{class:'h',cx:0,cy:-23,r:9.5},n);const t=sv('text',{x:0,y:-18.7},n);t.textContent=c.n;
  if(c.lab){const l=sv('text',{class:'l',x:c.lab[1],y:c.lab[2]},n);l.textContent=c.lab[0]}
  const go=()=>{place=sel?null:c.ps;drawPins();[...pins.children].find(n=>n.dataset.p===c.ps[0])?.focus({preventScroll:true});drawList();if(!sel&&innerWidth<=860)$('sec').scrollIntoView({behavior:still?'auto':'smooth',block:'start'})};g.onclick=go;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}})}

// Kalenteri ja lista
function drawCal(){const c=$('cal'),g=el('div','g');WD.forEach(d=>g.append(el('span','',d)));const n=new Date(+month.slice(0,4),+month.slice(5),0).getDate(),list=inMonth().filter(e=>!place||place.includes(e.p));
 for(let i=0;i<wd(month+'-01');i++)g.append(el('span'));
 for(let i=1;i<=n;i++){const s=`${month}-${String(i).padStart(2,'0')}`,k=list.filter(e=>e.s<=s&&e.e>=s).length,b=el('button','',i);b.append(el('b','',k||''));b.disabled=!k;b.setAttribute('aria-pressed',day===s);b.setAttribute('aria-label',`${dm(s)} ${k} kisaa`);b.onclick=()=>{day=day===s?'':s;drawCal();c.querySelector(`[data-d='${s}']`).focus({preventScroll:true});drawList()};b.dataset.d=s;g.append(b)}c.replaceChildren(g)}
function drawList(){const list=inMonth().filter(e=>(!place||place.includes(e.p))&&(!day||e.s<=day&&e.e>=day)).sort((a,b)=>(a.s+a.t).localeCompare(b.s+b.t));
 $('mt').textContent=`${MON[+month.slice(5)-1]} ${month.slice(0,4)}`;$('prev').disabled=!months.length||month===months[0];$('next').disabled=!months.length||month===months.at(-1);
 const s=$('sum');if(state!=='ok'){s.replaceChildren();const n=el('p','none',state==='load'?'Haetaan kisoja…':'Kisoja ei saatu haettua. Yritä hetken päästä uudelleen.');$('list').replaceChildren(n);if(state==='err'){const b=el('button','again','Yritä uudelleen');b.onclick=load;$('list').append(b)}return}
 s.replaceChildren(el('span','',`${list.length} ${list.length===1?'kisa':'kisaa'}, ${place?place.slice(0,3).join(', ')+(place.length>3?` ja ${place.length-3} muuta`:''):AREAS.find(a=>a[0]===area)[1]}${day?', '+WD[wd(day)]+' '+dm(day):''}`));
 if(place||day){const b=el('button','','Näytä kaikki');b.onclick=()=>{place=null;day='';draw();s.focus({preventScroll:true})};s.append(b)}
 const L=$('list');L.replaceChildren();let last='';list.forEach((e,i)=>{if(span(e)!==last)L.append(el('h3','',last=span(e)));const r=el('article','ev');r.style.setProperty('--d',Math.min(i*30,450)+'ms');
  r.append(el('strong','',e.n),el('p','',[e.p||'Paikkakunta puuttuu Metrixistä',e.c&&e.c!==e.p?e.c:'',e.t?'klo '+e.t.replace(/^0/,'').replace(':','.'):'',e.l].filter(Boolean).join(', ')));
  for(const[t,u]of[['Kisasivu',''],['Ilmoittautuminen','&view=registration']]){if(u&&!open(e))continue;const a=el('a','',t);a.href=`https://discgolfmetrix.com/${e.i}${u}`;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',`${t}: ${e.n}`);r.append(a)}L.append(r)});
 if(!list.length)L.append(el('p','none','Ei PDGA-kisoja tällä alueella tässä kuussa.'))}
function press(){for(const[i,v]of[['view',view],['area',area]])for(const b of $(i).children)b.setAttribute('aria-pressed',b.dataset.v===v)}
function draw(){press();$('map').hidden=view!=='map';$('cal').hidden=view!=='cal';if(view==='cal')drawCal();else if(cam)drawPins();drawList()}
function setArea(a){area=a;place=null;day='';press();if(view==='map')fly();else drawCal();drawList()}
AREAS.forEach(([v,t])=>{const b=el('button','',t);b.dataset.v=v;b.onclick=()=>setArea(v);$('area').append(b)});
$('view').onclick=e=>{const v=e.target.dataset.v;if(v&&v!==view){view=v;day='';draw();if(v==='map'){waves();jump()}}};
const go=n=>{month=months[months.indexOf(month)+n];place=null;day='';draw()};$('prev').onclick=()=>go(-1);$('next').onclick=()=>go(1);
let size='';const ro=new ResizeObserver(()=>{const w=map.clientWidth,n=w+'x'+map.clientHeight;if(w&&n!==size){size=n;waves();jump()}});
setArea('');ro.observe($('map'));

// Kisat: botti vie ne Metrixistä taulukkoon joka yö, ja taulukon skripti antaa ne ilman avainta.
const stamp=()=>new Date().toLocaleString('sv-SE',{timeZone:'Europe/Helsinki'}).slice(0,16);
function open(e){const n=stamp();return e.e>=today&&(e.r||e.ra&&e.ra<=n)&&(!e.rp||n<=e.rp)}
// Lambertin kartioprojektio, sama kuin tiedostossa kartta.json (keskipiste 26° E, 65° N)
const rad=x=>x*Math.PI/180,C=1/Math.tan(rad(65));
const project=(lon,lat)=>{const r=C+rad(65-lat),t=Math.sin(rad(65))*rad(lon-26);return{x:500+r*Math.sin(t)*4600,y:(r-C+r*(1-Math.cos(t)))*4600+480}};
const areaOf=Object.fromEntries(D.regs.map(r=>[r.n,r.a]));
function take(rows){ev=rows.map(k=>({i:k.metrix_id,n:k.nimi,s:k.pvm,e:k.loppu_pvm||k.pvm,t:k.kello,l:k.taso,c:k.rata,p:k.paikkakunta,a:areaOf[k.maakunta],r:k.ilmo_auki==='TRUE',ra:k.ilmo_alkaa,rp:k.ilmo_paattyy,...(k.lat&&k.lon?project(+k.lon,+k.lat):{})})).filter(e=>/^\d+$/.test(e.i)&&/^\d{4}-\d\d-\d\d$/.test(e.s));
 months=[];const all=[today,...ev.flatMap(e=>[e.s,e.e])].sort(),end=all.at(-1).slice(0,7);for(let[y,m]=all[0].split('-').map(Number),k;(k=`${y}-${String(m).padStart(2,'0')}`)<=end;m===12?(y++,m=1):m++)months.push(k);
 if(!months.includes(month))month=today.slice(0,7);state='ok';draw()}
async function load(){if(state!=='ok'){state='load';drawList()}const c=new AbortController(),x=setTimeout(()=>c.abort(),45000);
 try{const d=await(await fetch(API_URL,{signal:c.signal,credentials:'omit'})).json();if(!d.ok||!d.pdga?.length)throw Error(d.virhe);const s=JSON.stringify(d.pdga);if(state!=='ok'||s!==store.get('kisat'))take(d.pdga);store.set('kisat',s)}
 catch{if(state!=='ok'){state='err';drawList()}}finally{clearTimeout(x)}}
$('own').hidden=!store.get('avain');
try{const k=JSON.parse(store.get('kisat'));if(k?.length)take(k)}catch{}
load();
