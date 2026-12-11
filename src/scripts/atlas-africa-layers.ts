import {africaBeverageBelts,africaBeverageLabels,africaBeverageLinks,africaBeverageNote,africaBeveragePointNote,isAfricaBeverage} from '../data/atlas/africa-beverage-belts.ts';
import {withBase} from '../lib/urls.ts';
import {projectAfrica,africaWidth,africaHeight} from '../lib/atlas-africa-geometry.ts';
import {africaAgriFocusedLayer,africaAgriVisibleLayers,countries,type State} from '../data/atlas/africa-atlas.ts';
import {africaRiverForFeature,africaRiverSelectedColor} from '../data/atlas/africa-river-reading.ts';
import neighbours from '../data/atlas/africa-neighbours.json' with {type:'json'};
import {africaClimateCities} from '../data/atlas/africa-climate-cities.ts';
import {africaReligionRows,africaReligionGroups,africaReligionOverview} from '../data/atlas/africa-religion-overview.ts';
import {africaLanguageAsset,africaLanguageFamilies,africaLanguageOverview,type AfricaLanguagePoint} from '../data/atlas/africa-language-overview.ts';
import {africaEthnicityEvidence} from '../data/atlas/africa-ethnicity-evidence.ts';
import {africaTerrainLabels,africaRiverLabels,africaSeaLabels,africaCurrentLabels,africaWindLabels,africaTerrainRanges} from '../data/atlas/africa-natural-labels.ts';

type Row=Record<string,any>;
type Feature={type:string;id?:string;geometry:Row;properties:Row};
export type AfricaLayerKey={id:string;label:string;color:string;code?:string;description?:string};
export type AfricaLayerView={key:string;ready:boolean;loading:boolean;error:string;title:string;period:string;unit:string;scope:string;method:string;sourceUrl:string;sourceLabel:string;legend:AfricaLayerKey[];takeaway:string;description:string;guide?:boolean;languagePoints?:AfricaLanguagePoint[];selectedVisible?:boolean;visibleLayers?:{key:string;title:string;unit:string;color:string;ready:boolean;loading:boolean;error:string;period:string;sourceUrl:string;sourceLabel:string}[]};
type Loaded={value?:any;error?:string;promise?:Promise<void>};
const SVG='http://www.w3.org/2000/svg';
export const africaClimateClassAnchors=[{coordinates:[10,24],id:4,label:'BWh'},{coordinates:[20,0],id:1,label:'Af'},{coordinates:[23,-9],id:3,label:'Aw'},{coordinates:[38,12],id:12,label:'Cwb'},{coordinates:[19,-33],id:8,label:'Csa'}] as const;
export const africaCommodityColors:Record<string,string>={maize:'#c59320',rice:'#287daa',wheat:'#8b64aa',cassava:'#268365',cattle:'#98513e',goats:'#aa6b28',sheep:'#50698c',coffee:'#a52c69',tea:'#086d78'};
export const africaCommodityLabels:Record<string,string>={maize:'とうもろこし',rice:'稲',wheat:'小麦',cassava:'キャッサバ',cattle:'牛',goats:'ヤギ',sheep:'羊',coffee:'コーヒー',tea:'茶'};
export function africaCommodityColor(key:string):string{return africaCommodityColors[key.replace(/^crop-|^livestock-/,'').replace(/-harvested$|-production$/,'')]??'#567c77';}
/** Existing country locator, deliberately distinct from a crop-summary anchor. */
export function africaAgriContextPlace(overview:boolean,focused:string,activeKeys:string[],viewport:number[]){
 const rice='crop-rice-harvested';
 if(!activeKeys.includes(rice)||!overview&&focused!==rice)return null;
 const place=countries.find(country=>country.code==='MDG');if(!place)return null;
 const [x,y]=projectAfrica(place.point);
 return x>=viewport[0]&&x<=viewport[0]+viewport[2]&&y>=viewport[1]&&y<=viewport[1]+viewport[3]?place:null;
}
/** Farming base layer: the river lines and landform names that the farming
 * distributions are read against. Names reuse the sourced natural-label anchors. */
export const africaFarmingBase={
 rivers:['nile','niger','volta','congo','zambezi','limpopo','orange'],
 areas:['atlas','sahara','sahel','ethiopian-highlands','congo-basin','rift','kalahari'],
 // Natural Earth 1:50m names (rivers.geojson sourceName) drawn for each river,
 // including the main tributaries that carry it into the farming areas.
 riverSources:{nile:['Nile','White Nile','Blue Nile','Abay'],niger:['Niger','Benue','Bénoué'],volta:['Volta','Black Volta','White Volta'],congo:['Congo','Lualaba'],zambezi:['Zambezi'],limpopo:['Limpopo'],orange:['Orange']} as Record<string,readonly string[]>,
} as const;
export function africaFarmingRiverId(sourceName:unknown):string|undefined{return Object.entries(africaFarmingBase.riverSources).find(([,names])=>names.includes(String(sourceName)))?.[0];}
export type AfricaFarmingBaseLabel={id:string;kind:'area'|'river';label:string;anchor:number[];x:number;y:number;w:number;h:number};
type Box={x:number;y:number;w:number;h:number};
/** Lays out the base names after the commodity names, so a base name moves or
 * drops where it would cover a crop or livestock name. Boxes use the commodity
 * convention: x is the left edge, y the text baseline, h the height above it. */
export function layoutAfricaFarmingBase(viewport:number[],labelScale:number,occupied:Box[]):AfricaFarmingBaseLabel[]{
 const items=[
  ...africaFarmingBase.areas.map(id=>({id,kind:'area' as const,source:africaTerrainLabels.find(item=>item.id===id)})),
  ...africaFarmingBase.rivers.map(id=>({id,kind:'river' as const,source:africaRiverLabels.find(item=>item.id===id)})),
 ];
 const placed:AfricaFarmingBaseLabel[]=[],gap=3*labelScale;
 const hits=(box:Box,other:Box)=>box.x<other.x+other.w+gap&&box.x+box.w+gap>other.x&&box.y-box.h<other.y+gap&&box.y+gap>other.y-other.h;
 for(const {id,kind,source}of items){
  if(!source)continue;const coordinates=source.coordinates as readonly number[];
  const [ax,ay]=projectAfrica([coordinates[0],coordinates[1]]),font=(kind==='area'?13:12)*labelScale,w=source.label.length*font,h=font*1.15;
  if(ax<viewport[0]||ax>viewport[0]+viewport[2]||ay<viewport[1]||ay>viewport[1]+viewport[3])continue;
  for(const [dx,dy] of [[0,0],[0,-1.5*h],[0,1.5*h],[-w*.6,0],[w*.6,0],[0,-3*h],[0,3*h]]){
   const box={x:ax-w/2+dx,y:ay+h/2+dy,w,h};
   if(box.x<viewport[0]||box.x+w>viewport[0]+viewport[2]||box.y-h<viewport[1]||box.y>viewport[1]+viewport[3])continue;
   if(occupied.some(other=>hits(box,other))||placed.some(other=>hits(box,other)))continue;
   placed.push({id,kind,label:source.label,anchor:[coordinates[0],coordinates[1]],...box});break;
  }
 }
 return placed;
}
const text=(v:any,fallback=''):string=>typeof v==='string'?v:v===null||v===undefined?fallback:String(v);
const note=(v:any,fallback=''):string=>typeof v==='string'?v:Array.isArray(v)?v.map(item=>note(item)).filter(Boolean).join(' '):v&&typeof v==='object'?text(v.note??v.description??v.label,fallback):fallback;
const label=(r:Row)=>text(r.label??r.nameJa??r.name??r.code??r.id);
export function africaGridValueLabel(value:number):string {
 return value>0&&value<.001?new Intl.NumberFormat('ja-JP',{maximumSignificantDigits:4}).format(value):value.toLocaleString('ja-JP');
}
export function africaActualLayerKey(state:Pick<State,'field'|'topic'|'water'> & Partial<Pick<State,'crop'|'livestock'|'cropMeasure'>>):string {
 if(state.field==='nature')return state.topic==='water'?`water-${state.water}`:state.topic;
 if(state.field==='agriculture')return state.topic==='farming'?`crop-${state.crop??'maize'}-${state.cropMeasure??'harvested'}`:state.topic==='livestock'?`livestock-${state.livestock??'cattle'}`:'';
 return state.field==='population'?state.topic:'';
}
/** Union adjacent source-summary cells into filled belts; keep every component. */
export function africaProductionZonePath(cells:number[][],bounds:number[]):string {
 const present=new Set(cells.map(([r,c])=>`${r},${c}`)),edges=new Map<string,string[]>();
 const add=(a:string,b:string)=>edges.set(a,[...(edges.get(a)??[]),b]);
 for(const [r,c]of cells){
  if(!present.has(`${r-1},${c}`))add(`${r},${c}`,`${r},${c+1}`);
  if(!present.has(`${r},${c+1}`))add(`${r},${c+1}`,`${r+1},${c+1}`);
  if(!present.has(`${r+1},${c}`))add(`${r+1},${c+1}`,`${r+1},${c}`);
  if(!present.has(`${r},${c-1}`))add(`${r+1},${c}`,`${r},${c}`);
 }
 let d='';
 while(edges.size){const first=edges.keys().next().value!,ring:number[][]=[];let at=first;
  do{const [r,c]=at.split(',').map(Number);ring.push(projectAfrica([bounds[0]+c,bounds[3]-r]));const next=edges.get(at)!;at=next.pop()!;if(!next.length)edges.delete(r+','+c);}while(at!==first&&edges.has(at));
  // A short quadratic corner stays within 0.2 summary degrees. This is a
  // generalised display of source cells, never a newly measured field edge.
  const corners=ring.map((point,i)=>{const before=ring[(i+ring.length-1)%ring.length],after=ring[(i+1)%ring.length];return {point,incoming:point.map((v,k)=>v*.8+before[k]*.2),outgoing:point.map((v,k)=>v*.8+after[k]*.2)};});
  if(corners.length){d+=`M${corners[0].incoming.join(',')}`;for(const c of corners)d+=`Q${c.point.join(',')} ${c.outgoing.join(',')}L${corners[(corners.indexOf(c)+1)%corners.length].incoming.join(',')}`;d+='Z';}
 }
 return d;
}
export function africaLayerPath(geometry:Row):string {
 const line=(points:number[][])=>points.map((point,index)=>{const [x,y]=projectAfrica(point);return `${index?'L':'M'}${x.toFixed(2)},${y.toFixed(2)}`;}).join('');
 if(geometry.type==='LineString')return line(geometry.coordinates);
 if(geometry.type==='MultiLineString')return geometry.coordinates.map(line).join('');
 if(geometry.type==='Polygon')return geometry.coordinates.map((ring:number[][])=>line(ring)+'Z').join('');
 if(geometry.type==='MultiPolygon')return geometry.coordinates.flatMap((polygon:number[][][])=>polygon.map(ring=>line(ring)+'Z')).join('');
 return '';
}
export function africaGridValue(bytes:Uint8Array,metadata:Row,lon:number,lat:number):number|null {
 const bounds=metadata.bounds??[-27,-36,64,39],width=Number(metadata.width),height=Number(metadata.height);
 if(!Number.isInteger(width)||!Number.isInteger(height)||lon<bounds[0]||lon>=bounds[2]||lat<=bounds[1]||lat>bounds[3])return null;
 const col=Math.floor((lon-bounds[0])/(bounds[2]-bounds[0])*width),row=Math.floor((bounds[3]-lat)/(bounds[3]-bounds[1])*height),index=row*width+col;
 const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const value=metadata.encoding?.includes('float32')?index*4+3<bytes.length?data.getFloat32(index*4,true):null:metadata.encoding?.includes('int16')?index*2+1<bytes.length?data.getInt16(index*2,true):null:index<bytes.length?bytes[index]:null;
 return value===metadata.noData||value===null||!Number.isFinite(value)?null:value;
}
export function africaRasterCategory(value:number,layer:Row):{id:string;color:string}|null {
 if(value===layer.noData||!Number.isFinite(value))return null;
 if(layer.zeroValue!==undefined&&value===layer.zeroValue)return {id:text(layer.zeroId,'zero'),color:layer.zeroColor};
 if(layer.breaks){const bucket=layer.breaks.findIndex((edge:number)=>value<edge),index=bucket<0?layer.colors.length-1:bucket;return {id:text((layer.positiveLegend??layer.legend)?.[index]?.id,String(index)),color:layer.colors[index]};}
 const category=layer.classes?.find((row:Row)=>Number(row.id)===value);return category?{id:text(category.id),color:category.color}:null;
}

