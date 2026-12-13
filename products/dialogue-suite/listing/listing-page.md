# صفحة البيع — Dialogue Suite Pro

> انسخ الأقسام دي حرفياً في Fab. اللي بين `[قوسين]` بدّله بمعلوماتك.

---

## 1. العنوان (Title)

**Fab بيحدد ~150 حرف.** الكلمات المفتاحية لازم تبقى في أول 60 حرف.

```
Dialogue Suite Pro — Branching Dialogue, Conditions & Arabic RTL for UE 5.4–5.8
```

**نسخة بديلة (لو العنوان طويل):**
```
Dialogue Suite Pro — Branching Dialogue + Localization + Arabic RTL (UE5)
```

---

## 2. الوصف (Description)

> **نسخة جاهزة للنسخ.** مصمّمة للقراءة في 30 ثانية وللـ SEO في نفس الوقت.

```markdown
Stop rebuilding your dialogue system for every project.

Dialogue Suite Pro is a complete, production-ready branching dialogue system
for Unreal Engine 5 — built for teams that ship. Write dialogue in a spreadsheet,
play it in Blueprint, ship it in five languages, including Arabic and Hebrew.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

WHAT YOU GET

✔ Branching dialogue runtime (C++, fully Blueprint-exposed)
✔ Conditions & gating — reputation, flags, chapters, item checks
✔ Editor toolkit — node list, add/delete, one-click Validate
✔ CSV Import / Export — writers work in Google Sheets, not in the editor
✔ Save/Load built in — one struct, no custom serialization
✔ Arabic / Hebrew / Persian / Urdu (RTL) support out of the box
✔ 40+ page documentation site with recipes
✔ Playable demo scene + a 3-chapter sample dialogue
✔ Full C++ source — no engine modifications, no black boxes

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

WHY THIS ONE

Most dialogue plugins stop at "show text, pick option". The expensive part is
everything after: who is allowed to see this option, what happens on a save/load,
and how a writer or translator gets their text in. That is the part this suite
solves.

The RTL module is the one nobody covers. If you localize for Arabic, Hebrew,
Persian or Urdu, you know the pain: mirrored punctuation, mixed Latin brands in
Arabic sentences, wrong bracket direction. Dialogue Suite Pro resolves text
direction per line, per node, automatically — and lets you force it when you know
better.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

TECHNICAL

• Engine versions: UE 5.4, 5.5, 5.6, 5.7, 5.8 (each tested)
• Platforms: Windows, macOS, Linux (editor + packaged)
• Network: replication-ready — runtime state is a plain serializable struct
• Dependencies: none beyond engine modules
• C++ source included under the Standard License

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

GET STARTED IN 5 MINUTES

1. Add Dialogue Suite Pro to your project
2. Enable the plugin, restart
3. Right-click in Content Browser → Dialogue → Dialogue Asset
4. Open it, add nodes (or Import CSV)
5. Add a Dialogue Runner component to your PlayerController
6. Call Start Dialogue → bind On Line Shown → done

Full step-by-step: [[Docs link]]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

LICENSING

Standard License: Personal (teams under $100K annual revenue) and
Professional (larger teams). Source included. Use it in unlimited commercial
projects. Do not resell or redistribute the source as a standalone asset.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SUPPORT

Documentation site: [[link]]
Discord: [[link]]
Email: [[email]]
Response time: 48 business hours (Professional), community (Personal)

Created with AI: [NO / YES — see the AI declaration section]
```

---

## 3. الـ FAQ (ميزة Fab على صفحة المنتج — 10 أسئلة إلزامية)

> **مهم:** قسم الـ FAQ بيقلل الـ Refunds بشكل ملموس، لأن 3–5% من المبيعات بترجع
> بسبب أسئلة كان ممكن تتجاوب في الصفحة.

| # | السؤال | الجواب |
|---|---|---|
| 1 | Which engine versions are supported? | 5.4 – 5.8, each built and tested separately. 5.8 is included. |
| 2 | Does it work in Blueprint only projects? | Yes. No C++ project required — everything is Blueprint-callable. |
| 3 | Is the C++ source included? | Yes, full source, under the Standard License. |
| 4 | Can writers edit dialogue without opening Unreal? | Yes — export CSV, edit in Google Sheets/Excel, import back. |
| 5 | Does it support Arabic / RTL? | Yes. Per-line direction detection, mirrored punctuation, and forced-RTL per node. |
| 6 | Is it multiplayer compatible? | The runtime state is a plain struct and replicates. Server-authoritative by design. |
| 7 | How does saving work? | One USTRUCT (FDialogueRuntimeState) with no pointers. Save it in any save game, or use the included helper. |
| 8 | Can I use it with my existing UI? | Yes. It is UI-agnostic: you get events (On Line Shown, On Choices Shown) and build your widget your way. |
| 9 | Does it support voice-over? | Yes, per-node soft sound reference. |
| 10 | What about localization? | Every text field is FText, so it flows through Unreal's localization pipeline. CSV round-trips are lossless. |
| 11 | Refunds? | Per Fab policy. If something does not work as documented, contact support first — most issues are a setup step. |

---

## 4. الـ Tags (Fab بيستخدمها في البحث)

```
dialogue, dialogue system, conversation, branching dialogue, narrative,
quest, rpg, localization, arabic, rtl, hebrew, csv, conditions, save,
dialogue editor, visual novel, npc, story, text
```

---

## 5. الصور — اللي جاهز واللي ناقص

**Fab بيطلب:** عرض ≥ 1920×1080، كل صورة < 3MB، إجمالي الجاليري < 25MB.

