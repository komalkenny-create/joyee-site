const bundled = !!document.body.dataset.offline;
const folder = document.body.dataset.page ? "../" : "";
const main = document.querySelector("main");
const sub = document.createElement("main");
sub.hidden = true;
main.after(sub);
const zh = (en,cn) => lang==="zh"?cn:en;
const topics = {materials:["Material prices","原料行情"],factory:["Manufacturing","制造动态"],freight:["Freight & ports","航运与港口"],policy:["Trade policy","贸易政策"]};
function activePage(){
  if(!bundled)return document.body.dataset.page || "";
  const key=location.hash.slice(1).split("/")[0];
  return key==="insights"||services.some(s=>s.slug===key)?key:"";
}
function hrefFor(page,anchor=""){
  if(bundled)return "#"+(page||anchor)+(page&&anchor?"/"+anchor:"");
  const file = !page?"index.html":page==="insights"?"insights/index.html":"services/"+page+".html";
  return folder+file+(lang==="zh"?"?lang=zh":"")+(anchor?"#"+anchor:"");
}
function linkTo(label,page,style="",anchor=""){
  const a=node("a",label,style);
  a.href=hrefFor(page,anchor);
  return a;
}
function restoreLocation(){
  const anchor=location.hash.slice(1);
  requestAnimationFrame(()=>{
    if(activePage())window.scrollTo({top:0,behavior:"instant"});
    else document.getElementById(anchor)?.scrollIntoView({behavior:"instant"});
  });
}
function renderPage(){
  const key=activePage();
  main.hidden=!!key;
  sub.hidden=!key;
  sub.replaceChildren();
  sub.className="subpage";
  for(const a of $$(".brand,nav a,.skip,footer a,.hero-actions a")){
    const hash=a.dataset.section || a.hash.slice(1);
    a.dataset.section=hash;
    a.href=a.hasAttribute("data-weekly")?hrefFor("insights"):hrefFor("",hash);
    a.removeAttribute("aria-current");
    if(key && (key==="insights"?a.hasAttribute("data-weekly"):hash==="services"))a.setAttribute("aria-current","location");
  }
  if(key){
    const top=$("footer a");
    top.href=location.href;
    top.onclick=e=>{e.preventDefault();window.scrollTo(0,0)};
    if(key==="insights")renderWeekly();
    else renderService(services.findIndex(s=>s.slug===key));
  }else $("footer a").onclick=null;
  $$(".subpage [data-brief]").forEach(button=>button.onclick=()=>$("header [data-inquire]").click());
}
function fieldList(title,items){
  const g=node("div","","field-list");
  const ul=node("ul");
  items.forEach(item=>ul.append(node("li",item)));
  g.append(node("h3",title),ul);
  return g;
}
function renderService(i){
  const s=services[i], data=s[lang];
  document.title=data.title+" · JOYEE";
  const head=node("section","","service-mast"), wrap=node("div","","wrap mast-grid");
  const info=node("div");
  info.append(linkTo("←  "+translations[lang].services,"","plain","services"),
    node("p",zh("Sourcing service","采购服务")+"   /   0"+(i+1)+"   —   04","eyebrow"),node("h1",data.title),node("p",data.intro,"deck"));
  const photo=node("img");
  photo.alt="";
  photo.src=imagePath(s.photo);
  wrap.append(info,photo);head.append(wrap);
  const body=node("div","","wrap read-grid");
  const left=node("article"), right=node("aside");
  left.append(node("h2",zh("How we handle your order","我们如何跟进您的订单")));
  data.actions.forEach(([label,text],n)=>{
    const row=node("div","","work-row");
    const desc=node("div");
    desc.append(node("h3",label),node("p",text));
    row.append(node("small","0"+(n+1)),desc);left.append(row);
  });
  const panel=node("section","","example");
  const example=linkTo(zh("Explore related cases","查看相关采购案例"),"","plain","cases");
  example.append(icon("arr"));
  example.onclick=()=>{filter=projects[s.example].category;if(!bundled)example.href=example.href.replace("#cases",(lang==="zh"?"&":"?")+"category="+filter+"#cases")};
  panel.append(node("h3",zh("In practice","场景示例")),node("p",data.tip),example);
  left.append(panel);
  right.append(fieldList(zh("What to send us","您需要提供"),data.need),fieldList(zh("What you receive","您将收到"),data.outputs),node("h3",zh("Your decision","由您决定")),node("p",data.decision));
  const cta=node("button",translations[lang].discuss,"cta");cta.dataset.brief="";cta.append(icon("out"));right.append(cta);
  body.append(left,right);
  const links=node("div","","wrap next-stage");
  links.append(linkTo("←  "+(i?translations[lang].steps[i-1][0]:translations[lang].services),i?services[i-1].slug:"","plain",i?"":"services"),
    linkTo((i<3?translations[lang].steps[i+1][0]:translations[lang].cases)+"  →",i<3?services[i+1].slug:"","plain",i<3?"":"cases"));
  sub.append(head,body,links);
}
function renderWeekly(){
 const title=zh("China Sourcing Weekly","中国采购周报");
 document.title=title+" · JOYEE";
 const mast=node("div","","news-mast mast");
 const wrap=node("div","","wrap");
 wrap.append(node("p",zh("JOYEE Insights   /   Updated Saturdays","采购观察   /   每周六更新"),"eyebrow"),node("h1",title),
 node("p",zh("What changed in China’s supply chains this week, and what to ask before your next order.","本周中国供应链发生了哪些变化？下单前，哪些问题值得再向工厂确认？"),"deck"));
 mast.append(wrap);
 sub.append(mast);
 const content=node("div","","wrap read-grid weekly");
 const left=node("article"),right=node("aside");
 const date=location.hash.slice(1).split("/").at(-1);
 const issue=editions.find(e=>e.date===date)||editions[0];
 if(!issue){
   left.append(node("p",zh("Inside the weekly briefing","周报栏目导览"),"meta"),node("h2",zh("From factory quotes to freight rates","从工厂报价到海运费")),
    node("p",zh("The first issue will appear here after editorial review. Each story will link to its dated source, followed by a question you can take to your supplier.","首期将在采编和审核完成后发布。每则动态附原文和发布日期，并列出可直接向供应商核实的问题。"),"deck"));
   const lines=[
    zh("Which material and price basis did the factory use, and how long is the quotation valid?","工厂依据哪种材料和计价口径报价？报价有效期有多长？"),
    zh("Which order milestones depend on factory capacity or an outsourced process?","哪些生产节点取决于工厂排期或外协进度？"),
    zh("Does the freight quote include surcharges, and what is the last collection date?","运费是否包含附加费？最晚可以在哪天提货？"),
    zh("What destination paperwork does the broker need to confirm before booking?","订舱前需要和报关行确认哪些目的地文件？")
   ];
   Object.values(topics).forEach((pair,i)=>{
     const row=node("div","","work-row");const part=node("div");part.append(node("h3",zh(...pair)),node("p",lines[i]));
     row.append(node("small","0"+(i+1)),part);left.append(row);
   });
 } else {
   const intro=issue[lang];
   const editionLabel=issue.edition==="extra"?zh("Extra edition","增刊")+"   /   ":"";
   left.append(node("p",editionLabel+issue.date+"   /   "+zh(issue.minutes+" min read","约 "+issue.minutes+" 分钟阅读"),"meta"),node("h2",intro.title),node("p",intro.summary,"deck"));
   const metrics=node("div","","numbers");
   issue.stories.filter(x=>x.metric).slice(0,3).forEach(x=>{
     const cell=node("div");cell.append(node("strong",x.metric.display?.[lang]||x.metric.value),node("p",x.metric[lang]),sourceLink(x.source));metrics.append(cell);
   });
   if(metrics.childElementCount)left.append(metrics);
   for(const story of issue.stories){
     const box=node("section","","story");
     box.append(node("p",zh(...topics[story.topic]),"meta"),node("h3",story[lang].title),node("p",story[lang].fact),sourceLink(story.source),
     node("h4",zh("What to ask","买方可以追问")),node("p",story[lang].advice));
     left.append(box);
   }
   const view=node("section","","example");
   view.append(node("h3",zh("JOYEE buyer’s perspective","JOYEE 采购观察")),node("p",intro.view));left.append(view);
 }
 right.append(node("h3",zh("Issue archive","往期周报")));
 if(!editions.length)right.append(node("p",zh("Reviewed issues will appear here by month and topic.","周报发布后可按月份和主题查阅。")));
 else {
   function select(label,options){
     const sel=node("select");sel.setAttribute("aria-label",label);sel.add(new Option(label,""));
     options.forEach(([id,label])=>sel.add(new Option(label,id)));right.append(sel);return sel;
   }
   const month=select(zh("All months","全部月份"),[...new Set(editions.map(e=>e.date.slice(0,7)))].map(x=>[x,x]));
   const topic=select(zh("All topics","全部主题"),Object.entries(topics).map(([k,v])=>[k,zh(...v)]));
   const links=node("div","","archive");right.append(links);
   function list(){
     links.replaceChildren();
     for(const e of editions.filter(e=>e.date.startsWith(month.value)&&(!topic.value||e.stories.some(x=>x.topic===topic.value)))){
       const link=linkTo("","insights","",e.date);
       const editionLabel=e.edition==="extra"?" · "+zh("Extra edition","增刊"):"";
       link.append(node("small",e.date+editionLabel),node("span",e[lang].title));links.append(link);
     }
     if(!links.childElementCount)links.textContent=zh("No matching issues.","没有符合条件的周报。");
   }
   month.onchange=topic.onchange=list;list();
 }
 const subscribe=node("a",zh("Request a subscription","邮件申请订阅"),"plain");
 subscribe.href="mailto:"+email+"?subject="+encodeURIComponent(zh("Subscribe to China Sourcing Weekly","订阅中国采购周报"))+"&body="+encodeURIComponent(zh("Please add this email address to your English weekly briefing list.","请将我的邮箱加入中文采购周报订阅名单。"));
 subscribe.append(icon("out"));
 right.append(subscribe,node("p",zh("Send your request by email. JOYEE will confirm your subscription separately.","请发送申请邮件，订阅由 JOYEE 另行确认。"),"fine"));
 const note=node("div","","method");
 note.append(node("h3",zh("How we select stories","选稿方法")),node("p",zh("We review the previous Saturday through Friday in Beijing time. We check figures against dated sources and distinguish reported facts from buying advice.","每周六回顾北京时间上周六至本周五的消息。数字与原文逐项核对，报道事实和采购建议分别呈现。")));
 const refs=[["NBS China","https://www.stats.gov.cn/english/PressRelease/"],["WTO","https://www.wto.org/english/news_e/news_e.htm"],["Freightos","https://www.freightos.com/"],["worldsteel","https://worldsteel.org/"]];
 refs.forEach(([label,url])=>{const a=node("a",label+" ↗");a.href=url;a.target="_blank";a.rel="noopener";note.append(a)});
 right.append(note);content.append(left,right);sub.append(content);
}
function sourceLink(s){
 const a=node("a",s.publisher+" · "+s.date+" ↗","source");a.href=s.url;a.target="_blank";a.rel="noopener noreferrer";return a;
}
