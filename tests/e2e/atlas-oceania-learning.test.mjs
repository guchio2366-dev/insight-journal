import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build,stop} from 'esbuild';
import {Window} from 'happy-dom';

const result=await build({entryPoints:[fileURLToPath(new URL('../../src/scripts/atlas-oceania-learning.ts',import.meta.url))],bundle:true,write:false,format:'iife',globalName:'OceaniaClient',platform:'browser',logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify('/insight-journal')}});
after(()=>stop());
const site='https://example.test/insight-journal/atlas/oceania/';
function page(field,query=''){
 const win=new Window({url:site+field+'/'+query,settings:{enableJavaScriptEvaluation:true,disableCSSFileLoading:true,disableJavaScriptFileLoading:true,suppressInsecureJavaScriptEnvironmentWarning:true}});
 win.document.write(readFileSync(new URL(`../../dist/atlas/oceania/${field}/index.html`,import.meta.url),'utf8'));
 win.ResizeObserver=class{observe(){} disconnect(){}};
 win.eval(result.outputFiles[0].text+';OceaniaClient.initOceaniaLearningAtlas(document.querySelector("[data-oceania-learning]"));');
 return {win,root:win.document.querySelector('[data-oceania-learning]')};
}
test('all four built Oceania pages expose real initial distributions, complete legends, messages and working entries',()=>{
 const expected={nature:18,agriculture:5,industry:8,population:10};
 const sitemap=readFileSync(new URL('../../dist/sitemap.xml',import.meta.url),'utf8');
 for(const [field,count] of Object.entries(expected)){
  const {win,root}=page(field);
  assert.ok(root.querySelector('[data-primary-map] svg'),field);
  assert.equal(root.querySelectorAll('[data-place] option').length,26,field);
  assert.equal(root.querySelector('[data-primary-legend]').children.length,count,field);
  assert.ok(root.querySelector('[data-takeaway]').textContent.length>15,field);
  assert.ok(root.querySelector('[data-primary-period]').textContent.includes(field==='industry'?'2025':'2020'),field);
  assert.ok(root.querySelector('[data-primary-unit]').textContent.length>0,field);
  assert.equal(root.querySelector('.oceania-learning-sources').open,false,field);
  assert.equal(root.querySelectorAll('[data-field-link]').length,4,field);
  assert.ok(sitemap.includes(`/atlas/oceania/${field}/`),field);
  win.happyDOM.abort();
 }
});
test('Oceania industry selects separate sectors with external product controls and fixed non-interactive captions',()=>{
 const {win,root}=page('industry');try{
  assert.equal(new URL(win.location.href).searchParams.get('sector'),'resources');
  for(const sector of ['resources','manufacturing','services']){
   root.querySelector(`[data-industry-sector=${sector}]`).click();
   const map=root.querySelector('[data-primary-map]');
   assert([...map.querySelectorAll('[data-catalog-sector]')].every(n=>n.dataset.catalogSector===sector));
   assert.equal(map.querySelectorAll('[data-oceania-mine-tags]').length,sector==='resources'?347:0);
   assert.equal(map.querySelectorAll('[data-oceania-product-label][role=button],[data-oceania-product-label] rect').length,0);
   const select=root.querySelector('[data-oceania-product]'),options=[...select.options].map(n=>n.value).filter(v=>v!=='all');
   assert.equal(options.length,{resources:10,manufacturing:6,services:2}[sector]);
   const labels=()=>[...root.querySelectorAll('[data-primary-map] [data-label-box]')].map(n=>[n.dataset.captionKey,n.dataset.labelBox]);
   const fixed=labels();
   for(const id of options){select.value=id;select.dispatchEvent(new win.Event('change'));assert.deepEqual(labels(),fixed);assert.equal(new URL(win.location.href).searchParams.get('sector'),sector);}
   root.querySelector('[data-oceania-product-only]').click();for(const [key,box]of labels())assert.equal(new Map(fixed).get(key),box);
   root.querySelector('[data-oceania-product-clear]').click();assert.deepEqual(labels(),fixed);assert.equal(new URL(win.location.href).searchParams.get('sector'),sector);
   root.querySelector(`[data-industry-sector=${sector}]`).click();assert.equal(new URL(win.location.href).searchParams.get('sector'),sector);
  }
 }finally{win.happyDOM.abort();}
});
test('Oceania export reading keeps the Australian production denominator separate from the 2020 map',()=>{
 const {win,root}=page('agriculture');
 try{
  const panel=root.querySelector('[data-export-reading]');
  assert.ok(panel);
  assert.deepEqual([...panel.querySelectorAll('li strong')].map(el=>el.textContent),['85％','82％','77％','75％']);
  assert.match(panel.textContent,/2022–23～2024–25年の3年平均・数量ベース/);
  assert.match(panel.textContent,/2020年の収穫面積・家畜密度/);
  assert.match(panel.textContent,/カノーラの位置は地図に未収録/);
  assert.ok(panel.querySelector('a[href="https://www.agriculture.gov.au/abares/products/insights/snapshot-of-australian-agriculture"]'));
  const place=root.querySelector('[data-place]');place.value='NZL';place.dispatchEvent(new win.Event('change'));
  assert.match(root.querySelector('[data-geography-reading]').textContent,/乳牛と肉牛、羊毛と食肉/);
  assert.equal(panel.querySelectorAll('li').length,4,'NZ selection does not create country statistics');
 }finally{win.happyDOM.abort();}
});
test('Oceania farming group switches preserve the map and river names select sourced reading',()=>{
 const farming=page('agriculture');
 try{
  const crop=farming.root.querySelector('[data-farming-group=crop]');
  const livestock=farming.root.querySelector('[data-farming-group=livestock]');
  crop.click();assert.equal(crop.getAttribute('aria-pressed'),'false');assert.ok(farming.root.classList.contains('farming-crop-hidden'));
  livestock.click();assert.equal(livestock.getAttribute('aria-pressed'),'false');assert.ok(farming.root.classList.contains('farming-livestock-hidden'));
  crop.click();assert.equal(crop.getAttribute('aria-pressed'),'true');
  assert.ok(farming.root.querySelector('[data-primary-map] [data-farming-product=wheat]'));
 }finally{farming.win.happyDOM.abort();}
 const nature=page('nature','?layer=rivers');
 try{
  const river=nature.root.querySelector('[data-primary-map] [data-river-name=Murray]');
  assert.ok(river);river.dispatchEvent(new nature.win.MouseEvent('click',{bubbles:true}));
  assert.equal(nature.root.querySelector('[data-theme-title]').textContent,'マレー川');
  assert.match(nature.root.querySelector('[data-takeaway]').textContent,/流向・河口・流域境界/);
  assert.equal(nature.root.querySelector('[data-primary-map] [data-river-label=Murray]').getAttribute('aria-pressed'),'true');
 }finally{nature.win.happyDOM.abort();}
});
test('built PNG comparison preserves the original climate, crop choice, country, all legends and named return',()=>{
 const {win,root}=page('nature','?place=PNG&scope=country&theme=altitude&layer=climate&compare=coconut&view=comparison&keep=source#reference');
 assert.equal(root.querySelector('[data-comparison-view]').hidden,false);
 assert.ok(root.querySelector('[data-original-map] image').getAttribute('href').endsWith('/oceania-climate-v2/png.png'));
 assert.ok(root.querySelector('[data-comparison-map] [data-farming-mode="quantity"]').getAttribute('href').endsWith('/oceania-farming-overlay-v1/coconut-quantity.png'));
 assert.equal(root.querySelector('[data-original-map] svg').getAttribute('viewBox'),root.querySelector('[data-comparison-map] svg').getAttribute('viewBox'));
 assert.equal(root.querySelector('[data-original-legend]').children.length,7);
 assert.equal(root.querySelector('[data-comparison-legend]').children.length,6);
 assert.ok(root.querySelector('[data-return]').textContent.includes('パプアニューギニア'));
 root.querySelector('[data-return]').click();
 assert.equal(root.querySelector('[data-normal-view]').hidden,false);
 assert.equal(root.querySelector('[data-place]').value,'PNG');
 assert.equal(root.querySelector('[data-layer]').value,'climate');
 const url=new URL(win.location.href);assert.equal(url.searchParams.get('keep'),'source');assert.equal(url.hash,'#reference');
 for(const selector of ['[data-oceania-overview-link]','[data-oceania-base-link]','[data-field-link="agriculture"]'])assert.equal(new URL(root.querySelector(selector).href).searchParams.get('place'),'PNG');
 win.happyDOM.abort();
});
test('built Tarawa density compares source 1 km data with real climate classification and states its local scope',()=>{
 const {win,root}=page('population','?place=KIR&scope=country&layer=density&compare=climate&view=comparison');
 assert.ok(root.querySelector('[data-original-map] image').getAttribute('href').endsWith('/oceania-population-v2/tarawa.png'));
 assert.ok(root.querySelector('[data-comparison-map] image').getAttribute('href').endsWith('/oceania-climate-v2/kir-tarawa.png'));
 assert.ok(root.querySelector('[data-coverage]').textContent.includes('タラワ'));
 assert.ok(root.querySelector('[data-coverage]').textContent.includes('人口ゼロ'));
 assert.equal(root.querySelector('[data-original-map] svg').getAttribute('viewBox'),root.querySelector('[data-comparison-map] svg').getAttribute('viewBox'));
 assert.ok(root.querySelector('[data-original-map] .oceania-context-inset'));
 win.happyDOM.abort();
});

