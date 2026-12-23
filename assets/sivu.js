import{API_URL}from'./asetukset.js';
const T={fi:{title:'Pohjanmaan kisakalenteri',intro:'Varaa kisallesi päivä ja näe heti, mitä muuta silloin pelataan.',all:'Kaikki',free:'Vapaat',own:'Varaukset',new:'Varaa kisa',edit:'Muokkaa varausta',name:'Kisan nimi',start:'Alkaa',end:'Päättyy',place:'Paikkakunta',type:'Kisatyyppi',club:'Järjestävä seura',td:'TD',status:'Kisan tila',save:'Tallenna varaus',cancel:'Sulje',wk:'Vko',
 st:{suunniteltu:'Suunniteltu',haettu:'Haettu',hyväksytty:'Hyväksytty',peruttu:'Peruttu','':'Tila puuttuu'},tag:{free:'Vapaa',own:'Varattu',iso:'Iso kisa',sm:'SM-karsinta',reg:'Alueellinen kisa',clash:'Päällekkäin'},
 book:'Varaa',pick:'Valitse päivä, niin näet muut seurojen kisat.',same:'Samana päivänä on toinen seurojen kisa:',near:'Samana viikonloppuna on toinen seurojen kisa:',still:'Voit silti tallentaa varauksen.',ok:'Ei muita seurojen kisoja samaan aikaan.',order:'Päättymispäivä on ennen alkamispäivää.',smoff:'SM-kisoja ei verrata muihin kisoihin.',off:'Peruttu kisa ei varaa päivää.',year:'Päivä ei ole valitulla kaudella ',need:'Täytä kisan nimi, alkamispäivä ja paikkakunta.',saved:'Varaus tallennettu',saving:'Tallennetaan…',load:'Haetaan varauksia…',retry:'Yritä uudelleen',err:{linkki:'Avaa sivu seurojen taulukossa olevasta linkistä. Vanha linkki ei enää toimi, jos linkki on vaihdettu.',verkko:'Varauksia ei saatu haettua. Tarkista verkkoyhteys.',tallennus:'Tallennus ei onnistunut. Tarkista verkkoyhteys ja yritä uudelleen.',muuttunut:'Joku muu ehti muuttaa tätä varausta. Sulje lomake ja avaa varaus uudelleen.',taynna:'Taulukossa ei ole enää vapaita rivejä.',varattu:'Taulukko on juuri nyt varattu. Yritä hetken päästä uudelleen.',tiedot:'Tarkista varauksen tiedot.',palvelin:'Taulukko ei vastannut oikein. Yritä hetken päästä uudelleen.',kalenteri:'Varaus tallennettu. Kalenteri päivittyy myöhemmin.'},none:'Ei näytettäviä viikkoja.',close:'Sulje',
 mon:['Tammikuu','Helmikuu','Maaliskuu','Huhtikuu','Toukokuu','Kesäkuu','Heinäkuu','Elokuu','Syyskuu','Lokakuu','Marraskuu','Joulukuu'],wd:['ma','ti','ke','to','pe','la','su'],types:{}},
sv:{title:'Österbottens tävlingskalender',intro:'Boka en dag för din tävling och se direkt vad som annars spelas då.',all:'Alla',free:'Lediga',own:'Bokningar',new:'Boka tävling',edit:'Ändra bokning',name:'Tävlingens namn',start:'Börjar',end:'Slutar',place:'Ort',type:'Tävlingstyp',club:'Arrangerande klubb',td:'TD',status:'Tävlingens status',save:'Spara bokningen',cancel:'Stäng',wk:'V.',
 st:{suunniteltu:'Planerad',haettu:'Ansökt',hyväksytty:'Godkänd',peruttu:'Inställd','':'Status saknas'},tag:{free:'Ledigt',own:'Bokat',iso:'Stor tävling',sm:'FM-kval',reg:'Regional tävling',clash:'Krock'},
 book:'Boka',pick:'Välj datum så ser du andra klubbtävlingar.',same:'Det finns en annan klubbtävling samma dag:',near:'Det finns en annan klubbtävling samma veckoslut:',still:'Du kan ändå spara bokningen.',ok:'Inga andra klubbtävlingar vid samma tid.',order:'Slutdatum är före startdatum.',smoff:'FM-tävlingar jämförs inte med andra tävlingar.',off:'En inställd tävling bokar inte dagen.',year:'Datumet är inte under säsongen ',need:'Fyll i namn, startdatum och ort.',saved:'Bokningen sparad',saving:'Sparar…',load:'Hämtar bokningar…',retry:'Försök igen',err:{linkki:'Öppna sidan via länken i klubbarnas kalkylark. En gammal länk fungerar inte om länken har bytts.',verkko:'Bokningarna kunde inte hämtas. Kontrollera nätverket.',tallennus:'Det gick inte att spara. Kontrollera nätverket och försök igen.',muuttunut:'Någon annan har ändrat bokningen. Stäng formuläret och öppna bokningen igen.',taynna:'Det finns inga lediga rader i kalkylarket.',varattu:'Kalkylarket är upptaget just nu. Försök igen om en stund.',tiedot:'Kontrollera bokningens uppgifter.',palvelin:'Kalkylarket svarade inte rätt. Försök igen om en stund.',kalenteri:'Bokningen sparad. Kalendern uppdateras senare.'},none:'Inga veckor att visa.',close:'Stäng',
 mon:['Januari','Februari','Mars','April','Maj','Juni','Juli','Augusti','September','Oktober','November','December'],wd:['må','ti','on','to','fr','lö','sö'],types:{'SM':'FM','SM-karsinta':'FM-kval','Muu':'Annan'}}};
