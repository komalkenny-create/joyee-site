"use strict";
const translations = {
  en: {
    title: "JOYEE International · Your sourcing team in China",
    insights:"Insights", skip: "Skip to case studies", home: "Home", cases: "Case studies", services: "Services", about: "About us",
    start: "Start a project", audience: "For overseas buyers",
    title1: "Your sourcing", title2: "team in China",
    lead: "We work on your behalf to find the right suppliers, manage custom orders and coordinate exports from China.",
    explore: "Explore case studies", how: "How we work", caseHeading: "Case studies",
    categories: { all: "All cases", selection: "Supplier selection", custom: "Custom orders", quality: "Quality checks", export: "Export logistics" },
    sample: "Sample case", number: "Cases shown", buyer: "The buyer’s brief", plan: "Sourcing plan",
    deliverable: "What the buyer receives", result: "Outcome", next: "Next case", similar: "Discuss a similar project",
    methodIntro: "You choose the suppliers and approve the order. We handle the work in China, from the first quote to the shipping documents.",
    steps: [
      ["Find and compare suppliers", "Share your specifications, quantities and target dates. We shortlist factories and compare quotes on the same terms."],
      ["Confirm samples and production", "We coordinate drawings, sample revisions and packaging with the factory, then track production against the details you approve."],
      ["Check quality before dispatch", "We arrange checks against your specifications and report discrepancies with photos so you can decide what ships."],
      ["Coordinate the export", "We bring orders together, check packing lists and invoices, and work with freight forwarders on customs paperwork, booking and shipment tracking."]
    ],
    discuss: "Discuss your requirements",
    company: "Based in Beijing, we represent overseas purchasing teams working with Chinese factories. You have one local contact for supplier discussions, factory follow-up and export arrangements.",
    contact: "Send your sourcing brief", top: "Back to top", filter: "Filter cases by service", menu: "Menu", navigation: "Main navigation", close: "Close",
    help: "Tell us what you need. Review and send the draft in your email app, or copy it to your preferred email service.",
    request: "What do you need to source?", placeholder: "Product or drawing reference, quantity, specifications and target date",
    destination: "Destination city or port", yourEmail: "Your email", openEmail: "Open email draft", copy: "Copy brief",
    direct: "Contact us directly at", copied: "Brief copied. Paste it into your email to JOYEE.", manual: "Select and copy your draft below.",
    opened: "If your email app didn’t open, copy your brief and email it to us directly.",
    subject: "Sourcing inquiry", ref: "Related case", greeting: "Hello JOYEE team,", invalid: "Please enter a value."
  },
  zh: {
    title: "中屹 JOYEE · 您在中国的采购团队",
    insights:"采购周报", skip: "跳至采购案例", home: "首页", cases: "采购案例", services: "服务流程", about: "关于我们",
    start: "提交采购需求", audience: "专注服务海外买家",
    title1: "您在中国的", title2: "采购团队",
    lead: "从筛选供应商、比价打样到验货和出口，我们代表海外买家跟进采购的每一步。",
    explore: "查看采购案例", how: "我们如何协助采购", caseHeading: "采购案例",
    categories: { all: "全部案例", selection: "供应商筛选", custom: "定制采购", quality: "质量检查", export: "出口统筹" },
    sample: "项目示例", number: "当前案例数", buyer: "买方需求", plan: "采购方案",
    deliverable: "买方可获得的资料", result: "项目成果", next: "下一篇案例", similar: "咨询类似项目",
    methodIntro: "您决定供应商和订单细节。我们在国内跟进从询价到出口单证的各个环节。",
    steps: [
      ["筛选供应商，统一报价口径", "根据您的规格、数量和交期筛选工厂，核实报价包含的项目，使各家条件可以直接比较。"],
      ["确认样品，跟进定制生产", "协调图纸、样品修改和包装要求，在您确认后按约定规格跟进生产进度。"],
      ["发货前检查质量", "按约定标准安排验货，记录并反馈差异和现场照片，由您决定是否放行。"],
      ["统筹集货、报关与运输", "协调多厂集货，核对装箱单和发票，与货代协作准备报关资料、安排订舱并跟踪运输。"]
    ],
    discuss: "沟通采购需求",
    company: "JOYEE 总部位于北京，代表海外买家与中国工厂协作。从询价谈判、生产跟进到出口安排，您只需对接一位国内联系人。",
    contact: "发送采购需求", top: "回到顶部", filter: "按服务筛选案例", menu: "菜单", navigation: "主导航", close: "关闭",
    help: "填好后可在邮件应用中核对并发送草稿，也可以复制内容到常用邮箱。",
    request: "您计划采购什么？", placeholder: "产品名称或图纸编号、数量、规格和期望交期",
    destination: "目的城市或港口", yourEmail: "联系邮箱", openEmail: "打开邮件草稿", copy: "复制采购需求",
    direct: "也可直接发邮件至", copied: "已复制，请粘贴到邮件中发送给 JOYEE。", manual: "请选中并复制下方的草稿。",
    opened: "如果未打开邮件应用，请复制采购需求后通过常用邮箱发送。",
    subject: "采购咨询", ref: "参考案例", greeting: "JOYEE 团队，您好！", invalid: "请填写有效内容。"
  }
};

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const storyModal = $("#case-modal");
const inquiry = $("#inquiry");
const form = $("#brief");
const nav = $("#primary");
const navButton = $("#hamburger");
const email = "komalkenny@163.com";
let lang = location.hash === "#zh" || new URLSearchParams(location.search).get("lang")==="zh" ? "zh" : "en";
const category = new URLSearchParams(location.search).get("category");
let filter = projects.some(p=>p.category===category)?category:"all";
let current = null;
let related = null;

