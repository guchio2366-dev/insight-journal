import { layoutNatureLabels, leaderEnd, type Box, type Point, type LabelPlacement } from './atlas-nature-labels';
import { layoutClimateCodes, type CodePlacement } from './atlas-climate-code-labels';
import { europeFarmingMapName, type FarmingItem } from './atlas-europe-farming';
import climateLabels from '../data/atlas/europe/map-labels.json';
import { europeProcessLinks, europeIndustryMembership, europeIndustryColors, europeIndustryGroupsForSite, europeIndustrySiteLabels, europeIndustrySectorCopy, type EuropeIndustrySector } from './atlas-europe-industry';
import { europeIndustryMapLabel, europeIndustryLabelClusters, layoutEuropeIndustryLabels } from './atlas-europe-industry-labels';

export const majorClimateCities = ['london','paris','moscow','madrid','rome','athens','lisbon','reykjavik','helsinki'];
/** Names sample distinct crop/livestock concentrations; this is not a value rank. */
export const overviewFarmingLabels = ['wheat','barley','maize','potato','sugarbeet','rapeseed','cattle','pig','sheep','chicken','citrus','temperatefruit','vegetables'];
type Place = { id:string; name:string; coordinates:number[] };
type Annotation = Place & { kind:'city'|'feature'|'crop'; button:HTMLButtonElement; line:SVGLineElement; dot:SVGCircleElement|SVGPathElement };
type View = { industryGroup?:string; climate:boolean; crops:boolean; detailed:boolean; city:string; feature?:string; places:Place[]; featureLabelIds?:string[]; farmingIds?:string[]; selectedFarming?:string; emphasizedFeatures?:string[];industrySector?:EuropeIndustrySector;hiddenFeatureIds?:string[] };

