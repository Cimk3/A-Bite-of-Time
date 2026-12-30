import {smallProp,grips,stock} from './patch-125-art.mjs';
import {canvas,rect,png,text} from './art.mjs';

// Shared material coordinates, individual printed panels. Screen space never overlaps paint.
const colors=('202933 3a4a57 758692 b1c3c9 dbe3de f8f5e9 137771 46b3a6 '+
 '164370 3986bb 95d5db 542f28 915135 c08750 e2ae68 f5cf8b '+
 'b33637 e55236 f58d32 f8cb40 456530 71a844 b0ce56 e8d7aa '+
 '713450 bb6180 fff4d5 d9a55e 243e36 476b64 95b1a2 101923').split(' ').map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)));
const panels={
 phone_x_gray:[42,86],phone_x_silver:[42,86],phone_18_blue:[42,86],phone_18_orange:[42,86],
 flight_board:[120,60],smart_board:[120,42],chalk_board:[120,42],
 self_checkout:[80,64],market_scale:[72,20],media_lectern:[80,48],
 library_kiosk:[80,64],checkin_kiosk:[80,64],public_totem:[52,92],
 drink_chiller:[80,16],chest_freezer:[52,16],
};
export function screenRegion(key){key=key.replace(/_wide$/,'');return key==='chalk_board'?undefined:panels[key]}
function paint(key){
 const c=canvas(128,128,[32,41,51,255]),m=canvas(128,128,[0,0,185,255]);
 const r=(x,y,w,h,i)=>rect(c,x,y,w,h,[...colors[i],255]);
 const t=(s,x,y,i=5,k=1)=>text(c,s,x,y,k,[...colors[i],255]);
 for(const [i,rgb] of colors.entries()){
  const u=i%8*16,v=Math.floor(i/8)*8,wood=i>=11&&i<=15;
  for(let y=0;y<8;y++)for(let x=0;x<16;x++){
   const grain=wood?Math.round(7*Math.sin(y*4+x*.36)+3*Math.cos(x+y)):((x*37+y*23+x*y)%7)-3;
   const metal=i===2||i===3;
   const shade=grain+(y===1?6:y===6?-6:0)+(metal?[0,8,12,4,-3,-7,-9,0][y]:0)
     +(wood&&((x+3*y+i)%17===0)?-13:0);
   rect(c,u+x,v+y,1,1,[...rgb.map(n=>Math.min(255,n+shade)),255]);
  }
  rect(m,u,v,16,8,i===2||i===3?[166,0,91,255]:i===10?[12,0,54,255]:[0,0,wood?203:157,255]);
 }
 // Printed labels and vent relief in the unused part of the atlas.
 r(86,98,40,12,4);for(let x=88;x<112;x+=3)r(x,100,1+x%2,8,0);
 r(115,100,9,3,16);r(115,105,6,2,1);
 for(let y=112;y<128;y+=3){r(86,y,40,1,2);r(86,y+1,40,2,31)}
 for(let i=0;i<8;i++){
  const x=i*16,col=[16,6,18,8,24,20,9,11][i];
  r(x,34,16,30,col);r(x,35,16,1,23);r(x,60,16,2,13);
  for(let j=0;j<5;j++)r(x+2+j*2,41+Math.abs(j-2),4,9-Math.abs(j-2)*2,5);
  r(x+5,44,6,4,i%2?18:19);r(x+3,53,10,1,5);r(x+5,55,6,1,23);
  r(x,66,16,9,5);r(x,66,4,9,17);t(String(2+i),x+7,67,0);
 }
 // Fin grille, fasteners and a diagonal sky reflection.
 for(let y=78;y<126;y++)for(let x=1;x<81;x++){
  const d=Math.hypot(x-25,y-102),a=Math.atan2(y-102,x-25);
  const fan=d>22?4:d<4?2:d%3<1||Math.abs(Math.sin(a*6))*d<.65?3:Math.sin(a*5-d*.18)>0?1:31;
  r(x,y,1,1,x<50?fan:((x+y*.35)%22<4?4:(x+y*.35)%22<6?5:10));
 }
 if(key==='wash_rack'){
  for(let i=0;i<8;i++){
   const x=i*16;
   r(x,34,16,30,[6,9,25,18,8,16,21,7][i]);r(x+1,38,14,17,5);
   r(x+3,40,10,3,i%2?7:9);r(x+3,50,9,1,2);r(x+3,52,6,1,2);
   for(let n=0;n<4;n++)r(x+4+n,47-n,7-n,2,21);
   r(x+2,59,12,1,26);
  }
 }
 if(['editable_book','legislation','newspaper'].includes(key)){
  const book=key==='editable_book',law=key==='legislation';
  const paper=book?28:law?26:4,ink=book?15:law?11:0;
  r(0,32,128,96,paper);
  if(book){
   for(let i=0;i<80;i++)r(3+i*19%65,36+i*29%86,2,1,29);
   for(const pad of [3,6]){
    for(const x of [pad,71-pad])r(x,34+pad,1,90-pad*2,14);
    for(const y of [34+pad,123-pad])r(pad,y,72-pad*2,1,14);
   }
   t('ATLAS',21,49,15);t('VOL 1',22,105,23);
   for(let i=-17;i<=17;i++){
    r(36+i,77-17+Math.abs(i),1,2,15);r(36+i,77+17-Math.abs(i),1,2,15);
    r(36+i,76,1,2,14);r(35,77+i,2,1,14);
   }
   r(33,74,6,6,19);t('N',33,63,5);
  }else{
   r(4,37,64,2,law?16:0);t(law?'ACT':'NEWS',law?18:12,42,ink,2);
   r(4,59,64,1,ink);t(law?'FC  001':'DAILY  08',7,62,ink);
   for(let j=0;j<13;j++)for(let k=0;k<2;k++)
    r(5+k*32,73+j*4,27-(j*7+k)%9,1,j%4===0?ink:2);
   if(law){
    r(40,98,25,23,26);
    for(let x=-10;x<=10;x++)for(let y=-10;y<=10;y++){
     const d=Math.hypot(x,y);
     if(d<10&&(d>8||d<6))r(52+x,109+y,1,1,16);
    }
    t('F',50,106,5);
   }else{
    r(4,72,30,28,9);r(22,75,6,6,19);
    for(let i=0;i<6;i++){const h=6+(i*7)%16;r(4+i*5,100-h,5,h,1);r(5+i*5,102-h,2,2,15)}
   }
  }
  for(let y=35;y<125;y+=3)r(76,y,50,2,y%2?23:5);
  return {width:128,height:128,pixels:c.data,png:png(128,128,c.data),mer:png(128,128,m.data)};
 }
 if(panels[key]){
  const [w,h]=panels[key];r(2,34,w,h,31);
  if(screenRegion(key))rect(m,2,34,w,h,[0,13,78,255]);
  if(key.startsWith('phone_')){
   const accent=key.endsWith('orange')?18:key.endsWith('silver')?7:9;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let d=Math.hypot(x-32,y-49);
    r(2+x,34+y,1,1,d<17?8:d<22?accent:d<24?10:d<29?7:d<32?6:0);
   }
   const pro=key.includes('18');
   r(pro?17:12,pro?36:34,pro?12:22,4,31);t('09:41',8,46,5);
   for(let i=0;i<4;i++){r(7+i*9,105,6,6,[21,9,16,7][i]);r(9+i*9,107,2,2,5)}
   r(15,117,16,1,5);r(36,36,5,2,5);
  }else if(key==='flight_board'){
   r(2,34,w,11,8);t('DEPARTURES',5,36,19);t('GATE',94,36);
   ['0815 PEK  FC218 A1','0830 SHA  FC602 B5','0905 HKG  FC915 A3','0940 CAN  FC361 C2','1015 CTU  FC786 B8'].forEach((s,i)=>{
    const y=46+i*9;r(2,y,w,9,i%2?0:31);t(s,5,y+1,i===0?19:5);r(115,y+2,4,5,i<2?7:18);
   });
  }else if(key.endsWith('_board')){
   const smart=key==='smart_board';r(2,34,w,h,smart?8:28);
   if(smart){r(2,34,w,10,0);t('GEOMETRY    03',6,36,10);for(let i=0;i<5;i++)r(112,46+i*6,6,4,[5,19,7,17,10][i])}
   else for(let i=0;i<120;i++)r(3+i*43%116,35+i*17%38,2,1,29);
   t('A   B   C',8,52,5);t('2   2   2',13,47,19);r(19,55,5,1,5);r(21,53,1,5,5);r(31,54,5,1,5);r(31,57,5,1,5);
   r(65,47,1,22,5);r(65,68,33,1,5);for(let x=0;x<33;x++)r(65+x,47+Math.floor(x*.65),2,1,19);
   r(66,64,4,1,5);r(70,64,1,4,5);t('3  4  5',7,65,10);
  }else if(key==='public_totem'){
   r(2,34,52,36,9);r(33,38,12,12,19);
   for(let i=0;i<52;i++){let h=4+Math.round(Math.abs(Math.sin(i/11))*13);r(i+2,70-h,1,h,6);r(i+2,67,1,3,7)}
   t('COAST',5,38);t('FEST',5,47,19);r(2,71,52,32,4);
   for(const [x,y,a,b] of [[5,74,18,11],[5,88,11,12],[27,74,22,8],[33,85,16,14],[19,92,10,7]])r(x,y,a,b,30);
   r(24,77,2,13,8);r(15,86,11,2,8);r(13,85,4,4,17);
   t('EXIT',7,107,19);t('L2',7,116);r(35,112,12,3,5);for(let j=0;j<6;j++)r(42+j,107+j,2,13-2*j,5);
  }else if(h<=20){
   t(({market_scale:'1.25   8.60',drink_chiller:'FRESH    04 C',chest_freezer:'-18 C'})[key],5,34+Math.floor((h-7)/2),10);
  }else{
   const [label,accent]=({media_lectern:['LESSON 03',9],library_kiosk:['LIBRARY',6],self_checkout:['CHECKOUT',16],checkin_kiosk:['CHECK IN',8]})[key];
   r(2,34,w,h,4);r(2,34,w,13,accent);t(label,6,37);
   for(let i=0;i<3;i++){const y=50+i*9;r(6,y,6,6,[accent,19,7][i]);r(15,y,26-i*5,2,1);r(15,y+3,15,1,2)}
   r(48,50,30,25,accent);t(({media_lectern:'03',library_kiosk:'BK',self_checkout:'08',checkin_kiosk:'A6'})[key],52,55,5,2);
   if(h>50){r(6,81,72,13,accent);t(key==='library_kiosk'?'BORROW':key==='checkin_kiosk'?'BOARDING':'PAY',10,84)}
  }
 }
 return {width:128,height:128,pixels:c.data,png:png(128,128,c.data),mer:png(128,128,m.data)};
}

