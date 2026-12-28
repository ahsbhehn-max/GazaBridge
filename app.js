const clean = v => v.replace(/[^!-~]/g, "");
const db = supabase.createClient(clean(SUPABASE_URL), clean(SUPABASE_KEY));
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const media = p => db.storage.from("media").getPublicUrl(p).data.publicUrl;
let lang = (()=>{try{return localStorage.getItem("lang")}catch(e){}})() || "ar", user, admin;
const T = {
 ar:{title:"قصص من غزة، بصوت أصحابها",join:"سجّل عائلتك",login:"دخول",out:"خروج",adm:"التحكم",copy:"نسخ",camp:"رابط الحملة",report:"إبلاغ",share:"نسخ رابط الصفحة",net:"الشبكة",support:"دعم الموقع (ليس للعائلات)",empty:"لا توجد عائلات منشورة بعد."},
 en:{title:"Stories from Gaza, in their own voices",join:"Register your family",login:"Sign in",out:"Sign out",adm:"Admin",copy:"Copy",camp:"Campaign",report:"Report",share:"Copy page link",net:"Network",support:"Support this website (not the families)",empty:"No families published yet."}
};
const t = k => T[lang][k];
function say(m){ $("msg").innerHTML=`<span class="btn">${esc(m)}</span>`; setTimeout(()=>$("msg").textContent="",4000); }
function ok(r){ if(r.error){ say(r.error.message); throw r.error; } return r.data; }
const copy = v => navigator.clipboard.writeText(v).then(()=>say("تم النسخ"));

try{document.documentElement.dataset.theme=localStorage.getItem("theme")||"light"}catch(e){}
async function route(){
 user = (await db.auth.getSession()).data.session?.user;
 admin = user && (await db.rpc("is_admin")).data;
 document.documentElement.lang=lang; document.documentElement.dir=lang=="ar"?"rtl":"ltr";
 const dark=document.documentElement.dataset.theme=="dark";
 $("nav").innerHTML=`<button class="icon" id="th" title="${dark?"الوضع النهاري":"الوضع الليلي"}">${dark?"☀️":"🌙"}</button><select id="lg" aria-label="Language">${Object.keys(T).map(k=>`<option value="${k}" ${k==lang?"selected":""}>${k.toUpperCase()}</option>`).join("")}</select>${admin?`<a class="btn icon" href="#admin" title="${t("adm")}">⚙️</a>`:""}${user?`<button class="icon" id="out" title="${t("out")}">⏻</button>`:`<a class="btn" href="#login">${t("login")}</a>`}`;
 $("th").onclick=()=>{document.documentElement.dataset.theme=dark?"light":"dark";try{localStorage.setItem("theme",dark?"light":"dark")}catch(x){};say(dark?"الوضع النهاري":"الوضع الليلي");route()};
 $("lg").onchange=e=>{lang=e.target.value;try{localStorage.setItem("lang",lang)}catch(x){};route()};
 if(user) $("out").onclick=async()=>{await db.auth.signOut();location.hash="";route()};
 const s = ok(await db.from("settings").select().single());
 $("foot").innerHTML=(s.phone||s.wallet||s.link)?`<b>${t("support")}</b><p>${esc(s.phone)}</p><code>${esc(s.wallet)}</code>${s.link.startsWith("https://")?`<a href="${esc(s.link)}" target="_blank" rel="noopener">${esc(s.link)}</a>`:""}`:"";
 const h=location.hash.slice(1);
 if(h.startsWith("f-")) return family(h.slice(2));
 if(await extra(h)) return;
 if(h=="login") return login();
 if(h=="join") return user?join():login();
 if(h=="admin"&&admin) return panel(s);
 home();
}

async function home(){
 const list=ok(await db.from("families").select().eq("status","approved").order("pinned",{ascending:false}).order("created_at",{ascending:false}));
 const orbs=[[12,20],[80,15],[65,55],[25,62],[90,70]].map(([x,y],i)=>`<i class="orb" style="left:${x}%;top:${y}%;animation-delay:-${i}s"></i>`).join("");
 $("app").innerHTML=`<section class="hero">${orbs}<h1>${t("title")}</h1><a class="btn" href="#join">${t("join")}</a>
 <svg class="bridge" viewBox="0 0 600 120"><path pathLength="1" d="M10 100H590M40 100Q300-50 560 100M150 100V48M225 100V30M300 100V25M375 100V30M450 100V48"/></svg></section>
 <nav class="stories">${list.map(f=>`<a href="#f-${f.id}"><div class="av"><span>${esc(f.name.replace("عائلة","").replace(/[() ]/g,"").slice(0,1)||"ع")}</span></div>${esc(f.name.slice(0,14))}</a>`).join("")}</nav>
 <div class="row"><a class="btn ghost" href="#s-success">قصص النجاح</a><a class="btn ghost" href="#about">كيف نتأكد</a><a class="btn ghost" href="#s-diary">يوميات</a><a class="btn ghost" href="#s-ask">اسأل غزة</a></div><h2></h2>
 <div class="grid">${list.map(f=>`<a class="card" href="#f-${f.id}"><div class="pic">${f.photo?`<img src="${esc(media(f.photo))}" alt="">`:"🌿"}</div><div><span class="tag">${esc(f.tags)}</span><h3>${esc(f.name)}</h3><p>${esc(f.story.slice(0,90))}</p><span class="btn cta">اسمع قصتهم</span></div></a>`).join("")||t("empty")}</div>`;
}

