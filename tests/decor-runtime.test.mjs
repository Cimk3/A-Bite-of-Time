import {cityProps,cityDisplayKeys} from '../.build/patch-120-catalog.js';
import {fixedLaptopKeys} from '../.build/electronics-catalog.js';
import {facingFromYaw} from '../.build/device-facing.js';
import test,{afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {state,FakeDimension,FakePlayer,ItemStack,interact,flush,reset,system,world} from './mock-server.mjs';
registerHooks({resolve(specifier,context,next){const mock=specifier==='@minecraft/server'?'mock-server.mjs':specifier==='@minecraft/server-ui'?'mock-ui.mjs':undefined;return mock?{url:new URL(mock,import.meta.url).href,shortCircuit:true}:next(specifier,context);}});
await import('../.build/main.js');
const {removeDecor,reconcileDecor,loadDecorRecords,applianceTick}=await import('../.build/decor-runtime.js');
const {screenNormal}=await import('../.build/device-facing.js');
const {refrigerators}=await import('../.build/appliance-catalog.js');
const {surfaceHeight}=await import('../.build/supports.js');
const {electronics}=await import('../.build/electronics-catalog.js');
const idle=()=>new Promise(resolve=>setImmediate(resolve));
async function tick(){flush();await idle();flush();await idle();}
await tick();
const saved=()=>[...state.properties].filter(([k])=>k.startsWith('mcpe_food:decor:')).map(([,v])=>JSON.parse(v));
afterEach(()=>{for(const r of saved())removeDecor(r,false);state.responses=[];});
function setup(support='minecraft:stone',states={}){reset();const dimension=new FakeDimension(),player=new FakePlayer(dimension),base=dimension.put(support,{x:0,y:0,z:0},states);return{dimension,player,base};}
async function place(player,base,key){player.container.setItem(0,new ItemStack(`mcpe_food:${key}`));interact(player,base);await tick();return saved()[0];}
function entityFor(d,r,part='base'){return d.getEntities().find(e=>e.getDynamicProperty('mcpe_food:owner')===r.uid&&e.getDynamicProperty('mcpe_food:part')===part);}
async function useEntity(player,target,selection){if(selection!==undefined)state.responses.push({selection});const e={player,target,cancel:false};state.entityInteract(e);await tick();return e;}
test('support heights cover ordinary/chiseled bookshelves and upper/lower/double slab states',()=>{
  const{dimension}=setup();
  for(const[type,states,height]of[['minecraft:bookshelf',{},1],['minecraft:chiseled_bookshelf',{},1],['minecraft:oak_slab',{'minecraft:vertical_half':'bottom'},.5],['minecraft:normal_stone_slab',{'top_slot_bit':true},1],['minecraft:cut_copper_slab',{'minecraft:vertical_half':'top'},1],['minecraft:oak_double_slab',{},1],['minecraft:oak_stairs',{},0]])assert.equal(surfaceHeight(dimension.put(type,{x:2,y:0,z:0},states)),height,type);
});
test('lower slab keeps the original block while a cup sits at its true surface height',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab',{'minecraft:vertical_half':'bottom'}),r=await place(player,base,'glass');
  assert.equal(base.typeId,'minecraft:oak_slab');assert.equal(dimension.getBlock({x:0,y:1,z:0}).typeId,'minecraft:air');assert.equal(player.container.count('mcpe_food:glass'),0);assert.equal(entityFor(dimension,r).location.y,.5);
});
test('bookcase placement suppresses book use and preserves actual vessel through low-surface serving',async()=>{
  const{dimension,player,base}=setup('minecraft:chiseled_bookshelf');await place(player,base,'black_gold_plate');const r=saved()[0],e=entityFor(dimension,r);
  player.container.setItem(0,new ItemStack('mcpe_food:steak'));await useEntity(player,e);assert.equal(saved()[0].definition,'mcpe_food:steak_on_black_gold_plate');
  system.currentTick+=10;await useEntity(player,e);assert.equal(saved()[0].definition,'mcpe_food:black_gold_plate');assert.equal(player.container.count('mcpe_food:steak'),1);assert.equal(base.typeId,'minecraft:chiseled_bookshelf');
});
test('wine glass accepts premium red wine, rejects cola, and returns its own empty stemware',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'wine_glass'),e=entityFor(dimension,r);
  player.container.setItem(0,new ItemStack('mcpe_food:cola'));await useEntity(player,e);assert.equal(saved()[0].definition,'mcpe_food:wine_glass');assert.equal(player.container.count('mcpe_food:cola'),1);
  player.container.setItem(0,new ItemStack('mcpe_food:premium_red_wine'));system.currentTick+=10;await useEntity(player,e);assert.equal(saved()[0].definition,'mcpe_food:premium_red_wine_on_wine_glass');
  system.currentTick+=10;await useEntity(player,e);assert.equal(saved()[0].definition,'mcpe_food:wine_glass');assert.equal(player.container.count('mcpe_food:premium_red_wine'),1);
});
test('a one-cell tray holds three independent plate dishes and keeps display-only food nonconsumable',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'triple_tray'),e=entityFor(dimension,r);
  const foods=['steak','sushi_platter','beef_slices'];
  for(let i=0;i<3;i++){player.container.setItem(0,new ItemStack(`mcpe_food:${foods[i]}`));system.currentTick+=10;await useEntity(player,e,i);}
  assert.deepEqual(saved()[0].slots,foods.map(k=>'mcpe_food:'+k));assert.equal(dimension.getEntities().length,4);
  system.currentTick+=10;await useEntity(player,e,1);assert.equal(player.container.count('mcpe_food:sushi_platter'),1);assert.equal(saved()[0].slots[0],'mcpe_food:steak');assert.equal(saved()[0].slots[1],null);assert.equal(player.container.count('mcpe_food:plate'),0);
});
test('native tray uses one block, and losing support drops exactly the tray plus its filled slots',async()=>{
  const{dimension,player,base}=setup(),r=await place(player,base,'triple_tray');assert.equal(r.native,true);const block=dimension.getBlock({x:0,y:1,z:0});assert.equal(block.typeId,'mcpe_food:triple_tray');
  player.container.setItem(0,new ItemStack('mcpe_food:steak'));state.responses=[{selection:2}];interact(player,block);await tick();base.setPermutation({typeId:'minecraft:air',getAllStates:()=>({})});reconcileDecor();
  assert.equal(saved().length,0);assert.deepEqual(dimension.drops.map(d=>d.item.typeId).sort(),['mcpe_food:steak','mcpe_food:triple_tray']);assert.equal(dimension.getEntities().length,0);
});
test('an engine onPlace callback during scripted placement reuses the same persisted tray',async()=>{
  const{dimension,player,base}=setup(),target=dimension.getBlock({x:0,y:1,z:0}),original=target.setPermutation.bind(target);
  target.setPermutation=p=>{original(p);if(p.typeId==='mcpe_food:triple_tray')state.components.get('mcpe_food:table').onPlace({block:target});};
  await place(player,base,'triple_tray');assert.equal(saved().length,1);assert.equal(saved()[0].definition,'mcpe_food:triple_tray');assert.equal(player.container.count('mcpe_food:triple_tray'),0);
});
test('tray menus reject wrong dish type, occupied slots, cancellations and changed held food',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'triple_tray'),e=entityFor(dimension,r);
  player.container.setItem(0,new ItemStack('mcpe_food:beef_noodle_soup'));await useEntity(player,e,0);assert.deepEqual(saved()[0].slots,[null,null,null]);state.responses=[];
  player.container.setItem(0,new ItemStack('mcpe_food:steak',2));system.currentTick+=10;state.responses=[{canceled:true}];await useEntity(player,e);assert.equal(player.container.count('mcpe_food:steak'),2);
  system.currentTick+=10;await useEntity(player,e,0);assert.equal(player.container.count('mcpe_food:steak'),1);system.currentTick+=10;await useEntity(player,e,0);assert.equal(player.container.count('mcpe_food:steak'),1);
  let resolve;state.responses=[new Promise(r=>resolve=r)];system.currentTick+=10;const event={player,target:e,cancel:false};state.entityInteract(event);await tick();player.container.setItem(0,new ItemStack('mcpe_food:cookies'));resolve({selection:1});await tick();assert.equal(saved()[0].slots[1],null);assert.equal(player.container.count('mcpe_food:cookies'),1);
});
test('two players cannot retrieve the same tray serving through concurrent menus',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'triple_tray'),e=entityFor(dimension,r);player.container.setItem(0,new ItemStack('mcpe_food:steak'));await useEntity(player,e,0);
  const other=new FakePlayer(dimension);system.currentTick+=10;state.responses=[{selection:0},{selection:0}];state.entityInteract({player,target:e,cancel:false});state.entityInteract({player:other,target:e,cancel:false});await tick();assert.equal(player.container.count('mcpe_food:steak')+other.container.count('mcpe_food:steak'),1);assert.equal(saved()[0].slots[0],null);
});
test('display-spawn failure rolls back food inventory and the saved tray revision',async()=>{
  const{dimension,player,base}=setup(),r=await place(player,base,'triple_tray'),block=dimension.getBlock({x:0,y:1,z:0});dimension.failSpawn=true;
  player.container.setItem(0,new ItemStack('mcpe_food:steak'));state.responses=[{selection:0}];interact(player,block);await tick();assert.equal(player.container.count('mcpe_food:steak'),1);assert.deepEqual(saved()[0].slots,[null,null,null]);assert.equal(saved()[0].revision,r.revision);dimension.failSpawn=false;
});
test('blocked space does not consume a surface item or replace the slab',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab');dimension.put('minecraft:stone',{x:0,y:1,z:0});await place(player,base,'pepsi_paper_cup');assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:pepsi_paper_cup'),1);assert.equal(base.typeId,'minecraft:oak_slab');
});
test('an existing filled block migrates to a lower slab without losing its serving, vessel or direction',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab'),block=dimension.put('mcpe_food:premium_red_wine_serving',{x:0,y:1,z:0},{'minecraft:cardinal_direction':'west'});
  state.components.get('mcpe_food:table').onTick({block});const r=saved()[0];assert.equal(block.typeId,'minecraft:air');assert.equal(base.typeId,'minecraft:oak_slab');assert.equal(r.definition,'mcpe_food:premium_red_wine_serving');assert.equal(r.direction,'west');
  await useEntity(player,entityFor(dimension,r));assert.equal(player.container.count('mcpe_food:premium_red_wine'),1);assert.equal(saved()[0].definition,'mcpe_food:glass');
});
test('slab completion raises the same display and missing/unloaded chunks never duplicate content',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'glass'),e=entityFor(dimension,r);base.setPermutation({typeId:'minecraft:oak_double_slab',getAllStates:()=>({})});reconcileDecor();assert.equal(e.location.y,1);
  dimension.unloaded=true;reconcileDecor();assert.equal(saved().length,1);assert.equal(dimension.drops.length,0);dimension.unloaded=false;
  e.remove();loadDecorRecords();reconcileDecor();assert.equal(dimension.getEntities().length,1);assert.equal(entityFor(dimension,r).location.y,1);
  const duplicate=dimension.spawnEntity('mcpe_food:surface_display',{x:0,y:1,z:0});duplicate.setDynamicProperty('mcpe_food:owner',r.uid);duplicate.setDynamicProperty('mcpe_food:part','base');reconcileDecor();assert.equal(dimension.getEntities().length,1);
});
function wall(d,w=6,h=3){for(let x=0;x<w;x++)for(let y=0;y<h;y++)d.put('minecraft:stone',{x:-x,y,z:0});return d.getBlock({x:0,y:0,z:0});}
test('advertisement chooses a size, keeps its original wall, and resizes without stretching its saved aspect',async()=>{
  const{dimension,player}=setup();const base=wall(dimension);player.container.setItem(0,new ItemStack('mcpe_food:ad_wellington'));state.responses=[{selection:0}];interact(player,base,true,'North');await tick();let r=saved()[0];assert.equal(r.size,0);assert.equal(player.container.count('mcpe_food:ad_wellington'),0);assert.equal(base.typeId,'minecraft:stone');
  state.responses=[{selection:2}];interact(player,base,true,'North');await tick();r=saved()[0];assert.equal(r.size,2);assert.equal(entityFor(dimension,r,'poster').getProperty('mcpe_food:size'),2);
  system.currentTick+=10;state.responses=[{selection:3}];interact(player,base,true,'North');await tick();assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:ad_wellington'),1);
});
test('poster overlap, insufficient wall and blocked resize leave items and existing art unchanged',async()=>{
  const{dimension,player}=setup(),base=wall(dimension,2,1);player.container.setItem(0,new ItemStack('mcpe_food:ad_wellington',2));state.responses=[{selection:0}];interact(player,base,true,'North');await tick();assert.equal(saved().length,1);assert.equal(player.container.count('mcpe_food:ad_wellington'),1);
  state.responses=[{selection:0}];interact(player,base,true,'North');await tick();assert.equal(saved().length,1);assert.equal(player.container.count('mcpe_food:ad_wellington'),1);
  player.container.setItem(0);state.responses=[{selection:2}];interact(player,base,true,'North');await tick();assert.equal(saved()[0].size,0);
});
test('an upper slab is a table surface but cannot replace a complete poster backing wall',async()=>{
  const{player,base}=setup('minecraft:oak_slab',{'minecraft:vertical_half':'top'});assert.equal(surfaceHeight(base),1);player.container.setItem(0,new ItemStack('mcpe_food:ad_lamb'));state.responses=[{selection:0}];interact(player,base,true,'North');await tick();assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:ad_lamb'),1);
});
test('independent advertisements place on all four wall directions and keep their own rotation',async()=>{
  for(const[face,angle]of[['North',0],['South',180],['East',-90],['West',90]]){
    const{dimension,player,base}=setup();player.container.setItem(0,new ItemStack('mcpe_food:ad_lamb'));state.responses=[{selection:0}];interact(player,base,true,face);await tick();const r=saved()[0];assert.equal(r.direction,face.toLowerCase());assert.equal(entityFor(dimension,r,'poster').getProperty('mcpe_food:display_facing'),facingFromYaw(angle));removeDecor(r,false);
  }
});
test('full inventory or canceled poster dialog cannot lose the poster or replace backing blocks',async()=>{
  const{dimension,player}=setup(),base=wall(dimension);player.container.setItem(0,new ItemStack('mcpe_food:ad_wellington'));state.responses=[{canceled:true}];interact(player,base,true,'North');await tick();assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:ad_wellington'),1);
  state.responses=[{selection:0}];interact(player,base,true,'North');await tick();let resolve;state.responses=[new Promise(r=>resolve=r)];interact(player,base,true,'North');await tick();for(let i=0;i<player.container.size;i++)player.container.setItem(i,new ItemStack('minecraft:stone',64));resolve({selection:3});await tick();assert.equal(saved().length,1);assert.equal(base.typeId,'minecraft:stone');
});
test('creative destruction of a slab display produces no drops, while survival preserves its exact prop',async()=>{
  for(const creative of[true,false]){
    const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'coca_cola_paper_cup');player.mode=creative?'Creative':'Survival';
    const event={player,block:base,cancel:false};state.breakBlock(event);assert.equal(event.cancel,false);await tick();assert.equal(saved().length,0);assert.equal(dimension.drops.length,creative?0:1);if(!creative)assert.equal(dimension.drops[0].item.typeId,r.definition);
  }
});
test('hitting a custom display removes only its owning record and returns the correct prop once',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'pepsi_paper_cup'),e=entityFor(dimension,r);
  state.hitEntity({damagingEntity:player,hitEntity:e});state.hitEntity({damagingEntity:player,hitEntity:e});assert.equal(saved().length,0);assert.equal(dimension.drops.length,1);assert.equal(dimension.drops[0].item.typeId,'mcpe_food:pepsi_paper_cup');assert.equal(base.typeId,'minecraft:oak_slab');
});

