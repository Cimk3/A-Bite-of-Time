import {screenRegion} from './patch-120-art.mjs';
import {districtKeys,deskLampKey} from '../.build/patch-100-catalog.js';
import {refreshed096Keys} from '../.build/patch-096-catalog.js';
import {screen096Keys} from './patch-096-art.mjs';
import {patch095Keys} from '../.build/patch-095-catalog.js';
import {patch097PropKeys} from '../.build/patch-097-catalog.js';
import {postOfficeKeys} from '../.build/patch-099-catalog.js';
import {patch090Props,patch090Walls} from '../.build/patch-090-catalog.js';
import {patch082ById} from "../.build/patch-082-catalog.js";
import {patch085ById,patch085ScreenIds} from '../.build/patch-085-catalog.js';
import {patch080Screens} from '../.build/patch-080-catalog.js';
import {patch074Screens} from '../.build/patch-074-catalog.js';
import {patch073Screens} from '../.build/patch-073-catalog.js';
import {patch072Screens} from '../.build/patch-072-catalog.js';
import {scenarioScreens} from '../.build/scenario-catalog.js';
/** Only named electronics may emit, and only inside their screen/LED UV islands. */
import {electronics} from '../.build/electronics-catalog.js';
const devices=new Map(electronics.map(d=>[`device_${d.key}`,d]));
export function emissionIsValid(image,colorKey){
  if(colorKey.startsWith('city120_')){
    const region=screenRegion(colorKey.slice(8));
    return image.width===128&&image.height===128&&image.pixels.every((v,i)=>{
      if(i%4!==1||!v)return true;
      const x=(i>>2)%128,y=i>>9;
      return region&&v<=24&&x>=2&&x<2+region[0]&&y>=34&&y<34+region[1];
    });
  }
  if(/^trade110_(fire_rescue|laundry_shop|repair_shop)$/.test(colorKey)){
    return image.width===128&&image.height===128&&image.pixels.every((value,index)=>{
      if(index%4!==1||value===0)return true;
      const pixel=(index-1)/4,x=pixel%128,y=Math.floor(pixel/128);
      return value<=9&&x>=4&&x<124&&y>=32&&y<72;
    });
  }
  if(colorKey.startsWith('patch100_')){
    const key=colorKey.slice(9);
    return districtKeys.has(key)&&image.width===128&&image.height===128&&image.pixels.every((value,index)=>{
      if(index%4!==1||value===0)return true;
      const pixel=(index-1)/4,x=pixel%128,y=Math.floor(pixel/128);
      return key===deskLampKey&&value<=25&&x>=64&&x<80&&y>=100&&y<116;
    });
  }
  if(colorKey.startsWith('patch099_')){
    const key=colorKey.slice(9),screen=['postal_parcel_scale','postal_parcel_lockers'].includes(key);
    return postOfficeKeys.has(key)&&image.width===128&&image.height===128&&image.pixels.every((v,i)=>{
      if(i%4!==1||v===0)return true;
      const p=(i-1)/4,x=p%128,y=Math.floor(p/128);
      return screen&&v<=11&&x>=50&&x<84&&y>=2&&y<17;
    });
  }
  if(colorKey.startsWith('patch097_'))return patch097PropKeys.has(colorKey.slice(9))&&image.width===128&&image.height===128&&image.pixels.every((v,i)=>{
    if(i%4!==1||v===0)return true;
    const pixel=(i-1)/4,x=pixel%128,y=Math.floor(pixel/128);
    return v<=13&&(x<88&&y<48||x>=84&&x<92&&y>=56&&y<64);
  });
  const refresh=colorKey.match(/^patch(?:072|073|080|090)_(.+)$/)?.[1];
  if(refresh&&refreshed096Keys.has(refresh))return image.width===128&&image.height===128&&image.pixels.every((v,i)=>{
    if(i%4!==1||v===0)return true;
    const pixel=(i-1)/4;
    return screen096Keys.has(refresh)&&v<=14&&pixel%128<96&&Math.floor(pixel/128)<48;
  });
  if(colorKey==='digital_content_cinema_poster_lightbox_2x3')return image.width===128&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v<=12);
  if(colorKey.startsWith('patch095_')){
    const key=colorKey.slice(9);
    return patch095Keys.has(key)&&image.width===128&&image.height===128&&image.pixels.every((v,i)=>{
      if(i%4!==1||v===0)return true;
      const p=(i-1)/4,x=p%128,y=Math.floor(p/128);
      return v<=16&&(key==='studio_monitor_speaker'&&x>=120&&y>=24&&y<32||key==='studio_mixing_console'&&x<16&&y>=76&&y<104||key==='gym_treadmill'&&x<42&&y>=48&&y<71);
    });
  }
  if(colorKey==='patch090_park_lamp')return image.width===128&&image.height===128&&image.pixels.every((v,i)=>{
    if(i%4!==1||v===0)return true;
    const pixel=(i-1)/4,x=pixel%128,y=Math.floor(pixel/128);
    return v<=24&&x>=32&&x<40&&y<8;
  });
  if(colorKey.startsWith('patch090_'))return patch090Props.some(d=>'patch090_'+d.key===colorKey)&&image.width===128&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v===0||v<=24&&((i-1)/4)%128<96&&Math.floor((i-1)/4/128)<48);
  if(patch090Walls.some(d=>colorKey==='digital_content_'+d.brand+'_'+(d.width+'x'+d.height).replaceAll('.','_')))return image.pixels.every((v,i)=>i%4!==1||v<=24);
  if(colorKey.startsWith('patch085_')){
    const prop=patch085ById.get('mcpe_food:'+colorKey.slice(9)),screen=patch085ScreenIds.has('mcpe_food:'+colorKey.slice(9));
    return !!prop&&image.width===128&&image.height===128&&image.pixels.every((v,i)=>{
      if(i%4!==1||v===0)return true;
      const pixel=(i-1)/4,x=pixel%128,y=Math.floor(pixel/128);
        return screen&&v<=24&&((x<96&&y<48)||(prop.key==='icu_six_channel_syringe_pump'&&x<40&&y>=50&&y<58));
    });
  }
  if(colorKey==='digital_content_haodu_hotel_7x5')return image.width===448&&image.height===320&&image.pixels.every((v,i)=>i%4!==1||v<=24);
  if(colorKey.startsWith('patch082_')){
    const prop=patch082ById.get('mcpe_food:'+colorKey.slice(9));
    return !!prop&&image.width===128&&image.height===128&&image.pixels.every((v,i)=>{
      if(i%4!==1||v===0)return true;
      const pixel=(i-1)/4,x=pixel%128,y=Math.floor(pixel/128);
      return prop.lit&&v<=24&&((x<96&&y<48)||(x>=99&&y>=92&&y<96));
    });
  }
  if(colorKey.startsWith('digital_content_'))return ((image.width===256&&[256,192,128].includes(image.height))||(['digital_content_ft_computer_6x5','digital_content_apple_6x5'].includes(colorKey)&&image.width===384&&image.height===320))&&image.pixels.every((v,i)=>i%4!==1||v<=24);
  if(colorKey==='patch080_ceiling_screen')return image.width===256&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v<=24);
  if(colorKey.startsWith('patch080_'))return image.width===128&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v===0||(patch080Screens.has(colorKey.slice(9))&&v<=24&&((i-1)/4)%128<96&&Math.floor((i-1)/4/128)<56));
  if(colorKey.startsWith('patch074_'))return image.width===128&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v===0||(patch074Screens.has(colorKey.slice(9))&&v<=24&&((i-1)/4)%128<96&&Math.floor((i-1)/4/128)<56));
  if(colorKey.startsWith('patch073_'))return image.width===128&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v===0||(patch073Screens.has(colorKey.slice(9))&&v<=24&&((i-1)/4)%128<96&&Math.floor((i-1)/4/128)<56));
  if(colorKey.startsWith('patch072_'))return image.width===128&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v===0||(patch072Screens.has(colorKey.slice(9))&&v<=24&&((i-1)/4)%128<96&&Math.floor((i-1)/4/128)<56));
  if(colorKey.startsWith('patch071_'))return image.width===128&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v===0||(colorKey==='patch071_supermarket_checkout'&&v<=24&&((i-1)/4)%128<96&&Math.floor((i-1)/4/128)<56));
  if(colorKey.startsWith('scenario_'))return image.width===128&&image.height===128&&image.pixels.every((v,i)=>i%4!==1||v===0||(scenarioScreens.has(colorKey.slice(9))&&v<=24&&((i-1)/4)%128<96&&Math.floor((i-1)/4/128)<56));
  const device=devices.get(colorKey),closed=device?.pose==='closed';
  const screen=device&&!closed&&['desktop','all_in_one','laptop','tablet','crt','studio','surface','register','scanner'].includes(device.model);
  for(let i=1;i<image.pixels.length;i+=4){
    const value=image.pixels[i];if(value===0)continue;
    if(!device||closed||image.width!==128||image.height!==128||value>24)return false;
    const pixel=(i-1)/4,x=pixel%128,y=Math.floor(pixel/128);
    const networkLed=device.model==='network'&&x>=96&&y>=100&&y<110;
    const networkScreen=device.model==='network'&&['conference_phone','tower_ups'].includes(device.key)&&x<96&&y<56;
    const serviceLed=['register','scanner','receipt'].includes(device.model)&&x>=96&&y>=48&&y<60;
    const led=[4,9,13].some(role=>x>=96+(role%2)*16&&x<112+(role%2)*16&&y>=64+Math.floor(role/2)*8&&y<72+Math.floor(role/2)*8);
    if(!(screen&&x<96&&y<56)&&!led&&!serviceLed&&!networkLed&&!networkScreen)return false;
  }
  return true;
}