function node(tag, text = "", style = "") {
  const item = document.createElement(tag);
  item.textContent = text;
  if (style) item.className = style;
  return item;
}
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#" + name);
  svg.append(use);
  return svg;
}
function meta(item) {
  const t = translations[lang];
  const label = node("span", t.categories[item.category], "meta");
  if (item.sample) label.append(node("span", t.sample, "sample"));
  return label;
}
function visibleProjects() {
  return projects.filter(item => filter === "all" || item.category === filter);
}
function renderCards() {
  const list = visibleProjects();
  const cards = list.map((item, i) => {
    const content = item[lang];
    const button = node("button", "", "case");
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");
    const photo = node("span", "", "photo");
    const img = node("img");
    img.alt = "";
    img.loading = i < 3 ? "eager" : "lazy";
    img.src = imagePath(item.image);
    photo.append(img);
    const title = node("span", content.title, "case-title");
    title.append(icon("out"));
    button.append(photo, meta(item), title, node("span", content.brief, "summary"));
    button.addEventListener("click", () => showProject(item));
    return button;
  });
  $("#portfolio").replaceChildren(...cards);
  $("#count").textContent = translations[lang].number + " " + cards.length;
}
function showProject(item) {
  const t = translations[lang];
  const data = item[lang];
  current = item;
  $("#case-name").textContent = data.title;
  $("#detail-image").src = imagePath(item.image);
  $("#case-kind").replaceChildren(meta(item));
  const labels = ["brief", "plan", "deliverable"];
  if (!item.sample && data.result) labels.push("result");
  $("#story").replaceChildren(...labels.flatMap(key => [
    node("h3", key === "brief" ? t.buyer : t[key]), node("p", data[key])
  ]));
  $("#next").hidden = visibleProjects().length < 2;
  if (!storyModal.open) storyModal.showModal();
  storyModal.scrollTop = 0;
  storyModal.querySelector("[data-close]").focus({preventScroll: true});
}
function imagePath(name) { return (document.body.dataset.page?"../":"")+"assets/" + name; }