const uv=(x,y,w,h)=>({uv:[x,y],uv_size:[w,h],material_instance:'ware'});
const vent=uv(87,112,38,15),serial=uv(86,98,40,12);
export function cityArt(key,layers=1,screenUp=false){
 const wide=key.endsWith('_wide');key=key.replace(/_wide$/,'');
 const cubes=[],solids=[];
 function b(x,y,z,w,h,d,i,patch={}){
  const tile=uv(i%8*16+1,Math.floor(i/8)*8+1,14,6);
  const faces=Object.fromEntries(['north','south','east','west','up','down'].map(f=>[f,patch[f]??tile]));
  cubes.push({origin:[x,y,z],size:[w,h,d],material:'ware',uv:faces});
 }
 const hit=(x,y,z,w,h,d)=>solids.push({origin:[x,y,z],size:[w,h,d],uv:{}});
 const screen=(x,y,z,w,h)=>b(x,y,z,w,h,.12,0,{north:uv(2,34,...panels[key])});
 const feet=(x,z,h=1)=>{for(const a of [-x,x])for(const c of [-z,z])b(a-.6,0,c-.6,1.2,h,1.2,0)};
 const service=(x,y,z,w,h)=>{
  b(x,y,z,w,h,.18,2,{south:vent});
  b(x+.2,y+h+.3,z,w*.55,h*.38,.16,4,{south:serial});
  for(const a of [x+.1,x+w-.35])for(const c of [y+.1,y+h-.35])b(a,c,z+.18,.25,.25,.09,3);
 };
 const rail=(x,y,z,w,h,d,i)=>b(x-w/2,y,z-d/2,w,h,d,i);
 // A stepped section follows the arc without rotated geometry or oversized collision.
 function disk(x,y,z,r,h,n,i){
  for(let j=0;j<n;j++){
   const a=r*Math.sqrt(1-((j+.5)*2/n-1)**2);
   b(x-a,y,z-r+2*r*j/n,2*a,h,2*r/n,i);
  }
 }
 if(key.startsWith('phone_')||grips[key]){
  smallProp(key,b,hit,uv,disk);
  if(key.startsWith('phone_')){
   for(const c of cubes){
    if(screenUp){
     c.origin[0]=-c.origin[0]-c.size[0];c.origin[1]=.541-c.origin[1]-c.size[1];
     [c.uv.up,c.uv.down]=[c.uv.down,c.uv.up];
     [c.uv.east,c.uv.west]=[c.uv.west,c.uv.east];
    }else c.origin[1]+=.035;
   }
  }
 }else if(['editable_book','legislation','newspaper'].includes(key)){
  const face={up:uv(1,34,70,90)},edge=uv(77,36,48,85);
  if(key==='editable_book'){
   hit(-3.4,0,-4.45,6.8,1.42,8.9);
   b(-3.42,0,-4.45,6.84,.19,8.9,28);
   b(-3.28,.19,-4.32,6.45,1.05,8.64,23,{north:edge,south:edge,east:edge,west:edge});
   b(-3.42,1.24,-4.45,6.84,.19,8.9,28,face);
   b(3.17,.04,-4.46,.43,1.36,8.92,6);
   for(const z of [-4,-3.56,2.96,3.55])b(3.13,.02,z,.52,1.44,.18,14);
   for(const x of [-3.44,2.6])for(const z of [-4.47,3.88])b(x,1.43,z,.6,.06,.59,14);
   b(-1.78,.45,-5.4,.55,.08,1.14,16);
  }else if(key==='legislation'){
   hit(-3.74,0,-4.99,7.48,.68,9.98);
   b(-3.78,0,-5,7.56,.23,10,12);
   b(-3.42,.23,-4.77,6.99,.39,9.54,23,{north:edge,south:edge,east:edge,west:edge});
   b(-3.49,.62,-4.65,6.98,.1,9.29,26,face);
   b(3.52,.23,-5,.35,.62,10,16);
   for(const z of [-3.7,3.7])b(3.28,.72,z,.57,.22,.32,14);
   b(-2.28,.23,5,2.52,.12,.51,13);
   b(-1.57,.72,4.28,3.14,.34,.47,2);
   for(const x of [-1.31,1.01])b(x,1.06,4.34,.3,.06,.29,3);
  }else{
   hit(-4.1,0,-5.39,8.2,.53,10.78);
   for(let i=0;i<5;i++)b(-4.16+.045*i,.1*i,-5.4+.053*i,8.26,.1,10.7,i%2?3:4,i===4?face:{});
   b(4.24,.09,-5.18,.24,.36,10.5,4);
   for(let j=0;j<4;j++)b(-3.94+j*.15,.5+j*.045,4.9,.15,.045,.69,5);
  }
 }else if(key.endsWith('_rack')){
  const snack=key==='snack_rack',trim=snack?16:key==='wash_rack'?9:key==='kitchen_rack'?13:6;
  hit(-15.75,0,-5.8,31.5,16,12);hit(-15.75,16,-4.55,31.5,16,10.9);
  // Flush end caps and load rails allow both horizontal runs and upper bays.
  for(const x of [-16,15.55]){
   b(x,0,4.62,.45,31.17,2.05,1);
   b(x,.62,-5.95,.45,1.68,10.57,2);
   for(const y of [2.5,8.86,15.22,21.58,30.9]){
    b(x,y-.58,-4.63,.45,.56,9.25,3);
    b(x+.06,y-.49,-4.79,.33,.35,.16,0);
   }
  }
  b(-16,31.17,-4.62,32,.83,11.3,3);
  b(-16,30.85,-4.74,32,.32,11.42,trim);
  for(const x of [-14.9,-5.4,4.1,13.6])b(x,1.2,6.23,1.28,29.65,.3,2);
  for(const y of [4.7,16.7,26.5])b(-15,y,6,30,.56,.23,1);
  feet(14,4);b(-15.4,.7,-5.8,30.8,1.7,12,1);
  b(-15,2,5,30,27,1,4,{south:vent});
  for(const x of [-15.5,14.5]){
   b(x,0,4.8,1,30,1.7,2);b(x,1,-5.9,1,1,10.7,3);
   for(let j=0;j<9;j++)b(x+.22,3+j*2.8,4.65,.56,.6,.15,0);
  }
  b(-15.6,28,4,31.2,2.5,2.6,trim);b(-15.6,30.5,3.9,31.2,.35,2.8,3);
  for(let j=0;j<4;j++){
   const y=2.4+j*6.36,z=-6+j*.55;
   b(-15.55,y,z,31.1,.54,5-z,4);
   b(-15.55,y+.54,z,31.1,.15,.34,3);
   if(snack||key==='market_rack')for(const x of [-9.85,-1.56,6.71])b(x,y+.54,z+.28,.12,.62,4.65-z,3);
   b(-15,y-.38,z-.23,30,.83,.28,trim);
   for(const x of [-14.7,13.9])b(x,y-.83,z+.2,.8,.85,4.8-z,2);
   for(let k=0;k<7;k++){
    const x=-14.3+4.14*k,i=(j*3+Math.floor(k/2))%8;
    b(x+.1,y-.27,z-.31,2,.62,.09,5,{north:uv(i*16,66,16,9)});
    if(key==='wash_rack'||key==='kitchen_rack')stock(key,b,uv,x,y+.54,z+.48,k,j);
    if(!snack)continue;
    const col=[16,6,18,8,24,20,9,11][i],h=4.1+(i%3)*.39;
    for(let row=0;row<2;row++){
     const a=z+.45+row*3.3;
     b(x,y+.54,a,3.57,h,2.55,col,{north:uv(16*i,34,16,30),south:serial});
     b(x-.07,y+.54+h,a+.96,3.71,.33,.48,col);
    }
   }
  }
 }else if(key==='drink_chiller'){
  hit(-7,0,-6.3,14,31,12.7);feet(6,5);
  b(-7.2,.7,-6.4,14.4,3.5,13,0,{north:vent});
  b(-6.4,4,5.35,12.8,23.8,1.25,1);service(-5,6,6.6,10,11);
  for(const x of [-7.2,6.4]){
   b(x,4,-6.4,.8,23.8,13,8);
   const side=x<0?x-.06:x+.8;
   b(side,6,-5.4,.06,19.6,10.84,9);
   for(let j=0;j<3;j++)b(side+(x<0?-.06:.06),8+j*1.1,-4,.06,.41,6.7-j,10);
   b(side+(x<0?-.06:.06),21,-3.8,.06,2.6,7.5,4,{east:serial,west:serial});
  }
  b(-7.2,27.8,-6.4,14.4,3.6,13,8);screen(-6.5,28.3,-6.54,13,2.55);
  for(let j=0;j<4;j++){
   const y=4.2+j*5.8;b(-6.4,y,-5.7,12.8,.38,11,3);
   b(-6.4,y,-5.92,12.8,.38,.22,10);
   for(let k=0;k<5;k++){
    const x=-5.95+k*2.43,i=[16,18,6,9,20][(j+Math.floor(k/3))%5];
    b(x,y+.38,-4.9,1.94,3.74,2,i);
    b(x-.03,y+1.18,-4.94,2,1.92,2.08,5,{north:serial});
    b(x+.39,y+4.12,-4.5,1.16,.7,1.2,i);
    b(x+.28,y+4.82,-4.6,1.38,.33,1.4,3);
   }
  }
  for(const x of [-6.51,6.1])b(x,4,-6.59,.41,23.8,.38,3);
  for(const y of [11,19])b(5.55,y,-7.28,.97,.5,1,3);
  b(5.6,10.84,-7.65,.62,8.88,.38,0);
  for(const y of [6,24])b(-6.9,y,-6.9,.77,1.7,.5,2);
 }else if(key==='chest_freezer'){
  hit(-15,0,-6.6,30,14,13.2);feet(13,5);
  b(-15,.7,-6.6,30,12.3,13.2,4,{east:vent});service(-12,2,6.6,9,4);
  b(-15,1,-6.76,30,1.3,.16,8);b(-14,3,-6.85,7,2.8,.25,1);screen(-13.7,3.4,-6.99,6.4,2);
  b(8,2.8,-6.8,6,4,.2,2,{north:vent});
  for(const x of [-15.12,14.84]){
   for(const y of [1,11.86])b(x,y,-6.64,.28,.72,13.28,2);
   for(const z of [-6.45,5.91])b(x,1.72,z,.28,10.14,.54,3);
  }
  for(const x of [-12.5,12.5])b(x,9.7,6.6,1.42,2.6,.38,2);
  b(-15.4,13,-7,30.8,1,14,8);
  for(const x of [-14.65,.15]){
   b(x,14,-6.46,14.5,.4,12.92,3);
   b(x+.46,14.4,-6,13.58,.14,12,10,{up:uv(51,79,29,46)});
   b(x+4,14.54,-5.73,6.5,.52,.72,0);
  }
 }else if(key==='produce_stand'){
  hit(-15,0,-6.5,30,10,13);
  b(-14.5,0,-6,29,1.2,12,11);b(-15,1.2,-6.5,30,4.8,13,12);
  for(let i=0;i<9;i++)b(-14.9+i*3.32,1.4,-6.64,3.12,4.32,.14,13);
  for(let j=0;j<2;j++){
   const y=6+j*3.5,z=-7+j*7;
   b(-15,6,z,30,y-5,7,11);b(-15,y+1,z,30,1.56,.48,14);
   b(-15,y+1,z+6.5,30,2,.5,13);
   for(let k=0;k<4;k++)b(-15.3+k*10,y+1,z,.6,2,7,13);
   for(let k=0;k<3;k++){
    const x=-14.5+k*10,i=[16,18,22,20,24,21][j*3+k];
    b(x+2.5,y+1.2,z-.13,4,1.15,.14,5,{north:uv((3*j+k)*16,66,16,9)});
    for(let a=0;a<3;a++)for(let c=0;c<2;c++){
     const u=x+a*3.03,v=z+.6+c*2.94,h=1.94+(a+c)%2*.48;
     b(u,y+1,v,2.7,h,2.65,i);b(u+.31,y+1+h,v+.3,2.08,.45,2.05,i);
     b(u+.84,y+1.45+h,v+1,1.18,.42,.63,j?22:20);
    }
   }
  }
 }
 else if(key.endsWith('_cart')){
  const shop=key==='shopping_cart',accent=shop?16:8;
  hit(-4.65,2,-5.6,9.3,shop?11.6:12,11.8);
  for(const x of [-4.1,4.1]){
   for(const z of [-5,5]){
    rail(x,0,z,1,.42,1.32,0);rail(x,.42,z,1,1.24,2.14,0);rail(x,1.66,z,1,.42,1.32,0);
    rail(x,1,z,1.36,.84,.88,3);rail(x,1.8,z,.59,.82,.57,2);
   }
   rail(x,2.55,0,.69,.67,13.45,3);rail(x,3,-5.82,.65,12.3,.71,2);
   rail(x,14.46,-6.41,.67,.77,1.8,3);
   if(shop)rail(x,6,6,.43,7,.45,3);
  }
  for(const z of [-6,5.98])rail(0,2.58,z,8,.61,.6,2);
  rail(0,14.47,-7.05,10,.95,.9,accent);
  for(const x of [-4.91,4.91])rail(x,14.41,-7.05,.5,1.08,1.05,0);
  for(let j=-3;j<=3;j++)rail(j,3.16,0,.57,.28,12.3,2);
  if(shop){
   for(let j=-3;j<=3;j++)rail(j,6,0,.36,.35,12,3);
   for(const y of [6,8.2,10.4,12.6])for(const s of [-1,1]){
    rail(s*4.1,y,0,.38,.39,12.44,y>12?accent:3);
    rail(0,y,s*6,8,.39,.38,y>12?accent:3);
   }
   for(const s of [-1,1]){
    for(let j=-3;j<=3;j++)rail(j,6,s*6,.19,6.7,.2,2);
    for(let j=-5;j<=5;j++)rail(s*4.1,6,j,.2,6.7,.21,2);
   }
   b(-3.8,7.9,-5.76,7.6,.38,3.2,16);b(-3.8,8.28,-2.94,7.6,3.05,.38,16);
  }else{
   for(const z of [-4.7,-2.3,.1,2.5,4.9])rail(0,3.42,z,9,.4,.68,0);
   b(-4.4,5,-6.28,8.8,5,1,8,{north:serial});b(-3.9,5.53,-5.28,7.8,3.94,.14,9);
   for(const y of [10.5,13.2])for(const z of [-5.78,-1])rail(0,y,z,8.7,.38,.39,3);
   for(let j=-4;j<=4;j++)rail(j,10.46,-3.4,.3,.35,4.9,3);
   for(const x of [-4,4]){rail(x,10.46,-1,.35,3,.39,3);rail(x,13.2,-3.4,.38,.38,4.9,2)}
   rail(0,13.46,-6.38,7,.36,.5,0);
  }
 }else if(key.endsWith('_board')){
  const flight=key==='flight_board',chalk=key==='chalk_board',w=flight?31.6:47.6;
  if(wide){
   // Approx. 4.95 m by 1.64 m, slim frame, recessed writing area and a return lip.
   const edge=chalk?12:0,inlay=chalk?14:3;
   hit(-39.6,2.4,5.56,79.2,26,1.88);
   b(-39.6,2.4,5.68,79.2,26,1.75,edge,{south:vent});
   for(const x of [-36,-19,-2,15,32])b(x,4,7.43,4,23,.57,1);
   for(const y of [2.36,27.52]){
    b(-39.7,y,5.17,79.4,1,2.02,edge);
    b(-39.62,y+.18,5.04,79.24,.22,.13,inlay);
   }
   for(const x of [-39.7,38.7]){
    b(x,3.36,5.17,1,24.16,2.02,edge);
    for(const y of [3.7,26.67])b(x+.26,y,5,.48,.48,.17,3);
   }
   if(chalk){
    screen(-37.96,3.36,5.53,75.92,24.16);
    for(const x of [-38.72,37.96])b(x,3.36,5.25,.76,24.16,.43,13);
    for(const x of [-15,14.8])b(x,3.36,5.34,.17,24.16,.19,29);
    b(-38,2.11,3.32,76,.43,2.3,13);b(-38,2.54,3.32,76,.42,.31,14);
    b(-27,2.54,3.8,3.74,.52,1.21,0);b(-27,3.06,3.8,3.74,.51,1.21,14);
    for(let i=0;i<5;i++)b(9+3*i,2.54,3.78+.15*(i%3),2.1,.34,.36,[5,25,19,5,10][i]);
   }else{
    screen(-31,3.52,5.53,62,23.8);
    for(const x of [-38.6,31.1]){
     b(x,3.36,5.4,7.5,24.16,.28,28);
     for(const y of [4.1,23.6])b(x+.47,y,5.25,6.52,3.1,.15,1,{north:vent});
     for(let i=0;i<4;i++)b(x+1.2+i*1.38,8.04,5.27,.88,.88,.13,i===3?7:2);
    }
    b(-3,28.5,5.08,6,1.13,1.75,0);b(-.47,28.65,4.96,.94,.8,.12,9);
    b(-14,2,4,28,.5,1.6,2);
    for(let i=0;i<2;i++)b(-8+i*10,2.5,4.08,6.4,.38,.45,i?3:1);
   }
   return {cubes,solids,atlas:paint(key)};
  }
  const frame=chalk?13:1;
  hit(-w/2,.6,5.82,w,14.8,1.58);
  for(const x of [-w*.33,w*.33])b(x-1,2,7.4,2,12,.6,0);
  b(-w/2,.6,5.82,w,14.8,1.58,frame,{south:vent});
  screen(-w/2+.74,1.42,5.66,w-1.48,13.2);
  for(const y of [.52,14.8])b(-w/2,y,5.38,w,.7,1.9,frame);
  for(const x of [-w/2,w/2-.64]){
   b(x,1.22,5.38,.64,13.58,1.9,frame);
   for(const y of [1.62,14])b(x+.12,y,5.26,.36,.36,.12,3);
  }
  if(flight){
   for(const x of [-13,10])b(x,0,6,3,.6,1.5,2);
   b(-15.7,15.5,5.72,31.4,.28,1.48,19);
  }else{
   b(-22,.41,3.74,44,.44,2.1,2);
   b(-17,.85,4,4,.68,1.3,0);b(-17,1.53,4,4,.34,1.3,chalk?14:7);
   for(let i=0;i<3;i++)b(7+i*3,.85,4.2,2.36,.38,.4,chalk?[5,19,25][i]:1);
   if(!chalk){b(-2,15.38,5,4,.58,1.26,0);b(-.36,15.43,4.9,.72,.45,.1,9)}
  }
 }else if(key==='ac_condenser'){
  hit(-7.45,1,1,14.9,10,6.8);
  for(const x of [-6,5]){b(x,0,.35,1,.67,7.65,2);b(x,.67,7.52,1,11,.48,2);b(x,.67,2,1,.5,4,0)}
  b(-7.45,1.17,1,14.24,9.95,6.5,4,{south:vent,west:vent});
  b(-7.57,11.12,.86,14.56,.42,6.7,5);
  b(-7.17,1.52,.74,9.38,9.33,.26,4,{north:uv(1,78,48,48)});
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   b(-2.66+4.2*Math.cos(a),6.08+4.2*Math.sin(a),.6,.36,.36,.14,2);
  }
  b(-3.12,5.6,.55,1.3,1.3,.19,3);
  b(2.52,1.4,.85,4.07,9.52,.15,4);
  b(2.85,8.74,.71,3.3,1.4,.14,9);b(3,3,.71,3,3,.14,3,{north:vent});
  for(const y of [2.4,4.7]){
   b(6.79,y,4,1,.9,1,14);b(7.18,y,4.8,.6,.64,3.2,23);
  }
  for(const x of [-7,6])for(const y of [1.8,10.2])b(x,y,.55,.32,.32,.32,2);
 }else if(key.endsWith('_basket')){
  hit(-4.8,0,-4.8,9.6,3.44,9.6);
  const stack=layers>1;
  if(!stack){
  disk(0,0,0,5.12,.58,13,12);disk(0,.58,0,5.36,.62,15,14);
  disk(0,1.2,0,4.94,.18,13,23);
  for(let j=0;j<15;j++){
   const z=(j-7)*.72,a=Math.sqrt(5.4**2-z*z),inner=Math.sqrt(Math.max(0,4.92**2-(Math.abs(z)+.36)**2));
   for(const s of [-1,1]){
    const x=s<0?-a:inner;
    b(x,1.2,z-.36,a-inner,2,.72,13);
    b(x-(s<0?.08:0),2.57,z-.36,a-inner+.08,.27,.72,11);
    b(x-.04,3.2,z-.36,a-inner+.08,.24,.72,15);
   }
  }
  for(const x of [-5.55,5.18])b(x,1.35,-.74,.37,1.8,1.48,14);
  }else{
   // Lower tiers are sealed bamboo drums. Only the exposed top needs food and a liner.
   for(let j=0;j<layers-1;j++){
    const y=j*3.44;
    disk(0,y,0,5.31,2.83,9,13);disk(0,y+2.83,0,5.43,.61,9,15);
    for(const x of [-5.52,5.24])b(x,y+.48,-.66,.28,1.9,1.32,12);
   }
   const start=cubes.length;
   disk(0,0,0,5.33,1.2,11,14);disk(0,1.2,0,4.96,.18,11,23);
   for(let j=-5;j<=5;j++){
    const z=j*.98,a=Math.sqrt(5.4**2-z*z),inside=Math.sqrt(Math.max(0,4.91**2-(Math.abs(z)+.49)**2));
    for(const s of [-1,1]){
     const x=s<0?-a:inside;
     b(x,1.2,z-.49,a-inside,1.9,.98,13);b(x-.04,3.1,z-.49,a-inside+.08,.34,.98,15);
    }
   }
   for(const c of cubes.slice(start))c.origin[1]+=3.44*(layers-1);
  }
  const foodStart=cubes.length;
  for(let i=0;i<7;i++){
   const a=i*Math.PI/3,x=i===6?0:3.11*Math.cos(a),z=i===6?0:3.11*Math.sin(a);
   if(key==='bao_basket'){
    disk(x,1.38,z,1.38,1.28,5,23);disk(x,2.66,z,1.15,.61,5,26);
    for(let j=0;j<6;j++){
     const u=j*Math.PI/3;
     b(x+.53*Math.cos(u)-.23,3.27,z+.53*Math.sin(u)-.24,.46,.46+(j%2)*.12,.48,26);
    }
    b(x-.18,3.27,z-.18,.36,.22,.36,14);
   }else{
    for(let j=-2;j<=2;j++){
     const p=Math.abs(j),h=1.67-p*.32,v=z-.72+p*.24;
     b(x+j*.54-.27,1.38,v,.54,h,1.52-.28*p,23);
     b(x+j*.54-.27,1.38+h,v+.15,.54,.44,.52,26);
     b(x+j*.54-.15,1.38+h+.44,v+.16,.3,.23,.32,26);
    }
   }
  }
  for(const c of cubes.slice(foodStart))c.origin[1]+=3.44*(layers-1);
 }
 else if(key==='market_scale'){
  hit(-4.7,0,-3.8,9.4,3.36,7.6);feet(3.76,2.8,.45);
  b(-4.8,.45,-3.96,9.6,2,7.92,1,{south:vent});
  b(-4.6,.59,-4.12,9.2,1.71,.16,4);screen(-4.38,.75,-4.26,5.7,1.39);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)b(1.66+i*.67,.83+j*.45,-4.28,.52,.32,.16,i===3?17:2);
  b(-3.6,2.45,-2.79,7.2,.51,5.58,0);b(-4.97,2.96,-3.78,9.94,.38,7.56,3);
  for(const x of [-4.97,4.72])b(x,3.34,-3.78,.25,.24,7.56,2);
  b(3.38,1,3.96,.62,6,.72,2);b(-1.3,6.32,3.78,6.16,2.31,1.16,1,{south:serial});
  screen(-1,6.62,3.64,5.56,1.7);
 }else if(key==='public_totem'){
  hit(-6.4,0,-1.65,12.8,31,3.3);
  b(-7.7,0,-4.65,15.4,.81,9.3,0);b(-7,.81,-3,14,.64,6,2);
  b(-6.48,1.45,-1.68,12.96,29.93,3.36,0);
  for(const x of [-6.76,6.48])b(x,1.45,-1.69,.28,29.95,3.38,3);
  screen(-5.86,9.4,-1.82,11.72,20.8);service(-5,4,1.68,10,6);
  b(-5.85,2.7,-1.82,11.7,5.45,.14,6);b(-4,4.84,-2,8,.58,.18,5);
  for(let i=-2;i<=2;i++)b(3.7-Math.abs(i)*.71,4.87+i*.62,-2,.82,.62,.18,5);
  for(const x of [-5.9,5.68])b(x,1.65,1.68,.22,29.34,.18,2);
  for(const y of [2.2,24.2])b(-5.5,y,1.68,11,.18,.13,2);
  for(const x of [-5.4,5.1])for(const y of [2.6,23.5])b(x,y,1.68,.3,.3,.15,3);
  b(-5.3,26,1.68,10.6,3,.18,1,{south:vent});
 }else if(key==='media_lectern'){
  hit(-6.7,0,-5.28,13.4,17,10.56);hit(-5,16,1,10,6,2);
  b(-6.7,0,-5.28,13.4,1.2,10.56,0);b(-6.47,1.2,-5,12.94,14.8,10,12);
  b(-5.96,1.55,-5.19,11.92,13.89,.19,1);
  for(const x of [-5.7,.12]){b(x,1.8,-5.32,5.58,13.36,.13,13);b(x+2,13.56,-5.72,2,.45,.4,3)}
  service(-5,2,5,10,4);b(-7.6,16,-6.4,15.2,1,12.8,13);
  b(-7.6,17,5.63,15.2,1.85,.77,11);
  for(const x of [-7.6,7])b(x,17,-6.4,.6,1,12.03,11);
  b(-2,17,2,4,2,1,2);b(-5.4,18.5,1.54,10.8,6.62,1.23,0,{south:vent});screen(-5,18.8,1.4,10,6);
  b(-5.6,17,-5.53,8.7,.3,3.53,0);
  for(let i=0;i<11;i++)for(let j=0;j<4;j++)b(-5.45+i*.76,17.3,-5.37+j*.8,.61,.13,.62,2);
  b(4.1,17,-4.9,1.54,.61,2.3,1);
  b(5.72,17,.78,.43,6,.43,1);b(5.57,22.67,-1.52,.72,.76,2.74,0);
 }else{
  const library=key==='library_kiosk',air=key==='checkin_kiosk',shop=key==='self_checkout';
  if(!library&&!air&&!shop)throw Error(key);
  const accent=air?8:library?6:16,body=library?13:4;
  const w=shop?9:12;
  hit(-w/2,0,-4.83,w,16,9.66);hit(-w/2,16,.43,w,air?15.5:11.8,3.97);
  b(-7,0,-5.87,14,1.11,11.74,0);
  b(-w/2,1.11,-4.83,w,14.88,9.66,body);
  b(-w/2+.46,1.66,-5,w-.92,12.5,.17,1);
  b(-w/2+.71,1.89,-5.11,w-1.42,11.89,.11,body);
  service(-w/2+.8,2,4.83,w-1.6,4);
  b(-w/2,15.99,.43,w,12.12,3.97,accent);
  b(-w/2+.25,18.29,-.25,w-.5,9.46,.68,0);
  screen(-w/2+.61,18.96,-.39,w-1.22,8.12);
  b(-w/2+.6,23.62,4.4,w-1.2,2.89,.19,1,{south:vent});
  for(const x of [-w/2+.32,w/2-.62]){
   b(x,16.38,4.4,.3,11.27,.16,2);
   for(const y of [16.66,26.94])b(x+.05,y,4.56,.2,.2,.11,3);
  }
  b(-2.05,17.3,4.4,4.1,1.8,.18,4,{south:serial});
  b(-1,27.31,-.44,2,.3,.19,2);
  if(air){
   // Separate boarding-pass tower, hood and passport reader.
   b(-6.28,28.11,-1.42,12.56,.27,6.1,8);
   b(-5.87,28.38,.33,11.74,3.15,3.8,8);
   b(-5.54,28.65,.16,11.08,2.55,.17,9);
   b(-4.9,29.75,0,4.75,.39,.16,5);
   b(-3.2,29.03,0,.46,1.82,.16,5);
   for(let i=0;i<3;i++)b(1+i*1.43,29,0,.82,1.7,.16,i===0?19:5);
   b(3.72,16,-6.25,2.19,1.01,5.88,8);b(4,17.01,-5.75,1.64,.12,4.88,0);
  }
  for(const s of [-1,1])b(s*w/2-(s<0?.14:0),4,-3,.14,9,6,accent,{east:vent,west:vent});
  b(-w/2-.27,14.46,-6.84,w+.54,1.54,7.26,3);
  b(-3.65,16,-6.31,7.3,.17,5.79,0);b(-3.23,16.17,-5.86,6.46,.09,4.89,10);
  b(-3.27,10,-5.48,6.54,2.28,.37,1);b(-2.79,11,-5.7,5.58,.52,.22,31);
  b(-2.25,10.08,-5.86,4.5,1.04,.12,5,{north:serial});
  if(shop){
   b(4.5,1.1,-4.61,2.32,11.34,9.22,1);b(4.5,12.44,-5,3.44,.62,10,3);
   for(const z of [-4,4])b(6.39,13,z,.38,3.6,.46,2);
   b(-6.7,12,-2,2.2,6,2,2);b(-7.57,16,-4.1,3.41,5,2.11,0);
   b(-7.22,18.82,-4.3,2.73,1.8,.2,7);
   for(let i=0;i<3;i++)for(let j=0;j<3;j++)b(-7.2+i*.9,16.4+j*.74,-4.32,.63,.53,.22,j?3:16);
  }else if(library){
   for(let i=0;i<3;i++){
    const x=-3.2+i*.39,y=16.27+i*.61;
    b(x,y,-5.7,5.7,.6,4.2,[16,8,6][i]);b(x+.11,y+.08,-5.74,5.5,.4,.05,23);
   }
   b(-4.9,4,-5.36,9.8,3,.25,0);b(-4.65,5.2,-5.55,9.3,.74,.19,2);
  }else{
   b(-4.7,4,-5.38,9.4,3,.27,8);b(-4.32,4.48,-5.5,8.64,1.86,.12,0);
   b(-4.62,4.11,-6.53,9.24,.37,1.03,3);
   b(-5.9,16,-5.9,1.73,.19,3.4,5,{up:serial});
  }
 }
 return {cubes,solids,atlas:paint(key)};
}
