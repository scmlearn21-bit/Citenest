/* Citenest Code lab, standalone page. Built from the app's Code lab. */
(function(){'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
let ST={};try{ST=JSON.parse(localStorage.getItem('cn.codelab')||'{}')||{}}catch(_){ST={}}
const P={name:'Code',lab:ST.lab};const UI=()=>ST.ui||(ST.ui={});
const save=()=>{try{localStorage.setItem('cn.codelab',JSON.stringify({lab:P.lab,ui:ST.ui}))}catch(_){}};const touch=save;
const ACT={};const TAB='lab';const track=()=>{};
function toast(m){let t=$('#labtoast');if(!t){t=document.createElement('div');t.id='labtoast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),2200)}
function loadJSZip(){if(window.JSZip)return Promise.resolve(window.JSZip);return new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';s.onload=()=>res(window.JSZip);s.onerror=rej;document.head.appendChild(s)})}
/* ==================== Code lab: write, run and debug code in a paper ==================== */
const CMV='https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/';
const LABJS={};function labScript(u){if(!LABJS[u])LABJS[u]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete LABJS[u];no(new Error('Couldn’t load '+u.split('/').pop()))};document.head.appendChild(s)});return LABJS[u]}
function labCss(u){if(!document.querySelector(`link[href="${u}"]`)){const l=document.createElement('link');l.rel='stylesheet';l.href=u;document.head.appendChild(l)}}
/* languages that run right in the browser (k = key, m = CodeMirror mime, f = mode files, x = file extension) */
const LABLOCAL={
  python:{n:'Python',m:'text/x-python',f:['python'],x:'py',run:'py'},
  javascript:{n:'JavaScript',m:'text/javascript',f:['javascript'],x:'js',run:'js'},
  typescript:{n:'TypeScript',m:'text/typescript',f:['javascript'],x:'ts',run:'ts'},
  html:{n:'HTML / CSS / JS',m:'text/html',f:['xml','javascript','css','htmlmixed'],x:'html',run:'html'},
  p5:{n:'p5.js (graphics & animation)',m:'text/javascript',f:['javascript'],x:'js',run:'p5'},
  sql:{n:'SQL (SQLite)',m:'text/x-sqlite',f:['sql'],x:'sql',run:'sql'}
};
/* languages compiled and run on a server: Wandbox language name → editor mode */
const LABREMOTE={'C++':['text/x-c++src',['clike'],'cpp'],'C':['text/x-csrc',['clike'],'c'],'Java':['text/x-java',['clike'],'java'],'C#':['text/x-csharp',['clike'],'cs'],'Rust':['text/x-rustsrc',['rust'],'rs'],'Go':['text/x-go',['go'],'go'],'Ruby':['text/x-ruby',['ruby'],'rb'],'PHP':['application/x-httpd-php',['xml','javascript','css','htmlmixed','clike','php'],'php'],'Perl':['text/x-perl',['perl'],'pl'],'Lua':['text/x-lua',['lua'],'lua'],'Bash script':['text/x-sh',['shell'],'sh'],'Haskell':['text/x-haskell',['haskell'],'hs'],'Swift':['text/x-swift',['swift'],'swift'],'Scala':['text/x-scala',['clike'],'scala'],'Julia':['text/x-julia',['julia'],'jl'],'R':['text/x-rsrc',['r'],'r'],'Pascal':['text/x-pascal',['pascal'],'pas'],'D':['text/x-d',['d'],'d'],'Erlang':['text/x-erlang',['erlang'],'erl'],'Elixir':['text/x-ruby',['ruby'],'exs'],'OCaml':['text/x-ocaml',['mllike'],'ml'],'Lisp':['text/x-common-lisp',['commonlisp'],'lisp'],'Groovy':['text/x-groovy',['groovy'],'groovy'],'Crystal':['text/x-crystal',['crystal'],'cr'],'Nim':['text/x-python',['python'],'nim'],'Zig':['text/x-csrc',['clike'],'zig'],'Python':['text/x-python',['python'],'py'],'JavaScript':['text/javascript',['javascript'],'js'],'TypeScript':['text/typescript',['javascript'],'ts'],'Fortran':['text/x-fortran',['fortran'],'f90'],'Kotlin':['text/x-kotlin',['clike'],'kt'],'F#':['text/x-fsharp',['mllike'],'fs'],'Visual Basic':['text/x-vb',['vb'],'vb'],'Smalltalk':['text/x-stsrc',['smalltalk'],'st'],'Scheme':['text/x-scheme',['scheme'],'scm'],'Clojure':['text/x-clojure',['clojure'],'clj'],'COBOL':['text/x-cobol',['cobol'],'cob'],'SQL':['text/x-sql',['sql'],'sql'],'Vim script':['text/plain',[],'vim'],'OpenSSL':['text/plain',[],'txt'],'CPP':['text/x-c++src',['clike'],'cpp']};
const LABTOP=['python','javascript','p5','html','typescript','sql','r:C++','r:C','r:Java','r:C#','r:Rust','r:Go','r:R','r:Julia','r:Ruby','r:PHP','r:Swift','r:Kotlin','r:Haskell','r:Lua','r:Bash script','r:Perl','r:Scala'];
let LABLANGS=null;async function labLangs(){if(LABLANGS)return LABLANGS;try{const r=await fetch('/api/langs');if(!r.ok)throw 0;LABLANGS=await r.json()}catch(_){LABLANGS=[]}return LABLANGS}
const labRemoteLang=k=>String(k||'').startsWith('r:')?k.slice(2):null;
function labInfo(k){if(LABLOCAL[k])return LABLOCAL[k];const L=labRemoteLang(k);const R=LABREMOTE[L]||['text/plain',[],'txt'];return{n:L||k,m:R[0],f:R[1],x:R[2],run:'remote',lang:L}}
const LABEX={
  python:"# Python runs right in your browser. turtle, numpy, pandas, matplotlib and most other libraries work too.\nimport math\n\ndata = [12, 15, 11, 18, 21, 17]\nmean = sum(data) / len(data)\nsd = math.sqrt(sum((x - mean) ** 2 for x in data) / (len(data) - 1))\nprint(f\"mean = {mean:.2f}, sd = {sd:.2f}\")\n\n# Uncomment to draw a chart:\n# import matplotlib.pyplot as plt\n# plt.plot(data, marker='o'); plt.title('My data'); plt.show()\n",
  javascript:"// JavaScript. console.log shows in Console. Draw on `canvas` and it shows in Preview.\nconst ctx = canvas.getContext('2d');\nlet x = 0;\nfunction frame() {\n  ctx.fillStyle = '#e9eef2';\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n  ctx.fillStyle = '#0e7490';\n  ctx.beginPath();\n  ctx.arc(60 + (x % (canvas.width - 120)), 200 + Math.sin(x / 20) * 80, 30, 0, Math.PI * 2);\n  ctx.fill();\n  x += 3;\n  requestAnimationFrame(frame);\n}\nframe();\nconsole.log('Animating!');\n",
  typescript:"// TypeScript: checked for syntax, then run.\ninterface Trial { subject: string; ms: number }\nconst trials: Trial[] = [\n  { subject: 'A', ms: 231 },\n  { subject: 'B', ms: 198 },\n  { subject: 'C', ms: 254 },\n];\nconst avg = trials.reduce((s, t) => s + t.ms, 0) / trials.length;\nconsole.log(`Average reaction time: ${avg.toFixed(1)} ms`);\n",
  html:"<!doctype html>\n<html>\n<head>\n<style>\n  body { font-family: system-ui; background: #e9eef2; display: grid; place-items: center; height: 100vh; margin: 0 }\n  .box { width: 80px; height: 80px; background: #0e7490; border-radius: 12px; animation: spin 2s infinite ease-in-out }\n  @keyframes spin { 50% { transform: rotate(180deg) scale(1.4); border-radius: 50% } }\n</style>\n</head>\n<body>\n  <div class=\"box\"></div>\n  <script>console.log('Hello from the page!')</script>\n</body>\n</html>\n",
  p5:"// p5.js: great for graphics, simulations and animations.\nlet balls = [];\nfunction setup() {\n  createCanvas(600, 400);\n  for (let i = 0; i < 25; i++) balls.push({ x: random(width), y: random(height), vx: random(-3, 3), vy: random(-3, 3) });\n}\nfunction draw() {\n  background(233, 238, 242);\n  noStroke(); fill(14, 116, 144);\n  for (const b of balls) {\n    b.x += b.vx; b.y += b.vy;\n    if (b.x < 0 || b.x > width) b.vx *= -1;\n    if (b.y < 0 || b.y > height) b.vy *= -1;\n    circle(b.x, b.y, 18);\n  }\n}\n",
  sql:"-- SQLite runs in your browser.\nCREATE TABLE trials (subject TEXT, caffeine INTEGER, ms REAL);\nINSERT INTO trials VALUES ('A',0,241),('A',1,212),('B',0,230),('B',1,205),('C',0,262),('C',1,238);\n\nSELECT caffeine, COUNT(*) AS n, ROUND(AVG(ms),1) AS avg_ms\nFROM trials GROUP BY caffeine;\n"
};
/* plain-English hints for common errors */
const LABHINT=[[/tkinter|pygame|_tkinter/i,'Libraries that open their own window (like tkinter and pygame) can’t run in a browser. For drawings and animations use turtle, which draws in Preview, or matplotlib for charts.'],[/IndentationError|unexpected indent|unindent/i,'The spacing at the start of this line doesn’t line up. In Python, lines inside the same block need the same indent.'],
 [/SyntaxError|expected|unexpected token|parse error|unterminated|missing .* before|invalid syntax|EOF/i,'Something is typed wrong on this line or the one right above it. Usually it’s a missing bracket, quote, comma, colon or semicolon.'],
 [/is not defined|NameError|cannot find symbol|undeclared|not declared in this scope|cannot find value|undefined (local variable|method|name)|use of unresolved|not in scope|undefined reference/i,'You’re using a name the computer doesn’t know yet. Check the spelling and capital letters, and make sure it’s created before this line.'],
 [/ModuleNotFoundError|No module named|cannot find module|no such file|fatal error: .*: No such file/i,'That library isn’t available here. Check the name, or try a different one.'],
 [/IndexError|out of range|out of bounds|ArrayIndexOutOfBounds|index .* is out/i,'You asked for an item past the end of a list. Remember lists start counting at 0.'],
 [/KeyError/i,'That key isn’t in the dictionary. Print the dictionary to see which keys are actually there.'],
 [/ZeroDivision|division by zero|divide by zero/i,'Something got divided by zero. Check the value on the bottom before you divide.'],
 [/NullPointer|NoneType|of undefined|of null|null reference|nil:NilClass|undefined is not/i,'Something is empty (null / None / undefined) when the code expected a real value. Check where it was supposed to get set.'],
 [/TypeError|incompatible types|mismatched types|cannot convert|invalid operands|no match for/i,'Two kinds of values got mixed up, like adding text to a number. Convert one so they match.'],
 [/RecursionError|Maximum call stack|stack overflow/i,'A function keeps calling itself forever. Make sure it has a stopping case.'],
 [/missing return|control reaches end|non-void function/i,'A function is supposed to return a value but some path through it doesn’t.'],
 [/ValueError|NumberFormatException|invalid literal/i,'A value is the right type but the wrong content, like turning the text "abc" into a number.'],
 [/time limit|timed out|Killed/i,'It ran too long. Check for a loop that never stops.']];
const labHint=m=>{const h=LABHINT.find(([r])=>r.test(m||''));return h?h[1]:''};
/* find line numbers in compiler / runtime messages */
function labParseErrors(text,nLines){const out=[];const lines=String(text||'').split('\n');let last='';
  lines.forEach((ln,i)=>{let m,line=0,col=0,msg='';
    if((m=ln.match(/File "(?:main\.py|<exec>|prog\.py)", line (\d+)/))){line=+m[1];const tail=lines.slice(i+1).reverse().find(t=>/^\w*(Error|Exception|Warning)\b/.test(t.trim()));msg=tail?tail.trim():''}
    else if((m=ln.match(/(?:^|[\s/(])(?:\.\/)?(?:prog|main|Main|[\w-]+)\.(?:cc|cpp|cxx|c|java|cs|rs|go|rb|php|pl|lua|sh|hs|swift|scala|jl|r|R|pas|d|erl|exs?|ml|lisp|groovy|cr|nim|zig|py|js|ts|kt|f90|fs|vb)[:(](\d+)(?:[:,](\d+))?\)?:?\s*(.*)$/))){line=+m[1];col=+(m[2]||0);msg=m[3].replace(/^(?:\d+:)?\s*/,'')||last}
    else if((m=ln.match(/\bon line (\d+)|\bat line (\d+)|\bline (\d+)\b/i))&&/error|warning|exception|unexpected/i.test(ln)){line=+(m[1]||m[2]||m[3]);msg=ln.trim()}
    if(/^\s*(error|warning)(\[\w+\])?:/i.test(ln))last=ln.trim();
    if(line&&line<=nLines){msg=(msg||last||ln).trim();if(/^-->/.test(ln.trim())&&last)msg=last;const warn=/warning/i.test(msg)&&!/error/i.test(msg);if(!out.some(o=>o.line==line&&o.msg==msg))out.push({line,col,msg:msg.slice(0,300),warn})}});
  return out.slice(0,30)}

let LAB=null;// {cm, run:{...}, outTab}
function labState(){const p=P;if(!p.lab||!Array.isArray(p.lab.items)){p.lab={items:[],cur:null}}if(!p.lab.items.length){const it={id:uid(),name:'analysis',lang:'python',src:LABEX.python,stdin:'',opt:'',t:Date.now()};p.lab.items.push(it);p.lab.cur=it.id}if(!p.lab.items.some(x=>x.id===p.lab.cur))p.lab.cur=p.lab.items[0].id;return p.lab}
const labCur=()=>{const L=labState();return L.items.find(x=>x.id===L.cur)};
function labLangOptions(sel){const L=LABLANGS||[];const have=new Set(L.map(x=>x.l));const name=k=>labInfo(k).n;
  const top=LABTOP.filter(k=>!labRemoteLang(k)||!LABLANGS||have.has(labRemoteLang(k)));
  const more=[...have].filter(l=>!LABTOP.includes('r:'+l)).sort((a,b)=>a.localeCompare(b));
  return`<optgroup label="Runs in your browser (graphics work)">${top.filter(k=>LABLOCAL[k]).map(k=>`<option value="${k}" ${k==sel?'selected':''}>${esc(name(k))}</option>`).join('')}</optgroup>
<optgroup label="Compiled on our server">${top.filter(k=>!LABLOCAL[k]).map(k=>`<option value="${k}" ${k==sel?'selected':''}>${esc(name(k))}</option>`).join('')}</optgroup>
${more.length?`<optgroup label="More languages">${more.map(l=>`<option value="r:${esc(l)}" ${'r:'+l==sel?'selected':''}>${esc(l)}</option>`).join('')}</optgroup>`:''}
${sel&&!top.includes(sel)&&!more.includes(labRemoteLang(sel))?`<option value="${esc(sel)}" selected>${esc(name(sel))}</option>`:''}`}
function labVersionOptions(it){const l=labRemoteLang(it.lang);if(!l||!LABLANGS)return'';const vs=LABLANGS.filter(x=>x.l===l);if(vs.length<2)return'';return`<label class="sr" for="labver">Version</label><select id="labver" data-k="ver" title="Compiler / version">${vs.map(v=>`<option value="${esc(v.n)}" ${it.ver==v.n?'selected':''}>${esc(v.d||v.n)}</option>`).join('')}</select>`}

function renderLab(host,dock){if(host===undefined&&typeof TAB!='undefined'&&TAB=='lab'&&$('#main')){host=$('#main');dock=false}if(host===undefined){host=LABHOST.el&&LABHOST.el.isConnected?LABHOST.el:$('#main');dock=LABHOST.el&&LABHOST.el.isConnected?LABHOST.dock:false}LABHOST.el=host;LABHOST.dock=dock;const L=labState();const it=labCur();const info=labInfo(it.lang);
  host.innerHTML=`${dock||LABSOLO?'':`<div class="vh lab-vh"><h1>Code lab</h1><p class="mute" style="margin:0">Write code for your research, run it, and see exactly where anything breaks. Saved with this paper.</p></div>`}
<div class="lab${dock?' dock':''}">
${dock?`<div class="labfsel"><label class="sr" for="labpick">Program</label><select id="labpick" data-k="pick">${L.items.map(x=>`<option value="${x.id}" ${x.id===L.cur?'selected':''}>${esc(x.name)}.${esc(labInfo(x.lang).x)}</option>`).join('')}</select><button class="ghost sm" data-act="labnew">+ New</button></div>`:`<aside class="labfiles" aria-label="My programs"><div class="row" style="justify-content:space-between;align-items:center"><b>My programs</b><button class="ghost sm" data-act="labnew" title="New program">+ New</button></div>
<ul>${L.items.map(x=>`<li${x.id===L.cur?' class="on"':''}><button class="labf" data-act="labopen" data-id="${x.id}"><span class="labext">.${esc(labInfo(x.lang).x)}</span>${esc(x.name)}</button><button class="x" data-act="labdel" data-id="${x.id}" aria-label="Delete ${esc(x.name)}">×</button></li>`).join('')}</ul>
<div class="labfa"><button class="ghost sm" data-act="labzip">Download all (.zip)</button></div></aside>`}
<section class="labmain">
<div class="labbar"><label class="sr" for="labname">File name</label><input id="labname" class="labname" value="${esc(it.name)}" maxlength="60" data-k="name"><span class="labdot">.${esc(info.x)}</span>
<label class="sr" for="lablang">Language</label><select id="lablang" data-k="lang">${labLangOptions(it.lang)}</select>${labVersionOptions(it)}
<span class="sp"></span><button class="ghost sm" data-act="labex" title="Load an example">Example</button><button class="ghost sm" data-act="labdl" title="Download this file">Download</button>${LABSOLO?'':`<button class="ghost sm" data-act="labins" title="Put the code and its output in your paper">Insert into paper</button>`}<button class="ghost sm" data-act="labtools" aria-pressed="${!!UI().labtools}">Options</button><button class="btn labrun" data-act="labrun" id="labrunb" title="Run (Ctrl+Enter)">▶ Run</button><button class="ghost sm" data-act="labstop" id="labstopb" hidden>■ Stop</button></div>
<div class="labopts" ${UI().labtools?'':'hidden'}><label>Input (stdin)<textarea id="labstdin" data-k="stdin" rows="3" placeholder="Anything your program reads with input(), cin, Scanner…">${esc(it.stdin||'')}</textarea></label>${info.run=='remote'?`<label>Compiler flags<input id="labopt" data-k="opt" value="${esc(it.opt||'')}" placeholder="e.g. -O2 -Wall"></label><label>Program arguments<input id="labargs" data-k="args" value="${esc(it.args||'')}" placeholder="e.g. data.csv 10"></label>`:''}</div>
<div class="labed" id="labed"><textarea id="labsrc" spellcheck="false" aria-label="Code">${esc(it.src||'')}</textarea></div>
<div class="labout"><div class="labtabs"><div class="labtl" role="tablist" aria-label="Output"><button role="tab" data-act="labtab" data-t="console" aria-selected="${(LAB&&LAB.tab||'console')=='console'}">Console</button><button role="tab" data-act="labtab" data-t="preview" aria-selected="${(LAB&&LAB.tab)=='preview'}">Preview</button><button role="tab" data-act="labtab" data-t="problems" aria-selected="${(LAB&&LAB.tab)=='problems'}">Problems <span id="labpn" class="labpn" hidden></span></button></div><span class="sp"></span><span id="labstat" class="mute"></span><button class="ghost sm" data-act="labcopy">Copy output</button></div>
<div class="labpane" id="labp-console" ${(LAB&&LAB.tab||'console')=='console'?'':'hidden'}><pre id="labcon" aria-live="polite"><span class="mute">Press ▶ Run (or Ctrl+Enter).</span></pre></div>
<div class="labpane" id="labp-preview" ${(LAB&&LAB.tab)=='preview'?'':'hidden'}><div id="labprev" class="labprev"><p class="mute">Graphics, charts and web pages show up here.</p></div></div>
<div class="labpane" id="labp-problems" ${(LAB&&LAB.tab)=='problems'?'':'hidden'}><ul id="labprob" class="labprob"><li class="mute">No problems found yet.</li></ul></div></div>
</section></div>`;
  LAB=Object.assign(LAB||{},{tab:(LAB&&LAB.tab)||'console',cm:null,errs:[]});labMount();if(!LABLANGS)labLangs().then(()=>{const s=$('#lablang');if(s){s.innerHTML=labLangOptions(labCur().lang);const vb=$('#labver');if(!vb&&labRemoteLang(labCur().lang))labRerender()}})}

async function labMount(){const it=labCur();const info=labInfo(it.lang);const ta=$('#labsrc');if(!ta)return;if(info.run=='py'||labState().items.some(x=>x.lang=='python'))setTimeout(labPyWarm,50);if(labRemoteLang(it.lang))labLangs();
  try{labCss(CMV+'codemirror.min.css');await labScript(CMV+'codemirror.min.js');for(const a of ['addon/edit/matchbrackets','addon/edit/closebrackets','addon/selection/active-line','addon/comment/comment'])await labScript(CMV+a+'.min.js');for(const f of info.f)await labScript(CMV+'mode/'+f+'/'+f+'.min.js')}
  catch(e){ta.classList.add('labplain');ta.addEventListener('input',()=>{it.src=ta.value;labDirty()});ta.addEventListener('keydown',labKeys);return}
  if(!$('#labsrc')||$('#labsrc')!==ta)return;
  const cm=CodeMirror.fromTextArea(ta,{mode:info.m,lineNumbers:true,matchBrackets:true,autoCloseBrackets:true,styleActiveLine:true,indentUnit:info.run=='py'||it.lang=='r:Python'?4:2,tabSize:4,indentWithTabs:false,lineWrapping:false,gutters:['labgut','CodeMirror-linenumbers'],
    extraKeys:{Esc:c=>{c.__out=1;toast('Press Tab to leave the editor')},'Ctrl-Enter':()=>ACT.labrun(),'Cmd-Enter':()=>ACT.labrun(),'Ctrl-S':()=>{labSave(true)},'Cmd-S':()=>{labSave(true)},'Ctrl-/':'toggleComment','Cmd-/':'toggleComment','Shift-Tab':c=>c.__out?CodeMirror.Pass:c.indentSelection('subtract'),Tab:c=>c.__out?CodeMirror.Pass:c.somethingSelected()?c.indentSelection('add'):c.replaceSelection(' '.repeat(c.getOption('indentUnit')),'end')}});
  LAB.cm=cm;const inp=cm.getInputField();inp.setAttribute('aria-label','Code editor. Press Escape, then Tab, to leave.');cm.on('keydown',(c,e)=>{if(e.key=='Tab'&&c.__out){e.codemirrorIgnore=true;return}if(!['Escape','Tab','Shift'].includes(e.key))c.__out=0});cm.on('blur',c=>{c.__out=0});cm.on('change',(c,ch)=>{it.src=cm.getValue();if(ch&&ch.origin!='setValue')it.tpl=false;labClearErr();labDirty()});setTimeout(()=>cm.refresh(),30)}
function labKeys(e){if((e.ctrlKey||e.metaKey)&&e.key=='Enter'){e.preventDefault();ACT.labrun()}if((e.ctrlKey||e.metaKey)&&e.key=='s'){e.preventDefault();labSave(true)}}
let LABT=null;function labDirty(){clearTimeout(LABT);LABT=setTimeout(()=>labSave(),700)}
function labSave(say){const it=labCur();if(LAB&&LAB.cm)it.src=LAB.cm.getValue();it.t=Date.now();touch();if(say)toast('Saved to My programs')}
const labSrc=()=>LAB&&LAB.cm?LAB.cm.getValue():(($('#labsrc')||{}).value||'');

/* ---- output helpers ---- */
const labCon=()=>$('#labcon');
function labOut(txt,cls){const c=labCon();if(!c)return;if(c.dataset.fresh!=='0'){c.innerHTML='';c.dataset.fresh='0'}const s=document.createElement('span');if(cls)s.className=cls;s.textContent=txt;c.appendChild(s);if(c.childNodes.length>4000)c.removeChild(c.firstChild);c.scrollTop=c.scrollHeight}
function labTab(t){LAB.tab=t;['console','preview','problems'].forEach(k=>{const p=$('#labp-'+k);if(p)p.hidden=k!==t});$$('.labtabs [role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t))}
function labStatus(t){const s=$('#labstat');if(s)s.textContent=t}
function labBusy(on){const r=$('#labrunb'),s=$('#labstopb');if(r)r.disabled=on;if(s)s.hidden=!on;if(r)r.textContent=on?'Running…':'▶ Run'}
function labClearErr(){const cm=LAB&&LAB.cm;if(cm&&LAB.marks){LAB.marks.forEach(f=>{try{f()}catch(_){}});cm.clearGutter('labgut')}LAB&&(LAB.marks=[])}
function labShowErrors(errs,raw){labClearErr();LAB.errs=errs;const cm=LAB.cm;const pn=$('#labpn');const ul=$('#labprob');
  if(pn){pn.hidden=!errs.length;pn.textContent=errs.length}
  if(ul)ul.innerHTML=errs.length?errs.map((e,i)=>`<li class="${e.warn?'warn':'err'}"><button class="labjump" data-act="labjump" data-l="${e.line}"><b>Line ${e.line}${e.col?':'+e.col:''}</b> ${esc(e.msg)}</button>${labHint(e.msg)?`<p class="labhint">${esc(labHint(e.msg))}</p>`:''}</li>`).join(''):(raw?`<li class="err"><b>Error</b> ${esc(String(raw).split('\n').filter(Boolean).slice(-1)[0]||'')}${labHint(raw)?`<p class="labhint">${esc(labHint(raw))}</p>`:''}</li>`:'<li class="mute">No problems found.</li>');
  if(!cm)return;LAB.marks=[];
  errs.forEach(e=>{const ln=e.line-1;if(ln<0||ln>=cm.lineCount())return;const cls=e.warn?'labwarnline':'laberrline';cm.addLineClass(ln,'background',cls);LAB.marks.push(()=>cm.removeLineClass(ln,'background',cls));
    const g=document.createElement('span');g.className='labgm'+(e.warn?' warn':'');g.title=e.msg;g.textContent=e.warn?'!':'●';cm.setGutterMarker(ln,'labgut',g);
    const w=document.createElement('div');w.className='labwidget'+(e.warn?' warn':'');w.textContent=(e.warn?'Warning: ':'')+e.msg+(labHint(e.msg)?'   '+labHint(e.msg):'');const lw=cm.addLineWidget(ln,w,{coverGutter:false,noHScroll:true});LAB.marks.push(()=>lw.clear())});
  const first=errs.find(e=>!e.warn)||errs[0];if(first)cm.scrollIntoView({line:first.line-1,ch:0},120)}

/* ---- runners ---- */
let LABPY=null,LABPYQ=null;
const LABTURTLE=String.raw`"""Citenest turtle: draws in the Preview tab instead of a window."""
import math as _m, json as _j
_cmds = []
_state = {'bg': 'white', 'title': '', 'tracer': 1, 'cmode': 1.0}
_used = [False]
def _css(c):
    if isinstance(c, (tuple, list)) and len(c) == 3:
        k = 255.0 / _state['cmode'] if _state['cmode'] != 255 else 1.0
        r, g, b = (max(0, min(255, int(round(float(v) * k)))) for v in c)
        return 'rgb(%d,%d,%d)' % (r, g, b)
    return str(c)
def _color_args(args):
    if len(args) == 3 and all(isinstance(a, (int, float)) for a in args):
        return tuple(args)
    if len(args) == 1:
        return args[0]
    raise TypeError('bad color arguments: %r' % (args,))
class Vec2D(tuple):
    def __new__(cls, x, y): return tuple.__new__(cls, (x, y))
    def __add__(self, o): return Vec2D(self[0] + o[0], self[1] + o[1])
    def __sub__(self, o): return Vec2D(self[0] - o[0], self[1] - o[1])
    def __abs__(self): return (self[0] ** 2 + self[1] ** 2) ** 0.5
    def __repr__(self): return '(%.2f,%.2f)' % self
class Turtle:
    def __init__(self, shape='classic', visible=True, **kw):
        _used[0] = True
        self._x = 0.0; self._y = 0.0; self._h = 0.0; self._down = True
        self._pc = 'black'; self._fc = 'black'; self._w = 1; self._speed = 3
        self._fill = None; self._vis = visible; self._id = len(_tl); _tl.append(self)
        self._mode = 'standard'
    # movement
    def _move(self, nx, ny):
        if self._down:
            _cmds.append(['l', round(self._x, 3), round(self._y, 3), round(nx, 3), round(ny, 3), self._pc, self._w, self._speed])
        else:
            _cmds.append(['m', round(nx, 3), round(ny, 3), self._speed])
        self._x, self._y = nx, ny
        if self._fill is not None: self._fill.append((round(nx, 3), round(ny, 3)))
    def forward(self, d):
        a = _m.radians(self._h); self._move(self._x + d * _m.cos(a), self._y + d * _m.sin(a))
    fd = forward
    def backward(self, d): self.forward(-d)
    bk = back = backward
    def left(self, a): self._h = (self._h + a) % 360
    lt = left
    def right(self, a): self._h = (self._h - a) % 360
    rt = right
    def goto(self, x, y=None):
        if y is None: x, y = x
        self._move(float(x), float(y))
    setpos = setposition = goto
    def teleport(self, x=None, y=None, **kw):
        d = self._down; self._down = False; self.goto(self._x if x is None else x, self._y if y is None else y); self._down = d
    def setx(self, x): self.goto(x, self._y)
    def sety(self, y): self.goto(self._x, y)
    def setheading(self, a): self._h = a % 360
    seth = setheading
    def home(self): self.goto(0, 0); self._h = 0.0
    def circle(self, radius, extent=None, steps=None):
        if extent is None: extent = 360
        frac = abs(extent) / 360.0
        if steps is None: steps = 1 + int(min(11 + abs(radius) / 6.0, 59.0) * frac)
        w = 1.0 * extent / steps; w2 = 0.5 * w
        l = 2.0 * radius * _m.sin(_m.radians(w2))
        if radius < 0: l, w, w2 = -l, -w, -w2
        self.left(w2)
        for _ in range(steps):
            self.forward(l); self.left(w)
        self.left(-w2)
    def dot(self, size=None, *color):
        c = _css(_color_args(color)) if color else self._pc
        _cmds.append(['d', round(self._x, 3), round(self._y, 3), size or max(self._w + 4, self._w * 2), c, self._speed])
    def stamp(self):
        _cmds.append(['s', round(self._x, 3), round(self._y, 3), self._h, self._fc, self._pc]); return len(_cmds)
    def write(self, arg, move=False, align='left', font=('Arial', 8, 'normal')):
        f = list(font) + [None] * 3
        _cmds.append(['t', round(self._x, 3), round(self._y, 3), str(arg), self._pc, align, f[0] or 'Arial', f[1] or 8, f[2] or 'normal'])
    # pen
    def penup(self): self._down = False
    pu = up = penup
    def pendown(self): self._down = True
    pd = down = pendown
    def isdown(self): return self._down
    def pensize(self, w=None):
        if w is None: return self._w
        self._w = w
    width = pensize
    def speed(self, s=None):
        if s is None: return self._speed
        names = {'fastest': 0, 'fast': 10, 'normal': 6, 'slow': 3, 'slowest': 1}
        self._speed = names.get(s, s) if isinstance(s, str) else int(s)
    def pencolor(self, *a):
        if not a: return self._pc
        self._pc = _css(_color_args(a))
    def fillcolor(self, *a):
        if not a: return self._fc
        self._fc = _css(_color_args(a))
    def color(self, *a):
        if not a: return (self._pc, self._fc)
        if len(a) == 2: self._pc = _css(a[0]); self._fc = _css(a[1])
        else: self._pc = self._fc = _css(_color_args(a))
    def begin_fill(self):
        self._fill = [(round(self._x, 3), round(self._y, 3))]; self._fstart = len(_cmds)
    def end_fill(self):
        if self._fill and len(self._fill) > 2:
            _cmds.append(['f', self._fill, self._fc, self._fstart])
        self._fill = None
    def filling(self): return self._fill is not None
    def pen(self, **kw):
        if 'pencolor' in kw: self.pencolor(kw['pencolor'])
        if 'fillcolor' in kw: self.fillcolor(kw['fillcolor'])
        if 'pensize' in kw: self.pensize(kw['pensize'])
        if 'pendown' in kw: self._down = kw['pendown']
        if 'speed' in kw: self.speed(kw['speed'])
    # state
    def position(self): return Vec2D(self._x, self._y)
    pos = position
    def xcor(self): return self._x
    def ycor(self): return self._y
    def heading(self): return self._h
    def towards(self, x, y=None):
        if y is None: x, y = x
        return _m.degrees(_m.atan2(y - self._y, x - self._x)) % 360
    def distance(self, x, y=None):
        if y is None: x, y = x
        return _m.hypot(x - self._x, y - self._y)
    def hideturtle(self): self._vis = False
    ht = hideturtle
    def showturtle(self): self._vis = True
    st = showturtle
    def isvisible(self): return self._vis
    def shape(self, name=None): return 'classic' if name is None else None
    def shapesize(self, *a, **k): pass
    turtlesize = shapesize
    def clear(self): _cmds.append(['c'])
    def reset(self): _cmds.append(['c']); self.__init__()
    def clone(self):
        t = Turtle(); t.__dict__.update({k: v for k, v in self.__dict__.items() if k != '_id'}); return t
    def getscreen(self): return _screen
    def onclick(self, *a, **k): pass
    def ondrag(self, *a, **k): pass
    def undo(self): pass
    def degrees(self, full=360.0): pass
    def radians(self): pass
    def setundobuffer(self, n): pass
_tl = []
class _Screen:
    def bgcolor(self, *a):
        if not a: return _state['bg']
        _state['bg'] = _css(_color_args(a)); _cmds.append(['b', _state['bg']])
    def bgpic(self, *a): pass
    def title(self, t): _state['title'] = str(t)
    def setup(self, width=0.5, height=0.75, startx=None, starty=None): pass
    def screensize(self, *a, **k): return (400, 300)
    def tracer(self, n=None, delay=None):
        if n is None: return _state['tracer']
        _state['tracer'] = n; _cmds.append(['r', n])
    def update(self): _cmds.append(['u'])
    def delay(self, d=None): return 0
    def colormode(self, m=None):
        if m is None: return _state['cmode']
        _state['cmode'] = m
    def mainloop(self): pass
    done = mainloop
    def exitonclick(self): pass
    def bye(self): pass
    def clear(self): _cmds.append(['c'])
    clearscreen = clear
    def reset(self): _cmds.append(['c'])
    resetscreen = reset
    def turtles(self): return list(_tl)
    def window_width(self): return 640
    def window_height(self): return 480
    def listen(self, *a): pass
    def onkey(self, *a, **k): pass
    onkeypress = onkeyrelease = onkey
    def onclick(self, *a, **k): pass
    onscreenclick = onclick
    def ontimer(self, fun, t=0):
        try: fun()
        except Exception: pass
    def textinput(self, title, prompt): return input(prompt)
    def numinput(self, title, prompt, default=None, minval=None, maxval=None):
        try: return float(input(prompt))
        except Exception: return default
    def register_shape(self, *a, **k): pass
    addshape = register_shape
    def getcanvas(self): return None
    def mode(self, m=None): return 'standard'
_screen = _Screen()
def Screen(): return _screen
def _pen():
    if not _tl: Turtle()
    return _tl[0]
Pen = RawTurtle = RawPen = Turtle
TurtleScreen = _Screen
def __getattr__(name):
    if hasattr(_Screen, name): return getattr(_screen, name)
    if hasattr(Turtle, name): return getattr(_pen(), name)
    raise AttributeError(name)
for _n in [n for n in dir(Turtle) if not n.startswith('_')]:
    globals()[_n] = (lambda n: lambda *a, **k: getattr(_pen(), n)(*a, **k))(_n)
for _n in [n for n in dir(_Screen) if not n.startswith('_')]:
    globals()[_n] = (lambda n: lambda *a, **k: getattr(_screen, n)(*a, **k))(_n)
done = mainloop = exitonclick = bye = lambda *a, **k: None
class Terminator(Exception): pass
class TurtleGraphicsError(Exception): pass
def _export():
    return _j.dumps({'used': _used[0], 'bg': _state['bg'], 'title': _state['title'], 'cmds': _cmds[:200000],
                     'turtles': [[t._x, t._y, t._h, t._pc, t._fc, t._vis] for t in _tl]})
def _reset_all():
    del _cmds[:]; del _tl[:]; _used[0] = False; _state.update({'bg': 'white', 'title': '', 'tracer': 1, 'cmode': 1.0})
`;
const LABPYPRE=["import sys, importlib, importlib.util","if '/home/pyodide/cnlib' not in sys.path: sys.path.insert(0, '/home/pyodide/cnlib')","importlib.invalidate_caches()","_t = sys.modules.get('turtle')","if _t is not None and hasattr(_t, '_reset_all'): _t._reset_all()","elif _t is not None: del sys.modules['turtle']","from pyodide.code import find_imports","_cn_skip = {'turtle', 'tkinter', 'pygame', '__future__', 'js', 'pyodide'}","_cn_miss = []","for _m in find_imports(__cn_src):","    if _m in _cn_skip: continue","    try:","        if importlib.util.find_spec(_m) is None: _cn_miss.append(_m)","    except Exception: _cn_miss.append(_m)","_cn_miss"].join('\n');
const LABPYINST=["import micropip","_cn_map = {'sklearn': 'scikit-learn', 'PIL': 'pillow', 'bs4': 'beautifulsoup4', 'yaml': 'pyyaml', 'cv2': 'opencv-python', 'skimage': 'scikit-image', 'dateutil': 'python-dateutil', 'Crypto': 'pycryptodome', 'attr': 'attrs', 'docx': 'python-docx', 'dotenv': 'python-dotenv'}","for _m in __cn_miss:","    try:","        await micropip.install(_cn_map.get(_m, _m))","    except Exception:","        pass","importlib.invalidate_caches()"].join('\n');
const LABPYPOST=["import sys","_t = sys.modules.get('turtle')","_t._export() if _t is not None and hasattr(_t, '_export') and _t._used[0] else ''"].join('\n');
/* draw a turtle program in Preview, animated at the program's speed */
function labTurtleDraw(T){if(!T||!T.used||!T.cmds)return;LAB.turtle=T;if(LAB.tanim)cancelAnimationFrame(LAB.tanim);const box=$('#labprev');if(!box)return;box.innerHTML=`<div class="labturtle"><canvas aria-label="Turtle drawing${T.title?': '+esc(T.title):''}" role="img"></canvas><div class="row" style="gap:8px;justify-content:center"><button class="ghost sm" data-act="labtreplay">Replay</button><button class="ghost sm" data-act="labtpng">Download image</button></div></div>`;
  const cv=box.querySelector('canvas');const W=Math.min(900,Math.max(320,(box.clientWidth||680)-24)),H=Math.round(W*0.66);const dpr=devicePixelRatio||1;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';const g=cv.getContext('2d');g.scale(dpr,dpr);g.lineCap='round';g.lineJoin='round';
  let x0=0,x1=0,y0=0,y1=0;const ext=(x,y)=>{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y};T.cmds.forEach(c=>{if(c[0]=='l'){ext(c[1],c[2]);ext(c[3],c[4])}else if(c[0]=='m'||c[0]=='d'||c[0]=='t')ext(c[1],c[2])});
  let sc=1,ox=0,oy=0;if(x0<-W/2+12||x1>W/2-12||y0<-H/2+12||y1>H/2-12){sc=Math.min((W-36)/Math.max(1,x1-x0),(H-36)/Math.max(1,y1-y0));ox=(x0+x1)/2;oy=(y0+y1)/2}
  const X=x=>W/2+(x-ox)*sc,Y=y=>H/2-(y-oy)*sc;let bg='white';const paintBg=()=>{g.fillStyle=bg;g.fillRect(0,0,W,H)};paintBg();
  const D={0:0,1:26,2:20,3:14,4:10,5:8,6:6,7:4,8:3,9:2,10:1};let tracer=1;const times=[];let tt=0;T.cmds.forEach(c=>{if(c[0]=='r')tracer=c[1];const sp=c[0]=='l'||c[0]=='m'?c[7]??c[3]:c[0]=='d'?c[5]:6;tt+=tracer?(D[sp]??6):0;times.push(tt)});const k=tt>7000?7000/tt:1;
  const lines=[];const draw=c=>{const o=c[0];if(o=='b'){bg=c[1];paintBg();lines.forEach(L=>stroke(L))}else if(o=='c'){paintBg();lines.length=0}else if(o=='l'){lines.push(c);stroke(c)}else if(o=='d'){g.fillStyle=c[4];g.beginPath();g.arc(X(c[1]),Y(c[2]),Math.max(1,c[3]*sc/2),0,Math.PI*2);g.fill()}
    else if(o=='f'){g.fillStyle=c[2];g.beginPath();c[1].forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1])));g.closePath();g.fill();lines.slice().forEach(L=>{if(T.cmds.indexOf(L)>=c[3])stroke(L)})}
    else if(o=='t'){g.fillStyle=c[4];g.font=`${c[8]=='bold'?'700 ':c[8]=='italic'?'italic ':''}${Math.max(8,c[7]*1.33*Math.max(sc,.6))}px ${c[6]},sans-serif`;g.textAlign=c[5]=='center'?'center':c[5]=='right'?'right':'left';g.textBaseline='alphabetic';g.fillText(c[3],X(c[1]),Y(c[2]))}
    else if(o=='s'){arrow(c[1],c[2],c[3],c[4],c[5])}};
  function stroke(c){g.strokeStyle=c[5];g.lineWidth=Math.max(.6,(+c[6]||1)*Math.min(1,Math.max(sc,.5)));g.beginPath();g.moveTo(X(c[1]),Y(c[2]));g.lineTo(X(c[3]),Y(c[4]));g.stroke()}
  function arrow(x,y,h,fc,pc){const a=h*Math.PI/180,cx=X(x),cy=Y(y),s=9;g.save();g.translate(cx,cy);g.rotate(-a);g.beginPath();g.moveTo(s,0);g.lineTo(-s*.8,s*.6);g.lineTo(-s*.4,0);g.lineTo(-s*.8,-s*.6);g.closePath();g.fillStyle=fc||'#000';g.strokeStyle=pc||'#000';g.lineWidth=1;g.fill();g.stroke();g.restore()}
  let i=0;const start=performance.now();const step=now=>{const el=(now-start)/Math.max(k,1e-6)*1;while(i<T.cmds.length&&times[i]*k<=now-start){draw(T.cmds[i]);i++}if(i<T.cmds.length)LAB.tanim=requestAnimationFrame(step);else (T.turtles||[]).forEach(t=>{if(t[5])arrow(t[0],t[1],t[2],t[4],t[3])})};LAB.tanim=requestAnimationFrame(step);LAB.tcanvas=cv;labTab('preview')}
Object.assign(ACT,{labtreplay:()=>{if(LAB&&LAB.turtle)labTurtleDraw(LAB.turtle)},labtpng:()=>{const c=LAB&&LAB.tcanvas;if(!c)return;const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download=(labCur().name||'drawing')+'.png';a.click()}});

function labPyWorker(){if(LABPY)return LABPY;const code=`importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');let py=null;
async function boot(){if(py)return py;py=await loadPyodide();py.setStdout({batched:s=>postMessage({t:'out',s:s+'\\n'})});py.setStderr({batched:s=>postMessage({t:'err',s:s+'\\n'})});return py}
onmessage=async e=>{if(e.data&&e.data.warm){try{await boot();postMessage({t:'warm'})}catch(err){postMessage({t:'warmfail'})}return}const {src,stdin,tur,pre,inst,post}=e.data;let p=null;try{p=await boot();postMessage({t:'ready'});if(tur){try{p.FS.mkdirTree('/home/pyodide/cnlib')}catch(_){}p.FS.writeFile('/home/pyodide/cnlib/turtle.py',tur)}p.globals.set('__cn_src',src);const lines=String(stdin||'').split('\\n');let k=0;p.setStdin({stdin:()=>k<lines.length?lines[k++]:null});
  try{await p.loadPackagesFromImports(src,{messageCallback:m=>postMessage({t:'info',s:m+'\\n'})})}catch(err){}  try{const miss=(await p.runPythonAsync(pre)).toJs();if(miss.length){postMessage({t:'info',s:'Installing '+miss.join(', ')+'…\\n'});await p.loadPackage('micropip');p.globals.set('__cn_miss',p.toPy(miss));await p.runPythonAsync(inst)}}catch(err){}
  const mpl=/matplotlib|seaborn|pandas\\.plotting|\\.plot\\(/.test(src);if(mpl){await p.runPythonAsync("import os\\nos.environ['MPLBACKEND']='AGG'\\ntry:\\n import matplotlib\\n matplotlib.use('AGG')\\nexcept Exception: pass")}
  try{await p.runPythonAsync(src,{filename:'main.py'})}finally{try{const tj=await p.runPythonAsync(post);if(tj)postMessage({t:'turtle',v:tj})}catch(_){}}
  if(mpl){const imgs=await p.runPythonAsync("import io,base64\\nout=[]\\ntry:\\n import matplotlib.pyplot as plt\\n for n in plt.get_fignums():\\n  b=io.BytesIO(); plt.figure(n).savefig(b,format='png',dpi=110,bbox_inches='tight'); out.append(base64.b64encode(b.getvalue()).decode())\\n plt.close('all')\\nexcept Exception: pass\\nout");postMessage({t:'imgs',v:imgs.toJs()});imgs.destroy&&imgs.destroy()}
  postMessage({t:'done'})}catch(err){postMessage({t:'fail',s:String(err&&err.message||err)})}}`;
  LABPY=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));return LABPY}
