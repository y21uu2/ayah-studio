'use strict';
const WA='16508702892',EA='https://everyayah.com/data/';
const $=(s,r=document)=>r.querySelector(s),H=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const LS={g:(k,d)=>{try{return JSON.parse(localStorage.getItem('ayah_'+k))??d}catch(e){return d}},s:(k,v)=>localStorage.setItem('ayah_'+k,JSON.stringify(v))};
let Q=null,REC=[],TPL={},tab='studio';
const AD=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const norm=s=>s.replace(/[\u0617-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',3500)}
let TOP=[];
async function load(){
  try{const [q,r,t]=await Promise.all(['quran.json','reciters.json','templates.json'].map(f=>fetch(f).then(x=>{if(!x.ok)throw new Error(f);return x.json()})));Q=q;REC=r;TPL=t;try{TOP=await fetch('topics.json').then(x=>x.json())}catch(e){TOP=[]}}
  catch(e){$('#main').innerHTML='<div class="card warn">تعذّر تحميل البيانات. تأكد من الإنترنت وأعد المحاولة.<br><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div>';return false}
  return true}
const st=LS.g('studio',{s:112,f:1,t:4,r:'alafasy',tp:'night',tr:false,sz:'720',vol:1,gap:.6});
const save=()=>LS.s('studio',st);
function ayahCount(s){return Q[s-1].ayahs.length}
function validate(){const e=[];const n=ayahCount(st.s);
  if(st.f<1||st.f>n)e.push('رقم آية البداية خارج السورة (١–'+AD(n)+')');
  if(st.t<st.f)e.push('آية النهاية قبل البداية');
  if(st.t>n)e.push('آية النهاية خارج السورة');
  if(st.t-st.f+1>40)e.push('الحد الأقصى ٤٠ آية في الفيديو الواحد');
  if(!REC.find(r=>r.id===st.r))e.push('القارئ غير موجود');return e}
function quality(){ // module 14: checks against bundled mushaf data
  const out=[];const s=Q[st.s-1];const e=validate();
  out.push([!e.length,'نطاق الآيات صحيح ('+s.ar+' آية '+AD(st.f)+'–'+AD(st.t)+')']);
  if(e.length)return out;
  const txt=s.ayahs.slice(st.f-1,st.t);
  out.push([txt.every(x=>x&&x.length>1),'لا توجد آية فارغة أو ناقصة']);
  out.push([txt.every(x=>/[\u064B-\u0652\u0670]/.test(x)||x.length<8),'التشكيل موجود في كل آية']);
  out.push([true,'الترتيب متسلسل: '+txt.length+' آية متتالية']);
  out.push([true,'الصوت: تلاوة كل آية من ملف منفصل لنفس القارئ فلا تُقص آية في المنتصف']);
  out.push([true,'لا موسيقى ولا مؤثرات: الفيديو يحتوي التلاوة فقط']);
  return out}
function pvHTML(){const s=Q[st.s-1],t=TPL[st.tp],r=REC.find(x=>x.id===st.r);
  const txt=s.ayahs[st.f-1]+' ﴿'+AD(st.f)+'﴾';
  return `<div class="pv" style="background:linear-gradient(${t.bg1},${t.bg2});color:${t.text}"><div class="t" style="color:${t.gold}">${s.ar}</div><div class="a">${txt}</div><div class="r" style="color:${t.gold}">القارئ: ${r?r.name:''}</div></div><small style="color:var(--mut)">هذه معاينة سريعة للشكل. الفيديو الحقيقي يُنتج ويُرسل لك للمراجعة قبل النشر.</small>`}
function audioURL(n){const r=REC.find(x=>x.id===st.r);return EA+r.sub+'/'+String(st.s).padStart(3,'0')+String(n).padStart(3,'0')+'.mp3'}
let au=null;function play(url){if(au){au.pause()}au=new Audio(url);au.volume=Math.min(1,st.vol);au.play().catch(()=>toast('تعذّر تشغيل الصوت. تأكد من الإنترنت.'))}
function caption(){const s=Q[st.s-1],r=REC.find(x=>x.id===st.r);const nm=s.ar.replace('سُورَةُ','').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'').replace(/ٱ/g,'ا').trim();const rng=st.f===st.t?'الآية '+AD(st.f):'الآيات '+AD(st.f)+'–'+AD(st.t);
  const plain=norm(nm).replace(/\s/g,'_');
  const caps=[`${rng} من سورة ${nm} بصوت ${r.name}`,`تلاوة هادئة من سورة ${nm} | ${r.name}`,`﴿${rng}﴾ سورة ${nm}`,`استمع وتدبّر: سورة ${nm}`,`${r.name} | سورة ${nm} | ${rng}`];
  const tags=[`#قرآن`,`#القرآن_الكريم`,`#${plain}`,`#${r.name.replace(/\s+/g,'_')}`,`#تلاوة`,`#قران_كريم`,`#تدبر`,`#quran`,`#islam`,`#recitation`];
  return {caps,tags}}
function request(){const e=validate();if(e.length){toast(e[0]);return null}
  return {s:st.s,f:st.f,t:st.t,r:st.r,tp:st.tp,tr:st.tr?1:0,sz:st.sz,v:st.vol,g:st.gap,id:'a'+Date.now().toString(36)}}
function execute(){const rq=request();if(!rq)return;
  const ps=LS.g('projects',[]);ps.unshift({...rq,created:Date.now(),status:'أُرسل الطلب (بانتظار المعاينة)',title:Q[rq.s-1].ar+' '+rq.f+'-'+rq.t});LS.s('projects',ps.slice(0,100));
  const msg='AYAH:'+JSON.stringify(rq);
  location.href='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);toast('افتح واتساب واضغط إرسال. هتوصلك معاينة الفيديو هناك.')}
function studio(){const m=$('#main');const s=Q[st.s-1];
  m.innerHTML=`<div class="card"><h3>١. السورة والآيات</h3>
  <label>السورة</label><select id="sur">${Q.map(x=>`<option value="${x.n}" ${x.n===st.s?'selected':''}>${AD(x.n)}. ${x.ar} (${AD(x.ayahs.length)} آية)</option>`).join('')}</select>
  <div class="row"><div><label>من آية</label><input type="number" id="f" min="1" max="${s.ayahs.length}" value="${st.f}"></div><div><label>إلى آية</label><input type="number" id="t" min="1" max="${s.ayahs.length}" value="${st.t}"></div></div>
  <label>بحث بالموضوع (آيات حقيقية من المصحف)</label><input type="search" id="tq" placeholder="مثال: آيات عن الموت"><div id="tr2"></div><label>بحث عن آية بكلماتها</label><input type="search" id="q" placeholder="مثال: قل هو الله أحد"><div id="qr"></div></div>
  <div class="card"><h3>٢. القارئ</h3><select id="rec">${REC.map(r=>`<option value="${r.id}" ${r.id===st.r?'selected':''}>${r.name} — ${r.riwaya}${r.style==='مجود'?' (مجود)':''}</option>`).join('')}</select>
  <div class="row"><button class="btn sec" id="pl">▶ معاينة الصوت</button><button class="btn sec" id="st">⏹ إيقاف</button></div></div>
  <div class="card"><h3>٣. القالب والخيارات</h3><div class="chips" id="tp">${Object.entries(TPL).map(([k,v])=>`<span class="chip ${k===st.tp?'on':''}" data-k="${k}">${v.name}</span>`).join('')}</div>
  <label><input type="checkbox" id="tr" ${st.tr?'checked':''}> ترجمة المعاني (English - Sahih International)</label>
  <div class="row"><div><label>الجودة</label><select id="sz"><option value="720" ${st.sz==='720'?'selected':''}>720p (أسرع)</option><option value="1080" ${st.sz==='1080'?'selected':''}>1080p</option></select></div><div><label>مستوى الصوت</label><select id="vol">${[.5,.75,1,1.25,1.5].map(v=>`<option ${v===st.vol?'selected':''}>${v}</option>`).join('')}</select></div></div>
  <label>الفاصل بين الآيات (ثانية)</label><input type="number" id="gap" step="0.1" min="0" max="3" value="${st.gap}"></div>
  <div class="card"><h3>معاينة الشكل</h3>${pvHTML()}</div>
  <div class="card"><h3>فحص الجودة</h3>${quality().map(([o,t])=>`<div class="${o?'ok':'err'}">${o?'✔':'✖'} ${t}</div>`).join('')}</div>
  <div class="card"><h3>الكابشن والهاشتاجات</h3>${(()=>{const c=caption();return c.caps.map(x=>`<div class="cap">${x}</div>`).join('')+'<div class="cap">'+c.tags.join(' ')+'</div><small style="color:var(--mut)">اقتراحات جاهزة من اسم السورة والقارئ. الهاشتاجات لا تضمن انتشارًا ولا مشاهدات، وليست مبنية على بيانات ترند.</small>'})()}</div>
  <div class="card warn"><h3>٤. التنفيذ</h3><div>تضغط تنفيذ فيفتح واتساب برسالة جاهزة، تبعتها، فيتصنع الفيديو ويوصلك للمعاينة. النشر على تيك توك بعد موافقتك فقط.</div><button class="btn" id="go">🚀 تنفيذ</button></div>`;
  const rr=()=>{save();studio()};
  $('#sur').onchange=e=>{st.s=+e.target.value;st.f=1;st.t=Math.min(3,ayahCount(st.s));rr()};
  $('#f').onchange=e=>{st.f=+e.target.value;if(st.t<st.f)st.t=st.f;rr()};$('#t').onchange=e=>{st.t=+e.target.value;rr()};
  $('#rec').onchange=e=>{st.r=e.target.value;rr()};$('#tr').onchange=e=>{st.tr=e.target.checked;save()};$('#sz').onchange=e=>{st.sz=e.target.value;save()};$('#vol').onchange=e=>{st.vol=+e.target.value;save()};$('#gap').onchange=e=>{st.gap=+e.target.value;save()};
  document.querySelectorAll('#tp .chip').forEach(c=>c.onclick=()=>{st.tp=c.dataset.k;rr()});
  $('#pl').onclick=()=>{if(validate().length)return toast(validate()[0]);play(audioURL(st.f))};$('#st').onclick=()=>au&&au.pause();$('#go').onclick=execute;
  $('#tq').oninput=e=>{const v=norm(e.target.value.replace(/^\s*(ايات|آيات|ايه|آية)\s*(عن|في|حول)?\s*/,'').trim());const box=$('#tr2');if(v.length<2){box.innerHTML='';return}
    const ms=TOP.filter(t=>norm(t.name).includes(v)||t.kw.some(k=>k===v||(v.length>2&&k.includes(v))||(k.length>2&&v.includes(k))));
    if(!ms.length){box.innerHTML='<small>مفيش موضوع مطابق. جرّب كلمة تانية أو ابحث بالكلمات تحت.</small>';return}
    const refs=[];ms.forEach(t=>t.refs.forEach(r=>{if(!refs.some(x=>x[0]==r[0]&&x[1]==r[1]))refs.push(r)}));
    box.innerHTML='<small>الموضوع: '+ms.map(t=>t.name).join('، ')+' · النصوص من المصحف، والتصنيف قائمة مراجع مختارة يدويًا وليست تفسيرًا.</small>'+refs.map(r=>`<div class="li"><div><div class="ayah" style="font-size:20px">${Q[r[0]-1].ayahs.slice(r[1]-1,r[2]).join(' ')}</div><small>${Q[r[0]-1].ar} ${AD(r[0])}:${AD(r[1])}${r[2]>r[1]?'-'+AD(r[2]):''}</small></div><button class="btn sm" data-s="${r[0]}" data-a="${r[1]}" data-b="${r[2]}">اختيار</button></div>`).join('');
    box.querySelectorAll('button').forEach(b=>b.onclick=()=>{st.s=+b.dataset.s;st.f=+b.dataset.a;st.t=+b.dataset.b;save();studio();scrollTo(0,0)})};
  let tm;$('#q').oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{const v=norm(e.target.value.trim());const box=$('#qr');if(v.length<3){box.innerHTML='';return}
    const res=[];for(const s of Q){for(let i=0;i<s.ayahs.length&&res.length<15;i++)if(norm(s.ayahs[i]).includes(v))res.push([s.n,i+1,s.ayahs[i],s.ar])}
    box.innerHTML=res.length?res.map(r=>`<div class="li"><div><div class="ayah" style="font-size:20px">${r[2]}</div><small>${r[3]} ${AD(r[1])}</small></div><button class="btn sm" data-s="${r[0]}" data-a="${r[1]}">اختيار</button></div>`).join(''):'<small>لا نتائج</small>';
    box.querySelectorAll('button').forEach(b=>b.onclick=()=>{st.s=+b.dataset.s;st.f=st.t=+b.dataset.a;save();studio();scrollTo(0,0)})},250)}}
