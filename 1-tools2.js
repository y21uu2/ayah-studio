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
const w8=setInterval(()=>{if(typeof Q!=="undefined"&&Q){clearInterval(w8);autosaveInit()}},200);
})();