let LABPYREADY=false;function labPyWarm(){if(LABPYREADY||(LABPY&&LABPY.__warming))return;const w=labPyWorker();w.__warming=true;if(!LAB||!LAB.running)labStatus('Getting Python ready…');w.onmessage=e=>{if(e.data.t=='warm'){LABPYREADY=true;w.__warming=false;if(!LAB||!LAB.running)labStatus('Python is ready')}};w.postMessage({warm:true})}
function labRunPy(src,stdin){return new Promise(res=>{const w=labPyWorker();let booted=false;labStatus(LABPYREADY?'Running…':'Getting Python ready (only slow the first time)…');
  w.onmessage=e=>{const d=e.data;if(d.t=='warm'){LABPYREADY=true;w.__warming=false}if(d.t=='ready'){LABPYREADY=true;w.__warming=false;if(!booted){booted=true;labStatus('Running…')}}else if(d.t=='out')labOut(d.s);else if(d.t=='err')labOut(d.s,'stderr');else if(d.t=='info')labStatus(d.s.trim().slice(0,80));
    else if(d.t=='imgs'){if(d.v&&d.v.length){$('#labprev').innerHTML=d.v.map(b=>`<img alt="Chart from your code" src="data:image/png;base64,${b}">`).join('');labTab('preview')}}
    else if(d.t=='turtle'){try{labTurtleDraw(JSON.parse(d.v))}catch(_){}}
    else if(d.t=='done')res({ok:true});else if(d.t=='fail'){labOut(d.s,'stderr');res({ok:false,err:d.s})}};
  w.onerror=e=>{res({ok:false,err:String(e.message||'Python crashed')})};LABPYQ=res;w.postMessage({src,stdin,tur:LABTURTLE,pre:LABPYPRE,inst:LABPYINST,post:LABPYPOST})})}
