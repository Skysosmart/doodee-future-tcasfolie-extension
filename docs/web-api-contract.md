# สัญญาระหว่าง doodee-future.com กับส่วนขยาย

ส่วนขยายดึงผลงานจากเว็บด้วยปุ่ม **ดึงจากเว็บ** ในหน้า `backup.html`

```
GET https://doodee-future.com/api/extension/portfolio
```

path ฝังตายในโค้ด (`backup.js` : `API_PATH`) แก้จากหน้าเว็บไม่ได้ และ `host_permissions`
มีโดเมนเดียว — ทั้งสองอย่างเพื่อไม่ให้โทเคนของผู้ใช้ถูกส่งไปโฮสต์อื่นได้เลย

## ยืนยันตัวตนด้วยเซสชันเดิมของเว็บ

เว็บใช้ NextAuth (`auth.ts`) แบบ JWT คุกกี้ `authjs.session-token` เป็น `SameSite=Lax`
**คำขอจาก `chrome-extension://` เป็น cross-site คุกกี้จะไม่ถูกส่งไปเลย** ส่วนขยายจึงไม่ยิงตรง
แต่ให้ content script ที่อยู่ในแท็บ doodee-future.com ยิงแทน — เป็น same-origin คุกกี้ทำงานปกติ
ผู้ใช้แค่ล็อกอินค้างไว้ ไม่ต้องมีโทเคน ไม่ต้องคัดลอกอะไร

```
backup.html  --chrome.tabs.sendMessage-->  site.js (ในแท็บเว็บ)
                                              |  fetch("/api/extension/portfolio")
                                              |  credentials: same-origin
             <---------- JSON --------------  '
```

ถ้าไม่มีแท็บเว็บเปิดอยู่ ส่วนขยายจะเปิดให้เองแบบพื้นหลัง ถามเสร็จแล้วปิดคืน

route จึงเขียนแบบเดียวกับหน้า `app/[locale]/profile/portfolio/page.tsx` คือ

```ts
const session = await auth();
if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
```

**ไม่ต้องใช้ `/api/v1` + API key** เพราะคีย์ในระบบเป็นของแอดมิน (`api_keys.owner_email`,
สร้างที่ `/admin/api-keys`) นักเรียนออกเองไม่ได้ และยังต้องแนบ `X-Doodee-User-Id` อีก
ช่องโทเคนในหน้าส่วนขยายเก็บไว้เป็นทางสำรองเฉยๆ ถ้าวันหนึ่งอยากยิงจากที่อื่น

## รูปแบบที่ตอบกลับ

เหมือนไฟล์สำรองของส่วนขยายทุกประการ ใช้ตัวอ่านตัวเดียวกัน (`Model.parseImport`)
ที่มีเทสต์คุมอยู่แล้ว เว็บจะให้ดาวน์โหลดเป็นไฟล์แทนก็ยังนำเข้าได้เหมือนกัน

```jsonc
{
  "app": "doodee-future",
  "version": 1,
  "exportedAt": 1756100000000,
  "items": [
    {
      "id": "ach-128",                        // ไม่ซ้ำกันในก้อนนี้ก็พอ
      "type": "รางวัล / เกียรติบัตร",           // ห้าค่าเท่านั้น ดูตารางล่าง
      "title": "รางวัลชนะเลิศ MakeX Challenger",
      "org": "สพฐ. ร่วมกับ MakeX Thailand",
      "level": "ระดับชาติ",                    // สี่ค่าเท่านั้น ดูตารางล่าง
      "result": "ชนะเลิศ",
      "hours": "24",                          // string ไม่ใช่ number
      "detail": "ออกแบบและเขียนโปรแกรมหุ่นยนต์…",
      "tags": ["robotics"],
      "createdAt": 1756000000000              // ใช้จับคู่รูปตอนนำเข้า ห้ามเปลี่ยนเมื่อส่งซ้ำ
    }
  ],
  "images": {
    "ach-128": [
      { "name": "makex.jpg", "type": "image/jpeg", "data": "data:image/jpeg;base64,/9j/4AAQ…" }
    ]
  }
}
```

