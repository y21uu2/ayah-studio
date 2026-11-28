/* AYAH STUDIO extra tools: autosave (IndexedDB), SRT/VTT, thumbnail, sources report */
(function(){
const DB='ayah_db',ST='kv';
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const idbGet=async k=>{const d=await idb();return new Promise((res,rej)=>{const q=d.transaction(ST).objectStore(ST).get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})};
const idbSet=async(k,v)=>{const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(ST,'readwrite');t.objectStore(ST).put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})};
window.AYIDB={get:idbGet,set:idbSet};
let last='',lastAt=0;
const snap=()=>JSON.stringify({studio:st,projects:LS.g('projects',[]),fav:LS.g('fav',[])});
async function autosaveInit(){
  try{
    if(localStorage.getItem('ayah_auto')===null){const d=await idbGet('draft');
      if(d&&d.studio){Object.assign(st,d.studio);save();if(d.projects&&localStorage.getItem('ayah_projects')===null)LS.s('projects',d.projects);if(d.fav&&localStorage.getItem('ayah_fav')===null)LS.s('fav',d.fav);
        toast('تم استرجاع آخر مسودة محفوظة تلقائيًا');if(tab==='studio')studio()}}
    localStorage.setItem('ayah_auto','1');setInterval(async()=>{const s=snap();if(s===last)return;try{await idbSet('draft',JSON.parse(s));last=s;lastAt=Date.now()}catch(e){}},1500);
  }catch(e){window.AYIDB.err=String(e)}}
window.AYAUTO={info:()=>lastAt};
// timing helpers
const wlen=w=>Math.max(1,norm(w).replace(/ا/g,'ا').length);
function wordTimes(text,start,dur){const ws=text.split(/\s+/).filter(Boolean);const W=ws.map(wlen);const tot=W.reduce((a,b)=>a+b,0);let t=start;return ws.map((w,i)=>{const d=dur*W[i]/tot;const o={w,s:t,e:t+d};t+=d;return o})}
const fmt=(t,sep)=>{const ms=Math.round(t*1000);const h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60,x=ms%1000;const p=(n,l=2)=>String(n).padStart(l,'0');return p(h)+':'+p(m)+':'+p(s)+sep+p(x,3)};
function cues(durs,words){const s=Q[st.s-1];const out=[];let t=0;for(let a=st.f;a<=st.t;a++){const d=durs[a-st.f];const txt=s.ayahs[a-1]+' ﴿'+AD(a)+'﴾';
  if(words){wordTimes(txt,t,d).forEach(x=>out.push([x.s,x.e,x.w]))}else out.push([t,t+d,txt]);t+=d+st.gap}return out}
function toSRT(c){return c.map((x,i)=>(i+1)+'\n'+fmt(x[0],',')+' --> '+fmt(x[1],',')+'\n'+x[2]+'\n').join('\n')}
function toVTT(c){return 'WEBVTT\n\n'+c.map((x,i)=>(i+1)+'\n'+fmt(x[0],'.')+' --> '+fmt(x[1],'.')+'\n'+x[2]+'\n').join('\n')}
window.AYSUB={cues,toSRT,toVTT,wordTimes};
const dur1=url=>new Promise(res=>{const a=new Audio();a.preload='metadata';const to=setTimeout(()=>res(null),12000);a.onloadedmetadata=()=>{clearTimeout(to);res(a.duration)};a.onerror=()=>{clearTimeout(to);res(null)};a.src=url});
async function durations(){const r=[];for(let a=st.f;a<=st.t;a++){r.push(await dur1(EA+REC.find(x=>x.id===st.r).sub+'/'+String(st.s).padStart(3,'0')+String(a).padStart(3,'0')+'.mp3'))}return r}
window.AYSUB.durations=durations;
const dl=(name,txt,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:type||'text/plain;charset=utf-8'}));a.download=name;a.click()};
// thumbnail
async function thumb(w,h){await document.fonts.load('48px Amiri');const s=Q[st.s-1],t=TPL[st.tp],r=REC.find(x=>x.id===st.r);
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,t.bg1);g.addColorStop(1,t.bg2);x.fillStyle=g;x.fillRect(0,0,w,h);
  if(t.poster){try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=t.poster});const k=Math.max(w/im.width,h/im.height);x.drawImage(im,(w-im.width*k)/2,(h-im.height*k)/2,im.width*k,im.height*k);x.fillStyle='rgba(0,0,0,.6)';x.fillRect(0,0,w,h)}catch(e){}}
  x.direction='rtl';x.textAlign='center';x.fillStyle=t.gold;x.font='bold '+Math.round(w*.085)+'px Amiri';x.fillText(s.ar,w/2,h*.2);
  const txt=s.ayahs[st.f-1]+' ﴿'+AD(st.f)+'﴾';const fs=Math.round(w*.07);x.font=fs+'px Amiri';x.fillStyle=t.text;
  const words=txt.split(' ');const lines=[];let cur='';for(const wd of words){const tt=cur?cur+' '+wd:wd;if(x.measureText(tt).width>w*.84&&cur){lines.push(cur);cur=wd}else cur=tt}lines.push(cur);
  const shown=lines.slice(0,8);if(lines.length>8)shown[7]+=' ...';const lh=fs*1.9;let y=h*.5-(shown.length-1)*lh/2;shown.forEach(l=>{x.fillText(l,w/2,y);y+=lh});
  x.font=Math.round(w*.04)+'px Amiri';x.fillStyle=t.gold;x.fillText('القارئ: '+(r?r.name:''),w/2,h*.9);
  return c}