test('all tabletop electronics sit on full blocks, bookshelves and wood/stone/copper slab heights without replacing supports',async()=>{
  const supports=[['minecraft:stone',{},1],['minecraft:bookshelf',{},1],['minecraft:chiseled_bookshelf',{},1],...[
    ['minecraft:oak_slab','minecraft:oak_double_slab'],['minecraft:normal_stone_slab','minecraft:normal_stone_double_slab'],['minecraft:cut_copper_slab','minecraft:double_cut_copper_slab']
  ].flatMap(([single,double])=>[[single,{'minecraft:vertical_half':'bottom'},.5],[single,{'minecraft:vertical_half':'top'},1],[double,{},1]])];
  for(const d of electronics)for(const[type,states,height]of supports){
    const{dimension,player,base}=setup(type,states),r=await place(player,base,d.key),e=entityFor(dimension,r);
    assert.ok(r,d.key);assert.equal(base.typeId,type);assert.equal(r.definition,`mcpe_food:${d.key}`);assert.equal(r.kind,'surface');assert.equal(r.native,false);assert.equal(e.location.y,height);assert.equal(e.getDynamicProperty('mcpe_food:shape'),d.key);assert.equal(player.container.count(r.definition),0);removeDecor(r,false);
  }
});

test('electronic placement preserves the four chosen directions',async()=>{
  for(const[rotation,direction,yaw]of [[0,'south',180],[90,'west',90],[180,'north',0],[270,'east',-90]]){
    const{dimension,player,base}=setup();player.getRotation=()=>({x:0,y:rotation});const r=await place(player,base,'keyboard_mouse_set');assert.equal(r.direction,direction);assert.equal(entityFor(dimension,r).getProperty('mcpe_food:display_facing'),facingFromYaw(yaw));removeDecor(r,false);
  }
});