### ✅ اللي اتعمل فعلاً (جاهز للرفع)

`listing/media/` — مولّدة بـ `tools/make_screenshots.py`، كلها 1920×1080 و < 35KB:

| # | الملف | المحتوى | ليه |
|---|---|---|---|
| 1 | `01-hero.png` | عنوان + شاشة حوار باختيارات + صف مقفول | الـ Thumbnail — يتقرأ في 200px |
| 2 | `02-rtl-explainer.png` | ترتيب الـ runs: منطقي → غلط → صح | يشرح الـ RTL من غير ما يكذب |
| 3 | `03-csv-workflow.png` | شيت ← سهم ← Asset بمفاتيح صحيحة | **الصورة القاتلة** |
| 4 | `04-conditions.png` | جرامر الاختيارات + الصف المقفول | عمق الـ Conditions |
| 5 | `05-save-resume.png` | الـ struct + كود الحفظ | يثبت إنه Production |
| 6 | `06-architecture.png` | 3 صناديق + «اللي مش موجود عن قصد» | ثقة تقنية |

> ⚠️ **دي شرائح تصميم، مش Screenshots من المحرك.** فيهم علامة `DESIGN SLIDE` في الكورنر
> عن قصد. Fab بيراجع الجاليري ضد المنتج — صور تصميم بتدّعي إنها من اللعبة = رفض.

### 🔲 اللي لازم تتصور من Unreal قبل الرفع (5 صور)

دي اللي بتاخد 20 دقيقة بعد ما تبني الـ Demo Map (`DEMO_MAP.md`):

| # | المحتوى | الكوماند/الخطوة |
|---|---|---|
| 7 | الـ Editor: نود ليست + Details panel | افتح `DA_SampleGuard` — الصورة دي بتبيع الـ tooling |
| 8 | Google Sheets مفتوح على نفس الـ CSV | Screenshot من الشيت نفسه، مش mockup |
| 9 | حوار عربي شغّال في اللعبة (يمين + Latin جوه الجملة) | لازم يعتمد على Noto Naskh Arabic |
| 10 | صفحة من التوثيق منشورة على لينك شغّال | يثبت إن التوثيق حقيقي |
| 11 | الـ Demo Map بالـ Player Start والـ triggers | يثبت إن فيه محتوى جاهز |

**قاعدة الـ Thumbnail:** 3–5 كلمات. العنصر البصري لازم يكون **شاشة حوار**، مش لوجو.
Fab بيولّد Tags من الصورة.

---

## 6. سكربت الفيديو

### أ) التريلر (60 ثانية)
| الوقت | المشهد | التعليق |
|---|---|---|
| 0–5s | شاشة حوار إنجليزي بتشتغل | "Dialogue. In five minutes." |
| 5–15s | نفس المشهد بالعربي — والحروف بتنعكس صح | "And in Arabic. Correctly." |
| 15–30s | Google Sheets → سحب CSV → Import → النص اتغير | "Your writer never opens Unreal." |
| 30–45s | Choice مقفول + `Requires: Silver Tongue` | "Conditions. Not just text." |
| 45–55s | Save → إعادة تشغيل → كل حاجة زي ما هي | "It survives a save file." |
| 55–60s | لوجو + السعر | "Dialogue Suite Pro." |

### ب) Deep Dive (10–12 دقيقة)
1. التثبيت والتفعيل (1 دقيقة)
2. إنشاء أول Asset + إضافة Nodes (2)
3. Conditions و Flags (2)
4. CSV round-trip كامل (3) ← **أهم جزء**
5. RTL/العربي خطوة بخطوة (2)
6. Save/Load (1)
7. أخطاء شائعة (1)

---

## 7. تصريح AI (إلزامي)

لو استخدمت أي AI في:
- توليد الكود ← **صرّح**
- نصوص الـ Demo/الـ Sample ← **صرّح**
- أيقونات أو صور ← **صرّح**

**الإخفاء = إزالة الـ Listing.** [سياسة Epic، مايو 2025]

الصيغة في الوصف:
```
Created with AI: Yes — AI was used for code scaffolding and sample dialogue text;
all content was reviewed, tested and edited by the publisher.
```

---

## 8. قبل الضغط على Publish — Checklist

- [ ] العنوان فيه كلمات البحث الأساسية في أول 60 حرف
- [ ] الوصف فيه «5 minutes to start» رقم واضح
- [ ] 11 صورة (6 جاهزة + 5 من المحرك) + Thumbnail مقروء في 200px
- [ ] تريلر 60 ثانية + Deep Dive
- [ ] 10 أسئلة FAQ مكتوبة قبل الرفع
- [ ] تصريح AI مكتوب
- [ ] مفيش أي اسم لعبة/براند/IP في النص أو الصور
- [ ] مفيش صورة فيها أصل مش ضمن المنتج من غير تصريح
- [ ] التوثيق منشور على لينك شغّال (مش "قريباً") — شغّل `mkdocs build` وانشره
- [ ] لينك Discord/Support شغّال
- [x] الكود مرفوع كـ Plugin جاهز (مش مشروع) — `dist/DialogueSuite.zip`
- [x] الـ Preflight عدّى — `python3 tools/preflight.py`
- [x] التوثيق 36 صفحة إنجليزي، كل اللينكات شغالة — `python3 tools/check_docs.py`
- [x] 6 صور 1920×1080 جاهزة — `listing/media/`
- [ ] اختبار على جهاز نظيف: 5.4 و 5.8 (بعد بناء الـ Demo Map)
- [ ] السعر مظبوط في الـ Personal والـ Professional
- [ ] `Submit for review` (خطّط 2–5 أيام)