window.AYTHUMB=thumb;
// sources report
function sources(){const t=TPL[st.tp],r=REC.find(x=>x.id===st.r);const L=[];
  L.push('تقرير المصادر والتراخيص | AYAH STUDIO','التاريخ: '+new Date().toISOString().slice(0,10),'');
  L.push('السورة: '+Q[st.s-1].ar+' آيات '+st.f+'-'+st.t);
  L.push('نص القرآن: api.alquran.cloud (quran-uthmani، رسم عثماني). غير مولّد وغير معدّل. https://alquran.cloud/api');
  L.push('الخط: Amiri Quran (SIL Open Font License) https://fonts.google.com/specimen/Amiri');
  L.push('التلاوة: EveryAyah.com، القارئ: '+(r?r.name:'')+'. تسجيلات متاحة للاستخدام من الموقع. https://everyayah.com');
  L.push('القالب: '+t.name+(t.credit?'\nمصدر الخلفية: '+t.credit+'\nرخصة Pexels: https://www.pexels.com/license/ (استخدام حر وتعديل، الإسناد غير إلزامي)':'\nخلفية مرسومة برمجيًا داخل التطبيق (لا مصدر خارجي).'));
  if(st.tr)L.push('الترجمة: Sahih International (en.sahih) عبر alquran.cloud');
  L.push('','لا موسيقى ولا مؤثرات صوتية. لم يتم أخذ أي خلفية من يوتيوب أو تيك توك.','تنبيه: تحقق من شروط كل مصدر قبل أي استخدام تجاري.');
  return L.join('\n')}
window.AYSRC=sources;
// UI
const base=V.more;
V.more=function(){base();const m=$('#main');const d=H(`<div class="card" id="t2"><h3>أدوات إضافية</h3>
<small>الحفظ التلقائي: المسودة تتحفظ في المتصفح (IndexedDB) كل ثواني. <span id="asI">لسه ماتحفظش</span></small>
<h3 style="margin-top:12px">ترجمات SRT / VTT</h3><small>للسورة والآيات المختارة في الاستوديو. التوقيت محسوب من مدة التلاوة الفعلية + الفاصل، وتوقيت الكلمات تقديري بحسب طول الكلمة وليس مزامنة دقيقة.</small>
<div class="row"><button class="btn sec" id="s1">SRT آية بآية</button><button class="btn sec" id="s2">VTT آية بآية</button><button class="btn sec" id="s3">SRT كلمة بكلمة (تقديري)</button></div><div id="sr"></div>
<h3 style="margin-top:12px">صانع الصورة المصغرة</h3><div class="row"><button class="btn sec" id="th1">9:16 (1080×1920)</button><button class="btn sec" id="th2">4:5 (1080×1350)</button></div><div id="thr"></div>
<h3 style="margin-top:12px">تقرير المصادر</h3><pre id="sc" style="white-space:pre-wrap;font-size:12px"></pre><button class="btn sec" id="sd">تحميل التقرير</button></div>`);
m.insertBefore(d,m.children[2]);
const upd=()=>{$('#asI').textContent=AYAUTO.info()?'آخر حفظ: '+new Date(AYAUTO.info()).toLocaleTimeString('ar-EG'):'لسه ماتحفظش (غيّر أي إعداد)'};upd();setInterval(upd,2000);
$('#sc').textContent=sources();$('#sd').onclick=()=>dl('ayah-sources.txt',sources());
const run=async(kind)=>{const b=$('#sr');if(validate().length){b.innerHTML='<div class="err">'+validate()[0]+'</div>';return}b.innerHTML='<small>بجيب مدة التلاوة...</small>';
  const du=await durations();if(du.some(x=>!x)){b.innerHTML='<div class="err">✖ تعذّر قراءة مدة الصوت من EveryAyah (إنترنت؟)</div>';return}
  const c=cues(du,kind==='w');const txt=kind==='v'?toVTT(c):toSRT(c);const nm=`ayah-${st.s}-${st.f}-${st.t}${kind==='w'?'-words':''}.${kind==='v'?'vtt':'srt'}`;
  b.innerHTML='<div class="ok">✔ '+nm+' ('+c.length+' سطر، المدة '+c[c.length-1][1].toFixed(1)+' ث)</div><pre style="white-space:pre-wrap;font-size:12px">'+txt.split('\n').slice(0,10).join('\n')+'</pre>';dl(nm,txt,kind==='v'?'text/vtt':'application/x-subrip')};
$('#s1').onclick=()=>run('s');$('#s2').onclick=()=>run('v');$('#s3').onclick=()=>run('w');
const th=async(w,h)=>{$('#thr').innerHTML='<small>...</small>';const c=await thumb(w,h);c.style.cssText='width:100%;max-width:300px;border-radius:10px;margin-top:8px';$('#thr').innerHTML='';$('#thr').appendChild(c);const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download=`ayah-thumb-${st.s}-${st.f}-${w}x${h}.png`;a.textContent='⬇ تحميل PNG';a.className='btn sm';a.style.display='inline-block';$('#thr').appendChild(a)};
$('#clr').onclick=async()=>{if(confirm('مسح المشاريع والمفضلة والمسودة؟')){Object.keys(localStorage).filter(k=>k.startsWith('ayah_')).forEach(k=>localStorage.removeItem(k));try{await idbSet('draft',null)}catch(e){}last='';toast('تم');V.more()}};
$('#th1').onclick=()=>th(1080,1920);$('#th2').onclick=()=>th(1080,1350)};

// ---- advanced options: word-timing editor, ending screen, low-memory mode ----
const rq0=window.request;
window.request=function(){const r=rq0();if(!r)return r;if(st.en)r.en=st.en;if(st.low){r.sz='720';r.lo=1}
  const wt={};for(let a=st.f;a<=st.t;a++){const m=(st.wt||{})[st.s+':'+a];if(m&&m.some(v=>+v!==1))wt[a]=m.map(Number)}if(Object.keys(wt).length)r.wt=wt;return r};