async function family(id){
 const f=ok(await db.from("families").select().eq("id",id).single());
 const link=(u,l)=>u?`<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${l}</a>`:"";
 const m=(p,tag)=>p?`<${tag} controls src="${esc(media(p))}"></${tag}>`:"";
 $("app").innerHTML=`<h2>${esc(f.name)}</h2><span class="tag">${esc(f.tags)}</span>
 ${f.photo?`<img src="${esc(media(f.photo))}" alt="">`:""}${m(f.audio,"audio")}${m(f.video,"video")}
 <p class="box">${esc(f.story)}</p>${f.needs?`<div class="box"><h3>احتياجاتنا الآن</h3><p>${esc(f.needs)}</p></div>`:""}<a href="https://translate.google.com/?sl=ar&tl=${lang=="ar"?"en":lang}&text=${encodeURIComponent(f.story.slice(0,1500))}" target="_blank" rel="noopener">🌐 ترجم القصة</a><br><small>آخر تحديث: ${esc((f.created_at||"").slice(0,10))}</small>
 ${f.wallet?`<div class="box"><h3>USDT</h3><p>${t("net")}: ${esc(f.network)}</p><code>${esc(f.wallet)}</code><button id="cw">${t("copy")}</button></div>`:""}
 <div class="row">${link(f.campaign,t("camp"))}${link(f.paypal,"PayPal")}<button class="ghost" id="sh">${t("share")}</button><button class="ghost" id="rp">${t("report")}</button><button id="ct">طلب تواصل</button>${user?.id==f.owner?`<button id="iv">ادعُ داعماً</button>`:""}</div><form id="rf" hidden><textarea name="reason" required maxlength="900"></textarea><button>${t("report")}</button></form>`;
 if($("iv")) $("iv").onclick=()=>navigator.share?navigator.share({title:f.name,url:location.href}).catch(()=>{}):copy(location.href);
 $("ct").onclick=async()=>{if(!user)return login();const r=await db.from("chats").insert({family:id,name:user.email.split("@")[0]});if(r.error&&r.error.code!="23505")ok(r);location.hash="chats"};
 document.querySelector("#app audio")?.play().catch(()=>{});
 if(f.wallet) $("cw").onclick=()=>copy(f.wallet);
 $("sh").onclick=()=>copy(location.href);
 $("rp").onclick=async()=>{$("rf").hidden=false};
 $("rf").onsubmit=async e=>{e.preventDefault();ok(await db.from("reports").insert({family:id,reason:new FormData(e.target).get("reason")}));e.target.hidden=true;say("تم الإرسال")};
}

function login(){
 $("app").innerHTML=`<form class="box" id="fm"><input name="email" type="email" placeholder="Email" required><input name="password" type="password" minlength="8" placeholder="كلمة السر" required><div class="row"><button value="in">${t("login")}</button><button value="up" class="ghost">حساب جديد</button></div></form>`;
 $("fm").onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
  if(e.submitter.value=="up"){ok(await db.auth.signUp(v));say("افتح بريدك وأكد الحساب ثم ادخل")}
  else{ok(await db.auth.signInWithPassword(v));if(location.hash=="#join")route();else location.hash="join"}};
}

