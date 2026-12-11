import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build,stop} from 'esbuild';
import {Window} from 'happy-dom';
async function bundled(relative){const result=await build({entryPoints:[fileURLToPath(new URL('../../'+relative,import.meta.url))],bundle:true,write:false,format:'esm',platform:'node',logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify('/insight-journal')}});return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));}
const api=await bundled('src/data/atlas/russia-learning.ts'),geo=await bundled('src/lib/atlas-russia-geometry.ts');
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
after(()=>stop());
test('Russia antimeridian positions join and original polygon edges do not cross the continent',()=>{
 const west=geo.projectRussia([179,66]),east=geo.projectRussia([-179,66]);assert.ok(east[0]>west[0]);assert.ok(east[0]-west[0]<15);assert.equal(east[1],west[1]);
 const shape=json('src/data/atlas/russia-countries.json').features.find(f=>f.properties.kind==='russia');
 const rings=geo.russiaRings(shape.geometry);assert.ok(rings.length>20);
 for(const ring of rings)for(let i=1;i<ring.length;i++){assert.ok(Math.abs(ring[i][0]-ring[i-1][0])<30,'no artificial date-line edge');assert.ok(ring[i][0]>=18&&ring[i][0]<=191);}
 assert.equal(geo.projectRussia([18,83])[0],0);assert.equal(geo.projectRussia([191,40])[0],1200);
});
test('unknown URL and prototype-like fields normalize to safe same-field maps',()=>{
 for(const field of Object.keys(api.russiaFields)){
  const state=api.createRussiaState('?place=RUS&theme=missing&layer=missing&scope=region&compare=missing&view=broken',field);
  assert.equal(state.place,'all');assert.equal(state.scope,'all');assert.equal(state.comparison,false);assert.equal(api.getRussiaLayer(state.layer).field,field);
 }
 for(const field of ['__proto__','constructor','missing'])assert.equal(api.createRussiaState('',field).field,'nature');
});
test('all three learning windows are finite and preserve a shared comparison frame',()=>{
 for(const place of ['west','siberia','far-east'])for(const field of Object.keys(api.russiaFields)){
  const state=api.createRussiaState('?place='+place+'&scope=region&view=comparison',field);const frame=api.russiaFrame(state);
  assert.equal(frame.length,4);assert.ok(frame.every(Number.isFinite));assert.ok(frame[2]>0&&frame[3]>0);
  const first=api.renderRussiaScene(api.getRussiaLayer(state.layer),state,'source'),second=api.renderRussiaScene(api.getRussiaLayer(state.compareLayer),state,'comparison');
  assert.equal(first.match(/viewBox="([^"]+)/)[1],second.match(/viewBox="([^"]+)/)[1]);
  assert.match(api.russiaCoverage(api.getRussiaLayer(state.layer),state),/行政境界ではありません/);
 }
});
test('industry and farming use source-backed labels; other fields retain geographic learning-region buttons',()=>{
 const window=new Window();
 for(const layer of api.russiaLayers){
  const state=api.createRussiaState('',layer.field);
  window.document.body.innerHTML=api.renderRussiaScene(layer,state,'primary');
  const svg=window.document.querySelector('svg');assert.equal(svg.getAttribute('role'),'group');
  const markers=[...svg.querySelectorAll('[data-region-marker]')];assert.equal(markers.length,layer.field==='agriculture'||layer.kind==='places'?0:3,layer.id);
  if(layer.kind==='places'){assert.equal(svg.querySelectorAll('[data-russia-industry-location]').length,10);continue;}
  if(layer.field==='agriculture'){assert.equal(svg.querySelectorAll('[data-farming-place]').length,4);continue;}
  for(const region of api.russiaRegions){
   const marker=markers.find(item=>item.dataset.mapPlace===region.code);assert.ok(marker,region.code);
   assert.equal(marker.getAttribute('role'),'button');assert.equal(marker.getAttribute('tabindex'),'0');
   assert.equal(marker.querySelector('text').textContent,region.name);
   assert.match(marker.getAttribute('aria-label'),/学習地域/);assert.equal(marker.getAttribute('aria-pressed'),'false');
   assert.equal(marker.closest('.russia-region-marker').querySelectorAll('path').length,1,'only a locator leader, not a new boundary polygon');
  }
  assert.match(window.document.body.textContent,/行政境界ではありません/);
  for(const region of api.russiaRegions){
   const selected={...state,place:region.code,scope:'region'};
   window.document.body.innerHTML=api.renderRussiaScene(layer,selected,'comparison');
   const shown=[...window.document.querySelectorAll('[data-region-marker]')];assert.equal(shown.length,1);
   assert.equal(shown[0].dataset.mapPlace,region.code);assert.equal(shown[0].getAttribute('aria-pressed'),'true');
  }
 }
 window.happyDOM.abort();
});
test('wheat/climate explanation names the visible region and does not equate missing cells with zero',()=>{
 for(const [place,visible,absent] of [['west','ロストフ','アムール'],['siberia','オムスク','ロストフ'],['far-east','アムール','ロストフ']]){
  const state=api.createRussiaState('?place='+place+'&scope=region&layer=wheat&compare=climate','agriculture');const reading=api.getRussiaComparisonReading(state);
  assert.ok(reading.message.includes(visible));assert.ok(!reading.message.includes(absent));assert.match(reading.message,/未収録は栽培ゼロを意味せず/);assert.ok(reading.sources.some(s=>s.url.includes('SWPENT')));
  const reverse=api.getRussiaComparisonReading({...state,layer:'climate',compareLayer:'wheat'});assert.ok(reverse.message.includes(visible));
 }
});
test('city country assignment and population footprint remain distinct from the boundary source',()=>{
 const data=json('public/assets/atlas/russia-population-v1/centres.json');assert.equal(data.centres.length,253);assert.equal(data.populationYear,2020);assert.equal(data.urbanBoundaryYear,2025);
 assert.ok(data.centres.every(c=>c.country==='RUS'&&c.sourceCountryGAD==='Russia'));
 assert.ok(!data.centres.some(c=>[3669,3856].includes(c.sourceId)));
 assert.match(api.getRussiaLayer('cities').coverage,/Ukraine/);assert.match(api.russiaBoundarySources[0].note,/クリミア/);
 const comparison=api.getRussiaComparisonReading(api.createRussiaState('?layer=cities&compare=density','population'));
 assert.match(comparison.message,/5km平均密度/);assert.match(comparison.message,/2025年固定/);
});
test('fixed displayed assets match the source manifests and keep missing/zero separate',()=>{
 for(const folder of ['russia-climate-v1','russia-crops-v1','russia-livestock-v1','russia-population-v1']){
  const manifest=json('public/assets/atlas/'+folder+'/manifest.json');
  for(const [name,details] of Object.entries(manifest.files)){const bytes=read('public/assets/atlas/'+folder+'/'+name);assert.equal(bytes.length,details.bytes,folder+'/'+name);assert.equal(createHash('sha256').update(bytes).digest('hex'),details.sha256);}
 }
 for(const id of ['wheat','cattle','density']){const legends=api.getRussiaLayer(id).legend;assert.ok(legends.some(l=>l.label==='0（有効値）'));assert.ok(legends.some(l=>l.label==='未収録・分類なし'));}
 const climate=json('public/assets/atlas/russia-climate-v1/manifest.json'),grid=gunzipSync(read('public/assets/atlas/russia-climate-v1/climate-grid.bin.gz'));assert.equal(grid.length,climate.width*climate.height);assert.ok(grid.includes(0));assert.ok(grid.includes(27));
});
test('cattle focus key uses the same quantity palette as the mapped cattle cells',()=>{
 const layer=api.getRussiaLayer('cattle');
 const key=api.renderRussiaFarmingKey(layer);
 const palette=json('public/assets/atlas/russia-livestock-v1/manifest.json').layers[0].colors;
 assert.match(key,/data-farming-key="cattle"/);
 assert.ok(key.includes('--mark:#'+palette.at(-1)));
 assert.match(key,/黄〜赤茶の数量色/);
 const overview=api.renderRussiaFarmingKey(api.getRussiaLayer('farming-all'));
 assert.match(overview,/russia-legend-mark circle" style="--mark:#376d91/);
});
test('Russia single-product URL keeps only the selected farming distribution',()=>{
 const state=api.createRussiaState('?layer=cattle&single=1','agriculture');
 assert.equal(state.single,true);
 const scene=api.renderRussiaScene(api.getRussiaLayer(state.layer),state);
 assert.match(scene,/data-farming-product="cattle" data-farming-mode="quantity"/);
 assert.doesNotMatch(scene,/data-farming-product="wheat"/);
 assert.equal(api.createRussiaState('?layer=farming-all&single=1','agriculture').single,false);
});
test('copyright attribution and original time periods are visible in the layers',()=>{
 const population=json('public/assets/atlas/russia-population-v1/manifest.json');for(const id of ['density','cities'])assert.ok(api.getRussiaLayer(id).sources.some(s=>s.url===population.referencePublicationDoi&&s.title===population.referencePublication));
 const wheat=api.getRussiaLayer('wheat');assert.equal(wheat.sources[0].note,json('public/assets/atlas/russia-crops-v1/attribution.json').requiredAdaptationText);assert.match(wheat.period,/2020/);assert.match(wheat.unit,/ha/);
 assert.match(api.getRussiaLayer('cattle').unit,/頭/);assert.match(api.getRussiaLayer('climate').period,/1991/);assert.equal(api.getRussiaLayer('climate').legend.length,18);
 assert.ok(api.russiaLayers.every(l=>l.period&&l.unit&&l.sources.length&&l.sources.every(s=>s.url.startsWith('https://'))));
});

test('theme descriptions and SVG names identify the displayed learning window',()=>{
 for(const [field,theme,expected,excluded] of [['agriculture','wheat-and-water',['小麦と生育期・出荷','欧州側・ウラル付近','シベリア'],['極東']],['industry','northern-resources',['北極圏','シベリア'],['欧州側・ウラル付近','極東']]]){
  const state=api.createRussiaState('?scope=theme&theme='+theme,field),reading=api.getRussiaComparisonReading(state),scene=api.renderRussiaScene(api.getRussiaLayer(state.layer),state),aria=scene.match(/aria-label="([^"]+)"/)[1];
  for(const name of expected){assert.ok(reading.message.includes(name));assert.ok(aria.includes(name));}
  for(const name of [...excluded,'ロシア全域']){assert.ok(!aria.includes(name));assert.ok(!api.russiaScopeName(state).includes(name));}
  const climateScene=api.renderRussiaScene(api.getRussiaLayer('climate'),state);for(const name of excluded)assert.ok(!climateScene.includes('>'+name+'</text>'));
  const all={...state,scope:'all'};assert.match(api.renderRussiaScene(api.getRussiaLayer(state.layer),all),/aria-label="[^"]*ロシア全域"/);assert.ok(api.getRussiaComparisonReading(all).message.startsWith('ロシア全域：'));
 }
});


