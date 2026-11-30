import {syncAgroStatistics} from '../scripts/atlas-agro-statistics.ts';
import { frame, europeFarmingInitialBounds, project, unproject, wheatCell, displayCell, visibleBounds, readEuropeState, writeEuropeState, defaultEuropeCity, normaliseEuropePoint } from './atlas-europe-view';
import { farmingPresentation, farmingAtPoint, updateFarmingMap, type FarmingAreas } from './atlas-europe-farming';
import { europeFarmingGenreForLayer, europeFarmingGenres } from '../data/atlas/europe/farming-genres.ts';
import { europeFarmingRegionalEvidence, europeFarmingCountryEvidence } from '../data/atlas/europe/farming-regional-evidence.ts';
import { europeFarmAvailableMetrics } from '../data/atlas/europe/farming-statistics';
import { layerColor, fields, europeFieldHeadings, type EuropeLayer } from '../data/atlas/europe/layers';
import type { EuropeReading } from '../data/atlas/europe/readings';
import type { Geometry } from './atlas-europe-geometry';
import type { Map as LibreMap } from 'maplibre-gl';
import { createEuropeAnnotations } from './atlas-europe-annotations';
import {smreSurfaceColor,smreRow} from './atlas-europe-smre-surface';
import {pewSurfaceColor,pewSurfaceColors,pewSurfaceGroups,type PewSurfaceGroup} from './atlas-europe-pew-surface';
import { europeReaderCopy, europeReaderSources } from './atlas-europe-reader';
import { europeComparisonLinks, readEuropeReturn, europeComparisonUrl, europeNamedReturnUrl, europeComparisonQuestion, europeComparisonSourceLabel } from './atlas-europe-comparison';
import { renderEuropeOrigin } from './atlas-europe-comparison-renderer';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { createEuropePopulationCases, cultureSelection, cultureColor, cultureGeometryPath, fetchCaseGeometry, type CultureGeometry, type CultureMapData, type CultureBounds } from './atlas-europe-population-cases';
import { europeMainLanguage, europeLanguageBreaks, europeLanguageColors, europeLanguageReading, europeLanguageMapData, normaliseEuropeLanguageChoice } from './atlas-europe-language';
import { europeDrainageBasins, europeDrainageBasinByIndex, europeDrainageIndexForBasin, normaliseEuropeDrainageBasin, europeDrainageOutline, europeDrainageMainBasinOutline, europeMainRivers, normaliseEuropeMainRiver, europeMainRiverForBasin, europeMainRiverSelection } from './atlas-europe-drainage';
import mainBasinOverview from '../../public/assets/atlas/europe/drainage-v1/main-basin-overview-manifest.json' with {type:'json'};
import drainageManifest from '../../public/assets/atlas/europe/drainage-v1/manifest.json' with {type:'json'};
import { readEuropeFarmingFocus, writeEuropeFarmingFocus } from '../data/atlas/europe/farming-water-comparisons';
import { europeProcessLinks, europeIndustryMembership, europeIndustrySiteLabels, europeIndustryGroupReading, europeIndustryMatches, europeIndustrySectorCopy, europeIndustryInSector, europeIndustryGroupsForSite, europeIndustrySiteRelations, europeIndustryServiceSources, normaliseEuropeIndustrySector, isEuropeIndustryCountry, normaliseEuropeIndustryGroup } from './atlas-europe-industry';
import { createEuropeFarmingStatistics } from '../scripts/atlas-europe-farming-statistics';
import { createEuropeCultureOverview, europeCultureOverviewPlaces } from './atlas-europe-culture-overview';
import { europeReligionRegionalEvidence } from '../data/atlas/europe/religion-regional-evidence';
import { europeReligionNationalProfiles, europeReligionNationalProfile } from '../data/atlas/europe/religion-national-overview';
import { pew2020EuropeRow } from '../data/atlas/europe/pew-religion-2020';
import { createEuropePewMarkers } from './atlas-europe-pew-markers';
import precipitationLineLabels from '../data/atlas/europe/precipitation-line-labels.json' with {type:'json'};
import { europeTerrainGuides, europeTerrainPlaceNames, europeTerrainWinds } from '../data/atlas/europe/terrain-geography';
type Country = { code: string; name: string; region: string };
type City = { id: string; name: string; country: string; coordinates: [number, number] };
type Feature = { type: 'Feature'; properties: { code: string; kind: string }; geometry: Geometry };
type Place = City & {rank?:number;capital?:boolean};
type Indicator = {id:string;label:string;unit:string;year:number;values:Record<string,Record<string,number|null>>;sourceUrl:string};
const berlinDensityReading={
  overview:'ベルリンの格子は周囲のブランデンブルク州より高密度です。西側のポツダムと近郊にも高い格子が続き、州の外側へ進むと低い格子が増えます。',
  reason:'大都市の雇用・教育・サービスが中心部と近郊への居住を支えます。ベルリン周辺の市町村も比較的密で、離れた地域は低密度という勾配がみられます。これは都市圏の形成に沿う説明で、個々の格子の人口を一つの要因から推定したものではありません。',
  source:'https://www.statistik-berlin-brandenburg.de/news/2025/zensus-umland',
};