const TYPES=['PDGA C-tier','PDGA C-tier flex','PDGA B-tier','PDGA A-tier','Masters Tour','SM-karsinta','SM','Muu'],ST=['suunniteltu','haettu','hyväksytty','peruttu'];
const $=i=>document.getElementById(i),el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const no=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5,iso=n=>new Date(n*864e5).toISOString().slice(0,10),wd=n=>(n+3)%7;
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const now=new Date(),SEASON=String(now.getFullYear()+(now.getMonth()>9?1:0)); // marraskuusta alkaen näytetään seuraava kausi
let lang=store.get('kieli')==='sv'?'sv':'fi',year=SEASON,filter='all',edit=null,newId='',busy=false,state='load',DATA={};const t=()=>T[lang];
const range=(a,b)=>{const p=s=>[+s.slice(8,10),+s.slice(5,7)],[d,m]=p(a),[e,k]=p(b);return a===b?`${d}.${m}.`:m===k?`${d}.–${e}.${k}.`:`${d}.${m}.–${e}.${k}.`};
const days=(a,b)=>{const x=t().wd[wd(no(a))];return a===b?x:`${x}–${t().wd[wd(no(b))]}`};
const active=()=>DATA[year].own.filter(o=>o.status!=='peruttu');
const hit=(o,a,b)=>no(o.start)<=b&&no(o.end)>=a;
// Viikonloppu = pe–su. Arkikisa verrataan vain omiin päiviinsä.
const win=(a,b)=>[wd(a)>=4?a-wd(a)+4:a,wd(b)>=4?b-wd(b)+6:b];
// Vertailussa ovat vain seurojen kisat: varaukset ja alueelliset kisat. SM-kisoja ei verrata.
const isSm=x=>x==='SM'||x==='SM-karsinta';
const clubs=me=>[...active().filter(o=>o.id!==me&&!isSm(o.type)),...DATA[year].big.filter(o=>o.level==='reg')];
function check(a,b,me,type){const[p,q]=win(a,b);return isSm(type)?[]:clubs(me).filter(o=>hit(o,p,q))}
const line=o=>`${o.name}${o.place?', '+o.place:''}, ${days(o.start,o.end)} ${range(o.start,o.end)}`;
const weekNo=m=>{const th=new Date((m+3)*864e5);return 1+Math.floor((th-Date.UTC(th.getUTCFullYear(),0,1))/864e5/7)};
function item(o,kind){const n=el(kind==='own'?'button':o.url?'a':'div',`it ${kind}${kind==='own'?' s-'+o.status:''}`);
 n.append(el('strong','',o.name),el('span','',[`${days(o.start,o.end)} ${range(o.start,o.end)}`,o.place,o.type&&(t().types[o.type]||o.type),o.club,kind==='own'?t().st[o.status]:''].filter(Boolean).join(', ')));
 if(kind==='own'){n.type='button';n.onclick=()=>open(o)}else if(o.url){n.href=o.url;n.target='_blank';n.rel='noopener'}return n}
