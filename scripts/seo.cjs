/* Static SEO for the bilingual portfolio. No dependency, network or tracking changes.
 * Run from the repository root: node scripts/seo.cjs
 * Validation only: node scripts/seo.cjs --check
 */
"use strict";
const { applyThemeAssets } = require("./theme-assets.cjs");

const SITE = "https://philippeszelag.fr/";
const AUTHOR = SITE + "#philippe-szelag";
const WEBSITE = SITE + "#website";
const PORTRAIT = SITE + "img/philippe-portrait-2026.webp";
const LINKEDIN = "https://www.linkedin.com/in/philippe-szelag-91a8701a2/";
const PROJECTS = [
  "football_live_article_intro", "football_live_rs", "invention_mag",
  "invention_mag_esport", "invention_mag_gaudi_color", "invention_mag_internet_schema",
  "invention_mag_microsoft", "invention_mag_vendee_globe_map",
  "invention_mag_vendee_globe_schema", "vendee_globe"
];
const PAIRS = [
  ["index.html", "en.html"], ["media-lab.html", "media-lab-en.html"],
  ["media-academy.html","media-academy-en.html"], ["benchmarks.html","benchmarks-en.html"],
  ["media-planner.html","media-planner-en.html"], ["funnel.html","funnel-en.html"],
  ["campaign-simulator.html", "campaign-simulator-en.html"],
  ["campaign-monitor.html", "campaign-monitor-en.html"], ["insights.html", "insights-en.html"],
  ["parcours.html", "career.html"], ["cv.html", "resume.html"],
  ["portfolio-item.html", "portfolio-en.html"], ["confidentialite.html", "privacy-en.html"],
  ...PROJECTS.map(name => ["portfolio-item_" + name + ".html", "portfolio-item_" + name + "-en.html"])
];
const LAB_TOOLS = [
  "planning", "reach", "pacing", "conversion", "overlap", "kpi",
  "brand-lift", "conversion-lift", "significance"
];
const PROFILE = new Set(["index.html","en.html","parcours.html","career.html","cv.html","resume.html"]);
const LAB = new Set(["media-lab.html","media-lab-en.html"]);
const SIM = new Set(["campaign-simulator.html","campaign-simulator-en.html"]);
const ACADEMY = new Set(["media-academy.html","media-academy-en.html"]);
const FUNNEL = new Set(["funnel.html","funnel-en.html"]);
const BENCH = new Set(["benchmarks.html","benchmarks-en.html"]);
const PLANNER = new Set(["media-planner.html","media-planner-en.html"]);
const MONITOR = new Set(["campaign-monitor.html","campaign-monitor-en.html"]);
const COLLECTIONS = new Set(["portfolio-item.html","portfolio-en.html","portfolio-item_football_live_articles.html","insights.html","insights-en.html",...LAB]);
const BEGIN = "<!-- PS SEO: BEGIN -->";
const END = "<!-- PS SEO: END -->";
const MANAGED_META = new Set(["og:type","og:title","og:description","og:url","og:site_name","og:locale","og:locale:alternate","og:image","og:image:alt","article:published_time","article:author","twitter:card","twitter:title","twitter:description","twitter:image","twitter:image:alt"]);