export async function initEuropeAtlas() {
  const root = document.querySelector<HTMLElement>('[data-europe-detail]');
  if (!root || root.dataset.initialized) return;
  root.dataset.initialized = 'loading';
  const config = JSON.parse(root.querySelector('[data-eu-config]')!.textContent!) as { geographyURL:string; waterLakes:{type:'FeatureCollection';features:any[]}; industryOverviews:Record<string,{takeaway:string;body:string;evidenceNote?:string;sources:{label:string;url:string;period:string;definitionUrl?:string}[]}>; farmingAreas:FarmingAreas; farmingDominantAreas:FarmingAreas; farmingSecondaryAreas:FarmingAreas; majorRivers:{type:'FeatureCollection';features:{type:'Feature';properties:{id:string;name:string};geometry:Geometry}[]}; countries: Country[]; cities: City[]; geography: { type: 'FeatureCollection'; features: Feature[] }; climateWater: { type:'FeatureCollection';features:{type:'Feature';properties:{id:string;name:string};geometry:Geometry}[] }; climate: string; wheat: string; wheatValues: string; initialLayer: string; layers:EuropeLayer[];populationCities:Place[];readings:EuropeReading[];statistics:{indicators:Indicator[]} };
  try {
    const response=await fetch(config.geographyURL);
    if(!response.ok||!response.body)throw new Error('Detailed Europe geography unavailable');
    const bytes=new Uint8Array(await response.arrayBuffer());
    const body=bytes[0]===0x1f&&bytes[1]===0x8b?new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')):bytes;
    const data=await new Response(body).json();
    const expected=new Map(config.geography.features.map(feature=>[feature.properties.code,feature.properties.kind]));
    if(data.type!=='FeatureCollection'||!Array.isArray(data.features)||data.features.length!==expected.size
      ||new Set(data.features.map((feature:Feature)=>feature.properties?.code)).size!==expected.size
      ||data.features.some((feature:Feature)=>expected.get(feature.properties?.code)!==feature.properties?.kind||!['Polygon','MultiPolygon'].includes(feature.geometry?.type)))throw new Error('Invalid detailed Europe geography');
    config.geography=data;root.dataset.euGeography='detailed';
  }catch(error){root.dataset.euGeography='legacy';console.warn('Detailed Europe geographic input unavailable; retain the legacy source for country fitting',error);}
  const { countries, cities, geography } = config;
  const query = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const all = <T extends Element>(selector: string) => Array.from(root.querySelectorAll<T>(selector));
  const staticMap = query<SVGSVGElement>('[data-eu-static]');
  const liveMap = query<HTMLElement>('[data-eu-live]');
  const status = query<HTMLElement>('[data-eu-map-status]');
  const ids = cities.map(c => c.id);
  let state = readEuropeState(location.search, countries, ids, config.initialLayer);
  state.compare=[]; // Legacy comparison URLs retain the primary city's statistics.
  const valueCache = new Map<string, Promise<Float32Array>>();
  let gridRequest = 0;
  let focusRequest = 0;
  let drainageRequest=0;
  let drainageDrawn='';
  let drainageImage='';
  let map: LibreMap | undefined;
  let loadedSubject = '';
  let lastLayer = '';
  let generation = 0;
  let box = [0, 0, frame.width, frame.height];
  let failed = false;
  let loadTimer: ReturnType<typeof setTimeout> | undefined;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
  const regionNames: Record<string, string> = { all: '欧州全体', north: '北欧', west: '西欧', south: '南欧', east: '東欧' };
  const languageCaseBounds:[[number,number],[number,number]]=[[-6.5,49.8],[2.2,55.9]];
  const comparisonDetails=query<HTMLDetailsElement>('.eu-comparison-origin');
  const comparisonDetailsHome=document.createComment('Europe comparison methods');comparisonDetails.before(comparisonDetailsHome);
  const gridReading=query<HTMLElement>('[data-eu-subject-grid]');
  const gridReadingHome=document.createComment('Europe grid statistics');gridReading.before(gridReadingHome);
  // Keep one source-backed key directly under the map, like the US workspace.
  query('[data-eu-map-legend]').prepend(query('[data-eu-subject-legend]'),query('[data-eu-climate-legend]'),query('.eu-culture-legend'),query('[data-eu-religion-color-key]'));
  const farmStatistics=createEuropeFarmingStatistics(root,{
    countries,onCountry:selectCountry,
    onChange:choice=>{
      Object.assign(state,choice);
      const compare=[...new Set(choice.farmCompare??[])].filter(code=>code!==state.place&&countries.some(country=>country.code===code)).slice(0,2);
      if(compare.length)state.farmCompare=compare;else delete state.farmCompare;
      commit(false);
    },
  });
  const topicCountrySelect=query<HTMLSelectElement>('[data-eu-topic-country]');
  topicCountrySelect.addEventListener('change',()=>selectCountry(topicCountrySelect.value));
  const cultureActive=()=>state.layer==='ethnicity'||state.layer==='religion';
  const languageActive=()=>state.layer==='language';
  const languageLayer=query<SVGGElement>('[data-eu-language-layer]');
  const languageCategory=query<HTMLSelectElement>('[data-eu-language-category]');
  const languageArea=query<HTMLSelectElement>('[data-eu-language-area]');
  let languageGeometry:CultureGeometry|undefined;
  let languageLoading=false;
  let languageData:ReturnType<typeof europeLanguageMapData>|undefined;
  function paintLanguage(){
    if(!map?.getLayer('land'))return;
    if(languageData){
      const source=map.getSource('eu-language') as any;
      if(source)source.setData(languageData);
      else {
        map.addSource('eu-language',{type:'geojson',data:languageData as any});
        map.addLayer({id:'eu-language-fill',type:'fill',source:'eu-language',paint:{'fill-color':['get','fill']}},'borders');
        map.addLayer({id:'eu-language-line',type:'line',source:'eu-language',paint:{'line-color':['case',['get','selected'],'#841e37','#f7f5eb'],'line-width':['case',['get','selected'],2.5,.55]}},'borders');
      }
    }
    for(const id of ['eu-language-fill','eu-language-line'])if(map.getLayer(id))map.setLayoutProperty(id,'visibility',languageActive()?'visible':'none');
  }
  async function updateLanguage(){
    languageLayer.style.display=languageActive()?'':'none';
    languageCategory.disabled=!languageActive();languageArea.disabled=!languageActive();
    query<HTMLButtonElement>('[data-eu-language-fit]').disabled=!languageActive();
    query<HTMLButtonElement>('[data-eu-language-reset]').disabled=!languageActive();
    paintLanguage();
    if(!languageActive())return;
    Object.assign(state,normaliseEuropeLanguageChoice(state));
    const reading=europeLanguageReading(state);
    languageCategory.value=reading.category.id;
    languageArea.value=reading.area?.code??'';
    query<HTMLElement>('[data-eu-language-reading]').textContent=reading.area&&reading.count!==null&&reading.share!==null
      ?`${reading.area.name}：${reading.category.label} ${reading.share.toLocaleString('ja-JP',{maximumFractionDigits:2})}%（${reading.count.toLocaleString('ja-JP')}人 / 3歳以上 ${reading.area.denominator.toLocaleString('ja-JP')}人）`
      :'地方自治体を選ぶと、割合と人数を表示します。地図からも選べます。';
    const breaks=europeLanguageBreaks(reading.category.id);
    const scale=query<HTMLElement>('[data-eu-language-scale]');scale.replaceChildren();
    const labels=[`0–${breaks[0]}%未満`,...breaks.slice(0,-1).map((value,index)=>`${value}–${breaks[index+1]}%未満`),`${breaks[3]}%以上`];
    europeLanguageColors.forEach((color,index)=>{const span=document.createElement('span'),swatch=document.createElement('i');swatch.style.background=color;span.append(swatch,labels[index]);scale.append(span);});
    if(!languageGeometry&&!languageLoading){
      languageLoading=true;
      try{languageGeometry=await fetchCaseGeometry('england-wales-2021',{base:location.pathname.split('/atlas/europe/')[0]+'/'});}
      catch(error){console.warn('TS024 boundary unavailable',error);query<HTMLElement>('[data-eu-language-reading]').textContent='地方自治体の境界を取得できませんでした。';}
      finally{languageLoading=false;}
    }
    if(!languageGeometry||!languageActive())return;
    languageData=europeLanguageMapData(languageGeometry,state);
    if(!languageLayer.childElementCount){
      for(const feature of languageData.features){
        const path=document.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d',cultureGeometryPath(feature.geometry));path.setAttribute('fill-rule','evenodd');path.setAttribute('vector-effect','non-scaling-stroke');
        path.setAttribute('class','eu-language-area');path.dataset.euLanguageShape=feature.properties.code;
        path.setAttribute('tabindex','0');path.setAttribute('role','button');
        path.addEventListener('click',()=>selectLanguageArea(feature.properties.code));
        path.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectLanguageArea(feature.properties.code);}});
        languageLayer.append(path);
      }
    }
    for(const feature of languageData.features){const path=languageLayer.querySelector<SVGPathElement>(`[data-eu-language-shape="${feature.properties.code}"]`)!;path.style.fill=feature.properties.fill;path.style.stroke=feature.properties.selected?'#841e37':'#f7f5eb';path.style.strokeWidth=feature.properties.selected?'2.5':'.55';path.setAttribute('aria-label',`${feature.properties.name}：${reading.category.label} ${feature.properties.share?.toLocaleString('ja-JP',{maximumFractionDigits:2})??'数値なし'}%`);}
    paintLanguage();
  }
  function selectLanguageArea(code:string){state.languageArea=code;commit(false);}
  languageCategory.addEventListener('change',()=>{state.languageCategory=languageCategory.value;commit(false);});
  languageArea.addEventListener('change',()=>{state.languageArea=languageArea.value||undefined;commit(false);});
  query<HTMLButtonElement>('[data-eu-language-fit]').addEventListener('click',()=>fit(languageCaseBounds));
  query<HTMLButtonElement>('[data-eu-language-reset]').addEventListener('click',()=>fit());
  let pewSurfaceGroup:PewSurfaceGroup='unaffiliated';
  let religionOverviewMode:'smre'|'pew'='smre';
  const cultureOverview=createEuropeCultureOverview(root,id=>selectFeature(id),()=>{delete state.feature;state.place='';commit(false);});
  let cultureData:CultureMapData={type:'FeatureCollection',features:[]};
  let cultureRunning=false;
  const cultureReader=query<HTMLElement>('[data-eu-culture-reader]');
  function paintCulture() {
    if(!map?.getLayer('land'))return;
    const source=map.getSource('eu-culture') as any;
    if(source)source.setData(cultureData);
    else {
      map.addSource('eu-culture',{type:'geojson',data:cultureData as any});
      map.addLayer({id:'eu-culture-fill',type:'fill',source:'eu-culture',paint:{'fill-color':['get','fill']}},'borders');
      map.addLayer({id:'eu-culture-line',type:'line',source:'eu-culture',paint:{'line-color':['case',['get','selected'],'#841e37','#f7f5eb'],'line-width':['case',['get','selected'],2.5,.6]}},'borders');
    }
    for(const id of ['eu-culture-fill','eu-culture-line'])if(map.getLayer(id))map.setLayoutProperty(id,'visibility',cultureActive()?'visible':'none');
  }
  function fitCulture(bounds:CultureBounds) {
    if(!cultureActive())return;
    const points=bounds.map(project),x=Math.min(...points.map(point=>point[0])),y=Math.min(...points.map(point=>point[1]));
    const sourceWidth=Math.abs(points[1][0]-points[0][0]),sourceHeight=Math.abs(points[1][1]-points[0][1]);
    const width=Math.max(220,sourceWidth),height=Math.max(220,sourceHeight);
    // Reserve the SVG footer's screen space as well as the normal edge padding.
    const footerHeight=(query<HTMLElement>('.eu-map-footer')?.getBoundingClientRect().height??42)+6;
    const safeFraction=Math.min(.3,footerHeight/Math.max(160,staticMap.clientHeight));
    box=[x+sourceWidth/2-width*.54,y+sourceHeight/2-height*.54,width*1.08,height*1.08/(1-safeFraction)];
    staticMap.setAttribute('viewBox',box.join(' '));
    map?.fitBounds(bounds,{padding:{top:18,bottom:45,left:15,right:15},maxZoom:5.5,duration:0});
    annotations.refresh();
  }
  const culture=createEuropePopulationCases(cultureReader,{
    legend:query<HTMLElement>('.eu-culture-legend'),
    active:false,base:location.pathname.split('/atlas/europe/')[0]+'/',mapLayer:query<SVGGElement>('[data-eu-culture-layer]'),
    onMapData:data=>{cultureData=data;paintCulture();},onFitBounds:fitCulture,overviewMap:()=>state.layer!=='religion',
    onChange:choice=>{const cleared=!!state.cultureCase&&!choice.cultureCase;Object.assign(state,choice);commit(cleared);},
  });
  const cultureControlsHost=query<HTMLElement>('[data-eu-culture-controls-host]');
  const religionSupplement=query<HTMLDetailsElement>('[data-eu-religion-supplement]');
  const supplementControls=query<HTMLElement>('[data-eu-religion-supplement-controls]');
  const cultureControls=cultureReader.querySelector<HTMLElement>('.eu-culture-controls')!;
  cultureControlsHost.append(cultureControls);
  supplementControls.append(query('[data-eu-pew-surface-key]'));
  const mainRiverChoice=query<HTMLSelectElement>('[data-eu-main-river-choice]');
  const drainageChoice=query<HTMLSelectElement>('[data-eu-drainage-choice]');
  for(const basin of europeDrainageBasins.filter(basin=>drainageManifest.colorAssignments.some(item=>item.index===basin.index&&item.displayPixelCenters>0))){
    const option=document.createElement('option');option.value=String(basin.HYBAS_ID);option.textContent=`${basin.HYBAS_ID}（Pfaf ${basin.PFAF_ID}）`;drainageChoice.append(option);
  }

  async function gridValues(layer:EuropeLayer) {
    if(!layer.grid)throw new Error('No numeric grid');
    if(!valueCache.has(layer.grid))valueCache.set(layer.grid,fetch(layer.grid).then(async response=>{
      if(!response.ok)throw new Error('Europe grid unavailable');
      const bytes=new Uint8Array(await response.arrayBuffer());
      const buffer=bytes[0]===0x1f&&bytes[1]===0x8b?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes.buffer;
      if(buffer.byteLength!==(layer.gridType==='display'?1800*1502:1080*492)*(layer.encoding==='int16'?2:4))throw new Error('Invalid Europe grid');
      return layer.encoding==='int16'?Float32Array.from(new Int16Array(buffer)):new Float32Array(buffer);
    }));
    try{return await valueCache.get(layer.grid)!;}catch(error){valueCache.delete(layer.grid);throw error;}
  }
  async function paintDrainage() {
    const active=state.layer==='drainage',selected=normaliseEuropeDrainageBasin(state.basin);
    const river=state.riverBasin?europeMainRivers.find(river=>river.id===state.riverBasin):europeMainRiverForBasin(selected);
    mainRiverChoice.value=river?.id??'';
    query<HTMLElement>('[data-eu-main-river-clear]').hidden=!river;
    query<HTMLElement>('[data-eu-drainage-controls]').hidden=!active;
    if(selected&&!Array.from(drainageChoice.options).some(option=>option.value===selected)){
      const option=document.createElement('option');option.value=selected;option.textContent=selected+'（表示範囲内の有効画素なし）';drainageChoice.append(option);
    }
    drainageChoice.value=selected??'';
    const image=query<SVGImageElement>('[data-eu-drainage-selection]');
    const matching=active&&!!selected&&drainageDrawn===selected&&!!drainageImage;
    image.style.display=matching?'':'none';
    if(map?.getLayer('drainage-selected'))map.setLayoutProperty('drainage-selected','visibility',matching?'visible':'none');
    if(!active||!selected){
      drainageRequest++;
      if(active&&!selected)query('[data-eu-basin-summary]').textContent=river?`${river.name}：元の自然流域面は未収録です。本流の収録線と名称だけを強調します。${river.id==='thames'?'既存の英国沿岸合算区画をテムズ流域として表示しません。':'カザフスタン側などの未収録部分を推測して描きません。'}`:'主要5水系の保存面を同時表示しています。本流名と河川線から水系を選べます。国境で切れた保存面で、完全な自然流域ではありません。テムズとウラルの原流域面は未収録です。';
      return;
    }
    const index=europeDrainageIndexForBasin(selected)!,basin=europeDrainageBasinByIndex(index)!;
    const group=mainBasinOverview.groups.find(item=>item.mainBasin===basin.MAIN_BAS);
    const system=group?{mainBasin:group.mainBasin,ja:group.name,unitCount:group.unitIds.length}:undefined;
    query('[data-eu-basin-summary]').textContent=system
      ? `${system.ja}水系：同じ河口へつながるLevel 4の${system.unitCount}区画をまとめて強調。同じMAIN_BASのモデル区画です。表示は対象国と地図枠で切れています。全流域ではありません。青い線はNatural Earth収録区間で、源流から河口までの本流を示すものではありません。選択区画ID ${selected}。`
      : `選択区画：HYBAS_ID ${selected} · Pfafstetter ${basin.PFAF_ID}。濃い輪郭は表示格子上の区画で、その河川の流域全体とは限りません。`;
    const token=++drainageRequest;
    try {
      const values=await gridValues(config.layers.find(layer=>layer.id==='drainage')!);
      if(!root!.isConnected||token!==drainageRequest||state.layer!=='drainage'||state.basin!==selected)return;
      const representatives=config.readings.filter(item=>item.field==='nature'&&item.layer==='water').filter(item=>{
        const cell=displayCell(values,item.coordinates,-1),record=cell?.value==null?undefined:europeDrainageBasinByIndex(cell.value);
        return record?.MAIN_BAS===basin.MAIN_BAS;
      });
      if(system&&representatives.length)query('[data-eu-basin-summary]').textContent+=` ${representatives.map(item=>item.name).join('、')}の代表地点と同じMAIN_BASのモデル区画です。代表地点の区画と上流・下流の区画は別に分かれることがあります。`;
      if(drainageDrawn!==selected){
        const outline=system?europeDrainageMainBasinOutline(values,basin.MAIN_BAS):europeDrainageOutline(values,index),canvas=document.createElement('canvas');canvas.width=1800;canvas.height=1502;
        canvas.getContext('2d')!.putImageData(new ImageData(outline.rgba,1800,1502),0,0);
        drainageImage=canvas.toDataURL('image/png');drainageDrawn=selected;
        if(outline.transparent)query('[data-eu-basin-summary]').textContent+= ' この区画は表示範囲内に有効な画素がありません。';
      }
      image.setAttribute('href',drainageImage);
      image.style.display='';
      if(map?.getLayer('land')){
        const source=map.getSource('drainage-selected') as any;
        if(source)source.updateImage({url:drainageImage});
        else {map.addSource('drainage-selected',{type:'image',url:drainageImage,coordinates:[[-25,73],[65,73],[65,32],[-25,32]]});map.addLayer({id:'drainage-selected',type:'raster',source:'drainage-selected',paint:{'raster-resampling':'nearest','raster-fade-duration':0}},'context');}
        // The subject raster is recreated on topic changes; keep its selection above it.
        map.moveLayer('drainage-selected','context');
        map.setLayoutProperty('drainage-selected','visibility','visible');
      }
    }catch(error){if(root!.isConnected&&token===drainageRequest){
      image.style.display='none';
      if(map?.getLayer('drainage-selected'))map.setLayoutProperty('drainage-selected','visibility','none');
      query('[data-eu-basin-summary]').textContent='選択区画の輪郭を取得できませんでした。区画を選び直して再試行できます。';
    }}
  }

  const subject = () => config.layers.find(l=>l.id===(state.layer==='overlay'?(state.returnLayer==='climate'?'wheat':state.returnLayer):state.layer)) ?? config.layers[0];
  const climateReader = () => state.layer==='climate'||state.layer==='overlay';
  const farmingItems=config.farmingAreas.features.map(feature=>config.farmingDominantAreas.features.find(area=>area.properties.id===feature.properties.id)?.properties??feature.properties);
  const countryNavigation=query<HTMLSelectElement>('[data-eu-country-navigation]');
  const countryOverviewLink=query<HTMLAnchorElement>('[data-eu-country-overview]');
  countryNavigation.addEventListener('change',()=>{
    countryOverviewLink.hidden=!countryNavigation.value;
    const destination=new URL(countryOverviewLink.href);
    destination.searchParams.set('country',countryNavigation.value);
    countryOverviewLink.href=destination.href;
  });
  const farmingView=()=>farmingPresentation(state,farmingItems);
  const stage=query<HTMLElement>('.eu-map-stage');
  const overlayProject=(coordinate:[number,number])=>{
    if(map&&liveMap.classList.contains('is-ready'))return map.project(coordinate);
    const [x,y]=project(coordinate),matrix=staticMap.getScreenCTM(),rect=stage.getBoundingClientRect();
    const point=matrix?new DOMPoint(x,y).matrixTransform(matrix):new DOMPoint();
    return {x:point.x-rect.left,y:point.y-rect.top};
  };
  const pewMarkers=createEuropePewMarkers(stage,selectCountry);
  function updateReligionMarkers(){
    pewMarkers.update(state.layer==='religion'&&!state.cultureCase&&religionOverviewMode==='pew',overlayProject);
  }
  // Regional and national examples remain in the reader; they are not map distributions.
  function positionRegionalEvidence() {}
  const features = [...config.populationCities,...config.readings,...europeCultureOverviewPlaces];
  // The industry map owns the geographic picture; title/status stay outside it.
  if(subject().field==='industry'){
    const heading=query<HTMLElement>('.eu-map-heading');heading.classList.add('eu-industry-map-heading');stage.before(heading);
    query('[data-eu-subject-reader] .eu-reader-summary').after(query('[data-eu-industry-product-menu]'));
  }
  const industrySector=()=>state.industrySector??'resources';
  const industryPlaces=()=>config.readings.filter(r=>r.field==='industry'&&europeIndustryInSector(r.id,industrySector()));
  const visibleFeatures = () => subject().field==='population'&&!cultureActive()&&state.layer!=='language' ? config.populationCities : ['treecover','forest'].includes(state.layer)?config.readings.filter(r=>r.id==='kaukas'||r.field==='agriculture'):subject().field==='industry' ? industryPlaces() : subject().field==='nature'&&['water','drainage','terrain'].includes(state.layer) ? config.readings.filter(r=>r.field==='nature'&&r.layer===(['water','drainage'].includes(state.layer)?'water':'terrain')) : [];
  const featureVisible = (id:string) => {
    const p=visibleFeatures().find(p=>p.id===id); if(!p)return false;
    if(subject().field==='industry')return !state.industryOnly||europeIndustryMatches(id,state.industryGroup);
    if(p.layer==='terrain'||p.layer==='water')return true;
    if(state.place)return p.country===state.place;
    if(state.region!=='all' && countries.find(c=>c.code===p.country)?.region!==state.region)return false;
    return !('rank' in p) || (p.rank??0)<=(state.region==='all'?1:3) || p.id===state.feature;
  };
  const industryEmphasized = () => ['treecover','forest'].includes(state.layer)?config.readings.filter(r=>r.id==='kaukas'||r.field==='agriculture'):subject().field==='industry' ? industryPlaces().filter(p=>europeIndustryMatches(p.id,state.industryGroup)&&(state.place?p.country===state.place:state.region==='all'||countries.find(c=>c.code===p.country)?.region===state.region)).map(p=>p.id) : [];
  function sizeReader() {
    const top=query<HTMLElement>('.eu-map-stage').getBoundingClientRect().top+window.scrollY;
    root!.style.setProperty('--eu-reader-height',`${Math.max(220,window.innerHeight-top-12)}px`);
  }
  const annotations=createEuropeAnnotations(stage,cities,features,
    ()=>({climate:climateReader(),crops:farmingView().active,farmingIds:farmingView().visible.map(item=>item.id),selectedFarming:farmingView().item?.id,city:state.city,feature:state.feature,industrySector:subject().field==='industry'?industrySector():undefined,industryGroup:subject().field==='industry'?state.industryGroup:undefined,hiddenFeatureIds:subject().field==='industry'&&state.industryOnly?industryPlaces().filter(p=>!europeIndustryMatches(p.id,state.industryGroup)).map(p=>p.id):[],featureLabelIds:subject().field==='industry'?[...europeIndustrySectorCopy[industrySector()].labels]:subject().field==='population'&&!cultureActive()?config.populationCities.filter(city=>['ロンドン','パリ','モスクワ','ローマ','ベルリン','マドリード','キーウ','ストックホルム','ウィーン','アテネ','ヘルシンキ'].includes(city.name)).map(city=>city.id):undefined,detailed:map&&liveMap.classList.contains('is-ready')?map.getBounds().getEast()-map.getBounds().getWest()<60:box[2]<frame.width*.65,emphasizedFeatures:industryEmphasized(),places:subject().field==='industry'?industryPlaces():['terrain','water','drainage'].includes(state.layer)?[]:cultureActive()&&!state.cultureCase?(state.layer==='religion'?[...(religionOverviewMode==='pew'?europeReligionNationalProfiles:[]),...europeReligionRegionalEvidence.filter(item=>item.id===state.feature)]:europeCultureOverviewPlaces.filter(item=>item.id.startsWith('ethnicity-'))):visibleFeatures().filter(p=>featureVisible(p.id))}),
    coordinate=>overlayProject(coordinate as [number,number]),(kind,id)=>kind==='city'?selectCity(id):kind==='crop'?setLayer(id):selectFeature(id),farmingItems,cultureOverview.decorate,()=>updateReligionMarkers());
  const precipitationLabels=precipitationLineLabels.map(label=>{
    const node=document.createElement('span');node.className='eu-precipitation-line-label';
    node.textContent=label.mm.toLocaleString('ja-JP')+' mm';
    node.setAttribute('aria-label',`${label.mm} mm等雨量線`);
    query<HTMLElement>('.eu-map-stage').append(node);return {node,label};
  });
  const terrainLeader=document.createElementNS('http://www.w3.org/2000/svg','svg');
  terrainLeader.classList.add('eu-terrain-leaders');terrainLeader.setAttribute('aria-hidden','true');stage.append(terrainLeader);
  const terrainLabels=[...europeTerrainGuides,...europeTerrainPlaceNames,...europeTerrainWinds].sort((left,right)=>Number(right.id==='alps')-Number(left.id==='alps')).map(label=>{
    const node=document.createElement('button');node.type='button';node.className='eu-terrain-place-label';
    node.dataset.euTerrainLabel=label.id;node.dataset.kind=label.kind;
    node.textContent=label.name;node.setAttribute('aria-label',`${label.name}の位置と解説`);
    node.addEventListener('click',event=>{event.stopPropagation();selectFeature(label.id);});
    const leader=document.createElementNS('http://www.w3.org/2000/svg','line');leader.dataset.euTerrainLeader=label.id;terrainLeader.append(leader);
    query<HTMLElement>('.eu-map-stage').append(node);return {node,label,leader};
  });
  const terrainLabelOffsets:Array<[number,number]>=[];
  for(let dy=-260;dy<=260;dy+=26)for(let dx=-264;dx<=264;dx+=24)terrainLabelOffsets.push([dx,dy]);
  terrainLabelOffsets.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b)||a[1]-b[1]);
  const riverLabels=config.readings.filter(reading=>reading.layer==='water').map(label=>{
    const node=document.createElement('button');node.type='button';node.className='eu-river-label';node.textContent=label.name;node.dataset.euRiverLabel=label.id;
    const leader=document.createElementNS('http://www.w3.org/2000/svg','line');leader.dataset.euRiverLeader=label.id;terrainLeader.append(leader);
    node.addEventListener('click',event=>{event.stopPropagation();selectFeature(label.id);});stage.append(node);return {node,label,leader};
  });
  function positionRiverLabels(){
    const rect=stage.getBoundingClientRect();
    terrainLeader.setAttribute('viewBox',`0 0 ${rect.width} ${rect.height}`);
    const placed:DOMRect[]=[];
    const heading=query<HTMLElement>('.eu-map-heading').getBoundingClientRect();
    const reserved=[heading];
    const overlaps=(a:DOMRect,b:DOMRect)=>a.left<b.right+3&&a.right>b.left-3&&a.top<b.bottom+3&&a.bottom>b.top-3;
    for(const {node,label,leader} of riverLabels){
      node.hidden=!['water','drainage'].includes(state.layer)||!['rhine','danube','seine','thames','don','volga','ural',state.feature].includes(label.id);leader.style.display='none';node.setAttribute('aria-pressed',String((state.layer==='drainage'?(state.riverBasin??europeMainRiverForBasin(state.basin)?.id):state.feature)===label.id));if(node.hidden)continue;
      const point=overlayProject(label.coordinates);node.dataset.euAnchorX=String(point.x);node.dataset.euAnchorY=String(point.y);node.style.left=point.x+'px';node.style.top=point.y+'px';
      node.hidden=point.x<5||point.x>rect.width-5||point.y<5||point.y>rect.height-44;
      if(node.hidden)continue;
      const {width,height}=node.getBoundingClientRect();
      for(const [dx,dy] of terrainLabelOffsets){
        const candidate=new DOMRect(rect.left+point.x+dx-width/2,rect.top+point.y+dy-height/2,width,height);
        if(candidate.left<rect.left+4||candidate.right>rect.right-4||candidate.top<rect.top+4||candidate.bottom>rect.bottom-44)continue;
        if([...placed,...reserved].some(other=>overlaps(candidate,other)))continue;
        node.style.left=point.x+dx+'px';node.style.top=point.y+dy+'px';placed.push(candidate);
        if(Math.hypot(dx,dy)>12){leader.setAttribute('x1',String(point.x));leader.setAttribute('y1',String(point.y));leader.setAttribute('x2',String(point.x+dx));leader.setAttribute('y2',String(point.y+dy));leader.style.display='';}
        break;
      }
    }
  }
  function positionPrecipitationLabels(){
    const stage=query<HTMLElement>('.eu-map-stage').getBoundingClientRect();
    for(const {node,label} of precipitationLabels){
      node.hidden=state.layer!=='precipitation';if(node.hidden)continue;
      const point=map&&liveMap.classList.contains('is-ready')?map.project(label.coordinates as [number,number]):(()=>{
        const [x,y]=project(label.coordinates),matrix=staticMap.getScreenCTM();
        const screen=matrix?new DOMPoint(x,y).matrixTransform(matrix):new DOMPoint();
        return {x:screen.x-stage.left,y:screen.y-stage.top};
      })();
      node.style.left=point.x+'px';node.style.top=point.y+'px';
      node.hidden=point.x<35||point.x>stage.width-35||point.y<38||point.y>stage.height-40;
    }
  }
  function positionTerrainLabels(){
    const stage=query<HTMLElement>('.eu-map-stage').getBoundingClientRect();
    terrainLeader.setAttribute('viewBox',`0 0 ${stage.width} ${stage.height}`);
    const placed:DOMRect[]=[];
    // Keep every named feature available in the initial view. Move crowded labels
    // to nearby clear space and connect displaced names back to their anchors.
    const priority=(id:string)=>id==='alps'?0:id==='foehn'?1:2;
    const ordered=[...terrainLabels].sort((a,b)=>priority(a.label.id)-priority(b.label.id));
    for(const {node,label,leader} of ordered){
      node.hidden=state.layer!=='terrain'&&!(state.layer==='contours'&&['mountain','plain','upland'].includes(label.kind));leader.style.display='none';node.setAttribute('aria-pressed',String(state.feature===label.id));if(node.hidden)continue;
      const point=map&&liveMap.classList.contains('is-ready')?map.project(label.coordinates as [number,number]):(()=>{
        const [x,y]=project(label.coordinates),matrix=staticMap.getScreenCTM();
        const screen=matrix?new DOMPoint(x,y).matrixTransform(matrix):new DOMPoint();
        return {x:screen.x-stage.left,y:screen.y-stage.top};
      })();
      node.hidden=point.x<20||point.x>stage.width-20||point.y<20||point.y>stage.height-20;
      if(node.hidden)continue;
      node.style.left=point.x+'px';node.style.top=point.y+'px';
      const {width,height}=node.getBoundingClientRect();
      let chosen:DOMRect|undefined,chosenOffset:[number,number]=[0,0];
      for(const [dx,dy] of terrainLabelOffsets.filter(([dx,dy])=>Math.hypot(dx,dy)<=(stage.width<650?96:52))){
        const rect=new DOMRect(stage.left+point.x+dx-width/2,stage.top+point.y+dy-height/2,width,height);
        if(rect.left<stage.left+4||rect.right>stage.right-4||rect.top<stage.top+4||rect.bottom>stage.bottom-4)continue;
        if(placed.some(other=>rect.left<other.right+3&&rect.right>other.left-3&&rect.top<other.bottom+3&&rect.bottom>other.top-3))continue;
        chosen=rect;chosenOffset=[dx,dy];break;
      }
      if(chosen){
        node.style.left=point.x+chosenOffset[0]+'px';node.style.top=point.y+chosenOffset[1]+'px';
        placed.push(chosen);
        if(Math.hypot(...chosenOffset)>40){
          leader.setAttribute('x1',String(point.x));leader.setAttribute('y1',String(point.y));
          leader.setAttribute('x2',String(point.x+chosenOffset[0]));leader.setAttribute('y2',String(point.y+chosenOffset[1]));leader.style.display='';
        }
      }
      // Retain a geographically anchored name when no nearby clear slot is available.
      else {node.style.left=point.x+'px';node.style.top=point.y+'px';}
    }
  }
  function setLayer(id:string, save = true) {
    if(id==='overlay' && state.layer!=='overlay')state.returnLayer=state.layer;
    state.layer=id;
    if(id==='language'){state.city='';state.compare=[];delete state.feature;delete state.point;}
    if(id==='contours')delete state.feature;
    if(id!=='drainage')delete state.riverBasin;
    if(id!=='hubs'){delete state.industryGroup;delete state.industryOnly;}
    if(state.farmMeasure&&!europeFarmAvailableMetrics(id).some(metric=>metric.id===state.farmMeasure))delete state.farmMeasure;
    if(!farmingItems.some(item=>item.id===id))delete state.single;
    query<HTMLElement>('[data-eu-farm-candidates]').hidden=true;
    if(save)commit(['water','drainage','precipitation','terrain','contours','density','language'].includes(id)&&state.region==='all'&&!state.place);
  }
  function selectFeature(id:string) {
    if(cultureActive()&&europeReligionNationalProfile(id)){
      state.place=europeReligionNationalProfile(id)!.country;state.feature=id;commit(false);query<HTMLElement>('.eu-read-panel').scrollTop=0;return;
    }
    const religionRegion=cultureActive()?europeReligionRegionalEvidence.find(item=>item.id===id):undefined;
    if(religionRegion){
      state.place=religionRegion.country;state.feature=id;commit(false);query<HTMLElement>('.eu-read-panel').scrollTop=0;return;
    }
    const composition=europeCultureOverviewPlaces.find(item=>item.id===id&&'caseId' in item);
    if(composition&&cultureActive()){
      culture.applyState({cultureCase:composition.caseId,cultureCategory:'',cultureArea:''});Object.assign(state,culture.readState());commit(false);return;
    }
    const p=features.find(p=>p.id===id);if(!p)return;
    if(state.layer==='drainage'){const selection=europeMainRiverSelection(id);if(selection){delete state.basin;delete state.point;delete state.feature;Object.assign(state,selection);commit(false);return;}}
    state.feature=id;
    if(subject().field==='industry'){
      const groups=europeIndustryGroupsForSite(id,industrySector());
      if(!groups.length)return;
      if(!state.industryGroup||!groups.includes(state.industryGroup))state.industryGroup=groups[0];
    }
    if(['contours','drainage','density'].includes(state.layer))void showGrid(p.coordinates);
    else commit(false);
  }
  function updateReader() {
    const layer=subject(),copy=europeReaderCopy(layer),farm=farmingView();
    // Keep the same live result beside its controls, without duplicating it.
    if(['contours','density','precipitation','treecover'].includes(layer.id))query('.eu-reader-summary').after(gridReading);
    else if(layer.id==='drainage')query('[data-eu-drainage-controls]').append(gridReading);
    else gridReadingHome.after(gridReading);
    query<HTMLElement>('[data-eu-climate-reader]').hidden=!climateReader();
    query<HTMLElement>('[data-eu-subject-reader]').hidden=cultureActive()||state.layer==='language';
    query<HTMLElement>('[data-eu-language-reader]').hidden=state.layer!=='language';
    root!.classList.toggle('is-eu-climate-reading',climateReader());
    query('[data-eu-subject-title]').textContent=copy.title;
    query('[data-eu-subject-takeaway]').textContent=copy.takeaway;
    query('[data-eu-subject-intro]').textContent=copy.body;
    query('[data-eu-subject-note]').textContent=copy.note;
    query<HTMLElement>('[data-eu-reading-focus]').hidden=true;
    query<HTMLAnchorElement>('[data-eu-subject-source]').href=layer.source;
    const readingSources=query<HTMLElement>('[data-eu-reading-sources]');readingSources.replaceChildren();
    for(const source of europeReaderSources(layer)){const a=document.createElement('a');a.href=source.url;a.textContent=source.label;a.className='eu-source-link';readingSources.append(a);}
    if(layer.id==='hubs'){
      const copy=europeIndustrySectorCopy[industrySector()];
      query('[data-eu-subject-title]').textContent='欧州の'+copy.label;
      query('[data-eu-subject-takeaway]').textContent=copy.overview;
      query('[data-eu-subject-intro]').textContent=copy.reason;
      readingSources.replaceChildren();
      for(const item of industryPlaces()){const a=document.createElement('a');const service=industrySector()==='services'?europeIndustryServiceSources[item.id]:undefined;a.href=service?.url??item.source;a.textContent=item.name+' · '+(service?.label??item.sourceLabel)+' · '+item.period;a.className='eu-source-link';readingSources.append(a);}
      if(industryPlaces()[0])query<HTMLAnchorElement>('[data-eu-subject-source]').href=industryPlaces()[0].source;
    }
    const industryCountry=layer.field==='industry'?config.industryOverviews[state.place]:undefined;
    if(industryCountry){
      query('[data-eu-subject-title]').textContent=`${countries.find(c=>c.code===state.place)!.name}の産業構成`;
      query('[data-eu-subject-takeaway]').textContent=industryCountry.takeaway;
      query('[data-eu-subject-intro]').textContent=industryCountry.body;
      query('[data-eu-subject-note]').textContent='2023年・国全体のGDPが分母です。製造業は鉱工業・建設業に含まれ、3指標を足して100%にすることはできません。'+(industryCountry.evidenceNote?' '+industryCountry.evidenceNote:'');
      readingSources.replaceChildren();
      for(const source of industryCountry.sources){const a=document.createElement('a');a.href=source.url;a.textContent=source.label+' · '+source.period;a.className='eu-source-link';readingSources.append(a);if(source.definitionUrl){const definition=document.createElement('a');definition.href=source.definitionUrl;definition.textContent=source.label+'：指標の定義・分母';definition.className='eu-source-link';definition.dataset.euIndustryDefinition='';readingSources.append(definition);}}
    }else if(layer.field==='industry'&&state.industryGroup){
      const cases=industryPlaces().filter(p=>europeIndustryMatches(p.id,state.industryGroup));
      readingSources.replaceChildren();
      const sector=europeIndustryGroupReading(state.industryGroup,industrySector());
      query('[data-eu-subject-title]').textContent=`欧州の${state.industryGroup}`;
      query('[data-eu-subject-takeaway]').textContent=sector.overview;
      query('[data-eu-subject-intro]').textContent=sector.reason;
      for(const item of cases){const a=document.createElement('a');const service=industrySector()==='services'?europeIndustryServiceSources[item.id]:undefined;a.href=service?.url??item.source;a.textContent=item.name+' · '+(service?.label??item.sourceLabel)+' · '+item.period;a.className='eu-source-link';readingSources.append(a);}
    }
    const feature=state.layer==='drainage'?undefined:visibleFeatures().find(p=>p.id===state.feature&&featureVisible(p.id));
    if(feature){
      const countryName=countries.find(country=>country.code===feature.country)?.name;
      query('[data-eu-subject-title]').textContent=layer.field==='industry'?`${state.industryGroup} · ${feature.name}`:countryName?`${feature.name}（${countryName}）`:feature.name;
      // Reuse the sourced reading's first sentence; its full text and source
      // remain in the independently scrolling details below.
      query('[data-eu-subject-takeaway]').textContent=layer.field==='industry'&&industrySector()==='services'&&europeIndustryServiceSources[feature.id]?europeIndustryServiceSources[feature.id].body.split('。')[0]+'。':layer.id==='density'&&feature.name==='ベルリン'
        ? berlinDensityReading.overview
        : 'overview' in feature
        ? feature.overview
        : 'body' in feature
        ? feature.body.match(/^.*?[。！？]/u)?.[0]??feature.body
        : `${countries.find(c=>c.code===feature.country)?.name}の${feature.capital?'首都':'都市'}です。都市の点は位置を示し、人口の大小を表すものではありません。`;
    }
    const overview=query<HTMLButtonElement>('[data-eu-overview]');
    overview.hidden=!(layer.id==='hubs'&&state.industryGroup)&&!farm.item&&!feature&&!europeReligionNationalProfile(state.feature??'')&&!europeReligionRegionalEvidence.some(item=>item.id===state.feature)&&!['forest','treecover','dairy'].includes(layer.id);
    overview.textContent=layer.field==='agriculture'?`← ${farm.genre?europeFarmingGenres[farm.genre].title:'林業'}の全体表示`:`← ${layer.title}の概論`;
    const hiddenNote=query<HTMLElement>('[data-eu-hidden-note]');
    hiddenNote.hidden=!farm.item||farm.selectedVisible;
    hiddenNote.textContent=farm.item?`${farm.item.kind==='crop'?'作物':'畜産'}の表示がオフのため、${farm.item.name}の分布は非表示です。説明の選択は維持しています。`:'';
    const single=query<HTMLButtonElement>('[data-eu-single]');single.hidden=layer.id==='hubs'?!state.industryGroup||!!state.industryOnly:!farm.item||farm.single;
    single.textContent=layer.id==='hubs'&&state.industryGroup?`${state.industryGroup}のみの表示に切り替える`:farm.item?`${farm.item.name}のみの表示に切り替える`:'';
    query<HTMLElement>('[data-eu-return-multi]').hidden=layer.id==='hubs'?!state.industryOnly:!farm.single;
    // Process steps of the chosen industry group, listed in the reader; the map marks the same places ①②.
    const chain=query<HTMLElement>('[data-eu-process-chain]');
    const chainLinks=layer.id==='hubs'&&state.industryGroup?europeProcessLinks.filter(link=>(europeIndustryMembership[link.from]??[]).includes(state.industryGroup!)&&europeIndustryInSector(link.from,industrySector())&&europeIndustryInSector(link.to,industrySector())):[];
    chain.hidden=!chainLinks.length;chain.replaceChildren();
    if(chainLinks.length){
      const heading=document.createElement('h3');heading.className='eu-reader-section-label';heading.textContent='工程のつながり';chain.append(heading);
      const step=(id:string,mark:string)=>{const button=document.createElement('button');button.type='button';button.dataset.euProcessPlace=id;button.setAttribute('aria-pressed',String(state.feature===id));button.textContent=`${mark} ${europeIndustrySiteLabels[id]??''}｜${config.readings.find(r=>r.id===id)?.name??id}`;button.addEventListener('click',()=>selectFeature(id));return button;};
      for(const link of chainLinks){
        const row=document.createElement('div'),arrow=document.createElement('span'),evidence=document.createElement('p');
        row.className='eu-process-row';row.dataset.euProcessRow=link.from+'>'+link.to;
        arrow.className='eu-process-arrow';arrow.textContent='→';arrow.setAttribute('aria-label','から');
        evidence.className='eu-process-evidence';evidence.textContent=link.evidence;
        row.append(step(link.from,'①'),arrow,step(link.to,'②'),evidence);chain.append(row);
      }
      const caveat=document.createElement('p');caveat.className='eu-data-note';caveat.textContent='地図上の①②は同じ番号の場所です。工程の順番を示し、輸送経路や取引量は表しません。';chain.append(caveat);
    }
    query<HTMLElement>('[data-eu-climate-statistics]').hidden=!climateReader()||!state.city;
    query<HTMLElement>('[data-eu-farming-statistics]').hidden=layer.field!=='agriculture';
    query<HTMLElement>('[data-eu-industry-statistics]').hidden=layer.field!=='industry';
    all<HTMLElement>('[data-eu-industry-evidence]').forEach(panel=>{
      const group=normaliseEuropeIndustryGroup(panel.dataset.euIndustryEvidence);
      panel.hidden=layer.field!=='industry'||!group||(state.industryGroup?group!==state.industryGroup:!europeIndustrySectorCopy[industrySector()].groups.includes(group));
    });
    const forestryStatistics=['forest','treecover'].includes(layer.id);
    query<HTMLElement>('[data-eu-verified-agriculture]').hidden=forestryStatistics;
    const selectedTopic=farm.item?.id??(layer.id==='dairy'?'dairy':'');
    query<HTMLElement>('[data-eu-verified-overview]').hidden=!!selectedTopic;
    all<HTMLElement>('[data-eu-verified-topic]').forEach(panel=>{panel.hidden=panel.dataset.euVerifiedTopic!==selectedTopic;});
    const hasNationalTopic=!!selectedTopic&&europeFarmAvailableMetrics(selectedTopic).length>0;
    query<HTMLElement>('[data-eu-topic-country-control]').hidden=!hasNationalTopic;
    topicCountrySelect.value=hasNationalTopic?state.place:'';
    query<HTMLElement>('[data-eu-verified-wood]').hidden=!forestryStatistics;
    const nationalDetail=hasNationalTopic&&!!state.place;
    const farmNumbers=query<HTMLElement>('[data-eu-farm-numbers]');
    farmNumbers.hidden=!forestryStatistics&&!nationalDetail;
    farmNumbers.classList.toggle('is-topic-country',nationalDetail);
    const statisticsName=farm.item?.name??(layer.id==='dairy'?'牛の生乳':['forest','treecover'].includes(layer.id)?'林業':'農畜産物（3ジャンル共通）');
    query('[data-eu-statistics-title]').textContent=statisticsName+'の統計';
    all<HTMLElement>('[data-eu-statistics-item]').forEach(el=>{el.textContent=statisticsName;});
    query('#eu-farm-numbers-title').textContent=nationalDetail?statisticsName+'の国別数値・推移':'生産・飼養・木材の国別数量';
    syncAgroStatistics(root,{country:state.place??'',topic:state.layer,active:subject().field==='agriculture',year:state.farmYear??2024});
    void farmStatistics.update(nationalDetail?{...state,farmYear:undefined,farmCompare:undefined}:state);
    query<HTMLElement>('[data-eu-subject-intro]').hidden=!!feature;
    const card=query<HTMLElement>('[data-eu-feature-card]');card.replaceChildren();card.hidden=!feature;
    if(feature){
      if(!(layer.id==='density'&&feature.name==='ベルリン')){const heading=document.createElement('h3');heading.textContent=feature.name;card.append(heading);}
      const add=(text:string)=>{const p=document.createElement('p');p.textContent=text;card.append(p);};
      if(layer.field==='industry'){const relation=europeIndustrySiteRelations[feature.id]?.[industrySector()];if(relation)add(relation);}
      if(layer.id==='density'&&feature.name==='ベルリン'){
        add(berlinDensityReading.reason);
        const a=document.createElement('a');a.href=berlinDensityReading.source;a.textContent='ベルリン・ブランデンブルク統計局：2022年国勢調査の都市・周辺の人口密度';a.className='eu-source-link';card.append(a);
        add('地図の格子はGHSLの2020年推計です。上の出典の2022年市町村平均とは年と集計範囲が異なります。');
      }else if('overview' in feature){
        add(feature.explanation);
        const a=document.createElement('a');a.href=feature.source;a.textContent=feature.sourceLabel;a.className='eu-source-link';card.append(a);
        if('explanationSource' in feature&&feature.explanationSource){const source=document.createElement('a');source.href=feature.explanationSource;source.textContent='成り立ち・仕組みの資料';source.className='eu-source-link';card.append(source);}
      }else if('body' in feature){const service=layer.field==='industry'&&industrySector()==='services'?europeIndustryServiceSources[feature.id]:undefined;add(service?.body??feature.body);const a=document.createElement('a');a.href=service?.url??feature.source;a.textContent=(service?.label??feature.sourceLabel)+' · '+feature.period;a.className='eu-source-link';card.append(a);}
      else add(`${countries.find(c=>c.code===feature.country)?.name}の${feature.capital?'首都':'都市'}です。都市の点は位置を示し、人口の大小を表すものではありません。`);
    }
    const details=query<HTMLDetailsElement>('.eu-reader-body');
    // Keep the climate overview's long explanation in the same independent
    // reading area as the selected station, below its plot and sourced reading.
    const readerHost=query<HTMLElement>(climateReader()?'[data-eu-climate-reader]':'[data-eu-subject-reader]');
    readerHost.append(details);
    // The comparison menu follows the explanation in every subject. Culture
    // has its own reader, so move the same menu there when it is active.
    const comparisonAux=query<HTMLElement>('[data-eu-comparison-aux]');
    (cultureActive()?cultureReader:readerHost).append(comparisonAux);
    // Named source readings stay immediately available; the overview's methods
    // are secondary to the key statement and genuine comparison entries.
    details.open=true;
    const country=countries.find(c=>c.code===state.place);
    query<HTMLElement>('[data-eu-country-reader]').hidden=!country||layer.field==='nature'||layer.field==='industry'&&!isEuropeIndustryCountry(country.code);
    if(layer.field==='industry')query<HTMLDetailsElement>('[data-eu-country-reader]').open=!!industryCountry;
    query('[data-eu-country-title]').textContent=country?country.name+'の国全体の数値':'';
    const panel=query('[data-eu-national-values]');panel.replaceChildren();
    const preferred=layer.field==='population'?Array.from(new Set([...(layer.indicator?[layer.indicator]:[]),'population','urban'])):layer.field==='industry'?['manufacturing','industry','services']:['forest','agrishare'];
    if(country&&layer.field!=='nature')for(const id of preferred){const ind=config.statistics.indicators.find(i=>i.id===id)!;const value=ind.values[country.code]?.['2023'];const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd'),a=document.createElement('a');a.href=ind.sourceUrl;a.textContent=ind.label;dt.append(a);dd.textContent=value==null?'データなし':value.toLocaleString('ja-JP',{maximumFractionDigits:id==='population'?0:2})+' '+ind.unit;row.append(dt,dd);panel.append(row);}
  }

  function updateComparison() {
    const source=readEuropeReturn(new URL(location.href).searchParams.get('europeReturn')??'',countries,ids);
    const layer=subject(),panel=query<HTMLElement>('[data-eu-comparison-context]');
    const focus=comparisonFocus();
    const focusPanel=query<HTMLElement>('[data-eu-farming-comparison-focus]');
    focusPanel.hidden=!focus;
    root!.classList.toggle('has-eu-farming-focus',!!focus);
    query<HTMLElement>('.eu-reader-summary').hidden=!!focus;
    if(focus)focusPanel.querySelector('details')!.append(comparisonDetails);
    else comparisonDetailsHome.after(comparisonDetails);
    const focusValue=query<HTMLElement>('[data-eu-farming-focus-value]');
    focusValue.hidden=!focus||!layer.grid||layer.id==='drainage';
    if(focus){
      query('[data-eu-farming-focus-description]').textContent=focus.description;
      query('[data-eu-farming-focus-scope]').textContent=`${focus.period}。${focus.question}`;
      const sources=query('[data-eu-farming-focus-sources]');sources.replaceChildren();
      for(const source of focus.sources){const a=document.createElement('a');a.href=source.url;a.textContent=source.label;a.className='eu-source-link';sources.append(a);}
      if(layer.grid&&layer.id!=='drainage')void showFocusValue();
    }else focusRequest++;
    panel.hidden=!source;root!.classList.toggle('has-eu-comparison',!!source);
    const links=query<HTMLElement>('[data-eu-comparison-links]');links.replaceChildren();
    for(const item of europeComparisonLinks(state)) {
      const a=document.createElement('a');a.href=europeComparisonUrl(new URL(location.href),state,item).href;a.textContent=item.label;a.title=item.question;a.dataset.euComparisonLink=item.id;links.append(a);
    }
    query<HTMLElement>('[data-eu-comparison-aux]').hidden=links.childElementCount===0;
    if(source) {
      const sourceLayer=config.layers.find(l=>l.id===(source.layer==='overlay'?(source.returnLayer==='climate'?'wheat':source.returnLayer):source.layer))!;
      const current=climateReader()?cities.find(c=>c.id===state.city)?.name:visibleFeatures().find(f=>f.id===state.feature&&featureVisible(f.id))?.name;
      query('[data-eu-comparison-heading]').textContent=`${europeComparisonSourceLabel(source)} × ${focus?.title??current??layer.title}`;
      query('[data-eu-comparison-question]').textContent=europeComparisonQuestion(source,layer.id,state.city,state.feature,focus?.id,state.basin);
      const back=query<HTMLAnchorElement>('[data-eu-comparison-return]');back.href=europeNamedReturnUrl(new URL(location.href),source).href;back.textContent=`${europeComparisonSourceLabel(source)}の元の選択へ戻る`;
      const originalFarm=farmingPresentation(source,farmingItems);
      query('[data-eu-comparison-scope]').textContent=originalFarm.active
        ? `${sourceLayer.period}。元格子から主な集中域を抽出した概略の面で、農場や全生産域の境界ではありません。品目別の色や面積を数量比較には使いません。`
        : `${sourceLayer.period} · ${sourceLayer.unit}。${sourceLayer.note}`;
      const originalCredit=query<HTMLElement>('[data-eu-comparison-attribution]');originalCredit.hidden=!sourceLayer.attribution;originalCredit.textContent=sourceLayer.attribution??'';
      const originalLicence=query<HTMLAnchorElement>('[data-eu-comparison-licence]');originalLicence.hidden=!sourceLayer.licence;originalLicence.href=sourceLayer.licence??sourceLayer.source;
      const attribution=query<HTMLAnchorElement>('[data-eu-comparison-source]');attribution.href=originalFarm.active?new URL(location.pathname.split('/atlas/europe/')[0]+'/assets/atlas/europe/farming-overview-v2/manifest.json',location.origin).href:sourceLayer.source;attribution.textContent=originalFarm.active?'元分布の出典・抽出方法':'元の図の原典';
    }
    renderEuropeOrigin(root!,source,layer,config,map);
    // The original concentration key belongs immediately under its overlay.
    // Basin controls remain available below, without displacing that colour key.
    if(focus)query<HTMLElement>('.eu-map-stage').after(query('[data-eu-origin-key]'));
    updateFocusMarker();
  }

  function comparisonFocus(){
    const focus=readEuropeFarmingFocus(location.search,subject().id);
    if(!focus)return undefined;
    const source=readEuropeReturn(new URL(location.href).searchParams.get('europeReturn')??'',countries,ids);
    return source&&europeComparisonLinks(source).some(item=>item.id===focus.id)?focus:undefined;
  }
  async function showFocusValue(){
    const focus=comparisonFocus(),layer=subject(),token=++focusRequest;
    if(!focus||!layer.grid)return;
    const target=query<HTMLElement>('[data-eu-farming-focus-value]');
    target.textContent='比較地点の格子を確認しています…';
    try{
      const values=await gridValues(layer);
      if(token!==focusRequest||comparisonFocus()?.id!==focus.id)return;
      while(valueCache.size>3)valueCache.delete(valueCache.keys().next().value!);
      const cell=layer.gridType==='display'?displayCell(values,[...focus.point],layer.nodata):wheatCell(values,[...focus.point]);
      const text=!cell||cell.value===null?'データなし':`${cell.value.toLocaleString('ja-JP',{maximumFractionDigits:1})} ${layer.valueUnit??layer.unit}`;
      target.textContent=`比較地点：${text}（${layer.period}）${cell?` · ${layer.gridType==='display'?'表示':'原'}格子中心 ${cell.center[1].toFixed(3)}°N, ${cell.center[0].toFixed(3)}°E`:''}`;
    }catch{
      if(token===focusRequest)target.textContent='比較地点の数値を取得できませんでした。表示を切り替えると再確認します。';
    }
  }
  function updateFocusMarker(){
    updatePointMarker();
    const marker=query<HTMLElement>('[data-eu-farming-focus-marker]'),focus=comparisonFocus();
    marker.hidden=!focus;
    if(!focus)return;
    const stage=query<HTMLElement>('.eu-map-stage').getBoundingClientRect();
    let position:{x:number;y:number};
    if(map&&liveMap.classList.contains('is-ready'))position=map.project([...focus.point] as [number,number]);
    else {
      const matrix=staticMap.getScreenCTM();if(!matrix){marker.hidden=true;return;}
      const [x,y]=project([...focus.point]),point=new DOMPoint(x,y).matrixTransform(matrix);
      position={x:point.x-stage.left,y:point.y-stage.top};
    }
    if(position.x<0||position.y<0||position.x>stage.width||position.y>stage.height){marker.hidden=true;return;}
    marker.style.left=`${position.x}px`;marker.style.top=`${position.y}px`;
    query('[data-eu-farming-focus-point-label]').textContent=focus.pointLabel;
  }

  function updatePointMarker(){
    query<HTMLElement>('[data-eu-selected-point]').hidden=true;
  }

  function layers() {
    const layer=subject(),farm=farmingView();
    const guideVisible=layer.id==='terrain';
    query<SVGGElement>('[data-eu-terrain-guides]').style.display=guideVisible?'':'none';
    if(map?.getLayer('eu-terrain-guides'))map.setLayoutProperty('eu-terrain-guides','visibility',guideVisible?'visible':'none');
    const riverVisible=['water','drainage'].includes(layer.id);
    query<SVGGElement>('[data-eu-major-rivers]').style.display=riverVisible?'':'none';
    const selectedRiver=state.layer==='drainage'?(state.riverBasin??europeMainRiverForBasin(state.basin)?.id):state.feature;
    const displayedRiverIds=['rhine','danube','seine','thames','don','volga','ural',state.feature??''];
    all<SVGPathElement>('[data-eu-major-river],[data-eu-major-river-hit]').forEach(path=>{path.style.display=displayedRiverIds.includes((path.dataset.euMajorRiver??path.dataset.euMajorRiverHit)! )?'':'none';});
    for(const id of ['eu-major-rivers','eu-major-river-hit'])if(map?.getLayer(id))map.setFilter(id,['in',['get','id'],['literal',displayedRiverIds]]);
    query<SVGGElement>('[data-eu-water-lakes]').style.display=riverVisible?'':'none';
    for(const id of ['eu-water-lakes','eu-water-lakes-outline'])if(map?.getLayer(id))map.setLayoutProperty(id,'visibility',riverVisible?'visible':'none');
    for(const id of ['eu-major-rivers','eu-major-river-hit'])if(map?.getLayer(id))map.setLayoutProperty(id,'visibility',riverVisible?'visible':'none');
    if(map?.getLayer('eu-major-rivers'))map.setPaintProperty('eu-major-rivers','line-width',['case',['==',['get','id'],selectedRiver??''],4,2.5]);
    all<SVGPathElement>('[data-eu-major-river]').forEach(path=>{path.style.strokeWidth=selectedRiver===path.dataset.euMajorRiver?'4':'2.5';});
    query<HTMLElement>('[data-eu-river-note]').hidden=!riverVisible;
    const climateVisible = state.layer === 'climate'||state.layer==='overlay', wheatVisible = layer.id==='wheat'&&!farm.active;
    query<SVGGElement>('[data-eu-climate-water]').style.display=climateVisible||state.layer==='water'?'':'none';
    for(const id of ['climate-water','climate-water-outline'])if(map?.getLayer(id))map.setLayoutProperty(id,'visibility',climateVisible||state.layer==='water'?'visible':'none');
    for (const [name, visible, url] of [['climate', climateVisible, config.climate], ['wheat', wheatVisible, config.wheat]] as const) {
      const svgImage = query<SVGImageElement>(`[data-eu-${name}-image]`);
      svgImage.style.display = visible ? '' : 'none';
      if (visible && !svgImage.getAttribute('href')) svgImage.setAttribute('href', url);
      const opacity = name === 'wheat' && state.layer === 'overlay' ? .62 : 1;
      svgImage.style.opacity = String(opacity);
      query<HTMLElement>(`[data-eu-${name}-legend]`).hidden = !visible;
      if (map?.getLayer('land')) {
        if (visible && !map.getSource(name)) {
          map.addSource(name, { type: 'image', url, coordinates: [[-25, 73], [65, 73], [65, 32], [-25, 32]] });
          map.addLayer({ id: name, type: 'raster', source: name, paint: { 'raster-opacity': opacity, 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } }, name === 'climate' && map.getLayer('wheat') ? 'wheat' : 'context');
        }
        if (map.getLayer(name)) { map.setLayoutProperty(name, 'visibility', visible ? 'visible' : 'none'); map.setPaintProperty(name, 'raster-opacity', opacity); }
      }
    }
    const custom=layer.id!=='wheat'&&layer.id!=='climate'&&!farm.active;
    const image=query<SVGImageElement>('[data-eu-subject-image]');
    image.style.display=custom&&layer.image?'':'none';image.style.opacity=state.layer==='overlay'?'.62':'1';
    if(custom&&layer.image&&image.getAttribute('href')!==layer.image)image.setAttribute('href',layer.image);
    if(map?.getLayer('land')){
      const next=custom&&layer.image?layer.id:'';
      if(loadedSubject!==next){if(loadedSubject){map.removeLayer('subject-'+loadedSubject);map.removeSource('subject-'+loadedSubject);}loadedSubject=next;
        if(next){map.addSource('subject-'+next,{type:'image',url:layer.image!,coordinates:[[-25,73],[65,73],[65,32],[-25,32]]});map.addLayer({id:'subject-'+next,type:'raster',source:'subject-'+next,paint:{'raster-resampling':'nearest','raster-fade-duration':0}},'context');}}
      if(next)map.setPaintProperty('subject-'+next,'raster-opacity',state.layer==='overlay'?.62:1);
      if(next&&map.getLayer('climate'))map.moveLayer('climate','subject-'+next);
    }
    const indicator=layer.field==='industry'?undefined:config.statistics.indicators.find(i=>i.id===layer.indicator);
    const fills=countries.map(c=>[c.code,indicator?layer.field==='industry'&&!isEuropeIndustryCountry(c.code)?'#edece5':layerColor(layer,indicator.values[c.code]?.['2023']??null):'#edece5'] as const);
    const religionOverview=state.layer==='religion'&&!state.cultureCase;
    const cultureBase=cultureColor(null);
    const religionColor=(code:string)=>religionOverviewMode==='smre'?smreSurfaceColor(code):pewSurfaceColor(code,pewSurfaceGroup);
    root!.dataset.euReligionOverview=religionOverviewMode;
    query<HTMLSelectElement>('[data-eu-religion-country]').value=state.place;
    const pewFills=config.geography.features.filter(feature=>feature.properties.kind==='europe').map(feature=>[feature.properties.code,religionColor(feature.properties.code)??'#d9dcda'] as const);
    all<SVGElement>('[data-eu-shape]').forEach(shape=>{
      shape.style.fill=religionOverview?religionColor(shape.dataset.euShape??'')??'#d9dcda':cultureActive()?cultureBase:indicator?fills.find(([code])=>code===shape.dataset.euShape)?.[1]??'#d9dcda':'transparent';
      // Transparent country interiors must not intercept physical river lines.
      shape.style.pointerEvents=indicator||religionOverview||languageActive()?'auto':'none';
    });
    if(map?.getLayer('land'))map.setPaintProperty('land','fill-color',religionOverview?['match',['get','code'],...pewFills.flat(),'#edece5']:cultureActive()?cultureBase:indicator?['match',['get','code'],...fills.flat(),'#edece5']:'#edece5');
    query<HTMLElement>('.eu-culture-legend').hidden=cultureActive()&&!state.cultureCase;
    query<HTMLElement>('[data-eu-pew-map-key]').hidden=!religionOverview||religionOverviewMode!=='pew';
    query<HTMLElement>('[data-eu-smre-key]').hidden=!religionOverview||religionOverviewMode!=='smre';
    query<HTMLElement>('[data-eu-smre-overview]').setAttribute('aria-pressed',String(religionOverviewMode==='smre'));
    query<HTMLElement>('[data-eu-pew-surface-scale]').hidden=religionOverviewMode!=='pew';
    query<HTMLElement>('[data-eu-pew-surface-note]').hidden=religionOverviewMode!=='pew';
    query<HTMLElement>('[data-eu-pew-surface-key]').hidden=!religionOverview;
    all<HTMLButtonElement>('[data-eu-pew-surface-group]').forEach(button=>button.setAttribute('aria-pressed',String(religionOverviewMode==='pew'&&button.dataset.euPewSurfaceGroup===pewSurfaceGroup)));
    all<HTMLElement>('[data-eu-pew-surface-scale] i').forEach((swatch,index)=>{swatch.style.background=pewSurfaceColors[pewSurfaceGroup][index];});
    paintCulture();
    updateFarmingMap(root,map,config.farmingAreas,config.farmingDominantAreas,config.farmingSecondaryAreas,state);
    query<HTMLElement>('[data-eu-farming-regional-note]').hidden=!['livestock','horticulture'].includes(farm.genre??'');
    query('[data-eu-farming-regional-note]').textContent=farm.genre==='livestock'?'牛の面は乳用・肉用を分けない総数の飼養密度モデルです。豚・鶏・羊もそれぞれの全分布を保持しています。乳牛専用の面は未収録で、全国生乳量や地域の飼養頭数から酪農帯を推測していません。':'果樹・園芸は柑橘類・温帯果樹・その他の野菜の保存済み分布を示します。温帯果樹と野菜は原資料の集合区分で、ブドウ・オリーブ単独の分布ではありません。専用面は未収録です。';
    query<SVGGElement>('[data-eu-farming-shapes]').style.display=farm.active?'':'none';
    query<HTMLElement>('[data-eu-farming-legend]').hidden=!farm.active;
    query<HTMLElement>('[data-eu-inline-farm-key]').hidden=!farm.active;
    if(farm.genre){
      const genre=europeFarmingGenres[farm.genre];
      query('[data-eu-farm-key-title]').textContent=genre.title;
      query('[data-eu-farm-legend-title]').textContent=`${genre.title}の主な${farm.genre==='livestock'?'飼養地域':'栽培域'} · 2020年頃`;
      query('[data-eu-farm-key-note]').textContent='点線＝色面外に続く各品目の集中域';
      query('[data-eu-farm-explanation]').textContent=`${genre.ids.length}品目の集中域を同時に示します。重なる場所では1品目を代表色とし、色面に隠れる別品目の集中域を品目色の点線で残します。代表色は品目間の生産量の順位ではありません。品目を選ぶと、重なりを含む元の全分布の輪郭を強調します。`;
      query('[data-eu-farm-missing]').textContent=genre.missing;
      all<HTMLElement>('[data-eu-farm-key-item]').forEach(item=>{item.hidden=!genre.ids.some(id=>id===item.dataset.euFarmKeyItem);});
    }
    query<HTMLElement>('[data-eu-farming-list]').hidden=layer.field!=='agriculture';
    query<HTMLElement>('[data-eu-farming-ranking-note]').hidden=['forest','treecover'].includes(layer.id);
    all<HTMLElement>('[data-eu-farming-children]').forEach(section=>{section.hidden=section.dataset.euFarmingChildren!==(farm.genre??'forest');});
    query<HTMLElement>('[data-eu-city-list]').hidden=!climateReader();
    query<HTMLElement>('[data-eu-water-options]').hidden=!['water','precipitation','drainage'].includes(state.layer);
    const places=visibleFeatures().filter(p=>featureVisible(p.id));
    query<HTMLElement>('[data-eu-feature-list]').hidden=!places.length||layer.field==='nature';
    const choices=query('[data-eu-feature-options]');choices.replaceChildren();
    if(layer.field==='population'||layer.field==='industry'){
      const select=document.createElement('select');select.setAttribute('aria-label',layer.field==='industry'?'産業拠点の解説を選ぶ':'人口地図の都市を選ぶ');select.dataset.euFeatureChoice='';
      const prompt=document.createElement('option');prompt.value='';prompt.textContent=layer.field==='industry'?'地図の拠点を選ぶ':'都市を選ぶ';select.append(prompt);
      for(const place of places){const option=document.createElement('option');option.value=place.id;option.textContent=layer.field==='industry'?europeIndustryGroupsForSite(place.id,industrySector()).join('・')+' · '+place.name:place.name;select.append(option);}
      select.value=state.feature??'';select.addEventListener('change',()=>{if(select.value)selectFeature(select.value);else{delete state.feature;commit(false);}});choices.append(select);
    } else for(const place of places){const button=document.createElement('button');button.type='button';button.textContent=place.name;button.dataset.euFeatureSelect=place.id;button.setAttribute('aria-pressed',String(state.feature===place.id));button.addEventListener('click',()=>selectFeature(place.id));choices.append(button);}
    query<HTMLElement>('[data-eu-subject-legend]').hidden=!custom||cultureActive()||layer.id==='terrain';
    query<HTMLElement>('.eu-culture-legend').hidden=!cultureActive()||religionOverview;
    query('[data-eu-legend-title]').textContent=layer.title+' · '+layer.period+' · '+layer.unit;
    const key=query('[data-eu-legend-items]');key.replaceChildren();
    if(custom){
      const labels=layer.labels??layer.colors?.map((_,i)=>i===0?`${layer.breaks![0]}未満`:i===layer.breaks!.length?`${layer.breaks![i-1]}以上`:`${layer.breaks![i-1]}〜${layer.breaks![i]}未満`)??[];
      const swatch=(color:string,label:string)=>{const d=document.createElement('div'),s=document.createElement('span'),t=document.createElement('span');s.className='eu-swatch';s.style.background=color;t.textContent=label;d.append(s,t);key.append(d);};
      labels.forEach((label,i)=>swatch(layer.colors![i],label));
      if(layer.field==='industry'&&layer.indicator)swatch('#edece5','4か国の統計比較対象外 · 拠点・地域特色で読む');
      if(layer.indicator||layer.grid)swatch(layer.indicator?'#d9dcda':'repeating-linear-gradient(45deg,#fff,#fff 3px,#ccd3cc 3px,#ccd3cc 4px)',layer.id==='precipitation'?'欠測・補間範囲外':'データなし');
    }
    query('[data-eu-layer-note]').textContent=layer.note+(layer.field==='industry'&&layer.indicator?' 色で比べる全国統計はドイツ・イギリス・フランス・イタリアの4か国です。その他の国は拠点と地域特色で読みます。':'');
    const credit=query<HTMLElement>('[data-eu-layer-attribution]');credit.hidden=!layer.attribution;credit.textContent=layer.attribution??'';
    const licence=query<HTMLAnchorElement>('[data-eu-layer-licence]');licence.hidden=!layer.licence;licence.href=layer.licence??layer.source;
    const manifest=query<HTMLAnchorElement>('[data-eu-layer-manifest]');manifest.hidden=!layer.manifest;manifest.href=layer.manifest??layer.source;
    query<HTMLAnchorElement>('[data-eu-layer-source]').href=layer.source;
    query<HTMLElement>('[data-eu-subject-grid]').hidden=layer.id==='wheat'||layer.id==='terrain'||!layer.grid||farm.active&&!farm.selectedVisible;
    query('[data-eu-grid-title]').textContent=(['terrain','contours'].includes(layer.id)?'表示格子の標高 · m':layer.title+' · '+layer.unit)+' · '+layer.period;
    const layerKey=state.layer+'|'+state.returnLayer;
    if(lastLayer!==layerKey){invalidateGridReading();query('[data-eu-subject-result]').textContent='地図を押すと、その位置に対応する格子の数値を表示します。';query('[data-eu-grid-result]').textContent='地図を押すと、その格子に割り当てられた収穫面積（ha）を表示します。';lastLayer=layerKey;}
    query<HTMLElement>('[data-eu-wheat-reading]').hidden = !(layer.id==='wheat'&&(!farm.active||farm.selectedVisible));
    all<HTMLElement>('[data-eu-layer]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.euLayer === state.layer)));
    query('[data-eu-map-title]').textContent = layer.id==='hubs'?europeIndustrySectorCopy[industrySector()].label+'の集積'+(state.industryOnly?` · ${state.industryGroup}のみ`:''):farm.active?(farm.single?farm.item!.name+'のみの分布':europeFarmingGenres[farm.genre!].title+'の主な分布'):layer.title+(state.layer==='overlay'?'と気候を重ねる':'');
    query('#eu-map-label').textContent=layer.title+'。地図の名前から地点を選べます。';
    query<SVGGElement>('[data-eu-static-codes]').style.display=climateVisible||state.layer==='water'?'':'none';
    query<SVGGElement>('[data-eu-static-codes]').removeAttribute('hidden');
    query<SVGGElement>('[data-eu-static-crops]').style.display='none';
    query<SVGGElement>('[data-eu-static-crops]').removeAttribute('hidden');
    void paintDrainage();
  }
  async function showGrid(point: number[], remember = true) {
    const layer=subject(),farm=farmingView();if(!layer.grid||layer.id==='terrain'||farm.active&&!farm.selectedVisible)return;
    const coordinates=normaliseEuropePoint(point);
    if(!coordinates){
      if(remember){
        delete state.point;
        if(layer.id==='drainage'){delete state.basin;delete state.feature;delete state.riverBasin;}
        commit(false,false,false);
        query(layer.id==='wheat'?'[data-eu-grid-result]':'[data-eu-subject-result]').textContent='表示範囲外です。';
      }
      return;
    }
    if(remember){
      state.point=coordinates;
      // Render links and the marker before fetching. This render must not start
      // another read, and a click never changes the map's camera.
      commit(false,false,false);
    }
    const request = ++gridRequest;
    const target = query<HTMLElement>(layer.id==='wheat'?'[data-eu-grid-result]':'[data-eu-subject-result]');
    target.textContent = '格子の数値を読み込んでいます…';
    target.setAttribute('aria-busy','true');
    try {
      const values=await gridValues(layer);
      // Keep at most three numeric grids; switching subjects does not accumulate all datasets.
      while(valueCache.size>3)valueCache.delete(valueCache.keys().next().value!);
      const cell = layer.gridType==='display'?displayCell(values,point,layer.nodata):wheatCell(values, point);
      if (!root!.isConnected || request !== gridRequest) return;
      if(layer.id==='drainage'){
        delete state.feature;
        const basin=cell?.value===null?undefined:europeDrainageBasinByIndex(cell?.value);
        delete state.riverBasin;
        if(basin)state.basin=String(basin.HYBAS_ID);else delete state.basin;
        // The fetched section belongs to this click's existing history entry.
        // Replays must never push a new entry or discard forward navigation.
        history.replaceState({},'',writeEuropeState(new URL(location.href),state));
        render(false,false);
        if(!basin)query('[data-eu-basin-summary]').textContent='この表示位置には有効な区画がありません。欠損や表示枠外を推測で補いません。';
      }
      const valueText=!cell||cell.value===null?'データなし':layer.valueLabels?.[cell.value]??`${cell.value>0&&cell.value<.1?'0.1未満（0超）':cell.value.toLocaleString('ja-JP', { maximumFractionDigits: 1 })} ${(layer.valueUnit??layer.unit).replace('収穫面積 ','')}`;
      target.textContent = !cell ? '表示範囲外です。' : `${layer.gridType==='display'?'表示格子':'元格子'}中心 ${cell.center[1].toFixed(3)}°N, ${cell.center[0].toFixed(3)}°E：${valueText}（${layer.period}）`;
      target.removeAttribute('aria-busy');
    } catch (error) { console.warn('Europe grid unavailable', error); valueCache.delete(layer.grid); if (request === gridRequest) { target.textContent = '数値を読み込めませんでした。地図の分布と凡例を確認できます。別の格子を押すと再試行します。'; target.removeAttribute('aria-busy'); } }
  }

  function selectionBounds() {
    if(subject().field==='industry')return [[-12,36],[33,69]] as [[number,number],[number,number]];
    const focus=comparisonFocus();
    if(focus)return [[focus.focusBounds[0],focus.focusBounds[1]],[focus.focusBounds[2],focus.focusBounds[3]]] as [[number,number],[number,number]];
    if(subject().field==='agriculture')return state.farmExtent==='full'||!farmingView().active ? [[frame.west,frame.south],[frame.east,frame.north]] as [[number,number],[number,number]] : europeFarmingInitialBounds;
    const codes = countries.filter(c => state.place ? c.code === state.place : state.region === 'all' || c.region === state.region).map(c => c.code);
    if (state.region === 'all' && !state.place) return subject().field==='population' ? [[-13,35],[48,61]] as [[number,number],[number,number]] : subject().id==='climate' ? [[-13,35],[50,63]] as [[number,number],[number,number]] : ['terrain','contours'].includes(subject().id) ? [[-13,35],[50,65]] as [[number,number],[number,number]] : subject().id==='water' ? [[-13,35],[62,66]] as [[number,number],[number,number]] : subject().id==='drainage' ? [[-13,35],[62,66]] as [[number,number],[number,number]] : subject().id==='precipitation' ? [[-13,37],[48,63]] as [[number,number],[number,number]] : [[-25,32],[65,73]] as [[number,number],[number,number]];
    return visibleBounds(geography.features.filter(f => codes.includes(f.properties.code)).map(f => f.geometry));
  }
  function staticSymbols() {
    const scale=Math.min(staticMap.clientWidth/box[2],staticMap.clientHeight/box[3]);if(!scale)return;
    all<SVGGElement>('[data-eu-point],[data-eu-feature-point]').forEach(g=>{const id=g.dataset.euPoint??g.dataset.euFeaturePoint;const p=[...cities,...features].find(p=>p.id===id);if(!p)return;const [x,y]=project(p.coordinates);g.querySelector('circle')?.setAttribute('r',String(5/scale));const label=g.querySelector('text');label?.setAttribute('x',String(x+9/scale));label?.setAttribute('y',String(y-9/scale));if(label)label.style.fontSize=12/scale+'px';});
  }
  function fit(explicitBounds?:[[number,number],[number,number]]) {
    const onsCulture=cultureActive()&&state.cultureCase==='england-wales-2021';
    const bounds = explicitBounds ?? (onsCulture ? [[-6.5,49.8],[2.2,55.9]] as [[number,number],[number,number]] : cultureActive() ? [[frame.west, frame.south], [frame.east, frame.north]] as [[number,number],[number,number]] : selectionBounds());
    const [left, bottom] = project(bounds[0]);
    const [right, top] = project(bounds[1]);
    const width = Math.max(right - left, 24), height = Math.max(bottom - top, 24);
    const margin=['climate','water','terrain','contours'].includes(subject().id)?.035:.12;
    box = [left-width*margin,top-height*margin,width*(1+2*margin),height*(1+2*margin)];
    if (cultureActive()&&!onsCulture || subject().field!=='agriculture'&&state.region === 'all' && !state.place&&!comparisonFocus()&&!['industry','population'].includes(subject().field)&&!['climate','water','drainage','precipitation','terrain','contours'].includes(subject().id) || subject().field==='agriculture'&&!comparisonFocus()&&(state.farmExtent==='full'||!farmingView().active)) box = [0, 0, frame.width, frame.height];
    else if(subject().field==='agriculture'&&!comparisonFocus()) box = [left-width*.04,top-height*.04,width*1.08,height*1.08];
    staticMap.setAttribute('viewBox', box.join(' '));
    staticSymbols();
    map?.fitBounds(bounds, { padding: {top:20,bottom:42,left:14,right:14}, maxZoom: 7, duration: reduced ? 0 : 450 });
    annotations.refresh();
    positionRegionalEvidence();
    positionPrecipitationLabels();
    positionTerrainLabels();
    positionRiverLabels();
    updateFocusMarker();
  }
  function render(refit = false, restorePoint = true) {
    query<HTMLElement>('[data-eu-farm-candidates]').hidden=true;
    const currentField=fields.find(field=>field.id===subject().field)!;
    query('[data-eu-field-label]').textContent=currentField.label;
    query('[data-eu-field-kicker]').textContent='EUROPE · '+currentField.id.toUpperCase();
    query('[data-eu-field-heading]').textContent=europeFieldHeadings[currentField.id];
    query<HTMLElement>('.eu-workspace').dataset.field=currentField.id==='nature'?'natural':currentField.id;
    all<HTMLElement>('[data-eu-topic-field]').forEach(group=>{group.hidden=group.dataset.euTopicField!==currentField.id;});
    const topic=subject().id;
    root!.classList.toggle('is-eu-water-reading',topic==='water');
    query<HTMLElement>('[data-eu-terrain-guide-note]').hidden=topic!=='terrain';
    query<HTMLElement>('[data-eu-culture-host]').hidden=!cultureActive();
    cultureControlsHost.hidden=!cultureActive()||topic==='religion';
    religionSupplement.hidden=topic!=='religion';
    (topic==='religion'?supplementControls:cultureControlsHost).append(cultureControls);
    if(topic==='religion'&&state.cultureCase)religionSupplement.open=true;
    root!.classList.toggle('is-eu-culture-reading',cultureActive());
    if(cultureActive()){
      if(cultureReader.dataset.cultureTopic!==topic)culture.setTopic(topic as 'ethnicity'|'religion');
      const previous=culture.readState();
      if(['cultureCase','cultureCategory','cultureArea'].some(key=>state[key as keyof EuropeState]!==undefined&&state[key as keyof EuropeState]!==previous[key as keyof typeof previous]))culture.applyState(state);
      Object.assign(state,culture.readState());
      if(!cultureRunning){cultureRunning=true;culture.setActive(true);}
      const selected=cultureSelection(culture.readState(),topic as 'ethnicity'|'religion');
      if(selected.state.cultureCase)query('[data-culture-takeaway]').textContent=selected.censusCase.grain==='LAD'?'イングランド・ウェールズで自己申告分類の地域差を読む事例です。欧州全域の分布ではありません。':'クロアチアの自己申告分類を全国値で読む事例です。行政区と同じ粒度では比較しません。';
    }else if(cultureRunning){cultureRunning=false;culture.setActive(false);}
    cultureOverview.render(cultureActive(),topic==='religion'?'religion':'ethnicity',state.cultureCase??'',religionOverviewMode);
    if(topic==='religion'&&!state.cultureCase&&religionOverviewMode==='smre'){
      query('[data-culture-kicker]').textContent='欧州45か国の宗派・宗教の広域比較';
      query('[data-culture-takeaway]').textContent='北欧のプロテスタント、南西欧のカトリック、東欧の正教会、南東欧のイスラム教など、国別の構成を1枚で比較します。色は各国の最大分類、全国構成は右の説明に保持します。全国値は右の説明で確認します。国内の宗派・無所属の実分布は未収録です。';
      query('[data-culture-overview]').textContent='解説：宗教構成には歴史的な教会圏、宗教改革、南東欧の歴史、社会変化と移住が関わります。色面はSMREの過去の国別推計で、現在の個人の信仰や宗派の領土を示すものではありません。';
      query('[data-culture-year]').textContent='SMRE 2010期（原観測2006–2015年）・01/2018版';
      query('[data-culture-grain]').textContent='国別比較 · 45か国';
      query('[data-culture-note]').textContent='国別の最大分類を比較する広域図です。全国値から国内の分布を推測していません。最大分類が35%未満のドイツは分散として表示します。地方統計は国選択後に別掲します。';
      query('[data-culture-map-status]').textContent='SMREの国別推計を表示。国内差は各国の地域資料で別に確認します。';
    }
    query<HTMLButtonElement>('[data-culture-fit]').hidden=topic==='religion'&&!state.cultureCase;
    if(topic==='religion'&&!state.cultureCase&&religionOverviewMode==='pew'){
      query('[data-culture-takeaway]').textContent='概説：国別の2020年推計ではキリスト教・イスラム教・宗教的無所属などの構成が国ごとに異なります。宗派を区別する広域図は「宗派・宗教の広域図」で表示できます。';
      query('[data-culture-year]').textContent='Pew 2020年国別推計';
      query('[data-culture-grain]').textContent='国別比較 · 40か国';
      query('[data-culture-note]').textContent='Pewの7分類を国単位で比較します。キリスト教内の宗派や国内差はこの色面には含みません。国勢調査の地方統計は別の原表です。';
      query('[data-culture-map-status]').textContent='Pew 2020年の国別推計。灰色は未掲載で0%ではありません。';
    }
    cultureOverview.renderEvidence(cultureActive()&&topic==='religion'&&!state.cultureCase,state.feature,state.place);
    const selectedTopic=currentField.id==='agriculture'?(['forest','treecover'].includes(topic)?'treecover':europeFarmingGenreForLayer(topic)??'crops'):currentField.id==='population'?(cultureActive()||languageActive()?topic:'density'):['precipitation','drainage'].includes(topic)?'water':topic;
    all<HTMLElement>('[data-eu-topic]').forEach(button=>{
      const industryGroup=normaliseEuropeIndustryGroup(button.dataset.euIndustryGroup);
      const selected=button.closest('[data-eu-water-options]')?topic:selectedTopic;
      const sector=normaliseEuropeIndustrySector(button.dataset.euIndustrySector);
      if(industryGroup)button.hidden=topic==='hubs'&&!europeIndustrySectorCopy[industrySector()].groups.includes(industryGroup);
      const active=sector?topic==='hubs'&&industrySector()===sector:industryGroup?topic==='hubs'&&state.industryGroup===industryGroup:button.dataset.euTopic===selected&&!(topic==='hubs'&&state.industryGroup);
      button.setAttribute('aria-pressed',String(active));
      if(button.getAttribute('role')==='tab'){
        button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;
      }
    });
    all<HTMLElement>('[data-eu-industry-key-item]').forEach(item=>{item.hidden=!europeIndustrySectorCopy[industrySector()].groups.includes(normaliseEuropeIndustryGroup(item.dataset.euIndustryKeyItem)!);});
    query<HTMLElement>('[data-eu-inline-industry-key]').hidden=topic!=='hubs';
    query<HTMLElement>('[data-eu-industry-product-menu]').hidden=topic!=='hubs';
    query<HTMLElement>('[data-eu-industry-menu-selection]').textContent=state.industryGroup??'分野全体';
    query<HTMLElement>('.eu-map-stage').dataset.euIndustryMapSector=topic==='hubs'?industrySector():'';
    all<HTMLSelectElement>('[data-eu-layer-choice]').forEach(select=>{
      const irrelevant=cultureActive()&&select.dataset.euLayerChoice==='population';
      select.closest('label')!.hidden=irrelevant;select.disabled=irrelevant;
      if(!irrelevant)select.value=select.dataset.euLayerChoice===currentField.id?topic:select.options[0].value;
    });
    document.title=`欧州の${currentField.label}｜Insight Journal`;
    const canonical=writeEuropeState(new URL(location.href),state);
    if(canonical.pathname!==location.pathname||(cultureActive()||languageActive()||state.layer==='contours')&&canonical.href!==location.href)history.replaceState({},'',canonical);
    query<HTMLElement>('[data-eu-region-host]').hidden=currentField.id==='industry';
    query<HTMLElement>('[data-eu-industry-scope-host]').hidden=true;
    query<HTMLElement>('[data-eu-industry-scope-note]').hidden=currentField.id!=='industry';
    query<HTMLSelectElement>('[data-eu-industry-scope]').value=isEuropeIndustryCountry(state.place)?`country:${state.place}`:`region:${state.region}`;
    const active = [state.city];
    const place = countries.find(c => c.code === state.place);
    query('[data-eu-focus]').textContent = `${place?.name ?? regionNames[state.region]} · ${subject().period}${state.place === 'RUS' ? subject().indicator?' · 数値はロシア全土':' · 地図は表示枠内のみ' : ''}`;
    if(cultureActive())query('[data-eu-focus]').textContent=topic==='religion'&&!state.cultureCase?`${countries.find(c=>c.code===state.place)?.name??'欧州全体'} · ${religionOverviewMode==='smre'?'SMRE 2010期の宗派・宗教':'Pew 2020年国別推計'}`: `${cultureSelection(culture.readState(),topic as 'ethnicity'|'religion').area?.name ?? '欧州全体・地域未選択'} · 2021年国勢調査`;
    if(languageActive())query('[data-eu-focus]').textContent=`${place?.name??regionNames[state.region]} · 主言語資料はEngland/Walesのみ`;
    all<HTMLButtonElement>('[data-eu-region]').forEach(button => {
      button.setAttribute('aria-pressed',String(!cultureActive()&&button.dataset.euRegion===state.region));
      button.disabled=cultureActive();
      button.title=cultureActive()?'この事例の表示範囲は地図下の「事例」で選びます。':'';
    });
    all<SVGElement>('[data-eu-shape]').forEach(shape => shape.classList.toggle('is-selected', shape.dataset.euShape === state.place));
    all<HTMLElement>('[data-city-card]').forEach(card => { card.hidden = !active.includes(card.dataset.cityCard!); card.style.order = String(active.indexOf(card.dataset.cityCard!)); });
    all<HTMLElement>('[data-city-reading]').forEach(card=>{card.hidden=card.dataset.cityReading!==state.city;});
    all<HTMLElement>('[data-eu-city-select]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.euCitySelect===state.city)));
    query<HTMLSelectElement>('[data-eu-city-choice]').value=state.city;
    const city=cities.find(city=>city.id===state.city);
    query<HTMLElement>('[data-eu-climate-overview]').hidden=!!city;
    query('#eu-city-heading').textContent=city?`${city.name}の雨温図`:'欧州の気候分布';
    query<HTMLElement>('[data-eu-capital-missing]').hidden=!!city||!place;
    query('[data-eu-capital-missing]').textContent=`対象国：${place?.name??'未選択'}。首都の観測値は未収録です。地図下の都市一覧から、収録済みの観測地点を選べます。`;
    query<HTMLElement>('[data-eu-climate-statistics-link]').hidden=!city;
    all<SVGElement>('[data-eu-point]').forEach(point => {point.classList.toggle('is-active', active.includes(point.dataset.euPoint!));point.style.display=climateReader()?'':'none';point.removeAttribute('hidden');});
    all<SVGElement>('[data-eu-feature-point]').forEach(p=>{p.style.display=featureVisible(p.dataset.euFeaturePoint!)?'':'none';p.removeAttribute('hidden');p.classList.toggle('is-active',p.dataset.euFeaturePoint===state.feature);});
    if (map?.getLayer('selected')) map.setFilter('selected', ['==', ['get', 'code'], state.place]);
    all<HTMLAnchorElement>('[data-base-map]').forEach(a => { a.href = writeEuropeState(new URL(a.href), state).href; });
    all<HTMLAnchorElement>('[data-eu-field]').forEach(a => { a.href = writeEuropeState(new URL(a.href), { ...state, layer: a.dataset.euField! }).href;if(a.dataset.euField===currentField.initial)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current'); });
    layers();
    void updateLanguage();
    updateReader();
    updateComparison();
    if(!state.point){
      query('[data-eu-subject-result]').textContent='地図を押すと、その位置に対応する格子の数値を表示します。';
      query('[data-eu-grid-result]').textContent='地図を押すと、その格子に割り当てられた収穫面積（ha）を表示します。';
    }else if(restorePoint)void showGrid(state.point,false);
    query<HTMLElement>('.eu-read-panel').setAttribute('aria-labelledby',state.layer==='language'?'eu-language-heading':cultureActive()?'eu-culture-reader-title':climateReader()?'eu-city-heading':'eu-subject-title');
    const farm=farmingView();
    const guidance=subject().id==='hubs'?state.industryOnly?`${state.industryGroup}のみ表示中です。右側から全業種へ戻れます。`:'産業を選ぶと同じ業種の拠点を強調します。地図の名前・点から拠点の工程を読めます。':climateReader()?'観測所の平年値 · 1991–2020年':state.layer==='language'?'欧州の位置関係を保ち、ONS 2021年の331自治体の色面をEngland/Walesだけに表示します。右のボタンで対象地域へ拡大できます。':state.layer==='religion'&&!state.cultureCase?religionOverviewMode==='smre'?'SMREの45か国の最大分類を比較します。国を押すと8分類の割合と原資料を右に示します。':'Pewの2020年国別推計を地図上の小さな構成帯で示します。国を押すと7分類の値を右に示します。':cultureActive()?'地図下で事例・分類・行政区を選び、同じ表の総人口に対する割合を読みます。':farm.active?farm.single?`${farm.item!.name}だけを表示中です。元の表示には右側のボタンで戻れます。`:'品目名を選ぶと、その分布全体の輪郭を強調します。重なる場所では候補を選べます。':visibleFeatures().length?'地図の名前を押すと、その場所の説明を表示します。':subject().id==='precipitation'?'地図を押すと、その地点の年降水量を右側に表示します。':subject().id==='terrain'?'地図の山脈・平原・半島・海域の名前と右側の説明を読みます。':subject().grid?'地図を押すと、その位置の値を右側に表示します。':subject().indicator?'国を押すと、画面下部に国全体の数値を表示します。':'地図の凡例と右側の説明を読み比べます。';
    status.textContent=(failed?'簡易地図で表示中。':'')+guidance;
    query<HTMLElement>('[data-eu-statistics]').hidden=all<HTMLElement>('[data-eu-statistics] > *').every(section=>section.hidden);
    all<HTMLElement>('[data-eu-extra-field]').forEach(el=>{el.hidden=el.dataset.euExtraField!==currentField.id;});
    requestAnimationFrame(() => { sizeReader(); map?.resize(); if (refit) fit(); annotations.refresh(); updateReligionMarkers(); positionRegionalEvidence(); positionPrecipitationLabels();  positionTerrainLabels(); positionRiverLabels(); updatePointMarker(); });
  }
  function invalidateGridReading() {
    gridRequest++;
    for(const selector of ['[data-eu-grid-result]','[data-eu-subject-result]']){
      const result=query<HTMLElement>(selector);
      if(result.getAttribute('aria-busy')==='true'||state.layer==='drainage'&&selector==='[data-eu-subject-result]')result.textContent=selector==='[data-eu-grid-result]'?'地図を押すと、その格子に割り当てられた収穫面積（ha）を表示します。':'地図を押すと、その位置に対応する格子の数値を表示します。';
      result.removeAttribute('aria-busy');
    }
  }
  function commit(refit = false, keepFocus = false, restorePoint = true) { invalidateGridReading();const focus=keepFocus?comparisonFocus():undefined;history.pushState({}, '', writeEuropeFarmingFocus(writeEuropeState(new URL(location.href), state),focus?.id)); render(refit,restorePoint); }
  function selectCountry(code: string) {
    if(state.layer==='religion'){
      state.place=smreRow(code)||pew2020EuropeRow(code)?code:'';
      delete state.feature;
      commit(false);
      query<HTMLElement>('.eu-read-panel').scrollTop=0;
      return;
    }
    if(subject().field==='industry'){
      const country=countries.find(c=>c.code===code);if(!country)return;
      state.place=isEuropeIndustryCountry(code)?code:'';state.region=country.region;state.city='';state.compare=[];delete state.feature;commit(false);return;
    }
    const country = countries.find(c => c.code === code);
    state.place = country?.code ?? '';
    if(languageActive())delete state.languageArea;
    if(state.farmCompare){state.farmCompare=state.farmCompare.filter(code=>code!==state.place);if(!state.farmCompare.length)delete state.farmCompare;}
    delete state.feature;
    if (!country){state.region='all';state.city='';state.compare=[];}
    if (country) {
      state.region = country.region;
      state.city=subject().field==='agriculture'||languageActive()?'':defaultEuropeCity(code,ids);state.compare=[];
    }
    commit(subject().field!=='agriculture');
  }
  function selectCity(id: string) {
    if(id===''){state.city='';state.compare=[];delete state.feature;commit(false);return;}
    const city = cities.find(c => c.id === id);
    if (!city) return;
    state.city = id;
    delete state.feature;
    state.compare = [];
    commit(false);
  }
  function returnOverview() {
    if(subject().field==='agriculture'){state.layer=europeFarmingGenreForLayer(state.layer)??'crops';delete state.single;}
    else {delete state.feature;if(subject().id==='hubs'){delete state.industryGroup;delete state.industryOnly;}}
    query<HTMLElement>('[data-eu-farm-candidates]').hidden=true;
    commit(false);
  }
  function mapSelection(point:number[]) {
    if(languageActive())return;
    const farm=farmingView();
    if(!farm.active){if(subject().grid&&subject().id!=='terrain')delete state.feature;void showGrid(point);return;}
    const candidates=farmingAtPoint(config.farmingAreas,point,farm.visible.map(item=>item.id));
    const panel=query<HTMLElement>('[data-eu-farm-candidates]');panel.replaceChildren();panel.hidden=true;
    if(candidates.length===1){if(state.layer!==candidates[0].id)setLayer(candidates[0].id,false);void showGrid(point);return;}
    if(candidates.length>1){
      const text=document.createElement('p');text.textContent='この位置では分布が重なっています。読みたい品目を選んでください。';panel.append(text);
      for(const item of candidates){const button=document.createElement('button');button.type='button';button.textContent=item.name;button.addEventListener('click',()=>{setLayer(item.id,false);void showGrid(point);});panel.append(button);}
      panel.hidden=false;panel.querySelector('button')?.focus({preventScroll:true});
      status.textContent='分布が重なっています。地図下の候補から品目を選んでください。';return;
    }
    if(farm.single)void showGrid(point);
    else if(farm.item)returnOverview();
  }
  function disposeMap() {
    generation++;
    clearTimeout(loadTimer);
    loadedSubject='';
    map?.remove(); map = undefined;
    liveMap.classList.remove('is-ready'); staticMap.style.visibility = 'visible';
  }
  function fallback() {
    disposeMap(); failed = true;
    render(true);
  }
  async function startMap() {
    if (state.render === 'static') { fallback(); return; }
    failed = false;
    const token = ++generation;
    try {
      const [libre] = await Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl.css')]);
      if (token !== generation || state.render === 'static') return;
      libre.setWorkerUrl(workerUrl);
      // Allow vertical letterboxing on phones without forcing Iceland out of view.
      map = new libre.Map({ container: liveMap, style: { version: 8, sources: {}, layers: [{ id: 'ocean', type: 'background', paint: { 'background-color': '#e7eff1' } }] }, bounds: [[-25, 32], [65, 73]], fitBoundsOptions: { padding: 30 }, maxBounds: [[-60, 0], [100, 85]], minZoom: .4, maxZoom: 8, attributionControl: false, scrollZoom: false, dragRotate: false, pitchWithRotate: false, touchPitch: false });
      map.touchZoomRotate.disableRotation();
      loadTimer = setTimeout(() => { if (token === generation) fallback(); }, 15000);
      if (matchMedia('(pointer: coarse)').matches) map.dragPan.disable();
      // The map footer and source sections provide attribution for the local datasets.
      map.on('move',()=>{annotations.refresh(false);updateReligionMarkers();positionRegionalEvidence();positionPrecipitationLabels();positionTerrainLabels();positionRiverLabels();updateFocusMarker();});
      map.on('moveend',()=>{annotations.refresh();updateReligionMarkers();positionRegionalEvidence();positionPrecipitationLabels();positionTerrainLabels();positionRiverLabels();updateFocusMarker();});
      map.on('error', () => { if (!failed && token === generation) fallback(); });
      map.getCanvas().addEventListener('webglcontextlost', fallback, { once: true });
      map.on('load', () => {
        if (token !== generation || !map) return;
        clearTimeout(loadTimer);
        map.addSource('countries', { type: 'geojson', data: geography as any });
        map.addLayer({ id: 'land', type: 'fill', source: 'countries', paint: { 'fill-color': '#edece5' } });
        map.addLayer({ id: 'context', type: 'fill', source: 'countries', filter: ['==', ['get', 'kind'], 'context'], paint: { 'fill-color': '#e9e6dc', 'fill-opacity': .55 } });
        map.addLayer({ id: 'borders', type: 'line', source: 'countries', paint: { 'line-color': '#536a6f', 'line-width': .7 } });
        map.addSource('eu-terrain-guides',{type:'geojson',data:{type:'FeatureCollection',features:europeTerrainGuides.map(guide=>({type:'Feature',properties:{name:guide.name},geometry:{type:'LineString',coordinates:guide.line}}))} as any});
        map.addLayer({id:'eu-terrain-guides',type:'line',source:'eu-terrain-guides',paint:{'line-color':'#574b3c','line-width':1.8,'line-dasharray':[3,2]}},'borders');
        map.addSource('eu-water-lakes',{type:'geojson',data:config.waterLakes as any});
        map.addLayer({id:'eu-water-lakes',type:'fill',source:'eu-water-lakes',paint:{'fill-color':'#91bdd0','fill-opacity':.85}},'borders');
        map.addLayer({id:'eu-water-lakes-outline',type:'line',source:'eu-water-lakes',paint:{'line-color':'#749daa','line-width':.6}},'borders');
        map.addSource('eu-major-rivers',{type:'geojson',data:config.majorRivers as any});
        map.addLayer({id:'eu-major-rivers',type:'line',source:'eu-major-rivers',paint:{'line-color':'#176783','line-width':2.5}},'borders');
        map.addLayer({id:'eu-major-river-hit',type:'line',source:'eu-major-rivers',paint:{'line-color':'#176783','line-opacity':0,'line-width':16}},'borders');
        map.on('click','eu-major-river-hit',event=>{if(['water','drainage'].includes(state.layer)){const id=event.features?.[0]?.properties?.id;if(typeof id==='string')selectFeature(id);}});
        map.addSource('climate-water',{type:'geojson',data:config.climateWater as any});
        map.addLayer({id:'climate-water',type:'fill',source:'climate-water',paint:{'fill-color':'#e7eff1'}});
        map.addLayer({id:'climate-water-outline',type:'line',source:'climate-water',paint:{'line-color':'#8ca6aa','line-width':.7}});
        map.addLayer({ id: 'selected', type: 'line', source: 'countries', filter: ['==', ['get', 'code'], state.place], paint: { 'line-color': '#173c48', 'line-width': 3 } });
        map.on('click', 'land', e => { const code = e.features?.[0]?.properties?.code; if(languageActive()&&map?.getLayer('eu-language-fill')&&map.queryRenderedFeatures(e.point,{layers:['eu-language-fill']}).length)return; if ((subject().indicator||state.layer==='religion'||languageActive()) && countries.some(c => c.code === code)) selectCountry(code); });
        map.on('click','eu-culture-fill',e=>{if(cultureActive()){const code=e.features?.[0]?.properties?.code;if(typeof code==='string')culture.selectArea(code);}});
        map.on('click','eu-language-fill',e=>{if(languageActive()){const code=e.features?.[0]?.properties?.code;if(typeof code==='string')selectLanguageArea(code);}});
        map.on('click', e => { mapSelection([e.lngLat.lng, e.lngLat.lat]); });
        liveMap.classList.add('is-ready'); staticMap.style.visibility = 'hidden'; status.textContent = '地図の名前から地点を選べます。';
        render(true);
      });
    } catch { if (token === generation) fallback(); }
  }
  all<SVGImageElement>('image').forEach(img=>img.addEventListener('error',()=>{if(img.style.display!=='none')status.textContent='地図画像を取得できませんでした。出典・解説・国別の数値は確認できます。主題を選び直すか、通常地図への再試行を使ってください。';}));
  all<SVGPathElement>('[data-eu-major-river],[data-eu-major-river-hit]').forEach(path=>path.addEventListener('click',event=>{if(['water','drainage'].includes(state.layer)){event.stopPropagation();selectFeature((path.dataset.euMajorRiver??path.dataset.euMajorRiverHit)!);}}));
  query<HTMLSelectElement>('[data-eu-industry-scope]').addEventListener('change',event=>{
    const [kind,id]=(event.target as HTMLSelectElement).value.split(':');
    if(kind==='country'&&isEuropeIndustryCountry(id)){selectCountry(id);return;}
    if(kind!=='region'||!Object.hasOwn(regionNames,id))return;
    state.region=id;state.place='';state.city='';state.compare=[];delete state.feature;commit(false);
  });
  all<HTMLElement>('[data-eu-region]').forEach(button => button.addEventListener('click', () => { state.region = button.dataset.euRegion!; state.place = ''; delete state.feature;if(languageActive())delete state.languageArea;commit(subject().field!=='industry'); }));
  query<HTMLSelectElement>('[data-eu-religion-country]').addEventListener('change',event=>selectCountry((event.target as HTMLSelectElement).value));
  query<HTMLButtonElement>('[data-eu-smre-overview]').addEventListener('click',()=>{religionOverviewMode='smre';render(false);});
  all<HTMLButtonElement>('[data-eu-pew-surface-group]').forEach(button=>button.addEventListener('click',()=>{
    const group=button.dataset.euPewSurfaceGroup;
    if(pewSurfaceGroups.includes(group as PewSurfaceGroup)){
      pewSurfaceGroup=group as PewSurfaceGroup;religionOverviewMode='pew';
      render(false);
    }
  }));
  all<SVGElement>('[data-eu-shape]').forEach(shape => shape.addEventListener('click', () => { if (subject().indicator||state.layer==='religion'||languageActive()) selectCountry(shape.dataset.euShape!); }));
  staticMap.addEventListener('click', event => {
    if (state.layer === 'climate') return;
    const transform = staticMap.getScreenCTM(); if (!transform) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    mapSelection(unproject([point.x, point.y]));
  });
  all<HTMLElement>('[data-eu-layer]').forEach(b => b.addEventListener('click', () => setLayer(b.dataset.euLayer!)));
  all<HTMLElement>('[data-eu-topic]').forEach(button=>button.addEventListener('click',()=>{
    const sector=normaliseEuropeIndustrySector(button.dataset.euIndustrySector);
    if(sector){state.layer='hubs';state.industrySector=sector;state.place='';state.region='all';state.city='';state.compare=[];delete state.feature;delete state.industryGroup;delete state.industryOnly;commit(false);return;}
    const group=normaliseEuropeIndustryGroup(button.dataset.euIndustryGroup);
    if(group){state.layer='hubs';state.industryGroup=group;state.place='';state.region='all';delete state.feature;delete state.single;delete state.industryOnly;commit(false);}
    else {
      if(subject().field==='industry'){
        delete state.feature;delete state.industryGroup;delete state.industryOnly;
        if(button.dataset.euTopic==='hubs'){state.place='';state.region='all';state.city='';state.compare=[];}
      }
      setLayer(button.dataset.euTopic!);
    }
  }));
  // Match the US subject controls: arrow keys select the adjacent topic.
  all<HTMLElement>('[data-eu-topic-field],[data-eu-water-options]').forEach(group=>group.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    const buttons=Array.from(group.querySelectorAll<HTMLButtonElement>('button[data-eu-topic]:not(:disabled)')).filter(button=>!button.hidden);
    const index=buttons.indexOf(event.target as HTMLButtonElement);if(index<0)return;
    event.preventDefault();
    const step=['ArrowRight','ArrowDown'].includes(event.key)?1:-1;
    const next=buttons[(index+step+buttons.length)%buttons.length];next.focus();next.click();
  }));
  all<HTMLSelectElement>('[data-eu-layer-choice]').forEach(select=>select.addEventListener('change',()=>{
    if(config.layers.some(layer=>layer.id===select.value&&layer.field===select.dataset.euLayerChoice))setLayer(select.value);
  }));
  all<HTMLElement>('[data-eu-city-select]').forEach(button=>button.addEventListener('click',()=>selectCity(button.dataset.euCitySelect!)));
  query<HTMLSelectElement>('[data-eu-city-choice]').addEventListener('change',event=>selectCity((event.target as HTMLSelectElement).value));
  query('[data-eu-single]').addEventListener('click',()=>{if(subject().id==='hubs'&&state.industryGroup){state.industryOnly=true;commit(false);}else if(farmingView().item){state.single=true;commit(false);}});
  query('[data-eu-reading-focus]').addEventListener('click',()=>{if(subject().id==='wheat')selectCountry('GBR');});
  query('[data-eu-return-multi]').addEventListener('click',()=>{delete state.single;delete state.industryOnly;commit(false);});
  query('[data-eu-overview]').addEventListener('click',returnOverview);
  root.addEventListener('keydown',event=>{if(event.key==='Escape'){
    if(state.layer==='drainage'&&(state.riverBasin||state.basin)){delete state.riverBasin;delete state.basin;delete state.point;commit(false);}
    if(farmingView().item||state.feature||subject().id==='hubs'&&state.industryGroup)returnOverview();
    query<HTMLElement>('[data-eu-farm-candidates]').hidden=true;
    query<HTMLElement>('.eu-map-stage').focus({preventScroll:true});
  }});
  mainRiverChoice.addEventListener('change',()=>{const selection=europeMainRiverSelection(mainRiverChoice.value);delete state.riverBasin;delete state.basin;delete state.point;delete state.feature;if(selection)Object.assign(state,selection);commit(false);});
  query('[data-eu-main-river-clear]').addEventListener('click',()=>{delete state.riverBasin;delete state.basin;delete state.point;delete state.feature;commit(false);});
  drainageChoice.addEventListener('change',()=>{state.basin=normaliseEuropeDrainageBasin(drainageChoice.value);delete state.riverBasin;delete state.point;delete state.feature;commit(false);});
  query('[data-eu-drainage-clear]').addEventListener('click',()=>{delete state.basin;delete state.riverBasin;delete state.point;delete state.feature;commit(false);});
  window.addEventListener('popstate', () => { invalidateGridReading();const previousRender = state.render; state = readEuropeState(location.search, countries, ids, config.initialLayer); state.compare=[]; render(true); if (previousRender !== state.render) { disposeMap(); void startMap(); } });
  new ResizeObserver(()=>{staticSymbols();sizeReader();updateFocusMarker();}).observe(staticMap);
  render(true); root.dataset.initialized='true'; void startMap();
}