test('direct field routes start with the full regional frame and overview, including both industry point families',()=>{
 for(const field of ['nature','agriculture','industry','population']){
  const {win,root}=page(field);
  try{
   assert.equal(new URL(win.location.href).searchParams.get('scope'),'all');
   assert.equal(root.querySelector('[data-place]').value,'all');
   assert.ok(root.querySelector('[data-theme-title]').textContent.startsWith('オセアニアの'));
   assert.equal(root.querySelectorAll('[data-theme][aria-pressed="true"]').length,0);
   const map=root.querySelector('[data-primary-map] svg');
   if(field==='agriculture'){
    // Farming opens on Australia, New Zealand and Melanesia, where the saved products are.
    const [x,y,w,h]=map.getAttribute('viewBox').split(' ').map(Number);
    assert.ok(w<1100&&h<710,'Farming frame is closer than the whole Pacific');
    // Projected positions of Perth, Darwin, Hobart, Invercargill, Port Moresby, Honiara and Suva.
    for(const [px,py] of [[50,519],[179,342],[320,619],[500,651],[319,314],[428,314],[587,393]])assert.ok(px>=x&&px<=x+w&&py>=y&&py<=y+h,`farming frame keeps ${px},${py}`);
   }else assert.equal(map.getAttribute('viewBox'),'0 35 1100 710');
   assert.equal(map.querySelectorAll('.oceania-country').length,25,'All mapped country outlines remain in the full-region scene');
   if(field!=='agriculture')for(const code of ['MNP','PCN'])assert.ok(map.querySelector(`.oceania-country[data-map-place="${code}"]`),`${code} remains in the regional frame`);
   if(field==='industry'){
    assert.equal(root.querySelector('[data-layer]').value,'industry-all');
    assert.equal(root.querySelectorAll('[data-primary-map] circle[fill][stroke="#fff"]').length,347);
    assert.ok(root.querySelectorAll('[data-primary-map] path[fill][stroke="#fff"]').length>0);
    assert.match(root.querySelector('[data-coverage]').textContent,/生産量・埋蔵量を表しません/);
   }
  }finally{win.happyDOM.abort();}
 }
});

