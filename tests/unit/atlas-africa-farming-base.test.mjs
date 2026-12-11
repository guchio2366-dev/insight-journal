import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {africaFarmingBase,africaFarmingRiverId,layoutAfricaFarmingBase} from '../../src/scripts/atlas-africa-layers.ts';
import {africaFarmingRelations,africaFarmingRelationsCheckedAt} from '../../src/data/atlas/africa-farming-relations.ts';
import {readState} from '../../src/data/atlas/africa-atlas.ts';
import {projectAfrica,africaWidth,africaHeight} from '../../src/lib/atlas-africa-geometry.ts';

const full=[0,0,africaWidth,africaHeight];

test('every farming river has drawable Natural Earth lines in the saved river file',()=>{
 const rivers=JSON.parse(readFileSync(new URL('../../public/assets/atlas/africa-water-v1/rivers.geojson',import.meta.url),'utf8'));
 const drawn=new Set(rivers.features.map(feature=>africaFarmingRiverId(feature.properties.sourceName)).filter(Boolean));
 assert.deepEqual([...drawn].sort(),[...africaFarmingBase.rivers].sort());
 assert.equal(africaFarmingRiverId('Blue Nile'),'nile');assert.equal(africaFarmingRiverId('Benue'),'niger');assert.equal(africaFarmingRiverId('Amu  Darya'),undefined);
});

test('farming base names sit on their sourced anchors and give way to commodity names',()=>{
 const open=layoutAfricaFarmingBase(full,1,[]);
 assert.equal(open.length,africaFarmingBase.areas.length+africaFarmingBase.rivers.length,'every name fits on an empty map');
 for(const item of open){const [x,y]=projectAfrica(item.anchor);assert.ok(Math.abs(item.x+item.w/2-x)<1&&Math.abs(item.y-item.h/2-y)<1,item.id);}
 const ethiopia=open.find(item=>item.id==='ethiopian-highlands');
 const blocked=layoutAfricaFarmingBase(full,1,[{x:ethiopia.x-200,y:ethiopia.y+120,w:400,h:260}]);
 assert.equal(blocked.some(item=>item.id==='ethiopian-highlands'),false,'a covered name is dropped, not drawn over a commodity name');
 const boxes=layoutAfricaFarmingBase(full,1,[]);
 for(const [i,a]of boxes.entries())for(const b of boxes.slice(i+1))assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y<=b.y-b.h||b.y<=a.y-a.h,`${a.id} overlaps ${b.id}`);
 assert.deepEqual(layoutAfricaFarmingBase([0,0,200,200],1,[]).map(item=>item.id),[],'names outside a zoomed view are not drawn');
});

test('farming relations are sourced and open the map they describe',()=>{
 assert.match(africaFarmingRelationsCheckedAt,/^\d{4}-\d{2}-\d{2}$/);
 assert.ok(africaFarmingRelations.length>=3&&africaFarmingRelations.length<=7);
 assert.equal(new Set(africaFarmingRelations.map(relation=>relation.id)).size,africaFarmingRelations.length);
 for(const relation of africaFarmingRelations){
  assert.ok(relation.sources.length>0&&relation.sources.every(source=>source.url.startsWith('https://')&&source.label),relation.id);
  for(const key of ['question','takeaway','body','caveat'])assert.ok(relation[key].length>10,`${relation.id} ${key}`);
  const map=readState('?'+new URLSearchParams(relation.params).toString());
  assert.equal(map.field,'agriculture');assert.equal(map.overview,false,'the action selects one product');
  if(relation.params.crop)assert.equal(map.crop,relation.params.crop);
  if(relation.params.livestock){assert.equal(map.topic,'livestock');assert.equal(map.livestock,relation.params.livestock);}
  if(relation.params.region)assert.equal(map.region,relation.params.region);
  const nature=readState('?'+new URLSearchParams(relation.natureParams).toString());
  assert.equal(nature.field,'nature');assert.equal(nature.topic,relation.natureParams.topic);
 }
});
