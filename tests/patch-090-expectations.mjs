import {cityProps,cityDisplays,wideBoards} from '../.build/patch-120-catalog.js';
import {tradeProps,tradeWorktops} from '../.build/patch-110-catalog.js';
import {collision106ById,collisionPartId,collisionSlice} from '../.build/patch-106-collision.js';
import {allDistrictProps as districtProps} from '../.build/patch-100-catalog.js';
import {patch095Items,patch095Props} from '../.build/patch-095-catalog.js';
import {patch090Items,patch090Props,patch090Walls} from '../.build/patch-090-catalog.js';
import {slotIconEntries} from '../.build/decor-catalog.js';
import {patch097Items,patch097Props,patch097FoodKeys} from '../.build/patch-097-catalog.js';
import {postOfficeProps} from '../.build/patch-099-catalog.js';
import {servings} from '../.build/catalog.js';
const addedServings=servings.filter(s=>patch097FoodKeys.has(s.food.key));
export const addedBlocks=[...patch090Props,...patch095Props,...patch097Props,...postOfficeProps,...districtProps].flatMap(d=>d.kind==='solid'?Array.from({length:d.size.reduce((n,v)=>n*Math.ceil(v),1)},(_,i)=>({key:d.key+'_part_'+i})): [d]);
for(const d of [...tradeProps,...cityProps,...wideBoards])for(let i=0;i<d.size[0]*d.size[2];i++)addedBlocks.push({key:d.key+'_part_'+i});
addedBlocks.push({key:'cafe_toppings'});
for(const [definition,bounds] of collision106ById)for(const height of [1,.5])for(let level=0;level<2;level++){
 if(collisionSlice(bounds,height,level))addedBlocks.push({key:collisionPartId(definition,height,level).slice(10)});
}
export const addedDefinitions=[...patch090Items,...patch095Items,...patch097Items,...postOfficeProps,...districtProps,...cityProps,...tradeProps,...addedServings,...addedBlocks];
export const addedSurfaceCount=patch090Props.length+patch095Props.length+patch097Props.length+districtProps.length+postOfficeProps.length+addedServings.length+slotIconEntries.length+tradeWorktops.length+cityDisplays.length;
export {patch090Items,patch090Props,patch090Walls,slotIconEntries};