/** Trace only edges between selected and unselected display cells, retaining holes and gaps. */
export function africaGridClassOutline(bytes:Uint8Array,layer:Row,classId:string):string {
 const width=Number(layer.width),height=Number(layer.height),bounds=layer.bounds??[-27,-36,64,39];
 if(!classId||!Number.isInteger(width)||width<=0||!Number.isInteger(height)||height<=0)return '';
 const stride=layer.encoding?.includes('float32')?4:layer.encoding?.includes('int16')?2:1;
 const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),selected=new Uint8Array(width*height);
 for(let index=0;index<selected.length&&index*stride+stride<=bytes.byteLength;index++){
  const value=stride===4?data.getFloat32(index*4,true):stride===2?data.getInt16(index*2,true):bytes[index];
  selected[index]=Number(africaRasterCategory(value,layer)?.id===classId);
 }
 const [left,top]=projectAfrica([bounds[0],bounds[3]]),[right,bottom]=projectAfrica([bounds[2],bounds[1]]);
 const x=(column:number)=>(left+(right-left)*column/width).toFixed(2),y=(row:number)=>(top+(bottom-top)*row/height).toFixed(2),segments:string[]=[];
 // Coalesce collinear edges without joining disconnected outlines across empty cells.
 for(let row=0;row<=height;row++){
  let start=-1;
  for(let col=0;col<=width;col++){
   const edge=col<width&&(row>0?selected[(row-1)*width+col]:0)!==(row<height?selected[row*width+col]:0);
   if(edge&&start<0)start=col;
   if(!edge&&start>=0){segments.push(`M${x(start)},${y(row)}H${x(col)}`);start=-1;}
  }
 }
 for(let col=0;col<=width;col++){
  let start=-1;
  for(let row=0;row<=height;row++){
   const edge=row<height&&(col>0?selected[row*width+col-1]:0)!==(col<width?selected[row*width+col]:0);
   if(edge&&start<0)start=row;
   if(!edge&&start>=0){segments.push(`M${x(col)},${y(start)}V${y(row)}`);start=-1;}
  }
 }
 return segments.join('');
}