ไม่มีช่อง `startDate` / `endDate` — ส่วนขยายไม่มีที่เก็บ ถ้าอยากให้วันที่ติดไปด้วย
ใส่ไว้ในบรรทัดแรกของ `detail` ฟิลด์ที่ไม่รู้จักจะถูกตัดทิ้งตอน `normalize`

### `type` — ห้าค่านี้เท่านั้น

เขียนผิดแม้แต่ช่องว่างเดียว ปุ่ม `＋ ลงพอร์ต` จะหาปุ่มของ TCASFolio ไม่เจอ

| ค่าที่ต้องส่ง | ไปกดปุ่มไหนใน TCASFolio | มาจาก `achievement_type` |
|---|---|---|
| `รางวัล / เกียรติบัตร` | เพิ่มรางวัล | `academic` `competition` `sports` `certification` |
| `โครงงาน / วิจัย` | เพิ่มโครงงาน | (ยังไม่มีในเว็บ) |
| `กิจกรรม` | เพิ่มกิจกรรม | `leadership` `community_service` + ทุกแถวใน `user_extracurricular` |
| `การอบรม` | เพิ่มการอบรม | (ยังไม่มีในเว็บ) |
| `ผลงานสร้างสรรค์` | เพิ่มผลงาน | `arts` |

### `level` — สี่ค่านี้เท่านั้น

ตรงกับตัวเลือกในช่อง "ระดับ" ของ TCASFolio เป๊ะ ๆ **ค่าอื่นจะถูกล้างเป็นว่าง** ไม่ error

| ค่าที่ต้องส่ง | ตรงกับ `achievement_level` ในฐานข้อมูล |
|---|---|
| `ระดับโรงเรียน/สถาบัน` | `school` |
| `ระดับจังหวัด/เขต/ภาค` | `regional` (และ `local`, `province`) |
| `ระดับชาติ` | `national` |
| `ระดับนานาชาติ` | `international` |

### แปลงจากตารางที่มีอยู่แล้ว

| ฟิลด์ส่วนขยาย | `user_achievements` | `user_extracurricular` |
|---|---|---|
| `type` | จาก `achievement_type` (ดูตารางบน) | `กิจกรรม` |
| `title` | `title` | `activity_name` |
| `org` | `organization` | `organization` |
| `level` | `achievement_level` | เว้นว่าง |
| `result` | ไม่มี — ดึงจาก `title`/`description` ถ้ามี | `role` |
| `hours` | ไม่มี | `hours_committed` (แปลงเป็น string) |
| `detail` | `description` | `description` + `impact_description` |
| `createdAt` | `created_at` เป็น epoch ms | `created_at` เป็น epoch ms |
| รูป | `certificate_url` + `evidence_urls` | ไม่มี |

กรองด้วย `portfolio_visibility = true` และควรกรอง `verification_status` ที่ยังไม่ผ่านออก
ผลจาก OCR ที่อยู่ใน `user_competition_entries` (`source_type = 'portfolio_ai'`) ส่งมาได้เหมือนกัน
โดยแมป `raw_competition_name` -> `title`, `raw_organization` -> `org`,
`raw_achievement_level` -> `level`, `raw_description` -> `detail`

## รูป

`data` ต้องเป็น `data:image/(jpeg|jpg|png|webp|gif);base64,…` เท่านั้น
ลิงก์ `https://…` จะถูกตัดทิ้ง (กัน `javascript:` กับ SVG ที่ฝังสคริปต์) ส่วนขยายจะขึ้นเตือนว่า
ตัดไปกี่ใบ ไม่เงียบ รูปอยู่บน R2 จึงต้องดึงมาแปลงเป็น base64 ฝั่งเซิร์ฟเวอร์ก่อนตอบ

TCASFolio รับไหวราว **1.2 MB / ด้านยาว 1800 px** ต่อใบ เกินกว่านั้นตอนกดบันทึกแฟ้มจะได้ 413
ที่โผล่มาเป็น "เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ" ส่วนขยายย่อให้ก่อนอัปอยู่แล้ว แต่ถ้าเว็บย่อมาให้เลย
จะประหยัดทั้งเวลาโหลดและพื้นที่ในคลัง

รับ `?images=0` ด้วยจะดี ไว้ให้ดึงเฉพาะข้อความตอนอยากได้เร็ว ๆ

## เลือกแหล่ง: โปรไฟล์ หรือแฟ้ม TCASfolio