test('farming representative positions have positive native source values and persist under product focus without ranking claims',()=>{
 const window=new Window();
 const country=json('src/data/atlas/russia-countries.json').features.find(feature=>feature.properties.kind==='russia').geometry,polygons=country.type==='Polygon'?[country.coordinates]:country.coordinates;
 const insideRing=([x,y],ring)=>{let inside=false;for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;};
 for(const place of api.russiaFarmingPlaces){
  const folder=place.product==='wheat'?'russia-crops-v1':'russia-livestock-v1',manifest=json('public/assets/atlas/'+folder+'/manifest.json'),layer=manifest.layers.find(item=>item.id===place.product);
  const [west,south,east,north]=layer.boundsUnwrapped,[lon,lat]=place.coordinates;
  assert.ok(polygons.some(polygon=>insideRing(place.coordinates,polygon[0])&&!polygon.slice(1).some(ring=>insideRing(place.coordinates,ring))),place.id+' lies inside the saved Russia boundary');
  const column=Math.floor((lon-west)/(east-west)*layer.width),row=Math.floor((north-lat)/(north-south)*layer.height),values=gunzipSync(read('public/assets/atlas/'+folder+'/'+layer.grid));
  assert.ok(values.readFloatLE((row*layer.width+column)*4)>0,place.id+' has a positive saved source cell');assert.equal(manifest.year,2020);
 }
 for(const id of ['farming-all','wheat','cattle']){
  const state=api.createRussiaState('?layer='+id,'agriculture');window.document.body.innerHTML=api.renderRussiaScene(api.getRussiaLayer(id),state);
  assert.equal(window.document.querySelectorAll('[data-farming-place]').length,4);
  assert.equal(window.document.querySelectorAll('[data-region-marker]').length,0);
  for(const place of api.russiaFarmingPlaces){const mark=window.document.querySelector('[data-farming-place="'+place.id+'"]');assert.ok(mark.textContent.includes(place.name));assert.match(mark.querySelector('title').textContent,/全国順位ではありません/);}
 }
 window.happyDOM.abort();
});
test('Russia farming selection retains other product names faintly and reads only grounded regional examples',()=>{
 for(const [place,expected] of [['west','ロストフ付近'],['siberia','オムスク付近'],['far-east','ヤクーツク付近']]){
  assert.match(api.getRussiaFarmingGeography('farming-all',place),new RegExp(expected));
 }
 assert.match(api.getRussiaFarmingGeography('wheat','far-east'),/未収録を栽培ゼロと読み替えない/);
 assert.match(api.getRussiaFarmingGeography('cattle','west'),/乳用・肉用の内訳/);
 const state=api.createRussiaState('?layer=wheat','agriculture');
 const initial=api.renderRussiaScene(api.getRussiaLayer('farming-all'),state);
 const focused=api.renderRussiaScene(api.getRussiaLayer('wheat'),{...state,layer:'wheat'});
 assert.match(initial,/data-place-product="cattle" opacity="1"/);
 assert.match(focused,/data-place-product="cattle" opacity="0.32"/);
 assert.match(focused,/data-place-product="wheat" opacity="1"/);
 assert.match(focused,/data-farming-product="cattle"/);
});