const stu0=studio;
function studio2(){stu0();const m=$('#main');const s=Q[st.s-1];st.wt=st.wt||{};
  const n=st.t-st.f+1;let ed='';
  if(n>6)ed='<small>محرر التوقيت متاح لحد ٦ آيات في الطلب الواحد. قلّل نطاق الآيات.</small>';
  else for(let a=st.f;a<=st.t;a++){const ws=s.ayahs[a-1].split(/\s+/).filter(Boolean);const cur=st.wt[st.s+':'+a]||[];
    ed+=`<div style="margin:8px 0"><b>${AD(a)}</b><div class="chips" style="flex-wrap:wrap">${ws.map((w,i)=>`<label style="display:inline-block;text-align:center;margin:2px"><span class="ayah" style="font-size:18px">${w}</span><input type="number" class="wtI" data-a="${a}" data-i="${i}" data-n="${ws.length}" min="0.3" max="3" step="0.1" value="${cur[i]??1}" style="width:58px"></label>`).join('')}</div></div>`}
  const c=H(`<div class="card" id="adv"><h3>خيارات متقدمة</h3>
  <label>شاشة الختام (عبارة «صدق الله العظيم» في آخر الفيديو)</label><select id="en"><option value="0">بدون</option><option value="3">٣ ثواني</option><option value="5">٥ ثواني</option></select>
  <label><input type="checkbox" id="low"> وضع الذاكرة المنخفضة (يثبّت الجودة 720p ويشيل المعاينات والصور الثقيلة)</label>
  <h4 style="margin:10px 0 4px">محرر توقيت الكلمات</h4><small>الرقم تحت كل كلمة = سرعة ظهورها النسبية (١ = التوقيت التقديري التلقائي، ٢ = تاخد وقت أطول، ٠٫٥ = أسرع). ده بيغيّر سرعة التظليل في الفيديو، وليس مزامنة دقيقة مع صوت القارئ.</small>${ed}<button class="btn sec sm" id="wtr">إعادة ضبط التوقيت</button></div>`);
  m.insertBefore(c,m.querySelector('.card.warn')||null);
  $('#en').value=String(st.en||0);$('#en').onchange=e=>{st.en=+e.target.value;save()};
  const lo=$('#low');lo.checked=!!st.low;lo.onchange=()=>{st.low=lo.checked;if(st.low)st.sz='720';save();studio2()};
  document.querySelectorAll('.wtI').forEach(i=>i.onchange=()=>{const a=i.dataset.a,k=st.s+':'+a;const arr=st.wt[k]&&st.wt[k].length==+i.dataset.n?st.wt[k]:Array(+i.dataset.n).fill(1);arr[+i.dataset.i]=Math.max(.3,Math.min(3,+i.value||1));st.wt[k]=arr;save()});
  $('#wtr').onclick=()=>{for(let a=st.f;a<=st.t;a++)delete st.wt[st.s+':'+a];save();studio2()};
  if(st.low){const z=$('#sz');if(z){z.value='720';[...z.options].forEach(o=>{if(o.value==='1080')o.disabled=true});z.disabled=true}
    document.querySelectorAll('#main .card').forEach(cd=>{if(cd.querySelector('.pv'))cd.remove()});}
}
window.studio=studio2;V.studio=studio2;
const tpl0=templates;
function templates2(){tpl0();if(st.low){document.querySelectorAll('#main img').forEach(i=>{const p=document.createElement('small');p.textContent='(الصورة مخفية في وضع الذاكرة المنخفضة)';i.replaceWith(p)})}}
window.templates=templates2;V.templates=templates2;

// ---- batch 4: juz/hizb/sajdah, repeat check, contrast checker, safe-area, custom template, file naming ----
let QM=null;const qmeta=async()=>{if(QM)return QM;try{QM=await fetch('qmeta.json').then(r=>r.json())}catch(e){QM=[]}return QM};
const rq1=window.request;
window.request=function(){const r=rq1();if(!r)return r;if(st.safe!==false)r.sf=1;if(st.ct&&st.useCt)r.ct=st.ct;return r};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const lumRGB=c=>{const k=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*k[0]+.7152*k[1]+.0722*k[2]};
const ratio=(a,b)=>{const x=Math.max(a,b),y=Math.min(a,b);return (x+.05)/(y+.05)};
const hex2=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(c1,c2,t)=>c1.map((v,i)=>v+(c2[i]-v)*t);
async function posterRGB(url,y0,y1){const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});const c=document.createElement('canvas');c.width=36;c.height=64;const x=c.getContext('2d');const k=Math.max(36/im.width,64/im.height);x.drawImage(im,(36-im.width*k)/2,(64-im.height*k)/2,im.width*k,im.height*k);const d=x.getImageData(0,Math.floor(64*y0),36,Math.max(1,Math.floor(64*(y1-y0)))).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];n++}return [r/n,g/n,b/n]}
async function contrast(){const t=st.ct&&st.useCt?{sky:st.ct.sky,text:st.ct.text,gold:st.ct.gold}:TPL[st.tp];let bgT,bgH;
  if(t.poster||(TPL[st.tp]&&TPL[st.tp].video&&!(st.ct&&st.useCt))){const d=TPL[st.tp].dark??.62;const mT=await posterRGB(TPL[st.tp].poster,.35,.5),mH=await posterRGB(TPL[st.tp].poster,.07,.2);
    bgT=mT.map(v=>v*d*.2);bgH=mH.map(v=>v*d)}
  else{const sk=(t.sky||[t.bg1,t.bg2,t.bg2]).map(hex2);const at=y=>y<.5?mix(sk[0],sk[1],y*2):mix(sk[1],sk[2],(y-.5)*2);bgT=at(.43).map(v=>v*.38);bgH=at(.13)}
  const rt=ratio(lum(t.text),lumRGB(bgT)),rg=ratio(lum(t.gold),lumRGB(bgH));
  const lv=r=>r>=7?['ok','ممتاز']:r>=4.5?['ok','جيد']:r>=3?['err','ضعيف، ينفع للنص الكبير بس']:['err','سيئ، النص هيتقري بصعوبة'];
  return [['نص الآية',rt,lv(rt)],['اسم السورة (ذهبي)',rg,lv(rg)]]}
