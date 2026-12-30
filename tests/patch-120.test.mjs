import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {release125Keys,cityProps,cityDisplays,wideBoards} from '../.build/patch-120-catalog.js';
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
  assert.equal(current.size,kind==='items'?33:[...cityProps,...wideBoards].reduce((n,d)=>n+d.size[0]*d.height,0));
 }
 for(const [file,sha] of Object.entries(old.crafting))
  assert.equal(createHash('sha256').update(readFileSync(bp+'recipes/'+file)).digest('hex'),sha);
 assert.equal(readdirSync(bp+'recipes').length,Object.keys(old.crafting).length);
 for(const [file,body] of Object.entries(old.functions))if(file!=='build_info.mcfunction')
  assert.equal(readFileSync(bp+'functions/mcpe_food/'+file,'utf8'),body,file);
 assert.equal(readFileSync(bp+'functions/mcpe_food/tasting_120.mcfunction','utf8'),cityProps.filter(d=>d.group!=='publications'&&!release125Keys.has(d.key)).map(d=>'give @s mcpe_food:'+d.key+' 4\n').join(''));
});

test('1.2.0 authored bounds, physical proxies and screen-only MER',()=>{
 assert.equal(cityDisplays.length,17);
 for(const d of [...cityProps,...wideBoards]){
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

test('1.2.1 keeps the released item set, block IDs and original manifest IDs',()=>{
 const old=read('tests/fixtures/v1.2.0.json');
 for(const kind of ['items','blocks']){
  const current=new Set(readdirSync(bp+kind).map(f=>'mcpe_food:'+f.slice(0,-5)));
  for(const id of old[kind])assert.ok(current.delete(id),id);
  assert.equal(current.size,kind==='items'?14:40);
 }
 for(const dir of [bp,rp]){
  const manifest=read(dir+'manifest.json');
  assert.deepEqual([manifest.header.uuid,...manifest.modules.map(m=>m.uuid)],old.uuids[dir.split('/')[1]]);
 }
});
test('each steamer height and top food uses one registered bounded native model',()=>{
 for(const key of ['bao_basket','jiaozi_basket']){
  const def=read(bp+'blocks/'+key+'_part_0.json')['minecraft:block'];
  assert.deepEqual(def.description.states['mcpe_food:tiers'],[0,1,2,3,4,5,6]);
  const permutations=def.permutations.filter(p=>p.condition.includes('mcpe_food:tiers'));
  assert.equal(permutations.length,6);
  for(const [i,{components:c}] of permutations.entries()){
   const n=2+Math.floor(i/2);
   assert.equal(c['minecraft:collision_box'].size[1],3.44*n);
   const model=read(rp+'models/blocks/mcpe_food/'+key+'_part_0_tiers_'+(i+1)+'.geo.json')['minecraft:geometry'][0];
   assert.equal(model.description.identifier,c['minecraft:geometry'].identifier);
   const cubes=model.bones.flatMap(b=>b.cubes??[]);
   assert.ok(cubes.length>0&&cubes.length<=256);
   for(const cube of cubes)assert.ok(cube.origin.every((v,j)=>v>=(j===1?0:-8)-.001&&v+cube.size[j]<=(j===1?16:8)+.001));
   assert.ok(c['minecraft:selection_box'].size[1]>=3.44*n);
  }
 }
});

test('1.2.2 only adds the three single-copy publications',()=>{
 const old=read('tests/fixtures/v1.2.1.json');
 for(const kind of ['items','blocks']){
  const current=new Set(readdirSync(bp+kind).map(f=>'mcpe_food:'+f.slice(0,-5)));
  for(const id of old[kind])assert.ok(current.delete(id),id);
  assert.equal(current.size,kind==='items'?14:20);
 }
 for(const key of ['editable_book','legislation','newspaper']){
  const d=read(bp+'items/'+key+'.json')['minecraft:item'];
  assert.equal(d.description.menu_category.group,'mcpe_food:group_publications');
  assert.equal(d.components['minecraft:max_stack_size'],1);
  assert.deepEqual(d.components['mcpe_food:manuscript'],{});
  assert.ok(readFileSync(bp+'functions/mcpe_food/publications.mcfunction','utf8').includes('give @s mcpe_food:'+key+' 1'));
 }
});

test('1.2.5 keeps IDs and binds static handheld models without changing the armor stand',()=>{
 const old=read('tests/fixtures/v1.2.2.json');
 const current=new Set(readdirSync(bp+'items').map(f=>'mcpe_food:'+f.slice(0,-5)));
 for(const id of old.items)assert.ok(current.delete(id));
 assert.deepEqual(current,new Set([...release125Keys].map(k=>'mcpe_food:'+k)));
 for(const key of ['ar15','hk416','mp5','xm1014','baton']){
  const att=read(rp+'attachables/mcpe_food/'+key+'.json')['minecraft:attachable'].description;
  assert.equal(att.identifier,'mcpe_food:'+key);
  const geo=read(rp+'models/entity/mcpe_food/held_'+key+'.geo.json')['minecraft:geometry'][0];
  assert.equal(att.geometry.default,geo.description.identifier);
  assert.equal(geo.bones[0].binding,'q.item_slot_to_bone_name(context.item_slot)');
  assert.ok(geo.bones[0].cubes.length<=256&&geo.bones[0].cubes.length>=40);
  assert.ok(readFileSync(rp+att.textures.default+'.png').length>0);
  assert.ok(read(rp+'render_controllers/mcpe_food/held.json').render_controllers[att.render_controllers[0]]);
  const poses=read(rp+'animations/mcpe_food/held_'+key+'.animation.json').animations;
  for(const id of Object.values(att.animations))assert.ok(poses[id].bones.root);
 }
 for(const key of ['glass','wine_glass']){
  const map=decodeRGBA(readFileSync(rp+'textures/blocks/mcpe_food/ware_'+key+'.png'));
  assert.ok(map.pixels.some((a,i)=>i%4===3&&a>0&&a<128));
  assert.equal(read(bp+'blocks/'+key+'.json')['minecraft:block'].components['minecraft:material_instances'].ware.render_method,'blend');
 }
});