test('industry connects ten representative locations while national output and refinery capacity stay scoped text',async()=>{
 const {russiaIndustryMarks}=await bundled('src/data/atlas/russia-industry-reading.ts');assert.equal(russiaIndustryMarks.length,10);
 const provenance=json('data-source/atlas/russia/industry/provenance.json');assert.equal(provenance.recordCount,10);assert.equal(provenance.quantityEncoding,'none');assert.equal(provenance.readingModuleSha256,createHash('sha256').update(read('src/data/atlas/russia-industry-reading.ts')).digest('hex'));
 for(const m of russiaIndustryMarks){const state=api.createRussiaState('?industryLocation='+m.id,'industry');assert.equal(state.industryLocation,m.id);assert.equal(api.createRussiaState('?industryLocation='+m.id,'nature').industryLocation,undefined);const point=provenance.locations.find(p=>p.id===m.id);assert.deepEqual(point.coordinates,m.coordinates);assert.ok(m.sources.length>=2);}
 assert.equal(api.createRussiaState('?industryLocation=unknown','industry').industryLocation,undefined);
 assert.match(russiaIndustryMarks.find(m=>m.id==='kuzbass-coal').reading,/全国.*ショートトン/);assert.match(russiaIndustryMarks.find(m=>m.id==='omsk-refining').reading,/2025年推定.*実際の処理量/);
});