/** One screen-space annotation layer is shared by MapLibre and the SVG fallback. */
export function createEuropeAnnotations(stage:HTMLElement, cities:Place[], features:Place[], getView:()=>View, project:(coordinate:number[])=>Point, select:(kind:'city'|'feature'|'crop', id:string)=>void, farmingItems:FarmingItem[] = [], decorateFeature?:(id:string,button:HTMLButtonElement)=>void, afterLayout?:()=>void) {
  const overlay=stage.querySelector<HTMLElement>('[data-eu-annotations]')!;
  const svg=overlay.querySelector<SVGSVGElement>('svg')!;
  const ns='http://www.w3.org/2000/svg';
  const create=<K extends keyof SVGElementTagNameMap>(name:K)=>document.createElementNS(ns,name);
  const items:Annotation[]=[];
  const mapNames:Record<string,string>={danube:'ドナウ川',rhine:'ライン川',alps:'アルプス山脈',johan:'ノルウェー沖｜エネルギー'};
  const farmingPlaces=farmingItems.map(({labelCoordinate,...item})=>({...item,coordinates:labelCoordinate}));
  for(const [kind, places] of [['city',cities],['feature',features],['crop',farmingPlaces]] as const) for(const place of places) {
    const industries=kind==='feature'?europeIndustryMembership[place.id]:undefined;
    const industry=industries?.[0];
    const sectorName=industry?europeIndustrySiteLabels[place.id]??industries!.join('・'):'';
    const name=kind==='crop'?europeFarmingMapName(place.id,place.name):kind==='feature'?(mapNames[place.id]??(industry?`${sectorName}｜${place.name}`:place.name)):place.name;
    const button=document.createElement('button');button.type='button';button.className='eu-map-label';
    if(industry){
      const sector=document.createElement('strong'),location=document.createElement('small');
      sector.className='eu-label-industry';sector.textContent=sectorName;
      location.className='eu-label-location';location.textContent=place.name;
      button.append(sector,location);
    }else button.textContent=name;
    if(kind==='crop'){
      const item=farmingItems.find(item=>item.id===place.id)!;
      button.classList.add('eu-crop-label');button.style.setProperty('--crop-color',item.color);button.dataset.euFarmingKind=item.kind;
    }
    button.dataset.euMapPlace=place.id;button.dataset.euMapKind=kind;
    if(industry){button.dataset.euIndustry=industry;button.style.setProperty('--eu-industry-color',europeIndustryColors[industry]);if(industries![1])button.style.setProperty('--eu-industry-outline',europeIndustryColors[industries![1]]);}
    button.setAttribute('aria-label',name+(kind==='city'?'の雨温図':kind==='crop'?'の分布を選択':'の解説'));
    button.addEventListener('click',e=>{e.stopPropagation();select(kind,place.id);});
    const line=create('line');line.classList.add('eu-label-leader');
    const dot=kind==='feature'&&!industry?create('path'):create('circle');dot.classList.add('eu-label-dot');dot.setAttribute('r','3.5');
    if(dot.tagName==='path')dot.classList.add('eu-population-cross');
    if(industry){dot.dataset.euIndustry=industry;dot.style.setProperty('--eu-industry-color',europeIndustryColors[industry]);if(industries![1])dot.style.setProperty('--eu-industry-outline',europeIndustryColors[industries![1]]);dot.setAttribute('r','5');}
    if(industry&&/（(?:全国|輸出)統計）/.test(place.name)){button.dataset.euIndustryAnchor='national';dot.dataset.euIndustryAnchor='national';}
    dot.dataset.euLabelPoint=kind+'-'+place.id;
    svg.append(line,dot);overlay.append(button);items.push({...place,kind,button,line,dot});
  }
  const codeElements=new Map(climateLabels.labels.map(label=>{
    const group=create('g'),line=create('line'),text=create('text');
    group.dataset.euClimateCode=label.code;line.classList.add('eu-code-leader');text.classList.add('eu-climate-code');text.textContent=label.code;
    group.append(line,text);svg.prepend(group);return [label.id,{group,line,text}] as const;
  }));
  let placements:LabelPlacement[]=[], codes:CodePlacement[]=[],industryNames=new Set<string>();
  const codeCoordinates=new Map<string,number[]>();
  let pending=0, needsLayout=false, lastLayout='';
  function draw(relayout=true) {
    const view=getView(), width=stage.clientWidth, height=stage.clientHeight;
    if(!width||!height)return;
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const bounds:Box={left:5,top:5,right:width-5,bottom:height-32};
    const farmingIds=new Set(view.farmingIds??[]);
    // This responsive policy reserves the same peers for every selection/solo state.
    const labelIds=view.industrySector&&width<600?europeIndustrySectorCopy[view.industrySector].compactLabels:view.featureLabelIds;
    const visible=items.filter(item=>view.climate ? item.kind==='city' : view.crops ? item.kind==='crop'&&farmingIds.has(item.id)&&(view.detailed||overviewFarmingLabels.includes(item.id)||item.id===view.selectedFarming) : item.kind==='feature'&&view.places.some(p=>p.id===item.id));
    const selected=(item:Annotation)=>item.kind==='city'?item.id===view.city:item.kind==='crop'?farmingIds.has(item.id)&&item.id===view.selectedFarming:item.id===view.feature;
    const inputs=visible.map(item=>{
      item.button.hidden=false;
      if(view.industrySector&&europeIndustryMembership[item.id]){
        const groups=europeIndustryGroupsForSite(item.id,view.industrySector),group=groups[0],label=europeIndustryMapLabel(item.id,view.industrySector);
        item.button.querySelector('strong')!.textContent=label.title;
        const location=item.button.querySelector<HTMLElement>('small')!;location.textContent=label.place??'';location.hidden=!label.place;
        const members=europeIndustryLabelClusters[view.industrySector]?.[item.id];
        item.button.dataset.euIndustryMembers=(members??[item.id]).join(',');
        item.button.setAttribute('aria-label',`${item.name}の解説${members?`（共通名称：${members.map(id=>features.find(place=>place.id===id)?.name??id).join('、')}）`:''}`);
        if(group){
          item.button.dataset.euIndustry=item.dot.dataset.euIndustry=group;
          for(const node of [item.button,item.dot]){node.style.setProperty('--eu-industry-color',europeIndustryColors[group]);node.style.removeProperty('--eu-industry-outline');}
        }
      }

      const pointOnly=(item.kind==='feature'&&!!labelIds&&!labelIds.includes(item.id)
          &&(!!europeIndustryMembership[item.id]||!view.detailed));
      item.button.classList.toggle('is-point-only',pointOnly);
      item.button.classList.toggle('is-muted',item.kind==='crop'&&!!view.selectedFarming&&item.id!==view.selectedFarming||!!view.industrySector&&!(view.emphasizedFeatures??[]).includes(item.id));
      item.button.title=item.kind==='crop'?europeFarmingMapName(item.id,item.name):item.name;
      if(item.kind==='feature')decorateFeature?.(item.id,item.button);
      return {id:item.kind+'-'+item.id,anchor:project(item.coordinates),width:pointOnly?16:item.button.offsetWidth,height:pointOnly?16:item.button.offsetHeight};
    }).filter(p=>p.anchor.x>=bounds.left&&p.anchor.x<=bounds.right&&p.anchor.y>=bounds.top&&p.anchor.y<=bounds.bottom);
    const inputIds=new Set(inputs.map(p=>p.id));
    for(const item of items) {
      const isVisible=inputIds.has(item.kind+'-'+item.id)&&!(view.hiddenFeatureIds??[]).includes(item.id);
      item.button.hidden=!isVisible;item.line.style.display=isVisible&&item.kind!=='crop'&&!item.button.classList.contains('is-point-only')?'':'none';item.dot.style.display=isVisible&&item.kind!=='crop'?'':'none';
      const muted=item.kind==='crop'&&!!view.selectedFarming&&item.id!==view.selectedFarming;
      item.line.style.opacity=item.dot.style.opacity=muted?'.22':'1';
      item.button.setAttribute('aria-pressed',String(selected(item)));
      item.dot.classList.toggle('is-active',selected(item));
      const emphasized=item.kind==='feature'&&(view.emphasizedFeatures??[]).includes(item.id);
      item.button.classList.toggle('is-emphasized',emphasized);item.dot.classList.toggle('is-emphasized',emphasized);
    }
    const stageRect=stage.getBoundingClientRect();
    const obstacles=[...stage.querySelectorAll<HTMLElement>('.eu-map-buttons,.eu-topic-map:not([hidden]),.eu-map-footer,.eu-map-inline-key:not([hidden])')].map(el=>{
      const r=el.getBoundingClientRect();return {left:r.left-stageRect.left-5,top:r.top-stageRect.top-5,right:r.right-stageRect.left+5,bottom:r.bottom-stageRect.top+5};
    });
    const signature=JSON.stringify([width,height,view.climate,view.crops,inputs.map(p=>[p.id,p.anchor.x.toFixed(2),p.anchor.y.toFixed(2),p.width,p.height])]);
    relayout=relayout&&signature!==lastLayout;
    if(relayout) {
      lastLayout=signature;
      if(view.industrySector){
        const names=inputs.filter(input=>!items.find(item=>input.id===item.kind+'-'+item.id)?.button.classList.contains('is-point-only')).sort((a,b)=>(labelIds??[]).indexOf(a.id.slice(8))-(labelIds??[]).indexOf(b.id.slice(8)));
        const named=layoutEuropeIndustryLabels(names,inputs,bounds,obstacles);
        industryNames=new Set(named.map(item=>item.id));
        placements=[...named,...inputs.filter(input=>!industryNames.has(input.id)).map(input=>({...input,left:input.anchor.x-8,top:input.anchor.y-8,right:input.anchor.x+8,bottom:input.anchor.y+8}))];
      }else{
      const pointObstacles=view.featureLabelIds?inputs.filter(input=>items.find(item=>input.id===item.kind+'-'+item.id)?.button.classList.contains('is-point-only')).map(input=>({left:input.anchor.x-7,top:input.anchor.y-7,right:input.anchor.x+7,bottom:input.anchor.y+7})):[];
      placements=view.crops?inputs.map(input=>({...input,left:input.anchor.x-input.width/2,top:input.anchor.y-input.height/2,right:input.anchor.x+input.width/2,bottom:input.anchor.y+input.height/2,leader:false})):layoutNatureLabels(inputs.filter(input=>!items.find(item=>input.id===item.kind+'-'+item.id)?.button.classList.contains('is-point-only')),bounds,[...obstacles,...pointObstacles]);
      placements.push(...inputs.filter(input=>items.find(item=>input.id===item.kind+'-'+item.id)?.button.classList.contains('is-point-only')).map(input=>({...input,left:input.anchor.x-8,top:input.anchor.y-8,right:input.anchor.x+8,bottom:input.anchor.y+8,leader:false})));
      }
    }
    for(const item of visible) {
      const p=placements.find(p=>p.id===item.kind+'-'+item.id), input=inputs.find(p=>p.id===item.kind+'-'+item.id);
      if(!p||!input||(view.hiddenFeatureIds??[]).includes(item.id)){item.button.hidden=true;item.line.style.display=item.dot.style.display='none';continue;}
      const dx=input.anchor.x-p.anchor.x,dy=input.anchor.y-p.anchor.y;
      const box={left:p.left+dx,top:p.top+dy,right:p.right+dx,bottom:p.bottom+dy};
      if(view.industrySector){const named=industryNames.has(item.kind+'-'+item.id);item.button.classList.toggle('is-point-only',!named);item.line.style.display=named?'':'none';}
      item.button.style.transform=`translate(${box.left}px,${box.top}px)`;
      const end=leaderEnd(input.anchor,box);
      item.line.setAttribute('x1',String(input.anchor.x));item.line.setAttribute('y1',String(input.anchor.y));
      item.line.setAttribute('x2',String(end.x));item.line.setAttribute('y2',String(end.y));
      item.dot.setAttribute('cx',String(input.anchor.x));item.dot.setAttribute('cy',String(input.anchor.y));
      if(item.dot.tagName==='path')item.dot.setAttribute('d',`M${input.anchor.x-4},${input.anchor.y}h8M${input.anchor.x},${input.anchor.y-4}v8`);
    }
    if(relayout) {
      codes=view.climate?layoutClimateCodes(climateLabels.labels.filter(l=>view.detailed||!l.detail).map(l=>({id:l.id,code:l.code,anchors:[l.coordinate,...l.alternatives].map(project),width:l.code.length*10+4,height:21})),bounds,[...obstacles,...placements]):[];
      for(const p of codes){const l=climateLabels.labels.find(l=>l.id===p.id)!;const coordinate=[l.coordinate,...l.alternatives].find(c=>{const a=project(c);return Math.hypot(a.x-p.anchor.x,a.y-p.anchor.y)<.01;});if(coordinate)codeCoordinates.set(p.id,coordinate);}
    }
    for(const label of climateLabels.labels) {
      const el=codeElements.get(label.id)!, p=codes.find(p=>p.id===label.id);
      el.group.style.display=view.climate&&p?'':'none';if(!p)continue;
      // During a pan/zoom keep the verified coordinate attached to the map.
      const anchor=project(codeCoordinates.get(label.id)??label.coordinate);
      const dx=anchor.x-p.anchor.x,dy=anchor.y-p.anchor.y;
      const center={x:(p.left+p.right)/2+dx,y:(p.top+p.bottom)/2+dy};
      el.text.setAttribute('x',String(center.x));el.text.setAttribute('y',String(center.y));
      el.line.style.display=p.leader?'':'none';el.line.setAttribute('x1',String(anchor.x));el.line.setAttribute('y1',String(anchor.y));
      el.line.setAttribute('x2',String(center.x));el.line.setAttribute('y2',String(center.y));
    }
    drawProcessLinks(view);
    stage.classList.add('has-annotations');
    afterLayout?.();
  }
  // Documented process steps between two map places of the chosen industry: an upstream place joined to its processing place.
  function drawProcessLinks(view:View){
    svg.querySelectorAll('[data-eu-process-link],[data-eu-process-defs]').forEach(node=>node.remove());
    const emphasized=new Set(view.emphasizedFeatures??[]);
    if(!view.industrySector||!view.industryGroup||view.climate||view.crops)return;
    for(const link of europeProcessLinks){
      if(!(europeIndustryMembership[link.from]??[]).includes(view.industryGroup as never)||!emphasized.has(link.from)||!emphasized.has(link.to)||(view.hiddenFeatureIds??[]).some(id=>id===link.from||id===link.to))continue;
      const from=items.find(item=>item.kind==='feature'&&item.id===link.from),to=items.find(item=>item.kind==='feature'&&item.id===link.to);
      if(!from||!to||from.button.hidden||to.button.hidden)continue;
      const a=project(from.coordinates),b=project(to.coordinates),dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,bend=Math.min(36,Math.max(14,length*.3));
      const cx=(a.x+b.x)/2-dy/length*bend,cy=(a.y+b.y)/2+dx/length*bend,color=getComputedStyle(from.dot).getPropertyValue('--eu-industry-color').trim()||'#55675c';
      const markerId='eu-process-arrow-'+link.from,defs=create('defs'),marker=create('marker'),head=create('path');defs.dataset.euProcessDefs='';marker.id=markerId;for(const [k,v] of [['viewBox','0 0 8 8'],['refX','7'],['refY','4'],['markerWidth','7'],['markerHeight','7'],['orient','auto']])marker.setAttribute(k,v);head.setAttribute('d','M0 0L8 4L0 8Z');head.setAttribute('fill',color);marker.append(head);defs.append(marker);svg.prepend(defs);
      const path=create('path'),title=create('title');
      path.dataset.euProcessLink=link.from+'>'+link.to;path.classList.add('eu-process-link');
      path.setAttribute('d',`M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`);path.setAttribute('fill','none');path.setAttribute('stroke',color);path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-dasharray','5 3');path.setAttribute('stroke-linecap','round');path.setAttribute('marker-end',`url(#${markerId})`);
      title.textContent=link.label+'。'+link.evidence;path.append(title);svg.append(path);
    }
  }
  function refresh(relayout=true){needsLayout ||= relayout;if(pending)return;pending=requestAnimationFrame(()=>{pending=0;const layout=needsLayout;needsLayout=false;draw(layout);});}
  new ResizeObserver(()=>refresh()).observe(stage);
  return {refresh};
}
