// Run with Node.js. No package dependencies or network access required.
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.dirname(fileURLToPath(import.meta.url));
const file = (name, encoding = "utf8") => readFile(path.join(root, "site", name), encoding);
const mime = { ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const assets = {};
for (const name of await readdir(path.join(root, "site/assets"))) {
  const type = mime[path.extname(name)];
  if (!type) continue;
  assets[name] = "data:" + type + ";base64," + (await file("assets/" + name, null)).toString("base64");
}
function inline(name) {
  if (!assets[name]) throw new Error("Missing asset " + name);
  return assets[name];
}
function embed(string) {
  return string.replace(/assets\/([a-z-.\d]+\.(?:webp|png|woff2))/g, (_, name) => inline(name));
}
const home = await file("index.html");
const serviceData = await file("services.js");
const moreScripts = ["services.js","insights/issues.js","pages.js"];
await mkdir(path.join(root,"site/services"),{recursive:true});
for(const slug of ["insights", ...[...serviceData.matchAll(/slug:"([a-z-]+)"/g)].map(m=>m[1])]) {
 const folder = slug==="insights" ? "insights/index" : "services/"+slug;
 const page = home.replace("<body>",'<body data-page="'+slug+'">')
  .replace(/(src|href)="(assets\/|style\.css|[a-z]+\.js|insights\/)/g,'$1="../$2')
  .replace(/href="#(home|cases|services|about)"/g,'href="../index.html#$1"')
  .replace(/<title>.*<\/title>/,"<title>JOYEE International · "+slug.replaceAll("-"," ")+"</title>");
 await writeFile(path.join(root,"site",folder+".html"),page);
}
const data = await file("cases.js");
const photos = Object.fromEntries([...data.matchAll(/image:\s*"([^"]+)"/g)].map(([, name]) => [name,inline(name)]));
photos["ocean.webp"]=inline("ocean.webp");
const code = (await file("app.js")).replace(/function imagePath\(name\) \{[^}]+\}/,'function imagePath(name) {return embeddedImages[name];}');
if (!code.includes("return embeddedImages[name];")) throw new Error("Image lookup not embedded");
const css = embed((await file("style.css")).replace(/^@font-face\s*\{[^}]*\}\s*/,""));
const shareCss = await file("share.css");
const issueData = await file("insights/issues.js");
const [latest] = JSON.parse(issueData.replace(/^const editions = /,"").replace(/;\s*$/,""));
const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
})[char]);
function staticIssue(issue, language) {
  const {title, summary, view} = issue[language];
  const chinese = language === "zh";
  const edition = issue.edition === "extra" ? (chinese ? "增刊 · " : "Extra edition · ") : "";
  const stories = issue.stories.map(({source, ...story}) => {
    const {title, fact, advice} = story[language];
    const url = new URL(source.url);
    const attribution = escapeHtml(source.publisher + " · " + source.date);
    const link = url.protocol === "https:" ? '<a href="' + escapeHtml(url.href) + '">' + attribution + '</a>' : attribution;
    return '<section><h3>' + escapeHtml(title) + '</h3><p>' + escapeHtml(fact) +
      '</p><p>' + link + '</p><h4>' + (chinese ? "买方可以追问" : "What to ask") +
      '</h4><p>' + escapeHtml(advice) + '</p></section>';
  }).join("\n");
  return '<article id="weekly-' + language + '" lang="' + (chinese ? "zh-CN" : "en") + '">' +
    '<p>' + edition + escapeHtml(issue.date) + '</p><h3>' + escapeHtml(title) + '</h3>' +
    '<p>' + escapeHtml(summary) + '</p>' + stories + '<h3>' +
    (chinese ? "JOYEE 采购观察" : "JOYEE buyer’s perspective") + '</h3><p>' + escapeHtml(view) + '</p></article>';
}
const staticWeekly = latest ? '<noscript><section id="insights" class="wrap weekly-fallback">' +
  '<h2>China Sourcing Weekly / 中国采购周报</h2><p><a href="#weekly-en">English</a> · <a href="#weekly-zh" lang="zh-CN">中文</a></p>' +
  staticIssue(latest, "en") + staticIssue(latest, "zh") + '</section></noscript>' : "";
let output = embed(home.replace("<body>",'<body data-offline="true">'))
  .replace('href="insights/index.html"','href="#insights"')
  .replace('</main>', () => staticWeekly + "\n  </main>")
  .replace('<link rel="stylesheet" href="style.css">', () => "<style>\n" + css + "\n</style>\n<style>\n" +
    shareCss + "\n</style>" +
    '<noscript><style>header .tools{display:none!important}header .bar{height:auto;min-height:66px;flex-wrap:wrap}header nav{display:flex;position:static;flex-wrap:wrap;gap:0 15px;padding:0;box-shadow:none}header nav a{padding:6px 0;border:0}</style></noscript>')
  .replace('<script src="cases.js"></script>', () => "<script>\n" + data + "\n</script>")
  .replace('<script src="app.js"></script>', () => '<script>\n"use strict";\nconst embeddedImages = ' + JSON.stringify(photos) + ";\n" + code + "\n</script>");
for(const name of moreScripts){
 const script=await file(name);
 output=output.replace('<script src="'+name+'"></script>',()=>"<script>\n"+script+"\n</script>");
}
if (/<script src=|(?:src|href)="assets\/|url\("assets\//.test(output)) throw new Error("Unbundled asset");
await writeFile(path.join(root, "JOYEE-preview.html"), output);
console.log("Offline preview generated", Buffer.byteLength(output), "bytes");
