// node test/ppdb.test.js : ข้อมูลพืชจาก PetitPlanetDB (ppdb.js) ถูกรวมเข้าผังปลูก
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..'), ctx = {window: {}}; ctx.window.window = ctx.window;
for (const f of ['ppdb.js', 'ppdb-merge.js']) vm.runInNewContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx.window);
const {PPDB, ppdbMerge} = ctx.window;
// CROPS0 ตัวจริงจาก index.html
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const CROPS0 = vm.runInNewContext('(' + /const CROPS0=(\[[\s\S]*?\]);/.exec(html)[1] + ')');
assert(PPDB && PPDB.crops.length >= 17, 'ppdb.js มีพืชอย่างน้อย 17 ชนิด');
assert(/PetitPlanetDB/.test(PPDB.source) && PPDB.built, 'บอกที่มาและวันที่สร้าง');
const out = ppdbMerge(JSON.parse(JSON.stringify(CROPS0)), PPDB.crops);
for (const c of out) { const d = PPDB.crops.find(x => x.id === c.id);
  assert(d, c.id + ' มีใน PetitPlanetDB');
  assert.strictEqual(c.d, d.d, c.id + ' ระยะโตตาม DB');
  assert.strictEqual(c.p, d.sell.Normal, c.id + ' ราคาขายปกติ');
  assert(Number.isInteger(c.lv), c.id + ' เลเวลปลดล็อก'); }
assert.strictEqual(out.find(c => c.id === 'tomato').p, 24, 'มะเขือเทศขายปกติ 24');
assert.strictEqual(out.find(c => c.id === 'wheat').d, 1, 'ข้าวสาลีโต 1 วัน');
// ของที่ DB ไม่มี (พืชที่ผู้ใช้เพิ่มเอง) ไม่พัง และไม่ถูกเดาค่า
const extra = ppdbMerge([{id: 'mycrop', n: 'x', d: 2}], PPDB.crops)[0];
assert.strictEqual(extra.d, 2); assert.strictEqual(extra.p, undefined);
// ข้อมูลที่ DB ไม่รู้ (null) ไม่ทับค่าเดิม
assert.strictEqual(ppdbMerge([{id: 'tomato', d: 2}], [{id: 'tomato', d: null, sell: {}, lv: null}])[0].d, 2, 'DB ไม่รู้ = คงค่าเดิม');
console.log('ppdb tests OK');