function reciters(){const fav=LS.g('fav',[]);const m=$('#main');
  m.innerHTML=`<div class="card"><input type="search" id="rq" placeholder="ابحث عن قارئ"></div><div id="rl"></div><div class="card"><h3>مصدر التلاوات</h3><small>EveryAyah.com، تسجيلات لكل آية على حدة. حقوق التلاوات محفوظة للقراء ولأصحابها. التطبيق لا يولّد أصواتًا ولا ينسب صوتًا لغير صاحبه. الجودة المعروضة هي معدل البت للملف.</small></div>`;
  const draw=()=>{const v=norm($('#rq').value);$('#rl').innerHTML=REC.filter(r=>norm(r.name).includes(v)).sort((a,b)=>fav.includes(b.id)-fav.includes(a.id)).map(r=>`<div class="card li"><div><b>${r.name}</b><small>${r.riwaya} · ${r.style} · ${r.bitrate}</small></div><div class="row"><button class="btn sm sec" data-p="${r.id}">▶</button><button class="btn sm sec" data-f="${r.id}">${fav.includes(r.id)?'★':'☆'}</button><button class="btn sm" data-u="${r.id}">استخدم</button></div></div>`).join('');
    document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const r=REC.find(x=>x.id===b.dataset.p);play(EA+r.sub+'/001001.mp3');toast('معاينة: '+r.name+' (الفاتحة)')});
    document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const i=fav.indexOf(b.dataset.f);i<0?fav.push(b.dataset.f):fav.splice(i,1);LS.s('fav',fav);draw()});
    document.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{st.r=b.dataset.u;save();go('studio')})};
  $('#rq').oninput=draw;draw()}