window.AYCONTRAST=contrast;
const fileName=()=>{const r=REC.find(x=>x.id===st.r);const d=new Date().toISOString().slice(0,10);return `ayah-${String(st.s).padStart(3,'0')}-${st.f}-${st.t}-${st.r}-${d}.mp4`};
const refDesc=()=>{const s=Q[st.s-1],r=REC.find(x=>x.id===st.r);const nm=s.ar.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'').replace(/^سورة\s*/,'').replace('ٱ','ا');return `سورة ${nm} | الآيات ${st.f===st.t?st.f:st.f+'-'+st.t}\nالقارئ: ${r?r.name:''} (المصدر: everyayah.com)\nنص القرآن: api.alquran.cloud (الرسم العثماني)`};
window.AYNAME=fileName;window.AYDESC=refDesc;
const hz=(m,n,a)=>{const x=m[n-1][a-1];const hq=x[1];return {juz:x[0],hizb:Math.ceil(hq/4),q:((hq-1)%4)+1,sajda:!!x[2]}};
const stu1=window.studio;
window.studio=function(){stu1();const m=$('#main');const s=Q[st.s-1];const adv=$('#adv');
  const c=H(`<div class="card" id="adv2"><h3>أدوات ٢: معلومات وفحوصات</h3>
  <div id="inf"><small>...</small></div>
  <div id="rep"></div>
  <h4 style="margin:10px 0 4px">فاحص وضوح النص</h4><div id="ctr"><small>...</small></div>
  <label><input type="checkbox" id="saf"> رفع اسم القارئ فوق منطقة واجهة تيك توك (مفعّل افتراضيًا، تقدر تقفله)</label>
  <button class="btn sec sm" id="sa">محاكاة منطقة الأمان على المعاينة</button><div id="saw"></div>
  <h4 style="margin:10px 0 4px">اسم الملف والوصف المرجعي</h4><div class="cap" id="fn"></div><pre id="rd" style="white-space:pre-wrap;font-size:12px"></pre>
  <h4 style="margin:10px 0 4px">منشئ القوالب الخاص</h4><div id="ctm"></div></div>`);
  (adv||m.lastChild).after(c);
  qmeta().then(M=>{if(!M.length){$('#inf').innerHTML='<small>تعذّر تحميل بيانات الأجزاء</small>';return}let L=[];const seen=new Set();let saj=[];for(let a=st.f;a<=st.t;a++){const h=hz(M,st.s,a);seen.add(h.juz+'/'+h.hizb+'/'+h.q);if(h.sajda)saj.push(a)}
    const f=hz(M,st.s,st.f),l=hz(M,st.s,st.t);$('#inf').innerHTML=`<div class="ok">الجزء ${AD(f.juz)}${l.juz!==f.juz?' → '+AD(l.juz):''} · الحزب ${AD(f.hizb)} (ربع ${AD(f.q)})</div>`+(saj.length?`<div class="err" style="color:var(--gold,#d4b46a)">۩ سجدة تلاوة في الآية ${saj.map(AD).join('، ')}</div>`:'<small>لا توجد سجدة تلاوة في هذا النطاق.</small>')+'<small>مصدر بيانات الجزء والحزب والسجدة: api.alquran.cloud</small>'});
  {const ps=LS.g('projects',[]);const now=Date.now();const hits=ps.filter(p=>p.s===st.s&&!(p.t<st.f||p.f>st.t)&&now-p.created<30*864e5);
   $('#rep').innerHTML=hits.length?`<div class="err">⚠ نطاق مكرر: استخدمته قبل كده في ${hits.length} مشروع خلال آخر ٣٠ يوم (${hits.slice(0,3).map(p=>AD(p.f)+'-'+AD(p.t)).join('، ')})</div>`:'<div class="ok">✔ النطاق ده ما اتستخدمش في مشاريعك آخر ٣٠ يوم</div>';
   const cnt=st.t-st.f+1;$('#rep').innerHTML+=`<small>تسلسل الآيات: ${AD(st.f)} إلى ${AD(st.t)} (${AD(cnt)} آية متصلة، بدون نقص)</small>`}
  contrast().then(r=>{$('#ctr').innerHTML=r.map(x=>`<div class="${x[2][0]}">${x[2][0]==='ok'?'✔':'✖'} ${x[0]}: ${x[1].toFixed(1)}:1 (${x[2][1]})</div>`).join('')+'<small>تقدير حسابي (WCAG) على لون الخلفية عند مكان النص بعد التعتيم، مش قياس على فيديو فعلي.</small>'}).catch(e=>{$('#ctr').innerHTML='<small>تعذّر الحساب</small>'});
  const sf=$('#saf');sf.checked=st.safe!==false;sf.onchange=()=>{st.safe=sf.checked;save()};
  $('#sa').onclick=()=>{const b=$('#saw');b.innerHTML=`<div style="position:relative;width:200px;aspect-ratio:9/16;background:#222;border-radius:8px;overflow:hidden;margin-top:6px"><div style="position:absolute;inset:0 0 auto 0;height:12%;background:rgba(255,0,0,.35)"></div><div style="position:absolute;inset:auto 0 0 0;height:${st.safe?'20':'20'}%;background:rgba(255,0,0,.35)"></div><div style="position:absolute;top:50%;bottom:20%;right:0;width:15%;background:rgba(255,0,0,.35)"></div><div style="position:absolute;top:7%;height:20%;left:0;right:0;border:1px dashed #d4b46a;color:#d4b46a;font-size:9px;text-align:center">اسم السورة</div><div style="position:absolute;top:43%;height:20%;left:8%;right:8%;border:1px dashed #fff;color:#fff;font-size:9px;text-align:center">الآية</div><div style="position:absolute;top:${st.safe!==false?'70%':'94%'};left:0;right:0;border:1px dashed #d4b46a;color:#d4b46a;font-size:9px;text-align:center">القارئ</div></div><small>الأحمر = مناطق تقريبية بتغطيها واجهة تيك توك (اللي فوق، والكابشن تحت، والأزرار على الجنب). النسب تقريبية مش أرقام رسمية من تيك توك.</small>`};
  $('#fn').textContent=fileName();$('#rd').textContent=refDesc();
  // custom template maker
  const ctl=LS.g('ctpls',[]);const cur=st.ct||{sky:['#02040c','#0a1633','#1b2f57'],glow:'#3b5b8f',cloud:'#7f93c0',stars:220,moon:true,gold:'#e0c27a',text:'#fbf7ea'};
  const col=(id,v,l)=>`<label style="display:inline-block;margin:3px">${l}<input type="color" id="${id}" value="${v}"></label>`;
  $('#ctm').innerHTML=`<small>صمّم ألوان خلفية سماء ومسجد ونصوص، وتتحفظ في المتصفح وتتبعت مع الطلب.</small><div>${col('c0',cur.sky[0],'سماء أعلى')}${col('c1',cur.sky[1],'وسط')}${col('c2',cur.sky[2],'أفق')}${col('cg',cur.glow,'توهج')}${col('cc',cur.cloud,'سحاب')}${col('cx',cur.text,'النص')}${col('cd',cur.gold,'الذهبي')}</div>
  <label><input type="checkbox" id="cm" ${cur.moon?'checked':''}> قمر</label> <label>نجوم <input type="range" id="cs" min="0" max="400" value="${cur.stars}"></label>
  <div id="cpv" class="pv" style="max-height:120px;aspect-ratio:auto;height:110px"><div class="a" style="font-size:20px">﴿ قُلْ هُوَ ٱللَّهُ أَحَدٌ ﴾</div></div>
  <label><input type="checkbox" id="uct" ${st.useCt?'checked':''}> استخدم القالب الخاص في التنفيذ</label>
  <div class="row"><input id="cn" placeholder="اسم القالب" style="flex:1"><button class="btn sec sm" id="csv">حفظ</button></div><div id="cls"></div>`;
  const rd=()=>({sky:[$('#c0').value,$('#c1').value,$('#c2').value],glow:$('#cg').value,cloud:$('#cc').value,stars:+$('#cs').value,moon:$('#cm').checked,gold:$('#cd').value,text:$('#cx').value});
  const pv=()=>{const v=rd();const p=$('#cpv');p.style.background=`linear-gradient(${v.sky.join(',')})`;p.style.color=v.text;p.firstChild.style.color=v.text};pv();
  const upd=()=>{const v=rd();st.ct=v;save();pv()};['c0','c1','c2','cg','cc','cx','cd','cs','cm'].forEach(i=>$('#'+i).oninput=upd);
  $('#uct').onchange=e=>{st.useCt=e.target.checked;if(st.useCt)st.ct=rd();save();studio()};
  const lst=()=>{$('#cls').innerHTML=LS.g('ctpls',[]).map((x,i)=>`<div class="li"><div><b>${x.n}</b></div><div class="row"><button class="btn sm sec" data-ld="${i}">تحميل</button><button class="btn sm sec" data-dl="${i}">حذف</button></div></div>`).join('');
    document.querySelectorAll('[data-ld]').forEach(b=>b.onclick=()=>{const x=LS.g('ctpls',[])[b.dataset.ld];st.ct=x.v;st.useCt=true;save();studio()});
    document.querySelectorAll('[data-dl]').forEach(b=>b.onclick=()=>{const a=LS.g('ctpls',[]);a.splice(b.dataset.dl,1);LS.s('ctpls',a);lst()})};lst();
  $('#csv').onclick=()=>{const n=$('#cn').value.trim();if(!n)return toast('اكتب اسم القالب');const a=LS.g('ctpls',[]);a.unshift({n,v:rd()});LS.s('ctpls',a.slice(0,20));lst();toast('اتحفظ')};
};
V.studio=window.studio;

