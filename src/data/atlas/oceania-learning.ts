import geography from './oceania-countries.json';
import {renderRegionalClimateCities} from '../../lib/atlas-regional-climate-cities';
import {oceaniaNames,oceaniaSourceRegions} from './oceania';
import {oceaniaPath,oceaniaExtent,projectOceania,oceaniaWidth,oceaniaHeight} from '../../lib/atlas-oceania-geometry';
import {withBase} from '../../lib/urls';
import climateClasses from '../../../public/assets/atlas/oceania-climate-v1/legend.json';
import climateDetail from '../../../public/assets/atlas/oceania-climate-v2/manifest.json';
import cropManifest from '../../../public/assets/atlas/oceania-crops-v1/manifest.json';
import livestockManifest from '../../../public/assets/atlas/oceania-livestock-v1/manifest.json';
import farmingManifest from '../../../public/assets/atlas/oceania-farming-overlay-v1/manifest.json';
import cropBeltLabels from './oceania-crop-belt-labels.json';
import populationManifest from '../../../public/assets/atlas/oceania-population-v2/manifest.json';
import cityData from '../../../public/assets/atlas/oceania-population-v1/centres.json';
import mineData from '../../../public/assets/atlas/oceania-industry-v1/mines.json';
import {oceaniaNatureReadings} from './oceania-nature-reading';
import {oceaniaFarmingReadings,oceaniaMapspamAttribution} from './oceania-farming-reading';
import {oceaniaIndustryReadingThemes,oceaniaIndustryRepresentativeMarks,oceaniaIndustryMarkSectors,oceaniaIndustrySectors,type OceaniaIndustrySector} from './oceania-industry-reading';
import {getOceaniaCatalogItem} from './oceania-industry-catalog';
import {renderOceaniaIndustryCatalogMap,oceaniaCatalogMineTags,oceaniaCatalogSector} from '../../lib/atlas-oceania-industry-catalog';
import {oceaniaPopulationReading} from './oceania-population-reading';
import {physicalLayer,regionalRiverLayer,renderRegionalRivers,renderRegionalPrecipitationLabels} from './oceania-russia-physical';
export {oceaniaPopulationReading};