function labFrame(html){const box=$('#labprev');box.innerHTML='';const f=document.createElement('iframe');f.className='labframe';f.title='Preview of your program';f.setAttribute('sandbox','allow-scripts allow-modals');f.src='/code/frame';f.addEventListener('load',()=>f.contentWindow&&f.contentWindow.postMessage({cnrun:html},'*'),{once:true});box.appendChild(f);LAB.frame=f;return f}
const LABBRIDGE=`<script>(function(){const send=(t,a)=>parent.postMessage({lab:1,t,s:a},'*');const fmt=v=>{try{return typeof v=='string'?v:v instanceof Error?v.message:JSON.stringify(v,(k,x)=>typeof x=='bigint'?x+'n':x,2)??String(v)}catch(e){return String(v)}};['log','info','warn','error','debug'].forEach(k=>{const o=console[k];console[k]=(...a)=>{send(k=='error'?'err':k=='warn'?'warn':'out',a.map(fmt).join(' ')+'\\n');o.apply(console,a)}});addEventListener('error',e=>{send('rt',{msg:e.message,line:e.lineno,col:e.colno,src:e.filename||''})});addEventListener('unhandledrejection',e=>send('rt',{msg:'Unhandled promise rejection: '+fmt(e.reason),line:0}));window.__labDone=()=>send('done','')})()<\/script>`;
async function labRunJS(code,kind){if(kind=='p5'&&!LAB.p5txt){try{const r=await fetch('https://cdn.jsdelivr.net/npm/p5@1.11.1/lib/p5.min.js');LAB.p5txt=(await r.text()).replace(/<\/script/gi,'<\\/script')}catch(e){labOut('Couldn’t load p5.js. Check your internet connection.\n','stderr');return{ok:false}}}
return new Promise(res=>{let html;const user=JSON.stringify(String(code)+'\n//# sourceURL=main.js').replace(/<\//g,'<\\/');
  if(kind=='html'){html=String(code).replace(/<head[^>]*>/i,m=>m+LABBRIDGE);if(html===code)html=LABBRIDGE+code}
  else if(kind=='p5')html=`<!doctype html><html><head>${LABBRIDGE}<style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#fff}</style><script>${LAB.p5txt}<\/script></head><body><script>(function(){const s=document.createElement('script');s.textContent=${user};document.body.appendChild(s);})()<\/script></body></html>`;
  else html=`<!doctype html><html><head>${LABBRIDGE}<style>body{margin:0;font-family:system-ui;background:#fff}canvas{display:block;max-width:100%}</style></head><body><canvas id="canvas" width="600" height="400"></canvas><script>(function(){const s=document.createElement('script');s.textContent=${user};document.body.appendChild(s);window.__labDone()})()<\/script></body></html>`;
  LAB.jsErrs=[];LAB.onmsg&&removeEventListener('message',LAB.onmsg);
  LAB.onmsg=e=>{const d=e.data;if(!d||!d.lab||!LAB.frame||e.source!==LAB.frame.contentWindow)return;if(d.t=='out')labOut(d.s);else if(d.t=='warn')labOut(d.s,'warn');else if(d.t=='err')labOut(d.s,'stderr');
    else if(d.t=='rt'){const ln=kind=='html'?d.s.line:(/main\.js/.test(d.s.src)||!d.s.src?d.s.line:0);labOut(d.s.msg+(ln?` (line ${ln})`:'')+'\n','stderr');if(ln){LAB.jsErrs.push({line:ln,col:d.s.col,msg:d.s.msg});labShowErrors(LAB.jsErrs)}else labShowErrors([],d.s.msg)}};
  addEventListener('message',LAB.onmsg);labFrame(html);
  const usesG=kind!='js'||/canvas|document\.|requestAnimationFrame|getContext/.test(code);if(usesG)labTab('preview');setTimeout(()=>res({ok:!LAB.jsErrs.length,live:true}),600)})}
async function labRunTS(code){try{await labScript('https://cdn.jsdelivr.net/npm/typescript@5.6.3/lib/typescript.js')}catch(e){labOut('Couldn’t load the TypeScript compiler.\n','stderr');return{ok:false}}
  const r=ts.transpileModule(code,{reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.None}});const errs=(r.diagnostics||[]).map(d=>{const p=d.file&&d.start!=null?d.file.getLineAndCharacterOfPosition(d.start):{line:-1,character:0};return{line:p.line+1,col:p.character+1,msg:ts.flattenDiagnosticMessageText(d.messageText,'\n')}}).filter(e=>e.line>0);
  if(errs.length){labShowErrors(errs);errs.forEach(e=>labOut(`main.ts:${e.line}:${e.col}  ${e.msg}\n`,'stderr'));return{ok:false,errs:true}}
  return labRunJS(r.outputText,'js')}
