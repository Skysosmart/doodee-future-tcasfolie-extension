// เลือกว่าจะดึงอะไรจากเว็บ: ผลงานในโปรไฟล์ หรือแฟ้ม TCASfolio ที่ทำไว้บนเว็บ
//
// ตรรกะล้วน ๆ ห้ามมี chrome.* — ทดสอบด้วย node --test ได้ตรง ๆ
// path ของ API คงที่เสมอ ต่างกันแค่ query เพื่อให้โทเคน/คุกกี้ไม่มีทางถูกส่งไปที่อื่น
(function (root) {
  "use strict";

  const API_PATH = "/api/extension/portfolio";
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // choice = { kind: "profile" } หรือ { kind: "folio", id }
  function pullPath(choice) {
    if (choice && choice.kind === "folio") {
      if (!UUID.test(String(choice.id || ""))) throw new Error("ยังไม่ได้เลือกแฟ้ม TCASfolio");
      return `${API_PATH}?draft=${choice.id}`;
    }
    return API_PATH;
  }

  const LIST_PATH = `${API_PATH}?list=drafts`;

  // รายการแฟ้มจากเว็บ — กรองของแปลก ๆ ทิ้ง ไม่ให้ id ที่ไม่ใช่ uuid ไปต่อท้าย query ได้
  function parseFolios(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      throw new Error("เว็บตอบรายการแฟ้มกลับมาไม่ใช่ JSON");
    }
    const list = data && Array.isArray(data.drafts) ? data.drafts : null;
    if (!list) throw new Error("เว็บเวอร์ชันนี้ยังส่งรายการแฟ้มไม่ได้ ลองใหม่หลังเว็บอัปเดต");
    return list
      .filter((d) => d && UUID.test(String(d.id)))
      .map((d) => ({
        id: String(d.id),
        title: String(d.title || "").trim() || "แฟ้มไม่มีชื่อ",
        program: String(d.program || "").trim(),
        items: Number.isFinite(d.items) ? d.items : 0,
        updatedAt: Number.isFinite(d.updatedAt) ? d.updatedAt : 0,
      }));
  }

  // ข้อความในตัวเลือก: "วิศวะคอม จุฬาฯ — 7 ผลงาน"
  function folioLabel(folio) {
    return `${folio.title} — ${folio.items} ผลงาน`;
  }

  // ชุดที่ดึงจากแฟ้มมีช่อง source บอกว่ามาจากแฟ้มไหน และอะไรที่ส่วนขยายไม่ได้รับมา
  // ส่วนขยายกรอกได้แค่ผลงาน ต้องบอกตรง ๆ ว่าคำตอบ/เรียงความไม่ได้มาด้วย ไม่ให้เข้าใจว่าครบ
  function describeSource(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      return null;
    }
    const src = data && data.source;
    if (!src || src.kind !== "draft") return null;
    const title = String(src.title || "").trim() || "แฟ้มไม่มีชื่อ";
    const left = [];
    const questions = Number(src.questions) || 0;
    if (questions) left.push(`คำตอบคำถาม ${questions} ข้อ`);
    if (src.essay) left.push("เรียงความ");
    const warn = [];
    if (left.length) {
      warn.push(`${left.join(" และ ")} ไม่ได้มาด้วย — ส่วนขยายกรอกเฉพาะผลงาน คัดลอกจากหน้าแฟ้มบนเว็บแทน`);
    }
    const imagesLeft = Number(src.imagesLeft) || 0;
    if (imagesLeft) warn.push(`รูป ${imagesLeft} ใบใหญ่เกินหรืออ่านไม่ได้ เลยไม่ได้มาด้วย`);
    return {
      label: `จากแฟ้ม TCASfolio “${title}”`,
      program: String(src.program || "").trim(),
      warn,
    };
  }

  root.Sources = { API_PATH, LIST_PATH, pullPath, parseFolios, folioLabel, describeSource };
})(globalThis);
