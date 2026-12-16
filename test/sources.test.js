const test = require("node:test");
const assert = require("node:assert");
require("../sources.js");

const { pullPath, parseFolios, folioLabel, describeSource, LIST_PATH } = globalThis.Sources;
const ID = "0b9c1f9e-2a4d-4c55-9a1e-6f1d2b3c4d5e";

test("profile keeps the old path; a folio only adds ?draft=", () => {
  assert.strictEqual(pullPath({ kind: "profile" }), "/api/extension/portfolio");
  assert.strictEqual(pullPath(undefined), "/api/extension/portfolio");
  assert.strictEqual(pullPath({ kind: "folio", id: ID }), `/api/extension/portfolio?draft=${ID}`);
  assert.strictEqual(LIST_PATH, "/api/extension/portfolio?list=drafts");
});

test("a folio without a real id is refused, nothing odd reaches the query", () => {
  assert.throws(() => pullPath({ kind: "folio", id: "" }), /ยังไม่ได้เลือกแฟ้ม/);
  assert.throws(() => pullPath({ kind: "folio", id: "x&list=drafts" }), /ยังไม่ได้เลือกแฟ้ม/);
});

test("folio list: keeps good rows, drops ones without a uuid, fills blanks", () => {
  const text = JSON.stringify({
    drafts: [
      { id: ID, title: " วิศวะคอม ", program: "จุฬาฯ · วิศวะ", items: 7, updatedAt: 1 },
      { id: "not-a-uuid", title: "แปลก", items: 1 },
      { id: ID.replace("0b", "1b"), title: "", items: "x" },
    ],
  });
  const list = parseFolios(text);
  assert.deepStrictEqual(list.map((d) => d.title), ["วิศวะคอม", "แฟ้มไม่มีชื่อ"]);
  assert.strictEqual(list[1].items, 0);
  assert.strictEqual(folioLabel(list[0]), "วิศวะคอม — 7 ผลงาน");
});

test("folio list: a web without the list mode says so instead of an empty picker", () => {
  assert.throws(() => parseFolios(JSON.stringify({ items: [] })), /ยังส่งรายการแฟ้มไม่ได้/);
  assert.throws(() => parseFolios("<html>"), /ไม่ใช่ JSON/);
});

test("a pull from a folio names it and says what did not come along", () => {
  const text = JSON.stringify({
    items: [],
    source: { kind: "draft", title: "วิศวะคอม", program: "จุฬาฯ", questions: 2, essay: true, imagesLeft: 1 },
  });
  const info = describeSource(text);
  assert.strictEqual(info.label, "จากแฟ้ม TCASfolio “วิศวะคอม”");
  assert.strictEqual(info.warn.length, 2);
  assert.match(info.warn[0], /คำตอบคำถาม 2 ข้อ และ เรียงความ/);
  assert.match(info.warn[1], /รูป 1 ใบ/);
});

test("a profile pull or a backup file has no source note", () => {
  assert.strictEqual(describeSource(JSON.stringify({ items: [] })), null);
  assert.strictEqual(describeSource("nope"), null);
  assert.deepStrictEqual(describeSource(JSON.stringify({ source: { kind: "draft", title: "ก" } })).warn, []);
});