async function labRunSQL(code){try{await labScript('https://cdn.jsdelivr.net/npm/sql.js@1.11.0/dist/sql-wasm.js');if(!LAB.SQL)LAB.SQL=await initSqlJs({locateFile:f=>'https://cdn.jsdelivr.net/npm/sql.js@1.11.0/dist/'+f})}catch(e){labOut('Couldn’t load SQLite.\n','stderr');return{ok:false}}
  const db=new LAB.SQL.Database();try{const res=db.exec(code);if(!res.length)labOut('Done. (No rows to show.)\n');
    $('#labprev').innerHTML=res.map(t=>`<table class="labtbl"><thead><tr>${t.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.values.slice(0,500).map(r=>`<tr>${r.map(v=>`<td>${esc(v==null?'NULL':String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('');
    res.forEach(t=>{const w=t.columns.map((c,i)=>Math.min(30,Math.max(c.length,...t.values.slice(0,200).map(r=>String(r[i]??'NULL').length))));labOut(t.columns.map((c,i)=>c.padEnd(w[i])).join(' | ')+'\n'+w.map(n=>'-'.repeat(n)).join('-+-')+'\n'+t.values.slice(0,200).map(r=>r.map((v,i)=>String(v??'NULL').slice(0,30).padEnd(w[i])).join(' | ')).join('\n')+'\n\n')});
    if(res.length)labTab('console');return{ok:true}}
  catch(e){const m=String(e.message||e);labOut(m+'\n','stderr');let line=0;const near=m.match(/near "([^"]+)"/);if(near){const i=code.indexOf(near[1]);if(i>=0)line=code.slice(0,i).split('\n').length}labShowErrors(line?[{line,msg:m}]:[],m);return{ok:false}}finally{db.close()}}
async function labRunRemote(it,code){const L=labRemoteLang(it.lang);await labLangs();const vs=(LABLANGS||[]).filter(x=>x.l===L);const comp=(vs.find(v=>v.n===it.ver)||vs[0]||{}).n;
  if(!comp){labOut(LABLANGS&&LABLANGS.length?`${L} isn’t available right now.\n`:'Couldn’t reach the compiler server. Compiled languages need the live site (citenest.org).\n','stderr');return{ok:false}}
  labStatus('Compiling…');LAB.ctl=new AbortController();
  try{const r=await fetch('/api/run',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({compiler:comp,code,stdin:it.stdin||'',opt:it.opt||'',args:it.args||''}),signal:LAB.ctl.signal});const d=await r.json();
    if(d.error){labOut(d.error+'\n','stderr');return{ok:false}}
    const cmsg=d.compiler_message||'';if(cmsg)labOut(cmsg+(cmsg.endsWith('\n')?'':'\n'),/error/i.test(cmsg)?'stderr':'warn');
    if(d.program_output)labOut(d.program_output);if(d.program_error)labOut(d.program_error,'stderr');
    const code_=d.status!=null?+d.status:null;if(d.signal)labOut(`\n[stopped: ${d.signal}]\n`,'stderr');else if(code_!==null&&code_!==0)labOut(`\n[exit code ${code_}]\n`,'stderr');
    const errs=labParseErrors(cmsg+'\n'+(d.program_error||''),code.split('\n').length);labShowErrors(errs,(code_||d.signal)?(d.program_error||cmsg):'');
    if(!d.program_output&&!d.program_error&&!cmsg&&!code_)labOut('(Finished with no output.)\n','mute');
    return{ok:!code_&&!d.signal&&!errs.some(e=>!e.warn)}}
  catch(e){if(e.name=='AbortError'){labOut('\n[stopped]\n','stderr');return{ok:false}}labOut('Couldn’t reach the compiler server.\n','stderr');return{ok:false}}}

Object.assign(ACT,{
  labrun:async()=>{if(LAB&&LAB.running)return;const it=labCur();const code=labSrc();it.src=code;labSave();const info=labInfo(it.lang);const c=labCon();if(c){c.innerHTML='';c.dataset.fresh='0'}labShowErrors([]);
    if(info.run!='html'&&info.run!='p5'&&info.run!='js'&&info.run!='ts'&&!(info.run=='py'&&/matplotlib|\.plot\(/.test(code)))$('#labprev').innerHTML='<p class="mute">Nothing to preview for this run.</p>';
    LAB.running=true;labBusy(true);if(LAB.tab=='problems'||LAB.tab=='preview')labTab('console');const t0=performance.now();let r={ok:false};const tick=setInterval(()=>{const st=$('#labstat');if(st&&LAB.running){const sec=Math.floor((performance.now()-t0)/1000);if(sec>=1)st.textContent=st.textContent.replace(/\s·\s\d+s$/,'')+' · '+sec+'s'}},1000);
    try{if(info.run=='py'){r=await labRunPy(code,it.stdin);if(!r.ok&&r.err){const errs=labParseErrors(r.err,code.split('\n').length);labShowErrors(errs,r.err)}}
      else if(info.run=='js'||info.run=='html'||info.run=='p5')r=await labRunJS(code,info.run);else if(info.run=='ts')r=await labRunTS(code);else if(info.run=='sql')r=await labRunSQL(code);else r=await labRunRemote(it,code)}
    finally{LAB.running=false;labBusy(false);clearInterval(tick)}
    const ms=Math.round(performance.now()-t0);labStatus((r.ok?'✓ Ran':'✗ Stopped with errors')+` · ${ms<1000?ms+' ms':(ms/1000).toFixed(1)+' s'}`);
    if(!r.ok&&LAB.errs&&LAB.errs.length)labTab('problems');try{track('act','labrun:'+it.lang)}catch(_){}},
  labstop:()=>{if(LABPY&&LAB.running){LABPY.terminate();LABPY=null;LABPYREADY=false;if(LABPYQ)LABPYQ({ok:false});labOut('\n[stopped]\n','stderr')}if(LAB.ctl)LAB.ctl.abort();if(LAB.frame){LAB.frame.remove();LAB.frame=null;$('#labprev').innerHTML='<p class="mute">Stopped.</p>'}LAB.running=false;labBusy(false);labStatus('Stopped')},
  labtab:b=>labTab(b.dataset.t),
  labjump:b=>{const cm=LAB.cm;if(!cm)return;const l=+b.dataset.l-1;cm.focus();cm.setCursor({line:l,ch:0});cm.scrollIntoView({line:l,ch:0},120)},
  labnew:()=>{const L=labState();const cur=labCur();const lang=cur?cur.lang:'python';const it={id:uid(),name:'program'+(L.items.length+1),lang,src:LABEX[lang]||'',stdin:'',opt:'',t:Date.now()};L.items.push(it);L.cur=it.id;touch();if(!it.src&&labRemoteLang(lang))labTemplate(it).then(()=>labRerender());else labRerender()},
  labopen:b=>{labSave();labState().cur=b.dataset.id;touch();labRerender()},
  labdel:b=>{const L=labState();const it=L.items.find(x=>x.id===b.dataset.id);if(!it)return;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Delete?';b.classList.add('sure');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='×';b.classList.remove('sure')}},2500);return}L.items=L.items.filter(x=>x!==it);if(L.cur===it.id)L.cur=(L.items[0]||{}).id;touch();labRerender()},
  labex:async()=>{const it=labCur();const ex=LABEX[it.lang];if(ex){if(LAB.cm)LAB.cm.setValue(ex);else{it.src=ex;labRerender()}return}await labTemplate(it,true);if(LAB.cm)LAB.cm.setValue(it.src)},
  labdl:()=>{const it=labCur();const b=new Blob([labSrc()],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(it.name||'program')+'.'+labInfo(it.lang).x;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},
  labzip:async()=>{labSave();try{const Z=await loadJSZip();const z=new Z();const f=z.folder(('code').replace(/[^\w -]+/g,'').trim()||'code');const used={};labState().items.forEach(it=>{let n=(it.name||'program')+'.'+labInfo(it.lang).x;while(used[n])n=n.replace(/(\.\w+)$/,'_2$1');used[n]=1;f.file(n,it.src||'')});const b=await z.generateAsync({type:'blob'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='my programs.zip';a.click()}catch(e){toast('Couldn’t make the zip')}},
  labtools:()=>{UI().labtools=!UI().labtools;save();const o=$('.labopts');if(o)o.hidden=!UI().labtools;const b=$('[data-act=labtools]');if(b)b.setAttribute('aria-pressed',!!UI().labtools)},
  labcopy:()=>{const c=labCon();navigator.clipboard&&navigator.clipboard.writeText(c?c.innerText:'').then(()=>toast('Output copied'))}
});
async function labTemplate(it,force){const L=labRemoteLang(it.lang);if(!L)return;await labLangs();const v=(LABLANGS||[]).find(x=>x.l===L);if(!v||!v.tp)return;try{const r=await fetch('/api/template?name='+encodeURIComponent(v.tp));if(r.ok){const j=await r.json();if(j.code&&(force||!String(it.src||'').trim()))it.src=j.code;touch()}}catch(_){}}
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('.lab'))return;const it=labCur();const k=t.dataset.k;if(!k)return;
  if(k=='lang'){const old=it.lang;it.lang=t.value;if(t.value=='python')labPyWarm();it.ver='';const wasEx=!String(it.src||'').trim()||Object.values(LABEX).includes(it.src)||it.tpl;if(wasEx){it.src=LABEX[it.lang]||'';it.tpl=!LABEX[it.lang]}touch();if(wasEx&&!it.src&&labRemoteLang(it.lang))labTemplate(it,true).then(()=>labRerender());else labRerender();return}
  if(k=='ver'){it.ver=t.value;touch();return}
  if(k=='pick'){labSave();labState().cur=t.value;touch();labRerender();return}});
document.addEventListener('input',e=>{const t=e.target;if(!t.closest||!t.closest('.lab'))return;const it=labCur();const k=t.dataset.k;if(!k||k=='lang'||k=='ver'||k=='pick')return;if(k=='name'){it.name=t.value.replace(/[\\/:*?"<>|]+/g,'').slice(0,60)||'program';const li=$('.labfiles li.on .labf');if(li)li.lastChild.textContent=it.name}else{it[k]=t.value;if(k=='src')it.tpl=false}labDirty()});


const LABHOST={el:null,dock:false};let LABSOLO=false;
function labRerender(){if(LABHOST.el&&LABHOST.el.isConnected)renderLab(LABHOST.el,LABHOST.dock);else if(typeof TAB!='undefined'&&TAB=='lab')renderLab($('#main'),false)}

LABSOLO=true;
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||!ACT[b.dataset.act])return;e.preventDefault();ACT[b.dataset.act](b,e)});
function boot(){const h=$('#labhost');if(!h)return;if(!P.lab||!P.lab.items||!P.lab.items.length){P.lab={items:[],cur:null}}renderLab(h,false);addEventListener('beforeunload',()=>{try{labSave()}catch(_){}})}
if(document.readyState=='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
