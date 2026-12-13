/* Citenest quick citation generator: MLA 9, APA 7 and Chicago 17 (notes and bibliography).
   Any element with data-cite-gen gets a generator. Options: data-style, data-type, data-mini, data-list. */
(function(){
'use strict';
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const STYLES={mla:'MLA 9',apa:'APA 7',chicago:'Chicago 17'};
const TYPES={website:'Website',book:'Book',journal:'Journal article',news:'News article',video:'YouTube video'};
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MLAMON=['Jan.','Feb.','Mar.','Apr.','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
/* which boxes each source type shows */
const FIELDS={
  website:['authors','org','title','site','publisher','date','url','accessed'],
  book:['authors','org','title','edition','publisher','place','year','doi'],
  journal:['authors','title','journal','volume','issue','year','pages','doi'],
  news:['authors','title','paper','date','pages','url'],
  video:['authors','title','channel','date','url']
};
const LABEL={authors:['Author(s)','One per line: First Last'],org:['','The author is an organization'],title:['Title',''],site:['Website name','Like: NASA, Britannica'],publisher:['Publisher',''],date:['Date published','Leave blank if there isn’t one'],url:['URL',''],accessed:['Date you accessed it','MLA and Chicago use this when there’s no date'],edition:['Edition','Like: 2 (leave blank for the first)'],place:['City of publisher','Chicago only, optional'],year:['Year',''],doi:['DOI or URL','Like: 10.1037/abc0000123'],journal:['Journal name',''],volume:['Volume',''],issue:['Issue',''],pages:['Pages','Like: 45-67'],paper:['Newspaper or magazine','Like: The New York Times'],channel:['Channel name','The account that posted it']};
/* ---------- helpers ---------- */
function people(s){return String(s||'').split(/\n|;/).map(x=>x.trim()).filter(Boolean).slice(0,40).map(x=>{if(x.includes(',')){const [l,...f]=x.split(',');return{l:l.trim(),f:f.join(' ').trim()}}const p=x.split(/\s+/);if(p.length==1)return{l:p[0],f:''};const l=p.pop();return{l,f:p.join(' ')}})}
const initials=f=>f.split(/[\s-]+/).filter(Boolean).map(w=>w[0].toUpperCase()+'.').join(' ');
function parseDate(s){s=String(s||'').trim();if(!s)return null;let m=s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/);if(m)return{y:+m[1],m:+m[2],d:m[3]?+m[3]:null};m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return{y:+m[3],m:+m[1],d:+m[2]};m=s.match(/^(\d{4})$/);if(m)return{y:+m[1],m:null,d:null};
  const dt=new Date(s);if(!isNaN(dt))return{y:dt.getFullYear(),m:dt.getMonth()+1,d:/\d{1,2}(st|nd|rd|th)?,?\s+\d{4}|\d{1,2}\s+\w+\s+\d{4}/.test(s)?dt.getDate():null};const y=s.match(/(1[5-9]|20)\d\d/);return y?{y:+y[0],m:null,d:null}:null}
const it=s=>s?`<i>${esc(s)}</i>`:'';
const end=s=>/[.?!]$/.test(String(s).replace(/<[^>]+>/g,'').trim())?s:s+'.';
const q=s=>{s=String(s||'').trim();if(!s)return'';return/[?!]$/.test(s)?`“${esc(s)}”`:`“${esc(s)}.”`};
const qc=s=>{s=String(s||'').trim();if(!s)return'';return/[?!]$/.test(s)?`“${esc(s)}”`:`“${esc(s)},”`};
const stripProto=u=>String(u||'').trim().replace(/^https?:\/\//i,'');
function doiUrl(s){s=String(s||'').trim();if(!s)return'';const m=s.match(/10\.\d{4,9}\/\S+/);if(m)return'https://doi.org/'+m[0].replace(/[.,;]$/,'');return s}
const pagesRange=p=>String(p||'').trim().replace(/\s*[-–—]\s*/,'–');
const ordinal=n=>{n=+n;const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])};
const edition=e=>{e=String(e||'').trim();if(!e||e=='1')return'';return/^\d+$/.test(e)?ordinal(e)+' ed.':e.replace(/\.?$/,'.')};
/* ---------- MLA 9 ---------- */
function mlaAuthors(a,org){if(!a.length)return'';if(org)return a.map(x=>(x.f?x.f+' ':'')+x.l).join(', ');const n=p=>p.f?`${p.l}, ${p.f}`:p.l;const fl=p=>p.f?`${p.f} ${p.l}`:p.l;if(a.length==1)return n(a[0]);if(a.length==2)return`${n(a[0])}, and ${fl(a[1])}`;return`${n(a[0])}, et al`}
const mlaDate=d=>!d?'':(d.d?d.d+' ':'')+(d.m?MLAMON[d.m-1]+' ':'')+d.y;
function mla(t,v){const a=people(v.authors);let A=mlaAuthors(a,v.org);const lc=x=>String(x||'').trim().toLowerCase();if(v.org&&A&&(lc(A)==lc(v.site)||lc(A)==lc(v.publisher)))A='';const parts=[];if(A)parts.push(end(esc(A)));const D=parseDate(v.date||v.year);
  if(t=='book'){parts.push(end(it(v.title)));const c=[edition(v.edition),esc(v.publisher),D?D.y:''].filter(Boolean);if(c.length)parts.push(end(c.join(', ')));if(v.doi)parts.push(end(esc(/10\./.test(v.doi)?doiUrl(v.doi):stripProto(v.doi))));}
  else if(t=='journal'){parts.push(q(v.title));const c=[it(v.journal),v.volume?'vol. '+esc(v.volume):'',v.issue?'no. '+esc(v.issue):'',D?D.y:'',v.pages?(/[-–]/.test(v.pages)?'pp. ':'p. ')+esc(pagesRange(v.pages).replace('–','-')):'',v.doi?esc(/10\./.test(v.doi)?doiUrl(v.doi):stripProto(v.doi)):''].filter(Boolean);if(c.length)parts.push(end(c.join(', ')))}
  else if(t=='video'){const ch=String(v.channel||'').trim();const same=a.length&&ch&&ch.toLowerCase()==(a.map(x=>(x.f+' '+x.l).trim()).join(' ').toLowerCase());parts.push(q(v.title));const c=[it('YouTube'),ch&&!same&&A?'uploaded by '+esc(ch):(!A&&ch?'uploaded by '+esc(ch):''),mlaDate(D),esc(stripProto(v.url))].filter(Boolean);parts.push(end(c.join(', ')))}
  else if(t=='news'){parts.push(q(v.title));const c=[it(v.paper),mlaDate(D),v.pages&&!v.url?'p. '+esc(v.pages):'',esc(stripProto(v.url))].filter(Boolean);if(c.length)parts.push(end(c.join(', ')))}
  else{parts.push(q(v.title));const site=String(v.site||'').trim(),pub=String(v.publisher||'').trim();const c=[it(site),pub&&pub.toLowerCase()!=site.toLowerCase()&&!(v.org&&pub.toLowerCase()==String(v.authors).trim().toLowerCase())?esc(pub):'',mlaDate(D),esc(stripProto(v.url))].filter(Boolean);if(c.length)parts.push(end(c.join(', ')));if(!D&&v.accessed){const ac=parseDate(v.accessed);if(ac)parts.push(`Accessed ${mlaDate(ac)}.`)}}
  return parts.filter(Boolean).join(' ')}
function mlaIn(t,v){const a=people(v.authors);let who;if(!a.length){const tt=String(v.title||'').trim().split(/\s+/).slice(0,4).join(' ');who=t=='book'?it(tt):`“${esc(tt)}”`}else if(v.org)who=esc(a.map(x=>(x.f?x.f+' ':'')+x.l).join(' '));else if(a.length==1)who=esc(a[0].l);else if(a.length==2)who=esc(a[0].l+' and '+a[1].l);else who=esc(a[0].l)+' et al.';const pg=/book|journal|news/.test(t)?' 12':'';return`(${who}${pg})`}
/* ---------- APA 7 ---------- */
function apaAuthors(a,org){if(!a.length)return'';if(org)return a.map(x=>(x.f?x.f+' ':'')+x.l).join(', ');const n=p=>p.f?`${p.l}, ${initials(p.f)}`:p.l;let L=a.map(n);if(L.length>20)L=[...L.slice(0,19),'. . .',L[L.length-1]];if(L.length==1)return L[0];if(L[L.length-2]=='. . .')return L.slice(0,-1).join(', ')+' '+L[L.length-1];return L.slice(0,-1).join(', ')+', & '+L[L.length-1]}
function apaDate(D,full){if(!D)return'(n.d.)';if(!full||!D.m)return`(${D.y})`;return`(${D.y}, ${MON[D.m-1]}${D.d?' '+D.d:''})`}
function apa(t,v){const a=people(v.authors);let A=apaAuthors(a,v.org);const D=parseDate(v.date||v.year);const full=/website|news|video/.test(t);const parts=[];
  if(t=='video'&&!A&&v.channel)A=String(v.channel).trim();
  const title=t=='journal'||t=='news'?end(esc(v.title)):(t=='video'?`${it(v.title)} [Video].`:t=='book'&&v.edition?`${it(v.title)} (${esc(edition(v.edition))}).`:end(it(v.title)));
  if(A){parts.push(end(esc(A)).replace(/\.\.$/,'.'));parts.push(apaDate(D,full)+'.');parts.push(title)}else{parts.push(title);parts.push(apaDate(D,full)+'.')}
  if(t=='book'){if(v.publisher&&!(v.org&&String(v.publisher).trim()==String(v.authors).trim()))parts.push(end(esc(v.publisher)));if(v.doi)parts.push(esc(doiUrl(v.doi)))}
  else if(t=='journal'){let j=it(v.journal);if(v.volume)j+=', '+it(v.volume);if(v.issue)j+=`(${esc(v.issue)})`;if(v.pages)j+=', '+esc(pagesRange(v.pages));if(v.journal)parts.push(j+'.');if(v.doi)parts.push(esc(doiUrl(v.doi)))}
  else if(t=='news'){if(v.paper)parts.push(end(it(v.paper)));if(v.url)parts.push(esc(v.url))}
  else if(t=='video'){parts.push('YouTube.');if(v.url)parts.push(esc(v.url))}
  else{const site=String(v.site||'').trim();if(site&&site.toLowerCase()!=String(A).toLowerCase())parts.push(end(esc(site)));if(v.url)parts.push(esc(v.url))}
  return parts.join(' ')}
function apaIn(t,v){let a=people(v.authors);if(!a.length&&t=='video'&&v.channel)return`(${esc(String(v.channel).trim())}, ${(parseDate(v.date)||{}).y||'n.d.'})`;const D=parseDate(v.date||v.year);const y=D?D.y:'n.d.';let who;if(!a.length){const tt=String(v.title||(t=='video'?v.channel:'')||'').trim().split(/\s+/).slice(0,4).join(' ');who=/journal|news/.test(t)?`“${esc(tt)}”`:it(tt)}else if(v.org)who=esc(a.map(x=>(x.f?x.f+' ':'')+x.l).join(' '));else if(a.length==1)who=esc(a[0].l);else if(a.length==2)who=esc(a[0].l+' & '+a[1].l);else who=esc(a[0].l)+' et al.';return`(${who}, ${y})`}
/* ---------- Chicago 17 (notes and bibliography) ---------- */
function chiAuthors(a,org){if(!a.length)return'';if(org)return a.map(x=>(x.f?x.f+' ':'')+x.l).join(', ');const fl=p=>p.f?`${p.f} ${p.l}`:p.l;const n=p=>p.f?`${p.l}, ${p.f}`:p.l;let L=a.length>10?[...a.slice(0,7)]:a;let s=L.length==1?n(L[0]):L.length==2?`${n(L[0])}, and ${fl(L[1])}`:n(L[0])+', '+L.slice(1,-1).map(fl).join(', ')+(L.length>2?', and '+fl(L[L.length-1]):'');if(a.length>10)s=n(a[0])+', '+a.slice(1,7).map(fl).join(', ')+', et al';return s}
const chiDate=d=>!d?'':(d.m?MON[d.m-1]+' '+(d.d?d.d+', ':''):'')+d.y;
function chicago(t,v){const a=people(v.authors),A=chiAuthors(a,v.org);const D=parseDate(v.date||v.year);const parts=[];if(A)parts.push(end(esc(A)));
  if(t=='book'){parts.push(end(it(v.title)));if(edition(v.edition))parts.push(esc(edition(v.edition)));const pp=[v.place?esc(v.place)+':':'',esc(v.publisher)].filter(Boolean).join(' ');const tail=[pp,D?D.y:''].filter(Boolean).join(', ');if(tail)parts.push(end(tail));if(v.doi)parts.push(end(esc(doiUrl(v.doi))))}
  else if(t=='journal'){parts.push(q(v.title));let j=it(v.journal);if(v.volume)j+=' '+esc(v.volume);if(v.issue)j+=', no. '+esc(v.issue);if(D)j+=` (${D.y})`;if(v.pages)j+=': '+esc(pagesRange(v.pages));parts.push(end(j));if(v.doi)parts.push(end(esc(doiUrl(v.doi))))}
  else if(t=='news'){parts.push(q(v.title));parts.push(end([it(v.paper),chiDate(D)].filter(Boolean).join(', ')));if(v.url)parts.push(end(esc(v.url)))}
  else if(t=='video'){if(!A&&v.channel)parts.push(end(esc(v.channel)));parts.push(q(v.title));parts.push(end(['YouTube video',chiDate(D)].filter(Boolean).join('. ')));if(v.url)parts.push(end(esc(v.url)))}
  else{parts.push(q(v.title));const site=String(v.site||'').trim();if(site)parts.push(end(esc(site)));if(D)parts.push(end(chiDate(D)));else if(v.accessed){const ac=parseDate(v.accessed);if(ac)parts.push(`Accessed ${chiDate(ac)}.`)}if(v.url)parts.push(end(esc(v.url)))}
  return parts.filter(Boolean).join(' ')}
function chiNote(t,v){const a=people(v.authors);const fl=p=>p.f?`${p.f} ${p.l}`:p.l;let A=v.org?a.map(fl).join(', '):a.length==1?fl(a[0]):a.length==2?fl(a[0])+' and '+fl(a[1]):a.length==3?fl(a[0])+', '+fl(a[1])+', and '+fl(a[2]):a.length?fl(a[0])+' et al.':'';const D=parseDate(v.date||v.year);const bits=[];if(A)bits.push(esc(A));
  if(t=='book'){let s=it(v.title);const pub=[v.place?esc(v.place)+':':'',esc(v.publisher),D?D.y:''].filter(Boolean).join(' ').replace(/ (\d{4})$/,', $1');bits.push(s+(pub?` (${pub})`:''));bits.push('12')}
  else if(t=='journal'){bits.push(qc(v.title).replace(/,”$/,',”')+' '+it(v.journal)+(v.volume?' '+esc(v.volume):'')+(v.issue?', no. '+esc(v.issue):'')+(D?` (${D.y})`:'')+': 12');if(v.doi)bits.push(esc(doiUrl(v.doi)))}
  else if(t=='news'){bits.push(qc(v.title).replace(/,”$/,',”')+' '+it(v.paper));if(D)bits.push(chiDate(D));if(v.url)bits.push(esc(v.url))}
  else if(t=='video'){if(!A&&v.channel)bits.push(esc(v.channel));bits.push(qc(v.title).replace(/,”$/,',”')+' YouTube video');if(D)bits.push(chiDate(D));if(v.url)bits.push(esc(v.url))}
  else{bits.push(qc(v.title).replace(/,”$/,',”')+(v.site?' '+esc(v.site):''));if(D)bits.push(chiDate(D));else if(v.accessed){const ac=parseDate(v.accessed);if(ac)bits.push('accessed '+chiDate(ac))}if(v.url)bits.push(esc(v.url))}
  return'1. '+bits.join(', ').replace(/,” ,/g,',”').replace(/,”,/g,',”')+'.'}
const FMT={mla,apa,chicago};
const TIPS={mla:['Capitalize the main words of titles (title case).','Put the list on its own page titled Works Cited, alphabetized, double-spaced, with a hanging indent.'],apa:['In the reference list, use sentence case for article, web page and book titles: capitalize only the first word, the first word after a colon, and proper nouns.','Title the list References, alphabetize it, double-space it and use a hanging indent.'],chicago:['Use the footnote the first time you cite a source in your paper, and the bibliography entry on the last page.','Title the list Bibliography, alphabetize it and use a hanging indent.']};
const LISTNAME={mla:'Works Cited',apa:'References',chicago:'Bibliography'};
function cite(style,type,v){return FMT[style](type,v)}
/* ---------- examples so the box never starts empty ---------- */
const SAMPLE={website:{authors:'Jane Doe',title:'How Bees Find Their Way Home',site:'National Geographic',date:'2023-04-12',url:'https://www.nationalgeographic.com/animals/article/bees-navigation'},book:{authors:'Angie Thomas',title:'The Hate U Give',publisher:'Balzer + Bray',year:'2017',place:'New York'},journal:{authors:'Maria Lopez\nSam Chen',title:'Caffeine and Reaction Time in Teenagers',journal:'Journal of Adolescent Health',volume:'68',issue:'3',year:'2021',pages:'412-419',doi:'10.1000/jah.2021.0412'},news:{authors:'Alex Rivera',title:'Schools Rethink Phone Rules',paper:'The New York Times',date:'2024-09-03',url:'https://www.nytimes.com/2024/09/03/education/phones-schools.html'},video:{authors:'',channel:'CrashCourse',title:'The Electoral College',date:'2020-10-02',url:'https://www.youtube.com/watch?v=W9H3gvnN4v4'}};
/* ---------- UI ---------- */
function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),1800)}
async function copyRich(html){const plain=html.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"');try{if(window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([`<p style="font-family:'Times New Roman',serif;font-size:12pt;padding-left:.5in;text-indent:-.5in">${html}</p>`],{type:'text/html'}),'text/plain':new Blob([plain],{type:'text/plain'})})])}else await navigator.clipboard.writeText(plain);toast('Copied with italics')}catch(_){try{await navigator.clipboard.writeText(plain);toast('Copied')}catch(e){toast('Select the citation and copy it')}}}
function clipLink(type,v){const d={title:v.title||'',authors:v.authors||'',site:v.site||v.journal||v.paper||v.channel||'',publisher:v.publisher||'',year:(parseDate(v.date||v.year)||{}).y||'',url:v.url||'',doi:/10\./.test(v.doi||'')?(String(v.doi).match(/10\.\S+/)||[''])[0]:'',type:type=='book'?'book':type=='journal'?'journal':'website'};return'/#clip/'+btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function mount(root){const st={style:root.dataset.style||'mla',type:root.dataset.type||'website',v:{},list:[],showStyle:root.dataset.lockStyle!=='1'};const mini=root.hasAttribute('data-mini'),withList=root.hasAttribute('data-list');const uid=Math.random().toString(36).slice(2,7);
  try{const saved=JSON.parse(localStorage.getItem('cn.gen.list')||'[]');if(withList&&Array.isArray(saved))st.list=saved}catch(_){}
  root.classList.add('gen');if(mini)root.classList.add('mini');
  function fieldsHTML(){return FIELDS[st.type].filter(k=>!(k=='place'&&st.style!='chicago')&&!(k=='accessed'&&st.style=='apa')).map(k=>{const [lab,hint]=LABEL[k];const id=`g${uid}-${k}`;const val=esc(st.v[k]||'');
    if(k=='org')return`<label class="chk full" for="${id}"><input type="checkbox" id="${id}" data-k="org" ${st.v.org?'checked':''}> The author is a group or organization</label>`;
    if(k=='authors')return`<label class="full" for="${id}">${lab} <small>${hint}</small><textarea id="${id}" data-k="authors" rows="2" placeholder="${esc(SAMPLE[st.type].authors||'Jane Doe')}">${val}</textarea></label>`;
    const type=k=='date'||k=='accessed'?'date':'text';const ph=esc(SAMPLE[st.type][k]||'');return`<label class="${/title|url|doi|site|journal|paper/.test(k)?'full':''}" for="${id}">${lab}${hint?` <small>${hint}</small>`:''}<input id="${id}" type="${type}" data-k="${k}" value="${val}" ${ph&&type=='text'?`placeholder="${ph}"`:''} autocomplete="off"></label>`}).join('')}
  function draw(){root.innerHTML=`${st.showStyle?`<div class="seg" role="group" aria-label="Citation style">${Object.entries(STYLES).map(([k,l])=>`<button type="button" data-style="${k}" aria-pressed="${st.style==k}">${l}</button>`).join('')}</div>`:''}<div class="seg types" role="group" aria-label="What are you citing?">${Object.entries(TYPES).map(([k,l])=>`<button type="button" data-type="${k}" aria-pressed="${st.type==k}">${l}</button>`).join('')}</div><div class="fields">${fieldsHTML()}</div><div class="out" aria-live="polite"><span class="lab">Your ${STYLES[st.style]} citation</span><p class="cite"></p><p class="intext"></p></div><div class="acts"><button type="button" class="btn" data-act="copy">Copy citation</button>${withList?'<button type="button" class="btn ghost" data-act="add">+ Add to my list</button>':''}<a class="btn ghost" data-act="save" href="/">Save it and write your paper →</a><button type="button" class="btn ghost" data-act="clear">Clear</button></div>${withList?`<div class="list" hidden><span class="lab" style="display:block;font:700 11.5px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--acc2)">My ${LISTNAME[st.style]} (alphabetical)</span><ol></ol><div class="acts"><button type="button" class="btn" data-act="copyall">Copy the whole list</button><button type="button" class="btn ghost" data-act="clearall">Clear list</button></div></div>`:''}`;update();drawList()}
  function update(){const has=Object.entries(st.v).some(([k,x])=>k!='org'&&String(x||'').trim());const v=has?st.v:SAMPLE[st.type];const html=cite(st.style,st.type,v);const c=$('.cite',root);c.innerHTML=html;c.classList.toggle('empty',!has);
    const ins=$('.intext',root);if(st.style=='chicago')ins.innerHTML=`Footnote: <code>${chiNote(st.type,v)}</code>`;else ins.innerHTML=`In-text: <code>${st.style=='mla'?mlaIn(st.type,v):apaIn(st.type,v)}</code>${st.style=='mla'&&/book|journal|news/.test(st.type)?' (swap 12 for the page)':''}`;
    if(!has)$('.lab',root).textContent=mini?`Example (fill in the boxes)`:`Example ${STYLES[st.style]} citation (fill in the boxes to make yours)`;else $('.lab',root).textContent=`Your ${STYLES[st.style]} citation`;
    $('[data-act=save]',root).href=clipLink(st.type,has?st.v:SAMPLE[st.type]);let tp=$('.tips',root);if(!tp){tp=document.createElement('ul');tp.className='tips';$('.out',root).appendChild(tp)}tp.innerHTML=(TIPS[st.style]||[]).map(x=>`<li>${x}</li>`).join('')}
  function sortKey(h){return h.replace(/<[^>]+>/g,'').replace(/^[“"']/,'').replace(/^(the|a|an)\s+/i,'').toLowerCase()}
  function drawList(){if(!withList)return;const box=$('.list',root);if(!box)return;box.hidden=!st.list.length;const L=st.list.filter(x=>x.s==st.style).sort((a,b)=>sortKey(a.h).localeCompare(sortKey(b.h)));box.hidden=!L.length;$('ol',box).innerHTML=L.map(x=>`<li><p class="cite">${x.h}</p><button type="button" data-del="${x.id}" aria-label="Remove">×</button></li>`).join('');try{localStorage.setItem('cn.gen.list',JSON.stringify(st.list.slice(-200)))}catch(_){}}
  root.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;st.v[k]=e.target.type=='checkbox'?e.target.checked:e.target.value;update()});
  root.addEventListener('change',e=>{if(e.target.dataset.k=='org'){st.v.org=e.target.checked;update()}});
  root.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;
    if(b.dataset.style){st.style=b.dataset.style;draw()}else if(b.dataset.type){st.type=b.dataset.type;draw()}
    else if(b.dataset.act=='copy'){copyRich($('.cite',root).innerHTML)}
    else if(b.dataset.act=='clear'){st.v={};draw();const f=$('input,textarea',root);if(f)f.focus()}
    else if(b.dataset.act=='add'){const has=Object.values(st.v).some(x=>String(x||'').trim()&&x!==true);if(!has){toast('Fill in the boxes first');return}st.list.push({id:Date.now()+'',s:st.style,h:cite(st.style,st.type,st.v)});st.v={};draw();toast('Added. Fill in the next source.')}
    else if(b.dataset.act=='copyall'){const L=st.list.filter(x=>x.s==st.style).sort((a,c)=>sortKey(a.h).localeCompare(sortKey(c.h)));const html=L.map(x=>x.h).join('</p><p style="font-family:\'Times New Roman\',serif;font-size:12pt;padding-left:.5in;text-indent:-.5in">');copyRich(html)}
    else if(b.dataset.act=='clearall'){st.list=st.list.filter(x=>x.s!=st.style);drawList()}
    else if(b.dataset.del){st.list=st.list.filter(x=>x.id!==b.dataset.del);drawList()}});
  draw()}
document.addEventListener('DOMContentLoaded',()=>$$('[data-cite-gen]').forEach(mount));
window.CitenestCite={cite,mla,apa,chicago,chiNote,mlaIn,apaIn};
/* ---------- school pilot form ---------- */
document.addEventListener('submit',async e=>{const f=e.target;if(!f.matches('form.lead'))return;e.preventDefault();const err=$('.err',f);err.textContent='';const d=Object.fromEntries(new FormData(f).entries());
  if(d.website){f.classList.add('done');return}delete d.website;if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email||'')){err.textContent='Please check the email address.';return}
  const btn=$('button[type=submit]',f);btn.disabled=true;btn.textContent='Sending…';
  try{const r=await fetch('https://eocxwmapxzpodifcbndz.supabase.co/rest/v1/school_leads',{method:'POST',headers:{apikey:'sb_publishable_0G45RuhkTt8U9r2Ot3z_sg_17t1wC7L',Authorization:'Bearer sb_publishable_0G45RuhkTt8U9r2Ot3z_sg_17t1wC7L','Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({...d,page:location.pathname})});if(!r.ok)throw new Error(r.status);f.classList.add('done');f.scrollIntoView({block:'center'})}
  catch(x){btn.disabled=false;btn.textContent='Request a free pilot';err.textContent='That didn’t go through. Try again in a minute.'}});
})();