export function createAfricaLayerRenderer(root:HTMLElement,onReady:()=>void,fetcher:typeof fetch=fetch){
 const cache=new Map<string,Loaded>(),paths=new WeakMap<object,string>();
 const baseGroup=root.querySelector<SVGGElement>('[data-africa-actual-layer]')!;
 let group=baseGroup;
 const agriGroups=new Map<string,SVGGElement>(),rasterCache=new Map<string,string>(),outlineCache=new Map<string,string>();
 const viewCache=new Map<string,{manifest:Row;layer:Row;base:string;view:AfricaLayerView;grid?:Uint8Array}>();
 let currentKey='',lastPaint='',visibleKeys:string[]=[],agriMode=false;
 let lastAgriPaint='';
 const notify=()=>{if(root.isConnected)onReady();};
 function request(url:string,binary=false):Loaded {
  const found=cache.get(url);if(found)return found;
  const loaded:Loaded={};cache.set(url,loaded);
  loaded.promise=(async()=>{try{const response=await fetcher(url);if(!response.ok)throw new Error(`HTTP ${response.status}`);let bytes=new Uint8Array(await response.arrayBuffer());if(bytes[0]===31&&bytes[1]===139)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());loaded.value=binary?bytes:JSON.parse(new TextDecoder().decode(bytes));}catch(error){loaded.error=error instanceof Error?error.message:'取得失敗';}finally{loaded.promise=undefined;notify();}})();
  return loaded;
 }
 const svg=(tag:string,attrs:Row)=>{const node=document.createElementNS(SVG,tag);for(const [key,value]of Object.entries(attrs))node.setAttribute(key,String(value));return node;};
 function paintClimateLabels(state:State,layer:Row,grid:Uint8Array|undefined){
  const map=group.ownerSVGElement,box=map?.getBoundingClientRect(),viewport=(map?.getAttribute('viewBox')??`0 0 ${africaWidth} ${africaHeight}`).split(/[ ,]+/).map(Number),scale=Math.max(viewport[2]/(box?.width||700),viewport[3]/(box?.height||580));
  const occupied:{x:number;y:number;w:number;h:number}[]=[];
  const classLabels:SVGElement[]=[];
  const inside=(coordinates:readonly number[])=>{const [x,y]=projectAfrica([...coordinates]);return x>=viewport[0]&&x<=viewport[0]+viewport[2]&&y>=viewport[1]&&y<=viewport[1]+viewport[3];};
  // Codes sit directly in source-class cells. They never depend on whether
  // city labels found room, and never acquire leaders, dots or arrows.
  if(grid)for(const item of africaClimateClassAnchors){
   if(!inside(item.coordinates)||africaGridValue(grid,layer,item.coordinates[0],item.coordinates[1])!==item.id)continue;
   const [x,y]=projectAfrica([...item.coordinates]),w=item.label.length*9*scale,h=18*scale;
   const node=svg('text',{x,y,'text-anchor':'middle','dominant-baseline':'middle','font-size':14*scale,'font-weight':800,fill:'#183d4a',stroke:'#fffdf8','stroke-width':3*scale,'paint-order':'stroke','data-africa-climate-map-label':String(item.id),'pointer-events':'none',class:'africa-climate-map-label'});node.textContent=item.label;classLabels.push(node);
   occupied.push({x:x-w/2,y:y+h/2,w,h});
  }
  const matrix=map?.getScreenCTM?.();
  const labelViewport=matrix&&box&&matrix.a>0&&matrix.d>0?[(box.left-matrix.e)/matrix.a,(box.top-matrix.f)/matrix.d,box.width/matrix.a,box.height/matrix.d]:viewport;
  const cityWidth=(name:string)=>(Array.from(name).reduce((n,c)=>n+(/[ -~]/.test(c)?8:14),0)+12)*scale;
  const islandIds=['mahajanga','toamasina','antananarivo','toliara'];
  const islandCities=islandIds.map(id=>africaClimateCities.find(city=>city.id===id)!);
  const islandPositions=new Map<string,{x:number;y:number;w:number;h:number}>();
  if(islandCities.every(city=>inside(city.coordinates))){
   const points=new Map(islandCities.map(city=>[city.id,projectAfrica(city.coordinates)]));
   const [northX,northY]=points.get('mahajanga')!;
   const westEdge=northX-12*scale;
   for(const city of islandCities){
    const [cx,cy]=points.get(city.id)!,w=cityWidth(city.name),h=23*scale;
    // Two short, ordered columns around the actual Madagascar station cluster.
    // Reserve these nearby names before placing the more widely spaced cities.
    const west=city.id==='mahajanga'||city.id==='antananarivo';
    const leftEdge=city.id==='antananarivo'?Math.min(westEdge,points.get('toliara')![0]-11*scale):westEdge;
    const x=west?leftEdge-w:cx+12*scale;
    const y=city.id==='antananarivo'?cy+22*scale:city.id==='toliara'?cy+32*scale:city.id==='mahajanga'?northY+8*scale:northY-15*scale;
    islandPositions.set(city.id,{x:Math.max(labelViewport[0]+5*scale,Math.min(labelViewport[0]+labelViewport[2]-w-5*scale,x)),y:Math.max(labelViewport[1]+h+5*scale,Math.min(labelViewport[1]+labelViewport[3]-6*scale,y)),w,h});
   }
  }
  const pointBoxes=africaClimateCities.filter(city=>inside(city.coordinates)).map(city=>{const [x,y]=projectAfrica(city.coordinates);return {x:x-9*scale,y:y-9*scale,w:18*scale,h:18*scale};});
  for(const city of africaClimateCities){
   if(!inside(city.coordinates))continue;
   const [cx,cy]=projectAfrica(city.coordinates),selected=state.city===city.id;
   const marker=svg('g',{'data-africa-city':city.id,'data-africa-city-point':city.id,role:'button',tabindex:0,'aria-label':city.name+'の雨温図を読む','aria-pressed':String(selected),class:'africa-map-pick-label'});
   marker.append(svg('circle',{cx,cy,r:13*scale,fill:'transparent'}),svg('circle',{cx,cy,r:(selected?7:5.5)*scale,fill:selected?'#a64e29':'#214f70',stroke:'#fff','stroke-width':2,'vector-effect':'non-scaling-stroke'}));group.append(marker);
   const font=14*scale,w=cityWidth(city.name),h=23*scale,gap=5*scale;
   const minX=labelViewport[0]+5*scale,maxX=labelViewport[0]+labelViewport[2]-w-5*scale,minY=labelViewport[1]+h+5*scale,maxY=labelViewport[1]+labelViewport[3]-6*scale;
   const candidates:{x:number;y:number;w:number;h:number}[]=[];
   for(const offset of [-18,32,-10,24,-39,53,-68,82,-97,111,-126,140,-155,169])for(const dx of [gap,-w-gap])candidates.push({x:Math.max(minX,Math.min(maxX,cx+dx)),y:Math.max(minY,Math.min(maxY,cy+offset*scale)),w,h});
   // If a dense coastal group needs more room, search the whole quiet ocean
   // margin. The leader still locates the exact station, never a nearby city.
   const margin:{x:number;y:number;w:number;h:number}[]=[];
   for(let y=minY;y<=maxY;y+=28*scale)for(let x=minX;x<=maxX;x+=24*scale)margin.push({x,y,w,h});
   candidates.push(...margin);
   const distance=(p:{x:number;y:number;w:number;h:number})=>Math.hypot(Math.max(p.x-cx,0,cx-p.x-p.w),Math.max(p.y-p.h+4*scale-cy,0,cy-p.y-4*scale));
   candidates.sort((a,b)=>distance(a)-distance(b)||Math.hypot(a.x+a.w/2-cx,a.y-a.h/2-cy)-Math.hypot(b.x+b.w/2-cx,b.y-b.h/2-cy));
   const clear=(p:{x:number;y:number;w:number;h:number})=>![...islandPositions].some(([id,o])=>id!==city.id&&p.x<o.x+o.w+gap&&p.x+p.w+gap>o.x&&p.y-p.h<o.y+gap&&p.y+gap>o.y-o.h)&&!occupied.some(o=>p.x<o.x+o.w+gap&&p.x+p.w+gap>o.x&&p.y-p.h<o.y+gap&&p.y+gap>o.y-o.h)&&!pointBoxes.some(o=>p.x<o.x+o.w&&p.x+p.w>o.x&&p.y-p.h+4*scale<o.y+o.h&&p.y+4*scale>o.y);
   const local=islandPositions.get(city.id);
   const position=local&&clear(local)?local:candidates.find(clear);
   if(!position)continue;occupied.push(position);
   const label=svg('g',{'data-africa-city':city.id,'data-africa-city-label':city.id,role:'button',tabindex:0,'aria-label':city.name+'の雨温図を読む','aria-pressed':String(selected),class:'africa-map-pick-label'});
   // A decorative leader must not enlarge the button's bounding box: its
   // centre could otherwise fall over empty ocean instead of the label.
   group.append(svg('path',{d:`M${cx},${cy}L${Math.max(position.x,Math.min(position.x+w,cx))},${position.y-8*scale}`,fill:'none',stroke:'#315975','stroke-width':1,'vector-effect':'non-scaling-stroke','pointer-events':'none','aria-hidden':'true','data-africa-city-leader':city.id}));
   label.append(svg('rect',{x:position.x,y:position.y-h+4*scale,width:w,height:h,rx:3*scale,fill:selected?'#fff0df':'#fffdf8',stroke:selected?'#a64e29':'#43677b','stroke-width':1,'vector-effect':'non-scaling-stroke'}));
   const title=svg('text',{x:position.x+6*scale,y:position.y-3*scale,'font-size':font,'font-weight':750,fill:'#214f70','text-decoration':'underline'});title.textContent=city.name;label.append(title);group.append(label);
  }
  // Nearby station points and city leaders cannot obscure the direct codes.
  group.append(...classLabels);
 }
 function paintPopulationLabels(){
  const map=group.ownerSVGElement,box=map?.getBoundingClientRect(),viewport=(map?.getAttribute('viewBox')??`0 0 ${africaWidth} ${africaHeight}`).split(/[ ,]+/).map(Number),scale=Math.max(viewport[2]/(box?.width||700),viewport[3]/(box?.height||580));
  const labels=svg('g',{'data-africa-population-labels':'','pointer-events':'none'});
  // Existing country locator coordinates provide context, not density values.
  for(const country of countries.filter(c=>['DZA','MAR','EGY','NGA','ETH','COD','ZAF','MDG','SDN','KEN','TZA','MLI','NER','AGO'].includes(c.code))){const [x,y]=projectAfrica(country.point);const text=svg('text',{x,y,'text-anchor':'middle','font-size':12*scale,fill:'#536264','fill-opacity':.7,stroke:'#fffdf8','stroke-width':2*scale,'paint-order':'stroke','data-africa-population-country':country.code});text.textContent=country.name;labels.append(text);}
  const cities:[string,number,number,number,number][]=[['カイロ',31.24,30.04,6,-8],['ラゴス',3.38,6.52,-58,20],['アビジャン',-4.03,5.35,-68,-9],['アクラ',-.2,5.56,-16,35],['カノ',8.52,12,6,-8],['アブジャ',7.489505,9.05462,8,18],['キンシャサ',15.32,-4.32,-80,16],['アディスアベバ',38.75,9.03,-110,-12],['ナイロビ',36.82,-1.29,8,4],['ダルエスサラーム',39.28,-6.82,7,20],['ヨハネスブルク',28.05,-26.2,8,6],['ケープタウン',18.42,-33.93,-65,20],['アンタナナリボ',47.51,-18.88,-116,16]];
  for(const item of africaTerrainLabels.filter(item=>['sahara','namib','kalahari'].includes(item.id))){const [x,y]=projectAfrica([...item.coordinates]);const label=svg('text',{x,y,'text-anchor':'middle','font-size':13*scale,fill:'#7a6b4e',stroke:'#fffdf8','stroke-width':4*scale,'paint-order':'stroke','data-africa-population-desert':item.id});label.textContent=item.label;labels.append(label);}
  for(const [name,lon,lat,dx,dy]of cities){const [x,y]=projectAfrica([lon,lat]);if(x<viewport[0]||x>viewport[0]+viewport[2]||y<viewport[1]||y>viewport[1]+viewport[3])continue;
   // A small hollow locator identifies a city, never a population quantity.
   labels.append(svg('circle',{cx:x,cy:y,r:1.8*scale,fill:'#fffdf8','fill-opacity':.7,stroke:'#59747d','stroke-width':1,'vector-effect':'non-scaling-stroke','data-africa-population-locator':name}));
   const width=Array.from(name).length*14*scale,tx=Math.max(viewport[0]+6*scale,Math.min(viewport[0]+viewport[2]-width-6*scale,x+dx*scale)),ty=Math.max(viewport[1]+18*scale,Math.min(viewport[1]+viewport[3]-10*scale,y+dy*scale));
   const text=svg('text',{x:tx,y:ty,'font-size':14*scale,'font-weight':750,fill:'#35515c',stroke:'#fffdf8','stroke-width':4*scale,'paint-order':'stroke','data-africa-population-city':name});text.textContent=name;labels.append(text);}
  group.append(labels);
 }
 const setup=(key:string)=>{
  if(key==='climate')return {base:withBase('/assets/atlas/africa-physical-v1/'),family:'physical',id:key};
  if(['terrain','elevation'].includes(key)||key.startsWith('water-'))return {base:withBase('/assets/atlas/africa-natural-presentation-v2/'),family:'natural',id:key==='water-rain'?'rain':key==='water-basin'?'basins':key==='water-river'?'rivers':key};
  if(['ethnicity','religion'].includes(key))return {base:withBase('/assets/atlas/africa-settlements-v1/'),family:'social',id:key};
  if(key==='distribution')return {base:withBase('/assets/atlas/africa-population-v1/'),family:'population',id:'population'};
  if(key.startsWith('crop-'))return {base:withBase('/assets/atlas/africa-crops-v1/'),family:'crops',id:key.slice(5)};
  if(key.startsWith('livestock-'))return {base:withBase('/assets/atlas/africa-livestock-v1/'),family:'livestock',id:key.slice(10)};
  return null;
 };
 function renderOne(state:State,mode:'original'|'presence'|'positive'|'zero'='original',borders=true):AfricaLayerView|null {
  const key=africaActualLayerKey(state),config=setup(key);currentKey=key;
  if(key==='religion'||key==='language'){
   const religion=key==='religion',overview=religion?africaReligionOverview:africaLanguageOverview,language=religion?null:request(withBase(africaLanguageAsset));
   const languagePoints:AfricaLanguagePoint[]=language?.value?.points??[],selectedLanguage=languagePoints.find(point=>'language:'+point.id===state.layerClass);
   const legend:AfricaLayerKey[]=(religion?africaReligionGroups:africaLanguageFamilies).map(item=>({...item}));
   if(selectedLanguage)legend.push({id:'language:'+selectedLanguage.id,label:selectedLanguage.name,color:africaLanguageFamilies.find(row=>row.id===selectedLanguage.family)?.color??'#899590',description:'言語資料の記録位置。話者面や人数ではありません。'});
   const paint=[key,state.place,state.layerClass,language?.value?'loaded':'',group.ownerSVGElement?.getAttribute('viewBox'),group.ownerSVGElement?.getBoundingClientRect().width].join('|');
   if(paint!==lastPaint){group.replaceChildren();lastPaint=paint;
    const box=group.ownerSVGElement?.getBoundingClientRect(),viewport=(group.ownerSVGElement?.getAttribute('viewBox')??`0 0 ${africaWidth} ${africaHeight}`).split(/[ ,]+/).map(Number),scale=Math.max(viewport[2]/(box?.width||700),viewport[3]/(box?.height||580));
    if(religion){
     if(!group.ownerSVGElement?.querySelector('#africa-religion-mixed')){const pattern=svg('pattern',{id:'africa-religion-mixed',width:8,height:8,patternUnits:'userSpaceOnUse'});pattern.append(svg('path',{d:'M0 8L8 0',stroke:'#fffdf8','stroke-width':2}));group.ownerSVGElement?.querySelector('defs')?.append(pattern);}
     for(const original of root.querySelectorAll<SVGPathElement>('[data-country-path]')){const row=africaReligionRows.find(item=>item.countryCode===original.dataset.countryPath);if(!row)continue;const attrs={d:original.getAttribute('d')??'',fill:africaReligionGroups.find(item=>item.id===row.primary)!.color,'fill-opacity':.76,'fill-rule':'evenodd','data-africa-religion-country':row.countryCode,'pointer-events':'none'};group.append(svg('path',attrs));if(row.mixed)group.append(svg('path',{...attrs,fill:'url(#africa-religion-mixed)','data-africa-religion-mixed':row.countryCode}));}
    }else {
     for(const point of languagePoints){const category=africaLanguageFamilies.find(item=>item.id===point.family)??africaLanguageFamilies.find(item=>item.id==='other')!,[cx,cy]=projectAfrica(point.coordinates);if(cx<viewport[0]||cy<viewport[1]||cx>viewport[0]+viewport[2]||cy>viewport[1]+viewport[3])continue;const selected=selectedLanguage?.id===point.id,node=svg('circle',{cx,cy,r:2.3*scale,fill:category.color,opacity:state.layerClass&&!selected&&state.layerClass!==category.id?.25:.8,'data-africa-language-point':point.id,'pointer-events':'all',role:'button',tabindex:selected?0:-1,'aria-label':`${point.name}・${point.family}の言語資料を読む`,'aria-pressed':String(selected)}),title=svg('title',{});title.textContent=`${point.name} · ${point.family}（言語資料の記録位置）`;node.append(title);group.append(node);}
     if(selectedLanguage){const [x,y]=projectAfrica(selectedLanguage.coordinates);group.append(svg('circle',{cx:x,cy:y,r:8*scale,fill:'none',stroke:'#365b72','stroke-width':2,'vector-effect':'non-scaling-stroke','pointer-events':'none','data-africa-language-selected':selectedLanguage.id}));const name=svg('text',{x:Math.min(viewport[0]+viewport[2]-180*scale,Math.max(viewport[0]+4*scale,x+11*scale)),y:Math.max(viewport[1]+18*scale,Math.min(viewport[1]+viewport[3]-8*scale,y-10*scale)),'font-size':13*scale,'font-weight':700,fill:'#365b72',stroke:'#fffdf8','stroke-width':3*scale,'paint-order':'stroke','pointer-events':'none','data-africa-language-selected-name':selectedLanguage.id});name.textContent=selectedLanguage.name;group.append(name);const width=typeof name.getBBox==='function'?name.getBBox().width:selectedLanguage.name.length*13*scale;name.setAttribute('x',String(Math.max(viewport[0]+4*scale,Math.min(viewport[0]+viewport[2]-width-4*scale,x+11*scale))));}
    }
    paintBorders(state,group);
   }
   return {key,languagePoints:religion?undefined:languagePoints,ready:religion||!!language?.value,loading:!!language?.promise,error:language?.error??'',title:overview.title,period:religion?'2020年（2025公表）':'Glottolog 5.3（2026）',unit:religion?'国別構成':'言語の記録位置',scope:overview.scope,method:overview.attribution,sourceUrl:overview.source.url,sourceLabel:overview.source.label,legend,takeaway:overview.reading,description:overview.reading};
  }
  const outlineSelection=['climate','terrain','elevation','distribution','water-rain'].includes(key);
  if(key==='ethnicity'){
   const evidence=africaEthnicityEvidence;group.replaceChildren();lastPaint='';
   const original=root.querySelector<SVGPathElement>('[data-country-path="GHA"]');
   if(original)group.append(svg('path',{d:original.getAttribute('d')??'',fill:'none',stroke:'#365b72','stroke-width':2,'stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke','pointer-events':'none','data-africa-ethnicity-source-country':'GHA'}));
   const map=group.ownerSVGElement,box=map?.getBoundingClientRect(),viewport=(map?.getAttribute('viewBox')??`0 0 ${africaWidth} ${africaHeight}`).split(/[ ,]+/).map(Number),scale=Math.max(viewport[2]/(box?.width||700),viewport[3]/(box?.height||580));
   const country=countries.find(row=>row.code==='GHA')!,[x,y]=projectAfrica(country.point);
   if(x>=viewport[0]&&x<=viewport[0]+viewport[2]&&y>=viewport[1]&&y<=viewport[1]+viewport[3]){
    const node=svg('text',{x:x+12*scale,y:y-12*scale,'font-size':14*scale,'font-weight':750,fill:'#365b72',stroke:'#fffdf8','stroke-width':3*scale,'paint-order':'stroke','pointer-events':'none','data-africa-ethnicity-source-label':'GHA'});node.textContent='ガーナ：2021国勢調査';
    const line=svg('tspan',{x:x+12*scale,dy:17*scale,'font-size':12*scale,'font-weight':500});line.textContent='16州の構成・9大分類';node.append(line);group.append(node);
   }
   return {key,guide:true,ready:true,loading:false,error:'',title:evidence.title,period:'2021年国勢調査',unit:'限定した州別の構成',scope:evidence.scope,method:evidence.method,sourceUrl:evidence.source.url,sourceLabel:evidence.source.label,legend:[],takeaway:evidence.reading,description:evidence.limits.join(' ')};
  }
  if(!config||state.view==='statistics'){group.replaceChildren();lastPaint='';return null;}
  const manifestResult=request(config.base+'manifest.json');
  const empty: AfricaLayerView={key,ready:false,loading:!!manifestResult.promise,error:manifestResult.error??'',title:({climate:'気候区分',terrain:'地形の起伏',elevation:'標高',ethnicity:'掲載集団の居住範囲',religion:'掲載集団の宗教的特徴',distribution:'人口の格子分布','water-rain':'降水量の分布','water-river':'河川・湖の中心線','water-basin':'河川の流域'} as Row)[key]??key,period:'',unit:'',scope:'分布データを読み込んでいます。国別統計は下の比較欄で確認できます。',method:'',sourceUrl:'',sourceLabel:'',legend:[],takeaway:'',description:''};
  const manifest=manifestResult.value;if(!manifest){group.replaceChildren();lastPaint='';return empty;}
  const layer:Row=config.family==='social'?manifest.regions?.africa?.[config.id]:manifest.layers?.[config.id]??(config.family==='population'?manifest.population??manifest:{});
  if(!layer||!Object.keys(layer).length){group.replaceChildren();return {...empty,loading:false,error:'この分布は配信対象に含まれていません。'};}
  const rows:Row[]=layer.categories??layer.classes??layer.legend??[];
  const categories=config.family==='social'&&key==='ethnicity'?rows.filter(row=>row.id==='shared'||row.sourceCountries?.includes(state.place)):rows;
  const legend:AfricaLayerKey[]=categories.map(row=>({id:text(row.id),label:label(row),color:text(row.color,'#5b7c77'),code:row.code,description:text(row.description)}));
  if(!legend.length&&layer.breaks){const colors=layer.colors??[];for(let i=0;i<colors.length;i++)legend.push({id:String(i),label:i===0?`${layer.breaks[0]}未満`:i===colors.length-1?`${layer.breaks.at(-1)}以上`:`${layer.breaks[i-1]}〜${layer.breaks[i]}未満`,color:colors[i]});}
  const source=layer.source??manifest.sources?.[config.id]??manifest.source??{};
  const rawPeriod=text(layer.period??source.period??layer.sourcePeriod??manifest.period??manifest.year);
  const period=rawPeriod.includes('ETOPO 2022')?'ETOPO 2022版（観測年は複数）':rawPeriod;
  const scope=config.family==='social'?`GeoEPR掲載の政治的に関連する集団の事例です。全住民の分布・構成比ではありません。${note(layer.unlisted)}`:note(layer.scope??layer.limitations??manifest.scope??manifest.limitations,'国の平均ではなく、出典に基づく空間分布です。');
  const input=config.family==='livestock'?layer.countryInputs?.[state.place]:undefined;
  const inputMethod=config.family==='livestock'?` 選択国の入力統計年：${input?.censusYear??'未記載'}。${input?.averageSpatialResolutionKm!==null&&input?.averageSpatialResolutionKm!==undefined?`元統計の平均空間解像度：約${input.averageSpatialResolutionKm} km（表示格子の5分角とは別）。`:''}${input?.inputSource?`入力統計の機関：${input.inputSource}。`:''}`:'';
  const view: AfricaLayerView={...empty,title:text(layer.title,empty.title),period,unit:key==='climate'?'気候区分':text(layer.unit??source.unit),scope,method:note(layer.method??manifest.method)+inputMethod,sourceUrl:text(layer.sourceUrl??source.url??source.sourceUrl??manifest.sources?.[0]?.page??manifest.sources?.[0]?.url),sourceLabel:text(layer.sourceLabel??source.label??source.name??source.publisher??layer.publisher,'分布の原典・加工方法'),legend,loading:false,error:'',takeaway:text(layer.takeaway),description:text(layer.description??layer.definition)};
  const file=layer.file??layer.contours??layer.geometry??(typeof layer.geojson==='string'?layer.geojson:undefined);
  const data=file?request(config.base+file):null;
  const contourLabels=layer.labels?request(config.base+layer.labels):null;
  const mainRivers=config.family==='natural'&&['water-basin','terrain','elevation'].includes(key)?request(config.base+manifest.layers.rivers.file):null;
  const grid=layer.grid?request(config.base+layer.grid,true):null;
  if(data?.error||grid?.error){const failed={...view,error:data?.error??grid?.error??'',ready:false};viewCache.set(key,{manifest,layer,base:config.base,view:failed});return failed;}
  const ready=!!layer.image||!!data?.value;
  const output={...view,ready,loading:!!data?.promise||!!grid?.promise||!!mainRivers?.promise||!!contourLabels?.promise};
  viewCache.set(key,{manifest,layer,base:config.base,view:output,grid:grid?.value});
  const climateMap=baseGroup.ownerSVGElement;
  const paint=[key,state.place,state.compare,state.layerClass,state.river,file,ready,data?.value?'loaded':'',grid?.value?'grid':'',mainRivers?.value?'rivers':'',contourLabels?.value?'labels':'',layer.image,mode,borders,key==='climate'?state.city:'',climateMap?.getAttribute('viewBox')??'',climateMap?.getBoundingClientRect().width??0].join('|');
  if(paint!==lastPaint){
   const focusedRiverFeature=group.contains(document.activeElement)?document.activeElement?.getAttribute('data-africa-river-hit-feature'):null;
   const focusedCity=group.contains(document.activeElement)?document.activeElement?.getAttribute('data-africa-city'):null;
   const focusedCityKind=group.contains(document.activeElement)?document.activeElement?.hasAttribute('data-africa-city-label'):false;
   group.replaceChildren();lastPaint=paint;
   if(layer.image){const bounds=layer.bounds??manifest.bounds??[-27,-36,64,39],[x,y]=projectAfrica([bounds[0],bounds[3]]),[right,bottom]=projectAfrica([bounds[2],bounds[1]]);let href=config.base+layer.image;
    if((state.layerClass&&!outlineSelection||mode!=='original')&&grid?.value){const rasterId=[key,state.layerClass,mode].join('|');href=rasterCache.get(rasterId)??'';if(!href){const width=layer.width??manifest.width,height=layer.height??manifest.height,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(context){const pixels=context.createImageData(width,height),bytes=grid.value as Uint8Array,dataView=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);for(let index=0;index<width*height;index++){const value=layer.encoding?.includes('float32')?dataView.getFloat32(index*4,true):layer.encoding?.includes('int16')?dataView.getInt16(index*2,true):bytes[index];if(value===layer.noData||mode==='zero'&&value!==0||mode!=='original'&&mode!=='zero'&&value<=0)continue;const category=africaRasterCategory(value,layer);if(!category||state.layerClass&&String(category.id)!==state.layerClass)continue;const color=parseInt((mode==='presence'?africaCommodityColor(key):category.color).replace('#',''),16);pixels.data.set([(color>>16)&255,(color>>8)&255,color&255,255],index*4);}context.putImageData(pixels,0,0);href=canvas.toDataURL('image/png');rasterCache.set(rasterId,href);}}}
    // A positive-only layer must wait for its native grid; the source PNG has opaque zero cells.
    if(mode==='original'||grid?.value)
    group.append(svg('image',{href,x,y,width:right-x,height:bottom-y,'preserveAspectRatio':'none','pointer-events':'none','data-africa-raster':key}));}
   if(['terrain','elevation'].includes(key)){
    const context=svg('g',{'data-africa-arabian-context':'','pointer-events':'none','aria-hidden':'true'});
    for(const feature of neighbours.features)context.append(svg('path',{d:africaLayerPath(feature.geometry),fill:'#e4e2d3','fill-opacity':.62,stroke:'#b8c2b7','stroke-width':.6,'vector-effect':'non-scaling-stroke','data-africa-context-neighbour':feature.properties.code}));
    const [x,y]=projectAfrica([46,24]),name=svg('text',{x,y,'text-anchor':'middle','font-size':13,fill:'#78867c',stroke:'#fffdf8','stroke-width':3,'paint-order':'stroke'});name.textContent='アラビア半島';context.append(name);group.append(context);
   }
   const riverHits:SVGElement[]=[];
   const mapBox=climateMap?.getBoundingClientRect(),viewport=(climateMap?.getAttribute('viewBox')??`0 0 ${africaWidth} ${africaHeight}`).split(/[ ,]+/).map(Number),labelScale=Math.max(viewport[2]/(mapBox?.width||700),viewport[3]/(mapBox?.height||580));
   if(config.family==='natural'&&!group.ownerSVGElement?.querySelector('#africa-natural-land-clip')){const clip=svg('clipPath',{id:'africa-natural-land-clip'});for(const original of root.querySelectorAll('[data-country-path]'))clip.append(svg('path',{d:original.getAttribute('d')??''}));group.ownerSVGElement?.querySelector('defs')?.append(clip);}
   if(data?.value){
    const collection=data.value.features??[],ids=new Set(categories.map(row=>text(row.id)));
    for(const feature of collection as Feature[]){
     const props=feature.properties??{},id=text(props.categoryId??props.classId??props.id);
     if(config.family==='social'&&key==='ethnicity'&&!ids.has(id))continue;
     if(state.layerClass&&config.family!=='natural'&&key!=='terrain'&&categories.length!==1&&id!==state.layerClass&&props.id!==state.layerClass)continue;
     let d=paths.get(feature);if(!d){d=africaLayerPath(feature.geometry);paths.set(feature,d);}if(!d)continue;
     const line=/LineString/.test(feature.geometry.type),boundary=false;
     const river=key==='water-river'||key==='water-basin'?africaRiverForFeature(feature):undefined,selected=!!river&&river.id===state.river;
     const color=selected?africaRiverSelectedColor:text(props.color,categories.find(row=>text(row.id)===id)?.color??(key==='terrain'?'#655449':categories.length===1?categories[0].color:'#447f9d'));
     const path=svg('path',{d,fill:line||boundary?'none':color,'fill-opacity':key==='water-basin'?selected?.8:.55:1,stroke:line||boundary?color:key==='water-basin'?selected?africaRiverSelectedColor:'#748d9d':'#ffffff','stroke-width':selected?3.2:key==='water-river'?2.3:line?.65:.6,'vector-effect':'non-scaling-stroke','fill-rule':'evenodd','data-africa-layer-feature':text(props.id,id),'pointer-events':key==='water-basin'?'all':'none'});
     if(config.family==='natural'&&line&&key!=='water-river'){path.setAttribute('clip-path','url(#africa-natural-land-clip)');path.setAttribute('stroke',key==='water-rain'?'#3975a1':'#786c58');path.setAttribute('data-africa-contour',String(props.value));}
     if(key==='water-basin'){path.setAttribute('data-africa-river',text(props.riverId));path.setAttribute('data-africa-basin',text(props.riverId));path.setAttribute('role','button');path.setAttribute('tabindex','0');path.setAttribute('aria-pressed',String(selected));path.setAttribute('aria-label',`${label(props)}を読む`);}
     if(river){path.setAttribute('data-africa-river-feature',river.id);path.setAttribute('class',`africa-river-path${selected?' is-selected':''}`);}
     const title=svg('title',{});title.textContent=river?.label??label(props);path.append(title);group.append(path);
     if(river&&line){
      // The hit target follows the same source segments, including every gap.
      // Its width is an interaction aid and does not encode river width or flow.
      const hit=svg('path',{d,fill:'none',stroke:'transparent','stroke-width':14,'vector-effect':'non-scaling-stroke','pointer-events':'stroke','data-africa-river':river.id,'data-africa-river-hit-feature':text(props.id,id),class:`africa-river-hit${selected?' is-selected':''}`,tabindex:0,role:'button','aria-label':`${river.label}を読む`,'aria-pressed':selected});
      riverHits.push(hit);
     }
    }
   }
   if(mainRivers?.value)for(const feature of mainRivers.value.features as Feature[]){const river=africaRiverForFeature(feature),selected=river?.id===state.river,d=africaLayerPath(feature.geometry),path=svg('path',{d,fill:'none',stroke:selected?africaRiverSelectedColor:'#326e92','stroke-width':selected?3.3:key==='water-basin'?2.1:1.4,'vector-effect':'non-scaling-stroke','data-africa-river-feature':river?.id??'','pointer-events':'none'});group.append(path);if(key==='water-basin'&&river)riverHits.push(svg('path',{d,fill:'none',stroke:'transparent','stroke-width':14,'vector-effect':'non-scaling-stroke','pointer-events':'stroke','data-africa-river':river.id,'data-africa-river-hit-feature':text(feature.properties.id),role:'button',tabindex:0,'aria-label':`${river.label}を読む`,'aria-pressed':String(selected)}));}
   if(ready&&borders&&config.family==='natural')paintBorders(state,group);
   const labelBoxes:{x:number;y:number;w:number;h:number}[]=[];
   const measuredTextBox=(node:SVGElement,fallback:{x:number;y:number;w:number;h:number})=>{
    const box=(node as SVGGraphicsElement).getBBox?.();
    return box&&box.width>0&&box.height>0?{x:box.x,y:box.y,w:box.width,h:box.height}:fallback;
   };
   if(config.family==='natural'){
    if(key==='terrain')for(const feature of africaTerrainRanges.features){const path=svg('path',{d:africaLayerPath(feature.geometry),fill:'#7b8e61','fill-opacity':.08,stroke:'#62755a','stroke-opacity':.35,'stroke-width':.65,'stroke-dasharray':'5 4','vector-effect':'non-scaling-stroke','data-africa-terrain-range':feature.properties.id,'pointer-events':'none'});group.append(path);}
    const labels=key==='terrain'?[...africaTerrainLabels,...africaRiverLabels,...africaSeaLabels,...africaCurrentLabels,...africaWindLabels]:key==='water-river'?[...africaTerrainLabels,...africaRiverLabels,...africaSeaLabels]:key==='elevation'||key==='water-rain'?africaTerrainLabels:key==='water-basin'?africaSeaLabels:[];
    for(const item of labels){let [x,y]=projectAfrica([...item.coordinates]);if(x<viewport[0]||x>viewport[0]+viewport[2]||y<viewport[1]||y>viewport[1]+viewport[3])continue;const color=item.kind==='current'?item.temperature==='cold'?'#176581':'#a43e2d':item.kind==='river'?'#235f81':item.kind==='sea'?'#587782':item.kind==='wind'?'#5b687a':'#56604e';
     if(item.axis){const points=item.axis.map(p=>projectAfrica([...p]));group.append(svg('path',{d:points.map((p,i)=>(i?'L':'M')+p.join(',')).join(''),fill:'none',stroke:color,'stroke-opacity':.7,'stroke-width':item.kind==='terrain'?5:2,'stroke-dasharray':item.kind==='wind'?'6 4':'','vector-effect':'non-scaling-stroke','pointer-events':'none',[item.kind==='current'||item.kind==='wind'?'data-africa-natural-direction':'data-africa-terrain-axis']:item.id}));if(item.kind==='current'||item.kind==='wind'){const end=points.at(-1)!,before=points.at(-2)!,angle=Math.atan2(end[1]-before[1],end[0]-before[0]),back=8*labelScale,side=4*labelScale;group.append(svg('path',{d:`M${end[0]},${end[1]}L${end[0]-back*Math.cos(angle)+side*Math.sin(angle)},${end[1]-back*Math.sin(angle)-side*Math.cos(angle)}L${end[0]-back*Math.cos(angle)-side*Math.sin(angle)},${end[1]-back*Math.sin(angle)+side*Math.cos(angle)}Z`,fill:color,'pointer-events':'none'}));}}
     const caption=item.kind==='wind'?`風：${item.label}`:item.label;
     const start=item.kind==='river',width=Array.from(caption).reduce((n,c)=>n+(/[ -~]/.test(c)?6:12),0)*labelScale,height=(item.season?27:15)*labelScale;
     const candidates=[[0,0],[0,-18],[0,18],[-18,0],[18,0],[0,-36],[0,36],[-28,-18],[28,18],[-28,18],[28,-18]].map(([dx,dy])=>({x:Math.max(viewport[0]+4*labelScale+(start?0:width/2),Math.min(viewport[0]+viewport[2]-4*labelScale-(start?width:width/2),x+dx*labelScale)),y:Math.max(viewport[1]+15*labelScale,Math.min(viewport[1]+viewport[3]-(item.season?17:4)*labelScale,y+dy*labelScale)),w:width,h:height}));
     const box=candidates.find(b=>!labelBoxes.some(o=>(start?b.x:b.x-b.w/2)<o.x+o.w+3*labelScale&&(start?b.x+b.w:b.x+b.w/2)>o.x-3*labelScale&&b.y-13*labelScale<o.y+o.h&&b.y+b.h-13*labelScale>o.y))??candidates[0];x=box.x;y=box.y;labelBoxes.push({x:start?x:x-width/2,y:y-13*labelScale,w:width,h:height});
     const node=svg('text',{x,y,'text-anchor':item.kind==='river'?'start':'middle','font-size':(item.kind==='terrain'?12:item.kind==='river'?12:11)*labelScale,'font-weight':item.kind==='river'?750:650,fill:color,'fill-opacity':key==='elevation'?.72:1,stroke:'#fffdf8','stroke-width':5*labelScale,'paint-order':'stroke','stroke-linejoin':'round','data-africa-natural-label':item.id,'data-africa-natural-kind':item.kind,'pointer-events':'none'});node.textContent=caption;if(item.season){const season=svg('tspan',{x,dy:12*labelScale,'font-size':10*labelScale});season.textContent=item.season.includes('冬')?'北半球の冬・乾季':'北半球の夏・雨季';node.append(season);}const title=svg('title',{});title.textContent=item.note+' '+item.source.label;node.append(title);group.append(node);
     if(key==='elevation'||key==='water-rain')labelBoxes[labelBoxes.length-1]=measuredTextBox(node,labelBoxes.at(-1)!);
    }
   }
   // Preserve wet coastal peaks when two nearby rainfall captions compete.
   const contourCaptions=key==='water-rain'?[...(contourLabels?.value??[])].sort((a,b)=>b.value-a.value):contourLabels?.value??[];
   for(const item of contourCaptions){
    const [x,y]=projectAfrica(item.coordinates),caption=key==='water-rain'?`${item.label} mm`:item.label,node=svg('text',{x,y,'font-size':11*labelScale,'font-weight':650,fill:key==='water-rain'?'#234e75':'#5b513f',stroke:'#fffdf8','stroke-width':3*labelScale,'paint-order':'stroke','text-anchor':'middle','data-africa-contour-label':item.value,'pointer-events':'none'});node.textContent=caption;group.append(node);
    if(key==='elevation'||key==='water-rain'){
     // Keep the original contour anchor. Omit a redundant numeric annotation
     // if its glyphs/halo collide with a higher-priority terrain name or number.
     const width=Array.from(caption).length*7*labelScale,box=measuredTextBox(node,{x:x-width/2,y:y-12*labelScale,w:width,h:15*labelScale}),gap=4*labelScale;
     const clipped=box.x<viewport[0]||box.x+box.w>viewport[0]+viewport[2]||box.y<viewport[1]||box.y+box.h>viewport[1]+viewport[3];
     if(clipped||labelBoxes.some(other=>box.x<other.x+other.w+gap&&box.x+box.w>other.x-gap&&box.y<other.y+other.h+gap&&box.y+box.h>other.y-gap))node.remove();else labelBoxes.push(box);
    }
   }
   if(key==='water-basin'&&data?.value)for(const feature of data.value.features as Feature[]){const p=feature.properties,[x,y]=projectAfrica(p.labelCoordinates);const labelNode=svg('text',{x,y,'font-size':12*labelScale,'font-weight':750,fill:'#284c61',stroke:'#fffdf8','stroke-width':3*labelScale,'paint-order':'stroke','text-anchor':'middle','data-africa-basin-label':p.riverId,'pointer-events':'none'});labelNode.textContent=africaRiverForFeature(feature)?.label??p.name??p.id;const outlet=svg('tspan',{x,dy:13*labelScale,'font-size':10*labelScale,'font-weight':500});outlet.textContent=p.outletName;labelNode.append(outlet);group.append(labelNode);}
   if(outlineSelection&&state.layerClass&&grid?.value){
    const outlineKey=[key,state.layerClass].join('|');let d=outlineCache.get(outlineKey);
    if(d===undefined){d=africaGridClassOutline(grid.value,{...manifest,...layer},state.layerClass);outlineCache.set(outlineKey,d);}
    if(d){const outline=svg('g',{'data-africa-class-outline':state.layerClass,'data-africa-outline-layer':key,'pointer-events':'none','aria-hidden':'true'});
     for(const [stroke,width]of [['#ffffff',2.5],['#183c4a',1]] as const)outline.append(svg('path',{d,fill:'none',stroke,'stroke-width':width,'vector-effect':'non-scaling-stroke','stroke-linejoin':'round','stroke-linecap':'round'}));
     group.append(outline);
    }
   }
   if(ready&&borders&&config.family!=='natural')paintBorders(state,group);
   group.append(...riverHits);
   if(key==='climate')paintClimateLabels(state,{...manifest,...layer},grid?.value);
   if(key==='distribution')paintPopulationLabels();
   if(focusedCity)group.querySelector<SVGElement>(`[data-africa-city="${focusedCity}"]${focusedCityKind?'[data-africa-city-label]':'[data-africa-city-point]'}`)?.focus({preventScroll:true});
   if(focusedRiverFeature)riverHits.find(hit=>hit.getAttribute('data-africa-river-hit-feature')===focusedRiverFeature)?.focus({preventScroll:true});
  }
  return output;
 }
 function paintBorders(state:State,target:SVGGElement){for(const original of root.querySelectorAll<SVGPathElement>('[data-country-path]'))target.append(svg('path',{d:original.getAttribute('d')??'',fill:'none',stroke:original.dataset.countryPath===state.place?'#b13e30':original.dataset.countryPath===state.compare?'#364c91':'#708e91','stroke-width':original.dataset.countryPath===state.place||original.dataset.countryPath===state.compare?2:.65,'stroke-dasharray':original.dataset.countryPath===state.compare?'5 3':'','vector-effect':'non-scaling-stroke','pointer-events':'none','data-africa-country-border':original.dataset.countryPath??''}));}
 function commodityState(state:State,key:string):State {if(key.startsWith('crop-')){const [,crop,cropMeasure]=key.split('-');return {...state,topic:'farming',crop:crop as State['crop'],cropMeasure:cropMeasure as State['cropMeasure']};}return {...state,topic:'livestock',livestock:key.slice(10) as State['livestock']};}
 function commodityView(state:State,key:string,summary:Row|undefined):AfricaLayerView {
  if(isAfricaBeverage(key)){const product=key.split('-')[1] as 'coffee'|'tea',source=africaBeverageLinks(product)[0];return {key,ready:true,loading:false,error:'',title:africaCommodityLabels[product]+'（概略帯）',period:'資料別年',unit:'産地の概略',scope:africaBeverageNote,method:'産地記述の地名から独自に概略帯を作成。線の幅と座標は表示上の概略で、栽培境界・数量・密度を推定しません。原図は転載していません。',sourceUrl:source.url,sourceLabel:source.label,legend:[],takeaway:'資料で確認できる特徴的な生産地帯を読む',description:africaBeverageNote};}
  const config=setup(key)!,manifestResult=request(config.base+'manifest.json'),manifest=manifestResult.value;
  const layer=manifest?.layers?.[config.id] as Row|undefined;
  const grid=layer?.grid?request(config.base+layer.grid,true):null;
  const input=key.startsWith('livestock-')?layer?.countryInputs?.[state.place]:undefined;
  const sourceMethod=note(layer?.method??manifest?.method)+(input?` 選択国の入力統計年：${input.censusYear??'未記載'}。元統計の平均空間解像度：${input.averageSpatialResolutionKm??'未記載'} km。${input.inputSource??''}`:'');
  const commodity=key.replace(/^crop-|^livestock-/,'').replace(/-harvested$|-production$/,'');
  const view:AfricaLayerView={key,ready:!!summary&&!!grid?.value,loading:!!manifestResult.promise||!!grid?.promise,error:manifestResult.error??grid?.error??'',title:layer?.title??africaCommodityLabels[commodity],period:layer?.period??'',unit:layer?.unit??'',scope:note(layer?.scope??layer?.limitations??manifest?.scope??manifest?.limitations),method:sourceMethod,sourceUrl:layer?.sourceUrl??'',sourceLabel:layer?.sourceLabel??'',legend:[],takeaway:layer?.takeaway??'',description:layer?.description??''};
  if(layer)viewCache.set(key,{manifest,layer,base:config.base,view,grid:grid?.value});
  return view;
 }
 function agriPick(node:SVGElement,key:string,focusId:string,selected:boolean,labelText:string){
  node.setAttribute('data-africa-agri-pick',key);node.setAttribute('data-africa-agri-focus',focusId);
  node.setAttribute('role','button');node.setAttribute('tabindex','0');node.setAttribute('aria-label',labelText+'を読む');node.setAttribute('aria-pressed',String(selected));
  node.setAttribute('class','africa-agri-pick');node.style.cursor='pointer';
 }
 function agriOutline(summary:Row,key:string):string {
  const cacheKey='agri-summary|'+key;let d=outlineCache.get(cacheKey);if(d!==undefined)return d;
  const mask=new Uint8Array(summary.width*summary.height);for(const [row,col]of summary.layers[key].cells)mask[row*summary.width+col]=1;
  d=africaGridClassOutline(mask,{width:summary.width,height:summary.height,bounds:summary.bounds,noData:0,classes:[{id:1,color:summary.layers[key].color}]},'1');outlineCache.set(cacheKey,d);return d;
 }
 function render(state:State):AfricaLayerView|null {
  const agriculture=state.field==='agriculture'&&state.view!=='statistics'&&(state.topic==='farming'||state.topic==='livestock');
  if(!agriculture){if(agriMode){baseGroup.replaceChildren();agriGroups.clear();lastPaint='';lastAgriPaint='';}agriMode=false;visibleKeys=[];group=baseGroup;return renderOne(state);}
  if(!agriMode){baseGroup.replaceChildren();lastPaint='';lastAgriPaint='';}agriMode=true;
  const focused=africaAgriFocusedLayer(state),active:string[]=africaAgriVisibleLayers(state);visibleKeys=active;currentKey=focused;
  const summaryResult=request(withBase('/assets/atlas/africa-agriculture-overview-v1/manifest.json')),summary=summaryResult.value as Row|undefined;
  // Rivers are a base layer: the map paints without them and repaints when they arrive.
  const riverData=request(withBase('/assets/atlas/africa-water-v1/rivers.geojson'));
  const keys=['crop-maize-harvested','crop-rice-harvested','crop-wheat-harvested','crop-cassava-harvested','crop-coffee-harvested','crop-tea-harvested','livestock-cattle','livestock-goats','livestock-sheep'];
  const views=keys.map(key=>commodityView(state,key,summary?.layers[key]));
  const selected=views.find(view=>view.key===focused)??views[0];
  const visibleLayers=views.filter(view=>active.includes(view.key)).map(view=>({key:view.key,title:view.title,unit:view.unit,color:africaCommodityColor(view.key),ready:view.ready,loading:view.loading,error:view.error,period:view.period,sourceUrl:view.sourceUrl,sourceLabel:view.sourceLabel}));
  const legend=visibleLayers.map(view=>({id:view.key,label:summary?.layers[view.key]?.label??view.title.split('｜')[0].replace('の推定飼養密度',''),color:view.color}));
  const thresholdDetails=summary?keys.map(key=>{const layer=summary.layers[key];if(!layer)return `${africaCommodityLabels[key.split('-')[1]]}：資料記述による概略帯（数量の閾値なし）`;return `${layer.label}：${Number(layer.threshold).toLocaleString('ja-JP',{maximumFractionDigits:3})} ${layer.unit}以上`;}).join('。'):'';
  const backgroundSource=summary?.background?`背景出典：${summary.background.sourceLabel}。${summary.background.sourceUrl} ${summary.background.note}`:'';
  const result:AfricaLayerView={...selected,ready:!!summary&&visibleLayers.every(view=>view.ready),error:summaryResult.error??(selected.error||visibleLayers.find(view=>view.error)?.error||''),selectedVisible:active.includes(focused),loading:!!summaryResult.promise||visibleLayers.some(view=>view.loading),visibleLayers,legend,method:[summary?.method,thresholdDetails,summary?.display,...(summary?.limitations??[]),backgroundSource,selected.method].filter(Boolean).join(' '),scope:'色の面は作物、薄い色面と種別記号は家畜の連続する生産地帯です。数量の大小や品目間の優劣は示しません。表示外も生産なしとは限りません。コーヒー・茶は資料別年の概略帯です。'};
  if(state.overview){result.title='作物と家畜の特徴的な分布';result.period='既存7品目：2020年基準 ／ コーヒー・茶：資料別年';result.unit='品目内の相対的な集中';result.sourceUrl='';result.sourceLabel='';result.takeaway='小麦は北の地中海沿岸とナイル川沿い、キャッサバは赤道の南北、牛はサヘルとサバナに集まる';result.description='作物は収穫面積、家畜は飼養密度のモデルから、それぞれの品目が比較的集中する範囲を示します。';}
  if(!summary){baseGroup.replaceChildren();lastAgriPaint='';return result;}
  // Summary geometry does not change when an original query grid arrives late.
  // Paint and selection are derived only from the current state supplied here.
  const map=baseGroup.ownerSVGElement,box=map?.getBoundingClientRect(),viewport=(map?.getAttribute('viewBox')??`0 0 ${africaWidth} ${africaHeight}`).split(/[ ,]+/).map(Number);
  const labelScale=Math.max(viewport[2]/(box?.width||700),viewport[3]/(box?.height||580));
  const paint=[focused,state.overview,active.join(','),state.place,state.compare,state.region,state.zoom,labelScale.toFixed(3),viewport.join(','),riverData.value?'rivers':''].join('|');
  if(paint===lastAgriPaint)return result;lastAgriPaint=paint;
  const focusedElement=baseGroup.contains(document.activeElement)?document.activeElement?.getAttribute('data-africa-agri-focus'):null;
  baseGroup.replaceChildren();agriGroups.clear();
  const defs=svg('defs',{}),clip=svg('clipPath',{id:'africa-agri-land-clip'}),filter=svg('filter',{id:'africa-agri-neutral-relief'});
  for(const original of root.querySelectorAll<SVGPathElement>('[data-country-path]'))clip.append(svg('path',{d:original.getAttribute('d')??'','fill-rule':'evenodd','clip-rule':'evenodd'}));
  for(const country of new Set(africaBeverageBelts.map(b=>b.country))){const countryClip=svg('clipPath',{id:'africa-beverage-'+country});const original=root.querySelector<SVGPathElement>(`[data-country-path="${country}"]`);if(original)countryClip.append(svg('path',{d:original.getAttribute('d')??'','fill-rule':'evenodd','clip-rule':'evenodd'}));defs.append(countryClip);}
  filter.append(svg('feColorMatrix',{type:'saturate',values:0}));defs.append(clip,filter);baseGroup.append(defs);
  const background=svg('g',{'pointer-events':'none','aria-hidden':'true'});
  for(const feature of neighbours.features)background.append(svg('path',{d:africaLayerPath(feature.geometry),fill:'#dadad0',stroke:'#b8c2b7','stroke-width':.5,'vector-effect':'non-scaling-stroke','data-africa-neighbour':feature.properties.code}));
  for(const original of root.querySelectorAll<SVGPathElement>('[data-country-path]'))background.append(svg('path',{d:original.getAttribute('d')??'',fill:'#f5f2e9','fill-rule':'evenodd'}));
  background.append(svg('image',{href:withBase('/assets/atlas/africa-physical-v1/elevation.png'),x:0,y:0,width:africaWidth,height:africaHeight,preserveAspectRatio:'none',filter:'url(#africa-agri-neutral-relief)',opacity:.22}));baseGroup.append(background);
  const labelJobs:{key:string;anchor:Row;index:number;livestock:boolean}[]=[];
  for(const key of keys){
   const layer=summary.layers[key];if(!layer)continue;const selectedNow=!state.overview&&key===focused,livestock=key.startsWith('livestock-');
   const node=svg('g',{'data-africa-commodity-layer':key,'data-africa-summary-threshold':layer.threshold}) as SVGGElement;node.style.display=active.includes(key)?'':'none';node.style.opacity=!state.overview&&key!==focused?'.55':'1';agriGroups.set(key,node);
   const path=svg('image',{href:withBase('/assets/atlas/africa-agriculture-overview-v1/'+layer.displayImage),x:0,y:0,width:africaWidth,height:africaHeight,preserveAspectRatio:'none',opacity:selectedNow?.98:livestock?.72:.9,'clip-path':'url(#africa-agri-land-clip)','data-africa-agri-distribution':key});
   // The quiet distribution raster is geographic evidence; text and glyphs
   // are the hit targets, avoiding clicks on transparent ocean rectangles.
   path.setAttribute('pointer-events','none');node.append(path);
   const inViewport=(anchor:Row)=>{const [x,y]=projectAfrica([anchor.lon,anchor.lat]);return x>=viewport[0]&&x<=viewport[0]+viewport[2]&&y>=viewport[1]&&y<=viewport[1]+viewport[3];};
   let anchors:Row[]=layer.anchors;
   if(state.zoom!=='all'&&state.region!=='all'){
    anchors=anchors.filter(inViewport);
    if(!anchors.length){const cell=layer.cells.filter(([row,col]:number[])=>inViewport({lon:summary.bounds[0]+col+.5,lat:summary.bounds[3]-row-.5})).sort((a:number[],b:number[])=>b[2]-a[2])[0];if(cell)anchors=[{row:cell[0],col:cell[1],lon:summary.bounds[0]+cell[1]+.5,lat:summary.bounds[3]-cell[0]-.5}];}
   }
   for(const [index,anchor]of anchors.entries())labelJobs.push({key,anchor,index,livestock});
  }
  for(const product of ['coffee','tea'] as const){
   const key=`crop-${product}-harvested`,selectedNow=!state.overview&&focused===key,node=svg('g',{'data-africa-commodity-layer':key}) as SVGGElement;
   node.style.display=active.includes(key)?'':'none';node.style.opacity=!state.overview&&!selectedNow?'.55':'1';agriGroups.set(key,node);
   const distribution=svg('g',{'data-africa-agri-distribution':key,'data-africa-distribution-kind':'schematic','pointer-events':'none'});
   for(const belt of africaBeverageBelts.filter(b=>b.product===product)){
    const d=belt.line.map((p,i)=>(i?'L':'M')+projectAfrica(p).join(',')).join(''),width=belt.radius*2*africaWidth/91,part=svg('g',{'clip-path':`url(#africa-beverage-${belt.country})`,'data-africa-beverage-belt':belt.id,'data-africa-beverage-source':belt.source});
    const draw=(stroke:string,w:number,opacity:number)=>svg('path',{d,fill:'none',stroke,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round',opacity});
    if(selectedNow){part.append(draw('#fffdf8',width+5*labelScale,1),draw(africaCommodityColor(key),width+2*labelScale,1));}
    part.append(draw(africaCommodityColor(key),width,selectedNow?.64:.55));distribution.append(part);
   }
   if(selectedNow&&active.includes(key))distribution.setAttribute('data-africa-agri-footprint',key);node.append(distribution);
  }
  paintBorders(state,baseGroup);
  if(!state.overview&&active.includes(focused)&&summary.layers[focused]){
   const outline=svg('g',{'data-africa-agri-footprint':focused,'pointer-events':'none','aria-hidden':'true','clip-path':'url(#africa-agri-land-clip)'});
   const d=africaProductionZonePath(summary.layers[focused].cells,summary.bounds);for(const [stroke,width]of [['#ffffff',3.5],[africaCommodityColor(focused),1.8]]as const)outline.append(svg('path',{d,fill:'none',stroke,'stroke-width':width,'vector-effect':'non-scaling-stroke','stroke-linecap':'round','stroke-linejoin':'round'}));baseGroup.append(outline);
  }
  // Original labels retain source-summary anchors; beverage labels use rounded
  // editorial localities. Short leaders permit legible names
  // without implying that the displaced label is itself a production location.
  const occupied:{x:number;y:number;w:number;h:number}[]=[];
  // Commodity names sit in their own layers above the rivers and base names;
  // each mirrors its distribution layer's visibility and emphasis.
  const labelLayers=new Map<string,SVGGElement>();
  const labelLayer=(key:string)=>{let layer=labelLayers.get(key);if(!layer){const node=agriGroups.get(key)!;layer=svg('g',{'data-africa-agri-labels':key}) as SVGGElement;layer.style.display=node.style.display;layer.style.opacity=node.style.opacity;labelLayers.set(key,layer);}return layer;};
  function paintLabels(jobs:typeof labelJobs){for(const job of jobs){
   const {key,anchor,index,livestock}=job,layer=summary.layers[key]??{label:africaCommodityLabels[key.split('-')[1]]},node=agriGroups.get(key)!,selectedNow=!state.overview&&key===focused;
   const [ax,ay]=projectAfrica([anchor.lon,anchor.lat]),font=15*labelScale,iconWidth=0,width=layer.label.length*font+5*labelScale,height=19*labelScale,gap=5*labelScale;
   const candidates=[[gap,-12*labelScale],[gap,17*labelScale],[-width-gap,-12*labelScale],[-width-gap,17*labelScale],[gap,-35*labelScale],[-width-gap,40*labelScale],[gap,40*labelScale],[-width-gap,-35*labelScale],[gap,-58*labelScale],[-width-gap,63*labelScale]];
   if(isAfricaBeverage(key)){const nearby:number[][]=[];for(const dx of [28,-width/labelScale-28,56,-width/labelScale-56])for(const dy of [-12,17,-35,40])nearby.push([dx*labelScale,dy*labelScale]);candidates.splice(4,0,...nearby);}
   const visibleAnchor=ax>=viewport[0]&&ax<=viewport[0]+viewport[2]&&ay>=viewport[1]&&ay<=viewport[1]+viewport[3];
   const minX=viewport[0]+4*labelScale,maxX=viewport[0]+viewport[2]-width-4*labelScale,minY=viewport[1]+height,maxY=viewport[1]+viewport[3]-6*labelScale;
   let position=candidates.map(([dx,dy])=>({x:Math.max(minX,Math.min(maxX,ax+dx)),y:Math.max(minY,Math.min(maxY,ay+dy)),w:width,h:height})).find(box=>!occupied.some(other=>box.x<other.x+other.w+gap&&box.x+box.w+gap>other.x&&box.y-height<other.y+gap&&box.y+gap>other.y-other.h));
   if(!position)continue;if(active.includes(key)&&visibleAnchor)occupied.push(position);
   const labelGroup=svg('g',{'data-africa-agri-label':key,'data-africa-agri-label-anchor':`${anchor.lon},${anchor.lat}`});agriPick(labelGroup,key,`${key}-label-${index}`,selectedNow,layer.label);
   if(!visibleAnchor)labelGroup.setAttribute('display','none');
   const title=svg('text',{x:position.x+iconWidth,y:position.y,'font-size':font,'font-weight':750,fill:africaCommodityColor(key),stroke:'#fffdf8','stroke-width':4*labelScale,'paint-order':'stroke','stroke-linejoin':'round','data-africa-agri-label-text':key});title.textContent=layer.label;labelGroup.append(title);labelLayer(key).append(labelGroup);
  }
  }
  const beverageJobs:typeof labelJobs=[];
  for(const product of ['tea','coffee'] as const)for(const [index,point]of africaBeverageLabels[product].entries()){const [x,y]=projectAfrica(point);if(x>=viewport[0]&&x<=viewport[0]+viewport[2]&&y>=viewport[1]&&y<=viewport[1]+viewport[3])beverageJobs.push({key:`crop-${product}-harvested`,anchor:{lon:point[0],lat:point[1]},index,livestock:false});}
  const jobs=[...labelJobs,...beverageJobs],firstKeys=new Set<string>(),primary=jobs.filter(job=>{if(firstKeys.has(job.key))return false;firstKeys.add(job.key);return true;});
  paintLabels(primary);paintLabels(jobs.filter(job=>!primary.includes(job)));
  const farmingBase=svg('g',{'data-africa-farming-base':'true','pointer-events':'none','aria-hidden':'true'});
  const riverLines=svg('g',{'data-africa-farming-rivers':'true',opacity:.85});
  if(riverData.value)for(const feature of riverData.value.features as Feature[]){const river=africaFarmingRiverId(feature.properties.sourceName);if(!river)continue;riverLines.append(svg('path',{d:africaLayerPath(feature.geometry),fill:'none',stroke:'#2f6f94','stroke-width':1.3,'stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke','data-africa-farming-river':river}));}
  farmingBase.append(riverLines);
  for(const item of layoutAfricaFarmingBase(viewport,labelScale,occupied)){
   if(item.kind==='river'&&!riverData.value)continue;
   occupied.push(item);
   const name=svg('text',{x:item.x+item.w/2,y:item.y-item.h*.18,'text-anchor':'middle','font-size':(item.kind==='area'?13:12)*labelScale,'font-weight':item.kind==='area'?600:650,'letter-spacing':item.kind==='area'?'.06em':'0',fill:item.kind==='area'?'#4d5c5b':'#1d5a7a',stroke:'#fffdf8','stroke-width':3*labelScale,'paint-order':'stroke','stroke-linejoin':'round','data-africa-farming-base-label':item.id,'data-africa-farming-base-kind':item.kind});
   if(item.kind==='river')name.setAttribute('font-style','italic');name.textContent=item.label;farmingBase.append(name);
  }
  baseGroup.append(...agriGroups.values(),farmingBase,...labelLayers.values());
  const contextPlace=africaAgriContextPlace(state.overview,focused,active,viewport);
  if(contextPlace){
   const [ax,ay]=projectAfrica(contextPlace.point),font=14*labelScale,width=contextPlace.name.length*font+5*labelScale,height=19*labelScale,gap=5*labelScale;
   const minX=viewport[0]+4*labelScale,maxX=viewport[0]+viewport[2]-width-4*labelScale,minY=viewport[1]+height,maxY=viewport[1]+viewport[3]-6*labelScale;
   // Use the same viewport bounds and occupied-label boxes as commodity names.
   // Additional rings make a country name yield to existing crop/animal labels.
   const candidates:number[][]=[];for(const offset of [-12,17,-35,40,-58,63,-81,86])candidates.push([gap,offset*labelScale],[-width-gap,offset*labelScale]);
   const position=maxX>=minX?candidates.map(([dx,dy])=>({x:Math.max(minX,Math.min(maxX,ax+dx)),y:Math.max(minY,Math.min(maxY,ay+dy)),w:width,h:height})).find(box=>!occupied.some(other=>box.x<other.x+other.w+gap&&box.x+box.w+gap>other.x&&box.y-height<other.y+gap&&box.y+gap>other.y-other.h)):undefined;
   if(position){
    occupied.push(position);
    const place=svg('g',{'data-africa-agri-place-label':contextPlace.code,'data-africa-agri-place-anchor':contextPlace.point.join(','),'pointer-events':'none','aria-label':`国名：${contextPlace.name}`});
    const note=svg('title',{});note.textContent='既存の国位置データによる地名案内。作物の生産地点を表す印ではありません。';place.append(note);
    place.append(svg('path',{d:`M${ax},${ay}L${Math.max(position.x,Math.min(position.x+width,ax))},${position.y-5*labelScale}`,fill:'none',stroke:'#53656a','stroke-width':1,'vector-effect':'non-scaling-stroke'}));
    const name=svg('text',{x:position.x,y:position.y,'font-size':font,'font-weight':600,fill:'#53656a',stroke:'#fffdf8','stroke-width':3*labelScale,'paint-order':'stroke','stroke-linejoin':'round','data-africa-agri-place-text':contextPlace.code});name.textContent=contextPlace.name;place.append(name);baseGroup.append(place);
   }
  }
  if(focusedElement)baseGroup.querySelector<SVGElement>(`[data-africa-agri-focus="${focusedElement}"]`)?.focus({preventScroll:true});
  return result;
 }
 function inspect(lon:number,lat:number):string {
  if(agriMode&&(visibleKeys.length!==1||visibleKeys[0]!==currentKey)){const readings=visibleKeys.map(key=>{if(isAfricaBeverage(key))return `${africaCommodityLabels[key.split('-')[1]]}：${africaBeveragePointNote}`;const row=viewCache.get(key);if(!row?.grid)return `${row?.view.title??key}：${row?.view.error?'取得失敗。再読込できます':'読込中'}`;const value=africaGridValue(row.grid,{...row.manifest,...row.layer},lon,lat);return `${row.view.title}：${value===null?'値なし':`${africaGridValueLabel(value)} ${row.view.unit}`}`;});return readings.length?`${lon.toFixed(2)}°E / ${lat.toFixed(2)}°N（数量格子は元の5分角格子・推定値、表示桁は丸め・数量は合算しません。概略帯の地点数量はありません）：${readings.join(' ／ ')}`:'表示品目はすべてOFFです。読み解く品目の選択は保持しています。';}
  if(isAfricaBeverage(currentKey))return africaBeveragePointNote;
  const current=viewCache.get(currentKey);if(!current)return 'この地点の分布値はまだ読み込まれていません。';
  const {layer,manifest,view,grid}=current;if(!grid)return '元資料の分類・範囲は凡例と出典で確認できます。';
  const value=africaGridValue(grid,{...manifest,...layer},lon,lat);if(value===null)return 'この表示格子は未収録です。';
  const category=layer.classes?view.legend.find(row=>Number(row.id)===value):undefined,model=currentKey.startsWith('crop-')||currentKey.startsWith('livestock-');return `${lon.toFixed(2)}°E / ${lat.toFixed(2)}°N：${category?`${category.code??''} ${category.label}`:`${africaGridValueLabel(value)} ${view.unit}`}（${model?'元の5分角格子・推定値、表示桁は丸め':'表示格子'}）`;
 }
 function retry(){for(const [url,result]of cache)if(result.error)cache.delete(url);lastPaint='';lastAgriPaint='';agriGroups.clear();agriMode=false;rasterCache.clear();outlineCache.clear();onReady();}
 return {render,inspect,retry};
}