test('two players placing electronics on the same surface create one owner and charge only the successful player',async()=>{
  const{dimension,player,base}=setup(),other=new FakePlayer(dimension);player.container.setItem(0,new ItemStack('mcpe_food:router'));other.container.setItem(0,new ItemStack('mcpe_food:server_cabinet'));
  interact(player,base);interact(other,base);await tick();assert.equal(saved().length,1);assert.equal(dimension.getEntities().length,1);assert.equal(player.container.count('mcpe_food:router')+other.container.count('mcpe_food:server_cabinet'),1);
  interact(player,base);await tick();assert.equal(saved().length,1);assert.equal(other.container.count('mcpe_food:server_cabinet'),1);
});

test('blocked electronics, deferred hand changes and distant placement never consume inventory',async()=>{
  const{dimension,player,base}=setup();dimension.put('minecraft:stone',{x:0,y:1,z:0});await place(player,base,'macbook_closed');assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:macbook_closed'),1);
  dimension.put('minecraft:air',{x:0,y:1,z:0});interact(player,base);player.container.setItem(0,new ItemStack('mcpe_food:router'));await tick();assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:router'),1);
  player.location={x:100,y:1,z:100};interact(player,base);await tick();assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:router'),1);
});

test('electronic entity spawn failure restores the exact item and removes the persistent owner',async()=>{
  const{dimension,player,base}=setup();dimension.failSpawn=true;await place(player,base,'thinkpad_open');assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:thinkpad_open'),1);assert.equal(base.typeId,'minecraft:stone');dimension.failSpawn=false;
});

test('electronics keep their style and pose across slab height changes, saved records, unloaded chunks and duplicate repair',async()=>{
  const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'macbook_closed');const e=entityFor(dimension,r),index=e.getProperty('mcpe_food:index');
  base.setPermutation({typeId:'minecraft:oak_double_slab',getAllStates:()=>({})});reconcileDecor();assert.equal(e.location.y,1);
  dimension.unloaded=true;reconcileDecor();assert.equal(saved().length,1);assert.equal(dimension.drops.length,0);dimension.unloaded=false;
  e.remove();loadDecorRecords();reconcileDecor();let current=entityFor(dimension,r);assert.equal(current.getProperty('mcpe_food:index'),index);assert.equal(current.location.y,1);assert.equal(saved()[0].definition,'mcpe_food:macbook_closed');
  const duplicate=dimension.spawnEntity(current.typeId,current.location);duplicate.setDynamicProperty('mcpe_food:owner',r.uid);duplicate.setDynamicProperty('mcpe_food:part','base');reconcileDecor();assert.equal(dimension.getEntities().length,1);
  base.setPermutation({typeId:'minecraft:oak_slab',getAllStates:()=>({'minecraft:vertical_half':'bottom'})});reconcileDecor();current=entityFor(dimension,r);assert.equal(current.location.y,.5);assert.equal(current.getProperty('mcpe_food:index'),index);
});

test('electronic props ignore serving and clicking, and repeated destruction returns the exact pose once in survival',async()=>{
  const{dimension,player,base}=setup(),r=await place(player,base,'gaming_laptop_closed'),e=entityFor(dimension,r);
  player.container.setItem(0,new ItemStack('mcpe_food:steak'));await useEntity(player,e);assert.equal(saved()[0].definition,r.definition);assert.equal(player.container.count('mcpe_food:steak'),1);
  player.container.setItem(0);await useEntity(player,e);assert.equal(saved()[0].definition,r.definition);
  state.hitEntity({damagingEntity:player,hitEntity:e});state.hitEntity({damagingEntity:player,hitEntity:e});assert.equal(saved().length,0);assert.equal(dimension.drops.length,1);assert.equal(dimension.drops[0].item.typeId,r.definition);
});