test('Russia farming opens on the wheat and cattle belt with river and region names under the farming names',async()=>{
 const state=api.createRussiaState('','agriculture'),frame=api.russiaFrame(state);
 assert.ok(frame[2]<900&&frame[3]<450,'closer than the whole country');
 assert.ok(frame[1]>=0&&frame[1]+frame[3]<=geo.russiaHeight+0.01,'frame stays inside the map');
 assert.ok(Math.abs(frame[2]/frame[3]-geo.russiaWidth/geo.russiaHeight)<0.01,'same aspect as the whole map');
 // Western border, Caucasus, Omsk, Altai, Amur and Yakutsk all stay in view.
 for(const point of [[28,54],[41,43.5],[73.4,55],[84,51],[128,50],[129.7,62]]){const [x,y]=geo.projectRussia(point);assert.ok(x>=frame[0]&&x<=frame[0]+frame[2]&&y>=frame[1]&&y<=frame[1]+frame[3],String(point));}
 assert.deepEqual(api.russiaFrame({...state,field:'nature'}),[0,0,geo.russiaWidth,geo.russiaHeight]);
 const svg=api.renderRussiaScene(api.getRussiaLayer('farming-all'),state,'primary',{width:1200,height:560});
 const river=svg.indexOf('data-farming-rivers'),place=svg.indexOf('data-farming-place');
 assert.ok(river>0&&place>river,'base names are drawn under the farming names');
 for(const name of ['Volga','Don','Ob','Irtysh','Amur'])assert.match(svg,new RegExp(`data-farming-river="${name}"`));
 for(const id of ['central-black-earth','west-siberian-plain','volga','ob'])assert.match(svg,new RegExp(`data-farming-base-label="${id}"`));
 const rivers=json('public/assets/atlas/russia-farming-rivers-v1.json');
 assert.equal(rivers.sourceSha256,'f286e0ce978fde999ca2d7a78c764be08542e19b63cded52b05c12d5173ccc51');
 assert.deepEqual(rivers.rivers.map(r=>r.name),['Volga','Don','Ob','Irtysh','Amur']);
 const {russiaFarmingRelations,russiaFarmingRelationsCheckedAt}=await bundled('src/data/atlas/russia-farming-relations.ts');
 assert.match(russiaFarmingRelationsCheckedAt,/^\d{4}-\d{2}-\d{2}$/);assert.ok(russiaFarmingRelations.length>=3);
 for(const relation of russiaFarmingRelations){
  assert.ok(relation.sources.length>0&&relation.sources.every(s=>s.url.startsWith('https://')),relation.id);
  const linked=api.createRussiaState('?'+new URLSearchParams(relation.params).toString(),'agriculture');
  assert.equal(linked.layer,relation.params.layer);assert.equal(linked.compareLayer,relation.params.compare);assert.equal(linked.comparison,true);
 }
});