export type OceaniaField='nature'|'agriculture'|'industry'|'population';
export type OceaniaScope='all'|'theme'|'country';
export type OceaniaState={field:OceaniaField;theme:string;layer:string;place:string;scope:OceaniaScope;comparison:boolean;compareLayer:string;single?:boolean;industryLocation?:string;industry?:string;industryOnly?:boolean;sector?:OceaniaIndustrySector;sectorOnly?:boolean};
export type OceaniaSource={title:string;url:string;note?:string};
export type OceaniaLegend={label:string;color:string;shape?:'square'|'circle'|'diamond'|'missing'};
export type OceaniaLayer={id:string;field:OceaniaField;title:string;period:string;unit:string;kind:'raster'|'rivers'|'mines'|'places'|'cities'|'industry'|'farming';image?:string;bounds?:number[];legend:OceaniaLegend[];sources:OceaniaSource[];coverage:string;resolution?:string};
export type OceaniaTheme={id:string;field:OceaniaField;title:string;takeaway:string;explanation:string;countryCodes:string[];defaultLayer:string;comparisonLayer:string;sources:OceaniaSource[]};
export const oceaniaFields:Record<OceaniaField,{label:string;title:string}>={
 nature:{label:'自然環境',title:'乾燥する大陸と、湿潤な沿岸・島々'},
 agriculture:{label:'農林畜産業',title:'小麦・家畜・熱帯作物の分布を読む'},
 industry:{label:'主要産業',title:'資源と加工、港と市場をつなげて読む'},
 population:{label:'人口・社会',title:'沿岸の集積と、海を隔てた暮らし'}
};
export const oceaniaCountries=geography.features.filter(f=>f.properties.kind==='oceania').map(f=>({code:f.properties.code,name:oceaniaNames[f.properties.code],region:oceaniaSourceRegions[f.properties.subregion],path:oceaniaPath(f.geometry),extent:oceaniaExtent(f.geometry)})).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
const context=geography.features.filter(f=>f.properties.kind==='context').map(f=>oceaniaPath(f.geometry));
// Country-name anchors use the principal land or named local frame, not an extent centre distorted by remote islands.
const labelCoordinates:Record<string,[number,number]>={AUS:[134,-25],NZL:[173,-41],PNG:[145,-6],FJI:[178,-18],WSM:[188.2,-13.8],KIR:[173,1.45],PYF:[210.5,-17.65]};
const broadClimateIds=[1,2,3,4,5,6,7,8,9,11,12,14,15,16,26,27,29];
const missingLegend:OceaniaLegend={label:'未収録・分類なし',color:'#e6e3d6',shape:'missing'};
const zeroLegend:OceaniaLegend={label:'0（有効値）',color:'#f6f5eb'};
const populationSources:OceaniaSource[]=oceaniaPopulationReading.sources.map(s=>({title:'citation' in s?s.citation:s.title,url:'doi' in s?s.doi:s.url,note:'note' in s?s.note:'period' in s?s.period:undefined}));
const climateLegend=(ids:number[])=>[...climateClasses.filter(c=>ids.includes(c.id)).map(c=>({label:`${c.code} ${c.name}`,color:c.color})),missingLegend];
const intervalLegend=(breaks:number[],colors:string[],unit:string):OceaniaLegend[]=>colors.map((color,i)=>({color:'#'+color,label:i===0?`0より大〜${breaks[0].toLocaleString()}未満`:i===colors.length-1?`${breaks.at(-1)!.toLocaleString()}以上`:`${breaks[i-1].toLocaleString()}〜${breaks[i].toLocaleString()}未満`}));
const climateSource:OceaniaSource={title:'Beck et al. (2023), High-resolution (1 km) Köppen-Geiger maps for 1901–2099, Scientific Data 10, 724. 1991–2020原本・CC BY 4.0',url:'https://doi.org/10.1038/s41597-023-02549-6'};
const cropSource:OceaniaSource={title:oceaniaMapspamAttribution.citation,url:'https://doi.org/10.7910/DVN/SWPENT',note:oceaniaMapspamAttribution.requiredAdaptationText};
const livestockSource:OceaniaSource={title:'FAO (2024), GLW 4: Gridded Livestock Density (Global – 2020 – 10 km). CC BY 4.0',url:'https://data.fao.org/catalog/dataset/9d1e149b-d63f-4213-978b-317a8eb42d02',note:'CGIAR Climate Action Data Hubが2026-06-23に配布した5分格子のZarr（Float32変換版）から2020年推計密度（頭/km²）を抽出。FAOの元TIFF（Float64）とのビット単位の一致を意味しません。密度を頭数には換算していません。'};
const livestockDistribution:OceaniaSource={title:'CGIAR Climate Action Data Hub：GLW4 2020の配布元・変換履歴・Zarr',url:'https://cgiar-climate-data-hub.github.io/catalog/glw4-2020/'};
const populationSource:OceaniaSource={title:(populationManifest as any).populationCitation??'Schiavina, Freire and MacManus (2023), GHS-POP R2023A, population 2020. CC BY 4.0',url:(populationManifest as any).populationDoi??'https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE'};
const populationPaper:OceaniaSource={title:'Pesaresi et al. (2024), Advances on the Global Human Settlement Layer by joint assessment of Earth Observation and population survey data',url:'https://doi.org/10.1080/17538947.2024.2390454'};
const urbanSource:OceaniaSource={title:'Mari Rivero et al. (2026), GHS-UCDB R2024A V1.2, JRC. 2020年人口・2025年固定都市範囲。CC BY 4.0',url:'https://doi.org/10.2905/JRC.05RDPR0'};
const mineralGroups=[
 {id:'gold',name:'金・銀',color:'#b78629',match:(v:string)=>v.startsWith('Precious')},
 {id:'iron',name:'鉄鉱石',color:'#934c3c',match:(v:string)=>v==='Iron ore'},
 {id:'coal',name:'石炭',color:'#333f4b',match:(v:string)=>v==='Coal'},
 {id:'base',name:'銅・亜鉛・鉛など',color:'#357f86',match:(v:string)=>v.startsWith('Base metals')},
 {id:'battery',name:'リチウム・ニッケルなど',color:'#716391',match:(v:string)=>v.startsWith('Battery')},
 {id:'other',name:'その他の鉱種',color:'#6e7f4c',match:()=>true}
];
export const oceaniaLayers:OceaniaLayer[]=[
 {id:'climate',field:'nature',title:'ケッペン＝ガイガー気候区分',period:'1991–2020年',unit:'気候の分類',kind:'raster',image:'/assets/atlas/oceania-climate-v1/climate.png',bounds:[110,-58,250,25],legend:climateLegend(broadClimateIds),sources:[climateSource],coverage:'全体は0.1°原本。国の拡大は1km原本の詳細へ切替。一部の小島は原本にも分類がなく、気候を推定して埋めていません。',resolution:'全体0.1°／国の詳細1km'},
 physicalLayer('oceania','precipitation'),
 regionalRiverLayer('oceania'),
 physicalLayer('oceania','elevation'),
 ...cropManifest.layers.map(l=>({id:l.id,field:'agriculture' as const,title:`${l.title}の収穫面積`,period:'2020年',unit:'ha／元5分セル',kind:'raster' as const,image:`/assets/atlas/oceania-crops-v1/${l.image}`,bounds:[110,-58,250,25],legend:[...intervalLegend(l.breaks,l.colors,'ha'),zeroLegend,missingLegend],sources:[cropSource],coverage:'モデル化した収穫面積。作付面積や生産量とは異なります。斜線は未収録、白は有効な0。粗い格子では小島が未収録になる場合があります。'})),
 ...livestockManifest.layers.map(l=>({id:l.id,field:'agriculture' as const,title:`${l.title}の密度`,period:'2020年',unit:'頭／km²',kind:'raster' as const,image:`/assets/atlas/oceania-livestock-v1/${l.image}`,bounds:[110,-58,250,25],legend:[...intervalLegend(l.breaks,l.colors,'頭/km²'),zeroLegend,missingLegend],sources:[livestockSource,livestockDistribution],coverage:'モデル化した家畜密度。斜線は未収録、白は有効な0。太平洋島嶼には欠測が残ります。密度を足して頭数にはしていません。'})),
 {id:'mines',field:'industry',title:'豪州の稼働鉱山と主要鉱種',period:'2025年資料',unit:'地点（生産量ではない）',kind:'mines',legend:mineralGroups.map(g=>({label:g.name,color:g.color,shape:'circle'})),sources:[{title:'Geoscience Australia, Australian Operating Mines Map 2025. CC BY 4.0',url:'https://doi.org/10.26186/150821'}],coverage:'347地点は豪州のみ。鉱種を6群で表示し、元の18区分を保持。点の大きさは生産量・埋蔵量を表しません。'},
 {id:'places',field:'industry',title:'港・加工と島嶼の産業の代表例',period:'各一次資料の時点',unit:'代表地点',kind:'places',legend:[{label:'港・物流の代表',color:'#255c83',shape:'diamond'},{label:'加工・事業地区の代表',color:'#94563c',shape:'diamond'},{label:'都市とサービスの代表',color:'#66528d',shape:'diamond'}],sources:oceaniaIndustryReadingThemes.flatMap(t=>t.sources),coverage:'一次資料で位置を確認した代表地点。施設の全数、現在の稼働状況や生産量を示す分布ではありません。航路や鉱山から港への線は描いていません。'},
 {id:'density',field:'population',title:'人口密度と都市中心',period:'2020年',unit:'人／km²',kind:'raster',image:'/assets/atlas/oceania-population-v2/overview.png',bounds:[110,-58,250,25],legend:[...(populationManifest as any).colors.map((c:string,i:number)=>({color:c.startsWith('#')?c:'#'+c,label:oceaniaPopulationReading.legend[i]})),{label:oceaniaPopulationReading.zeroLabel,color:'#ffffff'},missingLegend,{label:'都市中心の位置',color:'#653e82',shape:'circle' as const}],sources:populationSources.slice(0,4),coverage:'全体と大陸の拡大は有効な1kmセルの5km平均。フィジー・タラワ・タヒチ・サモアは元1km。未収録を無人とは扱いません。都市中心は都市の行政境界と異なります。'},
 {id:'cities',field:'population',title:'都市中心の人口と位置',period:'2020年人口／範囲は2025年固定',unit:'人（都市中心内）',kind:'cities',legend:[{label:'都市中心（円の面積＝人口）',color:'#653e82',shape:'circle'},{label:'未収録は人口0ではない',color:'#e6e3d6',shape:'missing'}],sources:[urbanSource,populationPaper,{title:'GHS-UCDB R2024A user guide',url:'https://doi.org/10.2760/3046391'}],coverage:'62の都市中心を収録。多くの小島は都市中心の定義を満たす対象が未収録です。国全体の人口や居住地全体の代用ではありません。'}
];
oceaniaLayers.push({id:'farming-all',field:'agriculture',title:'小麦・ココナツ・カカオ・羊・牛の全分布',period:'2020年',unit:'作物：ha／元5分セル · 家畜：頭／km²',kind:'farming',legend:[],sources:oceaniaLayers.filter(l=>l.field==='agriculture').flatMap(l=>l.sources),coverage:'保存済み3作物・2畜産を同じ表示窓に重ねます。収穫面積と密度は足し合わせません。全国の上位10品目・順位・網羅性を示すものではありません。未収録を農業ゼロとは扱いません。林業は別ページに事例と一部地域の森林参考図があります。全域の森林分布と国別の生産・貿易統計は未整備です。'});
const industryComponents=oceaniaLayers.filter(layer=>layer.field==='industry');
oceaniaLayers.push({id:'industry-all',field:'industry',title:'鉱山・港・加工とサービスの全分布',period:'2025年鉱山資料／代表例は各一次資料の時点',unit:'地点（生産量ではない）',kind:'industry',legend:industryComponents.flatMap(layer=>layer.legend),sources:industryComponents.flatMap(layer=>layer.sources),coverage:industryComponents.map(layer=>layer.coverage).join(' ')+' 18産業の注記を掲載。追加注記は鉱山原本・都市中心・国計の案内で施設の敷地・全国の施設全数ではありません。国計の値を地点の生産量には置き換えません。'});
export const oceaniaThemes:OceaniaTheme[]=[
 ...oceaniaNatureReadings.map(r=>({...r,field:'nature' as const,defaultLayer:'climate',comparisonLayer:r.id==='pacificislands'?'coconut':'wheat'})),
 ...oceaniaFarmingReadings.map(r=>({...r,field:'agriculture' as const,defaultLayer:r.id==='livestock'?'sheep':r.id==='tropical-crops'?'coconut':'wheat',comparisonLayer:'climate'})),
 ...oceaniaIndustryReadingThemes.map((r,i)=>({...r,field:'industry' as const,defaultLayer:i===0?'mines':'places',comparisonLayer:'density'})),
 {id:'coasts',field:'population',title:'沿岸と内陸の居住',takeaway:oceaniaPopulationReading.message,explanation:oceaniaPopulationReading.contexts.australia+' '+oceaniaPopulationReading.contexts['papua-new-guinea'],countryCodes:['AUS','NZL','PNG'],defaultLayer:'density',comparisonLayer:'places',sources:populationSources},
 {id:'island-society',field:'population',title:'海を隔てた島の暮らし',takeaway:oceaniaPopulationReading.takeaway,explanation:oceaniaPopulationReading.contexts.tarawa+' '+oceaniaPopulationReading.contexts.samoa,countryCodes:['FJI','WSM','KIR','PYF','SLB','TON','TUV'],defaultLayer:'density',comparisonLayer:'places',sources:populationSources}
];
export function getOceaniaTheme(state:Pick<OceaniaState,'field'|'theme'>):OceaniaTheme{return oceaniaThemes.find(t=>t.id===state.theme&&t.field===state.field)??oceaniaThemes.find(t=>t.field===state.field)!;}
export function createOceaniaState(search:string,field:OceaniaField='nature'):OceaniaState{
 const q=new URLSearchParams(search);const validField=Object.hasOwn(oceaniaFields,field)?field:'nature';
 const place=oceaniaCountries.some(c=>c.code===q.get('place'))?q.get('place')!:'all';
 const candidateTheme=validField==='agriculture'?(['sheep','cattle'].includes(q.get('layer')??'')?'livestock':['coconut','cacao'].includes(q.get('layer')??'')?'tropical-crops':q.get('layer')==='wheat'?'wheat':null):null;
 const theme=oceaniaThemes.find(t=>t.field===validField&&t.id===candidateTheme)??oceaniaThemes.find(t=>t.field===validField&&t.id===q.get('theme'))??oceaniaThemes.find(t=>t.field===validField&&t.countryCodes.includes(place))??getOceaniaTheme({field:validField,theme:''});
 const candidate=oceaniaLayers.find(l=>l.id===q.get('layer')&&l.field===validField);
 const scope=['all','theme','country'].includes(q.get('scope')??'')?q.get('scope') as OceaniaScope:'all';
 const compare=oceaniaLayers.some(l=>l.id===q.get('compare'))?q.get('compare')!:theme.comparisonLayer;
 const layer=candidate?.id??(validField==='industry'?'industry-all':validField==='agriculture'?'farming-all':theme.defaultLayer);
 const requestedSector=q.get('sector');
 const explicitSector=requestedSector&&Object.hasOwn(oceaniaIndustrySectors,requestedSector)?requestedSector:undefined;
 const candidateProduct=validField==='industry'&&layer==='industry-all'?getOceaniaCatalogItem(q.get('product')??''):undefined;
 const product=candidateProduct&&(!explicitSector||candidateProduct.sector===explicitSector)?candidateProduct:undefined;
 const legacyMark=!product?oceaniaIndustryRepresentativeMarks.find(m=>m.id===q.get('industryLocation')):undefined;
 const sector=explicitSector??product?.sector??(legacyMark?oceaniaIndustryMarkSectors[legacyMark.id][0]:'resources');
 return {field:validField,theme:theme.id,layer,place,scope:scope==='country'&&place==='all'?'all':scope,comparison:q.get('view')==='comparison',compareLayer:compare,single:validField==='agriculture'&&layer!=='farming-all'&&q.get('single')==='1',...(product?{industry:product.id,industryOnly:q.get('productOnly')==='1'}:{}),...(validField==='industry'&&sector&&Object.hasOwn(oceaniaIndustrySectors,sector)?{sector:sector as OceaniaIndustrySector,sectorOnly:true}:{}),...(!product&&validField==='industry'&&['industry-all','places'].includes(layer)&&legacyMark&&oceaniaIndustryMarkSectors[legacyMark.id].includes(sector as OceaniaIndustrySector)?{industryLocation:legacyMark.id}:{})};
}
function rasterDetail(layer:OceaniaLayer,state?:OceaniaState):OceaniaLayer{
 if(!state||state.scope!=='country'||state.place==='all')return layer;
 if(layer.id==='climate'){
  const key=state.place==='KIR'?'kir-tarawa':state.place==='PYF'?'pyf-tahiti':state.place.toLowerCase();const frame=(climateDetail as any).frames?.[key];if(!frame)return layer;
  return {...layer,image:`/assets/atlas/oceania-climate-v2/${frame.image}`,bounds:frame.boundsUnwrapped,legend:climateLegend(frame.actualClassIds),resolution:'1km原本を最近傍表示'};
 }
 if(layer.id==='density'){
  const key:Record<string,string>={AUS:'australia',NZL:'new-zealand',PNG:'papua-new-guinea',FJI:'fiji',KIR:'tarawa',PYF:'tahiti',WSM:'samoa'};const frame=(populationManifest as any).views?.[key[state.place]];if(!frame)return layer;
  return {...layer,image:`/assets/atlas/oceania-population-v2/${frame.image}`,bounds:frame.boundsUnwrapped,resolution:frame.sourceCellKm===1?'元1km':'有効元セルの5km平均'};
 }
 return layer;
}
export function getOceaniaLayer(id:string,state?:OceaniaState):OceaniaLayer{
 const layer=rasterDetail(oceaniaLayers.find(l=>l.id===id)??oceaniaLayers[0],state);
 if(layer.field!=='industry')return layer;
 const sector=oceaniaCatalogSector(state??{}),title=oceaniaIndustrySectors[sector].title;
 const guide:OceaniaLegend[]=[{label:'都市・地区の案内位置（施設敷地ではない）',color:sector==='manufacturing'?'#25575a':'#526f77',shape:'diamond'},{label:'全国注記は文字のみ／記号は量ではない',color:'#fffdf4',shape:'square'}];
 const legend:OceaniaLegend[]=sector==='resources'?[...mineralGroups.map(g=>({label:g.name+(g.id==='coal'?'（炭種未分類）':''),color:g.color,shape:'circle' as const})),...guide]:sector==='manufacturing'?[{label:'加工・生産地区の代表',color:'#25575a',shape:'diamond'},...guide]:[{label:'港湾・物流の代表',color:'#255c83',shape:'diamond'},{label:'観光・教育の都市案内',color:'#674484',shape:'square'},{label:'全国注記は文字のみ／記号は量ではない',color:'#fffdf4',shape:'square'}];
 return {...layer,title:'オセアニアの'+title,period:sector==='resources'?'2025年鉱山資料／PNG等は各一次資料の時点':'都市案内は2025年範囲／地区・港湾は各一次資料の時点',unit:sector==='resources'?'地点（生産量ではない）':'地区・都市案内（施設数・生産量ではない）',legend,coverage:oceaniaIndustrySectors[sector].explanation+' 産業選択・統計は地図外。短い立地注記を表示し、小画面で重なる注記は省略します。未収録は0ではありません。'};
}
const escape=(s:unknown)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function oceaniaFocusName(state:OceaniaState):string|undefined{
 if(state.scope!=='country')return undefined;
 return ({KIR:'タラワ周辺',PYF:'タヒチ周辺',NZL:'北島・南島周辺'} as Record<string,string>)[state.place];
}
export function oceaniaFrame(state:OceaniaState):number[]{
 if(state.scope==='country'&&['KIR','PYF','NZL'].includes(state.place)){
  const b=state.place==='NZL'?[165.5,-48.5,179.5,-33.5]:(climateDetail as any).frames[state.place==='KIR'?'kir-tarawa':'pyf-tahiti'].boundsUnwrapped;
  const [x,y]=projectOceania([b[0],b[3]]),[x2,y2]=projectOceania([b[2],b[1]]);
  const w=Math.max(x2-x,(y2-y)*oceaniaWidth/oceaniaHeight)*1.12,h=w*oceaniaHeight/oceaniaWidth;return [(x+x2-w)/2,(y+y2-h)/2,w,h];
 }
 let selected=state.scope==='country'?oceaniaCountries.filter(c=>c.code===state.place):state.scope==='theme'?oceaniaCountries.filter(c=>getOceaniaTheme(state).countryCodes.includes(c.code)):[];
 // Keep every mapped country, including Pitcairn and the northern Mariana Islands,
 // while removing unused ocean margins from the all-region learning map.
 if(!selected.length&&state.field==='agriculture'){
  // Farming lives on Australia, New Zealand and Melanesia; frame those
  // instead of the whole Pacific so the farming belts fill the map.
  const [fx,fy]=projectOceania([111,-1]),[fx2,fy2]=projectOceania([181,-50]);
  let w=fx2-fx,h=fy2-fy;w=Math.max(w,h*oceaniaWidth/oceaniaHeight);h=w*oceaniaHeight/oceaniaWidth;return [(fx+fx2-w)/2,(fy+fy2-h)/2,w,h];
 }
 if(!selected.length)return [0,35,1100,710];
 const x=Math.min(...selected.map(c=>c.extent[0])),y=Math.min(...selected.map(c=>c.extent[1])),x2=Math.max(...selected.map(c=>c.extent[2])),y2=Math.max(...selected.map(c=>c.extent[3]));
 let w=Math.max(x2-x,18),h=Math.max(y2-y,18);w=Math.max(w,h*oceaniaWidth/oceaniaHeight);h=w*oceaniaHeight/oceaniaWidth;return [(x+x2-w*1.12)/2,(y+y2-h*1.12)/2,w*1.12,h*1.12];
}
export function renderOceaniaLegend(layer:OceaniaLayer):string{if(layer.field==='agriculture')return renderOceaniaFarmingLegend(layer);return layer.legend.map(l=>`<span><i class="oceania-legend-mark ${l.shape??'square'}" style="--mark:${escape(l.color)}"></i>${escape(l.label)}</span>`).join('');}
export const oceaniaFarmingPlaces=[
 {id:'wheat-southwest',product:'wheat',country:'AUS',name:'豪州南西部',coordinates:[117,-32],offset:[0,32]},
 {id:'cattle-east',product:'cattle',country:'AUS',name:'豪州東部',coordinates:[149,-25],offset:[0,32]},
 {id:'sheep-nz',product:'sheep',country:'NZL',name:'NZ南島',coordinates:[172,-43.5],offset:[30,30]},
 {id:'cacao-png',product:'cacao',country:'PNG',name:'PNG本島',coordinates:[145,-5.2],offset:[-58,-36]},
 {id:'coconut-solomon',product:'coconut',country:'SLB',name:'ソロモン',coordinates:[160,-9.5],offset:[62,14]},
 ...cropBeltLabels.places,
] as const;
const farmingTitles:Record<string,string>={wheat:'小麦',coconut:'ココナツ',cacao:'カカオ',sheep:'羊',cattle:'牛'};
const farmingColors:Record<string,string>={wheat:'#4f7e3d',coconut:'#80528e',cacao:'#93542f',sheep:'#a3702e',cattle:'#376d91'};
export function getOceaniaFarmingGeography(layerId:string,place='all'):string{
 const wheat='小麦は、西オーストラリア州南西部から南オーストラリア州、ビクトリア州、ニューサウスウェールズ州の内陸側へ弧を描いて並びます。西部の産地は地中海性気候で、収量は冬と春の雨で決まります（GRDC）。弧の外側は、雨の多い沿岸部と、雨の少ない内陸の牧畜地域です。収穫した穀物は貯蔵・集荷を経て港へ運ばれ、豪州の小麦は生産量の75％が輸出されます（ABARES、2022–23～2024–25年平均）。';
 const livestock='牛は、クイーンズランド州・北部準州・西オーストラリア州北部の天然草地で広く放牧されます。牧草の栄養は乾季に低く、雨季に高くなります（CSIRO誌の総説）。家畜をどれだけ飼えるかは、牧草と水場の確保、干ばつへの備えにも左右されます。羊は南部の小麦地帯とその周辺、NZに多く見られます。密度は頭／km²のモデル推定で、羊毛と食肉、乳と肉の用途はこの図では分けられません。';
 const tropical='ココナツとカカオは、パプアニューギニア、ソロモン諸島、バヌアツなど赤道に近い島々に分布します。カカオは南北20度ほどの熱帯で、年降水量1,000～3,000mm、標高400m未満でよく育ちます（ICCO）。収穫後の発酵・乾燥が品質を左右します。道路・港への実際の輸送経路は描いていません。';
 const newZealand='NZでは、多くの家畜を一年中屋外の牧草地で放牧する仕組みが発達しました（Te Ara）。ライグラスとクローバーの牧草は、肥沃で干ばつの少ない温和な気候でよく育ちます。2020年の家畜密度からは、乳牛と肉牛、羊毛と食肉の内訳も、加工地や輸出先も分かりません。';
 if(place==='NZL'&&['farming-all','sheep','cattle'].includes(layerId))return newZealand;
 if(layerId==='farming-all'&&['PNG','SLB','VUT','FJI'].includes(place))return tropical;
 if(layerId==='farming-all'&&['AUS','NZL'].includes(place))return wheat+'\n\n'+livestock;
 return layerId==='wheat'?wheat:layerId==='coconut'||layerId==='cacao'?tropical:layerId==='sheep'||layerId==='cattle'?livestock:wheat+'\n\n'+livestock+'\n\n'+tropical;
}
export function renderOceaniaFarmingKey(layer:OceaniaLayer):string{
 return farmingManifest.layers.map(item=>{const quantity=item.id===(layer.id==='farming-all'?'wheat':layer.id),crop=item.kind==='crop';return `<span data-farming-key="${item.id}"><i class="oceania-legend-mark ${quantity?'square':crop?'farming-outline':'farming-dot'}" style="--mark:${farmingColors[item.id]};--mark-opacity:1"></i><strong>${farmingTitles[item.id]}</strong> · ${quantity?'数量色':crop?'輪郭':'点'}</span>`;}).join('');
}
function renderOceaniaFarmingLegend(layer:OceaniaLayer):string{
 const focused=layer.id==='farming-all'?'wheat':layer.id;
 const groups=farmingManifest.layers.map(item=>{
  const quantity=item.id===focused,crop=item.kind==='crop',shape=quantity?'square':crop?'farming-outline':'farming-dot';
  const entries=quantity||!crop?intervalLegend(item.breaks,item.colors,item.unit):[{label:'正の収穫面積の輪郭',color:'#'+item.colors.at(-1)}];
  const alphas='alphas' in item?item.alphas:[];
  return `<section class="oceania-farming-legend-group" data-farming-legend="${item.id}"><h3>${farmingTitles[item.id]} · ${crop?'ha／元5分セル':'頭／km²'}（${quantity?'数量色':crop?'輪郭':'点の濃さ'}）</h3><div>${entries.map((entry,index)=>`<span><i class="oceania-legend-mark ${shape}" style="--mark:${escape(entry.color)};--mark-opacity:${quantity||crop?1:(alphas[index]??255)/255}"></i>${escape(entry.label.replace('0より大','0超'))}</span>`).join('')}</div></section>`;
 });
 return groups.join('')+`<p class="oceania-farming-status-key">${farmingTitles[focused]}の白い面＝有効0、灰色斜線＝未収録。ほかの作物の輪郭は正値の範囲で、外側を生産ゼロとは判断しません。家畜の有効0は点を描きません。薄い逆向き斜線は家畜の未収録です。点は個体数ではなく、元の密度階級を示します。作物名と引出線は正の収穫面積を持つ分布帯の読取り位置、家畜名は密度が正の代表位置です。農場境界や全国順位は示しません。</p>`;
}
/** Base-map context drawn over the farming rasters, as on the North America
 * farming map: river centre lines and state, island and river names. */
