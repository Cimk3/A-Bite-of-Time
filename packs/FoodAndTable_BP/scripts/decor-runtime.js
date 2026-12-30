import { edition, openManuscript, readPlaced, restorePublication } from './manuscripts.js';
import { publicationIds, cityDisplayKeys, boardByItem, rackIds, basketIds, basketState } from './patch-120-catalog.js';
import { tradeById, tradeSupportIds } from './patch-110-catalog.js';
import { collision106ById, collisionPartId, collisionSlice } from './patch-106-collision.js';
import { laptopSpawnEvent } from './electronics-catalog.js';
import { districtKeys } from './patch-100-catalog.js';
import { patch085ById, patch085MultiGrid as oldMultiGrid } from './patch-085-catalog.js';
import { patch090ById, patch090PartId, placedSceneProps } from './patch-090-catalog.js';
import { linuxComputerKey, mriKey } from './patch-097-catalog.js';
import { showLinuxDesktop } from './linux-desktop.js';
import { patch095Keys } from './patch-095-catalog.js';
import { patch090Cells, nativeRight } from './patch-090-grid.js';
import { wholeSceneKeys } from './patch-093-render.js';
import { fitPastry } from './pastry-display-layout.js';
import { facingPlayer, nativePartIndex, oppositeDirection, seatLocal, slotLocal } from './patch-092-layout.js';
import { ceilingDisplayKey } from './patch-080-catalog.js';
import { clothingById, rackById, clothingVisuals } from './patch-072-catalog.js';
import { scenarioById, wallById, digitalById, wallScreens } from './scenario-catalog.js';
import { BlockPermutation, GameMode, HudElement, HudVisibility, ItemStack, system, world } from '@minecraft/server';
import { lifestyleItems } from './lifestyle-catalog.js';
import { restaurantAccessories, numberKey, validTableNumber } from './restaurant-catalog.js';
import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { compatibleVessels, foodById, foodByServing, id, servingKey, vesselByKey } from './catalog.js';
import { adById, adSize, advertisements, surfaceIndex, tableItemById, tray, trayFoods } from './decor-catalog.js';
import { electronicsById } from './electronics-catalog.js';
import { refrigeratorById } from './appliance-catalog.js';
import { screenYaw, cardinalYaw, displayFacing, facingFromYaw } from './device-facing.js';
import { planInsert, planServe } from './inventory.js';
import { isWallSupport, surfaceHeight } from './supports.js';
const patch085MultiGrid = new Map([...oldMultiGrid, ...placedSceneProps.filter(d => (d.kind === 'surface' || d.key === 'cafe_toppings') && d.footprint).map(d => [id(d.key), d])]);
let io;
const PREFIX = 'mcpe_food:decor:', records = new Map(), locks = new Set(), cooldowns = new Map();
// Derived spatial index only; persisted v1 records remain the source of truth.
const occupancy = new Map(), recordCells = new Map();
const breakOwners = new Map(), breakCells = new Map();
const activeSeats = new Map();
const seatHudMarker = 'mcpe_food:seat_hud_hidden';
const seatedPlayers = new Map();
function updateSeatHud(p, seated) {
    const display = p.onScreenDisplay;
    if (!display)
        return;
    if (seated) {
        if (!display.getHiddenHudElements().includes(HudElement.HorseHealth)) {
            display.setHudVisibility(HudVisibility.Hide, [HudElement.HorseHealth]);
            p.setDynamicProperty(seatHudMarker, true);
        }
        seatedPlayers.set(p.id, p);
    }
    else {
        if (p.getDynamicProperty(seatHudMarker)) {
            display.setHudVisibility(HudVisibility.Reset, [HudElement.HorseHealth]);
            p.setDynamicProperty(seatHudMarker, undefined);
        }
        seatedPlayers.delete(p.id);
    }
}
const loadedEntities = new Map(), dirtyOwners = new Set();
let loading = true, loadGeneration = 0, recordCursor = records.values();
const cellKey = (dimension, p) => `${dimension}:${p.x},${p.y},${p.z}`;
function forgetRecord(uid) {
    for (const key of recordCells.get(uid) ?? []) {
        const owners = occupancy.get(key);
        owners?.delete(uid);
        if (!owners?.size)
            occupancy.delete(key);
    }
    for (const key of breakCells.get(uid) ?? []) {
        const owners = breakOwners.get(key);
        owners?.delete(uid);
        if (!owners?.size)
            breakOwners.delete(key);
    }
    breakCells.delete(uid);
    recordCells.delete(uid);
    records.delete(uid);
    dirtyOwners.delete(uid);
}
function rememberRecord(r) {
    forgetRecord(r.uid);
    records.set(r.uid, r);
    const keys = occupiedCells(r).map(p => cellKey(r.dimension, p));
    recordCells.set(r.uid, keys);
    const supports = isPanel(r) ? posterCells(r) : r.mount === 'ceiling' ? ceilingSupports(r) :
        r.kind === 'solid090' ? nativeSupports(r) :
            patch085MultiGrid.has(r.definition) ? multiSupports(r) : [r.support];
    const watched = new Set([...keys, ...supports.map(p => cellKey(r.dimension, p)), cellKey(r.dimension, anchor(r))]);
    breakCells.set(r.uid, [...watched]);
    for (const key of watched) {
        let owners = breakOwners.get(key);
        if (!owners)
            breakOwners.set(key, owners = new Set());
        owners.add(r.uid);
    }
    for (const key of keys) {
        let owners = occupancy.get(key);
        if (!owners)
            occupancy.set(key, owners = new Set());
        owners.add(r.uid);
    }
}
const yaw = { north: 0, east: -90, south: 180, west: 90 };
const directionByFacing = { 1: 'north', 2: 'east', 3: 'south', 4: 'west' };
const normals = { north: { x: 0, y: 0, z: -1 }, south: { x: 0, y: 0, z: 1 }, east: { x: 1, y: 0, z: 0 }, west: { x: -1, y: 0, z: 0 } };
const rights = { north: { x: -1, y: 0, z: 0 }, south: { x: 1, y: 0, z: 0 }, east: { x: 0, y: 0, z: 1 }, west: { x: 0, y: 0, z: -1 } };
const add = (a, b, n = 1) => ({ x: a.x + b.x * n, y: a.y + b.y * n, z: a.z + b.z * n });
const same = (a, b) => a.x === b.x && a.y === b.y && a.z === b.z;
const copy = (r) => JSON.parse(JSON.stringify(r));
const dim = (r) => world.getDimension(r.dimension.replace(/^minecraft:/, ''));
const anchor = (r) => add(r.support, { x: 0, y: 1, z: 0 });
const safeBlock = (r, p = r.support) => { try {
    return dim(r).getBlock(p);
}
catch {
    return undefined;
} };
const empty = (b) => b?.typeId === 'minecraft:air';
const isCreative = (p) => p.getGameMode() === GameMode.Creative;
const recordForSupport = (dimension, p) => [...records.values()].find(r => !isPanel(r) && !r.mount && r.dimension === dimension && same(r.support, p));
function multiSupports(r) {
    const spec = patch085MultiGrid.get(r.definition), right = rights[r.direction], normal = normals[r.direction];
    if (!spec || !right || !normal)
        return [];
    const back = { x: -normal.x, y: 0, z: -normal.z }, cells = [];
    for (let row = 0; row < spec.footprint.depth; row++)
        for (let col = 0; col < spec.footprint.width; col++)
            cells.push(add(add(r.support, right, col), back, row));
    return cells;
}
function recordAtSurfaceSupport(dimension, p) {
    const cell = cellKey(dimension, add(p, { x: 0, y: 1, z: 0 }));
    for (const uid of occupancy.get(cell) ?? []) {
        const r = records.get(uid);
        if (r && patch085MultiGrid.has(r.definition) && r.dimension === dimension && multiSupports(r).some(s => same(s, p)))
            return r;
    }
    return recordForSupport(dimension, p);
}
function surfaceCenter(r, height = surfaceHeight(safeBlock(r))) {
    const spec = patch085MultiGrid.get(r.definition), right = rights[r.direction], normal = normals[r.direction];
    if (spec && right && normal) {
        const dx = right.x * (spec.footprint.width - 1) / 2 - normal.x * (spec.footprint.depth - 1) / 2, dz = right.z * (spec.footprint.width - 1) / 2 - normal.z * (spec.footprint.depth - 1) / 2;
        return { x: r.support.x + .5 + dx, y: r.support.y + height, z: r.support.z + .5 + dz };
    }
    return { x: r.support.x + .5, y: r.support.y + height, z: r.support.z + .5 };
}
const storageKey = (r) => PREFIX + r.uid;
function save(r) { world.setDynamicProperty(storageKey(r), JSON.stringify(r)); rememberRecord(r); }
function unique() { const n = Number(world.getDynamicProperty('mcpe_food:decor_serial') ?? 0) + 1; world.setDynamicProperty('mcpe_food:decor_serial', n); return `d${n}`; }
function near(p, r) {
    if (loading || !p.isValid || p.dimension.id !== r.dimension)
        return false;
    if (r.kind === 'solid090') {
        const cells = occupiedCells(r);
        if (!cells.length)
            return false;
        const distance = (axis) => Math.max(Math.min(...cells.map(c => c[axis])) - p.location[axis], 0, p.location[axis] - Math.max(...cells.map(c => c[axis] + 1)));
        return Math.hypot(distance('x'), distance('y'), distance('z')) < 7;
    }
    if (isPanel(r)) {
        const [w, h] = panelSize(r), right = rights[r.direction], normal = normals[r.direction];
        const d = { x: p.location.x - r.support.x - .5, y: p.location.y - r.support.y, z: p.location.z - r.support.z - .5 };
        const horizontal = d.x * right.x + d.z * right.z, vertical = d.y, depth = d.x * normal.x + d.z * normal.z;
        return Math.hypot(Math.max(-.5 - horizontal, 0, horizontal - (w - .5)), Math.max(-vertical, 0, vertical - h), depth) < 7;
    }
    const spec = patch085MultiGrid.get(r.definition), right = rights[r.direction], normal = normals[r.direction];
    if (spec && right && normal) {
        const back = { x: -normal.x, z: -normal.z }, d = { x: p.location.x - r.support.x - .5, z: p.location.z - r.support.z - .5 };
        const across = d.x * right.x + d.z * right.z, along = d.x * back.x + d.z * back.z;
        const dx = Math.max(-.5 - across, 0, across - (spec.footprint.width - .5)), dz = Math.max(-.5 - along, 0, along - (spec.footprint.depth - .5));
        return Math.hypot(dx, p.location.y - r.support.y - 1, dz) < 7;
    }
    return Math.hypot(p.location.x - r.support.x - .5, p.location.y - r.support.y - 1, p.location.z - r.support.z - .5) < 7;
}
function click(p, key) { const k = p.id + key, last = cooldowns.get(k) ?? -100; if (system.currentTick - last < 6)
    return false; cooldowns.set(k, system.currentTick); return true; }
