/** Local coordinates and non-emitting UV islands for the existing models. */
const rearDetails = {
 four_bay_nas: [-4.5,0,3.5,9,8,-1,'nas'],
 tower_ups: [-2.8,0,4.5,5.6,9,-1,'ups'],
 ai_inference_workstation: [-4,0,5,8,12,-1,'workstation'],
 ai_compute_rack: [-6,0,5,12,27,-1,'rack'],
 atm_terminal: [-6,0,5,12,24,-1,'safe'],
 electrical_distribution_cabinet: [-7,.8,5.8,14,29,1,'distribution'],
 dry_type_transformer: [-7,1,5.5,14,24,1,'transformer'],
 standby_generator: [-7,1,6,14,25,1,'generator'],
 cable_reel: [-6,1,3,12,1,1,'reel'],
 electrician_toolbox: [-7,0,5,14,6,1,'toolbox'],
 wall_electric_meter: [-7,0,0,14,14,1,'meter'],
 insulator_display: [-7,0,5.5,14,.7,1,'mounting'],
 floor_air_conditioner: [-4,0,4,8,25,-1,'aircon'],
 front_load_washer: [-6,0,5,12,12,-1,'washer'],
 air_purifier: [-3.5,0,3.5,7,11,-1,'filter'],
 laboratory_incubator: [-7,.6,5.5,14,27,1,'incubator'],
 open_reel_tape_recorder: [-7,.6,4.5,14,24,1,'reelDeck'],
 laboratory_cloud_storage_array: [-7,.6,5.5,14,26,1,'rack'],
 upright_archive_cabinet: [-6,0,4.5,12,30,1,'archive'],
 icu_high_flow_oxygen: [-4.95,13.1,3.6,9.9,8.85,1,'oxygen'],
 icu_portable_suction: [-5.1,.4,4.4,10.7,7.35,1,'suction'],
 icu_emergency_cart: [-5.95,3.25,4.65,11.9,10.3,1,'cart'],
 arcade_cabinet: [-6,0,5,12,23,-1,'arcade'],
 military_police_cabinet: [-7,.8,6,14,29,1,'archive'],
 icu_manual_defibrillator: [-6.2,0,4.25,12.4,10.4,1,'monitor',-6.2,8.5],
 icu_iabp: [-5.8,3.25,4.5,11.6,14.5,1,'iabp',5.8,8.4],
 icu_ventilator: [-4.2,3.25,4.4,10.1,12.2,1,'ventilator',-4.2,8.6],
 icu_ecmo: [-3.2,3.25,4.45,9.3,16,1,'ecmo',6.1,8.5],
 ecg_machine: [-5,0,3.5,10,3,-1,'ecg',5,7],
 icu_crrt: [-5.9,3.25,4.3,11.8,17.4,1,'crrt',5.9,8.6],
 server_cabinet: [-4.8,.18,4.5,9.6,15,-1,'rack',4.8,9],
 laboratory_centrifuge: [-6.9,.6,5.8,13.8,6.6,1,'centrifuge',6.9,11.6],
};