function draw(){const L=t();document.documentElement.lang=lang;document.title=L.title;
 for(const i of['title','intro'])$(i).textContent=L[i];$('new').textContent=L.new;$('save').textContent=L.save;$('cancel').textContent=L.cancel;$('close').setAttribute('aria-label',L.close);
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=L[n.dataset.t]);
 for(const[i,v]of[['lang',lang],['year',year],['filter',filter]])for(const b of $(i).children)b.setAttribute('aria-pressed',b.dataset.v===v);
 for(const b of $('filter').children)b.textContent=L[b.dataset.v];
 const list=$('list');list.replaceChildren();$('bar').hidden=state!=='ok';
 if(state!=='ok'){const n=el('div','note');n.append(el('p','',state==='load'?L.load:L.err[state]));if(state!=='load'&&state!=='linkki'){const b=el('button','ghost',L.retry);b.type='button';b.onclick=load;n.append(b)}list.append(n);return}
 $('year').hidden=Object.keys(DATA).length<2;$('year').replaceChildren(...Object.keys(DATA).sort().reverse().map(y=>{const b=el('button','',y);b.dataset.v=y;b.setAttribute('aria-pressed',y===year);return b}));
 let month=-1,any=0;const D=DATA[year],first=Math.min(no(`${year}-03-01`),...D.own.map(o=>no(o.start))),last=Math.max(no(`${year}-10-31`),...D.own.map(o=>no(o.end)));
 for(let m=first-wd(first);m<=last;m+=7){const inW=o=>hit(o,m,m+6),own=D.own.filter(inW),big=D.big.filter(inW),act=own.filter(o=>o.status!=='peruttu');
  const clash=act.some(o=>check(no(o.start),no(o.end),o.id,o.type).length);
  const kind=clash?'clash':act.length?'own':big.some(o=>o.level==='reg')?'reg':'free',free=kind==='free';
  if(filter==='free'&&!free||filter==='own'&&!own.length)continue;any++;
  const mo=+iso(m+3).slice(5,7)-1;if(mo!==month){month=mo;list.append(el('h2','m',L.mon[mo]))}
  const row=el('div',`wk t-${kind}`),d=el('div');d.append(el('b','',`${L.wk} ${weekNo(m)}`),el('small','',range(iso(m),iso(m+6))));
  const box=el('div','items');own.forEach(o=>box.append(item(o,'own')));big.forEach(o=>box.append(item(o,o.level)));
  const strip=el('div','days');for(let i=m;i<m+7;i++){const o=act.filter(x=>hit(x,i,i)),g=big.filter(x=>hit(x,i,i)),k=o.some(x=>check(no(x.start),no(x.end),x.id,x.type).length)?'clash':o.length?'own':g.some(x=>x.level==='iso')?'iso':g.some(x=>x.level==='sm')?'sm':g.length?'reg':'free';
   const a=el('button',`day d-${k}`,L.wd[i-m]);a.type='button';a.append(el('b','',+iso(i).slice(8)));a.setAttribute('aria-label',`${L.book} ${days(iso(i),iso(i))} ${range(iso(i),iso(i))} ${L.tag[k]}`);if(iso(i).slice(0,4)!==year)a.disabled=true;a.onclick=()=>open(null,iso(i));strip.append(a)}
  box.prepend(strip);
  row.append(d,box,el('span','st',L.tag[kind]));if(innerWidth<=620)row.insertBefore(row.lastChild,box);list.append(row)}
 if(!any)list.append(el('p','empty',L.none))}
function warn(){const L=t(),m=$('msg'),a=$('start').value,b=$('end').value||a;m.className='msg';m.replaceChildren();if(!a){m.textContent=L.pick;return}
 if(b<a){m.classList.add('bad');m.textContent=L.order;return}
 if(a.slice(0,4)!==year||b.slice(0,4)!==year){m.classList.add('bad');m.textContent=L.year+year+'.';return}
 const r=document.querySelector('[name=st]:checked');if(r&&r.value==='peruttu'){m.textContent=L.off;return}
 if(isSm($('type').value)){m.textContent=L.smoff;return}
 const s=check(no(a),no(b),edit&&edit.id,$('type').value),put=(c,h,x)=>{const d=el('div','msg '+c),u=el('ul');x.forEach(o=>u.append(el('li','',line(o))));d.append(el('strong','',h),u);m.append(d)};m.className='msgs';
 const d=s.filter(o=>hit(o,no(a),no(b))),e=s.filter(o=>!d.includes(o));if(d.length)put('bad',L.same,d);if(e.length)put('bad',L.near,e);if(!s.length)m.append(el('div','msg ok',L.ok));if(s.length)m.append(el('p','still',L.still))}