test('creative electronics placement retains held inventory and support removal creates no drops',async()=>{
  const{dimension,player,base}=setup('minecraft:bookshelf');player.mode='Creative';const r=await place(player,base,'ipad_air_magic_keyboard');assert.equal(player.container.count(r.definition),1);
  state.breakBlock({player,block:base,cancel:false});await tick();assert.equal(saved().length,0);assert.equal(dimension.drops.length,0);assert.equal(base.typeId,'minecraft:bookshelf');
});

test('cardinal device-front facing follows player position and remains frozen through movement, support changes and reload',async()=>{
  for(const d of electronics.filter(d=>d.placementFront!==undefined)){
    const{dimension,player,base}=setup('minecraft:oak_slab');player.location={x:3.1,y:1,z:-1.3};player.getRotation=()=>({x:0,y:143});
    const r=await place(player,base,d.key),e=entityFor(dimension,r),normal=screenNormal(r.yaw,d.placementFront),dx=player.location.x-.5,dz=player.location.z-.5;
    const assertFacing=entity=>{
      if(fixedLaptopKeys.has(d.key)){
        assert.equal(entity.getProperty('mcpe_food:display_facing'),facingFromYaw(r.yaw));
        assert.equal(entity.getRotation().y,0);
      }else assert.equal(entity.getProperty('mcpe_food:display_facing'),facingFromYaw(r.yaw));
    };
    assert.equal(Math.abs(r.yaw%90),0);assert.ok((normal.x*dx+normal.z*dz)/Math.hypot(dx,dz)>=Math.SQRT1_2-1e-8);assertFacing(e);
    player.location={x:-3,y:1,z:2};base.setPermutation({typeId:'minecraft:oak_double_slab',getAllStates:()=>({})});reconcileDecor();assertFacing(e);assert.equal(e.location.y,1);
    e.remove();loadDecorRecords();reconcileDecor();assertFacing(entityFor(dimension,r));removeDecor(r,false);
  }
});

test('legacy screen records without yaw keep their stored cardinal direction after upgrade',async()=>{
  const{dimension,player,base}=setup(),r=await place(player,base,'macbook_open');delete r.yaw;r.direction='east';world.setDynamicProperty('mcpe_food:decor:'+r.uid,JSON.stringify(r));loadDecorRecords();reconcileDecor();assert.equal(saved()[0].yaw,undefined);assert.equal(entityFor(dimension,r).getProperty('mcpe_food:display_facing'),facingFromYaw(-90));
});

test('old router and server records keep their direction until replaced',async()=>{
  for(const key of ['router','server_cabinet']){
    const{dimension,player,base}=setup(),r=await place(player,base,key);delete r.yaw;r.direction='east';world.setDynamicProperty('mcpe_food:decor:'+r.uid,JSON.stringify(r));
    loadDecorRecords();reconcileDecor();assert.equal(saved()[0].yaw,undefined);assert.equal(entityFor(dimension,r).getProperty('mcpe_food:display_facing'),facingFromYaw(-90));removeDecor(saved()[0],false);
    system.currentTick+=10;player.location={x:.5,y:1,z:3};const placed=await place(player,base,key);assert.equal(placed.yaw,-180);assert.equal(entityFor(dimension,placed).getProperty('mcpe_food:display_facing'),facingFromYaw(-180));removeDecor(placed,false);
  }
});

test('0.5.1 diagonal device records snap once on load without losing their identity or inventory',async()=>{
  const{dimension,player,base}=setup(),r=await place(player,base,'macbook_open'),e=entityFor(dimension,r);r.yaw=37;world.setDynamicProperty('mcpe_food:decor:'+r.uid,JSON.stringify(r));e.teleport(e.location,{rotation:{x:0,y:37}});e.setDynamicProperty('mcpe_food:yaw',37);
  loadDecorRecords();reconcileDecor();const next=saved()[0];assert.equal(next.uid,r.uid);assert.equal(next.definition,r.definition);assert.equal(next.yaw,0);assert.equal(next.revision,r.revision+1);assert.equal(entityFor(dimension,r).getProperty('mcpe_food:display_facing'),facingFromYaw(0));assert.equal(dimension.drops.length,0);const revision=next.revision;
  loadDecorRecords();reconcileDecor();assert.equal(saved()[0].revision,revision);assert.equal(player.container.count(r.definition),0);
});

test('tableware now places on newly supported interactive/full surfaces without opening their UI',async()=>{
  for(const type of ['minecraft:barrel','minecraft:furnace','minecraft:crafting_table','minecraft:copper_bulb','minecraft:glass','minecraft:stripped_birch_wood']){
    const{player,base}=setup(type);player.container.setItem(0,new ItemStack('mcpe_food:plate'));assert.equal(interact(player,base).cancel,true);await tick();assert.equal(saved().length,1);assert.equal(state.forms.length,0);assert.equal(base.typeId,type);removeDecor(saved()[0],false);
  }
});

test('advertisements accept full transparent and ore walls while plants remain invalid',async()=>{
  for(const type of ['minecraft:glass','minecraft:coal_ore','minecraft:polished_tuff']){
    const{dimension,player}=setup();const base=wall(dimension,2,1);for(let x=0;x<2;x++)dimension.put(type,{x:-x,y:0,z:0});player.container.setItem(0,new ItemStack('mcpe_food:ad_wellington'));state.responses=[{selection:0}];interact(player,dimension.getBlock(base.location),true,'North');await tick();assert.equal(saved().length,1,type);removeDecor(saved()[0],false);
  }
  const{dimension,player}=setup();wall(dimension,2,1);dimension.put('minecraft:short_grass',{x:0,y:0,z:0});player.container.setItem(0,new ItemStack('mcpe_food:ad_wellington'));state.responses=[{selection:0}];interact(player,dimension.getBlock({x:0,y:0,z:0}),true,'North');await tick();assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:ad_wellington'),1);
});

test('all six refrigerator items place their complete one/two-block columns and both break points drop only one',async()=>{
  for(const fridge of refrigerators)for(const part of new Set([0,fridge.height-1])){
    const{dimension,player,base}=setup(),r=await place(player,base,fridge.key);assert.equal(r.kind,'appliance');assert.equal(player.container.count(r.definition),0);
    for(let i=0;i<fridge.height;i++)assert.equal(dimension.getBlock({x:0,y:1+i,z:0}).typeId,r.definition+(i?'_upper':''));
    const target=dimension.getBlock({x:0,y:1+part,z:0});state.breakBlock({player,block:target,cancel:false});state.breakBlock({player,block:target,cancel:false});await tick();assert.equal(saved().length,0);assert.equal(dimension.drops.length,1);assert.equal(dimension.drops[0].item.typeId,r.definition);assert.equal(target.typeId,'minecraft:air');
  }
});

