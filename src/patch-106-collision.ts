/** One conservative main-body box per item, in its authored model coordinates.
 * Use only real solids. Thin handles, tripods, tubes and open furniture bays
 * do not contribute to collision. Coordinates are sixteenths of a block.
 */
type Bounds = readonly [x:number,y:number,z:number,width:number,height:number,depth:number];
export const collision106 = {
 atm_terminal: [-6,0,-5,12,24,10],
 floor_air_conditioner: [-4,0,-4,8,25,8],
 front_load_washer: [-6,0,-5,12,12,10],
 arcade_cabinet: [-6,0,-5,12,26,10],
 upright_archive_cabinet: [-6,0,-4.5,12,30,9],
 military_police_cabinet: [-7,.8,-6,14,29,12],
 ai_compute_rack: [-6,0,-5,12,27,10],
 electrical_distribution_cabinet: [-7,.8,-5.8,14,29,11.6],
 dry_type_transformer: [-7,1,-5.5,14,24,11],
 standby_generator: [-7,1,-6,14,25,12],
 icu_emergency_cart: [-5.95,3.25,-4.65,11.9,10.3,9.3],
 icu_high_flow_oxygen: [-.7,3.25,-.7,1.4,11,1.2],
 icu_ventilator: [-4.2,3.25,-4.2,10.1,12.2,8.6],
 icu_iabp: [-5.8,3.25,-3.9,11.6,14.5,8.4],
 icu_ecmo: [-3.2,3.25,-4.1,9.3,16,8.5],
 icu_crrt: [-5.9,3.25,-4.3,11.8,17.4,8.6],
 laboratory_incubator: [-7,.6,-5.5,14,27,11],
 laboratory_cloud_storage_array: [-7,.6,-5.5,14,26,11],
 open_reel_tape_recorder: [-7,.6,-3.5,14,24,8],
 road_safety_barrier: [-7,11,-.8,14,4,1.6],
 riot_shield_display: [-7,4,-1,14,24,1],
 ai_inference_workstation: [-4,0,-5,8,12,10],
 field_news_camera: [-2.2,13.4,-2,4.4,7.3,4],
 studio_news_camera: [-2.1,1.1,-2.2,4.2,13.2,4.4],
 news_microphone_stand: [-6.4,0,-4.8,12.8,25.8,3.1],
 teaching_lectern: [-4.75,2.1,-3.9,9.5,13.2,7.8],
} satisfies Record<string,Bounds>;

export const collision106ById = new Map<string,Bounds>(
 Object.entries(collision106).map(([key,bounds])=>['mcpe_food:'+key,bounds]),
);

export function collisionSlice(bounds:Bounds,height:number,level:number):Bounds|undefined {
 const [x,y,z,w,h,d]=bounds;
 const offset=16*(height-1-level);
 const bottom=Math.max(0,y+offset),top=Math.min(16,y+h+offset);
 return top>bottom?[x,bottom,z,w,top-bottom,d]:undefined;
}
export function collisionPartId(definition:string,height:number,level:number):string {
 return definition+'_body_'+(height===1?'full':'half')+'_'+level;
}
