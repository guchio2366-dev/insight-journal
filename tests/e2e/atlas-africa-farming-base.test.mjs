import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Window} from 'happy-dom';
import {initializeAfricaAtlas} from '../../src/scripts/atlas-africa.ts';

test('the farming map draws rivers and landform names between the distributions and the commodity names, with sourced relations below',async()=>{
 const window=new Window({settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true},url:'https://example.com/insight-journal/atlas/africa/?field=agriculture'});
 const previous=Object.fromEntries(['window','document','location','history','fetch'].map(key=>[key,globalThis[key]]));
 const wait=async(condition,message)=>{const deadline=Date.now()+15000;while(!condition()&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,10));assert.ok(condition(),message);};
 try{
  for(const key of ['window','document','location','history'])globalThis[key]=window[key];
  globalThis.fetch=async url=>new Response(readFileSync(new URL('../../public'+new URL(url,'https://example.com').pathname.replace(/^\/insight-journal/,''),import.meta.url)),{status:200});
  window.document.write(readFileSync(new URL('../../dist/atlas/africa/index.html',import.meta.url),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''));
  const root=window.document.querySelector('[data-africa-atlas]'),q=selector=>root.querySelector(selector),map=q('.africa-map');map.getBoundingClientRect=()=>({left:0,top:0,width:860,height:709});
  for(const path of root.querySelectorAll('[data-country-path]'))path.getBBox=()=>({x:10,y:10,width:100,height:100});
  const relations=window.document.querySelector('[data-africa-farming-relations]');
  assert.equal(relations.querySelectorAll('[data-africa-farming-relation]').length,4);
  initializeAfricaAtlas();
  await wait(()=>root.querySelectorAll('[data-africa-commodity-layer]').length===9&&root.querySelector('[data-africa-farming-river]'),'distributions and river lines are drawn');
  assert.equal(relations.hidden,false,'relations show with the farming map');
  const base=q('[data-africa-farming-base]'),children=[...base.parentNode.children];
  const lastLayer=Math.max(...[...root.querySelectorAll('[data-africa-commodity-layer]')].map(node=>children.indexOf(node))),firstNames=Math.min(...[...root.querySelectorAll('[data-africa-agri-labels]')].map(node=>children.indexOf(node)));
  assert.ok(lastLayer<children.indexOf(base)&&children.indexOf(base)<firstNames,'rivers and landform names sit above the colour layers and below the commodity names');
  assert.equal(base.getAttribute('pointer-events'),'none');
  const rivers=new Set([...base.querySelectorAll('[data-africa-farming-river]')].map(node=>node.dataset.africaFarmingRiver));
  for(const river of ['nile','niger','congo','zambezi'])assert.ok(rivers.has(river),river);
  const names=[...base.querySelectorAll('[data-africa-farming-base-label]')].map(node=>node.dataset.africaFarmingBaseLabel);
  for(const name of ['sahara','sahel','congo-basin','nile'])assert.ok(names.includes(name),name);
  assert.ok(names.length>=8,`at desktop width most names fit (${names.join(',')})`);
  for(const label of root.querySelectorAll('[data-africa-agri-labels] [data-africa-agri-label]'))assert.ok(label.closest('[data-africa-agri-labels]'));
  assert.match(q('[data-theme-takeaway]')?.textContent??root.textContent,/北緯27度|地中海沿岸/);
  q('[data-field="nature"]').click();
  await wait(()=>!root.querySelector('[data-africa-farming-base]'),'the farming base leaves with the farming map');
  assert.equal(relations.hidden,true,'relations hide outside the farming map');
 }finally{for(const [key,value]of Object.entries(previous))globalThis[key]=value;await window.happyDOM.close();}
});