export const refined106Keys=new Set([
 ...Object.keys(rearDetails),'field_news_camera','studio_news_camera','news_microphone_stand','news_teleprompter','teaching_lectern','wall_electric_meter_wall',
]);
const faces=['north','south','east','west','up','down'];
function addBox(cubes,origin,size,swatch) {
 const uv=Object.fromEntries(faces.map(face=>[face,{uv:swatch,uv_size:[2,2],material_instance:'ware'}]));
 cubes.push({origin,size,uv,material:'ware',color:0});
}
export function detail106(key,cubes,swatches) {
 const spec=rearDetails[key];
 if(!spec)return cubes;
 const [x,y,z,w,h,out,style,side,depth]=spec;
 const box=(u,v,ww,hh,thick,ink=0,offset=0)=>{
  const plane=z*out;
  addBox(cubes,[x+w*u,y+h*v,plane+(out>0?offset:-offset-thick)],[w*ww,h*hh,thick],swatches[ink]);
 };
 const vent=(u,v,width,height,count,layer=0)=>{
  box(u,v,width,height,.12,2,layer);
  for(let i=0;i<count;i++)box(u+.025,v+height*(i+.65)/(count+1),width-.05,Math.min(.021,height/(count*2)),.035,1,.12+layer);
 };
 const plate=(u,v,width,height)=>{
  box(u,v,width,height,.12,2);
  for(const xx of [u+.018,u+width-.044])for(const yy of [v+.03,v+height-.062])box(xx,yy,.026,.032,.05,1,.12);
 };
 const jacks=(u,v,count,step=.11)=>{
  for(let i=0;i<count;i++){box(u+i*step,v,.085,.10,.15,1,.12);box(u+.017+i*step,v+.022,.05,.053,.04,2,.27);}
 };
 const rail=(u,v,width,height)=>box(u,v,width,height,.23,2,.1);
 switch(style){
  case 'nas': vent(.1,.38,.48,.5,7);plate(.63,.12,.28,.75);jacks(.65,.52,2,.11);jacks(.75,.23,1);break;
  case 'ups': plate(.14,.13,.72,.76);for(const v of [.32,.48,.64])jacks(.26,v,3,.17);vent(.23,.79,.54,.09,2,.12);break;
  case 'workstation': vent(.12,.45,.48,.45,7);plate(.66,.18,.23,.68);for(const v of [.25,.43,.65])jacks(.70,v,1);rail(.11,.12,.44,.055);break;
  case 'rack': for(const v of [.19,.43,.67]){vent(.12,v,.55,.17,5);jacks(.73,v+.03,2);}rail(.94,.16,.024,.69);break;
  case 'safe': plate(.09,.13,.82,.73);rail(.42,.47,.16,.032);for(const v of [.26,.69])rail(.07,v,.042,.1);vent(.22,.89,.56,.05,2);break;
  case 'distribution': plate(.08,.11,.84,.79);rail(.12,.13,.76,.025);rail(.12,.87,.76,.025);for(const u of [.21,.38,.55,.72])box(u,.025,.085,.06,.3,1);break;
  case 'transformer': for(const u of [.13,.39,.65])vent(u,.17,.21,.65,8);rail(.07,.08,.86,.03);rail(.07,.86,.86,.03);break;
  case 'generator': vent(.09,.28,.59,.51,10);plate(.73,.24,.2,.63);jacks(.78,.36,1);rail(.77,.7,.12,.037);break;
  case 'reel': rail(.09,.22,.13,.55);rail(.34,.22,.33,.55);rail(.79,.22,.12,.55);rail(.22,.09,.12,.82);rail(.67,.09,.12,.82);break;
  case 'toolbox': for(const u of [.13,.72]){plate(u,.62,.15,.3);rail(u+.03,.56,.09,.34);}rail(.08,.12,.84,.07);break;
  case 'meter': for(const u of [.09,.84]){rail(u,.08,.065,.84);box(u-.023,.74,.11,.12,.27,1);}plate(.26,.17,.48,.30);break;
  case 'mounting': rail(.08,.28,.84,.56);for(const u of [.18,.48,.78])box(u,.26,.056,.5,.28,1,.12);break;
  case 'aircon': vent(.12,.55,.76,.32,11);plate(.17,.12,.65,.35);rail(.54,.06,.12,.30);jacks(.30,.18,1);break;
  case 'washer': plate(.12,.13,.76,.68);rail(.63,.17,.09,.55);rail(.59,.72,.16,.10);jacks(.17,.78,2,.14);break;
  case 'filter': plate(.08,.07,.84,.84);vent(.15,.22,.70,.53,9,.12);rail(.37,.81,.25,.045);break;
  case 'incubator': plate(.12,.13,.76,.73);vent(.22,.56,.55,.26,7,.12);jacks(.30,.24,2,.23);break;
  case 'reelDeck': vent(.14,.65,.72,.19,6);plate(.12,.12,.76,.31);jacks(.24,.24,4,.15);break;
  case 'archive': plate(.07,.09,.86,.82);for(const u of [.22,.47,.72])rail(u,.12,.048,.74);rail(.12,.094,.76,.022);break;
  case 'oxygen': vent(.11,.41,.56,.44,7);plate(.7,.18,.23,.58);jacks(.75,.45,1);rail(.77,.07,.08,.37);break;
  case 'suction': plate(.09,.15,.45,.70);jacks(.26,.4,1);vent(.6,.24,.30,.48,5);break;
  case 'cart': plate(.11,.12,.78,.73);for(const u of [.12,.8])rail(u,.19,.07,.61);rail(.19,.77,.61,.072);break;
  case 'arcade': plate(.08,.13,.84,.71);vent(.17,.68,.66,.14,6,.12);rail(.4,.46,.2,.04);jacks(.68,.12,1);break;
  case 'monitor': plate(.09,.15,.42,.68);vent(.59,.26,.31,.47,5);jacks(.2,.35,2);break;
  case 'iabp': plate(.1,.1,.8,.75);vent(.18,.55,.65,.25,7,.12);jacks(.24,.24,3,.20);break;
  case 'ventilator': plate(.1,.17,.8,.69);jacks(.19,.57,3,.23);vent(.22,.27,.54,.22,5,.12);break;
  case 'ecmo': plate(.13,.16,.75,.7);vent(.51,.42,.3,.35,6,.12);rail(.23,.29,.07,.46);jacks(.20,.18,2,.27);break;
  case 'ecg': plate(.12,.14,.75,.69);jacks(.18,.36,5,.14);break;
  case 'crrt': plate(.11,.16,.78,.71);vent(.16,.51,.65,.29,8,.12);rail(.68,.19,.08,.27);jacks(.24,.25,2,.2);break;
  case 'centrifuge': vent(.15,.27,.51,.50,5);plate(.70,.17,.21,.54);jacks(.75,.35,1);break;
 }
 if(side!==undefined){
  const sign=Math.sign(side),sx=side-(sign<0?.22:0),center=z*out-depth*.65*out;
  addBox(cubes,[sx,y+h*.23,center-depth*.15],[.22,h*.48,depth*.34],swatches[2]);
  for(let i=0;i<4;i++)addBox(cubes,[side+(sign>0?.22:-.27),y+h*(.29+i*.09),center-depth*.10],[.05,Math.min(.23,h*.049),depth*.23],swatches[1]);
 }
 return cubes;
}

