// node test/areaload.test.js : แปลงปลูกสูงสุด + Area Load (หุ่นไล่กา 250/ตัว, เพดาน 10,000) + หุ่นไล่กาหักช่องปลูก (รันสคริปต์หน้าเว็บจริงใน DOM จำลอง)
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const main = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('function gen('));

// DOM จำลองแบบพอใช้: element เก็บ innerHTML/textContent/children/dataset; อย่างอื่นเป็น no-op
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : noop, apply: () => noop });
function el(tag) {
  const e = { tagName: tag, children: [], dataset: {}, style: { setProperty() {} }, innerHTML: '', textContent: '', className: '', value: '', checked: false, clientWidth: 600,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild(c) { this.children.push(c); return c }, addEventListener() {}, setAttribute() {}, getAttribute: () => null, closest: () => null,
    querySelectorAll: () => [], querySelector: () => el('x'), focus() {}, scrollIntoView() {}, setPointerCapture() {} };
  return new Proxy(e, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => { if (k === 'innerHTML' && t.id === 'grid' && v === '') t.children = []; t[k] = v; return true } });
}
const els = {};
const get = s => els[s] || (els[s] = Object.assign(el('div'), { id: s.replace(/^#/, '') }));
const document = { documentElement: el('html'), body: el('body'), getElementById: id => get('#' + id), querySelector: get, querySelectorAll: () => [],
  createElement: el, createTextNode: t => ({ t }), createTreeWalker: () => ({ nextNode: () => null }), addEventListener() {}, elementFromPoint: () => null };
const store = {};
const ctx = { document, window: {}, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = v }, matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, performance: { now: () => 0 }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  navigator: { language: 'th-TH', clipboard: {} }, location: { hash: '', search: '' }, history: {}, console, Math, JSON, Object, Array, Set, Map, WeakMap, Number, String, NodeFilter: {}, innerWidth: 1200 };
ctx.window = ctx; ctx.self = ctx;
for (const f of ['icons.js', 'ppdb.js', 'ppdb-merge.js']) vm.runInNewContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);

const test = `
;(()=>{const out={};
 const setup=(R,C,sc,lim,inv,alo=0,alc=200)=>{S.R=R;S.C=C;S.on=grid(R,C,true);S.cr=grid(R,C,null);S.sc=sc;S.lim=lim;S.alo=alo;S.alc=alc;
  Object.values(S.inv).forEach(v=>v.on=false);Object.entries(inv).forEach(([k,n])=>S.inv[k]={on:true,n});S.goal='balanced';renderPanels();draw()};
 // 1) 4x10 + หุ่นไล่กา 2 ตัว = ปลูกได้ 38 ช่อง
 setup(4,10,[[1,2],[2,7]],90,{tomato:30,corn:30});
 out.zsum=$('#zsum').textContent;
 gen();out.p1=planted();
 // 2) Area Load 35 กับแปลง 38 ช่อง: จัดผังปลูกไม่เกิน 35 และเตือน
 setup(4,10,[[1,2],[2,7]],35,{tomato:30,corn:30});
 out.warn2=$('#warn').innerHTML;gen();out.p2=planted();out.tiles2=$('#tiles').innerHTML;
 // 3) ปลูกเองเกิน Area Load -> เตือนแดง
 for(let r=0;r<4;r++)for(let c=0;c<10;c++)if(pl(r,c))S.cr[r][c]='tomato';draw();out.p3=planted();out.warn3=$('#warn').innerHTML;out.tiles3=$('#tiles').innerHTML;
 // 4) เมล็ดไม่พอ (ไม่ใช่ Area Load): ยังปลูกได้เท่าที่มี
 setup(4,10,[[1,2],[2,7]],90,{tomato:5,corn:5});gen();out.p4=planted();
 // 5) Dreamcrown เคารพ Area Load
 setup(4,4,[],4,{tomato:10,'tomato:P':2,'tomato:S':2});S.goal='dream';gen();out.p5=planted();
 // 7) Area Load: หุ่นไล่กา 2 ตัว = 500, ของอื่น 9000, พืชช่องละ 20 -> ปลูกได้ (10000-9000-500)/20 = 25
 setup(4,10,[[1,2],[2,7]],90,{tomato:30,corn:30},9000,20);out.tile7=$('#tiles').innerHTML;out.warn7=$('#warn').innerHTML;gen();out.p7=planted();out.al7=aload(planted());
 setup(4,10,[[1,2],[2,7]],90,{tomato:30,corn:30},9800,0);out.warn8=$('#warn').innerHTML;out.tile8=$('#tiles').innerHTML;
 S.alo=1234;S.alc=15;out.j9=JSON.parse(ser());
 out.def={alc:fresh().alc};{const o2=JSON.parse(ser());delete o2.alc;des(JSON.stringify(o2));out.def.alc2=S.alc}
 // 9) 6x7 หุ่นไล่กา 2 ตัว เมล็ด 60: เพดานแปลง 90 แต่ Area Load 10000 -> ปลูกได้ (10000-500)/200 = 47 แต่แปลงมีแค่ 40
 setup(6,7,[[1,3],[4,3]],90,{tomato:30,corn:30});gen();out.p9=planted();out.al9=aload(out.p9);
 // 10) 8x8 ไม่มีหุ่นไล่กา: Area Load จำกัดที่ 50 ต้น
 setup(8,8,[],90,{tomato:40,corn:40});gen();out.p10=planted();out.w10=$('#warn').innerHTML;
 // 11) Dreamcrown ของไม่ครบ: ไม่จัดผัง ผังเดิมคงอยู่ และบอกสิ่งที่ขาด
 setup(4,4,[],90,{tomato:10,corn:10});S.cr[0][0]='corn';S.goal='dream';draw();const before=JSON.stringify(S.cr);gen();out.d11=JSON.stringify(S.cr)===before;out.dg11=$('#dg').innerHTML;
 setup(4,4,[],90,{tomato:1,'tomato:P':1});S.goal='dream';gen();out.p12=planted();out.dg12=$('#dg').innerHTML;
 setup(4,4,[],90,{'corn:S':1});S.goal='dream';gen();out.dg13=$('#dg').innerHTML;
 // 14) ของครบแต่ไม่มีที่ 2x2: ไม่จัดผัง
 setup(1,6,[],90,{tomato:10,'tomato:P':1,'tomato:S':1});S.cr[0][0]='tomato';S.goal='dream';gen();out.p14=planted();
 // 15) ของครบ: วาง Dreamcrown 2x2 ได้
 setup(4,4,[],90,{tomato:10,'tomato:P':1,'tomato:S':1});S.goal='dream';gen();out.dg15=$('#dg').innerHTML;out.P15=S.cr.flat().filter(x=>x==='tomato:P').length;
 // 20) ช่องที่เข้าทั้ง Plump และ Strange นับโบนัสเดียว = ราคาขาย 50
 setup(1,1,[],90,{tomato:1});S.cr[0][0]='tomato';out.v20=Math.round(val([[{p:1,s:2,d:0}]])*100)/100;
 // 21) PNG: มีชื่อพืชและคำอธิบายเฉพาะสัญลักษณ์ที่อยู่ในผัง
 {const texts=[];setup(2,2,[],90,{tomato:4});S.cr=grid(2,2,'tomato');const mk=document.createElement;document.createElement=()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='fillText'?t=>texts.push(t):k==='measureText'?t=>({width:t.length*9}):()=>{},set:()=>true}),toDataURL:()=>''});
 $('#png').onclick();document.createElement=mk;out.png21=texts.join('|')}
 // 22) พืชตั้งต้นทุกชนิดมีภาพในเกม และคลังเมล็ดแสดงภาพ
 setup(2,2,[],90,{tomato:4});out.noart=CROPS0.filter(c=>!art(c)).map(c=>c.id).join();out.inv22=$('#inv').innerHTML;
 // 6) แชร์โค้ดเก็บ/โหลด Area Load + ค่าแปลกถูกตัด
 S.lim=60;const j=ser();des(j);out.lim6=S.lim;const o=JSON.parse(j);o.lim=99999;des(JSON.stringify(o));out.lim7=S.lim;delete o.lim;des(JSON.stringify(o));out.lim8=S.lim;
 // 16) ค่าเริ่มต้นเมล็ด 40 + ปุ่มรีเซ็ตคลังเมล็ด (กด 2 ครั้ง)
 const f=fresh();out.n16=[...new Set(Object.values(f.inv).map(v=>v.n))];
 S=fresh();S.inv['tomato:P']={on:true,n:3};S.crops.push({id:'u_x',n:'X',e:'🌱',d:1,c:'#fff'});S.inv.u_x={on:true,n:5};S.inv.corn={on:false,n:2};
 S.cr[0][0]='tomato:P';S.cr[0][1]='u_x';S.cr[0][2]='corn';renderPanels();draw();
 $('#invreset').onclick();out.arm16=$('#invreset').textContent;out.still16=!!S.inv['tomato:P'];
 $('#invreset').onclick();out.btn16=$('#invreset').textContent;
 out.keys16=Object.keys(S.inv).sort().join(',');out.base16=CROPS0.map(c=>c.id).sort().join(',');
 out.all16=Object.values(S.inv).every(v=>v.n===40);out.on16=Object.keys(S.inv).filter(k=>S.inv[k].on).sort().join(',');out.fon16=Object.keys(f.inv).filter(k=>f.inv[k].on).sort().join(',');out.cr16=S.cr[0].slice(0,3);out.cust16=S.crops.some(c=>c.id==='u_x');
 // 17) ทางลัด 5x7: ใช้แค่เมล็ดที่ติ๊กและมีจำนวนพอ
 Object.values(S.inv).forEach(v=>v.on=false);S.inv.rice={on:true,n:5};S.inv.corn={on:true,n:0};S.inv.tomato={on:false,n:40};preset();
 out.p17=S.cr.flat().filter(Boolean);
 // 18) ทางลัด 6x7: จัดผังจากเมล็ดที่ติ๊กไว้
 S.lim=90;S.alo=0;S.goal='balanced';Object.values(S.inv).forEach(v=>v.on=false);S.inv.rice={on:true,n:10};S.inv.wheat={on:true,n:10};preset67();
 out.p18=S.cr.flat().filter(Boolean);out.sc18=S.sc.length;out.R18=S.R;
 // 19) ทางลัดเมื่อไม่ได้ติ๊กอะไร: แปลงไม่เปลี่ยน
 Object.values(S.inv).forEach(v=>v.on=false);S.R=3;S.C=3;S.on=grid(3,3,true);S.cr=grid(3,3,null);S.sc=[];preset67();preset();out.R19=S.R;out.n19=planted();
 globalThis.__out=out})();`;
vm.runInNewContext(main + test, ctx);
const o = ctx.__out;
assert.match(o.zsum, /รวม 40 ช่อง − หุ่นไล่กา 2 ตัว = ปลูกได้ 38 ช่อง/);
assert.strictEqual(o.p1, 38, '4x10 หุ่นไล่กา 2 ตัว ปลูกได้ 38');
assert.strictEqual(o.p2, 35, 'จัดผังไม่เกิน Area Load 35');
assert.match(o.warn2, /มีช่องปลูก 38 ช่อง แต่แปลงปลูกสูงสุด 35/);
assert.match(o.warn2, /เมล็ดที่ติ๊กไว้ 60 เม็ด ถ้าปลูกหมดจะเกินแปลงปลูกสูงสุด 35 อยู่ 25 เม็ด/);
assert.match(o.tiles2, /แปลง 35\/35/);
assert.match(o.tiles2, />7,500<\/b>\/10,000/, 'หุ่นไล่กา 2×250 + พืช 35×200 = 7,500');
assert.strictEqual(o.def.alc, 200, 'ค่าเริ่มต้นพืช 200'); assert.strictEqual(o.def.alc2, 200, 'แชร์โค้ดเก่าไม่มีค่า = 200');
assert.strictEqual(o.p3, 38);
assert.match(o.warn3, /ปลูกแล้ว 38 ต้น เกินแปลงปลูกสูงสุด 35 อยู่ 3 ต้น/);
assert.match(o.tiles3, /แปลง 38\/35/);
assert.strictEqual(o.p4, 10, 'เมล็ด 10 เม็ด ปลูก 10');
assert(o.p5 <= 4, 'Dreamcrown ไม่เกิน Area Load 4: ' + o.p5);
assert.strictEqual(o.p7, 25, 'Area Load จำกัดการปลูกที่ 25');
assert.strictEqual(o.al7, 10000);
assert.match(o.warn7, /ถ้าปลูกเมล็ดที่ติ๊กไว้ให้เต็มแปลง Area Load จะเป็น 10260 เกินเพดาน 10000 อยู่ 260/);
assert.match(o.warn8, /Area Load 10300 เกินเพดาน 10000 อยู่ 300/);
assert.match(o.tile8, /ยังไม่รวมค่าพืช/);
assert.strictEqual(o.j9.alo, 1234); assert.strictEqual(o.j9.alc, 15);
assert.strictEqual(o.p9, 40); assert.strictEqual(o.al9, 8500);
assert.strictEqual(o.p10, 50, '8x8: 10000/200 = 50 ต้น');
assert(o.d11, 'Dreamcrown ไม่มีของ: ผังเดิมไม่ถูกแก้');
assert.match(o.dg11, /ปลูก Dreamcrown ไม่ได้/); assert.match(o.dg11, /ยังไม่มี Plump และ Strange ในคลัง/);
assert.strictEqual(o.p12, 0, 'มีแค่ Plump: ไม่จัดผัง');
assert.match(o.dg12, /มะเขือเทศ ขาด Strange 1 \+ เมล็ดปกติ 1 เม็ด/);
assert.match(o.dg13, /ข้าวโพด ขาด Plump 1 \+ เมล็ดปกติ 2 เม็ด/);
assert.strictEqual(o.p14, 1, 'ไม่มีที่ 2x2: ผังเดิมคงอยู่');
assert.strictEqual(o.P15, 1); assert(!/ปลูก Dreamcrown ไม่ได้/.test(o.dg15));
assert.strictEqual(o.lim6, 60); assert.strictEqual(o.lim7, 35); assert.strictEqual(o.lim8, 35);
assert.strictEqual(JSON.stringify(o.n16), '[40]', 'ค่าเริ่มต้นเมล็ด 40');
assert.match(o.arm16, /กดอีกครั้งเพื่อยืนยัน/); assert(o.still16, 'กดครั้งแรกยังไม่รีเซ็ต');
assert.match(o.btn16, /รีเซ็ตคลังเมล็ด/); assert.strictEqual(o.keys16, o.base16, 'เหลือแต่พืชปกติทุกชนิด');
assert(o.all16, 'ทุกชนิด 40 เม็ด'); assert.strictEqual(o.on16, 'pepper,rice,wheat', 'รีเซ็ตแล้วติ๊กแค่ข้าว ข้าวสาลี พริก'); assert.strictEqual(o.fon16, 'pepper,rice,wheat', 'ค่าเริ่มต้นติ๊กแค่ข้าว ข้าวสาลี พริก');
assert.strictEqual(o.p17.length, 5, '5x7 ใช้ข้าวได้แค่ 5 เม็ดที่มี'); assert(o.p17.every(x => x === 'rice'), 'ไม่มีพืชที่ไม่ได้ติ๊กหรือหมดแล้ว');
assert.strictEqual(o.R18, 6); assert.strictEqual(o.sc18, 2); assert.strictEqual(o.p18.length, 20, '6x7 ปลูกตามเมล็ดที่มี 20 เม็ด'); assert(o.p18.every(x => x === 'rice' || x === 'wheat'));
assert.strictEqual(o.R19, 3, 'ไม่ติ๊กอะไร: ทางลัดไม่แตะแปลง'); assert.strictEqual(o.n19, 0); assert.strictEqual(JSON.stringify(o.cr16), '[null,null,"corn"]'); assert(!o.cust16, 'ลบพืชที่เพิ่มเอง');
assert.strictEqual(o.v20, 50, 'Plump+Strange ช่องเดียวไม่บวกซ้อน');
assert.match(o.png21, /🍅 มะเขือเทศ ×4/);assert.match(o.png21, /P = มีโอกาส Plump/);assert(!/Dreamcrown|โอกาส Strange/.test(o.png21), 'ไม่อธิบายสัญลักษณ์ที่ไม่มีในผัง');
assert.strictEqual(o.noart, '', 'พืชที่ยังไม่มีภาพ');assert.match(o.inv22, /<img class="ci" src="data:image\/png/);
console.log('area load tests OK', JSON.stringify({ p1: o.p1, p2: o.p2, p3: o.p3, p4: o.p4, p5: o.p5, p7: o.p7, p9: o.p9, p10: o.p10 }));