test('country selection preserves both crop and livestock comparison distributions, extent and URL on reload',()=>{
 const {win,root}=page('agriculture','?scope=all&layer=wheat&compare=cattle&view=comparison');
 try{
  const frame=root.querySelector('[data-original-map] svg').getAttribute('viewBox');
  const place=root.querySelector('[data-place]');place.value='PNG';place.dispatchEvent(new win.Event('change'));
  assert.equal(root.querySelector('[data-layer]').value,'wheat');
  assert.equal(root.querySelector('[data-compare-layer]').value,'cattle');
  for(const hook of ['original','comparison'])assert.equal(root.querySelector(`[data-${hook}-map] svg`).getAttribute('viewBox'),frame);
  assert.ok(root.querySelector('[data-original-map] [data-farming-mode="quantity"]').getAttribute('href').endsWith('/wheat-quantity.png'));
  assert.ok(root.querySelector('[data-comparison-map] [data-farming-mode="quantity"]').getAttribute('href').endsWith('/cattle-quantity.png'));
  assert.match(root.querySelector('[data-original-unit]').textContent,/ha/);
  assert.match(root.querySelector('[data-comparison-unit]').textContent,/頭/);
  const reloaded=page('agriculture',win.location.search);
  try{
   assert.equal(reloaded.root.querySelector('[data-place]').value,'PNG');
   assert.equal(reloaded.root.querySelector('[data-layer]').value,'wheat');
   assert.equal(reloaded.root.querySelector('[data-compare-layer]').value,'cattle');
   assert.equal(reloaded.root.querySelector('[data-original-map] svg').getAttribute('viewBox'),frame);
  }finally{reloaded.win.happyDOM.abort();}
 }finally{win.happyDOM.abort();}
});

test('changing the livestock layer updates its reading while keeping the chosen comparison and full extent',()=>{
 const {win,root}=page('agriculture','?scope=all&compare=climate');
 try{
  const frame=root.querySelector('[data-primary-map] svg').getAttribute('viewBox');
  const layer=root.querySelector('[data-layer]');layer.value='cattle';layer.dispatchEvent(new win.Event('change'));
  assert.equal(new URL(win.location.href).searchParams.get('theme'),'livestock');
  assert.equal(root.querySelector('[data-compare-layer]').value,'climate');
  assert.equal(root.querySelector('[data-primary-map] svg').getAttribute('viewBox'),frame);
  assert.match(root.querySelector('[data-primary-unit]').textContent,/頭/);
 }finally{win.happyDOM.abort();}
});