function render() {
  const t = translations[lang];
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  document.title = t.title;
  $$("[data-t]").forEach(n => n.textContent = t[n.dataset.t]);
  $("#language span").textContent = lang === "en" ? "中文" : "English";
  $("#language").lang = lang === "en" ? "zh-CN" : "en";
  navButton.setAttribute("aria-label", t.menu);
  nav.setAttribute("aria-label", t.navigation);
  $("#filters").setAttribute("aria-label", t.filter);
  $$("[data-close]").forEach(b => b.setAttribute("aria-label", t.close));
  form.elements.request.placeholder = t.placeholder;
  $("#manual").setAttribute("aria-label", t.subject);
  $("#filters").replaceChildren(...Object.entries(t.categories).map(([key,label]) => {
    const b = node("button", label);
    b.type = "button";
    b.setAttribute("aria-pressed", String(filter === key));
    b.addEventListener("click", () => {
      filter = key;
      $$("#filters button").forEach(el => el.setAttribute("aria-pressed", String(el === b)));
      renderCards();
    });
    return b;
  }));
  renderCards();
  $("#steps").replaceChildren(...t.steps.map(([title, description], i) => {
    const row = linkTo("",services[i].slug,"service-link");
    const label = node("span");
    label.append(node("strong",title),node("span",description));
    row.append(node("small", "0"+(i+1)),label,icon("arr"));
    return row;
  }));
  renderPage();
  trackSection();
}
function toggleNav(open) {
  navButton.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("expanded", open);
  $("#hamburger use").setAttribute("href", open ? "#close" : "#menu");
}
function trackSection() {
  if(activePage()) return;
  const sections = $$("main > section");
  const offset = $("header").offsetHeight + 80;
  let active = sections.filter(el => el.getBoundingClientRect().top <= offset).pop() || sections[0];
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 3) {
    const services = $("#services");
    const viewingServices = location.hash === "#services" && services.getBoundingClientRect().top >= $("header").offsetHeight - 5;
    active = viewingServices ? services : sections.at(-1);
  }
  $$("nav a").forEach(link => {
    if (link.hash === "#" + active.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
function resetStatus() {
  $("#status").textContent = "";
  $("#manual").hidden = true;
  $("#manual").value = "";
}
function getDraft() {
  const t = translations[lang];
  const fields = new FormData(form);
  const destination = fields.get("destination").trim();
  const body = [t.greeting, "", fields.get("request").trim(), "", t.destination + " — " + destination,
    t.yourEmail + " — " + fields.get("email").trim()];
  if (related) body.push(t.ref + " — " + related[lang].title);
  else if(activePage()) body.push(document.title);
  return { subject: t.subject + " · " + destination, body: body.join("\r\n") };
}
function validated() {
  const t = translations[lang];
  for (const el of form.querySelectorAll("[required]")) {
    el.setCustomValidity(el.value && !el.value.trim() ? t.invalid : "");
  }
  return form.reportValidity();
}
$("#next").addEventListener("click", () => {
  const list = visibleProjects();
  showProject(list[(list.indexOf(current) + 1) % list.length]);
});
$("#language").addEventListener("click", () => {
  lang = lang === "en" ? "zh" : "en";
  toggleNav(false);
  render();
});
navButton.addEventListener("click", () => toggleNav(!nav.classList.contains("expanded")));
document.addEventListener("click", e => {
  if (!navButton.contains(e.target)) toggleNav(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && nav.classList.contains("expanded")) {
    toggleNav(false);
    navButton.focus();
  }
});
window.addEventListener("resize", () => { toggleNav(false); trackSection(); });
window.addEventListener("scroll", trackSection, {passive: true});
window.addEventListener("hashchange", () => {
  if(bundled || activePage()==="insights") {render(); restoreLocation();}
  trackSection();
});
$$("dialog").forEach(dialog => {
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
});
$$("[data-inquire]").forEach(button => button.addEventListener("click", () => {
  related = storyModal.open ? current : null;
  if (storyModal.open) storyModal.close();
  resetStatus();
  inquiry.showModal();
  inquiry.scrollTop = 0;
}));
form.addEventListener("input", event => {
  event.target.setCustomValidity("");
  resetStatus();
});
form.addEventListener("submit", e => {
  e.preventDefault();
  if (!validated()) return;
  const draft = getDraft();
  $("#status").textContent = translations[lang].opened;
  location.href = "mailto:" + email + "?subject=" + encodeURIComponent(draft.subject) + "&body=" + encodeURIComponent(draft.body);
});
$("#copy-brief").addEventListener("click", async () => {
  if (!validated()) return;
  const draft = getDraft();
  const text = draft.subject + "\n\n" + draft.body;
  try {
    await navigator.clipboard.writeText(text);
    $("#status").textContent = translations[lang].copied;
  } catch {
    $("#manual").value = text;
    $("#manual").hidden = false;
    $("#manual").select();
    $("#status").textContent = translations[lang].manual;
  }
});
if(document.body.dataset.review && !location.hash)history.replaceState(null,"","#insights");
render();
restoreLocation();
