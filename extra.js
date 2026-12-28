const S={diary:"يوميات من غزة",talent:"مواهب غزة",ask:"اسأل غزة",success:"قصص النجاح"};
for(const [l,a] of Object.entries({
 fr:["Des histoires de Gaza, racontées par les leurs","Inscrire votre famille","Connexion","Déconnexion","Admin","Copier","Campagne","Signaler","Copier le lien","Réseau","Soutenir le site (pas les familles)","Aucune famille publiée."],
 it:["Storie da Gaza, con la loro voce","Registra la famiglia","Accedi","Esci","Admin","Copia","Campagna","Segnala","Copia link","Rete","Sostieni il sito (non le famiglie)","Nessuna famiglia pubblicata."],
 de:["Geschichten aus Gaza, selbst erzählt","Familie anmelden","Anmelden","Abmelden","Admin","Kopieren","Kampagne","Melden","Link kopieren","Netzwerk","Website unterstützen (nicht die Familien)","Noch keine Familien."]}))
 T[l]=Object.fromEntries(Object.keys(T.en).map((k,i)=>[k,a[i]]));
let timer;
const menu=()=>`<nav class="row">${Object.entries(S).map(([k,v])=>`<a class="btn ghost" href="#s-${k}">${v}</a>`).join("")}<a class="btn ghost" href="#chats">الرسائل</a><a class="btn ghost" href="#about">كيف نتأكد</a></nav>`;
async function extra(h){
 $("tabs").innerHTML=[["","🏠","الرئيسية"],["s-diary","📖","يوميات"],["s-talent","✨","مواهب"],["s-ask","💬","اسأل غزة"],["chats","✉️","الرسائل"]].map(([k,i,l])=>`<a href="#${k}" class="${h==k?"on":""}"><i>${i}</i>${l}</a>`).join("");
 clearInterval(timer);
 if(h=="us"){const s=ok(await db.from("settings").select().single());$("app").innerHTML=`<h2>من نحن</h2><p class="box" style="white-space:pre-line">${esc(s.about||"جسر غزة منصة تنقل قصص العائلات بأصواتها وتربطها بالداعمين.")}</p>`;return true}
 if(h=="faq"){$("app").innerHTML=`<h2>أسئلة شائعة</h2>`+[["لمن يذهب تبرعي؟","يصل مباشرة إلى محفظة أو رابط العائلة، ولا يمر عبر الموقع."],["كيف تتأكدون من العائلات؟","تراجع الإدارة الهوية وتتحدث مع العائلة قبل النشر."],["هل أحتاج حساباً للتبرع؟","لا، الحساب مطلوب للتواصل والتعليق فقط."],["ما الذي يجب الانتباه له مع USDT؟","أرسل على الشبكة المكتوبة فقط، فالخطأ لا يمكن استرجاعه."]].map(([q,a])=>`<details class="box"><summary><b>${q}</b></summary><p>${a}</p></details>`).join("");return true}
 if(h=="about"){$("app").innerHTML=`<p class="box">نتحدث مع كل عائلة، ونراجع هويتها وملكيتها للمحفظة والرابط قبل النشر. صور الهويات لا تظهر للزوار.</p>`;return true}
 if(h.startsWith("s-")){await section(h.slice(2));return true}
 if(h=="chats"||h.startsWith("c-")){if(!user){login();return true} h=="chats"?await chats():await chat(h.slice(2));return true}
 return false;
}
async function section(k){
 const all=ok(await db.from("posts").select()), list=all.filter(p=>p.kind==k&&(p.approved||admin));
 const form=(kind,parent,l)=>user?`<form class="pf" data-k="${kind}" data-p="${parent||""}"><input name="name" placeholder="الاسم" required><textarea name="body" placeholder="${l}" required></textarea><button>إرسال للمراجعة</button></form>`:"";
 const ap=p=>admin&&!p.approved?`<button data-ok="${p.id}">موافقة</button>`:"";
 $("app").innerHTML=`<h2>${S[k]}</h2>${list.map(p=>`<div class="box"><b>${esc(p.name)}</b><p class="tr">${esc(p.body)}</p>${ap(p)}${k=="ask"?all.filter(a=>a.parent==p.id&&(a.approved||admin)).map(a=>`<p>↩ <b>${esc(a.name)}</b>: ${esc(a.body)} ${ap(a)}</p>`).join("")+form("answer",p.id,"جواب (للعائلات)"):""}</div>`).join("")||"<p>لا يوجد شيء بعد.</p>"}
 ${k!="success"||admin?form(k,null,"اكتب هنا"):""}${user?"":`<a class="btn" href="#login">سجّل الدخول للمشاركة</a>`}`;
 document.querySelectorAll(".pf").forEach(f=>f.onsubmit=async e=>{e.preventDefault();ok(await db.from("posts").insert({...Object.fromEntries(new FormData(f)),kind:f.dataset.k,parent:f.dataset.p||null}));f.reset();say("وصلت، ستظهر بعد الموافقة")});
 document.querySelectorAll("[data-ok]").forEach(b=>b.onclick=async()=>{ok(await db.from("posts").update({approved:true}).eq("id",b.dataset.ok));route()});
}
async function chats(){
 const list=ok(await db.from("chats").select());
 $("app").innerHTML=`<h2>الرسائل</h2>${list.map(c=>`<div class="box"><b>${esc(c.name)}</b> <span class="tag">${{pending:"بانتظار الموافقة",accepted:"مقبول",blocked:"محظور"}[c.status]}</span><div class="row">${c.status=="accepted"?`<a class="btn" href="#c-${c.id}">فتح</a>`:""}${c.reported&&admin?`<a class="btn" href="#c-${c.id}">مراجعة البلاغ</a>`:""}${c.visitor!=user.id&&!(c.reported&&admin)?`<button data-s="accepted" data-c="${c.id}">قبول</button><button class="ghost" data-s="blocked" data-c="${c.id}">حظر</button>`:""}</div></div>`).join("")||"<p>لا توجد محادثات. اطلب التواصل من صفحة أي عائلة.</p>"}`;
 document.querySelectorAll("[data-s]").forEach(b=>b.onclick=async()=>{ok(await db.from("chats").update({status:b.dataset.s}).eq("id",b.dataset.c));route()});
}
async function chat(id){
 $("app").innerHTML=`<p class="box">لا تحوّل أموالاً إلا عبر المحفظة أو الرابط المنشور في صفحة العائلة.</p><div id="ms"></div><form id="fm"><div class="compose"><label title="إرفاق ملف">📎<input name="file" type="file" accept="image/*,audio/*" onchange="this.parentNode.classList.toggle('has',!!this.value)"></label><input name="body" placeholder="رسالتك"><button type="button" id="rec" title="تسجيل صوت" aria-label="تسجيل صوت"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button><button>إرسال</button></div></form><div class="row"><button type="button" id="rc" class="ghost">إبلاغ عن المحادثة</button></div>`;
 $("rc").onclick=async()=>{ok(await db.rpc("report_chat",{c:id}));say("وصل البلاغ للإدارة")};
 let mr;
 $("rec").onclick=async()=>{if(mr?.state=="recording")return mr.stop();
  try{const st=await navigator.mediaDevices.getUserMedia({audio:true}),parts=[];mr=new MediaRecorder(st);mr.ondataavailable=e=>parts.push(e.data);
  mr.onstop=async()=>{st.getTracks().forEach(x=>x.stop());const file=`${id}/${crypto.randomUUID()}-a`;ok(await db.storage.from("chat").upload(file,new Blob(parts,{type:mr.mimeType.split(";")[0]})));ok(await db.from("messages").insert({chat:id,body:"",file}));$("rec").classList.remove("on");load()};
  mr.start();$("rec").classList.add("on");say("اضغط المايك مرة ثانية للإرسال")}catch(e){say("المايكروفون غير متاح")}};
 const load=async()=>{const ms=ok(await db.from("messages").select().eq("chat",id).order("created_at"));
  const html=await Promise.all(ms.map(async m=>{let a="";if(m.file){const u=(await db.storage.from("chat").createSignedUrl(m.file,600)).data?.signedUrl;a=m.file.endsWith("-a")?`<audio controls src="${esc(u)}"></audio>`:`<img src="${esc(u)}" alt="">`}
   return `<div class="box">${m.sender==user.id?"<b>أنا: </b>":""}${esc(m.body)}${a}</div>`}));
  if($("ms")&&$("ms").dataset.n!=String(ms.length)){$("ms").innerHTML=html.join("");$("ms").dataset.n=ms.length}};
 await load(); timer=setInterval(load,6000);
 $("fm").onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target),x=d.get("file");let file=null;
  if(x?.size){file=`${id}/${crypto.randomUUID()}-${x.type.startsWith("audio")?"a":"i"}`;ok(await db.storage.from("chat").upload(file,x))}
  if(!file&&!d.get("body"))return;
  ok(await db.from("messages").insert({chat:id,body:d.get("body"),file}));e.target.reset();load()};
}

