// ฟอนต์ที่ฝังมากับส่วนขยาย (SIL OFL 1.1 — ดู fonts/OFL-*.txt) ไม่โหลดจาก Google ตอนรัน
// หัวข้อ / ปุ่ม = Noto Sans Thai, เนื้อหา / ช่องกรอก / ป้าย = Sarabun
// ชื่อ family ขึ้นต้นด้วย "Doodee" กันชนกับฟอนต์ชื่อเดียวกันที่หน้าเว็บประกาศเอง
// หน้าของส่วนขยายเอง (popup, ซิงก์, นำเข้า, วิเคราะห์) ใช้ fonts.css ซึ่งต้องตรงกับรายการนี้ (มีเทสต์คุม)
(function (root) {
  "use strict";

  const THAI = "U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC";
  const LATIN =
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";

  const HEAD = "Doodee Noto Sans Thai";
  const BODY = "Doodee Sarabun";

  const FACES = [
    { family: HEAD, file: "fonts/noto-sans-thai-thai-wght.woff2", weight: "100 900", range: THAI },
    { family: HEAD, file: "fonts/noto-sans-thai-latin-wght.woff2", weight: "100 900", range: LATIN },
    { family: BODY, file: "fonts/sarabun-thai-400.woff2", weight: "400", range: THAI },
    { family: BODY, file: "fonts/sarabun-latin-400.woff2", weight: "400", range: LATIN },
    { family: BODY, file: "fonts/sarabun-thai-600.woff2", weight: "600", range: THAI },
    { family: BODY, file: "fonts/sarabun-latin-600.woff2", weight: "600", range: LATIN },
  ];

  // แผงบน mytcas อยู่ใน shadow root และ Chrome ไม่อ่าน @font-face ที่ประกาศใน shadow root
  // จึงลงทะเบียนกับ document.fonts ของหน้าแทน (shadow root ใช้ฟอนต์ระดับเอกสารได้)
  // ส่งเป็นไบต์ ไม่ใช่ url() — CSP font-src ของหน้าเว็บจึงไม่มีสิทธิ์บล็อก
  // ไฟล์ไหนโหลดไม่ได้ก็ข้ามไป แผงยังใช้ฟอนต์สำรองได้ตามปกติ
  async function install(doc, urlFor, fetchFn) {
    if (!doc || !doc.fonts || typeof FontFace === "undefined") return 0;
    const results = await Promise.all(
      FACES.map(async (face) => {
        try {
          const res = await fetchFn(urlFor(face.file));
          if (!res.ok) return false;
          const font = new FontFace(face.family, await res.arrayBuffer(), {
            weight: face.weight,
            style: "normal",
            unicodeRange: face.range,
            display: "swap",
          });
          await font.load();
          doc.fonts.add(font);
          return true;
        } catch (_) {
          return false;
        }
      })
    );
    return results.filter(Boolean).length;
  }

  const api = { FACES, HEAD, BODY, THAI, LATIN, install };
  root.DoodeeFonts = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
