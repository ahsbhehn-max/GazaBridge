const icon=d=>`<svg class="ic" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const I={home:"M4 11 12 4l8 7v9h-5v-6H9v6H4z",fam:"M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20c0-4 2.5-6 6-6s6 2 6 6M17 11a2.5 2.5 0 1 0 0-5M17 14c2.5.3 4 2.3 4 5",star:"m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.700 19.4l1.200-6-4.5-4.1 6-.7z",me:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-5 3.500-7 8-7s8 2 8 7",out:"M10 4H5v16h5M15 8l4 4-4 4M19 12H9"};
const SITES={"facebook.com":"facebook","fb.com":"facebook","instagram.com":"instagram","tiktok.com":"tiktok","youtube.com":"youtube","youtu.be":"youtube","snapchat.com":"snapchat","threads.net":"threads","threads.com":"threads","x.com":"x-twitter","twitter.com":"x-twitter","wa.me":"whatsapp","t.me":"telegram"};
const socials=s=>`<div class="socials">${String(s||"").split(/\s+/).filter(u=>u.startsWith("https://")).map(u=>{let h="";try{h=new URL(u).hostname.replace(/^(www|m)\./,"")}catch(e){}const n=SITES[h];return `<a href="${esc(u)}" target="_blank" rel="noopener" title="${esc(h)}">${n?`<i class="fa-brands fa-${n}"></i>`:"🔗"}</a>`}).join("")}</div>`;
const copyBox=(label,v,id,btn)=>v?`<h3>${label}</h3><div class="field"><code>${esc(v)}</code><button id="${id}">${btn}</button></div>`:"";

login=function(){
 $("app").innerHTML=`<div class="feed"><form class="box" id="fm"><h2>تسجيل الدخول</h2><input name="email" type="email" placeholder="البريد الإلكتروني" required><input name="password" type="password" placeholder="كلمة السر" required><button>دخول</button><p>ما عندك حساب؟ <a href="#signup">أنشئ حساباً</a></p></form></div>`;
 $("fm").onsubmit=async e=>{e.preventDefault();ok(await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target))));location.hash="";route()};
};
function signup(){
 const max=new Date(); max.setFullYear(max.getFullYear()-18);
 $("app").innerHTML=`<div class="feed"><form class="box" id="fm"><h2>حساب جديد</h2><label>الاسم<input name="name" required maxlength="59"></label><label>تاريخ الميلاد (لا يظهر للناس، 18 سنة فأكثر)<input name="birth" type="date" max="${max.toISOString().slice(0,10)}" required></label><label>البريد الإلكتروني<input name="email" type="email" required></label><label>كلمة السر<input name="password" type="password" minlength="8" required></label><button>إنشاء الحساب</button><p>عندك حساب؟ <a href="#login">سجّل الدخول</a></p></form></div>`;
 $("fm").onsubmit=async e=>{e.preventDefault();const {email,password,name,birth}=Object.fromEntries(new FormData(e.target));ok(await db.auth.signUp({email,password,options:{data:{name,birth},emailRedirectTo:location.href.split("#")[0]}}));say("أكّد حسابك من بريدك ثم سجّل الدخول")};
}
async function support(){
 const s=ok(await db.from("settings").select().single());
 $("app").innerHTML=`<div class="feed"><div class="box"><h2>لدعم صاحب الموقع</h2><p>هذا الدعم لتشغيل الموقع، وليس تبرعاً للعائلات.</p>${copyBox("رابط الدعم",s.link,"c1","نسخ الرابط")}${s.link?.startsWith("https://")?`<p><a class="btn" href="${esc(s.link)}" target="_blank" rel="noopener">فتح الرابط</a></p>`:""}${copyBox("المحفظة",s.wallet,"c2","نسخ المحفظة")}${copyBox("للتواصل",s.phone,"c3","نسخ الرقم")}${s.link||s.wallet||s.phone?"":"<p>لم تُضف بيانات الدعم بعد.</p>"}</div></div>`;
 for(const [id,v] of [["c1",s.link],["c2",s.wallet],["c3",s.phone]]) if(v) $(id).onclick=()=>copy(v);
}
profile=async function(id){
 const p=ok(await db.from("profiles").select().eq("id",id).single());
 const f=ok(await db.from("families").select().eq("owner",id).eq("status","approved"))[0];
 const me=user?.id==id;
 const img=(path,pos,cls)=>path?`<img class="${cls}" src="${esc(media(path))}" style="object-position:${esc(pos)}" alt="">`:"";
 const range=(n,l,v)=>`<label>${l}<input type="range" name="${n}" min="0" max="100" value="${parseInt(v)||50}"></label>`;
 const [ax,ay]=String(p.avatar_pos||"50% 50%").split(" "), cy=String(p.cover_pos||"50% 50%").split(" ")[1];
 $("app").innerHTML=`<div class="feed"><div class="cover">${img(p.cover,p.cover_pos,"cv")}</div><div class="box"><span class="pp">${p.avatar?img(p.avatar,p.avatar_pos,"av1"):esc(p.name[0])}</span><h2>${esc(p.name)}</h2><p>${esc(p.bio)}</p>${socials(p.links)}
 ${f?`<p>${esc(f.story)}</p><div class="row">${f.campaign?`<a class="btn" href="${esc(f.campaign)}" target="_blank" rel="noopener">رابط الحملة</a>`:""}${f.paypal?`<a class="btn" href="${esc(f.paypal)}" target="_blank" rel="noopener">PayPal</a>`:""}<a class="btn ghost" href="#f-${f.id}">القصة كاملة</a></div>${copyBox("محفظة USDT ("+esc(f.network)+")",f.wallet,"cw","نسخ المحفظة")}`:""}
 <div class="row"><button class="ghost" id="cl">نسخ رابط الصفحة</button>${me?`<a class="btn" href="#chats">المحادثات</a>${f?"":`<a class="btn ghost" href="#join">سجّل عائلتك</a>`}`:""}</div>
 ${me?`<details><summary>تعديل الصفحة</summary><form id="ed"><input name="name" value="${esc(p.name)}" required><textarea name="bio" placeholder="نبذة عنك">${esc(p.bio)}</textarea><textarea name="links" placeholder="روابط حساباتك، كل رابط في سطر (https)">${esc(p.links)}</textarea>
 <label>صورة شخصية<input name="avatar" type="file" accept="image/*"></label>${range("ax","موضع الصورة يمين ويسار",ax)}${range("ay","موضع الصورة فوق وتحت",ay)}
 <label>صورة الغلاف<input name="cover" type="file" accept="image/*"></label>${range("cy","موضع الغلاف فوق وتحت",cy)}<button>حفظ</button></form></details>`:""}</div><div id="fd"></div></div>`;
 $("cl").onclick=()=>copy(location.href);
 if(f?.wallet) $("cw").onclick=()=>copy(f.wallet);
 if(me){
  const form=$("ed"), place=(sel,pos)=>{const el=document.querySelector(sel);if(el)el.style.objectPosition=pos};
  form.oninput=e=>{const d=new FormData(form);place(".av1",`${d.get("ax")}% ${d.get("ay")}%`);place(".cv",`50% ${d.get("cy")}%`);
   const file=e.target.files?.[0];if(file){const box=document.querySelector(e.target.name=="cover"?".cover":".feed .pp");box.innerHTML=`<img class="${e.target.name=="cover"?"cv":"av1"}" src="${URL.createObjectURL(file)}" alt="">`}};
  form.onsubmit=async e=>{e.preventDefault();const d=new FormData(form),v={name:d.get("name"),bio:d.get("bio"),links:d.get("links"),avatar_pos:`${d.get("ax")}% ${d.get("ay")}%`,cover_pos:`50% ${d.get("cy")}%`};
   for(const k of ["avatar","cover"]){const u=await upload(d.get(k));if(u)v[k]=u}
   ok(await db.from("profiles").update(v).eq("id",id));route()};
 }
 await feed("fd",id);
};
const prevExtra=extra;
extra=async function(h){
 const done=await prevExtra(h);
 $("tabs").innerHTML=[["","home","الرئيسية"],["families","fam","العائلات"],["s-talent","star","مواهب"],[user?"u-"+user.id:"login","me","حسابي"]].map(([k,i,l])=>`<a href="#${k}" class="${h==k?"on":""}">${icon(I[i])}${l}</a>`).join("");
 if($("out")) $("out").innerHTML=icon(I.out);
 if(done) return true;
 if(h=="signup"){signup();return true}
 if(h=="support"){await support();return true}
 return false;
};
const prev2=extra;
extra=async function(h){
 const done=await prev2(h);
 $("tabs").innerHTML=[["","home","الرئيسية"],["families","fam","العائلات"],["more","star","المزيد"],[user?"u-"+user.id:"login","me","حسابي"]].map(([k,i,l])=>`<a href="#${k}" class="${h==k?"on":""}">${icon(I[i])}${l}</a>`).join("");
 if(h!="more") return done;
 $("app").innerHTML=`<div class="feed">${[["s-diary","يوميات من غزة"],["s-talent","مواهب غزة"],["s-ask","اسأل غزة"],["s-success","قصص النجاح"],["us","من نحن"],["about","كيف نتأكد من العائلات"],["faq","أسئلة شائعة"],["support","لدعم صاحب الموقع"],...(admin?[["admin","لوحة التحكم"]]:[])].map(([k,l])=>`<a class="box menu" href="#${k}">${l}</a>`).join("")}<label class="box menu">اللغة<select id="l2">${Object.keys(T).map(k=>`<option ${k==lang?"selected":""}>${k}</option>`).join("")}</select></label></div>`;
 $("l2").onchange=e=>{lang=e.target.value;try{localStorage.setItem("lang",lang)}catch(x){}route()};
 return true;
};
onhashchange=route; route();
