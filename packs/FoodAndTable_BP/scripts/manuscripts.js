import { GameMode, ItemStack, world } from '@minecraft/server';
import { ActionFormData, ModalFormData } from '@minecraft/server-ui';
import { publicationIds } from './patch-120-catalog.js';
const refKey = 'mcpe_food:edition', prefix = 'mcpe_food:press:', law = 'mcpe_food:legislation', news = 'mcpe_food:newspaper';
const active = new Set();
const get = (key) => world.getDynamicProperty(prefix + key);
function put(key, value) {
    world.setDynamicProperty(prefix + key, value);
    if (get(key) !== value)
        throw Error('存档写入失败');
}
function serial() {
    const n = Number(get('counter') ?? 0) + 1;
    put('counter', n);
    return 'FC-' + String(n).padStart(5, '0');
}
function read(ref) {
    const raw = get(ref);
    if (typeof raw !== 'string')
        throw Error('此世界缺少该文稿记录，请核对行为包版本。');
    if (raw.startsWith('@'))
        return read(raw.slice(1));
    return JSON.parse(raw);
}
function encode(d) {
    const raw = JSON.stringify(d);
    if (raw.length > 10000 || Array.from(raw).length > 9500)
        throw Error('文稿过长，请缩短至约 9000 字以内。原稿未改变。');
    return raw;
}
export function edition(stack) { return String(stack.getDynamicProperty(refKey) ?? ''); }
const head = (d) => Number(get('head:' + d.series) ?? 0);
const canRevise = (p, d) => d.kind === law && (p.id === d.owner || p.hasTag('fc_editor_admin'));
function item(ref, d) {
    const s = new ItemStack(d.kind);
    s.setDynamicProperty(refKey, ref);
    s.nameTag = (d.version ? '' : '[草稿] ') + (d.title || '未命名') + (d.version && d.kind === law ? ' · 第' + d.version + '版' : '');
    s.setLore([d.author || '未署名', d.publisher, d.series].filter(Boolean));
    return s;
}
export function restorePublication(kind, ref) {
    const d = read(ref);
    if (d.kind !== kind)
        throw Error('文稿类型不匹配');
    return item(ref, d);
}
export function links(body) {
    return [...new Set((body.match(/https?:\/\/[^\s<>"'，。！？、；：）】》」』]+/gi) ?? []).map(v => v.replace(/[.,;!?)\]]+$/g, '')))];
}
export function pages(body, limit = 320) {
    const out = [];
    let buf = '', count = 0;
    for (const ch of body) {
        if (count >= limit) {
            out.push(buf);
            buf = '';
            count = 0;
        }
        buf += ch;
        count++;
    }
    out.push(buf);
    return out;
}
function label(d) {
    return (d.kind === law ? d.series + ' · ' : '') + (d.version ? '第 ' + d.version + ' 版' : '草稿') + '\n' +
        [d.author, d.publisher].filter(Boolean).join(' · ') + (d.version ? '\n署名人 ' + d.signer + '   ' + d.date + (d.version > 1 ? '\n第 ' + (d.version - 1) + ' 次修订 · ' + d.editor + '\n' + d.note : '') : '');
}
async function menu(p, title, body, buttons) {
    const f = new ActionFormData().title(title).body(body);
    for (const b of buttons)
        f.button(b);
    const ans = await f.show(p);
    return ans.canceled ? undefined : buttons[ans.selection ?? -1];
}
async function reader(p, initial, valid) {
    let d = initial, index = 0;
    while (valid()) {
        const parts = pages(d.text), urls = links(d.text);
        const opt = await menu(p, d.title || '预览', label(d) + '\n\n' + (parts[index] || '（空白）') + '\n\n' + (index + 1) + ' / ' + parts.length, [...(index ? ['上一页'] : []), ...(index + 1 < parts.length ? ['下一页'] : []), ...(urls.length ? ['查看链接'] : []), ...(d.kind === law && d.version ? ['历史版本'] : []), '返回']);
        if (!opt || !valid() || opt === '返回')
            return;
        if (opt === '上一页')
            index--;
        if (opt === '下一页')
            index++;
        if (opt === '查看链接') {
            const list = urls.map((v, i) => (i + 1) + ' · ' + v.slice(0, 55));
            const which = await menu(p, '查看链接', '请核对完整地址后再访问。', list);
            if (which && valid())
                await new ModalFormData().title('手动复制网址').textField('选中文字复制，修改不会保存。', '', { defaultValue: urls[list.indexOf(which)] }).submitButton('返回').show(p);
        }
        if (opt === '历史版本') {
            let end = head(d);
            while (valid()) {
                const start = Math.max(1, end - 9), choices = [];
                for (let i = end; i >= start; i--) {
                    const v = read(d.series + ':' + i);
                    choices.push('第 ' + i + ' 版 · ' + v.date + ' · ' + v.editor);
                }
                const pick = await menu(p, '历史版本', d.series, [...choices, ...(start > 1 ? ['更早版本'] : [])]);
                if (!pick || !valid())
                    break;
                if (pick === '更早版本') {
                    end = start - 1;
                    continue;
                }
                d = read(d.series + ':' + (end - choices.indexOf(pick)));
                index = 0;
                break;
            }
        }
    }
}
function free(c) {
    for (let i = 0; i < c.size; i++)
        if (!c.getItem(i))
            return i;
    throw Error('请留出一个空物品栏格。');
}
function draft(p, kind) {
    return { kind, title: '', author: p.name, publisher: '', text: '', owner: p.id, signer: '', editor: '', date: '', series: '', version: 0, base: 0, note: '', revision: 0 };
}
function saveDraft(c, slot, d, ref = '') {
    const data = encode(d), key = ref || 'draft:' + serial(), prev = get(key), s = item(key, d);
    try {
        put(key, data);
        c.setItem(slot, s);
    }
    catch (e) {
        put(key, prev);
        throw e;
    }
    return key;
}
function publish(p, c, slot, ref, d) {
    if (!d.title.trim() || !d.text.trim())
        throw Error('请填写标题和正文。');
    if (d.base && (!canRevise(p, d) || !d.note.trim()))
        throw Error('请核对修订权限并填写修订说明。');
    if (d.base && head(d) !== d.base)
        throw Error('已有新版，草稿已保留。请对照最新版本重新修订。');
    const series = d.series || serial(), version = d.base + 1, key = series + ':' + version;
    const v = { ...d, revision: d.revision + 1, series, version, signer: d.signer || p.name, editor: p.name, date: new Date().toISOString().slice(0, 10) };
    const s = item(key, v), old = get('head:' + series);
    if (get(key) !== undefined)
        throw Error('版本冲突，草稿已保留。');
    try {
        put(key, encode(v));
        put('head:' + series, version);
        put(ref, '@' + key);
        c.setItem(slot, s);
    }
    catch (e) {
        put(ref, encode(d));
        put('head:' + series, old);
        put(key, undefined);
        throw e;
    }
}
async function fields(p, d) {
    const title = d.kind === news ? '报头' : d.kind === law ? '法案名称' : '书名';
    const f = new ModalFormData().title('编辑资料');
    for (const [name, value] of [[title, d.title], [d.kind === news ? '新闻标题' : d.kind === law ? '制定机构' : '作者', d.author], [d.kind === news ? '发行日期' : d.kind === law ? '颁布单位' : '出版社', d.publisher]])
        f.textField(name, '', { defaultValue: value });
    if (d.base)
        f.textField('修订说明', '', { defaultValue: d.note });
    const a = await f.submitButton('保存草稿').show(p);
    if (a.canceled || !a.formValues)
        return;
    const [name = '', author = '', publisher = '', note = ''] = a.formValues.map(v => String(v ?? '').trim());
    if ([name, author, publisher].some(v => v.length > 64) || note.length > 240)
        throw Error('资料每项最多 64 字符，修订说明最多 240 字符。');
    return { ...d, title: name, author, publisher, note };
}
async function textEdit(p, d, split) {
    const parts = split ? pages(d.text, 180) : [d.text];
    let i = 0;
    if (split) {
        const labels = parts.map((v, j) => (j + 1) + ' · ' + v.slice(0, 18));
        labels.push('末尾追加');
        const choice = await menu(p, '定位正文', '保存后自动合并为连续正文。', labels);
        if (!choice)
            return;
        i = labels.indexOf(choice);
    }
    const a = await new ModalFormData().title('编辑正文').textField('可粘贴文本，输入 \\n 表示换行。', '正文', { defaultValue: parts[i] ?? '' }).submitButton('保存草稿').show(p);
    if (a.canceled || typeof a.formValues?.[0] !== 'string')
        return;
    const value = a.formValues[0].replace(/\r\n?/g, '\n').replace(/\\n/g, '\n');
    if ((parts[i]?.length ?? 0) > value.length) {
        if (await menu(p, '确认缩短正文', '修改部分由 ' + parts[i].length + ' 字符变为 ' + value.length + ' 字符。请确认没有截断。', ['确认保存', '取消']) !== '确认保存')
            return;
    }
    parts[i] = value;
    return { ...d, text: parts.join('') };
}
export async function openManuscript(p, expected) {
    if (active.has(p.id) || !publicationIds.has(expected.typeId))
        return;
    active.add(p.id);
    try {
        const c = p.getComponent('minecraft:inventory')?.container;
        if (!c)
            return;
        const slot = p.selectedSlotIndex, kind = expected.typeId;
        let ref = edition(expected), d = ref ? read(ref) : draft(p, kind);
        if (d.kind !== kind)
            return;
        const valid = () => {
            if (!p.isValid || p.selectedSlotIndex !== slot)
                return false;
            const held = c.getItem(slot);
            return held?.typeId === kind && edition(held) === ref && (!ref || read(ref).revision === d.revision);
        };
        while (valid()) {
            const editable = p.getGameMode() === GameMode.Creative;
            if (!d.version && (!editable || (!d.base && d.owner !== p.id) || (d.base && !canRevise(p, d)))) {
                await reader(p, d, valid);
                return;
            }
            const options = d.version ? ['阅读', ...(editable ? ['制作副本'] : []), ...(editable && canRevise(p, d) ? ['修订最新版'] : [])] :
                ['编辑资料', '编辑正文', '分段定位', '预览', '署名出版'];
            const op = await menu(p, d.title || '出版与公文', label(d), options);
            if (!op)
                return;
            if (!valid())
                throw Error('手持物或文稿已改变，请重新打开。');
            if (op === '阅读' || op === '预览') {
                await reader(p, d, valid);
                continue;
            }
            if (p.getGameMode() !== GameMode.Creative)
                return;
            if (op === '制作副本') {
                c.setItem(free(c), item(ref, d));
                p.sendMessage('已复制当前版本。');
                return;
            }
            if (op === '修订最新版' && canRevise(p, d)) {
                const v = read(d.series + ':' + head(d));
                saveDraft(c, free(c), { ...v, base: v.version, version: 0, note: '', revision: 0 });
                p.sendMessage('最新版修订草稿已放入空格，原件保留。');
                return;
            }
            if (op === '署名出版') {
                if (!ref)
                    throw Error('请先保存资料和正文。');
                const ok = await menu(p, '确认署名', d.title + '\n' + p.name + ' · 发布后该版本只读。', ['确认出版', '取消']);
                if (ok !== '确认出版')
                    return;
                if (!valid() || p.getGameMode() !== GameMode.Creative)
                    return;
                publish(p, c, slot, ref, d);
                p.sendMessage('已署名出版。');
                return;
            }
            const next = op === '编辑资料' ? await fields(p, d) : await textEdit(p, d, op === '分段定位');
            if (!next)
                continue;
            if (!valid() || p.getGameMode() !== GameMode.Creative || (d.base && !canRevise(p, d)))
                throw Error('文稿或权限已变化，请重新打开。');
            next.revision++;
            ref = saveDraft(c, slot, next, ref);
            d = next;
        }
    }
    catch (e) {
        if (p.isValid)
            p.sendMessage(String(e));
    }
    finally {
        active.delete(p.id);
    }
}
export async function readPlaced(p, ref, valid) {
    if (active.has(p.id))
        return;
    active.add(p.id);
    try {
        await reader(p, read(ref), valid);
    }
    finally {
        active.delete(p.id);
    }
}