function assertCurrent(p, r) {
    const now = records.get(r.uid);
    return !!now && now.revision === r.revision && near(p, now) && surfaceValid(now) === true;
}
function collisionPart(r, block) {
    return r.kind === 'surface' && collision106ById.has(r.definition) && block.typeId.startsWith(r.definition + '_body_');
}
function syncCollision(r) {
    const bounds = collision106ById.get(r.definition);
    if (!bounds || r.kind !== 'surface')
        return;
    const height = surfaceHeight(safeBlock(r));
    if (!height)
        return;
    const facing = directionByFacing[facingFromYaw(r.yaw ?? yaw[r.direction] ?? 0)];
    for (const [level, position] of occupiedCells(r).entries()) {
        const block = safeBlock(r, position);
        if (!block || !(empty(block) || collisionPart(r, block)))
            continue;
        const part = collisionSlice(bounds, height, level) ? collisionPartId(r.definition, height, level) : 'minecraft:air';
        if (block.typeId !== part || (part !== 'minecraft:air' && block.permutation.getState('minecraft:cardinal_direction') !== facing)) {
            block.setPermutation(BlockPermutation.resolve(part, part === 'minecraft:air' ? undefined : { 'minecraft:cardinal_direction': facing }));
        }
    }
}
/** undefined means unloaded; it must never be treated as missing support. */
function surfaceValid(r) {
    if (r.mount === 'ceiling')
        return ceilingFits(r);
    if (isPanel(r))
        return adFits(r);
    const b = safeBlock(r);
    if (!b)
        return undefined;
    if (r.kind === 'solid090') {
        const spec = nativeSpec(r);
        if (!spec || spec.kind !== 'solid')
            return false;
        if (r.nativePending)
            return undefined;
        const cells = occupiedCells(r);
        let missing = false, invalid = false;
        for (const [i, p] of cells.entries()) {
            const part = safeBlock(r, p);
            if (!part) {
                missing = true;
                continue;
            }
            if (part.typeId !== patch090PartId(spec, nativePartIndex(spec, i, r.nativeFacing === 'reversed', r.direction)) || part.permutation.getState('minecraft:cardinal_direction') !== nativeDirection(r))
                invalid = true;
        }
        const wall = tradeById.get(r.definition)?.wallOnly;
        for (const cell of nativeSupports(r)) {
            const support = safeBlock(r, cell);
            if (!support)
                missing = true;
            else if (wall ? !isWallSupport(support) : !supportsNative(r, support))
                invalid = true;
        }
        return missing ? undefined : !invalid;
    }
    if (r.kind === 'appliance') {
        if (surfaceHeight(b) !== 1)
            return false;
        for (const [i, p] of applianceCells(r).entries()) {
            const part = safeBlock(r, p);
            if (!part)
                return undefined;
            if (part.typeId !== (i === 0 ? r.definition : r.definition + '_upper') || part.permutation.getState('minecraft:cardinal_direction') !== r.direction)
                return false;
        }
        return true;
    }
    const footprint = patch085MultiGrid.get(r.definition);
    if (footprint) {
        if (r.kind !== 'surface' || r.native)
            return false;
        const supports = multiSupports(r);
        if (supports.length !== footprint.footprint.width * footprint.footprint.depth)
            return false;
        let unknown = false;
        const top = surfaceHeight(b);
        if (!top)
            return false;
        for (const p of supports) {
            const support = same(p, r.support) ? b : safeBlock(r, p);
            if (!support) {
                unknown = true;
                continue;
            }
            if (surfaceHeight(support) !== top)
                return false;
        }
        const height = Math.max(1, Math.ceil(scenarioById.get(r.definition)?.height ?? 1));
        for (const support of supports)
            for (let level = 1; level <= height; level++) {
                const cell = safeBlock(r, add(support, { x: 0, y: level, z: 0 }));
                if (!cell) {
                    unknown = true;
                    continue;
                }
                if (!empty(cell))
                    return false;
            }
        if (unknown)
            return undefined;
        return !overlaps(r);
    }
    if (!surfaceHeight(b))
        return false;
    const above = safeBlock(r, anchor(r));
    if (!above)
        return undefined;
    if (r.native)
        return above.typeId === id(tray.key) && !overlaps(r);
    for (const p of occupiedCells(r)) {
        const b = safeBlock(r, p);
        if (!b)
            return undefined;
        if (!empty(b) && !collisionPart(r, b))
            return false;
    }
    return !overlaps(r);
}
export function ceilingSupports(r) { const right = rights[r.direction]; return right ? [r.support, add(r.support, right)] : []; }
const placementMessages = {
    unloaded: ['区块尚未加载，请稍后重试。', 'A required chunk is not loaded. Try again shortly.'],
    support: ['缺少支撑，请检查摆件所需的地面、台面或墙面。', 'Missing support. Check the required floor, surface, or wall.'],
    below: ['天花板下方被占用，请清空悬挂位置。', 'Clear the space below the ceiling.'],
    above: ['上方空间不足。', 'Not enough space above the fixture.'],
    occupied: ['前方被占用，请留出完整摆放空间。', 'Placement space is occupied. Clear the area in front.'],
};
function placementAllowed(p, r, supports, validSupport) {
    const positions = occupiedCells(r);
    const bases = supports.map(pos => safeBlock(r, pos));
    const cells = positions.map(pos => safeBlock(r, pos));
    const reason = bases.some(b => !b) || cells.some(b => !b) ? 'unloaded'
        : bases.some(b => !validSupport(b)) ? 'support'
            : r.mount === 'ceiling' && cells.some(b => !empty(b)) ? 'below'
                : !isPanel(r) && cells.some((b, i) => !empty(b) && (r.mount === 'ceiling' || positions[i].y > r.support.y + 1)) ? 'above'
                    : cells.some(b => !empty(b)) || overlaps(r) ? 'occupied' : undefined;
    if (!reason)
        return true;
    const [zh, en] = placementMessages[reason];
    io.notify(p, zh, en);
    return false;
}
function ceilingFits(r) {
    if (r.definition !== id(ceilingDisplayKey) || r.kind !== 'surface' || r.native)
        return false;
    const support = ceilingSupports(r);
    if (support.length !== 2)
        return false;
    for (const p of support) {
        const b = safeBlock(r, p);
        if (!b)
            return undefined;
        if (!isWallSupport(b))
            return false;
    }
    for (const p of occupiedCells(r)) {
        const b = safeBlock(r, p);
        if (!b)
            return undefined;
        if (!empty(b))
            return false;
    }
    return !overlaps(r);
}
function createCeiling(p, block) {
    const c = io.inventory(p), selected = p.selectedSlotIndex, definition = id(ceilingDisplayKey);
    if (!c || c.getItem(selected)?.typeId !== definition)
        return;
    const angle = screenYaw(definition, { x: block.location.x + .5, z: block.location.z + .5 }, p.location, p.getRotation().y);
    const r = { version: 1, uid: '', revision: 0, dimension: block.dimension.id, support: { ...block.location }, kind: 'surface', mount: 'ceiling', definition, direction: 'south', native: false, slots: [], yaw: angle };
    // facingFromYaw is the same client contract used by the final display.
    r.direction = { 1: 'north', 2: 'east', 3: 'south', 4: 'west' }[facingFromYaw(angle)];
    if (!near(p, r) || !placementAllowed(p, r, ceilingSupports(r), isWallSupport))
        return;
    const before = io.snapshot(c), plan = isCreative(p) ? { ok: true, slots: before.slots } : planServe(before.slots, selected, definition);
    if (!plan.ok)
        return;
    try {
        r.uid = unique();
        save(r);
        io.commit(c, before, plan.slots);
        synchronize(r);
    }
    catch (error) {
        restore(c, before);
        if (records.has(r.uid))
            removeDecor(r, false);
        throw error;
    }
}
function isPanel(r) { return r.kind === 'ad' || r.kind === 'digital_ad' || !!r.wallFace; }
function panelSize(r) {
    if (r.kind === 'digital_ad') {
        const d = digitalById.get(r.definition);
        return d ? [d.width, d.height] : [0, 0];
    }
    if (r.kind === 'ad') {
        const ad = advertisements.find(a => a.key === r.art);
        return ad ? adSize(ad, r.size ?? 0) : [0, 0];
    }
    return [1, 1];
}
function posterCells(r) {
    const [w, h] = panelSize(r), right = rights[r.wallFace ?? r.direction];
    if (!right)
        return [];
    const cells = [];
    for (let x = 0; x < w; x++)
        for (let y = 0; y < h; y++)
            cells.push(add(add(r.support, right, x), { x: 0, y: 1, z: 0 }, y));
    return cells;
}
function occupiedCells(r) {
    if (r.mount === 'ceiling')
        return ceilingSupports(r).flatMap(p => [add(p, { x: 0, y: -1, z: 0 }), add(p, { x: 0, y: -2, z: 0 })]);
    if (isPanel(r)) {
        const n = normals[r.wallFace ?? r.direction];
        return n ? posterCells(r).map(p => add(p, n)) : [];
    }
    if (r.kind === 'appliance')
        return applianceCells(r);
    if (r.kind === 'solid090') {
        const spec = nativeSpec(r);
        if (!spec)
            return [];
        return patch090Cells(spec, nativeBase(r), r.direction, r.nativeGrid !== 1);
    }
    const footprint = patch085MultiGrid.get(r.definition);
    if (footprint) {
        const height = Math.max(1, Math.ceil(scenarioById.get(r.definition)?.height ?? 1));
        return multiSupports(r).flatMap(s => Array.from({ length: height }, (_, i) => add(s, { x: 0, y: i + 1, z: 0 })));
    }
    // Catalog heights are integral; full/slab/stair tops occupy the same cells.
    // Never read every other record's support (possibly unloaded) for an overlap test.
    const count = Math.max(1, Math.ceil(scenarioById.get(r.definition)?.height ?? 1));
    return Array.from({ length: count }, (_, i) => add(r.support, { x: 0, y: i + 1, z: 0 }));
}
function nativeSupports(r) {
    const cells = occupiedCells(r);
    if (tradeById.get(r.definition)?.wallOnly)
        return cells.map(p => add(p, normals[r.direction], -1));
    return cells.filter(p => p.y === r.support.y + 1).map(p => add(p, { x: 0, y: -1, z: 0 }));
}
function overlaps(r) {
    return occupiedCells(r).some(p => { for (const uid of occupancy.get(cellKey(r.dimension, p)) ?? [])
        if (uid !== r.uid)
            return true; return false; });
}
export function adFits(r) {
    const cells = posterCells(r), n = normals[r.wallFace ?? r.direction];
    if (!cells.length || !n)
        return false;
    for (const p of cells) {
        const wall = safeBlock(r, p), front = safeBlock(r, add(p, n));
        if (!wall || !front)
            return undefined;
        if (!isWallSupport(wall) || !empty(front))
            return false;
    }
    return !overlaps(r);
}
function visuals(r) { return dim(r).getEntities({ families: ['mcpe_food_display'], location: r.support, maxDistance: 8 }).filter(e => e.getDynamicProperty('mcpe_food:owner') === r.uid); }
function visual(r, type, part, index, position, entities) {
    const existing = entities.filter(e => e.isValid && e.getDynamicProperty('mcpe_food:part') === part && e.typeId === type);
    const facing = r.wallFace || r.kind === 'digital_ad' ? -(yaw[r.wallFace ?? r.direction] ?? 0) : r.yaw ?? yaw[r.direction] ?? 0;
    const code = isPanel(r) && type !== 'mcpe_food:advert_display' ? displayFacing(r.wallFace ?? r.direction) : facingFromYaw(facing);
    const found = existing.shift();
    const entity = found ?? dim(r).spawnEntity(type, position, { spawnEvent: laptopSpawnEvent(index, code) });
    if (!found)
        entities.push(entity);
    for (const duplicate of existing)
        duplicate.remove();
    if (entity.getDynamicProperty('mcpe_food:owner') !== r.uid)
        entity.setDynamicProperty('mcpe_food:owner', r.uid);
    if (entity.getDynamicProperty('mcpe_food:part') !== part)
        entity.setDynamicProperty('mcpe_food:part', part);
    if (entity.getProperty('mcpe_food:index') !== index)
        entity.setProperty('mcpe_food:index', index);
    if (type === 'mcpe_food:surface_display' && !r.wallFace) {
        const device = electronicsById.get(r.definition) ?? scenarioById.get(r.definition) ?? [...restaurantAccessories, ...lifestyleItems].find(d => id(d.key) === r.definition);
        const shape = device ? device.key : r.kind === 'tray' || /chopsticks|table_knife|fork|spoon/.test(r.definition) ? 'flat' : /wine_glass|hotpot|bottle/.test(r.definition) ? 'tall' : 'medium';
        // Refresh the selection box of displays that survived the 0.8.5 upgrade.
        const shapeRevision = shape === 'icu_bed' ? 'icu_bed:2' : shape;
        if (entity.getDynamicProperty('mcpe_food:shape') !== shapeRevision) {
            entity.triggerEvent(`mcpe_food:shape_${shape}`);
            entity.setDynamicProperty('mcpe_food:shape', shapeRevision);
        }
    }
    if (r.kind === 'ad' && entity.getProperty('mcpe_food:size') !== (r.size ?? 0))
        entity.setProperty('mcpe_food:size', r.size ?? 0);
    if (entity.getProperty('mcpe_food:display_facing') !== code)
        entity.setProperty('mcpe_food:display_facing', code);
    if (!same(entity.location, position))
        entity.teleport(position);
    return entity;
}
export function synchronize(r) {
    if (r.kind === 'solid090' && r.nativePending && !repairNative(r))
        return;
    if (surfaceValid(r) === true)
        synchronizeValidated(r);
}
/** Only call after successful support validation in the same synchronous operation. */
function synchronizeValidated(r) {
    if (r.kind === 'appliance')
        return;
    if (r.kind === 'solid090') {
        if (basketIds.includes(r.definition))
            syncBasket(r);
        syncSolidWhole(r);
        syncSolidSlots(r);
        syncSolidSeats(r);
        return;
    }
    syncCollision(r);
    const wanted = new Set(), entities = visuals(r);
    if (r.mount === 'ceiling') {
        const right = rights[r.direction];
        visual(r, 'mcpe_food:surface_display', 'base', surfaceIndex.get(r.definition), add({ x: r.support.x + .5, y: r.support.y - 2, z: r.support.z + .5 }, right, .5), entities);
        wanted.add('base');
    }
    else if (r.kind === 'digital_ad') {
        const d = digitalById.get(r.definition);
        const n = normals[r.direction], right = rights[r.direction];
        visual(r, 'mcpe_food:digital_ad_display', 'screen', wallScreens.indexOf(d), add(add({ x: r.support.x + .5, y: r.support.y, z: r.support.z + .5 }, right, (d.width - 1) / 2), n, .505), entities);
        wanted.add('screen');
    }
    else if (r.wallFace) {
        const n = normals[r.wallFace];
        visual(r, 'mcpe_food:surface_display', 'base', surfaceIndex.get(id(wallById.get(r.definition))), add({ x: r.support.x + .5, y: r.support.y, z: r.support.z + .5 }, n, .505), entities);
        wanted.add('base');
    }
    else if (r.kind === 'ad') {
        const ad = advertisements.find(a => a.key === r.art);
        const [w] = adSize(ad, r.size ?? 0), n = normals[r.direction], right = rights[r.direction];
        const p = add(add({ x: r.support.x + .5, y: r.support.y, z: r.support.z + .5 }, right, (w - 1) / 2), n, .521);
        visual(r, 'mcpe_food:advert_display', 'poster', advertisements.indexOf(ad), p, entities);
        wanted.add('poster');
    }
    else {
        const height = surfaceHeight(safeBlock(r)), p = surfaceCenter(r, height);
        if (!r.native) {
            const index = surfaceIndex.get(r.definition === id('table_number_sign') ? id(numberKey(validTableNumber(r.tableNumber) ? r.tableNumber : 8)) : r.definition);
            if (index === undefined)
                throw new Error('Unknown surface visual');
            visual(r, 'mcpe_food:surface_display', 'base', index, p, entities);
            wanted.add('base');
        }
        if (r.kind === 'clothing_rack') {
            const spec = rackById.get(r.definition);
            for (let slot = 0; slot < spec.capacity; slot++) {
                const key = r.slots[slot];
                if (!key)
                    continue;
                const index = clothingVisuals.findIndex(v => id(v.key) === key && v.pose === spec.pose && v.slot === slot);
                if (index < 0)
                    throw new Error('Unknown garment pose');
                visual(r, 'mcpe_food:clothing_display', `garment${slot}`, index, p, entities);
                wanted.add(`garment${slot}`);
            }
        }
        if (r.kind === 'tray')
            for (let slot = 0; slot < 3; slot++) {
                const key = r.slots[slot];
                if (!key)
                    continue;
                const index = trayFoods.findIndex(f => id(f.key) === key);
                if (index < 0)
                    throw new Error('Unknown tray food');
                const angle = (yaw[r.direction] ?? 0) * Math.PI / 180, offset = (slot - 1) * 4.6 / 16;
                visual(r, 'mcpe_food:tray_food_display', `slot${slot}`, index, { x: p.x + Math.cos(angle) * offset, y: p.y, z: p.z - Math.sin(angle) * offset }, entities);
                wanted.add(`slot${slot}`);
            }
    }
    for (const e of entities)
        if (e.isValid && !wanted.has(String(e.getDynamicProperty('mcpe_food:part'))))
            e.remove();
}
function restore(c, before) { before.originals.forEach((s, i) => c.setItem(i, s)); }
function change(p, old, next, plan) {
    if (!plan.ok) {
        io.notify(p, '背包空间不足或手持物已变化。', 'Inventory full or held item changed.');
        return false;
    }
    const c = io.inventory(p);
    if (!c || locks.has(old.uid) || !assertCurrent(p, old))
        return false;
    const before = io.snapshot(c);
    locks.add(old.uid);
    try {
        io.commit(c, before, plan.slots);
        save(next);
        synchronize(next);
        return true;
    }
    catch (error) {
        restore(c, before);
        save(old);
        try {
            synchronize(old);
        }
        catch { }
        throw error;
    }
    finally {
        locks.delete(old.uid);
    }
}
function drops(r) {
    if (r.kind === 'ad')
        return [id(r.art)];
    if (r.kind === 'clothing_rack' || r.kind === 'solid090')
        return [r.definition, ...r.slots.filter((s) => !!s)];
    if (r.kind === 'tray')
        return [id(tray.key), ...r.slots.filter((s) => !!s)];
    const serving = foodByServing.get(r.definition);
    return serving ? [id(serving.vessel.key), id(serving.food.key)] : [r.definition];
}
export function removeDecor(requested, drop, collecting = false) {
    const r = records.get(requested.uid);
    if (!r || locks.has(r.uid))
        return;
    locks.add(r.uid);
    const spawned = [], changed = [];
    try {
        if ((r.kind === 'solid090' || collision106ById.has(r.definition)) && occupiedCells(r).some(p => !safeBlock(r, p)))
            return;
        if (r.kind === 'appliance') {
            const cells = applianceCells(r);
            for (const child of [...records.values()])
                if (child.uid !== r.uid && child.dimension === r.dimension && ((child.kind !== 'ad' && cells.some(p => same(p, child.support))) || (isPanel(child) && posterCells(child).some(p => cells.some(c => same(p, c))))))
                    removeDecor(child, drop);
        }
        if (drop || (r.manuscript && !collecting))
            for (const key of drops(r))
                spawned.push(dim(r).spawnItem(r.manuscript ? restorePublication(key, r.manuscript) : new ItemStack(key), { x: r.support.x + .5, y: r.support.y + (r.mount === 'ceiling' ? -1 : 1), z: r.support.z + .5 }));
        if (r.kind === 'appliance')
            for (const [i, p] of applianceCells(r).entries()) {
                const block = safeBlock(r, p);
                if (block?.typeId === (i === 0 ? r.definition : r.definition + '_upper')) {
                    changed.push({ block, permutation: block.permutation });
                    block.setPermutation(BlockPermutation.resolve('minecraft:air'));
                }
            }
        if (r.kind === 'solid090') {
            const spec = nativeSpec(r);
            if (spec)
                for (const p of occupiedCells(r)) {
                    const block = safeBlock(r, p);
                    if (block && nativeOwned(spec.key, block.typeId)) {
                        changed.push({ block, permutation: block.permutation });
                        if (tradeSupportIds.includes(block.typeId) || rackIds.has(r.definition)) {
                            for (const uid of breakOwners.get(cellKey(r.dimension, p)) ?? [])
                                if (uid !== r.uid)
                                    dirtyOwners.add(uid);
                        }
                        block.setPermutation(BlockPermutation.resolve('minecraft:air'));
                    }
                }
        }
        if (collision106ById.has(r.definition))
            for (const p of occupiedCells(r)) {
                const block = safeBlock(r, p);
                if (block && collisionPart(r, block)) {
                    changed.push({ block, permutation: block.permutation });
                    block.setPermutation(BlockPermutation.resolve('minecraft:air'));
                }
            }
        if (r.native && safeBlock(r, anchor(r))?.typeId === id(tray.key))
            safeBlock(r, anchor(r)).setPermutation(BlockPermutation.resolve('minecraft:air'));
        world.setDynamicProperty(storageKey(r));
        forgetRecord(r.uid);
        for (const e of visuals(r))
            e.remove();
    }
    catch (error) {
        for (const e of spawned)
            if (e.isValid)
                e.remove();
        for (const c of changed)
            c.block.setPermutation(c.permutation);
        if (r.kind === 'tray' && r.native && safeBlock(r, anchor(r)))
            safeBlock(r, anchor(r)).setPermutation(BlockPermutation.resolve(id(tray.key), { 'minecraft:cardinal_direction': r.direction }));
        save(r);
        throw error;
    }
    finally {
        locks.delete(r.uid);
    }
}
async function trayMenu(p, r) {
    if (!click(p, r.uid))
        return;
    const token = io.sessions.begin(p.id);
    if (token === undefined)
        return;
    const c = io.inventory(p), slotIndex = p.selectedSlotIndex, hand = c?.getItem(slotIndex), food = hand && foodById.get(hand.typeId), english = p.hasTag('food_english');
    try {
        if (hand && !trayFoods.some(f => id(f.key) === hand.typeId)) {
            io.notify(p, '托盘只接受盘装料理和盘装展示配菜。', 'This tray accepts plate dishes and display platters.');
            return;
        }
        const form = new ActionFormData().title(english ? 'Three Dish Tray' : '三菜连体托盘').body(hand ? (english ? 'Select an empty plate.' : '选择一个空盘盛装。') : (english ? 'Select a dish to take.' : '选择一道料理取回。'));
        for (let i = 0; i < 3; i++) {
            const entry = r.slots[i], info = entry && foodById.get(entry);
            form.button(`${(english ? ['Left', 'Middle', 'Right'] : ['左盘', '中盘', '右盘'])[i]} · ${info ? (english ? info.en : info.zh) : (english ? 'Empty' : '空盘')}`);
        }
        const response = await form.show(p), i = response.selection;
        if (response.canceled || i === undefined || i < 0 || i > 2 || !io.sessions.claim(p.id, token) || !assertCurrent(p, r))
            return;
        if (p.selectedSlotIndex !== slotIndex)
            return;
        const current = c?.getItem(slotIndex);
        if (current?.typeId !== hand?.typeId)
            return;
        const next = copy(r);
        next.revision++;
        let plan;
        if (food && hand) {
            if (r.slots[i])
                return;
            plan = planServe(io.snapshot(c).slots, slotIndex, hand.typeId);
            next.slots[i] = hand.typeId;
        }
        else {
            const item = r.slots[i];
            if (!item)
                return;
            plan = planInsert(io.snapshot(c).slots, item, 1, new ItemStack(item).maxAmount);
            next.slots[i] = null;
        }
        change(p, r, next, plan);
    }
    finally {
        io.sessions.finish(p.id, token);
    }
}
/** Plans every refund before committing anything. No await occurs inside the write phase. */
async function clothingMenu(p, r) {
    if (!click(p, r.uid) || !assertCurrent(p, r))
        return;
    const c = io.inventory(p), selected = p.selectedSlotIndex, hand = c?.getItem(selected), spec = rackById.get(r.definition);
    if (!c || !spec)
        return;
    const garment = hand && clothingById.get(hand.typeId);
    if (hand && (!garment || (!spec.allowHat && garment.style === 'hat'))) {
        io.notify(p, '此展示架不接受该物品。', 'This rack does not accept that item.');
        return;
    }
    const token = io.sessions.begin(p.id);
    if (token === undefined)
        return;
    try {
        const form = new ActionFormData().title('服装陈列 / Clothing Display').body(hand ? '选择空槽放入1件服装。' : '选择服装取回，或收回整架。');
        for (let i = 0; i < spec.capacity; i++)
            form.button(`${i + 1} · ${clothingById.get(r.slots[i] ?? '')?.zh ?? '空槽 / Empty'}`);
        if (!hand)
            form.button('收回整架（返还全部服装） / Collect rack');
        const response = await form.show(p), choice = response.selection;
        if (response.canceled || choice === undefined || !Number.isInteger(choice) || choice < 0 || choice > spec.capacity || p.selectedSlotIndex !== selected || c.getItem(selected)?.typeId !== hand?.typeId || !io.sessions.claim(p.id, token) || !assertCurrent(p, r))
            return;
        if (choice === spec.capacity) {
            if (hand || locks.has(r.uid))
                return;
            const before = io.snapshot(c);
            let slots = before.slots;
            for (const key of [...r.slots.filter((k) => !!k), ...(!isCreative(p) ? [r.definition] : [])]) {
                const plan = planInsert(slots, key, 1, new ItemStack(key).maxAmount);
                if (!plan.ok) {
                    io.notify(p, '背包不足，展示架与服装保持原状。', 'Inventory full; rack and clothing unchanged.');
                    return;
                }
                slots = plan.slots;
            }
            try {
                io.commit(c, before, slots);
                removeDecor(r, false);
            }
            catch (error) {
                restore(c, before);
                throw error;
            }
            return;
        }
        const next = copy(r);
        next.revision++;
        let plan;
        if (hand) {
            if (r.slots[choice])
                return;
            plan = planServe(io.snapshot(c).slots, selected, hand.typeId);
            next.slots[choice] = hand.typeId;
        }
        else {
            const key = r.slots[choice];
            if (!key)
                return;
            plan = planInsert(io.snapshot(c).slots, key, 1, new ItemStack(key).maxAmount);
            next.slots[choice] = null;
        }
        change(p, r, next, plan);
    }
    finally {
        io.sessions.finish(p.id, token);
    }
}
async function numberMenu(p, r) {
    if (!click(p, r.uid) || !assertCurrent(p, r))
        return;
    const c = io.inventory(p);
    if (!c || c.getItem(p.selectedSlotIndex))
        return;
    const token = io.sessions.begin(p.id);
    if (token === undefined)
        return;
    const english = p.hasTag('food_english'), empty = () => !c.getItem(p.selectedSlotIndex);
    try {
        const choice = await new ActionFormData().title(english ? 'Table Number' : '桌号牌').button(english ? 'Change number' : '修改号码').button(english ? 'Collect sign' : '收回桌号牌').show(p);
        if (choice.canceled || !assertCurrent(p, r) || !empty())
            return;
        if (choice.selection === 1) {
            if (!io.sessions.claim(p.id, token))
                return;
            const plan = planInsert(io.snapshot(c).slots, r.definition, 1, new ItemStack(r.definition).maxAmount);
            if (!plan.ok)
                return;
            const before = io.snapshot(c);
            try {
                io.commit(c, before, plan.slots);
                removeDecor(r, false);
            }
            catch (error) {
                restore(c, before);
                throw error;
            }
            return;
        }
        if (choice.selection !== 0)
            return;
        const n = validTableNumber(r.tableNumber) ? r.tableNumber : 8, digits = Array.from({ length: 10 }, (_, i) => String(i));
        const response = await new ModalFormData().title(english ? 'Table 01–99' : '桌号01—99').dropdown(english ? 'Tens' : '十位', digits, { defaultValueIndex: Math.floor(n / 10) }).dropdown(english ? 'Units' : '个位', digits, { defaultValueIndex: n % 10 }).show(p);
        if (response.canceled || !assertCurrent(p, r) || !empty() || !io.sessions.claim(p.id, token))
            return;
        const [t, u] = response.formValues ?? [];
        if (typeof t !== 'number' || typeof u !== 'number' || !Number.isInteger(t) || !Number.isInteger(u) || t < 0 || t > 9 || u < 0 || u > 9)
            return;
        const number = t * 10 + u;
        if (!validTableNumber(number)) {
            io.notify(p, '桌号必须是01至99。', 'Choose a number from 01 to 99.');
            return;
        }
        const next = copy(r);
        next.tableNumber = number;
        next.revision++;
        change(p, r, next, { ok: true, slots: io.snapshot(c).slots });
    }
    finally {
        io.sessions.finish(p.id, token);
    }
}
async function staticMenu(p, r) {
    if (!click(p, r.uid) || !assertCurrent(p, r))
        return;
    const c = io.inventory(p), selected = p.selectedSlotIndex;
    if (!c || c.getItem(selected))
        return;
    const token = io.sessions.begin(p.id);
    if (token === undefined)
        return;
    const peel = basketIds.includes(r.definition) && r.slots.length > 0;
    try {
        const response = await new ActionFormData().title('收回摆件 / Collect display').button(peel ? '取下顶层 / Take top tier' : '收回 / Collect').show(p);
        if (response.canceled || response.selection !== 0 || p.selectedSlotIndex !== selected || c.getItem(selected) || !io.sessions.claim(p.id, token) || !assertCurrent(p, r))
            return;
        const item = peel ? r.slots.at(-1) : r.definition;
        const before = io.snapshot(c), plan = isCreative(p) ? { ok: true, slots: before.slots } : planInsert(before.slots, item, 1, new ItemStack(item).maxAmount);
        if (!plan.ok)
            return;
        if (peel) {
            const next = copy(r);
            next.revision++;
            next.slots.pop();
            change(p, r, next, plan);
            return;
        }
        try {
            io.commit(c, before, plan.slots);
            removeDecor(r, false);
        }
        catch (error) {
            restore(c, before);
            throw error;
        }
    }
    finally {
        io.sessions.finish(p.id, token);
    }
}
function createWall(p, block, definition, face) {
    if (!p.isValid || !normals[face])
        return;
    const c = io.inventory(p), selected = p.selectedSlotIndex;
    if (!c || c.getItem(selected)?.typeId !== definition)
        return;
    const r = { version: 1, uid: '', revision: 0, dimension: block.dimension.id, support: { ...block.location }, kind: digitalById.has(definition) ? 'digital_ad' : 'surface', definition, direction: face, native: false, slots: [], ...(digitalById.has(definition) ? {} : { wallFace: face }) };
    if (!near(p, r) || !placementAllowed(p, r, posterCells(r), isWallSupport))
        return;
    const before = io.snapshot(c), plan = isCreative(p) ? { ok: true, slots: before.slots } : planServe(before.slots, selected, definition);
    if (!plan.ok)
        return;
    try {
        r.uid = unique();
        save(r);
        io.commit(c, before, plan.slots);
        synchronize(r);
    }
    catch (error) {
        restore(c, before);
        if (records.has(r.uid))
            removeDecor(r, false);
        throw error;
    }
}
function surfaceInteract(p, r) {
    if (r.kind === 'solid090')
        return solid090Interact(p, r);
    if (r.kind === 'clothing_rack')
        return clothingMenu(p, r);
    if (r.definition === id(linuxComputerKey) && !p.isSneaking)
        return linuxDesktopMenu(p, r);
    if (scenarioById.has(r.definition) || r.wallFace || r.kind === 'digital_ad' || ['mcpe_food:landscape_frame', 'mcpe_food:table_clock'].includes(r.definition))
        return staticMenu(p, r);
    if (!click(p, r.uid) || !assertCurrent(p, r))
        return;
    const c = io.inventory(p);
    if (!c)
        return;
    const hand = c.getItem(p.selectedSlotIndex), served = foodByServing.get(r.definition), next = copy(r);
    next.revision++;
    if (served) {
        if (hand)
            return;
        next.definition = id(served.vessel.key);
        change(p, r, next, planInsert(io.snapshot(c).slots, id(served.food.key), 1, new ItemStack(id(served.food.key)).maxAmount));
        return;
    }
    const vessel = vesselByKey.get(r.definition.replace('mcpe_food:', '')), food = hand && foodById.get(hand.typeId);
    if (!vessel || !food || !compatibleVessels(food).some(v => v.key === vessel.key))
        return;
    next.definition = id(servingKey(food, vessel.key));
    change(p, r, next, planServe(io.snapshot(c).slots, p.selectedSlotIndex, hand.typeId));
}
async function linuxDesktopMenu(p, r) {
    const c = io.inventory(p), selected = p.selectedSlotIndex;
    if (!c || c.getItem(selected) || !click(p, r.uid) || !assertCurrent(p, r))
        return;
    const playerId = p.id, token = io.sessions.begin(playerId);
    if (token === undefined)
        return;
    const started = system.currentTick;
    try {
        await showLinuxDesktop(p, () => p.isValid && io.sessions.isActive(playerId, token) &&
            system.currentTick - started < 6000 && p.selectedSlotIndex === selected && !c.getItem(selected) && assertCurrent(p, r));
    }
    finally {
        io.sessions.finish(playerId, token);
    }
}
async function posterMenu(p, r, placing = false) {
    if (!placing && !click(p, r.uid))
        return;
    const token = io.sessions.begin(p.id);
    if (token === undefined)
        return;
    const ad = advertisements.find(a => a.key === r.art), c = io.inventory(p), selected = p.selectedSlotIndex, english = p.hasTag('food_english');
    if (!c) {
        io.sessions.finish(p.id, token);
        return;
    }
    try {
        const form = new ActionFormData().title(english ? ad.en : ad.zh).body(english ? 'Choose size; the clicked wall block is the lower-left anchor.' : '选择尺寸；点击的墙面方块是画面左下角。');
        for (let s = 0; s < 3; s++) {
            const [w, h] = adSize(ad, s);
            form.button(`${(english ? ['Small', 'Medium', 'Large'] : ['小', '中', '大'])[s]} · ${w}×${h}`);
        }
        if (!placing)
            form.button(english ? 'Take back' : '收回广告画');
        const response = await form.show(p), choice = response.selection;
        if (response.canceled || choice === undefined || !io.sessions.claim(p.id, token) || !near(p, r))
            return;
        if (!placing && !assertCurrent(p, r))
            return;
        if (choice === 3 && !placing) {
            const plan = planInsert(io.snapshot(c).slots, id(ad.key), 1, new ItemStack(id(ad.key)).maxAmount);
            if (!plan.ok) {
                io.notify(p, '背包已满，广告画保持原状。', 'Inventory full; the poster stays.');
                return;
            }
            const before = io.snapshot(c);
            try {
                io.commit(c, before, plan.slots);
                removeDecor(r, false);
            }
            catch (error) {
                restore(c, before);
                throw error;
            }
            return;
        }
        if (choice < 0 || choice > 2)
            return;
        const next = copy(r);
        next.size = choice;
        next.revision++;
        if (!placementAllowed(p, next, posterCells(next), isWallSupport))
            return;
        if (placing) {
            if (p.selectedSlotIndex !== selected || c.getItem(selected)?.typeId !== id(ad.key))
                return;
            const before = io.snapshot(c), plan = isCreative(p) ? { ok: true, slots: before.slots } : planServe(before.slots, selected, id(ad.key));
            if (!plan.ok)
                return;
            try {
                next.uid = unique();
                io.commit(c, before, plan.slots);
                save(next);
                synchronize(next);
            }
            catch (error) {
                restore(c, before);
                if (records.has(next.uid))
                    removeDecor(next, false);
                throw error;
            }
        }
        else
            change(p, r, next, { ok: true, slots: io.snapshot(c).slots });
    }
    finally {
        io.sessions.finish(p.id, token);
    }
}
function direction(p) { const angle = ((p.getRotation().y % 360) + 360) % 360; return angle < 45 || angle >= 315 ? 'south' : angle < 135 ? 'west' : angle < 225 ? 'north' : 'east'; }
function createSurface(p, support, definition) {
    const height = surfaceHeight(support), c = io.inventory(p);
    if (definition === id(ceilingDisplayKey) || scenarioById.get(definition)?.wallOnly || !c)
        return;
    const r = { version: 1, uid: '', revision: 0, dimension: support.dimension.id, support: { ...support.location }, kind: rackById.has(definition) ? 'clothing_rack' : definition === id(tray.key) ? 'tray' : 'surface', definition, direction: direction(p), native: definition === id(tray.key) && height === 1, slots: Array.from({ length: rackById.get(definition)?.capacity ?? 3 }, () => null) };
    r.yaw = screenYaw(definition, { x: support.location.x + .5, z: support.location.z + .5 }, p.location, p.getRotation().y);
    if (patch090ById.get(definition)?.placementFront === 180)
        r.modelRevision = 1;
    if ((patch085ById.has(definition) || patch090ById.has(definition)) && r.yaw !== undefined)
        r.direction = directionByFacing[facingFromYaw(r.yaw)] ?? r.direction;
    const bases = patch085MultiGrid.has(definition) ? multiSupports(r) : [r.support];
    if (!near(p, r) || !placementAllowed(p, r, bases, b => height > 0 && surfaceHeight(b) === height))
        return;
    const before = io.snapshot(c), plan = isCreative(p) ? { ok: true, slots: before.slots } : planServe(before.slots, p.selectedSlotIndex, definition);
    if (!plan.ok)
        return;
    // Publish the owner first: an engine onPlace callback must reuse this same
    // instance rather than creating a second persistent tray at the same anchor.
    try {
        r.uid = unique();
        save(r);
        if (r.native)
            support.dimension.getBlock(add(support.location, { x: 0, y: 1, z: 0 })).setPermutation(BlockPermutation.resolve(definition, { 'minecraft:cardinal_direction': r.direction }));
        io.commit(c, before, plan.slots);
        synchronize(r);
    }
    catch (error) {
        restore(c, before);
        if (records.has(r.uid))
            removeDecor(r, false);
        if (r.native)
            support.dimension.getBlock(add(support.location, { x: 0, y: 1, z: 0 }))?.setPermutation(BlockPermutation.resolve('minecraft:air'));
        throw error;
    }
}
export function nativeTray(block) {
    const support = block.below(), previous = recordForSupport(block.dimension.id, support.location);
    if (previous)
        return previous;
    const r = { version: 1, uid: unique(), revision: 0, dimension: block.dimension.id, support: { ...support.location }, kind: 'tray', definition: id(tray.key), direction: String(block.permutation.getState('minecraft:cardinal_direction') ?? 'north'), native: true, slots: [null, null, null] };
    save(r);
    return r;
}
export function applianceCells(r) { return Array.from({ length: refrigeratorById.get(r.definition)?.height ?? 1 }, (_, i) => add(r.support, { x: 0, y: 1, z: 0 }, i + 1)); }
function slotVisualIndex(key) {
    if (cityDisplayKeys.has(key.slice('mcpe_food:'.length)) || tradeById.get(key)?.mount === 'top')
        return undefined;
    const direct = surfaceIndex.get(key) ?? surfaceIndex.get(id('slot_icon_' + key.replace('mcpe_food:', '')));
    if (direct !== undefined)
        return direct;
    const food = foodById.get(key);
    return food ? surfaceIndex.get(id(servingKey(food, food.vessel))) : adById.has(key) ? advertisements.findIndex(d => id(d.key) === key) : undefined;
}
// Wall records store the backing block. Mesh and collision share the offset cell in front.
function nativeSpec(r) {
    return r.wideBoard ? boardByItem.get(r.definition) : patch090ById.get(r.definition);
}
function nativeBase(r) {
    return tradeById.get(r.definition)?.wallOnly ? add(add(r.support, normals[r.direction]), { x: 0, y: -1, z: 0 }) : r.support;
}
function solidLocal(r, x, y, z) {
    if (r.nativeFacing === 'reversed') {
        const spec = patch090ById.get(r.definition);
        if (r.direction === 'north' || r.direction === 'south')
            x = spec.size[0] - 1 - x;
        z = spec.size[1] - 1 - z;
    }
    const base = nativeBase(r);
    return add(add({ x: base.x + .5, y: base.y + 1 + y, z: base.z + .5 }, nativeRight(r.direction, r.nativeGrid !== 1), x), normals[r.direction], -z);
}
function nativeDirection(r) { return r.nativeFacing === 'reversed' ? oppositeDirection[r.direction] : r.direction; }
function syncSolidWhole(r) {
    const spec = nativeSpec(r);
    if (!spec || !wholeSceneKeys.has(spec.key))
        return;
    const position = solidLocal(r, (spec.size[0] - 1) / 2, 0, (spec.size[1] - 1) / 2), n = normals[nativeDirection(r)];
    const angle = screenYaw(r.definition, position, add(position, n), 0);
    visual({ ...r, yaw: angle }, 'mcpe_food:surface_display', 'whole', surfaceIndex.get(id(spec.key)), position, visuals(r));
}
function nativeOwned(key, type) { return type.startsWith(id(key) + '_part_') && /^\d+$/.test(type.slice((id(key) + '_part_').length)); }
/** Deferred until all original cells are loaded; preserve content and the footprint. */
function repairNative(r) {
    if (!r.nativePending)
        return true;
    const spec = patch090ById.get(r.definition);
    if (!spec)
        return false;
    const blocks = occupiedCells(r).map(p => safeBlock(r, p));
    if (blocks.some(b => !b))
        return false;
    if (blocks.some(b => !nativeOwned(spec.key, b.typeId))) {
        r.nativePending = undefined;
        save(r);
        return true;
    }
    const old = blocks.map(b => b.permutation);
    try {
        const next = blocks.map((_, i) => BlockPermutation.resolve(patch090PartId(spec, nativePartIndex(spec, i, true, r.direction)), { 'minecraft:cardinal_direction': nativeDirection(r) }));
        blocks.forEach((b, i) => b.setPermutation(next[i]));
        r.nativePending = undefined;
        r.revision++;
        save(r);
        return true;
    }
    catch (error) {
        blocks.forEach((b, i) => { try {
            b.setPermutation(old[i]);
        }
        catch { } });
        r.nativePending = true;
        console.warn(`[Fangcun District] native repair deferred: ${String(error)}`);
        return false;
    }
}
function seatPosition(r, i) { const p = seatLocal(patch090ById.get(r.definition), i); return solidLocal(r, p.x, p.y, p.z); }
function seatYaw(r, i) {
    const n = normals[nativeDirection(r)];
    return cardinalYaw(Math.atan2(-n.x, n.z) * 180 / Math.PI + (r.definition === id('cafe_booth') ? (i < 2 ? -90 : 90) : 0));
}
function syncSolidSeats(r) {
    const count = patch090ById.get(r.definition)?.seats;
    if (!count)
        return;
    for (const e of visuals(r)) {
        const part = String(e.getDynamicProperty('mcpe_food:part')), i = Number(part.slice(4));
        if (e.typeId === 'mcpe_food:seat090_display' && /^seat\d+$/.test(part) && i < count) {
            const p = seatPosition(r, i);
            if (!same(e.location, p) || e.getRotation().y !== seatYaw(r, i))
                e.teleport(p, { rotation: { x: 0, y: seatYaw(r, i) } });
        }
    }
}
function syncSolidSlots(r) {
    const spec = patch090ById.get(r.definition);
    if (!spec?.slots)
        return;
    const entities = visuals(r), wanted = new Set();
    for (const [i, key] of r.slots.entries()) {
        if (!key)
            continue;
        const index = slotVisualIndex(key);
        if (index === undefined)
            continue;
        const local = slotLocal(spec, i), name = 'slot' + i;
        const pastry = spec.key === 'cafe_pastry_case' ? fitPastry(key, Math.floor(i / 3)) : undefined;
        const position = solidLocal(r, local.x, pastry?.y ?? local.y, local.z), n = normals[nativeDirection(r)];
        const angle = screenYaw(key, position, add(position, n), 0) ?? cardinalYaw(Math.atan2(-n.x, n.z) * 180 / Math.PI - 180);
        const e = visual({ ...r, definition: key, yaw: angle }, adById.has(key) ? 'mcpe_food:advert_display' : 'mcpe_food:surface_display', name, index, position, entities);
        const event = pastry ? 'mcpe_food:pastry_scale_' + pastry.level : 'mcpe_food:slot_scale';
        if (e.getDynamicProperty('mcpe_food:scale_event') !== event) {
            e.triggerEvent(event);
            e.setDynamicProperty('mcpe_food:scale_event', event);
        }
        wanted.add(name);
    }
    for (const e of entities)
        if (String(e.getDynamicProperty('mcpe_food:part')).startsWith('slot') && !wanted.has(String(e.getDynamicProperty('mcpe_food:part'))))
            e.remove();
}
async function placedPublication(p, r) {
    const c = io.inventory(p), slot = p.selectedSlotIndex;
    if (!c || c.getItem(slot) || !click(p, r.uid))
        return;
    const valid = () => assertCurrent(p, r) && p.selectedSlotIndex === slot && !c.getItem(slot);
    const form = new ActionFormData().title('出版与公文');
    if (r.manuscript)
        form.button('阅读');
    form.button('收回');
    const a = await form.show(p);
    if (a.canceled || !valid())
        return;
    if (r.manuscript && a.selection === 0) {
        await readPlaced(p, r.manuscript, valid);
        return;
    }
    if (a.selection !== (r.manuscript ? 1 : 0) || locks.has(r.uid))
        return;
    const stack = r.manuscript ? restorePublication(r.definition, r.manuscript) : new ItemStack(r.definition);
    c.setItem(slot, stack);
    try {
        removeDecor(r, false, true);
        if (records.has(r.uid))
            c.setItem(slot, undefined);
    }
    catch (e) {
        c.setItem(slot, undefined);
        throw e;
    }
}
async function solid090Interact(p, r) {
    if (publicationIds.has(r.definition) && assertCurrent(p, r))
        return placedPublication(p, r);
    if (!assertCurrent(p, r))
        return;
    const spec = patch090ById.get(r.definition);
    if (rackIds.has(r.definition)) {
        const held = io.inventory(p)?.getItem(p.selectedSlotIndex);
        if (held && rackIds.has(held.typeId)) {
            extendRack(p, r, held.typeId, 'up');
            return;
        }
    }
    if (spec.slots) {
        const c = io.inventory(p);
        if (!c || !click(p, r.uid))
            return;
        const selected = p.selectedSlotIndex, hand = c.getItem(selected), token = io.sessions.begin(p.id);
        if (token === undefined)
            return;
        try {
            if (hand && (!hand.isStackableWith(new ItemStack(hand.typeId)) || slotVisualIndex(hand.typeId) === undefined || patch090ById.get(hand.typeId)?.slots || patch090ById.get(hand.typeId)?.kind === 'wall' || [id('asml_lithography'), id(mriKey), id('bus_shelter')].includes(hand.typeId) || spec.key === 'cafe_pastry_case' && !foodById.has(hand.typeId))) {
                io.notify(p, '该物品暂不支持放入此展示柜。', 'This item cannot be displayed here.');
                return;
            }
            const form = new ActionFormData().title(spec.zh);
            for (let i = 0; i < spec.slots; i++)
                form.button((i + 1) + ' · ' + (r.slots[i] ? (foodById.get(r.slots[i])?.zh ?? tableItemById.get(r.slots[i])?.zh ?? r.slots[i].replace('mcpe_food:', '')) : '空位'));
            if (!hand)
                form.button('收回整件及内容');
            const answer = await form.show(p), i = answer.selection;
            if (answer.canceled || i === undefined || !io.sessions.claim(p.id, token) || !assertCurrent(p, r) || p.selectedSlotIndex !== selected)
                return;
            const current = c.getItem(selected);
            if (current?.typeId !== hand?.typeId || current && !current.isStackableWith(new ItemStack(current.typeId)))
                return;
            const before = io.snapshot(c);
            if (i === spec.slots && !hand) {
                let slots = before.slots;
                for (const key of [r.definition, ...r.slots.filter((v) => !!v)]) {
                    const plan = planInsert(slots, key, 1, new ItemStack(key).maxAmount);
                    if (!plan.ok)
                        return;
                    slots = plan.slots;
                }
                try {
                    io.commit(c, before, slots);
                    removeDecor(r, false);
                }
                catch (error) {
                    restore(c, before);
                    throw error;
                }
                return;
            }
            if (i < 0 || i >= spec.slots)
                return;
            const next = copy(r);
            next.revision++;
            if (hand) {
                if (r.slots[i])
                    return;
                next.slots[i] = hand.typeId;
                change(p, r, next, planServe(before.slots, selected, hand.typeId));
            }
            else {
                const key = r.slots[i];
                if (!key)
                    return;
                next.slots[i] = null;
                change(p, r, next, planInsert(before.slots, key, 1, new ItemStack(key).maxAmount));
            }
        }
        finally {
            io.sessions.finish(p.id, token);
        }
        return;
    }
    if (spec.seats && !p.isSneaking) {
        const entities = visuals(r);
        if (entities.some(e => e.typeId === 'mcpe_food:seat090_display' && e.getComponent('minecraft:rideable')?.getRiders().some(rider => rider.id === p.id)))
            return;
        for (let i = 0; i < spec.seats; i++) {
            if (entities.some(e => e.getDynamicProperty('mcpe_food:part') === 'seat' + i))
                continue;
            const position = seatPosition(r, i);
            const e = dim(r).spawnEntity('mcpe_food:seat090_display', position);
            e.setDynamicProperty('mcpe_food:owner', r.uid);
            e.setDynamicProperty('mcpe_food:part', 'seat' + i);
            e.teleport(position, { rotation: { x: 0, y: seatYaw(r, i) } });
            if (!e.getComponent('minecraft:rideable')?.addRider(p))
                e.remove();
            else {
                activeSeats.set(e.id, e);
                updateSeatHud(p, true);
            }
            return;
        }
        return;
    }
    await staticMenu(p, r);
}
function supportsNative(r, b) {
    if (!r.rackParent)
        return surfaceHeight(b) === 1;
    const parent = records.get(r.rackParent);
    const shape = parent && nativeSpec(parent)?.size;
    if (!shape || shape[0] !== nativeSpec(r)?.size[0])
        return false;
    const [width, , height] = shape;
    return !!parent && rackIds.has(parent.definition) && parent.dimension === r.dimension && parent.direction === r.direction &&
        same(r.support, add(parent.support, { x: 0, y: height, z: 0 })) &&
        Array.from({ length: width }, (_, i) => parent.definition + '_part_' + (width * (height - 1) + i)).includes(b.typeId) &&
        !!occupancy.get(cellKey(r.dimension, b.location))?.has(parent.uid);
}
function extendRack(p, r, item, face) {
    if (!rackIds.has(item) || !rackIds.has(r.definition) || !assertCurrent(p, r) || !isCreative(p))
        return;
    const right = nativeRight(r.direction);
    const n = normals[face], side = n ? n.x * right.x + n.z * right.z : 0;
    if (!side && face !== 'up')
        return;
    const size = nativeSpec(r)?.size;
    if (!size || size[0] !== patch090ById.get(item)?.size[0])
        return;
    const base = safeBlock(r, side ? add(r.support, right, size[0] * side) : add(r.support, { x: 0, y: size[2], z: 0 }));
    if (!base)
        return;
    const parent = side && r.rackParent ? [...(occupancy.get(cellKey(r.dimension, base.location)) ?? [])].map(uid => records.get(uid)).find(q => q && rackIds.has(q.definition)) : undefined;
    if (parent && !assertCurrent(p, parent))
        return;
    createSolid090(p, base, item, undefined, r.direction, side ? parent?.uid : r.uid);
}
function syncBasket(r) {
    const b = safeBlock(r, occupiedCells(r)[0]);
    if (!b || b.typeId !== r.definition + '_part_0')
        return;
    const state = r.slots.length ? 1 + 2 * (r.slots.length - 1) + basketIds.indexOf(r.slots.at(-1)) : 0;
    if ((b.permutation.getAllStates()[basketState] ?? 0) !== state)
        b.setPermutation(BlockPermutation.resolve(b.typeId, { 'minecraft:cardinal_direction': r.direction, [basketState]: state }));
}
function stackBasket(p, r, item) {
    const c = io.inventory(p);
    if (!c || !isCreative(p) || !assertCurrent(p, r) || !basketIds.includes(item) || c.getItem(p.selectedSlotIndex)?.typeId !== item)
        return;
    if (r.slots.length >= 3) {
        io.notify(p, '最多叠放四层蒸笼。', 'Maximum of four tiers.');
        return;
    }
    const next = copy(r);
    next.revision++;
    next.slots.push(item);
    change(p, r, next, { ok: true, slots: io.snapshot(c).slots });
}
function createSolid090(p, support, definition, wallFace, aligned, rackParent) {
    const wide = !p.isSneaking && boardByItem.get(definition);
    const spec = wide || patch090ById.get(definition), container = io.inventory(p);
    if (!spec || spec.kind !== 'solid' || !container || !isCreative(p) || !!tradeById.get(definition)?.wallOnly !== !!wallFace)
        return;
    const selected = p.selectedSlotIndex;
    if (container.getItem(selected)?.typeId !== definition)
        return;
    const r = { version: 1, uid: '', revision: 0, dimension: support.dimension.id,
        support: { ...support.location }, kind: 'solid090', definition, ...(wide ? { wideBoard: true } : {}), ...(rackParent ? { rackParent } : {}), direction: aligned ?? wallFace ?? facingPlayer(p.location, support.location, p.getRotation().y), native: false, nativeFacing: 'normal', nativeGrid: 1, slots: Array(spec.slots ?? 0).fill(null) };
    const document = publicationIds.has(definition) ? container.getItem(selected) : undefined;
    if (document) {
        if (!p.isSneaking || document.amount !== 1)
            return;
        const ref = edition(document);
        if (ref) {
            restorePublication(definition, ref);
            r.manuscript = ref;
        }
    }
    const positions = occupiedCells(r);
    if (!near(p, r) || !placementAllowed(p, r, nativeSupports(r), wallFace ? isWallSupport : b => supportsNative(r, b)))
        return;
    const blocks = positions.map(pos => safeBlock(r, pos));
    const original = blocks.map(block => block.permutation);
    // Resolve every component before publishing ownership or changing the world.
    // Unknown part IDs/states must never leave a half-written structure behind.
    const permutations = positions.map((_, i) => {
        const part = patch090PartId(spec, i);
        try {
            return BlockPermutation.resolve(part, { 'minecraft:cardinal_direction': r.direction, ...(spec.key.startsWith('phone_') ? { 'mcpe_food:screen_up': p.isSneaking } : {}) });
        }
        catch (error) {
            throw new Error(`部件未注册 / Unregistered part: ${part}; ${String(error)}`);
        }
    });
    try {
        r.uid = unique();
        save(r);
        blocks.forEach((block, i) => block.setPermutation(permutations[i]));
        if (wholeSceneKeys.has(spec.key))
            synchronize(r);
        if (document)
            container.setItem(selected, undefined);
    }
    catch (error) {
        for (const e of visuals(r))
            e.remove();
        blocks.forEach((block, i) => block.setPermutation(original[i]));
        world.setDynamicProperty(storageKey(r));
        forgetRecord(r.uid);
        throw error;
    }
}
function createAppliance(p, support, definition) {
    const info = refrigeratorById.get(definition), c = io.inventory(p);
    if (!info || !c)
        return;
    const r = { version: 1, uid: '', revision: 0, dimension: support.dimension.id, support: { ...support.location }, kind: 'appliance', definition, direction: direction(p), native: false, slots: [] };
    if (!near(p, r) || !placementAllowed(p, r, [r.support], b => surfaceHeight(b) === 1))
        return;
    const blocks = applianceCells(r).map(pos => safeBlock(r, pos));
    const before = io.snapshot(c), plan = isCreative(p) ? { ok: true, slots: before.slots } : planServe(before.slots, p.selectedSlotIndex, definition);
    if (!plan.ok)
        return;
    const original = blocks.map(b => b.permutation);
    try {
        r.uid = unique();
        save(r);
        blocks.forEach((b, i) => b.setPermutation(BlockPermutation.resolve(i === 0 ? definition : definition + '_upper', { 'minecraft:cardinal_direction': r.direction })));
        io.commit(c, before, plan.slots);
    }
    catch (error) {
        restore(c, before);
        blocks.forEach((b, i) => b.setPermutation(original[i]));
        world.setDynamicProperty(storageKey(r));
        forgetRecord(r.uid);
        throw error;
    }
}
/** Tick recovery for commands/orphan helper parts; ordinary placement publishes its owner first. */
export function applianceTick(block) {
    if (loading)
        return;
    const owned = [...(occupancy.get(cellKey(block.dimension.id, block.location)) ?? [])].map(uid => records.get(uid)).find(r => r?.kind === 'appliance');
    if (owned) {
        if (surfaceValid(owned) === false)
            removeDecor(owned, true);
        return;
    }
    if (block.typeId.endsWith('_upper')) {
        block.setPermutation(BlockPermutation.resolve('minecraft:air'));
        return;
    }
    const info = refrigeratorById.get(block.typeId), support = block.below();
    if (!info || !support)
        return;
    const r = { version: 1, uid: unique(), revision: 0, dimension: block.dimension.id, support: { ...support.location }, kind: 'appliance', definition: block.typeId, direction: String(block.permutation.getState('minecraft:cardinal_direction') ?? 'north'), native: false, slots: [] };
    if (surfaceHeight(support) !== 1) {
        block.setPermutation(BlockPermutation.resolve('minecraft:air'));
        return;
    }
    const upper = info.height === 2 ? safeBlock(r, applianceCells(r)[1]) : undefined;
    if (info.height === 2 && !upper)
        return;
    if (upper && !empty(upper)) {
        block.setPermutation(BlockPermutation.resolve('minecraft:air'));
        return;
    }
    save(r);
    if (upper)
        upper.setPermutation(BlockPermutation.resolve(r.definition + '_upper', { 'minecraft:cardinal_direction': r.direction }));
}
export function migrateLowSurface(block) {
    if (loading)
        return;
    const below = block.below();
    if (!below || surfaceHeight(below) !== .5)
        return;
    const old = block.permutation, definition = block.typeId;
    if (!surfaceIndex.has(definition))
        return;
    const existing = recordForSupport(block.dimension.id, below.location);
    const r = existing ?? { version: 1, uid: unique(), revision: 0, dimension: block.dimension.id, support: { ...below.location }, kind: definition === id(tray.key) ? 'tray' : 'surface', definition, direction: String(old.getState('minecraft:cardinal_direction') ?? 'north'), native: false, slots: [null, null, null] };
    const next = { ...copy(r), native: false, revision: r.revision + 1 };
    try {
        block.setPermutation(BlockPermutation.resolve('minecraft:air'));
        save(next);
        synchronize(next);
    }
    catch (error) {
        block.setPermutation(old);
        if (existing)
            save(existing);
        else {
            world.setDynamicProperty(storageKey(next));
            forgetRecord(next.uid);
        }
        throw error;
    }
}
function posterAt(block, face) { return [...records.values()].find(r => isPanel(r) && r.dimension === block.dimension.id && r.direction === face && posterCells(r).some(p => same(p, block.location))); }
function run(p, work) { system.run(() => { Promise.resolve().then(work).catch(error => { const detail = String(error); console.warn(`[Fangcun District] decor: ${error instanceof Error ? error.stack ?? detail : detail}`); if (p.isValid)
    io.notify(p, `操作未完成：${detail.slice(0, 180)}`, `Operation failed: ${detail.slice(0, 180)}`); }); }); }
