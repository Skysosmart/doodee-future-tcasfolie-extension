// ฟอนต์ฝังในส่วนขยาย: fonts.js (แผงบน mytcas) กับ fonts.css (หน้าของส่วนขยาย) ต้องตรงกัน
// ไฟล์ต้องมีจริง มี license และ manifest ต้องเปิดให้ content script ดึงได้
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const Fonts = require("../fonts.js");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

test("ทุกไฟล์ฟอนต์มีอยู่จริงและเป็น woff2", () => {
  for (const face of Fonts.FACES) {
    const buf = fs.readFileSync(path.join(ROOT, face.file));
    assert.equal(buf.subarray(0, 4).toString("latin1"), "wOF2", face.file);
  }
});

test("มี license OFL ของทั้งสองฟอนต์", () => {
  assert.match(read("fonts/OFL-Sarabun.txt"), /SIL Open Font License/);
  assert.match(read("fonts/OFL-NotoSansThai.txt"), /SIL Open Font License/);
});

test("fonts.css ประกาศ @font-face ตรงกับ fonts.js ทุกตัว", () => {
  const css = read("fonts.css");
  const blocks = css.match(/@font-face\s*\{[^}]*\}/g) || [];
  assert.equal(blocks.length, Fonts.FACES.length);
  for (const face of Fonts.FACES) {
    const block = blocks.find((b) => b.includes(`url("${face.file}")`));
    assert.ok(block, face.file);
    assert.ok(block.includes(`font-family: "${face.family}"`), face.file);
    assert.ok(block.includes(`font-weight: ${face.weight};`), face.file);
    assert.ok(block.includes(`unicode-range: ${face.range};`), face.file);
  }
});

test("manifest: fonts.js โหลดก่อน content.js และไฟล์ฟอนต์อยู่ใน web_accessible_resources", () => {
  const m = JSON.parse(read("manifest.json"));
  const panel = m.content_scripts.find((c) => c.js.includes("content.js"));
  assert.ok(panel.js.indexOf("fonts.js") > -1 && panel.js.indexOf("fonts.js") < panel.js.indexOf("content.js"));
  const war = m.web_accessible_resources.flatMap((w) => w.resources);
  for (const face of Fonts.FACES) assert.ok(war.includes(face.file), face.file);
});

test("ทุกหน้าของส่วนขยายโหลด fonts.css และไม่มีฟอนต์ลายมือเหลือ", () => {
  for (const page of ["popup.html", "backup.html", "import.html", "analyse.html"]) {
    assert.match(read(page), /href="fonts\.css"/, page);
  }
  for (const sheet of ["popup.css", "import.css", "content.css"]) {
    assert.doesNotMatch(read(sheet), /Mali|\bkvl\b|\btt,/, sheet);
  }
});

test("install ลงทะเบียนทุกหน้า ฟอนต์ไหนโหลดไม่ได้ก็ข้าม ไม่ล้ม", async () => {
  const added = [];
  const doc = { fonts: { add: (f) => added.push(f) } };
  const saved = globalThis.FontFace;
  globalThis.FontFace = class {
    constructor(family, data, desc) {
      Object.assign(this, { family, data, desc });
    }
    async load() {
      return this;
    }
  };
  try {
    const bad = Fonts.FACES[0].file;
    const n = await Fonts.install(doc, (f) => f, async (url) =>
      url === bad ? { ok: false } : { ok: true, arrayBuffer: async () => new ArrayBuffer(4) }
    );
    assert.equal(n, Fonts.FACES.length - 1);
    assert.equal(added.length, Fonts.FACES.length - 1);
    assert.ok(added.every((f) => f.family.startsWith("Doodee ")));
    assert.equal(await Fonts.install(null, (f) => f, fetch), 0);
  } finally {
    globalThis.FontFace = saved;
  }
});