// ---- batch 5: collections, bookmarks, undo/redo, daily ayah, waveform, project notes/tags ----
const HIST={a:[],i:-1,busy:false};
const snapS=()=>JSON.stringify({s:st.s,f:st.f,t:st.t,r:st.r,tp:st.tp,tr:st.tr,sz:st.sz,vol:st.vol,gap:st.gap,en:st.en,low:st.low,safe:st.safe,wt:st.wt,ct:st.ct,useCt:st.useCt});
setInterval(()=>{if(HIST.busy||!Q)return;const x=snapS();if(HIST.a[HIST.i]===x)return;HIST.a=HIST.a.slice(0,HIST.i+1);HIST.a.push(x);if(HIST.a.length>50)HIST.a.shift();HIST.i=HIST.a.length-1;ub()},400);
function ub(){const u=$('#undo'),r=$('#redo');if(u)u.disabled=HIST.i<=0;if(r)r.disabled=HIST.i>=HIST.a.length-1}
function hgo(d){const j=HIST.i+d;if(j<0||j>=HIST.a.length)return false;HIST.busy=true;HIST.i=j;const o=JSON.parse(HIST.a[j]);Object.keys(o).forEach(k=>{if(o[k]===undefined)delete st[k];else st[k]=o[k]});save();studio();setTimeout(()=>{HIST.busy=false},600);return true}
window.AYHIST={undo:()=>hgo(-1),redo:()=>hgo(1),state:()=>({i:HIST.i,n:HIST.a.length})};
const daily=async()=>{const d=new Date();const k=d.getFullYear()*400+d.getMonth()*31+d.getDate();const refs=[];TOP.forEach(t=>t.refs.forEach(r=>refs.push(r)));if(!refs.length)return null;return refs[k%refs.length]};
window.AYDAILY=daily;
const stu2=window.studio;
window.studio=function(){stu2();const m=$('#main');const a2=$('#adv2');
  const c=H(`<div class="card" id="adv3"><h3>أدوات ٣: مكتبتي</h3>
  <div class="row"><button class="btn sec sm" id="undo">↶ تراجع</button><button class="btn sec sm" id="redo">↷ إعادة</button></div>
  <small>التراجع والإعادة لآخر ٥٠ تعديل في إعدادات الاستوديو (سورة، آيات، قارئ، قالب، خيارات).</small>
  <h4 style="margin:10px 0 4px">آية اليوم</h4><div id="dy"></div>
  <h4 style="margin:10px 0 4px">إشارات مرجعية</h4><div class="row"><button class="btn sec sm" id="bmA">🔖 احفظ النطاق الحالي</button></div><div id="bml"></div>
  <h4 style="margin:10px 0 4px">مجموعات الآيات</h4><div class="row"><input id="cgn" placeholder="اسم المجموعة (مثال: تدبر الجمعة)" style="flex:1"><button class="btn sec sm" id="cgA">أضف النطاق الحالي</button></div><div id="cgl"></div>
  <h4 style="margin:10px 0 4px">موجة الصوت</h4><button class="btn sec sm" id="wvb">اعرض موجة الآية الأولى</button><div id="wv"></div></div>`);
  (a2||m.lastChild).after(c);
  $('#undo').onclick=()=>hgo(-1);$('#redo').onclick=()=>hgo(1);ub();
  const nm=(n,f,t)=>`${Q[n-1].ar} ${AD(f)}${t>f?'-'+AD(t):''}`;
  daily().then(r=>{if(!r)return;$('#dy').innerHTML=`<div class="ayah" style="font-size:20px">${Q[r[0]-1].ayahs.slice(r[1]-1,r[2]).join(' ')}</div><small>${nm(r[0],r[1],r[2])} · من قائمة مراجع مختارة يدويًا، مش تفسير</small><button class="btn sm" id="dyU">استخدمها</button>`;$('#dyU').onclick=()=>{st.s=r[0];st.f=r[1];st.t=r[2];save();studio()}});
  const apply=x=>{st.s=x.s;st.f=x.f;st.t=x.t;save();studio();scrollTo(0,0)};
  const bmr=()=>{const b=LS.g('bms',[]);$('#bml').innerHTML=b.map((x,i)=>`<div class="li"><div>${nm(x.s,x.f,x.t)}</div><div class="row"><button class="btn sm sec" data-bo="${i}">فتح</button><button class="btn sm sec" data-bx="${i}">حذف</button></div></div>`).join('')||'<small>لا توجد إشارات</small>';
    document.querySelectorAll('[data-bo]').forEach(e=>e.onclick=()=>apply(LS.g('bms',[])[e.dataset.bo]));document.querySelectorAll('[data-bx]').forEach(e=>e.onclick=()=>{const a=LS.g('bms',[]);a.splice(e.dataset.bx,1);LS.s('bms',a);bmr()})};bmr();
  $('#bmA').onclick=()=>{const a=LS.g('bms',[]);if(a.some(x=>x.s===st.s&&x.f===st.f&&x.t===st.t))return toast('محفوظة قبل كده');a.unshift({s:st.s,f:st.f,t:st.t});LS.s('bms',a.slice(0,100));bmr();toast('اتحفظت')};
  const cgr=()=>{const g=LS.g('cols',{});$('#cgl').innerHTML=Object.keys(g).map(k=>`<div class="card" style="margin:6px 0"><b>${k}</b> <small>(${AD(g[k].length)})</small>${g[k].map((x,i)=>`<div class="li"><div>${nm(x.s,x.f,x.t)}</div><div class="row"><button class="btn sm sec" data-co="${k}|${i}">فتح</button><button class="btn sm sec" data-cx="${k}|${i}">حذف</button></div></div>`).join('')}<button class="btn sm sec" data-cd="${k}">حذف المجموعة</button></div>`).join('')||'<small>لا توجد مجموعات</small>';
    document.querySelectorAll('[data-co]').forEach(e=>e.onclick=()=>{const [k,i]=e.dataset.co.split('|');apply(LS.g('cols',{})[k][+i])});
    document.querySelectorAll('[data-cx]').forEach(e=>e.onclick=()=>{const [k,i]=e.dataset.cx.split('|');const g=LS.g('cols',{});g[k].splice(+i,1);LS.s('cols',g);cgr()});
    document.querySelectorAll('[data-cd]').forEach(e=>e.onclick=()=>{const g=LS.g('cols',{});delete g[e.dataset.cd];LS.s('cols',g);cgr()})};cgr();
  $('#cgA').onclick=()=>{const n=$('#cgn').value.trim();if(!n)return toast('اكتب اسم المجموعة');const g=LS.g('cols',{});g[n]=g[n]||[];if(g[n].some(x=>x.s===st.s&&x.f===st.f&&x.t===st.t))return toast('موجودة في المجموعة');g[n].push({s:st.s,f:st.f,t:st.t});LS.s('cols',g);cgr();toast('اتضافت')};
  $('#wvb').onclick=async()=>{const b=$('#wv');b.innerHTML='<small>بحمّل الصوت...</small>';try{const r=REC.find(x=>x.id===st.r);const u=EA+r.sub+'/'+String(st.s).padStart(3,'0')+String(st.f).padStart(3,'0')+'.mp3';const buf=await fetch(u).then(x=>{if(!x.ok)throw new Error('http '+x.status);return x.arrayBuffer()});
    const ac=new (window.AudioContext||window.webkitAudioContext)();const ab=await ac.decodeAudioData(buf);const d=ab.getChannelData(0);const W=300,Hh=70,cv=document.createElement('canvas');cv.width=W;cv.height=Hh;cv.style.cssText='width:100%;background:#0b0f1a;border-radius:8px';const x=cv.getContext('2d');x.fillStyle='#d4b46a';const step=Math.floor(d.length/W);let mx=0;const pk=[];for(let i=0;i<W;i++){let p=0;for(let j=0;j<step;j+=8){const v=Math.abs(d[i*step+j]||0);if(v>p)p=v}pk.push(p);mx=Math.max(mx,p)}pk.forEach((p,i)=>{const h=Math.max(1,p/mx*(Hh-6));x.fillRect(i,(Hh-h)/2,1,h)});
    b.innerHTML='';b.appendChild(cv);const sm=document.createElement('small');sm.textContent=`المدة ${ab.duration.toFixed(2)} ث، ${ab.sampleRate} هرتز، ${ab.numberOfChannels==1?'مونو':'ستيريو'}`;b.appendChild(sm);window.AYWAVE={dur:ab.duration,peaks:pk.length,max:mx}}catch(e){b.innerHTML='<div class="err">✖ تعذّر تحليل الصوت في المتصفح: '+e.message+'</div>';window.AYWAVE={err:String(e)}}};
};
V.studio=window.studio;
const pr0=V.projects;
V.projects=function(){pr0();const ps=LS.g('projects',[]);document.querySelectorAll('#main [data-o]').forEach(b=>{const i=+b.dataset.o,p=ps[i];if(!p)return;const card=b.closest('.card');const d=document.createElement('div');d.style.cssText='width:100%;margin-top:6px';d.innerHTML=`<input class="pnote" data-i="${i}" placeholder="ملاحظة شخصية" value="${(p.note||'').replace(/"/g,'&quot;')}" style="width:100%;margin:2px 0"><input class="ptag" data-i="${i}" placeholder="وسوم مفصولة بفاصلة (جمعة، رمضان)" value="${(p.tags||[]).join('، ')}" style="width:100%">`;card.appendChild(d)});
  document.querySelectorAll('.pnote').forEach(e=>e.onchange=()=>{const a=LS.g('projects',[]);a[+e.dataset.i].note=e.value;LS.s('projects',a)});
  document.querySelectorAll('.ptag').forEach(e=>e.onchange=()=>{const a=LS.g('projects',[]);a[+e.dataset.i].tags=e.value.split(/[,،]/).map(x=>x.trim()).filter(Boolean);LS.s('projects',a)});
  const f=H('<input id="pflt" placeholder="فلترة بالوسم" style="width:100%;margin-bottom:8px">');$('#main').prepend(f);f.oninput=()=>{const v=f.value.trim();document.querySelectorAll('#main .card.li').forEach(c=>{const i=+c.querySelector('[data-o]').dataset.o;const t=(ps[i].tags||[]).join(' ');c.style.display=!v||t.includes(v)?'':'none'})}};