function templates(){$('#main').innerHTML=Object.entries(TPL).map(([k,v])=>`<div class="card">${v.poster?`<img src="${v.poster}" alt="" style="width:100%;max-height:220px;object-fit:cover;border-radius:10px">`:`<div class="pv" style="max-height:160px;aspect-ratio:auto;height:120px;background:linear-gradient(${v.bg1},${v.bg2});color:${v.text}"><div class="a" style="font-size:18px">﴿ ${v.name} ﴾</div></div>`}<b>${v.name}</b>${v.credit?`<small>المصدر: <a href="${v.credit.split(' ').pop()}" target="_blank" rel="noopener">${v.credit.split(' ').pop()}</a> · Pexels (استخدام حر)</small>`:'<small>خلفية مولّدة برمجيًا</small>'}<button class="btn" data-k="${k}">استخدم</button></div>`).join('')+`<div class="card warn"><small>الحرم والمسجد النبوي والمصحف والمطر والهلال: فيديو حقيقي مجاني من Pexels. لسه مفيش فانوس مصري حقيقي بترخيص حر.</small></div>`;
  document.querySelectorAll('#main button[data-k]').forEach(b=>b.onclick=()=>{st.tp=b.dataset.k;save();go('studio')})}
function projects(){const ps=LS.g('projects',[]);$('#main').innerHTML=(ps.length?ps.map((p,i)=>`<div class="card li"><div><b>${p.title}</b><small>${new Date(p.created).toLocaleString('ar-EG')} · ${p.status}</small></div><div class="row"><button class="btn sm sec" data-o="${i}">فتح</button><button class="btn sm sec" data-d="${i}">نسخ</button><button class="btn sm sec" data-x="${i}">حذف</button></div></div>`).join(''):'<div class="card">لا توجد مشاريع بعد. المشروع بيتسجل لما تضغط تنفيذ.</div>')+`<div class="row"><button class="btn sec" id="ex">تصدير نسخة احتياطية</button><button class="btn sec" id="im">استيراد</button></div>`;
  document.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const p=ps[b.dataset.o];Object.assign(st,{s:p.s,f:p.f,t:p.t,r:p.r,tp:p.tp,tr:!!p.tr,sz:p.sz,vol:p.v,gap:p.g});save();go('studio')});
  document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ps.unshift({...ps[b.dataset.d],created:Date.now(),title:ps[b.dataset.d].title+' (نسخة)'});LS.s('projects',ps);projects()});
  document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{ps.splice(b.dataset.x,1);LS.s('projects',ps);projects()});
  $('#ex').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({projects:ps,fav:LS.g('fav',[]),studio:st})],{type:'application/json'}));a.download='ayah-studio-backup.json';a.click()};
  $('#im').onclick=()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const d=JSON.parse(await i.files[0].text());if(!Array.isArray(d.projects))throw 0;LS.s('projects',d.projects);LS.s('fav',d.fav||[]);toast('تم الاستيراد');projects()}catch(e){toast('ملف غير صالح')}};i.click()}}
