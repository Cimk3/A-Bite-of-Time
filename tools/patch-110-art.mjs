import {canvas,rect,png} from './art.mjs';

const palettes=[
 [[152,42,43],[197,61,55],[229,220,198],[43,46,50],[101,117,123],[221,166,52],[161,175,181],[37,53,70]],
 [[212,219,214],[162,175,177],[240,237,223],[43,57,63],[100,154,137],[69,112,105],[117,133,137],[92,157,181]],
 [[73,94,114],[146,159,169],[167,124,78],[42,46,52],[204,168,75],[74,109,145],[217,222,220],[93,171,193]],
];
const sides=['north','south','east','west','up','down'];

export function tradeAtlas(theme){
 const color=canvas(128,128,[28,34,42,255]),mer=canvas(128,128,[0,0,187,255]);
 for(const [i,base] of palettes[theme].entries())for(let y=0;y<24;y++)for(let x=0;x<16;x++){
  const grain=((x*11+y*7+i*17)%9)-4;
  rect(color,i*16+x,y,1,1,[...base.map(n=>n+grain),255]);
 }
 for(const i of [1,6])rect(mer,i*16,0,16,24,[95,0,118,255]);
 rect(color,4,32,120,40,[32,48,67,255]);
 const glyphs=[[83,179,154,255],[206,164,73,255],[177,81,76,255]];
 for(let i=0;i<3;i++){
  const y=38+10*i;
  rect(color,9,y,8,6,glyphs[i]);rect(color,22,y+1,34-i*4,2,[169,192,203,255]);
  rect(color,64,y+2,43-i*6,2,[122,151,165,255]);
 }
 rect(mer,4,32,120,40,[0,9,110,255]);
 return {width:128,height:128,pixels:color.data,png:png(128,128,color.data),mer:png(128,128,mer.data)};
}

