const feeds = [
 ["NBS China","https://www.stats.gov.cn/english/PressRelease/"],
 ...Array.from({length:7},(_,i)=>["State Council of China","https://english.www.gov.cn/news/"+(i?"page_"+(i+1)+".html":"")]),
 ["Freightos","https://www.freightos.com/feed/"],
 ["GMK Center","https://gmk.center/en/feed/"],
 ["WTO","https://www.wto.org/library/rss/latest_news_e.xml"],
 ["World Steel Association","https://worldsteel.org/feed/"],
 ["FreightWaves","https://www.freightwaves.com/news/category/news/modes/maritime/feed"],
];
export const day = t => new Date(+t+28800000).toISOString().slice(0,10);
export const saturday = (t=Date.now()) => new Date(day(t)).getUTCDay()===6;
export function windowFor(date, edition) {
 const end=Date.parse(date+'T00:00:00+08:00');
 if(edition==='extra')return {start:day(end-6*86400000),end:date};
 return {start:day(end-7*86400000),end:day(end-1)};
}
const clean = s=>s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&#(\d{1,6});/g,(_,n)=>String.fromCodePoint(+n)).replace(/&amp;/g,'&').replace(/&(?:nbsp|ensp|emsp);/g,' ').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/\s+/g,' ').trim();
async function read(url) {
 const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(16000),headers:{"user-agent":"JOYEE Weekly (+https://joyeequip.com/)" }});
 if(!r.ok)throw Error("HTTP "+r.status);
 const raw=await r.text();
 if(raw.length>4500000)throw Error('Large page');
 return raw;
}
function parse(publisher,base,raw) {
 const items=[];
 function add(href,title,date,excerpt=""){
   try {
     const link=new URL(clean(href),base);
     if(link.origin!==new URL(base).origin||link.username||link.password||!date)return;
     link.hash="";
     title=clean(title);
     if(!title||/security council|armed |missile|warship|military|weapon|election|obituary|appointed|remarks by|summit|politic|award|interview|webinar|diplomatic|commits |football|defense/i.test(title))return;
     const score=(/china|chinese|asia|shanghai|shenzhen|ningbo|transpac|yuan/i.test(title)?4:0)+(/freight|tariff|customs|container|production|PPI|manufactur|steel|export|industrial|metal|cargo|import|port\b|shipping|logistics|alumini?um|supply chain|railway|trade facilitation|PMI|market prices|trade measures|trade costs/i.test(title)?4:0);
     if(/grain production|xi jinping|xi's|money at the speed|choosing a|sustainability indicators/i.test(title))return;
     if(score<4||(!/industrial|economy|material|factory|supply|trade|shipment|freight|tariff|customs|container|production|PPI|manufactur|steel|export|metal|cargo|import|port\b|shipping|logistics|alumini?um|railway|PMI|market prices|producer price/i.test(title)))return;
     items.push({publisher,url:link.href,title,date,score,excerpt:clean(excerpt)});
   } catch {}
 }
 if(publisher==="NBS China"){
  for(const m of raw.matchAll(/<a[^>]+title="([^"]+)"[^>]+href="([^"]+)"[^>]*>[^<]*<\/a>\s*<span>(\d{4}-\d\d-\d\d)/gi))add(m[2],m[1],m[3]);
 } else if(publisher==="State Council of China"){
  for(const m of raw.matchAll(/href="([^"]+content_[^"]+)"[^>]*>([^<]*)<\/a><\/h3>\s*<h4>(\d{4}\/\d\d\/\d\d)/gi))add(m[1],m[2],m[3].replaceAll('/','-'));
 } else for(const [,part] of raw.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)){
   const tag=k=>part.match(new RegExp('<'+k+'[^>]*>([\\s\\S]*?)</'+k+'>','i'))?.[1]||'';
   const t=Date.parse(tag("pubDate"));
   if(Number.isFinite(t))add(tag("link"),tag("title"),day(t),tag("content:encoded")||tag("description"));
 }
 return items;
}
async function pool(entries,n,fn){
 const result=[];
 async function runner(){while(entries.length){const v=entries.shift();try{result.push(await fn(v))}catch(e){console.log('Source unavailable',v.url||v[1],e.message)}}}
 await Promise.all(Array.from({length:n},runner));
 return result;
}
export async function collect(date,used=[]){
 const {start,end}=windowFor(date);
 const news=(await pool([...feeds],4,async ([p,u])=>parse(p,u,await read(u)))).flat();
 const unique=new Map();
 for(const x of news.filter(x=>x.date>=start&&x.date<=end&&!used.includes(x.url)).sort((a,b)=>b.score-a.score||b.date.localeCompare(a.date)))unique.set(x.url,x);
 const list=[];
 for(const p of new Set(feeds.map(x=>x[0])))list.push(...[...unique.values()].filter(x=>x.publisher===p).slice(0,p.startsWith("State")?7:4));
 const sources=await pool(list,5,async item=>{
  const raw=await read(item.url);
  const html=(raw.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1]||raw).replace(/<(script|style|footer|nav|header)\b[^>]*>[\s\S]*?<\/\1>/gi," ");
  const paragraphs=[...html.matchAll(/<(p|tr)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(m=>clean(m[2])).filter(s=>s.length>=35&&!/cookies|subscribe|advertisement|all rights reserved|privacy policy|sign up/i.test(s));
  let text=paragraphs.join(" ");
  if(text.length<320&&item.excerpt.length>text.length)text=item.excerpt;
  if(text.length<280||/just a moment|checking your browser|access denied/i.test(text.slice(0,300)))throw Error("No article text");
  const {excerpt,score,...source}=item;
  return {...source,text:text.slice(0,4200)};
 });
 return sources.sort((a,b)=>b.date.localeCompare(a.date)||a.url.localeCompare(b.url)).map((s,i)=>({...s,id:i+1}));
}