export const oceaniaFarmingBaseLabels=[
 {id:'wa',lines:['西オーストラリア州'],coordinates:[121.5,-25.5]},
 {id:'nt',lines:['北部準州'],coordinates:[133.5,-20]},
 {id:'sa',lines:['南オーストラリア州'],coordinates:[135,-28.5]},
 {id:'qld',lines:['クイーンズランド州'],coordinates:[144.5,-22.5]},
 {id:'nsw',lines:['ニューサウス','ウェールズ州'],coordinates:[146,-31.8]},
 {id:'vic',lines:['ビクトリア州'],coordinates:[143.8,-36.9]},
 {id:'tas',lines:['タスマニア州'],coordinates:[146.6,-42.1]},
 {id:'murray',lines:['マレー川'],coordinates:[139.2,-33.6],river:true},
 {id:'darling',lines:['ダーリング川'],coordinates:[142.2,-31.6],river:true},
 {id:'waikato',lines:['ワイカト川'],coordinates:[175.6,-38.1],river:true},
] as const;
type OceaniaBasePlacement={id:string;lines:readonly string[];river:boolean;x:number;y:number;w:number;h:number};
function layoutOceaniaFarmingBase(frame:number[],scale:number,anchors:number[][]):OceaniaBasePlacement[]{
 const size=12*scale,placed:OceaniaBasePlacement[]=[];
 for(const label of oceaniaFarmingBaseLabels){
  const [ax0,ay0]=projectOceania([...label.coordinates]);
  const w=Math.max(...label.lines.map(line=>line.length))*size,h=label.lines.length*size*1.15;
  // Try the stated position, then a short shift, so a name stays on its own
  // state, island or river and never covers a farming anchor.
  const spot=[[0,0],[0,-1.3*h],[0,1.3*h]].map(([dx,dy])=>[ax0+dx,ay0+dy]).find(([x,y])=>{
   const left=x-w/2,top=y-h/2;
   if(left<frame[0]||top<frame[1]||left+w>frame[0]+frame[2]||top+h>frame[1]+frame[3])return false;
   if(placed.some(p=>left<p.x-p.w/2+p.w+3*scale&&left+w+3*scale>p.x-p.w/2&&top<p.y-p.h/2+p.h+3*scale&&top+h+3*scale>p.y-p.h/2))return false;
   return !anchors.some(([px,py])=>px>left-4*scale&&px<left+w+4*scale&&py>top-4*scale&&py<top+h+4*scale);
  });
  if(spot)placed.push({id:label.id,lines:label.lines,river:'river' in label,x:spot[0],y:spot[1],w,h});
 }
 return placed;
}
function renderOceaniaFarmingBase(placed:OceaniaBasePlacement[],scale:number,clip:string):string{
 const rivers=renderRegionalRivers('oceania',projectOceania,clip,scale)
  .replace(/<text data-river-label=[\s\S]*?<\/text>/g,'').replace(/data-river-name=/g,'data-farming-river=');
 const size=12*scale,names=placed.map(({id,lines,river,x,y})=>{
  const tspans=lines.map((line,i)=>`<tspan x="${x.toFixed(2)}" dy="${i?(size*1.15).toFixed(2):(-(lines.length-1)*size*1.15/2).toFixed(2)}">${escape(line)}</tspan>`).join('');
  return `<text data-farming-base-label="${id}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-size="${size.toFixed(2)}" fill="${river?'#164d6f':'#4d5c5b'}" stroke="#fffefa" stroke-width="${(2.6*scale).toFixed(2)}" stroke-opacity=".9" paint-order="stroke" letter-spacing=".04em">${tspans}</text>`;
 });
 return `<g data-farming-base="true" style="pointer-events:none"><g data-farming-rivers="true" opacity=".85">${rivers}</g>${names.join('')}</g>`;
}
function renderOceaniaFarmingMarks(layer:OceaniaLayer,state:OceaniaState,sceneId:string,clip:string,scale:number):{marks:string;defs:string}{
 const frame=oceaniaFrame(state),focused=layer.id==='farming-all'?'wheat':layer.id,cropFocus=['wheat','coconut','cacao'].includes(layer.id);
 const [x,y]=projectOceania([110,25]),[x2,y2]=projectOceania([250,-58]);
 const image=(name:string,product:string,mode:string,opacity:number)=>`<image data-farming-product="${product}" data-farming-mode="${mode}" href="${escape(withBase('/assets/atlas/oceania-farming-overlay-v1/'+name))}" x="${x}" y="${y}" width="${x2-x}" height="${y2-y}" opacity="${opacity}" preserveAspectRatio="none" clip-path="url(#${clip})"/>`;
 const quantity=farmingManifest.layers.find(item=>item.id===focused)!;
 let marks=image(quantity.quantityImage!,focused,'quantity',1),defs='';
 for(const item of farmingManifest.layers){
  if(state.single&&item.id!==focused)continue;
  if(item.kind==='crop'){marks+=image(item.image,item.id,'outline',item.id===layer.id?1:.75);continue;}
  if(item.id===focused)continue;
  const opacity=cropFocus?.22:.85,mask=`oceania-${item.id}-missing-${sceneId}`,pattern=mask+'-pattern';
  defs+=`<mask id="${mask}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${x2-x}" height="${y2-y}"><image href="${escape(withBase('/assets/atlas/oceania-farming-overlay-v1/'+item.missingImage))}" x="${x}" y="${y}" width="${x2-x}" height="${y2-y}" preserveAspectRatio="none"/></mask><pattern id="${pattern}" width="${9*scale}" height="${9*scale}" patternUnits="userSpaceOnUse"><path d="M0 0L${9*scale} ${9*scale}" stroke="#999d92" stroke-opacity=".35" stroke-width=".45" vector-effect="non-scaling-stroke"/></pattern>`;
  marks+=`<g data-farming-product="${item.id}" data-farming-mode="missing" opacity="${opacity}" clip-path="url(#${clip})"><rect x="${x}" y="${y}" width="${x2-x}" height="${y2-y}" fill="url(#${pattern})" mask="url(#${mask})"/></g>`;
  marks+=image(item.image,item.id,'texture',opacity);
 }
 const visiblePlaces=oceaniaFarmingPlaces.filter(place=>{if(state.single&&place.product!==focused)return false;const [px,py]=projectOceania([...place.coordinates]);return px>=frame[0]&&px<=frame[0]+frame[2]&&py>=frame[1]&&py<=frame[1]+frame[3];});
 const anchors=visiblePlaces.map(place=>projectOceania([...place.coordinates]));
 // State, island and river names are laid out first; farming names, which have
 // leader lines, then find room around them.
 const base=layoutOceaniaFarmingBase(frame,scale,anchors);
 const boxes:number[][]=base.map(p=>[p.x-p.w/2,p.y-p.h/2,p.w,p.h]),labelBoxes=new Map<string,number[]>();
 // Give the measured concentration labels first choice, then keep every other
 // reading name. Layout is independent of product focus, so only opacity changes.
 const ordered=[...visiblePlaces.filter(place=>'selection' in place),...visiblePlaces.filter(place=>!('selection' in place))];
 for(const place of ordered){
  const [px,py]=projectOceania([...place.coordinates]),crop=['wheat','coconut','cacao'].includes(place.product);
  const label=farmingTitles[place.product]+'｜'+place.name,w=(label.length*14+18+(crop?22:0))*scale,h=26*scale;
  const candidates:number[][]=[];
  for(let top=frame[1]+8*scale;top+h<=frame[1]+frame[3]-8*scale;top+=8*scale)for(let left=frame[0]+4*scale;left+w<=frame[0]+frame[2]-4*scale;left+=8*scale){
   if(boxes.some(([x,y,bw,bh])=>left<x+bw+5*scale&&left+w+5*scale>x&&top<y+bh+5*scale&&top+h+5*scale>y))continue;
   if(anchors.some(([x,y])=>x>left-9*scale&&x<left+w+9*scale&&y>top-9*scale&&y<top+h+9*scale))continue;
   const cx=left+w/2,cy=top+h/2,score=(cx-px)**2+(cy-py)**2+.02*((cx-px-place.offset[0]*scale)**2+(cy-py-place.offset[1]*scale)**2);
   candidates.push([score,left,top,w,h]);
  }
  candidates.sort((a,b)=>a[0]-b[0]);
  const best=candidates[0];
  if(best){const box=best.slice(1);boxes.push(box);labelBoxes.set(place.id,box);}
 }
 marks+=renderOceaniaFarmingBase(base,scale,clip);
 for(const place of oceaniaFarmingPlaces){
  if(state.single&&place.product!==focused)continue;
  const [px,py]=projectOceania([...place.coordinates]);if(px<frame[0]||px>frame[0]+frame[2]||py<frame[1]||py>frame[1]+frame[3])continue;
  const crop=['wheat','coconut','cacao'].includes(place.product),color=farmingColors[place.product],label=farmingTitles[place.product]+'｜'+place.name,w=(label.length*14+18+(crop?22:0))*scale,h=26*scale;
  const placed=labelBoxes.get(place.id);
  const left=placed?.[0]??Math.max(frame[0]+4*scale,Math.min(px-w/2,frame[0]+frame[2]-w-4*scale));
  const top=placed?.[1]??Math.max(frame[1]+8*scale,Math.min(py-h/2-16*scale,frame[1]+frame[3]-h-8*scale));
  const icons:Record<string,string>={
   wheat:'<path d="M0 7V-7M0-4L-4-7M0 0L-4-3M0 4L-4 1M0-2L4-5M0 2L4-1" fill="none" stroke="currentColor" stroke-width="1.7"/>',
   coconut:'<path d="M0 7L1-4M1-4Q-6-9-7-3M1-4Q7-9 8-3M1-4Q-2-11 2-9" fill="none" stroke="currentColor" stroke-width="1.6"/>',
   cacao:'<ellipse cx="0" cy="0" rx="4" ry="7" fill="#f8ede7" stroke="currentColor" stroke-width="1.5"/><path d="M0-6V6" stroke="currentColor" stroke-width="1.2"/>',
   sheep:'<path d="M-5-3Q-7-6-3-6Q0-9 3-6Q7-6 5-3L5 4Q0 8-5 4Z" fill="#fff3d8" stroke="currentColor" stroke-width="1.4"/><circle cx="-2" cy="1" r=".8" fill="currentColor"/><circle cx="2" cy="1" r=".8" fill="currentColor"/>',
   cattle:'<path d="M-5-3L-8-6M5-3L8-6M-5-3Q0-5 5-3L4 5Q0 8-4 5Z" fill="#eef5f8" stroke="currentColor" stroke-width="1.4"/><circle cx="-2" cy="1" r=".8" fill="currentColor"/><circle cx="2" cy="1" r=".8" fill="currentColor"/>'
  };
  const annotationOpacity=cropFocus&&place.product!==layer.id?0.32:1;
  marks+=`<g class="oceania-farming-place" data-farming-place="${place.id}" data-place-product="${place.product}" data-farming-anchor="${px},${py}" ${crop?'data-farming-belt="true"':''} opacity="${annotationOpacity}" style="color:${color}"><title>${escape(label+(crop?'：2020年の正の収穫面積を持つ分布帯の読取り位置。':'：2020年の保存格子で正の値がある代表位置。')+'実際の農場境界・全国順位ではありません。')}</title><path d="M${px} ${py}L${left+w/2} ${top+h/2}" stroke="${color}" stroke-width=".8" vector-effect="non-scaling-stroke"/>${crop?'':`<g transform="translate(${px},${py}) scale(${scale})">${icons[place.product]}</g>`}<rect data-farming-label-box="true" x="${left}" y="${top}" width="${w}" height="${h}" rx="${3*scale}" fill="#fffef7" fill-opacity=".92" stroke="${color}" stroke-opacity=".5" stroke-width=".6" vector-effect="non-scaling-stroke"/>${crop?`<g transform="translate(${left+12*scale},${top+h/2}) scale(${scale})">${icons[place.product]}</g>`:''}<text x="${left+w/2+(crop?10*scale:0)}" y="${top+h/2}" text-anchor="middle" dominant-baseline="central" font-size="${14*scale}" fill="${color}">${escape(label)}</text></g>`;
 }
 return {marks,defs};
}

