const pic=p=>`<span class="pp">${p?.avatar?`<img src="${esc(media(p.avatar))}" alt="">`:esc((p?.name||"؟")[0])}</span>`;
const who=p=>`<a class="who" href="#u-${p?.id}">${pic(p)}<b>${esc(p?.name)}</b></a>`;
const families=home, baseExtra=extra;
async function upload(f){ if(!f?.size) return null; const p=`${user.id}/${crypto.randomUUID()}`; ok(await db.storage.from("media").upload(p,f)); return p; }
async function feed(box,author){
 const all=ok(await db.from("feed").select().order("created_at",{ascending:false}));
 const [pr,lk,cm]=await Promise.all(["profiles","likes","comments"].map(async n=>ok(await db.from(n).select())));
 const P=id=>pr.find(p=>p.id==id);
 $(box).innerHTML=all.filter(x=>!author||x.author==author).map(x=>{const L=lk.filter(l=>l.post==x.id), mine=user&&L.some(l=>l.author==user.id);
  return `<article class="box">${who(P(x.author))}<p>${esc(x.body)}</p>${x.photo?`<img src="${esc(media(x.photo))}" alt="">`:""}
  <div class="row"><button class="${mine?"":"ghost"}" data-like="${x.id}" data-mine="${mine?1:""}">♥ ${L.length}</button>${user&&(admin||user.id==x.author)?`<button class="ghost" data-del="${x.id}">حذف</button>`:""}</div>
  ${cm.filter(c=>c.post==x.id).map(c=>`<p><b>${esc(P(c.author)?.name)}</b>: ${esc(c.body)}</p>`).join("")}
  <form data-c="${x.id}"><input name="body" placeholder="اكتب تعليقاً" required maxlength="499"></form></article>`}).join("")||`<p class="box">لا توجد منشورات بعد.</p>`;
 const need=()=>user||(location.hash="login",false), redo=()=>feed(box,author);
 document.querySelectorAll("[data-like]").forEach(b=>b.onclick=async()=>{if(!need())return;const q=db.from("likes");ok(await(b.dataset.mine?q.delete().eq("post",b.dataset.like).eq("author",user.id):q.insert({post:+b.dataset.like})));redo()});
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{ok(await db.from("feed").delete().eq("id",b.dataset.del));redo()});
 document.querySelectorAll("[data-c]").forEach(f=>f.onsubmit=async e=>{e.preventDefault();if(!need())return;ok(await db.from("comments").insert({post:+f.dataset.c,body:new FormData(f).get("body")}));redo()});
}
async function canPost(){ if(!user) return false; if(admin) return true; return ok(await db.from("families").select().eq("owner",user.id).eq("status","approved")).length>0; }
home=async function(){
 const post=await canPost();
 const fs=ok(await db.from("families").select().eq("status","approved").order("pinned",{ascending:false}));
 $("app").innerHTML=`<div class="feed"><input id="q" placeholder="🔍 ابحث عن عائلة">
 <div class="strip">${fs.map(f=>`<a class="story" href="#f-${f.id}" data-n="${esc(f.name+" "+f.tags)}">${f.photo?`<img src="${esc(media(f.photo))}" alt="">`:""}<em>${f.pinned?"★":"🌿"}</em><span>${esc(f.name)}<br>${esc(f.tags)}</span></a>`).join("")}</div>
 ${post?`<form class="box" id="np"><div class="compose"><label title="إرفاق ملف">📎<input name="photo" type="file" accept="image/*" onchange="this.parentNode.classList.toggle('has',!!this.value)"></label><textarea name="body" rows="1" placeholder="احكيلنا حكاية من يومك 🌿" required></textarea><button>نشر</button></div></form>`:user?"":`<div class="box"><h3>${t("title")}</h3><div class="row"><a class="btn" href="#login">أنشئ حسابك</a><a class="btn ghost" href="#join">${t("join")}</a></div></div>`}
 <div class="row"><a class="btn ghost" href="#s-diary">📖 يوميات</a><a class="btn ghost" href="#s-ask">💬 اسأل غزة</a><a class="btn ghost" href="#s-success">🌟 قصص النجاح</a><a class="btn ghost" href="#about">🛡️ كيف نتأكد</a><a class="btn ghost" href="#us">🤝 من نحن</a><a class="btn ghost" href="#faq">❓ أسئلة شائعة</a></div><div id="fd"></div></div>`;
 $("q").oninput=e=>document.querySelectorAll(".story").forEach(a=>a.style.display=a.dataset.n.includes(e.target.value)?"":"none");
 if(post) $("np").onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target);ok(await db.from("feed").insert({body:d.get("body"),photo:await upload(d.get("photo"))}));route()};
 await feed("fd");
};
async function profile(id){
 const p=ok(await db.from("profiles").select().eq("id",id).single());
 const fam=ok(await db.from("families").select().eq("owner",id).eq("status","approved"))[0];
 const me=user?.id==id;
 $("app").innerHTML=`<div class="feed"><div class="cover"></div><div class="box">${pic(p)}<h2>${esc(p.name)}</h2><p>${esc(p.bio)}</p><div class="row">${fam?`<a class="btn" href="#f-${fam.id}">القصة والتبرع والتواصل</a>`:me?`<a class="btn" href="#join">سجّل عائلتك</a>`:""}</div>
 ${me?`<form id="ed"><input name="name" value="${esc(p.name)}" required><textarea name="bio" placeholder="نبذة عنك">${esc(p.bio)}</textarea><label>صورة شخصية<input name="avatar" type="file" accept="image/*"></label><button>حفظ</button></form>`:""}</div><div id="fd"></div></div>`;
 if(me) $("ed").onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target),v={name:d.get("name"),bio:d.get("bio")},a=await upload(d.get("avatar"));if(a)v.avatar=a;ok(await db.from("profiles").update(v).eq("id",id));route()};
 await feed("fd",id);
}
login=function(){
 $("app").innerHTML=`<div class="feed"><form class="box" id="fm"><h3>دخول أو حساب جديد</h3><input name="name" placeholder="الاسم (للحساب الجديد)" maxlength="59"><input name="email" type="email" placeholder="Email" required><input name="password" type="password" minlength="8" placeholder="كلمة السر" required><div class="row"><button value="in">${t("login")}</button><button value="up" class="ghost">إنشاء حساب</button></div></form></div>`;
 $("fm").onsubmit=async e=>{e.preventDefault();const {name,email,password}=Object.fromEntries(new FormData(e.target));
  if(e.submitter.value=="up"){ok(await db.auth.signUp({email,password,options:{data:{name}}}));say("أكد حسابك من بريدك ثم ادخل")}
  else{ok(await db.auth.signInWithPassword({email,password}));location.hash="";route()}};
};
extra=async function(h){
 const done=await baseExtra(h);
 $("tabs").innerHTML=[["","🏠","الرئيسية"],["families","👨‍👩‍👧","العائلات"],["s-talent","✨","مواهب"],["chats","✉️","الرسائل"],[user?"u-"+user.id:"login","👤","حسابي"]].map(([k,i,l])=>`<a href="#${k}" class="${h==k?"on":""}"><i>${i}</i>${l}</a>`).join("");
 if(done) return true;
 if(h=="families"){await families();return true}
 if(h.startsWith("u-")){await profile(h.slice(2));return true}
 return false;
};
onhashchange=route; route();