export function tradeArt(key){
 const cubes=[],solids=[];
 const box=(x,y,z,w,h,d,color,physical=true)=>{
  const uv=Object.fromEntries(sides.map(f=>[f,{uv:[color*16+1,1],uv_size:[14,22],material_instance:'ware'}]));
  const c={origin:[x,y,z],size:[w,h,d],material:'ware',uv};
  cubes.push(c);
  if(physical)solids.push(c);
  return c;
 };
 const detail=(x,y,z,w,h,d,color)=>box(x,y,z,w,h,d,color,false);
 const display=(x,y,z,w,h)=>{
  const c=detail(x,y,z,w,h,.08,3);
  c.faces=['north'];
  c.uv.north={uv:[4,32],uv_size:[120,40],material_instance:'ware'};
 };
 // Stepped square-section rings leave their centre clear for both mesh and collision.
 const ring=(x,y,z,outer,inner,depth,color,physical=true)=>{
  const step=outer/6;
  const rows=Array.from({length:12},(_,i)=>{
   const dy=-outer+i*step,m=dy+step/2;
   return {dy,outerX:Math.sqrt(outer*outer-m*m),innerX:Math.abs(m)<inner?Math.sqrt(inner*inner-m*m):0};
  });
  const strips=(dy,outerX,innerX,height,add)=>{
   if(innerX===0)add(x-outerX,y+dy,z,2*outerX,height,depth);
   else for(const side of [-1,1])add(x+(side<0?-outerX:innerX),y+dy,z,outerX-innerX,height,depth);
  };
  for(const {dy,outerX,innerX} of rows)strips(dy,outerX,innerX,step,(...args)=>detail(...args,color));
  // Intersect three adjacent visible steps per box. Every collider stays
  // inside the rendered ring, with no solid fill in the centre aperture.
  if(physical)for(let i=0;i<rows.length;i+=3){
   const band=rows.slice(i,i+3);
   strips(band[0].dy,Math.min(...band.map(r=>r.outerX)),Math.max(...band.map(r=>r.innerX)),step*3,
    (...args)=>solids.push({origin:args.slice(0,3),size:args.slice(3,6),uv:{}}));
  }
 };
 const desk=(top,base,closed)=>{
  box(-16,14.5,-8,32,1.5,16,top);
  if(!closed){
   for(const x of [-15,12.5])for(const z of [-6.5,4])box(x,0,z,2.5,14.5,2.5,base);
   box(-12.5,10,5.5,25,1.8,1.5,base);
  }else{
   // Front and sides enclose the service wells, leaving their rear accessible.
   box(-15,1,-6.7,30,13.5,2,base);
   for(const x of [-15,-.75,13.5])box(x,1,-4.7,1.5,13.5,11.3,base);
   for(const y of [0,6.65])for(const x of [-13.5,.75])box(x,y,-4.7,12.75,1.35,11.3,base);
   for(const x of [-13.7,1.2])detail(x,10.1,-6.82,12.5,.45,.12,6);
  }
 };
 switch(key){
 case 'fire_hydrant':
  box(-4.6,0,-3.8,9.2,1.4,7.6,0);box(-2.5,1.4,-2.4,5,8.4,4.8,1);
  box(-3.1,9.8,-2.95,6.2,1.25,5.9,0);box(-1.9,11.05,-1.8,3.8,.8,3.6,1);
  box(-5.6,4.6,-1.5,3.1,3.3,3,0);box(2.5,4.6,-1.5,3.1,3.3,3,0);
  for(const x of [-6.1,5.6])detail(x,5,-1.1,.5,2.5,2.2,6);
  detail(-.65,11.85,-.65,1.3,.66,1.3,4);break;
 case 'fire_extinguisher':
  box(-1.8,.35,-1.45,3.6,7.6,2.9,1);box(-1.5,0,-1.15,3,8.4,2.3,0);
  box(-.65,8.35,-.55,1.3,1.15,1.1,4);box(-1.25,9.5,-.6,2.9,.45,1.2,3);
  detail(-1.16,2.5,-1.5,2.32,3.2,.06,2);detail(1.8,2.3,-.65,.4,6.7,.45,3);
  detail(.3,8.65,-.65,1.9,.45,.45,3);break;
 case 'fire_hose_cabinet':
  box(-6.6,1.1,6.6,13.2,13.8,1.4,0);
  for(const x of [-6.6,5.45])box(x,1.1,3.45,1.15,13.8,3.15,1);
  for(const y of [1.1,13.75])box(-5.45,y,3.45,10.9,1.15,3.15,1);
  ring(0,8,5.65,4.55,2.6,.65,2);ring(0,8,5.52,2.6,1.1,.58,6,false);
  detail(4.9,6.1,3.2,.45,3.5,.3,6);break;
 case 'fire_axe_rack':
  for(const x of [-5.8,4.6])box(x,0,6.4,1.2,32,1.6,4);
  for(const y of [4.2,15.1,26.3])box(-4.6,y,6.1,9.2,1.0,1.9,3);
  box(-3.35,5.2,5.4,.83,22.8,.7,5);
  box(-5.1,26.5,4.8,5.2,2.4,1.3,1);
  box(2.25,3.4,5.4,.65,22.6,.75,4);box(1.0,2.3,5.1,3.15,3.2,.75,6);
  for(const x of [-5.53,4.87])for(const y of [2,24.2,29.2])detail(x,y,6.18,.63,.65,.23,6);
  break;
 case 'fire_gear_locker':
  box(-7.4,.8,5.8,14.8,30.7,1.25,0);
  for(const x of [-7.4,6.1])box(x,.8,-6.6,1.3,30.7,12.4,1);
  for(const y of [.8,21.8,30.2])box(-6.1,y,-6.6,12.2,1.3,12.4,0);
  for(const x of [-6.9,5.4])box(x,0,-5.5,1.5,.8,11,3);
  box(-3.4,23.1,-3.4,6.8,.6,6.2,5);box(-2.4,23.7,-2.8,4.8,2.8,4.8,5);
  box(-3.9,5.5,-2.5,7.8,13.1,2.2,3);for(const y of [7.8,11.2])detail(-3.9,y,-2.56,7.8,.6,.07,5);
  for(const y of [3.5,25.1])detail(-6.8,y,7.06,13.6,.7,.35,4);break;
 case 'fire_air_pack':
  box(-2.4,0,-2.9,4.8,.55,5.8,3);box(-1.55,.55,-.2,3.1,4.8,2.55,5);
  box(-1.2,5.35,.02,2.4,.55,2.0,5);box(-.45,5.9,.5,.9,.5,.8,4);
  box(-1.8,.85,-2.32,3.6,3.4,2.1,3);detail(-1.24,1.8,-2.39,2.48,1.62,.07,6);
  for(const y of [1.45,4.1])detail(-1.65,y,.23,3.3,.37,2.25,3);break;
 case 'fire_alarm_button':
  box(-2,5.7,6.42,4,4.2,1.58,0);box(-1.48,6.45,5.91,2.96,2.7,.51,1);
  detail(-.63,7.28,5.72,1.26,.89,.19,2);detail(.78,6.66,5.83,.36,.36,.08,3);break;
 case 'fire_alarm_bell':
  box(-2.66,5.35,6.9,5.32,5.32,1.1,4);ring(0,8,5.62,2.47,.65,1.28,1);
  box(-.68,7.32,5.33,1.36,1.36,1.57,0);detail(-.26,7.74,5.23,.52,.52,.1,6);break;
 case 'fire_dispatch_screen':
  box(-15.4,2,6.45,30.8,12,1.55,3);display(-14.65,2.65,6.36,29.3,10.7);
  for(const x of [-12.6,11.4])detail(x,1.52,7,1.2,.48,1,4);
  break;
 case 'fire_dispatch_desk':desk(2,0,false);break;
 case 'commercial_washer':
 case 'commercial_dryer':{
  const dryer=key==='commercial_dryer';
  box(-7.75,0,-6.5,15.5,15.7,13.45,0);
  ring(0,8,-6.68,4.27,0,.18,3,false);ring(0,8,-7.62,5.25,4.2,.72,dryer?3:1);
  detail(-6.85,13.6,-6.76,6.4,1.32,.26,dryer?6:2);
  detail(1.8,13.49,-6.71,3.7,1.47,.21,3);
  for(let i=0;i<3;i++)detail(2.1+i*.96,14.03,-6.76,.53,.22,.08,dryer?5:4);
  if(dryer){
   detail(-5.6,1.0,-6.79,11.2,1.46,.3,6);
   for(let i=0;i<6;i++)detail(-5.8,7.1+i*.77,6.96,8.1,.28,.18,6);
   ring(4.75,3.5,6.95,1.47,.92,.75,6,false);
  }else{
   for(const x of [-4.45,-1.75]){detail(x,10.9,6.96,1.9,1.7,.33,6);detail(x+.39,11.25,7.29,1.1,1,.45,x< -3?7:4);}
   detail(3.2,2.15,6.96,2.8,2.34,.48,6);
  }
  break;
 }
 case 'detergent_shelf':
  box(-7,.5,4.75,14,30.5,1.15,6);
  for(const x of [-7,5.8])box(x,0,-5.5,1.2,31.5,10.25,1);
  for(const y of [0,8,16,24,30.3])box(-5.8,y,-5.5,11.6,1.2,10.25,2);
  for(const y of [1.2,9.2,17.2,25.2])for(const [i,x] of [-4.92,-1.22,2.48].entries()){
   box(x,y,-3.15,2.5,3.61,2.3,i===1?5:4);
   detail(x+.57,y+3.61,-2.74,1.3,.59,1.45,2);
   detail(x+.3,y+.98,-3.22,1.9,1.17,.07,2);
  }
  for(const y of [3.15,22.2])detail(-6.8,y,5.91,13.6,.8,.41,1);
  break;
 case 'laundry_folding_table':desk(2,6,false);break;
 case 'laundry_pickup_counter':desk(2,0,true);break;
 case 'laundry_iron':
  box(-1.43,0,-2.26,2.86,.43,4.5,6);box(-.88,0,-3.06,1.76,.43,.8,6);box(-.41,0,-3.46,.82,.43,.4,6);
  box(-1.24,.43,-2.04,2.48,.92,4.05,4);
  for(const z of [-1.54,1.28])box(-.47,1.35,z,.94,1.08,.54,5);
  box(-.47,2.43,-1.54,.94,.48,3.36,5);break;
 case 'repair_tool_wall':
  box(-15.7,1.3,6.4,31.4,13.4,1.6,1);
  for(const y of [1.3,13.45])box(-15.7,y,5.25,31.4,1.25,1.15,0);
  for(let i=0;i<15;i++)for(let j=0;j<5;j++)detail(-14+i*1.95,3+j*1.83,6.34,.42,.42,.06,3);
  for(const [i,x] of [-10,-4,2,8].entries()){
   box(x,4.2,5.52,.75,6.3-i*.47,.88,6);
   box(x-.74,9.3-i*.47,5.24,2.05,.92,1.16,6);
   box(x-.74,10.22-i*.47,5.24,.55,.54,1.16,6);
   box(x+.76,10.22-i*.47,5.24,.55,.54,1.16,6);
  }
  break;
 case 'repair_workbench':desk(2,0,false);break;
 case 'repair_parts_cabinet':
  box(-6.9,0,-6.6,13.8,14.45,13.2,0);box(-8,14.45,-8,16,1.55,16,1);
  for(let i=0;i<3;i++){
   detail(-6.3,1+i*4.28,-6.78,12.6,3.83,.18,5);
   detail(-2.58,2.42+i*4.28,-7.3,5.16,.43,.52,6);
   detail(3.8,2.42+i*4.28,-6.85,1.68,.75,.07,6);
  }
  for(const y of [2.01,11.52])detail(-6.4,y,6.61,12.8,.9,.42,1);
  break;
 case 'repair_tire_rack':
  for(const x of [-15.4,13.7])for(const z of [-6.2,4.5])box(x,0,z,1.7,31.4,1.7,1);
  for(const y of [.7,16.1,29.6])for(const z of [-6.15,4.55])box(-13.7,y,z,27.4,1.32,1.58,1);
  for(const y of [2.02,17.42])for(const z of [-3.8,2.48])box(-13.7,y,z,27.4,1.1,1.32,0);
  for(const y of [8.85,24.25])for(const x of [-7.4,7.4])ring(x,y,-3.35,5.73,2.9,6.7,3);
  break;
 case 'repair_floor_jack':
  box(-2.34,.58,-5.55,4.68,1.55,11.1,4);
  for(const x of [-2.72,1.8])for(const z of [-4.9,3.44])box(x,0,z,.92,1.47,1.46,3);
  box(-.75,2.13,-3.14,1.5,.75,2.1,1);box(-1.05,2.88,-3.38,2.1,.62,2.58,6);
  box(-.51,2.13,-.59,1.02,.53,5.92,0);break;
 case 'repair_scanner':
  box(-2.45,0,-2.4,4.9,.85,4.8,3);
  box(-1.85,.85,-1.75,3.7,3.47,2.25,0);
  display(-1.5,1.77,-1.84,3,1.98);
  for(const x of [-1.47,.59])detail(x,1.1,-1.83,.88,.41,.08,4);
  detail(2.38,.42,1.1,1.52,.32,.42,3);box(3.45,0,-.22,1.05,.66,1.61,1);break;
 case 'repair_service_counter':desk(2,0,true);break;
 default:throw Error('Unknown 1.1.0 prop '+key);
 }
 return {cubes,solids};
}
