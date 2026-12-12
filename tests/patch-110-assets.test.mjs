import {cityDisplays} from '../.build/patch-120-catalog.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tradeGroups,tradeProps} from '../.build/patch-110-catalog.js';
import {tradeArt} from '../tools/patch-110-art.mjs';
import {detailGeometry} from '../tools/detail-art.mjs';
import {surfaceIndex} from '../.build/decor-catalog.js';
import {split090} from '../tools/patch-090-art.mjs';
import {assembleInModelSpace,faceMismatch,officialAngles} from '../tools/native-world-audit.mjs';
import {patch090Cells} from '../.build/patch-090-grid.js';

const bp='packs/FoodAndTable_BP/';
const rp='packs/FoodAndTable_RP/';
const read=(path)=>JSON.parse(readFileSync(path,'utf8'));

test('trade catalogue has 23 separate props and one shared MER map',()=>{
 const data=read(bp+'item_catalog/crafting_item_catalog.json');
 const groups=data['minecraft:crafting_items_catalog'].categories[0].groups.slice(-6,-3);
 assert.deepEqual(groups.map(g=>g.items.length),[10,6,7]);
 for(const [i,[key]] of tradeGroups.entries()){
  assert.equal(groups[i].group_identifier.name,'mcpe_food:group_'+key);
  assert.deepEqual(groups[i].items,tradeProps.filter(d=>d.group===key).map(d=>'mcpe_food:'+d.key));
  const set=read(rp+'textures/blocks/mcpe_food/trade110_'+key+'.texture_set.json')['minecraft:texture_set'];
  assert.equal(set.metalness_emissive_roughness,'trade110_mer');
 }
 const client=read(rp+'entity/mcpe_food/surface_display.entity.json');
 const ids=new Set(Object.values(client['minecraft:client_entity'].description.geometry));
 for(const d of tradeProps){
  assert.equal(ids.has('geometry.mcpe_food.surface.'+d.key),d.mount==='top');
  const item=read(bp+'items/'+d.key+'.json')['minecraft:item'];
  assert.equal(item.components['minecraft:block_placer'],undefined);
 }
});

test('each native trade part has in-mesh collision and retains the four authored poses',()=>{
 for(const d of tradeProps){
  const {cubes,solids}=tradeArt(d.key);
  const model=split090(cubes,d.size),collision=split090(solids,d.size);
  const whole=d.mount==='top';
  for(const [i,expected] of collision.entries()){
   const file=d.key+'_part_'+i,block=read(bp+'blocks/'+file+'.json')['minecraft:block'];
   const box=block.components['minecraft:collision_box'];
   assert.deepEqual(Object.keys(box).sort(),['origin','size'],file);
   assert.ok(expected.some(({origin:[x,y,z],size:[w,h,depth]})=>{
    const origin=[-x-w,y,z],size=[w,h,depth];
    return box.origin.every((v,k)=>Math.abs(v-origin[k])<.0001)
      &&box.size.every((v,k)=>v>0&&Math.abs(v-size[k])<.0001);
   }),file);
   if(whole){
    assert.equal(box.size[0],16,file);
    assert.equal(box.size[2],16,file);
    assert.equal(box.origin[1]+box.size[1],16,file);
    assert.deepEqual(block.components['minecraft:geometry'].bone_visibility,{root:false},file);
   }
  }
  for(const [direction,angle] of Object.entries(officialAngles)){
   const parts=model.map((_,i)=>{
    const file=d.key+'_part_'+i,block=read(bp+'blocks/'+file+'.json')['minecraft:block'];
    const permutation=block.permutations.find(p=>p.condition.includes("'"+direction+"'"));
    assert.equal(permutation.components['minecraft:transformation'].rotation[1],angle);
    const geometry=read(rp+'models/blocks/mcpe_food/'+file+'.geo.json')['minecraft:geometry'][0];
    return {angle,cubes:geometry.bones.flatMap(b=>b.cubes??[])};
   });
   if(!whole){
    const cells=patch090Cells(d,{x:0,y:0,z:0},direction);
    assert.deepEqual(faceMismatch(cubes,assembleInModelSpace(parts,cells,direction)),[],d.key+' '+direction);
   }
  }
 }
});

test('the six worktops render complete models in appended surface slots',()=>{
 const props=tradeProps.filter(d=>d.mount==='top');
 const client=read(rp+'entity/mcpe_food/surface_display.entity.json')['minecraft:client_entity'].description;
 assert.deepEqual([...surfaceIndex.keys()].slice(-6-cityDisplays.length,-cityDisplays.length),props.map(d=>'mcpe_food:'+d.key));
 for(const d of props){
  const index=surfaceIndex.get('mcpe_food:'+d.key);
  const identifier='geometry.mcpe_food.surface.'+d.key;
  assert.equal(client.geometry['g'+index],identifier);
  const geometry=read(rp+'models/entity/mcpe_food/surface_'+d.key+'.geo.json')['minecraft:geometry'][0];
  assert.equal(geometry.description.identifier,identifier);
  assert.ok(geometry.description.visible_bounds_width>=d.size[0]+.5);
  const {cubes}=tradeArt(d.key);
  const authored=detailGeometry(d.key,cubes)['minecraft:geometry'][0].bones[0].cubes;
  const actual=geometry.bones.find(b=>b.name==='ware').cubes;
  assert.deepEqual(actual,authored,d.key);
  const top=actual.find(c=>c.origin[1]+c.size[1]===16&&c.size[0]===d.size[0]*16&&c.size[2]===16);
  assert.ok(top,d.key);
  for(const side of ['north','south','east','west','up'])assert.ok(top.uv[side],d.key+' '+side);
  const atlas='textures/entity/mcpe_food/trade110_'+d.group;
  assert.equal(client.textures['w'+index],atlas);
  assert.equal(read(rp+atlas+'.texture_set.json')['minecraft:texture_set'].metalness_emissive_roughness,'trade110_mer');
 }
});
