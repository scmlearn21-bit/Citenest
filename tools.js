// the free citation generator pages run on this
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
/* ---------- full generator: paste → autofill → fix highlighted boxes → checklist → PDF ---------- */
const NEED={website:['authors','title','site','date','url'],book:['authors','title','publisher','year'],journal:['authors','title','journal','volume','issue','year','pages'],news:['authors','title','paper','date'],video:['title','channel','date','url']};
const OPTIONAL={website:['publisher','accessed','org'],book:['edition','place','doi','org'],journal:['doi'],news:['pages','url'],video:['authors']};
function isoDate(d){if(!d)return'';const p=parseDate(d);if(!p)return'';if(!p.m)return String(p.y);return`${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d||1).padStart(2,'0')}`}
const pd2=s=>{const p=parseDate(s);return p&&p.m&&p.d?`${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`:''};
async function getJ(u){const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
function fromCrossref(x){const a=(x.author||[]).filter(p=>p.family||p.name).slice(0,20).map(p=>p.name||((p.given?p.given+' ':'')+p.family)).join('\n');const dp=((x.issued||x.published||{})['date-parts']||[[]])[0];const date=dp[0]?dp.join('-'):'';const isBook=/book/.test(x.type||'')&&!/chapter/.test(x.type||'');
  if(isBook)return{type:'book',v:{authors:a,title:(x.title||[''])[0]+((x.subtitle||[])[0]?': '+x.subtitle[0]:''),publisher:x.publisher||'',year:dp[0]?String(dp[0]):'',doi:x.DOI||''}};
  return{type:'journal',v:{authors:a,title:(x.title||[''])[0],journal:(x['container-title']||[''])[0],volume:x.volume||'',issue:x.issue||'',year:dp[0]?String(dp[0]):'',pages:x.page||'',doi:x.DOI||''}}}
async function autofill(q){q=String(q||'').trim();let m;
  if((m=q.match(/10\.\d{4,9}\/[^\s"<>?#]+/))){const doi=m[0].replace(/[.,;)\]]+$/,'');const j=await getJ('https://api.crossref.org/works/'+encodeURIComponent(doi));return fromCrossref(j.message)}
  const isbn=q.replace(/^isbn[:\s]*/i,'').replace(/[-\s]/g,'');
  if(/^(97[89])?\d{9}[\dXx]$/.test(isbn)){const j=await getJ('https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=ISBN:'+isbn);const d=j['ISBN:'+isbn];if(!d)throw new Error('No book found for that ISBN');
    return{type:'book',v:{authors:(d.authors||[]).slice(0,10).map(a=>a.name).join('\n'),title:d.title+(d.subtitle?': '+d.subtitle:''),publisher:((d.publishers||[])[0]||{}).name||'',year:((d.publish_date||'').match(/\d{4}/)||[''])[0],place:((d.publish_places||[])[0]||{}).name||''}}}
  if(/^https?:\/\/|^www\.|^[\w-]+(\.[\w-]+)+\//i.test(q)){const u=/^https?:/i.test(q)?q:'https://'+q;let d=null;
    try{d=await getJ('/api/meta?url='+encodeURIComponent(u))}catch(_){try{const j=await getJ('https://api.microlink.io/?url='+encodeURIComponent(u));const x=j.data||{};d={title:x.title,authors:x.author?[x.author]:[],date:x.date,site:x.publisher,type:/youtu/.test(u)?'video':'website'}}catch(__){d={}}}
    if(d.doi){try{const j=await getJ('https://api.crossref.org/works/'+encodeURIComponent(d.doi));const r=fromCrossref(j.message);r.v.url=u;return r}catch(_){}}
    const host=(()=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(_){return''}})();const type=d.type||'website';const A=(d.authors||[]).join('\n');
    if(type=='video')return{type,v:{title:d.title||'',channel:d.channel||(d.authors||[])[0]||'',date:pd2(d.date),url:u}};
    if(type=='news')return{type,v:{authors:A,title:d.title||'',paper:d.site||host,date:pd2(d.date),url:u}};
    if(type=='journal')return{type,v:{authors:A,title:d.title||'',journal:d.site||'',volume:d.volume||'',issue:d.issue||'',year:(parseDate(d.date)||{}).y?String(parseDate(d.date).y):'',pages:d.pages||'',doi:u}};
    return{type:'website',v:{authors:A,title:d.title||'',site:d.site||host,date:pd2(d.date),url:u,accessed:pd2(new Date().toISOString().slice(0,10))}}}
  const j=await getJ('https://api.crossref.org/works?rows=1&select=title,author,container-title,issued,volume,issue,page,DOI,type,publisher,subtitle&query.bibliographic='+encodeURIComponent(q));const x=(j.message.items||[])[0];if(!x)throw new Error('Nothing found. Try pasting the link instead.');return fromCrossref(x)}
let JSPDF=null;function loadPdf(){if(JSPDF)return JSPDF;JSPDF=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=()=>ok(window.jspdf.jsPDF);s.onerror=()=>no(new Error('PDF tool didn’t load'));document.head.appendChild(s)});return JSPDF}
function runsOf(html){const out=[];const re=/<i>(.*?)<\/i>|([^<]+)/g;let m;const un=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"');while((m=re.exec(html))){if(m[1]!=null)out.push({t:un(m[1]),i:true});else out.push({t:un(m[2]),i:false})}return out}
async function makePdf(style,entries,last){const jsPDF=await loadPdf();const doc=new jsPDF({unit:'pt',format:'letter'});const L=72,R=612-72,W=R-L,IND=36,LH=24,TOP=72,BOT=792-72;let page=1,y=TOP;
  const hdr=()=>{if(style=='mla'&&last){doc.setFont('times','normal');doc.setFontSize(12);const s=last.trim()+' '+page;doc.text(s,R-doc.getTextWidth(s),36+12)}else if(style=='apa'){doc.setFont('times','normal');doc.setFontSize(12);const s=String(page);doc.text(s,R-doc.getTextWidth(s),36+12)}};
  const title={mla:'Works Cited',apa:'References',chicago:'Bibliography'}[style];doc.setFontSize(12);hdr();doc.setFont('times',style=='apa'?'bold':'normal');doc.text(title,306-doc.getTextWidth(title)/2,y+12);y+=LH;
  for(const h of entries){const words=[];runsOf(h).forEach(r=>r.t.split(/(\s+)/).forEach(w=>{if(w)words.push({t:w,i:r.i})}));let line=[],lw=0,first=true;
    const flush=()=>{if(y+12>BOT){doc.addPage();page++;y=TOP;hdr()}let x=L+(first?0:IND);while(line.length&&/^\s+$/.test(line[line.length-1].t))line.pop();for(const w of line){doc.setFont('times',w.i?'italic':'normal');doc.text(w.t,x,y+12);x+=doc.getTextWidth(w.t)}y+=style=='chicago'?16:LH;first=false;line=[];lw=0};
    for(const w of words){doc.setFont('times',w.i?'italic':'normal');let ww=doc.getTextWidth(w.t);const max=W-(first?0:IND);if(/^\s+$/.test(w.t)&&!line.length)continue;
      if(lw+ww>max&&line.length){flush();if(/^\s+$/.test(w.t))continue}
      if(ww>max){/* very long URL: break it */let s=w.t;while(s){let k=s.length;while(k>1&&doc.getTextWidth(s.slice(0,k))>max-lw)k--;line.push({t:s.slice(0,k),i:w.i});lw+=doc.getTextWidth(s.slice(0,k));s=s.slice(k);if(s)flush()}continue}
      line.push(w);lw+=ww}if(line.length)flush();if(style=='chicago')y+=8}
  doc.save(title.replace(/\s+/g,'-')+'.pdf')}
function mountFull(root){const st={style:root.dataset.style||'mla',type:'website',v:{},found:{},open:false,edit:null,list:[],busy:false,msg:''};root.classList.add('gen','full');
  try{const L=JSON.parse(localStorage.getItem('cn.gen.v2')||'null');if(L&&Array.isArray(L.list)){st.list=L.list;if(!root.dataset.style&&L.style)st.style=L.style}}catch(_){}
  const persist=()=>{try{localStorage.setItem('cn.gen.v2',JSON.stringify({style:st.style,list:st.list.slice(-300)}))}catch(_){}};
  const sortKey=h=>h.replace(/<[^>]+>/g,'').replace(/^[“"']/,'').replace(/^(the|a|an)\s+/i,'').toLowerCase();
  const inText=(t,v)=>st.style=='chicago'?chiNote(t,v):st.style=='mla'?mlaIn(t,v):apaIn(t,v);
  function formHTML(){const need=NEED[st.type],opt=OPTIONAL[st.type];return FIELDS[st.type].filter(k=>!(k=='place'&&st.style!='chicago')&&!(k=='accessed'&&st.style=='apa')).map(k=>{const [lab,hint]=LABEL[k];const id='f-'+k;const val=esc(st.v[k]||'');const miss=st.found._done&&need.includes(k)&&!String(st.v[k]||'').trim();const got=st.found[k];
    const cls=miss?'miss':got?'got':'';const note=miss?'<em class="flag">We couldn’t find this. Fill it in, or leave it blank if the source doesn’t have one.</em>':'';
    if(k=='org')return`<label class="chk full" for="${id}"><input type="checkbox" id="${id}" data-k="org" ${st.v.org?'checked':''}> The author is a group or organization</label>`;
    if(k=='authors')return`<label class="full ${cls}" for="${id}">${lab} <small>${hint}</small>${note}<textarea id="${id}" data-k="authors" rows="2">${val}</textarea></label>`;
    const ty=k=='date'||k=='accessed'?'date':'text';return`<label class="${/title|url|doi|site|journal|paper/.test(k)?'full':''} ${cls}" for="${id}">${lab}${hint?` <small>${hint}</small>`:''}${note}<input id="${id}" type="${ty}" data-k="${k}" value="${val}" autocomplete="off"></label>`}).join('')}
  function draw(){const N=st.list.length,sel=st.list.filter(x=>x.on!==false).length;
    root.innerHTML=`<div class="seg" role="group" aria-label="Citation style">${Object.entries(STYLES).map(([k,l])=>`<button type="button" data-style="${k}" aria-pressed="${st.style==k}">${l}</button>`).join('')}</div>
<form class="paste" data-f="paste"><label for="pq" class="sr">Paste a link, DOI, ISBN or title</label><input id="pq" placeholder="Paste a link, DOI, ISBN or title" autocomplete="off" ${st.busy?'disabled':''}><button class="btn" type="submit" ${st.busy?'disabled':''}>${st.busy?'Looking it up…':'Cite it'}</button></form>
<p class="pq-help">${st.msg?`<b class="${/couldn/i.test(st.msg)?'warn':''}">${esc(st.msg)}</b> `:''}${st.open?'':'Websites, news articles and YouTube videos: paste the link. Books: the ISBN. Journal articles: the DOI. <button type="button" class="linkb" data-act="manual">Or fill it in yourself</button>'}</p>
${st.open?`<div class="ed"><div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><b>${st.edit?'Edit this source':'Check the details'}</b><div class="seg types" role="group" aria-label="What is it?">${Object.entries(TYPES).map(([k,l])=>`<button type="button" data-type="${k}" aria-pressed="${st.type==k}">${l}</button>`).join('')}</div></div><div class="fields">${formHTML()}</div><div class="out"><span class="lab">Preview</span><p class="cite"></p><p class="intext"></p></div><div class="acts"><button type="button" class="btn" data-act="add">${st.edit?'Save changes':'✓ Add to my list'}</button><button type="button" class="btn ghost" data-act="cancel">Cancel</button></div></div>`:''}
<section class="clist" aria-label="My citations"><div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3>My ${LISTNAME[st.style]} <span class="cnt">${N}</span></h3>${N?`<label class="chk"><input type="checkbox" data-act="all" ${sel==N?'checked':''}> Select all</label>`:''}</div>
${N?`<ol>${st.list.map((x,i)=>({x,i,h:cite(st.style,x.type,x.v)})).sort((a,b)=>sortKey(a.h).localeCompare(sortKey(b.h))).map(({x,h})=>`<li class="${x.on===false?'off':''}${x.id===window.__cnFresh?' fresh':''}"><input type="checkbox" data-on="${x.id}" ${x.on!==false?'checked':''} aria-label="Include in export"><div class="ct"><p class="cite">${h}</p><p class="in">${st.style=='chicago'?'Footnote':'In-text'}: <span>${inText(x.type,x.v)}</span></p></div><div class="ib"><button type="button" data-edit="${x.id}" aria-label="Edit">✎</button><button type="button" data-del="${x.id}" aria-label="Remove">×</button></div></li>`).join('')}</ol>
<div class="exp"><label class="lname">${st.style=='mla'?`Your last name <small>for the page header</small><input data-k2="last" value="${esc(st.last||'')}" maxlength="40" placeholder="Doe">`:''}</label><div class="acts"><button type="button" class="btn" data-act="pdf" ${sel?'':'disabled'}>⬇ Download PDF (${sel})</button><button type="button" class="btn ghost" data-act="copysel" ${sel?'':'disabled'}>Copy selected</button><a class="btn ghost" data-act="toapp" href="/">Write the paper in Citenest →</a><button type="button" class="btn ghost" data-act="clearall">Clear list</button></div></div>`:'<p class="empty-l">Your citations show up here. Add as many as you need, then pick which ones to download.</p>'}</section>`;
    if(st.open)preview();const f=st.open&&!st.edit?$('.ed .miss input,.ed .miss textarea',root):null;if(f)f.focus()}
  function preview(){const c=$('.ed .cite',root);if(!c)return;c.innerHTML=cite(st.style,st.type,st.v)||'<span style="color:#67637c">Fill in the boxes</span>';$('.ed .intext',root).innerHTML=`${st.style=='chicago'?'Footnote':'In-text'}: <code>${inText(st.type,st.v)}</code>`;
    $$('.ed label',root).forEach(l=>{const i=$('[data-k]',l);if(i&&l.classList.contains('miss')&&String(i.value||'').trim()){l.classList.remove('miss');const fl=$('.flag',l);if(fl)fl.remove()}})}
  root.addEventListener('submit',async e=>{if(e.target.dataset.f!='paste')return;e.preventDefault();const q=$('#pq',root).value.trim();if(!q)return;st.busy=true;st.msg='';draw();
    try{const r=await autofill(q);st.type=r.type;st.v=r.v;st.found={_done:true};Object.entries(r.v).forEach(([k,x])=>{if(String(x||'').trim())st.found[k]=1});const miss=NEED[st.type].filter(k=>!String(st.v[k]||'').trim());st.msg=miss.length?`Found it. We couldn’t find ${miss.length} thing${miss.length==1?'':'s'}, highlighted below.`:'Found everything. Give it a quick check, then add it.'}
    catch(x){st.type=/^https?:|^www\./i.test(q)?'website':'website';st.v=/^https?:|^www\./i.test(q)?{url:q}:{title:q};st.found={_done:true};st.msg='We couldn’t read that one automatically. Fill in the highlighted boxes.'}
    st.busy=false;st.open=true;st.edit=null;draw()});
  root.addEventListener('input',e=>{const k=e.target.dataset.k;if(k){st.v[k]=e.target.type=='checkbox'?e.target.checked:e.target.value;preview()}if(e.target.dataset.k2=='last'){st.last=e.target.value;try{localStorage.setItem('cn.gen.last',st.last)}catch(_){}}});
  root.addEventListener('change',e=>{const t=e.target;if(t.dataset.k=='org'){st.v.org=t.checked;preview()}if(t.dataset.on){const x=st.list.find(y=>y.id==t.dataset.on);if(x)x.on=t.checked;persist();draw()}if(t.dataset.act=='all'){st.list.forEach(x=>x.on=t.checked);persist();draw()}});
  root.addEventListener('click',async e=>{const b=e.target.closest('button,a');if(!b||!root.contains(b))return;
    if(b.dataset.style){st.style=b.dataset.style;persist();draw()}
    else if(b.dataset.type){st.type=b.dataset.type;draw()}
    else if(b.dataset.act=='manual'){st.open=true;st.edit=null;st.v={};st.found={};st.msg='';draw();const f=$('.ed input,.ed textarea',root);if(f)f.focus()}
    else if(b.dataset.act=='cancel'){st.open=false;st.edit=null;st.v={};st.msg='';draw()}
    else if(b.dataset.act=='add'){if(!String(st.v.title||'').trim()&&!String(st.v.authors||'').trim()){toast('Add at least a title');return}if(st.edit){const x=st.list.find(y=>y.id==st.edit);if(x){x.type=st.type;x.v={...st.v}}toast('Saved')}else{window.__cnFresh=Date.now().toString(36);setTimeout(function(){window.__cnFresh=null},60);st.list.push({id:window.__cnFresh,type:st.type,v:{...st.v},on:true});toast('Added to your list')}
      st.open=false;st.edit=null;st.v={};st.msg='';persist();draw();const pq=$('#pq',root);if(pq)pq.focus()}
    else if(b.dataset.edit){const x=st.list.find(y=>y.id==b.dataset.edit);if(!x)return;st.type=x.type;st.v={...x.v};st.found={};st.edit=x.id;st.open=true;st.msg='';draw();root.scrollIntoView({behavior:'smooth',block:'start'})}
    else if(b.dataset.del){st.list=st.list.filter(y=>y.id!=b.dataset.del);persist();draw()}
    else if(b.dataset.act=='clearall'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Click again to clear';return}st.list=[];persist();draw()}
    else if(b.dataset.act=='copysel'){const L=sel();copyRich(L.join('</p><p style="font-family:\'Times New Roman\',serif;font-size:12pt;padding-left:.5in;text-indent:-.5in">'))}
    else if(b.dataset.act=='pdf'){const L=sel();b.disabled=true;b.textContent='Making your PDF…';try{await makePdf(st.style,L,st.style=='mla'?st.last:'');toast('Downloaded')}catch(x){toast('Couldn’t make the PDF. Try Copy selected instead.')}b.disabled=false;b.textContent=`⬇ Download PDF (${L.length})`}
    else if(b.dataset.act=='toapp'){const x=st.list.find(y=>y.on!==false);if(x){e.preventDefault();location.href=clipLink(x.type,x.v)}}});
  function sel(){return st.list.filter(x=>x.on!==false).map(x=>cite(st.style,x.type,x.v)).sort((a,b)=>sortKey(a).localeCompare(sortKey(b)))}
  try{st.last=localStorage.getItem('cn.gen.last')||''}catch(_){}
  draw()}

document.addEventListener('DOMContentLoaded',()=>$$('[data-cite-gen]').forEach(el=>el.hasAttribute('data-list')?mountFull(el):mount(el)));
window.CitenestCite={cite,mla,apa,chicago,chiNote,mlaIn,apaIn,autofill,makePdf};
/* ---------- school pilot form ---------- */
document.addEventListener('submit',async e=>{const f=e.target;if(!f.matches('form.lead'))return;e.preventDefault();const err=$('.err',f);err.textContent='';const d=Object.fromEntries(new FormData(f).entries());
  if(d.website){f.classList.add('done');return}delete d.website;delete d.agree;const say=(n,m)=>{const x=f.elements[n];err.textContent=m;$$('[aria-invalid]',f).forEach(y=>{y.removeAttribute('aria-invalid');y.removeAttribute('aria-describedby')});x.setAttribute('aria-invalid','true');x.setAttribute('aria-describedby',err.id);x.focus()};
  if(!(d.name||'').trim())return say('name','Add your name.');if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email||''))return say('email','Check the email address. It should look like name@school.edu.');if(!(d.school||'').trim())return say('school','Add your school or college.');if(!f.elements.agree.checked)return say('agree','Tick the box so we can contact you.');$$('[aria-invalid]',f).forEach(y=>y.removeAttribute('aria-invalid'));
  const btn=$('button[type=submit]',f);btn.disabled=true;btn.textContent='Sending…';
  try{const r=await fetch('https://eocxwmapxzpodifcbndz.supabase.co/rest/v1/school_leads',{method:'POST',headers:{apikey:'sb_publishable_0G45RuhkTt8U9r2Ot3z_sg_17t1wC7L',Authorization:'Bearer sb_publishable_0G45RuhkTt8U9r2Ot3z_sg_17t1wC7L','Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({...d,page:location.pathname})});if(!r.ok)throw new Error(r.status);f.classList.add('done');f.scrollIntoView({block:'center'})}
  catch(x){btn.disabled=false;btn.textContent='Request beta access';err.textContent='That didn’t go through. Try again in a minute.'}});
})();