path เดิมเส้นเดียว ต่างกันแค่ query (ส่วนขยายสร้าง path จาก `sources.js` ที่เดียว):

| คำขอ | ได้อะไร |
|---|---|
| `GET /api/extension/portfolio` | ผลงานจากโปรไฟล์ — แบบเดิม ไม่เปลี่ยน |
| `GET /api/extension/portfolio?list=drafts` | `{ drafts: [{ id, title, program, items, updatedAt }] }` แฟ้มของเจ้าของ ใหม่สุดก่อน ไม่เกิน 30 แฟ้ม `items` = จำนวนผลงานที่แสดงในแฟ้ม |
| `GET /api/extension/portfolio?draft=<uuid>` | ผลงานในแฟ้มนั้น รูปแบบไฟล์สำรองเดียวกัน + ช่อง `source` |

- **เฉพาะเจ้าของ** — แฟ้มของคนอื่นหรือ id ผิดรูปได้ `404` เหมือนไม่มีอยู่
- แปลงเฉพาะผลงานหมวด 4 ที่ **แสดงอยู่ในแฟ้ม** (ที่ซ่อนไว้ไม่ส่ง กล่องที่ยังว่างทั้งกล่องไม่ส่ง)
  - `category` → `type`: award=รางวัล / เกียรติบัตร · project=โครงงาน / วิจัย · activity=กิจกรรม · training=การอบรม · creative=ผลงานสร้างสรรค์
  - `organizer` + `start`–`end` → `org` เป็น `"หน่วยงาน · ช่วงเวลา"` (ส่วนขยายแยกลงสองช่องเองอยู่แล้ว) ถ้าไม่มีหน่วยงาน ช่วงเวลาไปอยู่บรรทัดแรกของ `detail`
  - `detail` แปลงจาก rich text เป็นข้อความล้วน (bullet เป็น `•` เลขข้อคงไว้) ต่อท้ายด้วย `ลิงก์: …` ถ้ามี
  - `id` = `folio-<id ผลงานในแฟ้ม>` คงที่ ดึงซ้ำจะอัปเดตชิ้นเดิม ไม่เพิ่มซ้ำ · `tags` = ชื่อแฟ้ม ไว้กรองในแผง
  - รูปมาจากตาราง `tcasfolio_images` เป็น base64 ตามลำดับในแฟ้ม (สูงสุด 6 ใบต่อชิ้น เพดานรวมเท่ากับโหมดโปรไฟล์) รับ `?images=0` เหมือนกัน
- `source` = `{ kind: "draft", id, title, program, questions, essay, imagesLeft }` — `normalize` ทิ้งช่องนี้ตอนบันทึก
  ใช้แค่บอกผู้ใช้ว่าดึงจากแฟ้มไหน และ **คำตอบคำถาม / เรียงความไม่ได้มาด้วย** (ส่วนขยายกรอกได้เฉพาะผลงาน)

เว็บรุ่นเก่าที่ยังไม่มีโหมดนี้จะไม่สน query แล้วตอบผลงานโปรไฟล์กลับมา — `parseFolios` จับได้เพราะไม่มี `drafts`
แล้วบอกผู้ใช้ตรง ๆ ไม่แสดงรายการว่างเฉย ๆ

## ตัวอย่าง route

วางได้ที่ `app/api/extension/portfolio/route.ts` — ตัวเต็มอยู่ใน
[`docs/web-route-example.ts`](web-route-example.ts) ก๊อปไปวางแล้วแก้ตรงที่ยังไม่ตรงกับของจริง

## ฝั่งส่วนขยายทำอะไรกับของที่ได้

- **upsert ไม่ใช่ทับ** ของเดิมที่ไม่มีในชุดใหม่ไม่หาย
- **ไม่ทับรูป** ชิ้นที่มีรูปอยู่แล้วจะถูกข้าม (ผู้ใช้อาจแนบเองไว้)
- ผู้ใช้เห็นจำนวนก่อนบันทึกทุกครั้ง และผลลัพธ์อ่านกลับจากคลังจริงมายืนยัน

## ยังไม่ทำ

`PUT` กลับขึ้นเว็บ — ตอนนี้ทางเดียว เว็บ -> ส่วนขยาย
ซิงก์สองทางต้องตอบก่อนว่าใครชนะเมื่อแก้ทั้งสองฝั่ง ยังไม่มีคำตอบ จึงยังไม่ทำ