test('refrigerator placement rejects blocked upper space, lower slabs and competing players without charging losers',async()=>{
  let{dimension,player,base}=setup();dimension.put('minecraft:stone',{x:0,y:2,z:0});await place(player,base,'fridge_double_white');assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:fridge_double_white'),1);assert.equal(dimension.getBlock({x:0,y:1,z:0}).typeId,'minecraft:air');
  ({dimension,player,base}=setup('minecraft:oak_slab'));await place(player,base,'fridge_single_black');assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:fridge_single_black'),1);
  ({dimension,player,base}=setup());const other=new FakePlayer(dimension);player.container.setItem(0,new ItemStack('mcpe_food:fridge_double_white'));other.container.setItem(0,new ItemStack('mcpe_food:fridge_single_black'));interact(player,base);interact(other,base);await tick();assert.equal(saved().length,1);assert.equal(other.container.count('mcpe_food:fridge_single_black'),1);
});

test('refrigerator block-write and inventory-write failures restore inventory, both cells and owner records',async()=>{
  for(const fault of ['upper','inventory']){
    const{dimension,player,base}=setup(),upper=dimension.getBlock({x:0,y:2,z:0}),write=upper.setPermutation.bind(upper);let fail=true;
    if(fault==='upper')upper.setPermutation=p=>{if(fail){fail=false;throw new Error('simulated upper part failure');}write(p);};else player.container.failOnce=true;
    // Set held inventory before enabling the inventory fault.
    if(fault==='inventory')player.container.failOnce=false;player.container.setItem(0,new ItemStack('mcpe_food:fridge_double_rose_gold'));if(fault==='inventory')player.container.failOnce=true;
    interact(player,base);await tick();assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:fridge_double_rose_gold'),1);assert.equal(upper.typeId,'minecraft:air');assert.equal(dimension.getBlock({x:0,y:1,z:0}).typeId,'minecraft:air');
  }
});

test('fridge top supports tea/tableware and creative/survival destruction propagates its drop mode',async()=>{
  for(const creative of [true,false]){
    const{dimension,player,base}=setup(),fridge=await place(player,base,'fridge_double_black'),top=dimension.getBlock({x:0,y:2,z:0});
    player.container.setItem(0,new ItemStack('mcpe_food:gongfu_tea_tray'));interact(player,top);await tick();assert.equal(saved().length,2);player.mode=creative?'Creative':'Survival';
    state.breakBlock({player,block:dimension.getBlock({x:0,y:1,z:0}),cancel:false});await tick();assert.equal(saved().length,0);assert.equal(dimension.getEntities().length,0);assert.equal(dimension.drops.length,creative?0:2);if(!creative)assert.deepEqual(dimension.drops.map(d=>d.item.typeId).sort(),[fridge.definition,'mcpe_food:gongfu_tea_tray'].sort());
  }
});

test('missing fridge parts clean once while unloaded cells and saved instances remain untouched',async()=>{
  const{dimension,player,base}=setup(),r=await place(player,base,'fridge_double_white');dimension.unloaded=true;reconcileDecor();assert.equal(saved().length,1);assert.equal(dimension.drops.length,0);dimension.unloaded=false;loadDecorRecords();reconcileDecor();assert.equal(saved()[0].uid,r.uid);
  dimension.put('minecraft:air',{x:0,y:2,z:0});reconcileDecor();reconcileDecor();assert.equal(saved().length,0);assert.equal(dimension.getBlock({x:0,y:1,z:0}).typeId,'minecraft:air');assert.equal(dimension.drops.length,1);
});

test('orphan helper cleanup does not invent items; command-created fridge bases establish one owner',()=>{
  const{dimension}=setup();const helper=dimension.put('mcpe_food:fridge_double_white_upper',{x:2,y:1,z:0});applianceTick(helper);assert.equal(helper.typeId,'minecraft:air');assert.equal(dimension.drops.length,0);
  const base=dimension.put('mcpe_food:fridge_double_white',{x:0,y:1,z:0});applianceTick(base);applianceTick(base);assert.equal(saved().length,1);assert.equal(dimension.getBlock({x:0,y:2,z:0}).typeId,'mcpe_food:fridge_double_white_upper');
});

test('Tieguanyin serves and returns through both cups, while the tea tray stays a static display',async()=>{
  for(const vessel of ['glass','mug']){
    const{dimension,player,base}=setup(),r=await place(player,base,vessel),e=entityFor(dimension,r);player.container.setItem(0,new ItemStack('mcpe_food:tieguanyin'));await useEntity(player,e);assert.ok(saved()[0].definition.includes('tieguanyin'));system.currentTick+=10;await useEntity(player,e);assert.equal(saved()[0].definition,'mcpe_food:'+vessel);assert.equal(player.container.count('mcpe_food:tieguanyin'),1);removeDecor(saved()[0],false);
  }
  const{dimension,player,base}=setup(),r=await place(player,base,'gongfu_tea_tray');player.container.setItem(0,new ItemStack('mcpe_food:tieguanyin'));await useEntity(player,entityFor(dimension,r));assert.equal(saved()[0].definition,r.definition);assert.equal(player.container.count('mcpe_food:tieguanyin'),1);
});

test('a refrigerator cannot displace an existing advertisement in its occupied column',async()=>{
  const{dimension,player,base}=setup(),wall=dimension.put('minecraft:glass',{x:0,y:1,z:-1});player.container.setItem(0,new ItemStack('mcpe_food:ad_lamb'));state.responses=[{selection:0}];interact(player,wall,true,'South');await tick();assert.equal(saved().length,1);
  await place(player,base,'fridge_double_white');assert.equal(saved().length,1);assert.equal(saved()[0].kind,'ad');assert.equal(player.container.count('mcpe_food:fridge_double_white'),1);assert.equal(dimension.getBlock({x:0,y:1,z:0}).typeId,'minecraft:air');
});

test('failed refrigerator removal restores both blocks and removes transient item drops before a safe retry',async()=>{
  const{dimension,player,base}=setup(),r=await place(player,base,'fridge_double_black'),upper=dimension.getBlock({x:0,y:2,z:0}),write=upper.setPermutation.bind(upper);let fail=true;
  upper.setPermutation=p=>{if(fail){fail=false;throw new Error('simulated clear failure');}write(p);};assert.throws(()=>removeDecor(r,true),/simulated clear failure/);
  assert.equal(saved().length,1);assert.equal(dimension.getBlock({x:0,y:1,z:0}).typeId,r.definition);assert.equal(upper.typeId,r.definition+'_upper');assert.equal(dimension.drops.filter(d=>d.entity.isValid).length,0);
  removeDecor(r,true);assert.equal(saved().length,0);assert.equal(dimension.drops.filter(d=>d.entity.isValid).length,1);
});