export function renderOceaniaScene(layer:OceaniaLayer,state:OceaniaState,sceneId='primary',screen={width:640,height:350}):string{
 const frame=oceaniaFrame(state),scale=1/Math.min(Math.max(screen.width,1)/frame[2],Math.max(screen.height,1)/frame[3]),clip='oceania-clip-'+sceneId,missing='oceania-missing-'+sceneId;
 const outlineOnly=['precipitation','elevation'].includes(layer.id),industrySector=oceaniaCatalogSector(state);
 const paths=oceaniaCountries.map(c=>`<path d="${c.path}" fill-rule="evenodd" clip-rule="evenodd"/>`).join('');
 let marks='',farmingDefs='';
 if(layer.kind==='raster'&&layer.image){const b=layer.bounds??[110,-58,250,25];const [x,y]=projectOceania([b[0],b[3]]),[x2,y2]=projectOceania([b[2],b[1]]);marks+=`<image href="${escape(withBase(layer.image))}" x="${x}" y="${y}" width="${x2-x}" height="${y2-y}" clip-path="url(#${clip})" preserveAspectRatio="none"/>`;}
 if(layer.kind==='rivers')marks+=renderRegionalRivers('oceania',projectOceania,clip,scale);
 if(layer.field==='agriculture'){const farming=renderOceaniaFarmingMarks(layer,state,sceneId,clip,scale);marks=farming.marks;farmingDefs=farming.defs;}
 if((layer.kind==='mines'||layer.kind==='industry')&&industrySector==='resources')for(const m of mineData.records){const g=mineralGroups.find(g=>g.match(m.commodity_group))!;const [x,y]=projectOceania([m.longitude,m.latitude]);marks+=`<circle data-oceania-mine-tags="${oceaniaCatalogMineTags(m.commodity_group).join(' ')}" data-industry-sectors="resources" cx="${x}" cy="${y}" r="${1.8*scale}" fill="${g.color}" stroke="#fff" stroke-width=".6" vector-effect="non-scaling-stroke"><title>${escape(m.name+'：'+m.commodity_group)}</title></circle>`;}
 if(layer.kind==='places'||layer.kind==='industry')for(const m of oceaniaIndustryRepresentativeMarks.filter(m=>oceaniaIndustryMarkSectors[m.id].includes(industrySector))){const [x,y]=projectOceania(m.coordinates);const color=industrySector==='manufacturing'?'#25575a':industrySector==='resources'?'#526f77':m.kind==='port'?'#255c83':'#674484';const short:Record<string,string>={'tauranga-port':'港湾：タウランガ','lihir-project':'金鉱：リヒール','lae-port':'港湾：ラエ','noro-port':'水産缶詰：ノロ','suva-city':'サービス：スバ','port-kembla-steel':'鋼材：ポートケンブラ','nz-dairy-guide':'乳加工の案内','nz-wood-guide':'パルプの案内'};const [dx,dy]=m.labelOffsetPx??[10,4],lx=x+dx*scale,ly=y+dy*scale,leader=m.labelOffsetPx?`<path d="M${x} ${y}L${lx-4*scale} ${ly-4*scale}" fill="none" stroke="${color}" stroke-width=".8" vector-effect="non-scaling-stroke"/>`:'';marks+=`<g data-oceania-industry-location="${escape(m.id)}" data-industry-sectors="${industrySector}" role="button" tabindex="0" aria-pressed="${state.industryLocation===m.id}" aria-label="${escape(m.name+'を読む')}"><title>${escape(m.name+'：'+m.note)}</title>${leader}<circle cx="${x}" cy="${y}" r="${(m.labelOffsetPx?6:12)*scale}" fill="transparent"/><path d="M${x} ${y-7*scale}l${7*scale} ${7*scale}l${-7*scale} ${7*scale}l${-7*scale} ${-7*scale}Z" fill="${color}" stroke="${state.industryLocation===m.id?'#173f4d':'#fff'}" stroke-width="${state.industryLocation===m.id?2.5:1.5}" vector-effect="non-scaling-stroke"/><text x="${lx}" y="${ly}" font-size="${14*scale}">${escape(short[m.id]??m.name)}</text></g>`;}
 if(layer.id==='density'||layer.kind==='cities')for(const c of cityData.centres){const [x,y]=projectOceania(c.coordinates);const r=layer.kind==='cities'?Math.sqrt(c.population/5000000)*16:3;marks+=`<circle cx="${x}" cy="${y}" r="${r*scale}" fill="#653e82" fill-opacity=".7" stroke="#fff" stroke-width=".6" vector-effect="non-scaling-stroke"><title>${escape(c.name+'：'+Math.round(c.population).toLocaleString()+'人、2020年・2025年都市範囲')}</title></circle>`;}
 const locators=(layer.field==='agriculture'||outlineOnly?[]:oceaniaCountries).filter(c=>c.extent[2]-c.extent[0]<12&&c.extent[3]-c.extent[1]<12).map(c=>`<circle data-map-place="${c.code}" class="oceania-island-locator" cx="${(c.extent[0]+c.extent[2])/2}" cy="${(c.extent[1]+c.extent[3])/2}" r="${4*scale}" aria-label="${escape(c.name+'の位置の目印')}"/>`).join('');
 const inset=state.scope==='country'?`<div class="oceania-context-inset"><svg viewBox="0 0 ${oceaniaWidth} ${oceaniaHeight}" aria-label="オセアニア全体の中の表示範囲">${oceaniaCountries.map(c=>`<path d="${c.path}" fill="${c.code===state.place?'#a15a35':'#d3dfda'}"/>`).join('')}<rect x="${frame[0]}" y="${frame[1]}" width="${frame[2]}" height="${frame[3]}" fill="none" stroke="#9c3d23" stroke-width="8"/></svg><span>全体の中の表示範囲</span></div>`:'';
 const labels=layer.field==='agriculture'?'':state.scope==='country'&&['KIR','PYF'].includes(state.place)?'':oceaniaCountries.filter(c=>state.scope==='country'?c.code===state.place:state.scope==='all'?['AUS','NZL','PNG','FJI','WSM','KIR','PYF'].includes(c.code):getOceaniaTheme(state).countryCodes.includes(c.code)).map(c=>{const [x,y]=labelCoordinates[c.code]?projectOceania(labelCoordinates[c.code]):[(c.extent[0]+c.extent[2])/2,(c.extent[1]+c.extent[3])/2];return x>=frame[0]&&x<=frame[0]+frame[2]&&y>=frame[1]&&y<=frame[1]+frame[3]?`<text aria-label="${escape(c.name)}" x="${x}" y="${y-8*scale}" text-anchor="middle" font-size="${14*scale}">${escape(layer.field==='industry'&&c.code==='NZL'?'NZ':c.name)}</text>`:'';}).join('');
 if(layer.kind==='industry')marks+=renderOceaniaIndustryCatalogMap(state,oceaniaCountries,frame,screen);
 const climateCities=state.field==='nature'&&!state.comparison&&layer.id==='climate'?renderRegionalClimateCities('oceania',projectOceania,frame,scale,labels):'';
 return `<svg viewBox="${frame.join(' ')}" role="${climateCities||layer.kind==='rivers'||layer.field==='industry'&&['industry-all','places'].includes(layer.id)?'group':'img'}" aria-label="${escape(layer.title+'・'+(state.scope==='country'?(oceaniaNames[state.place]??'オセアニア全体'):state.scope==='theme'?getOceaniaTheme(state).title:'オセアニア全体'))}" data-scene="${sceneId}"><defs><clipPath id="${clip}">${paths}</clipPath><pattern id="${missing}" width="${7*scale}" height="${7*scale}" patternUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="#e6e3d6"/><path d="M0 ${7*scale}L${7*scale} 0" stroke="#b3b0a3" stroke-width="${scale}"/></pattern>${farmingDefs}</defs>${context.map(p=>`<path d="${p}" class="oceania-context"/>`).join('')}<g fill="${layer.kind==='raster'||layer.kind==='farming'?`url(#${missing})`:'#f0eee3'}">${paths}</g>${layer.field==='industry'?oceaniaCountries.map(c=>`<path data-map-place="${c.code}" class="oceania-country${outlineOnly?' is-outline-only':''}${c.code===state.place?' is-selected':''}" d="${c.path}" fill-rule="evenodd" aria-label="${escape(c.name+'を選ぶ')}"/>`).join(''):''}${layer.field==='industry'?locators:''}${marks}${layer.field==='industry'?'':oceaniaCountries.map(c=>`<path ${layer.field==='agriculture'||outlineOnly?'':`data-map-place="${c.code}"`} class="oceania-country${outlineOnly?' is-outline-only':''}${c.code===state.place?' is-selected':''}" d="${c.path}" fill-rule="evenodd" aria-label="${escape(c.name+(layer.field==='agriculture'||outlineOnly?'の輪郭':'を選ぶ'))}"/>`).join('')}${layer.field==='industry'?'':locators}${labels}${layer.id==='precipitation'?renderRegionalPrecipitationLabels('oceania',projectOceania,frame,scale):''}${climateCities}</svg>${inset}`;
}
export function oceaniaCoverage(layer:OceaniaLayer,state:OceaniaState):string{
 let text=layer.coverage;const country=oceaniaNames[state.place];
 if(country&&['wheat','coconut','cacao','sheep','cattle'].includes(layer.id)){
  const m=['sheep','cattle'].includes(layer.id)?livestockManifest:cropManifest;const cov=(m.layers.find(l=>l.id===layer.id) as any)?.coverage?.[state.place];
  if(cov?.maskCells===0||cov?.validCells===0)text=`${country}：この粗い格子と境界の診断では有効値を確認できません。生産や家畜が0という意味ではありません。`;
 }
 if(country&&(layer.kind==='cities'||layer.id==='density')){const cov=cityData.countryCoverage[state.place as keyof typeof cityData.countryCoverage];if(cov?.sourceUrbanCentres===0)text+=` ${country}の定義を満たす都市中心は未収録です。人口ゼロを意味しません。`;}
 const focus=oceaniaFocusName(state);if(focus)text=`${country}：${focus}の代表範囲に拡大。離島を含む国・地域全体は「全体」で確認できます。 `+text;
 if(layer.id==='density'&&country){const keys:Record<string,string>={AUS:'australia',NZL:'new-zealand',PNG:'papua-new-guinea',FJI:'fiji',KIR:'tarawa',PYF:'tahiti',WSM:'samoa'};const key=state.scope==='country'?(keys[state.place]??'overview'):'overview';const cov=(populationManifest as any).views[key]?.countryCoverage?.[state.place];if(cov?.landPixels===0)text+=` ${country}は、この表示間隔と陸域境界では島内の画素中心を確保できません。人口ゼロを意味しません。`;}
 return text;
}

export const oceaniaOverviewReadings={
  nature:{title:'オセアニアの自然環境を読む',takeaway:'高圧帯と海からの距離による内陸の乾燥、北部の季節風、沿岸・島の海洋の影響を比べます。都市名を選ぶと、雨温図と農業・森林につながる理由を読めます。',explanation:'名称付きの観測所を選ぶと、地図の表示範囲を保ったまま雨温図と気候の理由を読めます。北部の雨季、内陸の乾燥、沿岸・島の海洋の影響を比べます。 気候区分の分布を共通の土台にします。地図直下の地域・項目を選ぶと、その場所の自然条件と農業・交通・制度をつなぐ説明に切り替わります。降水量と標高は地図の分布で選べます。主要河川の位置は地図で選べます。流向・河口、流域・地下水の資料は未整備です。'},
  agriculture:{title:'オセアニアの農林業を読む',takeaway:'小麦は南部の冬雨の弧、牛は北部と内陸の草地、羊は南部とNZ、ココナツ・カカオは赤道近くの島々。雨の量と季節が分布の骨組みをつくります。',explanation:'保存済みの2020年3作物・2畜産を同時表示します。作物はha／元5分セルのモデル収穫面積、家畜は頭／km²のモデル密度です。品目選択ではその数量色を表示し、ほかの作物の正値輪郭と家畜の点を残します。作物選択では家畜を薄くします。輪郭や点は農場境界・個体ではありません。代表名称は保存格子の正値かつ陸域内の例示位置です。白い数量面は有効0、灰色斜線は未収録です。元の数量・年・単位・解像度とCC BY 4.0の帰属を保持し、補間・国計・量の足し合わせは行いません。保存5品目は全国の上位10品目・順位を意味しません。林業は別ページで事例と一部地域の森林参考図を示します。全域の森林分布、国別生産・貿易・世界シェアと推移は未整備です。'},
  industry:{title:'オセアニアの主要産業を読む',takeaway:'豪州の鉱床・沿岸加工、NZの集乳圏・植林材加工、PNG（パプアニューギニア）の金・銅・LNG、ニューカレドニアのニッケル、太平洋島嶼の水産加工・観光が異なる条件で集積する。',explanation:'鉱床に制約される採掘、原料・電力・港に支えられる加工、大学や観光資源に結び付くサービスを18産業で示します。資源輸出の大きい豪州だけで島々の経済を代表させません。都市案内と国計注記は工場ではなく、記号サイズは生産量を表しません。統計は地図下で対象年・分母・工程を区別します。'},
  population:{title:'オセアニアの人口分布を読む',takeaway:'沿岸と内陸、大陸と小さな島の居住を、交通・公共サービス・制度と合わせて比べます。',explanation:'人口密度と都市中心を切り替え、地図直下の項目や国・地域を選んで暮らしの背景を読みます。未収録は無人を意味せず、都市中心は国全体の人口の代用ではありません。人種・民族と宗教の地域分布資料は未整備です。'},
 };
