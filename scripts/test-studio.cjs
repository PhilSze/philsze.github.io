'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const projects=require('../data/studio.json');
const read=path=>fs.readFileSync(path,'utf8');
assert.equal(new Set(projects.map(p=>p.id)).size,10);
for(const lang of ['fr','en']){
 const home=read(lang==='fr'?'index.html':'en.html');
 const file=lang==='fr'?'portfolio-item.html':'portfolio-en.html',page=read(file);
 assert.ok(home.includes('class="mode-switch"')&&home.includes('href="'+file+'"'));
 assert.equal(page.match(/class="plate-link"/g).length,projects.length);
 const graph=JSON.parse(page.match(/<script type="application\/ld\+json" id="ps-structured-data">([\s\S]*?)<\/script>/)[1])['@graph'];
 const list=graph.find(x=>x['@type']==='ItemList');
 assert.equal(list.numberOfItems,projects.length);
 for(const project of projects){
   const {href,alt,note}=project[lang];
   assert.ok(alt&&note&&page.includes('href="'+href+'"')&&fs.existsSync(href));
   assert.ok(fs.existsSync(project.image)&&page.includes('src="'+project.image+'"'));
   assert.ok(list.itemListElement.some(x=>x.url.endsWith('/'+href)));
   assert.ok(['illustration','design','writing'].includes(project.group));
 }
 for(const item of ['id="callback-form"','href="portfolio-item_football_live_articles.html"','js/feuillets.js','js/studio.js','id="galerie"','class="viewer"'])assert.ok(page.includes(item),item);
}
console.log('Studio OK · 2 languages · 10 original projects · metadata, assets and navigation verified');