test('table sign persists 01/08/99, rejects 00, cancels safely and collects a generic sign',async()=>{
 for(const n of [1,8,99]){const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,'table_number_sign'),e=entityFor(dimension,r);player.container.setItem(0,undefined);state.responses=[{selection:0},{formValues:[Math.floor(n/10),n%10]}];await useEntity(player,e);assert.equal(saved()[0].tableNumber,n);loadDecorRecords();reconcileDecor();assert.equal(saved()[0].tableNumber,n);assert.ok(e.getProperty('mcpe_food:index')>=368);removeDecor(saved()[0],false);}
 const{dimension,player,base}=setup(),r=await place(player,base,'table_number_sign'),e=entityFor(dimension,r);player.container.setItem(0,undefined);
 for(const responses of [[{selection:0},{formValues:[0,0]}],[{canceled:true}],[{selection:0},{canceled:true}]]){system.currentTick+=10;state.responses=responses;await useEntity(player,e);assert.equal(saved()[0].tableNumber,undefined);assert.equal(saved()[0].revision,0);}
 system.currentTick+=10;await useEntity(player,e,1);assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:table_number_sign'),1);
 await place(player,base,'table_number_sign');assert.equal(saved()[0].tableNumber,undefined);
});

test('number change rejects a stale multiplayer menu; a full inventory cannot collect the sign',async()=>{
 const{dimension,player,base}=setup(),r=await place(player,base,'table_number_sign'),e=entityFor(dimension,r),other=new FakePlayer(dimension);other.id='other';player.container.setItem(0,undefined);
 state.responses=[{selection:0},{selection:0},{formValues:[1,2]},{formValues:[9,9]}];state.entityInteract({player,target:e,cancel:false});state.entityInteract({player:other,target:e,cancel:false});await tick();assert.equal(saved()[0].revision,1);assert.ok([12,99].includes(saved()[0].tableNumber));
 for(let i=0;i<player.container.size;i++)player.container.setItem(i,new ItemStack('minecraft:stone',64));player.container.setItem(0,undefined);
 // Modal is opened empty handed, then the inventory fills before confirmation.
 const previous=state.responses;state.responses=[{selection:1}];system.currentTick+=10;state.entityInteract({player,target:e,cancel:false});flush();player.container.setItem(0,new ItemStack('minecraft:stone',64));await tick();assert.equal(saved().length,1);assert.equal(player.container.count('mcpe_food:table_number_sign'),0);
});

test('all service props use support occupancy, obstruction, height changes and one-time drops',async()=>{
 const{restaurantItems}=await import('../.build/restaurant-catalog.js');for(const d of restaurantItems){const{dimension,player,base}=setup('minecraft:oak_slab'),r=await place(player,base,d.key);const e=entityFor(dimension,r);assert.equal(e.location.y,.5);await place(player,base,d.key);assert.equal(saved().length,1);assert.equal(player.container.count('mcpe_food:'+d.key),1);base.setPermutation({typeId:'minecraft:oak_double_slab',getAllStates:()=>({})});reconcileDecor();assert.equal(e.location.y,1);base.setPermutation({typeId:'minecraft:air',getAllStates:()=>({})});reconcileDecor();reconcileDecor();assert.equal(dimension.drops.length,1);assert.equal(dimension.drops[0].item.typeId,'mcpe_food:'+d.key);}
});

test('0.6.0 props keep four-way placement, blocking, concurrent occupancy and persisted support heights',async()=>{
 const{newProps}=await import('../.build/lifestyle-catalog.js');for(const d of newProps){const{dimension,player,base}=setup('minecraft:oak_slab'),other=new FakePlayer(dimension);other.id='other';
 player.container.setItem(0,new ItemStack('mcpe_food:'+d.key));other.container.setItem(0,new ItemStack('mcpe_food:'+d.key));interact(player,base);interact(other,base);await tick();assert.equal(saved().length,1);assert.equal(player.container.count('mcpe_food:'+d.key)+other.container.count('mcpe_food:'+d.key),1);
 const r=saved()[0],e=entityFor(dimension,r);assert.equal(e.location.y,.5);loadDecorRecords();reconcileDecor();assert.equal(saved()[0].definition,r.definition);assert.equal(saved()[0].yaw,r.yaw);
 base.setPermutation({typeId:'minecraft:oak_double_slab',getAllStates:()=>({})});reconcileDecor();assert.equal(e.location.y,1);removeDecor(saved()[0],false);
 dimension.put('minecraft:stone',{x:0,y:1,z:0});player.container.setItem(0,new ItemStack('mcpe_food:'+d.key));interact(player,base);await tick();assert.equal(saved().length,0);assert.equal(player.container.count('mcpe_food:'+d.key),1);
 }
});


test('existing surface records gain correctly oriented cabinet collision and clear it on removal',async()=>{
  const {dimension,player,base}=setup();player.location={x:3.5,y:1,z:.5};
  const record=await place(player,base,'atm_terminal');
  assert.equal(record.kind,'surface');
  const part=level=>dimension.getBlock({x:0,y:1+level,z:0});
  assert.equal(part(0).typeId,'mcpe_food:atm_terminal_body_full_0');
  assert.equal(part(1).typeId,'mcpe_food:atm_terminal_body_full_1');
  const facing=entityFor(dimension,record).getProperty('mcpe_food:display_facing');
  assert.equal(part(0).permutation.getState('minecraft:cardinal_direction'),['','north','east','south','west'][facing]);

  part(0).setPermutation({typeId:'minecraft:air',getAllStates:()=>({})});
  part(1).setPermutation({typeId:'minecraft:air',getAllStates:()=>({})});
  loadDecorRecords();await tick();reconcileDecor();
  assert.deepEqual(saved()[0],record);
  assert.equal(part(1).typeId,'mcpe_food:atm_terminal_body_full_1');

  const breaking={player,block:part(1),cancel:false};
  state.breakBlock(breaking);await tick();
  assert.equal(breaking.cancel,true);
  assert.equal(saved().length,0);
  assert.equal(part(0).typeId,'minecraft:air');
  assert.equal(part(1).typeId,'minecraft:air');
  assert.equal(dimension.drops.filter(e=>e.item.typeId==='mcpe_food:atm_terminal').length,1);
});

test('half-block support clips helper height',async()=>{
  const {dimension,player,base}=setup('minecraft:oak_slab',{'minecraft:vertical_half':'bottom'});
  const washer=await place(player,base,'front_load_washer');
  assert.equal(dimension.getBlock({x:0,y:1,z:0}).typeId,'mcpe_food:front_load_washer_body_half_0');
  assert.equal(entityFor(dimension,washer).location.y,.5);
});

test('all seven feedback items gain collision on placement and after old-record reload',async()=>{
  const items=[
    'laboratory_incubator','laboratory_cloud_storage_array','open_reel_tape_recorder',
    'road_safety_barrier','riot_shield_display','ai_inference_workstation','field_news_camera',
  ];
  for(const key of items)for(const [x,z] of [[3,0],[0,3],[-3,0],[0,-3]]){
    const {dimension,player,base}=setup();
    player.location={x:x+.5,y:1,z:z+.5};
    const record=await place(player,base,key);
    const lower=dimension.getBlock({x:0,y:1,z:0});
    assert.equal(lower.typeId,'mcpe_food:'+key+'_body_full_0');
    const facing=entityFor(dimension,record).getProperty('mcpe_food:display_facing');
    assert.equal(lower.permutation.getState('minecraft:cardinal_direction'),['','north','east','south','west'][facing]);
    lower.setPermutation({typeId:'minecraft:air',getAllStates:()=>({})});
    loadDecorRecords();await tick();reconcileDecor();
    assert.deepEqual(saved()[0],record);
    assert.equal(lower.typeId,'mcpe_food:'+key+'_body_full_0');
    removeDecor(record,false);
    assert.equal(lower.typeId,'minecraft:air');
  }
});


