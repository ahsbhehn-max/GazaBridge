const basePanel=panel; let tab="fam";
panel=async function(s){
 await basePanel(s);
 const get=async n=>ok(await db.from(n).select());
 const [fs,pr,fd,cm,ps,rs,ch]=await Promise.all(["families","profiles","feed","comments","posts","reports","chats"].map(get));
 const name=id=>pr.find(p=>p.id==id)?.name||"";
 const item=(table,id,title,text,extra="")=>`<div class="box"><b>${esc(title)}</b><p>${esc(text)}</p><div class="row">${extra}<button class="ghost" data-rm="${table}" data-id="${id}">حذف</button></div></div>`;
 const none='<p class="box">لا يوجد شيء بعد.</p>';
 const KIND={diary:"يومية",talent:"موهبة",ask:"سؤال",answer:"جواب",success:"قصة نجاح"};
 const sec={
  fam:["العائلات",fs.length,""],
  wait:["أقسام الموقع",ps.filter(p=>!p.approved).length,ps.map(p=>item("posts",p.id,`${KIND[p.kind]} | ${p.name}${p.approved?"":" (بانتظار الموافقة)"}`,p.body,p.approved?"":`<button data-yes="${p.id}">موافقة</button>`)).join("")||none],
  feed:["المنشورات",fd.length,fd.map(x=>item("feed",x.id,name(x.author),x.body)).join("")||none],
  com:["التعليقات",cm.length,cm.map(c=>item("comments",c.id,name(c.author),c.body)).join("")||none],
  users:["المستخدمون",pr.length,pr.map(p=>`<a class="box menu" href="#u-${p.id}">${esc(p.name)}</a>`).join("")||none],
  rep:["البلاغات",rs.length+ch.filter(c=>c.reported).length,rs.map(r=>`<a class="box menu" href="#f-${r.family}">${esc(fs.find(f=>f.id==r.family)?.name)}: ${esc(r.reason)}</a>`).join("")+ch.filter(c=>c.reported).map(c=>`<a class="box menu" href="#c-${c.id}">محادثة مبلّغ عنها: ${esc(c.name)}</a>`).join("")||none],
  set:["إعدادات الموقع","",""]
 };
 const app=$("app"), st=$("st"), cards=[...app.querySelectorAll("[data-id]")];
 const wrap=document.createElement("div");wrap.className="feed";
 wrap.innerHTML=`<h2>لوحة التحكم</h2><div class="row">${Object.entries(sec).map(([k,[l,n]])=>`<button class="ghost" data-tab="${k}">${l} ${n}</button>`).join("")}</div>${Object.entries(sec).map(([k,v])=>`<div data-sec="${k}">${v[2]}</div>`).join("")}`;
 app.appendChild(wrap);
 const box=k=>wrap.querySelector(`[data-sec="${k}"]`);
 cards.forEach(c=>box("fam").appendChild(c)); if(!cards.length) box("fam").innerHTML='<p class="box">لا توجد طلبات عائلات بعد. تظهر هنا عند التسجيل.</p>';
 box("set").appendChild(st);
 const show=()=>{wrap.querySelectorAll("[data-sec]").forEach(e=>e.hidden=e.dataset.sec!=tab);wrap.querySelectorAll("[data-tab]").forEach(b=>b.className=b.dataset.tab==tab?"":"ghost")};
 wrap.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;show()}); show();
 wrap.querySelectorAll("[data-rm]").forEach(b=>b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent="اضغط للتأكيد";return}ok(await db.from(b.dataset.rm).delete().eq("id",b.dataset.id));route()});
 wrap.querySelectorAll("[data-yes]").forEach(b=>b.onclick=async()=>{ok(await db.from("posts").update({approved:true}).eq("id",b.dataset.yes));route()});
};