async function join(){
 const mine=ok(await db.from("families").select("status").eq("owner",user.id));
 if(mine.length) return $("app").innerHTML=`<p class="box">${mine[0].status=="approved"?"صفحتكم منشورة.":"طلبكم قيد المراجعة."}</p>`;
 const i=(n,l,x="")=>`<label>${l}<input name="${n}" ${x}></label>`;
 const file=(n,l,a,x="")=>i(n,l,`type="file" accept="${a}" ${x}`);
 $("app").innerHTML=`<form class="box" id="fm">${i("name","اسم العائلة","required")}<label>القصة<textarea name="story" rows="6" required></textarea></label>
 ${file("photo","صورة","image/*")}${file("audio","القصة بصوتكم","audio/*")}${file("video","فيديو","video/*")}
 ${i("needs","أهم احتياجاتكم (مثال: خيمة، حليب أطفال، علاج)",'maxlength="299"')}${i("wallet","عنوان محفظة USDT")}<label>الشبكة<select name="network"><option>TRC20</option><option>ERC20</option><option>BEP20</option></select></label>
 ${i("campaign","رابط الحملة (https)",'type="url"')}${i("paypal","رابط PayPal (https)",'type="url"')}
 ${i("whatsapp","رقم واتساب (لا يظهر للناس)","required")}${file("idcard","صورتك وأنت تحمل هويتك وورقة بتاريخ اليوم وتوقيعك (للإدارة فقط)","image/*","required")}
 <label><input type="checkbox" required> أوافق على نشر قصتي وصوري، ومراجعة هويتي</label><br><button>إرسال</button></form>`;
 $("fm").onsubmit=async e=>{e.preventDefault();const btn=e.submitter;btn.disabled=true;
  try{const d=new FormData(e.target), v={};
   const up=async(n,b)=>{const x=d.get(n);if(!x?.size)return null;const p=`${user.id}/${crypto.randomUUID()}`;ok(await db.storage.from(b).upload(p,x));return p};
   for(const k of ["needs","name","story","wallet","network","campaign","paypal"]) v[k]=d.get(k)||null;
   for(const k of ["photo","audio","video"]) v[k]=await up(k,"media");
   const r=await db.from("private_info").insert({whatsapp:d.get("whatsapp"),id_path:await up("idcard","ids")});
   if(r.error&&r.error.code!="23505") ok(r);
   ok(await db.from("families").insert(v));route();
  }catch(err){btn.disabled=false;say(err.message)}};
}

async function panel(s){
 const fs=ok(await db.from("families").select().order("created_at",{ascending:false}));
 const ps=ok(await db.from("private_info").select()), rs=ok(await db.from("reports").select());
 $("app").innerHTML=`<form class="box" id="st"><h3>دعم الموقع</h3><input name="phone" placeholder="رقم التواصل" value="${esc(s.phone)}"><input name="wallet" placeholder="محفظتك" value="${esc(s.wallet)}"><input name="link" placeholder="رابط التبرع https" value="${esc(s.link)}"><textarea name="about" rows="4" placeholder="من نحن">${esc(s.about)}</textarea><button>حفظ</button></form>`
 +fs.map(f=>{const p=ps.find(x=>x.owner==f.owner)||{};return `<div class="box" data-id="${f.id}"><h3><a href="#f-${f.id}">${esc(f.name)}</a></h3><p>${f.status=="approved"?"منشورة":"غير منشورة"}، واتساب: ${esc(p.whatsapp)}</p>
 ${rs.filter(r=>r.family==f.id).map(r=>`<p>بلاغ: ${esc(r.reason)}</p>`).join("")}
 <input value="${esc(f.tags)}" placeholder="الحالة: عاجلة، موثوقة..."><label><input type="checkbox" ${f.pinned?"checked":""}> أول القائمة</label><input value="${esc(f.needs)}" placeholder="الاحتياجات">
 <div class="row"><button data-a="id" class="ghost">عرض الهوية</button><button data-a="approved">موافقة وحفظ</button><button data-a="hidden" class="ghost">إخفاء</button></div></div>`}).join("");
 $("st").onsubmit=async e=>{e.preventDefault();ok(await db.from("settings").update(Object.fromEntries(new FormData(e.target))).eq("id",1));say("تم الحفظ")};
 document.querySelectorAll("[data-a]").forEach(b=>b.onclick=async()=>{
  const box=b.closest("[data-id]"), f=fs.find(x=>x.id==box.dataset.id), p=ps.find(x=>x.owner==f.owner);
  if(b.dataset.a=="id"){if(!p?.id_path)return say("لا توجد صورة");const u=ok(await db.storage.from("ids").createSignedUrl(p.id_path,60));return window.open(u.signedUrl)}
  if(b.dataset.a=="approved"&&f.status!="approved"){if(!b.dataset.ok){b.dataset.ok=1;return say("اضغط مرة ثانية للتأكيد، وستُحذف صورة الهوية")}if(p?.id_path)ok(await db.storage.from("ids").remove([p.id_path]))}
  const [tags,pin,needs]=box.querySelectorAll("input");
  ok(await db.from("families").update({status:b.dataset.a,tags:tags.value,pinned:pin.checked,needs:needs.value}).eq("id",f.id));route();
 });
}