test('trade props place natively in every direction and recover their backing and supports',async()=>{
  const {tradeProps}=await import('../.build/patch-110-catalog.js');
  const {nativeRight,patch090Cells}=await import('../.build/patch-090-grid.js');
  const normals={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
  for(const d of [...tradeProps,...cityProps])for(const [direction,[x,z]] of Object.entries(normals)){
    const {dimension,player,base}=setup();
    player.mode='Creative';player.isSneaking=d.group==='publications'||d.key==='smart_board'||d.key==='chalk_board';player.location={x:.5+x*3,y:1,z:.5+z*3};
    const right=nativeRight(direction);
    for(let level=0;level<(d.wallOnly?d.height:1);level++)for(let i=0;i<d.size[0];i++){
      dimension.put('minecraft:stone',{x:right.x*i,y:level,z:right.z*i});
    }
    player.container.setItem(0,new ItemStack('mcpe_food:'+d.key));
    interact(player,base,true,d.wallOnly?direction:'Up');
    await tick();
    const record=saved()[0];assert.equal(record?.definition,'mcpe_food:'+d.key,d.key+direction);
    assert.equal(record.direction,direction);
    const cells=patch090Cells(d,d.wallOnly?{x,y:-1,z}:base.location,direction);
    for(const [i,cell] of cells.entries()){
      const block=dimension.getBlock(cell);
      assert.equal(block.typeId,'mcpe_food:'+d.key+'_part_'+i);
      assert.equal(block.permutation.getState('minecraft:cardinal_direction'),direction);
    }
    const displayCount=d.mount==='top'||cityDisplayKeys.has(d.key)?1:0;
    assert.equal(dimension.getEntities().length,displayCount);
    loadDecorRecords();await tick();reconcileDecor();
    assert.equal(dimension.getEntities().length,displayCount);
    assert.deepEqual(saved(),[record]);
    if(d.wallOnly){
      const last=cells.at(-1);
      const backing=dimension.getBlock({x:last.x-x,y:last.y,z:last.z-z});
      const breaking={player,block:backing,cancel:false};
      state.breakBlock(breaking);await tick();
      assert.equal(breaking.cancel,false);
    }else removeDecor(record,false);
    assert.ok(cells.every(cell=>dimension.getBlock(cell).isAir));
    assert.equal(saved().length,0);
  }
});

test('all six trade surfaces accept small objects and release them once when the stand is removed',async()=>{
  const {tradeProps}=await import('../.build/patch-110-catalog.js');
  for(const d of tradeProps.filter(d=>d.mount==='top')){
    const {dimension,player,base}=setup();
    player.mode='Creative';player.location={x:.5,y:1,z:3.5};
    dimension.put('minecraft:stone',{x:1,y:0,z:0});
    const table=await place(player,base,d.key);
    assert.equal(table?.definition,'mcpe_food:'+d.key);
    const display=entityFor(dimension,table,'whole');
    assert.ok(display,d.key+' complete display');
    assert.deepEqual(display.location,{x:d.size[0]/2,y:1,z:.5});
    display.remove();
    loadDecorRecords();reconcileDecor();
    assert.ok(entityFor(dimension,table,'whole'),d.key+' restored display');
    assert.equal(dimension.getEntities().length,1,d.key+' one display per table');
    const top=dimension.getBlock({x:d.size[0]-1,y:1,z:0});
    const key=d.group==='laundry_shop'?'laundry_iron':d.group==='repair_shop'?'repair_scanner':'ceramic_plate';
    const accessory=d.group==='fire_rescue'?'glass':key;
    await place(player,top,accessory);
    const child=saved().find(r=>r.definition==='mcpe_food:'+accessory);
    assert.ok(child,d.key+' child placement');
    assert.deepEqual(child.support,top.location);
    removeDecor(table,false);
    reconcileDecor();await tick();
    assert.equal(saved().length,0,d.key);
    assert.equal(entityFor(dimension,table,'whole'),undefined,d.key+' removed display');
    assert.equal(dimension.drops.filter(e=>e.item.typeId===child.definition).length,1,d.key);
  }
});

test('mixed steamers stay in one cell, reject stale clicks and peel the correct tier',async()=>{
 const {dimension,player,base}=setup();player.mode='Creative';
 await place(player,base,'bao_basket');
 const b=dimension.getBlock({x:0,y:1,z:0});
 const tier=()=>b.permutation.getState('mcpe_food:tiers')??0;
 for(const [key,value] of [['jiaozi_basket',1],['bao_basket',4],['jiaozi_basket',5],['bao_basket',5]]){
  player.container.setItem(0,new ItemStack('mcpe_food:'+key));
  interact(player,b);interact(player,b);await tick();
  assert.equal(tier(),value);
 }
 assert.equal(saved().length,1);assert.equal(saved()[0].slots.length,3);
 assert.equal(dimension.getEntities().length,0);
 loadDecorRecords();await tick();reconcileDecor();assert.equal(tier(),5);
 player.mode='Survival';
 for(const [key,value] of [['jiaozi_basket',4],['bao_basket',1],['jiaozi_basket',0],['bao_basket',0]]){
  system.currentTick+=30;player.container.setItem(0,undefined);
  state.responses.push({selection:0});interact(player,b);await tick();
  assert.equal(player.container.count('mcpe_food:'+key),1);assert.equal(tier(),value);
 }
 assert.ok(b.isAir);assert.equal(saved().length,0);
});

test('rack bays align from either top cell and join on the side, upper bay follows its own support',async()=>{
 const {dimension,player,base}=setup();player.mode='Creative';player.location={x:.5,y:1,z:-2};
 for(let x=-3;x<=0;x++)dimension.put('minecraft:stone',{x,y:0,z:0});
 const lower=await place(player,base,'market_rack');
 const end=dimension.getBlock({x:-1,y:2,z:0});
 player.container.setItem(0,new ItemStack('mcpe_food:snack_rack'));
 interact(player,end,true,'West');await tick();
 assert.equal(saved().length,2);
 interact(player,end);await tick();
 assert.equal(saved().length,3);
 const upper=saved().find(q=>q.rackParent===lower.uid);
 assert.deepEqual(upper.support,{x:0,y:2,z:0});
 assert.equal(upper.direction,lower.direction);
 loadDecorRecords();await tick();reconcileDecor();
 assert.equal(dimension.getEntities().length,3);
 removeDecor(lower,false);reconcileDecor();reconcileDecor();
 assert.equal(saved().length,1);assert.equal(saved()[0].support.x,-2);
 assert.ok(dimension.getBlock({x:0,y:3,z:0}).isAir);
});

const {openManuscript,edition,links,pages}=await import('../.build/manuscripts.js');
async function manuscript(p,...answers){
 state.responses.push(...answers.map(a=>Array.isArray(a)?{formValues:a}:{selection:a}));
 await openManuscript(p,p.container.getItem(p.selectedSlotIndex));
}
test('signed legislation keeps old copies, checks identity and rejects concurrent revisions',async()=>{
 const {player:p,dimension}=setup();p.mode='Creative';
 p.container.setItem(0,new ItemStack('mcpe_food:legislation'));
 await manuscript(p,0,['条例','市议会','市政府'],1,['初版正文'],4,0);
 const ref=edition(p.container.getItem(0));
 assert.match(ref,/:1$/);
 await manuscript(p,1);
 const admin=new FakePlayer(dimension);admin.mode='Creative';admin.container.setItem(0,p.container.getItem(1));
 await manuscript(admin);
 assert.deepEqual(state.forms.at(-1).buttons,['阅读','制作副本']);
 admin.tags.add('fc_editor_admin');admin.name='Editor';
 await manuscript(admin,2);await manuscript(p,2);
 admin.selectedSlotIndex=1;p.selectedSlotIndex=2;
 const revision=[0,['条例','市议会','市政府','修正第一条'],1,['新版正文'],4,0];
 await manuscript(admin,...revision);await manuscript(p,...revision);
 assert.match(p.actions.at(-1),/已有新版/);
 assert.match(edition(p.container.getItem(2)),/^draft:/);
 assert.equal(edition(p.container.getItem(1)),ref);
 p.selectedSlotIndex=1;
 await manuscript(p,0,0,0);
 const views=state.forms.filter(f=>f.body?.includes('正文'));
 assert.match(views.at(-2).body,/初版正文/);assert.match(views.at(-1).body,/Tester.*\n.*Editor\n修正第一条[\s\S]+新版正文/);
 assert.equal(edition(p.container.getItem(1)),ref);
});
test('book and newspaper preserve text and edition through placement and collection',async()=>{
 for(const key of ['editable_book','newspaper']){
  const {player:p,base,dimension}=setup();p.mode='Creative';
  p.container.setItem(0,new ItemStack('mcpe_food:'+key));
  await manuscript(p,0,['头条','名字','日期'],1,['甲\\n\\n乙'],2,1,['追加'],4,0);
  const ref=edition(p.container.getItem(0));assert.match(ref,/:1$/);
  p.isSneaking=true;interact(p,base);await tick();
  assert.equal(saved()[0]?.manuscript,ref);assert.equal(p.container.getItem(0),undefined);
  p.isSneaking=false;system.currentTick+=10;
  const block=dimension.getBlock({x:0,y:1,z:0});
  state.responses.push({selection:0});interact(p,block);await tick();
  assert.match(state.forms.at(-1).body,/甲\n\n乙追加/);
  system.currentTick+=10;state.responses.push({selection:1});interact(p,block);await tick();
  assert.equal(saved().length,0);assert.equal(edition(p.container.getItem(0)),ref);
 }
});
test('publication links and continuous text preserve Unicode and paragraphs',()=>{
 assert.deepEqual(links('见 https://a.example/x?q=1。https://a.example/x?q=1，http://b.example/。'),['https://a.example/x?q=1','http://b.example/']);
 assert.deepEqual(pages('甲😀\n乙',2),['甲😀','\n乙']);
});

test('writing desk accepts real Enter, blank lines and long pasted text for all publications',async()=>{
 for(const key of ['editable_book','legislation','newspaper']){
  const {player:p}=setup();p.mode='Creative';
  p.container.setItem(0,new ItemStack('mcpe_food:'+key));
  const text='第一段\r\n\r\n第二段\n'+'正文内容'.repeat(45)+'\n末尾';
  await manuscript(p,1,[text],3);
  const ref=edition(p.container.getItem(0));
  const stored=()=>JSON.parse(state.properties.get('mcpe_food:press:'+ref)).text;
  assert.equal(stored(),text.replaceAll('\r\n','\n'));
  assert.ok(state.forms.some(f=>f.title==='编辑正文'&&f.submit==='保存草稿'));
  await manuscript(p,1);
  assert.equal(stored(),text.replaceAll('\r\n','\n'));
 }
});

test('1.2.5 shelving checks width, height, support loss and persistence',async()=>{
 for(const [bottom,top,h,w] of [['store_island_shelving','kitchen_rack',1,2],['store_wall_shelving','wash_rack',2,2],['wash_rack','store_island_shelving',2,2],['kitchen_rack','snack_rack',2,2],['bookshop_bookcase','bookshop_bookcase',2,1]]){
  const {dimension:d,player:p,base}=setup();p.mode='Creative';p.location={x:.5,y:1,z:-2};
  for(let x=-3;x<=0;x++)d.put('minecraft:stone',{x,y:0,z:0});
  const low=await place(p,base,bottom),end=d.getBlock({x:1-w,y:h,z:0});
  p.container.setItem(0,new ItemStack('mcpe_food:'+(w===1?'market_rack':'bookshop_bookcase')));
  interact(p,end);await tick();assert.equal(saved().length,1,bottom);
  p.container.setItem(0,new ItemStack('mcpe_food:'+top));
  interact(p,end,true,'West');await tick();assert.ok(saved().some(r=>r.support.x===-w),bottom);
  interact(p,end);await tick();assert.equal(saved().find(r=>r.rackParent===low.uid)?.support.y,h,bottom);
  loadDecorRecords();await tick();reconcileDecor();assert.equal(saved().length,3,bottom);
  removeDecor(low,false);reconcileDecor();reconcileDecor();assert.equal(saved().length,1,bottom);removeDecor(saved()[0],false);
 }
});
test('1.2.5 all four phones retain the selected face on reload',async()=>{
 for(const d of cityProps.filter(d=>d.key.startsWith('phone_')))for(const up of [false,true]){
  const {dimension,player,base}=setup();player.mode='Creative';player.isSneaking=up;
  await place(player,base,d.key);loadDecorRecords();await tick();reconcileDecor();
  assert.equal(dimension.getBlock({x:0,y:1,z:0}).permutation.getState('mcpe_food:screen_up'),up);removeDecor(saved()[0],false);
 }
});

test('1.2.5 all 36 paired shelf styles support the full upper footprint in all four directions',async()=>{
 const {nativeRight}=await import('../.build/patch-090-grid.js');
 const racks=['store_island_shelving','store_wall_shelving','market_rack','snack_rack','wash_rack','kitchen_rack'];
 for(const dir of ['north','south','east','west'])for(const bottom of racks)for(const top of racks){
  const {dimension:d,player:p,base}=setup();p.mode='Creative';
  const v=nativeRight(dir);p.location={x:.5-2*v.z,y:1,z:.5+2*v.x};
  d.put('minecraft:stone',{x:v.x,y:0,z:v.z});
  const lower=await place(p,base,bottom);
  assert.equal(lower?.direction,dir);
  p.container.setItem(0,new ItemStack('mcpe_food:'+top));
  const y=bottom==='store_island_shelving'?1:2;
  interact(p,d.getBlock({x:v.x,y,z:v.z}));await tick();
  assert.equal(saved().find(r=>r.rackParent===lower.uid)?.definition,'mcpe_food:'+top,dir+bottom+top);
  for(const r of saved().reverse())removeDecor(r,false);
 }
});
