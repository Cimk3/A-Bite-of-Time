import {servings,dishes} from '../.build/catalog.js';
const glass=k=>k==='wine_glass'||k==='glass';
const revisions125=new Set(['service_bell','glass','wine_glass',...servings.filter(s=>glass(s.vessel.key)).map(s=>s.key)]);
const icon125=new Set([...revisions125,...dishes.filter(d=>glass(d.vessel)).map(d=>d.key)]);
const shelves125=['bookshop_bookcase','store_wall_shelving','store_island_shelving'];
import {refined106Keys} from '../tools/patch-106-art.mjs';
import {refreshed096Keys} from '../.build/patch-096-catalog.js';

import {fixedLaptopKeys} from '../.build/electronics-catalog.js';
const districtRefinements=[...fixedLaptopKeys,'ft_government_desktop','ft_government_all_in_one','ft_government_ultrabook_open','ft_master_open','ft_ideabook_p1_open','ft_b1_open','desktop_computer','dell_laptop_open','dell_laptop_closed','macbook_pro_gpt_open','macbook_air_silver_open','macbook_air_gray_open','microwave_oven','medical_trolley','digital_oscilloscope','asml_lithography'];

export function refresh096Visual(path){
  const name=path.split('/').at(-1);
  if(!/(?:^|\/)(?:models|textures)\//.test(path))return false;
  if(icon125.has(name.replace(/\.png$/,''))||revisions125.has(name.replace(/^surface_/,'').replace(/\.geo\.json$/,'')))return true;
  if(/^(?:ware_glass|ware_wine_glass|service_service_bell)(?:_mer)?\.png$/.test(name))return true;
  for(const key of [...shelves125,...refreshed096Keys,...districtRefinements,...refined106Keys]){
    if(name===key+'.geo.json'||name==='surface_'+key+'.geo.json'||name===key+'.png')return true;
    if(name.startsWith(key+'_part_')&&name.endsWith('.geo.json'))return true;
    if(new RegExp('^(?:patch(?:072|073|074|080|082|090)_|scenario_|device_)'+key+'(?:_mer)?\\.png$').test(name))return true;
  }
  return false;
}
export function refresh096Block(path){
  const name=path.split('/').at(-1);
  return /^(?:packs\/FoodAndTable_BP\/)?blocks\//.test(path)&&[...shelves125,...revisions125,...refreshed096Keys,...refined106Keys,'silver_laptop_open','gaming_laptop_open','thinkpad_open','macbook_open','thinkbook16_plus_open'].some(k=>name===k+'.json'||new RegExp('^'+k+'_part_\\d+\\.json$').test(name));
}

export function expectedSharedOutputChange(path){
  return ['entities/advert_display.json','entities/clothing_display.json','animations/mcpe_food/poster_size.animation.json','functions/mcpe_food/transit_equipment.mcfunction'].includes(path)||path==='pack_icon.png'||/^(?:entity|render_controllers)\/mcpe_food\/(?:surface_display|digital_ad_display|tray_food_display)(?:\.entity|_food|_ware)\.json$/.test(path)||
    /^(?:entities\/(?:surface_display|digital_ad_display|tray_food_display)\.json|item_catalog\/crafting_item_catalog\.json|textures\/(?:item_texture|terrain_texture)\.json|texts\/(?:zh_CN|en_US)\.lang)$/.test(path)||
    /^functions\/mcpe_food\/(?:tasting_new|tasting_all_chinese|electronics|medical_equipment|digital_ad_screens|gym)\.mcfunction$/.test(path)||
    path==='blocks.json';
}