V.projects=V.projects;
const w8=setInterval(()=>{if(typeof Q!=="undefined"&&Q){clearInterval(w8);autosaveInit()}},200);
})();
// ---- audio options: slow listening, loudness normalising, mono ----
(function(){
const rq=window.request;
window.request=function(){const r=rq();if(!r)return r;const sp=+st.sp;if(sp&&sp<1&&sp>=.7)r.sp=sp;if(st.nm)r.nm=1;if(st.mo)r.mo=1;if(+st.rp>1)r.rp=+st.rp;return r};
function add(){const a=document.getElementById('adv2');if(!a||document.getElementById('aud3'))return;
 const d=document.createElement('div');d.id='aud3';d.innerHTML='<h4 style="margin:10px 0 4px">خيارات الصوت</h4>'+
 '<label>سرعة التلاوة (الاستماع البطيء): <select id="spd"><option value="1">عادية</option><option value="0.9">٠٫٩</option><option value="0.8">٠٫٨</option><option value="0.7">٠٫٧</option></select></label><br>'+
 '<label>تكرار كل آية: <select id="rpt"><option value="1">مرة</option><option value="2">مرتين</option><option value="3">٣ مرات</option></select></label><br>'+
 '<label><input type="checkbox" id="nmz"> ضبط مستوى الصوت (حوالي -16 LUFS)</label><br>'+
 '<label><input type="checkbox" id="mon"> صوت أحادي (mono)</label>'+
 '<small style="display:block">السرعة البطيئة بتحافظ على درجة الصوت. الضبط تقريبي.</small>';
 a.appendChild(d);const sp=d.querySelector('#spd');sp.value=String(st.sp||1);sp.onchange=()=>{st.sp=+sp.value;save()};
 const rp=d.querySelector('#rpt');rp.value=String(st.rp||1);rp.onchange=()=>{st.rp=+rp.value;save()};const n=d.querySelector('#nmz');n.checked=!!st.nm;n.onchange=()=>{st.nm=n.checked;save()};
 const m=d.querySelector('#mon');m.checked=!!st.mo;m.onchange=()=>{st.mo=m.checked;save()}}
const t=setInterval(add,500);setTimeout(()=>clearInterval(t),60000);
})();
// ---- clipping detector ----
(function(){
async function scan(out){out.innerHTML='<small>بحمّل الصوت وبفحصه...</small>';
 try{const r=REC.find(x=>x.id===st.r);const ac=new (window.AudioContext||window.webkitAudioContext)();const rows=[];const to=Math.min(st.t,st.f+9);
  for(let a=st.f;a<=to;a++){const u=EA+r.sub+'/'+String(st.s).padStart(3,'0')+String(a).padStart(3,'0')+'.mp3';
   const buf=await fetch(u).then(x=>{if(!x.ok)throw new Error('http '+x.status);return x.arrayBuffer()});const ab=await ac.decodeAudioData(buf);let pk=0,cl=0,n=0;
   for(let c=0;c<ab.numberOfChannels;c++){const d=ab.getChannelData(c);for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v>pk)pk=v;if(v>=0.99)cl++;n++}}
   rows.push({a,pk,cl,n,db:20*Math.log10(pk||1e-9)})}
  window.AYCLIP=rows;
  out.innerHTML=rows.map(x=>{const bad=x.cl>0;return `<div class="${bad?'err':'ok'}">${bad?'⚠':'✔'} آية ${AD(x.a)}: أعلى مستوى ${x.db.toFixed(1)} dBFS${bad?'، عينات مقطوعة: '+AD(x.cl):''}</div>`}).join('')+(st.t>to?`<small>فُحصت أول ${AD(to-st.f+1)} آيات فقط</small>`:'')+'<small>الفحص على ملف التلاوة الأصلي قبل التطبيع.</small>'}
 catch(e){out.innerHTML='<div class="err">✖ تعذّر الفحص: '+e.message+'</div>';window.AYCLIP={err:String(e)}}}
