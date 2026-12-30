export const cityGroups = [
    ['supermarket', '超市', 'Supermarket'],
    ['education', '教育', 'Education'],
    ['civil_aviation', '民航与机场', 'Civil Aviation & Airports'],
    ['publications', '出版与公文', 'Publishing & Documents'],
];
const groups = [...cityGroups.slice(0, 3).map(g => g[0]), 'chinese', 'electrical_equipment', 'publications', 'electronics', 'military_police_equipment'];
const rows = [
    ['market_rack', '普通货架', 'Grocery Shelving', 0, 2, 2, 'floor'],
    ['snack_rack', '零食货架', 'Snack Shelving', 0, 2, 2, 'floor'],
    ['drink_chiller', '立式饮料冷藏柜', 'Upright Drinks Chiller', 0, 1, 2, 'floor'],
    ['chest_freezer', '卧式冷冻柜', 'Chest Freezer', 0, 2, 1, 'floor'],
    ['produce_stand', '水果蔬菜柜', 'Fruit and Vegetable Stand', 0, 2, 1, 'floor'],
    ['self_checkout', '自助收银机', 'Self Checkout', 0, 1, 2, 'floor'],
    ['market_scale', '电子秤', 'Electronic Scale', 0, 1, 1, 'surface'],
    ['shopping_cart', '购物车', 'Shopping Cart', 0, 1, 1, 'floor'],
    ['media_lectern', '多媒体讲台', 'Multimedia Lectern', 1, 1, 2, 'floor'],
    ['smart_board', '智能电子黑板', 'Smart Board', 1, 3, 1, 'wall'],
    ['library_kiosk', '图书馆自助借还终端', 'Library Self Service', 1, 1, 2, 'floor'],
    ['chalk_board', '普通黑板', 'Chalkboard', 1, 3, 1, 'wall'],
    ['flight_board', '航班动态显示屏', 'Flight Information Display', 2, 2, 1, 'wall'],
    ['checkin_kiosk', '自助值机终端', 'Self Check-in Kiosk', 2, 1, 2, 'floor'],
    ['baggage_cart', '行李手推车', 'Baggage Trolley', 2, 1, 1, 'floor'],
    ['jiaozi_basket', '蒸笼（饺子）', 'Bamboo Steamer with Dumplings', 3, 1, 1, 'surface'],
    ['bao_basket', '蒸笼（小笼包）', 'Bamboo Steamer with Soup Buns', 3, 1, 1, 'surface'],
    ['ac_condenser', '空调外机', 'Outdoor AC Unit', 4, 1, 1, 'wall'],
    ['editable_book', '可编辑书籍', 'Editable Book', 5, 1, 1, 'surface'],
    ['legislation', '法案文件', 'Legislative Document', 5, 1, 1, 'surface'],
    ['newspaper', '报纸', 'Newspaper', 5, 1, 1, 'surface'],
    ['public_totem', '公共信息屏', 'Public Information Totem', 4, 1, 2, 'floor'],
    ['wash_rack', '洗漱用品货架', 'Toiletries Shelving', 0, 2, 2, 'floor'],
    ['kitchen_rack', '厨具货架', 'Cookware Shelving', 0, 2, 2, 'floor'],
    ['phone_x_gray', 'iPhone X · 深空灰', 'iPhone X · Space Gray', 6, 1, 1, 'surface'],
    ['phone_x_silver', 'iPhone X · 银白色', 'iPhone X · Silver', 6, 1, 1, 'surface'],
    ['phone_18_blue', 'iPhone 18 Pro Max · 深海蓝', 'iPhone 18 Pro Max · Ocean Blue', 6, 1, 1, 'surface'],
    ['phone_18_orange', 'iPhone 18 Pro Max · 赤焰橙', 'iPhone 18 Pro Max · Ember Orange', 6, 1, 1, 'surface'],
    ['ar15', 'AR15 步枪', 'AR15 Rifle', 7, 1, 1, 'surface'],
    ['xm1014', 'XM1014 霰弹枪', 'XM1014 Shotgun', 7, 1, 1, 'surface'],
    ['hk416', 'HK416 步枪', 'HK416 Rifle', 7, 1, 1, 'surface'],
    ['mp5', 'MP5 冲锋枪', 'MP5 SMG', 7, 1, 1, 'surface'],
    ['baton', '警棍', 'Police Baton', 7, 1, 1, 'surface'],
];
export const release125Keys = new Set(rows.slice(22).map(r => r[0]));
export const cityProps = rows.map(([key, zh, en, theme, width, height, mount]) => ({
    key, zh, en, theme, group: groups[theme], size: [width, 1, height],
    kind: 'solid', height, wallOnly: mount === 'wall', placementFront: 0, footprint: undefined, mount,
}));
export const publicationIds = new Set(cityProps.filter(d => d.group === 'publications').map(d => 'mcpe_food:' + d.key));
export const cityKeys = new Set(cityProps.map(d => d.key));
// Keep compact 1.2.0 definitions and indices. The new size is a placement variant.
export const wideBoards = cityProps.filter(d => ['smart_board', 'chalk_board'].includes(d.key))
    .map(d => ({ ...d, key: d.key + '_wide', size: [5, 1, 2], height: 2 }));
export const boardByItem = new Map(wideBoards.map(d => ['mcpe_food:' + d.key.slice(0, -5), d]));
export const rackIds = new Set(['market_rack', 'snack_rack', 'wash_rack', 'kitchen_rack', 'bookshop_bookcase', 'store_wall_shelving', 'store_island_shelving'].map(k => 'mcpe_food:' + k));
export const basketIds = ['mcpe_food:jiaozi_basket', 'mcpe_food:bao_basket'];
export const basketState = 'mcpe_food:tiers';
export const cityDisplays = [...cityProps.filter(d => d.size[0] * d.height > 1 && !release125Keys.has(d.key)), ...wideBoards, ...cityProps.filter(d => d.theme === 0 && release125Keys.has(d.key))];
export const cityDisplayKeys = new Set(cityDisplays.map(d => d.key));