export function camera106(key,p) {
 const studio=key==='studio_news_camera';
 const hood=(x,y,z,w,h,d)=>{
  const wall=.48;
  p(x,y,z,w,wall,d,1);p(x,y+h-wall,z,w,wall,d,1);
  p(x,y+wall,z,wall,h-2*wall,d,1);p(x+w-wall,y+wall,z,wall,h-2*wall,d,1);
  p(x+wall,y+wall,z,w-2*wall,h-2*wall,.55,2);
  p(x+w*.27,y+h*.25,z+.56,w*.46,h*.50,.12,4);
  p(x+w*.33,y+h*.54,z+.69,w*.14,h*.13,.04,6);
 };
 if(studio){
  p(-2.1,1.1,-2.2,4.2,13.2,4.4,2);
  for(const [x,z,w,d] of [[-6,-1,12,2],[-1,-6,2,5]]){
   p(x,1,z,w,1.3,d,2);
  }
  for(const [x,z] of [[-5.5,0],[5.5,0],[0,-5.2]])p(x-.65,0,z-.62,1.3,1.4,1.24,1);
  p(-3.15,13.7,-3,6.3,2.2,6,2);
  p(-4.7,16.1,-3.8,9.4,6.5,8.6,0);
  hood(-4,17.5,4.8,8,4.8,2.2);
  p(-.95,22.65,1.3,1.9,.8,1.5,5);
  p(-1.4,21.8,-4.2,2.8,2.1,1.5,2);
  p(-4.3,23.2,-5.3,8.6,5.1,1.1,1);
  const screen=p(-3.7,23.7,-5.34,7.4,3.8,.04,4);
  screen.uv={north:{uv:[0,0],uv_size:[96,56],material_instance:'ware'}};
  for(const x of [-4.8,3.95]){p(x,15.7,-6.7,.85,1.0,4.7,2);p(x-.12,15.5,-7.55,1.09,1.3,1.75,1);}
  for(let i=0;i<3;i++)p(-2.8+i*2,18.2,-4.12,1.2,1,.32,6);
 }else{
  for(const [x,z] of [[-5.7,-4.9],[5.7,-4.9],[0,5.8]]){
   p(x-.7,0,z-.65,1.4,.75,1.3,1);
   for(let i=0;i<12;i++){
    const t=1-i*.073;
    p(x*t-.49,.68+i*1.12,z*t-.49,.98,1.12,.98,2);
   }
  }
  p(-2.2,13.4,-2,4.4,2.1,4,2);
  p(-3.1,15.4,-3,6.2,5.3,7.2,0);
  hood(-3,16.1,4.2,6,3.8,2.8);
  p(-2.6,17,-4.5,5.2,3.8,1.5,2);
  p(-4.7,19,-2.8,1.5,3.2,3.8,1);p(-5.1,21.4,-2.55,2.1,1.3,3.4,2);
  for(const x of [-1.8,1.3])p(x,20.7,-.55,.5,1.7,.8,2);
  p(-1.8,22.4,-.55,3.6,.5,.8,2);p(2.5,21.6,.8,1.1,1.1,5.2,1);
  p(1.8,13.5,-6.6,.7,.85,5.2,1);
  for(let i=0;i<3;i++)p(2.7,16.3+i*1.2,-3.19,.72,.66,.25,i===0?5:6);
 }
}