function add(){const a=document.getElementById('aud3');if(!a||document.getElementById('clpb'))return;
 const d=document.createElement('div');d.innerHTML='<button class="btn sec sm" id="clpb" style="margin-top:8px">فحص قطع الصوت (Clipping)</button><div id="clpo"></div>';a.appendChild(d);d.querySelector('#clpb').onclick=()=>scan(d.querySelector('#clpo'))}
const t=setInterval(add,500);setTimeout(()=>clearInterval(t),60000);
})();
// ---- per-word colours ----
(function(){
const COLS=['','#ffd54a','#7fe0a0','#ff8a80','#82b1ff','#e1bee7'];
const prev=window.request;
window.request=function(){const r=prev();if(!r)return r;const wc=st.wc||{};const o={};for(let a=st.f;a<=st.t;a++){const m=wc[st.s+':'+a];if(m){const e=Object.entries(m).filter(([k,v])=>v);if(e.length)o[a]=Object.fromEntries(e)}}if(Object.keys(o).length)r.wc=o;return r};
function draw(box){const to=Math.min(st.t,st.f+4);let h='<small>اضغط على الكلمة لتغيير لونها (بيلف على ٥ ألوان ثم يرجع للأصلي). أول ٥ آيات بس.</small>';st.wc=st.wc||{};
 for(let a=st.f;a<=to;a++){const w=Q[st.s-1].ayahs[a-1].split(' ');const m=st.wc[st.s+':'+a]||{};h+=`<div style="direction:rtl;margin:6px 0;font-size:20px;line-height:2"><small>${AD(a)}</small> `+w.map((x,i)=>`<span data-wa="${a}" data-wi="${i}" style="cursor:pointer;padding:0 3px;border-radius:4px;${m[i]?'color:'+m[i]:''}">${x}</span>`).join(' ')+'</div>'}
 box.innerHTML=h;box.querySelectorAll('[data-wa]').forEach(e=>e.onclick=()=>{const a=e.dataset.wa,i=e.dataset.wi,k=st.s+':'+a;const m=st.wc[k]=st.wc[k]||{};const cur=COLS.indexOf(m[i]||'');const nx=COLS[(cur+1)%COLS.length];if(nx)m[i]=nx;else delete m[i];save();draw(box)})}
function add(){const a=document.getElementById('aud3');if(!a||document.getElementById('wcb'))return;
 const c=document.createElement('div');c.className='card';c.id='wcc';c.innerHTML='<h3>ألوان الكلمات</h3><button class="btn sec sm" id="wcb">عرض الكلمات وتلوينها</button><button class="btn sec sm" id="wcr">مسح كل الألوان</button><div id="wco"></div>';a.parentNode.insertBefore(c,a.nextSibling);
 c.querySelector('#wcb').onclick=()=>draw(c.querySelector('#wco'));c.querySelector('#wcr').onclick=()=>{st.wc={};save();c.querySelector('#wco').innerHTML='<small>اتمسحت</small>'}}
const t=setInterval(add,500);setTimeout(()=>clearInterval(t),60000);
})();
// ---- font choice ----
(function(){
const prev=window.request;
window.request=function(){const r=prev();if(!r)return r;if(st.fn&&st.fn!=='amiri')r.fn=st.fn;return r};
function add(){const a=document.getElementById('aud3');if(!a||document.getElementById('fnt'))return;
 const d=document.createElement('div');d.innerHTML='<h4 style="margin:10px 0 4px">الخط</h4><label><select id="fnt"><option value="amiri">أميري قرآن (الافتراضي، الأنسب للمصحف)</option><option value="naskh">نوتو نسخ (تجريبي: علامات الوقف أصغر، ورقم الآية بشكل مختلف)</option></select></label><small style="display:block">كل الخطوط مفتوحة الترخيص (OFL). المعاينة في التطبيق بتفضل بخط أميري، والفيديو بيطلع بالخط المختار.</small>';
 a.appendChild(d);const s=d.querySelector('#fnt');s.value=st.fn||'amiri';s.onchange=()=>{st.fn=s.value;save()}}
const t=setInterval(add,500);setTimeout(()=>clearInterval(t),60000);
})();
// ---- brand text (small name under the reader name) ----
(function(){
const prev=window.request;
window.request=function(){const r=prev();if(!r)return r;const b=(st.br||'').trim().slice(0,30);if(b)r.br=b;return r};
function add(){const a=document.getElementById('aud3');if(!a||document.getElementById('brt'))return;
 const d=document.createElement('div');d.innerHTML='<h4 style="margin:10px 0 4px">اسم الحساب / العلامة (نص صغير تحت اسم القارئ)</h4><input id="brt" maxlength="30" placeholder="@yoyo.kick.clips" style="width:100%;direction:ltr"><small style="display:block">نص فقط (مش صورة لوجو): الصور مبتتبعتش في طلب الواتساب. بيتحفظ على الجهاز.</small>';
 a.appendChild(d);const i=d.querySelector('#brt');i.value=st.br||'';i.oninput=()=>{st.br=i.value;save()}}
const t=setInterval(add,500);setTimeout(()=>clearInterval(t),60000);
})();
// ---- background blur and slow zoom ----
(function(){
const prev=window.request;
window.request=function(){const r=prev();if(!r)return r;const b=+st.bl,z=+st.zm;if(b>0)r.bl=b;if(z>0)r.zm=z;return r};
function add(){const a=document.getElementById('aud3');if(!a||document.getElementById('bgbl'))return;
 const d=document.createElement('div');d.innerHTML='<h4 style="margin:10px 0 4px">الخلفية: تغبيش وحركة كاميرا</h4><label>تغبيش الخلفية <select id="bgbl"><option value="0">بدون</option><option value="3">خفيف</option><option value="6">متوسط</option><option value="10">قوي</option></select></label><br><label>حركة تقريب بطيئة <select id="bgzm"><option value="0">بدون</option><option value="0.06">خفيفة</option><option value="0.12">متوسطة</option><option value="0.2">قوية</option></select></label><small style="display:block">النص مش بيتغبّش. التغبيش والتقريب بيبطّئوا الريندر شوية. المعاينة في التطبيق مش بتعرضهم، الفيديو بس.</small>';
 a.appendChild(d);const b=d.querySelector('#bgbl'),z=d.querySelector('#bgzm');b.value=String(st.bl||0);z.value=String(st.zm||0);b.onchange=()=>{st.bl=+b.value;save()};z.onchange=()=>{st.zm=+z.value;save()}}
const t=setInterval(add,500);setTimeout(()=>clearInterval(t),60000);
})();
