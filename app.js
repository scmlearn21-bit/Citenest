/* Citenest — app code */
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
const root=$('#root');
const KEY='knowtle.v2',FREE=5;
const MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MA=['Jan.','Feb.','Mar.','Apr.','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
const COLORS=['#efe3c8','#d9a441','#7fb6ee','#a4442f','#3f5f93','#a07a3e','#c9b8e8','#e8a07f'];
const DARKC=['#a4442f','#3f5f93','#a07a3e'];
const FMTN={mla:'MLA',apa:'APA',chicago:'Chicago',none:'No format'};
const WCN={mla:'Works Cited',apa:'References',chicago:'Bibliography',none:'Sources'};
const MODEN={docs:'Docs style',code:'LaTeX',boxes:'Fill the boxes',md:'Markdown'};
const TYPEN={website:'Website',journal:'Journal article',book:'Book'};
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};

/* ---------- state ---------- */
let S=null;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!Array.isArray(S.papers))S={papers:[],ai:0};
let saveT=null;const save=()=>{if(saveT)return;saveT=setTimeout(()=>{saveT=null;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(typeof cloudSave=='function'&&typeof sb!='undefined'&&sb&&USER&&USER.id)cloudSave();else setSaved('Saved on this device')},40)};
function flushLocal(){if(saveT){clearTimeout(saveT);saveT=null}try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function setSaved(m){const e=document.getElementById('savest');if(e)e.textContent=m}
const newPaper=mode=>{const p={id:uid(),title:'',mode,fmt:(S&&S.ui&&S.ui.deffmt)||'mla',font:(S&&S.ui&&S.ui.deffont)||undefined,indent:0.5,updated:Date.now(),color:COLORS[Math.floor(Math.random()*COLORS.length)],head:{name:'',teacher:'',course:'',date:''},docs:'',code:'',md:'',boxes:['Abstract','Introduction','Body','Conclusion'].map(k=>({id:uid(),k,v:''})),sources:[],quotes:[]};p.code=texTemplate(p);syncAll(p);return p};
const PHD={name:'[First Name Last Name]',teacher:'[Teacher/Professor]',course:'[Course Name]',title:'[Paper Title]'};
const phDate=f=>f=='mla'?'[Day Month Year]':'[Month Day, Year]';
const phOf=(k,f)=>k=='date'?phDate(f||(P&&P.fmt)||'mla'):PHD[k];
const TEXK=[['title','title'],['author','name'],['teacher','teacher'],['course','course'],['date','date']];
function codeHead(p){return'\\documentclass{article}\n'+TEXK.map(([c,k])=>{const v=k=='title'?p.title:p.head[k];return`\\${c}{${String(v||phOf(k,p.fmt)).replace(/[{}]/g,'')}}`}).join('\n')}
const texTemplate=p=>codeHead(p)+'\n\n\\begin{document}\n\n\n\n\\end{document}\n';
const pname=p=>String((p&&(p.name||p.title))||'').trim()||'Untitled paper';
const indOf=()=>P&&P.indent!=null?P.indent:0.5;
let LASTSENT='';let P=null,TAB='write',DR=null,SHSEL=null,SFORM=null,EDR=null,SEL=null;
const touch=()=>{if(P){P.updated=Date.now();if(typeof maybeSnap=='function')maybeSnap();if(P.shareId&&typeof schedShareSync=='function')schedShareSync()}save();if(DR&&DR.kind=='sugg'&&typeof schedSugg=='function')schedSugg()};

/* ---------- accounts (Supabase) ----------
   To turn on real emails: paste your Supabase Project URL and anon public key below.
   Left blank, Citenest runs in preview mode (no real email is sent). */
const SUPABASE_URL='https://eocxwmapxzpodifcbndz.supabase.co',SUPABASE_ANON_KEY='sb_publishable_0G45RuhkTt8U9r2Ot3z_sg_17t1wC7L';
let sb=null,USER=null,AUTH=null;
if(!SUPABASE_URL&&S.demoUser)USER={email:S.demoUser};
(async()=>{if(!SUPABASE_URL||!SUPABASE_ANON_KEY)return;try{const m=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');sb=m.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  const {data}=await sb.auth.getSession();USER=data.session?{email:data.session.user.email,id:data.session.user.id}:null;paintAcct();if(USER)cloudLoad();
  sb.auth.onAuthStateChange((e,s)=>{const was=USER&&USER.id;USER=s?{email:s.user.email,id:s.user.id}:null;paintAcct();if(USER&&USER.id!==was){cloudLoad();const hh=location.hash.slice(1);if(!hh)setTimeout(loadSharedWithMe,0);else if(/^view\//.test(hh)&&!(AUTH&&AUTH.step=='password'))setTimeout(route,0)}
    if(s&&(e==='SIGNED_IN'||e==='PASSWORD_RECOVERY')){let pend=null;try{pend=JSON.parse(localStorage.getItem('cn.pending'))}catch(_){}
      if(pend&&Date.now()-pend.t<864e5){localStorage.removeItem('cn.pending');if(/[?&#](code|access_token|token_hash)=/.test(location.href))history.replaceState(null,'',location.pathname);
        if(!AUTH||AUTH.step!=='password'){AUTH={mode:pend.mode,step:'password',email:s.user.email};setTimeout(renderAuth,0)}}}})}catch(e){console.log('[Citenest] Supabase failed to load',e)}})();
const PWR=[['10+ characters',p=>p.length>=10],['An uppercase letter',p=>/[A-Z]/.test(p)],['A lowercase letter',p=>/[a-z]/.test(p)],['A number',p=>/\d/.test(p)],['A symbol (! @ # $ …)',p=>/[^A-Za-z0-9\s]/.test(p)],['No spaces',p=>p.length>0&&!/\s/.test(p)],['Not your email name',p=>{const n=String(AUTH&&AUTH.email||'').split('@')[0].toLowerCase();return p.length>0&&!(n.length>=3&&p.toLowerCase().includes(n))}]];
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const demoUsers=()=>{try{return JSON.parse(localStorage.getItem('knowtle.demoUsers'))||{}}catch(e){return{}}};
/* cloud sync: each account's papers live in the Supabase table user_data (see README for the SQL) */
let cloudT=null,dirty=false,lastCloud=0,pushing=false;
function cloudSave(){if(!sb||!USER||!USER.id)return;dirty=true;setSaved('Saving…');if(cloudT)return;cloudT=setTimeout(pushCloud,Math.max(0,800-(Date.now()-lastCloud)))}
async function pushCloud(){cloudT=null;if(!dirty||!sb||!USER||!USER.id)return;if(pushing){cloudT=setTimeout(pushCloud,250);return}
  dirty=false;pushing=true;lastCloud=Date.now();
  try{const {error}=await sb.from('user_data').upsert({user_id:USER.id,data:{papers:S.papers,ai:S.ai||0,checks:S.checks||0},updated_at:new Date().toISOString()});
    if(error)throw error;setSaved(dirty?'Saving…':'Saved to your account')}
  catch(e){dirty=true;setSaved(navigator.onLine===false?'Offline · saved on this device':'Retrying…');console.log('[Citenest] sync error',e&&e.message);if(!cloudT)cloudT=setTimeout(pushCloud,3000)}
  pushing=false;if(dirty&&!cloudT)cloudT=setTimeout(pushCloud,800)}
function flushAll(){flushLocal();if(sb&&USER&&USER.id){dirty=true;if(cloudT){clearTimeout(cloudT);cloudT=null}pushCloud()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushAll()});
addEventListener('pagehide',flushAll);addEventListener('online',()=>{if(sb&&USER&&USER.id){dirty=true;pushCloud()}});
setInterval(()=>{if(P)flushLocal()},5000);
async function cloudLoad(){if(!sb||!USER||!USER.id)return;try{const {data,error}=await sb.from('user_data').select('data').eq('user_id',USER.id).maybeSingle();if(error)throw error;
  if(data&&data.data){const m=new Map();[...(data.data.papers||[]),...S.papers].forEach(p=>{const q=m.get(p.id);if(!q||(p.updated||0)>(q.updated||0))m.set(p.id,p)});
    S.papers=[...m.values()];S.ai=Math.max(S.ai||0,data.data.ai||0);S.checks=Math.max(S.checks||0,data.data.checks||0);
    try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(!P)route();paintAcct()}
  cloudSave()}catch(e){console.log('[Citenest] could not load your saved papers',e)}}
async function afterAuth(email){if(sb){const {data}=await sb.auth.getUser();USER=data&&data.user?{email:data.user.email,id:data.user.id}:{email};cloudLoad()}else USER={email};setTimeout(goAfter,0)}
function paintAcct(){$$('.acct').forEach(a=>{const gear=a.closest('.sidefoot')?'':`<a class="gear" href="#settings" aria-label="Settings" title="Settings"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" stroke="currentColor" stroke-width="1.6" fill="none"/></svg></a>`;a.innerHTML=gear+(USER?`<span class="credits" title="${esc(USER.email)}" style="max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(USER.email)}</span><button class="ghost sm" data-act="logout">Log out</button>`:`<button class="ghost sm" data-act="auth" data-m="login">Log in</button><button class="btn sm" data-act="auth" data-m="signup">Sign up</button>`)})}
function setErr(m){const e=$('#aerr');if(e)e.textContent=m||''}
function busyBtn(on,label){const b=$('#mbox form .btn');if(!b)return;if(on){b.dataset.lbl=b.textContent;b.textContent=label;b.disabled=true}else{b.textContent=b.dataset.lbl||b.textContent;b.disabled=false}}
function renderAuth(){const A=AUTH,demo=!sb,em=`<b style="color:var(--ink)">${esc(A.email)}</b>`;
  let h=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="logo" style="font-size:22px">citenest<i>.</i></span><button class="x" data-act="closem" aria-label="Close">×</button></div>`;
  if(demo&&A.step!='done')h+=`<p class="demo">Preview mode: accounts aren’t connected yet, so no real email is sent.</p>`;
  if(A.step=='email')h+=`<h2>${A.mode=='signup'?'Create your account':'Reset your password'}</h2><p class="mute" style="margin:0">We’ll email you a code to make sure it’s really you.</p>
<form id="af-email"><label for="a-email">Email</label><input id="a-email" type="email" autocomplete="email" required value="${esc(A.email)}">${A.mode=='signup'?'<label class="row" style="gap:8px;margin-top:14px;font-weight:500;color:var(--ink);flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="a-age" style="width:16px;height:16px;padding:0;flex:none;margin-top:2px"><span>I’m 13 or older and I agree to the <a href="#terms" target="_blank">Terms</a> and <a href="#privacy" target="_blank">Privacy Policy</a>.</span></label>':''}<button class="btn wide">Send me a code</button></form><p class="err" id="aerr"></p>
<p class="mute sw">${A.mode=='signup'?'Already have an account? <a href="#" data-act="auth" data-m="login">Log in</a>':'<a href="#" data-act="auth" data-m="login">Back to log in</a>'}</p>`;
  if(A.step=='pin')h+=`<h2>Check your email</h2><p class="mute" style="margin:0">We sent an email to ${em}. ${demo?'':'Click the link in it (on this device), or type the code if the email has one.'}${demo?` Preview code: <b style="color:var(--mus)">${A.demoCode}</b>`:''}</p>
<form id="af-pin"><label for="a-pin">Code</label><input id="a-pin" class="pin" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required><button class="btn wide">Verify</button></form><p class="err" id="aerr"></p>
<p class="mute sw">Didn’t get it? Check spam or <a href="#" data-act="resend">send a new code</a>.<br><a href="#" data-act="auth" data-m="${A.mode}">Use a different email</a></p>`;
  if(A.step=='password')h+=`<h2>${A.mode=='reset'?'Choose a new password':'Create a password'}</h2><p class="mute" style="margin:0">It has to check every box below.</p>
<form id="af-pw"><label for="a-pw">Password</label><div class="pwrow"><input id="a-pw" type="password" autocomplete="new-password" required><button type="button" class="ghost sm" data-act="showpw">Show</button></div>
<div class="pmeter"><i id="pwbar"></i></div><ul class="rules" id="pwrules"></ul>
<label for="a-pw2">Type it again</label><input id="a-pw2" type="password" autocomplete="new-password" required><p id="pwmatch" style="font-size:13px;margin:6px 0 0;color:var(--mute)"></p>
<button class="btn wide" id="pwgo" disabled>${A.mode=='reset'?'Save new password':'Create account'}</button></form><p class="err" id="aerr"></p>`;
  if(A.step=='login')h+=`<h2>Welcome back</h2>
<form id="af-login"><label for="a-email">Email</label><input id="a-email" type="email" autocomplete="email" required value="${esc(A.email)}"><label for="a-pw">Password</label><div class="pwrow"><input id="a-pw" type="password" autocomplete="current-password" required><button type="button" class="ghost sm" data-act="showpw">Show</button></div><button class="btn wide">Log in</button></form><p class="err" id="aerr"></p>
<p class="mute sw"><a href="#" data-act="forgot">Forgot password?</a> · New here? <a href="#" data-act="auth" data-m="signup">Sign up</a></p>`;
  if(A.step=='done')h+=`<h2>You’re all set</h2><p class="mute">Signed in as ${em}.${sb?' Your papers now save to your account, so you can open them on any device.':''}</p><button class="btn wide" data-act="closem">Start researching</button>`;
  $('#mbox').innerHTML=h;$('#modal').hidden=false;if(A.step=='password')pwCheck();const f=$('#mbox input');if(f)f.focus()}
function pwCheck(){const p=$('#a-pw').value,p2=$('#a-pw2').value,res=PWR.map(([l,f])=>[l,f(p)]),n=res.filter(r=>r[1]).length,all=n==PWR.length;
  $('#pwrules').innerHTML=res.map(([l,ok])=>`<li class="${ok?'ok':''}">${ok?'✓':'○'} ${l}</li>`).join('');
  const bar=$('#pwbar');bar.style.width=(p?n/PWR.length*100:0)+'%';bar.style.background=all?'var(--ok)':n>=4?'var(--mus)':'var(--bad)';
  const m=$('#pwmatch');m.textContent=p2?(p===p2?'✓ Passwords match':'Passwords don’t match yet'):'';m.style.color=p2&&p===p2?'var(--ok)':'var(--mute)';
  $('#pwgo').disabled=!(all&&p===p2)}
async function sendCode(){const A=AUTH;
  if(sb){const {error}=await sb.auth.signInWithOtp({email:A.email,options:{shouldCreateUser:A.mode=='signup',emailRedirectTo:location.origin+location.pathname}});if(!error)try{localStorage.setItem('cn.pending',JSON.stringify({email:A.email,mode:A.mode,t:Date.now()}))}catch(_){}if(error)throw new Error(/signups not allowed|not found/i.test(error.message)?'There’s no account with that email.':error.message);return}
  if(A.mode=='reset'&&!demoUsers()[A.email])throw new Error('There’s no account with that email.');
  A.demoCode=String(Math.floor(100000+Math.random()*900000))}
async function authSubmit(id){const A=AUTH;setErr('');
  if(id=='af-email'){A.email=$('#a-email').value.trim().toLowerCase();if(A.mode=='signup'&&!$('#a-age').checked)return setErr('Please confirm you’re 13 or older and agree to the Terms.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(A.email))return setErr('Enter a real email address.');
    busyBtn(true,'Sending…');try{await sendCode()}catch(e){busyBtn(false);return setErr(e.message||'Couldn’t send the code. Try again.')}A.step='pin';return renderAuth()}
  if(id=='af-pin'){const code=$('#a-pin').value.replace(/\D/g,'');if(code.length<6)return setErr('Enter the code from your email.');busyBtn(true,'Checking…');
    try{if(sb){const {error}=await sb.auth.verifyOtp({email:A.email,token:code,type:'email'});if(error)throw new Error(/expired|invalid/i.test(error.message)?'That code is wrong or expired.':error.message)}else if(code!==A.demoCode)throw new Error('That code doesn’t match.')}
    catch(e){busyBtn(false);return setErr(e.message)}A.step='password';return renderAuth()}
  if(id=='af-pw'){const p=$('#a-pw').value;if(!PWR.every(r=>r[1](p))||p!==$('#a-pw2').value)return;busyBtn(true,'Saving…');
    try{if(sb){const {error}=await sb.auth.updateUser({password:p});if(error)throw error}else{const u=demoUsers();u[A.email]=await sha(p);localStorage.setItem('knowtle.demoUsers',JSON.stringify(u));S.demoUser=A.email;save()}}
    catch(e){busyBtn(false);return setErr(e.message||'Couldn’t save your password.')}
    try{localStorage.removeItem('cn.pending')}catch(_){}await afterAuth(A.email);A.step='done';paintAcct();return renderAuth()}
  if(id=='af-login'){A.email=$('#a-email').value.trim().toLowerCase();const p=$('#a-pw').value;if(!A.email||!p)return setErr('Enter your email and password.');busyBtn(true,'Logging in…');
    try{if(sb){const {error}=await sb.auth.signInWithPassword({email:A.email,password:p});if(error)throw new Error(/invalid/i.test(error.message)?'Wrong email or password.':error.message)}
      else{const u=demoUsers();if(!u[A.email])throw new Error('There’s no account with that email.');if(u[A.email]!==await sha(p))throw new Error('Wrong email or password.');S.demoUser=A.email;save()}}
    catch(e){busyBtn(false);return setErr(e.message)}
    try{localStorage.removeItem('cn.pending')}catch(_){}await afterAuth(A.email);paintAcct();$('#modal').hidden=true;toast('Logged in')}}

/* ---------- capabilities ---------- */
const use=n=>(window.claude&&typeof claude.use==='function')?claude.use(n).catch(()=>null):Promise.resolve(null);
const sampP=use('sample'),dlP=use('downloads');
// AI features stay hidden until AI works here. Set AI_SERVER to true after you deploy the "ai" Supabase Edge Function.
const AI_SERVER=false;let AIOK=AI_SERVER;sampP.then(s=>{if(s&&!AIOK){AIOK=true;if(DR)renderDrawer()}}).catch(()=>{});
async function saveFile(name,blob){const d=await dlP;
  if(d){try{await d.save({filename:name,data:blob});toast('Saved '+name)}catch(e){toast('Download cancelled')}return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();toast('Downloaded '+name)}catch(e){toast('Downloads are blocked here')}}
let tT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),2600)}
async function copy(html,text){try{if(html&&window.ClipboardItem)await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]);else await navigator.clipboard.writeText(text);toast('Copied');return true}
  catch(e){try{await navigator.clipboard.writeText(text);toast('Copied as plain text');return true}catch(_){toast('Copy was blocked');return false}}}

/* ---------- citations ---------- */
function pa(t){return String(t||'').split(/\n|;/).map(s=>s.trim()).filter(Boolean).map(s=>{if(s.includes(',')){const[l,...f]=s.split(',');return{l:l.trim(),f:f.join(' ').trim()}}const w=s.split(/\s+/);return w.length<2?{l:s,f:''}:{l:w.pop(),f:w.join(' ')}})}
const LF=a=>a.f?`${a.l}, ${a.f}`:a.l,FL=a=>`${a.f} ${a.l}`.trim();
const ini=f=>String(f||'').split(/\s+/).filter(Boolean).map(n=>n[0].toUpperCase()+'.').join(' ');
const ep=s=>/[.?!]$/.test(String(s||'').trim())?'':'.';
const end=s=>{s=String(s||'').trim();return s?s+ep(s):''};
const I=s=>s?`<i>${esc(s)}</i>`:'';
const J=(a,s=', ')=>a.filter(Boolean).join(s);
const dash=p=>String(p||'').replace(/\s*-+\s*/,'–');
const bare=u=>String(u||'').replace(/^https?:\/\//,'');
const acc=s=>{if(!s)return null;const[y,m,d]=s.split('-');return{y,m:+m,d:+d}};
function mla(c){const a=pa(c.authors),o=[];
  const au=a.length==1?LF(a[0]):a.length==2?`${LF(a[0])}, and ${FL(a[1])}`:a.length>2?`${LF(a[0])}, et al.`:'';
  if(au)o.push(esc(end(au)));
  if(c.title)o.push(c.type=='book'?I(c.title)+ep(c.title):`“${esc(end(c.title))}”`);
  let k;if(c.type=='journal')k=[I(c.container),c.vol&&'vol. '+esc(c.vol),c.no&&'no. '+esc(c.no),esc(c.year),c.pages&&'pp. '+esc(dash(c.pages)),esc(bare(c.url))];
  else if(c.type=='book')k=[esc(c.publisher),esc(c.year)];else k=[I(c.container),esc(c.year),esc(bare(c.url))];
  const ks=J(k);if(ks)o.push(ks+'.');
  const x=acc(c.accessed);if(c.type=='website'&&x&&x.m)o.push(`Accessed ${x.d} ${MA[x.m-1]} ${x.y}.`);
  return o.join(' ')}
function apa(c){const a=pa(c.authors),n=a.map(x=>J([x.l,ini(x.f)]));const au=!n.length?'':n.length==1?n[0]:n.slice(0,-1).join(', ')+', & '+n.at(-1);
  const ti=c.type=='journal'?esc(end(c.title)):I(c.title)+ep(c.title);const yr=esc(c.year||'n.d.');
  let s=au?`${esc(end(au))} (${yr}). ${ti}`:`${ti} (${yr}).`;
  if(c.type=='journal'&&c.container)s+=` ${I(c.container)}${c.vol?', '+I(c.vol):''}${c.no?'('+esc(c.no)+')':''}${c.pages?', '+esc(dash(c.pages)):''}.`;
  if(c.type=='book'&&c.publisher)s+=' '+esc(end(c.publisher));
  if(c.type=='website'&&c.container)s+=' '+esc(end(c.container));
  if(c.url&&c.type!='book')s+=' '+esc(c.url);return s}
const chAu=a=>!a.length?'':a.length==1?LF(a[0]):a.length==2?`${LF(a[0])}, and ${FL(a[1])}`:`${LF(a[0])}, ${a.slice(1,-1).map(FL).join(', ')}, and ${FL(a.at(-1))}`;
function chi(c){const a=pa(c.authors),o=[],au=chAu(a);if(au)o.push(esc(end(au)));
  if(c.type=='book'){if(c.title)o.push(I(c.title)+ep(c.title));const pb=J([esc(c.publisher),esc(c.year)]);if(pb)o.push(pb+'.')}
  else{if(c.title)o.push(`“${esc(end(c.title))}”`);
    if(c.type=='journal'&&c.container)o.push(`${I(c.container)}${c.vol?' '+esc(c.vol):''}${c.no?', no. '+esc(c.no):''}${c.year?' ('+esc(c.year)+')':''}${c.pages?': '+esc(dash(c.pages)):''}.`);
    else{if(c.container)o.push(esc(end(c.container)));if(c.year)o.push(esc(c.year)+'.')}
    if(c.url)o.push(esc(c.url)+'.')}
  return o.join(' ')}
const FMT={mla,apa,chicago:chi};
function plainCite(c){const a=pa(c.authors).map(FL).join(', ');return[a&&esc(a),c.title&&(c.type=='book'?I(c.title):esc(c.title)),c.container&&I(c.container),c.publisher&&esc(c.publisher),c.year&&esc(c.year),c.url&&esc(c.url)].filter(Boolean).join('. ').replace(/\.\./g,'.')+'.'}
FMT.none=plainCite;
const texKind=cls=>cls=='beamer'?'slides':/poster/.test(cls)?'poster':cls=='letter'?'letter':cls=='moderncv'?'cv':cls=='exam'?'exam':(cls=='report'||cls=='book')?'book':'article';
window.__kx=()=>{if(P&&TAB=='write'){refreshPreview();const r=document.getElementById('mathst');if(r)r.textContent='Math ready'}if(document.getElementById('msout'))updMS()};
const SYM=[['\\frac{a}{b}','a/b'],['x^{2}','x²'],['x_{i}','xᵢ'],['\\sqrt{x}','√x'],['\\sum_{i=1}^{n}','Σ'],['\\int_{a}^{b}','∫'],['\\lim_{x \\to 0}','lim'],['\\infty','∞'],['\\pi','π'],['\\theta','θ'],['\\alpha','α'],['\\Delta','Δ'],['\\pm','±'],['\\neq','≠'],['\\leq','≤'],['\\geq','≥'],['\\approx','≈'],['\\cdot','·'],['\\times','×'],['\\rightarrow','→'],['\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}','matrix'],['\\vec{v}','vector'],['\\ce{H2O}','H₂O']];
let MS='x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}';
function libMath(){$('#lib').innerHTML=libHead('the math corner','Math snippets','Type LaTeX math, see it right away, then copy it into notes, Markdown, Notion, Discord, Overleaf or anywhere that shows math.')+
`<div class="card" style="margin-top:0"><label for="msin">LaTeX</label><textarea id="msin" rows="3" spellcheck="false" style="font-family:'JetBrains Mono',monospace">${esc(MS)}</textarea>
<div class="chips" style="margin-top:10px">${SYM.map(([t,l],i)=>`<button class="chip" data-act="msym" data-i="${i}" title="${esc(t)}">${esc(l)}</button>`).join('')}</div>
<div id="msout" class="msout"></div>
<div class="row" style="margin-top:12px">${[['md','Markdown inline $…$'],['mdb','Markdown block $$…$$'],['tex','LaTeX \\[ … \\]'],['raw','Just the code'],['mathml','MathML (for Word)']].map(([k,l])=>`<button class="ghost sm" data-act="mscopy" data-k="${k}">${esc(l)}</button>`).join('')}</div>
<p class="mute" style="font-size:12.5px;margin:10px 0 0">Inline math sits inside a sentence. Block math gets its own centered line.</p></div>`;updMS()}
function updMS(){const o=$('#msout');if(o)o.innerHTML=MS.trim()?kx(MS,true):'<span class="mute">Type something above.</span>'}

const shortT=s=>{const l=pa(s.authors)[0]?.l;const t=String(s.title||'Untitled');return(l?l+' — ':'')+(t.length>40?t.slice(0,38)+'…':t)};
function inText(c,pg,fmt){const f=fmt||P.fmt,a=pa(c.authors);if(f=='none'){const i=P?P.sources.indexOf(c):-1;return`[${i>=0?i+1:'?'}${pg?', p. '+pg:''}]`}const sh=String(c.title||'Untitled').split(/[:.?!]/)[0].split(/\s+/).slice(0,3).join(' ');
  const w=!a.length?`“${sh}”`:a.length==1?a[0].l:a.length==2?(f=='apa'?`${a[0].l} & ${a[1].l}`:`${a[0].l} and ${a[1].l}`):`${a[0].l} et al.`;
  if(f=='mla')return`(${w}${pg?' '+pg:''})`;
  if(f=='apa')return`(${w}, ${c.year||'n.d.'}${pg?', p. '+pg:''})`;
  return`(${w} ${c.year||'n.d.'}${pg?', '+pg:''})`}
const skey=s=>((pa(s.authors)[0]?.l||s.title||'')+'').toLowerCase();
const sortedSrc=(p=P)=>p.fmt=='none'?p.sources.slice():p.sources.slice().sort((x,y)=>skey(x).localeCompare(skey(y)));

/* ---------- paper assembly ---------- */
function inl(s){const M=[];s=String(s).replace(/\$\$([\s\S]+?)\$\$/g,(m,t)=>{M.push(kx(t,true));return'\u0003'+(M.length-1)+'\u0003'}).replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$/g,(m,p,t)=>{M.push(kx(t,false));return p+'\u0003'+(M.length-1)+'\u0003'});return inl0(s).replace(/\u0003(\d+)\u0003/g,(m,i)=>M[+i])}
function inl0(s){return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/__(.+?)__/g,'<u>$1</u>').replace(/\*(.+?)\*/g,'<i>$1</i>')
  .replace(/\[cite\s+(\d+)(?:\s*,\s*(?:p+\.?\s*)?([^\]]+))?\]/gi,(m,n,pg)=>{const c=P.sources[+n-1];return c?esc(inText(c,pg&&pg.trim())):`<span style="color:#b3261e">[no source ${esc(n)}]</span>`})}
function mk(t){const L=String(t||'').split('\n');let o='',para=[],list=null;
  const fp=()=>{if(para.length){o+=`<p>${inl(para.join(' '))}</p>`;para=[]}};
  const fl=()=>{if(list){o+=`</${list}>`;list=null}};
  for(let i=0;i<L.length;i++){const l=L[i].trimEnd();let m;
    if(!l.trim()){fp();fl();continue}
    if(/^@(name|teacher|class|date|title)\b/i.test(l.trim())){fp();fl();continue}
    if(m=l.match(/^\s*\\begin\s*\{([^}]+)\}/)){fp();fl();const nm=m[1],buf=[];let d=0;for(let j=i;j<L.length;j++){buf.push(L[j]);d+=(L[j].match(new RegExp('\\\\begin\\s*\\{'+rx(nm)+'\\}','g'))||[]).length-(L[j].match(new RegExp('\\\\end\\s*\\{'+rx(nm)+'\\}','g'))||[]).length;i=j;if(d<=0)break}o+=`<div class="rawtex">${texSnip(buf.join('\n'))}</div>`;continue}
    if(m=l.match(/^\s*!\[[^\]]*\]\(([^)]+)\)\s*$/)){fp();fl();const k=m[1].trim(),src=(P&&P.images||{})[k]||(/^(https?:|data:image)/.test(k)?k:'');o+=src?`<p class="ctr"><img class="dimg" src="${esc(src)}" alt=""></p>`:`<p class="ctr" style="color:#b3261e">[missing image ${esc(k)}]</p>`;continue}
    if(m=l.match(/^(#{1,3})\s+(.*)/)){fp();fl();const n=m[1].length;o+=`<h${n}>${inl(m[2])}</h${n}>`;continue}
    if(/^\s*---+\s*$/.test(l)){fp();fl();o+='<hr class="pb">';continue}
    if(m=l.match(/^>\s?(.*)/)){fp();fl();o+=`<blockquote>${inl(m[1])}</blockquote>`;continue}
    if(m=l.match(/^\s*[-*]\s+(.*)/)){fp();if(list!='ul'){fl();o+='<ul>';list='ul'}o+=`<li>${inl(m[1])}</li>`;continue}
    if(m=l.match(/^\s*\d+[.)]\s+(.*)/)){fp();if(list!='ol'){fl();o+='<ol>';list='ol'}o+=`<li>${inl(m[1])}</li>`;continue}
    if(m=l.match(/^!center\s+(.*)/i)){fp();fl();o+=`<p class="ctr">${inl(m[1])}</p>`;continue}
    fl();para.push(l.trim())}
  fp();fl();return o}
function fdate(s,f){if(!s)return'';const x=/^\d{4}-\d{2}-\d{2}$/.test(s)?acc(s):null;if(!x)return s;return f=='mla'?`${x.d} ${MF[x.m-1]} ${x.y}`:`${MF[x.m-1]} ${x.d}, ${x.y}`}
function headHTML(edit){const h=P.head,f=P.fmt;
  const val=k=>k=='title'?P.title:k=='date'?fdate(h.date,f):h[k];
  const gray=s=>`<span style="color:#8a8a8a">${esc(s)}</span>`;
  const F=k=>edit?`<span class="hf" contenteditable="true" spellcheck="false" data-hf="${k}" data-ph="${esc(phOf(k))}">${esc(val(k)||'')}</span>`:(val(k)?esc(val(k)):gray(phOf(k)));
  const last=(h.name||'').trim().split(/\s+/).pop();
  const L=k=>`<p>${F(k)}</p>`,C=k=>`<p class="ctr">${F(k)}</p>`;
  if(f=='none')return`<div class="hd">${edit||P.title?`<p class="ctr"><b>${F('title')}</b></p>`:''}</div>`;
  if(f=='mla')return`<div class="hd"><p class="rh" style="text-align:right">${last?esc(last):gray('[Last Name]')} 1</p>${['name','teacher','course','date'].map(L).join('')}${C('title')}</div>`;
  if(f=='apa')return`<div class="hd"><p class="rh" style="text-align:right">1</p><p>&nbsp;</p><p>&nbsp;</p><p class="ctr"><b>${F('title')}</b></p><p>&nbsp;</p>${['name','course','teacher','date'].map(C).join('')}<hr class="pb"><p class="ctr"><b>${val('title')?esc(val('title')):gray(phOf('title'))}</b></p></div>`;
  return`<div class="hd"><p class="ctr"><b>${F('title')}</b></p>${['name','course','teacher','date'].map(C).join('')}<p>&nbsp;</p></div>`}
function parseCodeHead(){const tm=P.code.match(/\\title\s*(?:\[[^\]]*\])?\s*\{/);if(tm){const a=rArg(P.code,tm.index+tm[0].length-1);if(a){let v=texInlMd(a[0]).replace(/[*_]{1,2}|\$/g,'').replace(/\\[a-zA-Z]+\*?/g,'').replace(/[{}]/g,'').replace(/\s+/g,' ').trim();if(/^\[.*\]$/.test(v))v='';P.title=v}}for(const m of P.code.matchAll(/\\(author|teacher|course|date)\{([^{}]*)\}/g)){let v=m[2].trim();if(/\[[^\]]*\]/.test(v))v='';if(/^\\today$/.test(v))v=m[1]=='date'?today():'';v=v.replace(/\\[a-zA-Z]+/g,'').trim();const k=m[1]=='author'?'name':m[1];if(k=='title')P.title=v;else P.head[k]=v}syncFields()}
function syncFields(except){$$('[data-h]').forEach(x=>{if(x!==except&&document.activeElement!==x)x.value=x.dataset.h=='date'?fdate(P.head.date,P.fmt):(P.head[x.dataset.h]||'')});
  ['#d-title','#btitle'].forEach(s=>{const x=$(s);if(x&&x!==except&&document.activeElement!==x)x.value=P.title});const st=$('#sideTitle');if(st&&document.activeElement!==st)st.value=P.name||P.title||'';const tt=$('.pt.on span');if(tt)tt.textContent=pname(P)}
function setCodeField(k,v){if(!P||P.mode!='code')return;const c=k=='name'?'author':k;const line='\\'+c+'{'+String(v||phOf(k)).replace(/[{}]/g,'')+'}';const re=new RegExp('\\\\'+c+'\\{[^{}]*\\}');
  if(re.test(P.code))P.code=P.code.replace(re,()=>line);else return;
  const ce=$('#codeed');if(ce&&document.activeElement!==ce)ce.value=P.code}
/* ---------- LaTeX engine (KaTeX for math, our renderer for the document) ---------- */
const TXSPECIAL=['beamer','tikzposter','a0poster','baposter','letter','moderncv','exam','report','book'];
function texClass(src){const m=String(src||'').replace(/(^|[^\\])%.*$/gm,'$1').match(/\\documentclass\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/);return m?{cls:m[2].trim(),opts:m[1]||''}:{cls:'article',opts:''}}
const isNative=()=>!!P&&P.mode=='code'&&(P.fmt=='none'||TXSPECIAL.includes(texClass(P.code).cls));
function readGroup(s,i,open,close){let j=i;while(j<s.length&&/\s/.test(s[j]))j++;if(s[j]!==open)return null;let d=0;
  for(let k=j;k<s.length;k++){const ch=s[k];if(ch==='\\'){k++;continue}if(ch===open)d++;else if(ch===close){d--;if(d===0)return[s.slice(j+1,k),k+1]}}return[s.slice(j+1),s.length]}
const rArg=(s,i)=>readGroup(s,i,'{','}'),rOpt=(s,i)=>readGroup(s,i,'[',']');
function findEnd(s,name,from){const re=/\\(begin|end)\s*\{([^}]+)\}/g;re.lastIndex=from;let d=1,m;
  while((m=re.exec(s))){if(m[2]!==name)continue;if(m[1]=='begin')d++;else if(--d===0)return[m.index,re.lastIndex]}return[s.length,s.length]}
function splitTop(s,tok){const re=new RegExp('\\\\begin\\s*\\{[^}]+\\}|\\\\end\\s*\\{[^}]+\\}|'+tok.source+'|[{}]|\\\\.','g'),full=new RegExp('^(?:'+tok.source+')$');
  const parts=[];let depth=0,bd=0,last=0,m;
  while((m=re.exec(s))){const t=m[0];if(t==='{'){bd++;continue}if(t==='}'){bd--;continue}
    if(/^\\begin/.test(t)){depth++;continue}if(/^\\end/.test(t)){depth--;continue}
    if(depth===0&&bd===0&&full.test(t)){parts.push({text:s.slice(last,m.index),tok:t});last=re.lastIndex}}
  parts.push({text:s.slice(last),tok:null});return parts}
function txLen(w){w=String(w||'').trim();let m;if((m=w.match(/^([\d.]*)\s*\\(textwidth|linewidth|columnwidth|paperwidth|hsize)/)))return((m[1]?parseFloat(m[1]):1)*100)+'%';
  if((m=w.match(/^(-?[\d.]+)\s*(cm|mm|in|pt|em|ex|px|bp)$/)))return m[1]+(m[2]=='bp'?'pt':m[2]);return'auto'}
const fdateLong=s=>{const x=acc(s);return x&&x.m?`${MF[x.m-1]} ${x.d}, ${x.y}`:s};
const unp=h=>{const m=String(h).trim().match(/^<p(?: class="[^"]*")?>([\s\S]*)<\/p>$/);return m&&!/<p[ >]/.test(m[1])?m[1]:h};
const prefixFirst=(h,pre)=>/^\s*<p[^>]*>/.test(h)?h.replace(/^(\s*<p[^>]*>)/,'$1'+pre):pre+h;
const kx=(t,d,macros)=>{if(window.katex){try{return katex.renderToString(t,{displayMode:!!d,throwOnError:false,strict:'ignore',macros:macros||{}})}catch(e){}}return d?`<div class="tx-rawm">${esc(t)}</div>`:`<code>${esc(t)}</code>`};
const MATHENV='equation\\*?|align\\*?|gather\\*?|multline\\*?|eqnarray\\*?|alignat\\*?|flalign\\*?|displaymath|math';
function mathPass(s,C){
  s=s.replace(new RegExp('\\\\begin\\{('+MATHENV+')\\}(\\{[^}]*\\})?([\\s\\S]*?)\\\\end\\{\\1\\}','g'),(m,env,x,body)=>{
    const base=env.replace('*','');const star=/\*$/.test(env)||base=='displaymath'||base=='math';let lab=null;
    body=body.replace(/\\label\s*\{([^}]*)\}/g,(q,k)=>{lab=k.trim();return''});const nonum=/\\nonumber|\\notag/.test(body);body=body.replace(/\\nonumber|\\notag/g,'');
    let tex;if(base=='equation'||base=='displaymath'||base=='math')tex=body;else if(base=='gather'||base=='multline')tex='\\begin{gathered}'+body+'\\end{gathered}';
    else if(base=='eqnarray')tex='\\begin{aligned}'+body.replace(/&\s*([^&]*?)\s*&/g,'&$1 ')+'\\end{aligned}';else tex='\\begin{aligned}'+body+'\\end{aligned}';
    let tag='';if(!star&&!nonum&&base!='math'){C.c.eq++;tag=String(C.c.eq);if(lab)C.labels[lab]=tag}return C.math(tex,true,tag)});
  s=s.replace(/\$\$([\s\S]+?)\$\$/g,(m,b)=>C.math(b,true,''));
  s=s.replace(/(^|[^\\])\\\[([\s\S]+?)\\\]/g,(m,p,b)=>p+C.math(b,true,''));
  s=s.replace(/\\\(([\s\S]+?)\\\)/g,(m,b)=>C.math(b,false));
  s=s.replace(/(^|[^\\])\$((?:\\\$|[^$])+?)\$/g,(m,p,b)=>p+C.math(b,false));
  return s}
function collectMacros(s,C){const kill=[];let m;const re=/\\(?:re|provide)?newcommand\*?\s*\{?\s*\\([a-zA-Z]+)\s*\}?\s*(?:\[(\d)\])?\s*(?:\[([^\]]*)\])?/g;
  while((m=re.exec(s))){const a=rArg(s,re.lastIndex);if(!a)continue;C.tmac[m[1]]={n:+(m[2]||0),body:a[0]};C.macros['\\'+m[1]]=a[0];kill.push([m.index,a[1]]);re.lastIndex=a[1]}
  const re2=/\\DeclareMathOperator(\*?)\s*\{\\([a-zA-Z]+)\}/g;while((m=re2.exec(s))){const a=rArg(s,re2.lastIndex);if(!a)continue;C.macros['\\'+m[2]]=`\\operatorname${m[1]}{${a[0]}}`;kill.push([m.index,a[1]]);re2.lastIndex=a[1]}
  kill.sort((a,b)=>b[0]-a[0]).forEach(([a,b])=>{s=s.slice(0,a)+s.slice(b)});return s}
function expandMacros(s,C){const names=Object.keys(C.tmac);if(!names.length)return s;
  for(let pass=0;pass<6;pass++){let changed=false;for(const nm of names){const re=new RegExp('\\\\'+nm+'(?![a-zA-Z])','g');const d=C.tmac[nm];let out='',last=0,m;
      while((m=re.exec(s))){let i=re.lastIndex;const args=[];let ok=true;for(let k=0;k<d.n;k++){const a=rArg(s,i);if(!a){ok=false;break}args.push(a[0]);i=a[1]}
        if(!ok)continue;out+=s.slice(last,m.index)+d.body.replace(/#(\d)/g,(x,k)=>args[k-1]??'');last=i;re.lastIndex=i;changed=true}
      s=out+s.slice(last)}if(!changed)break}return s}
function txInline(s,C){const keep=[],ERR=[];const K=c=>{keep.push(c);return'\u0001'+(keep.length-1)+'\u0001'};const EK=(t,why)=>{ERR.push(`<span class="tx-err" title="${esc(why)}">${esc(t)}</span>`);return'\u0002'+(ERR.length-1)+'\u0002'};
  s=String(s).replace(/\\([a-zA-Z]+)\*?((?:\s*\{[^{}]*\})*)/g,(m,w)=>MATHONLY.has(w)&&!TEXTKNOWN.has(w)?EK(m,'Only works in math: put it between $ and $'):m);
  s=String(s).replace(/\\([%&$#_{}])/g,(m,c)=>K(c)).replace(/\\textbackslash(\{\})?/g,()=>K('\\'))
    .replace(/\\(['"`^~=.])\s*\{?([a-zA-Z])\}?/g,(m,a,c)=>(c+({"'":'\u0301','"':'\u0308','`':'\u0300','^':'\u0302','~':'\u0303','=':'\u0304','.':'\u0307'}[a])).normalize('NFC'))
    .replace(/\\c\{([cC])\}/g,(m,c)=>c=='c'?'ç':'Ç').replace(/\\ss(?![a-zA-Z])\s?/g,'ß');
  let h=esc(s);
  h=h.replace(/\\(LaTeXe?|TeX)(?![a-zA-Z])(\{\})?/g,(m,w)=>`<span class="tx-logo">${w=='TeX'?'T<sub>e</sub>X':'L<sup>a</sup>T<sub>e</sub>X'}</span>`)
   .replace(/\\today(?![a-zA-Z])/g,fdateLong(today())).replace(/\\(ldots|dots|textellipsis)(?![a-zA-Z])/g,'…').replace(/\\qquad(?![a-zA-Z])/g,'&emsp;&emsp;').replace(/\\quad(?![a-zA-Z])/g,'&emsp;')
   .replace(/\\\\\s*(\[[^\]]*\])?|\\newline(?![a-zA-Z])|\\linebreak(?![a-zA-Z])/g,'<br>').replace(/\\[,;:]/g,'&thinsp;').replace(/\\(?= )/g,'').replace(/\\[@/]/g,'')
   .replace(/\\hfill(?![a-zA-Z])/g,'\u000b').replace(/\\(?:hrulefill|dotfill)(?![a-zA-Z])/g,'<span class="tx-fill"></span>')
   .replace(/\\(pause|centering|raggedright|raggedleft|noindent|indent|par|item|maketitle|small|footnotesize|scriptsize|tiny|normalsize|large|Large|LARGE|huge|Huge|bfseries|itshape|mdseries|upshape|rmfamily|sffamily|ttfamily|scshape|em|bf|it|tt|sc|selectfont|protect|leavevmode|relax|null|clearpage|newpage)(?![a-zA-Z])\s*(?=[^{])/g,(m,c)=>'')
   .replace(/\\label\s*\{([^{}]*)\}/g,(m,k)=>{C.labels[k.trim()]=C.target||'';return''})
   .replace(/\\(?:auto|c|C|name)?ref\s*\{([^{}]*)\}/g,(m,k)=>'\u0005'+k.trim()+'\u0005').replace(/\\eqref\s*\{([^{}]*)\}/g,(m,k)=>'(\u0005'+k.trim()+'\u0005)').replace(/\\pageref\s*\{[^{}]*\}/g,'1')
   .replace(/\\(?:cite|citep|citet|parencite|textcite|autocite)\s*(?:\[([^\]]*)\])?\s*(?:\[([^\]]*)\])?\s*\{([^{}]*)\}/g,(m,a,b,k)=>C.cite(k,b!=null?b:a));
  const FS={bfseries:'font-weight:bold',bf:'font-weight:bold',itshape:'font-style:italic',it:'font-style:italic',em:'font-style:italic',ttfamily:'font-family:monospace',tt:'font-family:monospace',scshape:'font-variant:small-caps',sc:'font-variant:small-caps',sffamily:'font-family:sans-serif',tiny:'font-size:.6em',scriptsize:'font-size:.7em',footnotesize:'font-size:.8em',small:'font-size:.9em',normalsize:'font-size:1em',large:'font-size:1.2em',Large:'font-size:1.44em',LARGE:'font-size:1.73em',huge:'font-size:2.07em',Huge:'font-size:2.49em'};
  let prev,guard=0;do{prev=h;
    h=h.replace(/\\textbf\s*\{([^{}]*)\}/g,'<b>$1</b>').replace(/\\(?:textit|emph|textsl)\s*\{([^{}]*)\}/g,'<i>$1</i>').replace(/\\(?:underline|uline)\s*\{([^{}]*)\}/g,'<u>$1</u>')
     .replace(/\\texttt\s*\{([^{}]*)\}/g,'<code>$1</code>').replace(/\\textsc\s*\{([^{}]*)\}/g,'<span style="font-variant:small-caps">$1</span>').replace(/\\textsf\s*\{([^{}]*)\}/g,'<span style="font-family:sans-serif">$1</span>')
     .replace(/\\textsuperscript\s*\{([^{}]*)\}/g,'<sup>$1</sup>').replace(/\\textsubscript\s*\{([^{}]*)\}/g,'<sub>$1</sub>').replace(/\\(?:sout|st)\s*\{([^{}]*)\}/g,'<s>$1</s>')
     .replace(/\\textcolor\s*\{([a-zA-Z]+)\}\s*\{([^{}]*)\}/g,'<span style="color:$1">$2</span>').replace(/\\colorbox\s*\{([a-zA-Z]+)\}\s*\{([^{}]*)\}/g,'<span style="background:$1;padding:0 .2em">$2</span>')
     .replace(/\\fbox\s*\{([^{}]*)\}/g,'<span style="border:1px solid currentColor;padding:0 .25em">$1</span>')
     .replace(/\\href\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,(m,u,t)=>/^(https?:|mailto:)/i.test(u.replace(/&amp;/g,'&'))?`<a href="${u}" target="_blank" rel="noopener">${t}</a>`:t)
     .replace(/\\url\s*\{([^{}]*)\}/g,(m,u)=>/^https?:/i.test(u)?`<a href="${u}" target="_blank" rel="noopener">${u}</a>`:u)
     .replace(/\\(?:footnote|thanks)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g,(m,t)=>C.fn(t))
     .replace(/\\rule\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,(m,w,ht)=>`<span class="tx-rule" style="width:${txLen(w)}"></span>`)
     .replace(/\\hspace\*?\s*\{([^{}]*)\}/g,(m,w)=>`<span style="display:inline-block;width:${txLen(w)}"></span>`).replace(/\\vspace\*?\s*\{[^{}]*\}/g,'')
     .replace(/\\(?:makebox|framebox|parbox|raisebox)\s*(?:\[[^\]]*\])*\s*\{[^{}]*\}\s*\{([^{}]*)\}/g,'$1')
     .replace(/\{\s*\\(bfseries|itshape|em|ttfamily|scshape|sffamily|tiny|scriptsize|footnotesize|small|normalsize|large|Large|LARGE|huge|Huge|bf|it|tt|sc)(?![a-zA-Z])\s*([^{}]*)\}/g,(m,c,t)=>`<span style="${FS[c]}">${t}</span>`)
     .replace(/\\(?!begin|end)([a-zA-Z]+)\*?\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g,(m,w,a)=>TEXTKNOWN.has(w)||KNOWNSET.has(w)||(C&&((C.tmac&&C.tmac[w])||(C.macros&&C.macros['\\'+w])))?a:EK(m.replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"'),'Citenest doesn’t know this command'));
  }while(h!==prev&&++guard<40);
  h=h.split(/(<[^>]+>)/).map(x=>x.startsWith('<')?x:x.replace(/[A-Za-z0-9)\]]*[\^_](\{[^{}]*\}|[A-Za-z0-9+\-])?/g,m=>EK(m,'Only works in math: put it between $ and $'))).join('');
  h=h.replace(/\\([a-zA-Z]+)\*?/g,(m,w)=>TEXTKNOWN.has(w)||KNOWNSET.has(w)||(C&&((C.tmac&&C.tmac[w])||(C.macros&&C.macros['\\'+w])))?'':EK(m,'Citenest doesn’t know this command')).replace(/[{}]/g,'').replace(/``/g,'“').replace(/&#39;&#39;/g,'”').replace(/`/g,'‘').replace(/&#39;/g,'’').replace(/---/g,'—').replace(/--/g,'–').replace(/~/g,'&nbsp;');
  return h.replace(/\u0001(\d+)\u0001/g,(m,i)=>esc(keep[+i])).replace(/\u0002(\d+)\u0002/g,(m,i)=>ERR[+i])}
const LV={chapter:0,section:1,subsection:2,subsubsection:3,paragraph:4,subparagraph:5};
function txHeading(cmd,star,t,C){const lv=LV[cmd];const T=txInline(t,C);C.afterHead=true;
  if(!C.native){if(cmd=='chapter'||(cmd=='section'&&star))return`<h1>${T}</h1>`;if(cmd=='section')return`<h2${C.fmt!=='mla'?' class="ctr"':''}>${T}</h2>`;return`<h3>${T}</h3>`}
  if(C.kind=='slides'){C.toc.push({lv,ns:'',T,id:''});return''}
  const keys=['chapter','section','subsection','subsubsection'];const num=C.numbered&&!star&&lv<=3;let ns='';
  if(num){C.c[keys[lv]]++;for(let k=lv+1;k<4;k++)C.c[keys[k]]=0;ns=lv==0?String(C.c.chapter):keys.slice(C.kind=='book'?0:1,lv+1).map(k=>C.c[k]).join('.')}
  C.target=ns;const id='tx'+(++C.idn);if(lv<=3&&!star)C.toc.push({lv,ns,T,id});
  if(cmd=='chapter')return`<h1 class="tx-ch" id="${id}">${num?`<span class="tx-chn">Chapter ${ns}</span>`:''}${T}</h1>`;
  if(lv>=4)return`<h5 class="tx-h5" id="${id}">${T}</h5>`;
  return`<h${lv+1} class="tx-h${lv+1}" id="${id}">${ns?`<span class="tx-num">${ns}</span>`:''}${T}</h${lv+1}>`}
function titleBlock(C){const f=C.f;const t=f.title!=null?txInline(f.title,C):'';const au=f.author?f.author.split(/\\and(?![a-zA-Z])/).map(a=>`<span class="tx-au">${txInline(a,C)}</span>`).join(''):'';
  const dt=f.date==null?(C.kind=='slides'||C.kind=='poster'?'':fdateLong(today())):txInline(f.date,C);
  if(C.kind=='poster')return`<header class="tx-phd"><div class="tx-tt">${t}</div><div class="tx-ta">${au}</div>${f.institute?`<div class="tx-ti">${txInline(f.institute,C)}</div>`:''}</header>`;
  return`<div class="tx-title"><div class="tx-tt">${t}</div>${f.subtitle?`<div class="tx-st">${txInline(f.subtitle,C)}</div>`:''}<div class="tx-ta">${au}</div>${f.institute?`<div class="tx-ti">${txInline(f.institute,C)}</div>`:''}${dt?`<div class="tx-td">${dt}</div>`:''}</div>`}
function cvHead(C){const f=C.f;const nm=f.name?f.name.join(' '):(f.author||'');
  const bits=[f.address?f.address.filter(Boolean).join(', '):'',f.phone,f.email?`<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>`:'',f.homepage].filter(Boolean).map(x=>x.startsWith('<a')?x:txInline(x,C));
  return`<div class="tx-cvh"><div class="tx-cvn">${txInline(nm,C)}</div>${f.title?`<div class="tx-cvt">${txInline(f.title,C)}</div>`:''}<div class="tx-cvc">${bits.join('<span class="tx-dot">·</span>')}</div></div>`}
function shelfBib(C){if(!P||!P.sources.length)return'';const f=P.fmt=='none'?'none':P.fmt;
  return`<div class="tx-bib"><h2 class="tx-h2">${C.kind=='book'?'Bibliography':'References'}</h2>${P.sources.map((c,i)=>`<div class="tx-bi"><span class="tx-bl">[${i+1}]</span><span>${FMT[f](c)}</span></div>`).join('')}</div>`}
function txImg(o,f){let w='';const m=String(o).match(/width\s*=\s*([^,\]]+)/),sc=String(o).match(/scale\s*=\s*([\d.]+)/);if(m)w=txLen(m[1]);else if(sc)w=(parseFloat(sc[1])*100)+'%';
  const fk=f.trim();if(P&&P.images&&P.images[fk])return`<img class="tx-img" src="${P.images[fk]}" alt=""${w?` style="width:${w}"`:''}>`;
  return/^https:\/\//.test(fk)?`<img class="tx-img" src="${esc(f.trim())}" alt=""${w?` style="width:${w}"`:''}>`:`<div class="tx-imgph"${w&&w!='auto'?` style="width:${w}"`:''}>image: ${esc(f)}</div>`}
const BLKRE=/\\(chapter|section|subsection|subsubsection|paragraph|subparagraph)(\*?)(?![a-zA-Z])|\\(maketitle|tableofcontents|titlepage|makecvtitle|newpage|clearpage|pagebreak|bigskip|medskip|smallskip|vspace\*?|hrule|block|cventry|cvitem|cvlistitem|cvdoubleitem|frametitle|framesubtitle|caption|includegraphics|opening|closing|encl|cc|ps|bibliography|printbibliography|centering)(?![a-zA-Z])/g;
function txCmd(cmd,star,s,j,C){const A=()=>{const a=rArg(s,j);if(a){j=a[1];return a[0]}return null},O=()=>{const o=rOpt(s,j);if(o){j=o[1];return o[0]}return null},R=html=>({html,end:j});
  switch(cmd){
    case'chapter':case'section':case'subsection':case'subsubsection':case'paragraph':case'subparagraph':{O();const t=A();return t==null?null:R(txHeading(cmd,star,t,C))}
    case'maketitle':return R(!C.native?'':C.kind=='cv'?cvHead(C):titleBlock(C));
    case'titlepage':return R(titleBlock(C));case'makecvtitle':return R(cvHead(C));
    case'tableofcontents':return R('\u0008TOC\u0008');
    case'newpage':case'clearpage':case'pagebreak':return R('<hr class="pb">');
    case'bigskip':return R('<div style="height:1.2em"></div>');case'medskip':return R('<div style="height:.6em"></div>');case'smallskip':return R('<div style="height:.3em"></div>');
    case'vspace':case'vspace*':{const a=A();return R(`<div style="height:${txLen(a)}"></div>`)}
    case'hrule':return R('<hr class="tx-hr">');case'centering':return R('');
    case'block':{const t=A(),b=A();if(b==null)return null;return R(`<div class="tx-pb"><div class="tx-pbh">${txInline(t||'',C)}</div><div class="tx-pbb">${txBlocks(b,C)}</div></div>`)}
    case'cventry':{const a=[];for(let k=0;k<6;k++){const x=A();if(x==null)break;a.push(x)}const I2=x=>x?txInline(x,C):'';
      return R(`<div class="tx-cve"><div class="tx-cvd">${I2(a[0])}</div><div><b>${I2(a[1])}</b>${a[2]?`, <i>${I2(a[2])}</i>`:''}${a[3]?`, ${I2(a[3])}`:''}${a[4]?` <span class="tx-cvg">${I2(a[4])}</span>`:''}${a[5]&&a[5].trim()?`<div class="tx-cvx">${txInline(a[5],C)}</div>`:''}</div></div>`)}
    case'cvitem':{O();const l=A(),t=A();return R(`<div class="tx-cve"><div class="tx-cvd">${txInline(l||'',C)}</div><div>${txInline(t||'',C)}</div></div>`)}
    case'cvlistitem':{O();const t=A();return R(`<div class="tx-cve"><div class="tx-cvd"></div><div>• ${txInline(t||'',C)}</div></div>`)}
    case'cvdoubleitem':{const a=[A(),A(),A(),A()];return R(`<div class="tx-cve"><div class="tx-cvd">${txInline(a[0]||'',C)}</div><div>${txInline(a[1]||'',C)}</div></div><div class="tx-cve"><div class="tx-cvd">${txInline(a[2]||'',C)}</div><div>${txInline(a[3]||'',C)}</div></div>`)}
    case'frametitle':case'framesubtitle':{A();return R('')}
    case'caption':{O();const t=A();return R(`<div class="tx-cap">${txInline(t||'',C)}</div>`)}
    case'includegraphics':{const o=O()||'';const f=A()||'';return R(txImg(o,f))}
    case'opening':{const t=A();C.afterHead=true;return R(`<p class="ni tx-lop">${txInline(t||'',C)}</p>`)}
    case'closing':{const t=A();const sig=C.f.signature!=null?C.f.signature:(C.f.author||'');return R(`<div class="tx-lclose"><p class="ni">${txInline(t||'',C)}</p><div class="tx-lsig">${txInline(sig,C)}</div></div>`)}
    case'encl':case'cc':{const t=A();return R(`<p class="ni tx-lx">${cmd=='cc'?'cc':'Encl'}: ${txInline(t||'',C)}</p>`)}
    case'ps':return null;
    case'bibliography':{A();return R(shelfBib(C))}case'printbibliography':{O();return R(shelfBib(C))}
  }return null}
function flushParas(buf,C){let out='';for(const chunk of buf.split(/\n\s*\n/)){let t=chunk.trim();if(!t)continue;
    if(/^\u0007\d+\u0007$/.test(t)){out+=t;continue}
    if(!/\$|\\\(|\\\[|\u0003/.test(t)&&/=|<|>|\\(frac|sqrt|sum|int|prod|lim|cdot|times|pm|leq|geq|neq|approx|infty|partial|nabla)(?![a-zA-Z])/.test(t)&&/[_^]|\\[a-zA-Z]/.test(t)&&!(t.replace(/\\[a-zA-Z]+/g,' ').match(/[A-Za-z]{3,}/g)||[]).length){out+=`<div class="tx-dmw">${kx(t,true,C.macros)}</div>`;C.afterHead=false;continue}
    const noi=/^\\noindent(?![a-zA-Z])/.test(t);t=t.replace(/^\\noindent\s*/,'');
    let inner=txInline(t,C).trim();const bare=inner.replace(/<[^>]+>|&nbsp;|\s/g,'');if(!bare&&!/\u0003|\u0007/.test(inner))continue;
    const md=inner.match(/^\u0003(\d+)\u0003$/);if(md&&C.mdisp[+md[1]]){out+=`<div class="tx-dmw">${inner}</div>`;continue}
    const ni=noi||(C.native&&C.afterHead)||['letter','cv','slides','poster'].includes(C.kind);C.afterHead=false;
    if(inner.includes('\u000b')){const [a,...b]=inner.split('\u000b');out+=`<p class="ni tx-flexp"><span>${a}</span><span>${b.join(' ')}</span></p>`;continue}
    out+=`<p${ni?' class="ni"':''}>${inner}</p>`}return out}
function txText(s,C){let out='',buf='',i=0,m;const re=new RegExp(BLKRE.source,'g');
  while((m=re.exec(s))){const cmd=m[1]||m[3],star=m[2]==='*';buf+=s.slice(i,m.index);i=m.index;out+=flushParas(buf,C);buf='';
    const res=txCmd(cmd,star,s,re.lastIndex,C);if(!res)continue;out+=res.html;i=res.end;re.lastIndex=res.end}
  buf+=s.slice(i);out+=flushParas(buf,C);return out}
function txBlocks(s,C){let out='',i=0,m,dp=0,pos=0;const re=/\\begin\s*\{([^}]+)\}/g;
  const depthTo=k=>{for(;pos<k;pos++){const ch=s[pos];if(ch==='\\'){pos++;continue}if(ch==='{')dp++;else if(ch==='}')dp--}return dp};
  while((m=re.exec(s))){if(depthTo(m.index)>0){const e=findEnd(s,m[1].trim(),re.lastIndex);re.lastIndex=e[1];continue}
    out+=txText(s.slice(i,m.index),C);const name=m[1].trim();const [ei,ee]=findEnd(s,name,re.lastIndex);out+=txEnv(name,s.slice(re.lastIndex,ei),C);i=ee;re.lastIndex=ee;pos=ee}
  return out+txText(s.slice(i),C)}
function txList(type,inner,C,itemTok){C.listDepth++;const parts=splitTop(inner,itemTok||/\\item(?![a-zA-Z])(?:\s*\[[^\]]*\])?/);let h='';const save=C.afterHead;
  for(let k=0;k<parts.length-1;k++){const tok=parts[k].tok;const lab=(tok.match(/\[([^\]]*)\]\s*$/)||[])[1];C.afterHead=false;const body=unp(txBlocks(parts[k+1].text,C));
    if(type=='description')h+=`<dt>${lab!=null?txInline(lab,C):''}</dt><dd>${body}</dd>`;
    else h+=`<li${lab!=null?' class="tx-cl"':''}>${lab!=null?`<span class="tx-il">${txInline(lab,C)}</span>`:''}${body}</li>`}
  C.listDepth--;C.afterHead=save;const tag=type=='enumerate'?'ol':type=='description'?'dl':'ul';
  return`<${tag} class="tx-list"${type=='enumerate'?` type="${['1','a','i','A'][C.listDepth%4]}"`:''}>${h}</${tag}>`}
function txTable(spec,inner,C){const al=[];String(spec).replace(/[pmb]\{[^}]*\}|X|[lcr]/g,x=>{al.push(x[0]=='c'?'center':x[0]=='r'?'right':'left')});const vb=/\|/.test(spec);
  const rows=splitTop(inner,/\\\\(?:\s*\[[^\]]*\])?|\\tabularnewline(?![a-zA-Z])/).map(r=>r.text);const RULE=/\\(hline|toprule|midrule|bottomrule|cline\s*\{[^}]*\}|cmidrule\s*(?:\([^)]*\))?\s*\{[^}]*\})/g;
  const out=[];let pendTop=false;
  rows.forEach(r=>{const hasRule=RULE.test(r);RULE.lastIndex=0;const txt=r.replace(RULE,'').trim();
    if(!txt){if(hasRule){if(out.length)out[out.length-1].bot=true;else pendTop=true}return}
    const lead=/^\s*\\(hline|toprule|midrule|cline|cmidrule)/.test(r);const cells=splitTop(r.replace(RULE,''),/&/).map(c=>c.text);
    out.push({cells,top:pendTop||lead||(hasRule&&!out.length),bot:false});pendTop=false});
  let col=0;const body=out.map(row=>{col=0;return`<tr class="${row.top?'rt ':''}${row.bot?'rb':''}">${row.cells.map(c=>{let cs=1,a=al[col]||'left',t=c;const mc=c.trim().match(/^\\multicolumn\s*\{(\d+)\}\s*\{([^}]*)\}\s*\{([\s\S]*)\}$/);
      if(mc){cs=+mc[1];a=/c/.test(mc[2])?'center':/r/.test(mc[2])?'right':'left';t=mc[3]}col+=cs;return`<td style="text-align:${a}"${cs>1?` colspan="${cs}"`:''}>${unp(txBlocks(t,C))}</td>`}).join('')}</tr>`}).join('');
  return`<table class="tx-tab${vb?' vb':''}">${body}</table>`}
function txFloat(kind,inner,C){const ci=inner.search(/\\caption(?![a-zA-Z])/);let cap='',top=false;
  if(ci>=0){let j=ci+8;const o=rOpt(inner,j);if(o)j=o[1];const a=rArg(inner,j);if(a){C.c[kind]++;const n=C.c[kind];C.target=String(n);
      const lab=C.native?(kind=='table'?'Table':'Figure')+' '+n+':':kind=='table'?'Table '+n:(C.fmt=='mla'?'Fig. '+n+'.':'Figure '+n);
      top=ci<inner.length/2&&kind=='table';cap=`<figcaption><b>${lab}</b> ${txInline(a[0],C)}</figcaption>`;inner=inner.slice(0,ci)+inner.slice(a[1])}}
  const body=txBlocks(inner,C);return`<figure class="tx-fig">${top?cap:''}${body}${top?'':cap}</figure>`}
function txThm(n,inner,C){const o=rOpt(inner,0);const t=o?o[0]:null;const rest=o?inner.slice(o[1]):inner;
  let num='';if(!C.thmNo[n]){const key=C.thmShare[n]||n;C.thmc[key]=(C.thmc[key]||0)+1;num=String(C.thmc[key]);C.target=num}
  const it=/theorem|lemma|corollary|proposition|conjecture|claim/i.test(n);const head=`<b>${esc(C.thm[n])}${num?' '+num:''}${t?` (${txInline(t,C)})`:''}.</b> `;
  return`<div class="tx-thm${it?' it':''}">${prefixFirst(txBlocks(rest,C),head)}</div>`}
function txFrame(inner,C){let i=0;const o=rOpt(inner,0);if(o)i=o[1];let ft=null,fs=null;
  if(/^\s*\{/.test(inner.slice(i))){const a=rArg(inner,i);if(a){ft=a[0];i=a[1];if(/^\s*\{/.test(inner.slice(i))){const b=rArg(inner,i);if(b){fs=b[0];i=b[1]}}}}
  let body=inner.slice(i);const grab=nm=>{const k=body.search(new RegExp('\\\\'+nm+'(?![a-zA-Z])'));if(k<0)return null;const a=rArg(body,k+nm.length+1);if(!a)return null;body=body.slice(0,k)+body.slice(a[1]);return a[0]};
  const t1=grab('frametitle');if(t1!=null)ft=t1;const t2=grab('framesubtitle');if(t2!=null)fs=t2;const isT=/\\(titlepage|maketitle)(?![a-zA-Z])/.test(body);C.slideN++;
  return`<section class="tx-slide${isT?' tx-tslide':''}">${ft?`<div class="tx-ft">${txInline(ft,C)}${fs?`<div class="tx-fs">${txInline(fs,C)}</div>`:''}</div>`:''}<div class="tx-fb">${txBlocks(body,C)}</div><div class="tx-sn">${C.slideN}</div></section>`}
function txParts(inner,C,tok,type,cls){const parts=splitTop(inner,new RegExp('\\\\'+tok+'(?![a-zA-Z])(?:\\s*\\[[^\\]]*\\])?'));let h='';
  for(let k=0;k<parts.length-1;k++){const pts=(parts[k].tok.match(/\[([^\]]*)\]/)||[])[1];C.afterHead=true;const b=txBlocks(parts[k+1].text,C);
    h+=`<li>${pts?prefixFirst(b,`<span class="tx-pts">(${esc(pts)} point${pts.trim()=='1'?'':'s'})</span> `):b}</li>`}
  return`<ol class="${cls}" type="${type}">${h}</ol>`}
function txChoices(inner,C,n){const parts=splitTop(inner,/\\(?:CorrectChoice|correctchoice|choice)(?![a-zA-Z])/);let h='';
  for(let k=0;k<parts.length-1;k++){const ok=/orrect/.test(parts[k].tok);C.afterHead=true;h+=`<li${ok&&C.printAnswers?' class="tx-ok"':''}>${unp(txBlocks(parts[k+1].text,C))}</li>`}
  return`<ol class="tx-chs${n=='oneparchoices'?' inline':''}${n=='checkboxes'?' boxes':''}" type="A">${h}</ol>`}
function txBib(inner,C){const parts=splitTop(inner,/\\bibitem\s*(?:\[[^\]]*\])?\s*\{[^}]*\}/);let h='';
  for(let k=0;k<parts.length-1;k++){const tok=parts[k].tok;const key=((tok.match(/\{([^}]*)\}\s*$/)||[])[1]||'').trim();const lab=(tok.match(/^\\bibitem\s*\[([^\]]*)\]/)||[])[1];
    h+=`<div class="tx-bi"><span class="tx-bl">[${lab!=null?txInline(lab,C):(C.bib[key]||k+1)}]</span><span>${unp(txBlocks(parts[k+1].text,C))}</span></div>`}
  return`<div class="tx-bib"><h2 class="tx-h2">${C.kind=='book'?'Bibliography':'References'}</h2>${h}</div>`}
function txLetter(to,body,C){const f=C.f;let h='<div class="tx-letter">';if(f.address)h+=`<div class="tx-lfrom">${txInline(Array.isArray(f.address)?f.address.join(' \\\\ '):f.address,C)}</div>`;
  const dt=f.date==null?fdateLong(today()):txInline(f.date,C);if(dt)h+=`<div class="tx-ldate">${dt}</div>`;if(to&&to.trim())h+=`<div class="tx-lto">${txInline(to,C)}</div>`;return h+txBlocks(body,C)+'</div>'}
function txEnv(name,inner,C){const n=name.replace(/\*$/,'');let i=0;const opt=()=>{const o=rOpt(inner,i);if(o){i=o[1];return o[0]}return null},arg=()=>{const o=rArg(inner,i);if(o){i=o[1];return o[0]}return null},rest=()=>inner.slice(i);
  if(C.thm[n])return txThm(n,inner,C);
  switch(n){
    case'itemize':case'enumerate':case'description':opt();return txList(n,rest(),C);
    case'tabular':case'longtable':case'array':{if(name=='tabular*')arg();opt();const sp=arg()||'';return`<div class="tx-tw">${txTable(sp,rest(),C)}</div>`}
    case'tabularx':case'tabulary':{arg();opt();const sp=arg()||'';return`<div class="tx-tw">${txTable(sp,rest(),C)}</div>`}
    case'table':case'figure':case'wrapfigure':case'wraptable':{opt();if(n.startsWith('wrap'))arg();return txFloat(n.includes('table')?'table':'figure',rest(),C)}
    case'center':case'flushleft':case'flushright':return`<div class="tx-al" style="text-align:${n=='center'?'center':n=='flushleft'?'left':'right'}">${txBlocks(inner,C)}</div>`;
    case'quote':case'quotation':case'verse':return`<blockquote class="tx-q">${txBlocks(inner,C)}</blockquote>`;
    case'abstract':return C.native?`<div class="tx-abs"><div class="tx-absh">Abstract</div>${txBlocks(inner,C)}</div>`:`<h1>Abstract</h1><div class="tx-al">${txBlocks(inner,C)}</div>`;
    case'proof':{const t=opt();return`<div class="tx-proof">${prefixFirst(txBlocks(rest(),C),`<i>${t?txInline(t,C):'Proof'}.</i> `).replace(/(<\/p>)?\s*$/,m=>'<span class="tx-qed">∎</span>'+m)}</div>`}
    case'minipage':{opt();const w=arg();return`<div class="tx-mini" style="width:${txLen(w)}">${txBlocks(rest(),C)}</div>`}
    case'multicols':{const k=arg();return`<div style="column-count:${parseInt(k)||2};column-gap:2em">${txBlocks(rest(),C)}</div>`}
    case'frame':return txFrame(inner,C);
    case'block':case'alertblock':case'exampleblock':{const t=arg();return`<div class="tx-bk tx-${n}">${t!=null?`<div class="tx-bkh">${txInline(t,C)}</div>`:''}<div class="tx-bkb">${txBlocks(rest(),C)}</div></div>`}
    case'columns':{opt();const r=rest();if(/\\column(?![a-zA-Z])/.test(r)&&!/\\begin\s*\{column\}/.test(r)){const ps=splitTop(r,/\\column(?![a-zA-Z])/);
        return`<div class="tx-cols">${ps.slice(1).map(p=>{const w=rArg(p.text,0);return`<div class="tx-col" style="flex:${w?parseFloat(w[0])||1:1}">${txBlocks(w?p.text.slice(w[1]):p.text,C)}</div>`}).join('')}</div>`}
      return`<div class="tx-cols">${txBlocks(r,C)}</div>`}
    case'column':{opt();const w=arg();return`<div class="tx-col" style="flex:${parseFloat(w)||1}">${txBlocks(rest(),C)}</div>`}
    case'questions':return txParts(inner,C,'question','1','tx-qs');
    case'parts':return txParts(inner,C,'part','a','tx-parts');
    case'subparts':return txParts(inner,C,'subpart','i','tx-parts');
    case'choices':case'oneparchoices':case'checkboxes':case'oneparcheckboxes':return txChoices(inner,C,n);
    case'solution':case'solutionorbox':case'solutionorlines':case'solutionordottedlines':opt();return C.printAnswers?`<div class="tx-sol"><b>Solution.</b> ${unp(txBlocks(rest(),C))}</div>`:(n=='solution'?'':'<div class="tx-blank"></div>');
    case'letter':{const to=arg();return txLetter(to,rest(),C)}
    case'thebibliography':{arg();return txBib(rest(),C)}
    case'tikzpicture':case'pgfpicture':case'tikzcd':case'circuitikz':case'axis':return`<div class="tx-imgph">${esc(n)} drawing · shows when compiled in a full LaTeX editor</div>`;
  }return txBlocks(inner,C)}
function texRender(src,fmt){const {cls,opts}=texClass(src);const native=fmt=='none'||TXSPECIAL.includes(cls);
  const kind=cls=='beamer'?'slides':/poster/.test(cls)?'poster':cls=='letter'?'letter':cls=='moderncv'?'cv':cls=='exam'?'exam':(cls=='report'||cls=='book')?'book':'article';
  const C={native,kind,cls,fmt,c:{chapter:0,section:0,subsection:0,subsubsection:0,figure:0,table:0,eq:0},thmc:{},thmShare:{},thmNo:{},labels:{},toc:[],fns:[],bib:{},maths:[],mdisp:{},verbs:[],idn:0,target:'',afterHead:false,listDepth:0,macros:{},tmac:{},slideN:0,f:{},
    thm:{theorem:'Theorem',lemma:'Lemma',corollary:'Corollary',proposition:'Proposition',definition:'Definition',example:'Example',remark:'Remark',conjecture:'Conjecture',exercise:'Exercise',claim:'Claim',note:'Note'},
    numbered:native&&!['slides','poster','cv','letter'].includes(kind)};
  C.math=(tex,disp,tag)=>{const h=kx(tag?tex+'\\tag{'+tag+'}':tex,disp,{...C.macros});C.maths.push(h);if(disp)C.mdisp[C.maths.length-1]=true;return'\u0003'+(C.maths.length-1)+'\u0003'};
  C.fn=t=>{C.fns.push(t);return`<sup class="tx-fnm">${C.fns.length}</sup>`};
  C.cite=(keys,pg)=>{const ks=String(keys).split(',').map(k=>k.trim()).filter(Boolean);pg=pg&&pg.trim();const nums=[];const txt=[];
    ks.forEach(k=>{if(C.bib[k])nums.push(C.bib[k]);else if(/^\d+$/.test(k)&&P&&P.sources[+k-1]){if(C.native||fmt=='none')nums.push(+k);else txt.push(inText(P.sources[+k-1],pg))}else nums.push('?')});
    return esc([nums.length?'['+nums.join(', ')+(pg&&!txt.length?', '+(/^\d/.test(pg)?'p. ':'')+pg:'')+']':'',...txt].filter(Boolean).join(' '))};
  let s=String(src||'');
  s=s.replace(/\\begin\{(verbatim\*?|lstlisting|minted|Verbatim)\}(\[[^\]]*\])?(\{[^}]*\})?([\s\S]*?)\\end\{\1\}/g,(m,e,o,a,b)=>{C.verbs.push(`<pre class="tx-code">${esc(b.replace(/^\s*\n|\s+$/g,''))}</pre>`);return`\n\n\u0007${C.verbs.length-1}\u0007\n\n`});
  s=s.replace(/\\(?:verb|lstinline)\*?([^a-zA-Z\s{])([\s\S]*?)\1/g,(m,d,b)=>{C.verbs.push(`<code>${esc(b)}</code>`);return'\u0007'+(C.verbs.length-1)+'\u0007'});
  s=s.replace(/(^|[^\\])%.*$/gm,'$1');
  const bi=s.search(/\\begin\s*\{document\}/);let pre=bi>=0?s.slice(0,bi):s;let body=bi>=0?s.slice(s.indexOf('}',bi)+1):s;const ei=body.search(/\\end\s*\{document\}/);if(ei>=0)body=body.slice(0,ei);
  pre=collectMacros(pre,C);body=collectMacros(body,C);
  const g=(name,n=1)=>{const re=new RegExp('\\\\'+name+'(?![a-zA-Z])');const m=re.exec(pre);if(!m)return null;let i=m.index+m[0].length;const o=rOpt(pre,i);if(o)i=o[1];const args=[];for(let k=0;k<n;k++){const a=rArg(pre,i);if(!a)break;args.push(a[0]);i=a[1]}return args.length?(n==1?args[0]:args):null};
  C.f={title:g('title'),author:g('author'),date:g('date'),subtitle:g('subtitle'),institute:g('institute'),signature:g('signature'),email:g('email'),phone:g('phone'),homepage:g('homepage'),name:cls=='moderncv'?g('name',2):null};
  C.f.address=cls=='moderncv'?g('address',3):g('address');
  C.printAnswers=/\\printanswers(?![a-zA-Z])/.test(pre)||/\banswers\b/.test(opts);
  for(const m of (pre+body).matchAll(/\\newtheorem(\*?)\s*\{([^}]+)\}\s*(?:\[([^\]]+)\])?\s*\{([^}]+)\}/g)){C.thm[m[2]]=m[4];if(m[3])C.thmShare[m[2]]=m[3];if(m[1])C.thmNo[m[2]]=true}
  body=body.replace(/\\newtheorem\*?\s*\{[^}]+\}\s*(?:\[[^\]]+\])?\s*\{[^}]+\}(?:\s*\[[^\]]+\])?/g,'');
  if(bi<0)body=body.replace(/\\(documentclass|usepackage|usetheme|usecolortheme|usefonttheme|moderncvstyle|moderncvcolor|geometry|pagestyle|title|author|date|subtitle|institute|teacher|course|signature|address|name|email|phone|homepage|printanswers|setlength)(?![a-zA-Z])\s*(\[[^\]]*\]\s*)*(\{(?:[^{}]|\{[^{}]*\})*\}\s*)*/g,'');
  if(kind=='slides')body=body.replace(/(\\[a-zA-Z]+)<[^>\s]*>/g,'$1').replace(/\[<[^>]*>\]/g,'').replace(/\\(pause|onslide|uncover|only|visible)(?![a-zA-Z])\s*(<[^>]*>)?/g,'');
  for(const m of body.matchAll(/\\bibitem\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g))C.bib[m[1].trim()]=Object.keys(C.bib).length+1;
  body=expandMacros(body,C);body=mathPass(body,C);
  let html=txBlocks(body,C);
  if(C.fns.length)html+=`<div class="tx-fns">${C.fns.map((f,i)=>`<p class="ni"><sup>${i+1}</sup> ${f}</p>`).join('')}</div>`;
  html=html.replace(/\u0008TOC\u0008/g,()=>C.toc.length?`<div class="tx-toc"><h2 class="tx-h2">Contents</h2>${C.toc.map(t=>`<div class="tx-toc${t.lv}">${t.ns?`<span class="tx-tn">${t.ns}</span>`:''}${t.T}</div>`).join('')}</div>`:'')
    .replace(/\u0005([^\u0005]*)\u0005/g,(m,k)=>esc(C.labels[k]!=null&&C.labels[k]!==''?C.labels[k]:'??')).replace(/\u000b/g,' ')
    .replace(/\u0003(\d+)\u0003/g,(m,i)=>C.maths[+i]||'').replace(/\u0007(\d+)\u0007/g,(m,i)=>C.verbs[+i]||'');
  return{html:native?`<div class="tx tx-${kind}">${html}</div>`:html,native,kind}}
/* LaTeX templates */
const TPL={
mla:{n:'MLA essay',f:'mla',t:p=>texTemplate(p)},
article:{n:'Research paper / article',f:'none',t:()=>`\\documentclass{article}
\\usepackage{amsmath, amssymb}
\\title{[Paper Title]}
\\author{[First Name Last Name]}
\\date{\\today}

\\begin{document}
\\maketitle

\\begin{abstract}
[One paragraph that sums up your paper.]
\\end{abstract}

\\section{Introduction}
Write your introduction here. Cite a source from your shelf like this \\cite{1}.

\\section{Method}
Inline math looks like $E = mc^2$. A numbered equation:
\\begin{equation}
  \\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}
  \\label{eq:gauss}
\\end{equation}
Equation~\\eqref{eq:gauss} is the Gaussian integral.

\\section{Results}
\\begin{table}[h]
  \\centering
  \\begin{tabular}{|l|c|}
    \\hline
    Trial & Result \\\\
    \\hline
    1 & 4.2 \\\\
    2 & 4.5 \\\\
    \\hline
  \\end{tabular}
  \\caption{[Describe your data.]}
  \\label{tab:data}
\\end{table}
Table~\\ref{tab:data} shows the results.

\\section{Conclusion}
[Wrap it up here.]

\\bibliography{refs}
\\end{document}
`},
hw:{n:'Homework / problem set',f:'none',t:()=>`\\documentclass{exam}
\\usepackage{amsmath}
% \\printanswers  % delete the % at the start to show solutions
\\title{[Class] Problem Set [#]}
\\author{[Your Name]}

\\begin{document}
\\maketitle
Name: \\rule{2.5in}{0.4pt} \\hfill Date: \\rule{1.5in}{0.4pt}

\\begin{questions}
\\question[10] Solve for $x$: $2x + 3 = 11$.
\\begin{solution}
$x = 4$
\\end{solution}

\\question[10] Find each derivative.
\\begin{parts}
\\part $f(x) = x^3$
\\part $g(x) = \\sin x \\cos x$
\\end{parts}

\\question[5] Which number is prime?
\\begin{choices}
\\choice 21
\\CorrectChoice 23
\\choice 25
\\end{choices}
\\end{questions}
\\end{document}
`},
notes:{n:'Lecture notes',f:'none',t:()=>`\\documentclass{report}
\\usepackage{amsmath, amsthm}
\\newtheorem{theorem}{Theorem}
\\newtheorem{definition}{Definition}
\\title{[Course] Lecture Notes}
\\author{[Your Name]}
\\date{\\today}

\\begin{document}
\\maketitle
\\tableofcontents

\\chapter{[Topic One]}
\\section{Key ideas}
\\begin{definition}
A \\emph{function} assigns each input exactly one output.
\\end{definition}

\\begin{theorem}[Pythagoras]
For a right triangle, $a^2 + b^2 = c^2$.
\\end{theorem}
\\begin{proof}
Arrange four copies of the triangle inside a square.
\\end{proof}

\\section{Examples}
\\begin{itemize}
  \\item First example
  \\item Second example
\\end{itemize}

\\chapter{[Topic Two]}
\\section{Notes}
[Keep going here.]
\\end{document}
`},
thesis:{n:'Thesis / long report',f:'none',t:()=>`\\documentclass{book}
\\usepackage{amsmath}
\\title{[Thesis Title]}
\\author{[Your Name]}
\\date{[Month Year]}

\\begin{document}
\\maketitle
\\tableofcontents

\\chapter{Introduction}
\\section{Background}
[Explain the problem.] Section~\\ref{sec:approach} explains the method.

\\chapter{Method}
\\section{Approach}\\label{sec:approach}
[Describe what you did.]

\\chapter{Results}
\\section{Findings}
\\begin{figure}[h]
  \\centering
  \\includegraphics[width=0.6\\textwidth]{figure1.png}
  \\caption{[Describe your figure.]}
\\end{figure}

\\chapter{Conclusion}
[What it all means.]

\\bibliography{refs}
\\end{document}
`},
slides:{n:'Slides (Beamer)',f:'none',t:()=>`\\documentclass{beamer}
\\title{[Presentation Title]}
\\subtitle{[Subtitle]}
\\author{[Your Name]}
\\institute{[School]}
\\date{\\today}

\\begin{document}

\\begin{frame}
  \\titlepage
\\end{frame}

\\begin{frame}{Outline}
  \\begin{itemize}
    \\item Why it matters
    \\item What we found
    \\item What's next
  \\end{itemize}
\\end{frame}

\\begin{frame}{The Big Idea}
  \\begin{block}{Key equation}
    \\[ F = ma \\]
  \\end{block}
  \\begin{columns}
    \\begin{column}{0.5\\textwidth}
      [Left side]
    \\end{column}
    \\begin{column}{0.5\\textwidth}
      [Right side]
    \\end{column}
  \\end{columns}
\\end{frame}

\\begin{frame}{Thank you!}
  Questions?
\\end{frame}
\\end{document}
`},
poster:{n:'Poster',f:'none',t:()=>`\\documentclass[25pt, a0paper, portrait]{tikzposter}
\\title{[Poster Title]}
\\author{[Your Name]}
\\institute{[School]}

\\begin{document}
\\maketitle

\\begin{columns}
  \\column{0.5}
  \\block{Introduction}{
    [What question did you ask, and why does it matter?]
  }
  \\block{Method}{
    [How you tested it.]
    \\begin{itemize}
      \\item Step one
      \\item Step two
    \\end{itemize}
  }

  \\column{0.5}
  \\block{Results}{
    [Your key result, like] $y = 2.4x + 1.1$
  }
  \\block{Conclusion}{
    [What you learned.]
  }
\\end{columns}
\\end{document}
`},
cv:{n:'Resume / CV',f:'none',t:()=>`\\documentclass[11pt]{moderncv}
\\moderncvstyle{classic}
\\moderncvcolor{blue}
\\name{[First]}{[Last]}
\\title{[Student]}
\\email{[you@email.com]}
\\phone[mobile]{[(555) 555-5555]}
\\address{[Town]}{[State]}

\\begin{document}
\\makecvtitle

\\section{Education}
\\cventry{2023--2027}{High School Diploma}{[School Name]}{[Town, State]}{GPA: [x.x]}{}

\\section{Experience}
\\cventry{2025--Now}{[Job Title]}{[Workplace]}{[Town]}{}{[What you did and what you achieved.]}

\\section{Skills}
\\cvitem{Coding}{[Python, JavaScript]}
\\cvitem{Languages}{[English]}

\\section{Activities}
\\cvlistitem{[Club or team, and your role]}
\\end{document}
`},
letter:{n:'Letter',f:'none',t:()=>`\\documentclass{letter}
\\address{Your Name \\\\ 123 Your Street \\\\ Town, State ZIP}
\\signature{Your Name}
\\date{\\today}

\\begin{document}
\\begin{letter}{Their Name \\\\ Organization \\\\ 456 Their Street \\\\ Town, State ZIP}
\\opening{Dear Their Name,}

First paragraph: say why you are writing.

Second paragraph: give the details.

\\closing{Sincerely,}
\\end{letter}
\\end{document}
`},
math:{n:'Math & science notes',f:'none',t:()=>`\\documentclass{article}
\\usepackage{amsmath, amssymb}
\\title{[Math Notes]}
\\author{[Your Name]}

\\begin{document}
\\maketitle

\\section{Fractions and roots}
$\\frac{a}{b}$, \\quad $\\sqrt{x}$, \\quad $\\sqrt[3]{x}$

\\section{Greek letters}
$\\alpha, \\beta, \\gamma, \\delta, \\theta, \\lambda, \\mu, \\pi, \\sigma, \\omega, \\Delta, \\Omega$

\\section{Calculus}
\\[ \\frac{d}{dx}x^n = nx^{n-1} \\qquad \\int_a^b f(x)\\,dx = F(b) - F(a) \\]
\\[ \\lim_{x \\to 0} \\frac{\\sin x}{x} = 1 \\qquad \\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6} \\]

\\section{Matrices}
\\[ A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}, \\quad \\det A = -2 \\]

\\section{Solving step by step}
\\begin{align}
  2x + 3 &= 11 \\\\
  x &= 4
\\end{align}

\\section{Chemistry and physics}
$\\ce{2H2 + O2 -> 2H2O}$, \\quad $F = G\\frac{m_1 m_2}{r^2}$, \\quad $\\vec{v} = \\frac{d\\vec{x}}{dt}$
\\end{document}
`}};

function texPlain(t){return String(t||'').replace(/(^|[^\\])%.*$/gm,'$1').replace(/\\begin\{(equation|align|gather|multline|eqnarray)\*?\}[\s\S]*?\\end\{\1\*?\}/g,' ').replace(/\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$[^$]*\$/g,' ').replace(/\\(documentclass|usepackage|author|teacher|course|date|title|cite|parencite)(\[[^\]]*\])?\{[^}]*\}/g,' ').replace(/\\(begin|end)\{[^}]*\}/g,' ').replace(/\\item\b/g,' ').replace(/\\[a-zA-Z]+\*?/g,'').replace(/[{}]/g,'')}
function mdToTex(code,p){const lines=String(code||'').split('\n'),out=[];let inList=false;
  const tx=s=>s.replace(/([%&$#_])/g,'\\$1').replace(/\*\*(.+?)\*\*/g,'\\textbf{$1}').replace(/__(.+?)__/g,'\\underline{$1}').replace(/\*(.+?)\*/g,'\\textit{$1}').replace(/\[cite\s+(\d+)\s*,\s*(?:p+\.?\s*)?([^\]]+)\]/gi,'\\cite[$2]{$1}').replace(/\[cite\s+(\d+)\]/gi,'\\cite{$1}');
  for(const l of lines){let m;if(/^@(name|teacher|class|date|title)\b/i.test(l.trim()))continue;
    m=l.match(/^\s*[-*]\s+(.*)/);if(m){if(!inList){out.push('\\begin{itemize}');inList=true}out.push('  \\item '+tx(m[1]));continue}if(inList){out.push('\\end{itemize}');inList=false}
    if(m=l.match(/^#\s+(.*)/))out.push('\\section*{'+tx(m[1])+'}');else if(m=l.match(/^##\s+(.*)/))out.push('\\section{'+tx(m[1])+'}');else if(m=l.match(/^###\s+(.*)/))out.push('\\subsection{'+tx(m[1])+'}');
    else if(/^\s*---+\s*$/.test(l))out.push('\\newpage');else if(m=l.match(/^>\s?(.*)/))out.push('\\begin{quote}'+tx(m[1])+'\\end{quote}');else if(m=l.match(/^!center\s+(.*)/i))out.push('\\begin{center}'+tx(m[1])+'\\end{center}');else out.push(tx(l))}
  if(inList)out.push('\\end{itemize}');return codeHead(p)+'\n\n\\begin{document}\n\n'+out.join('\n').trim()+'\n\n\\end{document}\n'}
function citedHTML(){const cs=sortedSrc();if(!cs.length)return'';if(P.fmt=='none')return`<div class="wcite"><p class="ctr"><b>Sources</b></p>${cs.map((c,i)=>`<p>[${i+1}] ${plainCite(c)}</p>`).join('')}</div>`;
  return`<div class="wcite"><p class="ctr">${P.fmt=='apa'?'<b>References</b>':WCN[P.fmt]}</p>${cs.map(c=>`<p>${FMT[P.fmt](c)}</p>`).join('')}</div>`}
const showHeads=()=>P.bheads!=null?P.bheads:P.fmt!=='mla';
function boxesHTML(){const sh=showHeads();return P.boxes.filter(b=>b.v.trim()).map(b=>{const abs=/^\s*abstract\s*$/i.test(b.k);const body=mk(b.v);
  return(b.k.trim()?(abs?`<h1>${esc(b.k.trim())}</h1>`:sh?`<h2${P.fmt!=='mla'?' class="ctr"':''}>${esc(b.k.trim())}</h2>`:''):'')+(abs?body.replace(/<p>/g,'<p style="text-indent:0">'):body)}).join('')}
/* ---------- layout: resizable panels, zoom, fullscreen, doc bar ---------- */
const UI=()=>(S.ui=S.ui||{});
const ZSTEPS=[.5,.67,.75,.9,1,1.1,1.25,1.5,1.75,2];
const zKey=()=>P&&P.mode=='docs'?'zd':'zp';
const zVal=()=>{const z=UI()[zKey()];return z==null?(zKey()=='zd'?1:'fit'):z};
const zLabel=()=>{const z=zVal();return z=='fit'?'Fit':Math.round(z*100)+'%'};
function docBar(){const ed=P.mode!='docs';const h=UI().edhide&&ed;
  return`<div class="docbar" role="toolbar" aria-label="Page view"><div class="zoomc"><button data-act="zoom" data-d="-1" aria-label="Zoom out" title="Zoom out">−</button><button class="zl" data-act="zoomfit" title="Fit to width">${zLabel()}</button><button data-act="zoom" data-d="1" aria-label="Zoom in" title="Zoom in">+</button></div>
${ed?`<button class="dbb" data-act="edtog" aria-pressed="${!!h}" title="${h?'Show the editor again':'Hide the editor so the page fills the screen'}">${h?ICO.split+'Show editor':ICO.expand+'Expand page'}</button>`:''}<span class="sp"></span>
<button class="dbb" data-act="fullscr" title="Fullscreen (Esc to exit)">${ICO.full}<span>Fullscreen</span></button>
<button class="dbb" data-act="export" data-k="pdf" title="Opens print. Pick “Save as PDF”.">${ICO.dl}<span>PDF</span></button>
<div class="exm"><button class="dbb" data-act="exmtog" aria-haspopup="true" aria-expanded="false">${ICO.share}<span>Export</span> ▾</button><div class="exmenu" hidden>${EXPORTS.filter(x=>x[0]!='pdf').map(([k,l])=>`<button data-act="export" data-k="${k}">${l}</button>`).join('')}<a href="#p/${P.id}/export">All export options</a></div></div></div>`}
const ICO={full:'<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
dl:'<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v8M4.5 6.8 8 10.3l3.5-3.5M3 13.5h10" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
share:'<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 10V2.5M5 5.3 8 2.3l3 3M3 9v4.5h10V9" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
expand:'<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3 2 8l4 5M10 8H2.5M14 2.5v11" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
split:'<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M8 2.5v11" stroke="currentColor" stroke-width="1.6"/></svg>',
side:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M5.5 2.5v11" stroke="currentColor" stroke-width="1.5"/></svg>'};
function applyLayout(){const u=UI(),app=$('.app');if(app){app.style.setProperty('--sw',(u.sw||240)+'px');app.classList.toggle('sidecol',!!u.sidecol)}
  const sp=$('.split');if(sp){const f=Math.min(.8,Math.max(.2,u.split||.5));sp.style.gridTemplateColumns=u.edhide?'0 0 minmax(0,1fr)':`minmax(0,${f}fr) 12px minmax(0,${1-f}fr)`;sp.classList.toggle('edh',!!u.edhide)}
  const w=$('.work.drawer');if(w)w.style.gridTemplateColumns=`minmax(0,1fr) ${u.dw||330}px`;
  const c=$('.canvas .page');if(c){let z=zVal();const cw=$('.canvas').clientWidth-30;if(z=='fit')z=Math.min(2,Math.max(.4,cw/816));else if(u.zd==null)z=Math.min(1,Math.max(.4,cw/816));c.style.zoom=z}
  fitPrev()}
function fitPrev(){const pv=$('#pv');if(!pv)return;pv.style.transform='';pv.style.marginBottom='';pv.style.marginRight='';const w=pv.parentElement.clientWidth-28;const z=P&&P.mode!='docs'?zVal():'fit';const sc=z=='fit'?Math.min(1,w/816):z;
  pv.style.transform=`scale(${sc})`;pv.style.marginBottom=(-(1-sc)*pv.offsetHeight)+'px';pv.style.marginRight=(-(1-sc)*816)+'px';pv.style.marginLeft=Math.max(0,(w-sc*816)/2)+'px';pv.parentElement.classList.toggle('zx',sc*816>w+2)}
function setZoom(z){UI()[zKey()]=z;save();$$('.zl').forEach(b=>b.textContent=zLabel());applyLayout()}
let DRAG=null;
document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('[data-drag]');if(!g||e.button!==0)return;e.preventDefault();DRAG={k:g.dataset.drag,g};g.setPointerCapture&&g.setPointerCapture(e.pointerId);document.body.classList.add('dragging')});
document.addEventListener('pointermove',e=>{if(!DRAG)return;const u=UI();
  if(DRAG.k=='side'){u.sw=Math.round(Math.min(420,Math.max(180,e.clientX-$('.app').getBoundingClientRect().left)))}
  else if(DRAG.k=='split'){const r=$('.split').getBoundingClientRect();u.split=Math.min(.8,Math.max(.2,(e.clientX-r.left)/r.width))}
  else if(DRAG.k=='drawer'){const r=$('.work').getBoundingClientRect();u.dw=Math.round(Math.min(560,Math.max(260,r.right-e.clientX)))}
  applyLayout()});
document.addEventListener('pointerup',()=>{if(!DRAG)return;DRAG=null;document.body.classList.remove('dragging');save();applyLayout()});
document.addEventListener('keydown',e=>{const g=e.target.closest&&e.target.closest('[data-drag]');if(!g||!/^Arrow(Left|Right)$/.test(e.key))return;e.preventDefault();const d=e.key=='ArrowLeft'?-1:1,u=UI(),k=g.dataset.drag;
  if(k=='side')u.sw=Math.min(420,Math.max(180,(u.sw||240)+d*20));else if(k=='split')u.split=Math.min(.8,Math.max(.2,(u.split||.5)+d*.04));else u.dw=Math.min(560,Math.max(260,(u.dw||330)-d*20));save();applyLayout()});
document.addEventListener('dblclick',e=>{const g=e.target.closest&&e.target.closest('[data-drag]');if(!g)return;const u=UI(),k=g.dataset.drag;if(k=='side')u.sw=240;else if(k=='split')u.split=.5;else u.dw=330;save();applyLayout()});
document.addEventListener('keydown',e=>{if(e.key=='Escape'){const f=$('.fsfake');if(f){f.classList.remove('fsfake');applyLayout()}}});
document.addEventListener('fullscreenchange',()=>{setTimeout(applyLayout,60)});
document.addEventListener('click',e=>{if(!e.target.closest('.exm'))$$('.exmenu').forEach(m=>{m.hidden=true;const b=m.previousElementSibling;if(b)b.setAttribute('aria-expanded','false')})},true);
addEventListener('resize',()=>applyLayout());
const stripHints=h=>String(h||'').replace(/<p[^>]*data-hint="[^"]*"[^>]*>(\s|<br\s*\/?>|&nbsp;)*<\/p>/g,'');
const bodyHTML=()=>P.mode=='md'?stripHints(blocksHTML(mdDocBlocks(P.md),P)).replace(/ data-sec="[^"]*"/g,''):P.mode=='docs'?stripHints(P.docs):P.mode=='code'?texRender(P.code,P.fmt).html:boxesHTML();
const paperInner=()=>P.mode=='code'&&isNative()?texRender(P.code,P.fmt).html:headHTML()+`<div class="bd">${bodyHTML()}</div>`+citedHTML();
function styledPaper(){if(P.mode=='code'&&isNative())return`<div style="font-family:'Latin Modern Roman','CMU Serif','Computer Modern Serif',Cambria,Georgia,serif;font-size:11pt;line-height:1.5;color:#000">${paperInner()}</div>`;const d=document.createElement('div');d.innerHTML=paperInner();
  d.querySelectorAll('p').forEach(p=>{p.style.margin='0';if(p.closest('.wcite')){if(!p.classList.contains('ctr')){p.style.paddingLeft='0.5in';p.style.textIndent='-0.5in'}}else if(!p.closest('.hd')&&!p.style.textIndent&&!p.classList.contains('ctr')&&!p.classList.contains('ni')&&!p.closest('li,.tx-al,blockquote,figure')&&!p.style.textAlign)p.style.textIndent=indOf()+'in'});
  d.querySelectorAll('.ctr').forEach(p=>{p.style.textAlign='center';p.style.textIndent='0'});
  d.querySelectorAll('h1').forEach(h=>h.setAttribute('style','font-size:'+fsizeOf()+'pt;font-weight:bold;text-align:center;margin:0'));
  d.querySelectorAll('h2').forEach(h=>h.setAttribute('style','font-size:'+fsizeOf()+'pt;font-weight:bold;margin:0'+(h.classList.contains('ctr')?';text-align:center':'')));
  d.querySelectorAll('h3').forEach(h=>h.setAttribute('style','font-size:'+fsizeOf()+'pt;font-weight:bold;font-style:italic;margin:0'));
  d.querySelectorAll('blockquote').forEach(b=>b.setAttribute('style','margin:0 0 0 0.5in'));
  d.querySelectorAll('ul,ol').forEach(b=>b.setAttribute('style','margin:0'));
  d.querySelectorAll('hr.pb').forEach(h=>{const n=document.createElement('br');n.setAttribute('style','page-break-before:always');n.setAttribute('clear','all');h.replaceWith(n)});
  d.querySelectorAll('.wcite').forEach(w=>w.setAttribute('style','page-break-before:always'));
  return`<div style="font-family:${fontOf()[2].replace(/"/g,"'")};font-size:${fsizeOf()}pt;line-height:${lhOf()};color:#000">${d.innerHTML}</div>`}
const txtOf=h=>{const d=document.createElement('div');d.innerHTML=h.replace(/<\/(p|h\d|li|blockquote)>/g,'$&\n').replace(/<br[^>]*>/g,'\n');return d.textContent.replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').trim()};
function toMD(){const d=document.createElement('div');d.innerHTML=paperInner();
  const w=n=>{if(n.nodeType==3)return n.textContent;if(n.nodeType!=1)return'';const t=n.tagName,c=[...n.childNodes].map(w).join('');
    switch(t){case'B':case'STRONG':return`**${c}**`;case'I':case'EM':return`*${c}*`;case'H1':return`\n# ${c}\n\n`;case'H2':return`\n## ${c}\n\n`;case'H3':return`\n### ${c}\n\n`;
      case'P':case'DIV':return c.trim()?`${c.trim()}\n\n`:'';case'BLOCKQUOTE':return`> ${c.trim()}\n\n`;case'LI':return`${n.parentNode.tagName=='OL'?'1.':'-'} ${c.trim()}\n`;
      case'UL':case'OL':return c+'\n';case'BR':return'\n';case'HR':return'\n---\n\n';default:return c}};
  return w(d).replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').trim()+'\n'}
function toTeX(){if(P.mode=='code')return P.code.replace(/^\s*\\(teacher|course)\{([^}]*)\}.*$/gm,'% $1: $2');const E=s=>s.replace(/\\/g,'\\textbackslash{}').replace(/([&%$#_{}])/g,'\\$1').replace(/~/g,'\\textasciitilde{}').replace(/\^/g,'\\textasciicircum{}');
  const w=n=>{if(n.nodeType==3)return E(n.textContent.replace(/\u00a0/g,' '));if(n.nodeType!=1)return'';const t=n.tagName,c=[...n.childNodes].map(w).join('');
    switch(t){case'B':case'STRONG':return`\\textbf{${c}}`;case'I':case'EM':return`\\emph{${c}}`;case'U':return`\\underline{${c}}`;case'H1':return`\n\\section*{${c}}\n`;case'H2':return`\n\\section{${c}}\n`;case'H3':return`\n\\subsection{${c}}\n`;
      case'P':case'DIV':return c.trim()?`\n${c.trim()}\n`:'';case'BLOCKQUOTE':return`\n\\begin{quote}${c}\\end{quote}\n`;case'UL':return`\n\\begin{itemize}\n${c}\\end{itemize}\n`;case'OL':return`\n\\begin{enumerate}\n${c}\\end{enumerate}\n`;
      case'LI':return`  \\item ${c.trim()}\n`;case'HR':return'\n\\newpage\n';case'BR':return'\\\\\n';default:return c}};
  const d=document.createElement('div');d.innerHTML=bodyHTML();
  const bib=sortedSrc().map(c=>{const x=document.createElement('div');x.innerHTML=FMT[P.fmt](c);return'\\noindent\\hangindent=0.5in '+[...x.childNodes].map(w).join('')+'\n'}).join('\n');
  return`\\documentclass[12pt]{article}\n\\usepackage[margin=1in]{geometry}\n\\usepackage{setspace}\n\\doublespacing\n\\usepackage[T1]{fontenc}\n\\usepackage{mathptmx}\n\n\\title{${E(P.title||'Untitled')}}\n\\author{${E(P.head.name||'')}}\n\\date{${E(fdate(P.head.date,P.fmt))}}\n\n\\begin{document}\n\\maketitle\n${w(d)}\n${bib?`\\newpage\n\\section*{${WCN[P.fmt]}}\n${bib}\n`:''}\\end{document}\n`}
const fname=()=>(String(P.title||'paper').replace(/[^\w\- ]+/g,'').trim().slice(0,60)||'paper');
const EXPORTS=[['gdocs','Google Docs','Copies your formatted paper and opens a new Google Doc. Just paste.'],['word','Word (.doc)','Opens in Word, Pages or Google Docs.'],['pdf','PDF','Opens print. Choose “Save as PDF”.'],['copy','Copy formatted','Paste into any editor with formatting kept.'],['md','Markdown (.md)','Plain text with formatting marks.'],['tex','LaTeX (.tex)','For Overleaf or any LaTeX editor.'],['html','Web page (.html)','A standalone page.'],['txt','Plain text (.txt)','No formatting at all.']];
async function doExport(k){const h=styledPaper(),n=fname();
  if(k=='gdocs'){await copy(h,txtOf(h));window.open('https://docs.new','_blank','noopener');toast('Copied. Paste it into the new Google Doc (Ctrl/Cmd + V)');return}
  if(k=='word')return saveFile(n+'.doc',new Blob([`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(P.title)}</title><style>@page{size:8.5in 11in;margin:1in}body{font-family:'Times New Roman';font-size:12pt}</style></head><body>${h}</body></html>`],{type:'application/msword'}));
  if(k=='pdf'){$('#printArea').innerHTML=h;setTimeout(()=>window.print(),60);return}
  if(k=='copy')return copy(h,txtOf(h));
  if(k=='md')return saveFile(n+'.md',new Blob([toMD()],{type:'text/markdown'}));
  if(k=='tex')return saveFile(n+'.tex',new Blob([toTeX()],{type:'text/plain'}));
  if(k=='html')return saveFile(n+'.html',new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(P.title)}</title><style>body{max-width:6.5in;margin:1in auto;background:#fff}</style></head><body>${h}</body></html>`],{type:'text/html'}));
  if(k=='txt')return saveFile(n+'.txt',new Blob([txtOf(h)],{type:'text/plain'}))}

/* ---------- text + checks ---------- */
const wcount=s=>(String(s||'').match(/[A-Za-z0-9’'-]+/g)||[]).length;
function plainText(p=P){if(p.mode=='docs'){const d=document.createElement('div');d.innerHTML=String(p.docs||'').replace(/<\/(p|div|h\d|li|blockquote)>/g,'$&\n');return d.textContent}
  if(p.mode=='code')return texPlain(p.code);if(p.mode=='md')return[p.title,mdPlain(p.md)].join('\n\n');return[p.title,...p.boxes.map(b=>b.v)].join('\n\n')}
const SP={teh:'the',recieve:'receive',recieved:'received',seperate:'separate',seperately:'separately',definately:'definitely',occured:'occurred',untill:'until',wich:'which',thier:'their',alot:'a lot',becuase:'because',beleive:'believe',arguement:'argument',enviroment:'environment',goverment:'government',existance:'existence',independant:'independent',occurence:'occurrence',refered:'referred',sucess:'success',succesful:'successful',sucessful:'successful',tommorow:'tomorrow',truely:'truly',wierd:'weird',acheive:'achieve',adress:'address',begining:'beginning',calender:'calendar',comming:'coming',concious:'conscious',dissapear:'disappear',embarass:'embarrass',finaly:'finally',foriegn:'foreign',freind:'friend',happend:'happened',immediatly:'immediately',knowlege:'knowledge',neccessary:'necessary',necesary:'necessary',noticable:'noticeable',occassion:'occasion',posession:'possession',publically:'publicly',reccomend:'recommend',recomend:'recommend',relevent:'relevant',resistence:'resistance',responsability:'responsibility',similiar:'similar',wether:'whether',writting:'writing',dont:"don't",doesnt:"doesn't",didnt:"didn't",isnt:"isn't",wasnt:"wasn't",arent:"aren't",cant:"can't",couldnt:"couldn't",shouldnt:"shouldn't",wouldnt:"wouldn't",ive:"I've",thats:"that's",theyre:"they're",experiance:'experience',buisness:'business',basicly:'basically',accross:'across',agressive:'aggressive',apparantly:'apparently',completly:'completely',diffrent:'different',especialy:'especially',excercise:'exercise',familar:'familiar',intresting:'interesting',interupt:'interrupt',libary:'library',lenght:'length',maintainance:'maintenance',millenium:'millennium',oppurtunity:'opportunity',paralell:'parallel',particulary:'particularly',persue:'pursue',probaly:'probably',realy:'really',scedule:'schedule',sentance:'sentence',significent:'significant',speach:'speech',strenght:'strength',suprise:'surprise',temperture:'temperature',therefor:'therefore',togehter:'together',usualy:'usually',goverments:'governments',enviromental:'environmental',reasearch:'research',reserch:'research',analisys:'analysis',anaylsis:'analysis',conclution:'conclusion',hypothosis:'hypothesis',evidense:'evidence',techology:'technology',technolgy:'technology'};
const SKIPDOT=['al','e.g','g','i.e','e','etc','vs','p','pp','vol','no','ed','eds','dr','mr','mrs','ms','st','jr','sr','u.s','s'];
function localCheck(){const t=plainText(),out=[],seen=new Set();
  const add=(type,ex,fix,msg)=>{const k=type+'|'+ex;if(seen.has(k))return;seen.add(k);out.push({type,ex,fix,msg})};
  for(const m of t.matchAll(/[A-Za-z]+/g)){const w=m[0],lw=w.toLowerCase();if(SP[lw]){let f=SP[lw];if(w[0]!==w[0].toLowerCase())f=f[0].toUpperCase()+f.slice(1);add('Spelling',w,f,`Did you mean “${f}”?`)}}
  for(const m of t.matchAll(/\b([A-Za-z]+)\s+\1\b/gi))if(m[1].toLowerCase()!=='had'&&m[1].toLowerCase()!=='that')add('Repeated word',m[0],m[1],'The same word appears twice in a row.');
  for(const m of t.matchAll(/ i(?=[ ,'’])/g))add('Capitalization',m[0],' I','“I” should always be capitalized.');
  for(const m of t.matchAll(/\b(could|should|would|must|might) of\b/gi))add('Grammar',m[0],m[1]+' have',`Use “${m[1]} have”, not “${m[1]} of”.`);
  for(const m of t.matchAll(/\btheir (is|are|was|were)\b/gi))add('Grammar',m[0],(m[0][0]=='T'?'There ':'there ')+m[1],'Use “there” for a place or existence.');
  for(const m of t.matchAll(/\b(\w+)([.!?])( +)([a-z][a-z]*)/g)){if(SKIPDOT.includes(m[1].toLowerCase())||/^\d/.test(m[1])||/[a-z]\.[a-z]/i.test(m[1]+m[2]+m[4]))continue;add('Capitalization',m[0],m[1]+m[2]+m[3]+m[4][0].toUpperCase()+m[4].slice(1),'Start a new sentence with a capital letter.')}
  for(const m of t.matchAll(/([a-z])([,;!?])([A-Za-z])/g))add('Punctuation',m[0],m[1]+m[2]+' '+m[3],'Add a space after punctuation.');
  for(const m of t.matchAll(/([a-z]{2})\.([A-Z][a-z])/g))add('Punctuation',m[0],m[1]+'. '+m[2],'Add a space after the period.');
  for(const m of t.matchAll(/ +([,.;:!?])/g))if(m[0].length<4)add('Punctuation',m[0],m[1],'No space before punctuation.');
  if(/\S {2,}\S/.test(t))add('Spacing','  ',' ','Two spaces in a row.');
  t.split(/(?<=[.!?])\s+/).forEach(s=>{const n=wcount(s);if(n>42)add('Long sentence',s.split(/\s+/).slice(0,8).join(' ')+'…',null,`This sentence is ${n} words long. Try splitting it in two.`)});
  return out}
function replaceFirst(find,repl){if(!find)return false;
  if(P.mode=='docs'){const d=document.createElement('div');d.innerHTML=P.docs;const tw=document.createTreeWalker(d,NodeFilter.SHOW_TEXT);let n;
    while(n=tw.nextNode()){const i=n.data.indexOf(find);if(i>=0){n.data=n.data.slice(0,i)+repl+n.data.slice(i+find.length);P.docs=d.innerHTML;touch();return true}}
    const txt=d.textContent;return false}
  if(P.mode=='code'){const i=P.code.indexOf(find);if(i<0)return false;P.code=P.code.slice(0,i)+repl+P.code.slice(i+find.length);touch();return true}
  if(P.mode=='md'){const i=P.md.indexOf(find);if(i<0)return false;P.md=P.md.slice(0,i)+repl+P.md.slice(i+find.length);touch();return true}
  if(P.title.includes(find)){P.title=P.title.replace(find,()=>repl);touch();return true}
  for(const b of P.boxes){const i=b.v.indexOf(find);if(i>=0){b.v=b.v.slice(0,i)+repl+b.v.slice(i+find.length);touch();return true}}return false}

/* ---------- AI ---------- */
const aiLeft=()=>Infinity;
async function ai(prompt){
  const s=await sampP;if(!s){const t=await aiServer(prompt);if(t==null)return null;return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}
  const r=await s(prompt);const t=r.text||'';const j=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));S.ai=(S.ai||0)+1;save();return j}
const aiErr=e=>e&&e.msg?e.msg:e&&e.code=='rate_limited'?'Too many requests. Try again in a minute.':e&&e.code=='not_granted'?'AI permission was declined.':'Something went wrong, so no AI use was counted. Try again.';
const GOALS=[['grammar','Fix grammar','fix grammar, spelling and punctuation'],['clear','Clearer','make it clearer and easier to follow'],['formal','More academic','make it sound more academic and formal (no slang, no “I think”)'],['concise','Shorter','cut unnecessary words'],['flow','Better flow','improve transitions and flow between sentences'],['strong','Stronger words','use stronger, more precise word choices']];

/* ---------- small helpers ---------- */
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
const safe=u=>/^https?:\/\//i.test(u||'')?u:'';
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return''}};
const ink=c=>DARKC.includes(c)?'#f1ebdf':'#1b1608';
const ICON={
docs:'<svg width="64" height="46" viewBox="0 0 64 46" aria-hidden="true"><rect x="14" y="2" width="36" height="42" rx="3" fill="#efe3c8"/><path d="M20 12h24M20 19h24M20 26h17M20 33h21" stroke="#1b1608" stroke-width="2.2"/></svg>',
code:'<svg width="64" height="46" viewBox="0 0 64 46" aria-hidden="true"><rect x="4" y="6" width="56" height="34" rx="5" fill="#3f5f93"/><path d="M22 15l-7 8 7 8M42 15l7 8-7 8M35 13l-6 20" stroke="#efe3c8" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
boxes:'<svg width="64" height="46" viewBox="0 0 64 46" aria-hidden="true"><rect x="8" y="2" width="48" height="10" rx="2.5" fill="#d9a441"/><rect x="8" y="16" width="48" height="13" rx="2.5" fill="#7fb6ee"/><rect x="8" y="33" width="48" height="11" rx="2.5" fill="#a4442f"/></svg>',
md:'<svg width="64" height="46" viewBox="0 0 64 46" aria-hidden="true"><rect x="4" y="6" width="56" height="34" rx="5" fill="#c9a7f0"/><path d="M13 31V15l7 9 7-9v16M40 15v15M34 24l6 7 6-7" stroke="#1b1608" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
const AL=d=>`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="1.6"/></svg>`;

/* ---------- views ---------- */
const HBOOKS=[['#efe3c8',150,'SOURCES','#lib/sources','Find sources'],['#d9a441',118,'MLA','#lib/cite/mla','How to cite in MLA'],['#7fb6ee',178,'DOCS','#lib/write/docs','Docs style'],['#a4442f',134,'LATEX','#lib/write/code','LaTeX'],['#3f5f93',164,'BOXES','#lib/write/boxes','Fill the boxes'],['#c9b8e8',124,'QUOTES','#lib/quotes','Find a quote'],['#e8a07f',140,'CHECK','#lib/check','Originality check'],['#9cc9e8',128,'MATH','#lib/math','Math snippets'],['#a07a3e',146,'EXPORT','#lib/export','Export and turn in']];
/* ---------- folders ---------- */
let HFOLD='all',FEDIT=null,PMENU=null;
const FCOLORS=['#7fb6ee','#d9a441','#a4442f','#3f5f93','#c9a7f0','#8fcf9f','#e8a27c'];
const folders=()=>(S.folders=S.folders||[]);
const folderOf=p=>folders().find(f=>f.id===p.folder);
function folderBar(){const fs=folders(),all=S.papers.length,un=S.papers.filter(p=>!folderOf(p)).length;const chip=(id,label,n,color)=>`<button class="fchip" data-act="fsel" data-f="${id}" aria-pressed="${HFOLD==id}" ${id!='all'?`data-drop="${id}"`:''}>${color?`<i style="background:${color}"></i>`:''}<span>${esc(label)}</span><em>${n}</em></button>`;
  return`<div class="fbar" role="toolbar" aria-label="Folders">${chip('all','All papers',all)}${fs.map(f=>FEDIT==f.id?`<span class="fchip edit"><i style="background:${f.color}"></i><input id="fname" value="${esc(f.name)}" maxlength="40" aria-label="Folder name"></span>`:chip(f.id,f.name,S.papers.filter(p=>p.folder===f.id).length,f.color)).join('')}${fs.length?chip('none','No folder',un):''}
${FEDIT=='new'?`<span class="fchip edit"><i style="background:${FCOLORS[fs.length%FCOLORS.length]}"></i><input id="fname" placeholder="Folder name" maxlength="40" aria-label="New folder name"></span>`:`<button class="fchip fnew" data-act="fnew">+ New folder</button>`}
${fs.some(f=>f.id==HFOLD)?`<span class="sp"></span><button class="linkb fsm" data-act="fren" data-f="${HFOLD}">Rename</button><button class="linkb fsm" data-act="fdel" data-f="${HFOLD}" style="color:var(--bad)">Delete folder</button>`:''}</div>`}
function saveFolderName(){const i=$('#fname');if(!i)return;const v=i.value.trim();if(FEDIT=='new'){if(v){const f={id:uid(),name:v,color:FCOLORS[folders().length%FCOLORS.length]};folders().push(f);HFOLD=f.id;toast('Folder made. Drag papers onto it, or use a paper’s ⋯ menu.')}}else{const f=folders().find(x=>x.id==FEDIT);if(f&&v)f.name=v}FEDIT=null;save();renderHome()}
function cardMenu(p){const fs=folders();return`<div class="pmenu-pop" role="menu"><span class="pml">Move to folder</span>${fs.map(f=>`<button role="menuitem" data-act="pmove" data-id="${p.id}" data-f="${f.id}" ${p.folder===f.id?'aria-checked="true"':''}><i style="background:${f.color}"></i>${esc(f.name)}${p.folder===f.id?' ✓':''}</button>`).join('')}${p.folder?`<button role="menuitem" data-act="pmove" data-id="${p.id}" data-f="">No folder</button>`:''}<button role="menuitem" data-act="pmovenew" data-id="${p.id}">+ New folder…</button><hr><button role="menuitem" data-act="pdup" data-id="${p.id}">Make a copy</button><button role="menuitem" data-act="pdelh" data-id="${p.id}" class="danger">Delete paper</button></div>`}

document.addEventListener('focusout',e=>{if(e.target&&e.target.id==='fname'&&FEDIT)setTimeout(()=>{if(FEDIT&&document.activeElement?.id!=='fname')saveFolderName()},120)});
document.addEventListener('click',e=>{if(PMENU&&!e.target.closest('.pmenu-pop,.pmenu')){PMENU=null;if(!location.hash.slice(1))renderHome()}},true);
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('.pc2');if(c){e.dataTransfer.setData('text/cn-paper',c.dataset.pid);e.dataTransfer.effectAllowed='move';c.classList.add('dragging')}});
document.addEventListener('dragend',e=>{$$('.pc2.dragging').forEach(c=>c.classList.remove('dragging'));$$('.fchip.over').forEach(c=>c.classList.remove('over'))});
document.addEventListener('dragover',e=>{const t=e.target.closest&&e.target.closest('[data-drop]');if(t&&[...e.dataTransfer.types].includes('text/cn-paper')){e.preventDefault();$$('.fchip.over').forEach(c=>c!==t&&c.classList.remove('over'));t.classList.add('over')}});
document.addEventListener('drop',e=>{const t=e.target.closest&&e.target.closest('[data-drop]');const id=e.dataTransfer&&e.dataTransfer.getData('text/cn-paper');if(t&&id){e.preventDefault();e.stopPropagation();const p=S.papers.find(x=>x.id===id);if(!p)return;const f=t.dataset.drop;if(f=='none')delete p.folder;else p.folder=f;save();renderHome();const fo=folderOf(p);toast(fo?'Moved to '+fo.name:'Removed from folder')}},true);
let HSORT='recent';
function renderHome(){const all=S.papers.slice(),has=all.length;
  const sorters={recent:(a,b)=>b.updated-a.updated,name:(a,b)=>pname(a).localeCompare(pname(b)),words:(a,b)=>wcount(plainText(b))-wcount(plainText(a))};if(HFOLD!='all'&&HFOLD!='none'&&!folders().some(f=>f.id==HFOLD))HFOLD='all';const ps=all.sort(sorters[HSORT]||sorters.recent).filter(p=>HFOLD=='all'||(HFOLD=='none'?!folderOf(p):p.folder===HFOLD));
  const card=p=>`<div class="pcard pc2" draggable="true" data-pid="${p.id}"><a class="pclink" href="#p/${p.id}/${p.lastTab||'write'}"><div class="spine" style="background:${pcolor(p)}"></div><h3>${esc(pname(p))}</h3>${folderOf(p)&&HFOLD=='all'?`<span class="fbadge"><i style="background:${folderOf(p).color}"></i>${esc(folderOf(p).name)}</span>`:''}<span class="mute" style="font-size:13px">${MODEN[p.mode]||''} · ${p.fmt=='none'?'No format':FMTN[p.fmt]} · ${wcount(plainText(p)).toLocaleString()} words</span><span class="mute" style="font-size:12px;margin-top:auto">${p.sources.length} source${p.sources.length==1?'':'s'} · edited ${ago(p.updated)}</span></a><button class="pmenu" data-act="pmenu" data-id="${p.id}" aria-label="More for ${esc(pname(p))}" aria-haspopup="menu" title="Move, copy or delete">⋯</button>${PMENU===p.id?cardMenu(p):''}</div>`;
  const shelf=`<div class="deco"><div class="dshelf" role="group" aria-label="Library">${HBOOKS.map(([c,h,t,u,l])=>`<a class="db" href="${u}" aria-label="${esc(l)}" title="${esc(l)}" style="background:${c};height:${h}px"><i style="color:${ink(c)}">${t}</i></a>`).join('')}<span class="stack" aria-hidden="true"><b style="background:#efe3c8;width:72px"></b><b style="background:#3f5f93;width:64px"></b><b style="background:#d9a441;width:78px"></b></span></div><p class="shcap">pull a book off the shelf to browse the library</p></div>`;
  root.innerHTML=`<div class="home"><header><a class="logo" href="#">citenest<i>.</i></a><span class="acct row"></span></header>
<section class="hlib top"><div><p class="tag">${has?'the library':'research, write, cite'}</p><h2>${has?'Help for every step':'Research, write and cite in one place.'}</h2><p class="mute" style="margin:6px 0 0;max-width:42ch">${has?'Find sources, learn how to cite them, pull quotes, check originality and turn it in.':'Shelve your sources, save the quotes that matter, and write a paper that formats itself in MLA, APA or Chicago.'}</p></div>${shelf}</section>
<section class="hsec"><p class="tag">start new</p><h2>Start new</h2>
<div class="startgrid"><a class="sbig" href="#new"><span class="sic">${ICPLUS}</span><span><b>Start new</b><span class="mute">Pick a template and a writing style. Takes 20 seconds.</span></span><span class="sarr">→</span></a>
<button class="sbig" data-act="importpick"><span class="sic up">${ICUP}</span><span><b>Upload a file</b><span class="mute">Open a PDF or Word doc and keep editing it here. You can also drop it on this page.</span></span><span class="sarr">→</span></button></div></section>
<section class="hsec"><div class="row" style="justify-content:space-between;align-items:flex-end;gap:12px"><div><p class="tag">my papers</p><h2>My papers${has?` <span class="cnt">${has}</span>`:''}</h2></div>${has?`<div class="row" style="gap:8px">${has>3?`<input id="pfind" type="search" placeholder="Search my papers" aria-label="Search my papers" style="width:220px">`:''}<select id="psort" aria-label="Sort papers" style="width:auto"><option value="recent" ${HSORT=='recent'?'selected':''}>Recently edited</option><option value="name" ${HSORT=='name'?'selected':''}>Name</option><option value="words" ${HSORT=='words'?'selected':''}>Longest</option></select></div>`:''}</div>
${has?`${folderBar()}${ps.length?`<div class="cards" id="pcards">${ps.map(card).join('')}</div>`:`<div class="pempty"><b>This folder is empty</b><span class="mute">Drag a paper onto the folder name above, or use a paper’s ⋯ menu to move it here.</span></div>`}`:`<div class="pempty"><b>No papers yet</b><span class="mute">Everything you start or upload shows up here, so you can pick up where you left off.</span></div>`}</section>
<div id="sharedw"></div>
${footHTML()}</div>`;paintAcct();loadSharedWithMe();if(!S.toured)setTimeout(()=>{if(!S.toured&&!location.hash.slice(1)&&$('#modal').hidden)tour(0)},500)}
const ICPLUS='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const ICUP='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v4.5h16V15" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* ---------- new paper setup ---------- */
let WZ=null,NEWMODE=null;
const MODEDESC={docs:'A real page with a toolbar, like Google Docs. Type and format as you go.',code:'Real LaTeX for math, science and anything technical, with a live preview.',boxes:'Type into a box for each section. Great when you’re not sure where to start.',md:'Simple marks like **bold** and ## Heading, with a live preview. Fast and clean.'};
function renderNew(){TLCTX='new';const u=UI();if(!WZ)WZ={step:1,tpl:null,mode:u.newmode||'docs',name:'',fmt:u.deffmt||'mla',font:u.deffont||'tnr',head:{...(u.me||{name:'',teacher:'',course:''})},remember:true};
  const st=WZ.step,t=tplById(WZ.tpl),steps=['What are you writing?','How do you want to write it?','A few details'];
  const prog=`<ol class="wzp" aria-label="Setup steps">${steps.map((l,i)=>`<li class="${i+1<st?'done':i+1==st?'on':''}"><button data-act="wzgo" data-s="${i+1}" ${i+1>st?'disabled':''}><span>${i+1<st?'✓':i+1}</span>${l}</button></li>`).join('')}</ol>`;
  let body='';
  if(st==1)body=`<h1 class="wzh">What are you writing?</h1><p class="mute wzs">Pick a template to get the right sections, or start blank. You can change it later and your writing moves with you.</p>${tplLibHTML(true)}`;
  else if(st==2)body=`<h1 class="wzh">How do you want to write it?</h1><p class="mute wzs">It’s one draft, so you can switch styles any time.</p><div class="modes4">${Object.entries(MODEN).map(([k,v])=>`<button class="mode" data-act="wzmode" data-m="${k}" aria-pressed="${WZ.mode==k}">${ICON[k]}<h3>${v}</h3><p>${MODEDESC[k]}</p></button>`).join('')}</div><div class="wzf"><button class="ghost" data-act="wzgo" data-s="1">Back</button><button class="btn" data-act="wzgo" data-s="3">Next</button></div>`;
  else body=`<h1 class="wzh">A few details</h1><p class="mute wzs">All optional. Fill in what you know and you’re done.</p>
<div class="wzcard"><div class="g2"><div style="grid-column:1/-1"><label for="wz-name">Paper name <span class="mute">(just for finding it later)</span></label><input id="wz-name" value="${esc(WZ.name)}" placeholder="${esc(t?t.name:'Untitled paper')}"></div>
<div><label for="wz-fmt">Citation format</label><select id="wz-fmt">${Object.entries(FMTN).map(([k,v])=>`<option value="${k}" ${WZ.fmt==k?'selected':''}>${v}</option>`).join('')}</select></div>
<div><label for="wz-font">Font</label><select id="wz-font">${FONTS.map(([g,l])=>`<optgroup label="${g}">${l.map(f=>`<option value="${f[0]}" ${WZ.font==f[0]?'selected':''}>${f[1]}</option>`).join('')}</optgroup>`).join('')}</select></div></div>
<h3 class="wzsub">Heading info</h3><div class="g2"><div><label for="wz-n">Your name</label><input id="wz-n" value="${esc(WZ.head.name||'')}" placeholder="First Last" autocomplete="name"></div><div><label for="wz-t">Teacher or professor</label><input id="wz-t" value="${esc(WZ.head.teacher||'')}" placeholder="Ms. Smith"></div><div><label for="wz-c">Class</label><input id="wz-c" value="${esc(WZ.head.course||'')}" placeholder="AP English"></div><div><label for="wz-d">Due date</label><input id="wz-d" type="date" value="${esc(WZ.head.date||'')}"></div></div>
${t?`<label class="row" style="gap:8px;margin-top:14px;font-weight:500;color:var(--ink)"><input type="checkbox" id="wz-smp" ${WZ.sample!==false?'checked':''} style="width:auto"> Fill it with example text I can type over</label>`:''}<label class="row" style="gap:8px;margin-top:8px;font-weight:500;color:var(--ink)"><input type="checkbox" id="wz-rem" ${WZ.remember?'checked':''} style="width:auto"> Remember my name, teacher and class for next time</label></div>
<div class="wzsum">${t?`<span>Template: <b>${esc(t.name)}</b></span>`:'<span>Blank paper</span>'}<span>·</span><span>${MODEN[WZ.mode]}</span></div>
<div class="wzf"><button class="ghost" data-act="wzgo" data-s="2">Back</button><button class="btn" data-act="wzcreate">Create paper</button></div>`;
  root.innerHTML=`<div class="home wz"><header><a class="logo" href="#">citenest<i>.</i></a><span class="acct row"></span></header><div class="row" style="justify-content:space-between"><a class="back" href="#" data-act="wzcancel">← Cancel</a><button class="linkb" data-act="wzcreate" style="color:var(--mute)">Skip setup and start writing</button></div>${prog}${body}</div>`;paintAcct()}
function wzRead(){if(!WZ||WZ.step!=3)return;const v=id=>{const e=$('#'+id);return e?e.value:''};WZ.name=v('wz-name').trim();WZ.fmt=v('wz-fmt')||WZ.fmt;WZ.font=v('wz-font')||WZ.font;WZ.head={name:v('wz-n').trim(),teacher:v('wz-t').trim(),course:v('wz-c').trim(),date:v('wz-d')};const r=$('#wz-rem');WZ.remember=r?r.checked:WZ.remember;const sm=$('#wz-smp');if(sm)WZ.sample=sm.checked}
function wzCreate(){wzRead();const w=WZ,t=tplById(w.tpl);const p=newPaper(w.mode);if(t){p.boxes=[];applyTemplate(p,t,{sample:w.sample!==false})}else p.tpl='';
  p.fmt=w.fmt;p.font=w.font;if(w.name)p.name=w.name;const d=w.head.date?fdate(w.head.date,w.fmt):'';p.head={name:w.head.name,teacher:w.head.teacher,course:w.head.course,date:d};
  if(p.mode=='code'){const was=P;P=p;syncCodeHead(p);P=was;p.sig.code=hsh(p.code)}
  if(w.remember){UI().me={name:w.head.name,teacher:w.head.teacher,course:w.head.course}}UI().newmode=w.mode;
  S.papers.push(p);WZ=null;save();location.hash=`p/${p.id}/write`}

function renderApp(){const p=P;const L=(k,l,n)=>`<a href="#p/${p.id}/${k}" ${TAB==k?'aria-current="page"':''}>${l}${n?`<span>${n}</span>`:''}</a>`;
  root.innerHTML=`<div class="app"><aside class="side"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><a class="logo" href="#" style="font-size:22px">citenest<i>.</i></a><button class="x sidetog" data-act="sidetog" aria-label="Hide sidebar" title="Hide sidebar">${ICO.side}</button></div><div class="sgut" data-drag="side" role="separator" aria-orientation="vertical" aria-label="Resize sidebar" title="Drag to resize · double-click to reset" tabindex="0"></div>
<input class="ptitle" id="sideTitle" value="${esc(p.name||p.title||'')}" placeholder="Untitled paper" aria-label="Paper name" title="Name this paper so it’s easy to find. This doesn’t change the title inside your paper." spellcheck="false">
<nav class="tabs" aria-label="Paper">${L('write','Write')}<p class="ng">Research</p>${L('shelf','Sources',p.sources.length)}${L('quotes','Quotes',p.quotes.length)}${L('reader','Read a PDF')}<p class="ng">Finish</p>${L('cited',WCN[p.fmt])}${L('history','Versions')}${L('export','Export')}</nav>
<div class="det"><details class="sgrp" data-g="setup" ${UI().g_setup===false?'':'open'}><summary>Paper setup</summary><span class="slab">Template</span><div class="row" style="flex-wrap:nowrap;gap:6px"><span class="tname">${esc((tplById(p.tpl)||{}).name||"Blank")}</span><button class="ghost sm" data-act="tplchange">Change</button></div>
${folders().length?`<label for="d-fold">Folder</label><select id="d-fold"><option value="">No folder</option>${folders().map(f=>`<option value="${f.id}" ${p.folder===f.id?'selected':''}>${esc(f.name)}</option>`).join('')}</select>`:''}<label for="d-fmt">Citation format</label><select id="d-fmt" data-p="fmt">${Object.entries(FMTN).map(([k,v])=>`<option value="${k}" ${p.fmt==k?'selected':''}>${v}</option>`).join('')}</select>
</details><details class="sgrp" data-g="look" ${UI().g_look?'open':''}><summary>Page look</summary><label for="d-font">Font</label><select id="d-font" data-p="font">${FONTS.map(([g,l])=>`<optgroup label="${g}">${l.map(f=>`<option value="${f[0]}" ${fontOf(p)[0]==f[0]?'selected':''}>${f[1]}</option>`).join('')}</optgroup>`).join('')}</select>
<div class="g2" style="gap:0 8px"><div><label for="d-fs">Size</label><select id="d-fs" data-p="fsize">${[10,11,12,13,14,16,18].map(v=>`<option value="${v}" ${fsizeOf(p)==v?'selected':''}>${v} pt</option>`).join('')}</select></div><div><label for="d-lh">Spacing</label><select id="d-lh" data-p="lh">${[[1,'Single'],[1.15,'1.15'],[1.5,'1.5'],[2,'Double']].map(([v,l])=>`<option value="${v}" ${lhOf(p)==v?'selected':''}>${l}</option>`).join('')}</select></div></div>
<label for="d-ind">First-line indent</label><select id="d-ind" data-p="indent">${[[0,'None'],[0.25,'0.25″'],[0.5,p.fmt=='mla'?'0.5″ (MLA rule)':'0.5″ (standard)'],[0.75,'0.75″'],[1,'1″']].map(([v,l])=>`<option value="${v}" ${indOf()==v?'selected':''}>${l}</option>`).join('')}</select>
<p class="fwarn" id="fwarn">${fontWarn(p)}</p>
</details><button class="linkb delp" data-act="delpaper">Delete this paper</button></div>
<div class="sidefoot"><div class="acct row"></div><div class="row" style="gap:14px"><a href="#settings" class="back">Settings</a><a href="#" data-act="feedback" class="back">Send feedback</a></div></div></aside>
<div class="mainwrap">${ptabsHTML()}<main id="main"></main></div></div>`;applyLayout();
  ({write:renderWrite,shelf:renderShelf,quotes:renderQuotes,reader:renderReader,cited:renderCited,history:renderHistory,export:renderExport})[TAB]();paintAcct()}

function renderWrite(){const p=P;$('#main').innerHTML=`<div class="bar"><div class="seg" role="group" aria-label="Writing style">${Object.entries(MODEN).map(([k,v])=>`<button data-act="mode" data-m="${k}" aria-pressed="${p.mode==k}">${v}</button>`).join('')}</div><span class="wc"><span id="wc"></span> · <span id="savest" style="color:var(--ok)">${USER&&USER.id?'Saved to your account':'Saved on this device'}</span></span><span class="sp"></span>
<button class="ghost sm icb" data-act="gopen" title="Graphing calculator (Alt+C)" aria-label="Graphing calculator">${ICCALC}<span>Calculator</span></button><button class="ghost sm" data-act="sharem">${P.shareId?ICSHARED:''}Share</button><button class="${DR?'btn':'ghost'} sm" data-act="review" aria-pressed="${!!DR}">${ICREV}Review</button></div>
${p.sample?`<div class="smpbar" role="note"><span><b>This paper has example text.</b> Select any part and type over it, or clear it all and keep just the sections.</span><button class="ghost sm" data-act="smpclear">Clear example text</button><button class="linkb" data-act="smpkeep">Got it</button></div>`:''}<div class="work ${DR?'drawer':''}"><div id="editor"></div>${DR?'<div class="dcol"><div class="dgut" data-drag="drawer" role="separator" aria-orientation="vertical" aria-label="Resize review panel" title="Drag to resize" tabindex="0"></div><aside class="panel" id="drawer"></aside></div>':''}</div>`;
  renderEditor();if(DR)renderDrawer();updWC();applyLayout()}
const ICSHARED='<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="6" cy="6" r="2.6" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="11.5" cy="7" r="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M1.5 14c.6-2.6 2.3-3.8 4.5-3.8s3.9 1.2 4.5 3.8M10.5 10.4c2 0 3.4 1 4 3.6" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>';
const ICCALC='<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 13.5c2-6 3.5-9 5-9s2 3 3 5 2 3.5 4 2" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M1.5 8h13M8 1.5v13" stroke="currentColor" stroke-width="1" opacity=".5"/></svg>';
const ICREV='<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8.5l3 3 8-8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function updWC(){const e=$('#wc');if(e&&P){const n=wcount(plainText());e.textContent=`${n.toLocaleString()} words`}}
function srcHint(){return`<p class="mute" style="font-size:12.5px;margin:8px 0 0">${P.sources.length?'Your sources: '+P.sources.map((s,i)=>`<b style="color:var(--mus);font-weight:600">${P.mode=='code'?'\\cite{'+(i+1)+'}':'[cite '+(i+1)+']'}</b> ${esc(shortT(s))}`).join(' · '):'Add sources on your <a href="#p/'+P.id+'/shelf">Shelf</a> to cite them with '+(P.mode=='code'?'\\cite{1}':'[cite 1]')+'.'}</p>`}
const PH={abstract:'A short summary of your question, method and findings (about 150–250 words).',introduction:'Hook the reader, give background, end with your thesis.',body:'Your main points and evidence. Type [cite 1, 23] to cite source 1, page 23.',conclusion:'Restate your thesis and explain why it matters.',methods:'How you gathered your information or ran your study.',results:'What you found.',discussion:'What your results mean and their limits.'};
function renderEditor(){const p=P,el=$('#editor');if(!el)return;
  if(p.mode=='docs'){el.innerHTML=`<div class="tb" id="tb">
<button data-act="cmd" data-cmd="undo" title="Undo" aria-label="Undo">↶</button><button data-act="cmd" data-cmd="redo" title="Redo" aria-label="Redo">↷</button><span class="dv"></span>
<select id="blk" aria-label="Text style"><option value="">Style…</option><option value="p">Normal text</option><option value="h1">Title (centered)</option><option value="h2">Heading</option><option value="h3">Subheading</option><option value="blockquote">Block quote</option></select><span class="dv"></span>
<button data-act="cmd" data-cmd="bold" title="Bold" aria-label="Bold"><b>B</b></button><button data-act="cmd" data-cmd="italic" title="Italic" aria-label="Italic"><i>I</i></button><button data-act="cmd" data-cmd="underline" title="Underline" aria-label="Underline"><u>U</u></button><button data-act="cmd" data-cmd="strikeThrough" title="Strikethrough" aria-label="Strikethrough"><s>S</s></button><span class="dv"></span>
<button data-act="cmd" data-cmd="justifyLeft" title="Align left" aria-label="Align left">${AL('M2 3h12M2 6.5h8M2 10h12M2 13.5h8')}</button><button data-act="cmd" data-cmd="justifyCenter" title="Center" aria-label="Center">${AL('M2 3h12M4 6.5h8M2 10h12M4 13.5h8')}</button><button data-act="cmd" data-cmd="justifyRight" title="Align right" aria-label="Align right">${AL('M2 3h12M6 6.5h8M2 10h12M6 13.5h8')}</button><span class="dv"></span>
<button data-act="cmd" data-cmd="insertUnorderedList" title="Bullet list" aria-label="Bullet list">${AL('M6 4h8M6 8h8M6 12h8M2 4h1.5M2 8h1.5M2 12h1.5')}</button><button data-act="cmd" data-cmd="insertOrderedList" title="Numbered list" aria-label="Numbered list" style="font-size:13px">1.</button><button data-act="cmd" data-cmd="outdent" title="Decrease indent" aria-label="Decrease indent">⇤</button><button data-act="cmd" data-cmd="indent" title="Increase indent" aria-label="Increase indent">⇥</button><button data-act="eqtoggle" title="Insert equation" aria-label="Insert equation" style="font-family:serif;font-size:17px">∑</button><button data-act="dimg" title="Add image" aria-label="Add image">${ICIMG}</button><button data-act="chartnew" title="Make a chart or graph" aria-label="Make a chart or graph">${ICCHART}</button><button data-act="dbox" title="Put a box around the selected text" aria-label="Box around text"><span style="border:1.5px solid currentColor;padding:0 4px;font-size:12px">box</span></button><button data-act="cmd" data-cmd="removeFormat" title="Clear formatting" aria-label="Clear formatting" style="font-size:13px">T<sub>x</sub></button><span class="dv"></span>
<select id="cins" aria-label="Insert citation"><option value="">Insert citation…</option>${p.sources.map((c,i)=>`<option value="${i}">${i+1}. ${esc(shortT(c))}</option>`).join('')}</select></div>
<div class="eqbar" id="eqbar" hidden><input type="text" id="eqin" aria-label="Equation in LaTeX" placeholder="Type math in LaTeX, like \\frac{a}{b} or x^2"><label class="row" style="margin:0;gap:6px;font-size:13px;color:var(--ink)"><input type="checkbox" id="eqdisp" style="width:16px;height:16px;padding:0">Own line</label><span class="eqprev" id="eqprev"></span><button class="ghost sm" type="button" data-act="eqsym">Symbols</button><button class="btn sm" data-act="eqins">Insert</button><div id="sympalwrap-eq" hidden style="flex-basis:100%"></div></div>
${docBar()}<div class="canvas"><div class="page"><div id="hdbox"></div><div id="ed" contenteditable="true" spellcheck="true" aria-label="Paper body"></div><div id="wcbox"></div></div></div>`;
    $('#ed').innerHTML=p.docs&&p.docs.trim()?p.docs:'<p><br></p>';EDR=null;refreshPreview()}
  else if(p.mode=='code'){if(!p.code.trim()){p.code=texTemplate(p);touch()}else if(/^@(name|title)\b/im.test(p.code)&&!/\\documentclass/.test(p.code)){p.code=mdToTex(p.code,p);touch()}el.innerHTML=`<div class="split"><div class="lcol"><div class="row" style="margin-bottom:8px"><label for="ttpl" style="margin:0">LaTeX layout</label><select id="ttpl" style="width:auto;max-width:260px"><option value="">Start from a template…</option>${Object.entries(TPL).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('')}</select>${p.codeUndo!=null?'<button class="ghost sm" data-act="tplundo">Undo template</button>':''}<span class="sp"></span><span class="mute" id="mathst" style="font-size:12.5px">${window.katex?'Math ready':'Loading math…'}</span></div><details class="cheatd"><summary>LaTeX cheat sheet</summary><div class="cheat"><b>$x^2$</b> inline math · <b>\\[ … \\]</b> display math · <b>\\begin{equation}</b> numbered · <b>\\section{}</b> · <b>\\textbf{}</b> · <b>\\begin{itemize}</b> · <b>\\cite[23]{1}</b> shelf source 1, p. 23 · <b>\\label{} \\ref{}</b> cross-refs · <b>\\tableofcontents</b> · <b>%</b> comment · <b>_{}</b> subscript · <b>^{}</b> superscript</div></details>
${lxBar()}<div id="sympalwrap" hidden></div>
<div class="cedwrap${lnOn()?'':' nolnum'}"><div class="cgut" id="cgut" aria-hidden="true"></div><div class="cedbox"><div class="cback" id="cback" aria-hidden="true"></div><textarea class="code" id="codeed" spellcheck="false" aria-label="LaTeX source" placeholder="\\begin{document}&#10;&#10;Start typing your paper here…&#10;&#10;\\end{document}">${esc(p.code)}</textarea><div class="cmirror" id="cmirror" aria-hidden="true"></div></div></div><div id="cprob" class="cprob"></div>${srcHint()}</div><div class="gut" data-drag="split" role="separator" aria-orientation="vertical" aria-label="Resize editor and page" title="Drag to resize · double-click to reset" tabindex="0"></div><div class="pcol">${docBar()}<div class="prev"><div class="page" id="pv"></div></div></div></div>`;refreshPreview();setTimeout(()=>runLint(true),0)}
  else if(p.mode=='md'){el.innerHTML=`<div class="split"><div class="lcol">${mdBar()}<div class="cedwrap mdwrap${lnOn()?'':' nolnum'}"><div class="cgut" id="mgut" aria-hidden="true"></div><div class="cedbox"><div class="cback" id="mback" aria-hidden="true"></div><textarea class="code mded" id="mded" spellcheck="true" aria-label="Markdown" placeholder="## Introduction&#10;&#10;Start writing. Use **bold**, *italics*, - lists and $math$.">${esc(p.md||'')}</textarea></div></div>
<p class="mute mdhelp"><b>## Heading</b> starts a section · <b>**bold**</b> · <b>*italic*</b> · <b>- item</b> · <b>&gt; quote</b> · <b>$x^2$</b> math · <b>[cite 1, 23]</b> cites source 1, page 23 · <b>---</b> new page</p>${srcHint()}</div><div class="gut" data-drag="split" role="separator" aria-orientation="vertical" aria-label="Resize editor and page" title="Drag to resize · double-click to reset" tabindex="0"></div><div class="pcol">${docBar()}<div class="prev"><div class="page" id="pv"></div></div></div></div>`;refreshPreview();setTimeout(mdDeco,0)}
  else{el.innerHTML=`<div class="split"><div class="lcol"><div class="box"><div class="bh"><span class="bt">${p.fmt=='mla'?'MLA heading':p.fmt=='none'?'Title':FMTN[p.fmt]+' heading'}</span></div><div class="g2">${[['name','Your name'],['teacher','Teacher / professor'],['course','Class'],['date','Date']].map(([k,l])=>`<div><label for="bh-${k}">${l}</label><input id="bh-${k}" data-h="${k}" value="${esc(k=='date'?fdate(p.head.date,p.fmt):p.head[k])}" placeholder="${esc(phOf(k))}"></div>`).join('')}</div><label for="btitle">Title</label><input id="btitle" data-p="title" value="${esc(p.title)}" placeholder="${esc(PHD.title)}"></div>
<label class="row" style="gap:8px;margin:0 0 12px;font-size:13.5px;color:var(--ink);font-weight:500;cursor:pointer;flex-wrap:nowrap"><input type="checkbox" id="bheads" ${showHeads()?'checked':''} style="width:16px;height:16px;padding:0;flex:none"><span>Show section titles (like “Introduction”) in the paper${p.fmt=='mla'?' <span class="mute">· MLA papers usually don’t</span>':''}</span></label>
${p.boxes.map((b,i)=>`<div class="box"><div class="bh"><input data-bk="${i}" value="${esc(b.k)}" aria-label="Section name"><span class="bn">${wcount(b.v)} words</span><button class="x" data-act="bup" data-i="${i}" title="Move up" aria-label="Move up">↑</button><button class="x" data-act="bdel" data-i="${i}" title="Remove section" aria-label="Remove section">×</button></div><textarea data-bv="${i}" spellcheck="true" aria-label="${esc(b.k)}" placeholder="${esc(b.h||PH[b.k.trim().toLowerCase()]||'Type this section…')}">${esc(b.v)}</textarea></div>`).join('')}
<div class="row"><button class="ghost sm" data-act="badd">+ Add a section</button><button class="ghost sm" data-act="chartnew">${ICCHART} Chart</button>${['Background','Methods','Results','Discussion','Counterargument'].filter(k=>!p.boxes.some(b=>b.k.trim()==k)).slice(0,3).map(k=>`<button class="chip" data-act="badd" data-k="${k}">+ ${k}</button>`).join('')}</div>
${srcHint()}</div>
<div class="gut" data-drag="split" role="separator" aria-orientation="vertical" aria-label="Resize editor and page" title="Drag to resize · double-click to reset" tabindex="0"></div><div class="pcol">${docBar()}<div class="prev"><div class="page" id="pv"></div></div></div></div>`;refreshPreview()}}
function refreshPreview(){if(!P)return;const nat=isNative(),kd=nat?texKind(texClass(P.code).cls):'';loadFont(fontOf()[0]);$$('.page').forEach(x=>{x.style.setProperty('--ind',indOf()+'in');x.style.setProperty('--pf',fontOf()[2]);x.style.setProperty('--ps',fsizeOf()+'pt');x.style.setProperty('--pl',lhOf());x.classList.toggle('fnone',P.fmt=='none'&&!nat);x.classList.toggle('pnative',nat);['slides','poster'].forEach(k=>x.classList.toggle('k-'+k,kd==k))});const hb=$('#hdbox');if(hb&&!hb.contains(document.activeElement))hb.innerHTML=headHTML(true);const wb=$('#wcbox');if(wb)wb.innerHTML=citedHTML();if(P.mode=='docs')refreshDocCites();
  const pv=$('#pv');if(pv){if(P.mode=='boxes'&&!P.title.trim()&&!P.boxes.some(b=>b.v.trim()))pv.innerHTML=`<div style="text-align:center;font-family:'Plus Jakarta Sans',sans-serif;line-height:1.6;color:#666;margin-top:160px">Start typing in a box.<br>Your paper builds itself here.</div>`;else pv.innerHTML=paperInner()}fitPrev();schedPaginate()}
function syncEd(){const ed=$('#ed');if(!ed)return;P.docs=ed.innerHTML;touch();updWC();schedPaginate()}
function restoreSel(){const ed=$('#ed');if(!ed)return;ed.focus();if(EDR){const s=getSelection();s.removeAllRanges();s.addRange(EDR)}}

function locateText(t){t=String(t||'').trim();if(!t)return false;
  if(P.mode=='docs'){const ed=$('#ed');if(!ed)return false;const w=document.createTreeWalker(ed,NodeFilter.SHOW_TEXT);let full='',nodes=[];while(w.nextNode()){nodes.push([w.currentNode,full.length]);full+=w.currentNode.nodeValue}
    let i=full.indexOf(t);if(i<0)i=full.toLowerCase().indexOf(t.toLowerCase());if(i<0)return false;const at=k=>{for(let j=nodes.length-1;j>=0;j--)if(nodes[j][1]<=k)return[nodes[j][0],k-nodes[j][1]]};
    const [sn,so]=at(i),[en,eo]=at(i+t.length);const r=document.createRange();r.setStart(sn,so);r.setEnd(en,Math.min(eo,en.nodeValue.length));
    if(window.CSS&&CSS.highlights&&window.Highlight){CSS.highlights.set('cnjump',new Highlight(r));clearTimeout(locateText.t);locateText.t=setTimeout(()=>CSS.highlights.delete('cnjump'),2600)}else{const sl=getSelection();sl.removeAllRanges();sl.addRange(r)}
    const b=r.getBoundingClientRect();window.scrollBy({top:b.top-innerHeight/2.6,behavior:'smooth'});return true}
  const tas=P.mode=='code'?[$('#codeed')]:P.mode=='md'?[$('#mded')]:$$('[data-bv]');for(const ta of tas){if(!ta)continue;let i=ta.value.indexOf(t);if(i<0)i=ta.value.toLowerCase().indexOf(t.toLowerCase());if(i<0)continue;
    ta.focus({preventScroll:true});ta.setSelectionRange(i,i+t.length);
    if(P.mode=='code'){codeDeco();const n=ta.value.slice(0,i).split('\n').length;const d=$('#cback').children[n-1];if(d){d.scrollIntoView({block:'center',behavior:'smooth'});d.classList.add('flash');setTimeout(()=>d.classList.remove('flash'),1200)}}
    else{const lh=parseFloat(getComputedStyle(ta).lineHeight)||22;const pre=document.createElement('textarea');pre.style.cssText=getComputedStyle(ta).cssText;pre.style.height='0';pre.style.position='absolute';pre.style.visibility='hidden';pre.value=ta.value.slice(0,i);document.body.appendChild(pre);const y=pre.scrollHeight;pre.remove();ta.scrollTop=Math.max(0,y-ta.clientHeight/2);ta.scrollIntoView({block:'center',behavior:'smooth'});ta.classList.add('flashb');setTimeout(()=>ta.classList.remove('flashb'),1200)}
    return true}return false}
const DRT_ALL=[['sugg','Fix & polish'],['improve','Rewrite'],['orig','Originality']];const DRT_=()=>DRT_ALL.filter(x=>AIOK||x[0]!='improve');
function openReview(k){if(k=='improve'&&!AIOK)k='sugg';DR={kind:k||'sugg',ign:new Set(),aiItems:[],goals:['grammar','clear'],text:((SEL&&SEL.text)||LASTSENT||'').trim(),sel:SEL,rsel:SEL,out:null,ropts:null}}
function renderDrawer(){const d=$('#drawer');if(!d||!DR)return;
  const head=`<div class="drh"><div class="seg" role="tablist" aria-label="Review">${DRT_().map(([k,l])=>`<button role="tab" data-act="drpane" data-k="${k}" aria-pressed="${DR.kind==k}" aria-selected="${DR.kind==k}">${esc(l)}</button>`).join('')}</div><button class="x" data-act="dclose" aria-label="Close review" title="Close">×</button></div>`;
  if(DR.kind=='sugg'){const ig=x=>!DR.ign.has(x.type+'|'+x.ex);const ai=(DR.aiItems||[]).filter(ig),fx=localCheck().filter(ig),pl=polishCheck().filter(ig);DR.items=[...ai,...fx,...pl];const nfix=ai.length+fx.length;
    d.innerHTML=head+`<p class="mute" style="font-size:13px;margin:12px 0 0">Updates as you type. <b style="color:var(--ink)">${nfix}</b> to fix · <b style="color:var(--ink)">${pl.length}</b> to polish</p>
${DR.items.filter(x=>x.fix!=null).length>1?'<button class="ghost sm" data-act="sgall" style="margin-top:8px">Apply all</button>':''}
${DR.items.map((x,i)=>`<div class="iss loc" data-act="sgloc" data-i="${i}" tabindex="0" title="Show me where"><b>${esc(x.type)}</b><q>${x.ex.trim()?esc(x.ex.trim()):'(extra spaces)'}</q>${esc(x.msg)}<div class="row" style="margin-top:8px">${x.fix!=null?`<button class="btn sm" data-act="sgfix" data-i="${i}">${x.fix.trim()?'Change to “'+esc(x.fix.trim())+'”':x.ex.trim()?'Remove it':'Fix'}</button>`:''}<button class="chip" data-act="sgign" data-i="${i}">${x.fix!=null?'Ignore':'Got it'}</button></div></div>`).join('')||'<p style="color:var(--ok);font-size:14px;margin:12px 0 0">✓ Nothing to fix or polish right now.</p>'}
${AIOK?`<div class="drsub"><b>Want a closer look?</b><p class="mute" style="font-size:13px;margin:4px 0 8px">AI reads the whole paper for grammar, word choice and awkward sentences the quick check misses.</p>
<button class="ghost sm" data-act="aicheck" ${DR.busy?'disabled':''}>${DR.busy?'Reading your paper…':'Run a deeper check'}</button>${DR.err?`<p class="err">${esc(DR.err)}</p>`:''}</div>`:''}`;return}
  if(DR.kind=='orig'){d.innerHTML=head+`<p class="mute" style="font-size:13px;margin:12px 0 10px">Looks for sentences found in published books, quotes missing citations, and signs of AI writing.</p>
<button class="btn sm" data-act="runorig">${DR.ran?'Check again':'Run check'}</button><div id="origout" style="margin-top:10px">${DR.html||''}</div>`;return}
  d.innerHTML=head+`<p class="mute" style="font-size:13px;margin:12px 0 0">Highlight text or click inside a sentence in your paper, then pull it in here.</p>
<div class="row" style="margin:8px 0 0"><button class="ghost sm" data-act="rqgrab">Use my selection</button></div>
<label for="imtext">Text to rewrite</label><textarea id="imtext" rows="5" placeholder="Your sentence or paragraph">${esc(DR.text||'')}</textarea>
<span style="display:block;font-size:12.5px;color:var(--mute);margin:12px 0 6px;font-weight:600">What should it do?</span><div class="chips">${GOALS.map(([k,l])=>`<button class="chip" data-act="goal" data-k="${k}" aria-pressed="${DR.goals.includes(k)}">${l}</button>`).join('')}</div>
<div class="row" style="margin-top:14px"><button class="btn sm" data-act="aiimprove" ${DR.busy?'disabled':''}>${DR.busy=='im'?'Working…':'Rewrite it'}</button><button class="ghost sm" data-act="rqgo" ${DR.busy?'disabled':''}>${DR.busy=='rq'?'Thinking…':'Show 3 options'}</button></div>
${DR.err?`<p class="err">${esc(DR.err)}</p>`:''}
${DR.out?`<div class="out">${esc(DR.out.improved)}</div>${(DR.out.changes||[]).length?`<ul style="font-size:13px;color:var(--mute);padding-left:18px;margin:10px 0 0">${DR.out.changes.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>`:''}<div class="row" style="margin-top:10px"><button class="btn sm" data-act="imreplace">Replace in my paper</button><button class="ghost sm" data-act="imcopy">Copy</button></div>`:''}
${(DR.ropts||[]).map((o,i)=>`<div class="iss"><div style="font:15px/1.55 var(--fb)">${esc(o)}</div><div class="row" style="margin-top:8px"><button class="btn sm" data-act="rquse" data-i="${i}">Use this</button><button class="chip" data-act="rqcopy" data-i="${i}">Copy</button></div></div>`).join('')}`}

function renderShelf(){const p=P,sel=p.sources.find(s=>s.id===SHSEL),idx=p.sources.indexOf(sel);
  $('#main').innerHTML=`<p class="tag">your shelf</p><div class="vh"><h1>${p.sources.length?`${p.sources.length} source${p.sources.length>1?'s':''} on your shelf`:'Your shelf is empty'}</h1><p class="mute" style="margin:0">Every link, article and book you use. Click a book to see its citation.</p></div>
<form id="qlink" class="row" style="margin-bottom:20px"><label for="qlin" class="mute" style="position:absolute;left:-9999px">Paste a link</label><input id="qlin" placeholder="Paste a link, DOI, ISBN or title. We’ll fill in the citation." style="flex:1;min-width:220px"><button class="ghost" id="qlbtn">Auto-fill</button><button type="button" class="btn" data-act="addsrc">+ Add source</button></form>
${p.sources.length?`<div class="shelf">${p.sources.map((s,i)=>`<button class="book" data-act="book" data-id="${s.id}" aria-pressed="${s.id===SHSEL}" aria-label="${esc(s.title||'Untitled')}" style="background:${s.color};height:${120+((s.title||'').length*7)%70}px"><span style="color:${ink(s.color)}">${i+1} · ${esc(s.title||'Untitled')}</span></button>`).join('')}</div>`:`<div class="empty">Paste a link above, or click “+ Add source” to add a book or article.</div>`}
<div id="srcform"></div>
${!SFORM&&sel?`<div class="card"><div class="row" style="justify-content:space-between"><span class="mute" style="font-size:13px">Source ${idx+1} · ${TYPEN[sel.type]} · cite it with <code>\\cite{${idx+1}}</code> in LaTeX or <code>[cite ${idx+1}]</code> in boxes</span><div class="row"><button class="ghost sm" data-act="editsrc" data-id="${sel.id}">Edit</button><button class="ghost sm" data-act="delsrc" data-id="${sel.id}">Remove</button></div></div>
<p class="cit" style="margin:12px 0 6px">${FMT[p.fmt](sel)}</p><p class="mute" style="font-size:13px;margin:0">In-text: ${esc(inText(sel,''))}</p>${sel.note?`<p style="margin:10px 0 0">${esc(sel.note)}</p>`:''}
<div class="row" style="margin-top:12px">${safe(sel.url)?`<a class="ghost sm" href="${esc(sel.url)}" target="_blank" rel="noopener">Open link ↗</a>`:''}<button class="ghost sm" data-act="copycit" data-id="${sel.id}">Copy citation</button></div></div>`:!SFORM&&p.sources.length?'<div class="card mute">Click a book to see its citation.</div>':''}`;
  if(SFORM)renderSrcForm()}
const blankSrc=()=>({type:'website',authors:'',title:'',container:'',publisher:'',year:'',vol:'',no:'',pages:'',url:'',accessed:today(),note:''});
function renderSrcForm(){const f=$('#srcform');if(!f)return;const d=SFORM.d,t=d.type;
  f.innerHTML=`<div class="card"><h3 style="font-size:20px">${SFORM.id?'Edit source':'Add a source'}</h3>
<div class="seg" style="margin-top:10px" role="group" aria-label="Source type">${Object.entries(TYPEN).map(([k,v])=>`<button type="button" data-act="stype" data-t="${k}" aria-pressed="${t==k}">${v}</button>`).join('')}</div>
<div class="row" style="margin-top:12px"><input id="f-auto" placeholder="Auto-fill from a link, DOI, ISBN or title" style="flex:1;min-width:200px"><button type="button" class="ghost sm" data-act="fautofill">Auto-fill</button></div>
<label for="f-a">Author(s), one per line as First Last</label><textarea id="f-a" data-s="authors" rows="2">${esc(d.authors)}</textarea>
<label for="f-t">Title</label><input id="f-t" data-s="title" value="${esc(d.title)}">
<div class="g2">${t!='book'?`<div><label for="f-c">${t=='journal'?'Journal':'Website name'}</label><input id="f-c" data-s="container" value="${esc(d.container)}"></div>`:`<div><label for="f-p">Publisher</label><input id="f-p" data-s="publisher" value="${esc(d.publisher)}"></div>`}<div><label for="f-y">Year</label><input id="f-y" data-s="year" value="${esc(d.year)}" inputmode="numeric"></div></div>
${t=='journal'?`<div class="g3"><div><label for="f-v">Volume</label><input id="f-v" data-s="vol" value="${esc(d.vol)}"></div><div><label for="f-n">Issue</label><input id="f-n" data-s="no" value="${esc(d.no)}"></div><div><label for="f-pg">Pages</label><input id="f-pg" data-s="pages" value="${esc(d.pages)}" placeholder="12-30"></div></div>`:''}
${t!='book'?`<label for="f-u">Link</label><input id="f-u" data-s="url" value="${esc(d.url)}" placeholder="https://…">`:''}
${t=='website'?`<label for="f-acc">Date you visited it</label><input id="f-acc" type="date" data-s="accessed" value="${esc(d.accessed)}">`:''}
<label for="f-note">Note to self</label><input id="f-note" data-s="note" value="${esc(d.note)}" placeholder="Why it’s useful">
<p class="mute" style="font-size:12.5px;margin:16px 0 4px">Preview (${FMTN[P.fmt]})</p><p class="cit" id="fprev" style="margin:0"></p>
<div class="row" style="margin-top:16px"><button class="btn" data-act="savesrc">${SFORM.id?'Save changes':'Put it on the shelf'}</button><button class="ghost" data-act="cancelsrc">Cancel</button></div></div>`;updPrev()}
function updPrev(){const e=$('#fprev');if(e)e.innerHTML=SFORM.d.title||SFORM.d.authors?FMT[P.fmt](SFORM.d):'<span class="mute" style="font-family:inherit">Add a title to see the citation.</span>'}

function renderQuotes(){const p=P;$('#main').innerHTML=`<p class="tag">quote bank</p><div class="vh"><h1>Quotes</h1><p class="mute" style="margin:0">Save the exact words and the page. The citation is added for you.</p></div>
<form id="qf" class="card" style="margin-top:0"><label for="q-t">Quote, exact words</label><textarea id="q-t" rows="3" required></textarea><div class="g2"><div><label for="q-s">From</label><select id="q-s"><option value="">No source</option>${p.sources.map((s,i)=>`<option value="${s.id}">${i+1}. ${esc(shortT(s))}</option>`).join('')}</select></div><div><label for="q-p">Page</label><input id="q-p"></div></div><div class="row" style="margin-top:14px"><button class="btn">Save quote</button></div></form>
<div class="list">${p.quotes.length?p.quotes.map(q=>{const s=p.sources.find(x=>x.id===q.src);return`<div class="item"><p class="qt">“${esc(q.text)}” <span style="font-style:normal">${s?esc(inText(s,q.page)):''}</span></p><p class="mute" style="font-size:13px;margin:0">${s?esc(s.title):'No source linked'}</p><div class="row" style="margin-top:8px"><button class="ghost sm" data-act="qadd" data-id="${q.id}">Add to paper</button><button class="ghost sm" data-act="qcopy" data-id="${q.id}">Copy</button><span class="sp"></span><button class="x" data-act="qdel" data-id="${q.id}" aria-label="Delete quote">×</button></div></div>`}).join(''):'<div class="empty">No quotes yet.</div>'}</div>`}
function renderCited(){const p=P,cs=sortedSrc();$('#main').innerHTML=`<p class="tag">${p.fmt=='none'?'no citation style':FMTN[p.fmt]+' format'}</p><div class="vh"><h1>${WCN[p.fmt]}</h1><p class="mute" style="margin:0">Built from your shelf, sorted and formatted. It’s added to the end of your paper automatically.</p></div>
<div class="row" style="margin-bottom:16px"><div class="seg" role="group" aria-label="Format">${Object.entries(FMTN).map(([k,v])=>`<button data-act="setfmt" data-k="${k}" aria-pressed="${p.fmt==k}">${v}</button>`).join('')}</div><span class="sp"></span><button class="ghost sm" data-act="copywc" ${cs.length?'':'disabled'}>Copy all</button></div>
${cs.length?`<div class="page" style="min-height:0;padding:48px clamp(16px,7%,72px)">${citedHTML().replace('class="wcite"','class="wcite" style="margin:0;border:0;padding:0"')}</div>`:'<div class="empty">Nothing yet. Add sources to your shelf.</div>'}`}
function renderExport(){$('#main').innerHTML=`<p class="tag">ready to hand in</p><div class="vh"><h1>Export</h1><p class="mute" style="margin:0">Every export includes your ${P.fmt=='none'?'title':FMTN[P.fmt]+' heading'}, double spacing and ${WCN[P.fmt]}.</p></div>
<div class="exg">${EXPORTS.map(([k,l,d])=>`<button class="ex" data-act="export" data-k="${k}"><b>${l}</b><span>${d}</span></button>`).join('')}</div>
`}

/* ---------- library ---------- */
const LIB={sources:{c:'#efe3c8',t:'FIND SOURCES'},cite:{c:'#d9a441',t:'HOW TO CITE'},write:{c:'#7fb6ee',t:'WAYS TO WRITE'},quotes:{c:'#c9b8e8',t:'FIND A QUOTE'},export:{c:'#a07a3e',t:'EXPORT & TURN IN'},check:{c:'#e8a07f',t:'ORIGINALITY CHECK'},math:{c:'#9cc9e8',t:'MATH SNIPPETS'}};
let LR=[],LQ='',LT='book',QQ='',QR=[],CF2='mla',CG={type:'book',authors:'',title:'',container:'',publisher:'',year:'',vol:'',no:'',pages:'',url:'',accessed:''};
async function getJSON(u){const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
const rx=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function hl(t,terms){let h=esc(t);terms.forEach(w=>{h=h.replace(new RegExp('('+rx(esc(w))+')','gi'),'<mark>$1</mark>')});return h}
function paperPick(){return`<label for="topaper" style="margin:0">Save to</label><select id="topaper" style="width:auto;max-width:280px">${S.papers.slice().sort((a,b)=>b.updated-a.updated).map(p=>`<option value="${p.id}" ${p.id===S.lastPaper?'selected':''}>${esc(pname(p))}</option>`).join('')}<option value="__new">+ New paper</option></select>`}
function targetPaper(){let id=$('#topaper')&&$('#topaper').value;if(!id||id=='__new'){const p=newPaper('docs');S.papers.push(p);id=p.id;S.lastPaper=id;save();const w=$('#pickwrap');if(w)w.innerHTML=paperPick();return p}S.lastPaper=id;save();return S.papers.find(p=>p.id===id)}
function shelveTo(p,src){const ex=p.sources.find(s=>String(s.title).toLowerCase()===String(src.title).toLowerCase());if(ex)return ex;const s={...blankSrc(),accessed:'',...src,id:uid(),color:COLORS[p.sources.length%COLORS.length]};delete s.link;p.sources.push(s);p.updated=Date.now();save();return s}
const libHead=(tag,h,sub)=>`<p class="tag">${tag}</p><h1 class="lh1">${h}</h1><p class="mute" style="margin:0 0 18px;max-width:60ch">${sub}</p>`;
function renderLib(sec,arg){if(!LIB[sec])sec='sources';
  root.innerHTML=`<div class="home"><header><a class="logo" href="#">citenest<i>.</i></a><span class="acct row"></span></header><a class="back" href="#">← Home</a>
<nav class="libnav" aria-label="Library">${Object.entries(LIB).map(([k,v])=>`<a class="lspine" href="#lib/${k}" ${k==sec?'aria-current="page"':''} style="background:${v.c};color:${ink(v.c)}">${v.t}</a>`).join('')}</nav><div id="lib"></div></div>`;
  ({sources:libSources,cite:libCite,write:libWrite,quotes:libQuotes,export:libExport,check:libCheck,math:libMath})[sec](arg)}

function libSources(){$('#lib').innerHTML=libHead('the stacks','Find sources','Search millions of books and journal articles. Add one to a paper’s shelf and the citation is already done.')+
`<form id="lsrc" class="row"><div class="seg" role="group" aria-label="Search for">${[['book','Books'],['journal','Articles']].map(([k,l])=>`<button type="button" data-act="ltype" data-t="${k}" aria-pressed="${LT==k}">${l}</button>`).join('')}</div><input id="lsq" type="search" aria-label="Search" placeholder="Search a topic, title or author…" value="${esc(LQ)}" style="flex:1;min-width:200px"><button class="btn">Search</button></form>
<div class="row" style="margin-top:12px" id="pickwrap">${paperPick()}</div><div id="lres" class="list"></div>`;if(LQ)runSrc()}
async function runSrc(){const el=$('#lres');el.innerHTML='<p class="mute">Searching the stacks…</p>';
  try{if(LT=='book'){const j=await getJSON('https://openlibrary.org/search.json?limit=12&fields=title,subtitle,author_name,first_publish_year,publisher,key&q='+encodeURIComponent(LQ));
      LR=(j.docs||[]).map(d=>({type:'book',authors:(d.author_name||[]).slice(0,3).join('\n'),title:d.title+(d.subtitle?': '+d.subtitle:''),publisher:(d.publisher||[])[0]||'',year:d.first_publish_year?String(d.first_publish_year):'',link:'https://openlibrary.org'+d.key}))}
    else{const j=await getJSON('https://api.crossref.org/works?rows=12&select=title,author,container-title,issued,volume,issue,page,DOI&query='+encodeURIComponent(LQ));
      LR=(j.message.items||[]).filter(x=>x.title&&x.title[0]).map(x=>{const dp=x.issued&&x.issued['date-parts']&&x.issued['date-parts'][0];return{type:'journal',authors:(x.author||[]).slice(0,3).map(a=>((a.given?a.given+' ':'')+(a.family||a.name||'')).trim()).join('\n'),title:x.title[0],container:(x['container-title']||[])[0]||'',year:dp&&dp[0]?String(dp[0]):'',vol:x.volume||'',no:x.issue||'',pages:x.page||'',url:x.DOI?'https://doi.org/'+x.DOI:'',link:x.DOI?'https://doi.org/'+x.DOI:''}})}
    el.innerHTML=LR.length?LR.map((s,i)=>`<div class="item"><h3 style="font-size:18px">${esc(s.title)}</h3><p class="mute" style="font-size:13px;margin:2px 0 8px">${esc(pa(s.authors).map(FL).join(', ')||'Unknown author')}${s.year?' · '+esc(s.year):''}${s.container?' · '+esc(s.container):''}</p><p class="cit" style="margin:0 0 10px">${mla(s)}</p><div class="row"><button class="btn sm" data-act="lsave" data-i="${i}">Add to shelf</button>${safe(s.link)?`<a class="ghost sm" href="${esc(s.link)}" target="_blank" rel="noopener">View ↗</a>`:''}</div></div>`).join(''):'<div class="empty">Nothing matched. Try different words.</div>'}
  catch(e){el.innerHTML=`<div class="empty">Couldn’t reach the library right now. <a href="https://scholar.google.com/scholar?q=${encodeURIComponent(LQ)}" target="_blank" rel="noopener">Try Google Scholar ↗</a></div>`}}

function libQuotes(){$('#lib').innerHTML=libHead('the reading room','Find a quote','Search a phrase to find the book it comes from, or look through quotes you’ve already saved.')+
`<form id="lq" class="row"><input id="lqq" type="search" aria-label="Phrase" placeholder="Type a phrase, like “to be or not to be”" value="${esc(QQ)}" style="flex:1;min-width:220px"><button class="btn">Search</button></form>
<div class="row" style="margin-top:12px" id="pickwrap">${paperPick()}</div><div id="qmine"></div><div id="qres"></div>`;if(QQ)runQ()}
async function runQ(){const terms=QQ.toLowerCase().split(/\s+/).filter(w=>w.length>2),mine=[];
  S.papers.forEach(p=>p.quotes.forEach(q=>{if(terms.length&&terms.every(t=>q.text.toLowerCase().includes(t)))mine.push({p,q})}));
  $('#qmine').innerHTML=mine.length?`<div class="gsec"><h2>In your papers</h2><div class="list">${mine.map(({p,q})=>{const s=p.sources.find(x=>x.id===q.src);return`<div class="item"><p class="qt">“${hl(q.text,terms)}”</p><p class="mute" style="font-size:13px;margin:0">${s?esc(s.title)+' · ':''}in <a href="#p/${p.id}/quotes">${esc(pname(p))}</a></p></div>`}).join('')}</div></div>`:'';
  const el=$('#qres');el.innerHTML='<div class="gsec"><h2>In books</h2><p class="mute">Searching…</p></div>';
  try{const ph=QQ.trim(),q=ph.split(/\s+/).length>=3?`"${ph}"`:ph;const j=await getJSON('https://www.googleapis.com/books/v1/volumes?maxResults=15&printType=books&q='+encodeURIComponent(q));
    QR=(j.items||[]).filter(x=>x.searchInfo&&x.searchInfo.textSnippet).map(x=>{const v=x.volumeInfo||{},d=document.createElement('div');d.innerHTML=x.searchInfo.textSnippet;
      return{text:d.textContent.replace(/\s+/g,' ').trim(),src:{type:'book',authors:(v.authors||[]).slice(0,3).join('\n'),title:(v.title||'Untitled')+(v.subtitle?': '+v.subtitle:''),publisher:v.publisher||'',year:(v.publishedDate||'').slice(0,4)},link:v.infoLink||''}});
    el.innerHTML=`<div class="gsec"><h2>In books</h2>${QR.length?`<div class="list">${QR.map((r,i)=>`<div class="item"><p class="qt">“${hl(r.text,terms)}”</p><p class="mute" style="font-size:13px;margin:0 0 8px">${esc(pa(r.src.authors).map(FL).join(', ')||'Unknown author')} · <i>${esc(r.src.title)}</i>${r.src.year?' · '+esc(r.src.year):''}</p><div class="row"><button class="btn sm" data-act="qopen" data-i="${i}">Save this quote</button>${safe(r.link)?`<a class="ghost sm" href="${esc(r.link)}" target="_blank" rel="noopener">See it in the book ↗</a>`:''}</div><div id="qf${i}"></div></div>`).join('')}</div>`:'<div class="empty">No books matched that phrase. Try fewer words.</div>'}</div>`}
  catch(e){el.innerHTML='<div class="gsec"><h2>In books</h2><div class="empty">Couldn’t reach the book search right now.</div></div>'}}

const EXS={book:{type:'book',authors:'Rachel Carson',title:'Silent Spring',publisher:'Houghton Mifflin',year:'1962'},journal:{type:'journal',authors:'James D. Watson\nFrancis H. C. Crick',title:'Molecular Structure of Nucleic Acids: A Structure for Deoxyribose Nucleic Acid',container:'Nature',year:'1953',vol:'171',no:'4356',pages:'737-738',url:'https://doi.org/10.1038/171737a0'},website:{type:'website',authors:'Jane Doe',title:'How Rockets Reach Orbit',container:'Space Explained',year:'2024',url:'https://www.example.com/rockets',accessed:'2026-12-01'}};
const GUIDE={
mla:{name:'MLA 9th edition',setup:['1-inch margins on every side','Times New Roman, 12 pt','Double-spaced everywhere, Works Cited too','Indent every paragraph 0.5 inch','Top right of every page: your last name and the page number','No title page. The title is centered, not bold'],
  head:['<p style="text-align:right">Doe 1</p>','<p>Jane Doe</p>','<p>Ms. Smith</p>','<p>English 10</p>','<p>1 December 2026</p>','<p class="c">Why Silent Spring Still Matters</p>'],headNote:'Four lines on the top left of page 1 (name, teacher, class, date), then the title centered.',
  intext:[['One author','(Carson 42)'],['Two authors','(Watson and Crick 737)'],['Three or more authors','(Jinek et al. 818)'],['No author','(“How Rockets” 3)']],
  list:'Works Cited',rules:['Starts on its own page with “Works Cited” centered','Alphabetical by the author’s last name','Hanging indent: first line at the margin, the rest indented 0.5 inch','Double-spaced like the rest of the paper']},
apa:{name:'APA 7th edition (student paper)',setup:['1-inch margins on every side','Times New Roman 12, Calibri 11 or Arial 11','Double-spaced everywhere','Indent every paragraph 0.5 inch','Page number top right on every page, starting with the title page','Title page first, then the paper'],
  head:['<p style="text-align:right">1</p>','<p>&nbsp;</p>','<p class="c"><b>Why Silent Spring Still Matters</b></p>','<p>&nbsp;</p>','<p class="c">Jane Doe</p>','<p class="c">Lincoln High School</p>','<p class="c">AP Environmental Science</p>','<p class="c">Ms. Smith</p>','<p class="c">December 1, 2026</p>'],headNote:'A title page: bold title, then your name, school, class, teacher and due date, all centered.',
  intext:[['One author','(Carson, 1962, p. 42)'],['Two authors','(Watson & Crick, 1953)'],['Three or more authors','(Jinek et al., 2012)'],['No author','(“How Rockets,” 2024)']],
  list:'References',rules:['Starts on its own page with “References” bold and centered','Alphabetical by the author’s last name','Hanging indent of 0.5 inch','Double-spaced']},
chicago:{name:'Chicago 17th edition (author-date)',setup:['1-inch margins on every side','Times New Roman, 12 pt','Double-spaced (block quotes single-spaced)','Indent every paragraph 0.5 inch','Page numbers top right or bottom center','Title page, or the title centered at the top of page 1'],
  head:['<p class="c"><b>Why Silent Spring Still Matters</b></p>','<p class="c">Jane Doe</p>','<p class="c">History 11</p>','<p class="c">Ms. Smith</p>','<p class="c">December 1, 2026</p>'],headNote:'Title, then your name, class, teacher and date, centered. Many history classes use Chicago footnotes instead, so ask your teacher which one.',
  intext:[['One author','(Carson 1962, 42)'],['Two authors','(Watson and Crick 1953)'],['Three or more authors','(Jinek et al. 2012)'],['No author','(“How Rockets” 2024)']],
  list:'Bibliography',rules:['Starts on its own page with “Bibliography” centered','Alphabetical by the author’s last name','Hanging indent of 0.5 inch','Single-spaced entries with a blank line between them (or double-spaced if your teacher asks)']}};
function libCite(f){if(FMTN[f]&&f!='none')CF2=f;const g=GUIDE[CF2],F=FMT[CF2];
  $('#lib').innerHTML=libHead('the reference desk','How to cite',`Everything you need for ${g.name}: page setup, heading, in-text citations and the ${g.list} page.`)+
`<div class="seg" role="group" aria-label="Format">${Object.entries(FMTN).filter(([k])=>k!='none').map(([k,v])=>`<button data-act="cfmt" data-k="${k}" aria-pressed="${CF2==k}">${v}</button>`).join('')}</div>
<div class="gsec"><h2>1. Set up the page</h2><ul>${g.setup.map(x=>`<li>${x}</li>`).join('')}</ul></div>
<div class="gsec"><h2>2. The heading</h2><p class="mute" style="margin:0 0 10px">${g.headNote}</p><div class="exh">${g.head.join('')}</div></div>
<div class="gsec"><h2>3. In-text citations</h2><p class="mute" style="margin:0">Put one right after every quote or fact you borrow. The period goes after the parentheses.</p><table class="tbl">${g.intext.map(([a,b])=>`<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table></div>
<div class="gsec"><h2>4. The ${g.list} page</h2><ul>${g.rules.map(x=>`<li>${x}</li>`).join('')}</ul>
<p class="mute" style="margin:16px 0 0;font-size:13px">A book</p><p class="ex1">${F(EXS.book)}</p>
<p class="mute" style="margin:12px 0 0;font-size:13px">A journal article</p><p class="ex1">${F(EXS.journal)}</p>
<p class="mute" style="margin:12px 0 0;font-size:13px">A website (example)</p><p class="ex1">${F(EXS.website)}</p></div>
<div class="gsec"><h2>5. Common mistakes</h2><ul><li>Forgetting the in-text citation after a quote</li><li>Putting the period before the citation. It goes after: …the end” (Carson 42).</li><li>Listing sources you never actually cited</li><li>Calling it the wrong thing: MLA is “Works Cited,” APA is “References,” Chicago is “Bibliography”</li><li>Citing Wikipedia instead of the sources Wikipedia links to</li></ul></div>
<div class="gsec"><h2>6. Cite something now</h2><div class="card" style="margin-top:0">
<div class="seg" role="group" aria-label="Source type">${Object.entries(TYPEN).map(([k,v])=>`<button type="button" data-act="cgtype" data-t="${k}" aria-pressed="${CG.type==k}">${v}</button>`).join('')}</div>
<label for="cg-a">Author(s), one per line as First Last</label><textarea id="cg-a" data-cg="authors" rows="2">${esc(CG.authors)}</textarea>
<label for="cg-t">Title</label><input id="cg-t" data-cg="title" value="${esc(CG.title)}">
<div class="g2">${CG.type!='book'?`<div><label for="cg-c">${CG.type=='journal'?'Journal':'Website name'}</label><input id="cg-c" data-cg="container" value="${esc(CG.container)}"></div>`:`<div><label for="cg-p">Publisher</label><input id="cg-p" data-cg="publisher" value="${esc(CG.publisher)}"></div>`}<div><label for="cg-y">Year</label><input id="cg-y" data-cg="year" value="${esc(CG.year)}"></div></div>
${CG.type=='journal'?`<div class="g3"><div><label for="cg-v">Volume</label><input id="cg-v" data-cg="vol" value="${esc(CG.vol)}"></div><div><label for="cg-n">Issue</label><input id="cg-n" data-cg="no" value="${esc(CG.no)}"></div><div><label for="cg-pg">Pages</label><input id="cg-pg" data-cg="pages" value="${esc(CG.pages)}"></div></div>`:''}
${CG.type!='book'?`<label for="cg-u">Link</label><input id="cg-u" data-cg="url" value="${esc(CG.url)}">`:''}${CG.type=='website'?`<label for="cg-ac">Date you visited it</label><input id="cg-ac" type="date" data-cg="accessed" value="${esc(CG.accessed)}">`:''}
<p class="ex1" id="cgout" style="margin-top:16px"></p><p class="mute" id="cgin" style="font-size:13px;margin:6px 0 0"></p>
<div class="row" style="margin-top:12px"><button class="ghost sm" data-act="cgcopy">Copy citation</button><span id="pickwrap" class="row">${paperPick()}</span><button class="btn sm" data-act="cgsave">Add to shelf</button></div></div></div>`;updCG()}
function updCG(){const o=$('#cgout');if(!o)return;const has=CG.title||CG.authors;o.innerHTML=has?FMT[CF2](CG):'<span style="color:#888">Fill in the boxes and your citation appears here.</span>';$('#cgin').textContent=has?'In-text: '+inText(CG,'',CF2):''}

const WAYS=[['docs','Docs style','Writing straight through, like you would in Google Docs.',['A real page with a toolbar: bold, italics, headings, lists, alignment','Click the bracketed heading lines to fill in your name, teacher, class and date','“Insert citation” drops in (Author page) for you','Your Works Cited fills in at the bottom by itself']],
['code','LaTeX','Math, science, coders, and anyone who wants exact control.',['Real LaTeX: equations, fractions, integrals, matrices, Greek letters, chemistry, tables, theorems and cross-references','Templates for research papers, homework, lecture notes, theses, Beamer slides, posters, resumes and letters','\\cite[23]{1} cites shelf source 1 in your format, or write your own \\bibitem list','Pick “No format” for the true LaTeX look, or MLA, APA or Chicago to auto-format it']],
['boxes','Fill the boxes','Outlining first, or papers with set sections like lab reports.',['Boxes for the heading, title, abstract, introduction, body and conclusion','Add, rename or reorder sections','Click “Put my paper together” and it builds the formatted paper','Move it into Docs style anytime to keep editing']]];
const MARKS=[['$x^2 + y^2 = r^2$','Inline math'],['\\[ \\int_0^1 x\\,dx = \\tfrac12 \\]','Display math'],['\\begin{equation} … \\end{equation}','Numbered equation'],['\\begin{align} a &= b \\\\ c &= d \\end{align}','Lined-up equations'],['\\frac{a}{b}  \\sqrt{x}  \\alpha  \\sum  \\int','Fractions, roots, Greek, sums, integrals'],['\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}','Matrix'],['\\ce{2H2 + O2 -> 2H2O}','Chemistry'],['\\section{Intro}  \\subsection{}','Numbered headings'],['\\label{eq:1}  \\eqref{eq:1}  \\ref{}','Cross-references'],['\\tableofcontents','Table of contents'],['\\textbf{} \\textit{} \\underline{}','Bold, italic, underline'],['\\begin{itemize} \\item … \\end{itemize}','Bullet list'],['\\begin{tabular}{|l|c|} a & b \\\\ \\end{tabular}','Table'],['\\begin{figure} \\caption{} \\end{figure}','Numbered figure'],['\\begin{theorem} … \\end{theorem}','Theorem, lemma, proof'],['\\footnote{text}','Footnote'],['\\cite[14]{2}','Shelf source 2, page 14'],['\\newpage','New page'],['% note to self','Hidden comment']];
function libWrite(m){$('#lib').innerHTML=libHead('the writing room','Ways to write','Three ways to write the same paper. Every one adds your heading, indents and works cited for you, and you can switch anytime.')+
  WAYS.map(([k,t,best,pts])=>`<div class="wcard ${m==k?'on':''}" id="w-${k}">${ICON[k]}<h2>${t}</h2><p class="mute" style="margin:0 0 10px"><b style="color:var(--ink)">Best for:</b> ${best}</p><ul style="margin:0;padding-left:20px">${pts.map(x=>`<li>${x}</li>`).join('')}</ul>
${k=='code'?`<table class="tbl" style="margin-top:14px">${MARKS.map(([a,b])=>`<tr><td><code>${esc(a)}</code></td><td style="font-family:inherit;font-size:14px">${b}</td></tr>`).join('')}</table>`:''}
<div class="row" style="margin-top:14px"><button class="btn sm" data-act="create" data-m="${k}">Start a paper in ${t}</button></div></div>`).join('');
  if(m&&$('#w-'+m))setTimeout(()=>$('#w-'+m).scrollIntoView({behavior:'smooth',block:'start'}),60)}

function libExport(){const ps=S.papers.slice().sort((a,b)=>b.updated-a.updated);
  $('#lib').innerHTML=libHead('the front desk','Export and turn in','Every export keeps your heading, double spacing, indents and works cited.')+
`<div class="card" style="margin-top:0">${ps.length?`<div class="row"><label for="expaper" style="margin:0">Paper</label><select id="expaper" style="width:auto;max-width:300px">${ps.map(p=>`<option value="${p.id}">${esc(pname(p))}</option>`).join('')}</select></div><div class="exg">${EXPORTS.map(([k,l,d])=>`<button class="ex" data-act="lexp" data-k="${k}"><b>${l}</b><span>${d}</span></button>`).join('')}</div>`:'<div class="empty" style="border:0">You don’t have any papers yet. <a href="#new">Start one</a>.</div>'}</div>
<div class="gsec"><h2>Which one should I pick?</h2><table class="tbl"><tr><td>Your class uses Google Classroom</td><td style="font-family:inherit;font-size:15px">Google Docs</td></tr><tr><td>Canvas, Schoology, or a teacher who wants a Word file</td><td style="font-family:inherit;font-size:15px">Word (.doc)</td></tr><tr><td>You want it to look exactly the same on every computer</td><td style="font-family:inherit;font-size:15px">PDF</td></tr><tr><td>Overleaf or a LaTeX class</td><td style="font-family:inherit;font-size:15px">LaTeX (.tex)</td></tr></table></div>
<div class="gsec"><h2>Turning it in on Google Classroom</h2><ol style="margin:0;padding-left:20px"><li>Export to <b>Google Docs</b>. A new doc opens, so paste with Ctrl/Cmd + V.</li><li>Rename the doc at the top left.</li><li>Open the assignment in Classroom, click <b>Add or create → Google Drive</b>, and pick your doc.</li><li>Click <b>Turn in</b>.</li></ol></div>
<div class="gsec"><h2>Turning it in on Canvas or Schoology</h2><ol style="margin:0;padding-left:20px"><li>Export to <b>Word</b> or <b>PDF</b>.</li><li>Open the assignment and click <b>Submit Assignment</b> (Canvas) or <b>Submit</b> (Schoology).</li><li>Upload the file you just downloaded and submit.</li></ol></div>`}

/* ---------- originality + AI-signal checker ---------- */
const FREE_CHECKS=Infinity;const checksLeft=()=>Infinity;
const AIPH=['delve','tapestry','in today\'s fast-paced world','it is important to note','it\'s important to note','plays a crucial role','a testament to','navigate the complexities','ever-evolving','multifaceted','underscores','showcasing','fostering','pivotal','in the realm of','unlock the potential','embark on','shed light on','serves as a','in conclusion','furthermore','moreover','additionally','crucial','vital role'];
const sents=t=>String(t).replace(/\s+/g,' ').split(/(?<=[.!?])\s+(?=[A-Z“"])/).map(s=>s.trim()).filter(Boolean);
const norm=s=>String(s).toLowerCase().replace(/[“”"]/g,'').replace(/[^a-z0-9\s'’]/g,' ').replace(/\s+/g,' ').trim();
async function runOrig(t,quotes){const S1=sents(t),rep={matches:[],uncited:[],quoteHits:[],checked:0,err:false};
  for(const m of t.matchAll(/[“"]([^”"]{12,})[”"](?!\s*[\(\[])/g))rep.uncited.push(m[1].slice(0,90));
  const bare=norm(t.replace(/[“"][^”"]*[”"]/g,' '));
  quotes.forEach(q=>{const w=norm(q).split(' ');for(let i=0;i+7<=w.length;i++){if(bare.includes(w.slice(i,i+7).join(' '))){rep.quoteHits.push(q.slice(0,90));break}}});
  const long=S1.map(s=>s.replace(/[“"][^”"]*[”"]/g,'').trim()).filter(s=>wcount(s)>=9);rep.total=long.length;
  const cand=long.slice().sort((a,b)=>b.length-a.length).slice(0,8);
  await Promise.all(cand.map(async s=>{const w=norm(s).split(' ');const st=Math.max(0,Math.floor((w.length-9)/2)),ph=w.slice(st,st+9).join(' ');
    try{const j=await getJSON('https://www.googleapis.com/books/v1/volumes?maxResults=5&q='+encodeURIComponent('"'+ph+'"'));rep.checked++;
      const pw=ph.split(' ');const grams=[];for(let i=0;i+5<=pw.length;i++)grams.push(pw.slice(i,i+5).join(' '));
      const it=(j.items||[]).find(x=>{if(!x.searchInfo||!x.searchInfo.textSnippet)return false;const d=document.createElement('div');d.innerHTML=x.searchInfo.textSnippet;const sn=norm(d.textContent);return grams.some(g=>sn.includes(g))});
      if(it){const v=it.volumeInfo||{};rep.matches.push({s,book:v.title||'a book',author:(v.authors||[])[0]||'',link:v.infoLink||''})}}catch(e){rep.err=true}}));
  const lens=S1.map(wcount).filter(n=>n>2),n=lens.length||1,mean=lens.reduce((a,b)=>a+b,0)/n,sd=Math.sqrt(lens.reduce((a,b)=>a+(b-mean)**2,0)/n),cv=sd/(mean||1);
  const lw=t.toLowerCase(),hits=AIPH.map(p=>[p,(lw.match(new RegExp('\\b'+rx(p)+'\\b','g'))||[]).length]).filter(x=>x[1]);
  const words=Math.max(1,wcount(t)),rate=hits.reduce((a,b)=>a+b[1],0)/words*100;let sig=0;const notes=[];
  if(lens.length>=8&&cv<0.35){sig++;notes.push('Most sentences are about the same length. Human writing usually mixes short and long ones.')}
  if(rate>=0.8){sig+=rate>=1.6?2:1;notes.push('Uses words and phrases AI tools lean on a lot: '+hits.map(h=>`“${h[0]}”${h[1]>1?' ×'+h[1]:''}`).join(', ')+'.')}
  const starts={};S1.forEach(s=>{const f=s.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g,'');if(f)starts[f]=(starts[f]||0)+1});const top=Object.entries(starts).sort((a,b)=>b[1]-a[1])[0];
  if(top&&S1.length>=8&&top[1]/S1.length>0.3){sig++;notes.push(`A lot of sentences start with “${top[0]}”.`)}
  rep.ai={level:sig==0?'Few signals':sig<=2?'Some signals':'Many signals',sig,notes};return rep}
function origHTML(r){const pct=r.checked?Math.round(r.matches.length/r.checked*100):0;
  return`<div class="iss" style="border-color:${pct>20?'var(--bad)':pct?'var(--mus)':'var(--ok)'}"><b>Matches in books</b><p style="font:700 30px 'JetBrains Mono',monospace;margin:4px 0">${r.checked?pct+'%':'—'}</p><span class="mute" style="font-size:13px">${r.checked?`${r.matches.length} of ${r.checked} sentences checked were found in published books.`:'The book search couldn’t run.'}</span></div>
${r.matches.map(m=>`<div class="iss"><b>Found in a book</b><q>${esc(m.s.slice(0,160))}${m.s.length>160?'…':''}</q>Matches <i>${esc(m.book)}</i>${m.author?' by '+esc(m.author):''}. Put it in quotation marks and cite it, or rewrite it in your own words.${safe(m.link)?` <a href="${esc(m.link)}" target="_blank" rel="noopener">See it ↗</a>`:''}</div>`).join('')}
${r.quoteHits.map(q=>`<div class="iss"><b>Saved quote, no quotation marks</b><q>${esc(q)}…</q>This matches a quote you saved. Add quotation marks and a citation.</div>`).join('')}
${r.uncited.map(q=>`<div class="iss"><b>Quote without a citation</b><q>“${esc(q)}…”</q>Add an in-text citation right after the closing quotation mark.</div>`).join('')}
${!r.matches.length&&!r.quoteHits.length&&!r.uncited.length&&r.checked?'<p style="color:var(--ok);font-size:14px;margin:10px 0 0">✓ No copied passages or missing citations found.</p>':''}
${r.err?'<p class="mute" style="font-size:13px">Part of the book search didn’t respond, so some sentences weren’t checked.</p>':''}
<div class="iss" style="margin-top:14px;border-color:${r.ai.sig>=3?'var(--bad)':r.ai.sig?'var(--mus)':'var(--ok)'}"><b>AI-writing signals</b><p style="font:800 20px var(--fh);margin:4px 0">${r.ai.level}</p>${r.ai.notes.length?`<ul style="margin:4px 0 0;padding-left:18px;font-size:13.5px">${r.ai.notes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<span class="mute" style="font-size:13px">Nothing stood out.</span>'}</div>
<p class="mute" style="font-size:12px;margin:10px 0 0">This compares your sentences with millions of books and your own saved quotes. It doesn’t search websites or other students’ papers. No tool, this one included, can prove whether AI wrote something, so use the signals to fix robotic-sounding writing, not as proof.</p>`}
async function doCheck(text,quotes,out,btn){if(wcount(text)<40){toast('Write at least 40 words to check');return null}
  if(btn){btn.disabled=true;btn.textContent='Checking…'}out.innerHTML='<p class="mute">Comparing your sentences with millions of books…</p>';
  const rep=await runOrig(text,quotes);S.checks=(S.checks||0)+1;save();out.innerHTML=origHTML(rep);if(btn){btn.disabled=false;btn.textContent='Check again'}return rep}
function libCheck(){const ps=S.papers.slice().sort((a,b)=>b.updated-a.updated);
  $('#lib').innerHTML=libHead('the quiet corner','Originality check','Find sentences that match published books, quotes missing their citations, and writing that sounds like AI. Check before you turn it in.')+
`<div class="card" style="margin-top:0">${ps.length?`<div class="row" style="margin-bottom:6px"><label for="ocpaper" style="margin:0">Load a paper</label><select id="ocpaper" style="width:auto;max-width:280px">${ps.map(p=>`<option value="${p.id}">${esc(pname(p))}</option>`).join('')}</select><button class="ghost sm" data-act="ocload">Load</button></div>`:''}
<label for="octext">Or paste your writing</label><textarea id="octext" rows="9" placeholder="Paste at least a paragraph…"></textarea>
<div class="row" style="margin-top:12px"><button class="btn" data-act="lorig">Run check</button></div></div><div id="ores" style="max-width:720px"></div>`}

/* ---------- symbol library + LaTeX insert tools ---------- */
const SYMS={
'Greek':['\\alpha','\\beta','\\gamma','\\delta','\\epsilon','\\varepsilon','\\zeta','\\eta','\\theta','\\vartheta','\\iota','\\kappa','\\lambda','\\mu','\\nu','\\xi','\\pi','\\rho','\\sigma','\\tau','\\upsilon','\\phi','\\varphi','\\chi','\\psi','\\omega','\\Gamma','\\Delta','\\Theta','\\Lambda','\\Xi','\\Pi','\\Sigma','\\Upsilon','\\Phi','\\Psi','\\Omega'],
'Arithmetic':['+','-','\\times','\\div','\\cdot','\\pm','\\mp','=','\\neq','\\approx','\\equiv','\\propto','<','>','\\leq','\\geq','\\ll','\\gg','\\%','\\infty','\\cdots','\\ldots'],
'Algebra':['x^{2}','x^{n}','x_{i}','x_{i}^{2}','\\frac{a}{b}','\\tfrac{1}{2}','\\sqrt{x}','\\sqrt[n]{x}','|x|','\\left( x \\right)','\\left[ x \\right]','\\{ x \\}','e^{x}','\\log_{b} x','\\ln x','\\log x','n!','\\binom{n}{k}','\\overline{x}','f(x)','f^{-1}(x)','(f \\circ g)(x)'],
'Calculus':['\\frac{dy}{dx}','\\frac{d}{dx}','\\frac{d^2y}{dx^2}','\\frac{\\partial f}{\\partial x}','\\partial','\\nabla','f\'(x)','f\'\'(x)','\\dot{x}','\\ddot{x}','\\int','\\int_{a}^{b}','\\int_{a}^{b} f(x)\\,dx','\\iint','\\iiint','\\oint','\\sum','\\sum_{i=1}^{n}','\\prod_{i=1}^{n}','\\lim_{x \\to a}','\\lim_{n \\to \\infty}','\\Delta x','\\to','\\infty'],
'Trig':['\\sin','\\cos','\\tan','\\sec','\\csc','\\cot','\\arcsin','\\arccos','\\arctan','\\sin^{2}\\theta','\\theta^{\\circ}','\\sinh','\\cosh'],
'Sets & logic':['\\in','\\notin','\\subset','\\subseteq','\\supset','\\cup','\\cap','\\setminus','\\emptyset','\\mathbb{R}','\\mathbb{N}','\\mathbb{Z}','\\mathbb{Q}','\\mathbb{C}','\\forall','\\exists','\\neg','\\land','\\lor','\\implies','\\iff','\\therefore','\\because'],
'Arrows':['\\to','\\rightarrow','\\leftarrow','\\leftrightarrow','\\Rightarrow','\\Leftarrow','\\Leftrightarrow','\\uparrow','\\downarrow','\\mapsto','\\longrightarrow','\\rightleftharpoons'],
'Geometry':['\\angle','\\triangle','\\perp','\\parallel','\\cong','\\sim','^{\\circ}','\\overline{AB}','\\overrightarrow{AB}','\\overset{\\frown}{AB}','\\pi r^{2}','\\square'],
'Structures':['\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}','\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}','\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}','\\begin{cases} x & x \\geq 0 \\\\ -x & x < 0 \\end{cases}','\\vec{v}','\\hat{x}','\\bar{x}','\\tilde{x}','\\boxed{x}','\\underbrace{a+b}_{n}','\\overbrace{a+b}^{n}','\\text{words}','\\color{red}{x}','\\cancel{x}'],
'Science':['\\ce{H2O}','\\ce{CO2}','\\ce{A + B -> C}','\\ce{A <=> B}','\\ce{Na+}','\\ce{SO4^2-}','\\hbar','\\vec{F}','\\Omega','\\mu\\text{m}','\\times 10^{n}','\\mathrm{m/s^2}','\\Delta H','^{\\circ}\\mathrm{C}']};
let SYMCAT='Greek';
function symPalette(target){return`<div class="sympal" id="sympal-${target}"><div class="row" style="gap:6px"><div class="seg" role="tablist" aria-label="Symbol groups" style="flex-wrap:wrap">${Object.keys(SYMS).map(k=>`<button type="button" data-act="symcat" data-t="${target}" data-k="${esc(k)}" aria-pressed="${k==SYMCAT}">${esc(k)}</button>`).join('')}</div>${target=='code'?'<span class="sp"></span><label class="row" style="margin:0;gap:6px;font-size:12.5px;color:var(--ink)"><input type="checkbox" id="symwrap" checked style="width:15px;height:15px;padding:0">Wrap in $ $ when outside math</label>':''}</div>
<div class="symgrid">${SYMS[SYMCAT].map((t,i)=>`<button type="button" class="symb" data-act="sym" data-t="${target}" data-i="${i}" title="${esc(t)}">${kx(t,false)}</button>`).join('')}</div></div>`}
function inMath(v,pos){const b=v.slice(0,pos).replace(/(^|[^\\])%.*$/gm,'$1').replace(/\\\$/g,'');if(((b.match(/\$/g)||[]).length)%2)return true;
  if((b.match(/\\\[/g)||[]).length>(b.match(/\\\]/g)||[]).length)return true;if((b.match(/\\\(/g)||[]).length>(b.match(/\\\)/g)||[]).length)return true;
  return(b.match(/\\begin\{(equation|align|gather|multline|eqnarray)\*?\}/g)||[]).length>(b.match(/\\end\{(equation|align|gather|multline|eqnarray)\*?\}/g)||[]).length}
function codeSet(v,s,e){const ta=$('#codeed');ta.value=v;P.code=v;parseCodeHead();touch();refreshPreview();updWC();ta.focus();ta.selectionStart=s;ta.selectionEnd=e==null?s:e;if(typeof updGhost=='function'&&!GHoff)updGhost();codeDeco();runLint()}
function insCode(txt,mathWrap){const ta=$('#codeed');if(!ta)return;const s=ta.selectionStart,e=ta.selectionEnd,v=ta.value;let ins=txt;if(mathWrap&&!inMath(v,s)){ins='$'+txt+'$';if(v[s-1]==='$')ins=' '+ins;if(v[e]==='$')ins+=' '}codeSet(v.slice(0,s)+ins+v.slice(e),s+ins.length)}
function wrapCode(pre,post,ph){const ta=$('#codeed');if(!ta)return;const s=ta.selectionStart,e=ta.selectionEnd,v=ta.value;const sel=v.slice(s,e)||ph;codeSet(v.slice(0,s)+pre+sel+post+v.slice(e),s+pre.length,s+pre.length+sel.length)}
function blockCode(txt,caretMark){const ta=$('#codeed');if(!ta)return;const v=ta.value;let s=ta.selectionEnd;if(s>0&&v[s-1]!=='\n'){const nl=v.indexOf('\n',s);s=nl<0?v.length:nl}const pre=s>0&&v[s-1]!=='\n'?'\n\n':(s>1&&v[s-2]!=='\n'?'\n':'');const t=pre+txt.replace('§','')+'\n';const k=txt.indexOf('§');codeSet(v.slice(0,s)+t+v.slice(s),s+pre.length+(k>=0?k:txt.length))}
const ICIMG='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="5.5" cy="6.5" r="1.3" fill="currentColor"/><path d="M2 12l4-4 3 3 2-2 3 3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',ICLNK='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M7 9a3 3 0 0 0 4.2 0l2.3-2.3a3 3 0 0 0-4.2-4.2L8.5 3.3M9 7a3 3 0 0 0-4.2 0L2.5 9.3a3 3 0 0 0 4.2 4.2l.8-.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
const LXCOLORS=['red','blue','green','orange','purple','gray'];
const ICCHART='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14h12M4 12V8M7.3 12V4M10.6 12V7M13.5 12V5.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/></svg>';
function lxBar(){const B=(k,label,title,extra='')=>`<button type="button" data-act="lx" data-k="${k}" title="${esc(title)}" aria-label="${esc(title)}" ${extra}>${label}</button>`;
  return`<div class="tb lxbar">${B('b','<b>B</b>','Bold')}${B('i','<i>I</i>','Italic')}${B('u','<u>U</u>','Underline')}${B('box','<span style="border:1.5px solid currentColor;padding:0 4px;font-size:12px">box</span>','Box around it (\\fbox, or \\boxed in math)')}
<select id="lxcolor" aria-label="Text color" title="Color"><option value="">Color…</option>${LXCOLORS.map(c=>`<option value="${c}">${c}</option>`).join('')}</select>${B('sup','x<sup>2</sup>','Superscript (x^{2})')}${B('sub','x<sub>2</sub>','Subscript (x_{2})')}<span class="dv"></span>
${B('math','$x$','Inline math $…$')}${B('eq','(1)','Numbered equation')}${B('align','≡','Lined-up equations (align)')}${B('frac','<sup style="font-size:10px">a</sup>⁄<sub style="font-size:10px">b</sub>','Fraction')}${B('sqrt','√','Square root')}${B('sym','Ω','Symbol library','id="symbtn"')}<span class="dv"></span>
${B('sec','H','Section heading')}${B('ul','•','Bullet list')}${B('ol','1.','Numbered list')}${B('table','▦','Table')}${B('img',ICIMG,'Add image')}<button type="button" data-act="chartnew" title="Make a chart or graph" aria-label="Make a chart or graph">${ICCHART}</button>${B('fn','¹','Footnote')}${B('link',ICLNK,'Link')}${B('np','⤓','New page')}</div>`}
function lxAction(k){const ta=$('#codeed');const m=ta?inMath(ta.value,ta.selectionStart):false;
  switch(k){case'b':return m?wrapCode('\\mathbf{','}','x'):wrapCode('\\textbf{','}','bold text');case'i':return m?wrapCode('\\mathit{','}','x'):wrapCode('\\textit{','}','italic text');
    case'u':return m?wrapCode('\\underline{','}','x'):wrapCode('\\underline{','}','underlined text');case'box':return m?wrapCode('\\boxed{','}','x'):wrapCode('\\fbox{','}','boxed text');
    case'sup':return m?wrapCode('^{','}','2'):wrapCode('\\textsuperscript{','}','2');case'sub':return m?wrapCode('_{','}','2'):wrapCode('\\textsubscript{','}','2');
    case'math':return m?wrapCode('','','x'):wrapCode('$','$','x^2');case'frac':return m?wrapCode('\\frac{','}{b}','a'):wrapCode('$\\frac{','}{b}$','a');
    case'sqrt':return m?wrapCode('\\sqrt{','}','x'):wrapCode('$\\sqrt{','}$','x');
    case'eq':return blockCode('\\begin{equation}\n  §\n  \\label{eq:1}\n\\end{equation}');case'align':return blockCode('\\begin{align}\n  §a &= b + c \\\\\n  &= d\n\\end{align}');
    case'sec':return blockCode('\\section{§Heading}');case'ul':return blockCode('\\begin{itemize}\n  \\item §\n  \\item \n\\end{itemize}');case'ol':return blockCode('\\begin{enumerate}\n  \\item §\n  \\item \n\\end{enumerate}');
    case'table':return blockCode('\\begin{table}[h]\n  \\centering\n  \\begin{tabular}{|l|c|c|}\n    \\hline\n    §Name & A & B \\\\\n    \\hline\n    Row 1 & 1 & 2 \\\\\n    Row 2 & 3 & 4 \\\\\n    \\hline\n  \\end{tabular}\n  \\caption{Your caption}\n\\end{table}');
    case'fn':return wrapCode('\\footnote{','}','your note');case'link':return wrapCode('\\href{https://example.com}{','}','link text');case'np':return blockCode('\\newpage');
    case'img':{const f=$('#imgpick');f.dataset.t='code';f.value='';f.click();return}
    case'sym':{const p=$('#sympalwrap');if(p){p.hidden=!p.hidden;if(!p.hidden)p.innerHTML=symPalette('code')}return}}}
function readImage(file){return new Promise((res,rej)=>{if(!file||!/^image\//.test(file.type))return rej(new Error('Pick an image file'));const r=new FileReader();r.onerror=()=>rej(new Error('Could not read that file'));
  r.onload=()=>{const img=new Image();img.onerror=()=>rej(new Error('Could not open that image'));img.onload=()=>{const M=1400,sc=Math.min(1,M/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);
      const x=c.getContext('2d');const png=file.type=='image/png'&&file.size<400000;if(!png){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(img,0,0,c.width,c.height);res(c.toDataURL(png?'image/png':'image/jpeg',.85))};img.src=r.result};r.readAsDataURL(file)})}

/* ---------- LaTeX autocomplete (gray ghost text, Tab to accept) ---------- */
const ACMDS=['\\textbf{§}','\\textit{§}','\\frac{§}{}','\\sqrt{§}','\\section{§}','\\subsection{§}','\\subsubsection{§}','\\begin{§}','\\end{§}','\\item §','\\cite{§}','\\label{§}','\\ref{§}','\\eqref{§}','\\sum_{§}^{}','\\int_{§}^{}','\\lim_{§ \\to }','\\left(§ \\right)','\\underline{§}','\\emph{§}','\\footnote{§}','\\includegraphics[width=0.6\\textwidth]{§}','\\caption{§}','\\centering§','\\textcolor{red}{§}','\\fbox{§}','\\boxed{§}','\\mathbb{§}','\\mathrm{§}','\\mathbf{§}','\\text{§}','\\vec{§}','\\hat{§}','\\overline{§}','\\binom{§}{}','\\partial§','\\infty§','\\cdot§','\\times§','\\approx§','\\neq§','\\leq§','\\geq§','\\pm§','\\quad§','\\qquad§','\\ce{§}','\\href{§}{}','\\url{§}','\\hline§','\\tableofcontents§','\\maketitle§','\\newpage§','\\noindent §','\\usepackage{§}','\\documentclass{§}','\\title{§}','\\author{§}','\\date{§}','\\textsuperscript{§}','\\textsubscript{§}','\\rightarrow§','\\Rightarrow§','\\leftarrow§','\\nabla§','\\prod_{§}^{}','\\iint§','\\oint§','\\sin§','\\cos§','\\tan§','\\log§','\\ln§','\\degree§'].concat(SYMS['Greek'].map(g=>g+'§'));
const AENVS=['equation','equation*','align','align*','itemize','enumerate','description','figure','table','tabular','center','quote','abstract','theorem','lemma','proof','definition','frame','block','columns','column','minipage','cases','pmatrix','bmatrix','vmatrix','document','questions','parts','choices','solution','letter','thebibliography','multicols','verbatim','gather','multline','flushleft','flushright'];
function envBody(n){if(/^(itemize|enumerate)$/.test(n))return'\n  \\item §\n\\end{'+n+'}';if(n=='description')return'\n  \\item[§] \n\\end{description}';if(/^tabular/.test(n))return'{|l|c|}\n  § & \\\\\n\\end{'+n+'}';
  if(/^(pmatrix|bmatrix|vmatrix|cases)$/.test(n))return' § \\end{'+n+'}';if(n=='frame')return'{§}\n  \n\\end{frame}';return'\n  §\n\\end{'+n+'}'}
function ghostFor(v,pos){const b=v.slice(Math.max(0,pos-120),pos),nx=v[pos]||'';if(nx&&!/[\s})\]$]/.test(nx))return null;let m;
  const mk=t=>{const k=t.indexOf('§');return{text:t.replace('§',''),caret:k<0?t.length:k}};
  if((m=b.match(/\\begin\{([a-zA-Z]*\*?)$/))){const pre=m[1];if(!pre)return null;const e=AENVS.find(x=>x.startsWith(pre)&&x!==pre);return e?mk(e.slice(pre.length)+'}'+envBody(e)):null}
  if((m=b.match(/\\begin\{([a-zA-Z*]+)\}$/))){const n=m[1];return v.split('\\begin{'+n+'}').length>v.split('\\end{'+n+'}').length?mk(envBody(n)):null}
  if((m=b.match(/\\left([(\[|])$/)))return mk('§ \\right'+({'(':')','[':']','|':'|'}[m[1]]));
  if(/(^|[^\\])\\\[$/.test(b))return mk(' § \\]');if(/(^|[^\\])\\\($/.test(b))return mk(' § \\)');
  if((m=b.match(/\\([a-zA-Z]{2,})$/))){const pre=m[1];for(const t of ACMDS){const nm=t.match(/^\\([a-zA-Z]+)/)[1];if(nm.startsWith(pre)){const rest=t.slice(1+pre.length);if(rest.replace('§',''))return mk(rest)}}return null}
  if((m=b.match(/\\(frac|dfrac|tfrac|binom)\{[^{}]*\}$/)))return nx==='{'?null:mk('{§}');
  const c=b.slice(-1),pairs={'{':'}','(':')','[':']'};
  if(pairs[c]&&b.slice(-2,-1)!=='\\'){return nx===pairs[c]?null:mk('§'+pairs[c])}
  if(c==='$'&&b.slice(-2,-1)!=='\\'){const ln=v.slice(v.lastIndexOf('\n',pos-1)+1,pos).replace(/\\\$/g,'');if((ln.match(/\$/g)||[]).length%2===1&&nx!=='$'&&b.slice(-2,-1)!=='$')return mk('§$')}
  return null}
let GH=null,GHoff=false;
function updGhost(){const ta=$('#codeed'),mi=$('#cmirror');if(!ta||!mi)return;GH=null;if(S.ui&&S.ui.ac===false){mi.innerHTML='';return}
  if(!GHoff&&document.activeElement===ta&&ta.selectionStart===ta.selectionEnd)GH=ghostFor(ta.value,ta.selectionStart);
  if(!GH){mi.innerHTML='';return}const v=ta.value,p=ta.selectionStart;mi.style.width=(ta.clientWidth+2)+'px';mi.style.height=(ta.clientHeight+2)+'px';
  mi.innerHTML=esc(v.slice(0,p))+'<span class="gh">'+esc(GH.text)+'</span>'+esc(v.slice(p))+'\n ';mi.scrollTop=ta.scrollTop}
function acceptGhost(){const ta=$('#codeed');if(!ta||!GH)return false;const p=ta.selectionStart,v=ta.value,g=GH;GH=null;const nv=v.slice(0,p)+g.text+v.slice(p);let c=p+g.caret;const nl=nv.indexOf('\n',c);c=nl<0?nv.length:nl;GHoff=true;codeSet(nv,c);GHoff=true;const mi=$('#cmirror');if(mi)mi.innerHTML='';return true}
/* ---------- LaTeX editor: line numbers, errors, bracket matching ---------- */
const KNOWNCMD='documentclass usepackage begin end section subsection subsubsection chapter part paragraph title author date maketitle teacher course textbf textit emph underline texttt textsc textrm textsf cite label ref eqref pageref footnote item includegraphics caption centering noindent newpage clearpage pagebreak tableofcontents frac dfrac tfrac sqrt sum prod int iint oint lim infty partial nabla alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega left right cdot times div pm mp leq geq neq approx equiv sim propto rightarrow leftarrow Rightarrow Leftarrow leftrightarrow mathbb mathbf mathrm mathcal mathit text hat bar vec dot ddot overline underline overbrace underbrace binom quad qquad hspace vspace hfill vfill bigskip medskip smallskip newline linebreak par large Large LARGE huge Huge small footnotesize normalsize tiny bfseries itshape color textcolor href url fbox boxed framebox colorbox newcommand renewcommand def setlength usetikzlibrary geometry today ldots dots cdots vdots ddots in notin subset subseteq cup cap emptyset forall exists neg land lor sin cos tan log ln exp max min arg det mod bmod pmod gcd ce pu frame frametitle block column columns pause titlepage institute subtitle bibliography bibitem thebibliography addbibresource printbibliography doublespacing onehalfspacing singlespacing setstretch hline cline multicolumn toprule midrule bottomrule tabular verb degree circ angle triangle perp parallel because therefore mathrm operatorname limits displaystyle textstyle not ell hbar Re Im aleph'.split(' ');
const KNOWNSET=new Set(KNOWNCMD);
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]==b[j-1]?0:1),i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1]?d[i-2][j-2]+1:99);return d[a.length][b.length]}
function lintTex(src){const L=String(src||'').split('\n'),out=[],add=(line,msg,sev='error',fix)=>{if(!out.some(o=>o.line==line&&o.msg==msg))out.push({line,msg,sev,fix})};
  const defined=new Set();(src.match(/\\(?:re)?newcommand\s*\{?\\([a-zA-Z]+)/g)||[]).forEach(m=>defined.add(m.replace(/.*\\/,'')));(src.match(/\\def\\([a-zA-Z]+)/g)||[]).forEach(m=>defined.add(m.slice(5)));
  const braces=[],envs=[];let dollar=null,ddollar=null,brack=null,hasBeginDoc=-1,hasEndDoc=-1,para=0;
  L.forEach((raw,i)=>{const ln=i+1;let l=raw.replace(/(^|[^\\])%.*$/,'$1');
    if(!raw.trim()){if(dollar){add(dollar,'Math started with $ but never closed. Add a closing $.');dollar=null}para++;return}
    if(/\\begin\s*\{document\}/.test(l))hasBeginDoc=ln;if(/\\end\s*\{document\}/.test(l))hasEndDoc=ln;
    for(let k=0;k<l.length;k++){const c=l[k];
      if(c=='\\'){const m=l.slice(k+1).match(/^([a-zA-Z]+)|^./);if(!m)continue;const w=m[0];
        if(false){let best=null,bd=3;for(const kc of KNOWNCMD){if(kc.length<4)continue;const d=lev(w,kc);if(d<bd){bd=d;best=kc}}if(best&&bd<=(w.length>6?2:1))add(ln,`\\${w} isn’t a LaTeX command. Did you mean \\${best}?`,'warn',{from:'\\'+w,to:'\\'+best})}
        if(w=='['&&!dollar){if(brack)add(ln,'Display math \\[ opened twice.');brack=ln}else if(w==']'&&!dollar){if(!brack)add(ln,'\\] closes math that was never opened with \\[.');brack=null}
        if(w=='begin'||w=='end'){const a=l.slice(k+1+w.length).match(/^\s*\{([^}]*)\}/);if(a){const nm=a[1].trim();if(w=='begin')envs.push({nm,ln});else{const top=envs.pop();if(!top)add(ln,`\\end{${nm}} has no matching \\begin{${nm}}.`);else if(top.nm!==nm){add(ln,`\\end{${nm}} doesn’t match \\begin{${top.nm}} on line ${top.ln}.`,'error',{from:`\\end{${nm}}`,to:`\\end{${top.nm}}`});}}}}
        k+=w.length;continue}
      if(c=='$'){if(l[k+1]=='$'){ddollar=ddollar?null:ln;k++;continue}dollar=dollar?null:ln;continue}
      if(c=='{')braces.push(ln);else if(c=='}'){if(!braces.length)add(ln,'Extra } with no { to close.');else braces.pop()}}
    const cm=l.match(/\\cite\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/g);if(cm&&P)cm.forEach(x=>{const n=x.match(/\{([^}]*)\}/)[1].trim();if(/^\d+$/.test(n)&&(+n<1||+n>P.sources.length))add(ln,`There’s no source ${n} on your shelf${P.sources.length?` (you have ${P.sources.length})`:''}. Add it in Sources.`,'warn')});
  });
  try{lintRules(src,add,defined)}catch(e){console.warn(e)}
  if(dollar)add(dollar,'Math started with $ but never closed. Add a closing $.');
  if(ddollar)add(ddollar,'Display math $$ was never closed.');
  if(brack)add(brack,'\\[ was never closed with \\].');
  braces.slice(-3).forEach(ln=>add(ln,'A { here is never closed with }.'));
  envs.forEach(e=>add(e.ln,`\\begin{${e.nm}} is never closed. Add \\end{${e.nm}}.`));
  if(/\\documentclass/.test(src)){if(hasBeginDoc<0)add(1,'Missing \\begin{document}. Nothing will show without it.');else if(hasEndDoc<0)add(L.length,'Missing \\end{document} at the end.','warn');
    if(hasBeginDoc>0)for(let i=0;i<hasBeginDoc-1;i++){const t=L[i].replace(/(^|[^\\])%.*$/,'$1').trim();if(t&&!/^\\|^[{}\[\]]/.test(t)&&!/^[a-zA-Z=,\s.\d]+[}\]]/.test(t)){add(i+1,'Text before \\begin{document} won’t show in your paper.','warn');break}}}
  return out.sort((a,b)=>a.line-b.line)}
/* ---------- LaTeX rules: math only in math mode, unknown commands ---------- */
const MATHONLY=new Set('frac dfrac tfrac cfrac sqrt sum prod coprod int iint iiint oint lim limsup liminf infty partial nabla alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi varpi rho varrho sigma varsigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega leq geq le ge neq ne approx equiv sim simeq cong propto cdot cdots times div pm mp ast star circ bullet rightarrow leftarrow Rightarrow Leftarrow leftrightarrow Leftrightarrow to mapsto implies iff longrightarrow uparrow downarrow mathbb mathbf mathrm mathcal mathit mathsf mathtt mathfrak boldsymbol hat bar vec dot ddot tilde widehat widetilde overrightarrow overbrace underbrace binom dbinom tbinom left right big Big bigg Bigg sin cos tan sec csc cot arcsin arccos arctan sinh cosh tanh log ln exp max min sup inf arg det dim gcd lcm mod bmod pmod in notin ni subset subseteq supset supseteq cup cap setminus emptyset varnothing forall exists nexists neg land lor wedge vee oplus otimes perp parallel mid nmid angle triangle therefore because ldots vdots ddots displaystyle textstyle operatorname limits nolimits overset underset stackrel xrightarrow xleftarrow ell hbar Re Im aleph prime backslash langle rangle lfloor rfloor lceil rceil vert Vert lVert rVert lvert rvert quad qquad cancel ce pu'.split(' '));
const TEXTKNOWN=new Set(('documentclass usepackage RequirePackage begin end section subsection subsubsection chapter part paragraph subparagraph title author date thanks and maketitle today teacher course '+
 'textbf textit emph underline uline texttt textsc textrm textsf textmd textup textsl textnormal textsuperscript textsubscript sout st enquote textquote mbox makebox fbox framebox parbox raisebox colorbox fcolorbox textcolor color definecolor highlight hl '+
 'bfseries itshape ttfamily scshape sffamily rmfamily mdseries upshape slshape normalfont em bf it tt sc rm sf sl tiny scriptsize footnotesize small normalsize large Large LARGE huge Huge '+
 'newline linebreak par noindent indent centering raggedright raggedleft hfill vfill hspace vspace smallskip medskip bigskip quad qquad enspace thinspace newpage clearpage cleardoublepage pagebreak nopagebreak '+
 'tableofcontents listoffigures listoftables appendix item label ref eqref pageref autoref cref Cref nameref cite citep citet parencite footcite textcite autocite nocite footnote footnotemark footnotetext caption captionof includegraphics graphicspath url href hyperref hypersetup nolinkurl '+
 'LaTeX LaTeXe TeX ldots dots textellipsis textbackslash textasciitilde textasciicircum textbar textbullet textdegree textendash textemdash S P copyright textregistered texttrademark pounds euro dag ddag ss ae oe aa o l AE OE AA O L i j c protect phantom hphantom vphantom rule '+
 'newcommand renewcommand providecommand newenvironment renewenvironment def let setlength addtolength setcounter addtocounter stepcounter refstepcounter value arabic roman Roman alph Alph fnsymbol the newtheorem theoremstyle qedhere qed '+
 'bibliography bibliographystyle bibitem addbibresource printbibliography input include includeonly doublespacing onehalfspacing singlespacing setstretch linespread pagestyle thispagestyle pagenumbering geometry newgeometry restoregeometry '+
 'hline cline toprule midrule bottomrule cmidrule multicolumn multirow tabularnewline arraystretch tabcolsep extracolsep '+
 'frame frametitle framesubtitle pause titlepage institute subtitle logo usetheme usecolortheme useinnertheme useoutertheme usefonttheme block column columns alert only uncover onslide visible invisible titlegraphic '+
 'cventry cvitem cvline cvlistitem cvitemwithcomment name firstname familyname phone email address social homepage moderncvstyle moderncvcolor photo quote extrainfo makecvtitle '+
 'opening closing signature ps cc encl location telephone question part subpart choice CorrectChoice points answerline fillin printanswers noprintanswers headerbox '+
 'textwidth linewidth columnwidth paperwidth textheight paperheight baselineskip parindent parskip fill stretch hfil vfil hss relax noalign boxed mathrm text ensuremath displaystyle vskip hskip kern ifthenelse usetikzlibrary tikz node draw fill coordinate pgfplotsset addplot axis lipsum blindtext').split(' '));
function texRegions(src){const n=src.length,k=new Uint8Array(n);let i=0,mode=0;const bd=src.search(/\\begin\s*\{document\}/);const docStart=bd<0?0:bd;const ed=src.search(/\\end\s*\{document\}/);
  const MENV=/^(equation|align|gather|multline|eqnarray|math|displaymath|flalign|alignat)\*?$/,SKIP=/^(verbatim|lstlisting|minted|comment|tikzpicture|axis|filecontents)\*?$/;let close=null;const ret=[];
  while(i<n){if(i<docStart||(ed>=0&&i>=ed)){k[i]=0;i++;continue}const c=src[i];
    if(c=='%'&&src[i-1]!=='\\'){while(i<n&&src[i]!='\n'){k[i]=3;i++}continue}
    if(close){if(src.startsWith(close,i)){for(let j=0;j<close.length;j++)k[i+j]=3;i+=close.length;close=null;mode=1;continue}k[i]=mode;i++;continue}
    if(c=='\\'){const m=src.slice(i,i+60).match(/^\\(begin|end)\s*\{([^}]*)\}/);if(m&&m[1]=='begin'&&(MENV.test(m[2])||SKIP.test(m[2]))){for(let j=0;j<m[0].length;j++)k[i+j]=3;i+=m[0].length;close='\\end{'+m[2]+'}';mode=MENV.test(m[2])?2:3;continue}
      if(src[i+1]=='['){k[i]=k[i+1]=3;i+=2;close='\\]';mode=2;continue}if(src[i+1]=='('){k[i]=k[i+1]=3;i+=2;close='\\)';mode=2;continue}
      if(src[i+1]=='$'){k[i]=k[i+1]=1;i+=2;continue}}
    if(c=='$'){if(src[i+1]=='$'){k[i]=k[i+1]=3;i+=2;close='$$';mode=2;continue}k[i]=3;i++;close='$';mode=2;continue}
    k[i]=1;i++}
  return{k,docStart}}
function mathRegions(src,k){const out=[];let i=0;while(i<src.length){if(k[i]==2){const s=i;while(i<src.length&&k[i]==2)i++;out.push([s,i])}else i++}return out}
const lineAt=(src,i)=>src.slice(0,i).split('\n').length;
function wrapTarget(src,i){let j=i;const m=src.slice(i).match(/^\\[a-zA-Z]+\*?/);if(m){j=i+m[0].length;for(let g=0;g<3;g++){const a=rArg(src,j);if(!a)break;j=a[1]}}let s=i;while(s>0&&/[A-Za-z0-9)\]]/.test(src[s-1])&&src[s-1]!=='\n')s--;return[s,j]}
function lintRules(src,add,defined){const {k}=texRegions(src);
  const re=/\\([a-zA-Z]+)\*?|(?<!\\)[\^_]/g;let m;
  while((m=re.exec(src))){const i=m.index;if(k[i]!==1)continue;const ln=lineAt(src,i);
    if(m[1]){const w=m[1];if(defined.has(w))continue;
      if(MATHONLY.has(w)&&!TEXTKNOWN.has(w)){const [s,e]=wrapTarget(src,i);const tok=src.slice(s,e);add(ln,`\\${w} only works in math. Put it between $ and $.`,'error',tok.includes('\n')?null:{from:tok,to:'$'+tok+'$'});continue}
      if(!TEXTKNOWN.has(w)&&!KNOWNSET.has(w)){let best=null,bd=3;for(const kc of TEXTKNOWN){if(kc.length<3)continue;const d=lev(w,kc);if(d<bd){bd=d;best=kc}}add(ln,`Citenest doesn’t know \\${w}, so it won’t show up in your paper.${best&&bd<=(w.length>5?2:1)?` Did you mean \\${best}?`:''}`,'error',best&&bd<=(w.length>5?2:1)?{from:'\\'+w,to:'\\'+best}:null)}}
    else{let s=i,e=i+1;const a=rArg(src,e);if(a)e=a[1];else if(/[A-Za-z0-9+\-]/.test(src[e]||''))e++;while(s>0&&/[A-Za-z0-9)\]]/.test(src[s-1]))s--;const tok=src.slice(s,e);add(ln,`${m[0]=='^'?'^ (superscript)':'_ (subscript)'} only works in math. Put it between $ and $.`,'error',tok.includes('\n')?null:{from:tok,to:'$'+tok+'$'})}}
  if(window.katex){const macros={};defined.forEach(d=>macros['\\'+d]='{}');
    mathRegions(src,k).forEach(([s,e])=>{let tex=src.slice(s,e);if(!tex.trim())return;const env=src.slice(0,s).match(/\\begin\s*\{([a-z]+)\*?\}\s*$/);if(env&&/align|eqnarray|flalign|alignat/.test(env[1]))tex='\\begin{aligned}'+tex+'\\end{aligned}';else if(env&&/gather/.test(env[1]))tex='\\begin{gathered}'+tex+'\\end{gathered}';else if(env&&/multline/.test(env[1]))tex='\\begin{gathered}'+tex+'\\end{gathered}';
      tex=tex.replace(/\\(label|tag)\s*\{[^}]*\}|\\(nonumber|notag)/g,'');
      try{katex.renderToString(tex,{throwOnError:true,strict:'ignore',macros:{...macros},trust:false})}catch(err){const msg=String(err.message||err).replace(/^KaTeX parse error:\s*/,'');const pos=err.position!=null?Math.min(e-1,s+err.position):s;const u=msg.match(/Undefined control sequence: (\\[a-zA-Z]+)/);
        add(lineAt(src,pos),u?`Math doesn’t know ${u[1]}. Check the spelling.`:'Math problem: '+msg.replace(/ at position \d+:.*$/,'').replace(/\.$/,'')+'.','error')}})}}
const HLC={v:null,k:null};
function hlTexLine(line,s,K,bset,bbad){const re=/(%.*$)|(\\(?:begin|end)\s*\{[^}]*\})|(\\[a-zA-Z@]+\*?|\\.)|([{}\[\]()])|(\$\$?)|(&|~)|([^\\%{}\[\]()$&~]+)/g;let m,o='';
  while((m=re.exec(line))){const i=s+m.index,tx=m[0],inm=K&&K[i]===2;let c='';
    if(m[1]&&(!K||K[i]===3||K[i]===0||K[i]===1))c='hc';else if(m[2])c='he';else if(m[3])c=inm?'hmc':'hk';else if(m[4]){c='hb';if(bset.has(i)){o+=`<span class="hb ${bbad?'bmx':'bm'}">${esc(tx)}</span>`;continue}}else if(m[5])c='hd';else if(m[6])c='hs';else c=inm?'hm':'';
    if(m[1]&&K&&K[i]===2)c='hm';o+=c?`<span class="${c}">${esc(tx)}</span>`:esc(tx)}return o}
let LINT=[],LINTT=null;
const lnOn=()=>!S.ui||S.ui.lnum!==false,lintOn=()=>!S.ui||S.ui.lint!==false;
function bracketPair(v,p){const O='{[(',C='}])';let i=-1;if(O.includes(v[p])||C.includes(v[p]))i=p;else if(p>0&&(O.includes(v[p-1])||C.includes(v[p-1])))i=p-1;if(i<0||v[i-1]=='\\')return null;
  const ch=v[i],open=O.includes(ch),mate=open?C[O.indexOf(ch)]:O[C.indexOf(ch)];let d=0;
  if(open){for(let k=i;k<v.length&&k<i+20000;k++){if(v[k-1]=='\\')continue;if(v[k]==ch)d++;else if(v[k]==mate){d--;if(!d)return[i,k]}}}else{for(let k=i;k>=0&&k>i-20000;k--){if(v[k-1]=='\\')continue;if(v[k]==ch)d++;else if(v[k]==mate){d--;if(!d)return[k,i]}}}return[i,-1]}
function codeDeco(){const ta=$('#codeed'),bk=$('#cback'),gu=$('#cgut');if(!ta||!bk)return;
  ta.style.height='auto';ta.style.height=Math.max(640,ta.scrollHeight+2)+'px';
  const v=ta.value,p=ta.selectionStart,focus=document.activeElement===ta,cur=focus?v.slice(0,p).split('\n').length:-1;
  const bp=focus&&ta.selectionStart===ta.selectionEnd?bracketPair(v,p):null;
  const errs={};if(lintOn())LINT.forEach(e=>{if(!errs[e.line]||e.sev=='error')errs[e.line]=e.sev});
  if(HLC.v!==v){HLC.v=v;try{HLC.k=texRegions(v).k}catch(_){HLC.k=null}}const K=HLC.k;const bset=new Set(bp?[bp[0],bp[1]]:[]);const bbad=bp&&bp[1]<0;
  let off=0,h='';v.split('\n').forEach((line,i)=>{const n=i+1,s=off;off+=line.length+1;const t=hlTexLine(line,s,K,bset,bbad);
    h+=`<div class="ln${errs[n]?' e-'+errs[n]:''}${n==cur?' cur':''}">${t||' '}</div>`});
  bk.innerHTML=h;
  if(gu){if(!lnOn()){gu.innerHTML='';return}const ls=bk.children;let g='';for(let i=0;i<ls.length;i++)g+=`<div style="height:${ls[i].offsetHeight}px" class="${errs[i+1]?'g-'+errs[i+1]:''}${i+1==cur?' gcur':''}">${i+1}</div>`;gu.innerHTML=g}}
function runLint(now){clearTimeout(LINTT);const go=()=>{const ta=$('#codeed');if(!ta)return;LINT=lintOn()?lintTex(ta.value):[];codeDeco();paintProblems()};if(now)go();else LINTT=setTimeout(go,350)}
function paintProblems(){const b=$('#cprob'),st=$('#mathst');if(!b)return;if(!lintOn()){b.innerHTML='';return}const ne=LINT.filter(x=>x.sev=='error').length,nw=LINT.length-ne;
  b.innerHTML=LINT.length?`<details class="cpd" ${LINT.length<=6?'open':''}><summary>${ne?`<b class="pe">● ${ne} error${ne>1?'s':''}</b>`:''}${nw?`<b class="pw">● ${nw} warning${nw>1?'s':''}</b>`:''}<span class="mute">click one to jump to it</span></summary>${LINT.map(x=>`<div class="cpi ${x.sev}"><button class="cpl" data-act="cjump" data-l="${x.line}"><span class="cpn">Line ${x.line}</span>${esc(x.msg)}</button>${x.fix?`<button class="chip" data-act="cfix" data-l="${x.line}" data-from="${esc(x.fix.from)}" data-to="${esc(x.fix.to)}">Fix</button>`:''}</div>`).join('')}</details>`:`<p class="cpok">✓ No problems found</p>`}
function jumpLine(n){const ta=$('#codeed');if(!ta)return;const L=ta.value.split('\n');let o=0;for(let i=0;i<n-1&&i<L.length;i++)o+=L[i].length+1;ta.focus({preventScroll:true});ta.setSelectionRange(o,o+(L[n-1]||'').length);codeDeco();const d=$('#cback').children[n-1];if(d){const r=d.getBoundingClientRect();window.scrollBy({top:r.top-innerHeight/2,behavior:'smooth'});d.classList.add('flash');setTimeout(()=>d.classList.remove('flash'),1200)}}
/* ---------- polish suggestions ---------- */
const POLISH=[[/\bin order to\b/gi,'to','Shorter and clearer.'],[/\bdue to the fact that\b/gi,'because','Shorter and clearer.'],[/\bat this point in time\b/gi,'now','Shorter and clearer.'],[/\bin the event that\b/gi,'if','Shorter and clearer.'],
[/\bhas the ability to\b/gi,'can','Shorter and clearer.'],[/\beach and every\b/gi,'each','Shorter and clearer.'],[/\bthe reason why\b/gi,'the reason','“Why” is extra here.'],[/\bit is important to note that\s+/gi,'','Get straight to the point.'],
[/\bin today'?s society\b/gi,'today','Overused phrase.'],[/\ba lot of\b/gi,'many','More precise and formal.'],[/\blots of\b/gi,'many','More precise and formal.'],[/\bvery good\b/gi,'excellent','A stronger word.'],[/\bvery bad\b/gi,'terrible','A stronger word.'],
[/\bvery big\b/gi,'enormous','A stronger word.'],[/\bvery small\b/gi,'tiny','A stronger word.'],[/\bvery important\b/gi,'crucial','A stronger word.'],[/\bvery hard\b/gi,'challenging','A stronger word.'],[/\bvery fast\b/gi,'rapid','A stronger word.'],
[/\bvery happy\b/gi,'thrilled','A stronger word.'],[/\bvery sad\b/gi,'heartbroken','A stronger word.'],[/\bvery tired\b/gi,'exhausted','A stronger word.'],[/\bvery clear\b/gi,'obvious','A stronger word.'],[/\bvery different\b/gi,'distinct','A stronger word.'],
[/\b(really|basically|actually|literally|totally)\s+/gi,'','Filler word. Cutting it makes the sentence stronger.'],[/\b(I think|I believe|I feel|In my opinion,?)\s+/g,'','Academic writing states the claim directly.'],
[/\bgonna\b/gi,'going to','Too casual for a paper.'],[/\bwanna\b/gi,'want to','Too casual for a paper.'],[/\bkinda\b/gi,'somewhat','Too casual for a paper.'],[/\bsorta\b/gi,'somewhat','Too casual for a paper.'],
[/\bdon't\b/gi,'do not','Formal papers avoid contractions.'],[/\bdoesn't\b/gi,'does not','Formal papers avoid contractions.'],[/\bdidn't\b/gi,'did not','Formal papers avoid contractions.'],[/\bcan't\b/gi,'cannot','Formal papers avoid contractions.'],
[/\bwon't\b/gi,'will not','Formal papers avoid contractions.'],[/\bisn't\b/gi,'is not','Formal papers avoid contractions.'],[/\baren't\b/gi,'are not','Formal papers avoid contractions.'],[/\bwasn't\b/gi,'was not','Formal papers avoid contractions.'],
[/\bit's\b/gi,'it is','Formal papers avoid contractions.'],[/\bthey're\b/gi,'they are','Formal papers avoid contractions.'],[/\bshouldn't\b/gi,'should not','Formal papers avoid contractions.'],[/\bcouldn't\b/gi,'could not','Formal papers avoid contractions.'],[/\bwouldn't\b/gi,'would not','Formal papers avoid contractions.'],
[/\b(stuff|things?)\b/gi,null,'Vague word. Name the actual thing.'],[/\b(is|are|was|were|been|being)\s+([a-z]+ed)\s+by\b/gi,null,'Passive voice. Try “[who] [did it]” instead.'],[/\b(good|bad|nice)\b/gi,null,'Vague word. Try something more specific.']];
function polishCheck(){const t=plainText(),out=[],seen=new Set();
  for(const [re,fix,msg] of POLISH){for(const m of t.matchAll(re)){const ex=m[0];const k=ex.toLowerCase()+'|'+msg;if(seen.has(k))continue;seen.add(k);
      let f=fix,e2=ex;if(f&&ex[0]!==ex[0].toLowerCase())f=f[0].toUpperCase()+f.slice(1);
      const before=t.slice(Math.max(0,m.index-3),m.index);
      if(f===''&&(m.index===0||/[.!?]\s+$|\n\s*$/.test(t.slice(Math.max(0,m.index-4),m.index)))){const w=(t.slice(m.index+ex.length).match(/^\S+/)||[''])[0];if(w){e2=ex+w;f=w[0].toUpperCase()+w.slice(1)}}
      if(f&&/^[aeiou]/i.test(f)&&/\ba $/i.test(before)){e2=before.slice(-2)+e2;f=(before.slice(-2,-1)=='A'?'An ':'an ')+f}
      out.push({type:fix==null?'Clarity':/contraction|casual/i.test(msg)?'Tone':'Polish',ex:e2,fix:f,msg})}}
  return out}
let suggT;function schedSugg(){clearTimeout(suggT);if(S.ui&&S.ui.livesugg===false)return;suggT=setTimeout(()=>{if(DR&&DR.kind=='sugg'){const d=$('#drawer');const st=d?d.scrollTop:0;renderDrawer();const d2=$('#drawer');if(d2)d2.scrollTop=st}},700)}
function doReplace(o,n,s){let ok=false;
  if(s&&s.text.trim()===o){if(s.range&&P.mode=='docs'){const ed=$('#ed');if(ed&&ed.contains(s.range.startContainer)){s.range.deleteContents();s.range.insertNode(document.createTextNode(n));syncEd();ok=true}}
    else if(s.ta!=null){if(s.ta==='md'&&P.mode=='md'&&P.md.slice(s.s,s.e).trim()===o){P.md=P.md.slice(0,s.s)+n+P.md.slice(s.e);ok=true}else if(s.ta==='code'&&P.mode=='code'&&P.code.slice(s.s,s.e).trim()===o){P.code=P.code.slice(0,s.s)+n+P.code.slice(s.e);ok=true}
      else if(typeof s.ta=='number'&&P.mode=='boxes'&&P.boxes[s.ta]&&P.boxes[s.ta].v.slice(s.s,s.e).trim()===o){const b=P.boxes[s.ta];b.v=b.v.slice(0,s.s)+n+b.v.slice(s.e);ok=true}}}
  if(!ok)ok=replaceFirst(o,n);if(ok){touch();SEL=null}return ok}
function caretSentence(){const a=document.activeElement;let v=null,p=0;if(a&&a.tagName=='TEXTAREA'&&(a.id=='codeed'||a.id=='mded'||a.dataset.bv!=null)){v=a.value;p=a.selectionStart}
  else{const s=getSelection();if(s.rangeCount&&$('#ed')&&$('#ed').contains(s.anchorNode)&&s.anchorNode.nodeType==3){v=s.anchorNode.data;p=s.anchorOffset}}
  if(v==null)return'';let st=p,en=p;while(st>0&&!/[.!?\n]/.test(v[st-1]))st--;while(en<v.length&&!/[.!?\n]/.test(v[en]))en++;if(en<v.length&&/[.!?]/.test(v[en]))en++;return v.slice(st,en).trim()}

/* ---------- citation auto-fill ---------- */
const crossToSrc=x=>{const dp=x.issued&&x.issued['date-parts']&&x.issued['date-parts'][0];const t=x.type||'';const book=/book/.test(t)&&!/chapter/.test(t);
  return{type:book?'book':'journal',authors:(x.author||[]).slice(0,3).map(a=>((a.given?a.given+' ':'')+(a.family||a.name||'')).trim()).join('\n'),title:String((x.title||[''])[0]||'').replace(/<[^>]+>/g,''),
    container:book?'':String((x['container-title']||[''])[0]||''),publisher:book?(x.publisher||''):'',year:dp&&dp[0]?String(dp[0]):'',vol:x.volume||'',no:x.issue||'',pages:x.page||'',url:x.DOI?'https://doi.org/'+x.DOI:''}};
const cleanAuthor=a=>String(a||'').replace(/^by\s+/i,'').split(/\s*(?:,|\band\b|&)\s*/).map(s=>s.trim()).filter(s=>s&&s.split(/\s+/).length<=4&&!/\d|http|staff|team|editor/i.test(s)).slice(0,3).join('\n');
function guessFromUrl(u){let t=host(u);try{const pth=new URL(u).pathname.split('/').filter(Boolean).pop();if(pth)t=decodeURIComponent(pth).replace(/[-_]+/g,' ').replace(/\.\w+$/,'').replace(/^\w/,c=>c.toUpperCase())}catch(_){}return{type:'website',title:t,container:host(u),url:u,accessed:today()}}
async function lookupSource(q){q=String(q||'').trim();let m;if(!q)throw new Error('Paste a link, DOI, ISBN or title');
  if((m=q.match(/10\.\d{4,9}\/[^\s"<>]+/))){const doi=m[0].replace(/[.,;)\]]+$/,'');const j=await getJSON('https://api.crossref.org/works/'+encodeURIComponent(doi));return crossToSrc(j.message)}
  const isbn=q.replace(/^isbn[:\s]*/i,'').replace(/[-\s]/g,'');
  if(/^(97[89])?\d{9}[\dXx]$/.test(isbn)){const j=await getJSON('https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=ISBN:'+isbn);const d=j['ISBN:'+isbn];if(!d)throw new Error('No book found for that ISBN');
    return{type:'book',authors:(d.authors||[]).slice(0,3).map(a=>a.name).join('\n'),title:d.title+(d.subtitle?': '+d.subtitle:''),publisher:((d.publishers||[])[0]||{}).name||'',year:((d.publish_date||'').match(/\d{4}/)||[''])[0]}}
  if(/^https?:\/\/|^www\.|^[\w-]+(\.[\w-]+)+\//i.test(q)){const u=/^https?:/i.test(q)?q:'https://'+q;
    try{const j=await getJSON('https://api.microlink.io/?url='+encodeURIComponent(u));const d=j.data||{};if(j.status!=='success')throw 0;
      return{type:'website',authors:cleanAuthor(d.author),title:(d.title||'').trim()||guessFromUrl(u).title,container:(d.publisher||'').trim()||host(u),year:((d.date||'').match(/\d{4}/)||[''])[0],url:u,accessed:today()}}
    catch(e){const g=guessFromUrl(u);g._partial=true;return g}}
  const j=await getJSON('https://api.crossref.org/works?rows=1&select=title,author,container-title,issued,volume,issue,page,DOI,type,publisher&query.bibliographic='+encodeURIComponent(q));const x=(j.message.items||[])[0];if(!x)throw new Error('Nothing found. Try the link or DOI instead.');return crossToSrc(x)}
/* ---------- version history ---------- */
const snapOf=p=>({t:Date.now(),mode:p.mode,title:p.title,head:{...p.head},docs:p.docs,code:p.code,boxes:p.boxes.map(b=>({...b}))});
const snapKey=p=>p.mode+'|'+p.title+'|'+(p.mode=='docs'?p.docs:p.mode=='code'?p.code:p.boxes.map(b=>b.k+':'+b.v).join('\u0001'));
function maybeSnap(force){if(!P)return;const h=P.history=P.history||[];const last=h[0];if(!force&&last&&Date.now()-last.t<3*60*1000)return;const k=snapKey(P);if(last&&last.key===k)return;if(!plainText().trim()&&!force)return;const s=snapOf(P);s.key=k;h.unshift(s);
  while(h.length>30||(h.length>3&&JSON.stringify(h).length>1500000)){let k=h.length-1;while(k>0&&h[k].name)k--;if(k<=0)k=h.length-1;h.splice(k,1)}}
/* ---------- edit history viewer ---------- */
let HV={i:-1,cmp:'prev',show:true,pid:null};
const verText=(p,i)=>i<0?plainText(p):plainText({...p,...p.history[i]});
const paras=t=>String(t||'').split(/\n+/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
function lcsOps(a,b,eq){const n=a.length,m=b.length;if(n*m>2500000)return[...a.map(x=>['-',x]),...b.map(x=>['+',x])];
  const W=m+1,L=new Uint32Array((n+1)*W);for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i*W+j]=eq(a[i],b[j])?L[(i+1)*W+j+1]+1:Math.max(L[(i+1)*W+j],L[i*W+j+1]);
  const o=[];let i=0,j=0;while(i<n&&j<m){if(eq(a[i],b[j])){o.push(['=',a[i],b[j]]);i++;j++}else if(L[(i+1)*W+j]>=L[i*W+j+1])o.push(['-',a[i++]]);else o.push(['+',b[j++]])}
  while(i<n)o.push(['-',a[i++]]);while(j<m)o.push(['+',b[j++]]);return o}
function wordDiff(a,b){const A=a.split(/(\s+)/).filter(Boolean),B=b.split(/(\s+)/).filter(Boolean);let add=0,del=0,h='';
  lcsOps(A,B,(x,y)=>x===y).forEach(([k,x])=>{const w=/\S/.test(x);if(k=='=')h+=esc(x);else if(k=='+'){h+=w?`<ins>${esc(x)}</ins>`:esc(x);if(w)add++}else{if(w){h+=`<del>${esc(x)}</del>`;del++}}});
  return{h:h.replace(/<\/ins>(\s*)<ins>/g,'$1').replace(/<\/del>(\s*)<del>/g,'$1'),add,del}}
function textDiff(oldT,newT){const a=paras(oldT),b=paras(newT),ops=lcsOps(a,b,(x,y)=>x===y);let add=0,del=0,out=[],k=0;
  while(k<ops.length){if(ops[k][0]=='='){out.push(`<p>${esc(ops[k][1])}</p>`);k++;continue}
    const D=[],I=[];while(k<ops.length&&ops[k][0]!='='){(ops[k][0]=='-'?D:I).push(ops[k][1]);k++}
    const n=Math.max(D.length,I.length);for(let q=0;q<n;q++){if(D[q]!=null&&I[q]!=null){const w=wordDiff(D[q],I[q]);add+=w.add;del+=w.del;out.push(`<p class="chg">${w.h}</p>`)}else if(I[q]!=null){add+=wcount(I[q]);out.push(`<p class="add"><ins>${esc(I[q])}</ins></p>`)}else{del+=wcount(D[q]);out.push(`<p class="rem"><del>${esc(D[q])}</del></p>`)}}}
  return{html:out.join(''),add,del}}
const vWhen=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
function vDay(t){const d=new Date(t),n=new Date();const k=x=>x.toDateString();if(k(d)==k(n))return'Today';const y=new Date(n);y.setDate(n.getDate()-1);if(k(d)==k(y))return'Yesterday';return d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric',...(d.getFullYear()!=n.getFullYear()?{year:'numeric'}:{})})}
function renderHistory(){const p=P,h=p.history||[];if(HV.pid!==p.id)HV={i:-1,cmp:'prev',show:true,pid:p.id};if(HV.i<0)HV.naming=false;if(HV.i>=h.length)HV.i=-1;
  const sum=i=>{const older=i+1<h.length?verText(p,i+1):'';const d=textDiff(older,verText(p,i));return d};
  let lastDay='',items=`<button class="vi${HV.i<0?' on':''}" data-act="hvsel" data-i="-1"><b>Current draft</b><span>${MODEN[p.mode]} · ${wcount(plainText(p)).toLocaleString()} words</span></button>`;
  h.forEach((s,i)=>{const day=vDay(s.t);if(day!==lastDay){items+=`<p class="vday">${day}</p>`;lastDay=day}const d=sum(i);
    items+=`<button class="vi${HV.i===i?' on':''}" data-act="hvsel" data-i="${i}"><b>${s.name?esc(s.name):vWhen(s.t)}</b><span>${s.name?vWhen(s.t)+' · ':''}${i==h.length-1?'first saved version':`${d.add?`<em class="va">+${d.add}</em> `:''}${d.del?`<em class="vd">−${d.del}</em> `:''}${!d.add&&!d.del?'no text changes':'words'}`}</span></button>`});
  const i=HV.i,cur=verText(p,i),baseIdx=HV.cmp=='current'?-1:i+1,base=HV.cmp=='current'?plainText(p):(baseIdx<h.length?verText(p,baseIdx):''),s=i<0?null:h[i];
  const d=HV.show&&!(HV.cmp=='current'&&i<0)?(HV.cmp=='current'?textDiff(cur,base):textDiff(base,cur)):null;
  const title=i<0?'Current draft':(s.name||new Date(s.t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}));
  const body=d?d.html:paras(cur).map(x=>`<p>${esc(x)}</p>`).join('');
  $('#main').innerHTML=`<p class="tag">every draft, saved</p><div class="vh"><h1>Version history</h1><p class="mute" style="margin:0">A snapshot saves every few minutes while you write. Click one to see exactly what changed.</p></div>
<div class="hv"><aside class="hvl"><button class="ghost sm" data-act="snapnow" style="width:100%;margin-bottom:8px">Save a version now</button>${items}${h.length?'':'<p class="mute" style="font-size:13px;margin:10px 4px">No older versions yet. They show up as you write.</p>'}</aside>
<section class="hvr"><div class="hvbar"><div><h2>${esc(title)}</h2><span class="mute" style="font-size:13px">${i<0?MODEN[p.mode]:MODEN[s.mode]+' · '+ago(s.t)} · ${wcount(cur).toLocaleString()} words${d&&(d.add||d.del)?` · <em class="va">+${d.add}</em> <em class="vd">−${d.del}</em>`:''}</span></div>
${HV.naming&&s?`<form class="row" data-act="hvnsave" onsubmit="return false"><input id="hvn" value="${esc(s.name||'')}" placeholder="Like “Draft 1” or “Before peer edit”" maxlength="60" style="width:260px"><button class="btn sm" data-act="hvnsave">Save name</button><button type="button" class="ghost sm" data-act="hvncancel">Cancel</button></form>`:`<div class="row">${i>=0?`<button class="btn sm" data-act="snaprestore" data-i="${i}">Restore this version</button><button class="ghost sm" data-act="hvname">${s.name?'Rename':'Name this version'}</button>`:''}<button class="ghost sm" data-act="hvcopy">Copy text</button></div>`}</div>
<div class="hvopts"><label class="row" style="gap:7px;margin:0;font-weight:600;color:var(--ink)"><input type="checkbox" id="hvshow" ${HV.show?'checked':''} style="width:auto"> Show changes</label>${HV.show?`<select id="hvcmp" aria-label="Compare with" style="width:auto;padding:5px 8px;font-size:13px"><option value="prev" ${HV.cmp=='prev'?'selected':''}>compared with the version before</option>${i>=0?`<option value="current" ${HV.cmp=='current'?'selected':''}>compared with your current draft</option>`:''}</select>${d?`<span class="mute" style="font-size:12.5px"><ins>added</ins> <del>removed</del></span>`:''}`:''}</div>
<article class="hvdoc">${body||'<p class="mute">This version is empty.</p>'}</article></section></div>`}
/* ---------- sharing ---------- */
const shareUrl=id=>location.origin+location.pathname+'#view/'+id;
const noSetup=m=>/relation|schema|does not exist|column/i.test(m||'');
async function shareNow(opt={}){if(!sb){toast('Sharing needs accounts to be set up');return null}if(!USER||!USER.id){AUTH={mode:'signup',step:'email',email:''};renderAuth();return null}
  const id=P.shareId||crypto.randomUUID();const html=styledPaper();const data={...P,history:[],shareId:null};const row={id,owner:USER.id,owner_email:USER.email,title:pname(P),html,data,updated_at:new Date().toISOString()};if(opt.pub!=null)row.link_public=opt.pub;else if(!P.shareId)row.link_public=false;
  const {error}=await sb.from('shared_papers').upsert(row);
  if(error){const m=noSetup(error.message)?'Run the new setup.sql in Supabase first (SQL Editor → Run).':error.message;if(SHM){SHM.err=m;paintShare()}else toast(m);return null}if(P.shareId!==id){P.shareId=id;touch()}return shareUrl(id)}
let SHARET=null;
function schedShareSync(){if(!P||!P.shareId||!sb||!USER)return;const p=P;clearTimeout(SHARET);SHARET=setTimeout(async()=>{if(P!==p||!p.shareId)return;try{await sb.from('shared_papers').update({title:pname(p),html:styledPaper(),data:{...p,history:[],shareId:null},updated_at:new Date().toISOString()}).eq('id',p.shareId)}catch(_){}},6000)}
let SHM=null;
async function shareModal(){if(!sb){toast('Sharing needs accounts to be set up');return}
  if(!USER||!USER.id){toast('Log in to share your paper');AUTH={mode:'login',step:'email',email:''};renderAuth();return}
  SHM={people:null,err:'',note:'',busy:false,pub:false};paintShare();$('#modal').hidden=false;await loadSharePeople();const i=$('#shemail');if(i)i.focus()}
async function loadSharePeople(){if(!SHM)return;if(!P.shareId){SHM.people=[];SHM.pub=false;return paintShare()}
  const [a,b]=await Promise.all([sb.from('paper_invites').select('to_email,created_at').eq('paper_id',P.shareId).order('created_at'),sb.from('shared_papers').select('link_public').eq('id',P.shareId).maybeSingle()]);
  if(a.error&&noSetup(a.error.message))SHM.err='Run the new setup.sql in Supabase to turn on email sharing.';SHM.people=a.data||[];SHM.pub=!!(b.data&&b.data.link_public!==false);if(!b.data&&!b.error)P.shareId=null;paintShare()}
const mailto=(e,url)=>`mailto:${encodeURIComponent(e)}?subject=${encodeURIComponent((USER&&USER.email||'Someone')+' shared “'+(pname(P))+'” with you')}&body=${encodeURIComponent(`Hi! I shared my paper “${pname(P)}” with you on Citenest.\n\nOpen it here: ${url}\n\nLog in or sign up with this email address (${e}) and it’ll be in your account under “Shared with you”.`)}`;
function paintShare(){if(!SHM)return;const url=P.shareId?shareUrl(P.shareId):'';
  $('#mbox').innerHTML=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2 style="font-size:24px;margin:0">Share “${esc(pname(P))}”</h2><button class="x" data-act="closem" aria-label="Close">×</button></div>
<label for="shemail">Invite people by email</label><div class="row" style="flex-wrap:nowrap"><input id="shemail" type="email" multiple placeholder="friend@school.edu, teacher@school.edu" autocomplete="off"><button class="btn sm" data-act="shinvite" ${SHM.busy?'disabled':''}>${SHM.busy?'Sharing…':'Share'}</button></div>
<p class="mute" style="font-size:12.5px;margin:6px 0 0">It shows up in their account under “Shared with you.” No account yet? They can sign up with that email and it’ll be waiting.</p>
${SHM.err?`<p class="err">${esc(SHM.err)}</p>`:''}${SHM.note?`<p style="color:var(--ok);font-size:13.5px;margin:10px 0 0">${SHM.note}</p>`:''}
<h4 style="margin:18px 0 6px">People with access</h4><div class="shp"><div class="shrow"><span class="av">${esc((USER.email||'?')[0].toUpperCase())}</span><span class="em">${esc(USER.email)} <span class="mute">(you)</span></span><span class="mute" style="font-size:12.5px">Owner</span></div>
${SHM.people==null?'<p class="mute" style="font-size:13px;margin:6px 0">Loading…</p>':SHM.people.map(x=>`<div class="shrow"><span class="av">${esc(x.to_email[0].toUpperCase())}</span><span class="em">${esc(x.to_email)}</span><a class="ghost sm" href="${esc(mailto(x.to_email,url))}" target="_blank" rel="noopener">Email link</a><button class="x" data-act="shremove" data-e="${esc(x.to_email)}" aria-label="Remove ${esc(x.to_email)}" title="Remove access">×</button></div>`).join('')}</div>
<div class="shlink"><label class="row" style="gap:8px;margin:0;font-weight:600;color:var(--ink)"><input type="checkbox" id="shpub" ${SHM.pub?'checked':''} style="width:auto"> Anyone with the link can view</label>
${url&&SHM.pub?`<div class="row" style="margin-top:8px;flex-wrap:nowrap"><input readonly value="${esc(url)}" onclick="this.select()"><button class="ghost sm" data-act="sharecopy">Copy link</button></div>`:`<p class="mute" style="font-size:12.5px;margin:6px 0 0">${url?'Only the people above can open it.':'Turn this on to get a link anyone can open.'}</p>`}</div>
<p class="mute" style="font-size:12.5px;margin:14px 0 0">They always see your latest version. They can read it, print it, or make their own copy to edit.</p>
${P.shareId?'<button class="linkb" data-act="unshare" style="color:var(--bad);margin-top:12px">Stop sharing with everyone</button>':''}`}
async function renderView(id){root.innerHTML=`<div class="home"><header><a class="logo" href="#">citenest<i>.</i></a><span class="acct row"></span></header><p class="mute">Loading shared paper…</p></div>`;paintAcct();
  for(let k=0;k<40&&!sb&&SUPABASE_URL;k++)await new Promise(r=>setTimeout(r,150));
  if(!sb){root.querySelector('.mute').textContent='Shared papers can’t load right now.';return}
  for(let k=0;k<15&&!USER&&localStorage.getItem('sb-'+SUPABASE_URL.split('//')[1].split('.')[0]+'-auth-token');k++)await new Promise(r=>setTimeout(r,150));
  const {data,error}=await sb.from('shared_papers').select('title,html,data,updated_at,owner_email').eq('id',id).maybeSingle();
  if(error||!data){try{localStorage.setItem('cn.after','view/'+id)}catch(_){}
    root.querySelector('.home').insertAdjacentHTML('beforeend','');root.querySelector('.mute').outerHTML=USER?`<div class="card" style="max-width:520px;margin-top:30px"><h2 style="font-size:26px">Can’t open this paper</h2><p class="mute">It wasn’t shared with <b style="color:var(--ink)">${esc(USER.email)}</b>, or the owner stopped sharing it. Ask them to share it with this email.</p><a class="ghost sm" href="#">Go to my papers</a></div>`
      :`<div class="card" style="max-width:520px;margin-top:30px"><p class="tag">shared with you</p><h2 style="font-size:26px">Log in to open this paper</h2><p class="mute">It was shared privately. Log in, or sign up with the email address it was sent to, and it’ll open right here. It’ll also stay in your account under “Shared with you.”</p><div class="row"><button class="btn" data-act="auth" data-m="signup">Sign up</button><button class="ghost" data-act="auth" data-m="login">Log in</button></div></div>`;return}
  try{localStorage.removeItem('cn.after')}catch(_){}VIEWDATA=data;
  root.innerHTML=`<div class="home" style="max-width:900px"><header><a class="logo" href="#">citenest<i>.</i></a><span class="acct row"></span></header><p class="tag">shared with you${data.owner_email?' by '+esc(data.owner_email):''} · view only</p><h1 style="font-size:32px;margin:4px 0 12px">${esc(data.title)}</h1>
<div class="row" style="margin-bottom:16px"><button class="btn sm" data-act="viewcopy">Make a copy I can edit</button><button class="ghost sm" data-act="viewprint">Print / PDF</button><span class="mute" style="font-size:13px">Updated ${ago(new Date(data.updated_at).getTime())}</span></div>
<div class="prev" style="position:static;max-height:none"><div class="page" id="viewpage">${data.html}</div></div></div>`;paintAcct()}
let VIEWDATA=null;
async function loadSharedWithMe(){const w=$('#sharedw');if(!w||!sb||!USER||!USER.email)return;
  const {data,error}=await sb.from('paper_invites').select('paper_id,owner_email,created_at,shared_papers(title,updated_at)').eq('to_email',USER.email.toLowerCase()).order('created_at',{ascending:false});
  if(error||!data||!data.length||!$('#sharedw'))return;
  $('#sharedw').innerHTML=`<div class="row" style="justify-content:space-between;align-items:flex-end;margin-top:34px"><div><p class="tag">from friends and classmates</p><h2 style="font-size:28px;margin-top:4px">Shared with you</h2></div></div><div class="cards" style="margin-top:14px">${data.filter(x=>x.shared_papers).map(x=>`<a class="pcard" href="#view/${x.paper_id}"><div class="spine" style="background:var(--sky)"></div><h3>${esc(x.shared_papers.title||'Untitled paper')}</h3><span class="mute" style="font-size:13px">from ${esc(x.owner_email||'someone')}</span><span class="mute" style="font-size:12px;margin-top:auto">updated ${ago(new Date(x.shared_papers.updated_at).getTime())} · view only</span></a>`).join('')}</div>`}
function goAfter(){let a=null;try{a=localStorage.getItem('cn.after')}catch(_){}if(a){try{localStorage.removeItem('cn.after')}catch(_){}if(location.hash.slice(1)!==a)location.hash=a;else route()}}

/* ---------- PDF reader ---------- */
let PDFDOC=null,PDFNAME='',PDFLIB=null;
function loadPdfLib(){if(PDFLIB)return Promise.resolve(PDFLIB);return new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';PDFLIB=window.pdfjsLib;res(PDFLIB)};s.onerror=()=>rej(new Error('The PDF reader couldn’t load'));document.head.appendChild(s)})}
function renderReader(){const p=P;$('#main').innerHTML=`<p class="tag">the reading desk</p><div class="vh"><h1>PDF reader</h1><p class="mute" style="margin:0">Open a source PDF, highlight a passage, and save it as a quote with the page number.</p></div>
<div class="row" style="margin-bottom:12px"><button class="btn sm" data-act="pdfopen">Open a PDF</button><label for="pdfsrc" style="margin:0">Quotes go to</label><select id="pdfsrc" style="width:auto;max-width:280px"><option value="__new">A new source for this PDF</option>${p.sources.map((s,i)=>`<option value="${s.id}" ${s.id===p.pdfSrc?'selected':''}>${i+1}. ${esc(shortT(s))}</option>`).join('')}</select><span class="mute" style="font-size:13px" id="pdfname">${PDFDOC?esc(PDFNAME):''}</span></div>
<input type="file" id="pdfpick" accept="application/pdf" hidden><div id="pdfview" class="pdfview">${PDFDOC?'':'<div class="empty">No PDF open. Your PDF stays on this device and isn’t uploaded anywhere.</div>'}</div><button class="btn sm pdfsave" id="pdfsave" hidden data-act="pdfquote">Save as quote</button>`;if(PDFDOC)drawPdf()}
async function drawPdf(){const v=$('#pdfview');if(!v||!PDFDOC)return;v.innerHTML='';const w=Math.min(v.clientWidth||800,900);
  for(let n=1;n<=PDFDOC.numPages;n++){const page=await PDFDOC.getPage(n);const vp0=page.getViewport({scale:1});const vp=page.getViewport({scale:w/vp0.width});
    const box=document.createElement('div');box.className='pdfpage';box.dataset.p=n;box.style.width=vp.width+'px';box.style.height=vp.height+'px';box.style.setProperty('--scale-factor',vp.scale);
    const c=document.createElement('canvas');const dpr=window.devicePixelRatio||1;c.width=vp.width*dpr;c.height=vp.height*dpr;c.style.width=vp.width+'px';c.style.height=vp.height+'px';box.appendChild(c);
    const tl=document.createElement('div');tl.className='textLayer';box.appendChild(tl);const lab=document.createElement('div');lab.className='pdfpn';lab.textContent='Page '+n;box.appendChild(lab);v.appendChild(box);
    await page.render({canvasContext:c.getContext('2d'),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null}).promise;
    const tc=await page.getTextContent();await PDFLIB.renderTextLayer({textContentSource:tc,container:tl,viewport:vp,textDivs:[]}).promise;if(!$('#pdfview'))return}}
function pdfSel(){const b=$('#pdfsave');if(!b)return;const s=getSelection();const t=s.toString().trim();const pg=s.anchorNode&&(s.anchorNode.nodeType==1?s.anchorNode:s.anchorNode.parentElement)?.closest?.('.pdfpage');
  if(!t||!pg){b.hidden=true;return}const r=s.getRangeAt(0).getBoundingClientRect();b.hidden=false;b.style.top=(r.bottom+window.scrollY+6)+'px';b.style.left=Math.max(8,r.left+window.scrollX)+'px';b.dataset.p=pg.dataset.p;b.dataset.text=t.replace(/\s+/g,' ')}
/* ---------- tour, legal pages, feedback ---------- */
const TOUR=[['Shelve your sources','Paste a link, DOI or ISBN and Citenest fills in the citation for you. Search books and articles in the Library.','#7fb6ee'],
 ['Write your way','Pick Docs style, LaTeX or Fill the boxes. It’s one draft, so switch any time. Your heading, spacing and works cited follow MLA, APA or Chicago. Open several papers at once in tabs.','#d9a441'],
 ['Check it and hand it in','Click Review to fix spelling and grammar, polish your wording and run an originality check. Then export to Google Docs, Word or PDF.','#a4442f']];
function tour(i=0){const [t,d,c]=TOUR[i];$('#mbox').innerHTML=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="logo" style="font-size:22px">citenest<i>.</i></span><button class="x" data-act="tourend" aria-label="Close">×</button></div>
<div style="width:46px;height:46px;border-radius:${i==1?'50%':'8px'};background:${c};margin:18px 0 12px;${i==2?'clip-path:polygon(50% 0,100% 100%,0 100%);border-radius:0':''}"></div><p class="tag" style="margin:0">step ${i+1} of 3</p><h2 style="font-size:26px;margin:4px 0 8px">${t}</h2><p class="mute" style="margin:0">${d}</p>
<div class="row" style="margin-top:20px;justify-content:space-between"><button class="ghost sm" data-act="tourend">Skip</button><div class="row">${i?`<button class="ghost sm" data-act="tourgo" data-i="${i-1}">Back</button>`:''}<button class="btn sm" data-act="${i<2?'tourgo':'tourend'}" data-i="${i+1}">${i<2?'Next':'Start writing'}</button></div></div>`;$('#modal').hidden=false}
const CONTACT='[your email]';
const LEGAL={privacy:['Privacy Policy',`<p>Citenest is a student project made by Smera Minajagi. This page explains, in plain words, what happens to your information. Last updated December 2026.</p>
<h2>What we collect</h2><ul><li><b>Your email</b>, if you make an account, so you can log in.</li><li><b>Your work</b>: papers, sources, quotes, images and settings. If you’re logged in it’s saved to your account so it shows up on your other devices. If not, it stays in this browser only.</li><li><b>Feedback</b> you choose to send us.</li></ul>
<h2>What we don’t do</h2><ul><li>We don’t sell your information or show ads.</li><li>We don’t read your papers, except when you share a link or send feedback that includes them.</li></ul>
<h2>Services Citenest uses</h2><ul><li><b>Supabase</b> stores accounts and saved papers.</li><li><b>Open Library, Crossref, Google Books and Microlink</b> receive the words, links, DOIs or ISBNs you search for, so they can send back results.</li><li><b>Anthropic (Claude)</b> receives the text you send to AI features (Improve wording, Rephrase, AI checks) to process it.</li><li><b>GitHub Pages</b> hosts the website.</li></ul>
<h2>Shared links</h2><p>If you share a paper, anyone with the link can read it until you stop sharing it from the Export page.</p>
<h2>Age</h2><p>Citenest is for people 13 and older. If you’re under 13, please don’t make an account.</p>
<h2>Deleting your data</h2><p>You can delete papers anytime. Logged in? The button below deletes everything saved to your account. To delete the account itself, email ${CONTACT}.</p><p>${''}<button class="ghost sm" data-act="wipeme" style="color:var(--bad);border-color:#4a2c27">Delete all my saved data</button></p>
<h2>Questions</h2><p>Email ${CONTACT}.</p>`],
terms:['Terms of Use',`<p>By using Citenest you agree to these simple rules. Last updated December 2026.</p>
<h2>Your work is yours</h2><p>You own everything you write. You’re responsible for following your school’s rules on citations, AI use and academic honesty.</p>
<h2>Check before you hand it in</h2><ul><li>Citations, formatting and spelling suggestions are created automatically and can be wrong. Double-check them against your teacher’s instructions.</li><li>The originality check only compares your writing with published books and your own saved quotes. It can’t prove a paper is original.</li><li>AI-writing signals are hints, not proof that anyone used AI.</li><li>AI suggestions can be wrong. Read them before using them.</li></ul>
<h2>Be decent</h2><p>Don’t use Citenest to break the law, harass anyone, share someone else’s private information, or try to break the site.</p>
<h2>No guarantees</h2><p>Citenest is provided as is. Keep your own copies of important work (Export makes that easy). Features may change.</p>
<h2>Age</h2><p>You must be 13 or older to make an account.</p><h2>Contact</h2><p>Email ${CONTACT}.</p>`]};
function renderLegal(k){const [t,b]=LEGAL[k];root.innerHTML=`<div class="home" style="max-width:760px"><header><a class="logo" href="#">citenest<i>.</i></a><span class="acct row"></span></header><a class="back" href="#">← Home</a><h1 style="font-size:36px;margin:10px 0 14px">${t}</h1><div class="legal">${b}</div>${footHTML()}</div>`}
const footHTML=()=>`<footer class="foot"><span>citenest<i>.</i> · a quiet place to research</span><span class="sp"></span><a href="#privacy">Privacy</a><a href="#terms">Terms</a><a href="#" data-act="feedback">Send feedback</a><a href="#" data-act="tourgo" data-i="0">How it works</a><a href="#settings">Settings</a></footer>`;
function feedbackModal(){$('#mbox').innerHTML=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2 style="font-size:24px;margin:0">Send feedback</h2><button class="x" data-act="closem" aria-label="Close">×</button></div>
<p class="mute" style="margin:8px 0 0">What’s confusing, broken, or missing? Every message gets read.</p><label for="fbtext">Your feedback</label><textarea id="fbtext" rows="5"></textarea>
<label for="fbmail">Your email (optional, if you want a reply)</label><input id="fbmail" type="email" value="${esc(USER&&USER.email||'')}"><div class="row" style="margin-top:14px"><button class="btn" data-act="fbsend">Send</button></div><p class="err" id="fberr"></p>`;$('#modal').hidden=false;$('#fbtext').focus()}
/* ---------- AI through the site's own server ---------- */
async function aiServer(prompt){if(!sb)throw{msg:'AI isn’t connected on this site yet.'};
  const {data}=await sb.auth.getSession();const tok=data&&data.session&&data.session.access_token;if(!tok){AUTH={mode:'signup',step:'email',email:''};renderAuth();throw{msg:'Make a free account to use AI features.'}}
  let r;try{r=await fetch(SUPABASE_URL+'/functions/v1/ai',{method:'POST',headers:{Authorization:'Bearer '+tok,apikey:SUPABASE_ANON_KEY,'content-type':'application/json'},body:JSON.stringify({prompt})})}catch(e){throw{msg:'Couldn’t reach the AI. Check your internet and try again.'}}
  const j=await r.json().catch(()=>({}));if(r.status==404)throw{msg:'AI isn’t set up on this site yet.'};if(!r.ok)throw{msg:j.error||'The AI had a problem. Try again.'};
  if(typeof j.used=='number'){S.ai=j.used;save()}return j.text||''}

let PDFMETA={};
/* ---------- one draft, three writing styles ---------- */
const MODES=['docs','code','boxes','md'];
const hsh=s=>{s=String(s==null?'':s);let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return s.length+':'+h};
const modeSrc=(p,m)=>m=='docs'?p.docs||'':m=='code'?p.code||'':m=='md'?p.md||'':JSON.stringify(p.boxes.map(b=>[b.k,b.v]));
function codeBody(c){c=String(c||'');const a=c.search(/\\begin\s*\{document\}/);if(a<0)return c;const s=c.slice(a).replace(/^\\begin\s*\{document\}/,'');const e=s.search(/\\end\s*\{document\}/);return e<0?s:s.slice(0,e)}
const modeHas=(p,m)=>m=='md'?!!mdPlain(p.md).trim()||/!\[|\$/.test(p.md||''):m=='docs'?!!String(p.docs||'').replace(/<(?!img)[^>]*>/g,'').replace(/&nbsp;/g,' ').trim()||/<img|class="eqn/.test(p.docs||''):m=='code'?!!codeBody(p.code).replace(/(^|[^\\])%.*$/gm,'$1').replace(/\\maketitle/g,'').trim():p.boxes.some(b=>b.v.trim());
function syncInit(p){if(!p.sig){p.sig={};p.mrev={docs:0,code:0,boxes:0,md:0};p.rev=0}if(p.md==null)p.md=''}
function syncAll(p){p.sig={};p.mrev={};p.rev=p.rev||0;MODES.forEach(m=>{p.sig[m]=hsh(modeSrc(p,m));p.mrev[m]=p.rev})}
function markFresh(p){syncInit(p);const m=p.mode,h=hsh(modeSrc(p,m));if(h!==p.sig[m]){if(modeHas(p,m)||p.sig[m]!=null){p.rev++;p.mrev[m]=p.rev}p.sig[m]=h}}
function freshFrom(p){syncInit(p);markFresh(p);return MODES.find(k=>p.mrev[k]===p.rev)||p.mode}
function bringUp(p,m){syncInit(p);if((p.mrev[m]||0)>=p.rev)return 0;const from=MODES.find(k=>p.mrev[k]===p.rev);if(!from||from===m)return 0;
  let kept=0;if(modeHas(p,m)&&hsh(modeSrc(p,m))!==p.sig[m]){const was=p.mode;p.mode=m;maybeSnap(true);p.mode=was;kept=1}
  convertInto(p,from,m);p.mrev[m]=p.rev;p.sig[m]=hsh(modeSrc(p,m));return kept?2:1}
function syncCodeHead(p){TEXK.forEach(([c,k])=>{const v=k=='title'?p.title:p.head[k];const re=new RegExp('\\\\'+c+'\\{([^{}]*)\\}');const m=p.code.match(re);if(!m)return;if(!v&&(!m[1].trim()||/^\[.*\]$/.test(m[1].trim())||/\\today/.test(m[1])))return;const val=v;p.code=p.code.replace(re,()=>'\\'+c+'{'+String(val||phOf(k,p.fmt)).replace(/[{}]/g,'')+'}')})}
const isSpecialTex=c=>TXSPECIAL.includes(texClass(c).cls);
function toBlocks(p,m){if(m=='md')return mdDocBlocks(p.md);if(m=='docs')return htmlBlocks(p.docs,p);if(m=='code')return isSpecialTex(p.code)?htmlBlocks(texRender(p.code,p.fmt).html,p):texBlocks(codeBody(p.code),p);return boxBlocks(p.boxes)}
function convertInto(p,from,to){const bl=toBlocks(p,from);
  if(to=='docs')p.docs=blocksHTML(bl,p);
  else if(to=='boxes')blocksBoxes(bl,p);
  else if(to=='md')p.md=blocksMdDoc(bl,p);
  else{const body=blocksTex(bl,p);let pre;const c=String(p.code||'');const a=c.search(/\\begin\s*\{document\}/);
    if(a>=0&&!isSpecialTex(c)){const m=c.slice(a).match(/^\\begin\s*\{document\}/);pre=c.slice(0,a+m[0].length);if(/^\s*\\maketitle/.test(c.slice(a+m[0].length)))pre+='\n\\maketitle'}else pre=codeHead(p)+'\n\n\\begin{document}';
    p.code=pre+'\n\n'+body+(body?'\n\n':'')+'\\end{document}\n';syncCodeHead(p)}}

/* inline: markdown-ish marks (**bold**, *italic*, __underline__, $math$, [cite 1, 23]) are the shared language */
function inlineMd(node,imgs,p){let o='';node.childNodes.forEach(n=>{
  if(n.nodeType==3){o+=n.nodeValue.replace(/\u00a0/g,' ');return}if(n.nodeType!=1)return;const t=n.tagName,cl=n.classList;
  if(cl.contains('eqn')){const tx=n.getAttribute('data-tex')||'';o+=cl.contains('d')?'$$'+tx+'$$':'$'+tx+'$';return}
  if(cl.contains('cite')){const c=n.getAttribute('data-c'),pg=n.getAttribute('data-pg');o+=c?`[cite ${c}${pg?', '+pg:''}]`:n.textContent;return}
  if(cl.contains('katex-display')||cl.contains('katex')){const a=n.querySelector('annotation');if(a){o+=cl.contains('katex-display')?'$$'+a.textContent+'$$':'$'+a.textContent+'$';return}}
  if(t=='IMG'){imgs.push(imgName(n.getAttribute('src'),p));return}
  if(t=='BR'){o+=' ';return}
  const inner=inlineMd(n,imgs,p);if(!inner.trim()){o+=inner;return}
  if(t=='B'||t=='STRONG')o+='**'+inner.trim()+'**'+(/\s$/.test(inner)?' ':'');else if(t=='I'||t=='EM')o+='*'+inner.trim()+'*'+(/\s$/.test(inner)?' ':'');else if(t=='U')o+='__'+inner.trim()+'__'+(/\s$/.test(inner)?' ':'');else o+=inner});return o}
function imgName(src,p){src=String(src||'');p.images=p.images||{};for(const k in p.images)if(p.images[k]===src)return k;let n=1;while(p.images['image-'+n+'.png'])n++;const k='image-'+n+'.png';p.images[k]=src;return k}
const BLOCKT=/^(P|DIV|H[1-6]|BLOCKQUOTE|UL|OL|IMG|HR|TABLE|FIGURE|SECTION|ARTICLE|HEADER|PRE)$/;
function htmlBlocks(html,p){const d=document.createElement('div');d.innerHTML=html||'';const out=[];let cur=null,inl=[];
  [...d.childNodes].forEach(n=>{if(n.nodeType==1&&BLOCKT.test(n.tagName))return;if(n.nodeType==3&&!n.nodeValue.trim())return;let pv=n.previousSibling;while(pv&&pv.nodeType==3&&!pv.nodeValue.trim())pv=pv.previousSibling;if(pv&&pv.nodeType==1&&pv.tagName=='P'&&!(n.classList&&n.classList.contains('d')))pv.appendChild(n)});
  const sec=(name,show)=>{out.push({t:'sec',name,show,h:''});cur=name};
  const flushInl=()=>{if(!inl.length)return;const w=document.createElement('p');inl.forEach(n=>w.appendChild(n));inl=[];para(w)};
  const para=(el,extra)=>{const imgs=[];const only=el.children.length==1&&el.children[0].classList&&el.children[0].classList.contains('eqn')&&el.children[0].classList.contains('d')&&!el.textContent.replace(el.children[0].textContent,'').trim();
    if(only){out.push({t:'eq',tex:el.children[0].getAttribute('data-tex')||''});return}
    const kd=el.querySelector&&el.querySelector(':scope > .katex-display');if(kd&&!el.textContent.replace(kd.textContent,'').trim()){const a=kd.querySelector('annotation');if(a){out.push({t:'eq',tex:a.textContent});return}}
    const x=inlineMd(el,imgs,p).replace(/\s+/g,' ').trim();const al=(el.getAttribute&&(el.getAttribute('style')||'')).match(/text-align:\s*center/)||(el.classList&&(el.classList.contains('ctr')||el.classList.contains('tx-center')));
    if(x)out.push({t:'p',x,c:!!al,...extra});imgs.forEach(name=>out.push({t:'img',name}))};
  const walk=nodes=>{for(const n of nodes){if(n.nodeType==3){if(n.nodeValue.trim())inl.push(n.cloneNode());continue}if(n.nodeType!=1)continue;const t=n.tagName;
    if(!BLOCKT.test(t)&&!(n.classList.contains('eqn')&&n.classList.contains('d'))&&!n.classList.contains('rawtex')&&!n.classList.contains('katex-display')){inl.push(n.cloneNode(true));continue}
    flushInl();const s=n.getAttribute('data-sec');
    if(t=='H2'){sec(n.textContent.replace(/\s+/g,' ').trim()||'Section',true);continue}
    if(s&&s!==cur)sec(s,false);
    if(n.getAttribute('data-hint')){const ls=[...out].reverse().find(b=>b.t=='sec');if(ls)ls.h=n.getAttribute('data-hint');if(!n.textContent.trim()&&!n.querySelector('img,.eqn'))continue}
    if(n.classList.contains('rawtex')){out.push({t:'raw',tex:n.getAttribute('data-tex')||''});continue}
    if(n.classList.contains('eqn')){out.push({t:'eq',tex:n.getAttribute('data-tex')||''});continue}
    if(n.classList.contains('katex-display')){const a=n.querySelector('annotation');if(a)out.push({t:'eq',tex:a.textContent});continue}
    if(t=='H1'||t=='H3'||t=='H4'||t=='H5'||t=='H6'){const x=inlineMd(n,[],p).replace(/\s+/g,' ').trim();if(x)out.push({t:'h',lv:t=='H1'?1:3,x});continue}
    if(t=='BLOCKQUOTE'){if([...n.children].some(c=>BLOCKT.test(c.tagName)&&c.tagName!='P')){walk(n.childNodes);continue}const x=inlineMd(n,[],p).replace(/\s+/g,' ').trim();if(x)out.push({t:'q',x});continue}
    if(t=='UL'||t=='OL'){const items=[...n.children].filter(c=>c.tagName=='LI').map(li=>inlineMd(li,[],p).replace(/\s+/g,' ').trim()).filter(Boolean);if(items.length)out.push({t:t=='UL'?'ul':'ol',items});continue}
    if(t=='IMG'){out.push({t:'img',name:imgName(n.getAttribute('src'),p)});continue}
    if(t=='HR'){if(out.length)out.push({t:'hr'});continue}
    if(t=='TABLE'||t=='PRE'){const x=n.innerText||n.textContent;x.split(/\n+/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean).forEach(x=>out.push({t:'p',x}));continue}
    if([...n.children].some(c=>BLOCKT.test(c.tagName)||c.classList.contains('katex-display'))){walk(n.childNodes);flushInl();continue}
    para(n)}flushInl()};
  walk(d.childNodes);return out}
function mdBlocks(text){const L=String(text||'').replace(/\r/g,'').split('\n'),out=[];let para=[];
  const fp=()=>{if(!para.length)return;const x=para.join(' ').trim();para=[];const m=x.match(/^\$\$([\s\S]+)\$\$$/);if(m&&!m[1].includes('$$'))out.push({t:'eq',tex:m[1].trim()});else if(x)out.push({t:'p',x})};
  for(let i=0;i<L.length;i++){const l=L[i].trimEnd();let m;
    if(!l.trim()){fp();continue}
    if(m=l.match(/^\s*\\begin\s*\{([^}]+)\}/)){fp();const nm=m[1],buf=[l];let d=0;for(let j=i;j<L.length;j++){if(j>i)buf.push(L[j]);d+=(L[j].match(new RegExp('\\\\begin\\s*\\{'+rx(nm)+'\\}','g'))||[]).length-(L[j].match(new RegExp('\\\\end\\s*\\{'+rx(nm)+'\\}','g'))||[]).length;if(d<=0){i=j;break}if(j==L.length-1)i=j}out.push({t:'raw',tex:buf.join('\n')});continue}
    if(m=l.match(/^(#{1,3})\s+(.*)/)){fp();out.push({t:'h',lv:m[1].length==1?1:3,x:m[2].trim()});continue}
    if(/^\s*---+\s*$/.test(l)){fp();out.push({t:'hr'});continue}
    if(m=l.match(/^\s*!\[[^\]]*\]\(([^)]+)\)\s*$/)){fp();out.push({t:'img',name:m[1].trim()});continue}
    if(m=l.match(/^>\s?(.*)/)){fp();const last=out[out.length-1];if(last&&last.t=='q'&&L[i-1]&&/^>/.test(L[i-1]))last.x+=' '+m[1].trim();else out.push({t:'q',x:m[1].trim()});continue}
    if(m=l.match(/^\s*([-*]|\d+[.)])\s+(.*)/)){fp();const t=/\d/.test(m[1])?'ol':'ul',last=out[out.length-1];if(last&&last.t==t&&L[i-1]&&L[i-1].trim())last.items.push(m[2].trim());else out.push({t,items:[m[2].trim()]});continue}
    if(m=l.match(/^!center\s+(.*)/i)){fp();out.push({t:'p',x:m[1].trim(),c:true});continue}
    para.push(l.trim())}
  fp();return out}
function boxBlocks(boxes){const out=[];boxes.forEach(b=>{if(!b.v.trim()&&!b.h)return;out.push({t:'sec',name:b.k.trim()||'Section',show:null,h:b.h||''});out.push(...mdBlocks(b.v))});return out}
function blocksMd(bl){return bl.map(b=>b.t=='h'?(b.lv==1?'# ':'### ')+b.x:b.t=='p'?(b.c?'!center ':'')+b.x:b.t=='q'?'> '+b.x:b.t=='ul'?b.items.map(x=>'- '+x).join('\n'):b.t=='ol'?b.items.map((x,i)=>(i+1)+'. '+x).join('\n'):b.t=='eq'?'$$'+b.tex+'$$':b.t=='img'?'![]('+b.name+')':b.t=='hr'?'---':b.t=='raw'?b.tex:'').filter(Boolean).join('\n\n')}
function blocksBoxes(bl,p){const groups=[];let g=null;const anyShow=bl.some(b=>b.t=='sec'&&b.show===true),anySec=bl.some(b=>b.t=='sec');
  bl.forEach(b=>{if(b.t=='sec'){g={k:b.name,h:b.h||'',b:[]};groups.push(g);return}if(!g){g={k:'',b:[]};groups.push(g)}g.b.push(b)});
  let out;
  if(!anySec){const ps=bl;if(ps.length>=3&&ps.every(b=>b.t=='p'))out=[['Introduction',[ps[0]]],['Body',ps.slice(1,-1)],['Conclusion',[ps.at(-1)]]];else out=[['Body',bl]];if(bl.length)p.bheads=false}
  else{out=groups.filter(g=>g.b.length||g.k).map(g=>[g.k||'Introduction',g.b,g.h]);if(bl.some(b=>b.t=='sec'&&b.show!=null))p.bheads=anyShow}
  const old=p.boxes.slice();p.boxes=out.map(([k,b,h])=>{const i=old.findIndex(o=>o.k.trim().toLowerCase()==k.trim().toLowerCase());const o=i>=0?old.splice(i,1)[0]:null;return{id:o?o.id:uid(),k,h:h||(o&&o.h)||'',v:blocksMd(b)}});
  if(!p.boxes.length)p.boxes=[{id:uid(),k:'Body',v:''}]}
function docInl(x,p){const M=[];const K=v=>{M.push(v);return'\u0002'+(M.length-1)+'\u0002'};let s=String(x||'');
  s=s.replace(/\$\$([\s\S]+?)\$\$/g,(m,t)=>K(`<span class="eqn d" contenteditable="false" data-tex="${esc(t)}">${kx(t,true)}</span>`)).replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)\$/g,(m,pre,t)=>pre+K(`<span class="eqn" contenteditable="false" data-tex="${esc(t)}">${kx(t,false)}</span>`));
  s=s.replace(/\[cite\s+(\d+)(?:\s*,\s*(?:p+\.?\s*)?([^\]]+))?\]/gi,(m,n,pg)=>K(citeSpan(+n,pg&&pg.trim(),p)));
  s=esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/__(.+?)__/g,'<u>$1</u>').replace(/\*(.+?)\*/g,'<i>$1</i>');
  return s.replace(/\u0002(\d+)\u0002/g,(m,i)=>M[+i])}
function citeSpan(n,pg,p){p=p||P;const c=p.sources[n-1];const t=c?inText(c,pg||''):'[no source '+n+']';return`<span class="cite" contenteditable="false" data-c="${n}"${pg?` data-pg="${esc(pg)}"`:''}>${esc(t)}</span>`}
function blocksHTML(bl,p){let cur='',o='';const A=()=>cur?` data-sec="${esc(cur)}"`:'';
  bl.forEach((b,ix)=>{if(b.t=='sec'){cur=b.name;const nx=bl[ix+1];const empty=!nx||nx.t=='sec';if(empty){const show=b.show==null?(p.bheads!=null?p.bheads:p.fmt!=='mla'):b.show;if(show)o+=`<h2${A()}>${esc(b.name)}</h2>`;o+=`<p${A()} data-hint="${esc(b.h||'Write your '+b.name.toLowerCase()+' here.')}"><br></p>`;return}const show=b.show==null?(p.bheads!=null?p.bheads:p.fmt!=='mla'):b.show;if(show)o+=`<h2${A()}>${esc(b.name)}</h2>`;return}
    if(b.t=='h')o+=`<h${b.lv==1?1:3}${A()}>${docInl(b.x,p)}</h${b.lv==1?1:3}>`;
    else if(b.t=='p')o+=`<p${A()}${b.c?' style="text-align: center;"':''}>${docInl(b.x,p)}</p>`;
    else if(b.t=='q')o+=`<blockquote${A()}>${docInl(b.x,p)}</blockquote>`;
    else if(b.t=='ul'||b.t=='ol')o+=`<${b.t}${A()}>${b.items.map(x=>`<li>${docInl(x,p)}</li>`).join('')}</${b.t}>`;
    else if(b.t=='eq')o+=`<p${A()} style="text-align: center;"><span class="eqn d" contenteditable="false" data-tex="${esc(b.tex)}">${kx(b.tex,true)}</span></p>`;
    else if(b.t=='img'){const src=(p.images||{})[b.name]||(/^(https?:|data:image)/.test(b.name)?b.name:'');if(src)o+=`<p${A()}><img class="dimg" src="${esc(src)}" alt=""></p>`}
    else if(b.t=='hr')o+=`<hr class="pb"${A()}>`;
    else if(b.t=='raw')o+=`<div class="rawtex"${A()} contenteditable="false" data-tex="${esc(b.tex)}">${texSnip(b.tex,p)}</div>`});
  return o}
function texSnip(tex,p){const was=P;try{P=p||P;return texRender('\\documentclass{article}\n\\begin{document}\n'+tex+'\n\\end{document}','mla').html}catch(e){return`<pre>${esc(tex)}</pre>`}finally{P=was}}
function texInlMd(t){const M=[];const K=v=>{M.push(v);return'\u0002'+(M.length-1)+'\u0002'};let s=String(t||'');
  s=s.replace(/\$\$([\s\S]+?)\$\$/g,(m,x)=>K('$$'+x.trim()+'$$')).replace(/\\\[([\s\S]+?)\\\]/g,(m,x)=>K('$$'+x.trim()+'$$')).replace(/\\\(([\s\S]+?)\\\)/g,(m,x)=>K('$'+x.trim()+'$')).replace(/(^|[^\\])\$([^$]+?)\$/g,(m,pre,x)=>pre+K('$'+x.trim()+'$'));
  s=s.replace(/\\(?:paren|text|foot)?cite\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/g,(m,pg,n)=>/^\s*\d+\s*$/.test(n)?K(`[cite ${n.trim()}${pg&&pg.trim()?', '+pg.trim():''}]`):K(m));
  for(let k=0;k<5;k++)s=s.replace(/\\(textbf|textit|emph|underline|textsc|texttt|textrm|textsf|text|mbox)\s*\{([^{}]*)\}/g,(m,c,x)=>c=='textbf'?`**${x}**`:c=='textit'||c=='emph'?`*${x}*`:c=='underline'?`__${x}__`:x);
  s=s.replace(/\{\\(bf|it|em)\s+([^{}]*)\}/g,(m,c,x)=>c=='bf'?`**${x}**`:`*${x}*`);
  s=s.replace(/\\\\(\s*\[[^\]]*\])?/g,' ').replace(/(^|[^\\])~/g,'$1 ').replace(/``/g,'“').replace(/''/g,'”').replace(/---/g,'—').replace(/--/g,'–').replace(/\\(ldots|dots)(?![a-zA-Z])\s*/g,'…')
    .replace(/\\label\s*\{[^}]*\}/g,'').replace(/\\(noindent|centering|par|hfill|quad|qquad|indent|Large|LARGE|large|huge|Huge|small|footnotesize|normalsize|bfseries|itshape)(?![a-zA-Z])\s*/g,' ').replace(/\\([%&$#_{}])/g,'$1');
  return s.replace(/\u0002(\d+)\u0002/g,(m,i)=>M[+i])}
function texBlocks(src,p){const s=String(src||'').replace(/\r/g,''),out=[];let buf='';
  const flush=()=>{buf.split(/\n[ \t]*\n/).forEach(ch=>{const x=texInlMd(ch).replace(/\s+/g,' ').trim();if(x)out.push({t:'p',x})});buf=''};
  const re=/^[ \t]*%[ \t]*hint:[ \t]*(.*)$|^[ \t]*%[ \t]*section:[ \t]*(.*)$|(^|[^\\])%.*$|\\(chapter|section|subsection|subsubsection|paragraph)(\*?)(?![a-zA-Z])|\\begin\s*\{([^}]+)\}|\\\[|\$\$|\\(maketitle|newpage|clearpage|pagebreak|tableofcontents|bigskip|medskip|smallskip|par|vspace\*?)(?![a-zA-Z])|\\includegraphics/gm;
  let i=0,m;
  while((m=re.exec(s))){const pre=s.slice(i,m.index);let j=re.lastIndex;
    if(m[1]!=null){buf+=pre;flush();const ls=[...out].reverse().find(b=>b.t=='sec');if(ls)ls.h=m[1].trim();i=j;continue}
    if(m[2]!=null){buf+=pre;flush();out.push({t:'sec',name:m[2].trim()||'Section',show:false});i=j;continue}
    if(m[3]!=null&&m[0].includes('%')&&!m[4]&&!m[6]&&!m[7]){buf+=pre+m[3];i=j;continue}
    if(m[4]){buf+=pre;flush();const o=rOpt(s,j);if(o)j=o[1];const a=rArg(s,j);const title=a?a[0]:'';if(a)j=a[1];const x=texInlMd(title).replace(/\s+/g,' ').trim();
      if(m[4]=='section'||m[4]=='chapter'){out.push({t:'sec',name:x.replace(/[*_]/g,'')||'Section',show:true});if(!m[5]&&p)p.texNum=true}else if(x)out.push({t:'h',lv:3,x});i=re.lastIndex=j;continue}
    if(m[6]){const nm=m[6].trim();buf+=pre;const [eb,ee]=findEnd(s,nm,j);const inner=s.slice(j,eb),base=nm.replace(/\*$/,'');
      if(/^(itemize|enumerate)$/.test(base)){flush();const parts=splitTop(inner,/\\item(?![a-zA-Z])(?:\s*\[[^\]]*\])?/).slice(1).map(x=>texInlMd(x.text).replace(/\\(begin|end)\{(itemize|enumerate)\}/g,'').replace(/\s+/g,' ').trim()).filter(Boolean);if(parts.length)out.push({t:base=='itemize'?'ul':'ol',items:parts})}
      else if(/^(quote|quotation)$/.test(base)){flush();const x=texInlMd(inner).replace(/\s+/g,' ').trim();if(x)out.push({t:'q',x})}
      else if(base=='center'){flush();if(/\\includegraphics/.test(inner)){texBlocks(inner,p).forEach(b=>out.push(b.t=='p'?{...b,c:true}:b))}else{inner.split(/\n[ \t]*\n/).forEach(ch=>{const x=texInlMd(ch).replace(/\s+/g,' ').trim();if(x)out.push({t:'p',x,c:true})})}}
      else if(/^(equation|displaymath)$/.test(base)){flush();out.push({t:'eq',tex:inner.replace(/\\(label\{[^}]*\}|nonumber|notag)/g,'').trim()})}
      else if(/^(align|gather|multline|flalign|eqnarray)$/.test(base)){flush();const env=base=='gather'?'gathered':'aligned';out.push({t:'eq',tex:`\\begin{${env}}${inner.replace(/\\(label\{[^}]*\}|nonumber|notag)/g,'').trim()}\\end{${env}}`})}
      else if(base=='figure'){flush();const g=inner.match(/\\includegraphics\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/);if(g)out.push({t:'img',name:g[1].trim()});const cp=inner.search(/\\caption(?![a-zA-Z])/);if(cp>=0){const a=rArg(inner,cp+8);if(a){const x=texInlMd(a[0]).replace(/\s+/g,' ').trim();if(x)out.push({t:'p',x:'*'+x+'*',c:true})}}}
      else if(base=='abstract'){flush();out.push({t:'sec',name:'Abstract',show:true});out.push(...texBlocks(inner,p))}
      else if(base=='document'){flush();out.push(...texBlocks(inner,p))}
      else if(/^(math)$/.test(base)){buf+='$'+inner+'$'}
      else{flush();out.push({t:'raw',tex:s.slice(m.index+(m[0].length-m[0].trimStart().length),ee)})}
      i=re.lastIndex=ee;continue}
    if(m[0]=='\\['||m[0]=='$$'){buf+=pre;const close=m[0]=='\\['?'\\]':'$$';const e=s.indexOf(close,j);const tex=s.slice(j,e<0?s.length:e);flush();out.push({t:'eq',tex:tex.trim()});i=re.lastIndex=e<0?s.length:e+close.length;continue}
    if(m[7]){buf+=pre;if(/newpage|clearpage|pagebreak/.test(m[7])){flush();if(out.length)out.push({t:'hr'})}else if(m[7]=='par')flush();else if(/vspace/.test(m[7])){const a=rArg(s,j);if(a)j=a[1]}i=re.lastIndex=j;continue}
    if(m[0]=='\\includegraphics'){buf+=pre;flush();const o=rOpt(s,j);if(o)j=o[1];const a=rArg(s,j);if(a){out.push({t:'img',name:a[0].trim()});j=a[1]}i=re.lastIndex=j;continue}
    buf+=pre+m[0];i=j}
  buf+=s.slice(i);flush();return out}
function mdTexInl(x){const M=[];const K=v=>{M.push(v);return'\u0002'+(M.length-1)+'\u0002'};let s=String(x||'');
  s=s.replace(/\$\$([\s\S]+?)\$\$/g,(m,t)=>K('\\['+t+'\\]')).replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)\$/g,(m,pre,t)=>pre+K('$'+t+'$'));
  s=s.replace(/\[cite\s+(\d+)(?:\s*,\s*(?:p+\.?\s*)?([^\]]+))?\]/gi,(m,n,pg)=>K(pg?`\\cite[${pg.trim()}]{${n}}`:`\\cite{${n}}`));
  s=s.replace(/\\[a-zA-Z]+\*?(\s*\[[^\]]*\])?(\s*\{[^{}]*\})*/g,m=>K(m));
  s=s.replace(/(?<!\\)([%&#_$])/g,'\\$1').replace(/(?<!\\)\^/g,'\\textasciicircum{}').replace(/(?<!\\)~/g,'\\textasciitilde{}').replace(/\*\*(.+?)\*\*/g,'\\textbf{$1}').replace(/__(.+?)__/g,'\\underline{$1}').replace(/\*(.+?)\*/g,'\\textit{$1}').replace(/"([^"\n]+)"/g,'``$1\'\'');
  for(let k=0;k<3;k++)s=s.replace(/\u0002(\d+)\u0002/g,(m,i)=>M[+i]);return s}
function blocksTex(bl,p){const o=[],sc=p.texNum?'section':'section*',ssc=p.texNum?'subsection':'subsection*';
  bl.forEach(b=>{if(b.t=='sec'){const show=b.show==null?(p.bheads!=null?p.bheads:p.fmt!=='mla'):b.show;o.push((show?`\\${sc}{${mdTexInl(b.name)}}`:`% section: ${b.name}`)+(b.h?`\n% hint: ${b.h}`:''));return}
    if(b.t=='h')o.push(b.lv==1?`\\begin{center}\n  \\textbf{\\large ${mdTexInl(b.x)}}\n\\end{center}`:`\\${ssc}{${mdTexInl(b.x)}}`);
    else if(b.t=='p')o.push(b.c?`\\begin{center}\n  ${mdTexInl(b.x)}\n\\end{center}`:mdTexInl(b.x));
    else if(b.t=='q')o.push(`\\begin{quote}\n  ${mdTexInl(b.x)}\n\\end{quote}`);
    else if(b.t=='ul'||b.t=='ol'){const e=b.t=='ul'?'itemize':'enumerate';o.push(`\\begin{${e}}\n${b.items.map(x=>'  \\item '+mdTexInl(x)).join('\n')}\n\\end{${e}}`)}
    else if(b.t=='eq')o.push(`\\[\n  ${b.tex}\n\\]`);
    else if(b.t=='img')o.push(`\\begin{figure}[h]\n  \\centering\n  \\includegraphics[width=0.6\\textwidth]{${b.name}}\n\\end{figure}`);
    else if(b.t=='hr')o.push('\\newpage');
    else if(b.t=='raw')o.push(b.tex)});
  return o.join('\n\n')}
function refreshDocCites(){const ed=$('#ed');if(!ed||!P)return;let ch=false;ed.querySelectorAll('.cite[data-c]').forEach(s=>{const c=P.sources[+s.dataset.c-1];const t=c?inText(c,s.dataset.pg||''):'[no source '+s.dataset.c+']';if(s.textContent!==t){s.textContent=t;ch=true}});if(ch){P.docs=ed.innerHTML;save()}}

/* ---------- Markdown writing style ---------- */
function mdDocBlocks(t){const L=String(t||'').replace(/\r/g,'').split('\n'),out=[];let buf=[];const fl=()=>{if(buf.length){out.push(...mdBlocks(buf.join('\n')));buf=[]}};
  for(const l of L){let m;
    if(m=l.match(/^\s*<!--\s*section:\s*(.*?)\s*-->\s*$/)){fl();out.push({t:'sec',name:m[1]||'Section',show:false,h:''});continue}
    if(m=l.match(/^\s*<!--\s*hint:\s*(.*?)\s*-->\s*$/)){fl();const ls=[...out].reverse().find(b=>b.t=='sec');if(ls)ls.h=m[1];continue}
    if(/^\s*<!--.*-->\s*$/.test(l))continue;
    if(m=l.match(/^##\s+(.*)$/)){fl();out.push({t:'sec',name:m[1].trim(),show:true,h:''});continue}
    if(m=l.match(/^#{3,6}\s+(.*)$/)){fl();out.push({t:'h',lv:3,x:m[1].trim()});continue}
    buf.push(l)}
  fl();return out}
function blocksMdDoc(bl,p){const o=[];bl.forEach(b=>{if(b.t=='sec'){const show=b.show==null?(p.bheads!=null?p.bheads:p.fmt!=='mla'):b.show;o.push((show?'## '+b.name:`<!-- section: ${b.name} -->`)+(b.h?`\n<!-- hint: ${b.h} -->`:''));return}const x=blocksMd([b]);if(x)o.push(x)});return o.join('\n\n')+'\n'}
const mdPlain=t=>String(t||'').replace(/<!--[\s\S]*?-->/g,'').replace(/^#{1,6}\s+/gm,'').replace(/^\s*(?:>|[-*+]|\d+[.)])\s+/gm,'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[cite[^\]]*\]/gi,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/\$\$[\s\S]*?\$\$|\$[^$\n]*\$/g,'').replace(/\*\*|__|\*|`/g,'').replace(/^-{3,}$/gm,'');
function hlMdLine(line){let m;if(/^\s*<!--.*-->\s*$/.test(line))return`<span class="hc">${esc(line)}</span>`;if(/^#{1,6}\s/.test(line))return`<span class="hh">${esc(line)}</span>`;if(/^\s*-{3,}\s*$/.test(line))return`<span class="hb">${esc(line)}</span>`;
  let pre='',rest=line;if(m=rest.match(/^(\s*(?:>|[-*+]|\d+[.)])\s)/)){pre=`<span class="${m[1].includes('>')?'hq':'hk'}">${esc(m[1])}</span>`;rest=rest.slice(m[1].length)}
  const re=/(\$\$[^$]*\$\$|\$[^$\n]+\$)|(\*\*[^*]+\*\*|__[^_]+__)|(\*[^*\s][^*]*\*)|(`[^`]+`)|(!?\[[^\]]*\]\([^)]*\)|\[cite[^\]]*\])|(<!--.*?-->)/g;let o='',i=0;
  while((m=re.exec(rest))){o+=esc(rest.slice(i,m.index));const c=m[1]?'hm':m[2]?'he':m[3]?'hs':m[4]?'hd':m[5]?'hk':'hc';o+=`<span class="${c}">${esc(m[0])}</span>`;i=re.lastIndex}return pre+o+esc(rest.slice(i))}
function mdDeco(){const ta=$('#mded'),bk=$('#mback'),gu=$('#mgut');if(!ta||!bk)return;ta.style.height='auto';ta.style.height=Math.max(640,ta.scrollHeight+2)+'px';const v=ta.value,focus=document.activeElement===ta,cur=focus?v.slice(0,ta.selectionStart).split('\n').length:-1;
  bk.innerHTML=v.split('\n').map((l,i)=>`<div class="ln${i+1==cur?' cur':''}">${hlMdLine(l)||' '}</div>`).join('');
  if(gu){if(!lnOn()){gu.innerHTML='';return}const ls=bk.children;let g='';for(let i=0;i<ls.length;i++)g+=`<div style="height:${ls[i].offsetHeight}px"${i+1==cur?' class="gcur"':''}>${i+1}</div>`;gu.innerHTML=g}}
function mdSet(v,s,e){const ta=$('#mded');if(!ta)return;ta.value=v;P.md=v;touch();refreshPreview();updWC();ta.focus();ta.setSelectionRange(s,e==null?s:e);mdDeco()}
function mdWrap(a,b,ph){const ta=$('#mded');if(!ta)return;const v=ta.value,s=ta.selectionStart,e=ta.selectionEnd,sel=v.slice(s,e)||ph;mdSet(v.slice(0,s)+a+sel+b+v.slice(e),s+a.length,s+a.length+sel.length)}
function mdPrefix(pf,num){const ta=$('#mded');if(!ta)return;const v=ta.value,a=v.lastIndexOf('\n',ta.selectionStart-1)+1;let b=v.indexOf('\n',ta.selectionEnd);if(b<0)b=v.length;let k=0;const ls=v.slice(a,b).split('\n').map(l=>{const clean=l.replace(/^(#{1,6}\s+|>\s?|[-*+]\s+|\d+[.)]\s+)/,'');const p=num?(++k)+'. ':pf;return l.startsWith(p)&&!num?clean:p+clean});const nl=ls.join('\n');mdSet(v.slice(0,a)+nl+v.slice(b),a+nl.length)}
function mdBlockIns(t,caretAt){const ta=$('#mded');if(!ta)return;const v=ta.value;let s=ta.selectionEnd;const nl=v.indexOf('\n',s);s=v.slice(s).trim()&&v[s]!=='\n'?(nl<0?v.length:nl):s;const pre=s>0&&v[s-1]!=='\n'?'\n\n':s>1&&v[s-2]!=='\n'?'\n':'';const ins=pre+t+'\n';mdSet(v.slice(0,s)+ins+v.slice(s),s+pre.length+(caretAt==null?t.length:caretAt))}
function mdAction(k){switch(k){case'b':return mdWrap('**','**','bold text');case'i':return mdWrap('*','*','italic text');case'math':return mdWrap('$','$','x^2');case'eq':return mdBlockIns('$$\n\\frac{a}{b}\n$$',3);
  case'h2':return mdPrefix('## ');case'h3':return mdPrefix('### ');case'ul':return mdPrefix('- ');case'ol':return mdPrefix('',true);case'quote':return mdPrefix('> ');
  case'link':return mdWrap('[','](https://)','link text');case'hr':return mdBlockIns('---');case'img':{const f=$('#imgpick');f.dataset.t='md';f.value='';f.click();return}}}
function mdBar(){const B=(k,l,t)=>`<button type="button" data-act="mdk" data-k="${k}" title="${esc(t)}" aria-label="${esc(t)}">${l}</button>`;
  return`<div class="tb mdbar">${B('b','<b>B</b>','Bold (**text**)')}${B('i','<i>I</i>','Italic (*text*)')}<span class="dv"></span>${B('h2','H2','Section heading (## )')}${B('h3','H3','Subheading (### )')}<span class="dv"></span>${B('ul','•','Bullet list (- )')}${B('ol','1.','Numbered list')}${B('quote','❝','Quote (> )')}<span class="dv"></span>${B('math','$x$','Inline math $…$')}${B('eq','$$','Math on its own line')}<span class="dv"></span>${B('link',ICLNK,'Link')}${B('img',ICIMG,'Image')}<button type="button" data-act="chartnew" title="Make a chart or graph" aria-label="Make a chart or graph">${ICCHART}</button>${B('hr','—','New page / divider (---)')}<span class="dv"></span>
<select id="mdcite" aria-label="Insert citation" style="width:auto"><option value="">Insert citation…</option>${P.sources.map((s,i)=>`<option value="${i+1}">${esc(shortT(s))}</option>`).join('')}</select></div>`}

/* ---------- paper tabs ---------- */
const pcolor=p=>p.color||COLORS[Math.abs(+hsh(p.id).split(':')[1])%COLORS.length];
const ICGRID='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5" fill="none"/><rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5" fill="none"/><rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5" fill="none"/><rect x="9" y="9" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
function openTab(id){S.tabs=(S.tabs||[]).filter(t=>S.papers.some(p=>p.id===t));if(!S.tabs.includes(id)){S.tabs.push(id);if(S.tabs.length>12)S.tabs.splice(S.tabs.findIndex(t=>t!==id),1)}}
function ptabsHTML(){S.tabs=(S.tabs||[]).filter(t=>S.papers.some(p=>p.id===t));
  return`<div class="ptabs" role="tablist" aria-label="Open papers"><button class="pt-side" data-act="sidetog" aria-label="Show sidebar" title="Show sidebar">${ICO.side}</button><a class="pt-home" href="#" title="All papers" aria-label="All papers">${ICGRID}</a>${S.tabs.map(id=>{const p=S.papers.find(x=>x.id===id),on=P&&p.id===P.id,nm=pname(p);
    return`<div class="pt${on?' on':''}" data-id="${id}"><a role="tab" aria-selected="${on}" href="#p/${id}/${on?TAB:(p.lastTab||'write')}" title="${esc(nm)}"><i style="background:${pcolor(p)}"></i><span>${esc(nm)}</span></a><button class="ptx" data-act="tabclose" data-id="${id}" aria-label="Close ${esc(nm)}" title="Close tab">×</button></div>`}).join('')}<a class="pt-new" href="#new" title="New paper" aria-label="New paper">+</a></div>`}
function closeTab(id){const i=S.tabs.indexOf(id);if(i<0)return;S.tabs.splice(i,1);save();if(P&&P.id===id){const nx=S.tabs[i]||S.tabs[i-1];const q=nx&&S.papers.find(p=>p.id===nx);location.hash=q?`p/${q.id}/${q.lastTab||'write'}`:''}else{const w=$('.ptabs');if(w)w.outerHTML=ptabsHTML()}}
document.addEventListener('auxclick',e=>{const t=e.target.closest&&e.target.closest('.pt');if(t&&e.button===1){e.preventDefault();closeTab(t.dataset.id)}});

/* ---------- template library ---------- */
const TCATS=[['research','Research papers'],['essay','Essays'],['ap','AP & exam writing'],['science','Science & labs'],['college','College & applications'],['reports','Reports & projects'],['speech','Speeches & debate'],['notes','Notes & study']];
const T=(id,cat,name,desc,fmt,heads,s,font)=>({id,cat,name,desc,fmt,heads,font,s:s.split(';').map(x=>{const [k,h]=x.split('|');return[k.trim(),(h||'').trim()]})});
const TEMPLATES=[
T('research','research','Research paper','The classic: question, sources, argument, conclusion.','mla',true,'Introduction|Hook, background, and your thesis or research question.;Background|What the reader needs to know first. Define key terms.;Main argument|Your strongest points, each backed by a source [cite 1, 23].;Counterargument|What someone who disagrees would say, and why you still hold your view.;Conclusion|Answer the question, say why it matters, and what’s next.'),
T('apa-research','research','APA research paper','Abstract, method, results, discussion. For psych and social science.','apa',true,'Abstract|150–250 words: question, method, main finding, meaning.;Introduction|Background, past research, and your hypothesis.;Method|Who took part, what you measured, and how.;Results|What you found. Numbers, not opinions.;Discussion|What it means, limits, and future research.'),
T('litreview','research','Literature review','Sum up and compare what researchers already found.','apa',true,'Introduction|The topic, why it matters, and how you picked sources.;Main themes|Group sources by idea, not one by one. Where do they agree?;Debates and gaps|Where researchers disagree, and what nobody has studied yet.;Conclusion|The big picture and what research should come next.'),
T('history','research','History research paper','Context, evidence, and an argument about the past.','chicago',true,'Introduction|Set the scene and state your argument.;Historical context|Time, place, and the forces at work.;Evidence|Primary and secondary sources. Use footnotes [cite 1, 4].;Analysis|Why it happened, and why it matters.;Conclusion|What your argument shows about the period.'),
T('proposal','research','Research proposal','Pitch a project before you do it.','apa',true,'Research question|One clear question you want to answer.;Background|What’s already known and why your question is open.;Methods|How you’ll collect and study your data.;Timeline|Steps and dates.;Expected results|What you think you’ll find and why it matters.'),
T('annbib','research','Annotated bibliography','Each source with a short summary and why it helps.','mla',false,'Introduction|One line on your topic (optional).;Annotations|For each source: the citation, a 3–5 sentence summary, and how you’ll use it.'),
T('5para','essay','Five-paragraph essay','Intro, three body paragraphs, conclusion.','mla',false,'Introduction|Hook, a little background, then your thesis with three points.;Body paragraph 1|Topic sentence, evidence, explanation.;Body paragraph 2|Topic sentence, evidence, explanation.;Body paragraph 3|Topic sentence, evidence, explanation.;Conclusion|Restate the thesis in new words and end with why it matters.'),
T('argument','essay','Argumentative essay','Take a side and prove it, then answer the other side.','mla',false,'Introduction|Hook, background, and a clear claim.;Reason 1|Your first reason with evidence.;Reason 2|Your second reason with evidence.;Counterargument and rebuttal|The best opposing point, and why it falls short.;Conclusion|Restate your claim and leave the reader with something to think about.'),
T('persuasive','essay','Persuasive essay','Win the reader over with logic and emotion.','mla',false,'Introduction|Grab attention and state what you want the reader to believe.;Strongest point|Lead with your best argument.;Supporting points|More reasons and examples.;Address doubts|What a skeptic would say, and your answer.;Call to action|What should the reader do or think now?'),
T('compare','essay','Compare and contrast','Two things, side by side.','mla',false,'Introduction|Name both subjects and your thesis about them.;Similarities|What they share, with examples.;Differences|How they differ, with examples.;Conclusion|What the comparison reveals.'),
T('litanalysis','essay','Literary analysis','Argue what a book, poem or story means.','mla',false,'Introduction|Title, author, a hook, and your interpretive thesis.;Point 1|Quote, explain the technique, connect to your thesis.;Point 2|Quote, explain the technique, connect to your thesis.;Point 3|Quote, explain the technique, connect to your thesis.;Conclusion|Why your reading matters for the whole work.'),
T('cause','essay','Cause and effect','Why something happened, and what followed.','mla',false,'Introduction|The event and your thesis about its causes or effects.;Causes|What led to it, most important first.;Effects|What happened as a result.;Conclusion|The chain from start to finish, and why it matters.'),
T('narrative','essay','Narrative or personal essay','Tell a true story and what it meant.','mla',false,'Opening scene|Drop the reader into a moment.;The story|What happened, with details that show, not tell.;Turning point|The moment something changed.;Reflection|What you learned and how you see it now.'),
T('expository','essay','Expository essay','Explain a topic clearly, no opinion.','mla',false,'Introduction|Introduce the topic and what you’ll explain.;Explanation 1|First part, with facts and examples.;Explanation 2|Second part, with facts and examples.;Explanation 3|Third part, with facts and examples.;Conclusion|Sum it up in a fresh way.'),
T('rhetorical','ap','AP Lang rhetorical analysis','How a writer persuades their audience.','none',false,'Introduction|Speaker, occasion, audience, purpose, and a thesis about their choices.;Choice 1|A rhetorical choice, quoted evidence, and its effect on the audience.;Choice 2|A rhetorical choice, quoted evidence, and its effect on the audience.;Choice 3|A rhetorical choice, quoted evidence, and its effect on the audience.;Conclusion|Why these choices work for this audience and purpose.'),
T('synthesis','ap','AP Lang synthesis essay','Build an argument from the given sources.','none',false,'Introduction|Context and a defensible claim.;Line of reasoning 1|Your point, supported by at least two sources (Source A).;Line of reasoning 2|Your point, supported by sources.;Counterargument|A source that disagrees, and your response.;Conclusion|Broader meaning of your argument.'),
T('apargument','ap','AP Lang argument essay','Defend a position with your own evidence.','none',false,'Introduction|Context and a thesis that takes a clear side.;Evidence 1|Specific example and commentary.;Evidence 2|Specific example and commentary.;Complexity|A nuance or exception that sharpens your view.;Conclusion|Bigger picture.'),
T('dbq','ap','DBQ (AP History)','Document-based question with all the rubric points.','none',false,'Contextualization|Broader historical context before the time period.;Thesis|A historically defensible claim with a line of reasoning.;Body 1 (document group)|Use 2–3 documents. Explain point of view, purpose, audience or context for at least one.;Body 2 (document group)|Use 2–3 more documents and analyze sourcing.;Outside evidence|A specific fact not in the documents.;Complexity and conclusion|Connections, change over time, or counterpoints.'),
T('leq','ap','LEQ (AP History)','Long essay question: argue with your own evidence.','none',false,'Contextualization|What was going on before and around the topic.;Thesis|Your claim and line of reasoning.;Body 1|Specific evidence and how it supports your claim.;Body 2|Specific evidence and how it supports your claim.;Complexity and conclusion|Nuance, other causes, or change over time.'),
T('aplit','ap','AP Lit poetry or prose analysis','Interpret a passage under time.','none',false,'Introduction|Title, author, and a thesis about meaning and technique.;Body 1|Technique, quoted evidence, and how it builds meaning.;Body 2|Technique, quoted evidence, and how it builds meaning.;Conclusion|What the passage says about life or people.'),
T('lab','science','Lab report','Full write-up of an experiment.','apa',true,'Title and purpose|What you tested and why.;Hypothesis|If…, then…, because…;Materials|List everything you used.;Procedure|Numbered steps someone could repeat.;Data|Tables, measurements, and observations.;Analysis|What the data shows. Include calculations and error.;Conclusion|Was the hypothesis supported? What would you change?'),
T('fair','science','Science fair report','Question, variables, experiment, results.','apa',true,'Question|What you wanted to find out.;Background research|What’s already known [cite 1].;Hypothesis|Your prediction.;Variables|Independent, dependent, and controlled variables.;Procedure|Steps and how many trials.;Results|Data and graphs.;Conclusion|What you learned and real-world uses.'),
T('sciarticle','science','Scientific paper (IMRaD)','Introduction, methods, results, discussion.','apa',true,'Abstract|A short summary of the whole paper.;Introduction|Background and the research question.;Methods|Exactly what you did.;Results|What you found, with figures.;Discussion|Meaning, limits, and next steps.'),
T('mathproof','science','Math write-up','Problem, solution steps and answer.','none',true,'Problem|State the problem. Use $x^2$ for math.;Approach|The idea or strategy.;Solution|Each step with reasons.;Answer|The final result, boxed or bold.'),
T('personal','college','Common App personal statement','650 words about who you are.','none',false,'Hook|Start in a moment, a line of dialogue, or an image.;Story|The experience, with real detail.;Turning point|What changed in you.;Reflection|What it shows about who you are now and what you value.;Ending|Connect back to the start and look ahead.'),
T('whyus','college','“Why this college” essay','Prove you and the school fit.','none',false,'Opening|Your interest in one specific, personal line.;Academics|Classes, professors, or programs you’d actually use.;Community|Clubs, traditions, or places you’d join.;You there|What you’d contribute.'),
T('scholarship','college','Scholarship essay','Your story, your goals, why you deserve it.','none',false,'Introduction|Who you are in one strong moment.;Achievements|What you’ve done and what it took.;Goals|What you want to study or do.;Why this award|How it helps you get there.;Closing|Thank them and end on your goal.'),
T('cover','college','Cover letter','For a job, internship or program.','none',false,'Greeting|Dear [Name],;Why you’re writing|The role and how you heard about it.;Why you fit|Two specific experiences that match the job.;Closing|Thank them, your availability, and a sign-off.'),
T('resume','college','Résumé','Education, experience, activities, skills.','none',true,'Contact|Name, email, phone, city.;Education|School, expected graduation, GPA, key classes.;Experience|Role, place, dates, and 2–3 bullet results each.;Activities and leadership|Clubs, sports, scouting, volunteering.;Skills and awards|Languages, tools, honors.'),
T('bookreport','reports','Book report','Summary and your opinion of a book.','mla',false,'Introduction|Title, author, genre, and your one-sentence take.;Summary|Main plot without giving everything away.;Characters|Who matters and how they change.;Themes|The big ideas.;Opinion|What worked, what didn’t, and who should read it.'),
T('reflection','reports','Reflection','What you did, what you learned.','none',false,'What happened|The experience or assignment.;What I learned|Skills or ideas you gained.;What was hard|Challenges and how you handled them.;Next time|What you’d do differently.'),
T('summary','reports','Article summary','Sum up a reading in your own words.','mla',false,'Citation and main idea|Author, title, and the main point in one sentence.;Key points|The supporting ideas, in your words.;Response|Do you agree? What’s missing?'),
T('project','reports','Project proposal','Plan a group or school project.','none',true,'Overview|What the project is in two sentences.;Goals|What success looks like.;Plan|Tasks, who does what, and deadlines.;Materials and budget|What you need and what it costs.;Risks|What could go wrong and your backup plan.'),
T('news','reports','News article','Inverted pyramid: most important first.','none',false,'Headline|Short and punchy.;Lede|Who, what, when, where, why in one or two sentences.;Details|Quotes and facts in order of importance.;Background|Context the reader needs.'),
T('oped','reports','Op-ed','A short opinion piece for a paper or blog.','none',false,'Hook|A surprising fact or scene.;Argument|Your opinion and why.;Evidence|Facts, examples, quotes.;The other side|Acknowledge it, then answer it.;Ending|A memorable last line or call to action.'),
T('speech','speech','Speech','Open strong, three points, close strong.','none',true,'Opening|A story, question, or bold claim.;Point 1|Your first idea with an example.;Point 2|Your second idea with an example.;Point 3|Your third idea with an example.;Closing|Repeat the main message and end with a line people remember.'),
T('debate','speech','Debate case','Definitions, contentions, rebuttals.','none',true,'Resolution|The topic you’re debating, word for word.;Definitions|Key terms and how you define them.;Contention 1|Claim, warrant, impact.;Contention 2|Claim, warrant, impact.;Rebuttals|What the other side will say and your answers.;Conclusion|Why your side wins.'),
T('presentation','speech','Presentation script','Words for each slide.','none',true,'Title slide|What you’ll say while it’s up.;Agenda|What you’ll cover.;Main slides|One idea per slide, with notes.;Conclusion|Takeaways.;Questions|Questions you expect, and your answers.'),
T('cornell','notes','Cornell notes','Cues, notes and a summary.','none',true,'Topic and date|What class and what lesson.;Questions and cues|Key terms and questions down the side.;Notes|Main ideas, examples, diagrams.;Summary|The lesson in 3–4 sentences.'),
T('studyguide','notes','Study guide','Everything for a test on one page.','none',true,'Key terms|Word, definition, example.;Big ideas|The main concepts in your words.;Formulas and dates|Things to memorize.;Practice questions|Questions you think will be on the test.'),
T('outline','notes','Essay outline','Plan an essay before you write it.','none',true,'Thesis|Your claim in one sentence.;Point 1|Topic sentence, evidence, explanation.;Point 2|Topic sentence, evidence, explanation.;Point 3|Topic sentence, evidence, explanation.;Conclusion idea|How you’ll end.'),
];
/* ---------- example text for templates (select it and type over it) ---------- */
const TSAMPLE={
research:['Every summer, farmers across the country rent honeybee hives to pollinate their crops. Yet since 2006, beekeepers have lost about a third of their colonies each winter. This paper argues that pesticide use, more than any other single factor, is driving the decline, and that targeted bans could reverse it.','To understand the problem, it helps to know how pollination works. Bees carry pollen from flower to flower, which lets plants make fruit and seeds. About 75 percent of the world’s food crops depend on animal pollinators to some degree.','Studies point to a class of pesticides called neonicotinoids. Even small doses can confuse bees so they can’t find their way back to the hive. When researchers compared hives near treated fields with hives near untreated ones, the treated group lost far more workers.','Some scientists argue that parasitic mites, not pesticides, are the main cause. Mites clearly do serious damage. But hives weakened by pesticides are less able to fight off mites, so the two problems work together rather than separately.','The evidence suggests that cutting back on neonicotinoids would give bees their best chance to recover. Protecting pollinators is not only an environmental issue; it is a question of what ends up on our plates.'],
'apa-research':['This study examined whether listening to music while studying affects short-term memory. Forty high school students memorized word lists in silence or with music playing. Students in the silent condition recalled more words on average, suggesting background music may make memorizing harder.','Many students study with music on, believing it helps them focus. Earlier research has found mixed results: calm music may improve mood, while songs with lyrics may compete for attention. We predicted that students would remember fewer words when music with lyrics was playing.','Participants were 40 students (ages 15–18) from one public high school. Each student studied a list of 20 words for two minutes, then wrote down as many as they could remember. Half heard a pop song with lyrics; half studied in silence.','Students in the silent group recalled an average of 13.2 words (SD = 2.1). Students in the music group recalled an average of 10.8 words (SD = 2.6). The difference was statistically significant.','The results support our hypothesis that music with lyrics can interfere with memorizing. A limitation is the small sample from a single school. Future studies could compare instrumental music with songs that have lyrics.'],
litreview:['Researchers have studied the link between social media use and teen sleep for over a decade. This review sums up twelve studies published between 2015 and 2024, chosen because they measured both screen time and sleep quality.','Most studies agree that heavy evening phone use is linked to later bedtimes and shorter sleep. Three large surveys found that teens who used social media for more than three hours a day were about twice as likely to sleep fewer than seven hours.','Researchers disagree about cause and effect. Some argue that phones keep teens awake; others suggest teens who already sleep poorly reach for their phones. Very few studies have followed the same students over time, which is a major gap.','Overall, the research points to a real connection between late-night scrolling and lost sleep. The next step is long-term studies that can show which comes first.'],
history:['When the Erie Canal opened in 1825, a trip from Buffalo to New York City dropped from two weeks to about five days. This paper argues that the canal did more than speed up travel: it turned New York City into the economic center of the United States.','In the early 1800s, moving goods over the Appalachian Mountains was slow and expensive. Farmers in the Great Lakes region often sent crops down the Mississippi River to New Orleans instead of east to Atlantic ports.','Shipping records show that freight costs fell by about 90 percent after the canal opened. Newspapers from the period describe crowded docks and new warehouses along the Hudson River.','The canal shifted trade routes east, drawing business, banks and immigrants to New York. Rival cities like Philadelphia and Baltimore scrambled to build their own canals and railroads to keep up.','The Erie Canal shows how a single piece of infrastructure can reshape a whole region. Its success helped launch the era of public works that followed.'],
proposal:['Does planting native flowers on school grounds increase the number of pollinators that visit?','Pollinators like bees and butterflies are declining, partly because they lose habitat. Many schools have large lawns with few flowers. Native plants are adapted to local insects and may attract more of them than ornamental plants.','I will plant two 3-by-3 meter plots: one with native wildflowers and one with ordinary lawn grass. Every week for eight weeks, I will count pollinators visiting each plot for 15 minutes at the same time of day.','- Weeks 1–2: prepare plots and plant seeds\n- Weeks 3–10: count pollinators weekly\n- Weeks 11–12: analyze data and write report','I expect the native plot to attract at least three times as many pollinators. If it does, the school could replace some lawn with native plants at low cost.'],
annbib:['This bibliography collects sources for a paper on how school start times affect teen sleep and grades.','Carskadon, Mary A. “Sleep in Adolescents: The Perfect Storm.” *Pediatric Clinics of North America*, vol. 58, no. 3, 2011, pp. 637–647.\n\nCarskadon explains why teens naturally fall asleep later than adults and how early school schedules cut their sleep short. She draws on years of sleep-lab research. This source gives the biological background for my paper.\n\nWahlstrom, Kyla. “Later Start Times for Teens Improve Sleep and Performance.” *The School Administrator*, 2016.\n\nWahlstrom reports on districts that moved start times later and saw better attendance and grades. This source supplies real-world evidence for my argument.'],
'5para':['Most people think of dogs as pets, but they are also hard workers, loyal friends and good for our health. For these three reasons, dogs make a bigger difference in people’s lives than we usually realize.','First, dogs do important jobs. Guide dogs help people who are blind cross busy streets, and search-and-rescue dogs can find people trapped after earthquakes. Their strong sense of smell makes them better at some tasks than any machine.','Second, dogs are famously loyal. Stories like Hachiko, the dog who waited at a train station for his owner for nine years, show how strong the bond between dogs and people can be.','Third, owning a dog is good for your health. Dog owners tend to walk more, and studies have found that petting a dog can lower stress and blood pressure.','Dogs work for us, stay by our side and even keep us healthy. They are not just pets; they are partners, and we are lucky to have them.'],
argument:['Most high schools start before 8:00 a.m., even though teenagers’ brains are wired to fall asleep late. Schools should push start times to 8:30 or later, because later starts improve health, grades and safety.','Teenagers need eight to ten hours of sleep, but most get fewer than seven on school nights. When schools in Seattle moved their start time later, students slept about 34 minutes more each night.','Better-rested students do better in class. Districts that switched to later start times reported higher attendance and fewer students falling asleep during first period.','Some argue that later starts would interfere with sports and after-school jobs. These concerns are real, but schools that made the change found ways to adjust practice times, and the health benefits outweigh the scheduling hassle.','Starting school later is a simple change that could help millions of students. It is time for districts to put teen sleep first.'],
persuasive:['Imagine your town’s park covered in plastic bottles. Every year, Americans throw away billions of plastic water bottles, and most are never recycled. Our school should ban single-use plastic bottles and install refill stations instead.','The strongest reason is the environment. Plastic bottles can take hundreds of years to break down, and many end up in rivers and oceans.','A ban would also save money. Refill stations cost less over time than stocking vending machines with bottled water, and students would no longer need to buy drinks every day.','Some students worry they won’t have water when they need it. With refill stations in every hallway and reusable bottles handed out at the start of the year, water would be easier to get, not harder.','Bring a reusable bottle tomorrow, and ask the student council to vote yes on the ban. Small changes at our school can make a big difference.'],
compare:['Cats and dogs are the two most popular pets in America, but they fit very different lifestyles. Comparing them shows that the “better” pet depends on the owner.','Both cats and dogs are affectionate and can live for over a decade. Both need regular vet visits, good food and attention from their owners.','Dogs need daily walks and lots of attention, which suits active families. Cats are more independent and can be left alone for longer, making them a good match for busy people or small apartments.','Neither pet is better overall. The right choice depends on how much time, space and energy an owner has to give.'],
litanalysis:['In *The Great Gatsby*, F. Scott Fitzgerald uses the green light at the end of Daisy’s dock to show how the American Dream is always just out of reach.','When Gatsby first appears, he stretches his arms toward “a single green light, minute and far away.” The light stands for Daisy and everything he hopes to win back.','As the novel goes on, the light loses its magic. After Gatsby and Daisy reunite, Nick notes that the light is now “just a green light on a dock.” Getting close to a dream can make it seem ordinary.','In the last pages, Nick connects the light to the hopes of everyone who reaches for a better future. The image turns Gatsby’s story into a story about America itself.','Through the green light, Fitzgerald suggests that chasing a dream can give life meaning, even when the dream itself can never be fully reached.'],
cause:['In 2020, schools around the world switched to online learning almost overnight. This shift happened because of health concerns, and it changed how students learn in lasting ways.','The main cause was the spread of a new virus, which made crowded classrooms unsafe. Governments closed buildings, and schools that already had laptops and online tools were able to move fastest.','As a result, video calls and online assignments became normal. Many students fell behind, especially those without reliable internet at home. At the same time, teachers learned new digital tools they still use today.','A health emergency led to a sudden change in schooling, and that change left behind both learning gaps and new ways of teaching.'],
narrative:['The scoreboard read 2:00, and I was standing on the starting block, shaking so hard I could hear my goggles rattle.','It was my first swim meet. I had practiced the 100-meter freestyle for months, but I had never raced in front of a crowd. When the buzzer sounded, I dove in too early and lost my goggles in the first ten meters.','Halfway through, I had a choice: stop and climb out, or keep swimming half-blind. I kept going. I finished last, but I finished.','That race taught me that showing up and finishing matters more than winning. Now, whenever something feels too hard, I remember swimming blind and touching the wall anyway.'],
expository:['Volcanoes are openings in Earth’s surface where melted rock, gas and ash escape from deep underground. This essay explains how volcanoes form, why they erupt and how scientists predict eruptions.','Most volcanoes form where tectonic plates meet. When one plate slides under another, it melts and creates magma that rises toward the surface.','Eruptions happen when pressure from gas and magma builds up too high. Runny magma produces gentle lava flows, while thick, sticky magma traps gas and can cause explosive eruptions.','Scientists watch for small earthquakes, changes in the ground’s shape and rising gas levels. These warning signs can give communities days or weeks to evacuate.','Volcanoes are powerful forces that shape our planet. By understanding how they work, scientists can help keep people safe.'],
rhetorical:['In his 1963 “I Have a Dream” speech, Martin Luther King Jr. addresses a crowd of 250,000 people at the Lincoln Memorial. To persuade both his audience and the nation to support civil rights, King uses repetition, references to founding documents and vivid imagery.','King repeats the phrase “I have a dream” to build momentum. Each repetition adds a new image of equality, helping listeners picture a better future and feel its urgency.','King refers to the Declaration of Independence as a “promissory note” that America has failed to honor. By framing civil rights as a debt owed, he appeals to the nation’s sense of fairness and its own ideals.','King describes Mississippi as “sweltering with the heat of oppression.” This image makes injustice feel physical and immediate for his audience.','Together, these choices turn a political demand into a shared moral vision, inspiring listeners to see civil rights as the fulfillment of American values.'],
synthesis:['Cities across the country are debating whether to make public transportation free. Free transit would reduce traffic and help low-income residents, but only if cities find a stable way to pay for it.','Free transit can get cars off the road. When Kansas City made its buses free, ridership rose by about 10 percent (Source B), and fewer cars mean less traffic and pollution (Source D).','Free fares help people who need transit most. Workers who rely on buses save hundreds of dollars a year, money they can spend on food and rent (Source A).','Critics point out that fares pay for a big part of transit budgets (Source C). This is a serious concern, but it suggests cities need a new funding plan, not that the idea is wrong.','Free public transit could make cities cleaner and fairer. With careful funding, it is an investment worth making.'],
apargument:['Some people believe failure should be avoided at all costs. In fact, failure is one of the most valuable teachers, because it builds resilience and leads to better ideas.','Thomas Edison tested thousands of materials before finding one that worked in the light bulb. Each failure narrowed the options and brought him closer to success.','In sports, athletes study their losses more closely than their wins. Michael Jordan was cut from his high school varsity team, and he later said that failure pushed him to work harder.','Of course, not every failure is helpful. Failing without reflecting on what went wrong teaches little. Failure is valuable only when we learn from it.','Failure is not the opposite of success; it is part of the path to it.'],
dbq:['In the late 1800s, the United States changed from a nation of farms to one of factories and cities. Railroads, new inventions and waves of immigrants created both great wealth and harsh working conditions.','Industrialization in the late 1800s improved the economy but worsened life for workers, which led them to organize labor unions to demand change.','Documents 1 and 2 show the growth of industry. A chart of steel production (Doc 1) shows output rising sharply, while an advertisement for a new factory (Doc 2) promises jobs. The advertisement’s purpose was to attract workers, so it presents factory life in a positive light.','Documents 4 and 5 show the costs for workers. A photograph of child laborers (Doc 4) and a union leader’s speech (Doc 5) reveal long hours and dangerous conditions. The speech was meant to recruit union members, which explains its urgent tone.','The 1911 Triangle Shirtwaist Factory fire, which killed 146 workers, led to new safety laws and shows how dangerous factories could be.','Industrialization made America richer, but its benefits were unequal. The struggle between owners and workers set the stage for reforms in the Progressive Era.'],
leq:['Before the American Revolution, the thirteen colonies had spent over a century governing themselves through local assemblies, while Britain mostly left them alone.','The French and Indian War was the main cause of the American Revolution, because the debts from that war led Britain to tax the colonies directly for the first time.','After the war ended in 1763, Britain passed the Stamp Act and the Townshend Acts to raise money. Colonists protested “no taxation without representation,” boycotting British goods.','Britain responded to protests with force, sending troops to Boston. Events like the Boston Massacre in 1770 turned many colonists against British rule.','Ideas from the Enlightenment about natural rights also shaped the revolution. Still, it was the new taxes after the war that turned those ideas into action.'],
aplit:['In Robert Frost’s “The Road Not Taken,” the speaker uses a choice between two paths to show how people give meaning to their decisions after the fact.','Frost describes the two roads as worn “really about the same,” which suggests the choice was not as important as the speaker later claims.','In the final stanza, the speaker imagines telling this story “with a sigh” years later, saying the road he chose “made all the difference.” The shift in tense shows him rewriting the past to make it meaningful.','The poem suggests that people often create the story of their lives by deciding, looking back, which choices mattered.'],
lab:['**Effect of Salt Concentration on the Boiling Point of Water.** The purpose of this experiment was to find out how adding table salt changes the temperature at which water boils.','If more salt is dissolved in water, then the boiling point will increase, because dissolved particles make it harder for water molecules to escape as vapor.','- 500 mL beaker\n- Hot plate\n- Digital thermometer (±0.1 °C)\n- Table salt (NaCl)\n- Electronic scale\n- Distilled water\n- Stirring rod\n- Safety goggles','1. Put on safety goggles.\n2. Measure 250 mL of distilled water into the beaker.\n3. Heat the water on the hot plate and record the temperature when it reaches a rolling boil.\n4. Let the water cool, then dissolve 10 g of salt and repeat step 3.\n5. Repeat with 20 g, 30 g and 40 g of salt.\n6. Run three trials for each amount and find the average.','Average boiling point after three trials:\n\n- 0 g of salt: 100.0 °C\n- 10 g of salt: 100.4 °C\n- 20 g of salt: 100.7 °C\n- 30 g of salt: 101.1 °C\n- 40 g of salt: 101.5 °C','The boiling point rose steadily as more salt was added, by about 0.37 °C for every 10 g. The increase was small but consistent across all three trials. Possible sources of error include the thermometer touching the bottom of the beaker and water evaporating during heating, which would make the solution saltier.','The hypothesis was supported: adding salt raised the boiling point of water. Next time, I would use a lid to reduce evaporation and test other substances like sugar to compare their effects.'],
fair:['Which paper towel brand absorbs the most water?','Paper towels absorb water through tiny gaps between their fibers. Brands that advertise “extra thick” sheets may have more space to hold water, but thickness is not the only factor.','If the brand advertised as thickest is tested, then it will absorb the most water, because thicker towels have more fibers.','- **Independent variable:** paper towel brand\n- **Dependent variable:** amount of water absorbed (mL)\n- **Controlled variables:** sheet size, water temperature, soaking time','1. Cut one 10 × 10 cm square from each brand.\n2. Soak each square in a bowl of water for 10 seconds.\n3. Hold it over a measuring cup for 30 seconds and squeeze it out.\n4. Record how many milliliters were absorbed.\n5. Repeat five times per brand.','Brand A absorbed an average of 14.2 mL, Brand B 11.8 mL and Brand C 9.5 mL. Brand A, the thickest, absorbed the most in every trial.','My hypothesis was supported. The results could help families choose a paper towel that cleans up spills with fewer sheets, which saves money and reduces waste.'],
sciarticle:['We measured how light color affects the growth of bean plants. Plants grown under blue light grew 22 percent taller after three weeks than plants under red or green light.','Plants use light to make food through photosynthesis, but they do not use all colors equally. We asked: which color of light helps bean plants grow tallest?','We grew 30 bean plants in identical pots, ten under each color of LED light (red, blue and green). Plants received the same water and 12 hours of light per day. We measured height every three days for 21 days.','After 21 days, plants under blue light averaged 18.4 cm, red light 15.1 cm and green light 9.7 cm. Green-light plants were also paler.','Blue light produced the tallest plants, likely because chlorophyll absorbs blue light efficiently. Green light, which plants reflect, led to the weakest growth. Future studies could test combinations of colors.'],
mathproof:['Find the area of a circle whose circumference is $10\\pi$ centimeters.','Use the circumference to find the radius, then use the radius in the area formula.','The circumference formula is $C = 2\\pi r$. Setting $2\\pi r = 10\\pi$ and dividing both sides by $2\\pi$ gives $r = 5$ cm.\n\nThe area formula is $A = \\pi r^2$, so $A = \\pi (5)^2 = 25\\pi$.','**The area is $25\\pi \\approx 78.5$ square centimeters.**'],
personal:['The first time I tried to fix my grandmother’s sewing machine, I ended up with three extra screws and a machine that sewed in circles.','She had used that machine for forty years, and when it broke, she was ready to throw it away. I asked if I could try to fix it. For two weekends, I watched repair videos, took it apart on our kitchen table and labeled every piece with masking tape.','On the third weekend, the needle moved up and down perfectly. My grandmother sewed a straight line, then looked at me and said, “Now you know how it works.” I realized that I didn’t just fix a machine; I learned that I love understanding how things work.','That curiosity is why I want to study engineering. I still take things apart, but now I keep better track of the screws.','Today, the sewing machine sits in my room, and it still runs. Every time I hear it hum, I remember the moment I discovered what I want to do with my life.'],
whyus:['When I visited campus last spring, I sat in on an engineering design class where students were testing bridges made of popsicle sticks, and I knew I wanted to be in that room.','Your hands-on engineering program, especially the first-year design course, matches how I learn best: by building. I am excited to work with Professor Rivera’s lab on sustainable materials.','Outside class, I would join the Rocketry Club and volunteer with the campus tutoring program, which reminds me of the math tutoring I do now.','I would bring curiosity, a habit of finishing what I start, and a willingness to take apart anything that isn’t working.'],
scholarship:['When my family’s car broke down two hours from home, I watched a stranger fix it in twenty minutes, and I decided I wanted to be someone who knows how to solve problems like that.','Since then, I have earned a 3.9 GPA while working 15 hours a week as a lifeguard, led my school’s robotics team to the state finals and tutored younger students in math.','I plan to study mechanical engineering and eventually design affordable, reliable cars for families who can’t afford expensive repairs.','This scholarship would let me cut back my work hours in college and focus on my classes and research.','Thank you for considering my application. With your support, I will keep working toward a future where a breakdown doesn’t have to become a crisis.'],
cover:['Dear Ms. Johnson,','I am writing to apply for the Summer Camp Counselor position at Lakeview Recreation Center, which I saw posted on your website.','As a certified lifeguard and swim instructor at the YMCA, I have spent two years teaching children ages 5 to 12. I also led a group of 20 middle schoolers on a weeklong service trip, where I planned activities and kept everyone safe.','Thank you for your time. I am available to start in June and would welcome the chance to talk with you.\n\nSincerely,\nAlex Rivera'],
resume:['**Alex Rivera** · alex.rivera@email.com · (555) 123-4567 · Springfield, NJ','**Springfield High School**, Expected graduation June 2027\n- GPA: 3.9 (weighted 4.4)\n- Key classes: AP Physics, AP Calculus BC, AP Computer Science A','**Swim Instructor and Lifeguard**, YMCA, Sept. 2024–present\n- Teach weekly lessons to groups of 6–8 children\n- Certified in CPR and first aid','- Robotics Team Captain (2025–present): led team of 15 to state finals\n- Math tutor for middle school students (3 hours/week)','- **Languages:** English, Spanish\n- **Tools:** Python, Java, CAD, Excel\n- **Awards:** AP Scholar, Science Fair 1st place (2025)'],
bookreport:['*Hatchet* by Gary Paulsen is a survival story about a 13-year-old boy stranded alone in the Canadian wilderness. It is an exciting book that shows how much people can learn when they have no choice.','After his small plane crashes, Brian Robeson must survive with nothing but a hatchet his mother gave him. He learns to make fire, build a shelter and find food while waiting to be rescued.','Brian starts the story upset about his parents’ divorce and unsure of himself. By the end, he is patient, resourceful and confident.','The book’s biggest themes are survival and growing up. Brian learns that mistakes are part of learning and that he is stronger than he thought.','I would recommend *Hatchet* to anyone who likes adventure stories. The descriptions of the wilderness are vivid, though some parts move slowly.'],
reflection:['This semester, our class designed and built a small garden behind the science wing as a group project.','I learned how to plan a project from start to finish, including making a budget, dividing up tasks and checking in with my group each week.','The hardest part was keeping everyone on schedule when some group members missed meetings. We solved it by making a shared checklist that everyone could update.','Next time, I would set clearer deadlines at the start and leave more time for unexpected problems, like the week it rained and we couldn’t plant.'],
summary:['In “The Case for Sleeping In,” Jane Park argues that schools should start later because teenagers need more sleep than they are getting.','Park explains that teens’ body clocks shift later during puberty, so they naturally fall asleep around 11 p.m. She cites districts where later start times led to better attendance and fewer car crashes involving teen drivers.','Park makes a strong case using real data. However, she spends little time on how schools would handle bus schedules and sports, which are the main obstacles for most districts.'],
project:['Our team will create a short documentary about the history of our town’s oldest building, the 1890 train station.','- Interview at least three people who remember the station\n- Find five historical photos\n- Finish a 10-minute film by May 15','- Week 1: research and plan interviews (Maya)\n- Weeks 2–3: film interviews (Jordan, Sam)\n- Week 4: edit the film (Alex)\n- Week 5: present to class','We need a camera (borrowed from the library), a microphone ($25) and editing software (free).','If an interview falls through, we will use archived newspaper articles instead. If editing takes longer than planned, we will cut the film to 7 minutes.'],
news:['Student Garden Feeds 50 Families in First Season','A garden planted by Springfield High students this spring produced over 600 pounds of vegetables, all donated to the town food pantry, organizers announced Friday.','“We didn’t think it would grow this much,” said junior Maya Chen, who started the project. Volunteers met three times a week to water and harvest tomatoes, peppers and squash.','The garden began as a class project in March, funded by a $500 grant from the parent association. Students plan to double its size next year.'],
oped:['Every day, my school throws away enough food to feed an entire classroom.','Our cafeteria should start a food-sharing table where students can leave unopened food for others to take. It costs nothing and cuts waste right away.','Schools in other districts that tried sharing tables reported cutting cafeteria waste by up to 30 percent. Hungry students also got extra food without anyone having to ask.','Some worry about food safety. That’s why the table would only accept packaged, unopened items, the same rule other schools follow.','Next time you’re about to toss an unopened apple, imagine handing it to someone instead. Let’s give the sharing table a try.'],
speech:['How many of you checked your phone in the last hour? Probably most of us. Today, I want to talk about why taking a break from screens might be the best thing we can do for ourselves.','First, screen breaks help us sleep. The blue light from phones tricks our brains into thinking it is still daytime, which makes it harder to fall asleep.','Second, time away from screens helps us focus. Studies show that even having a phone on the desk can reduce attention.','Third, it gives us more time for people. When we put our phones down, we notice the friends sitting right next to us.','So tonight, try putting your phone in another room for one hour. You might be surprised by how good it feels.'],
debate:['Resolved: High schools should require students to complete community service to graduate.','- **Community service:** unpaid work that benefits the local community\n- **Require:** make it a condition of earning a diploma','Community service builds real-world skills. Students learn teamwork, communication and responsibility, skills employers value. Over time, this makes graduates better prepared for jobs and college.','Service strengthens communities. When thousands of students volunteer each year, food banks, shelters and parks get help they couldn’t afford otherwise.','My opponents may say required service is not true volunteering. But many students discover causes they care about only after trying them, and they keep serving after graduation.','Required service gives students skills and gives communities support. For these reasons, we affirm the resolution.'],
presentation:['“Hi everyone, I’m Alex, and today I’m going to show you how bees make honey.”','“I’ll cover three things: how bees collect nectar, how they turn it into honey, and why honey never spoils.”','**Slide 3:** Bees visit up to 100 flowers per trip. They store nectar in a special stomach.\n**Slide 4:** Back at the hive, bees fan the nectar with their wings to evaporate water.\n**Slide 5:** Honey is so low in water that bacteria can’t grow in it.','“So remember: bees work together, they’re amazing engineers, and honey can last for thousands of years.”','Q: How much honey does one bee make? A: About one-twelfth of a teaspoon in its whole life.'],
cornell:['Biology · Cell Structure · October 14','- What does the cell membrane do?\n- Mitochondria\n- Plant vs. animal cells','- The **cell membrane** controls what enters and leaves the cell.\n- **Mitochondria** produce energy for the cell (the “powerhouse”).\n- Plant cells have a **cell wall** and **chloroplasts**; animal cells don’t.','Cells have specialized parts that each do a job. Plant and animal cells share most parts, but plant cells also have a cell wall for support and chloroplasts for photosynthesis.'],
studyguide:['- **Photosynthesis:** the process plants use to turn sunlight, water and carbon dioxide into sugar and oxygen.\n- **Chlorophyll:** the green pigment that absorbs light.','- Plants make their own food using light energy.\n- Animals depend on plants for food and oxygen.','- $6CO_2 + 6H_2O \\rightarrow C_6H_{12}O_6 + 6O_2$','1. Where in the cell does photosynthesis happen?\n2. What are the products of photosynthesis?\n3. Why do leaves look green?'],
outline:['Schools should start later because it improves student health, grades and safety.','Teens need more sleep. Evidence: most teens get under seven hours. Explanation: early starts cut sleep short.','Rested students learn better. Evidence: districts with later starts report higher grades. Explanation: sleep helps memory.','Later starts improve safety. Evidence: fewer car crashes among teen drivers. Explanation: alert drivers react faster.','End by asking readers to support a later start at our school.']};

const tplById=id=>TEMPLATES.find(t=>t.id===id);
const nrm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const TSYN=[['introduction','intro','opening','hook','overview','opening scene','thesis','title and purpose','topic and date','research question','question','greeting','citation and main idea','lede','title slide','contextualization','resolution'],['conclusion','closing','summary','ending','wrap up','final','reflection','call to action','next time','conclusion idea','takeaways'],['body','main argument','argument','analysis','discussion','main points','evidence','point','reason','body paragraph','explanation','choice','line of reasoning','contention','notes','story','details','main themes','main slides','key points'],['method','methods','methodology','procedure','materials','plan','approach'],['results','data','findings','observations','solution'],['abstract'],['background','context','historical context','background research','definitions','key terms'],['counterargument','counterargument and rebuttal','rebuttals','the other side','address doubts','debates and gaps','complexity']];
const tGroup=k=>{const n=nrm(k);if(!n)return-1;let best=-1,bl=0;TSYN.forEach((a,i)=>a.forEach(w=>{if((n==w||n.startsWith(w+' ')||n.endsWith(' '+w)||n.includes(' '+w+' '))&&w.length>bl){best=i;bl=w.length}}));return best};
function applyTemplate(p,t,opt={}){const was=P;P=p;try{
  const had=MODES.some(m=>modeHas(p,m));if(had)maybeSnap(true);
  const bl=had?toBlocks(p,freshFrom(p)):[];
  const old=[];let g=null;bl.forEach(b=>{if(b.t=='sec'){g={k:b.name,b:[]};old.push(g)}else{if(!g){g={k:'',b:[]};old.push(g)}g.b.push(b)}});
  const nw=t.s.map(([k,h])=>({k,h,b:[]}));const left=[];
  old.forEach(o=>{if(!o.b.length)return;const n=nrm(o.k);let x=n&&nw.find(y=>nrm(y.k)==n);
    if(!x&&n){const gi=tGroup(o.k);if(gi>=0)x=nw.find(y=>!y.b.length&&tGroup(y.k)==gi)||nw.find(y=>tGroup(y.k)==gi)}
    if(x)x.b.push(...o.b);else left.push(o)});
  if(!had&&opt.sample&&TSAMPLE[t.id]){nw.forEach((x,i)=>{const sm=TSAMPLE[t.id][i];if(sm)x.b=mdBlocks(sm)});p.sample=true}else if(had)p.sample=false;
  const mid=()=>nw.find(y=>tGroup(y.k)==2)||nw[Math.min(1,nw.length-1)];
  left.forEach(o=>{if(!o.k){const ps=o.b;if(nw.length>=3&&ps.length>=3&&!nw[0].b.length&&!nw.at(-1).b.length){nw[0].b.push(ps[0]);nw.at(-1).b.push(ps.at(-1));mid().b.push(...ps.slice(1,-1))}else mid().b.push(...ps)}
    else{const last=nw.at(-1),at=nw.length>1&&tGroup(last.k)==1?nw.length-1:nw.length;nw.splice(at,0,{k:o.k,h:'',b:o.b})}});
  p.boxes=nw.map(x=>({id:uid(),k:x.k,h:x.h,v:blocksMd(x.b)}));p.bheads=t.heads;p.tpl=t.id;
  if(t.fmt&&t.fmt!==p.fmt){p.fmt=t.fmt;p.indent=t.fmt=='none'?0.5:p.indent}
  syncInit(p);p.rev++;p.mrev.boxes=p.rev;p.sig.boxes=hsh(modeSrc(p,'boxes'));
  if(p.mode!='boxes'){bringUp(p,p.mode);if(p.mode=='code'){const ok=hsh(p.code)===p.sig.code;syncCodeHead(p);if(ok)p.sig.code=hsh(p.code)}}
  p.updated=Date.now();save();return had}finally{P=was}}
let TL={q:'',cat:'all'};
function tplCard(t){return`<button class="tcard" data-act="tplpick" data-id="${t.id}"><span class="tsk" aria-hidden="true">${t.s.slice(0,5).map(([k],i)=>`<i style="width:${[78,92,64,86,70][i]}%"></i>`).join('')}</span><b>${esc(t.name)}</b><span class="mute">${esc(t.desc)}</span><span class="tmeta">${t.fmt=='none'?'No format':FMTN[t.fmt]} · ${t.s.length} sections</span></button>`}
function tplGrid(blank){const q=nrm(TL.q),list=TEMPLATES.filter(t=>(TL.cat=='all'||t.cat==TL.cat)&&(!q||nrm(t.name+' '+t.desc+' '+t.s.map(x=>x[0]).join(' ')+' '+TCATS.find(c=>c[0]==t.cat)[1]).includes(q)));
  const by=TL.cat=='all'&&!q?TCATS.map(([c,l])=>`<h3 class="tcat">${l}</h3><div class="tgrid">${list.filter(t=>t.cat==c).map(tplCard).join('')}</div>`).join(''):`<div class="tgrid">${list.map(tplCard).join('')||'<p class="mute">No templates match that. Try another word.</p>'}</div>`;
  return(blank?`<div class="tgrid" style="margin-top:4px"><button class="tcard tblank" data-act="tplpick" data-id=""><span style="font-size:26px;line-height:1">+</span><b>Blank paper</b><span class="mute">Start from nothing.</span></button><button class="tcard tblank timp" data-act="importpick"><span style="font-size:22px;line-height:1">⇪</span><b>Upload a file</b><span class="mute">Open a PDF or Word doc and edit it here. Or drop it on this page.</span></button></div>`:'')+by}
function tplLibHTML(blank){return`<div class="tlib"><div class="row tfil"><input id="tlq" type="search" placeholder="Search templates (lab report, DBQ, resume…)" value="${esc(TL.q)}" aria-label="Search templates"><div class="chips" role="group" aria-label="Template type"><button class="chip" data-act="tlcat" data-c="all" aria-pressed="${TL.cat=='all'}">All</button>${TCATS.map(([c,l])=>`<button class="chip" data-act="tlcat" data-c="${c}" aria-pressed="${TL.cat==c}">${l}</button>`).join('')}</div></div><div id="tlgrid">${tplGrid(blank)}</div></div>`}
let TLCTX='new';
function tplModal(){TLCTX='change';TL={q:'',cat:'all'};const t=tplById(P.tpl);$('#mbox').classList.add('wide');$('#mbox').innerHTML=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><h2 style="font-size:26px;margin:0">Change template</h2><p class="mute" style="margin:4px 0 0;font-size:14px">${t?'Now using <b style="color:var(--ink)">'+esc(t.name)+'</b>. ':''}Your writing moves into the new sections. Nothing gets deleted, and your current version is saved in Versions.</p></div><button class="x" data-act="closem" aria-label="Close">×</button></div>${tplLibHTML(false)}`;$('#modal').hidden=false}
/* ---------- fonts ---------- */
const FONTS=[['Serif',[['tnr','Times New Roman',"'Times New Roman',Times,serif"],['georgia','Georgia',"Georgia,'Times New Roman',serif"],['garamond','EB Garamond',"'EB Garamond',Garamond,serif",'EB+Garamond'],['baskerville','Libre Baskerville',"'Libre Baskerville',Baskerville,serif",'Libre+Baskerville'],['crimson','Crimson Pro',"'Crimson Pro',Georgia,serif",'Crimson+Pro'],['lora','Lora',"Lora,Georgia,serif",'Lora'],['merri','Merriweather',"Merriweather,Georgia,serif",'Merriweather'],['source','Source Serif',"'Source Serif 4',Georgia,serif",'Source+Serif+4'],['playfair','Playfair Display',"'Playfair Display',Georgia,serif",'Playfair+Display'],['cm','Computer Modern (LaTeX)',"'Computer Modern Serif','Latin Modern Roman',Cambria,serif"]]],
 ['Sans serif',[['arial','Arial',"Arial,Helvetica,sans-serif"],['calibri','Calibri',"Calibri,Carlito,'Segoe UI',sans-serif",'Carlito'],['helvetica','Helvetica',"Helvetica,Arial,sans-serif"],['inter','Inter',"Inter,system-ui,sans-serif",'Inter'],['lato','Lato',"Lato,Arial,sans-serif",'Lato'],['opensans','Open Sans',"'Open Sans',Arial,sans-serif",'Open+Sans'],['roboto','Roboto',"Roboto,Arial,sans-serif",'Roboto'],['verdana','Verdana',"Verdana,Geneva,sans-serif"]]],
 ['Easy to read',[['atkinson','Atkinson Hyperlegible',"'Atkinson Hyperlegible',Verdana,sans-serif",'Atkinson+Hyperlegible'],['lexend','Lexend',"Lexend,Verdana,sans-serif",'Lexend:wght@400;700']]],
 ['Fun and other',[['courier','Courier Prime',"'Courier Prime','Courier New',monospace",'Courier+Prime'],['comic','Comic Neue',"'Comic Neue','Comic Sans MS',sans-serif",'Comic+Neue'],['caveat','Caveat (handwriting)',"Caveat,'Bradley Hand',cursive",'Caveat:wght@400;700'],['patrick','Patrick Hand',"'Patrick Hand',cursive",'Patrick+Hand:wght@400']]]];
const FLIST=FONTS.flatMap(g=>g[1]);
const fontOf=p=>FLIST.find(f=>f[0]==((p||P).font||'tnr'))||FLIST[0];
const fsizeOf=p=>+((p||P).fsize||12);
const lhOf=p=>{p=p||P;return +(p.lh||(p.fmt=='none'?1.5:2))};
const FLOADED=new Set();
function loadFont(k){const f=FLIST.find(x=>x[0]==k);if(!f||!f[3]||FLOADED.has(k))return;FLOADED.add(k);const l=document.createElement('link');l.rel='stylesheet';l.href=`https://fonts.googleapis.com/css2?family=${f[3].includes(':')?f[3]:f[3]+':ital,wght@0,400;0,700;1,400'}&display=swap`;document.head.appendChild(l)}
const fontWarn=p=>{p=p||P;if(!['mla','apa','chicago'].includes(p.fmt))return'';const bad=[];if(fsizeOf(p)!=12)bad.push('12 pt');if(lhOf(p)!=2)bad.push('double spacing');const f=fontOf(p)[0];if(['caveat','patrick','comic','courier','playfair'].includes(f))bad.push('a plain font');return bad.length?`${FMTN[p.fmt]} expects ${bad.join(' and ')}.`:''};

/* ---------- settings + theme ---------- */
const mqDark=window.matchMedia?matchMedia('(prefers-color-scheme: light)'):null;
function applyTheme(){const t=(S.ui&&S.ui.theme)||'dark';const r=t=='system'?(mqDark&&mqDark.matches?'light':'dark'):t;document.documentElement.dataset.theme=r;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=r=='light'?'#f7f7f8':'#0e1220'}
if(mqDark&&mqDark.addEventListener)mqDark.addEventListener('change',()=>{if(S.ui&&S.ui.theme=='system')applyTheme()});
const sw=(k,on,label,desc)=>`<label class="sset"><span><b>${label}</b>${desc?`<span class="mute">${desc}</span>`:''}</span><input type="checkbox" class="tog" data-ui="${k}" ${on?'checked':''}></label>`;
const ssel=(k,label,desc,opts,val)=>`<div class="sset"><span><b>${label}</b>${desc?`<span class="mute">${desc}</span>`:''}</span><select data-ui="${k}" aria-label="${esc(label)}">${opts.map(([v,l])=>`<option value="${v}" ${String(val)==String(v)?'selected':''}>${l}</option>`).join('')}</select></div>`;
function applyPrefs(){applyTheme();const u=UI();document.documentElement.style.setProperty('--cfs',(u.cfs||13.5)+'px');$$('#ed,[data-bv]').forEach(x=>x.spellcheck=u.spell!==false);if($('.app'))applyLayout();if($('#codeed')){const w=$('.cedwrap');if(w)w.classList.toggle('nolnum',!lnOn());runLint(true)}}
function renderSettings(){const u=UI(),th=u.theme||'dark';
  root.innerHTML=`<div class="home setpage"><header><a class="logo" href="#">citenest<i>.</i></a><span class="acct row"></span></header><a class="back" href="#">← All papers</a>
<h1 style="font-size:clamp(28px,4vw,38px);margin:10px 0 4px">Settings</h1><p class="mute" style="margin:0 0 10px">Changes save right away.</p>
<div class="setgrid"><nav class="setnav" aria-label="Settings sections"><a href="#settings" data-jump="s-look">Appearance</a><a href="#settings" data-jump="s-write">Writing</a><a href="#settings" data-jump="s-latex">LaTeX editor</a><a href="#settings" data-jump="s-layout">Layout</a><a href="#settings" data-jump="s-acct">Account &amp; data</a><a href="#settings" data-jump="s-help">Help</a></nav>
<div class="setmain">
<section class="scard" id="s-look"><h2>Appearance</h2><div class="themes" role="radiogroup" aria-label="Theme">${[['dark','Dark'],['light','Light'],['system','Match my device']].map(([k,l])=>`<button class="thc" role="radio" aria-checked="${th==k}" data-act="settheme" data-t="${k}"><span class="thp thp-${k}"><i></i><i></i><i></i></span>${l}</button>`).join('')}</div></section>
<section class="scard" id="s-write"><h2>Writing</h2><p class="mute">Used for new papers. You can still change each paper in its sidebar.</p>
${ssel('newmode','Default writing style','',Object.entries(MODEN),u.newmode||'docs')}
${ssel('deffmt','Default citation format','',Object.entries(FMTN),u.deffmt||'mla')}
${ssel('deffont','Default paper font','',FLIST.map(f=>[f[0],f[1]]),u.deffont||'tnr')}
${sw('spell',u.spell!==false,'Spell check underlines','Red squiggles from your browser while you type.')}
${sw('livesugg',u.livesugg!==false,'Live suggestions','Review updates as you type.')}</section>
<section class="scard" id="s-latex"><h2>LaTeX editor</h2>
${sw('lnum',u.lnum!==false,'Line numbers','')}
${sw('lint',u.lint!==false,'Error checking','Highlights broken lines in red and lists the problems under the editor.')}
${sw('ac',u.ac!==false,'Autocomplete','Gray suggestions you accept with Tab.')}
${ssel('cfs','Code text size','',[[12,'Small'],[13.5,'Medium'],[15,'Large'],[17,'Extra large']],u.cfs||13.5)}</section>
<section class="scard" id="s-layout"><h2>Layout</h2>
${sw('sidecol',!u.sidecol,'Show the paper sidebar','You can also hide it with the button at its top.')}
${ssel('zp','Preview zoom','How big the page looks next to the editor.',[['fit','Fit to width'],[.75,'75%'],[1,'100%'],[1.25,'125%']],u.zp==null?'fit':u.zp)}
<div class="sset"><span><b>Panel sizes</b><span class="mute">Put the sidebar, editor and review panel back to normal.</span></span><button class="ghost sm" data-act="resetlayout">Reset</button></div></section>
<section class="scard" id="s-acct"><h2>Account &amp; data</h2>
<div class="sset"><span><b>${USER?esc(USER.email):'Not logged in'}</b><span class="mute">${USER?'Your papers sync to your account.':'Papers are saved on this device only. Log in to sync them everywhere.'}</span></span>${USER?'<button class="ghost sm" data-act="logout">Log out</button>':'<button class="btn sm" data-act="auth" data-m="signup">Sign up</button>'}</div>
<div class="sset"><span><b>Download my data</b><span class="mute">All your papers, sources and quotes as one file.</span></span><button class="ghost sm" data-act="dldata">Download</button></div>
<div class="sset"><span><b>Delete data</b><span class="mute">See the Privacy page to erase everything.</span></span><a class="ghost sm" href="#privacy">Privacy</a></div></section>
<section class="scard" id="s-help"><h2>Help</h2>
<div class="sset"><span><b>Take the tour again</b></span><button class="ghost sm" data-act="retour">Start tour</button></div>
<div class="sset"><span><b>Report a bug or idea</b></span><button class="ghost sm" data-act="feedback">Send feedback</button></div>
<div class="sset"><span><b>Legal</b></span><span class="row"><a class="ghost sm" href="#privacy">Privacy</a><a class="ghost sm" href="#terms">Terms</a></span></div></section>
</div></div>${footHTML()}</div>`;paintAcct()}

/* ---------- real pages: break the paper into 8.5×11 sheets ---------- */
const PGH=1056,PGG=28,PGM=96;
function lastNameOf(){const n=String(P&&P.head&&P.head.name||'').trim().split(/\s+/).pop();return n||'[Last Name]'}
function paginate(page){if(!page)return;const fl0=page.querySelector(':scope > .pgf');
  if(page.classList.contains('pnative')||!P){if(fl0)fl0.remove();page.style.minHeight='';page.classList.remove('paged');return}
  let fl=fl0;if(!fl){fl=document.createElement('div');fl.className='pgf';fl.setAttribute('aria-hidden','true');fl.contentEditable='false';page.prepend(fl)}
  page.classList.add('paged');
  const kids=[...page.children].filter(c=>c!==fl&&!c.classList.contains('pgn'));const last=kids[kids.length-1];const bottom=last?last.offsetTop+last.offsetHeight:0;
  const n=Math.max(1,Math.ceil((bottom+PGM)/(PGH+PGG)));
  if(+fl.dataset.n!==n+1){let h='';for(let k=0;k<=n;k++)h+=`<i class="pa" style="height:${PGH-2*PGM}px"></i><i class="pb" style="height:${2*PGM+PGG}px"></i>`;fl.innerHTML=h;fl.dataset.n=n+1}
  page.style.minHeight=(n*(PGH+PGG)-PGG)+'px';
  const want=P.fmt=='none'?'':P.fmt=='mla'?lastNameOf()+' ':'';page.querySelectorAll(':scope > .pgn').forEach(x=>x.remove());
  if(P.fmt!='none')for(let k=1;k<n;k++){const s=document.createElement('span');s.className='pgn';s.setAttribute('aria-hidden','true');s.contentEditable='false';s.style.top=(k*(PGH+PGG)+48)+'px';s.textContent=want+(k+1);page.appendChild(s)}
  const lab=page.closest('.prev,.canvas');if(lab){let c=lab.parentElement.querySelector('.pgcount');if(!c){const db=lab.parentElement.querySelector('.docbar .zoomc');if(db){c=document.createElement('span');c.className='pgcount';db.after(c)}}if(c)c.textContent=n+' page'+(n>1?'s':'')}}
let PGT=0;function schedPaginate(){cancelAnimationFrame(PGT);PGT=requestAnimationFrame(()=>{$$('.canvas .page,#pv').forEach(paginate);if(typeof fitPrev=='function')fitPrev()})}
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',schedPaginate);

/* ---------- chart & graph maker (sheets-style studio) ---------- */
const CHPAL=['#3f5f93','#d9a441','#a4442f','#7fb6ee','#6b8f5e','#8a6fb0','#e8a27c','#4f4a43','#2f8f8a','#c2577a'];
const CHT=[['bar','Column'],['hbar','Bar'],['stack','Stacked column'],['hstack','Stacked bar'],['line','Line'],['smooth','Smooth line'],['area','Area'],['scatter','Scatter'],['pie','Pie'],['donut','Donut'],['hist','Histogram'],['step','Step line']];
const TRT=[['none','None'],['linear','Linear'],['poly','Polynomial'],['exp','Exponential'],['log','Logarithmic'],['power','Power'],['ma','Moving average']];
let CH=null,CHTAB='setup',CHSEL=null,LASTBOX=null;
const colL=i=>String.fromCharCode(65+i);
function chNew(){return{v:2,type:'bar',grid:[['Label','Series 1'],['',''],['',''],['',''],['','']],xcol:0,ycols:[1],title:'',sub:'',xl:'',yl:'',xmin:'',xmax:'',ymin:'',ymax:'',xstep:'',ystep:'',xlog:false,ylog:false,gmaj:true,gmin:false,legend:'bottom',labels:false,dec:'',fs:12,ps:5,lw:2.5,colors:{},size:'land',bins:'',zero:true,trend:{type:'none',deg:2,per:3,on:'all',eq:true,r2:true,dash:true},name:null}}
function chMigrate(c){if(c&&c.v==2)return c;const n=chNew();if(!c)return n;n.type=c.type||'bar';n.title=c.title||'';n.xl=c.xl||'';n.yl=c.yl||'';n.legend=c.legend===false?'none':'bottom';n.labels=!!c.labels;n.gmaj=c.grid!==false;n.zero=c.zero!==false;n.name=c.name||null;
  n.grid=[[n.type=='scatter'?'X':'Label',...(c.series||['Series 1'])],...(c.rows||[]).map(r=>r.map(String))];n.ycols=(c.series||['']).map((_,i)=>i+1);return n}
const chNum=v=>{if(v==null)return null;const s=String(v).replace(/[,$%\s]/g,'');if(s==='')return null;const n=+s;return isFinite(n)?n:null};
const cols=c=>Math.max(...c.grid.map(r=>r.length));
function chData(c){const rows=c.grid.slice(1).filter(r=>r.some(v=>String(v).trim()));const hdr=c.grid[0]||[];const xs=rows.map(r=>r[c.xcol]??'');
  const ser=c.ycols.filter(j=>j!==c.xcol&&j<cols(c)).map((j,k)=>({j,name:String(hdr[j]||'Series '+(k+1)),color:c.colors[j]||CHPAL[k%CHPAL.length],vals:rows.map(r=>chNum(r[j]))}));
  const numX=xs.length>0&&xs.every(x=>chNum(x)!=null);return{rows,xs,ser,numX,xn:xs.map(chNum)}}
/* --- math: least squares fits --- */
function solveLin(A,b){const n=b.length;A=A.map((r,i)=>[...r,b[i]]);for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];if(Math.abs(A[c][c])<1e-14)return null;for(let r=0;r<n;r++){if(r==c)continue;const f=A[r][c]/A[c][c];for(let k=c;k<=n;k++)A[r][k]-=f*A[c][k]}}return A.map((r,i)=>r[n]/r[i])}
const binom=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r};
function polyFit(xs,ys,d){const n=xs.length;if(n<=d)return null;const mx=xs.reduce((a,b)=>a+b,0)/n,sx=Math.sqrt(xs.reduce((a,x)=>a+(x-mx)**2,0)/n)||1;const us=xs.map(x=>(x-mx)/sx);
  const A=[],b=[];for(let i=0;i<=d;i++){A.push([]);for(let j=0;j<=d;j++)A[i].push(us.reduce((s,u)=>s+u**(i+j),0));b.push(us.reduce((s,u,k)=>s+ys[k]*u**i,0))}const a=solveLin(A,b);if(!a)return null;
  const co=Array(d+1).fill(0);a.forEach((ak,k)=>{for(let m=0;m<=k;m++)co[m]+=ak*binom(k,m)*(-mx)**(k-m)/sx**k});return co}
const SUP={0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹','-':'⁻','.':'·'};
const fmtC=v=>{if(!isFinite(v))return'?';const a=Math.abs(v);if(a!==0&&(a<1e-3||a>=1e6))return v.toExponential(3).replace(/e\+?(-?)(\d+)/,(m,s,d)=>'×10'+(s?'⁻':'')+d.split('').map(x=>SUP[x]).join(''));return(+v.toPrecision(4)).toString()};
function fitTrend(t,xs,ys,opt){const P2=xs.map((x,i)=>[x,ys[i]]).filter(([x,y])=>x!=null&&y!=null&&isFinite(x)&&isFinite(y));if(P2.length<2)return null;let X=P2.map(p=>p[0]),Y=P2.map(p=>p[1]);let f,eq,co;
  if(t=='linear'||t=='poly'){const d=t=='linear'?1:Math.max(2,Math.min(6,+opt.deg||2));co=polyFit(X,Y,d);if(!co)return null;f=x=>co.reduce((s,c,k)=>s+c*x**k,0);
    eq='y = '+co.map((c,k)=>[c,k]).reverse().filter(([c])=>Math.abs(c)>1e-12).map(([c,k],i)=>{const s=c<0?(i?' − ':'−'):(i?' + ':'');const v=fmtC(Math.abs(c));return s+(k==0?v:(v=='1'?'':v)+'x'+(k>1?String(k).split('').map(x=>SUP[x]).join(''):''))}).join('')||'y = 0'}
  else if(t=='exp'){const Q=P2.filter(p=>p[1]>0);if(Q.length<2)return{err:'Exponential needs positive y values'};const c=polyFit(Q.map(p=>p[0]),Q.map(p=>Math.log(p[1])),1);if(!c)return null;const a=Math.exp(c[0]),b=c[1];f=x=>a*Math.exp(b*x);eq=`y = ${fmtC(a)}e^(${fmtC(b)}x)`}
  else if(t=='log'){const Q=P2.filter(p=>p[0]>0);if(Q.length<2)return{err:'Logarithmic needs positive x values'};const c=polyFit(Q.map(p=>Math.log(p[0])),Q.map(p=>p[1]),1);if(!c)return null;f=x=>x>0?c[0]+c[1]*Math.log(x):NaN;eq=`y = ${fmtC(c[0])} ${c[1]<0?'−':'+'} ${fmtC(Math.abs(c[1]))}·ln(x)`}
  else if(t=='power'){const Q=P2.filter(p=>p[0]>0&&p[1]>0);if(Q.length<2)return{err:'Power needs positive x and y values'};const c=polyFit(Q.map(p=>Math.log(p[0])),Q.map(p=>Math.log(p[1])),1);if(!c)return null;const a=Math.exp(c[0]),b=c[1];f=x=>x>0?a*x**b:NaN;eq=`y = ${fmtC(a)}x^${fmtC(b)}`}
  else if(t=='ma'){const p=Math.max(2,+opt.per||3);const s=P2.slice().sort((a,b)=>a[0]-b[0]);const pts=[];for(let i=p-1;i<s.length;i++){let m=0;for(let k=0;k<p;k++)m+=s[i-k][1];pts.push([s[i][0],m/p])}return{pts,eq:`${p}-point moving average`}}
  const my=Y.reduce((a,b)=>a+b,0)/Y.length,sst=Y.reduce((a,y)=>a+(y-my)**2,0),sse=X.reduce((a,x,i)=>a+(Y[i]-f(x))**2,0);const r2=sst>0?1-sse/sst:1;return{f,eq,r2,co}}
/* --- scales & ticks --- */
function niceTicks(lo,hi,n=6){if(!(hi>lo)){hi=lo+1}const sp=hi-lo,raw=sp/n,mag=Math.pow(10,Math.floor(Math.log10(raw))),st=[1,2,2.5,5,10].map(x=>x*mag).find(x=>sp/x<=n)||10*mag;const a=Math.ceil(lo/st-1e-9)*st,b=Math.floor(hi/st+1e-9)*st;const t=[];for(let v=a;v<=b+st/2;v+=st)t.push(+v.toFixed(10));return{t,st}}
function stepTicks(lo,hi,st){const t=[];if(!(st>0))return t;let v=Math.ceil(lo/st-1e-9)*st;for(let k=0;v<=hi+1e-9&&k<400;k++,v+=st)t.push(+v.toFixed(10));return t}
function logTicks(lo,hi){const t=[];for(let e=Math.floor(Math.log10(lo));e<=Math.ceil(Math.log10(hi));e++){const v=10**e;if(v>=lo*0.999&&v<=hi*1.001)t.push(v)}return t.length?t:[lo,hi]}
const fmtN=(v,dec)=>{if(dec!==''&&dec!=null&&isFinite(+dec))return(+v).toFixed(+dec);const a=Math.abs(v);if(a>=1e6)return(v/1e6).toFixed(1).replace(/\.0$/,'')+'M';if(a>=1e4)return(v/1e3).toFixed(1).replace(/\.0$/,'')+'k';if(a!==0&&a<1e-3)return v.toExponential(1);return String(+v.toPrecision(6)).replace(/(\.\d{3})\d+$/,'$1')};
function chSize(c){return c.size=='square'?[560,520]:c.size=='wide'?[900,420]:[740,460]}
function axisRange(c,ax,dlo,dhi,forceZero){const L=ax=='x',lg=L?c.xlog:c.ylog;let lo=chNum(L?c.xmin:c.ymin),hi=chNum(L?c.xmax:c.ymax);
  if(lo==null||hi==null){let a=dlo,b=dhi;if(!isFinite(a)||!isFinite(b)){a=0;b=1}if(forceZero&&!lg){a=Math.min(0,a);b=Math.max(0,b)}if(a===b){a-=1;b+=1}
    if(lg){a=Math.max(a>0?a:1e-3,1e-12);b=Math.max(b,a*10);if(lo==null)lo=10**Math.floor(Math.log10(a));if(hi==null)hi=10**Math.ceil(Math.log10(b))}
    else{const pad=(b-a)*.04;const st=niceTicks(a,b).st;const z=forceZero&&a>=0;lo=lo!=null?lo:z?0:Math.floor((a-pad)/st)*st;hi=hi!=null?hi:Math.ceil((b+pad)/st)*st;if(forceZero&&b<=0&&chNum(L?c.xmax:c.ymax)==null)hi=0}}
  if(lg&&lo<=0)lo=1e-3;if(!(hi>lo))hi=lo+1;const stp=chNum(L?c.xstep:c.ystep);const ticks=lg?logTicks(lo,hi):stp?stepTicks(lo,hi,stp):niceTicks(lo,hi).t.filter(v=>v>=lo-1e-9&&v<=hi+1e-9);return{lo,hi,lg,ticks}}
function scaleOf(r,p0,p1){return r.lg?v=>v>0?p0+(Math.log10(v)-Math.log10(r.lo))/(Math.log10(r.hi)-Math.log10(r.lo))*(p1-p0):NaN:v=>p0+(v-r.lo)/(r.hi-r.lo)*(p1-p0)}
function minorOf(r){if(r.lg){const m=[];for(let e=Math.floor(Math.log10(r.lo));e<Math.ceil(Math.log10(r.hi));e++)for(let k=2;k<10;k++){const v=k*10**e;if(v>r.lo&&v<r.hi)m.push(v)}return m}const t=r.ticks;if(t.length<2)return[];const st=(t[1]-t[0])/5;return stepTicks(r.lo,r.hi,st).filter(v=>!t.some(x=>Math.abs(x-v)<st/10))}
/* --- render --- */
function chartSVG(c0,opts={}){const c=chMigrate(c0),[W,H]=chSize(c),fs=+c.fs||12,e=x=>esc(String(x));const D=chData(c);const F="font-family:Arial,Helvetica,sans-serif";
  let o=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="${F}"><rect width="${W}" height="${H}" fill="#fff"/>`;let top=14;
  if(c.title){o+=`<text x="${W/2}" y="${top+fs*1.5}" text-anchor="middle" font-size="${fs*1.5}" font-weight="700" fill="#222">${e(c.title)}</text>`;top+=fs*1.5+6}
  if(c.sub){o+=`<text x="${W/2}" y="${top+fs*1.1}" text-anchor="middle" font-size="${fs*1.05}" fill="#666">${e(c.sub)}</text>`;top+=fs*1.1+6}top+=10;
  const pie=c.type=='pie'||c.type=='donut';const legItems=pie?D.rows.map((r,i)=>[String(r[c.xcol]||'Item '+(i+1)),c.colors['p'+i]||CHPAL[i%CHPAL.length]]):D.ser.map(s=>[s.name,s.color]);
  const showLeg=c.legend!='none'&&(pie||D.ser.length>1||(c.trend.type!='none'&&D.ser.length));const legR=showLeg&&c.legend=='right'?Math.min(190,12+Math.max(...legItems.map(l=>l[0].length))*fs*.6+24):0,legB=showLeg&&c.legend=='bottom'?fs*2.4:0,legT=showLeg&&c.legend=='top'?fs*2.4:0;top+=legT;
  if(!D.rows.length||!D.ser.length)return o+`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="15" fill="#999">${D.rows.length?'Pick at least one data column in Setup':'Type or paste your data in the sheet'}</text></svg>`;
  const legend=()=>{if(!showLeg)return'';let s='';const items=[...legItems];if(c.trend.type!='none'&&!pie)items.push(['Trendline','#666',1]);if(c.legend=='right'){let y=top+10;items.forEach(([n,col,tr])=>{s+=tr?`<line x1="${W-legR+6}" x2="${W-legR+20}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="2" stroke-dasharray="4 3"/>`:`<rect x="${W-legR+6}" y="${y-fs*.45}" width="${fs*.9}" height="${fs*.9}" rx="2" fill="${col}"/>`;s+=`<text x="${W-legR+26}" y="${y+fs*.38}" font-size="${fs}" fill="#333">${e(n.length>22?n.slice(0,21)+'…':n)}</text>`;y+=fs*1.6});return s}
    const ws=items.map(([n])=>Math.min(170,Math.min(n.length,22)*fs*.58+fs*2.4));const tot=ws.reduce((a,b)=>a+b,0);let x=Math.max(8,(W-tot)/2);const y=c.legend=='top'?top-legT+fs*1.2:H-fs*.9;items.forEach(([n,col,tr],i)=>{s+=tr?`<line x1="${x}" x2="${x+14}" y1="${y-fs*.3}" y2="${y-fs*.3}" stroke="${col}" stroke-width="2" stroke-dasharray="4 3"/>`:`<rect x="${x}" y="${y-fs*.8}" width="${fs*.9}" height="${fs*.9}" rx="2" fill="${col}"/>`;s+=`<text x="${x+fs*1.3}" y="${y}" font-size="${fs}" fill="#333">${e(n.length>22?n.slice(0,21)+'…':n)}</text>`;x+=ws[i]});return s};
  if(pie){const s=D.ser[0];const vals=s.vals.map(v=>Math.max(0,v||0)),tot=vals.reduce((a,b)=>a+b,0)||1;const cx=(W-legR)/2,cy=top+(H-top-legB)/2,r=Math.max(20,Math.min(W-legR,H-top-legB)/2-14);let a0=-Math.PI/2;
    vals.forEach((v,i)=>{const a1=a0+v/tot*Math.PI*2,col=legItems[i][1];if(v>0){if(v>=tot-1e-9)o+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/>`;else{const l=a1-a0>Math.PI?1:0;o+=`<path d="M${cx},${cy} L${cx+r*Math.cos(a0)},${cy+r*Math.sin(a0)} A${r},${r} 0 ${l} 1 ${cx+r*Math.cos(a1)},${cy+r*Math.sin(a1)} Z" fill="${col}" stroke="#fff" stroke-width="2"/>`}
      if(c.labels||c.legend=='none'){const am=(a0+a1)/2,rr=c.type=='donut'?r*.78:r*.62;o+=`<text x="${cx+rr*Math.cos(am)}" y="${cy+rr*Math.sin(am)+4}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#fff">${Math.round(v/tot*100)}%</text>`}}a0=a1});
    if(c.type=='donut')o+=`<circle cx="${cx}" cy="${cy}" r="${r*.55}" fill="#fff"/><text x="${cx}" y="${cy+fs*.4}" text-anchor="middle" font-size="${fs*1.4}" font-weight="700" fill="#333">${fmtN(tot,c.dec)}</text>`;return o+legend()+'</svg>'}
  const horiz=c.type=='hbar'||c.type=='hstack',stacked=c.type=='stack'||c.type=='hstack',cat=['bar','hbar','stack','hstack','hist'].includes(c.type)||!D.numX;
  /* histogram: build bins from first series */
  let labs=D.xs.map(String),SER=D.ser,xNum=D.xn;
  if(c.type=='hist'){const vals=D.ser[0].vals.filter(v=>v!=null);if(!vals.length)return o+'</svg>';const k=Math.max(1,+c.bins||Math.ceil(Math.log2(vals.length)+1));const lo=Math.min(...vals),hi=Math.max(...vals),w=(hi-lo)/k||1;const cnt=Array(k).fill(0);vals.forEach(v=>cnt[Math.min(k-1,Math.floor((v-lo)/w))]++);labs=cnt.map((_,i)=>`${fmtN(lo+i*w,c.dec)}–${fmtN(lo+(i+1)*w,c.dec)}`);SER=[{...D.ser[0],name:'Count',vals:cnt}];xNum=null}
  const all=[];SER.forEach(s=>s.vals.forEach(v=>{if(v!=null)all.push(v)}));let vlo=all.length?Math.min(...all):0,vhi=all.length?Math.max(...all):1;
  if(stacked){const sums=labs.map((_,i)=>SER.reduce((a,s)=>a+Math.max(0,s.vals[i]||0),0)),negs=labs.map((_,i)=>SER.reduce((a,s)=>a+Math.min(0,s.vals[i]||0),0));vlo=Math.min(0,...negs);vhi=Math.max(0,...sums)}
  const tr=c.trend,trOn=tr.type!='none'&&c.type!='hist'&&!stacked;const fits=[];
  if(trOn)SER.forEach((s,k)=>{if(tr.on!='all'&&+tr.on!==s.j)return;const xs=cat?s.vals.map((_,i)=>i+1):xNum;const ft=fitTrend(tr.type,xs,s.vals,tr);if(ft)fits.push({s,ft,xs})});
  const yLabW=Math.max(...niceTicks(vlo,vhi).t.map(v=>fmtN(v,c.dec).length))*fs*.62+10;
  const L=(horiz?Math.min(200,12+Math.max(...labs.map(l=>l.length))*fs*.58):yLabW)+(c.yl?fs*1.6:0)+8,R=16+legR,B=fs*2.6+(c.xl?fs*1.7:0)+legB,T=top+4,pw=W-L-R,ph=H-T-B;
  if(pw<40||ph<40)return o+'</svg>';
  const vr=axisRange(c,horiz?'x':'y',vlo,vhi,(c.zero&&c.type!='scatter')||['bar','hbar','stack','hstack','hist','area'].includes(c.type));
  let xr=null;if(!cat){xr=axisRange(c,'x',Math.min(...xNum.filter(v=>v!=null)),Math.max(...xNum.filter(v=>v!=null)),false)}
  const V=horiz?scaleOf(vr,L,L+pw):scaleOf(vr,T+ph,T);const X=cat?null:scaleOf(xr,L,L+pw);
  if(opts.meta)opts.meta.m={L,T,pw,ph,W,H,xr,yr:vr,cat,horiz};
  o+=`<defs><clipPath id="cp"><rect x="${L}" y="${T}" width="${pw}" height="${ph}"/></clipPath></defs>`;
  /* grid + value axis */
  const gl=(v,maj)=>horiz?`<line x1="${V(v)}" x2="${V(v)}" y1="${T}" y2="${T+ph}" stroke="${maj?'#e3e3e3':'#f2f2f2'}"/>`:`<line x1="${L}" x2="${L+pw}" y1="${V(v)}" y2="${V(v)}" stroke="${maj?'#e3e3e3':'#f2f2f2'}"/>`;
  if(c.gmin)minorOf(vr).forEach(v=>o+=gl(v,0));if(c.gmaj)vr.ticks.forEach(v=>o+=gl(v,1));
  if(xr){const gx=(v,maj)=>`<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${T+ph}" stroke="${maj?'#e3e3e3':'#f2f2f2'}"/>`;if(c.gmin)minorOf(xr).forEach(v=>o+=gx(v,0));if(c.gmaj)xr.ticks.forEach(v=>o+=gx(v,1))}
  vr.ticks.forEach(v=>o+=horiz?`<text x="${V(v)}" y="${T+ph+fs*1.4}" text-anchor="middle" font-size="${fs}" fill="#555">${fmtN(v,c.dec)}</text>`:`<text x="${L-6}" y="${V(v)+fs*.35}" text-anchor="end" font-size="${fs}" fill="#555">${fmtN(v,c.dec)}</text>`);
  if(xr)xr.ticks.forEach(v=>o+=`<text x="${X(v)}" y="${T+ph+fs*1.4}" text-anchor="middle" font-size="${fs}" fill="#555">${fmtN(v,c.dec)}</text>`);
  const z0=vr.lg?vr.lo:Math.min(Math.max(0,vr.lo),vr.hi);
  o+=horiz?`<line x1="${V(z0)}" x2="${V(z0)}" y1="${T}" y2="${T+ph}" stroke="#888"/>`:`<line x1="${L}" x2="${L+pw}" y1="${V(z0)}" y2="${V(z0)}" stroke="#888"/>`;
  o+=`<line x1="${L}" x2="${L}" y1="${T}" y2="${T+ph}" stroke="#bbb"/>`;
  /* category labels */
  const n=labs.length,band=(horiz?ph:pw)/Math.max(1,n);
  if(cat){const every=Math.ceil(n/Math.max(1,Math.floor((horiz?ph:pw)/(fs*(horiz?1.6:4)))));labs.forEach((l,i)=>{if(i%every)return;const t=l.length>16&&n>5?l.slice(0,14)+'…':l;o+=horiz?`<text x="${L-8}" y="${T+band*i+band/2+fs*.35}" text-anchor="end" font-size="${fs}" fill="#333">${e(t)}</text>`:`<text x="${L+band*i+band/2}" y="${T+ph+fs*1.4}" text-anchor="middle" font-size="${fs}" fill="#333">${e(t)}</text>`})}
  const posX=i=>cat?L+band*i+band/2:X(xNum[i]);
  o+=`<g clip-path="url(#cp)">`;
  if(['bar','hbar','stack','hstack','hist'].includes(c.type)){const bw=stacked||c.type=='hist'?band*(c.type=='hist'?.96:.62):band*.76/SER.length;
    labs.forEach((_,i)=>{let accP=0,accN=0;SER.forEach((s,j)=>{const v=s.vals[i];if(v==null)return;let a,b,pos;if(stacked){if(v>=0){a=accP;accP+=v;b=accP}else{a=accN;accN+=v;b=accN}pos=(horiz?T:L)+band*i+band*.19}else{a=z0;b=v;pos=(horiz?T:L)+band*i+(c.type=='hist'?band*.02:band*.12+bw*j)}
      const p1=V(a),p2=V(b);o+=horiz?`<rect x="${Math.min(p1,p2)}" y="${pos}" width="${Math.abs(p2-p1)}" height="${bw-1.5}" fill="${s.color}" rx="1.5"/>`:`<rect x="${pos}" y="${Math.min(p1,p2)}" width="${bw-1.5}" height="${Math.abs(p2-p1)}" fill="${s.color}" rx="1.5"/>`;
      if(c.labels)o+=horiz?`<text x="${Math.max(p1,p2)+4}" y="${pos+bw/2+fs*.3}" font-size="${fs*.9}" fill="#333">${fmtN(v,c.dec)}</text>`:`<text x="${pos+(bw-1.5)/2}" y="${stacked?(p1+p2)/2+fs*.3:Math.min(p1,p2)-4}" text-anchor="middle" font-size="${fs*.9}" fill="${stacked?'#fff':'#333'}">${fmtN(v,c.dec)}</text>`})})}
  else{SER.forEach(s=>{const pts=s.vals.map((v,i)=>v==null||(xNum&&!cat&&xNum[i]==null)?null:[posX(i),V(v),i]).filter(p=>p&&isFinite(p[1]));const ordered=cat?pts:pts.slice().sort((a,b)=>a[0]-b[0]);
    if(c.type!='scatter'&&ordered.length){let d='';if(c.type=='smooth'&&ordered.length>2){d='M'+ordered[0][0]+','+ordered[0][1];for(let i=0;i<ordered.length-1;i++){const p0=ordered[i-1]||ordered[i],p1=ordered[i],p2=ordered[i+1],p3=ordered[i+2]||p2;d+=` C${p1[0]+(p2[0]-p0[0])/6},${p1[1]+(p2[1]-p0[1])/6} ${p2[0]-(p3[0]-p1[0])/6},${p2[1]-(p3[1]-p1[1])/6} ${p2[0]},${p2[1]}`}}
      else if(c.type=='step'){d='M'+ordered.map((p,i)=>i?`${p[0]},${ordered[i-1][1]} L${p[0]},${p[1]}`:`${p[0]},${p[1]}`).join(' L')}else d='M'+ordered.map(p=>p[0]+','+p[1]).join(' L');
      if(c.type=='area')o+=`<path d="${d} L${ordered.at(-1)[0]},${V(z0)} L${ordered[0][0]},${V(z0)} Z" fill="${s.color}" fill-opacity=".22"/>`;o+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${c.lw}" stroke-linejoin="round" stroke-linecap="round"/>`}
    if(+c.ps>0)ordered.forEach(p=>o+=c.type=='scatter'?`<circle cx="${p[0]}" cy="${p[1]}" r="${c.ps}" fill="${s.color}" fill-opacity=".85" stroke="#fff" stroke-width="1"/>`:`<circle cx="${p[0]}" cy="${p[1]}" r="${Math.max(2,c.ps*.75)}" fill="#fff" stroke="${s.color}" stroke-width="${Math.max(1.5,c.lw*.8)}"/>`);
    if(c.labels)ordered.forEach(p=>o+=`<text x="${p[0]}" y="${p[1]-8}" text-anchor="middle" font-size="${fs*.9}" fill="#333">${fmtN(s.vals[p[2]],c.dec)}</text>`)})}
  /* trendlines */
  const eqs=[];fits.forEach(({s,ft})=>{if(ft.err){eqs.push({s,txt:ft.err,err:1});return}let d='';if(ft.pts){d='M'+ft.pts.map(([x,y])=>(cat?L+band*(x-1)+band/2:X(x))+','+V(y)).join(' L')}
    else{const x0=cat?.5:xr.lo,x1=cat?n+.5:xr.hi;const N=140;const segs=[];for(let k=0;k<=N;k++){const xx=xr&&xr.lg?10**(Math.log10(x0)+(Math.log10(x1)-Math.log10(x0))*k/N):x0+(x1-x0)*k/N,yy=ft.f(xx);if(!isFinite(yy)){segs.push(null);continue}const px=cat?L+band*(xx-1)+band/2:X(xx),py=V(yy);segs.push(isFinite(py)?[px,Math.max(T-ph*2,Math.min(T+ph*3,py))]:null)}let pen=false;segs.forEach(p=>{if(!p){pen=false;return}d+=(pen?' L':' M')+p[0]+','+p[1];pen=true})}
    o+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" ${tr.dash?'stroke-dasharray="6 4"':''} opacity=".9"/>`;eqs.push({s,txt:(tr.eq||ft.pts?ft.eq:'')+(tr.r2&&ft.r2!=null?(tr.eq?'   ':'')+'R² = '+ft.r2.toFixed(4):''),ft})});
  o+='</g>';
  if(eqs.length){let y=T+fs*1.4;eqs.forEach(q=>{if(!q.txt.trim())return;const w=q.txt.length*fs*.56+16;o+=`<rect x="${L+pw-w-6}" y="${y-fs*1.05}" width="${w}" height="${fs*1.55}" rx="4" fill="#fff" fill-opacity=".88" stroke="${q.s.color}" stroke-opacity=".5"/><text x="${L+pw-w/2-6}" y="${y}" text-anchor="middle" font-size="${fs*.95}" fill="${q.err?'#b3402d':'#222'}" font-weight="600">${e(q.txt)}</text>`;y+=fs*1.8})}
  if(opts.meta)opts.meta.fits=fits;
  const xl=horiz?c.yl:c.xl,yl=horiz?c.xl:c.yl;if(xl)o+=`<text x="${L+pw/2}" y="${H-legB-fs*.7}" text-anchor="middle" font-size="${fs*1.08}" font-weight="600" fill="#333">${e(xl)}</text>`;if(yl)o+=`<text transform="translate(${fs*1.2} ${T+ph/2}) rotate(-90)" text-anchor="middle" font-size="${fs*1.08}" font-weight="600" fill="#333">${e(yl)}</text>`;
  return o+legend()+'</svg>'}
function svgToPng(svg){const m=svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);const W=m?+m[1]:640,H=m?+m[2]:420;return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{try{const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;const g=cv.getContext('2d');g.scale(2,2);g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(img,0,0,W,H);res(cv.toDataURL('image/png'))}catch(e){rej(e)}};img.onerror=()=>rej(new Error('Couldn’t draw the chart'));img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})}
/* --- studio UI --- */
function chartModal(name){P.charts=P.charts||{};CH=name&&P.charts[name]?chMigrate(JSON.parse(JSON.stringify(P.charts[name]))):chNew();CH.name=name||null;CHTAB='setup';CHSEL=saveSelSnapshot();const mb=$('#mbox');mb.classList.add('wide','chstudio');paintChart(true);$('#modal').hidden=false;setTimeout(()=>{const i=$('.sheet input[data-r="1"][data-c="0"]');if(i&&!CH.name)i.focus()},50)}
function saveSelSnapshot(){const a=LASTBOX&&document.body.contains(LASTBOX)?LASTBOX:null;return a?{ta:a,s:a.selectionStart}:null}
function sheetHTML(){const c=CH,nc=cols(c);c.grid.forEach(r=>{while(r.length<nc)r.push('')});
  return`<table class="sheet"><thead><tr><th class="cn"></th>${Array.from({length:nc},(_,j)=>`<th class="cl${j==c.xcol?' isx':c.ycols.includes(j)?' isy':''}"><span>${colL(j)}</span><em>${j==c.xcol?'X':c.ycols.includes(j)?'Y':''}</em>${nc>2?`<button class="x" data-act="chdelcol" data-j="${j}" title="Delete column ${colL(j)}" aria-label="Delete column ${colL(j)}">×</button>`:''}</th>`).join('')}</tr></thead>
<tbody>${c.grid.map((r,i)=>`<tr class="${i==0?'hdr':''}"><td class="cn">${i==0?'':i}${i>0&&c.grid.length>2?`<button class="x" data-act="chdelrow" data-i="${i}" title="Delete row ${i}" aria-label="Delete row ${i}">×</button>`:''}</td>${r.map((v,j)=>`<td><input data-r="${i}" data-c="${j}" value="${esc(v)}" ${i&&j!=c.xcol?'inputmode="decimal"':''} aria-label="${colL(j)}${i+1}" ${i==0?`placeholder="${j==0?'Label':'Series'}"`:''} autocomplete="off" spellcheck="false"></td>`).join('')}</tr>`).join('')}</tbody></table>`}
function chOptsHTML(){const c=CH,nc=cols(c),hdr=c.grid[0];const sel=(k,opts,v)=>`<select data-cho="${k}">${opts.map(([a,b])=>`<option value="${a}" ${String(v)==String(a)?'selected':''}>${b}</option>`).join('')}</select>`;const inp=(k,ph,w)=>`<input data-cho="${k}" value="${esc(c[k])}" placeholder="${ph}" ${w?`style="width:${w}"`:''}>`;const chk=(k,l,v)=>`<label class="chk"><input type="checkbox" data-chb="${k}" ${v?'checked':''}> ${l}</label>`;
  const tabs=`<div class="seg chtabs" role="tablist">${[['setup','Setup'],['custom','Customize'],['axes','Axes & window'],['trend','Trendline']].map(([k,l])=>`<button role="tab" data-act="chtab" data-k="${k}" aria-pressed="${CHTAB==k}">${l}</button>`).join('')}</div>`;let b='';
  if(CHTAB=='setup')b=`<span class="olab">Chart type</span><div class="chtypes">${CHT.map(([k,l])=>`<button role="radio" aria-checked="${c.type==k}" data-act="chtype" data-k="${k}" title="${l}">${chIcon(k)}<span>${l}</span></button>`).join('')}</div>
<div class="g2"><div><label>X axis / labels (column)</label>${sel('xcol',Array.from({length:nc},(_,j)=>[j,colL(j)+(hdr[j]?' · '+hdr[j]:'')]),c.xcol)}</div><div><label>Chart size</label>${sel('size',[['land','Landscape'],['square','Square'],['wide','Wide']],c.size)}</div></div>
<span class="olab">Data columns (Y)</span><div class="chips">${Array.from({length:nc},(_,j)=>j).filter(j=>j!=c.xcol).map(j=>`<button class="chip" data-act="chycol" data-j="${j}" aria-pressed="${c.ycols.includes(j)}"><i class="sw" style="background:${c.colors[j]||CHPAL[c.ycols.indexOf(j)>=0?c.ycols.indexOf(j)%CHPAL.length:0]}"></i>${colL(j)}${hdr[j]?' · '+esc(hdr[j]):''}</button>`).join('')}</div>${c.type=='hist'?`<div style="max-width:200px"><label>Number of bins</label>${inp('bins','auto')}</div>`:''}`;
  else if(CHTAB=='custom')b=`<div class="g2"><div style="grid-column:1/-1"><label>Title</label>${inp('title','Chart title')}</div><div style="grid-column:1/-1"><label>Subtitle</label>${inp('sub','Optional')}</div>
<div><label>Legend</label>${sel('legend',[['bottom','Bottom'],['top','Top'],['right','Right'],['none','None']],c.legend)}</div><div><label>Text size</label>${sel('fs',[[10,'Small'],[12,'Medium'],[14,'Large'],[16,'Extra large']],c.fs)}</div>
<div><label>Point size</label>${sel('ps',[[0,'None'],[3,'Small'],[5,'Medium'],[7,'Large']],c.ps)}</div><div><label>Line width</label>${sel('lw',[[1.5,'Thin'],[2.5,'Medium'],[4,'Thick']],c.lw)}</div><div><label>Decimals</label>${sel('dec',[['','Auto'],[0,'0'],[1,'1'],[2,'2'],[3,'3']],c.dec)}</div></div>
<div class="chopts">${chk('labels','Show values',c.labels)}</div><span class="olab">Colors</span><div class="chcolors">${(c.type=='pie'||c.type=='donut'?chData(c).rows.map((r,i)=>['p'+i,String(r[c.xcol]||'Item '+(i+1)),CHPAL[i%CHPAL.length]]):c.ycols.filter(j=>j!=c.xcol).map((j,k)=>[j,hdr[j]||colL(j),CHPAL[k%CHPAL.length]])).map(([k,l,d])=>`<label class="chc"><input type="color" data-chcol="${k}" value="${c.colors[k]||d}"> ${esc(l)}</label>`).join('')}</div>`;
  else if(CHTAB=='axes')b=`<div class="g2"><div><label>Horizontal axis title</label>${inp('xl','Like “Year”')}</div><div><label>Vertical axis title</label>${inp('yl','Like “Colonies”')}</div></div>
<span class="olab">Window (leave blank for auto)</span><div class="g4"><div><label>X min</label>${inp('xmin','auto')}</div><div><label>X max</label>${inp('xmax','auto')}</div><div><label>Y min</label>${inp('ymin','auto')}</div><div><label>Y max</label>${inp('ymax','auto')}</div><div><label>X step</label>${inp('xstep','auto')}</div><div><label>Y step</label>${inp('ystep','auto')}</div></div>
<div class="chopts">${chk('xlog','Log scale X',c.xlog)}${chk('ylog','Log scale Y',c.ylog)}${chk('zero','Start at zero',c.zero)}${chk('gmaj','Major gridlines',c.gmaj)}${chk('gmin','Minor gridlines',c.gmin)}</div><p class="mute" style="font-size:12.5px;margin:8px 0 0">Tip: scroll on the chart to zoom, drag to move around. Double-click it to reset.</p>`;
  else{const t=c.trend;b=`<p class="mute" style="font-size:13px;margin:0 0 8px">Fit a line or curve to your data. Works best with Scatter or Line charts.</p><div class="g2"><div><label>Type</label>${`<select data-chtr="type">${TRT.map(([a,l])=>`<option value="${a}" ${t.type==a?'selected':''}>${l}</option>`).join('')}</select>`}</div>
${t.type=='poly'?`<div><label>Degree</label><select data-chtr="deg">${[2,3,4,5,6].map(d=>`<option ${+t.deg==d?'selected':''}>${d}</option>`).join('')}</select></div>`:t.type=='ma'?`<div><label>Period</label><select data-chtr="per">${[2,3,4,5,6,8,10,12].map(d=>`<option ${+t.per==d?'selected':''}>${d}</option>`).join('')}</select></div>`:'<div></div>'}
<div><label>Apply to</label><select data-chtr="on"><option value="all">All data columns</option>${c.ycols.filter(j=>j!=c.xcol).map(j=>`<option value="${j}" ${String(t.on)==String(j)?'selected':''}>${colL(j)}${hdr[j]?' · '+esc(hdr[j]):''}</option>`).join('')}</select></div></div>
<div class="chopts"><label class="chk"><input type="checkbox" data-chtb="eq" ${t.eq?'checked':''}> Show equation</label><label class="chk"><input type="checkbox" data-chtb="r2" ${t.r2?'checked':''}> Show R²</label><label class="chk"><input type="checkbox" data-chtb="dash" ${t.dash?'checked':''}> Dashed line</label></div><div id="chstats" class="chstats"></div>`}
  return tabs+`<div class="chopt">${b}</div>`}
function chStats(){const el=$('#chstats');if(!el)return;const meta={};chartSVG(CH,{meta});const f=meta.fits||[];el.innerHTML=f.length?f.map(({s,ft})=>ft.err?`<div class="cst"><b style="color:${s.color}">${esc(s.name)}</b><span class="err">${esc(ft.err)}</span></div>`:`<div class="cst"><b style="color:${s.color}">${esc(s.name)}</b><code>${esc(ft.eq)}</code>${ft.r2!=null?`<code>R² = ${ft.r2.toFixed(5)}</code>`:''}<button class="chip" data-act="chcopyeq" data-t="${esc(ft.eq+(ft.r2!=null?'   R² = '+ft.r2.toFixed(5):''))}">Copy</button></div>`).join(''):'<p class="mute" style="font-size:13px;margin:6px 0 0">Pick a trendline type to see its equation and R².</p>'}
function paintChart(full){const c=CH;const prev=$('#chprev');if(!full&&prev){prev.innerHTML=chartSVG(c);chStats();return}
  $('#mbox').innerHTML=`<div class="chhead"><div><h2 style="font-size:24px;margin:0">${c.name?'Edit chart':'Chart studio'}</h2><p class="mute" style="margin:2px 0 0;font-size:13px">Type in the sheet or paste cells from Google Sheets or Excel. Row 1 is the column names.</p></div><div class="row"><button class="ghost sm" data-act="chdl">PNG</button><button class="ghost sm" data-act="chsvg">SVG</button><button class="ghost sm" data-act="chcsv">CSV</button><button class="btn sm" data-act="chinsert">${c.name?'Update chart':'Insert into paper'}</button><button class="x" data-act="closem" aria-label="Close">×</button></div></div>
<div class="chwrap"><div class="chleft"><div class="row sheettb"><button class="ghost sm" data-act="chaddrow">+ Row</button><button class="ghost sm" data-act="chaddcol">+ Column</button><button class="ghost sm" data-act="chimport">Import CSV</button><span class="sp"></span><button class="linkb" data-act="chsample">Example data</button><button class="linkb" data-act="chclear" style="color:var(--bad)">Clear</button></div><div class="sheetwrap">${sheetHTML()}</div></div>
<div class="chright"><div class="chview"><div id="chprev" class="chprev" title="Scroll to zoom · drag to move · double-click to reset">${chartSVG(c)}</div><div class="chzoom"><button data-act="chzoom" data-d="1" title="Zoom in" aria-label="Zoom in">+</button><button data-act="chzoom" data-d="-1" title="Zoom out" aria-label="Zoom out">−</button><button data-act="chwinreset" title="Reset window" aria-label="Reset window">⟲</button></div></div>${chOptsHTML()}</div></div>`;chStats()}
function chRefreshOpts(){const r=$('.chright');if(!r)return;const v=r.querySelector('.chview');r.innerHTML='';r.appendChild(v);r.insertAdjacentHTML('beforeend',chOptsHTML());chStats()}
function chIcon(k){const s='stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"';const I={bar:`<path d="M4 20V11M9.5 20V5M15 20v-7M20.5 20V8" ${s} stroke-width="3"/>`,hbar:`<path d="M4 5h9M4 10h15M4 15h7M4 20h12" ${s} stroke-width="3"/>`,stack:`<path d="M6 20v-6M12 20v-8M18 20v-4" ${s} stroke-width="3.2"/><path d="M6 14V9M12 12V5M18 16v-6" stroke="currentColor" stroke-width="3.2" opacity=".45"/>`,hstack:`<path d="M4 6h6M4 12h8M4 18h4" ${s} stroke-width="3.2"/><path d="M10 6h6M12 12h7M8 18h8" stroke="currentColor" stroke-width="3.2" opacity=".45"/>`,line:`<path d="M3 18l5-6 4 3 8-10" ${s} stroke-width="2.2"/>`,smooth:`<path d="M3 18c3-8 6-8 9-4s6 2 9-9" ${s} stroke-width="2.2"/>`,step:`<path d="M3 18h5v-5h5v-4h5V5h3" ${s} stroke-width="2"/>`,area:`<path d="M3 19l5-7 4 3 8-9v13H3z" fill="currentColor" opacity=".35"/><path d="M3 19l5-7 4 3 8-9" ${s}/>`,pie:`<circle cx="12" cy="12" r="8.5" ${s}/><path d="M12 12V3.5M12 12l7 5" ${s}/>`,donut:`<circle cx="12" cy="12" r="8.5" ${s}/><circle cx="12" cy="12" r="4" ${s}/>`,scatter:`<circle cx="6" cy="16" r="1.8" fill="currentColor"/><circle cx="10" cy="11" r="1.8" fill="currentColor"/><circle cx="14" cy="13" r="1.8" fill="currentColor"/><circle cx="18" cy="6" r="1.8" fill="currentColor"/>`,hist:`<path d="M3 20V14h4V8h4v4h4V5h4v15" ${s}/>`};return`<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`}
/* window zoom/pan on preview */
function chWinMeta(){const meta={};chartSVG(CH,{meta});return meta.m}
function chZoomAt(f,fx,fy){const m=chWinMeta();if(!m)return;const c=CH;const zoomAx=(r,key,frac)=>{if(!r)return;if(r.lg){const a=Math.log10(r.lo),b=Math.log10(r.hi),p=a+(b-a)*frac;c[key+'min']=String(+(10**(p-(p-a)*f)).toPrecision(6));c[key+'max']=String(+(10**(p+(b-p)*f)).toPrecision(6))}else{const p=r.lo+(r.hi-r.lo)*frac;c[key+'min']=String(+(p-(p-r.lo)*f).toPrecision(6));c[key+'max']=String(+(p+(r.hi-p)*f).toPrecision(6))}};
  if(m.horiz)zoomAx(m.yr,'x',fx);else{zoomAx(m.yr,'y',1-fy);if(m.xr)zoomAx(m.xr,'x',fx)}c.xstep='';c.ystep='';paintChart()}
let CHDRAG=null;
document.addEventListener('wheel',e=>{const p=e.target.closest&&e.target.closest('#chprev');if(!p||!CH)return;e.preventDefault();const svg=p.querySelector('svg');const r=svg.getBoundingClientRect();const m=chWinMeta();if(!m)return;const sx=m.W/r.width,sy=m.H/r.height;const fx=Math.min(1,Math.max(0,((e.clientX-r.left)*sx-m.L)/m.pw)),fy=Math.min(1,Math.max(0,((e.clientY-r.top)*sy-m.T)/m.ph));chZoomAt(e.deltaY>0?1.15:1/1.15,fx,fy);if(CHTAB=='axes')chRefreshOpts()},{passive:false});
document.addEventListener('pointerdown',e=>{const p=e.target.closest&&e.target.closest('#chprev');if(!p||!CH)return;const m=chWinMeta();if(!m)return;CHDRAG={x:e.clientX,y:e.clientY,m,r:p.querySelector('svg').getBoundingClientRect()};p.setPointerCapture&&p.setPointerCapture(e.pointerId)});
document.addEventListener('pointermove',e=>{if(!CHDRAG||!CH)return;const {m,r}=CHDRAG;const dx=(e.clientX-CHDRAG.x)*m.W/r.width,dy=(e.clientY-CHDRAG.y)*m.H/r.height;if(Math.abs(dx)+Math.abs(dy)<3)return;CHDRAG.x=e.clientX;CHDRAG.y=e.clientY;const c=CH;
  const pan=(rg,key,dpx,len)=>{if(!rg)return;if(rg.lg){const a=Math.log10(rg.lo),b=Math.log10(rg.hi),d=-(dpx/len)*(b-a);c[key+'min']=String(+(10**(a+d)).toPrecision(6));c[key+'max']=String(+(10**(b+d)).toPrecision(6))}else{const d=-(dpx/len)*(rg.hi-rg.lo);c[key+'min']=String(+(rg.lo+d).toPrecision(6));c[key+'max']=String(+(rg.hi+d).toPrecision(6))}};
  if(m.horiz)pan(m.yr,'x',dx,m.pw);else{pan(m.yr,'y',-dy,m.ph);if(m.xr)pan(m.xr,'x',dx,m.pw)}CHDRAG.m=chWinMeta();paintChart()});
document.addEventListener('pointerup',()=>{if(CHDRAG){CHDRAG=null;if(CHTAB=='axes')chRefreshOpts()}});
document.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('#chprev')&&CH){['xmin','xmax','ymin','ymax','xstep','ystep'].forEach(k=>CH[k]='');paintChart();if(CHTAB=='axes')chRefreshOpts()}});
/* sheet keyboard + paste */
document.addEventListener('keydown',e=>{const t=e.target;if(!CH||!t.dataset||t.dataset.r==null||!t.closest('.sheet'))return;const r=+t.dataset.r,c=+t.dataset.c;let nr=r,nc=c;
  if(e.key=='Enter'){e.preventDefault();nr=r+1;if(nr>=CH.grid.length){CH.grid.push(Array(cols(CH)).fill(''));$('.sheetwrap').innerHTML=sheetHTML()}}
  else if(e.key=='ArrowDown')nr=r+1;else if(e.key=='ArrowUp')nr=r-1;else if(e.key=='ArrowLeft'&&t.selectionStart===0&&t.selectionEnd===0)nc=c-1;else if(e.key=='ArrowRight'&&t.selectionStart===t.value.length)nc=c+1;else return;
  const n=$(`.sheet input[data-r="${nr}"][data-c="${nc}"]`);if(n){e.preventDefault();n.focus();n.select()}});
document.addEventListener('paste',e=>{const t=e.target;if(!CH||!t.dataset||t.dataset.r==null||!t.closest('.sheet'))return;const txt=(e.clipboardData||window.clipboardData).getData('text');if(!/[\t\n]/.test(txt.trim()))return;e.preventDefault();
  const rows=txt.replace(/\r/g,'').replace(/\n$/,'').split('\n').map(l=>l.includes('\t')?l.split('\t'):l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.replace(/^"|"$/g,'')));const r0=+t.dataset.r,c0=+t.dataset.c;
  rows.forEach((row,i)=>{while(CH.grid.length<=r0+i)CH.grid.push(Array(cols(CH)).fill(''));row.forEach((v,j)=>{const rr=CH.grid[r0+i];while(rr.length<=c0+j)CH.grid.forEach(x=>x.push(''));rr[c0+j]=v.trim()})});
  const nc=cols(CH);if(CH.ycols.length<=1&&nc>2)CH.ycols=Array.from({length:nc},(_,j)=>j).filter(j=>j!=CH.xcol);$('.sheetwrap').innerHTML=sheetHTML();paintChart();chRefreshOpts();toast(`Pasted ${rows.length} rows`)});
document.addEventListener('focusin',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.bv!=null)LASTBOX=t});
document.addEventListener('dblclick',e=>{const im=e.target.closest&&e.target.closest('#ed img[data-chart]');if(im&&P&&P.charts&&P.charts[im.dataset.chart]){e.preventDefault();chartModal(im.dataset.chart)}});
function chToCSV(){return CH.grid.map(r=>r.map(v=>/[",\n]/.test(v)?'"'+String(v).replace(/"/g,'""')+'"':v).join(',')).join('\n')}
async function chInsert(){try{await chInsert2()}catch(e){console.error(e);toast('Couldn’t add the chart: '+(e.message||e))}}
function insertDocsHTML(html){const ed=$('#ed');if(!ed)return false;ed.focus();let r=null;const s=getSelection();if(EDR&&ed.contains(EDR.commonAncestorContainer))r=EDR;else if(s.rangeCount&&ed.contains(s.getRangeAt(0).commonAncestorContainer))r=s.getRangeAt(0);
  const tpl=document.createElement('template');tpl.innerHTML=html;const frag=tpl.content;
  if(r){let blk=r.startContainer;while(blk&&blk.parentNode!==ed)blk=blk.parentNode;if(blk&&blk.nodeType==1&&!blk.textContent.trim()&&!blk.querySelector('img,.eqn'))blk.replaceWith(frag);else if(blk)blk.after(frag);else ed.appendChild(frag)}else ed.appendChild(frag);
  const sp=document.createElement('p');sp.innerHTML='<br>';const last=ed.lastElementChild;if(last&&last.querySelector&&last.querySelector('img[data-chart]'))ed.appendChild(sp);syncEd();return true}
async function chInsert2(){const c=CH;if(!c)return;const svg=chartSVG(c);let png;try{png=await svgToPng(svg)}catch(e){png='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}P.images=P.images||{};P.charts=P.charts||{};
  let nm=c.name;if(!nm){let k=1;while(P.images['chart-'+k+'.png'])k++;nm='chart-'+k+'.png'}const spec={...c,name:nm};P.charts[nm]=spec;P.images[nm]=png;const editing=!!c.name;
  $('#modal').hidden=true;$('#mbox').classList.remove('wide','chstudio');CH=null;
  if(editing){if(P.mode=='docs'){const ed=$('#ed');ed.querySelectorAll(`img[data-chart="${CSS.escape(nm)}"]`).forEach(im=>im.src=png);syncEd()}touch();refreshPreview();toast('Chart updated');return}
  const cap=c.title||'Chart';
  if(P.mode=='docs'){insertDocsHTML(`<p style="text-align: center;"><img class="dimg" data-chart="${esc(nm)}" src="${png}" alt="${esc(cap)}"></p>`)}
  else if(P.mode=='md'){touch();if(!$('#mded'))renderEditor();mdBlockIns('![]('+nm+')')}
  else if(P.mode=='code'){touch();if(!$('#codeed'))renderEditor();blockCode(`\\begin{figure}[h]\n  \\centering\n  \\includegraphics[width=0.8\\textwidth]{${nm}}\n  \\caption{${cap.replace(/[{}%&#_$]/g,m=>'\\'+m)}}\n\\end{figure}`)}
  else{let ta=CHSEL&&CHSEL.ta&&document.body.contains(CHSEL.ta)?CHSEL.ta:null;let i=ta?+ta.dataset.bv:P.boxes.findIndex(b=>/body|result|data|evidence/i.test(b.k));if(i<0)i=Math.max(0,P.boxes.length-1);const b=P.boxes[i];const pos=ta?CHSEL.s:b.v.length;b.v=(b.v.slice(0,pos).replace(/\s*$/,'')+'\n\n![]('+nm+')\n\n'+b.v.slice(pos).replace(/^\s*/,'')).trim();touch();renderEditor()}
  toast('Chart added. Double-click it in Docs style to edit.')}
const CHACT={
chartnew:()=>chartModal(null),
chtab:b=>{CHTAB=b.dataset.k;chRefreshOpts()},
chtype:b=>{CH.type=b.dataset.k;if(['scatter','line','smooth'].includes(CH.type)===false&&CH.trend.type!='none'&&['stack','hstack','hist','pie','donut'].includes(CH.type))CH.trend.type='none';paintChart();chRefreshOpts()},
chycol:b=>{const j=+b.dataset.j;const i=CH.ycols.indexOf(j);if(i>=0)CH.ycols.splice(i,1);else CH.ycols.push(j);CH.ycols.sort((a,b)=>a-b);$('.sheetwrap').innerHTML=sheetHTML();paintChart();chRefreshOpts()},
chaddrow:()=>{CH.grid.push(Array(cols(CH)).fill(''));$('.sheetwrap').innerHTML=sheetHTML();const n=$(`.sheet input[data-r="${CH.grid.length-1}"][data-c="0"]`);if(n)n.focus()},
chdelrow:b=>{CH.grid.splice(+b.dataset.i,1);$('.sheetwrap').innerHTML=sheetHTML();paintChart()},
chaddcol:()=>{const j=cols(CH);CH.grid.forEach((r,i)=>{while(r.length<j)r.push('');r.push(i==0?'Series '+j:'')});CH.ycols.push(j);$('.sheetwrap').innerHTML=sheetHTML();paintChart();chRefreshOpts()},
chdelcol:b=>{const j=+b.dataset.j;CH.grid.forEach(r=>r.splice(j,1));CH.ycols=CH.ycols.filter(x=>x!=j).map(x=>x>j?x-1:x);if(CH.xcol==j)CH.xcol=0;else if(CH.xcol>j)CH.xcol--;const nc={};Object.entries(CH.colors).forEach(([k,v])=>{if(/^\d+$/.test(k)){const n=+k;if(n<j)nc[n]=v;else if(n>j)nc[n-1]=v}else nc[k]=v});CH.colors=nc;$('.sheetwrap').innerHTML=sheetHTML();paintChart();chRefreshOpts()},
chsample:()=>{const sc=['scatter','line','smooth','step'].includes(CH.type);Object.assign(CH,sc?{grid:[['Hours studied','Test score','Practice score'],['1','62','58'],['2','68','63'],['3','71','70'],['4','79','74'],['5','83','80'],['6','88','84'],['7','90','89'],['8','94','91']],xl:'Hours studied',yl:'Score',ycols:[1,2],xcol:0,trend:{...CH.trend,type:CH.trend.type=='none'?'linear':CH.trend.type}}:CH.type=='pie'||CH.type=='donut'?{grid:[['Activity','Hours'],['Sleep','8'],['School','7'],['Homework','3'],['Sports','2'],['Free time','4']],ycols:[1],xcol:0,title:CH.title||'A school day'}:CH.type=='hist'?{grid:[['Student','Score'],...[72,85,91,64,78,88,95,70,82,76,69,90,84,77,81,73,93,87,79,66].map((v,i)=>['S'+(i+1),String(v)])],ycols:[1],xcol:0,title:CH.title||'Test scores',xl:'Score range',yl:'Students'}:{grid:[['Season','2023','2024'],['Spring','42','38'],['Summer','55','61'],['Fall','47','50'],['Winter','30','34']],xl:'Season',yl:'Colonies',ycols:[1,2],xcol:0});paintChart(true)},
chclear:b=>{if(!confirmBtn(b,'Click again to clear'))return;CH.grid=[['Label','Series 1'],['',''],['',''],['',''],['','']];CH.ycols=[1];CH.xcol=0;paintChart(true)},
chimport:()=>{const i=document.createElement('input');i.type='file';i.accept='.csv,.tsv,.txt';i.onchange=async()=>{const f=i.files[0];if(!f)return;const t=await f.text();const sep=t.includes('\t')?'\t':',';CH.grid=t.replace(/\r/g,'').trim().split('\n').map(l=>sep=='\t'?l.split('\t'):l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.replace(/^"|"$/g,'').replace(/""/g,'"')));const nc=cols(CH);CH.grid.forEach(r=>{while(r.length<nc)r.push('')});CH.xcol=0;CH.ycols=Array.from({length:nc},(_,j)=>j).filter(j=>j>0);paintChart(true);toast('Imported '+(CH.grid.length-1)+' rows')};i.click()},
chzoom:b=>{chZoomAt(+b.dataset.d>0?1/1.25:1.25,.5,.5);if(CHTAB=='axes')chRefreshOpts()},
chwinreset:()=>{['xmin','xmax','ymin','ymax','xstep','ystep'].forEach(k=>CH[k]='');paintChart();if(CHTAB=='axes')chRefreshOpts()},
chcopyeq:b=>copy(null,b.dataset.t),
chinsert:()=>chInsert(),
chdl:async()=>{try{const png=await svgToPng(chartSVG(CH));const a=document.createElement('a');a.href=png;a.download=(CH.title||'chart').replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.png';a.click()}catch(e){toast(e.message)}},
chsvg:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([chartSVG(CH)],{type:'image/svg+xml'}));a.download=(CH.title||'chart').replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.svg';a.click()},
chcsv:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([chToCSV()],{type:'text/csv'}));a.download=(CH.title||'chart-data').replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.csv';a.click()}};
function chInput(t){if(!CH||!t.closest)return false;if(t.closest('.sheet')&&t.dataset.r!=null){const r=+t.dataset.r,c=+t.dataset.c;CH.grid[r][c]=t.value;if(r==0){const th=null}paintChart();return true}
  if(t.dataset.cho){const k=t.dataset.cho;CH[k]=['xcol','fs','ps','lw'].includes(k)?+t.value:t.value;if(k=='xcol'){CH.ycols=CH.ycols.filter(j=>j!=CH.xcol);if(!CH.ycols.length)CH.ycols=Array.from({length:cols(CH)},(_,j)=>j).filter(j=>j!=CH.xcol).slice(0,1);$('.sheetwrap').innerHTML=sheetHTML();paintChart();chRefreshOpts();return true}paintChart();return true}
  if(t.dataset.chtr){CH.trend[t.dataset.chtr]=t.value;paintChart();if(t.dataset.chtr=='type')chRefreshOpts();return true}
  if(t.dataset.chcol!=null){CH.colors[t.dataset.chcol]=t.value;paintChart();return true}
  if(t.dataset.chb){CH[t.dataset.chb]=t.checked;paintChart();return true}if(t.dataset.chtb){CH.trend[t.dataset.chtb]=t.checked;paintChart();return true}return false}

/* ---------- import a PDF, Word, text or LaTeX file ---------- */
const IMP_ACCEPT='.docx,.pdf,.txt,.md,.markdown,.tex,.html,.htm';
function loadMammoth(){if(window.mammoth)return Promise.resolve(window.mammoth);return new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js';s.onload=()=>window.mammoth?res(window.mammoth):rej(new Error('Couldn’t load the Word reader'));s.onerror=()=>rej(new Error('Couldn’t load the Word reader. Check your internet and try again.'));document.head.appendChild(s)})}
const KEEPT=new Set(['P','H1','H2','H3','H4','B','STRONG','I','EM','U','UL','OL','LI','BLOCKQUOTE','IMG','BR','TABLE','THEAD','TBODY','TR','TD','TH','SUP','SUB','A','SPAN','HR']);
function cleanHTML(html){const d=document.createElement('div');d.innerHTML=html;
  const walk=el=>{[...el.children].forEach(c=>{const t=c.tagName;if(/^(SCRIPT|STYLE|META|LINK|IFRAME|OBJECT|EMBED|FORM|INPUT|BUTTON|SVG|NOSCRIPT|TITLE|HEAD)$/.test(t)){c.remove();return}walk(c);
    if(!KEEPT.has(t)){if(/^(DIV|SECTION|ARTICLE|MAIN|HEADER|FOOTER|FIGURE)$/.test(t)&&c.textContent.trim()&&![...c.children].some(x=>/^(P|H\d|UL|OL|TABLE|BLOCKQUOTE|DIV)$/.test(x.tagName))){const p=document.createElement('p');while(c.firstChild)p.appendChild(c.firstChild);c.replaceWith(p)}else c.replaceWith(...c.childNodes);return}
    const al=(c.getAttribute('style')||'').match(/text-align:\s*center/);const src=c.getAttribute('src'),href=c.getAttribute('href'),cs=c.getAttribute('colspan');[...c.attributes].forEach(a=>c.removeAttribute(a.name));
    if(t=='IMG'){if(src&&/^(data:image\/|https:)/.test(src)){c.setAttribute('src',src);c.className='dimg'}else c.remove()}if(t=='A'&&href&&/^https?:/.test(href))c.setAttribute('href',href);if(cs)c.setAttribute('colspan',cs);if(al&&/^(P|H\d)$/.test(t))c.setAttribute('style','text-align: center;');
    if(t=='SPAN')c.replaceWith(...c.childNodes);if(t=='H4'){const h=document.createElement('h3');while(c.firstChild)h.appendChild(c.firstChild);c.replaceWith(h)}})};
  walk(d);d.querySelectorAll('p,li,h1,h2,h3').forEach(p=>{if(!p.textContent.trim()&&!p.querySelector('img'))p.remove()});return d.innerHTML}
async function docxToHTML(buf){const m=await loadMammoth();const r=await m.convertToHtml({arrayBuffer:buf},{styleMap:["p[style-name='Title'] => h1:fresh","p[style-name='Subtitle'] => h3:fresh","p[style-name='Heading 1'] => h2:fresh","p[style-name='Heading 2'] => h3:fresh","p[style-name='Quote'] => blockquote:fresh"],convertImage:m.images.imgElement(im=>im.read('base64').then(b=>({src:'data:'+im.contentType+';base64,'+b})))});return cleanHTML(r.value)}
async function pdfToHTML(buf,onProg){const lib=await loadPdfLib();const doc=await lib.getDocument({data:buf}).promise;const N=Math.min(doc.numPages,150);const L=[];
  for(let n=1;n<=N;n++){if(onProg)onProg(n,N);const pg=await doc.getPage(n);const vp=pg.getViewport({scale:1});const tc=await pg.getTextContent();let fonts={};try{await pg.getOperatorList();tc.items.forEach(it=>{if(it.fontName&&!(it.fontName in fonts)){let nm='';try{nm=pg.commonObjs.get(it.fontName).name||''}catch(_){}fonts[it.fontName]=nm}})}catch(_){}
    const its=tc.items.filter(it=>it.str!=null).map(it=>{const tr=it.transform;return{s:it.str,x:tr[4],y:tr[5],h:Math.abs(tr[3])||Math.hypot(tr[2],tr[3])||10,w:it.width||0,b:/bold|black|heavy|semibold/i.test(fonts[it.fontName]||''),i:/italic|oblique/i.test(fonts[it.fontName]||''),eol:it.hasEOL}});
    its.sort((a,b)=>b.y-a.y||a.x-b.x);let cur=null;
    its.forEach(it=>{if(!it.s.trim()&&!cur)return;if(cur&&Math.abs(it.y-cur.y)<=Math.max(2,cur.h*.45)){cur.parts.push(it)}else{cur={y:it.y,h:it.h,parts:[it],page:n,pw:vp.width,ph:vp.height};L.push(cur)}});}
  if(!L.length)throw new Error('This PDF has no text in it (it’s probably a scan), so there’s nothing to edit.');
  L.forEach(l=>{l.parts.sort((a,b)=>a.x-b.x);let t='',lastEnd=null;l.parts.forEach(p=>{if(lastEnd!=null&&p.x-lastEnd>p.h*.18&&!/\s$/.test(t)&&!/^\s/.test(p.s))t+=' ';let s=esc(p.s);if(p.b&&p.s.trim())s='<b>'+s+'</b>';if(p.i&&p.s.trim())s='<i>'+s+'</i>';t+=s;lastEnd=p.x+p.w});l.html=t.replace(/<\/b><b>|<\/i><i>/g,'').trim();l.text=l.parts.map(p=>p.s).join('').replace(/\s+/g,' ').trim();l.x0=l.parts[0].x;const lp=l.parts[l.parts.length-1];l.x1=lp.x+lp.w;l.h=Math.max(...l.parts.map(p=>p.h));l.bold=l.parts.filter(p=>p.s.trim()).every(p=>p.b)});
  const keyOf=t=>t.replace(/\d+/g,'#').toLowerCase();const edge=L.filter(l=>l.y>l.ph-60||l.y<55);const cnt={};edge.forEach(l=>{cnt[keyOf(l.text)]=(cnt[keyOf(l.text)]||0)+1});
  const body=L.filter(l=>l.text&&!(((l.y>l.ph-60)||(l.y<55))&&(/^\d+$/.test(l.text)||/^[\w.'’-]+\s+\d+$/.test(l.text)||(N>2&&cnt[keyOf(l.text)]>=Math.min(3,N-1)))));
  const sizes=body.flatMap(l=>Array(Math.max(1,Math.min(l.text.length,200))).fill(Math.round(l.h*2)/2)).sort((a,b)=>a-b);const bh=sizes[Math.floor(sizes.length/2)]||11;
  const xs={};body.filter(l=>Math.abs(l.h-bh)<.6).forEach(l=>{const k=Math.round(l.x0/2)*2;xs[k]=(xs[k]||0)+l.text.length});const left=+Object.entries(xs).sort((a,b)=>b[1]-a[1])[0]?.[0]||72;
  const rights=body.filter(l=>Math.abs(l.h-bh)<.6).map(l=>l.x1).sort((a,b)=>a-b);const right=rights[Math.floor(rights.length*.9)]||540;
  const out=[];let para=null,prev=null;
  const flush=()=>{if(para){out.push(para.tag=='p'?`<p${para.c?' style="text-align: center;"':''}>${para.h}</p>`:`<${para.tag}>${para.h}</${para.tag}>`);para=null}};
  body.forEach(l=>{const big=l.h>bh*1.18,mid=(l.x0+l.x1)/2,pw=l.pw,center=Math.abs(mid-pw/2)<18&&l.x0>left+25&&(l.x1-l.x0)<(right-left)*.8;
    const gap=prev&&prev.page==l.page?prev.y-l.y:null,lh=bh*1.25;const indented=l.x0>left+12&&!center;
    const head=(big||(l.bold&&l.text.length<90&&!/[.,;:]$/.test(l.text)));const tag=big?(l.h>bh*1.6?'h1':'h2'):head?'h3':'p';
    const prevShort=prev&&prev.x1<right-35;const bigGap=gap!=null&&gap>Math.max(lh*1.55,(prev&&prev.lsp||lh)*1.35);
    const newPara=!para||tag!='p'||para.tag!='p'||indented||center!=para.c||bigGap||(prev&&prev.x1<right-Math.max(80,(right-left)*.22))||(prevShort&&/[.!?:"”’)]$/.test(prev.text))||(prev&&prev.page!=l.page&&prevShort);
    if(prev&&gap!=null&&gap>0&&gap<lh*3)l.lsp=gap;else l.lsp=prev&&prev.lsp;
    if(newPara){flush();para={tag,h:l.html,c:center}}else{const joinHy=/[A-Za-z]-$/.test(para.h)&&/^[a-z]/.test(l.text);para.h=joinHy?para.h.slice(0,-1)+l.html:para.h+' '+l.html}
    if(tag!='p'){flush()}prev=l});flush();return{html:out.join(''),pages:doc.numPages}}
function txtToHTML(t){return String(t).replace(/\r/g,'').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>`<p>${esc(p).replace(/\n/g,' ')}</p>`).join('')}
function pullHeading(p,html){const d=document.createElement('div');d.innerHTML=html;const ps=[...d.children].filter(x=>x.textContent.trim());const tx=x=>x.textContent.replace(/\s+/g,' ').trim();
  const dateRe=/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}\b|\b\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/i;
  if(ps.length>=5&&ps.slice(0,4).every(x=>tx(x).length<70&&x.tagName=='P')&&dateRe.test(tx(ps[3]))){p.head={name:tx(ps[0]),teacher:tx(ps[1]),course:tx(ps[2]),date:tx(ps[3])};ps.slice(0,4).forEach(x=>x.remove());const t=ps[4];if(t&&tx(t).length<140&&((t.getAttribute('style')||'').includes('center')||/^H[12]$/.test(t.tagName)||!/[.!?]$/.test(tx(t)))){p.title=tx(t);t.remove()}p.fmt='mla';return d.innerHTML}
  const f=ps[0];if(f&&(/^H1$/.test(f.tagName)||((f.getAttribute('style')||'').includes('center')&&tx(f).length<140))){p.title=tx(f);f.remove()}return d.innerHTML}
function importPick(){const i=document.createElement('input');i.type='file';i.accept=IMP_ACCEPT;i.onchange=()=>{if(i.files[0])importFile(i.files[0])};i.click()}
async function importFile(file){const nm=file.name||'file',ext=(nm.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()||'';
  if(ext=='doc')return toast('Old .doc files can’t be read. In Word, choose File → Save As → .docx, then upload that.');
  if(!['docx','pdf','txt','md','markdown','tex','html','htm'].includes(ext))return toast('Upload a PDF, Word (.docx), text, Markdown, LaTeX or HTML file.');
  if(file.size>40*1024*1024)return toast('That file is over 40 MB. Try a smaller one.');
  const box=$('#mbox');box.innerHTML=`<h2 style="font-size:22px;margin:0 0 8px">Opening ${esc(nm)}…</h2><p class="mute" id="impst" style="margin:0">Reading your file. This stays on your device.</p><div class="impbar"><i id="impfill"></i></div>`;$('#modal').hidden=false;
  try{const p=newPaper('docs');p.name=nm.replace(/\.[a-z0-9]+$/i,'');p.boxes=[];let html='';
    if(ext=='tex'){p.mode='code';p.code=await file.text();P=p;parseCodeHead();P=null}
    else if(ext=='docx')html=await docxToHTML(await file.arrayBuffer());
    else if(ext=='pdf'){const r=await pdfToHTML(await file.arrayBuffer(),(n,N)=>{const s=$('#impst'),f=$('#impfill');if(s)s.textContent=`Reading page ${n} of ${N}…`;if(f)f.style.width=Math.round(n/N*100)+'%'});html=r.html}
    else if(ext=='md'||ext=='markdown'){p.mode='md';p.md=await file.text()}
    else if(ext=='html'||ext=='htm')html=cleanHTML(await file.text());
    else html=txtToHTML(await file.text());
    if(p.mode=='md'){const h1=p.md.match(/^#\s+(.+)$/m);if(h1){p.title=h1[1].trim();p.md=p.md.replace(h1[0],'').replace(/^\s+/,'')}}
    if(p.mode=='docs'){if(!html.replace(/<[^>]+>/g,'').trim()&&!/<img/.test(html))throw new Error('Couldn’t find any text in that file.');html=pullHeading(p,html);p.docs=html;p.boxes=[{id:uid(),k:'Body',v:''}]}
    p.tpl='';syncAll(p);p.rev=1;p.mrev[p.mode]=1;p.sig[p.mode]=hsh(modeSrc(p,p.mode));p.updated=Date.now();S.papers.push(p);save();$('#modal').hidden=true;location.hash=`p/${p.id}/write`;
    setTimeout(()=>toast(ext=='pdf'?'Imported. PDFs don’t store paragraphs, so check the spacing and headings.':'Imported. It’s all editable now.'),400)}
  catch(e){console.error(e);box.innerHTML=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2 style="font-size:22px;margin:0">Couldn’t open ${esc(nm)}</h2><button class="x" data-act="closem" aria-label="Close">×</button></div><p class="mute">${esc(e.message||'Something went wrong reading that file.')}</p><button class="btn sm" data-act="importpick">Try another file</button>`}}
document.addEventListener('dragover',e=>{const h=location.hash.slice(1);if((h===''||h==='new')&&e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();document.body.classList.add('dropping')}});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('dropping')});
document.addEventListener('drop',e=>{const h=location.hash.slice(1);document.body.classList.remove('dropping');if((h===''||h==='new')&&e.dataTransfer&&e.dataTransfer.files[0]){e.preventDefault();importFile(e.dataTransfer.files[0])}});

/* ---------- floating graphing calculator ---------- */
const GCOL=['#c0392b','#2c6aa8','#2f8f4e','#8a4fb8','#d17a00','#111111','#0f8a8a','#b3366b'];
const GFN={sin:Math.sin,cos:Math.cos,tan:Math.tan,sec:x=>1/Math.cos(x),csc:x=>1/Math.sin(x),cot:x=>1/Math.tan(x),asin:Math.asin,acos:Math.acos,atan:Math.atan,arcsin:Math.asin,arccos:Math.acos,arctan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,sqrt:Math.sqrt,cbrt:Math.cbrt,abs:Math.abs,ln:Math.log,log:Math.log10,log2:Math.log2,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round,sign:Math.sign,min:Math.min,max:Math.max,mod:(a,b)=>((a%b)+b)%b,nthroot:(x,n)=>x<0&&n%2?-Math.pow(-x,1/n):Math.pow(x,1/n),fact:x=>gamma(x+1)};
const TRIG=new Set(['sin','cos','tan','sec','csc','cot']),ATRIG=new Set(['asin','acos','atan','arcsin','arccos','arctan']);
function gamma(z){if(z<0.5)return Math.PI/(Math.sin(Math.PI*z)*gamma(1-z));z-=1;const g=7,p=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];let x=p[0];for(let i=1;i<g+2;i++)x+=p[i]/(z+i);const t=z+g+0.5;return Math.sqrt(2*Math.PI)*Math.pow(t,z+0.5)*Math.exp(-t)*x}
function gTok(s){const t=[];let i=0;s=s.replace(/π/g,'pi').replace(/·|×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/²/g,'^2').replace(/³/g,'^3').replace(/√/g,'sqrt');
  while(i<s.length){const c=s[i];if(/\s/.test(c)){i++;continue}let m;if(m=s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i)){t.push({k:'n',v:+m[0]});i+=m[0].length;continue}
    if(m=s.slice(i).match(/^[a-zA-Zθ_][a-zA-Z0-9θ_]*/)){t.push({k:'id',v:m[0]});i+=m[0].length;continue}if('+-*/^(),!%'.includes(c)){t.push({k:c});i++;continue}if(c=='|'){t.push({k:'|'});i++;continue}throw new Error('I don’t understand “'+c+'”')}return t}
function gParse(src,known){const T=gTok(src);let p=0;const pk=()=>T[p],nx=()=>T[p++];const ex=k=>{const t=nx();if(!t||t.k!==k)throw new Error('Expected '+k);return t};
  const startsAtom=t=>t&&(t.k=='n'||t.k=='id'||t.k=='('||t.k=='|');
  function expr(rbp=0){let t=nx();if(!t)throw new Error('Unfinished expression');let left=nud(t);while(true){const o=pk();let lbp=0;
      if(!o)break;if(o.k=='+'||o.k=='-')lbp=10;else if(o.k=='*'||o.k=='/'||o.k=='%')lbp=20;else if(o.k=='^')lbp=30;else if(o.k=='!')lbp=40;else if(startsAtom(o)&&!(o.k=='|'&&absDepth>0))lbp=25;
      if(lbp<=rbp)break;if(lbp==25){left={op:'*',a:left,b:expr(25)};continue}nx();if(o.k=='!'){left={f:'fact',args:[left]};continue}if(o.k=='^'){left={op:'^',a:left,b:expr(29)};continue}left={op:o.k,a:left,b:expr(lbp)}}return left}
  let absDepth=0;
  function nud(t){if(t.k=='n')return{n:t.v};if(t.k=='-')return{op:'neg',a:expr(28)};if(t.k=='+')return expr(28);if(t.k=='('){const e=expr(0);ex(')');return e}
    if(t.k=='|'){absDepth++;const e=expr(0);absDepth--;ex('|');return{f:'abs',args:[e]}}
    if(t.k=='id'){const id=t.v;if((GFN[id]||known.fns[id])&&pk()&&pk().k=='('){nx();const args=[];if(pk()&&pk().k!==')'){args.push(expr(0));while(pk()&&pk().k==','){nx();args.push(expr(0))}}ex(')');return{f:id,args}}
      if((GFN[id]||known.fns[id])&&startsAtom(pk())){return{f:id,args:[expr(26)]}}
      if(id=='pi')return{n:Math.PI};if(id=='e'&&!known.vars.e)return{n:Math.E};if(id=='x'||id=='t'||id=='θ'||id=='theta')return{v:id=='theta'?'θ':id};if(known.vars[id]!=null)return{c:id};
      // split multi-letter unknowns like "ax" into a*x when every letter is known
      if(id.length>1&&id.split('').every(ch=>ch=='x'||known.vars[ch]!=null||ch=='e')){let node=null;id.split('').forEach(ch=>{const n=ch=='x'?{v:'x'}:ch=='e'&&known.vars.e==null?{n:Math.E}:{c:ch};node=node?{op:'*',a:node,b:n}:n});return node}
      throw new Error('Unknown name “'+id+'”. Define it first, like '+id+' = 2')}
    throw new Error('Unexpected “'+t.k+'”')}
  const e=expr(0);if(p<T.length)throw new Error('Unexpected “'+(T[p].v||T[p].k)+'”');return e}
function gEval(n,env){if(n.n!=null)return n.n;if(n.v)return env[n.v];if(n.c)return env.$v[n.c];
  if(n.op){const a=gEval(n.a,env);if(n.op=='neg')return -a;const b=gEval(n.b,env);switch(n.op){case'+':return a+b;case'-':return a-b;case'*':return a*b;case'/':return a/b;case'%':return((a%b)+b)%b;case'^':return a<0&&Number.isInteger(1/b)&&(1/b)%2?-Math.pow(-a,b):Math.pow(a,b)}}
  if(n.f){const args=n.args.map(x=>gEval(x,env));const uf=env.$f[n.f];if(uf){const sub={...env,$v:{...env.$v}};sub[uf.arg]=args[0];return gEval(uf.ast,sub)}let f=GFN[n.f];if(env.$deg&&TRIG.has(n.f))return f(args[0]*Math.PI/180);if(env.$deg&&ATRIG.has(n.f))return f(...args)*180/Math.PI;return f(...args)}return NaN}
function gUsesVar(n,v){return!!n&&(n.v===v||(n.a&&gUsesVar(n.a,v))||(n.b&&gUsesVar(n.b,v))||(n.args&&n.args.some(a=>gUsesVar(a,v))))}
const GC={open:false,x:null,y:null,w:560,h:460,deg:false,rows:[{id:1,t:'y = sin(x)'},{id:2,t:'y = x^2/4 - 2'}],view:{cx:0,cy:0,s:40},minim:false,trace:null};
function gState(){const u=UI();if(!u.calc)u.calc={w:560,h:460,deg:false,rows:GC.rows,view:GC.view};return u.calc}
function gAnalyze(){const st=gState();const known={vars:{},fns:{}};const out=[];
  // pass 1: definitions of constants and functions (so order doesn't matter)
  const env={$v:{},$f:{},$deg:st.deg};
  for(let pass=0;pass<3;pass++)st.rows.forEach(r=>{const s=r.t.trim();let m;
    if(m=s.match(/^([a-zA-Z])\s*\(\s*([a-z])\s*\)\s*=\s*(.+)$/)){if(m[1]=='y')return;try{known.fns[m[1]]=1;env.$f[m[1]]={arg:m[2],ast:gParse(m[3].replace(new RegExp('\\b'+m[2]+'\\b','g'),'x'),known)};env.$f[m[1]].arg='x'}catch(_){}}
    else if((m=s.match(/^([a-wzA-Z])\s*=\s*([^=]+)$/))&&!/^[xy]$/.test(m[1])){try{const a=gParse(m[2],known);if(!gUsesVar(a,'x')){known.vars[m[1]]=1;env.$v[m[1]]=gEval(a,{...env,x:NaN})}}catch(_){}}});
  st.rows.forEach((r,i)=>{const s=r.t.trim();const col=r.color||GCOL[i%GCOL.length];const R={id:r.id,col,kind:'empty'};if(!s){out.push(R);return}let m;
    try{if(m=s.match(/^([a-zA-Z])\s*\(\s*([a-z])\s*\)\s*=\s*(.+)$/)){const f=env.$f[m[1]];if(!f)throw new Error('Check this function');R.kind='fn';R.f=x=>gEval(f.ast,{...env,x});R.label=m[1]+'(x)'}
      else if(m=s.match(/^y\s*=\s*(.+)$/)){const a=gParse(m[1],known);R.kind='fn';R.f=x=>gEval(a,{...env,x})}
      else if(m=s.match(/^x\s*=\s*(.+)$/)){const a=gParse(m[1],known);if(gUsesVar(a,'x'))throw new Error('Use y = … for curves');R.kind='vline';R.x=gEval(a,env)}
      else if(m=s.match(/^\(\s*([^,]+),\s*([^)]+)\)$/)){R.kind='pt';R.px=gEval(gParse(m[1],known),env);R.py=gEval(gParse(m[2],known),env)}
      else if((m=s.match(/^([a-wzA-Z])\s*=\s*([^=]+)$/))){R.kind='const';R.val=env.$v[m[1]];if(R.val==null)throw new Error('Check this value')}
      else{const a=gParse(s,known);if(gUsesVar(a,'x')){R.kind='fn';R.f=x=>gEval(a,{...env,x})}else{R.kind='val';R.val=gEval(a,env)}}}
    catch(e){R.kind='err';R.err=e.message}out.push(R)});return out}
const gFmt=v=>!isFinite(v)?(isNaN(v)?'undefined':v>0?'∞':'−∞'):Math.abs(v)>=1e9||(Math.abs(v)<1e-6&&v!==0)?v.toExponential(6).replace(/\.?0+e/,'e'):String(+v.toPrecision(10));
function gOpen(){const st=gState();st.open=true;save();gRender();setTimeout(()=>{const i=$('#gwin .grow input');if(i)i.focus()},30)}
function gClose(){const st=gState();st.open=false;save();const w=$('#gwin');if(w)w.remove()}
function gRender(){const st=gState();let w=$('#gwin');if(!st.open){if(w)w.remove();return}
  if(!w){w=document.createElement('div');w.id='gwin';w.className='gwin';w.setAttribute('role','dialog');w.setAttribute('aria-label','Graphing calculator');document.body.appendChild(w);new ResizeObserver(()=>{const g=gState();if(w.offsetWidth>200){g.w=w.offsetWidth;g.h=w.offsetHeight}gDraw()}).observe(w)}
  const vw=innerWidth,vh=innerHeight;st.w=Math.min(Math.max(320,st.w||560),vw-16);st.h=Math.min(Math.max(240,st.h||460),vh-16);if(st.x==null){st.x=vw-st.w-24;st.y=vh-st.h-24}st.x=Math.min(Math.max(8,st.x),vw-120);st.y=Math.min(Math.max(8,st.y),vh-48);
  w.style.left=st.x+'px';w.style.top=st.y+'px';w.style.width=st.w+'px';w.style.height=st.min?'auto':st.h+'px';w.classList.toggle('gmin',!!st.min);
  const res=gAnalyze();
  w.innerHTML=`<div class="ghead" data-gdrag="1"><b>Graphing calculator</b><span class="sp"></span><button class="gbtn" data-act="gdeg" title="Switch degrees / radians">${st.deg?'DEG':'RAD'}</button><button class="gbtn" data-act="gins" title="Put this graph in your paper">Insert</button><button class="gbtn" data-act="gmin" title="${st.min?'Expand':'Minimize'}" aria-label="${st.min?'Expand':'Minimize'}">${st.min?'▢':'–'}</button><button class="gbtn" data-act="gclose" title="Close" aria-label="Close calculator">×</button></div>
${st.min?'':`<div class="gbody"><div class="glist">${st.rows.map((r,i)=>{const R=res[i];return`<div class="grow${R.kind=='err'?' bad':''}"><i class="gdot" style="background:${['fn','vline','pt'].includes(R.kind)?R.col:'transparent'};border-color:${R.col}"></i><input data-grow="${r.id}" value="${esc(r.t)}" placeholder="${i?'':'y = 2x + 1'}" spellcheck="false" autocomplete="off" aria-label="Expression ${i+1}"><button class="x" data-act="gdel" data-id="${r.id}" aria-label="Delete row" title="Delete">×</button>${R.kind=='val'||R.kind=='const'?`<span class="gres">= ${gFmt(R.val)}</span>`:R.kind=='err'?`<span class="gres err">${esc(R.err)}</span>`:''}</div>`}).join('')}
<button class="gadd" data-act="gadd">+ Add a line</button><p class="ghelp">Try <code>y = 2x+1</code>, <code>f(x) = x^3</code>, <code>a = 4</code>, <code>(2, 3)</code>, <code>x = 1</code>, or just <code>12*sin(30)</code>.</p></div>
<div class="gplot"><canvas id="gcv" aria-label="Graph" role="img"></canvas><div class="gtrace" id="gtrace" hidden></div><div class="gzoom"><button data-act="gz" data-d="1" aria-label="Zoom in" title="Zoom in">+</button><button data-act="gz" data-d="-1" aria-label="Zoom out" title="Zoom out">−</button><button data-act="ghome" aria-label="Reset view" title="Reset view">⌂</button></div></div></div><div class="gresize" data-gresize="1" aria-hidden="true"></div>`}`;
  GC.res=res;gDraw()}
function gDraw(target,scale=1){const st=gState();const cv=target||$('#gcv');if(!cv)return;const box=target?{width:target.width/scale,height:target.height/scale}:cv.parentElement.getBoundingClientRect();const W=box.width,H=box.height;if(W<20||H<20)return;
  const dpr=target?scale:(window.devicePixelRatio||1);if(!target){cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px'}const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const v=st.view||(st.view={cx:0,cy:0,s:40});const X=x=>W/2+(x-v.cx)*v.s,Y=y=>H/2-(y-v.cy)*v.s,ix=px=>v.cx+(px-W/2)/v.s;
  g.fillStyle='#fff';g.fillRect(0,0,W,H);const raw=80/v.s,mag=10**Math.floor(Math.log10(raw)),step=[1,2,5,10].map(k=>k*mag).find(k=>k>=raw)||10*mag;
  const x0=ix(0),x1=ix(W),y0=v.cy-(H/2)/v.s,y1=v.cy+(H/2)/v.s;
  g.lineWidth=1;g.strokeStyle='#f0f0f0';for(let x=Math.floor(x0/(step/5))*(step/5);x<=x1;x+=step/5){g.beginPath();g.moveTo(X(x)+.5,0);g.lineTo(X(x)+.5,H);g.stroke()}for(let y=Math.floor(y0/(step/5))*(step/5);y<=y1;y+=step/5){g.beginPath();g.moveTo(0,Y(y)+.5);g.lineTo(W,Y(y)+.5);g.stroke()}
  g.strokeStyle='#d9d9d9';for(let x=Math.floor(x0/step)*step;x<=x1;x+=step){g.beginPath();g.moveTo(X(x)+.5,0);g.lineTo(X(x)+.5,H);g.stroke()}for(let y=Math.floor(y0/step)*step;y<=y1;y+=step){g.beginPath();g.moveTo(0,Y(y)+.5);g.lineTo(W,Y(y)+.5);g.stroke()}
  g.strokeStyle='#333';g.lineWidth=1.3;g.beginPath();g.moveTo(0,Y(0));g.lineTo(W,Y(0));g.moveTo(X(0),0);g.lineTo(X(0),H);g.stroke();
  g.fillStyle='#555';g.font='11px Arial';const lbl=n=>String(+n.toPrecision(6));const ay=Math.min(H-4,Math.max(12,Y(0)+13)),ax=Math.min(W-4,Math.max(4,X(0)-5));
  g.textAlign='center';for(let x=Math.floor(x0/step)*step;x<=x1;x+=step){if(Math.abs(x)<step/2)continue;g.fillText(lbl(x),X(x),ay)}g.textAlign='right';for(let y=Math.floor(y0/step)*step;y<=y1;y+=step){if(Math.abs(y)<step/2)continue;g.textAlign=X(0)<30?'left':'right';g.fillText(lbl(y),X(0)<30?X(0)+5:ax,Y(y)+4)}
  const res=GC.res||gAnalyze();g.lineWidth=2.4;g.lineJoin='round';
  res.forEach(R=>{g.strokeStyle=g.fillStyle=R.col;if(R.kind=='fn'){g.beginPath();let pen=false,py=null;const N=Math.ceil(W*1.5);for(let i=0;i<=N;i++){const px=i*W/N,x=ix(px);let y;try{y=R.f(x)}catch(_){y=NaN}const sy=Y(y);if(!isFinite(sy)||Math.abs(sy)>H*20||(py!=null&&Math.abs(sy-py)>H*1.5)){pen=false;py=isFinite(sy)?sy:null;continue}if(pen)g.lineTo(px,sy);else g.moveTo(px,sy);pen=true;py=sy}g.stroke()}
    else if(R.kind=='vline'&&isFinite(R.x)){g.beginPath();g.moveTo(X(R.x),0);g.lineTo(X(R.x),H);g.stroke()}else if(R.kind=='pt'&&isFinite(R.px)&&isFinite(R.py)){g.beginPath();g.arc(X(R.px),Y(R.py),5,0,7);g.fill();g.fillStyle='#222';g.font='12px Arial';g.textAlign='left';g.fillText(`(${lbl(R.px)}, ${lbl(R.py)})`,X(R.px)+8,Y(R.py)-8)}});
  const tr=GC.trace;if(!target&&tr){const R=res.find(r=>r.id==tr.id);if(R&&R.kind=='fn'){const y=R.f(tr.x);if(isFinite(y)){g.fillStyle='#fff';g.strokeStyle=R.col;g.lineWidth=2.5;g.beginPath();g.arc(X(tr.x),Y(y),5.5,0,7);g.fill();g.stroke();const t=$('#gtrace');if(t){t.hidden=false;t.textContent=`(${gFmt(+tr.x.toPrecision(5))}, ${gFmt(+y.toPrecision(5))})`;t.style.left=Math.min(W-130,X(tr.x)+10)+'px';t.style.top=Math.max(4,Y(y)-30)+'px';t.style.borderColor=R.col}}}}}
let GDRAG=null;
document.addEventListener('pointerdown',e=>{const t=e.target;if(!t.closest)return;const w=t.closest('#gwin');if(!w)return;const st=gState();
  if(t.closest('[data-gdrag]')&&!t.closest('button')){GDRAG={k:'move',sx:e.clientX,sy:e.clientY,x:st.x,y:st.y};e.preventDefault()}
  else if(t.closest('[data-gresize]')){GDRAG={k:'size',sx:e.clientX,sy:e.clientY,w:st.w,h:st.h};e.preventDefault()}
  else if(t.id=='gcv'){GDRAG={k:'pan',sx:e.clientX,sy:e.clientY,cx:st.view.cx,cy:st.view.cy,moved:false};t.setPointerCapture&&t.setPointerCapture(e.pointerId)}});
document.addEventListener('pointermove',e=>{const st=gState();if(GDRAG){const dx=e.clientX-GDRAG.sx,dy=e.clientY-GDRAG.sy;const w=$('#gwin');if(!w)return;
    if(GDRAG.k=='move'){st.x=GDRAG.x+dx;st.y=GDRAG.y+dy;w.style.left=Math.min(Math.max(8,st.x),innerWidth-120)+'px';w.style.top=Math.min(Math.max(8,st.y),innerHeight-48)+'px'}
    else if(GDRAG.k=='size'){st.w=Math.max(320,GDRAG.w+dx);st.h=Math.max(240,GDRAG.h+dy);w.style.width=st.w+'px';w.style.height=st.h+'px'}
    else{if(Math.abs(dx)+Math.abs(dy)>3)GDRAG.moved=true;st.view.cx=GDRAG.cx-dx/st.view.s;st.view.cy=GDRAG.cy+dy/st.view.s;GC.trace=null;const t=$('#gtrace');if(t)t.hidden=true;gDraw()}return}
  if(e.target.id=='gcv'){const r=e.target.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top,v=st.view,x=v.cx+(px-r.width/2)/v.s;const yy=v.cy-(py-r.height/2)/v.s;let best=null,bd=28;(GC.res||[]).forEach(R=>{if(R.kind!='fn')return;const y=R.f(x);if(!isFinite(y))return;const d=Math.abs((y-yy)*v.s);if(d<bd){bd=d;best=R}});GC.trace=best?{id:best.id,x}:null;if(!best){const t=$('#gtrace');if(t)t.hidden=true}gDraw()}});
document.addEventListener('pointerup',()=>{if(GDRAG){GDRAG=null;save()}});
document.addEventListener('wheel',e=>{if(e.target.id!=='gcv')return;e.preventDefault();const st=gState(),v=st.view,r=e.target.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;const mx=v.cx+(px-r.width/2)/v.s,my=v.cy-(py-r.height/2)/v.s;const f=e.deltaY>0?1/1.15:1.15;v.s=Math.min(1e6,Math.max(1e-4,v.s*f));v.cx=mx-(px-r.width/2)/v.s;v.cy=my+(py-r.height/2)/v.s;gDraw();clearTimeout(gDraw.t);gDraw.t=setTimeout(save,400)},{passive:false});
document.addEventListener('pointerleave',e=>{if(e.target.id=='gcv'){GC.trace=null;const t=$('#gtrace');if(t)t.hidden=true;gDraw()}},true);
document.addEventListener('keydown',e=>{if(e.altKey&&(e.key=='c'||e.key=='ç'||e.code=='KeyC')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();gState().open?gClose():gOpen()}
  const t=e.target;if(t&&t.dataset&&t.dataset.grow){if(e.key=='Enter'){e.preventDefault();ACT.gadd(null,t.dataset.grow)}else if(e.key=='Backspace'&&!t.value){const st=gState();if(st.rows.length>1){e.preventDefault();const i=st.rows.findIndex(r=>r.id==t.dataset.grow);st.rows.splice(i,1);save();gRender();const ins=$$('#gwin .grow input');const n=ins[Math.max(0,i-1)];if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}}}else if(e.key=='ArrowDown'||e.key=='ArrowUp'){const ins=$$('#gwin .grow input');const i=ins.indexOf(t);const n=ins[i+(e.key=='ArrowDown'?1:-1)];if(n){e.preventDefault();n.focus()}}}});
function gInput(t){if(!t.dataset||!t.dataset.grow)return false;const st=gState();const r=st.rows.find(x=>x.id==t.dataset.grow);if(!r)return true;r.t=t.value;save();GC.res=gAnalyze();
  $$('#gwin .grow').forEach((row,i)=>{const R=GC.res[i];if(!R)return;row.classList.toggle('bad',R.kind=='err');const d=row.querySelector('.gdot');d.style.background=['fn','vline','pt'].includes(R.kind)?R.col:'transparent';let s=row.querySelector('.gres');const txt=R.kind=='val'||R.kind=='const'?'= '+gFmt(R.val):R.kind=='err'&&row.querySelector('input')!==document.activeElement?R.err:R.kind=='err'?R.err:'';if(!txt){if(s)s.remove();return}if(!s){s=document.createElement('span');row.appendChild(s)}s.className='gres'+(R.kind=='err'?' err':'');s.textContent=txt});gDraw();return true}
async function gInsert(){const st=gState();const w=Math.round(Math.max(480,($('#gcv')||{}).clientWidth||560)),h=Math.round(w*0.66);const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;const old=GC.trace;GC.trace=null;gDraw(cv,2);GC.trace=old;
  const png=cv.toDataURL('image/png');if(!P){const a=document.createElement('a');a.href=png;a.download='graph.png';a.click();toast('Open a paper to insert graphs. Downloaded it instead.');return}
  P.images=P.images||{};let k=1;while(P.images['graph-'+k+'.png'])k++;const nm='graph-'+k+'.png';P.images[nm]=png;const cap=(GC.res||[]).filter(r=>r.kind=='fn').map((r,i)=>st.rows.find(x=>x.id==r.id).t).join(', ')||'Graph';
  if(TAB!='write'){location.hash=`p/${P.id}/write`;await new Promise(r=>setTimeout(r,250))}
  if(P.mode=='docs')insertDocsHTML(`<p style="text-align: center;"><img class="dimg" src="${png}" alt="${esc(cap)}"></p>`);else if(P.mode=='md'){touch();mdBlockIns('![]('+nm+')')}else if(P.mode=='code'){touch();blockCode(`\\begin{figure}[h]\n  \\centering\n  \\includegraphics[width=0.7\\textwidth]{${nm}}\n  \\caption{§Graph of ${cap.replace(/[{}%&#_$\\^]/g,'')}}\n\\end{figure}`)}else{const b=P.boxes.find(b=>/body|result|data|evidence|solution/i.test(b.k))||P.boxes[P.boxes.length-1];b.v=(b.v.trim()+'\n\n![]('+nm+')').trim();touch();renderEditor()}toast('Graph added to your paper')}
const GACT={gopen:()=>gOpen(),gclose:()=>gClose(),gmin:()=>{const st=gState();st.min=!st.min;save();gRender()},gdeg:()=>{const st=gState();st.deg=!st.deg;save();gRender();toast(st.deg?'Degrees':'Radians')},
  gadd:(b,after)=>{const st=gState();const id=Math.max(0,...st.rows.map(r=>r.id))+1;const i=after!=null?st.rows.findIndex(r=>r.id==after)+1:st.rows.length;st.rows.splice(i,0,{id,t:''});save();gRender();const n=$(`#gwin input[data-grow="${id}"]`);if(n)n.focus()},
  gdel:b=>{const st=gState();st.rows=st.rows.filter(r=>r.id!=b.dataset.id);if(!st.rows.length)st.rows.push({id:1,t:''});save();gRender()},
  gz:b=>{const st=gState();st.view.s=Math.min(1e6,Math.max(1e-4,st.view.s*(+b.dataset.d>0?1.4:1/1.4)));save();gDraw()},ghome:()=>{const st=gState();st.view={cx:0,cy:0,s:40};save();gDraw()},gins:()=>gInsert()};

/* ---------- routing ---------- */
function route(){const h=location.hash.slice(1).split('/');
  if(h[0]=='lib'){P=null;renderLib(h[1],h[2]);return}
  if(h[0]=='view'&&h[1]){P=null;renderView(h[1]);return}
  if(h[0]=='privacy'||h[0]=='terms'){P=null;renderLegal(h[0]);return}
  if(h[0]=='settings'){P=null;renderSettings();return}
  if(h[0]!=='new')WZ=null;
  if(h[0]=='p'){const p=S.papers.find(x=>x.id===h[1]);if(p){if(P!==p){DR=null;SHSEL=null;SFORM=null;SEL=null}P=p;TAB=['write','shelf','quotes','reader','cited','history','export'].includes(h[2])?h[2]:'write';if(TAB!='shelf')SFORM=null;openTab(p.id);if(p.lastTab!==TAB){p.lastTab=TAB;save()}renderApp();return}}
  P=null;if(h[0]=='new')renderNew();else renderHome()}
addEventListener('hashchange',()=>{route();paintAcct();scrollTo(0,0)});

/* ---------- selection tracking ---------- */
function trackSel(){const a=document.activeElement,ed=$('#ed');
  if(ed&&a===ed){const s=getSelection();if(s.rangeCount){const r=s.getRangeAt(0);if(ed.contains(r.commonAncestorContainer)){EDR=r.cloneRange();const tx=s.toString();if(tx.trim())SEL={text:tx,range:r.cloneRange()}}}}
  else if(a&&a.tagName=='TEXTAREA'&&(a.id=='codeed'||a.id=='mded'||a.dataset.bv!=null)){const tx=a.value.slice(a.selectionStart,a.selectionEnd);if(tx.trim())SEL={text:tx,ta:a.id=='codeed'?'code':a.id=='mded'?'md':+a.dataset.bv,s:a.selectionStart,e:a.selectionEnd}}}
document.addEventListener('selectionchange',()=>{trackSel();if($('#pdfview'))pdfSel();const a=document.activeElement,ed=$('#ed');if(a&&a.id=='codeed')requestAnimationFrame(codeDeco);if(a&&a.id=='mded')requestAnimationFrame(mdDeco);if(a&&(a===ed||a.id=='codeed'||a.id=='mded'||(a.dataset&&a.dataset.bv!=null))){const c=caretSentence();if(c)LASTSENT=c}});document.addEventListener('mouseup',trackSel);document.addEventListener('keyup',trackSel);
document.addEventListener('mousedown',e=>{if(e.target.closest('.tb button'))e.preventDefault()});

/* ---------- actions ---------- */
const q=id=>P.quotes.find(x=>x.id===id);
function addToPaper(plain,codeVer){if(P.mode=='docs')P.docs=(P.docs&&P.docs!=='<p><br></p>'?P.docs:'')+`<p>${esc(plain)}</p>`;
  else if(P.mode=='code'){const e=P.code.lastIndexOf('\\end{document}');P.code=e>=0?P.code.slice(0,e).trimEnd()+'\n\n'+codeVer+'\n\n'+P.code.slice(e):(P.code.trim()?P.code.trimEnd()+'\n\n':'')+codeVer}
  else{const b=P.boxes.find(x=>/^body$/i.test(x.k.trim()))||P.boxes[P.boxes.length-1];if(!b){P.boxes.push({id:uid(),k:'Body',v:codeVer})}else b.v=(b.v.trim()?b.v.trimEnd()+'\n\n':'')+codeVer}
  touch();toast('Added to the end of your paper')}
function confirmBtn(b,msg){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.dataset.old=b.textContent;b.textContent=msg;setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent=b.dataset.old}},3500);return false}return true}
const ACT={
closem:()=>{$('#modal').hidden=true;$('#mbox').classList.remove('wide','chstudio');SHM=null;CH=null},
auth:b=>{const m=b.dataset.m;AUTH={mode:m,step:m=='login'?'login':'email',email:(AUTH&&AUTH.email)||'',demoCode:''};renderAuth()},
forgot:()=>{const e=$('#a-email');AUTH={mode:'reset',step:'email',email:(e&&e.value.trim())||(AUTH&&AUTH.email)||'',demoCode:''};renderAuth()},
resend:async()=>{try{await sendCode();if(!sb)renderAuth();toast('New code sent')}catch(e){setErr(e.message)}},
showpw:b=>{const i=b.parentNode.querySelector('input');i.type=i.type=='password'?'text':'password';b.textContent=i.type=='password'?'Show':'Hide'},
logout:async()=>{if(sb)await sb.auth.signOut();S.demoUser=null;save();USER=null;paintAcct();toast('Logged out')},
ltype:b=>{LT=b.dataset.t;$$('[data-act=ltype]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(LQ)runSrc()},
lsave:b=>{const p=targetPaper();shelveTo(p,LR[+b.dataset.i]);b.textContent='On the shelf ✓';b.disabled=true;toast('Added to '+(pname(p)))},
qopen:b=>{const i=+b.dataset.i,w=$('#qf'+i);if(w.innerHTML){w.innerHTML='';return}w.innerHTML=`<div class="card" style="margin-top:10px"><label for="qtx${i}">Trim it to the exact words you need</label><textarea id="qtx${i}" rows="3">${esc(QR[i].text)}</textarea><div class="g2"><div><label for="qpg${i}">Page</label><input id="qpg${i}" placeholder="Check the book"></div></div><div class="row" style="margin-top:12px"><button class="btn sm" data-act="qsave" data-i="${i}">Save to paper</button></div></div>`},
qsave:b=>{const i=+b.dataset.i,t=$('#qtx'+i).value.trim().replace(/^["“]|["”]$/g,'');if(!t)return;const p=targetPaper(),s=shelveTo(p,QR[i].src);p.quotes.unshift({id:uid(),text:t,src:s.id,page:$('#qpg'+i).value.trim()});p.updated=Date.now();save();$('#qf'+i).innerHTML=`<p class="mute" style="margin:10px 0 0">Saved to <a href="#p/${p.id}/quotes">${esc(pname(p))}</a> ✓</p>`},
cfmt:b=>{location.hash='lib/cite/'+b.dataset.k},
cgtype:b=>{CG.type=b.dataset.t;libCite(CF2)},
cgcopy:()=>{if(!CG.title&&!CG.authors)return toast('Fill in the citation first');const h=FMT[CF2](CG);copy(`<p style="font-family:'Times New Roman';font-size:12pt;padding-left:0.5in;text-indent:-0.5in">${h}</p>`,txtOf(h))},
cgsave:()=>{if(!CG.title.trim())return toast('Add a title first');const p=targetPaper();shelveTo(p,{...CG});toast('Added to '+(pname(p)))},
lexp:async b=>{const p=S.papers.find(x=>x.id===$('#expaper').value);if(!p)return;P=p;try{await doExport(b.dataset.k)}finally{P=null}},
orig:()=>{openReview('orig');renderWrite()},
runorig:async b=>{const rep=await doCheck(plainText(),S.papers.flatMap(p=>p.quotes.map(q=>q.text)),$('#origout'),b);if(rep&&DR&&DR.kind=='orig'){DR.ran=true;DR.html=$('#origout').innerHTML}},
ocload:()=>{const p=S.papers.find(x=>x.id===$('#ocpaper').value);if(p)$('#octext').value=plainText(p).trim()},
lorig:async b=>{const rep=await doCheck($('#octext').value,S.papers.flatMap(p=>p.quotes.map(q=>q.text)),$('#ores'),b);},
tplundo:()=>{if(P.codeUndo==null)return;P.code=P.codeUndo;P.codeUndo=null;parseCodeHead();touch();renderApp();toast('Template undone')},
eqtoggle:()=>{const b=$('#eqbar');if(!b)return;b.hidden=!b.hidden;if(!b.hidden)$('#eqin').focus()},
eqins:()=>{const v=$('#eqin').value.trim();if(!v)return;const d=$('#eqdisp').checked;restoreSel();document.execCommand('insertHTML',false,`<span class="eqn${d?' d':''}" contenteditable="false" data-tex="${esc(v)}">${kx(v,d)}</span>&nbsp;`);syncEd();$('#eqin').value='';$('#eqprev').innerHTML='';$('#eqbar').hidden=true},
msym:b=>{const ta=$('#msin'),t=SYM[+b.dataset.i][0];const s=ta.selectionStart??ta.value.length,e=ta.selectionEnd??s;ta.value=ta.value.slice(0,s)+t+ta.value.slice(e);MS=ta.value;ta.focus();ta.selectionStart=ta.selectionEnd=s+t.length;updMS()},
mscopy:b=>{const k=b.dataset.k;if(!MS.trim())return;if(k=='mathml'){if(!window.katex)return toast('Math is still loading');const h=katex.renderToString(MS,{output:'mathml',displayMode:true,throwOnError:false});return copy(h,h)}
  copy(null,k=='md'?`$${MS}$`:k=='mdb'?`$$\n${MS}\n$$`:k=='tex'?`\\[ ${MS} \\]`:MS)},
lx:b=>lxAction(b.dataset.k),
symcat:b=>{SYMCAT=b.dataset.k;const w=b.dataset.t=='code'?$('#sympalwrap'):$('#sympalwrap-eq');if(w)w.innerHTML=symPalette(b.dataset.t)},
sym:b=>{const t=SYMS[SYMCAT][+b.dataset.i];if(b.dataset.t=='code'){const w=$('#symwrap');insCode(t,!w||w.checked)}else{const e=$('#eqin');const s=e.selectionStart??e.value.length,en=e.selectionEnd??s;e.value=e.value.slice(0,s)+t+e.value.slice(en);e.focus();e.selectionStart=e.selectionEnd=s+t.length;$('#eqprev').innerHTML=kx(e.value,false)}},
eqsym:()=>{const w=$('#sympalwrap-eq');if(!w)return;w.hidden=!w.hidden;if(!w.hidden)w.innerHTML=symPalette('eq')},
dimg:()=>{const f=$('#imgpick');f.dataset.t='docs';f.value='';f.click()},
dbox:()=>{restoreSel();const s=getSelection();let h='boxed text';if(s.rangeCount&&!s.isCollapsed){const d=document.createElement('div');d.appendChild(s.getRangeAt(0).cloneContents());h=d.innerHTML}document.execCommand('insertHTML',false,`<span style="border:1px solid currentColor;padding:1px 5px">${h}</span>&nbsp;`);syncEd()},
sugg:()=>{openReview('sugg');renderWrite()},
sgloc:b=>{const x=DR&&DR.items&&DR.items[+b.dataset.i];if(!x)return;$$('.iss.loc').forEach(c=>c.classList.toggle('on',c===b));if(!locateText(x.ex))toast('Couldn’t find that text. It may have changed.')},
sgfix:b=>{const x=DR.items[+b.dataset.i];if(!x)return;const ok=replaceFirst(x.ex,x.fix);if(!ok||/^AI/.test(x.type))DR.ign.add(x.type+'|'+x.ex);if(!ok)toast('That text already changed');renderWrite()},
sgign:b=>{const x=DR.items[+b.dataset.i];if(x)DR.ign.add(x.type+'|'+x.ex);renderDrawer()},
sgall:()=>{let n=0;DR.items.forEach(x=>{if(x.fix!=null&&replaceFirst(x.ex,x.fix))n++});toast(`Applied ${n} change${n==1?'':'s'}`);renderWrite()},
rqgrab:()=>{const t=(SEL&&SEL.text)||LASTSENT;if(!t){toast('Click inside a sentence in your paper first');return}DR.text=t.trim();DR.sel=DR.rsel=SEL;DR.out=null;DR.ropts=null;renderDrawer()},
rqgo:async()=>{const t=$('#imtext').value.trim();if(wcount(t)<3){toast('Pick a full sentence first');return}DR.text=t;DR.busy='rq';DR.err='';DR.ropts=null;DR.out=null;renderDrawer();
  try{const j=await ai(`Rewrite this sentence from a student's paper in 3 different improved ways. Fix any grammar, make it clear and polished, keep the meaning, keep any citations, LaTeX commands or math exactly as written, and do not add new facts. Reply with ONLY JSON: {"options":["","",""]}\n\nSentence:\n"""${t.slice(0,1500)}"""`);
    if(j){DR.ropts=(j.options||[]).map(String).filter(Boolean).slice(0,3);DR.rorig=t}}catch(e){DR.err=aiErr(e)}if(DR){DR.busy=false;if(DR.kind=='improve')renderDrawer()}},
rquse:b=>{const n=DR.ropts[+b.dataset.i];if(doReplace(DR.rorig,n,DR.rsel)){DR.ropts=null;DR.text='';toast('Sentence updated');renderWrite()}else toast('Couldn’t find that exact sentence. Use Copy instead.')},
rqcopy:b=>copy(null,DR.ropts[+b.dataset.i]),
fautofill:async b=>{const q=$('#f-auto').value.trim();if(!q)return toast('Paste a link, DOI, ISBN or title first');b.disabled=true;b.textContent='Looking…';
  try{const r=await lookupSource(q);delete r._partial;SFORM.d={...SFORM.d,...r};renderSrcForm();toast('Filled in. Check it, then save.')}catch(e){toast(e.message||'Couldn’t find it');b.disabled=false;b.textContent='Auto-fill'}},
snapnow:()=>{const n=(P.history||[]).length;maybeSnap(true);save();if((P.history||[]).length>n){HV.i=0;HV.cmp='prev'}renderHistory();toast((P.history||[]).length>n?'Version saved':'Nothing changed since the last version')},
hvsel:b=>{HV.i=+b.dataset.i;HV.naming=false;if(HV.i<0&&HV.cmp=='current')HV.cmp='prev';renderHistory()},
hvcopy:()=>{navigator.clipboard.writeText(verText(P,HV.i)).then(()=>toast('Copied'),()=>toast('Couldn’t copy'))},
hvname:()=>{HV.naming=true;renderHistory();const t=$('#hvn');if(t){t.focus();t.select()}},
hvnsave:()=>{const s=P.history[HV.i],t=$('#hvn');if(s&&t){s.name=t.value.trim().slice(0,60);save()}HV.naming=false;renderHistory()},
hvncancel:()=>{HV.naming=false;renderHistory()},
snaprestore:b=>{const s=P.history[+b.dataset.i];if(!s)return;maybeSnap(true);Object.assign(P,{mode:s.mode,title:s.title,head:{...s.head},docs:s.docs,code:s.code,boxes:s.boxes.map(x=>({...x}))});syncInit(P);P.rev++;P.mrev[P.mode]=P.rev;P.sig[P.mode]=hsh(modeSrc(P,P.mode));touch();toast('Restored. Your previous draft is saved in History.');location.hash=`p/${P.id}/write`},
sharem:()=>shareModal(),
sharecopy:()=>copy(null,shareUrl(P.shareId)),
shinvite:async()=>{if(!SHM)return;const i=$('#shemail');const em=[...new Set(String(i&&i.value||'').split(/[\s,;]+/).map(x=>x.trim().toLowerCase()).filter(Boolean))].filter(x=>x!==String(USER.email).toLowerCase());
  const bad=em.find(x=>!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));if(!em.length||bad){SHM.err=bad?'Check this email: '+bad:'Type an email address first';SHM.note='';paintShare();return}
  SHM.busy=true;SHM.err='';SHM.note='';paintShare();const url=await shareNow();if(!url){SHM.busy=false;return paintShare()}
  const {error}=await sb.from('paper_invites').upsert(em.map(e=>({paper_id:P.shareId,owner:USER.id,owner_email:USER.email,to_email:e})),{onConflict:'paper_id,to_email'});
  if(error){SHM.busy=false;SHM.err=noSetup(error.message)?'Run the new setup.sql in Supabase to turn on email sharing.':error.message;return paintShare()}
  let sent=0;try{const {data:{session}}=await sb.auth.getSession();const r=await fetch(SUPABASE_URL+'/functions/v1/invite',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token,apikey:SUPABASE_ANON_KEY},body:JSON.stringify({paper_id:P.shareId,emails:em,site:location.origin+location.pathname})});if(r.ok)sent=(await r.json()).sent||0}catch(_){}
  SHM.busy=false;SHM.note=sent?`✓ Shared and emailed ${esc(em.join(', '))}.`:`✓ Shared with ${esc(em.join(', '))}. It’s in their account now. Click “Email link” to send them a heads-up.`;await loadSharePeople();const ni=$('#shemail');if(ni)ni.value=''},
shremove:async b=>{const e=b.dataset.e;await sb.from('paper_invites').delete().eq('paper_id',P.shareId).eq('to_email',e);SHM.note='';await loadSharePeople();toast('Removed '+e)},
unshare:async b=>{if(!confirmBtn(b,'Click again to stop sharing with everyone'))return;if(sb)await sb.from('shared_papers').delete().eq('id',P.shareId);P.shareId=null;touch();if(SHM){SHM.people=[];SHM.pub=false;SHM.note='Sharing is off.';paintShare()}toast('Sharing turned off')},
viewcopy:()=>{if(!VIEWDATA)return;const d=VIEWDATA.data||{};const p={...newPaper(d.mode||'docs'),...d,id:uid(),title:(d.title||'Untitled')+' (copy)',updated:Date.now(),shareId:null,history:[]};S.papers.push(p);save();toast('Copied to your papers');location.hash=`p/${p.id}/write`},
viewprint:()=>{if(!VIEWDATA)return;$('#printArea').innerHTML=VIEWDATA.html;setTimeout(()=>window.print(),60)},
pdfopen:()=>{const f=$('#pdfpick');f.value='';f.click()},
pdfquote:b=>{const t=b.dataset.text,pg=b.dataset.p;if(!t)return;let sid=$('#pdfsrc').value;
  if(sid=='__new'){const s={...blankSrc(),type:'journal',accessed:'',title:(PDFMETA.title||PDFNAME.replace(/\.pdf$/i,'')).trim()||'Untitled PDF',authors:cleanAuthor(PDFMETA.author||''),year:PDFMETA.year||'',id:uid(),color:COLORS[P.sources.length%COLORS.length]};P.sources.push(s);sid=s.id;P.pdfSrc=sid;renderReader()}
  P.quotes.unshift({id:uid(),text:t,src:sid,page:pg});touch();getSelection().removeAllRanges();const bb=$('#pdfsave');if(bb)bb.hidden=true;toast(`Saved to Quotes (p. ${pg})`)},
tourgo:b=>tour(+b.dataset.i||0),
tourend:()=>{S.toured=true;save();$('#modal').hidden=true},
feedback:()=>feedbackModal(),
fbsend:async b=>{const m=$('#fbtext').value.trim();if(!m)return toast('Write something first');b.disabled=true;
  let ok=false;if(sb){const {error}=await sb.from('feedback').insert({message:m.slice(0,5000),email:$('#fbmail').value.trim().slice(0,200)||null,page:location.hash.slice(0,200),user_id:USER&&USER.id||null});ok=!error}
  if(ok){$('#modal').hidden=true;toast('Thanks! Feedback sent.')}else{b.disabled=false;$('#fberr').textContent='Couldn’t send right now. Try again later.'}},
wipeme:async b=>{if(!confirmBtn(b,'This deletes every paper. Click again'))return;if(sb&&USER&&USER.id){await sb.from('user_data').delete().eq('user_id',USER.id);await sb.from('shared_papers').delete().eq('owner',USER.id)}S.papers=[];try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}toast('All your saved data was deleted');location.hash=''},
topapers:()=>{$('#papers')?.scrollIntoView({behavior:'smooth'})},
create:b=>{const p=newPaper(b.dataset.m);S.papers.push(p);save();location.hash=`p/${p.id}/write`},
newmode:b=>{NEWMODE=b.dataset.m;UI().newmode=NEWMODE;save();$$('[data-act=newmode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.m==NEWMODE)))},
tlcat:b=>{TL.cat=b.dataset.c;$$('[data-act=tlcat]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.c==TL.cat)));$('#tlgrid').innerHTML=tplGrid(TLCTX=='new')},
tplchange:()=>tplModal(),
tplpick:b=>{const t=tplById(b.dataset.id);if(TLCTX=='new'){WZ.tpl=t?t.id:null;if(t){WZ.fmt=t.fmt;if(!WZ.name)WZ.name=''}WZ.step=2;renderNew();scrollTo(0,0);return}
  if(!t)return;const had=applyTemplate(P,t,{sample:true});$('#modal').hidden=true;$('#mbox').classList.remove('wide');renderApp();toast(had?`Switched to ${t.name}. Your writing moved into the new sections. The old layout is in Versions.`:`Using ${t.name}`)},
delpaper:b=>{if(!confirmBtn(b,'Click again to delete'))return;S.papers=S.papers.filter(x=>x!==P);S.tabs=(S.tabs||[]).filter(t=>t!==P.id);save();location.hash=''},
mode:b=>{const to=b.dataset.m;if(to===P.mode)return;if(P.mode=='docs'){const ed=$('#ed');if(ed)P.docs=ed.innerHTML}markFresh(P);const r=bringUp(P,to);P.mode=to;if(to=='code'){const ok=hsh(P.code)===P.sig.code;syncCodeHead(P);if(ok)P.sig.code=hsh(P.code)}touch();renderWrite();if(r==2)toast('Same draft, now in '+MODEN[to]+'. Your older '+MODEN[to]+' draft is in Versions.');else if(r)toast('Same draft, now in '+MODEN[to])},
review:()=>{if(DR)DR=null;else openReview('sugg');renderWrite()},
drpane:b=>{const k=b.dataset.k=='improve'&&!AIOK?'sugg':b.dataset.k;if(!DR)openReview(k);DR.kind=k;DR.err='';if(k=='improve'&&!DR.text){DR.text=((SEL&&SEL.text)||LASTSENT||'').trim();DR.sel=DR.rsel=SEL}renderDrawer()},
tabclose:b=>closeTab(b.dataset.id),
smpkeep:()=>{P.sample=false;save();renderWrite()},
smpclear:b=>{if(!confirmBtn(b,'Click again to clear'))return;maybeSnap(true);const t=tplById(P.tpl);P.boxes.forEach((x,i)=>{x.v='';if(t&&t.s[i]&&!x.h)x.h=t.s[i][1]});P.docs='';P.md='';if(P.mode=='code'){const c=String(P.code);const a=c.search(/\\begin\s*\{document\}/);if(a>=0)P.code=c.slice(0,a)+'\\begin{document}\n\n\\end{document}\n'}syncInit(P);P.rev++;P.mrev.boxes=P.rev;P.sig.boxes=hsh(modeSrc(P,'boxes'));if(P.mode!='boxes')bringUp(P,P.mode);P.sample=false;touch();renderWrite();toast('Example text cleared. Your old version is in Versions.')},
mdk:b=>mdAction(b.dataset.k),
fsel:b=>{HFOLD=b.dataset.f;FEDIT=null;PMENU=null;renderHome()},
fnew:()=>{FEDIT='new';renderHome();const i=$('#fname');if(i)i.focus()},
fren:b=>{FEDIT=b.dataset.f;renderHome();const i=$('#fname');if(i){i.focus();i.select()}},
fdel:b=>{if(!confirmBtn(b,'Click again. Papers stay, just unfiled'))return;const id=b.dataset.f;S.folders=folders().filter(f=>f.id!==id);S.papers.forEach(p=>{if(p.folder===id)delete p.folder});HFOLD='all';save();renderHome();toast('Folder deleted. Its papers are still in All papers.')},
pmenu:b=>{PMENU=PMENU===b.dataset.id?null:b.dataset.id;renderHome()},
pmove:b=>{const p=S.papers.find(x=>x.id===b.dataset.id);if(!p)return;if(b.dataset.f)p.folder=b.dataset.f;else delete p.folder;PMENU=null;save();renderHome();const f=folderOf(p);toast(f?'Moved to '+f.name:'Removed from folder')},
pmovenew:b=>{const p=S.papers.find(x=>x.id===b.dataset.id);const f={id:uid(),name:'New folder',color:FCOLORS[folders().length%FCOLORS.length]};folders().push(f);if(p)p.folder=f.id;PMENU=null;FEDIT=f.id;HFOLD=f.id;save();renderHome();const i=$('#fname');if(i){i.focus();i.select()}},
pdup:b=>{const p=S.papers.find(x=>x.id===b.dataset.id);if(!p)return;const c=JSON.parse(JSON.stringify(p));c.id=uid();c.name=pname(p)+' (copy)';c.history=[];c.shareId=null;c.updated=Date.now();S.papers.push(c);PMENU=null;save();renderHome();toast('Copy made')},
pdelh:b=>{if(!confirmBtn(b,'Click again to delete for good'))return;const id=b.dataset.id;S.papers=S.papers.filter(p=>p.id!==id);S.tabs=(S.tabs||[]).filter(t=>t!==id);PMENU=null;save();renderHome();toast('Paper deleted')},
pfolder:b=>{},
wzgo:b=>{wzRead();WZ.step=+b.dataset.s;renderNew();scrollTo(0,0)},
wzmode:b=>{WZ.mode=b.dataset.m;$$('[data-act=wzmode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.m==WZ.mode)))},
wzcreate:()=>{if(!WZ)renderNew();wzCreate()},
wzcancel:()=>{WZ=null;location.hash=''},
importpick:()=>importPick(),
settheme:b=>{UI().theme=b.dataset.t;save();applyTheme();$$('.thc').forEach(x=>x.setAttribute('aria-checked',String(x.dataset.t==b.dataset.t)))},
resetlayout:()=>{const u=UI();delete u.sw;delete u.split;delete u.dw;delete u.edhide;u.sidecol=false;save();toast('Panels reset');renderSettings()},
dldata:()=>{const b=new Blob([JSON.stringify({exported:new Date().toISOString(),papers:S.papers},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='citenest-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},
retour:()=>{location.hash='';setTimeout(()=>tour(0),300)},
cjump:b=>jumpLine(+b.dataset.l),
cfix:b=>{const ta=$('#codeed');if(!ta)return;const n=+b.dataset.l,L=ta.value.split('\n');const line=L[n-1]||'';const i=line.indexOf(b.dataset.from);if(i<0){toast('That line changed');return runLint(true)}L[n-1]=line.slice(0,i)+b.dataset.to+line.slice(i+b.dataset.from.length);let o=0;for(let k=0;k<n-1;k++)o+=L[k].length+1;codeSet(L.join('\n'),o+i+b.dataset.to.length);runLint(true);toast('Fixed line '+n)},
sidetog:()=>{UI().sidecol=!UI().sidecol;save();applyLayout();setTimeout(applyLayout,220)},
edtog:()=>{UI().edhide=!UI().edhide;save();renderWrite()},
zoom:b=>{const z=zVal(),cur=z=='fit'?(P.mode=='docs'?1:Math.min(1,(($('.prev')||{}).clientWidth-28)/816)):z,d=+b.dataset.d;let i=ZSTEPS.findIndex(x=>x>=cur-.001);if(i<0)i=ZSTEPS.length-1;if(d>0&&ZSTEPS[i]<=cur+.001)i++;else if(d<0)i--;setZoom(ZSTEPS[Math.max(0,Math.min(ZSTEPS.length-1,i))])},
zoomfit:()=>setZoom(zVal()=='fit'?1:'fit'),
fullscr:b=>{const el=b.closest('.pcol')||b.closest('#editor');if(document.fullscreenElement){document.exitFullscreen();return}if(el.requestFullscreen)el.requestFullscreen().catch(()=>el.classList.toggle('fsfake'));else el.classList.toggle('fsfake');setTimeout(applyLayout,80)},
exmtog:b=>{const m=b.nextElementSibling;m.hidden=!m.hidden;b.setAttribute('aria-expanded',String(!m.hidden))},
cmd:b=>{restoreSel();document.execCommand(b.dataset.cmd,false,null);syncEd()},
check:()=>{openReview('sugg');renderWrite()},
recheck:()=>{DR.issues=localCheck();DR.err='';renderDrawer()},
improve:()=>{openReview('improve');renderWrite()},
dclose:()=>{DR=null;renderWrite()},
fix:b=>{const i=+b.dataset.i,x=DR.issues[i];const ok=replaceFirst(x.ex,x.fix);DR.issues.splice(i,1);if(!ok)toast('That text has already changed');renderWrite()},
fixall:()=>{let n=0;DR.issues=DR.issues.filter(x=>{if(x.fix==null)return true;if(replaceFirst(x.ex,x.fix))n++;return false});toast(`Fixed ${n} thing${n==1?'':'s'}`);renderWrite()},
ign:b=>{DR.issues.splice(+b.dataset.i,1);renderDrawer()},
aicheck:async()=>{const t=plainText().trim();if(wcount(t)<15){toast('Write a little more first');return}DR.busy='ck';DR.err='';renderDrawer();
  try{const j=await ai(`You are a careful proofreader for a high school or college student's research paper. Find real spelling, grammar, punctuation and word-choice mistakes, plus genuinely awkward sentences. Do not flag citations, names or correct style choices. Reply with ONLY JSON: {"issues":[{"type":"spelling|grammar|punctuation|word choice|clarity","excerpt":"the exact text from the paper, copied character for character, 2-12 words","fix":"the corrected version of that exact excerpt","why":"under 15 words"}]} with at most 15 issues, most important first. If nothing is wrong return {"issues":[]}.\n\nPaper:\n"""${t.slice(0,14000)}"""`);
    if(j){const add=(j.issues||[]).filter(x=>x&&x.excerpt).map(x=>({type:'AI · '+(x.type||'grammar'),ex:String(x.excerpt),fix:x.fix==null?null:String(x.fix),msg:String(x.why||'')}));DR.aiItems=add.concat(DR.aiItems||[]);if(!add.length)toast('The AI found nothing to fix')}}
  catch(e){DR.err=aiErr(e)}if(DR){DR.busy=false;if(DR.kind=='sugg')renderDrawer()}},
goal:b=>{const k=b.dataset.k,g=DR.goals;const i=g.indexOf(k);if(i>=0)g.splice(i,1);else g.push(k);renderDrawer()},
aiimprove:async()=>{const text=$('#imtext').value.trim();if(!text){toast('Highlight or paste some text first');return}if(!DR.goals.length){toast('Pick at least one goal');return}
  DR.text=text;DR.busy='im';DR.err='';DR.out=null;DR.ropts=null;renderDrawer();
  const goals=GOALS.filter(g=>DR.goals.includes(g[0])).map(g=>g[2]).join('; ');
  try{const j=await ai(`Improve this passage from a student's research paper. Goals: ${goals}. Keep the student's meaning and voice, keep any citations in parentheses or brackets exactly as written, and do not add new facts or claims. Reply with ONLY JSON: {"improved":"the rewritten passage","changes":["up to 4 short notes on what you changed and why"]}\n\nPassage:\n"""${text.slice(0,6000)}"""`);
    if(j){DR.out={improved:String(j.improved||''),changes:Array.isArray(j.changes)?j.changes.map(String):[]};DR.orig=text}}
  catch(e){DR.err=aiErr(e)}if(DR){DR.busy=false;if(DR.kind=='improve')renderDrawer()}},
imreplace:()=>{const o=DR.orig,n=DR.out.improved,s=DR.sel;let ok=false;
  if(s&&s.text.trim()===o){if(s.range&&P.mode=='docs'){const ed=$('#ed');if(ed&&ed.contains(s.range.startContainer)){s.range.deleteContents();s.range.insertNode(document.createTextNode(n));syncEd();ok=true}}
    else if(s.ta!=null){if(s.ta==='md'&&P.mode=='md'&&P.md.slice(s.s,s.e).trim()===o){P.md=P.md.slice(0,s.s)+n+P.md.slice(s.e);ok=true}else if(s.ta==='code'&&P.mode=='code'&&P.code.slice(s.s,s.e).trim()===o){P.code=P.code.slice(0,s.s)+n+P.code.slice(s.e);ok=true}
      else if(typeof s.ta=='number'&&P.mode=='boxes'&&P.boxes[s.ta]&&P.boxes[s.ta].v.slice(s.s,s.e).trim()===o){const b=P.boxes[s.ta];b.v=b.v.slice(0,s.s)+n+b.v.slice(s.e);ok=true}}}
  if(!ok)ok=replaceFirst(o,n);
  if(ok){touch();SEL=null;DR.sel=null;DR.out=null;DR.text='';toast('Replaced in your paper');renderWrite()}else toast('Couldn’t find that exact text. Use Copy instead.')},
imcopy:()=>copy(null,DR.out.improved),
export:b=>{const d=$('#dd');if(d)d.hidden=true;doExport(b.dataset.k)},
badd:b=>{P.boxes.push({id:uid(),k:b.dataset.k||'New section',v:''});touch();renderEditor();const t=$$('[data-bv]').pop();if(t)t.focus()},
bdel:b=>{const i=+b.dataset.i;if(P.boxes[i].v.trim()&&!confirmBtn(b,'?'))return;P.boxes.splice(i,1);touch();renderEditor();updWC()},
bup:b=>{const i=+b.dataset.i;if(i<1)return;const a=P.boxes;[a[i-1],a[i]]=[a[i],a[i-1]];touch();renderEditor()},
book:b=>{SHSEL=SHSEL===b.dataset.id?null:b.dataset.id;SFORM=null;renderShelf()},
addsrc:()=>{SFORM={id:null,d:blankSrc()};renderShelf();$('#srcform').scrollIntoView({behavior:'smooth',block:'start'});$('#f-a')?.focus()},
editsrc:b=>{const s=P.sources.find(x=>x.id===b.dataset.id);SFORM={id:s.id,d:{...blankSrc(),...s}};renderShelf()},
stype:b=>{SFORM.d.type=b.dataset.t;renderSrcForm()},
savesrc:()=>{const d=SFORM.d;if(!d.title.trim()){toast('Add a title first');$('#f-t')?.focus();return}
  if(SFORM.id){const s=P.sources.find(x=>x.id===SFORM.id);Object.assign(s,d,{id:s.id,color:s.color});SHSEL=s.id}
  else{const s={...d,id:uid(),color:COLORS[P.sources.length%COLORS.length]};P.sources.push(s);SHSEL=s.id}
  SFORM=null;touch();renderApp();toast('On the shelf')},
cancelsrc:()=>{SFORM=null;renderShelf()},
delsrc:b=>{if(!confirmBtn(b,'Click again to remove'))return;P.sources=P.sources.filter(x=>x.id!==b.dataset.id);P.quotes.forEach(x=>{if(x.src===b.dataset.id)x.src=''});SHSEL=null;touch();renderApp()},
copycit:b=>{const s=P.sources.find(x=>x.id===b.dataset.id),h=FMT[P.fmt](s);copy(`<p style="font-family:'Times New Roman';font-size:12pt;padding-left:0.5in;text-indent:-0.5in">${h}</p>`,txtOf(h))},
qadd:b=>{const x=q(b.dataset.id),i=P.sources.findIndex(s=>s.id===x.src),s=P.sources[i];const texq='``'+x.text.replace(/([%&$#_])/g,'\\$1')+"''"+(s?' \\cite'+(x.page?'['+x.page+']':'')+'{'+(i+1)+'}':'')+'.';addToPaper(`“${x.text}”${s?' '+inText(s,x.page):''}.`,P.mode=='code'?texq:`“${x.text}”${s?` [cite ${i+1}${x.page?', '+x.page:''}]`:''}.`)},
qcopy:b=>{const x=q(b.dataset.id),s=P.sources.find(y=>y.id===x.src);copy(null,`“${x.text}”${s?' '+inText(s,x.page):''}`)},
qdel:b=>{P.quotes=P.quotes.filter(x=>x.id!==b.dataset.id);touch();renderApp()},
setfmt:b=>{P.fmt=b.dataset.k;if(P.fmt=='mla')P.indent=0.5;touch();renderApp()},
today:()=>{const v=fdate(today(),P.fmt);P.head.date=v;touch();syncFields();setCodeField('date',v);refreshPreview()},
copywc:()=>{const cs=sortedSrc();const h=cs.map(c=>`<p style="font-family:'Times New Roman';font-size:12pt;line-height:2;margin:0;padding-left:0.5in;text-indent:-0.5in">${FMT[P.fmt](c)}</p>`).join('');copy(h,txtOf(h))}};

document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');
  if(!e.target.closest('.menu')){const d=$('#dd');if(d)d.hidden=true}
  if(b&&ACT[b.dataset.act]){e.preventDefault();ACT[b.dataset.act](b,e);return}
  if(e.target.id=='modal'){$('#modal').hidden=true;$('#mbox').classList.remove('wide','chstudio');SHM=null;CH=null}});
document.addEventListener('keyup',e=>{if(e.target&&e.target.id==='codeed'&&e.key!=='Tab')updGhost()});document.addEventListener('mouseup',e=>{if(e.target&&e.target.id==='codeed')setTimeout(updGhost,0)});
document.addEventListener('scroll',e=>{if(e.target&&e.target.id==='codeed'){const mi=$('#cmirror');if(mi)mi.scrollTop=e.target.scrollTop}},true);
document.addEventListener('focusout',e=>{if(e.target&&e.target.id==='codeed'){const mi=$('#cmirror');if(mi)mi.innerHTML='';GH=null}if(e.target.dataset&&e.target.dataset.hf)setTimeout(refreshPreview,0)});
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='fname'){if(e.key==='Enter'){e.preventDefault();saveFolderName()}else if(e.key==='Escape'){FEDIT=null;renderHome()}return}if(e.target&&e.target.id==='hvn'){if(e.key==='Enter'){e.preventDefault();ACT.hvnsave()}else if(e.key==='Escape')ACT.hvncancel();return}if(e.target&&e.target.id==='shemail'&&e.key==='Enter'){e.preventDefault();ACT.shinvite();return}if(e.target&&e.target.id==='codeed'&&(e.ctrlKey||e.metaKey)&&e.key=='/'){e.preventDefault();const ta=e.target,v=ta.value,a=v.lastIndexOf('\n',ta.selectionStart-1)+1;let b=v.indexOf('\n',ta.selectionEnd);if(b<0)b=v.length;const ls=v.slice(a,b).split('\n');const all=ls.every(l=>/^\s*%/.test(l)||!l.trim());const nl=ls.map(l=>!l.trim()?l:all?l.replace(/^(\s*)% ?/,'$1'):'% '+l).join('\n');codeSet(v.slice(0,a)+nl+v.slice(b),a,a+nl.length);return}if(e.target&&e.target.id==='codeed'){if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();if(!acceptGhost()){const ta=e.target,st=ta.selectionStart;codeSet(ta.value.slice(0,st)+'  '+ta.value.slice(ta.selectionEnd),st+2)}return}if(e.key==='Escape'&&GH){GHoff=true;updGhost();return}}
  if(e.target.dataset&&e.target.dataset.hf&&e.key=='Enter'){e.preventDefault();e.target.blur();return}if(e.key=='Escape'){$('#modal').hidden=true;const d=$('#dd');if(d)d.hidden=true}});
document.addEventListener('input',e=>{const t=e.target,ds=t.dataset;if(gInput(t))return;
  if(t.id=='a-pw'||t.id=='a-pw2'){if(AUTH&&AUTH.step=='password')pwCheck();return}
  if(t.id=='msin'){MS=t.value;updMS();return}
  if(t.id=='sideTitle'&&P){P.name=t.value.trim();touch();const tt=$('.pt.on span');if(tt)tt.textContent=pname(P);return}
  if(chInput(t))return;
  if(t.id=='tlq'){TL.q=t.value;$('#tlgrid').innerHTML=tplGrid(TLCTX=='new');return}
  if(t.id=='pfind'){const q=t.value.trim().toLowerCase();$$('#pcards .pcard:not(.newc)').forEach(c=>{c.hidden=!!q&&!c.textContent.toLowerCase().includes(q)});return}
  if(t.id=='eqin'){const e=$('#eqprev');if(e)e.innerHTML=t.value.trim()?kx(t.value,false):'';return}
  if(t.id=='a-pin'){t.value=t.value.replace(/\D/g,'');return}
  if(ds.cg){CG[ds.cg]=t.value;updCG();return}
  if(!P)return;
  if(ds.p){const v=t.value;if(ds.p=='indent'){P.indent=parseFloat(v)||0;touch();refreshPreview();return}
    if(ds.p=='font'||ds.p=='fsize'||ds.p=='lh'){P[ds.p]=ds.p=='font'?v:+v;if(ds.p=='font')loadFont(v);touch();refreshPreview();const w=$('#fwarn');if(w)w.textContent=fontWarn();return}
    P[ds.p]=v;touch();if(ds.p=='fmt'){if(v=='mla')P.indent=0.5;if(!P.lh&&v=='none')P.lh=1.5;renderApp();return}
    if(ds.p=='title'){syncFields(t);setCodeField('title',v)}
    refreshPreview();return}
  if(ds.h){P.head[ds.h]=t.value;touch();syncFields(t);setCodeField(ds.h,t.value);refreshPreview();return}
  if(ds.hf){const k=ds.hf,v=t.textContent.replace(/\s+/g,' ').trim();if(k=='title')P.title=v;else P.head[k]=v;touch();syncFields();refreshPreview();updWC();return}
  if(t.id=='ed'){syncEd();return}
  if(t.id=='mded'){P.md=t.value;touch();refreshPreview();updWC();mdDeco();return}
  if(t.id=='codeed'){P.code=t.value;parseCodeHead();touch();refreshPreview();updWC();GHoff=false;updGhost();codeDeco();runLint();return}
  if(ds.bv!=null){P.boxes[+ds.bv].v=t.value;touch();refreshPreview();updWC();const bn=t.closest('.box').querySelector('.bn');if(bn)bn.textContent=wcount(t.value)+' words';return}
  if(ds.bk!=null){P.boxes[+ds.bk].k=t.value;touch();refreshPreview();return}
  if(ds.s&&SFORM){SFORM.d[ds.s]=t.value;updPrev();return}
    if(t.id=='imtext'&&DR)DR.text=t.value});
document.addEventListener('change',e=>{const t=e.target;if(t.id=='mdcite'&&t.value){const ta=$('#mded');const n=t.value;t.value='';if(ta){const v=ta.value,s=ta.selectionStart;const ins=(s>0&&!/\s/.test(v[s-1])?' ':'')+`[cite ${n}]`;mdSet(v.slice(0,s)+ins+v.slice(ta.selectionEnd),s+ins.length)}return}if(t.id=='d-fold'&&P){if(t.value)P.folder=t.value;else delete P.folder;save();toast(t.value?'Moved to '+folderOf(P).name:'Removed from folder');return}if(t.id=='psort'){HSORT=t.value;renderHome();return}if(CH&&chInput(t))return;if(t.dataset&&t.dataset.ui){const k=t.dataset.ui,u=UI();if(t.type=='checkbox'){if(k=='sidecol')u.sidecol=!t.checked;else u[k]=t.checked}else{u[k]=/^[\d.]+$/.test(t.value)?+t.value:t.value;if(k=='newmode')NEWMODE=t.value}save();applyPrefs();toast('Saved');return}if(t.id=='shpub'&&SHM){(async()=>{if(!P.shareId){if(!t.checked)return;const u=await shareNow({pub:true});if(!u){t.checked=false;return}}else{const {error}=await sb.from('shared_papers').update({link_public:t.checked}).eq('id',P.shareId);if(error){SHM.err=noSetup(error.message)?'Run the new setup.sql in Supabase first.':error.message;t.checked=!t.checked;return paintShare()}}SHM.pub=t.checked;paintShare();if(t.checked)copy(null,shareUrl(P.shareId))})();return}if(!P)return;
  if(t.id=='hvshow'){HV.show=t.checked;renderHistory();return}if(t.id=='hvcmp'){HV.cmp=t.value;renderHistory();return}
  if(t.id=='pdfsrc'){P.pdfSrc=t.value=='__new'?null:t.value;touch();return}
  if(t.id=='pdfpick'&&t.files&&t.files[0]){const file=t.files[0];const v=$('#pdfview');if(v)v.innerHTML='<p class="mute">Opening…</p>';loadPdfLib().then(async L=>{PDFDOC=await L.getDocument({data:await file.arrayBuffer()}).promise;PDFNAME=file.name;PDFMETA={};try{const m=await PDFDOC.getMetadata();const inf=m.info||{};PDFMETA={title:inf.Title||'',author:inf.Author||'',year:((inf.CreationDate||'').match(/\d{4}/)||[''])[0]}}catch(_){}renderReader()}).catch(e=>{if(v)v.innerHTML=`<div class="empty">${esc(e.message||'Couldn’t open that PDF')}</div>`});return}
  if(t.id=='imgpick'&&t.files&&t.files[0]){const tgt=t.dataset.t,file=t.files[0];readImage(file).then(data=>{
      if(tgt=='md'){P.images=P.images||{};let base=(file.name||'image').toLowerCase().replace(/\.[a-z0-9]+$/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'image',nm=base+'.png',k=2;while(P.images[nm])nm=base+'-'+(k++)+'.png';P.images[nm]=data;touch();mdBlockIns('![]('+nm+')');toast('Image added');return}
      if(tgt=='docs'){restoreSel();document.execCommand('insertHTML',false,`<img class="dimg" src="${data}" alt="">`);syncEd();toast('Image added')}
      else{P.images=P.images||{};let base=(file.name||'image').toLowerCase().replace(/\.[a-z0-9]+$/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'image',nm=base+'.'+(data.startsWith('data:image/png')?'png':'jpg'),k=2;while(P.images[nm])nm=base+'-'+(k++)+nm.slice(nm.lastIndexOf('.'));
        P.images[nm]=data;touch();blockCode('\\begin{figure}[h]\n  \\centering\n  \\includegraphics[width=0.6\\textwidth]{'+nm+'}\n  \\caption{§Your caption}\n\\end{figure}');toast('Image added as '+nm)}}).catch(e=>toast(e.message));return}
  if(t.id=='lxcolor'&&t.value){const c=t.value;t.value='';const ta=$('#codeed');const m=ta&&inMath(ta.value,ta.selectionStart);wrapCode(m?'\\color{'+c+'}{':'\\textcolor{'+c+'}{','}',m?'x':'colored text');return}
  if(t.id=='ttpl'&&t.value){const k=t.value;P.codeUndo=P.code;let c=TPL[k].t(P);if(P.head.name)c=c.replace(/\\author\{\[[^\]]*\]\}/,()=>'\\author{'+P.head.name+'}');if(P.title)c=c.replace(/\\title\{\[[^\]]*\]\}/,()=>'\\title{'+P.title+'}');P.code=c;P.fmt=TPL[k].f;if(P.fmt=='mla')P.indent=0.5;parseCodeHead();touch();renderApp();toast('Loaded: '+TPL[k].n);return}
  if(t.id=='bheads'){P.bheads=t.checked;touch();refreshPreview();return}
  if(t.id=='blk'&&t.value){const v=t.value;restoreSel();document.execCommand('formatBlock',false,'<'+v+'>');t.value='';syncEd()}
  if(t.id=='cins'&&t.value!==''){const n=+t.value+1;restoreSel();document.execCommand('insertHTML',false,'&nbsp;'+citeSpan(n,'')+'&nbsp;');t.value='';syncEd()}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(f.id&&f.id.startsWith('af-')){authSubmit(f.id);return}
  if(f.id=='lsrc'){LQ=$('#lsq').value.trim();if(LQ)runSrc();return}
  if(f.id=='lq'){QQ=$('#lqq').value.trim();if(QQ)runQ();return}if(!P)return;
  if(f.id=='qlink'){const q=$('#qlin').value.trim();if(!q)return;const btn=$('#qlbtn');if(btn){btn.disabled=true;btn.textContent='Looking it up…'}
    lookupSource(q).then(r=>{const part=r._partial;delete r._partial;SFORM={id:null,d:{...blankSrc(),accessed:r.type=='website'?today():'',...r}};renderShelf();$('#srcform')?.scrollIntoView({behavior:'smooth',block:'start'});toast(part?'Couldn’t read that page. Fill in what’s missing.':'Filled in. Check it, then save.')})
    .catch(e=>{toast(e.message||'Couldn’t find it');if(btn){btn.disabled=false;btn.textContent='Auto-fill'}});return}
  else if(f.id=='qf'){const t=$('#q-t').value.trim();if(!t)return;P.quotes.unshift({id:uid(),text:t.replace(/^["“]|["”]$/g,''),src:$('#q-s').value,page:$('#q-p').value.trim()});touch();renderApp();toast('Quote saved')}});

try{document.execCommand('defaultParagraphSeparator',false,'p')}catch(e){}
Object.assign(ACT,CHACT,GACT);applyTheme();route();paintAcct();applyPrefs();if(gState().open)gRender();
window.__cn=()=>({S,P,CH,chartSVG,fitTrend});
}