export function newsDesk106(p,badge) {
 // Full-height front panel, open operator side beneath the worktop.
 p(-6.4,0,1.7,12.8,25.8,3.1,3);
 for(const x of [-7.2,5.2])p(x,.02,-3.8,2,25.78,7.8,3);
 p(-5.8,.3,4.6,11.6,25.1,.65,0);
 p(-6.5,10.8,5.18,13,1.3,.12,4);
 p(-7.5,25.8,-4.3,15,1.1,9.65,7);
 badge(-3.7,15.1,5.31,7.4,2.5);
 p(-5.15,24.85,-2.15,10.3,.38,.65,1);
 p(-5.2,26.93,-.7,3.6,.2,2.2,7);
 p(3.2,26.9,-.7,1.1,.35,1.05,1);
 p(3.54,27.25,-.35,.34,3.7,.35,2);
 p(3.25,30.95,-.55,1.02,1.05,.8,1);
}

export function teleprompter106(p){
 // Rear service plate, louvers, socket strip, strain relief and rail mounts.
 p(-5.9,20.1,-3.72,11.8,7.9,.24,2);
 p(-5.25,22.5,-3.78,6.1,4.6,.07,1);
 for(let i=0;i<7;i++)p(-4.95,22.84+i*.52,-3.86,5.45,.16,.09,2);
 p(2,21.25,-3.84,3.1,2.7,.16,0);
 for(const x of [2.32,3.6])p(x,22.05,-4.04,.84,.65,.2,1);
 p(2.58,20.14,-3.94,.32,1.93,.29,1);
 p(2.58,19.83,-3.94,.32,.31,1.92,1);
 for(const x of [-6.87,6.78]){
  p(x,21.1,-2.7,.09,6.7,4.1,2);
  for(let i=0;i<4;i++)p(x+(x<0?-.035:.09),23.1+i*.71,-2.3,.04,.21,2.8,1);
 }
 for(const x of [-2.9,2.2])p(x,18.1,-3.35,.7,.54,3.6,2);
}

export function lectern106(p) {
 for(const x of [-6.15,4.75])p(x,0,-4.2,1.4,15.3,8.4,5);
 p(-4.75,0,-3.55,9.5,2.1,6.75,1);
 p(-4.75,2.1,-3.9,9.5,13.2,7.8,1);
 for(let i=0;i<6;i++)p(-6.45,15.3,-4.65+i*1.5,12.9,1.8-i*.19,1.5,5);
 p(-4.2,3,-4.18,8.4,10.2,.28,2);
 for(let i=0;i<5;i++)p(-3.4,4.7+i*.52,-4.24,5.3,.19,.08,1);
 for(const x of [-3.8,3.45])p(x,12,-4.24,.36,.36,.08,3);
 p(2.7,3.55,-4.25,.8,.55,.15,1);
 p(2.4,16.53,-2.95,2.75,.5,2,1);
 for(let i=0;i<3;i++)p(2.68+i*.72,17.04,-2.62,.46,.08,.55,i===0?4:3);
 p(-4.8,17.12,-4,1.25,.45,1.15,1);p(-4.35,17.55,-3.7,.3,3.1,.3,2);p(-4.58,20.58,-3.85,.81,.48,.83,1);
}