---

# ระบบวิเคราะห์พอร์ต

หน้า `analyse.html` ประกอบข้อความจากคลังแล้วยิงไปที่ endpoint ที่เว็บ**มีอยู่แล้ว**

```
POST /api/portfolio/analyse
{ "text": "<ข้อความจากคลัง ไม่เกิน 15000 ตัว>", "fileName": "doodee-vault" }
```

ไม่ต้องแก้อะไรฝั่งเว็บ — route เดิม (`app/api/portfolio/analyse/route.ts`) รับ `text`
แล้วส่งเข้า `analysePortfolioV2` ตอบกลับเป็น `{ content: "<JSON string>", version }`
ส่วนขยายอ่านทั้ง v2 และ legacy v1 และเผื่อกรณีโมเดลห่อ JSON ด้วย ``` ไว้แล้ว

ข้อสังเกตที่ควรรู้

- route นี้**ไม่ได้เช็กเซสชัน** ใครยิงก็ได้ ถ้าจะจำกัดควรเพิ่ม `auth()` — ส่วนขยายยิงผ่าน
  แท็บเว็บอยู่แล้ว คุกกี้จึงติดไปด้วย ไม่ต้องแก้อะไรที่ส่วนขยาย
- เว็บตัด `text` ที่ 16000 ตัว ส่วนขยายตัดเองที่ 15000 แล้วบอกผู้ใช้ว่าส่งไปกี่ชิ้นจากทั้งหมด
  เพื่อไม่ให้เข้าใจว่าวิเคราะห์ทั้งพอร์ตทั้งที่ส่งไปครึ่งเดียว
- `maxDuration = 180` หน้าวิเคราะห์จึงเป็นแท็บ ไม่ใช่ popup และมีตัวนับวินาทีให้เห็นว่ายังไม่ค้าง
- **รูปไม่ถูกส่ง** ส่งแต่ข้อความ

---

# รับไฟล์ส่งออกโปรไฟล์ของเว็บได้ด้วย

เว็บมี `GET /api/profile/export?format=json` (ปุ่มส่งออกในหน้าโปรไฟล์) อยู่แล้ว
หน้า `backup.html` รับไฟล์นั้นตรง ๆ ได้ ไม่ต้องแปลงเอง — ใช้ตอนที่ `ดึงจากเว็บ` ยังไม่พร้อม
หรืออยากทำงานแบบออฟไลน์

รูปแบบต่างจาก endpoint ของส่วนขยายคนละอย่าง จึงมีตัวแปลงแยก (`siteImport.js`)

```jsonc
{ "exportDate": "…", "exportFormat": "json", "mode": "full",
  "profile": { "basicInfo": {…}, "achievements": […], "extracurricular": […],
               "skills": […], "interests": […], "education": […] },
  "statistics": { "totalAchievements": 4, … } }
```

ที่ตัวแปลงทำ

- `achievements` -> ห้าหมวดของ TCASFolio ตาม `achievement_type`
  (`competition`/`academic`/`sports`/`certification` -> รางวัล, `arts` -> ผลงานสร้างสรรค์,
  `leadership`/`community_service` -> กิจกรรม)
- `extracurricular` -> ตาม `activity_type` (`research`/`academic` -> โครงงาน / วิจัย,
  `training`/`workshop` -> การอบรม, ที่เหลือ -> กิจกรรม)
- `achievement_level` -> สี่ระดับของ TCASFolio
- **เคารพ `portfolio_visibility: false`** ชิ้นที่เจ้าของซ่อนไว้จะไม่ถูกนำเข้า และรายงานว่าข้ามไปกี่ชิ้น
- ไม่มีช่องวันที่ในคลัง จึงเอา `date_achieved` / `start_date`-`end_date` ไปไว้หัว `detail`
- `role` -> ช่องผลงาน · `hours_committed` -> ชั่วโมง (เป็น string) · `skills_gained` -> แท็ก

ไฟล์นี้**ไม่มีรูป** (มีแต่ `certificate_url` ซึ่งเป็นลิงก์) รูปยังต้องมาจาก `ดึงจากเว็บ`
หรือแนบเองในส่วนขยาย