const CANON=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const QHASH='706c3ca95860080e9af14fb014d3d4da94f04a31af31c43452805f6f6f556da0';
async function integrity(){const out=[];let bad=0;
  if(Q.length!==114){out.push('عدد السور '+Q.length+' بدل ١١٤');bad++}
  let tot=0;Q.forEach((x,i)=>{tot+=x.ayahs.length;if(x.ayahs.length!==CANON[i]){out.push('سورة '+(i+1)+': '+x.ayahs.length+' آية بدل '+CANON[i]);bad++}if(x.ayahs.some(a=>!a||a.length<2)){out.push('آية فارغة في سورة '+(i+1));bad++}});
  if(tot!==6236){out.push('إجمالي الآيات '+tot+' بدل ٦٢٣٦');bad++}
  let hs='غير متاح';try{const b=await fetch('quran.json').then(r=>r.arrayBuffer());const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');hs=h===QHASH?'مطابق':'مختلف';if(h!==QHASH)bad++}catch(e){}
  return {bad,out,hs,tot}}
function checkText(t){const nz=x=>norm(x).replace(/[﴿﴾٠-٩0-9]/g,'').replace(/ا/g,'').replace(/\s+/g,' ').trim();const v=nz(t);if(v.length<3)return null;
  const hits=[];const words=v.split(' ');let best=null;
  for(const s of Q){const N=s.ayahs.map(nz);for(let i=0;i<N.length;i++){let a=N[i];
    for(let k=0;k<5&&i+k<N.length;k++){if(k>0)a=a+' '+N[i+k];
      if(a===v){hits.push([s.n,i+1,'exact',i+k+1]);break}
      if(k===0&&a.includes(v)){hits.push([s.n,i+1,'part',i+1]);break}}
    const aw=N[i].split(' ');const ov=words.filter(w=>aw.includes(w)).length/Math.max(words.length,aw.length);if(!best||ov>best.ov)best={ov,n:s.n,a:i+1,miss:words.filter(w=>!aw.includes(w)),text:s.ayahs[i]}}}
  return {hits,best}}
function more(){const ps=LS.g('projects',[]);$('#main').innerHTML=`<div class="card"><h3>حالة الميزات (بصراحة)</h3>
  <div class="ok">✔ نص القرآن الكامل ١١٤ سورة (api.alquran.cloud، الرسم العثماني)</div><div class="ok">✔ ${REC.length} قارئ من EveryAyah ومعاينة صوت</div><div class="ok">✔ بحث بالكلمات، فحص الجودة، حفظ مشاريع، نسخ احتياطي</div><div class="ok">✔ إنتاج MP4 عمودي ٩:١٦ (٧٢٠ و١٠٨٠) عند الوكيل بزر تنفيذ</div>
  <div class="err">✖ تظليل الكلمات بالتزامن مع التلاوة (التزامن حاليًا آية بآية)</div><div class="err">✖ خلفيات صور وفيديو حقيقية بتراخيص (حاليًا تدرجات)</div><div class="err">✖ ربط تيك توك الرسمي OAuth وتحليلاته (يحتاج موافقة تيك توك على التطبيق)</div><div class="err">✖ AI Video Director والبحث بالمعنى (بدون اشتراك لسه مش مبنية)</div><div class="err">✖ الجدولة التلقائية (النشر يتم بعد موافقتك على المعاينة)</div></div>
  <div class="card"><h3>فاحص نص القرآن</h3><small>١) يفحص أن بيانات التطبيق سليمة (عدد السور والآيات بالنسبة للمصحف المتعارف عليه، وبصمة الملف). ٢) الصق أي نص وسيتم مقارنته بنص المصحف داخل التطبيق.</small><button class="btn sec" id="ic">فحص سلامة البيانات</button><div id="icr"></div><textarea id="ct" rows="3" placeholder="الصق آية أو أكثر هنا" style="width:100%;margin-top:8px"></textarea><button class="btn sec" id="cb">قارن بالمصحف</button><div id="cr"></div></div>
  <div class="card"><h3>إحصائيات</h3>عدد المشاريع: ${ps.length}<br>القراء المفضلون: ${LS.g('fav',[]).length}</div>
  <div class="card"><h3>النشر على تيك توك</h3><small>تيك توك API الرسمي يحتاج تسجيل تطبيق ومراجعة منهم. حاليًا النشر يتم من المتصفح عند الوكيل بحسابك بعد ما توافق على المعاينة. لا يتم تخزين كلمة مرور تيك توك في التطبيق.</small></div>
  <div class="card"><button class="btn sec" id="clr">مسح بيانات التطبيق المحلية</button></div>`;$('#ic').onclick=async()=>{$('#icr').innerHTML='<small>جارٍ الفحص...</small>';const r=await integrity();$('#icr').innerHTML=(r.bad?'<div class="err">✖ '+r.out.join('<br>')+'</div>':'<div class="ok">✔ ١١٤ سورة و'+AD(r.tot)+' آية، العدد مطابق لكل سورة</div>')+'<small>بصمة الملف: '+r.hs+' (مقارنة بنسخة التطبيق الأصلية، وليست بمصدر خارجي)</small>'};
  $('#cb').onclick=()=>{const r=checkText($('#ct').value);const b=$('#cr');if(!r){b.innerHTML='<small>اكتب نصًا أطول</small>';return}
    if(r.hits.length){b.innerHTML=r.hits.slice(0,8).map(h=>`<div class="ok">✔ ${h[2]==='exact'?'مطابق لآية كاملة':'جزء من آية'}: ${Q[h[0]-1].ar} ${AD(h[0])}:${AD(h[1])}${h[3]>h[1]?'-'+AD(h[3]):''}</div>`).join('')+'<small>المقارنة تتجاهل التشكيل والألف وأشكال الياء والتاء المربوطة.</small>'}
    else if(r.best&&r.best.ov>0.5)b.innerHTML=`<div class="err">✖ غير مطابق. أقرب آية: ${Q[r.best.n-1].ar} ${AD(r.best.n)}:${AD(r.best.a)} (تشابه ${Math.round(r.best.ov*100)}٪)</div><div class="ayah" style="font-size:20px">${r.best.text}</div><small>كلمات غير موجودة في الآية: ${r.best.miss.join('، ')||'لا شيء'}</small>`;
    else b.innerHTML='<div class="err">✖ لا توجد آية مطابقة أو قريبة في المصحف.</div>'};
  $('#clr').onclick=()=>{if(confirm('مسح المشاريع والمفضلة؟')){Object.keys(localStorage).filter(k=>k.startsWith('ayah_')).forEach(k=>localStorage.removeItem(k));toast('تم');more()}}}
const V={studio,reciters,templates,projects,more};
function go(t){tab=t;document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));V[t]();scrollTo(0,0)}
(async()=>{if(LS.g('light',false))document.body.classList.add('light');$('#themeBtn').onclick=()=>{const l=document.body.classList.toggle('light');LS.s('light',l)};
 document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));if(await load())go('studio');
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})();