function canonical(path) {
  if (!/^[a-z0-9_-]+\.html$/i.test(path)) throw Error("Unexpected HTML path: " + path);
  return path === "index.html" ? SITE : SITE + path;
}
function pairFor(path) { return PAIRS.find(p => p.includes(path)); }
function decode(s) {
  return String(s ?? "").replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (whole,d,h,n) => {
    if (d || h) {
      const value = parseInt(d || h, d ? 10 : 16);
      return value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff) ? String.fromCodePoint(value) : whole;
    }
    return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",rsquo:"’",lsquo:"‘",ndash:"–",mdash:"—"})[n.toLowerCase()] ?? whole;
  });
}
function esc(s) { return String(s ?? "").replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("'","&#39;"); }
function plain(s) { return decode(String(s ?? "").replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim(); }
function attrs(tag) {
  const values = {};
  for (const m of tag.matchAll(/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+))/g)) values[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4]);
  return values;
}
function getHead(html) {
  const m = /<head\b[^>]*>[\s\S]*?<\/head\s*>/i.exec(html);
  if (!m) throw Error("Missing HTML head");
  return m[0];
}
function metas(head) { return [...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0])); }
function links(head) { return [...head.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0])); }
function meta(head,key) { return metas(head).find(m => (m.property || m.name || "").toLowerCase() === key)?.content || ""; }
function langOf(html,path) {
  const value = attrs(html.match(/<html\b[^>]*>/i)?.[0] || "").lang || "";
  const lang = value.toLowerCase().split("-")[0];
  if (!["fr","en"].includes(lang)) throw Error("Unsupported or missing lang: " + path);
  const pair = pairFor(path);
  if (pair && lang !== (pair[0]===path ? "fr" : "en")) throw Error("Unexpected language: " + path);
  return lang;
}
function alternates(path) {
  const p = pairFor(path);
  return p ? [["fr",canonical(p[0])],["en",canonical(p[1])],["x-default",canonical(p[0])]] : [];
}
function isArticle(path) { return /^portfolio-item_football_live_\d{2}\.html$/.test(path); }
function isProject(path) { return PROJECTS.some(n => path==="portfolio-item_"+n+".html" || path==="portfolio-item_"+n+"-en.html"); }
function titleOf(head) {
  const matches = [...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi)];
  if (matches.length!==1 || !plain(matches[0][1])) throw Error("Expected one non-empty title");
  return plain(matches[0][1]);
}
function descriptionOf(head) {
  const matches = metas(head).filter(m=>(m.name||"").toLowerCase()==="description");
  if (matches.length!==1 || !matches[0].content?.trim()) throw Error("Expected one non-empty meta description");
  return matches[0].content.trim();
}
function noindex(html) {
  return metas(getHead(html)).some(m=>["robots","googlebot"].includes((m.name||"").toLowerCase()) && /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(m.content||""));
}
function localTarget(href,current) {
  let s = String(href || "").trim();
  if (!s || s === "#") return null;
  if (s.startsWith(SITE)) s=s.slice(SITE.length);
  else if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(s)) return null;
  if (s.startsWith("#")) return {path:current,fragment:s.slice(1)};
  const [beforeHash,fragment=""] = s.split("#",2);
  const clean=beforeHash.split("?")[0].replace(/^\.?\//,"");
  if (!clean) return {path:"index.html",fragment};
  if (!/^[a-z0-9_-]+\.html$/i.test(clean)) return null;
  return {path:clean,fragment};
}
function breadCrumbs(html,path) {
  const nav = [...html.matchAll(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi)].find(m=>/\bproject-breadcrumb\b/.test(attrs(m[0].match(/<nav\b[^>]*>/i)[0]).class||""));
  if(!nav) return null;
  const items=[];
  for(const a of nav[0].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const target=localTarget(attrs(a[1]).href,path);
    if(!target) continue;
    const label=plain(a[2]);
    if(label)items.push({"@type":"ListItem",position:items.length+1,name:label,item:canonical(target.path)});
  }
  const current=[...nav[0].matchAll(/<span\b([^>]*)>([\s\S]*?)<\/span>/gi)].find(m=>attrs(m[1])["aria-current"]==="page");
  const label=current?plain(current[2]):"";
  if(label)items.push({"@type":"ListItem",position:items.length+1,name:label,item:canonical(path)});
  return items.length>=2?{"@type":"BreadcrumbList","@id":canonical(path)+"#breadcrumbs",itemListElement:items}:null;
}
function articleRecord(html,path,records) {
  const record=records?.find(a=>a.path===path);
  if(!record || !/^\d{4}-\d{2}-\d{2}$/.test(record.date) || !record.title || !/^https:\/\//.test(record.source||"")) throw Error("Missing archive metadata: "+path);
  const heading=plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
  if(heading!==plain(record.title))throw Error("Archive title does not match: "+path);
  if(![...html.matchAll(/<time\b[^>]*>/gi)].some(m=>attrs(m[0]).datetime===record.date))throw Error("Archive date does not match: "+path);
  return record;
}
function toolList(html,path,lang) {
  const url=canonical(path);
  const items=LAB_TOOLS.map((id,i)=>{
    const re=new RegExp('<section\\b[^>]*\\bid=["\']'+id+'["\'][^>]*>[\\s\\S]*?<h2\\b[^>]*>([\\s\\S]*?)<\\/h2>',"i");
    const heading=plain(html.match(re)?.[1]);
    if(!heading)throw Error("Missing Media Lab tool heading: "+path+"#"+id);
    return {"@type":"ListItem",position:i+1,item:{"@type":"WebApplication","@id":url+"#"+id,name:heading,url:url+"#"+id,inLanguage:lang,isAccessibleForFree:true,applicationCategory:"BusinessApplication",creator:{"@id":AUTHOR}}};
  });
  const course=canonical(lang==="en"?"media-academy-en.html":"media-academy.html");
  const bench=canonical(lang==="en"?"benchmarks-en.html":"benchmarks.html");
  items.push({"@type":"ListItem",position:items.length+1,item:{"@id":course+"#course","@type":"LearningResource",name:"PS Media Academy",url:course,inLanguage:lang,isAccessibleForFree:true,creator:{"@id":AUTHOR}}});
  items.push({"@type":"ListItem",position:items.length+1,item:{"@id":bench+"#application","@type":"WebApplication",name:"PS Benchmarks",url:bench,inLanguage:lang,isAccessibleForFree:true,applicationCategory:"BusinessApplication",creator:{"@id":AUTHOR}}});
  const funnel=canonical(lang==="en"?"funnel-en.html":"funnel.html");
  items.push({"@type":"ListItem",position:items.length+1,item:{"@id":funnel+"#application","@type":"WebApplication",name:"Funnel Explorer",url:funnel,inLanguage:lang,isAccessibleForFree:true,applicationCategory:"BusinessApplication",creator:{"@id":AUTHOR}}});
  const planner=canonical(lang==="en"?"media-planner-en.html":"media-planner.html");
  items.push({"@type":"ListItem",position:items.length+1,item:{"@id":planner+"#application","@type":"WebApplication",name:"PS Media Planner",url:planner,inLanguage:lang,isAccessibleForFree:true,applicationCategory:"BusinessApplication",creator:{"@id":AUTHOR}}});
  const monitor=lang==="en"?"campaign-monitor-en.html":"campaign-monitor.html";
  items.push({"@type":"ListItem",position:items.length+1,item:{"@id":canonical(monitor)+"#application","@type":"WebApplication",name:"Campaign Performance Monitor",url:canonical(monitor),inLanguage:lang,isAccessibleForFree:true,applicationCategory:"BusinessApplication",creator:{"@id":AUTHOR}}});
  const game=canonical(lang==="en"?"campaign-simulator-en.html":"campaign-simulator.html");
  items.push({"@type":"ListItem",position:items.length+1,item:{"@id":game+"#application","@type":"WebApplication",name:"Campaign Simulator",url:game,inLanguage:lang,isAccessibleForFree:true,applicationCategory:"GameApplication",creator:{"@id":AUTHOR}}});
  const pitch=canonical("pitch-shift.html");
  items.push({"@type":"ListItem",position:items.length+1,item:{"@id":pitch+"#application","@type":"WebApplication",name:"Pitch Shift",url:pitch,inLanguage:"fr",isAccessibleForFree:true,applicationCategory:"GameApplication",creator:{"@id":AUTHOR}}});
  return {"@type":"ItemList","@id":url+"#tools",numberOfItems:items.length,itemListElement:items};
}
function graphFor(html,path,info,records) {
  const {lang,title,description,image}=info,url=canonical(path);
  const person={"@type":"Person","@id":AUTHOR,name:"Philippe Szelag",url:SITE,image:PORTRAIT,sameAs:[LINKEDIN]};
  if(PROFILE.has(path)) {
    person.jobTitle=lang==="en"?"Senior Paid Social Consultant":"Consultant senior Paid Social";
    if(html.includes("WPP Media"))person.worksFor={"@type":"Organization",name:"WPP Media"};
  }
  const website={"@type":"WebSite","@id":WEBSITE,url:SITE,name:"Philippe Szelag",inLanguage:["fr","en"],publisher:{"@id":AUTHOR}};
  const page={"@type":PROFILE.has(path)?"ProfilePage":COLLECTIONS.has(path)?"CollectionPage":"WebPage","@id":url+"#webpage",url,name:title,description,inLanguage:lang,isPartOf:{"@id":WEBSITE}};
  const entities=[person,website,page];
  if(PROFILE.has(path))page.mainEntity={"@id":AUTHOR};
  if(SIM.has(path)){
    const app={"@type":"WebApplication","@id":url+"#application",name:"Campaign Simulator",url,description,image,inLanguage:lang,isAccessibleForFree:true,applicationCategory:"GameApplication",browserRequirements:"Requires JavaScript",creator:{"@id":AUTHOR}};
    entities.push(app);page.mainEntity={"@id":app["@id"]};
  }
  if(path==="portfolio-item.html"||path==="portfolio-en.html"){
    const items=require("../data/studio.json").map((project,i)=>{
      const work=project[lang];
      return {"@type":"ListItem",position:i+1,name:work.title,url:canonical(work.href)};
    });
    const list={"@type":"ItemList","@id":url+"#galerie",numberOfItems:items.length,itemListElement:items};
    entities.push(list);page.mainEntity={"@id":list["@id"]};
  }
  if(ACADEMY.has(path)){
    const lessons=require("../data/academy.cjs")(lang==="en");
    const hasPart=lessons.map(({id,title})=>({"@type":"LearningResource",url:url+"#"+id,name:title,inLanguage:lang,learningResourceType:lang==="en"?"Interactive lesson":"Leçon interactive"}));
    const course={"@type":"LearningResource","@id":url+"#course",name:"PS Media Academy",url,description,inLanguage:lang,isAccessibleForFree:true,hasPart,creator:{"@id":AUTHOR}};
    entities.push(course);page.mainEntity={"@id":course["@id"]};
  }
  if(FUNNEL.has(path)||MONITOR.has(path)||PLANNER.has(path)||BENCH.has(path)){
    const app={"@type":"WebApplication","@id":url+"#application",name:FUNNEL.has(path)?"Funnel Explorer":BENCH.has(path)?"PS Benchmarks":PLANNER.has(path)?"PS Media Planner":"Campaign Performance Monitor",url,description,inLanguage:lang,isAccessibleForFree:true,applicationCategory:"BusinessApplication",browserRequirements:"Requires JavaScript",creator:{"@id":AUTHOR}};
    entities.push(app);page.mainEntity={"@id":app["@id"]};
  }
  if(LAB.has(path)){
    const list=toolList(html,path,lang);entities.push(list);page.mainEntity={"@id":list["@id"]};
  }
  if(isArticle(path)){
    const record=articleRecord(html,path,records);
    const article={"@type":"Article","@id":url+"#article",headline:record.title,description,url,inLanguage:lang,datePublished:record.date,author:{"@id":AUTHOR},mainEntityOfPage:{"@id":page["@id"]},isBasedOn:record.source};
    if(record.archive && html.includes(record.archive))article.citation=record.archive;
    entities.push(article);page.mainEntity={"@id":article["@id"]};
  }else if(isProject(path)){
    const work={"@type":"CreativeWork","@id":url+"#work",name:title.replace(/\s*\|\s*Philippe Szelag\s*$/i,""),description,url,inLanguage:lang,creator:{"@id":AUTHOR},mainEntityOfPage:{"@id":page["@id"]}};
    if(image!==PORTRAIT && html.includes(image.slice(SITE.length)))work.image=image;
    entities.push(work);page.mainEntity={"@id":work["@id"]};
  }
  const crumb=breadCrumbs(html,path);
  if(crumb){entities.push(crumb);page.breadcrumb={"@id":crumb["@id"]};}
  return {"@context":"https://schema.org","@graph":entities};
}
function applySeo(html,path,records=[]) {
  html=applyThemeAssets(html);
  const original=getHead(html),lang=langOf(html,path),en=lang==="en",url=canonical(path),title=titleOf(original),description=descriptionOf(original);
  const oldImage=meta(original,"og:image");
  const image=oldImage.startsWith(SITE+"img/")?oldImage:PORTRAIT;
  const imageAlt=image===PORTRAIT?(en?"Portrait of Philippe Szelag":"Portrait de Philippe Szelag"):(meta(original,"og:image:alt")||title.replace(/\s*\|\s*Philippe Szelag\s*$/i,""));
  const info={lang,title,description,image};
  const graph=graphFor(html,path,info,records);
  const fields=[
    ["og:type",isArticle(path)?"article":PROFILE.has(path)?"profile":"website"],
    ["og:title",title],["og:description",description],["og:url",url],["og:site_name","Philippe Szelag"],
    ["og:locale",en?"en_GB":"fr_FR"],...(pairFor(path)?[["og:locale:alternate",en?"fr_FR":"en_GB"]]:[]),
    ["og:image",image],["og:image:alt",imageAlt],
    ...(isArticle(path)?[["article:published_time",articleRecord(html,path,records).date],["article:author",SITE]]:[]),
    ["twitter:card","summary_large_image"],["twitter:title",title],["twitter:description",description],["twitter:image",image],["twitter:image:alt",imageAlt]
  ];
  let head=original.replace(/\n?[ \t]*<!-- PS SEO: BEGIN -->[\s\S]*?<!-- PS SEO: END -->[ \t]*\r?\n?/g,"");
  head=head.replace(/<link\b[^>]*>/gi,tag=>{const a=attrs(tag),rel=(a.rel||"").toLowerCase();return rel==="canonical"||(rel==="alternate"&&a.hreflang)?"":tag;});
  head=head.replace(/<meta\b[^>]*>/gi,tag=>MANAGED_META.has((attrs(tag).property||attrs(tag).name||"").toLowerCase())?"":tag);
  if(/<script\b[^>]*type=["']application\/ld\+json["']/i.test(head))throw Error("Unmanaged JSON-LD already present: "+path);
  const json=JSON.stringify(graph,null,2).replace(/</g,"\\u003c").replace(/>/g,"\\u003e");
  const block=[BEGIN,'<link rel="canonical" href="'+esc(url)+'">',...alternates(path).map(([l,u])=>'<link rel="alternate" hreflang="'+l+'" href="'+esc(u)+'">'),...fields.map(([k,v])=>'<meta '+(k.startsWith("twitter:")?"name":"property")+'="'+k+'" content="'+esc(v)+'">'),'<script type="application/ld+json" id="ps-structured-data">',json,'</script>',END].join("\n");
  head=head.replace(/\s*<\/head\s*>$/i,"\n"+block+"\n</head>");
  return html.replace(original,()=>head);
}
function xmlSitemap(paths) {
  const unique=[...new Set(paths)];
  unique.sort((a,b)=>a==="index.html"?-1:b==="index.html"?1:a.localeCompare(b,"en"));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+unique.map(p=>"  <url><loc>"+esc(canonical(p))+"</loc></url>").join("\n")+"\n</urlset>\n";
}
const ROBOTS="User-agent: *\nDisallow:\n\nSitemap: "+SITE+"sitemap.xml\n";
function audit(pages,records,sitemap) {
  const paths=Object.keys(pages),titles=new Set(),descriptions=new Set(),urls=new Set(),warnings=[],errors=[],edges={};
  let checkCount=0;
  function check(condition,message){checkCount++;if(!condition)errors.push(message);}
  for(const p of PAIRS)check(p.every(path=>Object.hasOwn(pages,path)),"Missing language pair: "+p.join(" / "));
  for(const record of records)check(Object.hasOwn(pages,record.path),"Missing archive "+record.path);
  for(const [path,html] of Object.entries(pages)){
    const head=getHead(html),title=titleOf(head),desc=descriptionOf(head),url=canonical(path),lang=langOf(html,path),canonicalLinks=links(head).filter(l=>l.rel==="canonical");
    check(canonicalLinks.length===1&&canonicalLinks[0].href===url,"Canonical: "+path);
    check(!titles.has(title),"Duplicate title: "+path);titles.add(title);
    if(descriptions.has(desc))warnings.push("Repeated description: "+path);descriptions.add(desc);
    check(!urls.has(url),"Duplicate canonical URL: "+path);urls.add(url);
    const alt=links(head).filter(l=>l.rel==="alternate"&&l.hreflang).map(l=>[l.hreflang,l.href]);
    check(JSON.stringify(alt)===JSON.stringify(alternates(path)),"Incorrect hreflang: "+path);
    check(meta(head,"og:url")===url&&meta(head,"og:title")===title&&meta(head,"og:description")===desc&&!!meta(head,"og:image")&&meta(head,"twitter:card")==="summary_large_image","Incomplete social metadata: "+path);
    const m=head.match(/<script type="application\/ld\+json" id="ps-structured-data">([\s\S]*?)<\/script>/);
    check(!!m,"Missing structured data: "+path);
    if(m){
      const graph=JSON.parse(m[1])["@graph"];
      const page=graph.find(n=>n["@id"]===url+"#webpage");
      check(page?.url===url&&page.inLanguage===lang&&page.name===title,"Incorrect WebPage: "+path);
      check(graph.some(n=>n["@id"]===AUTHOR&&n["@type"]==="Person"&&n.name==="Philippe Szelag"),"Missing identity: "+path);
      if(isArticle(path)){const record=articleRecord(html,path,records),article=graph.find(n=>n["@type"]==="Article");check(article?.headline===record.title&&article.datePublished===record.date&&article.isBasedOn===record.source,"Incorrect archive metadata: "+path);}
      if(SIM.has(path))check(graph.some(n=>n.applicationCategory==="GameApplication"&&n.url===url),"Missing simulator: "+path);
      if(ACADEMY.has(path))check(graph.some(n=>n.name==="PS Media Academy"&&n.hasPart?.length===7&&n.hasPart.every(x=>html.includes('id="'+x.url.split("#")[1]+'"'))),"Missing lessons: "+path);
      if(FUNNEL.has(path))check(graph.some(n=>n.name==="Funnel Explorer"&&n["@type"]==="WebApplication"&&n.url===url),"Missing funnel: "+path);
      if(BENCH.has(path))check(graph.some(n=>n.name==="PS Benchmarks"&&n["@type"]==="WebApplication"&&n.url===url),"Missing benchmarks: "+path);
      if(PLANNER.has(path))check(graph.some(n=>n.name==="PS Media Planner"&&n["@type"]==="WebApplication"&&n.url===url),"Missing planner: "+path);
      if(MONITOR.has(path))check(graph.some(n=>n["@type"]==="WebApplication"&&n.isAccessibleForFree),"Missing WebApplication: "+path);
      if(LAB.has(path))check(graph.find(n=>n["@type"]==="ItemList")?.itemListElement.length===LAB_TOOLS.length+7,"Missing Media Lab tools: "+path);
      const crumbs=graph.find(n=>n["@type"]==="BreadcrumbList");
      if(crumbs)check(crumbs.itemListElement.every((x,i)=>x.position===i+1&&x.item.startsWith(SITE)),"Breadcrumb: "+path);
    }
    check(applySeo(html,path,records)===html,"SEO must be idempotent: "+path);
    edges[path]=new Set();
    const body=html.slice(html.indexOf("</head>")+7);
    for(const a of body.matchAll(/<a\b[^>]*>/gi)){
      const href=attrs(a[0]).href,target=localTarget(href,path);
      if(!target)continue;
      if(!Object.hasOwn(pages,target.path)){warnings.push("Missing linked HTML: "+path+" -> "+href);continue;}
      edges[path].add(target.path);
      if(target.fragment){
        let fragment=target.fragment;
        try{fragment=decodeURIComponent(fragment);}catch(_){}
        const anchors=[...pages[target.path].matchAll(/<(?:[a-z][\w:-]*)\b[^>]*>/gi)].map(t=>attrs(t[0]));
        if(!anchors.some(a=>a.id===fragment||a.name===fragment))warnings.push("Missing linked anchor: "+path+" -> "+href);
      }
    }
  }
  const seen=new Set(),queue=["index.html"];
  while(queue.length){const p=queue.pop();if(seen.has(p))continue;seen.add(p);for(const q of edges[p]||[])if(!seen.has(q))queue.push(q);}
  for(const p of paths.filter(p=>!noindex(pages[p])))check(seen.has(p),"Unreachable indexable page: "+p);
  const expected=xmlSitemap(paths.filter(p=>!noindex(pages[p])));
  check(sitemap===expected,"Sitemap differs from indexable canonical URLs");
  return {pages:paths.length,languagePairs:PAIRS.length,articles:paths.filter(isArticle).length,indexable:paths.filter(p=>!noindex(pages[p])).length,reachable:seen.size,checks:checkCount,warnings:[...new Set(warnings)],errors};
}
module.exports={applySeo,xmlSitemap,ROBOTS,canonical,audit,noindex,PAIRS};
if(require.main===module){
  const fs=require("node:fs");
  const paths=fs.readdirSync(".").filter(p=>/^[a-z0-9_-]+\.html$/i.test(p)).sort();
  const records=JSON.parse(fs.readFileSync("data/football-live-index.json","utf8"));
  const checkOnly=process.argv.includes("--check");
  const pages=Object.fromEntries(paths.map(p=>[p,fs.readFileSync(p,"utf8")]));
  const updated=Object.fromEntries(paths.map(p=>[p,applySeo(pages[p],p,records)]));
  const sitemap=xmlSitemap(paths.filter(p=>!noindex(updated[p])));
  const report=audit(checkOnly?pages:updated,records,checkOnly?fs.readFileSync("sitemap.xml","utf8"):sitemap);
  if(checkOnly){
    if(fs.readFileSync("robots.txt","utf8")!==ROBOTS)report.errors.push("Unexpected robots.txt");
  }else if(!report.errors.length){
    for(const p of paths)if(updated[p]!==pages[p])fs.writeFileSync(p,updated[p]);
    fs.writeFileSync("sitemap.xml",sitemap);
    fs.writeFileSync("robots.txt",ROBOTS);
  }
  console.log(JSON.stringify(report,null,2));
  if(report.errors.length)process.exitCode=1;
}
