import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cityProps,cityDisplays} from '../.build/patch-120-catalog.js';
import {cityArt,screenRegion} from '../tools/patch-120-art.mjs';
import {decodeRGBA} from '../tools/png-inspect.mjs';
import {split090} from '../tools/patch-090-art.mjs';
const bp='packs/FoodAndTable_BP/',rp='packs/FoodAndTable_RP/';
const read=f=>JSON.parse(readFileSync(f,'utf8'));

test('1.2.0 preserves existing identifiers, recipes and legacy commands',()=>{
 const old=read('tests/fixtures/v1.1.1.json');
 for(const kind of ['items','blocks']){
  const current=new Set(readdirSync(bp+kind).map(f=>'mcpe_food:'+f.slice(0,-5)));
  for(const id of old[kind])assert.ok(current.delete(id),id);
  assert.equal(current.size,kind==='items'?19:cityProps.reduce((n,d)=>n+d.size[0]*d.height,0));
 }
 for(const [file,sha] of Object.entries(old.crafting))
  assert.equal(createHash('sha256').update(readFileSync(bp+'recipes/'+file)).digest('hex'),sha);
 assert.equal(readdirSync(bp+'recipes').length,Object.keys(old.crafting).length);
 for(const [file,body] of Object.entries(old.functions))if(file!=='build_info.mcfunction')
  assert.equal(readFileSync(bp+'functions/mcpe_food/'+file,'utf8'),body,file);
 assert.equal(readFileSync(bp+'functions/mcpe_food/tasting_120.mcfunction','utf8'),cityProps.map(d=>'give @s mcpe_food:'+d.key+' 4\n').join(''));
});

test('1.2.0 authored bounds, physical proxies and screen-only MER',()=>{
 assert.equal(cityDisplays.length,13);
 for(const d of cityProps){
  const {cubes,solids}=cityArt(d.key);
  assert.ok(cubes.length>0&&cubes.length<=256,d.key);
  for(const c of cubes){
   assert.ok(c.size.every(n=>n>0));
   for(const {uv,uv_size} of Object.values(c.uv))
    assert.ok(uv.every((v,i)=>v>=0&&uv_size[i]>0&&v+uv_size[i]<=128),d.key);
  }
  const map=decodeRGBA(readFileSync(rp+'textures/blocks/mcpe_food/city120_'+d.key+'_mer.png'));
  const region=screenRegion(d.key);
  for(let i=0;i<128*128;i++){
   const x=i%128,y=i>>7,lit=region&&x>=2&&x<2+region[0]&&y>=34&&y<34+region[1];
   assert.equal(map.pixels[4*i+1],lit?13:0,d.key);
  }
  for(const [i,parts] of split090(solids,d.size).entries()){
   const components=read(bp+'blocks/'+d.key+'_part_'+i+'.json')['minecraft:block'].components;
   const box=components['minecraft:collision_box'],selection=components['minecraft:selection_box'];
   assert.ok(parts.length&&box.size.every((n,j)=>n>0&&box.origin[j]>=selection.origin[j]-.001&&
    box.origin[j]+n<=selection.origin[j]+selection.size[j]+.001),d.key+' part '+i);
  }
 }
});
