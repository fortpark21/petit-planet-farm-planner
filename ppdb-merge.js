// รวมข้อมูลพืชจาก PetitPlanetDB (ppdb.js) เข้ารายการพืชของผัง: ระยะโต (d) ราคาขายปกติ (p) เลเวลปลดล็อก (lv) เมล็ด (seed)
// ค่าที่ DB ไม่รู้ (null) ไม่ทับของเดิม; พืชที่ DB ไม่มีปล่อยไว้ตามเดิม (ไม่เดา)
window.ppdbMerge = function (crops, db) {
  for (const c of crops) {
    const x = (db || []).find(y => y.id === c.id); if (!x) continue;
    if (x.d === 1 || x.d === 2) c.d = x.d;
    if (x.sell && Number.isInteger(x.sell.Normal)) c.p = x.sell.Normal;
    if (Number.isInteger(x.lv)) c.lv = x.lv;
    if (Number.isInteger(x.seed)) c.seed = x.seed;
  }
  return crops;
};