function open(o,date){const L=t();edit=o;newId=crypto.randomUUID();$('ft').textContent=o?L.edit:L.new;
 $('type').replaceChildren(...TYPES.map(x=>new Option(L.types[x]||x,x)));
 $('places').replaceChildren(...[...new Set(Object.values(DATA).flatMap(d=>d.own).map(x=>x.place).filter(Boolean))].sort().map(x=>new Option(x)));
 $('status').replaceChildren(...ST.map(x=>{const l=el('label'),r=el('input');r.type='radio';r.name='st';r.value=x;r.checked=x===(o?o.status:'suunniteltu');l.append(r,L.st[x]);return l}));
 for(const k of['name','start','place','club','td'])$(k).value=o?o[k]:'';$('end').value=o&&o.end!==o.start?o.end:'';if(o)$('type').value=TYPES.includes(o.type)?o.type:'Muu';if(date)$('start').value=date;
 $('start').min=$('end').min=`${year}-01-01`;$('start').max=$('end').max=`${year}-12-31`;warn();$('dlg').showModal();if(!o)$('name').focus();else $('ft').focus()}
let timer;const toast=x=>{const n=$('toast');n.textContent=x;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,2600)};
$('f').onsubmit=async e=>{e.preventDefault();if(busy)return;const v=k=>$(k).value.trim(),L=t();if(!v('name')||!v('start')||!v('place')){$('msg').className='msg bad';$('msg').textContent=L.need;$('msg').scrollIntoView({block:'nearest'});(!v('name')?$('name'):!v('start')?$('start'):$('place')).focus();return}
 if(v('end')&&v('end')<v('start')){$('end').focus();return}
 if(v('start').slice(0,4)!==year||v('end')&&v('end').slice(0,4)!==year){warn();$('start').focus();return}
 const r=document.querySelector('[name=st]:checked');
 if(!r){fail('tiedot');return}
 const varaus={id:edit?edit.id:newId,rev:edit?edit.rev:'',name:v('name'),start:v('start'),end:v('end')||v('start'),place:v('place'),type:v('type'),club:v('club'),td:v('td'),status:r.value};
 busy=true;lock(true);$('save').textContent=L.saving;
 const d=await call({method:'POST',body:JSON.stringify({k:key,varaus})}).catch(()=>({virhe:'tallennus'}));
 busy=false;lock(false);$('save').textContent=t().save;
 if(d.ok){take(d);$('dlg').close();draw();toast(d.varoitus?t().err[d.varoitus]:t().saved)}
 else{fail(d.virhe);if(d.virhe==='muuttunut')load(true)}};
function lock(x){for(const i of['save','cancel','close'])$(i).disabled=x}
function fail(k){const m=$('msg');m.className='msg bad';m.textContent=t().err[k]||t().err.palvelin;m.scrollIntoView({block:'nearest'})}
$('name').oninput=$('place').oninput=warn;$('type').onchange=$('status').onchange=$('start').onchange=$('end').onchange=$('start').oninput=$('end').oninput=warn;$('close').onclick=$('cancel').onclick=()=>$('dlg').close();$('dlg').oncancel=e=>{if(busy)e.preventDefault()};$('new').onclick=()=>open(null);
$('lang').onclick=e=>{if(e.target.dataset.v){lang=e.target.dataset.v;store.set('kieli',lang);draw()}};$('year').onclick=e=>{if(e.target.dataset.v){year=e.target.dataset.v;draw()}};$('filter').onclick=e=>{if(e.target.dataset.v){filter=e.target.dataset.v;draw()}};
let small=innerWidth<=620;addEventListener('resize',()=>{if(small!==(innerWidth<=620)){small=!small;draw()}});
// Linkin avain (#k=…) ei lähde GitHubiin, vain taulukon skriptille.
let key='';
const readKey=()=>{const k=new URLSearchParams(location.hash.slice(1)).get('k');if(k)store.set('avain',k);key=k||store.get('avain')||''};
const call=async o=>{const c=new AbortController(),x=setTimeout(()=>c.abort(),45000);try{const r=await fetch(o?API_URL:`${API_URL}?k=${encodeURIComponent(key)}`,{...o,signal:c.signal,credentials:'omit'});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(x)}};
function take(d){DATA={[SEASON]:{own:[],big:[]}};const add=(x,k)=>{const y=x.start.slice(0,4);(DATA[y]||={own:[],big:[]})[k].push(x)};
 d.varaukset.forEach(x=>add(x,'own'));d.kisat.forEach(x=>add(x,'big'));for(const y in DATA)for(const k of['own','big'])DATA[y][k].sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:0);if(!DATA[year])year=SEASON}
async function load(quiet){if(quiet!==true){state='load';draw()}
 if(!key||!API_URL){state='linkki';draw();return}
 const d=await call().catch(()=>({virhe:'verkko'}));
 if(d.ok){take(d);state='ok'}else if(quiet===true)return;else state=t().err[d.virhe]?d.virhe:'palvelin';draw()}
addEventListener('hashchange',()=>{readKey();load()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state==='ok'&&!$('dlg').open)load(true)});
readKey();load();
