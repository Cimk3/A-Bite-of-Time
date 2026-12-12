import { cityProps } from './patch-120-catalog.js';
export const tradeGroups = [
    ['fire_rescue', '消防救援', 'Fire & Rescue'],
    ['laundry_shop', '洗衣店', 'Laundromat'],
    ['repair_shop', '维修店', 'Repair Workshop'],
];
const rows = [
    ['fire_hydrant', '消防栓', 'Fire Hydrant', 0, 1, 1, 'floor'],
    ['fire_extinguisher', '灭火器', 'Fire Extinguisher', 0, 1, 1, 'floor'],
    ['fire_hose_cabinet', '消防水带箱', 'Fire Hose Cabinet', 0, 1, 1, 'wall'],
    ['fire_axe_rack', '消防斧与工具架', 'Fire Axe and Tool Rack', 0, 1, 2, 'wall'],
    ['fire_gear_locker', '消防头盔和装备柜', 'Fire Helmet and Gear Locker', 0, 1, 2, 'floor'],
    ['fire_air_pack', '空气呼吸器', 'Breathing Apparatus', 0, 1, 1, 'surface'],
    ['fire_alarm_button', '火警按钮', 'Fire Alarm Button', 0, 1, 1, 'wall'],
    ['fire_alarm_bell', '警铃', 'Fire Alarm Bell', 0, 1, 1, 'wall'],
    ['fire_dispatch_screen', '出警信息屏', 'Dispatch Information Screen', 0, 2, 1, 'wall'],
    ['fire_dispatch_desk', '消防接警台', 'Fire Dispatch Desk', 0, 2, 1, 'top'],
    ['commercial_washer', '商用滚筒洗衣机', 'Commercial Front-load Washer', 1, 1, 1, 'floor'],
    ['commercial_dryer', '商用烘干机', 'Commercial Dryer', 1, 1, 1, 'floor'],
    ['detergent_shelf', '洗衣液货架', 'Detergent Shelf', 1, 1, 2, 'floor'],
    ['laundry_folding_table', '折衣台', 'Laundry Folding Table', 1, 2, 1, 'top'],
    ['laundry_pickup_counter', '取衣柜台', 'Laundry Pickup Counter', 1, 2, 1, 'top'],
    ['laundry_iron', '熨斗', 'Clothes Iron', 1, 1, 1, 'surface'],
    ['repair_tool_wall', '工具墙', 'Workshop Tool Wall', 2, 2, 1, 'wall'],
    ['repair_workbench', '维修工作台', 'Repair Workbench', 2, 2, 1, 'top'],
    ['repair_parts_cabinet', '零件柜', 'Parts Cabinet', 2, 1, 1, 'top'],
    ['repair_tire_rack', '轮胎架', 'Tire Rack', 2, 2, 2, 'floor'],
    ['repair_floor_jack', '千斤顶', 'Trolley Jack', 2, 1, 1, 'floor'],
    ['repair_scanner', '诊断仪', 'Vehicle Diagnostic Scanner', 2, 1, 1, 'surface'],
    ['repair_service_counter', '维修接待台', 'Repair Service Counter', 2, 2, 1, 'top'],
];
export const tradeProps = rows.map(([key, zh, en, theme, width, height, mount]) => ({
    key, zh, en, theme, group: tradeGroups[theme][0], size: [width, 1, height],
    kind: 'solid', height, wallOnly: mount === 'wall', placementFront: 0, footprint: undefined, mount,
}));
export const tradeById = new Map([...tradeProps, ...cityProps].map(d => ['mcpe_food:' + d.key, d]));
export const tradeWorktops = tradeProps.filter(d => d.mount === 'top');
export const tradeWorktopKeys = new Set(tradeWorktops.map(d => d.key));
export const tradeSupportIds = tradeWorktops.flatMap(d => Array.from({ length: d.size[0] }, (_, index) => `mcpe_food:${d.key}_part_${index}`));
