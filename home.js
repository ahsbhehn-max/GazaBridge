home=async function(){
 const fs=ok(await db.from("families").select().eq("status","approved").order("pinned",{ascending:false}).order("created_at",{ascending:false}));
 const post=await canPost();
 const card=(f,big)=>`<a class="card ${big?"big":""}" href="#f-${f.id}" data-n="${esc(f.name+" "+f.tags+" "+f.story)}"><div class="pic">${f.photo?`<img src="${esc(media(f.photo))}" alt="">`:"🌿"}</div><div><span class="tag">${esc(f.tags)}</span><h3>${esc(f.name)}</h3><p>${esc(f.story.slice(0,big?180:80))}</p><span class="btn cta">ادعم العائلة</span></div></a>`;
 $("app").innerHTML=`<section class="hero"><h1>ادعم عائلة من غزة مباشرة</h1><p>قصص حقيقية بأصوات أصحابها، ومراجعة قبل النشر.</p><div class="row mid"><a class="btn" href="#join">ابدأ حملتك</a><a class="btn alt" href="#families">تصفّح الحملات</a></div></section>
 ${fs[0]?`<h2>حملة مميزة</h2>${card(fs[0],true)}`:""}
 <h2>الحملات</h2><input id="q" placeholder="🔍 ابحث عن عائلة"><div class="grid">${fs.slice(0,6).map(f=>card(f)).join("")||"<p>لا توجد عائلات منشورة بعد.</p>"}</div>
 ${fs.length>6?`<div class="row mid"><a class="btn ghost" href="#families">عرض المزيد</a></div>`:""}
 <h2>آخر التحديثات</h2><div class="feed">${post?`<form class="box" id="np"><div class="compose"><label title="إرفاق ملف">📎<input name="photo" type="file" accept="image/*" onchange="this.parentNode.classList.toggle('has',!!this.value)"></label><textarea name="body" rows="1" placeholder="احكيلنا حكاية من يومك" required></textarea><button>نشر</button></div></form>`:""}<div id="fd"></div></div>
 <section class="hero"><h2>عائلتك بحاجة للمساعدة؟</h2><a class="btn" href="${user?"#join":"#signup"}">ابدأ حملتك</a></section>`;
 $("q").oninput=e=>document.querySelectorAll(".grid .card").forEach(c=>c.style.display=c.dataset.n.includes(e.target.value)?"":"none");
 if(post) $("np").onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target);ok(await db.from("feed").insert({body:d.get("body"),photo:await upload(d.get("photo"))}));route()};
 await feed("fd");
};
onhashchange=route; route();