export function handleDecorBlock(event) {
    // Do not publish new records or run vanilla interactions against a partial index.
    if (loading) {
        event.cancel = true;
        return true;
    }
    const p = event.player, block = event.block, face = String(event.blockFace).toLowerCase(), c = io.inventory(p), hand = c?.getItem(p.selectedSlotIndex), ad = hand && adById.get(hand.typeId);
    if (hand && publicationIds.has(hand.typeId) && !p.isSneaking) {
        event.cancel = true;
        if (event.isFirstEvent)
            run(p, () => openManuscript(p, hand));
        return true;
    }
    if (hand && hand.typeId.startsWith('mcpe_food:') && (patch095Keys.has(hand.typeId.slice('mcpe_food:'.length)) || districtKeys.has(hand.typeId.slice('mcpe_food:'.length)) || tradeById.has(hand.typeId)) && !isCreative(p)) {
        event.cancel = true;
        return true;
    }
    const trade = hand && tradeById.get(hand.typeId);
    if (hand && (rackIds.has(hand.typeId) || basketIds.includes(hand.typeId))) {
        const owner = [...(occupancy.get(cellKey(block.dimension.id, block.location)) ?? [])].map(uid => records.get(uid)).find(q => q?.kind === 'solid090');
        const rack = rackIds.has(hand.typeId);
        if (owner && (rack ? rackIds.has(owner.definition) : basketIds.includes(owner.definition))) {
            event.cancel = true;
            if (event.isFirstEvent)
                run(p, () => rack ? extendRack(p, owner, hand.typeId, face) : stackBasket(p, owner, hand.typeId));
            return true;
        }
    }
    if (trade?.wallOnly) {
        event.cancel = true;
        if (event.isFirstEvent && normals[face])
            run(p, () => createSolid090(p, block, hand.typeId, face));
        return true;
    }
    if (hand && tradeSupportIds.includes(block.typeId) && face === 'up' &&
        (trade?.mount === 'surface' || (tableItemById.has(hand.typeId) &&
            !wallById.has(hand.typeId) && !patch090ById.has(hand.typeId) && (scenarioById.get(hand.typeId)?.height ?? 1) <= 1))) {
        event.cancel = true;
        if (event.isFirstEvent) {
            const definition = hand.typeId;
            run(p, () => {
                if (io.inventory(p)?.getItem(p.selectedSlotIndex)?.typeId !== definition)
                    return;
                if (trade)
                    createSolid090(p, block, definition);
                else
                    createSurface(p, block, definition);
            });
        }
        return true;
    }
    if (hand && patch090ById.get(hand.typeId)?.kind === 'solid' && face === 'up') {
        event.cancel = true;
        if (event.isFirstEvent) {
            const definition = hand.typeId, slot = p.selectedSlotIndex;
            run(p, () => {
                if (publicationIds.has(definition)) {
                    const current = io.inventory(p)?.getItem(slot);
                    if (p.selectedSlotIndex !== slot || current?.typeId !== definition || edition(current) !== edition(hand))
                        return;
                }
                createSolid090(p, block, definition);
            });
        }
        return true;
    }
    const helperOwner = [...(occupancy.get(cellKey(block.dimension.id, block.location)) ?? [])]
        .map(uid => records.get(uid)).find(r => r && collisionPart(r, block));
    if (helperOwner) {
        event.cancel = true;
        if (event.isFirstEvent)
            run(p, () => surfaceInteract(p, copy(helperOwner)));
        return true;
    }
    const solid090 = [...(occupancy.get(cellKey(block.dimension.id, block.location)) ?? [])]
        .map(uid => records.get(uid)).find(r => r?.kind === 'solid090');
    if (solid090) {
        event.cancel = true;
        if (event.isFirstEvent)
            run(p, () => solid090Interact(p, copy(solid090)));
        return true;
    }
    if (hand?.typeId === id(ceilingDisplayKey)) {
        event.cancel = true;
        if (event.isFirstEvent) {
            const selected = p.selectedSlotIndex;
            run(p, () => {
                if (!p.isValid || p.selectedSlotIndex !== selected || io.inventory(p)?.getItem(selected)?.typeId !== id(ceilingDisplayKey))
                    return;
                if (face === 'down')
                    createCeiling(p, block);
                else
                    io.notify(p, ...placementMessages.support);
            });
        }
        return true;
    }
    const ceiling = face === 'down' ? [...records.values()].find(r => r.mount === 'ceiling' && r.dimension === block.dimension.id && ceilingSupports(r).some(c => same(c, block.location))) : undefined;
    if (ceiling) {
        event.cancel = true;
        if (!hand && event.isFirstEvent)
            run(p, () => staticMenu(p, copy(ceiling)));
        return true;
    }
    if (hand && clothingById.has(hand.typeId)) {
        event.cancel = true;
        return true;
    }
    const poster = posterAt(block, face);
    if (!hand && face === 'up') {
        const multi = recordAtSurfaceSupport(block.dimension.id, block.location);
        if (multi && patch085MultiGrid.has(multi.definition)) {
            event.cancel = true;
            if (event.isFirstEvent)
                run(p, () => staticMenu(p, copy(multi)));
            return true;
        }
    }
    if (hand && (wallById.has(hand.typeId) || digitalById.has(hand.typeId)) && normals[face]) {
        event.cancel = true;
        if (event.isFirstEvent) {
            const definition = hand.typeId, selected = p.selectedSlotIndex;
            run(p, () => { if (p.selectedSlotIndex === selected && io.inventory(p)?.getItem(selected)?.typeId === definition)
                createWall(p, block, definition, face); });
        }
        return true;
    }
    if (hand && scenarioById.get(hand.typeId)?.wallOnly) {
        event.cancel = true;
        if (event.isFirstEvent && !normals[face])
            run(p, () => { if (p.isValid)
                io.notify(p, ...placementMessages.support); });
        return true;
    }
    if (hand && refrigeratorById.has(hand.typeId) && face === 'up') {
        event.cancel = true;
        if (event.isFirstEvent) {
            const definition = hand.typeId;
            run(p, () => { if (io.inventory(p)?.getItem(p.selectedSlotIndex)?.typeId === definition)
                createAppliance(p, block, definition); });
        }
        return true;
    }
    if (ad && normals[face]) {
        event.cancel = true;
        if (event.isFirstEvent) {
            const r = { version: 1, uid: '', revision: 0, dimension: block.dimension.id, support: { ...block.location }, kind: 'ad', definition: id(ad.key), direction: face, native: false, slots: [], art: ad.key, size: 0 };
            run(p, () => posterMenu(p, r, true));
        }
        return true;
    }
    if (poster) {
        event.cancel = true;
        if (event.isFirstEvent && !hand)
            run(p, () => poster.kind === 'ad' ? posterMenu(p, copy(poster)) : staticMenu(p, copy(poster)));
        return true;
    }
    if (block.typeId === id(tray.key)) {
        event.cancel = true;
        if (event.isFirstEvent)
            run(p, () => trayMenu(p, copy(nativeTray(block))));
        return true;
    }
    if (p.isSneaking && hand && tableItemById.has(hand.typeId) && !electronicsById.has(hand.typeId) && hand.typeId !== id(tray.key) && ['prep_counter', 'stove', 'oven', 'drink_counter'].some(k => block.typeId === id(k)))
        return false;
    if (hand && tableItemById.has(hand.typeId) && face === 'up' && (surfaceHeight(block) > 0 || scenarioById.has(hand.typeId) || patch090ById.has(hand.typeId))) {
        event.cancel = true;
        if (event.isFirstEvent) {
            const definition = hand.typeId;
            run(p, () => { if (io.inventory(p)?.getItem(p.selectedSlotIndex)?.typeId === definition)
                createSurface(p, block, definition); });
        }
        return true;
    }
    return false;
}
export function reconcileDecor() {
    if (loading)
        return;
    const start = Date.now();
    for (let n = 0; n < Math.min(2, records.size); n++) {
        if (n > 0 && Date.now() - start >= 4)
            break;
        const uid = dirtyOwners.values().next().value;
        if (uid !== undefined)
            dirtyOwners.delete(uid);
        let r = uid === undefined ? undefined : records.get(uid);
        if (!r) {
            let next = recordCursor.next();
            if (next.done) {
                recordCursor = records.values();
                next = recordCursor.next();
            }
            r = next.value;
        }
        if (!r)
            break;
        try {
            if (r.kind === 'solid090' && r.nativePending && !repairNative(r))
                continue;
            const valid = surfaceValid(r);
            if (valid === undefined)
                continue;
            if (r.native && surfaceHeight(safeBlock(r)) === .5 && safeBlock(r, anchor(r))?.typeId === id(tray.key)) {
                migrateLowSurface(safeBlock(r, anchor(r)));
                continue;
            }
            if (!valid) {
                removeDecor(r, true);
                continue;
            }
            synchronizeValidated(r);
        }
        catch (error) {
            console.warn(`[Fangcun District] display reconciliation: ${String(error)}`);
        }
    }
}
export function loadDecorRecords() {
    const generation = ++loadGeneration, keys = world.getDynamicPropertyIds();
    let offset = 0;
    loading = true;
    records.clear();
    occupancy.clear();
    recordCells.clear();
    breakOwners.clear();
    breakCells.clear();
    dirtyOwners.clear();
    recordCursor = records.values();
    const batch = () => {
        if (generation !== loadGeneration)
            return;
        const start = Date.now();
        for (let n = 0; n < 8 && offset < keys.length; n++) {
            const key = keys[offset++];
            if (!key.startsWith(PREFIX))
                continue;
            try {
                const r = JSON.parse(String(world.getDynamicProperty(key)));
                if (r.version === 1 && r.uid && r.support) {
                    if (r.kind === 'solid090' && !r.nativeFacing) {
                        r.nativeFacing = 'reversed';
                        r.nativePending = true;
                        r.revision++;
                        world.setDynamicProperty(storageKey(r), JSON.stringify(r));
                    }
                    if (r.kind === 'surface' && patch090ById.get(r.definition)?.placementFront === 180 && r.modelRevision !== 1) {
                        // Preserve the old footprint and centre; only the corrected model's
                        // facing basis changes, exactly once across subsequent reloads.
                        r.yaw = cardinalYaw((r.yaw ?? yaw[r.direction] ?? 0) + 180);
                        r.modelRevision = 1;
                        r.revision++;
                        world.setDynamicProperty(storageKey(r), JSON.stringify(r));
                    }
                    if (r.kind === 'surface' && electronicsById.has(r.definition) && Number.isFinite(r.yaw)) {
                        const snapped = cardinalYaw(r.yaw);
                        if (snapped !== r.yaw) {
                            r.yaw = snapped;
                            r.revision++;
                            world.setDynamicProperty(storageKey(r), JSON.stringify(r));
                        }
                    }
                    rememberRecord(r);
                }
            }
            catch {
                console.warn(`[Fangcun District] invalid decor record ${key}`);
            }
            if (Date.now() - start >= 4)
                break;
        }
        if (offset < keys.length)
            system.run(batch);
        else
            loading = false;
    };
    batch();
}
/** entityLoad can arrive in a burst before records are ready. Never repair inline. */
export function maintainDecor() {
    if (loading)
        return;
    const start = Date.now();
    for (let n = 0; n < 4; n++) {
        const next = loadedEntities.entries().next();
        if (next.done)
            break;
        const [uid, entity] = next.value;
        loadedEntities.delete(uid);
        try {
            if (entity.isValid) {
                const owner = entity.getDynamicProperty('mcpe_food:owner');
                if (owner) {
                    if (records.has(String(owner)))
                        dirtyOwners.add(String(owner));
                    else
                        entity.remove();
                }
            }
        }
        catch { }
        if (Date.now() - start >= 2)
            break;
    }
    reconcileDecor();
}
export function installDecor(adapter) {
    io = adapter;
    system.run(loadDecorRecords);
    world.beforeEvents.playerInteractWithEntity.subscribe(event => {
        if (loading) {
            if (event.target.typeId.startsWith('mcpe_food:'))
                event.cancel = true;
            return;
        }
        if (!event.target.isValid || !event.target.typeId.startsWith('mcpe_food:'))
            return;
        const owner = event.target.getDynamicProperty('mcpe_food:owner'), r = records.get(String(owner));
        if (!r)
            return;
        event.cancel = true;
        run(event.player, () => r.kind === 'tray' ? trayMenu(event.player, copy(r)) : r.kind === 'ad' ? posterMenu(event.player, copy(r)) : r.definition === id('table_number_sign') ? numberMenu(event.player, copy(r)) : surfaceInteract(event.player, copy(r)));
    });
    world.beforeEvents.playerBreakBlock.subscribe(event => {
        if (loading) {
            event.cancel = true;
            return;
        }
        const owners = breakOwners.get(cellKey(event.block.dimension.id, event.block.location));
        if (!owners)
            return;
        const local = Array.from(owners, uid => records.get(uid));
        const candidates = local.filter(r => r.dimension === event.block.dimension.id && (((r.kind === 'appliance' || r.kind === 'solid090') && occupiedCells(r).some(p => same(p, event.block.location))) || (r.native && same(anchor(r), event.block.location)) || collisionPart(r, event.block) || (isPanel(r) && posterCells(r).some(p => same(p, event.block.location)))));
        const supportLost = local.filter(r => !candidates.some(c => c.uid === r.uid) && r.dimension === event.block.dimension.id && (r.mount === 'ceiling' ? ceilingSupports(r).some(p => same(p, event.block.location)) : r.kind === 'solid090' ? nativeSupports(r).some(p => same(p, event.block.location)) : patch085MultiGrid.has(r.definition) ? multiSupports(r).some(p => same(p, event.block.location)) : same(r.support, event.block.location)));
        if (!candidates.length && !supportLost.length)
            return;
        if (candidates.some(r => !isPanel(r)))
            event.cancel = true;
        run(event.player, () => { for (const r of [...candidates, ...supportLost])
            if (near(event.player, r))
                removeDecor(r, !isCreative(event.player) || (r.kind === 'solid090' && r.slots.some(Boolean))); });
    });
    world.afterEvents.entityHitEntity.subscribe(event => {
        if (loading)
            return;
        if (!event.hitEntity.isValid || event.damagingEntity.typeId !== 'minecraft:player')
            return;
        const owner = event.hitEntity.getDynamicProperty('mcpe_food:owner'), r = records.get(String(owner));
        if (r)
            removeDecor(r, !isCreative(event.damagingEntity) || (r.kind === 'solid090' && r.slots.some(Boolean)));
    });
    world.afterEvents.entityLoad.subscribe(({ entity }) => {
        if (!entity.typeId.startsWith('mcpe_food:') || !entity.typeId.endsWith('_display'))
            return;
        if (entity.typeId === 'mcpe_food:seat090_display')
            activeSeats.set(entity.id, entity);
        loadedEntities.set(entity.id, entity);
    });
    world.afterEvents.playerSpawn?.subscribe(({ player }) => updateSeatHud(player, player.getComponent('minecraft:riding')?.entityRidingOn?.typeId === 'mcpe_food:seat090_display'));
    system.runInterval(() => {
        for (const [uid, p] of seatedPlayers) {
            if (!p.isValid) {
                seatedPlayers.delete(uid);
                continue;
            }
            if (p.getComponent('minecraft:riding')?.entityRidingOn?.typeId !== 'mcpe_food:seat090_display')
                updateSeatHud(p, false);
        }
        for (const [key, e] of activeSeats) {
            try {
                if (!e.isValid || !e.getComponent('minecraft:rideable')?.getRiders().length) {
                    if (e.isValid)
                        e.remove();
                    activeSeats.delete(key);
                }
            }
            catch {
                activeSeats.delete(key);
            }
        }
    }, 20);
    system.runInterval(maintainDecor, 1);
    system.runInterval(() => { for (const [k, t] of cooldowns)
        if (system.currentTick - t > 200)
            cooldowns.delete(k); }, 200);
}
